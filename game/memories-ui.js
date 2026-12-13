'use strict'

// Reopening a saved card only displays its original facts. The page never advances a conversation.
function anniversaryLine(e) {
  if(e.serial===undefined) return 'Die kleine Werkstatt von damals passt noch in einen Ordner. Der Schriftverkehr inzwischen nicht mehr.'
  if(e.memory==='door') return 'In der kleinen Werkstatt kam dann die zweite Tür. Ich musste zum ersten Mal eine Geschichte abkürzen.'
  if(e.memory==='stagger') return 'Damals in der kleinen Werkstatt haben Sie die Pausen versetzt. Die Pointe kam eine Schicht später.'
  if(e.memory==='invoice') return 'Damals in der kleinen Werkstatt bekam unsere erste Rechnung einen eigenen Stuhl.'
  if(e.memory==='product') return 'In der kleinen Werkstatt durfte jeder das erste Stück anfassen. Danach haben wir es noch mal poliert.'
  return 'Vor zwanzig Jahren konnte ich in der kleinen Werkstatt vom Platz aus allen guten Morgen sagen.'
}
function birthdayNote(s,e) {
  const first=s.achievements?.[e.memory]
  const item=first?dateAt(first.month)+' · '+(e.memory==='door'?'Zweite Tür':e.memory==='stagger'?'Pausen versetzen':
    [products[first.product].name,modelLabel(first.modelKey),first.customer].filter(Boolean).join(' · ')):''
  return '<div class="diary-entry">'+row('20 Jahre Stammwerk',dateAt(e.month))+
    (e.name?row(properName(e.name),'Eintritt · '+dateAt(e.joined)):row('Hilde Band',properName(e.companyName)))+
    paragraph('„'+anniversaryLine(e)+'“')+(item?'<small>'+item+'</small>':'')+'</div>'
}
function thousandNote(e) {
  const detail=[shipmentItem(e),modelLabel(e.modelKey),e.customer,e.name].filter(Boolean).join(' · ')
  return '<div class="diary-entry">'+row('Verkaufsstück Nr. 1.000',dateAt(e.month))+
    row('Stammwerk',properName(e.companyName))+paragraph(detail)+
    paragraph('„Das Band fürs tausendste Stück ist da. Wer hat den Laster schon weggeschickt?“')+'</div>'
}

// The front desk shows one current line. The chronicle keeps the scene even if the player missed it.
const runLines={
  sample:'Das erste Stück ist fertig. Wo liegt der Stempel »Schon immer so gemacht«?',
  first:'Ich habe vorsichtshalber »Einzelstück« draufgeschrieben. Wie viele kommen noch?',
  spot:'Noch bevor ich die Rechnung ins Schaufenster stellen konnte, hat der Kunde sie bezahlt.',
  sold:'Die Rechnung ist ausgestellt. Im Schaufenster hätte ich noch Platz.',
  paid:'Das Geld ist da. Die Rechnung darf jetzt aus dem Schaufenster.',
  loss:'Der Gewinn stand mit Bleistift im Angebot. Ich habe ihn gerade wegradiert.',
  recovery:'Diesmal schreibe ich den Gewinn mit Tinte. Den Radiergummi behalte ich.',
  supplier:'Sie hätten auch einfach nach Mengenrabatt fragen können.',
  arrival:'Die erste Lieferung aus dem eigenen Haus. Der Fahrer möchte wissen, wo hier zu Hause ist.'
}
const runHeadlines={
  loss:'Gewinn spurlos verschwunden. Ein Radiergummi wird vernommen.',
  recovery:'Gewinn wieder da. Der Radiergummi hat ein Alibi.',
  paid:'Schaufenster wieder frei. Die Bank bestätigt den Umzug.',
  arrival:'Neuer Konzern meldet kurzen Dienstweg. Der Fahrer beantragt Kilometergeld.'
}
function runCard(s,key) {
  const notes=s.runNotes,e=notes[key]
  const source=key==='supplier'||key==='arrival'
  const speaker=key==='sample'?e.name||tr('Packtisch'):key==='supplier'?e.owner:tr('Hilde Band')
  let detail=source?products[e.product].material:products[e.product].name
  if(key==='sample') detail=products[e.from].name+' → '+detail
  if(source) detail=notes.supplier.firm+' · '+detail
  if(e.qty) detail+=' · '+e.qty+' Stück'
  if(e.margin!==undefined) detail+=' · '+unitMark(e.margin)
  if(key==='sold'||key==='paid') detail+=' · '+notes.sold.customer+' · '+unitMark(notes.sold.amount)
  const line=key==='paid'&&notes.sold.time===e.time?runLines.spot:runLines[key]
  return '<div class="diary-entry" data-run="'+key+'">'+row(properName(speaker),dateAt(e.month))+
    paragraph(detail)+paragraph('„'+line+'“')+'</div>'
}
function runArchive(s) {
  if(!s.runNotes) return ''
  const keys=Object.keys(s.runNotes).sort((a,b)=>s.runNotes[b].time-s.runNotes[a].time)
  return '<details data-fold="run"><summary>Aus dem Werk</summary>'+keys.map(k=>runCard(s,k)).join('')+'</details>'
}

