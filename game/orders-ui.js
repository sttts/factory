'use strict'

// Text input lives outside the periodic panel refresh. Treat the query strictly as text.
function searchField(className,label,hint) {
  return '<label class="'+className+'"><span>'+label+'</span>'+
    '<input type="search" maxlength="64" placeholder="'+tr(hint)+'" aria-description="'+hint+'"></label>'
}
function orderFilterInput(className) {
  return searchField(className,'Filtern','Kunde, Produkt oder Modell …')
}
function productMatcher(query) {
  const clean=text=>text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('ß','ss')
  const term=clean(query.trim())
  return label=>clean(tr(label)).includes(term)||clean(label).includes(term)
}

// Match the buyer and model displayed on the actual offer, including special requests.
function matchesOrder(order,match) {
  return match(order.name||order.customer||'')||match(products[order.product].name)||match(modelLabel(requestModel(order)))
}
function searchResults(query,v) {
  const ids=catalogItems(state,v)
  if(!query.trim()) return catalogMatches(state,ids,v)
  const match=productMatcher(query)
  const section=(title,rows)=>rows.length?'<strong>'+title+'</strong>'+group(...rows):''
  const goods=[],raw=[],inputs=[],machines=[],projects=[]
  const related=[]
  for(const id of ids) {
    const p=products[id]
    if(match(p.name)||brandMatch(state,id,match)) goods.push(button(p.name+brandHint(modelFor(state,id)),'catalog:'+id))
    else if(!match(p.material)&&boardMatches(state,id,match)) related.push(id)
    if(match(p.material)) raw.push(button(p.material+' · '+p.name,'catalog:'+id))
  }
  for(const [key,[name,,,item]] of Object.entries(departments)) {
    if(match(item)) inputs.push(componentLink(key))
    if(match(name)) machines.push(button(name,'component:'+key))
  }
  for(const [key,[name]] of Object.entries(buildables)) if(!departments[key]&&match(name)) {
    const tech=buildTech(key)
    if(tech!=null&&!hasTech(state,tech)) machines.push(button(name,'upgradePath:'+tech))
    else if(listedForConstruction(state,key)) machines.push(button(name,'construct:'+key))
  }
  for(const [i,p] of state.presses.entries()) if(match(p.name)) machines.push(link(p.name,'press'+i))
  for(const [tech,[name]] of techniques.entries()) if(match(name)) projects.push(button(name,'upgradePath:'+tech))
  return section('Produkte',goods)+section('Rohstoff',raw)+section('Vorprodukte',inputs)+section('Maschinen',machines)+section('Forschung',projects)+catalogMatches(state,related,v)||
    paragraph('Keine Treffer')
}
function updateSearch(input,query,expanded=!!query.trim()) {
  const win=input.closest('.window'),results=win.querySelector('.catalog-results')
  const list=results.closest('details')
  if(list) list.open=expanded
  input.value=query
  updateDialogMarkup(results,expanded?searchResults(query,win.catalog):'')
  styleDialogActions(results,'search')
  translateTree(results)
}

// Load the whole catalogue only when opened. Typing already populates the same fold.
document.addEventListener('toggle',e=>{
  const list=e.target
  if(!list.isConnected||list.dataset.fold!=='catalog-list') return
  if(list.open!==list.querySelector('.catalog-results').hasChildNodes()) {
    updateSearch(list.closest('.content').querySelector('.catalog-search input'),'',list.open)
  }
},true)
document.addEventListener('input',e=>{
  if(e.target.matches('.order-tools input')) {
    const win=e.target.closest('.window')
    win.orderQuery=e.target.value
    refreshOrders(win,state)
  } else if(e.target.matches('.catalog-search input')) updateSearch(e.target,e.target.value)
})

// Keep a short history on the window, never on a saved company or on a machine index.
function productNavigation(win,action) {
  // A learning goal opens the ordinary desk. Closing it uncovers the goal already on the stack.
  if(win.dataset.kind==='guide') return
  const [command,target]=action.split(':')
  if(command==='volumes'&&win.dataset.kind==='volumes') return
  const routes=['boardOpen','volumes','showMachine','catalog','component','supplyFor','reviewOffer','prepare','proposalParts','readTech','upgradePath','locateTool','sector']
  if(win.dataset.kind==='lab') routes.push('visit')
  if(command==='panel') {
    if(!['catalog','product','press0','press1','table0','table1','bank','crew','hire','parts','lab','storage','clients','water'].includes(target)) return
    if(!['catalog','product','order','prepare','component','market','lab','clients'].includes(win.dataset.kind)) return
  } else if(!routes.includes(command)) return
  const content=win.querySelector('.content'),book=offerBooks.get(state)
  const goal=win.classList.contains('overview')?{...win.board}:win.catalog?{...win.catalog}:win.preparedLot||win.partAdvice||win.upgradeGoal
  return {kind:win.dataset.kind,goal,issue,catalogId,selectedPart,selected,marketIndex,prepareId,volumeProduct,
    lab:win.lab&&{book:{...win.lab},sheet:content.querySelector('.lab-sheet').scrollTop,list:content.querySelector('.lab-stack')?.scrollTop},
    query:content.querySelector('.catalog-search input')?.value,top:content.scrollTop,view:cameraPosition(),book:book&&{...book,list:book.list.slice()},
    results:content.querySelector('.catalog-results')?.scrollTop||0,
    open:[...content.querySelectorAll('details[open]')].map(el=>el.dataset.fold),previous:win.previousProduct}
}
function setProductReturn(win,entry) {
  if(!win) return
  win.previousProduct=entry
  updateProductReturn(win)
}

// Only product history restores a selection, filters and a camera position.
function updateProductReturn(win) {
  const title=win.querySelector('.title')
  title.querySelector('.return-product')?.remove()
  const nav=win.querySelector('.desk-nav')
  nav?.querySelector('[data-action=returnProduct]')?.remove()
  const entry=win.previousProduct
  if(entry&&nav) {
    const destination=tr(titles[entry.kind])
    nav.insertAdjacentHTML('afterbegin',button('<span></span>','returnProduct'))
    const back=nav.firstElementChild
    back.querySelector('span').textContent='← '+tr('Zurück')+(back.closest('.window-keys')?'':' · '+destination)
    back.setAttribute('aria-description',destination)
  } else if(entry) {
    title.insertAdjacentHTML('afterbegin','<button class="return-product" data-action="returnProduct" aria-label="Zurück">←</button>')
    translateTree(title.firstElementChild,true)
  }
}
function returnToProduct(win) {
  const entry=win.previousProduct
  if(!entry) return
  if(entry.kind!==win.dataset.kind) win.remove()
  ;({catalogId,selectedPart,selected,marketIndex,prepareId,volumeProduct}=entry)
  if(entry.book) offerBooks.set(state,entry.book)
  openPanel(entry.kind,entry.goal)
  const target=panels.lastElementChild
  if(entry.lab) {
    setLabBook(target,entry.lab.book)
    refreshPanel(target)
  }
  setProductReturn(target,entry.previous)
  if(entry.kind==='paper') {
    issue=entry.issue
    refreshPanel(target)
  }
  const content=target.querySelector('.content')
  const input=content.querySelector('.catalog-search input')
  if(input) {
    updateSearch(input,entry.query||'',entry.open.includes('catalog-list')||!!entry.query?.trim())
    content.querySelector('.catalog-results').scrollTop=entry.results
  }
  for(const el of content.querySelectorAll('details')) el.open=entry.open.includes(el.dataset.fold)
  if(entry.lab) {
    content.querySelector('.lab-sheet').scrollTop=entry.lab.sheet
    if(entry.lab.list!=null) content.querySelector('.lab-stack').scrollTop=entry.lab.list
  }
  content.scrollTop=entry.top
  frameMachine(state)
  Object.assign(camera,entry.view)
}

