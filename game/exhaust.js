'use strict'

// The pollution reading can still be high while the air clears. Do not prescribe a second extractor.
function liveExhaust(s) {
  return exhaustMap(s,climateSources(s,true,true))
}
function clearingAir(s) {
  const {fans,leaks}=liveExhaust(s)
  return !!fans.length&&!leaks.length
}

// Prefer the actual break, even if its machine is idle or sharing reach with another pickup.
function damagedVent(s) {
  const {fans,leaks}=liveExhaust(s)
  return s.objects.find(o=>o.type==='fan'&&!(o.buildUntil>s.time)&&!fans.includes(o))||leaks[0]
}

// A fumes stoppage affects clean machines too. Trace a real emitter if the inspected one just waits.
function leakingMachine(s,target) {
  const {leaks}=liveExhaust(s)
  return leaks.includes(target)?target:leaks[0]
}

function exhaustTarget(s,target) {
  if(target) return s.objects.includes(target)||s.presses.includes(target)&&!target.removed?target:null
  const {leaks}=s.design?draftExhaust(s):liveExhaust(s)
  return leaks[0]||climateSources(s,true)[0]?.p||s.presses.find(p=>!p.removed)
}

// Ask the same matching algorithm as production to reserve a pickup even when the job is paused.
function draftExhaust(s) {
  const sources=climateSources(s,true,true).filter(a=>a.dirty)
  for(const p of s.ventTargets||[]) {
    if(p&&!sources.some(a=>a.p===p)) sources.push({p,dirty:true})
  }
  return exhaustMap(s,sources,false)
}

// Prefer nearby free space. Reject blocked aisles and incompatible equipment before routing.
function* ventSites(s,type,at) {
  const sites=[]
  const view={...s,money:Infinity}
  const distance=o=>type==='fan'?fanDistance(o,at):Math.abs(o.x-at.x)+Math.abs(o.y-at.y)
  for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
    if(!owned(s,x,y)) continue
    const site=footprint(type,x,y,0)
    if(type==='fan'&&(distance(site)>fanReach||!hallTile(s,x,y))) continue
    if(type==='stack'&&hallTile(s,x,y)) continue
    sites.push(site)
  }
  sites.sort((a,b)=>distance(a)-distance(b))
  for(const site of sites) {
    if(s.objects.some(o=>o.raised&&onMap(site,o.x,o.y))||projectIssue(view,site)) continue
    yield site
  }
}

// Test the whole occupied floor, including workplaces and the route from the stairs to the gate.
// Budget is checked at order time so an unaffordable proposal can still be edited.
function ventReview(s,q) {
  const plan=newRemodel(s)
  editRemodel(plan,{kind:'pair',quote:q})
  const result=reviewRemodel(plan)
  if(result.issue==='Zu wenig Geld') result.issue=''

  // A chimney can miss both loading points yet cut off the only route between them.
  if(!result.issue&&!liftLaneOpen(plan.draft)&&liftLaneOpen(s)) result.issue='Staplerweg freihalten'
  return result
}

function ventProposal(s,source,fan,stacks) {
  const path=pipeRoute(s,fan,stacks,true)
  if(!path) return {issue:'Kein Weg zum Schornstein.'}
  const items=path.filter(o=>!s.objects.includes(o))
  const pickup={press:s.presses.indexOf(source),object:s.objects.indexOf(source)}
  const quote={source,fan,path,items,pickup,stack:path.at(-1),cost:0,issue:''}
  if(items.length) {
    const {issue,cost,duration}=ventReview(s,quote)
    Object.assign(quote,{issue,cost,duration})
  }
  return quote
}

