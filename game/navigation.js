'use strict'

// Paths and reservations are ephemeral. A save contains each person's current destination and step.
const maps=new WeakMap()
const cardinal=[[1,0],[0,1],[-1,0],[0,-1]]
const cell=(x,y)=>(x+14)*64+y+14
function mapOf(s) {
  let m=maps.get(s)
  if (m?.revision===s.revision) return m
  const costs=new Uint8Array(64*64)
  for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
    if (owned(s,x,y)) costs[cell(x,y)]=10
  }
  function block(x,y,w,d) {
    for(let i=0;i<w;i++) for(let j=0;j<d;j++) costs[cell(x+i,y+j)]=0
  }
  const back=hallBack(s)
  block(0,back,1,10-back)
  block(15,-1,1,10)
  block(15,13,1,2)
  block(6,14,9,1)
  block(-2,14,3,1)
  block(0,back,13,1)
  block(5,0,1,9)
  for(const k of s.openings||[]) costs[k]=10
  for(const y of [...s.doors,...(s.gaps||[])]) costs[cell(5,y)]=10
  for(const p of s.presses) block(p.x,p.y,2,2)
  for(const o of s.fittings) {
    if(o.type==='office') block(o.x+officePlan.flight,o.y+1,1,officePlan.depth-1)
    else if(o.type==='receiving'&&o.w===1) {
      for(let i=0;i<3;i++) block(o.x,o.y+2*i,1,1)
    } else block(o.x,o.y,o.w,o.d)
  }
  block(9,10,1,1)
  block(...shipmentFeed,1,2)
  block(11,3,1,1)
  const monument=!!visibleTribute(s)
  if(monument) {
    const place=tributeLocation(s)
    block(Math.floor(place.x),Math.floor(place.y),1,1)
  }
  const parking=directorParking(s)
  block(parking.x,parking.y,parking.w,parking.d)

  // Reserve the corner for the collection only while it is actually parked here.
  const motorCourt=homeMotorCourt(s)
  if(motorCourt) block(13,0,2,3)
  if(s.incident?.kind==='Wasserschaden') block(4,7,1,2)
  block(2,10,2,4)
  block(-5,6,1,4)
  for(const k of [...originalTrunks,...(s.trunks||[])]) if(!s.felled?.includes(k)) costs[k]=0
  for(const o of s.objects) {
    if (o.type==='hall'||o.raised||o.type==='crane'&&craneDock(s,o)) continue
    if (o.type==='gate') costs[cell(o.x,o.y)]=10
    else if (o.type==='path') costs[cell(o.x,o.y)]=5
    else if (o.type==='road') costs[cell(o.x,o.y)]=14
    else block(o.x,o.y,o.w,o.d)
  }
  for(const o of s.objects) {
    if(o.type==='dock'&&rearDock(s,o.x)) block(o.x,o.y-2,2,6)
    if(rollerCrane(o)) block(o.x,o.y,o.w,5)
  }
  const spots=[]
  for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
    if (costs[cell(x,y)] && (x!==5||y<0||y>=10)) spots.push([x,y])
  }
  m={revision:s.revision,monument,costs,flows:new Map(),busy:new Uint16Array(64*64),spots}
  maps.set(s,m)
  m.motorCourt=motorCourt
  return m
}

// Compute a shared distance field per destination, so 2000 people never run 2000 path searches per frame.
function flow(m,destination) {
  if (m.flows.has(destination)) return m.flows.get(destination)
  const dist=new Uint16Array(m.costs.length).fill(65535)
  const queue=[destination]
  dist[destination]=0
  for(let j=0;j<queue.length;j++) {
    const index=queue[j]
    const score=dist[index]+m.costs[index]
    for(const delta of [64,-64,1,-1]) {
      const k=index+delta
      if (m.costs[k]&&dist[k]>score) {
        if(m.parked&&crossesParkedLift(m.parked,index,k)) continue
        dist[k]=score
        queue.push(k)
      }
    }
  }
  m.flows.set(destination,dist)
  return dist
}

function nearGoal(m,pos) {
  const [x,y]=pos
  if (m.costs[cell(x,y)]) return pos
  for(let r=1;r<5;r++) for (const [a,b] of cardinal) {
    if(m.costs[cell(x+a*r,y+b*r)]) return [x+a*r,y+b*r]
  }
  return pos
}

const stations=[[3,4],[3,7],[4,5],[8,6],[10,6],[3,5],[9,6],[5,11],[-3,8]]
function stationPoint(s,i) {
  if(i===8&&s.eastGate) return [12,-2]
  if(i===3||i===4) return s.fittings[i-2].access||stations[i]
  if(i===6) return s.fittings[2].drop||stations[i]
  if(i>=0&&i<2&&s.finishRun) return activeStations(s)[i].access||stations[i]
  return s.presses[i]?.access||stations[i]
}
function stationPoints(s) {
  return stations.map((_,i)=>stationPoint(s,i))
}
function evacuation(s) {
  return s.incident?.kind==='Feuer'||s.strike>0
}

// The delegate takes the open side of the gate. Leave the pavement and the loading lane clear.
// Give larger shifts distinct, reachable places behind the front row, even after a remodel.
const picketFront=[[4,13],[6,12],[9,12],[5,13],[5,12],[7,12],[8,12],[10,12],[11,12]]
function picketPoint(s,w,m) {
  if(!m.picket||m.picket.crew!==m.roster||m.picket.serial!==s.unionSerial) {
    const gate=flow(m,cell(...nearGoal(m,[4,13])))
    const rank=([x,y])=>{
      const i=picketFront.findIndex(([u,v])=>u===x&&v===y)
      return i<0?10+Math.abs(x-6)+2*Math.abs(y-12):i
    }
    const spots=m.spots.filter(([x,y])=>y<10||y===12||y===13&&(x===4||x===5))
      .filter(([x,y])=>gate[cell(x,y)]<65535).sort((a,b)=>rank(a)-rank(b))
    const delegate=m.roster.find(p=>p.serial===s.unionSerial)
    m.picket={crew:m.roster,serial:s.unionSerial,first:delegate?.slot??0,spots}
  }
  const {spots,first}=m.picket
  const i=w.slot===first?0:w.slot===0?first:w.slot
  return spots[i%spots.length]||shiftGate(m,w)
}

// Only the driver's route needs to treat the parked forklift as a fixed obstacle.
function walkingMap(s,w,m=mapOf(s)) {
  if(w.post!==7) return m
  const parked=liftPosition(s),old=m.boarding?.parked
  if(old&&old.x===parked.x&&old.y===parked.y&&old.angle===parked.angle&&old.loaded===parked.loaded) return m.boarding
  return m.boarding={costs:m.costs,busy:m.busy,spots:m.spots,flows:new Map(),parked}
}

// Test the whole step. A fork on a bend can cut between two clear tile centres.
function crossesParkedLift(p,from,to) {
  const x=(Math.floor(from/64)+Math.floor(to/64))/2-14,y=(from%64+to%64)/2-14
  const body=walkerBody({},x,y)
  if(Math.abs(from-to)===1) body.d+=.5
  else body.w+=.5
  return liftOverlap(p,body,.08)
}

