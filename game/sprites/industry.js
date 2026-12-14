'use strict'

// Miniatures share a 40 × 36 drawing area. Their feet sit at y = 0 on both worktables and lab cards.
const enamelBlue=['#bde6f8','#519bc7','#2f638e']
const enamelMint=['#adf1d6','#29ac98','#12716c']
const enamelIvory=['#fffcec','#e6e3d2','#91a3a8']

function sampleWheel(x,y,r,spokes=false,angle=0) {
  local(x,y,()=>{
    ctx.transform(.88,-.5,0,1,0,0)
    dot(-1,-.5,r,'#2c3037',ink,1)
    dot(0,0,r,spokes?'#fff5cd70':'#434854',ink,1.3)
    if(spokes) {
      ctx.rotate(angle)
      for(let i=0;i<4;i++) {
        line([-r,0,r,0],'#667580',.7)
        ctx.rotate(Math.PI/4)
      }
    }
    dot(0,0,r*(spokes?.25:.52),enamelIvory[0],ink,.85)
    dot(0,0,r*.18,'#627988',null)
  })
}

function sampleBike(id) {
  const motor=id===11
  const electric=id===54
  const mountain=id===47
  const color=motor?'#c73b27':electric?'#25cbbd':mountain?'#fb762a':'#2e8eba'
  const rear=[11,-14],front=[-11,-2]
  for(const [x,y] of [rear,front]) {
    sampleWheel(x,y,motor?6.6:6.1,!motor)
    if(mountain) for(let j=0;j<12;j++) {
      const u=Math.cos(j*.524)*5.7
      dot(x+u,y+Math.sin(j*.524)*6.45-u*.57,.87,ink,null)
    }
  }
  const hub=[1,-7]
  line([...rear,...hub,-9,-11,3,-17,...hub,...rear,3,-17],ink,motor?4:3.1)
  line([...rear,...hub,-9,-11,3,-17,...hub,...rear,3,-17],color,motor?2.3:1.55)
  limb([...front,-9,-15,-7,-17],'#b4cad2',1.45)
  line([-11,-18,-7,-17,-3,-14],ink,2)
  line([3,-17,2,-19,7,-21],ink,2.4)
  if(motor) {
    oval(-3,-14,6,3.8,red[1])
    line([-6,-15,-2,-16],gold[0],1.3)
    rect(-4,-11,7,6,steel[1],ink,1,1)
    line([-1,-5,2,-4,14,-10],'#344958',3)
    line([0,-5,12,-10],'#eff5ee',1.1)
    dot(-10,-13,2.6,'#fff5ae',ink,1.1)
    oval(8,-21,6,2.1,'#674538')
  } else {
    if(electric) limb([-6,-10,-1,-8],'#2d6d81',3.3)
    dot(...hub,2.35,'#c7d7d2',ink,.8)
    line([1,-7,4,-5,6,-6],ink,1.25)
    if(!mountain) line([7,-21,16,-26,13,-16],ink,1)
    if(electric) {
      poly([-1,-11,2,-13,1,-10,5,-12,1,-6,1,-9,-3,-7],gold[0],ink,.6)
      rect(7,-26,8,4,steel[2],ink,1,1)
    }
  }
}

function sampleCar(electric) {
  const paint=electric?enamelMint:red
  const glass=gradient(0,-22,2,-8,'#1d4b68','#b4ebe7')
  sampleWheel(-13,-7,3.8)
  const shell=electric?'M-19 -5L-18 -11L-11 -16L-6 -23L6 -28L18 -22L19 -11L-6 4L-18 -1Z':
    'M-19 -5Q-20 -13 -10 -16Q-10 -25 2 -26Q9 -27 13 -21Q20 -20 19 -11L-5 4Q-18 1 -19 -5Z'
  coachwork(shell,gradient(-8,-22,5,-4,paint[0],paint[1],paint[2]),ink,1.35)
  coachwork('M-10 -15L-6 -22Q0 -20 5 -17L2 -10Z',glass,ink,1.3)
  poly([5,-16,10,-19,14,-15,4,-10],glass,ink,1)
  line([-6,-20,-7,-17,-4,-16],'#e1fff9',1.2)
  line([-15,-11,-4,-6,1,-9],paint[0],1.3)
  line([6,-10,6,-6,8,-7,8,-11],paint[2],.9)
  for(const [x,y] of [[-5,0],[13,-11]]) sampleWheel(x,y,3.9)
  line([-18,-5,-9,-1],'#faf3d6',2)
  for(const [x,y] of [[-16,-9],[-8,-5]]) dot(x,y,1.8,'#fff2a1',ink,.9)
  if(electric) poly([4,-10,1,-5,4,-6,2,-1,8,-8,5,-7,7,-11],'#ffff81',ink,.7)
  else line([-14,-7,-11,-6],'#6b3039',2)
}

function sampleTractor(modern) {
  sampleWheel(-14,-8,4)
  if(modern) {
    coachwork('M0 -16L1 -26L8 -31L16 -27L18 -13L9 -10Z',gradient(0,-29,5,-12,...enamelBlue))
    line([1,-26,10,-22,16,-26,10,-22,10,-12],ink,1.35)
    line([1,-27,8,-31,17,-27],green[1],3)
    line([3,-24,5,-18],steel[0],1.3)
  } else {
    limb([7,-12,7,-19,11,-22],wood[2],2.7)
    line([0,-13,-2,-19,-5,-19,0,-22],ink,2)
  }
  coachwork('M-18 -9Q-19 -13 -14 -15L-6 -19Q-3 -21 3 -17L12 -14L-5 -3Q-16 -2 -18 -9Z',
    gradient(-4,-20,1,-7,...green),ink,1.3)
  line([-15,-12,-7,-16,1,-14],green[0],1.5)
  limb([-10,-15,-10,-22,-8,-24],steel[2],1.2)
  sampleWheel(11,-12,8.6)
  sampleWheel(-7,0,4)
  dot(11,-12,3,red[1],ink,1)
  for(let i=0;i<3;i++) line([-15+i*2,-10+i,-15+i*2,-7+i],ink,1)
  coachwork('M1 -10Q0 -22 13 -24Q18 -24 19 -21',null,ink,3.8)
  coachwork('M1 -10Q0 -22 13 -24Q18 -24 19 -21',null,green[1],2)
  dot(-14,-12,1.65,gold[0],ink,.85)
}

function sampleWagon(modern) {
  const c=modern?enamelBlue:brick
  for(const x of [-6,-1,10,15]) sampleWheel(x,-4-x*.577,3.45)
  poly([-19,-10,6,-24,19,-17,19,-12,-6,2,-19,-5],darkSteel[1],ink,1.2)
  poly([-19,-17,6,-31,19,-24,19,-15,-6,-1,-19,-8],c[2],ink,1.25)
  poly([-6,-10,19,-24,19,-15,-6,-1],c[1],ink,1)
  poly([-19,-17,6,-31,19,-24,-6,-10],modern?c[0]:darkSteel[2],ink,1.1)
  for(let i=0;i<5;i++) {
    const x=-4+i*5,y=-11-i*2.88
    line([x,y,x,y+8],ink,1.65)
    line([x+.5,y,x+.5,y+7],c[0],.85)
    if(modern) line([x-11,y-6,x-1,y],steel[1],1)
  }
  for(const y of [-12,-9]) line([-17,y,-9,y+4.6],steel[1],1.15)
  line([-4,-3,17,-15],gold[0],1.1)
  rect(0,-11,4.2,3,enamelIvory[0],ink,.65)
}

function sampleShip(id) {
  const speed=id===32, box=id===44, ferry=id===59
  const paint=speed?'#f7553e':ferry?'#139c91':'#225780'
  poly([-20,-4,-13,-14,8,-26,19,-20,14,-10,-10,4,-18,2],paint,ink,1.5)
  poly([-19,-5,-10,-7,18,-22,7,-27,-14,-15],'#f6ead0',ink,1.1)
  poly([-20,-5,-10,-5,18,-21,16,-17,-10,-2,-19,-2],'#fff4c4',ink,1)
  line([-16,1,-10,3,13,-10],speed?'#ffcb36':'#ef6240',1.8)
  if(speed) {
    poly([-8,-10,-5,-18,7,-24,14,-19,4,-13],'#a2e3ed',ink,1.5)
    line([-5,-17,4,-13,5,-10],ink,1.6)
    line([-11,-12,-4,-9],'#f2663c',2)
    return
  }
  const x=ferry?-7:4,y=ferry?-12:-19
  local(x,y,()=>{
    rect(-3,-8,9,10,'#fffbed',ink,1.3,1)
    rect(-5,-10,13,5,'#fffbed',ink,1,1)
    line([-3,-8,6,-8],ink,1.5)
    if(!ferry) rect(9,-10,4,8,'#d63726',ink,1.2)
  })
  if(ferry) {
    poly([-3,-10,13,-19,13,-28,-2,-19],'#e1f3ed',ink,1.1)
    for(let k=0;k<4;k++) line([k*4,-16-k*2,k*4,-13-k*2],'#324f6b',2)
    line([2,-20,11,-25],'#47c6ce',1.9)
  } else if(box) {
    for(let i=0;i<3;i++) local(-10+i*5,-11-i*2.7,()=>{
      rect(-3,-8,6,10,[gold[1],red[1],enamelMint[1]][i],ink,1)
      line([-1,-7,-1,0],'#ffffff80',1)
    })
  } else {
    line([-8,-12,-8,-25,0,-12],ink,1.35)
    line([-8,-25,-14,-22],red[1],2.7)
    line([-2,-12,1,-14],ink,1.3)
  }
  for(let i=0;i<4;i++) dot(-6+i*5,-2.5-i*2.8,1,'#fff2ab',null)
}

function samplePlane(id,t) {
  const prop=id===13, electric=id===60
  const color=prop?'#ee4830':electric?'#20b89d':'#2876b3'
  const body=prop?'#ffcb40':'#fffbe6'
  poly([-10,-14,-19,-24,-14,-26,6,-18],color,ink,1.35)
  poly([8,-21,8,-29,12,-31,17,-22,20,-20,15,-18],color,ink,1.2)
  coachwork('M-18 -4Q-21 -10 -13 -14L13 -24Q18 -26 18 -22L-7 -4Q-14 1 -18 -4Z',
    gradient(-2,-18,4,-7,body,body,'#86a7bc'),ink,1.4)
  line([-13,-12,-10,-13,-6,-10],'#285572',2.8)
  line([-4,-10,13,-21],color,1.6)
  if(!prop) for(let i=0;i<5;i++) dot(-3+i*3,-13-i*1.6,.8,ink,null)
  poly([-6,-10,1,-15,18,0,14,3],color,ink,1.4)
  line([0,-11,14,1],body,1.5)
  if(prop||electric) {
    const rotor=(x,y)=>local(x,y,()=>{
      ctx.transform(.8,.45,0,1,0,0)
      ctx.rotate(t*12)
      limb([0,-6.8,0,6.8],prop?'#885437':'#bbdfed',1.55)
      dot(0,0,2.3,gold[1],ink,1)
    })
    if(prop) rotor(-14,-6)
    else {rotor(-11,-17);rotor(6,-6)}
  } else {
    for(const [x,y] of [[-13,-20],[7,-5]]) {
      limb([x,y,x+4,y-2],'#cad9df',3)
      dot(x,y,1.8,'#405369',ink,.9)
    }
  }
}

