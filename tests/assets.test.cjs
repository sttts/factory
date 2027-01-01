const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Genuine v4 snapshots from b447f48 before any station changes, including outstanding obligations.
const fixtures=require('./fixtures/factory-4.json')

test('each founding machine keeps its deed, value and location across assignments and resumes',()=>{
  const results=model(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      let checks=0
      for(const layout of [0,1,2]) {
        const s=startShift(null,id)
        arrangeWorkshop(s,layout)
        const register=s=>[...s.presses,...s.objects].map(o=>[o.assetId,o.kind||o.type,o.name,o.operation,o.x,o.y,o.age,o.health,o.cost,o.access])
        const before=JSON.stringify(register(s))
        s.skills=products.map((_,i)=>i)
        s.job=null
        const resumed=deserialize(serialize(s))
        for(const target of products.keys()) {
          resumed.job=null
          startJob(resumed,marketLot(resumed,target))
          const reloaded=deserialize(serialize(resumed))
          if(resumed.product!==target||reloaded.product!==target||
             [resumed,reloaded].some(state=>JSON.stringify(register(state))!==before)) throw Error([id,layout,target])
          checks++
        }
      }
      return checks
    })
  `)
  assert.deepEqual([...results],[186,186,186,186])
})

test('old saves keep staff, paid shipments, standing terms, research, negotiations and construction',()=>{
  for(const [name,save] of Object.entries(fixtures)) {
    const text=model(`serialize(deserialize(${JSON.stringify(JSON.stringify(save))}))`)
    const copy=JSON.parse(text)
    assert.equal(copy.version,8)
    assert.equal(model(`serialize(deserialize(${JSON.stringify(text)}))`),text,name)
    const s=copy.state,original=structuredClone(save.state)

    // Each outstanding delivery in these snapshots is the founding order, booked on day zero.
    if(original.purchase) original.purchase.ordered=0

    // The opening run receives ID 1. Invoices from the old book remain separate, in their original order.
    original.accounts.forEach((a,i)=>Object.assign(a,{lotId:i+2,source:'legacy'}))
    for(const key of ['money','assetValue','purchase','accounts','stock','workers','lines','union','research',
      'cart','packed','packing','waiting','lift','partLoads','feeder','remodel']) {
      assert.deepEqual(s[key],original[key],name+' '+key)
    }
    for(const t of original.network.trips) t.vehicle=t.type+1
    for(const key of ['trips','clients']) assert.deepEqual(s.network[key],original.network[key],key)
    for(const [i,p] of s.presses.entries()) {
      assert.equal(p.assetId,i+1)
      for(const key of ['health','x','y','removed','buildUntil','access']) assert.deepEqual(p[key],original.presses[i][key])
    }
    if(name==='removed') assert.ok(s.presses[0].removed&&s.presses[1].buildUntil>0)
    if(name==='standing') assert.ok(s.job.standing&&s.network.trips.length&&s.lines.length&&s.research&&s.union)
    if(name==='textile') assert.ok(s.remodel&&s.presses[0].x===1)
    if(name==='sawmill') assert.deepEqual(s.presses.map(p=>p.name),['Besäumsäge','Bündelstation'])
  }
})

test('moving an asset preserves service history, replacing it issues another serial and charges its own price',()=>{
  const flags=model(`
    const s=startShift(null,9)
    s.money=1000
    const a=s.presses[0]
    const first=a.assetId
    service(s,a)
    runPress(s,a,12)
    arrangeWorkshop(s,0)
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.presses[0],x:2,y:-4,rot:0})
    if(!orderRemodel(s,plan))throw Error(reviewRemodel(plan).issue)
    const copy=deserialize(serialize(s))
    const b=copy.presses[0]
    const retained=b.assetId===first&&b.serviceCount===1&&b.health===100&&b.x===2
    copy.time=copy.remodel.until
    finishWork(copy)
    tradePress(copy,b)
    const sold=deserialize(serialize(copy)),replacement=sold.presses[0]
    const price=sold.money
    tradePress(sold,replacement)
    const commissioned=deserialize(serialize(sold))
    ;[retained,b.removed,commissioned.retiredEquipment[0].assetId===first,price-sold.money===105,
      replacement.assetId!==first,!replacement.serviceCount,replacement.kind==='trim',!replacement.removed]
  `)
  assert.deepEqual([...flags],Array(8).fill(true))
})

test('missing and duplicate machine serials or a changed founding type cannot enter the live session',()=>{
  for(const edit of ['delete s.presses[0].assetId','s.objects[0].assetId=s.presses[1].assetId',
    's.presses[1].assetId=9999','s.presses[1].kind="dieBase"']) {
    assert.throws(()=>model(`const s=startShift(null,9);${edit};deserialize(serialize(s))`),/Dateiformat/)
  }
})

test('a resumed sawmill ships 72 timber, 12 wardrobes and 12 timber from their original machines',()=>{
  const result=model(`
    let s=deserialize(serialize(automatedShift(null,9)))
    s.skills.push(24)
    s.money=2600
    s.autoOrder=false
    s.network.buyParts=true
    buildDoor(s,6)
    const quote=finishPlan(s,24)
    if(!orderRemodel(s,quote.plan)) throw Error(quote.issue)
    const installed=s=>[...s.presses,...s.objects].map(o=>[o.assetId,o.kind||o.type,o.x,o.y,o.age,o.name,o.operation,o.cost])
    const original=JSON.stringify(installed(s))
    const finish=installedFinish(s,24).assetId
    const capital=s.assetValue
    const visits=new Set()
    const trace=[]
    function snapshot(label) {
      function read(s) {
        const job=s.job
        const work=activeStations(s).map(o=>[o.health,o.phase,o.buffer,o.made,o.access])
        const assets=[...s.presses,...s.objects].map(o=>[o.health,o.phase,o.service,o.usage])
        return JSON.stringify({label,order:job&&[job.product,job.qty,job.name],work,assets,stock:s.stock,
          cart:s.cart,packing:s.packing,lift:s.lift,feeder:s.feeder,money:s.money,capital:s.assetValue})
      }
      const before=read(s)
      trace.push(before)
      s=deserialize(serialize(s))
      if(read(s)!==before||JSON.stringify(installed(s))!==original||capital!==s.assetValue) throw Error(trace.join(' → '))
      visits.add(label)
    }

    // Reorder real signed lots and discard the extra one without touching today's tooling.
    selectOrder(s,{...marketLot(s,9),qty:12})
    selectOrder(s,{...marketLot(s,24),qty:12})
    selectOrder(s,marketLot(s,9))
    editOrder(s,s.orderQueue[1],'up')
    editOrder(s,s.orderQueue[2],'remove')
    snapshot('queue')
    const orders=[[s.job.product,s.job.qty]]
    let paused
    for(let i=0;i<60*12*MONTH&&s.deliveries<3&&!s.lost;i++) {
      const job=s.job
      tick(s)
      if(s.job!==job) {
        snapshot('transition '+s.deliveries)
        if(s.job) orders.push([s.job.product,s.job.qty])
        if(s.product===24&&s.job) paused=s.presses.map(o=>o.health)
        if(s.product===24&&!s.job&&paused.some((health,i)=>s.presses[i].health!==health)) throw Error(trace.join(' → '))
      }
      if(!s.job) continue
      if(s.product===24) {
        if(activeFinisher(s)?.assetId!==finish||activeStations(s)===s.presses) throw Error(trace.join(' → '))
        for(const [stage,live] of Object.entries({work:activeStations(s)[0].made,cart:s.cart.load,packing:s.waiting,lift:s.lift.load})) {
          if(live&&!visits.has(stage)) snapshot(stage)
        }
      } else if(activeStations(s)!==s.presses) throw Error(trace.join(' → '))
    }
    snapshot('done')
    ;[orders.flat().join(','),s.deliveries,s.totalSales,s.presses.every(o=>o.made===12),installedFinish(s,24).health<100,
      ['cart','packing','work','lift'].every(v=>visits.has(v)),s.presses[0].name,s.presses[1].name,s.objects[0].type]
  `)
  assert.deepEqual([...result],['9,72,24,12,9,12',3,96,true,true,true,'Besäumsäge','Bündelstation','saw'])
})

test('manual, standing and delegated sales select the same physical cell and internal orders use the original saws',()=>{
  const result=model(`
    function available() {
      const s=automatedShift(null,9)
      s.skills.push(24)
      s.job=null
      s.lastShipment=-20
      s.money=2600
      s.autoOrder=false
      s.network.buyParts=true
      const quote=finishPlan(s,24)
      if(!orderRemodel(s,quote.plan)) throw Error(quote.issue)
      s.time=s.remodel.until
      finishWork(s)
      return deserialize(serialize(s))
    }
    const manual=available(),standing=available(),delegated=available()
    selectOrder(manual,marketLot(manual,24))
    const name=standing.contracts[24].name
    standing.network.clients[name]={orders:2,late:0,history:[{product:24,qty:12,name,income:24,penalty:0,month:0,late:false,price:standing.prices[24]}]}
    const quote=standingQuote(standing,name)
    if(!acceptStanding(standing,name,'sign',standingTerms(quote))) throw Error('contract')
    delegated.contracts[24].due=99
    delegated.contracts[24].price=500
    appointExecutive(delegated,0,'sales',1)
    setMandate(delegated,0,'sales',2)
    const proposal=executiveProposal(delegated,0,'sales')
    if(!executeProposal(delegated,proposal,true)) throw Error('delegated')
    const checks=[manual,standing,delegated].map(state=>{
      const s=deserialize(serialize(state))
      return s.job.product===24&&s.finishRun.assetId===installedFinish(s,24).assetId&&
        s.presses[0].kind==='trim'&&s.presses[1].kind==='bundle'
    })
    const own=available()
    companyOrder(own,9)
    ;[...checks,standing.job.standing,own.job.internal,own.job.product===9,activeStations(own)===own.presses]
  `)
  assert.deepEqual([...result],Array(7).fill(true))
})

test('old paid pairs and the unmatched half finish exactly once without a free permanent wardrobe line',()=>{
  const result=model(`
    let s=deserialize(${JSON.stringify(JSON.stringify(fixtures.sawmill))})
    const lease=s.finishRun.legacy&&s.job.legacyFinish&&!installedFinish(s,24)
    const [a,b]=activeStations(s)
    const before=[a.made,b.made,a.buffer,b.buffer,s.stock[24]]
    const first=s.deliveries
    for(let i=0;i<60*4*MONTH&&s.product!==9;i++) tick(s)
    s=deserialize(serialize(s))
    ;[lease,...before,s.deliveries-first,s.lastBill.qty,s.stock[24],s.product,s.presses[0].name,
      activeStations(s)===s.presses,equipmentRequired(s,24),s.objects.some(o=>isFinisher(o.type))]
  `)
  assert.deepEqual([...result],[true,2,1,1,1,10,1,12,0,9,'Besäumsäge',true,true,false])
})

test('a missing or unfinished cell never uses stock and both posts share its wear and service',()=>{
  const flags=model(`
    let s=startShift(null,9)
    s.job=null
    s.money=1000
    s.skills.push(24)
    s.network.buyParts=true
    selectOrder(s,marketLot(s,24))
    s.operators=[true,true]
    s.stock[24]=s.feeder.qty=8
    for(const type of partLists[24]) storeSupply(s,type,8)
    for(let i=0;i<100;i++) runMainLine(s,.1)
    const missing=equipmentRequired(s)&&activeStations(s).every(o=>!o.made&&!o.phase)&&s.stock[24]===8
    const offer=finishPlan(s,24)
    if(!orderRemodel(s,offer.plan)) throw Error(offer.issue)
    s=deserialize(serialize(s))
    tick(s)
    const blocked=activeStations(s).every(o=>o.state==='Umbau')&&s.stock[24]===8
    s.time=s.remodel.until
    finishWork(s)
    s.operators=[true,true]
    const press=activeFinisher(s)
    const post=activeStations(s)
    const spots=finishSpots(s,press)
    const access=[...post.map(p=>p.access),s.finishRun.pickup].every((pos,i)=>pos.join()===spots[i].join())
    post[0].phase=.99
    runMainLine(s,.2)
    const first=post[0].buffer===1&&s.stock[24]===7&&cartStock(s)===0&&press.health<100
    post[1].phase=.99
    runMainLine(s,.2)
    const second=post[0].buffer===0&&s.stock[24]===7&&cartStock(s)===1&&post.every(o=>o.health===press.health)
    press.health=20
    const cash=s.money
    service(s,press)
    const duration=press.service
    runMainLine(s,1)
    const once=duration-press.service===1&&cash-s.money===SERVICE_COST
    const resumed=deserialize(serialize(s))
    runMainLine(resumed,duration)
    const serviced=activeFinisher(resumed)
    ;[missing,blocked,access,first,second,once,serviced.health===100&&serviced.serviceCount===1,cartStock(resumed)===1]
  `)
  assert.deepEqual([...flags],Array(8).fill(true))
})

test('a changeover resumes at the same second and the fitted tooling persists for repeat orders',()=>{
  const flags=model(`
    let s=startShift(null,9)
    s.job=null
    s.money=1000
    s.skills.push(23,24)
    const quote=finishPlan(s,24)
    if(!orderRemodel(s,quote.plan)) throw Error(quote.issue)
    s.time=s.remodel.until
    finishWork(s)
    const bank=installedFinish(s,24)
    bank.tooling=23
    selectOrder(s,marketLot(s,24))
    s.operators=[true,true]
    runMainLine(s,.2)
    const left=s.setup.remaining
    const id=bank.assetId
    s=deserialize(serialize(s))
    const retained=s.setup.remaining===left&&left<s.setup.duration&&activeFinisher(s).tooling===23
    s.revision++
    bindFinisher(s)
    const ready=s.setup.remaining===left&&activeStations(s).every(o=>!o.phase&&!o.made)
    for(let i=0;i<100&&s.setup;i++) runMainLine(s,.2)
    const copy=deserialize(serialize(s))
    const done=activeFinisher(copy).tooling===24&&activeFinisher(copy).assetId===id
    copy.job=null
    selectOrder(copy,marketLot(copy,24))
    ;[retained,ready,done,!copy.setup&&activeFinisher(copy).assetId===id]
  `)
  assert.deepEqual([...flags],Array(4).fill(true))
})

test('changed, missing and stale references cannot silently redirect an active lot',()=>{
  const text=model(`
    const s=startShift(null,9)
    s.job=null
    s.money=1000
    s.skills.push(24)
    const quote=finishPlan(s,24)
    if(!orderRemodel(s,quote.plan)) throw Error(quote.issue)
    selectOrder(s,marketLot(s,24))
    serialize(s)
  `)
  for(const edit of [
    s=>{delete s.finishRun.assetId},
    s=>{delete s.finishRun},
    s=>{s.finishRun.assetId=s.objects[0].assetId},
    s=>{s.finishRun.steps[0].operation='inspect'},
    s=>{s.objects.find(o=>o.assetId===s.finishRun.assetId).tooling=9}
  ]) {
    const data=JSON.parse(text)
    edit(data.state)
    assert.throws(()=>model(`deserialize(${JSON.stringify(JSON.stringify(data))})`),/Dateiformat/)
  }
})

test('the old counteroffer, rotated table and signed backlog survive while renewals need equipment',()=>{
  const save=require('./fixtures/factory-4-negotiation.json')
  const result=model(`
    const text=serialize(deserialize(${JSON.stringify(JSON.stringify(save))}))
    const s=deserialize(text)
    const exact=serialize(s)===text
    const name=s.orderQueue[0].name
    const contract=s.network.clients[name].contract
    const future=standingJobs(s)
    const queued=s.orderQueue.map(o=>[o.product,o.qty,o.standing,o.internal,o.legacyFinish])
    s.month=contract.end-contract.interval
    const quote=standingQuote(s,name,'renew')
    if(!acceptStanding(s,name,'renew',standingTerms(quote))) throw Error('renewal')
    const renewal=standingLot(contract.renewal,contract.renewal.start)
    ;[exact,s.fittings[1].rot,s.visit.counter,JSON.stringify(queued),future.length,
      future.every(o=>o.legacyFinish),!!renewal.legacyFinish,equipmentRequired(s,renewal.product)]
  `)
  assert.deepEqual([...result],[true,1,7,'[[24,24,true,null,true],[9,12,null,true,true]]',3,true,false,true])
})