// Use the parked vehicle's actual position for both the walkout and the return.
function cartStep(s,m) {
  return nearGoal(m,[Math.round(s.cart.x),Math.round(s.cart.y)])
}
function driverStep(s,w,m) {
  if(w.post===2) return cartStep(s,m)
  const access=walkingMap(s,w,m),p=access.parked
  const x=Math.floor(p.x),y=Math.floor(p.y)
  for(const [a,b] of [[0,1],[1,0],[0,-1],[-1,0],[0,2],[2,0],[0,-2],[-2,0]]) {
    const u=x+a,v=y+b
    if(!m.costs[cell(u,v)]||liftOverlap(p,walkerBody({},u,v),.08)) continue
    if(!w.agent||flow(access,cell(u,v))[cell(w.agent.x,w.agent.y)]!==65535) return [u,v]
  }
}

// Standby and departure follow the same break schedule. Receiving has its own cycle.
function smokeWindow(w,serial,t,lead=0) {
  const elapsed=serial===8?t:t+serial*7
  const period=serial===8?21:58
  const cycle=Math.floor(elapsed/period)
  const until=(serial===8?0:42)-elapsed%period
  if(until<=lead&&until>-8&&w.smokeCycle!==cycle) return cycle
}

function smokeSpot(s,receiving=false) {
  return s.smoking==='Halle'?[3,8]:[receiving?0:1,12]
}

function staffGoal(s,w,m) {
  const t=s.time
  const serial=w.post>=0?w.post:9+w.serial
  const target=(x,y,task,action='idle',face=1)=>({x,y,task,action,face})
  const taskGoal=([x,y,task,action,cargo],face=1)=>({x,y,task,action,face,cargo})
  if(w.operatorId!=null&&(s.strike||evacuation(s))) return target(w.agent.x,w.agent.y,'Auf Fahrauftrag warten')
  if(s.strike) {
    const [x,y]=picketPoint(s,w,m)
    return target(x,y,'Streik','talk',x%2?1:-1)
  }
  if(evacuation(s)) return target(4+serial%8,13-Math.floor(serial/8)%2,'Sammelplatz','talk',serial%2?1:-1)
  const transfer=partsRun(s,w,m)
  if(transfer) return transfer
  if(w.operatorId!=null) {
    if(w.lineId===0) return target(...cartTarget(s,w),driverLoad(s,w)?'Teile zum Packtisch':'Teile abholen')
    const task=w.lineId&&lineGoal(s,w)
    if(task) return task
    return target(...stockPoint(s),'Auf Fahrauftrag warten','parkCart')
  }
  if(!w.lineId&&(w.post===2||w.post===7)) {
    const stop=driverStep(s,w,m)
    if(!stop) return target(w.agent.x,w.agent.y,'Wartet auf freien Weg')
    return target(...stop,w.post===2?'Teilewagen':'Stapler','board')
  }
  if(w.lineId===0&&w.station===2&&(driverLoad(s,w)||w.pickup))
    return target(...cartTarget(s,w),driverLoad(s,w)?'Teile zum Packtisch':'Teile abholen')
  const briefing=s.briefings?.current
  if(briefing?.serial===w.serial&&!briefing.remote) return target(...officeExit(s),briefing.key==='union-letter'?'Gewerkschaft':'Direktion','report')
  if(s.meeting&&(serial===5||serial===6)) return taskGoal(meetingGoal(s,serial),serial===5?1:-1)

  // Finish deliveries before leaving the station for a break.
  if(m.covers?.get(w.serial)?.agent?.cargo&&!(w.breakEnd>t)) {
    // Let a substitute finish carrying the pallet before its owner resumes the next pickup.
    return target(...stationPoint(s,serial),'Wartet auf Übergabe')
  }
  if(serial===8&&!m.covers?.has(w.serial)&&(s.purchase||s.receipt)) return taskGoal(receivingGoal(s))
  if(serial===5&&s.restock&&!m.covers?.has(w.serial)) return taskGoal(warehouseGoal(s,w))
  if(serial===6&&carryingDispatch(s)&&!m.covers?.has(w.serial)) return taskGoal(dispatchGoal(s))
  if(w.lineId&&w.station===2&&driverLoad(s,w)&&s.lines.some(l=>l.id===w.lineId&&l.points.every(Boolean))) return lineGoal(s,w)

  // A smoke break starts on arrival. Abandon an unreachable meeting point after a reasonable walk.
  if(w.trait===2&&s.smoking!=='Verbot') {
    const cycle=smokeWindow(w,serial,t)
    if(cycle!=null) {
      w.smokeCycle=cycle
      w.breakEnd=t+16
      w.lit=false
    }
    if(!w.lit&&w.agent?.activity==='smoke'&&atStation(w.agent)) {
      w.lit=true
      w.breakEnd=t+(serial===8?5:2.1)
    }
  }
  if(w.breakEnd>t&&s.smoking!=='Verbot') {
    const inside=s.smoking==='Halle'
    return target(...smokeSpot(s,serial===8),inside?'Raucherpause':'Raucherpause im Hof','smoke',inside||serial===8?1:-1)
  }
  if(!w.lineId&&w.job==='Instandhaltung') {
    const p=maintenanceTask(s,w)
    const spot=p&&maintenancePoint(s,p)
    if(spot) return target(...spot,'Wartet die Presse','work',-1)
    const round=m.maintenance?.get(w.serial)
    if(round) return target(...round.spot,'Wartet die Maschine','preventive',-1)
  }
  if(!w.lineId&&w.job==='Forschung'&&s.research) return target(8,3,'Entwickelt '+techniques[s.research.id][0],'work')
  const duty=m.duties?.get(w.serial)
  if(duty?.crane) return target(...duty.spot,'Kranfahrer','crane')
  if(duty?.standby) return target(...duty.standby,reliefPosts[department(w)][0][2])
  if(duty?.bench) return target(...duty.spot,'Hilft beim Packen','assist')
  if(duty?.owner.department) return departmentGoal(s,duty.owner)
  if(duty?.owner.lineId) return lineGoal(s,duty.owner)
  const post=duty?.owner.post??serial
  if(post===8) return taskGoal(receivingGoal(s))
  if(w.lineId===0&&w.station===2) return target(...cartTarget(s,w),'Teile abholen')
  if(post===5) return taskGoal(warehouseGoal(s,w))
  if(post===6) return taskGoal(dispatchGoal(s))
  if(w.lineId) {
    const job=lineGoal(s,w)
    if(job) return job
  }
  if(post<2) {
    const p=activeStations(s)[post]
    const task=p.operation?p.name:'Bedient die Presse'
    return target(...(p.access||stations[post]),p.state==='Läuft'?task:p.state,'press',-1)
  }
  if(post===3||post===4) {
    if(post===4&&s.boxes<8&&!s.bringBoxes) return target(...cartonPoint(s),'Kisten holen','cartons')
    const cargo=post===4&&s.bringBoxes?'boxes':undefined
    return taskGoal([...(s.fittings[post-2].access||stations[post]),products[dispatchLot(s)?.product??s.product].name+' verpacken','pack',cargo])
  }
  if(w.department) return departmentGoal(s,w)
  if(w.agent&&s.talks&&w.chatUntil>t) {
    return target(w.agent.x,w.agent.y,'Plaudert mit '+w.chatWith,'talk',w.turn)
  }

  // A staffed relief table stays with the main lot. Its operator walks to an actual free side.
  const table=m.relief?.get(w.serial)
  if(table&&s.waiting) return target(...table.spot,'Hilft beim Packen','assist')

  // Reserve staff report to a relevant department until a vacancy or a new line needs them.
  const posts=reliefPosts[w.job]||reliefPosts.Fertigung
  const visit=Math.floor((t+serial*3)/17)
  const [x,y,task]=posts[(serial+visit)%posts.length]
  const [u,v]=reliefPosition(m,x,y,w.slot)
  if(w.job==='Verpackung'&&s.waiting>=4&&coversWorkshop(s,w)) return target(u,v,'Hilft beim Packen','assist')
  if(w.job==='Instandhaltung'&&s.presses.some(p=>p.health<40)) return target(u,v,'Lagergeräusch prüfen','work')
  if(w.pastime&&w.agent?.activity==='idle'&&safeWaitingSpot(w.agent.x,w.agent.y)) return target(w.agent.x,w.agent.y,task,'idle',w.agent.face)
  return target(u,v,task,'idle',u>x?-1:1)
}

