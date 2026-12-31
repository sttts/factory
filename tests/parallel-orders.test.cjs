'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Repeat tenders with the same customer, product and price remain independent signed lots.
const shift=`
  let s=startShift(null,0,112350)
  s.skills.push(1,2)
  s.autoBuy=s.autoOrder=s.talks=false
  s.network.holiday='verpasst'
  s.purchase=null
  s.money=5000
  s.stock[0]=120
  s.feeder.qty=20
  function equip(x=8,product=0) {
    const press=installBuilding(s,footprint(parallelTool(s,product),x,8,0))
    const bench=installBuilding(s,footprint('bench',x+1,5,0))
    if(!commission(s,press,bench,product)) throw Error('missing line')
    return s.lines.at(-1)
  }
  const offer=(qty,product=0)=>({...marketLot(s,product),name:'A',qty,price:3,due:3,spot:false,tender:true})
  const queued=(qty,product=0)=>{selectOrder(s,offer(qty,product));return s.orderQueue.at(-1)}
  const read=(override)=>orderOutlook(s,undefined,override)
  const l=equip()
`

test('an unfixed manual successor gets the first compatible line even if its preview shows a different one',()=>{
  model(shift+`
    sharedBreaks(s,false)
    buildDoor(s,6)
    hireLineCrew(s)
    s.stock[2]=65
    s.stock[0]=145
    startSideOrder(s,l,{...marketLot(s,2),qty:4})
    const first=l.lotId,manual=queued(18,2)
    if(read().get(manual).track!==0) throw Error('Fixture must forecast the manual order on H')
    s.autoBuy=s.autoOrder=true
    Object.assign(s.contracts[2],{name:'Monatsangebot',qty:24,price:8,due:20})
    let i=0
    while((!s.lines[0].remaining||s.lines[0].lotId===first)&&i++<9000) {
      tick(s,step/secondsPerDay,false)
      if(s.orderQueue.some(o=>o.lotId===manual.lotId)&&s.orderQueue.some(o=>o.routeLine===1&&o.source==='auto'))
        throw Error('A tentative route displaced manual priority')
      if(i===240) s=deserialize(serialize(s))
    }
    if(s.lines[0].lotId!==manual.lotId) throw Error('The manual lot did not take the first compatible free line')
  `)
})

test('a late deadline alone never signals a missing order and each line uses its own lead time',()=>{
  const rows=model(shift+`
    const readGaps=()=>orderSummary(s,orderEntries(s)).followUps.map(g=>g.track)
    s.job.due=0
    s.month=1
    s.time=MONTH
    const result=[readGaps()]
    hireLineCrew(s)
    startSideOrder(s,l,offer(24))
    for(let i=0;i<30;i++) tick(s,.1,true)
    const at=left=>{s.presses[0].made=s.job.qty-left;return readGaps()}
    const lead=reorderPoint(s,pressAdvance(s,s.presses[0],true))
    if(reorderPoint(s,stockForecast(s,0).rate)<=lead) throw Error('missing parallel demand')
    result.push(at(lead+1),at(lead))

    // Neither the unused machine nor the first stroke of a short order should signal an idle line.
    s.presses[0].made=0
    l.qty=l.remaining=6
    l.parts=l.packed=l.transit=0
    result.push(readGaps())
    l.parts=3
    result.push(readGaps())
    l.qty=l.remaining=1
    l.parts=0
    result.push(readGaps())
    l.parts=1
    result.push(readGaps())
    result
  `)
  assert.deepEqual(structuredClone(rows),[[],[],[0],[],[1],[],[1]])
})

