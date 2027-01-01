'use strict'

// Keep arrivals and departures beyond the district, independent of the player's zoom and pan.
const streetLimit=192
const streetLanes=[
  {fixed:17.25,vertical:false,dir:1,start:.28,speed:2.35,spacing:33},
  {fixed:16.75,vertical:true,dir:1,start:-2.72,speed:2.35,spacing:33},
  {fixed:18.19,vertical:false,dir:1,start:-7,speed:1.72,spacing:48},
  {fixed:14.84,vertical:false,dir:-1,start:-9,speed:1.72,spacing:48},
  {fixed:15.84,vertical:true,dir:1,start:6,speed:1.72,spacing:48},
  {fixed:19.19,vertical:true,dir:-1,start:-27,speed:1.72,spacing:48}
]
const scooterDebut=releaseMonth(2019,6)
const turnDistance=3.65,turnClearance=.04,roadClearance=.06
const roadEscapeDelay=120
const crossroads={x:17.5,y:16.5,w:2.68,d:2.68}

const roadEscapeOwners=new WeakMap()
function roadWaitActors(s) {
  const {traffic,trips,meeting}=s.network
  const gates=['receipt','shipment','fire','rescue'].map(key=>traffic[key])
  const pickup=Array.isArray(s.freight)?sidePickup(s):null
  return [...traffic.cars,...trips,meeting,s.visit,s.purchase,pickup,...gates].filter(Boolean)
}

function roadEscapeOwner(s) {
  const traffic=s.network.traffic
  if(!roadEscapeOwners.has(traffic)) roadEscapeOwners.set(traffic,roadWaitActors(s).find(actor=>actor.roadEscape))
  return roadEscapeOwners.get(traffic)
}

function clearRoadWait(s,actor) {
  if(!actor) return
  if(actor.roadEscape) {
    roadEscapeOwners.set(s.network.traffic,undefined)
    delete actor.roadEscape
  }
  if(actor.roadRecovery) delete actor.roadRecovery
  if(actor.roadWait!==undefined) delete actor.roadWait
}

// Take at most one moving vehicle aside. Its route and cargo still advance to the normal endpoint.
function waitOnRoad(s,actor,dt,ready=true) {
  actor.roadWait=Math.min(roadEscapeDelay,(actor.roadWait||0)+dt)
  if(!ready||actor.roadWait<roadEscapeDelay-1e-8) return false
  const owner=roadEscapeOwner(s)
  if(owner) return owner===actor
  actor.roadEscape=true
  actor.roadRecovery=true
  roadEscapeOwners.set(s.network.traffic,actor)
  return true
}

// A vehicle waiting to rejoin stays out of the street, but can no longer hold up another recovery.
function waitToRejoinRoad(s,actor) {
  if(actor.roadEscape) {
    delete actor.roadEscape
    roadEscapeOwners.set(s.network.traffic,undefined)
  }
}

function roadWaitTouching(actor,body,others,gap=0) {
  const touching=other=>other.forklift?liftOverlap(other.forklift,body,gap):roadOverlap(body,other,gap)
  return others.some(other=>other!==body&&other.trip!==actor&&!other.turn&&touching(other))
}

function roadWaitCleared(s,actor,body,others) {
  if(actor.roadRecovery) return
  if(!actor.roadEscape||!roadWaitTouching(actor,body,others,roadClearance)) clearRoadWait(s,actor)
}

// A blockage is distinct from following another driver or waiting on a planned stop.
function roadQueueBlocker(body,other,vx,vy,escaping) {
  if(other.shippingSweep) return !roadOverlap(body,other,turnClearance)
  if(other.trip?.wait>0) return true
  const dx=other.x-body.x,dy=other.y-body.y
  return !other.turn&&other.vx===vx&&other.vy===vy&&
    Math.abs(vx?dy:dx)<.5&&dx*vx+dy*vy>0&&(!escaping||!roadOverlap(body,other))
}

// Each direction gets five seconds of green, one of amber and two for clearing the junction.
function signalPhase(seconds,vertical) {
  return (seconds+1+(vertical?8:0))%16
}
function signalAt(seconds,vertical) {
  const phase=signalPhase(seconds,vertical)
  return phase<5?'green':phase<6?'amber':'red'
}

// Each right-hand cycle track has a two-way pavement outside it.
// Keep the first four walking routes in their original order for saved interviews.
const pathWidth=.56
const footways=[3,4,2,5].map(lane=>{
  const {vertical,dir,fixed}=streetLanes[lane]
  const side=vertical?-dir:dir
  const mid=vertical?crossroads.y:crossroads.x
  return {vertical,side,fixed:fixed+side*pathWidth,from:mid-2.85,to:mid+2.85}
})
const footSpeed=1.48,footSpacing=32,walkerLimit=160,streetCarLimit=256
const walkingLanes=[0,1,0,1,2,3,2,3].map((path,i)=>{
  const dir=i%4<2?1:-1
  const {vertical,fixed,from,to}=footways[path]
  return {vertical,dir,fixed:fixed+dir*(vertical?-.1:.1),start:dir>0?from:to,end:dir>0?to:from}
})

// Close the walking signal early enough for the last starter to reach the opposite kerb.
function walkSignal(seconds,vertical) {
  return signalPhase(seconds,vertical)<3.5
}

function footPosition(w) {
  const {vertical,fixed}=walkingLanes[w.lane]
  return vertical?[fixed,w.p]:[w.p,fixed]
}

// Seed the pavement independently of the economy. Leave the crossings empty on an old save.
function initialWalkers(seconds,first=0) {
  const walkers=[]
  for(const [lane,{dir,start,end}] of walkingLanes.entries()) {
    if(lane<first) continue
    const offset=seconds*footSpeed+[12.5,9.7,-8,-4.8,5.5,1.3,-23,-10.7][lane]
    for(let i=Math.ceil((offset-streetLimit)/footSpacing);i<=(offset+streetLimit)/footSpacing;i++) {
      const p=dir*(offset-footSpacing*i)
      if(dir*(p-end)>=0||dir*(p-start)<=0) walkers.push({lane,p,serial:i,waiting:false})
    }
  }
  return walkers
}