function researchSummaryCard(s,id) {
  const tech=productTech(id),ready=hasTech(s,tech)
  const [name,debut]=techniques[tech]
  const {cost,machineMonths,early,saving}=researchQuote(s,tech)
  const when=researchYear(s,tech)
  const first=Math.max(year(s),researchYear(s,tech,true))
  const issue=techIssue(s,tech)
  const missing=researchPath(s,tech).steps.filter(t=>t!==tech)
  const duration=labDuration(s,tech)
  if(ready) return row(name+brandHint(modelFor(s,id)),standardTechnology(s,tech)?'✓ '+standardLabel(s,tech):'✓ Serienreif')
  return row(button('Forschungsweg · '+name+brandHint(modelFor(s,id)),'upgradePath:'+tech),'Ab '+when)+
    row('Marktstart · '+debut,standardLabel(s,tech))+
    (missing.length?row('Vorstufen fehlen',missing.map(k=>techniques[k][0]).join(' · ')):'')+
    row('Maschinenbonus',mark(saving)+' · '+machineMonths+' Mon.')+
    (s.network.dossiers?.includes(id)?row('Fremde Pläne','−75 %'):'')+
    (first<debut?row('Vorlaufforschung',early?'+'+early*advanceSurcharge+' %':'Ab '+first):'')+
    group(button(s.research?.id===tech?'Noch '+duration+' Mon.':'Erforschen · '+mark(cost)+' · '+duration+' Mon.','research:'+tech,!!issue),
      link('Forschung öffnen','lab'),cost>s.money?link('Hausbank','bank'):'')+
    (issue?'<small>'+issue+'</small>':'')+(s.research?.id===tech?meter(Math.floor(researchProgress(s)*100)):'')
}
function toolInvestment(s,id) {
  return toolChains[id].filter(key=>!count(s,key)).reduce((sum,key)=>sum+buildables[key][1],0)
}
function priceTrend(s,id) {
  const previous=s.sales[1]?.prices[id]??s.prices[id]
  return previous===s.prices[id]?'→':previous>s.prices[id]?'↘':'↗'
}

// Bring the estimate and actions into view together. Routine redraws must never move the reader.
document.addEventListener('click',event=>{
  const summary=event.target.closest('.bid-head,[data-fold^="plant-offers"] > summary')
  if(!summary||summary.parentElement.open) return
  requestAnimationFrame(()=>{
    const body=summary.closest('.content')
    if(!body||!summary.parentElement.open) return
    const end=summary.parentElement.querySelector('.bid-body > .group')||summary.parentElement
    if(end.getBoundingClientRect().bottom>body.getBoundingClientRect().bottom) {
      body.scrollTop+=summary.getBoundingClientRect().top-body.getBoundingClientRect().top-6
    }
  })
})

// Keep a signed quote separate from this month's price for new business.
function priceReason(s,id,change=marketChanges(s,id)) {
  if(!change) return ''
  const {price,material,season}=change
  if(season&&price<0) return tr('Nach Weihnachten {0} % weniger pro Dose.').replace('{0}',-price)
  if(material>0&&material>-price) return tr('{0} kostet {1} % mehr.').replace('{0}',tr(products[id].material)).replace('{1}',material)
  if(price<0) return tr('Verkaufspreis um {0} % gefallen.').replace('{0}',-price)
  return ''
}

// Plot published bids, never a mixture of contracts and spot prices. Bound the chart to actual history.
function orderPriceChart(s,id) {
  const rows=s.sales.filter(r=>r.month<=s.month&&r.month>s.month-12).slice().reverse()
  const field=rows.at(-2)?.bids?.[id]>0&&rows.at(-1)?.bids?.[id]>0?'bids':'prices'
  const data=rows.filter(r=>Number.isFinite(r[field]?.[id]))
  if(data.length<2) return ''
  const values=data.map(r=>r[field][id])
  const min=Math.min(...values),max=Math.max(...values)
  const first=data[0].month,last=data.at(-1).month
  if(last===first) return ''
  const dx=270/(last-first)
  const x=m=>5+(m-first)*dx
  const y=p=>Math.round(25-36*(p-(min+max)/2)/Math.max(max-min,max*.1,.01))
  const points=data.map((r,i)=>x(r.month)+','+y(values[i]))
  const bands=id===0?data.filter(r=>canSeason(r.month)).map(r=>{
    const left=Math.max(0,x(r.month)-dx/2)
    return '<rect x="'+left+'" width="'+(Math.min(280,x(r.month)+dx/2)-left)+'" height="50" fill="#ffe59e"/>'
  }).join(''):''
  const current=values.at(-1),previous=values.at(-2)
  const label=field==='bids'?'Angebotspreis je Stück':'Tagespreis'
  const delta=marketChanges(s,id)?.material
  const material=delta?row(products[id].material+' · Vormonat',(delta>0?'+':'−')+Math.abs(delta)+' %'):''
  const ends=unitMark(previous)+' → '+unitMark(current)
  const color=current<previous?'#ae321d':'#14745d'
  const month=tr(dateAt(first))+' – '+tr(dateAt(last))
  return '<div class="bid-history">'+row(label,ends)+
    '<svg viewBox="0 0 280 50" role="img" aria-label="'+month+' · '+tr(label)+' · '+tr(ends)+'">'+bands+
    '<path d="M0 12H280M0 25H280M0 38H280" stroke="#dacba9" stroke-dasharray="3 4"/>'+
    '<polyline points="'+points.join(' ')+'" fill="none" stroke="#176f69" stroke-width="2.5" stroke-linejoin="round"/>'+
    '<polyline points="'+points.slice(-2).join(' ')+'" stroke="'+color+'" stroke-width="3"/>'+
    data.map((r,i)=>'<circle cx="'+x(r.month)+'" cy="'+y(values[i])+'" r="'+(i===data.length-1?3.5:2)+'" fill="'+
      (i===data.length-1?color:'#176f69')+'"><title>'+tr(dateAt(r.month))+' · '+tr(unitMark(values[i]))+'</title></circle>').join('')+
    '</svg><small>'+month+(bands?'<span>Weihnachtsgeschäft</span>':'')+'</small>'+material+'</div>'
}

// Include late deductions only once. The result is per order, before one-off construction costs.
function bidCalculation(s,e) {
  const {order,plan,materials,income}=e
  const net=bankAmount(e.net)
  const running=bankAmount(e.labour+e.energy)
  const rest=bankAmount(income-net-materials-running)
  return '<section class="bid-costs">'+row('Auftragswert',unitMark(plan.gross))+
    (plan.penalty?row('Verzugsabzug',flowAmount(-plan.penalty,true)):'')+
    row('Materialkosten',flowAmount(-materials,true))+
    row('Personal & Energie · '+plan.days+' Tage',flowAmount(-running,true))+
    row('Fracht und Wartung',flowAmount(-rest,true))+
    '<div class="bid-result '+flowSign(net)+'">'+row(net<0?'Geschätzter Verlust':'Geschätzter Gewinn',flowAmount(net,true))+'</div>'+
    '</section>'+orderPriceChart(s,order.product)
}

