const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('purchase quotes, automation and the invoice agree at whole-mark boundaries',()=>{
  const result=model(`
    const s=automatedShift()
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

test('accepting during changeover preserves the queue and activates each order only once',()=>{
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
      trials.push(s.job.product,s.orderQueue.length,s.orderQueue[0].product)
      s.delivered=s.job.qty
      dispatch(s)
      s.time+=6
      handleMarket(s)
      trials.push(s.job.product,s.orderQueue.length)
    }
    trials
  `)
  assert.deepEqual([...result],[1,1,2,2,0,1,1,2,2,0])
})

test('dragging by identity preserves duplicate lots and ignores a stale or dispatched drop target',()=>{
  const result=model(`
    const s=startShift()
    for(let i=0;i<4;i++) selectOrder(s,marketLot(s,0))
    const original=s.orderQueue.slice()
    const [a,b,c,d]=original
    const order=()=>s.orderQueue.map(o=>original.indexOf(o)).join('')
    moveOrder(s,a,d)
    const forward=order()
    moveOrder(s,a,b)
    const backward=order()
    editOrder(s,c,'remove')
    moveOrder(s,a,c)
    moveOrder(s,c,d)
    moveOrder(s,d,s.job)
    ;[forward,backward,order()]
  `)
  assert.deepEqual([...result],['1230','0123','013'])
})

test('monthly quotes are unique, spot lots repeat and binding jobs can move but cannot be dropped',()=>{
  const result=model(`
    let s=startShift()
    s.skills.push(1)
    const quote=s.contracts[1]
    selectOrder(s,quote)
    selectOrder(s,{...quote})
    submitTender(s,10)
    selectOrder(s,marketLot(s,0))
    selectOrder(s,marketLot(s,0))
    const [regular,binding,spot,other]=s.orderQueue
    editOrder(s,binding,'remove')
    editOrder(s,binding,'up')
    editOrder(s,regular,'down')
    editOrder(s,spot,'remove')
    editOrder(s,spot,'remove')
    const position=s.orderQueue[2]===other
    s=deserialize(serialize(s))
    const queued=s.orderQueue.map(o=>o.tender?'bid':o.spot?'spot':'quote')
    s.autoOrder=false
    s.month=12
    s.time=s.month*MONTH
    const steps=[]
    while(s.job) {
      s.delivered=s.job.qty
      dispatch(s)
      s.time+=6
      handleMarket(s)
      steps.push(s.job?.name||'idle')
      if(s.job?.name===quote.name&&(s.job.price!==quote.price||s.job.due!==quote.due)) throw Error('terms changed')
    }
    ;[position,queued.join(','),steps.join(','),[binding.name,quote.name,other.name,'idle'].join(','),s.orderQueue.length]
  `)
  const [position,queue,delivered,expected,remaining]=result
  assert.ok(position)
  assert.equal(queue,'bid,quote,spot')
  assert.equal(delivered,expected)
  assert.equal(remaining,0)
})

test('a live shift finishes the queue across a product switch with automation off',()=>{
  const result=model(`
    let s=automatedShift()
    buildDoor(s,6)
    s.skills.push(1)
    s.autoOrder=false
    selectOrder(s,marketLot(s,0))
    selectOrder(s,marketLot(s,1))
    if(!orderRemodel(s,finishPlan(s,1).plan)) throw Error('missing toolbox station')
    const receipts=[]
    for(let i=0;i<60*360&&!s.lost;i++) {
      tick(s)
      if(s.deliveries===receipts.length) continue
      receipts.push(s.lastBill.product+'/'+s.lastBill.qty)
      if(s.deliveries===1) s=deserialize(serialize(s))
    }
    ;[receipts.join(','),s.totalSales,s.job,s.orderQueue.length,s.lost]
  `)
  assert.deepEqual([...result],['0/120,0/24,1/24',168,null,0,false])
})

test('internal capacity is reserved across the full queue and released on cancellation',()=>{
  const result=model(`
    const s=startShift()
    s.skills.push(20)
    for(let i=0;i<4;i++) companyOrder(s,20)
    const count=s.orderQueue.length,full=!batchFits(s,20)
    editOrder(s,s.orderQueue[1],'remove')
    ;[count,full,batchFits(s,20),deserialize(serialize(s)).orderQueue.length]
  `)
  assert.deepEqual([...result],[3,true,true,2])
})

