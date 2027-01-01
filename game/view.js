'use strict'

const world = document.querySelector('#world')
const camera = {u:0,v:204,zoom:1,scale:1,width:0,height:0}
const pointer = {x:-1,y:-1,over:null}
const hits=[]
const actorFrames=new Set()
let building = false
let state = startShift()

// Every bitmap is an isolated prop. All other elements are drawn by their own sprite functions.
const assets={}
for (const name of ['linde','laster','limousine','busch','schuppen','pritsche','werkswagen','motorrad','sportflugzeug',
                    'kuestenfrachter','schlepper','rangierlok','holzstuhl','werkbank',
                    'kombi-1950','kombi-1980','kombi-2010','kleinlaster','werklaster','spedition','verkehrstechnik','frontlenker','jahrgaenge','strassenverkehr',
                    'transportwagen-vorne','transportwagen-hinten','werkflotte','fernverkehr','staplerteile','staplermodelle','bordwaende',
                    'pritsche-pickup',...Object.keys(truckSeries).map(year=>'pritsche-'+year),
                    'radfahrer','radfahrer-ruecken','eroller','abbiegen','rettungsdienst',
                    ...tributes.map(g=>g.art)]) {
  const img = new Image()
  img.src = 'game/sprites/'+name+'.png'
  assets[name] = img
  img.onload=()=>{sceneDirty=true}
}
function sprite(name,x,y,width,base=1) {
  const img=assets[name]
  if (!img.naturalWidth) return
  const height=width*img.naturalHeight/img.naturalWidth
  at(x,y,0,()=>{
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(img,-width/2,-base*height,width,height)
  })
}

function plotClear(s,x,y) {
  if(s.eastGate&&eastLane(x,y)) return false
  if(s.felled?.includes(cell(Math.floor(x),Math.floor(y)))) return false
  if(estateBounds(x,y)) return false
  if(x<5&&y>=22.5||x<=-6&&y>18||x>31&&y>3&&y<15) return false
  if(x>=-22&&x<=-11&&y>-8&&y<=15||x>=20.5&&x<31&&y>-5&&y<=15) return false
  if(x<-4.4&&y>=18&&y<=23||x>6&&x<16&&y>18&&y<41) return false
  const a=Math.floor(x),b=Math.floor(y)
  return !s.parcels.includes(plotAt(a,b))||standingTree(s,a,b)
}

function districtTree(x,y,w,season) {
  if(!assets.linde.naturalWidth) return
  at(x,y,0,()=>{
    if(obscuresFocus(x,y,w*.47,w*.98)) ctx.globalAlpha*=.25
    ctx.scale(w/256,w/256)
    cached('linde'+season,-128,-256,256,270,()=>seasonalTree(season),2)
  })
}

// Ground shadows stay underneath the traffic. Each crown is drawn at the depth of its trunk.
function surroundings(s,enqueue) {
  for(const [x,y,w] of trees) {
    if(!inDistrictView(x,y,w*.4)||!plotClear(s,x,y)) continue
    at(x,y,0,()=>{
      oval(18,9,w*.31,w*.14,'#41372537',null)
      oval(1,2,w*.15,w*.055,'#42362e52',null)
    })
  }

  // The field fence hides passing wildlife, but the factory wall still covers its lower rails.
  for(let x=3;x<10;x++) {
    if(!inDistrictView(x+.5,-3,32,55,22)||!plotClear(s,x,-3)) continue
    enqueue(depthAt(x+.5,-3),()=>{
      block(x,-3,0,.12,.12,.7,wood)
      for(const z of [.2,.52]) block(x,-3,z,1,.04,.055,wood)
    })
  }

  for(const [x,y,size] of [[-5.3,6.6,94],[-5.58,8,66],[-4.8,9.43,108],[14,1,71],[14,2,88],[13,-1,88],[3,-4,111]]) {
    if(inDistrictView(x,y,size)&&plotClear(s,x,y)) sprite('busch',x,y,size,.91)
  }
}

// The canvas budget affects paint only. Hit testing and the camera stay in CSS pixels.
const displayModes=[
  {fps:60,ratio:2,pixels:3200000},
  {fps:30,ratio:1.75,pixels:1650000},
  {fps:20,ratio:1.25,pixels:610000}
]

// Even a four-core desktop can have a fast GPU. Start at 60 and measure actual frame times.
const bestMode=touchGraphics?1:0
let mode=bestMode,sceneDirty=true,resizePending=false,reduceEffects=false
const retryRateAt=displayModes.map(()=>0)
let nextPaint=0,lastPaint=0,paintTime=0,samples=0,sampleStart=0
let mapLevel=0,nextSharpTrial=0,shortestFrame=0,steadyMs=0
function sizeCanvas() {
  const {width,height}=camera
  const limit=displayModes[touchGraphics?mode:bestMode]
  const full=Math.min(window.devicePixelRatio||1,limit.ratio,Math.sqrt(limit.pixels/(width*height)),4096/width,4096/height)

  // Two smaller desktop steps. Keep at least one source pixel per CSS pixel on high-density screens.
  const floor=full>1 ? Math.max(1,full*.64) : full*.8
  const ratio=full+(floor-full)*mapLevel/2
  const w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio))
  if(world.width!==w||world.height!==h) {
    world.width=w
    world.height=h
  }
  resizePending=false
  sceneDirty=true
}
function baseScale() {
  // Fit the rear extension at normal zoom while keeping the production floor legible on a phone.
  const {width,height}=camera
  const fit=Math.min(width/1580,height/813)*(state.extendedHall ? .8 : 1)
  return Math.max(fit,Math.min(width/730,height/610,.61))
}

// Focus a destination in the open part of the map beside the docked windows.
function focusMap(u,v,zoom,beside=true) {
  const offset=beside&&!floorPlan&&camera.width>760?Math.min(184,camera.width*.24)/(baseScale()*zoom):0
  Object.assign(camera,{u:u-offset,v,zoom})
}
function projectCamera() {
  const c=camera
  c.scale=baseScale()*c.zoom
  c.x=c.width/2-c.u*c.scale
  c.y=c.height/2-c.v*c.scale

  // The four viewport corners extend beyond the scroll limits of the centre, especially at minimum zoom.
  const [x,y]=unproject(c.u,c.v)
  const span=(c.width/dx+c.height/dy)/(4*c.scale)+3
  c.tiles={x0:Math.floor(x-span),x1:Math.ceil(x+span),y0:Math.floor(y-span),y1:Math.ceil(y+span)}
}
function fit() {
  const bounds=world.getBoundingClientRect()
  if(!bounds.width||!bounds.height) return
  camera.width=bounds.width
  camera.height=bounds.height
  projectCamera()
  sizeCanvas()
}

