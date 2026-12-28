const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const model=require('./model.cjs')

// A real export from the previous release, captured during a transport job with a loan and a second door.
const first=fs.readFileSync(path.join(__dirname,'fixtures/factory-1.json'),'utf8')
test('the first release migrates without rerolling the market, workers, positions or random stream',()=>{
  const text=model(`serialize(deserialize(${JSON.stringify(first)}))`)
  const copy=JSON.parse(text)
  assert.equal(copy.format,'factory')
  assert.equal(copy.version,8)
  const {credit,...old}=JSON.parse(first).state
  old.network.fleet={serial:2,cars:[0,1].map(type=>({id:type+1,type,model:{year:1950,size:0}})),pending:[]}
  const presses=old.presses.map((p,i)=>({...p,assetId:i+1,kind:i?'dieLid':'dieBase',age:0,w:2,d:2,cost:160}))
  const job={...old.job,lotId:1,source:'legacy',incompleteCost:true}
  const settlements={company:null,since:old.time,serial:1,open:{1:true},sequence:0,operating:0,siteIncome:0,rows:[],links:[],current:[]}
  const guideTarget={key:'paidStreak',unit:'orders',condition:'paidStreak',chosen:old.time}
  assert.deepEqual(copy.state,{...old,job,settlements,guideTarget,presses,assetSerial:2,orderQueue:[],loans:[{...credit,id:1,balance:old.debt}],
    finance:{surplus:0,equity:0,clearMonths:0,observed:1},runningMonth:{...old.runningMonth,incomplete:true},
    lastLoan:1,overdraft:{limit:0,used:0},directorCarLevel:0})
  assert.equal(copy.state.debt,100)
  assert.deepEqual(copy.state.doors,[5,6])
  assert.equal(model(`serialize(deserialize(${JSON.stringify(text)}))`),text)
})

test('version two upgrades its signed reservation in place with its original price and deadline',()=>{
  const result=model(`
    const save=JSON.parse(serialize(startShift()))
    save.version=2
    const s=save.state
    delete s.orderQueue
    s.nextProduct=0
    s.nextOrder={...s.contracts[0],price:5.43,tender:true}
    const copy=deserialize(JSON.stringify(save))
    selectOrder(copy,marketLot(copy,0))
    const again=deserialize(serialize(copy))
    const expected={...s.nextOrder,lotId:2,source:'legacy'}
    ;[again.orderQueue.length,JSON.stringify(again.orderQueue[0])===JSON.stringify(expected),
      again.orderQueue[1].spot,!('nextOrder' in again),!('nextProduct' in again)]
  `)
  assert.deepEqual([...result],[2,true,true,true,true])
})