// A handler takes one cart between posts, including the empty trip back to the main pickup.
function personalCart(w) {
  const a=w?.agent
  if(!a||w.post===7) return false
  if(w.operatorId!=null) return true

  // After a walkout the cart is still parked in the hall. Only a line change brings it back.
  if(a.partTo!=null) return shiftTrade(w)==='Transport'
  if(a.activity==='board') return w.post===2&&a.cargo==='trolley'
  return a.activity==='idle'&&w.station===2&&w.lineId!=null
}

// The main cart keeps its return point while its driver works on another line.
function cartPoint(s,height) {
  const driver=employee(s,2)
  const [x,y]=personalCart(driver)?staffPoint(s,driver):[s.cart.x+.5,s.cart.y+.5]
  return height===undefined?[x,y]:[x,y,height]
}

function setTask(s,w,m) {
  const target=staffGoal(s,w,m)
  const [x,y]=nearGoal(m,[target.x,target.y])
  const a=w.agent
  const owner=m.duties?.get(w.serial)?.owner
  if(owner) a.reliefFor=owner.serial
  else if(a.reliefFor!=null) delete a.reliefFor
  a.task=target.task
  a.targetX=x
  a.targetY=y
  a.activity=target.action
  if(target.partTo!=null) {
    a.partTo=target.partTo
    a.partSlot=target.partSlot
    a.partLine=target.partLine
  } else if(a.partTo!=null) {
    delete a.partTo
    delete a.partSlot
    delete a.partLine
  }
  const cargo=personalCart(w)?'trolley':target.cargo
  if(cargo) a.cargo=cargo
  else delete a.cargo
  a.lookAt=target.face
}

// Use the same walkable exits and distance fields as deliveries. Shift mates leave in small groups.
function shiftGate(m,w) {
  return nearGoal(m,[4+w.serial%3,13])
}
function leaveShift(s,w,m) {
  const agent=w.agent
  if(!agent||w.training||w.sick||evacuation(s)) return
  const [targetX,targetY]=shiftGate(m,w)
  if(flow(m,cell(targetX,targetY))[cell(agent.x,agent.y)]===65535) return
  const start=s.time+(atStation(agent)?1.4:0)+Math.floor(w.serial/3)%5*.26
  const {x,y,dx,dy,face,frac,distance}=agent
  w.leaving={start,x,y,dx,dy,frac,distance,face,targetX,targetY,wait:0,totalWait:0}
}
// A new footprint can enclose an old standing position. Keep the person's load and destination.
function clearFootprint(a,m) {
  const field=flow(m,cell(a.targetX,a.targetY))
  let best,score=Infinity
  for(const pos of m.spots) {
    const [x,y]=pos,i=cell(x,y)
    if(field[i]===65535||m.busy[i]||m.lift&&liftOverlap(m.lift,walkerBody(a,x,y),.08)) continue
    const distance=Math.abs(a.x-x)+Math.abs(a.y-y)
    if(distance<score) {
      best=pos
      score=distance
    }
  }
  if(!best) return
  ;[a.x,a.y]=best
  a.dx=a.dy=a.frac=a.wait=0
  delete a.previous
  delete a.detour
  m.busy[cell(...best)]++
}

function advanceDepartures(s,m,dt) {
  for(let i=m.departures.length-1;i>=0;i--) {
    const w=m.departures[i],a=w.leaving
    if(a.start>s.time) continue
    if(!m.costs[cell(a.x,a.y)]) clearFootprint(a,m)
    if(!m.costs[cell(a.x+a.dx,a.y+a.dy)]) a.frac=a.dx=a.dy=0
    if(!evacuation(s)&&!atStation(a)) {
      // A new wall or a road order may close the old exit while the group is on its way.
      if(a.wait>2) [a.targetX,a.targetY]=shiftGate(m,w)
      walk(s,{agent:a,serial:w.serial,trait:w.trait},m,dt)
      continue
    }
    delete w.leaving
    m.departures.splice(i,1)
  }
}

function walkerAt(s,[x,y]) {
  return {x,y,distance:0,dx:0,dy:0,frac:0,face:1,wait:0,totalWait:0,since:s.time,activity:'idle'}
}

// The main cart stores continuous coordinates. Keep the same step until its wheels reach the next tile.
function currentCartStep(c) {
  if(!c.next) return {x:Math.round(c.x),y:Math.round(c.y),dx:0,dy:0}
  const [u,v]=c.next,dx=Math.sign(u-c.x),dy=Math.sign(v-c.y)
  return {x:u-dx,y:v-dy,dx,dy}
}

function initAgent(s,w,m) {
  const exit=w.post===2||w.post===7?driverStep(s,w,m):null
  const spot=w.entryAt!=null?shiftGate(m,w):exit||stationPoint(s,w.post)||(s.workers.length>30?m.spots[w.slot%m.spots.length]:[w.serial%3+4,13])
  w.agent=walkerAt(s,spot)

  // Finish the current step when an empty trolley changes course, preserving its exact position.
  if(w.post===2&&!w.lineId&&s.cart.next&&m.partJobs?.has(w.serial)) {
    const {x,y,next:[u,v]}=s.cart
    Object.assign(w.agent,currentCartStep(s.cart),{frac:1-Math.hypot(u-x,v-y)})
    s.cart.x=u
    s.cart.y=v
    s.cart.next=null
  }
  setTask(s,w,m)
}

// Use the same footprint for route selection and the forklift's brake check.
function walkerBody(a,x=a.x,y=a.y) {
  const size=a.cargo==='trolley'?.51:.23
  return {x:x+.5,y:y+.5,w:size,d:size}
}

// A stopped forklift may leave no forward route. Back out sideways, even along the last detour.
function liftRetreat(a,m,blocking=false) {
  const p=m.lift
  const body=walkerBody(a)

  // Include the driver's braking distance while backing away from the pallet.
  if(!blocking&&!liftOverlap(p,body,1.3)) return
  const c=Math.cos(p.angle),v=Math.sin(p.angle)
  const offset=(body.y-p.y)*c-(body.x-p.x)*v
  let exit,back
  for(const [x,y] of cardinal) {
    const i=cell(a.x+x,a.y+y)
    if(!m.costs[i]) continue
    const next=walkerBody(a,a.x+x,a.y+y)
    if(liftOverlap(p,next,.08)) continue

    // A bend can leave just one step along the aisle outside both sweeps.
    if(Math.abs(offset+y*c-x*v)<=Math.abs(offset)+.5) {
      if(!m.busy[i]&&m.liftAhead&&liftOverlap(m.liftAhead,body,.08)&&
        !liftOverlap(m.liftAhead,next,.08)) back=[x,y]
      continue
    }
    if(!m.busy[i]) return {step:[x,y]}
    exit=i
  }
  return back?{step:back}:{exit}
}

