'use strict'

// All edges are derived from the laboratory rules. Keep this catalogue independent of a particular save.
const labSectors={...sectors,process:'Betriebsverfahren'}
const labIndex=techniques.map(([name,year,,,,effect],id)=>{
  const product=techProduct(id)
  const sector=product===null?'process':products[product].sector||'classic'
  const {next,machines}=technologyUses[id]
  const devicesHere=Object.keys(devices).filter(type=>buildTech(type)===id)
  const tools=machines.concat(devicesHere)
  const outcome=effect||products[product].name
  const decade=Math.floor(year/10)*10
  return {id,name,year,decade,sector,product,outcome,next,tools}
})
const labPeriods=[...new Set(labIndex.map(t=>t.decade))].sort()
const labByDate=[...labIndex].sort((a,b)=>a.year-b.year||a.id-b.id)
const labSize=6

// Compute both directions once. An unlocked neighbour can still have other missing prerequisites.
function labClosure(id,links) {
  const result=new Set()
  function visit(key) {
    for(const n of links(key)) if(!result.has(n)) {
      result.add(n)
      visit(n)
    }
  }
  visit(id)
  return result
}
for(const t of labIndex) {
  t.ancestors=labClosure(t.id,requirements)
  t.future=labClosure(t.id,id=>labIndex[id].next)
}

function labStyle(s,selected,id) {
  if(selected===id) return 'selected'
  const t=labIndex[selected]
  if(t.ancestors.has(id)) return hasTech(s,id)?'known':'required'
  if(t.next.includes(id)) return 'direct'
  return t.future.has(id)?'later':'distant'
}
function labFits(s,t) {
  if(t.product===null) {
    if(t.id===railTech) return !s.rail
    return !hasTech(s,t.id)&&(!t.tools.length||t.tools.some(key=>!count(s,key)))
  }
  if(finishBudget(s,t.product)) return false
  const equipment=usesFoundingLine(s,t.product)?s.presses:[installedFinish(s,t.product)]
  return equipment.every(o=>o&&o.health>0&&!o.stopped&&!o.service&&!(o.buildUntil>s.time))
}
function labMatches(s,b,t) {
  if(b.sector!=='all'&&b.sector!==t.sector||b.period!=='all'&&+b.period!==t.decade) return false
  const {id,product}=t
  if(b.match&&!b.match(t.name)&&!b.match(t.outcome)&&!t.tools.some(key=>b.match(buildables[key][0]))&&
    (product===null||!boardMatches(s,product,b.match)&&!b.match(buildables[finishType(product)][0]))) return false
  switch(b.filter) {
    case 'now':return !techIssue(s,id)
    case 'fits':return labFits(s,t)
    case 'goods':return product!==null&&!hasTech(s,id)
    case 'process':return product===null
    case 'eco':return [8,11,13].includes(id)||t.tools.some(key=>key in ecoAssets)
    case 'goal':return s.researchGoal===id||labIndex[s.researchGoal]?.ancestors.has(id)
    default:return true
  }
}
function labBook(id) {
  return {id,query:'',match:null,sector:'all',period:'all',filter:'all',page:0,list:true}
}
function labPanel(s) {
  const b=labBook(guideResearch(s))
  return labIntro(s,b)+labTools()+labFilters(b)+labList(s,b)+labDetail(s,b)+labLinks(s)
}
function labTools() {
  const option=([key,name])=>'<option value="'+key+'">'+name+'</option>'
  return '<div class="lab-tools"><input type="search" maxlength="64" aria-label="Produkte und Technik suchen">'+
    '<select aria-label="Alle Branchen" name="sector"><option value="all">Alle Branchen</option>'+Object.entries(labSectors).map(option).join('')+'</select>'+
    '<select aria-label="Alle Jahre" name="period"><option value="all">Alle Jahre</option>'+
    labPeriods.map(d=>option([d,d+'–'+(d+9)])).join('')+'</select></div>'
}
function labFilters(b) {
  const tabs={all:'Alle',now:'Jetzt möglich',fits:'Passt zum Werk',goods:'Neue Produkte',process:'Produktivität',eco:'Umwelt und Sicherheit',goal:'Mein Forschungsziel'}
  return '<div class="lab-filters">'+Object.entries(tabs).map(([key,label])=>boardSwitch('labFilter:'+key,label,b.filter===key)).join('')+'</div>'
}

