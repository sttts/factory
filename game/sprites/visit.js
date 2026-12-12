'use strict'

// Leave the office through its east door, follow the nine treads, then use the staff's distance field.
function visitWalk(s,bay) {
  const m=mapOf(s),main=bay[0]===staffParking.x+staffParking.w/2
  const stairs=[[7.43,1.29,2.22],[8.79,1.38,2.22],[9.54,.59,2.18]]
  for(let i=1;i<9;i++) stairs.push([9.54,.59+.35*i,2.18-i*.234])
  stairs.push([9.54,3.69,0],[9.5,4.5,0])
  const walk=[]
  let [x,y]=officeExit(s)
  for(const step of stairs) {
    step[0]+=x-9
    step[1]+=y-4
  }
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
  if(id===9) return {bay:[a-9.68,19.86],door:[a-8.74,19.86,0],meet:[a-8.74,22.55,0],host:[a-9.89,22.55],vx:0,vy:1}
  if(id===3) return {bay:[a+.05,b-.44],door:[a+.05,b+.52,0],meet:[a-2.08,b+.52,0],host:[a-1.95,b-.83],vx:-1,vy:0}
  const end=id<=2?b-1.42:b-2.15
  return {bay:[a-.43,b+.32],door:[a+.47,b+.32,0],meet:[a+.47,end,0],host:[a-.67,end+.11],vx:0,vy:-1}
}

