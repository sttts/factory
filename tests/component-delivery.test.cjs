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
  const until=check=>{
    for(let i=0;i<1800&&!check();i++) tick(s,.1,false)
    if(!check()) throw Error('Stalled at '+s.time)
  }
  until(()=>!s.remodel)
  selectOrder(s,{...marketLot(s,1),qty:18,routeLine:s.lines[0].id})
  const line=()=>s.lines[0]
  const amount=()=>s.ledger.filter(e=>e.reason==='Zulieferteile · Werkzeugkästen').reduce((n,e)=>n-e.amount,0)
  const row=()=>materialSchedule(s,orderOutlook(s)).find(r=>r.part==='join')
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
    until(()=>s.receipt?.parts)
    reload()
    checks.push(row().places.unloading===18,!suppliedParts(s,'join'),!amount(),s.stock[1]===100,!line().formed)
    until(()=>!s.receipt)
    reload()
    checks.push(suppliedParts(s,'join')===18,!amount(),!componentQuote(s,1))
    until(()=>line().formed)
    reload()
    checks.push(suppliedParts(s,'join')===17,amount()===.4,s.stock[1]===99)
    until(()=>!line().remaining)
    checks.push(!suppliedParts(s,'join'),bankAmount(amount())===7.2,s.stock[1]===82,!s.purchase)
    checks
  `)
  assert.ok(result.every(Boolean),JSON.stringify(result))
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
