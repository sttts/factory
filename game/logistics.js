'use strict'

// Trucks and the corresponding cash payments share the same loading points.
const sideGate=[13.72,10.3,1.3]
function sharedLane(a,b) { return a&&b&&Math.abs(a-b)<=2 }
function shippingDock(s,lot) {
  // Keep the handover point fixed until the driver has returned with the load.
  if(s.lift.withdraw) return s.lift.withdraw.dock
  if(s.lift.targetDock!==undefined) return s.lift.targetDock||undefined

  // The truck owns its bay from the first pallet through departure, including breaks and reloads.
  const trip=s.network.traffic?.shipment
  if(trip?.loading||trip?.event===truckEvent(s)&&!shippingTruckReturned(s)) return trip.dock

  // The original bay remains available when the new dock is needed for unloading or side pickup.
  const portal=s.objects.find(rollerCrane)
  const direct=portal&&!(portal.buildUntil>s.time)&&craneDriver(s,portal.x)&&
    boxedGoods(lot||dispatchPalletLot(s)||dispatchLot(s))
  const dock=direct?portal.x:s.lift.dock
  if(!dock||dock>=10&&sidePickup(s)) return
  const incoming=s.purchase?s.purchase.dock:gateTime(s,'receipt',s.lastReceipt)<=4?s.unloadAt:null
  if(!sharedLane(dock,incoming)) return dock
}
function portalBay(s,dock=shippingDock(s)) {
  return dock===trolleyStand[0]-1&&s.objects.some(rollerCrane)
}
function shippingBay(s) {
  const dock=shippingDock(s)
  if(portalBay(s,dock)) return [palletStand.x,rearStop+rearLength/2,1.4]
  return rearDock(s,dock)?[rearCenter(dock),rearStop+rearLength/2,1.4]:[dock?dock+.9:2.94,11.94,1.4]
}

// A physical trip can leave the production order open. It must not restart the main line's cooldown.
const palletUnits=6

// One forklift run can carry several pallets. A mixed truck may leave part of either one behind.
function handlingSteps(order,done) {
  const units=boxedGoods(order)?palletUnits:1
  const total=Math.ceil(order.qty/units)
  const ready=Math.max(0,Math.min(order.qty,done))
  const complete=ready===order.qty?total:Math.floor(ready/units)
  return {units,total,complete,ready}
}
function truckEvent(s) { return s.shipment?.departed??s.lastShipment }
function truckAge(s) { return gateTime(s,'shipment',truckEvent(s))/truckFactor(s) }
const truckTurnaround=5
const dedicatedPickupSeconds=9
const shippingCurve=1.9
function shippingTruckReturned(s) {return truckAge(s)>=truckTurnaround-1e-8}
function shippingTruckReady(s) {
  const hold=s.network.traffic?.shipment
  return shippingTruckReturned(s)&&!(hold?.event===truckEvent(s)&&hold.roadRecovery)
}
function boxedGoods(o) {
  const route=o&&!o.internal&&productionRecipe(o.product)
  return route?.delivery==='truck'&&route.family!=='vehicle'
}

// Old saves already have a haulier on the way. Oversized goods retain their dedicated pickup too.
function sidePickup(s) { return s.freight?.find(o=>o.hauled===undefined) }
function hauled(o) { return o.hauled??o.firstDrop?.qty??0 }

function sideDispatchLots(s) {
  return [...(s.freight||[]),...s.lines].filter(o=>o.truckReady!==undefined)
}

function dispatchPalletLot(s) {
  const load=s.sideDispatch
  if(load) return s.lines.find(o=>o.lotId===load.lotId)||s.freight?.find(o=>o.lotId===load.lotId)
}

function sidePackingLot(s,line) {
  const freight=s.freight?.find(lot=>lot.line===line.id&&(sideTableStock(s,lot)||!line.remaining))
  return freight||(line.remaining?line:undefined)
}
function sideTableStock(s,o) {
  const load=s.sideDispatch
  const inTransit=load&&load.lotId===o.lotId&&load.stage!=='collect'?load.n:0
  return Math.max(0,o.qty-(o.remaining||0)-(o.truckReady??hauled(o))-inTransit)
}

function loadingUnits(s) {
  return s.sideDispatch?.stage==='forks'?s.sideDispatch.n:s.lift.load
}

// Only one holder draws the pallet during the transfer onto the flatbed.
const craneHandoff=.9
function onHook(s) {
  const {hoist,progress}=s.lift
  return hoist==='direct'?progress>=.5:hoist==='relay'&&progress>=craneHandoff
}
function liftCargo(s) {
  return onHook(s)?0:loadingUnits(s)
}

function liftCargoLot(s) {
  return s.sideDispatch?.stage==='forks'?dispatchPalletLot(s):dispatchLot(s)
}

// The dock, loader and shipping worker serve all lines. A truck trip on its own
// is normal. Once a loaded fork has to wait, the next handover is blocked too.
const dispatchStops={
  truck:{node:'ship',cause:'truck',reason:'Verladung wartet auf Lkw',name:'Versand-Lkw',stock:'Ladung'},
  road:{node:'lift',cause:'road',reason:'Wartet auf freien Weg'},
  lift:{node:'lift',cause:'staff',reason:'Versand unbesetzt'},
  hand:{node:'hand',cause:'staff',reason:'Versand unbesetzt',name:'Versand'}
}