// Average both main-thread work and the time between completed paints.
function measurePaint(now,cost) {
  if(!sampleStart||now-lastPaint>500) {
    if(now-lastPaint>500) steadyMs=0
    sampleStart=now
    shortestFrame=Infinity
    samples=paintTime=0
  } else {
    shortestFrame=Math.min(shortestFrame,now-lastPaint)
    samples++
    paintTime+=cost
  }
  lastPaint=now
  const span=now-sampleStart
  if(span<480) return

  // A steady 50 Hz display has no missing frames. A missed 60 Hz refresh takes two intervals.
  const budget=mode===0?Math.max(1000/60,Math.min(20,shortestFrame)):1000/displayModes[mode].fps
  const costPerFrame=paintTime/samples
  const interval=span/samples

  // Keep the 60 FPS ceiling while the desktop can still present substantially more than 30 FPS.
  const slow=mode===0?interval>1000/32:interval>budget*1.3
  const missed=interval>budget*1.1

  // Remove optional effects before reducing the bitmap or the animation rate.
  if(!reduceEffects&&(slow||mode===0&&missed||costPerFrame>budget*.9)) {
    reduceEffects=true
    sampleStart=steadyMs=0
    return
  }
  if(mode===0&&mapLevel<2&&missed&&span>=820) {
    // Give a failed sharpness trial a longer cooldown before the next attempt.
    if(now<nextSharpTrial) nextSharpTrial=now+30000
    mapLevel++
    resizePending=true
    sampleStart=steadyMs=0
    return
  }

  // Keep the pressure sample short even during recovery. Several steady windows earn a trial.
  const delay=mode===0?1000:1800
  if(span<delay) return
  sampleStart=0
  steadyMs=missed?0:steadyMs+span
  if(!slow&&steadyMs<6500) return
  const target=mode>bestMode?1000/displayModes[mode-1].fps:0
  if(slow) {
    if(mode===displayModes.length-1) return
    mode++
  } else if(costPerFrame<target&&now>=retryRateAt[mode-1]) {
    // Compositing can miss frames even with little CPU work. Limit retries per rate, including on fast CPUs.
    mode--
    retryRateAt[mode]=now+30000
  } else if(mode===bestMode&&!missed&&mapLevel&&now>=nextSharpTrial) {
    // Test a sharper picture even when a steady 60 FPS costs more than 10 ms.
    mapLevel--
    nextSharpTrial=now+6500
  } else {
    if(!missed&&mode===bestMode&&!mapLevel&&costPerFrame<budget*.6) reduceEffects=false
    return
  }
  steadyMs=0
  resizePending=true
}
function reducedDetail() {
  return reduceEffects||camera.scale<.52
}
function fineDetail() {
  return camera.scale>=.62||ctx.canvas!==world
}
function screenToMap(u,v) {
  const {x,y,scale}=camera
  return [(u-x)/scale,(v-y)/scale]
}

// Clamp the centre in tile space so the corners of the isometric district stay reachable.
function clampCamera() {
  // Preserve the exact origin when a drag returns to its starting point.
  const center=unproject(camera.u,camera.v)
  if(center.every(a=>a>=-85&&a<=115)) return
  const [x,y]=center.map(a=>Math.max(-85,Math.min(115,a)))
  const [u,v]=iso(x,y)
  Object.assign(camera,{u,v})
}

// Follow live anchors through the depth queue. Only a sprite in front can hide the chosen object.
const focusIDs=new Set(),focusPoints=[]
function hoveredHit() {
  return !drag&&(keyboardStation||!pointer.touch&&pointer.x>=0)?pointer.over:null
}
function restingByCart(s,w) {
  if(w.post===2&&!w.agent&&w.pastime&&w.onDuty&&!s.cart.next&&!s.cart.stopped&&!evacuation(s))
    return [s.cart.x+.85,s.cart.y+1.6,.6]
}
function findFocus(s) {
  retrofitFrame++
  focusIDs.clear()
  focusPoints.length=shopMarkers.length=0
  const machine=briefingFocus?.site.machine
  if(machine) {
    if(s.presses.includes(machine)) focusIDs.add('press'+s.presses.indexOf(machine))
    else if(machine.fixture!=null) focusIDs.add('table'+(machine.fixture-1))
    else focusIDs.add('obj:'+s.objects.indexOf(machine))
  }
  if(flowFrame?.showCart) focusIDs.add('cart')

  // Use the ordinary map cutaway for a followed worker, including a driver still at the shared cart.
  const workerSerial=following?.workerSerial??(flowFrame?.personnel?flowFrame.target.serial:undefined)
  if(s===state&&workerSerial!=null&&!liveLanePreview(s)) {
    const index=s.workers.findIndex(w=>w.serial===workerSerial)
    if(index>=0) {
      focusIDs.add('worker:'+index)
      const w=s.workers[index]
      if(w.post===2&&!w.agent) focusIDs.add('cart')
    }
  }

  const hover=hoveredHit()
  if(hover) focusIDs.add(hover.id)
  for(const win of panels.children) {
    if(win.classList.contains('stowed')) continue
    const id=win.dataset.kind
    if(id==='worker') focusIDs.add('worker:'+personIndex)
    else if(id==='object') focusIDs.add('obj:'+s.objects.indexOf(win.objectTarget||selected))
    else if(id==='plant') focusIDs.add('site:'+siteIndex)
    else if(id==='cart'||id?.startsWith('press')||id?.startsWith('table')) focusIDs.add(id)
  }
}
function obscuresFocus(x,y,r,h) {
  if(!focusPoints.length) return false
  const [u,v]=iso(x,y)
  let above=false
  for(const p of focusPoints) if(Math.abs(p.u-u)<r&&p.v>=v-h&&p.v<=v+20) {
    p.hidden=true
    above=true
  }
  return above
}
function highlightFocus() {
  for(const {u,v,hidden,hit} of focusPoints) if(hidden) local(u,v,()=>{
    // A cutaway releases its click target to the vehicle underneath.
    if(hit) hits.push(...hits.splice(hits.indexOf(hit),1))
    const k=1/camera.scale
    ctx.scale(k,k)
    for(const dir of [-1,1]) {
      const chevron=[dir*15,-8,dir*8,0,dir*15,8]
      line(chevron,ink,5.4)
      line(chevron,'#ffec62',2.8)
    }
  })
}

