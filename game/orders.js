'use strict'

// A sample ends at the packing table. Count complete lots of twelve to smooth trolley batches.
function recordThroughput(s) {
  const j=dispatchLot(s)
  const made=loadedMain(s)+s.packed+s.lift.load

  // Switching products can leave the roster unchanged. Record the crew from the first observed pack.
  if(!j.sample) (s.cart.teams??={})[j.product]=driverIds(s,0,j.product)
  const sample=j.sample??={time:s.time,qty:made}
  if(made-sample.qty<12||s.time<=sample.time) return
  const samples=(s.rates??={})[j.product]??=[]
  samples.push(Math.max(.01,Math.round((made-sample.qty)*MONTH*100/(s.time-sample.time))/100))
  if(samples.length>6) samples.shift()
  j.sample={time:s.time,qty:made}
}

// A new lot can be in production while the outgoing lot is still being measured at packing.
function measuredProducts(s) {
  const ids=new Set(Object.keys(s.rates||{}).map(Number))
  ids.add(s.product)
  if(s.runout) ids.add(s.runout.product)
  return ids
}
function resetProductPace(s,id) {
  if(s.job?.product===id) delete s.job.sample
  if(s.runout?.product===id) delete s.runout.sample
  if(!s.rates?.[id]) return
  ;(s.previousRates??={})[id]=s.rates[id]
  delete s.rates[id]
}

// Do not splice a run on the old drive into the first twelve pieces on the new one.
function resetThroughput(s,o) {
  if(o.lineId) {
    const row=s.floorLog?.rates[o.lineId]
    if(row) row.current=0
    return
  }
  for(const id of measuredProducts(s)) if(feedsMainLine(s,o,id)) resetProductPace(s,id)
}

function setDriveSpeed(s,drive,speed) {
  if((drive.speed||1)===speed) return
  drive.speed=speed
  resetThroughput(s,serviceMachine(s,drive))
}

// Two stars match the standard pace of the founding crew.
function packingSkill(w) {
  return w?.ability?1+(w.ability-2)*.05:0
}

// An offer uses its own equipment, even while the floor is busy with an unrelated lot.
function forecastLine(s,id) {
  if(usesFoundingLine(s,id)) return {tools:s.presses}
  const installed=installedFinish(s,id)
  const type=finishType(id)
  const machine=installed||{type,name:buildables[type][0],health:100,speed:1}
  return {tools:[machine,machine],installed}
}

// Share the transport cycle and press speeds between quotations and the shop floor.
function feedCapacity(s,id,p,i,forecast=false) {
  return MONTH*pressAdvance(s,p,!i,1,forecast)*cycleTime(s.product)/cycleTime(id)
}
// Helpers can wrap boxes by hand. Only the extra work done at a relief table benefits from its drive.
function packingContribution(s,live,forecast=false,selected) {
  // A paused remodel can invalidate the walk map before the next shift assigns workers.
  const roster=live&&mapOf(s).roster
  let total=0
  for(let i=1;i<=2;i++) {
    const o=s.fittings[i]
    if(selected&&selected!==o) continue
    const w=employee(s,i+2)
    if(roster&&(o.buildUntil>s.time||!atWork(w,'pack'))) continue
    total+=(roster?airPace(s,w):1)*packingSkill(w)*hardwareRate(s,o,forecast)
  }
  if(selected?.fixture) return total
  let helpers=0,learners=0,tables=0
  if(roster) {
    const m=mapOf(s)
    for(const w of roster) if(atWork(w,'assist')) {
      if(department(w)==='Fertigung') {
        const duty=m.duties?.get(w.serial)
        if(duty?.bench&&s.waiting&&atWork(employee(s,duty.bench.fixture+2),'pack')&&
          w.agent.x===duty.spot[0]&&w.agent.y===duty.spot[1]) learners++
        continue
      }
      helpers++
      const table=m.relief?.get(w.serial),point=table?.spot
      if(point&&(!selected||table.bench===selected)&&point[0]===w.agent.x&&point[1]===w.agent.y)
        tables+=hardwareRate(s,table.bench)
    }
  } else if(s.objects.some(reliefTable)) {
    const assignments=mapOf(s).relief
    helpers=reservePackers(s).length
    for(const {bench} of assignments?.values()||[]) if(!selected||bench===selected) tables+=hardwareRate(s,bench,forecast)
  }

  // Untrained help counts half as much as a spare packer within the same two places.
  const hands=Math.min(2,helpers)
  return total+(selected?0:(hands+Math.min(2-hands,learners)*.5)*.45)+tables*.55
}
function tableCapacity(s,o,forecast=false) {
  const skill=packingContribution(s,false,forecast,o)
  return MONTH*.72*skill*conveyorRate(s)*(hasTech(s,16)?1.25:1)*patentSpeed(s,'pack','bench')
}
function mainCartRate(s,id,line,unloadDays) {
  const pickup=line.installed&&finishSpots(s,line.installed)[2]
  const stops=pickup?[pickup,deliveryPoint(s)]:[...cartStops(s),deliveryPoint(s)]
  let path=0
  for(const [i,[x,y]] of stops.entries()) {
    const [a,b]=stops.at(i-1)
    path+=Math.abs(x-a)+Math.abs(y-b)
  }
  const trip=path/(1.94*(s.travel||1)*secondsPerDay)
  const supply=partTravel(s,id,pickup||feederPoint(s))
  const load=ruleFor(s,null,'cart')?expectedLoad(s,null):outputLimit(s,null)

  // Extra carts can overlap travel, but all still unload at the same handover point.
  const rate=transportShare(s,0,id)*load*MONTH/(trip+load*(unloadDays+supply))
  return cartStage(s).count>1?Math.min(rate,MONTH/unloadDays):rate
}
function stageCapacity(s,id,line=forecastLine(s,id),forecast=false) {
  const feed=Math.min(...line.tools.map((p,i)=>feedCapacity(s,id,p,i,forecast)))
  const pack=tableCapacity(s,undefined,forecast)
  const cart=mainCartRate(s,id,line,cartUnloadDays(s,{forecast}))
  const load=liftTravelDays(s,ownedMotor(s,'lift'))
  return {feed,cart,pack,lift:palletUnits*MONTH/load,load}
}

