'use strict'

// Calendar buckets contain only observations. They never decide what to manufacture or ship.
// Count the same material once at each custody change, independently of order resets.
function meterLine(lot) {return (lot.line??lot.id??0)+':'+lot.product+':'}
function meterStation(o) {return !o?'legacy':o.assetId?'a'+o.assetId:'b'+o.fixture}
const meterWindow=90*secondsPerDay
function meterDay(s,day=Math.ceil(motionSeconds(s.time)-1e-8)) {
  const h=s.lineMeters??={days:[],lots:{}}
  let row=h.days.at(-1)
  if(row?.day!==day) {
    while(h.days.length&&h.days[0].day<=day-meterWindow-1) h.days.shift()
    if(row&&row.day>day) {
      const earlier=h.days.at(-2)
      if(earlier?.day===day) return earlier.values
      row={day,values:{}}
      h.days.splice(-1,0,row)
    } else {
      row={day,values:{}}
      h.days.push(row)
    }
    for(const id of Object.keys(h.lots)) if(![s.job,s.runout,...s.lines,...s.freight||[]].some(o=>o?.lotId==id)) delete h.lots[id]
  }
  return row.values
}

function countMeter(s,key,n=1) {
  if(!(n>0)) return
  const values=meterDay(s)
  values[key]=(values[key]||0)+n
}

// An in-flight unit belongs to the lot even across runout, partial loads and the side freight queue.
// Index from the actual batch counts so importing a halfway complete lot cannot invent earlier times.
function meterLot(s,lot) {
  if(!lot?.lotId) return
  const h=s.lineMeters??={days:[],lots:{}}
  return h.lots[lot.lotId]??={next:{},units:{}}
}

// Track journeys and individual strokes across a pause without adding fields to machines or loads.
function meterBegin(s,key,dt=0) {
  if(!key) return
  const h=s.lineMeters??={days:[],lots:{}}
  const starts=h.starts??={}
  starts[key]??=Math.max(0,s.time-dt)
}

function meterEnd(s,key,n=1) {
  const starts=s.lineMeters?.starts
  if(starts?.[key]==null) return
  countMeter(s,key+':seen',n)
  countMeter(s,key+':days',(s.time-starts[key])*n)
  delete starts[key]
}

function startUnit(s,lot,index,dt) {
  const h=meterLot(s,lot)
  if(!h) return
  const unit=h.units[index]??={start:Math.max(0,s.time-dt),work:0,ride:0}
  unit.work+=dt
}

// Keep one timestamp per in-flight item. A shared table or a second driver may serve the same
// queue. The buffers do not identify individual pieces, so match their handovers in FIFO order.
function passUnits(s,lot,gate,n,offset=0) {
  if(!lot||!n) return
  const key=meterLine(lot)
  countMeter(s,key+gate,n)
  const h=meterLot(s,lot)
  if(!h) return
  const first=h.next[gate]??offset
  h.next[gate]=first+n
  for(let i=first;i<first+n;i++) {
    const unit=h.units[i]
    if(!unit) continue
    const before={cart:'pickup',pack:'cart',hand:'collect',lift:'fork',ship:'lift'}[gate]
    if(before&&unit[before]!=null) {
      const dt=s.time-unit[before]
      countMeter(s,key+gate+':days',dt)
      countMeter(s,key+gate+':seen')
      if(gate==='cart'||gate==='hand'||gate==='lift') unit.ride+=dt
    }
    unit[gate]=s.time
    if(gate==='ship'||gate==='store') {
      const time=s.time-unit.start
      countMeter(s,key+'elapsed',time)
      countMeter(s,key+'finished')
      countMeter(s,key+'working',Math.min(unit.work,Math.max(0,time-unit.ride)))
      countMeter(s,key+'moving',unit.ride)
      delete h.units[i]
    }
  }
}

function finishStroke(s,lot,machine,index) {
  const key=meterLine(lot)+meterStation(machine)
  countMeter(s,key)
  const unit=meterLot(s,lot)?.units[index]
  if(unit) {
    const start=machine===s.presses[0]?unit.first:machine===s.presses[1]?unit.second:unit.start
    if(start==null) return
    countMeter(s,key+':seen')
    countMeter(s,key+':days',s.time-start)
  }
}

