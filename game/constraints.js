'use strict'

// Reserve stocked parts and substitutes in dispatch order. Queued work competes for the same
// workshop, but must never contribute to a running line's lost output or worker count.
function partCommitments(s,type) {
  const orders=[],kits={},blanks={}
  let loose=freeParts(s,type),needed=0,capacity=0,staffed=0
  for(const o of s.objects) {
    if(o.type!==type||o.stopped||o.health<=0||o.buildUntil>s.time||o.operator==null) continue
    const worker=s.workers.find(w=>w.serial===o.operator)
    if(!worker||worker.onDuty===false) continue
    staffed++
    capacity+=MONTH*departmentRate(s,o,worker)
  }
  function request(lot,n,to) {
    const id=lot.product
    if(!partLists[id].includes(type)||n<=0) return
    if(to!==undefined) n=Math.max(0,n-stagedInputs(s,id,type,to))
    if(substitutesRaw(id,type)) {
      const owned=blanks[id]??unassigned(s,'blank',id,s.stock[id])+inbound(s,0,id)+supplierQuantity(s,id)
      const used=Math.min(n,owned)
      blanks[id]=owned-used
      n-=used
    }
    const source=componentFor(id,type)
    const stock=kits[source]??freeKits(s,source)
    const used=Math.min(n,stock)
    kits[source]=stock-used
    n-=used
    const ready=Math.min(loose,n)
    loose-=ready
    n-=ready
    if(!n) return
    orders.push({lot,qty:n,queued:to===undefined})
    needed+=n
  }
  if(s.job) request(s.job,s.job.qty-Math.max(...activeStations(s).map(p=>p.made)),0)
  for(const l of s.lines) request(l,lineRawNeed(l),l.id)
  for(const lot of s.orderQueue) request(lot,lot.qty)
  return {orders,needed,capacity,staffed}
}