function dispatchBlock(s) {
  if(s.incident||s.strike) return
  if(loadingUnits(s)&&!shippingTruckReady(s)) return 'truck'
  if(s.lift.blocked) return 'road'
  if((loadingUnits(s)||s.atLift||sidePalletAtStand(s))&&!loadingStaff(s,dispatchPalletLot(s)||dispatchLot(s))) return 'lift'
  if(!employee(s,6)&&(s.packed>s.atLift||sideDispatchLots(s).some(o=>sideTableStock(s,o)))) return 'hand'
}

// Packed orders still need a final handover even after their production resources are free.
function awaitingDispatch(s,lot) {
  return lot&&boxedGoods(lot)&&(lot===dispatchLot(s)?
    packedOnLine(s,lot)>=lot.qty&&loadedMain(s)<lot.qty:lot.hauled!==undefined)
}

function craneDriver(s,x) {
  if(!x) return
  const duties=maps.get(s)?.duties
  return s.workers.find(w=>{
    if(w.job!=='Versand'||w.post>=0||!w.onDuty||w.training||w.sick||w.plantId||!atWork(w,'crane')) return false
    const duty=duties?.get(w.serial)
    return duty?.crane===x&&w.agent.x===duty.spot[0]&&w.agent.y===duty.spot[1]
  })
}
function directReach(crane) {
  return rollerCrane(crane)||palletStand.x>=crane.x&&palletStand.x<crane.x+crane.w&&trolleyStand[1]+2===crane.y
}
function loadingMode(s,lot=dispatchLot(s)) {
  if(s.lift.progress) return s.lift.hoist
  if(!boxedGoods(lot)||!deviceActive(s,'crane')) return
  const x=shippingDock(s,lot)
  if(!craneDriver(s,x)) return
  const crane=s.objects.find(o=>o.type==='crane'&&o.x===x&&servesProcess(s,o))
  if(crane) return directReach(crane)?'direct':'relay'
}
function loadingStaff(s,lot) {
  return employee(s,7)||loadingMode(s,lot)==='direct'
}
const directSeconds=1.8
function loadingLimit(s,model=liftModel(s),lot=dispatchLot(s)) {
  return loadingMode(s,lot)==='direct'?2*palletUnits:motorLoad('lift',model)
}
function liftTravelDays(s,model=liftModel(s),lot=dispatchLot(s)) {
  return (loadingMode(s,lot)==='direct'?directSeconds:liftCycle(s,shippingDock(s),model).seconds)/secondsPerDay
}

// Only one main lot owns the carts, tables, forklift and loading bay at a time.
function dispatchLot(s) { return s.runout||s.job }
function loadedMain(s) { return s.runout?.delivered??s.delivered }
function waitingMainCargo(s) {
  const lot=dispatchLot(s)
  return boxedGoods(lot)?loadedMain(s)-hauled(lot):0
}

// The two gates have independent queues. Count only the trips ahead of this lot at its own gate.
function pickupWait(s,cargo) {
  let side=0,units=waitingMainCargo(s)
  for(const lot of s.freight) {
    if(lot.hauled===undefined) side+=Math.max(0,dedicatedPickupSeconds-lot.elapsed)
    else units+=lot.qty-lot.hauled
    if(lot===cargo) break
  }
  if(cargo.hauled===undefined) return side
  return truckWait(s)+truckPeriod(s)*Math.floor((units-1)/truckLimit(s))
}

function lastTruckUnits(s,units) {
  return units>0?1+(units-1)%truckLimit(s):0
}

// The final trip of preceding freight may have room for part or all of the next lot.
function sideGateAfter(s,lot,aboard,load) {
  const turns=Math.max(0,Math.ceil((aboard+lot.qty-hauled(lot))/truckLimit(s))-1)
  return load+truckPeriod(s)*turns/secondsPerDay
}

// Packaging can overlap the earlier trips, but the last pickup still needs a free gate.
function sideGateReady(s,lot,pickups) {
  const shared=boxedGoods(lot)
  const trips=shared?Math.ceil((lot.qty-hauled(lot))/truckLimit(s)):0
  let gate=shared?truckWait(s)+truckPeriod(s)*(trips-1):0
  for(const cargo of s.freight||[]) {
    if(shared!==(cargo.hauled!==undefined)) continue
    gate=Math.max(gate,pickupWait(s,cargo)+(shared?truckPeriod(s):0))

    // The remaining bench pallets of earlier boxed lots join the shared truck first.
    const plan=shared&&pickups.get(cargo)
    if(plan?.load!=null) gate=Math.max(gate,motionSeconds(sideGateAfter(s,lot,plan.aboard,plan.load)-s.time))
  }
  return s.time+gate/secondsPerDay
}

// Derive the manifest from each lot's actual progress, never from product totals. Any excess stays on the ramp.
function loadingList(s) {
  const rows=[]
  let n=0
  function add(lot,ready,line) {
    const sent=hauled(lot)
    const now=Math.min(ready-sent,truckLimit(s)-n)
    if(now>0) {
      rows.push({lot,line,now,done:sent+now})
      n+=now
    }
  }
  const lot=dispatchLot(s)
  if(boxedGoods(lot)) add(lot,loadedMain(s),0)
  for(const o of s.freight||[]) if(o.hauled!==undefined) add(o,o.truckReady??o.qty,o.line)
  for(const l of s.lines) if(l.remaining&&boxedGoods(l)) add(l,l.truckReady??l.qty-l.remaining,l.id)
  return {n,rows}
}

