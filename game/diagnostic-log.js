'use strict'

// The report follows game time. Neither pausing nor changing speed adds waiting time.
function logTime(time,t=String) {
  return t(dateAt(Math.floor(time/MONTH)))+' '+t('Tag '+(Math.floor(time)%MONTH+1))+' · '+motionSeconds(time).toFixed(1)+'s'
}
function logWorker(s,post) {
  const w=employee(s,post)
  if(!w) return 'unbesetzt'
  const a=w.agent
  const task=w.onDuty===false?'Schichtfrei':a?.task||'ohne Laufauftrag'
  const jam=a&&motionSeconds(a.wait)>=2&&!atStation(a)
  return '#'+w.serial+' '+w.name+' · '+task+(jam?' · wartet auf freien Weg':'')
}
function logPosition(s,post) {
  const a=employee(s,post)?.agent
  if(a?.targetX==null) return ''
  return ' ('+a.x+','+a.y+' → '+a.targetX+','+a.targetY+', wartet '+motionSeconds(a.wait||0).toFixed(1)+'s)'
}

// Incoming and staged blanks are already included in stock. Other lines can reserve some of the remainder.
function logInventory(s) {
  const qty=s.stock[s.product],ramp=s.receipt?.product===s.product?s.receipt.qty:0
  const available=availableBlanks(s,s.product)
  const input=s.feeder.product===s.product?s.feeder.qty:0
  return [qty,ramp,Math.max(0,available-input),input,qty-ramp-available].join('/')
}
function logDelivery(s) {
  const orders=supplierPurchases(s)
  if(!orders.length) return 'Keine Bestellung unterwegs'
  return orders.map(p=>{
    const buyer=p.automatic===undefined?'':p.automatic?'automatisch · ':'manuell · '
    return buyer+vendors[p.vendor??s.vendor]+' · '+deliveryCargo(p)+' · '+
      (p.arrives<=s.time?'Ankunft fällig, noch nicht angenommen':'erwartet '+logTime(p.arrives))
  }).join(' / ')
}
function logBusinessState(s) {
  if(s.lost) return s.listing?.dismissed?'Abberufung':'Insolvenz'
  return s.incident?.kind||(s.strike?'Streik':'keine Störung')
}