function hitBox(id,x,y,z,w,h,summary,detail) {
  const [u,v]=iso(x,y,z)
  const hit={id,u:u-w/2,v:v-h,w,h,summary,detail}
  hits.push(hit)
  if(focusIDs.has(id)&&/^(worker:|obj:|press|table|cart|order)/.test(id)&&
     (id!=='order'||pointer.over?.summary===summary)) focusPoints.push({u,v:v-h*.42})
  return hit
}

function pressHit(s,p,i) {
  const capacity=bufferLimit(s,'cart')
  return hitBox('press'+i,p.x+1,p.y+1,-.82,134,204,p.name,
    p.state+' · Ausgabe '+p.buffer+'/'+capacity+(p.buffer===capacity&&s.cart.stopped?' · Durchgang blockiert':''))
}

// A relaxed crew talks for longer. On a busy floor the drink comes out only for a short sip.
function breakPose(s,w,task) {
  if(task!=='talk'&&task!=='smoke'||!atStation(w.agent)) return task
  const until=task==='smoke'?w.breakEnd:w.chatUntil>s.time?w.chatUntil:s.meeting?.until
  if(!(until>s.time)||evacuation(s)) return task
  const duty=Math.max(...s.presses.map(utilization),stageUsage(s,'pack'))
  const duration=Math.max(.6,1.8+(s.mood-duty)*.013)
  const time=motionSeconds(until-s.time)
  if((time+w.serial*1.35)%(4+duty*.02)>duration) return task
  return (w.serial+Math.floor(until))%2?'coffee':'lunch'
}

// Keep the gauge in the worker's depth layer, clear of hats, signs and the forklift roof.
const moodColors={bad:'#ff483a',mixed:'#ffbf31',good:'#7de769'}
const moodHeight={idle:84,drive:150,wait:93,picket:152,cot:75,tucked:125,doze:108}
function moodBar(x,y,pose,mood,tone,notice) {
  if(ctx.canvas!==world||camera.zoom<.65||camera.scale<.46||building) return
  const [u,v]=iso(x,y)
  const k=Math.min(1.25,Math.max(.74,camera.scale))/camera.scale
  const top=v-(moodHeight[pose]||moodHeight.idle)

  // A queue at the door can put the waiting sign right next to a colleague's face.
  let center=u
  if(pose==='wait') for(const h of hits) {
    if(Math.abs(h.v+12-top)>16||!h.id.startsWith('worker:')) continue
    const gap=u-h.u-h.w/2
    if(Math.abs(gap)<15+13*k) center=u+Math.sign(gap)*Math.min(12,15+13*k-Math.abs(gap))
  }
  local(center,top,()=>{
    ctx.scale(k,k)
    cached('mood-'+tone+'-'+mood,-15,-5,30,10,()=>{
      rect(-13,-3.5,26,7,ink,tone==='bad'?'#ff7562':'#fff3c9',1,3)
      rect(-11,-1.7,22,3.4,tone==='bad'?'#772c30':'#485a68',null,0,1.7)
      if(mood) rect(-11,-1.7,22*mood/100,3.4,moodColors[tone],null,0,1.7)
    },2.5)

    // A sealed letter stays with the worker through the last shift.
    if(notice) {
      ctx.translate(21,0)
      ctx.rotate(-.16)
      rect(-7,-5,14,10,'#fff2ce',ink,1.3,1.5)
      line([-6,4,-1,0,1,0,6,4],'#a26943',.8)
      poly([-6,-4,0,1,6,-4],'#ffd88e',ink,.9)
      dot(0,1,1.8,'#da3524','#892717',.7)
    }
  })
}

// The office, personnel file, shift changes and moving crew share one likeness, including protective clothes.
function workerAppearance(s,w,air=workerAir(s,w),mood=workerMood(s,w,air)) {
  return {mood,expression:moodExpression(mood),modern:shopEra(s),hot:air[1]>=sweatLevel}
}

function workerVariant(w) {return w.serial<9?0:1+w.serial%6}

function crewSprite(s,w,x,y,face,pose,{stride=0,reach=0,variant=workerVariant(w),cargo=null,back=false,reverse=false,air=workerAir(s,w),cache=false,rushed=false,feet,grip,showMood=true,cue}={}) {
  const {mood,expression,modern}=workerAppearance(s,w,air)
  const t=cue?.quiet?0:motionTime(s)
  if(cache&&!cue) cachedWorker(w,face,x,y,t,pose,stride,variant,modern,back,expression)
  else person(w.look,x,y,t,face,pose,stride,reach,pose==='drive'?.315:0,variant,modern,cargo,back,reverse,air,expression,rushed,cue,feet,grip)
  if(showMood&&(!flowFrame?.overview||flowFrame.problemStaff?.has(w.serial))) moodBar(x,y,pose,mood,moodTone(mood),w.notice)
}

// Store only the expression in the animation cache. The bar follows the current value on every frame.
function cachedWorker(w,face,x,y,t,pose,stride,variant,modern,back,upset) {
  // At large headcounts cache the character's gait rather than painting each limb thousands of times.
  const cycle=pose==='walk'?stride:t*3
  const step=reducedDetail()?3:1
  const idle=reduceEffects?0:Math.floor(t*3)%3*4
  const phase=pose==='idle'?idle:Math.floor(cycle*6/Math.PI/step)*step%12
  const mirror=pose==='idle'||pose==='walk'
  const facing=mirror?1:face
  const key=['actor',w.look,facing,pose,phase,variant,modern,back,upset].join('-')

  // Keep a bounded set across shifts, decades and changes of uniform.
  actorFrames.delete(key)
  actorFrames.add(key)
  if(actorFrames.size>(compactGraphics?224:384)) {
    const oldest=actorFrames.values().next().value
    actorFrames.delete(oldest)
    layers.delete(oldest)
  }
  const angle=phase*Math.PI/6
  at(x,y,0,()=>{
    if(mirror) ctx.scale(face,1)

    // The common walking and idle frames don't need the space for tools or raised arms.
    const draw=()=>person(w.look,0,0,angle/3,facing,pose,angle,.5+.46*Math.sin(angle),0,variant,modern,null,back,false,clearAir,upset)
    if(mirror) cached(key,-28,-86,56,96,draw,1)
    else cached(key,-38,-106,82,120,draw,1)
  })
}