// Furniture uses exactly the same projected joinery as the workshop tables.
function sampleWoodwork(id,modern=false) {
  local(0,-4,()=>{
    const scale=id===10||id===24?.306:.352
    ctx.scale(scale,scale)
    const w=id===10?.9:1.28,d=id===10?.88:.81
    const x=-w/2,y=-d/2
    if(id===9) {
      for(let j=0;j<3;j++) for(let i=0;i<3;i++) {
        const a=x+i*.35
        block(a,-.67,j*.24,.34,1.34,.235,wood,ink,2.4)
        line([...iso(a+.09,-.58,j*.24+.24),...iso(a+.12,.5,j*.24+.24)],'#a0663f',1.7)
      }
      for(const b of [-.46,.31]) {
        tile(x-.01,b,.715,1.08,.085,darkSteel[1],ink,1)
        block(x+1.04,b,0,.03,.085,.72,darkSteel,ink,1)
      }
      return
    }
    const timber=modern?enamelIvory:wood
    if(id===31) {
      const c=modern?denim:brick
      for(const a of [-.54,.48]) limb([...iso(a,.27,0),...iso(a,.27,.25)],wood[2],4)
      limb([...iso(.6,-.21,.36),...iso(.6,.35,.36)],c[2],11)
      face(x,-y,.55,1,()=>rect(0,0,61,17,c[2],ink,3,5))
      face(x,y+.12,.92,1,()=>{
        rect(0,-12,61,38,gradient(0,-12,0,24,...c),ink,3.8,9)
        for(let i=0;i<2;i++) {
          const u=4+i*27
          rect(u,-9,26,24,c[1],c[2],2,6)
          dot(u+13,1,2.4,c[2],null)
        }
      })
      floor(0,0,.54,()=>{
        for(let i=0;i<2;i++) rect(-26+i*26,-11,26,32,c[0],ink,2.6,6)
      })
      for(const a of [-.59,.59]) {
        limb([...iso(a,-.21,.65),...iso(a,.38,.65)],c[1],10)
        at(a,.38,.58,()=>oval(0,0,6,9,c[0],ink,2.3))
      }
      return
    }
    for(const a of [x+.06,-x-.12]) for(const b of [y+.09,-y-.15]) {
      limb([...iso(a,b,0),...iso(a,b,.67)],modern?steel[1]:wood[2],4)
    }
    if(id===24) {
      block(x,y,.04,w,d,1.17,timber,ink,3.2)
      block(x-.02,y-.02,1.21,w+.04,d+.04,.07,timber,ink,2.5)
      face(x,-y,1.21,1,()=>{
        for(let i=0;i<2;i++) {
          const u=3+i*28
          rect(u,3,26,52,gradient(u,0,u+26,0,...timber),ink,1.85,2)
          if(modern) {
            rect(u+3,6,20,45,gradient(0,5,20,30,...enamelBlue),ink,1.5)
            line([u+7,27,u+19,11],enamelIvory[0],2.7)
            line([25+i*11,18,25+i*11,39],ink,3)
          } else {
            for(let j=0;j<2;j++) rect(u+5,7+24*j,16,19,wood[0],wood[2],1.9,2)
            dot(27+i*8,30,2.8,gold[0],ink,1.6)
          }
        }
      })
      face(-x,-y,1.19,-1,()=>rect(4,4,30,46,null,timber[1],2))
      return
    }
    block(x,y,.66,w,d,.12,timber,ink,3)
    if(modern) {
      at(.16,-.15,.78,()=>{
        rect(-3,-17,6,17,steel[2],ink,1)
        rect(-19,-34,38,25,darkSteel[2],ink,2,2)
        rect(-16,-31,32,19,gradient(0,-31,0,-12,...enamelBlue),null)
      })
      tile(-.14,.11,.8,.58,.2,steel[0],ink,2)
      return
    }
    if(id===10) {
      for(const a of [x+.03,-x-.14]) block(a,y,.76,.11,.11,.69,wood,ink,2.5)
      block(x,y,1.25,w,.14,.19,wood,ink,2.6)
      block(x,y,1.02,w,.1,.11,wood,ink,2.6)
      tile(x+.1,y+.18,.79,w-.2,d-.23,'#bc5637',ink,2)
    } else {
      block(.08,y,.06,.49,d,.59,wood,ink,2.8)
      for(const h of [.11,.35]) {
        block(.1,-y,h,.44,.03,.21,wood,ink,1.5)
        block(.24,-y+.04,h+.07,.14,.02,.04,gold,ink,1.1)
      }
      tile(x+.36,y+.33,.79,.51,.36,'#fffae8',ink,1.8)
      at(-.47,-.15,.8,()=>{
        oval(0,0,6,3,'#ecba4e')
        limb([0,0,0,-13],'#fff4cd',1.7)
        poly([-7,-9,-4,-16,4,-16,7,-9],'#386556',ink,2)
      })
    }
  })
}

function sampleClothing(id) {
  if(id===29) {
    poly([-11,-29,10,-29,14,0,4,1,0,-17,-3,1,-14,0],gradient(-9,0,11,0,'#426697','#70a3ce','#2b5485'))
    for(const dir of [-1,1]) {
      line([dir*8,-23,dir*8,-13,dir*10,-3],'#b2d8e994',1.8)
      line([dir*4,-25,dir*7,-21,dir*10,-20],'#ffc376',1.1)
      line([dir*5,-2,dir*13,-3],'#ffda91',1)
    }
    rect(-11,-28,21,3.5,'#ad6335',ink,1,1)
    rect(-2,-28,4,3.5,'#ffd55a',ink,1,1)
    return
  }
  const short=id===17,hood=id===30||id===61
  const palette=short?enamelBlue:id===30?gold:enamelMint
  const sleeve=short?-13:-4
  if(hood) oval(0,-24,9,7,palette[1],ink,1.4)
  poly([-7,-26,7,-26,14,-22,18,sleeve,12,sleeve+2,9,-14,11,0,-11,0,-9,-14,-12,sleeve+2,-18,sleeve,-14,-22],
    gradient(-14,-18,14,-6,...palette),ink,1.4)
  poly([-6,-27,0,-22,-5,-18,-9,-24],palette[0],ink,1.2)
  poly([6,-27,0,-22,5,-18,9,-24],palette[0],ink,1.2)
  line([0,-22,0,-1],ink,1)
  for(const z of [-17,-12,-7,-3]) dot(1.7,z,.89,'#ffefac',ink,.65)
  if(hood) {
    for(const x of [-9,3]) rect(x,-10,6,6,palette[1],ink,.85,1)
    line([-9,-13,9,-13],id===61?'#ddff72':'#f6e1aa',1.9)
  } else rect(3,-16,5,5,'#8dc6da',ink,.8,1)
}

function sampleRoll(x,y,c,paper) {
  local(x,y,()=>{
    const r=paper?8:4.7
    poly([-r,0,-r,-18,r,-18,r,0],gradient(-r,0,r,0,c[2],c[0],c[1]),ink,1.25)
    oval(0,0,r,r*.49,c[1],ink,1.1)
    rect(-r+.6,-4,r*2-1.2,4,gradient(-r,0,r,0,c[2],c[0],c[1]),null)
    oval(0,-18,r,r*.49,c[0],ink,1.25)
    oval(0,-18,r*.55,r*.28,paper?'#af7146':c[2],ink,.85)
    if(!paper) rect(-r,-8,r*2,4,'#ffe9b7',ink,.85)
  })
}

function sampleSewing(t) {
  poly([-17,-4,4,-10,18,-5,-5,2],wood[0],ink,1.45)
  poly([-17,-4,-5,2,18,-5,18,-1,-5,6,-17,0],wood[1],ink,1.3)
  coachwork('M4 -7Q7 -19 -3 -17L-8 -16L-8 -12L-14 -12L-14 -20Q-14 -23 -8 -23L6 -23Q14 -23 12 -16L10 -7Z',
    gradient(0,-25,0,-7,'#729198','#263c47','#152536'),ink,1.5)
  dot(13,-19,5,'#738e98',ink,1.3)
  line([13,-19,13+Math.cos(t*9)*4,-19+Math.sin(t*9)*4],'#fff2c9',1.1)
  rect(-4,-28,5,5,'#d94f38',ink,1)
  line([-11,-12,-11,-6+Math.sin(t*10)*1.8],ink,1.2)
  line([-13,-6,-5,-3,1,-5],'#e85848',2.4)
  line([-11,-20,4,-20,7,-17],gold[1],1.3)
  dot(7,-13,1.7,gold[0],ink,.9)
}

function sampleRim(tyre,t) {
  local(0,-11,()=>{
    ctx.transform(.92,-.22,0,1,0,0)
    const r=tyre?13:12
    dot(-3,-2,r,tyre?'#2a2f37':steel[1],ink,1.4)
    dot(0,0,r,tyre?'#404450':steel[0],ink,1.4)
    dot(0,0,tyre?7:10,'#223549',tyre?'#6d7370':'#adbec7',1.6)
    if(tyre) dot(0,0,5,'#bbc7be',ink,.95)
    ctx.rotate(t)
    const count=tyre?15:6
    for(let i=0;i<count;i++) {
      if(tyre) line([10,-2,13,-1],'#1b2431',1.7)
      else poly([-1,1,8,-4,10,-2,3,2],steel[0],steel[1],.75)
      ctx.rotate(2*Math.PI/count)
    }
    if(!tyre) dot(0,0,3.3,steel[1],ink,1)
  })
}

function sampleEngine(t) {
  rect(-14,-16,27,15,'#527180',ink,1.4,2)
  for(let i=0;i<3;i++) {
    rect(-13+8*i,-22,7,10,'#c2492b',ink,1,1)
    rect(-12+8*i,-25,5,4,steel[0],ink,1)
    line([-11+8*i,-11,-9+8*i,-14],ink,1.5)
  }
  pipe([-10,-19,-10,-14,-3,-9,4,-9,11,-16,16,-16,16,-24],1.7)
  rect(-14,-4,24,5,'#b85032',ink,1.5,1.5)
  dot(-9,-7,5.4,'#3b4a57',ink,1.2)
  dot(-9,-7,3.6,'#abc0c8',ink,1)
  dot(-9+2.2*Math.cos(t*8),-7+2.2*Math.sin(t*8),.9,ink,null)
}

function sampleBoard(t) {
  rect(-14,-25,28,25,'#348565',ink,1.55,2)
  for(let i=0;i<4;i++) {
    line([-13,-22+i*5,-8+i,-22+i*5,-5,-19+i*4],'#ffd866',.84)
    line([13,-21+i*4,7,-21+i*4,4,-19+i*4],'#ffdc62',.84)
    dot(10,-21+i*4,1,steel[0],null)
  }
  rect(-6,-19,12,12,ink,'#b6bd9c',.85,1)
  dot(-3,-16,1.2,'#acdfd9',null)
  for(let i=0;i<6;i++) rect(-8+i*3,-4,2,4,'#ffd753',null)
  dot(-10,-6,1.6,Math.sin(t*4)>0?'#abff62':'#639d3f',ink,.7)
}

