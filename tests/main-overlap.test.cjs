'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const fs=require('node:fs')
const path=require('node:path')

const workshop=`
  let s=automatedShift(null,0,112350)
  arrangeWorkshop(s,0)
  sharedBreaks(s,false)
  buildDoor(s,6)
  s.skills.push(1,2)
  s.autoOrder=false
  s.money=8000
  function advance(until) {
    for(let i=0;i<42000&&!until();i++) tick(s,step/secondsPerDay,true)
    if(!until()) throw Error('Stalled at '+s.time)
  }
  function reload() {s=deserialize(serialize(s))}
`

for(const id of [0,2]) test('the original machines start a signed '+(id?'different':'matching')+' product while the first truck is loading',()=>{
  const result=model(workshop+`
    s.stock[${id}]+=80
    selectOrder(s,{...marketLot(s,${id}),qty:24,routeLine:0})
    const first=s.job.lotId,next=s.orderQueue[0].lotId
    advance(()=>s.runout)
    reload()
    const old=s.runout
    const checks=[
      old.lotId===first&&s.job.lotId===next&&s.delivered===0,
      old.delivered>0&&old.delivered<old.qty&&hauled(old)>0,
      mainTransit(s)+s.waiting+s.packed+s.lift.load+old.delivered===old.qty,
      !s.deliveries&&!s.accounts.some(a=>a.lotId===first&&!a.instalment),
      !!s.setup===Boolean(${id})&&!cartStock(s)
    ]

    // Even a full buffer cannot be taken to the previous order's packing table.
    advance(()=>cartStock(s)>0)
    reload()
    checks.push(s.runout?.lotId===first&&!cartBatch(s)&&!packedOnLine(s,s.job),
      activeStations(s).every(p=>p.made===p.buffer&&p.buffer<=bufferLimit(s,'cart')),
      loadingList(s).rows.every(r=>r.lot===s.runout))
    advance(()=>s.deliveries===1)
    reload()
    checks.push(!s.runout&&s.job.lotId===next&&s.lastBill.lotId===first&&s.lastBill.product===0,
      s.shipment.id===0&&s.totalSales===120&&s.delivered===0)
    advance(()=>s.settlements.rows.length===2)
    const find=n=>s.settlements.rows.find(r=>r.lotId===n)
    checks.push(find(first).qty===120&&find(first).product===0&&find(first).proceeds===36000,
      find(next).qty===24&&find(next).product===${id}&&find(next).shipped>find(first).shipped,
      s.totalSales===144&&s.deliveries===2&&!Object.keys(s.settlements.open).length)
    checks
  `)
  assert.deepEqual([...result],Array(13).fill(true))
})

test('a save cannot reassign the old pallet, lose a unit or invent a second serial',()=>{
  const result=model(workshop+`
    selectOrder(s,marketLot(s,0))
    advance(()=>s.runout)
    const saved=serialize(s)
    const bad=mutate=>{
      const data=JSON.parse(saved)
      mutate(data.state)
      try {deserialize(JSON.stringify(data));return false} catch {return true}
    }
    ;[bad(t=>t.runout.delivered++),bad(t=>t.runout.lotId=t.job.lotId),
      bad(t=>t.delivered++),bad(t=>t.runout.hauled=t.runout.qty),bad(t=>delete t.job),
      bad(t=>t.toLift=t.packed+1),bad(t=>t.atLift=-1),bad(t=>t.toLift=.5)]
  `)
  assert.deepEqual([...result],Array(8).fill(true))
})

// An export from version seven, with a Christmas payment, one full truck and two signed successors.
test('a saved tin order changes tools twice without changing the owner of the last cart',()=>{
  const text=fs.readFileSync(path.join(__dirname,'fixtures/factory-7-queue.json'),'utf8')
  const result=model(workshop+`
    s=deserialize(${JSON.stringify(text)})
    const turns=[]
    while(s.settlements.rows.length<3&&s.time<360) {
      const current=s.job?.lotId
      tick(s,step/secondsPerDay,true)
      if(s.runout&&current!==s.job.lotId) {
        reload()
        turns.push([s.runout.lotId,s.job.lotId,s.setup?.product])
        if(!s.setup||cartStock(s)) throw Error('missing changeover')
        const before=s.setup.remaining
        tick(s,step/secondsPerDay,true)
        reload()
        if(s.setup.remaining>=before||cartStock(s)) throw Error('bad setup clock')
        advance(()=>cartStock(s)>0)
        reload()
      }
    }
    const rows=s.settlements.rows.map(r=>[r.lotId,r.product,r.qty]).sort()
    JSON.stringify([turns,rows,s.totalSales,s.deliveries,Object.keys(s.settlements.open)])
  `)
  assert.deepEqual(JSON.parse(result),[[[1,2,2],[2,3,0]],[[1,0,120],[2,2,13],[3,0,7]],140,3,[]])
})

