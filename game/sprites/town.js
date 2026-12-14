'use strict'

// The town hall shares its sandstone, roof slates and window trim with local villas.
const copper=['#a2dcbd','#3f9085','#23606a']

// The front steps stay in one place as the council acquires offices, a clock and two turrets.
const councilPlans=hallGrades.map(({car},level)=>{
  const width=[3.9,3.9,4.85,5.54,6.35,6.76][level]
  const eaves=[2.19,2.19,3.22,3.55,3.55,3.9][level]
  const back=[1.12,1.12,.62,.2,.2,.2][level],front=4
  const ridge=eaves+(level<2?.98:1.28),clock=level>=3
  const mast=clock?[3.25,2.63,8.27]:[3.25,(back+front)/2,ridge]
  const lamps=car===undefined?[[1.73,7.05],[4.76,7.05]]:[[.1,4.9],[7.3,5.35]]
  return {x:3.25-width/2,back,width,front,eaves,ridge,clock,mast,lamps,style:[1,1,2,4,4,5][level]}
})
const councilBay={x:4.56,y:5.95,w:4.18,d:2.04}

// A boarded window, cracked plaster and weeds survive until contributions resume.
function neglectedHall(plan) {
  face(plan.x,4.01,plan.eaves,1,()=>{
    poly([0,5,21,6,9,24,16,29,6,54,0,57],'#c28e5a',null)
    line([7,3,14,9,9,22,17,28,12,39,20,47],'#6f523c',1.8)
    line([17,28,23,26,29,33],'#6f523c',1.4)
    for(const angle of [-.29,.21]) local(31,43,()=>{
      ctx.rotate(angle)
      rect(-26,-6,52,12,'#946340',ink,1.3,1)
      line([-24,-3,25,-3],'#dfae6c',1.6)
      line([-19,2,17,1],'#724123',1.2)
      for(const x of [-21,21]) dot(x,0,1.6,steel[0],ink,.85)
    })
    for(let i=0;i<24;i++) {
      const x=181-i*.67+7*Math.sin(i*1.6),y=95-i*2.7
      oval(x,y,5,3.8,i%2?'#7a8d39':'#476a35','#415434',.9)
      line([x-3,y+1,x+1,y-1],'#bdc974',1)
    }
  })
  for(const [x,y] of [[.45,7],[1.45,4.24],[4.3,7.6],[6.26,5.45]]) at(x,y,.04,()=>{
    oval(0,0,12,5,'#67574163',null)
    for(let i=-2;i<=2;i++) line([0,0,i*3,-9+i*i],i%2?'#6c8130':'#b8a333',2.2)
  })
}

// Enamelled banners on the council wing carry the same colours as the roof pennant.
function councilBanners(plan) {
  for(const u of [2.03,4.47]) face(u,4.05,plan.eaves-.13,1,()=>{
    line([-12,0,12,0],ink,4)
    line([-12,0,12,0],gold[1],1.7)
    poly([-9,1,9,1,9,67,0,77,-9,67],gradient(-9,0,9,0,'#8d2527','#e54133','#aa2e25'),ink,1.1)
    poly([-8,16,8,16,8,23,-8,23],'#fff4cd',null)
    dot(0,19.5,5.6,gold[1],ink,1)
    line([-8,63,0,71,8,63],gold[0],2.2)
  })
}

function clockFaces(draw) {
  for(const side of [1,-1]) face(side===1?2.42:4.08,3.46,5.57,side,()=>local(40,0,draw))
}

function townSquare(winter,level) {
  tile(-1.25,-.65,0,9,8.75,winter?'#c4debf':'#8aba62','#52753b',2)
  for(let i=0;i<9;i++) for(let j=0;j<4;j++) {
    tile(i-1.25,4+j,.01,1,1,(i+j)%2?'#e1ccac':'#f2dfc0','#a88f72',.85)
  }
  for(const v of [.38,2.1,3.8]) estateTree(-.7,v,76+v*5,winter)
  const plan=councilPlans[level]
  estateBuilding(plan.style,plan)
  if(level===0) neglectedHall(plan)
  if(level>=4) councilBanners(plan)
  for(const v of [.38,2.1,3.8]) estateTree(7.21,v,76+v*5,winter)

  // A reserved bay opens directly onto the street. The pedestrian route stays behind it.
  if(plan.clock) {
    const {x,y,w,d}=councilBay
    tile(-1.22,y,.02,x+1.22,d,'#b8ab94','#f4e3bf',1.8)
    tile(x,y,.02,w,d,'#a69b85','#fff9d8',3)
    tile(x+w-.22,y+.09,.03,.1,d-.18,gold[1],null)
    councilClock(level)
  } else if(level) {
    for(const u of [.25,5.2]) councilBed(u)
  }
  at(...plan.mast,councilMast)
}

