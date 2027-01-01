'use strict'

// The fork carriage points along local -X. Only the rear wheels steer, so turns
// follow the front axle and the counterweight swings out behind it.
const liftBay=10.77,liftLane=10.73,liftAxle=.55,liftHome=5.52
const trolleyStand=[10,9]
const shipmentFeed=[trolleyStand[0],trolleyStand[1]-1]
const liftTurn=Math.PI/4
const handoverLane=liftLane-1, forkStop=11.87
const pickupStart=.2,pickupAligned=.371,pickupSeated=.473,pickupEnd=1-pickupStart
const palletStand={x:forkStop-1.37,y:handoverLane,w:.41,d:.41}
const rollerRun=palletStand.y-shipmentFeed[1]-.57
function rollerOffset(s) {return liftPace((s.lift.rolling||0)/rollerSeconds,.18)*rollerRun}
function forkBay(dock) {
  return dock?dock+1.4:liftHome
}

// The last 3½ tiles before the pavement belong to the truck. The opened
// tailgate bridges the sill to a level landing inside the hall.
const rearEase=.08,rearLength=3.5,rearStop=14-rearLength,rearLanding=rearStop-.63
const rearCrest=rearLanding-.61,rearFoot=8.13,frontStop=rearStop-.13
const laneSpeed=(liftBay-liftHome)/(9*pickupStart)
function rearDock(s,x) {
  if(!x) return false
  const o=s.objects.find(p=>p.type==='dock'&&p.x===x)
  return !!o?.rear&&!dockCrane(s,o)&&!dockRoads(s,o).length
}
function rearCenter(x) {return x+1}
function liftInTrip(s) {return !!(s.lift.progress||s.lift.withdraw)}
function liftRamp(s) {return forkBay(shippingDock(s))}

// Pick up from the side facing the ramp. Follow the front axle through
// each circular arc, steering the rear wheels clear of the roller frame.
const rearPaths=new Map()
function rearApproach(x) {
  if(rearPaths.has(x)) return rearPaths.get(x)
  const center=rearCenter(x),side=Math.sign(palletStand.x-center)
  const points=[]
  let u=palletStand.x-1.37+liftAxle,v=handoverLane,a=-Math.PI,dist=0
  function pose(gear) {
    const px=u+liftAxle*Math.cos(a)
    points.push([side===1?px:2*palletStand.x-px,v+liftAxle*Math.sin(a),side===1?a:-Math.PI-a,dist,gear])
  }
  function drive(gear,length,turn=0) {
    const steps=Math.ceil(length/.045)
    for(let i=0;i<steps;i++) {
      const b=a+turn/steps,r=turn?length/turn:0
      u+=gear*(turn?r*(Math.sin(b)-Math.sin(a)):length*Math.cos(a)/steps)
      v+=gear*(turn?r*(Math.cos(a)-Math.cos(b)):length*Math.sin(a)/steps)
      dist+=length/steps
      a=b
      pose(gear)
    }
  }
  const corner=Math.PI/2,aisle=7.24,radius=.87
  pose(0)
  drive(1,.2)
  drive(1,.53*corner,corner)
  drive(1,v-aisle-.9)
  drive(1,.9*corner,corner)
  const park=dist
  const aisleLength=u-palletStand.x+Math.abs(palletStand.x-center)-radius
  drive(-1,aisleLength)
  drive(-1,radius*corner,-corner)
  const straight=dist
  drive(-1,frontStop-v)
  const path={points,park,straight,dist,aisleLength}
  rearPaths.set(x,path)
  return path
}

function onRearPath(path,x,y) {
  const b=walkerBody({},x,y)
  return path.points.some(([u,v,angle])=>liftOverlap({x:u,y:v,angle,loaded:true},b,.08))
}

// A passing worker can give way. A permanent post needs a place outside the turn.
function reserveDispatch(s,m,reserved) {
  if(!m.turning) {
    m.turning=[]
    for(const o of s.objects) {
      if(o.type!=='dock'||!rearDock(s,o.x)) continue
      const path=rearApproach(o.x)
      for(const [x,y] of m.spots) {
        if(x>=5&&y>=5&&y<=11&&onRearPath(path,x,y)) m.turning.push(cell(x,y))
      }
    }
  }
  if(m.turning.length) reserved.add(cell(...dispatchSpot(s)))
  for(const i of m.turning) reserved.add(i)
}

// The stop itself belongs to the pallet until it clears the rollers.
function rearObstruction(dock,path,blocks) {
  const x=rearCenter(dock)
  const ramp={x,y:(rearFoot+rearStop)/2,w:.71,d:(rearStop-rearFoot)/2}
  const feed={...palletStand,y:palletStand.y-rollerRun}
  for(const [x,y,angle,dist] of path.points) {
    const pose={x,y,angle,loaded:true}
    if(dist<=path.park&&liftOverlap(pose,ramp,.025)) return ramp
    if(liftOverlap(pose,feed,.025)) return feed
    const hit=blocks.find(b=>(b!==palletStand||dist>=path.park)&&liftOverlap(pose,b,.025))
    if(hit) return hit
  }
  return path.aisleLength<=0?ramp:null
}

