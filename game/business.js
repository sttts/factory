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
  const path=itinerary(from,to)
  let distance=0,covered=offset
  for(let i=0;i<path.length-1;i++) {
    const length=Math.abs(path[i][0]-path[i+1][0])+Math.abs(path[i][1]-path[i+1][1])
    distance+=length
    if(i<leg) covered+=length
  }
  const left=Math.max(0,wait)+(distance-covered)/vehicles[type].speed
  return {left,duration:loadingSeconds+distance/vehicles[type].speed}
}

// Only the interface applies the player's game speed to the remaining seconds.
function businessItems(s) {
  const items=[]
  const timed=(key,title,detail,panel,left,duration,id)=>{
    items.push({key,title,detail,panel,left,duration,id})
  }
  const add=(key,title,detail,panel,end=null,start=null,id)=>{
    const left=end===null?null:motionSeconds(Math.max(0,end-s.time))
    const duration=start===null?null:Math.max(left,motionSeconds(end-start))
    timed(key,title,detail,panel,left,duration,id)
  }

  // Dispatch is on time through the last day of the promised month. Spot sales and in-house batches have no deadline.
  const order=(key,title,detail,job,id)=>{
    const end=job.spot?null:(job.due+1)*MONTH
    add(key,title,detail,id?'object':'order',end,job.spot?null:orderSince(job),id)
  }
  const product=job=>job.qty+' × '+products[job.product].name
  const material=(qty,id)=>qty+' × '+products[id].material
  const n=s.network,a=n.auction,v=s.visit,j=s.job,q=s.nextOrder
  if(j) order('order','Auftrag',s.delivered+' / '+j.qty+' '+products[j.product].name+' · '+j.name,j)

  // Keep active negotiations ahead of standing offers. A seller's counteroffer has no expiry.
  if(a) add('auction','Bieterrennen',(a.leader?'Überboten':'Führend')+' · '+mark(a.price)+' · '+addresses[a.id].town,
    'land',a.ends,a.ends-bidWindow,a.id)
  if(v) {
    const title=v.stage==='back'?'Rückfahrt':v.stage==='meeting'&&!v.result?'Verhandeln':'Geschäftsbesuch'
    const detail=visitRoles[v.kind]+' · '+sites[v.id].name
    if(v.stage==='meeting') add('visit',title,detail,'visit')
    else timed('visit',title,detail,'visit',v.trip.total-v.elapsed,v.trip.total)
  }
  for(const p of n.plants) {
    const bid=p.offer
    if(bid) add('plant:'+p.id,'Übernahme',mark(bid.amount)+' · '+sites[p.id].name,'plant',bid.reply,bid.reply-plantReviewDays,p.id)
    else if(p.counter) add('plant:'+p.id,'Gegenangebot',mark(p.counter)+' · '+sites[p.id].name,'plant',null,null,p.id)
  }
  if(n.holiday==='offen') add('holiday','Weihnachtsprämie',Math.min(s.delivered,24)+' / 24 · +32 M','order',2*MONTH,0)
  if(q) order('next','Vorgemerkt',product(q)+' · '+q.name,q)

  // Only surface bids the player can still act on. Market quotes change monthly, tender rounds every third month.
  if(!q?.tender) {
    const offer=s.contracts[s.skills[0]]
    const detail=s.skills.length===1?product(offer)+' · '+offer.name:s.skills.length+' Produkte'
    add('offers','Angebote',detail,'product',(s.month+1)*MONTH,s.month*MONTH)
  }
  if(!q) {
    const t=tenderFor(s)
    if(n.round!==t.round) add('tender','Ausschreibungen',product(t)+' · '+t.name,'tender',(t.round+1)*3*MONTH,t.round*3*MONTH)
  }
  for(const line of s.lines) if(line.remaining) {
    const detail=(line.qty-line.remaining)+' / '+line.qty+' '+products[line.product].name+' · '+line.customer
    order('line:'+line.id,'Linie '+line.id,detail,line,line.id)
  }
  for(const cargo of s.freight||[]) {
    order('line:'+cargo.line,'Seitentor','Linie '+cargo.line+' · '+product(cargo),cargo)
  }

  // Keep the cash calendar reachable until outstanding sales are actually paid.
  if(s.accounts.length) {
    const month=Math.min(...s.accounts.map(b=>b.month))
    const due=s.accounts.filter(b=>b.month===month)
    const since=Math.min(...due.map(b=>b.since??(month-1)*MONTH))
    const amount=due.reduce((sum,b)=>sum+b.amount,0)
    add('cash','Zahlungseingänge','+'+mark(amount)+' · '+dateAt(month),'account',month*MONTH,since)
  }
  if(s.credit) {
    const c=s.credit
    const bill=Math.min(c.installment,s.debt)+interestFor(s.debt,c.rate)
    add('credit','Bank','−'+unitMark(bill)+' · Rate im '+dateAt(s.month+1),'bank',(s.month+1)*MONTH,s.month*MONTH)
  }

  // Only loaded trips belong in the business strip. The return journey no longer affects goods in transit.
  const p=s.purchase,t=s.rail?.train
  if(p) {
    const detail=material(p.qty,p.product)
    const start=Math.max(0,p.arrives-deliveryDays(p.vendor,p.dock))
    if(p.arrives>s.time) add('purchase','Einkauf',detail,'market',p.arrives,start)
    else add('purchase','Wareneingang',detail,'market')
  }
  if(t&&t.unloaded<t.cars) {
    const drop=railRun+(t.cars-1+railDrop)*railCycle
    timed('rail',railStage(s,t),material(railInbound(s),t.product),'rail',drop-t.elapsed,drop)
  }
  for(const trip of n.trips) if(!trip.returning) {
    const {left,duration}=deliveryClock(trip)
    const detail=material(trip.qty,trip.material)+' → '+addresses[trip.to].town
    timed('trip:'+trip.from+':'+trip.to,'Werksverkehr',detail,'fleet',left,duration)
  }
  return items
}