// A short hand-held pennant rides the same depth layer as its worker. Nothing is scheduled on the shop floor.
function thousandPennant(s,w,face) {
  const e=s.achievements?.thousand
  if(!liveThousands.has(e)||evacuation(s)||w.serial!==e.serial&&![0,1,3,4,5,6].includes(w.post)) return
  const age=motionSeconds(s.time-e.time)
  if(age<0||age>=7) return
  const show=reduceEffects?1:Math.min(1,age*3,(7-age)*2)
  const wave=reduceEffects?0:Math.sin(age*5+w.serial)
  return {id:'thousand',show,tilt:wave*.16,snap:0,wind:wave,reverse:face<0}
}

function paintWorker(s,w,index,x,y,bed) {
  const a=w.agent
  const task=atStation(a)?a.activity:a.wait?'wait':'walk'
  const press=task==='press'?s.presses[mapOf(s).duties?.get(w.serial)?.owner?.post??w.post]:null
  const t=motionTime(s)
  let reach=.45+.4*Math.sin(t*4+w.serial)
  if(press) reach=press.state==='Läuft'?Math.cos(motionPhase(press.phase)*Math.PI)**4:press.service>0?reach:0
  if(task==='pack') reach=s.waiting?.5+.48*Math.sin(motionPhase(s.packing)*6.28):.12
  let pose=press?'work':task==='assist'?'pack':breakPose(s,w,task)
  if(press?.service||task==='work'&&a.task==='Wartet die Presse'||task==='preventive') pose='repair'
  if(w.job==='Forschung'&&pose==='work') pose='notes'
  if(task==='receive'&&!s.purchase) pose='idle'
  if(task==='collect'&&(s.packed>s.atLift||s.sideDispatch?.stage==='collect')) pose='notes'
  if(w.pastime&&atStation(a)&&!a.cargo&&!press?.service) pose=bed?'tucked':w.pastime

  // Alternate a glance at the watch with a look towards the incoming truck.
  const shortage=press&&['Material fehlt','Wartet auf Lager'].includes(press.state)&&!availableInputs(s,s.product)
  const checking=shortage&&!bed&&!a.cargo&&(t+w.serial*2)%7<3.2
  if(checking) pose='watch'

  // A handbill and a shared lunch use the existing break, never a second unscheduled stop.
  const meeting=task==='talk'&&s.meeting?.until>s.time&&(w.post===5||w.post===6)
  let unionProp
  if(s.strike&&a.task==='Streik'&&atStation(a)) {
    unionProp=picketCue(s,w)
    pose=unionProp?'picket':'talk'
  } else if(evacuation(s)&&atStation(a)) pose='alarm'
  else if(meeting&&activePact(s)?.meal) pose='lunch'
  else if(meeting&&(s.union?unionDemand(s):s.unionWarned&&s.mood<58)) {
    if(w.post===5) unionProp=unionLeaflet(s,a.face)
    pose=unionProp?'talk':'lunch'
  }
  if(task==='wait'&&s.workers.length>60&&w.serial%9) pose='idle'
  const offset=task==='talk'&&!s.strike ? .12*a.face : task==='press'?-.36:0
  if(task==='pack'&&!bed) y-=.44
  if(press&&!press.removed&&!w.pastime) at(x+offset,y,0,()=>{
    const u=-4-reach*16
    limb([-22,-21,u,-32],'#818e88',3)
    dot(u,-32,4,'#e44723')
  })
  const stride=a.distance*(5.2+w.serial%5*.19)
  const cargo=evacuation(s)?null:carriedLot(s,w)
  const back=task==='walk'&&a.dx+a.dy<0
  const air=workerAir(s,w)
  const pushing=cargo==='trolley'
  const handler=pushing&&personalCart(w)&&a.partTo==null
  const line=handler&&w.station===2&&(w.lineId===0?{id:0,product:dispatchLot(s)?.product??s.product}:s.lines.find(l=>l.id===w.lineId))
  const transit=line?driverLoad(s,w):0
  if(pushing) {
    const load=handler?(transit?{transit,product:line.product}:null):partTrip(s,w)
    partsCart(s,a,load,x,y,!!a.cartBack,w)
  } else {
    const cache=!bed&&!cargo&&w.post<0&&air[0]<coughLevel&&air[1]<sweatLevel&&!focusIDs.has('worker:'+index)&&
      (s.workers.length>60||reducedDetail())
    const face=bed?(bed.rot?-1:1):checking?-1:a.face
    const rushed=press?.state==='Läuft'&&(press.speed>1||utilization(press)>92)||
      task==='pack'&&s.waiting>=4&&canPack(s)&&s.packSpeed>0
    if(rushed&&task==='pack') reach=.5+.48*Math.sin(t*9+w.serial)

    // Play a reaction in the same depth layer as the worker's body and hands.
    const role=task==='talk'?'break':task==='smoke'?'smoke':pose
    const free=!back&&!cargo&&!bed&&atStation(a)&&air[0]<coughLevel&&air[1]<sweatLevel
    const flag=free&&!w.pastime&&task!=='talk'&&thousandPennant(s,w,face)
    const proud=(task==='pack'||task==='assist')&&!bed&&!cargo&&!w.pastime&&sceneGesture(s,'product',w)
    const cheer=free&&!w.pastime&&partyGesture(s,w)
    const cue=unionProp||proud||flag||cheer||free&&visualFrame&&(!visualFrame.active||visualFrame.active.actor===w)&&!rushed&&visualFor(s,w,role,x+offset,y)
    crewSprite(s,w,x+offset,y,face,pose,{stride,reach,cargo,back,air,cache,rushed,cue})
  }
  let detail=atStation(a)?activityName(w):a.wait?'Wartet auf freien Weg':'Unterwegs · '+a.task
  if(a.partLine!=null) {
    if(a.wait&&!atStation(a)) detail+=' · '+a.task
    detail+='\n'+tr('Teilewagen')+' · '+lineLabel(a.partLine)
  }
  if(line) {
    detail+='\n'+tr('Teilewagen')+' · '+lineLabel(line.id)
    if(transit) detail+=' · '+transit+' × '+tr(products[line.product].name)
  }
  const signs=airSymptoms(air)
  if(signs) detail+='\n'+signs+' · '+airReading(air)
  const lying=bed||pose==='cot'
  hitBox('worker:'+index,x+offset,y,lying?-.29:-.04,lying?67:pushing?78:34,lying?60:72,w.name,detail)
}

