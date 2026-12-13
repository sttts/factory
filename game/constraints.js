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
      const owned=blanks[id]??unassigned(s,'blank',id,s.stock[id])+inbound(s,0,id)+(s.purchase?.product===id?s.purchase.qty:0)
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
  for(const l of s.lines) request(l,l.remaining-l.parts-l.packed-(l.transit||0),l.id)
  for(const lot of s.orderQueue) request(lot,lot.qty)
  return {orders,needed,capacity,staffed}
}

// A supply, station or route is a cause. Blocked outputs and empty inputs are consequences.
function problemCauses(s,capacity) {
  const causes=new Map()
  const steps=activeStations(s),machine=activeFinisher(s)

  // Both jobs on one finishing cell share the same cause, map marker and repair bill.
  const physical=p=>s.finishRun?machine||'feed':p
  const add=(line,key,stage,reason,kind,target=key,level='fault')=>{
    let root=causes.get(key)
    if(!root) {
      const product=line?.product??s.product
      const id=typeof key==='string'?key:key.lineId?'line:'+key.lineId+':'+key.type:
        isFinisher(key.type)?'asset:'+key.assetId:'press:'+s.presses.indexOf(key)
      root={id,key,stage,reason,kind,target,product,level,effects:new Map(),lines:new Set(),orders:new Set()}
      causes.set(key,root)
    }
    root.lines.add(line?.id||0)
    root.orders.add(line||s.job)
    return root
  }

  // All consumers draw from the same bin, no matter which carrier is due first.
  const missing=line=>{
    const id=line?.product??s.product
    const incoming=nextSupply(s,id)
    const substitute=rawSlots[id]
    if(!incoming&&s.receipt?.product!==id&&substitute&&s.objects.some(o=>o.type===substitute)) return partCause(substitute,line)
    const issue=s.receipt?.product===id?'Material einlagern':supplyIssue(s,id)
    const reason=issue||(incoming?'Wartet auf Lieferung':'Material fehlt')
    const root=add(line,'stock:'+id,'feed',reason,incoming?'delivery':'material')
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
      const reason=source&&source.status!=='Läuft'&&source.status||'Fehlt · '+departments[type][3]
      const kind=source?.health<=0?'repair':reason==='Wartet auf freien Weg'||reason==='Zugang fehlt'?'road':'material'
      const root=add(line,'part:'+type,'feed',reason,kind,source||'stock:'+(line?.product??s.product))
      root.part=type
      for(const o of s.objects) if(o!==source&&seen.has(o.type)&&o.status?.startsWith('Fehlt · ')) root.effects.set(o,'waiting')
      return root
    }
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
    const transfer=blockedTransfer(s)
    if(transfer) {
      const [stage,reason]=transfer
      if(reason==='Packtisch voll'&&capacity.pack>0) return packing(reason)
      const kind=reason==='Abholung fehlt'||reason==='Packtisch voll'?'out':
        reason==='Durchgang blockiert'||reason==='Wartet auf freien Weg'?'road':'staff'
      return add(null,stage,stage,reason,kind)
    }
    if(holdRelease(s)) return
    const queued={
      cart:steps.some((p,i)=>(i||!p.operation)&&p.state==='Ausgabe voll')&&s.waiting<2,
      pack:s.waiting>=Math.ceil(bufferLimit(s,'pack')/2)&&s.packSpeed>0,
      lift:s.atLift>=12
    }
    const slowest=stageKeys.reduce((a,b)=>capacity[b]<capacity[a]?b:a)
    if(queued[slowest]&&stageUsage(s,slowest)>=75) {
      const reason=stages[slowest].name
      return slowest==='pack'?packing(reason):add(null,slowest,slowest,reason,'busy')
    }
  }

  function packing(reason) {
    const lone=!!employee(s,3)!==!!employee(s,4)
    return add(null,'pack','pack',reason,lone?'overload':'busy')
  }

  function pressCause(p,i) {
    if(p.made>=s.job.qty||p.buildUntil>s.time||p.service||p.state==='Wartet auf Freigabe') return
    const target=physical(p)
    const blockage=blockedWorker(null,i)
    if(blockage) {
      add(null,target,'feed','Wartet auf freien Weg','traffic').blockage=blockage
      return
    }

    // An unaffordable purchase can hide a blocked supplier inside our own hall.
    if(p.state.startsWith('Fehlt · ')||p.state==='Zulieferer wartet auf Geld') {
      const parts=missingParts(s,s.product,0)
      const part=p.state.startsWith('Fehlt · ')?parts[0]:parts.find(type=>{
        const local=s.objects.filter(o=>o.type===type)
        return local.length&&local.every(o=>o.status&&o.status!=='Läuft')
      })
      if(part) return partCause(part)
    }
    const reason=pressStop(s,p,i)
    if(reason) {
      if(reason.endsWith('Pause')||reason.endsWith('Schichtfrei')) return
      if(reason==='Lager · unbesetzt') return add(null,'feed','feed',reason,'staff')
      const kind=p.health<=0||p.removed?'repair':reason.includes('Weg')||reason.includes('Zugang')?'road':
        s.posts[i]===null||reason.endsWith('unbesetzt')?'staff':'stop'
      return add(null,target,'feed',reason,kind)
    }
    if((p.state==='Material fehlt'||p.state==='Wartet auf Lager')&&!s.feeder.qty&&!availableInputs(s,s.product)) return missing()
    if(!s.finishRun&&p.health<25) return add(null,p,'feed','Wartung nötig','wear',p,'risk')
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
      if(s.lift.blocked&&!causes.has('lift')) add(null,'lift','lift','Wartet auf freien Weg','road')
      if(!blocked) {
        for(const [i,p] of steps.entries()) pressCause(p,i)
        if(machine?.health<25) add(null,machine,'feed','Wartung nötig','wear',machine,'risk')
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
      if(root.stage==='feed'&&!s.cart.load&&!s.cart.next) effect('cart','waiting')
      if(root.stage==='pack'&&s.cart.load&&s.waiting>=bufferLimit(s,'pack')) effect('cart','back')
      if(root.stage==='lift'&&!canPack(s)) {
        effect('pack','back')
        if(s.cart.load&&s.waiting>=bufferLimit(s,'pack')) effect('cart','back')
      }
      if(['feed','cart'].includes(root.stage)&&!s.waiting) effect('pack','waiting')
      if(root.stage!=='lift'&&!s.packed&&!s.lift.load&&!s.waiting) effect('lift','waiting')
    }
  }

  mainLine()

  // Different lines can share one delayed delivery. Count each affected workstation only once.
  for(const l of s.lines) {
    if(!l.remaining||l.service||l.buildUntil>s.time||l.state==='Wartet auf Freigabe') continue
    const press=lineMachine(s,l.id)
    const bench=s.objects.find(o=>o.lineId===l.id&&o.type==='bench')
    if(!press||!bench) continue
    let root
    if(s.incident||s.strike) root=add(l,'plant','feed',s.incident?.kind||'Streik','stop')
    else if(l.state==='Material fehlt') root=missing(l)
    else if(l.state?.startsWith('Fehlt · ')) root=partCause(missingParts(s,l.product,l.id)[0],l)
    else if(['Zugang fehlt','Wartet auf freien Weg','Personal fehlt','Defekt','Baudock fehlt','Abgase'].includes(l.state)) {
      const kind=l.state==='Personal fehlt'?'staff':press.health<=0?'repair':l.state==='Baudock fehlt'||l.state==='Abgase'?'stop':'road'
      root=add(l,press,'feed',l.state,kind)
    } else if(l.parts>=6&&l.packed&&utilization(bench)>=85) root=add(l,bench,'pack','Packtisch','busy')
    if(!root) {
      const blockage=blockedWorker(l,0)||blockedWorker(l,2)
      if(blockage) {
        root=add(l,press,'feed','Wartet auf freien Weg','traffic')
        root.blockage=blockage
      } else if(press.health<25) add(l,press,'feed','Wartung nötig','wear',press,'risk')
    }
    if(!root) continue
    if(root.target!==press) root.effects.set(press,root.target===bench?'back':'waiting')
    if(!l.packed&&!l.parts&&!l.transit) root.effects.set(bench,'waiting')
  }

  // Compare all scheduled loads with the combined demand on this material, once per delivery stream.
  if(!s.incident&&!s.strike&&(s.purchase||s.rail?.train||s.network.trips.length)) {
    const ids=new Set()
    if(s.purchase) ids.add(s.purchase.product)
    if(s.rail?.train) ids.add(s.rail.train.product)
    for(const t of s.network.trips) if(!t.returning&&t.to===0) ids.add(t.material)
    for(const id of ids) {
      const key='stock:'+id
      if(causes.has(key)) continue
      const gap=supplyGap(stockForecast(s,id),incomingSupplies(s,id))
      if(!gap) continue
      const risk=line=>Object.assign(add(line,key,'feed','Wartet auf Lieferung','delivery',key,'risk'),gap)
      if(s.job?.product===id&&steps.some(p=>p.made<s.job.qty)&&!holdRelease(s)) risk()
      for(const l of s.lines) if(l.product===id&&l.remaining>l.parts+l.packed+(l.transit||0)&&l.state!=='Wartet auf Freigabe') risk(l)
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
    !Array.isArray(rows)||!rows.length||rows.length>problemRowLimit) return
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
  return skipped?{tick,since,rows,skipped}:{tick,since,rows}
}

