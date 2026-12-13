'use strict'

// A repeatable four-tile section of ballast, sleepers, chairs and polished steel heads.
function trackSection() {
  const rand=randomStream(610)
  tile(0,-1.13,0,4,2.26,'#948a73',null)
  tile(0,-.93,.01,4,1.86,'#605e54',null)
  for(let i=0;i<148;i++) {
    const [x,y]=iso(rand()*4,rand()*2.2-1.1,.03)
    oval(x,y,1+rand()*2.2,1.4,rand()>.5?'#b8ab90':'#484c4d',null)
  }
  for(let i=0;i<10;i++) {
    const x=i*.4+.1
    block(x,-.85,.02,.2,1.7,.07,wood,'#392c25',1.1)
    for(const y of [-.54,.54]) tile(x,y-.15,.095,.2,.3,'#354152',null)
  }
  for(const y of [-.54,.54]) {
    block(0,y-.045,.1,4,.09,.08,darkSteel,'#373338',.8)
    line([...iso(0,y,.19),...iso(4,y,.19)],'#fff9cd',2.2)
  }
}

// Keep the moving wheel faces independent of the cached body and suspended axle boxes.
function wagonRunningGear(spin) {
  floor(0,0,.15,()=>{
    rect(-92,-32,185,66,'#1623384b',null,0,13)
    rect(-78,-25,159,55,'#1b243c75',null,0,11)
  })
  for(const a of [-1.22,1.22]) {
    for(const y of [-.54,.54]) for(const d of [-.24,.24]) {
      wheel(a+d,y,.41,10.8,spin)
      if(y<0) continue
      face(a+d,.58,.41,1,()=>{
        dot(0,0,7,'#485864','#e9d8bb',1.2)
        ctx.rotate(spin)
        line([-6,0,6,0],'#efac50',1.8)
        dot(0,0,2.4,'#e6d7bd')
      })
    }
    face(a,.635,.55,1,()=>{
      poly([-21,-2,21,-2,16,6,8,6,5,9,-5,9,-8,6,-16,6],gradient(0,-2,0,9,'#a8a397','#534943','#272632'))
      for(const z of [1,3.8,6.6]) line([-5,z,5,z],'#d0b095',1.3)
      for(const u of [-12,12]) dot(u,2,1.9,'#e7d8b8')
    })
  }
}

