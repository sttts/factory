'use strict'

const titles = {
  reception:'Vorzimmer',canteen:'Werkskantine',boycott:'Schutzgeld',
  constraints:'Engpassanalyse',cartReport:'Transportanalyse',flowTime:'Durchlaufzeitanalyse',labMachines:'Maschinen aufrüsten',career:'Karriere',
  kiosk:'Kiosk an der Hauptstraße',winter:'Jahresendlotterie',
  shortcuts:'Schnellzugriff',shipping:'Versand',exhaust:'Abluft',guide:'Aktuelles Ziel',mayor:'Rathaus',production:'Produktionssteuerung',
  exchange:'Börse',visit:'Geschäftsbesuch',patents:'Patentbüro',estate:'Anwesen',stats:'Betriebsstatistik',volumes:'Marktanteile',
  trade0:'Maschine verkaufen',trade1:'Maschine verkaufen',cash:'Zahlungskalender',estimate:'Kalkulation',order:'Auftragsbuch',account:'Firmenkasse',welcome:'Zurück im Werk',crew:'Belegschaft',
  get press0(){return state.presses[0].name},get press1(){return state.presses[1].name},
  table0:'Packtisch',table1:'Packtisch',worker:'Personalakte',cart:'Transportwagen',paper:'Morgenausgabe',help:'Factory · Bedienung',
  clients:'Kundenkartei',market:'Markt',prepare:'Angebot & Vorbereitung',bank:'Hausbank Blechstadt',lab:'Forschung',labTree:'Forschungsbaum',labSheet:'Forschungsprojekt',tax:'Steuererklärung',audit:'Betriebsprüfung',
  street:'Straßenumfrage',briefing:'Besuch in der Direktion',hire:'Bewerbungen',object:'Eigenschaften',lost:'Insolvenz',office:'Direktion',archive:'Chronik',
  safety:'Arbeitsschutz',overlays:'Betriebsansichten',product:'Kundenanfragen',district:'Grundstücke',storage:'Lager',shift:'Schicht & Pausen',pay:'Löhne & Gehälter',union:'Gewerkschaft'
}

// Keep player-supplied names out of the translation dictionary and markup.
function properName(name) {
  const text=name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  return '<bdi translate="no">'+text+'</bdi>'
}
function companyLabel(identity) {
  return identity?properName(identity.companyName):'FACTORY AG'
}
function identityPanel(s) {
  if(!s.identity) return ''
  return '<div class="identity"><div><strong>'+companyLabel(s.identity)+'</strong><br>'+properName(s.identity.directorName)+'</div></div>'
}

function button(label,command,disabled=false,map) {
  const target=map===undefined?'':'data-map="'+map+'" '
  return '<button data-action="'+command+'" '+target+(disabled?'disabled':'')+'>'+label+'</button>'
}
function row(left,right) { return '<div class="row"><span>'+left+'</span><b>'+right+'</b></div>' }
function group(...items) { return '<div class="group">'+items.join('')+'</div>' }
function panelFold(key,title,content,open=false) {
  return '<details class="desk-fold" data-fold="'+key+'"'+(open?' open':'')+'><summary>'+title+'</summary>'+content+'</details>'
}
function meter(value) { return '<div class="meter"><i style="width:'+Math.max(0,Math.min(100,value))+'%"></i></div>' }
function paragraph(text) { return '<p>'+text+'</p>' }
function link(label,panel) { return button(label,'panel:'+panel) }
function choices(list,current,key,suffix='') {
  return group(...list.map(v=>button((current===v?'✓ ':'')+v+suffix,key+':'+v,current===v)))
}

let selected=null, issue=0, personIndex=0, staffPage=0

function advertStatus(s,job) {
  return row('Stelle ausgeschrieben · '+job,dateAt(advertMonth(s,job)))
}

// Offer a specific letter first, otherwise show the advert and its next delivery date.
function staffingAction(s,job,label='Personal fehlt') {
  if(s.workers.length>=staffLimit(s)) return row('Plätze im Werk',s.workers.length+' / '+staffLimit(s))+
    group(link('Zur Belegschaft','crew'),link('Grundstücke','district'))
  const applicant=s.applicants.find(w=>w.job===job)
  if(!applicant&&s.jobAds?.includes(job)) return advertStatus(s,job)
  const action=applicant?button('Bewerbung ansehen · '+applicant.name,'showApplicant:'+applicant.serial):
    button('Stelle ausschreiben · '+job,'advertiseJob:'+job)
  return label?row(label,action):action
}

function stationStaff(s,index,label='Bedienung') {
  const worker=employee(s,index)
  return worker?row(label,worker.name):staffingAction(s,duties[index],label+' · Unbesetzt')
}

// The input shelf and the cart are two places for the same parts, never two sales.
function deliveryRows(s,to,output) {
  let text=''
  for(const b of s.partLoads||[]) {
    if(b.to!==to&&b.type!==output) continue
    const name=partLabel(b)
    if(b.carrying) {
      const index=s.workers.findIndex(w=>w.serial===b.worker)
      const person=index<0?'':button(s.workers[index].name,'worker:'+index)
      text+=row(partCargoLabel(b),person||loadDestination(s,b.to))
    }
    if(readyQty(b)) text+=row(name+' · '+loadDestination(s,b.to),'Bereit · '+readyQty(b))
  }
  return text
}

// The banker and inspector have their own portraits. Eyebrows and posture reflect the decision.
function official(role,pleased) {
  const bank=role==='bank'
  const hat=bank?'<path fill="#243849" d="M22 22L17 4Q38 -2 58 5L54 22M10 22Q39 16 66 22Q39 29 10 22Z"/><path fill="#ba5143" d="M21 15Q36 11 55 15L54 20Q37 17 22 20Z"/>':
    '<path fill="#55716a" d="M14 21Q10 10 19 8L57 4Q68 10 59 20L57 25L16 25Z"/><path fill="#344346" d="M17 20Q46 16 67 21Q65 26 58 26L17 24Z"/><circle fill="#ffc94c" cx="39" cy="13" r="4"/>'
  return '<svg class="official" viewBox="0 0 76 82" aria-hidden="true" stroke="#1b3042" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+
    '<path fill="'+(bank?'#283f57':'#677f69')+'" d="M2 85Q4 62 25 61H51Q72 64 74 85Z"/><path fill="#fff5da" d="M23 60L37 82L55 60"/><path fill="#c75536" d="M30 67L36 74L33 84H43L40 74L46 67Z"/>'+
    '<path class="cheeks" fill="#ffc493" d="M17 26Q8 23 10 37L15 41Q10 58 30 65Q51 72 61 54L59 42Q68 39 64 30L59 31L57 17L21 16Z"/>'+
    '<path class="brows" d="M19 30L31 '+(pleased?27:33)+'M45 '+(pleased?27:33)+'L56 30" stroke-width="3"/>'+
    '<path fill="#fff7de" d="M18 34H33V39Q26 47 19 39ZM43 34H58L57 39Q50 47 43 39Z"/><path d="M33 36H43"/>'+
    '<path d="M27 35V38M49 35V38" stroke-width="3"/><path d="M37 37Q48 46 36 45" fill="#ed9676"/>'+
    (bank?'<path fill="#785337" d="M37 46Q30 42 21 51Q31 54 37 49Q47 55 55 51Q46 43 37 46Z"/>':'')+
    '<path fill="none" stroke-width="2.4" d="M30 55Q38 '+(pleased?62:49)+' 46 55"/>'+hat+'</svg>'
}
function speech(art,name,text) {
  return '<div class="speech">'+art+'<div><b>'+name+'</b><p>„'+(text||callFallback)+'“</p></div></div>'
}
// Use the same signed values in the header, its tooltip and the cash account.
function flowAmount(value,exact=false) {
  const showCents=exact||Math.abs(value)<1000&&!Number.isInteger(value)
  const format=showCents?unitMark:mark
  return (value>0?'+':value<0?'−':'')+format(Math.abs(value))
}
function flowSign(value) {
  return value>0?'plus':value<0?'minus':'zero'
}
function flowPeriod(partial) {
  return partial?'Seit Beginn der Aufzeichnung':'Letzte 30 Tage'
}
function flowX(day,points) {
  const first=points[0].day,span=points.at(-1).day-first
  return span?6+Math.round(2280*(day-first)/span)/10:120
}

// Keep both ends of a flat stretch. No need to draw hundreds of identical daily balances.
function flowChart(points,compact=false) {
  const values=points.map(p=>p.cash),lo=Math.min(0,...values),hi=Math.max(0,...values)
  const y=n=>hi===lo?36:Math.round(7+58*(hi-n)/(hi-lo))
  const zero=y(0),gradient=compact?'flowColors':'reportColors'
  const color='url(#'+gradient+')'
  const path='M'+points.filter(({cash},i)=>cash!==values[i-1]||cash!==values[i+1])
    .map(p=>flowX(p.day,points)+' '+y(p.cash)).join('L')
  const last=flowX(points.at(-1).day,points)
  return '<svg class="flow-chart" viewBox="0 0 240 72" preserveAspectRatio="none" aria-hidden="true">'+
    '<defs><linearGradient id="'+gradient+'" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="72">'+
    '<stop offset="'+zero/72+'" stop-color="#087548"/><stop offset="'+zero/72+'" stop-color="#be3826"/></linearGradient></defs>'+
    '<path d="M63 0V72M120 0V72M177 0V72" stroke="#cfbf9e" stroke-dasharray="3 4"/>'+
    '<path d="M0 '+zero+'H240" stroke="#877a66"/>'+
    '<path d="'+path+'V'+zero+'H'+flowX(points[0].day,points)+'Z" fill="'+color+'" opacity=".36"/>'+
    '<path '+(compact?'id="flowLine" ':'')+'d="'+path+'" stroke="'+color+'" fill="none" stroke-width="2" stroke-linejoin="round"/>'+
    '<circle cx="'+last+'" cy="'+y(values.at(-1))+'" r="4" fill="'+(values.at(-1)?color:'#635946')+'"/>'+
    '<path class="flow-marker" stroke="#182d42" stroke-dasharray="3 2"/></svg>'
}
function flowPanel(s) {
  const trend=cashTrend(s,true),total=cashTrend(s).current
  const {current,previous,partial}=trend,points=flowHistory(s,trend)
  return '<div class="flow-report" data-sign="'+flowSign(current)+'">'+row('Cashflow · '+flowPeriod(partial),flowAmount(current,true))+
    row('Vorherige 30 Tage',previous===null?'—':flowAmount(previous,true))+
    '<small>Ohne Kreditauszahlungen</small>'+flowChart(points)+
    '<small class="flow-period"><span>'+dateAt(points[0].month)+'</span><b></b><span>'+(s.month===points[0].month?'':dateAt(s.month))+'</span></small>'+
    (total===current?'':row('Mit Kreditauszahlungen',flowAmount(total,true)))+'</div>'
}

function statsPanel(s) {
  const list=s.history||[]
  if(!list.length) return paragraph('Der erste Monatsabschluss erscheint im '+dateAt(s.month+1)+'.')+link('Zur Kasse','account')
  const history=list.slice().reverse()
  const chart=(key,label,format)=>{
    const hi=Math.max(0,...history.map(m=>m[key])),lo=Math.min(0,...history.map(m=>m[key]))
    const y=n=>3+49*(hi-n)/(hi-lo||1),width=336/Math.max(12,history.length)
    const bars=history.map((m,i)=>{
      const value=m[key]
      const text=value===null?'Keine Produktion':format(value)
      return '<rect x="'+(336-width*(history.length-i)+1)+'" width="'+(width-2)+'" y="'+y(Math.max(0,value))+'" height="'+Math.max(1,Math.abs(y(value)-y(0)))+'" fill="'+(value<0?'#af3c28':'#118078')+'"><title>'+dateAt(m.month)+' · '+text+'</title></rect>'
    })
    return row(label,list[0][key]===null?'–':format(list[0][key]))+
      '<svg class="history" viewBox="0 0 336 56" role="img" aria-label="'+label+'">'+bars.join('')+
      '<path stroke="#413623" d="M0 '+y(0)+'H336"/></svg>'
  }
  return row('Monatsabschlüsse',(list.length>1?dateAt(history[0].month)+' – ':'')+dateAt(list[0].month))+
    chart('profit','Gewinn vor Steuern',unitMark)+chart('unitCost','Ausgaben je Stück',unitMark)+
    chart('productivity','Stück je Beschäftigten',n=>cents.format(n))+chart('down','Stillstand der Hauptlinie',n=>cents.format(n*secondsPerDay)+' s')+
    row('Zuletzt verpackt',list[0].units+' Stück')+
    paragraph('Verbuchte Einnahmen minus Ausgaben. Stückkosten beziehen sich auf die im Monat verpackte Menge. Vorkäufe und spätere Zahlungen verschieben das Ergebnis.')+
    paragraph('Stillstand zählt pro Sekunde einmal, wenn eine benötigte Presse wartet, ausfällt oder gewartet wird.')+link('Zur Kasse','account')
}

let marketIndex=null
function priceChart(s,i) {
  const history=s.sales.filter(r=>Number.isFinite(r.prices?.[i])&&Number.isFinite(r.costs?.[i])).slice().reverse()
  if(history.length<2) return paragraph('Der Preisverlauf erscheint im nächsten Monat.')
  const max=Math.max(...history.map(r=>r.prices[i]))*1.1
  const curve=(name,color)=>{
    const points=history.map((r,j)=>(6+j*288/(history.length-1))+','+(80-76*r[name][i]/max))
    return '<polyline points="'+points.join(' ')+'" stroke="'+color+'" stroke-width="2.6" fill="none"/>'
  }
  return '<svg viewBox="0 0 300 84" role="img" aria-label="Absatzpreis und Materialpreis im Monatsvergleich">'+
    '<rect x="1" y="1" width="298" height="82" rx="4" fill="#fffae9" stroke="#674a29"/>'+
    [20,40,60].map(y=>'<path d="M5 '+y+'h290" stroke="#b09b7755"/>').join('')+
    curve('prices','#057262')+curve('costs','#b13d24')+'</svg>'+
    row('<small style="color:#057262">● Verkauf</small> · <small style="color:#b13d24">● Einkauf</small>',history.length+' Monate')
}

function purchaseLots(limit) {
  return limit>0&&limit<12?[limit,12,36,72]:[12,36,72]
}

