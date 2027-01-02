'use strict'

// A load is a reserved subset of the existing stock. Zero is the main feeder, positive
// numbers are line IDs and negative cells identify individual consuming machines.
const refillAt=4
const shopInputBase=16

// Old games recorded a single stock per shop type. Restore it to one output shelf
// at the first shift change, even if several machines used to show the same batch.
function restorePartShelves(s,machines) {
  s.partLoads=[]
  const placed=new Set()
  for(const o of machines) {
    if(placed.has(o.type)||!s.network.parts[o.type]) continue
    o.output=s.network.parts[o.type]
    placed.add(o.type)
  }
}
function unassigned(s,type,product,stock) {
  if(s.partLoads) for(const b of s.partLoads) {
    if(b.type===type&&b.product===product) stock-=b.qty
  }
  return stock
}
function reservedShopStock(s,id) {
  let held=0
  for(const b of s.partLoads||[]) if(b.to<0&&b.type==='blank'&&b.product===id) held+=b.qty
  return held
}
function freeParts(s,type) {
  return unassigned(s,type,undefined,s.network.parts[type]||0)
}
function freeKits(s,id) {
  if(id==null) return 0
  return unassigned(s,null,id,stores(s,id))
}

// Incoming and staged goods stay in the inventory until the consuming stroke.
function stagedInputs(s,id,type,to) {
  if(to===0&&id!==s.product) return 0
  return inputLoad(s,to,type)?.qty||0
}
function partAvailability(s,id,type,to) {
  return freeParts(s,type)+freeKits(s,componentFor(id,type))+stagedInputs(s,id,type,to)
}
function substitutesOnHand(s,id,to) {
  const slot=rawSlots[id]
  return slot?partAvailability(s,id,slot,to):0
}
function availableInputs(s,id,to=0) {
  const raw=to?freeStock(s,0,id)+stagedInputs(s,id,'blank',to):availableBlanks(s,id)
  return raw+substitutesOnHand(s,id,to)
}
function needsBlank(s,id,to) {
  return !rawSlots[id]||!inputLoad(s,to,rawSlots[id])
}

// Reservations are subsets of the original goods. Releasing a bin never creates another unit.
function releaseInputs(s,to) {
  // A new recipe must never inherit the old input or a cancelled journey.
  const bins=s.lineMeters?.bins
  if(bins) for(const key of Object.keys(bins)) {
    if(key.startsWith(to+':')&&key.includes(':in:')) delete bins[key]
  }
  if(s.partLoads) s.partLoads=s.partLoads.filter(b=>b.to!==to)
  if(to===0) {
    s.feeder={product:s.product,qty:0}
    s.restock=false
  }
}
function partLabel(b) {
  return b.type==='blank'?products[b.product].material:b.type===null?products[b.product].name:departments[b.type][3]
}
function partCargoLabel(b) {
  return (b.parked?'Wartet auf Abholung':'Unterwegs')+' · '+b.carrying+' × '+partLabel(b)
}
function inputLoad(s,to,type) {
  return s.partLoads?.find(b=>b.to===to&&(b.slot||b.type)===type)
}
function readyQty(b) {
  return b?b.qty-(b.carrying||0):0
}
function useLoad(s,b) {
  if(b.type===null) s.components[b.product]--
  else if(b.type!=='blank') s.network.parts[b.type]--
  if(!--b.qty) s.partLoads.splice(s.partLoads.indexOf(b),1)
}

// The warehouse and the two primary presses share one feed point. A moved press has its own access.
function feederPoint(s) {
  if(s.finishRun) {
    const unit=installedFinish(s,s.product)
    const point=unit&&finishSpots(s,unit)[2]
    if(point) return point
  }
  if(finishingLine(s)) return activeStations(s)[0].access||stations[5]
  return activeStations(s).find(p=>p.access)?.access||stations[5]
}

// Choose a walkable face of a producing machine. Stock from a sold shop
// remains accessible at the warehouse.
function collectionPoint(s,m,type,available,drop,agent) {
  const dist=flow(m,cell(...drop))
  let best,score=Infinity
  const consider=(point,qty,machine)=>{
    const at=cell(...point)
    if(!qty||!m.costs[at]||dist[at]===65535) return
    const weight=dist[at]+Math.abs(point[0]-agent.x)+Math.abs(point[1]-agent.y)+(dist[at]===0?100:0)
    if(weight<score) {
      best={point,qty,machine}
      score=weight
    }
  }

  // Blanks, kits and parts without a dedicated shelf all come from the warehouse.
  if(type!==null&&type!=='blank') {
    for(const o of s.objects) if(o.type===type&&o.output) {
      available-=o.output
      if(!(o.buildUntil>s.time)) for(const p of workSpots(m,o,new Set())) consider(p,o.output,o)
    }
  }
  if(available>0&&!(stockArea(s).buildUntil>s.time)) consider(stockPoint(s),available)
  return best
}

