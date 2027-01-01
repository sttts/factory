'use strict'

let overlay='Keine'
let rackTarget
const portraits=new Map()
function portrait(id,serial,{expression=0,modern=0,hot=false}={}) {
  const variant=workerVariant({serial})
  const key=['staff',id,variant,expression,modern,hot].join('-')
  return portraitSource(key,()=>{
    ctx.translate(74,320)
    ctx.scale(4.5,4.5)
    person(id,0,0,.4,id%2===0?-1:1,'idle',0,0,0,variant,modern,null,false,false,clearAir,expression,hot)
  })
}

// Keep the full-detail staff portraits out of the per-frame painting path.
function portraitSource(key,draw) {
  if(!portraits.has(key)) {
    const target=ctx
    const picture=document.createElement('canvas')
    picture.width=146
    picture.height=160
    setup(picture.getContext('2d'))
    draw()
    portraits.set(key,picture.toDataURL())
    setup(target)
  }
  return portraits.get(key)
}

function tileUnderPointer() {
  return unproject(...screenToMap(pointer.x,pointer.y)).map(Math.floor)
}
function beginConstruction(type,equipment) {
  if(!preparePlan()) return
  floorPlan.layer=sourceLayer(type)
  if(!inDistrictView(6,5,0)||toolView.parent?.key==='fleet') showSite(0)
  if(type==='duct') type='fan'
  if(!isWallPanel(type)) worksite().rot&=1
  if(type==='crane') worksite().rot=0
  beginProject(type,equipment)
  building=type
  if(type==='crane') focusPlan([palletStand.x,palletStand.y,.8])
  if(type==='buffer') {
    rackTarget=paceSetter(state)
    floorPlan.rackPort='in'
    floorPlan.chooseRackMachine=false
  }
}

// A tap on either foot or the end rollers selects the same whole-tile base.
function craneAnchor([x,y]) {
  const o=craneSite()
  return [onMap(o,x,y)?o.x:x-1,y]
}
function proposal() {
  const end=building==='crane'?craneAnchor(tileUnderPointer()):tileUnderPointer()
  if(floorPlan?.target) return moveProposal(end)
  const start=drag?.moved&&drag.start
  const plan=layout(worksite(),building,start||end,end)
  if(building==='buffer'&&!plan.issue) {
    const rack=plan.cells[0]
    rack.port=floorPlan.rackPort||undefined
    if(floorPlan.chooseRackMachine) rack.connections=[]
    else rack.station=rackDestination(worksite(),rack,rackTarget)?.id
  }
  return plan
}
function place(plan) {
  if(project) return pinProject()
  planPlacement(plan)
}

function plotPreview(s) {
  const hover=pointer.x>=0?plotAt(...tileUnderPointer()):-1
  plots.forEach(([x,y,w,d],i)=>{
    if(s.parcels.includes(i)) return
    tile(x,y,.02,w,d,hover===i?'#fff5679c':'#56ebbc6a','#ffe581',3)
    if(hover===i&&!pointer.touch&&!drag) neonPlot(x,y,w,d)
    parcelLabel(s,i)
  })
}

const yardSurfaces=['path','road','hall','dock']
function infrastructure(s) {
  for(const [i,o] of s.objects.entries()) {
    const {x,y,w,d,type}=o
    if(!yardSurfaces.includes(type)||!inDistrictView(x+w/2,y+d/2,145)) continue
    const busy=o.buildUntil>s.time
    if(busy) assemblePart(type==='hall'?{...o,height:hallEdgeHeight}:o,assemblyProgress(s,o),()=>paintPaving(s,o))
    else paintPaving(s,o)
    hitBox('obj:'+i,x+w/2,type==='dock'&&rearDock(s,x)?y-.75:y+d/2,-.4,65,41,buildables[type][0],busy?workDetails(s,o):'Verkauf · '+mark(valueOf(s,o)))
  }
}

// The slope ends at the tailgate. Keep the entire truck on private paving.
function dispatchSlope(o,model) {
  const x=rearCenter(o.x),y=o.y-10,h=truckDeckHeight(model)
  const pt=(a,b,z=0)=>iso(x+a,y+b,z+h*Math.min(1,Math.max(0,(b-rearFoot)/(rearCrest-rearFoot))))
  const {w}=o
  tile(o.x,o.y-2,.01,w,2,'#afa890','#e8d095',1)
  tile(o.x,o.y,0,w,1,'#696a71','#ffeab7',1.8)
  for(const a of [-.71,.71]) {
    const foot=pt(a,rearFoot),top=pt(a,rearLanding)
    poly([...foot,...pt(a,rearCrest),...top,...iso(x+a,y+rearLanding)],darkSteel[1],ink)
    for(let i=1;i<=5;i++) {
      const b=rearFoot+i*(rearCrest-rearFoot)/5
      line([...iso(x+a,y+b),...pt(a,b)],ink,1.3)
      dot(...pt(a,b,-.05),1.2,steel[0],null)
    }
  }
  block(x-.71,y+rearCrest,0,1.42,rearLanding-rearCrest,h,darkSteel)
  tile(x-.71,y+rearCrest,h,1.42,rearLanding-rearCrest,'#c4c6bc',ink)
  poly([...pt(-.71,rearFoot),...pt(.71,rearFoot),...pt(.71,rearCrest),...pt(-.71,rearCrest)],steel[1],ink)
  for(const a of [-.44,.44]) line([...pt(a,rearFoot+.06),...pt(a,rearCrest-.02)],'#707b7e88',7)
  for(let i=0;i<130;i++) dot(...pt((i*37%127)/100-.63,rearFoot+(rearCrest-rearFoot)*(i*i*31%151)/151),.5,i%2?steel[0]:steel[2],null)
  for(const a of [-.67,.67]) {
    for(let i=0;i<12;i++) {
      const b=rearFoot+i*(rearLanding-rearFoot)/12
      line([...pt(a,b),...pt(a,b+.13)],i%2?ink:gold[1],4)
    }
    line([...pt(a,rearLanding),...pt(a,rearLanding,.25)],ink,5)
    line([...pt(a,rearLanding),...pt(a,rearLanding,.25)],gold[1],2.7)
    dot(...pt(a,rearLanding,.25),3.7,'#35cfb0',ink,1.2)
  }
  for(const b of [rearFoot+.22,rearFoot+.52]) line([...pt(-.17,b),...pt(0,b+.15),...pt(.17,b)],'#fff9e0',2.4)
}