// The desk and the supplier popup quote the same first usable delivery and the same affordable lot.
function supplyAdvice(s,id,row) {
  const stock=row?.stock??stockForecast(s,id),loads=incomingSupplies(s,id),next=loads[0],p=next?.purchase
  const limit=affordableBlanks(s,id),waiting=p&&p===s.purchase&&p.arrives<=s.time
  const issue=s.embargo===s.vendor?'Lieferant gesperrt':!storage(s).free?'Ziellager voll':!s.available[id]?'Keine freie Ware':'Geld fehlt'
  const plan=row?.plan??purchaseWindow(s,stock,loads)
  const {missing,lead,slotWait,margin,pending}=plan
  const suggested=Math.min(pending||purchaseLot(s,id,missing),limit,useJit(s)?jitRefill:72)
  const lots=purchaseLots(limit)
  if(suggested&&!lots.includes(suggested)) lots.unshift(suggested)
  const arrival=waiting&&next?.source==='Lieferant'?null:next?.left??(margin!==null&&s.vendor!==s.embargo?lead+slotWait:null)
  const receipt=row?.receipt
  const hasDelivery=!!(next||receipt)
  const delivery=row?.stock.supply??(next&&supplyComparison(stock,loads))
  const cover=hasDelivery?delivery?.cover??stock.cover:plan.cover
  const usable=delivery&&(arrival!==null||receipt)?supplyReadyIn(delivery.incoming):hasDelivery?null:arrival
  const gap=cover===null||usable===null||hasDelivery&&stock.needed<=(row?.available??stock.qty)?null:secondsLeft(cover)-secondsLeft(usable)
  const times=[pending?tr('Für den Folgeauftrag')+' · '+pending+' × '+tr(products[id].material):'',
    cover===null?'':tr('Vorratsdauer')+' ≈ '+dealClock(cover),
    next&&arrival!==null?tr('Unterwegs')+' '+dealClock(arrival):'',
    usable!==null&&(!next||usable!==arrival)?tr('An den Maschinen')+' '+dealClock(usable):'']
  const balance=row?.receiptBlocked?'\n'+tr('Lieferlücke')+' · '+tr('Entladung unterbrochen'):
    gap===null?'':'\n'+tr(cover<usable?'Lieferlücke':hasDelivery?'Zeitpuffer':'Bestellen binnen')+' '+clockText(Math.abs(gap))
  const compare=margin!==null
  const covered=plan.covered&&!hasDelivery&&s.vendor!==s.embargo
  const timing=covered?tr(coveredOrder):times.filter(Boolean).join(' · ')+balance
  const hold=purchaseHold(s,stock,row?.reorder??plan)
  return {stock,loads,plan,next,limit,waiting,issue,suggested,lots,gap,compare,timing,hold}
}

// Keep the desk's compact route in step with the three illustrated stops in the supplier menu.
function supplyTrail(s,stock) {
  const {inbound,machines,moving,unloading,yard,substitutes}=stockLocations(s,stock)
  const stop=(label,n)=>'<span>'+tr(label)+' '+n+'</span>'
  return '<div class="supply-trail" translate="no">'+[stop('Unterwegs',inbound),
    stop(unloading?'Wird entladen':'Lager',unloading+yard+substitutes),
    moving?stop('Im Werk unterwegs',moving):'',stop('Maschinen',machines)].filter(Boolean).join(' ➜ ')+'</div>'
}

// Keep the currency attached to the amount on a narrow purchase button.
const supplyAmount=n=>bankMark(bankAmount(n)).replace(' ',' ')

// Show the rounded invoice, not the quoted unit rate. A future payment is not available today.
function purchaseHoldPanel(s,id,hold,menu=false) {
  if(!hold) return ''
  const {issue,cost,reserve,gap,proposal,payment}=hold
  const title='<strong>'+tr(proposal?'Einkaufsleitung':'Automatik wartet')+'</strong>'
  const box='<div class="supply-hold" translate="no">'
  if(!gap) return box+title+' · '+tr(issue)+'</div>'
  const money=n=>tr(supplyAmount(n))
  const sheet=!proposal&&products[id].material.endsWith('blech')
  const lot=proposal?tr(vendors[proposal.vendor])+' · '+proposal.qty+' × '+tr(products[id].material):tr(sheet?'1 Blech':'1 Stück')
  const total=[tr('Kasse')+' '+money(s.money),reserve?tr('Rücklage')+' '+money(reserve):'',lot+' '+money(cost)]
  const detail=reserve?sheet?'Mit Rücklage fehlen für das erste Blech {0}.':'Mit Rücklage fehlen für den Einkauf {0}.':
    'Für den Einkauf fehlen {0}.'
  const calendar=menu?'<button data-intent="view" data-supply="cash">'+tr('Zahlungskalender')+'</button>':
    link(tr('Zahlungskalender'),'cash')
  const receipt=payment?tr('{0} im {1} erwartet').replace('{0}',money(payment.amount)).replace('{1}',tr(dateAt(payment.month))):''
  return box+'<div>'+title+'<span>'+total.filter(Boolean).join(' · ')+'</span></div>'+
    tr(detail).replace('{0}','<b>'+money(gap)+'</b>')+
    '<div><span>'+receipt+'</span>'+calendar+'</div></div>'
}

const supplierScope='Lieferant für alle Produkte · ab nächster Bestellung'
function shipmentSender(s,p) {
  return vendors[p.vendor]??siteAt(s,p.source)?.name??'Nachbarwerk'
}
function shipmentTerms(s,p) {
  return shipmentSender(s,p)+(p.cost==null?'':' · '+mark(p.cost))
}

// A held click is only valid for the material, supplier and unit rate that the player saw.
function supplyTermsKey(s,id) {
  return [id,s.vendor,blankRate(s,id)].join('-')
}

// A comparison or an automation setting should land on the requested controls.
function openSupplySection(id,fold) {
  marketIndex=id
  openPanel('market')
  const panel=$('#win-market')
  const section=panel?.querySelector('[data-fold="'+fold+'"]')
  if(section) section.open=true
  const target=section||(fold==='vendors'&&panel?.querySelector('.vendor-options'))
  if(target) target.scrollIntoView({block:'center'})
}

function componentSupplyNote(s) {
  const text=s.network.buyParts?'Der Lkw bringt die Teile. Du zahlst erst bei Verbrauch.':'Das Werk verwendet nur selbst gefertigte Teile.'
  return '<small>'+tr(text)+'</small>'
}

// Reuse the strip's allocation when quoting parts shared by several orders.
function componentAdvice(s,id) {
  const rows=componentDemand(s,id)
  if(!rows.length||s.network.buyParts&&!rows.some(r=>r.needed)) return rows
  const supply=materialSchedule(s,orderOutlook(s))
  for(const entry of rows) {
    const item=supply.find(r=>r.part===entry.type)
    if(item?.blocked||entry.needed&&item?.orderBy!=null) entry.note=materialNote(s,item)
  }
  return rows
}

function componentShortage(note,needed) {
  if(!note) return needed?row('Fehlmenge',needed):''
  return row(note,needed?tr('Fehlmenge')+' · '+needed:'')
}

// Show the supplier's stock separately from the parts made here and their trolley loads.
function componentControls(s,id) {
  const rows=componentAdvice(s,id)
  const state=rows.map(({type,needed,note})=>{
    const arriving=pendingPart(s,type),ramp=unloadingPart(s,type),qty=suppliedParts(s,type)
    const status=arriving?'Unterwegs':ramp?'Wird entladen':'Vorrat'
    return row(recipeInputName(id,type),tr(status)+' · '+(arriving||ramp||qty))+componentShortage(note,needed)
  }).join('')
  const modes=settingSwitch('buyParts',s.network.buyParts,'Teileversorgung für alle Linien')
  if(!rows.length) return modes
  return modes+componentSupplyNote(s)+state+group(button('Einkauf','supplyParts:'+id))
}

function componentPurchasePanel(s,id) {
  const rows=componentAdvice(s,id)
  if(!rows.length) return ''
  const quote=componentQuote(s,id)
  const details=rows.map(({type,needed,note})=>{
    const title=recipeInputName(id,type),qty=suppliedParts(s,type),ramp=unloadingPart(s,type)
    const amount=quote?.parts.find(p=>p.type===type)?.qty
    return row('<strong>'+title+'</strong>',unitMark(purchasePrice(s,id,type))+' / '+tr('Stück'))+
      row('Vorrat',qty+(ramp?' · '+tr('Wird entladen')+' +'+ramp:''))+
      (amount?row(note||'Bestellen',amount+' × '+title):componentShortage(note,needed))
  }).join('')
  const cost=quote&&quote.parts.reduce((sum,p)=>sum+purchasePrice(s,id,p.type)*p.qty,0)
  const eta=dealClock(motionSeconds(deliveryDays(s.vendor,activeDock(s,'Eingang'))))
  return panelFold('component-buy','Zukauf · '+products[id].name,details+componentSupplyNote(s)+
    (quote?row('Lieferzeit',eta)+group(button('Bestellen · ≈ '+unitMark(cost),'buyComponents:'+quote.terms)):'')+
    group(button('Vorfertigung','proposalParts:'+id)),supplierPurchases(s).some(p=>p.product===id&&p.parts?.length))
}

function marketPanel(s) {
  const i=marketIndex??s.product,p=products[i]
  if(!marketListed(s,i)) {
    const current=products[s.product]
    return '<section class="desk-focus">'+row('<strong>'+p.name+'</strong>',button('Produktkatalog','catalog:'+i))+
      row('Rohstoff',p.material)+'<small class="loss">Noch kein Handel</small>'+
      paragraph('Diesen Rohstoff kannst du noch nicht bestellen.')+'</section>'+
      group(button('Forschungsweg','upgradePath:'+productTech(i)))+
      '<div class="market-next">'+button('Einkauf · '+current.name+' · '+current.material,'supplyFor:'+s.product)+'</div>'
  }
  const {stock,next,limit,issue,suggested,lots,gap,timing,hold}=supplyAdvice(s,i)
  const quote=n=>button(n+' × '+p.material+' · '+supplyAmount(blankCost(s,i,n)),'buy:'+n)
  const others=lots.filter(n=>n!==suggested&&n<=limit)
  const cause=issue==='Geld fehlt'?link('Hausbank','bank'):issue==='Ziellager voll'?link('Lager','storage'):''
  const incoming=supplierPurchases(s).map(p=>{
    const waiting=p.arrives<=s.time,time=dealClock(motionSeconds(p.arrives-s.time))
    const status=p===s.purchase?(waiting?link('Anlieferung prüfen','crew'):button('Transport · '+time,'supplyTrip:purchase')):
      waiting?'Wartet auf freien Weg':time
    return '<div class="incoming-order">'+row('Unterwegs',properName(tr(shipmentTerms(s,p))))+row(deliveryCargo(p),status)+'</div>'
  }).join('')
  const failed=s.embargo===s.vendor
  const action=failed?'':!limit?row(issue,cause):suggested?row(hold?'Manuell bestellen':'Bestellen',quote(suggested)):''
  const options=group(...others.map(quote))
  const dock=activeDock(s,'Eingang')
  const comparison=materialQuotes(s,i)
  const suppliers=vendors.map((v,k)=>button('<span>'+(k===s.embargo?'<s>'+v+'</s>':v)+'</span><b>'+(k===s.embargo?'pleite':
    (comparison?mark(comparison.rows[k].cost):unitMark(offer(s,i,k)))+' · '+dealClock(motionSeconds(deliveryDays(k,dock)))+
    (comparison&&!comparison.rows[k].usable?' · '+tr('Zu wenig Geld'):'')+
    (comparison&&comparison.rows[k].late?' · '+tr('Lieferlücke'):''))+'</b>','vendor:'+k,k===s.embargo||k===s.vendor))
  const compare=(comparison?row(comparison.qty+' × '+p.material,tr('Vorratsdauer')+' '+dealClock(comparison.cover)):'')+
    '<div class="vendor-options">'+suppliers.join('')+'</div>'
  const supplier=failed?'<small class="loss">Wechsle zu einem anderen Lieferanten.</small>'+compare:
    row('Lieferant',vendors[s.vendor]+' · '+unitMark(offer(s,i)))+panelFold('vendors','Lieferanten vergleichen',compare)
  const saved=s.supplySaving
  const receipt=saved?.id===i&&saved.month>=s.month-1?
    row('✓ '+saved.qty+' × '+p.material,mark(saved.other)+' → '+mark(saved.cost)+' · +'+mark(saved.other-saved.cost)):''
  return buyingChoice(s,i)+receipt+'<section class="desk-focus">'+
    row('<strong>'+p.material+'</strong>',button('Produktkatalog','catalog:'+i))+
    row('Vorrat',stock.qty+' Stück')+meter(100*stock.qty/Math.max(1,stock.lot))+supplyTrail(s,stock)+
    (timing?'<small class="'+(gap<0?'loss':'')+'">'+timing+'</small>':'')+
    (next&&next.source!=='Lieferant'?row(next.source,'+'+next.incoming+' Stück'):'')+
    purchaseHoldPanel(s,i,hold)+
    '<div class="supply-action" data-terms="'+supplyTermsKey(s,i)+'">'+action+'</div>'+
    (others.length?(suggested?panelFold('lot-size','Andere Menge',options):options):'')+'</section>'+
    incoming+componentPurchasePanel(s,i)+'<small class="vendor-scope">'+supplierScope+'</small>'+
    supplier+
    panelFold('reorder','Einkaufsautomatik',reorderPanel(s,i))+
    panelFold('prices','Preise und Nachfrage',row('Lagerplätze frei',storage(s).free)+row('Angebot',s.available[i]+' Stück')+
      row('Nachfrage',Math.round(s.demand*100)+' %')+localDemandRow(s)+row('Tagespreis',unitMark(s.prices[i]))+
      priceChart(s,i)+group(marketPanelLink(s,i),link('Gleisanschluss','rail')))+
    group(button('Marktübersicht','boardOpen:'+i),button('Kundenanfragen · '+p.name,'reviewOffer:'+i,!s.skills.includes(i)),!incoming?shipmentLink(s,i):'',link('Auftragsbuch','order'))
}

function orderLabel(o) {
  if(o.internal) return o.qty+' × Eigenbedarf'
  return o.qty+' × '+unitMark(o.price)+' · '+(o.spot?'Tagespreis':dateAt(o.due))
}
function reservation(s) {
  const [o]=s.orderQueue
  if(!o) return ''
  return '<button class="reserved" data-action="orderList"><span><b>Vorgemerkt · '+s.orderQueue.length+
    '</b><br>'+products[o.product].name+' · '+o.name+brandHint(o.modelKey)+'<br>'+orderLabel(o)+'</span><b>▴</b></button>'
}

// Rank the monthly circular once. A delivery or a change in wages must not move a button under the pointer.
const offerBooks=new WeakMap()
const offersPerPage=6
function offerBook(s,change) {
  const prior=offerBooks.get(s)
  if(!change&&prior) {
    for(const id of s.skills) if(!prior.list.includes(id)&&(prior.filter==='all'||(products[id].sector||'classic')===prior.filter)) prior.list.push(id)
    prior.count=s.skills.length
    return prior
  }
  const {mode=prior?.mode||'all',filter=prior?.filter||'all',query=prior?.query||'',pick}=change||{}
  const list=s.skills.filter(id=>filter==='all'||(products[id].sector||'classic')===filter)
  if(mode!=='all') {
    const quotes=new Map(list.map(id=>[id,offerQuote(s,id)]))
    const compare=(a,b)=>(mode==='quick'?a.months-b.months:0)||b.rate-a.rate
    list.sort((a,b)=>compare(quotes.get(a),quotes.get(b)))
  }
  if(pick!=null) list.sort((a,b)=>Number(b===pick)-Number(a===pick))
  const book={mode,pick,list,filter,query,count:s.skills.length,page:0}
  offerBooks.set(s,book)
  return book
}
function offerMatches(s,id,match) {
  const quote=s.contracts[id]
  return matchesOrder(acceptedQuote(s,quote)||quote,match)
}
function showOffer(id) {
  // A direct link must reveal its quote even if the player was comparing other customers.
  const current=offerBooks.get(state)?.query
  const query=id!=null&&current&&offerMatches(state,id,productMatcher(current))?current:''
  offerBook(state,{mode:'profit',pick:id,filter:'all',query})
  openPanel('product')
}