// A curved tube with wooden cheeks becomes a shallow panel on a brushed metal foot.
function sampleComputer(id,t,modern) {
  const tv=id===39,laptop=id===51
  const body=modern?darkSteel:tv?wood:laptop?denim:enamelIvory
  const w=laptop||tv||modern?17:13
  const h=tv?19:laptop?18:20
  const y=laptop?-5:-7
  if(tv&&!modern) {
    line([-9,-32,0,-25,10,-32],ink,1.3)
    for(const x of [-10,9]) limb([x,-6,x*1.24,1],wood[2],1.7)
  } else if(!laptop) {
    oval(-1,-3,10,3.8,body[1],ink,1.2)
    limb([-1,-4,-1,-10],steel[1],5)
  }
  if(!tv&&!laptop&&!modern) {
    rect(7,-24,12,22,gradient(8,0,19,0,...body),ink,1.2,2)
    for(const v of [-20,-17]) line([10,v,17,v],ink,1.4)
    for(let i=0;i<4;i++) line([14,-13+i*2,17,-13+i*2],steel[2],1)
    dot(10,-6,1.6,green[1],ink,.85)
  }
  local(!tv&&!laptop&&!modern?-5:0,y,()=>{
    if(!modern&&!laptop) {
      rect(3-w,-h-3,2*w,h,gradient(-6,-h,5,-4,...body),ink,1.4,4)
      for(let i=0;i<3;i++) line([w,-h+4+3*i,w+2,-h+3+3*i],body[2],1.2)
    }
    const knobs=tv&&!modern
    rect(-w,-h,w*2,h,gradient(-5,-h,2,1,...body),ink,1.4,modern?2:4)
    const span=2*w-(knobs?11:4)
    const screen=gradient(-9,-h,5,0,...(modern?['#1373ac','#60d8d1','#96d6ee']:['#1b3853','#5a9a9e','#2f576d']))
    rect(-w+2,-h+2,span,h-4,screen,ink,1.25,modern?1:3.3)
    if(knobs) {
      for(const v of [-14,-9]) dot(12.5,v,1.9,gold[0],ink,.85)
      for(const v of [-5,-3]) line([10,v,15,v],ink,.8)
    }
    if(tv) {
      const r=w-(modern?3:10)
      dot(r-3,-13,2.1,gold[0],null)
      poly([3-w,-6,9-w,-12,14-w,-8,r-6,-10,r,-5,r,-3,3-w,-3],enamelMint[2],null)
    } else {
      rect(-w+5,-h+5,modern?16:12,h-10,modern?'#daefec':'#172f3e','#99f8db',.8,.7)
      line([7-w,8-h,10-w,10-h,7-w,12-h],modern?enamelBlue[2]:green[0],1.2)
      if(Math.sin(t*6)>0) line([12-w,12-h,15-w,12-h],gold[1],1.4)
    }
    line([4-w,9-h,8-w,4-h,12-w,4-h],'#e1fff7ac',1.45)
    dot(w-2,-1,1,'#93ff74',null)
  })
  if(tv) return
  poly([-13,-5,13,-5,18,1,17,3,-17,3,-18,1],modern?steel[1]:body[1],ink,1.2)
  poly([-13,-5,13,-5,18,1,-18,1],laptop?steel[0]:enamelIvory[0],ink,.85)
  for(const v of [-3.6,-1.7]) for(let i=-4;i<=4;i++) line([3*i-1,v,3*i+.8,v],ink,1.2)
}

function sampleFan(x,y,r,t) {
  local(x,y,()=>{
    dot(0,0,r,'#314450',ink,1.2)
    ctx.rotate(t*6)
    for(let i=0;i<5;i++) {
      oval(0,r*.44,r*.2,r*.46,'#91bfc1',ink,.65)
      ctx.rotate(Math.PI*.4)
    }
    dot(0,0,r*.23,steel[0],ink,.9)
  })
}

function sampleAppliance(id,t,modern) {
  const wide=id===58,fridge=id===37
  const w=wide?16:fridge?10:12,h=wide?21:28
  const c=modern?steel:wide?enamelIvory:fridge?['#fff7ca','#f7be76','#cc6b3b']:enamelMint
  const steelTrim=gradient(-9,-5,9,-14,steel[2],steel[0],steel[1],steel[0])
  for(const x of [-w+3,w-3]) line([x,-4,x,1],ink,3)
  rect(4-w,-h-2,2*w,h,gradient(0,-h,0,-3,...c),ink,1.2,3)
  rect(-w,-h,2*w,h,gradient(-w,0,w,0,c[1],c[0],c[1],c[2]),ink,1.5,modern?2:4)
  if(wide) {
    sampleFan(-4,-11,9,t)
    for(let i=0;i<6;i++) line([7,-17+i*2.35,13,-17+i*2.35],darkSteel[1],1.15)
    for(let i=-6;i<=6;i+=3) line([-4+i,-17,-4+i,-5],'#ffffff88',.8)
    return
  }
  if(fridge) {
    if(modern) {
      line([0,-27,0,-1],ink,1.3)
      for(const x of [-2,2]) limb([x,-19,x,-9],steel[0],1.1)
      rect(3,-22,5,6,ink,null,0,1.2)
      line([4,-20,7,-20],enamelMint[0],1)
    } else {
      line([-10,-19,10,-19],ink,1.2)
      for(const y of [-23,-14]) limb([-8,y,-3,y],steel[0],1.65)
      line([3,-24,7,-24],red[2],1.2)
      line([-7,-9,-7,-5,-5,-3],c[0],1.5)
    }
    return
  }
  rect(-10,-26,20,6,steelTrim,ink,1,1.5)
  dot(-5,-23,1.8,modern?ink:gold[0],ink,.85)
  if(modern) rect(0,-25,8,4,ink,null,0,.8)
  for(const x of [2,6]) dot(x,-23,1,x===2?red[1]:green[0],null)
  dot(0,-10,8.5,steelTrim,ink,1.25)
  dot(0,-10,6.1,'#387996',ink,1.15)
  local(0,-10,()=>{
    ctx.rotate(t*3)
    oval(1,2.4,4.4,2.2,'#fffde5',null)
    dot(-2,-2.5,1.4,'#b8eeee',null)
  })
  line([-5,-11,-2,-14,0,-14],'#ecfffd',1.25)
}

// A single articulated arm is visible in the catalogue and on the assembly line.
function assemblyArm(t,paint=gold,welder=null) {
  const joint=[-10+4*Math.sin(t),-21+3*Math.cos(t)]
  const wrist=[9+5*Math.sin(t),-21+7*Math.cos(t)]
  rect(-14,-4,20,6,darkSteel[1],ink,1.3,1)
  limb([-3,-5,...joint,...wrist],paint[1],5.3)
  line([-2,-6,joint[0]+1,joint[1],wrist[0],wrist[1]-1],paint[0],1.3)
  for(const [x,y] of [[-3,-6],joint,wrist]) {
    dot(x,y,4.2,paint[1],ink,1.3)
    dot(x,y,2,steel[0],ink,.85)
  }
  local(...wrist,()=>{
    if(welder!==null) {
      limb([0,4,0,13],'#acc3ce',2.7)
      line([0,14,0,18],ink,1.8)
      if(welder&&Math.cos(t)>.62) local(0,18,()=>stationSpark(0,0,0,t/(2*Math.PI)))
      return
    }
    const open=2.8+1.6*Math.sin(t*2)
    line([0,4,0,6,-open,7,-open,11],ink,2)
    line([0,6,open,7,open,11],ink,2)
  })
}

function sampleMill(print,t,modern) {
  if(print) {
    dot(0,-26,5.5,red[1],ink,1.3)
    dot(0,-26,2,steel[1],ink,1)
    coachwork('M0 -27Q13 -33 12 -23L6 -18',null,red[1],1.4)
    for(const x of [-12,12]) limb([x,-21,x,0],steel[1],2.8)
    limb([-14,-22,14,-22],enamelBlue[2],3.7)
    rect(-15,-4,30,6,darkSteel[1],ink,1.2,2)
    for(let i=0;i<4;i++) oval(0,-5-i*1.6,7-i*.8,2,gold[1],red[2],.9)
    local(Math.sin(t*5)*4,0,()=>{
      rect(-4,-22,8,7,enamelMint[1],ink,1.2,1.6)
      poly([-3,-15,3,-15,0,-11],gold[1],ink,1)
    })
    return
  }
  const c=modern?steel:enamelMint
  rect(-10,-31,25,29,c[2],ink,1.35,3)
  rect(-14,-29,28,30,gradient(-11,0,10,0,...c),ink,1.45,3)
  rect(-10,-25,19,21,'#c7e1da',ink,1.1)
  line([-8,-10,8,-10],steel[1],2)
  rect(-6,-9,12,5,steel[1],ink,1)
  local(Math.sin(t*3)*5,Math.abs(Math.cos(t*2))*3,()=>{
    rect(-4,-25,8,7,gradient(-4,0,4,0,...steel),ink,1.1,1)
    poly([-3,-18,3,-18,0,-12],steel[1],ink,1.2)
  })
  rect(5,-21,12,16,steel[0],ink,1.2,2)
  rect(7,-19,8,6,modern?enamelBlue[2]:ink,null)
  for(const x of [8,12]) dot(x,-9,1.5,x===8?red[1]:green[1],ink,.9)
}

function sampleSolar() {
  limb([0,-11,0,1],steel[1],2.2)
  line([-6,2,6,2],ink,2.4)
  local(-10,-28,()=>{
    ctx.transform(.92,.44,-.46,.77,0,0)
    rect(0,0,31,20,'#255286','#203444',2)
    for(let i=1;i<5;i++) line([i*6.2,0,i*6.2,20],'#c1d9e3',.9)
    for(const y of [6.7,13.3]) line([0,y,31,y],'#c1d9e3',1)
    poly([1,1,16,1,7,19,1,19],'#f4fcff3b',null)
  })
}

function samplePhone(smart,t,modern) {
  if(!smart&&modern) {
    rect(-8,-28,16,29,gradient(-7,0,7,0,...denim),ink,1.3,6)
    rect(-6,-23,12,11,green[0],ink,1,2)
    line([-3,-25,3,-25],steel[0],1.4)
    line([-4,-16,-2,-18,0,-16,3,-20],ink,1)
    for(let i=0;i<9;i++) oval(-4+i%3*4,-10+Math.floor(i/3)*3,1.6,1,steel[0],null)
    return
  }
  if(!smart) {
    rect(-6,-31,3,7,ink,ink,.6,1)
    rect(-9,-25,18,26,'#54677b',ink,1.5,4)
    rect(-6,-22,12,8,'#bbc985',ink,1.1,1)
    line([-4,-20,1,-20],'#53663e',1)
    for(let i=0;i<9;i++) rect(-6+i%3*4.4,-12+Math.floor(i/3)*3.6,3.2,2.35,i===0?'#62d589':'#dfeddb',ink,.8,1)
    return
  }
  rect(-9,-29,18,30,'#31495d',ink,1.5,3)
  rect(-7.5,-27,15,modern?26:23,gradient(0,-26,6,-6,'#57d5c9','#4978cb','#684291'),ink,.75,2)
  if(!modern) dot(0,-1.7,1.5,steel[0],ink,.7)
  else rect(-3,-28,6,3,ink,null,0,1.5)
  for(let i=0;i<9;i++) rect(-6+i%3*4.4,-23+Math.floor(i/3)*4.5,3.45,3.5,[red[0],gold[0],enamelMint[0],steel[0]][i%4],null,0,.7)
  line([-2,-27,2,-27],ink,1.5)
  if(Math.sin(t*4)>0) dot(5,-22,1.55,red[1],'white',.5)
}

function sampleDrone(t) {
  rect(-6,-13,12,12,wood[1],ink,1.3,1)
  rect(-1,-12,3,10,wood[0],null)
  for(const a of [-1,1]) for(const b of [-1,1]) {
    const x=a*12,y=-18+6*b
    limb([a*3,-17,x,y],steel[0],2.3)
    local(x,y-2,()=>{
      oval(0,0,8,3.4,'#86cce14b',ink,.9)
      ctx.scale(1,.4)
      ctx.rotate(a*b*t*16)
      line([-7,0,7,0],ink,2.1)
      dot(0,0,1.8,gold[1])
    })
  }
  oval(0,-17,8,4.3,enamelIvory[0])
  dot(0,-15,2.15,'#57b0bf',ink,1.1)
}

const redesignYear={1:1985,3:1995,4:1990,5:2005,11:1990,23:1995,24:1980,31:1990,
  34:1980,35:1985,37:1995,38:1990,39:2005,41:2000,45:2000,48:2001,51:2010,55:2018}

// Only the electric car line builds the dedicated EV model.
function factoryCarModel(s) {
  const model=streetModel(s.month,0)
  return model==='electric'?'sport':model
}

// Change cache keys on model launches rather than on every passing year.
function productEdition(id) {
  if(id===12&&year(state)>=1960) return factoryCarModel(state)
  if(id===33) return year(state)>=2015?2015:year(state)>=1980?1980:0
  return year(state)>=redesignYear[id]?1:0
}