function meterPress(s,p,first,dt) {
  const lot=s.job,index=p.made
  const serial=!!p.operation

  // Parallel die strokes overlap. Charge the wall time of their union, not the sum.
  const h=meterLot(s,lot)
  if(!h) return
  if(first||!serial) {
    if(h.units[index]?.last!==s.time) startUnit(s,lot,index,dt)
  } else if(h.units[index]) {
    const unit=h.units[index]
    if(unit.last!==s.time) unit.work+=dt
  }

  // The lot clock spans both halves. Each individual press starts with its own first stroke.
  const unit=h.units[index]
  if(unit) {
    unit[first?'first':'second']??=Math.max(0,s.time-dt)
    unit.last=s.time
  }
}

function meterPacking(s,lot,table,dt) {
  const h=meterLot(s,lot)
  if(!h) return
  const i=h.next.pack??(table?lot.qty-lot.remaining:loadedMain(s)+s.packed+s.lift.load)
  const unit=h.units[i]
  if(unit) unit.work+=dt
}

// The two original benches contribute to one stroke. Allocate its single output in proportion
// to the actual contributions; a relief bench can contribute without inventing a second box.
function packedAtTables(s,lot) {
  const tables=mainTables(s).concat(s.objects.filter(reliefTable))
  const weights=tables.map(o=>packingContribution(s,true,false,o))
  const sum=weights.reduce((a,b)=>a+b,0)
  if(sum) tables.forEach((o,i)=>countMeter(s,meterLine(lot)+meterStation(o),weights[i]/sum))
}

function inputMeterKey(s,to,slot) {
  if(!to) return '0:'+s.product+':in:'+slot
  const consumer=to>0?s.lines.find(l=>l.id===to):s.objects.find(o=>-cell(o.x,o.y)===to)
  if(consumer) return (to>0?meterLine(consumer):meterStation(consumer)+':')+'in:'+slot
}

function meterInput(s,to,slot,qty) {
  if(!qty) return
  const key=inputMeterKey(s,to,slot)
  if(!key) return
  meterEnd(s,key,qty)
  countMeter(s,key,qty)
  if(slot!=='blank') return
  const product=to<0?shopMaterials[s.objects.find(o=>-cell(o.x,o.y)===to).type][0]:
    to?s.lines.find(l=>l.id===to).product:s.product
  countMeter(s,'raw:'+product+':issued',qty)
}

// Record a wait at the consuming port. A machine waiting on a different input, a release
// hold or the last completed piece of a lot is not evidence against this supplier.
function meterWait(s,key,status,add,product,to) {
  if(status==='Ausgabe voll'||status==='Fach voll') return add(key+':out',1)
  if(status==='Wartung') return add(key+':service',1)
  if(status==='Defekt'||status==='Wartung nötig') return add(key+':broken',1)
  if(status==='Personal fehlt'||status==='Wartet auf Personal') return add(key+':staff',1)
  if(workCode(status)!=='s'&&status!=='Wartet auf Lieferung'&&status!=='Material einlagern') return
  add(key+':empty',1)
  if(product==null) return
  const need=partLists[product].find(type=>{
    const load=inputLoad(s,to,type)
    if(load) return !readyQty(load)
    if(freeKits(s,componentFor(product,type))||freeParts(s,type)) return true
    return !substitutesRaw(product,type)&&(!s.network.buyParts||!suppliedParts(s,type))
  })
  const raw=to?readyQty(inputLoad(s,to,'blank')):s.feeder.qty
  if(need&&(!to||raw||!needsBlank(s,product,to))) add(key+':empty:'+need,1)
  else if(!raw&&needsBlank(s,product,to)) add(key+':empty:blank',1)
}

// Inventory is sampled on the existing half-day floor clock. Store sums and coverage rather
// than a second series of whole snapshots, and include days with no order or no operator.
function sampleLineMeters(s,now) {
  if(!now) return
  const values=meterDay(s,now)
  if(values.observed) return
  readLineStock(s,values)
}