function missingPlant(s,id) {
  const needed=[]
  if(finishInvestment(s,id)&&!saleMachine(s,id)) {
    if(usesFoundingLine(s,id)) needed.push(...s.presses.filter(p=>p.removed).map(p=>p.name))
    else needed.push(buildables[finishType(id)][0])
  }
  const site=productionRecipe(id).site
  if(siteInvestment(s,site)) needed.push(dispatchLabels[site])
  return needed.map(name=>tr(name)).join(' + ')
}

// The summary is a disclosure, with no business action or nested button in its hit area.
function bidSummary(s,e,taken,investment) {
  const {order,plan}=e
  const {product:id,qty,name,due}=order
  const amount=bankAmount(e.net)
  const reason=!investment&&!plan.penalty&&amount<=0&&priceReason(s,id)
  const warning=taken?'Angenommen':order.declined?tradeCopy.declined:!currentTerms(s,id)?'Konditionen geändert · Prüfen':
    plan.risk?standingWarning(plan.risk):plan.late?'Liefertermin gefährdet':reason
  const label=investment?'Ausbaukosten':amount<0?'Verlust':'Gewinn'
  return '<summary class="bid-head">'+researchSample(productTech(id))+
    '<span><b>'+qty+' × '+products[id].name+'</b><small>'+name+'</small><small>'+
    (investment?missingPlant(s,id):'Bis '+dateAt(due))+'</small></span>'+
    '<span class="bid-total '+(investment?'build':flowSign(amount))+'"><small>'+label+'</small><b>'+
    (investment?mark(investment):flowAmount(amount))+'</b>'+
    (investment?'':'<small class="bid-unit">'+unitMark(order.price)+' je Stück</small>')+'</span>'+
    '<i aria-hidden="true"></i>'+(warning?'<span class="bid-reason '+(taken?'plus':plan.late||plan.risk||amount<0?'minus':'')+'">'+warning+'</span>':'')+'</summary>'
}
function donationUnitsRow(job) {
  return Number.isSafeInteger(job.extraDemand)?row('Nachfrage durch Spenden','+'+job.extraDemand+' Stück'):''
}
function productMargin(s,id) {
  const {job,estimate:e,profit,margin}=marketQuote(s,id)
  return '<details class="desk-fold" data-fold="margin"><summary class="margin '+(profit<0?'negative':'')+'">'+
    '<b>'+unitMark(profit)+' · '+margin+' %</b><span>Marge · Schätzung</span></summary>'+
    industryIndex(sectorOutlook(s,id))+row('Nachfrage',job.qty+' Stück')+donationUnitsRow(job)+
    row('Verkaufspreis',unitMark(job.price)+' '+priceTrend(s,id))+
    row('Material zum Tagespreis',unitMark(e.materials/job.qty))+row('Lohnanteil',unitMark(e.labour/job.qty))+
    row('Energieanteil',unitMark(e.energy/job.qty))+row('Fracht und Wartung',unitMark((e.transport+e.upkeep)/job.qty))+
    row('Verzugsabzug',unitMark(e.plan.penalty/job.qty))+row('Ausgaben je Stück',unitMark((e.income-e.net)/job.qty))+
    row('Technische Schwierigkeit','◆'.repeat(difficulty(id))+'◇'.repeat(5-difficulty(id)))+marketPanelLink(s,id)+'</details>'
}

// Test the intended product even when the previous order still uses clean sheet metal.
function needsExtraction(s,id) {
  const p=usesFoundingLine(s,id)?s.presses[0]:saleMachine(s,id)
  if(!p||!products[id].exhaust||p.removed) return false
  const active=climateSources(s).filter(a=>a.p!==p)
  return exhaustMap(s,[...active,{p,dirty:true}]).leaks.includes(p)
}
function launchText(s,id) {
  const job=s.contracts[id]
  const available=job&&!quoteTaken(s,job)?1:0
  const source=saleMachine(s,id)
  const tools=usesFoundingLine(s,id)?s.presses:source?[source,source]:[]
  const ready=tools.filter((p,i)=>!p.removed&&p.health>0&&!p.service&&!(p.buildUntil>s.time)&&employee(s,i)).length
  const current='Angebote · '+available+' · Maschinen · '+ready+' / 2'
  return current+(needsExtraction(s,id)?' · '+(tools[0]?.name||buildables[finishType(id)][0])+' · Abgase · Absaugung fehlt':'')
}

function launchCard(s,id,key=modelFor(s,id)) {
  return '<section class="launch-card">'+researchSample(productTech(id))+'<div><b>Serienreif · '+products[id].name+'</b>'+
    brandHint(key)+'<small>'+launchText(s,id)+'</small></div>'+group(button('Vorhaben ansehen','prepare:'+id),
      button('Produktkatalog','catalog:'+id))+'</section>'
}
function machineReadiness(s,o,busy) {
  if(o.removed) return 'Nicht vorhanden'
  if(o.buildUntil>s.time) return 'Im Bau'
  if(o.service) return 'Wartung'
  if(o.health<=0) return 'Defekt'
  if(o.stopped) return 'Ausgeschaltet'
  return busy?'Ausgelastet':'Frei'
}
function toolReadiness(s,key) {
  const [name]=departments[key]
  const machines=s.objects.filter(o=>o.type===key)
  const list=machines.map(o=>{
    const active=o.operator!==undefined&&o.status==='Läuft'
    const status=machineReadiness(s,o,active)
    const free=active||status==='Frei'&&o.operator!==undefined?100-utilization(o):0
    const location=name+' · '+o.x+' / '+o.y
    return row(button(location,'locateTool:'+key+'-'+cell(o.x,o.y)),
      (status==='Frei'&&o.operator===undefined?o.status||'Personal fehlt':status)+' · '+free+' %')
  }).join('')
  return row(componentLink(key),freeParts(s,key)+' Stück')+
    (list||row(processStep(s,key),'Nicht vorhanden'))
}

