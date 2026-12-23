'use strict'

// The selected product is a lens on the production graph. Research and physical inputs are distinct.
let catalogId=12,selectedPart='stamp'
const sectors={classic:'Grundsortiment',wood:'Holz & Papier',textile:'Textilien',steel:'Metallbau',road:'Fahrzeuge',
  sea:'Schifffahrt',air:'Luftfahrt',electric:'Elektrotechnik',future:'Zukunftstechnik'}

// A direct link selects its own product. Keep compatible filters, never substitute another product.
const catalogFilters={all:'Alle',ready:'Serienreif',lab:'Mit Forschung',later:'Später'}
const catalogPageSize=5
function catalogStatus(s,id) {
  if(s.skills.includes(id)) return 'ready'
  return researchPath(s,productTech(id)).steps.every(t=>researchYear(s,t)<=year(s))?'lab':'later'
}
function catalogItems(s,v) {
  return products.map((p,id)=>id).filter(id=>(v.sector==='all'||(products[id].sector||'classic')===v.sector)&&
    (v.filter==='all'||catalogStatus(s,id)===v.filter))
}
function catalogView(s,id,previous) {
  let {sector='all',filter='all',extra=false}=previous||{}
  if(sector!==(products[id].sector||'classic')) sector='all'
  if(filter!=='all'&&catalogStatus(s,id)!==filter) filter='all'
  return {sector,filter,extra}
}
function showCatalog(id,query='') {
  const view=catalogView(state,id,$('#win-catalog')?.catalog)
  if(query.trim()) {
    const match=productMatcher(query)
    view.part=partLists[id].find(type=>machineChain(type).some(k=>match(departments[k][0])||match(recipeInputName(id,k))))
  }
  catalogId=id
  openPanel('catalog',view)
}
function changeCatalog(s,win,command,arg) {
  const v=win.catalog,previous=catalogId
  if(command==='catalogLine') v.extra=arg==='extra'
  if(command==='catalogPart') v.part=arg
  if(command==='catalogLine'||command==='catalogPart') return
  const content=win.querySelector('.content')
  const input=content.querySelector('input')
  if(command==='catalogList') v.list=!v.list&&!input.value.trim()
  if(command==='catalogFilter') v.filter=arg
  if(command==='catalogSector') v.sector=arg
  if(command==='catalogReset') v.sector=v.filter='all'
  const items=catalogItems(s,v)
  if(command==='catalogPage') {
    const page=Math.floor(items.indexOf(catalogId)/catalogPageSize),n=Math.ceil(items.length/catalogPageSize)
    catalogId=items[((page+n+Number(arg))%n)*catalogPageSize]
  }
  if(command!=='catalogList') v.list=false
  v.empty=!items.length
  if(!v.empty&&!items.includes(catalogId)) catalogId=items[0]
  if(v.empty||catalogId!==previous) delete v.part
  input.blur()
  updateSearch(input,'')
  content.scrollTop=0
}
document.addEventListener('change',e=>{
  if(e.target.matches('#win-catalog select')) act(e.target.closest('.window'),e.target.dataset.command+':'+e.target.value)
})

