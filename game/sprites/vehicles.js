'use strict'

function wheel(x,y,z,r,spin,side=1) {
  face(x,y,z,side,() => {
    dot(0,0,r,'#353342',ink,2)
    dot(0,0,r*.78,null,'#675d5f',1.8)
    dot(0,0,r*.57,'#adbdbe')
    dot(0,0,r*.35,'#f9d977',ink,1)
    ctx.rotate(spin)
    for(let i=0;i<5;i++) {
      dot(0,r*.43,r*.07,ink,null)
      ctx.rotate(2*Math.PI/5)
    }
  })
}

// From the eighties the haulier uses a cab-over, later a box body with an electric powertrain.
function freightTruck(x,y,width,period) {
  if(period<1980) {
    sprite('laster',x,y,width,.76)
    return
  }
  at(x,y,0,()=>{
    ctx.scale(width/260,width/260)
    modernTruck(false,period)
  })
}

function modernTruck(flat,period) {
  const electric=period>=2015
  const body=flat?green:red
  const enamel=electric?['#fffbdd','#e5ecea','#9bb9c2']:body
  const trim=electric?'#13a4a0':flat?'#6aab67':'#e33932'
  block(-.84,-1.89,.34,1.68,3.98,.42,darkSteel)
  block(-.91,-2,.75,1.82,2.52,.23,enamel)
  if(!flat) {
    block(-.91,-1.98,.98,1.82,2.44,1.64,electric?steel:['#fff0c4','#d9bc97','#bc8c5a'])
    face(.92,.44,2.61,-1,()=>{
      rect(0,0,115,74,gradient(0,0,0,74,'#fff8dc','#e8d2b1','#c4b099'),ink,1.5,2)
      for(let i=8;i<114;i+=12) line([i,2,i,70],'#a773472e',1)
      rect(1,51,113,8,trim,null)
      rect(1,63,113,3,trim,null)
      poly([31,43,31,16,39,16,39,33,52,24,52,33,68,24,68,33,84,24,84,43],trim,ink,1)
      for(let i=36;i<80;i+=9) rect(i,37,5,4,'#ffecb3',null)
    })
  }
  block(-.91,.54,.56,1.82,1.49,.77,enamel)
  block(-.89,.56,1.33,1.78,1.43,.95,['#f5fff4','#538797','#396172'])
  block(-.95,.49,2.29,1.9,1.61,.12,enamel)
  for(const a of [-.9,.8]) block(a,1.91,1.34,.1,.11,.95,enamel)
  face(-.89,2.04,2.27,1,()=>{
    poly([5,2,37,2,11,37,5,37],'#caf3f182',null)
    line([18,37,34,22,18,37,42,37,61,24],ink,2.6)
    rect(2,46,82,9,trim,ink,1)
    rect(14,59,58,14,'#263746',ink,2,2)
    for(let i=0;i<3;i++) line([18,62+4*i,67,62+4*i],'#788c90',1.8)
    for(const a of [1,74]) rect(a,61,11,9,'#ffef9d',ink,1.3,2)
    dot(43,65,6,'#e1e9d8')
  })
  face(.95,1.92,2.21,-1,()=>{
    rect(9,0,3,43,enamel[2])
    rect(55,0,8,44,enamel[2])
    rect(43,46,9,4,ink)
    line([2,4,1,25,48,25],'#d2ebdf',1.8)
  })
  block(-.95,2.05,.37,1.9,.12,.19,steel)
  for(const v of [-1.52,-.72,1.38]) wheel(.94,v,.36,17,0,-1)
}

