'use strict'

// Geometry in the bicycle's vertical plane, in world pixels. The two pedals are
// offset across the lane, with the chain and the right crank nearest the camera.
const cycleRadius=14.5
const cycleAxles=[-21,21]
const cyclePaint=[
  ['#a7dcca','#217169','#103d43'],['#ffb25a','#ed4f30','#982721'],
  ['#94e4ff','#3374d2','#292e6c'],['#bdebe2','#2eaa9d','#195266']
]

function cycleWheel(axle,spin,era) {
  local(axle,-cycleRadius,()=>{
    const r=cycleRadius-2.2
    ctx.rotate(spin)
    for(let i=0;i<8;i++) {
      line([-r,-.6,r,.6],'#28404e99',.7)
      line([-r,0,r,0],'#eef7ee',.42)
      ctx.rotate(Math.PI/8)
    }
    rect(-2,-r-.2,4,1.9,era===0?'#fff9c6':'#ffb127','#673a24',.5,.65)
    line([-1,-r+.25,1,-r+.25],'#fff4c9',.6)
  })
}

// Lacquered steel, spoke rims and the luggage rack do not turn with the cranks.
function bicycleChassis(era) {
  const [light,enamel,dark]=cyclePaint[era],electric=era===3
  const tube=(points,tint=enamel,shine=light,w=2)=>{
    line(points,ink,w+1.35)
    line(points,tint,w)
    local(-.25,-.6,()=>line(points,shine,.62))
  }
  for(const a of cycleAxles) local(a,-cycleRadius,()=>{
    const r=cycleRadius-1.6
    dot(1,-1,r,null,'#26283a',2.45)
    dot(0,0,r,null,'#152131',3.3)
    dot(.2,-.25,r+.35,null,'#484550',1.25)
    dot(0,0,r-.7,null,era===0?'#ffe9b7':'#cedadc',1.05)
    dot(0,0,r-1.5,null,'#465768',.6)
    ctx.beginPath()
    ctx.arc(.8,-.9,r+1.1,3.8,5.75)
    paint(null,'#676e77',.6)
    dot(0,0,2.4,carChrome(),ink,1)
    if(era===2) return
    const front=a>0
    ctx.beginPath()
    ctx.arc(0,0,cycleRadius+1.3,front?3.5:3.09,front?5.95:5.48)
    paint(null,ink,2.8)
    ctx.strokeStyle=front?enamel:'#b3c5cf'
    ctx.lineWidth=1.35
    ctx.stroke()
  })

  // Lugs, bottom bracket, fork and saddle.
  const [rear,front]=cycleAxles
  tube([rear,-cycleRadius,-7,-31,-2,-13,rear,-cycleRadius],enamel,light,1.3)
  tube([-2,-13,15,-32,14,-36],enamel,light,electric?4.8:2.4)
  tube([15,-32,18,-20,front,-cycleRadius],era===2?'#e34236':enamel,light,electric?3:2)
  tube(era===1||electric?[-6,-24,5,-25,14,-34]:[-7,-31,14,-34])
  coachwork('M10 -49 C21 -51 26 -41 16 -34',null,'#192533',.85)
  tube([14,-36,13,-40,10,-43,10,-47],'#91a5a9','#ffffff',1.75)
  tube([13,-38,14,-35],dark,light,2.1)
  tube([-7,-31,-8,-34],'#98a7ae','#ffffff',1.7)
  coachwork('M-15 -35 Q-15 -39 -9 -37 L-2 -36 Q2 -34 -3 -33 L-12 -32 Q-15 -32 -15 -35Z',era===0?'#884830':'#382e34',ink,1.1)
  line([-14,-35,-5,-35],'#f4b770',.75)
  for(const a of cycleAxles) dot(a,-cycleRadius,1.55,'#c4d2d7',ink,.85)

  // A chain case on the roadster, an exposed chainring on the sport bike.
  const metal=gradient(0,-18,0,-9,'#fffada','#93acb6','#4c5968')
  coachwork('M-21 -17 L-2 -18 A5 5 0 1 1 -2 -8 L-21 -12 Q-25 -14 -21 -17Z',era===2?null:metal,ink,1.15)
  line([-21,-16.3,-4,-17.2],'#fffbd9',.8)
  dot(-2,-13,4.4,electric?'#404357':metal,ink,1.2)
  dot(-2,-13,2.7,null,electric?'#4befe1':dark,1)

  // A wired dynamo lamp gives way to a recessed LED headlight.
  if(era===2) {
    rect(15,-34,8,4,ink,ink,.7,1.5)
    dot(22.5,-32,1.8,'#fffada',ink,.8)
    line([-9,-32,-20,-32],ink,2.4)
    dot(-20,-32,1.85,'#f0371a',ink,.8)
  } else {
    line([15,-31,19,-31],ink,2)
    oval(20,-31,4,3.2,electric?dark:metal,ink,1)
    oval(22.5,-31,1.9,2.75,electric?'#b8ffff':'#ffd765',ink,.9)
    dot(22,-32,1,'#fffdf2',null)
  }
  if(electric) {
    tube([3,-19,10,-27],'#293944','#8099a6',5.5)
    line([3,-20,7,-24],'#9de9cf',1.1)
  }
  if(era===2) {
    local(2,-24,()=>{
      ctx.rotate(.55)
      rect(-2,-4,4,10,'#fbfff7',ink,.9,1.6)
      rect(-1.6,-5,3.2,2,'#de4428',ink,.7,.5)
      rect(-1.9,-1,3.8,3,'#00a4c7',null)
    })
    return
  }

  // The satchel hangs from the rack on the near side.
  tube([rear,-cycleRadius,-28,-31,-17,-31,rear,-cycleRadius],'#99aeb3','#edfdf8',.8)
  tube([-36,-32,-14,-32],'#749398','#ffffff',1.4)
  const leather=electric?['#53768f','#263a58','#14283c']:era===1?['#ffd575','#d89236','#904325']:['#e49b52','#914521','#58291c']
  coachwork('M-35 -32 L-30 -38 Q-29 -39 -16 -38 Q-12 -37 -12 -32 L-13 -23 L-20 -17 L-29 -23Z',leather[2],ink,1)
  coachwork('M-35 -31 Q-34 -38 -28 -38 L-16 -38 Q-12 -37 -12 -32 L-17 -27Z',gradient(0,-38,0,-29,...leather),ink,.9)
  line([-30,-36,-18,-36],leather[0],.85)
  line([-16,-23,-14,-32],leather[0],.7)
  coachwork('M-34 -32 L-17 -32 L-17 -23 L-20 -17 Q-27 -16 -33 -18 Q-35 -22 -34 -32Z',gradient(-34,-21,-16,-28,...leather),ink,1.05)
  coachwork('M-35 -31 Q-33 -35 -29 -34 L-18 -34 Q-15 -34 -16 -27 L-18 -25 L-33 -25 Q-35 -26 -35 -31Z',gradient(0,-34,0,-25,...leather),ink,1.1)
  line([-33,-32,-20,-32],leather[0],.85)
  for(const x of [-31,-21]) {
    rect(x,-33,2.2,11,leather[2],ink,.6,.7)
    rect(x-.3,-26,2.8,2.1,'#ffc554','#512a1b',.65,.45)
  }
  if(electric) line([-32,-21,-22,-21],'#ebfa8c',1.5)
  else {
    line([-32,-22,-31,-19,-22,-19],leather[0],.62)
    oval(-26,-29,2.3,1.35,'#ffd57b',leather[2],.6)
  }
  dot(-36,-30,1.85,'#f0371a',ink,.8)
  dot(-36.4,-30.6,.6,'#ffeebc',null)
}

