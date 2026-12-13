'use strict'

// A private garden fills the unbuildable corner between the western and northern plots.
const estateSpot=[-9.75,-4,1.3]
const estateStone=['#fff9de','#f6e2b6','#c7aa83']
const estateSlate=['#8eb2ba','#426984','#25425b']
function estateBounds(x,y) {
  return x>=-13.6&&x<=-6&&y>=-8&&y<=.2
}

// Width, eaves, ridge height and the position of the front door all grow independently.
function estatePlan(n) {
  const width=[2.5,3.3,4,4.52,5.08,5.3][n]
  const front=3.12+n*.082
  const eaves=[1.74,2.1,2.91,3.33,3.75,4.06][n]
  const ridge=eaves+[.74,1.12,1,1.02,1.15,1.35][n]
  const x=3.25-width/2,back=1.28-n*.155
  return {x,back,width,front,eaves,ridge}
}

// Use true projected slopes for the slates, with a shallower hip over each gable.
function estateRoof(x,y,w,d,h,lift,n) {
  const colors=!n?['#c8b997','#867568','#60554b']:n<3?['#ffa26a','#ce5835','#873b2a']:estateSlate
  const hip=n<3?0:Math.min(w*.24,d*.33)
  const a=iso(x+hip,y+d/2,h+lift),b=iso(x+w-hip,y+d/2,h+lift)
  const c=iso(x+w,y,h),e=iso(x+w,y+d,h),f=iso(x,y+d,h)
  const mix=(p,q,r)=>[p[0]+(q[0]-p[0])*r,p[1]+(q[1]-p[1])*r]
  poly([...a,...b,...c,...iso(x,y,h)],colors[0],ink,1.7)
  poly([...e,...c,...b],hip?colors[2]:wood[2],ink,1.7)
  if(!hip) {
    for(let i=1;i<7;i++) line([...mix(b,e,i/7),...mix(b,c,i/7)],'#ffc77c',1)
    dot(...mix(b,mix(c,e,.5),.59),6.4,'#405361','#f7c187',1.8)
  }
  poly([...f,...a,...b,...e],colors[1],ink,1.8)
  const rows=Math.floor(lift*7)+3
  for(let i=1;i<rows;i++) {
    const l=mix(a,f,i/rows),r=mix(b,e,i/rows)
    line([...l,...r],colors[2],1.2)
    line([l[0],l[1]+1,r[0],r[1]+1],colors[0],.85)
    if(hip) line([...r,...mix(b,c,i/rows)],'#8ab3be82',.9)
    for(let j=1;j<w*3;j++) {
      const t=(j-(i%2)*.5)/(w*3)
      line([...mix(l,r,t),...mix(mix(a,f,(i-1)/rows),mix(b,e,(i-1)/rows),t)],colors[2],.85)
    }
  }
  for(const [u,v] of [[a,b],[e,b],[b,c],[f,a]]) {
    line([...u,...v],ink,4)
    line([...u,...v],n===5?gold[1]:colors[0],1.8)
  }
  if(!n) {
    poly([...mix(a,f,.43),...mix(b,e,.43),...mix(b,e,.59),...mix(a,f,.59)],wood[1],ink,1)
    for(const t of [.1,.92]) dot(...mix(mix(a,f,.51),mix(b,e,.51),t),1.6,ink,null)
  }
}

function estatePane(x,y,w,h,n) {
  local(x,y,()=>{
    const trim=n<2?'#70422b':'#f9e4b7'
    if(n===1||n===2) for(const side of [-1,1]) {
      const a=side<0?-8:w+2
      rect(a,0,6,h,'#39876f',ink,.85)
      for(let j=3;j<h;j+=5) line([a+1,j,a+5,j],'#224854',.9)
    }
    rect(-2,-2,w+4,h+4,trim,ink,1.35,n>=3?7:1)
    rect(0,0,w,h,gradient(0,0,0,h,'#376483','#a4dbe2','#ffdda3'),ink,1,n>=3?6:1)
    poly([2,h*.64,w*.54,3,w*.83,3,2,h*.85],'#ffffef99',null)
    line([w/2,1,w/2,h],ink,1.4)
    line([0,h*.4,w,h*.4],ink,1.4)
    rect(-4,h+1,w+8,3,trim,ink,.9)
    if(n>=4) rect(-3,-6,w+6,3,estateStone[0],ink,.85)
    if(n===1||n===2) {
      rect(0,h-4,w,6,'#a7422d',ink,.8,1)
      for(let j=2;j<w;j+=4) {
        dot(j,h-5-(j%3),2.6,'#377a3c',null)
        dot(j+1,h-7-(j%3),1.9,j%3?'#ffde42':'#ff5166',null)
      }
    }
  })
}