// A project card is always navigable. Only the separate costed action on the pinned sheet can start work.
function labCard(s,b,t) {
  const {id,name,product,outcome}=t
  const status=hasTech(s,id)?'✓ Serienreif':s.research?.id===id?'In Arbeit':techIssue(s,id)?'○ '+researchYear(s,id):'Jetzt möglich'
  return '<button class="tech '+labStyle(s,b.id,id)+'" data-action="labPick:'+id+'" aria-pressed="'+(b.id===id)+'">'+
    researchSample(id)+'<span><strong>'+name+'</strong><small>'+(name===outcome&&product!==null?buildables[finishType(product)][0]:outcome)+'</small>'+
    '<small><b>'+status+'</b>'+(hasTech(s,id)?'':' · '+(s.research?.id===id?'':mark(researchQuote(s,id).cost)+' · ')+labDuration(s,id)+' Mon.')+'</small></span></button>'
}
function labList(s,b) {
  const results=labByDate.filter(t=>labMatches(s,b,t))
  const first=b.filter==='all'&&!b.query&&b.sector==='all'&&b.period==='all'

  // Price each candidate once when grouping the unfiltered catalogue.
  const ready=first?new Set(results.filter(t=>!techIssue(s,t.id))):null
  if(ready) results.sort((a,b)=>Number(ready.has(b))-Number(ready.has(a)))
  const pages=Math.ceil(results.length/labSize)
  if(b.locate) {
    b.page=Math.floor(results.findIndex(t=>t.id===b.id)/labSize)
    delete b.locate
  }
  b.page=Math.max(0,Math.min(pages-1,b.page))
  const rows=results.slice(b.page*labSize,(b.page+1)*labSize)
  const pager=pages<2?'':button('‹ Zurück','labPage:-1',!b.page)+'<b>'+(b.page+1)+' / '+pages+'</b>'+button('Weiter ›','labPage:1',b.page===pages-1)
  const count=results.length+' / '+labIndex.length
  const empty=paragraph(b.filter==='goal'&&s.researchGoal==null?'Noch kein Forschungsziel. Wähle ein Projekt aus und merke es vor.':'Keine Treffer')
  return '<div class="lab-pages">'+count+button('Filter zurücksetzen','labClear')+'</div>'+
    (rows.length?rows.map((t,i)=>{
      const heading=ready?.size&&!b.page&&(!i||i===ready.size)?
        '<strong class="lab-section">'+(i?'Weitere Themen':'Jetzt möglich')+'</strong>':''
      return heading+labCard(s,b,t)
    }).join(''):empty)+'<div class="lab-pages">'+pager+'</div>'
}

function labProject(s,id,quote) {
  const {name,outcome,year,sector,product}=labIndex[id]
  const stage=cartStages.find(t=>t.id===id)
  const specs=stage?'<small>'+tr('Wagen pro Transportkraft')+' · '+stage.count+'<br>'+
    tr('Je Wagen')+' · '+stage.units+' '+tr('Material')+' / '+stage.sets+' '+tr('Paar')+'<br>'+
    tr('Tempo')+' · '+stage.speed+' %</small>':''
  const tool=product===null?'':buildables[finishType(product)][0]
  const cost=tool&&finishBudget(s,product)
  const release=quote?'<span><b>'+(quote.missing.length?'Schaltet frei':'Freigeschaltet')+'</b> · '+quote.next+'</span>':''
  return '<div class="lab-project">'+researchSample(id)+'<div><small>'+labSectors[sector]+' · '+year+'</small>'+
    '<strong>'+name+'</strong>'+(name===outcome||quote&&product===null?'':'<span>'+outcome+'</span>')+specs+release+
    (tool?'<small>'+tool+(cost?' · '+mark(cost):' ✓')+'</small>':'')+'</div></div>'
}
function labEdge(s,from,to,forward) {
  const id=forward?to:from
  const key=forward?'direct':hasTech(s,id)?'known':'required'
  const marker=forward?'→ ':hasTech(s,id)?'✓ ':'◇ '
  return '<button class="lab-edge '+key+'" data-from="'+from+'" data-to="'+to+'" data-action="labPick:'+id+'">'+
    marker+'<span>'+techniques[id][0]+'</span>'+(forward?'':' →')+'</button>'
}
function labConnections(s,t) {
  const {id,ancestors,next,future}=t
  const parents=requirements(id)
  const connections=(label,items)=>items.length?'<div class="lab-edge-group"><b>'+label+'</b>'+group(...items)+'</div>':''
  const previous=[...ancestors].filter(k=>!parents.includes(k))
  const later=[...future].filter(k=>!next.includes(k))
  const fold=(label,ids,links)=>ids.length?panelFold('path-'+label+'-'+id,label+' · '+ids.length,group(...ids.map(links))):''
  return connections('Voraussetzungen · alle',parents.map(k=>labEdge(s,k,id,false)))+
    fold('Frühere Schritte',previous,k=>'<button class="lab-edge '+labStyle(s,id,k)+'" data-action="labPick:'+k+'">'+
      (hasTech(s,k)?'✓ ':'◇ ')+'<span>'+techniques[k][0]+'</span> ⇢</button>')+
    connections('Direkt danach',next.map(k=>labEdge(s,id,k,true)))+
    fold('Später möglich',later,k=>'<button class="lab-edge later" data-action="labPick:'+k+'">⇢ <span>'+techniques[k][0]+'</span></button>')
}

