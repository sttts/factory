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
  return tech>railTech?button(label,'catalog:'+techProduct(tech)):button(label,'readTech:'+tech)
}
function industryAction(s,command,arg,win) {
  const id=+arg
  switch(command) {
    case 'reviewOffer':showOffer(id);break
    case 'offerFilter': {
      const book=offerBook(s)
      book.filterOpen=!book.filterOpen
      break
    }
    case 'offerSector':offerBook(s,{filter:arg});break
    case 'offerSort':offerBook(s,{mode:arg});break
    case 'offerPage': {
      const book=offerBook(s)
      book.page=Math.max(0,Math.min(Math.ceil(book.list.length/offersPerPage)-1,book.page+id))
      win.querySelector('.content').scrollTop=0
      break
    }
    case 'catalog':
      if(['plant','lab','component'].includes(win.dataset.kind)) win.remove()
      showCatalog(id)
      break
    case 'component':selectedPart=arg;openPanel('component');break
    case 'sector':showCatalog(products.findIndex(p=>(p.sector||'classic')===arg));break
    case 'ownBatch':companyOrder(s,id);openPanel('order');break
    case 'componentSale':sellComponents(s,id);break
    case 'partSale':sellParts(s,arg);break
    case 'waterFocus':focusHarbor();break
    case 'wellUse':if(count(s,'well')) s.water.well=!s.water.well;break
    case 'buildDock':if(buildDock(s)) focusHarbor();break
    case 'panel':
      if(!['water','rail','catalog'].includes(arg)) return false
      if(['plant','lab','catalog','region','fleet','market'].includes(win.dataset.kind)) win.remove()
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
function componentLink(type) {
  return button(departments[type][3],'component:'+type)
}
function componentPanel(s) {
  const type=selectedPart
  const [name,cost,tech,item,fee,source]=departments[type]
  const users=Object.keys(departments).filter(k=>departments[k][5]===type)
  const link=hasTech(s,tech)?button(name+' · '+mark(cost),'construct:'+type,s.money<cost):techLink(tech,name+' · Labor')
  return row('<strong>'+item+'</strong>',s.network.parts[type]||0)+
    (source?row('Eingang',componentLink(source)):'')+row('Materialkosten',unitMark(fee)+' / Stück')+
    row('Maschinen',link)+(users.length?group(...users.map(componentLink)):'')+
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
  const market=s.skills.includes(id)?button('Freier Markt','reviewOffer:'+id):link('Freier Markt','product')
  const plain=partLists[id].filter(type=>componentFor(id,type)===null)
  const parts=plain.map(componentLink).join('')
  const raw=ingredients[id].some(k=>products[k].name===p.material)?'':'<span class="partNode">'+p.material+'</span>'
  return '<div class="chain">'+
    '<div><strong>Vorprodukte</strong>'+raw+relatedProducts(ingredients[id])+parts+'</div>'+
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
  const tech=productTech(id),ready=s.skills.includes(id)
  const {cost,months,early,saving}=researchQuote(s,tech)
  const issue=techIssue(s,tech),job=s.contracts[id]
  const parents=requirements(tech).map(t=>techLink(t,(hasTech(s,t)?'✓ ':'')+techniques[t][0]))
  const internal=ready&&downstream[id].length
  const blocked=dockMissing(s,id)&&!s.job&&!s.orderQueue.length
  const taken=quoteTaken(s,job)
  const actions=ready&&!blocked?group(button((taken?'Angenommen':'Annehmen')+' · '+orderLabel(job),'accept:'+id,taken),
    button('Tagespreis · 24 × '+unitMark(s.prices[id]),'spot:'+id),
    internal?button('12 × Eigenbedarf','ownBatch:'+id,!batchFits(s,id)):'',
    link('Auftrag','order')):''
  const order=ready?actions+reservation(s)+componentStock(s,id):
    group(button(s.research?.id===tech?'Noch '+Math.ceil(s.research.remaining)+' Mon.':'Erforschen · '+mark(cost)+' · '+months+' Mon.','research:'+tech,!!issue),
      link('Forschung','lab'))+(issue?'<small>'+issue+'</small>':'')+(saving?row('Maschinenbonus',mark(saving)):'')+
      (early?row('Vorlaufforschung','+'+(early*20)+' %'):'')+(s.research?.id===tech?meter(Math.floor(researchProgress(s)*100)):'')
  const site=sites.findIndex(site=>site.product===id)
  return '<div class="catalogSheet"><strong>Entwicklung & Absatz</strong>'+
    (parents.length?group(...parents):'')+order+patentLink(s,'p'+id)+
    (site>0&&plantAt(s,site)?button(sites[site].name+' · Werk ansehen','visit:'+site):'')+
    (products[id].sector==='sea'?dockAdvice(s,id)||group(link('Baudock','water')):'')+'</div>'
}
function marginPanel(s,id) {
  const job=s.contracts[id],quote=orderCost(s,job)
  const profit=quote.net/job.qty
  return '<div class="catalogSheet"><strong>Auftragskalkulation</strong>'+
    industryIndex(sectorOutlook(s,id))+row('Nachfrage',job.qty+' Stück')+
    row('Technische Schwierigkeit','◆'.repeat(difficulty(id))+'◇'.repeat(5-difficulty(id)))+
    row('Verkaufspreis',unitMark(job.price))+row('Ausgaben je Stück',unitMark(job.price-profit))+
    '<div class="margin '+(profit<0?'negative':'')+'">'+row('Marge',unitMark(profit)+' · '+Math.round(100*profit/job.price)+' %')+'</div></div>'
}

function toolPanel(s,id) {
  const parts=partLists[id]
  const list=parts.map(type=>{
    const source=componentFor(id,type)
    const {investment,unit,missing,buying,quantity}=payback(s,id,type)
    const links=machineChain(type).map(key=>{
      const [name,cost,tech]=departments[key]
      return hasTech(s,tech)?button((count(s,key)?'✓ ':'')+name+' · '+mark(cost),'construct:'+key,cost>s.money):techLink(tech,name+' · Labor')
    })
    const threshold=!Number.isFinite(quantity)?'Zukauf günstiger':missing.length?quantity+' Stück':'Vorhanden'
    return '<div class="toolLine"><div><div class="stockLink">'+componentLink(type)+' · '+(s.network.parts[type]||0)+
      (source!==null?' + '+stores(s,source):'')+'</div>'+group(...links)+'</div><div>'+unitMark(buying)+'<br>'+unitMark(unit)+'</div>'+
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
  return '<div class="sectors">'+family.join('')+'</div><div class="models">'+items.map(i=>
    '<button data-action="catalog:'+i+'" class="'+(id===i?'current':'')+'">'+researchSample(productTech(i))+
    '<span>'+products[i].name+'</span><small>'+(s.skills.includes(i)?'✓ ':'')+research[i][1]+'</small></button>').join('')+'</div>'+
    marketPanelLink(s,id)+graphPanel(s,id)+'<div class="sheets">'+marginPanel(s,id)+assemblyPanel(s,id)+'</div>'+toolPanel(s,id)
}

function labLinks(s) {
  const tech=railTech,ready=hasTech(s,tech)
  return researchOptions(s)+'<div class="labLinks">'+link('Produktkatalog · '+products.length,'catalog')+
    '<span>Hebetechnik</span> → '+(ready?link('Gleisanschluss','rail'):
      '<button data-action="research:'+tech+'" aria-description="'+(techIssue(s,tech)||'Gleisanschluss')+'" '+(techIssue(s,tech)?'disabled':'')+'>'+
      (s.research?.id===tech?'Noch '+Math.ceil(s.research.remaining)+' Mon.':'Gleisanschluss · '+researchYear(s,tech)+' · '+mark(researchQuote(s,tech).cost))+'</button>')+'</div>'
}

function focusHarbor() {
  following=null
  const [u,v]=iso(-7,26,1)
  focusMap(u,v,1.02)
}
function waterPanel(s) {
  const w=s.water,m=w.current,y=year(s),limit=waterLimits(y)
  const buttons=Object.keys(ecoAssets).map(type=>{
    const [label,cost]=ecoAssets[type]
    return button(label+' · '+mark(cost),'construct:'+type,cost>s.money)
  })
  const law=y<1970?1970:y<1980?1980:2000
  const issue=waterProblem(s)
  const n=x=>(Math.round(x*10)/10).toLocaleString('de-DE')
  return '<div class="waterGauge">'+row('Grundwasser',Math.round(w.level)+' %')+meter(w.level)+
    '<div class="polluted">'+row('Gewässerbelastung',Math.round(w.pollution)+' %')+meter(w.pollution)+'</div>'+
    row('Wasserbehörde',y<1970?'Ab 1970':issue||'In Ordnung')+
    (y>=1970?row('Grenzwerte','≤ '+limit.dirt+' · ≥ '+limit.level+' %'):'')+
    group(button('Kai zeigen','waterFocus'),button('Stammwerk','locate:0'),link('Prüfbericht','audit'))+'</div>'+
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
      button('Anker & Kiel','visit:9'),button('Schifffahrt','sector:sea'))
}
