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
  const {from,to,leg,offset,wait}=trip
  const path=trip.returning?itinerary(to,from):itinerary(from,to)
  let distance=0,covered=offset
  for(let i=0;i<path.length-1;i++) {
    const length=Math.abs(path[i][0]-path[i+1][0])+Math.abs(path[i][1]-path[i+1][1])
    distance+=length
    if(i<leg) covered+=length
  }
  const speed=tripSpeed(trip)
  const left=Math.max(0,wait)+(distance-covered)/speed
  return {left,duration:loadingSeconds+distance/speed}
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

// Keep each lot through pickup, even when another job already occupies its machines.
function orderEntries(s) {
  const entries=[]
  const add=(order,stage,done,line)=>{
    const end=order.spot||order.internal||order.due==null?null:(order.due+1)*MONTH
    const phase=order===s.runout?(packedOnLine(s,order)<order.qty?'Verpackung':'Versand'):undefined
    entries.push({order,stage,done,line,phase,...dealTiming(s,end,orderSince(order))})
  }
  if(s.runout) add(s.runout,'active',s.runout.delivered)
  if(s.job) add(s.job,'active',s.delivered)
  for(const l of s.lines) if(l.remaining) add(l,'active',l.qty-l.remaining,l.id)
  for(const c of s.freight||[]) add(c,'pickup',c.qty,c.line)
  for(const order of s.orderQueue) add(order,'queued',0)
  return entries
}

function sidePickupPlan(s,cargo) {
  const stopped=s.strike?'Streik':s.incident&&(s.incident.name||'Stillstand')
  if(stopped) return {issue:stopped,start:null,load:null}
  const outstanding=cargo.truckReady===undefined?0:cargo.qty-cargo.truckReady
  const delivery=sideDispatchTiming(s,cargo,outstanding,{live:true})
  if(delivery.issue) return {issue:delivery.issue,start:null,load:null}
  const load=s.time+Math.max(delivery.days,pickupWait(s,cargo)/secondsPerDay)
  return {start:s.time,load}
}

// Forecast packed lots in the order their pallets enter the shared dispatch queue.
function sidePickupPlans(s) {
  const plans=new Map()
  let previous,aboard=lastTruckUnits(s,waitingMainCargo(s))
  for(const cargo of s.freight||[]) {
    const plan=sidePickupPlan(s,cargo)
    if(cargo.hauled!==undefined) {
      if(plan.load!=null&&previous?.load!=null)
        plan.load=Math.max(plan.load,sideGateAfter(s,cargo,aboard,previous.load))
      plan.aboard=aboard=lastTruckUnits(s,aboard+cargo.qty-hauled(cargo))
      previous=plan
    }
    plans.set(cargo,plan)
  }
  return plans
}

// For a parallel line, the completion sample belongs to that line and product alone.
function sideLoadPlan(s,line,pace,supply,measuredOnly,pickups) {
  const unknown=issue=>({issue,start:null,load:null,freeAt:null})
  if(s.strike||s.incident) return unknown(s.strike?'Streik':s.incident.name||'Stillstand')
  // A nominal pace can bridge a material shortage, never a staffing or equipment fault.
  const issue=routeIssue(s,line,line.product)||supply?.issue
  if(issue) return unknown(issue)
  if(s.fumes>90) return unknown('Abgase')
  if(line.state==='Wartet auf freien Weg') return unknown(line.state)
  pace??=routePace(s,line,line.product)
  if(measuredOnly&&!pace.measured&&line.state!=='Material fehlt') {
    if(line.service) return unknown('Wartung')
    return unknown(['Ausgabe voll','Umbau'].includes(line.state)?line.state:'Noch keine Messung')
  }
  const start=Math.max(lineReadyAt(s,line),supply?.ready||0)
  let finish=start+(line.setup||0)/secondsPerDay+line.remaining*MONTH/pace.rate

  // A nominal cycle lacks the remaining stock trips and the last delivery to the packer.
  if(!measuredOnly&&!pace.measured) {
    const raw=Math.max(0,(supply?.raw||0)-readyQty(inputLoad(s,line.id,'blank')))
    finish+=lineSupplyDays(s,line,pace,raw,line.product)+sidePackingTail(s,line,line.product,line.remaining>line.packed)
  }
  const delivery=sideDispatchTiming(s,line,boxedGoods(line)?line.qty-(line.truckReady??hauled(line)):0,{safe:!measuredOnly,live:true})
  const release=boxedGoods(line)?finish:null
  if(delivery.issue) return {...unknown(delivery.issue),freeAt:release}
  const firstWait=delivery.days&&!measuredOnly?Math.max(0,palletUnits-sideTableStock(s,line))*MONTH/pace.rate:0
  const load=Math.max(sideGateReady(s,line,pickups),finish+delivery.tail,start+firstWait+delivery.days)+pace.load
  return {start,finish,load,freeAt:release??load,rate:pace.rate,measured:pace.measured,rawWait:supply?.rawWait}
}

// Settlement grants the entire promised month, including its last day.
function deliveryRace(s,o,plan,openEnded=false) {
  const due=o.spot||o.internal||!Number.isInteger(o.due)?null:(o.due+1)*MONTH-1
  if(due===null&&!openEnded) return
  const now=Math.floor(s.time)
  const load=plan.issue||!Number.isFinite(plan.load)?null:Math.floor(plan.load)
  const last=load!==null&&plan.range?Math.floor(plan.range[1]):load
  const gap=load===null||due===null?null:due-load
  const risk=gap===null?'unknown':gap<0?'late':last>due||!gap?'tight':'early'

  // A queued lot waits for the line, its materials and any required equipment.
  const start=!s.orderQueue.includes(o)?now:plan.start==null?null:Math.max(now,Math.floor(plan.start))
  return {due,now,start,load,gap,risk}
}

// Use the same loading forecast as the production desk. Missing measurements are not a zero-day promise.
function orderClock(s,entry,plan) {
  const {supplyDelay:supply,forecastIssue}=plan
  const issue=plan.issue||forecastIssue
  const race=deliveryRace(s,entry.order,forecastIssue?{...plan,start:null,issue}:plan,true)
  if(race.load!==null&&supply?.empty) race.resume=Math.floor(supply.start)
  const work=race.load==null||entry.left===null?null:motionSeconds(Math.max(0,plan.load-s.time))
  const margin=work==null?null:entry.left-work
  return {left:entry.left,duration:entry.duration,product:entry.order.product,work,margin,race,supply,
    uncertain:race.risk==='tight',issue}
}

// Show purchasing only when an active lot has run out or a booked shipment sets its actual schedule.
function orderSupplyDelay(s,plan) {
  const raw=plan.inputs?.raw
  if(!plan.inputs||plan.issue) return
  if(plan.start===s.time) {
    if(raw&&plan.buy===raw) return {missing:true}
    const empty=plan.inputs.shops?.find(item=>item.buy&&item.buy===item.qty&&!item.cover)
    if(empty) return {missing:true,id:empty.id,qty:empty.buy}
  }
  const wait=plan.rawWait
  if(wait&&wait.start===plan.start&&wait.start>s.time) return wait
}