function observeProblems(s,observe=true) {
  const now=problemSecond(s.time)
  const prior=s.problemHistory
  const tick=now-(prior?.skipped||0)
  if(prior?.tick===tick||problemSamples.get(s)===now) return
  problemSamples.set(s,now)

  // Optional background playback can move the simulation clock without adding observation time.
  if(!observe) {
    if(prior) prior.skipped=now-prior.tick
    return
  }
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
  if(s.job||s.lines.some(l=>l.remaining)) {
    const causes=problemCauses(s,mainCapacity(s))
    for(const root of causes.values()) {
      if(root.level!=='fault') continue
      const row=h.rows.find(r=>r[0]===root.id)
      if(!row) h.rows.push([root.id,tick,tick])
      else if(row.at(-1)===tick-1) row[row.length-1]=tick
      else row.push(tick,tick)
    }
  }
  if(h.rows.length>problemRowLimit) {
    h.rows.sort((a,b)=>b.at(-1)-a.at(-1))
    h.rows.length=problemRowLimit
  }
  if(h.rows.length) s.problemHistory=h
  else delete s.problemHistory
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
    return [s.cart.x+.5,s.cart.y+.5,.4]
  }
  if(key==='pack') return equipmentPoint(s.fittings[1])
  if(key==='lift') {
    const {x,y}=liftPosition(s)
    return [x,y,.45]
  }
  if(key.startsWith('stock:')) {
    if(r.incoming?.source==='Güterzug') return [railStop,railY,1]
    return receivingBay(s.purchase?.product===r.product?s.purchase.dock:s.unloadAt,s)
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
    if(o==='cart') worker(s.posts[2])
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
      if(o.lineId) {
        const line=s.lines.find(l=>l.id===o.lineId)
        worker(line.crew[o.type==='bench'?1:0])
        if(!line.transit&&!line.parts||o.type==='bench'&&line.packed) worker(line.crew[2])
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
  return {capacity,steps:['feed','pack']}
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
  const {stage,kind,incoming}=primary
  const other=Math.min(...steps.filter(k=>k!==stage).map(k=>capacity[k]))
  const restored=kind==='busy'||kind==='overload'||!capacity[stage]?other:Math.min(other,capacity[stage])

  // An inbound truck will clear its own delay. The estimate ends at arrival or the end of the lot.
  const fraction=incoming?Math.min(1,incoming.left/motionSeconds(MONTH)):1
  const remaining=line?line.remaining:s.job.qty-s.delivered-s.lift.load-s.packed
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
    if(root.key==='stock:'+root.product) {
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

function productionDiagnosis(s) {
  const main=mainCapacity(s)
  const causes=problemCauses(s,main)
  const ranked=rankProblems(s,causes,main)

  // Existing staff briefings and the production strip only describe current stoppages.
  let primary=ranked.find(r=>r.level==='fault')
  if(primary?.kind==='overload') primary={...primary,kind:'busy'}
  if(primary?.kind==='traffic') primary={...primary,kind:'road'}
  const line=primary?primary.line:!s.job?s.lines.find(l=>l.remaining):undefined
  const {capacity,steps}=primary||problemRates(s,line,main)
  return {...problemReport(s,primary,capacity,steps,line),causes,ranked}
}