// Nominal cart time per finished unit. Measured line rates already include these trips.
// Count only physical sources, including upstream shops and locally stored kits.
function partTravel(s,id,drop,slot) {
  let distance=0
  const visit=(type,dest,kit)=>{
    const shelf=freeKits(s,kit)>0
    const sources=shelf?[]:s.objects.filter(o=>o.type===type&&(o.output||!o.stopped&&o.health>0))
    if(!sources.length&&!shelf&&!freeParts(s,type)) return
    const [x,y]=dest
    const length=([a,b])=>Math.abs(x-a)+Math.abs(y-b)
    const source=sources.sort((a,b)=>length([a.x,a.y])-length([b.x,b.y]))[0]
    const point=source?[source.x,source.y]:stockPoint(s)
    distance+=length(point)
    if(!slot&&source&&departments[type][5]) visit(departments[type][5],point)
  }
  for(const type of slot?[slot]:partLists[id]) visit(type,drop,componentFor(id,type))
  return 2*distance/(cartStage(s).units*1.88*secondsPerDay*cartTravelBoost(s))
}

function transportInputs(product) {
  return ['blank',...partLists[product]]
}

// A fixed choice follows one material intake or the physical machine, even after a move.
function inputPath(to,slot,asset) {
  return to<0?'shop:'+asset:'input:'+slot
}

function transportSupplySource(s,slot) {
  return slot!=='blank'&&s.objects.some(o=>o.type===slot&&!(o.buildUntil>s.time)&&
    (o.output>0||!o.stopped&&o.health>0))?departments[slot][0]:undefined
}

function transportPaths(s,line) {
  const ops=line.id?cellTooling(line.product)?.names:activeStations(s).map(o=>o.name)
  const machine=line.id&&lineMachine(s,line.id)
  const first=ops?.[0]||(machine?buildables[machine.type][0]:'Fertigung')
  const last=ops?.at(-1)||first
  const shared=!line.id&&!finishingLine(s,line.product)
  const inlet=shared?'Pressen':first
  const paths=transportInputs(line.product).map(slot=>({
    key:inputPath(line.id,slot),slot,to:slot==='blank'?inlet:'Fertigungsstation',
    from:'Lager',source:transportSupplySource(s,slot),
    material:slot==='blank'?products[line.product].material:departments[slot][3]
  }))
  paths.push({key:'output',from:shared?'Pressen':last,to:line.id?'Packtisch':'Packtische',
    material:products[line.product].name})
  const shops=s.objects.filter(o=>toolChains[line.product].includes(o.type))
  for(const shop of shops) {
    const {type,assetId}=shop
    const peers=shops.filter(o=>o.type===type)
    const [name,,,,,slot='blank']=departments[type]
    const raw=shopMaterials[type]
    paths.push({key:inputPath(-1,slot,assetId),shop:true,from:'Lager',
      source:transportSupplySource(s,slot),to:name,
      number:peers.length>1?peers.indexOf(shop)+1:0,
      material:slot!=='blank'?departments[slot][3]:raw?products[raw[0]].material:''})
  }
  return paths
}

// A department can supply several products. Its drivers belong to the lines that use its output.
function lineSupplyRoutes(s) {
  const routes=[]
  const main={id:0,product:s.product}
  if(s.job&&partLists[s.product].length) {
    const wanted=s.job.qty-Math.max(...activeStations(s).map(p=>p.made))
    routes.push({to:0,drop:feederPoint(s),wanted,types:partLists[s.product],lines:[main],helper:s.posts[5]})
  }
  for(const l of s.lines) {
    if(!l.remaining||!sideStationsReady(s,l)) continue
    routes.push({to:l.id,drop:l.points[0],wanted:lineRawNeed(l),types:transportInputs(l.product),lines:[l],helper:l.crew[0]})
  }
  return routes
}

// Dispatch and the Personnel tab use the same product restrictions, including stock production.
function componentLines(s,type) {
  // Shop stock can be made before an order is active, with the same participating lines.
  const lines=[{id:0,product:s.product},...s.lines].filter(l=>toolChains[l.product].includes(type))
  if(!lines.length) return [{id:0,product:techProduct(departments[type][2])}]
  const active=l=>l.id?!!(l.remaining&&sideStationsReady(s,l)):!!s.job
  return lines.sort((a,b)=>Number(active(b))-Number(active(a)))
}
function mainBlankHandler(s,w,product=s.product) {
  const scope=w.assignment
  return (scope?.routes?.[0]||scope?.paths&&Object.hasOwn(scope.paths,0))&&
    coversPartRoute(s,w,0,{id:0,product},'blank')
}
function partDestinations(s,m) {
  const routes=lineSupplyRoutes(s)
  const rawLoad=inputLoad(s,0,'blank')
  if(s.job&&(rawLoad||m.handlers?.some(w=>mainBlankHandler(s,w)))) {
    // The warehouse still handles its own trips. Only explicitly assigned carts take a main-line raw load.
    const remaining=s.job.qty-Math.max(...activeStations(s).map(p=>p.made))
    const wanted=Math.min(feederAllocation(s),feederTarget(s),remaining)-s.feeder.qty
    const threshold=Math.max(0,feederTarget(s)-cartStage(s).units)
    if(rawLoad||!s.restock&&s.feeder.qty<=threshold&&wanted>0)
      routes.push({to:0,drop:feederPoint(s),wanted,types:['blank'],lines:[{id:0,product:s.product}],
        helper:rawLoad?.parked?s.posts[5]:null})
  }
  if(s.departments) for(const w of m.roster) if(w.department) {
    const {receiver:to,spot:drop,type}=w.department
    const input=departments[type][5]
    const raw=shopMaterials[type]
    const lines=componentLines(s,type)
    const o=s.objects.find(o=>departments[o.type]&&-cell(o.x,o.y)===to)
    const capacity=shopInputLimit(s,o)
    const missing=partsTarget(s,type)-(s.network.parts[type]||0)
    const wanted=raw?Math.min(capacity-Number(!!o?.cuts),Math.ceil((missing-(o?.cuts||0))/raw[1])):
      Math.min(capacity,missing)
    routes.push({to,drop,wanted,refill:Math.max(0,capacity-cartStage(s).units),asset:o?.assetId,material:raw?.[0],types:[input||'blank'],lines,helper:w.serial})
  }
  return routes
}