function workerMemory(s,w) {
  const e=s.achievements?.anniversary
  if(e?.serial===w.serial) return birthdayNote(s,e)
  return w.serial===s.runNotes?.sample?.serial&&w.serial!==undefined?runCard(s,'sample'):''
}
function deskMemory(s) {
  const {thousand,anniversary}=s.achievements||{}
  if(anniversary?.month===s.month&&anniversary.serial===undefined) return birthdayNote(s,anniversary)
  if(thousand?.month===s.month) return '<div class="diary-entry">'+row('Hilde Band',shipmentItem(thousand))+
    paragraph('„Zum tausendsten Stück habe ich eine Null nachbestellt. Für die nächste Rechnung.“')+'</div>'
  const key=s.runNotes&&['loss','recovery','paid','sold','arrival'].filter(k=>s.runNotes[k]?.month===s.month)
    .sort((a,b)=>s.runNotes[b].time-s.runNotes[a].time)[0]
  return key?runCard(s,key):''
}

// The deal is dated, including the split on the day control passed. A subsequent purchase must not rewrite the quote.
function acquisitionNote(s,p,archive=false) {
  const e=p.changeover
  if(!e||!p.owned||e.office!==rivalOffice(p)) return ''
  const site=siteFor(p)
  const labour=e.labour==='source'?
    'Für unseren ersten Auftrag brauchten wir das Material. Jetzt haben wir das Werk dazu.':
    e.labour==='supply'?'Früher haben wir beim Lieferanten angerufen. Jetzt heißt das Hausgespräch.':
    'Die Schildermalerei wollte wissen, wie viel Platz sie für den nächsten Kauf lassen soll.'
  const rival=e.rival==='all'?'Jetzt gehört Ihnen sogar der Punkt hinter dem Firmennamen.':
    'Bei der Abstimmung reicht jetzt ein Stuhl. Für die Dividende brauchen Sie noch mehrere.'
  const body=row(properName(e.companyName),dateAt(e.month))+
    row('Übernahme',siteOutput(site))+
    (s.runNotes?.supplier?.site===p.id&&!archive?runCard(s,'supplier'):'')+
    (e.name&&e.labour?paragraph(properName(e.name)+' · „'+labour+'“'):'')+
    (e.neighbour&&e.rival?paragraph(properName(e.neighbour)+' · „'+rival+'“'):'')
  const title='Übernahme · '+e.firm+' · '+e.shares+' %'
  if(archive||e.month!==s.month) return '<details data-fold="takeover-'+p.id+'"><summary>'+title+'</summary>'+body+'</details>'
  return '<div class="diary-entry"><b>'+title+'</b>'+body+'</div>'
}

function memoryArchive(s) {
  const {anniversary,thousand}=s.achievements||{}
  const best=Object.values(s.packingBook?.best||{}).filter(e=>e.previous).sort((a,b)=>b.month-a.month)
  const records=best.length?'<details data-fold="packing"><summary>Monatsrekord beim Verpacken</summary>'+
    best.map(e=>paragraph(recordLabel(e))).join('')+'</details>':''
  return (anniversary?birthdayNote(s,anniversary):'')+(thousand?thousandNote(thousand):'')+records+runArchive(s)+
    s.network.plants.map(p=>acquisitionNote(s,p,true)).join('')
}
function memoryColumn(n,s) {
  const event=s?.runNotes?.[n.runColumn]
  const item=event&&(n.runColumn==='arrival'?s.runNotes.supplier.firm:products[event.product].name)
  const column=item?'<h4>'+item+'</h4>'+paragraph(runHeadlines[n.runColumn]):''
  return column+(n.packingRecord?'<h4>Monatsrekord beim Verpacken</h4>'+paragraph(recordLabel(n.packingRecord)):'')
}
function memoryAdvert(s,n) {
  const first=n.firstAd&&s.achievements?.invoice,record=n.recordAd
  if(!first&&!record) return ''
  const item=first?[dateAt(first.month),products[first.product].name,modelLabel(first.modelKey)].filter(Boolean).join(' · '):
    [dateAt(record.month),products[record.product].name,record.qty+' Stück'].join(' · ')
  const line=first?'Vor einem Jahr schrieben wir die erste Rechnung. Weitere gern auf Ihren Namen.':
    'So viel in einem Monat. Für Einzelstücke teilen wir gern durch die Stückzahl.'
  return '<div class="advert"><small>ANZEIGE</small>'+companyLabel(n.identity)+paragraph(item)+line+'</div>'
}

// The former host comes to our desk. No payment or compulsory pause when opening the letter.
function appointmentRequest(s) {
  const p=pactCaller(s)
  if(!p) return ''
  const site=siteFor(p),card=rivalContact(s,p)
  const action=cmd=>'appointment:'+cmd+':'+card.office
  const offer=card.met?
    row('Lieferpakt',products[pactMaterial(p)].material)+
    paragraph('Ein Jahr lang 10 % Rabatt im Vertrieb. Der Partner bietet bei Grundstücken nicht gegen dich.')+
    row('Verfügbar',unitMark(s.money)):''
  const line=holding(p)>=10?'Ihre Anteile haben einen freien Termin in meinem Kalender gefunden.':
    'Bei Ihrem Aufstieg bin ich wohl jetzt im Vorzimmer an der Reihe.'
  return '<section class="diary-entry">'+row('Bittet um einen Termin',site.name)+
    row('Aus dem Terminkalender',dateAt(visitRecord(s,p,'refusals'))+' · '+holding(p)+' %')+
    speech('<img class="manager" src="'+portrait(site.look,site.look)+'" alt="">',site.owner,line)+offer+
    group(card.met?button('Lieferpakt · 15 M',action('agree'),s.money<15):button('Hereinbitten',action('meet')),
      button('Absagen',action('decline')))+'</section>'
}
