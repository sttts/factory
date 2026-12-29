'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('pre-retrofit companies keep their obligations and receive neither parts nor rewards',()=>{
  const saves={first:require('./fixtures/factory-1.json'),...require('./fixtures/factory-4.json'),
    negotiation:require('./fixtures/factory-4-negotiation.json')}
  const copies=model(`
    Object.fromEntries(Object.entries(${JSON.stringify(saves)}).map(([name,file])=>{
      const s=deserialize(JSON.stringify(file))
      if(machineAssets(s).some(o=>o.fitting||o.retrofit||hardwareRate(s,o)!==1)||s.firstRetrofit||s.fittingKeys)
        throw Error('Unexpected hardware in '+name)
      const text=serialize(s)
      if(serialize(deserialize(text))!==text) throw Error('Unstable migration in '+name)
      return [name,text]
    }))
  `)
  const deadlines=s=>[s.job,...(s.orderQueue||[])].map(o=>o.due)
  for(const [name,{state:old}] of Object.entries(saves)) {
    const s=JSON.parse(copies[name]).state,expected=structuredClone(old)

    // Existing invoices gain stable identities, but no payment or career credit.
    assert.equal(s.job.lotId,1,name)
    assert.equal(s.job.source,'legacy',name)
    expected.accounts.forEach((a,i)=>Object.assign(a,{lotId:i+2,source:'legacy'}))
    assert.deepEqual(s.settlements.rows,[],name)
    assert.equal(s.settlements.since,old.time,name)
    assert.ok(!s.earlierFirsts?.includes('reserve'),name)
    for(const key of ['money','assetValue','ledger','accounts','stock','skills','contracts','patents','research',
      'messages','checks','completedResearch','achievements']) assert.deepEqual(s[key],expected[key],name+' '+key)
    assert.deepEqual(s.network.upgrades,old.network.upgrades,name)
    assert.deepEqual(deadlines(s),deadlines(old),name)
  }
})

test('all 62 products, process and product patents, public knowledge and an occupied lab survive a reload',()=>{
  const result=model(`
    const s=startShift()
    s.month=releaseMonth(1957)
    s.time=s.month*MONTH
    s.money=10000
    adoptStandards(s)
    for(const id of products.keys()) grantTechnology(s,productTech(id))
    for(let id=9;id<=18;id++) if(id!==10) grantTechnology(s,id)
    for(const id of [productTech(61),18]) {
      patentMonth(s,id)
      changeLawyers(s,1)
      if(!filePatent(s,patentKey(id))) throw Error('Filing failed')
    }
    learn(s,10)
    const saved=serialize(s)
    const copy=deserialize(saved)
    const cases=copy.patents.cases
    ;[serialize(copy)===saved,copy.skills.length,hasTech(copy,9),copy.research.id,
      patentState(copy,cases.p61),patentState(copy,cases.t18),retrofitQuote(copy,copy.fittings[1],true).status,
      machineAssets(copy).every(o=>!o.retrofit&&!o.fitting)]
  `)
  assert.deepEqual([...result],[true,62,true,10,'pending','pending','ready',true])
})

test('paid jobs and the first installation reject duplicate, incompatible or missing owners',()=>{
  const saved=model(`
    const s=startShift()
    grantTechnology(s,1)
    grantTechnology(s,9)
    const order=o=>{
      if(!orderRetrofit(s,retrofitQuote(s,o,true).token)) throw Error('Order '+machineKey(o))
    }
    order(s.presses[0])
    advanceRetrofits(s,6)
    order(s.fittings[1])
    order(s.presses[1])
    serialize(deserialize(serialize(s)))
  `)
  const corruptions={
    fixture:s=>{s.presses[0].fixture=1},
    serial:s=>{s.fittings[1].assetId=s.presses[0].assetId},
    unknown:s=>{s.firstRetrofit.key='a999'},
    cartons:s=>{s.firstRetrofit.key='f3'},
    pending:s=>{s.firstRetrofit.key='a2'},
    mismatch:s=>{s.firstRetrofit.part='guide'},
    family:s=>{
      s.presses[0].type='bench'
      Object.assign(s.presses[0].retrofit,{id:'roller',cost:32})
      s.firstRetrofit.part='roller'
    },
    office:s=>{
      const work=s.presses[1].fitting
      delete s.presses[1].fitting
      s.fittings[0].kind='dieBase'
      s.fittings[0].fitting={...work,key:'f0'}
      s.fittingKeys[s.fittingKeys.indexOf(work.key)]='f0'
    }
  }
  for(const [name,corrupt] of Object.entries(corruptions)) {
    const file=JSON.parse(saved)
    corrupt(file.state)
    assert.throws(()=>model(`deserialize(${JSON.stringify(JSON.stringify(file))})`),/Dateiformat/,name)
  }
})

