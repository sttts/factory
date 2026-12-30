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
function haulReceipt(s,w,lot,n,done) {
  if(!w||!lot||!n||s.design) return
  const id=lot.line??lot.id??0,key='drop:'+w.serial+':'+id+':'+lot.product+':'
  countMeter(s,key+'units',n)
  const cart=w.post===2&&!id?s.cart:w
  cart.cartSorted=Math.min(6,(cart.cartSorted||0)+n)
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
  const dest=to<0?haulMachine(s.objects.find(o=>-cell(o.x,o.y)===to)):haulSource(s,line)
  return [line,source,dest]
}

// Use the same half-day buckets as the station diagram. One elapsed slice, one driver,
// one destination line. A blocked trolley cannot simultaneously accrue travel time.
function measureHaul(s,w,dt,moved,unloading=false) {
  if(!w||s.design||w.plantId||w.post===7||w.sick||w.training||w.onDuty===false) return
  const a=w.agent,parts=a?.partTo!=null
  const id=cartLine(w)
  const key='haul:'+w.serial+':'
  const idle=()=>countMeter(s,key+'idle',dt)
  if(id==null||s.strike||s.incident||a&&!personalCart(w)) return idle()
  const b=parts&&partTrip(s,w)
  const loaded=parts?!!b:!!driverLoad(s,w)
  const blocked=a?a.wait>0||a.activity==='blockedParts':s.cart.stopped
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
  const route=loaded||unloading?id+':'+source+':'+target:last+':'+origin+':'+source
  countMeter(s,key+id+':'+kind+':'+route,dt)
}

function haulSummary(s,days,serial) {
  const totals=meterTotals(s,days)
  const drivers=new Map(),outputs=new Map(),lines=new Map()
  const driver=id=>{
    if(!drivers.has(id)) drivers.set(id,{worker:workerBySerial(s,id),time:0,idle:0,lines:new Map()})
    return drivers.get(id)
  }
  for(const w of s.workers) if(!w.plantId&&shiftTrade(w)==='Transport'&&(serial==null||w.serial===serial)) driver(w.serial)
  let total=0,idle=0
  for(const [key,n] of Object.entries(totals)) {
    if(!key.startsWith('haul:')&&!key.startsWith('drop:')) continue
    const [type,who,l,kind,from,a,b]=key.split(':')
    if(!/^\d+$/.test(who)||serial!=null&&+who!==serial) continue
    if(type==='drop') {
      if(!/^\d+$/.test(l)||!/^\d+$/.test(kind)||!products[+kind]||!['units','load','trips'].includes(from)) continue
      const k=l+':'+kind
      if(!outputs.has(k)) outputs.set(k,{id:+l,product:+kind,units:0,trips:0,load:0})
      outputs.get(k)[from]+=n
      continue
    }
    const d=driver(+who)
    if(l==='idle') {
      idle+=n
      d.idle+=n
    } else {
      if(!/^\d+$/.test(l)||!/^\d+$/.test(from)||!a||!b||!haulKinds.includes(kind)) continue
      const id=+l
      if(!lines.has(id)) lines.set(id,{time:0,activities:{}})
      const row=lines.get(id),item=row.activities[kind]??={time:0,paths:[]}
      row.time+=n
      item.time+=n
      item.paths.push({from:+from,a,b,time:n})
      d.lines.set(id,(d.lines.get(id)||0)+n)
    }
    total+=n
    d.time+=n
  }
  return {days:totals.cartClock||0,total,idle,drivers,outputs,lines}
}
const haulKinds=['loaded','sort','back','switch','change','blocked']