function councilBed(u) {
  block(u,6.65,0,1.25,.84,.18,estateStone)
  at(0,0,.18,()=>estateRoses(u+.08,6.72,1.08,.67,162))
}

function councilMast() {
  line([0,2,0,-52],ink,3)
  dot(0,0,6,gold[1])
  dot(0,-53,3.4,gold[1])
}

function councilClock(level) {
  // The clock tower rises through the ridge. Sloping copper panels meet at the finial.
  block(2.42,1.8,4,1.66,1.66,2.38,estateStone)
  for(const z of [4.85,6.23]) block(2.32,1.7,z,1.86,1.86,.14,estateStone)
  clockFaces(()=>{
    // Louvered belfry openings beneath the clock, flanked by dressed limestone quoins.
    for(const x of [-24,0,24]) {
      rect(x-8,43,16,26,'#2b4240',ink,1.7,7)
      for(let y=48;y<=64;y+=4) line([x-6,y,x+6,y],copper[1],1.8)
      rect(x-10,68,20,3,estateStone[0],ink,1)
    }
    for(const side of [-1,1]) for(let i=0;i<7;i++) {
      const w=i%2?7:5
      rect(side<0?-40:40-w,-31+i*9,w,9,estateStone[0],'#966d4c',.85)
    }
    dot(0,0,31,'#af7342',ink,2)
    dot(0,0,28,'#fff2c6',ink,1.6)
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6,x=Math.cos(a),y=Math.sin(a)
      line([x*21,y*21,x*25,y*25],ink,i%3?1.6:3)
      if(i%3===0) dot(x*29.5,y*29.5,2.3,gold[1],ink,.85)
    }
  })
  const crown=level===5?gold:copper
  const apex=iso(...councilPlans[level].mast)
  for(const side of [1,-1]) {
    const other=side===1?iso(2.21,3.67,6.38):iso(4.29,1.59,6.38)
    const corner=iso(4.29,3.67,6.38)
    poly([...apex,...other,...corner],crown[side===1?1:2],ink,2)
    for(let j=1;j<=4;j++) {
      const mix=(v,k)=>v*(1-j/5)+corner[k]*j/5
      line([...apex,...other.map(mix)],crown[0],1.2)
    }
  }
  for(const [x,y] of [[2.21,3.67],[4.29,3.67],[4.29,1.59]]) at(x,y,6.38,()=>{
    poly([-5,0,0,-21,5,0,0,3],copper[2],ink,1.4)
    dot(0,-17,3.3,gold[1],ink,1.2)
  })
}

function townLights(lamps) {
  for(const [u,v] of lamps) {
    block(u-.15,v-.15,0,.32,.32,.35,estateStone)
    block(u-.055,v-.05,.35,.12,.12,1.53,darkSteel)
    at(u,v,1.88,()=>{
      poly([-9,-20,9,-20,6,0,-6,0],'#fff4af',ink,1.8)
      line([0,-20,0,0],ink,1.3)
      poly([-12,-20,0,-29,12,-20],copper[2],ink,2)
      dot(0,-30,2.8,gold[1])
    })
  }
}

