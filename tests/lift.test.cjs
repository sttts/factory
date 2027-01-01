const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// One full pallet, no other production. Drive the actual dispatch loop at 60 fps.
const yard=`
  const s=startShift(),dt=step/secondsPerDay
  s.purchase=null
  s.atLift=s.packed=12
  s.liftSpeed=1
  const post=()=>footprint('extinguisher',7,10,0)
  function drive(limit=1200) {
    for(let i=0;i<limit&&!s.delivered;i++) ship(s,dt)
  }
`

test('the driver passes a fixed pallet, inserts the forks end-on and lifts before reversing',()=>{
  const result=model(yard+`
    let behind=false,insert=false,raised=false,withdraw=false,copy
    const {x,y,w,d}=palletStand
    for(let i=0;i<600&&!s.delivered;i++) {
      ship(s,dt)
      const p=liftPosition(s)
      if(palletStand.x!==x||palletStand.y!==y) throw Error('Stand moved')
      if(copy) {
        ship(copy,dt)
        if(JSON.stringify(liftPosition(copy))!==JSON.stringify(p)) throw Error('Resume moved the forks')
      }
      if(!p.loaded&&p.x-1.81>x+w&&Math.abs(p.y-y)<.01) behind=true
      if(!p.loaded&&p.inserting&&p.x-1.81<x+w) {
        if(!behind||p.angle!==0||Math.abs(p.y-y)>.001||p.reach!==.27) throw Error('Misaligned approach')
        insert=true
        copy??=deserialize(serialize(s))
      }
      if(p.loaded&&!raised) {
        if(!insert||Math.abs(p.x-1.78-(x-w))>.001||Math.abs(p.y-.41-(y-d))>.001) throw Error('Sliding pallet')
        if(p.gear!==0) throw Error('Driving during lift')
        if(p.reach>.48) raised=true
      }
      if(raised&&p.loaded&&p.gear===1&&p.inserting) withdraw=true
    }
    ;[behind,insert,raised,withdraw,s.delivered]
  `)
  assert.deepEqual([...result],[true,true,true,true,12])
})

test('forks, load and swinging counterweight clear the post in both directions including after reload',()=>{
  const results=model(yard+`
    if(!addBuilding(s,post())) throw Error('Cannot place the obstacle')
    let copy,emptyTurn=false,fullTurn=false
    let previous=liftPosition(s)
    for(let i=0;i<1000&&!s.delivered;i++) {
      ship(s,dt)
      const p=liftPosition(s)
      if(!liftClear(p,liftYard(s).blocks)) throw Error('Clipped the post')
      if(Math.hypot(p.x-previous.x,p.y-previous.y)>.05||Math.cos(p.angle-previous.angle)<.999) throw Error('Jump')
      previous=p
      if(copy) {
        ship(copy,dt)
        if(JSON.stringify(s.lift)!==JSON.stringify(copy.lift)) throw Error('Route changed on reload')
      }
      if(Math.abs(p.angle)>.4&&Math.abs(p.steer)>.3) {
        if(p.loaded) fullTurn=true
        else emptyTurn=true
        copy??=deserialize(serialize(s))
      }
      if(s.packed+s.lift.load+s.delivered!==12) throw Error('Lost or duplicated cargo')
    }
    ;[emptyTurn,fullTurn,s.delivered,copy.delivered,s.lift.progress,!!s.lift.route]
  `)
  assert.deepEqual([...results],[true,true,12,12,0,false])
})

test('a building placed in the middle of a turn forces the driver around the other side',()=>{
  const result=model(yard+`
    addBuilding(s,post())
    drive(90)
    if(!s.lift.route||!addBuilding(s,footprint('extinguisher',8,12,0))) throw Error('Missing second obstacle')
    let detour=false
    for(let i=0;i<2200&&!s.delivered;i++) {
      const last=liftPosition(s)
      ship(s,dt)
      const p=liftPosition(s)
      if(Math.hypot(p.x-last.x,p.y-last.y)>.06||!liftClear(p,liftYard(s).blocks)) throw Error('Discontinuous detour')
      if(p.y<liftLane-.5) detour=true
    }
    ;[detour,s.delivered]
  `)
  assert.deepEqual([...result],[true,12])
})

