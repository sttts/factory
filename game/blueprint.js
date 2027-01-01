'use strict'

// Reuse the painted furniture at its new anchor, including cartons, the boss and the staircase.
function drawTable(o,s,line) {
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    bench(machineEra(o))
    if(o.fitting||o.retrofit) {
      const worker=o.fixture?employee(s,o.fixture+2):line?s.workers.find(w=>w.serial===line.crew[1]):reliefOperator(s,o)?.worker
      const running=!o.fitting&&!s.strike&&!s.incident&&(line?line.packed&&atWork(worker,'work'):
        s.waiting&&s.packSpeed&&canPack(s)&&atWork(worker,o.fixture?'pack':'assist'))
      const angle=motionPhase(line?.packing??s.packing)*Math.PI*2
      fitAttachments(mountingKit(o),running?angle:0,!!running)
    }
    if(o.fixture) local(...iso(0,-5),()=>packingBench(s,o.fixture-1))
  })
}

// Each crate can be on a different side of the roller feed when the rack moves.
function shippingCrates(o,enqueue) {
  for(let i=0;i<o.w;i++) {
    const x=o.x+i,y=o.y
    if(x===shipmentFeed[0]&&y===shipmentFeed[1]) continue
    if(enqueue) enqueue(depthAt(x+.5,y+.5),()=>crate(x,y))
    else crate(x,y)
  }
}
function paintFitting(s,o,tier) {
  const {x,y,type}=o
  if(type==='office') at(x,y,0,()=>office(motionTime(s),tier,year(s),s))
  else if(type==='shed') {
    shade(x,y,4,2)
    sprite('schuppen',x+1.9,y+1,440,.76)
  } else if(type==='boiler') chimney(x+.5,y+.5,0,motionTime(s),year(s),!floorPlan&&s.presses.some(p=>p.state==='Läuft'),o.rot)
  else if(type==='bench') drawTable(o,s)
  else if(type==='receiving') stockPile(s,o)
  else if(type==='cartons') local(...iso(x-10,y-1),()=>rack(s))
  else shippingCrates(o)
}
function drawFittings(s,enqueue,tier) {
  for(const fixture of s.fittings) {
    const o=constructionPose(s,fixture)
    const {x,y,w,d,type}=o
    if(!inDistrictView(x+w/2,y+d/2,300)) continue
    const assembling=o.buildUntil>s.time&&o===fixture
    if(type==='receiving') {
      stockPile(s,o,enqueue)
      continue
    }
    if(type==='crates'&&!assembling) {
      shippingCrates(o,enqueue)
      continue
    }
    if(type==='office') {
      shade(x,y,officePlan.flight,d)
      shade(x+officePlan.flight,y,1,officePlan.landing)
    }
    const depth=type==='bench'?benchDepth(o):type==='office'?officeDepth(o):depthAt(x,y)+(w+d)/2
    enqueue(depth,()=>{
      if(assembling) assemblePart(o,assemblyProgress(s,o),()=>paintFitting(s,o,tier))
      else paintFitting(s,o,tier)
      if(type==='shed') hitBox('storage',x+1.9,y+1,-.68,217,134,'Lagerschuppen',s.stock[s.product]+' × '+products[s.product].material)
      if(type==='office') officeHits(s,o,tier)
      if(type==='bench') {
        const hit=hitBox('table'+(o.fixture-1),x+w/2,y+d/2,-.36,122,98,'Packtisch '+o.fixture,s.waiting+' ungepackt')
        benchMarker(s,o,hit)
      }
    })
  }
}
// Rotations 0 and 1 retain the original two edges for saved wall panels.
function wallPanelBox({x,y,rot,type}) {
  const offset=rot&2?.8:0
  return rot&1?{x:x+offset,y,w:.2,d:1,rot,type}:{x,y:y+offset,w:1,d:.2,rot,type}
}
function panelFaces(s,o) {
  const boxes=[wallPanelBox(o)]
  const turns=hallGeometry(s).returns.get(cell(o.x,o.y))
  if(!turns) return boxes
  for(const turn of turns) if(!(turn.buildUntil>s.time)||floorPlan) boxes.push(wallPanelBox(turn))

  // As on the original shell, end each horizontal run flush against the side wall.
  for(const side of boxes) if(side.rot&1) {
    for(const run of boxes) if(!(run.rot&1)) {
      if(!(side.rot&2)) run.x+=side.w
      run.w-=side.w
    }
  }
  const depth=b=>b.x+b.y+(b.w+b.d)/2
  return boxes.sort((a,b)=>depth(a)-depth(b))
}
function panelContains(s,o,x,y) {
  const height=planHeight(o,s)
  return panelFaces(s,o).some(({x:a,y:b,w,d})=>{
    return Math.max(0,a-x,b-y)<=Math.min(height,a+w-x,b+d-y)
  })
}
function wallPanelHeight(o,exterior) { return exterior?.(o)?facadeHeight:o.type==='pane'?2.1:1.88 }
function drawWallPanel(o,s) {
  if(hallGeometry(s).exterior(o)) {
    for(const box of panelFaces(s,o)) {
      const alongY=box.rot&1
      facade(box.x,box.y,alongY?box.d:box.w,alongY?-1:1,box.type==='pane',shopEra(s),box.type==='gate')
    }
    return
  }
  const {x,y}=wallPanelBox(o),alongY=o.rot&1
  const side=alongY?-1:1,era=machineEra(o)
  if(o.type==='wall') return wall(x,y,1,side,wallPanelHeight(o),false,era)
  if(o.type==='pane') {
    wall(x,y,1,side,wallPanelHeight(o),false,era)
    face(x+(alongY?.22:0),y+(alongY?1:.22),1.9,side,()=>{
      rect(4,0,40,58,gradient(0,0,0,58,'#78bbd1','#fff6bd'),ink,3)
      for(const i of [16,30]) line([i,0,i,58],ink,2)
      for(const i of [20,39]) line([4,i,44,i],ink,2)
      rect(2,58,44,4,'#f3d9b3')
    })
  } else passageFrame(x,y,alongY,era,true)
}

