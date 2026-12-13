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