// The common route supplies the plan, capacity estimates and the actual drive.
function liftCycle(s,dock,model=liftModel(s)) {
  const yard=liftYard(s),rear=rearDock(s,dock)
  if(rear) {
    const path=rearApproach(dock)
    if(!yard.routes.has(dock)) yard.routes.set(dock,rearObstruction(dock,path,yard.blocks))
    const obstacle=yard.routes.get(dock),blocked=!!obstacle
    const tiles=blocked?Infinity:2*path.dist
    const seconds=(tiles/laneSpeed+9*(1-2*pickupSeated))*motorTime(model)/(s.liftSpeed||1)
    return {blocked,tiles,seconds,path,obstacle}
  }
  const bay=forkBay(dock)
  let route=yard.routes.get(bay)
  if(!route) {
    const clear=straightLift(bay,liftLane,liftBay,true,yard.blocks)
    const outbound=clear?[[liftBay,liftLane,0,0,0],[bay,liftLane,0,Math.abs(bay-liftBay),Math.sign(bay-liftBay)]]:
      findLiftPath(liftBay,bay,true,yard.blocks)
    const empty=clear?null:findLiftPath(bay,liftBay,false,yard.blocks)
    const blocked=!outbound||!clear&&!empty
    const distance=blocked?Infinity:outbound.at(-1)[3]+(empty||outbound).at(-1)[3]
    route={bay,clear,outbound,empty,distance,blocked}
    yard.routes.set(bay,route)
  }
  const pickup=pickupCurve.at(-1)[3]+pickupCurve.at(-1)[0]-forkStop
  const seconds=(9*(pickupEnd-pickupStart)+route.distance/(route.clear?laneSpeed:1.63))*motorTime(model)/(s.liftSpeed||1)
  return {...route,seconds,tiles:route.distance+2*pickup}
}

function rampPose(s,pose) {
  if(pose.y<=rearFoot-liftAxle||Math.sin(pose.angle)>-.99999) return pose
  const height=truckDeckHeight(loadingTruck(s))
  const ground=y=>height*Math.min(1,Math.max(0,(y-rearFoot)/(rearCrest-rearFoot)))
  const rear=liftRearAxle(liftModel(s)),base=liftAxle+rear
  const front=pose.y+liftAxle,z=ground(front)
  let lo=0,hi=Math.atan(height/(rearCrest-rearFoot))
  for(let i=0;i<16;i++) {
    const a=(lo+hi)/2
    if(z-ground(front-base*Math.cos(a))>base*Math.sin(a)) lo=a
    else hi=a
  }
  const pitch=lo
  const reach=.26+.43*Math.min(1,Math.max(0,(frontStop-front)/.68))
  return {...pose,pitch,z:z-liftAxle*Math.sin(pitch),y:front-liftAxle*Math.cos(pitch),reach}
}

// The same path runs in reverse from the sill to the parking spot and
// from there to the next pickup. Neither ramp pitch nor dock ownership adds speed.
function rearPose(s,dock,progress,withdraw) {
  const path=rearApproach(dock)
  const loaded=!!liftCargo(s),returning=withdraw||progress<.5
  const t=Math.max(0,(Math.abs(progress-.5)-(.5-pickupSeated))/pickupSeated)
  const distance=withdraw?withdraw.dist:(returning?path.park:path.dist)*liftPace(t,rearEase)
  const pose=liftSample(path.points,distance)
  const rise=Math.min(1,Math.max(0,(progress-.5)/(.5-pickupSeated)))
  const reach=loaded?.27+.42*rise*rise*(3-2*rise):.27
  const gear=t===0&&!withdraw?0:pose.gear*(returning?-1:1)
  const result={...pose,loaded,gear,d:1,reach,inserting:distance<=.2}
  return distance>=path.straight?rampPose(s,result):result
}

function startWithdrawal(lift) {
  if(!lift.rear) return
  const dock=lift.targetDock
  lift.withdraw={dock,dist:rearApproach(dock).dist}
  if(!lift.progress) delete lift.rear
}
function withdrawLift(s,seconds) {
  const lift=s.lift,{dock,dist}=lift.withdraw
  const path=rearApproach(dock),{park}=path
  const next=Math.max(park,dist-seconds*laneSpeed*s.liftSpeed/motorTime(liftModel(s)))
  const pose=rearPose(s,dock,0,{dist:next})
  const ahead=rearPose(s,dock,0,{dist:Math.max(park,next-.35)})
  if(s.posts[7]===null||employee(s,7)?.agent) return

  // Pedestrians also need the yield signal while the empty forks reverse off the ramp.
  if(crossing(s,pose,ahead)||liftTraffic(s,pose,ahead)) {
    lift.blocked=true
    return
  }
  delete lift.blocked
  if(next>park) lift.withdraw.dist=next
  else {
    // A split pallet stays on the forks. Resume at the gear change on the same path.
    if(lift.rear) lift.progress=1-pickupSeated+pickupSeated*(rearEase/2+(1-rearEase)*park/path.dist)
    delete lift.withdraw
  }
}