function techLink(tech,label) {
  return button(label,'readTech:'+tech)
}
function industryAction(s,command,arg,win) {
  const id=+arg
  switch(command) {
    case 'standing': {
      const [index,mode,...terms]=arg.split('-')
      const name=Object.keys(s.network.clients)[index]
      if(!acceptStanding(s,name,mode,terms.join('-'))) announce(s,'Konditionen geändert · Prüfen','warning','clients')
      break
    }
    case 'boardOpen':openPanel('market',arg===undefined?'overview':marketBoard(id,true));break
    case 'boardPick':case 'boardSort':case 'boardFilter':case 'boardPage':case 'boardList':case 'boardClear':
      changeMarketBoard(win,command,arg)
      break
    case 'reviewOffer':showOffer(id);break
    case 'returnProduct':returnToProduct(win);break
    case 'reviewTerms':
      reviewedOffers.get(s)?.set(id,s.contracts[id])
      if(savedProposal(s,id)) rememberOffer(s,id)
      break
    case 'rememberOffer': if(currentTerms(s,id)) rememberOffer(s,id);break
    case 'forgetOffer': forgetOffer(s,id);break
    case 'proposalParts': openPanel('parts',{proposal:id,part:win?.catalog&&(win.catalog.part||partLists[id][0])});break
    case 'prepare': {
      const lot=arg==='lot'?win.expandedOrder:null
      if(arg==='lot'&&!lot) break
      prepareId=lot?.product??id
      openPanel('prepare',lot)
      break
    }
    case 'planAir':inspectExhaust(s,arg?installedFinish(s,id):s.presses[0]);break
    case 'locateTool': {
      const o=s.objects.find(o=>o.type+'-'+cell(o.x,o.y)===arg)
      if(o) {selected=o;openPanel('object')}
      break
    }
    case 'offerFilter': {
      const book=offerBook(s)
      book.filterOpen=!book.filterOpen
      break
    }
    case 'offerSector':offerBook(s,{filter:arg});break
    case 'offerSort':offerBook(s,{mode:arg});break
    case 'offerPage': {
      const book=offerBook(s)
      const key=Math.abs(id)===2?'buildPage':'page'
      book[key]=Math.max(0,(book[key]||0)+Math.sign(id))
      const content=win.querySelector('.content')
      const group=content.querySelector('[data-fold^="plant-offers"]')
      content.scrollTop=key==='buildPage'&&group?group.getBoundingClientRect().top-content.getBoundingClientRect().top+content.scrollTop:0
      break
    }
    case 'catalog':
      showCatalog(id,win?.querySelector('.catalog-search input')?.value)
      break
    case 'component':selectedPart=arg;openPanel('component');break
    case 'sector': {
      const view={sector:arg,filter:'all'}
      catalogId=catalogItems(s,view)[0]
      openPanel('catalog',view)
      break
    }
    case 'catalogSector':case 'catalogFilter':case 'catalogLine':case 'catalogPart':case 'catalogPage':case 'catalogList':case 'catalogReset':
      changeCatalog(s,win,command,arg)
      break
    case 'ownBatch':companyOrder(s,id);openPanel('order');break
    case 'componentSale':sellComponents(s,id);break
    case 'partSale':sellParts(s,arg);break
    case 'waterFocus':focusHarbor(win);break
    case 'wellUse':if(count(s,'well')) s.water.well=!s.water.well;break
    case 'buildDock':planFixed('harbor');break
    case 'panel':
      if(!['water','rail','catalog'].includes(arg)) return false
      openPanel(arg)
      if(arg==='water') focusHarbor()
      if(arg==='rail') focusRail()
      break
    default:return false
  }
  return true
}

function partInventory(s,type,showEmpty=false) {
  const qty=freeParts(s,type)
  if(!qty&&!showEmpty) return ''
  return button(qty+' × '+departments[type][3]+' verkaufen · '+unitMark(partProceeds(s,type)),'partSale:'+type,!qty)
}
function machineLinks(type) {
  const clients=machineProducts[type].map(id=>button(products[id].name,'catalog:'+id))
  return '<b>Verwendet für</b>'+group(...clients)
}
function componentLink(type,id) {
  return button(recipeInputName(id,type),'component:'+type)
}
function componentPanel(s) {
  const type=selectedPart
  const [,,,,fee,source]=departments[type]
  const users=Object.keys(departments).filter(k=>departments[k][5]===type)
  return partStage(s,type)+
    (source?row('Eingang',componentLink(source)):'')+row('Materialkosten',unitMark(fee)+' / Stück')+
    (users.length?group(...users.map(key=>componentLink(key))):'')+
    patentLink(s,'m'+type)+partInventory(s,type)+machineLinks(type)+group(button('Vorfertigung','panel:parts'),button('Personal','panel:hire'))
}
function productChip(id,label=products[id].name) {
  return '<button data-action="catalog:'+id+'">'+researchSample(productTech(id))+'<span>'+label+'</span></button>'
}
function componentStock(s,i) {
  const qty=freeKits(s,i)
  if(!qty) return ''
  return row(button(products[i].name+' × '+qty,'catalog:'+i),button('Verkaufen · '+unitMark(qty*s.prices[i]),'componentSale:'+i))
}