const paintedProducts={10:'holzstuhl',11:'motorrad',12:'werkswagen',13:'sportflugzeug',14:'kuestenfrachter',33:'laster'}
function productArt(id,edition) {
  if(id===44||id===11&&edition) return 'verkehrstechnik'
  if(id===12&&edition) return compactFrames[edition]?'jahrgaenge':'strassenverkehr'
  if(id===33&&edition) return 'spedition'
  if(id===53) return 'strassenverkehr'
  return paintedProducts[id]
}
function paintedSample(id,name,edition) {
  ctx.imageSmoothingQuality='high'
  if(name==='verkehrstechnik') {
    const scale=id===11?.28:.103
    ctx.translate(0,id===11?-2:-10)
    ctx.scale(scale,scale)
    return transportSprite(id===11?'bike':'ship')
  }
  if(name==='jahrgaenge'||name==='strassenverkehr') {
    const scale=36/(compactFrames[edition]?.span||191)
    ctx.translate(0,-7)
    ctx.scale(scale,scale)
    motor(id===53?'electric':edition,0,0)
    return
  }
  if(name==='spedition') {
    ctx.translate(0,-6)
    ctx.scale(.136,.136)
    return modernTruck(false,edition)
  }
  sprite(name,0,0,id===10?25:40,.92)
}

function industryProduct(id,t) {
  const edition=productEdition(id)
  const name=productArt(id,edition)
  if(name&&assets[name].naturalWidth) {
    cached('mini-'+id+'-'+edition,-25,-38,50,48,()=>paintedSample(id,name,edition),3)
    if(id===13) local(10,-9,()=>{
      ctx.rotate(t*4)
      oval(0,0,1,6,'#374650',ink,.6)
      dot(0,0,1,'#ffb835',null)
    })
    return
  }
  switch(id) {
    case 9: case 10: case 23: case 24: case 31: return sampleWoodwork(id,edition)
    case 11: case 22: case 47: case 54: return sampleBike(id)
    case 12: case 53: return sampleCar(id===53)
    case 13: case 36: case 60: return samplePlane(id,t)
    case 14: case 32: case 44: case 59: return sampleShip(id)
    case 15:
      for(const y of [-5,3]) {
        poly([-17,y-5,8,y-20,17,y-16,-8,y-1],steel[1],ink,1.2)
        poly([-12,y-8,13,y-23,13,y-14,-12,y+1],steel[2],ink,1.2)
        poly([-18,y-11,7,y-26,17,y-21,-8,y-6],steel[0],ink,1.3)
        line([-18,y-10,-9,y-5,-13,y-7,-13,y-2,-9,y],ink,1.4)
      }
      break
    case 16:
      sampleRoll(-8,-5,red,false)
      sampleRoll(8,-5,enamelMint,false)
      sampleRoll(0,0,gold,false)
      break
    case 17: case 29: case 30: case 61: return sampleClothing(id)
    case 18:
      line([0,-26,0,-1,4,2,7,-2],ink,2.1)
      coachwork('M-17 -12Q-15 -25 0 -26Q15 -25 17 -12Q9 -16 6 -10Q0 -14 -6 -10Q-9 -16 -17 -12Z',
        gradient(0,-27,0,-11,red[0],red[1],red[2]),ink,1.4)
      coachwork('M-6 -10Q-5 -22 0 -26Q6 -20 6 -10Q0 -14 -6 -10Z','#ffde75',ink,1.1)
      dot(0,-27,1.75,ink,null)
      break
    case 19: case 42: return sampleRim(id===19,id===19?0:t)
    case 20:
      limb([0,-1,1,-11,7,-16],steel[1],3.7)
      rect(-6,-2,13,4,'#3b4e56',ink,1,1.8)
      coachwork('M-16 -23Q-16 -28 -7 -28L12 -25Q19 -24 17 -16Q16 -10 8 -11L-12 -14Q-18 -14 -16 -23Z',
        gradient(-12,-27,10,-10,'#5394af','#c9ecee','#6ca9ca'),ink,2.6)
      line([-11,-18,-5,-25,-7,-18,-2,-24],'#f9ffff',1.65)
      break
    case 21: return sampleEngine(t)
    case 25:
      sampleRoll(7,-7,enamelIvory,true)
      sampleRoll(-6,0,enamelIvory,true)
      break
    case 26:
      for(let i=0;i<3;i++) local(0,-2-i*6,()=>{
        const color=[red[1],enamelMint[2],enamelBlue[1]][i]
        poly([-15,-2,2,-10,15,-6,-3,3],color,ink,1.2)
        poly([-3,-2,15,-11,15,-6,-3,3],'#fff4cd',ink,.9)
        poly([-15,-7,2,-15,15,-11,-3,-2],color,ink,1.1)
        poly([-15,-7,-3,-2,-3,3,-15,-2],color,ink,1.2)
        line([-11,-4,-11,-1],gold[0],1.15)
        if(i===2) line([-4,-8,3,-11],gold[0],1.75)
      })
      break
    case 27:
      for(let i=0;i<3;i++) local(-5+i*4,-3+i*2,()=>{
        poly([-12,-14,9,-26,9,-5,-12,6],'#91dae4ac','#245971',1.2)
        line([-9,-8,-4,-16,-6,-10,0,-19],'#e7fffb',1.25)
      })
      break
    case 28: return sampleSewing(t)
    case 34: return sampleTractor(edition)
    case 35: return sampleWagon(edition)
    case 37: case 38: case 58: return sampleAppliance(id,t,edition)
    case 39: case 45: case 51: return sampleComputer(id,t,edition)
    case 40: return sampleBoard(t)
    case 41: case 56: return sampleMill(id===56,t,edition)
    case 43:
      local(0,-6,()=>{
        ctx.scale(.3,.3)
        block(-.95,-.52,0,1.9,1.04,1.04,red,ink,4)
        face(-.95,.52,1.04,1,()=>{
          for(let i=4;i<90;i+=8) line([i,4,i,45],red[2],3.9)
          rect(10,8,20,13,'#fff6cd',ink,2)
        })
        face(.95,.52,1.04,-1,()=>{
          for(let i=4;i<49;i+=13) line([i,5,i,44],steel[1],3.2)
        })
      })
      break
    case 46: return assemblyArm(t*3)
    case 48: case 55: return samplePhone(id===55,t,edition)
    case 49: return sampleSolar()
    case 50:
      oval(0,0,10,3,'#5d916f',ink,.9)
      poly([-3,0,-1,-17,1,-17,3,0],steel[0],ink,1)
      local(0,-17,()=>{
        ctx.rotate(t*2)
        for(let i=0;i<3;i++) {
          poly([0,0,1,-13,3,-6,2,0],steel[0],ink,1)
          line([1,-12,1.75,-9],red[1],1.5)
          ctx.rotate(Math.PI*2/3)
        }
        dot(0,0,2.85,steel[0],ink,1.15)
      })
      break
    case 52:
      for(let j=0;j<2;j++) for(let i=0;i<3;i++) local(i*9-11+j*5,-6+j*5,()=>{
        rect(-4,-17,8,17,gradient(-4,0,4,0,'#2c8a58','#a4f490','#297f54'),ink,1.2)
        oval(0,-17,4,2.1,steel[0],ink,1.2)
        oval(0,-18,2,1.5,steel[2],ink,.85)
      })
      poly([-4,-10,1,-16,0,-10,6,-10,-1,-3,0,-9],gold[0],ink,1)
      break
    case 57: return sampleDrone(t)
  }
}

// The same unfinished piece is shown on the feed tray, on the parts cart and in the buffer.
function componentTray(id,x,y,z) {
  at(x,y,z,()=>{
    ctx.scale(.68,.68)
    oval(0,0,20,9,'#12263842',null)
    const family=productionRecipe(id).family
    if(family==='vehicle') return id===35?truss(true):bareChassis()
    if(family==='aircraft'||id===50) return wingPair(id===50)
    if(family==='shipyard') return bareHull(brick)
    if(family==='furniture') return flatStock(wood,2,darkSteel[2],true)
    if(family==='electronics') return chips(false)
    if(family==='wood') return industryProduct(9,0)
    if(family==='textile') return partBundle(id===16?'dye':'sew',1)
    partBundle(partLists[id][0],1)
  })
}

// All machines are drawn in a two-by-one local footprint. Flipping the screen X axis
// interchanges the two ground axes, so the verticals and the operator side stay aligned.
const industryStations={
  stamp:[green,punchStation],join:[enamelBlue,seamStation],coat:[red,coatingStation],
  mould:[gold,injectionStation],turn:[enamelMint,windingStation],wire:[enamelBlue,windingStation],
  circuit:[green,testingStation],optics:[enamelIvory,measuringStation],sensor:[red,measuringStation],
  recover:[green,recyclingStation],control:[gold,testingStation],
  saw:[green,timberStation],plane:[enamelBlue,timberStation],loom:[wood,weavingStation],
  sew:[enamelMint,weavingStation],dye:[red,vatStation],steel:[red,rollerStation],
  weld:[gold,metalStation],engine:[green,metalStation],rubber:[gold,pressStation],
  mill:[enamelMint,spindleStation],rim:[enamelBlue,spindleStation],mirror:[steel,glassStation],
  auto:[gold,metalStation],wing:[enamelBlue,metalStation],hull:[red,metalStation],
  board:[green,spindleStation],cell:[enamelMint,pressStation],glass:[brick,glassStation],
  print:[darkSteel,spindleStation],solar:[steel,glassStation],pulp:[enamelIvory,rollerStation]
}

// Circular sections follow the same 2:1 ellipse as a circle on the projected workshop floor.
function turnedDrum(x,y,z,r,h,colors,top=r) {
  at(x,y,z,()=>{
    const body=gradient(-r,0,r,0,colors[2],colors[1],colors[0],colors[1],colors[2])
    ctx.beginPath()
    ctx.ellipse(0,0,r,r*.5,0,0,Math.PI)
    ctx.lineTo(-top,-h)
    ctx.ellipse(0,-h,top,top*.5,0,Math.PI,2*Math.PI)
    ctx.closePath()
    paint(body,ink,1.35)
    oval(0,-h,top,top*.5,colors[0],ink,1.2)
  })
}

function stationDial(x,y,r,angle) {
  dot(x,y,r,'#fff6d8',ink,1.5)
  for(const a of [-2,-1,0,1,2]) dot(x+Math.sin(a)*r*.74,y-Math.cos(a)*r*.74,.65,ink,null)
  line([x,y,x+Math.sin(angle)*r*.7,y-Math.cos(angle)*r*.7],'#cc3623',1.45)
  dot(x,y,1,ink,null)
}

// Cast pedestals give way to enamel skirts and later an enclosed, computer-controlled base.
function stationCabinet(colors,era) {
  const panel=era===3?enamelIvory:colors
  for(const x of [.16,1.73]) for(const y of [.22,.79]) turnedDrum(x,y,0,6,6,darkSteel,4)
  block(.14,.11,.11,1.72,.76,.44,panel)
  face(.08,.9,.57,1,()=>{
    const metal=gradient(0,0,0,24,panel[0],panel[1],panel[1],panel[2])
    rect(0,0,86,23,metal,ink,1.45,era<2?6:3)
    rect(3,3,80,17,null,panel[2],1,3)
    if(era===0) {
      for(const x of [13,29]) stationDial(x,11,6,x===13?-.89:.61)
      rect(53,5,21,12,'#ba8144',ink,1,2)
      line([56,9,71,9],'#ffda78',1.5)
      line([58,13,65,13],ink,1.2)
    } else if(era===1) {
      rect(6,5,30,12,panel[2],ink,1,2)
      for(const x of [12,21,30]) {
        dot(x,11,3.8,steel[0],ink,1)
        line([x,11,x+(x===21?2:-2),9],ink,1.3)
      }
    } else {
      rect(6,4,30,14,era===2?'#203f36':'#184961',ink,1.3,2)
      for(let j=0;j<7;j++) {
        const h=3+Math.sin(j*1.6)*2+Math.floor(j*.65)
        rect(9+j*3.6,15-h,2.4,h,era===2?'#71ef88':'#67edff',null)
      }
    }
    if(era) {
      for(let i=0;i<4;i++) poly([53+i*4,17,58+i*4,5,62+i*4,5,57+i*4,17],i%2?ink:gold[1],null)
      dot(77,11,3.4,red[1])
    }
    dot(44,11,6,ink,null)
  })
  face(1.87,.86,.54,-1,()=>{
    rect(0,0,34,19,colors[2],ink,1.4,3)
    for(let i=0;i<6;i++) {
      const x=5+i*4.55
      line([x,5,x-1,14],ink,2.4)
      line([x+1,6,x,14],colors[0],1)
    }
  })
  block(.035,.035,.56,1.93,.93,.095,steel)
  tile(.13,.11,.659,1.74,.78,era===0?'#abbbaf':'#b8cbd0',steel[2],.9)
  for(const x of [.11,1.89]) for(const y of [.08,.92]) at(x,y,.66,()=>oval(0,0,1.7,1,ink,null))
}