function offerCard(s,id,picked,e,status) {
  const {order,net,rate,plan}=e
  const taken=quoteTaken(s,s.contracts[id])
  const blocked=dockMissing(s,id)&&!s.job&&!s.orderQueue.length
  const badge=taken?' queued':picked?' picked':''
  const details=requestCard(s,order,true,customerNote(id,order))+orderDates(s,order,e)
  const loss=bankAmount(net)<0
  const actions=blocked?{main:group(button('Vorhaben ansehen','prepare:'+id))}:offerActions(s,id,taken,loss)
  const floor=!taken&&!order.declined&&openingPrice(s,id)
  const terms=row(unitMark(order.price)+' je Stück',order.spot?'Tagespreis':'Bis '+dateAt(order.due))+
    (floor?row('Mindestpreis pro Stück',unitMark(floor))+'<small>Gründerpreis bis zur zweiten Lieferung, höchstens ein Jahr.</small>':'')
  const header='<article class="offer-slip'+badge+(loss?' unprofitable':'')+'" data-offer="'+id+'">'
  const monthly='<div class="offer-rate '+flowSign(net)+'"><small>Gewinn / Monat</small><b>'+flowAmount(rate,true)+'</b></div>'
  const impacts=standingImpact(s,plan,id)+dockAdvice(s,id)

  // A direct link still opens the selected quote, even for an expansion or a signed lot.
  const investment=finishBudget(s,id)
  const review=investment&&!taken&&!order.declined
  const primary=review?group(button('Ausbau prüfen','prepare:'+id)):actions.main
  const more=group(button('Produktkatalog','catalog:'+id))+finishAdvice(s,order,e,!picked)+details+
    (review&&!blocked?actions.main:'')+(actions.more||'')
  return header+'<details data-fold="'+(picked?'picked-':'offer-')+id+'"'+(picked?' open':'')+'>'+bidSummary(s,e,taken,investment)+
    '<div class="bid-body">'+(investment?row('Einmaliger Ausbau',mark(investment)):'')+
    bidCalculation(s,e)+status+impacts+primary+
    panelFold((picked?'picked-terms-':'terms-')+id,'Kalkulation und Alternativen',terms+monthly+more,picked)+'</div></details></article>'
}
function offerHeader(s,book) {
  const date=dateAt(s.month)
  if(book.count<=offersPerPage) return row('Anfragen gültig bis','Ende '+date)
  const label=sectors[book.filter]||'Alle Branchen'
  const title=row('Anfragen gültig bis<br><small>Ende '+date+'</small>',button('<span>'+label+'</span> ▾','offerFilter'))
  if(!book.filterOpen) return title
  const available=new Set(s.skills.map(id=>products[id].sector||'classic'))
  return title+group(button('Alle Branchen','offerSector:all',book.filter==='all'),
    ...[...available].map(key=>button(sectors[key],'offerSector:'+key,book.filter===key)))
}

function fundingLines({cashGap,shortfall}) {
  if(!cashGap) return []
  const rows=[['Fehlbetrag',unitMark(cashGap)]]
  if(shortfall>cashGap) rows.push(['Nötiger Umsatz vor Abzügen',unitMark(shortfall)])
  return rows
}

// Only a signed queue beats the automatic choice. A monthly preview is never a reservation.
function salesPreview(s,next) {
  const toggle=routineSwitch(s,'sales',s.autoOrder)
  if(supervision(s,0,'sales')) return '<section class="sales-preview">'+toggle+'</section>'
  const checks='Hilde prüft den Folgeauftrag, bevor das Material ausgeht.'
  let detail=''
  if(hasFollowUp(s,0)) detail='Die Warteliste hat Vorrang.'
  else if(s.autoOrder&&!next) detail=checks
  else if(!next) detail='Wähle den nächsten Auftrag selbst.'
  else {
    const {order,estimate,issue}=next
    const lot=order.qty+' × '+products[order.product].name+' · '+order.name
    const status=issue?'Automatik wartet':'Automatisch vorgesehen'
    detail='<strong>'+status+'</strong> · '+lot+
      (issue?'<div class="loss">'+issue+'</div>':'')+
      fundingLines(next).map(fields=>row(...fields)).join('')+
      (estimate.plan.issue?'':row('Geschätzter Gewinn',flowAmount(estimate.net,true)))+
      '<small>'+checks+'</small>'
  }
  return '<section class="sales-preview">'+toggle+'<div>'+detail+'</div></section>'
}

function offerStatus(s,e,next,best) {
  const {order}=e
  if(order.declined||quoteTaken(s,order)) return ''
  const label=next?.order===order&&!next.issue?'✓ Automatisch vorgesehen':e===best?'★ Empfohlen':''
  return label?'<div class="sales-flags"><b>'+label+'</b></div>':''
}

function offerGroup(s,book,ids,key,next) {
  if(!ids.length) return ''
  const pages=Math.ceil(ids.length/offersPerPage)
  const page=book[key]=Math.min(book[key]||0,pages-1)
  const step=key==='page'?1:2
  const pager=pages<2?'':group(button('‹ Zurück','offerPage:-'+step,!page),'<b>'+(page+1)+' / '+pages+'</b>',button('Weiter ›','offerPage:'+step,page+1>=pages))
  const quotes=ids.slice(page*offersPerPage,(page+1)*offersPerPage).map(id=>offerQuote(s,id))
  let best
  for(const e of quotes) {
    if(e.order.declined||quoteTaken(s,e.order)||salesIssue(e)||finishBudget(s,e.order.product)) continue
    if(next?.order===e.order&&next.issue) continue
    if(!best||e.rate>best.rate) best=e
  }
  return quotes.map(e=>offerCard(s,e.order.product,book.pick===e.order.product,e,offerStatus(s,e,next,best))).join('')+pager
}

function expansionOffers(key,count,content,open=false) {
  return panelFold(key,'<span>Mit Ausbau möglich</span><b>'+count+'</b>',content,open)
}

function productPanel(s) {
  const book=offerBook(s)
  const {mode,pick,query}=book
  const match=query.trim()&&productMatcher(query)
  const ready=[],build=[]

  // Keep the ranking stable within each section. Recheck the floor after a sale or a completed build.
  for(const id of book.list) {
    if(match&&!offerMatches(s,id,match)) continue
    if(id!==pick) (finishBudget(s,id)?build:ready).push(id)
  }
  const picked=pick!=null&&(!match||offerMatches(s,pick,match))&&book.list.includes(pick)
  const sort=book.list.length<2?'':'<div class="offer-sort">'+[['all','Alle'],['profit','Gewinn / Monat'],['quick','Kurze Laufzeit']].map(([key,label])=>
    '<button data-action="offerSort:'+key+'" aria-pressed="'+(mode===key&&pick==null)+'">'+label+'</button>').join('')+'</div>'
  const due=s.job?followUpDue(s):s.lastShipment+5<monthWindow(s.month).end
  const next=due?automaticFollowUp(s,true):null
  const tools=orderFilterInput('offer-filter')+offerHeader(s,book)+sort
  const filters=book.count<=offersPerPage?panelFold('offer-filters','Filtern und sortieren',tools,!!match):tools
  const fold=match?'plant-offers-search':book.filter==='all'?'plant-offers':'plant-offers-'+book.filter
  const extra=build.length?expansionOffers(fold,build.length,
    offerGroup(s,book,build,ready.length?'buildPage':'page',next),!!match||!ready.length&&!picked||book.filter!=='all'):''
  return '<div class="offer-book">'+reservation(s)+
    (picked?offerGroup(s,book,[pick],'pickedPage',next):'')+
    (book.count>offersPerPage?filters:'')+
    (ready.length?'<div class="bid-caption"><b>Direkt produzierbar</b><small>Schätzung · '+dateAt(s.month)+'</small></div>'+
      offerGroup(s,book,ready,'page',next):'')+extra+
    (!ready.length&&!build.length&&!picked?paragraph('Keine Treffer'):'')+
    (book.count<=offersPerPage?filters:'')+salesPreview(s,next)+
    group(link(tradeCopy.mail,'clients'),button('Marktübersicht','boardOpen'),link('Produktkatalog','catalog'))+'</div>'
}

function personnelFace(w,s,mood) {
  const appearance=s&&workerAppearance(s,w,workerAir(s,w),mood)
  return '<img class="mug" src="'+portrait(w.look,w.serial,appearance)+'" alt="">'
}
function personnelTalkButton(s,w) {
  return '<button type="button" data-action="stationTalk:'+w.serial+'" aria-label="'+tr('Gespräch')+'">'+personnelFace(w,s)+'</button>'
}

// The roster and office visits use the same scale as the bars on the shop floor.
function moodMeter(mood) {
  const tone=moodTone(mood)
  return '<span class="mood-meter '+tone+'" role="meter" aria-label="'+tr('Stimmung')+'" aria-valuenow="'+mood+
    '" aria-valuemin="0" aria-valuemax="100"><i style="width:'+mood+'%;background:'+moodColors[tone]+'"></i></span>'
}

function confirmDismissal(s,w,confirm,cancel) {
  return '<div class="dismiss">'+(confirm.startsWith('briefing:')?'':staffStars(w))+paragraph(w.name+' wirklich entlassen? Der Arbeitsplatz muss neu besetzt werden.')+
    row('Kündigungsfrist · '+noticeMonths+' Monate',dateAt(s.month+noticeMonths))+
    group(button('Ja, kündigen',confirm,!canGiveNotice(s,w)),button('Abbrechen',cancel))+'</div>'
}

// The press reports the original price, duration and buyer. Only the linked lab shows today's offer.
function projectBenefit(id) {
  const [name,,,,,effect]=techniques[id]
  if(effect) return paragraph(effect)
  const product=products[techProduct(id)].name
  return name===product?'':paragraph('Damit können wir '+product+' herstellen.')
}
function labColumn(n,previous) {
  const project=issue=>issue.project??(issue.idea>=0?productTech(issue.idea):null)
  const id=project(n)
  let text=''
  if(n.completed!=null) {
    const tech=n.completed
    text='<h4>Serienreif</h4>'+button(techniques[tech][0],'readTech:'+tech)+projectBenefit(tech)+
      (techProduct(tech)!=null?launchCard(state,techProduct(tech),n.completedModel??null):'')
  }
  if(id===null) return text+(n.progress?'<h4>Aus dem Labor</h4>'+paragraph(noticeTrends(n.progress,[previous?.progress]))+link('Zum Labor','lab'):'')
  const [name,,cost,months]=techniques[id]
  const last=previous&&project(previous)===id?previous:null
  const duration=v=>v+' Mon.'
  return text+'<section class="lab-column"><h4>Forschungsidee</h4>'+researchSample(id)+'<strong>'+name+'</strong>'+
    projectBenefit(id)+(n.buyer?paragraph(noticeTrends(n.buyer,[last?.buyer])):'')+
    '<div class="lab-quote">'+mark(n.ideaCost??cost)+paperTrend(n.ideaCost,last?.ideaCost,mark)+' · '+
    duration(n.ideaMonths??months)+paperTrend(n.ideaMonths,last?.ideaMonths,duration)+'</div>'+
    button('Zum Labor','readTech:'+id)+'</section>'+(techProduct(id)!=null?button(products[techProduct(id)].name,'catalog:'+techProduct(id)):'')
}
function exhibitionColumn(n) {
  const list=(heading,ids)=>ids?.length?'<section class="fair"><h4>'+heading+'</h4>'+
    group(...ids.map(id=>button(techniques[id][0],'readTech:'+id)))+'</section>':''
  const standards=(10+n.month)%12===0?standardsIn(year(n)):[]
  return list('Neu auf der Industriemesse',n.inventions)+list('Neu als Standard',standards)
}

// Keep scores alongside the existing sports wires. Other events in the same issue keep their column.
function cupColumn(cup,report) {
  const {season,winner,runner,score,decider,fiction}=cup
  const flag=fiction?'Fiktives Ergebnis':season===1950?'Rückblick':''
  const finish=decider==='Verlängerung'?decider:decider?'Elfmeterschießen · '+decider:''
  return '<section class="cup-final"><h4>Fußball-WM '+season+'</h4>'+
    '<svg viewBox="0 0 52 52" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">'+
    '<circle cx="26" cy="26" r="24"/><path fill="currentColor" d="M25 14L36 22L32 34H18L14 22Z'+
    'M16 5Q25 0 35 4L32 8L20 9ZM3 20L7 18L11 29L6 36Q1 28 3 20M45 13L49 22L46 31L40 25Z'+
    'M13 46L15 41L26 43L31 49Q21 51 13 46M36 40L44 34L46 39L38 46Z"/>'+
    '<path d="M25 14L25 8M14 22L7 18M36 22L42 20M18 34L15 42M32 34L36 40M20 9L7 18M32 8L44 15M10 30L15 42M26 43L36 40M46 30L44 35"/></svg>'+
    '<b>Weltmeister · '+winner+'</b><div><strong>'+score+'</strong> gegen '+runner+'</div>'+
    (finish?'<small>'+finish+'</small>':'')+(flag?'<small>'+flag+'</small>':'')+
    (report?paragraph(report.text):'')+'</section>'
}

// A small engraved globe separates the foreign desk from the local dispatches.
function worldColumn(month) {
  const report=worldDispatch(month),cup=cupResult(month)
  const match=cup&&[1954,1966,2006].includes(cup.season)
  const sport=cup?cupColumn(cup,match?report:null):''
  if(!report||match) return sport
  const {printed,years,text}=report
  const heading=years?'Vor '+years+' Jahren':'Aus aller Welt'
  return sport+'<section class="world-wire"><div><strong>'+heading+'</strong><time>'+dateAt(printed)+'</time></div>'+
    '<svg viewBox="0 0 52 51" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3">'+
    '<path d="M11 5A23 23 0 0 0 37 43M22 43L20 48M27 44L29 48M14 49H35" stroke-width="2"/>'+
    '<g transform="rotate(-23 26 22)"><circle cx="26" cy="22" r="19"/><ellipse cx="26" cy="22" rx="10" ry="19"/>'+
    '<path d="M7 22H45M26 3V41M10 12Q26 18 42 12M10 32Q26 26 42 32" stroke-width=".8"/>'+
    '<path fill="currentColor" stroke="none" d="M12 12L19 7L24 9L20 15L17 14L14 18L15 21L11 19ZM18 21L25 25L21 30L21 36L17 32L14 24Z'+
    'M27 14L32 10L37 10L43 17L38 19L37 24L33 18L29 19ZM27 20L33 20L36 24L33 31L29 32L28 26L25 25ZM37 30L41 28L39 33L36 33Z"/></g></svg>'+
    paragraph(text)+'</section>'
}

