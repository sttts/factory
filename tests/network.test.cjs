const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a seller counters and honours the agreed price even after a market change',()=>{
  const results=model(`
    const s=startShift()
    s.money=900
    const p=plantAt(s,1)
    bidForPlant(s,1,430)
    if(bidForPlant(s,1,500)) throw Error('Zweites Gebot')
    for(let i=0;i<60*5;i++)tick(s)
    const counter=p.counter
    bidForPlant(s,1,counter)
    s.network.reputation=0
    const copy=deserialize(serialize(s))
    for(let i=0;i<60*5;i++){tick(s);tick(copy)}
    ;[counter,p.owned,s.money,serialize(copy)===serialize(s),bidForPlant(s,1,500)]
  `)
  assert.deepEqual([...results],[451,true,449,true,false])
})

test('the seller rechecks funds, unowned works cannot dispatch and incoming stock reserves real space',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=500
    bidForPlant(s,1,480)
    s.money=250
    answerOffer(s,p)
    const refused=(!p.owned&&!dispatchTrip(s,1,0,0,1))
    s.money=1000
    bidForPlant(s,1,p.counter)
    answerOffer(s,p)
    s.stock[0]=56
    const before=wealth(s)
    dispatchTrip(s,1,0,0,1)
    const cargo=s.network.trips[0].qty
    const change=before-wealth(s)
    const space=storage(s).free
    for(let i=0;i<60*15;i++)tick(s,step/secondsPerDay)
    ;[refused,cargo,change,space,s.network.mileage,s.network.trips[0].returning,p.stock[0]]
  `)
  assert.deepEqual([...results],[true,4,3,0,1,true,20])
})

test('all road paths are continuous between the four gates and cargo arrives exactly once',()=>{
  const success=model(`
    const s=startShift()
    for(const p of s.network.plants) p.owned=true
    for(let a=0;a<4;a++) for(let b=0;b<4;b++) {
      if(a===b)continue
      const path=itinerary(a,b)
      if(path[0].join()!==sites[a].gate.join()||path.at(-1).join()!==sites[b].gate.join())throw Error('Werkstor')
      for(let i=1;i<path.length;i++){
        const [x,y]=path[i-1],[u,v]=path[i]
        if((x!==u)===(y!==v))throw Error('Fahrweg')
      }
    }
    s.money=2000
    dispatchTrip(s,1,3,0,1)
    for(let i=0;i<300;i++)tick(s,step/secondsPerDay)
    const copy=deserialize(serialize(s))
    for(let i=0;i<60*52;i++){tick(s);tick(copy)}
    ;[s.network.mileage,plantAt(s,3).stock[0],s.network.trips.length,serialize(copy)===serialize(s)]
  `)
  assert.deepEqual([...success],[1,8,0,true])
})

test('a monthly service waits for output, can be cancelled and never duplicates goods',()=>{
  const r=model(`
    const s=startShift()
    const p=plantAt(s,1)
    p.owned=true
    p.stock.fill(0)
    s.money=10000
    toggleRoute(s,1,0,0,1)
    const delayed=s.network.trips.length
    for(let i=0;i<60*32;i++)tick(s)
    const qty=s.network.trips[0].qty
    toggleRoute(s,1,0,0,1)
    for(let i=0;i<60*69;i++)tick(s)
    ;[delayed,qty,p.produced,s.network.routes.length,s.network.mileage]
  `)
  assert.deepEqual([...r],[0,24,72,0,1])
})

test('intermediate work requires staff and supplies a downstream machine before the main line can use its part',()=>{
  const result=model(`
    const s=startShift()
    s.money=12000
    const stamp=footprint('stamp',8,8,0)
    const join=footprint('join',10,7,0)
    if(addBuilding(s,join))throw Error('ohne Forschung')
    learn(s,1)
    for(let i=0;i<60*61;i++)tick(s)
    addBuilding(s,stamp);addBuilding(s,join)
    tick(s)
    if(!s.objects.every(o=>o.status==='Umbau')) throw Error('missing assembly')
    for(let i=0;i<60*12;i++) tick(s)
    const idle=s.objects.every(o=>o.status==='Personal fehlt')
    for(let i=0;i<2;i++){s.applicants[0].job='Fertigung';hire(s,0)}

    // Begin with one sheet on the stamping pallet. The only driver still has to deliver the housing.
    s.stock[1]=1
    s.partLoads.push({type:'blank',product:1,qty:1,to:-cell(stamp.x,stamp.y)})
    s.network.buyParts=false
    const missing=processReady(s,{},true,1)
    for(let i=0;i<60*60&&!s.network.parts.join;i++)tick(s)
    const part=s.network.parts.join
    const ready=processReady(s,{},true,1)
    consumeParts(s,1)
    ;[idle,missing,part,ready,s.network.parts.join]
  `)
  assert.deepEqual([...result],[true,false,1,true,0])
})

test('dependent technologies require both parents, further automation leaves the product list intact',()=>{
  const r=model(`
    const s=startShift()
    s.month=releaseMonth(1960)
    s.money=50000
    s.skills.push(1)
    learn(s,3)
    const blocked=!s.research
    s.skills.push(2)
    learn(s,3)
    const active=s.research.id
    for(let i=0;i<6;i++)monthEnd(s)

    // Older releases already include roller conveyors. Research the next automation step.
    const manual=s.skills.length
    adoptStandards(s)
    const known=s.skills.join()
    learn(s,10)
    const process=s.research.id
    for(let i=0;i<3;i++)monthEnd(s)
    ;[blocked,active,manual,hasTech(s,3),hasTech(s,9),process,hasTech(s,10),s.skills.join()===known,
      serialize(deserialize(serialize(s)))===serialize(s)]
  `)
  assert.deepEqual([...r],[true,3,4,true,true,10,true,true,true])
})

test('Christmas rush fee is immediate, once only and separate from the full order and its payment',()=>{
  const states=model(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      const s=startShift(null,id,112350),order=s.job,qty=order.qty,due=order.due,initial=s.money
      s.delivered=23
      holidayDelivery(s)
      if(s.money!==initial||s.network.holiday!=='offen') throw Error('early')
      s.delivered=24
      holidayDelivery(s)
      holidayDelivery(s)
      if(s.job!==order||order.qty!==qty||order.due!==due||s.settlements.rows.length) throw Error('receipt')
      const late=startShift(null,id,112350)
      late.month=2
      late.delivered=24
      holidayDelivery(late)
      return s.money===initial+32&&s.ledger[0].reason.startsWith('Weihnachts-Eilauftrag · ')&&
        late.network.holiday==='verpasst'&&late.money===initial&&late.job.qty===qty
    })
  `)
  assert.deepEqual([...states],[true,true,true,true])
})