test('a malformed or unlearned future order cannot enter a loaded game',()=>{
  for(const change of ['delete s.orderQueue','s.orderQueue={}','o.qty=-2','o.product=7','o.price=-1',
    'o.due=null','o.spot="yes"','o.tender=true;o.spot=true','o.internal=true']) {
    assert.throws(()=>model(`
      const s=startShift(),o={...s.contracts[0]}
      s.orderQueue.push(o)
      ${change}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('a future staffing observation cannot poison the next save',()=>{
  const counts=model(`
    let s=startShift()
    s.time=12.5
    s.workers[0].activityDays=[[11,2,1,1],[13,1,0,0],[14,1,0,0]]
    s=deserialize(serialize(s))
    sampleShift(s,[s.workers[0]])
    const w=deserialize(serialize(s)).workers[0]
    ;[w.activityDays.length,w.activityDays[0][0],w.activityDays.at(-1)[0]]
  `)
  assert.deepEqual([...counts],[2,11,12])
})

test('paused sessions preserve their camera, overlay and in-progress simulation',()=>{
  const values=model(`
    const s=startShift()
    for(let i=0;i<843;i++) tick(s)
    const view={speed:0,u:-70,v:145,zoom:1.75,overlay:'Verkehr'}
    const copy=decodeSave(serialize(s,view))
    for(let i=0;i<900;i++) {tick(s);tick(copy.state)}
    ;[serialize(s)===serialize(copy.state),JSON.stringify(view)===JSON.stringify(copy.session)]
  `)
  assert.deepEqual([...values],[true,true])
})

test('all earlier live views and combined air filters round-trip without changing the saved clock',()=>{
  const preserved=model(`
    const s=startShift()
    const views=['Keine','Verkehr','Wartung','Gefahren','Abluft','Hitze','Hitze+Abluft','Hitze+Gefahren',
      'Abluft+Gefahren','Hitze+Abluft+Gefahren','power','water','drain','exhaust']
    views.every(overlay=>{
      const session={speed:0,u:-74,v:218,zoom:1.75,overlay}
      return JSON.stringify(decodeSave(serialize(s,session)).session)===JSON.stringify(session)
    })
  `)
  assert.equal(preserved,true)
})

test('future and unknown schemas, missing modern fields and invalid camera settings fail closed',()=>{
  for(const edit of ['d.version++','d.version=-1','d.version="2"','d.format="other"','delete d.state.water',
    'delete d.state.network','delete d.state.posts','d.session.speed=99','d.session.playMode="invalid"',
    'd.session.zoom=0','d.session.overlay="unknown"','d.session.overlay="Abluft+Verkehr"',
    'd.session.overlay="Hitze+Hitze"','d.session.overlay="drain+power"']) {
    assert.throws(()=>model(`
      const d=JSON.parse(serialize(startShift(),{speed:1,u:0,v:204,zoom:1,overlay:'Keine'}))
      ${edit}
      deserialize(JSON.stringify(d))
    `),/Dateiformat|Neueres Speicherformat/)
  }
})

test('company names are plain text and past issues keep the name at printing',()=>{
  const results=model(`
    const s=startShift({directorName:"Rita O'Neil",companyName:'Schrauben "Blitz" & Co.'})
    s.identity={directorName:'花子',companyName:'青空工業'}
    monthEnd(s)
    const saved=deserialize(serialize(s))
    ;[saved.identity.directorName,saved.news[0].identity.companyName,
      saved.news[1].identity.directorName,saved.news[1].identity.companyName]
  `)
  assert.deepEqual([...results],['花子','青空工業',"Rita O'Neil",'Schrauben "Blitz" & Co.'])
})

test('incomplete or invalid names are rejected in current and archived records',()=>{
  for(const name of ['', '   ', '<img>', 'Lab\nTest', 'x'.repeat(49), '\u200b', 42, null, {}, ['A']]) {
    for(const target of ['s','s.news[0]']) assert.throws(()=>model(`
      const s=startShift()
      ${target}.identity={directorName:'Eva',companyName:${JSON.stringify(name)}}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
  assert.throws(()=>model(`const s=startShift();s.identity={companyName:'Test'};deserialize(serialize(s))`),/Dateiformat/)
  assert.throws(()=>model(`const s=startShift();s.message='Unexpected "quote"';deserialize(serialize(s))`),/Dateiformat/)
})

test('one save preserves the queued price, laboratory, construction site and delegated purchasing together',()=>{
  const results=model(`
    const s=startShift()
    s.money=100000
    for(let i=0;i<60*61;i++) tick(s)
    learn(s,2)
    const p=plantAt(s,7)
    tradeShares(s,p,51)
    setPlantDirector(s,p,true)
    appointExecutive(s,7,'buying',1)
    const unit=managementUnit(s,7)
    unit.modes.buying=2
    unit.policy.price=20
    p.stock.fill(0)
    selectOrder(s,s.contracts[0])
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.presses[1],x:1,y:1,rot:0})
    const started=orderRemodel(s,plan)
    tick(s)
    const snapshot=serialize(s)
    const loaded=deserialize(snapshot)
    const signed=loaded.orderQueue[0]
    const pending=executiveProposal(loaded,7,'buying')
    const exact=snapshot===serialize(loaded)&&!!loaded.remodel&&plantAt(loaded,7).director
    for(let i=0;i<60*32;i++) {tick(s);tick(loaded)}
    ;[started,exact,loaded.research.id,!loaded.remodel,pending.issue,managementPolicy(loaded,7).price,
      executive(loaded,'buying')[0],signed.price===s.orderQueue[0].price,signed.due===s.orderQueue[0].due,
      serialize(s)===serialize(loaded)]
  `)
  assert.deepEqual([...results],[true,true,2,true,'Preisgrenze',20,'Rosa Vorrat',true,true,true])
})
