'use strict'

// Legacy orders lack a signing day. Their deadline is exact, with the original quoted term as the scale.
function orderSince(job) {
  if(Number.isFinite(job.since)) return job.since
  if(Number.isFinite(job.accepted)) return job.accepted*MONTH
  const term=contractMonths(job.qty,job.product)+(job.extended?3:0)
  return Math.max(0,job.due-term)*MONTH
}

// Measure loaded trucks against the actual route, including the initial loading stop.
function deliveryClock(trip) {
  const {from,to,type,leg,offset,wait}=trip
  const path=trip.returning?itinerary(to,from):itinerary(from,to)
  let distance=0,covered=offset
  for(let i=0;i<path.length-1;i++) {
    const length=Math.abs(path[i][0]-path[i+1][0])+Math.abs(path[i][1]-path[i+1][1])
    distance+=length
    if(i<leg) covered+=length
  }
  const left=Math.max(0,wait)+(distance-covered)/vehicles[type].speed
  return {left,duration:loadingSeconds+distance/vehicles[type].speed}
}

function dealTiming(s,end,start) {
  if(end==null) return {left:null,duration:null}
  const left=motionSeconds(Math.max(0,end-s.time))
  return {left,duration:Math.max(left,motionSeconds(end-start))}
}

// Quote validity ends at the next market refresh. The delivery deadline is a separate clock.
function monthWindow(month,count=1) {
  return {start:month*MONTH,end:(month+count)*MONTH}
}

// Each line has one entry from acceptance through pickup, including a loaded truck at the side gate.
function orderEntries(s) {
  const entries=[]
  const add=(order,stage,done,line)=>{
    const end=order.spot||order.due==null?null:(order.due+1)*MONTH
    entries.push({order,stage,done,line,...dealTiming(s,end,orderSince(order))})
  }
  if(s.job) add(s.job,'active',s.delivered)
  for(const l of s.lines) if(l.remaining) add(l,'active',l.qty-l.remaining,l.id)
  for(const c of s.freight||[]) add(c,'pickup',c.qty,c.line)
  for(const order of s.orderQueue) add(order,'queued',0)
  return entries
}

// For a parallel line, the completion sample belongs to that line and product alone.
// Finished lots share one loading gate. A truck ahead can leave while we are still packing.
function sideLoadPlan(s,line) {
  if(s.strike||s.incident) return {issue:s.strike?'Streik':s.incident.name||'Stillstand'}
  let gate=0
  for(const load of s.freight||[]) {
    gate+=Math.max(0,9-load.elapsed)
    if(load.line===line.id) return {load:s.time+gate/secondsPerDay}
  }
  const rate=s.floorLog?.rates[line.id]
  if(!rate||rate.product!==line.product||!line.remaining||rate.points.length<12) return {issue:'Noch keine Messung'}
  const count=rate.points.reduce((sum,n)=>sum+n,0)
  if(!count||!rate.points.slice(-18).some(Boolean)||line.service) return {issue:line.state}
  const elapsed=rate.points.length
  const finish=line.remaining*elapsed/count
  return {load:s.time+(Math.max(gate,finish)+9)/secondsPerDay}
}

// Settlement grants the entire promised month, including its last day.
function deliveryRace(s,o,plan) {
  if(o.spot||o.internal||!Number.isInteger(o.due)) return
  const due=(o.due+1)*MONTH-1
  const now=Math.floor(s.time)
  const load=plan.issue||!Number.isFinite(plan.load)?null:Math.floor(plan.load)
  const last=load!==null&&plan.range?Math.floor(plan.range[1]):load
  const gap=load===null?null:due-load
  const risk=gap===null?'unknown':gap<0?'late':last>due||!gap?'tight':'early'
  return {due,now,load,gap,risk}
}

// The strip shows the closest contractual deadline, including work still waiting for a free line.
function orderSummary(s,entries) {
  const item={key:'order',title:'Aufträge',panel:'order',left:null}
  const saved=s.proposals?.length||0
  if(!entries.length&&s.lastBill&&!saved) return {...item,detail:'Kundenanfragen',ready:true}
  let first=null
  for(const entry of entries) if(entry.left!==null&&(!first||entry.left<first.left)) first=entry
  const queued=s.orderQueue.length
  return {...item,left:first?.left??null,duration:first?.duration??null,
    detail:(entries.length-queued)+' aktiv · '+(!queued&&saved?saved+' Vorhaben':queued+' vorgemerkt')}
}