function labMachine(s,type,product) {
  const [name,cost]=buildables[type]
  const owned=count(s,type)
  const uses=isFinisher(type)?finishFamilies[type.slice(7)].products:machineProducts[type]
  const header='<span data-plan="'+type+'"><canvas aria-hidden="true"></canvas></span><b>'+name+'</b>'
  const command=owned?'showMachine:'+type:departments[type]?'component:'+type:isFinisher(type)?'catalog:'+product:'construct:'+type
  const disabled=!departments[type]&&!isFinisher(type)&&!owned&&!hasTech(s,buildTech(type))
  const list=uses?.length?panelFold('lab-tool-'+type,'Wird gebraucht für · '+uses.length,group(...uses.map(id=>button(products[id].name,'catalog:'+id)))):''
  return '<section class="lab-tool">'+button(header+'<small>'+(owned?'✓ '+owned:mark(cost))+'</small>',command,disabled)+list+'</section>'
}

// A purchased component is an alternative input, never a second compulsory technology.
function labInputs(s,product,tools) {
  const sources=productionRecipe(product).inputs.filter(input=>input.type!=='blank')
  const rows=sources.map(input=>{
    const {type,product:source}=input
    const part=button(input.name,'component:'+type)
    const alternative=source===null?'':button(products[source].name,'catalog:'+source)
    if(input.replacesRaw) return row('Anstelle des Rohstoffs',input.qty+' × '+part+(alternative?' / '+alternative:''))
    return row(input.qty+' × '+part,'<span>Zukauf</span> · '+unitMark(purchasePrice(s,product,type))+(alternative?' / '+alternative:''))
  })
  const machines=tools.map(key=>labMachine(s,key)).join('')
  return rows.join('')+(machines?'<b>Vorfertigung · optional</b>'+machines:'')
}
function labWorkshop(s,t) {
  const {id,product,tools}=t
  if(product===null) return tools.map(type=>labMachine(s,type)).join('')+(id===railTech?link('Gleisanschluss','rail'):'')
  const known=hasTech(s,id),line=finishType(product)
  const spend=finishBudget(s,product)
  const sales=marketListed(s,product)?s.contracts[product]:null
  const rate=productionPace(s,product).rate
  const bottleneck=pressureHistory.get(s)?.primary
  const forecast=known&&!spend&&sales&&!quoteTaken(s,sales)?orderPlan(s,sales):null
  const risk=forecast?.issue||bottleneck?.reason
  const raw=products[product].material
  const stock=availableInputs(s,product)
  const leads=allPlants(s).filter(p=>p.open&&siteFor(p).product===product)
  const machines=usesFoundingLine(s,product)?group(...s.presses.map((p,i)=>link(p.name,'press'+i))):labMachine(s,line,product)
  const launch=known?group(spend?button('Fertigung planen','finishPlan:'+product):button('Angebot ansehen','reviewOffer:'+product),
    button('Produktion vorbereiten','prepare:'+product)):''
  return group(productChip(product),button('Marktübersicht','boardOpen:'+product))+
    row('Investition',spend?mark(spend):'✓ Vorhanden')+machines+launch+
    (sales?row(button(sales.name,known?'reviewOffer:'+product:'boardOpen:'+product),sales.qty+' × '+unitMark(sales.price)):paragraph('Noch kein Handel'))+
    row('Kapazität','≈ '+Math.floor(rate)+' / Mon.')+
    row(known?button(raw,'supplyFor:'+product):raw,stock+' · Vorrat'+(sales?' · '+unitMark(offer(s,product)):''))+
    (forecast&&!forecast.issue?row('Produktionsbeginn',dateAt(Math.floor(forecast.start/MONTH)))+row('Verladung',dateAt(Math.floor(forecast.load/MONTH))):'')+
    (risk?row('Engpässe',risk):'')+
    labInputs(s,product,tools)+
    (leads.length?group(...leads.map(p=>button(siteFor(p).name,'visit:'+p.id))):'')
}

// A station's capacity and the order's expected shipments answer different questions.
const labFlowStages={parts:'Vorfertigung',make:'feed',cart:'cart',pack:'pack'}
function labFlowNote({machine,flow,quote:q},pick) {
  const step=labFlowStages[pick]
  if(step) {
    const rates=flow?.[step]
    if(!rates) return {parts:'Liefert Bauteile an die Fertigung.',make:'Fertigt Teile für den Packtisch.',
      cart:'Bringt Teile zum Packtisch.',pack:'Verpackt die Ware für den Versand.'}[pick]
    const name=step==='pack'&&!machine.lineId?'Alle Packtische':stages[step]?.name||step
    const value=rates.before===rates.after?numberFormat.format(rates.after):researchChange(rates.before,rates.after)
    return '<span>'+name+'</span> · <span>Kapazität</span> <bdi translate="no">'+value+'</bdi> <span>Stück / Monat</span>'
  }
  if(!flow) return 'Keine Versandprognose'
  const limit=q.nextBottleneck
  if(limit==='Fertigung') return 'Die Fertigung begrenzt den Versand.'
  if(limit==='Teilewagen') return 'Der Teilewagen begrenzt den Versand.'
  if(limit==='Packtisch') return 'Die Verpackung begrenzt den Versand.'
  if(limit==='Stapler') return 'Der Stapler begrenzt den Versand.'
  return '<span>Engpass</span> · <span>'+limit+'</span>'
}

