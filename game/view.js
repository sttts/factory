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
                    'kuestenfrachter','schlepper','rangierlok','holzstuhl','werkbank',...tributes.map(g=>g.art)]) {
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

// Keep the trees in world coordinates. Buying a plot must not move any of the other trees.
function treeLocations() {
  const trees=[[-5,6,194],[-5,9,142],[2,-6.5,215],[8,-6,196],[13,-4,207],[13,-1,155],[0,19,154],[4,20,167],[20,5,199]]
  for(const [x,y] of [[6,20],[3,23],[2,26],[4,28],[6,30],[11,31],[15,32],[22,20],[24,18.75],[27,19],[32,14],[32,11],[30,6],[24,6],[22,7],[-19,12],[-19,10],[-18,6],[-15,5],[-11,13],[-10,19],[-6,21]]) {
    trees.push([x,y,125+Math.abs(11*x+17*y)%51])
  }
  const random=randomStream(172)
  for(let i=0;i<55;i++) {
    const x=random()*36-17,y=random()*35-17
    if ((x<-6.8||y<-5||x>20||y>19) && (x<15||x>20) && (y<14||y>19)) trees.push([x,y,130+random()*84])
  }
  return trees
}
const trees=treeLocations()

function plotClear(s,x,y) {
  if(estateBounds(x,y)) return false
  if(x<5&&y>=22.5||x<=-6&&y>18||x>31&&y>3&&y<15) return false
  if(x>=-17&&x<=-11&&y>=7&&y<=15) return false
  return !s.parcels.includes(plotAt(Math.floor(x),Math.floor(y)))
}

function districtTree(x,y,w,season) {
  if(!assets.linde.naturalWidth) return
  at(x,y,0,()=>{
    ctx.scale(w/256,w/256)
    cached('linde'+season,-128,-256,256,270,()=>seasonalTree(season),2)
  })
}

// Ground shadows stay underneath the traffic. Each crown is drawn at the depth of its trunk.
function surroundings(s) {
  for(const [x,y,w] of trees) {
    if(!inDistrictView(x,y,w*.4)||!plotClear(s,x,y)) continue
    at(x,y,0,()=>{
      oval(18,9,w*.31,w*.14,'#41372537',null)
      oval(1,2,w*.15,w*.055,'#42362e52',null)
    })
  }
  for(let i=0;i<7;i++) {
    if (!plotClear(s,3+i,-3)) continue
    block(3+i,-3,0,.12,.12,.7,wood)
    for(const z of [.2,.52]) block(3+i,-3,z,1,.04,.055,wood)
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
const bestMode=compactGraphics?1:0
let mode=bestMode,sceneDirty=true,resizePending=false
let nextPaint=0,lastPaint=0,paintTime=0,samples=0,sampleStart=0
function sizeCanvas() {
  const {width,height}=camera
  const limit=displayModes[mode]
  const ratio=Math.min(window.devicePixelRatio||1,limit.ratio,Math.sqrt(limit.pixels/(width*height)),4096/width,4096/height)
  const w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio))
  if(world.width!==w||world.height!==h) {
    world.width=w
    world.height=h
  }
  resizePending=false
  sceneDirty=true
}
function baseScale() {
  // A portrait phone opens on the production floor. Pinching out still reaches the whole district.
  const {width,height}=camera
  return Math.max(Math.min(width/1580,height/813),Math.min(width/730,height/610,.61))
}
function projectCamera() {
  const c=camera
  c.scale=baseScale()*c.zoom
  c.x=c.width/2-c.u*c.scale
  c.y=c.height/2-c.v*c.scale
}
function fit() {
  const bounds=world.getBoundingClientRect()
  if(!bounds.width||!bounds.height) return
  camera.width=bounds.width
  camera.height=bounds.height
  projectCamera()
  sizeCanvas()
}

// Average several seconds of real presentation intervals as well as work on the main thread.
function measurePaint(now,cost) {
  if(!sampleStart||now-lastPaint>500) {
    sampleStart=now
    samples=paintTime=0
  } else {
    samples++
    paintTime+=cost
  }
  lastPaint=now
  const span=now-sampleStart
  if(span<1800) return
  const budget=1000/displayModes[mode].fps
  const costPerFrame=paintTime/samples
  const slow=span/samples>budget*1.3||costPerFrame>budget*.9

  // Step down quickly. Before increasing resolution, allow time and headroom for the extra work.
  if(!slow&&mode>bestMode&&span<6500) return
  sampleStart=0
  if(slow&&mode<displayModes.length-1) mode++
  else if(!slow&&mode>bestMode&&costPerFrame<.42*(1000/displayModes[mode-1].fps)) mode--
  else return
  resizePending=true
}
function screenToMap(u,v) {
  const {x,y,scale}=camera
  return [(u-x)/scale,(v-y)/scale]
}

// Clamp the centre in tile space so the corners of the isometric district stay reachable.
function clampCamera() {
  const [x,y]=unproject(camera.u,camera.v).map(a=>Math.max(-85,Math.min(115,a)))
  const [u,v]=iso(x,y)
  Object.assign(camera,{u,v})
}

function hitBox(id,x,y,z,w,h,summary,detail) {
  const [u,v]=iso(x,y,z)
  hits.push({id,u:u-w/2,v:v-h,w,h,summary,detail})
}

function pressHit(s,p,i) {
  const capacity=bufferLimit(s,'cart')
  hitBox('press'+i,p.x+1,p.y+1,-.82,134,204,p.name+' · Zustand '+Math.ceil(p.health)+' % · Auslastung '+utilization(p)+' %',
    p.state+' · Ausgabe '+p.buffer+'/'+capacity+(p.buffer===capacity&&s.cart.stopped?' · Durchgang blockiert':''))
}

function paintWorker(s,w,index,x,y) {
  const a=w.agent
  const task=atStation(a)?a.activity:a.wait?'wait':'walk'
  const press=task==='press'?s.presses[w.post]:null
  let reach=.45+.4*Math.sin(s.time*4+w.serial)
  if(press) reach=press.state==='Läuft'?Math.cos(press.phase*Math.PI)**4:press.service>0?reach:0
  if(task==='pack') reach=s.waiting?.5+.48*Math.sin(s.packing*6.28):.12
  let pose=press?'work':task==='assist'?'pack':task
  if(task==='work'&&a.task==='Wartet die Presse') pose='repair'
  if(w.job==='Forschung'&&pose==='work') pose='notes'
  if(task==='receive'&&!s.purchase) pose='idle'
  if(task==='collect'&&s.packed>s.atLift) pose='notes'
  if(w.pastime&&atStation(a)&&!a.cargo) pose=w.pastime
  if(evacuation(s)&&atStation(a)) pose=s.strike?'picket':'alarm'
  if(task==='wait'&&s.workers.length>60&&w.serial%9) pose='idle'
  const offset=task==='talk'?.12*a.face:task==='press'?-.36:0
  if(task==='pack') y-=.44
  if(press&&!press.removed&&!w.pastime) at(x+offset,y,0,()=>{
    const u=-4-reach*16
    limb([-22,-21,u,-32],'#818e88',3)
    dot(u,-32,4,'#e44723')
  })
  const variant=w.serial<9?0:1+w.serial%6
  const modern=year(s)>=1985
  const stride=a.distance*(5.2+w.serial%5*.19)
  const cargo=evacuation(s)?null:a.cargo
  const back=task==='walk'&&a.dx+a.dy<0
  if(s.workers.length<=60||cargo||w.post>=0) person(w.look,x+offset,y,s.time,a.face,pose,stride,reach,0,variant,modern,cargo,back)
  else {
    // At large headcounts cache the character's gait rather than painting each limb thousands of times.
    const phase=pose==='idle'?Math.floor(s.time*3)%3*4:Math.floor((pose==='walk'?stride:s.time*3)*6/Math.PI)%12
    const mirror=pose==='idle'||pose==='walk'
    const facing=mirror?1:a.face
    const key=['actor',w.look,facing,pose,phase,variant,modern,back].join('-')

    // Keep a bounded set across shifts, decades and changes of uniform.
    actorFrames.delete(key)
    actorFrames.add(key)
    if(actorFrames.size>(compactGraphics?224:384)) {
      const oldest=actorFrames.values().next().value
      actorFrames.delete(oldest)
      layers.delete(oldest)
    }
    const angle=phase*Math.PI/6
    at(x+offset,y,0,()=>{
      if(mirror) ctx.scale(a.face,1)
      cached(key,-38,-106,82,120,
        ()=>person(w.look,0,0,angle/3,facing,pose,angle,.5+.46*Math.sin(angle),0,variant,modern,null,back),1)
    })
  }
  hitBox('worker:'+index,x+offset,y,pose==='cot'?-.29:-.04,pose==='cot'?67:34,pose==='cot'?60:72,w.name,
    atStation(a)?activityName(w):a.wait?'Wartet auf freien Weg':'Unterwegs · '+a.task)
}

// Keep the depth queue shared, but do not build a whole factory behind a distant camera.
function drawFactory(s) {
  const items=[]
  const enqueue=(depth,draw)=>items.push({depth,draw})
  const sky=factoryWeather(s)
  const halfW=camera.width/(2*camera.scale),halfH=camera.height/(2*camera.scale)
  const near=(width,top,bottom)=>Math.abs(camera.u)<=halfW+width&&camera.v>=top-halfH&&camera.v<=bottom+halfH
  regionTerrain()
  if(near(groundWidth,groundTop,groundBottom)) {
    cached('ground',-groundWidth,groundTop,2*groundWidth,groundBottom-groundTop,terrain,1)
  }
  seasonalGround(sky)
  drawRegion(s,enqueue,sky)
  drawRail(s,enqueue,sky.season)
  drawHarbor(s,enqueue,sky.season)
  surroundings(s)
  drawEstate(s,enqueue,sky)
  drawTown(s,enqueue,sky)
  traffic(s.time,year(s),enqueue,s)
  for(const [x,y,w] of trees) {
    if(inDistrictView(x,y,w)&&plotClear(s,x,y)) enqueue(depthAt(x,y),()=>districtTree(x,y,w,sky.season))
  }
  const onsite=near(1300,-850,1120)
  if(onsite) drawYard(s,enqueue,sky)
  if(s.visit) drawVisit(s,enqueue,sky)
  items.sort((a,b)=>a.depth-b.depth)
  for(const item of items) item.draw()
  if(onsite) {
    installedPipes(s)
    if(building&&project) drawProject(s)
    incidents(s)
  }
  paintWeather(s,sky)
  if(onsite&&building!=='buffer') conversation(s)
  if(onsite&&selected?.type==='buffer'&&document.getElementById('win-object')) drawRackLink(s,selected,queueMap(s).links.get(selected)?.queue)
  if(building==='door') drawDoorSites(s)
}

// Only sprites behind the factory's back walls belong to the rear layer.
function depthAt(x,y) {return x+y-((x<0||y<0)&&x<16&&y<15?34:0)}
function drawYard(s,enqueue,sky) {
  const t=s.time
  infrastructure(s)
  floorMarkings(s)
  if(building&&building!=='door') {
    drawBuildSites(s)
    plotPreview(s)
  }
  if(document.getElementById('win-worker')) {
    for(const [x,y] of plannedWalk(s,s.workers[personIndex])) {
      at(x+.5,y+.5,.04,()=>dot(0,0,5,'#4de5c7','#0d6457',1.8))
    }
  }

  stockPile(s,enqueue,depthAt)
  const {capital,gift,tier}=officeStatus(s)
  yardEdges(enqueue,fenceGrade(capital),t)
  if(inDistrictView(-3.1,4,270)) enqueue(-33,()=>{
    shade(-5,3,4,2)
    sprite('schuppen',-3.1,4,440,.76)
    hitBox('storage',-3.1,4,-.68,217,134,'Lagerschuppen',s.stock[s.product]+' × '+products[s.product].material)
  })
  if(inDistrictView(-2,1,388)) enqueue(-31,()=>chimney(t,year(s),s.presses.some(p=>p.state==='Läuft')))
  enqueue(-1,()=>{
    ctx.save()
    if(building||s.parcels.length&&camera.v<20) ctx.globalAlpha=.42
    cached('hall',-440,-170,1024,630,()=>{boundary();brightWindows()})
    workshopDetails(s)
    ctx.restore()
  })
  for (const [i,p] of s.presses.entries()) {
    if(!inDistrictView(p.x+1,p.y+1,185)) continue
    shade(p.x,p.y,2,2)
    enqueue(p.x+p.y+2.6,()=>{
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
      drawPress(p,t,!s.objects.some(o=>o.type==='fan'&&fanDistance(o,p)<=5),year(s),s.product)
      tooling(p,s.product,t)
      machineGauges(s,p,p.x+1,p.y+1,2.95)
      pressHit(s,p,i)
    })
  }
  for(const [index,w] of s.workers.entries()) {
    const a=w.agent
    // Resting drivers step off the vehicle and can be inspected like everyone else.
    if(!a&&w.pastime&&w.onDuty&&!evacuation(s)) {
      const byCart=w.post===2&&!s.cart.next&&!s.cart.stopped
      if(!byCart&&!(w.post===7&&!s.lift.progress)) continue
      const {x,y}=byCart?{x:s.cart.x+.85,y:s.cart.y+1.6}:liftPosition(s)
      const u=byCart?x:x+1.25
      enqueue(u+y,()=>{
        person(w.look,u,y,s.time,byCart?1:-1,w.pastime,0,0,0,0,year(s)>=1985)
        hitBox('worker:'+index,u,y,-.25,56,74,w.name,activityName(w))
      })
    }
    if(!a) continue
    const x=a.x+.5+a.dx*a.frac, y=a.y+.5+a.dy*a.frac
    const [u,v]=iso(x,y)
    if(Math.abs(u-camera.u)>camera.width/(2*camera.scale)+60||Math.abs(v-camera.v)>camera.height/(2*camera.scale)+115) continue
    enqueue(depthAt(x,y),()=>paintWorker(s,w,index,x,y))
  }
  enqueue(s.cart.x+s.cart.y+1,()=>{
    trolley(s)
    hitBox('cart',s.cart.x+.5,s.cart.y+.5,-.1,69,83,(employee(s,2)?.name||'Unbesetzt')+' · Transport',
      s.cart.stopped?'Wartet am Durchgang':s.cart.load+' Paar Teile auf dem Wagen')
  })

  // Each wall segment occludes only people on its far side.
  for(let y=0;y<9;) {
    const first=y, opening=s.doors.has(y)
    y++
    if (!opening) while(y<9&&!s.doors.has(y)) y++
    const end=y
    enqueue(5.1+(first+end)/2,()=>{
      const [u,v]=iso(5.14,end)
      const [pu,pv]=screenToMap(pointer.x,pointer.y)
      const length=(end-first)*dx
      const onWall=pu>=u&&pu<u+length&&Math.abs(pv-v+(pu-u)/Math.sqrt(3)+48)<52
      ctx.save()
      const behind=s.cart.x<5&&s.cart.x>3&&s.cart.y>=first-1&&s.cart.y<end
      if (onWall||building||behind&&!opening) ctx.globalAlpha=.35
      cached('wall'+first+'-'+end+'-'+opening,u-18,v-128-(end-first)*dy,length+51,175+(end-first)*dy,()=>partition(first,end,opening))
      ctx.restore()
    })
  }
  enqueue(13,()=>rack(s))
  parkDirectorCar(s,capital,sky,enqueue)
  const place=tributeLocation(s)
  enqueue(place.x+place.y,()=>monument(s,gift,place.x,place.y,tier))
  if(inDistrictView(7.4,1.4,240)) enqueue(11.9,()=>{
    office(t,tier,year(s),s)
    hitBox('office',7.4,1.4,1.97,220,155,'Direktion · '+officeRewards[tier],mark(capital)+' Firmenvermögen')
  })
  for(let i=0;i<2;i++) {
    const x=7+i*3
    if(!inDistrictView(x+1,5,158)) continue
    enqueue(x+6.5,()=>{
      bench(x,5)
      packingBench(s,i,x)
    })
  }
  enqueue(19.99,()=>loadingCart(s))
  for(let i=0;i<3;i++) enqueue(19+i,()=>crate(10+i,8))

  const pickup=s.freight?.[0]
  if(pickup) {
    const [gateX,y]=sideGate
    const x=gateX+Math.max(0,3-pickup.elapsed,pickup.elapsed-6)**2*.91
    enqueue(x+y,()=>{
      shade(x-1.6,y-.78,3.8,1.66)
      at(x,y,0,()=>{
        ctx.scale(-1,1)
        freightTruck(0,0,239,year(s))
      })
      hitBox('order',x,y,-1,185,136,'Linie '+pickup.line,pickup.qty+' Stück · '+pickup.customer)
    })
  }
  const departure=t-s.lastShipment
  const [truckX,bayY]=shippingBay(s)
  const truckY=bayY+(departure<5?Math.min(departure,5-departure)**2*1.9:0)
  receiving(s,enqueue,depthAt)
  enqueue(truckX+truckY,()=>{
    shade(truckX-.94,truckY-1.6,1.7,3.65)
    const bounce=s.lift.load&&s.lift.progress>.92?Math.sin(t*23)*1.5:0
    local(0,bounce,()=>freightTruck(truckX,truckY,290,year(s)))
    hitBox('order',truckX,truckY,-1.3,210,177,'Lkw · '+(s.job?.name||'Versand'),s.delivered+' Stück verladen')
  })
  if(departure>=5&&!evacuation(s)) enqueue(truckX+truckY+1.6,()=>{
    person(8,truckX+1.15,truckY+.52,t,-1,'receive',0,0,0,1,year(s)>=1985)
  })
  const lift=liftPosition(s)
  enqueue(lift.x+lift.y,()=>{
    forklift(s)
    hitBox('order',lift.x,lift.y,-.35,130,110,(employee(s,7)?.name||'Unbesetzt')+' · Stapler',s.lift.load+' Stück auf der Gabel')
  })
  for(const [i,o] of s.objects.entries()) {
    if(inDistrictView(o.x+o.w/2,o.y+o.d/2,232)) enqueue(depthAt(o.x,o.y)+(o.w+o.d)/2,()=>equipment(s,i,o))
  }
  if(s.incident?.kind==='Feuer') {
    const age=t-s.incident.until+24
    enqueue(20+Math.max(0,5-age)**2*.66,()=>fireEngine(s))
  }
}

function drawDoorSites(s) {
  for(const y of doors) {
    if(s.doors.has(y)) continue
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
  projectCamera()
  const ratio=world.width/c.width
  setup(world.getContext('2d',{alpha:false}))
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,world.width,world.height)
  ctx.setTransform(c.scale*ratio,0,0,c.scale*ratio,c.x*ratio,c.y*ratio)
  hits.length=0
  drawFactory(s)
  drawPayments(s,now)
}

function frame(now) {
  const elapsed=Math.max(0,Math.min(.25,(now-last)/1000))
  last=now
  if(!document.hidden) {
    const start=performance.now()
    const {u,v}=camera
    // A visitor can wait without using up the player's deadline or changing the selected speed.
    const running=speed&&!decisionDesk.open
    if(!decisionDesk.open) scrollMap(elapsed)
    if(running) remaining+=elapsed*speed
    while(running&&remaining>=step) {
      tick(state)
      remaining-=step
    }

    // Pausing stops the expensive world pass. Receipts still animate on their own canvas.
    const changed=sceneDirty||!running&&(u!==camera.u||v!==camera.v)
    if(changed||running&&now>=nextPaint-1) {
      if(resizePending) sizeCanvas()
      sceneDirty=false
      const interval=1000/displayModes[mode].fps
      nextPaint=(!changed&&now-nextPaint<interval?nextPaint:now)+interval
      render(state,now)
      soundFrame(state)
      updateUI()
      if(running) measurePaint(now,performance.now()-start)
    } else if(!running&&!paymentCanvas.hidden) drawPayments(state,now)
  }
  requestAnimationFrame(frame)
}