// Reuse a suitable extractor or chimney before looking for a new one. A blocked site is not a dead end.
function findVent(s,origin,live) {
  const fans=s.objects.filter(o=>o.type==='fan'&&hallTile(s,o.x,o.y))
  const component=['duct','stack','fan'].includes(origin.type)
  const fixed=origin.type==='fan'?origin:component&&fans.length?pipeRoute(s,origin,fans,true)?.at(-1):null
  const source=fixed?live.serving.get(fixed)||intakeSource(s,fixed):component?exhaustTarget(s):origin
  if(!source) return {fan:fixed,items:[],issue:'Keine Maschine in Reichweite.'}
  const available=fans.filter(f=>fanDistance(f,source)<=fanReach&&(!live.serving.has(f)||live.serving.get(f)===source))
  const priority=f=>live.serving.has(f)?0:live.fans.includes(f)?1:2
  available.sort((a,b)=>priority(a)-priority(b)||fanDistance(a,source)-fanDistance(b,source))
  const installed=origin.type==='stack'?[origin]:s.objects.filter(o=>o.type==='stack'&&!hallTile(s,o.x,o.y))
  let stackSites
  const failure={source,items:[],issue:'Kein freier Platz für eine Absaugung im Umkreis von fünf Feldern.'}
  function* candidates() {
    if(fixed) yield fixed
    else {
      yield* available
      yield* ventSites(s,'fan',source)
    }
  }
  for(const fan of candidates()) {
    failure.fan=fan
    // Reject a blocked indoor workplace once, before trying every chimney in the yard.
    if(!s.objects.includes(fan)) {
      const plan=newRemodel(s)
      editRemodel(plan,{kind:'add',cells:[fan]})
      const {issue}=reviewRemodel(plan)
      if(issue&&issue!=='Kein Weg zum Schornstein.'&&issue!=='Zu wenig Geld') {
        failure.issue=issue
        continue
      }
    }

    if(installed.length) {
      const offer=ventProposal(s,source,fan,installed)
      if(!offer.issue) return offer
      failure.issue=offer.issue
      if(origin.type==='stack') continue
    }
    stackSites??=Array.from(ventSites(s,'stack',fan))
    const choices=stackSites.slice()
    if(!choices.length&&!installed.length) failure.issue='Draußen fehlt ein freies Feld für den Schornstein.'
    while(choices.length) {
      const offer=ventProposal(s,source,fan,choices)
      if(!offer.issue) return offer
      failure.issue=offer.issue
      if(!offer.stack||offer.issue==='Absaugung für diese Maschine außer Reichweite oder belegt.'||
          offer.issue==='Kein Platz im Werk.'||offer.issue==='Nicht verfügbar') break
      choices.splice(choices.indexOf(offer.stack),1)
    }
  }
  return failure
}

// A filter treats future emissions across the works. It neither replaces the duct nor erases this month's fees.
function filterOffer(s,quote) {
  const view={...s,objects:s.objects.concat(quote.items)}
  for(const filter of ventSites(view,'filter',quote.stack)) {
    const items=[...quote.items,filter]
    const full={...quote,items,filter}
    const {issue,cost,duration}=ventReview(s,full)
    if(!issue) return {...full,cost,duration}
  }
}

const traces=new WeakMap()
function traceExhaust(s,target) {
  const origin=exhaustTarget(s,target)
  if(!origin) return
  const live=s.design?draftExhaust(s):liveExhaust(s)
  const high=Math.max(s.water.last.smoke,s.water.current.smoke)>count(s,'filter')*monthlyCapacity.filter
  const filter=year(s)>=1980&&high
  const key=[s.revision,!!s.remodel,filter,...live.sources.map(o=>cell(o.x,o.y)),...live.fans.map(o=>cell(o.x,o.y))].join('/')
  const prev=traces.get(s)
  if(prev?.origin===origin&&prev.key===key) return prev.quote
  const quote=findVent(s,origin,live)
  if(!quote.issue&&filter&&!s.remodel) {
    quote.withFilter=filterOffer(s,quote)
    if(!quote.withFilter) quote.filterIssue='Kein Platz im Werk.'
  }
  traces.set(s,{origin,key,quote})
  return quote
}

// Return to the same live connection after ordering. Its countdown ends at the physical handover.
function inspectExhaust(s,origin,remedy,visitor) {
  const target=exhaustTarget(s,origin)
  if(!target) return openPanel('overlays')
  const previous=panels.lastElementChild
  openPanel('exhaust',target)
  const win=panels.lastElementChild
  if(win?.dataset.kind!=='exhaust') return
  win.exhaustRemedy=remedy
  win.exhaustVisitor=visitor
  if(previous&&previous!==win) win.returnTo=previous
  updateUI(true)
  frameMachine(s,true)
}