// The current edition carries open adverts. Old issues keep their own vacancies, never the replies.
function paperStories(s,n,previous) {
  const stories=n.stories.filter(text=>!/^\d+ neue Bewerbungen$|^Neue Bewerbung · /.test(text))
    .map(text=>paragraph(noticeTrends(text,previous?.stories))).join('')
  const ads=n.month===s.month?s.jobAds:n.jobAds
  if(!ads?.length) return stories
  return stories+'<section class="classified paper-vacancies"><b>Stellenangebote</b><strong>'+companyLabel(n.identity)+'</strong>'+
    '<p>'+ads.map(job=>'<span>'+job+'</span>').join(' · ')+'</p></section>'
}

function paperHeading(month,extra,paused) {
  const edition=extra?'<b>Sonderausgabe</b>':'<span>Morgenausgabe</span>'
  return '<h2>Blechstädter Tageblatt</h2><div class="folio"><span>'+dateAt(month)+'</span> · '+edition+' · <span>Nr. '+(month+1)+'</span>'+
    (paused?' · <strong>Ⅱ <span>Spiel pausiert</span></strong>':'')+'</div>'
}

function paperPanel(s,win={}) {
  const n=s.news.find(n=>n.month===issue)||s.news[0]
  const previous=s.news.find(item=>item.month===n.month-1)
  const order=n.finance?.product===previous?.finance?.product?previous?.finance:null
  const wage=n.author?.serial===previous?.author?.serial?previous?.author?.wage:null
  const ticker=n.ticker?paperTicker(n,order):''
  const percent=key=>shareText(n[key])+paperTrend(n[key],previous?.[key],shareText)
  const report=drawReport(s,n),lucky=n.draw?.winner===0||n.draw?.winter?.winner===0
  const insert=editionInsert(s,win,n.month)
  const story=s.editions?.pages[win.extraPage]
  const extra=frontEdition(story,n.month)
  const support=globalThis.paperSupport?.(win,n,extra?story:null)
  const advert=memoryAdvert(s,n)||'<div class="advert"><small>ANZEIGE</small>'+printedAdvert(n)+'</div>'
  return paperHeading(n.month,extra,win.bundle)+insert+
    '<div class="folio-actions">'+button('‹ Älter','older',n.month===0)+button('Heute','today',n.month===s.month)+button('Neuer ›','newer',n.month===s.month)+link('Chronik','archive')+link('Kiosk · Lotto','kiosk')+'</div>'+
    '<div class="news-columns"><article><h3>'+n.headline+'</h3>'+
    (n.lead?paragraph(n.lead):ticker||paragraph(n.forecast))+scenePress(s,n)+(n.tribute&&officeStatus(s).gift?button('Denkmal zeigen','focusTribute'):'')+
    (lucky?report:'')+exhibitionColumn(n)+rivalColumn(s,n)+(n.lead?ticker:'')+(support?.inline||'')+
    paperStories(s,n,previous)+briefColumn(n)+worldColumn(n.month)+
    (lucky?'':report)+(n.identity?'<div class="imprint">'+companyLabel(n.identity)+' · '+properName(n.identity.directorName)+'</div>':'')+
    (n.author?'<aside>'+personnelFace(n.author)+'<b>Aus dem Werk</b>'+paragraph(n.author.name+' · '+n.author.job+' · Grundlohn '+unitMark(n.author.wage)+paperTrend(n.author.wage,wage,unitMark))+'</aside>':'')+
    '<h4>Lokales</h4>'+(n.town?paragraph(n.town)+link('Rathaus','mayor'):'')+paragraph(n.humor)+localMailbox(n)+(s.chronicle?diaryLetter(s,n):'')+memoryColumn(n,s)+financialColumn(s,n,previous?.finance)+'</article>'+
    '<article><div class="paper-ad-space">'+(support?.column||'')+advert+'</div>'+
    labColumn(n,previous)+'<h4>Geld & Handel</h4>'+official('bank',n.rate<5)+creditColumn(n,previous?.finance,order)+
    row('Marktzins',percent('rate'))+row('Nachfrage',percent('demand'))+group(link('Einkauf','market'),link('Hausbank','bank'))+
    (n.column?printColumn(s,n):'')+brandColumn(n)+
    '</article></div>'+link('Prüfbericht','audit')
}
let personSerial=null, staffJob='', staffSort='Eintritt', fireSerial=null
function staffAbsence(w) {
  return w.sick?'Krankgeschrieben':w.training?'Im Lehrgang':w.onDuty===false?'Schichtfrei':''
}

// Draw the earned stars next to the name and keep the full rating in the tooltip.
const skillStar='<svg viewBox="0 0 16 16" aria-hidden="true">'+
  '<path fill="#ffce31" stroke="#66401c" stroke-width="1.25" stroke-linejoin="round" d="M8 1 10.1 5.4 15 6.1 11.5 9.5 12.3 14.5 8 12.1 3.7 14.5 4.5 9.5 1 6.1 5.9 5.4Z"/>'+
  '<path fill="#fff49c" d="M8 2.6V8L3 6.5 6.3 6Z"/><path fill="#e6871e" d="M8 8 13.4 6.5 10.8 9.2 11.5 13.2 8 11.3Z"/></svg>'

// Resolve the target by serial, even if somebody leaves or the roster is sorted during a visit.
function staffStars(w,kind='staffFile') {
  if(!w?.ability) return ''
  const level=Math.max(1,Math.min(5,Math.trunc(w.ability)))
  const rating='Fähigkeit '+level+'/5'
  const subject=kind==='candidateFile'?'Bewerbungsakte':'Personalakte'
  const tag=kind?'button':'span'
  const command=kind?'data-action="'+kind+':'+w.serial+'"':'role="img" tabindex="0"'
  return '<'+tag+' class="staff-stars" '+command+' data-rating="'+level+'" data-trade="'+department(w)+'"'+
    ' aria-label="'+rating+(kind?' · '+subject:'')+'" title="'+rating+'">'+skillStar.repeat(level)+'</'+tag+'>'
}

function staffSkillEffect(el) {
  const level=Number(el.dataset.rating)
  switch(el.dataset.trade) {
    case 'Verpackung': return 'Packtempo am Tisch · '+Math.round(packingSkill({ability:level})*100)+' %'
    case 'Forschung': return 'Im Labor bis zu '+Math.round((labSpeed([{ability:level}])-1)*100)+' % mehr Forschungstempo.'
    case 'Fertigung': return 'Je höher das Können im Team, desto schneller arbeiten die Pressen.'
    default: return 'Beim Wechsel bleibt das Können für diesen Beruf gespeichert.'
  }
}

function staffSkillHelp(el) {
  const level=Number(el.dataset.rating)
  const effect=staffSkillEffect(el)
  const caption=el.dataset.action?.startsWith('candidateFile:')?'Bewerbungsakte öffnen':'Personalakte öffnen'
  return tr('Fähigkeit '+level+'/5')+' · '+tr(effect)+(el.dataset.action?'\n'+tr(caption):'')
}

function practiceDuration(months) {
  const years=Math.floor(months/12),rest=months%12
  const time=[]
  if(years) time.push(years+(years===1?' Jahr':' Jahre'))
  if(rest||!years) time.push(rest+(rest===1?' Monat':' Monate'))
  return time.map(t=>'<span>'+t+'</span>').join(' ')
}

function skillScale(level) {
  return '<span class="skill-scale" role="img" aria-label="Fähigkeit '+level+'/5">'+
    skillStar.repeat(level)+'<span>'+skillStar.repeat(5-level)+'</span></span>'
}

// Keep the qualification fixed. Training and practice belong to the assigned trade only.
function skillDetails(s,w,view='preview') {
  const record=jobPractice(s,w),period=monthsPerStar(w)
  const earned=w.ability,progress=record.points%period
  const remaining=period-progress
  const next=remaining+(remaining===1?' Monat':' Monate')+' bis zum nächsten Stern'
  const trait=traits[w.trait]+(w.trait===0?' · Lernt schneller':'')
  const original=qualifiedTrade(w),job=department(w)
  const level=practiceLevel(w,jobPractice(s,w,original))
  const heading=view==='hint'?'<div>'+skillScale(earned)+'<strong>'+w.job+'</strong></div>':
    '<div class="trade-title">'+jobIcon(original)+'<div><span>Erlernter Beruf</span><strong>'+original+'</strong></div>'+
    '<span class="skill-scale">'+staffStars({job:original,ability:level},null)+'<span>'+skillStar.repeat(5-level)+'</span></span></div>'+
    (original===job?'':'<div class="trade-now"><span>Aktueller Einsatz</span><span>'+job+'</span>'+skillScale(earned)+'</div>')
  const course=w.training?'Im Lehrgang · +1 ★':next
  const offer=view==='edit'&&earned<5?button('<span>Lehrgang '+job+' · +1 '+skillStar+'</span><small>'+
    (w.training?'Im Lehrgang':'16 M · 1 Monat abwesend')+'</small>','training',!canTrain(s,w)):''
  return '<div class="job-skill">'+heading+'<div>'+trait+'</div><div><span>'+
    (job===original?'Praxis im Beruf':'Praxis im Einsatz')+'</span> · '+practiceDuration(record.months)+'</div>'+
    (record.courses?'<div>Lehrgänge · '+record.courses+'</div>':'')+
    (earned===5?'<strong>Höchste Stufe erreicht</strong>':
      meter(progress*100/period)+'<strong>'+course+'</strong>')+offer+'</div>'
}

// Specialist posts first, then the material route. Never reorder buttons under a pointer.
const tradeOrder=['Forschung','Instandhaltung','Fertigung','Verpackung','Anlieferung','Lager','Transport','Versand']
const transferDelta=n=>n>0&&n<20?'Noch +'+n+' Pkt.':(n>0?'+':'−')+Math.abs(n)+' / Monat'
const transferBalance=w=>w.transferLoss?'Versetzung bisher −'+w.transferLoss:'Versetzung'
function transferAdvice(w) {
  return tr('Kündigung droht. Zurück in die '+qualifiedTrade(w)+'!')
}
function transferHelp(s,w,job) {
  const change=tradeChange(w,job)
  if(change===null) return tr(job)+' · '+tr(job==='Forschung'?'Laborausbildung erforderlich.':
    job==='Instandhaltung'?'Ausbildung in Instandhaltung erforderlich.':'Maschinenkenntnisse aus Fertigung oder Instandhaltung erforderlich.')
  const level=practiceLevel(w,jobPractice(s,w,job))
  const skill=department(w)===job?'Aktueller Einsatz':w.practice?.[job]?'Früheres Können bleibt erhalten.':
    'Die ersten zwei Sterne zählen voll, weitere Fortschritte zur Hälfte.'
  const effect=change>0?tr('Der Versetzungsmalus sinkt um bis zu 20 Punkte pro Monat.'):
    change<0?tr('Stimmung')+' '+tr(transferDelta(change)):tr('Kein Stimmungsverlust.')
  return tr(job)+' · '+tr('Fähigkeit '+level+'/5')+'\n'+tr(skill)+'\n'+effect
}

// Keep map shortcuts with the live task, even for a floater waiting for a first assignment.
function staffActivity(s,w) {
  // A satellite worker contributes at the other plant and has no route on the main floor.
  const task=w.plantId&&!w.training&&!w.sick?department(w):
    staffAbsence(w)||activityName(w)||(w.post===2?'Am Wagen':w.post===7?'Auf dem Stapler':'Frei')
  const title=w.agent&&!w.pastime&&!atStation(w.agent)?'Ziel':'Tätigkeit'
  const wait=w.pastime?Math.floor((s.time-w.idleSince)*secondsPerDay)+' s Leerlauf':
    w.agent?Math.floor((w.agent.totalWait||0)*secondsPerDay)+' s':''

  // Use the same map pin and traffic illustration as the views on the main toolbar.
  const focus='<button data-action="focusWorker" aria-label="In der Halle zeigen"'+(staffOnMap(s,w)?'':' disabled')+'>'+toolMark('region')+'</button>'
  const traffic='<button data-action="overlay:Verkehr" aria-label="Verkehr"'+(w.plantId?' disabled':'')+'>'+toolMark('ways')+'</button>'
  return '<div class="staff-activity">'+focus+traffic+'<div>'+row(title,task)+(wait?row('Wartezeit',wait):'')+'</div></div>'
}

function tradeMood(s,w) {
  const mood=workerMood(s,w),change=tradeChange(w,department(w)),loss=w.transferLoss||0
  const risk=transferWarning(s,w,mood)
  const sign=risk?'<button data-action="transferWarning" aria-label="'+transferAdvice(w)+'">'+
    '<svg viewBox="0 0 24 24" aria-hidden="true">'+alertIcons.warning+'</svg></button>':''
  const delta=w.notice||!change?'':transferDelta(change)
  const penalty=loss||delta?'<span class="trade-loss">'+transferBalance(w)+
    '</span><b class="'+(change>0?'trade-plus':'trade-loss')+'">'+delta+'</b>':''
  return '<div class="trade-info">'+staffActivity(s,w)+
    '<div class="trade-mood"><span>Stimmung</span><b>'+mood+' %</b>'+penalty+sign+'</div></div>'
}

function jobChoices(s,w) {
  const current=department(w)
  const buttons=tradeOrder.map(job=>{
    const change=tradeChange(w,job),locked=change===null
    const level=practiceLevel(w,jobPractice(s,w,job))
    const mark=current===job?'<i class="trade-check">✓</i>':locked?'<i class="trade-lock"></i>':''
    const delta=change&&!w.notice?'<span class="'+(change>0?'trade-plus':'trade-minus')+'">'+transferDelta(change)+'</span>':''
    const preview=locked?'':'<span><b aria-label="Fähigkeit '+level+'/5">'+level+' '+skillStar+'</b>'+delta+'</span>'
    return '<button data-action="assign:'+job+'"'+(job===qualifiedTrade(w)?' class="qualified"':'')+
      (locked?' data-locked':'')+' aria-pressed="'+(current===job)+'" aria-disabled="'+(!canAssignJob(w,job))+'"'+
      (w.training?' disabled':'')+'>'+jobIcon(job)+'<span><span>'+job+mark+'</span>'+preview+'</span></button>'
  })
  return '<div class="trade-roles">'+row('Beruf',qualifiedTrade(w))+row('Arbeitsplatz',current)+'</div>'+
    '<div class="trade-grid">'+buttons.join('')+'</div>'+
    (w.training?paragraph('Berufswechsel nach dem Lehrgang.'):'')
}

function staffRow(s,{w,i,mood=workerMood(s,w)}) {
  const trait=traits[w.trait]
  const face='<span class="staff-portrait" title="Stimmung '+mood+' % · '+trait+'">'+moodMeter(mood)+personnelFace(w,s,mood)+'</span>'
  const notice=w.notice?'<br><b class="notice-date">'+noticeLabel(w)+'</b>':''
  const wait=staffSort==='Wartezeit'?' · '+Math.floor((w.agent?.totalWait||0)*secondsPerDay)+' s':''
  const role=[w.job,staffAbsence(w)].filter(Boolean).join(' · ')
  return row(face+staffStars(w)+'<b title="'+trait+'">'+w.name+'</b>'+notice+'<br><small>'+role+wait+'</small>'+dutyNote(s,w,'list'),button('Akte','worker:'+i))
}