// The lift travels along a tile row. The carriage rises just before the pallet reaches the deck.
function forklift(s) {
  const {x,y,d}=liftPosition(s)
  const z=.14+.46*(1-d)**8+.13*d**10
  shade(x-.83,y-.52,1.58,1.08)

  // The forks point down the negative X axis, away from the viewer even when reversing.
  for(const v of [-.28,.13]) block(x-1.81,y+v,z,.87,.1,.07,darkSteel)
  pallet(x-1.78,y-.41,z+.07,s.lift.load,s.product,motionTime(s))
  block(x-1.01,y-.36,z,.07,.75,.49,steel)
  for(const v of [-.38,.29]) block(x-.94,y+v,.12,.087,.1,1.94,darkSteel)
  pipe([...iso(x-.91,y,.23),...iso(x-.91,y,1.89)],2)

  // Both the chassis and the far side of the cab are closer than the mast.
  block(x-.85,y-.48,.21,1.52,1,.43,gold)
  block(x-.49,y-.39,.64,.78,.85,.1,darkSteel)
  block(x+.29,y-.46,.64,.39,.98,.32,gold)
  const roof=2.29
  const cabPosts=v=>{
    block(x-.59,y+v,.64,.055,.07,roof-.64,darkSteel)
    block(x+.59,y+v,.96,.055,.07,roof-.96,darkSteel)
  }
  cabPosts(-.44)
  face(x+.68,y+.52,.84,-1,()=>{
    rect(2,1,39,15,'#f88d17',ink,1,3)
    for(let i=4;i<15;i+=4) line([7,i,36,i],ink,1.8)
    for(const i of [4,39]) rect(i,19,7,5,'#ff4328')
  })
  for(const u of [-.6,.39]) wheel(x+u,y+.54,.25,13,d*20)
  face(x-.86,y+.53,.64,1,()=>{
    rect(0,1,65,13,gradient(0,0,0,15,'#ffdc50','#ec811c'),ink,1.6,2)
    for(let i=0;i<4;i++) poly([19+7*i,11,23+7*i,3,26+7*i,3,22+7*i,11],ink,null)
    rect(41,15,12,3,'#696a64',ink,1)
  })
  pipe([...iso(x-.74,y+.05,.62),...iso(x-.59,y+.05,.9)],1.8)
  at(x-.59,y+.05,.9,()=>{
    oval(0,0,9,4,null,ink,2)
    line([-7,-1,7,1],ink,1.8)
  })

  // The driver sits between the two rows of cab posts, in front of the steering wheel.
  const driver=employee(s,7)
  const reversing=s.lift.progress>0&&s.lift.progress<.47
  if(driver&&!evacuation(s)&&!(driver.pastime&&!s.lift.progress)) {
    at(x-.15,y,.74,()=>{
      limb([-2,1,-14,-2,-18,4],crew[driver.look][2],7)
      oval(-20,5,5,2.7,'#65412e',ink,1.5)
    })
    person(driver.look,x-.15,y,motionTime(s),-1,'drive',0,0,.315,0,year(s)>=1985,null,false,reversing)
  }
  block(x+.18,y-.39,.64,.12,.8,.54,darkSteel)
  cabPosts(.37)
  block(x-.69,y-.51,roof,1.36,1.08,.085,gold)
  for(let i=0;i<3;i++) tile(x-.5,y-.4+.3*i,roof+.09,.96,.13,'#c18220',ink,.8)
  at(x+.15,y,roof+.13,() => {
    const on=s.lift.progress&&Math.sin(motionTime(s)*9)>.3
    if(on) dot(0,-5,13,'#ffd44b80',null)
    rect(-5,-9,10,9,on?'#fff5b4':'#ed7119',ink,1.7,4)
    rect(-6,-2,12,3,'#344552',ink,1)
  })
}

