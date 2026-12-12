const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('purchase quotes, automation and the invoice agree at whole-mark boundaries',()=>{
  const result=model(`
    const s=startShift()
    s.purchase=null
    s.money=10.80
    s.materials[0]=1.33
    const max=affordableBlanks(s)
    handleMarket(s)
    const paid=[max,s.purchase.qty,s.purchase.cost,s.money,affordableBlanks(s)]

    // Floating point multiplication would otherwise bill 56 M for these fifty blanks.
    s.purchase=null
    s.money=55
    s.materials[0]=1.10
    const exact=affordableBlanks(s)
    handleMarket(s)
    ;[...paid,exact,s.purchase.qty,s.purchase.cost,s.money]
  `)
  assert.deepEqual([...result],[7,7,10,.8,0,50,50,55,0])
})

test('a reservation replaced in the five-second changeover never queues a phantom job',()=>{
  const result=model(`
    const trials=[]
    for(const tender of [false,true]) {
      const s=startShift()
      s.skills.push(1,2)
      selectOrder(s,{...s.contracts[1],tender})
      s.delivered=s.job.qty
      dispatch(s)
      selectOrder(s,marketLot(s,2))
      s.time+=6
      handleMarket(s)
      trials.push(s.job.product,s.nextOrder,s.nextProduct)
    }
    trials
  `)
  assert.deepEqual([...result],[2,null,null,1,null,null])
})

test('reserved shipbuilding waits for the dock without buying materials or winning further tenders',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    s.skills.push(14)
    s.month=3
    s.purchase=null
    selectOrder(s,s.contracts[14])
    s.delivered=s.job.qty
    dispatch(s)
    const cash=s.money
    s.time+=6
    handleMarket(s)
    const before=[s.job.product,stoppage(s)[1],!s.purchase,s.money===cash,tenderFor(s).product]
    buildDock(s)
    handleMarket(s)
    ;[...before,s.purchase.product,s.purchase.qty===s.job.qty,tenderFor(s).product]
  `)
  assert.deepEqual([...result],[14,'Baudock fehlt',true,true,0,14,true,14])
})

test('an automatic train also waits for a shipyard before reserving cargo',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    s.skills.push(14)
    s.network.upgrades.push(railTech)
    buildRail(s)
    Object.assign(s.rail,{auto:true,product:14,cars:1})
    const cash=s.money
    advanceRail(s,1)
    const held=!s.rail.train&&s.money===cash
    buildDock(s)
    advanceRail(s,1)
    ;[held,s.rail.train?.product]
  `)
  assert.deepEqual([...result],[true,14])
})

test('an auxiliary line can switch away from shipbuilding and afford a smaller batch',()=>{
  const result=model(`
    const s=startShift()
    s.job=s.purchase=null
    s.autoOrder=false
    s.money=1000
    s.skills.push(14)
    for(let i=0;i<3;i++)hire(s,0)
    addBuilding(s,footprint('press',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    commission(s,s.objects[0])
    const line=s.lines[0]
    line.nextProduct=14
    tick(s)
    if(line.state!=='Umbau'||s.purchase) throw Error('ordering during assembly')
    for(let i=0;i<60*12&&line.buildUntil>s.time;i++) tick(s)
    const before=[line.state,line.remaining,!s.purchase]
    s.money=10.80
    s.materials[0]=1.33
    line.nextProduct=0
    tick(s)
    ;[...before,s.purchase.product,s.purchase.qty,s.money]
  `)
  assert.deepEqual([...result],['Baudock fehlt',0,true,0,7,.8])
})

test('the bottleneck identifies staffing, funds and physical constraints at the affected station',()=>{
  const result=model(`
    const s=startShift()
    const problems=[]
    const sample=()=>problems.push(stoppage(s)?.[1]||'')
    s.presses[0].state='Material fehlt'
    sample()
    s.posts[8]=null
    sample()
    s.posts[8]=8
    s.purchase=null
    s.embargo=s.vendor
    sample()
    s.embargo=-1
    s.stock[1]=180
    sample()
    s.stock[1]=0
    s.money=0
    sample()
    s.stock[0]=10
    s.posts[5]=null
    sample()
    s.fumes=91
    sample()
    for(const p of s.presses) p.made=s.job.qty
    sample()
    problems
  `)
  assert.deepEqual([...result],['','Anlieferung · unbesetzt','Lieferant gesperrt','Zu wenig Lagerplatz',
    'Zu wenig Geld','Lager · unbesetzt','Abgase',''])
})

test('inbound works freight and trains cover demand without a second order or false shortage',()=>{
  const result=model(`
    const s=startShift()
    s.purchase=null
    s.presses[0].state='Material fehlt'
    s.money=5000
    s.job.qty=48
    s.network.upgrades.push(railTech)
    buildRail(s)
    s.rail.cars=1
    orderRail(s)
    plantAt(s,1).owned=true
    dispatchTrip(s,1,0,0,1)
    handleMarket(s)
    const reserved=[inbound(s,0,0),!s.purchase,stoppage(s)]
    s.job.qty+=5
    handleMarket(s)
    ;[...reserved,s.purchase.qty,storage(s).used]
  `)
  assert.deepEqual([...result],[48,true,null,5,53])
})

test('a supplier failure cancels only its own lorry, including after a saved direct purchase',()=>{
  const result=model(`
    const s=startShift()
    s.vendor=1
    disaster(s,'Lieferantenpleite')
    const kept=s.purchase?.qty
    s.vendor=0
    disaster(s,'Lieferantenpleite')
    const gone=!s.purchase
    beginVisit(s,1,'sell')
    advanceVisits(s,30)
    signVisit(s,0)
    const copy=deserialize(serialize(s))
    disaster(copy,'Lieferantenpleite')
    ;[kept,gone,copy.purchase?.qty,copy.purchase?.vendor]
  `)
  assert.deepEqual([...result],[120,true,24,null])
})