test('a late obstruction makes the loaded driver wait, then resume after demolition',()=>{
  const result=model(yard+`
    drive(270)
    if(s.lift.load!==12) throw Error('No load at handover')
    const wall=Array.from({length:8},(_,i)=>footprint('wall',7,i+7,0))
    s.objects.push(...wall)
    s.revision++
    drive(240)
    const stopped=s.lift.progress===.5&&s.lift.blocked&&s.lift.load===12&&!s.delivered
    s.objects=[]
    s.revision++
    drive()
    ;[stopped,s.delivered,!!s.lift.blocked]
  `)
  assert.deepEqual([...result],[true,12,false])
})

test('crossing pedestrians get priority, a persistent obstruction induces a shunting manoeuvre',()=>{
  const result=model(yard+`
    const person={x:8,y:10,dx:0,dy:0,frac:0}
    mapOf(s).roster=[{serial:31,agent:person}]
    let stopped=false,shunt=false
    for(let i=0;i<1300&&!s.delivered;i++) {
      ship(s,dt)
      const p=liftPosition(s)
      if(liftOverlap(p,{x:8.5,y:10.5,w:.23,d:.23})) throw Error('Pedestrian struck')
      if(s.lift.blocked) stopped=true
      if(p.loaded&&p.gear>0||!p.loaded&&p.gear<0&&s.lift.progress) shunt=true
    }
    ;[stopped,shunt,s.delivered]
  `)
  assert.deepEqual([...result],[true,true,12])
})

test('a yard vehicle occupies the detour and the driver replans without cutting across it',()=>{
  const result=model(yard+`
    addBuilding(s,post())
    s.rescue={start:s.time-4}
    let stopped=false,swerved=false,loadedWait=false
    for(let i=0;i<3200&&!s.delivered;i++) {
      // The empty forks fit through the gap. A pallet requires the ambulance to pull out.
      if(s.lift.load) s.time+=dt
      const ambulance=ambulanceBody(gateTime(s,'rescue',s.rescue.start))
      ship(s,dt)
      const p=liftPosition(s)
      if(liftOverlap(p,ambulance)||!liftClear(p,liftYard(s).blocks)) throw Error('Collision')
      if(s.lift.blocked) stopped=true
      if(s.lift.blocked&&p.loaded) loadedWait=true
      if(p.y<liftLane-.5) swerved=true
    }
    ;[stopped,swerved,loadedWait,s.delivered]
  `)
  assert.deepEqual([...result],[true,true,true,12])
})

test('the side truck and the loading manoeuvre yield in either arrival order',()=>{
  const result=model(`
    const delivered=[]
    for(const start of [0,30,150,270,330]) {
      ${yard}
      if(start===30) s.lift.dock=11
      s.network.traffic=initialTraffic(0,false)
      s.network.traffic.cars=[]
      for(let i=0;i<1200;i++) {
        if(i===start) s.freight=[{line:1,product:0,qty:12,customer:'Großhandel',price:1,spot:true,elapsed:0}]
        handlePickups(s,motionSeconds(dt))
        ship(s,dt)
        const truck=pickupPosition(s)
        if(truck&&liftOverlap(liftPosition(s),pickupBody(truck))) throw Error('Crossed a truck')
        if(s.delivered&&!truck) break
      }
      delivered.push(s.delivered===12&&!s.freight.length)
    }
    delivered
  `)
  assert.deepEqual([...result],[true,true,true,true,true])
})