test('reserved shipbuilding waits for the dock without buying materials or winning further tenders',()=>{
  const result=model(`
    const s=automatedShift()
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
    const s=automatedShift()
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
    selectOrder(s,{...marketLot(s,0),routeLine:line.id})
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
    const s=automatedShift()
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

test('plans remember their terms across month-end without signing or reserving any goods',()=>{
  const results=model(`
    const s=startShift()
    grantTechnology(s,1)
    grantTechnology(s,2)
    const before=JSON.stringify([s.money,s.stock,s.orderQueue,s.job])
    for(const id of [1,2,1]) {
      onAnnouncement(s,'Ready','success','lab','launch:'+id)
      rememberOffer(s,id)
    }
    const saved=deserialize(serialize(s))
    const uncommitted=JSON.stringify([s.money,s.stock,s.orderQueue,s.job])===before
    const same=!proposalChanged(saved,1)&&!proposalChanged(saved,2)
    saved.month++
    refreshMarket(saved)
    const changed=proposalChanged(saved,1)&&proposalChanged(saved,2)
    rememberOffer(saved,1)
    const separate=!proposalChanged(saved,1)&&proposalChanged(saved,2)
    selectOrder(saved,saved.contracts[1])
    selectOrder(saved,saved.contracts[1])
    const remaining=saved.proposals.map(p=>p.product).join(',')
    forgetOffer(saved,2)
    ;[s.proposals.length,s.noticeBoard.length,uncommitted,same,changed,separate,remaining,
      saved.orderQueue.length,saved.orderQueue[0].product,saved.proposals.length]
  `)
  assert.deepEqual([...results],[2,0,true,true,true,true,'2',1,1,0])
})

test('only information expires, and accepting an offer clears only the matching release',()=>{
  const results=model(`
    const s=startShift()
    grantTechnology(s,1)
    announce(s,'Old','success','cash','shipment')
    announce(s,'Be ready','warning','lab','warning')
    announce(s,'Updated','success','cash','shipment')
    announce(s,'Ordinary','info','market','delivery')
    announce(s,'Product','success','lab','launch:1')
    const copy=deserialize(serialize(s))
    const all=copy.noticeBoard.map(n=>n.text).join(',')
    selectOrder(copy,copy.contracts[1])
    const later=deserialize(serialize(copy))
    dismissNotice(later,'warning')
    const after=deserialize(serialize(later))
    ;[all,copy.noticeBoard.length,after.noticeBoard.map(n=>n.text).join(','),s.noticeBoard.length]
  `)
  assert.deepEqual([...results],['Be ready,Updated,Product',2,'Updated',3])
})

test('one tick can announce last month’s profit and this month’s gifts without redating an old notice',()=>{
  const [before,after]=model(`
    const s=startShift()
    s.noticeBoard=[{key:'career',text:'Marktführer',level:'success',panel:'career'}]
    s.money=100000
    book(s,42.58,'Auftrag','sale')
    s.time=MONTH
    monthEnd(s)
    const saved=serialize(s)
    ;[JSON.parse(saved).state,deserialize(saved)]
  `)
  assert.deepEqual(after.noticeBoard,before.noticeBoard)
  assert.deepEqual(after.achievements,before.achievements)
  assert.deepEqual(Array.from(after.noticeBoard,n=>[n.key,n.time,n.month]),[
    ['career',undefined,undefined],['career:profit',30,0],['extra:Gold',30,1],
    ['tribute:chef-stein',30,1]
  ])

  // The reserve is measured after this month's payroll and utilities, separately from last month's profit.
  assert.equal(after.history[0].operating,42.58)
  assert.equal(after.achievements.profit.amount,42.58)
  assert.equal(after.achievements.profit.month,0)
  assert.equal(after.money,100021.58)
  assert.equal(after.achievements.reserve,undefined)
  assert.equal(after.finance.reserve.history.at(-1).cash,after.money)
  assert.equal(after.finance.reserve.since,0)
})

test('reject invalid dates, dated warnings and synthetic celebration cards on reload',()=>{
  for(const change of ['delete n.time','delete n.month','n.time=1','n.month=-1','n.month=1',
    "n.level='warning'","n.key='moment:0'",'n.events=[]']) {
    assert.throws(()=>model(`
      const s=startShift()
      celebrate(s,'Marktführer','career','career:lead')
      const n=s.noticeBoard[0]
      ${change}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})
