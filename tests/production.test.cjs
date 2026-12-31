const test = require('node:test')
const assert = require('node:assert/strict')
const model = require('./model.cjs')

test('a rack only protects the connected step and cannot be reassigned or sold while in use', () => {
  const values=model(`
    const s=startShift()
    s.talks=false
    s.smoking='Verbot'
    s.workers.splice(2,1)
    if(addBuilding(s,footprint('buffer',4,5,0))) throw Error('Transportweg')
    addBuilding(s,footprint('buffer',3,2,0))
    const rack=s.objects[0]
    const before=[rack.station,bufferLimit(s,'feed'),bufferLimit(s,'cart')]
    assignRack(s,rack,'pack')
    before.push(rack.station)
    assignRack(s,rack,'cart')
    for(let i=0;i<60*25;i++) tick(s)
    const copy=deserialize(serialize(s))
    const stored=copy.objects[0]
    assignRack(copy,stored,'feed')
    sellBuilding(copy,stored)
    const after=[copy.constraint,stored.station,copy.objects.length,copy.money,
      bufferLimit(copy,'feed'),...copy.presses.map(p=>p.buffer),rackLoad(copy,stored)]
    ;[...before,...after]
  `)
  assert.deepEqual([...values],['feed',36,6,'feed','cart','cart',1,255,24,18,18,12])
})

test('a blocked connection stops replenishment and preserves the remaining stock across saves', () => {
  const values=model(`
    const s=startShift()
    addBuilding(s,footprint('buffer',4,9,0))
    const rack=s.objects[0]
    s.presses[0].buffer=11
    const limit=bufferLimit(s,'cart')
    disaster(s,'Wasserschaden')
    sellBuilding(s,rack)
    const loaded=deserialize(serialize(s))
    const remaining=rackLoad(loaded,loaded.objects[0])
    loaded.presses[0].buffer=6
    sellBuilding(loaded,loaded.objects[0])
    ;[limit,bufferLimit(s,'cart'),s.objects.length,remaining,loaded.objects.length]
  `)
  assert.deepEqual([...values],[18,6,1,5,0])
})

test('drum-buffer-rope counts work in transit and only an upstream rack protects a stopped packing table', () => {
  const result=model(`
    const trials=[]
    for(const pos of [[4,9],[8,7]]) {
      const s=startShift()
      legacyPickup(s)
      s.talks=false
      s.smoking='Verbot'
      s.productionMode='rope'
      s.paceStation='pack'
      const packers=s.workers.splice(3,2)
      addBuilding(s,footprint('buffer',...pos,0))
      for(let i=0;i<60*60;i++) tick(s)
      trials.push(s.constraint,s.waiting,rackLoad(s,s.objects[0]),upstreamWork(s,'pack'),
        releaseLimit(s,'pack'),holdRelease(s),s.presses[0].state)

      // When the packers return, cut off incoming work. Only stock already at the table can ship.
      s.workers.splice(3,0,...packers)
      s.workers.splice(2,1)
      s.revision++
      for(let i=0;i<60*40;i++) tick(s)
      trials.push(s.delivered)
    }
    trials
  `)
  assert.deepEqual([...result],['pack',8,0,14,14,true,'Wartet auf Freigabe',6,
    'pack',20,12,26,26,true,'Wartet auf Freigabe',18])
})

test('a missing forklift backs up both pallet bays, the packing tables and the presses', () => {
  const result=model(`
    const s=startShift()
    legacyPickup(s)
    s.workers.splice(7,1)
    s.talks=false
    s.smoking='Verbot'
    s.money=900
    for(let i=0;i<60*150;i++) tick(s)
    ;[s.constraint,s.atLift,s.toLift,s.packed,s.waiting,...s.presses.map(p=>p.buffer)]
  `)
  assert.deepEqual([...result],['lift',24,0,42,8,6,6])
})

