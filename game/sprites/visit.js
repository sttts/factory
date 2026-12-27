'use strict'

function visitWalk(s,bay) {
  const m=mapOf(s),main=bay[0]===staffParking.x+staffParking.w/2
  const stairs=officeStairs(s),walk=[]
  let [x,y]=officeExit(s)
  if(!m.costs[cell(x,y)]) return null

  // Approach the driver's door around the bonnet, clear of the parking sign at the rear.
  const goals=main?[[14,7]]:[[15,11],[15,12],[15,10]]
  let best=65535,target
  for(const [a,b] of goals) {
    if(!m.costs[cell(a,b)]) continue
    const dist=flow(m,cell(a,b))
    const score=dist[cell(x,y)]
    if(score<best) {
      best=score
      target={dist,a,b}
    }
  }
  if(!target) return null
  const {dist,a,b}=target
  while(x!==a||y!==b) {
    const next=cardinal.find(([i,j])=>{
      const k=cell(x+i,y+j)
      return m.costs[k]&&dist[k]+m.costs[k]===dist[cell(x,y)]
    })
    if(!next||walk.length>235) return null
    x+=next[0]
    y+=next[1]
    walk.push([x+.5,y+.5,0])
  }
  const [u,v]=bay
  if(!main) walk.push([u-1.6,y+.5,0],[u-1.6,v+2.35,0],[u+.91,v+2.35,0])
  else walk.push([u+.91,y+.5,0])
  walk.push([u+.91,v+.04,0])
  return stairs.concat(walk)
}

// The shipyard receives visitors on the narrow quay. The southern plant faces the other street.
function visitGate(id) {
  const [a,b]=sites[id].gate
  if(id===9) return {bay:[a-9.68,20.36],door:[a-8.74,20.36,0],meet:[a-8.74,22.55,0],host:[a-9.89,22.55],vx:0,vy:1}
  if(id===3) return {bay:[a+.05,b-2.45],door:[a+.05,b-1.49,0],meet:[a-2.08,b-1.49,0],host:[a-1.95,b-2.84],vx:-1,vy:0}
  const end=id<=2?b-1.42:b-2.15

  // Keep the rear of a parked limousine clear of the cycle lane while it waits for a gap.
  return {bay:[a+4.1,b-.45],door:[a+3.2,b-.45,0],meet:[a+3.2,end,0],host:[a+2.06,end+.11],vx:0,vy:-1}
}

// Follow the public roads, changing lanes on the return trip. Drive through the actual side gate.
function visitRoad(id,bay,back) {
  const [a,b]=visitGate(id).bay,[x,y]=bay
  const main=x<16,vertical=back?18.22:16.76

  // Give the outbound turn room to straighten and keep the opposite bay approach off the cycle lane.
  const driveway=main?(back?11.38:11.62):13.86
  const road=[bay]
  road.push([x,driveway],[vertical,driveway])
  if(id===3) road.push([vertical,b])
  else {
    const lane=(a>vertical)!==back?17.22:15.79
    road.push([vertical,lane],[a,lane])
  }
  road.push([a,b])
  if(back) road.reverse()
  return road
}

// A rounded bend stays tangent to both straight legs, with a radius limited by the shorter leg.
function visitCurve(points) {
  const path=[points[0]]
  for(let i=1;i<points.length-1;i++) {
    const [x,y]=points[i],[px,py]=points[i-1],[nx,ny]=points[i+1]
    const before=Math.hypot(px-x,py-y),after=Math.hypot(nx-x,ny-y)
    const r=Math.min(1.34,.46*before,.46*after)
    if(!r) continue
    for(let k=0;k<=8;k++) {
      const t=k/8,u=r*(1-t)**2/before,v=r*t*t/after
      path.push([x+(px-x)*u+(nx-x)*v,y+(py-y)*u+(ny-y)*v])
    }
  }
  path.push(points.at(-1))
  return path
}

