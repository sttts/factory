'use strict'

// Calendar buckets contain only observations. They never decide what to manufacture or ship.
// Count the same material once at each custody change, independently of order resets.
function meterLine(lot) {return (lot.line??lot.id??0)+':'+lot.product+':'}
function meterStation(o) {return !o?'legacy':o.assetId?'a'+o.assetId:'b'+o.fixture}
const meterYear=12*MONTH
const meterWindow=meterYear*secondsPerDay
function meterDay(s,day=Math.ceil(motionSeconds(s.time)-1e-8)) {
  const h=s.lineMeters??={days:[],lots:{}}
  let row=h.days.at(-1)
  if(row?.day!==day) {
    // Keep the last full day's window even while writes arrive for the unfinished day.
    while(h.days.length&&h.days[0].day<=day-meterWindow-secondsPerDay) h.days.shift()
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
    flowGate(s,lot,unit,gate,key)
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
    flowStroke(s,lot,machine,unit)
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
    const t=unit.flow??={},key=first?'firstWork':'secondWork'
    t[key]=(t[key]||0)+dt
    unit.last=s.time
  }
}

function meterPacking(s,lot,table,dt) {
  const h=meterLot(s,lot)
  if(!h) return
  const i=h.next.pack??(table?lot.qty-lot.remaining:loadedMain(s)+s.packed+s.lift.load)
  const unit=h.units[i]
  if(unit) {
    unit.work+=dt
    const t=unit.flow??={}
    t.packWork=(t.packWork||0)+dt
  }
}

// The two original benches contribute to one stroke. Allocate its single output in proportion
// to the actual contributions; a relief bench can contribute without inventing a second box.
function packedAtTables(s,lot) {
  const tables=mainTables(s).concat(s.objects.filter(reliefTable))
  const weights=tables.map(o=>packingContribution(s,true,false,o))
  const sum=weights.reduce((a,b)=>a+b,0)
  const h=meterLot(s,lot),unit=h?.units[h.next.pack-1]
  if(sum) tables.forEach((o,i)=>{
    const share=weights[i]/sum
    const key=meterLine(lot)+meterStation(o)
    countMeter(s,key,share)
    if(unit?.cart!=null&&share) flowSample(s,key,share,s.time-unit.cart,unit.flow.packWork)
  })
}

function inputMeterKey(s,to,slot) {
  if(!to) return '0:'+s.product+':in:'+slot
  const consumer=to>0?s.lines.find(l=>l.id===to):s.objects.find(o=>-cell(o.x,o.y)===to)
  if(consumer) return (to>0?meterLine(consumer):meterStation(consumer)+':')+'in:'+slot
}

function meterInput(s,to,slot,qty,direct) {
  if(!qty) return
  const key=inputMeterKey(s,to,slot)
  if(!key) return
  flowDrop(s,to,slot,qty,direct)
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
  if(product==null) return add(key+':empty',1)

  // A replenishment trip with stock left in the bin costs no input wait.
  const block=processBlock(s,{},true,product,to)
  const raw=to?readyQty(inputLoad(s,to,'blank')):s.feeder.qty
  const slot=block?.status===status&&block.type||!raw&&needsBlank(s,product,to)&&'blank'
  if(!slot) return
  add(key+':empty',1)
  add(key+':empty:'+slot,1)
}

// Inventory is sampled on the existing half-day floor clock. Store sums and coverage rather
// than a second series of whole snapshots, and include days with no order or no operator.
function sampleLineMeters(s,now) {
  if(!now) return
  const values=meterDay(s,now)
  if(values.observed) return
  readLineStock(s,values)
}

// Ask when a smaller legal pickup could actually have reached the table.
// Only consecutive observations on this line count, including across reload.
function pickupJourney(s,l) {
  const m=mapOf(s),drivers=lineHaulers(s,l?.id||0)
  for(const r of s.cart.robots||[]) if(coversTransport(s,r,l?.id||0,l?.product??s.product,'after')) drivers.push(r)
  const free=drivers.filter(w=>!(w.breakEnd>s.time||w.entryAt>s.time||w.agent?.activity==='smoke'||
    w.lineId&&w.lineId!==l?.id||driverLoad(s,w)||partTrip(s,w)))
  if(!free.length) return drivers.length?'occupied':'absent'
  const stops=l?[l.points[2],l.points[3]]:[...cartStops(s),deliveryPoint(s)]
  const journey=w=>{
    const a=w.agent||s.cart
    let at=[Math.round(a.x),Math.round(a.y)],days=0
    for(const to of stops) {
      days+=coverWalk(m,at,to,w.agent?cartWalkingPace(s,w):1.94*(s.travel||1))
      at=to
    }
    return days+(l?0:cartUnloadDays(s))
  }
  const trip=Math.min(...free.map(journey))
  if(!Number.isFinite(trip)||!l&&s.cart.stopped) return 'road'
  return trip
}