// Run real installation and construction clocks. Every pause must round-trip without recomputing the lot.
const workshop=product=>`
    let s=startShift(null,${product})
    const resume=()=>{
      const saved=serialize(s)
      s=deserialize(saved)
      if(serialize(s)!==saved) throw Error('Changed on reload at '+s.time)
    }
    const until=ready=>{
      for(let i=0;i<3000&&!ready()&&!s.lost;i++) tick(s,.1,false)
      if(!ready()||s.lost) throw Error('Stalled at '+[s.product,s.deliveries,s.time])
    }
`

test('a rotated table and a reassigned press keep their own hardware and installation dates',()=>{
  const result=model(`
    ${workshop(0)}
    s.money=1000
    grantTechnology(s,9)
    grantTechnology(s,1)
    if(!addBuilding(s,footprint('press',1,1,0))||!addBuilding(s,footprint('bench',2,8,0))||
       !commission(s,s.objects[0])) throw Error('Missing line')

    // Both orders cross a month boundary. Their installation dates belong to the handover month.
    until(()=>s.time>=MONTH-2)
    const pressId=s.objects[0].assetId
    for(const o of [s.fittings[1],s.objects[0]]) {
      if(!orderRetrofit(s,retrofitQuote(s,o,true).token)) throw Error('Order '+machineKey(o))
    }
    tick(s,.1,false)
    resume()
    until(()=>!s.fittingKeys)
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.fittings[1],x:7,y:7,rot:1})
    if(!orderRemodel(s,plan)) throw Error(reviewRemodel(plan).issue)
    resume()
    until(()=>!s.remodel)
    retireLine(s,1)
    if(!commission(s,s.objects[0])) throw Error('New line assignment failed')
    resume()
    const table=machineByKey(s,'f1'),press=lineMachine(s,2)
    ;[table===s.fittings[1],table.rot,table.retrofit.id,...table.retrofit.months,press.assetId===pressId,
      press.retrofit.id,...press.retrofit.months,hardwareRate(s,lineBench(s,2)),hardwareRate(s,s.presses[0])]
  `)
  assert.deepEqual([...result],[true,1,'roller',1,true,'drive',1,1,1])
})