// The main line has separate feeding, transport and packing limits.
function productionPace(s,id,line) {
  const capacity=stageCapacity(s,id,line,true)
  const {load,feed}=capacity
  const downstream=Math.max(.1,Math.min(capacity.cart,capacity.pack||.72*MONTH,capacity.lift))
  const theoretical=Math.max(.1,Math.min(feed,downstream))
  const changing=s.fittingKeys?.some(key=>feedsMainLine(s,machineByKey(s,key),id,line))
  const team=s.cart.teams?.[id]
  const stale=s.rates?.[id]&&team!==undefined&&team!==driverIds(s,0,id)
  const samples=changing||stale?[]:s.rates?.[id]||[]
  const rate=samples.length?samples.length/samples.reduce((sum,n)=>sum+1/n,0):theoretical
  const fastest=Math.max(rate,...samples),slowest=Math.min(rate,...samples)
  return {rate,load,measured:!!samples.length,fastest,slowest,downstream,feed}
}

function productionIssue(s,id,blanks,line=forecastLine(s,id)) {
  if(s.strike) return 'Streik'
  if(!loadingStaff(s,{product:id})||!employee(s,6)) return 'Versand unbesetzt'
  if(!employee(s,3)&&!employee(s,4)) return 'Verpackung unbesetzt'
  if(!employee(s,2)) return 'Fahrer fehlt'
  if(s.cart.stopped&&!s.chatting&&!s.doorWork?.length) return 'Durchgang blockiert'
  if(!blanks) return ''
  if(dockMissing(s,id)&&!(s.water.buildUntil>s.time)) return 'Baudock fehlt'
  if(!employee(s,5)) return 'Lager · unbesetzt'
  if(line.installed) {
    if(line.installed.stopped) return 'Stillstand'
    if(finishSpots(s,line.installed).length<3) return 'Zugang fehlt'
  }
  for(const [i,p] of line.tools.entries()) {
    const name=p.name||buildables[p.type][0]
    if(p.removed) return name+' · Verkauft'
    if(p.stopped) return 'Stillstand'
    if(!employee(s,i)) return name+' · Unbesetzt'
    if(!p.service&&p.health<=0&&(!careEnabled(s,p)||s.money<SERVICE_COST)) return name+' · Defekt'
  }
  return ''
}

function usablePartShop(s,o,forecast) {
  return !o.stopped&&!o.fitting&&o.health>0&&(o.operator!=null||o.buildUntil>s.time||forecast&&!o.status)
}

function canProducePart(s,type,forecast=false) {
  return machineChain(type).every(key=>s.objects.some(o=>o.type===key&&usablePartShop(s,o,forecast)))
}

// Run the bill of materials back through working shops, spending their staged inputs before upstream stock.
function shopInput(s,type,left,stock,take,forecast) {
  let n=left,key=type
  while(n>0) {
    const sources=s.objects.filter(o=>o.type===key&&usablePartShop(s,o,forecast))
    if(!sources.length) return {made:left-n}
    const input=departments[key][5]
    if(!input) {
      const [id,units]=shopMaterials[key],cuts='cuts:'+key
      const open=sources.reduce((sum,o)=>sum+(o.cuts||0),0)
      const used=take(cuts,open,n)
      const qty=Math.ceil((n-used)/units)
      stock[cuts]+=qty*units-(n-used)
      const staged=sources.reduce((sum,o)=>sum+(inputLoad(s,-cell(o.x,o.y),'blank')?.qty||0),0)
      const reserved=take('raw:'+key,staged,qty)
      return {made:left,material:{id,type:key,qty,units,reserved,share:n*products[id].cost/units,
        cover:used+left-n,rate:sources.length/units}}
    }
    for(const o of sources) {
      const to=-cell(o.x,o.y)
      n-=take('stage:'+to,inputLoad(s,to,input)?.qty||0,n)
    }
    n-=take(input,freeParts(s,input),n)
    key=input
  }
  return {made:left}
}

// Reserve each kit and loose part separately. Chairs and wardrobes can draw from the same shelf.
function quoteInputs(s,id,qty,stock,to) {
  const components=[],shops=[]
  let raw=qty,replaced=0,parts=0,owned=0,issue=''
  const take=(key,available,n)=>{
    const balance=stock[key]??available
    const used=Math.min(n,balance)
    stock[key]=balance-used
    return used
  }
  const supplyShop=(type,left)=>{
    const {made,material}=shopInput(s,type,left,stock,take,!s.network.buyParts)
    if(material) shops.push({...material,cover:material.cover+qty-left})
    return made
  }
  for(const type of partLists[id]) {
    const source=componentFor(id,type)
    const bin=inputLoad(s,to,type)
    const staged=Math.min(qty,bin?.qty||0)
    const stored=source===null?0:take(source,freeKits(s,source),qty-staged)
    const loose=take(type,freeParts(s,type),qty-staged-stored)
    const kits=stored+(bin?.type===null?staged:0)
    const local=loose+(bin?.type===type?staged:0)
    const needed=qty-kits-local
    owned+=(kits?kitCost(s,source)*kits:0)+local*materialRate(type)

    // Use paid blanks before making the interchangeable input from a more basic grade.
    if(substitutesRaw(id,type)) {
      const onLine=to?stagedInputs(s,id,'blank',to):0
      const fixed=Math.min(needed,onLine)
      const paid=fixed+take('alternative:'+id,paidBlanks(s,id).available,needed-fixed)
      replaced=supplyShop(type,needed-paid)
      raw=needed-replaced
      parts+=replaced*materialRate(type)
      continue
    }
    // Supplier stock is reserved once across lots. Even the sets on the shelf still cost money on use.
    const supplied=s.network.buyParts?take('shelf:'+type,suppliedParts(s,type),needed):0
    const unloading=s.network.buyParts?take('bay:'+type,unloadingPart(s,type),needed-supplied):0
    const pending=s.network.buyParts?pendingPart(s,type):0
    const rest=needed-supplied-unloading
    const used=pending-(stock['truck:'+type]??pending)
    const incoming=take('truck:'+type,pending,rest)
    const uncovered=needed-supplied-unloading-incoming

    // Count the locally manufacturable balance once. Only the remainder needs an outside order.
    const made=supplyShop(type,uncovered)
    const left=uncovered-made
    const substitutes=kits+local
    components.push({type,required:qty,left,made,incoming,used,unloading,substitutes,cover:substitutes+supplied})
    if(!needed) continue
    const price=purchasePrice(s,id,type)
    const unit=materialRate(type)
    parts+=(needed-made)*price+made*unit
    if(left&&!s.network.buyParts) issue||='Fehlt · '+recipeInputName(id,type)+' · Teilezukauf aus'
    if(s.money<(needed>made?price:unit)) issue||='Zulieferer wartet auf Geld'
  }
  return {raw,replaced,owned,parts:parts+owned,issue,components,shops}
}

