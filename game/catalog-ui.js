'use strict'

// The selected product is a lens on the production graph. Research and physical inputs are distinct.
let catalogId=12,selectedPart='stamp'
const sectors={classic:'Grundsortiment',wood:'Holz & Papier',textile:'Textilien',steel:'Metallbau',road:'Fahrzeuge',
  sea:'Schifffahrt',air:'Luftfahrt',electric:'Elektrotechnik',future:'Zukunftstechnik'}
function showCatalog(id) {
  catalogId=id
  openPanel('catalog')
}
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
    case 'proposalParts': openPanel('parts',{proposal:id});break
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
      showCatalog(id)
      updateSearch(document.querySelector('#win-catalog input[type=search]'),'')
      break
    case 'component':selectedPart=arg;openPanel('component');break
    case 'sector':showCatalog(products.findIndex(p=>(p.sector||'classic')===arg));break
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
function relatedProducts(ids) {
  return ids.length?ids.map(i=>productChip(i)).join(''):''
}
function graphPanel(s,id) {
  const p=products[id],tech=productTech(id)
  const market=s.skills.includes(id)?button('Kundenanfragen · '+s.contracts[id].name,'reviewOffer:'+id):button('Forschungsweg','upgradePath:'+tech)
  const inputs=productionRecipe(id).inputs.map(({type,product,replacesRaw})=>{
    if(type==='blank') return button(p.material,'supplyFor:'+id)
    if(!replacesRaw) return product===null?componentLink(type,id):productChip(product)
    const source=productChip(product,products[product].name+' · Eigenbedarf')

    // These are three routes to one set. Each additional row is a separate requirement.
    return '<small>Ein Satz je Stück</small>'+[button(p.material+' · Einkauf','supplyFor:'+id),source,componentLink(type,id)]
      .join('<small>wahlweise</small>')
  }).join('')
  return '<div class="chain">'+
    '<div><strong>Vorprodukte</strong>'+inputs+'</div>'+
    '<div class="hub">'+researchSample(tech)+'<b>'+p.name+'</b><small>'+research[id][1]+' · '+(s.skills.includes(id)?'Serienreif':'Forschung')+'</small></div>'+
    '<div><strong>Weiterverarbeitung</strong><div class="chainList">'+relatedProducts(downstream[id])+'</div>'+market+'</div></div>'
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
function assemblyPanel(s,id) {
  const ready=s.skills.includes(id)
  const internal=ready&&downstream[id].length?button('12 × Eigenbedarf','ownBatch:'+id,!batchFits(s,id)):''
  const peer=s.network.plants.find(p=>siteFor(p).product===id)
  return '<div class="catalogSheet"><strong>Entwicklung & Absatz</strong>'+
    researchSummaryCard(s,id)+componentStock(s,id)+patentLink(s,'p'+id)+
    group(internal,peer?button(siteFor(peer).name+' · Werk ansehen','visit:'+peer.id):'')+
    (products[id].sector==='sea'&&!ready?dockAdvice(s,id)||group(link('Baudock','water')):'')+'</div>'
}

function toolPanel(s,id) {
  const parts=partLists[id]
  const list=parts.map(type=>{
    const {investment,unit,missing,buying,quantity}=payback(s,id,type)
    const links=machineChain(type).map(key=>{
      const [name,cost,tech]=departments[key]
      if(count(s,key)) return button(name+' · '+tr('Vorhanden'),'showMachine:'+key)
      return hasTech(s,tech)?button(name+' · '+mark(cost),'construct:'+key,cost>s.money):techLink(tech,name+' · Labor')
    })
    const threshold=!Number.isFinite(quantity)?'Zukauf günstiger':missing.length?quantity+' Stück':'Vorhanden'
    return '<div class="toolLine"><div><div class="stockLink">'+componentLink(type,id)+' · '+partAvailability(s,id,type,0)+'</div>'+group(...links)+'</div><div>'+unitMark(buying)+'<br>'+unitMark(unit)+'</div>'+
      '<div>'+mark(investment)+'<br>'+button(threshold,'invest:'+id+'-'+type)+'</div></div>'
  })
  return '<div class="toolLine toolHeader"><b>Spezialmaschinen</b><div>Zukauf<br>Eigenfertigung</div><div>Investition<br>Rentabel ab</div></div>'+
    (list.join('')||paragraph('Für Blechdosen reicht Weißblech. Die erste Schweißerei liefert später Rahmen für Werkzeugkästen.'))+
    '<small>Schätzung pro Satz bei 22 Stück je Kraft und Monat. Bereits vorhandene Maschinen zählen mit.</small>'+
    button('Was kann mein Werk noch herstellen?','invest:list')+
    group(button((s.network.buyParts?'✓ ':'')+'Fehlende Teile zukaufen','buyParts'),link('Vorfertigung','parts'),link('Lager','storage'))
}

function catalogPanel(s) {
  const id=catalogId,sector=products[id].sector||'classic'
  const family=Object.entries(sectors).map(([k,label])=>button(label,'sector:'+k,k===sector))
  const items=products.map((p,i)=>i).filter(i=>(products[i].sector||'classic')===sector).sort((a,b)=>research[a][1]-research[b][1])
  const browse='<div class="sectors">'+family.join('')+'</div><div class="models">'+items.map(i=>
    '<button data-action="catalog:'+i+'" class="'+(id===i?'current':'')+'">'+researchSample(productTech(i))+
    '<span>'+products[i].name+'</span><small>'+(s.skills.includes(i)?'✓ ':'')+research[i][1]+'</small></button>').join('')+'</div>'
  return '<div class="catalog-head">'+productSearch()+button('Marktübersicht','boardOpen:'+id)+'</div>'+graphPanel(s,id)+modelCatalogue(s,id)+houseLabel(s,id)+'<div class="sheets">'+productMargin(s,id)+assemblyPanel(s,id)+'</div>'+browse+
    productOffers(s,id)+preparation(s,id)+toolPanel(s,id)+marketPanelLink(s,id)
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
