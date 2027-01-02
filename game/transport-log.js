'use strict'

// The packing benches share one input on H. A side line has its own bench.
// Save machine types and asset numbers, never translated labels or employee names.
function haulMachine(o) {
  return o?.assetId?o.type+'_'+o.assetId:'shop'
}
function haulSource(s,id,last=false) {
  if(!id&&cartStops(s).length>1) return last?'dieLid':'dieBase'
  return haulMachine(id?lineMachine(s,id):activeFinisher(s))
}

// Before the first roster update, only the post list identifies the forklift driver.
function isCartDriver(s,w) {
  return !!w&&!w.plantId&&w.serial!==s.posts[7]&&shiftTrade(w)==='Transport'
}

// The activity totals describe travel. A route also needs the actual input, even on an empty approach.
function cartLeg(s,w) {
  const id=cartLine(w)
  if(id==null||w.onDuty===false||w.training||w.sick) return
  return id+':'+haulPath(s,w.agent?.partTo,w.agent?.partSlot)
}
function haulPath(s,to,slot) {
  if(to==null) return 'output'
  const asset=to<0?s.objects.find(o=>-cell(o.x,o.y)===to)?.assetId:null
  return inputPath(to,slot,asset)
}
function markCartLeg(s,w,kind,leg=cartLeg(s,w)) {
  if(leg) meterDay(s)['leg:'+cartOperator(w)+':'+leg+':'+kind]=1
}
function haulReceipt(s,w,lot,n,done) {
  if(!w||!lot||!n||s.design) return
  finishHaulLeg(s,w)
  const id=lot.line??lot.id??0,key='drop:'+cartOperator(w)+':'+id+':'+lot.product+':'
  markCartLeg(s,w,'sort')
  countMeter(s,key+'units',n)
  const cart=w.post===2&&!id?s.cart:w
  cart.cartSorted=Math.min(cartLimit(s).sets,(cart.cartSorted||0)+n)
  if(!done) return

  // Average loads use completed trips only, even when unloading crosses the window edge.
  countMeter(s,key+'trips')
  countMeter(s,key+'load',cart.cartSorted)
  delete cart.cartSorted
  w.cartOrigin=[id,haulSource(s,id),'bench']
}
function supplyStops(s,w,line,to,b) {
  const asset=b?.sourceAsset||mapOf(s).partJobs?.get(w.serial)?.sourceAsset
  const source=asset?haulMachine(s.objects.find(o=>o.assetId===asset)):'store'
  const dest=to<0?haulMachine(s.objects.find(o=>-cell(o.x,o.y)===to)):to?haulSource(s,line):'inlet_'+s.product
  return [line,source,dest]
}

// Supply is handed over in one batch. Record it before the destination clears the load.
function haulSupply(s,w,id,to,b,slot) {
  finishHaulLeg(s,w)
  const path=haulPath(s,to,slot)
  markCartLeg(s,w,'sort',id+':'+path)
  w.cartOrigin=supplyStops(s,w,id,to,b)
  const cargo=b.type==='blank'?'blank_'+b.product:b.type??'goods_'+b.product
  const more=b.stop!=null&&partCargo(s,w.serial)>b.carrying
  countMeter(s,['supply',cartOperator(w),id,w.cartOrigin[2],cargo,b.carrying,more?'stop':'end',path].join(':'))
}
function haulMaterial(cargo) {
  if(Object.hasOwn(departments,cargo)) return departments[cargo][3]
  const match=/^(blank|goods)_(\d+)$/.exec(cargo)
  if(match&&products[match[2]]) return products[match[2]][match[1]==='blank'?'material':'name']
}

// Close a moving leg at its physical pickup or handover, once even when unloading in batches.
// The clock is shared between concurrent carts. Distance and moving time belong to each cart.
function finishHaulLeg(s,w) {
  const leg=w?.haulLeg
  if(!leg||s.design) return
  countMeter(s,leg.key+':trips')
  countMeter(s,leg.key+':completed',leg.tiles)
  countMeter(s,leg.key+':moving',leg.moving)
  delete w.haulLeg
}