function estateWall(width,height,n,front) {
  const count=front?n===0?2:n>=4?5:3:n>=2?3:2
  const floors=n>=2?2:1,span=width/count
  const door=Math.floor(count/2)
  if(!n) {
    for(let y=2;y<height;y+=9) {
      line([0,y,width,y],'#66412e',1)
      line([0,y+1,width,y+1],'#ffce87',.9)
      for(const x of [3,width-4]) dot(x,y+4,1,ink,null)
    }
  } else {
    for(const x of [0,width-7]) for(let y=2;y<height-9;y+=11) {
      rect(x,y,y%2?7:5,10,estateStone[1],'#916547',.75)
    }
  }
  if(floors===2) rect(0,height/2-3,width,6,estateStone[0],ink,1)
  for(let j=0;j<floors;j++) for(let i=0;i<count;i++) {
    const centre=(i+.5)*span
    if(front&&i===door&&j===floors-1) {
      const y=height-63
      rect(centre-18,y,36,64,n>=3?estateStone[0]:wood[0],ink,1.5,2)
      rect(centre-14,y+3,28,60,n<2?'#76472d':n===2?'#205953':'#954636',ink,1.6,1)
      for(const a of [-11,1]) {
        rect(centre+a,y+7,10,17,'#fbd680',ink,.9)
        rect(centre+a,y+28,10,27,null,'#ffec9c',.85)
      }
      dot(centre+9,y+33,2.6,'#ffbf2e',ink,.9)
    } else {
      const w=Math.min(span*(n>=1&&n<3?.47:.58),29)
      const h=Math.min(height/floors*.59,46)
      estatePane(centre-w/2,(j+.46)*height/floors-h/2,w,h,n)
    }
  }
}

// A pair of copper-capped round towers gives the final house its own skyline.
function estateTower(x,y,h) {
  at(x,y,h,()=>{
    const length=h*unit
    oval(0,length,26,13,estateStone[2],ink,1.5)
    rect(-26,0,52,length,gradient(-26,0,26,0,'#bf996d','#fff8d5','#e7cda2','#9e755a'),null)
    for(const a of [-26,26]) line([a,0,a,length],ink,1.5)
    for(const y of [length*.5,length-8]) {
      for(const c of [0,2]) {
        ctx.beginPath()
        ctx.ellipse(0,y+c,26,13,0,0,Math.PI)
        paint(null,c?'#fff5ce':ink,2.2)
      }
    }
    for(const y of [length*.19,length*.66]) estatePane(-8,y,17,45,5)
    oval(0,0,32,14,estateSlate[1],ink,2)
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/8,b=a+Math.PI/8
      poly([0,-66,32*Math.cos(a),14*Math.sin(a),32*Math.cos(b),14*Math.sin(b)],estateSlate[i<3?2:i===5?0:1],ink,.8)
    }
    line([0,-64,0,-80],ink,3)
    dot(0,-71,5,gold[1],ink,1)
    dot(-1,-73,1.8,'#ffffb1',null)
  })
}