function machineEra(o) {
  return shopEra({month:o.age??0})
}

function industryStation(o,[palette,draw]=industryStations[o.type]) {
  const running=o.status==='Läuft'&&!o.stopped&&!o.fitting&&!o.service&&!(o.health<=0)
  const progress=o.progress||0
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    const era=machineEra(o)
    cached('cabinet-'+palette[1]+era,-46,-42,136,124,()=>stationCabinet(palette,era))

    // Tooling repeats its stroke while the workpiece advances exactly once per cycle.
    if(!running&&!progress) {
      cached('tool-'+o.type+era,-46,-108,134,176,()=>draw(o.type,0,palette,false,0,era))
    } else draw(o.type,motionPhase(progress),palette,running,progress,era)
    if(o.output) at(1.6,.68,.73,()=>partBundle(o.type,o.output))

    // The flywheels and arms retain their last position when a part or an operator is missing.
    face(.08,.9,.57,1,()=>{
      const light=o.health<=0?'#ff5738':running?'#9dfb74':o.stopped?'#9babb4':'#ffc336'
      dot(44,11,4.2,light,ink,1.2)
      dot(43,10,1,'#fffde0',null)
    })
    fitAttachments(mountingKit(o),motionPhase(progress)*Math.PI*2,running)
  })
}

function stationRotor(u,v,z,r,turn,side=1,color=gold[1]) {
  face(u,v,z,side,()=>{
    dot(0,0,r,darkSteel[2],ink,1.75)
    dot(0,0,r-2,color,ink,1.1)
    ctx.rotate(turn)
    for(let j=0;j<5;j++) {
      line([0,2,0,r-3],darkSteel[1],2.2)
      ctx.rotate(Math.PI*.4)
    }
    dot(0,0,2.7,enamelIvory[0],ink,1.3)
  })
}

function stationSpark(x,y,z,p) {
  at(x,y,z,()=>{
    dot(0,0,4,'#fffed4',null)
    for(let j=0;j<11;j++) {
      const f=(p*4+j*.391)%1
      const u=(j-5)*4.7*f
      const v=-4*f*(1-f)*(11+(j*17)%23)+5*f
      line([u,v,u*.88,v*.89],j%3?'#ffc130':'#fffca4',2.2-f)
    }
  })
}

function stationVapor(x,y,z,p,color) {
  for(let i=0;i<7;i++) {
    const f=(p+i/7)%1
    at(x,y,z,()=>{
      ctx.globalAlpha*=.73*(1-f)
      oval(9*Math.sin(f*5+i)+f*8,-f*39,3+6*f,4+4*f,color,null)
    })
  }
}

// The die follows the crank. The strip already leaving the guide has visible punch holes.
function punchStation(type,p,paint,running,progress,era) {
  const a=2*Math.PI*p, stroke=(1-Math.cos(a))*.15
  const body=gradient(0,-15,0,41,paint[0],paint[1],paint[2])
  stationRotor(.56,.1,1.71,21,a,1,era?red[1]:gold[1])
  face(.27,.42,1.87,1,()=>{
    rect(0,0,34,56,body,ink,1.8,10)
    rect(6,8,19,44,paint[2],ink,1.3,8)
    for(const x of [4,29]) line([x,19,x,48],paint[0],1)
  })
  block(.38,.34,.67,.96,.46,.12,darkSteel)
  floor(.38,.4,.8,()=>{
    rect(0,0,73,17,gradient(0,0,0,17,steel[0],steel[1],steel[0]),ink,1.2,2)
    for(let i=0;i<3;i++) dot(28+13*(i+progress),8.5,4.8,ink,steel[2],1)
  })
  turnedDrum(.85,.57,1.14-stroke,7,23,steel)
  turnedDrum(.85,.57,1.12-stroke,10,5,darkSteel)
  face(.27,.76,1.88,1,()=>{
    rect(0,0,48,20,body,ink,1.6,8)
    for(let i=0;i<5;i++) line([7+i*3,5,7+i*3,12],ink,1.4)
    dot(35,10,7,steel[2])
    dot(35,10,4,steel[0])
    dot(35+Math.cos(a)*3,10+Math.sin(a)*3,2,gold[1],ink,1)
  })
  if(running&&stroke>.27) stationSpark(.97,.64,.85,p)
}

// A sprung cable and copper torch follow the seam in the jig.
function seamStation(type,p,colors,running) {
  const x=.52+.57*(1-Math.cos(p*2*Math.PI))
  for(const y of [.26,.64]) block(.23,y,.66,1.54,.12,.17,darkSteel)
  for(const u of [.31,1.58]) block(u,.27,.83,.14,.48,.12,steel)
  turnedDrum(.23,.18,.66,9,42,colors)
  turnedDrum(.23,.18,1.51,11,6,gold)
  face(.24,.18,1.63,1,()=>{
    rect(0,0,74,7,steel[1],ink,1.3,3)
    line([3,2,70,2],steel[0],1)
  })
  const head=iso(x,.56,1.53)
  ctx.beginPath()
  ctx.moveTo(...iso(.26,.17,1.27))
  ctx.bezierCurveTo(-8,-93,head[0],head[1]-36,...head)
  paint(null,ink,4)
  paint(null,'#6e808a',1.4)
  pipe([...iso(x,.15,1.59),...iso(x,.56,1.6)],3)
  turnedDrum(x,.57,1.16,6.8,21,colors)
  turnedDrum(x,.57,.97,2.3,10,brick,5.1)
  line([...iso(.46,.61,.855),...iso(x,.61,.855)],running?'#ff8b38':steel[0],3)
  if(running) {
    at(x,.62,.9,()=>dot(0,0,10,'#9bfcff88',null))
    stationSpark(x,.62,.92,p)
  }
}

function coatingStation(type,p,colors,running) {
  const z=1.11+.33*(1-Math.cos(2*Math.PI*p))
  turnedDrum(.87,.55,.66,23,19,steel)
  at(.87,.55,1.06,()=>oval(0,0,19,9,colors[2]))
  pipe([...iso(.23,.19,.68),...iso(.23,.19,1.94),...iso(.87,.19,1.94),...iso(.87,.55,1.94)],3.8)
  for(const [x,c] of [[1.52,enamelBlue],[1.84,gold]]) {
    turnedDrum(x,.53,.66,8,14,c)
    at(x,.53,.95,()=>oval(0,0,6,3,c[2],ink,1))
  }
  for(const x of [.69,1.05]) {
    line([...iso(.86,.55,1.95),...iso(x,.55,z)],ink,1.7)
    turnedDrum(x,.55,z-.15,7,12,colors)
    if(running&&z>1.45) at(x,.55,z-.15,()=>oval(1,9+p*9,2,3,colors[1],ink,.85))
  }
  at(.87,.55,1.05,()=>{
    ctx.beginPath()
    ctx.ellipse(0,0,21,10,0,0,Math.PI)
    paint(null,ink,3.4)
    paint(null,steel[0],1.45)
  })
}

// The feed hopper, screw and split mould share one long injection axis.
function injectionStation(type,p,paint,running) {
  const shift=.22*(1-Math.cos(p*Math.PI*2))
  for(const y of [.22,.73]) pipe([...iso(.21,y,.77),...iso(1.84,y,.77)],2.5)
  pipe([...iso(.24,.5,1.03),...iso(1.33,.5,1.03)],9)
  for(let i=0;i<4;i++) {
    const x=.45+.15*i
    face(x,.5,1.03,-1,()=>dot(0,0,10,null,i%2?red[2]:gold[1],2.4))
  }
  turnedDrum(.48,.49,1.12,5,14,steel)
  turnedDrum(.48,.49,1.38,6,20,paint,17)
  at(.48,.49,1.8,()=>{
    oval(0,0,14,6,paint[2],ink,1.2)
    for(let i=0;i<8;i++) dot(11*Math.cos(i*3),-2+Math.sin(i)*3,2.3,i%2?steel[0]:steel[1],ink,.7)
  })
  for(const x of [1.01,1.2+shift]) {
    block(x,.18,.74,.19,.65,.59,steel)
    face(x+.19,.79,1.28,-1,()=>{
      rect(0,0,26,23,darkSteel[1],ink,1.1,3)
      for(const u of [4,22]) for(const v of [4,19]) dot(u,v,1.35,steel[0],ink,.7)
    })
  }
  if(running&&shift>.29) stationVapor(1.29,.49,1.29,p,'#fff4d8')
}

function windingStation(type,p,paint,running) {
  const a=p*Math.PI*4
  const wire=type==='wire'
  const color=wire?'#cf6727':steel[1]
  for(const y of [.24,.76]) pipe([...iso(.19,y,.76),...iso(1.81,y,.76)],2.6)
  for(const x of [.19,1.48]) {
    face(x,.74,1.4,1,()=>{
      rect(0,0,15,32,paint[1],ink,1.6,6)
      rect(3,4,9,22,paint[2],ink,1,4)
    })
    pipe([...iso(x+.18,.5,.75),...iso(x+.18,.5,1.15)],4)
  }
  const rotor=(x,r,c)=>stationRotor(x,.49,1.15,r,a,-1,c)
  pipe([...iso(.35,.49,1.15),...iso(1.67,.49,1.15)],4.5)
  rotor(.38,15,paint[0])
  if(wire) {
    for(let i=0;i<9;i++) {
      face(.45+i*.087,.49,1.15,-1,()=>{
        dot(0,0,12,color,'#803616',2)
        line([-4,-9,4,-9],'#ffd270',2)
      })
    }
    rotor(1.22,15,gold[1])
    turnedDrum(1.76,.66,.68,9,26,brick)
    for(let i=0;i<5;i++) at(1.76,.66,.78+i*.08,()=>oval(0,0,9,4,null,'#8e3214',1.3))
    line([...iso(.58+.27*(1+Math.sin(a)),.52,1.43),...iso(1.76,.66,1.22)],'#bf4815',1.7)
  } else {
    pipe([...iso(.4,.49,1.15),...iso(1.51,.49,1.15)],8.2)
    rotor(1.52,9,steel[0])
    const x=.53+.43*(1-Math.cos(a*.5))
    block(x,.58,.79,.27,.34,.27,paint)
    pipe([...iso(x+.13,.78,1.06),...iso(x+.11,.63,1.18)],2.8)
    stationRotor(x+.14,.923,.94,7,-a,1,red[1])
    if(running) stationSpark(x+.1,.63,1.16,p)
  }
  rotor(1.78,10,paint[1])
}

