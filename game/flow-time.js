'use strict'

// A clock travels with a batch. At a join retain the oldest material's path, so work
// on parallel branches never counts twice. Missing origins stay unknown across imports.
function flowClock(at) {
  return {at,origin:at,work:0,ride:0}
}

// Record one observation per unit leaving a stage. Outbound waiting starts at completion.
function flowSample(s,key,n,elapsed,work=0,ride=0,out=0) {
  if(!(n>0&&elapsed>=0)) return
  const prefix=key+':flow:'
  countMeter(s,prefix+'n',n)
  countMeter(s,prefix+'time',n*elapsed)
  countMeter(s,prefix+'work',n*Math.min(elapsed,work))
  countMeter(s,prefix+'ride',n*Math.min(ride,Math.max(0,elapsed-work)))
  countMeter(s,prefix+'out',n*Math.min(out,Math.max(0,elapsed-work-ride)))
}

function flowAverage(values,key) {
  const prefix=key+':flow:',n=values[prefix+'n']
  if(!n) return
  const read=field=>(values[prefix+field]||0)/n
  const time=read('time'),work=read('work'),ride=read('ride'),out=read('out')
  return {n,time,parts:[Math.max(0,time-work-ride-out),work,ride,out]}
}

// Like the physical buffers, keep FIFO batches, not a second inventory. Reconcile
// against the real count before a transfer, including released or sold stock.
function flowBins(s) {
  const h=s.lineMeters??={days:[],lots:{}}
  return h.bins??={}
}
function flowPut(s,key,n,clock) {
  if(!(n>0)) return
  const bins=flowBins(s),q=bins[key]??=[]
  q.push({...clock,n})
}
function flowTake(s,key,stock,n,transfer) {
  if(!n) return
  const bins=flowBins(s),q=bins[key]||[]
  const delta=q.reduce((sum,c)=>sum+c.n,0)-stock
  if(delta<0) q.unshift({n:-delta})
  let excess=delta
  while(excess>0&&q.length) {
    const removed=Math.min(excess,q[0].n)
    q[0].n-=removed
    excess-=removed
    if(!q[0].n) q.shift()
  }
  while(q.length&&n>0) {
    const clock=q[0],qty=Math.min(clock.n,n)
    clock.n-=qty
    if(!clock.n) q.shift()
    transfer(qty,clock)
    n-=qty
  }
  if(!q.length) delete bins[key]
}

// Charge only loaded steps to transport. A blocked path or an absent receiver
// keeps the arrival clock running without moving the material.
function flowWalk(s,w,dt) {
  const a=w.agent
  if(a.activity==='stage') {
    const lot=s.sideDispatch?.stage==='carry'?dispatchPalletLot(s):dispatchLot(s)
    return flowMove(s,lot,'collect','hand',dt)
  }
  if(w.station===2&&a.partTo==null&&w.lineId!=null) {
    const n=driverLoad(s,w)
    if(n) flowCart(s,w.lineId,n,dt)
    return
  }
  const starts=s.lineMeters?.starts
  if(!starts) return
  if(a.activity==='moveParts') {
    for(const b of s.partLoads) if(b.worker===w.serial) {
      const key=inputMeterKey(s,b.to,b.slot||b.type)
      if(starts[key]!=null) starts[key+':walk']=(starts[key+':walk']||0)+dt
    }
    return
  }
  const key=a.activity==='unload'?'arrival':a.activity==='supply'?inputMeterKey(s,0,'blank'):null
  if(key&&starts[key]!=null) starts[key+':walk']=(starts[key+':walk']||0)+dt
}

// The line reports handovers in FIFO order. Spread concurrent drivers' loaded
// travel over that same queue in proportion to the pieces each is moving.
function flowCart(s,id,n,dt) {
  const lot=id?s.lines.find(l=>l.id===id):dispatchLot(s)
  const total=id?lot?.transit:mainTransit(s)
  if(total) flowMove(s,lot,'pickup','cart',dt*n/total)
}
function flowMove(s,lot,from,to,dt) {
  const h=s.lineMeters?.lots?.[lot?.lotId]
  if(!h) return
  const end=Math.min(h.next[from],lot.qty)
  for(let i=h.next[to]??0;i<end;i++) {
    const t=h.units[i]?.flow
    if(t) t[to]=(t[to]||0)+dt
  }
}

