'use strict'

// A line owns its release and collection settings even between two orders.
const pickupRules={now:'Sofort',half:'Halbe Ladung',full:'Volle Ladung',need:'Nach Bedarf'}
const visitRules={age:'Längste Wartezeit',near:'Kürzester Weg',protect:'Engpass schützen'}
const pacingDays={small:1,normal:2,large:3}
function restoreControl(line,time) {
  if(!Object.hasOwn(pickupRules,line.collection)) delete line.collection
  if(line.authority) line.authority=Object.fromEntries(Object.keys(authorityLabels).filter(key=>line.authority[key]===true).map(key=>[key,true]))
  if(!stageKeys.includes(line.drum)||line.id&&line.drum==='lift') delete line.drum
  if(line.justInTime!==true) delete line.justInTime
  const change=line.controlChange
  if(change&&(!Number.isFinite(change.time)||change.time<0||change.time>time||!products[change.product]||
    !Object.hasOwn(changeOptions,change.field)||![change.to,change.from].every(v=>v==null||Object.hasOwn(changeOptions[change.field],v))||
    ![undefined,1,2].includes(change.index)||change.why&&!stageKeys.includes(change.why))) delete line.controlChange
  if(!Number.isFinite(line.shipmentStart)||line.shipmentStart<0||line.shipmentStart>time) delete line.shipmentStart
  if(line.routesPolicy) line.routesPolicy=Object.fromEntries(Object.entries(line.routesPolicy).filter(([id,rule])=>
    (id==='cart'||id==='blank'||Object.hasOwn(departments,id))&&Object.hasOwn(pickupRules,rule)))
  if(!Number.isSafeInteger(line.beatOffset)||line.beatOffset<0) delete line.beatOffset
  if(!Number.isFinite(line.firstBeat)||line.firstBeat<0||line.firstBeat>time) delete line.firstBeat
}

// The market book already retains twelve months plus the partial boundary month.
// Older books identify lots by serial. Match the invoices and active loads without guessing from product.
function dispatchHistory(s,line) {
  const sources=new Map()
  for(const order of [...s.settlements.rows,...s.accounts,...s.freight||[],s.job,s.runout,...s.lines]) {
    if(order?.lotId) sources.set(order.lotId,order.line??order.id??0)
  }
  const id=line?.id||0,points=Array(12).fill(0)
  let start=(line||s).shipmentStart||0,expected=s.month
  for(const book of [...s.volumes||[],s.previousVolume]) {
    if(!book||book.month!==expected) break
    const base=book.month*MONTH
    const shipped=Object.values(book.main).reduce((a,b)=>a+b,0)
    const tracked=(book.loads||[]).reduce((sum,load)=>sum+load.qty,0)
    if(book.incomplete||tracked<shipped) start=Math.max(start,base+MONTH)
    for(const load of book.loads||[]) {
      if(!load.lot&&load.line==null) continue
      const origin=load.line??sources.get(load.lot)
      const time=base+load.day
      if(origin==null) {
        start=Math.max(start,time)
        continue
      }
      const i=11-Math.floor((s.time-time)/MONTH)
      if(origin===id&&i>=0&&i<12) points[i]+=load.qty
    }
    expected--
  }
  const days=Math.max(0,Math.min(12*MONTH,s.time-Math.max(start,(expected+1)*MONTH)))
  for(let i=0;i<12;i++) if(days<=(11-i)*MONTH) points[i]=null
  const mean=n=>days<n*MONTH?null:points.slice(-n).reduce((a,b)=>a+b,0)/n
  return {points,days,quarter:mean(3),year:mean(12)}
}

function releaseMode(s,line) {
  return line?line.releaseMode||(useJit(s)?'rope':'push'):s.productionMode||'push'
}
function ruleFor(s,line,slot) {
  const owner=line||s
  return owner.routesPolicy?.[slot]||owner.collection
}

