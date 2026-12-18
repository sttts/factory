const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const guide=code=>model(code,['guide','guide-stages'])

test('the first unfinished chapter advances once per certificate and keeps all earlier dates',()=>{
  const result=guide(`
    let s=startShift()
    const stages=[]
    for(const c of chapters.slice(0,4)) {
      stages.push(currentGuideStage(s))
      s.time+=1
      noteAchievement(s,c.key)
      s=deserialize(serialize(s))
      if(s.achievements[c.key]?.time!==s.time) throw Error('Lost date '+c.key)
    }
    stages.concat(currentGuideStage(s))
  `)
  assert.deepEqual([...result],[0,1,2,3,4])
})

test('an early title stays on the last chapter across reload and later milestones',()=>{
  const results=guide(`
    const s=startShift(),stages=[]
    const sample=()=>stages.push(currentGuideStage(deserialize(serialize(s))))
    sample()
    s.deliveries=1
    sample()
    s.skills.push(1)
    sample()
    s.money=100000
    for(let i=1;i<=magnateGoal;i++) tradeShares(s,plantAt(s,i),51)
    checkChapters(s)
    if(!careerDone(s,'chapter5')) throw Error('Early control must count')
    sample()
    if(chapters.slice(0,4).some(c=>careerDone(s,c.key))) throw Error('Invented workshop evidence')

    // Later certificates cannot restart the guide.
    for(const c of chapters.slice(0,4)) {
      noteAchievement(s,c.key)
      sample()
    }
    stages
  `)
  assert.deepEqual([...results],[0,0,0,4,4,4,4,4])
})

test('the first changeover fits the era, budget and founding industry',()=>{
  const results=guide(`
    const choices=[0,1,9,16].map(k=>{
      const s=startShift(null,k)
      const now=guideProduct(s)
      if(techIssue(s,productTech(now))) throw Error('unavailable')
      s.month=2
      s.time=s.month*MONTH
      return [now,guideProduct(s)]
    })
    const s=startShift()
    s.money=80
    const cheap=guideProduct(s)
    s.research={id:productTech(16),remaining:2}
    choices.flat().concat(cheap,guideProduct(s))
  `)
  assert.deepEqual([...results],[1,1,9,15,10,10,1,17,9,16])
})

test('the investment example reserves paid deliveries only once, behind earlier orders',()=>{
  const results=guide(`
    const s=startShift()
    s.skills.push(1)
    s.purchase={qty:10,product:1,arrives:2}
    s.stock[1]=7
    s.receipt={qty:7,product:1}
    const saved=serialize(s)
    const {id,qty,estimate,raw,balance}=guideInvestmentDemo(s)
    const unchanged=saved===serialize(s)
    selectOrder(s,s.contracts[1])
    const next=guideInvestmentDemo(s)
    ;[id,qty===s.contracts[1].qty-17,raw===blankCost(s,id,qty),
      balance===forecastCash(s).next-raw-estimate.investment,unchanged,next.qty===marketLot(s,id).qty]
  `)
  assert.deepEqual([...results],[1,true,true,true,true,true])
})

test('the guide and margin use the substitute supplier selected during a shortage',()=>{
  const results=guide(`
    const s=startShift()
    s.skills.push(1)
    s.money=10000
    s.embargo=s.vendor
    const original=orderCost(s,s.contracts[1])
    appointExecutive(s,0,'buying',2)
    managementUnit(s,0).modes.buying=2
    const before=serialize(s)
    const {id,order,vendor,raw,qty}=guideInvestmentDemo(s)
    const cost=orderCost(s,order)
    ;[id,vendor,qty===order.qty,raw===blankCost(s,id,qty,100,1),cost.materials>original.materials,before===serialize(s)]
  `)
  assert.deepEqual([...results],[1,1,true,true,true,true])
})

test('a routine service and a blocked cart do not hide another failed press',()=>{
  const results=guide(`
    const s=startShift(),[a,b]=s.presses
    a.health=40
    service(s,a)
    b.health=0
    const physical=stoppage(s)[1],fix=workProblem(s).action
    s.cart.stopped=true
    const stops=[...productionStops(s)].map(([,reason])=>remedyFor(s,reason)?.action).filter(Boolean)
    const d=stationData(s,b)
    ;[physical,fix,...stops,d.status,d.cause===s.cart]
  `)
  assert.deepEqual([...results],['Bodenpresse · Wartung','panel:press1','find','panel:press1','Defekt',false])
})
