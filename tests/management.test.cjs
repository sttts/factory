const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a budget exception buys once, survives reload and does not increase the limit',()=>{
  const results=model(`
    const s=startShift()
    appointExecutive(s,7,'buying',1)
    if(s.management) throw Error('Cannot appoint at a competitor')
    s.money=100000
    const p=plantAt(s,7)
    tradeShares(s,p,51)
    p.stock.fill(0)
    appointExecutive(s,7,'buying',1)
    const unit=managementUnit(s,7)
    const before=s.money
    runExecutives(s)
    const proposed=!p.stock[12]&&s.money===before
    unit.modes.buying=2
    unit.policy.price=20
    changeLimit(s,7,'budget',1)
    const q=executiveProposal(s,7,'buying')
    runExecutives(s)
    runWorkshop(s,p,sites[7],1)
    const held=p.stock[12]===0&&s.money===before&&!p.started
    executeProposal(s,q,true)
    if(executeProposal(s,q,true)) throw Error('repeated approval')
    const copy=deserialize(serialize(s)),plant=plantAt(copy,7)
    const once=plant.stock[12]===q.qty&&copy.money===before-q.cost
    plant.stock[12]=0
    runExecutives(copy)
    const paused=!plant.stock[12]&&managementPolicy(copy,7).price===20
    const pending=executiveProposal(copy,7,'buying')
    appointExecutive(copy,7,'buying',2)
    const history=copy.management.reports[0].index
    ;[proposed,q.issue,held,once,paused,pending.issue,history,copy.management.reports.length]
  `)
  assert.deepEqual([...results],[true,'Preisgrenze',true,true,true,'Preisgrenze',1,1])
})

test('delegated purchases and sales continue under a live offer without duplicating standing orders',()=>{
  const results=model(`
    const s=startShift()
    s.money=100000
    for(const id of [1,4,7]) {
      const p=plantAt(s,id)
      tradeShares(s,p,51)
      setPlantDirector(s,p,true)
      p.stock.fill(0)
      for(const role of ['buying','production','sales']) {
        appointExecutive(s,id,role,2)
        managementUnit(s,id).modes[role]=2
      }
    }
    bidForPlant(s,6,20)
    const before=JSON.stringify(plantAt(s,6).offer)
    runExecutives(s)
    const active=[4,7].every(id=>plantAt(s,id).stock[sites[id].material]>0)
    const receipt=s.purchase.qty
    for(let i=0;i<15;i++) {
      for(const id of [4,7])runWorkshop(s,plantAt(s,id),sites[id],1)
      runExecutives(s)
    }
    const sold=[4,7].every(id=>plantAt(s,id).sold>0)
    const copy=deserialize(serialize(s))
    const pending=before===JSON.stringify(plantAt(copy,6).offer)
    copy.month++
    advanceNetwork(copy,step)
    ;[active,sold,pending,!!plantAt(copy,1).output,receipt===copy.purchase.qty]
  `)
  assert.deepEqual([...results],[true,true,true,true,true])
})

test('HQ delegates compare suppliers, reorder work, service once and respect the budget',()=>{
  const results=model(`
    const s=automatedShift()
    s.money=10000
    s.purchase=null
    s.embargo=0
    s.orderQueue=[{...s.contracts[0],due:10},{...s.contracts[1],due:3}]
    s.presses[0].health=18
    for(const role of Object.keys(mandates)) {
      appointExecutive(s,0,role,1)
      managementUnit(s,0).modes[role]=2
    }
    const cash=s.money
    runExecutives(s)
    runExecutives(s)
    handleMarket(s)
    const used=250-policyRemaining(s,0)
    const booked=supplierPurchases(s)
    const once=used===booked.reduce((sum,p)=>sum+p.cost,SERVICE_COST)&&s.money===cash-used
    const wage=managementSalary(s)
    const held=!!s.presses[0].service
    s.management.units[0].policy.stock=-1
    let invalid=false
    try { deserialize(serialize(s)) } catch { invalid=true }
    ;[booked.every(p=>p.vendor>0),booked.length,s.orderQueue[0].due,once,held,wage,invalid]
  `)
  assert.deepEqual([...results],[true,2,3,true,true,21,true])
})