// Serial lines take blanks at the first station. For cans the leading half draws the blank.
function stockForecast(s,id) {
  // Only free sets and loads assigned to this product can cover its outstanding demand.
  let qty=s.stock[id]+substitutesOnHand(s,id,0)
  let rate=0,phase=0,lot=0,needed=0
  if(s.job?.product===id) {
    const made=Math.max(...activeStations(s).map(p=>p.made))
    for(const [i,p] of activeStations(s).entries()) {
      if(p.removed||p.health<=0||made>=s.job.qty||i&&p.operation) continue
      rate=Math.max(rate,pressAdvance(s,p,i===0))
      if(p.made===made) phase=Math.max(phase,p.phase)
    }
    lot=s.job.qty
    needed=lot-made
  }

  // Only unfinished work that uses this material competes for the same stock.
  for(const l of s.lines) {
    if(l.product!==id||!l.remaining) continue
    if(rawSlots[id]) qty+=stagedInputs(s,id,rawSlots[id],l.id)
    const blanks=l.remaining-l.parts-(l.transit||0)-l.packed
    if(blanks<=0) continue
    const operator=s.workers.find(w=>w.serial===l.crew[0])
    if(!operator) continue
    rate+=lineAdvance(s,l,operator)
    phase+=l.phase
    lot+=l.qty
    needed+=blanks
  }

  // The first lorry supplies the start-up pallet. Production cannot draw on it before delivery.
  const starting=s.lastReceipt<0&&s.purchase&&qty===0
  const cover=rate>0&&!starting?motionSeconds(Math.max(0,qty-phase)/rate):null
  return {id,qty,cover,rate,needed,lot:lot||storage(s).capacity}
}

// A works vehicle or the next individual wagon can beat the supplier to the same warehouse.
function incomingSupplies(s,id) {
  const p=s.purchase,t=s.rail?.train
  const loads=[]
  if(p?.product===id) {
    const start=Math.max(0,p.arrives-deliveryDays(p.vendor,p.dock))
    loads.push({incoming:p.qty,source:'Lieferant',...dealTiming(s,p.arrives,start)})
  }
  if(t?.product===id&&t.unloaded<t.cars&&!railPaused(s,t)) {
    for(let i=t.unloaded;i<t.cars;i++) {
      const duration=railRun+(i+railDrop)*railCycle
      loads.push({incoming:railLoad,source:'Güterzug',left:Math.max(0,duration-t.elapsed),duration})
    }
  }
  for(const trip of s.network.trips) {
    if(trip.returning||trip.to!==0||trip.material!==id) continue
    loads.push({incoming:trip.qty,source:'Werksverkehr',trip,...deliveryClock(trip)})
  }
  return loads.sort((a,b)=>a.left-b.left)
}

function nextSupply(s,id) {
  return incomingSupplies(s,id)[0]||null
}

// A quick but small top-up may bridge only the first gap. Count each load once, through the end of demand.
function supplyGap(stock,loads) {
  let {qty,cover,needed,rate}=stock
  if(cover===null||!qty) return
  for(const incoming of loads) {
    if(qty>=needed) return
    if(incoming.left>cover) return {incoming,cover}
    qty+=incoming.incoming
    cover+=motionSeconds(incoming.incoming/rate)
  }
}

// A change of supplier applies to the next shipment. The lorry on the road keeps its original quote.
function purchaseSummary(s) {
  const p=s.purchase
  const id=p?.product??s.reorderProduct??s.product
  const stock=stockForecast(s,id)
  const item={key:'purchase',title:'Lieferanten',panel:'market',left:null,stock}
  if(p?.arrives<=s.time) return {...item,waiting:true,detail:'Anlieferung prüfen'}
  const loads=incomingSupplies(s,id)
  const next=loads[0]
  if(next) {
    if(loads.length>1) stock.gap=supplyGap(stock,loads)
    return {...item,...next,detail:next.incoming+' × '+products[id].material,filling:true}
  }
  if(s.embargo===s.vendor) return {...item,waiting:true,detail:'Lieferant gesperrt'}

  // Leave one day to order, including when a follow-up will consume the same material.
  const follow=s.orderQueue[0]?.product===id||(!s.orderQueue.length&&s.autoOrder&&s.product===id&&!s.job?.internal)
  if(stock.cover!==null&&(stock.qty<stock.needed||follow)) {
    const lead=motionSeconds(deliveryDays(s.vendor,activeDock(s,'Eingang')))
    if(stock.cover<=lead+motionSeconds(1)) stock.orderLead=lead
  }
  if(s.reorderProduct!=null) return {...item,ready:true,detail:'Nachbestellen · '+products[s.reorderProduct].material}
  return {...item,detail:vendors[s.vendor]}
}

