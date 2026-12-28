'use strict'

const pressureNames={free:'Reserve',busy:'Knapp',limit:'Engpass',waiting:'Wartet',back:'Rückstau'}
const pressureHistory=new WeakMap()

// Live overlays, speech and the strip share one diagnosis. Do not write presentation timers to a save.
function readPressure(s) {
  const prior=pressureHistory.get(s)
  const report=productionDiagnosis(s)
  const root=report.primary
  const same=root&&prior?.primary?.key===root.key&&prior.primary.reason===root.reason&&prior.job===s.job
  report.since=same?prior.since:s.time
  report.job=s.job
  report.age=motionSeconds(s.time-report.since)
  pressureHistory.set(s,report)
  return report
}

function productionItem(s,report=readPressure(s)) {
  const issues=report.ranked.filter(r=>r.level!=='opportunity')
  const root=issues[0],count=issues.length
  const tool=$('#tools [data-tool=constraints]')
  if(tool) {
    const label=tr('Engpässe')+' · '+tr('Offene Ursachen')+' '+count
    if(tool.getAttribute('aria-label')!==label) tool.setAttribute('aria-label',label)
    if(tool.dataset.count!==String(count)) tool.dataset.count=String(count)
  }

  // The diagnosis groups crew overload and busy stations together. Both still produce.
  const stopped=report.primary&&report.primary.kind!=='busy'
  let detail=root?.reason||(s.job||report.line?'Läuft':'Kein Auftrag')
  if(root?.kind==='overload') detail='Personal am Limit'
  if(root?.kind==='busy') detail=stages[root.stage].name+' · Engpass'
  return {key:'production',title:'Produktion',panel:'production',id:root?.id,detail,left:null,progress:report.ratio,
    flow:{steps:root?.steps||report.steps,rates:root?.level==='risk'?root.capacity:report.rates,
      line:root?.line||report.line,stage:root?.stage},
    service:['wear','repair'].includes(root?.kind)?root.line||root.target:null,
    tone:stopped?'late':root?'soon':'normal'}
}

function pressureActions(s,r) {
  if(!r) return s.job?link('Materialfluss','production'):link('Kundenanfragen','product')
  const fix=remedyFor(s,r.reason)
  const action=fix?button(fix.label,fix.action):''
  if(r.kind==='equipment') return button('Fertigung planen','finishPlan:'+r.product)
  const study=id=>hasTech(s,id)?'':button(techniques[id][0],'upgradePath:'+id)
  if(r.part) return button(departments[r.part][0],'component:'+r.part)+link('Vorfertigung','parts')+study(departments[r.part][2])
  if(r.incoming||r.key==='stock:'+r.product) {
    const priority=['panel:crew','panel:bank','panel:storage'].includes(fix?.action)?action:''
    return priority+button('Einkauf','supplyFor:'+r.product)+(fix?.action==='panel:storage'?'':link('Lager','storage'))
  }
  if(r.key==='plant') return link(s.incident?'Arbeitsschutz':'Belegschaft',s.incident?'safety':'crew')
  if(r.kind==='staff') return link('Belegschaft','crew')+link('Einstellen','hire')
  if(r.target?.lineId||isFinisher(r.target?.type)) return button('Maschine zeigen','locateTool:'+r.target.type+'-'+cell(r.target.x,r.target.y))
  if(r.stage==='cart') {
    const plan=r.reason==='Durchgang blockiert'?passageAction(s):''
    return plan+link('Teilewagen','cart')+link('Materialfluss','production')+study(14)
  }
  if(r.stage==='pack') {
    const belt=hasTech(s,9)?button('Förderband','construct:conveyor'):button('Rollenbahnen','upgradePath:9')
    return link('Packtisch','table0')+link('Einstellen','hire')+(deviceActive(s,'conveyor')?study(16):belt)
  }
  if(r.stage==='lift') return link('Versand','shipping')+link('Belegschaft','crew')+study(10)
  const index=s.presses.indexOf(r.target)
  if(action) return action
  if(s.finishRun) {
    const o=activeFinisher(s)
    return o?button(buildables[o.type][0],'locateTool:'+o.type+'-'+cell(o.x,o.y)):link('Materialfluss','production')
  }
  return index>=0?link(s.presses[index].name,'press'+index):link(s.presses[0].name,'press0')+link(s.presses[1].name,'press1')
}