// A supply, station or route is a cause. Blocked outputs and empty inputs are consequences.
function problemCauses(s,capacity) {
  const causes=new Map()
  const steps=activeStations(s),machine=activeFinisher(s)
  const dispatch=dispatchBlock(s)

  // Both jobs on one finishing cell share the same cause, map marker and repair bill.
  const physical=p=>s.finishRun?machine||'feed':p
  const add=(line,key,stage,reason,kind,target=key,level='fault')=>{
    let root=causes.get(key)
    if(!root) {
      const product=line?.product??s.product
      const id=floorKey(s,key)
      root={id,key,stage,reason,kind,target,product,level,effects:new Map(),lines:new Set(),orders:new Set()}
      causes.set(key,root)
    }
    root.lines.add(line?.id||0)
    root.orders.add(line||s.job)
    return root
  }

  // All consumers draw from the same bin, no matter which carrier is due first.
  const missing=(line,id=line?.product??s.product,to=line?.id||0)=>{
    const load=inputLoad(s,to,'blank')
    const local=freeStock(s,0,id)>0||load?.carrying
    const unloading=s.receipt?.product===id
    const incoming=!local&&!unloading&&suppliesInUseOrder(incomingSupplies(s,id))[0]
    const substitute=rawSlots[id]
    if(!local&&!incoming&&!unloading&&substitute&&s.objects.some(o=>o.type===substitute)) return partCause(substitute,line)
    const kind=local?'resupply':unloading?'unload':incoming?'delivery':'material'
    const reason=local?(to?partWait(s,to,'blank'):supplyIssue(s,id)||'Nachschub aus dem Lager fehlt'):
      unloading?'Material einlagern':supplyIssue(s,id)||(incoming?'Wartet auf Lieferung':'Material fehlt')
    const key=local?'resupply:'+to+':'+id:'stock:'+id
    const root=add(line,key,'feed',reason,kind,'stock:'+id)
    if(to<0&&local) {
      const shop=s.objects.find(o=>-cell(o.x,o.y)===to)
      if(shop) root.consumer=shop
    }
    root.product=id
    root.incoming=incoming
    return root
  }

  // Follow an empty component bin backwards to its first deficient supplier.
  const partCause=(type,line)=>{
    const seen=new Set()
    while(type&&!seen.has(type)) {
      seen.add(type)
      const producers=s.objects.filter(o=>o.type===type)
      const source=producers.find(o=>o.status==='Läuft')||producers[0]
      const input=departments[type][5]
      if(source&&input&&source.status?.startsWith('Fehlt · ')&&!freeParts(s,input)) {
        type=input
        continue
      }
      if(source?.status==='Material fehlt'&&shopMaterials[type]) {
        const root=missing(line,shopMaterials[type][0],-cell(source.x,source.y))
        root.effects.set(source,'waiting')
        return root
      }
      const reason=source&&source.status!=='Läuft'&&source.status||'Fehlt · '+departments[type][3]
      const kind=source?.health<=0?'repair':reason==='Wartet auf freien Weg'||reason==='Zugang fehlt'?'road':'material'
      const root=add(line,'part:'+type,'feed',reason,kind,source||'stock:'+(line?.product??s.product))
      root.part=type
      for(const o of s.objects) if(o!==source&&seen.has(o.type)&&o.status?.startsWith('Fehlt · ')) root.effects.set(o,'waiting')
      return root
    }
  }

  // The consuming stroke already identifies which input prevents it from running.
  function componentCause(line,target,block) {
    const {type,status}=block
    if(status.startsWith('Fehlt · ')) return partCause(type,line)
    const product=line?.product??s.product
    const to=line?.id||0
    const delivery=status==='Material einlagern'||status==='Wartet auf Lieferung'
    const kind=status==='Material einlagern'?'unload':delivery?'delivery':'resupply'
    const key='part:'+type+':'+(delivery?'supply':to)
    const place=delivery?'stock:'+product:target
    const root=add(line,key,'feed',status,kind,place)
    root.part=type
    return root
  }

  // A press operator can be stuck independently of a jam at the cart or on another line.
  function blockedWorker(line,post) {
    const w=line?s.workers.find(w=>w.serial===line.crew[post]):employee(s,post)
    const a=w?.agent
    if(!a?.wait||w.onDuty===false||motionSeconds(a.wait)<2||atStation(a)||['talk','smoke'].includes(a.activity)) return
    return [a.x+.5,a.y+.5,.25]
  }

  // Keep the passage clear of false alarms during ordinary pickup, handover and deliberate holds.
  function transferCause() {
    const lot=dispatchLot(s)
    if(!canPack(s)||awaitingDispatch(s,lot)) {
      const cause=dispatchFault(null)
      if(cause) return cause
    }
    const transfer=blockedTransfer(s,dispatch)
    if(transfer) {
      const [stage,reason]=transfer
      if(reason==='Packtisch voll'&&capacity.pack>0) return packing(reason)
      const kind=reason==='Abholung fehlt'||reason==='Packtisch voll'?'out':
        reason==='Durchgang blockiert'||reason==='Wartet auf freien Weg'?'road':'staff'
      if(stage==='lift'&&kind==='staff') return dispatchFault(null,s.posts[6]===null?'hand':'lift')
      return add(null,stage,stage,reason,kind)
    }
    if(holdRelease(s)) return
    const queued={
      cart:steps.some((p,i)=>(i||!p.operation)&&p.state==='Ausgabe voll')&&s.waiting<2,
      pack:s.waiting>=Math.ceil(bufferLimit(s,'pack')/2)&&s.packSpeed>0,
      lift:s.atLift>=liftLimit(s)
    }
    const slowest=stageKeys.reduce((a,b)=>capacity[b]<capacity[a]?b:a)
    if(queued[slowest]&&stageUsage(s,slowest)>=75) {
      const reason=stages[slowest].name
      return slowest==='pack'?packing(reason):add(null,slowest,slowest,reason,'busy')
    }
  }

  // Several lines can share one physical stop, but collection, loading and
  // departure remain independent causes even when all use the same ramp.
  function dispatchFault(line,block=dispatch) {
    if(!block) return
    const stop=dispatchStops[block]
    const root=add(line,stop.node,'lift',stop.reason,stop.cause,'lift')
    root.handover=stop
    return root
  }

  function packing(reason) {
    const lone=!!employee(s,3)!==!!employee(s,4)
    return add(null,'pack','pack',reason,lone?'overload':'busy')
  }

  // Keep the wear marker at 25% even when the owner has already arranged service.
  function wear(machine,line=null) {
    if(!(machine.health<25)) return
    const drive=line||machine
    const reason=routineCoversWear(s,drive)?'Wartung < '+serviceThreshold(s,drive)+' %':'Wartung nötig'
    add(line,machine,'feed',reason,'wear',machine,'risk')
  }

  function pressCause(p,i) {
    if(p.made>=s.job.qty||p.buildUntil>s.time||p.state==='Wartet auf Freigabe') return
    if(p.service) {
      if(serviceDisplacesPressWork(s,p)) add(null,p,'feed','Wartung','service')
      return
    }
    const target=physical(p)
    const blockage=blockedWorker(null,i)
    if(blockage) {
      add(null,target,'feed','Wartet auf freien Weg','traffic').blockage=blockage
      return
    }

    const needs=pressNeedsStock(p,i===0,steps[1-i])
    const canAccept=needs&&p.buffer<bufferLimit(s,'cart')&&!holdRelease(s)
    if(canAccept) {
      const block=processBlock(s,p,true,s.product,0)
      if(block?.status===p.state&&block.type) {
        componentCause(null,target,block).effects.set(target,'waiting')
        return
      }
    }

    // An unaffordable purchase can hide a blocked supplier inside our own hall.
    if(p.state==='Zulieferer wartet auf Geld'&&canAccept) {
      const part=missingParts(s,s.product,0).find(type=>{
        const local=s.objects.filter(o=>o.type===type)
        return local.length&&local.every(o=>o.status&&o.status!=='Läuft')
      })
      if(part) return partCause(part)
    }
    if(!needs&&p.state==='Zulieferer wartet auf Geld') return
    const reason=pressStop(s,p,i)
    if(reason) {
      if(reason.endsWith('Pause')||reason.endsWith('Schichtfrei')) return
      if(reason==='Lager · unbesetzt') return add(null,'feed','feed',reason,'staff')
      const kind=p.health<=0||p.removed?'repair':reason.includes('Weg')||reason.includes('Zugang')?'road':
        s.posts[i]===null||reason.endsWith('unbesetzt')?'staff':'stop'
      return add(null,target,'feed',reason,kind)
    }
    if(canAccept&&['Material fehlt','Wartet auf Lager','Material einlagern'].includes(p.state)&&!s.feeder.qty) {
      missing().effects.set(target,'waiting')
      return
    }
    if(!s.finishRun) wear(p)
  }

  function mainLine() {
    if(!s.job||s.job.qty<=s.delivered) return
    const blocked=s.finishRun&&cellBlocker(s,machine)
    if(s.incident||s.strike) add(null,'plant','feed',s.incident?.kind||'Streik','stop')
    else if(dockMissing(s,s.product)) add(null,'feed','feed','Baudock fehlt','stop')
    else if(s.fumes>90) add(null,'feed','feed','Abgase','stop')
    else if(blocked==='Gleisanschluss') add(null,'feed','feed',blocked,'stop')
    else if(blocked&&blocked!=='Umbau'&&blocked!=='Wartung') {
      if(!machine) add(null,'finish:'+s.product,'feed',blocked,'equipment','feed')
      else if(machine.stopped) add(null,machine,'feed','Ausgeschaltet','power')
      else add(null,machine,'feed',blocked,machine.health<=0?'repair':'road')
    } else {
      transferCause()
      if(dispatch==='road'&&!causes.has('lift')) dispatchFault(null)
      if(!blocked) {
        for(const [i,p] of steps.entries()) pressCause(p,i)
        if(machine) wear(machine)
      } else if(blocked==='Wartung'&&machine&&serviceDisplacesPressWork(s,machine)) {
        add(null,machine,'feed','Wartung','service')
      }
    }

    // Only a genuinely empty downstream station waits for its predecessor.
    for(const root of causes.values()) {
      if(root.level!=='fault') continue
      const effect=(o,role)=>{
        if(o===root.target||causes.get(o)?.level==='fault') return
        if(o==='pack') for(const table of mainTables(s)) root.effects.set(table,role)
        else root.effects.set(o,role)
      }
      for(const p of steps) {
        if(p.removed||p.made>=s.job.qty) continue
        if(root.stage==='feed'&&p.state!=='Läuft'&&p.state!=='Wartet auf Freigabe') effect(physical(p),p.state==='Ausgabe voll'?'back':'waiting')
        if(root.stage!=='feed'&&p.state==='Ausgabe voll') effect(physical(p),'back')
      }
      if(root.stage==='feed'&&!mainTransit(s)&&!s.cart.next) effect('cart','waiting')
      if(root.stage==='pack'&&mainTransit(s)&&s.waiting>=bufferLimit(s,'pack')) effect('cart','back')
      if(root.stage==='lift'&&!canPack(s)) {
        effect('pack','back')
        if(mainTransit(s)&&s.waiting>=bufferLimit(s,'pack')) effect('cart','back')
      }
      if(['feed','cart'].includes(root.stage)&&!s.waiting) effect('pack','waiting')
      if(root.stage!=='lift'&&!s.packed&&!s.lift.load&&!s.waiting) effect('lift','waiting')
    }
  }

  mainLine()

  // Different lines can share one delayed delivery. Count each affected workstation only once.
  for(const l of s.lines) {
    if(!l.remaining) {
      if(awaitingDispatch(s,sidePackingLot(s,l))) dispatchFault(l)
      continue
    }
    if(l.buildUntil>s.time||l.state==='Wartet auf Freigabe') continue
    const press=lineMachine(s,l.id)
    const bench=lineBench(s,l.id)
    if(!press||!bench) continue
    if(l.service) {
      if(sideServiceDisplacesWork(s,l,press,linePost(s,l,staffIndex(s).bySerial,0))) add(l,press,'feed','Wartung','service')
      continue
    }
    let root
    const block=lineRawNeed(l)>0&&!l.formed&&l.parts<6&&!releaseHeld(s,l)&&processBlock(s,press,true,l.product,l.id)
    if(s.incident||s.strike) root=add(l,'plant','feed',s.incident?.kind||'Streik','stop')
    else if(block?.type&&block.status===l.state) root=componentCause(l,press,block)
    else if(['Material fehlt','Wartet auf Lager','Teile abholen','Teile unterwegs','Wartet auf Abholung'].includes(l.state)&&
      lineRawNeed(l)>0&&!l.formed&&!readyQty(inputLoad(s,l.id,'blank'))&&needsBlank(s,l.product,l.id)) root=missing(l)
    else if(['Zugang fehlt','Wartet auf freien Weg','Personal fehlt','Defekt','Baudock fehlt','Abgase'].includes(l.state)) {
      const kind=l.state==='Personal fehlt'?'staff':press.health<=0?'repair':l.state==='Baudock fehlt'||l.state==='Abgase'?'stop':'road'
      const transport=kind==='staff'&&missingLineJob(l)==='Transport'
      root=add(l,press,transport?'cart':'feed',transport?'Fahrer fehlt':l.state,kind)
    } else if(l.parts>=6&&l.packed&&utilization(bench)>=85) root=add(l,bench,'pack','Packtisch','busy')
    else if(l.parts>=6&&!l.packed&&sideDemand(s,l,2)&&l.transit&&sideCartRate(s,l)<MONTH*lineAdvance(s,l,s.workers.find(w=>w.serial===l.crew[0]))) {
      root=add(l,press,'cart','Teilewagen','busy')
    }
    if(!root) {
      const blockage=blockedWorker(l,0)||blockedWorker(l,2)
      if(blockage) {
        root=add(l,press,'feed','Wartet auf freien Weg','traffic')
        root.blockage=blockage
      } else wear(press,l)
    }
    if(!root) continue
    if(root.target!==press) root.effects.set(press,root.target===bench?'back':'waiting')
    if(!l.packed&&!l.parts&&!l.transit) root.effects.set(bench,'waiting')
    if(root.stage==='cart'&&l.parts>=6) root.effects.set(press,'back')
  }

  // Compare all scheduled loads with the combined demand on this material, once per delivery stream.
  if(!s.incident&&!s.strike&&(supplierPurchases(s).length||s.rail?.train||s.network.trips.length)) {
    const ids=new Set()
    for(const purchase of supplierPurchases(s)) ids.add(purchase.product)
    if(s.rail?.train) ids.add(s.rail.train.product)
    for(const t of s.network.trips) if(!t.returning&&t.to===0) ids.add(t.material)
    for(const id of ids) {
      const key='stock:'+id
      if(causes.has(key)) continue
      const gap=supplyGap(stockForecast(s,id),incomingSupplies(s,id))
      if(!gap) continue
      const risk=line=>Object.assign(add(line,key,'feed','Wartet auf Lieferung','delivery',key,'risk'),gap)
      if(s.job?.product===id&&steps.some(p=>p.made<s.job.qty)&&!holdRelease(s)) risk()
      for(const l of s.lines) if(l.product===id&&lineRawNeed(l)>0&&l.state!=='Wartet auf Freigabe') risk(l)
    }
  }
  return causes
}