// The photographer borrows the actual mayor once, without placing an obstacle in anyone's route.
const tastings=new WeakMap()
function startTasting(s,page) {
  if(s.incident||s.strike||s.remodel) return
  const m=mapOf(s),gate=flow(m,cell(...nearGoal(m,[4,13])))
  const work=stationPoints(s)
  const open=([x,y])=>{
    const i=cell(x,y)
    return gate[i]<65535&&m.costs[i]===10&&!m.busy[i]&&!work.some(([u,v])=>x===u&&y===v)&&
      !onMap(s.fittings[0],x,y)
  }

  // Prefer the packing desks. A remodel can force the ceremony out to the yard.
  const spot=[[7,7],[8,7],[9,7],[11,7],[7,6],[7,8],[6,7]].find(open)||picketFront.find(open)
  if(!spot) return
  const [x,y]=spot
  tastings.set(s,{x:x+.5,y:y+.5,start:visualSessions.get(s)?.time??0,successor:page.successor,tile:cell(x,y)})
}
function currentTasting(s) {
  const visit=tastings.get(s)
  if(!visit) return
  const t=visualSessions.get(s).time-visit.start
  if(t>=12||s.lost||s.incident||s.strike||s.remodel||!mapOf(s).costs[visit.tile]) {
    tastings.delete(s)
    return
  }
  if(!building&&!floorPlan) return {...visit,t:reducedPayments.matches?2.3:t}
}

// The spoon dips into an open tin and comes back empty. The moustache keeps the evidence.
function tastingSpoon(t,coat,skin) {
  const cycle=t%4,lift=Math.max(0,Math.min(1,(cycle-.4)*1.3,(3-cycle)*1.25))
  const f=lift*lift*(3-2*lift),scoop=cycle<1.38
  const x=12-17*f,y=-8-13*f-Math.sin(f*Math.PI)*4
  const hand=x-16,grip=y-5+11*f
  limb([10,-13,22,-9,18,-1],coat,7)
  local(13,-6,()=>{
    rect(-8,-2,16,15,gradient(-8,0,8,0,'#ba2720','#ff6444','#c6281d'),ink,1.3,3)
    rect(-7,1,14,9,'#ffecb7',null)
    oval(0,6,4.5,3.8,'#e93919','#942011',.8)
    line([-3,2,0,3,2,1],'#397533',1.8)
    oval(0,-2,8,3.6,'#eff7fc',ink,1.3)
    oval(0,-2,6.6,2.4,'#c8260f',null)
    line([-4,-2,-1,-3],'#ffb742',1)
    dot(7,7,4.2,skin)
  })
  limb([-10,-12,-20,-6-4*f,hand,grip],coat,7)
  limb([hand-3,grip,x,y],'#eef7fa',1.9)
  oval(x,y,4.8,2.4,steel[0],ink,1)
  if(scoop) oval(x,y-.8,4,1.9,'#e33514',null)
  dot(hand,grip,4.6,skin)
  if(t>=1.38) {
    dot(-10,-23,2.2,'#d72c12','#901d0c',.7)
    dot(-9,-20,1.4,'#e33615',null)
  }
}

// Bruno waves to passers-by or folds his arm over the chain of office.
function greetTown(t,standing,successor,visit) {
  const coat=successor?'#245947':'#294769',skin='#ffbe85',hair=successor?'#a55637':'#fff2d6'
  const wave=standing<0?0:Math.max(0,Math.sin(t*.92))*(standing>0?1:.6)
  at(visit?.x??3.3,visit?.y??4.7,0,()=>{
    oval(4,0,19,6,'#22314242',null)
    for(const side of [-1,1]) {
      limb([side*5,-26,side*6,-4],coat,8)
      oval(side*6-1,-3,6,3,'#432d1c',ink,1.3)
    }
    local(0,-29+Math.sin(t*2),()=>{
      if(!visit) {
        limb([9,-14,16,-6,9,0],coat,7)
        dot(8,0,4,skin)
      }
      oval(0,-8,14,16,coat)
      poly([-8,-20,7,-20,-1,-8],'#fff4d5',ink,1)
      poly([-8,-19,-1,-17,4,-19,4,-14,-2,-16,-8,-14],red[1],ink,1)
      for(let j=-4;j<=4;j++) dot(j*2.7,-3-j*j*.63,1.5,gold[1],ink,.6)
      dot(0,-2,4.2,gold[1],ink,1)
      dot(-1,-3,1.6,gold[0],null)

      // Elbow and cuff swing independently around the shoulder.
      if(!visit) {
        const a=wave*2.2,b=a+.6+wave*.4*Math.sin(8*t)
        const u=-10-11*Math.sin(a),v=-12+11*Math.cos(a)
        const x=u-10*Math.sin(b),y=v+10*Math.cos(b)
        limb([-10,-12,u,v,x,y],coat,7)
        dot(x,y,4.6,skin)
      }
      local(-2,-30,()=>{
        ctx.rotate(.07*Math.sin(t*1.6))
        oval(0,0,13,13,skin)
        for(const [a,b,r] of [[-9,-9,4],[-3,-12,5],[4,-11,5],[9,-7,4],[12,-3,3]]) dot(a,b,r,hair,ink,.9)
        for(const x of [-7,2]) {
          rect(x-3,-3,7,5,'#fff8df',ink,1,1)
          dot(x,0,1.2,ink,null)
        }
        dot(-4,3,3,'#f2a375',ink,1)
        for(const side of [-1,1]) oval(-3+side*4,6,5,2.3,hair,ink,1)
        line([-6,9,-3,9+standing,0,9],ink,1.3)
      })
      if(visit) tastingSpoon(t,coat,skin)
    })
  })
}