// A ship can be queued while another contract runs. Starting it needs a working shipyard.
function dockAdvice(s,id) {
  if(!dockMissing(s,id)) return ''
  const remedy=id!==14&&!s.skills.includes(14)?button('Küstenfrachter · Labor','catalog:14'):s.money<dockCost?link('Hausbank','bank'):''
  return '<div class="offer-dock"><b>Baudock fehlt · '+mark(dockCost)+'</b>'+
    group(link('Hafen & Umwelt','water'),remedy)+'</div>'
}
// The same catalogue includes future designs and every sector, even before a first order.
function catalogSelect(command,label,options,choice) {
  return '<select data-command="'+command+'" aria-label="'+label+'">'+Object.entries(options).map(([id,text])=>
    '<option value="'+id+'" '+(id===choice?'selected':'')+'>'+text+'</option>').join('')+'</select>'
}
function catalogShelf(s,v,items) {
  const pills=Object.entries(catalogFilters).map(([key,label])=>boardSwitch('catalogFilter:'+key,label,v.filter===key))
  const sector=catalogSelect('catalogSector','Alle Branchen',{all:'Alle Branchen',...sectors},v.sector)
  const head='<div class="catalog-head">'+searchField('catalog-search','Suche','Produkt, Rohstoff, Maschine')+sector+'</div>'+
    '<div class="catalog-filters">'+pills.join('')+'</div>'
  const results='<div class="catalog-results" aria-live="polite">'+(v.list?catalogMatches(s,items,v):'')+'</div>'
  if(!items.length) return head+results+paragraph('Keine Treffer')+button('Filter zurücksetzen','catalogReset')
  const start=Math.floor(items.indexOf(catalogId)/catalogPageSize)*catalogPageSize
  const slice=items.slice(start,start+catalogPageSize)
  const icons=slice.map(id=>'<button data-action="catalog:'+id+'" aria-pressed="'+(id===catalogId)+'" aria-label="'+products[id].name+'">'+
    sampleImage(id,false)+'</button>')
  const label=items.length+' <span>'+(items.length===1?'Produkt':'Produkte')+'</span>'
  const range=items.length>slice.length?(start+1)+'–'+(start+slice.length)+' / '+items.length:year(s)
  const page=(d,sign,title)=>items.length<=slice.length?'':'<button data-action="catalogPage:'+d+'" aria-label="'+title+'">'+sign+'</button>'
  const status=catalogStatus(s,catalogId)
  const tag=status==='ready'?'✓ <span>Serienreif</span>':status==='later'?'Ab '+researchYear(s,productTech(catalogId)):'Forschung fehlt'
  return head+'<div class="catalog-count"><button data-action="catalogList" aria-expanded="'+!!v.list+'">'+label+(v.list?' ▴':' ▾')+'</button>'+
    '<span>'+range+'</span></div>'+results+
    '<div class="models">'+page(-1,'‹','Vorige Produkte')+icons.join('')+page(1,'›','Weitere Produkte')+'</div>'+
    '<div class="catalog-product"><b>'+products[catalogId].name+'</b><small class="'+status+'">'+tag+'</small></div>'
}
function catalogMatches(s,ids,v) {
  const groups={}
  for(const id of ids) {
    const p=products[id],label=sectors[p.sector||'classic']
    const detail=v.extra&&supportsParallelLine(s,id)?buildables[parallelTool(s,id)][0]:
      usesFoundingLine(s,id)?foundingMachineLabel(s):buildables[finishType(id)][0]
    const row=sampleImage(id,false)+'<span>'+p.name+'<small>'+detail+'</small></span><i>'+(s.skills.includes(id)?'✓':'›')+'</i>'
    ;(groups[label]??=[]).push(button(row,'catalog:'+id))
  }
  return Object.entries(groups).map(([name,list])=>'<div class="catalog-matches"><b>'+name+'</b>'+list.join('')+'</div>').join('')
}

