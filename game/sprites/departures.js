'use strict'

// A consignment has one visible exit. Stay on the same clock when the last unit is invoiced.
function dispatchMotion(s) {
  const exit=s.outbound
  if(exit) {
    const {product,delivery,duration,remaining}=exit
    return {product,delivery,f:1-remaining/duration,age:0}
  }
  const product=s.shipment?.id
  if(product===undefined||product!==s.lastBill?.product) return
  const delivery=s.lastBill.delivery
  if(!delivery||delivery==='truck') return
  const age=motionSeconds(s.time-s.lastShipment)
  if(age>=0&&age<7) return {product,delivery,f:1,age}
}

// Large finished machines roll out at the shipping entrance. Their carrier already reserves this lane.
function outgoingVehicle(s,x,y,load,leaving) {
  const {id}=load
  const {family,delivery}=productionRecipe(id)
  if(leaving&&family==='vehicle'&&delivery==='truck') {
    if(id===33) return deliveryTruck(x,y,year(s))
    return at(x,y,0,()=>{
      if(id===34) return departingTractor(productEdition(id),y*unit)
      ctx.scale(-1,1)
      motor(id===53?'electric':factoryCarModel(s),0,y*unit/14)
    })
  }
  if(delivery!=='heavy') {
    const model=shippingTruckReturned(s)?loadingTruck(s):travellingTruck(s)

    // At the bay only the forks need side access. A crane always lowers the pallet from above.
    const loading=s.lift.progress>0||load.items&&load.n>0
    const sideDown=loading&&shippingTruckReady(s)&&!loadingMode(s,{product:load.id})
    const dock=shippingDock(s),ramp=rearDock(s,dock)
    const rear=ramp||portalBay(s,dock)
    const open=ramp&&(shippingTruckReady(s)||!!s.lift.withdraw)
    return freightTruck(x,rear?y-rearLength/2:y,290,model.year,load,model,!rear&&sideDown,rear?{open}:null)
  }
  deliveryTruck(x,y,year(s))
  if(!load.n&&!s.outbound) return
  const rise=s.outbound?Math.max(0,1.5-2*dispatchMotion(s).f):0
  at(x-.12,y-.81,1.51+rise,()=>{
    for(const v of [-.61,.62]) pipe([...iso(-.54,v),...iso(.54,v)],4)
    for(const u of [-.34,.1,.54]) {
      const blade=(v,r,z)=>iso(u+r,v,z)
      poly([...blade(.9,-.17,.07),...blade(.92,.12,.07),...blade(.43,.22,.11),
        ...blade(-1.85,.02,.38),...blade(-1.88,-.08,.38)],steel[0],ink,1.7)
      line([...blade(-1.85,.02,.38),...blade(-1.57,.03,.35)],red[1],5)
      face(u,.91,.08,1,()=>dot(0,0,7,steel[2],'#eff1db',2))
    }
    for(const v of [-.57,.43]) {
      limb([...iso(-.61,v),...iso(-.56,v,.34),...iso(.87,v,.34),...iso(.91,v)],gold[1],2.7)
      if(rise) line([...iso(-.56,v,.34),...iso(0,0,1.25),...iso(.87,v,.34)],ink,2)
    }
    if(rise) pipe([...iso(0,0,1.25),...iso(0,0,3-rise),...iso(1.43,0,3-rise)],3.3)
  })
}

