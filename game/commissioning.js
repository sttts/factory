'use strict'

// Recheck the layout only when the building, the site or the available skills change.
// A price check never retains a mutable draft. Opening the planner always starts a fresh one.
const layoutChecks=new WeakMap()
function finishFit(s,id) {
  const {family,site}=productionRecipe(id)
  const key=[s.revision,s.skills.length,!!s.rail,hasDock(s),!!s.remodel].join('/')
  if(layoutChecks.get(s)?.key!==key) layoutChecks.set(s,{key,routes:new Map()})
  const routes=layoutChecks.get(s).routes,route=family+'/'+site+'/'+!!products[id].exhaust
  if(!routes.has(route)) {
    const {issue,duration}=finishPlan(s,id)
    routes.set(route,{issue:issue==='Zu wenig Geld'?'':issue,duration})
  }
  return routes.get(route)
}

function startFunds(s,id,e) {
  const {buy,inputs}=e.plan
  return Math.max(0,e.income-e.net-(inputs.raw-buy)*offer(s,id)-inputs.owned)
}

const dispatchLabels={truck:'Versand',launch:'Baudock',flight:'Flugfeld',rail:'Gleisanschluss',heavy:'Schwerlasttransport'}
function routeCostRows(s,o,e,investment,fit) {
  const {product:id,qty}=o
  const {plan}=e
  const route=productionRecipe(id)
  const returned=investment&&e.net>0?Math.ceil(investment/e.net)*qty:0
  const profile=waterProfile(id)
  const need=partLists[id].filter(type=>!substitutesRaw(id,type)).map(type=>
    row(recipeInputName(id,type),qty+' × '+unitMark(purchasePrice(s,id,type)))).join('')
  return row('Personal',s.posts.filter(n=>n!==null).length+' / '+s.posts.length)+
    (fit?.duration?'<small>Zwei Arbeitsplätze und ein Zugang für den Teilewagen.</small>':'')+
    (fit?.duration?row('Bauzeit',countdown(fit.duration)+' s'):'')+
    row('Umrüsten',Math.ceil(plan.setup||0)+' s')+
    (route.delivery==='truck'?row('Lieferweg',dispatchLabels.truck):'')+
    row(products[id].material,plan.inputs.raw+' × '+unitMark(offer(s,id,plan.vendor)))+need+
    row('Materialkosten',unitMark(e.materials))+row('Lohnanteil',unitMark(e.labour))+
    row('Energieanteil',unitMark(e.energy))+row('Fracht und Wartung',unitMark(e.transport+e.upkeep))+
    row('Produktionskosten',unitMark(e.income-e.net))+
    (returned?row('Investition gedeckt ab',returned+' Stück')+'<small>Bei gleicher Losgröße und Marge.</small>':'')+
    (profile.volume?row('Frischwasser',numberFormat.format(qty*profile.volume)+' m³'):'')+
    (products[id].exhaust?row('Abgase',needsExtraction(s,id)?'Absaugung fehlt':investment?'Abluftanlage planen':'✓ Abluft'):'')+
    '<small>'+serviceSummary(s,'power')+'</small>'
}

// A preceding lot may already have reserved the purchase. Charge only the time to change tools.
function equipmentStatus(s,id,tool,investment,setup) {
  if(investment) return row('Neue Anlage',mark(investment))
  if(tool?.buildUntil>s.time) return row('Im Bau',workDetails(s,tool))
  const pending=finishBudget(s,id)>0
  if(setup) return row(pending?'Vorgemerkt · Umrüsten':'Umrüsten',Math.ceil(setup)+' s')
  return pending?row('Vorgemerkt','—'):row('Vorhanden','✓')
}

// Translate each station before joining the pair in enquiries and preparation checklists.
function foundingMachineLabel(s) {
  return s.presses.map(p=>tr(p.name)).join(' + ')
}

// A contract is not a purchase order. Keep the two commitments visibly separate.
function finishAdvice(s,o,e,compact=false) {
  const id=o.product
  if(!s.skills.includes(id)) return ''
  if(o.legacyFinish) return paragraph('Der alte Auftrag wird mit geliehenem Werkzeug fertiggestellt.')
  const {plan}=e
  const active=o===s.job,queued=active||s.orderQueue.includes(o)

  // A new quote must still open the builder if a signed order reserved the same unbuilt cell.
  const investment=queued?plan.investment??finishBudget(s,id):finishBudget(s,id)
  const setup=plan.setup||0
  const base=usesFoundingLine(s,id)
  const tool=base?s.presses[0]:installedFinish(s,id)
  const type=finishType(id)
  const name=base?foundingMachineLabel(s):buildables[type][0]
  const fit=investment&&!compact&&!s.remodel?finishFit(s,id):null
  const issue=fit?.issue
  const when=issue||plan.issue||plan.load==null?'Termin offen':dateAt(Math.floor(plan.load/MONTH))
  const action=investment?group(issue==='Kein Platz im Werk.'?button('Halle','construct:hall'):
    button('Fertigung planen','finishPlan:'+id,!!s.remodel),
    issue?link('Werkskarte','region'):'',investment>s.money&&(!dockMissing(s,id)||s.money>=dockCost)?link('Hausbank','bank'):''):''
  if(compact) return investment?row(name,mark(investment))+action:''
  const capacity=stageCapacity(s,id)
  const slowest=stageKeys.reduce((a,b)=>capacity[b]<capacity[a]?b:a)
  const size=base?'2 × 2 + 2 × 2':sizeLabel(type,tool?.rot)
  const {delivery}=productionRecipe(id)
  const gap=issue||plan.issue||(investment&&s.remodel?'Umbau':investment>s.money?'Zu wenig Geld':'')
  return '<section class="finish-plan"><div class="finish-line">'+
    '<span data-plan="'+type+'"><canvas aria-hidden="true"></canvas></span>'+
    '<div><b>'+name+'</b> · '+size+equipmentStatus(s,id,tool,investment,setup)+'</div></div>'+
    (delivery==='truck'?'':row('Lieferweg',dispatchLabels[delivery]))+
    (gap?'<small class="loss">⚠ '+gap+'</small>':row('Engpass',stages[slowest].name+' · '+Math.floor(capacity[slowest])+' Stück / Monat'))+
    row('Finanzbedarf · Schätzung',mark(investment+startFunds(s,id,e)))+
    row(investment?'Verladung nach Ausbau':'Verladung',when)+
    (active&&s.setup?meter(100*(1-s.setup.remaining/s.setup.duration)):'')+
    (investment?'<small>'+(queued?'Auftrag angenommen. Erst bauen, dann fertigen.':'Der Bau kostet extra. Die Annahme bestellt keine Maschinen.')+'</small>':'')+
    action+'<details data-fold="start-'+id+'"><summary>'+tr('Anlauf und Kosten')+'</summary>'+
    routeCostRows(s,o,e,investment,fit)+'</details></section>'
}