// Keep at most three minutes of one-second samples. Store repeated observations as inclusive
// runs of [first,last] seconds, never object references, translated labels or wall-clock time.
const problemWindow=180
const problemRowLimit=32
const problemSamples=new WeakMap()
function problemSecond(time) {return Math.floor(motionSeconds(time)+1e-8)}

function restoreProblemHistory(raw,time) {
  if(!raw) return
  const {tick,since,rows,skipped=0}=raw
  if(!Number.isSafeInteger(skipped)||skipped<0) return
  const now=problemSecond(time)-skipped
  if(!Number.isSafeInteger(tick)||tick>now||tick<=now-problemWindow||
    !Number.isSafeInteger(since)||since<0||since>tick||since<=tick-problemWindow||
    !Array.isArray(rows)||rows.length>problemRowLimit) return
  const ids=new Set()
  for(const row of rows) {
    if(!Array.isArray(row)||row.length<3||row.length>problemWindow+1||row.length%2===0) return
    const id=row[0]
    if(typeof id!=='string'||!/^[a-zA-Z0-9:-]{1,60}$/.test(id)||ids.has(id)) return
    ids.add(id)
    for(let i=1;i<row.length;i+=2) {
      const first=row[i],last=row[i+1]
      if(!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||first<since||first>last||last>tick||
        i>1&&first<=row[i-1]+1) return
    }
  }
  const h={tick,since,rows}
  if(validFloorScenes(raw.scenes,tick,problemSecond(time))) h.scenes=raw.scenes
  if(!rows.length&&!h.scenes?.length) return
  if(skipped) h.skipped=skipped
  return h
}