// Estimate the first 24 units against the Christmas deadline, without changing the signed order.
function holidayLot(s) {
  if(s.network.holiday!=='offen'||s.runout||!s.job||s.job.qty<24||s.delivered>=24) return
  const order={...s.job,qty:24,due:1}
  const partial={...s,job:order}
  return {order,done:s.delivered,plan:scheduleLot(partial,order,orderSlot(partial)),
    ...dealTiming(s,(order.due+1)*MONTH,0)}
}

function bonusClock(s,item) {
  const entry=holidayLot(s)
  if(entry) Object.assign(item,{entry},orderClock(s,entry,entry.plan))
}

// Both order views forecast signed work on the same assumption. This never authorizes a purchase.
function orderOutlook(s,swaps,override) {
  const plans=scheduleOrders(s,s.orderQueue,swaps,{timelySupply:true,override})
  const replenished=new Set(),waiting=new Set()
  for(const [order,plan] of plans) {
    // A repeat on the same line also relies on earlier purchases arriving in time.
    plan.parts=plan.inputs?.components.filter(c=>c.left&&!c.make||c.incoming||c.unloading)||[]
    const needs=!!plan.buy||!!plan.inputs?.shops?.some(item=>item.buy)||plan.parts.some(c=>c.left&&!c.make)
    if(needs&&plan.track!=null) replenished.add(plan.track)
    plan.assumesSupply=needs||replenished.has(plan.track)

    // Hide dates that depend on an unavailable input. Keep the underlying estimates for purchasing.
    if(order===s.job||s.lines.includes(order)) {
      plan.supplyDelay=orderSupplyDelay(s,plan)
      if(plan.supplyDelay?.missing) {
        plan.forecastIssue='Material fehlt'
        waiting.add(plan.track)
      }
    } else if(s.orderQueue.includes(order)&&waiting.has(plan.track)) {
      plan.forecastIssue='Wartet auf den vorherigen Auftrag'
    }
  }
  return plans
}

// Keep every lot in production order. A later alarm must never move the active lot's marker.
function orderSummary(s,entries,plans=orderOutlook(s)) {
  const item={key:'order',title:'Aufträge',panel:'order',left:null,followUps:missingFollowUps(s,plans)}
  const saved=s.proposals?.length||0
  if(!entries.length&&s.lastBill&&!saved) return {...item,detail:'Kundenanfragen',ready:true}
  const lots=[]
  let first
  const urgency=c=>c.margin===null?0:c.margin<=0?2:c.uncertain||c.margin<=motionSeconds(3)?1:0
  for(const entry of entries) {
    const plan=plans.get(entry.order)||{}
    const clock={...orderClock(s,entry,plan),entry,plan,track:plan.track,
      buy:plan.buy||0,incoming:plan.incoming||0,parts:plan.parts||[]}
    lots.push(clock)
    if(entry.left===null) continue

    // When multiple deliveries will miss, rescue the one whose contract expires first.
    if(!first||urgency(clock)>urgency(first)||urgency(clock)===urgency(first)&&clock.left<first.left) first=clock
  }
  const queued=s.orderQueue.length
  return {...item,...(first||lots[0]),lots,
    detail:(entries.length-queued)+' aktiv · '+(!queued&&saved?saved+' Vorhaben':queued+' vorgemerkt')}
}

// Serial lines take blanks at the first station. For cans the leading half draws the blank.
function mainBlankDemand(s) {
  const stations=activeStations(s),lot=s.job.qty
  const made=Math.max(...stations.map(p=>p.made))
  let rate=0,phase=0
  for(const [i,p] of stations.entries()) {
    if(p.removed||p.health<=0||made>=lot||i&&p.operation) continue
    rate=Math.max(rate,pressAdvance(s,p,i===0))
    if(p.made===made) phase=Math.max(phase,p.phase)
  }
  return {lot,remaining:lot-made,rate,phase}
}

function lineBlankRate(s,l) {
  const operator=s.workers.find(w=>w.serial===l.crew[0])
  if(operator) return lineAdvance(s,l,operator)
}

// Two-tool cells consume at half stroke. Count from that point even after the piece leaves the jig.
function lineBlankPhase(l) {
  if(!cellTooling(l.product)) return l.phase
  return l.phase+(l.formed?-.5:.5)
}

// Keep the last signed lot through pickup and payment. Never infer work from an unused machine.
function lastSideOrder(s,line) {
  if(line.remaining) return line
  const cargo=s.freight?.findLast(o=>o.line===line.id)
  if(cargo||!line.done) return cargo
  return s.accounts.findLast(o=>o.line===line.id&&o.since>=line.started)||
    s.settlements.rows.find(o=>o.line===line.id&&o.shipped>=line.started)||line
}

// A reservation covers exactly one line, even when both machines make the same product.
function missingFollowUps(s,plans) {
  const gaps=[]
  if(s.lost) return gaps
  const covered=new Set(s.orderQueue.map(o=>plans.get(o)?.track??o.routeLine))
  const mode=supervision(s,0,'sales')
  const auto=mode?mode===2:s.autoOrder

  function check(lot,{remaining=0,rate=0},line) {
    // Keep a pallet of notice, capped at half a short order. A folded part still needs its last stroke.
    if(remaining>lot.qty/2) return
    if(remaining>palletUnits&&remaining>reorderPoint(s,line?lineBlankRate(s,line)||0:rate,line)) return

    // Only run the real sales check once this line needs work.
    if(auto&&!mode) {
      const next=line?automaticLineQuote(s,line):automaticFollowUp(s)
      if(next&&!next.issue) return
    }
    const product=line?line.nextProduct??line.product:lot.product
    gaps.push({track:line?.id||0,product,lotId:lot.lotId,autoFailed:auto})
  }
  const main=s.job||s.lastBill
  if(main&&!main.internal&&!covered.has(0)) check(main,s.job?mainBlankDemand(s):{})
  for(const l of s.lines) {
    if(covered.has(l.id)) continue
    const lot=lastSideOrder(s,l)
    if(lot) check(lot,{remaining:lineRawNeed(l)+(l.formed?1:0)},l)
  }

  // A delegated sale covers just the line the director can actually book.
  if(mode===2&&gaps.length) {
    const bid=executiveProposal(s,0,'sales')
    if(bid&&!bid.issue) {
      const {track}=orderPlan(s,s.contracts[bid.product])
      return gaps.filter(g=>g.track!==track)
    }
  }
  return gaps
}

function materialCover(qty,phase,rate,starting) {
  return rate>0&&!starting?motionSeconds(Math.max(0,qty-phase)/rate):null
}