// Only the permanent space and outstanding lot cap a batch. Reservations reduce free room.
function pickupPlan(rule,capacity,ready,space,urgent,legacy=4) {
  const minimum=rule==='now'||rule==='need'&&urgent?1:rule==='half'?Math.ceil(capacity/2):rule?capacity:Math.min(legacy,capacity)
  const possible=Math.min(space,ready,capacity)
  return {minimum,capacity,ready,space,take:possible>=minimum?possible:0}
}

function outputLimit(s,line) {
  const limit=bufferLimit(s,line?'line-'+line.id:'pack')
  const source=line?6:bufferLimit(s,'cart')
  const owner=line||s,mode=releaseMode(s,line)
  let ceiling=mode==='half'?Math.floor(source/2)+1:source
  if(mode==='rope'&&!owner.drum) {
    if(line) ceiling=Math.min(ceiling,lineReserve(s,line))
    else if(paceSetter(s)==='cart') ceiling=Math.min(ceiling,releaseLimit(s,'cart'))
  }
  if(!line&&useJit(s)) ceiling=Math.min(ceiling,3)
  return Math.min(cartStage(s).sets,limit,ceiling)
}

// Use the same attainable pickup for forecasts and dispatch. A larger ready pile
// can fill a cart even when the rule would have allowed an earlier departure.
function expectedLoad(s,line,remaining=Infinity) {
  const rule=ruleFor(s,line,'cart'),cap=Math.min(remaining,outputLimit(s,line))
  return pickupPlan(rule,cap,cap,cap,false,!line&&useJit(s)?3:4).minimum
}

function outputPickup(s,line,rule=ruleFor(s,line,'cart')) {
  const ready=line?line.parts:cartStock(s)
  const limit=bufferLimit(s,line?'line-'+line.id:'pack')
  const stock=line?line.packed+(line.transit||0):s.waiting+mainTransit(s)
  const last=line?null:activeStations(s)[1]
  const remaining=line?line.remaining-stock:(s.job?.qty||0)-last.made+last.buffer
  const cap=Math.min(outputLimit(s,line),Math.max(0,remaining))
  const space=limit-stock

  // Old side carts could take the one free place once four parts were ready.
  // Main carts already kept their cargo until a table could accept it.
  if(!rule) {
    const plan=pickupPlan(null,Math.min(cartStage(s).sets,Math.max(0,remaining)),ready,cartStage(s).sets,false,!line&&useJit(s)?3:4)
    if(!line&&s.job&&activeStations(s).some(p=>p.made<s.job.qty)&&ready<(useJit(s)?3:4)) plan.take=0
    if(line) {
      plan.space=space
      plan.take=Math.max(0,Math.min(space,plan.take))
    }
    return plan
  }
  let urgent=false
  if(rule==='need'&&ready&&ready<cap) {
    const {capacity:c}=problemRates(s,line,mainCapacity(s))
    const cover=stock*MONTH/(c.pack||1)
    urgent=cover<=(cap-ready)*MONTH/(c.feed||1)+cap*MONTH/(c.cart||1)
  }
  return pickupPlan(rule,cap,ready,space,urgent)
}

function plannedRelease(slot,travel,protection) {
  return slot-travel-protection
}

function readySets(s,line,incoming=false) {
  const id=line?.id||0,product=line?.product??s.product
  const count=slot=>{
    const bin=inputLoad(s,id,slot)
    return incoming?bin?.qty||0:readyQty(bin)
  }
  const carrying=incoming?(inputLoad(s,0,'blank')?.carrying||0)+(s.feeder.incoming||0):0
  const raw=line?count('blank'):s.feeder.qty+carrying
  const substitutes=rawSlots[product]
  const limits=partLists[product].filter(slot=>slot!==substitutes).map(count)
  return Math.min(raw+(substitutes?count(substitutes):0),...limits)
}