// Sample the same foreground seconds as incident history. One character per second,
// tied to a physical asset or a worker. No routes, personal names or object references in saves.
function shiftKey(s,o) {
  if(o.assetId!=null) return 'asset:'+o.assetId
  if(o!==s.cart&&o.type&&!o.fixture&&!o.lineId) return o.type+':'+o.x+':'+o.y
  return floorKey(s,o)
}

function workCode(status) {
  if(status==='Läuft'||status==='Unterwegs') return 'w'
  if(status==='Wartet auf Freigabe') return 'h'
  if(status==='Ausgabe voll'||status==='Wartet auf freien Weg'||status==='Durchgang blockiert') return 'b'
  if(status==='Wartung'||status==='Defekt'||status==='Umbau') return 'm'
  if(status==='Teile abholen'||status==='Teile unterwegs'||status==='Wartet auf Teilewagen') return 's'
  if(status==='Wartet auf Teile'||status==='Material fehlt'||status==='Wartet auf Lager'||status?.startsWith('Fehlt')) return 's'
  return 'i'
}

// A shared shelf has one history. A local input follows its machine, even after a move.
// Only delivered parts are available for the next stroke, never the load still on a trolley.
function stationBins(s,o,line) {
  const part=departments[o.type]
  const product=part?null:line?.product??s.product
  const bin=(id,qty,name,limit,item=product,art='goods',artId=item)=>({id,product:item,qty,name,limit,art,artId})
  const local=(to,key,name)=>{
    const load=inputLoad(s,to,key)
    const [art,id]=key==='blank'?['material',shopMaterials[o.type]?.[0]??product]:
      load?.type===null?['goods',load.product]:['material',key]
    return bin('input:'+shiftKey(s,o)+':'+key,readyQty(load),name||partLabel(load),undefined,product,art,id)
  }
  if(part) {
    const input=part[5],id='part-'+o.type
    const feed=local(-cell(o.x,o.y),input||'blank',input?departments[input][3]:products[shopMaterials[o.type][0]].material)

    // A partially used coil still occupies one place on the machine.
    if(o.cuts) feed.qty++
    feed.limit=cartCapacity+refillAt
    return [feed,bin(id,freeParts(s,o.type),part[3],id,null,'material',o.type)]
  }

  // The runner collects loose parts. The packing table only sees what has arrived at its own gate.
  if(line&&o.type==='bench') {
    const id='line-'+line.id
    return [bin(id,line.packed,'Unverpackt',id),bin('packed:'+id,line.remaining?line.qty-line.remaining:0,'Verpackt',line.qty,product,'carton')]
  }
  if(o===s.cart||o.type==='bench') {
    const item=dispatchLot(s)?.product??product
    const pack=bin('pack',s.waiting,'Unverpackt','pack',item)
    if(o!==s.cart) return [pack,bin('packed',s.packed-s.atLift-s.toLift,'Verpackt',18,item,'carton')]
    return [bin('cart',cartStock(s),finishingLine(s)?products[product].name:stages.cart.stock,'cart'),pack]
  }

  // Only matched can halves can ride the cart. Keep the two individual stacks and serial handovers distinct.
  const raw=products[product].material
  const serial=!line&&!s.finishRun&&finishingLine(s)
  const stack=(press,name)=>bin('out:'+shiftKey(s,press),press.buffer,name,'cart',product,
    serial?'unfinished':press.kind==='dieLid'?'lid':'base')
  const dest=line?.id||0
  let input
  if(serial&&o===s.presses[1]) input=stack(s.presses[0],serial.item)
  else if(!needsBlank(s,product,dest)) input=local(dest,rawSlots[product])
  else input=line?local(dest,'blank',raw):bin('feed',s.feeder.qty,raw,'feed',product,'material')
  const item=products[product].name
  if(line) return [input,bin('out:line-'+line.id,line.parts,item,6)]
  if(s.finishRun||serial&&o===s.presses[1]) return [input,bin('cart',cartStock(s),item,'cart')]
  return [input,stack(o,serial?serial.item:o.kind==='dieLid'?'Dosendeckel':'Dosenböden')]
}