function estateBuilding(n,plan) {
  const {x,back,width:w,front,eaves:h,ridge}=plan
  const d=front-back,right=x+w
  const plaster=[wood,['#ffedaf','#fcd188','#ca875e'],estateStone,
    ['#ffecb3','#ffc17e','#c27c54'],['#ffefd8','#f2dcbc','#c9aa8c'],estateStone][n]
  shade(x-.08,back,w+.18,d+.24)
  block(x-.07,back-.07,0,w+.14,d+.14,.19,steel)
  block(x,back,.18,w,d,h-.18,plaster)
  face(x,front,h,1,()=>estateWall(w*unit,(h-.18)*unit,n,true))
  face(right,front,h,-1,()=>estateWall(d*unit,(h-.18)*unit,n,false))
  block(x-.07,back-.07,h-.12,w+.14,d+.14,.12,n?estateStone:wood)
  estateRoof(x-.16,back-.18,w+.32,d+.36,h,ridge-h,n)
  const chimney=estateChimney(plan)
  if(!n) {
    at(...chimney,()=>{
      limb([0,44,0,24,7,17,7,0],'#819493',7)
      oval(7,0,6,3,ink,steel[0],1)
    })
  } else {
    const [u,v,z]=chimney
    block(u-.16,v-.16,z-.95,.32,.32,.93,brick)
    for(const side of [1,-1]) face(u-.16*side,v+.16,z-.14,side,()=>{
      for(let i=0;i<6;i++) {
        const y=i*6.4,x=5+i%2*5
        line([0,y,15,y],'#8a412d',.8)
        line([x,y,x,y+6.4],'#8a412d',.9)
      }
    })
    block(u-.2,v-.2,z-.14,.4,.4,.15,estateStone)
    tile(u-.11,v-.11,z+.016,.22,.22,ink)
  }
  const door=n?3.25:3.875
  for(let i=0;i<3;i++) block(door-.63-.06*i,front+i*.14,0,1.26+i*.12,.16,.21-i*.064,n?estateStone:wood)
  if(n>=2) {
    const high=n>=4?h-.31:1.55
    const cols=n>=4?[-.82,-.6,.6,.82]:[-.69,.69]
    for(const u of cols) {
      const a=door+u
      block(a-.072,front+.31,.09,.144,.16,high-.09,estateStone)
      block(a-.11,front+.29,.04,.22,.2,.24,estateStone)
      block(a-.11,front+.29,high-.15,.22,.2,.15,n===5?gold:estateStone)
    }
    block(door-1,front,high,2,.61,.12,estateStone)
    if(n===3) at(0,0,high+.12,()=>{
      for(let j=0;j<2;j++) fence(door-1+j,front+.08,1,2)
    })
    else face(door-1.04,front+.63,high+.1,1,()=>{
      poly([0,0,50,-23,100,0,100,6,0,6],estateStone[0])
      poly([12,-2,50,-19,88,-2],n===5?gold[1]:plaster[2],ink,1)
      dot(50,-10,5.4,n===5?'#ffed92':'#7eafbc',ink,1.1)
    })
  }
  if(n===5) for(const u of [x+.2,right-.2]) estateTower(u,front,h+.18)
  if(n>=4) {
    block(3.21,(back+front)/2,ridge,.06,.06,1.32,steel)
    at(3.24,(back+front)/2,ridge+1.35,()=>dot(0,0,3.4,gold[1],ink,.8))
  }
}

function estateChimney(plan) {
  const {x,back,front,ridge}=plan
  return [x+.74,(back+front)*.5+.13,ridge+.53]
}

// A clipped evergreen with its own shadow reads even at district scale.
function estateTree(x,y,height,winter) {
  at(x,y,0,()=>{
    const rand=randomStream(Math.round(height*13))
    oval(8,3,19,7,'#233a323f',null)
    limb([0,2,0,-height*.64],'#895430',5)
    line([-1,1,-1,-height*.27],'#dfae6d',1.4)
    oval(0,-height*.63,17,height*.45,'#22584b',ink,1.2)
    oval(-3,-height*.68,14,height*.4,gradient(-14,-height,-4,-7,'#a6d44a','#598d39','#397645'),null)
    for(let i=0;i<90;i++) {
      const y=2*rand()-1,x=(2*rand()-1)*Math.sqrt(1-y*y)
      const u=x*16,v=height*(y*.442-.63),r=2+rand()*2.5
      const light=x+y*.3<-.17
      const hue=light?i%2?'#95bb39':'#bcd559':i%2?'#658837':'#345d36'
      oval(u,v,r,r*1.22,winter&&light?'#ddebf1':hue,null)
      if(i%3===0) line([u-r*.7,v-1,u,v-r*.62,u+r*.6,v-1],light?'#fbffd099':'#97be6599',1.25)
    }
  })
}

// Stagger round logs on the ground behind the kitchen garden, with the cut ends facing the gate.
function estateWoodpile() {
  at(.47,2.14,0,()=>{
    ctx.scale(.62,.62)
    for(let i=0;i<3;i++) for(let j=0;j<5-i;j++) timberRoll(0,(j+i*.5)*.436,i*.373)
  })
}

function estateRoses(x,y,w,d,seed) {
  const rand=randomStream(seed)
  block(x,y,0,w,d,.14,wood)
  tile(x+.05,y+.05,.15,w-.1,d-.1,'#755435')
  for(let i=0;i<45*w*d;i++) {
    const [u,v]=iso(x+.1+rand()*(w-.2),y+.1+rand()*(d-.2),.2)
    oval(u,v,6,3,i%2?'#2a7146':'#69a43d','#315934',.7)
    if(i%3) {
      dot(u,v-3,3,['#ff7388','#fffada','#ffb936','#f33746'][i%4],'#a45531',.5)
      dot(u-1,v-4,1.2,'#fff686',null)
    }
  }
}