function liftOrigin(s) { return s.lift.parkedX??forkBay(s.lift.dock) }

// Test a load, the fork tips and the wider cab against an axis-aligned obstacle
// on all four separating axes. A corner cannot cut through a post between tiles.
function liftOverlap(p,b,margin=0) {
  const x=b.x-p.x,y=b.y-p.y
  if(Math.abs(x)>2+b.w+margin||Math.abs(y)>2+b.d+margin) return false
  const c=Math.cos(p.angle),v=Math.sin(p.angle)
  const a=Math.abs(c),h=Math.abs(v)
  const overlaps=(offset,length,width)=>{
    const u=x-offset*c,w=y-offset*v
    return Math.abs(u)<b.w+a*length+h*width+margin&&Math.abs(w)<b.d+h*length+a*width+margin&&
      Math.abs(c*u+v*w)<length+b.w*a+b.d*h+margin&&Math.abs(c*w-v*u)<width+b.w*h+b.d*a+margin
  }
  // Only aligned tines can enter the two openings under the stationary pallet.
  if(b===palletStand&&p.inserting&&p.x>=forkStop-1e-6&&Math.abs(p.y-handoverLane)<.001&&Math.cos(p.angle)>.999999) return false
  return overlaps(-.12,.86,.52)||overlaps(-1.39,.43,p.loaded?.42:.29)
}

// The cab reaches the next row of tiles, even on the straight part of the aisle.
function inLiftLane([x,y]) {
  return x>=3&&Math.abs(y+.5-liftLane)<1
}

// Leave space for the swinging load along the south side of the forklift lane.
function railOffset(o) {
  return o.type==='fence'&&!o.rot&&o.y===11?.25:0
}
function liftBlock(o,x,y) {
  const rail=o?.type==='fence'
  return {x:x+.5,y:y+.5+(rail?railOffset(o):0),w:rail&&o.rot?.07:.5,d:rail&&!o.rot?.07:.5}
}

// The trestles stand outside the truck body and beyond the forklift's reverse turn.
const gantryPosts=[-.25,2.05],gantryFoot=.96,gantrySpread=.22,gantryBeam=.7
function gantrySupports(o) {
  // The base plates are flush. Keep the two columns clear of the fallback fork sweep.
  if(rollerCrane(o)) return [.66,o.w-.66].map(offset=>({x:o.x+offset,y:o.y+.09,w:.1,d:.08}))
  return gantryPosts.map(x=>({x:o.x+x,y:o.y+gantryFoot,w:.06,d:gantrySpread+.06}))
}

// Keep the two handovers and the current vehicle clear. Allow layout changes
// between them, including building a new barrier while the driver is en route.
function blocksLift(s,o,x,y,includeVehicle=true) {
  if(y<8||x<3||o.raised||['hall','path','road','dock','gate'].includes(o.type)) return false
  if(o.type==='crane'&&craneDock(s,o)) return includeVehicle&&gantrySupports(o).some(b=>liftOverlap(liftPosition(s),b,.025))
  const b=liftBlock(o,x,y)
  const stop=x=>liftOverlap({x,y:liftLane,angle:0,loaded:true},b,.025)
  return roadOverlap(palletStand,b)||stop(liftHome)||stop(liftBay)||stop(liftRamp(s))||
    (includeVehicle&&liftOverlap(liftPosition(s),b,.025))||x>=10&&pickupSweep.some(p=>liftOverlap(p,b,.025))
}

// Paths and docks are driveable. The trolley has its own smaller footprint.
function liftYard(s) {
  const m=mapOf(s)
  if(m.yard) return m.yard

  // The fork tips reach into the rear of the dispatch truck, never through it.
  const blocks=[palletStand,{x:2.6,y:11.5,w:1,d:2}]
  const ramps=s.objects.filter(o=>o.type==='dock'&&rearDock(s,o.x))
  const portal=s.objects.find(rollerCrane)
  for(const o of s.objects) if(o.type==='crane'&&craneDock(s,o)) blocks.push(...gantrySupports(o))
  for(let x=3;x<16;x++) for(let y=6;y<=14;y++) {
    if(m.costs[cell(x,y)]) continue
    const o=s.objects.find(o=>!o.raised&&!rollerCrane(o)&&!['hall','path','road'].includes(o.type)&&onMap(o,x,y))
    const bay=x===9&&y===10||cell(x,y)===cell(...trolleyStand)||x===3&&(y===10||y===11)||
      portal&&x>=portal.x&&x<portal.x+portal.w&&y>=portal.y&&y<14
    if(o?.type==='dock'||!o&&bay) continue
    if(!o&&y>=8&&ramps.some(d=>x>=d.x&&x<d.x+2)&&
       !s.fittings.some(p=>onMap(p,x,y))&&!s.presses.some(p=>x>=p.x&&x<p.x+2&&y>=p.y&&y<p.y+2)) continue
    blocks.push(liftBlock(o,x,y))
  }
  return m.yard={blocks,routes:new Map()}
}