// Keep a selection on the window that owns it. Closing, switching games and returning
// from construction can all replace that window even while the factory stays visible.
const problemLabels={fault:'Störungen im Betrieb',risk:'Risiken im Blick',opportunity:'Optimierungspotenzial'}
const reducedMap=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
let stillMap
try {
  const saved=localStorage.getItem('factory-still-map')
  if(saved!==null) stillMap=saved==='on'
} catch { /* Honour the system setting when storage is disabled. */ }

function problemReducedMotion() { return stillMap??reducedMap?.matches??false }
function problemSelection(s) {
  if(s!==state) return null
  return toolView?.key==='constraints'?toolView.problemId:$('#win-production')?.problemId
}
function problemById(s,id) {
  return productionDiagnosis(s).ranked.find(r=>r.id===id)
}

function showProblem(id) {
  if(floorPlan||decisionDesk.open||state.lost) return
  if(!productionDesk(panels.lastElementChild)&&toolView?.key!=='constraints') openTool('constraints')
  const win=productionDesk(panels.lastElementChild)?panels.lastElementChild:$('#win-constraints')
  if(!win) return
  const cause=id&&problemById(state,id)
  const scope=cause&&!cause.lines.has(win.scope)?[...cause.lines][0]:win.scope
  if(win.deskTab!=='issues'||win.review||scope!==win.scope) setDeskPage(state,win,'issues',scope,0)
  const owner=toolView?.key==='constraints'?toolView:win
  const content=win.querySelector('.content')
  const previous=owner.problemId
  if(!previous) win.overviewScroll=content.scrollTop
  owner.problemId=cause?.id
  updateUI(true)
  content.scrollTop=cause?0:win.overviewScroll||0
  const next=cause?'problemList':'problem:'+previous
  content.querySelector('[data-action="'+next+'"]')?.focus({preventScroll:true})

  // Frame once, leaving the camera free to pan or zoom while the readings change.
  frameMachine(state,true)
  if(cause) {
    const room=flowRoom(win)
    const scale=Math.min(1.7,(room.right-room.left)/320,(room.bottom-room.top)/225)
    focusInRoom(room,...iso(...cause.point),Math.min(3.2,Math.max(.32,scale/baseScale())))
  }
  projectCamera()
  sceneDirty=true
}

function toggleProblemMotion() {
  stillMap=!problemReducedMotion()
  try { localStorage.setItem('factory-still-map',stillMap?'on':'off') } catch { /* Session only. */ }
  updateUI(true)
}

function problemLocation(s,r) {
  if(r.part) return departments[r.part][0]
  if(r.id.startsWith('stock:')) return products[r.product].material
  const name=isFinisher(r.target?.type)?buildables[r.target.type][0]:s.presses.includes(r.target)?r.target.name:stages[r.stage].name
  return r.line?'Linie '+r.line.id+' · '+name:name
}

function problemName(s,r) {
  if(r.kind==='busy'&&r.stage==='cart') {
    const id=r.line?.id||0
    const n=lineDrivers(s,id).filter(w=>(w.lineId??0)===id&&driverLoad(s,w)>0).length
    if(n>1) return (id?lineLabel(id)+' · ':'')+tr(n+' Wagen ausgelastet')
  }
  const location=tr(problemLocation(s,r))
  const reason=tr(r.kind==='overload'?'Personal am Limit':r.kind==='busy'?'Engpass':r.reason)
  return reason===location||reason.startsWith(location+' · ')?reason:location+' · '+reason
}

function problemCounts(r) {
  const counts={waiting:0,back:0}
  for(const role of r.effects.values()) counts[role]++
  return counts
}

function problemStock(r) {
  if(r.part) return departments[r.part][3]
  return r.id.startsWith('stock:')?'Vorrat':stages[r.stage].stock
}

function problemSummary(s,r) {
  const parts=[]
  if(r.stage==='cart'&&r.kind==='busy') {
    const waiting=r.line?!r.line.packed:!s.waiting
    return tr(waiting?'Teile stauen sich. Die Verpackung wartet.':'Die Fertigung wartet auf freie Wagen.')
  }
  if(r.id.startsWith('stock:')) {
    parts.push(tr('Vorrat')+' '+r.stock+(r.cover!=null?' · '+tr('Leer in')+' '+dealClock(r.cover):''))
    if(r.incoming) {
      parts.push(tr(r.incoming.source)+' '+dealClock(r.incoming.left))
      if(supplyReadyIn(r.incoming)>r.incoming.left) {
        parts.push(tr('An den Maschinen')+' '+dealClock(supplyReadyIn(r.incoming)))
      }
    }
  }
  else if(r.target?.health!=null&&['repair','wear'].includes(r.kind)) parts.push(tr('Zustand')+' '+Math.round(r.target.health)+' %')
  else if(r.kind==='traffic'||r.kind==='road') parts.push(tr('Wartezeit')+' '+clockText(Math.floor(r.age)))
  else if(r.target?.observed||s.gauge?.[r.stage]?.observed||r.usage) parts.push(tr('Auslastung')+' '+r.usage+' %')
  else if(r.limit) parts.push(tr(problemStock(r))+' '+r.stock+' / '+r.limit)
  const counts=problemCounts(r)
  if(counts.back) parts.push(tr('Rückstau')+' '+counts.back)
  if(counts.waiting) parts.push(tr('Wartet')+' '+counts.waiting)
  if(r.affected) parts.push(tr('Betroffen')+' '+r.affected)
  return parts.join(' · ')
}

