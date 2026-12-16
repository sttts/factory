'use strict'

// The two operations share a physical drive, but not a sound or an animation phase.
const finishingArt={
  press:['stamp','stamp'],metal:['fold','rivet'],wood:['saw','bundle'],textile:['inspect','sew'],
  paper:['pulp','print'],assembly:['turn','join'],electronics:['circuit','sensor'],furniture:['plane','assemble'],
  vehicle:['auto','engine'],aircraft:['wing','weld'],shipyard:['hull','weld']
}
const finishPalette={
  press:green,metal:enamelBlue,assembly:gold,electronics:enamelMint,wood:green,
  furniture:wood,textile:red,paper:enamelBlue,vehicle:gold,aircraft:enamelBlue,shipyard:red
}

function cellWork(s,o) {
  const family=o.type.slice(7)
  const line=o.lineId&&s.lines.find(l=>l.id===o.lineId)
  const main=o.assetId&&s.finishRun?.assetId===o.assetId
  const steps=line?[line]:main?activeStations(s):[]
  const work=steps.find(job=>job.state==='Läuft')||steps.find(job=>job.phase)||steps[0]
  const setup=main?s.setup:line?.setup
  const service=line?.service||o.service
  const running=work?.state==='Läuft'&&!o.fitting&&!setup&&!o.stopped&&!(service>0)&&o.health>0
  const id=line?.product??(main&&!setup?s.product:o.tooling)??finishFamilies[family].products[0]
  const phase=work?.phase||0
  const second=line?!!line.formed:!!work&&steps[1]===work
  return {family,id,setup,service,running,phase,second,p:motionPhase(phase),era:machineEra(o)}
}

// Mount the same two illustrated tools as the founding stations on a compact common bed.
function tandemTooling(job,tools) {
  const {p,second,running,era}=job
  for(const [i,key] of tools.entries()) {
    const [paint,draw]=finishingTools[key]
    const engaged=second===!!i
    const x=.02+i
    block(x,.1,.66,.96,.78,.065,darkSteel)
    at(x,.23,.39,()=>{
      ctx.scale(.51,.51)
      draw(key,engaged?p:0,paint,running&&engaged,engaged?p:0,era)
    })
    face(x+.06,.89,.73,1,()=>{
      rect(0,0,38,7,steel[2],ink,1.15,2)
      for(let j=0;j<3;j++) rect(4+j*5,2,2,3,steel[0],null)
      dot(32,3.5,2.4,running&&engaged?'#80ffb3':paint[1],ink,.85)
    })
  }
}

// A brass job plate stays with the original casting even when a new set of tools is fitted.
function toolPlate(o,job,t,z) {
  const side=o.w+o.d>3?1.86:.92
  face(.06,side,z,1,()=>{
    const old=job.era<2
    rect(2,0,31,11,old?'#e7b558':'#13434d',ink,1,2)
    for(const x of [4,31]) dot(x,5.5,.87,steel[0],ink,.6)
    ctx.textAlign='center'
    ctx.font='bold 8px monospace'
    ctx.fillStyle=old?ink:'#d9ffef'
    ctx.fillText(String(year({month:o.age??0})),17.5,8,21)
    const broken=o.health<=0||o.stopped
    const light=broken?red[1]:job.running?'#79f584':gold[1]
    dot(42,5,4.1,light,ink,1.3)
    dot(41,4,1,'#fffada',null)
    if(job.setup||job.service>0) {
      local(56,5,()=>wrenchStroke(t))
      rect(64,0,18,8,ink,ink,1,1)
      const ratio=job.setup?1-job.setup.remaining/job.setup.duration:1-job.service/6
      rect(65,1,16*Math.max(0,ratio),6,gold[1],null)
    } else if(broken) {
      poly([56,-5,64,10,48,10],gold[0],ink,1.35)
      line([56,0,56,4],ink,1.8)
      dot(56,7,1,ink,null)
    }
  })
}

// Clamp both sides of the actual order. A drill follows the fence along the back of the bench.
function cabinetJig(job) {
  const {p,id,second}=job
  const slide=.13*Math.cos(p*Math.PI*2)
  for(const z of [.77,1.76]) pipe([...iso(.12,.15,z),...iso(1.86,.15,z)],2.3)
  for(const x of [.12,1.86]) turnedDrum(x,.15,.68,4,54,enamelMint)
  for(const y of [.32,.78]) pipe([...iso(.07,y,.77),...iso(1.89,y,.77)],2.85)
  const x=.54+.82*p
  turnedDrum(x,.2,1.58,6,16,enamelMint)
  turnedDrum(x,.2,1.41,2,9,steel)
  at(.98,.51,.8,()=>{
    ctx.scale(1.62,1.62)
    if(second||!job.running) sampleWoodwork(id,job.era>=2)
    else flatStock(wood,2,darkSteel[2],true)
  })
  for(const x of [.16+slide,1.65-slide]) {
    block(x,.18,.72,.13,.69,.36,wood)
    face(x,.88,1.07,1,()=>line([2,1,4,6,2,14],wood[2],1))
  }
  pipe([...iso(1.68-slide,.51,.89),...iso(1.94,.51,.89)],3.3)
  stationRotor(1.94,.5,.89,11,p*Math.PI*2,-1)
}