function visitPath(points) {
  let length=0
  const segments=[]
  for(let i=1;i<points.length;i++) {
    const [x,y,z=0]=points[i-1],[u,v,w=0]=points[i]
    const size=Math.hypot(u-x,v-y,w-z)
    if(!size) continue
    segments.push({x,y,z,vx:(u-x)/size,vy:(v-y)/size,vz:(w-z)/size,offset:length,size})
    length+=size
  }
  return {segments,length}
}

function visitSample(path,fraction) {
  const distance=path.length*Math.min(1,Math.max(0,fraction))
  const leg=path.segments.find(seg=>seg.offset+seg.size>=distance)||path.segments.at(-1)
  const {x,y,z,vx,vy,vz}=leg,d=distance-leg.offset
  return {x:x+vx*d,y:y+vy*d,z:z+vz*d,vx,vy,distance}
}

const visitCruisingSpeed=2.5,visitAcceleration=.1
function visitRoadTime(path) {
  // Use a steady street pace between the acceleration and braking sections.
  return path.length/(visitCruisingSpeed*(1-visitAcceleration))
}

function visitTrip(s,id) {
  const {x,y,w,d}=directorParking(s)
  const bay=[x+w/2,y+d/2],walk=visitWalk(s,bay)
  if(!walk) return null
  if(x===staffParking.x) {
    // Keep both tyre tracks clear between the parking space and the side gate.
    const m=mapOf(s)
    for(let i=x;i<x+w;i++) for(let j=y+d;j<12;j++) {
      if(!m.costs[cell(i,j)]) return null
    }
  }
  const gate=visitGate(id)
  const toCar=visitPath(walk).length/2.87+.6
  const road=visitRoadTime(visitPath(visitCurve(visitRoad(id,bay,false))))
  const toDoor=visitPath([gate.door,gate.meet]).length/1.94+.72
  return {bay,walk,toCar,road,toDoor,total:toCar+road+toDoor}
}

// The saved walking route is stable if production or a sale moves the car park during a meeting.
const visitPaths=new WeakMap()
function visitGeometry(s,v) {
  const cached=visitPaths.get(v)
  if(cached) return cached
  const park=directorParking(s),gate=visitGate(v.id)
  const bay=v.trip.bay||[park.x+park.w/2,park.y+park.d/2]

  // A pre-reception save may still carry the old, shorter staircase. Keep its saved
  // floor route and trip time while replacing the part above the foot of the stairs.
  const path=v.trip.walk||visitWalk(s,bay)
  const stairs=officeStairs(s)
  const [exitX,exitY]=stairs.at(-1)
  const atExit=path?.findIndex(([x,y,z])=>!z&&x===exitX&&y===exitY)
  const points=atExit>=0?stairs.concat(path.slice(atExit+1)):path
  const home=points&&visitPath(points)
  const geometry={
    home:home?.length?home:visitPath([...stairs,[bay[0]+.91,bay[1],0]]),
    near:{x:bay[0],y:bay[1],vx:0,vy:1},
    far:{x:gate.bay[0],y:gate.bay[1],vx:gate.vx,vy:gate.vy},
    reception:visitPath([gate.door,gate.meet]),
    out:visitPath(visitCurve(visitRoad(v.id,bay,false))),
    back:visitPath(visitCurve(visitRoad(v.id,bay,true))),
    gate
  }
  visitPaths.set(v,geometry)
  return geometry
}

// Keep a saved car at the same place on its route when applying the correct pace.
function updateVisitPace(s) {
  const v=s.visit
  if(!v) return
  const back=v.stage==='back'
  const {toCar,toDoor,road}=v.trip
  const geometry=visitGeometry(s,v)
  const duration=visitRoadTime(back?geometry.back:geometry.out)
  if(road===duration) return
  const start=back?toDoor:toCar
  const driven=Math.max(0,Math.min(road,v.elapsed-start))
  const total=toCar+duration+toDoor
  v.elapsed=v.stage==='meeting'?total:Math.min(total,v.elapsed+driven*(duration/road-1))
  v.trip.road=duration
  v.trip.total=total
}

