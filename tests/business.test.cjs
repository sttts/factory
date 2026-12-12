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
  assert.deepEqual([...result],['order:1076','holiday:236','offers:116','tender:356','purchase:4',1080,120,480,0])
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
      line.duration===gate.duration,truck.title,truck.left,items[0].detail,items[0].left,
      items.some(t=>t.key.startsWith('line:'))]
  `)
  assert.deepEqual([...result],['active',2,15,'pickup',440,464,true,'Wareneingang',null,'2 aktiv · 0 vorgemerkt',440,false])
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
      counter.title,counter.duration,visit.panel,visit.left,meeting.left,item('visit').left]
  `)
  assert.deepEqual([...result],['land',100,80,true,'plant',1,4,'Gegenangebot',null,'visit',9.75,null,12.75])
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