test('a new order cannot move the ramp during a trip and malformed saved paths are refused',()=>{
  const result=model(yard+`
    s.lift.dock=11
    drive(70)
    const x=liftPosition(s).x
    s.purchase={dock:11,arrives:100}
    if(x!==liftPosition(s).x) throw Error('Moving ramp')
    drive()
    s.purchase=null
    delete s.lift.dock
    s.atLift=s.packed=12
    addBuilding(s,post())
    ship(s,dt)
    s.lift.route.points[1][3]=0
    let rejected=false
    try {deserialize(serialize(s))} catch {rejected=true}
    ;[s.delivered,rejected]
  `)
  assert.deepEqual([...result],[12,true])
})

test('a stopped pallet leaves room for emergency vehicles to complete both legs of the trip',()=>{
  const cases=model(yard+`
    const results=[]
    for(const kind of ['rescue','fire']) for(const age of kind==='fire'?[4.1]:[4.1,14.9]) {
      s.time=40
      s.network.traffic=initialTraffic(motionTime(s),false)
      const start=s.time-age/secondsPerDay
      s.rescue=kind==='rescue'?{start}:null
      s.incident=kind==='fire'?{kind:'Feuer',start,until:s.time+24,cost:55}:null
      s.lift={progress:187/270,load:6,handling:true,targetDock:0,blocked:kind==='rescue'}
      s.packed=s.atLift=s.delivered=0
      const body=()=>kind==='fire'?s.incident&&fireBody(fireAge(s)):s.rescue&&ambulanceBody(gateTime(s,kind,start))
      let parked=false
      for(let i=0;i<1800;i++){
        s.time+=dt
        advanceRoads(s,step)
        const vehicle=body()
        if(vehicle&&vehicle.x===9.48) parked=true
        if(vehicle&&!liftClear(liftPosition(s),[vehicle])) throw Error('Gate collision')
        ship(s,dt)
        if(vehicle&&!liftClear(liftPosition(s),[vehicle])) throw Error('Fork collision')
        if(s.incident&&parked) respondToIncident(s)
      }
      results.push([kind,age,parked,!s.rescue,s.delivered,s.lift.load])
    }
    results
  `)
  assert.deepEqual(JSON.parse(JSON.stringify(cases)),[
    ['rescue',4.1,true,true,6,0],['rescue',14.9,false,true,6,0],['fire',4.1,true,true,6,0]
  ])
})

test('an ambulance can reverse past the clear corner of a loaded forklift after a handover',()=>{
  const result=model(yard+`
    s.time=20
    s.rescue={start:s.time-16.5/secondsPerDay}
    s.network.traffic=initialTraffic(motionTime(s),false)
    s.lift={progress:186/270,load:12,handling:true,targetDock:0,blocked:true}
    s.packed=s.atLift=0
    const ambulance=()=>ambulanceBody(gateTime(s,'rescue',s.rescue.start))
    const corner=roadOverlap(liftBody(liftPosition(s)),ambulance(),.06)
    for(let i=0;i<1200&&!s.delivered;i++) {
      s.time+=dt
      advanceRoads(s,step)
      ship(s,dt)
      if(s.rescue&&liftOverlap(liftPosition(s),ambulance())) throw Error('Collision')
    }
    ;[corner,!s.rescue,s.delivered,!!s.lift.blocked]
  `)
  assert.deepEqual([...result],[true,true,12,false])
})

// Both runners must reach their original destination without losing the pallet.
function walkPastLift(setup,steps,retreat) {
  return model(yard+`
    const m=mapOf(s)
    const a={dx:0,dy:0,frac:0,wait:0,totalWait:0,distance:0}
    const runner={serial:11,agent:a}
    m.roster=[runner]
    s.atLift=s.packed=0
    ${setup}
    let stopped=false,aside=false
    for(let i=0;i<${steps};i++) {
      m.lift=s.lift.progress?liftPosition(s):null
      m.busy.fill(0)
      walk(s,runner,m,dt)
      ship(s,dt)
      if(s.lift.blocked) stopped=true
      if(${retreat}) aside=true
      const body=walkerBody(a,a.x+a.dx*a.frac,a.y+a.dy*a.frac)
      if(liftOverlap(liftPosition(s),body)) throw Error('Pedestrian struck')
    }
    ;[stopped,aside,atStation(a),s.delivered]
  `)
}

