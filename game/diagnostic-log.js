'use strict'

// The report follows game time. Neither pausing nor changing speed adds waiting time.
function logTime(t) {
  return dateAt(Math.floor(t/MONTH))+' Tag '+(Math.floor(t)%MONTH+1)+' · '+motionSeconds(t).toFixed(1)+'s'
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
  const p=s.purchase
  if(!p) return 'Keine Bestellung unterwegs'
  const buyer=p.automatic===undefined?'':p.automatic?'automatisch · ':'manuell · '
  return buyer+vendors[p.vendor??s.vendor]+' · '+p.qty+' × '+products[p.product].material+' · '+
    (p.arrives<=s.time?'Ankunft fällig, noch nicht angenommen':'erwartet '+logTime(p.arrives))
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
  note('Anlieferung',logWorker(s,8)+(s.receipt?' · '+s.receipt.qty+' × '+products[s.receipt.product].material+' an der Rampe':''),8)
  note('Lager',logWorker(s,5)+(s.restock?' · Nachschub unterwegs':'')+(stockArea(s).buildUntil>s.time?' · Umbau':''),5)
  for(const [i,p] of activeStations(s).entries()) note('Station '+(i+1),p.name+' · '+p.state)
  note('Transport',s.deliveries+' Lieferungen · '+(blockedTransfer(s)?.[1]||'frei'))
  note('Betrieb',logBusinessState(s))
}

// Reconstruct the cash path from the book in cents, even when 120 postings cover less than a month.
function logCashMonths(s) {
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
    const detail=Array.from(groups,([label,value])=>label+' '+unitMark(value/100))
    const partial=s.cashBook.since>sheet.month*MONTH?' (ab Protokollbeginn)':''
    rows.push(dateAt(sheet.month)+partial+' · '+unitMark((balance-net)/100)+' → '+unitMark(balance/100)+' · '+detail.join(', '))
    balance-=net
  }
  return rows.reverse()
}

// Export a small allow-list of operational data, never the save, player identity or browser storage.
function factoryReport(s) {
  const bill=bankBill(s)
  const advert=globalThis.paperAdReport?.(s)
  const stops=Array.from(productionStops(s),([stage,reason])=>stages[stage].name+' · '+reason)
  const lines=[
    'Factory Tycoon Deluxe · Diagnose 1 · Spielstand v'+saveVersion+' · '+logTime(s.time),
    logBusinessState(s)+' · Kasse '+unitMark(s.money)+' · Schulden '+unitMark(s.debt)+' · Dispo '+unitMark(s.overdraft.used)+' / '+unitMark(s.overdraft.limit),
    'Monatsabschluss im Minus seit '+(s.unpaidSince==null?'–':dateAt(s.unpaidSince))+' · versäumte Raten '+s.missed,
    'Nächste Rate '+unitMark(bill.installment)+' + Zinsen '+unitMark(bill.interest)+' · offene Forderungen '+unitMark(invoiceTotal(s.accounts)),
    ...s.accounts.map(a=>'  '+dateAt(a.month)+' · '+unitMark(a.amount)),
    ...(advert?['',advert]:[]),
    '', 'Stammwerk · '+products[s.product].name+' · '+(s.job?s.delivered+' / '+s.job.qty+' verladen bis '+dateAt(s.job.due):'Kein Auftrag'),
    ...(s.runout?['Versand · '+products[s.runout.product].name+' · '+s.runout.delivered+' / '+s.runout.qty+
      ' verladen bis '+dateAt(s.runout.due)]:[]),
    'Material '+products[s.product].material+' · Gesamt/Rampe/Lager/Eingang/Reserviert = '+logInventory(s),
    'Eingangsziel '+feederTarget(s)+' · Steuerung '+productionModes[s.productionMode||'push']+' · '+logDelivery(s),
    'Einkauf '+(s.autoBuy?'automatisch':'manuell')+' · '+vendors[s.vendor]+(s.vendor===s.embargo?' gesperrt':''),
    ...[8,5].map(post=>duties[post]+' '+logWorker(s,post)+logPosition(s,post)),
    ...activeStations(s).map(p=>p.name+' · '+p.state+' · '+p.made+' gefertigt · Ausgabe '+p.buffer+' · Zustand '+Math.round(p.health)+' %'),
    ...(s.partLoads||[]).map(b=>partLabel(b)+' → '+loadDestination(s,b.to)+' · '+readyQty(b)+' bereit'+
      (b.carrying?' · '+b.carrying+(b.parked?' wartet auf Abholung':' unterwegs'):'')),
    'Teilewagen '+mainTransit(s)+' · am Packtisch '+s.waiting+' · verpackt '+s.packed+' · Stapler '+s.lift.load,
    ...stops,
    ...s.lines.map(l=>'Linie '+l.id+' · '+products[l.product].name+' · '+l.state),
    '', 'Materialfluss · Änderungen bei 1× in Sekunden · Gesamt/Rampe/Lager/Eingang/Reserviert',
    ...(s.diagnosticLog?.length?s.diagnosticLog.map(([t,key,value,detail])=>logTime(t)+' · '+key+' · '+value+detail):['Noch keine Beobachtungen.']),
    '', 'Kassenentwicklung · letzte sechs Monate mit laufendem Monat',...logCashMonths(s),
    '', 'Letzte Buchungen · Betrag und Kontostand',
    ...s.ledger.slice().reverse().map(e=>(e.time==null?dateAt(e.month):logTime(e.time))+' · '+e.reason+' · '+unitMark(e.amount)+
      (e.balance==null?'':' → '+unitMark(e.balance)))
  ]
  return lines.join('\n')
}