function readLineStock(s,values) {
  function add(key,n) {if(n>0) values[key]=(values[key]||0)+n}
  const materials=new Set([s.product])
  function asset(o,n,busy) {
    const key=meterStation(o)
    add(key+':ticks',1)
    add(key+':stock',n)
    if(busy) add(key+':busy',1)
  }
  function line(l) {
    const id=l?.id||0,product=l?.product??s.product,k=id+':'+product+':'
    materials.add(product)
    add(k+'ticks',1)
    if(l?.remaining&&!s.incident&&!s.strike) {
      const o=lineMachine(s,id)
      if(o&&(l.state!=='Ausgabe voll'||l.parts>=6)) meterWait(s,k+meterStation(o),l.state,add,product,id)
    }
    for(const slot of partLists[product]) {
      const b=inputLoad(s,id,slot)
      add(k+'slot:'+slot,readyQty(b))
      add(k+'moving:'+slot,b?.carrying)
    }
    add(k+'rawMove',l?inputLoad(s,id,'blank')?.carrying:0)
    add(k+'raw',l?readyQty(inputLoad(s,id,'blank')):s.feeder?.qty)
    const owner=l||dispatchLot(s)
    const down=owner?meterLine(owner):k
    if(down!==k) add(down+'ticks',1)
    add(down+'ready',l?l.packed:s.waiting)
    add(down+'ride',l?l.transit:mainTransit(s))
    if(l) {
      add(k+'out',l.parts)
      add(k+'boxes',sideDispatchLots(s).filter(o=>(o.line??o.id)===id&&o.product===product)
        .reduce((n,o)=>n+sideTableStock(s,o),0))
    } else {
      for(const [i,p] of activeStations(s).entries()) {
        const machine=s.finishRun?activeFinisher(s):p
        if(machine?.removed) continue
        const key=k+meterStation(machine)
        if(!s.finishRun||i) add(key+':stock',p.buffer)
        if(s.job&&!s.incident&&!s.strike&&p.made<s.job.qty&&(!s.finishRun||!i))
          meterWait(s,key,p.state,add,i&&p.operation?null:product,0)
      }
      add(down+'boxes',s.packed-s.atLift-s.toLift)
      add(down+'stand',s.atLift)
    }
  }
  line()
  for(const l of s.lines) line(l)
  for(const o of s.objects) {
    if(departments[o.type]) {
      asset(o,o.output,o.status==='Läuft')
      meterWait(s,meterStation(o),o.status,add)
      const type=departments[o.type][5]||'blank'
      const load=inputLoad(s,-cell(o.x,o.y),type)
      add(meterStation(o)+':raw',readyQty(load)+Number(!!o.cuts))
      add(meterStation(o)+':ride',load?.carrying)
      if(shopMaterials[o.type]) materials.add(shopMaterials[o.type][0])
    }
  }
  for(const [type,n] of Object.entries(s.network.supplied||{})) add('buy:'+type,n)
  for(const [id,n] of Object.entries(s.components||{})) if(n) add('kit:'+id,freeKits(s,+id))
  for(const id of materials) {
    const k='raw:'+id+':'
    add(k+'ticks',1)
    add(k+'stock',freeStock(s,0,id))
    if(s.receipt?.product===id) add(k+'ramp',s.receipt.qty)
  }
  const side=dispatchPalletLot(s)
  if(side&&s.sideDispatch.stage==='carry') add(meterLine(side)+'carry',s.sideDispatch.n)
  if(s.toLift&&dispatchLot(s)) add(meterLine(dispatchLot(s))+'carry',s.toLift)
  if(side&&sidePalletAtStand(s)) add(meterLine(side)+'stand',sidePalletAtStand(s))
  if(loadingUnits(s)&&liftCargoLot(s)) add(meterLine(liftCargoLot(s))+'forks',loadingUnits(s))
  for(const {lot,now} of loadingList(s).rows) add(meterLine(lot)+'loaded',now)
  const lot=dispatchLot(s)
  if(lot&&!boxedGoods(lot)) add(meterLine(lot)+'loaded',loadedMain(s))
  for(const o of s.freight||[]) if(o.hauled===undefined) add(meterLine(o)+'loaded',o.qty)
  add('observed',1)
  if(s.lift.progress) add('liftBusy',1)
  if(!shippingTruckReturned(s)) add('truckBusy',1)
  if(s.toLift||s.sideDispatch?.stage==='carry') add('handBusy',1)
}

function meterTotals(s,days) {
  const totals={}

  // Only fully observed half-days enter either side of the ratio.
  const now=problemSecond(s.time)
  for(const row of s.lineMeters?.days||[]) if(row.day>now-days*secondsPerDay&&row.day<=now&&row.values.observed)
    for(const [k,n] of Object.entries(row.values)) totals[k]=(totals[k]||0)+n
  return totals
}