// Use the same grid endpoints for both straight runs and perpendicular joints.
function wallVertex(o,end) {
  const opposite=(o.rot&2)>>1
  return cell(o.x+(o.rot&1?opposite:end),o.y+(o.rot&1?end:opposite))
}
function wallCorners(parts,exterior) {
  const vertices=new Map(),corners=new Map()
  for(const o of parts) {
    if(!isWallPanel(o.type)||o.type==='gate'&&!exterior?.(o)) continue
    const alongY=o.rot&1
    for(let end=0;end<2;end++) {
      const key=wallVertex(o,end)
      if(!vertices.has(key)) vertices.set(key,[[],[]])
      vertices.get(key)[alongY].push(o)
    }
  }
  for(const [across,down] of vertices.values()) {
    for(const a of across) for(const b of down) {
      if(a.fixed&&b.fixed) continue
      const {x,w}=wallPanelBox(b),{y}=wallPanelBox(a)
      const key=x+'/'+y,height=Math.min(wallPanelHeight(a,exterior),wallPanelHeight(b,exterior))
      const corner=corners.get(key)
      const joint={panels:[a,b],height}
      if(corner) corner.joints.push(joint)
      else corners.set(key,{x,y,w,joints:[joint]})
    }
  }
  return [...corners.values()]
}

// Floor tiles and wall edges share a revision. All derived panels stay out of the building ledger.
const hallCache=new WeakMap()
const facadeHeight=3
const hallEdgeHeight=1.52
function hallGeometry(s) {
  const prior=hallCache.get(s)
  if(prior&&prior.revision===s.revision) return prior
  const floors=s.objects.filter(o=>o.type==='hall')
  const added=new Set(floors.map(o=>cell(o.x,o.y)))
  const inside=(x,y)=>originalHall(s,x,y)||added.has(cell(x,y))
  const covered=(x,y)=>inside(Math.floor(x),Math.floor(y))
  const panels=s.objects.filter(o=>isWallPanel(o.type))
  const fixed=fixedWallPanels(s)
  const geometry=hallEdges(s,inside,panels,fixed,floors)
  Object.assign(geometry,{revision:s.revision,floors,inside,covered})
  hallCache.set(s,geometry)
  return geometry
}

