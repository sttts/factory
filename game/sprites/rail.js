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

function wagonFrame(x,width,angle) {
  shade(x-width/2,-.77,width,1.54)
  block(x-width/2-.16,-.16,.5,width+.32,.32,.11,darkSteel)
  block(x-width/2,-.7,.56,width,1.4,.15,darkSteel)
  for(const offset of [-1.22,1.22]) {
    block(x+offset-.4,-.54,.37,.8,1.08,.22,darkSteel)
    for(const d of [-.24,.24]) {
      wheel(x+offset+d,.54,.41,10.8,angle)
      face(x+offset+d,.58,.41,1,()=>{
        dot(0,0,6.5,'#66717a')
        ctx.rotate(angle)
        line([-5,0,5,0],'#f4b65d',2)
        dot(0,0,2,'#d7dcde',null)
      })
    }
    block(x+offset-.4,.6,.48,.8,.09,.11,darkSteel)
  }
  for(const j of [0,1]) {
    const h=j?width/2:-width/2-.12
    for(const y of [-.61,.44]) block(x+h,y,.49,.12,.17,.22,darkSteel)
  }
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
  block(x-1.1,y-.54,z,2.2,1.08,.1,wood)
  if(id<3) {
    const paint=id===2?red:steel
    for(let i=0;i<3;i++) block(x-1.06,y-.5,z+.1+i*.18,2.12,1,.18,paint,ink,1.1)
    for(const a of [-.75,.65]) {
      tile(x+a,y-.51,z+.66,.095,1.02,'#3f5961',null)
      block(x+a,y+.5,z+.09,.095,.012,.56,darkSteel,ink,.8)
    }
  } else {
    for(const a of [-.97,.04]) crate(x+a,y-.46,z+.1,.9)
  }
}