// Use the same half-day buckets as the station diagram. One elapsed slice, one driver,
// one destination line. A blocked trolley cannot simultaneously accrue travel time.
function measureHaul(s,w,dt,moved,unloading=false) {
  if(!w||s.design||w.plantId||w.post===7||w.sick||w.training||w.onDuty===false) return
  const a=w.agent,parts=a?.partTo!=null,elapsed=dt
  if(moved>0) unloading=false
  const id=cartLine(w)
  const owner=cartOperator(w)
  const key='haul:'+owner+':'
  if(s.cart.robots?.length) {
    // Split a handler's time among concurrent jobs. Unused vehicles earn no extra duty time.
    const active=mapOf(s).activeCarts?.get(owner)
    if(active?.length) {
      if(!active.includes(w)) return
      dt/=active.length
    } else if(w.operatorId!=null) return
  }
  const idle=()=>countMeter(s,key+'idle',dt)
  if(id==null||s.strike||s.incident||a&&!personalCart(w)) return idle()
  const b=parts&&partTrip(s,w)
  const loaded=parts?!!b:!!driverLoad(s,w)
  const blocked=a?a.wait>0||a.activity==='blockedParts':s.cart.stopped||s.cart.wait>0
  if(!moved&&!unloading&&!blocked) {
    if(!loaded||parts) return idle()
    const l=id&&s.lines.find(l=>l.id===id)
    const drop=id?l?.points?.[3]:deliveryPoint(s)
    const point=a||s.cart
    if(!drop||point.x!==drop[0]||point.y!==drop[1]) return idle()
    if(id) {
      if(l.packed<bufferLimit(s,'line-'+id)) return idle()
    } else if(s.job&&s.waiting<bufferLimit(s,'pack')) unloading=true
  }

  // Both outputs are debited at the second press. The leg between presses is still empty.
  const second=!parts&&!id&&!loaded&&!unloading&&(a?w:s.cart).pickup===1
  const [,source,target]=parts?supplyStops(s,w,id,a.partTo,b):[id,haulSource(s,id,second||loaded||unloading),'bench']
  const [last,prior,origin]=second?[id,'dieBase','dieBase']:w.cartOrigin||[id,source,'start']
  const kind=unloading?'sort':!moved?'blocked':loaded?'loaded':
    last!==id?'change':prior!==source?'switch':'back'
  const onward=loaded&&b?.stop>0
  const route=onward?last+':'+origin+':'+target:loaded||unloading?id+':'+source+':'+target:last+':'+origin+':'+source
  const activity=kind==='blocked'?(loaded?'held':'waiting'):kind
  const path=haulPath(s,a?.partTo,a?.partSlot)
  const metric=key+id+':'+activity+':'+route+':'+path
  markCartLeg(s,w,kind,id+':'+path)
  countMeter(s,metric,dt)
  if(moved>0) {
    // Count each step immediately, even if the cart is reassigned before arrival.
    countMeter(s,metric+':tiles',moved)
    if(w.haulLeg?.key!==metric) w.haulLeg={key:metric,tiles:0,moving:0}
    w.haulLeg.tiles+=moved
    w.haulLeg.moving+=elapsed
  }
}

const haulMeasures=['trips','tiles','moving','completed']
function addHaul(target,part) {
  target.time+=part.time
  for(const key of haulMeasures) target[key]+=part[key]
}
function haulActivity() {
  return {time:0,trips:0,moving:0,tiles:0,completed:0,paths:[]}
}