// Signed work across the floor shares the stock and work already staged at each workshop.
function activeInputQuotes(s,visit) {
  const stock={}
  const add=(id,n,to)=>{
    if(n>0) visit(id,quoteInputs(s,id,n,stock,to))
  }
  if(s.job) add(s.product,s.job.qty-Math.max(...activeStations(s).map(p=>p.made)),0)
  for(const l of s.lines) if(l.remaining) add(l.product,lineRawNeed(l),l.id)
}

// Internal work supplies a kit to later orders in the same forecast.
function lotInputs(s,o,parts,qty=o.qty,to) {
  const inputs=quoteInputs(s,o.product,qty,parts,to)
  if(o.internal) parts[o.product]=(parts[o.product]??freeKits(s,o.product))+o.qty
  return inputs
}

// One signed quantity survives both pickups. Only the balance is on the last lorry.
function finalLoadQty(o) {
  return o.qty-(o.firstDrop?.qty||0)
}

// Compare absolute days. The due month is inclusive, the customer pays after collection.
function settlement(s,o,load) {
  const month=load===null?null:Math.floor(load/MONTH)
  const late=!o.spot&&month!==null&&month>o.due
  const payment=month===null?null:month+(o.spot?0:!o.standing&&s.crisis>month-s.month?2:1)
  // An extension or a late delivery can only change the goods still at the factory.
  const part=o.firstDrop
  const rest=finalLoadQty(o)*o.price
  const billed=part?.amount||0
  const gross=billed+Math.round(rest)
  const payable=Math.round(rest*(late?.8:1))
  const income=billed+payable
  return {late,payment,gross,income,payable,penalty:gross-income}
}

// A single pallet cannot hide feeder and dispatch trips behind a steady stream of work.
// The first lorry supplies the stations directly. Later deliveries travel via the warehouse.
function smallBatchDelay(s,o,line,slot,pace,buy,blanks) {
  if(!blanks||o.qty>cartStage(s).units||o.legacyFinish||productionRecipe(o.product).paired) return 0
  const remaining=blanks/o.qty
  const handover=Math.min(palletUnits,o.qty)*MONTH/pace.rate+2*pace.load
  if(!buy||s.lastReceipt<0&&slot.next===s.time) return remaining*handover
  const [x,y]=stockPoint(s)
  const [a,b]=line.installed&&finishSpots(s,line.installed)[2]||home
  const distance=Math.abs(x-a)+Math.abs(y-b)
  const supply=2*distance/(1.75*secondsPerDay)
  return remaining*(handover+supply+pace.load)
}

function paidBlanks(s,id) {
  const truck=blankTruck(s,id)
  const paid=supplierQuantity(s,id)+inbound(s,0,id)
  return {truck,paid,available:unassigned(s,'blank',id,s.stock[id])+paid}
}

function reserveBlanks(s,stock,id,inputs,track) {
  // A substitute can leave blanks on the cart. Only the same line and product can use them again.
  const load=track?inputLoad(s,track,'blank'):null
  let staged=0
  if(load?.product===id) {
    const key='line:'+track
    const held=stock[key]??load.qty
    staged=Math.min(inputs.raw,held)
    stock[key]=held-staged
  }

  // The press keeps its first blank. Give the shop enough of the rest to make the required parts
  // before allocating the rest to assembly. This is the same split the carts use on the floor.
  const raw=inputs.raw-staged
  for(const item of inputs.shops||[]) {
    const supply=paidBlanks(s,item.id)
    const held=stock[item.id]??supply.available
    const n=item.qty-item.reserved
    const take=Math.min(n,Math.max(0,held-(item.id===id&&raw&&!staged?1:0)))
    stock[item.id]=held-take
    item.buy=n-take
    item.incoming=Math.max(0,Math.min(supply.paid,held)-stock[item.id])
    if(item.incoming) item.used=Math.max(0,supply.paid-held)
  }

  // On-site stock is used before the part of each shipment still free for this lot.
  const {paid,available:initial}=paidBlanks(s,id)
  const available=stock[id]??initial
  stock[id]=Math.max(0,available-raw)
  const incoming=Math.max(0,Math.min(paid,available)-stock[id])
  const buy=Math.max(0,raw-available)
  return {available,paid,incoming,buy,staged}
}

function reserveInputs(s,stock,id,inputs,pace,track) {
  const {available,paid,incoming,buy,staged}=reserveBlanks(s,stock,id,inputs,track)
  let ready=s.time,issue=buy&&!employee(s,8)?'Anlieferung · unbesetzt':''
  let rawWait

  // Use the same paid delivery and receiving checks for final blanks and upstream material.
  function deliveries(product,used,needed,cover,units=1) {
    for(const load of incomingSupplies(s,product)) {
      const n=Math.max(0,Math.min(needed,load.incoming-used))
      used=Math.max(0,used-load.incoming)
      if(!n) continue
      if(load.source==='Lieferant'&&!employee(s,8)) issue='Anlieferung · unbesetzt'
      const arrival=Math.max(s.time+load.left/secondsPerDay,load.at??s.time)
      const start=arrival-cover*MONTH/pace.rate
      if(start>ready) {
        ready=start
        rawWait={start,arrival,source:load.source,empty:!cover}
        if(product!==id) Object.assign(rawWait,{id:product,qty:n})
      }
      needed-=n
      cover+=n*units
      if(!needed) break
    }
    if(needed) issue='Wartet auf Lieferung'
  }
  if(incoming) deliveries(id,Math.max(0,paid-available),incoming,staged+Math.max(0,available-paid))
  for(const item of inputs.shops||[]) {
    if(item.buy&&!employee(s,8)) issue||='Anlieferung · unbesetzt'
    if(!item.incoming) continue
    const cover=item.cover+(item.qty-item.buy-item.incoming)*item.units
    deliveries(item.id,item.used,item.incoming,cover,item.units)
  }

  // The receiving clerk walks each truckload to the shelf. Only the starter pallet bypasses the walk.
  for(const part of inputs.components) {
    if(!part.incoming&&!part.unloading) continue
    const clerk=employee(s,8)
    if(!clerk) {
      issue||='Anlieferung · unbesetzt'
      continue
    }
    const map=mapOf(s)
    const unload=(at,from,cover)=>{
      const walk=coverWalk(map,from,stockDrop(s),walkingPace(clerk))
      if(!Number.isFinite(walk)) issue||='Wartet auf freien Weg'
      else ready=Math.max(ready,at+walk-cover*MONTH/pace.rate)
    }

    // While paused a new receiver can already hold the post before their first step through the gate.
    if(part.unloading) {
      const {agent,entryAt}=clerk
      const from=agent?[agent.x,agent.y]:entryAt!=null?shiftGate(map,clerk):stationPoint(s,8)
      unload(Math.max(s.time,entryAt??0),from,part.cover)
    }
    if(part.incoming) {
      const shipments=supplierLoads(s,p=>p.parts?.find(item=>item.type===part.type)?.qty||0)
      let used=part.used,missing=part.incoming,cover=part.cover+part.unloading
      for(const load of suppliesInUseOrder(supplyReadiness(s,id,shipments,part.type))) {
        const qty=Math.max(0,Math.min(missing,load.incoming-used))
        used=Math.max(0,used-load.incoming)
        if(!qty) continue
        ready=Math.max(ready,s.time+supplyReadyIn(load)/secondsPerDay-cover*MONTH/pace.rate)
        cover+=qty
        missing-=qty
        if(!missing) break
      }
    }
  }
  return {available:available+staged,buy,incoming,ready,issue,rawWait,raw:inputs.raw,staged}
}