// Use the same allocation as the order book, including staged parts and partially used units.
function shopDemand(s) {
  const materials=new Map()
  if(!s.objects.some(o=>shopMaterials[o.type]&&!o.stopped)) return materials
  const parts={},shops=new Map()
  const material=id=>{
    if(!materials.has(id)) materials.set(id,{needed:0,rate:0,reserved:0})
    return materials.get(id)
  }
  const add=(id,n,to)=>{
    if(n<=0) return
    const inputs=quoteInputs(s,id,n,parts,to)
    if(inputs.replaced) {
      const row=material(id)
      row.replaced=(row.replaced||0)+inputs.replaced
    }
    for(const {id,type,qty,rate,reserved} of inputs.shops) {
      const row=material(id)
      const shop=shops.get(type)||{qty:0,reserved:0}
      shops.set(type,{qty:shop.qty+qty,reserved:shop.reserved+reserved})
      row.needed+=qty
      row.reserved+=reserved
      row.rate+=rate
    }
  }
  if(s.job) add(s.product,s.job.qty-Math.max(...activeStations(s).map(p=>p.made)),0)
  for(const l of s.lines) if(l.remaining) add(l.product,lineRawNeed(l),l.id)

  // A workshop that keeps making parts while purchases are allowed still needs its raw input.
  if(s.network.buyParts&&!useJit(s)) for(const [type,[id,units]] of Object.entries(shopMaterials)) {
    const running=s.objects.filter(o=>o.type===type&&!o.stopped&&o.health>0&&!o.service&&o.operator!==undefined)
    if(!running.length) continue
    const cuts=running.reduce((sum,o)=>sum+(o.cuts||0),0)
    const needed=partsTarget(s,type)-(s.network.parts[type]||0)
    const order=shops.get(type)
    const qty=Math.max(0,Math.ceil((needed-cuts)/units)-(order?.qty||0))
    if(!qty) continue
    const held=running.reduce((sum,o)=>sum+(inputLoad(s,-cell(o.x,o.y),'blank')?.qty||0),0)
    const row=material(id)
    row.needed+=qty
    row.reserved+=Math.min(qty,Math.max(0,held-(order?.reserved||0)))
    row.stockProduction=(row.stockProduction||0)+qty
    if(!order) row.rate+=running.length/units
  }
  return materials
}

function stockForecast(s,id,shops=shopDemand(s)) {
  // Only free sets and loads assigned to this product can cover its outstanding demand.
  let qty=s.stock[id]+substitutesOnHand(s,id,0)
  let {rate,phase,lot,remaining}=s.job?.product===id?mainBlankDemand(s):{rate:0,phase:0,lot:0,remaining:0}

  // Only unfinished work that uses this material competes for the same stock.
  let needed=remaining
  for(const l of s.lines) {
    if(l.product!==id||!l.remaining) continue
    if(rawSlots[id]) qty+=stagedInputs(s,id,rawSlots[id],l.id)
    const blanks=lineRawNeed(l)
    if(blanks<=0) continue
    const advance=lineBlankRate(s,l)
    if(advance==null) continue
    rate+=advance
    phase+=lineBlankPhase(l)
    lot+=l.qty
    needed+=blanks
  }

  const shop=shops.get(id)
  if(shop) {
    needed=Math.max(0,needed-(shop.replaced||0))+shop.needed
    rate+=shop.rate
  }

  // The stock ledger includes unopened units at workshops. Only their own orders can use them.
  const held=reservedShopStock(s,id)-(shop?.reserved||0)
  const usable=Math.max(0,qty-held)

  // The first lorry supplies the start-up pallet. Production cannot draw on it before delivery.
  const starting=s.lastReceipt<0&&blankTruck(s,id)&&qty===0
  const cover=materialCover(usable,phase,rate,starting)
  return {id,qty,usable,cover,rate,remaining,needed,stockProduction:shop?.stockProduction||0,lot:lot||storage(s).capacity}
}

// A works vehicle or the next individual wagon can beat the supplier to the same warehouse.
function incomingSupplies(s,id) {
  const t=s.rail?.train,loads=supplierLoads(s,p=>p.product===id?p.qty:0)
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
  return supplyReadiness(s,id,loads.sort((a,b)=>a.left-b.left))
}

function nextSupply(s,id) {
  return incomingSupplies(s,id)[0]||null
}

// Compare the first useful batch unless material runs out before a later one arrives.
function supplyComparison(stock,loads) {
  let {qty,cover,needed,rate}=stock
  if(cover===null) return
  let first
  for(const incoming of suppliesInUseOrder(loads)) {
    const late=supplyReadyIn(incoming)>cover
    const comparison={incoming,cover,late}
    if(qty>=needed) return first||(!late?comparison:undefined)
    if(late) return comparison
    first??=comparison
    qty+=incoming.incoming
    cover+=motionSeconds(incoming.incoming/rate)
  }
  return first
}

function supplyGap(stock,loads) {
  if(!stock.qty) return
  const comparison=supplyComparison(stock,loads)
  if(comparison?.late) return comparison
}

function setSupplyComparison(stock,loads) {
  stock.supply=supplyComparison(stock,loads)
  stock.gap=stock.qty&&stock.supply?.late?stock.supply:undefined
}

// The bay, workers and machines hold subsets of stock. Inbound deliveries are still outside it.
function stockLocations(s,stock) {
  const {id,qty}=stock
  const yard=freeStock(s,0,id)
  const unloading=s.receipt?.product===id?s.receipt.qty:0
  const moving=(s.partLoads||[]).reduce((n,b)=>n+(b.type==='blank'&&b.product===id?b.carrying||0:0),0)
  const machines=Math.max(0,s.stock[id]-yard-unloading-moving)
  const inboundQty=inbound(s,0,id)+supplierQuantity(s,id)
  return {yard,unloading,moving,machines,substitutes:qty-s.stock[id],inbound:inboundQty}
}

// When the owner buys manually the sales desk cannot accept an under-supplied lot.
// Only suggest a purchase if the next quote would otherwise pass all sales checks.
function pendingMaterials(s) {
  if(s.job||s.autoBuy||!s.autoOrder||!s.deliveries||
    s.time-s.lastShipment<=5||supervision(s,0,'buying')) return
  const next=automaticFollowUp({...s,autoBuy:true})
  if(!next||next.issue) return
  const {buy,inputs}=next.estimate.plan
  const goods=new Map()
  if(buy) goods.set(next.order.product??s.product,buy)
  for(const item of inputs.shops||[]) if(item.buy) goods.set(item.id,(goods.get(item.id)||0)+item.buy)
  return goods
}
function pendingMaterial(s) {
  return pendingMaterials(s)?.keys().next().value
}
function pendingPurchase(s,id) {
  return pendingMaterials(s)?.get(id)||0
}