// The rear rims turn more slowly than the steering wheels on the same road.
function departingTractor(modern,distance) {
  function axle(x,y,r) {
    const z=r/unit
    if(x<0) pipe([...iso(-.55,y,z),...iso(.55,y,z)],3)
    const outer=iso(x,y,z),inner=iso(x-.19,y,z)
    limb([...inner,...outer],'#383643',r*1.72)
    face(x,y,z,-1,()=>{
      dot(0,0,r,gradient(-r,0,r,0,'#5e5a56','#222632'),ink,2)
      ctx.rotate(-distance/r)
      for(let j=0;j<20;j++) {
        line([-1,r-2,2,r+.5],'#78716d',2.2)
        ctx.rotate(Math.PI/10)
      }
      dot(0,0,r*.63,gradient(0,-r,0,r,'#fffada',steel[1]),ink,1.3)
      dot(0,0,r*.46,red[1],red[2],1.4)
      dot(0,0,r*.18,steel[0],ink,1.1)
      for(let j=0;j<6;j++) {
        dot(0,r*.34,1,steel[0],ink,.6)
        ctx.rotate(Math.PI/3)
      }
    })
  }
  function wheels(x) {
    axle(x,-.69,26)
    axle(x,.96,15)
  }
  floor(0,0,0,()=>oval(6,5,39,73,'#16213461',null))
  wheels(-.54)
  block(-.34,-1.09,.34,.68,2.25,.4,darkSteel)

  // The steering column and independent cab sit above the axle.
  at(0,-.55,1.25,()=>coachSeats(-10,1,1.24,1))
  limb([...iso(-.35,.04,1.13),...iso(-.35,1.12,1.12)],green[0],7)
  face(.35,1.22,1.17,-1,()=>{
    rect(0,0,59,30,gradient(0,0,0,30,...green),ink,1.8,5)
    for(let i=8;i<29;i+=4) line([i,8,i-1,17],green[2],1.9)
    rect(31,13,16,5,gold[1],ink,1,2)
  })
  face(-.35,1.22,1.17,1,()=>{
    rect(0,0,34,32,gradient(0,0,0,28,...green),ink,1.8,7)
    rect(4,6,26,23,darkSteel[2],steel[1],1.3,4)
    for(let i=9;i<27;i+=4) line([6,i,27,i],steel[1],1.1)
    for(const i of [1,33]) dot(i,8,4.2,gold[0],ink,1.4)
  })
  floor(-.35,.02,1.17,()=>rect(0,0,34,57,gradient(0,0,34,0,...green),ink,1.5,6))
  pipe([...iso(-.12,.52,1.17),...iso(-.12,.52,1.81),...iso(-.12,.39,1.88)],2.5)
  if(modern) {
    const glass=gradient(0,0,0,36,'#98def299','#29829841')
    face(-.47,-.07,1.98,1,()=>rect(0,0,45,38,glass,ink,2.4,4))
    face(.47,-.07,1.98,-1,()=>{
      rect(0,0,43,38,glass,ink,2.4,4)
      line([29,1,29,36],ink,2)
      for(const j of [9,14]) line([j+7,4,j,19],'#f4fcffac',2)
    })
    floor(-.52,-1.03,2,()=>rect(0,0,50,51,gradient(0,0,49,12,...green),ink,2,6))
    turnedDrum(.22,-.78,2,4,5,gold)
  }
  face(.74,-.69,.55,-1,()=>coachwork('M-34 -8Q-29 -32 -1 -34Q25 -33 32 -14L29 -8Q-1 -26 -32 -4Z',green[1],ink,2))
  wheels(.73)
}

function departurePoint(exit) {
  const {delivery,f,age}=exit
  if(delivery==='rail') return [-4-2*f-age*age*1.72,railY-3,.6]
  if(delivery==='launch') {
    const y=26+2.25*f*f+age*1.61
    return [-4.7+Math.min(3,Math.max(0,y-29)*.78),y,.27]
  }
  if(delivery==='flight') {
    const run=5*f*f*f+2.95*age+1.24*age*age
    return [airfieldPoint[0]+run,airfieldPoint[1],.08+Math.max(0,run-8)*.49]
  }
}