// Each direction selects the neighbouring floor across that edge, in saved rotation order.
const acrossEdge=[[0,-1],[-1,0],[0,1],[1,0]]
function edgeKey(x,y,rot) {return 4*cell(x,y)+rot}
function hallEdges(s,inside,panels,fixed,floors) {
  const edges=new Map(),outside=new Set(),returns=new Map()
  const id=o=>edgeKey(o.x,o.y,o.rot||0)
  const parts=panels.concat(fixed)
  for(const o of parts) {
    const [a,b]=acrossEdge[o.rot||0]
    edges.set(id(o),o)
    const original=outerWall(s,o.x,o.y)&&(o.rot===1?o.x===0:!o.rot&&o.y===hallBack(s))
    if(original||!inside(o.x+a,o.y+b)) outside.add(id(o))
  }

  // A gate has a lintel. Carry it across covered floor only between two exterior ends.
  const exposed=[...outside].map(k=>edges.get(k))
  const ends=new Map()
  for(const o of exposed) for(const end of [0,1]) {
    const key=wallVertex(o,end)
    ends.set(key,(ends.get(key)||0)+1)
  }
  for(const o of exposed) for(const step of [-1,1]) {
    const end=step>0?1:0
    if(ends.get(wallVertex(o,end))!==1) continue
    const run=[],rot=o.rot||0
    const next=p=>edges.get(edgeKey(p.x+(rot&1?0:step),p.y+(rot&1?step:0),rot))
    for(let p=next(o);p&&!p.fixed&&!outside.has(id(p));p=next(p)) {
      run.push(id(p))
      if(ends.get(wallVertex(p,end))===1) {
        for(const k of run) outside.add(k)
        break
      }
    }
  }

  // Two runs can meet on one occupied corner tile. Continue the neighbouring run to the vertex.
  for(const o of panels) {
    if(o.type==='gate'||!outside.has(id(o))) continue
    const [a,b]=acrossEdge[o.rot||0]
    for(const rot of o.rot&1?[0,2]:[1,3]) {
      const [u,v]=acrossEdge[rot]
      const k=edgeKey(o.x,o.y,rot)
      if(inside(o.x+u,o.y+v)||edges.has(k)) continue
      const next=edges.get(edgeKey(o.x-a,o.y-b,rot))
      if(!next||next.type==='gate'||!outside.has(id(next))) continue
      const turn={...next,x:o.x,y:o.y,buildUntil:Math.max(o.buildUntil||0,next.buildUntil||0)}
      const tile=cell(o.x,o.y)
      if(!returns.has(tile)) returns.set(tile,[])
      returns.get(tile).push(turn)
      edges.set(k,turn)
      outside.add(k)
    }
  }

  // The original corner used to wrap onto both faces. Drop its isolated side after opening the run.
  const back=hallBack(s)
  const straight=wallGap(s,0,back+1)&&outside.has(edgeKey(-1,back,0))&&!wallGap(s,0,back)
  if(!straight&&edges.get(edgeKey(0,back,0))?.fixed) {
    returns.set(cell(0,back),[footprint('pane',0,back,1)])
  }
  const exterior=o=>outside.has(id(o))
  const corners=wallCorners(parts,exterior)

  // The cutaway keeps just the rear edges of added floor tiles without a panel.
  const lowWalls=[]
  for(const hallFloor of floors) {
    const {x,y}=hallFloor
    for(const rot of [0,1]) {
      const [a,b]=acrossEdge[rot]
      if(!inside(x+a,y+b)&&!edges.has(edgeKey(x,y,rot)))
        lowWalls.push({...wallPanelBox({x,y,rot}),hallFloor})
    }
  }
  return {edges,returns,exterior,straight,corners,lowWalls}
}
function drawHallEdge(o) {
  wall(o.x,o.y,1,o.rot?-1:1,hallEdgeHeight,false,machineEra(o.hallFloor))
}
function workshopCorners(s) {return hallGeometry(s).corners}
function drawWallCorner({x,y,w,height,panels},s) {
  const era=height===facadeHeight?shopEra(s):machineEra(panels[0])
  wall(x,y,w,1,height,false,era)
  face(x+w,y+w,height,-1,()=>wallTexture(w*unit,height*unit,false,era))
}
function partName(o) {
  return tr(o.name||({office:'Direktion',shed:'Lagerschuppen',boiler:'Schornstein',cartons:'Kartonlager',crates:'Versandlager',receiving:'Materialanlieferung'}[o.type]||buildables[o.type][0]))+(o.fixture===1||o.fixture===2?' '+o.fixture:'')
}
function planHeight(o,s) {
  if(s&&isWallPanel(o.type)&&hallGeometry(s).exterior(o)) return facadeHeight+(shopEra(s) ? .22 : .08)
  if(o.retrofit||o.fitting) {
    if(o.type==='bench') return 2.12
    if(!o.operation&&(!o.type||o.type==='press')) return 3.54
    return (o.w>2||o.d>2)?3.3:2.62
  }
  if(!o.type||o.type==='press') return 2.82
  if(isFinisher(o.type)) return o.w+o.d>=4||o.type==='finish-wood'?2.55:2.22
  if(o.raised) return 2.18
  if(o.type==='receiving') return o.w===1?2.16:1.18
  return ({office:4.54,shed:3.3,boiler:2.7,cartons:2.24,crates:1,bench:1.04,path:.06,road:.06,hall:.035,door:1.9,dock:o.rear?.88:2.13,tree:2.75,wall:1.9,
    gate:2.06,pane:2.18,duct:.45,fence:.87,stack:2.58,buffer:1.6,fan:1.16,seat:.87,crane:3.43})[o.type]||1.7
}

