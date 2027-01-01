const test = require('node:test')
const assert = require('node:assert/strict')
const model = require('./model.cjs')

test('a rack only protects the connected step and stays in place until cleared', () => {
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

      // This rack now reaches both the roller inlet and the upstream packing buffer.
      if(pos[0]===8) assignRack(s,s.objects[0],'pack')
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
    const preserved=[stored.station,s.objects.includes(stored),shopInputStock(s,receiver),stored.drain?.target]
    cancelRackDrain(s,stored)
    receiver.health=100
    s.revision++
    for(let i=0;i<9000&&!receiver.output;i++) tick(s)
    ;[...arrival,...preserved,receiver.output,s.network.parts.stamp,shopInputStock(s,receiver)]
  `)
  assert.deepEqual([...results],[28,24,8,36,'in-4',true,24,'sell',1,35,23])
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

test('two different machines share twelve actual rack slots and consume the same delivered sheets',()=>{
  const values=model(`
    let s=startShift(null,1,112350)
    s.money=1000
    const rack=installBuilding(s,{...footprint('buffer',2,2,0),connections:[],port:'in'})
    const shop=s.objects[0],id=shopInputQueue(shop),to=-cell(shop.x,shop.y)
    changeRack(s,rack,'in',id)
    changeRack(s,rack,'in','in-4')
    const incompatible=rack.connections.length
    changeRack(s,rack,'in','feed')
    s.stock[1]=100
    s.feeder.qty=0
    s.partLoads=[{to,type:'blank',product:1,qty:28}]
    const full=[rackLoad(s,rack),bufferLimit(s,'feed'),bufferLimit(s,id)]
    const before=freeStock(s,0,1)
    shareRackInputs(s)
    const drain=[s.feeder.qty,shopInputStock(s,shop),rackLoad(s,rack),freeStock(s,0,1)===before]
    const note=rack.movements[0]
    changeRack(s,rack,'out')
    const copy=deserialize(serialize(s)),stored=copy.objects.at(-1)
    ;[incompatible,...full,...drain,note[1],note[4],stored.connections.length,stored.port,rackLoad(copy,stored)]
  `)
  assert.deepEqual([...values],[1,12,24,28,1,27,11,true,-1,1,2,'in',11])
})

test('in-flight loads reserve shared capacity and only selected output machines can refill it',()=>{
  const values=model(`
    const s=startShift(null,1,112350)
    s.money=2000
    const a=s.objects[0],b=installBuilding(s,footprint('stamp',3,3,0))
    const rack=installBuilding(s,{...footprint('buffer',1,2,0),connections:[],port:'in'})
    changeRack(s,rack,'in',shopInputQueue(a))
    changeRack(s,rack,'in',shopInputQueue(b))
    const to=-cell(a.x,a.y)
    s.partLoads=[{to,type:'blank',product:1,qty:26,carrying:10,worker:4}]
    const inbound=[rackLoad(s,rack),rackLoad(s,rack,true),shopInputLimit(s,b)]
    s.partLoads=[]
    changeRack(s,rack,'out')
    changeRack(s,rack,'out','part-stamp@'+a.assetId)
    s.network.parts.stamp=a.output=36
    const first=[outputRoom(s,a),outputRoom(s,b)]
    changeRack(s,rack,'out','part-stamp@'+b.assetId)
    b.output=12;s.network.parts.stamp=48
    ;[...inbound,...first,outputRoom(s,b),bufferLimit(s,'part-stamp'),rackLoad(s,rack)]
  `)
  assert.deepEqual([...values],[0,10,18,true,false,false,48,12])
})

const sharedLineRack=`
    const s=startShift(null,0,112350)
    s.skills.push(2)
    s.autoBuy=s.autoOrder=false
    s.money=5000
    s.stock[0]=120
    buildDoor(s,6)
    for(const x of [8,12]) {
      const press=installBuilding(s,footprint('press',x,8,0))
      const bench=installBuilding(s,footprint('bench',x+1,5,0))
      if(!commission(s,press,bench,0)) throw Error('missing line')
    }
    assignLines(s,mapOf(s))
    const [first,second]=s.lines
    const rack=installBuilding(s,{...footprint('buffer',11,7,0),connections:[],port:'in'})
    changeRack(s,rack,'in','slot-1-blank')
    changeRack(s,rack,'in','slot-2-blank')
`

test('switching a connected line to a different raw material releases only its connection',()=>{
  const results=model(sharedLineRack+`
    startSideOrder(s,second,{...marketLot(s,0),qty:48})
    s.partLoads=[{to:second.id,type:'blank',product:0,qty:28}]
    startSideOrder(s,first,{...marketLot(s,2),qty:24})
    tick(s,step/secondsPerDay,false)
    const snapshot=state=>[queueMap(state).queues['slot-1-blank'].good,bufferLimit(state,'slot-1-blank'),
      rackLoad(state,state.objects.at(-1)),inputLoad(state,first.id,'blank')?.product??null]
    ;[snapshot(s),snapshot(deserialize(serialize(s)))]
  `)
  assert.deepEqual(structuredClone(results),[['raw-2',16,12,null],['raw-2',16,12,null]])
})

test('a shared welding rack sends bought substitutes only to machines that accept them',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    s.skills.push(22)
    s.autoBuy=s.autoOrder=false
    s.money=10000
    buildDoor(s,6)
    const press=installBuilding(s,footprint(parallelTool(s,22),8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,bench,22)) throw Error('missing line')
    const shop=installBuilding(s,footprint('auto',11,8,0))
    const rack=installBuilding(s,{...footprint('buffer',8,7,0),connections:[],port:'in'})
    assignLines(s,mapOf(s))
    const [line]=s.lines
    startSideOrder(s,line,{...marketLot(s,22),qty:48})
    changeRack(s,rack,'in','slot-1-weld')
    changeRack(s,rack,'in',shopInputQueue(shop))
    const kit=componentFor(22,'weld')
    s.components={[kit]:28}
    s.partLoads=[{to:line.id,type:null,slot:'weld',product:kit,qty:28}]
    tick(s,step/secondsPerDay,false)
    const copy=deserialize(serialize(s))
    ;[rack.connections.length,copy.partLoads.length,copy.partLoads[0].to,copy.partLoads[0].qty]
  `)
  assert.deepEqual([...results],[2,1,1,28])
})