function advanceWalkers(road,bodies,dt) {
  const walkers=road.walkers??=initialWalkers(road.seconds-dt)
  const tail=[]

  // Only manoeuvring traffic can reach a pavement outside the crossing.
  const drives=bodies.filter(b=>!b.turn&&footways.some(f=>f.vertical?
    Math.abs(b.x-f.fixed)<b.w+.26:Math.abs(b.y-f.fixed)<b.d+.26))
  const sweep=bodies.find(b=>b.shippingSweep)
  for(let i=0;i<walkers.length;i++) {
    const w=walkers[i],{dir,vertical,start,end,fixed}=walkingLanes[w.lane]
    const leader=tail[w.lane]
    tail[w.lane]=w
    const toKerb=dir*(start-w.p)
    let step=Math.min(footSpeed*dt,leader?dir*(leader.p-w.p)-.82:Infinity)

    // Let traffic already on the stripes clear before admitting another group.
    if(toKerb>=0&&toKerb<step) {
      const mid=(start+end)/2
      const strip=roadBody(vertical?fixed:mid,vertical?mid:fixed,vertical,Math.abs(end-start)-.65,.42)
      if(!walkSignal(road.seconds,vertical)||bodies.some(b=>!b.turn&&roadOverlap(strip,b))) step=toKerb
    }

    // Wait back from loading bays when a truck is manoeuvring across the pavement.
    if(Math.abs(w.p)<=gateReach[+vertical]&&(toKerb>1||dir*(w.p-end)>1)) {
      for(const b of drives) {
        if(Math.abs((vertical?b.x:b.y)-fixed)>(vertical?b.w:b.d)+.16) continue
        const gap=dir*((vertical?b.y:b.x)-w.p)-(vertical?b.d:b.w)-.32
        if(gap>=-1e-8&&gap<step) step=Math.max(0,gap)
      }
    }
    // Let walkers already in the reserved crossing leave before the lorry backs in.
    if(sweep&&Math.abs((vertical?sweep.x:sweep.y)-fixed)<(vertical?sweep.w:sweep.d)+.16+roadClearance) {
      const gap=dir*((vertical?sweep.y:sweep.x)-w.p)-(vertical?sweep.d:sweep.w)-.16-roadClearance
      if(gap>=-1e-8) step=Math.min(step,Math.max(0,gap))
    }
    w.waiting=step<=1e-8
    if(!w.waiting) w.p=step===toKerb?start:w.p+dir*step
    if(dir*w.p>streetLimit) walkers.splice(i--,1)
  }

  // The next pedestrian enters beyond the camera, with a different story.
  for(const [lane,w] of tail.entries()) {
    if(walkers.length>=walkerLimit) break
    if(!w) continue
    const {dir}=walkingLanes[lane]
    if(dir*w.p>=footSpacing-streetLimit) walkers.push({lane,p:w.p-footSpacing*dir,serial:w.serial+1,waiting:false})
  }
}

// Half-extents follow the long axis. Keep the clearance between lanes smaller than the lane divider.
function roadBody(x,y,vertical,length,width) {
  return {x,y,w:(vertical?width:length)/2,d:(vertical?length:width)/2}
}
function roadOverlap(a,b,gap=0) {
  return Math.abs(a.x-b.x)<a.w+b.w+gap&&Math.abs(a.y-b.y)<a.d+b.d+gap
}
function nearDriveways(car,dt=0) {
  const lane=streetLanes[car.lane],reach=gateReach[lane.vertical?1:0]
  return car.p+lane.speed*dt>=-reach&&car.p<=reach
}
function streetLength(car,modern) {
  if(car.lane>=2) return car.scooter?1.22:1.8
  return modern?2.88:2.52
}
function streetBody(car,modern) {
  // Distance grows along each lane, including the two approaches travelling away from the camera.
  const {fixed,vertical,dir}=streetLanes[car.lane],p=dir*car.p
  const body=roadBody(vertical?fixed:p,vertical?p:fixed,vertical,streetLength(car,modern),car.lane>=2?.42:1.2)
  body.vx=vertical?0:dir
  body.vy=vertical?dir:0
  return body
}
function fleetBody(t,pose=tripPose(t)) {
  const length=t.kind&&t.car>=2?[2.7,2.94,3.18][t.car-2]:t.type?3.28:2.46
  const body=roadBody(pose.x,pose.y,!!pose.vy,length,1.18)
  body.vx=pose.vx
  body.vy=pose.vy
  body.trip=t
  body.gate=pose.gate
  return body
}

// Keep the full swing of a turning lorry free until its rear wheels have cleared the stop line.
function cornerSpace(t) {
  const pose=tripPose(t),left=pose.length-t.offset
  if(pose.end||left>turnDistance) return
  const exit=tripPose({...t,leg:t.leg+1,offset:0})
  const corner=fleetBody(t,exit)
  corner.turn=true
  if(t.kind&&pose.vx===-1&&exit.end&&exit.vy===1) corner.left=true
  if(roadOverlap(corner,crossroads)&&!roadOverlap(fleetBody(t,pose),crossroads,-.00001)) return

  // A right turn across the near cycle lane sweeps the tail past the gate.
  // Reserve that strip before turning so bikes wait behind the trailer.
  if(pose.vx<0&&exit.vy<0) {
    const tail=drivewayCut+corner.d-corner.w
    corner.x+=tail/2
    corner.w+=tail/2
  }
  return corner
}

