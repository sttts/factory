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
  assert.deepEqual([...result],['order:538','purchase:2','holiday:118','offers:58','tender:178',540,60,240,0])
})

test('the order hover assigns stock and paid deliveries once, even when the deadline changes',()=>{
  const result=model(`
    const s=startShift()
    s.purchase=null
    s.stock[0]=114
    s.feeder.qty=15
    s.delivered=72
    s.presses[0].made=75
    s.presses[1].made=78
    selectOrder(s,{name:'Erika',product:0,qty:84,price:3,due:5})
    const read=()=>orderSummary(s,orderEntries(s))
    const snapshot=()=>{
      const {entry,lots}=read()
      return [entry.stage,...lots.map(r=>[s.orderQueue.indexOf(r.entry.order)+1,r.buy,r.incoming])]
    }
    const early=snapshot()
    s.orderQueue[0].due=14
    const late=snapshot()
    if(!orderMaterials(s,12)) throw Error('Could not order the missing blanks')
    const paid=snapshot()

    // The same lorry can cover both lots. It cannot cover a third lot as well.
    s.stock[0]=36
    const split=snapshot()
    s.stock[0]=114
    selectOrder(s,{name:'Gustav',product:0,qty:30,price:3,due:16})
    const more=snapshot()
    s.autoBuy=true
    ;({early,late,paid,split,more,automatic:snapshot()})
  `)
  assert.deepEqual(structuredClone(result),{
    early:['queued',[0,0,0],[1,12,0]],
    late:['active',[0,0,0],[1,12,0]],
    paid:['active',[0,0,0],[1,0,12]],
    split:['active',[0,0,6],[1,78,6]],
    more:['active',[0,0,0],[1,0,12],[2,30,0]],
    automatic:['active',[0,0,0],[1,0,12],[2,30,0]]
  })
})

test('one timeline per signed lot assumes timely replenishment without changing stock or purchasing',()=>{
  const result=model(`
    const s=startShift()
    s.purchase=null
    s.stock[0]=18
    s.skills.push(1)
    selectOrder(s,{name:'Erika',product:1,qty:60,price:8,due:3})
    selectOrder(s,{name:'Gustav',product:0,qty:24,price:5,due:14})
    const before=serialize(s)
    const read=()=>orderSummary(s,orderEntries(s)).lots
    const lots=read()
    const dates=rows=>rows.map(l=>l.race.load)
    const unchanged=serialize(s)===before&&scheduleOrders(s).get(s.job).issue==='Material fehlt'
    s.autoBuy=true
    const automatic=dates(read())
    s.autoBuy=false
    s.stock[0]=144
    s.stock[1]=60
    const supplied=dates(read())
    s.strike=1
    ;({unchanged,loads:dates(lots),automatic,supplied,missing:lots.map(l=>l.buy),

      // The toolbox cell is missing. Returning to the original presses can overlap its shipment.
      ordered:lots.every(l=>l.race.load!=null)&&lots[1].plan.start===lots[0].plan.load&&
        lots[2].plan.start===lots[1].plan.freeAt&&lots[2].plan.start<lots[1].plan.load,
      blocked:read().every(l=>l.race.load===null&&l.issue==='Streik')})
  `)
  assert.ok(result.unchanged&&result.ordered&&result.blocked)
  assert.deepEqual([...result.missing],[102,60,24])
  assert.deepEqual(result.loads,result.automatic)
  assert.deepEqual(result.loads,result.supplied)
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
  assert.deepEqual([...result],[null,true,true,450,true,'order',450,false,18,30,'account',
    '1 aktiv · 2 vorgemerkt','1 aktiv · 1 vorgemerkt',true,true,false])
})