// Count complete sets already allocated to this drum, including the carts still travelling.
function releaseSchedule(s,line) {
  const owner=line||s,id=owner.drum
  const {capacity:c}=problemRates(s,line,mainCapacity(s))
  const rate=c[id]||0
  const protection=pacingDays[owner.reserveSize]||2
  const batch=id==='feed'?1:Math.max(1,outputPickup(s,line,'full').capacity)
  const preparation=id==='feed'?0:MONTH/(c.feed||MONTH)
  const travel=preparation+(id==='pack'||id==='lift'?batch*MONTH/(c.cart||MONTH):0)+(id==='lift'?MONTH/(c.pack||MONTH):0)
  const stock=id==='feed'?readySets(s,line,true):line?
    line.parts+(id==='cart'?0:line.packed+(line.transit||0)):upstreamWork(s,id)
  const ready=id==='feed'?readySets(s,line):
    id==='cart'?(line?line.parts:cartStock(s)):id==='pack'?(line?line.packed:s.waiting):s.atLift
  // A lid waiting for its base uses space but cannot be counted as a delivery.
  const incoming=id==='feed'?stock-ready:id==='cart'?0:id==='pack'?(line?line.transit||0:mainTransit(s)):s.toLift
  const room=line&&id==='cart'?6:line&&id==='feed'?cartStage(s).units+refillAt:bufferLimit(s,line?'line-'+line.id:id)
  const target=Math.min(room,Math.max(batch,Math.ceil(rate*protection/MONTH)))
  const committed=line?(line.qty||0)-lineRawNeed(line):
    Math.max(...activeStations(s).map(p=>p.made))
  const lot=line||s.job
  const started=lot?.started??0
  const origin=Math.max(started,owner.firstBeat||0)
  const offset=started<origin?owner.beatOffset||0:0
  const next=rate?origin+Math.max(0,committed-offset)*MONTH/rate:Infinity
  return {rate,ready,stock,incoming,travel,protection,next,due:plannedRelease(next,travel,protection),batch,target}
}

// At a join, back-schedule each feeder independently. A stocked input contributes
// no new journey. Local cutting yields several parts from the same raw sheet.
function branchSchedule(s,line,plan) {
  const product=line?.product??s.product,to=line?.id||0
  const drop=line?.points?.[0]||feederPoint(s)
  const slots=[...partLists[product]]
  if(needsBlank(s,product,to)) slots.unshift('blank')
  return slots.map(slot=>{
    const raw=slot==='blank',bin=inputLoad(s,to,slot)
    const stock=raw&&!line?s.feeder.qty:bin?.qty||0
    const trip=raw?(line?lineRefillTrip(s,line):mainRefill(s).days):
      cartStage(s).units*partTravel(s,product,drop,slot)
    const needed=Math.max(0,plan.target-stock)
    const yieldPerUnit=shopMaterials[slot]?.[1]||1
    return {slot,stock,needed,rawUnits:Math.ceil(needed/yieldPerUnit),trip,
      due:plannedRelease(plan.next,plan.travel+trip,plan.protection)}
  })
}

function releaseHeld(s,line) {
  const mode=releaseMode(s,line)
  if(mode==='push') return false
  // Include unmatched parts and work between serial stations. The matching
  // operation is always allowed to finish the set already in progress.
  const ready=line?line.parts:upstreamWork(s,'cart')
  if(mode==='half') return ready>Math.floor((line?6:bufferLimit(s,'cart'))/2)
  // A withdrawal opens exactly that many places in the initial transfer lot.
  if(mode==='pull') return ready>=expectedLoad(s,line)
  if(mode!=='rope') return false
  const owner=line||s
  if(!owner.drum) return line?ready+line.packed+(line.transit||0)>=lineReserve(s,line):false
  if(owner.drum==='feed') return false
  const plan=releaseSchedule(s,line)
  return plan.rate>0&&(plan.due>s.time||plan.stock>=plan.target+plan.batch)
}