// Follow the public roads, changing lanes on the return trip. Drive through the actual side gate.
function visitRoad(id,bay,back) {
  const [a,b]=visitGate(id).bay,[x,y]=bay
  const main=x<16,vertical=back?18.22:16.76
  const road=[bay]
  if(main) road.push([x,11.38],[vertical,11.38])
  else road.push([x,14.24],[vertical,14.24])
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
  const road=visitPath(visitCurve(visitRoad(id,bay,false))).length/5.75+.91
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
  const points=v.trip.walk||visitWalk(s,bay)
  const home=points&&visitPath(points)
  const geometry={
    home:home?.length?home:visitPath([[7.43,1.29,2.22],[9.54,.59,2.18],[9.5,4.5,0],[bay[0]+.91,bay[1],0]]),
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

// Short acceleration and braking lanes give constant cruising speed on the long runs.
function visitEase(f) {
  const a=.1
  if(f>1-a) return 1-visitEase(1-f)
  return (f<a?f*f/(2*a):f-a*.5)/(1-a)
}

function visitWhere(s) {
  const v=s.visit
  if(!v) return null
  const g=visitGeometry(s,v),back=v.stage==='back'
  const {toCar,road,toDoor,total}=v.trip
  const elapsed=v.stage==='meeting'?total:back?total-v.elapsed:v.elapsed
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

function visitLaneClear(s,x,y) {
  const v=s.visit
  if(!v) return true
  const g=visitGeometry(s,v)
  if(g.elapsed!==v.elapsed||g.stage!==v.stage) {
    g.elapsed=v.elapsed
    g.stage=v.stage
    g.car=visitWhere(s).car
  }
  return Math.hypot(x-g.car.x,y-g.car.y)>2.47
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

// Crossing a bend brings either the flank or the entire grille into view for a few frames.
function visitBend(model,x,y,spin) {
  const [trim,mid,dark]=visitPaint[model],beetle=model<2
  const long=[55,55,67,77,86][model]
  const gloss=gradient(0,-40,0,-7,trim,mid,dark)
  const glass=gradient(0,-59,0,-36,'#233348','#9ad6dc')
  const side=x*y<0
  oval(0,0,side?long:41,side?13:long*.57,'#1c1a2955',null)
  if(side) {
    if(x<0) ctx.scale(-1,1)
    rect(-long,-36,2*long,27,gloss,ink,1.8,beetle?15:5)
    coachwork('M-45 -34 Q-22 -80 19 -54 L38 -34Z',trim)
    poly([-33,-37,-20,-53,13,-53,30,-37],glass)
    line([-6,-53,-6,-37],trim,3.8)
    line([-long+4,-28,long-4,-28],trim,1.6)
    for(const a of [-1,1]) local(a*(long-19),-12,()=>{
      dot(0,0,12,'#292629')
      dot(0,0,8,model?'#fff5cd':'#514c4c',ink,1)
      dot(0,0,6,carChrome(),ink,1)
      ctx.rotate(spin)
      line([-3,0,3,0],ink,1)
    })
    dot(long-4,-22,4,'#fff4bd')
    rect(-long-1,-27,6,11,'#f43b3b',ink,1,2)
    return
  }
  const front=x>0
  for(const a of [-1,1]) rect(a*27-5,long*.52-22,10,22,'#2b2b32',ink,1,3)
  rect(-35,-long*.58-28,70,long*.99,gloss,ink,1.7,beetle?24:7)
  rect(-31,-long*.48-35,62,long*.59,trim,ink,1.5,beetle?20:5)
  rect(-28,-42,56,28,glass,ink,1.4,6)
  line([-18,-20,-6,-39],'#d2f3f777',3.3)
  const h=long*.48
  rect(-35,-13,70,h+2,gloss,ink,1.8,beetle?12:5)
  for(const a of [-1,1]) dot(a*25,h-24,6,front?'#fff4aa':'#e83b32')
  if(front) {
    rect(-13,h-32,26,17,steel[1],ink,1,2)
    for(let a=-10;a<11;a+=4) line([a,h-30,a,h-18],ink,1.1)
  }
  rect(-36,h-16,72,5,carChrome(),ink,1.2,2)
}

function visitCar(s,pose,sky) {
  const {x,y,vx,vy,distance}=pose.car
  const model=s.visit.car,moving=pose.stage==='road'
  const spin=moving?distance*4.44*(pose.reverse?-1:1):0
  at(x,y,0,()=>{
    ctx.scale(.9,.9)
    if(Math.min(Math.abs(vx),Math.abs(vy))>.42) return visitBend(model,vx,vy,spin)
    if(Math.abs(vx)>Math.abs(vy)) ctx.scale(-1,1)
    const rear=vx+vy<0
    const length=[2.36,2.36,2.7,2.94,3.18][model]
    floor(0,0,0,()=>{
      rect(-34,-length*26,74,length*52+7,'#29212a33',null,0,16)
      rect(-32,-length*26,64,length*52,'#29212a59',null,0,14)
    })
    directorSprite(directorCars[model])
    if(rear) cached('tail-'+model,-114,-98,228,160,()=>visitTail(model),2)
    if(model===4) {
      if(rear) local(167,-59,()=>directorPennant(-motionTime(s)))
      else directorPennant(motionTime(s))
    }
    if(moving) {
      const axle=[34,34,39,47,55][model],b=[27,27,28,31,31][model]
      for(const a of [model<2?-31:-axle,axle]) visitWheel(a+b,(b-a)*carSlope-12,spin)
      if(!rear) local(model<2?-11:-10,model<2?-34:-39,()=>{
        ctx.scale(.43,.43)
        directorHead(0)
        line([-11,5,5,9],'#cef5ff61',2.8)
      })
      if(sky.night>.1&&!rear) {
        const a=[51,51,59,67,75][model]
        for(const i of [-1,1]) local(-a+i*21,(a+i*21)*carSlope-24,()=>{
          ctx.globalAlpha=sky.night*.6
          dot(0,0,10,'#fff6a774',null)
          poly([-2,1,-17,32,-62,7],'#ffe89761',null)
        })
      }
    }
  })
}

// Opening the door is a separate foreground pass so that the passenger disappears into the cabin.
function visitCarDoor(pose,model) {
  const {x,y,vx}=pose.car
  const open=Math.sin(pose.seat*Math.PI)
  if(open<=.05) return
  at(x,y,0,()=>{
    ctx.scale(vx?-.9:.9,.9)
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

function atDirectorDesk(pose) {
  return pose?.stage==='toCar'&&pose.x<9.09&&pose.z>1.9
}

// The director keeps his office silhouette. A leather document case swings from the near wrist.
function visitDirector(s,pose,g,tier) {
  const {x,y,z,stage,seat,distance}=pose
  if(seat>=.76) return
  const talk=stage==='meeting'
  const t=motionTime(s)
  const [u,v]=g.gate.host
  const facing=talk?Math.sign(u-x-v+y):Math.sign(pose.vx-pose.vy)||-1
  const stride=distance*5.25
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
      const lifted=talk?0:Math.max(0,a*Math.cos(stride))*5
      const foot=a*5-a*sway*10.6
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
  const v=s.visit,site=sites[v.id]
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
  const info='Geschäftsbesuch · '+sites[v.id].name
  const destination=pose.stage==='meeting'||pose.stage==='toDoor'
  if(receivingDirector(s,v.id)) visitReception(s,g,enqueue)
  if(inDistrictView(car.x,car.y,156)) enqueue(car.x+car.y+.03,()=>{
    visitCar(s,pose,sky)
    hitBox('visit',car.x,car.y,-.63,116,112,info,'Dienstwagen · '+directorCars[v.car].name)
  })
  if(pose.stage==='road'||!inDistrictView(pose.x,pose.y,134)) return
  const {x,y,z}=pose
  const upstairs=pose.stage==='toCar'&&x<=10&&y<4
  const depth=upstairs?12.01:Math.max(destination?receptionDepth(v.id,x,y):x+y,pose.seat?car.x+car.y+.14:-Infinity)
  enqueue(depth+.07,()=>{
    if(!atDirectorDesk(pose)) visitDirector(s,pose,g,officeStatus(s).tier)
    if(upstairs&&x>9.14) {
      // Return the near handrail to the foreground after painting the descending figure.
      line([...iso(10,.4,2.82),...iso(10,3.2,.948)],ink,4)
      line([...iso(10,.4,2.84),...iso(10,3.2,.968)],'#d9dbcc',1.6)
    }
    if(pose.seat) visitCarDoor(pose,v.car)
    if(pose.seat<.65) hitBox('visit',x,y,z-.12,47,90,info,visitRoles[v.kind])
  })
}