test('upgraded carts fill one shared rack above the assembly buffer and keep their old stock after automation',()=>{
  const results=model(sharedLineRack+`
    grantTechnology(s,76)
    const route={to:second.id,wanted:60,lines:[second]}
    s.partLoads=[{to:second.id,type:'blank',product:0,qty:16}]
    const batch=partBatch(s,route,'blank',true)
    const initial=[batch.limit,batch.need,rackLoad(s,rack)]
    batch.load.qty+=batch.limit
    const full=[rackLoad(s,rack),bufferLimit(s,'slot-1-blank')]
    grantTechnology(s,77)
    const copy=deserialize(serialize(s))
    ;[...initial,...full,copy.partLoads[0].qty,cartStage(copy).units,!!partBatch(copy,route,'blank',true)]
  `)
  assert.deepEqual([...results],[24,40,0,12,28,40,12,false])
})

test('a stopped feeder clears its rack before switching ports and can be cancelled after reload',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    s.purchase=s.job=null
    s.stock[0]=100
    let r=installBuilding(s,{...footprint('buffer',3,2,0),connections:[],port:'in'})
    changeRack(s,r,'in','feed')
    s.feeder.qty=34
    changeRack(s,r,'out')
    const start=[r.port,r.drain?.target,rackLoad(s,r),bufferLimit(s,'feed')]
    for(let i=0;i<60;i++) tick(s)
    s=deserialize(serialize(s))
    r=s.objects[0]
    const left=rackLoad(s,r)
    cancelRackDrain(s,r)
    const cancelled=[left>0&&left<10,r.port,bufferLimit(s,'feed'),s.stock[0]]
    changeRack(s,r,'out')
    for(let i=0;i<600;i++) tick(s)
    ;[...start,...cancelled,r.port,r.connections.length,!!r.drain,s.feeder.qty,s.stock[0]]
  `)
  assert.deepEqual([...results],['in','out',10,24,true,'in',36,100,'out',0,false,24,100])
})

test('selling a shared rack returns both side-line reservations and pays once after reload',()=>{
  const result=model(sharedLineRack+`
    s.purchase=s.job=null
    s.partLoads=[first,second].map(l=>({to:l.id,type:'blank',product:0,qty:22}))
    const cash=s.money,price=valueOf(s,rack)
    sellBuilding(s,rack)
    const initial=[s.money===cash,rackLoad(s,rack),...s.lines.map(l=>bufferLimit(s,'slot-'+l.id+'-blank'))]
    const copy=deserialize(serialize(s)),r=copy.objects.at(-1)
    for(let i=0;i<600;i++) tick(copy)
    sellBuilding(copy,r)
    ;[...initial,copy.objects.includes(r),copy.money===cash+price,copy.stock[0],...copy.lines.map(l=>inputLoad(copy,l.id,'blank')?.qty)]
  `)
  assert.deepEqual([...result],[true,12,16,16,false,true,120,16,16])
})

test('a loaded delivery keeps its reservation and clears only after handover',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    s.money=1000
    const press=s.objects[0]
    const rack=installBuilding(s,{...footprint('buffer',1,2,0),station:shopInputQueue(press)})
    s.stock[1]=60
    s.partLoads=[{to:-cell(press.x,press.y),type:'blank',product:1,qty:24,carrying:24,worker:4}]
    grantTechnology(s,76)
    sellBuilding(s,rack)
    s.time+=1
    advanceRackDrain(s,rack)
    const result=[s.objects.includes(rack),s.partLoads[0].carrying,rackLoad(s,rack),rackLoad(s,rack,true)]
    delete s.partLoads[0].worker
    delete s.partLoads[0].carrying
    s.time+=6
    advanceRackDrain(s,rack)
    ;[...result,s.objects.includes(rack),s.partLoads[0].qty,s.stock[1]]
  `)
  assert.deepEqual([...results],[true,24,0,8,false,16,60])
})

