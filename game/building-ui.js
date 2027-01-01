'use strict'

// Research can give a factory an early start. A future design stays in the research tree until then.
function buildTech(type) {
  return (departments[type]||devices[type])?.[2]
}
function listedForConstruction(s,type) {
  if(isFinisher(type)) return canCommission(s,type)
  if(type==='aed') return year(s)>=aedYear
  const tech=buildTech(type)
  return tech===undefined||hasTech(s,tech)||techniques[tech][1]<=year(s)
}
function sizeLabel(type,rot=0) {
  const {w,d}=footprint(type,0,0,rot)
  return type==='dock'?'2 × 6':w+' × '+d
}

// The left palette and the safety window share prices, dimensions, art and action labels.
function buildOption(s,type) {
  const [name,price]=buildables[type]
  const tech=buildTech(type)
  const staged=projectPairs[type]||type==='duct'
  const locked=tech!==undefined&&!hasTech(s,tech)
  const pick=locked?'unlock:'+tech:type
  const attr='data-action="'+(locked?pick:'construct:'+type)+'"'
  return '<button class="build-option'+(locked?' locked':'')+'" '+attr+' data-plan="'+type+'" '+(!locked&&!staged&&s.money<price?'disabled':'')+'>'+
    '<canvas aria-hidden="true"></canvas><span><strong>'+name+'</strong><small>'+sizeLabel(type)+' · '+(locked?'Forschung':mark(price))+'</small></span>'+
    '<em>'+(locked?'Labor':staged?'Planen':'Platzieren')+'</em></button>'
}

function paintBuildSample(s,o) {
  // New purchases use today's catalogue. A moved piece keeps its original date.
  if(o.age==null) o={...o,age:s.month}
  if(yardSurfaces.includes(o.type)) return paintPaving(s,o)
  if(o.type==='door') return passageFrame(o.x+.38,o.y,true,machineEra(o),false)
  equipment(s,-1,o)
}

// Reserve headroom for tall tooling while keeping the foot of a short bench in frame.
const sampleHeights={press:126,stack:132,tree:148,crane:166,store:108,spares:108,seat:56,gen:77,
  path:10,hall:10,road:10,dock:50,duct:44,conveyor:42,bench:64}
function drawBuildSamples(root,s) {
  const previous=ctx
  for(const canvas of root.querySelectorAll('[data-plan] canvas,canvas[data-sample]')) {
    const o=footprint(canvas.dataset.sample||canvas.parentElement.dataset.plan,0,0,0)
    if(canvas.dataset.age) o.age=Number(canvas.dataset.age)
    canvas.width=160
    canvas.height=128
    setup(canvas.getContext('2d'))
    const height=sampleHeights[o.type]||100
    const {x,y,w,d}=planFootprint(o,s,true)
    const [u,v]=iso(x+w/2,y+d/2)
    const scale=Math.min(1.45,144/((w+d)*dx),108/((w+d)*dy+height))
    ctx.translate(80-u*scale,64+(height/2-v)*scale)
    ctx.scale(scale,scale)
    for(let i=0;i<o.w;i++) for(let j=0;j<o.d;j++) tile(i,j,0,1,1,'#93d8bc','#226459',2)
    paintBuildSample(s,o)
  }
  setup(previous)
}

let placementError=''
function craneHint(s) {
  return s.objects.some(o=>dockReady(s,o))?'Über die Zufahrt direkt vor der Laderampe setzen.':'Erst eine Laderampe mit Zufahrt bauen.'
}
function buildInstructions() {
  const bar=$('#buildInstructions')
  $('#project').hidden=!building||!project||!!floorPlan?.confirmExit
  if(!$('#project').hidden) projectInstructions()
  bar.hidden=!building||building==='plot'||building==='relocate'||!!project||!!floorPlan?.confirmExit
  if(bar.hidden) return
  const [name,price]=buildables[building]
  const instruction=placementError||(building==='crane'?craneHint(worksite()):building==='door'?'Freien Durchgang anklicken':
    strokes.includes(building)?'Feld anklicken oder über die Karte ziehen':'Grünes Feld wählen')
  bar.classList.toggle('issue',!!placementError)
  const details=[tr(name),sizeLabel(building,worksite().rot),tr(mark(price)),tr(instruction)]
  if(canRotate()&&!pointer.touch) details.push(tr('Drehen mit Rechtsklick, R oder Leertaste'))
  setLabel(bar,details.join(' · '))
}

