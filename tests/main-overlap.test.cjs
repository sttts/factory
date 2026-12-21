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
      bad(t=>t.delivered++),bad(t=>t.runout.hauled=t.runout.qty),bad(t=>delete t.job)]
  `)
  assert.deepEqual([...result],[true,true,true,true,true])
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