test('clearing an output rack leaves the same parts available for collection after a reload',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    const press=s.objects[0]
    const rack=installBuilding(s,{...footprint('buffer',1,2,0),connections:[],port:'out'})
    changeRack(s,rack,'out','part-stamp@'+press.assetId)
    s.network.parts.stamp=press.output=44
    changeRack(s,rack,'in')
    const before=[rackLoad(s,rack),bufferLimit(s,'part-stamp')]
    s.time+=4.5
    advanceRackDrain(s,rack)
    const copy=deserialize(serialize(s)),r=copy.objects.at(-1)
    ;[...before,r.port,r.connections.length,copy.objects[0].output,freeParts(copy,'stamp')]
  `)
  assert.deepEqual([...results],[8,36,'in',0,36,44])
})

test('after selling the last output rack only the goods actually cleared may exceed the original capacity',()=>{
  const results=model(`
    const results=[]
    for(const product of [0,1]) {
      const s=startShift(null,product,112350)
      s.money=1000
      s.purchase=s.job=null
      s.autoOrder=s.autoBuy=false
      for(const shop of s.objects) shop.stopped=true
      const [x,y]=product?[1,2]:[3,2]
      const r=installBuilding(s,{...footprint('buffer',x,y,0),connections:[],port:'out'})
      changeRack(s,r,'out',product?'part-stamp@'+s.objects[0].assetId:'cart')
      if(product) s.network.parts.stamp=s.objects[0].output=44
      else for(const p of s.presses) p.buffer=p.made=14
      sellBuilding(s,r)
      for(let i=0;i<800&&s.objects.includes(r);i++) tick(s,step/secondsPerDay,false)
      const text=serialize(s),copy=deserialize(text)
      results.push(s.objects.includes(r),copy.money,product?copy.network.parts.stamp:copy.presses[0].buffer)
      const edited=JSON.parse(text)
      if(product) edited.state.network.parts.stamp++
      else edited.state.presses[0].buffer++
      try {deserialize(JSON.stringify(edited));results.push(false)} catch {results.push(true)}
      if(product) copy.network.parts.stamp=36
      else for(const p of copy.presses) p.buffer=6
      tick(copy)
      results.push(copy.rackReturns===undefined)
    }
    results
  `)
  assert.deepEqual([...results],[false,993,14,true,true,false,993,44,true,true])
})

test('collecting cleared parts at the warehouse does not empty the next physical rack',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    s.purchase=s.job=null
    s.money=1000
    const [stamp,join]=s.objects
    stamp.stopped=join.stopped=true
    const [first,second]=[1,3].map(x=>{
      const rack=installBuilding(s,{...footprint('buffer',x,2,0),connections:[],port:'out'})
      changeRack(s,rack,'out','part-stamp@'+stamp.assetId)
      return rack
    })
    s.network.parts.stamp=stamp.output=60
    sellBuilding(s,first)
    s.time+=6.5
    advanceRackDrain(s,first)
    const to=-cell(join.x,join.y),b={to,type:'stamp',qty:0}
    const m=mapOf(s),[x,y]=stockPoint(s),drop=workSpots(m,join,new Set())[0]
    const pickup=collectionPoint(s,m,'stamp',freeParts(s,'stamp'),drop,{x,y})
    takeShare(s,{serial:2},{to},'stamp',{load:b,need:12,limit:12},pickup,12)
    delete b.carrying
    delete b.worker
    for(let i=0;i<12;i++) useLoad(s,b)
    tick(s)
    const copy=deserialize(serialize(s)),r=copy.objects.at(-1)
    sellBuilding(copy,r)
    ;[pickup.qty,stamp.output,rackLoad(s,second),rackLoad(copy,r),copy.money,r.drain?.target]
  `)
  assert.deepEqual([...results],[12,48,12,12,948,'sell'])
})