// The clock turns with the district day. Both dials show the same time.
function drawTown(s,enqueue,sky,visit) {
  drawShelter(s,enqueue,sky)
  const [x,y]=townDesk
  if(!inDistrictView(x,y,476)) return
  const t=motionTime(s),winter=sky.season===0
  const status=townStatus(s),{level,grade,car}=status
  const plan=councilPlans[level],{lamps}=plan
  enqueue(depthAt(x,y),()=>at(x-3.25,y-4,0,()=>{
    cached('town-'+winter+'-'+level,-412,-333,813,739,()=>townSquare(winter,level),1.25)
    if(plan.clock) clockFaces(()=>{
      for(const [length,period] of [[15,60],[22,5]]) {
        const a=t*Math.PI*2/period
        line([0,0,length*Math.sin(a),-length*Math.cos(a)],ink,3)
      }
      dot(0,0,3.3,gold[1])
    })
    if(level) at(...plan.mast,()=>{
      const a=3*Math.sin(t*4),b=4*Math.sin(t*4-1.9)
      poly([0,-49,23,-49+a,48,-49+b,42,-36+b,48,-23+b,23,-23+a,0,-23],'#be392d',ink,1.7)
      poly([0,-40,23,-40+a,45,-40+b,42,-34+b,23,-34+a,0,-34],'#ffebc4',null)
      dot(13,-36+a*.6,6,gold[1],ink,1.1)
    })
    face(2.07,level<2?4.03:4.64,level<2?2.06:level===2?2.29:2.86,1,()=>{
      if(level<2) {
        ctx.translate(16,0)
        ctx.scale(.72,.84)
      }
      if(!level) ctx.rotate(.1)
      rect(0,0,114,27,'#1c5a62',gold[1],2,3)
      ctx.fillStyle='#ffefb0'
      ctx.font='bold 18px Trebuchet MS,sans-serif'
      ctx.textAlign='center'
      ctx.fillText(tr('Rathaus'),57,20,104)
    })
    if(level) at(...estateChimney(plan),()=>engineSmoke(t,23,59,winter?.72:.3))
    if(!visit) greetTown(t,mayorMood(s,status).standing,s.mayor?.successor)
    const visitor=streetResident(0,9),u=2.4+3.1*Math.sin(t*.44),v=car?5.53:5.88
    at(u,v,0,()=>pedestrian(visitor,t,u*5.4,Math.cos(t*.44)>0?1:-1,false,false))
    townLights(lamps)
    if(sky.night) for(const [u,v] of lamps) warmLight(u,v,2.1,58,sky.night)
    hitBox('mayor',x,y,-2.05,(plan.width+5)*unit,plan.clock?535:level===2?413:341,
      'Rathaus · '+mayorName(s),grade.name+' · Sympathie · '+(s.mayor?.favor??50)+' / 100')
    streetTarget(visitor,x-3.25+u,y-4+v,0,36,77)
  }))
  if(car) {
    const bay=councilBay
    parkedDirector(s,car,sky,enqueue,x-3.25+bay.x+bay.w/2,y-4+bay.y+bay.d/2,1,0,'mayor',mayorName(s))
  }
}