function logFloorWork(s,at) {
  const prior=s.floorLog
  const machines={},staff={},rates={},buffers={}
  const append=(before,code)=>((before||'')+code).slice(-reviewSeconds)
  const workers=new Map(s.workers.map(w=>[w.serial,w]))
  function record(o,status,serial,line) {
    if(!o||o.removed) return
    if(line?line.remaining:s.job||departments[o.type]) {
      for(const port of stationBins(s,o,line)) if(port) observe(port.id,port.product,port.qty)
    }
    const worker=workers.get(serial)
    const activity=worker?.agent?.activity
    const absent=!worker||worker.onDuty===false||worker.sick||worker.training
    const away=['talk','smoke','break'].includes(activity)
    const code=workCode(status)
    const actual=code==='m'?'m':absent?'a':away?'p':code
    const key=shiftKey(s,o)
    machines[key]=append(prior?.machines[key],actual)
    if(!worker) return
    const travel=worker.agent&&!atStation(worker.agent)
    staff[serial]=append(prior?.staff[serial],absent?'a':away?'p':travel?'t':activity==='care'?'m':actual)
  }

  // The trend is the number packed per interval. A product switch starts a new series.
  function trend(id,product,total) {
    const old=prior?.rates[id]
    const carry=old?.product===product&&total>=old.total
    const points=carry?old.points.slice(1-reviewSeconds):[]
    if(carry) points.push(total-old.total)
    rates[id]={product,total,points}

    // Keep the whole history for the chart. Only the suffix after a drive change predicts new orders.
    if(carry&&old.current!=null&&old.current+1<points.length) rates[id].current=old.current+1
  }
  const live=s.job&&!s.incident&&!s.strike
  for(const [i,o] of activeMachines(s).entries()) {
    record(o,o.service?'Wartung':live?activeStations(s)[i]?.state:'',s.posts[i])
  }
  const status=cartStatus(s,workers.get(s.posts[2]))
  record(s.cart,!live?'':s.cart.stopped?'Durchgang blockiert':status!=='Bereit'?status:
    s.cart.transit&&s.waiting<bufferLimit(s,'pack')?'Unterwegs':
    mainTransit(s)?'Ausgabe voll':'Wartet auf Teile',s.posts[2])
  for(const [i,o] of mainTables(s).entries()) {
    const worker=workers.get(s.posts[i+3])
    record(o,!live?'':!canPack(s)?'Ausgabe voll':!s.waiting?'Wartet auf Teile':
      worker&&atWork(worker,'pack')?'Läuft':'',s.posts[i+3])
  }
  const lines=new Map(s.lines.map(l=>[l.id,l]))
  for(const o of s.objects) {
    const l=lines.get(o.lineId)
    if(l) {
      const bench=o.type==='bench'
      const serial=l.crew[bench?1:0]
      const w=workers.get(serial)
      const packing=l.remaining&&!s.incident&&!s.strike&&!l.service&&!o.fitting
      const status=!packing?'':!l.packed?'Wartet auf Teile':w?.agent&&atStation(w.agent)?'Läuft':''
      record(o,bench?status:l.state,serial,l)
    } else if(departments[o.type]) record(o,o.service?'Wartung':o.status,o.operator)
  }
  trend(0,dispatchLot(s)?.product??s.product,loadedMain(s)+s.packed+s.lift.load)
  for(const l of s.lines) trend(l.id,l.product,l.done)

  // A transfer can appear at the output, the input and on the desk in the same interval.
  function observe(id,product,qty) {
    if(buffers[id]) return
    const old=prior?.buffers?.[id]
    const samples=old?.product===product?old.samples.slice(1-reviewSeconds):[]
    samples.push(qty)
    buffers[id]={product,samples}
  }
  if(s.job) for(const stage of stageKeys) {
    const product=stage==='pack'||stage==='lift'?dispatchLot(s).product:s.product
    observe(stage,product,stage==='cart'?cartStock(s):queueStock(s,stage))
  }
  s.floorLog={at,machines,staff,rates,buffers,count:Math.min(problemWindow,(prior?.count||0)+1)}
}

function observedStock(s,id,product) {
  const b=s.floorLog?.buffers?.[id]
  if(!b?.samples?.length||b.product!==product) return
  const samples=b.samples
  return {samples,min:Math.min(...samples),max:Math.max(...samples),
    mean:samples.reduce((n,x)=>n+x,0)/samples.length}
}

function validateFloorLog(s) {
  const log=s.floorLog
  if(!log) return
  const rows=(obj,max,valid)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length<=max&&
    Object.entries(obj).every(([key,value])=>/^[\w:-]{1,72}$/.test(key)&&valid(value,key))
  const codes=v=>typeof v==='string'&&v.length<=reviewSeconds&&/^[whbmsiapt]+$/.test(v)
  const rate=v=>v&&Number.isSafeInteger(v.total)&&v.total>=0&&Number.isInteger(v.product)&&!!products[v.product]&&
    !Object.hasOwn(v,'n')&&Array.isArray(v.points)&&v.points.length<=reviewSeconds&&
    (v.current===undefined||Number.isInteger(v.current)&&v.current>=0&&v.current<=v.points.length)&&
    v.points.every(n=>Number.isSafeInteger(n)&&n>=0)
  const buffer=(v,key)=>v&&(v.product===null?/^(part-|input:)/.test(key):Number.isInteger(v.product)&&!!products[v.product])&&
    Array.isArray(v.samples)&&v.samples.length>0&&v.samples.length<=reviewSeconds&&v.samples.every(n=>Number.isSafeInteger(n)&&n>=0)

  // At most two ports per machine plus the four production gates. Older saves have only gate histories.
  if(log.buffers&&!rows(log.buffers,2*810+stageKeys.length,buffer)) delete log.buffers
  if(!Number.isInteger(log.count)||log.count<1||log.count>problemWindow||
    !rows(log.machines,810,codes)||!rows(log.staff,2000,codes)||!rows(log.rates,161,rate)) delete s.floorLog

  // A quiet shift has no incident history to mark an already sampled second.
  if(s.floorLog&&log.at===problemSecond(s.time)) problemSamples.set(s,log.at)
}

function observeProblems(s,observe=true) {
  const now=problemSecond(s.time)
  const prior=s.problemHistory
  const tick=now-(prior?.skipped||0)
  if(prior?.tick===tick||problemSamples.get(s)===now) return
  problemSamples.set(s,now)
  sampleLineMeters(s,now)

  // The desk includes unattended work. Keep it separate from the workers' foreground memories.
  const meters=s.lineMeters
  if(!observe) {
    if(prior) prior.skipped=now-prior.tick
    if(now) {
      const h={tick:now,scenes:meters.scenes}
      observeFloorScenes(s,h)
      if(h.scenes) meters.scenes=h.scenes
    }
    return
  }
  if(meters?.scenes) meters.scenes=meters.scenes.filter(e=>e.end>now-meterWindow)
  logFloorWork(s,now)
  const since=Math.max(0,tick-problemWindow+1)
  const h=prior||{tick,since,rows:[]}
  h.since=Math.max(since,h.since)
  h.tick=tick

  // Trim inactive runs as well, so a resolved problem eventually disappears from the save.
  h.rows=h.rows.filter(row=>row.at(-1)>=since)
  for(const row of h.rows) {
    while(row[2]<since) row.splice(1,2)
    row[1]=Math.max(since,row[1])
  }
  observeFloorScenes(s,h)
  if(h.rows.length>problemRowLimit) {
    h.rows.sort((a,b)=>b.at(-1)-a.at(-1))
    h.rows.length=problemRowLimit
  }
  if(h.rows.length||h.scenes?.length) s.problemHistory=h
  else delete s.problemHistory
}

