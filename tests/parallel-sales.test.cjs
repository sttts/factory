'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=`
function workshop(due=9,price=3.10,industry=0,layout=0,product=1) {
  const s=startShift(null,industry,112350)
  arrangeWorkshop(s,layout)
  s.skills.push(product)
  s.money=8000
  hireLineCrew(s)
  s.stock[product]=100
  s.autoBuy=true
  s.autoOrder=false
  Object.assign(s.contracts[product],{qty:60,price,due,name:'Probe'})
  return s
}
function build(s,product=1) {
  const q=parallelPlan(s,product)
  if(q.issue||!orderRemodel(s,q.plan)) throw Error(q.issue||'order failed')
  const l=s.lines.at(-1)
  for(let i=0;i<220&&l.buildUntil>s.time;i++) tick(s,.1,false)
  for(let i=0;i<80;i++) tick(s,.1,false)
  return l
}
function measuredLine(s,l) {
  s.floorLog={count:13,at:problemSecond(s.time),machines:{},staff:{},rates:{
    [l.id]:{product:l.product,total:6,points:[0,1,0,1,0,1,0,1,0,1,0,1]}
  }}
}
`

test('quote the new toolbox line from commissioning through pickup and deduct a late penalty exactly once',()=>{
  const results=model(workshop+`
    const rows=[]
    for(const [due,price,empty] of [[0,3.10],[9,3.10],[9,.50],[9,4.54,true],[9,4.54],[0,8]]) {
      const s=workshop(due,price)
      s.rates={1:[8]}
      const saved=serialize(s)
      const q=parallelBudget(s,1),p=q.plan
      const duration=parallelPlan(s,1).duration
      if(serialize(s)!==saved||p.start!==duration||p.load<=p.finish||p.days!==100||p.measured) throw Error('Wrong projection')
      const l=build(s)
      if(l.id!==p.track||l.crew.join()!==q.crew.join()) throw Error('Wrong cell')
      if(empty) s.money=s.stock[1]=0
      for(const t of [s,deserialize(serialize(s))]) {
        const bid={...t.contracts[1],routeLine:l.id}
        const e=orderCost(t,bid)
        if(e.plan.days!==p.days||e.plan.penalty!==p.penalty||bankAmount(e.net)!==q.profit) throw Error('Quote changed')
        const main=t.job.lotId
        t.autoOrder=true
        tick(t,.1,false)
        if(t.job.lotId!==main||t.job.product!==0||t.orderQueue.length) throw Error('Displaced opening order')
        const line=t.lines[0]
        if(line.remaining&&line.estimate.income!==e.income) throw Error('Wrong price at signing')
        rows.push([q.profit,p.penalty,salesIssue(e),line.remaining])
      }
    }
    rows
  `)
  const expected=[
    [-38.31,37,'Liefertermin gefährdet',0],[-1.31,0,'Voraussichtlich unrentabel',0],[-157.31,0,'Voraussichtlich unrentabel',0],
    [84.69,0,'Zulieferer wartet auf Geld',0],[84.69,0,'',60],[196.69,96,'Liefertermin gefährdet',0]
  ]
  assert.deepEqual(Array.from(results,row=>[...row]),expected.flatMap(row=>[row,row]))
})

test('all starting halls reserve upstream workers before quoting the new operator and warehouse route',()=>{
  model(workshop+`
    for(const industry of Object.keys(startingIndustries).map(Number)) for(const layout of foundingLayouts.keys()) {
      const product=industry===1?0:1
      const s=workshop(9,4.54,industry,layout,product)
      const before=serialize(s)
      const q=parallelBudget(s,product)
      if(serialize(s)!==before) throw Error('Preview changed the company')
      const l=build(s,product)
      const e=orderCost(s,{...s.contracts[product],routeLine:l.id})
      if(q.crew.join()!==l.crew.join()||q.plan.days!==e.plan.days||q.profit!==bankAmount(e.net))
        throw Error('Wrong first shift for industry '+industry+' in hall '+layout)
    }
  `)
})

test('a measured pace already includes supply trips and can make the same offer profitable',()=>{
  const rows=model(workshop+`
    const s=workshop(),l=build(s)
    measuredLine(s,l)
    ;[s,deserialize(serialize(s))].flatMap(t=>{
      const e=orderCost(t,{...t.contracts[1],routeLine:l.id})
      t.autoOrder=true
      tick(t,.1,false)
      return [e.plan.measured,e.plan.days,bankAmount(e.net),t.lines[0].remaining]
    })
  `)
  assert.deepEqual([...rows],[true,60,19.02,60,true,60,19.02,60])
})

test('refills use the assigned driver’s pace and only overlap work while cart capacity is free',()=>{
  const result=model(workshop+`
    const s=workshop(),l=build(s)
    const [operator,,driver]=l.crew.map(n=>s.workers.find(w=>w.serial===n))
    const days=qty=>lineSupplyDays(s,l,routePace(s,l,l.product),qty,l.product)
    const trip=days(12),two=days(24)
    operator.trait=4
    const same=days(12)
    driver.trait=4
    const quick=days(12)
    s.network.parts.join=60
    ;[two===2*trip-refillAt,same===trip,quick<trip,days(24)===2*quick]
  `)
  assert.deepEqual([...result],[true,true,true,true])
})

test('five cart trips change the sign of a marginal offer, verified through actual payment at 1×',()=>{
  const rows=model(workshop+`
    ;[2.90,3.10,4.54].map(price=>{
      const s=workshop(9,price)
    legacyPickup(s)

      // Keep the new handler on the toolbox line while the order is being prepared.
      const handler=s.workers.find(w=>w.serial>8&&department(w)==='Transport')
      if(!assignScope(s,handler,{product:1})) throw Error('Missing toolbox handler')
      const preview=parallelBudget(s,1)
      const l=build(s)
      legacyPickup(l)
      s.autoOrder=true
      tick(s,.1,false)
      s.autoOrder=false

      // Run the rejected offer manually on the same layout to check the forecast against its settlement.
      if(!l.remaining) selectOrder(s,{...s.contracts[1],routeLine:l.id})
      const id=l.lotId,t=deserialize(serialize(s))
      const driver=t.workers.find(w=>w.serial===handler.serial)
      let trips=0,moving=false,overlap=false
      while(t.time<330&&!t.settlements.rows.some(r=>r.lotId===id)) {
        tick(t,step/secondsPerDay,true)
        const load=inputLoad(t,l.id,'blank')
        if(load?.carrying) {
          if(!moving) trips++
          if(load.worker!==handler.serial) throw Error('Wrong carrier')
        }
        moving=!!load?.carrying
        if(driver.agent?.partSlot==='blank'&&t.lines[0].state==='Läuft') overlap=true
      }
      if(trips!==5||!overlap) throw Error('Missing parallel refill')
      const pay=t.settlements.rows.find(r=>r.lotId===id)
      return [preview.profit,pay.source,pay.qty,pay.proceeds,pay.margin]
    })
  `)
  assert.deepEqual(Array.from(rows,r=>[...r]),[
    [-13.31,'manual',60,17400,-628],[-1.31,'manual',60,18600,572],[84.69,'auto',60,27200,9172]
  ])
})

test('construction and prepaid inputs determine which side of the month boundary the new lot reaches',()=>{
  const result=model(workshop+`
    const s=workshop(2)
    s.contracts[1].qty=24
    s.time=23
    const base=parallelBudget(s,1)
    s.time=22
    const early=parallelBudget(s,1)
    s.stock[1]=0
    const buy=parallelBudget(s,1)
    s.purchase={...s.purchase,product:1,qty:24,arrives:41}
    const paid=parallelBudget(s,1)
    ;[Math.floor(base.plan.load),base.plan.late,Math.floor(early.plan.load),early.plan.late,buy.plan.buy,
      buy.plan.start>early.plan.start,buy.plan.late,paid.plan.incoming,paid.plan.buy,paid.plan.start,paid.plan.late]
  `)
  assert.deepEqual([...result],[90,true,89,false,24,true,true,24,0,41,true])
})

test('only the fast enough line may take a profitable offer even when the slower one runs first',()=>{
  const rows=model(workshop+`
    const s=workshop()
    build(s)
    build(s)
    Object.assign(s.contracts[1],{qty:60,price:8,due:8})
    s.floorLog={count:13,at:problemSecond(s.time),machines:{},staff:{},rates:{
      1:{product:1,total:1,points:[1,...Array(11).fill(0)]}
    }}
    ;[s,deserialize(serialize(s))].flatMap(t=>{
      const [slow,fast]=t.lines
      const before=serialize(t)
      if(automaticSideOrder(t,slow)||!automaticSideOrder(t,fast)||before!==serialize(t)) throw Error('Wrong route')
      t.autoOrder=true
      tick(t,.1,false)
      return [slow.remaining,fast.remaining,fast.customer===t.contracts[1].name,t.job.product]
    })
  `)
  assert.deepEqual([...rows],[0,60,true,0,0,60,true,0])
})

test('a truck returning next month makes even a one-piece rush order late',()=>{
  const result=model(workshop+`
    const s=workshop(0,12),l=build(s)
    s.time=s.lastShipment=28
    measuredLine(s,l)
    s.contracts[1].qty=1
    const p=orderPlan(s,{...s.contracts[1],routeLine:l.id})
    ;[p.finish,p.load>30.5,p.penalty,!!automaticSideOrder(s,l)]
  `)
  assert.deepEqual([...result],[29,true,2,false])
})

test('the last cent of funding includes outstanding freight and stock once, even with an invoice due',()=>{
  const result=model(workshop+`
    const s=workshop(9,4.54),l=build(s)
    s.stock[1]=0
    s.accounts.push({month:1,amount:10,name:'Kunde'})
    const bid={...s.contracts[1],routeLine:l.id}
    const {plan,transport,upkeep}=automaticLineQuote(s,l).estimate
    const materials=3+blankCost(s,1,60)+plan.inputs.parts
    const low=runway(s,bid,{plan,transport,upkeep,materials}).minimum
    const need=bankAmount(s.money-low)
    const results=[]
    for(const delta of [-.01,0]) {
      s.money=bankAmount(need+delta)
      for(const t of [structuredClone(s),deserialize(serialize(s))]) {
        t.autoOrder=true
        tick(t,.1,false)
        results.push(t.lines[0].remaining)
      }
    }
    results
  `)
  assert.deepEqual([...result],[0,0,60,60])
})

test('active and queued lines keep their materials and finance ahead of a new automatic sale',()=>{
  const rows=model(workshop+`
    const s=workshop(),a=build(s),b=build(s)
    s.stock[1]=80
    for(const qty of [36,20]) selectOrder(s,{...marketLot(s,1),routeLine:a.id,qty})
    Object.assign(s.contracts[1],{qty:60,price:8,due:10})
    const order={...s.contracts[1],routeLine:b.id}
    const {plan,transport,upkeep}=orderCost(s,order,orderPlan(s,order,{safePickup:true}))

    // Both earlier lots are spot sales. Only the opening order still needs 3 M freight.
    const materials=3+(36+20+60)*.40+blankCost(s,1,36)
    const need=bankAmount(s.money-runway(s,order,{materials,plan,transport,upkeep}).minimum)
    const results=[plan.buy]
    for(const t of [s,deserialize(serialize(s))]) {
      t.money=bankAmount(need-.01)
      const saved=serialize(t)
      if(automaticSideOrder(t,t.lines[1])||serialize(t)!==saved) throw Error('Used committed funds')
      t.money=need
      t.autoOrder=true
      tick(t,.1,false)
      results.push(t.lines[0].remaining,t.orderQueue[0].qty,t.lines[1].remaining)
    }
    results
  `)
  assert.deepEqual([...rows],[36,36,20,60,36,20,60])
})

test('automatic checks do not veto a deliberate loss or cancel a signed order on reload',()=>{
  const result=model(workshop+`
    const s=workshop(0,.50),l=build(s)
    selectOrder(s,{...s.contracts[1],routeLine:l.id})
    const t=deserialize(serialize(s))
    t.autoOrder=true
    tick(t,.1,false)
    const line=t.lines[0]
    ;[l.remaining,line.lotId===l.lotId,line.rate,line.remaining,t.job.product]
  `)
  assert.deepEqual([...result],[60,true,.50,60,0])
})

test('a real slow run follows its product through reload but not onto a changed or replaced machine',()=>{
  const rows=model(workshop+`
    const s=workshop(3,4.54)
    s.job=s.purchase=null
    const q=finishPlan(s,1)
    if(q.issue||!orderRemodel(s,q.plan)) throw Error('missing finisher')
    for(let i=0;i<200&&s.remodel;i++) tick(s,.1,false)
    const bid=s.contracts[1]
    s.rates={0:[13],1:[8]}
    const before=orderPlan(s,bid)
    const t=deserialize(serialize(s))
    const machine=installedFinish(t,1)
    setDriveSpeed(t,t.presses[0],1.6)
    const unchanged=orderPlan(t,t.contracts[1])
    setDriveSpeed(t,machine,1.6)
    const updated=orderPlan(t,t.contracts[1])
    sellBuilding(s,installedFinish(s,1))
    ;[before.measured,before.days,before.penalty,unchanged.days,updated.measured,t.previousRates[1][0],
      productionPace(s,1).measured,s.rates[0][0]]
  `)
  assert.deepEqual([...rows],[true,225,54,225,false,8,false,13])
})

test('speed changes split partial samples without deleting the packed history or changing other lines',()=>{
  const rows=model(workshop+`
    const s=workshop(),l=build(s)
    s.rates={0:[8]}
    s.job.sample={time:1,qty:0}
    s.floorLog={count:13,at:problemSecond(s.time),machines:{},staff:{},rates:{
      1:{product:1,total:0,points:[1,...Array(11).fill(0)]}
    }}
    const old=routePace(s,l,1)
    setDriveSpeed(s,l,1.6)
    const t=deserialize(serialize(s))
    const fresh=routePace(t,t.lines[0],1)
    const saved=t.floorLog.rates[1].points.length
    if(!t.job.sample||!productionPace(t,0).measured) throw Error('Lost main history')
    setDriveSpeed(t,t.presses[1],1.6)
    for(let i=1;i<=12;i++) {
      t.lines[0].done+=i%3===0?1:0
      logFloorWork(t,t.floorLog.at+1)
    }
    const next=routePace(t,t.lines[0],1)
    ;[old.measured,old.rate,fresh.measured,saved,!!t.job.sample,next.measured,next.rate]
  `)
  assert.deepEqual([...rows],[true,5,false,12,false,true,20])
})