// Short acceleration and braking lanes give constant cruising speed on the long runs.
function visitEase(f) {
  const a=visitAcceleration
  if(f>1-a) return 1-visitEase(1-f)
  return (f<a?f*f/(2*a):f-a*.5)/(1-a)
}

function visitWhere(s,time=s.visit?.elapsed) {
  const v=s.visit
  if(!v) return null
  const g=visitGeometry(s,v),back=v.stage==='back'
  const {toCar,road,toDoor,total}=v.trip
  const elapsed=v.stage==='meeting'?total:back?total-time:time
  const home=elapsed<toCar
  if(!home&&elapsed<toCar+road) {
    const f=(elapsed-toCar)/road
    const path=back?g.back:g.out
    const car=visitSample(path,visitEase(back?1-f:f))

    // Reverse out of the visitor bay and into the home space. The bonnet never flips at a stop.
    const reverse=back&&(car.distance<path.segments[0].size+.21||path.length-car.distance<path.segments.at(-1).size+.21)
    if(reverse) {
      car.vx*=-1
      car.vy*=-1
    }
    return {...car,car,stage:'road',reverse}
  }
  const path=home?g.home:g.reception
  const duration=home?toCar:toDoor
  const seconds=home?toCar-elapsed:elapsed-(toCar+road)
  const transfer=Math.min(duration*.48,.6)
  const progress=Math.max(0,(seconds-transfer)/(duration-transfer))
  const seat=Math.max(0,1-seconds/transfer)
  const stage=v.stage==='meeting'?'meeting':home?'toCar':'toDoor'
  const pos=visitSample(path,home?1-progress:progress)
  if(back) {
    pos.vx*=-1
    pos.vy*=-1
  }
  const car=home?g.near:g.far
  const slide=Math.min(1,seat*1.35)
  pos.x+=(car.x-pos.x)*slide
  pos.y+=(car.y-pos.y)*slide
  return {...pos,car,stage,seat}
}

// In the opposite view the same mudguards, glass and tyres carry a boot, red lights and a rear plate.
const visitPaint=[
  ['#fff2b0','#daa05e','#885335'],['#c2ffdf','#19b098','#07505a'],
  ['#ffefd0','#ac3538','#5a1926'],['#7ab5e0','#295981','#172740'],['#ffe6a4','#282436','#0e101d']
]
function visitTail(model) {
  const [trim,paint,dark]=visitPaint[model]
  const glass=gradient(0,-62,0,-12,'#273148','#698d9e','#b2dcdf')
  if(model<2) {
    coachwork('M-42 -36 Q-37 -49 -29 -54 Q-8 -50 9 -34 L3 -14 Q-22 -25 -42 -36Z',trim)
    coachwork('M-36 -38 L-29 -48 Q-12 -43 3 -32 L-2 -23 Z',glass,ink,1.3)
    line([-15,-42,-23,-30],'#ddf8ff97',2.4)
    coachwork('M-56 -10 Q-51 -31 -40 -35 L-1 -13 Q-15 -12 -27 14 Z',gradient(-28,-26,-55,4,trim,paint,dark),ink,1.3)
    for(let i=0;i<5;i++) line([-43-i,-27+i*3,-15-i,-11+i*3],dark,1.4)
    for(const [x,y] of [[-69,-12],[-26,12]]) {
      dot(x,y,7.5,dark,ink,1.2)
      rect(x-4,y-5,8,11,'#cc3032',ink,1,3)
      rect(x-3,y-4,6,3,'#ffb729',null,0,1.5)
      dot(x-2,y+2,1.8,'#ff9086',null)
    }
    numberPlate(-46,0)
    return
  }
  const length=model===2?59:model===3?67:75
  const side=model===2?28:31
  const p=(a,b,z)=>[a+b,(b-a)*carSlope-z]
  const seat=p(-15,-21,58)
  poly([...p(-length,-side,36),...p(-23,-24,39),...seat,...p(-9,20,59),...p(-23,25,38),
    ...p(-length,side,36)],gradient(-42,-39,-71,5,trim,dark,trim),ink,1.4)
  poly([...p(-26,-22,39),...p(-14,-18,56),...p(-14,17,56),...p(-26,22,39)],glass,ink,1.4)
  for(const u of [-12,11]) line([...p(-25,u,40),...p(-15,u+4,55)],'#dbffff91',2)
  local(...p(-length,0,0),()=>{
    ctx.transform(1,carSlope,0,1,0,0)
    rect(-side,-37,side*2,27,gradient(0,-37,0,-13,trim,paint,dark),ink,1.5,model===2?7:2)
    rect(-side-2,-14,2*side+5,6,carChrome(),ink,1.5,2)
    for(const a of [-1,1]) {
      rect(a*(side-6)-4,-32,8,16,'#bd2439',ink,1.2,2)
      rect(a*(side-6)-3,-31,6,5,'#ffb746',null,0,1)
      dot(a*(side-6)-1,-22,1.9,'#ff9586',null)
    }
    line([-13,-30,13,-30],trim,1.6)
  })
  numberPlate(...p(-length,0,21))
}