// A fitted pair belongs to the main line. An additional line needs its own free machine and table.
function catalogTile(command,art,name,status,output='',owned=false) {
  return button('<span class="catalog-art">'+art+'</span><strong>'+name+'</strong>'+
    (output?'<span>'+output+'</span>':'')+'<small'+(owned?' class="installed"':'')+'>'+status+'</small>',command)
}
function catalogMachine(s,type,asset,tech,output='') {
  const [name,price]=buildables[type]
  const locked=tech!=null&&!hasTech(s,tech)
  const command=asset?'locateTool:'+type+'-'+cell(asset.x,asset.y):locked?'upgradePath:'+tech:'construct:'+type
  const status=asset?(asset.buildUntil>s.time?'Im Bau':'✓ <span>Vorhanden</span>'):locked?'Labor':mark(price)
  const image='<span data-plan="'+type+'"><canvas aria-hidden="true"></canvas></span>'
  return catalogTile(command,image,name,status,output,asset)
}
function catalogFlow(steps,paired=false) {
  return '<div class="catalog-flow">'+steps.map((step,i)=>(i?'<i aria-hidden="true">'+(paired&&i===1?'+':'›')+'</i>':'')+step).join('')+'</div>'
}
function supportsParallelLine(s,id) {
  return lineSupports({type:parallelTool(s,id)},id)
}
function catalogLine(s,id,v) {
  const recipe=productionRecipe(id),available=supportsParallelLine(s,id)
  const extra=available&&v.extra
  const mode=available?'<div class="catalog-filters">'+boardSwitch('catalogLine:main','Hauptlinie',!extra)+
    boardSwitch('catalogLine:extra','Zweite Linie',extra)+'</div>':'<b>Hauptlinie</b>'
  const raw=products[id].material
  const purchase='supplyFor:'+id
  const stock=catalogTile(purchase,sampleImage(id,true),raw,'Einkauf')
  const type=extra?parallelTool(s,id):finishType(id)
  const tech=listedForConstruction(s,type)?null:productTech(id)
  let flow,cost
  if(extra) {
    const q=parallelEquipment(s,id)
    cost=q.cost
    flow=catalogFlow([stock,catalogMachine(s,q.type,q.machine,tech),catalogMachine(s,'bench',q.bench)])
  } else {
    cost=finishBudget(s,id,true)
    const table=catalogTile('panel:table0','<span data-plan="bench"><canvas aria-hidden="true"></canvas></span>','Packtisch','✓ <span>Vorhanden</span>','',true)
    if(usesFoundingLine(s,id)) {
      const pair=s.presses.map((o,i)=>catalogTile('panel:press'+i,'<canvas data-press="'+i+'" aria-hidden="true"></canvas>',
        o.name,o.removed?mark(o.cost):'✓ <span>Vorhanden</span>','',!o.removed))
      flow='<div class="catalog-raw"><span>Rohstoff</span>'+button(raw,purchase)+'</div>'+catalogFlow([...pair,table],recipe.paired)
    } else flow=catalogFlow([stock,catalogMachine(s,finishType(id),installedFinish(s,id),tech),table])
  }
  const site=siteInvestment(s,recipe.site)
  const shipping=available?'':row(dispatchLabels[recipe.delivery],site?mark(site):'')
  return '<section class="catalog-sheet"><div class="catalog-cap">'+mode+'<b title="Pflichtanschaffungen">'+mark(cost)+'</b></div>'+flow+shipping+'</section>'
}
function catalogInput(s,id,v) {
  const parts=partLists[id]
  if(!parts.length) return '<div class="catalog-empty">Kein zusätzliches Vorprodukt nötig.</div>'
  const type=parts.includes(v.part)?v.part:parts[0]
  const {name,product,replacesRaw}=recipeInput(id,type)
  const {buying,investment}=payback(s,id,type)
  const tools=machineChain(type).map(key=>catalogMachine(s,key,s.objects.find(o=>o.type===key),buildTech(key),recipeInputName(id,key)))
  const title=parts.length===1?'<b>'+name+'</b>':catalogSelect('catalogPart','Vorprodukt',
    Object.fromEntries(parts.map(k=>[k,recipeInputName(id,k)])),type)
  const source=replacesRaw?button(products[id].material,'supplyFor:'+id):button('Zukauf','proposalParts:'+id)
  const kit=product==null?'':row('Eigenbedarf',button(products[product].name,'catalog:'+product))
  return '<section class="catalog-sheet chain"><div class="catalog-cap">'+title+'<small><span>Vorprodukt</span>'+
    (parts.length===1?'':' '+(parts.indexOf(type)+1)+' / '+parts.length)+'</small></div>'+
    row(source,unitMark(buying)+' / Stück')+
    (!replacesRaw&&!s.network.buyParts?'<div class="catalog-parts-off">Teilezukauf aus</div>':'')+
    row('Oder selbst herstellen',investment?mark(investment):'✓ <span>Vorhanden</span>')+
    catalogFlow(tools)+kit+'</section>'
}