function missedPickup(s,l,key,values) {
  const trip=pickupJourney(s,l)
  if(typeof trip==='string') return trip
  const now=problemSecond(s.time)
  const prior=s.lineMeters?.days.slice(-3).find(r=>r.day===now-1)?.values[key+':arrival']
  const arrival=values[key+':arrival']=Math.min(prior??Infinity,now+Math.ceil(trip*secondsPerDay))
  return now>=arrival?'rule':'forming'
}

function blankPickupKey(product,to) {
  return 'raw:'+product+':'+(to<0?'shop':to?'line':'stock')
}

function readLineStock(s,values) {
  // A zero is an observed empty pickup. Missing readings predate the reservation breakdown.
  function pickup(product,to) {
    const key=blankPickupKey(product,to)
    values[key]??=pickupBlanks(s,product,to)
  }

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
      const unfinished=lineRawNeed(l)>0||l.formed
      if(o&&unfinished&&!l.service&&!(l.buildUntil>s.time)) {
        if(l.state!=='Ausgabe voll'||l.parts>=6) meterWait(s,k+meterStation(o),l.state,add,product,id)
      }
    }
    for(const slot of partLists[product]) {
      const b=inputLoad(s,id,slot)
      add(k+'slot:'+slot,readyQty(b))
      add(k+'moving:'+slot,b?.carrying)
    }

    // The pair of presses shares one pickup buffer. Only complete pairs are ready.
    if(!l) values[k+'out']=cartStock(s)
    else pickup(product,id)
    add(k+'rawMove',l?inputLoad(s,id,'blank')?.carrying:0)
    add(k+'raw',l?readyQty(inputLoad(s,id,'blank')):s.feeder?.qty)
    const owner=l||dispatchLot(s)
    const down=owner?meterLine(owner):k
    if(down!==k) add(down+'ticks',1)
    add(down+'ready',l?l.packed:s.waiting)
    add(down+'ride',l?l.transit:mainTransit(s))

    // One observation per shared rack, even when two staffed tables wait together.
    values[down+'table']=1

    // Sample both ends of a trip together. A table needs an operator, a live order and room
    // to pack. Include starvation before pickup, but only blame a cart with work to do.
    const active=owner&&!s.incident&&!s.strike&&!evacuation(s)&&
      (l||s.waiting||mainTransit(s)||cartStock(s)||!s.runout&&activeStations(s).some(p=>p.made<s.job.qty))
    if(active&&(!l||!l.setup&&l.remaining&&sideStationsReady(s,l)&&!lineWorkIssue(s,l,lineMachine(s,id))&&!l.service)) {
      const ready=l?l.packed:s.waiting
      const moving=l?l.transit:mainTransit(s)
      const pickup=l?sideDemand(s,l,2):s.cart.parked?.length||s.job&&cartBatch(s)
      const full=l?l.parts>=6&&l.state==='Ausgabe voll'&&(lineRawNeed(l)>0||l.formed):
        !s.runout&&activeStations(s).some((o,i)=>(i||!o.operation)&&o.made<s.job.qty&&o.state==='Ausgabe voll'&&o.buffer>=bufferLimit(s,'cart'))
      const room=ready<bufferLimit(s,l?'line-'+id:'pack')
      let starved=false
      function table(o) {
        const key=down+meterStation(o)
        if(!l&&!canPack(s)) {
          if(ready) add(key+':out',1)
        } else if(!ready) {
          add(key+':empty',1)
          starved=true
          values[down+'tableWait']=1
        } else values[down+'tableWork']=1
      }
      if(l) {
        const w=linePost(s,l,staffIndex(s).bySerial,1),bench=lineBench(s,id)
        if(bench&&!bench.fitting&&atStation(w?.agent)&&w.agent.activity!=='smoke') table(bench)
      } else {
        for(const o of mainTables(s)) if(atWork(employee(s,o.fixture+2),'pack')&&!(o.buildUntil>s.time)) table(o)
        for(const o of s.objects) if(reliefTable(o)&&packingContribution(s,true,false,o)) table(o)
      }
      if(moving&&!room) add(down+'cart:blocked',1)
      // An explicit zero distinguishes a batch still forming from older saves without this observation.
      values[down+'cart:pickup']=Number(!!(room&&pickup))
      if(!pickup&&!moving&&room&&(l?l.parts:!s.runout&&cartStock(s))) {
        const cause=missedPickup(s,l,down+'cart',values)
        if(starved) add(down+'cart:'+cause,1)
      }
      if(!l&&!s.runout&&s.job&&s.productionMode==='rope'&&s.drum) observePackingSlot(s,down,values,starved,pickup)
      if(full&&starved&&pickup) add(down+'cart:both',1)
      if(!l&&s.cart.stopped&&(moving||pickup)) add(down+'cart:road',1)
    }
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
        if(s.job&&!s.incident&&!s.strike&&p.made<s.job.qty&&(!s.finishRun||!i)) {
          const output=s.finishRun?activeStations(s)[1]:p
          const status=s.finishRun&&output.state==='Ausgabe voll'?'Ausgabe voll':p.state
          if(status!=='Ausgabe voll'||output.buffer>=bufferLimit(s,'cart'))
            meterWait(s,key,status,add,i&&p.operation?null:product,0)
        }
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
      const type=departments[o.type][5]||'blank'
      const load=inputLoad(s,-cell(o.x,o.y),type)
      const stock=readyQty(load)+Number(!!o.cuts)
      if(!stock||workCode(o.status)!=='s') meterWait(s,meterStation(o),o.status,add)
      add(meterStation(o)+':raw',stock)
      add(meterStation(o)+':ride',load?.carrying)
      if(shopMaterials[o.type]) {
        const product=shopMaterials[o.type][0]
        materials.add(product)
        pickup(product,-cell(o.x,o.y))
      }
    }
  }
  for(const [type,n] of Object.entries(s.network.supplied||{})) add('buy:'+type,n)
  for(const type of Object.keys(s.network.parts||{})) add('shelf:'+type,freeParts(s,type))
  values.shelves=1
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
  const block=dispatchBlock(s)
  if(block) add('dispatch:'+block,1)
  if(s.incident||s.strike) add('dispatch:closed',1)
  for(const order of [lot,...s.freight||[]]) if(awaitingDispatch(s,order)) add(meterLine(order)+'release',1)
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