function loadingBay(o,ready) {
  const era=machineEra(o)
  const c=[wood,green,enamelBlue,enamelMint][era]
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    block(0,0,0,2,1,.17,darkSteel)
    floor(0,0,.18,()=>{
      rect(1,1,94,46,gradient(0,0,80,40,...steel),ink,1.2,1.5)
      rect(15,9,66,33,darkSteel[1],ink,1.3,1)
      for(let i=0;i<11;i++) line([18+i*6,11,18+i*6,40],steel[1],1.9)
      warningStripes(0,40,16)
    })
    for(const u of [.06,1.83]) {
      block(u,.94,0,.12,.1,.24,darkSteel,ink,1.4)
      block(u,0,.16,.12,.18,1.73,c,ink,1.3)
      face(u,.18,1.85,1,()=>{
        for(let i=0;i<3;i++) line([0,75-i*8,5,70-i*8],gold[0],3.1)
        for(const y of [7,24,41,79]) dot(2.7,y,1.15,steel[0],ink,.8)
      })
    }
    pipe([...iso(.07,.1,1.98),...iso(1.95,.1,1.98)],6)
    face(.02,.23,2.1,1,()=>{
      rect(0,0,94,12,gradient(0,0,0,12,...c),ink,1.25,3)
      for(const v of [14,17,20]) line([7,v,87,v],steel[2],2)
      for(const x of [12,74]) {
        rect(x,2,10,8,darkSteel[2],ink,1.2,3)
        dot(x+5,6,3,ready?'#a7fb5a':'#ff6238',ink,.85)
        dot(x+4,5,1,'#fffae1',null)
      }
      warningStripes(28,2,6)
    })
  })
}

function paintPaving(s,o) {
  const {x,y,w,d,type}=o
  if(type==='dock') {
    if((o.mode!=='Eingang'||shippingDock(s)===o.x)&&(!s.objects.includes(o)||rearDock(s,o.x))) return dispatchSlope(o,loadingTruck(s))
    return loadingBay(o,dockReady(s,o))
  }
  if(type==='path') {
    tile(x,y,.005,w,d,'#e1a34b','#ad7139',.9)
    for(const i of [0,1]) for(const j of [0,1]) tile(x+.5*i+.025,y+.5*j+.025,.01,.45,.45,'#ffd484',null)
  }
  if(type==='road') {
    const width=Math.min(w,yardKerb.east-x),depth=Math.min(d,yardKerb.south-y)
    if(width<=0||depth<=0) return
    tile(x,y,.005,width,depth,'#666977','#505465',.8)
    const dock=s.objects.find(p=>p.type==='dock'&&x>=p.x&&x<p.x+p.w&&y>p.y)
    if(dock) tile(x+(x===dock.x?.08:.85),y,.015,.07,depth,'#fffcbf',null)
  }
  if(type==='hall') {
    tile(x,y,.005,w,d,'#fae9bb','#b99b6f',1.25)
    for(const a of [.08,.92]) for(const b of [.08,.92]) at(x+a,y+b,.01,()=>oval(0,0,1.5,.9,'#a99269',null))
  }
}

// Open rails keep people visible on the far side of the forklift lane.
function safetyRail(x,y,side,era) {
  if(!era) return fence(x,y,side)
  const c=era===1?red:gold
  face(side===1?x:x+.5,side===1?y+.5:y+1,.8,side,()=>{
    for(const u of [3,45]) {
      rect(u-2,1,4,37,gradient(u-2,0,u+2,0,...steel),ink,1,2)
      rect(u-3,33,6,6,darkSteel[1],ink,1,1)
    }
    if(era>=2) for(const u of [9,15,21,27,33,39]) line([u,9,u,24],darkSteel[1],1.2)
    for(const v of [4,23]) {
      rect(0,v,48,6,gradient(0,v,0,v+6,...c),ink,1,2)
      for(const u of [10,23,36]) line([u,v+5,u+3,v+1],era===1?steel[0]:ink,2.4)
    }
    if(era===3) for(const u of [3,45]) dot(u,1,2.55,red[0],ink,.85)
  })
}

function craneStatus(s,o) {
  const dock=craneDock(s,o)
  if(!dock) return 'Anschluss fehlt'
  if(!servesProcess(s,o)||o.buildUntil>s.time) return 'Ruht · '+(dock.mode||'Versand')
  const driver=craneDriver(s,dock.x)
  return driver?'✓ '+driver.name:'Kranfahrer fehlt'
}
function equipment(s,i,o,splitCrane=false) {
    const {type}=o,panel=isWallPanel(type)
    if (o.raised||yardSurfaces.includes(type)) return
    const {x,y,w,d}=panel?wallPanelBox(o):o
    const u=x+w/2, v=y+d/2
    if(i>=0&&o.buildUntil>s.time&&o===s.objects[i]) {
      assemblePart(panel?{...o,height:planHeight(o,s)}:o,assemblyProgress(s,o),()=>equipment(s,-1,o))
      hitBox('obj:'+i,u,v,-.3,Math.max(70,(w+d)*34),planHeight(o,s)*unit+38,buildables[type][0],workDetails(s,o))
      return
    }
    if(!splitCrane) shade(x,y,w,d)
    const l=o.lineId&&s.lines.find(it=>it.id===o.lineId)
    switch(type) {
      case 'crane': drawGantry(s,o,splitCrane?'front':'both');break
      case 'buffer': {
        const {queue,n}=rackSprite(s,o)
        if(i<0) return
        const hit=hitBox('obj:'+i,u,v,-.3,76,108,'Zwischenlager · '+n+' / '+rackSize,queue?
          rackPortLabel(s,queue,o.port)+' · insgesamt '+queueStock(s,queue.id)+' / '+queue.limit:'Anschluss fehlt')
        rackMarker(o,hit,queue,n)
        return
      }
      case 'press':
        drawPress({...o,...(l?{...l,buffer:l.parts}:{state:'Unbesetzt',phase:0,buffer:0})},motionTime(s),false,l?.product)
        if(l) tooling({...o,...l,x,y},l.product,motionTime(s))
        break
      case 'bench': {
        drawTable(o,s,l)
        const belt=l?.packed&&packingBelt(s,l)
        if(l?.packed>(belt?1:0)) {
          if(!belt&&l.packing>.68) packingPiece(l.product,u,v,.88,motionTime(s))
          else blankPair(l.product,u,v,.88,13)
        }
        if(l) {
          const lot=sidePackingLot(s,l)
          const ready=lot&&sideTableStock(s,lot)
          if(ready) at(u+.33,v,.88,()=>printedCarton(lot.product,ready,false,0,null,lot.modelKey))
        }
        break
      }
      case 'kit': case 'aed': case 'extinguisher':
        at(u,v,0,()=>drawSafetyGear(type,o.rot))
        break
      case 'transformer': transformer(o);break
      case 'stack':
        chimney(u,v,0,motionTime(s),year({month:o.age??0}),i>=0&&!floorPlan&&s.fumes>0,o.rot)
        break
      case 'tree': districtTree(x+.5,y+.5,152,factoryWeather(s).season);break
      case 'wall': case 'pane': case 'gate': drawWallPanel(o,s);break
      case 'fence': safetyRail(x,y+railOffset(o),o.rot?-1:1,machineEra(o));break
      default:
        departmentSprite(s,o)
        if(departments[type]) machinePatina(o,motionTime(s))
    }
    if(i<0) return
    const machine=type==='press'||isFinisher(type)||departments[type]
    const cell=isFinisher(type)
    const span=cell?(w+d)*dx:machine?120:70
    const height=cell||panel||type==='crane'?planHeight(o,s)*unit+(w+d)*dy/2:type==='press'?176:machine?142:72
    const name=cell?lineToolName(type,l?.product??(activeFinisher(s)===o?s.product:o.tooling)):buildables[type][0]
    const hit=hitBox('obj:'+i,u,v,-.3,span,height,name,
      l?l.state:type==='crane'?craneStatus(s,o):o.status||o.state||'Verkauf · '+mark(valueOf(s,o)))
    if(panel) {
      // The occupied square can have two visible faces at an exterior corner.
      const [left,top]=iso(o.x,o.y,planHeight(o,s))
      Object.assign(hit,{u:left-dx,v:top,w:2*dx,h:planHeight(o,s)*unit+2*dy})
      hit.contains=(px,py)=>panelContains(s,o,...unproject(px,py))
    }
    if(type==='bench') benchMarker(s,o,hit)
    if(machine) machineGauges(s,o,u,v,cell?planHeight(o)+.66:type==='press'?2.95:2.24,hit)
}