function liftClear(p,blocks,margin=.025) {
  if(p.y<8||p.y>13.45||p.x<3.6||p.x>15) return false
  for(const b of blocks) if(liftOverlap(p,b,margin)) return false
  return true
}

// Precompute 45 degree steering arcs with short tangents on a half-tile grid.
// Quarter steps along X line the forks up with ramps 5.25 tiles apart.
function steeringMoves(heading) {
  const moves=[]
  for(const gear of [1,-1]) for(const turn of [0,1,-1]) {
    const diagonal=heading%2
    const radius=.5/(Math.SQRT2-1)
    const arc=turn?radius*liftTurn:0
    const tangent=turn?Math.SQRT1_2-.5:diagonal?Math.SQRT1_2:heading===0?.25:.5
    const length=arc+tangent,steps=Math.ceil(length/.10)
    const start=heading*liftTurn
    const samples=[]
    for(let i=1;i<=steps;i++) {
      const t=length*i/steps
      const u=Math.min(arc,Math.max(0,t-(diagonal?tangent:0)))
      const angle=start+turn*u/radius
      const straight=diagonal?start:angle
      const x=gear*((t-u)*Math.cos(straight)+turn*radius*(Math.sin(angle)-Math.sin(start)))
      const y=gear*((t-u)*Math.sin(straight)+turn*radius*(Math.cos(start)-Math.cos(angle)))
      samples.push({x,y,angle,t})
    }
    const last=samples.at(-1)
    moves.push({gear,turn,samples,length,heading:(heading+turn+8)%8,x:Math.round(last.x*4)/4,y:Math.round(last.y*2)/2})
  }
  return moves
}
const liftMoves=Array.from({length:8},(_,i)=>steeringMoves(i))

// The search and the interpolated sprite use the same swept poses.
function liftEdge(node,move,loaded,blocks,points) {
  for(const sample of move.samples) {
    const {angle,t}=sample
    const x=node.x+sample.x+liftAxle*Math.cos(angle)
    const y=node.y+sample.y+liftAxle*Math.sin(angle)

    // Leave room for the corners swinging between two successive samples.
    if(!points&&!liftClear({x,y,angle,loaded},blocks,.045)) return false
    if(points) points.push([x,y,angle,node.travel+t,move.gear])
  }
  return true
}
function straightLift(x,y,end,loaded,blocks) {
  const steps=Math.max(1,Math.ceil(Math.abs(end-x)/.1))
  for(let i=0;i<=steps;i++) if(!liftClear({x:x+(end-x)*i/steps,y,angle:0,loaded},blocks)) return false
  return true
}

// A proposed installation must leave a route to the pallet and a way back with the load.
function liftLaneOpen(s) {
  const {blocks}=liftYard(s),ramp=liftRamp(s)
  return straightLift(ramp,liftLane,liftBay,true,blocks)||
    !!findLiftPath(ramp,liftBay,false,blocks)&&!!findLiftPath(liftBay,ramp,true,blocks)
}

