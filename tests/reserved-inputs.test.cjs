'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

// Keep a signed tin order ahead of the side line's tools in the common book.
const workshop=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  sharedBreaks(s,false)
  buildDoor(s,6)
  s.skills.push(1)
  s.money=8000
  s.talks=s.network.buyParts=s.autoBuy=s.autoOrder=false
  s.network.holiday='verpasst'
  hireLineCrew(s)
  if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
  while(s.remodel&&s.time<30) tick(s,.1,false)
  const line=()=>s.lines[0]
  const sign=(product,qty,routeLine)=>selectOrder(s,{...marketLot(s,product),qty,routeLine})
  const start=qty=>{
    s.stock[1]=qty
    sign(1,qty,line().id)
    storeSupply(s,'join',qty)
    s.available[1]=140
    s.network.buyParts=s.autoBuy=true
    sign(0,24,0)
  }
  const rows=()=>materialSchedule(s,orderOutlook(s)).filter(r=>r.stock.id===1)
  const reload=()=>{s=deserialize(serialize(s))}
`

test('one truck replenishes both steel and frames while the old side lot is still running',()=>{
  const results=model(workshop+`
    start(36)
    const first=line().lotId
    sign(1,60,line().id)
    const next=s.orderQueue[1]
    const until=check=>{
      for(let i=0;i<18000&&!check();i++) tick(s,step/secondsPerDay,true)
      if(!check()) throw Error('stalled on day '+s.time)
    }
    const preview=serialize(s)
    const needs=rows()
    const checks=[needs.length===2,needs.every(r=>r.demand.missing===60),serialize(s)===preview]
    until(()=>s.purchase)
    checks.push(line().lotId===first,s.purchase.product===1,s.purchase.qty===60,s.purchase.automatic,
      pendingPart(s,'join')===60,rows().every(r=>!r.demand.missing&&r.places.inbound===60))
    reload()
    until(()=>!s.purchase&&!s.receipt)
    checks.push(line().lotId===first,s.stock[1]===lineRawNeed(line())+60,suppliedParts(s,'join')===s.stock[1])
    reload()
    until(()=>line().lotId===next.lotId&&s.stock[1]<60)
    checks.push(suppliedParts(s,'join')===59,s.ledger.filter(r=>r.reason==='Stahlblech × 60').length===1)
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('a short side order needs no pace sample to pre-order, but a quote alone spends nothing',()=>{
  const results=model(workshop+`
    start(4)
    const before=s.money
    handleMarket(s)
    const checks=[!s.purchase,s.money===before]
    sign(1,60)
    const plan=orderOutlook(s).get(s.orderQueue[1])
    checks.push(plan.track===1,plan.start===null,rows().every(r=>r.orderBy===null))
    reload()
    handleMarket(s)
    checks.push(s.purchase?.qty===60,pendingPart(s,'join')===60)
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('the side reservation obeys the buying switch, reserve, quota and pull limit',()=>{
  const results=model(workshop+`
    start(4)
    sign(1,60,1)
    const saved=serialize(s),checks=[]
    for(const mode of ['manual','reserve','sold out','quota','pull','paid']) {
      s=deserialize(saved)
      if(mode==='manual') s.autoBuy=false
      if(mode==='reserve') {
        s.accounts=[{month:s.month+1,amount:84}]
        s.money=buyingReserve(s)
      }
      if(mode==='sold out') s.available[1]=0
      if(mode==='quota') s.available[1]=8
      if(mode==='pull') {
        s.network.upgrades.push(jitTech)
        s.productionMode='jit'
      }
      if(mode==='paid') s.stock[1]+=60
      const before=s.money,raw=purchaseLot(s,1,60)
      handleMarket(s)
      if(mode==='quota') checks.push(s.purchase?.qty===8,pendingPart(s,'join')===8)
      else if(mode==='pull') checks.push(raw<60,s.purchase?.qty===raw,pendingPart(s,'join')===raw)
      else if(mode==='paid') checks.push(s.purchase?.qty===0,pendingPart(s,'join')>0,s.money===before)
      else checks.push(!s.purchase,s.money===before)
    }
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('a later main reservation cannot claim the next side lot’s sheets, frames or prepaid delivery',()=>{
  const rows=model(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoBuy=s.autoOrder=false
    s.money=8000
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
    while(s.remodel&&s.time<30) tick(s,.1,false)
    for(const routeLine of [1,0,0,1]) selectOrder(s,{...marketLot(s,1),qty:24,routeLine})
    for(const o of s.objects) if(o.type==='join'||o.type==='stamp') o.stopped=true
    const active=stockForecast(s,1).needed
    const results=[]
    for(const extra of [0,36,48]) for(const truck of [0,12]) {
      s.stock[1]=active+extra
      s.network.supplied={join:s.stock[1]-(s.network.parts.join||0)}
      s.purchase=truck?{product:1,vendor:0,qty:truck,parts:[{type:'join',qty:truck}],arrives:s.time+9}:null
      const needs=purchaseNeeds(s).find(r=>r.stock.id===1)
      const frames=componentDemand(s,1).find(r=>r.type==='join')
      const rows=materialSchedule(s,orderOutlook(s))
      const raw=rows.find(r=>!r.part&&r.stock.id===1)
      const expected=Math.max(0,48-extra-truck)
      results.push([needs?.missing||0,frames.needed,raw.demand.missing,raw.reorder.missing,expected,72-extra-truck])
    }
    results
  `)
  for(const [steel,frames,overview,reorder,expected,all] of rows) {
    assert.deepEqual([steel,frames,reorder,overview],[expected,expected,expected,all])
  }
})

// Rolls can arrive after a driver has already picked up paper for the current batch.
const books=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.skills.push(25,26)
  s.money=8000
  s.job=s.purchase=null
  s.lastReceipt=0
  s.autoBuy=s.autoOrder=s.talks=false
  hireLineCrew(s)
  const until=check=>{
    for(let i=0;i<1000&&!check();i++) tick(s,.1,false)
    if(!check()) throw Error('stalled on day '+s.time)
  }
  if(!orderRemodel(s,parallelPlan(s,26).plan)) throw Error('commission')
  until(()=>!s.remodel)
  s.stock[26]=12
  s.available[26]=100
  storeSupply(s,'stamp',24)
  const sign=()=>selectOrder(s,{...marketLot(s,26),qty:12,routeLine:1})
  sign()
  until(()=>inputLoad(s,1,'blank')?.carrying===12)
  sign()
  const missing=()=>purchaseNeeds(s)[0]?.missing||0
  const forecast=()=>orderOutlook(s).get(s.orderQueue[0]).buy
`

test('paper left on a line covers its next books after local rolls or kits replace the first lot',()=>{
  const results=model(books+`
    const saved=serialize(s),results=[]
    for(const kit of [false,true]) for(const reload of [false,true]) {
      s=deserialize(saved)
      if(kit) s.components={25:12}
      else s.network.parts.pulp=12
      s.autoBuy=true
      const row=[missing(),forecast()]
      until(()=>lineRawNeed(s.lines[0])===3)
      if(reload) s=deserialize(serialize(s))
      row.push(inputLoad(s,1,'blank').qty,inputLoad(s,1,'pulp').qty,missing(),forecast(),purchaseBudget(s).committed)
      until(()=>s.deliveries===2)
      results.push([...row,s.stock[26],s.money])
    }
    results
  `)
  for(const row of results) assert.deepEqual([...row],[0,0,12,3,0,0,2.4,0,8018.72])
})

test('only unused paper rolls over, and the next books can claim it only once',()=>{
  const result=model(books+`
    s.network.parts.pulp=6
    sign()
    s=deserialize(serialize(s))
    const [next,later]=s.orderQueue
    ;[missing(),forecast(),purchaseBudget(s,next).plan.buy,orderOutlook(s).get(later).buy]
  `)
  assert.deepEqual([...result],[6,6,6,12])
})

test('moving the next books to a different line does not release reserved paper',()=>{
  const result=model(books+`
    s.network.parts.pulp=12
    if(!orderRemodel(s,finishPlan(s,26).plan)) throw Error('commission')
    until(()=>!s.remodel)
    const before=missing()
    if(!assignOrderLine(s,s.orderQueue[0],0)) throw Error('assignment')
    s=deserialize(serialize(s))
    ;[before,inputLoad(s,1,'blank').qty,missing(),forecast()]
  `)
  assert.deepEqual([...result],[0,12,12,12])
})
