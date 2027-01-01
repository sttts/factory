const test = require('node:test')
const assert = require('node:assert/strict')
const model = require('./model.cjs')

test('each projected axis has the same length and every pair encloses 120 degrees', () => {
  const axes=model('[iso(1,0),iso(0,1),iso(0,0,1)]')
  for (const [i,a] of axes.entries()) for (const [j,b] of axes.entries()) {
    const product=a[0]*b[0]+a[1]*b[1]
    assert.ok(Math.abs(product-(i===j?2304:-1152))<1e-8)
  }
})

test('a worker walks at normal speed and the press strokes twice per finished part', () => {
  const result=model(`
    const s=startShift(),p=s.presses[0]
    let strokes=0
    for(let i=0;i<8*60;i++) {
      const phase=motionPhase(p.phase)
      tick(s,step/secondsPerDay)
      if(motionPhase(p.phase)<phase) strokes++
    }
    ;[employee(s,8).agent.distance,strokes,p.made,p.buffer]
  `)
  assert.ok(result[0]>6&&result[0]<8)
  assert.deepEqual([...result.slice(1)],[4,2,2])
})

test('a partial trolley handoff survives a reload and counts each pair once', () => {
  const result=model(`
    let s=startShift()
    s.cart.load=2
    const run=seconds=>{for(let i=0;i<seconds*60;i++) tick(s,step/secondsPerDay)}
    run(3.5)
    const progress=s.cart.handoff
    s=deserialize(serialize(s))
    const resumed=progress>.5&&s.cart.handoff===progress
    run(1)
    const first=[s.cart.load,s.waiting]
    run(4)
    ;[resumed,...first,s.cart.load,s.waiting+s.packed,s.cart.handoff]
  `)
  assert.deepEqual([...result],[true,1,1,0,2,0])
})

test('every company car keeps its class to 80 percent of its upgrade threshold across reload', () => {
  const ranks=model(`
    let s=startShift()
    const rank=()=>directorCars.indexOf(companyCar(s))
    const at=capital=>{
      s.money+=capital-wealth(s)
      checkLandmarks(s)
      return rank()
    }
    const result=[rank()]
    for(const {at:threshold} of directorCars.slice(1)) {
      const floor=threshold*.8
      result.push(at(threshold-.01),at(threshold),at(threshold-.01),at(floor))
      s=deserialize(serialize(s))
      result.push(rank(),at(floor-.01),at(threshold-.01),at(threshold))
    }
    borrow(s,100,true)
    if(!s.debt) throw Error('Kredit fehlt')
    result.push(rank(),at(22000),at(2000))
    result
  `)
  assert.deepEqual([...ranks],[0,
    0,1,1,1,1,0,0,1,
    1,2,2,2,2,1,1,2,
    2,3,3,3,3,2,2,3,
    3,4,4,4,4,3,3,4,
    4,3,0])
})

test('old saves initialise the available car, and a visit keeps its departure class', () => {
  const ranks=model(`
    let s=startShift()
    const at=capital=>{s.money+=capital-wealth(s);checkLandmarks(s)}
    at(8000)
    at(6399.99)
    at(95000)
    at(80000)
    const current=s.directorCarLevel
    if(!beginVisit(s,1,'sell')) throw Error('Visit refused')
    at(1000)
    const trip=deserialize(serialize(s)).visit.car,home=s.directorCarLevel
    delete s.directorCarLevel
    s.money+=7999-wealth(s)
    const old=deserialize(serialize(s))
    ;[current,trip,home,old.directorCarLevel]
  `)
  assert.deepEqual([...ranks],[4,4,0,1])
})

test('parking excludes construction and pedestrians, with overflow parking for existing yards', () => {
  const result=model(`
    const s=startShift()
    for(let x=13;x<15;x++) for(let y=3;y<7;y++) {
      if(mapOf(s).costs[cell(x,y)]||addBuilding(s,footprint('path',x,y))) throw Error('Parkplatz belegt')
    }
    const crossing=footprint('seat',12,4)
    const issue=buildingIssue(s,crossing)
    s.objects.push({...crossing,health:100,age:0})
    const copy=deserialize(serialize(s))
    const overflow=directorParking(copy)
    const free=mapOf(copy).costs[cell(14,5)]
    const saved=copy.objects[0].type
    sellBuilding(copy,copy.objects[0])
    ;[issue,saved,owned(copy,overflow.x,overflow.y),free,directorParking(copy).x,mapOf(copy).costs[cell(14,5)]]
  `)
  assert.deepEqual([...result],['Parkplatz der Direktion','seat',false,10,13,0])
})