// Planked drop sides gave way to pressed panels, then stake cars and low intermodal decks.
function wagonBody(era,i,load) {
  const panel=i%2?['#ec9862','#b94c31','#6d3029']:['#8ac8bc','#237e77','#1f454a']
  const rim=era===3?'#49c9bf':era===2?'#f8b42d':'#dcc498'
  const metal=gradient(-40,0,60,8,'#2f3442','#829299','#344655')
  const board=(x,y,w,sign,outer)=>{
    const side=sign===1,flat=era>=2&&side
    const h=flat?0:era===0?19:era===1?22:14
    face(x,y,.8,sign,()=>{
      if(h) {
        const color=gradient(0,-h,0,0,...panel)
        rect(0,-h,w,h,color,ink,1.4,1.5)
        if(era===0) {
          for(const j of [6,12]) {
            line([1,-j,w-1,-j],panel[2],1.3)
            line([2,-j+1,w-2,-j+1],panel[0],.7)
          }
        } else {
          const n=side?8:4
          for(let j=0;j<n;j++) {
            const u=j*w/n+4
            rect(u,3-h,w/n-8,h-7,panel[1],panel[2],1.6,3)
            line([u+2,-5,u+w/n-10,-5],panel[0],1)
          }
        }
        line([1,-h,w-1,-h],ink,3.1)
        line([1,-h-1,w-1,-h-1],panel[0],1.8)
      }
      const n=side?(era===3?2:4):2
      for(let j=0;j<=n;j++) {
        const u=3+j*(w-6)/n
        const rise=flat?(era===2?24:6):h+2
        poly([u-3,1,u-2,-rise,u+2,-rise,u+3,1],metal,ink,.9)
        line([u-1,-rise+1,u-1,-2],rim,1)
        dot(u,-rise+2,1,'#faf1d5',null)
        rect(u-4,-3,8,4,rim,ink,1,1)
      }
      if(outer&&!side) for(const u of [11,w-11]) {
        rect(u-3,-11,6,9,'#bc3127',ink,1,1)
        line([u-2,-9,u+2,-6],'#ffeec7',2)
      }
    })
  }

  // Coupling shafts extend into the next wagon, buffers stay inside the pitch.
  block(-2,-.12,.46,4,.24,.1,darkSteel)
  block(-1.85,-.75,.52,3.7,1.5,.17,darkSteel)
  for(const side of [-1,1]) for(const y of [-.52,.52]) {
    pipe([...iso(side*1.82,y,.58),...iso(side*1.97,y,.58)],3)
    face(side*1.97,y,.58,-1,()=>dot(0,0,5.1,'#47505b','#171c29',1))
  }
  face(-1.85,.77,.71,1,()=>{
    poly([0,0,178,0,178,7,128,7,115,13,64,13,50,7,0,7],metal)
    for(const u of [4,45,65,112,131,171]) rect(u,2,4,3,rim,null)
    for(const u of [56,116]) dot(u,5,1.7,'#fef4bd',ink,.8)
    for(const u of [68,104]) rect(u,4,7,5,'#132738',null,0,2)
    rect(74,-1,29,12,'#fff0ce',ink,1,1)
    ctx.fillStyle=ink
    ctx.font='bold 9px monospace'
    ctx.textAlign='center'
    ctx.fillText('G–0'+(i+1),88,8)
    dot(43,7,5,'#293948','#f3ac25',1.6)
    line([38,7,48,7,43,7,43,3],'#f4b437',1.5)
    for(const u of [6,155]) line([u,7,u,14,u+11,14,u+11,7],'#4b403c',1.7)
  })

  // Recessed floor of oak or pressed steel. Leave it visible on the return trip.
  floor(0,0,.79,()=>{
    rect(-89,-39,178,78,gradient(0,-39,0,39,...(era>=2?steel:['#ad603c','#ffe1a0','#b67448'])),ink,2,2)
    for(let u=-80;u<88;u+=10) {
      line([u,-38,u,38],'#29364389',1)
      line([u+1,-38,u+1,38],'#fff4c999',1)
      for(const v of [-27,27]) dot(u+4,v,.9,'#303141c0',null)
    }
    for(const v of [-33,33]) line([-87,v,87,v],era===3?rim:'#3a303573',2.2)
  })
  board(-1.85,.79,76,-1,false)
  board(-1.85,-.79,178,1,false)
  if(load!=null) railPallet(0,0,.8,load)
  board(-1.85,.79,178,1,true)
  board(1.85,.79,76,-1,true)
}

// The axle line follows the rail, and stack drift reverses during the return trip.
function shunter(s,x,t) {
  const moving=t.elapsed<railRun||t.elapsed>railDuration(t)-railRun
  const head=t.elapsed<railDuration(t)-railRun
  at(x,railY,.18,()=>{
    floor(0,0,0,()=>rect(-104,-31,208,65,'#131d3094',null,0,12))
    const color=head?'#fff3af':'#e83c27'
    if(year(s)>=2005) {
      // The near wheel flanges follow the south rail. The battery shunter has no exhaust plume.
      return local(0,2*dy*.54,()=>transportSprite('train',()=>{
        for(const [u,v] of [[1355,393],[1434,354]]) signalGlow(u,v,25,color,'fc')
        if(moving&&Math.sin(motionTime(s)*7)>0) signalGlow(1056,69,34,'#ffa227','ff')
      }))
    }
    sprite('rangierlok',0,0,244,.71)
    const phase=(x-railStop)/.24
    for(const [u,v] of [[-62,-11],[-35,3],[-4,15]]) {
      const px=u+Math.cos(phase)*5,py=v+Math.sin(phase)*6
      dot(px,py,1.6,'#ebcc8d',ink,.8)
    }
    local(-72,-106,()=>engineSmoke(motionTime(s),moving?(head?-41:41):7,40,moving?.53:.27))
    for(const [u,v] of [[56,4],[87,-9]]) {
      const g=ctx.createRadialGradient(u,v,1,u,v,10)
      g.addColorStop(0,color)
      g.addColorStop(1,color+'00')
      dot(u,v,10,g,null)
    }
  })
}