// Solve the near and far knees from two equal-length leg segments. The ankle
// stays behind the ball of the foot as its pedal circles the bottom bracket.
function cyclingPose(angle) {
  const x=-2+6*Math.cos(angle),y=-13+6*Math.sin(angle)
  const hip=[-8,-37],ankle=[x-2.4,y-3.4]
  const u=ankle[0]-hip[0],v=ankle[1]-hip[1]
  const bend=Math.sqrt(14*14/(u*u+v*v)-.25)
  const knee=[hip[0]+u/2+v*bend,hip[1]+v/2-u*bend]
  return {hip,knee,ankle,x,y}
}

function cyclingLeg(angle,near,era) {
  const {hip,knee,ankle,x,y}=cyclingPose(angle)
  const pants=[['#6d87ad','#334366','#192242'],['#80aed7','#3a6798','#1f3554'],
    ['#696d94','#2f3454','#181934'],['#527386','#2e465d','#172335']][era]
  const shade=near?pants:[pants[1],pants[2],'#171c28']
  const segment=(a,b,thigh)=>local(...a,()=>{
    ctx.rotate(Math.atan2(a[0]-b[0],b[1]-a[1]))
    const cloth=gradient(-4,0,4,0,...shade)
    if(thigh) {
      coachwork('M-5 0 Q-5 -6 1 -5 Q6 -4 5 2 L4 14 Q1 20 -3.4 15 Q-5 8 -5 0Z',cloth,ink,1)
      line([-3,2,-2.8,8,-2,12],era===2?'#4ed6c4':shade[0],1)
      line([1,9,3,11],shade[2],.8)
    } else {
      coachwork('M-3.6 -1 Q-5 2 -3.1 8 L-2.8 14 L3 14 Q4 5 3.5 -1Z',era===2?'#d18b58':cloth,ink,.95)
      line([-2.1,2,-1.7,9],era===2?'#ffc38b':shade[0],.85)
      rect(-3.3,era===2?8:11,6.7,era===2?6:3,era===2?'#e6f4fb':shade[1],ink,.85,.7)
    }
  })
  line([-2,-13,x,y],ink,2.7)
  line([-2,-13,x,y],'#b3c2c6',1.25)
  rect(x-3,y-.55,6,1.8,'#eeb536',ink,.9,.45)
  segment(knee,ankle,false)
  segment(hip,knee,true)
  local(x,y,()=>{
    coachwork('M-5 -4 Q-4 -6 -1 -5 L2 -4 Q6 -4 6 -1 Q5 1 -5 0Z',
      gradient(0,-5,0,0,...(era===0?['#a35b36','#482622']:['#53657e','#182332'])),ink,1)
    line([-4,-.9,4,-.9],era===0?'#d19157':'#fff0c1',.9)
    line([-.5,-3.9,1,-2.5],'#f4dbb9',.7)
  })
}