function visitWheel(u,v,angle) {
  local(u,v,()=>{
    ctx.transform(dx/unit,-.5,0,1,0,0)
    ctx.rotate(angle)
    for(let i=0;i<5;i++) {
      dot(5.8,0,1,'#34414a',null)
      ctx.rotate(Math.PI*.4)
    }
  })
}

// Halfway through a bend the roof remains visible. Project the same axles and body onto
// the horizontal or vertical road diagonal instead of rotating a flat profile on screen.
function visitBend(model,x,y,spin,era,night=0) {
  const [trim,mid,dark]=visitPaint[model],hatch=model<2,beetle=!era&&hatch
  const side=x*y<0,front=x>0
  const long=tourLength[model]*(side?Math.SQRT2:Math.SQRT2*carSlope)
  const half=tourWidth[model]*(side?Math.SQRT2*carSlope:Math.SQRT2)
  const glass=gradient(0,-68,0,2,'#203853','#518195','#bcf4f3')
  const paint=gradient(0,-63,0,13,mid,trim,mid,dark,mid)
  const chrome=model===4?gold[0]:'#e1eded'
  const high=hatch?58:56
  const radius=beetle?22:era===1?6:13
  oval(0,0,side?long:half,side?half+3:long,'#1c1a2955',null)
  if(side) {
    if(!front) ctx.scale(-1,1)
    const l=long,w=half,axle=tourAxle[model]*Math.SQRT2
    const rear=hatch?-57:-l+24
    const roof=hatch?-43:rear+23,post=era===3?4:14
    coachwork(`M${-l} -5 V${-w-19} Q${-l} ${-w-34} ${12-l} ${-w-34}
      H${l-14} Q${l} ${-w-34} ${l} ${-w-19} V-3 Z`,paint)
    line([35,-w-28,l-10,-w-28,l-3,-19],chrome,1.5)
    line([41,-19,l-7,-19],chrome,1.2)
    if(!hatch) line([rear-1,-50,17-l,-50,17-l,-16,rear-1,-16],dark,1.3)
    if(model===1&&era) rect(4-l,-52,5,39,dark,ink,1,2)
    coachwork(`M${-l} 2 Q${-l} -14 ${radius-l} -14 H${l-radius} Q${l} -14 ${l} -1
      V7 Q${l} 13 ${l-8} 13 H${8-l} Q${-l} 13 ${-l} 4Z`,gradient(0,-14,0,14,trim,mid,dark,mid))
    coachwork(`M${rear} -14 Q${roof-9} -43 ${roof} -43 L${post} -43 L40 -14Z`,trim)
    coachwork(`M${rear+8} -17 Q${roof-3} -39 ${roof+5} -39 H${post-3} L32 -17Z`,glass)
    line([-9,-39,-9,-17],ink,3.8)
    line([-5,-16,-5,9],ink,1)
    rect(-2,-9,10,2.4,chrome,ink,1,1)
    oval(4,-20,7,3.8,'#465263',ink,1)
    local(5,-27,()=>{ctx.scale(-.4,.4);directorHead(0)})
    line([13,-19,20,-21,23,-17],ink,1.9)
    line([roof+14,-37,roof+6,-20],'#f4fcff83',3.3)
    coachwork(`M${roof} -43 L${roof} -64 Q${roof} -74 ${roof+10} -74 H${post-7}
      Q${post} -74 ${post} -68 V-43Z`,gradient(0,-74,0,-43,mid,trim,era===3?dark:mid))
    if(era===3||model===1&&era) rect(roof+5,-70,post-roof-9,24,glass,ink,1,5)
    line([roof+6,-71,post-5,-71],chrome,1.3)
    coachwork(`M${post} -43 V-68 Q${post+16} -67 40 -51 V-14Z`,glass)
    line([post+4,-64,36,-49,36,-28],'#e8ffff9c',2)
    line([6-l,-5,l-5,-5],chrome,1.3)
    oval(27,-15,6,3,trim,ink,1.3)
    line([-axle+16,7,axle-16,7],chrome,1.4)
    for(const a of [-1,1]) local(a*axle,w-12,()=>{
      dot(0,-1.7,14,'#2e2e37',ink,2)
      dot(0,0,10,era?'#55555b':'#ffeece',ink,1.4)
      dot(0,0,8,carChrome(),ink,1)
      ctx.rotate(spin)
      for(let j=0;j<6;j++) {
        dot(0,5,1.4,ink,null)
        ctx.rotate(Math.PI/3)
      }
    })
    for(const i of [-1,1]) {
      rect(i*(l-6)-4,-8,8,7,i>0?'#fffbd8':'#fb4038',ink,1.2,3)
      rect(i*(l-6)-6,4,12,4,carChrome(),ink,1,2)
      if(night) vehicleLamp(i*(l-6),-4.5,night,i<0)
    }
    return
  }

  // At the end-on view separate the far deck, cabin, near glass and curved bumper.
  const w=half,l=long
  for(const a of [-1,1]) rect(a*(w-8)-7,l-37,14,31,'#292931',ink,1.7,5)
  rect(-w,-l-34,w*2,2*l+19,paint,ink,1.7,radius)
  rect(4-w,-l-32,2*w-8,2*l-6,gradient(-w,0,w,0,mid,trim,mid),ink,1.3,radius)
  coachwork(`M${4-w} -14 Q${7-w} -77 ${19-w} -77 H${w-19} Q${w-7} -77 ${w-4} -14Z`,trim)
  rect(11-w,-74,2*w-22,high-26,era===3?glass:paint,ink,1.4,radius*.55)
  coachwork(`M${10-w} -42 Q0 -47 ${w-10} -42 L${w-6} -15 Q0 -11 ${6-w} -15Z`,glass)
  for(const i of [-1,1]) {
    oval(i*13,-22,9,7,'#59453b',ink,1.3)
    oval(i*w,-18,6,3,trim,ink,1.3)
    line([i*(w-15),-11,i*(w-18),l-33],chrome,1.4)
  }
  if(front) local(12,-25,()=>{ctx.scale(.49,.49);directorHead(0)})
  line([-7,-40,-18,-17],'#f4fcff83',3)
  local(0,l-25,()=>{
    rect(-w,-10,2*w,23,gradient(0,-11,0,13,trim,mid,dark),ink,1.6,radius*.54)
    if(front) {
      rect(-14,-9,28,16,steel[1],ink,1.3,3)
      for(let a=-10;a<11;a+=4) line([a,-7,a,5],ink,1.4)
    }
    for(const a of [-1,1]) {
      const light=front?'#fff4aa':'#e83b32'
      if(era>=2) rect(a*(w-13)-8,-5,16,era===3?5:9,light,ink,1.5,2)
      else dot(a*(w-12),-1,6,light)
      if(night) vehicleLamp(a*(w-(era>=2?13:12)),-1,night,!front)
    }
    if(!front) line([6-w,-5,w-6,-5],era===3?'#eb2442':chrome,1.7)
    rect(-w,7,w*2,6,carChrome(),ink,1.2,3)
    rect(-11,5,22,9,'#fff5ce',ink,1.1,1)
    line([-7,9,7,9],ink,1.3)
  })
}