function labFlow(s,b,preview) {
  const {quote:q,flow,product,stage,machine}=preview
  const line=machine.lineId
  const tools={
    parts:machine, make:line?lineMachine(s,line):activeMachines(s).find(o=>!o.removed),
    pack:line?lineBench(s,line):mainTables(s)[0]
  }
  const nodes=stage==='Vorfertigung'?['parts','make','cart','pack']:['make','cart','pack']
  const pick=b.flow
  const path=nodes.map(id=>{
    const key=labFlowStages[id],name=stages[key]?.name||key
    const target=key===stage
    const limit=flow&&q.nextBottleneck===name
    const o=target?machine:tools[id]
    const tool=o?machineKey(o):id==='cart'?'cart':null
    const art=tool?'<canvas data-tool="'+tool+'" aria-hidden="true"></canvas>':toolMark('machines')
    const change=target?'<b>'+retrofitChange(q.rate,q.nextRate)+'</b>':''
    const warning=limit?'<i aria-label="Engpass">!</i>':''
    return '<button data-action="labFlow:'+id+'" aria-pressed="'+(pick===id)+'"'+(limit?' class="limit"':'')+'>'+
      art+change+warning+'<span>'+name+'</span></button>'
  }).join('<span aria-hidden="true">→</span>')
  const count=flow?'<strong translate="no" class="'+(q.gain>0?'gain':'')+'">'+researchChange(q.before,q.after)+
    '</strong> '+products[product].name:'<b>'+q.nextBottleneck+'</b>'
  const label=flow?'<small>Versand pro Monat · geschätzt</small>':'<small>Versand</small>'
  return '<section class="lab-flow" data-key="'+q.key+'" data-project="'+b.id+'">'+
    labProject(s,b.id,q)+
    '<div class="lab-flow-paper"><div class="lab-flow-head"><b>Nach dem Einbau</b><span>'+q.name+' · '+
    stageNumbers[q.stage]+' → '+stageNumbers[q.stage+1]+'</span></div>'+
    '<div class="lab-flow-path">'+path+'</div><div class="lab-flow-note" aria-live="polite">'+labFlowNote(preview,pick)+'</div>'+
    '<div class="lab-flow-shipping">'+workshopTruck(s)+'<div>'+label+count+'</div></div></div>'+
    '<div class="lab-flow-cost"><div><b>Einbau · '+mark(q.price)+'</b><small>'+retrofitTime(q)+'</small></div>'+
    button('Zum Ausbau','inspectRetrofit:'+q.key)+'</div></section>'
}

// Draw the next stage on the intended machine only. All other equipment stays as built.
function paintLabFlow(s,host) {
  for(const canvas of host.querySelectorAll('canvas[data-tool]')) {
    const key=canvas.dataset.tool
    const machine=key==='cart'?s.cart:machineByKey(s,key)
    if(key===host.dataset.key) retrofitPreview(canvas,s,machine,(machine.retrofit?.stage||1)+1)
    else stationPortrait(canvas,s,machine)
  }
  paintBusinessArt(host)
}

function labDetail(s,b,source) {
  const t=labIndex[b.id],id=t.id
  const issue=techIssue(s,id)
  const cost=researchQuote(s,id).cost
  const price=issue?researchTerms(s,id):'<span>'+t.name+'</span> · Erforschen · '+mark(cost)+' · '+labDuration(s,id)+' Mon.'
  const start='<button class="press-pick" data-action="research:'+id+'" '+(issue?'disabled':'')+'>'+price+'</button>'
  const blocked=issue&&!hasTech(s,id)&&!waitForStandard(s,id)&&s.research?.id!==id

  // Keep the original machine through changes of shift and use its actual installation price.
  const from=source&&machineByKey(s,source)
  if(from&&retrofitPath(s,from).some(part=>part.requirements.includes(id))) b.machine=source
  const preview=researchRetrofitPreview(s,id,b.machine)
  if(preview) b.machine=preview.quote.key
  const spending=issue?0:preview?cost+preview.quote.price:workshopProject(s,id).cost
  const prompt=blocked?'<small>'+issue+'</small>':issue?'':row('Kasse danach',unitMark(s.money-cost))+
    investmentWarning(s,Math.max(cost,spending),spending>cost)
  const forecast=researchOutlook(s,id)
  return (b.list?'<div class="lab-back">'+button('‹ Zurück','labList')+'</div>':'')+
    (preview?labFlow(s,b,preview):labProject(s,id))+'<div class="lab-cost">'+start+prompt+'</div>'+forecast+
    labRetrofitUses(s,id)+labConnections(s,t)+'<hr>'+labWorkshop(s,t)
}
function labIntro(s,b) {
  const goal=s.researchGoal
  const active=s.research
  return '<div class="treeIntro"><b>Entwicklungsbüro · '+year(s)+'</b>'+
    '<div class="lab-modes">'+link('Maschinen aufrüsten','labMachines')+labViewControls(b)+'</div>'+
    (active?button(techniques[active.id][0]+' · '+researchTerms(s,active.id),'labPick:'+active.id):'')+
    (goal!=null?button('★ '+techniques[goal][0]+' · '+researchGoalPlan(s).total+' Mon.','labPick:'+goal):'')+
    (active?meter(Math.floor(researchProgress(s)*100)):'')+'</div>'
}

