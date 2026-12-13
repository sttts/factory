'use strict'

// The pollution reading can still be high while the air clears. Do not prescribe a second extractor.
function liveExhaust(s) {
  return exhaustMap(s,climateSources(s,true,true))
}
function clearingAir(s) {
  const {fans,leaks}=liveExhaust(s)
  return !!fans.length&&!leaks.length
}

function exhaustTarget(s,target) {
  if(target) return s.objects.includes(target)||s.presses.includes(target)&&!target.removed?target:null
  return liveExhaust(s).leaks[0]||climateSources(s,true)[0]?.p||s.presses.find(p=>!p.removed)
}

// Suggest only positions the ordinary planning tool permits. The player can undo or revise the quote.
function ventSite(s,type,at) {
  const view={...s,money:Infinity}
  let choice,best=Infinity
  for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
    if(!owned(s,x,y)) continue
    const site=footprint(type,x,y,0)
    const distance=type==='fan'?fanDistance(site,at):Math.abs(x-at.x)+Math.abs(y-at.y)
    if(distance>=best||type==='fan'&&distance>fanReach) continue
    if(s.objects.some(o=>o.raised&&o.x===x&&o.y===y)||projectIssue(view,site)) continue
    choice=site
    best=distance
  }
  return choice
}

const traces=new WeakMap()
function traceExhaust(s,target) {
  const origin=exhaustTarget(s,target)
  if(!origin) return
  const {serving,sources}=liveExhaust(s)
  const fans=s.objects.filter(o=>o.type==='fan')
  const component=['duct','stack','fan'].includes(origin.type)
  const prev=traces.get(s)
  const cached=prev?.origin===origin&&prev.revision===s.revision
  let source=component?null:origin
  let fan
  if(component) {
    if(origin.type==='fan') fan=origin
    else if(cached) fan=prev.fan
    else if(fans.length) fan=pipeRoute(s,origin,fans,true)?.at(-1)
    source=fan?serving.get(fan)||intakeSource(s,fan):exhaustTarget(s)
  } else {
    const near=fans.filter(f=>fanDistance(f,source)<=fanReach).sort((a,b)=>fanDistance(a,source)-fanDistance(b,source))
    fan=near.find(f=>serving.get(f)===source)||near.find(f=>!serving.has(f))
    if(!fan&&!sources.includes(source)&&climateSources(s,true).some(a=>a.p===source&&a.fast)) fan=near[0]
  }

  // Site selection and route finding depend on construction changes, not on the animation clock.
  if(cached&&prev.source===source&&prev.fan===fan) return prev.quote
  const installed=fan
  if(!fan&&source) fan=ventSite(s,'fan',source)
  const stacks=origin.type==='stack'?[origin]:s.objects.filter(o=>o.type==='stack')
  if(!stacks.length&&fan) {
    const site=ventSite(s,'stack',fan)
    if(site) stacks.push(site)
  }
  const path=fan&&stacks.length?pipeRoute(s,fan,stacks,true):null
  const items=path?path.filter(o=>!s.objects.includes(o)):[]
  const cost=items.reduce((sum,o)=>sum+o.cost,0)
  const issue=!fan||!source?'Keine Maschine in Reichweite.':!path?'Kein Weg zum Schornstein.':''
  const quote={source,fan,path,items,cost,issue,stack:path?path.at(-1):stacks[0]}
  traces.set(s,{origin,source,fan:installed,revision:s.revision,quote})
  return quote
}

// Return to the same live connection after ordering. Its countdown ends at the physical handover.
function inspectExhaust(s,origin) {
  const target=exhaustTarget(s,origin)
  if(!target) return openPanel('overlays')
  const previous=panels.lastElementChild
  openPanel('exhaust',target)
  const win=panels.lastElementChild
  if(win&&previous&&previous!==win) win.returnTo=previous
  updateUI(true)
  frameMachine(s,true)
}
function planDucts(s,win) {
  const q=traceExhaust(s,win.exhaustSource)
  if(!q||q.issue||!q.items.length) return
  startPlanner()
  if(!floorPlan) return
  floorPlan.exhaustSource=win.exhaustSource
  queueChange({kind:'pair',quote:q})

  // Centre on the missing part, even if the previous view was a distant works.
  const part=floorPlan.result.added.find(o=>o.type==='duct')||floorPlan.result.added[0]
  if(!part) return
  floorPlan.selection=part
  frameMachine(s)
  focusMap(...joint(part),1.5)
  const panel=$('#planner')
  if(panel.offsetTop>camera.height/3) camera.v+=(camera.height-panel.offsetTop)/2/(baseScale()*camera.zoom)
  updateUI(true)
}