// Keep the departing truck independent of edits to the next order and reloading the save.
function truckManifest(s,{n,rows}) {
  const items=rows.map(({lot,line,now,done})=>({
    product:lot.product,customer:lot.customer||lot.name,line,qty:lot.qty,now,done,
    due:lot.spot?null:lot.due,lotId:lot.lotId
  }))
  return {id:items[0].product,n,total:truckLimit(s),items}
}

function departLoaded(s,load) {
  const shipment=truckManifest(s,load)
  s.shipment={...shipment,departed:s.time}
  if(s.motorPool?.truck) s.shipment.motor=loadingTruck(s)
  for(const {lot,line,done} of load.rows) {
    if(done<lot.qty) {
      lot.hauled=done
      recordLotSales(s,lot,done)
    }
    else if(line) finishPickup(s,lot,shippingBay(s))
  }
  reserveShipmentBay(s)
}

// Load the next truck as soon as it returns, even if the main line is idle or its operator is absent.
function collectGoods(s) {
  const lot=dispatchLot(s)
  if(!s.lines.length&&!s.freight?.length&&(!lot||loadedMain(s)-hauled(lot)<truckLimit(s))) return
  if(s.incident||s.strike||s.outbound||!shippingTruckReady(s)) return
  const load=loadingList(s)
  if(load.n===truckLimit(s)||load.rows.some(r=>r.line&&r.done===r.lot.qty)) departLoaded(s,load)
}

function truckCargo(s,departure) {
  // Changing bays keeps the current manifest on board in both directions.
  if(s.network.traffic?.shipment?.loading) departure=truckTurnaround
  if(departure<2.5&&s.shipment) return {total:s.shipment.n,...s.shipment,last:true}
  if(departure>=5) {
    const load=loadingList(s)
    if(load.n) return truckManifest(s,load)
  }
  const lot=dispatchLot(s)
  if(boxedGoods(lot)) return truckManifest(s,{n:0,rows:[{lot,line:0,now:0,done:hauled(lot)}]})
  if(lot&&!lot.internal) return {id:lot.product,n:loadedMain(s),total:lot.qty}
  return {id:s.product,n:0,total:s.lines.some(l=>l.remaining&&boxedGoods(l))?truckLimit(s):0,items:[]}
}
function loadingProgress(id,loaded,total) {
  return total?loaded+' von '+total+' '+products[id].name+' verladen.':'Kein Auftrag'
}

// A custom ramp supersedes either original entrance. The stockroom stays put.
function receivingBay(dock,s) {
  if(dock) return [dock+.9,12.4,1.3]
  return s?.eastGate?[14.24,-3.42,1.3]:[-3.48,8.7,1.3]
}
function eastLane(x,y) {return x>=13&&x<16&&y>=-17&&y< -1}

// The original east yard stacks pairs of pallets between two working aisles.
function stockArea(s) {return s.fittings[7]}
function stockPoint(s) {return stockArea(s).access||(s.eastGate?[12,-4]:[1,9])}
function stockDrop(s) {return stockArea(s).drop||(s.eastGate?[12,-4]:[-1,10])}
function stockPallet(o,i) {
  if(o.w===1) return [o.x+.5,o.y+.5+2*(i%3),i>=3?.98:0]
  return [o.x+.5+Math.floor(i/o.d),o.y+o.d-.5-i%o.d,0]
}

// The street and the renderer must agree on the trucks' positions, including reversing at the dock.
function receivingPosition(s) {
  const order=s.purchase
  if(order&&sharedLane(order.dock,shippingDock(s))) return
  const left=order?motionSeconds(order.arrives-s.time):0
  const since=gateTime(s,'receipt',s.lastReceipt)
  if(!order&&since>receivingDeparture) return
  const travel=order?Math.max(0,left-receivingDockPause):Math.max(0,since-.88)
  if(travel>3.9) return
  const dock=order?order.dock:s.unloadAt
  const [x,bayY]=receivingBay(dock,s)
  if(s.eastGate&&!dock) return {x,y:bayY-travel*2.7,east:true,left}

  // Express deliveries have only four seconds at a ramp. Start beyond the cycle lane even then.
  const approach=order?.vendor===2&&dock?4.6:3.2
  return {x,y:bayY+travel*approach,dock,left}
}
function shippingPosition(s) {
  const departure=truckAge(s)
  const [x,y]=shippingBay(s)
  return {x,rear:portalBay(s)||rearDock(s,shippingDock(s)),y:y+(departure<truckTurnaround?Math.min(departure,truckTurnaround-departure)**2*shippingCurve:0),departure}
}
function pickupPosition(s,dt=0) {
  const pickup=sidePickup(s)
  if(!pickup) return
  const [x,y]=sideGate
  const elapsed=pickup.elapsed+dt
  return {x:x+Math.max(0,3-elapsed,elapsed-6)**2*.91,y}
}

function staffOnMap(s,w) {
  return w&&!w.plantId&&w.onDuty!==false&&!w.training&&!w.sick&&s.incident?.victim!==w.serial&&
    (w.agent||w.post===2||w.post===7)
}

function staffPoint(s,w) {
  if(!w) return officeDesk(s)
  const a=w.agent
  if(a) return [a.x+.5+a.dx*a.frac,a.y+.5+a.dy*a.frac,1.25]
  if(w.post===7) {
    const lift=liftPosition(s)
    return [lift.x,lift.y,1.3]
  }
  if(w.post===2) return [s.cart.x+.5,s.cart.y+.5,1.3]
  return officeDesk(s)
}