// Allow one day of slack plus the dock walk and the warehouse round trip to the active station.
function reorderPoint(s,rate,line) {
  const dock=activeDock(s,'Eingang')
  const receive=dock?[dock.x,11]:stationPoint(s,8)
  const walk=([x,y],[a,b])=>Math.abs(x-a)+Math.abs(y-b)
  const speed=1.75*secondsPerDay
  const trip=line?lineRefillTrip(s,line):2*walk(stockPoint(s),feederPoint(s))/speed
  const days=deliveryDays(s.vendor,dock)+Math.ceil(walk(receive,stockDrop(s))/speed+trip)+1
  return Math.ceil(rate*days)
}

function canAutoBook(s) {
  return !s.lost&&s.autoOrder&&!supervision(s,0,'sales')
}

// Dispatch gives an unfixed reservation to whichever capable line frees up first.
function hasFollowUp(s,track) {
  const line=track?s.lines.find(l=>l.id===track):null
  return s.orderQueue.some(o=>o.routeLine===track||o.routeLine==null&&(!s.lines.length||compatibleRoute(s,o,line)))
}

// The last blank sets the booking window. The previous lot keeps its machines and its freight.
function followUpDue(s,line) {
  const job=line||s.job
  if(!job||job.internal||!canAutoBook(s)) return false
  const {remaining,rate}=line?{remaining:lineRawNeed(line)+(line.formed?1:0),rate:lineBlankRate(s,line)}:
    mainBlankDemand(s)
  if(remaining>0&&!(rate>0)) return false
  const limit=reorderPoint(s,rate||0,line)
  return Number.isFinite(limit)&&remaining<=limit&&!hasFollowUp(s,line?.id||0)
}

// Follow the same aisle routes as the people who unload and collect the material.
function materialPickupDays(s,id,part) {
  const routes=[]
  const booked=(line,track)=>s.orderQueue.some(o=>o.product===id&&
    (o.routeLine===track||o.routeLine==null&&compatibleRoute(s,o,line)))
  if(s.job?.product===id||booked(null,0)) routes.push(mainRefill(s,id).days)
  for(const line of s.lines) {
    if((line.remaining&&line.product===id)||booked(line,line.id)) {
      routes.push(lineRefillTrip(s,line,id))
    }
  }
  if(!part) for(const o of s.objects) {
    if(shopMaterials[o.type]?.[0]!==id||o.stopped||o.buildUntil>s.time) continue
    const worker=workerBySerial(s,o.operator)
    const drop=worker?.department?.spot
    if(!drop) continue
    const receiver=-cell(o.x,o.y)
    const carrier=s.workers.find(w=>w.agent?.partTo===receiver)||worker
    const pace=personalCart(carrier)?cartWalkingPace(s,carrier):walkingPace(carrier)
    routes.push(stockPickupDays(s,drop,pace))
  }
  return Math.max(0,...routes.filter(Number.isFinite))
}

function unloadingDays(s,dock) {
  const clerk=employee(s,8)
  const walk=coverWalk(mapOf(s),receivingStand(s,dock),stockDrop(s),clerk?walkingPace(clerk):1.75)
  return Number.isFinite(walk)?walk:0
}

// The first supplier can put a starter pallet directly at the main line.
function supplierTravelDays(s,id,vendor,part) {
  const dock=activeDock(s,'Eingang')
  const road=deliveryDays(vendor,dock)
  if(s.lastReceipt<0&&id===s.product) return road
  return road+unloadingDays(s,dock?.x)+materialPickupDays(s,id,part)
}

// A truck already on its approach goes first. Later arrivals wait for departure and the clerk.
function supplierArrivalPlan(s,extra) {
  const head=s.purchase
  const approaching=supplierApproaching(s)
  const orders=supplierPurchases(s).filter(p=>!approaching||p!==head)
  if(extra) orders.push(extra)
  orders.sort((a,b)=>a.arrives-b.arrives)
  if(approaching) orders.unshift(head)
  const clerk=employee(s,8),agent=clerk?.agent
  const map=agent&&mapOf(s),drop=stockDrop(s),storeReady=stockArea(s).buildUntil??0
  const walk=(from,to)=>{
    if(!map) return 0
    const days=coverWalk(map,from,to,walkingPace(clerk))
    return Number.isFinite(days)?days:0
  }
  const left=Math.max(0,receivingDeparture-supplierDepartureAge(s))
  let free=s.time+(left?left+receivingApproach:0)/secondsPerDay,clerkAt=s.time
  let from=agent&&[agent.x,agent.y]
  if(s.receipt&&from) {
    clerkAt=Math.max(clerkAt+walk(from,drop),storeReady)
    from=drop
  }
  return orders.map((p,i)=>{
    const bay=receivingStand(s,p.dock)
    const at=Math.max(p.arrives,free,clerkAt+(from?walk(from,bay):0))
    free=at+(receivingDeparture+receivingApproach)/secondsPerDay
    if(i+1<orders.length) clerkAt=Math.max(at+unloadingDays(s,p.dock),storeReady)
    if(from) from=drop
    return {purchase:p,at,first:i===0}
  })
}

function supplierLoads(s,amount) {
  if(!supplierPurchases(s).length) return []
  return supplierArrivalPlan(s).flatMap(({purchase:p,at,first})=>{
    const incoming=amount(p)
    if(!incoming) return []
    const nominal=deliveryDays(p.vendor,p.dock)
    const start=p.ordered??Math.max(0,p.arrives-nominal)
    const timing=dealTiming(s,p.arrives,start)

    // Queued trucks wait before the approach. At the bay the remaining clock is already a stop.
    const onRoute=p===s.purchase&&(timing.left>receivingApproach||receivingPosition(s))
    const left=onRoute?timing.left:Math.max(timing.left,receivingApproach)
    const parked=left<=receivingDockPause
    const travel=motionSeconds(nominal)-receivingDockPause
    const travelProgress=Math.max(0,1-Math.max(0,left-receivingDockPause)/travel)
    return [{incoming,source:'Lieferant',purchase:p,at,first,parked,travelProgress,...timing}]
  })
}

function purchaseSlotWait(s,vendor=s.vendor,orderAt=s.time,dock=activeDock(s,'Eingang')?.x) {
  if(!supplierPurchases(s).length&&!s.receipt&&supplierDepartureAge(s)>=receivingDeparture) return 0
  const extra={arrives:orderAt+deliveryDays(vendor,dock),vendor,dock}
  const arrival=supplierArrivalPlan(s,extra).find(row=>row.purchase===extra)
  return arrival.at-extra.arrives
}

function supplierLeadDays(s,id,vendor=s.vendor,part) {
  return supplierTravelDays(s,id,vendor,part)+purchaseSlotWait(s,vendor)
}