// Suppress the faint translucent backing around each illustrated figure on
// its own layer. A mask works even when a local PNG cannot be read back.
function riderSprite(img,id) {
  const standing=img===assets.eroller,rear=img===assets['radfahrer-ruecken']
  ctx.shadowColor='#172d38'
  ctx.shadowBlur=1.6
  cached((standing?'scooter-rider-':rear?'rider-back-':'rider-')+id,-36,-49,56,rear?70:54,()=>{
    const row=Number(id>=2),size=standing?887:627
    const crop=[id%2*size,row*size,size,size]
    const scale=standing?.053:.078
    const stem=standing?[624,855]:rear?[[475,393],[468,406],[484,393],[462,407]][id]:[385,row?601:589]
    ctx.scale(rear?.067:scale,scale)
    ctx.translate(-stem[0],-stem[1])
    ctx.imageSmoothingQuality='high'
    for(let i=0;i<3;i++) {
      if(i) ctx.globalCompositeOperation='destination-in'
      atlasSprite(img,crop,0,0,size,size,2*size,standing?size:2*size)
    }
  },3)
}

function cyclingEra(period) {
  return period>=2015?3:period>=1992?2:period>=1975?1:0
}

// The fittings sit on the frame. Project their centres, keeping the halos round in both directions.
function cycleLamp(x,y,dir,night,tail=false) {
  vehicleLamp(x*dx/unit,y+dir*x*dy/unit,night,tail,.68)
}

function cyclist(distance,period,dir=1,night=0) {
  const rider=dir>0?assets.radfahrer:assets['radfahrer-ruecken']
  if(!rider.naturalWidth) return
  const era=cyclingEra(period)
  const spin=distance*unit/cycleRadius,crank=spin*.4
  const leg=near=>{
    const side=(near?3.5:-3.5)/unit
    face(dir>0?0:side,dir>0?side:0,0,dir,()=>cyclingLeg(near?crank:crank+Math.PI,near,era))
  }
  floor(0,0,0,()=>{
    if(dir<0) ctx.transform(0,-1,1,0,0,0)
    oval(0,1,36,8,'#2c243d52',null)
    for(const axle of cycleAxles) oval(axle,0,7,2.5,'#20192970',null)
  })

  // Put the moving spokes behind the fork. The far shoe passes behind the frame.
  leg(false)
  face(0,0,0,dir,()=>{
    for(const axle of cycleAxles) cycleWheel(axle,spin,era)
    cached('cycle-'+era,-40,-52,80,56,()=>bicycleChassis(era),3)
  })
  if(night) {
    cycleLamp(22.5,era===2?-32:-31,dir,night)
    cycleLamp(era===2?-20:-36,era===2?-32:-30,dir,night,true)
  }
  leg(true)

  // Each rider grips a real stem at the same pivot as the fork. The small
  // weight shift follows the downstroke and stops with the bicycle at a light.
  at(dir>0?10/unit:0,dir>0?0:-10/unit,46/unit,()=>{
    ctx.rotate(Math.sin(2*crank)*.026)
    riderSprite(rider,era)
  })
}