// A single pickup takes a compatible kit first. Loose parts form a separate load.
function pickupStock(s,product,slot,to) {
  if(slot==='blank') return {stock:pickupBlanks(s,product,to)}
  const kit=product!=null?componentFor(product,slot):null
  const kits=freeKits(s,kit)
  return {kit,kits,stock:kits||freeParts(s,slot)}
}

// A shared shelf has different reservations for assembly and prefabrication.
function pickupBlanks(s,product,to) {
  let available=freeStock(s,0,product)
  if(available>0&&to>0&&s.objects.some(o=>shopMaterials[o.type]?.[0]===product&&!o.stopped)) {
    // A cart for an assembly line must leave the sheets promised to its own upstream shops.
    const local=shopDemand(s).get(product)
    if(local?.needed) {
      const allocated=s.stock[product]-available-reservedShopStock(s,product)
      available=Math.min(available,Math.max(0,assemblyBlanks(s,product,local)-allocated))
    }
  }
  if(available>0&&to<0) {
    // Stock production may only draw on surplus once the signed orders have their parts.
    const committed=assemblyBlanks(s,product)
    const held=reservedShopStock(s,product)
    if(committed) available=Math.min(available,Math.max(0,s.stock[product]-committed-held))
  }
  return available
}

// Count each reserved bin once, including the stock already travelling in a cart.
function partBatch(s,route,slot,preview=false) {
  const {to,wanted}=route
  const product=to<0?route.material:route.lines[0].product
  const bin=inputLoad(s,to,slot)
  const intake=to<0?'in-'+route.asset:!to&&slot==='blank'?'feed':'slot-'+to+'-'+slot
  const q=queueMap(s).queues[intake]
  const space=q?.racks.length?bufferLimit(s,intake)-Number(!!q.machine?.cuts):Infinity
  const need=Math.min(space,slot==='blank'&&to>0?wanted-substitutesOnHand(s,product,to):wanted)
  const refill=q?.racks.length&&intake!=='feed'?Math.max(0,space-cartStage(s).units):route.refill??refillAt
  if(need<=0||bin&&(bin.carrying||bin.qty>=need||bin.qty>refill)) return
  const {kit,kits,stock:available}=pickupStock(s,product,slot,to)
  const type=kits?null:slot
  if(available<=0||bin&&bin.type!==type) return
  const id=kits?kit:slot==='blank'?product:undefined
  const load=bin||{to,type,product:id,qty:0}
  if(type===null) load.slot=slot
  let limit=cartStage(s).units
  if(!preview&&to>=0) {
    const line=to?route.lines[0]:null,rule=ruleFor(s,line,slot)
    if(rule) {
      limit=supplyPickup(s,line,slot,rule,available,need,load.qty).take
      if(!limit) return
    }
  }
  return {load,available,need,limit}
}

// Check the path before dispatch. An unreachable bin must not occupy the only shared cart.
function partPathOpen(s,m,drop,batch,bin,owner) {
  const [x,y]=drop
  if(!m.costs[cell(x,y)]) return false
  if(batch) return !!collectionPoint(s,m,batch.load.type,batch.available,drop,{x,y})
  const from=bin.parked?nearGoal(m,bin.parked):owner?.agent&&[owner.agent.x,owner.agent.y]
  return !from||flow(m,cell(x,y))[cell(...from)]!==65535
}

// Follow the cached field in game days. A path costs half as much in routing but is only 32% faster.
function coverWalk(m,from,to,pace,helper) {
  let at=cell(...from),days=0
  const end=cell(...to),dist=flow(m,end)
  if(!m.costs[at]||!m.costs[end]||dist[at]===65535) return Infinity
  while(at!==end) {
    days+=1/(pace*secondsPerDay*(m.costs[at]===5?1.32:1))
    at=[at+64,at-64,at+1,at-1].find(next=>m.costs[next]&&dist[at]===dist[next]+m.costs[next])
    if(at===undefined) return Infinity
    if(helper&&m.busy[at]&&at!==cell(helper.x,helper.y)) days+=pedestrianWait
  }
  return days
}

// Use the same shelf as partsRun. An interrupted trip starts at the reserved load.
function coverPickup(s,m,{route,slot},from) {
  const bin=inputLoad(s,route.to,slot)
  if(bin?.parked) return nearGoal(m,bin.parked)
  if(bin?.carrying) return from
  const batch=partBatch(s,route,slot)
  return batch&&collectionPoint(s,m,batch.load.type,batch.available,route.drop,{x:from[0],y:from[1]})?.point
}