// A binocular measuring head focuses on a glass lens. Sensor testing scans an array instead.
function measuringStation(type,p,paint,running) {
  const a=p*Math.PI*2
  if(type==='optics') {
    turnedDrum(.95,.53,.66,21,6,darkSteel)
    turnedDrum(.83,.57,.79,13,4,steel)
    at(.83,.57,.88,()=>{
      oval(0,0,9,5,gradient(-8,0,8,0,'#2cbad3','#e5ffeb','#7dbeef'))
      oval(-3,-2,3,1.3,'#ffffff',null)
    })
    pipe([...iso(1.33,.46,.74),...iso(1.44,.46,1.34),...iso(1.29,.46,1.57),...iso(.91,.46,1.57)],7)
    stationRotor(1.38,.67,1.33,9,a,1,darkSteel[0])
    const z=1.12+.05*(1+Math.cos(a))
    turnedDrum(.85,.55,z,6,16,darkSteel)
    turnedDrum(.85,.55,z+.28,12,12,paint)
    for(const y of [.48,.63]) {
      pipe([...iso(.85,y,z+.48),...iso(.53,y,z+.71)],4.7)
      face(.52,y,z+.71,-1,()=>dot(0,0,5,'#164f63',ink,2.4))
    }
    if(running) at(.85,.55,z,()=>poly([-3,0,3,0,8,11,-8,11],'#97ffff9a',null))
    return
  }
  pipe([...iso(.35,.25,.68),...iso(.35,.25,1.54),...iso(1.32,.25,1.54)],4)
  tile(.4,.26,.68,1.42,.58,'#126666')
  for(let i=0;i<5;i++) {
    const x=.56+i*.27
    turnedDrum(x,.54,.69,6.4,8,darkSteel)
    at(x,.54,.86,()=>oval(0,0,4.4,2.5,gold[1],ink,1))
  }
  const x=.51+.55*(1-Math.cos(a))
  pipe([...iso(x,.26,1.54),...iso(x,.52,1.54)],2.8)
  turnedDrum(x,.54,1.25,8,15,paint)
  turnedDrum(x,.54,1.17,6,5,darkSteel)
  if(running) at(x,.54,1.17,()=>{
    poly([0,0,-12,16,10,16],'#fe5a3580',null)
    line([0,0,0,15],'#ff4834',2)
    oval(0,15,4,2,'#fff269',null)
  })
}

function testingStation(type,p,paint,running) {
  const a=2*Math.PI*p, check=type==='control'
  const x=.84+.4*(1-Math.cos(a))
  pipe([...iso(.28,.2,.67),...iso(.28,.2,1.37),...iso(1.66,.2,1.37)],2)
  face(.12,.62,1.71,1,()=>{
    rect(0,0,31,43,gradient(0,0,0,43,paint[0],paint[1]),ink,1.75,6)
    if(check) stationDial(15,14,11,Math.sin(a)*1.6)
    else {
      rect(3,5,25,20,ink,ink,1.2,4)
      for(const v of [10,15,20]) line([4,v,26,v],'#496b60',.8)
      for(const u of [9,15,21]) line([u,6,u,24],'#496b60',.8)
      const wave=[]
      for(let i=0;i<22;i++) wave.push(5+i,15+Math.sin(i*.42+a)*(running?5:1))
      line(wave,'#98f69b',1.8)
    }
    for(const u of [8,17,25]) dot(u,33,3,u===25?red[1]:steel[0],ink,1.3)
  })
  if(check) {
    turnedDrum(1.28,.6,.66,13,10,steel)
    at(1.28,.6,.87,()=>oval(0,0,9,5,darkSteel[2],ink,1))
    pipe([...iso(x,.2,1.37),...iso(x,.73,1.6)],2.8)
    face(x,.73,1.29,1,()=>{
      dot(0,0,15,'#88edff75',ink,3)
      dot(0,-15,3.8,gold[1])
      line([-7,-5,-3,-9,2,-9],steel[0],2.2)
    })
  } else {
    floor(.78,.32,.67,()=>{
      rect(0,0,51,26,'#24794d',ink,1.5,2)
      for(let i=0;i<6;i++) {
        const u=4+i*8
        line([u,2,u,6,u+3,9,u+3,23],'#f4cb73',1.7)
        dot(u+3,23,1.3,'#fff3c8',ink,.65)
      }
      for(const u of [6,21,36]) rect(u,8,10,10,darkSteel[2],ink,1.2,1.4)
    })
    pipe([...iso(x,.2,1.37),...iso(x,.56,1.37)],3.5)
    turnedDrum(x,.56,1.02,6,18,paint)
    line([...iso(x,.56,1.03),...iso(x,.56,.77)],ink,2.6)
    if(running) stationVapor(x,.56,.75,p,'#e1eff0')
  }
}

function recyclingStation(type,p,paint) {
  const a=p*2*Math.PI
  turnedDrum(.66,.5,.66,19,24,paint)
  turnedDrum(.66,.5,1.12,12,24,steel,28)
  at(.66,.5,1.63,()=>{
    oval(0,0,25,12,darkSteel[2])
    ctx.clip()
    for(let i=0;i<10;i++) {
      const t=(p+i*.3)%1
      local(Math.sin(i*12)*18,Math.cos(i)*8+t*4,()=>{
        ctx.rotate(i+a)
        rect(-3,-4,6,8,[red,gold,green][i%3][1],ink,1)
      })
    }
  })
  stationRotor(.67,.87,.94,11,-a,1,gold[1])
  pipe([...iso(.91,.51,.98),...iso(1.62,.51,.98),...iso(1.62,.51,.86)],6)
  turnedDrum(1.62,.5,.66,13,8,steel)
  at(1.62,.5,.83,()=>{
    for(let i=0;i<11;i++) dot(9*Math.cos(i*4),4*Math.sin(i*5),2.6,i%2?paint[2]:paint[0],ink,.85)
  })
}

// A planked bed carries the workpiece past either an actual rotating saw or a thicknesser drum.
function timberStation(type,p,paint,running,progress) {
  block(.08,.14,.66,1.8,.66,.08,wood)
  for(const a of [.13,.79]) block(.08,a,.74,1.78,.06,.12,darkSteel)
  const slide=progress*.78
  for(let i=0;i<2;i++) {
    block(.01+slide,.24+i*.23,.74,1.12,.22,.12,wood,ink,1)
    line([...iso(.07+slide,.36+i*.23,.86),...iso(.96+slide,.36+i*.23,.86)],'#bb7537',.9)
  }
  if(type==='saw') {
    face(.96,.54,.87,1,()=>{
      ctx.beginPath()
      ctx.rect(-26,-28,52,29)
      ctx.clip()
      ctx.rotate(p*4*Math.PI)
      dot(0,0,19,steel[0],ink,1.4)
      for(let i=0;i<15;i++) {
        poly([-3,-18,2,-23,3,-18],steel[1],ink,1.1)
        ctx.rotate(Math.PI*2/15)
      }
      dot(0,0,8,'#899fa9',ink,1)
      dot(0,0,3,ink)
    })
    block(.22,.18,.79,.15,.11,.95,paint)
    block(.19,.16,1.68,.87,.13,.09,paint)
    pipe([...iso(.99,.23,1.71),...iso(.99,.5,1.65),...iso(.99,.5,1.42)],2)
    if(running) at(.96,.54,.87,()=>{
      for(let i=0;i<8;i++) {
        const a=(p*3+i*.37)%1
        line([5+22*a,-21*a*(1-a)*4,8+22*a,1-21*a*(1-a)*4],'#f4af42',1.9-a)
      }
    })
  } else {
    for(const y of [.09,.77]) face(.54,y,.66,1,()=>{
      rect(0,-45,33,45,gradient(0,-45,0,0,paint[0],paint[1],paint[2]),ink,1.5,9)
      line([4,-8,4,-32,8,-39],paint[0],1.6)
    })
    pipe([...iso(.91,.13,1.24),...iso(.91,.79,1.24)],14)
    block(.61,.12,1.48,.64,.68,.12,paint)
    for(const i of [0,1,2]) pipe([...iso(.46+i*.24,.31,1.55),...iso(.46+i*.24,.72,1.55)],2.8)
    stationRotor(.91,.93,1.17,14,p*Math.PI*4)
    pipe([...iso(.92,.44,1.66),...iso(.92,.44,2.03),...iso(.52,.46,2.03)],4)
    line([...iso(.65,.26,1.67),...iso(1.12,.26,1.67)],enamelIvory[0],2.8)
  }
}

function weavingStation(type,p,paint) {
  const a=p*Math.PI*2
  if(type==='sew') {
    tile(.17,.18,.67,.92,.72,'#e76553')
    for(let i=0;i<5;i++) tile(.25+i*.16,.23,.68,.07,.63,'#fff0c8',null)
    turnedDrum(1.38,.47,.68,13,35,darkSteel,10)
    pipe([...iso(.69,.33,1.45),...iso(1.49,.33,1.45)],8)
    face(.53,.61,1.61,1,()=>{
      rect(0,0,51,14,gradient(0,0,0,14,paint[0],paint[1],paint[2]),ink,1.6,6)
      line([9,7,37,7],'#ffe68a',1.8)
      for(const u of [6,41]) dot(u,7,2.4,gold[1],ink,.85)
    })
    turnedDrum(.65,.52,1.08,6,14,paint,9)
    stationRotor(1.69,.55,1.4,13,a*3,-1,'#4e8b99')
    pipe([...iso(.65,.52,1.17),...iso(.65,.52,.73+.1*Math.sin(a*4))],1.1)
    for(const x of [.9,1.24]) {
      turnedDrum(x,.36,1.61,5,12,x<1?red:gold)
      at(x,.36,1.86,()=>oval(0,0,6,3,enamelIvory[0],ink,1.1))
    }
    line([...iso(.98,.44,1.8),...iso(.53,.44,1.41),...iso(.65,.54,1.13)],'#ffedb9',1.5)
    return
  }
  for(const x of [.13,1.7]) {
    block(x,.17,.65,.14,.15,1.19,wood)
    pipe([...iso(x+.07,.25,1.12),...iso(x+.07,.78,.7)],2)
  }
  pipe([...iso(.12,.24,1.84),...iso(1.84,.24,1.84)],4.4)
  for(let i=0;i<15;i++) {
    const x=.29+i*.098
    const thread=i%4<2?'#b03227':'#ece9b8'
    line([...iso(x,.26,1.78),...iso(x,.46,1.16+Math.sin(a+i*Math.PI)*.11),...iso(x,.85,.76)],thread,3.6)
  }
  block(.2,.52,1.2+.11*Math.cos(a),1.53,.08,.08,darkSteel)
  block(.26+.52*(1-Math.cos(a)),.63,.98,.44,.17,.12,gold)
  face(.25,.95,.8,1,()=>{
    rect(0,-6,72,17,'#e5bd63',ink,1.3,1)
    for(let i=0;i<15;i++) rect(1+i*4.8,-5,3.8,15,i%3?'#af3e3a':'#ffe6b4',null)
  })
}

function vatStation(type,p,paint,running) {
  const a=p*Math.PI*2
  for(const [x,c] of [[.49,'#b52e64'],[1.44,'#148bba']]) {
    at(x,.52,.69,()=>{
      rect(-20,-33,40,34,gradient(-20,0,20,0,'#506c7a','#f7f3d8','#7f98a2'),ink,1.5,4)
      oval(0,-32,20,10,steel[0])
      oval(0,-32,17,7.3,c,ink,1)
      for(let j=0;j<4;j++) {
        const u=(p+j*.25)%1
        dot(Math.cos(j*2.7)*11,-31-u*6,1.7+u,'#ffffff8a',null)
      }
      line([-13,-24,-13,-6],'#fff4d3',1.3)
      rect(-6,-19,16,9,c,ink,1.2,1.5)
    })
  }
  const up=Math.sin(a)*.23
  block(.06,.05,.66,.12,.15,1.21,darkSteel)
  pipe([...iso(.12,.13,1.87),...iso(1.44,.13,1.87),...iso(1.44,.5,1.87)],2.5)
  for(const [x,z,c] of [[.48,1.66+up,'#eb6990'],[1.44,1.66-up,'#51d4dd']]) {
    const [u,v]=iso(x,.5,z)
    line([u,v-14,u,v+5],ink,1.5)
    rect(u-6,v,12,(z-1.36)*unit+3,c,ink,1.25,1)
    if(running) stationVapor(x,.59,1.42,p,'#ffe7ce')
  }
}