function defaultLabProject(s) {
  return s.research?.id??s.researchGoal??guideResearch(s)
}

// Keep the tree and its floating project in sync, including after returning from a product.
function setLabBook(win,book) {
  win.lab=book
  if(book.list) return
  const peer=$(win.dataset.kind==='labSheet'?'#win-labTree':'#win-labSheet')
  if(peer) peer.lab=book
}

function labFolds(element) {
  return [...element.querySelectorAll('details[open]')].map(f=>f.dataset.fold)
}

// On a narrow desk, opening a machine can temporarily collapse both inner scrollports.
function rememberLabView(win) {
  const sheet=win.querySelector('.lab-sheet'),stack=win.querySelector('.lab-stack')
  if(!sheet||!win.lab.list&&!sheet.offsetWidth) return
  const focus=win.querySelector('button:focus-visible')
  win.lab.restore={sheet:sheet.scrollTop,stack:stack?.scrollTop,focus:focus?.dataset.action,folds:labFolds(sheet)}
}

// Keep the search and both scroll positions stable while hands are typing or the simulation is ticking.
function refreshLab(win,s,route) {
  const b=win.lab??={...labBook(defaultLabProject(s)),locate:true}
  const content=win.querySelector('.content')
  const project=win.dataset.kind==='labSheet'
  const tree=win.dataset.kind==='labTree'
  const detached=tree&&!!$('#win-labSheet')
  const sheet='<aside class="lab-sheet" tabindex="-1"></aside>'
  if(project) {
    if(!content.firstElementChild||win.labLanguage!==language) content.innerHTML=sheet
  } else if(!content.querySelector('.lab-stack')||win.labLanguage!==language) {
    const tools=b.list?'<div class="lab-route"></div><div class="lab-header"></div>'+labTools()+'<div class="lab-switches"></div>':'<div class="lab-modes"></div>'
    content.innerHTML=tools+'<div class="tree">'+
      '<div class="lab-stack"></div>'+sheet+'</div>'+(b.list?'<div class="lab-footer"></div>':'')
    content.classList.toggle('lab-graph',!b.list)
    if(b.list) {
      translateTree(content.querySelector('.lab-tools'))
      content.querySelector('input').placeholder=tr('Produkte und Technik suchen')
    }
  }
  win.labLanguage=language
  if(b.list) {
    const input=content.querySelector('.lab-tools input')
    if(input.value!==b.query) input.value=b.query
    for(const select of content.querySelectorAll('.lab-tools select')) select.value=b[select.name]
  }
  const focus=content.contains(document.activeElement)?document.activeElement?.dataset.action:null
  content.classList.toggle('lab-detail',b.list&&!!b.detail)
  content.classList.toggle('lab-detached',detached)
  function update(selector,text,open) {
    const target=content.querySelector(selector)
    if(target.fragment===text) return
    const saved=target.scrollTop
    const folds=open??labFolds(target)
    updateDialogMarkup(target,text)
    styleDialogActions(target,'lab')
    translateTree(target)
    for(const f of target.querySelectorAll('details[data-fold]')) f.open=folds.includes(f.dataset.fold)
    if(target.querySelector('[data-plan] canvas')) drawBuildSamples(target,s)
    const preview=target.querySelector('.lab-flow')
    if(preview) paintLabFlow(s,preview)
    target.scrollTop=saved
    target.fragment=text
  }
  if(b.list) {
    update('.lab-route',route)
    update('.lab-header',labIntro(s,b)+machineInvitation(s))
    update('.lab-switches',labFilters(b))
    update('.lab-stack',labList(s,b))
    update('.lab-footer',labLinks(s)+group(link('Materialfluss','production'),link('Vorfertigung','parts'),link('Forschung einstellen','hire'),link('Aufträge','product')))
  } else if(tree) {
    update('.lab-modes',labViewControls(b))
    refreshLabMap(s,b,content.querySelector('.lab-stack'))
  }
  const detach=tree?'<button class="lab-pop" data-action="labView:detach" aria-label="Projektdetails ablösen">↗</button>':''
  update('.lab-sheet',detached?'':detach+labDetail(s,b,win.labSource),b.restore?.folds)
  if(b.restore&&win===panels.lastElementChild) {
    content.querySelector('.lab-sheet').scrollTop=b.restore.sheet
    if(b.list) content.querySelector('.lab-stack').scrollTop=b.restore.stack
    if(b.restore.focus) content.querySelector('[data-action="'+b.restore.focus+'"]')?.focus({preventScroll:true})
    delete b.restore
  }
  if(focus&&!content.contains(document.activeElement)) [...content.querySelectorAll('button')].find(btn=>btn.dataset.action===focus)?.focus({preventScroll:true})
}