// The order needs one set from one of these sources. Never display them as cumulative shortages.
function materialRows(s,id,qty) {
  const type=rawSlots[id],raw=availableBlanks(s,id)
  const label=button(products[id].material+' · '+raw+(type?'':' / '+qty),'supplyFor:'+id)
  const purchase=row(label,unitMark(offer(s,id))+' · '+vendors[s.vendor])
  const incoming=nextSupply(s,id)
  const shipment=incoming?row('Unterwegs',incoming.incoming+' Stück · '+dealClock(incoming.left)):''
  if(!type) return purchase+shipment
  const source=componentFor(id,type),bin=inputLoad(s,0,type)
  const kits=freeKits(s,source)+(s.product===id&&bin?.type===null?bin.qty:0)
  const sets=substitutesOnHand(s,id,0)
  return row('<strong>Ein Satz je Stück</strong>',(raw+sets)+' / '+qty)+purchase+shipment+
    row(button(products[source].name+' · Eigenbedarf','catalog:'+source),kits+' · '+unitMark(kitCost(s,source)))+
    row(componentLink(type,id),sets-kits+' · '+unitMark(materialRate(type)))+
    '<small>Eigene Sätze ersetzen die Lieferung Stück für Stück.</small>'
}
function preparation(s,id) {
  const p=products[id],qty=s.contracts[id].qty
  const estimate=orderCost(s,s.contracts[id])
  const {buy}=estimate.plan
  const cash=startFunds(s,id,estimate)+(estimate.plan.investment??finishBudget(s,id))
  const source=saleMachine(s,id)
  const names=usesFoundingLine(s,id)?s.presses.map(p=>p.name):[buildables[finishType(id)][0]]
  const press=!usesFoundingLine(s,id)?(source?row(names[0],machineReadiness(s,source,s.product===id&&s.job)):row(names[0],'Nicht vorhanden')):s.presses.map((o,i)=>row(link(names[i],'press'+i),machineReadiness(s,o,!!s.job&&!s.finishRun)+
    (o.removed?' · '+mark(o.cost):''))).join('')
  const pack=mainTables(s).map((o,i)=>row(link('Packtisch '+(i+1),'table'+i),machineReadiness(s,o,!!s.job))).join('')
  const workers=s.posts.map((serial,i)=>serial===null?stationStaff(s,i,duties[i]):'').join('')
  let short=false
  const parts=partLists[id].map(type=>{
    if(substitutesRaw(id,type)) return ''
    const available=partAvailability(s,id,type,0)
    if(available<qty) short=true
    return row(componentLink(type,id),available+' / '+qty+' · '+unitMark(purchasePrice(s,id,type)))
  }).join('')
  return '<section class="preparation">'+row('<strong>'+p.name+'</strong>','Produktion vorbereiten')+
    materialRows(s,id,qty)+row('Finanzbedarf · Schätzung',mark(cash))+
    (cash>s.money?row('Es fehlen '+mark(cash-s.money),link('Hausbank','bank')):'')+
    (buy?group(button('Einkauf','supplyFor:'+id)):'')+
    parts+(short?settingSwitch('buyParts',s.network.buyParts)+button('Vorfertigung öffnen','proposalParts:'+id):'')+
    press+pack+row('Personal',link((9-s.posts.filter(x=>x===null).length)+' / 9 · Belegschaft','crew'))+workers+
    (products[id].exhaust?row(names[0]+' · Abgase',!source&&finishInvestment(s,id)?'Abluftanlage planen':
      needsExtraction(s,id)?button('Absaugung fehlt · Abluftanlage planen',source?'planAir:'+id:'planAir'):'✓ Abluft'):'')+
    (toolChains[id].length?'<hr><strong>Selbst herstellen · Freie Kapazität</strong>'+
      machineRoutes(id)+
      toolChains[id].map(key=>toolReadiness(s,key)).join(''):'')+'</section>'
}
function machineRoutes(id) {
  return partLists[id].map(type=>'<div class="make-route">'+machineChain(type).map(key=>
    buildables[key][0]+' → '+recipeInputName(id,key)).join(' → ')+'</div>').join('')
}

// The order's margin includes stock already paid for. Funding also covers missing equipment.
function proposalBudget(s,id,e) {
  const investment=finishBudget(s,id)
  const neededCents=Math.round((investment+startFunds(s,id,e))*100)
  return {investment,needed:neededCents/100,balance:(Math.round(s.money*100)-neededCents)/100}
}

function proposalTotals(s,e,budget) {
  const {plan,income,net}=e
  const {needed,balance}=budget
  const result=(label,value,amount)=>'<div class="proposal-result '+flowSign(value)+'">'+row(label,amount)+'</div>'
  return '<div class="proposal-totals"><div>'+
    row('Auftragswert',unitMark(plan.gross))+
    (plan.penalty?row('Verzugsabzug','−'+unitMark(plan.penalty)):'')+
    row('Produktionskosten',unitMark(income-net))+
    result('Geschätzter Gewinn',net,flowAmount(net,true))+'</div><div>'+
    row('Finanzbedarf · Schätzung',unitMark(needed))+row('Verfügbar',unitMark(s.money))+
    result(balance<0?'Fehlbetrag':'Kasse danach',balance,unitMark(Math.abs(balance)))+'</div></div>'
}

// The checklist and the short list in Orders read the same live reservations and machinery.
function proposalChecks(s,id,e,budget=proposalBudget(s,id,e)) {
  const {plan,order}=e
  const checks=[]
  const add=(ready,name,detail,label,action)=>checks.push({ready,name,detail,label,action})
  const base=usesFoundingLine(s,id)
  const machine=plan.track?lineMachine(s,plan.track):saleMachine(s,id)
  const tools=base?s.presses:machine?[machine]:[]
  const line=base?foundingMachineLabel(s):buildables[finishType(id)][0]
  const {investment,balance}=budget
  const side=s.lines.find(l=>l.id===plan.track)
  const posts=side?nextLineCrew(s,side,id):s.posts
  const staff=posts.filter(n=>n!=null).length

  // Having the research alone does not provide a production cell, a dock or an operator.
  const known=s.skills.includes(id)
  add(known,'Forschung',known?'Serienreif':'Forschung fehlt',known?'':'Zum Labor','readTech:'+productTech(id))
  if(investment) {
    const site=productionRecipe(id).site
    const name=siteInvestment(s,site)?line+' · '+dispatchLabels[site]:line
    add(false,name,mark(investment),known&&!s.remodel?'Bau planen':'','finishPlan:'+id)
  } else {
    const unavailable=tools.find(o=>machineReadiness(s,o,false)!=='Frei')
    const o=unavailable||tools[0]
    const command=base?'panel:press'+s.presses.indexOf(o):'showMachine:'+o.type
    add(!unavailable,line,unavailable?machineReadiness(s,o,false):'Vorhanden','Details',command)
  }
  const supplied=order.qty-plan.buy
  const arriving=nextSupply(s,id)
  const material=rawSlots[id]?'Ein Satz je Stück':products[id].material
  const delivery=arriving?' · '+tr('Unterwegs')+' '+dealClock(arriving.left):''
  add(!plan.buy,material,supplied+' / '+order.qty+delivery,plan.buy?'Einkauf':'','supplyFor:'+id)
  for(const {type,left,make,incoming,unloading} of plan.inputs.components) {
    const source=make?'Eigenfertigung':s.network.buyParts?'Zukauf':'Fehlt'
    const delivery=incoming?'Unterwegs':unloading?'Wird entladen':''
    const detail=(order.qty-left)+' / '+order.qty+(delivery?' · '+tr(delivery):'')+(left?' · '+tr(source):'')
    add(!left||make||s.network.buyParts,recipeInputName(id,type),detail,'Vorfertigung','proposalParts:'+id)
  }
  add(staff===posts.length,'Personal',staff+' / '+posts.length,staff<posts.length?'Einstellen':'','panel:hire')
  if(products[id].exhaust) {
    const ready=!!tools.length&&!tools[0].removed
    const leak=ready&&needsExtraction(s,id)
    add(ready&&!leak,'Abluft',!ready?'Nach dem Bau prüfen':leak?'Absaugung fehlt':'In Ordnung',
      leak?'Abluftanlage planen':'',base?'planAir':'planAir:'+id)
  }
  const grid=gridBalance(s)
  add(!grid.peak,'Netzanschluss',grid.demand+' / '+grid.capacity+' kW',grid.peak?'Transformator':'','construct:transformer')
  add(balance>=0,'Finanzbedarf',balance<0?'Zu wenig Geld':'Gedeckt',balance<0?'Hausbank':'','panel:bank')
  return checks
}