// Keep routes to stock, downstream products and cost breakdowns below the two decision graphics.
function catalogUses(s,id) {
  const stock=componentStock(s,id)
  const internal=s.skills.includes(id)&&downstream[id].length?button('12 × Eigenbedarf','ownBatch:'+id,!batchFits(s,id)):''
  const peer=s.network.plants.find(p=>siteFor(p).product===id)
  const next=downstream[id].map(k=>productChip(k))
  if(!stock&&!next.length&&!peer) return ''
  return panelFold('catalog-uses',next.length?'Weiterverarbeitung':'Lager',stock+
    group(internal,link('Lager','storage'),peer?button(siteFor(peer).name+' · Werk ansehen','visit:'+peer.id):'')+
    (next.length?'<div class="catalog-downstream">'+next.join('')+'</div>':''))
}
function catalogTools(s,id) {
  const parts=partLists[id]
  const rows=parts.map(type=>{
    const {investment,unit,buying,quantity}=payback(s,id,type)
    const threshold=!investment?'Vorhanden':Number.isFinite(quantity)?quantity+' Stück':'Zukauf günstiger'
    return row(componentLink(type,id)+' · '+partAvailability(s,id,type,0),button('Vergleichen','invest:'+id+'-'+type))+
      row('Zukauf / Eigenfertigung',unitMark(buying)+' / '+unitMark(unit))+row('Rentabel ab',threshold)
  })
  const total=parts.length>1?row('Spezialmaschinen',mark(toolInvestment(s,id))):''
  return panelFold('catalog-tools','Zukauf & Eigenfertigung',rows.join('')+total+
    group(button('Was kann mein Werk noch herstellen?','invest:list'),button('Vorfertigung','proposalParts:'+id),link('Lager','storage')))
}
function catalogPanel(s,v=catalogView(s,catalogId)) {
  let items=catalogItems(s,v)

  // An empty filter can gain a first match. A selected product that finishes research stays in view.
  if(v.empty) {
    if(!items.length) return catalogShelf(s,v,items)
    v.empty=false
    catalogId=items[0]
  } else if(!items.includes(catalogId)) {
    Object.assign(v,catalogView(s,catalogId,v))
    items=catalogItems(s,v)
  }
  const id=catalogId,known=s.skills.includes(id),tech=productTech(id)
  const actions=known?button('Kundenanfragen','reviewOffer:'+id):button('Forschungsweg','upgradePath:'+tech)
  const study=known?'':'<b>'+mark(researchQuote(s,tech).cost)+' · <span>'+labDuration(s,tech)+' Mon.</span></b>'
  const info=panelFold('catalog-study',study+'<span>Forschung & Marke</span>',researchSummaryCard(s,id)+
    patentLink(s,'p'+id)+modelCatalogue(s,id)+houseLabel(s,id)+
    (!known&&productionRecipe(id).site==='dock'?dockAdvice(s,id)||group(link('Baudock','water')):''))
  return catalogShelf(s,v,items)+catalogLine(s,id,v)+catalogInput(s,id,v)+catalogUses(s,id)+
    '<div class="catalog-actions">'+actions+button('Marktübersicht','boardOpen:'+id)+'</div>'+
    productMargin(s,id)+catalogTools(s,id)+info+
    panelFold('catalog-ready','Produktionsbereitschaft',row('Hauptlinie',button('Produktion vorbereiten','prepare:'+id))+preparation(s,id))
}