// Record the same causes for both clocks. Only an attended shift updates the live incident counters.
function observeFloorScenes(s,h,causes) {
  const {tick}=h
  const window=h.rows?problemWindow:meterWindow
  if(h.scenes) {
    if(h.rows) archiveFloorScenes(s,h)
    h.scenes=h.scenes.filter(e=>e.end>tick-window)
  }
  if(s.job||s.freight?.length||s.lines.some(l=>l.remaining)) {
    causes??=problemCauses(s,mainCapacity(s))
    let mainStopped=false
    for(const root of causes.values()) {
      if(root.level!=='fault') continue
      if(root.lines.has(0)) mainStopped=true
      recordFloorScene(s,h,root)
      if(!h.rows) continue
      const row=h.rows.find(r=>r[0]===root.id)
      if(!row) h.rows.push([root.id,tick,tick])
      else if(row.at(-1)===tick-1) row[row.length-1]=tick
      else row.push(tick,tick)
    }
    if(!mainStopped) observeSerialLine(s,h)
  }
  if(h.scenes?.length>problemRowLimit*window) h.scenes=h.scenes.slice(-problemRowLimit*window)
}

// Move expired foreground episodes to the analysis calendar. Employee memory keeps its own clock.
function archiveFloorScenes(s,h) {
  const meters=s.lineMeters,oldest=h.tick-problemWindow,now=h.tick+(h.skipped||0)
  for(const scene of h.scenes) {
    if(scene.end>oldest) continue
    const end=scene.stamp??scene.end
    if(end<=now-meterWindow) continue
    const start=end-(scene.end-scene.start)
    ;(meters.scenes??=[]).push({...scene,start,end,stamp:end})
  }
  const limit=problemRowLimit*meterWindow
  if(meters.scenes?.length>limit) meters.scenes=meters.scenes.sort((a,b)=>a.end-b.end).slice(-limit)
}

// Record what a worker could actually see at the time. A later move must not relocate an old queue.
const reviewSeconds=motionSeconds(MONTH)
function floorKey(s,o) {
  if(typeof o==='string') return o
  if(o===s.cart) return 'cart'
  if(o.fixture) return 'table:'+o.fixture
  if(o.lineId) return 'line:'+o.lineId+':'+o.type
  if(isFinisher(o.type)) return 'asset:'+o.assetId
  return departments[o.type]?'part:'+o.type:'press:'+s.presses.indexOf(o)
}

// A healthy machine can still set the pace. Count only observed starvation or a blocked output,
// never a scheduled hold, a pause, or the normal difference between two utilisation gauges.
function observeSerialLine(s,h) {
  if(!s.job||s.finishRun||!finishingLine(s)||holdRelease(s)) return
  const [a,b]=s.presses
  const trace=(target,places)=>recordFloorScene(s,h,{id:floorKey(s,target),target,kind:'pace',stage:'feed',
    product:s.product,effects:new Map(places)})
  if(a.state==='Ausgabe voll'&&b.state==='Läuft') trace(b,[[a,'back']])
  else if(b.state==='Wartet auf Teile'&&!b.buffer&&!mainTransit(s)&&!s.waiting) {
    if(a.state==='Läuft') trace(a,[[b,'waiting']])
    if(a.state==='Wartet auf Lager'&&s.stock[s.product]>0) trace('warehouse',[[a,'waiting'],[b,'waiting']])
  }
}

function recordFloorScene(s,h,r) {
  const door=r.target==='cart'&&s.chatting&&s.cart.stopped
  const cause=door?'door':r.target?.status==='Wartung'?'service':r.kind
  const places=[]
  function mark(key,role,point) {
    const [x,y]=point
    const place=[floorKey(s,key),role,Math.round(x*10)/10,Math.round(y*10)/10]
    if(departments[key?.type]&&key.assetId) place.push(key.assetId)
    places.push(place)
  }
  mark(r.target,'cause',r.target==='warehouse'?stockPallet(stockArea(s),0):problemPoint(s,r))
  for(const [key,role] of r.effects) mark(key,role,problemPoint(s,{target:key}))

  // Merge uninterrupted episodes with identical witnesses. The displayed locations belong to one instant.
  paceHistory.delete(h)
  const scenes=h.scenes??=[]
  const lines=[...(r.lines||[0])].sort((a,b)=>a-b)
  const stamp=h.tick+(h.skipped||0)
  const last=scenes.findLast(e=>e.end>=h.tick-1&&e.id===r.id&&e.product===r.product&&String(e.lines)===String(lines))
  if(last&&last.end===h.tick-1&&last.stamp===stamp-1&&last.cause===cause&&last.stage===r.stage&&last.places.length===places.length&&
    places.every(([key,role,,,asset],i)=>key===last.places[i][0]&&role===last.places[i][1]&&asset===last.places[i][4])) {
    last.end=h.tick
    last.stamp=stamp
    return
  }
  const post=r.stage==='cart'?2:r.stage==='pack'?3:r.stage==='lift'?7:r.target===s.presses[1]?1:0
  const witness=r.target?.operator??s.posts[post]
  scenes.push({start:h.tick,end:h.tick,stamp,id:r.id,stage:r.stage,cause,product:r.product,places,witness,lines})
}

// Ignore optional, damaged observations without discarding the factory or its live fault history.
function validFloorScenes(scenes,tick,now,window=problemWindow) {
  const key=k=>typeof k==='string'&&/^[a-zA-Z0-9:-]{1,60}$/.test(k)
  const coordinate=x=>Number.isFinite(x)&&Math.abs(x)<1000
  return Array.isArray(scenes)&&scenes.length<=problemRowLimit*window&&scenes.every(e=>
    e&&(e.witness==null||Number.isSafeInteger(e.witness))&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.start<=e.end&&
    e.end<=tick&&e.end>tick-window&&(e.stamp===undefined||
      Number.isSafeInteger(e.stamp)&&e.stamp>=e.end&&e.stamp<=now)&&
    (e.lines===undefined||Array.isArray(e.lines)&&e.lines.length<=161&&e.lines.every(id=>Number.isSafeInteger(id)&&id>=0))&&key(e.id)&&key(e.cause)&&(e.stage===undefined||key(e.stage))&&Number.isInteger(e.product)&&
    e.product>=0&&e.product<products.length&&Array.isArray(e.places)&&e.places.length&&e.places.length<=80&&
    e.places.every((p,i)=>Array.isArray(p)&&key(p[0])&&(i?['waiting','back'].includes(p[1]):p[1]==='cause')&&
      coordinate(p[2])&&coordinate(p[3])&&(p[4]===undefined||Number.isSafeInteger(p[4])&&p[4]>0)))
}

