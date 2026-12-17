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
    const once=used===s.purchase.cost+SERVICE_COST&&s.money===cash-used
    const wage=managementSalary(s)
    const held=!!s.presses[0].service
    s.management.units[0].policy.stock=-1
    let invalid=false
    try { deserialize(serialize(s)) } catch { invalid=true }
    ;[s.purchase.vendor>0,s.orderQueue[0].due,once,held,wage,invalid]
  `)
  assert.deepEqual([...results],[true,3,true,true,21,true])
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