function proposalProgress(checks) {
  const done=checks.filter(c=>c.ready).length
  return '<span class="proposal-progress">'+done+' / '+checks.length+
    '<progress value="'+done+'" max="'+checks.length+'"></progress></span>'
}

function proposalList(s) {
  if(!s.proposals?.length) return ''
  return '<b>Vorhaben</b> · <small>Unverbindlich</small>'+s.proposals.map(({product:id})=>{
    const checks=proposalChecks(s,id,offerQuote(s,id))
    const next=checks.find(c=>!c.ready)
    const detail=proposalChanged(s,id)?'Konditionen geändert · Prüfen':next?.name||'In Ordnung'
    return button('<span><b>'+products[id].name+'</b><small>'+detail+'</small></span>'+
      proposalProgress(checks)+' ↗','prepare:'+id)
  }).join('')
}

// A fresh offer for an existing product is an extra contract, not a change to the signed quantity.
function additionalOrder(s,o) {
  const quantity=s.orderQueue.reduce((sum,j)=>sum+(j.product===o.product&&!j.internal?j.qty:0),0)
  return quantity?'<small class="extra-lot"><b>Zusätzlicher Auftrag</b> · Warteliste · '+
    quantity+' → '+(quantity+o.qty)+' × '+products[o.product].name+'</small>':''
}

let prepareId=0
function preparePanel(s,win={}) {
  const id=prepareId

  // Keep the exact lot across month-end, queue edits and the transition into production.
  win.preparedLot??=acceptedQuote(s,s.contracts[id])
  const lot=win.preparedLot
  const active=lot&&s.job&&(s.job===lot||lot.estimate&&s.job.estimate===lot.estimate)
  const position=s.orderQueue.indexOf(lot)+1
  if(lot&&!active&&!position) return paragraph('Dieser Auftrag ist nicht mehr offen.')+link('Zum Auftragsbuch','order')
  const e=offerQuote(s,id,active?s.job:lot)
  const {order}=e
  const budget=proposalBudget(s,id,e)
  const saved=!lot&&savedProposal(s,id)
  const taken=!!lot||quoteTaken(s,s.contracts[id])
  const reviewed=!taken&&currentTerms(s,id)
  const checks=proposalChecks(s,id,e,budget)
  const next=checks.find(c=>!c.ready&&c.label)
  const steps=checks.map(c=>{
    const action=c.label?button(c.label,c.action):''
    return '<div class="proposal-step '+(c.ready?'done':'pending')+(c===next?' proposal-next':'')+'">'+
      '<b aria-hidden="true">'+(c.ready?'✓':'!')+'</b><div><strong>'+c.name+'</strong>'+
      '<small>'+c.detail+'</small></div>'+action+'</div>'
  }).join('')
  const pin=saved?button('Nicht mehr merken','forgetOffer:'+id):
    !taken&&!order.declined&&reviewed?button('Vorhaben merken','rememberOffer:'+id):''
  const decision=taken?link('Zum Auftragsbuch','order'):order.declined?'':!reviewed?
    button('Konditionen geändert · Prüfen','reviewTerms:'+id):
    button('Auftrag annehmen','accept:'+id,!s.skills.includes(id)||dockMissing(s,id)&&!s.job&&!s.orderQueue.length)
  const old=saved&&proposalChanged(s,id)?row('Bisher',properName(tr(saved.name))+' · '+orderLabel(saved)):''
  const status=active?'In Produktion':position?'Warteliste · '+position:''
  const extra=!taken&&!order.declined?additionalOrder(s,order):''
  const note=lot?'Angenommen · Die Vorbereitung löst keinen weiteren Auftrag aus.':taken?'Angenommen':
    order.declined?tradeCopy.declined:saved?'Unter Aufträge gespeichert. Noch kein Auftrag.':
    'Merken ist unverbindlich. Die Lieferfrist läuft ab Annahme.'
  return '<section class="proposal"><div class="proposal-header">'+sampleImage(id,false)+
    '<div><strong>'+products[id].name+'</strong><small>'+order.name+'</small></div>'+
    '<div><small>'+(status||'Liefertermin')+'</small><b>'+orderLabel(order)+'</b></div></div>'+
    old+extra+proposalTotals(s,e,budget)+
    (budget.investment?row('Investition',mark(budget.investment)):'')+
    panelFold('quote-'+id,'Kosten im Detail',routeCostRows(s,order,e,budget.investment))+
    orderDates(s,order,e,{preparing:true})+
    '<small>'+note+'</small>'+(lot?'':group(pin,decision))+
    '<div class="proposal-heading"><b>Produktionsbereitschaft</b>'+proposalProgress(checks)+'</div>'+steps+
    group(lot?decision:'',button(lot&&!quoteTaken(s,s.contracts[id])&&!s.contracts[id].declined?
      'Angebot ansehen · '+orderLabel(s.contracts[id]):'Angebote vergleichen','reviewOffer:'+id),
      button('Produktkatalog','catalog:'+id))+'</section>'
}
// Compare the two real invoices against the same production slot, including per-piece rounding.
function deadlineComparison(s,o,e) {
  if(e.plan.issue||o.spot||o.internal||bindingOrder(o)||o.extended) return ''
  const extended=extendedOrder(o)
  const delta=settlement(s,extended,e.plan.load).income-e.income
  return '<div class="deadline-comparison">'+
    row('Geschätzter Gewinn · '+dateAt(o.due),flowAmount(e.net,true))+
    row('Frist +3 Monate · '+dateAt(extended.due),flowAmount(e.net+delta,true))+
    row('Preis −8 % · Gewinndifferenz','<span class="'+flowSign(delta)+'">'+flowAmount(delta)+'</span>')+
    (s.orderQueue.includes(o)?'<small>Verlängern ab Produktionsbeginn.</small>':'')+'</div>'
}

function orderDates(s,o,e,{charted=false,preparing=false}={}) {
  const plan=e.plan,cost=e.income-e.net
  const late=settlement(s,o,(o.due+1)*MONTH)
  const day=d=>dateAt(Math.floor(d/MONTH))+' · Tag '+(1+Math.floor(d%MONTH))
  const load=plan.range?plan.range.map(day).join(' – '):day(plan.load)
  // Keep the forecast range and accounting details when the line already shows the two dates.
  return donationUnitsRow(o)+(plan.issue?(charted?'':row('Termin offen',plan.issue)):
    (charted&&!plan.range?'':row('Verladung',load))+row(o.firstDrop?'Restzahlung':'Zahlungseingang',
      o.spot?day(plan.load):(o.firstDrop?mark(plan.payable)+' · ':'')+dateAt(plan.payment)))+
    (o.spot||charted||preparing?'':row('Lieferfrist',dateAt(o.due)))+
    (!preparing&&plan.penalty?row('Verzugsabzug','−'+mark(plan.penalty)):'')+
    deadlineComparison(s,o,e)+(o===s.runout?'':
    '<details data-fold="dates-'+o.product+'"><summary>'+(plan.measured?'Gemessener Takt':'Theoretischer Takt')+
    ' · '+Math.round(plan.rate)+' Stück / Monat</summary>'+
    (plan.issue?'':row('Produktionsbeginn',day(plan.start))+row('Fertigstellung',day(plan.finish)))+
    row('Wartezeit',plan.issue?'—':Math.ceil(plan.wait*MONTH)+' Tage')+row('Produktionszeit',plan.days+' Tage')+
    (preparing?'':row('Auftragswert',mark(plan.gross))+row('Produktionskosten',unitMark(cost)))+
    (o.spot?'':row('Verzugsabzug · 20 %',flowAmount(-late.penalty)+' · Geschätzter Gewinn · '+flowAmount(late.income-cost,true)))+
    '</details>')
}

