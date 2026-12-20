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
function drawOpening(o) {
  const {x,y,rot}=o
  const side=rot?-1:1
  if(o.type==='pane') {
    wall(x,y,1,side,2.1,false,machineEra(o))
    face(x+(rot?.22:0),y+(rot?1:.22),1.9,side,()=>{
      rect(4,0,40,58,gradient(0,0,0,58,'#78bbd1','#fff6bd'),ink,3)
      for(const i of [16,30]) line([i,0,i,58],ink,2)
      for(const i of [20,39]) line([4,i,44,i],ink,2)
      rect(2,58,44,4,'#f3d9b3')
    })
  } else passageFrame(x,y,rot,machineEra(o),true)
}
function partName(o) {
  return tr(o.name||({office:'Direktion',shed:'Lagerschuppen',boiler:'Schornstein',cartons:'Kartonlager',crates:'Versandlager',receiving:'Materialanlieferung'}[o.type]||buildables[o.type][0]))+(o.fixture===1||o.fixture===2?' '+o.fixture:'')
}
function planHeight(o) {
  if(o.retrofit||o.fitting) {
    if(o.type==='bench') return 2.12
    if(!o.operation&&(!o.type||o.type==='press')) return 3.54
    return (o.w>2||o.d>2)?3.3:2.62
  }
  if(!o.type||o.type==='press') return 2.82
  if(isFinisher(o.type)) return o.w+o.d>=4||o.type==='finish-wood'?2.55:2.22
  if(o.raised) return 2.18
  if(o.type==='receiving') return o.w===1?2.16:1.18
  return ({office:4.54,shed:3.3,boiler:2.7,cartons:2.24,crates:1,bench:1.04,path:.06,road:.06,hall:.035,door:1.9,dock:2.13,tree:2.75,wall:1.9,
    gate:2.06,pane:2.18,duct:.45,fence:.87,stack:2.58,buffer:1.6,fan:1.16,seat:.87})[o.type]||1.7
}

// Hit test the same projected faces used for painting. No worker or truck is in this list.
function blueprintPick() {
  if(pointer.x<0||!floorPlan.parts) return null
  const [u,v]=screenToMap(pointer.x,pointer.y)
  const [x,y]=unproject(u,v)
  const hits=o=>{
    // A proposed passage is part of the wall, not a movable item in the inventory.
    if(o.type==='door') return false
    const z=planHeight(o)
    return Math.max(0,o.x-x,o.y-y)<=Math.min(z,o.x+(o.w||2)-x,o.y+(o.d||2)-y)
  }
  const front=floorPlan.parts.findLast(hits)

  // A cutaway wall remains selectable at its foot and in demolition mode.
  const area=stockArea(worksite())
  if(floorPlan.mode!=='remove'&&front&&overStockArea(front,area)&&hits(area)&&!onMap(front,x,y)) return area

  // When swapping positions, the part left under a moved part must still be reachable.
  const inside=o=>x<o.x+(o.w||2)&&y<o.y+(o.d||2)&&x>=o.x&&y>=o.y
  const moved=o=>floorPlan.result.moves.some(m=>m.after===o)
  if(front&&moved(front)&&inside(front)) {
    return floorPlan.parts.findLast(o=>inside(o)&&movable(o)&&!moved(o))||front
  }
  return front||null
}

