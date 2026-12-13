'use strict'

const titles = {
  chats:'Werkgespräche',guide:'Weg zum Industriemagnaten',mayor:'Rathaus',production:'Materialfluss · Stammwerk',
  exchange:'Börse',visit:'Geschäftsbesuch',patents:'Patentbüro',estate:'Anwesen',stats:'Betriebsstatistik',volumes:'Marktanteile',
  trade0:'Presse verkaufen',trade1:'Presse verkaufen',cash:'Zahlungskalender',estimate:'Kalkulation',order:'Auftragsbuch',account:'Firmenkasse',welcome:'Zurück im Werk',crew:'Belegschaft',
  table0:'Packtisch',table1:'Packtisch',press0:'Bodenpresse',press1:'Deckelpresse',worker:'Personalakte',cart:'Transportwagen',paper:'Morgenausgabe',help:'Factory · Bedienung',
  market:'Einkauf',prepare:'Produktion vorbereiten',bank:'Hausbank Blechstadt',lab:'Forschung',tax:'Steuererklärung',audit:'Betriebsprüfung',
  hire:'Bewerbungspost',object:'Eigenschaften',lost:'Insolvenz',office:'Direktion',archive:'Chronik',
  safety:'Arbeitsschutz',overlays:'Betriebsansichten',product:'Angebote',district:'Grundstücke',storage:'Lager',shift:'Arbeitsbedingungen'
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
  const info=s.identity?'<div><strong>'+companyLabel(s.identity)+'</strong><br>'+properName(s.identity.directorName)+'</div>':''
  return '<div class="identity">'+info+button(s.identity?'Namen ändern':'Namen eintragen','rename',s.lost)+'</div>'
}

function button(label,command,disabled=false,map) {
  const target=map===undefined?'':'data-map="'+map+'" '
  return '<button data-action="'+command+'" '+target+(disabled?'disabled':'')+'>'+label+'</button>'
}
function row(left,right) { return '<div class="row"><span>'+left+'</span><b>'+right+'</b></div>' }
function group(...items) { return '<div class="group">'+items.join('')+'</div>' }
function meter(value) { return '<div class="meter"><i style="width:'+Math.max(0,Math.min(100,value))+'%"></i></div>' }
function paragraph(text) { return '<p>'+text+'</p>' }
function link(label,panel) { return button(label,'panel:'+panel) }
function choices(list,current,key,suffix='') {
  return group(...list.map(v=>button((current===v?'✓ ':'')+v+suffix,key+':'+v,current===v)))
}

let selected=null, issue=0, personIndex=0, staffPage=0

function advertStatus(s,job) {
  return row('Stelle ausgeschrieben · '+job,dateAt(s.month+1))
}

// Offer a specific letter first, otherwise show the advert and its next delivery date.
function staffingAction(s,job,label='Personal fehlt') {
  if(s.workers.length>=staffLimit(s)) return row('Plätze im Werk',s.workers.length+' / '+staffLimit(s))+
    group(link('Zur Belegschaft','crew'),link('Grundstücke','district'))
  const applicant=s.applicants.find(w=>w.job===job)
  if(applicant) return row(label,button('Bewerbung ansehen · '+applicant.name,'showApplicant:'+applicant.serial))
  if(s.jobAds?.includes(job)) return advertStatus(s,job)
  return row(label,button('Stelle ausschreiben · '+job,'advertiseJob:'+job))
}

function stationStaff(s,index,label='Bedienung') {
  const worker=employee(s,index)
  return worker?row(label,worker.name):staffingAction(s,duties[index],label+' · Unbesetzt')
}

function machineHeading(o,name,status,type=o.type||'press') {
  const level=status==='Läuft'?'success':status==='Defekt'||status==='Wartung nötig'?'critical':'warning'
  const health=Math.ceil(o.health),usage=utilization(o)
  return '<div class="machine-head" data-level="'+level+'"><span data-plan="'+type+'"><canvas aria-hidden="true"></canvas></span>'+
    '<div><strong>'+name+'</strong><b>'+status+'</b></div></div>'+
    '<div class="machine-gauges"><div class="'+(health<20?'critical':'')+'">Zustand · '+health+' %'+meter(health)+'</div>'+
    '<div>Auslastung · '+usage+' %'+meter(usage)+'</div></div>'
}

// Keep the remedy next to the reason, including on an auxiliary line using a different material.
function machineRemedy(s,status,product) {
  if(status==='Zugang fehlt') return button('Versetzen','relocate',!!s.remodel)
  if(status==='Kein Auftrag') return button('Aufträge · '+products[product].name,'reviewOffer:'+product)
  if(status==='Material fehlt') return button('Zum Einkauf · '+products[product].material,'supplyFor:'+product)
  if(status==='Baudock fehlt') return button('Baudock','followGoal:dock')
  if(status==='Wartet auf Lager'&&!employee(s,5)) return stationStaff(s,5,'Lager')
  if(status==='Ausgabe voll'||status==='Wartet auf Freigabe') return link('Materialfluss & Engpässe','production')
  if(status==='Betriebsmittel fehlen'||status==='Zulieferer wartet auf Geld'||
     (status==='Wartung nötig'||status==='Defekt')&&s.money<SERVICE_COST) return link('Hausbank','bank')
  if(s.incident&&[s.incident.kind,'Stillstand'].includes(status))
    return s.incident.victim!==undefined?link('Erste Hilfe','safety'):button('Soforthilfe · '+mark(s.incident.cost),'repair',s.money<s.incident.cost)
  if(s.strike&&(status==='Streik'||status==='Stillstand')) return link('Schicht & Lohn','shift')
  if(status==='Abgase'||status==='Stillstand'&&s.fumes>90) return button('Abluft','followGoal:air')
  return ''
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
      text+=row('Unterwegs · '+b.carrying+' × '+name,person||loadDestination(s,b.to))
    }
    if(readyQty(b)) text+=row(name+' · '+loadDestination(s,b.to),'Bereit · '+readyQty(b))
  }
  return text
}

function lineSheet(s,o,line) {
  const press=s.objects.find(it=>it.lineId===line.id&&it.type==='press')
  const job=line.state==='Personal fehlt'&&lineJobs[line.crew.length]
  return '<section class="machine-sheet">'+machineHeading(press,'Linie '+line.id+' · '+buildables[o.type][0],line.state,o.type)+
    (job?staffingAction(s,job):'')+machineRemedy(s,line.state,line.product)+
    (line.state.startsWith('Fehlt · ')?link('Vorfertigung','parts'):'')+
    row('Produkt',button(products[line.product].name,'catalog:'+line.product))+deliveryRows(s,line.id)+'</section>'
}

