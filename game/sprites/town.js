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
    person(3,2.4+3.1*Math.sin(t*.44),5.88,t,Math.cos(t*.44)>0?1:-1,'walk',t*6.4)
    cached('council-lights',-260,67,190,255,townLights)
    if(sky.night) for(const u of [1.73,4.76]) warmLight(u,7.05,2.1,58,sky.night)
    hitBox('mayor',x,y,-2.05,472,535,'Rathaus · '+mayorName(s),'Sympathie · '+(s.mayor?.favor??50)+' / 100')
  }))
}