test('production earns no cash, maintenance costs money and an invoice pays only when due', () => {
  const events=model(`
    const s=startShift(),payments=[]
    onPayment=(s,amount,reason,point)=>payments.push([amount,reason,...point])
    for(let i=0;i<600;i++) tick(s)
    if(!s.presses[0].made||payments.length) throw Error('Geld bei Fertigung')
    service(s,s.presses[0])
    service(s,s.presses[0])
    s.delivered=s.job.qty
    dispatch(s)
    if(payments.length!==2||!s.accounts.length) throw Error('Geld vor Zahlungseingang')
    monthEnd(s)
    payments
  `)
  assert.deepEqual([...events[0]],[-12,'Wartung',2,4,1.7])
  assert.deepEqual([...events[1]],[-3,'Fracht',2.94,11.94,1.4])
  // Receipts land on the director's desk in the second room, behind reception.
  assert.deepEqual([...events[2]],[360,'Keksfabrik Krümel',7.14,3.05,2.9])
  assert.equal(events.filter(e=>e[0]>0).length,1)
})

test('construction, immediate sales and branch charges use the actual payment locations', () => {
  const events=model(`
    const s=startShift(),payments=[]
    onPayment=(s,amount,reason,point)=>payments.push([amount,...point])
    buildDoor(s,6)
    buildDoor(s,6)
    addBuilding(s,footprint('seat',12,12,0))
    sellBuilding(s,s.objects[0])
    s.job.spot=true
    s.lift.dock=9
    dispatch(s)
    const p=plantAt(s,1)
    p.owned=true
    operatePlant(s,p)
    if(payments.some(([v,...point])=>!v||!point.every(Number.isFinite))) throw Error('Buchungsort')
    if(payments.reduce((sum,e)=>sum+e[0],foundingCash)!==s.money) throw Error('Kassenabgleich')
    payments
  `)
  assert.deepEqual([...events[0]],[-25,5.2,6.5,1])
  assert.deepEqual([...events[1]],[-12,13,12.5,.9])
  assert.deepEqual([...events[2]],[10,13,12.5,.9])
  assert.deepEqual([...events[3]],[360,9.9,11.94,1.4])
  assert.ok(events[4][0]<0&&Math.abs(events[4][1]+14)<1e-8)
  assert.deepEqual([...events[5]].slice(1),[-14,13.4])
})

test('the first job consumes exactly one blank for each pair and ships the last partial pallet', () => {
  const result=model(`
    const s=startShift()
    s.autoOrder=false
    s.autoBuy=false
    for(let i=0;i<60*360 && s.job;i++) {
      tick(s)
      for (const p of s.presses) {
        const used=p.buffer+s.cart.load+s.waiting+s.packed+s.lift.load+s.delivered
        if(used!==p.made||p.buffer>6||s.stock[0]<0) throw Error('Materialbilanz')
      }
    }
    ;[s.presses[0].made,s.presses[1].made,s.stock[0],s.delivered,s.totalSales,s.accounts.length]
  `)
  assert.deepEqual([...result],[120,120,0,120,120,1])
})

test('a clogged door creates real waiting, a second door shortens the route and can only be paid for once', () => {
  const [a,b]=model(`
    const a=automatedShift(),b=automatedShift()
    if(!buildDoor(b,6)||buildDoor(b,6)||b.money!==foundingCash-DOOR_COST) throw Error('Tür doppelt bezahlt')
    for(let i=0;i<60*330;i++) {tick(a);tick(b)}
    ;[a,b]
  `)
  assert.ok(a.cart.waits>15)
  assert.ok(b.cart.waits<a.cart.waits)
  assert.ok(b.totalSales>a.totalSales)
})

test('Erna walks around an occupied workstation and resumes after every smoke break', () => {
  const [smoking,worked,travelled]=model(`
    const s=startShift()
    let smoking=0
    for(let i=0;i<60*170;i++) {
      tick(s)
      const a=s.workers[0].agent
      if(a.activity==='smoke' && atStation(a)) smoking++
    }
    ;[smoking,s.presses[0].made,s.workers[0].agent.distance]
  `)
  assert.ok(smoking>0)
  assert.ok(worked>70)
  assert.ok(travelled>50)
})

