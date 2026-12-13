'use strict'

let overlay='Keine'
let rackTarget
const portraits=new Map()
function portrait(id,serial) {
  const variant=serial<9?0:1+serial%6
  const key=id*10+variant
  if(!portraits.has(key)) {
    const target=ctx
    const picture=document.createElement('canvas')
    picture.width=146
    picture.height=160
    setup(picture.getContext('2d'))
    ctx.translate(74,320)
    ctx.scale(4.5,4.5)
    person(id,0,0,.4,id%2===0?-1:1,'idle',0,0,0,variant)
    portraits.set(key,picture.toDataURL())
    setup(target)
  }
  return portraits.get(key)
}

function tileUnderPointer() {
  return unproject(...screenToMap(pointer.x,pointer.y)).map(Math.floor)
}
function beginConstruction(type) {
  if(!floorPlan&&['tree','pane','gate','wall'].includes(type)) startPlanner()
  if(floorPlan) {
    clearPlanTool()
    floorPlan.folded=false
    floorPlan.layer=sourceLayer(type)
  }
  if(!inDistrictView(6,5,0)&&type!=='hall'&&type!=='road') showSite(0)
  if(type==='duct') type='fan'
  beginProject(type)
  activeGroup=''
  placementError=''
  building=type
  if(type==='buffer') rackTarget=paceSetter(state)
}
function proposal() {
  const end=tileUnderPointer()
  if(floorPlan?.target) return moveProposal(end)
  const plan=layout(worksite(),building,drag?.start||end,end)
  if(building==='buffer'&&!plan.issue) {
    const rack=plan.cells[0]
    rack.station=rackDestination(worksite(),rack,rackTarget)?.id
  }
  return plan
}
function buildHint() {
  if(project) {
    const quote=projectPreview(project.positions.length<2)
    return quote.issue||buildables[building][0]+' · '+sizeLabel(building,state.rot)+' · '+mark(quote.cost)
  }
  if(pointer.x<0) {
    if(building==='plot') return 'Grundstück anklicken · Kaufpreis '+mark(plotPrice(state))
    if(building==='door') return 'Durchgang bauen'
    const [label,price]=buildables[building]
    return label+' · '+mark(price)+' · '+(strokes.includes(building)?'Ziehen zum Bauen':'Zum Bauen antippen')
  }
  if (building==='plot') return 'Grundstück anklicken · Kaufpreis '+mark(plotPrice(state))+' · Esc beendet'
  if (building==='door') return 'Freien Durchgang anklicken · Esc beendet'
  const {cost,cells,issue}=proposal()
  if(building==='buffer') {
    const q=queueMap(state).queues[cells[0].station]
    const hint=issue||(q?'Vor '+q.name+' · +'+rackSize+' Plätze':'Kein Anschluss in vier Schritten')
    return 'Zwischenlager · '+mark(cost)+' · '+hint+' · Grün für '+stages[rackTarget].name
  }
  return buildables[building][0]+' × '+cells.length+' · '+(issue||mark(cost))+
    (strokes.includes(building)?' · Ziehen zum Bauen':' · Drehen mit Rechtsklick, R oder Leertaste')+' · Esc beendet'
}
function place(plan) {
  if(project) return pinProject()
  if(floorPlan) return planPlacement(plan)
  placementError=plan?.issue||''
  if (building==='door') {
    if (pointer.over?.id.startsWith('door')&&buildDoor(state,+pointer.over.id.slice(4))) building=false
  } else if (building==='plot') {
    const i=plotAt(...tileUnderPointer())
    if(i>=0&&!state.parcels.includes(i)) {
      buyPlot(state,i)
      if(state.parcels.includes(i)) building=false
    }
  } else if(!plan.issue) {
    // A continuous build stroke gets one price at the end of the drag.
    buildRow(state,plan.cells)
    if(!strokes.includes(building)) {
      building=false
      selected=state.objects.at(-1)
      openPanel('object')
    }
  }
}

