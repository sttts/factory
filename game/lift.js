'use strict'

// The fork carriage points along local -X. Only the rear wheels steer, so turns
// follow the front axle and the counterweight swings out behind it.
const liftBay=10.77,liftLane=10.73,liftAxle=.55,liftHome=5.52
const trolleyStand=[10,9]
const liftTurn=Math.PI/4
function liftRamp(s) {
  const dock=shippingDock(s)
  return dock?dock+1.4:liftHome
}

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
  return overlaps(-.12,.86,.52)||overlaps(-1.39,.43,p.loaded?.42:.29)
}

// Fences occupy the rail down the middle of their tile, leaving room alongside it.
function liftBlock(o,x,y) {
  const rail=o?.type==='fence'
  return {x:x+.5,y:y+.5,w:rail&&o.rot?.07:.5,d:rail&&!o.rot?.07:.5}
}

// Keep the two handovers and the current vehicle clear. Allow layout changes
// between them, including building a new barrier while the driver is en route.
function blocksLift(s,o,x,y) {
  if(y<8||x<3||o.raised||['hall','path','road','dock','gate'].includes(o.type)) return false
  const b=liftBlock(o,x,y)
  const stop=x=>liftOverlap({x,y:liftLane,angle:0,loaded:true},b,.025)
  return roadOverlap(liftTrolley(0),b)||stop(liftHome)||stop(liftBay)||stop(liftRamp(s))||liftOverlap(liftPosition(s),b,.025)
}

// The dispatcher holds the trolley next to the lane until the forks line up.
function liftTrolley(progress) {
  const approach=Math.max(0,1-Math.abs(progress-.5)/.08)
  const t=approach*approach*(3-2*approach)
  const [x,y]=trolleyStand
  return {x:x+.5-1.1*Math.min(1,2*t),y:y+.5+1.23*Math.max(0,2*t-1),w:.41,d:.41}
}

// Paths and docks are driveable. The trolley has its own smaller footprint.
function liftYard(s) {
  const m=mapOf(s)
  if(m.yard) return m.yard

  // The fork tips reach into the rear of the dispatch truck, never through it.
  const blocks=[liftTrolley(0),{x:2.6,y:11.5,w:1,d:2}]
  for(let x=3;x<16;x++) for(let y=7;y<=14;y++) {
    if(m.costs[cell(x,y)]) continue
    const o=s.objects.find(o=>!o.raised&&!['hall','path','road'].includes(o.type)&&onMap(o,x,y))
    const bay=x===9&&y===10||cell(x,y)===cell(...trolleyStand)||x===3&&(y===10||y===11)
    if(o?.type==='dock'||!o&&bay) continue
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
    if(!points&&!liftClear({x,y,angle,loaded},blocks,.04)) return false
    if(points) points.push([x,y,angle,node.travel+t,move.gear])
  }
  return true
}
function straightLift(x,y,end,loaded,blocks) {
  const steps=Math.max(1,Math.ceil(Math.abs(end-x)/.1))
  for(let i=0;i<=steps;i++) if(!liftClear({x:x+(end-x)*i/steps,y,angle:0,loaded},blocks)) return false
  return true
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

// Interpolate the shortest angle across the 0/360 seam and ease into the two
// pallet stops without changing calendar speed.
function liftPosition(s,progress=s.lift.progress) {
  const d=(1-Math.cos(2*Math.PI*progress))*.5
  const loaded=!!s.lift.load,ramp=liftRamp(s)
  const route=s.lift.route
  if(!route) return {x:ramp+d*(liftBay-ramp),y:liftLane,angle:0,d,loaded,
    gear:Math.sign(liftBay-ramp)*(progress<.5?1:-1)}
  const {points,start}=route
  const f=Math.min(1,Math.max(0,(progress-start)/((start<.5?.5:1)-start)))
  const {dist,roll}=liftTravel(points,points.at(-1)[3]*(1-Math.cos(Math.PI*f))*.5)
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
  return {x:x+(u-x)*t,y:y+(v-y)*t,angle,steer,d,loaded,gear,index:lo,dist,roll}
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

function advanceLift(s,seconds) {
  const lift=s.lift,yard=liftYard(s)
  lift.targetDock??=shippingDock(s)||0
  const here=liftPosition(s)
  const toward=lift.progress<.5
  const ramp=liftRamp(s)
  const goal=toward?liftBay:ramp
  const wait=blocker=>{
    lift.blocked=true
    lift.wait=(lift.wait||0)+seconds

    // Give crossing traffic time to clear before trying a longer way around.
    if(blocker&&lift.wait>=1.2) {
      lift.wait=0
      const {x,y,w,d}=blocker
      const last=yard.obstruction
      if(last&&x===last.x&&y===last.y&&w===last.w&&d===last.d) return lift.progress
      yard.obstruction=blocker
      if(planLift(s,here,[...yard.blocks,{x,y,w:w+.08,d:d+.08}])) delete lift.blocked
    }
    return lift.progress
  }

  // Reuse static detours across pallet runs. A new layout replaces the yard cache.
  if(!yard.routes.has(ramp)) yard.routes.set(ramp,{clear:straightLift(ramp,liftLane,liftBay,true,yard.blocks)})
  const paths=yard.routes.get(ramp)
  if(yard.blocked===goal) return wait()
  if(yard.route!==lift.route||yard.goal!==goal) {
    if(lift.route) {
      const clear=lift.route.points.slice(here.index).every(([x,y,angle])=>liftClear({x,y,angle,loaded:here.loaded},yard.blocks))
      if(!clear&&!planLift(s,here,yard.blocks)) yard.blocked=goal
    } else if(!paths.clear) {
      if(lift.progress===(toward?0:.5)) {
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
  const end=toward?.5:1,span=route?end-route.start:.5
  const duration=route?Math.max(.4,route.points.at(-1)[3]/1.12):4.5
  const step=lift.progress+seconds*s.liftSpeed*span/duration
  const next=step>=end-1e-10?end:step
  const pose=liftPosition(s,next)

  // Brake early enough to leave room for steering around a stationary obstacle.
  const ahead=liftPosition(s,Math.min(end,next+.62*span/duration))
  const obstacle=crossing(s,pose,ahead)||liftTraffic(s,pose,ahead)
  if(obstacle) return wait(obstacle)
  yard.obstruction=null
  delete lift.blocked
  delete lift.wait
  if(next===end) delete lift.route
  if(next===1) delete lift.targetDock
  return next
}

function validateLift(lift,fail) {
  if(lift.wait!==undefined&&(!Number.isFinite(lift.wait)||lift.wait<0)) fail()
  if(lift.targetDock!==undefined&&lift.targetDock!==0&&
     (!Number.isInteger(lift.targetDock)||lift.targetDock<6||lift.targetDock>13)) fail()
  if(!Number.isFinite(lift.progress)||lift.progress<0||lift.progress>=1||
     !Number.isInteger(lift.load)||lift.load<0||lift.load>12) fail()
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
