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
      case 'store':
        block(x,y,0,w,d,1,wood)
        crate(x+.05,y+.04,1,.68)
        break
      case 'kit': case 'aed': case 'extinguisher':
        at(u,v,0,()=>drawSafetyGear(type,o.rot))
        break
      case 'seat':
        block(x,y,0,w,d,.38,wood)
        if(o.rot) block(x,y,.38,.12,d,.49,wood)
        else block(x,y,.38,w,.12,.49,wood)
        break
      case 'duct': block(x+.04,y+.04,0,.92,.92,.45,steel); break
      case 'transformer': transformer(o);break
      case 'gen': block(x,y,0,1,1,.83,gold);break
      case 'fan':
        block(x,y,0,1,1,1.14,steel)
        face(x+.5,y+1,.63,1,()=>{
          dot(0,0,19,ink)
          if(!(o.buildUntil>s.time)) ctx.rotate(motionTime(s)*6)
          for(let j=0;j<4;j++) {
            oval(2,9,5,8,'#d7e8df')
            ctx.rotate(Math.PI/2)
          }
          dot(0,0,4,'#e6be41')
        })
        break
      case 'stack':
        block(x+.13,y+.13,0,.74,.74,2.4,brick)
        block(x+.07,y+.07,2.4,.86,.86,.14,steel)
        tile(x+.17,y+.17,2.54,.66,.66,ink)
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
    const hit=hitBox('obj:'+i,u,v,-.3,machine?120:70,type==='press'?176:machine?142:72,buildables[type][0]+
      (machine?' · Zustand '+Math.ceil(o.health)+' % · Auslastung '+utilization(o)+' %':''),l?l.state:o.status||'Verkauf · '+mark(valueOf(s,o)))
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

// Individual machinery remains identifiable at normal zoom. Its visible stroke comes from real production.
function departmentSprite(s,o) {
  const {type,x,y,w,d}=o
  if(['well','treatment','filter'].includes(type)) return waterDevice(s,o)
  if(Object.hasOwn(industryStations,type)) return industryStation(s,o)
  const working=o.status==='Läuft'
  const variant=Object.keys(departments).indexOf(type)
  const palette=[green,steel,red,gold,darkSteel,[ '#94e5d7','#249d9c','#12686b']][Math.max(0,variant)%6]
  const phase=motionPhase(o.progress||0)
  const z=working?Math.cos(phase*Math.PI*2)*.14:0
  const u=x+w/2,v=y+d/2
  if(type==='conveyor') {
    block(x,y,0,w,d,.38,darkSteel)
    const moving=o===packingBelt(s)
    for(let i=0;i<8;i++) {
      const along=((i+(moving?s.packing:0))%8)*.25
      block(x+(o.rot?.02:along),y+(o.rot?along:.02),.38,o.rot?.96:.17,o.rot?.17:.96,.12,steel)
    }
    if(moving) {
      const along=.33+1.34*s.packing
      const a=x+(o.rot?.5:along),b=y+(o.rot?along:.5)
      if(s.packing>.68) goods(s.product,a,b,.56,motionTime(s))
      else blankPair(s.product,a,b,.55,13)
    }
    return
  }
  if(type==='crane') {
    for(const i of [0,1.77]) block(x+(o.rot?0:i),y+(o.rot?i:0),0,o.rot?w:.21,o.rot?.21:d,1.95,gold)
    block(x,y,1.86,w,d,.29,gold)
    at(u,v,1.92,()=>{
      const h=12+28*Math.sin(s.lift.progress*Math.PI)
      line([-4,0,-4,h,4,h,4,0],ink,2)
      rect(-6,h,12,8,'#f3bf37')
      line([0,h+8,0,h+15,6,h+16,8,h+11],ink,3)
    })
    return
  }
  if(type==='spares') {
    for(const h of [0,.5,1]) {
      block(x,y,h,w,d,.1,wood)
      for(let j=0;j<3;j++) block(x+.15+(o.rot?0:j*.6),y+.15+(o.rot?j*.6:0),h+.1,.44,.44,.33,steel)
    }
    return
  }
  block(x+.05,y+.04,0,w-.1,d-.08,.21,darkSteel)
  block(x+.09,y+.09,.21,w-.18,d-.18,.54,palette)
  block(x+.05,y+.05,.75,w-.1,d-.1,.1,steel)
  const a=o.rot?x+.16:x+.12,b=o.rot?y+.12:y+.15
  if(['stamp','join','mould','recover'].includes(type)) {
    block(a,b,.85,o.rot?.27:.62,o.rot?.62:.27,1,palette)
    block(a,b,1.63,.8,.8,.25,palette)
    block(a+.31,b+.31,1.14+z,.34,.34,.49-z,darkSteel)
    block(a+.255,b+.255,1.05+z,.45,.45,.1,steel)
    if(working&&type==='join') at(a+.5,b+.7,.96,()=>{
      for(let i=0;i<8;i++) {
        const f=(phase*2+i*.13)%1
        line([0,0,(i-4)*6*f,-32*f*(1-f)],i%2?'#fffbd9':'#ffc943',2)
      }
    })
  } else if(type==='coat'||type==='turn') {
    block(a,b,.85,.68,.68,.64,palette)
    face(a+.35,b+.73,1.18,1,()=>{
      dot(0,0,14,'#5e7884')
      ctx.rotate(phase*6.28)
      for(let j=0;j<4;j++) {
        line([4,0,12,0],'#fff4c2',2)
        ctx.rotate(Math.PI*.5)
      }
    })
    pipe([...iso(a+.38,b+.38,1.5),...iso(a+.38,b+.38,1.92)],4)
  } else {
    block(a,b,.86,.75,.66,.61,darkSteel)
    face(a+.08,b+.67,1.41,1,()=>{
      rect(0,0,28,21,'#254652',ink,2,2)
      line([2,10,7,10,11,7+z*28,15,16,19,10,25,10],'#79f8bd',2)
    })
    at(u,v,1,()=>{
      const offset=z*50
      limb([0,0,12+offset,-34,27,-16+offset],type==='control'?'#d28932':'#ecaf40',6)
      dot(12+offset,-34,4,'#ffe584')
      line([23,-10+offset,26,-18+offset,32,-14+offset],ink,2)
    })
  }
  if(departments[type]) {
    if(o.output) at(x+w-.47,y+d-.45,.88,()=>partBundle(type,o.output))
    at(a+.08,b+.18,1.92,()=>dot(0,0,4,working?'#96ef83':o.stopped?'#aab5bc':'#ffb631'))
  }
}
