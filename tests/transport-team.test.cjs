'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.talks=false
  s.money=1000
  s.autoOrder=false
  s.autoBuy=true
  function hireDriver() {
    Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
    if(!hire(s,0)) throw Error('hire')
    return s.workers.at(-1)
  }
  for(const p of s.presses) {p.speed=1.6;p.auto=true;p.health=100}

  // On this product, every packed unit takes exactly one part from each press.
  function checkBalance() {
    const moved=mainTransit(s)+s.waiting+s.packed+s.lift.load+s.delivered
    if(s.presses.some(p=>p.made-p.buffer!==moved)||s.waiting>bufferLimit(s,'pack')) throw Error('lost or duplicated pair')
  }
`

test('a hire brings a cart, the forklift stays separate and a real delivery pays for a second driver',()=>{
  const results=[1,2,3].map(n=>model(workshop+`
    legacyPickup(s)
    for(let i=1;i<${n};i++) hireDriver()
    let max=0,profit=0,pay=0,first
    for(let i=0;s.month<12&&i<3700;i++) {
      const month=s.month,wages=payroll(s)
      tick(s,.1,false)
      if(!s.job&&!s.orderQueue.length) selectOrder(s,{...marketLot(s,0),qty:120,price:2.5,due:s.month+9})
      if(s.job) checkBalance()
      max=Math.max(max,lineDrivers(s).filter(w=>driverLoad(s,w)).length)
      if(!first&&s.deliveries) first=s.time
      if(s.month!==month) {profit+=s.history[0].profit;pay+=wages}
    }
    if(s.month!==12||lineDrivers(s).length!==${n}||lineDrivers(s).includes(employee(s,7))) throw Error('crew')
    ;[max,Math.round(first),s.deliveries*120+(s.job?s.delivered:0),pay,Math.round(profit*100)/100]
  `))
  const [one,two,three]=results
  assert.deepEqual(results.map(r=>r[0]),[1,2,3])
  assert.deepEqual(results.map(r=>r[3]),[216,240,264])
  assert.ok(two[1]<one[1]&&two[2]>one[2]&&two[4]>one[4])
  assert.ok(three[2]>=two[2]&&three[4]<two[4])
  console.log('Drivers 1/2/3: simultaneous loads, first shipment day, shipped, payroll, profit',results)
})

test('changing scope while carrying waits for this trolley only, including after reload',()=>{
  const flags=model(workshop+`
    s.skills.push(1)
    const id=hireDriver().serial
    for(let i=0;i<800&&!(s.cart.load&&s.cart.transit);i++) tick(s,.1,false)
    const w=s.workers.find(a=>a.serial===id)
    const before=driverLoad(s,w)
    if(!before||w.assignment||!assignScope(s,w,{product:1})||!w.pendingScope) throw Error('transfer')
    s=deserialize(serialize(s))
    const rider=s.workers.find(a=>a.serial===id)
    const saved=driverLoad(s,rider)===before
    for(let i=0;i<1000&&rider.pendingScope;i++) {tick(s,.1,false);checkBalance()}
    ;[saved,rider.assignment.product,driverLoad(s,rider),s.cart.transit,employee(s,2).serial]
  `)
  assert.deepEqual([...flags],[true,1,0,0,2])
})

test('an absent driver leaves a recoverable load, including an intervening save',()=>{
  const flags=model(workshop+`
    const driver=hireDriver()
    for(let i=0;i<800&&!(driverLoad(s,driver)&&driver.agent.x>=6);i++) tick(s,.1,false)
    const qty=driverLoad(s,driver)
    if(!qty) throw Error('no load')
    driver.sick=1
    s.revision++
    tick(s,.1,false)
    const parked=s.cart.parked?.[0]?.qty
    s=deserialize(serialize(s))
    for(let i=0;i<2500&&!s.deliveries;i++) {tick(s,.1,false);checkBalance()}
    ;[parked===qty,s.deliveries,mainTransit(s),s.lastBill?.qty]
  `)
  assert.deepEqual([...flags],[true,1,0,120])
})

const side=workshop+`
  s.money=8000
  s.stock[0]=300
  hireLineCrew(s)
  const plan=newRemodel(s),press=footprint('press',1,-5,0),bench=footprint('bench',8,8,0)
  const issue=editRemodel(plan,{kind:'pair',quote:{press,bench,items:[press,bench],product:0}})
  if(issue||!orderRemodel(s,plan)) throw Error(issue||reviewRemodel(plan).issue)
  s.lines[0].speed=1.6
  selectOrder(s,{...marketLot(s,0),routeLine:1,qty:60})
  function fixed() {
    for(const w of s.workers) if(department(w)==='Transport'&&w.serial!==7)
      assignScope(s,w,{lines:[w.serial===2?0:1]})
  }