function rollerStation(type,p,paint,running) {
  const paper=type==='pulp'
  const color=paper?'#fff7dd':running?'#fc762f':'#a0a9a7'
  const z=paper?1.06:.93
  block(.17,.13,.65,.16,.68,.78,paint)
  block(1.48,.13,.65,.16,.68,.78,paint)
  for(const x of [.27,.94,1.58]) {
    const start=iso(x,.16,z),end=iso(x,.83,z)
    pipe([...start,...end],9)
    stationRotor(x,.85,z,9,p*4*Math.PI,1,paper?enamelMint[1]:gold[1])
  }
  tile(.03,.24,z+.2,1.94,.5,color,ink,1.1)
  for(let i=0;i<5;i++) tile(.03+(p+i*.2)%1*1.78,.27,z+.21,.06,.44,paper?'#ded2b1':'#ffd89c',null)
  if(paper) {
    pipe([...iso(.4,.13,1.56),...iso(.4,.83,1.56)],13)
    face(.4,.85,1.56,1,()=>{
      dot(0,0,13,'#fff9df')
      dot(0,0,5,'#bc7c3d')
      line([0,0,4*Math.cos(p*6.28),4*Math.sin(p*6.28)],ink,1.4)
    })
    pipe([...iso(1.54,.12,1.47),...iso(1.54,.78,1.47)],6)
  } else {
    pipe([...iso(.82,.13,1.44),...iso(.82,.83,1.44)],10.6)
    for(const y of [.13,.79]) turnedDrum(.82,y,.65,6,38,red)
    stationRotor(.82,.93,1.41,12,-p*4*Math.PI)
    if(running) stationSpark(1.05,.56,1.18,p)
  }
}

function metalStation(type,p,paint,running) {
  const a=p*Math.PI*2
  if(type==='auto') {
    at(.75,.56,.74,()=>{
      ctx.scale(1.21,1.21)
      sampleCar(false)
    })
    at(1.5,.4,.76,()=>{
      ctx.scale(-1.88,1.88)
      assemblyArm(a)
    })
    if(running&&p>.56&&p<.91) stationSpark(.97,.53,1.26,p)
    return
  }
  if(type==='engine') {
    for(let i=0;i<3;i++) {
      const x=.29+i*.42
      const up=6+7*(1+Math.cos(a+i*2.09))
      turnedDrum(x+.15,.52,.67,11,23,paint)
      for(let j=0;j<3;j++) turnedDrum(x+.15,.52,.82+j*.12,12,2,steel)
      turnedDrum(x+.15,.52,1.15,5,up,steel)
      turnedDrum(x+.15,.52,1.15+up/unit,9,7,red)
    }
    pipe([...iso(.35,.76,.98),...iso(1.64,.76,.98)],3.5)
    stationRotor(1.64,.61,1.13,18,a*2,-1)
    return
  }
  if(type==='wing') {
    for(let i=0;i<4;i++) {
      const x=.24+i*.44
      block(x,.31,.66,.08,.51,.28,paint)
    }
    floor(.13,.19,.95,()=>{
      poly([0,5,73,0,82,4,82,9,11,32,0,32],gradient(0,1,0,32,steel[2],steel[0],steel[1]))
      for(let i=0;i<7;i++) {
        const x=6+i*11
        line([x,6,x,30-3.5*i],enamelBlue[2],.85)
        dot(x,7,1,ink,null)
      }
    })
    block(.11,.06,1.52,1.73,.11,.14,enamelBlue)
    for(const x of [.11,1.74]) block(x,.06,.66,.1,.12,.87,darkSteel)
    const x=.35+.64*(1-Math.cos(a))
    block(x,.1,1.45,.14,.53,.22,paint)
    block(x,.46,1.03+.035*Math.sin(a*7),.12,.13,.52,steel)
    if(running) at(x,.52,1,()=>dot(0,0,3.8,'#fff0b5',ink,1))
    return
  }
  if(type==='hull') {
    block(.12,.05,.67,.13,.18,1.28,gold)
    const x=.87+.44*Math.sin(a)
    block(.12,.05,1.89,1.66,.15,.12,gold)
    block(x,.01,1.84,.23,.22,.21,darkSteel)
    const [u,v]=iso(x+.1,.22,1.84)
    const h=12+9*(1+Math.sin(a))
    line([u,v,u,v+h],ink,1.7)
    rect(u-7,v+h,14,7,steel[1],ink,1,1)
    face(.14,.81,1.21,1,()=>{
      poly([0,0,80,0,70,21,9,21],red[2])
      for(let i=0;i<5;i++) line([9+i*15,3,14+i*13,18],red[0],2.2)
      line([5,4,74,4],gold[0],1.2)
    })
    for(let i=0;i<5;i++) pipe([...iso(.21+i*.35,.19,1.18),...iso(.22+i*.35,.43,.84),...iso(.24+i*.35,.82,1.19)],1.75)
    if(running) stationSpark(1.52,.72,1.18,p)
    return
  }
  for(const x of [.23,1.55]) {
    for(const y of [.22,.67]) turnedDrum(x,y,.67,5,21,darkSteel)
    pipe([...iso(x,.15,1.03),...iso(x,.74,1.03)],3.3)
  }
  block(.08,.26,1.07,1.77,.44,.096,steel)
  floor(.08,.26,1.17,()=>{
    for(const x of [3,65]) rect(x,0,16,21,darkSteel[0],ink,1)
    for(const x of [6,16,68,78]) for(const y of [4,17]) dot(x,y,1.6,steel[0],ink,.85)
    line([27,0,27,21],running?'#fe812d':'#7b969a',2)
  })
  at(.49,.39,1.11,()=>{
    ctx.scale(1.34,1.34)
    assemblyArm(a,paint,running)
  })
}

function pressStation(type,p,paint,running) {
  const a=p*Math.PI*2
  if(type==='cell') {
    for(const x of [.23,1.67]) turnedDrum(x,.23,.66,6,50,steel)
    pipe([...iso(.23,.23,1.6),...iso(1.67,.23,1.6)],6.5)
    face(.13,.4,1.86,1,()=>rect(0,0,81,12,gradient(0,0,0,12,paint[0],paint[1],paint[2]),ink,1.4,5))
    for(let i=0;i<5;i++) {
      const x=.35+i*.32
      at(x,.56,.69,()=>{
        rect(-6,-18,12,18,gradient(-6,0,6,0,'#2c7d52','#bcfb94','#238355'),ink,1,2)
        oval(0,-18,6,3,steel[1],ink,1)
        dot(0,-18,2,steel[0],ink,.85)
      })
      const z=1.09+.28*(.5+.5*Math.cos(a+i))
      pipe([...iso(x,.56,z),...iso(x,.56,1.72)],2.2)
      turnedDrum(x,.56,1.55,5,10,paint)
      at(x,.54,1.77,()=>dot(0,0,3,running&&z<1.17?'#fffdbc':'#368973',ink,1))
    }
    return
  }
  block(.19,.12,.65,1.58,.72,.16,darkSteel)
  for(const x of [.31,1.69]) {
    turnedDrum(x,.47,.81,4,46,steel)
    turnedDrum(x,.47,.81,7,6,darkSteel)
  }
  block(.16,.15,1.74,1.67,.67,.21,paint)
  face(.2,.82,1.94,1,()=>{
    for(let i=0;i<8;i++) poly([i*9,8,i*9+4,1,i*9+8,1,i*9+4,8],ink,null)
  })
  at(.98,.48,1.95,()=>{
    oval(0,0,13,6,darkSteel[2],ink,1.3)
    rect(-13,-8,26,8,gradient(-13,0,13,0,steel[2],steel[0],steel[1]),null)
    oval(0,-8,13,6,steel[0],ink,1.3)
    oval(0,-8,7,3,steel[2],ink,1)
  })
  const z=1.03+.16*(1+Math.cos(a))
  turnedDrum(.99,.52,z,9,(1.76-z)*unit,steel)
  at(1,.54,.88,()=>{
    oval(0,0,21,10,'#43444b',ink,1.5)
    oval(0,-4,21,10,'#656875',ink,1.5)
    oval(0,-4,12,6,'#263242',ink,1.5)
  })
  block(.44,.16,z,1.12,.69,.14,paint)
  for(const u of [.54,1.38]) at(u,.79,z+.14,()=>oval(0,0,2.4,1.6,steel[0],ink,.85))
  if(running&&p>.43&&p<.88) stationVapor(1.39,.56,1.05,p,'#e7e4dc')
}

function spindleStation(type,p,paint,running,progress) {
  const a=p*Math.PI*2
  const print=type==='print', rim=type==='rim', board=type==='board'
  const stroke=.5-.5*Math.cos(a)
  const x=.44+stroke*.87
  const z=1.04+.18*(.5+.5*Math.sin(3*a))
  if(!print) face(.17,.24,1.86,1,()=>{
    rect(0,0,77,55,gradient(0,0,0,52,paint[0],paint[1],paint[2]),ink,1.45,7)
    rect(6,7,65,41,'#294c56',ink,1.25,5)
    for(const y of [14,33]) {
      line([8,y,69,y],steel[1],4)
      line([9,y-1,68,y-1],steel[0],1)
    }
  })
  for(const u of [.19,1.74]) turnedDrum(u,.13,.66,4,58,steel)
  pipe([...iso(.16,.13,1.87),...iso(1.73,.13,1.87)],4.5)
  if(rim) {
    block(.5,.27,.68,.59,.56,.14,darkSteel)
    block(.74,.37,.81,.16,.34,.41,steel)
    stationRotor(.81,.8,1.18,20,a*2,1,'#e4f2ee')
  } else if(board) {
    tile(.26,.26,.68,1.45,.57,'#267356')
    for(let i=0;i<6;i++) {
      const u=.29+i*.23
      tile(u,.33,.69,.095,.46,'#dfba5a',null)
      if(i<=progress*6) block(u,.48,.7,.15,.19,.09,darkSteel)
    }
  } else if(print) {
    for(const u of [.14,1.68]) block(u,.76,.66,.11,.11,1.25,darkSteel)
    for(let i=0;i<=progress*7;i++) turnedDrum(.91,.51,.68+i*.061,15+Math.sin(i)*3,3,red)
    line([...iso(.3,.42,1.89),...iso(.46,.29,2.12),...iso(x+.1,.33,1.91)],red[2],1.8)
    stationRotor(.3,.42,1.89,11,a,1,red[1])
  } else {
    block(.33,.31,.68,1.22,.44,.25,steel)
    tile(.41,.44,.94,stroke+.048,.09,'#556673',null)
  }
  const head=print?1.01+.41*progress:rim?1.58+.1*stroke:board?z-.18:z
  block(x,.15,1.7,.26,.52,.21,board?enamelIvory:paint)
  turnedDrum(x+.12,.49,head,6.6,(1.72-head)*unit,darkSteel)
  turnedDrum(x+.12,.49,head-.07,5,7,gold,9)
  at(x+.11,.5,head-.07,()=>{
    const len=print?11:8
    line([0,0,0,len],ink,3)
    line([0,2,Math.sin(a*4)*1.5,len],'#a3dae3',1)
  })
  if(running&&!print&&!board&&!rim&&z<1.12) stationSpark(x+.1,.5,.95,p)
  face(1.71,.32,1.62,-1,()=>{
    rect(-8,0,21,24,steel[1],ink,1.45,2)
    rect(-5,3,15,10,ink,null)
    line([-3,9,0,6,3,9,8,7],running?'#7bffb5':'#829091',1.25)
    for(const u of [-4,1,6]) dot(u,18,1.7,u>2?'#f75643':'#f6eed5',ink,.85)
  })
}