// Stock includes goods at the receiving bay and in the press feeder. Count each blank only once.
function availableBlanks(s,product) {
  const unloading=s.receipt?.product===product?s.receipt.qty:0
  return Math.max(0,unassigned(s,'blank',product,s.stock[product])-unloading)
}

function atWork(w,activity) {
  return w?.agent?.activity===activity&&atStation(w.agent)
}

// The first lorry drops a starter pallet directly at the presses.
function starterPallet(s,p) {
  return s.lastReceipt<0?Math.min(feederTarget(s),24,p.qty):0
}

function starterShopLoad(s,o,product) {
  const feed=shopMaterials[o.type]
  if(feed?.[0]!==product||o.buildUntil>s.time||inputLoad(s,-cell(o.x,o.y),'blank')) return 0
  return Math.min(cartStage(s).units,shopInputLimit(s,o)-Number(!!o.cuts),Math.ceil(partsTarget(s,o.type)/feed[1]))
}

function receiveBlanks(s,p) {
  const receiver=employee(s,8)
  if(s.receipt||s.incident||s.strike||!atWork(receiver,'receive')) return false
  // Only a delayed truck costs the receiving shift its meal. A slow walk to a punctual truck doesn't.
  if(s.talks&&s.dinner?.month===s.month&&Number.isFinite(p.lunchDue)&&p.arrives>p.lunchDue+.25&&
      (!s.missedMeal||s.month-s.missedMeal.month>=12)) {
    s.missedMeal={receiver:receiver.serial,month:s.month}
  }
  if(p.qty) {
    valueDelivery(s,p)
    const key='raw:'+p.product+':dock'
    countMeter(s,key+':road',p.qty)
    countMeter(s,key+':loads')
    if(p.arrives) {
      countMeter(s,key+':seen')
      countMeter(s,key+':days',s.time-p.arrives+deliveryDays(p.vendor,p.dock))
    }
  }
  s.stock[p.product]+=p.qty

  const starter=p.product===s.product?starterPallet(s,p):0
  if(starter) {
    meterInput(s,0,'blank',starter,flowReceive(s,p.product,starter,s.time,true))
    s.feeder={product:p.product,qty:starter}
  }
  s.receipt={product:p.product,qty:p.qty-starter}
  meterBegin(s,'arrival')

  // The same founding delivery can stage a first load at each installed cutting station.
  if(starter&&s.job?.product===p.product) {
    let extra=p.qty-s.job.qty
    for(const o of s.objects) {
      if(extra<=0) break
      const to=-cell(o.x,o.y),qty=Math.min(extra,s.receipt.qty,starterShopLoad(s,o,p.product))
      if(!qty) continue
      s.partLoads.push({type:'blank',product:p.product,to,qty})
      meterInput(s,to,'blank',qty,flowReceive(s,p.product,qty,s.time,true))
      s.receipt.qty-=qty
      extra-=qty
    }
  }
  if(p.parts) {
    const rest=[]
    for(const {type,qty} of p.parts) {
      const first=Math.min(starter,qty)
      if(first) storeSupply(s,type,first)
      if(qty>first) rest.push({type,qty:qty-first})
    }
    if(rest.length) s.receipt.parts=rest
  }
  return true
}

function storeSupply(s,type,qty) {
  const starts=s.lineMeters?.starts
  flowPut(s,'supply:'+type,qty,{at:starts?.arrival,origin:starts?.arrival,ride:starts?.['arrival:walk']||0,work:0})
  const stock=s.network.supplied??={}
  stock[type]=(stock[type]||0)+qty
}

function receivingStand(s,dock) {
  return dock==null?stationPoint(s,8):[dock,11]
}
function receivingGoal(s) {
  if(s.receipt) return [...stockDrop(s),'Material einlagern','unload','material']
  const dock=s.purchase?.dock
  const task=dock!=null?'Lkw an der Rampe annehmen':s.purchase?'Lieferschein prüfen':'Wareneingang prüfen'
  return [...receivingStand(s,dock),task,'receive']
}

// The last blank on a line cannot also be cut up for spare parts.
function assemblyBlanks(s,id,local) {
  let n=s.job?.product===id?s.job.qty-Math.max(...activeStations(s).map(p=>p.made)):0
  for(const l of s.lines) if(l.remaining&&l.product===id) n+=lineRawNeed(l)
  if(n>0&&s.stock[id]<=n+cartStage(s).units&&(local||s.objects.some(o=>shopMaterials[o.type]?.[0]===id&&!o.stopped))) {
    local??=shopDemand(s).get(id)
    if(local?.needed) {
      const stock=s.stock[id]-local.needed
      if(!s.network.buyParts) return Math.min(n,Math.max(1,stock))

      // Release stock for the shop only while timed deliveries cover the running assembly.
      const forecast=stockForecast(s,id,new Map())
      const remaining=n-Math.max(1,stock)
      if(!forecast.rate||remaining<=0) return n
      const cover=Math.max(0,forecast.cover-motionSeconds(local.needed/forecast.rate))
      const plan=replenishmentWindow(s,{...forecast,cover},incomingSupplies(s,id),remaining)
      const covered=plan.cover-cover>=motionSeconds(remaining/forecast.rate)
      if(covered) return n-remaining
      if(s.autoBuy&&!supervision(s,0,'buying')&&employee(s,8)&&plan.margin>=motionSeconds(1)) {
        const qty=Math.min(remaining,cartStage(s).units)
        const {available,price}=reorderLimits(s)
        if(affordableBlanks(s,id)>=qty&&blankCost(s,id,qty)<=available&&offer(s,id)<=price) return n-remaining
      }
    }
  }
  return Math.max(0,n)
}