// Stop at the near edge, and let a vehicle already inside leave even after its light changes.
function stopDistance(body,vx,vy,seconds,others,junctionExit,obeySignal=true) {
  const vertical=!!vy
  const gap=vertical?(crossroads.y-body.y)*vy-crossroads.d-body.d:
    (crossroads.x-body.x)*vx-crossroads.w-body.w
  const across=vertical?Math.abs(body.x-crossroads.x)-crossroads.w:Math.abs(body.y-crossroads.y)-crossroads.d
  if(gap<-.00001||gap>4||across>0) return Infinity
  if(obeySignal&&signalAt(seconds,vertical)!=='green') return Math.max(0,gap)

  // Don't enter on green when the tail of the queue would leave us blocking the crossing.
  const exit=junctionExit||(vertical?{...body,y:crossroads.y+vy*(crossroads.d+body.d)}:
    {...body,x:crossroads.x+vx*(crossroads.w+body.w)})
  for(const other of others) {
    if(other===body||other.visitSweep&&roadOverlap(body,other,turnClearance)) continue
    if(roadOverlap(exit,other,.1)||!other.turn&&roadOverlap(other,crossroads,-.001)&&(other.d>other.w)!==vertical) return Math.max(0,gap)
  }
  return Infinity
}

// The first hatchback reached dealers in May 1974.
const compactDebuts=[releaseMonth(1974,5),releaseMonth(1991,9),releaseMonth(2012,11)]
const passengerCars=[
  ['classic',0],['beetle',0],['fins',releaseMonth(1960)],['compact1',compactDebuts[0]],
  ['saloon',releaseMonth(1980)],['compact2',releaseMonth(1983,9)],['compact3',compactDebuts[1]],
  ['compact4',releaseMonth(1997,10)],['compact5',releaseMonth(2003,10)],['compact7',compactDebuts[2]],
  ['sport',releaseMonth(2015)],['electric',releaseMonth(2020)]
]

// Two families enter the streets together in 1950. Keep the last three generations in circulation.
const coachReleases=[
  ['woodie',0],['splitBus',0],['spyder',releaseMonth(1956)],['surfBus',releaseMonth(1961)],
  ['tourer',releaseMonth(1966)],['estate',releaseMonth(1971)],['jeep',releaseMonth(1976)],
  ['taxi',releaseMonth(1981)],['rally',releaseMonth(1986)],['minivan',releaseMonth(1991)],
  ['roadster',releaseMonth(1996)],['suv',releaseMonth(2001)],['hybrid',releaseMonth(2006)],
  ['cityCab',releaseMonth(2011)],['camper',releaseMonth(2016)],['eBus',releaseMonth(2022)]
]
const carReleases=passengerCars.concat(coachReleases)

// Interleave commuter traffic with delivery vans, holidaymakers and taxis. Slot zero is the factory model.
function streetModel(month,sequence) {
  const slot=(sequence%6+6)%6
  const cars=slot%2?coachReleases:passengerCars
  const newest=cars.findLastIndex(([,start])=>start<=month)
  const index=Math.max(0,newest-Math.floor(slot/2))
  return cars[month-cars[index][1]>24*12?newest:index][0]
}

// The marque and the silhouette change together. These are the years they reach local showrooms.
const sportsSeries=[
  [
    [1950,'Ferrari','166 MM','open'],[1962,'Ferrari','250 GTO','gt'],[1985,'Ferrari','Testarossa','testa'],
    [2000,'Ferrari','360 Modena','modena'],[2016,'Ferrari','488 GTB','gtb']
  ],
  [
    [1950,'British','Roadster','open'],[1967,'Lamborghini','Miura','miura'],[1978,'Lamborghini','Countach','countach'],
    [1991,'Lamborghini','Diablo','diablo'],[2004,'Lamborghini','Gallardo','gallardo'],
    [2012,'Lamborghini','Aventador','aventador'],[2024,'Lamborghini','Revuelto','revuelto']
  ]
].map(series=>series.map(([from,make,model,style])=>({from,make,name:make+' '+model,style})))

function sportsCollection(s,rank) {
  if(rank<3) return []
  return sportsSeries.slice(0,rank-2).map(series=>series.findLast(car=>car.from<=year(s)))
}

// Leave old buildings and planned access routes untouched. Park on the opposite kerb if the corner is occupied.
function homeMotorCourt(s,capital) {
  if(s.design||!s.network||(capital??wealth(s))<directorCars[3].at) return false
  const occupied=o=>o.x<16&&o.x+(o.w??2)>13&&o.y<3&&o.y+(o.d??2)>0
  return directorParking(s)===staffParking&&!s.objects.some(occupied)&&!s.fittings.some(occupied)&&!s.presses.some(occupied)
}

// Coordinates are bay centres. The visitor space, the loading lane and the garden remain free.
function sportsBay(s,id,index,capital) {
  if(!id) {
    if(homeMotorCourt(s,capital)) return {x:14,y:2.25-1.5*index,horizontal:true}
    return {x:20.82,y:index?-4:0}
  }
  const [x,y]=addresses[id].gate
  if(id===3) return {x:13.45,y:y+4.62+index*1.8,horizontal:true}
  if(id===9) return {x:x+5.93+index*1.84,y:20.55}
  if(!sites[id]&&!addresses[id].north) return {x:x+1.6+index*1.8,y:20.55}

  // Keep the collection together, splitting it across the gate at the three narrower frontages.
  if(id===2) return {x:x+(index?5.69:2.02),y:13.23}
  const narrow=id===1||id===6||id===12
  const offset=index?(narrow?2.02:-7.68):(id===6?-5.7:-6.05)
  return {x:x+offset,y:13.23}
}

function passengerNumber(car,seconds) {
  const {speed,spacing}=streetLanes[car.lane]
  return Math.floor((seconds*speed+streetLimit-car.p)/spacing)
}

// Pin the artwork at entry so a car waiting at a red light cannot change model at midnight.
function streetCar(lane,p,seconds,month) {
  const car={lane,p,speed:streetLanes[lane].speed}
  const sequence=passengerNumber(car,seconds)
  car.passenger=sequence
  if(lane<2) car.model=streetModel(month,sequence+lane*2)
  else if(lane===2&&month>=scooterDebut&&sequence%3===0) car.scooter=1+sequence%2
  return car
}