// Keep each cart's arrival separate. Wrapping can start while another driver is still on the way.
function packingTimes(s,start,rate,travel) {
  const dest=deliveryPoint(s),cart=s.cart,speed=1.94*(s.travel||1)
  const items=Array(s.waiting).fill(start)
  const days=cartUnloadDays(s)
  function unload(qty,arrival,handoff=0) {
    for(let i=1;i<=qty;i++) items.push(start+arrival+days*(i-handoff))
  }
  if(cart.load) {
    const from=cart.next||[cart.x,cart.y]
    const step=Math.hypot(from[0]-cart.x,from[1]-cart.y)/(speed*secondsPerDay)
    unload(cart.load,step+travel(from,dest,speed),cart.handoff)
  }
  for(const [serial,qty] of Object.entries(cart.loads||{})) {
    const w=carrierBySerial(s,+serial)
    if(w?.agent) unload(qty,travel([w.agent.x,w.agent.y],dest,cartWalkingPace(s,w)),w.handoff)
  }
  for(const load of cart.parked||[]) unload(load.qty,travel(load.spot,dest,speed))
  items.sort((a,b)=>a-b)
  let time=start
  return items.map((arrival,i)=>time=Math.max(arrival,time)+(1-(i?0:s.packing||0))*MONTH/rate)
}

// The dispatcher first carries a full pallet, then the short remainder when the lot is complete.
function stagedTimes(s,start,packed,travel) {
  const w=employee(s,6),a=w?.agent
  const desk=s.fittings[2].drop||[9,6],bay=dispatchSpot(s),speed=w?walkingPace(w):1.75
  const staged=Array(s.atLift??0).fill(start),carried=s.toLift??0
  const waiting=Array(Math.max(0,s.packed-staged.length-carried)).fill(start).concat(packed)
  const walk=waiting.length?travel(desk,bay,speed):0
  let at=start
  if(a&&(waiting.length||carried)) at+=Math.max(0,travel([a.x,a.y],carried?bay:desk,speed)-(a.frac||0)/(speed*secondsPerDay))
  if(carried) {
    staged.push(...Array(carried).fill(at))
    at+=walk
  }
  let i=0
  while(i<waiting.length) {
    at=Math.max(at,waiting[Math.min(waiting.length,i+palletUnits)-1])
    const limit=i+2*palletUnits
    while(i<waiting.length&&i<limit&&waiting[i]<=at) {
      staged.push(at+walk)
      i++
    }
    at+=2*walk
  }
  return {staged,walk}
}

// Only cargo already at the bay at the pickup midpoint can ride the same forklift trip.
function rampTime(s,start,staged) {
  const model=ownedMotor(s,'lift'),trip=liftTravelDays(s,model)
  const gate=s.time+truckWait(s)/secondsPerDay
  let progress=s.lift.progress
  let free=start
  if(s.lift.load||s.sideDispatch?.stage==='pickup'||s.sideDispatch?.stage==='forks') {
    free=Math.max(gate,start)+(1-progress)*liftTravelDays(s)
    progress=0
  }
  let i=0
  while(i<staged.length) {
    const depart=Math.max(free,staged[Math.min(staged.length,i+palletUnits)-1])
    const travel=progress?liftTravelDays(s):trip
    const pickup=depart+Math.max(0,.5-progress)*travel
    const limit=i+loadingLimit(s,progress?liftModel(s):model)
    while(i<staged.length&&i<limit&&staged[i]<=pickup) i++
    free=Math.max(gate,pickup)+.5*travel
    progress=0
  }
  return free
}

// All inputs have been consumed. Only the outgoing carts, benches, lift and final handover remain.
function runoutPlan(s) {
  const o=s.runout,exit=s.outbound,delivery=productionRecipe(o.product).delivery
  const remaining=o.qty-o.delivered-s.packed-s.lift.load
  const rate=tableCapacity(s,undefined,true)
  let issue=''
  if(s.strike) issue='Streik'
  else if(exit&&!handoverReady(s,delivery)) issue=delivery==='launch'?'Baudock fehlt':'Fehlt · Gleisanschluss'
  else if(!exit) {
    if(!loadingStaff(s,o)||!employee(s,6)&&remaining+s.packed>(s.atLift??0)) issue='Versand unbesetzt'
    else if(s.lift.blocked) issue='Wartet auf freien Weg'
    else if(remaining&&!rate) issue='Verpackung unbesetzt'
    else if(mainTransit(s)&&s.cart.stopped&&!s.chatting&&!s.doorWork?.length) issue='Durchgang blockiert'
  }

  // Missing routes block the date. Never let an infinite walk enter costs or subsequent slots.
  const start=Math.max(s.time,s.incident?.until||0)
  function travel(from,to,pace) {
    const days=coverWalk(mapOf(s),from,to,pace)
    if(Number.isFinite(days)) return days
    issue||='Wartet auf freien Weg'
    return 0
  }
  const packed=packingTimes(s,start,rate||1,travel)
  const finish=packed.at(-1)??start
  const {staged,walk}=stagedTimes(s,start,packed,travel)
  const ramp=exit?start:rampTime(s,start,staged)
  const load=ramp+(exit?.remaining??handoverSeconds[delivery]??0)/secondsPerDay
  const days=Math.max(1,Math.ceil(finish-(o.started??o.since??s.time)-1e-8))
  const dates=issue?{start:null,finish:null,load:null,wait:null}:{start,finish,load,wait:0}
  const inputs={raw:0,parts:0,owned:0,components:[]}
  return {...dates,track:0,freeAt:s.time,walk,days,months:days/MONTH,buy:0,incoming:0,vendor:s.vendor,inputs,
    setup:0,investment:0,rate,measured:false,issue,risk:null,...settlement(s,o,dates.load)}
}

