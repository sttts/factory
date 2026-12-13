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
function workerMemory(s,w) {
  const e=s.achievements?.anniversary
  return e?.serial===w.serial?birthdayNote(s,e):''
}
function deskMemory(s) {
  const {thousand,anniversary}=s.achievements||{}
  if(anniversary?.month===s.month&&anniversary.serial===undefined) return birthdayNote(s,anniversary)
  if(thousand?.month===s.month) return '<div class="diary-entry">'+row('Hilde Band',shipmentItem(thousand))+
    paragraph('„Zum tausendsten Stück habe ich eine Null nachbestellt. Für die nächste Rechnung.“')+'</div>'
  return ''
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
  return (anniversary?birthdayNote(s,anniversary):'')+(thousand?thousandNote(thousand):'')+records+
    s.network.plants.map(p=>acquisitionNote(s,p,true)).join('')
}
function memoryColumn(n) {
  if(!n.packingRecord) return ''
  return '<h4>Monatsrekord beim Verpacken</h4>'+paragraph(recordLabel(n.packingRecord))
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

// A note belongs to one pair at one moment, even when the previous record has since been beaten.
function chatMemory(chat) {
  const e=chat.recollection
  if(!e) return ''
  const worker=chat.people.find(w=>w.serial===e.serial)
  if(!worker) return ''
  const line=e.qty?'Beim Rekord haben wir alles eingepackt. Jetzt suchen wir die Urkunde.':
    'Beim ersten Stück haben wir nachgemessen. Jetzt messen sie, wie lange wir dafür brauchen.'
  const label=e.qty?recordLabel(e):dateAt(e.month)+' · '+products[e.product].name
  return '<div class="diary-entry">'+row(properName(worker.name),label)+paragraph('„'+line+'“')+'</div>'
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