// For input shelves wait for another unit only when it can be produced for this order.
// A paid remainder or a split between a shelf and a kit must still reach the machine.
function supplyPickup(s,line,slot,rule,available,need,stock) {
  const drum=(line||s).drum
  const plan=drum&&releaseMode(s,line)==='rope'&&releaseSchedule(s,line)
  const target=plan&&drum==='feed'?plan.target:Infinity
  const capacity=Math.max(0,Math.min(cartStage(s).units,Math.min(target,need)-stock))
  const growing=slot!=='blank'&&s.objects.some(o=>o.type===slot&&!o.stopped&&o.health>0&&o.operator!=null&&
    o.output<capacity&&partsTarget(s,slot)>available&&workCode(o.status)==='w')
  const cap=growing?capacity:Math.min(capacity,available)
  const branch=plan&&branchSchedule(s,line,plan).find(b=>b.slot===slot)
  const urgent=rule==='need'&&stock<=Math.ceil(branch?.trip??partTravel(s,line?.product??s.product,line?.points?.[0]||feederPoint(s),slot)*cartStage(s).units)+1
  const pickup=pickupPlan(rule,cap,available,capacity,urgent,1)
  if(branch&&plan.rate&&branch.due>s.time&&stock>0) pickup.take=0
  return pickup
}

function routePreview(s,line,slot,rule) {
  if(slot==='cart') return outputPickup(s,line,rule)
  if(!line&&slot==='blank'&&mainRefill(s).capacity===24) return warehouseBatch(s,rule)
  const id=line?.id||0
  const route=partDestinations(s,{roster:[],handlers:lineDrivers(s,id)}).find(r=>r.to===id&&r.types.includes(slot))
  const batch=route&&partBatch(s,route,slot,true)
  if(batch) return supplyPickup(s,line,slot,rule,batch.available,batch.need,batch.load.qty)
  return pickupPlan(rule,cartStage(s).units,0,0,false)
}

const authorityLabels={release:'Fertigung',loads:'Abholung',drum:'Taktgeber',buffer:'Schutzpuffer'}
function changeControl(s,line,field,value,manager=false) {
  const owner=line||s
  const previous={release:releaseMode(s,line),loads:owner.collection,drum:owner.drum,buffer:owner.reserveSize||'normal'}
  if(field==='release'&&Object.hasOwn(productionModes,value)) {
    if(value==='jit'&&(line||!hasTech(s,jitTech))) return
    // Older saves kept purchasing and release together. Preserve the purchasing choice.
    if(!line&&s.productionMode==='jit'&&useJit(s)) s.justInTime=true
    owner[line?'releaseMode':'productionMode']=value
    if(value==='rope') {
      owner.firstBeat=s.time
      if(!owner.drum) owner.drum=line?'cart':s.paceStation||'cart'
      if(!line) s.paceStation=owner.drum
    }
  } else if(field==='loads'&&Object.hasOwn(pickupRules,value)) owner.collection=value
  else if(field==='drum'&&stageKeys.includes(value)&&!(line&&value==='lift')) {
    owner.drum=value
    owner.firstBeat=s.time
    if(!line) s.paceStation=value
  } else if(field==='buffer'&&Object.hasOwn(pacingDays,value)) setProductionReserve(s,line,value)
  else return
  if(field==='drum'||field==='release'&&value==='rope') {
    owner.beatOffset=Math.max(0,line?(line.qty||0)-line.remaining:Math.min(...activeStations(s).map(p=>p.made))-cartStock(s))
  }
  if(!manager&&owner.authority) delete owner.authority[field]
  recordControl(s,line,field,previous[field],value,manager)
  return true
}

// Prefer eligible calls only. A shorter walk never preempts accepted work.
function compareVisit(rule,a,b) {
  const priority=rule==='near'?a.distance-b.distance:rule==='protect'?Number(b.threat)-Number(a.threat):0
  return priority||a.since-b.since||a.key.localeCompare(b.key)
}

function threatenedStep(s,line) {
  const map=mapOf(s),id=line?.id||0
  const stamp=problemSecond(s.time)
  const cache=map.controlEvidence??=new Map()
  if(cache.get(id)?.stamp!==stamp) {
    const stage=constraintStage(measuredLine(s,line))
    cache.set(id,{stage,stamp})
  }
  return cache.get(id).stage
}

function outputThreat(s,line) {
  const stage=threatenedStep(s,line)
  if(stage==='feed') return line?line.parts>=6:cartStock(s)>=bufferLimit(s,'cart')
  return stage==='pack'&&!(line?line.packed:s.waiting)||stage==='cart'
}