test('a late tin invoice matches the payment countdown and the cash book before simultaneous bills',()=>{
  const result=model(`
    let s=startShift()
    const order=s.contracts[0]
    cancelLot(s,s.job)
    s.job=null
    selectOrder(s,order)
    s.time=(order.due+1)*MONTH+139
    s.month=Math.floor(s.time/MONTH)
    s.delivered=order.qty
    dispatch(s)
    s=deserialize(serialize(s))
    const single=nextReceivable(s)
    const strip=()=>businessItems(s).find(t=>t.key==='cash')
    const before=[order.qty,order.price,s.lastBill.penalty,single.amount,strip().title,strip().detail]

    // A second invoice is due with the cans. A third customer pays one month later.
    for(const [name,price] of [['B',4],['C',2]]) {
      s.crisis=name==='C'?2:0
      invoiceCustomer(s,{name,qty:25,price,product:0,due:s.month})
    }
    s=deserialize(serialize(s))
    const batch=nextReceivable(s),cash=s.money,group=strip()
    s.time=batch.end
    monthEnd(s)
    const amount=name=>s.ledger.find(b=>b.reason===name)?.amount
    ;[...before,group.title,group.detail,amount(order.name),amount('B'),amount('C'),
      nextReceivable(s).amount,s.money-cash,amount('Löhne'),amount('Energie und Unterhalt')]
  `)
  assert.deepEqual([...result],[84,4.43,74,298,'Zahlung','+298 M · Dez 1951',
    '2 Eingänge','+398 M · Dez 1951',298,100,undefined,50,377,-18,-3])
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
  assert.deepEqual([...result],['active',2,15,'pickup',220,232,true,'Lieferanten','Anlieferung prüfen',true,null,'2 aktiv · 0 vorgemerkt',220,false])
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
  assert.deepEqual([...result],['land',100,40,true,'plant',1,2,'Gegenangebot',null,true,'visit',9.75,null,true,12.75])
})

test('decisions precede timed work, with open offers last and a single card for the pond',()=>{
  const result=model(`
    const s=startShift()
    s.money=1000
    s.month=8
    s.time=MONTH*8+1
    s.network.holiday='verpasst'
    s.accounts.push({month:9,since:s.time,amount:50})
    openAppeal(s,'pond')
    bidForLand(s,100)
    bidForPlant(s,1,100)
    beginVisit(s,2,'sell')
    s.debt=20
    s.time+=3
    advanceAuction(s)
    advanceVisits(s,3)
    const before=businessItems(s).map(i=>i.key).join(',')
    answerAppeal(s,8,'give')
    const first=pondDeal(s)
    answerAppeal(s,8,'give',20)
    const after=businessItems(s)
    if(after.filter(i=>i.key==='pond').length!==1) throw Error('Duplicate card')
    const work=pondDeal(s)
    s.time+=aerationDays
    checkPond(s)
    const done=pondDeal(s)
    s.time+=4
    ;[before,first.left,first.detail,first.progress,after.map(i=>i.key).join(','),work.left,work.atPond,done.ready,!pondDeal(s)]
  `)
  assert.deepEqual([...result],[
    'order,purchase,auction,pond,plant:1,visit,cash,credit,offers,tender',112,'Fehlbetrag · 20 M',5/6,
    'order,purchase,auction,plant:1,visit,pond,cash,credit,offers,tender',20,true,true,true
  ])
})