// A palette entry points to every installed copy. A map hover picks just one.
function previewParts(s,view) {
  const type=view.hover
  if(view.item) return [view.item]
  if(/^press\d+$/.test(type)) return [s.presses[+type.slice(5)]]
  const parts=s.objects.filter(o=>o.type===type)
  if(type==='press') parts.push(...s.presses.filter(p=>!p.removed))
  if(type==='bench'||type==='store') parts.push(...s.fittings.filter(o=>paletteType(o)===type))
  if(type==='hall') parts.push({x:0,y:0,w:13,d:10})
  if(type==='wall') for(let y=1;y<9;y++) {
    if(fixedWall(s,5,y)) parts.push({x:5,y,w:1,d:1})
  }

  // Show the exact remedy the inspection would order, without placing it.
  if(type==='door') {
    if(!view.hoverRow) return [...s.doors].map(y=>({x:5,y,w:1,d:1}))
    const rows=floorPlan?doors:[nextPassage(s)]
    for(const y of rows) if(y!==undefined&&!s.doors.has(y)&&!s.gaps?.includes(y)) parts.push({x:5,y,w:1,d:1})
  }
  if(type==='buffer'&&!parts.length&&s.money>=buildables.buffer[1]) {
    const sites=queueMap(s).queues[paceSetter(s)].sites||[]
    for(const [x,y] of sites) parts.push({x,y,w:1,d:1})
  }
  if(type==='fence'&&protection(s)<3) parts.push(...(safetyFence(s)?.cells||[]))
  if(type==='fan'&&!floorPlan) parts.push(...uncovered(s))
  return parts
}

function drawToolPreview(s,view) {
  view.marks=null
  view.sites=null
  const type=view.hover
  if(!type||mapModes.includes(type)) return
  const parts=previewParts(s,view)
  if(parts.length) {
    // Batch the glow into one stroke even for long paths and fences.
    view.marks=[]
    ctx.beginPath()
    for(const part of parts) {
      const {x,y,w=2,d=2}=constructionPose(s,part)
      if(!inDistrictView(x+w/2,y+d/2,320)) continue
      view.marks.push([x,y,w,d])
      tracePlot(ctx,x,y,w,d)
    }
    if(view.marks.length) neonStroke()
    return
  }

  // Empty categories preview legal anchors. Buffer sites already use the bottleneck map.
  if(!floorPlan||type==='buffer'||type==='door'||view.lit?.classList.contains('locked')) return
  view.sites=drawOpenTiles(s,type==='duct'?'fan':type)
}

// Reuse the game's placement checks for the green anchor squares. Camera movement costs no new search.
let openTiles
function drawOpenTiles(s,type) {
  const key=[type,s.rot,s.revision,type==='dock'?s.money:s.money>=buildables[type][1]].join('/')
  if(openTiles?.state!==s||openTiles.key!==key) {
    const tiles=[]
    const draft=projectPairs[type]?{...s,money:Infinity}:null
    for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
      if(!owned(s,x,y)) continue
      const o=footprint(type,x,y,s.rot)
      const issue=draft?projectIssue(draft,o):buildingIssue(s,o,undefined,isWallPanel(type))
      if(!issue&&(type!=='dock'||!layout(s,type,[x,y],[x,y]).issue)) tiles.push([x,y])
    }
    openTiles={state:s,key,tiles}
  }
  for(const [x,y] of openTiles.tiles) tile(x+.055,y+.055,.025,.89,.89,'#53dfaa93','#227b65',1.8)
  return openTiles.tiles
}

function drawBuildSites(s) {
  if(project) return projectSites(s)
  if(!building||building==='plot'||building==='door'||building==='crane'||strokes.includes(building)) return
  if(building==='buffer') return drawRackSites(s,rackTarget)
  const tiles=drawOpenTiles(s,building)
  if(rescueGear.includes(building)&&pointer.x>=0) {
    const [x,y]=tileUnderPointer()
    if(tiles.some(([i,j])=>i===x&&j===y)) drawSafetyRange(s,x,y)
  }
}