// Management sees the same constraint as the player. A mandate can authorize one field at a time.
function delegatedControl(s) {
  for(const line of [null,...s.lines]) {
    const owner=line||s,permission=owner.authority
    if(!permission||!(line?line.remaining:s.job)) continue

    // A release-only mandate follows the chosen drum without remeasuring the whole line.
    const stage=permission.drum||permission.loads||permission.buffer?threatenedStep(s,line):undefined
    const offer=(field,value,reason=stage)=>({action:'pace',field,value,line:line?.id||0,why:stages[reason].name,stage:reason})
    const valid=stageKeys.includes(stage)&&!(line&&stage==='lift')
    if(valid&&permission.drum&&owner.drum!==stage) return offer('drum',stage)
    if(permission.release&&owner.drum&&releaseMode(s,line)!=='rope') return offer('release','rope',owner.drum)
    if(!valid) continue
    if(permission.loads&&stage==='pack'&&owner.collection==='full') return offer('loads','need')
    if(permission.buffer&&releaseMode(s,line)==='rope'&&owner.drum===stage&&owner.reserveSize!=='large'&&
      stage==='pack'&&!(line?line.packed:s.waiting)) return offer('buffer','large')
  }
}

const changeOptions={release:productionModes,loads:pickupRules,drum:stages,buffer:pacingDays,floater:visitRules,route:pickupRules,jit:{on:true,off:true}}

// Keep the boundary of the last real decision. Both windows read the same half-day
// samples as the two analyses. Never compare a different product or a partial bucket.
function recordControl(s,line,field,from,to,manager) {
  if(from===to) return
  const owner=line||s,product=line?.product??s.product
  owner.controlChange={time:s.time,product,field,from,to,why:manager?.stage,index:manager?.index}
  if(line) resetThroughput(s,{lineId:line.id})
  else resetProductPace(s,product)
  delete s.nextPlan
  delete s.nextCheck
}

function controlComparison(s,line) {
  const change=(line||s).controlChange
  if(!change||change.product!==(line?.product??s.product)) return
  const prefix=meterLine({id:line?.id||0,product:change.product})
  const at=motionSeconds(change.time)
  const span=Math.max(0,Math.min(MONTH*secondsPerDay,problemSecond(s.time)-Math.ceil(at),Math.floor(at)))
  const read=start=>{
    const totals={}
    let waiting=0
    for(const {day,values} of s.lineMeters?.days||[]) {
      if(day<=start||day>start+span||!values.observed||!values[prefix+'ticks']) continue
      for(const [key,n] of Object.entries(values)) if(key.startsWith(prefix)) totals[key]=(totals[key]||0)+n
      if(Object.keys(values).some(key=>key.startsWith(prefix)&&key.endsWith(':empty')&&values[key])) waiting++
    }
    const count=totals[prefix+'ticks']||0
    const recorded=count&&totals[prefix+'table']===count
    return {days:count/secondsPerDay,packed:count?totals[prefix+'pack']||0:null,
      tableWait:recorded?(totals[prefix+'tableWait']||0)/secondsPerDay:null,
      tableWork:recorded?(totals[prefix+'tableWork']||0)/secondsPerDay:null,
      shipped:count?totals[prefix+'ship']||0:null,
      stock:count?(totals[prefix+'ready']||0)/count:null,wait:count?waiting/secondsPerDay:null,
      flow:flowAverage(totals,prefix+'total')?.time??null}
  }
  return {change,span:span/secondsPerDay,before:read(Math.floor(at)-span),after:read(Math.ceil(at))}
}

// A worker retains the winning call until its handoff. This is display evidence,
// never a claim on the stock or a second dispatch queue.
function recordVisit(s,w,rule,call) {
  if(!rule||!call?.key||!Number.isFinite(call.since)) return
  const visits=mapOf(s).controlVisits??=new Map()
  const previous=visits.get(w.serial)
  if(previous?.key===call.key&&previous.since===call.since) return
  visits.set(w.serial,{key:call.key,since:call.since,wait:s.time-call.since,distance:call.distance,threat:call.threat,rule})
}