function glassStation(type,p,paint,running) {
  const a=p*Math.PI*2
  if(type==='glass') {
    block(.13,.09,.66,1.07,.75,1,brick)
    block(.08,.05,1.63,1.14,.86,.12,darkSteel)
    turnedDrum(.58,.42,1.75,19,16,darkSteel,10)
    turnedDrum(.58,.42,2.09,12,4,steel)
    at(.58,.42,2.18,()=>oval(0,0,9,4,ink))
    face(1.21,.84,1.63,-1,()=>{
      for(let i=0;i<6;i++) {
        line([0,7+i*7,34,7+i*7],brick[1],1.2)
        for(let x=6+i%2*7;x<34;x+=14) line([x,i*7,x,i*7+7],brick[1],1.1)
      }
    })
    face(.15,.86,1.57,1,()=>{
      rect(0,0,49,39,'#ac5231',ink,1.35,3)
      for(let i=0;i<5;i++) line([1,4+i*8,48,4+i*8],'#f79762',1.4)
      rect(6,5,37,33,ink,ink,2,12)
      if(running) {
        rect(9,8,31,28,gradient(0,8,0,36,'#a43027','#ff970c','#ffed88'),null,0,10)
        for(let i=0;i<4;i++) oval(14+i*7,31,4,7+Math.sin(a*3+i*8)*4,'#fff796',null)
      }
    })
    turnedDrum(1.58,.49,.67,10,18,steel,15)
    at(1.58,.49,1.09,()=>oval(0,0,10,8+Math.sin(a)*2,running?'#ffb634':'#9abcc9',ink,1.25))
    if(running) stationVapor(.54,.44,2.1,p,'#ffdea7')
    return
  }
  const solar=type==='solar'
  block(.12,.15,.65,1.72,.12,.85,paint)
  face(.18,.36,1.57,1,()=>{
    rect(0,0,78,38,solar?'#27598e':gradient(0,0,74,29,'#7eb2c7','#e7fff8','#649aba'),ink,1.7)
    if(solar) {
      for(let i=1;i<6;i++) line([i*13,2,i*13,36],'#d2e8dd',1.1)
      for(let i=1;i<3;i++) line([2,i*12,76,i*12],'#f1f8d7',1)
    } else for(let i=0;i<3;i++) line([15+i*19,3,4+i*19,32],'#ffffff9a',3.3)
    const head=4+(1-Math.cos(a))*34
    rect(head-3,0,8,39,steel[2],ink,1)
    if(running) line([head+3,1,head+3,37],solar?'#ffeda1':'#eeffff',2.4)
  })
  block(.16,.18,1.59,1.61,.25,.11,paint)
  if(!solar) {
    for(let i=0;i<3;i++) {
      const x=1.15+i*.26
      turnedDrum(x,.65,.69,7,17,i===1?enamelBlue:steel,6)
      turnedDrum(x,.65,1.04,3,5,darkSteel)
    }
  } else {
    for(let i=0;i<3;i++) tile(.23+i*.51,.51,.69,.45,.36,'#316989',ink,.9)
  }
}

// The front roller bed takes up the second row of the foundation. Only real stock appears on it.
const finishingTools={
  assemble:[wood,joineryBench],straighten:[enamelBlue,straighteningBench],
  trim:[green,boardEdger],bundle:[enamelBlue,boardBinder],inspect:[enamelMint,clothFrame],
  roll:[red,clothFrame],fold:[enamelBlue,sheetBrake],rivet:[green,rivetingBench]
}
function drawFinishing(p,t,product) {
  // The outfeed and drive turn together inside the original two-by-two station.
  const machine={...p,x:p.x+(p.rot?.25:0),y:p.y+(p.rot?0:.25),type:p.operation,status:p.state,progress:p.phase}
  industryStation(machine,finishingTools[p.operation])
  machinePatina(machine,t)
  at(p.x,p.y,0,()=>{
    if(p.rot) ctx.scale(-1,1)
    cached('outfeed',-82,-20,130,125,()=>{
      for(const x of [.21,1.72]) {
        pipe([...iso(x,1.75,.05),...iso(x,1.75,.56)],3.5)
        turnedDrum(x,1.75,0,6,4,darkSteel)
      }
      for(const y of [1.32,1.86]) block(.08,y,.46,1.84,.06,.12,darkSteel)
      for(let j=0;j<8;j++) {
        const x=.21+j*.22
        pipe([...iso(x,1.34,.59),...iso(x,1.85,.59)],3.6)
        face(x,1.92,.55,1,()=>dot(0,0,2.1,steel[0],ink,.85))
      }
    })
    for(let i=0;i<Math.min(6,p.buffer);i++) at(.5+(i%2)*.94,1.6,.7+Math.floor(i/2)*.3,()=>{
      ctx.scale(.68,.68)
      if(p.operation==='fold') return partBundle('stamp',1)
      if(p.operation==='inspect') return partBundle('loom',1)
      if(p.operation==='trim') return partBundle('saw',1)
      goods(product,0,0,0,t)
    })
    if(p.service>0) at(1,1.36,1.1,()=>wrenchStroke(t))
  })
}

// The vertical cutting band follows the two crowned wheels while a live edge passes under it.
function boardEdger(type,p,colors,running,progress) {
  face(.35,.25,2.39,1,()=>{
    rect(0,0,45,79,gradient(0,0,47,0,...colors),ink,2,17)
    rect(6,7,32,63,colors[2],ink,1.6,13)
  })
  for(const x of [.5,1.1]) pipe([...iso(x,.34,.78),...iso(x,.34,2)],1.9)
  for(const z of [.86,2]) stationRotor(.8,.36,z,17,p*Math.PI*4,1,'#e99832')
  const x=.04+.56*progress
  for(const y of [.39,.67]) {
    block(x,y,.76,1.38,.22,.11,wood)
    line([...iso(x+.1,y+.14,.88),...iso(x+.72,y+.09,.88),...iso(x+1.24,y+.13,.88)],'#ad7138',1.25)
  }
  pipe([...iso(.79,.34,2),...iso(.79,.7,2),...iso(.79,.7,.87)],1.75)
  block(.69,.58,1.31,.2,.22,.34,gold)
  if(running) at(.79,.7,.89,()=>{
    for(let i=0;i<9;i++) {
      const a=(p*3+i*.37)%1
      line([3+23*a,9*a-56*a*(1-a),6+23*a,8*a-56*a*(1-a)],wood[0],2.2-a)
    }
  })
}

// A brass strap reel feeds the arch. The two bands tighten around the stacked boards.
function boardBinder(type,p,colors) {
  const angle=p*Math.PI*2
  stationRotor(.44,.16,1.51,21,angle,1,'#c07a43')
  for(const x of [.54,1.41]) {
    pipe([...iso(x,.14,.67),...iso(x,.14,1.88),...iso(x,.91,1.88),...iso(x,.91,.67)],4)
  }
  for(let i=0;i<4;i++) {
    block(.11,.23,.68+i*.126,1.77,.57,.122,wood,ink,1)
    line([...iso(.21,.81,.74+i*.126),...iso(1.7,.81,.74+i*.126)],'#ab6734',.85)
  }
  for(let j=0;j<4;j++) {
    const y=.3+j*.14
    line([...iso(.15,y,1.184),...iso(.73,y+.02,1.184),...iso(1.84,y,1.184)],'#b07940',1)
    face(1.89,.8,1.15-j*.126,-1,()=>oval(14,0,9,1.8,null,'#7c422f',.82))
  }
  for(const x of [.54,1.41]) {
    const z=1.2+.22*(1+Math.cos(angle))
    limb([...iso(x,.22,z),...iso(x,.82,z),...iso(x,.82,.71)],'#477980',3)
    face(x,.83,1,1,()=>rect(-3,0,6,4,gold[1],ink,.9,1))
  }
}

// A striped web passes over the light table and grows into a roll on the winding spindle.
function clothFrame(type,p,colors,running,progress) {
  const test=type==='inspect',z=test?2.16:1.55
  for(const x of [.28,1.69]) pipe([...iso(x,.27,.68),...iso(x,.27,z)],4.2)
  pipe([...iso(.16,.27,z),...iso(1.81,.27,z)],6)
  const point=(x,d)=>iso(x,.27+.44*d,z+.1-(z-.83)*d)
  const strip=(x,w,c)=>poly([...point(x,0),...point(x+w,0),...point(x+w,1),...point(x,1)],c,null)
  strip(.36,1.23,test?'#fff5cd':'#edb681')
  for(let i=0;i<7;i++) strip(.4+i*.18,.047,i%2?red[1]:'#309caa')
  for(let i=0;i<5;i++) {
    const u=(progress+i*.2)%1
    line([...point(.36,u),...point(1.59,u)],'#a33a4155',1.4)
  }
  const r=test?5:10+progress*6
  limb([...iso(.22,.74,.92),...iso(1.72,.74,.92)],test?steel[1]:'#eba467',r*2)
  face(1.72,.74,.92,-1,()=>{
    dot(0,0,r,'#fff1c8',ink,1.4)
    for(let k=4;k<r;k+=3) dot(0,0,k,null,'#b7673c',1)
    dot(0,0,3,darkSteel[2],ink,1)
  })
  stationRotor(1.81,.27,z,10,p*Math.PI*4,-1)
  if(test) {
    pipe([...iso(.19,.51,2.29),...iso(1.77,.51,2.29)],5)
    line([...iso(.25,.51,2.2),...iso(1.7,.51,2.2)],running?'#fffec2':steel[0],4)
  }
}

function sheetBrake(type,p,colors) {
  const fold=(1-Math.cos(p*2*Math.PI))*Math.PI*.25
  for(const x of [.2,1.73]) turnedDrum(x,.26,.66,7,54,colors,5)
  block(.12,.22,1.67,1.77,.37,.14,colors)
  for(const x of [.3,1.68]) pipe([...iso(x,.47,1.7),...iso(x,.47,1.06)],3.5)
  block(.15,.43,1.04,1.68,.14,.13,gold)
  block(.08,.15,.71,1.81,.58,.21,darkSteel)
  tile(.24,.23,.93,1.46,.45,steel[0],ink,1.1)
  const y=.68+.41*Math.cos(fold),z=.93+.41*Math.sin(fold)
  poly([...iso(.24,.68,.93),...iso(1.7,.68,.93),...iso(1.7,y,z),...iso(.24,y,z)],steel[1],ink,1.5)
  pipe([...iso(.18,y,z),...iso(1.78,y,z)],3)
  stationRotor(1.83,.72,.97,13,fold,-1)
}

function rivetingBench(type,p,colors) {
  const stroke=(1-Math.cos(2*Math.PI*p))*.16
  face(.29,.27,2.22,1,()=>{
    rect(0,0,22,74,colors[2],ink,2,9)
    rect(0,0,50,20,gradient(0,0,0,20,...colors),ink,2,8)
    line([7,60,7,9,38,9],colors[0],2.3)
  })
  stationRotor(.5,.31,1.95,15,p*2*Math.PI)
  at(1.13,.53,.74,()=>sampleToolbox(false))
  turnedDrum(1.12,.54,1.51-stroke,4,22,steel)
  turnedDrum(1.12,.54,1.74,9,24,colors)
  turnedDrum(1.12,.54,2.2,6,8,gold)
  for(let i=0;i<4;i++) turnedDrum(.26+i*.13,.82,.68,2.6,5,steel)
}

// Clamping jaws close around the chair while the screw turns.
function joineryBench(type,p) {
  const offset=.17*Math.cos(2*Math.PI*p)
  for(const y of [.24,.76]) pipe([...iso(.05,y,.83),...iso(1.9,y,.83)],3)
  block(.21+offset,.16,.71,.12,.68,.5,wood)
  at(.98,.49,.8,()=>{
    ctx.scale(1.95,1.95)
    sampleWoodwork(10)
  })
  block(1.52-offset,.16,.71,.12,.68,.5,wood)
  pipe([...iso(1.57-offset,.46,.91),...iso(1.94,.46,.91)],4)
  stationRotor(1.94,.46,.91,12,p*6.28,-1)
}

// Opposing steel rollers straighten an I-beam before cutting it to length.
function straighteningBench(type,p,colors,running,progress) {
  for(const x of [.38,1.02,1.64]) {
    block(x-.14,.13,.67,.28,.22,1,colors)
    for(const z of [.86,1.5]) pipe([...iso(x,.26,z),...iso(x,.81,z)],8)
  }
  const x=.35*progress
  for(const z of [1.01,1.29]) block(x,.35,z,1.65,.39,.066,steel)
  block(x,.51,1.08,1.65,.06,.21,darkSteel)
  for(const x of [.38,1.02,1.64]) for(const z of [.86,1.5]) {
    stationRotor(x,.82,z,9,p*6.28*(z>1?1:-1),1,steel[1])
  }
}