function estateGarden(n,plan,winter,building=false) {
  const rand=randomStream(149)
  tile(0,0,.001,6.5,7,winter?'#dcebf1':'#9ab94b','#676438',1.8)
  for(let i=0;i<13;i++) tile(i*.5,0,.005,.5,7,i%2?'#f0fcda29':'#2e6a3a0c',null)
  for(let i=0;i<550;i++) {
    const [u,v]=iso(rand()*6.5,rand()*7)
    line([u,v,u+2,v-2],winter?'#fff':i%2?'#d0e484':'#648e38',1)
  }
  for(const [a,b] of [[.28,.27],[.26,1.5],[.28,3.54],[6.19,.25],[6.23,1.89]]) {
    estateTree(a,b,67+rand()*56,winter)
  }
  for(let i=0;i<10;i++) {
    const drift=n?0:.62*(9-i)/9
    const width=n?.91+n*.09:.82
    const x=3.25-width/2+drift,y=3.42+i*.353
    tile(x,y,.014,width,.334,n?'#f7d8ab':'#b0a18a',n?'#ab8669':'#836a52',.86)
    if(n>=2) tile(x+.11,y,.015,width-.22,.33,'#f8eaca',null)
  }

  // The cut ends are west of the cabin. Its front wall hides the back rows of timber.
  if(n===0) estateWoodpile()
  if(!building) estateBuilding(n,plan)
  if(n<3) {
    for(let i=0;i<3;i++) {
      const x=.68+.56*i
      block(x,4.55,0,.46,1.43,.09,wood)
      tile(x+.02,4.57,.1,.42,1.39,'#825938',ink,.65)
      for(let j=0;j<4;j++) at(x+.22,4.73+j*.36,.11,()=>{
        dot(0,-3,6,i===1?'#e7822e':'#a7c43c',ink,1)
        for(let k=-1;k<=1;k++) oval(4*k,-8+3*Math.abs(k),3,5,k===-1?'#b8d84e':'#589844','#365831',.8)
      })
    }
    for(const a of [4.57,6.06]) block(a,4.73,0,.07,.07,1.31,wood)
    if(!winter) estateRoses(4.43,5.55,1.57,.52,192)
  } else {
    at(1.47,5.09,0,()=>{
      oval(5,5,56,28,'#242a3740',null)
      oval(0,0,51,25,'#aba08b')
      oval(0,-7,51,25,'#fff1c8')
      oval(0,-7,45,21,gradient(0,-26,0,13,'#286187','#6fe4d2'),ink,1)
      oval(0,-7,15,7,'#a9a599')
      rect(-6,-33,12,25,gradient(-7,0,6,0,'#b78356','#fff3c9','#ad845d'),ink,1)
      oval(0,-26,18,8,'#be9c74')
      oval(0,-30,20,8,'#ffe5ab')
      oval(0,-30,16,6,'#48cece',ink,.65)
      dot(0,-34,5,n>=4?gold[1]:steel[1],ink,1.2)
    })
    if(n>=4) {
      block(4.28,4.11,0,1.74,2.21,.1,estateStone)
      tile(4.42,4.25,.11,1.46,1.93,'#36cdd3')
      for(let j=0;j<11;j++) {
        const y=4.26+j*.17
        tile(4.43,y,.12,1.44,.15,j%2?'#0066a829':'#ffffff21',null)
      }
      for(const x of [4.67,4.96]) pipe([...iso(x,6.02,.08),...iso(x,6.02,.43),...iso(x,6.29,.43),...iso(x,6.29,.1)],2.3)
    } else {
      for(const y of [4.38,5.45]) estateRoses(4.34,y,1.55,.65,77*y)
    }
  }
  const grade=Math.max(0,n-2)
  for(let i=0;i<7;i++) fence(5.96,i,-1,grade)
  for(const x of [.02,1.02,4.5,5.5]) fence(x,6.43,1,grade)
  for(const x of [2.05,3.95]) pillar(x,6.54,grade)
}

function estateLaundry(t) {
  face(4.61,4.77,1.23,1,()=>{
    line([0,0,36,5,72,0],ink,1.35)
    for(let i=0;i<3;i++) local(5+i*22,i===1?4:2,()=>{
      ctx.transform(1,0,.11*Math.sin(t*3+i)-.12,1,0,0)
      poly(i===1?[0,0,18,0,18,26,12,26,9,11,7,26,0,26]:
        [0,0,6,0,8,2,11,0,16,0,20,7,16,9,15,6,15,22,1,22,1,6,-1,9,-4,7],
        ['#fff0c8','#387e9f','#e25a41'][i],ink,1.1)
      for(const x of [1,13]) rect(x,-3,2,6,'#e0ab63',ink,.7)
    })
  })
}