// Each aircraft is built in world coordinates. The wheels retract only after the nose lifts.
function airliner(id,t,z) {
  const electric=id===60,prop=id===13
  const body=prop?red:electric?enamelMint:enamelBlue
  const width=prop?1.6:electric?1.52:2.41
  const length=prop?1.37:electric?1.57:2.56
  const wing=(dir,x,r,reach)=>{
    const point=(u,y,v)=>iso(x+u*r,dir*y*reach,v)
    poly([...point(-.43,0,.91),...point(-.85,.97,1.15),...point(-.54,1,1.2),...point(.62,0,.91)],
      gradient(0,-95,0,0,steel[0],steel[1],steel[0]),ink,1.85)
    line([...point(-.85,.97,1.15),...point(-.54,1,1.2)],body[1],3.7)
    line([...point(-.31,.13,.95),...point(-.71,.9,1.14)],steel[2],1.3)
    if(r<1||prop) return
    // A tapered pylon connects the nacelle to the underside of the swept wing.
    poly([...point(-.43,.54,1.08),...point(-.05,.54,1.08),...point(.42,.54,.79),...point(.04,.54,.79)],steel[1],ink,1.4)
    const engine=point(.32,.54,.79)
    const cap=point(.67,.54,.79)
    limb([...point(.06,.54,.79),...cap],steel[0],16)
    line([...engine,...cap],body[1],6)
    face(x+.67*r,dir*.54*reach,.79,-1,()=>{
      dot(0,0,9,steel[2],steel[0],1.8)
      ctx.rotate(t*13)
      if(electric) limb([0,-19,0,19],ink,3.8)
      else for(let j=0;j<7;j++) {
        line([0,2,2,8],steel[0],1.1)
        ctx.rotate(Math.PI*2/7)
      }
      dot(0,0,3,body[0])
    })
    local(...point(-.6,.99,1.2),()=>dot(0,0,2.1,dir===1?'#23db8a':'#fe675c',ink,.6))
  }
  if(z<1.46) for(const [x,y] of [[-.27,-.55],[-.27,.55],[length*.62,0]]) {
    pipe([...iso(x,y,.72),...iso(x,y,.18)],2.3)
    wheel(x,y,.14,7,t)
  }
  wing(-1,0,1.22,width)
  wing(-1,-length*.73,.53,width*.42)
  face(-length,0,2.28,1,()=>{
    poly([0,50,5,0,20,0,49,49],body[1],ink,1.9)
    line([7,24,26,20],body[0],3.4)
    dot(16,14,4,gold[1],ink,1)
  })
  const nose=iso(length,0,.87)
  const tail=iso(-length,0,1.19)
  const [u,v]=nose,[a,b]=tail
  ctx.beginPath()
  ctx.moveTo(a-4,b-8)
  ctx.bezierCurveTo(a+4,b-18,u-45,v-54,u-7,v-15)
  ctx.bezierCurveTo(u+14,v+4,u-3,v+17,u-23,v+9)
  ctx.quadraticCurveTo(a-19,b+23,a-4,b-8)
  paint(gradient(a,b+32,a+32,b-18,steel[2],prop?gold[1]:steel[1],prop?gold[0]:'#fffef1','#fffced'),ink,1.75)
  line([a+9,b+7,u-26,v-5,u-7,v-6],body[1],4)
  line([u-20,v-12,u-12,v-12,u-6,v-9],ink,4)
  if(prop) face(length,0,.87,-1,()=>{
    ctx.rotate(t*13)
    limb([0,-29,0,29],ink,4)
    for(const dir of [-1,1]) line([0,24*dir,0,28*dir],gold[1],3)
    dot(0,0,6,red[1],ink,1.4)
  })
  for(let i=1;i<(prop?3:electric?6:11);i++) {
    const f=prop ? .36+i*.125 : i/(electric?7:13)
    oval(a+(u-a)*f,b+(v-b)*f-1,2.25,3.45,ink,steel[0],.9)
  }
  wing(1,-length*.73,.53,width*.42)
  wing(1,0,1.22,width)
}

