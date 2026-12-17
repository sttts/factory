'use strict'

// The picture belongs to the workshop, even when the last lesson is about money.
function workshopBanner() {
  return '<div class="workshop-banner"><b>Die erste Werkstatt</b></div>'
}

function workshopProgress(s) {
  return '<section class="workshop-progress">'+workshopBanner()+personalReceipts(s)+'</section>'
}

// A different next action never changes the picture of a pinned goal.
function workshopPicture(s,goal,quote) {
  if(goal.missing) return ''
  const lesson=goal.step||goal.key
  let picture
  switch(lesson) {
    case 'flow':picture=workshopFlow(s);break
    case 'layout':picture=workshopPassage(s,quote,goalCaption(goal));break
    case 'order':picture=workshopOffer(s);break
    case 'supply':picture=workshopSupplies(s);break
    case 'care':picture=workshopService(s);break
    case 'paidStreak':picture=workshopProgress(s)+workshopReview(s);break
    case 'profit':picture=workshopProfit(s);break
    case 'buying':picture=workshopPurchases(s);break
  }
  return picture?'<section class="workshop-picture" data-step="'+lesson+'">'+picture+'</section>':''
}

function workshopTruck(s) {
  return businessPicture('shipping:'+shopEra(s),()=>freightTruck(0,0,234,year(s),{n:0}))
}

// Material is already paid for while the lorry is still outside. Finished and loaded are distinct counts.
function workshopFlow(s) {
  const product=products[s.product],press=activeMachines(s).find(o=>!o.removed)
  const station=press?'<canvas data-goal-machine="'+machineKey(press)+'"></canvas>':toolMark('machines')
  const packed=packedOnLine(s,s.job)
  const stop=(art,label,value)=>'<div>'+art+'<b>'+label+'</b><small>'+value+'</small></div>'
  return '<b>'+s.job.qty+' × '+product.name+'</b><div class="workshop-path">'+
    stop(sampleImage(s.product,true),product.material,s.purchase?.product===s.product?'Unterwegs':'Vorrat')+
    stop(station,'Fertigung',press?.name||buildables[press?.type]?.[0]||'—')+
    stop(sampleImage(s.product,false),'Verpackt',packed+' / '+s.job.qty)+
    stop(workshopTruck(s),'Verladen',s.delivered+' / '+s.job.qty)+'</div>'
}

// The two ticks describe the physical crossing and the shift plan, regardless of the trial result.
function workshopPassage(s,quote,caption) {
  if(!openingCrossing(s)) return ''
  const door='<span data-plan="door"><canvas aria-hidden="true"></canvas></span>'
  const pair=[employee(s,5),employee(s,6)].filter(Boolean)
  const team=pair.length?pair.map(w=>personnelFace(w,s)).join(''):toolMark('safe')
  const built=openDoorCount(s)>1
  const tick='<i>✓</i>'
  const cost=quote?(quote.issue||mark(quote.cost)):''
  const time=quote&&!quote.issue?'<small>Bauzeit · '+countdown(quote.duration)+' s</small>':''
  const pending=s.doorWork?.length?countdown(s.doorWork[0].buildUntil-s.time)+' s':cost
  return '<b>'+caption+'</b><div class="workshop-choices">'+
    '<div>'+door+'<b>Zweite Tür</b><strong>'+(built?tick:pending)+'</strong>'+time+'</div>'+
    '<div><span>'+team+'</span><b>Pausen versetzen</b><strong>'+(s.talks?'0 M':tick)+'</strong>'+
    (s.talks?'<small>Stimmung kann sinken</small>':'')+'</div></div>'
}

// A live control has observed the same days. A cached forecast is for the full month only.
function workshopComparison(s) {
  const check=s.passageCheck
  if(!check) return ''
  const days=Math.min(MONTH,Math.floor(s.time-check.time))
  const after=Math.max(0,s.delivered-check.loaded)
  const name=check.action==='door'?'Zweite Tür':'Pausen versetzt'
  const counts=check.control?workshopBars('Abwarten',check.control.delivered-check.loaded,name,after,n=>n+' Stück'):
    row(name,after+' Stück')
  return panelFold('passage-trial','Probelauf','<div class="workshop-count">'+row('Verladen',days+' / '+MONTH+' Tage')+
    meter(100*days/MONTH)+counts+'</div>')
}

function workshopQuote(cost,margin) {
  return row('Kosten · Schätzung',bankMark(cost))+row('Marge · Schätzung',profitLabel(margin))
}