function labLinks(s) {
  const latest=s.news.find(n=>n.completed!=null&&techProduct(n.completed)!=null)
  return (latest?launchCard(s,techProduct(latest.completed)):'')+researchOptions(s)+
    '<div class="labLinks">'+link('Produktkatalog · '+products.length,'catalog')+'</div>'
}

function focusHarbor(win) {
  focusLocation(win,...iso(-7,26,1),1.02)
}

// Share the measured values with the inspector without embedding purchasing controls.
function waterGauge(s,controls='') {
  const w=s.water,y=year(s),limit=waterLimits(y)
  return '<div class="waterGauge">'+row('Grundwasser',Math.round(w.level)+' %')+meter(w.level)+
    '<div class="polluted">'+row('Gewässerbelastung',Math.round(w.pollution)+' %')+meter(w.pollution)+'</div>'+
    row('Wasserbehörde',y<1970?'Ab 1970':waterProblem(s)||'In Ordnung')+
    (y>=1970?row('Grenzwerte','≤ '+limit.dirt+' · ≥ '+limit.level+' %'):'')+controls+'</div>'
}
function waterPanel(s) {
  const w=s.water,m=w.current,y=year(s),limit=waterLimits(y)
  const buttons=Object.keys(ecoAssets).map(type=>{
    const [label,cost]=ecoAssets[type]
    return button(label+' · '+mark(cost),'construct:'+type,cost>s.money)
  })
  const law=y<1970?1970:y<1980?1980:2000
  const n=x=>(Math.round(x*10)/10).toLocaleString('de-DE')
  return waterGauge(s,group(button('Kai zeigen','waterFocus'),button('Stammwerk','locate:0'),link('Prüfbericht','audit')))+
    row('<b>'+dateAt(s.month)+'</b>',n(m.volume)+' m³')+
    row('Leitungswasser',n(m.city)+' m³')+row('Grundwasser',n(m.pumped)+' m³')+
    (count(s,'well')?button(w.well?'Brunnen abstellen':'Brunnen einschalten','wellUse'):'')+
    row('Abwasser gereinigt',n(m.treated)+' / '+n(m.volume)+' m³')+
    row('Schmutzfracht',n(m.dirt)+' · '+(y<1970?'—':limit.dirt))+
    row('Rauch gefiltert',m.filtered+' / '+m.smoke)+
    row('Laufende Kosten',unitMark(waterCost(m,y)))+row('Vormonat',unitMark(w.bill))+
    group(...buttons)+'<small>'+law+' · '+waterNews[law]+'</small>'+
    '<hr>'+row('Baudock',w.buildUntil>s.time?workDetails(s,w):hasDock(s)?'Vorhanden':mark(dockCost))+
    group(hasDock(s)?'':s.skills.includes(14)?button('Baudock bauen','buildDock',s.money<dockCost):button('Küstenfrachter · Labor','catalog:14'),
      button(siteAt(s,9).name,'visit:9'),button('Schifffahrt','sector:sea'))
}