// A month of base work accrues up to the next settlement. Staff bonuses are only earned at month end.
function researchProgress(s) {
  const r=s.research
  const total=r.months??Math.max(r.remaining,researchQuote(s,r.id).months)
  const start=Math.max(s.month*MONTH,r.started??0)
  const interval=(s.month+1)*MONTH-start
  const fraction=interval>0?Math.max(0,Math.min(1,(s.time-start)/interval)):0
  return Math.min(.999,(total-r.remaining+Math.min(1,r.remaining)*fraction)/total)
}

function researchSummary(s) {
  const item={key:'lab',title:'Forschung',panel:'lab',left:null}
  if(s.research) {
    const {id}=s.research
    return {...item,id,detail:techniques[id][0],progress:researchProgress(s)}
  }
  const id=s.completedResearch
  if(id==null) return {...item,detail:'Projekt wählen'}
  const product=techProduct(id)
  if(product!=null) return {...item,id,ready:true,target:'product',detail:products[product].name}
  const device=Object.keys(devices).find(type=>devices[type][2]===id)
  if(device) return {...item,id,ready:true,device,detail:devices[device][0]}

  // Route planning and dispatch affect the fleet, precision engineering speeds up parts.
  const target=id===hydraulicTech?'labMachines':id===railTech?'rail':[12,14].includes(id)?'fleet':id===15?'parts':'production'
  return {...item,id,ready:true,target,detail:techniques[id][0]}
}

// The same card follows the collection, the working crew and a brief invitation to visit the water.
function pondDeal(s) {
  const a=s.mayor?.appeal
  if(a?.kind!=='pond') return
  const item={key:'pond',panel:'mayor',title:'Badeteich'}
  if(a.aeration!==undefined) {
    const end=a.aeration+aerationDays
    if(s.time>=end+4) return
    const progress=pondProgress(s)
    if(progress===1) return {...item,atPond:true,ready:true,left:null,detail:'Wieder offen'}
    return {...item,atPond:true,filling:true,detail:'Belüftung · '+Math.floor(progress*100)+' %',...dealTiming(s,end,a.aeration)}
  }
  if(a.answer<0||!collectingDonations(s,a)) return
  const {raised,target,gap}=appealBalance(a)
  return {...item,detail:'Fehlbetrag · '+mark(gap),progress:raised/target,tone:'soon',
    ...dealTiming(s,(a.opened+appealDuration)*MONTH,a.opened*MONTH)}
}

// Keep decisions together, timed work in deadline order and standing offers at the end.
function dealPriority(item) {
  if(item.key==='offers'||item.key==='tender') return 2
  if(item.ready||item.key==='auction'||item.key==='pond'&&!item.atPond||item.key.startsWith('rival:')) return 0
  return 1
}

// Use the earliest invoice in the next batch as the origin of both countdown bars.
function nextReceivable(s) {
  if(!s.accounts.length) return
  const month=Math.min(...s.accounts.map(b=>b.month))
  const due=s.accounts.filter(b=>b.month===month)
  const start=Math.min(...due.map(b=>b.since??(month-1)*MONTH))
  return {month,amount:invoiceTotal(due),start,end:month*MONTH}
}