// Goods start at the gate. A first pallet can bypass storage entirely.
function flowReceive(s,id,n,at=s.time,direct=false) {
  const clock=flowClock(s.time)
  clock.origin=at
  clock.ride=Math.min(s.time-at,s.lineMeters?.starts?.['arrival:walk']||0)
  const prefix='raw:'+id+':'
  flowSample(s,prefix+'dock',n,s.time-at,0,clock.ride)
  if(!direct) flowPut(s,prefix+'issued',n,clock)
  return clock
}

// A loaded journey keeps its source even if the worker changes or the machine moves.
function flowPickup(s,to,slot,b,machine,n) {
  const key=inputMeterKey(s,to,slot)
  if(!key) return
  const raw=b.type==='blank',kit=b.type===null
  const source=raw?'raw:'+b.product+':issued':kit?'kit:'+b.product:meterStation(machine)
  const stock=raw?freeStock(s,0,b.product):kit?freeKits(s,b.product):machine?.output||n
  const sample=kit?key.replace(':in:',':kit:'):source
  flowTake(s,source,stock,n,(qty,c)=>{
    if(c.at!=null) {
      flowSample(s,sample,qty,s.time-c.at,c.process,c.trip,c.done==null?0:s.time-c.done)
    }
    flowPut(s,key+':moving',qty,{origin:c.origin,work:c.work,ride:c.ride,at:s.time})
  })
}

function flowDrop(s,to,slot,qty,direct) {
  const key=inputMeterKey(s,to,slot)
  if(!key||!qty) return
  if(direct) {
    flowPut(s,key,qty,direct)
    return
  }
  const moving=key+':moving',starts=s.lineMeters?.starts
  const walking=starts?.[key+':walk']||0
  if(starts) delete starts[key+':walk']
  flowTake(s,moving,qty,qty,(n,c)=>{
    if(c.at==null) return
    const elapsed=s.time-c.at,trip=Math.min(elapsed,walking)
    flowSample(s,key,n,elapsed,0,trip)
    flowPut(s,key,n,{at:to<0?c.at:s.time,origin:c.origin,work:c.work||0,ride:(c.ride||0)+trip,trip:to<0?trip:0})
  })
}

// The main storekeeper reserves a quantity only on delivery. Charge the walk from
// fetch to handover, never time before the batch actually reached storage.
function flowFeeder(s,n) {
  const key=inputMeterKey(s,0,'blank'),start=s.lineMeters?.starts?.[key]
  const source='raw:'+s.product+':issued'
  if(!n||start==null) return
  flowTake(s,source,freeStock(s,0,s.product)+n,n,(qty,c)=>{
    const at=Math.max(start,c.at??start)
    if(c.at!=null) flowSample(s,source,qty,at-c.at)
    flowPut(s,key+':moving',qty,{...c,at})
  })
}

function flowInput(s,to,slot) {
  const key=inputMeterKey(s,to,slot)
  const stock=!to&&slot==='blank'?s.feeder.qty:readyQty(inputLoad(s,to,slot))
  let clock
  flowTake(s,key,stock,1,(_,c)=>{clock=c})
  return clock
}

// Split a blank into its actual yield. Each cut retains the original entry time.
function flowShop(s,o,to,input) {
  const key=meterStation(o)
  let c
  if(input) c=flowInput(s,to,input)
  else if(o.cuts) flowTake(s,key+':cuts',o.cuts,1,(_,v)=>{c=v})
  else {
    c=flowInput(s,to,'blank')
    flowPut(s,key+':cuts',shopMaterials[o.type][1]-1,c)
  }
  const bins=flowBins(s),active=key+':active'
  const process=bins[active]?.[0].work||0
  delete bins[active]
  flowPut(s,key,1,{...c,work:(c?.work||0)+process,process,done:s.time})
}
function flowShopWork(s,o,dt) {
  const bins=flowBins(s)
  const batch=bins[meterStation(o)+':active']??=[{n:1,work:0}]
  batch[0].work+=dt
}