// Local origin is halfway between the axles, on the road. Both eras share the same tyre tracks.
function motor(period,colors,spin) {
  const vintage=period<1980
  const length=vintage?2.36:2.76
  const width=1.2
  const x=-length/2,y=-width/2

  // Keep the contact shadow attached to the undercarriage, including the two visible tyres.
  floor(0,0,0,()=>{
    rect(x*unit,-28,length*unit,59,'#18203640',null,0,17)
    rect(x*unit+4,-25,length*unit-10,52,'#14152950',null,0,13)
  })
  if(vintage) {
    // At 154 px wide the two tyres touch the road at (-55,-2) and (5,29).
    for(const [u,v] of [[-55,-2],[5,29]]) oval(u,v,10,3.8,'#1716238c',null)
    local(-7,0,()=>sprite('limousine',0,0,154,.68))
    return
  }
  block(x,y,.23,length,width,.46,colors)
  block(x+.48,y+.08,.69,1.48,1.03,.47,['#badcde','#7198a4','#aac8cd'])
  block(x+.46,y+.04,1.13,1.57,1.1,.09,colors)
  for(const u of [.5,1.15,1.89]) block(x+u,y+1.09,.69,.067,.05,.48,colors)
  block(x+2.74,y+.03,.28,.09,1.14,.11,steel)
  face(x+.52,y+1.215,1.11,1,()=>{
    line([2,4,13,17,28,17],'#e1f4ee',1.5)
    line([36,19,36,37],ink,1)
    for(const a of [4,45]) rect(a,23,9,2,'#bfc9be',ink,.9)
    line([-20,35,102,35],period>=2015?'#84f6da':'#e8cdb5',1.7)
  })
  if(period>=2015) for(const a of [.75,1.29]) tile(x+a,y+.23,1.23,.48,.7,'#335c70',ink,.9)
  for(const u of [.44,2.23]) wheel(x+u,y+1.21,14/unit,14,spin)
  face(x+2.77,y+1.17,.63,-1,()=>{
    rect(13,0,29,11,'#3b5166',ink,1,3)
    for(let i=14;i<42;i+=4) line([i,2,i,9],'#d4d7cf',1.7)
    for(const u of [6,49]) dot(u,5,5,'#fffcc9')
  })
}

// The long side of each housing is perpendicular to its lane. Mirror the whole assembly on the other road.
const lightColors={red:'#ff3925',amber:'#ffb500',green:'#00f68b'}
function signalGlow(x,y,r,color,alpha) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color+alpha)
  g.addColorStop(.42,color+'64')
  g.addColorStop(1,color+'00')
  dot(x,y,r,g,null)
}

// Project one short curved visor along the lane normal, using the same profile on both faces.
function signalVisors(side,h,color) {
  const rim=[],base=[],reach=side*7.5
  for(let i=0;i<=16;i++) {
    const angle=(i-8)*Math.PI/16,u=8*Math.sin(angle),crown=Math.cos(angle)
    const v=-4.5-4.8*crown-u*.5
    base.push((u+side*2.6)*dx/unit,v+side*1.3)
    rim.unshift((u+side*2.6+reach)*dx/unit,v+side*1.3+reach*.29-1.3)
  }
  for(const y of [-16,0,16]) local(0,y,()=>{
    const enamel=gradient(0,-10,0,3,'#859da5','#405966','#263d49')
    if(side>0) poly([...base.slice(16),...rim.slice(0,18)],'#1b303a',ink,.95)
    poly([...base,...rim],enamel,ink,1.15)
    line(rim,'#132631',1.1)
    if(y===h) line(rim.slice(10),color,1.15)
    line(base.slice(8,20),'#a6bac0',.85)
  })
}