test('a runner can back out of a detour beside a loaded forklift and both finish',()=>{
  const results=walkPastLift(`
    Object.assign(a,{x:5,y:11,targetX:8,targetY:10,detour:1,previous:cell(4,11)})
    Object.assign(s.lift,{progress:14/15,load:12,handling:true})
  `,600,'a.y===12')
  assert.deepEqual([...results],[true,true,true,12])
})

test('a carton runner can retrace the only step clear of the turning loaded forks',()=>{
  const results=walkPastLift(`
    Object.assign(a,{x:10,y:10,targetX:11,targetY:2,activity:'cartons',previous:cell(10,11)})
    Object.assign(s.lift,{progress:366/540,load:6,handling:true,targetDock:0})
  `,800,'a.x===10&&a.y===11')
  assert.deepEqual([...results],[true,true,true,6])
})

test('after a sawmill fire the returning driver resumes the loaded trip and dispatches the original lot',()=>{
  const results=model(`
    const seed=195411,found=company
    company=(...args)=>({...found(...args),seed})
    let s=automatedShift(null,9,seed)
    arrangeWorkshop(s,2)
    sharedBreaks(s,false)
    buildDoor(s,6)
    const advance=()=>{
      if(s.vendor===s.embargo) chooseVendor(s,s.vendor?0:1)
      tick(s,step/secondsPerDay,true)
    }
    while(s.time<90&&(!s.lift.load||s.lift.progress<.85)&&!s.lost) advance()
    if(!s.lift.load||s.lift.progress<.85||s.incident) throw Error('Expected a loaded trip before the fire')
    startFire(s)
    const {qty,lotId,due}=dispatchLot(s),{load,progress}=s.lift
    const deadline=s.incident.until+12
    while(s.incident&&s.time<deadline&&!s.lost) advance()
    let reloaded=false
    while(employee(s,7).agent&&s.time<deadline&&!s.lost) {
      if(s.lift.progress!==progress||s.lift.load!==load) throw Error('Forklift moved without driver')
      const a=employee(s,7).agent
      if(!reloaded&&a.activity==='board'&&a.frac>.5) {
        s=deserialize(serialize(s))
        reloaded=true
      }
      advance()
    }
    if(!reloaded||employee(s,7).agent) throw Error('Driver did not board the parked forklift')
    while(dispatchLot(s)?.lotId===lotId&&s.time<due*MONTH&&!s.lost) advance()
    ;[s.lastBill?.lotId===lotId,s.lastBill?.qty===qty,s.totalSales===qty]
  `)
  assert.deepEqual([...results],[true,true,true])
})

// Positions of drivers stranded by an old detour, plus two stops partway through a turn.
const parkedDriver=`
  function parked(frame,x,y) {
    const s=startShift(null,9,112350)
    arrangeWorkshop(s,2)
    Object.assign(s.lift,{progress:frame/540,handling:true,load:frame>=270?6:0})
    const m=mapOf(s)
    roster(s,m)
    const w=employee(s,7)
    initAgent(s,w,m)
    Object.assign(w.agent,{x,y,detour:1,wait:4,previous:cell(x+1,y)})
    return s
  }
  function returnToLift(s) {
    const p=liftPosition(s)
    for(let i=0;i<1800;i++) {
      const a=employee(s,7).agent
      if(!a) return
      const body=walkerBody(a,a.x+a.dx*a.frac,a.y+a.dy*a.frac)
      if(liftOverlap(p,body,.08)) throw Error('Walked through cab or forks')
      tick(s,step/secondsPerDay,true)
    }
    throw Error('Stranded driver')
  }
`