// Older saves had decorative traffic only. Seed those same road positions once, without consuming market randomness.
function populateLanes(cars,seconds,modern,others,month,firstLane) {
  for(let lane=firstLane;lane<streetLanes.length;lane++) {
    const route=streetLanes[lane]
    const start=route.start+seconds*route.speed
    const first=start-Math.floor((start+streetLimit)/route.spacing)*route.spacing
    for(let p=first;p<streetLimit&&cars.length<streetCarLimit;p+=route.spacing) {
      const car=streetCar(lane,p,seconds,month)
      const body=streetBody(car,modern)
      if(others.some(other=>roadOverlap(body,other,.14))) continue
      if(roadOverlap(body,crossroads)&&others.some(other=>roadOverlap(other,crossroads))) continue
      cars.push(car)
      others.push(body)
    }
  }
}

function initialTraffic(seconds,modern,others=[],month=0) {
  const cars=[]
  populateLanes(cars,seconds,modern,others,month,0)
  return {seconds,cars,walkers:initialWalkers(seconds)}
}

// In saves with both directions on one side, a relocated rider can land on a
// reversing truck. Keep the rider and queue behind the obstruction at the new kerb.
function alignSavedRiders(s,road) {
  const modern=year(s)>=1980,occupied=roadUsers(s,undefined,false)
  for(const car of road.cars) if(car.lane<3) occupied.push(streetBody(car,modern))
  for(let i=road.cars.length-1;i>=0;i--) {
    const car=road.cars[i]
    if(car.lane<3) continue
    const {dir,vertical}=streetLanes[car.lane]
    const body=streetBody(car,modern),axis=vertical?'y':'x',radius=vertical?'d':'w'
    let obstacle
    while((obstacle=occupied.find(b=>roadOverlap(body,b)))) {
      car.p=dir*obstacle[axis]-obstacle[radius]-body[radius]-.42
      car.speed=0
      body[axis]=dir*car.p
    }
    if(car.p< -streetLimit) road.cars.splice(i,1)
    else occupied.push(body)
  }
}

// Seed only the missing routes in saves from before the opposite pavements and cycle tracks.
function restoreStreetLanes(s) {
  const road=s.network.traffic
  if(!road) return
  const hasTracks=road.cars.some(car=>car.lane>=3)
  if(road.walkers&&!road.walkers.some(w=>w.lane>=4)) {
    if(hasTracks) alignSavedRiders(s,road)
    const added=initialWalkers(road.seconds,4)
    road.walkers.push(...added.slice(0,walkerLimit-road.walkers.length))
  }
  if(!hasTracks) populateLanes(road.cars,road.seconds,year(s)>=1980,roadUsers(s),s.month,3)
}

function sameGate(body,other) {
  return !other.turn&&body.gate!==undefined&&body.gate===other.gate
}

// A loading vehicle occupies its bay before it starts moving. A second departure queues inside the depot.
function fleetSpace(s,t,ignoreLoading=false) {
  const body=fleetBody(t),turn=cornerSpace(t)
  const blocked=b=>sameGate(body,b)||roadOverlap(body,b,.1)||turn&&roadOverlap(turn,b,.1)
  return !roadUsers(s).some(b=>b.trip!==t&&(!ignoreLoading||!(b.trip?.wait>0))&&blocked(b))
}

// Check the footprint on both sides of a turn, including the first leg of the empty return.
function freeRoute(t,pose,distance,road) {
  const {bodies,seconds}=road
  const body=bodies.find(b=>b.trip===t)
  distance=Math.min(distance,stopDistance(body,pose.vx,pose.vy,seconds,bodies,undefined,road.obeySignal))
  const proposed={...t,offset:t.offset+distance}
  const corner=cornerSpace(proposed)

  // A visitor can clear a neighbouring entrance in its own lane, then wait for the full turn.
  // Stop just short of the crossing even if the remaining step would overshoot it.
  if(corner?.left&&bodies.some(b=>b.trip!==t&&roadOverlap(corner,b,turnClearance))) {
    distance=Math.min(distance,Math.max(0,pose.length-t.offset-.01))
    proposed.offset=t.offset+distance
  }
  const next=fleetBody(proposed)
  for(const other of bodies) {
    if(other.trip===t) continue
    if(other.shippingSweep) {
      if(!roadOverlap(body,other)&&(roadOverlap(next,other,roadClearance)||corner&&roadOverlap(corner,other,turnClearance))) return 0
      continue
    }
    // Let traffic already inside a departure sweep leave before the car pulls out.
    if(other.visitSweep&&roadOverlap(body,other,turnClearance)) continue
    if(sameGate(next,other)) return 0
    if(corner&&(!corner.left||other.turn||other.trip)&&roadOverlap(corner,other,turnClearance)) return 0
    if(!roadOverlap(next,other,.1)) continue
    if(!roadOverlap(body,other,.1)) return 0

    // A turn reserves .04 tiles of lateral clearance. Keep that margin while leaving
    // the junction or entering the final driveway beside a stationary car.
    const lateral=pose.vy?Math.abs(next.x-other.x)-next.w-other.w:Math.abs(next.y-other.y)-next.d-other.d
    if(!pose.turn&&lateral>=turnClearance&&(pose.end||roadOverlap(body,crossroads))) continue
    if((other.x-body.x)*pose.vx+(other.y-body.y)*pose.vy>=0) return 0
  }
  return distance
}

function fleetRoadStep(s,t,pose,distance,dt,road) {
  if(t.roadRecovery) return distance
  const body=road.bodies.find(b=>b.trip===t)
  const normal=freeRoute(t,pose,distance,road)
  if(normal>0) {
    roadWaitCleared(s,t,body,road.bodies)
    return normal
  }
  const {vx,vy}=pose
  if(!body) return 0
  const ready=stopDistance(body,vx,vy,road.seconds,[])>1e-8
  const openSignal={...road,obeySignal:false}
  if(!ready&&freeRoute(t,pose,distance,openSignal)>0) return 0

  // Restore following distance once the one released lorry has emerged from the overlap.
  const emerging=t.roadEscape&&roadWaitTouching(t,body,road.bodies)
  const bodies=road.bodies.filter(b=>b===body||!emerging&&roadQueueBlocker(body,b,vx,vy,t.roadEscape))
  const clear=freeRoute(t,pose,distance,{...openSignal,bodies})
  if(!clear&&(t.roadEscape||bodies.some(b=>b.trip?.wait>0||b.shippingSweep))) {
    if(!emerging) clearRoadWait(s,t)
    return 0
  }
  if(!waitOnRoad(s,t,dt,ready)) return 0
  if(t.roadRecovery) return distance
  return Math.min(clear,stopDistance(body,vx,vy,road.seconds,[]))
}