// Packing has priority on the main cart. Count only goods already at the two stations.
function coverPackingBatch(s,days) {
  const batch=cartBatch(s)
  if(batch) return batch
  const [a,b]=activeStations(s)
  if(!a.operation||!s.operators?.[1]||b.service||b.health<=0||b.fitting||b.buildUntil>s.time) return 0
  const finished=b.buffer+Math.min(a.buffer,Math.floor(b.phase+days*pressAdvance(s,b,false)))
  return finished<expectedLoad(s,null,Math.max(1,(s.job?.qty||0)-b.made+b.buffer))?0:Math.min(outputLimit(s,null),finished)
}

// Estimate the handler's earliest return after the current parts trip or delivery to packing.
function handlerDelivery(s,m,w,call,job) {
  const a=w.agent||s.cart,pace=cartWalkingPace(s,w),load=driverLoad(s,w)
  let from=[Math.round(a.x),Math.round(a.y)]
  let days=Math.max(0,(w.breakEnd||0)-s.time,(w.entryAt||0)-s.time)
  const walkTo=(point,speed=pace)=>{
    days+=coverWalk(m,from,point,speed)
    from=point
  }
  if(job) {
    const pickup=coverPickup(s,m,job,from)
    if(!pickup||job.blocked) return 0
    walkTo(pickup)
    walkTo(job.route.drop)
  } else if(w.lineId) {
    const line=s.lines.find(l=>l.id===w.lineId)
    if(!load||!line?.points?.every(Boolean)) return 0
    walkTo(line.points[3])
  } else {
    const cart=w.post===2?s.cart:w
    const speed=cart===s.cart?1.94*(s.travel||1):pace
    const unload=cartUnloadDays(s)
    if(load) {
      walkTo(deliveryPoint(s),speed)
      days+=unload*(load-(cart.handoff||0))
    }

    // Only credit a confirmed return trip or pickup. A stationary empty cart can still be reassigned.
    const batch=cart===s.cart&&call.team.length===1&&(load||cart.next||cart.pickup)&&coverPackingBatch(s,days)
    if(batch) {
      for(const stop of cartStops(s).slice(cart.pickup||0)) walkTo(stop,speed)
      walkTo(deliveryPoint(s),speed)
      days+=unload*batch
    } else if(!load) return 0
  }
  const pickup=coverPickup(s,m,call,from)
  if(!pickup) return 0
  walkTo(pickup)
  walkTo(call.route.drop)
  return days
}

// A serial line can fill both output buffers before its only cart must clear more space.
function coverStockDays(s,call,raw,ready,phase,rate,helper) {
  const [a,b]=activeStations(s),wanted=call.route.wanted,cart=s.cart

  // Only the enforced wait for this input stops consumption. Resume at full speed on delivery.
  const supply=s.orderQueue[0]?.product===s.product?raw:Math.min(raw,wanted)
  const idle=ready<supply?Math.max(0,helper-Math.max(0,ready-phase)/rate):0
  const days=(supply-phase)/rate+idle
  if(!a.operation||call.team.length!==1||call.team[0].post!==2) return days

  // A follow-up cannot start until the only cart has handed over every remaining unit.
  const unload=cartUnloadDays(s),sorting=unload*(cart.load-(cart.handoff||0))
  if(raw>=wanted) return Math.max(days,sorting+unload*(a.buffer+b.buffer+wanted))
  if(!cart.load) return days

  // Earliest possible pickup, followed by enough full trips to release the remaining slots.
  const slots=raw+a.buffer+b.buffer-2*bufferLimit(s,'cart')
  if(slots<=0) return days
  const way=coverWalk(mapOf(s),deliveryPoint(s),cartStops(s)[0],1.94*s.travel)
  if(!Number.isFinite(way)) return days
  const size=outputLimit(s,null),trips=Math.ceil(slots/size)-1
  return Math.max(days,sorting+way+trips*(size*unload+2*way)+(slots-trips*size-phase)/rate)
}

// Allow two days for replanning and traffic beyond the occupied tiles (observed p90 1.8 days).
// The return to storage is part of the detour. The refill covers only storage to feeder.
function usefulCover(helper,driver,untilEmpty,stockDays,back,refill,allowance=2) {
  return Number.isFinite(driver)&&Number.isFinite(back+refill)&&
    Math.max(0,helper-untilEmpty)<Math.max(0,driver-untilEmpty)&&
    helper+back+refill+allowance<=stockDays
}