test('a delivery to another shop survives the sale of its now empty source rack',()=>{
  const results=model(`
    const results=[]
    for(const old of [true,false]) {
      const s=startShift(null,1,112350)
      s.money=1000
      const [stamp,join]=s.objects
      const link=old?{station:'part-stamp'}:{connections:[]}
      const rack=installBuilding(s,{...footprint('buffer',1,2,0),port:'out',...link})
      if(!old) changeRack(s,rack,'out','part-stamp@'+stamp.assetId)
      s.network.parts.stamp=44
      stamp.output=36
      s.partLoads=[{to:-cell(join.x,join.y),type:'stamp',qty:8}]
      sellBuilding(s,rack)
      const copy=deserialize(serialize(s))
      results.push(s.objects.includes(rack),copy.network.parts.stamp,copy.objects[0].output,copy.partLoads[0].qty)
    }
    results
  `)
  assert.deepEqual([...results],[false,44,36,8,false,44,36,8])
})

test('intermediate boards do not fill the cart rack or disappear on its sale',()=>{
  const results=model(`
    const s=startShift(null,9,112350)
    arrangeWorkshop(s,0)
    s.money=1000
    s.stock[9]=100
    s.feeder.qty=20
    for(const type of partLists[9]) {
      s.network.parts[type]=24
      s.partLoads.push({to:0,type,qty:24})
    }
    const r=installBuilding(s,{...footprint('buffer',1,5,0),connections:[],port:'out'})
    changeRack(s,r,'out','cart')
    const [trim,bundle]=activeStations(s)
    s.operators=[true,false]
    for(let i=0;i<2000&&trim.made<14;i++) runPress(s,trim,step/secondsPerDay)
    const before=[trim.buffer,bundle.buffer,rackLoad(s,r,true)]
    sellBuilding(s,r)
    ;[...before,s.objects.includes(r),activeStations(deserialize(serialize(s)))[0].buffer]
  `)
  assert.deepEqual([...results],[14,0,0,false,14])
})