test('every pace setter delivers odd-sized lots with no lost or duplicated parts', () => {
  const finished=model(`
    let n=0
    for(const mode of ['rope','jit']) for(const stage of [undefined,...stageKeys]) {
      const s=automatedShift()
      legacyPickup(s)
      s.productionMode=mode
      s.paceStation=stage
      s.network.upgrades.push(jitTech)
      s.autoOrder=false
      buildDoor(s,6)
      s.job.qty=47
      s.purchase=null
      s.money=500
      for(let i=0;i<60*200&&s.job;i++) {
        tick(s)
        const downstream=s.cart.load+s.waiting+s.packed+s.lift.load+s.delivered
        if(s.presses.some(p=>p.buffer+downstream!==p.made)) throw Error('Materialbilanz '+stage)
        if(s.atLift+s.toLift>s.packed) throw Error('Versandbilanz '+stage)
      }
      if(!s.job&&s.delivered===47&&!s.stock[0]&&!s.purchase) n++
    }
    n
  `)
  assert.equal(finished,10)
})

test('Just-in-Time requires the control room, 1990, payment and five months of research', () => {
  const result=model(`
    const s=startShift()
    s.month=469
    s.money=5000
    const checks=[techIssue(s,jitTech)]
    s.network.upgrades.push(14)
    checks.push(techIssue(s,jitTech))
    s.month++
    learn(s,jitTech)
    checks.push(s.research.remaining,s.money)
    for(let i=0;i<4;i++) monthEnd(s)
    checks.push(hasTech(s,jitTech))
    monthEnd(s)
    checks.push(hasTech(s,jitTech))
    checks
  `)
  assert.deepEqual([...result],['Braucht Leitstand','Ab 1990',5,3750,false,true])
})

test('Just-in-Time replenishes by lead time and nets downstream stock against live orders', () => {
  const result=model(`
    const s=automatedShift()
    s.purchase=null
    handleMarket(s)
    const lots=[s.purchase.qty]
    s.network.upgrades.push(jitTech)
    s.productionMode='jit'
    s.money=1500
    for(s.vendor=0;s.vendor<3;s.vendor++) {
      s.purchase=null
      s.available[0]=120
      handleMarket(s)
      lots.push(s.purchase.qty)
    }
    addBuilding(s,footprint('stamp',8,8,0))
    lots.push(partsTarget(s,'stamp'))
    s.product=1
    lots.push(partsTarget(s,'stamp'))
    s.job.qty=7
    s.network.parts.join=5
    lots.push(partsTarget(s,'stamp'))
    s.job=null
    lots.push(partsTarget(s,'stamp'))
    lots
  `)
  assert.deepEqual([...result],[120,18,15,12,0,4,2,0])
})

test('unoccupied staff care, clean, read, nod off and bring cots, then resume on a new order', () => {
  const values=model(`
    let s=startShift()
    s.talks=false
    s.smoking='Verbot'
    s.job=null
    s.autoOrder=false
    const stages=[]
    for(const seconds of [5,4,6,9,16]) {
      for(let i=0;i<60*seconds;i++) tick(s)
      stages.push(s.workers[0].pastime)
      s=deserialize(serialize(s))
    }
    stages.push(s.presses[0].health,utilization(s.presses[0]))
    startJob(s,s.contracts[0])
    for(let i=0;i<60*4;i++) tick(s)
    stages.push(!s.workers[0].pastime,utilization(s.presses[0])>0,s.presses[0].made>0)
    stages
  `)
  assert.deepEqual([...values],['care','wipe','read','doze','cot',38.6,0,true,true,true])
})

test('idle care never repairs a broken press, and a delivery or blocked walk preempts rest', () => {
  const result=model(`
    const s=startShift()
    const p=s.presses[0]
    p.health=0
    p.auto=false
    for(let i=0;i<60*16;i++) tick(s)
    const w=s.workers[0]
    const values=[p.health,utilization(p),w.pastime]
    w.agent.cargo='goods'
    updateDowntime(s,mapOf(s))
    values.push(w.pastime,w.idleSince)
    delete w.agent.cargo
    w.agent.targetX++
    updateDowntime(s,mapOf(s))
    values.push(w.idleSince)
    values
  `)
  assert.deepEqual([...result],[0,0,'read',undefined,undefined,undefined])
})

