'use strict'

// The town hall shares its sandstone, roof slates and window trim with local villas.
const copper=['#a2dcbd','#3f9085','#23606a']
const councilPlan={x:.25,back:.2,width:6,front:4,eaves:3.55,ridge:4.83}
function clockFaces(draw) {
  for(const side of [1,-1]) face(side===1?2.42:4.08,3.46,5.57,side,()=>local(40,0,draw))
}
function townSquare(winter) {
  tile(-1.25,-.65,0,9,8.75,winter?'#c4debf':'#8aba62','#52753b',2)
  for(let i=0;i<9;i++) for(let j=0;j<4;j++) {
    tile(i-1.25,4+j,.01,1,1,(i+j)%2?'#e1ccac':'#f2dfc0','#a88f72',.85)
  }
  for(const v of [.38,2.1,3.8]) estateTree(-.7,v,76+v*5,winter)
  estateBuilding(4,councilPlan)
  for(const v of [.38,2.1,3.8]) estateTree(7.15,v,76+v*5,winter)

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
  const apex=iso(3.25,2.63,8.27)
  for(const side of [1,-1]) {
    const other=side===1?iso(2.21,3.67,6.38):iso(4.29,1.59,6.38)
    const corner=iso(4.29,3.67,6.38)
    poly([...apex,...other,...corner],copper[side===1?1:2],ink,2)
    for(let j=1;j<=4;j++) {
      const mix=(v,k)=>v*(1-j/5)+corner[k]*j/5
      line([...apex,...other.map(mix)],copper[0],1.2)
    }
  }
  for(const [x,y] of [[2.21,3.67],[4.29,3.67],[4.29,1.59]]) at(x,y,6.38,()=>{
    poly([-5,0,0,-21,5,0,0,3],copper[2],ink,1.4)
    dot(0,-17,3.3,gold[1],ink,1.2)
  })
  at(3.25,2.63,8.27,()=>{
    line([0,2,0,-52],ink,3)
    dot(0,0,6,gold[1])
    dot(0,-53,3.4,gold[1])
  })

  // Flower beds leave the public footpath and the front stairs clear.
  for(const u of [.25,5.2]) {
    block(u,6.65,0,1.25,.84,.18,estateStone)
    estateRoses(u+.08,6.72,1.08,.67,162)
  }
}

function townLights() {
  for(const u of [1.73,4.76]) {
    block(u-.15,6.9,0,.32,.32,.35,estateStone)
    block(u-.055,7,.35,.12,.12,1.53,darkSteel)
    at(u,7.05,1.88,()=>{
      poly([-9,-20,9,-20,6,0,-6,0],'#fff4af',ink,1.8)
      line([0,-20,0,0],ink,1.3)
      poly([-12,-20,0,-29,12,-20],copper[2],ink,2)
      dot(0,-30,2.8,gold[1])
    })
  }
}

// Bruno waves to passers-by or folds his arm over the chain of office.
function greetTown(t,standing,successor) {
  const coat=successor?'#245947':'#294769',skin='#ffbe85',hair=successor?'#a55637':'#fff2d6'
  const wave=standing<0?0:Math.max(0,Math.sin(t*.92))*(standing>0?1:.6)
  at(3.3,4.96,0,()=>{
    oval(4,0,19,6,'#22314242',null)
    for(const side of [-1,1]) {
      limb([side*5,-26,side*6,-4],coat,8)
      oval(side*6-1,-3,6,3,'#432d1c',ink,1.3)
    }
    local(0,-29+Math.sin(t*2),()=>{
      limb([9,-14,16,-6,9,0],coat,7)
      dot(8,0,4,skin)
      oval(0,-8,14,16,coat)
      poly([-8,-20,7,-20,-1,-8],'#fff4d5',ink,1)
      poly([-8,-19,-1,-17,4,-19,4,-14,-2,-16,-8,-14],red[1],ink,1)
      for(let j=-4;j<=4;j++) dot(j*2.7,-3-j*j*.63,1.5,gold[1],ink,.6)
      dot(0,-2,4.2,gold[1],ink,1)
      dot(-1,-3,1.6,gold[0],null)

      // Elbow and cuff swing independently around the shoulder.
      const a=wave*2.2,b=a+.6+wave*.4*Math.sin(8*t)
      const u=-10-11*Math.sin(a),v=-12+11*Math.cos(a)
      const x=u-10*Math.sin(b),y=v+10*Math.cos(b)
      limb([-10,-12,u,v,x,y],coat,7)
      dot(x,y,4.6,skin)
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
    })
  })
}

