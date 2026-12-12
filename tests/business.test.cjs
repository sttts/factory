const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('the first order lasts through its due month and older saves keep the same deadlines',()=>{
  const result=model(`
    const s=startShift()
    s.time=1
    const before=serialize(s)
    const items=businessItems(s)
    if(before!==serialize(s)) throw Error('display changed the simulation')
    delete s.job.since
    const copy=deserialize(serialize(s))
    copy.time=copy.job.due*MONTH
    copy.month=copy.job.due
    const remaining=businessItems(copy)[0].left
    extendContract(copy)
    const extension=businessItems(copy)[0].left
    copy.time=(copy.job.due+1)*MONTH
    ;[...items.map(t=>t.key+':'+t.left),items[0].duration,remaining,extension,businessItems(copy)[0].left]
  `)
  assert.deepEqual([...result],['order:1076','purchase:4','lab:null','holiday:236','offers:116','tender:356',1080,120,480,0])
})

test('one summary tracks the nearest deadline while bids and spot lots remain available',()=>{
  const result=model(`
    let s=startShift()
    s.time=15
    selectOrder(s,marketLot(s,0))
    const spot=businessItems(s)
    submitTender(s,10)
    s=deserialize(serialize(s))
    const booked=businessItems(s)
    const contracts=orderEntries(s)
    s.delivered=s.job.qty
    dispatch(s)
    s.time+=6
    handleMarket(s)
    const active=businessItems(s)
    const receipt=active.find(t=>t.key==='cash')
    ;[contracts[1].left,spot.some(t=>t.key==='tender'),spot.some(t=>t.key==='offers'),
      booked[0].duration,booked.some(t=>t.key==='offers'),active[0].key,active[0].duration,
      active.some(t=>t.key==='next'),receipt.left,receipt.duration,receipt.panel,
      booked[0].detail,active[0].detail,s.job.spot,s.orderQueue[0].tender,booked.some(t=>t.key==='next')]
  `)
  assert.deepEqual([...result],[null,true,true,900,true,'order',900,false,36,60,'account',
    '1 aktiv · 2 vorgemerkt','1 aktiv · 1 vorgemerkt',true,true,false])
})

test('a side line stays on the same contract until pickup and a waiting supplier loses its arrival timer',()=>{
  const result=model(`
    const s=startShift()
    s.time=10
    const lot={product:0,customer:customers[0],qty:24,due:3,since:4}
    s.lines.push({...lot,id:2,remaining:9})
    const line=orderEntries(s).find(t=>t.line===2)
    s.lines[0].remaining=0
    s.freight=[{...lot,line:2,elapsed:0}]
    const items=businessItems(s)
    const gate=orderEntries(s).find(t=>t.line===2),truck=items.find(t=>t.key==='purchase')
    ;[line.stage,line.line,line.done,gate.stage,gate.left,gate.duration,
      line.duration===gate.duration,truck.title,truck.detail,truck.waiting,truck.left,items[0].detail,items[0].left,
      items.some(t=>t.key.startsWith('line:'))]
  `)
  assert.deepEqual([...result],['active',2,15,'pickup',440,464,true,'Lieferanten','Anlieferung prüfen',true,null,'2 aktiv · 0 vorgemerkt',440,false])
})

test('auction extensions, counteroffers and appointments keep their own targets and clocks',()=>{
  const result=model(`
    const s=startShift()
    s.money=1000
    bidForLand(s,100)
    bidForPlant(s,1,100)
    beginVisit(s,2,'sell')
    s.time=3
    advanceAuction(s)
    advanceVisits(s,3)
    const item=key=>businessItems(s).find(t=>t.key===key)
    const bid=item('auction'),offer=item('plant:1'),visit=item('visit')
    s.time=4
    advanceNetwork(s,0)
    advanceVisits(s,20)
    const meeting=item('visit'),counter=item('plant:1')
    returnFromVisit(s)
    ;[bid.panel,bid.id,bid.left,bid.detail.startsWith('Überboten'),offer.panel,offer.id,offer.left,
      counter.title,counter.duration,counter.ready,visit.panel,visit.left,meeting.left,meeting.ready,item('visit').left]
  `)
  assert.deepEqual([...result],['land',100,80,true,'plant',1,4,'Gegenangebot',null,true,'visit',9.75,null,true,12.75])
})