test('a saved detour can go around the parked cab and cannot cut across the forks on a bend',()=>{
  model(parkedDriver+`
    for(const [frame,x,y] of [[68,10,11],[483,8,12],[170,11,11],[385,12,9]]) {
      const s=deserialize(serialize(parked(frame,x,y)))
      const w=employee(s,7),a=w.agent
      const end=plannedWalk(s,w).at(-1)
      if(end?.[0]!==a.targetX||end?.[1]!==a.targetY) throw Error('Incomplete route preview')
      returnToLift(s)
    }
  `)
})

test('the parked forklift waits for a closed pedestrian exit to reopen',()=>{
  model(parkedDriver+`
    const s=parked(483,11,13),{progress,load}=s.lift
    s.objects.push(...[[10,13],[11,12],[12,13]].map(([x,y])=>footprint('wall',x,y,0)))
    s.revision++
    for(let i=0;i<360;i++) tick(s,step/secondsPerDay,true)
    const a=employee(s,7).agent
    if(a?.x!==11||a.y!==13||s.lift.progress!==progress||s.lift.load!==load) throw Error('Boarded through wall')
    s.objects.pop()
    s.revision++
    returnToLift(s)
  `)
})

// Recreate the gate arrivals of month 14 on the first loaded trip instead of simulating a year.
test('the reversing forklift lets all three arriving sawmill handlers cross, including on reload',()=>{
  const results=model(`
    const base=automatedShift(null,9,112350),dt=step/secondsPerDay
    legacyPickup(base)
    arrangeWorkshop(base,0)
    sharedBreaks(base,false)
    buildDoor(base,6)

    // The serial numbers determine the arrival lanes, walking speeds and waiting places.
    base.serial=70
    while(base.time<40&&(!base.lift.load||liftPosition(base).x>9.6)) tick(base,dt,true)
    if(base.lift.load!==6||base.delivered) throw Error('Expected the first loaded trip')
    const saved=serialize(base)
    const results=[]
    for(const [drivers,reload] of [[2,false],[3,false],[3,true]]) {
      let s=deserialize(saved)
      s.money=2000
      for(const job of ['Fertigung',...Array(drivers-1).fill('Transport')]) {
        const w=candidate(s)
        Object.assign(w,{job,ability:2,wage:startingWage(2),trait:0})
        s.applicants.unshift(w)
        if(!hire(s,0)) throw Error('Hiring '+job)
      }
      let blockedAt=null,parked=false,resumed=false
      const first=dispatchLot(s).lotId
      while(s.time<base.time+20&&s.delivered<12) {
        const previous=liftPosition(s)
        tick(s,dt,true)
        const p=liftPosition(s)
        if(Math.hypot(p.x-previous.x,p.y-previous.y)>.06) throw Error('Forklift jumped')

        // Check both moving trips and the parked cab during the shared retreat.
        if(s.lift.progress||drivers===3) for(const {agent:a} of s.workers) {
          if(a&&liftOverlap(p,walkerBody(a,a.x+a.dx*a.frac,a.y+a.dy*a.frac))) throw Error('Worker struck')
        }

        // Reload while the forklift yields to an arriving worker and again after the first unload.
        if(drivers===3) {
          const blocker=mapOf(s).liftBlocker
          if(blockedAt===null&&s.lift.blocked&&s.workers.slice(-3).some(w=>w.serial===blocker)) {
            blockedAt=s.lift.progress
            if(reload) s=deserialize(serialize(s))
          }
          if(blockedAt!==null&&!s.delivered&&s.lift.progress>blockedAt) resumed=true
          if(!parked&&s.delivered===6) {
            parked=true
            if(reload) s=deserialize(serialize(s))
          }
        }
      }
      if(s.delivered!==12||dispatchLot(s).lotId!==first) throw Error('Blocked at '+s.delivered+' of 12')
      if(drivers===3&&(blockedAt===null||!resumed||!parked)) throw Error('Missing crossing or handover')
      results.push(s.delivered)
    }
    results
  `)
  assert.deepEqual([...results],[12,12,12])
})