test('one signed reservation covers one line, including product changes and an overlapping predecessor',()=>{
  const rows=model(shift+`
    hireLineCrew(s)
    startSideOrder(s,l,offer(24,2))
    l.remaining=6
    l.done=18
    for(const p of s.presses) p.made=114
    s.delivered=108
    const gaps=(t=s)=>orderSummary(t,orderEntries(t)).followUps.map(g=>[g.track,g.product,g.lotId])
    const result=[gaps()]
    const next=queued(18,2)
    if(read().get(next).track!==0) throw Error('wrong automatic allocation')
    result.push(gaps())
    if(!assignOrderLine(s,next,1)) throw Error('could not reserve the side line')
    result.push(gaps())

    // The opening order is still at the ramp, but the main machines have their next job.
    for(const p of s.presses) p.made=120
    s.delivered=114
    s.packed=6
    selectOrder(s,{...offer(12,2),routeLine:0})
    if(s.runout?.lotId!==1||s.job.product!==2) throw Error('no overlap')
    result.push(gaps(),gaps(deserialize(serialize(s))))
    result
  `)
  assert.deepEqual(structuredClone(rows),[[[0,0,1],[1,2,2]],[[1,2,2]],[[0,0,1]],[],[]])
})

test('follow-up warnings keep their lot through the side gate, invoice, payment and an empty book',()=>{
  const rows=model(shift+`
    hireLineCrew(s)
    s.stock[2]=80
    startSideOrder(s,l,offer(24,2))
    const result=[]
    function until(ready) {
      for(let i=0;i<2400&&!ready();i++) tick(s,.1,true)
      if(!ready()) throw Error('missing transition at '+s.time)
      const read=t=>businessItems(t)[0].followUps.map(g=>[g.track,g.product,g.lotId,g.autoFailed])
      const before=serialize(s)
      const gaps=read(s)
      if(before!==serialize(s)||JSON.stringify(gaps)!==JSON.stringify(read(deserialize(before)))) throw Error('reload')
      result.push(gaps)
    }
    until(()=>s.freight?.length)
    until(()=>s.accounts.some(a=>a.line===1))
    until(()=>s.settlements.rows.some(a=>a.line===1))
    until(()=>s.lastBill&&!orderEntries(s).length)
    result
  `)
  const main=[0,0,1,false],side=[1,2,2,false]
  assert.deepEqual(structuredClone(rows),[[side],[side],[side],[main,side]])
})

test('packed side lots remain in dispatch while each side line starts its signed successor',()=>{
  const result=model(shift+`
    hireLineCrew(s)
    const initial=serialize(s)
    ;[[1,48],[2,24]].map(([id,previous])=>{
      s=deserialize(initial)
      if(id===2) {
        retireLine(s,1)
        equip(11)
      }
      const line=s.lines[0]
      s.stock[2]=65
      s.autoBuy=true
      startSideOrder(s,line,{...offer(previous),name:'Previous '+id})
      const {lotId,source,started,since,actual,charges,estimate}=line
      s.freight=[{lotId,source,started,since,actual,charges,estimate,line:id,product:0,
        customer:line.customer,price:line.rate,due:3,qty:previous,hauled:0,truckReady:0,elapsed:0}]
      Object.assign(line,{remaining:0,done:previous})
      delete line.lotId
      delete line.truckReady
      selectOrder(s,{...offer(12,2),name:'Successor '+id,routeLine:id,release:1})
      const later=s.orderQueue[0]
      s.month=1
      s.time=MONTH
      const plans=orderOutlook(s),plan=plans.get(later),oldLoading=plans.get(s.freight[0]).load
      const after=previous===truckLimit(s)?truckPeriod(s)/secondsPerDay:0
      if(plan.load<oldLoading+after) throw Error('successor has no room on the projected truck')
      dispatchQueue(s)
      if(line.lotId!==later.lotId||line.product!==2) throw Error('dispatch held side line '+id)

      // Both lots keep their own product, signed quantity and physical progress.
      const reloaded=deserialize(serialize(s))
      const entries=orderEntries(reloaded).filter(e=>e.line===id).map(e=>[e.order.product,e.order.qty,e.stage])
      const next=reloaded.lines[0]
      reloaded.freight.push({line:id,lotId:next.lotId,source:next.source,product:next.product,qty:next.qty,
        customer:next.customer,price:next.rate,due:next.due,since:next.since,started:next.started,
        estimate:next.estimate,elapsed:0,hauled:0,truckReady:0})
      next.remaining=0
      delete next.lotId
      delete next.truckReady

      // Changing the successor from production to dispatch must preserve the order after reload.
      const packed=deserialize(serialize(reloaded)),forecast=orderOutlook(packed)
      const [oldCargo,nextCargo]=packed.freight
      if(forecast.get(nextCargo).load<forecast.get(oldCargo).load+after) throw Error('packed freight jumped the queue')
      return [plan.start,entries,oldCargo.truckReady]
    })
  `)
  assert.deepEqual(structuredClone(result),[
    [30,[[2,12,'active'],[0,48,'pickup']],0],
    [30,[[2,12,'active'],[0,24,'pickup']],0]
  ])
})