function railWagon(t,x,i) {
  const body=i%2?['#e28952','#a84d2d','#743523']:['#a6cfad','#428878','#285855']
  at(x,railY,0,()=>{
    wagonFrame(0,3.7,(x-railStop)/.225)
    block(-1.86,-.81,.69,3.72,1.62,.105,wood)
    block(-1.85,-.8,.79,3.7,.1,.42,body)
    block(-1.84,-.74,.79,.09,1.46,.44,body)
    if(i>=t.unloaded&&!(i===t.unloaded&&t.elapsed>=railRun+(i+.3)*railCycle)) railPallet(0,0,.8,t.product)
    block(-1.85,.69,.79,3.7,.105,.39,body)
    block(1.76,-.8,.79,.09,1.58,.44,body)
    face(-1.85,.805,1.18,1,()=>{
      for(let j=0;j<=8;j++) {
        rect(.4+21.5*j,-1,4,21,'#485862',ink,1)
        for(const y of [2,17]) dot(2.4+21.5*j,y,1,'#e1d7b8',null)
      }
      rect(29,3,30,13,'#fff1c8',ink,1)
      ctx.fillStyle=ink
      ctx.font='bold 9px monospace'
      ctx.textAlign='center'
      ctx.fillText('G–0'+(i+1),44,13)
    })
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

// Both bogies ride on the outside of the siding. The hoist crosses to the roller bed.
function railHoist(t,enqueue,depth) {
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
  const carrying=t&&p>=.3&&p<railDrop
  const rig=['#fff088','#ffb326','#b87526']
  const height=t&&t.product>2?.91:.66

  // Keep the rear legs behind every wagon. The bridge and front legs pass in front.
  for(const back of [true,false]) enqueue(depth+(back?-21:12),()=>at(x,railY,0,()=>{
    const y=back?-1.55:3.58
    block(-1.65,y-.15,.14,3.3,.3,.2,darkSteel)
    for(const a of [-1.38,1.38]) {
      block(a-.11,y-.1,.32,.22,.2,3.55,rig)
      block(a-.12,y-.12,.33,.24,.24,.46,darkSteel)
      for(let j=0;j<3;j++) block(a-.12,y-.13,.94+j*.22,.24,.25,.095,rig,ink,.9)
      line([...iso(a,y,2.77),...iso(a*.52,y,3.88)],ink,6)
      line([...iso(a,y,2.77),...iso(a*.52,y,3.88)],'#ffbb27',3.3)
    }
    block(-1.65,y-.12,3.86,3.3,.24,.23,rig)
    if(back) return
    if(carrying) railPallet(0,travel,z,t.product)
    for(const a of [-1.36,1.36]) block(a-.11,-1.69,3.62,.22,5.49,.28,rig)
    for(const a of [-.74,.74]) {
      line([...iso(a,travel,3.62),...iso(a,travel,z+height)],ink,2.1)
      if(carrying) line([...iso(a,travel-.5,z+.1),...iso(a,travel,z+height),...iso(a,travel+.5,z+.1)],ink,2.1)
    }
    block(-.91,travel-.1,z+height,1.82,.2,.11,darkSteel)
    block(-1.54,travel-.23,3.92,3.08,.46,.21,steel)
    block(-.52,travel-.36,4.12,1.04,.72,.28,rig)
    for(let n=0;n<6;n++) line([...iso(-.47+n*.16,travel+.37,4.13),...iso(-.34+n*.16,travel+.37,4.38)],ink,3.8)
    at(.36,travel,4.52,()=>dot(0,0,5,t&&Math.sin(t.elapsed*12)>0?'#fff9a6':'#ff6236'))
  }))
}

function railSignal(x,y,open) {
  block(x-.13,y-.13,.03,.26,.26,.25,steel)
  block(x-.06,y-.06,.28,.12,.12,1.91,darkSteel)
  at(x,y,2.08,()=>{
    rect(-10,-20,20,43,'#243445','#f3e7be',1.8,6)
    dot(0,-10,6.6,open?'#703839':'#ff392c')
    dot(0,11,6.6,open?'#3eff84':'#325d55')
    dot(-1,open?9:-12,2.1,'#fffada',null)
  })
}

function railPlatform() {
  block(0,1.1,0,25,2.96,.29,steel)
  tile(0,1.15,.3,24.9,2.83,'#d7c8a9','#9b8467')
  block(.14,1.68,.34,20.56,1.34,.22,darkSteel)
  for(let i=0;i<20;i++) {
    tile(i,1.18,.31,.89,.12,'#fff1c1',null)
    for(let j=0;j<4;j++) block(i+j/4+.14,1.72,.56,.14,1.26,.06,steel,ink,.9)
  }
  for(const a of [-1.55,3.58]) block(.08,a-.05,.06,14.55,.1,.08,darkSteel)
}

// Every moving part shares the factory projection, contact plane and painter's depth queue.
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
    const track=()=>at(a,y,0,()=>cached('rail-track',-54,-37,278,178,trackSection,1.25))
    if(a+4<=end) track()
    else assemblePart({x:a,y:y-1.2,w:4,d:2.4,type:'road'},(end-a)/4,track)
  }
  const t=r.train
  if(t) {
    const x=railPosition(t)
    for(let i=0;i<t.cars;i++) {
      const px=x-(i+1)*railPitch
      if(inDistrictView(px,y,185)) enqueue(depth+px,()=>{
        railWagon(t,px,i)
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
  for(const [a,b,w] of [[-8,4,176],[-5,4.7,148],[-1,5,183],[.6,4.3,136],[5,4.1,151],[6.8,5,187],[10,4,126],[12,4,191]]) {
    at(a,y-b,0,()=>oval(16,6,w*.34,w*.12,'#42362e38',null))
    enqueue(depth-18,()=>districtTree(a,y-b,w,season))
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
    railHoist(t,(z,paint)=>enqueue(z,()=>assemblePart(bridge,Math.max(0,2*f-1),paint)),depth)
  } else railHoist(t,enqueue,depth)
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