// Use the very same poses for collision checks and painting, including vehicles reversing out of a bay.
function deliveryBody(pose) {return roadBody(pose.x,pose.y,true,4.3,1.92)}
function shipmentBody(pose) {return roadBody(pose.x,pose.y,true,pose.rear?rearLength:3.98,2.1)}
function pickupBody(pose) {return roadBody(pose.x,pose.y,false,3.98,1.82)}
function fireBody(age) {return roadBody(9.48+Math.max(0,5-age)**2*.66,12.35,false,3.68,1.45)}
function fireStart(s) {return s.incident.start??s.incident.until-24}
function fireAge(s) {return gateTime(s,'fire',fireStart(s))}
function ambulanceBody(age) {
  // Reverse out along the same driveway after the handover.
  return fireBody(Math.min(age,19-age))
}
const visitExits=new WeakMap()

// Keep the full departure sweep available until the rear of the car has cleared the last bend.
function visitExitSweep(s,distance) {
  const v=s.visit,g=visitGeometry(s,v),back=v.stage==='back'
  if(back&&!g.gate.vx) return
  const path=back?g.back:g.out,limit=back?1:2
  if(!visitExits.has(path)) {
    const poses=[]
    let start,end,bends=0,turning=false
    const length=v.car<2?2.52:3.18
    for(const segment of path.segments) {
      const curve=segment.vx&&segment.vy
      if(curve&&!turning) bends++
      turning=curve
      if(bends>=limit&&!turning) break
      if(!bends) continue
      start??=segment.offset
      end=segment.offset+segment.size
      const vertical=Math.abs(segment.vy)>Math.abs(segment.vx)
      poses.push(roadBody(segment.x,segment.y,vertical,length,1.23),
        roadBody(segment.x+segment.vx*segment.size,segment.y+segment.vy*segment.size,vertical,length,1.23))
    }
    const left=Math.min(...poses.map(o=>o.x-o.w)),right=Math.max(...poses.map(o=>o.x+o.w))
    const top=Math.min(...poses.map(o=>o.y-o.d)),bottom=Math.max(...poses.map(o=>o.y+o.d))
    const area={x:(left+right)/2,y:(top+bottom)/2,w:(right-left)/2,d:(bottom-top)/2,turn:true,visitSweep:true}
    visitExits.set(path,{start,end,area})
  }
  const sweep=visitExits.get(path)
  if(distance>=sweep.start-turnDistance&&distance<=sweep.end) return sweep
}
function directorBody(s,elapsed) {
  const pose=visitWhere(s,elapsed),{x,y,vx,vy,distance}=pose.car
  const vertical=Math.abs(vy)>Math.abs(vx),length=s.visit.car<2?2.52:3.18
  const body=roadBody(x,y,vertical,length,1.23)
  const dir=pose.reverse?-1:1
  body.vx=vertical?0:Math.sign(vx)*dir
  body.vy=vertical?Math.sign(vy)*dir:0

  // A visitor crosses both lanes at the far driveway. Keep the whole turn clear until the car is parked.
  const [a,b]=visitGate(s.visit.id).bay
  if(s.visit.id!==3&&Math.abs(x-a)<1.9&&Math.abs(y-b)>.001) {
    body.corner={x:a,y:16.7,w:2.45,d:2.14,turn:true}
  }
  const sweep=pose.stage==='road'&&visitExitSweep(s,distance)
  if(sweep) {
    body.exitSweep=sweep.area
    if(distance<sweep.start) body.exitWait=sweep.area
  }
  if(pose.stage==='road') body.distance=distance
  return body
}

// Before entering the junction, leave room in the actual outgoing lane of a turning car.
function directorJunctionExit(s,body,length) {
  const {out,back}=visitGeometry(s,s.visit)
  const path=s.visit.stage==='back'?back:out
  for(const segment of path.segments) {
    if(segment.offset+segment.size<=body.distance||segment.vx&&segment.vy) continue
    const {x,y,vx,vy,size}=segment,vertical=!!vy
    const far=vertical?(crossroads.y-y)*vy+crossroads.d+length/2:(crossroads.x-x)*vx+crossroads.w+length/2
    const across=vertical?Math.abs(x-crossroads.x)<crossroads.w:Math.abs(y-crossroads.y)<crossroads.d
    if(across&&far>=0&&far<=size&&segment.offset+far>body.distance) {
      return roadBody(x+vx*far,y+vy*far,vertical,length,1.23)
    }
  }
}
function roadOccupants(s,skip) {
  const bodies=[]
  for(const t of s.network.trips) if(!t.queued&&!t.roadRecovery) bodies.push(fleetBody(t))
  const meeting=s.network.meeting
  if(meeting&&!meeting.queued&&!meeting.roadRecovery) bodies.push(fleetBody(meeting))
  const delivery=receivingPosition(s)
  if(delivery&&skip!=='receipt'&&!roadVehicleAside(s,'receipt')) bodies.push(deliveryBody(delivery))
  if(skip!=='shipment'&&!roadVehicleAside(s,'shipment')) bodies.push(shipmentBody(shippingPosition(s)))
  const pickup=pickupPosition(s)
  if(pickup&&skip!=='pickup'&&!sidePickup(s).roadRecovery) bodies.push(pickupBody(pickup))
  if(s.incident?.kind==='Feuer'&&!s.incident.brigade&&skip!=='fire'&&!roadVehicleAside(s,'fire')) bodies.push(fireBody(fireAge(s)))
  if(s.rescue&&skip!=='rescue'&&!roadVehicleAside(s,'rescue')) bodies.push(ambulanceBody(gateTime(s,'rescue',s.rescue.start)))
  if(s.visit&&!s.visit.roadRecovery&&typeof visitWhere==='function'&&skip!=='visit') bodies.push(directorBody(s))
  return bodies
}