// Packing closes on whole days. A completed journey belongs to its observed half-day.
function analysisHistory(s,line,flow) {
  const key=meterLine(line||{id:0,product:s.product})
  const now=problemSecond(s.time),end=flow?now:now-now%secondsPerDay
  const bins=Array.from({length:12},()=>({days:0,units:0,time:0}))
  for(const {day,values:v} of s.lineMeters?.days||[]) {
    if(!v.observed||day>end||day<=end-meterWindow) continue
    const bin=bins[11-Math.floor((end-day)/(MONTH*secondsPerDay))]
    bin.days+=(v[key+'ticks']||0)/secondsPerDay
    bin.units+=v[key+(flow?'total:flow:n':'pack')]||0
    if(flow) bin.time+=v[key+'total:flow:time']||0
  }

  // Weight journeys by finished pieces and production by observed time, including idle shifts.
  const rate=({days,units,time})=>flow?(units?time/units:null):days>=MONTH?units*MONTH/days:null
  const measure=period=>{
    let days=0,units=0,time=0
    for(const bin of bins.slice(-period/MONTH)) {
      days+=bin.days
      units+=bin.units
      time+=bin.time
    }
    return {days,units,monthly:rate({days,units,time})??undefined}
  }
  const mean=period=>{
    const total=measure(period)
    return total.days>=period?total.monthly:null
  }
  return {points:bins.map(rate),coverage:bins.map(b=>b.days),quarter:mean(3*MONTH),year:mean(meterYear),measure}
}

function packedThroughput(s,line,period) {
  return analysisHistory(s,line,false).measure(period)
}

// Long histories store identical consecutive readings as inclusive runs in each metric column.
function snapshotLineMeters(h) {
  const recent=3*MONTH*secondsPerDay+secondsPerDay
  const saved={...h}
  if(h.days.length>recent) {
    const columns=Object.create(null)
    let cells=0
    for(const [i,{values}] of h.days.entries()) {
      const keys=Object.keys(values)
      cells+=keys.length
      if(cells>saveTextLimit/4) break
      for(const key of keys) {
        const value=values[key],runs=columns[key]??=[]
        if(runs.at(-2)===i-1&&runs.at(-1)===value) runs[runs.length-2]=i
        else runs.push(i,i,value)
      }
    }
    // Keep a readable recent history if a factory exceeds the importer's expansion limit.
    if(cells>saveTextLimit/4) saved.days=h.days.slice(-recent)
    else {
      saved.days=h.days.map(row=>row.day)
      saved.columns=columns
    }
  }

  // Reuse a station's coordinates and role across all archived observations that describe it.
  if(h.scenes?.length) {
    const index=new Map(),places=[],scenes=[]
    let size=0
    const placeId=place=>{
      const key=JSON.stringify(place)
      if(!index.has(key)) {
        index.set(key,places.length)
        places.push(place)
        size+=key.length+1
      }
      return index.get(key)
    }
    // Keep room for the factory, measurements and other slots in the browser's save store.
    const ordered=h.scenes.toSorted((a,b)=>a.end-b.end)
    for(let i=ordered.length-1;i>=0;i--) {
      const scene=ordered[i]
      const packed={...scene,places:scene.places.map(placeId)}
      size+=JSON.stringify(packed).length+1
      if(size>1_500_000) break
      scenes.push(packed)
    }
    saved.scenePlaces=places
    saved.scenes=scenes.reverse()
  }
  return saved
}