function plotPreview(s) {
  if(project) return
  if (building==='plot') {
    const hover=pointer.x>=0?plotAt(...tileUnderPointer()):-1
    plots.forEach(([x,y,w,d],i)=>{
      if(s.parcels.includes(i)) return
      tile(x,y,.02,w,d,hover===i?'#fff5679c':'#56ebbc6a','#ffe581',3)
      if(hover===i&&!pointer.touch&&!drag) neonPlot(x,y,w,d)
      if(floorPlan) parcelLabel(s,i)
    })
  } else {
    if(pointer.x<0) return
    const {cells,issue}=proposal()
    for(const o of cells) {
      tile(o.x,o.y,.08,o.w,o.d,issue?'#ff473fb0':'#44efc8b0',ink,2)
      if(!issue&&!strokes.includes(o.type)) {
        ctx.save()
        ctx.globalAlpha=.72
        paintBuildSample(s,o)
        ctx.restore()
      }
      if(!issue&&o.type==='buffer') {
        const target=queueMap(s).queues[o.station]
        if(target) drawRackLink(s,o,target)
        else tile(o.x,o.y,.09,1,1,'#ffb139cc',ink,2)
      }
      if(!issue&&['press','bench'].includes(o.type)) {
        const points=workSpots(mapOf(s),o,new Set(stationPoints(s).map(a=>cell(...a))))
        for(const [x,y] of points.slice(0,2)) tile(x,y,.1,1,1,'#ffe045bd','#7a5524',2)
      }
    }
  }
}

const yardSurfaces=['path','road','hall','dock']
function infrastructure(s) {
  // Adjacent hall tiles share a wall. Index them once instead of searching the whole yard per edge.
  const hall=new Set()
  for(const o of s.objects) if(o.type==='hall') hall.add(cell(o.x,o.y))
  const connected=(x,y)=>x>=0&&x<13&&y>=0&&y<10||hall.has(cell(x,y))
  for(const [i,o] of s.objects.entries()) {
    const {x,y,w,d,type}=o
    if(!yardSurfaces.includes(type)||!inDistrictView(x+w/2,y+d/2,145)) continue
    const busy=o.buildUntil>s.time
    if(busy) assemblePart(type==='hall'?{...o,height:1.52}:o,assemblyProgress(s,o),()=>paintPaving(s,o,connected))
    else paintPaving(s,o,connected)
    hitBox('obj:'+i,x+w/2,y+d/2,-.4,65,41,buildables[type][0],busy?workDetails(s,o):'Verkauf · '+mark(valueOf(s,o)))
  }
}

function paintPaving(s,o,connected) {
  const {x,y,w,d,type}=o
  tile(x,y,.005,w,d,{path:'#f1ba52',road:'#636574',hall:'#fae9bb',dock:'#7c8f99'}[type])
  if(type==='dock') {
    block(x,y,0,w,d,.18,steel)
    for(let j=0;j<10;j++) tile(x+j*.2,y+.8,.19,.2,.2,j%2?'#fabe24':ink,null)
    for(const i of [0,1.9]) block(x+i,y,0,.1,.1,1.88,darkSteel)
    block(x,y,1.88,2,.15,.25,green)
    at(x+1,y,2,()=>dot(0,0,6,dockReady(s,o)?'#88db42':'#ef4927'))
  }
  if(type==='road') tile(x+(o.rot?.46:.1),y+(o.rot?.1:.46),.015,o.rot?.08:.52,o.rot?.52:.08,'#fffcbf',null)
  if(type==='hall') {
    const era=shopEra({month:o.age??0})
    if(!connected(x-1,y)) wall(x,y,1,-1,1.52,false,era)
    if(!connected(x,y-1)) wall(x,y,1,1,1.52,false,era)
  }
}