// A shared shelf must leave surplus blanks available to the other line after the final stroke.
function feederAllocation(s) {
  if(!s.lines.some(l=>l.product===s.product&&l.remaining)&&
    !s.objects.some(o=>shopMaterials[o.type]?.[0]===s.product)) return Infinity
  if(!s.job) return 0
  return Math.min(assemblyBlanks(s,s.product),Math.max(0,s.job.qty-Math.max(...activeStations(s).map(p=>p.made))))
}

function stockPickupDays(s,drop,pace,from=drop) {
  const m=mapOf(s),store=stockPoint(s)
  return coverWalk(m,from,store,pace)+coverWalk(m,store,drop,pace)
}

// A dedicated input cart can bring the first load while the warehouse is unstaffed.
function mainRefill(s,product=s.product) {
  const keeper=employee(s,5)
  const driver=staffIndex(s).roster.find(w=>mainBlankHandler(s,w,product)&&
    w.onDuty!==false&&!w.sick&&!w.training&&shiftTrade(w)==='Transport')
  const drop=feederPoint(s)
  const warehouse=keeper?stockPickupDays(s,drop,walkingPace(keeper)):Infinity
  const cart=driver?stockPickupDays(s,drop,cartWalkingPace(s,driver)):Infinity
  return cart<warehouse?{days:cart,capacity:cartStage(s).units}:{days:warehouse,capacity:24}
}

// The warehouse uses a larger handcart. The existing reorder point limits
// a full trip so collecting stock never waits past the last safe departure.
function warehouseBatch(s,rule=ruleFor(s,null,'blank'),w=employee(s,5)) {
  const qty=s.feeder.qty,target=feederTarget(s)
  if(!s.job) return pickupPlan(rule,24,0,0,false)
  const {rate,phase,remaining}=mainBlankDemand(s)
  const feed=feederPoint(s),from=w?.agent?[w.agent.x,w.agent.y]:feed
  const days=w&&rate>0&&qty<target?stockPickupDays(s,feed,walkingPace(w),from):Infinity
  const inTime=Number.isFinite(days)?Math.ceil(phase+rate*(days+1)):0
  const minimum=target<=10?Math.floor(target/2):target-10
  const refill=Math.min(target-1,Math.max(minimum,inTime))
  const ready=Math.max(0,Math.min(availableBlanks(s,s.product),feederAllocation(s),remaining)-qty)
  const space=Math.max(0,target-qty)

  // The protected supply covers consumption on the walk. Its slots cannot
  // be promised at departure. A pending truck is not a last partial batch.
  const due=Math.max(0,Math.min(remaining,feederAllocation(s))-qty)
  const pending=supplierQuantity(s,s.product)||s.receipt?.product===s.product
  const capacity=Math.min(24,target)
  const limit=Math.min(capacity,target-refill,pending?due:Math.min(ready,due))
  const plan=pickupPlan(rule,limit,ready,space,qty<=inTime)
  if(!rule) plan.take=qty<=refill?Math.min(24,ready,space):0
  else if(plan.take) plan.take=Math.min(capacity,ready,space)
  plan.capacity=capacity
  return plan
}

function warehouseGoal(s,w=employee(s,5)) {
  const feed=feederPoint(s)
  if(s.restock) return [...feed,finishingLine(s)?'Material bereitstellen':'Pressen bestücken','supply','material']

  const qty=s.feeder.qty
  if(s.job&&qty<feederAllocation(s)&&availableBlanks(s,s.product)>qty) {
    // Keep an accepted pickup. A shorter remaining walk must not make the worker turn back.
    if(w?.agent?.activity==='fetch') return [...stockPoint(s),'Rohmaterial abholen','fetch']

    if(warehouseBatch(s,ruleFor(s,null,'blank'),w).take) return [...stockPoint(s),'Rohmaterial abholen','fetch']
  }
  return [...feed,finishingLine(s)?'Vorrat prüfen':'Vorrat an den Pressen prüfen','work']
}

// Stand alongside the head of the rollers. The two pallet positions are never walking destinations.
const dispatchStand=[9,8]
function dispatchSpot(s) {
  const m=mapOf(s)
  if(!m.dispatch) {
    const dock=activeDock(s,'Versand')
    const path=dock&&rearDock(s,dock.x)&&rearApproach(dock.x)
    const open=[dispatchStand,[10,7],[11,8],[9,7],[11,7]].filter(p=>m.costs[cell(...p)])

    // If all three faces are enclosed, use the same accessible corner as the adjoining rack.
    if(!path&&!open.some(p=>Math.abs(p[0]-10)+Math.abs(p[1]-8)===1)) open.unshift(nearGoal(m,[9,9]))
    m.dispatch=open.find(p=>!path||!onRearPath(path,...p))||open[0]||dispatchStand
  }
  return m.dispatch
}
const rollerSeconds=.68
function advanceRollers(s,seconds) {
  const lift=s.lift
  if(!lift.rolling) return
  if(!s.atLift&&!sidePalletAtStand(s)) delete lift.rolling
  else if(!loadingUnits(s)||lift.progress>=(lift.rear?.62:.59)) {
    lift.rolling-=seconds
    if(lift.rolling<=0) delete lift.rolling
  }
}
function sideDispatchPoint(s,o) {
  const id=o.line??o.id,bench=lineBench(s,id)
  const m=mapOf(s),distances=flow(m,cell(...dispatchSpot(s)))
  const reachable=p=>p&&m.costs[cell(...p)]&&distances[cell(...p)]!==65535
  if(!bench) {
    const point=o.dispatchPoint&&nearGoal(m,o.dispatchPoint)
    return reachable(point)?point:undefined
  }
  const reserved=new Set()
  for(const l of s.lines) for(const p of l.points||[]) if(p) reserved.add(cell(...p))
  for(const p of stationPoints(s)) reserved.add(cell(...p))
  const spots=workSpots(m,bench,reserved)
  const first=spots.filter(reachable).sort((a,b)=>distances[cell(...a)]-distances[cell(...b)])[0]
  if(first) return first
  const handover=s.lines.find(l=>l.id===id)?.points?.[3]
  if(reachable(handover)) return handover
}