// The bonnet keeps its direction even when the director backs into a parking space.
function directorBeam(car,model,night) {
  roadLight(car.x,car.y,car.vx,car.vy,night,tourLength[model]*directorScale*unit/dx)
}

function directorLamps(model,era,rear,night) {
  if(!era&&model<2) {
    vehicleLamp(-69,-12,night,rear)
    vehicleLamp(-26,12,night,rear)
    return
  }
  let side=tourWidth[model]-8
  let height=era===1||rear||model===4?26:24
  if(!era) {
    side=rear?tourWidth[model]-6:model===2?21:22.5
    height=rear?24:27
  }
  for(const i of [-side,side]) vehicleLamp(...coachPoint(-tourLength[model],i,height),night,rear)
}

function visitCar(s,pose,sky,trip=s.visit) {
  const model=trip.car,era=directorEra(s,trip)
  const {x,y,vx,vy,distance}=pose.car
  const moving=pose.stage==='road'
  const spin=moving?distance*4.44*(pose.reverse?-1:1):0
  at(x,y,0,()=>{
    ctx.scale(directorScale,directorScale)
    if(Math.min(Math.abs(vx),Math.abs(vy))>.42) return visitBend(model,vx,vy,spin,era,moving?sky.night:0)
    if(Math.abs(vx)>Math.abs(vy)) ctx.scale(-1,1)
    const rear=vx+vy<0
    const length=[2.36,2.36,2.7,2.94,3.18][model]
    floor(0,0,0,()=>{
      rect(-34,-length*26,74,length*52+7,'#29212a33',null,0,16)
      rect(-32,-length*26,64,length*52,'#29212a59',null,0,14)
    })
    drawDirectorBody(model,motionTime(s),rear,era)
    if(moving) {
      const axle=tourAxle[model],b=tourWidth[model]
      for(const a of [!era&&model<2?-31:-axle,axle]) visitWheel(a+b,(b-a)*carSlope-12,spin)
      if(!rear) local(model<2?-11:-10,model<2?-34:-39,()=>{
        ctx.scale(.43,.43)
        directorHead(0)
        line([-11,5,5,9],'#cef5ff61',2.8)
      })
      if(sky.night) directorLamps(model,era,rear,sky.night)
    }
  })
}