function equipment(s,i,o) {
    const {x,y,w,d,type}=o
    if (o.raised||yardSurfaces.includes(type)) return
    const u=x+w/2, v=y+d/2
    if(i>=0&&o.buildUntil>s.time&&o===s.objects[i]) {
      assemblePart(o,assemblyProgress(s,o),()=>equipment(s,-1,o))
      hitBox('obj:'+i,u,v,-.3,Math.max(70,(w+d)*34),planHeight(o)*unit+38,buildables[type][0],workDetails(s,o))
      return
    }
    shade(x,y,w,d)
    const l=o.lineId&&s.lines.find(it=>it.id===o.lineId)
    switch(type) {
      case 'buffer': {
        rackSprite(s,o,'obj:'+i)
        if(i<0) return
        const q=queueMap(s).links.get(o)?.queue
        hitBox('obj:'+i,u,v,-.3,76,108,'Zwischenlager · '+rackLoad(s,o)+' / '+rackSize,
          q?'Vor '+q.name+' · insgesamt '+queueStock(s,q.id)+' / '+q.limit:'Anschluss fehlt')
        return
      }
      case 'press':
        drawPress({...o,...(l?{...l,buffer:l.parts}:{state:'Unbesetzt',phase:0,buffer:0})},motionTime(s),false,l?.product)
        if(l) tooling({...l,x,y},l.product,motionTime(s))
        break
      case 'bench':
        drawTable(o)
        if(l?.packed) {
          if(l.packing>.68) goods(l.product,u,v,.88,motionTime(s))
          else blankPair(l.product,u,v,.88,13)
        }
        if(l?.remaining&&l.done) at(u+.33,v,.88,()=>printedCarton(l.product,l.done))
        break
      case 'kit': case 'aed': case 'extinguisher':
        at(u,v,0,()=>drawSafetyGear(type,o.rot))
        break
      case 'transformer': transformer(o);break
      case 'stack':
        chimney(u,v,0,motionTime(s),year({month:o.age??0}),i>=0&&!floorPlan&&s.fumes>0)
        break
      case 'tree': districtTree(x+.5,y+.5,152,factoryWeather(s).season);break
      case 'pane': case 'gate': drawOpening(o);break
      case 'wall': wall(x,y,1,o.rot?-1:1,1.88,false);break
      case 'fence': fence(x,y+railOffset(o),o.rot?-1:1);break
      default:
        departmentSprite(s,o)
        if(departments[type]) machinePatina(o,motionTime(s))
    }
    if(i<0) return
    const machine=type==='press'||departments[type]
    const hit=hitBox('obj:'+i,u,v,-.3,machine?120:70,type==='press'?176:machine?142:72,buildables[type][0],
      l?l.state:o.status||'Verkauf · '+mark(valueOf(s,o)))
    if(type==='bench') hit.bench=o
    if(machine) machineGauges(s,o,u,v,type==='press'?2.95:2.24,hit)
}