// Transport readings carry the two physical stops and the destination route.
function validMeterKey(key) {
  return (key.length<=80||key.startsWith('haul:'))&&/^[\w:-]{1,120}$/.test(key)
}

// Bound the expansion of a user-supplied run before allocating its individual readings.
function expandMeterDays(h,amount) {
  if(!Array.isArray(h.days)||h.days.length>meterWindow+secondsPerDay||
    !h.columns||typeof h.columns!=='object'||Array.isArray(h.columns)) return
  const rows=h.days.map(day=>({day,values:{}}))
  let cells=0
  for(const [key,runs] of Object.entries(h.columns)) {
    if(!validMeterKey(key)||key==='__proto__'||!Array.isArray(runs)||!runs.length||runs.length%3) return
    let previous=-1
    for(let i=0;i<runs.length;i+=3) {
      const first=runs[i],last=runs[i+1],n=runs[i+2]
      if(!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||first<=previous||last<first||last>=rows.length||!amount(n)) return
      cells+=last-first+1
      if(cells>saveTextLimit/4) return
      for(let j=first;j<=last;j++) rows[j].values[key]=n
      previous=last
    }
  }
  return rows
}

function expandMeterScenes(h) {
  if(h.scenePlaces===undefined) return h.scenes
  if(!Array.isArray(h.scenePlaces)||!Array.isArray(h.scenes)||h.scenes.length>problemRowLimit*meterWindow) return
  const result=[]
  for(const scene of h.scenes) {
    if(!Array.isArray(scene?.places)||scene.places.length>80) return
    const places=scene.places.map(id=>Number.isSafeInteger(id)&&id>=0?h.scenePlaces[id]:undefined)
    if(places.some(place=>!place)) return
    result.push({...scene,places})
  }
  return result
}

function restoreLineMeters(s) {
  const h=s.lineMeters
  if(h===undefined) return
  const map=(v,max,test)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<=max&&
    Object.entries(v).every(([k,n])=>validMeterKey(k)&&test(n,k))
  const amount=n=>Number.isFinite(n)&&n>=0&&n<=1e9
  const validClock=v=>map(v,100,(t,k)=>amount(t)&&(!['origin','at','done','arrived','firstDone','secondDone'].includes(k)||t<=s.time+1e-6))
  if(h?.bins!==undefined&&!map(h.bins,4000,q=>Array.isArray(q)&&q.length<=10000&&
    q.every(c=>validClock(c)&&Number.isSafeInteger(c.n)&&c.n>0))) delete h.bins
  const validLot=(lot,id)=>/^\d+$/.test(id)&&map(lot?.next,12,n=>Number.isSafeInteger(n)&&amount(n))&&
    map(lot.units,10000,(unit,i)=>/^\d+$/.test(i)&&map(unit,21,(t,k)=>k==='flow'?validClock(t):amount(t)&&(k==='work'||t<=s.time+1e-6))&&
      amount(unit.start)&&amount(unit.work)&&amount(unit.ride))
  const rows=h?.columns===undefined?h?.days:expandMeterDays(h,amount)
  if(!Array.isArray(rows)||rows.length>meterWindow+secondsPerDay||!rows.every((r,i)=>Number.isSafeInteger(r?.day)&&r.day>=0&&
    r.day<=problemSecond(s.time)+1&&(!i||r.day>rows[i-1].day)&&map(r.values,30000,amount))||!map(h.lots,1000,validLot)||
    h.starts!==undefined&&!map(h.starts,4000,t=>amount(t)&&t<=s.time)) {
    delete s.lineMeters
    return
  }
  h.days=rows
  delete h.columns

  // An older open consignment still has the exact packing time of its last unit.
  // Never extrapolate from a quiet machine or from the date the order was started.
  for(const lot of [dispatchLot(s),...s.freight||[]]) {
    if(!awaitingDispatch(s,lot)) continue
    const packed=h.lots[lot.lotId]?.units[lot.qty-1]?.pack
    if(packed==null) continue
    const k=meterLine(lot)
    for(const {day,values} of rows) if(values[k+'ticks']&&day>=motionSeconds(packed)) values[k+'release']=1
  }

  // A reload between samples must not count the last half-day again as foreground work.
  const now=problemSecond(s.time)
  const scenes=expandMeterScenes(h)
  if(validFloorScenes(scenes,now,now,meterWindow)) h.scenes=scenes
  else delete h.scenes
  delete h.scenePlaces
  if(h.days.some(r=>r.day===now&&r.values.observed)) problemSamples.set(s,now)
}