function workshopOffer(s) {
  const id=s.product,order=automaticOrder(s,id)
  const {income,net,minimum,issue}=openingBudget(s,id,order)
  const due=order.spot?'Der Käufer zahlt bei Abholung.':'Lieferfrist · '+dateAt(order.due)
  const quote=workshopQuote(bankAmount(income-net),net)+
    (issue?'<small class="loss">'+issue+'</small>':minimum<0?row('Fehlbetrag',unitMark(-minimum)):'')
  return '<div class="workshop-offer">'+sampleImage(id,false)+'<div><b>'+order.name+'</b>'+
    '<div>'+order.qty+' × '+products[id].name+'</div><small>'+due+'</small></div></div>'+quote
}

// The parts buyer and mechanic can check the current job without seeing a second goal.
function workshopEstimate(s) {
  const order=workshopOrder(s)
  if(!order) return ''
  const {qty,cost,margin}=receiptFigures(order)
  const totals=cost==null?'':workshopQuote(cost/100,margin/100)
  return panelFold('own-payments','Abrechnung zeigen',row(order.name,qty+' × '+products[order.product].name)+totals)
}

function workshopReview(s) {
  const entry=orderEntries(s).find(e=>personalOrder(e.order))
  if(!entry||workshopInvoice(s)) return ''
  const {order}=entry
  const label=entry.stage==='queued'?'Warteliste':entry.stage==='pickup'?'Wartet auf Abholung':'Noch zu verladen'
  const qty=entry.stage==='pickup'?order.qty:order.qty-entry.done
  return row(label,qty+' × '+products[order.product].name)+meter(100*entry.done/order.qty)
}

// The purchasing challenge measures received loads, independently of today's supplier quote.
function workshopPurchases(s) {
  const received=s.purchasesLearned||0
  return '<div class="workshop-stock">'+workshopTruck(s)+'<div><b>Wareneingang</b>'+meter(100*received/3)+'</div></div>'
}

// Compare the same affordable basket at each supplier. The notch is the point at which stock runs out.
function workshopSupplies(s) {
  const id=s.product,stock=stockForecast(s,id)
  const {missing,pending}=purchaseWindow(s,stock)
  const next=stockLocations(s,stock).inbound
  const values=[['Vorrat',stock.qty],['Unterwegs',next],['Fehlt',missing||pending]]
  const material='<div class="workshop-stock">'+sampleImage(id,true)+'<div><b>'+products[id].material+'</b>'+
    '<div>'+values.map(([label,n])=>'<span>'+label+' <b>'+n+'</b></span>').join('')+'</div></div></div>'
  const quotes=materialQuotes(s,id)
  if(!quotes) return material
  const {rows,cover,qty}=quotes
  const longest=Math.max(cover,...rows.map(q=>motionSeconds(q.days)))
  const scale=seconds=>100*seconds/longest+'%'
  const vendors=rows.map(({name,cost,days,late,usable,vendor})=>{
    const text=vendor===s.embargo?'Lieferant gesperrt':!usable?'Zu wenig Geld':late?'Lieferlücke':''
    const clock='<span class="workshop-track" aria-hidden="true" style="--limit:'+scale(cover)+'">'+
      '<i style="width:'+scale(motionSeconds(days))+'"></i></span>'
    return '<div class="workshop-vendor'+(text?' delayed':'')+'"><b>'+name+'</b>'+clock+
      '<span>'+days+' Tage</span><strong>'+mark(cost)+'</strong>'+(text?'<small>'+text+'</small>':'')+'</div>'
  }).join('')
  const lead=deskDays(Math.round(cover*10/secondsPerDay)*secondsPerDay/10)
  const amount=qty<missing?'Jetzt bestellbar · '+qty:qty+' × '+products[id].material
  return material+row(amount,'Vorratsdauer · '+lead)+vendors
}

function workshopService(s) {
  const o=workshopDrive(s)
  const time=motionSeconds(serviceDuration(deviceActive(s,'spares')))
  return '<div class="workshop-service"><canvas data-goal-machine="'+machineKey(o)+'"></canvas>'+
    '<div><b>'+(o.name||buildables[o.type][0])+'</b>'+row('Zustand',Math.ceil(o.health)+' %')+meter(o.health)+
    row('Wartung',mark(SERVICE_COST)+' · '+time+' s · 1×')+'</div></div>'
}

// Compare like units at the same scale. The chosen goal's score already shows the difference.
function workshopBars(a,left,b,right,format) {
  const max=Math.max(1,left,right)
  const bar=(label,value)=>'<div><span>'+label+'</span><i style="width:'+100*value/max+'%"></i><b>'+format(value)+'</b></div>'
  return '<div class="workshop-bars">'+bar(a,left)+bar(b,right)+'</div>'
}

function workshopProfit(s) {
  const {income,expenses}=s.runningMonth||{income:0,expenses:0}
  return '<b>Gewinn vor Steuern · '+dateAt(s.month)+'</b>'+workshopBars('Einnahmen',income,'Ausgaben',expenses,bankMark)
}