// An offer on screen survives month-end in the same position, with a review step for changed terms.
const reviewedOffers=new WeakMap()
function currentTerms(s,id) {
  if(!reviewedOffers.has(s)) reviewedOffers.set(s,new Map())
  const seen=reviewedOffers.get(s)
  if(!seen.has(id)) seen.set(id,s.contracts[id])
  return seen.get(id)===s.contracts[id]&&!proposalChanged(s,id)
}
function offerActions(s,id,taken,loss=false) {
  const o=s.contracts[id]
  const free=!taken&&s.lines.length&&lineChoices(s,o).find(q=>q.free)
  const queued=!free&&(s.job||s.orderQueue.length)
  const action=o.declined?tradeCopy.declined:taken?'Angenommen':queued&&s.orderQueue.length?'In Warteliste aufnehmen':
    queued?'Als nächsten Auftrag annehmen':'Jetzt annehmen'
  const spot=button('Tagespreis · 24 × '+unitMark(s.prices[id]),'spot:'+id)
  if(!currentTerms(s,id)) return {main:group(button('Konditionen geändert · Prüfen','reviewTerms:'+id))}
  const accept=button(loss&&!taken&&!o.declined?'Trotzdem annehmen':action,'accept:'+id,taken||o.declined)
  const decline=o.requestKey&&!taken&&!o.declined?button(tradeCopy.decline,'declineQuote:'+id):''
  return {
    main:(free&&!o.declined?row('Linie',laneBadge(free.id)+' '+lineLabel(free.id)):'')+
      (queued&&!taken&&!o.declined?additionalOrder(s,o)+'<small>Die Lieferfrist läuft ab Annahme.</small>':'')+
      group(taken||o.declined?'':button('Vorhaben ansehen','prepare:'+id),accept,taken||o.declined?spot:''),
    more:group(taken||o.declined?'':spot,decline,taken?button('Auftragsbuch','orderList:all'):'',
      taken||o.declined?button('Produktion vorbereiten','prepare:'+id):'')
  }
}
function firstDelivery(s) {
  const b=s.firstDecorated
  if(!b) return ''
  const pending=b.due>s.month
  const total=row('Produktionskosten',unitMark(-b.actual))
  const detail=b.charges?'<details data-fold="delivery-costs"><summary>'+total+'</summary>'+
    Object.entries(lotCosts).map(([key,label])=>row(label,unitMark(-(b.charges[key]||0)))).join('')+'</details>':total
  return '<section class="launch-bill"><b>Schmuckdosen · '+b.qty+' Stück</b>'+
    (b.estimate?row('Vorkalkulation',flowAmount(b.estimate.income-b.estimate.cost,true)):'')+
    row('Auftragswert',mark(b.income+b.penalty))+row('Verzugsabzug',mark(-b.penalty))+
    row('Rechnungsbetrag',mark(b.income))+detail+
    row('Vor Zinsen und Steuern',flowAmount(b.income-b.actual,true))+
    row(pending?'Ausstehend':'Zahlungseingang',mark(b.income)+' · '+dateAt(b.due))+'</section>'
}

// The dock hover and a tap into the order book show the same trip, not the cumulative sales counter.
function updateTruckCard(el,load) {
  const items=load.items||[]
  const limit=Math.max(1,Math.min(6,Math.floor((innerHeight-245)/62)))
  const key=language+limit+JSON.stringify(load)
  if(el.manifestKey===key&&el.firstElementChild?.classList.contains('truck-card')) return
  el.manifestKey=key
  const full=items.find(r=>r.done===r.qty)
  const title=items.length>1?'Sammelladung':items[0]?.done>items[0]?.now?'Restlieferung':'Versand'
  const total=tr('{0} geladen').replace('{0}',load.n+' / '+load.total)
  const bars=items.map(o=>'<i style="width:'+100*o.now/load.total+'%;background:'+truckInk(o.product)[1]+'"></i>').join('')
  const head='<div class="truck-title"><b>'+tr('Lkw')+' · '+tr(title)+'</b><strong>'+total+'</strong></div>'+
    '<div class="truck-meter" aria-hidden="true">'+bars+'</div>'
  const columns='<div class="truck-row truck-labels"><span>'+tr('Produkt · Kunde')+'</span><span>'+tr('Im Lkw')+'</span><span>'+tr('Auftrag')+'</span></div>'
  const visible=items.slice(0,limit)
  if(full&&!visible.includes(full)) visible[limit-1]=full
  const rows=visible.map(o=>{
    const done=o.done===o.qty
    const due=done?'✓ '+tr('Komplett'):o.due==null?'':tr('Bis {0}').replace('{0}',lotDate((o.due+1)*MONTH-1))
    return '<div class="truck-row"><div>'+sampleImage(o.product,false)+'<span><b>'+tr(products[o.product].name)+'</b>'+
      '<small>'+properName(tr(o.customer))+'</small></span></div>'+
      '<strong><i style="background:'+truckInk(o.product)[1]+'"></i>'+o.now+'</strong>'+
      '<b'+(done?' class="truck-done"':'')+'>'+o.done+' / '+o.qty+'<small>'+due+'</small></b></div>'
  }).join('')
  const more=items.length>limit?'<small>'+tr('+{0} im Auftragsbuch').replace('{0}',items.length-limit)+'</small>':''
  const reason=full?tr('Abfahrt – {0} vollständig').replace('{0}',tr(products[full.product].name)):
    load.n===load.total?tr('Abfahrt – Lkw voll'):tr('Abfahrt – Weihnachts-Eilauftrag')
  const status=load.last?'<div class="truck-reason">'+reason+'</div>':''
  el.innerHTML='<section class="truck-card">'+(items.length?head+columns+rows+more+status:
    load.total?head:tr('Kein Auftrag'))+'</section>'
}

// A handful of contracts needs only the list. Keep the filter mounted when the queue grows.
function orderBook() {
  const tabs=['all','active','queued'].map(key=>'<button data-queue="'+key+'" data-intent="filter"></button>')
  return '<div class="order-truck" hidden></div><div class="order-tools" hidden>'+orderFilterInput('order-search')+
    '<div class="order-links">'+tabs.join('')+'</div></div>'+
    '<details data-fold="load-plan" class="order-plan" hidden><summary>Verladeplan<span></span></summary><div></div></details>'+
    '<div class="proposals"></div><div id="orderRows"></div>'+
    '<p class="order-empty" hidden></p>'+
    '<details data-fold="order-history"><summary>Kunden und Abrechnung</summary><div class="order-history"></div></details>'+
    '<div class="order-new">'+button('<span aria-hidden="true">＋</span> Neue Aufträge','panel:product')+'</div>'
}