// Reuse the exact projected terrain while the camera rests. Never cache moving equipment or its outlines.
let lastTerrainView
function drawTerrain(s,onsite) {
  const {x,y,scale,width,height}=camera
  const key=[x,y,scale,width,height,world.width,world.height,hallBack(s),s.eastGate,reduceEffects].join('/')
  const steady=lastTerrainView===key
  if(!steady) layers.delete('terrain-view')
  lastTerrainView=key
  const view=steady&&layers.get('terrain-view')
  if(view) {
    ctx.save()
    ctx.resetTransform()
    ctx.drawImage(view,0,0)
    ctx.restore()
  } else {
    regionTerrain()
    if(onsite) factoryFloor(s)

    // Let a pan or zoom settle before allocating a screen-sized layer from the shared budget.
    if(steady) {
      const image=document.createElement('canvas')
      image.width=world.width
      image.height=world.height
      image.getContext('2d',{alpha:false}).drawImage(world,0,0)
      layers.set('terrain-view',image)
    }
  }
  if(onsite) machineOutlines(s)
}

// Keep the depth queue shared, but do not build a whole factory behind a distant camera.
function drawFactory(s) {
  findFocus(s)
  beginVisuals(s)
  if(floorPlan) return drawBlueprint(worksite())
  const items=[]
  const enqueue=(depth,draw)=>items.push({depth,draw})
  const sky=factoryWeather(s)
  const halfW=camera.width/(2*camera.scale),halfH=camera.height/(2*camera.scale)
  const near=(width,top,bottom)=>Math.abs(camera.u)<=halfW+width&&camera.v>=top-halfH&&camera.v<=bottom+halfH
  drawTerrain(s,near(groundWidth,groundTop,groundBottom))
  seasonalGround(s,sky)
  drawCountryside(s,enqueue,sky)
  drawRegion(s,enqueue,sky)
  drawRail(s,enqueue,sky.season)
  drawHarbor(s,enqueue,sky.season)
  drawDepartures(s,enqueue)
  surroundings(s,enqueue)
  drawEstate(s,enqueue,sky)
  const tasting=currentTasting(s)
  drawTown(s,enqueue,sky,tasting)
  drawKiosk(s,enqueue,sky)
  traffic(motionTime(s),year(s),enqueue,s,sky.night)
  drawStreetLamps(s,enqueue,sky.night)
  for(const [x,y,w] of trees) {
    if(inDistrictView(x,y,w*.55,w,w*.06)&&plotClear(s,x,y)) enqueue(depthAt(x,y),()=>districtTree(x,y,w,sky.season))
  }
  const onsite=near(1300,-850,1120)
  const fire=onsite&&s.incident?.kind==='Feuer'?pressFire(s):null
  if(onsite) drawYard(s,enqueue,sky,fire,tasting)
  if(s.visit) drawVisit(s,enqueue,sky)

  // Paint diagnostics on the floor before a single person, wall, machine or lorry is drawn.
  const heat=onsite&&!building&&!briefingFocus&&flowFrame?.overview&&drawProblemFloor(s)
  visitingHands.length=0
  items.sort((a,b)=>a.depth-b.depth)
  for(const item of items) item.draw()
  endVisuals()
  if(onsite) {
    installedPipes(s)
    incidents(s)
  }
  paintWeather(s,sky)
  if(!heat) drawHandContacts(s)
  if(fire&&sky.night&&fire.heat>0) warmLight(fire.x,fire.y,fire.z+.82,104,sky.night*fire.heat*.86)
  if(briefingFocus) return
  if(heat) drawProblemMarks(s,heat)
  else if(onsite&&!building&&!drawMachineFlow(s)&&visibleLayer()==='Keine'&&!floorPressure(s)) conversation(s)
  if(onsite&&selected?.type==='buffer'&&document.getElementById('win-object')) drawRackLink(s,selected,queueMap(s).links.get(selected)?.queue)
  if(building==='door') drawDoorSites(s)
  highlightFocus()
  paintMarkers()
}

// Include the western land in the same rear layer so its garden and wildlife stay behind the hall.
const westPlotEdge=Math.min(...plots.map(([x])=>x))
function depthAt(x,y) {
  const behind=(x<0||y<hallBack(state))&&x>=westPlotEdge&&y>=-11&&x<16&&y<15
  return behind?x+y-34:x+y
}

function benchDepth(o) {
  return depthAt(o.x+o.w/2,o.y+o.d/2)
}

// At either end of a long bench the feet can pass its centre before clearing its corner.
function walkingDepth(x,y,benches) {
  const depth=depthAt(x,y)
  for(const o of benches) {
    const u=x-o.x,v=y-o.y
    if(u<-.7||v<-.7||u>o.w+.7||v>o.d+.7) continue
    const middle=benchDepth(o)
    if(Math.abs(depth-middle)>Math.abs(o.w-o.d)/2) continue

    // Compare the feet with the nearest point of the footprint on both isometric axes.
    const side=u+v-Math.max(0,Math.min(o.w,u))-Math.max(0,Math.min(o.d,v))
    if(side<0&&depth>=middle) return middle-.02
    if(side>0&&depth<=middle) return middle+.02
  }
  return depth
}

// Only the packer at this bench can sleep under it. A runner or a passer-by keeps their own spot.
function sleepingBench(s,w,benches) {
  const a=w.agent
  if(w.pastime!=='cot'||!atStation(a)||a.cargo||evacuation(s)) return
  if(a.activity==='pack') return benches.find(o=>o.fixture===w.post-2&&!(o.buildUntil>s.time))
  if(w.lineId&&w.station===1&&a.activity==='work') return benches.find(o=>o.lineId===w.lineId&&!(o.buildUntil>s.time))
}