// Search by axle position, heading and gear. Prefer one continuous arc to
// shunting, but allow a three-point turn if the aisle is too narrow.
function findLiftPath(from,to,loaded,blocks) {
  const goal=to-liftAxle
  if(!liftClear({x:to,y:liftLane,angle:0,loaded},blocks)) return null
  const start={x:from-liftAxle,y:liftLane,heading:0,gear:0,travel:0,cost:0}
  const queue=[start],best=new Map()
  while(queue.length) {
    const n=queue.pop()
    if(n.cost>best.get(n.key)) continue
    if(!n.heading&&Math.abs(n.y-liftLane)<.001&&straightLift(n.x+liftAxle,n.y,to,loaded,blocks)) {
      const points=[[from,liftLane,0,0,0]]
      const chain=[]
      for(let leg=n;leg.prev;leg=leg.prev) chain.push(leg)
      for(const leg of chain.reverse()) liftEdge(leg.prev,leg.move,loaded,blocks,points)
      const gap=goal-n.x,steps=Math.abs(gap)<1e-6?0:Math.ceil(Math.abs(gap)/.1)
      for(let i=1;i<=steps;i++) {
        const dx=gap*i/steps
        points.push([n.x+liftAxle+dx,liftLane,0,n.travel+Math.abs(dx),Math.sign(gap)])
      }
      return points
    }
    for(const move of liftMoves[n.heading]) {
      const x=n.x+move.x,y=n.y+move.y,heading=move.heading,gear=move.gear
      const cost=n.cost+move.length+(move.turn?.22:0)+(n.gear&&n.gear!==gear?2:0)
      const key=((Math.round(4*x)*32+Math.round(2*y))*8+heading)*2+Number(gear>0)
      if(cost>=(best.get(key)??Infinity)||!liftEdge(n,move,loaded,blocks)) continue
      best.set(key,cost)
      const score=cost+Math.hypot(goal-x,liftLane-y)+.5*Math.min(heading,8-heading)
      let lo=0,hi=queue.length
      while(lo<hi) {
        const mid=(lo+hi)>>1
        if(queue[mid].score>score) lo=mid+1
        else hi=mid
      }
      queue.splice(lo,0,{x,y,heading,gear,cost,key,score,travel:n.travel+move.length,prev:n,move})
    }
  }
  return null
}

// Slow to zero at each gear change. Count wheel travel with its sign so the
// hubs never jump when switching between forward and reverse.
const liftShifts=new WeakMap()
function liftTravel(points,dist) {
  let shifts=liftShifts.get(points)
  if(!shifts) {
    shifts=[]
    for(let i=1;i<points.length-1;i++) {
      if(points[i][4]!==points[i+1][4]) shifts.push(points[i][3])
    }
    liftShifts.set(points,shifts)
  }
  let gear=points[1][4],offset=0
  for(const stop of shifts) {
    const gap=dist-stop
    if(Math.abs(gap)<.12) {
      const t=Math.abs(gap)/.12
      dist=stop+gap*t*(2-t)
    }
    if(dist<=stop) break
    offset+=2*stop*gear
    gear=-gear
  }
  return {dist,roll:offset+gear*dist}
}

// Interpolate the shortest angle across the 0/360 seam.
function liftSample(points,distance) {
  const {dist,roll}=liftTravel(points,distance)
  let lo=1,hi=points.length-1
  while(lo<hi) {
    const mid=(lo+hi)>>1
    if(points[mid][3]<dist) lo=mid+1
    else hi=mid
  }
  const [x,y,a,l]=points[lo-1],[u,v,b,end,gear]=points[lo]
  const t=(dist-l)/(end-l)
  const delta=Math.atan2(Math.sin(b-a),Math.cos(b-a))
  const angle=a+delta*t,steer=Math.atan(gear*delta/(end-l))
  return {x:x+(u-x)*t,y:y+(v-y)*t,angle,steer,gear,index:lo,dist,roll}
}

// Back past the stand, then steer into its lane with the forks still clear.
// The loaded truck retraces the same arcs after backing out of the pallet.
function pickupPath() {
  let node={x:liftBay-liftAxle,y:liftLane,travel:0}
  const points=[[liftBay,liftLane,0,0,0]]
  const reverse=(heading,turn)=>liftMoves[heading].find(m=>m.gear===1&&m.turn===turn)
  for(const move of [...Array(6).fill(reverse(0,0)),reverse(0,-1),reverse(7,1)]) {
    liftEdge(node,move,false,null,points)
    node={x:node.x+move.x,y:node.y+move.y,travel:node.travel+move.length}
  }
  return points
}
const pickupCurve=pickupPath()
const pickupSweep=pickupCurve.map(([x,y,angle])=>({x,y,angle,loaded:true}))

// Short acceleration and braking ramps leave most of the approach at walking speed.
function liftPace(t,ramp) {
  const u=Math.min(t,1-t)
  const distance=(u<ramp?u*u/(2*ramp):u-ramp/2)/(1-ramp)
  return t<.5?distance:1-distance
}

// Approach and withdrawal share the same centreline. The pallet changes hands
// at rest, then rises vertically before the driver starts moving out.
function pickupPose(progress,loaded) {
  const returning=progress>.5
  const f=Math.min(progress,1-progress)
  const gear=returning?-1:1
  const smooth=t=>t*t*(3-2*t)
  const reach=loaded?.27+.22*smooth(Math.min(1,(progress-.5)/(.5-pickupSeated))):.27
  if(f<pickupAligned) {
    const distance=pickupCurve.at(-1)[3]*liftPace(Math.max(0,(f-pickupStart)/(pickupAligned-pickupStart)),.08)
    const pose=liftSample(pickupCurve,distance)
    return {...pose,loaded,gear,reach,d:1}
  }
  const t=liftPace(Math.min(1,(f-pickupAligned)/(pickupSeated-pickupAligned)),.08)
  const from=pickupCurve.at(-1)[0]
  return {x:from+(forkStop-from)*t,y:handoverLane,angle:0,loaded,d:1,gear:t===1?0:-gear,
    roll:pickupCurve.at(-1)[3]+(forkStop-from)*t,inserting:true,reach}
}