// Opening the door is a separate foreground pass so that the passenger disappears into the cabin.
function visitCarDoor(pose,model) {
  const {x,y,vx}=pose.car
  const open=Math.sin(pose.seat*Math.PI)
  if(open<=.05) return
  at(x,y,0,()=>{
    ctx.scale(vx?-directorScale:directorScale,directorScale)
    const [trim,mid]=visitPaint[model]
    local(model<2?5:10,7,()=>{
      ctx.transform(1,-carSlope+open*1.12,0,1,0,0)
      poly([0,5,28,5,28,-33,10,-33,0,-20],mid)
      poly([3,-19,11,-31,25,-31,25,-19],'#8bced3c2',ink,1)
      line([1,-16,27,-16],trim,1.6)
      rect(18,-12,7,2,steel[0],ink,.85)
    })
  })
}

function inOffice(pose) {
  return pose?.stage==='toCar'&&pose.z>0
}

// The director keeps his office silhouette. A leather document case swings from the near wrist.
function visitDirector(s,pose,g,tier,feet) {
  const {x,y,z,stage,seat,distance}=pose
  if(seat>=.76) return
  const talk=stage==='meeting'
  const t=motionTime(s)
  const [u,v]=g.gate.host
  const facing=talk?Math.sign(u-x-v+y):Math.sign(pose.vx-pose.vy)||-1
  const stride=feet?.stride??distance*5.25
  const sway=talk?0:Math.sin(stride)
  const jacket=tier>=12?'#581a37':tier>=6?'#242b3f':tier>=2?'#645141':'#b49167'
  at(x,y,z,()=>{
    ctx.scale(-facing,1)
    if(!seat) oval(2,0,17,6,'#1c20314f',null)
    else {
      ctx.beginPath()
      ctx.rect(-40,-113,80,113-seat*51)
      ctx.clip()
    }
    const bob=Math.abs(sway)*2+Math.sin(t*3)*.74+seat*9
    for(const a of [-1,1]) {
      const lifted=feet?-feet[a][1]:talk?0:Math.max(0,a*Math.cos(stride))*5
      const foot=feet?-facing*feet[a][0]+2:a*5-a*sway*10.6
      limb([a*5,-24+bob,foot*.63-lifted*.7,-15-lifted,foot,-4-lifted],jacket,7.8)
      oval(foot-2,-3-lifted,6.4,3.3,'#49302a',ink,1.3)
      line([foot-6,-4-lifted,foot-4,-5-lifted],'#ffdd9e',.9)
    }
    local(0,-38+bob,()=>{
      const extend=talk?Math.sin(t*4)*4:sway*7
      limb([-9,-7,-15,2,-19+extend,talk?-4:7],jacket,8)
      oval(-19+extend,talk?-4:7,5,4,'#ffb480')
      if(tier>=11) jewel(-20+extend,talk?-4:7,t)
      oval(0,0,17.5,19,jacket,ink,2)
      poly([-12,-16,6,-16,-4,1],tier?'#fff5d5':'#e4d3b9',ink,1.2)
      poly([-6,-13,-2,-13,-1,-4,-4,-1,-7,-4],'#c52d2b',ink,1)
      for(const y of [5,11]) dot(-3,y,1.1,tier>=6?'#ffe986':ink,null)
      if(tier>=8) line([-4,7,1,11,8,7],'#f6c355',1.45)
      local(0,-23,()=>{
        ctx.rotate(.07*Math.sin(t*3))
        ctx.scale(.93,.93)
        directorHead(tier)
      })
      const hand=12-sway*6
      limb([11,-7,15,2,hand,10],jacket,7.5)
      local(hand,11,()=>{
        ctx.rotate(-sway*.135)
        rect(-3,0,7,5,null,ink,2.1,1)
        rect(-11,4,23,14,'#884c2e',ink,1.5,2)
        rect(-11,4,23,5,'#ce8243',ink,1.1,1)
        for(const a of [-6,6]) rect(a,8,2,4,gold[1],ink,.6)
      })
      oval(hand,10,4.6,4,'#ffb479',ink,1.4)
    })
  })
}