// The inspector, briefcase and click target travel together through the furniture.
function visitingInspector(s,enqueue,benches) {
  if(!s.lastAudit||s.time-s.lastAudit.time>=19) return
  const age=motionSeconds(s.time-s.lastAudit.time)

  // Check under the raised office, pause in the open aisle on the return
  // leg for the paperwork, then continue to the gate.
  const x=6.6,y=age<10?13-age:age<13.8?age-7:Math.max(6.8,age-25)
  const walking=age<13.8||age>31.8
  enqueue(walkingDepth(x,y,benches),()=>{
    if(walking) person(8,x,y,motionTime(s),age<10?1:-1,'walk',age*6)
    else visualHost(s,s.lastAudit,'inspector',x,y,1,'talk',0)
    at(x,y,.42,()=>{
      rect(-13,-3,19,14,'#75462e',ink,1.6,2)
      line([-7,-3,-7,-6,0,-6,0,-3],ink,1.6)
      rect(-5,0,4,4,'#ffca4b',ink,1)
    })
    hitBox('audit',x,y,0,42,68,s.lastAudit.authority,'Prüfbericht lesen')
  })
}

function incidents(s) {
  const t=motionTime(s)
  if (s.incident) {
    const kind=s.incident.kind
    if(kind==='Stromausfall') rect(-1900,-900,3800,2500,'#1c294987',null)
    if(kind==='Wasserschaden') at(4,7,0,()=>oval(0,0,52+Math.sin(t*5)*6,19,'#729ee0aa','#c3f6ff'))
    if(kind!=='Feuer'&&s.incident.victim===undefined) hitBox('paper',2,4,0,114,129,kind,'Soforthilfe am oberen Bildschirmrand')
  }
}

// The foreground spotlight uses exactly the route painted under the cart this frame.
let cartTrail=[]

// Show the next reserved step of each walking employee. Cap painting at one mark per occupied tile.
function trafficFloor(s) {
  const c=s.cart
  const next=c.next||[c.x,c.y]
  cartTrail=[next,...route(s,next,cartTarget(s))]
  for(const [x,y] of cartTrail) tile(x,y,.06,1,1,'#4bdfc595','#007775')
  const positions=new Set()
  for(const w of s.workers) {
    const a=w.agent
    if(!a||!a.wait&&!a.dx&&!a.dy) continue
    const key=cell(a.x,a.y)+(a.wait?4096:0)
    if(positions.has(key)) continue
    positions.add(key)
    if(a.wait) tile(a.x,a.y,.07,1,1,a.wait>.55?'#e737249f':'#e3902f82')
    else {
      const [x,y]=iso(a.x+.5,a.y+.5,.09)
      const [u,v]=iso(a.dx,a.dy)
      local(x+u*.72,y+v*.72,()=>{
        ctx.rotate(Math.atan2(v,u))
        poly([-7,-5,6,0,-7,5,-4,0],'#e8fdff',ink,1.4)
      })
    }
  }
  if(s.chatting) tile(wallX,5,.06,1,1,'#e22a23c5')
  if(c.stopped&&!floorPlan) {
    const [x,y]=s.chatting?[wallX,5]:[c.x,c.y]
    addMarker('passage',x+.5,y+.5,2.1,36,6,{id:'cart',summary:'Wagen',detail:'Durchgang blockiert'},()=>pressurePin('road'))
  }
}

// Floor markings are part of the ground, below vehicles, machinery and staff.
function floorMarkings(s) {
  const overlay=visibleLayer()
  const hazards=layerEnabled('Gefahren',overlay)

  if(overlay==='Wartung') for(const o of s.objects) {
    if(toolGroups.machines.includes(o.type)) tile(o.x,o.y,.08,o.w,o.d,null,o.health<40?'#e4351f':'#28c46d',5)
  }
  if(overlay==='Verkehr') trafficFloor(s)
  if(overlay==='Wartung') for(const p of s.presses) if(!p.removed) tile(p.x,p.y,.1,2,2,null,p.health<40?'#e4351f':'#28c46d',5)
  if(hazards||building==='fence') {
    tile(4,10,.05,8,1,'#ffb12270','#ff5811',3)
    for(const row of [9,11]) tile(4,row,.06,8,1,'#45e88e38','#1a9968',2)
    if(!floorPlan&&protection(s)<3) {
      addMarker('hazard',7.5,10.5,1.25,36,4,{id:'safety',summary:'Arbeitsschutz',detail:'Schutzzaun'},()=>pressurePin('stop'))
    }
  }
  if(overlay==='Verkehr'||hazards) {
    const trail=dispatchTrail(s).flatMap(([x,y])=>iso(x,y,.06))
    line(trail,'#52382599',7)
    line(trail,s.lift.blocked?'#ff6436':'#ffce38',4)
    if(s.lift.blocked&&!floorPlan) {
      const {x,y}=liftPosition(s)
      addMarker('liftBlock',x,y,2.4,36,5,null,()=>pressurePin('road'))
    }
  }
  const hot=layerEnabled('Hitze',overlay),air=layerEnabled('Abluft',overlay)
  if(hot||air) airOverlay(s,hot,air)
  if(utilityModes.includes(overlay)) serviceMarks(s,overlay)
}

// The steel uprights straddle the load. Paint the near pair after all stocked shelves.
function rackUprights(w,h,near,colors) {
  for(const x of [.09,w-.09]) {
    const y=near?.92:.08
    turnedDrum(x,y,0,5,4,darkSteel)
    pipe([...iso(x,y,.07),...iso(x,y,h)],2.2)
    if(near) {
      at(x,y,h,()=>oval(0,0,4,2,colors[0],ink,1))
      for(let z=.26;z<h;z+=.23) at(x,y,z,()=>dot(0,0,.9,ink,null))
    }
  }
}