// Estimate the final delivery separately from production, since earlier pallets travel while the bench works.
function sideDispatchTiming(s,source,n,{safe=false,live=false}={}) {
  const total={tail:0,days:0,issue:''}
  if(!n) return total
  const dispatcher=employee(s,6)
  if(!loadingStaff(s,source)) return {...total,issue:'Versand unbesetzt'}
  if(s.lift.blocked) return {...total,issue:'Wartet auf freien Weg'}

  // Once the last pallet has reached the apron, a second trip to the bench is unnecessary.
  const model=ownedMotor(s,'lift'),travel=liftTravelDays(s,model,source)
  const load=live?s.sideDispatch:null
  if(load&&load.lotId===source.lotId&&load.n===n&&['stage','pickup','forks'].includes(load.stage)) {
    const progress=s.lift.progress
    const tail=liftTravelDays(s,liftModel(s),source)*(1-progress)+(load.stage==='stage'&&progress?travel:0)
    return {tail,days:tail,issue:''}
  }
  if(!dispatcher) return {...total,issue:'Versand unbesetzt'}
  const point=sideDispatchPoint(s,source)
  if(!point) return {...total,issue:'Wartet auf freien Weg'}
  const m=mapOf(s),speed=walkingPace(dispatcher),stand=dispatchSpot(s)
  const trip=target=>coverWalk(m,stand,target,speed)+coverWalk(m,target,stand,speed)+travel
  const tail=trip(point)
  if(!Number.isFinite(tail)) return {...total,issue:'Wartet auf freien Weg'}
  const pallet=safe?palletUnits:loadingLimit(s,model,source)
  const turns=Math.ceil(n/pallet)

  // The shared dispatcher gives the main line a turn between side pallets when its bench is ready.
  const main=dispatchLot(s)
  const ahead=safe&&boxedGoods(main)?Math.min(turns,Math.ceil((main.qty-loadedMain(s))/palletUnits)):0
  const shared=ahead?trip(nearGoal(m,s.fittings[2].drop||[9,6])):0
  return {tail,days:turns*tail+(Number.isFinite(shared)?ahead*shared:0),issue:''}
}

function carryingDispatch(s) { return s.toLift||s.sideDispatch?.stage==='carry' }

function dispatchGoal(s) {
  if(carryingDispatch(s)) return [...dispatchSpot(s),'Palette zum Stapler bringen','stage','goods']
  const pallet=s.sideDispatch
  if(pallet?.stage==='collect') {
    const lot=dispatchPalletLot(s),point=lot&&sideDispatchPoint(s,lot)
    if(point) return [...point,'Verpackte Ware abholen','collect']
  }
  return [...(s.fittings[2].drop||[9,6]),'Verpackte Ware abholen','collect']
}

function sidePalletAtStand(s) {
  const p=s.sideDispatch
  return p?.stage==='stage'||p?.stage==='pickup'?p.n:0
}

// In the final ten days there is time for about two forklift runs. Send the bonus pallet even if short.
function dispatchTarget(s) {
  const size=dispatchLot(s)?.qty
  if(s.month===1&&s.time>=2*MONTH-10&&rushPending(s)&&s.delivered<24) return 24
  return size
}

// Transfer only on arrival, including after breaks, shift changes and an interrupted journey.
function handovers(s) {
  s.atLift??=0
  s.toLift??=0
  s.boxes??=18
  if(s.feeder?.product!==s.product) {
    s.feeder={product:s.product,qty:0}
    s.restock=false
  }
  const open=!(stockArea(s).buildUntil>s.time)
  if(open&&s.receipt&&atWork(employee(s,8),'unload')) {
    for(const {type,qty} of s.receipt.parts||[]) storeSupply(s,type,qty)
    const starts=s.lineMeters?.starts
    if(starts?.arrival!=null) {
      flowReceive(s,s.receipt.product,s.receipt.qty,starts.arrival)
      delete starts.arrival
      delete starts['arrival:walk']
    }
    s.receipt=null
  }
  const warehouse=employee(s,5)
  if(open&&!s.restock&&atWork(warehouse,'fetch')) {
    // Reserve only this lot's share. Leave surplus stock available to other lines.
    meterBegin(s,inputMeterKey(s,0,'blank'))
    if(ruleFor(s,null,'blank')) {
      const due=s.job?Math.min(feederAllocation(s),mainBlankDemand(s).remaining):0
      s.feeder.incoming=Math.min(24,freeStock(s,0,s.product),Math.max(0,due-s.feeder.qty))
    }
    s.restock=true
  }
  if(atWork(warehouse,'supply')&&s.restock) {
    const previous=s.feeder.qty
    const amount=s.feeder.incoming??24
    s.feeder.qty=Math.min(availableBlanks(s,s.product),Math.max(previous,feederTarget(s)),previous+amount)
    delete s.feeder.incoming
    flowFeeder(s,s.feeder.qty-previous)
    meterInput(s,0,'blank',s.feeder.qty-previous)
    s.restock=false
  }
  if(s.feeder.qty&&(s.lines.length||s.departments)) s.feeder.qty=Math.min(s.feeder.qty,feederAllocation(s))

  // Empty cartons travel from the shelf with the second packer.
  const packer=employee(s,4)
  if(atWork(packer,'cartons')) s.bringBoxes=true
  if(s.bringBoxes&&atWork(packer,'pack')) {
    s.boxes+=18
    s.bringBoxes=false
  }

  // Packed, in transit and waiting for the forklift are subsets of the same finished stock.
  dispatchHandovers(s)
}