// Project the wall back along both floor axes to find the pallet bays hidden behind it.
function overStockArea(o,area) {
  if(o.type!=='wall'&&o.type!=='pane') return false
  return Math.max(0,o.x-area.x-area.w,o.y-area.y-area.d)<Math.min(planHeight(o),o.x+1-area.x,o.y+1-area.y)
}
function buildParts(s,doorsAdded) {
  const parts=[...s.presses,...s.fittings,...s.objects]
  for(const y of doorsAdded) parts.push(footprint('door',wallX,y,1))
  for(let y=hallBack(s);y<10;y++) for(let x=0;x<13;x++) {
    if(fixedWall(s,x,y)) parts.push({...footprint('wall',x,y,+(y!==hallBack(s))),fixed:true})
  }
  for(const [a,b] of trees) {
    const x=Math.floor(a),y=Math.floor(b)
    if(owned(s,x,y)&&plotClear(s,a,b)) parts.push({...footprint('tree',x,y,0),wild:true})
  }
  const depth=o=>['road','path','hall'].includes(o.type)?-100:o.x+o.y+((o.w||2)+(o.d||2))/2
  return parts.sort((a,b)=>depth(a)-depth(b))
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
function wireBox(o,color,hot=false) {
  const {x,y,w=2,d=2}=o,h=planHeight(o)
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
function blueprintPiece(o,hot,ghost=false) {
  const {x,y,w=2,d=2}=o,s=worksite()
  ctx.save()
  if(ghost) ctx.globalAlpha=.68
  else if(!hot&&overStockArea(o,stockArea(s))) ctx.globalAlpha=.16
  tile(x,y,.02,w,d,hot?'#fdcd586e':'#8afaff26',hot?'#ffdc6b':'#92eff4bb',hot?3:1)
  if(o.fixed) {
    const side=o.rot?-1:1
    if(outerWall(s,x,y)) drawOpening({...o,type:'pane'})
    else wall(x,y,1,side,1.88,false)
  } else if(o.type==='door') passageFrame(x,y,true,shopEra(s),false)
  else if(o.fixture!==undefined) paintFitting(s,o,floorPlan.tier)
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
  if(!hot) wireBox(o,ghost?'#a7ffd8':'#8af0faab')
}
function drawBlueprint(s) {
  const {result:q,selection,target}=floorPlan
  const moving=handlePreview()
  const hover=building||moving||pointer.touch?null:blueprintPick()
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
  for(const [x,y] of [home,deliveryPoint(s),[9,9],officeExit(s)]) tile(x+.1,y+.1,.03,.8,.8,'#ffcc4c8a','#c37c24',2)
  if(building==='plot') plotPreview(s)
  else if(building&&!target) drawBuildSites(s)
  if(building==='fence') {
    tile(4,10,.05,8,1,'#ffb12270','#ff5811',3)
    for(const row of [9,11]) tile(4,row,.06,8,1,'#45e88e38','#1a9968',2)
  }
  if(building==='door') for(const y of doors) if(fixedWall(s,5,y)) tile(5,y,.04,1,1,'#96edb9','#137558',2)
  for(const [x,y,w,d] of [[2,10,2,4],[13,3,2,4]]) {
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
  for(const o of floorPlan.parts) {
    const hot=hover===o||selection===o||target===o
    const ghost=o.type==='door'||q.replacements.some(i=>s.presses[i]===o)||q.added.includes(o)||
      q.moves.some(m=>m.after===o)||o===target||moving&&o===selection
    blueprintPiece(o,hot,ghost)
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
  for(const o of new Set([selection,hover,target])) if(o) {
    const remove=floorPlan.mode==='remove',selected=o===selection||o===target
    wireBox(o,remove?'#ff855f':selected?'#ffe276':'#b0faff',true)
    const label=planHeight(o)+.35
    const aboveGrip=planHeight(o)/2+38/(unit*camera.scale)
    planLabel(o,partName(o),remove?'#a6412b':selected?'#126950':'#143b52',selected&&movable(o)?Math.max(label,aboveGrip):label)
  }
  if(q.problem) {
    const o=q.problem
    tile(o.x,o.y,.06,o.w||1,o.d||1,'#ff4b3b73','#ac321e',3)
    planLabel({...o,w:o.w||1,d:o.d||1},'! '+tr(q.issue),'#a02e24',1.26)
  }
  if(project) drawProject(s)
  else if(moving||building&&building!=='plot'&&(pointer.x>=0||floorPlan.deviceSite)) {
    const {cells,issue}=moving||(pointer.x<0?floorPlan.deviceSite:proposal())
    for(const o of cells) {
      blueprintPiece(o,true,true)
      wireBox(o,issue?'#ef754b':'#ffea70',true)
      tile(o.x,o.y,.06,o.w||2,o.d||2,null,issue?'#f36640':'#16765b',3)
      if(o.type==='buffer'&&o.station) drawRackLink(s,o,queueMap(s).queues[o.station])
    }
  }
  ctx.restore()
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