function scheduleLot(s,o,slot) {
  const {parts,stock,service,override}=slot
  const id=o.product,active=o===s.job
  const route=productionRecipe(id),exit=active&&!s.runout&&s.outbound
  const fixed=override?.order===o?override.line:o.routeLine

  // A compatible successor claims the machines at last pickup. Others wait for the signed shipment.
  const serial=slot.previous&&!allowsOverlap(s,o,slot.previous)
  const tails=serial?{...slot.tails,0:slot.load}:slot.tails
  const routes=!active&&(s.lines.length||slot.timelySupply)?lineChoices(s,o,tails,slot.issues,slot.tooling,slot.pickups):[]
  const choice=fixed==null?routes[0]:routes.find(q=>q.id===fixed)||routes[0]
  const side=choice?.l,track=side?.id||0
  const priorSide=side&&slot.sideLoads[track]
  const sideOverlap=side&&boxedGoods(o)
  const sharedSideTruck=sideOverlap&&boxedGoods(priorSide?.order)
  const tool=side&&lineMachine(s,side.id)
  const line=side?{tools:[tool],installed:tool}:forecastLine(s,id)
  const pace=choice?.pace||productionPace(s,id,line)
  const key=side?route.family+'-'+track:route.family
  const investment=side||o.legacyFinish||slot.assets.has(key)?0:finishInvestment(s,id)
  const siteCost=o.legacyFinish||slot.sites.has(route.site)?0:siteInvestment(s,route.site)
  if(!o.legacyFinish) {
    slot.assets.add(key)
    slot.sites.add(route.site)
  }
  const machine=line.tools[0]
  const setup=active?s.setup?.remaining||0:routeSetup(s,o,key,machine,slot.tooling)

  // A queued job without a qualified crew cannot hold the machine against another eligible job.
  const bypass=!!choice?.issue
  if(!o.legacyFinish&&!bypass) slot.tooling[key]=id
  const health=slot.health[key]??=line.tools.map(p=>side?.service||p.service?100:p.health)
  const done=active&&!s.runout?s.delivered+s.packed+s.lift.load:0
  const remaining=Math.max(0,o.qty-done)
  const blanks=active?Math.max(0,o.qty-Math.max(...activeStations(s).map(p=>p.made))):o.qty

  // A quotation can include buying a machine. A missing route must never occupy another busy line.
  const missing=!side&&!exit&&!o.legacyFinish&&equipmentRequired(s,id)
  const removed=missing&&usesFoundingLine(s,id)&&s.presses.find(p=>p.removed)
  const capability=missing?'Fehlt · '+(removed?.name||finishFamilies[route.family].name):''
  const unroutable=slot.timelySupply&&missing&&!active&&s.lines.length>0

  // Only the first signed successor on each usable line authorizes a refill.
  const signed=!active&&!capability&&s.orderQueue.includes(o)
  const successor=signed&&slot.refillAt[track]==null
  let issue=unroutable?capability:slot.issues[track]||choice?.issue||''
  let start=Math.max(choice?.start??tails[0]??slot.next,(o.release||0)*MONTH,s.time,s.incident?.until||0,
    priorSide&&!sharedSideTruck?priorSide.load??0:0)
  if(investment&&missing) {
    const lead=buildSeconds(footprint(finishType(id),0,0,0))
    start=Math.max(start,s.time+lead)
  }

  // Once a large shipment is loaded, only the handover and its actual exit can hold it up.
  if(!o.internal&&!o.legacyFinish&&(route.site==='dock'||route.site==='rail')) {
    const site=route.site==='dock'?s.water:s.rail
    start=Math.max(start,site?.buildUntil||0)
    if((slot.timelySupply||exit)&&!(site?.buildUntil>s.time)&&!handoverReady(s,route.delivery))
      issue||=route.site==='dock'?'Baudock fehlt':'Fehlt · Gleisanschluss'
  }
  if(active&&!exit&&slot.timelySupply) {
    if(missing) issue||=capability
    if(s.lift.blocked) issue||='Wartet auf freien Weg'
    if(s.fumes>90) issue||='Abgase'
  }
  if(exit&&s.strike) issue||='Streik'
  if(!choice&&!exit) issue||=productionIssue(s,id,blanks,line)
  const inputs=lotInputs(s,o,parts,blanks,active?0:undefined)
  if(!slot.timelySupply) issue||=inputs.issue

  // Reserve existing stock and each paid shipment once, in queue order.
  const supply=reserveInputs(s,stock,id,inputs,pace,track)
  const {available,buy,incoming}=supply
  let rawWait=supply.rawWait
  start=Math.max(start,supply.ready)
  issue||=supply.issue

  // After a changeover a paid truck still has to reach the empty feeder through the warehouse.
  if(active&&s.runout&&incoming&&!s.stock[id]&&s.lastReceipt>=0&&blankTruck(s,id)) {
    const w=employee(s,5),m=mapOf(s),feed=feederPoint(s),store=stockPoint(s)
    const speed=w?walkingPace(w):1.75
    const trip=coverWalk(m,feed,store,speed)+coverWalk(m,store,feed,speed)
    if(Number.isFinite(trip)) {
      const stockedAt=supply.ready+trip
      if(rawWait?.start===supply.ready) rawWait={...rawWait,start:stockedAt}
      start=Math.max(start,stockedAt)
    }
    else issue||='Wartet auf freien Weg'
  }

  // The order display assumes timely replenishment. Actual purchasing and quotes still check feasibility.
  const mode=buy&&supervision(s,0,'buying')
  const room=Math.min(s.available[id]||buy,slot.room||buy)
  const terms=mode&&purchaseTerms(s,id,buy,room,stockForecast(s,id).cover)
  const vendor=mode?terms.vendor:s.vendor
  let prefetch=false
  if(buy&&!slot.timelySupply) {
    if(mode) issue||=limitIssue(s,0,terms)||(mode===1?'Einkaufsleitung · Vorschläge':'')
    else if(!s.autoBuy) issue||=s.guidance?.buyingIntroduced?'Einkaufsautomatik aus':'Material fehlt'
    else if(s.vendor===s.embargo) issue||='Lieferant gesperrt'
    else issue||=reorderIssue(s,id)
    if(!slot.room&&!available) issue||='Zu wenig Lagerplatz'
    else if(s.money<blankCost(s,id,1,100,vendor)) issue||='Zu wenig Geld'
    const lead=deliveryDays(vendor,activeDock(s,'Eingang'))

    // A later reservation becomes the next refill when the preceding lot starts on this line.
    const automatic=mode?mode===2:s.autoBuy
    prefetch=signed&&automatic&&s.available[id]>=buy&&slot.room>=buy
    const orderAt=prefetch?slot.refillAt[track]??s.time:start
    const earliest=s.available[id]?orderAt:Math.max(orderAt,(s.month+1)*MONTH)
    const arrives=earliest+lead+purchaseSlotWait(s,vendor,earliest)
    start=Math.max(start,arrives-available*MONTH/pace.rate)
  }
  if(!slot.timelySupply) for(const item of inputs.shops||[]) {
    if(!item.buy||item.id===id&&buy) continue
    if(!s.autoBuy&&!supervision(s,0,'buying')) issue||='Material fehlt'
    else if(s.vendor===s.embargo) issue||='Lieferant gesperrt'
    else issue||=reorderIssue(s,item.id)
    const orderAt=s.time
    const lead=deliveryDays(vendor,activeDock(s,'Eingang'))
    start=Math.max(start,orderAt+lead+purchaseSlotWait(s,vendor,orderAt)-item.cover*MONTH/pace.rate)
  }
  slot.room+=Math.min(available,inputs.raw)

  // Downtime of two presses overlaps. A service due during a lot adds time only once.
  let stopped=0
  if(blanks&&!bypass) {
    const packAt=side?hardwareReady(s,lineBench(s,track)):Math.min(...mainTables(s).map((table,i)=>employee(s,i+3)?hardwareReady(s,table):Infinity))
    if(Number.isFinite(packAt)) start=Math.max(start,packAt)
    for(const [i,p] of line.tools.entries()) {
      if(i&&p===machine) continue
      const drive=side||p
      start=Math.max(start,hardwareReady(s,p)+(drive.service||0)/serviceRate(s,drive))
      // Count only the part of this lot protected by a confirmed round.
      const factor=wearFactor(s,drive,p)
      const protectedQty=factor<1?Math.min(blanks,Math.max(0,p.inspection.at+maintenanceInterval-start)*pace.rate/MONTH):0
      const strokes=blanks-protectedQty*(1-factor)
      const wear=strokes*pressWear(drive.speed||1)*hardwareWear(s,p,true)*(line.tools[1]===machine?2:1)
      if(careEnabled(s,drive)&&careAuthority(s,drive)!==1&&health[i]-wear<serviceThreshold(s,drive)) {
        if(health[i]<serviceThreshold(s,drive)) start=Math.max(start,s.time+service)
        else stopped=service
        health[i]=100
      }
      health[i]-=wear
    }
  }
  let handover=side?lineSupplyDays(s,side,pace,inputs.raw,id):
    smallBatchDelay(s,o,line,slot,pace,prefetch||slot.timelySupply?0:buy,blanks)
  const sideDelivery=side&&boxedGoods(o)?sideDispatchTiming(s,side,o.qty,{safe:slot.safePickup}):null
  if(sideDelivery?.issue) issue||=sideDelivery.issue

  const repeat=slot.safePickup&&side&&(side.remaining||side.done)
  if(repeat) {
    // The final cart and packing cycle still follow the last piece out of the machine.
    handover+=sidePackingTail(s,side,id,true)

    // A measured run includes routine refills. An empty feeder still needs its first trip.
    if(pace.measured&&inputs.raw&&!supply.staged) {
      const trip=lineRefillTrip(s,side,id)
      if(Number.isFinite(trip)) handover+=trip
    }
  }

  // The feeder can run during the previous dispatch, up to the physical output buffer.
  const overlap=side?0:Math.max(0,(slot.load??0)-start)
  const buffered=active&&s.runout?cartStock(s):0
  const ready=start+stopped+setup/secondsPerDay
  const balance=overlap?Math.max(0,remaining-bufferLimit(s,'cart')):0
  const pickupAt=rate=>Math.max(ready+(remaining-buffered)*MONTH/rate,overlap?slot.load+balance*MONTH/rate:0)
  const pickup=pickupAt(pace.rate)

  // A full output rack saves machine time, but the loaded carts and benches remain busy until dispatch.
  const finishAt=n=>{
    const nominal=pickupAt(n)+handover-Math.min(overlap,handover,pace.load)
    if(side||!slot.runout||!slot.load) return nominal
    const firstBatch=Math.max(0,expectedLoad(s,null,remaining)-buffered)
    const firstPickup=Math.max(slot.load,ready+firstBatch*MONTH/Math.max(.1,pace.feed))
    const work=buffered/pace.downstream+(remaining-buffered)/Math.min(n,pace.downstream)
    return Math.max(nominal,firstPickup+work*MONTH+slot.runout.walk)
  }
  const finish=finishAt(pace.rate)
  const duration=finish-start
  const dispatchTime=o.internal||o.legacyFinish?0:(exit?.remaining??handoverSeconds[route.delivery]??0)/secondsPerDay
  const finalPallet=active&&!s.runout&&s.lift.load&&s.delivered+s.lift.load>=o.qty
  const sharedGate=sharedSideTruck&&priorSide.load!=null?
    sideGateAfter(s,o,lastTruckUnits(s,priorSide.order.qty-hauled(priorSide.order)),priorSide.load):0
  const gate=side?Math.max(sideGateReady(s,o,slot.pickups),sharedGate):
    finalPallet?s.time+truckWait(s)/secondsPerDay:s.time
  // The shared lorry may have left with another load just before this lot clears packing.
  const gateWait=repeat&&boxedGoods(o)?truckPeriod(s)/secondsPerDay:0
  const dispatchLead=sideDelivery?.days&&slot.safePickup?Math.min(o.qty,palletUnits)*MONTH/pace.rate:0
  const ramp=Math.max(finish+gateWait+(sideDelivery?.tail||0),gate,start+dispatchLead+(sideDelivery?.days||0))
  const load=ramp+dispatchTime+(exit?0:finalPallet?liftTravelDays(s)*(1-s.lift.progress):pace.load)

  // Charge occupied production days, including work already done. Queue time belongs to earlier lots.
  const elapsed=active?s.time-(o.started??s.time):0
  const days=Math.max(1,Math.ceil(duration+elapsed-1e-8))
  const wait=(start-s.time)/MONTH

  // Even the fastest measured run must wait for the preceding shipment to leave.
  const range=pace.fastest>pace.slowest*1.1?[pace.fastest,pace.slowest].map(n=>load+(finishAt(n)-finish)):null
  const dates=issue?{start:null,finish:null,load:null,wait:null,range:null}:{start,finish,load,wait,range,rawWait}

  // Keep the nominal machine clock for costing the next lot, without promising a date if blocked.
  const release=side?(sideOverlap?Math.max(finish,priorSide?.load??0):load):
    o.internal||o.legacyFinish?load:active&&mainCleared(s)?s.time:pickup
  const freeAt=issue?null:release

  // Purchasing can budget for construction without promising a loading date or occupying a working line.
  if(unroutable) inputs.afterBuild=start
  else if(!bypass) {
    slot.tails[track]=release
    slot.issues[track]=issue
    if(side) slot.sideLoads[track]={load:dates.load,order:o}
  }
  if(signed) slot.refillAt[track]=start
  if(!side&&!bypass) {
    slot.previous=o
    slot.next=release
    slot.load=load
  }

  // Keep the alternatives computed at this point in the queue, before the next lot claims its route.
  const choices=slot.timelySupply&&!active?routes:undefined
  return {...dates,freeAt,track:unroutable?null:track,choices,capability,successor,days,months:days/MONTH,buy,incoming,vendor,inputs,
    setup,investment:investment+siteCost,rate:pace.rate,measured:pace.measured,issue,risk:null,...settlement(s,o,dates.load)}
}

