'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

// A completed shipment at East Gate has earned a 195 M invoice due at the next month boundary.
const workshop=`
function eastGate(money) {
  const s=automatedShift(null,1,15731)
  arrangeWorkshop(s,1)
  Object.assign(s,{month:52,time:1579,purchase:null})
  s.network.holiday='verpasst'
  Object.assign(s.job,{price:195/s.job.qty,due:s.month})
  s.delivered=s.job.qty
  dispatch(s)
  refreshMarket(s)
  s.money=money
  s.time+=6
  Object.assign(s.contracts[1],{qty:84,price:5.60,due:57})
  return s
}
function quote(s) {
  const before=serialize(s)
  const next=automaticFollowUp(s,true)
  if(serialize(s)!==before) throw Error('Preview changed the company')
  return next
}
`

test('after the customer pays, a still unaffordable contract can give way to the new spot quote',()=>{
  const results=model(workshop+`
    const rows=[]
    const s=eastGate(23)
    for(const t of [s,deserialize(serialize(s))]) {
      const first=quote(t)
      handleMarket(t)
      rows.push(first.issue,first.order.qty,first.cashGap>0,!t.job&&!t.purchase,t.money)

      // The collection, wages and new offers belong to the same month boundary.
      t.time=53*MONTH
      monthEnd(t)
      const loaded=deserialize(serialize(t)),spot=marketLot(loaded,1)
      const next=quote(loaded)
      const cash=loaded.money
      handleMarket(loaded)
      rows.push(loaded.accounts.length,cash,loaded.contracts[1].qty,next.order.qty,next.estimate.plan.track,
        loaded.job?.spot,loaded.job?.source,loaded.job?.price===spot.price,loaded.job?.routeLine,
        loaded.purchase?.qty,loaded.money===cash-blankCost(loaded,1,spot.qty),loaded.debt)
    }
    rows
  `)
  const row=['Vorfinanzierung fehlt',84,true,true,23,0,193,84,24,0,true,'hilde',true,0,24,true,0]
  assert.deepEqual([...results],[...row,...row])
})

test('the contract wins if covered and only a funding gap justifies a smaller, profitable lot',()=>{
  const rows=model(workshop+`
    const rows=[]
    for(const variant of ['covered','short','late','loss','spotLoss','delay','small','manual']) {
      const s=eastGate(variant==='covered'?300:100)
      const contract=s.contracts[1]
      if(variant==='late') contract.due=s.month
      if(variant==='loss') contract.price=.50
      if(variant==='spotLoss') s.prices[1]=.50
      if(variant==='delay') {
        s.prices[1]=3.65
        if(orderCost(s,marketLot(s,1)).net<=0) throw Error('Expected positive machine-time margin')
      }
      if(variant==='small') {
        contract.qty=24
        s.money=49
      }
      if(variant==='manual') s.autoOrder=false
      const next=quote(s)
      handleMarket(s)
      rows.push([next?.issue,s.job?.qty,s.purchase?.qty])
    }
    rows
  `)
  const wait=issue=>[issue,undefined,undefined]
  assert.deepEqual(Array.from(rows,r=>[...r]),[
    ['',84,84],['',24,24],wait('Liefertermin gefährdet'),wait('Voraussichtlich unrentabel'),
    wait('Vorfinanzierung fehlt'),wait('Vorfinanzierung fehlt'),wait('Vorfinanzierung fehlt'),wait(undefined)
  ])
})

test('a spot alternative needs available steel and must justify starting ahead of a pending payment',()=>{
  const results=model(workshop+`
    const rows=[]
    for(const [available,stock,price] of [[23,0,6],[23,1,6],[24,0,4.65],[24,0,6]]) {
      const s=eastGate(100)
      s.available[1]=available
      s.stock[1]=stock
      s.prices[1]=price
      s.rates={1:[14,9,41,36,34]}
      const spot=marketLot(s,1),e=orderCost(s,spot)
      if(!e.plan.range||salesIssue(e)) throw Error('Expected normal spot quote with variable throughput')
      const next=quote(s)
      handleMarket(s)
      rows.push([next.issue,s.job?.qty,s.purchase?.qty])
    }
    rows
  `)
  const wait=['Vorfinanzierung fehlt',undefined,undefined]
  assert.deepEqual(Array.from(results,r=>[...r]),[wait,['',24,23],wait,['',24,24]])
})