`

test('two actual side-line trips reserve separate loads, survive reload and finish a single lot',()=>{
  const flags=model(side+`
    legacyPickup(s)
    legacyPickup(s.lines[0])
    s.applicants.push({...s.workers.at(-1),serial:s.serial++})
    hire(s,0)
    fixed()
    let pair=false,invalid=false
    for(let i=0;i<2500&&s.lines[0].done<60;i++) {
      tick(s,.1,false)
      const l=s.lines[0],loads=Object.values(l.loads||{})
      if(l.packed+(l.transit||0)>bufferLimit(s,'line-1')||lineRawNeed(l)<0||
        loads.reduce((a,b)=>a+b,0)!==(l.transit||0)) throw Error('line balance')
      if(loads.length===2&&!pair) {
        const old=JSON.stringify(l.loads)
        s=deserialize(serialize(s))
        pair=JSON.stringify(s.lines[0].loads)===old
        l.transit++
        try {deserialize(serialize({...s,lines:[l]}))} catch {invalid=true}
      }
    }
    ;[pair,invalid,s.lines[0].done,s.lines[0].remaining,s.lines[0].transit]
  `)
  assert.deepEqual([...flags],[true,true,60,0,0])
})

test('a surplus driver waiting after the side lot never blocks the main forklift lane',()=>{
  const flags=model(side+`
    s.applicants.push({...s.workers.at(-1),serial:s.serial++})
    if(!hire(s,0)) throw Error('Missing second driver')
    fixed()
    const serial=s.workers.at(-1).serial
    let restored=false,rested=false
    for(let i=0;i<4200&&s.totalSales<180;i++) {
      tick(s,.1,false)
      if(s.lines[0].done!==60) continue
      const w=s.workers.find(w=>w.serial===serial)
      if(!w.pastime||!atStation(w.agent)) continue
      if(!safeWaitingSpot(w.agent.x,w.agent.y)) throw Error('Waiting inside the aisle')
      if(!restored) {
        s=deserialize(serialize(s))
        restored=true
      } else rested=true
    }
    ;[restored,rested,s.delivered,s.lines[0].done,s.totalSales]
  `)
  assert.deepEqual([...flags],[true,true,120,60,180])
})

test('an idle driver already in the braking path steps aside before the forklift moves',()=>{
  const flags=model(`
    const s=startShift(),m=mapOf(s)
    s.liftSpeed=1
    s.lift={progress:.06,handling:true,targetDock:0,load:0}
    const a={x:9,y:11,targetX:9,targetY:11,activity:'idle',dx:0,dy:0,frac:0,wait:0,distance:0}
    const w={serial:12,job:'Transport',agent:a,post:-1}
    m.roster=[w]
    m.lift=liftPosition(s)
    const waited=advanceLift(s,.2)===s.lift.progress&&s.lift.blocked
    for(let i=0;i<60;i++) walk(s,w,m,step/secondsPerDay)
    ;[waited,a.y,atStation(a),advanceLift(s,.2)>s.lift.progress]
  `)
  assert.deepEqual([...flags],[true,12,true,true])
})

test('a legacy single-handler save hands its original load to the same worker exactly once',()=>{
  const flags=model(side+`
    fixed()
    for(let i=0;i<800&&!s.lines[0].transit;i++) tick(s,.1,false)
    const {crew,transit}=s.lines[0]
    if(!transit) throw Error('no shipment')
    delete s.lines[0].loads
    s=deserialize(serialize(s))
    const driver=s.workers.find(w=>w.serial===crew[2])
    const same=driverLoad(s,driver)===transit
    for(let i=0;i<2500&&s.lines[0].done<60;i++) tick(s,.1,false)
    ;[same,s.lines[0].done,s.lines[0].transit]
  `)
  assert.deepEqual([...flags],[true,60,0])
})

test('no transport means no packaging, and a new floater clears the queue without a second order',()=>{
  const flags=model(workshop+`
    const karl=s.workers[2]
    karl.sick=6
    s.revision++
    for(let i=0;i<200;i++) tick(s,.1,false)
    const none=[lineDrivers(s).length,mainTransit(s),s.waiting,s.packed,s.delivered,stageCapacity(s,0).cart]
    s.rates={0:[8]}
    const first=hireDriver()
    for(let i=0;i<800&&!s.delivered;i++) {tick(s,.1,false);checkBalance()}
    ;[...none,first.assignment==null,employee(s,2)===first,s.delivered>0,!s.rates[0]]
  `)
  assert.deepEqual([...flags],[0,0,0,0,0,0,true,true,true,true])
})

const normalRun=workshop+`
  function runUntil(done) {
    for(let i=0;i<60000&&!done();i++) tick(s,step/secondsPerDay,true)
    if(!done()) throw Error('timed out at '+s.time)
  }