function rackShelf(w,z,colors) {
  block(.03,.07,z,w-.06,.86,.08,colors)
  for(let i=1;i<5;i++) line([...iso(.07,.08+i*.17,z+.09),...iso(w-.08,.08+i*.17,z+.09)],colors[2],.85)
  face(w/2-.2,.94,z+.09,1,()=>{
    rect(0,-1,18,6,'#fff4c9',ink,.85,1)
    line([3,2,13,2],ink,1)
  })
}

function storeContents(z,era,top) {
  if(!top) {
    crate(.12,.16,z,.66)
    crate(1.02,.16,z,.66)
    for(const x of [.12,1.02]) face(x,.83,z+.52,1,()=>{
      for(const u of [3,25]) {
        rect(u,0,3,22,steel[2],ink,.85,1)
        for(const v of [3,18]) dot(u+1.5,v,.8,steel[0],null)
      }
      rect(9,8,13,9,'#fff2c0',ink,.85,1)
      for(const u of [12,16,19]) line([u,10,u,15],ink,.9)
    })
  } else {
    if(era===0) crate(.14,.14,z,.68)
    else {
      for(let i=0;i<5;i++) {
        block(.17,.18,z+i*.1,.71,.58,.092,era>1?steel:wood,ink,.9)
        line([...iso(.17,.77,z+i*.1+.075),...iso(.87,.77,z+i*.1+.075)],'#fff6d0',.85)
      }
      for(const x of [.3,.68]) {
        const wire=[...iso(x,.78,z),...iso(x,.78,z+.51),...iso(x,.18,z+.51)]
        line(wire,ink,3.8)
        line(wire,darkSteel[0],1.7)
      }
    }
    for(const x of [1.18,1.6]) {
      const color=era>1&&x>1.3?enamelBlue:steel
      turnedDrum(x,.54,z,12,26,color)
      for(const h of [.11,.43]) at(x,.54,z+h,()=>oval(0,0,12,6,null,darkSteel[2],1.3))
      at(x,.54,z+.56,()=>oval(-4,0,3.8,2,darkSteel[1],ink,1))
      at(x,.54,z+.14,()=>{
        rect(-6,0,11,8,'#fffddf',ink,.8,1)
        poly([-2,1,-5,6,2,6],gold[1],ink,.8)
      })
    }
  }
}

function spareContents(z,era,top) {
  // Toothed wheels sit against the front edge, with the axles lying behind.
  if(!top) {
    for(let i=0;i<2;i++) pipe([...iso(.19,.27,z+.11+i*.18),...iso(1.8,.27,z+.11+i*.18)],4.2)
    for(let i=0;i<4;i++) {
      const x=.35+i*.43
      face(x,.79,z+.21,1,()=>{
        const color=i%2?steel:gold
        for(let j=0;j<9;j++) {
          rect(-1.6,-11,3.2,5,color[1],ink,1)
          ctx.rotate(Math.PI*2/9)
        }
        dot(0,0,8.5,color[1],ink,1.3)
        dot(0,0,5.5,color[2],ink,.9)
        dot(0,0,2.7,steel[0],ink,.85)
      })
    }
    return
  }

  // A red tool chest and a curved oil can leave the right end free for loose belts.
  block(.16,.27,z,.68,.5,.31,red)
  face(.16,.77,z+.31,1,()=>{
    rect(1,1,30,4,red[0],ink,.9,1)
    for(const u of [5,23]) rect(u,3,4,7,gold[1],ink,.85,1)
    line([12,9,20,9],ink,1.2)
  })
  pipe([...iso(.32,.54,z+.32),...iso(.32,.54,z+.43),...iso(.62,.54,z+.43),...iso(.62,.54,z+.32)],1.2)
  const x=1.11
  at(x,.56,z,()=>{
    oval(8,-10,5,7,null,ink,2.2)
    pipe([-3,-13,-10,-20,-15,-21],1.45)
  })
  turnedDrum(x,.56,z,9,15,enamelMint,5)
  turnedDrum(x,.56,z+.31,5,3,gold)
  if(era>=2) {
    // Belts hang from the rail above a bank of clear drawer fronts.
    for(const i of [0,1,2]) {
      block(1.38,.29,z+.16*i,.4,.47,.14,era===2?steel:enamelBlue)
      face(1.43,.77,z+.16*i+.13,1,()=>rect(0,0,14,4,'#fff6ca',ink,.85,1))
    }
    pipe([...iso(1.26,.14,z+.3),...iso(1.26,.14,z+.65),...iso(1.8,.14,z+.65)],1.9)
  }
  for(const u of [1.51,1.67]) face(u,era>=2?.14:.47,z+(era>=2?.5:.24),-1,()=>{
    dot(0,0,10,null,ink,4)
    dot(0,0,10,null,darkSteel[0],1.4)
    line([-11,1,-8,1],gold[0],2.2)
  })
}

function supplyRack(type,era) {
  const spares=type==='spares'
  const color=[wood,green,enamelBlue,enamelMint][era]
  const gap=spares?.66:.78
  const height=gap*2
  rackUprights(2,height,false,color)
  for(const x of [.1,1.9]) {
    const points=[...iso(x,.09,.19),...iso(2-x,.09,height)]
    line(points,ink,3.7)
    line(points,color[1],1.8)
  }
  if(era===0) block(.06,.04,height,1.88,.12,.08,wood)
  else {
    face(.12,.16,height+.02,1,()=>{
      rect(0,0,84,10,color[1],ink,1,2)
      for(const u of [5,16,27,64,76]) dot(u,5,1.35,steel[0],ink,.7)
    })
  }
  if(era===3) {
    pipe([...iso(.08,.08,height),...iso(1.92,.08,height)],2.3)
    at(1.9,.05,height+.04,()=>{
      rect(-6,-9,12,10,darkSteel[1],ink,1,2)
      dot(0,-4,2.7,'#98e784',ink,.8)
    })
  }

  for(let i=0;i<2;i++) {
    const z=.16+i*gap
    rackShelf(2,z-.08,color)
    if(spares) spareContents(z,era,i===1)
    else storeContents(z,era,i===1)
  }
  rackUprights(2,height,true,color)

  // A retaining rail, side braces and pictogram distinguish the racks even when seen from the aisle.
  for(const y of [.11,.88]) {
    const points=[...iso(1.92,y,.16),...iso(1.92,1-y,height-.07)]
    line(points,ink,3.6)
    line(points,era<2?color[1]:steel[1],1.8)
  }
  if(era>=2) {
    for(const x of [.09,1.91]) turnedDrum(x,.91,0,5,13,gold)
    pipe([...iso(.09,.92,.3),...iso(1.91,.92,.3)],2)
  }
  face(1.93,.7,gap+.35,-1,()=>{
    rect(0,0,20,19,era<2?'#ffebba':'#f1f8f6',ink,1.35,2)
    if(spares) {
      line([6,14,13,7],ink,3)
      dot(14,6,3,null,ink,1.4)
      dot(5,15,2,null,ink,1.3)
    } else {
      rect(5,4,10,11,wood[1],ink,1.25,1)
      line([5,4,15,15,15,4,5,15],ink,.95)
    }
  })
}