// A catalogue visit can inspect a draft whose equipment differs from the live workshop.
function ductQuote(s,win) {
  const target=win?.exhaustSource
  if(!floorPlan?.visit) return traceExhaust(s,target)
  const d=floorPlan.draft
  const p=target&&(d.presses[s.presses.indexOf(target)]||d.objects.find(o=>o.lot===s.objects.indexOf(target)))
  return traceExhaust(d,p)
}
function planDucts(s,win,filter=false) {
  const base=ductQuote(s,win)
  const q=filter?base?.withFilter:base
  if(!q||q.issue||!q.items.length||!preparePlan()) return
  const {press,object}=q.pickup
  if(win.exhaustRemedy) floorPlan.remedy=win.exhaustRemedy
  floorPlan.exhaustSource=win.exhaustSource||s.presses[press]||s.objects[floorPlan.draft.objects[object]?.lot]
  floorPlan.layer='exhaust'
  const first=floorPlan.draft.objects.length
  queueChange({kind:'pair',quote:q})

  // Centre on this connection, preserving any earlier edits in the same quote.
  const added=worksite().objects.slice(first)
  const part=added.find(o=>o.type==='duct')||added[0]
  if(!part) return

  // The quote is an extra step between the worker’s visit and the editable route.
  if(win.exhaustVisitor&&waitingFor===win.exhaustVisitor) floorPlan.visitor=win.exhaustVisitor
  floorPlan.selection=part
  frameMachine(s)
  focusMap(...joint(part),1.5)
  const panel=$('#planner')
  if(panel.offsetTop>camera.height/3) camera.v+=(camera.height-panel.offsetTop)/2/(baseScale()*camera.zoom)
  updateUI(true)
}

function ductPanel(s,win,readOnly=false) {
  const q=ductQuote(s,win)
  const manual=button('Abluftanlage planen','construct:fan',!!s.remodel)
  if(!q) return readOnly?climateReport(s,false):manual
  const site=floorPlan?.visit?floorPlan.draft:s
  const {source,fan,stack,path,items,issue,cost,withFilter}=q
  const until=path&&Math.max(...path.map(o=>o.buildUntil||0))
  const coords=o=>(o.x+1)+' / '+(o.y+1)
  const location=o=>row(buildables[o.type][0],coords(o)+' · '+(items.includes(o)?mark(o.cost):'Vorhanden'))
  const rule='Pro Abgasquelle eine Absaugung im Umkreis von fünf Feldern. Leitungen müssen bis zum Schornstein reichen.'
  const status=issue||(items.length?'Anschluss fehlt':until>s.time?'Im Bau · ≈ '+countdown(until-s.time)+' s':'Angeschlossen')
  const sourceCard=source?row(stationData(site,source).name,airReading(machineAir(site,source))):''
  const range=source&&fan?row('Abstand / Reichweite',cents.format(fanDistance(fan,source))+' / '+fanReach):''
  const sleeves=path?wallCrossings(site,path):[]
  const ducts=path?.filter(o=>o.type==='duct')||[]
  const parts=path?row('Luftleitung',ducts.length+' · '+mark(ducts.filter(o=>items.includes(o)).length*buildables.duct[1]))+
    row('Wanddurchführung',sleeves.length+' · '+mark(0)):''
  const summary='<b>'+status+'</b>'+sourceCard+range+(fan?location(fan):'')+parts+(stack?location(stack):'')
  const offer=items.length&&!issue?row('Bauzeit',countdown(q.duration)+' s')+
    group(button('In den Plan · '+mark(cost),readOnly?'inspection:ductQuote':'ductQuote',!!s.remodel)):''
  const route=path?'<details data-fold="duct-path"><summary>Leitungsverlauf</summary>'+
    path.map(o=>(sleeves.includes(o)?row('Wanddurchführung',coords(o)):'')+location(o)).join('')+'</details>':''
  const fix=offer?'<section class="finding urgent"><strong>Fehlt</strong>'+location(items.find(o=>o.type==='duct')||items[0])+offer+
    paragraph('Bis zur Bestätigung ist der Plan kostenlos.')+'</section>':''
  if(readOnly) return summary+fix+route
  const back=win?.returnTo?.isConnected?button('← Zurück','stationBack'):''
  const filter=withFilter?paragraph('Der Filter senkt künftige Rauchabgaben im ganzen Werk.')+
    row('Rauchfilter',coords(withFilter.filter)+' · '+mark(withFilter.filter.cost))+
    group(button((items.length?'Mit Rauchfilter':'Rauchfilter')+' · '+mark(withFilter.cost)+' · '+countdown(withFilter.duration)+' s','ductQuote:filter')):''
  const progress=win?.exhaustRemedy&&s.problemFollowup?.action==='exhaust'?problemFollowup(s):''
  return summary+progress+fix+filter+(q.filterIssue?paragraph('Rauchfilter · '+q.filterIssue):'')+
    (count(site,'filter')?row('Rauchfilter · Vorhanden',count(site,'filter')):'')+route+
    group(back,floorPlan?.visit?'':button('Übersicht','flowFit'),manual)+paragraph(rule)+
    climateReport(site,false)+row('Heißeste Stelle',degrees(airPeak(site,1).peak)+' °C')+
    group(hotMachines(site).length?inspectionButton('Alle auf Normaltempo','slow'):'',link('Ansichten','overlays'))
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