// A timber kennel, tiled infirmary and enclosed exercise yard behind the town hall.
const shelterPlan={x:.94,back:.48,width:4.62,front:3.1,eaves:2.38,ridge:3.45}
function pawPrint(x,y,r,color) {
  local(x,y,()=>{
    ctx.scale(r,r)
    coachwork('M-.57 .3 Q0 -.8 .57 .3 Q.87 .96 0 .72 Q-.87 .96 -.57 .3Z',color,null)
    for(const i of [-3,-1,1,3]) oval(i*.24,-.78+Math.abs(i)*.18,.19,.28,color,null)
  })
}

// The glass roof runs down from the wall. A ginger cat claims the warmest shelf.
function catConservatory() {
  const x=5.56,y=.54,w=1.69,d=2.42,h=1.55,frame='#20574f'
  block(x,y,0,w,d,.38,brick)
  for(const side of [1,-1]) face(side===1?x:x+w,y+d,h,side,()=>{
    const width=unit*(side===1?w:d)
    rect(0,0,width,57,gradient(0,0,width,65,'#82ded4','#396785','#91c8ba'),frame,3)
    for(let i=0;i<width;i+=width/4) {
      line([i+2,46,i+17,19],'#efffff62',3)
      line([i,0,i,56],frame,3.8)
      line([i+1,0,i+1,56],'#ffc984',1.25)
    }
    line([0,13,width,13],frame,3.7)
    if(side===-1) rect(35,47,50,5,'#ffb666',ink,1)
  })
  const roof=(a,b)=>iso(x+a*w,y+b*d,h+.68*(1-a))
  poly([...roof(0,1),...roof(1,1),...iso(x,y+d,h)],'#8ac8c9',frame,2)
  poly([...roof(0,0),...roof(0,1),...roof(1,1),...roof(1,0)],'#95e4e6',frame,3)
  for(let i=0;i<6;i++) {
    line([...roof(0,i/5),...roof(1,i/5)],frame,3)
    if(i<5) line([...roof(.08,(i+.16)/5),...roof(.68,(i+.16)/5)],'#edffef',3)
  }
  line([...roof(.45,0),...roof(.45,1)],frame,3)
}

// A separate street entrance keeps the waiting room out of the exercise yard.
function vetWing() {
  const x=-1.66,y=.62,w=2.6,d=2.58,h=2.13
  tile(x-.32,.38,.01,w+.4,3.17,'#dbc7ab','#a78a6d',1.1)
  block(x,y,0,w,d,h,estateStone)
  face(x,y+d,h,1,()=>{
    for(const a of [10,92]) estatePane(a,36,23,42,1)
    rect(42,27,42,76,'#206864',ink,2,2)
    for(const u of [46,65]) {
      rect(u,31,15,37,gradient(0,28,0,68,'#45738d','#a1dddd'),ink,1)
      rect(u,73,15,24,null,'#8dcabd',1)
      dot(u===46?59:66,70,2,gold[1],ink,.6)
    }
    rect(-2,-3,w*unit+4,10,'#965331',ink,1)
    poly([-5,-2,62,-57,130,-2],'#fff4cd')
    for(let i=0;i<7;i++) line([5+i*19,0,62,-46],'#e8c99a',1)
    dot(62,-10,24,'#fffdf3','#275c55',3)
    for(const [x,y,a,b] of [[56,-27,12,34],[45,-16,34,12]]) rect(x,y,a,b,'#13896f',null)
  })
  for(const side of [-1,1]) {
    const roof=(u,v)=>iso(x+w/2+side*u,y+v,h+1.14-u*.8)
    poly([...roof(0,-.08),...roof(1.47,-.08),...roof(1.47,d+.13),...roof(0,d+.13)],side>0?'#266557':'#76b997')
    for(let i=0;i<=8;i++) line([...roof(0,.32*i),...roof(1.47,.32*i)],'#83c29a',1.65)
    const edge=[...roof(0,d+.13),...roof(1.47,d+.13)]
    line(edge,ink,7)
    line(edge,'#e3b576',4)
  }
  for(const a of [x+.4,x+w-.38]) estateTree(a,3.42,49,false)
}