function orderSlot(s) {
  const service=serviceDuration(deviceActive(s,'spares'))
  const runout=s.runout&&runoutPlan(s)
  return {next:s.time,runout,load:runout?.load,tails:{},sideLoads:{},pickups:sidePickupPlans(s),issues:runout?{0:runout.issue}:{},
    room:storage(s).free,parts:{},stock:{},health:{},tooling:{},refillAt:{},assets:new Set(),sites:new Set(),service}
}

function scheduleOrders(s,queue=s.orderQueue,swaps,{timelySupply=false,override,safePickup=false}={}) {
  const plans=new Map(),slot=orderSlot(s)
  slot.timelySupply=timelySupply
  slot.override=override
  slot.safePickup=safePickup
  if(s.runout) plans.set(s.runout,slot.runout)
  if(s.job) plans.set(s.job,scheduleLot(s,s.job,slot))

  // Active lines reserve stock first. Packed freight has its own forecast, independent of production.
  for(const line of s.lines) {
    if(!line.remaining) continue
    const id=line.product,track=line.id
    const inputs=quoteInputs(s,id,Math.max(0,lineRawNeed(line)),slot.parts,track)
    const pace=routePace(s,line,id)
    const supply=reserveInputs(s,slot.stock,id,inputs,pace,track)
    const plan=sideLoadPlan(s,line,pace,supply,!safePickup,slot.pickups)
    slot.tails[track]=plan.freeAt
    slot.issues[track]=plan.freeAt==null?plan.issue:''
    slot.sideLoads[track]={load:plan.load,order:line}
    slot.tooling[productionRecipe(id).family+'-'+track]=id
    if(timelySupply) plans.set(line,{...plan,track,buy:supply.buy,incoming:supply.incoming,inputs})
  }
  if(timelySupply) for(const [cargo,plan] of slot.pickups) {
    plans.set(cargo,{...plan,track:cargo.line})
  }

  // A later reservation on H must not take supplies from the first successor on another line.
  const refill=timelySupply&&s.lines.length&&queue.length>1?{parts:{...slot.parts},stock:{...slot.stock}}:null
  for(const [index,o] of queue.entries()) {
    // Reuse the prefix. Each pair gets the exact same incoming stock, wear and elapsed time.
    const next=queue[index+1]
    if(swaps&&next) {
      const trial={...slot,tails:{...slot.tails},sideLoads:{...slot.sideLoads},issues:{...slot.issues},
        parts:{...slot.parts},stock:{...slot.stock},tooling:{...slot.tooling},
        refillAt:{...slot.refillAt},assets:new Set(slot.assets),sites:new Set(slot.sites),health:Object.fromEntries(Object.entries(slot.health).map(([k,v])=>[k,v.slice()]))}
      const earlier=scheduleLot(s,next,trial)
      swaps.set(o,{...scheduleLot(s,o,trial),earlier})
    }
    const plan=scheduleLot(s,o,slot)
    if(refill&&plan.successor) {
      const inputs=lotInputs(s,o,refill.parts)
      const {buy}=reserveBlanks(s,refill.stock,o.product,inputs,plan.track)
      plan.refill={inputs,buy}
    }
    plans.set(o,plan)
  }
  return plans
}
function orderPlan(s,order,{safePickup=false}={}) {
  const queue=order===s.job||order===s.runout||s.orderQueue.includes(order)?s.orderQueue:[...s.orderQueue,order]
  const plans=scheduleOrders(s,[...queue,...standingJobs(s)],undefined,{safePickup})
  const plan=plans.get(order)
  plan.risk=standingRisk(plans)
  return plan
}