// Consider one extra main-line trip only after every eligible handler has a duty.
function storekeeperCover(s,m,call,jobs) {
  const {route,slot,team,backup:w}=call,a=w.agent

  // A refill threshold is a request. Never interrupt the walk once the storekeeper has accepted it.
  if(!a||a.partTo!=null||a.activity==='fetch'||s.setup||s.strike||
    s.briefings?.current?.serial===w.serial||holdRelease(s)) return false
  const [p,other]=activeStations(s)
  if(p.removed||p.service||p.fitting||p.health<=0||p.buildUntil>s.time||!s.operators?.[0]||
    p.buffer>=bufferLimit(s,'cart')||s.fumes>90||dockMissing(s,s.product)) return false

  // With work queued behind a full final output, the cart must clear it before more inputs can help.
  if(p.operation&&p.buffer&&other.buffer>=bufferLimit(s,'cart')) return false
  const missing=partsCost(s,s.product,0)
  if(missing&&(!s.network.buyParts||s.money<missing)) return false

  // Only a stroke releases the upstream shop's inventory. Moving it onto a cart does not free capacity.
  // Count inputs already at the machine and allow a stopped press to resume at its full stroke rate.
  const ready=readyQty(inputLoad(s,0,slot))
  const substitutes=readyQty(inputLoad(s,0,rawSlots[s.product]))
  const raw=Math.min(s.feeder.qty,availableBlanks(s,s.product))+substitutes
  const rate=Math.max(pressAdvance(s,p,true),p.operation?0:pressAdvance(s,other,false))
  const phase=p.operation?p.phase:Math.max(p.phase,other.phase)
  if(!rate||!raw) return false
  const stage=paceSetter(s)
  const untilEmpty=Math.max(0,ready-phase,stage==='feed'?0:upstreamWork(s,stage))/rate
  const drop=route.drop,pace=walkingPace(w),from=[a.x,a.y]
  const pickup=coverPickup(s,m,call,from)
  if(!pickup) return false
  const helper=coverWalk(m,from,pickup,pace,a)+coverWalk(m,pickup,drop,pace,a)
  if(!Number.isFinite(helper)) return false
  let driver=Infinity
  for(const handler of team) {
    driver=Math.min(driver,handlerDelivery(s,m,handler,call,jobs.get(handler.serial)))
    if(driver<=helper) return false
  }

  // A signed follow-up can need another refill. Protect that duty even near the end of a lot.
  const refill=route.wanted>raw||s.orderQueue.length
  const stockDays=refill?coverStockDays(s,call,raw,ready,phase,rate,helper):Infinity
  const store=stockPoint(s)
  return usefulCover(helper,driver,untilEmpty,stockDays,refill?coverWalk(m,drop,store,pace):0,
    refill?coverWalk(m,store,drop,pace):0)
}

function coversPartRoute(s,w,to,l,slot,asset) {
  const paths=w.assignment?.paths?.[l.id]
  if(paths) return coversLine(w,l.id,l.product)&&paths.includes(inputPath(to,slot,asset))
  return coversTransport(s,w,l.id,l.product,'before')&&(to>=0||!w.assignment?.routes?.[l.id])
}

// Match one worker to each destination and input. A busy driver is still assigned to the line.
function planParts(s,m) {
  const jobs=m.partJobs=new Map()
  m.partQueue=null
  m.pickups=null
  if(s.incident||evacuation(s)||!s.departments&&!s.lines.length&&!partLists[s.product].length&&!s.partLoads?.length&&
    !m.handlers.some(w=>mainBlankHandler(s,w))) return
  const routes=partDestinations(s,m)
  const active=new Map((m.carriers||m.roster).map(w=>[w.serial,w]))
  const calls=[]
  for(const route of routes) {
    const {to,lines,helper}=route
    const backup=active.get(helper)
    for(const slot of route.types) {
      const b=inputLoad(s,to,slot)
      const batch=b?.carrying?null:partBatch(s,route,slot)
      if(!b?.carrying&&!batch) continue
      const owner=b?.carrying&&active.get(b.worker)
      if(owner&&partTrip(s,owner)!==b) continue
      const mainBlank=to===0&&slot==='blank'
      const team=m.handlers.filter(w=>canDispatchCart(s,w)&&(!mainBlank||b?.carrying||mainBlankHandler(s,w))&&
        lines.some(l=>coversPartRoute(s,w,to,l,slot,route.asset)))

      // Retain the reason at the machine while the driver handles reachable trips.
      const blocked=partPathOpen(s,m,route.drop,batch,b,owner)?null:batch?.load||b
      const call={route,slot,team,backup,blocked}
      if(blocked) (m.partQueue??=new Map()).set(to+':'+slot,'Wartet auf freien Weg')
      if(owner&&!blocked&&(owner===backup||shiftTrade(owner)==='Transport'&&!driverLoad(s,owner))) jobs.set(owner.serial,call)
      else calls.push(call)
    }
  }

  // The receiving machine may have stopped, moved or lost its operator since pickup.
  // Leave the load where the driver stood before assigning the cart to another trip.
  for(const b of s.partLoads||[]) {
    if(!b.carrying||b.parked||jobs.has(b.worker)) continue
    const owner=active.get(b.worker)
    if(owner) parkPartTrip(s,owner)
  }

  // Unclaimed stops may share a trip. A driver already on the way retains the call.
  m.pickups=calls

  // Keep pickups in progress. Supply empty inputs before topping up a bin with working stock.
  const rank=({route,slot,blocked})=>{
    if(blocked) return Infinity
    const b=inputLoad(s,route.to,slot)
    return b?.carrying?-1:readyQty(b)
  }
  const queued=m.readySince||new Map()
  m.readySince=new Map()
  for(const call of calls) {
    if(call.blocked) continue
    call.key=call.route.to+':'+call.slot
    call.since=queued.get(call.key)??s.time
    m.readySince.set(call.key,call.since)
  }

  // Rank each driver's alternatives from that driver's tile, before allocating shared calls.
  const preferred=new Map()
  for(const w of m.handlers) {
    const rule=w.visitRule||(s.collection?'age':null)
    if(!rule||jobs.has(w.serial)) continue
    const from=w.agent?[w.agent.x,w.agent.y]:[Math.round(s.cart.x),Math.round(s.cart.y)]
    let best
    for(const call of calls) {
      if(call.blocked||!call.team.includes(w)) continue
      const {to}=call.route
      if(w.agent?.partTo===to&&w.agent.partSlot===call.slot) {best={call};break}
      const spot=coverPickup(s,m,call,from)
      const distance=spot?flow(m,cell(...spot))[cell(...from)]:65535
      if(distance===65535) continue
      const line=to>0?call.route.lines[0]:null
      const threat=rule==='protect'&&threatenedStep(s,line)==='feed'&&!readyQty(inputLoad(s,to,call.slot))
      const entry={call,key:call.key,since:call.since,distance,threat}
      if(!best||compareVisit(rule,entry,best)<0) best=entry
    }
    if(best) preferred.set(w,best)
  }
  calls.sort((a,b)=>rank(a)-rank(b))
  for(const call of calls) {
    const {route,slot,team,backup,blocked}=call
    const continuing=w=>!blocked&&w.agent?.partTo===route.to&&w.agent.partSlot===slot
    const free=w=>!jobs.has(w.serial)&&!(w.breakEnd>s.time||w.entryAt>s.time)

    // Keep an accepted pickup through the walk to the shelf, even if a cart becomes free.
    const help=route.to===0&&team.length&&!blocked&&backup&&free(backup)&&!s.restock
    const accepted=help&&continuing(backup)
    if(accepted&&!inputLoad(s,0,slot)?.parked) {
      jobs.set(backup.serial,call)
      continue
    }

    // An empty return trip can turn towards a shelf at the next tile.
    const returning=w=>w.post===2&&!w.lineId&&s.cart.next&&!s.cart.load&&!s.cart.pickup
    const drivers=team.filter(w=>free(w)&&(!onLineTrip(s,w)||!blocked&&returning(w)))
    const driver=drivers.find(continuing)||drivers.find(w=>{
      const choice=preferred.get(w)?.call
      if(choice&&choice!==call&&!Array.from(jobs.values()).includes(choice)) return false
      if(s.job&&(w.post===2||blocked&&w.lineId===0)) {
        if(s.cart.parked?.length||cartBatch(s)) return false
        if(cartStock(s)&&route.to<0&&activeStations(s)[0].state==='Läuft') return false
      }
      return !s.lines.some(l=>(l.crew[2]===w.serial||blocked&&w.lineId===l.id)&&sideDemand(s,l,2))
    })
    if(driver) {
      jobs.set(driver.serial,call)
      const entry=preferred.get(driver)
      if(entry?.call===call) recordVisit(s,driver,driver.visitRule||'age',entry)
    }
    else if(accepted||help&&!s.meeting&&storekeeperCover(s,m,call,jobs)) jobs.set(backup.serial,call)
    else if(team.length) {
      if(!blocked) (m.partQueue??=new Map()).set(route.to+':'+slot,'Wartet auf Teilewagen')
    } else if(backup&&free(backup)) {
      // Losing the last driver must not interrupt the walk to storage before s.restock is set.
      if(!route.to&&(s.meeting||s.restock||backup.agent?.activity==='fetch'||
        !s.feeder.qty&&!substitutesOnHand(s,s.product,0)&&availableBlanks(s,s.product))) continue
      if(route.to>0&&(backup.lineId!==route.to||route.lines[0].formed)) continue
      jobs.set(backup.serial,call)
    }
  }
}