// Only the ground footprint can intercept a pick. The wireframe may cover other tiles.
function blueprintPick() {
  if(pointer.x<0||!floorPlan.parts) return null
  const [x,y]=unproject(...screenToMap(pointer.x,pointer.y))

  // A proposed passage is part of the wall, not a movable item in the inventory.
  const inside=o=>o.type!=='door'&&onMap(planFootprint(o,worksite()),x,y)
  const front=floorPlan.parts.findLast(inside)

  // When swapping positions, the part left under a moved part must still be reachable.
  const moved=o=>floorPlan.result.moves.some(m=>m.after===o)
  if(front&&moved(front)) {
    return floorPlan.parts.findLast(o=>inside(o)&&movable(o)&&!moved(o))||front
  }
  return front||null
}

// Only an already selected part can start a drag from its elevated faces.
function blueprintDragTarget() {
  const o=floorPlan?.selection
  if(!movable(o)||building||floorPlan.mode!=='select'||floorPlan.confirmExit||floorPlan.visit) return null
  const [x,y]=unproject(...screenToMap(pointer.x,pointer.y))
  if(isWallPanel(o.type)) return panelContains(worksite(),o,x,y)?o:null
  const {x:a,y:b,w,d}=o
  return Math.max(0,a-x,b-y)<=Math.min(planHeight(o),a+w-x,b+d-y)?o:null
}