function staffPanel(s) {
  // Use the same moods and missing partners as the portraits and conversations.
  const team=s.workers.map((w,i)=>({w,i,mood:workerMood(s,w)}))
  const low=team.filter(entry=>moodTone(entry.mood)==='bad')
  const strained=team.filter(({w})=>teamBurden(s,w)?.kind==='relief')
  const list=staffJob?team.filter(({w})=>department(w)===staffJob):team
  if(staffSort==='Name') list.sort((a,b)=>a.w.name.localeCompare(b.w.name,'de'))
  if(staffSort==='Können') list.sort((a,b)=>b.w.ability-a.w.ability)
  if(staffSort==='Wartezeit') list.sort((a,b)=>(b.w.agent?.totalWait||0)-(a.w.agent?.totalWait||0))
  if(staffSort==='Zufriedenheit') list.sort((a,b)=>a.mood-b.mood)
  const pages=Math.max(1,Math.ceil(list.length/10))
  staffPage=Math.max(0,Math.min(staffPage,pages-1))
  const first=staffPage*10
  const pager=pages===1?'':'<div class="pager">'+button('«','firstStaff',!first)+button('‹ Zurück','prevStaff',!first)+
    '<span>'+(staffPage+1)+' / '+pages+'</span>'+button('Weiter ›','nextStaff',staffPage+1===pages)+button('»','lastStaff',staffPage+1===pages)+'</div>'
  const affected=(label,people)=>people.length?row(label,people.slice(0,2).map(({w})=>w.name).join(', ')+
    (people.length>2?' +'+(people.length-2):'')):''
  const alert=(s.vacancies?row('Hier steht die Arbeit',s.vacancies):'')+
    affected('Personal am Limit',strained)+affected('Unzufrieden',low)
  const filters='<div class="filters">'+['Alle',...jobs].map(job=>button(job,'staffJob:'+job,(staffJob||'Alle')===job)).join('')+'</div>'+
    choices(['Eintritt','Name','Können','Wartezeit','Zufriedenheit'],staffSort,'staffSort')
  return row(team.length+' Beschäftigte · '+(s.shiftSize??team.length)+' im Dienst','Stimmung '+s.mood+' %')+meter(s.mood)+
    (alert?'<div class="desk-focus staff-warning">'+alert+
      (s.vacancies?'<small>Öffne eine Akte und ändere den Arbeitsplatz.</small>':'')+'</div>':'')+
    '<div class="staff-links">'+link('Bewerbungen','hire')+link('Schicht & Pausen','shift')+
      link('Löhne & Gehälter','pay')+(s.union?link('Gewerkschaft','union'):'')+
      link('Arbeitsschutz','safety')+link('Werkskantine','canteen')+'</div>'+
    settingSwitch('replacement',s.replacement)+
    (s.network.approach?approachPanel(s):'')+routineOffer(s,'staff')+
    panelFold('staff-filters','Filtern und sortieren · '+(staffJob||'Alle')+' · '+staffSort,filters)+
    pager+
    (list.slice(first,first+10).map(entry=>staffRow(s,entry)).join('')||paragraph('In dieser Abteilung arbeitet noch niemand.'))
}
function bargainingPanel(s,win={}) {
  const w=s.union&&unionRepresentative(s)
  delete win.unionQuote
  if(!w) return paragraph('Keine Vertretung im Werk.')
  const speaker=properName(w.name)+' · '+department(w)
  const say=text=>speech(personnelFace(w,s),speaker,text)
  const level=wage=>wage.toLocaleString('de-DE')+' %'
  const pact=activePact(s)
  const status=s.strike?'Streik seit '+dateAt(s.strikeSince??s.month):'Kein Streik'
  const head=row(status,'Stimmung '+s.mood+' %')
  if(pact) {
    const terms=pact.wage?'Abgemacht. Bis '+dateAt(pact.until-1)+' gilt ein Mindestlohn von '+level(pact.wage)+
      (pact.meal?' und ein warmes Mittagessen.':'.'):'Die Prämie ist da. Die Löhne bleiben, wie sie sind.'
    return say(terms)+head+row('Arbeitsfrieden',dateAt(pact.started)+' → '+dateAt(pact.until-1))+
      row('Lohnniveau',level(s.wage))+(pact.cost?row(pact.meal?'Mittagessen bezahlt':'Tarifliche Einmalzahlung',unitMark(pact.cost)):'')+
      group(link('Löhne','pay'),pact.meal?link('Werkskantine','canteen'):'')
  }
  if(s.delayUntil>s.month) return say('Noch bis '+dateAt(s.delayUntil)+'. Dann steht die Presse.')+head
  if(!unionDemand(s)) return say('Heute habe ich nur die Zeitung dabei.')+head+
    (s.pact?row('Vertrag abgelaufen',dateAt(s.pact.until)):'')+row('Lohnniveau',level(s.wage))+link('Löhne','pay')

  // All settlements share one payday and one workforce. Keep the four lines comparable.
  const quote=win.unionQuote=unionQuote(s,w)
  const till=a=>'Arbeitsfrieden bis '+dateAt(a.until-1)
  const line=(kind,title,facts,disabled=false)=>button('<strong>'+title+'</strong><span>'+facts.join(' · ')+'</span>','pact:'+kind,disabled)
  function proposal(kind,title) {
    const a=unionOffer(s,kind)
    const terms=a.wage?[level(a.wage),'+'+unitMark(bankAmount(a.monthly-quote.payroll))+'/Monat']:[]
    if(a.cost) {
      terms.push(unitMark(a.cost)+' sofort')
      if(a.cost>s.money) terms.push('Zu wenig Geld')
      else terms.push('Kasse danach '+unitMark(s.money-a.cost))
    }
    return line(kind,title,[...terms,till(a)],!!a.cost&&a.cost>s.money)
  }

  const pending=s.refusal?.due>s.month
  const cause=unionGrievance(s)
  const demand=unionReply(s,w)||'Wir wollen mehr in der Lohntüte.'
  const stoppage=s.strike?paragraph('Fertigung und Versand stehen. Ein Abschluss beendet den Streik.'):''
  const risk=(pending?s.refusal.risk:quote.risk)+' % Streikrisiko'
  const refusal=canRefusePact(s)?line('refuse','Ablehnen',[risk,dateAt(s.month+1),'Ein Monat Stillstand','−8 Stimmung']):''
  return say(demand)+head+row(cause.reason,'Kasse · '+unitMark(s.money))+stoppage+
    (pending?row('Abstimmung über Streik',dateAt(s.refusal.due)+' · '+risk):'')+
    row('Zahltag · '+dateAt(s.month+1),level(s.wage)+' · '+unitMark(quote.payroll))+
    '<div class="union-offers">'+proposal('raise','8 % mehr Lohn')+proposal('meal','4 % mehr + Mittagessen')+
    proposal('bonus','Einmalzahlung ohne Lohnerhöhung')+refusal+'</div>'
}

function shiftPanel(s) {
  return row('Schichtlänge','Stunden')+choices([6,8,10,12],s.hours,'hours')+
    row('Pausenplan',s.talks?'Gemeinsame Pause':'Versetzte Pausen')+
    group(button(s.talks?'Pausen versetzen':'Gemeinsame Pause','talks'))+
    paragraph('Überstunden erhöhen Lohnkosten und Erschöpfung. Versetzte Pausen entlasten die Wege, kosten aber Stimmung.')+
    row('Stimmung',s.mood+' %')+meter(s.mood)+'<hr>Rauchen'+choices(['Halle','Hof','Verbot'],s.smoking,'smoking')+
    group(link('Löhne & Gehälter','pay'),link('Werkskantine','canteen'))
}
function applicationRecord(w) {
  if(!w.application) return ''
  const {job,story}=w.application
  const answers=(w.interview?.asked||[]).map(key=>'<b>'+asides[key]+'</b>'+paragraph(asides[key+story]))
  return '<details data-fold="letter-'+w.serial+'"><summary>'+asides.record+' · '+job+'</summary>'+
    applicationNote(w)+paragraph(application(w))+answers.join('')+'</details>'
}

function applicationNote(w) {
  return w.application?'<br><small>'+asides.earlierTrade+' · '+previousTrades[w.application.story]+'</small>':''
}

// Include current shift cover in the inbox. Management still hires only for permanent vacancies.
function hiringNeeds(s) {
  const needed=new Map()
  const add=(job,o,line)=>{
    if(!needed.has(job)) needed.set(job,[])
    if(o) needed.get(job).push({o,line})
  }
  for(const [i,job] of duties.entries()) if(s.posts[i]===null) {
    const o=i<2?activeStations(s)[i]:i===2?s.cart:i<=4?s.fittings[i-2]:null
    add(job,o)
  }
  for(const line of s.lines) {
    if(!line.points?.every(Boolean)) continue
    lineJobs.forEach((job,i)=>{
      if(line.crew[i]==null) add(job,i===0?lineMachine(s,line.id):i===1?lineBench(s,line.id):s.cart,line)
    })
  }
  for(const o of s.objects) {
    if(o.stopped||o.buildUntil>s.time) continue
    if(departments[o.type]&&o.status==='Personal fehlt') add('Fertigung',o)
    if(reliefTable(o)&&!reliefOperator(s,o)) add('Verpackung',o)
  }
  return needed
}

function withdrawalSlip(w) {
  return '<div class="letter withdrawn" role="status"><b>'+properName(w.name)+'</b>'+
    paragraph('Bewerbung zurückgezogen.')+'</div>'
}

// A trade can be open at several places. Keep the exact source while it is still an open post.
function applicationSource(s,win,machine,applicant) {
  const d=stationData(s,machine)
  const team=win.stationTab==='staff'?stationTeam(s,d,win):null
  return {o:team?team.station:crewStation(s,d,applicant.job),line:team?team.line:d.line,serial:applicant.serial}
}
function applicationPlace(s,w,posts,source) {
  if(!posts?.length) return ''
  const post=source?.serial===w.serial?posts.find(p=>p.o===source.o&&p.line===source.line):
    posts.length===1?posts[0]:null
  if(!post) return ''
  return '<div class="crew-place" translate="no">'+tr(w.job)+' · '+postDescription(s,post.o,post.line)+'</div>'
}

function unsolicitedApplication(w,needed) {
  return !needed.has(w.job)&&!w.advertised
}

// Group the cards without changing the mailbox indices used by interviews, hiring and rejection.
function applicationGroups(s,current,full,source) {
  const needed=hiringNeeds(s)
  const matches=new Map(),other=[],seen=new Set()
  function add(job,card) {
    if(!matches.has(job)) matches.set(job,[])
    matches.get(job).push(card)
  }

  // Keep the withdrawal visible in this visit, without leaving any controls for a replacement.
  for(const w of withdrawnPost.get(s)||[]) add(w.job,withdrawalSlip(w))
  s.applicants.forEach((w,i)=>{
    const letter=application(w)
    const unique=!seen.has(letter)
    const more='Ich komme aus der Abteilung '+w.job+'. '+['Mit der Werkzeugkiste reise ich grundsätzlich erster Klasse.','Ich kenne die halbe Belegschaft. Für den Rest reichen mir zwei Pausen.','Ein trockener Platz im Hof genügt mir als Pausenraum.','Mein Zeugnis ist alphabetisch sortiert.','Ich bringe zur Sicherheit schon den unterschriebenen Vertrag mit.'][w.trait]
    const body=unique?letter:seen.has(more)?'Bitte prüfen Sie meine Bewerbung unter der Nummer '+(w.serial+1)+'. Ich habe mir vorsichtshalber schon eine Personalnummer zugeteilt.':more
    seen.add(body)
    const card='<div class="letter" data-candidate="'+w.serial+'">'+
      (w.advertised?'<div class="hire-source">Auf deine Ausschreibung</div>':'')+applicationPlace(s,w,needed.get(w.job),source)+
      personnelFace(w)+'<b>'+properName(w.name)+'</b> '+staffStars(w,'candidateFile')+'<br>'+w.job+' · '+traits[w.trait]+applicationNote(w)+paragraph(body)+
      (w.advertised?'<div class="reply-time" data-level="opportunity" data-month="'+w.joined+'">Antwortfrist</div>':'')+
      applicationPay(s,w,full?null:current)+
      interviewPanel(w)+counterTerms(s,w)+
      group(button('Absage','reject:'+i),button('0,50 M weniger','counter:'+i,!!w.negotiated),button('Einstellen','hire:'+i,full))+'</div>'

    // A reply to a posted job remains a reply after the advert itself expires.
    if(unsolicitedApplication(w,needed)) return other.push(card)
    add(w.job,card)
  })

  // Count letters rather than trades. Keep the first section even while waiting for replies.
  const replies=[...matches].map(([job,cards])=>
    '<section class="hire-inbox"><h3 class="hire-trade">'+job+'</h3>'+cards.join('')+'</section>').join('')
  const count=s.applicants.length-other.length
  const mode=supervision(s,0,'staff')
  const label=mode===2?'✓ Delegiert':mode===1?'Nur Vorschläge':'Delegieren …'
  return '<div class="hire-incoming">'+panelFold('applications','Bewerbungen · '+count,replies,true)+
    '<button data-action="routineDesk:staff" data-mode="'+mode+'">'+label+'</button></div>'+
    (other.length?panelFold('spontaneous','Initiativbewerbungen · '+other.length,other.join('')):'')
}

// Update the same deadline as the shelf without rebuilding the letter or moving keyboard focus.
function refreshReplyTimes(win) {
  if(win.jobDraft) refreshJobDraft(win)
  for(const row of win.querySelectorAll('.reply-time')) {
    showNoticeTime(row,state,monthWindow(+row.dataset.month))
  }
}

function mailPanel(s,win={}) {
  const current=payroll(s),limit=staffLimit(s),full=s.workers.length>=limit
  const reply=s.mailReply&&s.applicants.find(w=>w.serial===s.mailReply.serial)
  return row('Plätze im Werk',s.workers.length+' / '+limit)+row('Monatliche Löhne',unitMark(current))+
    (full?paragraph('Alle Plätze belegt'):'')+
    vacancyList(s,win)+
    (s.mailReply?speech(personnelFace(s.mailReply),properName(s.mailReply.name)+' '+staffStars(reply,'candidateFile'),s.mailReply.text):'')+
    applicationGroups(s,current,full,win.hiringSource)
}

// The same personnel file can be read during a mandatory visit without granting a raise or ending it.
function staffDossier(s,w,candidate=false,view='preview') {
  const heading=candidate?'Bewerbungsakte':'PERSONALAKTE'
  const status=candidate?hiringPay(s,w):row('Eintritt',dateAt(w.joined))
  const letter=candidate&&!w.application?paragraph(application(w)):applicationRecord(w)
  return '<div class="letter dossier">'+personnelFace(w,candidate?undefined:s)+'<small>'+heading+' · NR. '+(w.serial+1)+'</small>'+
    '<h3>'+properName(w.name)+(candidate?' '+staffStars(w,null):'')+'</h3>'+
    (candidate?paragraph(w.job+' · '+traits[w.trait]):dutyNote(s,w,'file')+skillDetails(s,w,view))+
    status+(candidate?'':paragraph('„'+workerRemark(s,w)+'“'))+letter+'</div>'
}