test('credit changes liquidity but leaves wealth unchanged; interest follows contract terms', () => {
  const a=model(`
    const f=startShift(),v=startShift()
    const wealthBefore=wealth(f)
    borrow(f,100,true);borrow(v,100,false)
    const wealthAfter=wealth(f)
    const rate=f.loans[0].rate
    f.month=v.month=3
    f.baseRate=v.baseRate=10
    chargeCredit(f);chargeCredit(v)
    ;[wealthBefore,wealthAfter,f.loans[0].rate,rate,v.loans[0].rate,f.debt,f.money]
  `)
  assert.equal(a[0],a[1])
  assert.equal(a[2],a[3])
  assert.ok(a[4]>a[2])
  assert.ok(a[5]<100&&a[6]<400)
})

test('tax inspection recovers hidden income exactly once', () => {
  const amounts=model(`
    const s=startShift()
    s.declaration=50;s.revenue=1000
    taxYear(s)
    audit(s,'Finanzamt')
    const after=s.money
    audit(s,'Finanzamt')
    ;[s.taxesDue,s.taxes[0].hidden,after,s.money]
  `)
  assert.deepEqual([...amounts],[90,0,120,120])
})

test('a factory expansion and a connected exhaust system require real adjacent cells', () => {
  const [unowned,fan,disconnected,linked,sold]=model(`
    const s=startShift();s.money=1000
    const put=(type,x,y)=>addBuilding(s,footprint(type,x,y,0))
    const unowned=put('fan',2,-3)
    buyPlot(s,0)
    const fan=put('fan',2,-3)
    put('stack',4,-3)
    const disconnected=ventilation(s)
    put('duct',3,-3)
    const linked=ventilation(s)
    sellBuilding(s,s.objects.at(-1))
    ;[unowned,fan,disconnected,linked,ventilation(s)]
  `)
  assert.deepEqual([unowned,fan,disconnected,linked,sold],[false,true,0,1,0])
})

test('saved game with a moving cart continues deterministically', () => {
  assert.ok(model(`
    const s=startShift()
    do {tick(s)} while (!s.cart.next)
    const copy=deserialize(serialize(s))
    for (let i=0;i<10000;i++){tick(s);tick(copy)}
    serialize(s)===serialize(copy)
  `))
})

test('the first lorry delivers all 120 prepaid blanks, warehouse capacity includes outstanding shipments', () => {
  const values=model(`
    const s=startShift()
    const before=[s.stock[0],storage(s).used]
    for(let i=0;i<130;i++)tick(s)
    s.money=1000
    s.available[0]=200
    orderMaterials(s,130)
    const capacity=storage(s)
    addBuilding(s,footprint('store',12,12,0))
    ;[...before,s.stock[0],capacity.used,capacity.free,storage(s).free]
  `)
  assert.deepEqual([...values],[0,120,120,180,0,120])
})

test('drag tools build bent paths or rectangles and quote the whole cost before placing anything', () => {
  const a=model(`
    const s=startShift()
    const roadPlan=layout(s,'road',[8,11],[11,14])
    const insufficient=layout(s,'hall',[-3,-7],[6,-4])
    const money=s.money
    buyPlot(s,0)
    const floor=layout(s,'hall',[0,-2],[2,-3])
    ;[roadPlan.cells.length,roadPlan.cost,!!roadPlan.issue,insufficient.issue,money,floor.cells.length,floor.cost,!!floor.issue]
  `)
  assert.deepEqual([...a],[7,35,false,'Zu wenig Geld',300,6,54,false])
})

test('road access activates a ramp, and fences outside the forklift lane give no credit', () => {
  const a=model(`
    const s=startShift()
    addBuilding(s,footprint('dock',9,10,0))
    const blocked=!!activeDock(s,'Versand')
    for(const o of layout(s,'road',[9,11],[9,14]).cells)addBuilding(s,o)
    for(const o of layout(s,'fence',[5,12],[7,12]).cells)addBuilding(s,o)
    const outside=protection(s)
    for(const o of layout(s,'fence',[5,9],[7,9]).cells)addBuilding(s,o)
    ;[blocked,activeDock(s,'Versand').x,!!activeDock(s,'Eingang'),outside,protection(s),problems(s).Gewerbeaufsicht]
  `)
  assert.deepEqual([...a],[false,9,false,0,3,''])
})