function orderHistory(s) {
  return firstDelivery(s)+orderExtras(s)+
    row('Stammwerk · Bisher verkauft',s.totalSales.toLocaleString('de-DE')+' Stück')+
    group(link('Kalkulation','estimate'),link('Zahlungskalender','cash'),link('Statistik','stats'),link('Werkskarte','region'))
}

function orderFigures(s,o,plan) {
  // Secondary lines keep their own signed estimate until the lorry has collected the lot.
  const estimate=plan?orderCost(s,o,plan):null
  const gross=o.firstDrop?settlement(s,o,null).gross:(o.price??o.rate)*o.qty
  const profit=estimate?estimate.net:o.estimate?o.estimate.income-o.estimate.cost:null
  const margin=!Number.isFinite(profit)||!gross?null:Math.round(100*profit/gross)
  return {estimate,gross,profit,margin}
}

// The order total spans trips. Only show the live truck's share against that same lot.
function orderLoad(s,{order,stage}) {
  if(stage==='queued'||!boxedGoods(order)||stage==='pickup'&&order.hauled===undefined) return ''
  const truck=truckCargo(s,truckAge(s))
  const item=truck.items?.find(i=>order.lotId&&i.lotId===order.lotId)
  const now=item?.now||0,sent=hauled(order)-(truck.last?now:0)
  return '<div class="order-load">'+row('Schon abgefahren',sent+' Stück')+row('Auf diesem Lkw',now+' Stück')+'</div>'
}

function orderDetail(s,entry,{estimate,gross,profit},charted=false) {
  const {order:o,stage,line}=entry
  const payment=o.spot?'Zahlung bei Abholung.':!o.standing&&s.crisis?
    'Zahlung zwei Monate nach der letzten Lieferung.':'Zahlung im Monat nach der letzten Lieferung.'
  const value=o.internal?'':row('Auftragswert',mark(gross))+
    (profit===null?'':row(estimate?'Geschätzter Gewinn':'Vorkalkulation',flowAmount(profit,true)))
  const product=button('Produktkatalog','catalog:'+o.product)

  // Parallel lines use their own production state and signed quote, not the main line's schedule.
  if(line) {
    const pickup=stage==='pickup'
    return orderLoad(s,entry)+row('Linie '+line,pickup?'Wartet auf Abholung':o.state)+
      value+
      (charted||o.spot?'':row('Liefertermin',dateAt(o.due)))+paragraph(payment)+
      group(pickup?'':'<button data-queue="line" data-intent="view">Linie '+line+' ↗</button>',product)
  }

  const dates=orderDates(s,o,estimate,{charted})
  const equipment=o===s.runout?'':finishAdvice(s,o,estimate)
  const paymentNote=o.internal||!estimate.plan.issue?'':paragraph(payment)
  if(stage==='queued') return value+dates+paymentNote+group(button('Produktion vorbereiten','prepare:lot'),product)+equipment

  // Only the order on the machines can change its settings. Keep the extension tied to its signed lot.
  const extend=o.spot||o.extended||bindingOrder(o)?'':button('Frist +3 Monate · Preis −8 %','extend:'+orderKey(o))
  const bonus=o!==s.job||!openingContract(s)?'':rushPending(s)?
    panelFold('rush-fee','Weihnachts-Eilauftrag',holidayRequest(s)):openingOutcome(s)
  const production=o!==s.job?'':problemCard(s)+bonus+(s.vacancies?link('Personal fehlt · '+s.vacancies,'crew'):'')
  const actions=group(o===s.job?link('Kalkulation','estimate'):'',link('Materialfluss & Engpässe','production'),extend,product)

  // Every box on a cart, bench or forklift still belongs to the outgoing lot.
  const logistics=o!==dispatchLot(s)?'':(loadingStaff(s,o)?'':stationStaff(s,7,'Stapler'))+
    row('Wartet am Packtisch',s.waiting)+row('Fertig im Werk',s.packed+s.lift.load)+
    row('Davon auf dem Weg zum Stapler',s.toLift||0)+row('Davon am Stapler',(s.atLift||0)+s.lift.load)
  const tools=group(o===s.job?button('Material','followGoal:market'):'',o===dispatchLot(s)?button('Wagen','find'):'')
  return orderLoad(s,entry)+equipment+requestCard(s,o)+orderSteps(s,o)+production+value+dates+paymentNote+actions+logistics+tools
}

function updateOrderSection(el,text) {
  if(el.lastText===text) return
  const folds=[...el.querySelectorAll('details[open]')].map(d=>d.dataset.fold)
  updateDialogMarkup(el,text)
  if(el.querySelector('[data-plan] canvas')) drawBuildSamples(el,state)
  styleDialogActions(el,'order')
  translateTree(el)
  for(const d of el.querySelectorAll('details')) d.open=folds.includes(d.dataset.fold)
  el.lastText=text
}

// Internal production has no sales serial. Give such a ticket a local key without changing the save.
const internalTickets=new WeakMap()
let internalTicket=0
function orderKey(order) {
  if(order.lotId!=null) return String(order.lotId)
  if(!internalTickets.has(order)) internalTickets.set(order,'i'+(++internalTicket))
  return internalTickets.get(order)
}

function plannedDates(lot) {
  const {start,load,gap,risk}=lot.race
  if(load==null) return tr(lot.issue||lot.plan.issue||'Termin offen')
  const result=gap==null?marketTerms(lot.entry.order)||tr('Ohne Lieferfrist'):risk==='tight'&&gap>0?tr('Frist gefährdet'):raceOutcome(gap)
  return (start==null?'':tr('Beginn')+' '+lotDate(start)+' → ')+lotDate(load)+' · '+result
}

function loadingBlock(lot,selected,visible) {
  const {entry:{order,stage},race:{start,load,due,risk},track}=lot
  const key=orderKey(order),context=visible&&!visible.has(order)
  const interactive=visible&&!context
  const tag=interactive?'button':'span'
  const action=interactive?' data-action="revealLot:'+key+'"':''
  const classes=[stage,risk,context?'dim':'',selected===key?'picked':''].join(' ')
  const phase=lot.entry.phase?tr(lot.entry.phase)+' · ':''
  const label=lotLine(track)+' · '+phase+order.qty+' × '+tr(products[order.product].name)+' · '+plannedDates(lot)+
    (due==null?'':' · '+tr('Lieferfrist')+' '+lotDate(due))
  const stamp=load==null?'? · '+tr('Termin offen'):lotDate(load)
  const late=risk==='late'?100*Math.min(1,(load-due)/Math.max(1,load-start+1)):0
  return '<'+tag+action+' data-show-lot="'+key+'" class="plan-lot '+classes+'" style="--late:'+late+'%"'+
    ' title="'+label+'" aria-label="'+label+'"><span>'+sampleImage(order.product,false)+
    '<b>'+stamp+'</b>'+(load==null?'':'<em>'+lotDate(load,true)+'</em>')+'</span></'+tag+'>'
}

function idleLine(s,id,today) {
  const line=s.lines.find(l=>l.id===id)
  const reason=routeIssue(s,line,line?.product??s.product)
  if(reason) return tr(reason)
  const ready=Math.floor(lineReadyAt(s,line))
  return ready>today?tr('Ab {0} frei').replace('{0}',lotDate(ready)):tr('Frei')
}