// The windsock and threshold lights keep the remote apron recognisable at low zoom.
function airportApron(s,enqueue,exit) {
  const [x,y]=airfieldPoint
  if(!inDistrictView(x+9,y,900)) return
  if(exit?.delivery!=='flight'&&!s.objects.some(o=>o.type==='finish-aircraft')) return
  // A short service lane joins the apron to the eastern district road without crossing the runway.
  const gate=x+19,road=16
  tile(gate,y+1.02,0,road-gate,1.35,'#757783','#ded6ad',2.4)
  tile(x-4,y-2.5,0,25,5,'#8f9193','#ded3a7',4)
  line([...iso(gate,y+.64),...iso(gate+.58,y+1.69),...iso(road,y+1.69)],gold[0],2.2)
  for(const d of [1,2.4]) {
    enqueue(gate+y+d+2,()=>{
      turnedDrum(gate+2.42,y+d,0,5,21,gold)
      turnedDrum(gate+2.42,y+d,.215,5,5,darkSteel)
    })
  }
  for(const d of [-2.18,2.18]) {
    tile(x-4,y+d,.01,25,.07,'#fff9d4',null)
    for(let i=-3;i<21;i+=2) at(x+i,y+d,.05,()=>dot(0,0,2.7,'#fff5ba',ink,.95))
  }
  for(let i=-3;i<21;i+=2) tile(x+i,y,.01,1,.1,'#fffae4',null)
  for(let j=-2;j<2;j+=.5) tile(x-3.54,y+j,.02,1.2,.22,'#fffde4',null)
  for(let i=-2;i<21;i+=3) line([...iso(x+i,y-2.13),...iso(x+i,y+2.13)],'#1e34572d',1.8)
  enqueue(x+y-6,()=>{
    turnedDrum(x-1,y-2.8,0,7,6,steel)
    pipe([...iso(x-1,y-2.8),...iso(x-1,y-2.8,2.6)],2.3)
    at(x-1,y-2.8,2.6,()=>{
      const v=4*Math.sin(motionTime(s)*4)
      for(let j=4;j>=0;j--) {
        const a=j*9,b=8-j
        poly([a,-b+v*j/5,a+10,-b+1+v*(j+1)/5,a+10,b-1+v*(j+1)/5,a,b+v*j/5],j%2?'#fff5ca':red[1],ink,1)
      }
      oval(0,0,4,8,red[2],ink,1)
    })
  })
}

function departingPlane(s,exit,enqueue) {
  const [x,y,z]=departurePoint(exit)
  if(!inDistrictView(x,y,210,215+unit*z)) return
  if(z<11) at(x+.04*z,y+.05*z,.04,()=>{
    ctx.globalAlpha*=Math.max(0,1-z/11)
    oval(0,5,exit.product===36?108:72,exit.product===36?41:29,'#24304745',null)
  })
  enqueue(x+y+z*2,()=>{
    const spin=motionTime(s)
    at(x,y,z,()=>airliner(exit.product,spin,z))
    hitBox('order',x,y,z-1.6,272,216,products[exit.product].name,dispatchLot(s)?.name||s.lastBill.name)
  })
}

function hasWagonSiding(s,exit) {
  return s.rail&&(exit?.delivery==='rail'||s.objects.some(o=>o.type==='finish-vehicle'))
}

function wagonSiding(s,exit,enqueue) {
  const {x0,x1,y0,y1}=camera.tiles
  const y=railY-3
  if(x0>2||y0>y+3||y1<y-3||!hasWagonSiding(s,exit)) return
  for(let a=4*Math.floor(x0/4);a<Math.min(0,x1);a+=4) if(inDistrictView(a+2,y,211)) drawTrack(a,y)
  for(const d of [-.54,.54]) block(-.34,y+d-.08,.15,.23,.16,.71,darkSteel)
  block(-.35,y-.89,.77,.23,1.78,.21,red)
  if(exit?.delivery!=='rail') return
  const [x]=departurePoint(exit)
  if(!inDistrictView(x,y,192)) return
  enqueue(x+y-34,()=>{
    at(x,y,0,()=>{
      wagonRunningGear(x/.225)
      wagonBody(shopEra(s),1,null)
      face(1.75,.69,.79,1,()=>dot(0,0,4,red[0],ink,1))
    })
    if(!exit.age) craftsperson(motionTime(s),x+1,y+1,.05,-1,true)
    hitBox('order',x,y,-.55,182,117,products[exit.product].name,dispatchLot(s)?.name||s.lastBill.name)
  })
}

function drawDepartures(s,enqueue) {
  const exit=dispatchMotion(s)
  airportApron(s,enqueue,exit)
  wagonSiding(s,exit,enqueue)
  if(exit?.delivery==='flight') departingPlane(s,exit,enqueue)
}