function supplyReadyIn(load) { return load.readyIn??load.left }
function suppliesInUseOrder(loads) {
  const batches=[]
  for(const load of loads) {
    const {firstQty,firstReadyIn,...shipment}=load
    if(firstQty) {
      batches.push({...shipment,incoming:firstQty,readyIn:firstReadyIn})
      batches.push({...shipment,incoming:load.incoming-firstQty})
    } else batches.push(load)
  }
  return batches.sort((a,b)=>supplyReadyIn(a)-supplyReadyIn(b))
}

function receivingClerkAvailable(s,clerk=employee(s,8)) {
  return clerk?.agent&&clerk.onDuty!==false&&!clerk.sick&&!clerk.training&&!s.strike&&!s.incident
}

// After acceptance the receiving clerk still has to put the load away.
function unloadingSupply(s,id,part,incoming) {
  const clerk=employee(s,8),a=clerk?.agent
  const build=Math.max(0,(stockArea(s).buildUntil||0)-s.time)
  const walk=receivingClerkAvailable(s,clerk)?coverWalk(mapOf(s),[a.x,a.y],stockDrop(s),walkingPace(clerk)):Infinity
  const left=motionSeconds(Math.max(build,walk))
  return {incoming,source:'Wird entladen',left,readyIn:left+motionSeconds(materialPickupDays(s,id,part)),receiving:true}
}

// Forecast stock cover and carrier progress separately on the same rail.
function materialRail(row) {
  const {stock,places,needed,available,loads,plan,orderBy,receipt}=row
  const lead=orderBy!=null?plan.lead+plan.slotWait:stock.lead
  const unit=stock.rate>0?motionSeconds(1/stock.rate):null
  const timed=unit!=null&&stock.cover!=null
  const cover=timed?stock.cover:available
  const step=timed?unit:1
  let span=timed?(Math.max(0,cover+(needed-available)*step)||needed*step):needed
  const bands=[]
  let edge=cover,remaining=Math.max(0,needed-available)
  const add=(qty,start,kind,progress,shipmentEnd=true)=>{
    if(qty<=0) return
    if(start>edge) bands.push({from:edge,to:start,kind:'gap',progress:null})
    edge=start+qty*step
    bands.push({from:start,to:edge,kind,progress,shipmentEnd})
    remaining=Math.max(0,remaining-qty)
    span=Math.max(span,edge+remaining*step)
  }
  const parts=suppliesInUseOrder(receipt?[...loads,receipt]:loads)
  const lastPart=new Map(parts.filter(load=>load.purchase).map(load=>[load.purchase,load]))
  for(const load of parts) {
    const eta=supplyReadyIn(load)
    const held=load.source==='Lieferant'&&load.left<=0
    const start=timed&&!held&&remaining&&Number.isFinite(eta)?Math.max(edge,eta):edge
    // A starter pallet changes coverage separately, but the truck still has just one bracket and marker.
    const shipmentEnd=!load.purchase||lastPart.get(load.purchase)===load
    const travel=load.duration>0?Math.max(0,1-load.left/load.duration):null
    const progress=shipmentEnd?(load.receiving?1:load.travelProgress??travel):null
    const late=start>edge||load.receiving&&row.receiptBlocked
    add(load.incoming,start,late?'late':'inbound',progress,shipmentEnd)
  }
  // Freight with no reliable arrival clock (for example a paused train or an unloading clerk).
  const unscheduled=places.inbound-loads.reduce((sum,load)=>sum+load.incoming,0)
  add(unscheduled,edge,'inbound',null)
  const position=time=>span>0?Math.max(0,Math.min(1,time/span)):0
  const marker=lead==null?null:timed?position(lead):lead/Math.max(1,lead,plan.cover||0)
  return {fill:needed||bands.length?position(cover):0,marker,bands:bands.map(b=>({...b,from:position(b.from),to:position(b.to)}))}
}

// Keep the transport clock and the time when the parts reach their machines on the same load.
function supplyReadiness(s,id,loads,part) {
  if(!loads.length) return loads
  const local=materialPickupDays(s,id,part)
  return loads.map(load=>{
    if(load.source!=='Lieferant') return {...load,readyIn:load.left+motionSeconds(local)}
    const atGate=motionSeconds(Math.max(0,load.at-s.time))
    const p=load.purchase
    const starter=load.first&&id===s.product?starterPallet(s,p):0
    if(starter>=load.incoming) return {...load,readyIn:atGate}
    const stored=Math.max(load.at+unloadingDays(s,p?.dock),stockArea(s).buildUntil??0)
    const readyIn=motionSeconds(Math.max(0,stored-s.time)+local)
    return starter?{...load,readyIn,firstQty:starter,firstReadyIn:atGate}:{...load,readyIn}
  })
}

// Extend coverage only with deliveries that can supply their stations before a stoppage.
function replenishmentWindow(s,stock,loads,missing,preview=false,part) {
  const lead=motionSeconds(supplierTravelDays(s,stock.id,s.vendor,part))
  const slotWait=motionSeconds(purchaseSlotWait(s))
  let cover=stock.cover
  if(cover!==null) for(const load of suppliesInUseOrder(loads)) {
    if(supplyReadyIn(load)>cover) break
    cover+=motionSeconds(load.incoming/stock.rate)
  }
  const margin=cover!==null&&(missing||preview)?cover-lead-slotWait:null
  return {lead,slotWait,cover,missing,margin}
}

function purchaseWindow(s,stock,loads=incomingSupplies(s,stock.id),reservations=refillDemand(s)) {
  const {id,qty,needed}=stock

  // A signed follow-up can be bought ahead. An unsigned quote is only a preview for the owner.
  const demand=reservations?.get(id)
  const planned=demand?.queued||0
  const paid=inbound(s,0,id)+supplierQuantity(s,id)
  const available=(stock.usable??qty)+paid
  const activeMissing=Math.max(0,needed-available)
  const missing=demand&&stock.stockProduction?
    Math.max(demand.missing,activeMissing,(demand.required||0)+stock.stockProduction-available):
    demand?.missing??activeMissing
  const open=s.job?.product===id&&!s.job.internal&&!hasFollowUp(s,0)
  const offer=!s.autoBuy&&!missing&&open&&needed>0&&
    (savedProposal(s,id)||(s.autoOrder&&!supervision(s,0,'sales')&&automaticOrder(s,id)))
  const pending=missing?0:pendingPurchase(s,id)
  const preview=!!offer&&needed+offer.qty>qty+paid
  const covered=s.autoBuy&&!missing&&open&&!supervision(s,0,'buying')
  const timing=replenishmentWindow(s,stock,loads,missing,preview)
  const plan=planned?plannedSupply(stock,paid,demand,timing):timing
  return {...plan,preview,planned,pending,covered}
}