test('packed lots from different side lines share the forecast truck capacity',()=>{
  const stages=model(shift+`
    const b=equip(11)
    buildDoor(s,6)
    for(const [line,qty] of [[l,24],[b,24],[l,12]]) {
      startSideOrder(s,line,offer(qty))
      const {lotId,source,started,since,actual,charges,estimate}=line
      ;(s.freight??=[]).push({lotId,source,started,since,actual,charges,estimate,line:line.id,product:0,
        customer:line.customer,price:line.rate,due:3,qty,hauled:0,truckReady:0,elapsed:0})
      Object.assign(line,{remaining:0,done:qty})
      delete line.lotId
      delete line.truckReady
    }
    s=deserialize(serialize(s))
    const road=truckPeriod(s)/secondsPerDay
    const plans=orderOutlook(s)
    const [older,middle,last]=s.freight.map(o=>plans.get(o).load)
    ;[older>s.time,middle>=older,last>=middle+road]
  `)
  assert.deepEqual([...stages],[true,true,true])
})

test('only failed automatic sales require attention and checking the quote never signs it',()=>{
  const rows=model(shift+`
    hireLineCrew(s)
    startSideOrder(s,l,offer(24,2))
    s.stock[2]=80
    for(let i=0;i<301;i++) tick(s,.1,true)
    s.autoBuy=s.autoOrder=true
    for(const p of s.presses) p.made=114
    s.delivered=108
    for(const id of [0,2]) Object.assign(s.contracts[id],{qty:24,due:20,name:'Quote '+id})
    const check=(a,b)=>{
      s.contracts[0].price=a
      s.contracts[2].price=b
      const before=serialize(s)
      const gaps=orderSummary(s,orderEntries(s)).followUps
      if(before!==serialize(s)||gaps.some(g=>!g.autoFailed)) throw Error('automatic preview')
      return gaps.map(g=>[g.track,g.product])
    }
    const result=[check(8,8),check(.01,8),check(8,.01),check(.01,.01)]
    l.nextProduct=0
    result.push(check(.01,8))
    delete l.nextProduct
    result.push(check(8,8))
    handleMarket(s)
    if(s.orderQueue[0]?.source!=='hilde') throw Error('expected a real reservation')
    result
  `)
  assert.deepEqual(structuredClone(rows),[[],[[0,0]],[[1,2]],[[0,0],[1,2]],[[0,0],[1,0]],[]])
})