test('cargo clocks track individual routes and drop off after delivery, including rail unloading',()=>{
  const result=model(`
    const s=startShift()
    s.money=3000
    for(const p of s.network.plants) p.owned=true
    dispatchTrip(s,1,0,0,0)
    dispatchTrip(s,1,2,0,0)
    s.rail={product:0,cars:2,received:0,train:{product:0,cars:2,unloaded:0,elapsed:0}}
    const trips=businessItems(s).filter(t=>t.panel==='fleet')
    for(let i=0;i<120;i++) drive(s,s.network.trips[0],step)
    const after=businessItems(s).find(t=>t.key===trips[0].key)
    while(!s.network.trips[0].returning) drive(s,s.network.trips[0],step)
    advanceRail(s,20)
    const cargo=businessItems(s).find(t=>t.key==='rail')
    advanceRail(s,5)
    ;[...trips.map(t=>t.key),Math.round(trips[0].left-after.left),Math.round(cargo.left),
      businessItems(s).some(t=>t.key==='trip:1:0'||t.key==='rail')]
  `)
  assert.deepEqual([...result],['trip:1:0','trip:1:2',2,4,false])
})

test('train, car and truck each move for two seconds while only half a day passes',()=>{
  const result=model(`
    const s=startShift()
    s.money=3000
    plantAt(s,1).owned=true
    dispatchTrip(s,1,0,0,0)
    beginVisit(s,2,'sell')
    s.rail={product:0,cars:2,received:0,train:{product:0,cars:2,unloaded:0,elapsed:0}}
    const clocks=()=>Object.fromEntries(businessItems(s).map(b=>[b.key,b.left]))
    const before=clocks()
    for(let i=0;i<120;i++) tick(s,step/secondsPerDay)
    const after=clocks()
    const losses=['order','offers','trip:1:0','visit','rail'].map(k=>Math.round((before[k]-after[k])*100)/100)
    ;[Math.round(s.time*100),Math.round(s.visit.elapsed*100),Math.round(s.rail.train.elapsed*100),...losses]
  `)
  assert.deepEqual([...result],[50,200,200,2,2,2,2,2])
})

test('supplier quotes never reprice a truck and arrival offers to reorder the same material',()=>{
  const result=model(`
    let s=startShift()
    s.autoBuy=false
    const original=JSON.stringify(s.purchase)
    s.embargo=1
    chooseVendor(s,1)
    const blocked=s.vendor
    chooseVendor(s,2)
    const fixed=original===JSON.stringify(s.purchase)
    const compare=offer(s,0,0)<offer(s,0,1)&&offer(s,0,1)<offer(s,0,2)&&offer(s)===offer(s,0,2)
    const before=purchaseSummary(s)
    for(let i=0;i<1200&&s.purchase;i++) tick(s,step/secondsPerDay)
    s=deserialize(serialize(s))
    const received=purchaseSummary(s)
    const stock=s.reorderProduct
    const cost=blankCost(s,0,12),balance=s.money
    orderMaterials(s,12)
    const after=purchaseSummary(s)
    ;[blocked,fixed,compare,before.left,before.duration,received.ready,stock,s.vendor,s.purchase.vendor,
      balance-s.money===cost,after.duration,after.filling,s.reorderProduct]
  `)
  assert.deepEqual([...result],[0,true,true,8,8,true,0,2,2,true,12,true,undefined])
})

test('research interpolates from the signing day, resumes older projects and remembers the result',()=>{
  const result=model(`
    let s=startShift()
    s.time=10
    learn(s,1)
    const progress=()=>researchSummary(s).progress
    const start=progress()
    s.time=20
    s=deserialize(serialize(s))
    const part=progress()
    s.time=MONTH
    monthEnd(s)
    const half=progress()

    // Earlier saves stored only the technique and outstanding months.
    s.research={id:1,remaining:1}
    s=deserialize(serialize(s))
    s.time+=MONTH/2
    const legacy=progress()
    s.time=2*MONTH
    monthEnd(s)
    s=deserialize(serialize(s))
    const ready=researchSummary(s)
    s.money=1000
    learn(s,2)
    ;[start,part,half,legacy,ready.ready,ready.target,ready.id,s.research.id,s.completedResearch,progress()]
  `)
  assert.deepEqual([...result],[0,.25,.5,.75,true,'product',1,2,undefined,0])
})

test('completed work points to offers, construction or the appropriate operating window',()=>{
  const result=model(`
    const s=startShift()
    s.delivered=s.job.qty
    dispatch(s)
    const next=businessItems(s)[0]
    const targets=[9,10,11,12,13,14,15,16,jitTech,railTech,productTech(14)].map(id=>{
      s.completedResearch=id
      const item=researchSummary(s)
      return item.device||item.target
    })
    ;[next.ready,...targets]
  `)
  assert.deepEqual([...result],[true,'conveyor','crane','spares','fleet','control','fleet','parts','production','production','rail','product'])
})

test('a successful bid keeps the correct factory reachable after the reply and reload',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    bidForPlant(s,1,1000)
    s.time=plantAt(s,1).offer.reply
    advanceNetwork(s,0)
    const copy=deserialize(serialize(s))
    const [item]=businessItems(copy).filter(t=>t.key==='plant:1')
    ;[plantAt(copy,1).owned,item.panel,item.id,item.ready,item.title,item.left]
  `)
  assert.deepEqual([...result],[true,'plant',1,true,'Verwalten',null])
})