// Compare a fixed basket. Switching supplier may change affordability, never the number of units.
function comparisonLot(s,id,missing,limit=72) {
  const size=purchaseLot(s,id,missing)
  if(!size) return 0
  // A pull order compares a single refill. The supplier's lead affects when to order.
  const room=Math.min(size,storage(s).free,s.available[id],useJit(s)?jitRefill:limit)
  const limits=vendors.map((_,k)=>k===s.embargo?0:blanksForBudget(s,id,s.money,k))
  return Math.min(room,Math.max(...limits))
}

// Compare the same committed quantity at the receiving dock, including already booked loads.
function materialQuotes(s,id,quantity) {
  if(s.lost||!employee(s,8)||s.receipt?.product===id) return
  const stock=stockForecast(s,id)
  const {cover,missing}=purchaseWindow(s,stock)
  const qty=quantity??comparisonLot(s,id,missing)
  if(cover==null||!(qty>0)||qty>missing||qty>storage(s).free||qty>s.available[id]) return
  const dock=activeDock(s,'Eingang')
  const rows=vendors.map((name,vendor)=>{
    const cost=blankCost(s,id,qty,100,vendor)
    const days=deliveryDays(vendor,dock)
    const usable=vendor!==s.embargo&&cost<=s.money
    return {name,vendor,cost,days,usable,late:motionSeconds(supplierLeadDays(s,id,vendor))>cover}
  })
  const onTime=rows.filter(q=>q.usable&&!q.late).sort((a,b)=>a.cost-b.cost)
  return {id,qty,cover,rows,onTime}
}

// Compare complete, payable deliveries against the same loading clock as a real purchase.
function deliveryRescue(s,plan) {
  const o=s.job,id=o.product
  if(!plan.buy||plan.parts.length||supervision(s,0,'buying')===2) return
  const quotes=materialQuotes(s,id)
  const current=quotes?.rows[s.vendor]
  if(!current?.usable||plan.buy>quotes.qty) return
  const {qty}=quotes
  function arrival(q) {
    const purchase={product:id,qty,vendor:q.vendor,arrives:s.time+q.days}
    const test={...s,vendor:q.vendor,purchase}
    return deliveryRace(test,o,scheduleLot(test,o,{...orderSlot(test),timelySupply:true}))
  }
  const race=arrival(current)
  if(race.risk!=='late') return
  const penalty=settlement(s,o,race.load).penalty

  // Keep the cheapest timely quote, only if switching costs less than the deduction.
  const options=quotes.rows.filter(q=>q.usable&&q.days<current.days&&q.cost-current.cost<penalty)
  for(const q of options.sort((a,b)=>a.cost-b.cost)) {
    const fixed=arrival(q)
    if(fixed.load!=null&&fixed.gap>=0) return {race,current,rescue:{...q,qty,load:fixed.load}}
  }
  return {race,current}
}

// Only name a faster supplier if a real, affordable order can close the gap.
function timelyVendor(s,stock) {
  if(!s.available[stock.id]||!storage(s).free||stock.cover===null) return
  const k=vendors.findIndex((_,i)=>i!==s.embargo&&i!==s.vendor&&
    motionSeconds(supplierLeadDays(s,stock.id,i))<=stock.cover&&blankCost(s,stock.id,1,100,i)<=s.money)
  if(k>=0) return k
}

// Use one priority order for the strip and the buyer. A shared product is ordered only once.
function refillProducts(s,reservations,shops) {
  const ids=new Set(reservations?reservations.keys():s.job?[s.job.product]:[])
  if(!reservations) for(const line of s.lines) if(line.remaining) ids.add(line.product)
  for(const [id,shop] of shops||shopDemand(s)) if(!reservations||shop.stockProduction) ids.add(id)
  return ids
}

function purchaseNeeds(s,reservations=refillDemand(s),careful) {
  const needs=[],shops=shopDemand(s)
  for(const id of refillProducts(s,reservations,shops)) {
    const stock=stockForecast(s,id,shops)
    const timing=purchaseWindow(s,stock,undefined,reservations)
    if(timing.missing) needs.push({stock,...timing,limit:timing.missing})
  }

  // Signed lots share each bin. Protect only the uncovered blanks of other running products.
  const current=n=>Math.max(0,n.missing-n.planned)
  const vendor=n=>careful===undefined?s.vendor:purchaseVendor(s,n.stock.id,n.cover,careful)
  for(const need of needs) {
    if(!need.planned) continue
    let space=0,cost=0
    for(const other of needs) {
      const qty=current(other)
      if(other===need||!qty) continue
      space+=qty
      cost+=blankCost(s,other.stock.id,qty,100,vendor(other))
    }
    if(!space) continue

    // Only the advance portion is limited. Buying material for use now may free the very last slot.
    const affordable=blanksForBudget(s,need.stock.id,reorderLimits(s).available-cost,vendor(need))
    need.limit=Math.max(current(need),Math.min(need.missing,storage(s).free-space,affordable))
  }
  return needs.sort((a,b)=>(a.margin??Infinity)-(b.margin??Infinity))
}

// Only a committed purchase can be blocked. An unsigned follow-up is still a forecast.
function purchaseIntervention(s,id) {
  const mandate=supervision(s,0,'buying')
  if(mandate!==2&&(mandate||!s.autoBuy)) return
  if(!s.available[id]) return 'Material fehlt'
  if(!storage(s).free) return 'Ziellager voll'
  if(mandate===2) {
    const plan=executiveProposal(s,0,'buying')
    if(plan?.product===id) return plan.issue
  }
  const minimum=blankCost(s,id,1)
  if(minimum>s.money) return 'Zu wenig Geld'
  return reorderIssue(s,id)||(minimum>reorderLimits(s).available?'Betriebsreserve':'')
}

// The routine can buy just one unit. A purchasing director needs the whole proposed lot.
function purchaseHold(s,stock,plan=purchaseWindow(s,stock)) {
  const {id,qty}=stock
  if(!plan.missing||s.lost||s.vendor===s.embargo||dockMissing(s,id)) return
  const mode=supervision(s,0,'buying')
  if(mode===1||!mode&&!s.autoBuy) return
  const proposal=mode===2?executiveProposal(s,0,'buying'):null
  if(mode===2&&proposal?.product!==id) return
  if(!mode&&(!reorderDue(s,stock,plan)||!purchaseLot(s,id,plan.missing,qty))) return
  const issue=proposal?proposal.issue:purchaseIntervention(s,id)
  if(issue==='Monatsbudget'||issue==='Preisgrenze') return {issue}
  if(issue!=='Betriebsreserve'&&issue!=='Zu wenig Geld') return
  const cost=proposal?.cost??blankCost(s,id,1)
  const reserve=buyingReserve(s)
  const gap=bankAmount(reserve+cost-s.money)
  return {issue,cost,reserve,gap,proposal,payment:nextReceivable(s)}
}