test('the delivery calendar follows the same supplier, limits and manual approval as purchasing',()=>{
  const results=model(`
    const s=startShift()
    s.purchase=null
    s.money=10000
    s.autoBuy=false
    s.embargo=s.vendor
    s.materials[0]=1.25
    appointExecutive(s,0,'buying',2)
    const wait=orderPlan(s,s.job).issue
    const unit=managementUnit(s,0)
    unit.modes.buying=2
    unit.policy.price=1
    const limit=orderPlan(s,s.job).issue
    unit.policy.price=5
    const before=serialize(s)
    const plan=orderPlan(s,s.job),q=executiveProposal(s,0,'buying')
    const unchanged=serialize(s)===before
    runExecutives(s)
    ;[wait,limit,unchanged,plan.issue,q.vendor,s.purchase.vendor,s.purchase.cost===q.cost,plan.start>=s.purchase.arrives]
  `)
  assert.deepEqual([...results],['Einkaufsleitung · Vorschläge','Preisgrenze',true,'',1,1,true,true])
})

test('reviewing a real cheaper offer leaves the free switch running and payroll is deducted exactly once',()=>{
  const results=model(`
    const s=startShift()
    s.money=1000
    s.autoBuy=true
    s.purchase=null
    s.vendor=2
    s.available[0]=200
    s.stock[0]=s.feeder.qty=16
    manualRoutine(s,'buying')
    careerFirst(s,'buying',{qty:3})
    const before=serialize(s)
    const quote=businessAdvice(s).find(it=>it.quote)?.quote
    if(!quote||serialize(s)!==before) throw Error('Preview changed the current agreement')
    const draft={role:'buying',id:0,index:1,limits:{budget:100}}
    if(!signAppointment(s,0,'buying',draft)||signAppointment(s,0,'buying',draft)) throw Error('Duplicate signature')
    const q=executiveProposal(s,0,'buying')
    if(!commitProposal(s,q)) throw Error('Order refused')
    payManagement(s)
    const copy=deserialize(serialize(s)),report=copy.management.results.buying
    setMandate(copy,0,'buying',0)
    payManagement(copy)
    const salary=report.paid
    appointExecutive(copy,0,'buying',0)
    payManagement(copy)
    ;[quote.name,quote.difference,quote.salary,quote.qty,q.qty,q.cost,copy.vendor,copy.purchase.vendor,
      report.count,report.difference,salary,copy.money,copy.autoBuy,managementSalary(copy),managementPolicy(copy,0).budget]
  `,['business-advice'])
  assert.deepEqual([...results],['Rosa Vorrat',9,5,36,36,45,2,0,1,9,10,945,true,0,100])
})

test('no pitch for a late, unavailable, over-budget or unaffordable alternative',()=>{
  const results=model(`
    const s=startShift()
    s.money=1000
    s.autoBuy=true
    s.purchase=null
    s.vendor=2
    s.available[0]=200
    s.stock[0]=s.feeder.qty=4
    const late=buyerOpportunity(s)
    s.stock[0]=s.feeder.qty=16
    s.embargo=2
    const blocked=buyerOpportunity(s)
    s.embargo=-1
    managementUnit(s,0).policy.budget=10
    const over=buyerOpportunity(s)
    changeLimit(s,0,'budget',0)
    s.money=299
    const poor=buyerOpportunity(s)
    s.money=1000
    const ready=buyerOpportunity(s)
    ;[!!late,!!blocked,!!over,!!poor,!!ready]
  `,['business-advice'])
  assert.deepEqual([...results],[false,false,false,false,true])
})

test('technical authority respects machine exceptions, previous switches and a saved appointment',()=>{
  const result=model(`
    const s=startShift()
    const [a,b]=s.presses
    a.auto=false
    b.auto=true
    const draft={role:'technical',id:0,index:1,limits:{}}
    if(!signAppointment(s,0,'technical',draft,a)) throw Error('Missing appointment')
    const first=[careAuthority(s,a),careAuthority(s,b),serviceThreshold(s,a)]
    setLocalCare(s,b,true)
    const copy=deserialize(serialize(s)),[x,y]=copy.presses
    const second=[careAuthority(copy,x),careAuthority(copy,y),careEnabled(copy,x),serviceThreshold(copy,y)]
    appointExecutive(copy,0,'technical',0)
    ;[...first,...second,careEnabled(copy,x),careEnabled(copy,y),x.careLead,y.careLead]
  `)
  assert.deepEqual([...result],[2,2,38,2,0,true,20,false,true,undefined,undefined])
})
