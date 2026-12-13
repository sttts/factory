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

function sampleFreight(id) {
  const tractor=id===34,rail=id===35
  if(tractor) {
    sampleWheel(-14,-8,4)
    rect(2,-28,11,14,'#b3deda',ink,1.4,1)
    poly([1,-26,8,-31,17,-27,11,-22],green[1])
    line([9,-23,9,-14],ink,2)
    poly([-17,-11,-3,-19,13,-13,-6,-2,-17,-6],green[1])
    poly([-17,-11,-5,-17,1,-14,-9,-8],green[0],ink,1.1)
    line([-11,-14,-11,-22,-9,-23],ink,2.5)
    sampleWheel(11,-12,8.6)
    sampleWheel(-7,0,4)
    dot(11,-12,3,red[1],ink,1)
    for(let i=0;i<3;i++) line([-15+i*2,-9+i,-15+i*2,-7+i],ink,1)
    return
  }
  local(0,-4,()=>{
    ctx.scale(-.252,.252)
    block(-.95,-.61,.21,1.9,1.22,.19,darkSteel,ink,4)
    if(rail) {
      block(-.96,-.61,.4,1.92,1.22,.82,brick,ink,4)
      tile(-.87,-.53,1.23,1.74,1.06,ink)
      for(let j=0;j<6;j++) block(-.88+.34*j,.62,.45,.08,.04,.74,wood,ink,2.9)
    } else {
      block(-1,-.57,.4,1.23,1.14,1.03,enamelIvory,ink,4)
      block(.26,-.55,.37,.73,1.1,.94,enamelBlue,ink,4)
      block(.3,-.56,.83,.68,1.12,.41,['#d5e7db','#5a859e','#344f64'],ink,3)
      block(.28,-.58,1.24,.75,1.16,.11,enamelBlue,ink,3)
      block(1,-.52,.47,.06,1.04,.17,steel,ink,3)
      face(-.95,.58,1.15,1,()=>rect(1,2,52,10,red[1],null))
    }
    for(const a of [-.68,.64]) wheel(a,.62,.24,11.4,0)
  })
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
function sampleWoodwork(id) {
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
    const sofa=id===31
    for(const a of [x+.04,-x-.16]) for(const b of [y+.06,-y-.18]) {
      block(a,b,0,.115,.115,sofa?.26:.67,wood,ink,2.6)
    }
    if(id===24) {
      block(x,y,.04,w,d,1.17,wood,ink,3.2)
      block(x-.02,y-.02,1.21,w+.04,d+.04,.07,wood,ink,2.5)
      face(x,-y,1.21,1,()=>{
        for(let i=0;i<2;i++) {
          const u=3+i*28
          rect(u,3,26,52,'#d08b50','#57372c',2)
          rect(u+5,9,16,34,'#f1ae63','#844222',1.8)
          dot(27+i*8,30,2.8,gold[0],ink,1.6)
        }
      })
      return
    }
    if(sofa) {
      block(x,y,.2,w,d,.19,enamelMint,ink,3)
      block(x,y,.34,w,.17,.62,enamelMint,ink,3)
      for(let i=0;i<2;i++) block(x+.1+i*.54,y+.2,.39,.53,.6,.18,['#f6d69d','#e69850','#c66639'],ink,2.7)
      for(const a of [x,-x-.14]) block(a,y+.11,.37,.14,.72,.37,enamelMint,ink,3)
      for(const a of [-.3,.25]) at(a,y+.19,.8,()=>dot(0,0,2.6,'#216866',ink,1))
      return
    }
    block(x,y,.66,w,d,.12,wood,ink,3)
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

function sampleComputer(id,t) {
  const tv=id===39,laptop=id===51
  const a=tv?'#ba693a':laptop?'#3a556f':'#e3cfaa'
  const reflection=gradient(-7,-23,6,-6,'#35566e','#72b7c3','#3d7c92')
  if(tv) {
    line([-6,-30,1,-20,9,-29],ink,1.4)
    for(const x of [-9,9]) line([x,-3,x*1.25,2],ink,2.4)
  }
  if(!tv&&!laptop) {
    rect(-10,-8,19,7,steel[1],ink,1.15,1)
    rect(8,-25,10,24,a,ink,1.4,1)
    line([10,-21,16,-21],ink,1.5)
    dot(13,-8,1.3,'#63be5c',ink,1)
  }
  local(tv||laptop?0:-4,tv?1:-3,()=>{
    const w=tv||laptop?31:24
    rect(-w/2,-24,w,20,a,ink,1.55,2)
    rect(-w/2+2,-22,w-(tv?10:4),16,reflection,ink,1.2,tv?4:1)
    if(tv) {
      for(const y of [-18,-11]) dot(12,y,2,'#fac551',ink,1)
      line([-10,-14,-5,-18,-1,-11,4,-14],'#fffcd6',1.45)
    } else {
      line([-7,-19,0,-19,-7,-19,-7,-11,5,-11,5,-18,0,-18],'#98edda',.9)
      line([-4,-15,2,-15],'#c4f791',1.3)
      if(Math.sin(t*6)>0) dot(3,-13,1,'#fffada',null)
    }
  })
  if(!tv) {
    poly([-13,-6,13,-6,18,1,-18,1],laptop?steel[1]:enamelIvory[0],ink,1.35)
    for(const y of [-4,-2]) line([-10,y,10,y],ink,.85)
  }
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

function sampleAppliance(id,t) {
  const wide=id===58
  const w=wide?16:11
  const h=wide?22:28
  rect(-w,-h,2*w,h,enamelIvory[0],ink,1.6,2)
  poly([w,-h,w+3,3-h,w+3,0,w,0],steel[1],ink,1)
  if(wide) {
    sampleFan(-4,-11,9,t)
    for(let i=0;i<6;i++) line([7,-17+i*2.35,13,-17+i*2.35],darkSteel[1],1.15)
    return
  }
  if(id===37) {
    line([-11,-18,11,-18],ink,1.55)
    for(const y of [-25,-15]) line([-8,y,-8,y+5],steel[2],2)
    rect(2,-24,6,4,red[1],ink,.8,1)
  } else {
    rect(-9,-26,18,5,steel[1],ink,1)
    dot(6,-23.5,1.25,'#ff6439',ink,.8)
    dot(0,-11,8.5,steel[0],ink,1.45)
    dot(0,-11,6.1,'#559cba')
    local(0,-11,()=>{
      ctx.rotate(t*3)
      oval(1,2.4,4.4,2.2,'#fffde5',null)
      dot(-2,-2.5,1.4,'#b8eeee',null)
    })
  }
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

function sampleMill(print,t) {
  rect(-14,-29,28,30,print?'#294559':enamelMint[1],ink,1.45,2)
  rect(-10,-25,19,21,'#c7e1da',ink,1.1)
  line([-8,-10,8,-10],steel[1],2)
  rect(-6,-9,12,5,print?'#ff8b38':steel[1],ink,1)
  local(Math.sin(t*3)*5,Math.abs(Math.cos(t*2))*3,()=>{
    rect(-4,-25,8,7,print?'#49b3c9':'#5e737d',ink,1.1,1)
    poly([-3,-18,3,-18,0,-12],steel[1],ink,1.2)
  })
  if(print) {
    line([-12,-26,12,-26],steel[0],1.4)
    rect(-11,-1,22,3,'#488397',ink,1)
  } else {
    rect(5,-21,12,16,steel[0],ink,1.2,2)
    rect(7,-19,8,6,ink,null)
    for(const x of [8,12]) dot(x,-9,1.5,x===8?red[1]:green[1],ink,.9)
  }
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

function samplePhone(smart,t) {
  if(!smart) {
    rect(-6,-31,3,7,ink,ink,.6,1)
    rect(-9,-25,18,26,'#54677b',ink,1.5,4)
    rect(-6,-22,12,8,'#bbc985',ink,1.1,1)
    line([-4,-20,1,-20],'#53663e',1)
    for(let i=0;i<9;i++) rect(-6+i%3*4.4,-12+Math.floor(i/3)*3.6,3.2,2.35,i===0?'#62d589':'#dfeddb',ink,.8,1)
    return
  }
  rect(-9,-29,18,30,'#31495d',ink,1.5,3)
  rect(-7,-26,14,24,gradient(0,-26,6,-6,'#57d5c9','#4978cb','#684291'),ink,.75,1)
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

// Short product IDs are stable across save versions, including alternative powertrains.
// Use the very same painted objects on the shop floor, on a packing table and in the catalogue.
const paintedProducts={10:'holzstuhl',11:'motorrad',12:'werkswagen',13:'sportflugzeug',14:'kuestenfrachter'}
function industryProduct(id,t) {
  const name=paintedProducts[id]
  if(name&&assets[name].naturalWidth) {
    cached('mini-'+id,-22,-34,44,40,()=>sprite(name,0,0,id===10?25:40,.92),3)
    if(id===13) local(10,-9,()=>{
      ctx.rotate(t*4)
      oval(0,0,1,6,'#374650',ink,.6)
      dot(0,0,1,'#ffb835',null)
    })
    return
  }
  switch(id) {
    case 9: case 10: case 23: case 24: case 31: return sampleWoodwork(id)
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
    case 33: case 34: case 35: return sampleFreight(id)
    case 37: case 38: case 58: return sampleAppliance(id,t)
    case 39: case 45: case 51: return sampleComputer(id,t)
    case 40: return sampleBoard(t)
    case 41: case 56: return sampleMill(id===56,t)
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
    case 48: case 55: return samplePhone(id===55,t)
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

// A stack of unassembled parts has the material colour of its sector, not a finished product.
const sectorStock={wood,textile:enamelMint,steel,road:darkSteel,sea:enamelBlue,air:enamelIvory,electric:green,future:gold}
function componentTray(id,x,y,z) {
  const palette=sectorStock[products[id].sector]||steel
  block(x-.2,y-.19,z,.4,.38,.09,palette,ink,1)
  tile(x-.1,y-.16,z+.092,.11,.32,'#fff3c9',ink,.65)
}

function industryLot(id) {
  const sector=products[id].sector
  if(id===10) return industryProduct(9,0)
  if(sector==='wood') {
    for(let i=0;i<4;i++) local((i%2)*14-9,-10*Math.floor(i/2),()=>{
      poly([-7,0,9,-12,22,-14,7,0],wood[1],ink,1.3)
      oval(15,-13,7,5,wood[2],ink,1.25)
      oval(0,0,7,5,wood[0],ink,1.35)
      oval(0,0,4,2.9,null,'#975339',1)
      line([-3,-5,9,-14],ink,1)
    })
  } else if(sector==='textile') {
    local(0,0,()=>{
      ctx.scale(1.25,1.25)
      industryProduct(16,0)
    })
  } else if(sector==='steel'||sector==='road'||sector==='sea'||sector==='air') {
    for(let j=0;j<4;j++) block(-.36,-.36,j*.11,.72,.72,.105,steel,ink,1)
    for(const i of [-.22,.19]) block(i,-.37,.01,.065,.75,.45,sectorStock[sector],ink,.85)
  } else {
    crate(-.37,-.37,0,.74)
    tile(-.24,-.24,.67,.48,.48,sectorStock[sector]?.[0]||'#fff5ca')
    at(0,0,.68,()=>poly([-5,1,1,-7,0,-1,5,0,-2,6,-1,1],ink,ink,.5))
  }
}

// All machines are drawn in a two-by-one local footprint. Flipping the screen X axis
// interchanges the two ground axes, so the verticals and the operator side stay aligned.
const industryStations={
  saw:[green,timberStation],plane:[enamelBlue,timberStation],loom:[wood,weavingStation],
  sew:[enamelMint,weavingStation],dye:[red,vatStation],steel:[red,rollerStation],
  weld:[gold,metalStation],engine:[green,metalStation],rubber:[gold,pressStation],
  mill:[enamelMint,spindleStation],rim:[enamelBlue,spindleStation],mirror:[steel,glassStation],
  auto:[gold,metalStation],wing:[enamelBlue,metalStation],hull:[red,metalStation],
  board:[green,spindleStation],cell:[enamelMint,pressStation],glass:[brick,glassStation],
  print:[darkSteel,spindleStation],solar:[steel,glassStation],pulp:[enamelIvory,rollerStation]
}

function stationCabinet(colors) {
  block(.07,.08,0,1.86,.84,.15,darkSteel)
  block(.11,.1,.15,1.78,.8,.41,colors)
  block(.035,.035,.56,1.93,.93,.095,steel)
  face(.14,.91,.53,1,()=>{
    rect(0,0,80,16,colors[1],ink,1.35,2)
    rect(4,3,28,10,colors[2],ink,1,1)
    for(let i=0;i<6;i++) line([8+4*i,5,8+4*i,11],colors[0],1.3)
    rect(38,3,14,9,'#274052',ink,.8,2)
    line([42,7,48,7],steel[0],1.6)
    for(const i of [59,64,69]) poly([i,12,i+3,4,i+6,4,i+3,12],i===64?ink:gold[1],null)
    for(const x of [2,77]) dot(x,8,1.1,'#f3d9ae',null)
  })
  face(1.9,.85,.53,-1,()=>{
    rect(0,0,33,15,colors[2],ink,1,1)
    for(const x of [3,29]) dot(x,8,1.6,steel[0],ink,.7)
    line([8,6,24,6],colors[0],1.8)
    line([8,10,24,10],colors[0],1.8)
  })
}

function industryStation(s,o) {
  const [palette,draw]=industryStations[o.type]
  const running=o.status==='Läuft'&&!o.stopped
  const progress=o.progress||0
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    cached('cabinet-'+palette[1],-46,-42,136,124,()=>stationCabinet(palette))

    // Tooling repeats its stroke while the workpiece advances exactly once per cycle.
    draw(o.type,motionPhase(progress),palette,running,progress)
    if(o.output) at(1.6,.68,.73,()=>partBundle(o.type,o.output))

    // The flywheels and arms retain their last position when a part or an operator is missing.
    face(.14,.92,.53,1,()=>{
      const light=o.health<=0?'#ff5738':running?'#9dfb74':o.stopped?'#9babb4':'#ffc336'
      dot(45,8,3.8,light,ink,1.2)
      dot(44,7,1,'#fffde0',null)
    })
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
    for(const y of [.09,.77]) block(.54,y,.66,.68,.13,.86,paint)
    block(.48,.1,1.48,.8,.8,.18,paint)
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
    block(1.13,.27,.68,.46,.39,.83,darkSteel)
    block(.54,.27,1.33,1.12,.43,.27,paint)
    block(.52,.31,1.08,.23,.32,.28,paint)
    stationRotor(1.69,.55,1.4,13,a*3,-1,'#4e8b99')
    pipe([...iso(.65,.52,1.17),...iso(.65,.52,.73+.1*Math.sin(a*4))],1.1)
    for(const x of [.9,1.24]) block(x,.35,1.61,.14,.22,.24,x<1?red:gold)
    line([...iso(.98,.44,1.8),...iso(.53,.44,1.41),...iso(.65,.54,1.13)],'#ffedb9',1.5)
    return
  }
  for(const x of [.13,1.7]) block(x,.17,.65,.14,.15,1.19,wood)
  block(.12,.17,1.78,1.72,.16,.13,wood)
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
    block(.71,.12,1.28,.45,.68,.32,red)
    for(const y of [.13,.79]) block(.76,y,.65,.15,.1,.76,red)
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
      block(x,.31,.67,.31,.43,.48,paint)
      block(x+.07,.4,1.15,.16,.24,.14+.14*(1+Math.cos(a+i*2.09)),steel)
      block(x+.02,.32,1.29+.14*(1+Math.cos(a+i*2.09)),.28,.41,.13,red)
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
    tile(.13,.25,.95,1.71,.56,steel[0])
    for(let i=0;i<7;i++) tile(.16+i*.25,.27,.96,.04,.5,enamelBlue[1],null)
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
  for(const x of [.23,1.55]) block(x,.12,.67,.15,.66,.41,darkSteel)
  block(.08,.26,1.07,1.77,.44,.096,steel)
  at(.49,.39,1.11,()=>{
    ctx.scale(1.34,1.34)
    assemblyArm(a,paint,running)
  })
}

function pressStation(type,p,paint,running) {
  const a=p*Math.PI*2
  if(type==='cell') {
    block(.16,.06,.66,1.62,.23,1.08,paint)
    block(.12,.05,1.61,1.72,.49,.21,paint)
    for(let i=0;i<5;i++) {
      const x=.35+i*.32
      at(x,.56,.69,()=>{
        rect(-6,-18,12,18,gradient(-6,0,6,0,'#2c7d52','#bcfb94','#238355'),ink,1,2)
        oval(0,-18,6,3,steel[1],ink,1)
        dot(0,-18,2,steel[0],ink,.85)
      })
      const z=1.09+.28*(.5+.5*Math.cos(a+i))
      block(x-.04,.51,z,.09,.11,1.65-z,steel)
      at(x,.54,1.77,()=>dot(0,0,3,running&&z<1.17?'#fffdbc':'#368973',ink,1))
    }
    return
  }
  block(.19,.12,.65,1.58,.72,.16,darkSteel)
  for(const x of [.26,1.63]) block(x,.42,.81,.11,.13,1.15,steel)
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
  block(.79,.34,z,.4,.36,1.76-z,steel)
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
  if(!print) block(.17,.05,.65,1.62,.21,1.08,paint)
  for(const u of [.14,1.68]) block(u,.05,.66,.13,.15,1.25,steel)
  block(.1,.05,1.81,1.73,.21,.18,paint)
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
    for(let i=0;i<=progress*7;i++) block(.47,.35,.68+i*.061,.85,.39,.06,red,'#8e3f2a',.6)
    stationRotor(.3,.42,1.89,11,a,1,red[1])
  } else {
    block(.33,.31,.68,1.22,.44,.25,steel)
    tile(.41,.44,.94,stroke+.048,.09,'#556673',null)
  }
  const head=print?1.01+.41*progress:rim?1.58+.1*stroke:board?z-.18:z
  block(x,.15,1.7,.26,.52,.21,board?enamelIvory:paint)
  block(x+.05,.4,head,.15,.19,1.71-head,darkSteel)
  block(x+.025,.35,head-.07,.2,.29,.15,gold)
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
    block(.38,.17,1.75,.41,.39,.36,darkSteel)
    face(.15,.86,1.57,1,()=>{
      rect(0,0,49,39,'#ac5231',ink,1.35,3)
      for(let i=0;i<5;i++) line([1,4+i*8,48,4+i*8],'#f79762',1.4)
      rect(6,5,37,33,ink,ink,2,12)
      if(running) {
        rect(9,8,31,28,gradient(0,8,0,36,'#a43027','#ff970c','#ffed88'),null,0,10)
        for(let i=0;i<4;i++) oval(14+i*7,31,4,7+Math.sin(a*3+i*8)*4,'#fff796',null)
      }
    })
    block(1.33,.23,.67,.44,.4,.36,steel)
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
    for(let i=0;i<3;i++) block(1.1+i*.23,.56,.69,.16,.23,.42,i===1?enamelBlue:steel)
  } else {
    for(let i=0;i<3;i++) tile(.23+i*.51,.51,.69,.45,.36,'#316989',ink,.9)
  }
}