for(const mixed of [false,true]) test('a reservation fixed to H overlaps with a '+(mixed?'busy':'free')+' parallel line',()=>{
  const result=model(workshop+`
    s.network.holiday='verpasst'
    const press=installBuilding(s,footprint(parallelTool(s,0),8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,bench,0)) throw Error('missing line')
    hireLineCrew(s)
    if(${mixed}) {
      s.stock[0]+=200
      startSideOrder(s,s.lines[0],{...marketLot(s,0),qty:136,spot:false,price:8,due:13,name:'Versandhaus Eil & Weile'})
    }
    selectOrder(s,{...marketLot(s,0),qty:18,routeLine:0})
    const next=s.orderQueue[0].lotId
    advance(()=>mainCleared(s))
    const release=s.time,plans=orderOutlook(s)
    const prediction=plans.get(s.orderQueue[0])
    const checks=[prediction.track===0,prediction.start===release,plans.get(s.job).load>release]
    advance(()=>s.job?.lotId===next)
    reload()
    checks.push(s.time-release<1,s.runout?.lotId===1,s.job.routeLine===0,!!s.lines[0].remaining===${mixed})
    const old=s.runout
    let shared=false
    const sent=new Map([old,s.lines[0]].map(o=>[o.lotId,hauled(o)]))
    for(let i=0;i<32000&&s.settlements.rows.length<${mixed?3:2};i++) {
      const prior=s.shipment
      tick(s,step/secondsPerDay,true)
      if(prior===s.shipment) continue
      const {items}=s.shipment
      shared||=items.length>1&&items.some(o=>o.lotId===1)
      for(const row of items) {
        const {lotId,done,now,qty}=row
        if(done!==(sent.get(lotId)||0)+now||done>qty) throw Error('wrong manifest')
        if(done<qty&&s.accounts.some(a=>a.lotId===lotId)) throw Error('early invoice')
        sent.set(lotId,done)
      }
      reload()
    }
    const rows=s.settlements.rows
    checks.push(shared===${mixed},sent.get(1)===120,sent.get(next)===18,
      rows.length===${mixed?3:2},rows.every(r=>sent.get(r.lotId)===r.qty),
      s.totalSales===${mixed?274:138},s.ledger.filter(b=>b.reason.startsWith('Fracht')).length===${mixed?2:1})
    checks
  `)
  assert.deepEqual([...result],Array(14).fill(true))
})

test('product specialists finish their own packing shift and the old truck remains identifiable in diagnostics',()=>{
  const text=model(workshop+`
    for(const n of [2,3,4]) if(!assignScope(s,s.workers[n],{product:0})) throw Error('missing assignment')
    s.stock[2]=80
    selectOrder(s,marketLot(s,2))
    advance(()=>s.runout)
    reload()
    advance(()=>cartStock(s))
    if(s.posts.slice(2,5).join(',')!=='2,3,4') throw Error('lost original handlers')
    observeFactoryLog(s)
    const report=factoryReport(s)
    advance(()=>s.deliveries===1)
    advance(()=>s.posts.slice(2,5).every(n=>n==null))
    if(s.lastBill.product!==0||s.job.product!==2||s.delivered) throw Error('wrong product')
    report
  `,['diagnostic-log'])
  assert.match(text,/Stammwerk · Schmuckdosen · 0 \/ 24/)
  assert.match(text,/Versand · Blechdosen · \d+ \/ 120/)
})

test('rail, heavy freight, flight and launch retain their own handover through a change to tins and a reload',()=>{
  const result=require('./production-journey.cjs')(`
    const saved=openWorks(0,0,1)
    const checks=[]
    for(const id of [35,50,13,14]) {
      let s=deserialize(saved)
      const first=startTarget(s,id)
      selectOrder(s,{...marketLot(s,0),qty:18})
      let resumed=false
      for(let i=0;i<4200&&s.deliveries<3;i++) {
        advance(s,.1)
        if(s.outbound&&s.runout&&!resumed) {
          s=deserialize(serialize(s))
          resumed=s.outbound.product===id&&s.runout.lotId===first.lotId&&s.job.product===0&&s.deliveries===1
        }
      }
      const [tins,prior]=s.settlements.rows
      checks.push(resumed&&s.deliveries===3&&tins.product===0&&tins.qty===18&&
        prior.product===id&&prior.qty===first.qty&&prior.lotId===first.lotId)
    }
    checks
  `)
  assert.deepEqual([...result],[true,true,true,true])
})
