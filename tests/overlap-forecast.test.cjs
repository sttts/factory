'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a fast repeat fills only the real output buffer until its predecessor ships',()=>{
  const flags=model(`
    const s=startShift(null,0,112350)
    s.autoBuy=s.autoOrder=false
    s.money=8000
    s.network.holiday='verpasst'
    s.purchase=null
    s.stock[0]=56
    s.delivered=72
    s.packed=4
    s.rates={0:[100]}
    for(const p of s.presses) Object.assign(p,{made:76,health:95})
    selectOrder(s,{...marketLot(s,0),qty:24})
    const [next]=s.orderQueue
    const before=serialize(s)
    const plans=orderOutlook(s)
    const old=plans.get(s.job),repeat=plans.get(next)
    const internal={...next,internal:true}
    const transfer=scheduleOrders(s,[internal],null,{timelySupply:true}).get(internal)
    const close=(a,b)=>Math.abs(a-b)<1e-8
    ;[serialize(s)===before,close(old.load,17.7),close(repeat.start,13.2),close(repeat.load,27.6),
      repeat.start===old.freeAt,repeat.buy===12,transfer.start===old.load]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('a blocked reservation never charges its queue time to the next offer',()=>{
  const flags=model(`
    const s=startShift()
    s.contracts[0]={...s.contracts[0],qty:84,price:4.42}
    selectOrder(s,s.contracts[0])
    monthEnd(s)
    const quote=s.contracts[0]={...s.contracts[0],qty:72,price:4.59}
    const prior=orderPlan(s,s.orderQueue[0])
    const {plan,net}=orderCost(s,quote)
    s.autoBuy=true
    const supplied=orderPlan(s,quote)
    ;[prior.issue==='Material fehlt',prior.freeAt===null,plan.issue===prior.issue,
      plan.start===null,plan.load===null,plan.payment===null,plan.buy===72,net>0,
      plan.days===90,plan.days===supplied.days,supplied.start>0,supplied.load>supplied.start]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('a full buffer cannot ship before the last forklift trip even at the fastest measured pace',()=>{
  const flags=model(`
    const s=startShift(null,0,112350)
    s.autoBuy=s.autoOrder=false
    s.purchase=null
    s.network.holiday='verpasst'
    s.stock[0]=100
    for(const p of s.presses) p.made=s.job.qty
    s.delivered=s.job.qty-6
    s.lift.load=6
    s.lift.progress=.5
    selectOrder(s,{...marketLot(s,0),qty:6})
    dispatchQueue(s)
    for(const p of s.presses) p.made=p.buffer=6
    s.rates={0:[10,30]}
    const plans=orderOutlook(s)
    const old=plans.get(s.runout),next=plans.get(s.job)
    ;[old.load>0,next.range[0]>old.load,next.range[0]===next.load,next.range[1]===next.load]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

for(const product of [0,2]) test('the original deposit, packing and lift stay with their own lot through reload, product '+product,()=>{
  const flags=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.skills.push(2)
    s.money=8000
    s.autoOrder=s.autoBuy=s.talks=false
    buildDoor(s,6)
    sharedBreaks(s,false)
    s.purchase=null
    s.job.qty=60
    s.stock[0]=s.stock[${product}]=100
    s.feeder.qty=20
    selectOrder(s,{...marketLot(s,${product}),qty:18,routeLine:0})
    const [next]=s.orderQueue
    for(let i=0;i<2000&&!s.runout;i++) tick(s,.1,false)
    const first=orderOutlook(s)
    const result=[s.runout.firstDrop.qty===24,s.job.lotId===next.lotId,s.delivered===0,
      (first.get(s.job).setup>0)===Boolean(${product}),first.get(s.job).inputs.raw===18]

    // Start the repeat before the old driver returns, then reload with output already on both presses.
    for(let i=0;i<200&&s.runout&&!cartStock(s);i++) tick(s,.1,false)
    const before=serialize(s)
    function dates(w) {
      const plans=orderOutlook(w)
      const old=plans.get(w.runout),live=plans.get(w.job)
      const rows=materialSchedule(w,plans)
      result.push(cartStock(w)>0,plans.size===2,old.track===0,live.track===0,old.load>w.time,live.load>old.load,
        old.income===180,old.payable===108,old.inputs.raw===0,old.buy===0,old.incoming===0,
        live.inputs.raw===w.job.qty-Math.max(...activeStations(w).map(p=>p.made)),
        rows.length===1+partLists[w.product].length,rows[0].demand.orders===1,rows[0].demand.id===w.product,
        partLists[w.product].every(type=>rows.some(r=>r.part===type&&r.stock.id===w.product)),
        orderCost(w,w.runout).plan.payable===108)
      return [old.load,old.payment,live.load,live.payment,live.inputs.raw].join(',')
    }
    const original=dates(s)
    result.push(serialize(s)===before)
    s=deserialize(before)
    result.push(dates(s)===original)
    const old=s.runout,plan=orderOutlook(s).get(old)
    for(let i=0;i<400&&s.runout;i++) tick(s,.1,false)
    result.push(s.lastBill.lotId===old.lotId,s.lastBill.income===plan.income,s.accounts[0].amount===plan.payable,
      s.accounts[0].month===plan.payment,s.job.lotId===next.lotId,!s.runout,lineReadyAt(s,null)===s.time)
    result
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('two simultaneous workshop orders share one labour and energy allocation and only the old lot records packs',()=>{
  const result=model(`
    const s=startShift()
    s.runout={...s.job,started:0,delivered:6,sample:{time:0,qty:0}}
    s.job={product:2,started:0}
    const side={remaining:18,since:0}
    s.lines.push(side)
    s.time=MONTH
    s.packed=6
    recordThroughput(s)
    accountLotTime(s,s.time,40,8)
    accountLotTime(s,s.time,40,8)
    const {runout,job}=s
    delete s.runout
    accountLotTime(s,2*MONTH,40,8)
    ;[s.rates[0][0],job.sample,runout.charges.labour,runout.charges.energy,
      job.charges.labour,job.charges.energy,side.charges.labour,side.charges.energy]
  `)
  assert.deepEqual([...result],[12,undefined,10,2,30,6,40,8])
})

test('only pallets staged by pickup ride together and a blocked dispatch path cannot corrupt the next quote',()=>{
  const flags=model(`
    const s=startShift(null,0,112350)
    s.autoBuy=s.autoOrder=false
    s.purchase=null
    s.network.holiday='verpasst'
    s.stock[0]=100
    for(const p of s.presses) p.made=s.job.qty
    s.delivered=s.job.qty-12
    s.packed=12
    s.atLift=6
    s.lift.progress=.49
    selectOrder(s,{...marketLot(s,0),qty:18})
    dispatchQueue(s)
    const two=orderOutlook(s)
    s.lift.progress=0
    const one=orderOutlook(s)
    // Seal the three walkable sides of the operator's position at the roller inlet.
    const [x,y]=dispatchSpot(s)
    for(const [u,v] of [[x-1,y],[x,y-1],[x,y+1]]) s.objects.push({type:'wall',x:u,y:v,w:1,d:1})
    s.revision++
    const before=serialize(s)
    const blocked=orderOutlook(s)
    ;[one.get(s.runout).load===4.5,Math.abs(two.get(s.runout).load-6.795)<1e-8,
      one.get(s.job).load<two.get(s.job).load,
      ...[s.runout,s.job].map(o=>{
        const plan=blocked.get(o)
        return plan.issue==='Wartet auf freien Weg'&&plan.load===null&&plan.payment===null&&
          Number.isFinite(plan.months)&&Number.isFinite(orderCost(s,o,plan).net)
      }),serialize(s)===before]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('the 120 → 13 → 7 sequence leaves time for the last cart, the short pallet and the next packing run',()=>{
  const flags=model(`
    const s=automatedShift(null,0,112350)
    legacyPickup(s)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    buildDoor(s,6)
    s.autoOrder=false
    s.money=6000
    s.skills.push(2)
    s.stock[0]+=60
    for(const qty of [13,7]) selectOrder(s,{...marketLot(s,0),qty,routeLine:0})
    const snapshots=[],loaded=[]
    for(let i=0;i<36000&&s.deliveries<3;i++) {
      tick(s,step/secondsPerDay,true)
      if(s.runout&&s.deliveries===snapshots.length) {
        const saved=serialize(s)
        const plans=orderOutlook(s)
        snapshots.push({old:plans.get(s.runout),next:plans.get(s.job),unchanged:serialize(s)===saved,
          inTransit:mainTransit(s),atLift:s.atLift,carried:s.toLift,packed:s.packed})
      }
      if(s.deliveries>loaded.length) loaded.push(s.time)
    }
    const [first,second]=snapshots
    ;[loaded.length===3,first.unchanged,second.unchanged,
      first.atLift===0,first.inTransit===3,first.packed===3,
      second.carried===6,second.inTransit===1,second.packed===6,
      Math.abs(first.old.load-loaded[0])<1.5,Math.abs(second.old.load-loaded[1])<1,
      first.next.range[0]<=loaded[1],loaded[1]<=first.next.range[1],
      Math.abs(first.next.load-loaded[1])<4,Math.abs(second.next.load-loaded[2])<3]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})