// The adjustable spindle and its spring return are carried on a curved cast-iron column.
function fittingJig(job) {
  const {p,id,era,running}=job
  const f=(1-Math.cos(p*2*Math.PI))/2
  face(.21,.32,2.1,1,()=>{
    const c=era>1?enamelIvory:enamelBlue
    coachwork('M0 68L0 15Q0 -2 17 0L45 0Q57 1 57 11L57 22L37 22Q18 22 17 44L18 68Z',
      gradient(0,0,0,69,...c),ink,2)
    coachwork('M5 64L5 16Q5 6 18 5L46 5',null,c[0],2)
    for(let i=0;i<5;i++) line([23+i*4,9,22+i*4,16],c[2],1.7)
  })
  stationRotor(.4,.42,1.84,16,p*2*Math.PI,1,gold[1])
  turnedDrum(1.09,.54,.67,22,6,darkSteel)
  at(1.1,.54,.82,()=>goods(id,0,0,0,p))
  turnedDrum(1.13,.53,1.61-.23*f,4,20,steel)
  turnedDrum(1.13,.53,1.77,10,20,gold)
  turnedDrum(1.13,.53,2.16,6,6,steel)
  if(running&&job.second&&f>.8) stationSpark(1.13,.53,1.38,p)
  for(const x of [.26,.42,.58]) turnedDrum(x,.77,.68,3,7,steel)
}

// The geared flywheel powers paired dies above the same indexing table.
function twinDie(job) {
  const {p,era,running,id}=job
  const color=era>1?enamelBlue:green
  stationRotor(.69,.41,1.86,32,p*2*Math.PI,1,red[1])
  for(const x of [.24,1.71]) {
    turnedDrum(x,.94,.65,9,72,color)
    turnedDrum(x,.94,2.08,11,7,steel)
  }
  for(const [x,v] of [[.64,p],[1.35,p+.5]]) {
    const z=1.42+.2*Math.cos(v*2*Math.PI)
    turnedDrum(x,1.1,.66,14,9,steel)
    turnedDrum(x,1.1,z,12,8,darkSteel)
    turnedDrum(x,1.1,z+.14,6,29,steel)
    if(running) blankPair(id,x,1.1,.93,10)
  }
  face(.07,1.28,2.34,1,()=>{
    rect(0,0,88,22,gradient(0,0,0,22,...color),ink,2,6)
    line([7,4,78,4],color[0],1.4)
    for(const x of [9,79]) dot(x,14,3,steel[0],ink,1)
    stationDial(44,11,9,Math.sin(p*6.28))
  })
  for(const x of [.16,1.82]) turnedDrum(x,1.67,0,6,26,darkSteel)
  for(const y of [1.32,1.83]) block(.08,y,.41,1.8,.07,.19,darkSteel)
  for(let i=0;i<8;i++) {
    const x=.21+i*.23
    pipe([...iso(x,1.37,.68),...iso(x,1.84,.68)],3.9)
  }
  if(running) blankPair(id,.47+job.phase,1.63,.88,11)
}

// Reuse the high-resolution product illustration rather than scaling a cached catalogue thumbnail.
function assembledProduct(id,t) {
  const edition=productEdition(id),name=productArt(id,edition)
  if(name&&assets[name].naturalWidth) return paintedSample(id,name,edition)
  if(id===13||id===36||id===60) return samplePlane(id,t)
  return industryProduct(id,t)
}