// A pallet stays bolted to a car until the crane's hook has lowered to it.
function railPallet(x,y,z,id) {
  at(x,y,z,()=>{
    block(-1.1,-.54,0,2.2,1.08,.1,wood)
    for(const u of [-.97,-.52,.07,.53]) block(u,.54,.022,.39,.01,.05,darkSteel,ink,.65)
    if(id>2) {
      for(const a of [-.97,.04]) {
        crate(a,-.46,.1,.9)
        at(a+.45,0,.91,()=>{
          rect(-13,-10,26,20,'#fff3cc','#85502b',1.2,2)
          ctx.translate(0,5)
          ctx.scale(.37,.37)
          materialLot(id)
        })
      }
      return
    }

    // The pair of coils stays at the same pickup height as the hoist slings.
    for(const a of [-.52,.52]) at(a,0,.1,()=>{
      oval(1,2,21,11,'#23293563',null)
      ctx.scale(1.06,.92)
      materialLot(id)
    })
  })
}

// Use the same timestamp on both sides of the transfer. Reconstructing it from the
// fractional animation phase can duplicate or lose the pallet for a single frame.
const railPickupTime=i=>railRun+(i+.3)*railCycle

function railWagon(t,x,i,era) {
  const load=t.elapsed<railPickupTime(i)?t.product:null
  at(x,railY,0,()=>{
    wagonRunningGear((x-railStop)/.225)
    cached('rail-car-'+[era,i,load].join('-'),-125,-135,250,202,()=>wagonBody(era,i,load),2)
  })
}

function freightOffice() {
  const roof=['#9abcbe','#3e6974','#2f4d57']
  shade(0,0,4.4,2.54)
  block(0,0,.3,4.4,2.54,2.25,brick)
  face(0,2.54,2.55,1,()=>{
    wallTexture(211,108,false)
    for(const a of [10,47,132,169]) {
      rect(a,38,30,52,'#fff0c1',ink,1.7)
      rect(a+3,42,24,44,gradient(0,44,0,86,'#356278','#8bc1c6','#ffe9b6'),ink,1.6)
      line([a+15,42,a+15,86],ink,1.5)
      line([a+3,60,a+27,60],ink,1.5)
    }
    rect(82,36,43,72,'#285257','#fff3c9',3)
    rect(87,41,33,36,'#98d3cd',ink,1.7)
    line([103,42,103,76],ink,2)
    dot(115,84,2.6,'#ffda67')
    rect(6,11,198,23,'#184554','#ffe7a7',2,3)
    ctx.font='bold 17px Trebuchet MS,sans-serif'
    ctx.textAlign='center'
    ctx.fillStyle='#fff0c5'
    ctx.fillText(tr('Güterbahnhof'),105,29,190)
  })
  face(4.4,2.54,2.55,-1,()=>{
    wallTexture(122,108,true)
    for(let i=0;i<2;i++) {
      rect(10+i*55,30,45,78,'#344960','#f5bd82',2)
      for(let j=0;j<8;j++) line([11+i*55,32+j*9,53+i*55,32+j*9],'#899d9a',2)
    }
  })
  const edge=(x,y)=>iso(x,y,2.58),ridge=x=>iso(x,1.27,3.58)
  poly([...edge(4.4,0),...edge(4.4,2.54),...ridge(4.4)],'#a74e3f')
  poly([...edge(-.2,-.22),...edge(4.6,-.22),...ridge(4.6),...ridge(-.2)],roof[0])
  poly([...edge(-.2,2.76),...edge(4.6,2.76),...ridge(4.6),...ridge(-.2)],roof[1])
  for(let j=0;j<=12;j++) {
    const x=j*.4-.2
    line([...edge(x,-.22),...ridge(x),...edge(x,2.76)],roof[2],1.6)
  }
  pipe([...ridge(-.19),...ridge(4.61)],2.3)
  block(.43,1.42,3.15,.42,.4,.91,brick)
  block(.39,1.38,4.06,.5,.48,.14,darkSteel)
}