// The clock turns with the district day. Both dials show the same time.
function drawTown(s,enqueue,sky) {
  drawShelter(s,enqueue,sky)
  const [x,y]=townDesk
  if(!inDistrictView(x,y,476)) return
  const t=motionTime(s),winter=sky.season===0
  enqueue(depthAt(x,y),()=>at(x-3.25,y-4,0,()=>{
    cached('town-'+winter,-412,-333,813,739,()=>townSquare(winter),1.25)
    clockFaces(()=>{
      for(const [length,period] of [[15,60],[22,5]]) {
        const a=t*Math.PI*2/period
        line([0,0,length*Math.sin(a),-length*Math.cos(a)],ink,3)
      }
      dot(0,0,3.3,gold[1])
    })
    at(3.25,2.63,8.27,()=>{
      const a=3*Math.sin(t*4),b=4*Math.sin(t*4-1.9)
      poly([0,-49,23,-49+a,48,-49+b,42,-36+b,48,-23+b,23,-23+a,0,-23],'#be392d',ink,1.7)
      poly([0,-40,23,-40+a,45,-40+b,42,-34+b,23,-34+a,0,-34],'#ffebc4',null)
      dot(13,-36+a*.6,6,gold[1],ink,1.1)
    })
    face(2.07,4.62,2.86,1,()=>{
      rect(0,0,114,27,'#1c5a62',gold[1],2,3)
      ctx.fillStyle='#ffefb0'
      ctx.font='bold 18px Trebuchet MS,sans-serif'
      ctx.textAlign='center'
      ctx.fillText(tr('Rathaus'),57,20,104)
    })
    at(...estateChimney(councilPlan),()=>engineSmoke(t,23,59,winter?.72:.3))
    greetTown(t,mayorMood(s).standing,s.mayor?.successor)
    const visitor=streetResident(0,9),u=2.4+3.1*Math.sin(t*.44)
    at(u,5.88,0,()=>pedestrian(visitor,t,u*5.4,Math.cos(t*.44)>0?1:-1,false,false))
    cached('council-lights',-260,67,190,255,townLights)
    if(sky.night) for(const u of [1.73,4.76]) warmLight(u,7.05,2.1,58,sky.night)
    hitBox('mayor',x,y,-2.05,472,535,'Rathaus · '+mayorName(s),'Sympathie · '+(s.mayor?.favor??50)+' / 100')
    streetTarget(visitor,x-3.25+u,y+1.88,0,36,77)
  }))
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

function shelterGround(winter) {
  tile(-.9,0,0,8.35,6.36,winter?'#e1edee':'#a3c95e','#7c9737')
  const road=19-shelterDoor[0]+3.25
  for(let i=0;i<5;i++) {
    tile(road,3.48+i*.34,.01,3.88-road,.34,i%2?'#e5c494':'#eed2a3','#b69575',.8)
    tile(2.58,4.18+i*.43,.01,1.34,.43,'#ead2b1','#b69575',.9)
  }
  for(const a of [-.42,6.74]) for(const b of [1.06,2.28]) estateTree(a,b,88+b*6,winter)
  estateBuilding(1,shelterPlan)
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
  enqueue(depthAt(x,y),()=>at(x-3.25,y-3.1,0,()=>{
    cached('shelter-'+winter,-384,-177,712,540,()=>shelterGround(winter))
    face(1.76,3.22,2.44,1,()=>{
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
    if(!building) hitBox('mayor',x,y,-2.31,381,321,'Tierheim',stock?'Futter reicht bis · '+dateAt(nextAudience(s.mayor)-1):'Futterspende · '+mark(civicActions.shelter.cost))
  }))
}