test('a tender receipt keeps the actual bid, opponent and customer history through price changes and reloads',()=>{
  const results=model(`
    const s=startShift(),n=s.network,t=tenderFor(s)
    n.clients[t.name]={orders:2,late:1}
    submitTender(s,5)
    const b=n.tenderResult
    const {loyalty,rebate,total}=tenderScore(b)
    if(b.price!==tenderPrice(t,5)||b.price!==s.orderQueue[0].price||b.rival!==siteFor(n.plants[0]).name) throw Error('award')
    n.reputation=0
    n.clients[t.name].orders=6
    s.prices[t.product]=1
    submitTender(s,0)
    const copy=deserialize(serialize(s))
    const saved=copy.network.tenderResult
    if(JSON.stringify(b)!==JSON.stringify(saved)||tenderFor(copy).price===saved.price) throw Error('receipt changed')
    delete n.tenderResult
    const legacy=deserialize(serialize(s))
    submitTender(legacy,10)
    ;[saved.reputation,saved.orders,saved.late,loyalty,rebate,total,saved.threshold,
      legacy.network.decision===n.decision,legacy.orderQueue.length,!!legacy.network.tenderResult]
  `)
  assert.deepEqual([...results],[40,2,1,4,15,59,52,true,1,false])
})

test('tenders reject invalid offers, cap repeat business, award ties and never enqueue a lost lot',()=>{
  const results=model(`
    const s=startShift(),n=s.network,t=tenderFor(s)
    n.clients[t.name]={orders:13,late:3}
    n.reputation=39
    submitTender(s,1)
    if(n.tenderResult) throw Error('invalid discount')
    submitTender(s,0)
    const copy=deserialize(serialize(s))
    const loss=copy.network.tenderResult
    submitTender(copy,10)
    const tie=startShift()
    tie.network.reputation=52
    submitTender(tie,0)
    const next=startShift()
    next.month=3
    submitTender(next,10)
    ;[tenderScore(loss).loyalty,tenderScore(loss).total,loss.price===t.price,copy.orderQueue.length,
      tie.orderQueue.length,next.network.tenderResult.round,next.network.tenderResult.discount]
  `)
  assert.deepEqual([...results],[12,51,true,0,1,1,10])
})

test('a forged award cannot replace the customer, the point comparison or the delivery counts on reload',()=>{
  for(const field of ['name=null','threshold=0','round=8','late=1','reputation=101','discount=-5','product=-1']) {
    assert.throws(()=>model(`
      const s=startShift()
      submitTender(s,5)
      s.network.tenderResult.${field}
      deserialize(serialize(s))
    `),/Dateiformat/,field)
  }
})

test('Christmas premium, tender and reputation depend on actual deliveries and player choices',()=>{
  const r=model(`
    const a=startShift(),b=startShift()
    for(let i=0;i<60*65;i++){
      if(i===660)buildDoor(b,6)
      tick(a);tick(b)
    }
    submitTender(a,0)
    submitTender(b,10)
    const name=b.orderQueue[0].name
    selectOrder(b,marketLot(b,0))
    ;[a.network.holiday,b.network.holiday,b.ledger.filter(l=>l.reason.includes('Weihnachts-Eilauftrag')).length,
      !!a.orderQueue.length,b.orderQueue[0].tender,b.orderQueue[0].name===name,b.orderQueue[1].spot]
  `)
  assert.deepEqual([...r],['verpasst','geliefert',1,false,true,true,true])
})

test('a land sale may not isolate the second row, invalid trips are rejected and older saves migrate',()=>{
  const r=model(`
    const s=startShift()
    s.money=10000
    buyPlot(s,6)
    const count=s.plots
    buyPlot(s,0);buyPlot(s,6);sellPlot(s,0)
    const owned=s.plots
    s.network.routes.push({from:2,to:0,type:1,material:2})
    let rejected=false
    try{deserialize(serialize(s))} catch {rejected=true}
    delete s.network
    const migrated=deserialize(JSON.stringify({format:'factory-1',state:{...s,doors:[...s.doors]}}))
    ;[count,owned,rejected,migrated.network.plants.length]
  `)
  assert.deepEqual([...r],[0,2,true,9])
})
