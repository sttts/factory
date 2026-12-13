'use strict'

// Research can give a factory an early start. A future design stays in the research tree until then.
function buildTech(type) {
  return (departments[type]||devices[type])?.[2]
}
function listedForConstruction(s,type) {
  if(type==='aed') return year(s)>=aedYear
  const tech=buildTech(type)
  return tech===undefined||hasTech(s,tech)||techniques[tech][1]<=year(s)
}
function sizeLabel(type,rot=0) {
  const {w,d}=footprint(type,0,0,rot)
  return w+' × '+d
}

// The left palette and the main window share prices, dimensions, art and action labels.
function buildOption(s,type,sidebar=false) {
  const [name,price]=buildables[type]
  const tech=buildTech(type)
  const staged=projectPairs[type]||type==='duct'
  const locked=tech!==undefined&&!hasTech(s,tech)
  const pick=locked?'unlock:'+tech:type
  const attr=sidebar?'data-choice="'+pick+'" data-map="'+type+'"':'data-action="'+(locked?pick:'construct:'+type)+'"'
  return '<button class="build-option'+(locked?' locked':'')+'" '+attr+' data-plan="'+type+'" '+(!locked&&!staged&&s.money<price?'disabled':'')+'>'+
    '<canvas aria-hidden="true"></canvas><span><strong>'+name+'</strong><small>'+sizeLabel(type)+' · '+(locked?'Forschung':mark(price))+'</small></span>'+
    '<em>'+(locked?'Labor':staged?'Planen':'Platzieren')+'</em></button>'
}
function buildPanel(s) {
  const list=Object.keys(buildables).filter(type=>listedForConstruction(s,type))
  return button('Konstruktionsmodus','blueprint',!!s.remodel)+paragraph('Erst beim Platzieren bezahlst du. Grün zeigt freie Bauplätze.')+
    group(link('Grundstücke','district'),link('Ansichten','overlays'),link('Vorfertigung','parts'),link('Produktkatalog','catalog'),link('Hafen & Umwelt','water'),link('Gleisanschluss','rail'))+
    '<div class="build-list">'+list.map(type=>buildOption(s,type)).join('')+'</div>'
}

function paintBuildSample(s,o) {
  const {type,x,y,w,d}=o
  if(['path','hall','road','dock'].includes(type)) {
    block(x,y,0,w,d,.12,type==='road'?darkSteel:type==='dock'?steel:wood)
    if(type==='road') tile(x+.1,y+.44,.13,.8,.12,'#fff2cd')
    if(type==='dock') for(let i=0;i<10;i++) tile(x+i*.2,y+.8,.13,.2,.2,i%2?ink:'#ffbf31')
  } else if(type==='door') {
    for(const n of [0,.9]) block(x+.4,y+n,0,.22,.1,1.56,steel)
    block(x+.4,y,1.56,.22,1,.17,green)
  } else equipment(s,-1,o)
}
function drawBuildSamples(root,s) {
  const previous=ctx
  for(const canvas of root.querySelectorAll('[data-plan] canvas')) {
    const o=footprint(canvas.parentElement.dataset.plan,0,0,0)
    canvas.width=160
    canvas.height=128
    setup(canvas.getContext('2d'))
    const scale=Math.min(1.45,146/((o.w+o.d)*dx),118/((o.w+o.d)*dy+100))
    ctx.translate(80-(o.w-o.d)*dx*scale/2,120-(o.w+o.d)*dy*scale)
    ctx.scale(scale,scale)
    for(let i=0;i<o.w;i++) for(let j=0;j<o.d;j++) tile(i,j,0,1,1,'#93d8bc','#226459',2)
    paintBuildSample(s,o)
  }
  setup(previous)
}

let placementError=''
function buildInstructions() {
  const bar=$('#buildInstructions')
  $('#project').hidden=!building||!project||!!floorPlan?.confirmExit
  if(!$('#project').hidden) projectInstructions()
  bar.hidden=!!floorPlan||!building||building==='plot'||!!project
  if(bar.hidden) return
  const [name,price]=buildables[building]
  const instruction=placementError||(building==='door'?'Freien Durchgang anklicken':strokes.includes(building)?'Zum Bauen über die Karte ziehen':'Grünes Feld wählen')
  bar.classList.toggle('issue',!!placementError)
  setLabel(bar,[tr(name),sizeLabel(building,state.rot),tr(mark(price)),tr(instruction)].join(' · '))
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
    const rows=activeGroup?doors:[nextPassage(s)]
    for(const y of rows) if(y!==undefined&&!s.doors.has(y)&&!s.gaps?.includes(y)) parts.push({x:5,y,w:1,d:1})
  }
  if(type==='buffer'&&!parts.length&&s.money>=buildables.buffer[1]) {
    const sites=queueMap(s).queues[paceSetter(s)].sites||[]
    for(const [x,y] of sites) parts.push({x,y,w:1,d:1})
  }
  if(type==='fence'&&protection(s)<3) parts.push(...(safetyFence(s)?.cells||[]))
  if(type==='fan'&&!activeGroup) parts.push(...uncovered(s))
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
  if(!activeGroup||type==='buffer'||type==='door'||view.lit?.classList.contains('locked')) return
  view.sites=drawOpenTiles(s,type==='duct'?'fan':type)
}

// Reuse the game's placement checks for the green anchor squares. Camera movement costs no new search.
let openTiles
function drawOpenTiles(s,type) {
  const key=[type,s.rot,s.revision,s.money>=buildables[type][1]].join('/')
  if(openTiles?.state!==s||openTiles.key!==key) {
    const tiles=[]
    const draft=projectPairs[type]?{...s,money:Infinity}:null
    for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
      if(!owned(s,x,y)) continue
      const o=footprint(type,x,y,s.rot)
      const issue=draft?projectIssue(draft,o):buildingIssue(s,o)
      if(!issue) tiles.push([x,y])
    }
    openTiles={state:s,key,tiles}
  }
  for(const [x,y] of openTiles.tiles) tile(x+.055,y+.055,.025,.89,.89,'#53dfaa93','#227b65',1.8)
  return openTiles.tiles
}

function drawBuildSites(s) {
  if(project) return projectSites(s)
  if(!building||building==='plot'||building==='door'||strokes.includes(building)) return
  if(building==='buffer') return drawRackSites(s,rackTarget)
  const tiles=drawOpenTiles(s,building)
  if(rescueGear.includes(building)&&pointer.x>=0) {
    const [x,y]=tileUnderPointer()
    if(tiles.some(([i,j])=>i===x&&j===y)) drawSafetyRange(s,x,y)
  }
}