function dispatchHandovers(s) {
  const dispatcher=employee(s,6)
  if(!dispatcher) return
  const pallet=s.sideDispatch,side=dispatchPalletLot(s)
  if(pallet&&!side) delete s.sideDispatch
  if(side&&(s.strike||s.incident||pallet.stage==='pickup'||pallet.stage==='forks')) return
  if(side&&pallet.stage==='collect') {
    const point=sideDispatchPoint(s,side),a=dispatcher.agent
    if(point) {
      if(atWork(dispatcher,'collect')&&a.x===point[0]&&a.y===point[1]) {
        passUnits(s,side,'collect',pallet.n,side.truckReady)
        pallet.stage='carry'
      }
      return
    }

    // A changed layout may cut off a table before collection. Leave its stock at the bench.
    delete s.sideDispatch
  }
  if(side&&pallet.stage==='carry') {
    if(atWork(dispatcher,'stage')) {
      passUnits(s,side,'hand',pallet.n,side.truckReady)
      pallet.stage='stage'
      s.lift.rolling=rollerSeconds
    }
    return
  }
  const ready=s.packed-s.atLift
  const sent=loadedMain(s)+s.lift.load+s.atLift,target=dispatchTarget(s)
  const mainReady=ready>0&&(ready>=palletUnits||sent<target&&sent+ready>=target)
  const free=bufferLimit(s,'lift')-s.atLift-sidePalletAtStand(s)
  const christmas=rushPending(s)&&s.month===1&&s.time>=2*MONTH-10
  if((s.lines.length||s.freight?.length)&&!s.toLift&&free>0&&!christmas&&!s.strike&&!s.incident&&
     (!mainReady||s.sideDispatchNext)&&!s.sideDispatch) {
    for(const o of sideDispatchLots(s)) {
      const n=sideTableStock(s,o)
      if(n<palletUnits&&(o.remaining||!n)||!sideDispatchPoint(s,o)) continue
      s.sideDispatch={lotId:o.lotId,n:Math.min(loadingLimit(s,liftModel(s),o),free,n),stage:'collect'}
      delete s.sideDispatchNext
      return
    }
  }
  if(!s.toLift&&mainReady&&free>0&&atWork(dispatcher,'collect')) {
    const a=dispatcher.agent,table=nearGoal(mapOf(s),s.fittings[2].drop||[9,6])
    if(a.x===table[0]&&a.y===table[1]) {
      s.toLift=Math.min(2*palletUnits,ready,free)
      passUnits(s,dispatchLot(s),'collect',s.toLift,sent)
      if(s.lines.length) s.sideDispatchNext=true
    }
  }
  if(s.toLift&&atWork(dispatcher,'stage')) {
    passUnits(s,dispatchLot(s),'hand',s.toLift,sent)
    if(!s.atLift&&!sidePalletAtStand(s)) s.lift.rolling=rollerSeconds
    s.atLift+=s.toLift
    s.toLift=0
  }
}

// Workmates meet in a quiet moment. Meeting times are independent of the market's random stream.
function planBreak(s,m) {
  const a=regular(s,5),b=regular(s,6)
  const now=s.time
  if(!s.talks||!a||!b||s.incident||s.strike) {
    s.meeting=null
    s.nextMeeting=now+12
    return
  }
  const visit=s.briefings?.current
  const visitor=visit?.remote?null:visit?.serial
  if(!a.agent||!b.agent||a.serial===visitor||b.serial===visitor) {
    s.meeting=null
    return
  }

  // Yield the doorway when the same cart must also feed a starved upstream shop.
  const upstream=s.cart.stopped&&s.job&&toolChains[s.product].some(type=>{
    const input=departments[type][5]
    return input&&freeParts(s,input)>=2&&m.roster.some(w=>w.department?.type===type&&
      !inputLoad(s,w.department.receiver,input))
  })
  if(upstream||s.job&&s.product&&partLists[s.product].some(type=>!inputLoad(s,0,type)&&
      (freeParts(s,type)||freeKits(s,componentFor(s.product,type))))) {
    s.meeting=null
    s.nextMeeting=now+12
    return
  }

  // Keep the dispatcher free until the last Christmas pallet reaches the truck.
  if(s.network.holiday==='offen'&&s.packed+s.lift.load+s.delivered>=dispatchTarget(s)) {
    s.meeting=null
    return
  }
  if(s.meeting&&s.meeting.revision!==s.revision) s.meeting=null
  if(s.meeting) {
    const pair=s.meeting
    const urgent=!!s.sideDispatch||s.packed-s.atLift>=10||s.job&&loadedMain(s)+s.packed+s.lift.load===dispatchLot(s).qty
    if(!urgent&&atWork(a,'talk')&&atWork(b,'talk')) {
      pair.until??=now+pair.duration

      // Allow a greeting before choosing a topic so the pair can see the queue forming behind them.
      if(!pair.talkId&&now<pair.until&&now>=pair.until-pair.duration+1) {
        const place=pair.spots[0][0]===wallX&&pair.spots[0][1]===5?'door':'bench'
        pair.talkId=recordTalk(s,a,b,pair.until,place).id
      }
    }
    if(!urgent&&now<(pair.until||pair.timeout)) return
    s.meeting=null
    s.nextMeeting=now+12+Math.floor((now*71+a.serial*13+b.serial*19)%17)
  }

  // Meet after the first delivery, before the loaded trolley reaches the doorway.
  if(now<(s.nextMeeting??3)||s.sideDispatch||s.toLift||s.restock||a.agent.cargo||s.packed>s.atLift+4||s.job&&s.feeder.qty<12) return

  // Use only pairs of walkable seats both colleagues can actually reach.
  const eligible=spot=>m.costs[cell(...spot)]&&[a,b].every(w=>{
    const from=cell(w.agent.x,w.agent.y)
    return flow(m,cell(...spot))[from]<65535
  })
  let spots=[[5,5],[6,5]]
  for(const seat of s.objects) {
    if(seat.type!=='seat') continue
    const pair=seat.rot?[[seat.x+1,seat.y],[seat.x+1,seat.y+1]]:[[seat.x,seat.y+1],[seat.x+1,seat.y+1]]
    if(pair.every(eligible)) {
      spots=pair
      break
    }
  }
  const sociable=(a.trait===1?1:0)+(b.trait===1?1:0)
  const duration=5+sociable*4+Math.floor((now*73+a.serial*11+b.serial*7)%7)
  s.meeting={spots,duration,timeout:now+13,revision:s.revision}
}