// Project the wall back along both floor axes to find the pallet bays hidden behind it.
function overStockArea(o,area) {
  if(o.type!=='wall'&&o.type!=='pane') return false
  return Math.max(0,o.x-area.x-area.w,o.y-area.y-area.d)<Math.min(planHeight(o),o.x+1-area.x,o.y+1-area.y)
}
function fixedWallPanels(s) {
  const parts=[],back=hallBack(s)
  const add=(x,y,rot)=>{
    if(fixedWall(s,x,y)) parts.push({...footprint('wall',x,y,rot),fixed:true})
  }
  for(let x=0;x<13;x++) add(x,back,0)
  for(let y=back+1;y<10;y++) {
    add(0,y,1)
    add(wallX,y,1)
  }
  return parts
}
function blueprintDepth(o) {
  if(rollerCrane(o)) return o.x+o.y+o.w
  return ['road','path','hall'].includes(o.type)?-100:o.x+o.y+((o.w||2)+(o.d||2))/2
}
function buildParts(s,doorsAdded) {
  const parts=[...s.presses,...s.fittings,...s.objects]
  for(const y of doorsAdded) parts.push(footprint('door',wallX,y,1))
  parts.push(...fixedWallPanels(s))
  for(const [a,b] of trees) {
    const x=Math.floor(a),y=Math.floor(b)
    if(owned(s,x,y)&&plotClear(s,a,b)) parts.push({...footprint('tree',x,y,0),wild:true})
  }
  return parts.sort((a,b)=>blueprintDepth(a)-blueprintDepth(b))
}
function planLabel(o,text,fill='#143b52',h=planHeight(o)) {
  at(o.x+(o.w||2)/2,o.y+(o.d||2)/2,h,()=>{
    const k=1/camera.scale
    ctx.scale(k,k)
    ctx.font='bold 12px Trebuchet MS, sans-serif'
    const width=Math.min(152,ctx.measureText(text).width+14)
    rect(-width/2,-10,width,20,fill,'#fbf8dc',1.4,6)
    ctx.fillStyle='#fffbdf'
    ctx.textAlign='center'
    ctx.fillText(text,0,4,width-9)
  })
}
// Transparent cuboids keep the actual factory art visible. Only hidden rear edges are dashed.
function planFootprint(o,s,preview=false) {
  if(o.type==='dock'&&(preview||o.rear&&!dockCrane(s,o))) return {...o,y:o.y-2,d:3}
  return o
}
function wireBox(o,color,hot=false,s=worksite()) {
  const h=planHeight(o,s)
  if(isWallPanel(o.type)) {
    for(const box of panelFaces(s,o)) wireFrame(box,h,color,hot)
  } else wireFrame(planFootprint(o,s),h,color,hot)
}
function wireFrame({x,y,w=2,d=2},h,color,hot) {
  const bottom=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]]
  ctx.save()
  const weight=(hot?2.45:1.15)/camera.scale
  ctx.setLineDash([4,5])
  line(bottom.slice(0,2).flatMap(p=>iso(...p)),color,weight)
  line([...iso(x,y),...iso(x,y+d)],color,weight)
  line([...iso(x,y),...iso(x,y,h)],color,weight)
  ctx.setLineDash([])
  for(const [a,b] of bottom.slice(1)) line([...iso(a,b),...iso(a,b,h)],color,weight)
  line(bottom.slice(1).flatMap(p=>iso(...p)),color,weight)
  tile(x,y,h,w,d,hot?'#ffeb5f21':'#6befff09',color,weight)
  if(hot) for(const [a,b] of bottom) for(const z of [0,h]) {
    const [u,v]=iso(a,b,z)
    dot(u,v,4/camera.scale,color,'#15384e',1.5)
  }
  ctx.restore()
}
function blueprintPiece(o,hot,ghost=false,s=worksite(),separateCrates=false) {
  const {x,y,w=2,d=2}=o
  ctx.save()
  if(ghost) ctx.globalAlpha=.68
  else if(!hot&&overStockArea(o,stockArea(s))) ctx.globalAlpha=.16
  tile(x,y,.02,w,d,hot?'#fdcd586e':'#8afaff26',hot?'#ffdc6b':'#92eff4bb',hot?3:1)
  if(o.fixed) {
    drawWallPanel(outerWall(s,x,y)?{...o,type:'pane'}:o,s)
  } else if(o.type==='door') passageFrame(x,y,true,shopEra(s),false)
  else if(o.fixture!==undefined) {
    if(!separateCrates) paintFitting(s,o,floorPlan.tier)
  }
  else if(!o.type) {
    const t=motionTime(s)
    drawPress(o,t,false,homeTooling(s))
    tooling(o,homeTooling(s),t)
  } else if(o.type==='tree') districtTree(x+.5,y+.5,132,factoryWeather(s).season)
  else paintBuildSample(s,o)
  ctx.restore()
  if(o.type==='office') {
    const a=x+officePlan.flight,b=y+officePlan.depth
    tile(a+.05,b+.05,.05,.9,.9,'#fece42d9',ink,2)
    floor(a+.5,b+.5,.06,()=>poly([-15,1,0,-15,15,1,6,1,6,13,-6,13,-6,1],'#12444b','#fff6c1',1.7))
  }
  if(!hot) wireBox(o,ghost?'#a7ffd8':'#8af0faab',false,s)
}
// Both the warning layer and the blueprint use the swept path of the driver.
function dispatchTrail(s,dock=shippingDock(s)) {
  const {outbound,path}=liftCycle(s,dock)
  if(path) return path.points
  const route=!floorPlan&&s.lift.route?.points
  const aisle=route?(liftCargo(s)?route:route.slice().reverse()):outbound
  if(!aisle) return [[forkStop,handoverLane],[forkBay(dock),liftLane]]

  // Long straights only store their endpoints. Include every crossed tile in the problem layer.
  const trail=[[forkStop,handoverLane]]
  for(const [x,y] of [...pickupCurve.slice().reverse(),...aisle]) {
    const [u,v]=trail.at(-1),steps=Math.ceil(Math.hypot(x-u,y-v))
    for(let i=1;i<steps;i++) trail.push([u+(x-u)*i/steps,v+(y-v)*i/steps])
    trail.push([x,y])
  }
  return trail
}