// Cast iron scrollwork gives way to folded tube legs, then cantilever seats.
function breakBench(era) {
  const slat=[wood,brick,green,enamelMint][era]
  const steelwork=era===0?'#394d44':era===2?'#325f58':'#697d87'
  for(const x of [.16,1.81]) face(x,.83,0,-1,()=>{
    if(!era) {
      poly([-3,0,1,-2,6,-14,0,-16,1,-18,27,-18,33,-39,36,-39,30,-15,33,-2,36,0,27,0,28,-3,25,-12,9,-12,5,-2,7,0],steelwork)
      for(const u of [11,21]) {
        dot(u,-11,5,null,ink,2.7)
        dot(u,-11,5,null,darkSteel[0],.9)
      }
      line([1,-1,6,-14,24,-14],darkSteel[0],1)
    } else {
      const curve=era===1?[2,0,2,-15,27,-15,34,-39]:era===2?[1,0,16,0,17,-16,29,-16,35,-39]:[4,0,28,0,31,-4,27,-17,33,-39]
      line(curve,ink,6)
      line(curve,steelwork,3.8)
      line(curve,steel[0],1.3)
      if(era===1) pipe([27,-15,27,0],2.2)
      if(era===2) pipe([15,0,28,0],2.1)
      pipe([0,-16,26,-16],2)
    }
  })
  const n=era===3?5:3
  for(let i=0;i<n;i++) {
    const y=.2+i*.68/n
    block(.04,y,.36,1.92,.68/n-.025,.07,slat)
    floor(.04,y,.431,()=>{
      const h=32/n
      rect(.5,.3,91,h-2,gradient(0,0,0,h,slat[0],slat[0],slat[1]),null)
      if(era<2) {
        const u=16+i*21
        line([5,4,u-4,5,u+2,3,u+10,5,85,4],wood[2],.7)
        oval(u+4,6,3,.9,wood[1],wood[2],.5)
      }
      for(const u of [6,85]) dot(u,h/2,1.15,steel[2],ink,.6)
    })
  }
  for(const x of [.16,1.81]) pipe([...iso(x,.24,.43),...iso(x,.11,.84)],1.8)
  const rows=era===1?1:era===3?3:2
  for(let i=0;i<rows;i++) {
    const v=i*.43/rows, h=.43/rows-.028
    block(.04,.21-v*.28,.46+v,1.92,.065,h,slat)
    face(.04,.275-v*.28,.46+v+h,1,()=>{
      const height=h*unit
      rect(1,.5,90,height-1,gradient(0,0,0,height,slat[0],slat[1]),null)
      if(era<2) line([12,3,33,3,42,4,50,3,78,3],wood[2],.75)
      for(const u of [6,85]) dot(u,height/2,1.5,steel[0],ink,.85)
    })
  }

  // Set the curved armrests above the slats so both open ends are visible.
  if(era!==1) for(const x of [.08,1.92]) face(x,.83,0,-1,()=>{
    ctx.beginPath()
    ctx.moveTo(29,-30)
    ctx.bezierCurveTo(22,-30,4,-35,2,-29)
    ctx.quadraticCurveTo(0,-26,5,-21)
    paint(null,ink,5.6)
    paint(null,steelwork,3.4)
    paint(null,era===0?'#b8a879':steel[0],1.15)
    if(!era) {
      dot(8,-25,4,null,ink,2)
      dot(24,-28,1.5,'#ffc056',ink,.8)
    }
  })
}

// Early diesel sets expose their flywheel and fuel pipes. Later ones have acoustic enclosures.
function backupGenerator(era) {
  const color=[green,gold,red,enamelMint][era]
  for(const x of [.16,.8]) for(const y of [.2,.78]) turnedDrum(x,y,0,5,6,darkSteel)
  block(.06,.08,.1,.88,.84,.09,darkSteel)
  const modern=era>=2
  if(era===1) pipe([...iso(.12,.12,.21),...iso(.12,.12,1.14),...iso(.87,.12,1.14),...iso(.87,.12,.21)],2.3)
  pipe([...iso(.17,.28,.2),...iso(.17,.28,modern?1.18:1.04),...iso(.36,.28,modern?1.18:1.04)],2.8)
  turnedDrum(.17,.28,.7,5,14,darkSteel)
  face(.36,.28,modern?1.18:1.04,-1,()=>dot(0,0,3.5,ink,steel[1],1))
  if(modern) {
    // The sound cover has a curved roof extruded along the short floor axis.
    face(.09,.86,.21,1,()=>{
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.lineTo(0,-18)
      ctx.bezierCurveTo(0,-29,6,-36,12,-39)
      ctx.lineTo(46,-73)
      ctx.bezierCurveTo(60,-81,73,-73,73,-52)
      ctx.lineTo(73,-34)
      ctx.lineTo(39,0)
      ctx.closePath()
      paint(gradient(38,-69,55,-24,color[0],color[1],color[2]),ink,1.7)
      for(let j=0;j<4;j++) {
        const a=26+j*3
        line([a+4,-44+j*3,a+31,-71+j*3],color[2],1.65)
      }
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.lineTo(0,-18)
      ctx.bezierCurveTo(0,-48,39,-48,39,-18)
      ctx.lineTo(39,0)
      ctx.closePath()
      paint(gradient(0,-40,0,0,color[0],color[1],color[2]),ink,1.6)
      dot(19,-20,15,darkSteel[2],ink,1.8)
      for(let j=-10;j<=10;j+=4) {
        const r=Math.sqrt(165-j*j)
        line([19-r,j-20,19+r,j-20],steel[1],1.3)
      }
      for(const x of [4,34]) dot(x,-5,1.45,steel[0],ink,.85)
    })
    if(era===2) pipe([...iso(.49,.29,1.01),...iso(.49,.29,1.14),...iso(.49,.59,1.14),...iso(.49,.59,1.01)],2)
    else {
      turnedDrum(.49,.54,1.02,6,5,darkSteel)
      at(.49,.54,1.13,()=>oval(0,0,5,2,'#acfa91',ink,1))
    }
  } else {
    pipe([...iso(.39,.25,.46),...iso(.39,.8,.46)],12)
    for(const v of [.43,.57,.72]) face(.39,v,.46,1,()=>dot(0,0,13,null,darkSteel[2],2))
    stationRotor(.39,.87,.46,14,.15,1,color[1])
    for(const x of [.22,.47]) {
      turnedDrum(x,.36,.51,6,16,steel)
      for(const z of [.63,.71,.79]) turnedDrum(x,.36,z,7,2,darkSteel)
      turnedDrum(x,.36,.83,7,4,color)
    }
    const fuel=[...iso(.47,.36,.82),...iso(.61,.33,.79),...iso(.67,.31,.52),...iso(.77,.31,.54)]
    line(fuel,ink,3.5)
    line(fuel,'#de7b2c',1.8)
    if(era===1) {
      pipe([...iso(.23,.66,.94),...iso(.73,.66,.94)],7)
      turnedDrum(.5,.66,1.06,4,3,red)
    } else {
      turnedDrum(.77,.31,.2,9,24,brick)
      turnedDrum(.77,.31,.68,5,4,darkSteel)
    }
  }
  face(.9,.8,modern?.69:.73,-1,()=>{
    const h=23
    rect(0,0,29,h,modern?enamelIvory[1]:color[1],ink,1.5,3)
    if(!modern) stationDial(14,8,6,.76)
    else {
      rect(3,3,23,10,ink,null,0,2)
      for(let i=0;i<5;i++) rect(6+i*3.5,5,2,6-i%3,era===2?'#f8aa58':'#7ef6ca',null)
    }
    for(const x of [7,14,21]) dot(x,h-5,2.2,x===21?red[1]:steel[0],ink,.9)
    line([7,h-1,22,h-1],darkSteel[1],1)
  })
}