function signalHead(signal,rear) {
  const color=lightColors[signal],h=signal==='red'?-16:signal==='green'?16:0

  // From behind, the beam leaves the hoods towards approaching drivers. The back plate stays opaque.
  if(rear) {
    local(-8,h-1,()=>{
      ctx.rotate(.43)
      ctx.scale(1,.62)
      signalGlow(-15,0,45,color,'ef')
    })
    signalVisors(-1,h,color)
  }

  // Enamel top, shaded side and a brass seam around the cast housing.
  poly([-12.65,-22.3,8.15,-34.3,12.65,-31.7,-8.15,-19.7],'#75909b',ink,1.6)
  poly([-12.65,-22.3,-8.15,-19.7,-8.15,34.3,-12.65,31.7],'#344f5b',ink,1.6)
  line([-11,-20,-11,31],'#879da6',1)
  local(2.25,1.3,()=>{
    ctx.transform(dx/unit,-.5,0,1,0,0)
    rect(-12,-27,24,54,rear?'#405b63':'#ffce70',ink,1.8,4)
    rect(-9.5,-24.5,19,49,rear?'#324950':'#20313a',ink,1.2,3)
    if(rear) {
      for(const y of [-21,21]) for(const x of [-6.5,6.5]) dot(x,y,1.15,'#afc0bb',ink,.65)
      for(const y of [-14,-10,-6,6,10,14]) line([-5,y,5,y],'#1b303a',2)
      rect(-6,-2,12,4,'#e5af55',ink,.75,1)
      return
    }
    for(const [y,tint] of [[-16,'#632d34'],[0,'#614a24'],[16,'#154b45']]) {
      const lit=y===h
      dot(0,y,7.5,'#10252c',ink,1.2)
      dot(0,y,6.1,lit?color:gradient(-4,y-4,2,y+5,tint,'#13232b'),null)
      if(lit) {
        signalGlow(0,y,17,color,'be')
        dot(0,y,4.6,gradient(0,y-5,0,y+6,'#ffffce',color),null)
        dot(-1.5,y-2,1.9,'#ffffff',null)
      }
    }
  })
  if(rear) signalGlow(-15,h-4,18,color,'f2')
  else signalVisors(1,h,color)
}

function junctionLights(t,enqueue) {
  if(!inDistrictView(crossroads.x,crossroads.y,350)) return
  for(const [x,y,vertical] of [[15.69,18.79,false],[19.31,14.68,false],[15.69,14.68,true],[19.31,18.79,true]]) {
    const signal=signalAt(t,vertical)
    const side=vertical?Math.sign(y-crossroads.y):Math.sign(x-crossroads.x)
    const stop=vertical?crossroads.y+side*crossroads.d:crossroads.x+side*crossroads.w
    if(vertical) tile(side<0?16.1:17.56,stop,.02,1.31,.1,'#fff2ca',null)
    else tile(stop,side<0?16.54:15.09,.02,.1,side<0?1.92:1.33,'#fff2ca',null)

    enqueue(x+y,()=>at(x,y,0,()=>{
      oval(0,0,12,5,'#18243155',null)
      oval(0,-2,7,3.8,'#46555c',ink,1.4)
      line([0,-3,0,-66],ink,5)
      line([-1,-5,-1,-64],'#a2b3ad',2)
      rect(-5,-19,10,15,'#364551',ink,1,2)
      line([-4,-16,4,-16],'#ffd464',3)
      line([-4,-10,4,-10],'#ffd464',3)
      if(vertical) ctx.scale(-1,1)
      local(0,-77,()=>cached('signal-'+side+'-'+signal,-80,-70,116,132,()=>signalHead(signal,side<0),2))
    }))
  }
}

// The cycle lane continues across the junction. Leave the cross street's markings visible between dashes.
function cycleLane() {
  const y=streetLanes[2].fixed-.29
  tile(-130,y,.012,146,.58,'#b87656','#f3d9a6',1.3)
  tile(19,y,.012,111,.58,'#b87656','#f3d9a6',1.3)
  for(let i=0;i<6;i++) tile(16.06+i*.5,y,.012,.34,.58,'#c781639f',null)
}

function traffic(t,period,enqueue,s) {
  cycleLane()
  junctionLights(t,enqueue)
  const saved=s.network.traffic
  const road=saved?.seconds===t?saved:initialTraffic(t,period>=1980,roadOccupants(s))
  for(const car of road.cars) {
    const {x,y}=streetBody(car,period>=1980)
    if(!inDistrictView(x,y,112)) continue
    enqueue(x+y,()=>at(x,y,0,()=>{
      if(car.lane===2) return cyclist(car.p)
      if(car.lane===1) ctx.scale(-1,1)
      motor(period,car.lane===1?['#f4af84','#b3392c','#812627']:['#a0d4da','#418995','#296176'],car.p*unit/14)
    }))
  }
}