// The static legs and beams travel as a single unit while the trolley crosses them.
function railGantry(back,rig) {
  const y=back?-1.55:3.58
  const base=back?.14:.33
  block(-1.65,y-.15,base,3.3,.3,.2,darkSteel)
  face(-1.65,y+.155,base+.2,1,()=>{
    for(let i=0;i<10;i++) rect(4+i*15.65,2,10,5,'#243242','#9daca9',.85,2)
  })
  for(const a of [-1.38,1.38]) {
    const [u]=iso(a,y)
    const leg=[rig[0],gradient(u-10,0,u+5,0,...rig),rig[2]]
    block(a-.11,y-.1,base+.19,.22,.2,3.68-base,leg)
    face(a,y+.11,3.8,1,()=>{
      line([-2,6,-2,99],rig[2],1.3)
      for(let j=0;j<3;j++) line([-4,111+j*9,4,117+j*9],ink,4)
      for(const v of [2,96,137]) dot(0,v,1.7,'#fff6b8',ink,1)
    })
    block(a-.12,y-.12,base+.16,.24,.24,.46,darkSteel)
    for(const b of [-.16,.16]) face(a+b,y+.16,base+.07,1,()=>{
      dot(0,0,6,'#35424a')
      dot(0,0,3.5,'#b3c2c5',ink,1)
      dot(0,0,1.4,'#e3ac51',null)
    })
    pipe([...iso(a,y,2.77),...iso(a*.52,y,3.88)],2.3)
  }
  block(-1.65,y-.12,3.86,3.3,.24,.23,rig)
  if(back) return

  // Shaded I beams and a boarding ladder stand clear of the travelling winch.
  for(const a of [-1.36,1.36]) {
    block(a-.11,-1.69,3.62,.22,5.49,.28,rig)
    face(a+.12,3.8,3.91,-1,()=>{
      line([1,4,263,4],rig[0],1.6)
      for(let i=0;i<9;i++) {
        const u=4+i*31.8
        line([u,1,u,13],ink,1.5)
        dot(u,6,1.6,'#ffee9d',ink,.8)
      }
    })
  }
  at(-1.38,y+.18,3.88,()=>{
    for(const u of [-7,6]) line([u,0,u,154],ink,2.5)
    for(let v=4;v<155;v+=10) line([-7,v,6,v],'#889ea2',2)
  })
}

// Both bogies ride on the outside of the siding. The hoist crosses to the roller bed.
function railHoist(t,enqueue,depth,era) {
  const phase=t?Math.max(0,Math.min(t.cars,(t.elapsed-railRun)/railCycle)):0
  const i=t?Math.min(t.cars-1,Math.floor(phase)):0
  const p=phase-i
  const ease=(a,b)=>{
    const u=Math.max(0,Math.min(1,(p-a)/(b-a)))
    return u*u*(3-2*u)
  }
  const home=t?Math.max(0,Math.min(1,(t.elapsed-railRun-t.cars*railCycle)/6)):0
  const x=railStop-railPitch*(1+(i?i-1+ease(0,.22):0)*(1-home))
  const travel=2.35*(ease(.46,.64)-ease(.9,1))
  const z=2.05-1.25*(ease(.2,.3)-ease(.3,.46))-1.43*(ease(.64,railDrop)-ease(railDrop,.9))
  const carrying=t&&t.unloaded===i&&t.elapsed>=railPickupTime(i)
  const rig=era>=2?['#a4f3e8','#39a9b0','#256b77']:gold
  const height=t&&t.product>2?.91:.66

  // The spreader moves in front of the cars and behind the front gantry.
  enqueue(depth+11,()=>at(x,railY,0,()=>{
    if(carrying) railPallet(0,travel,z,t.product)
    for(const a of [-.74,.74]) {
      for(const b of [-.05,.05]) line([...iso(a,travel+b,3.98),...iso(a,travel+b,z+height)],ink,1.5)
      if(carrying) line([...iso(a,travel-.5,z+.1),...iso(a,travel,z+height),...iso(a,travel+.5,z+.1)],ink,2.1)
    }
    block(-.91,travel-.1,z+height,1.82,.2,.11,darkSteel)
    for(const a of [-.74,.74]) cranePulley(...iso(a,travel+.12,z+height+.09),5.5,z*5)
  }))

  // Keep the rear legs behind every wagon. The bridge and front legs pass in front.
  for(const back of [true,false]) enqueue(depth+(back?-21:12),()=>at(x,railY,0,()=>{
    const bounds=back?[-20,-290,175,319]:[-238,-269,390,408]
    cached('rail-gantry-'+[back,era>=2].join('-'),...bounds,()=>railGantry(back,rig))
    if(back) return

    block(-1.54,travel-.23,3.92,3.08,.46,.21,steel)
    face(-1.54,travel+.24,4.13,1,()=>{
      rect(1,1,146,8,gradient(0,0,0,10,'#afc3cf','#2d4356'),ink,1)
      for(let u=4;u<147;u+=10) dot(u,5,1.3,'#e7dcb6',ink,.8)
    })
    for(let i=0;i<5;i++) tile(.51+i*.18,travel-.22,4.14,.18,.44,i%2?ink:'#ffd135',null)
    at(-.98,travel,4,()=>{
      ctx.scale(.55,.55)
      craneCab(era)
    })
    for(let i=0;i<8;i++) {
      const flange=i===0||i===7
      face(-.28+i*.1,travel,4.32,-1,()=>dot(0,0,flange?13:10,flange?rig[1]:'#77848b',ink,1))
    }
    face(.46,travel,4.32,-1,()=>cranePulley(0,0,9,z*5))
    at(-.92,travel,4.81,()=>{
      const on=t&&Math.sin(t.elapsed*12)>0
      if(on) signalGlow(0,0,16,'#ff852a','ea')
      dot(0,0,4,on?'#fff9a6':'#ff6236')
    })
  }))
}