const pedestrianWait=1.3,liftYieldWait=.6

// A straight, single-file section shares one direction until the last cart has cleared it.
function cartPassage(m,from,to) {
  const step=to-from,side=Math.abs(step)===1?64:1
  const inside=i=>m.costs[i]&&!m.costs[i-side]&&!m.costs[i+side]
  if(!inside(to)||inside(from)) return
  let exit=to+step
  while(inside(exit)) exit+=step
  if(!m.costs[exit]) return
  return {key:Math.min(to,exit-step),step,exit}
}

// Carry over ongoing steps and reserve newly started ones immediately, before the next cart moves.
function reserveCrossing(traffic,a) {
  traffic.crossing.add(cell(a.x,a.y))
  if(a.dx||a.dy) traffic.crossing.add(cell(a.x+a.dx,a.y+a.dy))
}

// A stationary operator shares a handover with the cart. A pedestrian crossing it must clear it first.
function cartCrossing(m,i) {
  return m.traffic.crossing.has(i)||m.busy[i]&&!m.traffic.station.has(i)
}

// Consider the exit and any opposing request before entering. Only a real step claims a lane.
function passageClear(m,from,to,dest,enter=false) {
  const lane=cartPassage(m,from,to)
  if(!lane) return true
  const {step,exit,key}=lane
  const t=m.traffic
  let turn=t.gates.get(key)
  if(!turn) t.gates.set(key,turn={step,n:0})
  let occupied=false
  for(let i=to;i!==exit&&i!==dest;i+=step) {
    if(t.taken.has(i)) occupied=true
  }
  // During a convoy leave a passing pocket beyond the exit for carts already in the lane.
  if(t.group&&(occupied||turn.n<3&&turn.last>t.time-.35)) {
    const end=turn.step===step?exit:from
    t.outlets.set(end,turn.step)
    t.outlets.set(end+turn.step,turn.step)
  }
  if(turn.step!==step) {
    if(occupied||turn.n<3&&turn.last>t.time-.35&&t.group) {
      turn.waiting=t.time
      return false
    }
  } else if(t.group&&turn.n>=3&&turn.waiting!=null&&turn.waiting>t.time-.5) return false
  if(t.taken.has(exit)||exit!==dest&&cartCrossing(m,exit)) {
    // At opposite mouths one vehicle holds its place, the other leaves the exit clear.
    if(t.taken.has(exit)&&turn.step===step&&!occupied) {
      // Reserve the exit from all other approaches, including turns immediately beyond a door.
      turn.exit=exit
      turn.last=t.time
      t.hold.add(from)
    }
    return false
  }
  if(occupied&&(!t.group||turn.step!==step)) return false
  if(enter) {
    if(turn.step!==step) Object.assign(turn,{step,n:0,waiting:null})
    turn.n++
    turn.last=t.time
    turn.exit=exit
  }
  return true
}

// Pedestrians may pass a parked cart after waiting, but never cross a step in progress.
function reserveCartStep(t,from,to) {
  t.taken.set(from,from!==to)
  t.taken.set(to,from!==to)
}

// Reuse the walkable floor and distance fields. Only swarm routing adds the predicted
// clearance time of upcoming steps to the cost of an alternative doorway.
function cartTraffic(s,m,plan) {
  const t=m.traffic??={gates:new Map(),taken:new Map(),yield:new Map(),hold:new Set(),outlets:new Map()}
  t.time=s.time
  t.group=cartStage(s).count>=6
  t.hold.clear()
  t.outlets.clear()
  if(t.group) for(const [key,turn] of t.gates) {
    if(turn.last<t.time-1.6) {t.gates.delete(key);continue}
    if(turn.last==null) continue
    t.outlets.set(turn.exit,turn.step)
    t.outlets.set(turn.exit+turn.step,turn.step)
  }
  t.taken.clear()

  // A staffed workstation is a handover point, not a pedestrian crossing the exit.
  t.crossing=new Set()
  t.station=new Set()
  for(const w of m.roster||[]) {
    const a=w.agent
    if(!a) continue
    if(atStation(a)) t.station.add(cell(a.x,a.y))
    else reserveCrossing(t,a)
  }
  const predict=plan&&cartStage(s).count>=12
  if(plan) {
    t.idle=null
    t.plans=[]
    t.forecasts=new Map()
  }
  function occupy(i,j,dest) {
    reserveCartStep(t,i,j)
    if(predict&&m.costs[j]&&j!==dest) t.plans.push({j,dest})
  }
  for(const w of m.handlers) if(personalCart(w)) {
    const a=w.agent
    occupy(cell(a.x,a.y),cell(a.x+a.dx,a.y+a.dy),cell(a.targetX,a.targetY))
  }
  const c=s.cart
  if(!employee(s,2)?.agent) {
    const {x,y,dx,dy}=currentCartStep(c)
    const i=cell(x,y),j=cell(x+dx,y+dy)
    occupy(i,j,cell(...cartTarget(s)))
    if(plan&&!c.next&&!c.load&&!cartBatch(s)) t.idle=i
    m.busy[i]++
    if(i!==j) m.busy[j]++
  }
}

// Share a forecast across carts heading to the same stop. Never detour around your own route.
function cartFlow(m,dest,traffic) {
  if(traffic?.idle==null&&!(traffic?.plans?.length>1)) return flow(m,dest)
  if(traffic.forecasts.has(dest)) return traffic.forecasts.get(dest)
  const costs=m.costs.slice()
  // A vehicle waiting for goods occupies its tile until the next pickup.
  if(traffic.idle!=null&&traffic.idle!==dest) costs[traffic.idle]=200
  for(const plan of traffic.plans) {
    if(plan.dest===dest) continue
    const field=flow(m,plan.dest)
    let j=plan.j
    for(let n=0;n<6&&j!==plan.dest;n++) {
      costs[j]=Math.min(200,costs[j]+12-n)
      let best=j
      for(const d of [64,-64,1,-1]) if(field[j+d]<field[best]) best=j+d
      if(best===j) break
      j=best
    }
  }
  return flow({costs,flows:traffic.forecasts,parked:m.parked},dest)
}