// Pedals, knees and spokes move together, so the cyclist coasts through the gate.
function cyclist(x) {
  oval(0,0,38,10,'#2c304348',null)
  ctx.transform(.88,.5,0,1,0,0)
  const spin=x*3
  for(const a of [-21,21]) {
    dot(a,-13,13,'#c7e6ea44',ink,3)
    local(a,-13,()=>{
      ctx.rotate(spin)
      for(let i=0;i<5;i++) {
        line([0,-12,0,12],'#f4e3bf',.85)
        ctx.rotate(Math.PI/5)
      }
    })
  }
  const ankle=[Math.cos(spin)*6,-13+Math.sin(spin)*6]
  line([-21,-13,-10,-32,0,-13,-21,-13,12,-29,-10,-32],ink,2.75)
  line([21,-13,12,-34,6,-35],ink,3)
  limb([-10,-33,1,-26,ankle[0],ankle[1]],'#774c36',6)
  limb([-10,-34,-6,-48],'#287b8a',13)
  limb([-5,-47,0,-39,8,-35],'#ffb488',4)
  dot(-2,-59,9,'#ffb488')
  dot(3,-60,1.2,ink)
  oval(-3,-66,12,4,'#ddb44b')
  oval(ankle[0]+2,ankle[1],5,2.6,'#673923')
  rect(-32,-37,17,9,'#e1a557',ink,1.6,2)
}

// The emergency crew arrives through the side gate with a rotating beacon and a ladder.
function fireEngine(s,age,body) {
  const x=body.x-1.83,y=body.y-.7
  shade(x,y,3.8,1.52)
  block(x,y,.23,3.65,1.4,.51,red)
  block(x+.15,y+.06,.74,1.14,1.26,.62,['#dbf3ee','#6194a0','#46828f'])
  block(x+.1,y,.74,1.22,.13,.66,red)
  block(x+.08,y+.01,1.34,1.31,1.37,.1,red)
  block(x+1.42,y,.74,2.1,1.4,.73,red)
  for(const u of [.63,2.93]) wheel(x+u,y+1.4,.29,15,x*4)
  face(x+1.55,y+1.405,1.38,1,()=>{
    rect(0,0,85,27,'#929da5',ink,2)
    for(let i=3;i<27;i+=4) line([1,i,84,i],'#42525a',1)
    rect(38,20,12,4,'#f1e4b7')
  })
  for(const v of [.47,1.05]) block(x+.78,y+v,1.47,2.88,.07,.07,wood)
  for(let i=0;i<10;i++) block(x+.84+i*.29,y+.47,1.49,.045,.58,.04,steel)
  at(x+.52,y+.72,1.57,()=>{
    if(Math.sin(age*15)>.1) dot(0,-4,19,'#6ca8ff61',null)
    rect(-6,-9,12,12,Math.sin(age*15)>.1?'#e7ffff':'#1c75ee',ink,1.6,4)
  })
  if(age>5) {
    const progress=Math.min(1,(age-5)*.24)
    const fx=7.65-2*progress
    person(8,fx,12,motionTime(s),-1,progress<1?'walk':'work',progress*23,.65,0,0,true)
    const start=iso(fx,12,.87)
    line([...iso(x+1.4,y+1.48,.3),...iso(fx+1,12.3,.04),...start],'#af451e',4)
    if(progress===1) {
      const end=iso(2,4,1.5)
      for(let i=0;i<48;i++) {
        const a=(age*1.6+i/48)%1
        const rise=4*a*(1-a)
        dot(start[0]+a*(end[0]-start[0])+4*Math.sin(i),start[1]+a*(end[1]-start[1])-150*rise,2.5,'#bde5f4bc',null)
      }
    }
  }
}