function partTrip(s,w) {
  let first
  for(const b of s.partLoads||[]) if(b.worker===w.serial&&(!first||b.stop<first.stop)) first=b
  return first
}

// The reason belongs to the actual trip, even when the recipient never left the machine.
function partWait(s,to,slot) {
  const m=mapOf(s),reason=m.partQueue?.get(to+':'+slot)
  const carrier=(m.carriers||m.roster)?.find(w=>w.agent?.partTo===to&&w.agent.partSlot===slot)
  if(reason==='Wartet auf freien Weg'||carrier?.agent.activity==='blockedParts') return 'Wartet auf freien Weg'
  const bin=inputLoad(s,to,slot)
  if(bin?.parked) return 'Wartet auf Abholung'
  if(bin?.carrying) return 'Teile unterwegs'
  if(carrier) return 'Teile abholen'
  return reason||'Wartet auf Lager'
}
function cartLine(w) {
  return w.agent?.partLine??w.lineId??(w.post===2?0:null)
}

// A shift change leaves the consignment at the last accessible tile until another cart arrives.
function parkPartTrip(s,w) {
  if(!w.agent) return
  for(const b of s.partLoads||[]) if(b.worker===w.serial) {
    delete w.haulLeg
    b.parked=[w.agent.x,w.agent.y]
    delete b.worker
    delete b.stop
  }
}

function partCargo(s,serial) {
  let total=0
  for(const b of s.partLoads||[]) if(b.worker===serial) total+=b.carrying
  return total
}

// Reserve one share in the destination's normal bin. Consumption still debits plant stock.
function takeShare(s,w,route,slot,batch,pickup,room) {
  const {load:b,need,limit}=batch
  const qty=Math.min(need-b.qty,limit,pickup.qty,room)
  if(qty<=0) return
  meterBegin(s,inputMeterKey(s,route.to,slot))
  flowPickup(s,route.to,slot,b,pickup.machine,qty)
  b.carrying=qty
  b.qty+=qty
  b.worker=w.serial
  if(pickup.machine) {
    b.sourceAsset=pickup.machine.assetId
    pickup.machine.output-=qty
  }
  if(!s.partLoads.includes(b)) s.partLoads.push(b)
  return b
}