function planDispatch(s,preview) {
  const stand={x:palletStand.x-.5,y:palletStand.y-.5,w:1,d:1}
  const bay={x:2,y:10,w:2,d:4}
  tile(2,10,.06,2,4,'#a8a398','#ffdd8f',3)
  for(const a of [2.4,3.54]) tile(a,10.15,.07,.08,3.68,'#736d65',null)
  for(let i=0;i<12;i++) tile(3.84,10+i*.33,.08,.14,.33,i%2?ink:gold[1],null)
  const target=preview?.cells?.[0]
  const dock=target?.type==='dock'?target:plannedDock(floorPlan)
  const previewing=dock&&target===dock
  const site=previewing?{...s,objects:s.objects.filter(o=>o!==floorPlan.selection&&o!==floorPlan.target)
    .concat({...dock,rear:true},preview.driveway||[])}:s
  const draw=(s,x,color)=>{
    const points=dispatchTrail(s,x)
    const trail=points.flatMap(([a,b])=>iso(a,b,.12))
    line(trail,ink,5)
    line(trail,color,2.7)
    for(const [a,b] of [points[0],points.at(-1)]) dot(...iso(a,b,.12),4,color,ink,1.3)
  }
  if(building==='dock'||dock) {
    draw(floorPlan.base,0,'#ffd366')
    if(dock&&dock.y===10&&!dock.rot&&dock.x>=6&&dock.x<=13) {
      const {obstacle,path}=liftCycle(site,dock.x)
      const bad=obstacle||(previewing?preview.issue:floorPlan.result.issue)
      tile(dock.x,8,.05,2,6,null,bad?'#ff785f':'#9affce',2)
      if(!bad&&path) {
        const [x,y]=[rearCenter(dock.x),rearStop]
        ctx.save()
        ctx.globalAlpha=.72
        const model=ownedMotor(s,'truck')
        freightTruck(x,y,290,model.year,{n:0},model,false,{open:true})
        ctx.restore()
      }
      if(path) {
        const color=bad?'#ff644e':'#55f3bf'
        draw(site,dock.x,color)
        if(obstacle) {
          const {x,y,w,d}=obstacle
          tile(x-w,y-d,.08,2*w,2*d,'#ee442c88',color,2.4)
          const [u,v]=iso(x,y,.23)
          line([u-6,v-6,u+6,v+6,u,v,u+6,v-6,u-6,v+6],ink,4)
        }
        if(!bad||obstacle) planLabel({...dock,y:8},tr(bad?'Zu wenig Platz zum Rangieren':'Staplerweg frei'),bad?'#a02e24':'#146246',1.8)
      }
    }
    planLabel(bay,tr('Alter Ladeplatz'),'#68451d',.25)
    planLabel(stand,tr('Abholung'),'#176852',.22)
    planLabel({...stand,y:stand.y-rollerRun},tr('Versand'),'#176852',1.22)
  }
  const p=(a,b)=>iso(palletStand.x+a,palletStand.y-b,.48)
  line([...p(0,1.15),...p(0,.15)],ink,6)
  line([...p(0,1.15),...p(0,.15)],'#fff4aa',3)
  poly([...p(-.18,.43),...p(.18,.43),...p(0,.08)],'#fff4aa',ink,1.3)
}

