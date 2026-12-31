'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.skills.push(1)
  s.money=8000
  s.talks=s.network.buyParts=false
  s.stock[1]=100
  hireLineCrew(s)
  if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
  const until=(check,observe=false)=>{
    const dt=observe?step/secondsPerDay:.1
    for(let i=0;i<180/dt&&!check();i++) tick(s,dt,observe)
    if(!check()) throw Error('Stalled at '+s.time)
  }
  until(()=>!s.remodel)
  selectOrder(s,{...marketLot(s,1),qty:18,routeLine:s.lines[0].id})
  const line=()=>s.lines[0]
  const amount=()=>s.ledger.filter(e=>e.reason==='Zulieferteile · Werkzeugkästen').reduce((n,e)=>n-e.amount,0)
  const row=()=>materialSchedule(s,orderOutlook(s)).find(r=>r.part==='join')
  const outlook=()=>orderOutlook(s).get(line())
  const reload=()=>{s=deserialize(serialize(s))}
`

for(const auto of [false,true]) test('toolbox frames from the supplier travel to line one · '+(auto?'automatic':'manual'),()=>{
  const result=model(workshop+`
    for(let i=0;i<100;i++) tick(s,.1,false)
    const checks=[!s.purchase,!line().formed,row().demand.missing===18]
    s.network.buyParts=true
    const before=serialize(s),terms=componentQuote(s,1).terms
    checks.push(!orderComponents(s,1,terms+'x'),before===serialize(s))
    if(${auto}) until(()=>s.purchase)
    else checks.push(orderComponents(s,1,terms))
    reload()
    checks.push(s.purchase.product===1,s.purchase.automatic===${auto},deliveryCargo(s.purchase)==='18 × Schweißrahmen',
      !incomingSupplies(s,1).length,row().incoming===18,!row().stock.qty,!orderComponents(s,1,terms))
    checks.push(!outlook().assumesSupply,outlook().inputs.components[0].incoming===18)
    until(()=>s.receipt?.parts)
    reload()
    checks.push(row().places.unloading===18,!suppliedParts(s,'join'),!amount(),s.stock[1]===100,!line().formed)
    checks.push(!outlook().assumesSupply,outlook().inputs.components[0].unloading===18)
    until(()=>!s.receipt)
    reload()
    checks.push(suppliedParts(s,'join')===18,!amount(),!componentQuote(s,1))
    checks.push(!outlook().assumesSupply,!outlook().inputs.components[0].left)
    until(()=>line().formed)
    reload()
    checks.push(suppliedParts(s,'join')===17,amount()===.4,s.stock[1]===99)
    checks.push(!outlook().assumesSupply,!outlook().inputs.components[0].left)
    until(()=>!line().remaining)
    checks.push(!suppliedParts(s,'join'),bankAmount(amount())===7.2,s.stock[1]===82,!s.purchase)
    checks
  `)
  assert.ok(result.every(Boolean),JSON.stringify(result))
})

test('a newly hired receiver can take over a consignment before the first walking tick',()=>{
  const result=model(workshop+`
    s.network.buyParts=true
    until(()=>s.receipt?.parts)
    const clerk=employee(s,8)
    train(s,clerk)
    roster(s,mapOf(s))
    const vacancy=outlook().issue
    s.applicants.unshift({...candidate(s),job:clerk.job,trait:0})
    if(!hire(s,0)) throw Error('hire')
    roster(s,mapOf(s))
    const replacement=employee(s,8),before=serialize(s)
    const plan=outlook()
    const stable=before===serialize(s)&&!replacement.agent&&replacement.entryAt===s.time
    reload()
    const ramp=outlook().inputs.components[0].unloading
    until(()=>!line().remaining)
    ;[vacancy,stable,plan.issue!=='Anlieferung · unbesetzt',ramp,bankAmount(amount()),suppliedParts(s,'join')]
  `)
  assert.deepEqual([...result],['Anlieferung · unbesetzt',true,true,18,7.2,0])
})

test('a measured one-piece repeat waits for its frame before loading, even after a reload',()=>{
  const result=model(workshop+`
    s.network.buyParts=true
    until(()=>!line().remaining,true)
    selectOrder(s,{...marketLot(s,1),qty:1,routeLine:line().id})
    const lotId=line().lotId
    if(!lotId||!s.freight.some(o=>o.line===line().id)) throw Error('The active repeat should overlap the first shipment')
    const forecast=()=>orderOutlook(s).get(line())
    until(()=>s.purchase,true)
    const due=s.purchase.arrives
    const first=forecast()
    reload()
    const second=forecast()
    until(()=>s.settlements.rows.some(o=>o.lotId===lotId),true)
    ;[first.measured,first.start>=due,first.load>due,second.start===first.start,second.load===first.load,
      s.time>due,bankAmount(amount())===7.6]
  `)
  assert.ok(result.every(Boolean),JSON.stringify(result))
})

test('two signed lots reserve consigned frames once, still payable on use',()=>{
  const result=model(workshop+`
    s.network.buyParts=true
    storeSupply(s,'join',10)
    s.purchase={product:1,qty:0,vendor:0,arrives:s.time+9,parts:[{type:'join',qty:11}]}
    selectOrder(s,{...marketLot(s,1),qty:7,routeLine:line().id})
    const before=serialize(s)
    const plans=orderOutlook(s)
    const rows=[line(),s.orderQueue[0]].map(o=>{
      const p=plans.get(o),c=p.inputs.components[0]
      return [c.left,c.incoming,p.assumesSupply,bankAmount(p.inputs.parts-p.inputs.owned)]
    })
    ;[rows,!amount(),before===serialize(s)]
  `)
  assert.deepEqual(structuredClone(result),[[[0,8,false,7.2],[4,3,true,2.8]],true,true])
})

test('the first toolbox pallet bypasses the warehouse walk and covers the clerk unloading the balance',()=>{
  const result=model(`
    const s=startShift(null,1,112350)
    const before=orderOutlook(s).get(s.job)
    const expected=s.purchase.arrives
    const frames=supplierLoads(s,p=>p.parts?.find(item=>item.type==='join')?.qty||0)
    const [initial]=supplyReadiness(s,1,frames,'join')
    for(let i=0;i<200&&!s.receipt?.parts;i++) tick(s,.1,false)
    const after=orderOutlook(s).get(s.job)
    ;[before.start===expected,initial.firstQty,suppliedParts(s,'join'),
      after.inputs.components[0].unloading,after.start===s.time,!after.assumesSupply]
  `)
  assert.deepEqual([...result],[true,24,24,60,true,true])
})

test('one truck carries the signed sets, with stock and raw substitutes counted once',()=>{
  const result=model(`
    const s=startShift()
    s.job=s.purchase=null
    s.skills.push(12)
    s.money=8000
    s.available[12]=60
    startJob(s,{...marketLot(s,12),qty:12})
    s.network.parts.mirror=2
    storeSupply(s,'mirror',4)
    orderMaterials(s,12,12)
    const loaded=deserialize(serialize(s))
    const invalid=JSON.parse(serialize(s))
    invalid.state.purchase.parts.push(invalid.state.purchase.parts[0])
    let rejected=false
    try {deserialize(JSON.stringify(invalid))} catch {rejected=true}
    ;[loaded.purchase.qty,loaded.purchase.parts.length,pendingPart(loaded,'mirror'),pendingPart(loaded,'engine'),
      !componentQuote(loaded,12),loaded.available[12],rejected,
      products.every((_,id)=>componentDemand(s,id).every(r=>!substitutesRaw(id,r.type)))]
  `)
  assert.deepEqual([...result],[12,4,6,12,true,48,true,true])
})

// Paper held as rolls or as an internal lot replaces raw printing paper, but books still need covers.
for(const side of [false,true]) test('order covers with paper substitutes on the '+(side?'side':'main')+' line',()=>{
  const results=model(`
    const results=[]
    for(const kit of [false,true]) {
      let s=startShift(null,0,112350)
      arrangeWorkshop(s,0)
      s.skills.push(25,26)
      s.money=8000
      s.job=s.purchase=null
      s.lastReceipt=0
      s.autoBuy=s.autoOrder=s.talks=false
      if(${side}) hireLineCrew(s)
      const q=${side}?parallelPlan(s,26):finishPlan(s,26)
      if(q.issue||!orderRemodel(s,q.plan)) throw Error(q.issue||'commission')
      for(let i=0;i<500&&s.remodel;i++) tick(s,.1,false)
      selectOrder(s,{...marketLot(s,26),qty:12,routeLine:${side}?s.lines[0].id:0})
      tick(s,.1,false)
      results.push(!s.purchase)

      // Restore just the paper and let the normal buyer procure exactly one set of covers.
      if(kit) s.components={25:12}
      else s.network.parts.pulp=12
      s=deserialize(serialize(s))
      for(let i=0;i<50&&!s.purchase;i++) tick(s,.1,false)
      results.push(s.purchase?.automatic===true,s.purchase?.qty===0,pendingPart(s,'stamp')===12,
        !pendingPart(s,'pulp'),s.purchase&&deliveryCargo(s.purchase)==='12 × Buchdeckel')
      s=deserialize(serialize(s))
      for(let i=0;i<1350&&!s.deliveries;i++) tick(s,.1,false)
      results.push(s.deliveries===1,!s.stock[26],!s.network.parts.pulp,!stores(s,25),!suppliedParts(s,'stamp'),!s.purchase)
    }
    results
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})