function ductPanel(s,win,readOnly=false) {
  const q=traceExhaust(s,win?.exhaustSource)
  const manual=button('Abluftanlage planen','construct:fan',!!s.remodel)
  if(!q) return readOnly?climateReport(s,false):manual
  const {source,fan,stack,path,items,issue,cost}=q
  const until=path&&Math.max(...path.map(o=>o.buildUntil||0))
  const coords=o=>(o.x+1)+' / '+(o.y+1)
  const location=o=>row(buildables[o.type][0],coords(o))
  const rule='Pro Abgasquelle eine Absaugung im Umkreis von fünf Feldern. Leitungen müssen bis zum Schornstein reichen.'
  const status=issue||(items.length?'Anschluss fehlt':until>s.time?'Im Bau · ≈ '+countdown(until-s.time)+' s':'Angeschlossen')
  const sourceCard=source?row(stationData(s,source).name,airReading(machineAir(s,source))):''
  const range=source&&fan?row('Abstand / Reichweite',cents.format(fanDistance(fan,source))+' / '+fanReach):''
  const parts=path?row('Luftleitung',path.filter(o=>o.type==='duct').length)+row('Wanddurchführung',wallCrossings(s,path).length):''
  const summary='<b>'+status+'</b>'+sourceCard+range+(fan?location(fan):'')+parts+(stack?location(stack):'')
  if(readOnly) return summary+items.map(location).join('')
  const fix=items.length&&!issue?'<section class="finding urgent"><strong>Fehlt</strong>'+items.map(location).join('')+
    group(button('In den Plan · '+mark(cost),'ductQuote',!!s.remodel))+paragraph('Bis zur Bestätigung ist der Plan kostenlos.')+'</section>':''
  const back=win?.returnTo?.isConnected?button('← Zurück','stationBack'):''
  return summary+fix+group(back,button('Übersicht','flowFit'),issue?manual:'')+paragraph(rule)+
    climateReport(s,false)+row('Heißeste Stelle',degrees(airPeak(s,1).peak)+' °C')+
    group(hotMachines(s).length?inspectionButton('Alle auf Normaltempo','slow'):'',link('Ansichten','overlays'))
}

// Use the material flow map keys and show the capture radius in floor space.
function ductFlow(s,target) {
  const {source,fan,path,items,issue}=traceExhaust(s,target)
  const nodes=[],links=[],range=[]
  const id=o=>s.presses.includes(o)?'press'+s.presses.indexOf(o):'obj:'+s.objects.indexOf(o)
  if(source) nodes.push({id:id(source),pose:source,point:equipmentPoint(source),level:'selected',
    name:stationData(s,source).name,detail:airReading(machineAir(s,source))})
  if(fan) {
    for(let i=0;i<=48;i++) {
      const t=i*Math.PI/24
      range.push([fan.x+.5+fanReach*Math.cos(t),fan.y+.5+fanReach*Math.sin(t),.04])
    }
    const gap=items.find(o=>o.type==='duct')
    for(const o of path||[fan]) {
      const missing=items.includes(o)
      const point=[o.x+.5,o.y+.5,2.06]
      const name=o.type==='duct'&&o!==gap?'':buildables[o.type][0]
      const node={id:id(missing?target:o),point,name,pose:o,level:o===fan?'input':'output',
        status:missing?'Fehlt':o===fan?issue:'',blocked:missing||o===fan&&!!issue}
      if(missing&&o.type==='duct') node.breakAt=point
      if(nodes.length) links.push({from:nodes.at(-1),to:node,via:[]})
      nodes.push(node)
    }
  }
  return {nodes,links,range,queues:new Set()}
}