function drawYard(s,enqueue,sky,fire,tasting) {
  const t=motionTime(s)
  infrastructure(s)
  floorMarkings(s)
  hallAtmosphere(s,enqueue)
  if(rescueGear.includes(selected?.type)&&document.getElementById('win-object')&&!building) drawSafetyRange(s,selected.x,selected.y)
  const personnel=flowFrame?.personnel?flowFrame.target:null
  if(!liveLanePreview(s)&&(personnel||document.getElementById('win-worker')||document.getElementById('win-workerTalk'))) {
    for(const [x,y] of plannedWalk(s,personnel||s.workers[personIndex])) {
      at(x+.5,y+.5,.04,()=>dot(0,0,5,'#4de5c7','#0d6457',1.8))
    }
  }

  const {capital,gift,tier}=officeStatus(s)
  yardEdges(s,enqueue,fenceGrade(capital),s.incident?.kind==='Stromausfall'?0:sky.night)
  enqueue(hallBack(s)-1,()=>{
    ctx.save()
    if(building) ctx.globalAlpha=.42
    boundary(s)
    workshopDetails(s)
    ctx.restore()
  })
  for (const [i,press] of s.presses.entries()) {
    const p=constructionPose(s,press),id=homeTooling(s)
    if(!inDistrictView(p.x+1,p.y+1,185)) continue
    shade(p.x,p.y,2,2)
    enqueue(depthAt(p.x+1,p.y+1),()=>{
      if(p.removed) {
        tile(p.x,p.y,.015,2,2,'#aa94817a','#686663',2)
        at(p.x+1,p.y+1,.05,()=>{
          dot(0,0,17,'#fff5cd')
          line([-9,0,9,0],ink,3)
          line([0,-9,0,9],ink,3)
        })
        hitBox('press'+i,p.x+1,p.y+1,-.77,100,81,'Fundament · '+p.name,'Ersatz kaufen')
        return
      }
      if(p.buildUntil>s.time&&!p.buildFrom) {
        const f=assemblyProgress(s,p)
        assemblePart(p,f,()=>drawPress(p,t,false,id))
        hitBox('press'+i,p.x+1,p.y+1,-.82,134,204,p.name,workDetails(s,p))
        return
      }
      ctx.save()
      if(obscuresFocus(p.x+1,p.y+1,74,134)) ctx.globalAlpha*=.35
      drawPress(p,t,!p.access&&!s.objects.some(o=>o.type==='fan'&&fanDistance(o,p)<=fanReach),id)
      tooling(p,id,t)
      if(!s.finishRun&&s.setup) at(p.x+1,p.y+1,2.1,()=>wrenchStroke(t))
      ctx.restore()
      machineGauges(s,p,p.x+1,p.y+1,2.95,pressHit(s,p,i),fire&&i===0?-56:0)
    })
  }
  const benches=mainTables(s).concat(s.objects.filter(o=>o.type==='bench')).map(o=>constructionPose(s,o))
  const edges=benches.concat(s.objects.filter(o=>isFinisher(o.type)).map(o=>constructionPose(s,o)))
  visitingInspector(s,enqueue,benches)
  if(tasting) enqueue(walkingDepth(tasting.x,tasting.y,edges),()=>greetTown(tasting.t,1,tasting.successor,tasting))
  const cartsByWall=[]
  for(const [index,w] of s.workers.entries()) {
    const a=w.agent||w.leaving
    if(s.incident?.victim===w.serial) continue

    // Resting drivers step off the vehicle and can be inspected like everyone else.
    if(!a&&w.pastime&&w.onDuty&&!evacuation(s)) {
      const byCart=restingByCart(s,w)
      if(!byCart&&!(w.post===7&&!s.lift.progress)) continue
      const {x,y}=byCart?{x:byCart[0],y:byCart[1]}:liftPosition(s)
      const u=byCart?x:x+1.25
      enqueue(walkingDepth(u,y,edges),()=>{
        crewSprite(s,w,u,y,byCart?1:-1,w.pastime)
        hitBox('worker:'+index,u,y,-.25,56,74,w.name,activityName(w))
      })
    }
    if(!a) continue

    if(s.briefings?.current?.serial===w.serial&&!s.briefings.current.remote&&s.briefings.current.phase!=='walk') continue

    // Slip the head end beneath the long edge and leave the feet sticking out into the aisle.
    const bed=sleepingBench(s,w,benches)
    const x=bed?bed.x+(bed.rot?1.3:1):a.x+.5+a.dx*a.frac
    const y=bed?bed.y+(bed.rot?1:1.3):a.y+.5+a.dy*a.frac
    if(!inDistrictView(x,y,75,160,40)) continue
    if(a.cargo==='trolley'&&a.x>=2&&a.x<5) cartsByWall.push(a)
    const depth=bed?benchDepth(bed)-.01:walkingDepth(x,y,edges)
    if(w.leaving) {
      const pose=s.time<a.start?'wipe':a.wait?'wait':'walk'
      enqueue(depth,()=>crewSprite(s,w,x,y,a.face,pose,{stride:a.distance*5.4,back:a.dx+a.dy<0,cache:true}))
    } else enqueue(depth,()=>paintWorker(s,w,index,x,y,bed))
  }
  for(const r of s.cart.robots||[]) {
    const a=r.agent
    if(!a) continue
    const [x,y]=staffPoint(s,r)
    if(!inDistrictView(x,y,75,120,40)) continue
    if(a.x>=2&&a.x<5) cartsByWall.push(a)
    const w=workerBySerial(s,r.operatorId)
    if(!w) continue
    enqueue(walkingDepth(x,y,edges),()=>{
      const transit=driverLoad(s,r)
      const product=r.lineId?s.lines.find(l=>l.id===r.lineId)?.product:s.product
      partsCart(s,a,transit?{transit,product}:partTrip(s,r),x,y,!!a.cartBack)
      hitBox('worker:'+s.workers.indexOf(w),x,y,-.28,50,48,w.name,driverTask(s,r)).robot=r.serial
    })
  }
  const driver=employee(s,2)
  const parked=driver?!personalCart(driver):!!s.cart.load
  if(parked&&inDistrictView(s.cart.x+.5,s.cart.y+.5,112)) enqueue(depthAt(s.cart.x+.5,s.cart.y+.5),()=>{
    trolley(s)
    hitBox('cart',s.cart.x+.5,s.cart.y+.5,-.1,69,83,driver?.name||'Teilewagen',
      lineLabel(0)+' · '+(driver?driverTask(s,driver):tr('Fahrer fehlt'))+'\n'+s.cart.load+' / '+cartStage(s).sets+' '+tr('Paar'))
  })

  // Each wall segment occludes only people on its far side.
  for(let first=0;first<9;first++) {
    if(s.gaps?.includes(first)||!inDistrictView(5.1,first+.5,80,170,72)) continue
    const end=first+1,opening=s.doors.has(first)
    enqueue(depthAt(5.1,first+.5),()=>{
      const [u,v]=iso(5.14,end)
      const [pu,pv]=screenToMap(pointer.x,pointer.y)
      const length=dx
      const onWall=pu>=u&&pu<u+length&&Math.abs(pv-v+(pu-u)/Math.sqrt(3)+48)<52
      ctx.save()
      const behind=parked&&s.cart.x<5&&s.cart.x>3&&s.cart.y>=first-1&&s.cart.y<end

      // Keep each trolley visible on both the loaded and empty legs of its trip.
      const hauling=cartsByWall.some(a=>a.y>=first-3&&a.y<=end)
      if(obscuresFocus(5.1,first+.5,28,102)||onWall||building||toolView?.hover==='door'||toolView?.hover==='wall'||!opening&&(behind||hauling)) ctx.globalAlpha=hauling?.18:.35
      const era=shopEra(s)
      const paint=()=>cached('wall'+first+'-'+opening+'-'+era,u-18,v-128-dy,length+51,175+dy,()=>partition(first,end,opening,era))
      const door=opening&&s.doorWork?.find(o=>o.y===first)
      if(door) assemblePart({x:5,y:first,w:1,d:1,type:'door'},assemblyProgress(s,door),paint)
      else paint()
      ctx.restore()
    })
  }
  drawFittings(s,enqueue,tier)
  drawFeedStocks(s,enqueue)
  parkDirectorCar(s,capital,sky,enqueue)
  if(gift) {
    const place=tributeLocation(s)
    enqueue(place.x+place.y,()=>monument(s,gift,place.x,place.y,tier))
  }
  const lift=liftPosition(s)

  // Sort the roller bed by its full footprint, including the feed under the rack.
  if(inDistrictView(palletStand.x,palletStand.y-rollerRun/2,125)) {
    enqueue(rollerDepth(),()=>loadingCart(s,lift))
  }
  if(s.remodel||s.nextWork||s.fittingKeys) drawWorksite(s,enqueue)
  drawRetrofitMoments(s,enqueue)

  const pickup=sidePickup(s)
  if(pickup&&!pickup.roadRecovery) {
    const {x,y}=pickupPosition(s)
    enqueue(depthAt(x,y),()=>{
      shade(x-1.6,y-.78,3.8,1.66)
      const fraction=Math.min(1,Math.max(0,(pickup.elapsed-3)/3))
      const load={id:pickup.product,total:pickup.qty,n:Math.floor(pickup.qty*fraction),last:fraction===1}
      at(x,y,0,()=>{
        ctx.scale(-1,1)
        freightTruck(0,0,239,year(s),load)
      })
      hitBox('order',x,y,-1,185,136,'Linie '+pickup.line+' · '+pickup.customer,loadingProgress(load.id,load.n,load.total))
    })
  }
  const {x:truckX,y:truckY,departure}=shippingPosition(s)
  receiving(s,enqueue,depthAt)
  if(!roadVehicleAside(s,'shipment')&&inDistrictView(truckX,truckY,190)) enqueue(depthAt(truckX,truckY),()=>{
    shade(truckX-.94,truckY-1.6,1.7,3.65)
    const bounce=!rearDock(s,shippingDock(s))&&liftCargo(s)&&s.lift.progress>.92?Math.sin(t*23)*1.5:0
    const load=truckCargo(s,departure)
    const leaving=departure<2.5&&!load.items&&s.lastBill?.product===load.id
    local(0,bounce,()=>outgoingVehicle(s,truckX,truckY,load,leaving))
    const label=leaving&&productionRecipe(load.id).family==='vehicle'?products[load.id].name:'Lkw'
    const hit=hitBox('order',truckX,truckY,-1.3,210,177,label+' · '+((leaving?s.lastBill:dispatchLot(s))?.name||'Versand'),
      loadingProgress(load.id,load.n,load.total))
    hit.vehicle='truck'
    if(load.items&&load.total) hit.manifest=load
  })
  if(departure>=5&&!evacuation(s)&&inDistrictView(truckX+1.15,truckY+.52,125)) enqueue(truckX+truckY+1.6,()=>{
    visualHost(s,dispatchLot(s)||s,'dispatch',truckX+1.15,truckY+.52,-1,'receive',1)
  })

  // The tines travel above the rollers at pickup and above the open tailgate at the sill.
  let order=depthAt(lift.x,lift.y)
  if(lift.inserting) order=Math.max(order,rollerDepth()+.01)
  if(lift.z) order=Math.max(order,depthAt(truckX,rearStop+rearLength/2)+.01)
  if(inDistrictView(lift.x,lift.y,210)) enqueue(order,()=>{
    forklift(s,lift)
    const c=Math.cos(lift.angle),v=Math.sin(lift.angle)
    const width=dx*(2.56*Math.abs(c-v)+1.08*Math.abs(c+v))
    const status=s.lift.blocked?'Wartet auf freien Weg':liftCargo(s)+' Stück auf der Gabel'
    hitBox('order',lift.x-.54*c,lift.y-.54*v,-1,width,165,(employee(s,7)?.name||'Unbesetzt')+' · Stapler',status).drum='lift'
  })
  for(const [i,o] of s.objects.entries()) {
    const pose=constructionPose(s,o)
    if(o.raised||yardSurfaces.includes(o.type)) continue
    const x=pose.x+o.w/2,y=pose.y+o.d/2
    if(!inDistrictView(x,y,232)) continue

    // Draw the truck between the two uprights while it is under the beam.
    const split=o.type==='crane'&&!(o.buildUntil>s.time)&&!!craneDock(s,o)
    if(split) enqueue(depthAt(x-.86,y),()=>{
      shade(pose.x,pose.y,o.w,o.d)
      drawGantry(s,pose,'rear')
    })

    // At pickup the closed tailgate still hides the load. Once clear, it travels above the bed.
    const overBed=rollerCrane(o)&&(!s.lift.hoist||s.lift.progress>=rollerClear)
    const depth=overBed?depthAt(palletStand.x,rearStop+rearLength/2)+.02:depthAt(x+(split?.86:0),y)
    enqueue(depth,()=>{
      ctx.save()
      if(o.type!=='tree'&&obscuresFocus(x,y,dx*(o.w+o.d)/2,planHeight(o,s)*unit)) ctx.globalAlpha*=.3
      equipment(s,i,pose,split)
      ctx.restore()
    })
  }
  const {lowWalls,corners}=hallGeometry(s)
  for(const o of lowWalls) {
    const {x,y,w,d,hallFloor}=o,u=x+w/2,v=y+d/2
    if(!inDistrictView(u,v,145)) continue
    enqueue(depthAt(u,v),()=>{
      ctx.save()
      if(obscuresFocus(u,v,dx*(w+d)/2,hallEdgeHeight*unit)) ctx.globalAlpha*=.3
      // The ground pass already marks the site.
      if(hallFloor.buildUntil>s.time)
        assemblePart({...hallFloor,height:hallEdgeHeight},assemblyProgress(s,hallFloor),()=>drawHallEdge(o),false)
      else drawHallEdge(o)
      ctx.restore()
    })
  }
  for(const {joints,...corner} of corners) {
    const {x,y,w}=corner,u=x+w/2,v=y+w/2
    if(!inDistrictView(u,v,140)) continue
    const join=cornerJoint(joints,s.time)
    if(!join) continue
    enqueue(depthAt(u,v),()=>{
      ctx.save()
      if(obscuresFocus(u,v,w*dx,join.height*unit)) ctx.globalAlpha*=.3
      drawWallCorner({...corner,...join},s)
      ctx.restore()
    })
  }
  if(fire) {
    enqueue(fire.x+fire.y+.32,()=>{
      drawPressFire(fire)
      hitBox('paper',fire.x,fire.y,fire.z,78,115,'Feuer','Soforthilfe am oberen Bildschirmrand')
    })
    if(fire.localCrew) {
      const [x,y]=stationPoints(s)[0]
      enqueue(depthAt(x+.5,y+.5),()=>plantFirefighters(s,x+.5,y+.5,fire))
    } else if(!roadVehicleAside(s,'fire')) {
      const body=fireBody(fire.age)
      enqueue(body.x+body.y,()=>fireEngine(s,fire,body))
    }
  }
  if(s.rescue&&!roadVehicleAside(s,'rescue')) {
    const age=gateTime(s,'rescue',s.rescue.start),body=ambulanceBody(age)
    enqueue(body.x+body.y,()=>ambulance(s,age,body))
  }
  if(s.incident?.victim!==undefined) {
    const {x,y}=s.incident
    enqueue(depthAt(x,y),()=>firstResponse(s,s.incident))
  }
}