// Keep the first delivery unchanged. Append a stop only if it saves a return to the same shelf.
function combinePickups(s,m,w,call,first,pickup) {
  let room=cartStage(s).units-first.carrying
  if(!room||shiftTrade(w)!=='Transport'||!m.pickups) return
  let last=call.route.drop,stop=0
  const source=cell(...pickup.point)
  const assigned=new Set(m.partJobs.values())
  for(const next of m.pickups) {
    if(next.blocked||assigned.has(next)||!next.team.includes(w)) continue
    const {route,slot}=next
    const batch=partBatch(s,route,slot)
    if(!batch||batch.load.type!==first.type||batch.load.product!==first.product) continue
    const supply=collectionPoint(s,m,first.type,batch.available,route.drop,w.agent)
    if(!supply||supply.machine!==pickup.machine||cell(...supply.point)!==source) continue
    const field=flow(m,cell(...route.drop))
    const travel=field[cell(...last)]
    if(travel===65535||travel>=flow(m,source)[cell(...last)]+field[source]) continue
    const share=takeShare(s,w,route,slot,batch,supply,room)
    if(!share) continue
    first.stop=0
    share.stop=++stop
    last=route.drop
    room-=share.carrying
    if(!room) break
  }
}

// Recheck availability on arrival. Walking to a shelf neither reserves stock nor debits it.
function partsRun(s,w,m) {
  const call=m.partJobs?.get(w.serial)
  if(!call||s.incident||s.strike) return
  const a=w.agent,{route,slot}=call
  const {to,drop}=route
  const line=route.lines.find(l=>coversPartRoute(s,w,to,l,slot,route.asset))||route.lines[0]
  const here=([x,y])=>a.x===x&&a.y===y&&!a.dx&&!a.dy
  const goal=([x,y],task,action,cargo)=>({x,y,task,action,cargo,face:a.face,partTo:to,partSlot:slot,partLine:line.id})
  const blocked=b=>goal([a.x,a.y],'Wartet auf freien Weg · '+partLabel(b),'blockedParts',b.carrying&&!b.parked?'trolley':undefined)
  const deliver=b=>{
    b.worker=w.serial
    return goal(drop,partLabel(b)+' × '+b.carrying+' · '+loadDestination(s,to),'moveParts','trolley')
  }
  // Hand a batch across the last tile instead of driving through the machine operator.
  const alongside=([x,y])=>!a.dx&&!a.dy&&Math.abs(a.x-x)+Math.abs(a.y-y)===1
  const moving=inputLoad(s,to,slot)
  if(moving?.worker!==w.serial&&!canDispatchCart(s,w)) return
  if(call.blocked) return blocked(call.blocked)
  if(moving?.carrying) {
    if(moving.worker!=null&&(moving.worker!==w.serial||partTrip(s,w)!==moving)) return
    if(moving.parked) {
      const spot=nearGoal(m,moving.parked)
      if(flow(m,cell(...spot))[cell(a.x,a.y)]===65535) return blocked(moving)
      if(!here(spot)) return goal(spot,'Teile abholen · '+partLabel(moving),'getParts')
      finishHaulLeg(s,w)
      delete moving.parked
      moving.worker=w.serial
    }
    if(!m.costs[cell(...drop)]||flow(m,cell(...drop))[cell(a.x,a.y)]===65535) return blocked(moving)
    if(!here(drop)&&!(shiftTrade(w)==='Transport'&&alongside(drop))) return deliver(moving)

    // The main handler brings the same empty cart back from the delivery point.
    if(w.post===2&&!w.lineId&&!s.cart.load&&!s.cart.next) {
      s.cart.x=a.x
      s.cart.y=a.y
    }
    if(shiftTrade(w)==='Transport'&&!s.design) haulSupply(s,w,line.id,to,moving,slot)
    meterInput(s,to,slot,moving.carrying)
    if(to===0&&slot==='blank') {
      s.feeder.qty+=moving.carrying
      s.partLoads.splice(s.partLoads.indexOf(moving),1)
      return
    }
    if(moving.sourceAsset&&to>=0) countMeter(s,meterLine(line)+'from:'+moving.sourceAsset,moving.carrying)
    delete moving.worker
    delete moving.stop
    delete moving.carrying
    delete moving.sourceAsset
    return
  }
  const batch=partBatch(s,route,slot)
  if(!batch) return
  const {load:b,available}=batch
  const pickup=collectionPoint(s,m,b.type,available,drop,a)
  if(!pickup||flow(m,cell(...pickup.point))[cell(a.x,a.y)]===65535) return blocked(b)

  // Before pickup the source can change. Only the loaded cart keeps it through a shift change or reload.
  if(pickup.machine) call.sourceAsset=pickup.machine.assetId
  if(!here(pickup.point)&&!(pickup.machine&&shiftTrade(w)==='Transport'&&alongside(pickup.point)&&!here(drop)&&!alongside(drop)))
    return goal(pickup.point,'Teile abholen · '+partLabel(b),'getParts')
  if(!takeShare(s,w,route,slot,batch,pickup,cartStage(s).units)) return
  finishHaulLeg(s,w)
  combinePickups(s,m,w,call,b,pickup)
  return deliver(b)
}