function estateWater(t,n) {
  at(1.47,5.09,0,()=>{
    for(let j=0;j<8;j++) {
      const sign=j%2?1:-1
      const f=(t*1.35+j/8)%1
      const x=sign*38*f
      const y=-34+28*f-94*f*(1-f)
      line([x,y,x+2*sign,y+(-66+188*f)*.054],'#baffff',2.45)
      dot(x,y,1.5,'white',null)
    }
    for(const k of [-1,1]) {
      const f=(1+t*2+.21*k)%1
      oval(k*35,-6,9*f,4*f,null,'#ddffff',1)
    }
  })
  if(n<4) return
  floor(4.43,4.25,.15,()=>{
    for(let i=0;i<14;i++) {
      const x=9+i*33%46+5*Math.sin(t*2+i),y=4+i*6
      line([x,y,x+5,y+1,x+13,y],'#d2ffffc9',1.7)
    }
    local(34+9*Math.sin(t*.91),37+17*Math.cos(t*.8),()=>{
      ctx.rotate(t*.33)
      dot(0,0,13,null,ink,10)
      dot(0,0,13,null,'#ffecce',7)
      for(let i=0;i<4;i++) {
        rect(-3,9,7,8,'#ee503e',null)
        ctx.rotate(Math.PI/2)
      }
    })
  })
}

// Keep the large masonry cache bounded to the current stage and season.
let estateLayer=''
function drawEstate(s,enqueue,sky) {
  const [x,y]=estateSpot
  if(!inDistrictView(x,y,344)) return
  const n=estateStage(s),plan=estatePlan(n),winter=sky.season===0,t=motionTime(s)
  const building=s.estate?.level===n&&s.estate.buildUntil>s.time
  const key='estate-'+n+'-'+winter+'-'+building
  if(estateLayer!==key) {
    for(const id of layers.keys()) if(id.includes('estate-')) layers.delete(id)
    estateLayer=key
  }
  enqueue(depthAt(x,y),()=>{
    at(x-3.25,y-3.5,0,()=>{
      cached(key,-302,-263,588,604,()=>estateGarden(n,plan,winter,building),1.6)
      if(building) {
        const f=assemblyProgress(s,s.estate)
        const {x,back,width,front,ridge}=plan

        // Reuse the masonry for the translucent outline and the growing section below the cut.
        assemblePart({x,y:back,w:width,d:front-back,height:ridge},f,()=>{
          cached('estate-house-'+n,-302,-263,588,604,()=>estateBuilding(n,plan),1.6)
        })
        siteBarrier(2.6,front+.5,1.3,t)
        craftsperson(t,x+.42,front+.18,0,1,false)
        craftsperson(t,x+width-.19,front+.18,0,-1,false,2)
        workSign(3.25,(front+back)/2,ridge+.42,f,tr('Anwesen'))
        return
      }
      const [u,v,h]=estateChimney(plan)
      at(u,v,h,()=>local(n?0:7,0,()=>engineSmoke(t,26,66,winter?.72:.36)))
      if(n<3) estateLaundry(t)
      else estateWater(t,n)
      if(n>=4) at(3.24,(plan.back+plan.front)/2,plan.ridge+1.27,()=>{
        const a=3*Math.sin(t*4.1),b=4*Math.sin(t*4.1+1.76)
        poly([0,0,18,a,36,b,29,8+b,36,16+b,18,16+a,0,16],'#a32e3e',ink,1.25)
        poly([5,12,3,4,8,8,11,3,14,8,19,4,17,12],gold[1],'#793621',.7)
        if(n===5) glint(-5,-4,t)
      })
      if(sky.night) {
        warmLight(n?3.25:3.88,plan.front,.92,52,sky.night*.92)
        if(n>=3) for(const a of [2.27,4.18]) warmLight(a,6.76,1.49,40,sky.night)
      }
    })
    const detail=mark(wealth(s))+' Firmenvermögen'
    hitBox('estate',x,y-.85,-.83,Math.round((plan.width+plan.front-plan.back)*dx),113+plan.ridge*unit,'Anwesen',detail)
    for(const a of [x-1.6,x,x+1.6]) hitBox('estate',a,y+1.82,-.8,151,131,'Anwesen',detail)
  })
}