// Keep one project selection and one set of purchase controls as the sheet leaves the tree.
function showLabSheet(tree) {
  openPanel('labSheet')
  const win=$('#win-labSheet')
  if(!win.style.top&&innerWidth>760&&innerHeight>500) {
    win.classList.remove('cascade')
    const toolbar=tree.querySelector('.lab-modes').getBoundingClientRect()
    moveWindow(win,deskWidth()-win.offsetWidth-8,tree.offsetTop+toolbar.bottom-tree.getBoundingClientRect().top+6)
  }
  return win.querySelector('.lab-sheet')
}

function labAction(win,command,arg) {
  const b=win.lab
  const keyboard=document.activeElement.matches('.tech:focus-visible')
  const content=win.querySelector('.content')
  if(command==='labZoom') {
    const view=content.querySelector('.lab-viewport')
    if(arg==='all') {
      sizeLabMap(view,b.scale=fitLabScale(view))
      view.scrollTo(0,0)
    } else if(arg==='focus') {
      sizeLabMap(view,b.scale=view.clientWidth<390 ? .75 : .92)
      centreLabMap(view,b)
    }
    else zoomLabMap(view,b.scale*(arg==='in'?1.25:.8))
    return
  }
  if(command==='labView') {
    content.querySelector('.lab-preview')?.remove()
    if(arg==='tree') return openPanel('labTree',b.id)
    if(arg==='detach') return showLabSheet(win)

    // Return both parts of the tree to the existing list without reopening or resetting it.
    $('#win-labSheet')?.remove()
    const list=$('#win-lab')
    if(list) panels.append(list)
    else openPanel('lab')
    return act(win,'close')
  }
  if(command==='labPick') {
    if(!b.detail) b.beforePick=content.scrollTop
    if(b.id!==+arg) {
      delete b.flow
      delete b.machine
    }
    b.id=+arg
    if(win.upgradeGoal!==undefined&&!researchPath(state,win.upgradeGoal).steps.includes(b.id)) delete win.upgradeGoal
    b.detail=true

    // A card on the mobile map is already visible. Keep its exact position behind the sheet.
    b.locate=b.list?labMatches(state,b,labIndex[b.id]):!!content.querySelector('.lab-sheet').offsetWidth
  } else if(command==='labFlow') {
    b.flow=b.flow===arg?null:arg
  } else if(command==='labList') b.detail=false
  else if(command==='labPage') b.page+=Number(arg)
  else if(command==='labClear') Object.assign(b,labBook(b.id),{detail:false})
  else if(command==='labFilter') {
    b.filter=arg
    b.page=0
  }
  content.querySelector('.lab-preview')?.remove()
  refreshPanel(win)
  if(command==='labFilter'||command==='labPage'||command==='labClear') content.querySelector('.lab-stack').scrollTop=0
  if(command==='labPick') {
    let sheet=content.querySelector('.lab-sheet')
    if(win.dataset.kind==='labTree'&&!sheet.offsetWidth) sheet=showLabSheet(win)
    if(keyboard) sheet.focus({preventScroll:true})
    sheet.scrollTop=0
    sheet.scrollIntoView({block:sheet.clientHeight>content.clientHeight?'start':'nearest'})
  }
  if(command==='labList') {
    content.scrollTop=b.beforePick||0
    content.querySelector('.tech.selected')?.focus({preventScroll:true})
  }
}

document.addEventListener('input',e=>{
  if(!e.target.matches('.lab-tools input,.lab-tools select')) return
  const win=e.target.closest('.window'),b=win.lab
  if(e.target.type==='search') {
    b.query=e.target.value
    b.match=b.query.trim()?productMatcher(b.query):null
  } else b[e.target.name]=e.target.value
  b.page=0
  b.detail=false
  refreshPanel(win)
  win.querySelector('.lab-stack').scrollTop=0
})

// The preview never replaces a purchase control under the pointer. A tap opens the pinned view.
function previewProject(e) {
  if(e.sourceCapabilities?.firesTouchEvents) return
  const card=e.target.closest('#win-lab .tech')
  if(!card||card.contains(e.relatedTarget)||card.closest('.lab-viewport')) return
  const id=Number(card.dataset.action.split(':')[1])
  const tree=card.closest('.tree')
  tree.querySelector('.lab-preview')?.remove()
  if(e.type.endsWith('out')||card.matches('.selected')) return
  const hint=document.createElement('div')
  hint.className='lab-preview'
  hint.innerHTML=labProject(state,id)+'<b>'+researchTerms(state,id)+'</b>'+paragraph(techIssue(state,id)||'Jetzt möglich')+
    group(...requirements(id).map(parent=>'<span>'+(hasTech(state,parent)?'✓ ':'◇ ')+'<b>'+techniques[parent][0]+'</b> →</span>'))
  translateTree(hint)
  tree.append(hint)
}
for(const event of ['mouseover','mouseout','focusin','focusout','inspectover','inspectout']) document.addEventListener(event,previewProject)