// A copper cap and two landing ledges sit on the ridge, above the new small animal ward.
function shelterDovecote() {
  const x=2.66,y=1.25,w=1.18
  block(x,y,4.78,w,w,1.58,estateStone)
  for(const z of [5.36,6.31]) block(x-.1,y-.1,z,w+.2,w+.2,.09,wood)
  for(const side of [1,-1]) face(side===1?x:x+w,y+w,6.27,side,()=>{
    for(const u of [15,42]) {
      rect(u-9,6,18,31,'#643928','#b27d4f',2,9)
      rect(u-7,8,14,30,ink,null,7)
      rect(u-12,31,24,4,'#ffcb8a',ink,1)
    }
  })
  const top=iso(x+w/2,y+w/2,7.53)
  for(const side of [1,-1]) {
    const a=iso(x+w+.18,y+w+.18,6.4)
    const b=side===1?iso(x-.18,y+w+.18,6.4):iso(x+w+.18,y-.18,6.4)
    poly([...a,...b,...top],copper[side===1?1:2])
    for(const f of [.33,.67]) line([...top,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],copper[0],1.2)
  }
  local(...top,()=>{
    line([0,0,0,-24],ink,3)
    dot(0,-22,5,gold[1],ink,1.3)
    dot(-1,-23,1.8,gold[0],null)
  })
}

// The rabbits peek over the upper sills, lowering one ear as they turn.
function shelterRabbits(t) {
  face(shelterPlan.x,shelterPlan.front,4.34,1,()=>{
    for(const side of [-1,1]) local((1.5+side)*shelterPlan.width*unit/3,70,()=>{
      const fur=side<0?'#fff5d5':'#d18a53'
      const turn=Math.sin(t*1.6+side)
      for(const i of [-1,1]) local(4*i,-14,()=>{
        ctx.rotate(i*.19+turn*.28)
        oval(0,-8,3.8,11,fur,ink,1.1)
        oval(0,-8,1.85,8,'#ffa598',null)
      })
      oval(0,-7,11,9,fur,ink,1.3)
      for(const i of [-1,1]) {
        brightEye(5*i+2*turn,-9,1.9)
        oval(i*7,1,4,2.4,fur,ink,1)
      }
      oval(3*turn,-4,4.6,3,'#fffada',null)
      dot(3*turn,-6,1.6,'#ad5847',null)
    })
  })
}

function shelterDoves(t) {
  for(const [x,y,dir] of [[2.98,2.52,1],[3.93,1.57,-1]]) at(x,y,5.48,()=>{
    ctx.scale(dir,1)
    line([-2,0,-1,-5,2,-1],'#a84617',1.5)
    coachwork('M4 -7 Q-4 -11 -14 -5 L-9 -4 L-11 -2 Q0 -3 4 -7Z','#c6d6e5',ink,1)
    oval(0,-6,7,5,'#f8f6df',ink,1)
    oval(-3,-7,4.7,2.7,'#c7dce0',null)
    local(4,-10+2*Math.sin(t*4+dir),()=>{
      dot(0,0,4,'#fff9e2',ink,1)
      poly([3,-1,8,1,3,2],'#ffb73a',ink,.65)
      brightEye(1,-1,1.2)
    })
  })
}