// The hull sits between the two piers. Launching shifts only the finished vessel.
function launchVessel(s,exit) {
  const [x,y,z]=departurePoint(exit)
  const t=motionTime(s)
  const ferry=exit.product===59,speed=exit.product===32
  const bob=.045*Math.sin(t*1.7)
  const wake=Math.min(1,exit.f*exit.f+exit.age)
  at(x,y,.06,()=>{
    ctx.scale(-1,1)
    hullReflection(t,speed?68:90,30)
  })
  at(x+4.7,y-26,z-.27+bob,()=>{
    if(speed) {
      at(-4.7,26,.56,()=>{
        const panel=(side,h)=>[...iso(0,1.8,h+.32),...iso(side*.63,.8,h+.12),...iso(side*.74,-1.36,h)]
        for(const d of [-1,1]) {
          poly([...panel(d,.18),...iso(d*.54,-1.23,-.33),...iso(d*.43,.56,-.41),...iso(0,1.72,-.21)],red[1],ink,2.1)
          line(panel(d,.05),gold[0],3.7)
        }
        poly([...panel(-1,.22),...iso(.74,-1.36,.22),...iso(.63,.8,.34)],enamelIvory[0],ink,1.9)
        tile(-.57,-1.19,.3,1.14,1.5,'#824530',ink,1.5)
        for(const y of [-.95,-.43]) for(const x of [-.34,.32]) turnedDrum(x,y,.23,10,9,steel)
        face(-.64,.42,.76,1,()=>{
          rect(0,0,60,21,gradient(0,0,0,18,'#5e8ca6','#abecf7'),ink,2,4)
          for(const x of [20,38]) line([x,1,x,20],ink,2)
          for(const x of [11,33,48]) line([x,3,x-6,15],'#efffff',2)
        })
        turnedDrum(0,-1.26,.14,9,24,darkSteel)
      })
      return
    }
    buildingHull(.75+.25*Math.min(1,exit.f*2.35),shopEra(s))
    if(exit.f<.28) return
    tile(-5.43,24.56,1.31,1.46,2.52,steel[1],ink,1)
    if(exit.product===44) {
      for(let j=0;j<3;j++) {
        const y=25.58+j*.49
        block(-5.36,y,1.32,1.33,.47,.45,[red,green,gold][j])
        face(-5.35,y+.48,1.77,1,()=>{
          for(let i=3;i<61;i+=6) line([i,2,i,19],ink,1.05)
        })
      }
    } else if(!ferry) {
      for(const y of [25.68,26.4]) {
        block(-5.28,y,1.31,1.09,.61,.18,wood)
        for(let i=0;i<5;i++) tile(-5.26+i*.21,y+.04,1.5,.18,.52,wood[0],wood[2],.85)
      }
    }
    if(exit.f<.46) return
    const l=ferry?1.98:.78
    block(-5.27,24.72,1.31,1.14,l,.74,enamelIvory)
    for(let i=0;i<(ferry?8:3);i++) face(-4.12,24.72+l-i*.24,1.98,-1,()=>{
      rect(1,0,9,13,'#215371',ink,1.1,1.5)
      line([3,8,7,3],steel[1],1)
    })
    face(-5.27,24.72+l,2.04,1,()=>{
      for(let i=0;i<4;i++) rect(3+i*13,5,10,14,'#2c6076',ink,1,1)
      line([1,25,53,25],ferry?'#009c93':red[1],3)
    })
    block(-5.34,24.67,2.07,1.27,l+.09,.08,ferry?enamelMint:enamelBlue)
    turnedDrum(-4.7,24.91,2.13,9,22,ferry?steel:red)
    if(!ferry) turnedDrum(-4.7,24.91,2.54,10,7,darkSteel)
    pipe([...iso(-4.7,25.39,2.15),...iso(-4.7,25.39,2.95)],1.8)
    const [u,v]=iso(-4.7,25.39,2.91)
    poly([u,v,u+21,v+4+Math.sin(7*t)*3,u,v+10],red[1],ink,1)
  })
  for(let i=0;i<18;i++) {
    const f=(t*.99+i/18)%1
    const a=x+(i%2===0?-1:1)*(.85+.6*f*wake)
    const b=y+1.57-f*3.1
    line([...iso(a,b,.12),...iso(a,b-.26,.12)],'#e4fafba9',1+2*wake)
  }
}