function meetingGoal(s,post) {
  const [x,y]=s.meeting.spots[post-5]
  const friend=regular(s,post===5?6:5)
  return [x,y,'Plaudert mit '+friend.name.split(' ')[0],'talk']
}

// A conversation on the floor needs a real neighbour. Each person has their own cooldown.
function encounters(s,workers) {
  if(!s.talks||s.incident||s.strike||workers.length<11) return
  const idle=new Map()
  let best
  for(const w of workers) {
    const a=w.agent
    if(w.post>=0||w.lineId||w.department||w.breakEnd>s.time||w.chatAfter>s.time||!a||a.reliefFor!=null||a.dx||a.dy) continue
    if(w.job==='Forschung'&&s.research||w.job==='Instandhaltung'&&s.presses.some(p=>p.service)) continue
    const x=cell(a.x,a.y)
    for(const delta of [64,-64,1,-1]) {
      const friend=idle.get(x+delta)
      if(!friend||w.trait!==1&&friend.trait!==1) continue
      const until=s.time+2+(friend.serial+w.serial)%4
      for(const [person,partner] of [[w,friend],[friend,w]]) {
        person.chatUntil=until
        person.chatAfter=until+20+person.serial%17
        person.chatWith=partner.name.split(' ')[0]
        person.turn=person===w?Math.sign(delta):Math.sign(-delta)
      }

      // Only select the exchange to display. All the real encounters still take place.
      if(!(s.conversations?.[0]?.until>s.time)&&best?.recent!==0) {
        const recent=lastExchange(s,w,friend)
        if(!best||recent<best.recent) best={w,friend,until,recent}
      }
      idle.delete(x+delta)
      break
    }
    if(!(w.chatUntil>s.time)) idle.set(x,w)
  }
  if(best) recordTalk(s,best.w,best.friend,best.until,'floor')
}

// A crossing worker has priority. Keep the actual near miss for the safety report.
function crossing(s,vehicle=liftPosition(s),ahead) {
  crossingPass(s,vehicle)
  const m=mapOf(s)
  m.liftBlocker=null
  m.liftAhead=null
  for(const w of m.carriers||m.roster||[]) {
    const a=w.agent
    if(!a||Math.abs(a.y+.5-vehicle.y)>3||Math.abs(a.x+.5-vehicle.x)>3) continue
    const body=walkerBody(a,a.x+a.dx*a.frac,a.y+a.dy*a.frac)
    const close=liftOverlap(vehicle,body,.08)

    // A worker who has begun a step needs room to finish crossing.
    const footfall=a.dx||a.dy?walkerBody(a,a.x+a.dx,a.y+a.dy):null
    if(!close&&!(ahead&&liftOverlap(ahead,body,.08))&&
      !(footfall&&(liftOverlap(vehicle,footfall,.08)||ahead&&liftOverlap(ahead,footfall,.08)))) continue
    m.liftBlocker=w.serial
    m.liftAhead=ahead

    // Ask only the person occupying the pedestrian's last retreat to make room.
    const trapped=a.wait>=liftYieldWait||a.activity==='idle'&&atStation(a)&&!driverLoad(s,w)
    m.liftExit=m.lift&&trapped?liftRetreat(a,m,true).exit:null
    if(close&&w.operatorId==null&&s.lift.crossing!==w.serial) {
      s.lift.crossing=w.serial
      s.endangered=w.serial
      noteCrossing(s,body,w)
      s.crossingPoint=[body.x,body.y]
      s.closeCalls=(s.closeCalls||0)+1
      if(s.closeCalls===1&&protection(s)<3) announce(s,'Beinaheunfall · '+w.name+' kreuzt die Staplerspur. Schutzzaun bauen!','warning','overlays')
    }
    return body
  }
  s.lift.crossing=null
  return false
}