test('a prefabrication input rack receives parts beyond the local stock limit and preserves them across reload',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    s.money=1000
    s.job=s.purchase=null
    s.autoOrder=s.autoBuy=false
    let [source,receiver]=s.objects
    const input=shopInputQueue(receiver),output='part-'+receiver.type
    const rack=installBuilding(s,{...footprint('buffer',1,2,0),station:input})
    source.stopped=true
    source.output=s.network.parts.stamp=36
    receiver.health=0
    for(let i=0;i<1000&&shopInputStock(s,receiver)<24;i++) tick(s)

    // Reservations stay in the shared inventory. Only arrivals fill the rack.
    const arrival=[shopInputLimit(s,receiver),shopInputStock(s,receiver),rackLoad(s,rack),s.network.parts.stamp]
    s=deserialize(serialize(s))
    ;[source,receiver]=s.objects
    const stored=s.objects.find(o=>o.type==='buffer')
    assignRack(s,stored,output)
    sellBuilding(s,stored)
    const preserved=[stored.station,s.objects.includes(stored),shopInputStock(s,receiver)]
    receiver.health=100
    s.revision++
    for(let i=0;i<9000&&!receiver.output;i++) tick(s)
    ;[...arrival,...preserved,receiver.output,s.network.parts.stamp,shopInputStock(s,receiver)]
  `)
  assert.deepEqual([...results],[28,24,8,36,'in-4',true,24,1,35,23])
})

test('the default rack buffers raw material and existing output assignments survive reload',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    s.money=1000
    const stamp=s.objects[0]
    const rack=installBuilding(s,footprint('buffer',1,2,0))
    const preferred=[rack.station===shopInputQueue(stamp),shopInputLimit(s,stamp)]
    s.stock[1]=60
    const load={to:-cell(stamp.x,stamp.y),type:'blank',product:1,qty:18}
    s.partLoads=[load]
    s=deserialize(serialize(s))
    const next=s.objects[0],stored=s.objects.find(o=>o.type==='buffer')
    const raw=[shopInputStock(s,next),rackLoad(s,stored),freeStock(s,0,1)]
    s.partLoads=[]
    assignRack(s,stored,'part-stamp')
    s=deserialize(serialize(s))
    ;[...preferred,...raw,s.objects.find(o=>o.type==='buffer').station,shopInputLimit(s,s.objects[0]),bufferLimit(s,'part-stamp')]
  `)
  assert.deepEqual([...results],[true,28,18,2,42,'part-stamp',16,48])
})

test('one blueprint can buy a new shop and connect a rack to its input',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    s.money=1000
    const plan=newRemodel(s)
    const place=o=>editRemodel(plan,{kind:'add',cells:[o]})
    if(place(footprint('stamp',1,1,0))) throw Error('shop')
    const id=shopInputQueue(plan.draft.objects.at(-1))
    if(place({...footprint('buffer',1,2,0),station:id})) throw Error('rack')
    const quote=reviewRemodel(plan)
    if(quote.issue) throw Error(quote.issue)
    applyRemodel(s,plan.draft,quote,false)
    const copy=deserialize(serialize(s))
    const [shop,rack]=copy.objects
    ;[!!shop.assetId,rack.station===shopInputQueue(shop),shopInputLimit(copy,shop),copy.money]
  `)
  assert.deepEqual([...results],[true,true,28,860])
})

test('the chosen rack direction filters connections and survives when no matching station is nearby',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    s.money=1000
    const input={...footprint('buffer',1,2,0),port:'in'}
    const output={...input,port:'out'}
    const free=installBuilding(s,{...footprint('buffer',-2,7,0),port:'out'})
    const copy=deserialize(serialize(s))
    const stored=copy.objects.find(o=>o.type==='buffer')
    ;[rackDestination(s,input)?.id,rackDestination(s,output)?.id,free.station||null,stored.port,
      queueMap(copy).links.get(stored).queue?.id||null]
  `)
  assert.deepEqual([...results],['in-3','part-stamp',null,'out',null])
})


test('the press output and the parts cart input use the same rack capacity',()=>{
  const results=model(`
    const s=startShift()
    const cash=s.money
    const rack={...footprint('buffer',4,9,0),port:'out'}
    const expected=rackDestination(s,rack)?.id
    const plan=newRemodel(s)
    if(editRemodel(plan,{kind:'add',cells:[{...rack,station:expected}]})) throw Error('rack')
    const quote=reviewRemodel(plan)
    if(quote.issue) throw Error(quote.issue)
    applyRemodel(s,plan.draft,quote,false)
    const copy=deserialize(serialize(s))
    const [stored]=copy.objects
    ;[expected,stored.station,stored.port,bufferLimit(copy,'cart'),cash-copy.money]
  `)
  assert.deepEqual([...results],['cart','cart','out',18,45])
})