// A small hub motor turns inside the stationary fork. Its coloured valve and
// brake rotor follow the same world distance as the larger bicycle wheels.
const scooterDeck={height:7,halfWidth:5,halfLength:14}
const scooterRadius=5.6
const scooterAxles=[-19,19]
function scooterWheel(axle,spin,accent) {
  local(axle,-scooterRadius,()=>{
    dot(1.7,-1.7,scooterRadius,'#3b3e50',ink,1)
    dot(0,0,scooterRadius,gradient(0,-6,0,5,'#615a5f','#282735','#191b26'),ink,.95)
    dot(0,0,3.8,carChrome(),'#101722',.8)
    ctx.rotate(spin)
    dot(0,0,2.7,'#3d4958',ink,.65)
    for(let i=0;i<5;i++) {
      dot(0,2,.48,'#d7e5df',null)
      ctx.rotate(Math.PI*2/5)
    }
    dot(0,-4.2,1.05,accent,ink,.45)
  })
}

function scooterChassis(id) {
  const tint=id?'#ec5d24':'#12beae',light=id?'#ffbf57':'#9dfff0'
  face(0,0,0,1,()=>{
    const finish=gradient(-10,-8,14,-4,'#58637b','#222535','#435668','#161e29')

    // Moulded rear fender, folding hinge, brake cable and headlight.
    coachwork('M-25 -8 C-24 -17 -12 -16 -12 -8 L-14 -7 Q-18 -14 -24 -7Z',finish,ink,1)
    line([-19,-5.6,-11,-5.6],ink,2.7)
    line([-19,-5.6,-11,-5.6],'#91a6b0',.85)
    coachwork('M11 -6 Q16 -8 16 -18 L20 -18 Q20 -7 14 -4Z',finish,ink,1)
    coachwork('M12 -49 C29 -48 12 -23 18 -15',null,'#1c2a30',.85)
    line([19,-5.6,18,-15,12,-49],ink,4.35)
    line([19,-5.6,18,-15,12,-49],tint,2.65)
    line([17,-15,11,-48],light,.7)
    line([18,-18,17,-22],ink,4.3)
    line([18,-19,17.7,-21],'#a0b7bc',2.45)
    line([12,-49,12.7,-44],ink,5)
    oval(14.5,-45,1.75,2.2,'#dffffd',ink,.65)
    dot(18.9,-5.6,1.1,'#d6eeef',ink,.6)
  })

  // The rubber mat, battery housing and both soles share one horizontal plane.
  const {height,halfWidth:w,halfLength:l}=scooterDeck
  face(l/unit,0,0,-1,()=>rect(-w+.5,-height,w*2-1,3,'#334051',ink,.8,1))
  face(0,w/unit,0,1,()=>{
    rect(-l,-height,l*2,3,'#222536',ink,1,1.4)
    line([1-l,1.4-height,l-1,1.4-height],tint,1.1)
  })
  floor(0,0,height/unit,()=>{
    rect(-l,-w,l*2,w*2,'#3b465c',ink,1,1.8)
    for(let a=1-l;a<l;a+=2) line([a,1.6-w,a-1,w-1.6],'#66758a',.6)
    for(const rim of [1-w,w-1]) line([1-l,rim,l-1,rim],light,.64)
  })
}

// Keep the leading foot planted. Move the rear foot clear of the board before
// lowering it to the asphalt, reversing the same arc when pushing off.
function scooterFoot(near,brake) {
  const {height,halfWidth}=scooterDeck
  if(!near) return {x:4,y:-.7,z:height}
  const step=Math.max(0,brake*2-1)
  return {
    x:-8.4+3.4*step,
    y:.7+(halfWidth+3)*Math.min(1,step*2),
    z:height*Math.min(1,2-2*step)+1.4*Math.sin(Math.PI*step)
  }
}