function drawBlueprint(s) {
  const {result:q,selection,target}=floorPlan
  const moving=handlePreview()
  const hover=building||moving||pointer.touch?null:blueprintPick()
  const placing=building&&building!=='plot'&&(pointer.x>=0||floorPlan.deviceSite)
  const preview=!project&&(moving||(placing&&(pointer.x<0?floorPlan.deviceSite:proposal())))
  const wallPreview=preview&&!preview.issue&&preview.cells.filter(o=>isWallPanel(o.type))
  const previewSite=wallPreview?.length?previewWalls(s,wallPreview,moving?selection:target):s
  const corners=workshopCorners(previewSite)
  const previewCorners=[]
  ctx.save()
  regionTerrain()
  factoryGround(s)
  cycleLane()
  for(const path of footways) drawPavement(path)
  const season=factoryWeather(s).season
  for(const [x,y,size] of trees) if(!owned(s,Math.floor(x),Math.floor(y))&&plotClear(s,x,y)&&inDistrictView(x,y,size)) districtTree(x,y,size,season)
  const context=[]
  const enqueue=(depth,draw)=>context.push({depth,draw})
  drawRail(s,enqueue,season)
  drawHarbor(s,enqueue,season)
  for(const item of context.sort((a,b)=>a.depth-b.depth)) item.draw()
  ctx.fillStyle='#071f3cdf'
  ctx.fillRect(camera.u-camera.width/camera.scale,camera.v-camera.height/camera.scale,2*camera.width/camera.scale,2*camera.height/camera.scale)
  for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
    if(!owned(s,x,y)) continue
    const indoor=hallTile(s,x,y)
    const col=indoor?['#2b5975','#305f7b']:['#1b454f','#1f4a54']
    tile(x,y,0,1,1,col[(x+y)&1],indoor?'#6797a9':'#336a72',1)
  }
  for(const y of floorPlan.base.doors) tile(wallX,y,.02,1,1,'#87dacf','#14736c',2)
  for(const [x,y,w,d] of [[-6,-1,22,16],...s.parcels.map(i=>plots[i])]) tile(x,y,.01,w,d,null,'#fcdb77',3)
  for(const [x,y] of [home,deliveryPoint(s),dispatchSpot(s),officeExit(s)]) tile(x+.1,y+.1,.03,.8,.8,'#ffcc4c8a','#c37c24',2)
  if(building==='plot') plotPreview(s)
  else if(building&&!target) drawBuildSites(s)
  if(building==='fence') {
    tile(4,10,.05,8,1,'#ffb12270','#ff5811',3)
    for(const row of [9,11]) tile(4,row,.06,8,1,'#45e88e38','#1a9968',2)
  }
  if(building==='door') for(const y of doors) if(fixedWall(s,5,y)) tile(5,y,.04,1,1,'#96edb9','#137558',2)
  for(const [x,y,w,d] of [[13,3,2,4]]) {
    tile(x,y,.04,w,d,'#081d33a6','#9dc6cb',1.25)
    for(let i=.25;i<w+d;i+=.45) {
      line([...iso(x+Math.max(0,i-d),y+Math.min(i,d)),...iso(x+Math.min(i,w),y+Math.max(0,i-w))],'#bfebee36',2)
    }
  }
  if(visibleLayer()!=='Keine') floorMarkings(s)
  for(const {before:o} of [...q.sales,...q.moves]) {
    tile(o.x,o.y,.04,o.w||2,o.d||2,'#ee765fa8','#aa3428',2)
    ctx.setLineDash([6,4])
    tile(o.x,o.y,planHeight(o),o.w||2,o.d||2,null,'#c14330',2)
    ctx.setLineDash([])
  }
  // Share the map's depth order for the roller bed and the individual crates.
  const {lowWalls}=hallGeometry(previewSite)
  const layers=[]
  const layer=(depth,draw)=>layers.push({depth,draw})
  layer(rollerDepth(),()=>loadingCart(s,{}))
  for(const o of [...floorPlan.parts,...lowWalls]) {
    if(o.hallFloor) {
      layer(blueprintDepth(o),()=>drawHallEdge(o))
      continue
    }
    // Show the replacement on its own, especially when opening a gate in a glazed wall.
    if(wallPreview?.length&&!moving&&!target&&isWallPanel(o.type)&&wallPreview.some(p=>p.x===o.x&&p.y===o.y)) continue
    const hot=hover===o||selection===o||target===o
    const ghost=o.type==='door'||q.replacements.some(i=>s.presses[i]===o)||q.added.includes(o)||
      q.moves.some(m=>m.after===o)||o===target||moving&&o===selection
    layer(blueprintDepth(o),()=>blueprintPiece(o,hot,ghost,isWallPanel(o.type)?previewSite:s,o.type==='crates'))
    if(o.type==='crates') shippingCrates(o,layer)
  }
  for(const item of layers.sort((a,b)=>a.depth-b.depth)) item.draw()
  for(const {joints,...corner} of corners) {
    const join=cornerJoint(joints)
    if(wallPreview?.length&&join.panels.some(o=>wallPreview.includes(o))) previewCorners.push({...corner,...join})
    else drawWallCorner({...corner,...join},s)
  }
  const area=stockArea(s)
  if(selection===area||hover===area||q.moves.some(m=>m.after===area)) {
    const points=q.furnitureAccess?.[area.fixture]
    if(points||!q.issue) {
      const {access=stockPoint(s),drop=stockDrop(s)}=points||{}
      for(const [x,y] of [drop,access]) tile(x+.1,y+.1,.03,.8,.8,'#ffcc4c8a','#c37c24',2)
    }
  }
  if(!building&&toolView) drawToolPreview(s,toolView)
  installedPipes(s)
  if(visibleLayer()==='flow') materialRoutes(s)

  // Keep the actual pickup visible between the two feet, even before the pointer enters the map.
  if(building==='crane'||target?.type==='crane'||drag?.handle?.type==='crane') {
    const o=craneSite(),issue=buildingIssue(s,o,target||drag?.handle)
    const color=issue?'#ff785f':'#83ffbf'
    for(let i=0;i<o.w;i++) {
      tile(o.x+i,o.y,.04,1,1,i===1?null:issue?'#ff705472':'#36ebad95',color,2)
      for(let j=1;j<=4;j++) tile(o.x+i,o.y+j,.04,1,1,'#73dbeb18','#aaf4ff80',1)
    }
    if(!issue&&!s.objects.some(rollerCrane)) {
      ctx.save()
      ctx.globalAlpha=.32
      const model=ownedMotor(s,'truck')
      freightTruck(palletStand.x,rearStop,290,model.year,{n:0},model,false,{open:false})
      ctx.restore()
      if(!preview||preview.issue) {
        blueprintPiece(o,false,true,s)
        wireBox(o,color,true,s)
      }
    }
    planLabel(o,tr(issue||'Direktverladung'),issue?'#a02e24':'#146246',3.65)
  }
  for(const o of new Set([selection,hover,target])) if(o) {
    const remove=floorPlan.mode==='remove',selected=o===selection||o===target
    wireBox(o,remove?'#ff855f':selected?'#ffe276':'#b0faff',true)
    const label=planHeight(o,s)+.35
    const aboveGrip=planHeight(o,s)/2+38/(unit*camera.scale)
    planLabel(o,partName(o),remove?'#a6412b':selected?'#126950':'#143b52',selected&&movable(o)?Math.max(label,aboveGrip):label)
  }
  if(q.problem) {
    const o=q.problem
    tile(o.x,o.y,.06,o.w||1,o.d||1,'#ff4b3b73','#ac321e',3)
    planLabel({...o,w:o.w||1,d:o.d||1},'! '+tr(q.issue),'#a02e24',1.26)
  }
  // Keep the routes visible during the refit quote, including after a tap.
  if(!building&&!moving) for(const o of q.added) {
    if(o.type==='buffer'&&o.connections) drawRackCandidates(s,o)
  }
  if(project) drawProject(s)
  else if(preview) {
    const {cells,issue}=preview
    for(const road of preview.driveway||[]) tile(road.x,road.y,.05,1,1,issue?'#ff855f66':'#30ecb678','#96ffe6',1)
    for(const o of cells) {
      blueprintPiece(o,true,true,previewSite)
      wireBox(o,issue?'#ef754b':'#ffea70',true,previewSite)
      tile(o.x,o.y,.06,o.w||2,o.d||2,null,issue?'#f36640':'#16765b',3)
      if(o.type==='buffer'&&!issue) {
        if(building==='buffer'&&o.connections) drawRackCandidates(s,o)
        else if(o.station) drawRackLink(s,o,queueMap(s).queues[o.station])
      }
    }
    for(const corner of previewCorners) drawWallCorner(corner,s)
    if(preview.driveway&&!issue) planLabel(cells[0],mark(preview.cost),'#126950',2.7)
  }
  planDispatch(s,preview)
  ctx.restore()
}