// A hall for large modules has a recessed transport bed instead of a table-top machine.
function assemblyBed(w,colors,era) {
  for(const y of [.26,1.69]) {
    for(let i=0;i<w;i++) {
      turnedDrum(i+.46,y,0,8,11,darkSteel)
      turnedDrum(i+.46,y,.21,6,9,steel)
    }
    block(.04,y-.13,.31,w-.08,.26,.18,colors)
    face(.07,y+.14,.51,1,()=>{
      rect(0,0,w*unit-7,10,gradient(0,0,0,10,...colors),ink,1.5,2)
      for(let i=6;i<w*unit-9;i+=12) dot(i,5,1.6,steel[0],ink,.8)
    })
  }
  for(let j=0;j<w*3;j++) {
    const x=.16+j/3
    pipe([...iso(x,.26,.52),...iso(x,1.69,.52)],4.4)
    face(x,1.69,.51,1,()=>dot(0,0,3.8,steel[1],ink,1))
  }
  for(const x of [.13,w-.13]) {
    turnedDrum(x,.17,.37,8,93,colors,6)
    turnedDrum(x,.17,2.21,9,7,darkSteel)
  }
  face(.02,.24,2.49,1,()=>{
    const span=w*unit-2
    rect(0,0,span,13,gradient(0,0,0,13,...colors),ink,1.7,2)
    for(let u=10;u<span-8;u+=10) {
      line([u,2,u-5,10],colors[2],1.65)
      line([u,2,u+5,10],colors[2],1.65)
    }
    for(const x of [6,span-6]) dot(x,6,2,steel[0],ink,1)
    if(era>=2) for(const x of [15,span-34]) rect(x,4,19,4,'#ffffe4',ink,.8,1)
  })
  face(w-.44,1.86,1.18,1,()=>{
    rect(0,0,20,39,gradient(0,0,21,0,...colors),ink,1.5,3)
    if(era<2) stationDial(10,11,7,-.5)
    else {
      rect(3,3,14,13,ink,ink,1,2)
      line([5,12,8,8,11,10,14,6],'#91ffaa',1.4)
    }
    for(const x of [6,14]) dot(x,22,2.4,x===6?red[1]:green[0],ink,1)
    for(let i=0;i<3;i++) line([5,29+i*3,15,29+i*3],colors[2],1.1)
  })
}

function assemblyHall(job,w) {
  const {family,id,running,second,p,era}=job
  const colors=finishPalette[family]
  cached('assembly-bed-'+family+'-'+era,-90,-136,dx*(w+2)+15,dy*(w+2)+151,()=>assemblyBed(w,colors,era),2)
  const u=w*.5+(running?(job.phase-.5)*.24:0)
  const moving=running&&second
  const t=moving?p*2*Math.PI:0

  // Keep the wheels, keel and wing jig on the rails throughout the two passes.
  at(u,1,.65,()=>{
    oval(0,0,(w-.32)*dx*.59,19,'#11203553',null)
    if(family==='vehicle') {
      ctx.scale(2.55,2.55)
      if(running&&!second) bareChassis()
      else assembledProduct(id,t)
    } else if(family==='aircraft') {
      ctx.scale(3.55,3.55)
      if(running&&!second) wingPair(false)
      else assembledProduct(id,t)
    } else {
      ctx.scale(2.72,2.72)
      if(running&&!second) bareHull(brick)
      else assembledProduct(id,t)
    }
  })
  const x=.49+(w-.98)*(.5-.5*Math.cos(p*2*Math.PI))
  turnedDrum(x,.2,2.12,8,19,darkSteel)
  pipe([...iso(x,.18,2.27),...iso(x,.86,2.27)],3.3)
  const z=1.71+.1*Math.cos(p*4*Math.PI)
  for(const y of [.81,.91]) line([...iso(x,y,2.24),...iso(x,y,z)],ink,1.5)
  turnedDrum(x,.86,z-.08,4,8,gold)
  if(family==='vehicle'&&era>=2) at(.47,1.45,.62,()=>{
    ctx.scale(1.38,1.38)
    assemblyArm(p*2*Math.PI,gold,moving)
  })
  if(running&&Math.abs(x-u)<.42) stationSpark(x,.89,z-.15,p)
}

// The deed and the first station identify the original tooling, including while another cell runs.
function homeTooling(s) {
  return !s.finishRun&&!s.setup?s.product:s.presses[0].tooling??s.foundingProduct??0
}

// Retain the drive and show the actual tool fixed to it, including in the build palette.
function drawFinishCell(s,o) {
  const job=cellWork(s,o)
  const {family,p,era,running,phase,id}=job
  const c=finishPalette[family]
  const w=o.rot?o.d:o.w
  const t=motionTime(s)
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    if(w>2) assemblyHall(job,w)
    else {
      cached('cabinet-'+c[1]+era,-46,-42,136,124,()=>stationCabinet(c,era))
      const tool=()=>{
        const paired=cellTooling(id)
        if(paired) return tandemTooling(job,paired.tools)
        switch(family) {
          case 'press':return twinDie(job)
          case 'furniture':return cabinetJig(job)
          case 'assembly':return fittingJig(job)
          case 'wood':return boardEdger('trim',p,c,running,phase)
          case 'metal':return straighteningBench('straighten',p,c,running,phase)
          case 'electronics':return testingStation('circuit',p,c,running)
          case 'paper':return rollerStation('pulp',p,c,running)
          case 'textile':return weavingStation('sew',p,c)
        }
      }
      if(!running&&!phase) cached('fixture-'+family+'-'+id+'-'+era+'-'+(family==='assembly'?productEdition(id):0),-92,-135,190,240,tool,2)
      else tool()
    }
    toolPlate(o,job,t,w>2?.52:.55)
    fitAttachments(mountingKit(o),p*Math.PI*2,running)
  })
  if(w<=2) machinePatina({...o,type:finishingArt[family][0]},t)
}