function staffFilePreview(s,{serial,candidate}) {
  const w=(candidate?s.applicants:s.workers).find(p=>p.serial===serial)
  const back=button('‹ Zurück','fileBack')
  const withdrawn=candidate&&withdrawnPost.get(s)?.find(p=>p.serial===serial)
  if(withdrawn) return back+withdrawalSlip(withdrawn)
  if(!w) return back+paragraph('Akte geschlossen. Diese Person hat den Betrieb verlassen.')
  const record=staffDossier(s,w,candidate)
  if(candidate) return back+record
  const {trust,mood}=rapport(s,w)
  return back+record+staffPlacement(s,w)+row('Aktueller Monatslohn',unitMark(monthlyWage(s,w)))+
    row('Stimmung',mood+' %')+row('Vertrauen',trust+' %')+
    (w.notice?paragraph(noticeLabel(w)):'')
}

function inspectStaffFile(s,win,action) {
  const [key,id,section]=action.split(':'),serial=Number(id)
  const content=win.querySelector('.content')

  // Return to the exact letter or request that was being read.
  if(key==='fileBack') {
    const view=win.fileView
    if(!view) return
    delete win.fileView
    refreshPanel(win)
    content.scrollTop=view.scroll
    content.querySelector('[data-action="'+view.action+'"]')?.focus({preventScroll:true})
    return
  }

  // Only paused office visits and unsigned applications need an inline preview.
  const candidate=key==='candidateFile'
  const index=(candidate?s.applicants:s.workers).findIndex(p=>p.serial===serial)
  if(index<0) return
  const pay=section==='pay'
  if(pay&&(!inWorkerTalk(win)||win.talkSerial!==serial||!raiseQuote(s,s.workers[index],'raise'))) return
  if(!candidate&&win.dataset.kind!=='briefing') {
    personIndex=index
    if(!inWorkerTalk(win)) return openPanel('worker')

    const fromTalk=pay?'[data-action="'+action+'"]':document.activeElement.matches('.staff-stars')?
      '.speech .staff-stars':'[data-action="staffFile:'+serial+'"]:not(.staff-stars)'
    openPanel('worker',{fromTalk})
    if(!pay) return $('#win-worker [data-action=close]')?.focus({preventScroll:true})
    const salary=$('#win-worker .personal-pay')
    salary?.scrollIntoView({block:'start'})
    return salary?.querySelector('[data-action="grantRaise"],[data-action^="offerRaise:"]')?.focus({preventScroll:true})
  }
  win.fileView={action,serial,candidate,scroll:content.scrollTop}
  refreshPanel(win)
  content.scrollTop=0
  content.querySelector('[data-action=fileBack]')?.focus({preventScroll:true})
}

function inWorkerTalk(win) {
  return win?.id==='win-workerTalk'
}

function windowWorkerSerial(win) {
  return inWorkerTalk(win)?win.talkSerial:personSerial
}

function windowWorkerIndex(s,win) {
  const serial=windowWorkerSerial(win)
  return s.workers.findIndex(w=>w.serial===serial)
}

function workerPanel(s,win) {
  const w=s.workers[windowWorkerIndex(s,win)]
  if(!w) return paragraph('Akte geschlossen. Diese Person hat den Betrieb verlassen.')+link('Zur Belegschaft','crew')

  // On the floor the person speaks first. Opening the file keeps the last answer and scroll position.
  const talking=inWorkerTalk(win)
  const discussion=win?.fromTalk?'':(s.network.approach?approachPanel(s,w):'')+feedbackPanel(s,w,win?.reply,talking)
  if(talking) {
    const name=properName(w.name)+' '+staffStars(w)+'<br><small>'+w.job+'</small>'
    const staffing=shiftTrade(w)&&!w.plantId?button('Personaleinsatz öffnen','staffScope:'+w.serial):''
    return speech(personnelFace(w,s),name+dutyNote(s,w,'file'),workerRemark(s,w))+discussion+
      button('Personalakte öffnen','staffFile:'+w.serial)+' '+
      button('Gehaltserhöhung','staffFile:'+w.serial+':pay',!!w.notice)+(staffing?group(staffing):'')
  }
  return staffDossier(s,w,false,'edit')+
    tradeMood(s,w)+jobChoices(s,w)+staffPlacement(s,w)+personalPayPanel(s,w,win)+
    workerMemory(s,w)+(w.notice?'<div class="dismiss"><b>'+noticeLabel(w)+'</b></div>':'')+
    (w.advancement?row(asides.stepup,dateAt(w.advancement.month)+' · '+w.advancement.level+'/5'):'')+
    discussion+
    (s.chronicle?diaryAside(s,e=>e.serial===w.serial):'')+
    workerSafety(s,w)+
    (w.notice?'':fireSerial===w.serial?confirmDismissal(s,w,'dismiss:'+w.serial,'cancelDismiss'):
      button('Kündigung prüfen','fire',!canGiveNotice(s,w)))
}

// Show the workers' dedication with the same portrait as the one standing outside.
function tributePanel(s,gift) {
  if(!gift) return ''
  const next=tributes[tributes.indexOf(gift)+1]
  const plate='<div class="dedication"><img data-tribute="'+gift.art+'" alt=""><div><b>'+gift.name+'</b>'+
    '<small>Gestiftet von der Belegschaft</small><p>„'+gift.quote+'“</p>'+button('Denkmal zeigen','focusTribute')+'</div></div>'
  const goal=next?row(next.name,'Ab '+mark(next.at))+
    (s.milestones?.includes(next.art)?'':row('Stimmung',s.mood+' %')+
      '<small>Zum Monatsende ab '+tributeMood+' % Stimmung, ohne Streik und bei gedecktem Konto.</small>'):''
  return '<hr><strong>Ehrenplatz am Werkstor</strong>'+plate+goal
}

// Selling the machine is a separate decision from selling its current output.
function saleReview(s,o) {
  const drain=o.type==='buffer'&&rackLoad(s,o,true)
  return '<section class="sale-review"><strong>'+buildables[o.type][0]+' wirklich verkaufen?</strong>'+
    paragraph(drain?'Das Regal wird zuerst geräumt. Danach erhältst du den dann gültigen Verkaufswert.':
      departments[o.type]?'Die Maschine verlässt das Werk. Fertige Teile bleiben im Lager.':'Der Verkauf entfernt die Funktion für alle folgenden Aufträge.')+
    (o.lineId?paragraph('Die Produktionslinie wird getrennt.'):'')+
    group(button('Abbrechen','cancelSale'),button(tr(drain?'Räumen und verkaufen':'Jetzt verkaufen')+' · '+mark(valueOf(s,o)),'sell'))+'</section>'
}

function finishMachinePanel(s,o) {
  const family=finishFamilies[o.type.slice(7)]
  const running=s.job&&activeFinisher(s)===o
  const steps=activeStations(s)
  const flow=running?deliveryRows(s,0)+steps.map(p=>row(p.name,p.state+' · '+p.made+' / '+s.job.qty)).join(''):''
  const controls=o.lineId?'':group(o.health<=0?'':button('Wartung · '+mark(SERVICE_COST),'service',!!serviceIssue(s,o)),
    button(o.speed===1.6?'Normaltempo':'160 % · mehr Verschleiß','boost'),
    button(o.stopped?'Einschalten':'Anhalten','machinePower'))+maintenanceControls(s,o)
  return flow+controls+group(...family.products.map(id=>button(products[id].name,'catalog:'+id)))
}

function objectPanel(s,o,d) {
  if(!o||!s.objects.includes(o)) return 'Objekt verkauft.'
  const line=d?.line
  const sale=tr('{0} verkaufen').replace('{0}',tr(buildables[o.type][0]))
  const details=o.type==='buffer'?'':d?.part?departmentSheet(s,o,d):line?(o.type==='bench'?'':deliveryRows(s,line.id)):
    row(buildables[o.type][0],dateAt(o.age))+row('Zustand',Math.ceil(o.health)+' %')
  return (!d&&o.buildUntil>s.time?paragraph(workDetails(s,o)):'')+details+
    (o.type==='dock'?choices(['Eingang','Versand','Beides'],o.mode,'dock')+
      paragraph(dockReady(s,o)?'Straße angeschlossen.':'Ziehe eine Straße vom linken Rampenfeld bis zum unteren Straßenrand.')+
      (o.lastTrip?row('Letzte Fahrt',tripSeconds(o.lastTrip.drive))+row('Wartezeit',tripSeconds(o.lastTrip.wait)):''): '')+
    (rescueGear.includes(o.type)?paragraph(actionHelp('construct',o.type))+link('Arbeitsschutz','safety'):'')+
    (isFinisher(o.type)?finishMachinePanel(s,o):'')+
    (o.type==='store'?row('Zusätzlicher Platz','120 Einheiten'):'')+
    (o.type==='seat'?link('Werkskantine','canteen'):'')+
    lineInfo(s,o)+equipmentDetails(s,o)+(d||o.type==='buffer'?'':machineUpgrades(s,o))+(d?.part?machineLinks(o.type):'')+
    '<hr>'+group(movable(o)?button('Versetzen','relocate',!!s.remodel||!!o.fitting||!!o.drain):'',
      button(sale+' · '+mark(valueOf(s,o)),'reviewSale',!!o.fitting||!!o.drain))
}