function railSignal(x,y,open) {
  at(x,y,0,()=>{
    oval(0,0,14,7,'#16263847',null)
    oval(0,-4,11,5,'#465567')
    pipe([0,-6,0,-94],4)
    for(const z of [-18,-42,-66]) rect(-5,z,10,9,'#a72222',ink,.8,1)
  })
  at(x,y,2.08,()=>{
    rect(-10,-20,20,43,'#243445','#f3e7be',1.8,6)
    dot(0,-10,6.6,open?'#703839':'#ff392c')
    dot(0,11,6.6,open?'#3eff84':'#325d55')
    for(const v of [-10,11]) {
      line([-7,v,-7,v-6,-4,v-8,5,v-8,8,v-5,8,v],'#0e1e2d',3)
      line([-4,v-8,4,v-8],'#97a5a9',1)
    }
    signalGlow(0,open?11:-10,16,open?'#3eff84':'#ff392c','b1')
    dot(-1,open?9:-12,2.1,'#fffada',null)
  })
}

function railPlatform() {
  block(0,1.1,0,25,2.96,.29,steel)
  tile(0,1.15,.3,24.9,2.83,'#d7c8a9','#9b8467')
  block(.14,1.68,.34,20.56,1.34,.22,darkSteel)
  for(let i=0;i<20;i++) {
    tile(i,1.18,.31,.89,.12,'#fff1c1',null)
    for(let j=0;j<4;j++) {
      const x=i+j/4+.21
      pipe([...iso(x,1.76,.54),...iso(x,2.96,.54)],3.8)
      face(x,3.01,.54,1,()=>dot(0,0,2.7,'#a9b5b4',ink,.7))
    }
    if(i%2===0) tile(i+.24,3.1,.31,.64,.12,'#ffb324',null)
  }
  for(const a of [-1.55,3.58]) {
    const z=a<0?.06:.3
    block(.08,a-.05,z,14.55,.1,.08,darkSteel)
    line([...iso(.08,a,z+.09),...iso(14.63,a,z+.09)],'#eee0ca',1.8)
  }
}

// Every moving part shares the factory projection, contact plane and painter's depth queue.
function drawTrack(x,y) {
  at(x,y,0,()=>cached('rail-track',-54,-37,278,178,trackSection,1.25))
}