// The project unlocks the design. Installation is always a separate order for one physical machine.
function labRetrofitUses(s,id) {
  const rows=[]
  for(const o of machineAssets(s)) {
    const path=retrofitPath(s,o)
    const target=path.find(part=>part.requirements.includes(id))
    if(!target) continue
    const q=retrofitQuote(s,o,true)
    const prior=path.slice(q.stage,target.stage-1)
    const installed=target.stage<=q.stage
    const working=o.fitting?.stage===target.stage
    const status=installed?'✓ Bereits eingebaut':working?'Umbau läuft':prior.length?
      'Zuerst einbauen · '+prior.map(p=>p.part+' · '+mark(p.price)).join(' → '):''
    const other=target.requirements.filter(k=>k!==id&&!hasTech(s,k))
    const links=other.map(k=>button(techniques[k][0],'labPick:'+k))
    const details=target.part+' · '+mark(target.price)+' · '+retrofitTime(target)
    rows.push('<div class="lab-use">'+button(q.name,'inspectRetrofit:'+q.key)+
      '<div><b>'+details+'</b>'+(status?'<small>'+status+'</small>':'')+
      (links.length?group('Forschung fehlt',...links):'')+'</div></div>')
  }
  if(!rows.length) return ''
  const plan=researchGoalPlan(s,id)
  const ready=hasTech(s,id)?'✓ Serienreif':'Frühester Forschungsabschluss · '+dateAt(plan.end)
  const choice=plan.cost&&plan.end<releaseMonth(standardYear(id))?
    row('Forschung mit Patentchance',mark(plan.cost)+' · '+plan.total+' Mon.'):''
  const timing=row(ready,standardLabel(s,id))+choice
  return panelFold('lab-retrofits-'+id,'Passende Maschinen · '+rows.length,timing+
    paragraph('Der Umbau wird für jede Maschine einzeln bestellt.')+rows.join(''))
}

// Only the originally offered stage on the original asset counts. A sale, a job or a replacement removes it.
function machineOfferMatches(offer,o) {
  return !o.fitting&&offer?.targets.includes(machineKey(o)+'-'+(o.retrofit?.stage||1))
}
function machineOfferCount(s,offer) {
  return machineAssets(s).filter(o=>machineOfferMatches(offer,o)).length
}
function latestMachineOffer(s,patent) {
  for(const n of (s.noticeBoard||[]).slice().reverse()) {
    const offer=n.retrofits
    if(!offer||patent&&(offer.project==null||patentKey(offer.project)!==patent)) continue
    if(machineOfferCount(s,offer)) return offer
  }
}

// Pick a line at the point of use. No simulation random numbers or attention-grabbing modal are needed.
function machineAdvice(s,offer,count) {
  const tight=machineAssets(s).filter(o=>machineOfferMatches(offer,o)).every(o=>retrofitQuote(s,o,true).price>s.money)
  const stopped=s.strike||s.incident||s.job&&activeMachines(s).some(o=>o.stopped||o.health<=0)
  const variants=stopped?['Die Linie steht. Wenigstens kommt der Monteur jetzt hinterher.','Die Maschine steht schon. Der Monteur muss sie nur noch ausstellen.']:
    tight?['Für den Einbau reicht es noch nicht. Den Prospekt dürfen wir behalten.','Die Zeichnung ist da. Beim Geld fehlt noch die Unterschrift der Bank.']:
    count===1?['Eine Maschine lässt sich aufrüsten. Die anderen haben sich krankgemeldet.','Ein Fall für den Monteur. Er hat den Schraubenschlüssel schon vorgewärmt.']:
    ['Mehrere Maschinen könnten schneller laufen. Die Buchhaltung hat vorsorglich die Vorhänge zugezogen.',
      'Die Werkstatt hat eine Wunschliste. Die Buchhaltung nennt sie eine Drohung.']
  const voice=variants[Number(offer.alternate)]
  const {face,name}=stopped||!tight&&count===1?shopVoice(s,new Set(s.posts.slice(0,2)),'Instandhaltung'):
    {face:hildePortrait(tight?'worry':'proud'),name:'Hilde Band'}
  return '<div class="machine-advice">'+face+
    '<div><b>'+name+'</b><p>„'+voice+'“</p>'+(offer.free?'<strong>Das Wissen ist kostenlos. Der Einbau kostet extra.</strong>':'')+'</div></div>'
}
function machineInvitation(s,patent) {
  const offer=latestMachineOffer(s,patent)
  if(!offer) return ''
  const count=machineOfferCount(s,offer)
  return '<section class="machine-invite">'+machineAdvice(s,offer,count)+
    button('Aufrüstbare Maschinen anzeigen ('+count+')','labMachines'+(patent?':'+patent:''))+'</section>'
}