test('cargo clocks track individual routes and drop off after delivery, including rail unloading',()=>{
  const result=model(`
    const s=startShift()
    s.money=3000
    for(const p of s.network.plants) p.owned=true
    tradeVehicle(s,fleetOffer(s,0,0,0).token)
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

test('train, car and truck each move for two seconds while one day passes',()=>{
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
  assert.deepEqual([...result],[100,200,200,2,2,2,2,2])
})

test('stock coverage follows the leading press and only lines using the incoming material',()=>{
  const result=model(`
    const s=startShift()
    const stock=()=>purchaseSummary(s).stock
    const initial=stock()
    s.lastReceipt=0
    s.stock[0]=6
    s.purchase={qty:24,product:0,vendor:0,arrives:9}
    const before=serialize(s)
    const single=stock()
    if(serialize(s)!==before) throw Error('forecast changed the order')
    s.presses[1].speed=2
    const faster=stock()
    const l={id:1,product:1,remaining:12,qty:24,parts:0,packed:0,crew:[0],phase:0,speed:1}
    s.lines.push(l)
    const other=stock()
    l.product=0
    const shared=stock()
    l.packed=l.remaining
    s.presses[1].phase=.5
    const last=stock()
    s.purchase.product=1
    s.stock[1]=7
    const idle=stock()
    ;[initial.qty,initial.cover,single.qty,single.cover,faster.cover,other.cover,shared.cover,last.cover,
      idle.id,idle.qty,idle.cover]
  `)
  assert.deepEqual([...result],[0,null,6,12/1.22,12/2.26,12/2.26,12/(2.26+.98),11/2.26,1,7,null])
})

test('only the next load of the same material can bridge a gap before a supplier arrives',()=>{
  const result=model(`
    const s=startShift()
    s.lastReceipt=0
    s.purchase={qty:24,product:0,vendor:0,arrives:9}
    s.rail={received:0,train:{product:0,cars:2,unloaded:0,elapsed:12}}
    const wagon=purchaseSummary(s)
    const trip={from:1,to:0,material:0,qty:6,type:0,leg:0,offset:0,wait:0}
    s.network.trips.push(trip)
    for(let i=0;i<3600&&deliveryClock(trip).left>2;i++) drive(s,trip,step)
    const truck=purchaseSummary(s)
    trip.returning=true
    advanceRail(s,7)
    const second=purchaseSummary(s)
    s.rail.train.product=1
    const vendor=purchaseSummary(s)
    ;[wagon.source,wagon.incoming,wagon.stock.qty,truck.source,Math.round(truck.left),
      second.source,second.stock.qty,Math.round(second.left),vendor.source,vendor.left]
  `)
  assert.deepEqual([...result],['Güterzug',24,0,'Werksverkehr',2,'Güterzug',24,5,'Lieferant',18])
})

test('the order warning considers supplier lead time and disappears once the remaining job is covered',()=>{
  const result=model(`
    const s=startShift()
    s.purchase=null
    s.autoOrder=false
    s.stock[0]=6
    const warning=()=>purchaseSummary(s).stock.orderLead
    const slow=warning()
    chooseVendor(s,2)
    const fast=warning()
    s.stock[0]=0
    const empty=warning()
    s.stock[0]=2
    for(const p of s.presses) p.made=s.job.qty-2
    const covered=warning()

    // Two pieces still need pressing. The next signed lot starts inside the express delivery window.
    s.delivered=s.job.qty-2
    selectOrder(s,{...marketLot(s,0),qty:24})
    const more=warning()
    for(const p of s.presses) p.made=s.job.qty
    ;[slow,fast,empty,covered,more,purchaseSummary(s).stock.cover]
  `)
  assert.deepEqual([...result],[18,undefined,6,undefined,6,null])
})

test('a long trip from the gate to the press can make a refill due before the lorry alone would',()=>{
  const results=model(`
    const rows=[]
    for(const layout of [0,1]) {
      const s=startShift(null,0,112350)
      arrangeWorkshop(s,layout)
      s.lastReceipt=0
      s.purchase=null
      s.autoBuy=true
      s.stock[0]=23
      s.feeder.qty=20
      s.job.qty=84
      const plan=purchaseWindow(s,stockForecast(s,0))
      if(plan.lead<=motionSeconds(deliveryDays(s.vendor))) throw Error('Missing local travel')
      checkSupplies(s)
      rows.push([plan.margin<=motionSeconds(1),s.purchase?.qty||0])
    }
    rows
  `)
  assert.deepEqual(structuredClone(results),[[false,0],[true,61]])
})

test('a different grade can be ordered while the first truck is on the road',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,1)
    s.lastReceipt=0
    s.purchase=null
    s.autoBuy=true
    s.stock[0]=32
    s.feeder.qty=24
    s.job.qty=84
    const plan=()=>purchaseWindow(s,stockForecast(s,0))
    const free=plan()
    if(!orderMaterials(s,12,1)) throw Error('No steel order')
    const booked=plan()
    s.stock[0]=16
    checkSupplies(s)
    const bookedRaw=supplierQuantity(s,0)
    checkSupplies(s)
    s=deserialize(serialize(s))
    const again=plan()
    ;[free.margin>booked.margin,booked.slotWait>0,again.missing,s.purchase.product,
      supplierQuantity(s,1),bookedRaw,supplierQuantity(s,0)]
  `)
  assert.deepEqual([...result],[true,true,0,1,12,68,68])
})