function roadVehicleAside(s,key) {
  return key==='receipt'&&s.purchase?s.purchase.roadRecovery:s.network.traffic?.[key]?.roadRecovery
}

// Traffic can delay a manoeuvre without rewriting a completed sale, receipt or incident.
function gateTime(s,key,event) {
  const hold=s.network.traffic?.[key]
  return motionSeconds(s.time-event)-(hold?.event===event?hold.delay:0)
}
const ambulanceGateAge=5
function ambulanceAtGate(s,start) {
  return gateTime(s,'rescue',start)>=ambulanceGateAge&&!roadVehicleAside(s,'rescue')
}
function roadUsers(s,key,includeCars=true) {
  const others=roadOccupants(s,key)
  if(key!=='shipment'&&liftInTrip(s)) {
    const forklift=liftPosition(s)
    others.push({...liftBody(forklift),forklift})
  }
  for(let i=others.length-1;i>=0;i--) {
    const body=others[i],corner=body.trip?cornerSpace(body.trip):body.corner
    if(corner) others.push(corner)
  }
  if(includeCars) {
    const modern=year(s)>=1980
    for(const car of s.network.traffic?.cars||[]) if(nearDriveways(car)) others.push({...streetBody(car,modern),street:true})
  }
  return others
}

const shippingWaitY=Math.max(...walkingLanes.filter(lane=>!lane.vertical).map(lane=>lane.fixed))+shipmentBody({x:0,y:0}).d+.66
const shippingRetreatDelay=8
const shippingRetreatLimit=45
function shippingSweep(s) {
  const hold=s.network.traffic?.shipment
  if(hold?.event!==truckEvent(s)||hold.retreat!=='hold'&&hold.retreat!=='return') return
  const [x,y]=shippingBay(s)
  const sweep=shipmentBody({x,y:(y+shippingWaitY)/2})
  sweep.d+=(shippingWaitY-y)/2
  return {...sweep,turn:true,shippingSweep:true}
}

function shippingObstacles(s) {
  const bodies=roadUsers(s,'shipment').filter(body=>!body.turn)
  const [dockX]=shippingBay(s)
  for(const walker of s.network.traffic.walkers||[]) {
    const [x,y]=footPosition(walker)
    if(Math.abs(x-dockX)<2) bodies.push({x,y,w:.16,d:.16})
  }
  return bodies
}

function shiftShippingTruck(s,hold,y) {
  // The return curve is monotone. Keep the existing animation clock and its saved dock as the position.
  const age=truckTurnaround-Math.sqrt(Math.max(0,(y-shippingBay(s)[1])/shippingCurve))
  hold.delay=motionSeconds(s.time-hold.event)-age*truckFactor(s)
}

function retreatShippingTruck(s,hold,dt) {
  hold.delay+=dt
  if(s.time>=hold.retreatUntil) {
    hold.retreat='skipped'
    delete hold.retreatUntil
    waitOnRoad(s,hold,roadEscapeDelay)
    return
  }
  const blockers=shippingObstacles(s),current=shippingPosition(s),bay=shippingBay(s)[1]
  if(hold.retreat==='hold'&&!blockers.some(body=>roadOverlap(body,shippingSweep(s),roadClearance))) hold.retreat='return'
  const y=hold.retreat==='back'?Math.min(shippingWaitY,current.y+.65*dt):
    hold.retreat==='return'?Math.max(bay,current.y-dt):current.y
  const path=shipmentBody({x:current.x,y:(y+current.y)/2})
  path.d+=Math.abs(y-current.y)/2

  if(y!==current.y&&!blockers.some(body=>roadOverlap(body,path,roadClearance))) {
    shiftShippingTruck(s,hold,y)
    clearRoadWait(s,hold)
    if(y===shippingWaitY) hold.retreat='hold'
    if(y===bay) {
      delete hold.retreat
      delete hold.retreatUntil
    }
  }
}
function gateBlocked(s,key,next,current,others=roadUsers(s,key),obeySignal=true) {
  const traffic=s.network.traffic
  if(!traffic) return false
  if(current) {
    const dx=next.x-current.x,dy=next.y-current.y
    const vertical=Math.abs(dy)>Math.abs(dx)
    const exit=current.distance!=null&&roadOverlap(current,crossroads,4)?
      directorJunctionExit(s,current,s.visit.car<2?2.52:3.18):undefined
    const stop=stopDistance(current,vertical?0:Math.sign(dx),vertical?Math.sign(dy):0,traffic.seconds,others,exit,obeySignal)
    if(Math.max(Math.abs(dx),Math.abs(dy))>stop) return true
  }

  // Leave extra room when crossing a road from the yard, so through traffic can still pass.
  const clearance=current?next:next.d>next.w?{...next,d:next.d+.16}:{...next,w:next.w+.16}

  // Use yard clearance around the stopped forklift so two braking margins cannot lock each other.
  const yielding=(key==='rescue'||key==='fire')&&(s.lift.blocked||s.incident)
  const occupied=(body,area)=>{
    if(!body.forklift) return roadOverlap(body,area,roadClearance)
    return yielding?!liftClear(body.forklift,[area]):liftOverlap(body.forklift,area,roadClearance)
  }
  const sweep=next.exitWait||current?.exitWait
  return others.some(body=>occupied(body,clearance)||next.corner&&occupied(body,next.corner)||
    sweep&&(body.street||body.trip&&!body.turn)&&occupied(body,sweep))
}