// The inspector, briefcase and click target travel together through the furniture.
function visitingInspector(s,enqueue,benches) {
  if(!s.lastAudit||s.time-s.lastAudit.time>=19) return
  const age=motionSeconds(s.time-s.lastAudit.time)
  const x=6.6,y=Math.max(3,13-age)
  enqueue(walkingDepth(x,y,benches),()=>{
    person(8,x,y,motionTime(s),1,age<10?'walk':'talk',age*6)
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
  if (s.strike) {
    at(7.5,14,1.9,()=>{
      rect(-62,-20,124,36,'#fffce4')
      ctx.fillStyle='#be3126'
      ctx.font='bold 23px Impact, sans-serif'
      ctx.textAlign='center'
      ctx.fillText(tr('STREIK'),0,7,114)
    })
  }
}

// The foreground spotlight uses exactly the route painted under the cart this frame.
let cartTrail=[]

// Floor markings are part of the ground, below vehicles, machinery and staff.
function floorMarkings(s) {
  const overlay=visibleLayer()

  // The left palettes preview accessible land, busy stations and buffer locations.
  if(activeGroup==='hall') {
    for(const [x,y,w,d] of [[-6,-1,22,16],...s.parcels.map(i=>plots[i])]) {
      tile(x,y,.01,w,d,'#62e3cd25','#116653',4)
      for(let a=1;a<w;a++) line([...iso(x+a,y),...iso(x+a,y+d)],'#0c735866',1)
      for(let b=1;b<d;b++) line([...iso(x,y+b),...iso(x+w,y+b)],'#0c735866',1)
    }
  }
  if(overlay==='Wartung') for(const o of s.objects) {
    if(toolGroups.machines.includes(o.type)) tile(o.x,o.y,.08,o.w,o.d,null,o.health<40?'#e4351f':'#28c46d',5)
  }
  if(activeGroup==='cargo') {
    drawRackSites(s,paceSetter(s))
    for(const o of s.objects) if(toolGroups.cargo.includes(o.type)) tile(o.x,o.y,.08,o.w,o.d,null,'#007775',5)
  }
  if(overlay==='Verkehr') {
    const c=s.cart
    cartTrail=route(s,c.next||[c.x,c.y],cartTarget(s))
    for(const [x,y] of cartTrail) tile(x,y,.06,1,1,'#4bdfc595','#007775')
    for(const w of s.workers) {
      const a=w.agent
      if(a?.wait) tile(a.x,a.y,.07,1,1,a.wait>.55?'#e737249f':'#e3902f82')
    }
    if(s.chatting) tile(5,5,.06,1,1,'#e22a23c5')
  }
  if(overlay==='Wartung') for(const p of s.presses) tile(p.x,p.y,.1,2,2,null,p.health<40?'#e4351f':'#28c46d',5)
  if(overlay==='Gefahren'||building==='fence') {
    tile(4,10,.05,8,1,'#ffb12270','#ff5811',3)
    for(const row of [9,11]) tile(4,row,.06,8,1,'#45e88e38','#1a9968',2)
  }
  if(overlay==='Verkehr'||overlay==='Gefahren') {
    const points=s.lift.route?.points||[[liftRamp(s),liftLane],[liftBay,liftLane]]
    const aisle=s.lift.route&&s.lift.load?[...points].reverse():points
    const trail=[...aisle,...pickupCurve,[forkStop,handoverLane]].flatMap(([x,y])=>iso(x,y,.06))
    line(trail,'#52382599',7)
    line(trail,s.lift.blocked?'#ff6436':'#ffce38',4)
  }
  if(overlay==='Hitze'||overlay==='Abluft') airOverlay(s,overlay==='Hitze')
  if(overlay==='Abluft'||building==='fan'||building==='duct'||building==='stack') {
    const {sources,leaks,fans}=exhaustMap(s)
    for(const p of sources) tile(p.x,p.y,.1,p.w??2,p.d??2,null,leaks.includes(p)?'#d84126':'#5adc42',5)
    for(const f of fans) tile(f.x,f.y,.1,1,1,null,'#5adc42',4)
  }
  if(toolView&&!building&&(activeGroup||toolView.key==='overlays')) drawToolPreview(s,toolView)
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

function supplyRack(type,era) {
  const spares=type==='spares'
  const color=era>1?enamelBlue:wood
  const gap=spares?.62:.78
  rackUprights(2,gap*2,false,color)
  for(let i=0;i<2;i++) {
    const z=.16+i*gap
    rackShelf(2,z-.08,color)
    if(!spares) {
      crate(.14,.13,z,.68)
      if(!i) crate(1.05,.14,z,.68)
      else for(const x of [1.18,1.59]) {
        turnedDrum(x,.54,z,12,26,steel)
        for(const h of [.11,.43]) at(x,.54,z+h,()=>oval(0,0,12,6,null,darkSteel[2],1.3))
        at(x,.54,z+.56,()=>oval(-4,0,3.8,2,darkSteel[1],ink,1))
      }
    } else if(!i) {
      for(let j=0;j<4;j++) {
        const x=.36+j*.42
        stationRotor(x,.53,z+.23,11,j,1,j%2?steel[0]:gold[1])
      }
    } else {
      block(.16,.27,z,.68,.5,.31,red)
      face(.16,.77,z+.31,1,()=>{
        line([1,5,31,5],ink,1.5)
        for(const u of [5,23]) rect(u,3,4,7,gold[1],ink,.85,1)
      })
      pipe([...iso(.32,.54,z+.32),...iso(.32,.54,z+.43),...iso(.62,.54,z+.43),...iso(.62,.54,z+.32)],1.2)
      for(const x of [1.15,1.58]) {
        turnedDrum(x,.51,z,9,13,enamelMint)
        turnedDrum(x,.51,z+.27,5,6,steel)
      }
    }
  }
  rackUprights(2,gap*2,true,color)
  if(spares) for(let j=0;j<3;j++) {
    const x=.34+j*.16
    face(x,.5,1.45,-1,()=>dot(0,0,10,null,darkSteel[2],4))
  }
}

function breakBench(era) {
  const slat=era<2?wood:enamelMint
  for(const x of [.22,1.76]) {
    face(x,.81,0,-1,()=>{
      const frame=[-2,0,2,-17,27,-17,34,-38,27,-17,31,0]
      line(frame,ink,6)
      line(frame,darkSteel[0],2.7)
      line([-4,0,2,0],ink,3)
      line([29,0,34,0],ink,3)
    })
  }
  for(let i=0;i<3;i++) {
    block(.03,.22+.22*i,.36,1.94,.19,.075,slat)
    if(i===2) continue
    block(.03,.21-.1*i,.49+i*.21,1.94,.06,.18,slat)
    for(const x of [.23,1.75]) at(x,.27-.1*i,.58+i*.21,()=>dot(0,0,1.4,steel[0],ink,.8))
  }
}

function backupGenerator(era) {
  block(.06,.08,0,.88,.84,.13,darkSteel)
  for(const y of [.12,.88]) {
    pipe([...iso(.13,y,.11),...iso(.13,y,.87),...iso(.87,y,.87),...iso(.87,y,.11)],2)
  }
  pipe([...iso(.36,.34,.22),...iso(.36,.34,1.13),...iso(.53,.34,1.13)],3)
  pipe([...iso(.42,.34,.39),...iso(.42,.87,.39)],12)
  stationRotor(.41,.89,.4,13,0,1,darkSteel[0])
  const color=era<2?gold:enamelMint
  pipe([...iso(.26,.51,.77),...iso(.72,.51,.77)],10)
  turnedDrum(.55,.53,.98,5,3,red)
  face(.87,.75,.72,-1,()=>{
    rect(0,0,26,26,color[1],ink,1.4,4)
    if(era<2) stationDial(12,10,7,.8)
    else {
      rect(4,4,18,11,ink,null,0,1.5)
      for(let i=0;i<4;i++) rect(7+i*3,7,2,5,'#87f0ad',null)
    }
    for(const x of [6,13,20]) dot(x,21,2.1,x===20?red[1]:steel[0],ink,.9)
  })
  face(.22,.86,.86,1,()=>rect(0,0,27,6,color[1],ink,1.1,2))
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
  const moving=o===packingBelt(s)
  const frame=era<2?green:enamelBlue
  for(const x of [.22,1.72]) for(const y of [.16,.83]) turnedDrum(x,y,0,5,18,darkSteel,3)
  block(.05,.13,.24,1.9,.75,.12,frame)
  for(let i=0;i<9;i++) {
    const x=.14+i*.215
    pipe([...iso(x,.14,.42),...iso(x,.86,.42)],4)
    face(x,.86,.42,1,()=>{
      dot(0,0,4.7,frame[1],ink,1)
      if(moving) ctx.rotate(s.packing*12)
      line([-2,0,2,0],ink,1.4)
    })
  }
  if(moving) {
    const x=.33+1.34*s.packing
    if(s.packing>.68) goods(s.product,x,.5,.56,motionTime(s))
    else blankPair(s.product,x,.5,.55,13)
  }
}

function portalCrane(s,era) {
  const color=era<2?gold:enamelMint
  for(const x of [.14,1.86]) {
    for(const y of [.12,.86]) {
      const bottom=iso(x,y,.13),top=iso(x,.49,1.93)
      turnedDrum(x,y,0,7,6,darkSteel)
      line([...bottom,...top],ink,8)
      line([...bottom,...top],color[1],5)
      line([...bottom,...top],color[0],1.5)
    }
    for(const z of [.38,.9,1.43]) {
      const d=(1.95-z)*.2
      pipe([...iso(x,.49-d,z),...iso(x,.49+d,z)],1.4)
    }
  }
  face(.04,.51,2.16,1,()=>{
    rect(0,0,92,16,color[1],ink,1.6,3)
    for(let i=0;i<7;i++) {
      const x=2+i*12.5
      poly([x,3,x+11,3,x+5.5,12],color[2],ink,1)
    }
  })
  pipe([...iso(.04,.5,2.14),...iso(1.96,.5,2.14)],1.8)
  const p=s.lift.progress
  at(.54+.92*p,.56,2,()=>{
    const h=21+28*Math.sin(p*Math.PI)
    line([-4,0,-4,h,4,h,4,0],ink,1.7)
    rect(-12,-10,24,17,gradient(0,-10,0,7,steel[1],darkSteel[2]),ink,1.5,4)
    for(const x of [-6,6]) dot(x,-2,4,steel[0],ink,1.25)
    rect(-8,h,16,10,gold[1],ink,1.4,3)
    for(const x of [-7,-1]) line([x,h+7,x+4,h+2],ink,2.8)
    pipe([0,h+10,0,h+15,4,h+19,8,h+17,9,h+14],1.9)
  })
}

function departmentSprite(s,o) {
  const {type}=o
  if(['well','treatment','filter'].includes(type)) return waterDevice(s,o)
  if(Object.hasOwn(industryStations,type)) return industryStation(o)
  const era=machineEra(o)
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    if(type==='conveyor') return rollerBelt(s,o,era)
    if(type==='crane') return portalCrane(s,era)
    if(type==='fan') return ventilator(o.buildUntil>s.time?0:motionTime(s),era)
    cached('workshop-'+type+era,-48,-94,142,177,()=>{
      if(type==='duct') ductSegment()
      if(type==='gen') backupGenerator(era)
      if(type==='seat') breakBench(era)
      if(type==='store'||type==='spares') supplyRack(type,era)
    })
  })
}