function shelterGround(winter,level) {
  tile(-.9,0,0,8.35,6.36,winter?'#e1edee':'#a3c95e','#7c9737')
  const road=19-shelterDoor[0]+3.25
  for(let i=0;i<5;i++) {
    tile(road,3.48+i*.34,.01,3.88-road,.34,i%2?'#e5c494':'#eed2a3','#b69575',.8)
    tile(2.58,4.18+i*.43,.01,1.34,.43,'#ead2b1','#b69575',.9)
  }
  for(const b of [1.06,2.28]) {
    if(level<2) estateTree(-.42,b,88+b*6,winter)
    if(level<1) estateTree(6.74,b,88+b*6,winter)
  }
  if(level>=2) vetWing()
  if(level>=3) estateBuilding(3,{...shelterPlan,eaves:4.34,ridge:5.46})
  else estateBuilding(1,shelterPlan)
  if(level>=4) shelterDovecote()
  if(level>=1) catConservatory()
  estateRoses(.97,3.16,1.26,.5,59)
  estateRoses(4.32,3.16,1.14,.5,16)

  // A small weatherboard kennel with an arched opening and a bone over the lintel.
  const x=5.84,y=3.12
  shade(x,y,1.18,1.35)
  block(x,y,0,1.14,1.36,.95,wood)
  face(x,y+1.36,0,1,()=>{
    for(let i=-43;i<0;i+=8) line([1,i,53,i],'#773513',.93)
    coachwork('M11 0 V-18 A16 16 0 0 1 43 -18 V0Z','#3c2730','#ffe2a8',3)
    poly([-5,-44,27,-73,60,-44],'#e9b46b')
    line([18,-51,37,-51],'#fff4d8',4.8)
    for(const u of [18,37]) for(const v of [-53,-49]) dot(u,v,2.8,'#fff4d8',null)
  })
  for(const dir of [-1,1]) {
    const roof=(u,v)=>iso(x+.57+dir*u,y+v,1.57-u*.95)
    poly([...roof(0,-.08),...roof(.74,-.08),...roof(.74,1.52),...roof(0,1.52)],dir===1?'#bd4227':'#f59947')
    for(let j=1;j<=4;j++) line([...roof(0,j*.32),...roof(.74,j*.32)],'#943428',1)
    line([...roof(0,1.52),...roof(.74,1.52)],'#fff0bc',3.3)
  }
  for(const [x,y] of [[-.31,5.63],[6.79,5.68]]) estateRoses(x,y,.59,.63,84)
}

function shelterGate() {
  for(const side of [1,-1]) face(side===1?-.86:7.39,6.37,0,side,()=>{
    const pickets=side===1?32:21
    for(const y of [-20,-7]) {
      line([0,y,(pickets-1)*12,y],ink,5)
      line([0,y,(pickets-1)*12,y],'#965638',3)
    }
    for(let i=0;i<pickets;i++) {
      const door=side===1&&i>=13&&i<=18
      const u=i*12
      poly([u-4,0,u-4,-28,u,-33,u+4,-28,u+4,0],door?'#287c79':'#fff3cf',ink,1.2)
      line([u-3,-26,u-3,-1],door?'#6fc4a9':'#ac784d',1.25)
      dot(u,-20,1,ink,null)
    }
  })
}

// The little dachshund chases a ball, then looks up with its ears still swinging.
function shelterHound(t) {
  const phase=t*10,pace=Math.min(1,Math.abs(Math.cos(t*.95))*2)
  const coat='#ac4f22'
  animalLegs(phase,pace,14,10,5,coat,3.45)
  local(0,pace*Math.sin(phase*2),()=>{
    local(-16,-13,()=>{
      ctx.rotate(.4*Math.sin(t*12))
      coachwork('M1 1 Q-11 -3 -12 -15',null,ink,4.4)
      coachwork('M1 1 Q-11 -3 -12 -15',null,coat,2.65)
    })
    coachwork('M-19 -9 Q-21 -23 -9 -20 L13 -20 Q18 -23 20 -15 L17 -7 Q-4 -4 -19 -9Z',
      gradient(0,-20,0,-6,'#ef9951',coat,'#753518'))
    local(17,-23,()=>{
      ctx.rotate(.16*Math.sin(phase)*pace-.37*(1-pace))
      line([-7,6,6,8],'#1f9694',4.5)
      dot(4,10,2.5,gold[1],ink,.85)
      coachwork('M-5 3 Q-8 -14 5 -11 Q12 -10 12 -5 L21 -4 Q25 7 11 7 L0 7Z','#c46b2d')
      oval(15,2,6,3,'#ffb972',null)
      dot(21,-3,3,ink,null)
      brightEye(7,-5,2.25)
      dot(6,-8,1.54,'#ffd392',null)
      line([9,3,13,4,17,3],ink,1.1)
      if(pace<.6) oval(12,6,2.1,3.8,'#f57872',ink,.8)
      local(-3,-8,()=>{
        ctx.rotate(.27+pace*Math.sin(phase)*.6)
        coachwork('M-3 -1 Q-10 4 -8 12 Q-6 22 1 16 Q7 9 2 0 Q1 -2 -3 -1Z','#682f21',ink,1.3)
      })
    })
  })
}