function loadDestination(s,to) {
  if(!to) return finishingLine(s)?activeStations(s)[0].name:'Pressen'
  if(to>0) return 'Linie '+to
  const o=s.objects.find(o=>-cell(o.x,o.y)===to&&departments[o.type])
  return o?departments[o.type][0]:'Vorfertigung'
}

// Old reservations hold a subset of the inventory. Return retired inputs to the warehouse
// without deleting the original stock, charging the player or redirecting it to a new slot.
function restoreMaterialInputs(s,fail) {
  if(!s.partLoads?.length) return
  validateLoads(s,fail,true)
  s.partLoads=s.partLoads.filter(b=>{
    if(b.to<0||b.type==='blank') return true
    const id=b.to?s.lines.find(l=>l.id===b.to).product:s.product
    const slot=b.slot||b.type
    return partLists[id].includes(slot)&&(b.type!==null||componentFor(id,slot)===b.product)
  })
}
function previousComponent(id,type) {
  if(id===38&&type==='rubber') return 19
  if(type==='wire'&&id>=classicCount&&id!==39&&research[21][1]<=research[id][1]&&!legacyRecipeSlots(id).includes('engine')) return 21
  return componentFor(id,type)
}

// Never accept a duplicate consignment or reserve more stock than exists in a save.
function validateLoads(s,fail,legacy=false) {
  if(s.partLoads!==undefined&&!Array.isArray(s.partLoads)) fail()
  const seen=new Set(),moving=new Map()
  for(const b of s.partLoads||[]) {
    if(!b||!Number.isSafeInteger(b.to)||!Number.isInteger(b.qty)||b.qty<1) fail()
    if(b.sourceAsset!==undefined&&(!b.carrying||!departments[b.type]||!Number.isSafeInteger(b.sourceAsset)||
      b.sourceAsset<1||b.sourceAsset>s.assetSerial)) fail()
    const slot=b.slot||b.type
    const key=b.to+':'+slot
    if(seen.has(key)) fail()
    seen.add(key)
    if(b.worker!=null||b.parked!==undefined) {
      if(!Number.isInteger(b.carrying)||b.carrying<1||b.carrying>Math.min(cartLimit(s).units,b.qty)) fail()
      if(b.parked!==undefined) {
        if(b.worker!=null||!Array.isArray(b.parked)||b.parked.length!==2||!b.parked.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<32)) fail()
      } else {
        if(!Number.isSafeInteger(b.worker)) fail()
        const trip=moving.get(b.worker)||{first:b,qty:0,stops:new Set()}
        const {first,stops}=trip
        if(b.stop!=null&&(!Number.isSafeInteger(b.stop)||b.stop<0||b.stop>=cartLimit(s).units)) fail()
        if(stops.size&&(first.stop==null||b.stop==null||first.type!==b.type||first.product!==b.product||
          first.sourceAsset!==b.sourceAsset)||stops.has(b.stop)) fail()
        stops.add(b.stop)
        trip.qty+=b.carrying
        if(trip.qty>cartLimit(s).units) fail()
        moving.set(b.worker,trip)
      }
    } else if(b.carrying!==undefined) fail()
    let product=!b.to?s.product:s.lines.find(l=>l.id===b.to)?.product
    if(b.to<0) {
      const o=s.objects.find(o=>-cell(o.x,o.y)===b.to&&departments[o.type])
      if(!o||b.slot!==undefined||(departments[o.type][5]||'blank')!==b.type) fail()

      // A disconnected rack may drain its committed goods after loading the game.
      const id=shopInputQueue(o)
      const racks=id?s.objects.filter(r=>r.type==='buffer'&&(r.station===id||r.connections?.includes(id))).length:0
      if(b.qty+Number(!!o.cuts)>shopInputBase+racks*rackSize) fail()
      product=shopMaterials[o.type]?.[0]
    } else if(b.qty>cartLimit(s).units+refillAt+rackSize*s.objects.filter(r=>r.type==='buffer'&&r.connections?.includes('slot-'+b.to+'-'+slot)).length||product==null||
      slot!=='blank'&&!(legacy?legacyRecipeSlots(product):partLists[product])?.includes(slot)) fail()
    if(b.type==='blank') {
      if(b.product!==product||!b.to&&(b.slot!==undefined||b.carrying!==b.qty)||
        unassigned(s,'blank',product,s.stock[product])<0) fail()
    } else if(b.type===null) {
      const expected=legacy?previousComponent(product,slot):componentFor(product,slot)
      if(!Number.isInteger(b.product)||expected!==b.product||freeKits(s,b.product)<0) fail()
    } else if(!Object.hasOwn(departments,b.type)||b.product!==undefined||b.slot!==undefined||freeParts(s,b.type)<0) fail()
  }
  for(const o of s.objects) if(o.cuts!==undefined) {
    const raw=shopMaterials[o.type]
    if(!raw||!Number.isSafeInteger(o.cuts)||o.cuts<0||o.cuts>=raw[1]) fail()
  }
  const totals={}
  for(const o of s.objects) if(o.output!==undefined) {
    if(!departments[o.type]||!Number.isSafeInteger(o.output)||o.output<0) fail()
    totals[o.type]=(totals[o.type]||0)+o.output
  }
  for(const [type,qty] of Object.entries(totals)) if(qty>freeParts(s,type)) fail()
}