test('a manual buyer can supply the suggested smaller sale without a second purchase',()=>{
  const result=model(workshop+`
    const s=eastGate(100)
    s.autoBuy=false
    handleMarket(s)
    const pending=pendingPurchase(s,1)
    const rows=[pending,!s.job&&!s.purchase,s.money]
    for(const qty of [pending-1,pending]) {
      const shop=structuredClone(s)
      if(!orderMaterials(shop,qty,1)) throw Error('Owner cannot place the suggested purchase')
      const t=deserialize(serialize(shop))
      handleMarket(t)
      rows.push(t.job?.qty,t.job?.spot,t.purchase?.qty,t.purchase?.automatic,t.money===shop.money,!t.autoBuy)
    }
    rows
  `)
  assert.deepEqual([...result],[24,true,100,undefined,undefined,23,false,true,true,24,true,24,false,true,true])
})

test('the smaller sale stays on the idle main line and leaves existing side-line commitments funded',()=>{
  const results=model(workshop+`
    const rows=[]
    for(const busy of [false,true]) {
      const s=eastGate(8000)
      const press=installBuilding(s,footprint(parallelTool(s,1),8,8,0))
      const bench=installBuilding(s,footprint('bench',9,5,0))
      if(!commission(s,press,bench,1)) throw Error('Missing second line')
      hireLineCrew(s)
      s.rates={1:[32]}
      if(busy) selectOrder(s,{...marketLot(s,1),qty:18,routeLine:1})
      s.money=busy?55:100
      const side=s.lines[0],id=side.lotId

      // Without a fixed route the shorter lot would go to the idle side line.
      const track=orderPlan(s,marketLot(s,1)).track
      const next=quote(s)
      handleMarket(s)
      rows.push([track,next.issue,next.estimate.plan.track,s.job?.qty,side.remaining,side.lotId===id])
    }
    rows
  `)
  assert.deepEqual(Array.from(results,r=>[...r]),[
    [1,'',0,24,0,true],[0,'Vorfinanzierung fehlt',0,undefined,18,true]
  ])
})

test('at 1× a cash sale pays once after reload and normal repeat orders resume',()=>{
  const result=model(`
    const seed=15731,found=company
    company=(...args)=>({...found(...args),seed})
    let s=automatedShift(null,1,seed)
    legacyPickup(s)
    arrangeWorkshop(s,1)
    s.money=185
    sharedBreaks(s,false)
    buildDoor(s,6)
    function advance(until) {
      while(!s.lost&&s.month<20&&!until()) {
        if(s.vendor===s.embargo) chooseVendor(s,s.vendor?0:1)
        tick(s,step/secondsPerDay,true)
      }
      if(!until()) throw Error('No recovery by month '+s.month)
    }

    // Put the decision after the third pickup, before the next payment. Local cutting changes
    // the pickup date and could otherwise leave a perfectly affordable contract already signed.
    advance(()=>s.deliveries===2&&!!s.job)
    s.autoOrder=false
    advance(()=>s.deliveries===3)
    s.money=80
    s.contracts[1].qty=84
    s.autoOrder=true
    advance(()=>s.job?.spot)
    const {lotId,qty,price}=s.job

    // The cash order's truck can queue behind a one-sheet refill for the preceding contract.
    const booked=supplierPurchases(s).at(-1)
    const rows=[s.accounts[0]?.month-s.month,s.contracts[1].qty,qty,price===s.prices[1],booked?.product===s.job.product&&booked.qty]
    s=deserialize(serialize(s))
    const receipts=()=>s.settlements.rows.filter(r=>r.lotId===lotId)
    advance(()=>receipts().length&&s.job&&!s.job.spot)
    const [paid]=receipts()
    ;[...rows,receipts().length,paid.source,paid.qty,paid.margin>0,paid.proceeds===100*Math.round(qty*price),
      s.job.source,s.job.lotId!==lotId,s.debt,s.money>0]
  `)
  assert.deepEqual([...result],[1,84,24,true,24,1,'hilde',24,true,true,'hilde',true,0,true])
})