// A signed quote already holds its place in the queue. Do not schedule a second lot for the preview.
function offerQuote(s,id,order=acceptedQuote(s,s.contracts[id])||s.contracts[id]) {
  const e=orderCost(s,order)
  return {order,...e,rate:e.net/e.months}
}

// Compare the same type of price across consecutive issues. Old saves have only spot history.
function marketChanges(s,id) {
  const [now,last]=s.sales
  if(now?.month!==s.month||last?.month!==s.month-1) return
  const bids=last.bids?.[id]>0&&now.bids?.[id]>0
  const field=bids?'bids':'prices'
  const change=key=>last[key]?.[id]>0&&Number.isFinite(now[key]?.[id])?
    Math.round(100*(now[key][id]/last[key][id]-1)):null
  return {price:change(field),material:change('costs'),bids,season:id===0&&canSeason(last.month)&&!canSeason(s.month)}
}

// Only track the workshop's actual trades. New public designs and unfunded plants are not lost business.
function recordOfferMargins(s) {
  const row=s.sales[0]
  row.margins={}
  const ids=new Set([s.product,s.foundingProduct,s.lastBill?.product,...s.lines.map(line=>line.product)])
  for(const id of ids) {
    if(id==null||!s.skills.includes(id)||finishBudget(s,id)) continue
    const order=s.contracts[id]
    if(!order||order.declined||quoteTaken(s,order)) continue
    const e=orderCost(s,order)
    if(!e.plan.penalty&&!e.plan.risk) row.margins[id]=bankAmount(e.net)
  }
}
function marketQuote(s,id) {
  const estimate=offerQuote(s,id),job=estimate.order
  const profit=estimate.net/job.qty
  return {job,estimate,profit,margin:Math.round(100*profit/job.price)}
}