test('a connected fan serves one nearby exhaust source, and removal lets fumes accumulate', () => {
  const result=model(`
    const s=startShift()
    s.money=5000
    s.product=2
    for(const [type,x,y] of [['fan',1,2],['duct',1,1],['stack',2,1]])addBuilding(s,footprint(type,x,y,0))
    const linked=uncovered(s).length
    sellBuilding(s,s.objects[1])
    factoryMonth(s)
    ;[linked,uncovered(s).length,s.fumes]
  `)
  assert.deepEqual([...result],[0,1,23])
})

test('a staffed additional line delivers its own batches and survives saving during transport', () => {
  const result=model(`
    const s=automatedShift()
    s.money=8000
    for(let i=0;i<3;i++)hire(s,0)
    addBuilding(s,footprint('press',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    commission(s,s.objects[0])
    const l=s.lines[0]

    // The automatic sale may wait for a viable contract. Save only after the cart has picked up its load.
    for(let i=0;i*step<12*MONTH&&!l.transit;i++)tick(s)
    const {transit,qty,lotId}=l
    const copy=deserialize(serialize(s))
    const restored=copy.lines[0].transit===transit&&copy.lines[0].lotId===lotId

    // Count only new departures for this customer, including partial loads on shared trucks.
    function deliver(state) {
      let shipped=0
      // The final piece may follow a mixed truck on the next departure.
      for(let i=0;i<22000&&shipped<qty;i++) {
        const previous=state.shipment
        tick(state)
        if(previous===state.shipment) continue
        for(const item of state.shipment.items) if(item.lotId===lotId) shipped+=item.now
      }
      return {shipped,done:state.lines[0].done,money:state.money}
    }
    const original=deliver(s),reloaded=deliver(copy)
    const clear=l.points.every(([x,y])=>!liftOverlap({x:x+.5,y:liftLane,angle:0,loaded:true},{x:x+.5,y:y+.5,w:.23,d:.23}))
    ;({crew:l.crew.length,points:new Set(l.points.map(p=>cell(...p))).size,clear,transit,restored,qty,original,reloaded})
  `)
  assert.equal(result.crew,3)
  assert.equal(result.points,4)
  assert.ok(result.clear)
  assert.ok(result.transit>0&&result.restored)
  assert.equal(result.qty,48)
  assert.ok(result.original.done>=48)
  assert.equal(result.original.shipped,result.qty)
  assert.deepEqual(result.reloaded,result.original)
})

test('a dismissed driver stops the cart and can be replaced without losing its load', () => {
  const a=model(`
    const s=startShift()
    do {tick(s)} while(!s.cart.load)
    const load=s.cart.load
    const driver=s.workers.splice(2,1)[0]
    s.revision++
    const distance=s.cart.distance
    for(let i=0;i<300;i++)tick(s)
    const stopped=distance===s.cart.distance&&load===s.cart.load
    s.applicants[0].job='Transport'
    hire(s,0)
    for(let i=0;i<2400;i++)tick(s)
    ;[stopped,employee(s,2).serial!==driver.serial,s.cart.distance>distance]
  `)
  assert.deepEqual([...a],[true,true,true])
})

test('staff limits, active crews and waits remain bounded at 2000 workers', () => {
  const a=model(`
    const s=startShift()
    s.money=200000
    for(let i=0;i<plots.length;i++)buyPlot(s,i)
    while(s.workers.length<2000)s.workers.push(candidate(s))
    hire(s,0)
    for(let i=0;i<60*12;i++)tick(s)
    const positions=new Set(s.workers.filter(w=>w.agent).map(w=>cell(w.agent.x,w.agent.y)))
    ;[s.workers.length,s.shiftSize,positions.size,s.workers.some(w=>w.agent?.wait>0)]
  `)
  assert.equal(a[0],2000)
  assert.ok(a[1]>200&&a[1]<500&&a[2]>100&&a[3])
})

test('a smoking ban lowers morale, overwork provokes a union, then a strike', () => {
  const a=model(`
    const s=startShift(),other=startShift()
    s.smoking='Verbot'
    labourMonth(s);labourMonth(other)
    const less=s.mood<other.mood
    s.wage=75;s.hours=12
    for(let i=0;i<12&&!s.strike;i++)labourMonth(s)
    ;[less,s.union,s.strike]
  `)
  assert.deepEqual([...a],[true,true,1])
})