function restoreLineMeters(s) {
  const h=s.lineMeters
  if(h===undefined) return
  const map=(v,max,test)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<=max&&
    Object.entries(v).every(([k,n])=>/^[\w:-]{1,80}$/.test(k)&&test(n,k))
  const amount=n=>Number.isFinite(n)&&n>=0&&n<=1e9
  const validLot=(lot,id)=>/^\d+$/.test(id)&&map(lot?.next,12,n=>Number.isSafeInteger(n)&&amount(n))&&
    map(lot.units,10000,(unit,i)=>/^\d+$/.test(i)&&map(unit,20,(t,k)=>amount(t)&&(k==='work'||t<=s.time+1e-6))&&
      amount(unit.start)&&amount(unit.work)&&amount(unit.ride))
  if(!Array.isArray(h?.days)||h.days.length>meterWindow+1||!h.days.every((r,i)=>Number.isSafeInteger(r?.day)&&r.day>=0&&
    r.day<=problemSecond(s.time)+1&&(!i||r.day>h.days[i-1].day)&&map(r.values,30000,amount))||!map(h.lots,1000,validLot)||
    h.starts!==undefined&&!map(h.starts,4000,t=>amount(t)&&t<=s.time)) {
    delete s.lineMeters
    return
  }

  // A reload between samples must not count the last half-day again as foreground work.
  const now=problemSecond(s.time)
  if(h.scenes!==undefined&&!validFloorScenes(h.scenes,now,now)) delete h.scenes
  if(h.days.some(r=>r.day===now&&r.values.observed)) problemSamples.set(s,now)
}