// Group by cause, not by idle station. Keep the most revealing single moment for the floor illustration.
function sceneIncludes(e,line) {
  return line==null||line===-1||(e.lines?e.lines.includes(line):e.id.startsWith('line:')?+e.id.split(':')[1]===line:line===0)
}

function floorReview(s,target,mainOnly=false,days=MONTH,line=mainOnly?0:-1,{includes,background=false,calendar=false}={}) {
  const h=s.problemHistory
  const scenes=background?[...h?.scenes||[],...s.lineMeters?.scenes||[]]:h?.scenes
  if(!scenes?.length) return []
  const focus=target&&floorKey(s,target)
  const rows=new Map()
  const dated=background||calendar
  const now=dated?problemSecond(s.time):h.tick
  const since=now-days*secondsPerDay+1

  // Older saves have no calendar stamp. Use the same clock for coverage, location and ranking.
  const observed=e=>dated?e.stamp??e.end:e.end
  for(const e of scenes) {
    const end=observed(e)
    if(end<since||end>now||!sceneIncludes(e,line)||includes&&!includes(e)) continue
    const role=focus?e.places.find(p=>p[0]===focus)?.[1]:'cause'
    if(!role) continue
    const key=e.id+'/'+e.cause+'/'+e.product
    let row=rows.get(key)
    if(!row) {
      row={key,role,scene:e,days:Array(days).fill(0),time:0}
      rows.set(key,row)
    }
    const start=Math.max(since,end-(e.end-e.start))
    for(let i=start;i<=end;i++) row.days[days-1-Math.floor((now-i)/secondsPerDay)]++
    row.time+=end-start+1

    // The production desk intersects the original intervals with physical buffer samples.
    if(background) (row.intervals??=[]).push({start,end,scene:e})
    const detail=e.places.length-row.scene.places.length
    if(detail>0||detail===0&&end>=observed(row.scene)) row.scene=e
  }

  // A single short handover between healthy machines is routine.
  return [...rows.values()].filter(r=>r.scene.cause!=='pace'||r.time>=6)
    .sort((a,b)=>b.time-a.time||observed(b.scene)-observed(a.scene))
}

function problemTiming(s,r) {
  const h=s.problemHistory
  const row=h?.rows.find(row=>row[0]===r.id)
  r.age=r.repeats=r.waitingShare=0
  if(!row||r.level!=='fault') return
  const active=row.at(-1)===h.tick
  if(active) r.age=h.tick-row.at(-2)
  r.repeats=(row.length-1)/2-Number(active)
  let seconds=0
  for(let i=1;i<row.length;i+=2) seconds+=row[i+1]-row[i]+1
  r.waitingShare=seconds/(h.tick-h.since+1)
}

// Give every physical cause a world anchor. A moved machine, receiving ramp or passage
// must stay selectable even while the old drawing is outside the viewport.
function problemPoint(s,r) {
  const key=r.target
  if(r.blockage) return r.blockage
  if(typeof key==='object') return equipmentPoint(key)
  if(key==='cart') {
    if(s.cart.stopped&&s.chatting) return [wallX+.5,5.5,.25]
    if(s.cart.stopped&&!s.doors.size&&!s.gaps?.length) return [wallX+.5,s.cart.y+.5,.25]
    return cartPoint(s,.4)
  }
  if(key==='pack') return equipmentPoint(s.fittings[1])
  if(key==='lift') {
    const {x,y}=liftPosition(s)
    return [x,y,.45]
  }
  if(key.startsWith('stock:')) {
    if(r.kind==='resupply') return r.consumer?equipmentPoint(r.consumer):stockPallet(stockArea(s),0)
    if(r.incoming?.source==='Güterzug') return [railStop,railY,1]
    return receivingBay(blankTruck(s,r.product)?.dock??s.unloadAt,s)
  }
  if(s.finishRun&&!activeFinisher(s)) return [...(s.finishRun.pickup||stockPoint(s)),.4]
  return equipmentPoint(activeFinisher(s)||s.presses[0])
}

// Count an employee only once, even when the same component is missing on several lines.
function problemPeople(s,r) {
  const stations=r.stations=new Set()
  const workers=r.workers=new Set()
  const worker=serial=>{
    if(serial!=null) workers.add(serial)
  }
  function occupied(o) {
    if(o==='cart') {
      worker(s.posts[2])
      for(const w of s.workers) if(w.lineId===0&&w.station===2) worker(w.serial)
    }
    else if(o==='lift') {
      worker(s.posts[6])
      worker(s.posts[7])
    } else if(o==='pack') {
      mainTables(s).forEach(occupied)
      for(const bench of s.objects) {
        if(bench.relief&&bench.type==='bench'&&!bench.lineId) {
          stations.add(bench)
          if(typeof reliefOperator==='function') worker(reliefOperator(s,bench)?.worker?.serial)
        }
      }
    } else if(o==='plant'||o==='feed') activeMachines(s).forEach(occupied)
    else if(typeof o==='object') {
      stations.add(o)

      // Count only drivers feeding this machine, including a floater called from another line.
      const to=departments[o.type]?-cell(o.x,o.y):o.lineId??0
      if(o.type!=='bench') for(const w of s.workers) if(w.agent?.partTo===to) worker(w.serial)
      if(o.lineId) {
        const line=s.lines.find(l=>l.id===o.lineId)
        worker(line.crew[o.type==='bench'?1:0])
        if(r.stage==='cart'||!line.transit&&!line.parts||o.type==='bench'&&line.packed) {
          worker(line.crew[2])
          for(const w of s.workers) if(w.lineId===line.id&&w.station===2) worker(w.serial)
        }
      } else if(isFinisher(o.type)) {
        worker(s.posts[0])
        worker(s.posts[1])
      } else if(o.fixture) worker(s.posts[o.fixture+2])
      else if(o.type) worker(o.operator)
      else worker(s.posts[s.presses.indexOf(o)])
    }
  }
  occupied(r.target)
  for(const key of r.effects.keys()) occupied(key)
  r.affected=stations.size+workers.size
}

function mainCapacity(s) {
  const capacity=stageCapacity(s,s.product)
  if(s.packSpeed!=null) capacity.pack=MONTH*packingRate(s)
  return capacity
}