function nextTile(a,m,handler=false,reserve=false) {
  const dest=cell(a.targetX,a.targetY)
  const traffic=reserve&&a.cargo==='trolley'&&m.traffic
  const field=cartFlow(m,dest,traffic)

  // Give a working cart priority over an idle one in a head-on encounter.
  const yieldFirst=traffic&&a.activity==='idle'&&a.wait>=.15&&a.wait<.35&&m.handlers.some(({agent:b})=>b&&b.activity!=='idle'&&
    Math.abs(b.x-a.x)+Math.abs(b.y-a.y)===1&&field[cell(b.x,b.y)]<field[cell(a.x,a.y)])
  const from=cell(a.x,a.y)
  let score=65535,best,detour
  for(const [x,y] of cardinal) {
    const i=cell(a.x+x,a.y+y)
    if (!m.costs[i]||field[i]===65535) continue
    if(reserve&&!traffic&&m.traffic?.taken.get(i)) continue
    if(m.parked&&crossesParkedLift(m.parked,from,i)) continue
    if(a.cargo==='trolley'&&m.chatting&&a.x+x===wallX&&a.y+y===5) continue

    // Let a pedestrian clear the lane, but don't step into a turning forklift.
    if(m.lift&&Math.abs(a.x-m.lift.x)<4&&Math.abs(a.y-m.lift.y)<4) {
      const occupied=(u,v)=>liftOverlap(m.lift,walkerBody(a,u,v),.08)
      if(occupied(a.x+x,a.y+y)&&!occupied(a.x,a.y)) continue
    }

    // A queued robot may have to retreat twice to clear an oncoming cart's exit.
    const side=field[i]>=field[from]
    if(side) {
      if(a.wait<(yieldFirst?.15:.35)||(traffic?cartCrossing(m,i):m.busy[i])) continue
      if((!traffic||a.wait<.6)&&(a.detour||i===a.previous)) continue
    }
    if(m.busy[i]&&a.wait<(handler||traffic ? .15 : pedestrianWait)) continue
    if(traffic&&traffic.outlets.has(i)&&traffic.outlets.get(i)!==i-from&&i!==dest) continue
    if(traffic) {
      // Only the cart backing out must wait. The oncoming cart needs that very tile.
      const back=traffic.yield.get(i)
      if(traffic.taken.has(i)||back?.from===from&&back.until>traffic.time||!passageClear(m,from,i,dest)) continue
    }
    const weight=field[i]+m.costs[i]+m.busy[i]*16+(i===a.previous?22:0)
    if (weight<score) {
      best=[x,y]
      detour=side
      score=weight
    }
  }
  if(traffic&&traffic.hold.has(from)) return
  if(best&&traffic) {
    const to=cell(a.x+best[0],a.y+best[1])
    passageClear(m,from,to,dest,true)
    if(detour) traffic.yield.set(from,{from:to,until:traffic.time+.5})
    reserveCartStep(traffic,from,to)
  }
  if(best) a.detour=detour?2:Math.max(0,(a.detour||0)-1)
  return best
}

function walkingPace(w) {
  return (w.trait===4?2.45:1.75)+(w.serial%5)*.064
}
function cartWalkingPace(s,w) {
  return walkingPace(w.operatorId==null?w:workerBySerial(s,w.operatorId)||w)*cartTravelBoost(s)
}
function walk(s,w,m,dt) {
  const a=w.agent
  if (!a.dx&&!a.dy) {
    const traffic=m.traffic
    m=walkingMap(s,w,m)
    if(traffic) m.traffic=traffic
    let next
    if(a.x===a.targetX&&a.y===a.targetY) {
      // An idle worker may be standing on a new detour or an old save's waiting spot.
      if(m.lift&&s.lift.blocked&&m.liftBlocker!=null&&a.activity==='idle'&&!driverLoad(s,w)) {
        const yielding=m.liftExit===cell(a.x,a.y)
        if(m.liftBlocker===w.serial||yielding) next=liftRetreat(a,m,true).step
        if(next&&yielding) s.lift.clearing=true
      }
      if(!next) {
        if(a.cargo!=='trolley') a.face=a.lookAt
        a.wait=0
        return
      }
      m.liftBlocker=null
      a.targetX=a.x+next[0]
      a.targetY=a.y+next[1]
    } else {
      next=nextTile(a,m,a.partTo!=null&&personalCart(w),true)
      if(!next&&m.lift&&s.lift.blocked&&a.wait>=liftYieldWait) next=liftRetreat(a,m)?.step
    }
    if (!next) {
      a.wait+=dt
      a.totalWait+=dt
      return
    }
    a.wait=0
    a.dx=next[0]
    a.dy=next[1]
    a.face=Math.sign(a.dx-a.dy)
    if(a.cargo==='trolley') a.cartBack=a.dx+a.dy<0
    if(traffic) reserveCrossing(traffic,a)
    m.busy[cell(a.x+a.dx,a.y+a.dy)]++
  }
  const pace=a.cargo==='trolley'?cartWalkingPace(s,w):walkingPace(w)
  const distance=Math.min(1-a.frac,motionSeconds(dt)*pace*(m.costs[cell(a.x,a.y)]===5?1.32:1))
  if(distance>0&&(a.cargo||w.station===2)) flowWalk(s,w,dt)
  a.frac+=distance
  a.distance+=distance
  if(a.frac>=1) {
    a.previous=cell(a.x,a.y)
    a.x+=a.dx
    a.y+=a.dy
    a.dx=a.dy=a.frac=0
  }
}

function atStation(a) {
  return a&&!a.dx&&!a.dy&&a.x===a.targetX&&a.y===a.targetY
}

// The route is saved with each walker. Rebuild only the lookup for an inspection while paused.
function prepareRelief(s,m,staff) {
  assignReliefTables(s,m,staff)
  m.spares=staff.filter(w=>w.post<0&&withoutStation(s,w))
  m.coverWait=m.absent.length?m.spares.filter(w=>w.agent?.reliefFor!=null||!availableForRelief(s,w)):null
  planRelief(s,m,staff)
}

// Reserve a nearby waiting place off the route to the yard, clear of doors and workstations.
function breakStandby(s,m,spot,reserved,w) {
  const post=cell(...spot),toPost=flow(m,post)
  const toBreak=flow(m,cell(...smokeSpot(s)))
  const a=w.agent
  const here=cell(a.x,a.y),next=cell(a.x+a.dx,a.y+a.dy)

  // A free 2×2 area leaves room to pass. Never wait in a one-tile corridor.
  function room(x,y) {
    for(const dx of [-1,1]) for(const dy of [-1,1]) {
      if(m.costs[cell(x+dx,y)]&&m.costs[cell(x,y+dy)]&&m.costs[cell(x+dx,y+dy)]) return true
    }
    return false
  }

  // Stay within the walking cost of six ordinary steps.
  let best,distance=Infinity
  for(const point of m.spots) {
    const [x,y]=point,i=cell(x,y)
    if(toPost[i]>60||toPost[i]>=distance||reserved.has(i)||!safeWaitingSpot(x,y)) continue
    if(Math.abs(x-wallX)===1&&s.doors.has(y)||m.busy[i]&&i!==here&&i!==next) continue
    if(!room(x,y)) continue

    // Reverse the distance field's entry costs to exclude the owner's shortest route to the break.
    const fromPost=toPost[i]+m.costs[i]-m.costs[post]
    if(fromPost+toBreak[i]<=toBreak[post]) continue
    best=point
    distance=toPost[i]
  }
  return best
}

// Hand the post back at the last step. A detour past the entrance is not a handover.
function keepRelief(m,owner,w,[x,y],activity) {
  const back=owner.agent,a=w.agent
  if(a.activity!==activity||a.targetX!==x||a.targetY!==y) return false
  if(back&&Math.abs(back.x-x)+Math.abs(back.y-y)<=1&&
    (!back.dx&&!back.dy||back.x+back.dx===x&&back.y+back.dy===y)) return false
  if(atStation(a)) return true
  if(a.reliefFor!==owner.serial||!back) return false

  // Keep the walk already in progress if it is shorter, including the unfinished step.
  const path=flow(m,cell(x,y))
  const remaining=p=>path[cell(p.x,p.y)]*(1-p.frac)+path[cell(p.x+p.dx,p.y+p.dy)]*p.frac
  return remaining(a)<remaining(back)
}

