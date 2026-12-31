'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Cans on the main line, toolboxes at the second press. Each box needs a sheet and a frame.
const workshop=`
  let s=startShift(null,0,112350)
  if(typeof previousRules!=='undefined') legacyPickup(s)
  arrangeWorkshop(s,0)
  sharedBreaks(s,false)
  buildDoor(s,6)
  s.skills.push(1)
  s.money=8000
  s.stock[1]=36
  s.talks=s.network.buyParts=s.autoBuy=s.autoOrder=false
  s.network.holiday='verpasst'
  hireLineCrew(s)
  if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
  while(s.remodel&&s.time<30) tick(s,.1,false)
  function start() {
    selectOrder(s,{...marketLot(s,1),qty:36,routeLine:s.lines[0].id,spot:false,due:10})
    for(let i=0;i<20;i++) tick(s,.1,false)
    s.network.buyParts=true
  }
  const read=()=>materialSchedule(s,orderOutlook(s))
  const frame=()=>read().find(r=>r.part==='join')
  const reload=()=>{s=deserialize(serialize(s))}
`

test('sheets and frames share the same order point even before the automatic top-up',()=>{
  const results=model(workshop+`
    start()
    const result=[]
    for(const n of [36,24,23,22,12,10,9,5,1,0]) {
      s.stock[1]=n
      s.network.supplied={join:n}
      const before=serialize(s)
      const rows=read().filter(r=>r.stock.id===1)
      const flags=rows.map(r=>[r.rank,r.demand.missing,r.stock.cover,r.stock.lead,r.orderBy])
      if(rows.length!==2||!rows.some(r=>r.part==='join')||JSON.stringify(flags[0])!==JSON.stringify(flags[1]))
        throw Error('Inconsistent coverage '+n+' '+JSON.stringify(flags))
      if(serialize(s)!==before) throw Error('Stock preview changed the game')
      reload()
      const a=frame()
      if(a.orderBy!==rows[0].orderBy||a.rank!==rows[0].rank) throw Error('Reload changed the alarm')
      if(n<36&&a.orderBy!==a.stock.cover-a.plan.lead) throw Error('Missing order point')
      result.push([n,a.rank,a.demand.missing,a.orderBy==null?null:Math.sign(a.orderBy)])
    }
    result
  `)
  assert.deepEqual(structuredClone(results),[
    [36,3,0,null],[24,1,12,1],[23,1,13,1],[22,0,14,-1],[12,0,24,-1],[10,0,26,-1],[9,0,27,-1],
    [5,0,31,-1],[1,0,35,-1],[0,0,36,-1]
  ])
})

test('in-house stock counts before outside purchases, and disabling them makes supplier stock unavailable',()=>{
  const result=model(workshop+`
    start()
    const checks=[]
    for(const n of [24,5]) {
      s.network.parts.join=n
      const r=frame()
      checks.push(r.stock.qty,r.places.substitutes,r.demand.missing,r.rank)
    }
    s.network.supplied={join:31}
    const covered=frame()
    s.network.buyParts=false
    const off=frame()
    ;[...checks,covered.rank,covered.orderBy,off.stock.qty,off.places.yard,off.blocked,off.rank,off.orderBy]
  `)
  assert.deepEqual([...result],[24,24,12,1,5,5,31,0,3,null,5,31,'Teilezukauf aus',0,null])
})

test('a two-tool stroke crosses the deadline once and keeps the alarm until the late load is put away',()=>{
  const result=model(workshop+`
    start()
    storeSupply(s,'join',24)
    const trace=[]
    let loaded=false
    for(let i=0;i<12000&&!s.receipt?.parts;i++) {
      if(i%10===0) {
        const r=frame()
        const urgent=r.rank===0
        if(urgent!==trace.at(-1)) trace.push(urgent)
        if(r.incoming&&!loaded) {
          if(!s.purchase.automatic||r.demand.missing||!(r.slack<0)||!urgent) throw Error('Late frames')
          loaded=true
          reload()
        }
      }
      tick(s,step/secondsPerDay,true)
    }
    reload()
    const dock=frame()
    for(let i=0;i<12000&&s.receipt?.parts;i++) tick(s,step/secondsPerDay,true)
    reload()
    const stored=frame()
    ;[...trace,loaded,dock.places.unloading>0,dock.rank,dock.demand.missing,dock.orderBy,
      stored.places.unloading,stored.available>0,stored.rank,stored.demand.missing,stored.orderBy]
  `)
  assert.deepEqual([...result],[false,true,true,true,0,0,null,0,true,3,0,null])
})