// A change of supplier applies to the next shipment. The lorry on the road keeps its original quote.
function purchaseSummary(s) {
  const p=nextSupplierTruck(s)
  const urgent=!p&&s.lines.length?purchaseNeeds(s)[0]:null
  if(urgent) return purchaseStatus(s,urgent.stock,undefined,urgent)
  const id=p?.product??(s.job?s.product:pendingMaterial(s)??s.reorderProduct??s.product)
  return purchaseStatus(s,stockForecast(s,id))
}

const coveredOrder='Material reicht für den laufenden Auftrag. Folgeauftrag noch offen.'

// A marker belongs to the last safe buying point, never to the remaining stock alone.
function markOrderPoint(stock,{lead,slotWait,margin}) {
  if(margin==null) return
  stock.lead=lead+slotWait
  if(margin<=motionSeconds(1)) stock.orderLead=stock.lead
}

// The supplier menu can inspect another material while the strip follows the most urgent one.
function purchaseStatus(s,stock,loads=incomingSupplies(s,stock.id),plan) {
  const {id}=stock
  const failedVendor=s.embargo===s.vendor?vendors[s.vendor]:null
  const item={key:'purchase',title:'Lieferanten',panel:'market',left:null,stock,failedVendor}
  if(s.purchase?.product===id&&s.purchase.qty&&s.purchase.arrives<=s.time) return {...item,waiting:true,detail:'Anlieferung prüfen'}
  const next=loads[0]
  if(next) {
    setSupplyComparison(stock,loads)
    return {...item,...next,detail:next.incoming+' × '+products[id].material,filling:true}
  }
  if(failedVendor) return {...item,waiting:true,detail:'Lieferant wechseln'}

  // Keep the last safe buying point visible even while there is plenty of time.
  plan??=purchaseWindow(s,stock,loads)
  const {margin,preview,planned,missing,pending,covered}=plan
  if(covered) return {...item,covered,detail:coveredOrder}
  if(pending) return {...item,waiting:true,detail:'Bestellen',pending}
  if(margin!==null) {
    markOrderPoint(stock,plan)
    stock.follow=preview||planned>0&&stock.needed<=stock.qty
    if(missing&&margin<=motionSeconds(3)) item.blocked=purchaseIntervention(s,id)
  }
  if(s.reorderProduct===id) return {...item,ready:true,detail:'Nachbestellen · '+products[s.reorderProduct].material}
  return {...item,detail:vendors[s.vendor]}
}

// A waiting line can use its remaining stock before the first shortfall.
function queuedShortfall(s,plan,available) {
  const start=plan.start??plan.inputs.afterBuild
  if(start==null||!plan.rate) return null
  return motionSeconds(Math.max(0,start+available*MONTH/plan.rate-s.time))
}

// Compare each supply to its own consumption clock, whether it rides alone or on a mixed lorry.
function materialStatus(s,item,demand,places,plan,loads,reorder=plan) {
  let stock=item.stock
  const {missing}=demand
  const needed=stock.needed+(demand.queued||0)
  const available=stock.available??Math.max(0,stock.qty-places.unloading)
  const receipt=places.unloading?unloadingSupply(s,stock.id,item.part,places.unloading):null
  const receiptBlocked=receipt&&!Number.isFinite(receipt.readyIn)&&needed>available
  if(receipt) {
    const {qty,cover,rate}=stock
    const unreceived=cover==null||!rate?cover:Math.max(0,cover-motionSeconds((qty-available)/rate))
    stock={...stock,qty:available,cover:unreceived}
    setSupplyComparison(stock,Number.isFinite(receipt.readyIn)?[...loads,receipt]:loads)
    stock.qty=qty
  }
  const comparison=stock.supply
  const slack=comparison&&stock.needed>available?comparison.cover-supplyReadyIn(comparison.incoming):null
  const orderBy=missing?plan.margin:null
  const urgent=item.waiting||item.blocked||receiptBlocked||slack<0||orderBy<0||stock.needed>0&&!stock.qty&&!places.inbound
  const rank=urgent?0:missing?1:places.inbound?2:3
  return {...item,stock,demand,places,plan,reorder,slack,orderBy,rank,needed,available,loads,receipt,receiptBlocked}
}

// A reservation starts using the shelf only after earlier work on its line.
function plannedSupply(stock,paid,demand,reorder) {
  const {queued,first}=demand
  if(!queued) return reorder
  const missing=Math.max(demand.missing,reorder.missing)
  const cover=stock.needed<=stock.qty+paid?first:reorder.cover
  const margin=missing&&cover!=null?cover-reorder.lead-reorder.slotWait:null
  return {...reorder,missing,planned:queued,margin,cover}
}

function displaySupply(stock,places,loads,demand,reorder) {
  const plan=plannedSupply(stock,places.inbound,demand,reorder)
  if(demand.queued) {
    stock.lot=demand.queued+(stock.needed?stock.lot:0)
    if(!loads.length&&demand.missing) stock.cover=plan.cover
  }
  return plan
}

// Use the order book's stock allocation. A shared bin has one clock even with several consumers.
function componentDeliveries(s,plans) {
  const bins=new Map(),rows=[]
  function bin(type,id) {
    if(!bins.has(type)) bins.set(type,{id,orders:0,missing:0,queued:0,first:null,
      rate:0,phase:0,lot:0,needed:0,substitutes:0})
    return bins.get(type)
  }
  for(const [lot,plan] of plans) {
    if(lot===s.runout||!plan.inputs?.components.length) continue
    const queued=s.orderQueue.includes(lot)

    if(queued&&!plan.successor) continue
    const main=lot===s.job?mainBlankDemand(s):null
    const remaining=queued?0:main?main.remaining:lineRawNeed(lot)
    const rate=remaining&&(main?main.rate:lineBlankRate(s,lot))
    for(const part of (plan.refill||plan).inputs.components) {
      const row=bin(part.type,lot.product)
      if(!row.missing&&part.left) row.id=lot.product
      row.orders++
      row.missing+=part.left
      if(queued) {
        row.queued+=lot.qty
        const first=part.left?queuedShortfall(s,plan,lot.qty-part.left):null
        if(first!=null) row.first=Math.min(row.first??Infinity,first)
        continue
      }
      row.needed+=remaining
      row.substitutes+=part.substitutes
      if(!rate) continue
      row.lot+=lot.qty
      row.rate+=rate
      row.phase+=main?main.phase:lineBlankPhase(lot)
    }
  }

  // A spent component stays visible through packing. A lorry can outlive its destination order.
  for(const load of [...supplierPurchases(s),s.receipt]) {
    for(const {type} of load?.parts||[]) bin(type,load.product).id=load.product
  }
  for(const [type,demand] of bins) {
    const {id,rate,phase,lot,needed,substitutes}=demand
    const yard=suppliedParts(s,type),unloading=unloadingPart(s,type),incoming=pendingPart(s,type)
    const local=canProducePart(s,type,true)
    if(local&&!incoming&&!unloading) continue
    if(local) demand.missing=0
    const failedVendor=demand.missing&&s.embargo===s.vendor?vendors[s.vendor]:null
    const blocked=demand.missing&&!s.network.buyParts?'Teilezukauf aus':failedVendor?'Lieferant wechseln':''
    const available=substitutes+(s.network.buyParts?yard:0)
    const qty=available+(s.network.buyParts?unloading:0)
    const starting=s.lastReceipt<0&&incoming&&!qty
    const cover=materialCover(qty,phase,rate,starting||local)
    const stock={id,qty,available,needed,rate,lot:lot||partCapacity,cover}
    const places={yard,unloading,moving:0,machines:0,substitutes,inbound:incoming}
    const scheduled=supplierLoads(s,p=>p.parts?.find(item=>item.type===type)?.qty||0)
    const waiting=s.purchase?.arrives<=s.time&&s.purchase.parts?.some(item=>item.type===type)
    const loads=supplyReadiness(s,id,scheduled,type)
    if(incoming) setSupplyComparison(stock,loads)
    const timingPlan=replenishmentWindow(s,stock,loads,demand.missing,false,type)
    const plan=displaySupply(stock,places,loads,demand,timingPlan)
    if(blocked) plan.margin=null
    if(!incoming) markOrderPoint(stock,plan)
    const detail=waiting?'Anlieferung prüfen':incoming?'Unterwegs':unloading?'Wird entladen':demand.missing?'Bestellen':'Vorrat'
    const item={key:'purchase',panel:'market',title:'Lieferanten',part:type,stock,incoming,
      source:'Lieferant',detail,waiting,blocked,failedVendor,...(loads[0]||{left:null})}
    rows.push(materialStatus(s,item,demand,places,plan,loads))
  }
  return rows
}