// The price is rounded per piece when the customer grants an extension.
function extendedOrder(o) {
  return {...o,price:Math.round(o.price*92)/100,due:o.due+3,extended:true}
}

// Keep the estimate at signing. A later change of price or operator cannot rewrite it.
function signedOrder(s,order,{income,net}=orderCost(s,order)) {
  if(order.lessonId) order={...order,manualSupply:s.time}
  return labelOrder(s,{...order,since:s.time,estimate:{income,cost:income-net}})
}

// A saved proposal is a comparison with the current quote. It never joins the dispatch queue.
function savedProposal(s,id) {
  return s.proposals?.find(item=>item.product===id)
}

function rememberOffer(s,id) {
  const quote=s.contracts[id]
  if(!s.skills.includes(id)||quote.declined||quoteTaken(s,quote)) return
  dismissNotice(s,'launch:'+id)
  const {product,qty,price,due,name}=quote
  const item=savedProposal(s,id)
  const snapshot={product,qty,price,due,name}
  if(item&&proposalChanged(s,id)) {
    delete item.lessonId
    delete item.manualSupply
  }
  if(item) Object.assign(item,snapshot)
  else (s.proposals??=[]).push(snapshot)
}

function forgetOffer(s,id) {
  if(s.proposals) s.proposals=s.proposals.filter(item=>item.product!==id)
}

function proposalChanged(s,id) {
  const item=savedProposal(s,id)
  const quote=s.contracts[id]
  return item&&['name','qty','price','due'].some(key=>item[key]!==quote[key])
}

// The project effort stays in laboratory months. Only scientists actually present speed up a settlement.
function labSpeed(scientists) {
  return 1+Math.min(1,scientists.reduce((n,w)=>n+w.ability*.12,0))
}
function labTeam(s) {
  return s.workers.filter(w=>w.job==='Forschung'&&w.onDuty&&atStation(w.agent)&&!w.lineId)
}
function labDuration(s,tech) {
  const work=s.research?.id===tech?s.research.remaining:researchQuote(s,tech).months
  return Math.ceil(work/labSpeed(labTeam(s)))
}

// Attribute consumed stock to the lot, including a rejected blank. The warehouse holds a moving average.
function valueDelivery(s,shipment) {
  const {product:id,qty,cost}=shipment
  if(qty) countMeter(s,'raw:'+id+':dock',qty)
  if(!qty||!Number.isFinite(cost)) return
  const prices=s.stockPrices??={}
  const prior=s.stock[id]*(prices[id]??products[id].cost)
  prices[id]=(prior+cost)/(s.stock[id]+qty)
}

const lotCosts={materials:'Material',labour:'Lohnanteil',energy:'Energieanteil',water:'Hafen & Umwelt',
  upkeep:'Wartung',transport:'Fracht'}
function recordLotCost(lot,type,amount) {
  if(!amount) return
  const charges=lot.charges??={}
  charges[type]=(charges[type]||0)+amount
  lot.actual=(lot.actual||0)+amount
}

// Settle before a line joins or leaves production. Each active line gets one share of the elapsed time.
function accountLotTime(s,until=s.time,wages=payroll(s),energy=costOfEnergy(s)) {
  const lots=[s.runout,s.job,...s.lines.filter(l=>l.remaining)].filter(Boolean)
  const split=!!s.runout&&!!s.job
  const lines=lots.length-Number(split)
  for(const lot of lots) {
    const start=lot.accounted??lot.started??lot.since??Math.max(0,Math.ceil(until/MONTH)-1)*MONTH
    if(until<=start) continue

    // The two workshop lots share one physical line. A second line keeps its own share.
    const main=lot===s.job||lot===s.runout
    const share=(until-start)/MONTH/lines/(main&&split?2:1)
    recordLotCost(lot,'labour',wages*share)
    recordLotCost(lot,'energy',energy*share)
    lot.accounted=until
  }
}

function consumeOrderInput(s,id,to,fee,water) {
  const order=to?s.lines.find(l=>l.id===to):s.job
  if(!order||order.product!==id) return
  let material=fee+(needsBlank(s,id,to)?s.stockPrices?.[id]??products[id].cost:0)
  for(const type of partLists[id]) {
    const load=inputLoad(s,to,type)
    if(load) material+=load.type===null?kitCost(s,load.product):materialRate(type)
  }
  recordLotCost(order,'materials',material)
  recordLotCost(order,'water',water)
}

function recordFirstDelivery(s,order,bill) {
  recordExclusiveDelivery(s,order)
  completeDriveRun(s,order)
  careerSale(s,order,bill.income)
  rememberSale(s,order,bill)
  if(order.product!==2||s.firstDecorated) return
  const transport=order.spot?0:3
  const actual=Math.round(((order.actual||0)+transport)*100)/100
  const {qty,income,due,penalty}=bill
  const charges={...order.charges,transport}
  s.firstDecorated={qty,income,due,penalty,estimate:order.estimate,actual}

  // Older in-progress lots can have an aggregate but no cost breakdown.
  if(Math.abs(actual-costTotal(charges))<.01) s.firstDecorated.charges=charges
}

function costTotal(charges) {
  return Object.values(charges).reduce((sum,n)=>sum+n,0)
}