function drawDoorSites(s) {
  for(const y of doors) {
    if(s.doors.has(y)||s.gaps?.includes(y)) continue
    block(4.97,y,.02,.28,1,1.81,['#d0fffa','#36d6c9bf','#48fdd1bd'],'#075453',2.4)
    at(5.3,y+.5,.8,() => {
      dot(0,0,11,'#fffae7')
      line([-6,0,6,0],ink,2.4)
      line([0,-6,0,6],ink,2.4)
    })
    hitBox('door'+y,5.25,y+.5,-.06,46,87,'Durchgang bauen','25 M · hier klicken')
  }
}

// A fixed step clock makes transport and presses independent of the frame rate.
let speed=1, last=0, remaining=0
function render(s,now=performance.now()) {
  const c=camera
  frameMachine(s)
  if(briefingFocus) frameBriefing(now)
  projectCamera()
  const ratio=world.width/c.width
  setup(world.getContext('2d',{alpha:false}))
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,world.width,world.height)
  ctx.setTransform(c.scale*ratio,0,0,c.scale*ratio,c.x*ratio,c.y*ratio)
  hits.length=0
  drawFactory(s)
  if(lanePreview) drawLanePreview(s)
  if(briefingFocus) drawBriefingSite(now)
  drawPayments(s,now)
}