test('research waits for prior skills and the right year, then consumes time and money', () => {
  const a=model(`
    const s=startShift()
    s.money=2500
    learn(s,4)
    if(s.research)throw Error('Zu früh')
    learn(s,1)
    const cash=s.money
    monthEnd(s)
    const ready=s.skills.includes(1)
    monthEnd(s)
    const finished=s.skills.includes(1)
    s.month=183
    learn(s,4)
    ;[cash,ready,finished,s.research.id]
  `)
  assert.deepEqual([...a],[2410,false,true,4])
})

test('stale or malformed imports are rejected before replacing the running simulation', () => {
  for(const payload of ["s.workers[0].name='<img>'","s.objects.push(footprint('path',89,89,0))","s.presses[0].buffer=200","s.cart.handoff=1","s.news=[]"]) {
    assert.throws(()=>model('const s=startShift();'+payload+';deserialize(serialize(s))'))
  }
})

test('all nine original products can be researched, funded, made and sold during a single 75-year game', () => {
  const values=model(`
    ${require('./campaign.cjs')}
    const s=automatedShift()

    // Keep the original campaign budget even after the opening grant increased.
    s.money=s.startingCash=200
    arrangeWorkshop(s,0)
    buildDoor(s,6)
    let month=-1
    const sold=new Set(),funded=new Set()
    for(let i=0;i<60*27001&&!s.lost;i++) {
      const deliveries=s.deliveries
      tick(s)
      if(s.deliveries>deliveries)sold.add(s.product)
      if(s.month===month)continue
      month=s.month
      if(s.embargo===s.vendor)s.vendor=(s.vendor+1)%3
      ventilate(s)
      if(s.money>350&&!protection(s)) {
        for(const o of layout(s,'fence',[5,9],[7,9]).cells)addBuilding(s,o)
      }

      // New branches are now learned automatically. Follow just the original product line.
      const next=s.skills.filter(id=>id<classicCount).length
      if(next<classicCount&&s.money>research[next][2]+400) learn(s,productTech(next))
      if(s.research) funded.add(s.research.id)

      // A quick research result must not skip the preceding launch while its cell is being installed.
      const id=s.skills.find(i=>i<classicCount&&!sold.has(i)&&s.job?.product!==i)
      if(id!==undefined&&!s.orderQueue.length) {
        const budget=finishBudget(s,id)
        if(budget&&s.money<=budget+400) continue
        if(budget&&!orderRemodel(s,finishPlan(s,id).plan)) continue
        selectOrder(s,s.contracts[id])
      }
    }
    ;[s.month,s.lost,s.skills.filter(id=>id<classicCount).length,funded.size,sold.size,s.milestones.includes('Jubiläum'),s.money>200]
  `)
  assert.deepEqual([...values],[900,false,9,8,9,true,true])
})

test('sale and replacement of a press preserves existing parts; collateral cannot be sold twice', () => {
  const result=model(`
    const s=startShift()
    s.money=1000
    for(let i=0;i<300;i++)tick(s)
    const p=s.presses[0]
    const before=p.made
    tradePress(s,p)
    for(let i=0;i<600;i++)tick(s)
    const sold=p.made
    tradePress(s,p)
    for(let i=0;i<1800;i++)tick(s)
    buyPlot(s,0)
    sellPlot(s,0)
    const cash=s.money
    sellPlot(s,0)
    ;[before>0,before===sold,p.made>sold,cash===s.money,s.plots]
  `)
  assert.deepEqual([...result],[true,true,true,true,0])
})

test('a truck bills the secondary customer once after pickup, crisis customers pay later', () => {
  const values=model(`
    const s=startShift()
    s.freight=[{customer:'Blecher',line:1,elapsed:0,product:0,qty:24,price:3}]
    s.crisis=3
    for(let i=0;i<60*8;i++)tick(s,step/secondsPerDay)
    const waiting=s.accounts.length
    for(let i=0;i<60*3;i++)tick(s,step/secondsPerDay)
    ;[waiting,s.totalSales,s.accounts.length,s.accounts[0].month,s.accounts[0].amount,s.freight.length]
  `)
  assert.deepEqual([...values],[0,24,1,2,72,0])
})
