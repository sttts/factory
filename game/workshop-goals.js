'use strict'

// The picture belongs to the workshop, even when the last lesson is about money.
function workshopBanner() {
  return '<div class="workshop-banner"><b>Die erste Werkstatt</b></div>'
}

function workshopProgress(s) {
  return '<section class="workshop-progress">'+workshopBanner()+personalReceipts(s)+'</section>'
}

// The preview and the selected goal use the same live facts. The action group owns every decision.
function workshopPicture(s,goal,step) {
  if(goal.missing) return ''
  const progress=goal.key==='paidStreak'&&['order','review','cash'].includes(step)?workshopProgress(s):''
  let picture=''
  if(step==='flow') picture=workshopFlow(s)
  if(step==='layout') picture=workshopPassage(s)
  if(step==='order') picture=workshopOffer(s)
  if(step==='review') picture=workshopReview(s,goal)
  if(step==='supply'||goal.key==='buying') picture=workshopSupplies(s)
  if(step==='care') picture=workshopService(s)
  if(goal.key==='profit') picture=workshopProfit(s)
  if(!picture&&!progress) return ''
  return '<section class="workshop-picture" data-step="'+(step||goal.key)+'">'+progress+picture+'</section>'
}

// Material is already paid for while the lorry is still outside. Finished and loaded are distinct counts.
function workshopFlow(s) {
  const product=products[s.product],press=activeMachines(s).find(o=>!o.removed)
  const station=press?'<canvas data-goal-machine="'+machineKey(press)+'"></canvas>':toolMark('machines')
  const packed=packedOnLine(s,s.job)
  const stop=(art,label,value)=>'<div>'+art+'<b>'+label+'</b><small>'+value+'</small></div>'
  const truck=businessPicture('shipping:'+shopEra(s),()=>freightTruck(0,0,234,year(s),{n:0}))
  return '<b>Materialweg verfolgen</b><div class="workshop-path">'+
    stop(sampleImage(s.product,true),product.material,s.purchase?.product===s.product?'Unterwegs':'Vorrat')+
    stop(station,'Fertigung',press?.name||buildables[press?.type]?.[0]||'—')+
    stop(sampleImage(s.product,false),'Verpackt',packed+' / '+s.job.qty)+
    stop(truck,'Verladen',s.delivered+' / '+s.job.qty)+'</div>'
}

// A live control has observed the same days. A cached forecast is for the full month only.
function workshopPassage(s) {
  const check=s.passageCheck
  if(check) {
    const days=Math.min(MONTH,Math.floor(s.time-check.time))
    const after=Math.max(0,s.delivered-check.loaded)
    const name=check.action==='door'?'Zweite Tür':'Pausen versetzt'
    const counts=check.control?workshopBars('Abwarten',check.control.delivered-check.loaded,name,after,n=>n+' Stück'):
      row(name,after+' Stück')
    return '<div class="workshop-count">'+row('Verladen',days+' / '+MONTH+' Tage')+meter(100*days/MONTH)+counts+'</div>'
  }
  if(!foundingPassage(s)||s.remodel) return ''
  const quote=openingDoor(s)
  const cost=quote.issue||mark(quote.cost)
  const door='<span data-plan="door"><canvas aria-hidden="true"></canvas></span>'
  const pair=[employee(s,5),employee(s,6)].filter(Boolean)
  const team=pair.length?pair.map(w=>personnelFace(w,s)).join(''):toolMark('safe')
  return '<div class="workshop-choices"><div>'+door+'<b>Zweite Tür</b><strong>'+cost+'</strong>'+
    (quote.issue?'':'<small>Bauzeit · '+countdown(quote.duration)+' s</small>')+
    '</div><div><span>'+team+'</span><b>Pausen versetzen</b><strong>0 M</strong><small>Stimmung kann sinken</small></div></div>'
}

function workshopOffer(s) {
  const id=s.product,order=automaticOrder(s,id)
  const {income,net,minimum,issue}=openingBudget(s,id,order)
  const due=order.spot?'Der Käufer zahlt bei Abholung.':'Lieferfrist · '+dateAt(order.due)
  const quote=row('Kosten · Schätzung',bankMark(bankAmount(income-net)))+row('Marge · Schätzung',profitLabel(net))+
    (issue?'<small class="loss">'+issue+'</small>':minimum<0?row('Fehlbetrag',unitMark(-minimum)):'')
  return '<div class="workshop-offer">'+sampleImage(id,false)+'<div><b>'+order.name+'</b>'+
    '<div>'+order.qty+' × '+products[id].name+'</div><small>'+due+'</small></div></div>'+quote
}

function workshopReview(s,goal) {
  const invoice=workshopInvoice(s)
  if(invoice) return goal.key==='paidStreak'?'':row(invoice.name,'Erwartet im '+dateAt(invoice.month))
  const order=workshopOrder(s)
  const entry=orderEntries(s).find(e=>e.order===order)
  const label=entry.stage==='queued'?'Warteliste':entry.stage==='pickup'?'Wartet auf Abholung':'Noch zu verladen'
  const qty=entry.stage==='pickup'?order.qty:order.qty-entry.done
  return row(label,qty+' × '+products[order.product].name)+meter(100*entry.done/order.qty)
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