function panelText(id,s,win) {
  if(win?.handbook) return deskPage(s,win.handbook)
  if(s.hilde?.reading?.[win?.readingPage]) return readingPage(s,win.readingPage)
  if(win?.fileView) return staffFilePreview(s,win.fileView)
  const target=inspectedMachine(s,win||{dataset:{kind:id}})
  if(productionDesk(win)) return deskPageBody(s,win)
  if(id==='cartReport') return haulSheet(s,win||{days:90,scope:0})
  if(id==='cart') return cartWindow(s,win||{})
  if(win?.review) return floorPeriod(win.review)+reviewPanel(s,win)
  if(target) return floorPeriod(false)+machineWindow(s,target,win)
  if(isNetworkPanel(id)) return networkPanel(id,s,win)
  const j=s.job, p=products[s.product]
  if (id.startsWith('trade')) {
    const press=s.presses[+id.slice(-1)]
    return paragraph(press.name+' verkaufen? Der laufende Auftrag benötigt beide Maschinen. Das Fundament und vorhandene Teile bleiben erhalten.')+
      button('Jetzt verkaufen · '+mark(pressResale(press)),'tradePress',press.service>0||press.removed)
  }
  switch(id) {
    case 'shortcuts': return shortcutsPanel(s,win)
    case 'exhaust': return ductPanel(s,win)
    case 'shipping': return (win?.returnTo?.isConnected?button('← Zurück','stationBack'):'')+shippingPanel(s,win)
    case 'district': return districtPanel(s)
    case 'stats': return statsPanel(s)
    case 'street': return streetPanel(s,win)
    case 'briefing': return briefingPanel(s,win)
    case 'safety': return safetyPanel(s)
    case 'overlays': return viewsPanel(s)
    case 'object': return objectPanel(s,win?.objectTarget||selected)
    case 'lab': return labPanel(s)
    case 'labMachines': return labMachinesPanel(s,win)
    case 'patents': return patentPanel(s)
    case 'visit': return visitPanel(s)
    case 'market': return marketPanel(s)
    case 'volumes': return volumesPanel(s)
    case 'storage': return row('Lagerbelegung',storage(s).used+' / '+storage(s).capacity)+
      group(link('Materialfluss','production'),button('Zwischenlager · '+mark(buildables.buffer[1]),'construct:buffer',s.money<buildables.buffer[1]))+
      products.map((p,i)=>componentStock(s,i)).join('')+Object.keys(departments).map(type=>partInventory(s,type)).join('')+
      (products.map((p,i)=>s.stock[i]?row(button(p.material+' · '+s.stock[i],'catalog:'+i),button('Verkaufen · '+freeStock(s,0,i),'stock:'+i,!freeStock(s,0,i))):'').join('')||
      'Der Materialvorrat ist aufgebraucht.')
    case 'product': return productPanel(s)
    case 'prepare': return preparePanel(s,win)
    case 'exchange': return exchangePanel(s)
    case 'bank': return bankPanel(s,win)
    case 'clients': return clientsPanel(s)
    case 'paper': return paperPanel(s,win)
    case 'kiosk': return kioskPanel(s,win)
    case 'winter': return winterSlip(s,true)
    case 'archive': return noticeArchive(s)
    case 'tax': return row('Automatische Erklärung',dateAt(s.month+12-(10+s.month)%12)+' · '+s.declaration+' %')+
      row('Nächste Abbuchung',bankMark(s.taxesDue))+
      paragraph('Wie viel der Einnahmen meldest du am Jahresende? Falsche Angaben können zu Nachzahlungen und einer Geldstrafe führen.')+
      choices([100,90,75,50],s.declaration,'declare',' %')+row('Jahresumsatz',mark(s.revenue))+
      row('Steuer bei vollen Angaben',mark(Math.max(0,s.revenue-s.expenses)*.18))+
      row('Laut Erklärung',mark(Math.max(0,s.revenue*s.declaration/100-s.expenses)*.18))+
      s.taxes.slice(-5).reverse().map(t=>row(t.year,mark(t.declared)+' · offen '+mark(t.hidden))).join('')
    case 'career': return careerPanel(s,win)
    case 'guide': return guidePanel(s,win)
    case 'mayor': return mayorPanel(s)
    case 'boycott': return boycottDecision(s)
    case 'audit': return inspectionPanel(s,win)
    case 'crew': return staffPanel(s)
    case 'reception': return receptionPanel(s,win)
    case 'union': return bargainingPanel(s,win)
    case 'canteen': return canteenPanel(s)
    case 'shift': return managementLink()+shiftPanel(s)
    case 'pay': return payPanel(s,win)
    case 'hire': return mailPanel(s,win)
    case 'worker': return workerPanel(s,win)
    case 'cash': {
      const c=forecastCash(s)
      return firstDelivery(s)+row('Stand heute',mark(s.money))+reserveCalendarRows(s)+'<hr>'+row(dateAt(s.month+1),'Fälligkeiten')+
        row('Zahlungseingänge',mark(c.receipts))+salaryRows(s,-1)+
        row('Energie und Unterhalt',mark(-costOfEnergy(s)))+row('Hafen & Umwelt',unitMark(-waterCost(s.water.current,year(s))))+row('Kreditzinsen',unitMark(-c.interest))+
        (c.works?row('Weitere Werke',unitMark(-c.works)):'')+
        (s.lottery?.auto?row('6 aus 49 · Abo',mark(-lottoPrice)):'')+
        row('Tilgung',bankMark(-c.installment))+row('Steuern und offene Rechnungen',mark(-s.taxesDue-s.liabilities))+
        (c.dividend?row('Aktionärsdividende',unitMark(-c.dividend)):'')+
        (c.movement?row(c.movement>0?'Dispo abgerufen':'Dispo getilgt',unitMark(c.movement)):'')+
        '<hr>'+row('Voraussichtlich verfügbar',bankMark(c.next))+paragraph('Vor weiteren Einkäufen und laufenden Aufträgen.')+
        group(link('Kasse','account'),link('Bank','bank'))
    }
    case 'estimate': {
      const o=j||s.orderQueue[0]||s.contracts[s.product]
      const e=orderCost(s,o)
      const b=s.lastBill
      return row(o.name,o.qty+' × '+products[o.product].name)+orderDates(s,o,e)+
        row('Produktionszeit',e.plan.days+' Tage')+row(o.firstDrop?'Umsatz':'Rechnungsbetrag',mark(e.income))+row('Material zum Tagespreis',mark(-e.materials))+
        row('Lohnanteil',mark(-e.labour))+row('Energieanteil',mark(-e.energy))+row('Fracht und Wartung',mark(-e.transport-e.upkeep))+
        row('Vor Zinsen und Steuern',mark(e.net))+
        (b?'<hr>'+row('Letzte Lieferung',b.qty+' Stück')+brandHint(b.modelKey)+
          (b.penalty?row('Auftragswert',mark(b.income+b.penalty))+row('Verzugsabzug',flowAmount(-b.penalty)):'')+
          (b.firstDrop?openingPayment(s):row('Rechnungsbetrag',mark(b.income))+row('Eingang',dateAt(b.due)))+
          row('Betriebsausgaben seit voriger Lieferung',mark(b.costs)):'')+link('Zahlungskalender','cash')
    }
    case 'order': return orderBook()
    case 'account':
      return row('Verfügbar',unitMark(s.money))+receiptCards(s)+sceneLedger(s)+cashReport(s,win)+flowPanel(s)+row('Monatliche Löhne',unitMark(payroll(s)))+row('Energie und Unterhalt',mark(costOfEnergy(s)))+
        group(link('Statistik','stats'),s.accounts.length?'':link('Zahlungskalender','cash'),link('Bank','bank'),link('Börse','exchange'),link('Steuern','tax'),link('Prüfbericht','audit'))+'<hr>'+
        (s.ledger.length?panelFold('cashJournal','Kassenbuch · Letzte Buchungen',
          s.ledger.slice(0,10).map(a=>row(dateAt(a.month)+' · '+a.reason,flowAmount(a.amount,true))).join('')):'')
    case 'estate': return estatePanel(s)
    case 'office': {
      const {capital,gift,tier}=officeStatus(s),next=officeThresholds[tier],stakes=minorityValue(s)
      const car=companyCar(s,capital),upgrade=directorCars[directorCars.indexOf(car)+1]
      const era=directorEra(s),badge=directorBadge(car,era)
      const collection=sportsCollection(s,directorCarRank(capital))
      const holdings=(upgrade?row('Ab '+mark(upgrade.at),directorBadge(upgrade,era).name):'')+
        (collection.length?row('Sportwagen',collection.map(c=>c.name).join('<br>')):'')+
        row('Direktion',officeRewards[tier])+row('Werkszaun',fences[fenceGrade(capital)])+
        (!next?paragraph('Im Tresor ist kein Platz mehr.'):next>capital?row('Ab '+mark(next),officeRewards[tier+1]):'')+
        row('Gebundene Werte',mark(s.assetValue))+(stakes?row('Beteiligung',unitMark(stakes)):'')+
        row('Aufträge',s.deliveries)+row('Schulden',bankMark(s.debt))
      const administration=group(button(s.identity?'Namen ändern':'Namen eintragen','rename',s.lost),
        button('Versetzen','relocate',!!s.remodel||!!s.visit),link('Rathaus','mayor'),
        link('Chronik','archive'),link('Kasse','account'),link('Bank','bank'),link('Börse','exchange'),link('Forschung','lab'))
      return identityPanel(s)+row('Firmenvermögen',bankMark(capital))+
        wealthPanel(s,win)+magnateProgress(s)+group(careerLink(),link('Vorzimmer','reception'))+
        speech(carPortrait(car,era),'Dienstwagen · '+badge.name,badge.quote)+
        group(...(s.visit?[link('Geschäftsbesuch','visit')]:[button('Auto zeigen','focusCar'),button('Chef aus der Nähe','focusBoss')]),button('Anwesen','focusEstate'))+
        tributePanel(s,gift)+panelFold('possessions','Besitz und Schulden',holdings)+
        panelFold('administration','Namen und Verwaltung',administration)
    }
    case 'welcome': return paragraph(saveWarning)+paragraph('Das Original bleibt bis zur Auswahl geschützt.')+
      group(button('Letzte Automatik','autosave',!readSlot('autosave')),button('Manueller Stand','load',!readSlot('manual')),
        link('Spielstände','clock'),button('Neue Firma','reset'))
    case 'lost':
      if(!s.listing?.dismissed) return insolvencyEdition(s,win)
      return speech(official('bank',false),'Aufsichtsrat','Der Aufsichtsrat entlässt den Chef.')+
        row('Vertrauen','0 / 100')+row('Quartalsergebnis',unitMark(s.listing.last))+
        group(button('Neu beginnen','reset'),link('Spielstände','clock'))
    default:
      const enabled=!hintBook.off
      return group(link('Nächstes Ziel','guide'),button('Einführung starten','hints:tour'),
        button(enabled?'Tipps aus':'Tipps an',enabled?'hints:off':'hints:on'),button('Alle Tipps zurücksetzen','hints:reset'))+
        panelFold('guidance','Hinweise anpassen',guidanceSettings(s))+eventButtons(s)+
        paragraph('Maus über einem Knopf lassen oder ihn auf dem Touchscreen gedrückt halten, um seine Wirkung zu sehen.')+
        paragraph(workshopHelp(s))+
        paragraph('Links unter „Umgebung“ findest du die Nachbarwerke. „Konzernübersicht“ zeigt deine eigenen Werke. Nach einer Übernahme richtest du Fahrten unter „Transport“ ein.')+
        paragraph('Ziehe die Karte oder benutze die Pfeiltasten. Das Mausrad zoomt. Klicke Pressen, Wagen, Lkw oder Büro an.')+
        paragraph('Beim Bauen dreht die Leertaste, sonst pausiert sie. Esc beendet den Bau oder schließt freie Fenster. Wartet jemand auf deine Antwort, bleibt die Uhr stehen.')+
        group(link('Finanzen','account'),link('Forschung','lab'),link('Ansichten','overlays'),link('Umgebung','region'),link('Konzernübersicht','groupDesk'),link('Vorfertigung','parts'))
  }
}

// On narrow displays keep a single scrollable row above the open window.
function deskWidth() {
  return notificationShelf.hidden||notificationShelf.classList.contains('compact')?
    world.parentElement.clientWidth:notificationShelf.offsetLeft-6
}
function deskTop() {
  const height=notificationShelf.classList.contains('compact')?notificationShelf.offsetHeight:0
  return height?height+10:0
}

// Center a panel only if it cannot fit beside the toolbar.
function deskX(left,room,preferred=left) {
  return room>=left+8?Math.min(preferred,room-8):Math.max(0,room/2)
}

// Only automatic placement reserves the notification column. A dragged window can cover it.
function moveWindow(win,x,y) {
  const fixed=win.matches('dialog,.lost.paper,#supplierMenu')
  const right=(fixed?innerWidth:world.parentElement.clientWidth)-win.offsetWidth
  const height=fixed?innerHeight:world.parentElement.clientHeight
  const limit=fixed?0:deskTop(),top=Math.max(limit,Math.round(y))

  // On a phone a report can fill the whole desk. Let its body scroll as the title moves down.
  if(!fixed&&win.parentElement===panels) {
    if(!win.refit) {
      win.refit=new ResizeObserver(()=>refitWindow(win))
      win.refit.observe(win)
    }
    win.style.maxHeight=''
    if((innerWidth<=760||innerHeight<=500)&&win.offsetHeight>height-top) {
      win.style.maxHeight=Math.max(180,height-top)+'px'
    }
  }
  win.style.left=Math.max(0,Math.min(right,Math.round(x)))+'px'
  win.style.top=Math.max(limit,Math.min(height-win.offsetHeight,top))+'px'
  if(win.id==='win-plant') placeGateNote()
  if(win.dataset.kind==='guide') {
    drawLineHistory(win)
    placeCareerVoice(win)
  }
  if(productionDesk(win)||win.matches('.cartReport,.cart')) placeMeterNote(win)
}

// Don't overwrite the saved location with the bounds of a maximised window.
function refitWindow(win) {
  if(win.style.top&&!win.classList.contains('reading-large')&&win.offsetWidth) moveWindow(win,win.offsetLeft,win.offsetTop)
}

// The first window leaves three steps free on its left. Older titles stay within reach.
function cascadeWindows(wins,left,width,height) {
  const step=44,minStep=12,slots=4,top=deskTop()||10
  const gaps=[0]
  let room=height-top-320
  for(const older of wins.slice(1,slots)) {
    const gap=older.querySelector('.title').offsetHeight+6
    if(gap>room||left+gaps.length*minStep+older.offsetWidth+8>width) break
    room-=gap
    gaps.push(gap)
  }

  // Lay out the visible history oldest first. A wider child can reach further to the left.
  let stepsLeft=slots-1,x=left+stepsLeft*step,y=top
  for(let i=gaps.length-1;i>=0;i--) {
    const win=wins[i]
    if(!win.style.top) {
      const roomForGate=!i&&win.id==='win-plant'&&width-left-win.offsetWidth>=240&&
        win.querySelector('.visitor-pass.locked')
      const roomForAdvice=!i&&win.dataset.kind==='guide'&&width-left-win.offsetWidth>=280
      const gutter=roomForGate?240:roomForAdvice?280:0
      x=deskX(left,width-win.offsetWidth,Math.max(x,left+gutter))
      win.style.setProperty('--desk-x',x+'px')
      win.style.setProperty('--desk-y',y+'px')
      win.classList.add('cascade')
    } else x=win.offsetLeft
    if(!i) break

    // Share a narrow gutter across the remaining steps without moving the older titles.
    const spacing=Math.max(minStep,Math.min(step,Math.floor((x-left)/stepsLeft)))
    x=Math.max(left,x-spacing)
    stepsLeft--
    y+=gaps[i]
  }
  return gaps.length
}

// Keep machine comparisons beside the production flow, and tool palettes beside the map.
function compareWindows(wins,left,width) {
  let count=0
  for(const win of wins) {
    if(count&&(!win.pinned||left+win.offsetWidth+148>width)) break
    if(!win.style.top) win.style.setProperty('--desk-x',deskX(left,width-win.offsetWidth)+'px')
    left=win.offsetLeft+win.offsetWidth+9
    count++
  }
  return count
}