test('a preview keeps the original keys, mixed pickup and a paid replenishment release the predicted lines',()=>{
  const flags=model(shift+`
    hireLineCrew(s)
    startSideOrder(s,l,offer(13))
    const first=queued(16),second=queued(17)
    for(let i=0;i<270;i++) tick(s,.1,true)
    const snapshot=serialize(s)
    const base=read(),trial=read({order:first,line:0})
    const shown=orderSummary(s,orderEntries(s),trial).lots
    const signed=JSON.stringify(first)
    const missing=[...trial.values()].reduce((sum,p)=>sum+(p.buy||0),0)
    const result=[
      base.get(first).track===1&&base.get(first).start===base.get(l).freeAt&&base.get(first).start<base.get(l).load,
      base.get(first).choices.map(q=>q.id).join(',')==='1,0',
      base.get(second).choices.find(q=>q.id===1).start===base.get(first).freeAt,
      base.get(second).start===base.get(first).freeAt,
      trial.get(first).track===0&&trial.get(first).start===trial.get(s.job).freeAt&&trial.get(first).start<trial.get(s.job).load,
      trial.get(second).track===1&&trial.get(second).start===trial.get(l).freeAt&&trial.get(second).start<trial.get(l).load,
      trial.get(s.job).load===base.get(s.job).load&&trial.get(l).load===base.get(l).load,
      shown.every(({entry,plan,track})=>trial.get(entry.order)===plan&&track===plan.track),
      missing===46&&serialize(s)===snapshot
    ]
    if(!assignOrderLine(s,first,0)) throw Error('cannot fix main route')
    const before=read()
    const projected=read({order:first,line:null})
    result.push(projected.get(first).track===1&&first.routeLine===0&&read().get(first).track===0)
    if(!orderMaterials(s,missing)) throw Error('reorder')
    const paid=serialize(s),after=read()
    result.push([...after].every(([order,p])=>p.load===before.get(order).load&&!p.buy),
      [...after.values()].reduce((sum,p)=>sum+p.incoming,0)===missing,paid===serialize(s))

    // One truck carries the full thirteen-piece lot and a partial load from the opening order.
    s=deserialize(paid)
    const [saved]=s.orderQueue
    const {routeLine,...terms}=saved
    result.push(routeLine===0&&JSON.stringify(terms)===signed)
    const sideId=l.lotId
    let mixed=false,started=false,mainStarted=false
    for(let i=0;i<4000&&(!mainStarted||!s.settlements.rows.some(r=>r.lotId===second.lotId));i++) {
      tick(s,.1,false)
      started||=s.lines[0].lotId===second.lotId
      mainStarted||=s.job?.lotId===first.lotId
      const rows=s.shipment?.items
      if(!mixed&&rows?.some(r=>r.lotId===sideId&&r.now===13)) {
        mixed=rows.some(r=>r.line===0&&r.now<r.qty)
        s=deserialize(serialize(s))
      }
    }
    result.push(mixed,started,mainStarted,
      s.settlements.rows.filter(r=>r.lotId===sideId&&r.qty===13).length===1,
      s.settlements.rows.filter(r=>r.lotId===second.lotId&&r.qty===17).length===1)
    result
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('service, lost lines, an incompatible head of queue and simultaneous releases follow physical line IDs',()=>{
  const result=model(shift+`
    const b=equip(11)
    l.service=5
    b.service=3
    const blocked=queued(18,1),cans=queued(8)
    const plan=read(),missing=plan.get(blocked)
    const flags=[!lineChoices(s,blocked).length&&!missing.choices.length,missing.track===null&&missing.load===null,
      missing.issue==='Fehlt · '+finishFamilies.metal.name,plan.get(cans).track===2&&plan.get(cans).start===3]
    const before=serialize(s)
    flags.push(read({order:cans,line:1}).get(cans).start===5&&before===serialize(s))

    // The previewed machine was removed. Its old number must not refer to the next surviving row.
    retireLine(s,1)
    flags.push(!assignOrderLine(s,cans,1),read().get(cans).track===2,b.id===2)
    s.time=3
    b.service=0
    dispatchQueue(s)
    flags.push(s.orderQueue.length===1&&s.orderQueue[0]===blocked,b.lotId===cans.lotId,
      !assignOrderLine(s,cans,0),!s.autoOrder)
    flags
  `)
  assert.ok(result.every(Boolean),JSON.stringify(result))
})

test('simultaneous work and repeated reservations allocate paid stock, staged parts and supplier orders once',()=>{
  const result=model(shift+`
    s.stock[2]=15
    s.network.parts.coat=14
    s.partLoads=[{to:1,type:'blank',product:2,qty:4},{to:1,type:'coat',qty:3}]
    s.purchase={product:2,qty:8,arrives:20,vendor:0}
    startSideOrder(s,l,offer(20,2))
    l.state='Material fehlt'
    const a=queued(12,2),b=queued(9)
    assignOrderLine(s,a,1)
    assignOrderLine(s,b,1)
    const inspect=()=>{
      const snapshot=serialize(s)
      const plans=read()
      const rows=[l,a,b].map(o=>{
        const plan=plans.get(o)
        return [plan.buy,plan.incoming,plan.parts.reduce((n,p)=>n+p.left,0),plan.assumesSupply,plan.track]
      })
      return [snapshot===serialize(s),rows,plans.get(a).start>=plans.get(l).freeAt,
        plans.get(b).start>=plans.get(a).freeAt,plans.get(b).setup===productionRecipe(0).setup]
    }
    const manual=inspect()
    s.autoBuy=true
    const auto=inspect()
    lineMachine(s,1).stopped=true
    const stop=read()
    ;[manual,auto,[l,a,b].every(o=>stop.get(o).issue==='Stillstand'&&stop.get(o).load===null),
      stop.get(s.job).load!=null,stop.get(a).buy]
  `)
  const expected=[true,[[0,5,6,true,1],[9,3,12,true,1],[9,0,0,true,1]],true,true,true]
  assert.deepEqual(structuredClone(result),[expected,expected,true,true,9])
})

test('a fixed reservation cannot inherit a made-up date from a stalled line or hide its deadline',()=>{
  const flags=model(shift+`
    startSideOrder(s,l,offer(31))
    const o=queued(13)
    assignOrderLine(s,o,1)
    o.due=0
    const unknown=read()
    l.state='Ausgabe voll'
    const full=read()
    const row=orderSummary(s,orderEntries(s),full).lots.find(r=>r.entry.order===o)
    const flags=[unknown.get(l).issue==='Noch keine Messung',full.get(l).issue==='Ausgabe voll',
      row.track===1&&row.race.due===29&&row.race.start===null&&row.race.load===null]
    s.time=12
    s.floorLog={rates:{1:{points:Array(24).fill(1),product:0}}}
    l.service=6
    const running=read()
    const deadline=deliveryRace(s,o,running.get(o))
    flags.push(running.get(l).load>s.time+6+31/secondsPerDay,deadline.start>deadline.due&&deadline.risk==='late')
    assignPosts(s)
    assignScope(s,employee(s,2),{lines:[0]})
    flags.push(read().get(l).issue==='Personal fehlt',read().get(o).load===null)
    flags
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('retired pickup lines, old dedicated hauliers and open market lots retain their own gates and clocks',()=>{
  const result=model(shift+`
    s.job=null
    s.lastShipment=s.time
    const shared={...offer(57),line:4,hauled:3,elapsed:0}
    const dedicated={...offer(12),line:1,elapsed:4}
    s.freight=[shared,dedicated]
    const spot=marketLot(s,0)
    selectOrder(s,{...spot,routeLine:1})
    const lots=orderSummary(s,orderEntries(s)).lots
    const [a,b,c]=lots
    ;[a.track,a.entry.done,a.plan.load,b.track,b.entry.done,b.plan.load,c.track,
      c.entry.done,c.plan.start,c.race.due,c.race.gap]
  `)
  assert.deepEqual([...result],[4,57,5,1,12,2.5,1,0,2.5,null,null])
})

test('each line waits for its own paid batch and still needs an attendant when purchasing is manual',()=>{
  const flags=model(shift+`
    s.stock[0]=s.feeder.qty=0
    s.job.qty=24
    s.rail={product:0,cars:2,received:0,train:{product:0,cars:2,unloaded:0,elapsed:0}}
    s.purchase={qty:12,product:0,vendor:1,arrives:48}
    startSideOrder(s,l,offer(24))
    l.state='Material fehlt'
    const o=queued(18)
    const snapshot=serialize(s)
    const p=read()
    const first=(railRun+railDrop*railCycle)/secondsPerDay
    const flags=[p.get(s.job).start===first,p.get(l).start===first+railCycle/secondsPerDay,
      p.get(s.job).incoming===24&&p.get(l).incoming===24,p.get(o).incoming===12&&p.get(o).buy===6,
      snapshot===serialize(s)]
    s.posts[8]=null
    const stalled=read()
    flags.push(stalled.get(o).issue==='Anlieferung · unbesetzt',stalled.get(o).load===null,
      stalled.get(l).load===p.get(l).load,stalled.get(s.job).load===p.get(s.job).load)
    flags
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('a product restriction on the shared driver holds only the affected order, not the available press',()=>{
  const flags=model(shift+`
    assignPosts(s)
    assignScope(s,employee(s,2),{product:0})
    l.service=3
    const blocked=queued(18,2)
    if(!assignOrderLine(s,blocked,1)) throw Error('route')
    const cans=queued(8)
    l.service=0
    const p=read()
    const projected=p.get(cans)
    dispatchQueue(s)
    ;[p.get(blocked).issue==='Personal fehlt',p.get(blocked).load===null,projected.track===1,
      projected.start===s.time,projected.setup===0,l.lotId===cans.lotId,
      s.orderQueue.length===1&&s.orderQueue[0]===blocked&&blocked.routeLine===1]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('the last pallet waits for a new truck and an old mixed backlog needs several trips',()=>{
  const flags=model(shift+`
    s.job.qty=72
    for(const p of s.presses) p.made=72
    s.delivered=71
    s.job.hauled=71
    s.lastShipment=s.time
    Object.assign(s.lift,{load:1,progress:.9})
    startSideOrder(s,l,offer(119))
    const cargo={line:1,product:0,qty:119,hauled:12}
    s.freight=[cargo]
    const p=read()
    const first=p.get(s.job)
    const pickup=p.get(cargo).load
    cargo.hauled=72
    const last=read().get(cargo).load
    ;[first.load>5/secondsPerDay,first.freeAt===s.time,pickup===15/secondsPerDay,last===5/secondsPerDay]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('a loaded railway wagon waits for the siding across reload without restarting production',()=>{
  const flags=model(`
    let s=startShift()
    s.skills.push(35)
    grantTechnology(s,railTech)
    s.purchase=s.job=null
    s.money=50000
    installBuilding(s,footprint('finish-vehicle',8,8,0))
    const o=marketLot(s,35)
    startJob(s,o)
    s.delivered=o.qty
    for(const p of activeStations(s)) p.made=o.qty
    s.outbound={product:35,delivery:'rail',duration:8,remaining:4}
    const missing=orderOutlook(s).get(s.job)
    if(!buildRail(s)) throw Error('rail')
    s=deserialize(serialize(s))
    s.posts[7]=null
    const plan=orderOutlook(s).get(s.job)
    ship(s,3)
    const held=s.outbound.remaining===4&&!s.deliveries
    s.time=s.rail.buildUntil
    ship(s,2)
    ;[missing.load===null,missing.issue==='Fehlt · Gleisanschluss',plan.load===s.time+2,
      held,!s.outbound,s.deliveries===1,s.totalSales===o.qty]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('Hilde keeps separate deadlines and actual deductions for identical products on different lines',()=>{
  const rows=model(shift+`
    hireLineCrew(s)
    startSideOrder(s,l,offer(13))
    queued(16)
    queued(17)
    for(let i=0;i<270;i++) tick(s,.1,true)
    for(const {order} of orderEntries(s)) order.due=s.month
    const calls=t=>businessAdvice(t).filter(i=>i.urgent).map(i=>[i.urgent.order.lotId,i.penalty,i.gain??0])
    const result=calls(s)
    if(new Set(businessAdvice(s).filter(i=>i.urgent).map(i=>i.key)).size!==4) throw Error('merged calls')
    if(JSON.stringify(calls(deserialize(serialize(s))))!==JSON.stringify(result)) throw Error('reload')
    result
  `,['business-advice'])
  assert.deepEqual(structuredClone(rows),[[1,72,0],[2,8,0],[3,10,0],[4,10,0]])
})

test('overlapping lots on H have independent remedies even with the same product and deadline',()=>{
  const flags=model(shift+`
    s.time=MONTH-1
    for(const p of s.presses) p.made=120
    s.delivered=114
    s.packed=s.atLift=6
    selectOrder(s,{...offer(12),routeLine:0,tender:false})
    s.runout.due=s.job.due=0
    s=deserialize(serialize(s))
    const warnings=()=>businessAdvice(s).filter(i=>i.urgent)
    const [old,next]=warnings()
    extendContract(s,old.urgent.order)
    const [after]=warnings()
    ;[old.urgent.order===s.runout,old.gain,next.urgent.order===s.job,next.gain,after.key===next.key,s.job.due]
  `,['business-advice'])
  assert.deepEqual([...flags],[true,43,true,4,true,0])
})