test('consumed frames stay visible alongside the empty steel bin while the last two boxes are packed',()=>{
  const result=model('const previousRules=true;'+workshop+`
    legacyPickup(s.lines[0])
    selectOrder(s,{...marketLot(s,0),qty:24,routeLine:0})
    s.stock[0]+=24

    // Let the first twelve pallets leave before launching the faster, driver-fed side line.
    while(s.delivered<72&&s.time<130) tick(s,.1,false)
    start()
    storeSupply(s,'join',36)
    while((!s.runout||s.lines[0].remaining>2)&&s.time<250) {
      if(frame()?.rank===0) throw Error('Unnecessary order')
      tick(s,.1,false)
    }
    reload()
    const answer=[s.runout.delivered,s.job.qty,s.lines[0].remaining,lineRawNeed(s.lines[0]),
      read().map(r=>[r.part||r.stock.id,r.stock.qty,r.rank,r.orderBy])]
    while(s.lines[0].remaining&&s.time<250) tick(s,.1,false)
    ;[...answer,!!frame()]
  `)
  assert.deepEqual(structuredClone(result),[108,24,2,0,[[0,24,3,null],[1,0,3,null],['join',0,3,null]],false])
})

test('a repeat needs its remaining frames earlier when a start forecast frees the line before dispatch',()=>{
  const result=model(workshop+`
    start()
    storeSupply(s,'join',40)
    selectOrder(s,{...marketLot(s,1),qty:18,routeLine:s.lines[0].id})
    const before=frame()
    s.floorLog={rates:{1:{product:1,total:12,points:Array(12).fill(1)}}}
    const known=frame()
    s.purchase={product:1,qty:0,vendor:0,arrives:s.time+9,parts:[{type:'join',qty:14}]}
    const paid=frame()
    const urgent=known.orderBy<0&&known.orderBy===known.plan.cover-known.plan.lead&&known.rank===0
    ;[before.demand.orders,before.demand.missing,before.orderBy,known.demand.missing,urgent,
      paid.demand.missing,paid.orderBy,paid.places.inbound,paid.rank]
  `)
  assert.deepEqual([...result],[2,14,null,14,true,0,null,14,2])
})

test('two working lines share the same frames, shipment and consumption rate',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.talks=s.network.buyParts=s.autoOrder=s.autoBuy=false
    s.money=8000
    s.stock[1]=100
    s.purchase=null
    s.lastReceipt=0
    for(const o of s.objects) if(o.type==='join'||o.type==='stamp') o.stopped=true
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
    while(s.remodel&&s.time<30) tick(s,.1,false)
    selectOrder(s,{...marketLot(s,1),qty:18,routeLine:s.lines[0].id})
    for(let i=0;i<20;i++) tick(s,.1,false)
    s.network.buyParts=true
    s.stock[1]=17
    storeSupply(s,'join',17)
    const snapshot=()=>{
      const rows=materialSchedule(s,orderOutlook(s))
      const [a,b]=rows
      if(rows.length!==2||a.part||b.part!=='join'||a.stock.rate!==b.stock.rate||
        a.orderBy!==b.orderBy||a.slack!==b.slack||a.demand.missing!==b.demand.missing)
        throw Error('Shared shelf '+JSON.stringify(rows))
      return [b.demand.orders,b.demand.missing,b.rank,b.places.inbound,b.orderBy>0]
    }
    const before=snapshot()
    s.purchase={product:1,qty:36,vendor:2,arrives:s.time+3,parts:[{type:'join',qty:36}]}
    const late=snapshot()
    s.stock[1]=s.network.supplied.join=42
    const paid=snapshot()
    s=deserialize(serialize(s))
    ;[before,late,paid,snapshot()]
  `)
  assert.deepEqual(structuredClone(results),[[2,85,0,0,false],[2,49,0,36,false],[2,24,1,36,true],[2,24,1,36,true]])
})