function arrangeDesk() {
  const wins=[...panels.children],area=world.parentElement
  const small=innerWidth<=760||innerHeight<=500
  const key=[...wins.map(w=>w.id),area.clientWidth,area.clientHeight,notificationShelf.hidden,partyCard.hidden,
    deskTop(),!!state.network.auction].join(':')
  if(panels.layoutKey===key) return
  panels.layoutKey=key
  for(const win of wins) if(win.readingKey) restoreHeight(win)
  const oldNav=panels.querySelector('.desk-nav')
  if(oldNav) {
    const owner=oldNav.closest('.window')
    oldNav.remove()
    if(owner.previousProduct) updateProductReturn(owner)
  }

  // Keep the construction tools accessible to the left of the newest window.
  const [current]=wins.reverse()
  const tools=$('#tools'),dock=$('.zoom')
  const landscapeAnalysis=current?.id==='win-constraints'&&innerHeight<=490&&innerWidth>=520
  const dockEdge=landscapeAnalysis||small&&dock.offsetHeight>dock.offsetWidth?dock.offsetLeft+dock.offsetWidth:0
  const left=Math.max(tools.offsetLeft+tools.offsetWidth,dockEdge)+8
  $('#counter')?.setAttribute('aria-expanded',String(current?.id==='win-order'))

  // The final edition has the whole viewport to itself, including on a phone in landscape.
  if(current?.matches('.lost.paper')) {
    refitWindow(current)
    return
  }
  const inspecting=current?.classList.contains('flow-view')
  if(inspecting) {
    wins.splice(1,wins.length,...wins.slice(1).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)))
  }
  const wasCompact=notificationShelf.classList.contains('compact')

  // A floating project shares the tree's desk. It must not move the map or take its cascade slot.
  const overTree=!small&&current?.id==='win-labSheet'&&wins[1]?.id==='win-labTree'&&!current.classList.contains('reading-large')
  const anchor=overTree?wins[1]:current

  // Keep the workshop clickable even after closing the last window on a portrait phone.
  const partyOnDesk=!current&&!partyCard.hidden
  const right=anchor?left+anchor.offsetWidth:partyOnDesk?partyCard.offsetLeft+partyCard.offsetWidth:0
  const compact=!notificationShelf.hidden&&(right+8>notificationShelf.offsetLeft||
    !current&&area.clientWidth<=760&&innerHeight>560)
  notificationShelf.classList.toggle('compact',compact)
  if(compact&&!wasCompact) notificationShelf.scrollTop=0
  panels.classList.toggle('under-notices',compact)
  if(partyOnDesk) fitParty()
  if(!current) return
  const width=deskWidth()
  panels.style.setProperty('--reading-top',deskTop()+'px')

  // Temporarily make room for map markers when selecting the drum or tracing all routes.
  const pair=wins.slice(0,2)
  const usingMap=current.review?.picking||current.review?.all
  const desks=pair.length===2&&pair.every(productionDesk)&&!usingMap

  // Keep the bottleneck window on the outside so Hilde can speak beside both desks.
  const outputGuide=!usingMap&&pair.some(productionDesk)&&pair.find(w=>w.querySelector('.output-goal'))
  const carts=pair.length===2&&(
    pair.some(w=>w.matches('.cartReport'))&&pair.every(w=>w.matches('.cartReport,.cart,.constraints'))||
    pair.some(w=>w.matches('.cartReport,.cart'))&&pair.some(w=>w.matches('.staffing,.staffScope,.worker'))||
    pair.some(w=>w.matches('.cart'))&&pair.some(w=>!w.matches('.cart')&&inspectedMachine(state,w)))
  const rackDesk=!usingMap&&pair.some(w=>w.dataset.kind==='production')&&pair.find(w=>w.objectTarget?.type==='buffer')
  const source=rackDesk||(carts?wins[1]:outputGuide||(desks?pair.find(w=>w.id==='win-production')||pair.find(w=>w.id==='win-flowTime'):
    pair.find(w=>w.matches('.garage,.fleet')||inWorkerTalk(w))))
  const detail=source&&(source===current?wins[1]:current)
  const talking=inWorkerTalk(source)
  const paired=!!rackDesk||carts||!!outputGuide||desks||(talking?
    (detail?.id==='win-worker'&&detail.fromTalk&&source.talkSerial===personSerial)||
      (detail?.matches('.staffScope')&&source.talkSerial===detail.draft?.serial):
    detail?.matches(source.matches('.garage')?'.vehicle,.vehicleShop':'.routeEdit'))

  // Keep manually placed windows on screen even after resizing or receiving a notice.
  for(const win of wins) {
    const guide=win.dataset.kind==='guide'
    if(win.classList.contains('reading-window')) fitWindowOptions(win,(win===current||paired&&win===source)&&(guide?small:innerWidth<390))
    win.classList.remove('cascade')
    refitWindow(win)
  }

  // An inspection needs the floor for its arrows. Only pinned comparisons may share it.
  let count
  if(current.classList.contains('reading-large')) {
    if(innerWidth>760&&innerHeight>500&&current.offsetLeft+current.offsetWidth>width) {
      current.style.left=deskX(left,width-current.offsetWidth,current.offsetLeft)+'px'
    }
    count=1
  } else if(!toolView&&paired) {
    // A detail window shares the desk with its source. On a phone leave at least its title exposed.
    const side=source.offsetWidth+detail.offsetWidth+left+18<=width
    const rear=side?source:wins[1],front=side?detail:current

    // Match the standalone report height even at the bottom of its scroll range.
    const showDriver=!side&&current.matches('.cart')&&area.clientHeight>400
    const header=showDriver?$('header').getBoundingClientRect().bottom-area.getBoundingClientRect().top:0
    const base=showDriver?Math.max(deskTop(),header)+Math.min(147,area.clientHeight*.25):deskTop()||(carts?10:8)
    const sourceX=side&&talking?deskX(left,width-source.offsetWidth-detail.offsetWidth,
      parseFloat(source.style.getPropertyValue('--desk-x'))||left):left
    for(const win of [rear,front]) {
      if(win.style.top) continue
      win.classList.add('cascade')
      let x=(width-win.offsetWidth)/2
      if(side&&win===source) x=sourceX
      if(side&&win===detail) {
        x=source.offsetLeft+source.offsetWidth+8
        if(talking&&x+win.offsetWidth>width&&source.offsetLeft>=win.offsetWidth+8) x=source.offsetLeft-win.offsetWidth-8
      }
      const y=win===current&&!side?rear.offsetTop+rear.querySelector('.title').offsetHeight+5:base
      win.style.setProperty('--desk-x',Math.max(0,Math.min(width-win.offsetWidth,x))+'px')
      win.style.setProperty('--desk-y',Math.min(y,area.clientHeight-158)+'px')
    }
    count=2
  } else if(toolView||small) count=compareWindows([current],left,width)
  else if(overTree) count=1+(anchor.classList.contains('reading-large')?1:cascadeWindows(wins.slice(1),left,width,area.clientHeight))
  else if(inspecting&&wins[1]?.pinned) count=compareWindows(wins,left,width)
  else count=cascadeWindows(inspecting?[current]:wins,left,width,area.clientHeight)
  wins.forEach((win,i)=>win.classList.toggle('stowed',i>=count))
  if(wins.some(win=>win.id==='win-plant')) placeGateNote()
  if(current.dataset.kind==='guide') placeCareerVoice(current)
  if(productionDesk(current)||current.matches('.cartReport,.cart')) placeMeterNote(current)
  if(count===wins.length||current.id==='win-labTree') return

  // Only pinned comparisons and product history need controls beyond the title bar.
  const nav=document.createElement('nav')
  nav.className='desk-nav'
  const pinned=wins.filter(w=>w.pinned&&w!==current&&w.classList.contains('stowed'))
  for(const w of pinned) {
    const target=inspectedMachine(state,w)
    if(!target) continue
    const name=stationData(state,target).name
    nav.insertAdjacentHTML('beforeend',button('⚑ '+tr(name),'switchWindow:'+w.id))
  }
  const keys=current.dataset.kind==='guide'&&current.querySelector('.window-keys')
  if(keys) keys.append(nav)
  else current.querySelector('.title').after(nav)
  updateProductReturn(current)
}
function panelIcon(id) {
  if(['garage','vehicle','vehicleShop','fleet','routeEdit'].includes(id)) {
    const holder=document.createElement('template')
    holder.innerHTML=toolMark(['fleet','routeEdit'].includes(id)?'region':'fleet')
    return holder.content.firstElementChild
  }
  if(id==='constraints') return $('#tools [data-tool=constraints] svg').cloneNode(true)
  const keys={
    labTree:'lab',labSheet:'lab',labMachines:'plan',career:'paper',reception:'account',canteen:'crew',boycott:'order',
    staffing:'crew',staffScope:'crew',staffTransfer:'crew',lineOrder:'order',
    clients:'order',groupDesk:'account',management:'crew',guide:'order',mayor:'bank',production:'plan',flowTime:'clock',component:'plan',water:'lab',rail:'order',catalog:'market',
    kiosk:'paper',winter:'account',
    exchange:'bank',visit:'order',patents:'lab',estate:'account',volumes:'market',cash:'account',estimate:'order',worker:'crew',hire:'crew',shift:'crew',pay:'account',union:'crew',product:'order',storage:'order',cart:'order',cartReport:'order',prepare:'order',trade0:'plan',
    trade1:'plan',press0:'plan',press1:'plan',office:'account',stats:'account',tax:'bank',audit:'bank',welcome:'clock',district:'plan',land:'plan',
    street:'crew',briefing:'crew',help:'paper',archive:'paper',lost:'account',object:'plan',safety:'crew',overlays:'lab',region:'plan',fleet:'order',plant:'plan',tender:'paper',parts:'plan'
  }
  const key=keys[id]||id
  if(key==='plan') return $('#planToggle svg').cloneNode(true)
  const source=panelCanvases.get(key)
  if(!source) return
  const icon=document.createElement('canvas')
  icon.width=source.width
  icon.height=source.height
  icon.getContext('2d').drawImage(source,0,0)
  return icon
}
function titleArt(win,id) {
  const icon=panelIcon(id)
  if(icon) win.querySelector('.title').prepend(icon)
}

// Shape and colour each carry the urgency, including when a player cannot distinguish red from green.
const alertIcons={
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/>',
  success:'<circle cx="12" cy="12" r="10"/><path d="M7 12l3.5 4 7-8"/>',
  opportunity:'<circle cx="12" cy="12" r="11"/><path d="m12 6 1.8 4 4.2 1-3.1 3 .5 4L12 16l-3.5 2 .6-4L6 11l4.2-1Z" style="stroke-width:1.6;fill:#fffbe8"/>',
  warning:'<path d="M10 4Q12 1 14 4L23 19Q24 22 21 22H3Q0 22 1 19Z"/><path d="M12 9v5M12 18h.01"/>',
  critical:'<path d="M8 1h8l7 7v8l-7 7H8l-7-7V8Z"/><path d="M12 6v8M12 18h.01"/>'
}
function alertLevel(el,level) {
  if(!Object.hasOwn(alertIcons,level)) level='info'
  if(el.dataset.level===level) return
  el.dataset.level=level
  el.querySelector('svg')?.remove()
  el.insertAdjacentHTML('afterbegin','<svg class="alert-icon" viewBox="0 0 24 24" aria-hidden="true">'+alertIcons[level]+'</svg>')
}

function refreshPanel(win) {
  if(win.classList.contains('stowed')||win===pressedPanel||win.querySelector('.catalog-search input:focus')) return
  refreshPanelContent(win)

  // The flow legend disappears behind a child window. Restore scroll only after it has returned.
  if(win.inspectionTop!==undefined&&win===panels.lastElementChild) {
    win.querySelector('.content').scrollTop=win.inspectionTop
    delete win.inspectionTop
  }
}
function refreshPanelContent(win) {
  if(win.objectTarget?.drain?.target==='sell'&&win.owner===state&&!state.objects.includes(win.objectTarget)) return win.remove()
  const route=win.upgradeGoal===undefined?'':upgradePath(state,win.upgradeGoal)
  if(win.dataset.kind==='object'&&win.owner!==state&&state.objects.includes(selected)) {
    if(win.pinned) return win.remove()
    win.owner=state
    win.objectTarget=selected
  }
  updateWindowControls(state,win)
  if(win.dataset.kind==='guide') setLabel(win.querySelector('.title span'),tr(win.proposal?'Zielvorschau':titles.guide))
  if(inWorkerTalk(win)) setLabel(win.querySelector('.title span'),tr('Gespräch'))
  if(win.id==='win-market') setLabel(win.querySelector('.title span'),tr(win.classList.contains('overview')?'Markt':'Einkauf'))
  if(win.classList.contains('lab')) return refreshLab(win,state,route)
  if(win.classList.contains('overview')) return refreshMarketBoard(win,state)
  if(win.id==='win-order'&&win.lastText) return refreshOrders(win,state)
  const reviewing=win.saleTarget===win.objectTarget&&state.objects.includes(win.saleTarget)
  const text=reviewing?saleReview(state,win.saleTarget):route+panelText(win.dataset.kind,state,win)
  const query=win.id==='win-product'?offerBooks.get(state).query:null
  if(text===win.lastText&&(query===null||win.querySelector('.offer-filter input').value===query)) {
    if(win.id==='win-hire') refreshReplyTimes(win)
    return
  }
  const content=win.querySelector('.content')

  // WebKit can reset the reading position while replacing open lists.
  const readingTop=win.id==='win-career'||win.id==='win-worker'||win.id==='win-staffScope'||inWorkerTalk(win)||win.catalog||
    content.querySelector('.setting-switch,.meter-wrap,.output-goal,.haul-sheet')?content.scrollTop:null
  const active=content.contains(document.activeElement)?document.activeElement:null
  const focus=active?.dataset.action
  const staffLine=active?.dataset.staffPath??active?.dataset.staffAll
  const search=content.querySelector('.catalog-search input')?.value

  // The applicant file temporarily replaces the entire inbox.
  const folds=win.inboxFolds??new Map([...content.querySelectorAll('details[data-fold]')].map(el=>[el.dataset.fold,el.open]))
  if(win.id==='win-hire') win.inboxFolds=win.fileView?folds:null
  updateDialogMarkup(content,text)
  if(query!==null) {
    const input=content.querySelector('.offer-filter input')
    if(input.value!==query) input.value=query
  }
  styleDialogActions(content,win.dataset.kind)

  // Preserve deliberate opens and closes, but honour the initial state of a new section.
  for(const el of content.querySelectorAll('details[data-fold]')) {
    if(folds.has(el.dataset.fold)) el.open=folds.get(el.dataset.fold)
  }
  if(win.id==='win-prepare') setLabel(win.querySelector('.title span'),tr(win.preparedLot?'Produktion vorbereiten':titles.prepare))
  if(win.id==='win-press0'||win.id==='win-press1') win.querySelector('.title span').textContent=tr(titles[win.dataset.kind])
  if(win.id==='win-paper') win.querySelector('.title span').textContent=tr(content.querySelector('.folio b')?'Sonderausgabe':'Morgenausgabe')
  const portrait=win.id==='win-office'&&content.querySelector('[data-tribute]')
  if(portrait) portrait.src=assets[portrait.dataset.tribute].src
  translateTree(content)
  if(win.id==='win-hire'||content.querySelector('.trade-title')) paintJobIcons(content)
  if(win.id==='win-hire') refreshReplyTimes(win)
  if(win.matches('.lost.paper')) bindLastEdition(win)
  if(win.id==='win-order') refreshOrders(win,state)
  if(win.id==='win-office') drawWealthPreview(content)
  if(win.id==='win-paper') {
    developPhoto(content,state)

    // Let the desk centre the enlarged paper when a banner cannot fit beside the tools.
    const expanded=!!content.querySelector('ftd-banner')
    if(expanded!==!!win.expandedPaper) {
      win.expandedPaper=expanded
      panels.layoutKey=null
      arrangeDesk()
    }
  }
  if(productionDesk(win)) paintLineSheet(state,win,content)
  if(win.matches('.cartReport,.cart')) placeMeterNote(win)
  if(win.review?.graph||win.stationStops&&!win.review) paintDrumSheet(state,win,content)
  if(win.cartPicker) {
    const tile=content.querySelector('[data-action^="stationCarts:"][aria-expanded=true]')
    if(tile) positionRoutePopup(win,tile,content.getBoundingClientRect())
    else delete win.cartPicker
  }
  else if(win.review?.flow) paintReviewPath(state,content)
  if(search&&content.querySelector('.catalog-search input')) updateSearch(content.querySelector('.catalog-search input'),search)
  if(win.dataset.kind==='object') win.querySelector('.title span').textContent=tr(win.objectTarget?.type==='buffer'?'Zwischenlager':titles.object)
  if(content.querySelector('[data-plan] canvas,.rack-picks canvas')) drawBuildSamples(content,state)
  if(win.catalog) for(const canvas of content.querySelectorAll('canvas[data-press]')) {
    stationPortrait(canvas,state,state.presses[+canvas.dataset.press])
  }
  if(win.dataset.kind==='guide') {
    for(const station of content.querySelectorAll('[data-goal-machine]')) {
      const key=station.dataset.goalMachine
      const machine=key==='cart'?state.cart:machineByKey(state,key)
      if(machine) stationPortrait(station,state,portraitMachine(state,machine))
    }
    const pace=content.querySelector('.output-pace canvas')
    if(pace) {
      const n=win.outputPace
      if(n.icon==='order') pace.replaceWith(panelIcon('order'))
      else paintFlowStop(pace,state,n,n.icon||'truck')
      drawLineHistory(win)
    }
    paintBusinessArt(content)
    placeCareerVoice(win)
  }
  if(win.interview) streetPortrait(content.querySelector('.speech canvas'),win.interview.person)
  const portraitCanvas=content.querySelector('.machine-head canvas')
  if(portraitCanvas) {
    const o=inspectedMachine(state,win)
    stationPortrait(portraitCanvas,state,o)
    for(const canvas of content.querySelectorAll('.retrofit-stage canvas')) retrofitPreview(canvas,state,o,+canvas.dataset.stage)
  }
  if(win.id==='win-labMachines') drawLabMachines(content,state)
  if(win.id==='win-plant') placeGateNote()
  if(['fleet','garage','vehicle','vehicleShop','routeEdit','shipping','mayor','rail'].includes(win.dataset.kind)) paintBusinessArt(content)
  if(win.id==='win-safety') {
    const prior=ctx
    setup(content.querySelector('.brigade-head canvas').getContext('2d'))
    ctx.translate(64,123)
    ctx.scale(1.95,1.95)
    drawSafetyGear('helmet')
    setup(prior)
  }
  win.lastText=text
  if(readingTop!=null) content.scrollTop=readingTop
  if(focus) [...content.querySelectorAll('button')].find(btn=>btn.dataset.action===focus)?.focus({preventScroll:true})
  if(staffLine!==undefined) {
    const path=active.dataset.staffPath!==undefined&&
      content.querySelector('[data-staff-path="'+staffLine+'"][value="'+CSS.escape(active.value)+'"]')
    const checkbox=path||content.querySelector('[data-staff-all="'+staffLine+'"]')
    checkbox?.focus({preventScroll:true})
  }
}