test('a truck can reach the gate in time and still leave a gap at the press',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,1)
    sharedBreaks(s,false)
    s.smoking='Verbot'
    s.autoBuy=s.autoOrder=s.talks=false
    s.lastReceipt=0
    s.purchase=null
    s.stock[0]=s.feeder.qty=12
    s.job.qty=84
    s.money=1000
    if(!orderMaterials(s,72,0)) throw Error('No paid delivery')
    const report=()=>{
      const stock=stockForecast(s,0),loads=incomingSupplies(s,0)
      const row=materialSchedule(s,orderOutlook(s)).find(r=>r.stock.id===0)
      const gap=supplyGap(stock,loads)
      return [loads[0].left<stock.cover,loads[0].readyIn>stock.cover,
        gap?.incoming===loads[0],row.slack<0,productionDiagnosis(s).ranked.some(r=>r.id==='stock:0')]
    }
    const before=report()
    s=deserialize(serialize(s))
    ;[before,report()]
  `)
  assert.deepEqual(structuredClone(results),Array.from({length:2},()=>[true,true,true,true,true]))
})

test('a timely starter pallet covers the whole lot when the remaining sheets are not needed',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,1)
    s.purchase=null
    s.stock[0]=s.feeder.qty=12
    s.job.qty=34
    s.money=1000
    if(!orderMaterials(s,32,0)) throw Error('No paid delivery')
    const report=()=>{
      const stock=stockForecast(s,0),loads=incomingSupplies(s,0)
      const row=materialSchedule(s,orderOutlook(s)).find(r=>r.stock.id===0)
      const bands=materialRail(row).bands
      return [loads[0].readyIn>stock.cover,loads[0].firstQty,
        row.stock.supply?.incoming.incoming,row.stock.supply?.incoming.readyIn===loads[0].left,
        row.slack>0,!supplyGap(stock,loads),bands.filter(b=>b.shipmentEnd).length,bands.filter(b=>b.progress!=null).length]
    }
    const before=report()
    s=deserialize(serialize(s))
    ;[before,report()]
  `)
  assert.deepEqual(structuredClone(results),Array.from({length:2},()=>[true,24,24,true,true,true,1,1]))
})