function shelterKitchen(t) {
  for(const u of [1.17,1.74]) at(u,4.36,0,()=>{
    oval(0,0,13,5,'#482b2055',null)
    coachwork('M-10 -25 L-9 -34 L8 -34 L7 -27 Q16 -5 9 -2 Q0 2 -10 -2 Q-15 -6 -10 -25Z','#ffde91')
    line([-9,-30,7,-30],'#b94b2c',3)
    pawPrint(0,-15,7,'#ad3d35')
  })
  for(const u of [4.78,5.34]) at(u,4.34,0,()=>{
    oval(0,0,12,4,'#aaa38d',ink,1.2)
    oval(0,-4,10,4.5,'#a3412b',ink,1.1)
    for(let i=-2;i<=2;i++) dot(i*3,-8+Math.abs(i),2.6,i%2?'#e3a34b':'#9b652e',ink,.85)
  })
  at(3.2,3.8,1,()=>{
    const rise=(t*.52)%1
    ctx.globalAlpha=Math.sin(rise*Math.PI)
    ctx.translate(9*Math.sin(rise*6),-34*rise)
    coachwork('M0 7 C-22 -8 -5 -18 0 -9 C5 -18 22 -8 0 7Z','#f33e49','#fff1d2',1.5)
  })
}

function drawShelter(s,enqueue,sky) {
  const [x,y]=shelterDoor
  if(!inDistrictView(x,y,383)) return
  const t=motionTime(s),winter=sky.season===0,stock=shelterStocked(s)
  const level=s.mayor?.shelterLevel||0
  enqueue(depthAt(x,y),()=>at(x-3.25,y-3.1,0,()=>{
    cached('shelter-'+level+'-'+winter,-384,-284,712,647,()=>shelterGround(winter,level))
    if(level>=1) face(7.25,2.96,1.55,-1,()=>local(60,47,()=>{
      ctx.scale(-.73,.73)
      yardProwler(t,0,0,false)
    }))
    if(level>=3) shelterRabbits(t)
    if(level>=4) shelterDoves(t)
    face(1.76,level>=3?3.75:3.22,2.44,1,()=>{
      rect(0,0,143,26,'#1b6661','#ffd378',2,5)
      for(const u of [13,130]) pawPrint(u,13,9,'#ffdf8a')
      ctx.fillStyle='#fff5cd'
      ctx.font='bold 18px Trebuchet MS,sans-serif'
      ctx.textAlign='center'
      ctx.fillText(tr('Tierheim'),72,19,91)
    })
    if(stock) shelterKitchen(t)
    at(3.29+Math.sin(t*.68)*.83,4.22,0,()=>{
      oval(0,0,13,5,'#38232954',null)
      ctx.scale(Math.cos(t*.68)>0?.8:-.8,.8)
      yardProwler(t,Math.abs(Math.cos(t*.68)),t*5,false,true)
    })
    const run=t*.95
    at(3.25+2.01*Math.sin(run),5.41,0,()=>{
      oval(0,0,17,6,'#38232954',null)
      ctx.scale(Math.cos(run)>0?.94:-.94,.94)
      shelterHound(t)
    })
    at(3.25+2.53*Math.sin(run+.47),5.71,0,()=>{
      oval(0,0,6,2.5,'#38232954',null)
      dot(0,-7-9*Math.abs(Math.sin(t*4)),6,'#f34029','#8a362e',1)
    })
    cached('shelter-fence',-312,31,636,310,shelterGate)
    if(sky.night) warmLight(3.25,3.2,1.44,66,sky.night)
    if(building) return
    const hint=stock?'Futter reicht bis · '+dateAt(nextAudience(s.mayor)-1):'Futterspende · '+mark(civicActions.shelter.cost)
    hitBox('mayor',x,y,-2.31,381,level>=3?407:321,'Tierheim',hint)
    if(level>=1) hitBox('mayor',x+3.16,y-1.28,-.89,140,171,shelterProjects[0],hint)
    if(level>=2) hitBox('mayor',x-3.59,y-.91,-1.45,149,198,shelterProjects[1],hint)
    if(level>=4) hitBox('mayor',x,y-1.27,5,111,164,shelterProjects[3],hint)
  }))
}