function ventilator(t,era) {
  const paint=era<2?green:enamelBlue
  block(.08,.14,0,.84,.72,.14,darkSteel)
  pipe([...iso(.5,.2,.6),...iso(.5,.71,.6)],20)
  turnedDrum(.51,.43,.88,13,12,paint)
  turnedDrum(.51,.43,1.12,9,5,steel)
  face(.5,.83,.62,1,()=>{
    dot(0,0,25,gradient(0,-25,0,25,paint[0],paint[1],paint[2]),ink,1.6)
    dot(0,0,21,ink)
    local(0,0,()=>{
      ctx.rotate(t*6)
      for(let j=0;j<5;j++) {
        oval(3,12,5,8,steel[0],steel[2],1)
        ctx.rotate(Math.PI*.4)
      }
    })
    for(const r of [10,16]) dot(0,0,r,null,'#253c44aa',1)
    for(let i=0;i<4;i++) {
      ctx.rotate(Math.PI*.5)
      line([0,5,0,21],darkSteel[1],1.2)
      dot(0,23,1.3,steel[0],ink,.8)
    }
    dot(0,0,5,gold[1])
  })
}

function ductSegment() {
  pipe([...iso(.07,.5,.32),...iso(.91,.5,.32)],15)
  for(const x of [.11,.43,.89]) face(x,.5,.32,-1,()=>{
    dot(0,0,16,null,ink,4)
    dot(0,0,16,null,steel[0],1.5)
  })
  face(.91,.5,.32,-1,()=>{
    dot(0,0,12,darkSteel[2])
    dot(0,0,9,ink)
  })
}

// Leave the belt and its cargo in the same local coordinates after rotation.
function rollerBelt(s,o,era) {
  const id=conveyorLine(s,o)
  const l=id&&s.lines.find(line=>line.id===id)
  const moving=o===packingBelt(s,l)
  const stroke=l?l.packing:s.packing
  const frame=era<2?green:enamelBlue
  for(const x of [.22,1.72]) for(const y of [.16,.83]) turnedDrum(x,y,0,5,18,darkSteel,3)
  block(.05,.13,.24,1.9,.75,.12,frame)
  for(let i=0;i<9;i++) {
    const x=.14+i*.215
    pipe([...iso(x,.14,.42),...iso(x,.86,.42)],4)
    face(x,.86,.42,1,()=>{
      dot(0,0,4.7,frame[1],ink,1)
      if(moving) ctx.rotate(stroke*12)
      line([-2,0,2,0],ink,1.4)
    })
  }
  if(moving) {
    const x=.33+1.34*stroke,product=l?.product??dispatchLot(s)?.product??s.product
    if(stroke>.68) packingPiece(product,x,.5,.56,motionTime(s))
    else blankPair(product,x,.5,.55,13)
  }
}

function warningStripes(x,y,count) {
  rect(x,y,count*6+2,7,gold[1],ink,1,1)
  for(let i=0;i<count;i++) {
    const u=x+i*6
    poly([u+1,y+6,u+4,y+1,u+7,y+1,u+4,y+6],ink,null)
  }
}

function gantryFrame(era,color,layer) {
  const enclosed=era>=2
  const [left,right]=gantryPosts
  for(const x of gantryPosts) {
    if(x<1?layer==='front':layer==='rear') continue
    const frame=era===0?darkSteel:color
    pipe([...iso(x,gantryFoot-gantrySpread,.17),...iso(x,gantryFoot+gantrySpread,.17)],3.3)
    for(const side of [-1,1]) {
      face(x,gantryFoot,0,-1,()=>{
        const a=side*gantrySpread*unit
        const b=(gantryFoot-gantryBeam)*unit+(enclosed?a*.38:a*.07)
        const brace=[a,-8,b,-150]
        line(brace,ink,8)
        line(brace,frame[1],5.5)
        line([a-1,-9,b-1,-147],frame[0],1.3)
        if(era===0) for(let j=1;j<12;j++) dot(a+(b-a)*j/12,-8-j*11.8,1.1,steel[0],ink,.6)
        rect(a-5,-11,10,6,frame[2],ink,1,1)
        dot(a,-5,4.7,darkSteel[2],ink,1)
        dot(a,-5,2.4,steel[1],ink,1)
      })
    }
    const r=enclosed?8:4
    face(x,gantryFoot,0,-1,()=>{
      ctx.transform(gantrySpread/.37,0,(gantryBeam-gantryFoot)/3.13,1,0,0)
      const cross=[-17,-14,16,-39,-13,-64,10,-89,-r-3,-114,r,-140]
      line(cross,ink,4)
      line(cross,frame[0],1.8)
      for(let j=0;j<5;j++) {
        const d=17-j*(enclosed?1.8:2.9)
        const h=-14-j*25
        line([-d,h,d,h],ink,4)
        line([-d,h,d,h],frame[1],2)
        for(const u of [-d,d]) dot(u,h,2.1,steel[1],ink,.85)
      }
      poly([-r-2,-139,-r-5,-157,r+5,-157,r+2,-139],frame[1],ink,1.2)
      warningStripes(-7,-155,2)
      for(const u of [-4,4]) dot(u,-143,1.4,steel[0],ink,.85)
    })
  }
  if(layer==='rear') return
  face(left-.12,gantryBeam,3.28,1,()=>{
    ctx.scale((right-left+.24)*unit/94,1)
    if(enclosed) {
      rect(0,-2,94,15,gradient(0,-2,0,13,color[0],color[1],color[2]),ink,1.4,2)
      line([4,1,87,1],color[0],1.1)
      for(const x of [3,65]) warningStripes(x,3,4)
      for(const x of [30,39,48,57]) dot(x,7,1.4,steel[0],ink,.85)
    } else for(let j=0;j<7;j++) {
      const x=1+j*13
      const brace=[x,13,x+6,0,x+12,13]
      line(brace,ink,4.5)
      line(brace,color[1],2.35)
      dot(x+6,0,2.1,steel[0],ink,.9)
    }
    for(const y of [0,14]) {
      rect(-1,y-2,96,4,color[1],ink,1.25,1)
      line([1,y-1,92,y-1],color[0],1)
    }
  })
  if(era===0) pipe([...iso(left,gantryBeam,3.3),...iso(left,gantryBeam,3.43),...iso(right,gantryBeam,3.43),...iso(right,gantryBeam,3.3)],1.2)
  if(era>=2) {
    face(right,gantryFoot,.98,-1,()=>{
      rect(-4,-9,10,20,darkSteel[2],ink,1,2)
      for(const v of [-5,1,7]) dot(1,v,2.05,v<0?red[1]:steel[0],ink,.9)
    })
  }
}