function materialBin(goods,id) {
  if(!goods.has(id)) goods.set(id,{id,orders:0,missing:0,queued:0,first:null})
  return goods.get(id)
}

// Reuse the order book's allocation of stock, kits and freight. A signed repeat consumes each blank once.
function materialDemand(s,plans,refill=false) {
  const goods=new Map()
  for(const [order,plan] of plans) {
    if(order===s.runout||!plan.inputs) continue
    const queued=s.orderQueue.includes(order)
    if(refill&&queued&&!plan.successor) continue
    const {inputs,buy}=refill&&plan.refill||plan
    const row=materialBin(goods,order.product)
    row.orders++
    row.required=(row.required||0)+inputs.raw
    row.missing+=buy
    for(const item of inputs.shops||[]) {
      const upstream=materialBin(goods,item.id)
      upstream.missing+=item.buy
      upstream.required=(upstream.required||0)+item.qty
      if(upstream!==row) upstream.orders++
      if(queued) {
        upstream.queued+=item.qty
        if(item.buy&&plan.start!=null) upstream.first=Math.min(upstream.first??Infinity,plan.start)
      }
    }

    // Keep the truck free for a combined refill if the next lot still needs its blanks.
    if(refill) for(const {type,left,make} of inputs.components) {
      if(make) continue
      const part=(row.parts??={})[type]??={needed:0,standalone:0}
      part.needed+=left
      part.standalone+=queued?Math.max(0,left-buy):left
    }
    if(!queued) continue
    row.queued+=inputs.raw

    // A waiting line can use its remaining blanks before the first shortfall.
    const first=buy?queuedShortfall(s,plan,inputs.raw-buy):null
    if(first!=null) row.first=Math.min(row.first??Infinity,first)
  }
  return goods
}

// Keep the routine stock check cheap when there are no signed reservations.
function refillDemand(s,plans) {
  return s.orderQueue.length?materialDemand(s,plans||orderOutlook(s),true):null
}

function materialSchedule(s,plans) {
  const goods=materialDemand(s,plans)
  const reservations=refillDemand(s,plans)
  const material=id=>materialBin(goods,id)
  const shops=shopDemand(s)
  for(const [id,shop] of shops) if(shop.stockProduction) material(id)

  // The truck, last wagon or works vehicle may outlive its original order.
  for(const purchase of supplierPurchases(s)) material(purchase.product)
  if(s.receipt) material(s.receipt.product)
  const train=s.rail?.train
  if(train&&train.unloaded<train.cars) material(train.product)
  for(const trip of s.network.trips) if(!trip.returning&&trip.to===0) material(trip.material)
  if(!goods.size) for(const id of pendingMaterials(s)?.keys()||[]) material(id)
  if(!goods.size) material(s.reorderProduct??s.product)
  const rows=[]
  for(const demand of goods.values()) {
    const {id}=demand
    const stock=stockForecast(s,id,shops),loads=incomingSupplies(s,id)

    // The automatic buyer handles a signed repeat only. The strip also previews later reservations.
    const reorder=purchaseWindow(s,stock,loads,reservations)
    const places=stockLocations(s,stock)
    const plan=displaySupply(stock,places,loads,demand,reorder)

    const item=purchaseStatus(s,stock,loads,plan)
    rows.push(materialStatus(s,item,demand,places,plan,loads,reorder))
  }
  rows.push(...componentDeliveries(s,plans))
  const urgency=row=>Math.min(row.orderBy??Infinity,row.slack??Infinity)
  return rows.sort((a,b)=>a.rank-b.rank||urgency(a)-urgency(b)||a.stock.id-b.stock.id)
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
  if(a.answer<0&&!a.followUp||!collectingDonations(s,a)) return
  const {raised,target,gap}=appealBalance(a)
  return {...item,detail:'Fehlbetrag · '+mark(gap),progress:raised/target,tone:'soon',
    ...dealTiming(s,appealDeadline(a)*MONTH,(a.followUp?appealDeadline(a)-1:a.opened)*MONTH)}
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
  const count=due.length,title=count>1?count+' Eingänge':'Zahlung'
  return {month,count,title,amount:invoiceTotal(due),start,end:month*MONTH}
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
    if(key==='holiday') bonusClock(s,items.at(-1))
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
    if(d?.kind==='pressure'&&!d.declined&&!p.offer&&boycottAudit(s,p)>=d.until) {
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
  if(n.round!==tender.round&&!finishBudget(s,tender.product)) {
    add('tender','Ausschreibungen',product(tender)+' · '+tender.name,'tender',(tender.round+1)*3*MONTH,tender.round*3*MONTH)
  }

  // Keep the cash calendar reachable until outstanding sales are actually paid.
  const payment=nextReceivable(s)
  if(payment) add('cash',payment.title,'+'+mark(payment.amount)+' · '+dateAt(payment.month),'account',payment.end,payment.start)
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
  const plans=orderOutlook(s),materials=materialSchedule(s,plans)
  return [orderSummary(s,entries,plans),{...materials[0],materials},...items]
}