function receivingDirector(s,id) {
  if(s.visit?.id!==id) return false
  const pose=visitWhere(s),gate=visitGate(id)
  return pose.stage==='meeting'||pose.stage==='toDoor'||
    pose.stage==='road'&&Math.hypot(pose.car.x-gate.bay[0],pose.car.y-gate.bay[1])<7
}

// The frontmost roller shutter of a cutaway workshop belongs to the same depth layer as its roof.
function receptionDepth(id,x,y) {
  if(id<=3||id===9) return x+y
  const [a,b]=worksOrigin(id)
  return Math.max(a+b+13.15,x+y)
}

function visitReception(s,g,enqueue) {
  const v=s.visit,site=siteAt(s,v.id)
  const {host,meet,door}=g.gate
  const [x,y]=host
  if(!inDistrictView(x,y,270)) return
  const [a,b]=meet,[u,w]=door
  const look=v.kind==='boss'?site.look:(site.look+(v.kind==='buy'?2:5))%crew.length
  if(v.id===9) {
    // The crane occupies the entire loading quay. Receive guests at the west end of its promenade.
    tile(x-1,18,0,3.55,5.25,'#d7c8aa','#a59074',1.5)
    tile(x-.79,18,.01,1.7,3.54,'#8a8b8c','#fff0bd',1.7)
    for(let i=0;i<5;i++) tile(x-.87,21.64+i*.29,.016,3.42,.28,wood[0],wood[2],.9)
  }
  if(v.carpet) {
    // Brass ropes protect the outer edge, leaving space on the inside for the door to swing.
    const left=Math.min(a,u)-.4,top=Math.min(b,w)-.4
    const width=Math.abs(a-u)+.8,depth=Math.abs(b-w)+.8
    const side=v.id===3
    const draw=()=>{
      tile(left,top,.025,width,depth,'#98203b','#5b202c',2)
      tile(left+.04,top+.04,.03,width-.08,depth-.08,'#df3043','#ffc847',2)
      tile(left+.11,top+.11,.032,width-.22,depth-.22,null,'#ffb547',1.2)
      for(let j=0;j<7;j++) {
        const d=.12+j*.09
        const ends=side?[left,top+d,left-.09,top+d]:[left+d,top,left+d,top-.09]
        line([...iso(ends[0],ends[1],.036),...iso(ends[2],ends[3],.036)],'#efb63b',1.7)
      }
    }
    if(v.id>=4&&v.id!==9) enqueue(receptionDepth(v.id,a,b)-.06,draw)
    else draw()
    for(let i=0;i<3;i++) {
      const p=side?left+.14+i*(width-.28)/2:left+width
      const q=side?top+depth:top+.14+i*(depth-.28)/2
      enqueue(receptionDepth(v.id,p,q)+.2,()=>{
        if(i!==2) {
          const du=side?(width-.28)/2:0,dv=side?0:(depth-.28)/2
          limb([...iso(p,q,.52),...iso(p+du*.5,q+dv*.5,.35),...iso(p+du,q+dv,.52)],'#c73244',2.4)
        }
        at(p,q,0,()=>{
          oval(0,0,6,3,gold[1],ink,1.1)
          limb([0,0,0,-26],gold[1],2.3)
          dot(0,-27,4.2,gold[1],ink,1)
          dot(-1,-28,1.35,gold[0],null)
        })
      })
    }
  }
  enqueue(receptionDepth(v.id,x,y)+.12,()=>{
    const facing=Math.sign(a-x-b+y)||1
    person(look,x,y,motionTime(s),facing,v.stage==='meeting'?'talk':'notes')
  })
}

