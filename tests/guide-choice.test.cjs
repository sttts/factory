const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const run=code=>model(code,['guide','guide-stages','series-goal','career-ui','exchange-ui'])

test('an ambition follows one company, pauses for a broken press and resumes at its actual count',()=>{
  const results=run(`
    let s=startShift()
    const other=deserialize(serialize(s))
    chooseAmbition(s,'automatic')
    s.job.autoPacks=4
    s=deserialize(serialize(s))
    const before=serialize(s)
    const goal=nextGuideGoal(s)
    const stable=before===serialize(s)
    s.presses[0].health=0
    const blocked=nextGuideGoal(s)
    s=deserialize(serialize(s))
    s.presses[0].health=100
    s.job.autoPacks=7
    const back=nextGuideGoal(s)
    chooseAmbition(s,'auto')
    ;[goal.key,goal.score,stable,blocked.key,blocked.problem.action,back.key,back.score,
      nextGuideGoal(deserialize(serialize(s))).key,other.ambition,nextGuideGoal(other).key]
  `)
  assert.deepEqual([...results],['automatic','4 / 12',true,'problem','panel:press0','automatic','7 / 12','premium',undefined,'premium'])
})

test('only a real labelled shipment retires a pinned house brand',()=>{
  const results=run(`
    let s=startShift()
    chooseAmbition(s,'brand')
    setHouseMark(s,s.product)
    for(let i=0;i<60*90&&!s.job.imprint;i++) tick(s)
    s=deserialize(serialize(s))
    const before=nextGuideGoal(s,null)
    const labelled=s.job.imprint.qty
    for(let i=0;i<60*550&&!s.deliveries;i++) tick(s)
    const after=deserialize(serialize(s))
    ;[before.key,labelled,after.achievements.brand.qty,after.ambition,nextGuideGoal(after,null).key]
  `)
  assert.deepEqual([...results],['brand',1,120,undefined,'profit'])
})

test('an eligible repeat quote or a signed order points to a specific buyer',()=>{
  const results=run(`
    const s=startShift()
    s.deliveries=1
    s.month=2
    s.time=2*MONTH
    refreshMarket(s)
    const offer=s.contracts[0]
    s.network.clients[offer.name]={orders:1,late:0}
    const available=careerOptions(s).get('regular')
    selectOrder(s,offer)
    const reserved=careerOptions(s).get('regular')
    ;[available.customer===offer.name,available.score,available.repeat===offer,
      reserved.signed?.name===offer.name,reserved.repeat===undefined]
  `)
  assert.deepEqual([...results],[true,'1 / 2',true,true,true])
})

test('even a known product and a minority do not recommend control at the expense of payroll',()=>{
  const results=run(`
    const s=startShift()
    s.skills.push(1)
    s.deliveries=1
    const sample=()=>nextGuideGoal(s,null)
    const initial=sample()
    tradeShares(s,plantAt(s,1),10)
    s.money=guidePlant(s).price+1
    const tight=sample()
    chooseAmbition(s,'control')
    const explicit=sample()
    chooseAmbition(s,'auto')
    s.money=10000
    const investor=sample()
    tradeShares(s,plantAt(s,1),41)
    const director=sample()
    setPlantDirector(s,plantAt(s,1),true)
    const line=sample()
    chooseAmbition(s,'link')
    const route=line.comparison.connection.route
    setService(s,{...route,type:1})
    const after=sample()
    ;[initial.key!=='control',tight.key!=='control',explicit.key,explicit.score,investor.key,
      director.key,line.key,route.from,route.to,s.ambition,after.key!=='link']
  `)
  assert.deepEqual([...results],[true,true,'control','10 / 51 %','series','director','link',1,0,undefined,true])
})

test('a standard is not research and a new product is not an extra production line',()=>{
  const results=run(`
    const s=startShift()
    s.money=10000
    s.deliveries=2
    s.lastBill={product:1}
    s.runNotes={paid:{product:1}}
    s.month=120
    s.time=s.month*MONTH
    adoptStandards(s)
    s.earlierFirsts=['profit','quarter','reserve']
    const choice=()=>nextGuideGoal(s,null).key
    const passive=choice()
    const blocked=!careerOptions(s).has('stake')&&!careerOptions(s).has('control')
    const tech=workshopResearch(s)
    learn(s,tech)
    const running=choice()
    for(let i=0;i<60*360&&s.research;i++) tick(s)
    delete s.completedResearch
    const developed=researchEvidence(s)===tech
    const one=choice()
    const press=installBuilding(s,footprint('press',8,8,0))
    const table=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,table)) throw Error('missing line')
    const line=s.lines[0]
    const waiting=choice()
    line.done++
    const options=careerOptions(s)
    const duo=choice()
    const two=options.get('third').score
    if(options.has('stake')||options.has('control')) throw Error('A single sample is not a profitable line')
    s.mainMargins=[11,8]
    paidSideLot(s,line.id,7)
    s.history=[0,1,2].map(i=>({month:s.month-i-1,operating:5}))
    const equity=careerOptions(s).has('stake')&&careerOptions(s).has('control')
    tradeShares(s,plantAt(s,1),10)
    const investor=choice()
    ;[passive,blocked,running,developed,one,waiting,duo,two,equity,investor]
  `)
  assert.deepEqual([...results],['invention',true,'invention',true,'parallel','parallel','duo','2 / 3',true,'control'])
})

test('the magnate can chase an actual market gap, then receives the next live opportunity',()=>{
  const results=run(`
    let s=startShift()
    s.money=100000
    for(let id=1;id<=magnateGoal;id++) tradeShares(s,plantAt(s,id),51)
    const goal=nextGuideGoal(s)
    const race=goal.comparison.race
    chooseAmbition(s,'lead',race.product)
    s=deserialize(serialize(s))
    const same=nextGuideGoal(s).comparison.race.product===race.product
    recordSales(s,race.product,race.units+1)
    const next=nextGuideGoal(s)
    ;[goal.key,goal.score==='0 / '+(race.units+1),same,s.ambition,
      next.key!=='lead'||next.comparison.race.product!==race.product,controlledPlants(s),s.achievements.magnate.qty]
  `)
  assert.deepEqual([...results],['lead',true,true,undefined,true,7,7])
})

test('company preferences survive a downturn and ignore invalid or retired choices in old saves',()=>{
  const results=run(`
    const s=startShift()
    chooseAmbition(s,'estate')
    const house=nextGuideGoal(s).target
    updateWealthGoals(s,house-1)
    const active=s.ambition
    updateWealthGoals(s,house)
    const retired=s.ambition
    const ignored=['bogus',false,'__proto__','magnate',['control'],'lead'].map(key=>{
      const raw=JSON.parse(serialize(s))
      raw.state.ambition=key
      return deserialize(JSON.stringify(raw)).ambition
    })
    ;[active,retired,ignored.every(value=>value===undefined)]
  `)
  assert.deepEqual([...results],['estate',undefined,true])
})