function previewWalls(s,panels,moved) {
  const covered=new Set((moved?[moved]:panels).map(o=>cell(o.x,o.y)))
  const keep=o=>!covered.has(cell(o.x,o.y))
  const existing=s.objects.filter(o=>isWallPanel(o.type)&&keep(o))
  const preview={...s},base=hallGeometry(s)
  hallCache.set(preview,{...base,...hallEdges(s,base.inside,[...existing,...panels],fixedWallPanels(s).filter(keep),base.floors)})
  return preview
}
function cornerJoint(joints,time=Infinity) {
  let match
  for(const join of joints) {
    if((!match||join.height>match.height)&&join.panels.every(o=>!(o.buildUntil>time))) match=join
  }
  return match
}

// Separate floor tape, warning lights and fitters use the normal isometric depth queue.
function constructionPose(s,o) {
  if(!o.buildFrom||!s.remodel||o.type==='office'||o.type==='shed'||o.type==='buffer'||strokes.includes(o.type)) return o
  const {start,until}=s.remodel
  const t=Math.max(0,Math.min(1,((s.time-start)/(until-start)-.12)/.65))
  const f=t*t*(3-2*t)
  const [x,y]=o.buildFrom
  return {...o,x:x+(o.x-x)*f,y:y+(o.y-y)*f}
}