for(const oil of [true,false]) test('the edging saw keeps its guide across a wardrobe order with '+(oil?'completed':'interrupted')+' care',()=>{
  const result=model(`
    ${workshop(9)}
    arrangeWorkshop(s,0)
    legacyPickup(s)
    s.autoBuy=true
    s.autoOrder=false
    s.money=2600
    s.network.buyParts=true
    for(const id of [10,24]) grantTechnology(s,productTech(id))
    buildDoor(s,6)
    const saw=()=>s.presses[0],bench=()=>installedFinish(s,24)
    const id=saw().assetId,gang=s.objects[0].assetId
    const relocate=()=>{
      const plan=newRemodel(s)
      editRemodel(plan,{kind:'move',target:plan.draft.presses[0],x:2,y:-4,rot:0})
      return orderRemodel(s,plan)
    }

    // Only the edging saw receives a guide. Its move must wait for the fitter.
    if(!orderRetrofit(s,retrofitQuote(s,saw(),true).token)||relocate()) throw Error('Conflicting work')
    until(()=>!saw().fitting)
    const guide=JSON.stringify(saw().retrofit)
    if(saw().retrofit.id!=='guide'||hardwareRate(s,saw())!==1.15) throw Error('Wrong guide')
    if(!orderRemodel(s,finishPlan(s,24).plan)) throw Error('Missing furniture bench')
    const benchId=bench().assetId
    const sign=()=>{
      for(const product of [24,9]) selectOrder(s,{...marketLot(s,product),qty:12})
      resume()
    }
    if(!${oil}) sign()

    // The operator can oil the idle saw while the cart is still delivering the last bundles.
    until(()=>saw().made===72)
    const atStop=saw().health
    until(()=>employee(s,0).pastime==='care')
    if(saw().health!==atStop) throw Error('Oiled before care')
    if(${oil}) {
      until(()=>employee(s,0).pastime==='wipe')
      sign()
    }
    until(()=>s.job?.product===24)
    if(s.runout?.product!==9||s.deliveries) throw Error('Expected the timber still at dispatch')
    if(bench().health!==100) throw Error('Bench wore before the changeover')

    // Prefetched material lets the bench start work while the timber is still on its way out.
    until(()=>s.deliveries===1)
    const lots=[s.lastBill.product,s.lastBill.qty]
    if(saw().made!==72||saw().x!==1||saw().y!==3) throw Error('Wrong timber line')
    if((activeStations(s)[0].made>0)!==(bench().health<100)) throw Error('Bench wear does not match output')

    const health=saw().health
    if(health!==atStop+${oil ? .6 : 0}||saw().made!==72) throw Error('Unexpected change between lots')

    // Rebind the active bench across a real remodel and a mid-move reload.
    until(()=>s.job?.product===24&&activeStations(s)[0].made>0)
    if(activeFinisher(s)!==bench()||activeStations(s)===s.presses||!relocate()) throw Error('Move failed')
    tick(s,.1,false)
    resume()
    if(!s.remodel||!(saw().buildUntil>s.time)||activeFinisher(s)!==bench()) throw Error('Move lost')
    until(()=>mainCleared(s))
    const wear=bench().health
    if(wear>=100||saw().health!==health||saw().made!==72||s.remodel) throw Error('Wrong machine wore out')

    // The physical saw resets its count for timber while the last wardrobes still travel to the ramp.
    until(()=>s.job?.product===9)
    resume()
    if(s.runout?.product!==24||saw().made!==0||s.deliveries!==1) throw Error('Wrong handover')
    until(()=>s.deliveries===2)
    lots.push(s.lastBill.product,s.lastBill.qty)
    resume()
    if(activeStations(s)!==s.presses||saw().assetId!==id||saw().health!==health||
       JSON.stringify(saw().retrofit)!==guide||saw().x!==2||saw().y!==-4) throw Error('Changed saw')
    until(()=>s.deliveries===3)
    lots.push(s.lastBill.product,s.lastBill.qty)
    resume()
    if(saw().made!==12||saw().health>=health||saw().kind!=='trim'||saw().operation!=='trim'||
       s.presses[1].kind!=='bundle'||bench().assetId!==benchId||bench().health!==wear||
       machineByKey(s,'a'+gang)?.type!=='saw'||machineAssets(s).some(o=>o!==saw()&&o.retrofit))
      throw Error('Equipment mixed')

    // Sale includes the paid part. Replacement at the same spot starts with base equipment.
    const cash=s.money,capital=s.assetValue,price=saw().cost,proceeds=pressResale(saw())
    tradePress(s,saw())
    resume()
    const sale=s.retiredEquipment[0]
    if(!saw().removed||machineByKey(s,s.firstRetrofit.key)||sale.assetId!==id||proceeds<=0||
       sale.proceeds!==proceeds||s.assetValue!==capital-price-24)
      throw Error('Wrong sale')
    tradePress(s,saw())
    resume()
    if(s.assetValue!==capital-24||Math.round((s.money-cash)*100)!==(proceeds-price)*100)
      throw Error('Wrong replacement debit')
    until(()=>!saw().buildUntil)
    ;[...lots,s.totalSales,saw().assetId!==id,!saw().retrofit,hardwareRate(s,saw()),s.firstRetrofit.key]
  `)
  assert.deepEqual([...result],[9,72,24,12,9,12,96,true,true,1,'a1'])
})