function drawVisit(s,enqueue,sky) {
  const pose=visitWhere(s)
  if(!pose) return
  const v=s.visit,g=visitGeometry(s,v),car=pose.car
  if(v.roadRecovery&&pose.stage==='road') return
  const info='Geschäftsbesuch · '+siteAt(s,v.id).name
  const destination=pose.stage==='meeting'||pose.stage==='toDoor'
  if(receivingDirector(s,v.id)) visitReception(s,g,enqueue)
  if(sky.night&&pose.stage==='road'&&inDistrictView(car.x,car.y,205)) directorBeam(car,v.car,sky.night)
  if(!v.roadRecovery&&inDistrictView(car.x,car.y,156)) enqueue(directorDepth(car.x,car.y)+.03,()=>{
    visitCar(s,pose,sky)
    hitBox('visit',car.x,car.y,-.63,116,112,info,'Dienstwagen · '+directorBadge(directorCars[v.car],directorEra(s,v)).name)
  })
  if(pose.stage==='road'||!inDistrictView(pose.x,pose.y,134)) return
  const {x,y,z}=pose
  const upstairs=inOffice(pose)
  const depth=upstairs?officeDepth(s.fittings[0]):Math.max(destination?receptionDepth(v.id,x,y):x+y,pose.seat?car.x+car.y+.14:-Infinity)
  enqueue(depth+.07,()=>{
    if(!upstairs) visitDirector(s,pose,g,officeStatus(s).tier)
    if(pose.seat) visitCarDoor(pose,v.car)
    if(pose.seat<.65) hitBox('visit',x,y,z-.12,47,90,info,visitRoles[v.kind])
  })
}