// Use the same 90-day evidence in Production control and the workshop goal.
function measuredLine(s,line,days=90,rows,causes) {
  rows??=days?floorReview(s,null,false,days,line?.id||0,{background:true}):null
  const g=lineDiagram(s,line,days,rows)
  lineEvidence(s,g,rows,causes)
  return g
}

function constraintStage(g) {
  const n=g.pace
  if(n===g.ship||n===g.hand) return 'lift'
  return n===g.cart?'cart':g.tables.includes(n)?'pack':g.cart.from.includes(n)?'feed':n.focus
}

// Use the same inventory reader for the live detail and the half-day average.
function lineDiagram(s,line,days,observations) {
  const values=meterTotals(s,days||MONTH),now={}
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
    const observed=days?(options.ticks??ticks):1
    const readings=days?values:now
    const ratio=kind=>(readings[key+':'+kind]||0)/(observed||1)
    node.flow=flowAverage(values,key)
    node.observed=observed
    node.duration=kind=>readings[key+':'+kind]||0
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
    const stock=stage(products[product].material,[],prefix+'issued',trip?MONTH*(product===s.product?24:cartStage(s).units)/trip:null,inventory(prefix+'stock',storage(s).capacity,ticks),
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
          transit:inventory(key+':ride',cartStage(s).units,count),input:inventory(key+':raw',shopInputLimit(s,o),count),outputName:departments[type][3],inputName:input?departments[input][3]:parents[0].name,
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
  const {days:trip,capacity:refill}=line?{days:lineRefillTrip(s,line),capacity:cartStage(s).units}:mainRefill(s,p)
  const feed=stage('Nachschub',[material(p)],k+'in:blank',trip?MONTH*refill/trip:null,
    inventory(k+'raw',line?cartStage(s).units+refillAt:feederTarget(s)),{transit:inventory(k+'rawMove',refill),machine:s.cart,slot:'blank',focus:'warehouse',action:'panel:cartReport',outputName:products[p].material})
  inputs.push(feed)
  for(const type of partLists[p]) {
    const kit=componentFor(p,type),slot=k+'slot:'+type,load=inputLoad(s,id,type)
    const shops=source(type)
    const observed=source=>observations?.some(r=>r.scene.id==='part:'+type+':'+source)
    const purchased=s.network.supplied?.[type]||pendingPart(s,type)||unloadingPart(s,type)||values[k+'buy:'+type]||observed('supply')
    const alt=kit!=null&&(freeKits(s,kit)||load?.type===null||values[k+'kit:'+type])
    const moving=k+'moving:'+type,delivered=k+'in:'+type
    const handover=shops.length||alt||load||freeParts(s,type)||values[moving]||values[delivered]||observed(id)
    if(alt) supply.push(stage(products[kit].name,[],k+'kit:'+type,null,inventory('kit:'+kit,partCapacity,global),
      {shared:true,focus:'part:'+type,action:'panel:parts',part:type}))
    if(!substitutesRaw(p,type)&&(purchased||!handover)) {
      supply.push(stage(recipeInputName(p,type),[],k+'buy:'+type,null,inventory('buy:'+type,partCapacity,global),
        {shared:true,focus:'part:'+type,action:'supplyParts:'+p,purchased:true,part:type,slot:type}))
    }
    if(handover) {
      const dest=line?.points?.[0]||feederPoint(s)
      const route=partTravel(s,p,dest,type)
      const deliveries=stage(recipeInputName(p,type),[...shops,...supply.filter(n=>n.part===type&&!n.purchased)],delivered,route?MONTH/route:null,
        inventory(slot,cartStage(s).units+refillAt),{machine:s.cart,slot:type,focus:'part:'+type,action:'panel:cartReport',transit:inventory(moving,cartStage(s).units)})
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
    {machine:s.cart,focus:'cart',action:line?'focusLine:'+id+'/cart':'panel:cart',transit:inventory(k+'ride',cartStage(s).sets*cartStage(s).count*lineDrivers(s,id).length)})
  row([cart])
  const benches=line?[lineBench(s,id)].filter(Boolean):mainTables(s).concat(s.objects.filter(reliefTable))
  const tables=row(benches.map((o,i)=>stage('Packtisch',[cart],k+meterStation(o),line?capacity.pack:tableCapacity(s,o),
    benches.length===1?inventory(k+'boxes',line?undefined:18):null,{machine:o,number:benches.length>1?i+1:null,
      focus:floorKey(s,o),approx:!line,time:meter(k+'pack:days',values[k+'pack:seen']||0)})))
  let last=tables,hand,lift
  if(benches.length>1) last=row([stage('Verpackt',tables,k+'pack',capacity.pack,inventory(k+'boxes',line?undefined:18),{focus:'pack',icon:'order',action:'panel:table0'})])
  const lot=line||(dispatchLot(s)?.product===p?dispatchLot(s):s.job)||{product:p}
  const truck=boxedGoods(lot),shipping='panel:shipping'
  if(!line||truck) {
    const carrier=employee(s,6),m=mapOf(s),point=line?sideDispatchPoint(s,line):nearGoal(m,s.fittings[2].drop||[9,6])
    const walk=carrier&&point?coverWalk(m,dispatchSpot(s),point,walkingPace(carrier)):Infinity
    const batch=loadingLimit(s,liftModel(s),lot)
    hand=stage('Versand',last,k+'hand',walk?MONTH*(line?batch:2*palletUnits)/(2*walk):null,
      inventory(k+'stand',bufferLimit(s,'lift')),{...shared('handBusy'),focus:'hand',icon:'order',action:shipping,transit:inventory(k+'carry',2*palletUnits)})
    row([hand])
    const mode=loadingMode(s,lot)
    lift=stage(mode==='direct'?'Portalkran':'Stapler',[hand],k+'lift',batch*MONTH/liftTravelDays(s,liftModel(s),lot),
      inventory(k+'forks',batch),{...shared('liftBusy'),focus:'lift',icon:'lift',action:shipping,relay:mode==='relay'})
    last=[lift]
  }
  const end=lot.internal?'Eigenbedarf':truck?'Versand-Lkw':'Abholung'
  const ship=stage(end,last,k+(lot.internal?'store':'ship'),truck?truckLimit(s)*MONTH*secondsPerDay/truckPeriod(s):null,
    inventory(k+'loaded',truck?truckLimit(s):undefined),{...shared('truckBusy'),focus:'ship',action:shipping,delivery:recipe.delivery})
  row(last[0]?.focus==='lift'?[...last,ship]:[ship])
  const finished=values[k+'finished']||0
  return {nodes,rows,now,id,values,product:p,prefix:k,split,flow:flowAverage(values,k+'total'),cart,tables,period:days,days:ticks/secondsPerDay,
    hand,lift,ship,finished,elapsed:meter(k+'elapsed',finished),
    work:meter(k+'working',finished),ride:meter(k+'moving',finished)}
}

// Work back from dispatch. Parallel benches and duplicate shops pool their capacity.
// Shared predecessors consume the sum of branch requirements, including cuts per blank.
function linePace(g,candidates=g.nodes) {
  const demand=new Map([[g.ship,1]]),recipe=productionRecipe(g.product)
  const groups=new Map(),costs=new Map()
  function group(n) {
    return g.tables.includes(n)?'benches':n.machine&&departments[n.machine.type]?n.machine.type:n
  }
  for(const n of g.nodes) {
    const key=group(n)
    if(!groups.has(key)) groups.set(key,[])
    groups.get(key).push(n)
  }

  // Parents may be created after their children. Visit each once in reverse topological order.
  const order=[],seen=new Set()
  function visit(n) {
    if(seen.has(n)) return
    seen.add(n)
    n.from.forEach(visit)
    order.push(n)
  }
  visit(g.ship)
  for(const n of order.reverse()) {
    const amount=demand.get(n)||0
    if(!amount) continue
    const key=group(n)
    costs.set(key,(costs.get(key)||0)+amount)
    const slot=p=>p.slot==='blank'?rawSlots[g.product]||'blank':p.slot
    for(const parent of n.from) {
      const pool=groups.get(group(parent))
      const weight=1/pool.length
      const parallel=recipe.paired&&g.cart.from.includes(n)&&g.cart.from.length===2

      // A purchased part or a substitute consumes only its share of a single input slot.
      const choices=parent.slot?n.from.filter(p=>slot(p)===slot(parent)):[]
      const used=choices.reduce((a,p)=>a+(p.output||0),0)
      const portion=choices.length<2?1:used?(parent.output||0)/used:Number(parent===choices.find(p=>!p.purchased))
      const units=amount*weight*portion/(n.cuts||1)/(parallel?2:1)
      demand.set(parent,(demand.get(parent)||0)+units)
    }
  }
  let pace,limit=Infinity
  for(const [key,cost] of costs) {
    const pool=groups.get(key)
    const eligible=pool.filter(n=>candidates.includes(n))
    if(!eligible.length) continue
    const capacity=pool.reduce((a,n)=>a+(Number.isFinite(n.capacity)?n.capacity:0),0)
    if(!pool.some(n=>Number.isFinite(n.capacity))||capacity/cost>=limit) continue
    limit=capacity/cost
    pace=eligible.reduce((a,b)=>(b.output||0)>(a.output||0)?b:a)
  }
  return pace||candidates.reduce((a,b)=>a.key<b.key?a:b)
}

// Trace a blocked output downstream through the shared handovers. Working on a
// final pallet is routine unless a physical stop prevents it from moving on.
function dispatchEvidence(g,samples) {
  if(!g.lift) return
  const {prefix}=g,stops=Object.keys(dispatchStops)
  for(const [day,v] of samples) {
    if(v['dispatch:closed']) continue
    const full=g.tables.some(n=>v[n.key+':out'])
    if(!full&&!v[prefix+'release']) continue
    const boxes=v[prefix+'boxes'],forks=v[prefix+'forks'],stand=v[prefix+'stand']
    if(!boxes&&!stand&&!forks&&!v[prefix+'carry']) continue

    // Older observations already recorded both the truck trip and the line holding the forks.
    let block=stops.find(key=>v['dispatch:'+key])
    if(!block&&v.truckBusy&&Object.keys(v).some(k=>k.endsWith(':forks')&&v[k])) block='truck'
    if(block==='hand'&&!boxes) block=null
    if(!block&&!full) continue
    const stop=dispatchStops[block]
    const node=stop?g[stop.node]:stand||forks?g.lift:g.hand
    const cause=stop?.cause||'dispatch'
    node.harm.add(day)
    const reasons=node.dispatch??={}
    const time=reasons[cause]=(reasons[cause]||0)+1
    if(!node.loss||time>node.loss.time) node.loss={scene:{cause},time}
  }
}

// Distinguish the station that lost work from the one that held it up. Both the
// stripes and the carrier's account refer to the same observation at the machine.
function lineEvidence(s,g,rows,causes) {
  const now=problemSecond(s.time),since=now-g.period*secondsPerDay
  const samples=new Map()
  if(!g.period) {
    samples.set(now,g.now)
    const snapshot={tick:now}
    observeFloorScenes(s,snapshot,causes)
    rows=(snapshot.scenes||[]).filter(scene=>sceneIncludes(scene,Number(g.prefix.split(':')[0])))
      .map(scene=>({scene,intervals:[{start:now,end:now,scene}]}))
  } else {
    for(const {day,values} of s.lineMeters?.days||[]) if(day>since&&day<=now&&values.observed) samples.set(day,values)
  }
  const inputs=g.nodes.filter(n=>n.slot&&!n.purchased)
  for(const n of g.nodes) {
    n.ports=[]
    n.delays=[]
    n.loss=null
    n.dispatch=null
    n.harm=new Set()
    n.lossDays=new Set()
    n.impact=0
  }
  const pickup=g.cart.key+':pickup',ride=g.cart.transit.key
  for(const [day,values] of samples) {
    if(values[pickup]&&values[g.cart.key+':both']||values[g.cart.key+':road']&&(values[pickup]||values[ride])) g.cart.harm.add(day)
  }

  function port(n,kind,time,via) {
    if(!time) return
    const event={station:n,kind,time,via}
    n.ports.push(event)

    // Keep the entire stop on the affected station. Mirror only collectible batches on the cart.
    if(via===g.cart) {
      event.pickup=event.transit=event.production=event.rule=event.absent=event.occupied=event.road=0
      const key=n.key+(kind==='in'?':empty':':out')
      for(const values of samples.values()) if(values[key]&&values[pickup]!==undefined) {
        if(values[pickup]) event.pickup++
        else if(values[ride]) event.transit++
        else {
          const cause=['rule','absent','occupied','road'].find(id=>values[g.cart.key+':'+id])
          event[cause||'production']++
        }
      }
      if(!event.pickup) return
    }
    if(via&&!via.purchased) via.delays.push(event)
  }
  for(const n of g.nodes) {
    if(!n.machine||n.machine===s.cart) continue
    const suppliers=inputs.filter(input=>input.from.includes(n))
    port(n,'out',n.duration('out'),g.cart.from.includes(n)?g.cart:suppliers.length===1?suppliers[0]:null)
    let rest=n.duration('empty')
    for(const input of n.starved) {
      if(input.purchased&&n.starved.some(other=>other.slot===input.slot&&!other.purchased)) continue
      const time=Math.min(rest,n.duration('empty:'+input.slot))
      port(n,'in',time,input)
      rest-=time
    }
    port(n,'in',rest,g.tables.includes(n)?g.cart:null)
  }

  // Only count losses with a matching full or empty buffer on this line at that instant.
  // Several witnesses or simultaneous faults at one station still cost a single half-day.
  for(const row of rows) {
    if(row.scene.cause==='out') continue

    // A history row groups the trade. Resolve each interval before counting a physical machine.
    const byStation=new Map()
    for(const {start,end,scene} of row.intervals) {
      const n=meterCause(s,g,scene)
      if(!n) continue
      let days=byStation.get(n)
      if(!days) byStation.set(n,days=new Set())
      const witnesses=[]
      for(const place of scene.places.slice(1)) {
        const side=place[1]==='back'?':out':':empty'
        for(const other of g.nodes) if(other!==n&&other.focus===place[0]&&meterLocation(other,place)) {
          witnesses.push({key:other.key+side,upstream:scene.stage==='feed'&&g.tables.includes(other)})
        }
      }
      for(let day=start;day<=end;day++) {
        const values=samples.get(day)
        if(n===g.cart&&!values?.[pickup]) continue
        days.add(day)
        n.lossDays.add(day)
        if(!values) continue
        const packedBack=n.focus==='pack'&&values[g.cart.key+':blocked']
        if(packedBack||witnesses.some(w=>values[w.key]&&(!w.upstream||!values[pickup]&&!values[ride]))) n.harm.add(day)
      }
      if(days.size&&(!n.loss||days.size>n.loss.time)) n.loss={scene,time:days.size}
    }
  }
  dispatchEvidence(g,samples)
  const affected=g.nodes.some(n=>n.harm.size)
  for(const n of g.nodes) {
    n.hot=n.harm.size>0
    n.impact=affected?n.harm.size:Math.max(n.lossDays.size,n.loss?.time||0)
  }
  const impact=Math.max(...g.nodes.map(n=>n.impact))
  const leaders=g.nodes.filter(n=>n.impact===impact)
  g.estimated=!impact
  g.pace=leaders.length===1?leaders[0]:linePace(g,leaders)
}

// A live shortcut uses the same station identity as a saved observation.
function meterRoot(s,g,root) {
  const snapshot={tick:problemSecond(s.time)}
  recordFloorScene(s,snapshot,root)
  return meterCause(s,g,snapshot.scenes[0])
}

// Follow a recorded cause to its own branch. A waiting consumer never inherits its supplier's fault.
function meterCause(s,g,{id,stage,places,cause,product,lines}) {
  if(id.startsWith('resupply:')) {
    const [,to,raw]=id.split(':').map(Number)
    const stock=g.nodes.find(n=>n.focus==='stock:'+raw)
    return to<0?stock:g.nodes.find(n=>n.focus==='warehouse'&&n.from.includes(stock))||stock
  }
  if(id.startsWith('stock:')) {
    const stock=g.nodes.find(n=>n.focus===id)
    return ['delivery','material','unload'].includes(cause)?stock?.dock:stock
  }
  if(product!==g.product&&!(lines?.length>1)) return
  if(id==='pack') return g.nodes.find(n=>n.focus==='pack')||g.tables[0]
  if(stage==='cart'&&id.startsWith('line:')) return g.nodes.find(n=>n.focus==='cart')
  if(id==='feed'&&cause==='staff'||id==='warehouse') return g.nodes.find(n=>n.focus==='warehouse')
  if(id==='plant'||id==='feed') return g.cart.from[0]
  const candidates=g.nodes.filter(n=>n.focus===id)
  if(id.startsWith('part:')) {
    const [,type,route]=id.split(':')
    if(route!==undefined) {
      const parts=g.nodes.filter(n=>n.focus==='part:'+type)
      const supply=parts.find(n=>n.purchased)
      const handover=parts.find(n=>n.slot===type&&n.machine===s.cart)
      return route==='supply'?supply:handover
    }
    if(places[0][0].startsWith('stock:')) return candidates.find(n=>n.purchased)
    return candidates.find(n=>meterLocation(n,places[0]))
  }
  return candidates[0]
}

// Older shop observations only have a location. Never transfer a known asset's fault to its replacement.
function meterLocation(n,[id,,x,y,asset]) {
  if(!id.startsWith('part:')) return true
  if(!n.machine||!departments[n.machine.type]) return false
  if(asset!==undefined) return asset===n.machine.assetId
  const [a,b]=equipmentPoint(n.machine)
  return Math.hypot(x-a,y-b)<.1
}