// In relay mode the forks reach the truck before the crane finishes lowering the load.
function forkProgress(lift,progress) {
  if(lift.hoist!=='relay'||progress<=pickupEnd) return progress
  return pickupEnd+(1-pickupEnd)*Math.min(1,(progress-pickupEnd)/(craneHandoff-pickupEnd))
}

function liftPosition(s,progress=s.lift.progress) {
  const origin=liftOrigin(s)
  const dock=shippingDock(s)
  if(s.lift.rear||s.lift.withdraw||!s.lift.progress&&rearDock(s,dock))
    return rearPose(s,dock,progress,s.lift.withdraw)
  if(s.lift.hoist==='direct') return {x:origin,y:liftLane,angle:0,d:0,loaded:false,gear:0,reach:.27}
  progress=forkProgress(s.lift,progress)
  const {route,handling}=s.lift
  const loaded=!!liftCargo(s)
  if(handling&&progress>=pickupStart&&progress<=pickupEnd) return pickupPose(progress,loaded)
  const toward=progress<.5
  const ramp=toward?origin:liftRamp(s)
  const span=handling?pickupStart:.5
  const d=liftPace((toward?progress:1-progress)/span,.08)
  const reach=(loaded?.49:.27)+(loaded?.11:.33)*(1-d)**8
  if(!route) return {x:ramp+d*(liftBay-ramp),y:liftLane,angle:0,d,loaded,reach,
    gear:Math.sign(liftBay-ramp)*(toward?1:-1)}
  const start=forkProgress(s.lift,route.start)
  const f=Math.min(1,Math.max(0,(progress-start)/((toward?span:1)-start)))
  const distance=route.points.at(-1)[3]*liftPace(f,.19)
  const pose={...liftSample(route.points,distance),d,loaded,reach}
  return pose
}

// When a building appears ahead during a turn, backtrack on the clear part
// of the previous arc to an aligned pose. Never snap to a newly planned route.
function liftDetour(s,pose,blocks) {
  const lift=s.lift,goal=lift.progress<.5?liftBay:liftRamp(s)
  const prefix=[[pose.x,pose.y,pose.angle,0,0]]
  let from=pose.x
  if(lift.route) {
    const path=lift.route.points
    for(let i=pose.index-1;i>=0;i--) {
      const [x,y,angle,distance]=path[i]
      if(pose.dist-distance>1e-6) {
        if(!liftClear({x,y,angle,loaded:pose.loaded},blocks)) return null
        prefix.push([x,y,angle,pose.dist-distance,-path[i+1][4]])
      }
      if(Math.abs(y-liftLane)<.001&&Math.cos(angle)>.999999) {
        from=x
        break
      }
    }
  }
  const path=findLiftPath(from,goal,pose.loaded,blocks)
  if(!path) return null
  const offset=prefix.at(-1)[3]
  for(const [x,y,angle,distance,gear] of path.slice(1)) prefix.push([x,y,angle,distance+offset,gear])
  return prefix.length>1?prefix:null
}

function planLift(s,pose,blocks) {
  const lift=s.lift
  const points=liftDetour(s,pose,blocks)
  if(!points) return false
  lift.route={start:lift.progress,points}
  return true
}

function liftBody(pose) {
  const c=Math.cos(pose.angle),v=Math.sin(pose.angle)
  return {x:pose.x-.54*c,y:pose.y-.54*v,w:1.28*Math.abs(c)+.52*Math.abs(v),d:1.28*Math.abs(v)+.52*Math.abs(c)}
}

function liftTraffic(s,pose,ahead) {
  const n=s.network
  if(!s.freight?.length&&!s.visit&&!s.rescue&&!s.purchase&&!s.incident&&!n.trips.length&&motionSeconds(s.time-s.lastReceipt)>4) return
  for(const vehicle of roadUsers(s,'shipment',false)) {
    if(liftOverlap(pose,vehicle,.09)||liftOverlap(ahead,vehicle,.09)) return vehicle
  }
}

// Leave the bay to a crane or an incoming lorry. The driver needs a clear path to the original stand.
function clearLiftBay(s,seconds) {
  const here=liftPosition(s)
  if(here.x<=liftHome||!employee(s,7)||employee(s,7).agent) return
  const ahead={...here,x:Math.max(liftHome,here.x-.35)}
  const next={...here,x:Math.max(liftHome,here.x-seconds*2.4)}
  if(liftClear(next,liftYard(s).blocks)&&!crossing(s,next,ahead)&&!liftTraffic(s,next,ahead)) s.lift.parkedX=next.x
}