// Short absences leave the normal assignment intact. Keep the two directions of the lookup together.
function planRelief(s,m,staff=m.roster) {
  const duties=m.duties??=new Map(),covers=m.covers??=new Map()
  duties.clear()
  covers.clear()
  if(!m.spares.length||evacuation(s)) return
  const pool=m.spares.filter(w=>w.agent&&w.entryAt==null&&w.lineId==null&&!m.partJobs?.has(w.serial)&&
    availableForRelief(s,w))
  if(!pool.length) return

  // Keep the walk with the same person. Never send a floater through a sealed wall.
  function choose(job,point,line,owner) {
    if(!point) return
    const [x,y]=point
    if(!m.costs[cell(x,y)]) return
    const product=line?.product??(job==='Verpackung'||!owner?dispatchLot(s)?.product:null)??s.product
    let best,distance=65535
    for(const w of pool) {
      if(department(w)!==job||duties.has(w.serial)||!coversLine(w,line?.id||0,product)) continue
      const a=w.agent,d=flow(m,cell(x,y))[cell(a.x,a.y)]
      if(d===65535) continue
      if(a.reliefFor!=null&&a.reliefFor!==owner?.serial) continue
      if(a.reliefFor!=null||a.targetX===x&&a.targetY===y) return w
      if(d<distance) {best=w;distance=d}
    }
    return best
  }

  const upcoming=[]
  for(const owner of staff) {
    const post=owner.post
    const meeting=s.meeting&&(post===5||post===6)
    const carrying=post===5?s.restock:post===6?carryingDispatch(s):post===8?s.receipt:post===4&&s.bringBoxes
    const carrier=carrying&&pool.find(w=>department(w)===department(owner)&&w.agent.cargo&&
      !duties.has(w.serial)&&coversWorkshop(s,w))
    const smoking=owner.agent?.activity==='smoke'&&owner.breakEnd>s.time&&s.smoking!=='Verbot'

    // Allow four days to walk into position. A real absence always has priority over standby.
    const fixed=!owner.lineId&&(post===0||post===1||post===3||post===4)
    const activity=post<2?'press':'pack'
    if(fixed&&owner.trait===2&&s.smoking!=='Verbot'&&atWork(owner,activity)&&
      smokeWindow(owner,post,s.time,4)!=null&&!m.absent.some(a=>a.absentPost===post)) upcoming.push(owner)
    const returning=fixed&&(!owner.agent||owner.agent.activity==='smoke'||owner.agent.activity===activity&&!atStation(owner.agent))
    if(!carrier&&!meeting&&!smoking&&!returning) continue
    const line=owner.lineId&&s.lines.find(l=>l.id===owner.lineId)
    if(line&&(!sideStationsReady(s,line)||owner.station===2)||post===2||post===7) continue
    const spot=line?line.points[owner.station]:owner.department?.spot||stationPoint(s,post)
    if(!spot||m.absent.some(a=>a.absentPost===post&&post>=0||line&&a.absentLine===line.id&&department(a)===department(owner)||
      owner.department&&a.lastStation===-owner.department.receiver)) continue
    const w=carrier||choose(department(owner),spot,line,owner)
    if(!w) continue
    if(!carrier&&!meeting&&!smoking&&!keepRelief(m,owner,w,spot,activity)) continue
    covers.set(owner.serial,w)
    duties.set(w.serial,{owner,spot})
  }

  // Only a second shipping worker can run the crane. Pallet collection and relief come first.
  const portal=s.objects.find(o=>rollerCrane(o)&&!(o.buildUntil>s.time))
  if(portal||s.lift.dock&&deviceActive(s,'crane')) {
    const x=portal?.x??shippingDock(s)
    const reserved=new Set([cell(...shipmentFeed)])
    reserveDispatch(s,m,reserved)
    const columns=[x,x+1,x-1,x+2]
    if(portal) columns.push(x+portal.w)
    const spots=[8,7].flatMap(y=>columns.map(i=>[i,y]))
    for(const spot of spots) {
      const body=walkerBody({},...spot)
      if(reserved.has(cell(...spot))||pickupSweep.some(p=>liftOverlap(p,body,.08))) continue
      const w=choose('Versand',spot)
      if(!w) continue
      duties.set(w.serial,{crane:x,spot})
      break
    }
  }

  // Reserve distinct, accessible places for standby and for packing helpers.
  const help=s.job&&s.waiting&&!s.incident&&canPack(s)&&pool.some(w=>department(w)==='Fertigung'&&!duties.has(w.serial))
  let left=help?2-reservePackers(s).length:0
  if(!upcoming.length&&left<=0) return
  const reserved=new Set(stationPoints(s).map(point=>cell(...point)))
  reserved.add(cell(...deliveryPoint(s)))
  for(const l of s.lines) for(const point of l.points||[]) if(point) reserved.add(cell(...point))
  for(const w of staff) if(w.department) reserved.add(cell(...w.department.spot))

  // Standby is an idle destination. The regular operator still owns the station.
  if(upcoming.length) {
    for(const point of [...cartStops(s),feederPoint(s),cartonPoint(s)]) reserved.add(cell(...point))
    for(const table of m.relief?.values()||[]) reserved.add(cell(...table.spot))
    for(const owner of upcoming) {
      const spot=stationPoint(s,owner.post)
      const w=choose(department(owner),spot,null,owner)
      if(!w) continue
      const standby=breakStandby(s,m,spot,reserved,w)
      if(!standby) continue
      reserved.add(cell(...standby))
      duties.set(w.serial,{standby})
    }
  }

  // Only free machinists fill unused helper places, at a real table with a qualified packer.
  if(left<=0) return
  for(const post of [3,4]) {
    const bench=s.fittings[post-2]
    if(bench.buildUntil>s.time||!atWork(employee(s,post),'pack')) continue

    // Face the aisle so the helper can be selected independently of the bench and its gauges.
    const spots=workSpots(m,bench,reserved).sort(([x,y],[u,v])=>u+v-x-y)
    for(const spot of spots) {
      if(!safeWaitingSpot(...spot)) continue
      const w=choose('Fertigung',spot)
      if(!w||s.waiting<4&&w.agent.activity!=='assist') continue
      reserved.add(cell(...spot))
      duties.set(w.serial,{bench,spot})
      if(!--left) return
      break
    }
  }
}

// The first cart keeps its established save fields. Further vehicles share the handler's
// permissions but have their own route and cargo key, outside the employee number space.
function cartOperator(w) { return w.operatorId??w.serial }
function robotKey(owner,index) { return -(owner*16+index) }
function assignVehicles(s,m) {
  m.handlers=m.roster.filter(w=>shiftTrade(w)==='Transport')
  m.carriers=m.roster
  const {count}=cartStage(s)
  if(count===1||s.design) return
  const old=new Map((s.cart.robots||[]).map(r=>[r.serial,r]))
  const robots=[]

  // Legacy saves may repeat a number. The same first employee owns the route and its fleet.
  for(const w of m.handlers) {
    if(workerBySerial(s,w.serial)!==w) continue
    for(let i=1;i<count;i++) {
      const serial=robotKey(w.serial,i)
      const r=old.get(serial)||{serial,operatorId:w.serial,post:-1,job:'Transport'}
      old.delete(serial)
      r.assignment=w.assignment
      r.visitRule=w.visitRule
      r.slot=robots.length
      if(r.lineId&&!s.lines.some(l=>l.id===r.lineId)) {
        delete r.station
        delete r.lineId
      }
      robots.push(r)
    }
  }

  // Removing supervision parks the actual load for the next eligible cart.
  for(const r of old.values()) {
    parkPartTrip(s,r)
    const l=r.lineId?s.lines.find(l=>l.id===r.lineId):s.cart
    if(l?.loads?.[r.serial]) parkCart(l,r.serial,[r.agent.x,r.agent.y],r)
  }
  s.cart.robots=robots
  m.handlers.push(...robots)
  m.carriers=m.roster.concat(robots)
}