// Draw from the sole up. Both shoes are anchored at the ankle, with space
// for the heel, tread, laces and toe inside the rim of the deck.
function scooterShoe(id) {
  const trim=id?'#d35432':'#1c878a'
  coachwork('M-4.1 -1 Q-4.4 -3.2 -1 -3 L4 -1 L7 .8 Q9 3 6 4 Q4.5 5.2 2.4 4 L-3.5 .55 Z',
    gradient(0,-2,0,4,'#e7d4af','#fef6dc','#cbac82'),ink,.85)
  coachwork('M-4 -1 Q-4 -6 -2 -6 L2 -5 L4 -2 Q8 -1 7.8 1.6 Q7.4 3.8 3.6 3.2Z',
    gradient(-1,2,2,-3,'#8b98a1','#f5ebd0','#fffde8'),ink,.7)
  line([-3,-2.5,-1,-1.3,1.4,-1.6],trim,1.2)
  line([2,-2.1,3.8,-3,3,-1,4.9,-1.9],'#5b6269',.62)
  line([4.3,1.5,6.6,1.1],'#ffffff',.9)
}

function scooterLeg(near,id,brake) {
  const foot=scooterFoot(near,brake)
  const shade=id?['#796280','#473451','#281f35']:['#7c9bc3','#415b82','#253351']
  const plane=near?2:-2

  // Express the ankle in the vertical plane of its hip. Only the foot travels sideways.
  const offset=foot.y-plane,x=foot.x-offset,y=offset-foot.z
  face(0,plane/unit,0,1,()=>{
    const denim=gradient(x-4,-28,x+5,-28,...shade)
    if(near) {
      const knee=-4.5-2*brake
      coachwork('M-12 -44 Q-16 -40 '+(knee-4)+' -27 Q'+(x-3)+' -22 '+(x-3)+' '+(y-3)+
        ' h6 Q'+(x+6)+' -16 '+(knee+4)+' -24 Q1 -30 -3 -44Z',denim,ink,1.05)
      line([-11,-38,knee-2,-27,x-2,-18,x-1.6,y-6],shade[0],.85)
      line([knee+2,-27,knee-1,-25,knee+2,-25],shade[2],.9)
      line([-12,-37,-8,-36,-6,-39],shade[2],.8)
    } else {
      coachwork('M-10 -43 Q-8 -35 0 -24 L-.4 -8 L6 -8 Q10 -17 9 -25 Q8 -29 1 -44Z',denim,ink,1)
      line([6,-22,4.5,-14],shade[0],.8)
      line([1,-26,5,-24],shade[2],.8)
    }
  })
  at(foot.x/unit,foot.y/unit,foot.z/unit,()=>{
    if(foot.z===scooterDeck.height||foot.z<.1) floor(0,0,0,()=>oval(2,0,6.6,2.9,'#17142373',null))
    scooterShoe(id)
    face(0,0,0,1,()=>{
      rect(-3.3,-7,6.6,3,shade[2],ink,.6,1)
      line([-2.6,-6.5,2.6,-6.5],shade[0],.7)
    })
  })
}

function electricScooter(car,night=0) {
  if(!assets.eroller.naturalWidth) return
  const id=car.scooter-1,brake=1-car.speed/streetLanes[car.lane].speed
  const spin=car.p*unit/scooterRadius
  floor(0,0,0,()=>{
    oval(0,0,25,6.6,'#28233759',null)
    for(const axle of scooterAxles) oval(axle,0,4,2,'#17172591',null)
  })
  face(0,0,0,1,()=>{
    for(const axle of scooterAxles) scooterWheel(axle,spin,id?'#ff9b37':'#67faff')
  })
  cached('scooter-'+id,-28,-50,56,66,()=>scooterChassis(id),3)
  face(0,0,0,1,()=>{
    if(brake>.4) dot(-24,-10,5,'#ff382851',null)
    dot(-24,-10,1.8,brake>.4?'#ff3217':'#9e3026',ink,.7)
    dot(-24.4,-10.5,.65,'#ffc091',null)
  })
  if(night) {
    cycleLamp(14.5,-45,1,night)
    cycleLamp(-24,-10,1,night,true)
  }
  scooterLeg(false,id,brake)
  scooterLeg(true,id,brake)
  at(12/unit,0,47/unit,()=>{
    ctx.rotate(.014*Math.sin(spin*.35)*(1-brake)-.04*brake)
    riderSprite(assets.eroller,id)
  })
}