test('two stationary neighbours clear the braking path in turn and leave the next bystander alone',()=>{
  const results=model(yard+`
    const m=mapOf(s)
    const idle=(serial,x,y)=>({serial,post:-1,agent:{x,y,targetX:x,targetY:y,activity:'idle',
      dx:0,dy:0,frac:0,wait:0,distance:0}})
    const people=[idle(55,4,11),idle(57,4,12),idle(58,5,12)]
    m.roster=people
    s.atLift=s.packed=0
    Object.assign(s.lift,{progress:526/540,load:12,handling:true})
    for(let i=0;i<240&&!s.delivered;i++) {
      m.lift=liftPosition(s)
      m.busy.fill(0)
      for(const {agent:a} of people) {
        m.busy[cell(a.x,a.y)]++
        if(a.dx||a.dy) m.busy[cell(a.x+a.dx,a.y+a.dy)]++
      }
      for(const w of people) walk(s,w,m,dt)
      ship(s,dt)
      if(s.lift.progress&&s.lift.load!==12) throw Error('Lost load')
    }
    ;[s.delivered,...people.map(w=>w.agent.distance>0)]
  `)
  assert.deepEqual([...results],[12,true,true,false])
})

// Follow the ordinary order through each transfer, including a save in motion.
test('the rear bay leaves 3½ tiles to the kerb and the whole fork turn reaches the rollers',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    s.money=10000
    const plan=newRemodel(s)
    const place=x=>editRemodel(plan,{kind:'add',cells:[footprint('dock',x,10,0)]})
    place(7)
    if(!reviewRemodel(plan).issue||!liftCycle(plan.draft,7).obstacle||dockTrial(plan.draft,7)) throw Error('Clipped turn')
    undoRemodel(plan)
    place(6)
    const q=reviewRemodel(plan),before=serialize(s)
    const old=dockTrial(s),measured=dockTrial(plan.draft,6)
    if(q.issue||q.cost!==100||before!==serialize(s)||!(measured<old)) throw Error('Invalid comparison')
    if(!orderRemodel(s,plan)) throw Error('Order')
    const seen=new Set()
    let last
    for(let i=0;i<6200;i++) {
      tick(s,step/secondsPerDay,false)
      const p=liftPosition(s),lift=s.lift
      const phase=lift.rolling?'roll':lift.withdraw?'return':p.pitch>.1?'slope':p.loaded&&p.z>.63?'level':''
      if(phase&&!seen.has(phase)) {
        const copy=deserialize(serialize(s)),pose=liftPosition(copy)
        if(rollerOffset(copy)!==rollerOffset(s)||pose.x!==p.x||pose.y!==p.y||pose.angle!==p.angle||
          loadingUnits(copy)!==loadingUnits(s)) throw Error(phase)
        seen.add(phase)
        s=copy
      }
      if(p.pitch!=null) {
        const ground=y=>truckDeckHeight(ownedMotor(s,'truck'))*Math.max(0,Math.min(1,(y-rearFoot)/(rearCrest-rearFoot)))
        for(const a of [-liftAxle,liftRearAxle(liftModel(s))]) {
          const y=p.y-a*Math.cos(p.pitch)
          if(Math.abs(p.z-a*Math.sin(p.pitch)-ground(y))>.0001) throw Error('Floating axle')
        }
      }
      if(last&&lift.rear) {
        const axle=p=>[p.x-liftAxle*Math.cos(p.angle),p.y-liftAxle*Math.sin(p.angle)]
        const [u,v]=axle(last),[x,y]=axle(p),a=(p.angle+last.angle)/2
        if(Math.abs((x-u)*Math.sin(a)-(y-v)*Math.cos(a))>.003) throw Error('Sliding')
      }
      last=lift.rear?p:null
      if(s.delivered&&!lift.withdraw) break
    }
    const dock=activeDock(s,'Versand'),body=shipmentBody(shippingPosition(s))
    if(!(dock.lastTrip.drive>=measured-.05&&dock.lastTrip.wait>=0)||activeDock(s,'Eingang')) throw Error('Timing')
    ;[...seen,s.delivered,body.y-body.d,body.y+body.d,old]
  `)
  assert.deepEqual([...result],['roll','slope','level','return',6,10.5,14,9])
})

test('the original bay rolls the first and last pallet to a stationary stop before lifting',()=>{
  model(yard+`
    s.atLift=s.packed=24
    s.lift.rolling=rollerSeconds
    let rolls=0,offset=0
    for(let i=0;i<1400&&s.delivered<24;i++) {
      ship(s,dt)
      const current=rollerOffset(s)
      if(current>offset) rolls++
      if(current&&s.lift.progress>.4&&s.lift.progress<.5) throw Error('Premature insertion')
      if(current&&s.lift.load&&s.lift.progress<.59&&current!==rollerRun) throw Error('Early next pallet')
      offset=current
    }
    if(rolls!==2||s.delivered!==24||s.atLift) throw Error('Missing pallet')
  `)
})

const rampYard=`
    let s=startShift(null,0,112350)
    s.money=10000
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'add',cells:[footprint('dock',6,10,0)]})
    if(!orderRemodel(s,plan)) throw Error('Order')
    while(s.remodel) tick(s,step/secondsPerDay,false)
    s.atLift=s.packed=12
    s.network.holiday='geliefert'
    const drive=()=>{s.time+=step/secondsPerDay;advanceGates(s,step);ship(s,step/secondsPerDay)}
