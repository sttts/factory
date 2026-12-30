'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const shop=`
  const s=startShift()
  function extra(i) {
    const press=footprint('press',i*2,1,0),bench=footprint('bench',i*2,8,0)
    s.objects.push(press,bench)
    commission(s,press,bench)
    const staff=Array.from({length:3},()=>candidate(s))
    s.workers.push(...staff)
    const line=Object.assign(s.lines.at(-1),{remaining:20,qty:20,due:3,estimate:{income:60,cost:20},crew:staff.map(w=>w.serial)})
    return {press,bench,line}
  }
`

test('one truck stops seven machines and twelve people, excluding a packer with work in hand',()=>{
  const flags=model(shop+`
    for(const p of s.presses) p.state='Material fehlt'
    s.purchase.arrives=4
    s.purchase.dock=7
    const a=extra(0),b=extra(1)
    a.line.state=b.line.state='Material fehlt'
    a.line.packed=2
    const before=serialize(s)
    const {ranked:[r,...others]}=productionDiagnosis(s)
    const counts=[r.id,r.kind,others.length,r.stations.size,r.workers.size,r.affected,r.lines.size,r.orders.size]
    const first=r.impact.gap
    const evidence=[r.point[0],r.incoming.left,!r.workers.has(a.line.crew[1]),r.effects.get(b.bench),before===serialize(s)]
    s.purchase.arrives=1
    const later=productionDiagnosis(s).ranked[0]
    ;[...counts,...evidence,r.id===later.id,later.impact.gap<first]
  `)
  assert.deepEqual([...flags],['stock:0','delivery',0,7,12,19,3,3,7.9,8,true,'waiting',true,true,true])
})

test('independent malfunctions are ranked by deadline and lost contribution without charging a lot twice',()=>{
  const flags=model(shop+`
    s.job=null
    const a=extra(0),b=extra(1)
    for(const {press,line} of [a,b]) {
      press.health=0
      line.state='Defekt'
    }
    const leading=()=>productionDiagnosis(s).ranked[0].id
    b.line.due=0
    const urgent=leading()
    b.line.due=3
    a.line.estimate.income=180
    const expensive=leading()
    a.line.remaining=2
    const small=productionDiagnosis(s).ranked.find(r=>r.target===a.press)
    const t=startShift()
    t.job.qty=3
    t.job.estimate={income:12,cost:3}
    t.presses[0].health=t.presses[1].health=0
    t.cart.stopped=true
    const all=productionDiagnosis(t).ranked
    ;[urgent,expensive,small.impact.gap,small.impact.profit,all.length,
      all.reduce((n,r)=>n+(r.impact?.gap||0),0),all.reduce((n,r)=>n+(r.impact?.profit||0),0)]
  `)
  assert.deepEqual([...flags],['line:2:press','line:1:press',2,16,3,3,9])
})

test('a lone packer traces full output back through a loaded cart until the real downstream cause shifts',()=>{
  const flags=model(shop+`
    s.posts[4]=null
    s.waiting=bufferLimit(s,'pack')
    s.packSpeed=.4
    s.cart.load=3
    for(const p of s.presses) p.state='Ausgabe voll'
    const a=productionDiagnosis(s).ranked[0]
    const result=[a.kind,a.stage,a.stock===a.limit,a.effects.get(s.presses[1]),a.effects.get('cart'),a.workers.has(3),
      a.capacity.pack===packingRate(s)*MONTH,a.impact.gap>0]
    s.lift.blocked=true
    s.packed=18
    const b=productionDiagnosis(s).ranked[0]
    s.lift.blocked=false
    const c=productionDiagnosis(s).ranked[0]
    ;[...result,b.stage,b.effects.get(s.fittings[2]),b.kind,c.kind]
  `)
  assert.deepEqual([...flags],['overload','pack',true,'back','back',true,true,true,'lift','back','road','out'])
})

test('a full shift, ordinary collection, a planned hold and an unused machine are not faults',()=>{
  const flags=model(shop+`
    s.stock[0]=s.job.qty
    for(const p of s.presses) {p.usage=1;p.buffer=3}
    const count=()=>productionDiagnosis(s).ranked.length
    const result=[count()]
    s.productionMode='jit'
    s.network.upgrades.push(jitTech)
    if(!useJit(s)) throw Error('JIT not active')
    for(const p of s.presses) p.state='Wartet auf Freigabe'
    result.push(count())
    s.productionMode='push'
    s.presses[0].state='Läuft'
    s.presses[0].health=14
    const risk=productionDiagnosis(s).ranked[0]
    result.push(risk.level,risk.kind,!risk.impact)
    s.presses[0].service=3
    result.push(count())
    s.job=null
    s.presses[0].service=0
    s.presses[0].health=0
    s.cart.stopped=true
    result.push(count())
    observeProblems(s)
    result.push(!s.problemHistory)
    result
  `)
  assert.deepEqual([...flags],[0,0,'risk','wear',true,0,0,true])
})

test('a second line uses its own maintenance mandate, threshold and remaining monthly budget',()=>{
  const result=model(shop+`
    const {line,press}=extra(0)
    press.health=17
    line.state='Läuft'
    line.auto=true
    line.threshold=10
    const warning=()=>productionDiagnosis(s).ranked.find(r=>r.target===press)?.reason
    const local=warning()
    appointExecutive(s,0,'technical',2)
    const advice=warning()
    setMandate(s,0,'technical',2)
    const unit=managementUnit(s,0)
    unit.policy.budget=10
    const blocked=warning()
    changeLimit(s,0,'budget',1)
    ;[local,advice,blocked,warning()]
  `)
  assert.deepEqual([...result],['Wartung < 10 %','Wartung nötig','Wartung nötig','Wartung < 10 %'])
})

test('traffic and the blocked doorway identify exact positions independently of a later machine move',()=>{
  const flags=model(shop+`
    s.chatting=s.cart.stopped=true
    s.presses[0].state='Ausgabe voll'
    const root=productionDiagnosis(s).ranked[0]
    const result=[...root.point,root.effects.get(s.fittings[1])]
    s.chatting=s.cart.stopped=false
    s.workers[0].agent={x:4,y:3,targetX:7,targetY:5,activity:'press',wait:1.6}
    const jam=productionDiagnosis(s).ranked[0]
    result.push(jam.kind,...jam.point)
    delete s.workers[0].agent
    s.presses[0].health=0
    const before=productionDiagnosis(s).ranked[0]
    s.presses[0].x+=6
    const after=productionDiagnosis(s).ranked[0]
    result.push(after.id===before.id,after.point[0]===before.point[0]+6)
    result
  `)
  assert.deepEqual([...flags],[5.5,5.5,.25,'waiting','traffic',4.5,3.5,.25,true,true])
})

test('history follows active simulation seconds across pauses, background playback and a save handover',()=>{
  const flags=model(shop+`
    const sample=(second,on,observe=true)=>{
      s.time=second/secondsPerDay
      s.cart.stopped=on
      observeProblems(s,observe)
    }
    for(let i=0;i<10;i++) sample(i,i<2||i>=7)
    const before=productionDiagnosis(s).ranked[0]
    const data=serialize(s)
    for(let i=0;i<50;i++) observeProblems(s)
    const result=[before.age,before.repeats,before.waitingShare,serialize(s)===data]
    for(let i=10;i<20;i++) sample(i,true,false)
    const copy=deserialize(serialize(s))
    if(serialize(copy)!==serialize(s)) throw Error('Problem history changed on handover')
    const after=productionDiagnosis(copy).ranked[0]
    result.push(after.age,after.repeats,after.waitingShare,!!restoreProblemHistory(copy.problemHistory,copy.time))
    sample(20,true)
    result.push(productionDiagnosis(s).ranked[0].age)
    for(let i=21;i<420;i++) sample(i,i%2===1)
    const h=s.problemHistory,r=productionDiagnosis(s).ranked[0]
    result.push(r.repeats,r.waitingShare,h.rows[0].length<=problemWindow+1,!!restoreProblemHistory(h,s.time))
    for(let i=420;i<610;i++) sample(i,false)
    result.push(!s.problemHistory)
    result
  `)
  assert.deepEqual([...flags],[2,1,.5,true,2,1,.5,true,3,89,.5,true,true,true])
})

test('invalid, future and oversized observations never leak into a live factory',()=>{
  const flags=model(`
    const h={tick:8,since:0,rows:[['cart',1,5,7,8]]}
    const check=patch=>!!restoreProblemHistory({...h,...patch},4)
    ;[check({}),check({tick:9}),check({skipped:-1}),check({rows:[['cart',1,5,5,8]]}),
      check({rows:[...h.rows,...h.rows]}),check({rows:[['press:0',1]]}),
      check({rows:Array.from({length:33},(_,i)=>['part:'+i,1,7])})]
  `)
  assert.deepEqual([...flags],[true,false,false,false,false,false,false])
})

test('only an evidenced gap between current stock and the earliest confirmed carrier becomes a supply risk',()=>{
  const flags=model(shop+`
    s.stock[0]=4
    s.purchase.arrives=25
    const r=productionDiagnosis(s)
    const risk=r.ranked[0]
    const result=[risk.level,risk.kind,risk.stock,risk.cover<risk.incoming.left,!r.primary,!risk.impact]
    s.purchase.arrives=1
    result.push(!productionDiagnosis(s).ranked.length)
    s.purchase.arrives=25
    s.job.qty=4
    result.push(!productionDiagnosis(s).ranked.length)
    result
  `)
  assert.deepEqual([...flags],['risk','delivery',4,true,true,true,true,true])
})

test('a small early delivery extends cover only until the first gap, even if the late shipment is a train',()=>{
  const flags=model(shop+`
    s.lastReceipt=0
    s.stock[0]=8
    s.purchase={qty:1,product:0,vendor:0,arrives:1}
    s.rail={received:0,train:{product:0,cars:2,unloaded:0,elapsed:0}}
    const before=serialize(s)
    const {ranked:[risk,...other],primary}=productionDiagnosis(s)
    const item=purchaseSummary(s)
    const additional=remedyOffers(s,risk).filter(o=>o.vendor!==undefined).map(o=>o.amount).join(',')
    const retained=before===serialize(s)
    s.purchase.qty=12
    const bridged=!productionDiagnosis(s).ranked.length
    s.purchase=null
    const train=productionDiagnosis(s).ranked[0]
    ;[risk.id,other.length,!primary,risk.incoming.source,item.source,item.stock.gap.cover===risk.cover,
      risk.cover>train.cover,risk.cover<risk.incoming.left,additional,retained,bridged,train.incoming.source]
  `)
  assert.deepEqual([...flags],['stock:0',0,true,'Güterzug','Lieferant',true,true,true,'63,63,63',true,true,'Güterzug'])
})

test('a shared planer has one rate across three lots and storage never promises extra throughput',()=>{
  const flags=model(`
    const s=startShift(null,9)
    s.job=null
    s.purchase=null
    s.skills.push(10,23,24)
    s.money=10000
    s.network.buyParts=false
    selectOrder(s,marketLot(s,24))
    const plan=finishPlan(s,24)
    if(!orderRemodel(s,plan.plan)) throw Error(plan.issue)
    tick(s)
    s.time=s.remodel.until
    finishWork(s)
    s.operators=[true,true]
    s.stock[24]=s.feeder.qty=8
    s.orderQueue.push(marketLot(s,10),marketLot(s,23))
    const site=remedySite(s,'plane',null,[8,5])
    if(!site) throw Error('no room')
    addBuilding(s,site.cells[0])
    const o=s.objects.find(o=>o.type==='plane')
    o.buildUntil=0
    s.workers.push({...candidate(s),job:'Fertigung'})
    roster(s,mapOf(s))
    runMainLine(s,.2)
    const r=productionDiagnosis(s).primary
    if(remedyOffers(s,r).some(o=>o.key==='buffer')) throw Error('A slow supplier alone does not need a rack')

    // The shared shelf hit its physical limit before the current shortage. A rack can hold more, never cut faster.
    s.network.parts.plane=o.output=partCapacity
    observeProblems(s)
    s.time+=1/secondsPerDay
    observeProblems(s)
    s.network.parts.plane=o.output=0
    s.time+=1/secondsPerDay
    observeProblems(s)
    const before=serialize(s)
    const proposals=remedyOffers(s,r)
    const planFor=key=>{
      const plan=newRemodel(s)
      const error=editRemodel(plan,proposals.find(q=>q.key===key).site)
      if(error) throw Error(error)
      return plan.draft
    }
    const rack=planFor('buffer'),extra=planFor('capacity')
    const rate=workshop=>partCommitments(workshop,'plane').capacity
    const base=rate(s)
    const unstaffed=rate(extra)
    const operator=extra.workers.find(w=>w.serial===o.operator)
    extra.workers=extra.workers.concat({...operator,serial:888})
    extra.objects.filter(o=>o.type==='plane')[1].operator=888
    const unchanged=serialize(s)===before
    const equivalent=rate(extra)===2*base

    // Finished kits go to the active lot first. Only the remaining ten change hands on reprioritisation.
    s.components={9:34}
    const pending=()=>partCommitments(s,'plane').orders.map(entry=>entry.lot.product+'x'+entry.qty).join(',')
    const first=pending()
    s.orderQueue.reverse()
    const second=pending()
    s.stock[10]=24
    ;[r.id,r.target===o,r.orders.size,r.demand.orders.length,r.demand.needed,
      r.demand.staffed,base>0,rate(rack)===base,bufferLimit(rack,'part-plane'),unstaffed===base,equivalent,unchanged,
      first,second,pending(),proposals.some(q=>q.key==='parts'&&q.perUnit>0)]
  `)
  assert.deepEqual([...flags],['part:plane',true,1,3,72,1,true,true,48,true,true,true,'10x14,23x24','23x14,10x24','23x14',true])
})