function drawGantry(s,o,layer) {
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    if(Math.max(o.w,o.d)===3) return rollerGantry(s,o,layer)
    portalCrane(s,machineEra(o),o,layer)
  })
}

// Floor plates lie flush with the aisle. Both uprights start behind the fork sweep.
function rollerFrame(era,layer) {
  const paint=[gold,brick,gold,enamelMint][era]
  const beam=(a,b,w)=>{
    const segment=[...iso(...a),...iso(...b)]
    line(segment,ink,w+2)
    line(segment,paint[1],w)
    line(segment.map((v,i)=>i%2?v-w*.25:v),paint[0],.85)
  }
  const site=craneSite()
  for(const post of gantrySupports(site)) {
    const x=post.x-site.x,y=post.y-site.y
    if(x<1?layer==='front':layer==='rear') continue
    block(x-.17,0,0,.34,1,.038,steel,ink,1)
    block(x-.14,.01,.04,.28,.16,.13,darkSteel)
    for(const v of [.07,.91]) for(const u of [-.11,.11]) dot(...iso(x+u,v,.055),1.25,steel[2],ink,.6)
    block(x-.095,y-.08,.15,.19,.16,2.64,paint)
    face(x-.095,y+.08,.98,1,()=>{
      for(let i=0;i<5;i++) poly([0,i*7,9,i*7-4,9,i*7,0,i*7+4],ink,null)
    })
    beam([x,y,.97],[x,.5,2.75],5)
    beam([x,y,1.9],[x<1?1.18:1.82,.5,2.8],4)
    block(x-.14,0,2.59,.28,.63,.22,darkSteel)
  }
  if(layer==='rear') return
  block(.01,.36,2.8,2.98,.28,.22,paint)
  block(0,.33,3.02,3,.34,.05,darkSteel)
  for(const x of [.24,2.76]) {
    beam([x,.5,3.05],[1.5,2.27,3.05],4)
    for(const d of [-.07,.07]) dot(...iso(x+d,.65,2.91),1.35,steel[0],ink,.75)
    if(era>=2) face(x-.16,.645,3,1,()=>warningStripes(0,0,3))
  }
  block(1.38,.05,2.66,.24,4.14,.33,paint)
  block(1.34,.04,2.61,.32,4.16,.055,darkSteel)
  block(1.35,.04,2.99,.3,4.16,.06,paint)
  for(let i=0;i<12;i++) for(const z of [2.74,2.92]) dot(...iso(1.63,.19+i*.34,z),1,steel[0],ink,.5)
  for(const y of [.05,4.08]) {
    block(1.33,y,2.57,.34,.12,.48,darkSteel)
    dot(...iso(1.68,y,2.89),2.6,red[1],ink,1)
  }
  for(let j=0;j<5;j++) {
    const y=3.31+j*.14
    poly([...iso(1.63,y,2.67),...iso(1.63,y+.13,2.97),...iso(1.63,y+.2,2.97),...iso(1.63,y+.07,2.67)],ink,null)
  }
  for(let i=0;i<=5;i++) {
    const y=.24+i*.71
    pipe([...iso(1.39,y,3.04),...iso(1.39,y,3.16)],1)
    if(i) line([...iso(1.39,y-.71,3.16),...iso(1.39,y,3.16)],ink,1.2)
  }
}