// Only the interface applies the player's game speed to the remaining seconds.
function businessItems(s,entries=orderEntries(s)) {
  const items=[]
  const pond=pondDeal(s)
  if(pond) items.push(pond)
  const timed=(key,title,detail,panel,left,duration,id)=>{
    items.push({key,title,detail,panel,left,duration,id})
  }
  const add=(key,title,detail,panel,end=null,start=null,id)=>{
    const {left,duration}=dealTiming(s,end,start)
    timed(key,title,detail,panel,left,duration,id)
  }
  const next=(key,title,detail,panel,id)=>{
    items.push({key,title,detail,panel,id,left:null,duration:null,ready:true})
  }
  const product=job=>job.qty+' × '+products[job.product].name
  const material=(qty,id)=>qty+' × '+products[id].material
  const n=s.network,a=n.auction,v=s.visit

  // Keep active negotiations ahead of standing offers. A seller's counteroffer has no expiry.
  if(a) add('auction','Bieterrennen',(a.leader?'Überboten':'Führend')+' · '+mark(a.price)+' · '+addresses[a.id].town,
    'land',a.ends,a.ends-bidWindow,a.id)

  // Keep the plot accessible through the award and construction, then hand over the operating plant.
  for(const [key,title] of Object.entries(n.land||{})) {
    const id=Number(key),town=addresses[id].town
    if(title.plan) {
      const {start,opening}=title.plan
      items.push({key:'lot:'+id,id,panel:'land',title:'Im Bau',detail:town,filling:true,...dealTiming(s,opening*MONTH,start)})
    } else if(title.showResult) {
      const owned=siteOwned(s,title.owner)
      next('lot:'+id,owned?'Werk bauen':'Zuschlag',owned?town:town+' · '+siteAt(s,title.owner).name,'land',id)
    }
  }
  if(v) {
    const detail=visitRoles[v.kind]+' · '+siteAt(s,v.id).name
    if(v.stage==='meeting') next('visit',v.result?'Rückfahrt':'Verhandeln',detail,'visit')
    else timed('visit',v.stage==='back'?'Rückfahrt':'Geschäftsbesuch',detail,'visit',v.trip.total-v.elapsed,v.trip.total)
  }
  for(const p of allPlants(s)) {
    const d=p.rival?.deal
    if(d?.kind==='pressure'&&!d.declined&&!p.offer) {
      add('rival:'+p.id,'Boykottdrohung',siteFor(p).name,'plant',d.until*MONTH,(d.until-2)*MONTH,p.id)
    }
    if(!p.offer&&!p.counter&&!p.handover) continue
    const name=siteFor(p).name,key='plant:'+p.id,bid=p.offer
    if(bid) add(key,'Übernahme',mark(bid.amount)+' · '+name,'plant',bid.reply,bid.reply-plantReviewDays,p.id)
    else if(p.counter) next(key,'Gegenangebot',mark(p.counter)+' · '+name,'plant',p.id)
    else next(key,'Verwalten',name,'plant',p.id)
  }
  if(n.holiday==='offen') add('holiday','Weihnachts-Eilauftrag',Math.min(s.delivered,24)+' / 24 · +32 M','order',2*MONTH,0)

  // Offers remain available even with binding orders on the books.
  const offer=s.contracts[s.skills[0]]
  const detail=s.skills.length===1?product(offer)+' · '+offer.name:s.skills.length+' Produkte'
  const quotes=monthWindow(s.month)
  add('offers','Kundenanfragen',detail,'product',quotes.end,quotes.start)
  const tender=tenderFor(s)
  if(n.round!==tender.round) add('tender','Ausschreibungen',product(tender)+' · '+tender.name,'tender',(tender.round+1)*3*MONTH,tender.round*3*MONTH)

  // Keep the cash calendar reachable until outstanding sales are actually paid.
  const payment=nextReceivable(s)
  if(payment) add('cash','Zahlungseingänge','+'+mark(payment.amount)+' · '+dateAt(payment.month),'account',payment.end,payment.start)
  if(s.debt) {
    const bill=bankBill(s).total
    add('credit','Bank','−'+unitMark(bill)+' · Rate im '+dateAt(s.month+1),'bank',(s.month+1)*MONTH,s.month*MONTH)
  }

  // Only loaded trips belong in the business strip. The return journey no longer affects goods in transit.
  const t=s.rail?.train
  if(t&&t.unloaded<t.cars) {
    const drop=railRun+(t.cars-1+railDrop)*railCycle
    timed('rail',railStage(s,t),material(railInbound(s),t.product),'rail',drop-t.elapsed,drop)
  }
  for(const trip of n.trips) if(!trip.returning) {
    const {left,duration}=deliveryClock(trip)
    const detail=material(trip.qty,trip.material)+' → '+addresses[trip.to].town
    timed('trip:'+trip.from+':'+trip.to,'Werksverkehr',detail,'fleet',left,duration)
  }
  items.sort((a,b)=>dealPriority(a)-dealPriority(b)||(a.left??Infinity)-(b.left??Infinity))
  return [orderSummary(s,entries),purchaseSummary(s),...items]
}