function roadGateBlocked(s,key,next,dt,actor,current,vx=0,vy=0) {
  const traffic=s.network.traffic
  if(!traffic) return false
  if(actor.roadRecovery) return false
  const sweep=key!=='shipment'&&current&&shippingSweep(s)
  if(sweep&&!roadOverlap(current,sweep)&&roadOverlap(next,sweep,roadClearance)) {
    clearRoadWait(s,actor)
    return true
  }
  const others=roadUsers(s,key)
  if(!gateBlocked(s,key,next,current,others)) {
    roadWaitCleared(s,actor,current||next,others)
    return false
  }
  let ready=true
  if(current) {
    const dx=next.x-current.x,dy=next.y-current.y,vertical=Math.abs(dy)>Math.abs(dx)
    vx=vertical?0:Math.sign(dx)
    vy=vertical?Math.sign(dy):0
    ready=Math.max(Math.abs(dx),Math.abs(dy))<=stopDistance(current,vx,vy,traffic.seconds,[])
    if(!ready&&!gateBlocked(s,key,next,current,others,false)) return true
  }
  const leaders=others.filter(body=>roadQueueBlocker(current||next,body,vx,vy,actor.roadEscape))
  if(leaders.some(body=>body.trip?.wait>0||body.shippingSweep)&&gateBlocked(s,key,next,current,leaders,false)) {
    clearRoadWait(s,actor)
    return true
  }
  if(key==='shipment'&&!actor.retreat&&!actor.roadEscape&&truckAge(s)>=truckTurnaround/2&&
     next.y<shippingWaitY&&(actor.roadWait||0)+dt>=shippingRetreatDelay) {
    clearRoadWait(s,actor)
    actor.retreat='back'
    actor.retreatUntil=s.time+shippingRetreatLimit/secondsPerDay
    return true
  }
  return !waitOnRoad(s,actor,dt,ready)
}

// Retain the bay between strokes. A change of operator must not move partial loads.
function reserveShipmentBay(s) {
  const traffic=s.network.traffic,event=truckEvent(s)
  if(!traffic||traffic.shipment?.loading&&traffic.shipment.event===event) return
  const loading=shippingTruckReturned(s)
  if(loading) {
    if(s.lift.progress||s.lift.targetDock===undefined||!s.objects.some(rollerCrane)||!loadingList(s).n) return
  } else if(traffic.shipment?.event===event) return
  const dock=shippingDock(s)
  clearRoadWait(s,traffic.shipment)
  traffic.shipment={event,delay:0,dock}
  if(loading) traffic.shipment.loading=ownedMotor(s,'truck')
}

function advanceGates(s,dt) {
  const traffic=s.network.traffic
  function holdFor(key,event) {
    if(traffic[key]?.event!==event) {
      clearRoadWait(s,traffic[key])
      traffic[key]={event,delay:0}
    }
    return traffic[key]
  }

  // Reserve the entire manoeuvre before admitting another truck to the same drive.
  const event=truckEvent(s)
  reserveShipmentBay(s)

  // With the truck off the map it can return to the forklift, still carrying the same boxes.
  const trip=traffic.shipment
  if(trip?.loading&&!shippingTruckReturned(s)&&truckAge(s)>=truckTurnaround/2&&portalBay(s,trip.dock)) {
    trip.dock=sharedLane(s.lift.dock,s.purchase?.dock)?undefined:s.lift.dock
  }
  if(s.purchase&&sharedLane(s.purchase.dock,shippingDock(s))) {
    clearRoadWait(s,s.purchase)
    s.purchase.arrives+=dt/secondsPerDay
  }
  const delivery=receivingPosition(s)
  // Parked vehicles wait on warehouse work, not traffic.
  if(delivery&&delivery.y>12) {
    const body=deliveryBody(delivery)
    if(s.purchase&&delivery.left<=receivingDockPause) {
      if(gateBlocked(s,'receipt',body)) {
        if(s.purchase.roadRecovery) waitToRejoinRoad(s,s.purchase)
        else s.purchase.arrives+=dt/secondsPerDay
      }
      else clearRoadWait(s,s.purchase)
    } else {
      const actor=s.purchase||holdFor('receipt',s.lastReceipt)
      if(roadGateBlocked(s,'receipt',body,dt,actor,undefined,0,s.purchase?-1:1)) {
        if(s.purchase) s.purchase.arrives+=dt/secondsPerDay
        else actor.delay+=dt
      }
    }
  } else {
    clearRoadWait(s,s.purchase)
    clearRoadWait(s,traffic.receipt)
  }
  const truck=shippingPosition(s)
  if(!shippingTruckReturned(s)) {
    const hold=holdFor('shipment',event)
    if(s.lift.withdraw) hold.delay+=dt
    else if(hold.retreat&&hold.retreat!=='skipped') retreatShippingTruck(s,hold,dt)
    else if(roadGateBlocked(s,'shipment',shipmentBody(truck),dt,hold,undefined,0,truck.departure<2.5?1:-1)) hold.delay+=dt
  } else if(traffic.shipment?.roadRecovery&&gateBlocked(s,'shipment',shipmentBody(truck))) {
    // Keep the ramp closed to new loads until the replacement truck can actually park.
    traffic.shipment.delay=motionSeconds(s.time-event)-truckTurnaround*truckFactor(s)
    waitToRejoinRoad(s,traffic.shipment)
  } else clearRoadWait(s,traffic.shipment)
  if(s.incident?.kind==='Feuer'&&!s.incident.brigade&&fireAge(s)<5) {
    const hold=holdFor('fire',fireStart(s))
    if(roadGateBlocked(s,'fire',fireBody(fireAge(s)),dt,hold,undefined,-1,0)) hold.delay+=dt
  } else if(traffic.fire?.roadRecovery&&s.incident?.kind==='Feuer'&&gateBlocked(s,'fire',fireBody(fireAge(s)))) {
    waitToRejoinRoad(s,traffic.fire)
  } else clearRoadWait(s,traffic.fire)
  if(s.rescue) {
    const {start}=s.rescue,age=gateTime(s,'rescue',start)
    if(age>=19) delete s.rescue
    else if(age<ambulanceGateAge||age>14) {
      const hold=holdFor('rescue',start)
      if(roadGateBlocked(s,'rescue',ambulanceBody(age),dt,hold,undefined,age<ambulanceGateAge?-1:1,0)) hold.delay+=dt
      return
    } else if(traffic.rescue?.roadRecovery&&gateBlocked(s,'rescue',ambulanceBody(age))) {
      waitToRejoinRoad(s,traffic.rescue)
      return
    }
  }
  clearRoadWait(s,traffic.rescue)
}