`

test('a replacement forklift waits until the previous driver has reversed clear of the truck',()=>{
  for(const onReturn of [false,true]) {
    const years=model(`
      ${rampYard}
      s.month=releaseMonth(1990,6)
      s.time=s.month*MONTH+5
      s.job.due=s.month+12
      s.purchase=null
      for(let i=0;i<600&&!(${onReturn}?s.lift.withdraw:liftPosition(s).pitch>.1);i++) drive()
      if(!buyMotor(s,motorQuote(s,'lift',2).token)) throw Error('Purchase')
      for(let i=0;i<600&&!s.lift.withdraw;i++) drive()
      const before=liftModel(s).year
      s=deserialize(serialize(s))
      const after=liftModel(s).year
      for(let i=0;i<600&&s.lift.withdraw;i++) drive()
      ;[before,after,liftModel(s).year]
    `)
    assert.deepEqual([...years],[1950,1950,1990])
  }
})

test('a truck waits for the remaining half pallet to reverse clear of the sill and come back after reload',()=>{
  const result=model(`
    ${rampYard}
    s.delivered=truckLimit(s)-6
    for(let i=0;i<600&&!s.shipment;i++) drive()
    const qty=truckLimit(s),initial=liftPosition(s)
    for(let i=0;i<20;i++) drive()
    if(s.lift.load!==6||truckAge(s)>.001||liftPosition(s).y>=initial.y) throw Error('Departing under the forks')
    s=deserialize(serialize(s))
    for(let i=0;i<400&&s.lift.withdraw;i++) drive()
    if(s.lift.withdraw||!liftPosition(s).loaded||liftPosition(s).y>=rearFoot) throw Error('No safe waiting place')
    s=deserialize(serialize(s))
    for(let i=0;i<900&&s.lift.load;i++) drive()
    ;[s.delivered-qty,s.lift.load,loadingList(s).n]
  `)
  assert.deepEqual([...result],[6,0,6])
})

test('the approach and return protect both road strips of a working ramp',()=>{
  model(`
    ${rampYard}

    for(const returning of [false,true]) {
      for(let i=0;i<600&&(returning?!s.lift.withdraw:s.lift.progress<.6);i++) drive()
      const roads=s.objects.filter(o=>o.type==='road'&&o.x>=6&&o.x<8&&o.y>10)
      if(roads.length!==8||!!s.lift.withdraw!==returning) throw Error('Missing approach')
      const before=s.money
      for(const o of roads) sellBuilding(s,o)
      if(!roads.every(o=>s.objects.includes(o))||s.money!==before) throw Error('Road sale during trip')
      s=deserialize(serialize(s))
    }
  `)
})