// Purchase parts go straight to the assembly. Account for stock already on the
// floor at import without pretending to know when it entered the factory.
function flowAssembly(s,id,to,station) {
  const lot=to?s.lines.find(l=>l.id===to):s.job
  if(!lot) return
  const i=to?lot.qty-lot.remaining+lot.packed+(lot.transit||0)+lot.parts:station.made
  const u=meterLot(s,lot)?.units[i]
  const inputs=[]
  if(needsBlank(s,id,to)) inputs.push(flowInput(s,to,'blank'))
  for(const type of partLists[id]) {
    if(inputLoad(s,to,type)) inputs.push(flowInput(s,to,type))
    else if(!substitutesRaw(id,type)) flowTake(s,'supply:'+type,s.network.supplied?.[type]||0,1,(_,c)=>{
      const at=Math.max(u?.start??s.time,c.at??0)
      if(c.at!=null) flowSample(s,meterLine(lot)+'buy:'+type,1,at-c.at,0,c.ride)
      inputs.push({...c,at})
    })
  }
  if(!u) return
  const t=u.flow??={}
  if(inputs.length&&inputs.every(c=>c?.origin!=null)) {
    const oldest=inputs.reduce((a,b)=>a.origin<=b.origin?a:b)
    t.origin=oldest.origin
    t.work=oldest.work
    t.ride=oldest.ride
  }
  if(inputs.length&&inputs.every(c=>c?.at!=null)) t.arrived=Math.min(...inputs.map(c=>c.at))
}

function flowStroke(s,lot,machine,u) {
  const t=u.flow??={}
  const second=machine===s.presses[1]
  if(second&&machine.operation&&t.firstDone!=null) {
    flowSample(s,meterLine(lot)+meterStation(s.presses[0]),1,u.second-(t.arrived??u.first),t.firstWork,0,u.second-t.firstDone)
  }
  t[second?'secondDone':'firstDone']=s.time
}

function flowGate(s,lot,u,gate,key) {
  const t=u.flow??={}
  const sample=(stage,start,work,ride,out)=>{
    if(start!=null) flowSample(s,key+stage,1,s.time-start,work,ride,out)
  }
  if(gate==='pickup') {
    const machine=lot.id?lineMachine(s,lot.id):s.finishRun?activeFinisher(s):null
    if(machine||s.finishRun) sample(meterStation(machine),t.arrived??u.start,u.work,0,s.time-t.firstDone)
    else for(const [i,p] of s.presses.entries()) {
      if(!i&&p.operation) continue
      const start=i&&p.operation?u.second:t.arrived??(i?u.second:u.first)
      const done=i?t.secondDone:t.firstDone
      if(done!=null) sample(meterStation(p),start,i?t.secondWork:t.firstWork,0,s.time-done)
    }
  }
  if(gate==='cart') sample('cart',u.pickup,0,t.cart)
  if(gate==='pack') {
    const bench=lot.id&&lineBench(s,lot.id)
    if(bench) t[meterStation(bench)]=1
  }
  if(gate==='collect'||(gate==='ship'||gate==='store')&&u.collect==null) {
    // Main benches hand off immediately to a common buffer. A side bench holds
    // the goods until pickup unless a dedicated carrier has its own queue.
    if(!lot.line&&!lot.id) sample('pack',u.pack)
    else {
      const bench=Object.keys(t).find(k=>/^[ab]\d+$/.test(k))
      const end=gate==='collect'?s.time:u.pack
      if(bench&&u.cart!=null) flowSample(s,key+bench,1,end-u.cart,t.packWork,0,end-u.pack)
    }
  }
  if(gate==='fork'&&u.hand!=null) sample('hand',u.collect,0,t.hand,s.time-u.hand)
  if(gate==='lift') sample('lift',u.fork,0,t.lift)
  if(gate==='ship'||gate==='store') {
    sample(gate,u.lift??(lot.line||lot.id?u.pack:undefined))
    const work=u.work+(t.work||0),ride=(t.cart||0)+(t.hand||0)+(t.lift||0)+(t.ride||0)
    if(t.origin!=null) sample('total',t.origin,work,ride)
    if(gate==='store') flowPut(s,'kit:'+lot.product,1,{at:s.time,origin:t.origin,work,ride})
  }
}