function streetGap(body,{vertical,dir},seconds,bodies,count,obeySignal=true) {
  let gap=stopDistance(body,vertical?0:dir,vertical?dir:0,seconds,bodies,undefined,obeySignal)
  for(let i=0;i<count;i++) {
    const other=bodies[i]

    // A rider already inside a reserved turn must clear it. The actual vehicle still blocks its own lane.
    if(other.turn&&roadOverlap(body,other,turnClearance)) continue

    // Use the same lateral clearance in a lane and at a driveway, so both vehicles can yield.
    const dx=dir*(other.x-body.x),dy=dir*(other.y-body.y)
    if(vertical) {
      if(dy<=0||Math.abs(dx)>=other.w+body.w+roadClearance) continue
      gap=Math.min(gap,dy-body.d-other.d-.42)
    } else {
      if(dx<=0||Math.abs(dy)>=other.d+body.d+roadClearance) continue
      gap=Math.min(gap,dx-body.w-other.w-.42)
    }
  }
  return gap
}

function moveStreetCars(traffic,bodies,dt,modern,month,s) {
  const {cars,seconds}=traffic
  const first=bodies.length
  for(const car of cars) if(nearDriveways(car,dt)) bodies.push(streetBody(car,modern))

  // Beyond the last driveway only the car ahead can slow us down, including a queue backing out of town.
  const leaders=[]
  let next=bodies.length
  for(let i=cars.length-1;i>=0;i--) {
    const car=cars[i],route=streetLanes[car.lane],leader=leaders[car.lane]
    car.passenger??=passengerNumber(car,seconds-dt)
    const body=nearDriveways(car,dt)?bodies[--next]:null
    leaders[car.lane]=car
    const separation=leader?(streetLength(car,modern)+streetLength(leader,modern))/2:0
    const following=leader?leader.p-car.p-separation-.42:Infinity
    let space=following
    if(body) space=Math.min(space,streetGap(body,route,seconds,bodies,first))
    if(s) {
      if(!body) clearRoadWait(s,car)
      else if(space>1e-8) roadWaitCleared(s,car,body,bodies)
      else if(following<=1e-8) clearRoadWait(s,car)
      else if(streetGap(body,route,seconds,bodies,first,false)<=1e-8) {
        const {vx,vy}=body
        const leaders=bodies.slice(0,first).filter(other=>roadQueueBlocker(body,other,vx,vy,car.roadEscape))
        const ahead=streetGap(body,route,seconds,leaders,leaders.length,false)
        const signal=stopDistance(body,vx,vy,seconds,[])
        if(ahead<=1e-8&&leaders.some(other=>other.trip?.wait>0||other.shippingSweep)) clearRoadWait(s,car)
        else if(waitOnRoad(s,car,dt,signal>1e-8)) {
          // A background vehicle can rejoin through the ordinary entry at the edge of town.
          clearRoadWait(s,car)
          car.p=streetLimit+1
        }
      }
    }
    if(space<1e-8) space=0

    // A car cruising with enough braking distance needs no speed adjustment.
    if(car.speed<route.speed||4*space<route.speed*route.speed) {
      car.speed=Math.min(route.speed,Math.sqrt(4*space),car.speed+dt*1.65)
    }
    car.p+=Math.min(space,car.speed*dt)
    if(!body) continue
    if(route.vertical) body.y=route.dir*car.p
    else body.x=route.dir*car.p
  }

  // Spawn and retire at the map boundary, never at the edge of the viewport.
  for(let i=cars.length-1;i>=0;i--) if(cars[i].p>streetLimit) cars.splice(i,1)
  for(let lane=0;lane<streetLanes.length&&cars.length<streetCarLimit;lane++) {
    const route=streetLanes[lane]
    const lead=cars.find(c=>c.lane===lane)
    if(lead&&lead.p<route.spacing-streetLimit) continue

    // A sparse lane in an older save must refill from the edge, never inside an occupied driveway.
    const entry=lead?Math.min(lead.p-route.spacing,route.speed*dt-streetLimit):-streetLimit
    cars.unshift(streetCar(lane,entry,seconds,month))
  }
}

function advanceRoads(s,dt) {
  const seconds=motionTime(s)
  const traffic=s.network.traffic
  if(traffic) {
    const owner=roadEscapeOwners.get(traffic)
    if(owner&&!roadWaitActors(s).includes(owner)) clearRoadWait(s,owner)
    advanceGates(s,dt)
  }

  // Resolve turns and street arrivals in order, even when an idle update spans several junctions.
  while(dt>.5) {
    dt-=.5
    moveRoads(s,.5,seconds-dt)
  }
  moveRoads(s,dt,seconds)
}
function moveRoads(s,dt,seconds) {
  const n=s.network,modern=year(s)>=1980
  const bodies=roadUsers(s,undefined,false)
  const turn=bodies.find(b=>b.exitSweep)?.exitSweep
  const traffic=n.traffic??=initialTraffic(seconds-dt,modern,bodies.slice(),s.month)
  traffic.seconds=seconds

  // A reserved driveway governs road traffic only and does not obstruct the yard.
  if(turn) bodies.push(turn)
  const sweep=shippingSweep(s)
  if(sweep) bodies.push(sweep)
  moveStreetCars(traffic,bodies,dt,modern,s.month,s)
  advanceWalkers(traffic,bodies,dt)
  if(!n.trips.length&&!n.meeting) return

  // Earliest dispatch gets the first free slot. Later drivers see its new position in the same tick.
  const road={bodies,seconds}
  for(const t of n.trips.slice()) {
    const body=bodies.find(b=>b.trip===t)
    drive(s,t,dt,road)
    if(t.roadRecovery) {
      const index=bodies.indexOf(body)
      if(index!==-1) bodies.splice(index,1)
      const corner=bodies.findIndex(body=>body.trip===t&&body.turn)
      if(corner!==-1) bodies.splice(corner,1)
    } else if(!t.queued&&n.trips.includes(t)) {
      if(body) Object.assign(body,fleetBody(t))
      else bodies.push(fleetBody(t))
      const corner=cornerSpace(t)
      if(corner) bodies.push(corner)
    }
  }
  if(n.meeting) drive(s,n.meeting,dt,road)
}