function advanceLift(s,seconds,lot=dispatchLot(s)) {
  const lift=s.lift,yard=liftYard(s)

  // An inbound truck may have taken the shared dock since the last speed update.
  if(lift.targetDock===undefined) {
    const mode=loadingMode(s,lot),dock=shippingDock(s,lot)

    // The forklift cannot enter the crane berth. Use the existing departure and return clock.
    const trip=s.network.traffic?.shipment
    if(trip?.loading&&!shippingTruckReady(s)) return 0
    if(!mode&&portalBay(s,dock)) {
      if(trip?.loading) trip.delay=motionSeconds(s.time-trip.event)
      return 0
    }
    if(mode) lift.hoist=mode
    lift.targetDock=dock||0
    if(!lift.progress&&rearDock(s,lift.targetDock)) lift.rear=true
    s.liftSpeed=liftTripSpeed(s)
  }

  // A suspended pallet completes its stroke. Before pickup the operator can still hand off to the truck crew.
  if(lift.hoist&&!onHook(s)&&!craneDriver(s,lift.targetDock)) {
    // Continue on the same path even if the remaining time now belongs entirely to the forklift.
    lift.progress=lift.hoist==='direct'?0:forkProgress(lift,lift.progress)
    if(lift.route) lift.route.start=forkProgress(lift,lift.route.start)
    delete lift.hoist
    if(!lift.progress) delete lift.targetDock
    s.liftSpeed=liftTripSpeed(s)
    return lift.progress
  }
  if(lift.rolling&&lift.progress<.5&&(lift.hoist==='direct'||lift.progress>=pickupAligned)) return lift.progress
  if(lift.hoist==='direct') {
    clearLiftBay(s,seconds)
    delete lift.blocked
    delete lift.wait
    return Math.min(1,lift.progress+seconds/directSeconds)
  }

  // Preserve the position of older saves made while the driver was on the aisle.
  if(!lift.handling) {
    const convert=p=>p<.5?p*2*pickupStart:1-(1-p)*2*pickupStart
    if(lift.route) lift.route.start=convert(lift.route.start)
    lift.progress=convert(lift.progress)
    lift.handling=true
  }
  const here=liftPosition(s)
  const toward=lift.progress<.5
  const docking=lift.progress>=pickupStart&&lift.progress<pickupEnd
  const ramp=liftRamp(s)
  const goal=toward?liftBay:ramp
  const wait=blocker=>{
    lift.blocked=true
    lift.wait=(lift.wait||0)+seconds

    // Give crossing traffic time to clear before trying a longer way around.
    if(!lift.rear&&!docking&&blocker&&lift.wait>=1.2) {
      lift.wait=0
      const {x,y,w,d}=blocker
      const last=yard.obstruction
      if(last&&x===last.x&&y===last.y&&w===last.w&&d===last.d) return lift.progress
      yard.obstruction=blocker
      if(planLift(s,here,[...yard.blocks,{x,y,w:w+.08,d:d+.08}])) delete lift.blocked
    }
    return lift.progress
  }

  const cycle=liftCycle(s,shippingDock(s))
  if(lift.rear) {
    if(cycle.blocked) return wait()
    const {dist,park}=cycle.path
    const length=toward?park:dist
    const speed=s.liftSpeed/motorTime(liftModel(s))
    const seated=toward?lift.progress>=pickupSeated:lift.progress<1-pickupSeated
    const end=toward?(seated?.5:pickupSeated):(seated?1-pickupSeated:1)
    const rate=seated?1/9:pickupSeated*laneSpeed/length
    const next=Math.min(end,lift.progress+seconds*speed*rate)
    const pose=liftPosition(s,next),ahead=liftPosition(s,Math.min(end,next+.2*rate))
    const blocker=crossing(s,pose,ahead)||liftTraffic(s,pose,ahead)
    if(blocker) return wait(blocker)
    delete lift.blocked
    delete lift.wait
    return next
  }

  // The empty forklift starts at its last stop, even after the active dock changes.
  const bay=toward&&!docking?liftOrigin(s):ramp
  const paths=cycle.bay===bay?cycle:{clear:straightLift(bay,liftLane,liftBay,true,yard.blocks)}
  if(yard.blocked===goal) return wait()
  if(docking) {
    // Let a side pickup that is already approaching finish before entering its bay.
    const elapsed=sidePickup(s)?.elapsed
    if(lift.progress===pickupStart&&elapsed>0&&elapsed<8.2) return wait()

    // Do not back into a blocked exit. In a narrow bay wait for crossing traffic.
    if(!toward&&cycle.blocked) {
      yard.blocked=goal
      return wait()
    }
  } else if(yard.route!==lift.route||yard.goal!==goal) {
    if(lift.route) {
      const clear=lift.route.points.slice(here.index).every(([x,y,angle])=>liftClear({x,y,angle,loaded:here.loaded},yard.blocks))
      if(!clear&&!planLift(s,here,yard.blocks)) yard.blocked=goal
    } else if(!paths.clear) {
      if(lift.progress===(toward?0:pickupEnd)) {
        paths[goal]??=findLiftPath(here.x,goal,here.loaded,yard.blocks)
        if(paths[goal]) lift.route={start:lift.progress,points:paths[goal]}
        else yard.blocked=goal
      } else if(!planLift(s,here,yard.blocks)) yard.blocked=goal
    }
    yard.route=lift.route
    yard.goal=goal
    if(yard.blocked===goal) return wait()
  }
  const route=lift.route
  const end=docking?(toward?.5:pickupEnd):(toward?pickupStart:1)
  const rate=route?(end-route.start)/Math.max(.4,route.points.at(-1)[3]/1.63):docking?1/9:pickupStart*laneSpeed/Math.max(.25,Math.abs(bay-liftBay))
  const step=lift.progress+seconds*s.liftSpeed*rate/motorTime(liftModel(s))
  const next=step>=end-1e-10?end:step
  const pose=liftPosition(s,next)
  if(docking&&!liftClear(pose,yard.blocks)) return wait()

  // Brake early enough to leave room for steering around a stationary obstacle.
  const ahead=liftPosition(s,Math.min(end,next+(docking?.035:.62*rate)))
  const obstacle=crossing(s,pose,ahead)||liftTraffic(s,pose,ahead)
  if(obstacle) return wait(obstacle)
  yard.obstruction=null
  delete lift.blocked
  delete lift.wait
  if(lift.clearing&&!liftCargo(s)) delete lift.clearing
  if(next===end) delete lift.route
  if(next===1) {
    // Keep the actual stop when the next truck uses a different lane.
    if(ramp===forkBay(lift.dock)) delete lift.parkedX
    else lift.parkedX=ramp
  }
  return next
}