// Large works run rotating crews. The roster includes off-duty employees, the hall only the active shift.
function roster(s,m) {
  const size=Math.max(1,Math.floor(m.spots.length*.54))
  const shifts=Math.max(1,Math.ceil((s.workers.length-9)/size))
  const active=Math.floor(s.time/90)%shifts
  if(m.shift===active&&m.size===s.workers.length&&!m.coverWait?.some(w=>freeForCover(s,w))) return
  m.shift=active
  m.size=s.workers.length
  m.roster=[]
  m.departures=[]

  // The original workplace survives a sick note, an injury or a course, including a reload.
  const absent=m.absent=[]
  for(const w of s.workers) if(w.sick||w.training) {
    w.absentPost??=s.posts.indexOf(w.serial)
    if(w.absentPost<0) {
      const o=s.objects.find(o=>o.operator===w.serial)
      if(o) w.lastStation=cell(o.x,o.y)
      const l=s.lines.find(l=>l.crew?.includes(w.serial))
      if(l) w.absentLine=l.id
    }
    absent.push(w)
  }

  // The walk map can be new while an extra table already has its own packer.
  if(absent.length&&s.objects.some(reliefTable)) assignReliefTables(s,m,s.workers)
  const previous=s.posts
  assignPosts(s,shifts,active)
  let index=0
  for(const w of s.workers) {
    const prior=w.onDuty
    w.onDuty=!w.plantId&&!w.sick&&!w.training&&(w.post>=0||w.serial%shifts===active)
    if(!w.onDuty) {
      const route=w.lineId?s.lines.find(l=>l.id===w.lineId):s.cart
      if(!s.design&&w.agent&&route?.loads?.[w.serial]) parkCart(route,w.serial,[w.agent.x,w.agent.y],w)
      if(!s.design) parkPartTrip(s,w)
      if(prior&&shifts>1) leaveShift(s,w,m)
      if(w.leaving) m.departures.push(w)
      delete w.entryAt
      delete w.agent
      delete w.lineId
      delete w.idleSince
      delete w.pastime
      continue
    }
    delete w.leaving

    // A handler switching off the original trolley starts where it stopped, not at the shift gate.
    if(!s.design&&prior&&!w.agent&&previous[2]===w.serial&&w.post<0&&shiftTrade(w)==='Transport')
      w.agent=walkerAt(s,cartStep(s,m))

    // A replacement hired after the post fell vacant must also walk in from the gate.
    if(!w.agent&&w.post>=0&&previous[w.post]!==w.serial&&
      (previous[w.post]!=null&&w.absentPost===w.post||absent.some(a=>a.absentPost===w.post))) w.entryAt=s.time
    if(prior===false&&w.post<0&&shifts>1) w.entryAt=s.time+index*.034
    w.slot=index++
    m.roster.push(w)
  }
  assignLines(s,m)
  assignDepartments(s,m)
  assignVehicles(s,m)
  if(s.lines.length||s.cart.transit) coverLines(s,m)

  // The design reuses the live order, loaded carts and observations. It may only calculate coverage.
  if(!s.design) updateTransportTeams(s)
  for(const w of m.roster) if(w.absentPost!=null) {
    delete w.absentPost
    delete w.absentLine
    delete w.lastStation
  }
  prepareRelief(s,m,m.roster)
  s.shiftSize=m.roster.length

  // A missing receiver, storekeeper or dispatcher can halt the line like an absent driver.
  const missing=[8,5,0,1,2,6,7].filter(i=>s.posts[i]===null)
  if(s.posts[3]===null&&s.posts[4]===null) missing.push(3)
  const vacancies=[...new Set(missing.map(i=>duties[i]))].join(', ')
  if(vacancies&&vacancies!==s.vacancies) announce(s,'Posten unbesetzt · '+vacancies+'. Bitte im Personalbüro nachbesetzen.','info',null)
  s.vacancies=vacancies
}

const shiftHistoryDays=30

// Keep one compact row per observed game day: day, work, walking, waiting.
function sampleShift(s,workers) {
  const day=Math.floor(s.time)
  for(const w of workers) {
    if(!shiftTrade(w)) continue
    const history=w.activityDays??=[]
    let counts=history.at(-1)
    if(counts?.[0]!==day) {
      while(history.length&&history[0][0]<day-shiftHistoryDays) history.shift()
      counts=[day,0,0,0]
      history.push(counts)
    }
    const a=w.agent
    const walking=a?!atStation(a):w.post===2&&s.cart.next&&!s.cart.stopped

    // A substitute earns the work sample at the covered station, never on the way there.
    const duty=maps.get(s)?.duties?.get(w.serial)
    const person=duty?.owner||w
    const {post,lineId,station}=person
    const working=duty?.bench?atWork(w,'assist')&&s.waiting:
      person.department?s.objects.some(o=>o.operator===person.serial&&departmentStatus(s,o,w)==='Läuft'):
      lineId?s.lines.some(l=>l.id===lineId&&(station===0?l.state==='Läuft':
      station===1?l.packed:driverLoad(s,w))):lineId===0?driverLoad(s,w):post===2?s.cart.load||s.cart.next:
      post===3||post===4?s.waiting:post>=0?activeStations(s)[post]?.state==='Läuft':
      a?.task==='Wartet die Presse'||a?.activity==='preventive'
    counts[walking?2:working&&a?.activity!=='smoke'?1:3]++
  }
}

// Exclude today so a break or journey cannot change the long-term display during a shift.
function shiftHistory(s,w) {
  const today=Math.floor(s.time)
  const totals={days:0,work:0,walk:0,wait:0}
  for(const [day,work,walk,wait] of w.activityDays||[]) {
    if(day<today-shiftHistoryDays||day>=today) continue
    totals.days++
    totals.work+=work
    totals.walk+=walk
    totals.wait+=wait
  }
  return totals
}