// The contract marker sits at the end of the last allowed day, on the same axis for all lines.
function loadingPlan(s,lots,selected,visible) {
  const today=Math.floor(s.time)
  const end=Math.max(today,...lots.map(({race})=>Math.max(race.load,race.due)))+1
  const at=d=>100*Math.max(0,d-today)/(end-today)
  const groups=new Map(lotGroups(lots))
  const all=!visible||visible.size===lots.length

  // A truck can still be collecting a shipment after its production line has been dismantled.
  const lines=new Set(shiftLines(s).map(l=>l.id))
  const tracks=new Set([...lines,...groups.keys()])
  return [...tracks].map(track=>{
    const group=groups.get(track)||[]
    const badge=track==null?'<b>?</b>':laneBadge(track)
    const row=content=>'<div class="plan-lane">'+badge+'<div>'+content+'</div></div>'
    if(all&&!group.length) return row('<div class="plan-rail">'+idleLine(s,track,today)+'</div>')

    // Filtering keeps the earlier work that explains the wait without rescheduling any lot.
    const last=all?group.length-1:group.findLastIndex(lot=>visible.has(lot.entry.order))
    if(last<0) return ''

    // An earlier lot may still be on the ramp when the next one starts. Preserve both time spans.
    const lanes=[[]]
    for(const lot of group.slice(0,last+1)) {
      const prior=lanes.at(-1).at(-1)
      if(prior&&(prior.entry.order===s.runout||lot.race.start!=null&&lot.race.start<prior.race.load)) lanes.push([])
      lanes.at(-1).push(lot)
    }
    return lanes.map(lane=>row(renderRail(lane,lines.has(track)&&lane.at(-1)===group.at(-1)))).join('')
  }).join('')

  function renderRail(lane,final) {
    const dates=new Set(lane.map(lot=>lot.race.due).filter(d=>d!=null))
    const marks=[...dates].map(d=>'<i class="plan-flag" style="left:'+at(d+1)+'%"></i>').join('')
    const slots=[],unknown=[]
    for(const [index,lot] of lane.entries()) {
      const {start,load}=lot.race
      const block=loadingBlock(lot,selected,visible)

      // An unknown date must not fill a fictitious interval in the schedule.
      if(start==null||load==null) unknown.push(block)
      else {
        const left=at(start),next=lane[index+1]?.race.start
        const right=at(Math.min(next??end,load+1))
        slots.push({left,width:Math.max(0,right-left),stage:lot.entry.stage,block})
      }
    }

    // Same-day handovers share a date, never a hit target. Keep the true scale above the buttons.
    const short=slots.some(slot=>slot.width<(innerWidth<500?19:10))
    const bars=slots.map(({left,width,stage,block})=>'<div class="plan-slot '+stage+'" style="left:'+left+'%;width:'+width+
      '%">'+(short?'':block)+'</div>')

    // The full line is available for this caption, independent of how little time remains after loading.
    const free=lane.at(-1).plan.freeAt,load=lane.at(-1).race.load
    let availability=''
    if(final&&!unknown.length&&free!=null&&free<end&&load+1<end) {
      const from=Math.floor(free)
      const label=(from<load?tr('Fertigung')+' · ':'')+tr('Ab {0} frei').replace('{0}',lotDate(from))
      availability='<div class="plan-free"><span>'+label+'</span></div>'
    }

    // A final pickup has its own rail starting today. Label the short bar without implying a full-width task.
    const pickup=short&&lane.length===1&&lane[0].entry.order===s.runout
    const caption=pickup?'<div class="plan-pickup" style="margin-left:'+slots[0].width+'%">'+slots[0].block+'</div>':''
    const rail=bars.length?'<div class="plan-rail'+(short?' compact':'')+'">'+marks+bars.join('')+caption+'</div>':''
    const tickets=short&&!pickup?'<div class="plan-tickets">'+slots.map(slot=>slot.block).join('')+'</div>':''
    const pending=unknown.length?'<div class="plan-pending">'+(!rail?marks:'')+unknown.join('')+'</div>':''
    return rail+tickets+pending+availability
  }
}

function planCalendar(s,lots) {
  const date=lots[0].race.due
  const shared=date!=null&&lots.every(lot=>lot.race.due===date)
  return tr('Heute')+' · '+lotDate(Math.floor(s.time))+(shared?' '+deliveryFlag()+lotDate(date):'')
}

// Only recompute a candidate for a waiting lot with another suitable line. Never change its reservation.
function planAdvice(s,lots) {
  const queued=lots.filter(lot=>lot.entry.stage==='queued')
  queued.sort((a,b)=>(a.race.gap??Infinity)-(b.race.gap??Infinity))
  if(s.lines.length) for(const lot of queued) {
    const {entry:{order},track,race}=lot
    let best
    for(const {id,issue,load} of lot.plan.choices) {
      // The earliest possible date rules out slower lines before pricing a complete alternative.
      const limit=best?.day??race.load??Infinity
      if(id===track||issue||load>=limit) continue
      const plan=orderOutlook(s,null,{order,line:id}).get(order)
      if(plan.track!==id||plan.issue||plan.forecastIssue||plan.load==null) continue
      const day=Math.floor(plan.load)
      if(day<limit) best={id,day}
    }
    if(!best) continue
    const line=lineLabel(best.id)
    const when=race.load==null?tr('Termin offen'):race.gap==null?lotDate(race.load):raceOutcome(race.gap)
    const title=order.qty+' × '+tr(products[order.product].name)+' · '+when
    const link=button(tr('{0} prüfen').replace('{0}',line)+' ›','chooseLane:'+orderKey(order)+','+best.id)
    return '<div class="plan-advice '+race.risk+'"><span><b>'+title+'</b><small>'+
      tr('{0} kann am {1} verladen.').replace('{0}',line).replace('{1}',lotDate(best.day))+'</small></span>'+link+'</div>'
  }
  const problem=lots.find(lot=>lot.race.risk==='late')||lots.find(lot=>lot.plan.issue||lot.plan.capability)||
    lots.find(lot=>lot.race.risk==='tight')
  if(!problem) return ''
  const {plan,race,entry:{order}}=problem
  const text=plan.issue||plan.capability||race.risk==='tight'&&race.gap>0&&'Frist gefährdet'
  return '<div class="plan-advice late">⚠ '+tr(products[order.product].name)+' · '+
    (text?tr(text):raceOutcome(race.gap))+'</div>'
}

function refreshLoadingPlan(win,s,lots,visible) {
  const section=win.querySelector('.order-plan')
  const parallel=!!s.runout||!!s.lines.length||lots.some(lot=>lot.track)
  section.hidden=!visible.length||!parallel&&!s.orderQueue.length
  if(section.hidden) return
  const calendar=section.querySelector('summary span')
  updateOrderSection(calendar,planCalendar(s,lots))
  if(!section.ontoggle) {
    section.open=parallel
    section.ontoggle=()=>{
      if(section.open&&section.isConnected) refreshOrders(win,state)
    }
  }
  if(!section.open) return
  const matches=new Set(visible.map(e=>e.order))
  const selected=lots.filter(lot=>matches.has(lot.entry.order))
  const bars=loadingPlan(s,lots,win.selectedLot,matches)
  updateOrderSection(section.lastElementChild,bars+planAdvice(s,selected)+lotSupplies(lots))
}