`

test('after dispatch the main driver starts long-route refills as readily as a fixed driver at 1×',()=>{
  const results=model(normalRun+`
    legacyPickup(s)
    s.money=8000
    s.stock[0]=220
    hireLineCrew(s)
    const plan=newRemodel(s),press=footprint('press',1,-5,0),bench=footprint('bench',8,8,0)
    const issue=editRemodel(plan,{kind:'pair',quote:{press,bench,items:[press,bench],product:0}})
    if(issue||!orderRemodel(s,plan)) throw Error(issue||reviewRemodel(plan).issue)
    s.lines[0].speed=1.6
    legacyPickup(s.lines[0])
    runUntil(()=>!s.job)
    const before=serialize(s)
    ;[false,true].map(fixed=>{
      s=deserialize(before)
      const start=s.time,drivers=lineDrivers(s,1)
      const line=s.lines[0]
      const refill=Math.max(...drivers.map(w=>stockPickupDays(s,line.points[0],walkingPace(w))))

      // Start both assignments on the same planning tick at the parked cart.
      const parked=[Math.round(s.cart.x),Math.round(s.cart.y)]
      for(const w of drivers) assignScope(s,w,fixed?{lines:[1]}:null)
      selectOrder(s,{...marketLot(s,0),routeLine:1,qty:120})
      let parallel=false,firstPickup,ready=0,carrying=0
      const deliveries=[]
      runUntil(()=>{
        const a=drivers[0].agent
        if(firstPickup===undefined&&a?.partSlot==='blank') {
          if(a.x!==parked[0]||a.y!==parked[1]) throw Error('Driver left via shift gate')
          firstPickup=s.time-start
        }
        if(drivers.every(w=>w.lineId===1&&driverLoad(s,w)>0)) parallel=true
        const bin=inputLoad(s,line.id,'blank'),next=readyQty(bin)
        if(carrying&&!bin?.carrying&&next>ready&&deliveries.length<2) deliveries.push([s.time-start,carrying])
        ready=next
        carrying=bin?.carrying||0
        return line.done>=120
      })
      if(firstPickup===undefined||deliveries.length!==2) throw Error('No shared refill')
      return {drivers:drivers.length,parallel,firstPickup,deliveries,took:s.time-start,refill}
    })
  `)
  const [floating,fixed]=structuredClone(results)
  assert.deepEqual([floating.drivers,fixed.drivers],[2,2])
  assert.ok(floating.parallel&&fixed.parallel)
  assert.equal(floating.firstPickup,fixed.firstPickup)
  assert.deepEqual(floating.deliveries,fixed.deliveries)

  // Over the full run, different shift handovers may cost at most one round trip.
  assert.ok(Number.isFinite(floating.refill)&&Math.abs(floating.took-fixed.took)<=floating.refill,
    JSON.stringify({floating,fixed}))
})

test('restricting the second handler invalidates the old product rate even across a product change and reload',()=>{
  const flags=model(normalRun+`
    s.skills.push(2)
    const second=hireDriver()
    runUntil(()=>!s.job)
    const paid=s.rates[0].slice()
    s.stock[2]=80
    selectOrder(s,{...marketLot(s,2),qty:60})
    for(let i=0;i<70;i++) tick(s,step/secondsPerDay,true)
    if(s.product!==2||!assignScope(s,second,{product:2})) throw Error('product change')
    for(let i=0;i<70;i++) tick(s,step/secondsPerDay,true)
    s=deserialize(serialize(s))
    const offer={...marketLot(s,0),qty:60,due:s.month+6,price:8}
    const quote=orderCost(s,offer).plan
    const fresh=orderCost({...s,rates:{}},offer).plan
    ;[paid.length>0,!s.rates[0],s.previousRates[0].join()===paid.join(),quote.measured,quote.days,fresh.days]
  `)
  assert.deepEqual([...flags],[true,true,true,false,85,85])
})

test('a staffing preview cannot park a live load, discard throughput or alter a running sample',()=>{
  model(workshop+`
    const driver=hireDriver()
    s.skills.push(1)
    for(let i=0;i<800&&!driverLoad(s,driver);i++) tick(s,.1,false)
    if(!driverLoad(s,driver)) throw Error('test needs a loaded cart')
    s.rates={0:[35,37]}
    s.job.sample={time:s.time,qty:s.packed}
    const original=serialize(s)

    // The construction draft shares the real cart, job and measurements. Simulate a different roster.
    const preview={...newRemodel(s).draft,lines:s.lines.map(l=>({...l})),messages:[],
      workers:s.workers.map(w=>w===driver?{...w,sick:1}:{...w})}
    roster(preview,mapOf(preview))
    if(serialize(s)!==original) throw Error('preview mutated live cart or history')
    parallelBudget(s,1)
    if(serialize(s)!==original) throw Error('budget mutated the running company')
  `)
})

test('eligible carts have first choice and a newly freed handler does not take a warehouse pickup en route',()=>{
  const owners=model(`
    const owners=[]
    for(const restricted of [false,true]) {
      let s=startShift(null,9,112350)
      legacyPickup(s)
      arrangeWorkshop(s,0)
      s.talks=false
      s.smoking='Verbot'
      Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
      if(!hire(s,0)) throw Error('Hire')
      const helper=s.workers.at(-1)
      s.skills.push(0)
      if(restricted&&!assignScope(s,helper,{product:0})) throw Error('Scope')
      let released=false
      for(let i=0;i<3600;i++) {
        tick(s,step/secondsPerDay,true)
        const moving=s.workers.filter(w=>w.agent?.partTo===0)
        if(moving.length>1) throw Error('Duplicate assignment')
        if(!released&&moving.length) {
          if(!s.cart.load) throw Error('Regular cart must be busy')
          owners.push(moving[0].serial===helper.serial?'driver':'warehouse')
          if(restricted&&!assignScope(s,helper,null)) throw Error('Release')
          released=true
          s=deserialize(serialize(s))
        }
        const b=inputLoad(s,0,'saw')
        if(b?.carrying) {
          if(b.worker!==(restricted?5:helper.serial)) throw Error('Pickup changed owner')
          owners.push(b.carrying>0)
          break
        }
      }
    }
    owners
  `)
  assert.deepEqual([...owners],['driver',true,'warehouse',true])
})