function drawRail(s,enqueue,season) {
  const r=s.rail
  const y=railY,depth=y-34
  if(!r) {
    if(!document.getElementById('win-rail')||!inDistrictView(1,y,650)) return
    ctx.save()
    ctx.setLineDash([12,7])
    tile(-10,y-2,0,25,6,'#f8ea9b77','#fff5ba',3)
    ctx.restore()
    at(1,y,0,()=>{
      rect(-122,-22,244,44,'#fff4c2',ink,2,4)
      ctx.fillStyle=ink
      ctx.font='bold 22px Trebuchet MS,sans-serif'
      ctx.textAlign='center'
      ctx.fillText(tr('Güterbahnhof'),0,7,222)
    })
    return
  }
  const f=assemblyProgress(s,r)
  const end=-12+20*Math.min(1,f*1.75)
  const {x0,x1}=camera.tiles
  for(let a=4*Math.floor(x0/4);a<Math.min(end,x1);a+=4) if(inDistrictView(a+2,y,211)) {
    const track=()=>drawTrack(a,y)
    if(a+4<=end) track()
    else assemblePart({x:a,y:y-1.2,w:4,d:2.4,type:'road'},(end-a)/4,track)
  }
  const t=r.train,era=shopEra(s)
  if(t) {
    const x=railPosition(t)
    for(let i=0;i<t.cars;i++) {
      const px=x-(i+1)*railPitch
      if(inDistrictView(px,y,185)) enqueue(depth+px,()=>{
        railWagon(t,px,i,era)
        hitBox('rail',px,y,-.35,168,122,'Güterzug',i<t.unloaded?'Leerfahrt':railLoad+' × '+products[t.product].material)
      })
    }
    if(inDistrictView(x,y,220)) enqueue(depth+x,()=>{
      shunter(s,x,t)
      hitBox('rail',x,y,-.48,204,167,'Güterzug',railStage(s,t))
    })
  }
  if(!inDistrictView(1,y,680)) return

  // Keep the rear embankment behind both the crane and the longest train.
  const siding=hasWagonSiding(s,dispatchMotion(s))
  for(const [a,b,w] of [[-8,4,176],[-5,4.7,148],[-1,5,183],[.6,4.3,136],[5,4.1,151],[6.8,5,187],[10,4,126],[12,4,191]]) {
    if(a<=1&&siding) continue
    at(a,y-b,0,()=>oval(16,6,w*.34,w*.12,'#42362e38',null))
    enqueue(depth-24,()=>districtTree(a,y-b,w,season))
  }
  const platform=()=>at(-10,y,0,()=>cached('rail-platform',-190,-60,1240,780,railPlatform,1.2))
  if(f<.6) assemblePart({x:-10,y:y-2,w:25,d:6.5,type:'road'},f/.6,platform)
  else platform()
  for(const a of [-.55,.55]) block(7.7,y+a-.08,.15,.23,.16,.71,darkSteel)
  block(7.71,y-.89,.77,.23,1.78,.21,red)
  enqueue(depth-13,()=>railSignal(-11,y-1.5,!t||t.elapsed<railRun))

  // Finished loads run into the covered depot without disappearing at the crane.
  if(t) for(let i=0;i<t.unloaded;i++) {
    const age=t.elapsed-railRun-(i+railDrop)*railCycle
    const x=railStop-(i+1)*railPitch+2.25*Math.max(0,age-.45)
    if(x<11.63) enqueue(depth+x+2.35,()=>railPallet(x,y+2.35,.62,t.product))
  }
  if(f<1) {
    // Bridge assembly follows the track gang. Each leg retains its normal depth relative to the train.
    const bridge={x:-.7,y:y-1.7,w:3.4,d:5.5,height:4}
    railHoist(t,(z,paint)=>enqueue(z,()=>assemblePart(bridge,Math.max(0,2*f-1),paint)),depth,era)
  } else railHoist(t,enqueue,depth,era)
  const now=motionTime(s)
  if(f<1) enqueue(depth+end+.7,()=>craftsperson(now,end-.23,y+.93,.14,1,false))
  enqueue(depth+15,()=>{
    const office=()=>at(10.4,y+1.28,0,()=>cached('freight-office',-156,-171,390,373,freightOffice))
    if(f<1) {
      assemblePart({x:10.4,y:y+1.28,w:4.4,d:2.54,height:4.2},f,office)
      craftsperson(now,10.48,y+3.8,.32,1,true,2)
      craftsperson(now,1.6,y+3.96,.32,-1,true,1)
      workSign(2,y+2,4.35,f,tr('Güterbahnhof'))
    } else {
      office()
      const phase=now*1.5
      person(7,6.8+2.21*Math.sin(phase*.51),y+3.82,now,Math.cos(phase*.51)<0?-1:1,'walk',phase*4,0,.32)
    }
    hitBox('rail',12.5,y+2.5,-1,292,229,'Güterbahnhof',railStage(s,t))
    hitBox('rail',-2,y+2,-.25,369,141,'Gleisanschluss',railStage(s,t))
  })
}