function problemRow(s,r) {
  const priority=r.level==='risk'?'△':r.level==='opportunity'?'↗':'!'
  return '<button class="problem-row '+r.level+'" data-action="problem:'+r.id+'" data-intent="view">'+
    '<i aria-hidden="true">'+priority+'</i><span><b>'+problemName(s,r)+'</b><small>'+problemSummary(s,r)+'</small></span>'+
    '<strong aria-hidden="true">›</strong></button>'
}

function problemList(s,ranked) {
  let html=''
  if(!ranked.some(r=>r.level==='fault')) html='<div class="problem-clear">✓ '+tr('Kein akuter Engpass')+'</div>'
  for(const [level,title] of Object.entries(problemLabels)) {
    const rows=ranked.filter(r=>r.level===level)
    if(!rows.length) continue
    html+='<h4 class="problem-heading">'+tr(title)+'<b>'+rows.length+'</b></h4>'+rows.map(r=>problemRow(s,r)).join('')
  }
  return html
}

// Distinguish a measured queue from the possible monthly loss at constant demand.
// The component sheet and heatmap compare the same orders against one shared production rate.
function sharedPartPanel(type,demand) {
  if(!demand||demand.orders.length<2) return ''
  const {orders,needed,capacity,staffed}=demand
  const queue=orders.some(o=>o.queued)
  return '<section class="pressure-stages">'+row('Bedarf',needed+' × '+departments[type][3])+
    row('Kapazität bei freiem Zulauf',Math.round(capacity)+' · Stück pro Monat')+
    orders.map(({lot,queued,qty})=>row((queued?'Vorgemerkt':'Aktiv')+' · '+products[lot.product].name,qty)).join('')+
    (queue?paragraph('Gleiche Lose sparen Rüstzeit. Prüfe vor dem Vorziehen die Liefertermine.')+link('Auftragsbuch','order'):'')+
    (!staffed?link('Belegschaft','crew'):'')+'</section>'
}

function problemEvidence(s,r) {
  const {capacity,stock,limit,stage,impact,incoming}=r
  const packing=stage==='pack'&&capacity?.feed>capacity?.pack&&capacity.pack>0
  const bottleneck=packing?'<p>'+tr('Fertigung schafft '+Math.round(capacity.feed)+', Verpackung nur '+
    Math.round(capacity.pack)+' Stück im Monat.')+' <b>'+tr('Mehr Pressen füllen nur den Puffer.')+'</b></p>':''
  const loss=impact?.gap?'<div class="pressure-loss"><small>Verlustrisiko pro Monat</small>'+
    row('Entgangene Stückzahl','≈ '+impact.gap)+(impact.profit>0?row('Beitrag in Gefahr','≈ '+mark(impact.profit)):'')+'</div>':''
  const arrival=incoming?row(button(incoming.source,'supplyTrip:'+r.product),incoming.incoming+' × '+products[r.product].material+' · '+dealClock(incoming.left)):''
  const atMachine=incoming&&supplyReadyIn(incoming)>incoming.left?row('An den Maschinen',dealClock(supplyReadyIn(incoming))):''
  const peak=Math.max(1,...Object.values(capacity||{}))
  const rates=(r.steps||[]).map(id=>'<div class="pressure-row"><span>'+stages[id].name+'</span><i><em style="background:'+
    (stage===id?'#ed8263':'#4fc4b1')+';width:'+Math.round(100*capacity[id]/peak)+'%"></em></i><b>'+
    Math.round(capacity[id])+'</b></div>').join('')
  const detail=row('Betroffene Stationen',r.stations.size)+row('Personal',r.workers.size)+row('Betroffene Linien',r.lines.size)+
    row('Aufträge',r.orders.size)+(r.deadline!=null?row('Liefertermin',dealClock(r.deadline)):'')+
    row('Seit Beginn der Störung',clockText(Math.floor(r.age)))+row('Zeit im Stillstand',Math.round(r.waitingShare*100)+' %')+
    row('Wiederholungen',r.repeats)
  const bin=limit?row(problemStock(r),stock+' / '+limit):''
  return sharedPartPanel(r.part,r.demand)+'<div class="pressure-stages">'+arrival+atMachine+bottleneck+bin+loss+
    '<details data-fold="measure-'+r.id+'"><summary>Messwerte und Verlauf</summary>'+detail+
    (rates?'<small>Stück pro Monat</small>'+rates:'')+'</details></div>'
}

