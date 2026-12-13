'use strict'

// A supply, station or route is a cause. Blocked outputs and empty inputs are consequences.
function productionDiagnosis(s) {
  const causes=new Map()
  const capacity=stageCapacity(s,s.product)
  if(s.packSpeed!=null) capacity.pack=MONTH*packingRate(s)
  const working=s.job&&s.presses.some(p=>p.made<s.job.qty)
  const add=(key,stage,reason,kind,target,product=s.product)=>{
    if(!causes.has(key)) causes.set(key,{key,stage,reason,kind,target,product,effects:new Map(),lines:new Set()})
    return causes.get(key)
  }
  const station=(o,stage,reason,kind)=>add(o,stage,reason,kind,o)
  const missing=id=>{
    const incoming=nextSupply(s,id)
    const issue=s.receipt?.product===id?'Material einlagern':supplyIssue(s,id)
    const reason=issue||(incoming?'Wartet auf Lieferung':'Material fehlt')
    const root=add('stock:'+id,'feed',reason,incoming?'delivery':'material','stock:'+id,id)
    root.incoming=incoming
    return root
  }

  // Follow an empty component bin backwards to its first deficient supplier.
  const partCause=(type,id)=>{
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
      const root=add('part:'+type,'feed',reason,source?.health<=0?'repair':'material',source||'stock:'+id,id)
      root.part=type
      for(const o of s.objects) if(o!==source&&seen.has(o.type)&&o.status?.startsWith('Fehlt · ')) root.effects.set(o,'waiting')
      return root
    }
  }

  // Do not attribute an empty downstream buffer to a supplier if another station can still feed it.
  function mainCause() {
    if(!s.job) return
    if(s.incident||s.strike) return station('plant','feed',s.incident?.kind||'Streik','stop')
    const transfer=blockedTransfer(s)
    if(transfer) {
      const [stage,reason]=transfer
      if(reason==='Packtisch voll'&&capacity.pack>0) return station(stage,stage,reason,'busy')
      const kind=reason==='Abholung fehlt'||reason==='Packtisch voll'?'out':
        reason==='Durchgang blockiert'||reason==='Wartet auf freien Weg'?'road':'staff'
      return station(stage,stage,reason,kind)
    }
    if(!working) return
    if(dockMissing(s,s.product)) return station('feed','feed','Baudock fehlt','stop')
    for(const [i,p] of s.presses.entries()) {
      if(p.made>=s.job.qty) continue

      // An unaffordable purchase can hide a blocked supplier inside our own hall.
      if(p.state.startsWith('Fehlt · ')||p.state==='Zulieferer wartet auf Geld') {
        const missing=missingParts(s,s.product,0)
        const part=p.state.startsWith('Fehlt · ')?missing[0]:missing.find(type=>{
          const local=s.objects.filter(o=>o.type===type)
          return local.length&&local.every(o=>o.status&&o.status!=='Läuft')
        })
        if(part) return partCause(part,s.product)
      }
      const reason=pressStop(s,p,i)
      if(!reason) continue
      const kind=p.health<=0||p.service?'repair':reason.includes('Weg')||reason.includes('Zugang')?'road':
        s.posts[i]===null||reason.endsWith('unbesetzt')?'staff':'stop'
      return station(p,'feed',reason,kind)
    }
    if(!s.feeder.qty&&!availableBlanks(s,s.product)&&s.presses.some(p=>p.made<s.job.qty&&
      (p.state==='Material fehlt'||p.state==='Wartet auf Lager'))) return missing(s.product)

    // Normal batch collection, deliberate JIT holds and an idle shift are not faults.
    const queued={
      feed:s.presses.some(p=>p.state==='Läuft'&&utilization(p)>=90),
      cart:s.presses.some((p,i)=>(i||!p.operation)&&p.state==='Ausgabe voll')&&s.waiting<2,
      pack:s.waiting>=Math.ceil(bufferLimit(s,'pack')/2)&&s.packSpeed>0,
      lift:s.atLift>=12
    }
    const slowest=stageKeys.reduce((a,b)=>capacity[b]<capacity[a]?b:a)
    if(queued[slowest]&&stageUsage(s,slowest)>=75) return station(slowest,slowest,stages[slowest].name,'busy')
  }

  const main=mainCause()
  if(main) {
    main.lines.add(0)
    const effect=(o,role)=>{
      if(o===main.target) return
      if(o==='pack') for(const table of mainTables(s)) main.effects.set(table,role)
      else main.effects.set(o,role)
    }
    for(const p of s.presses) {
      if(p.removed||p.made>=s.job.qty) continue
      if(main.stage==='feed'&&main.target!=='feed'&&p.state!=='Läuft') effect(p,p.state==='Ausgabe voll'?'back':'waiting')
      if(main.stage!=='feed'&&p.state==='Ausgabe voll') effect(p,'back')
    }
    if(main.stage==='feed'&&!s.cart.load&&!s.cart.next) effect('cart','waiting')
    if(main.stage==='pack'&&s.cart.load&&s.waiting>=bufferLimit(s,'pack')) effect('cart','back')
    if(main.stage==='lift'&&!canPack(s)) {
      effect('pack','back')
      if(s.cart.load&&s.waiting>=bufferLimit(s,'pack')) effect('cart','back')
    }
    if(['feed','cart'].includes(main.stage)&&!s.waiting) effect('pack','waiting')
    if(main.stage!=='lift'&&!s.packed&&!s.lift.load&&!s.waiting) effect('lift','waiting')
  }

  // Different lines can share one delayed delivery. Count each affected workstation only once.
  for(const l of s.lines) {
    if(!l.remaining) continue
    const press=s.objects.find(o=>o.lineId===l.id&&o.type==='press')
    const bench=s.objects.find(o=>o.lineId===l.id&&o.type==='bench')
    if(!press||!bench) continue
    let root
    if(s.incident||s.strike) root=add('plant','feed',s.incident?.kind||'Streik','stop','plant',l.product)
    else if(l.state==='Material fehlt') root=missing(l.product)
    else if(l.state?.startsWith('Fehlt · ')) root=partCause(missingParts(s,l.product,l.id)[0],l.product)
    else if(['Zugang fehlt','Wartet auf freien Weg','Personal fehlt','Defekt','Wartung','Baudock fehlt','Abgase'].includes(l.state)) {
      const kind=l.state==='Personal fehlt'?'staff':l.service||press.health<=0?'repair':l.state==='Baudock fehlt'||l.state==='Abgase'?'stop':'road'
      root=add(press,'feed',l.state,kind,press,l.product)
    } else if(l.parts>=6&&l.packed&&utilization(bench)>=85) root=add(bench,'pack','Packtisch','busy',bench,l.product)
    if(!root) continue
    root.lines.add(l.id)
    if(root.target!==press) root.effects.set(press,root.target===bench?'back':'waiting')
    if(!l.packed&&!l.parts&&!l.transit) root.effects.set(bench,'waiting')
  }
  const primary=[...causes.values()].sort((a,b)=>b.lines.size-a.lines.size||
    Number(a.kind==='busy')-Number(b.kind==='busy')||b.effects.size-a.effects.size)[0]
  // Quote the affected line, even when the main contract is idle or running independently.
  const useMain=primary?primary.lines.has(0):!!s.job
  const line=!useMain&&s.lines.find(l=>primary?primary.lines.has(l.id):l.remaining)
  if(line) {
    const [operator,packer]=line.crew.map(n=>s.workers.find(w=>w.serial===n))
    const local={feed:operator?MONTH*lineAdvance(s,line,operator):0,pack:packer?MONTH*linePackingRate(s,packer):0}
    return report(local,['feed','pack'],line)
  }
  return report(capacity,stageKeys)

  function report(capacity,steps,line) {
    const rates={...capacity}
    if(primary&&primary.kind!=='busy') rates[primary.stage]=0
    const pace=Math.min(...steps.map(k=>rates[k]))
    const ratio=(line||s.job)&&capacity.feed>0?pace/capacity.feed:0
    return {primary,capacity,rates,causes,steps,line,ratio}
  }
}

// Compare the constrained rate with the next slowest step. Never count the same lost unit twice.
function constraintImpact(s,{primary,capacity,rates,steps,line}) {
  const lot=line||s.job
  if(!primary||!lot?.qty||lot.internal) return
  const {stage,kind,incoming}=primary
  const other=Math.min(...steps.filter(k=>k!==stage).map(k=>capacity[k]))
  const restored=kind==='busy'||!capacity[stage]?other:Math.min(other,capacity[stage])

  // An inbound truck will clear its own delay. The estimate ends at arrival or the end of the lot.
  const fraction=incoming?Math.min(1,incoming.left/motionSeconds(MONTH)):1
  const remaining=line?line.remaining:s.job.qty-s.delivered-s.lift.load-s.packed
  const gap=Math.max(0,Math.min(remaining,Math.round((restored-rates[stage])*fraction)))
  if(!gap) return {gap,profit:0}
  const net=lot.estimate?lot.estimate.income-lot.estimate.cost:!line?orderCost(s,lot).net:null
  return {gap,profit:net===null?null:Math.max(0,net)*gap/lot.qty}
}