// Use the same inventory reader for the live detail and the half-day average.
function lineDiagram(s,line,days) {
  const values=meterTotals(s,days),now={}
  readLineStock(s,now)
  const id=line?.id||0,p=line?.product??s.product,k=id+':'+p+':'
  const ticks=values[k+'ticks']||0
  const recipe=productionRecipe(p),rows=[],nodes=[]
  const meter=(key,n=ticks)=>n?(values[key]||0)/n:undefined
  const rate=(key,n)=>meter(key,n)*MONTH*secondsPerDay
  const inventory=(key,max,n=ticks)=>({key,max,mean:meter(key,n),now:now[key]||0})
  const stage=(name,source,key,capacity,stock,options={})=>{
    const from=[...new Set(source.flat())]
    const node={name,from,key,capacity,stock,output:rate(key,options.ticks),time:meter(key+':days',values[key+':seen']||0),
      at:nodes.length,...options}
    const observed=options.ticks??ticks
    const ratio=kind=>meter(key+':'+kind,observed)||0
    node.wait={empty:ratio('empty'),out:ratio('out'),service:ratio('service'),broken:ratio('broken'),staff:ratio('staff')}
    node.starved=from.filter(parent=>parent.slot&&ratio('empty:'+parent.slot))
    nodes.push(node)
    return node
  }
  const row=list=>{if(list.length) rows.push(list);return list}
  const global=values.observed||0
  const shared=busy=>({busy:meter(busy,global),shared:true})
  const raw=new Map(),parts=new Map(),sources=[],supply=[],inputs=[]
  function material(product) {
    if(raw.has(product)) return raw.get(product)
    const prefix='raw:'+product+':',ticks=values[prefix+'ticks']||0
    const action='supplyFor:'+product
    const trip=materialPickupDays(s,product)
    const stock=stage(products[product].material,[],prefix+'issued',trip?MONTH*(product===s.product?24:cartCapacity)/trip:null,inventory(prefix+'stock',storage(s).capacity,ticks),
      {ticks,shared:true,icon:'stock:'+product,focus:'stock:'+product,action,material:product})
    raw.set(product,stock)
    return stock
  }

  // Follow installed chains from the consuming end. A common upstream shop can serve two inputs.
  function source(type) {
    if(parts.has(type)) return parts.get(type)
    const input=departments[type][5]
    const machines=s.objects.filter(o=>o.type===type)
    const parents=machines.length?(input?source(input):[material(shopMaterials[type][0])]):[]
    const group=machines.map((o,i)=>{
      const w=workerBySerial(s,o.operator)
      const key=meterStation(o),count=values[key+':ticks']||0
      const name=departments[type][0]
      const node=stage(name,parents,key,w?MONTH*departmentRate(s,o,w):0,inventory(key+':stock',partsTarget(s,type),count),
        {machine:o,focus:'part:'+type,number:machines.length>1?i+1:null,shared:true,ticks:count,busy:meter(key+':busy',count),
          transit:inventory(key+':ride',cartCapacity,count),input:inventory(key+':raw',cartCapacity+refillAt,count),outputName:departments[type][3],inputName:input?departments[input][3]:parents[0].name,
          cuts:shopMaterials[type]?.[1],assigned:partLists[p].includes(type)?rate(k+'from:'+o.assetId):undefined})
      const depth=recipe.workshop.stages.find(r=>r.type===type).depth
      sources[depth]??=[]
      sources[depth].push(node)
      return node
    })
    parts.set(type,group)
    return group
  }

  // Raw alternatives and purchased components join at the consuming station, not at every upstream branch.
  const worker=employee(s,5)
  const trip=line?lineRefillTrip(s,line):worker?stockPickupDays(s,feederPoint(s),walkingPace(worker)):Infinity
  const refill=line?cartCapacity:24
  const feed=stage('Nachschub',[material(p)],k+'in:blank',trip?MONTH*refill/trip:null,
    inventory(k+'raw',line?cartCapacity+refillAt:feederTarget(s)),{transit:inventory(k+'rawMove',refill),machine:s.cart,slot:'blank',focus:'warehouse',action:'supplyFor:'+p,outputName:products[p].material})
  inputs.push(feed)
  for(const type of partLists[p]) {
    const kit=componentFor(p,type),slot=k+'slot:'+type,load=inputLoad(s,id,type)
    const shops=source(type)
    const purchased=s.network.supplied?.[type]||pendingPart(s,type)||unloadingPart(s,type)||values[k+'buy:'+type]
    const alt=kit!=null&&(freeKits(s,kit)||load?.type===null||values[k+'kit:'+type])
    if(alt) supply.push(stage(products[kit].name,[],k+'kit:'+type,null,inventory('kit:'+kit,partCapacity,global),
      {shared:true,focus:'part:'+type,action:'panel:parts',part:type}))
    if(!substitutesRaw(p,type)&&(purchased||!shops.length&&!alt)) {
      supply.push(stage(recipeInputName(p,type),[],k+'buy:'+type,null,inventory('buy:'+type,partCapacity,global),
        {shared:true,focus:'part:'+type,action:'panel:parts',purchased:true,part:type,slot:type}))
    }
    if(shops.length||alt) {
      const dest=line?.points?.[0]||feederPoint(s)
      const route=partTravel(s,p,dest,type)
      const deliveries=stage(recipeInputName(p,type),[...shops,...supply.filter(n=>n.part===type&&!n.purchased)],k+'in:'+type,route?MONTH/route:null,
        inventory(slot,cartCapacity+refillAt),{machine:s.cart,slot:type,focus:'part:'+type,action:'panel:parts',transit:inventory(k+'moving:'+type,cartCapacity)})
      inputs.push(deliveries)
    }
  }
  for(const [product,stock] of raw) {
    const prefix='raw:'+product+':'
    const key=prefix+'dock'
    const turns=values[key+':loads'],road=values[key+':road']||0,rail=values[key+':rail']||0
    const daily=turns?road/turns/deliveryDays(s.vendor,activeDock(s,'Eingang')):0
    const train=rail&&s.rail?railLoad*s.rail.cars*secondsPerDay/railDuration(s.rail):0

    // A site truck has no guaranteed cadence. Never assign it an outside vendor's capacity.
    const capacity=road+rail===values[key]&&(daily+train)*MONTH||null
    const dock=stage('Anlieferung',[],key,capacity,inventory(prefix+'ramp',storage(s).capacity,stock.ticks),
      {shared:true,ticks:stock.ticks,outputName:stock.name,action:stock.action})
    stock.from.push(dock)
    stock.dock=dock
    row([dock,stock])
  }

  // Put a direct feed beside its parallel preparation chain. Keep the two ports separate
  // until they reach the machine and retain each real handoff and every purchased alternative.
  const split=sources.length&&sources.every(group=>group.length===1)&&inputs.length===2&&!supply.length&&raw.size===1
  if(split) {
    row([sources[0][0],feed])
    for(const group of sources.slice(1)) row(group)
    inputs[1].link=true
    row([inputs[1]])
    for(const group of rows.slice(2)) group[0].branch=true
  } else {
    for(const group of sources) if(group) row(group)
    row(supply)
    row(inputs)
  }

  // A serial tool cell has one physical output. A pair of presses supply two matching halves.
  const capacity=problemRates(s,line,mainCapacity(s)).capacity
  const assembly=[...(split?[inputs[1],feed]:inputs),...supply.filter(n=>n.purchased)]
  const machine=line?lineMachine(s,id):activeFinisher(s)
  let made=[]
  if(machine) {
    const key=k+meterStation(machine)
    made=row([stage(lineToolName(machine.type,p),assembly,key,capacity.feed,
      inventory(line?k+'out':key+':stock',line?6:bufferLimit(s,'cart')),{machine,focus:floorKey(s,machine)})])
  } else if(!line&&s.finishRun) {
    made=row([stage(finishFamilies[recipe.family].name,assembly,k+'legacy',s.finishRun.legacy?capacity.feed:0,
      inventory(k+'legacy:stock',bufferLimit(s,'cart')),{focus:'feed',action:'panel:parts'})])
  } else if(!line) {
    for(const [i,o] of s.presses.entries()) {
      const key=k+meterStation(o)
      const n=stage(o.name,i&&!recipe.paired?made:assembly,key,o.removed?0:feedCapacity(s,p,o,i),
        inventory(key+':stock',bufferLimit(s,'cart')),{machine:o,focus:floorKey(s,o)})
      if(recipe.paired) made.push(n)
      else made=row([n])
    }
    if(recipe.paired) row(made)
  }
  const cart=stage('Teilewagen',made,k+'cart',capacity.cart,inventory(k+'ready',bufferLimit(s,line?'line-'+id:'pack')),
    {machine:s.cart,focus:'cart',action:line?'focusLine:'+id+'/cart':'panel:cart',transit:inventory(k+'ride',6*lineDrivers(s,id).length)})
  row([cart])
  const benches=line?[lineBench(s,id)].filter(Boolean):mainTables(s).concat(s.objects.filter(reliefTable))
  const tables=row(benches.map((o,i)=>stage('Packtisch',[cart],k+meterStation(o),line?capacity.pack:tableCapacity(s,o),
    benches.length===1?inventory(k+'boxes',line?undefined:18):null,{machine:o,number:benches.length>1?i+1:null,
      focus:floorKey(s,o),approx:!line,time:meter(k+'pack:days',values[k+'pack:seen']||0)})))
  let last=tables
  if(benches.length>1) last=row([stage('Verpackt',tables,k+'pack',capacity.pack,inventory(k+'boxes',line?undefined:18),{focus:'pack',icon:'order',action:'panel:table0'})])
  const lot=line||(dispatchLot(s)?.product===p?dispatchLot(s):s.job)||{product:p}
  const truck=boxedGoods(lot),shipping='panel:shipping'
  if(!line||truck) {
    const carrier=employee(s,6),m=mapOf(s),point=line?sideDispatchPoint(s,line):nearGoal(m,s.fittings[2].drop||[9,6])
    const walk=carrier&&point?coverWalk(m,nearGoal(m,dispatchStand),point,walkingPace(carrier)):Infinity
    const batch=loadingLimit(s,liftModel(s),lot)
    const hand=stage('Versand',last,k+'hand',walk?MONTH*(line?batch:2*palletUnits)/(2*walk):null,
      inventory(k+'stand',bufferLimit(s,'lift')),{...shared('handBusy'),icon:'order',action:shipping,transit:inventory(k+'carry',2*palletUnits)})
    row([hand])
    const mode=loadingMode(s,lot)
    const lift=stage(mode==='direct'?'Portalkran':'Stapler',[hand],k+'lift',batch*MONTH/liftTravelDays(s),
      inventory(k+'forks',batch),{...shared('liftBusy'),focus:'lift',icon:'lift',action:shipping,relay:mode==='relay'})
    last=[lift]
  }
  const end=lot.internal?'Eigenbedarf':truck?'Versand-Lkw':'Abholung'
  const ship=stage(end,last,k+(lot.internal?'store':'ship'),truck?truckLimit(s)*MONTH*secondsPerDay/truckPeriod(s):null,
    inventory(k+'loaded',truck?truckLimit(s):undefined),{...shared('truckBusy'),action:shipping,delivery:recipe.delivery})
  row(last[0]?.focus==='lift'?[...last,ship]:[ship])
  const finished=values[k+'finished']||0
  return {nodes,rows,product:p,split,days:ticks/secondsPerDay,ship,finished,elapsed:meter(k+'elapsed',finished),
    work:meter(k+'working',finished),ride:meter(k+'moving',finished)}
}