test('paid loads have independent progress, with late gaps and unloading kept out of available stock',()=>{
  const result=model(`
    const stock={id:0,qty:15,rate:1.25,cover:24}
    const row={stock,available:15,needed:42,places:{inbound:27,unloading:0},
      plan:{lead:30,slotWait:0},orderBy:null,loads:[
        {source:'Lieferant',incoming:12,left:4,readyIn:8,duration:20},
        {source:'Güterzug',incoming:15,left:34,readyIn:46,duration:46}
      ]}
    const project=r=>[r.fill,r.marker,r.bands.map(b=>[b.kind,b.from,b.to,b.progress])]
    const first=project(materialRail(row))
    row.orderBy=-2
    row.loads[0].left=2
    row.loads[0].readyIn=6
    const after=project(materialRail(row))
    const receiving={...row,stock:{...stock,qty:27},receipt:{source:'Wird entladen',incoming:12,left:0,receiving:true},
      places:{inbound:15,unloading:12},loads:row.loads.slice(1)}
    const afterGate=project(materialRail(receiving))
    receiving.places.unloading=0
    receiving.available=27
    receiving.stock.cover=43.2
    receiving.receipt=null
    const stored=project(materialRail(receiving))
    ;[first[0]<stored[0],first[1]===null,after[1]>after[0],
      first[2].map(b=>b[0]).join('/'),first[2][0][3]<after[2][0][3],
      first[2][2][3]===after[2][2][3],afterGate[0]===after[0],afterGate[2][0][3],
      !stored[2].some(b=>b[3]===1)]
  `)
  assert.deepEqual([...result],[true,true,true,'inbound/gap/late',true,true,true,1,true])
})

test('the first blue marker reaches its bracket when the express truck physically reaches the bay',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.lastReceipt=0;s.job.qty=48;s.stock[0]=s.feeder.qty=15
    s.purchase={qty:18,product:0,vendor:2,dock:4,ordered:0,arrives:2}
    const read=()=>{
      const pose=receivingPosition(s)
      const row=materialSchedule(s,orderOutlook(s)).find(r=>r.stock.id===0)
      const dock=receivingBay(s.purchase.dock,s)
      const load=materialRail(row).bands.find(b=>b.kind!=='gap')
      return [pose?.y===dock[1],load.progress,row.available]
    }
    s.time=1
    const approaching=read()
    s.time=1.25
    const atDock=read()
    s=deserialize(serialize(s))
    ;[approaching[0],approaching[1]>0&&approaching[1]<1,atDock,read()]
  `)
  assert.deepEqual(structuredClone(result),[false,true,[true,1,15],[true,1,15]])
})

test('one express load stays blue through departure and only turns green once stored',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,vendor:2,lastReceipt:0,autoBuy:false,autoOrder:false,talks:false})
    s.job.qty=72;s.stock[0]=s.feeder.qty=15
    if(!orderMaterials(s,36,0)) throw Error('Could not book the load')
    const stages=[]
    const read=()=>{
      const row=materialSchedule(s,orderOutlook(s)).find(r=>r.stock.id===0)
      const band=materialRail(row).bands.find(b=>b.shipmentEnd)
      return [s.purchase?'truck':s.receipt?'unloading':'stored',!band?'green':band.progress===1?'parked':'blue']
    }
    for(let i=0;i<800;i++) {
      const [step,color]=read(),stage=step+':'+color
      if(stages.at(-1)!==stage) stages.push(stage)
      tick(s)
    }
    stages
  `)
  assert.deepEqual([...result],['truck:blue','truck:parked','unloading:parked','stored:green'])
})

test('a paid surplus keeps its delivery marker beside fully covered demand',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,vendor:0,lastReceipt:0,autoBuy:false,autoOrder:false})
    s.job.qty=24
    s.stock[0]=s.feeder.qty=30
    if(!orderMaterials(s,12,0)) throw Error('Could not book the paid surplus')
    const row=materialSchedule(s,orderOutlook(s)).find(r=>r.stock.id===0)
    const rail=materialRail(row),band=rail.bands[0]
    ;[row.available,row.needed,rail.marker,Math.abs(rail.fill-30/42)<.01,
      rail.bands.length,band.kind,band.to,Number.isFinite(band.progress)]
  `)
  assert.deepEqual([...result],[30,24,null,true,1,'inbound',1,true])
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
    ;[blocked,fixed,compare,before.left,before.duration,received.ready,stock,s.vendor,nextSupplierTruck(s).vendor,
      balance-s.money===cost,after.duration,after.filling,s.reorderProduct]
  `)
  assert.deepEqual([...result],[0,true,true,4,4,true,0,2,2,true,6,true,undefined])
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