// Keep the ranking local to the open window. No factory walk or detailed forecast runs on map frames.
const labMachineFilters={
  all:['Alle',()=>true],
  fresh:['Neu verfügbar',item=>item.fresh],
  eligible:['Aufrüstbar',({q})=>q.status==='ready'||q.status==='funds'],
  ready:['Bezahlbar',({q})=>q.status==='ready'],
  waiting:['Wartet',({q})=>!['ready','max'].includes(q.status)],
  installed:['Schon aufgerüstet',({q})=>q.stage>1]
}
// Forecast only the selected filter. Reuse its order for redraws, including when inspecting a paused plant.
const machineRankings=new WeakMap()
const machineRank={ready:0,funds:1,blocked:2,working:3,research:4,locked:5,max:6}
function rankedMachines(s,filter='all',list=labMachineList(s)) {
  const wanted=list.filter(labMachineFilters[filter][1])
  const prior=machineRankings.get(s)
  const situation=[s.time,s.job,s.product,s.stock[s.product],s.feeder.qty,s.travel,s.packSpeed,s.demand,s.workers.length,
    s.waiting,s.packed,s.cart.stopped,s.lift.blocked,...s.posts,...s.presses.map(o=>o.speed)]
  if(prior&&situation.every((n,i)=>prior.situation[i]===n)&&wanted.length===prior.wanted.length&&
    wanted.every(({q},i)=>q===prior.wanted[i].q)) return prior.rows
  const rows=wanted.map(item=>({...item,q:retrofitQuote(s,item.o)}))
  rows.sort((a,b)=>machineRank[a.q.status]-machineRank[b.q.status]||b.q.score-a.q.score||b.q.gain-a.q.gain)
  machineRankings.set(s,{situation,wanted,rows})
  return rows
}
function labMachineList(s,offer) {
  return machineAssets(s).map(o=>({o,q:retrofitLabel(s,o),fresh:machineOfferMatches(offer,o)})).filter(item=>item.q)
}
function labMachinesPanel(s,win={}) {
  const offer=win.machineOffer
  const filter=win.machineFilter||'all'
  const list=labMachineList(s,offer)
  const fresh=list.filter(labMachineFilters.fresh[1]).length
  const filters=Object.entries(labMachineFilters).map(([id,[label,test]])=>{
    if(id==='fresh'&&!offer) return ''
    return boardSwitch('labMachineFilter:'+id,'<span>'+label+'</span> <b>'+list.filter(test).length+'</b>',filter===id)
  })
  const rows=rankedMachines(s,filter,list)
  const best=rows[0]?.q
  const lead=best?.status==='ready'&&best.gain>0&&best.score>0?best:null
  const note=fresh&&filter==='fresh'?machineAdvice(s,offer,fresh):''
  return note+'<div class="lab-filters">'+filters.join('')+'</div>'+
    (rows.length?rows.map(({o,q})=>labMachineRow(s,o,q,q===lead)).join(''):paragraph('Keine Treffer'))+
    group(link('Forschung','lab'),link('Engpässe','constraints'))
}
function labMachineRow(s,o,q,first) {
  const line=o.lineId?'Linie '+o.lineId:departments[o.type]?'Vorfertigung':'Hauptlinie'
  const issue=retrofitNotice(s,q)
  const header='<bdi translate="no">'+retrofitHeading(q)+'</bdi>'
  const works=o.worksId?siteFor(plantAt(s,o.worksId)).name:'Stammwerk'
  const actions=button('Maschine zeigen','labLocate:'+q.key)
  const price=q.next&&q.status!=='working'?mark(q.price)+' · '+retrofitTime(q):''
  const next=retrofitTerms(q)+(price?'<small>'+price+'</small>':'')
  const gain=q.next&&q.status!=='working'?'<small>'+retrofitBenefit(q)+' · Versand pro Monat · '+
    retrofitDelivery(q,true)+'</small>':''
  const why=first?'<b class="lab-priority">★ Beste Aussicht auf mehr Versand nach Kosten</b>':''
  return '<article class="lab-machine" data-key="'+q.key+'">'+why+
    button('<canvas aria-hidden="true"></canvas><span><small>'+works+' · '+line+'</small>'+header+'</span>','inspectRetrofit:'+q.key)+
    '<div>'+next+'</div>'+gain+(issue?'<small class="lab-issue">'+issue+'</small>':'')+group(actions)+'</article>'
}
function drawLabMachines(content,s) {
  const assets=new Map(machineAssets(s).map(o=>[machineKey(o),o]))
  for(const row of content.querySelectorAll('.lab-machine')) {
    const o=assets.get(row.dataset.key)
    if(o) stationPortrait(row.querySelector('canvas'),s,portraitMachine(s,o))
  }
}
