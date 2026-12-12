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
  const attr=sidebar?'data-choice="'+pick+'"':'data-action="'+(locked?pick:'construct:'+type)+'"'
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
  $('#project').hidden=!building||!project
  if(!$('#project').hidden) projectInstructions()
  bar.hidden=!!floorPlan||!building||building==='plot'||!!project
  if(bar.hidden) return
  const [name,price]=buildables[building]
  const instruction=placementError||(building==='door'?'Freien Durchgang anklicken':strokes.includes(building)?'Zum Bauen über die Karte ziehen':'Grünes Feld wählen')
  bar.classList.toggle('issue',!!placementError)
  setLabel(bar,[tr(name),sizeLabel(building,state.rot),tr(mark(price)),tr(instruction)].join(' · '))
}

// Reuse the game's placement checks for the green anchor squares. Camera movement costs no new search.
let openTiles
function drawBuildSites(s) {
  if(project) return projectSites(s)
  if(!building||building==='plot'||building==='door'||strokes.includes(building)) return
  if(building==='buffer') return drawRackSites(s,rackTarget)
  const key=[building,s.rot,s.revision,s.money>=buildables[building][1]].join('/')
  if(openTiles?.state!==s||openTiles.key!==key) {
    const tiles=[]
    for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
      if(!owned(s,x,y)) continue
      const o=footprint(building,x,y,s.rot)
      if(!buildingIssue(s,o)) tiles.push([x,y])
    }
    openTiles={state:s,key,tiles}
  }
  for(const [x,y] of openTiles.tiles) tile(x+.055,y+.055,.025,.89,.89,'#53dfaa93','#227b65',1.8)
  if(rescueGear.includes(building)&&pointer.x>=0) {
    const [x,y]=tileUnderPointer()
    if(openTiles.tiles.some(([i,j])=>i===x&&j===y)) drawSafetyRange(s,x,y)
  }
}