function problemLegend() {
  const roles={limit:'Engpass',back:'Rückstau',waiting:'Wartet',staff:'Personal am Limit',risk:'Drohender Stillstand',free:'Reserve'}
  const symbols={limit:'!',back:'»',waiting:'Ⅱ',staff:'♟',risk:'△',free:'·'}
  const key=Object.entries(roles).map(([id,label])=>'<span><i style="background:'+problemColors[id]+'">'+symbols[id]+
    '</i><span>'+label+'</span></span>').join('')
  return '<div class="pressure-key" role="group" aria-label="Kartenzeichen">'+key+'</div>'+
    '<div class="group problem-controls"><button data-action="problemMotion" data-intent="filter" aria-pressed="'+
    problemReducedMotion()+'">Ruhige Karte</button>'+button('Übersicht','flowFit')+button(productionModes.rope,'floorPeriod:drum')+'</div>'
}

// A healthy line can have scope for improvement even when the retrospective has no incidents.
function lineOpportunity(s,scope) {
  const option=scope>0?null:throughputUpgrade(s,monthlyPace(s))
  return option?'<section class="fix-options">'+retrofitRemedy(option.q,true)+'</section>':''
}

function constraintPanel(s,win) {
  const {ranked:all,capacity}=pressureHistory.get(s)||readPressure(s)
  const ranked=win?.scope>=0?all.filter(r=>r.lines.has(win.scope)):all
  const selected=ranked.find(r=>r.id===problemSelection(s))
  const lead=selected||ranked[0]
  if(win) win.leadId=lead?.id
  if(!selected&&toolView?.problemId) delete toolView.problemId
  if(!selected&&win?.problemId) delete win.problemId
  const head=selected?'<div class="problem-back">'+button('← '+tr('Zur Ursachenliste'),'problemList')+
    '<strong>'+problemName(s,lead)+'</strong><small>'+problemSummary(s,lead)+'</small></div>':problemList(s,ranked)
  let body
  if(lead) {
    const compare=lead.reason==='Durchgang blockiert'&&s.chatting?group(passageAction(s)):''
    const station=lead.kind==='equipment'||isFinisher(lead.target?.type)?group(pressureActions(s,lead)):''
    body=remedyPanel(s,lead)+station+compare+problemEvidence(s,lead)
  } else {
    const next=stageKeys.reduce((a,b)=>capacity[b]<capacity[a]?b:a)
    body=(lineOpportunity(s,win?.scope)||'<h4 class="problem-heading">Optimierungspotenzial</h4>'+
      paragraph(s.job?flowAdvice(s,next):'Der nächste Auftrag zeigt, wo Zeit verloren geht.'))+
      group(pressureActions(s))
  }
  const guide='<details class="problem-guide" data-fold="problem-guide"><summary>Kartenzeichen</summary>'+problemLegend()+'</details>'
  return problemFollowup(s,ranked)+head+(lead?guide+body:body+guide)
}

// The same graph supplies both station inspections and the full, coloured factory view.
function pressureNode(n) {
  if(n.stock!=null) return 'stock:'+n.stock
  if(n.machine) return n.machine
  if(n.id==='order'&&n.point!==sideGate) return 'lift'
  return n.id
}
function pressureRole(s,n,r) {
  const key=pressureNode(n)
  const stage=s.presses.includes(key)||isFinisher(key?.type)&&!key.lineId?'feed':key?.fixture?'pack':key
  if(r) {
    if(r.target===key||r.target===stage||r.target==='plant'&&stage==='feed') return 'limit'
    const role=r.effects.get(key)||r.effects.get(stage)
    if(role) return role
  }
  if(!s.job&&stage==='feed') return 'free'
  if(n.status==='Ausgabe voll'||n.status==='Fach voll') return 'back'
  if(n.status==='Material fehlt'||n.status?.startsWith('Fehlt · ')) return 'waiting'
  const usage=n.machine?utilization(n.machine):stageKeys.includes(stage)?stageUsage(s,stage):0
  return usage>=80?'busy':'free'
}