function validateLift(s,fail) {
  const lift=s.lift
  if(lift.hoist!==undefined&&(!['direct','relay'].includes(lift.hoist)||!lift.targetDock||!lift.progress||
     lift.hoist==='direct'&&lift.route)) fail()
  const valid=t=>Number.isFinite(t)&&t>=0
  if(lift.clock&&(!(lift.rear||lift.withdraw)||!valid(lift.clock.drive)||!valid(lift.clock.wait))) fail()
  for(const o of s.objects) if(o.type==='dock'&&o.lastTrip&&(!valid(o.lastTrip.drive)||!valid(o.lastTrip.wait))) fail()
  if(lift.rolling!==undefined&&(!Number.isFinite(lift.rolling)||lift.rolling<=0||lift.rolling>rollerSeconds)) fail()
  if(lift.rear!==undefined&&(lift.rear!==true||lift.hoist||!rearDock(s,lift.targetDock))) fail()
  if(lift.withdraw!==undefined) {
    const {dock,dist}=lift.withdraw||{}
    if(!Number.isInteger(dock)||dock<6||dock>13||!rearDock(s,dock)||!Number.isFinite(dist)||dist<=0||
       dist>rearApproach(dock).dist||dist<rearApproach(dock).park) fail()
    if(lift.rear?lift.targetDock!==dock||lift.progress<.5||!loadingUnits(s):lift.progress||loadingUnits(s)) fail()
  }
  if(lift.handling!==undefined&&lift.handling!==true) fail()
  if(lift.clearing!==undefined&&lift.clearing!==true) fail()
  if(lift.wait!==undefined&&(!Number.isFinite(lift.wait)||lift.wait<0)) fail()
  if(lift.parkedX!==undefined&&(!Number.isFinite(lift.parkedX)||lift.parkedX<liftHome||lift.parkedX>14.4)) fail()
  if(lift.targetDock!==undefined&&lift.targetDock!==0&&
     (!Number.isInteger(lift.targetDock)||lift.targetDock<6||lift.targetDock>13)) fail()
  if(!Number.isFinite(lift.progress)||lift.progress<0||lift.progress>=1||
     !Number.isInteger(lift.load)||lift.load<0||lift.load>(lift.hoist==='direct'?2*palletUnits:liftLimit(s))) fail()
  if(lift.route===undefined) return
  const {start,points}=lift.route||{}
  if(!Number.isFinite(start)||start<0||start>lift.progress||(start<.5)!==(lift.progress<.5)||
     !Array.isArray(points)||points.length<2||points.length>4096) fail()
  for(const [i,p] of points.entries()) {
    if(!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite)) fail()
    const [x,y,a,d,g]=p
    if(x<3||x>16||y<7||y>14||Math.abs(a)>8||d>300||
       (i?d<=points[i-1][3]||Math.abs(g)!==1:d!==0||g!==0)) fail()
  }
}