// Store changes only. The last entry for each subject doubles as the baseline after a reload.
function observeFactoryLog(s) {
  const entries=s.diagnosticLog??=[]
  const note=(subject,text,post)=>{
    const value=text.replace(/[<>"'\r\n]/g,' ').slice(0,160)
    if(entries.findLast(row=>row[1]===subject)?.[2]===value) return
    const load=s.runout?products[s.runout.product].name+' · '+s.runout.delivered:s.delivered
    const detail=(post?logPosition(s,post):'')+' · '+logInventory(s)+' · '+load+' verladen'
    entries.push([Math.floor(s.time*100)/100,subject,value,detail])
    if(entries.length>factoryLogLimit) entries.shift()
  }
  const job=s.job
  note('Auftrag',job?job.qty+' × '+products[s.product].name+' bis '+dateAt(job.due):'Kein Auftrag')
  const queued=s.orderQueue[0]
  const source=queued?.source==='hilde'?'Hilde':queued?.source==='manual'?'manuell':'vorgemerkt'
  note('Folgeauftrag',queued?queued.qty+' × '+products[queued.product].name+' · '+source:
    s.autoOrder?'Vertrieb automatisch · offen':'Vertrieb manuell · offen')
  note('Lkw',logDelivery(s))
  note('Anlieferung',logWorker(s,8)+(s.receipt?' · '+deliveryCargo(s.receipt)+' an der Rampe':''),8)
  note('Lager',logWorker(s,5)+(s.restock?' · Nachschub unterwegs':'')+(stockArea(s).buildUntil>s.time?' · Umbau':''),5)
  for(const [i,p] of activeStations(s).entries()) note('Station '+(i+1),p.name+' · '+p.state)
  note('Transport',s.deliveries+' Lieferungen · '+(blockedTransfer(s)?.[1]||'frei'))
  note('Betrieb',logBusinessState(s))
}

// Reconstruct the cash path from the book in cents, even when 120 postings cover less than a month.
function logCashMonths(s,t) {
  const rows=[]
  let balance=Math.round(s.money*100)
  for(const sheet of s.cashBook?.months||[]) {
    if(sheet.month<s.month-5) break
    const groups=new Map()
    let net=0
    for(const item of sheet.items) {
      const label=cashKinds[item.kind][1]
      for(const [,value] of item.days) {
        groups.set(label,(groups.get(label)||0)+value)
        net+=value
      }
    }
    const detail=Array.from(groups,([label,value])=>t(label)+' '+t(unitMark(value/100)))
    const partial=s.cashBook.since>sheet.month*MONTH?' ('+t('ab Protokollbeginn')+')':''
    rows.push(t(dateAt(sheet.month))+partial+' · '+t(unitMark((balance-net)/100))+' → '+t(unitMark(balance/100))+' · '+detail.join(', '))
    balance-=net
  }
  return rows.reverse()
}

// Export a small allow-list of operational data, never the save, player identity or browser storage.
function factoryReport(s,t=typeof tr==='function'?tr:String) {
  const bill=bankBill(s)
  const advert=globalThis.paperAdReport?.(s)
  const stops=Array.from(productionStops(s),([stage,reason])=>t(stages[stage].name)+' · '+t(reason))
  const money=n=>t(unitMark(n))
  const inventory=t('Gesamt/Rampe/Lager/Eingang/Reserviert')
  const shipment=(lot,loaded=lot.delivered)=>t(loaded+' / '+lot.qty+' verladen bis '+dateAt(lot.due))
  const field=(name,value)=>t(name)+' '+value
  const row=(...values)=>values.join(' · ')

  // Coordinate pairs in old traces use commas even when the locale treats them as decimal points.
  const position=text=>text.replace(', wartet ', ', '+t('wartet')+' ')
  const trace=([time,key,value,detail])=>{
    const [where,...counts]=detail.split(' · ')
    return row(logTime(time,t),t(key),t(value)+position(where),...counts.map(t))
  }

  const lines=[
    row('Factory Tycoon Deluxe',t('Diagnose 1'),field('Spielstand','v'+saveVersion),logTime(s.time,t)),
    row(t(logBusinessState(s)),field('Kasse',money(s.money)),field('Schulden',money(s.debt)),
      field('Dispo',money(s.overdraft.used)+' / '+money(s.overdraft.limit))),
    row(field('Monatsabschluss im Minus seit',s.unpaidSince==null?'–':t(dateAt(s.unpaidSince))),field('versäumte Raten',s.missed)),
    row(field('Nächste Rate',money(bill.installment))+' + '+field('Zinsen',money(bill.interest)),
      field('offene Forderungen',money(invoiceTotal(s.accounts)))),
    ...s.accounts.map(a=>'  '+row(t(dateAt(a.month)),money(a.amount))),
    ...(advert?['',t(advert)]:[]),
    '', row(t('Stammwerk'),t(products[s.product].name),s.job?shipment(s.job,s.delivered):t('Kein Auftrag')),
    ...(s.runout?[row(t('Versand'),t(products[s.runout.product].name),shipment(s.runout))]:[]),
    row(field('Material',t(products[s.product].material)),inventory+' = '+logInventory(s)),
    row(field('Eingangsziel',feederTarget(s)),field('Steuerung',t(productionModes[s.productionMode||'push'])),t(logDelivery(s))),
    row(field('Einkauf',t(s.autoBuy?'automatisch':'manuell')),t(vendors[s.vendor])+(s.vendor===s.embargo?' '+t('gesperrt'):'')),
    ...[8,5].map(post=>field(duties[post],t(logWorker(s,post))+position(logPosition(s,post)))),
    ...activeStations(s).map(p=>row(t(p.name),t(p.state),t(p.made+' gefertigt'),field('Ausgabe',p.buffer),field('Zustand',Math.round(p.health)+' %'))),
    ...(s.partLoads||[]).map(b=>t(partLabel(b))+' → '+t(loadDestination(s,b.to))+' · '+t(readyQty(b)+' bereit')+
      (b.carrying?' · '+t(b.carrying+(b.parked?' wartet auf Abholung':' unterwegs')):'')),
    row(field('Teilewagen',mainTransit(s)),field('am Packtisch',s.waiting),field('verpackt',s.packed),field('Stapler',s.lift.load)),
    ...stops,
    ...s.lines.map(l=>row(t('Linie '+l.id),t(products[l.product].name),t(l.state))),
    '', row(t('Materialfluss'),t('Änderungen bei 1× in Sekunden'),inventory),
    ...(s.diagnosticLog?.length?s.diagnosticLog.map(trace):[t('Noch keine Beobachtungen.')]),
    '', t('Kassenentwicklung · letzte sechs Monate mit laufendem Monat'),...logCashMonths(s,t),
    '', t('Letzte Buchungen · Betrag und Kontostand'),
    ...s.ledger.slice().reverse().map(e=>(e.time==null?t(dateAt(e.month)):logTime(e.time,t))+' · '+t(e.reason)+' · '+money(e.amount)+
      (e.balance==null?'':' → '+money(e.balance)))
  ]
  return lines.join('\n')
}