function advanceStaff(s,dt) {
  // Apply completed trips before rebuilding the roster, so the former post cannot work another turn.
  const plan=s.time>=(s.nextPlan||0)||s.revision!==s.planned
  if(plan) completeTransfers(s)
  const m=mapOf(s)
  const hadCover=m.duties?.size
  roster(s,m)
  handovers(s)
  const workers=m.carriers

  // After a shared retreat the returning crew must still walk around the cab during unloading.
  m.lift=liftInTrip(s)||s.lift.blocked||s.lift.clearing?liftPosition(s):null
  if(plan) {
    s.nextPlan=s.time+.26
    s.planned=s.revision
    const lineWork=(s.lines.length||m.handlers.some(w=>w.post<0))&&!evacuation(s)
    if(lineWork) planLineVisits(s,m)
    planParts(s,m)
    planBreak(s,m)
    encounters(s,m.roster)
    benchTalk(s,m)
    planRelief(s,m)
    planMaintenance(s,m)
    if(lineWork||m.partJobs.size||m.spares.length||m.absent.length) sampleShift(s,m.roster)
  }
  m.chatting=s.chatting
  m.busy.fill(0)
  for(const w of workers) {
    // Spare carts leave and return through the stockroom. Never park in a working aisle.
    if(w.operatorId!=null) {
      if(w.agent?.activity==='parkCart'&&atStation(w.agent)) delete w.agent
      if(!w.agent) {
        if(w.lineId==null&&!m.partJobs?.has(w.serial)) continue
        const spot=nearGoal(m,stockPoint(s))
        if(m.busy[cell(...spot)]) continue
        w.agent=walkerAt(s,spot)
        setTask(s,w,m)
      }
    }
    if (!evacuation(s)&&!w.lineId&&(w.post===2||w.post===7)&&!m.partJobs?.has(w.serial)&&!(w.agent?.partTo!=null&&!plan)) {
      // A settled strike releases the person first. The vehicle moves once its driver is back.
      const returning=w.entryAt!=null||!!w.agent
      if(!returning||atWork(w,'board')) {
        delete w.agent
        continue
      }
    }
    if(w.entryAt>s.time&&!evacuation(s)) continue
    if(!w.agent) initAgent(s,w,m)
    delete w.entryAt
    if(plan) setTask(s,w,m)
    const a=w.agent
    if(!m.costs[cell(a.x+a.dx,a.y+a.dy)]) a.dx=a.dy=a.frac=0
    m.busy[cell(a.x,a.y)]++
    if (a.dx||a.dy) m.busy[cell(a.x+a.dx,a.y+a.dy)]++
  }
  if(s.cart.robots?.length) {
    cartTraffic(s,m,plan)
    const active=m.activeCarts=new Map()
    for(const w of m.handlers) {
      const a=w.agent
      if(!(driverLoad(s,w)||partTrip(s,w)||(a?personalCart(w)&&!atStation(a):w.post===2&&s.cart.next))) continue
      const id=cartOperator(w)
      if(!active.has(id)) active.set(id,[])
      active.get(id).push(w)
    }
  }
  let friends=0
  for(const w of workers) {
    if (!w.agent) continue

    // Resolve only after all regular positions have been reserved, including on the first frame after reload.
    if(!m.costs[cell(w.agent.x,w.agent.y)]) clearFootprint(w.agent,m)
    const distance=w.agent.distance
    walk(s,w,m,dt)
    if(shiftTrade(w)==='Transport') measureHaul(s,w,dt,w.agent.distance>distance)
    if ((w.post===5||w.post===6)&&atWork(w,'talk')&&w.agent.y===5) friends++
  }
  if(m.departures.length) advanceDepartures(s,m,dt)
  const c=s.cart
  s.chatting=friends===2&&s.meeting?.spots[0][0]===wallX&&s.talks&&!(c.x===wallX&&c.y===5)&&!(c.next?.[0]===wallX&&c.next[1]===5)

  // The cached press and packing rates must not survive the end of a substitute's job.
  if(plan&&(hadCover||m.duties.size||m.absent.some(w=>w.absentPost>=0&&s.posts[w.absentPost]!=null))) updateSpeed(s)
  if(plan) updateDowntime(s,m)
}

// Follow the same distance field for the route visible in the personnel file.
function plannedWalk(s,w) {
  const a=w?.agent
  if(!a) return []
  const m=walkingMap(s,w)
  const path=[]
  const probe={...a,wait:2}
  while(!atStation(probe)&&path.length<m.spots.length) {
    const next=nextTile(probe,m,a.partTo!=null&&personalCart(w))
    if(!next) break
    probe.x+=next[0]
    probe.y+=next[1]
    probe.dx=probe.dy=0
    path.push([probe.x,probe.y])
  }
  return path
}

// Small groups share a dispatch area. The wait for a free work post is visible in the personnel file.
const reliefPosts={
  'Fertigung':[[3,3,'Auf freie Maschine warten'],[3,7,'Werkzeugausgabe'],[1,9,'Rohlinge kontrollieren']],
  'Verpackung':[[8,5,'Verpackung in Bereitschaft'],[10,5,'Etiketten prüfen']],
  'Transport':[[6,10,'Auf Fahrauftrag warten'],[9,8,'Leerpaletten prüfen']],
  'Instandhaltung':[[3,3,'Werkzeug prüfen'],[3,7,'Wartungsbuch abgleichen']],
  'Forschung':[[7,3,'Versuchsreihe planen'],[9,3,'Messwerte abgeben']],
  'Lager':[[-1,9,'Zulauf kontrollieren'],[1,9,'Bestand zählen']],
  'Anlieferung':[[-2,10,'Auf Lkw warten'],[-3,7,'Lieferschein prüfen']],
  'Versand':[[9,8,'Frachtzettel schreiben'],[5,12,'Ausfahrt prüfen']]
}

// Keep standby staff out of both the straight aisle and the turning sweep at the pallet.
function safeWaitingSpot(x,y,cartMap) {
  if(inLiftLane([x,y])) return false

  // A parked cart must leave a path around it, including at the mouth of a narrow aisle.
  if(cartMap?.traffic) {
    const {costs}=cartMap,i=cell(x,y)
    if(cartMap.traffic.drops?.has(i)) return false
    const open=[1,64,-1,-64].filter(d=>costs[i+d])
    if(open.length>1) {
      const connected=new Set([open[0]])
      for(const d of connected) for(const e of open) if(Math.abs(d)!==Math.abs(e)&&costs[i+d+e]) connected.add(e)
      if(connected.size!==open.length) return false
    }
  }
  if(x<9||y<8||y>12) return true
  const body=walkerBody({cargo:cartMap?'trolley':null},x,y)
  return !pickupSweep.some(p=>liftOverlap(p,body,.08))&&!liftOverlap({x:forkStop,y:handoverLane,angle:0,loaded:true},body,.08)
}
function cartStandby(s,stop,index) {
  const m=mapOf(s)

  // A free approach to a packing table belongs to arriving loads on every line.
  if(m.traffic&&!m.traffic.drops) {
    const drops=m.traffic.drops=new Set([cell(...deliveryPoint(s))])
    for(const l of s.lines) if(l.points?.[3]) drops.add(cell(...l.points[3]))
  }
  return safeWaitingSpot(...stop,m)?stop:reliefPosition(m,...stop,index,true)
}
function reliefPosition(m,x,y,index,cart=false) {
  const key=cart?-cell(x,y):cell(x,y)
  m.areas??=new Map()
  if(!m.areas.has(key)) {
    const dist=([a,b])=>Math.abs(a-x)+Math.abs(b-y)
    const safe=([a,b])=>safeWaitingSpot(a,b,cart&&m)
    const near=m.spots.filter(([a,b])=>a!==5&&b!==10&&a>=-5&&b>=1&&dist([a,b])<=6&&safe([a,b]))
    if(!near.length) for(const p of m.spots) if(safe(p)) near.push(p)
    m.areas.set(key,near.sort((a,b)=>dist(a)-dist(b)))
  }
  const places=m.areas.get(key)
  return places[index%Math.min(places.length,16)]||[x,y]
}