function problemRates(s,line,main) {
  if(!line) return {capacity:main,steps:stageKeys}
  const [operator,packer]=line.crew.map(n=>s.workers.find(w=>w.serial===n))
  const capacity={feed:operator?MONTH*lineAdvance(s,line,operator):0,pack:packer?MONTH*linePackingRate(s,packer,lineBench(s,line.id)):0}
  capacity.cart=sideCartRate(s,line)
  return {capacity,steps:['feed','cart','pack']}
}

function problemReport(s,primary,capacity,steps,line) {
  const rates={...capacity}
  if(primary&&!['busy','overload'].includes(primary.kind)) rates[primary.stage]=0
  const pace=Math.min(...steps.map(k=>rates[k]))
  const ratio=(line||s.job)&&capacity.feed>0?pace/capacity.feed:0
  return {primary,capacity,rates,steps,line,ratio}
}

// Compare the constrained rate with the next slowest step. Never count the same lost unit twice.
function constraintImpact(s,{primary,capacity,rates,steps,line}) {
  const lot=line||s.job
  if(!primary||!lot?.qty||lot.internal||primary.level!=='fault') return

  // Only project a throughput loss for a production stage with outstanding work.
  if(primary.handover?.node==='ship'||['unload','resupply'].includes(primary.kind)||!steps.includes(primary.stage)) return
  const {stage,kind,incoming}=primary
  if(kind==='delivery'&&!incoming) return
  const other=Math.min(...steps.filter(k=>k!==stage).map(k=>capacity[k]))
  const restored=kind==='busy'||kind==='overload'||!capacity[stage]?other:Math.min(other,capacity[stage])

  // An inbound delivery ends the loss once its material reaches production.
  const fraction=incoming?Math.min(1,supplyReadyIn(incoming)/motionSeconds(MONTH)):1
  const remaining=line?line.remaining:lot.qty-packedOnLine(s,lot)
  const gap=Math.max(0,Math.min(remaining,Math.round((restored-rates[stage])*fraction)))
  if(!gap) return {gap,profit:0}
  const net=lot.estimate?lot.estimate.income-lot.estimate.cost:!line?orderCost(s,lot).net:null
  return {gap,profit:net===null?null:Math.max(0,net)*gap/lot.qty}
}

// Quote each affected order independently. Only the leading cause for a lot can own its losses.
function rankProblems(s,causes,main) {
  const ranked=[...causes.values()],quotes=new Map()
  const byLine=new Map()
  const severity={stop:18,repair:17,staff:16,road:12,traffic:11,out:10,overload:7,busy:5}
  for(const root of ranked) {
    if(root.part) root.demand=partCommitments(s,root.part)
    problemTiming(s,root)
    problemPeople(s,root)
    root.point=problemPoint(s,root)
    root.deadline=null
    const impacts=new Map()
    let score=0
    for(const lot of root.orders) {
      const line=lot===s.job?undefined:lot
      if(!byLine.has(line)) byLine.set(line,problemRates(s,line,main))
      const {capacity,steps}=byLine.get(line)
      if(!root.capacity) {
        root.capacity=capacity
        root.steps=steps
        root.line=line
      }
      const deadline=!lot.spot&&lot.due!=null?motionSeconds((lot.due+1)*MONTH-s.time):null
      if(deadline!==null) root.deadline=Math.min(deadline,root.deadline??Infinity)
      const quote=constraintImpact(s,problemReport(s,root,capacity,steps,line))
      if(!quote) continue
      impacts.set(lot,quote)
      const urgent=deadline!==null&&deadline<=motionSeconds(MONTH)
      score+=(Math.log1p(quote.gap)*3+Math.log1p(quote.profit??0)*2+Number(urgent)*8)
    }
    quotes.set(root,impacts)
    root.usage=typeof root.target==='object'?utilization(root.target):stageUsage(s,root.stage)
    if(root.handover?.stock) {
      root.stock=loadingUnits(s)
      root.limit=loadingLimit(s,liftModel(s),liftCargoLot(s))
    } else if(root.target==='stock:'+root.product) {
      root.stock=s.stock[root.product]
      root.limit=storage(s).capacity
    } else {
      const queue=root.part?'part-'+root.part:root.line?'line-'+root.line.id:root.stage
      root.stock=queueStock(s,queue)
      root.limit=bufferLimit(s,queue)
    }

    root.score=score+(severity[root.kind]??8)+Math.min(15,root.affected)+
      Math.min(12,root.age/3)+Math.min(6,root.repeats)+4*root.waitingShare
  }

  // A prospective risk cannot bury an existing stoppage.
  const priority={fault:0,risk:1,opportunity:2}
  ranked.sort((a,b)=>priority[a.level]-priority[b.level]||b.score-a.score||a.id.localeCompare(b.id))
  const counted=new Set()
  for(const root of ranked) {
    for(const [lot,estimate] of quotes.get(root)) {
      if(counted.has(lot)) continue
      if(estimate.gap>0) counted.add(lot)
      const total=root.impact??={gap:0,profit:0}
      total.gap+=estimate.gap
      total.profit=total.profit===null||estimate.profit===null?null:total.profit+estimate.profit
    }
  }
  return ranked
}

// Waiting for an already active handover can cost time without requiring an intervention.
function actionableFault(root) {
  return root.level==='fault'&&root.kind!=='service'&&(root.kind!=='resupply'||
    ['Wartet auf freien Weg','Fahrer fehlt','Lager · unbesetzt'].includes(root.reason))
}

function productionDiagnosis(s) {
  const main=mainCapacity(s)
  const causes=problemCauses(s,main)
  const ranked=rankProblems(s,new Map([...causes].filter(([,root])=>root.kind!=='service')),main)

  // Existing staff briefings and the production strip only describe current stoppages.
  let primary=ranked.find(actionableFault)
  if(primary?.kind==='overload') primary={...primary,kind:'busy'}
  if(primary?.kind==='traffic') primary={...primary,kind:'road'}
  const line=primary?primary.line:!s.job?s.lines.find(l=>l.remaining):undefined
  const {capacity,steps}=primary||problemRates(s,line,main)
  return {...problemReport(s,primary,capacity,steps,line),causes,ranked}
}