// The pallet clears the tailgate before the trolley starts crossing the bed.
const rollerClear=.62
const craneReturn=new WeakMap()
function rollerGantry(s,o,layer) {
  const era=machineEra(o)
  const frame=side=>cached('rollers:'+era+side,-132,-184,275,305,()=>rollerFrame(era,side),2)
  if(layer!=='front') frame('rear')
  if(layer==='rear') return

  // Return empty, grip at the existing ownership boundary, lift clear, then lower behind the cab.
  const active=s.lift.hoist&&hoisting(s,o)&&s.objects.includes(o)
  const p=active?s.lift.progress:0
  const ease=(a,b,t=p)=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(t-a)/(b-a))))
  const model=loadingTruck(s),platform=shippingDeck(model)
  const {deck,scale,rail}=platform
  const start=palletStand.y-trolleyStand[1],tail=rearStop-trolleyStand[1]
  const length=(deck[4]-deck[0])*scale/dx
  const used=active?loadingList(s).n/truckLimit(s):0
  const end=tail+length*(5-2*Math.min(2,Math.floor(used*3)))/6

  // The return stroke must never reserve another load or hold the departing truck.
  if(active&&p>=.87) craneReturn.set(o,{end,at:motionTime(s)+(1-p)*directSeconds})
  const last=craneReturn.get(o)
  const elapsed=last?motionTime(s)-last.at:1
  const rest=1.85
  const from=last?last.end+(rest-last.end)*ease(.18,.55,elapsed):rest
  const y=start+(from-start)*(1-ease(0,.35))+(end-start)*ease(rollerClear,.87)
  const n=active&&onHook(s)?loadingUnits(s):0
  const height=truckDeckHeight(model)+.08
  const drop=p>=.87?ease(.87,1):1-ease(0,.18,elapsed)
  const z=1.42-(1.42-height)*drop-(1.42-.34)*(ease(.35,.5)-ease(.5,rollerClear))
  const x=1.5
  ctx.save()

  // The suspended load passes behind the cab before it starts descending.
  if(y>=tail&&(active||elapsed<.55)) {
    const before=ctx.getTransform()
    ctx.translate(...iso(x,tail))
    ctx.scale(-1,1)
    alignShippingDeck(model,platform,true)

    // Let the hook straddle the tailgate while entering the bed from the rollers.
    clipBed([rail[0]-dx/scale,rail[1],...rail])
    ctx.setTransform(before)
  }
  if(n) {
    const lot=liftCargoLot(s)
    pallet(x-.385,y-.385,z,n,lot.product,finalLiftPallet(s,lot,n),lot.modelKey)
  }
  const grip=z+.87,spread=.465-.065*(ease(.42,.5)-ease(.95,1))
  for(const side of [-1,1]) {
    const u=x+side*spread
    for(const d of [-.18,.18]) {
      line([...iso(x+side*.12,y+d*.6,2.45),...iso(u,y+d,grip)],ink,1.45)
      const claw=[...iso(u,y+d,grip),...iso(u,y+d,z),...iso(u-side*.09,y+d,z)]
      line(claw,ink,3.2)
      line(claw,gold[2],1.6)
    }
    block(u-.032,y-.226,grip,.064,.452,.07,gold,ink,1)
  }
  for(const d of [-.17,.17]) pipe([...iso(x-spread,y+d,grip+.03),...iso(x+spread,y+d,grip+.03)],1.45)
  ctx.restore()
  block(x-.23,y-.21,2.43,.46,.42,.18,enamelMint)
  block(x+.15,y-.21,2.55,.09,.42,.29,enamelMint)
  for(const d of [-.126,.126]) {
    const wheel=iso(x+.25,y+d,2.73)
    dot(...wheel,4,darkSteel[2],ink,1)
    dot(...wheel,2,steel[1],ink,.7)
  }
  dot(...iso(x+.23,y+.14,2.52),2.4,n?'#66ffa7':gold[1],ink,.9)

  // The moving trolley, cables and grab all run behind the visible face of the beam.
  frame('front')
}
function portalCrane(s,era,o,layer) {
  const color=[gold,brick,gold,enamelMint][era]
  cached('gantry'+era+layer,-72,-177,168,270,()=>gantryFrame(era,color,layer))
  if(layer==='rear') return

  // Extend the carriage to the rollers or the fork tips, then lower the actual pallet onto the bed.
  const {hoist,progress}=s.lift
  const active=hoist&&hoisting(s,o)&&s.objects.includes(o)
  const direct=hoist==='direct'
  const phase=active?(direct?progress:Math.max(0,(progress-.8)*5)):0
  const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)))
  const reach=ease(phase*4)-ease((phase-.62)*4)
  const [to]=shippingBay(s)
  const center=active?to-o.x:.9
  const x=center+reach*((direct?palletStand.x-o.x-.025:0)-center)
  const y=gantryBeam+reach*((direct?palletStand.y-.025:liftLane)-o.y-gantryBeam)
  const n=active&&onHook(s)?loadingUnits(s):0
  const pick=ease((phase-.3)*5)-ease((phase-.5)*8)
  const bed=active?truckDeckHeight(loadingTruck(s)):0
  const z=1.86+pick*((direct?.34:.67)-1.86)+ease((phase-.86)/.14)*(bed+.07-1.86)
  if(reach>0) {
    pipe([...iso(x,gantryBeam,3.18),...iso(x,y,3.18)],6)
    pipe([...iso(x,gantryBeam,3.25),...iso(x,y,3.25)],2)
  }
  if(n) {
    const lot=liftCargoLot(s)
    pallet(x-.385,y-.385,z,n,lot.product,finalLiftPallet(s,lot,n),lot.modelKey)
    for(const a of [-.38,.38]) line([...iso(x+a,y,z),...iso(x,y,z+.9)],ink,1.4)
  }
  at(x,y,3.13,()=>{
    const h=(3.13-z-.9)*unit
    for(const u of [-5,5]) {
      line([u,0,u,h],ink,era<2?1.8:2.5)
      if(era<2) for(let y=7;y<h-2;y+=5) oval(u,y,1.65,3,null,ink,1.2)
      else line([u-.5,1,u-.5,h],steel[1],.9)
    }
    face(0,0,0,1,()=>{
      rect(-14,-10,28,17,gradient(0,-10,0,7,steel[1],darkSteel[2]),ink,1.5,4)
      for(const u of [-8,8]) {
        dot(u,-2,4.5,steel[0],ink,1.35)
        dot(u,-2,2.25,darkSteel[1],ink,.8)
      }
      if(era===3) {
        rect(-3,-17,6,8,'#ffb521',ink,1.2,2)
        if(Math.sin(motionTime(s)*4)>0) dot(0,-14,5,'#ffbd4263',null)
      }
    })
    local(0,h,()=>{
      rect(-8,-3,16,15,color[1],ink,1.25,4)
      dot(0,2,5,steel[1],ink,1.1)
      dot(0,2,2,ink,null)
      warningStripes(-7,5,2)
      ctx.beginPath()
      ctx.moveTo(0,12)
      ctx.lineTo(0,15)
      ctx.bezierCurveTo(-11,21,6,29,6,17)
      paint(null,ink,5)
      paint(null,steel[1],2.5)
      line([0,15,6,20],ink,1)
    })
  })
}

// Draw lunch after the cached bench so steam and the circling fly stay in motion.
function lunchTray(t,tier) {
  oval(0,0,12,6,'#4435316b',null)
  oval(0,-2,12,6,'#fff5d6',ink,1.1)
  oval(0,-3,9,4,['#a89c83','#cf8c36','#974225'][tier],'#567478',.9)
  if(tier===0) {
    dot(-2,-3,1.4,'#759b43',ink,.65)
    local(8*Math.cos(t*4),-12+Math.sin(t*6)*4,()=>{
      for(const x of [-1,1]) oval(x,-1,1,1.6,'#f3ffff',ink,.55)
      dot(0,0,1.2,ink,null)
    })
  } else if(tier===1) {
    for(const x of [-4,3]) {
      oval(x,-4,4,2.5,'#fff9dc','#976023',.6)
      dot(x,-5,1.5,'#ffa800',null)
    }
  } else {
    oval(-2,-5,6,3,'#bc5a28','#692b23',1)
    for(const x of [-5,-2,1]) line([x,-6,x+2,-4],'#efab78',1.2)
    for(const y of [-6,-3]) dot(5,y,1.6,'#7bae32',ink,.7)
  }
  for(let i=0;i<3;i++) {
    const f=(t*.7+i/3)%1
    dot(-2+Math.sin(f*7+i)*3,-8-f*13,1+f,'rgba(255,255,255,'+(.8-f*.8)+')',null)
  }
}

function departmentSprite(s,o) {
  const {type}=o
  if(['well','treatment','filter'].includes(type)) return waterDevice(s,o)
  if(isFinisher(type)) return drawFinishCell(s,o)
  if(Object.hasOwn(industryStations,type)) return industryStation(o)
  const era=machineEra(o)
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    if(type==='conveyor') return rollerBelt(s,o,era)
    if(type==='fan') return ventilator(o.buildUntil>s.time?0:motionTime(s),era)
    cached('workshop-'+type+era,-48,-105,142,188,()=>{
      if(type==='duct') ductSegment()
      if(type==='gen') backupGenerator(era)
      if(type==='seat') breakBench(era)
      if(type==='store'||type==='spares') supplyRack(type,era)
    },2.2)
    if(type==='seat'&&!(o.buildUntil>s.time)) {
      const tier=s.dinner?.month===s.month?s.dinner.tier:activePact(s)?.meal?1:null
      if(tier!==null) at(.34,.55,.44,()=>lunchTray(motionTime(s),tier))
    }
  })
}