// Keep 60 motion updates per second at normal speed while advancing the saved calendar.
function advanceClock(elapsed) {
  const month=state.month
  if(speed) advanceReminders(state,elapsed)
  if(speed&&state.guidance?.quiet&&focused&&!document.hidden&&partyCard.hidden&&!panels.querySelector('.automatic-window')) {
    advanceWindowClock(state,elapsed)
  }
  remaining+=elapsed*speed
  while(remaining>=step) {
    const before=state.time
    tick(state,step/secondsPerDay,focused&&!document.hidden)

    // Sample only the actual shift, never a forecast, replay or comparison run.
    if(before!==state.time&&(before===0||state.lost||Math.floor(before*4)!==Math.floor(state.time*4))) observeFactoryLog(state)
    remaining-=step
  }
  if(focused&&!document.hidden) advanceFloorVisits(state)

  // Only the running clock can replace a monthly checkpoint. A paused redraw must preserve recovery data.
  if(state.month!==month&&!state.lost) saveLocal('autosave')
}

function activeGame() {
  return hasControl&&!games.open&&!registry.open&&!firstDesk.open&&!decisionDesk.open&&!releaseDialog.open&&!document.getElementById('privacyDialog')?.open
}

function clockRunning() {
  return activeGame()&&speed&&!floorPlan&&!briefingShelf.firstElementChild&&!guidancePaused(state)&&!specialReading()
}

// Hidden pages lose animation frames. Step in short batches and never replay hours of system sleep.
function advanceBackground() {
  const now=performance.now()
  let elapsed=Math.min(2,(now-last)/1000)
  last=now
  if(!clockRunning()) return
  while(elapsed>0&&!state.lost&&!pendingDecision(state)) {
    const slice=Math.min(.25,elapsed)
    advanceClock(slice)
    elapsed-=slice
  }
  checkpointMonth()
  sceneDirty=true
}

function frame(now) {
  if(!document.hidden) {
    const elapsed=Math.max(0,Math.min(.25,(now-last)/1000))
    last=now
    const start=performance.now()
    const {u,v}=camera

    // A visitor can wait without using up the player's deadline or changing the selected speed.
    const running=clockRunning()
    if(focused&&activeGame()) scrollMap(elapsed)
    if(running&&!pendingDecision(state)) advanceClock(elapsed)
    else stopScene()
    if(decisionDesk.open&&hasControl&&document.hasFocus()) animateAdmission(state,elapsed)

    // Map tools and analysis layers need their signal colours even when the clock stops.
    world.parentElement.classList.toggle('paused',!!gameId&&!running&&!toolView&&visibleLayer()==='Keine')

    // A paused or editable map needs one sharp redraw. Never leave a low-resolution still on screen.
    if(!running&&(mapLevel||mode!==bestMode||reduceEffects)) {
      mode=bestMode
      mapLevel=sampleStart=steadyMs=nextSharpTrial=0
      reduceEffects=false
      sceneDirty=resizePending=true
    }

    // Pausing stops the expensive world pass. Receipts still animate on their own canvas.
    const changed=sceneDirty||!running&&(u!==camera.u||v!==camera.v)
    if(changed||running&&now>=nextPaint-1) {
      if(resizePending) sizeCanvas()
      sceneDirty=false
      const interval=1000/displayModes[mode].fps
      nextPaint=(!changed&&now-nextPaint<interval?nextPaint:now)+interval
      render(state,now)
      if(running) soundFrame(state)
      updateUI()
      if(running) measurePaint(now,performance.now()-start)
    } else if(!running&&!paymentCanvas.hidden) drawPayments(state,now)
  }
  requestAnimationFrame(frame)
}