function pressPanel(s,index) {
  const p=s.presses[index]
  if(p.removed) return paragraph('Der Auftrag wartet auf eine neue Presse.')+button('Neue Presse · 160 M','tradePress',s.money<160)
  return '<section class="machine-sheet">'+machineHeading(p,p.name,p.state)+
    (p.buildUntil>s.time?paragraph(workDetails(s,p)):'')+stationStaff(s,index)+machineRemedy(s,p.state,s.product)+
    (s.job?row(products[s.product].name+' · '+p.made+' / '+s.job.qty,link('Auftragsbuch','order')):'')+'</section>'+
    deliveryRows(s,0)+row('Ausgabe',p.buffer+' / '+bufferLimit(s,'cart'))+
    row('Ausschuss',p.scrap||0)+
    (s.product?link('Vorfertigung · '+unitMark(partsCost(s,s.product,0))+' Zukauf je Stück','parts'):'')+
    (p.state==='Wartet auf Personal'?link('Zur Belegschaft','crew'):'')+
    (s.cart.stopped?paragraph((employee(s,2)?.name||'Der Transport')+' kommt nicht durch die Tür.'): '')+
    group(button('Wartung · '+mark(SERVICE_COST),'service',!!serviceIssue(s,p)),
      button(p.speed===1?'160 % · mehr Verschleiß':'Normaltempo','boost'),
      button((p.auto?'✓ ':'')+'Automatik','care'),button('Wagen zeigen','find'),
      p.state==='Ausgabe voll'||p.state==='Wartet auf Freigabe'?'':link('Materialfluss','production'))+
    machineUpgrades(s,p)+
    (p.auto?row('Automatisch warten unter',choices([10,20,40],p.threshold||20,'threshold',' %')):'')+
    group(button('Versetzen','relocate',!!s.remodel),button('Presse verkaufen · '+mark(pressResale(p)),'panel:trade'+index,p.service>0))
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
  return '<div class="speech">'+art+'<div><b>'+name+'</b><p>„'+text+'“</p></div></div>'
}
function bankPanel(s) {
  const c=s.credit, score=creditScore(s), rate=loanRate(s), limit=loanLimit(s)
  const bill=c?Math.min(c.installment,s.debt)+interestFor(s.debt,c.rate):0
  const quote=s.missed?'Die ausgefallenen Raten kosten Sie Punkte. Jede Sondertilgung senkt Ihre Zinslast.':
    s.money<0?'Erst die Löhne sichern. Dann reden wir über den goldenen Wasserhahn.':
    c?'Für Zinsen bekommen Sie von uns jeden Monat eine Quittung. Für Vertrauen leider keinen Rabatt.':
    'Die Kasse ist gut gefüllt. Ich nehme Ihnen gern ein wenig von der Sorge ab.'
  return speech(official('bank',score>=75),'Bankdirektor Zinsfuß',quote)+
    group(link('Börse · '+(s.listing?'Aufsichtsrat':'Börsengang'),'exchange'))+
    row('Bonität',score+' / 100')+meter(score)+
    row('Marktzins + Aufschlag',s.baseRate+' % + '+(rate-s.baseRate)+' Punkte')+
    row('Neuer Jahreszins',rate+' %')+
    (c? '<hr>'+row('Restschuld',mark(s.debt))+row(c.fixed?'Festzins':'Variabler Zins',c.rate+' %')+
      row('Rate im '+dateAt(s.month+1),unitMark(bill))+row('Davon Zinsen',unitMark(interestFor(s.debt,c.rate)))+
      row('Ausgefallene Raten',s.missed)+
      (c.fixed?'':paragraph('Nächste Anpassung im '+dateAt(s.month+3-s.month%3)+'. Die Rate ist bis dahin eine Schätzung.'))+
      group(...[...new Set([Math.min(50,s.debt),s.debt])].map(n=>button('Tilgen · '+mark(n),'pay:'+n,s.money<n)))+
      button('Umschulden · '+rate+' % fest · 5 M','refinance',s.money<5)+
      paragraph('Neuer Tilgungsplan über bis zu 36 Monate. Die Gebühr kann die Bonität verändern.'):
      row('Verfügbarer Kreditrahmen',mark(limit))+
      paragraph('Bis zu 36 Monate. Festzins bleibt gleich, variabler Zins ändert sich vierteljährlich.')+
      [...new Set([100,300,1000,3000,12000,limit].filter(n=>n>0&&n<=Math.max(300,limit)))].sort((a,b)=>a-b).map(n=>
        row('<strong>'+mark(n)+'</strong><br><small>Erste Rate '+unitMark(Math.ceil(n/36)+interestFor(n,rate))+'<br>Gesamtzins '+unitMark(financeCost(n,rate))+'</small>',
        group(button('Fest','fixed:'+n,n>limit),button('Variabel','variable:'+n,n>limit)))).join('')+
      paragraph('Erste Rate im '+dateAt(s.month+1)+'. Alle Beispiele bei gleichbleibendem Zinssatz.'))+
    paragraph('Rücklagen stärken die Bonität. Schulden und verpasste Raten erhöhen den Aufschlag.')+
    group(link('Zahlungskalender','cash'),link('Statistik','stats'))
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

function marketPanel(s) {
  const i=marketIndex??s.product, p=products[i]
  const unitPrice=offer(s,i)
  const limit=affordableBlanks(s,i)
  return marketPanelLink(s,i)+group(button('Angebote · '+p.name,'reviewOffer:'+i,!s.skills.includes(i)),button('Produktkatalog','catalog:'+i),link('Gleisanschluss','rail'))+(s.skills.length>1?group(...s.skills.map(k=>button(products[k].name,'marketItem:'+k,i===k))):'')+
    row('Lagerplätze frei',storage(s).free)+row('Einkauf',p.material)+row('Vorrat',s.stock[i]+' Stück')+row('Angebot',s.available[i]+' Stück')+
    row('Stückpreis',unitMark(unitPrice))+row('Lieferant',vendors[s.vendor])+
    group(...vendors.map((v,k)=>button(v+(k===s.embargo?' · pleite':''),'vendor:'+k,k===s.embargo||k===s.vendor)))+
    (s.purchase?paragraph(s.purchase.qty+' × '+products[s.purchase.product].material+
      (s.purchase.arrives>s.time?' unterwegs. Lieferung in '+countdown(s.purchase.arrives-s.time)+' s.':' wartet an der Rampe.'))+
      (s.purchase.arrives<=s.time?link('Anlieferung prüfen','crew'):''):
    group(...purchaseLots(limit).map(n=>button(n+' für '+mark(blankCost(s,i,n)),'buy:'+n,n>limit))))+
    group(button((s.autoBuy?'✓ ':'')+'Einkaufsautomatik','autoBuy'),link('Lager','storage'))+
    '<hr>'+row('Nachfrage',Math.round(s.demand*100)+' %')+row('Tagespreis',unitMark(s.prices[i]))+
    priceChart(s,i)+link('Auftragsbuch','order')
}

function orderLabel(o) {
  if(o.internal) return o.qty+' × Eigenbedarf'
  return o.qty+' × '+unitMark(o.price)+' · '+(o.spot?'Tagespreis':dateAt(o.due))
}
function reservation(s) {
  const [o]=s.orderQueue
  if(!o) return ''
  return '<button class="reserved" data-action="orderList"><span><b>Vorgemerkt · '+s.orderQueue.length+
    '</b><br>'+products[o.product].name+' · '+o.name+'<br>'+orderLabel(o)+'</span><b>▴</b></button>'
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
  const {mode=prior?.mode||'all',filter=prior?.filter||'all',pick}=change||{}
  const list=s.skills.filter(id=>filter==='all'||(products[id].sector||'classic')===filter)
  if(mode!=='all') {
    const quotes=new Map(list.map(id=>[id,offerQuote(s,id)]))
    const compare=(a,b)=>(mode==='quick'?a.months-b.months:0)||b.rate-a.rate
    list.sort((a,b)=>compare(quotes.get(a),quotes.get(b)))
  }
  if(pick!=null) list.sort((a,b)=>Number(b===pick)-Number(a===pick))
  const book={mode,pick,list,filter,count:s.skills.length,page:0}
  offerBooks.set(s,book)
  return book
}
function showOffer(id) {
  offerBook(state,{mode:'profit',pick:id,filter:'all'})
  openPanel('product')
}

// Refresh the visible estimates when wages, stock or material costs change.
function offerQuote(s,id) {
  const order=s.contracts[id]
  const e=orderCost(s,order)
  return {order,...e,rate:e.net/e.months}
}
function offerCard(s,id,picked) {
  const e=offerQuote(s,id)
  const {order,net,months,rate}=e
  const taken=quoteTaken(s,order)
  const blocked=dockMissing(s,id)&&!s.job&&!s.orderQueue.length
  const badge=taken?' queued':picked?' picked':''
  return '<article class="offer-slip'+badge+'" data-offer="'+id+'">'+
    '<div class="offer-heading">'+productChip(id)+'<div class="offer-rate '+flowSign(net)+'"><small>Gewinn / Monat</small><b>'+flowAmount(rate,true)+'</b></div></div>'+
    row(order.name,orderLabel(order))+
    row('Geschätzter Gewinn',flowAmount(net,true)+' · '+months+' Mon.')+dockAdvice(s,id)+
    orderDates(s,order,e)+(blocked?'':offerActions(s,id,taken))+
    '</article>'
}
function offerHeader(s,book) {
  const date=dateAt(s.month)
  if(book.count<=offersPerPage) return row('Angebote',date)
  const label=sectors[book.filter]||'Alle Branchen'
  const title=row('Angebote<br><small>'+date+'</small>',button('<span>'+label+'</span> ▾','offerFilter'))
  if(!book.filterOpen) return title
  const available=new Set(s.skills.map(id=>products[id].sector||'classic'))
  return title+group(button('Alle Branchen','offerSector:all',book.filter==='all'),
    ...[...available].map(key=>button(sectors[key],'offerSector:'+key,book.filter===key)))
}
function productPanel(s) {
  const book=offerBook(s)
  const {mode,pick,list,page}=book
  const pages=Math.ceil(list.length/offersPerPage)
  const start=page*offersPerPage
  const sort=list.length<2?'':'<div class="offer-sort">'+[['all','Alle'],['profit','Gewinn / Monat'],['quick','Kurze Laufzeit']].map(([key,label])=>
    '<button data-action="offerSort:'+key+'" aria-pressed="'+(mode===key&&pick==null)+'">'+label+'</button>').join('')+'</div>'
  const pager=pages<2?'':group(button('‹ Zurück','offerPage:-1',!page),'<b>'+(page+1)+' / '+pages+'</b>',button('Weiter ›','offerPage:1',page+1>=pages))
  const note=s.job||s.orderQueue.length?'':'Wähle ein freigeschaltetes Produkt.'
  return '<div class="offer-book">'+productSearch()+reservation(s)+offerHeader(s,book)+(note?paragraph(note):'')+sort+pager+
    list.slice(start,start+offersPerPage).map(id=>offerCard(s,id,pick===id)).join('')+pager+
    paragraph('Tagespreis · 24 Stück · Zahlung bei Abholung.')+
    group(button((s.autoOrder?'✓ ':'')+'Folgeaufträge automatisch','autoOrder'),link('Produktkatalog','catalog'))+'</div>'
}
function labPanel(s) { return labLinks(s)+techTree(s) }

function personnelFace(w) {
  return '<img class="mug" src="'+portrait(w.look,w.serial)+'" alt="">'
}

// The press reports the original price, duration and buyer. Only the linked lab shows today's offer.
function projectBenefit(id) {
  const [name,,,,,effect]=techniques[id]
  if(effect) return paragraph(effect)
  const product=products[techProduct(id)].name
  return name===product?'':paragraph('Damit können wir '+product+' herstellen.')
}
function labColumn(n) {
  const id=n.project??(n.idea>=0?productTech(n.idea):null)
  let text=''
  if(n.completed!=null) {
    const tech=n.completed
    text='<h4>Serienreif</h4>'+button(techniques[tech][0],'readTech:'+tech)+projectBenefit(tech)+
      (techProduct(tech)!=null?launchCard(state,techProduct(tech)):'')
  }
  if(id===null) return text+(n.progress?'<h4>Aus dem Labor</h4>'+paragraph(n.progress)+link('Zum Labor','lab'):'')
  const [name,,cost,months]=techniques[id]
  return text+'<section class="lab-column"><h4>Forschungsidee</h4>'+researchSample(id)+'<strong>'+name+'</strong>'+
    projectBenefit(id)+(n.buyer?paragraph(n.buyer):'')+
    '<div class="lab-quote">'+mark(n.ideaCost??cost)+' · '+(n.ideaMonths??months)+' Mon.</div>'+
    button('Zum Labor','readTech:'+id)+'</section>'+(techProduct(id)!=null?button(products[techProduct(id)].name,'catalog:'+techProduct(id)):'')
}
function exhibitionColumn(n) {
  if(!n.inventions?.length) return ''
  return '<section class="fair"><h4>Neu auf der Industriemesse</h4>'+
    group(...n.inventions.map(id=>button(techniques[id][0],'readTech:'+id)))+'</section>'
}
function paperPanel(s) {
  const n=s.news.find(n=>n.month===issue)||s.news[0]
  const edition=n.extra?'<b>Sonderausgabe</b>':'Morgenausgabe'
  return '<h2>Blechstädter Tageblatt</h2><div class="folio"><span>'+dateAt(n.month)+'</span> · '+edition+' · <span>Nr. '+(n.month+1)+'</span></div>'+
    '<div class="folio-actions">'+button('‹ Älter','older',n.month===0)+button('Heute','today',n.month===s.month)+button('Neuer ›','newer',n.month===s.month)+link('Chronik','archive')+
      '<button data-action="paperMode" aria-pressed="'+automaticPaper+'">'+
      (automaticPaper?'✓ Sonderausgaben automatisch öffnen':'Sonderausgaben nur markieren')+'</button></div>'+
    '<div class="news-columns"><article><h3>'+n.headline+'</h3>'+
    paragraph(n.lead||n.ticker||n.forecast)+(n.tribute&&officeStatus(s).gift?button('Denkmal zeigen','focusTribute'):'')+
    exhibitionColumn(n)+rivalColumn(s,n)+(n.lead?paragraph(n.ticker):'')+n.stories.map(paragraph).join('')+
    (n.identity?'<div class="imprint">'+companyLabel(n.identity)+' · '+properName(n.identity.directorName)+'</div>':'')+
    (n.author?'<aside>'+personnelFace(n.author)+'<b>Aus dem Werk</b>'+paragraph(n.author.name+' · '+n.author.job+' · Grundlohn '+unitMark(n.author.wage))+ '</aside>':'')+
    '<h4>Lokales</h4>'+(n.town?paragraph(n.town)+link('Rathaus','mayor'):'')+paragraph(n.humor)+financialColumn(s,n)+'</article>'+
    '<article>'+labColumn(n)+'<h4>Geld & Handel</h4>'+official('bank',n.rate<5)+creditColumn(n)+
    row('Marktzins',n.rate+' %')+row('Nachfrage',n.demand+' %')+group(link('Einkauf','market'),link('Hausbank','bank'))+
    (n.ad?'<div class="advert"><small>ANZEIGE</small>'+n.ad+'</div>':'')+
    '</article></div>'+link('Prüfbericht','audit')
}
let personSerial=null, staffJob='', staffSort='Eintritt', fireSerial=null
function department(w) {
  return w.serial<9&&crew[w.serial][1]===w.job?duties[w.serial]:w.job
}
function staffPanel(s) {
  const list=s.workers.map((w,i)=>({w,i})).filter(({w})=>!staffJob||department(w)===staffJob)
  if(staffSort==='Name') list.sort((a,b)=>a.w.name.localeCompare(b.w.name,'de'))
  if(staffSort==='Können') list.sort((a,b)=>b.w.ability-a.w.ability)
  if(staffSort==='Wartezeit') list.sort((a,b)=>(b.w.agent?.totalWait||0)-(a.w.agent?.totalWait||0))
  const pages=Math.max(1,Math.ceil(list.length/10))
  staffPage=Math.max(0,Math.min(staffPage,pages-1))
  const first=staffPage*10
  const pager=pages===1?'':'<div class="pager">'+button('«','firstStaff',!first)+button('‹ Zurück','prevStaff',!first)+
    '<span>'+(staffPage+1)+' / '+pages+'</span>'+button('Weiter ›','nextStaff',staffPage+1===pages)+button('»','lastStaff',staffPage+1===pages)+'</div>'
  return row(s.workers.length+' Beschäftigte · '+(s.shiftSize??s.workers.length)+' im Dienst','Stimmung '+s.mood+' %')+meter(s.mood)+
    group(link('Bewerbungen','hire'),link('Schicht & Lohn','shift'),link('Arbeitsschutz','safety'),chatButton(s))+
    (s.vacancies?'<div class="dismiss"><b>Hier steht die Arbeit</b><br>'+s.vacancies+'<br>Öffne eine Akte und ändere den Arbeitsplatz.</div>':'')+
    '<div class="filters">'+['Alle',...jobs].map(job=>button(job,'staffJob:'+job,(staffJob||'Alle')===job)).join('')+'</div>'+
    choices(['Eintritt','Name','Können','Wartezeit'],staffSort,'staffSort')+
    pager+
    (list.slice(first,first+10).map(({w,i})=>row(personnelFace(w)+'<b>'+w.name+'</b><br><small>'+w.job+' · '+traits[w.trait]+' · '+w.ability+'/5'+
      (staffSort==='Wartezeit'?' · '+Math.floor((w.agent?.totalWait||0)*secondsPerDay)+' s':'')+'</small>',button('Akte','worker:'+i))).join('')||paragraph('In dieser Abteilung arbeitet noch niemand.'))
}
function bargainingPanel(s) {
  if(!s.union) return ''
  const w=spokesperson(s)
  const pact=activePact(s)
  if(pact) return speech(personnelFace(w),w.name+' · Tarifvertrag','Abgemacht. Bis '+dateAt(pact.until-1)+' gilt ein Mindestlohn von '+pact.wage.toLocaleString('de-DE')+' %'+(pact.meal?' und ein warmes Mittagessen.':'.'))
  if(s.delayUntil>s.month) return speech(personnelFace(w),w.name+' · Gewerkschaft','Noch bis '+dateAt(s.delayUntil)+'. Dann steht die Presse.')
  const action=meal=>{
    const a=wageProposal(s,meal)
    return button((meal?'4 % mehr + Mittagessen · '+mark(a.cost)+' einmalig':'8 % mehr Lohn')+' · '+mark(a.monthly)+'/Monat','pact:'+(meal?'meal':'raise'),meal&&a.cost>s.money)
  }
  return speech(personnelFace(w),w.name+' · '+(s.strike?'Streik!':'Gewerkschaft'),s.hours>8?s.hours+' Stunden am Stück schafft hier nur die Stechuhr.':'Die Dosen werden voller. Wann sind unsere Lohntüten dran?')+
    paragraph('Sechs Monate Lohnbindung und Arbeitsfrieden. Mit Essen steigt die Stimmung stärker.')+
    group(action(false),action(true),s.delayUntil===undefined?button('Einen Monat vertagen · −8 Stimmung, dann Streik','pact:delay'):'')
}
function shiftPanel(s) {
  const minimum=activePact(s)?.wage||0
  return bargainingPanel(s)+row('Lohnniveau · '+s.wage.toLocaleString('de-DE')+' %',mark(payroll(s))+' / Monat')+
    group(...[75,100,125,150].map(n=>button(n+' %','wage:'+n,n===s.wage||n<minimum)))+
    row('Schichtlänge','Stunden')+choices([6,8,10,12],s.hours,'hours')+'<hr>Rauchen'+choices(['Halle','Hof','Verbot'],s.smoking,'smoking')+
    group(button(s.talks?'Pausen versetzen':'Gemeinsame Pause','talks'),button((s.replacement?'✓ ':'')+'Bei Rente nachbesetzen','replacement'))+
    row('Stimmung',s.mood+' %')+meter(s.mood)+paragraph('Überstunden erhöhen Lohnkosten und Erschöpfung. Versetzte Pausen entlasten die Wege, kosten aber Stimmung.')
}
function mailPanel(s) {
  const seen=new Set()
  return row('Plätze im Werk',s.workers.length+' / '+staffLimit(s))+
    (s.jobAds||[]).map(job=>advertStatus(s,job)).join('')+
    (s.mailReply?speech(personnelFace(s.mailReply),s.mailReply.name,s.mailReply.text):'')+
    (s.applicants.length?'':paragraph('Neue Post zum Monatswechsel.'))+
    (s.plots?group(button('Gruppe einstellen · 10','groupHire:10'),button('Gruppe einstellen · 50','groupHire:50')):'')+
    s.applicants.map((w,i)=>{
      const letter=application(w)
      const unique=!seen.has(letter)
      const more='Ich komme aus der Abteilung '+w.job+'. '+['Mit der Werkzeugkiste reise ich grundsätzlich erster Klasse.','Ich kenne die halbe Belegschaft. Für den Rest reichen mir zwei Pausen.','Ein trockener Platz im Hof genügt mir als Pausenraum.','Mein Zeugnis ist alphabetisch sortiert.','Ich bringe zur Sicherheit schon den unterschriebenen Vertrag mit.'][w.trait]
      const body=unique?letter:seen.has(more)?'Bitte prüfen Sie meine Bewerbung unter der Nummer '+(w.serial+1)+'. Ich habe mir vorsichtshalber schon eine Personalnummer zugeteilt.':more
      seen.add(body)
      return '<div class="letter">'+personnelFace(w)+'<b>'+w.name+'</b> · '+w.job+'<br>'+traits[w.trait]+' · Erfahrung '+w.ability+'/5'+paragraph(body)+
        row('Grundlohn pro Monat',unitMark(w.wage))+
        group(button('Einstellen','hire:'+i,s.workers.length>=staffLimit(s)),button('0,50 M weniger','counter:'+i,!!w.negotiated),button('Absage','reject:'+i))+'</div>'
    }).join('')
}
function workerPanel(s) {
  const w=s.workers.find(a=>a.serial===personSerial)
  if(!w) return paragraph('Akte geschlossen. Diese Person hat den Betrieb verlassen.')+link('Zur Belegschaft','crew')
  return '<div class="letter dossier">'+personnelFace(w)+'<small>PERSONALAKTE · NR. '+(w.serial+1)+'</small><h3>'+w.name+'</h3>'+
    paragraph(traits[w.trait]+' · Fähigkeit '+w.ability+'/5')+row('Eintritt',dateAt(w.joined))+row('Grundlohn',unitMark(w.wage))+paragraph('„'+workerRemark(s,w)+'“')+'</div>'+
    feedbackPanel(s,w)+
    (w.pastime?row(activityName(w),Math.floor((s.time-w.idleSince)*secondsPerDay)+' s Leerlauf'):
      w.agent?row(atStation(w.agent)?'Tätigkeit':'Ziel',w.agent.task)+row('Wartezeit',Math.floor((w.agent.totalWait)*secondsPerDay)+' s'):paragraph(w.sick?'Krankgeschrieben':w.training?'Im Lehrgang':w.onDuty===false?'Schichtfrei':w.post===2?'Am Wagen':w.post===7?'Auf dem Stapler':''))+
    group(button('In der Halle zeigen','focusWorker',w.onDuty===false),chatButton(s,w),link('Verkehr','overlays'))+
    row('Arbeitsplatz',w.job)+choices(jobs,department(w),'assign')+
    button('Lehrgang · 1 Monat · 16 M','training',w.ability>=5||w.training||s.money<16)+
    workerSafety(s,w)+
    (fireSerial===w.serial?'<div class="dismiss">'+paragraph(w.name+' wirklich entlassen? Der Arbeitsplatz muss neu besetzt werden.')+
      group(button('Ja, entlassen','dismiss:'+w.serial,s.workers.length<=1),button('Abbrechen','cancelDismiss'))+'</div>':
      button('Kündigung prüfen','fire',s.workers.length<=1))
}

// Show the workers' dedication with the same portrait as the one standing outside.
function tributePanel(s,gift) {
  const next=tributes[tributes.indexOf(gift)+1]
  const plate=gift?'<div class="dedication"><img data-tribute="'+gift.art+'" alt=""><div><b>'+gift.name+'</b>'+
    '<small>Gestiftet von der Belegschaft</small><p>„'+gift.quote+'“</p>'+button('Denkmal zeigen','focusTribute')+'</div></div>':''
  const goal=next?row(next.name,'Ab '+mark(next.at))+
    (s.milestones?.includes(next.art)?'':row('Stimmung',s.mood+' %')+
      '<small>Zum Monatsende ab '+tributeMood+' % Stimmung, ohne Streik und bei gedecktem Konto.</small>'):''
  return '<hr><strong>Ehrenplatz am Werkstor</strong>'+plate+goal
}

// Selling the machine is a separate decision from selling its current output.
function saleReview(s,o) {
  return '<section class="sale-review"><strong>'+buildables[o.type][0]+' wirklich verkaufen?</strong>'+
    paragraph(departments[o.type]?'Die Maschine verlässt das Werk. Fertige Teile bleiben im Lager.':'Der Verkauf entfernt die Funktion für alle folgenden Aufträge.')+
    (o.lineId?paragraph('Die Produktionslinie wird getrennt.'):'')+
    group(button('Abbrechen','cancelSale'),button('Jetzt verkaufen · '+mark(valueOf(s,o)),'sell'))+'</section>'
}

function objectPanel(s,o) {
  if(!o||!s.objects.includes(o)) return 'Objekt verkauft.'
  const department=departments[o.type],line=o.lineId&&s.lines.find(l=>l.id===o.lineId)
  const details=department?departmentSheet(s,o):line?lineSheet(s,o,line):
    row(buildables[o.type][0],dateAt(o.age))+row('Zustand',Math.ceil(o.health)+' %')
  const accessBlocked=(line?.state||o.status)==='Zugang fehlt'
  return (!department&&o.buildUntil>s.time?paragraph(workDetails(s,o)):'')+details+
    (o.type==='dock'?choices(['Eingang','Versand','Beides'],o.mode,'dock')+
      paragraph(dockReady(s,o)?'Straße angeschlossen.':'Ziehe eine Straße vom linken Rampenfeld bis zum unteren Straßenrand.'): '')+
    (rescueGear.includes(o.type)?paragraph(actionHelp('construct',o.type))+link('Arbeitsschutz','safety'):'')+
    (o.type==='store'?row('Zusätzlicher Platz','120 Einheiten'):'')+
    lineInfo(s,o)+equipmentDetails(s,o)+machineUpgrades(s,o)+(department?machineLinks(o.type):'')+
    '<hr>'+group(movable(o)&&!accessBlocked?button('Versetzen','relocate',!!s.remodel):'',
      button(buildables[o.type][0]+' verkaufen · '+mark(valueOf(s,o)),'reviewSale',o.type==='buffer'&&rackLoad(s,o)>0))
}

function panelText(id,s) {
  if(isNetworkPanel(id)) return networkPanel(id,s)
  const j=s.job, p=products[s.product]
  if (id.startsWith('trade')) {
    const press=s.presses[+id.slice(-1)]
    return paragraph(press.name+' verkaufen? Der laufende Auftrag benötigt beide Pressen. Das Fundament und vorhandene Teile bleiben erhalten.')+
      button('Jetzt verkaufen · '+mark(pressResale(press)),'tradePress',press.service>0||press.removed)
  }
  if(id.startsWith('table')) return row('Packtisch',+id.slice(-1)+1)+stationStaff(s,3+Number(id.slice(-1)))+
    row('Wartet am Packtisch',s.waiting)+machineUpgrades(s,mainTables(s)[+id.slice(-1)])+
    group(button('Versetzen','relocate',!!s.remodel),link('Materialfluss','production'))
  if (id.startsWith('press')) return pressPanel(s,+id.slice(-1))
  switch(id) {
    case 'cart':
      return comparisonSummary(s)+(canAddDoor(s)&&s.talks?button('Tür und Pausen vergleichen','compareDoor',!!s.remodel):'')+
        (s.cart.stopped?paragraph('„'+workerRemark(s,employee(s,2)||s.workers[0])+'“'):'')+stationStaff(s,2,'Transport')+row('Ladung',s.cart.load+' Paar')+row('Wartezeit',Math.floor((s.cart.waits)*secondsPerDay)+' s')+
        paragraph(s.cart.stopped?'Der Durchgang ist blockiert.':s.cart.handoff?'Teile am Packtisch abladen':s.cart.load?'Unterwegs zum Packtisch':'Unterwegs zu den Pressen')+
        group(button('Durchgang · '+mark(DOOR_COST),'construct:door',s.money<DOOR_COST||s.doors.size===doors.length),button('Pausenbank · 12 M','construct:seat',s.money<12),link('Pausen regeln','shift'))+
        machineUpgrades(s,{type:'cart'})
    case 'district': return districtPanel(s)
    case 'stats': return statsPanel(s)
    case 'production': return productionPanel(s)
    case 'safety': return safetyPanel(s)
    case 'overlays': return viewsPanel(s)
    case 'object': return objectPanel(s,selected)
    case 'lab': return labPanel(s)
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
    case 'prepare': return preparePanel(s)
    case 'exchange': return exchangePanel(s)
    case 'bank': return bankPanel(s)
    case 'paper': return paperPanel(s)
    case 'archive': return s.messages.map(m=>paragraph('<strong>'+dateAt(Math.floor(m.time/MONTH))+'</strong> · '+m.text)).join('')||'Noch keine Meldungen.'
    case 'tax': return paragraph('Wie viel der Einnahmen meldest du am Jahresende? Falsche Angaben können zu Nachzahlungen und einer Geldstrafe führen.')+
      choices([100,90,75,50],s.declaration,'declare',' %')+row('Jahresumsatz',mark(s.revenue))+
      row('Steuer bei vollen Angaben',mark(Math.max(0,s.revenue-s.expenses)*.18))+
      row('Laut Erklärung',mark(Math.max(0,s.revenue*s.declaration/100-s.expenses)*.18))+
      s.taxes.slice(-5).reverse().map(t=>row(t.year,mark(t.declared)+' · offen '+mark(t.hidden))).join('')
    case 'guide': return guidePanel(s)
    case 'mayor': return mayorPanel(s)
    case 'audit': return inspectionPanel(s)
    case 'chats': return chatPanel(s)
    case 'crew': return staffPanel(s)
    case 'shift': return managementLink()+shiftPanel(s)
    case 'hire': return mailPanel(s)
    case 'worker': return workerPanel(s)
    case 'cash': {
      const c=forecastCash(s)
      return firstDelivery(s)+row('Stand heute',mark(s.money))+'<hr>'+row(dateAt(s.month+1),'Fälligkeiten')+
        row('Zahlungseingänge',mark(c.receipts))+row('Löhne',mark(-payroll(s)))+(patentPayroll(s)?row('Patentanwälte',mark(-patentPayroll(s))):'')+
        row('Energie und Unterhalt',mark(-costOfEnergy(s)))+row('Hafen & Umwelt',unitMark(-waterCost(s.water.current,year(s))))+row('Kreditzinsen',mark(-c.interest))+
        row('Tilgung',mark(-c.installment))+row('Steuern und offene Rechnungen',mark(-s.taxesDue-s.liabilities))+
        '<hr>'+row('Voraussichtlich verfügbar',mark(c.next))+paragraph('Vor weiteren Einkäufen und laufenden Aufträgen.')+
        group(link('Kasse','account'),link('Bank','bank'))
    }
    case 'estimate': {
      const o=j||s.orderQueue[0]||s.contracts[s.product]
      const e=orderCost(s,o)
      const b=s.lastBill
      return row(o.name,o.qty+' × '+products[o.product].name)+orderDates(s,o,e)+
        row('Kalkulation bei '+e.months+' Monaten',mark(e.income))+row('Material zum Tagespreis',mark(-e.materials))+
        row('Lohnanteil',mark(-e.labour))+row('Energieanteil',mark(-e.energy))+row('Fracht und Wartung',mark(-e.transport-e.upkeep))+
        row('Vor Zinsen und Steuern',mark(e.net))+
        (b?'<hr>'+row('Letzte Lieferung',b.qty+' Stück')+row('Rechnungsbetrag',mark(b.income))+
          row('Verzugsabzug',mark(Math.max(0,b.penalty)))+row('Eingang',dateAt(b.due))+
          row('Betriebsausgaben seit voriger Lieferung',mark(b.costs)):'')+link('Zahlungskalender','cash')
    }
    case 'order':
      return productSearch()+orderNavigation(s)+(employee(s,7)?'':stationStaff(s,7,'Stapler'))+
        (j?row(j.name,j.qty+' × '+p.name)+orderSteps(s)+problemCard(s)+
        row('Auftragswert',mark(j.qty*j.price))+row('Liefertermin',j.spot?'Offen':dateAt(j.due))+
        (j.internal?'':paragraph(j.spot?'Zahlung bei Abholung.':s.crisis?'Zahlung zwei Monate nach der letzten Lieferung.':'Zahlung im Monat nach der letzten Lieferung.'))+
        group(link('Kalkulation','estimate'),j.spot||j.extended||j.tender?'':button('Frist +3 Monate · Preis −8 %','extend'))+
        (s.vacancies?link('Personal fehlt · '+s.vacancies,'crew'):''):
        paragraph('Alle Stücke verladen. Der nächste Auftrag kann beginnen.')+group(link('Zahlungskalender','cash')))+
        group(link('Materialfluss & Engpässe','production'),button('Produktkatalog','catalog:'+s.product))+
        (j?row('Stückpreis',unitMark(j.price))+row('Wartet am Packtisch',s.waiting)+row('Fertig im Werk',s.packed+s.lift.load)+
        row('Davon auf dem Weg zum Stapler',s.toLift||0)+row('Davon am Stapler',(s.atLift||0)+s.lift.load):'')+
        (s.freight||[]).map(c=>row('Seitentor · Linie '+c.line,c.qty+' × '+products[c.product].name)).join('')+
        reservation(s)+firstDelivery(s)+orderExtras(s)+group(button('Material','followGoal:market'),button('Wagen','find'))+row('Bisher verkauft',s.totalSales+' Stück')+group(link('Statistik','stats'),link('Werkskarte','region'))
    case 'account':
      return row('Verfügbar',unitMark(s.money))+flowPanel(s)+row('Monatliche Löhne',mark(payroll(s)))+row('Energie und Unterhalt',mark(costOfEnergy(s)))+
        group(link('Statistik','stats'),link('Zahlungskalender','cash'),link('Bank','bank'),link('Börse','exchange'),link('Steuern','tax'),link('Prüfbericht','audit'))+'<hr>'+
        s.accounts.map(a=>row('Eingang '+dateAt(a.month),unitMark(a.amount))).join('')+
        s.ledger.slice(0,10).map(a=>row(dateAt(a.month)+' · '+a.reason,flowAmount(a.amount,true))).join('')
    case 'estate': return estatePanel(s)
    case 'office': {
      const {capital,gift,tier}=officeStatus(s),next=officeThresholds[tier],stakes=minorityValue(s)
      const car=directorCar(capital),upgrade=directorCars[directorCars.indexOf(car)+1]
      return identityPanel(s)+button('Versetzen','relocate',!!s.remodel||!!s.visit)+speech(carPortrait(car),'Dienstwagen · '+car.name,car.quote)+
        (upgrade?row('Ab '+mark(upgrade.at),upgrade.name):'')+
        group(...(s.visit?[link('Geschäftsbesuch','visit')]:[button('Auto zeigen','focusCar'),button('Chef aus der Nähe','focusBoss')]),button('Anwesen','focusEstate'),link('Rathaus','mayor'))+magnateProgress(s)+'<hr>'+
        row('Direktion',officeRewards[tier])+row('Werkszaun',fences[fenceGrade(capital)])+
        (!next?paragraph('Im Tresor ist kein Platz mehr.'):next>capital?row('Ab '+mark(next),officeRewards[tier+1]):'')+
        row('Firmenvermögen',mark(capital))+row('Gebundene Werte',mark(s.assetValue))+
        (stakes?row('Beteiligung',unitMark(stakes)):'')+row('Aufträge',s.deliveries)+
        row('Schulden',mark(s.debt))+tributePanel(s,gift)+group(link('Kasse','account'),link('Bank','bank'),link('Börse','exchange'),link('Forschung','lab'))
    }
    case 'welcome': return paragraph(saveWarning)+paragraph('Das Original bleibt bis zur Auswahl geschützt.')+
      group(button('Letzte Automatik','autosave',!readSlot('autosave')),button('Manueller Stand','load',!readSlot('manual')),
        link('Spielstände','clock'),button('Neue Firma','reset'))
    case 'lost': return (s.listing?.dismissed?
      speech(official('bank',false),'Aufsichtsrat','Der Aufsichtsrat entlässt den Chef.')+
        row('Vertrauen','0 / 100')+row('Quartalsergebnis',unitMark(s.listing.last)):
      paragraph('Drei Monate in den roten Zahlen. Die Gläubiger haben das Werk übernommen.'))+
      group(button('Neu beginnen','reset'),link('Spielstände','clock'))
    default:
      const enabled=!hintBook.off
      return group(link('Nächstes Ziel','guide'),button('Einführung starten','hints:tour'),
        button(enabled?'Tipps aus':'Tipps an',enabled?'hints:off':'hints:on'),button('Alle Tipps zurücksetzen','hints:reset'))+
        eventButtons(s)+
        paragraph('Maus über einem Knopf lassen oder ihn auf dem Touchscreen gedrückt halten, um seine Wirkung zu sehen.')+
        paragraph('Dein Ziel ist, stinkreich zu werden. Karl braucht freie Bahn zum Packtisch. Baue einen zweiten Durchgang oder versetze die Pausen.')+
        paragraph('Links findest du die Bauleiste. Unter Werke siehst du die Nachbarn. Mit einer Übernahme kannst du im Fuhrpark eigene Transporte einrichten.')+
        paragraph('Ziehe die Karte oder benutze die Pfeiltasten. Das Mausrad zoomt. Klicke Pressen, Wagen, Lkw oder Büro an.')+
        paragraph('Beim Bauen dreht die Leertaste, sonst pausiert sie. Esc beendet den Bau oder schließt freie Fenster. Wartet jemand auf deine Antwort, bleibt die Uhr stehen.')+
        group(link('Finanzen','account'),link('Forschung','lab'),link('Ansichten','overlays'),link('Werke','region'),link('Vorfertigung','parts'))
  }
}

// On narrow displays keep a single scrollable row above the open window.
function deskWidth() {
  return notificationShelf.hidden||notificationShelf.classList.contains('compact')?
    world.parentElement.clientWidth:notificationShelf.offsetLeft-6
}
function deskTop() {
  return notificationShelf.classList.contains('compact')?notificationShelf.offsetHeight+10:0
}

// Compare adjacent windows while they fit. Never skip a wide one to reveal an unrelated older one.
function arrangeDesk() {
  const wins=[...panels.children],area=world.parentElement
  const key=wins.map(w=>w.id).join(',')+':'+area.clientWidth+':'+area.clientHeight+':'+notificationShelf.hidden
  if(panels.layoutKey===key) return
  panels.layoutKey=key
  panels.querySelector('.desk-nav')?.remove()

  // Keep the construction tools accessible to the left of the newest window.
  const tools=$('#tools')
  let left=tools.offsetLeft+tools.offsetWidth+8,hidden=false
  for(const win of wins) win.style.maxWidth=''
  const [current,previous]=wins.reverse()
  const wasCompact=notificationShelf.classList.contains('compact')
  const compact=!!current&&!notificationShelf.hidden&&left+current.offsetWidth+8>notificationShelf.offsetLeft
  notificationShelf.classList.toggle('compact',compact)
  if(compact&&!wasCompact) notificationShelf.scrollTop=0
  panels.classList.toggle('under-notices',compact)
  const width=deskWidth()

  // Give a wide catalogue or newspaper some flexibility before putting a comparison away.
  if(previous&&width<area.clientWidth&&current.offsetWidth>=580&&!current.style.top) {
    const available=width-left-previous.offsetWidth-17
    if(available>=current.offsetWidth*.88) current.style.maxWidth=available+'px'
  }
  for(const win of wins) {
    hidden||=win!==current&&(!!toolView||current.classList.contains('flow-view')||left+win.offsetWidth+8>width)
    win.classList.toggle('stowed',hidden)
    if(hidden) continue
    const room=width-win.offsetWidth
    if(win.style.top) {
      win.style.left=Math.max(0,Math.min(room,win.offsetLeft))+'px'
      win.style.top=Math.max(deskTop(),Math.min(area.clientHeight-win.offsetHeight,win.offsetTop))+'px'
    } else win.style.left=(room>=left+8?left:Math.max(0,room/2))+'px'
    left=win.offsetLeft+win.offsetWidth+9
  }
  if(!hidden) return

  // Keep the way back in the current window, above the scrolling content.
  const destination=previous.querySelector('.title span').textContent
  const nav=document.createElement('nav')
  nav.className='desk-nav'
  nav.innerHTML=button('<span></span>','back')+button(tr('Alle schließen'),'closeAll')
  nav.querySelector('span').textContent='← '+tr('Zurück')+' · '+destination
  nav.firstElementChild.setAttribute('aria-description',destination)
  current.querySelector('.title').after(nav)
}
function panelIcon(id) {
  const keys={
    chats:'crew',guide:'order',mayor:'bank',production:'plan',component:'plan',water:'lab',rail:'order',catalog:'market',
    exchange:'bank',visit:'order',patents:'lab',estate:'account',volumes:'market',cash:'account',estimate:'order',worker:'crew',hire:'crew',shift:'crew',product:'order',storage:'order',cart:'order',prepare:'order',trade0:'plan',
    trade1:'plan',press0:'plan',press1:'plan',office:'account',stats:'account',tax:'bank',audit:'bank',welcome:'clock',district:'plan',land:'plan',
    help:'paper',archive:'paper',lost:'account',object:'plan',safety:'crew',overlays:'lab',region:'plan',fleet:'order',plant:'plan',tender:'paper',parts:'plan'
  }
  const key=keys[id]||id
  if(key==='plan') return $('#planToggle svg').cloneNode(true)
  const source=document.querySelector('header [data-panel="'+key+'"] canvas')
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
  const route=win.upgradeGoal===undefined?'':upgradePath(state,win.upgradeGoal)
  const reviewing=win.saleTarget&&win.saleTarget===selected&&state.objects.includes(selected)
  const key=win===panels.lastElementChild&&inspectedMachine(state,win)?flowKey():''
  const text=reviewing?saleReview(state,selected):key+route+panelText(win.dataset.kind,state)
  if(text===win.lastText) return
  const content=win.querySelector('.content')
  const focus=content.contains(document.activeElement)?document.activeElement.dataset.action:null
  const search=content.querySelector('.catalog-search input')?.value
  const folds=[...content.querySelectorAll('details[open][data-fold]')].map(el=>el.dataset.fold)
  content.innerHTML=text
  for(const el of content.querySelectorAll('details[data-fold]')) el.open=folds.includes(el.dataset.fold)
  if(win.id==='win-paper') win.querySelector('.title span').textContent=tr(content.querySelector('.folio b')?'Sonderausgabe':'Morgenausgabe')
  const portrait=win.id==='win-office'&&content.querySelector('[data-tribute]')
  if(portrait) portrait.src=assets[portrait.dataset.tribute].src
  translateTree(content)
  if(search&&content.querySelector('.catalog-search input')) updateSearch(content.querySelector('.catalog-search input'),search)
  if(content.querySelector('[data-plan] canvas')) drawBuildSamples(content,state)
  if(win.id==='win-safety') {
    const prior=ctx
    setup(content.querySelector('.brigade-head canvas').getContext('2d'))
    ctx.translate(64,123)
    ctx.scale(1.95,1.95)
    drawSafetyGear('helmet')
    setup(prior)
  }
  win.lastText=text
  if(focus) [...content.querySelectorAll('button')].find(btn=>btn.dataset.action===focus)?.focus({preventScroll:true})
}