// Keep the two reasons for a change available in the expanded row.
function haulChanges(activities) {
  const item=haulActivity()
  for(const a of [activities.switch,activities.change]) if(a) {
    addHaul(item,a)
    item.paths.push(...a.paths)
  }
  return item
}
function haulSummary(s,days,serial,totals=meterTotals(s,days)) {
  const drivers=new Map(),outputs=new Map(),supplies=new Map(),lines=new Map(),routes=new Map()
  function scope(map,id) {
    if(!map.has(id)) map.set(id,{time:0,deliveries:0,activities:{}})
    return map.get(id)
  }
  const paths=new Map()
  function record(map,id,kind,path,field,n) {
    const row=scope(map,id),item=row.activities[kind]??=haulActivity()
    if(field==='time') row.time+=n
    item[field]+=n
    if(path) item.paths.push(path)
  }
  const driver=id=>{
    if(!drivers.has(id)) drivers.set(id,{worker:workerBySerial(s,id),time:0,idle:0,lines:new Map()})
    return drivers.get(id)
  }
  for(const w of s.workers) if(isCartDriver(s,w)&&(serial==null||w.serial===serial)) driver(w.serial)
  let total=0,idle=0
  for(const [key,n] of Object.entries(totals)) {
    if(!key.startsWith('haul:')&&!key.startsWith('drop:')&&!key.startsWith('supply:')) continue
    const [type,who,l,kind,from,a,b,...way]=key.split(':')
    if(!/^\d+$/.test(who)||serial!=null&&+who!==serial) continue
    if(type==='supply') {
      const material=haulMaterial(from),qty=+a
      if(!/^\d+$/.test(l)||!kind||!material||!Number.isInteger(qty)||qty<1||qty>cartLimit(s).units) continue
      const k=l+':'+kind+':'+material
      if(!supplies.has(k)) supplies.set(k,{id:+l,target:kind,material,units:0,trips:0})
      const r=supplies.get(k)
      r.units+=qty*n
      if(b!=='stop') {
        r.trips+=n
        scope(lines,+l).deliveries+=n
      }
      if(way.length) scope(routes,l+':'+way.join(':')).deliveries+=n
      continue
    }
    if(type==='drop') {
      if(!/^\d+$/.test(l)||!/^\d+$/.test(kind)||!products[+kind]||!['units','load','trips'].includes(from)) continue
      const k=l+':'+kind
      if(!outputs.has(k)) outputs.set(k,{id:+l,product:+kind,units:0,trips:0,load:0})
      outputs.get(k)[from]+=n
      if(from==='trips') {
        scope(lines,+l).deliveries+=n
        scope(routes,l+':output').deliveries+=n
      }
      continue
    }
    const d=driver(+who)
    if(l==='idle') {
      idle+=n
      d.idle+=n
    } else {
      const direction=kind==='held'?'loaded':kind==='waiting'?'back':null
      const activity=direction?'blocked':kind
      if(!/^\d+$/.test(l)||!/^\d+$/.test(from)||!a||!b||!haulKinds.includes(activity)) continue
      const id=+l
      const field=haulMeasures.includes(way.at(-1))?way.pop():'time'
      const code=field==='time'?key:key.slice(0,-field.length-1)
      const first=!paths.has(code)
      if(first) paths.set(code,{from:+from,a,b,direction,kind:activity,time:0,trips:0,moving:0,tiles:0,completed:0})
      const path=paths.get(code)
      path[field]+=n
      record(lines,id,activity,first&&path,field,n)
      if(way.length) record(routes,l+':'+way.join(':'),activity,first&&path,field,n)
      if(field!=='time') continue
      d.lines.set(id,(d.lines.get(id)||0)+n)
    }
    total+=n
    d.time+=n
  }
  return {days:totals.cartClock||0,supplyDays:totals.supplyClock||0,total,idle,drivers,outputs,supplies,lines,routes}
}
const haulKinds=['loaded','sort','back','switch','change','blocked']

// Each reading closes the preceding half-day. Match it to work in the following half-day.
function cartHistory(s,w,way,port) {
  const end=problemSecond(s.time),rows=s.lineMeters?.days
  if(!rows?.length) return
  const samples=[],visits=[],key='leg:'+cartOperator(w)+':'+way.key+':'

  // Old saves already recorded the shared press buffer, but not who visited it.
  const legacy=way.key==='0:output'&&port.metric.endsWith(':out')&&s.floorLog?.at===end?
    observedStock(s,'cart',way.line.product)?.samples:null
  let next=end
  for(let i=rows.length-1;i>0&&samples.length<reviewSeconds;i--) {
    const {day,values}=rows[i],before=rows[i-1]
    if(day>end) continue
    if(day!==next--||!values.observed||before.day!==day-1||!before.values.observed) break
    const v=before.values
    const opening=v[port.coverage]!=null?(port.kit&&v[port.kit])||v[port.metric]||0:legacy?.at(day-end-2)
    if(opening==null) break
    samples.push(opening)
    const activity=haulKinds.find(kind=>values[key+kind])
    visits.push(activity)
  }
  if(!samples.length) return
  return {samples:samples.reverse(),visits:visits.reverse(),min:Math.min(...samples),max:Math.max(...samples),
    mean:samples.reduce((n,x)=>n+x,0)/samples.length}
}
