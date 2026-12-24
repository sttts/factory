const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('one more production day charges one day of wages and energy across month boundaries',()=>{
  const rows=model(`
    const s=automatedShift()
    s.job=s.purchase=null
    s.stock[0]=300
    s.rates={0:[30]}
    const before=serialize(s)
    const rows=[1,29,30,31,60,61].map(qty=>{
      const e=offerQuote(s,0,{...s.contracts[0],qty})
      return [e.plan.days,e.labour,e.energy-waterCost({city:qty*.25,pumped:0},1950),e.rate,e.net]
    })
    ;[before===serialize(s),rows]
  `)
  assert.ok(rows[0])
  for(const [i,[days,labour,energy,rate,net]] of rows[1].entries()) {
    assert.equal(days,[1,29,30,31,60,61][i])
    assert.ok(Math.abs(labour-18*days/30)<1e-8)
    assert.ok(Math.abs(energy-3*days/30)<1e-8)
    assert.ok(Math.abs(rate-net*30/days)<1e-8)
  }
})

test('a late shipment and a one-time extension follow the same rounding as the invoice',()=>{
  const values=model(`
    const results=[]
    for(const mode of ['ontime','late','extended','spot','binding']) {
      const s=automatedShift()
      s.skills.push(2)
      const j=s.job={qty:100,price:6,due:3,product:2,name:customers[2],spot:mode==='spot',tender:mode==='binding'}
      s.product=2
      if(mode==='extended'||mode==='binding') {extendContract(s);extendContract(s)}
      s.month=mode==='ontime'?3:4
      s.time=s.month*MONTH
      s.delivered=100
      const quote=orderCost(s,j)
      dispatch(s)
      const b=s.lastBill
      const costs=quote.labour+quote.upkeep+quote.materials+quote.energy+quote.transport
      results.push(quote.income,b.income,Math.abs(quote.net-(b.income-costs))<.001,b.due)
    }
    results
  `)
  assert.deepEqual([...values],[600,600,true,4,480,480,true,5,552,552,true,5,600,600,true,4,480,480,true,5])
})

test('two signed jobs set the earliest start and the cash date, while a blocked input has no promised date',()=>{
  const result=model(`
    const s=automatedShift()
    s.skills.push(2)
    s.money=900
    const order=s.contracts[2]
    selectOrder(s,marketLot(s,0))
    const [other]=s.orderQueue
    const before=serialize(s)
    const p=orderPlan(s,order),q=orderPlan(s,other)
    const unchanged=before===serialize(s)
    s.network.buyParts=false
    const blocked=orderPlan(s,order)
    s.network.buyParts=true
    s.posts[7]=null
    const forklift=orderPlan(s,order)
    ;[unchanged,p.start>q.load,p.load>p.finish,p.payment>Math.floor(p.load/MONTH),
      p.penalty>0,p.measured,blocked.start,blocked.issue,blocked.payment,forklift.issue]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,false,null,'Fehlt · Lackhülsen · Teilezukauf aus',null,'Versand unbesetzt'])
})

test('signed quotes use their one live queue slot, including reorders, extensions and a new trading month',()=>{
  const flags=model(`
    let s=startShift()
    selectOrder(s,s.contracts[0])
    selectOrder(s,marketLot(s,0))
    const result=[]
    const compare=(i)=>{
      const o=s.orderQueue[i],e=offerQuote(s,0),m=marketQuote(s,0)
      const actual=orderCost(s,o)
      result.push(e.order===o,m.job===o,e.plan.load===actual.plan.load,
        m.estimate.net===actual.net,e.plan.payment===actual.plan.payment)
    }
    compare(0)
    editOrder(s,s.orderQueue[0],'down')
    compare(1)
    s=deserialize(serialize(s))
    compare(1)
    const lot=s.orderQueue[1]
    s.month++
    s.time+=MONTH
    refreshMarket(s)
    result.push(offerQuote(s,0).order===s.contracts[0],offerQuote(s,0,lot).net===orderCost(s,lot).net)
    s=startShift()
    s.job=null
    selectOrder(s,s.contracts[0])
    const extended=settlement(s,extendedOrder(s.job),orderPlan(s,s.job).load)
    extendContract(s)
    const estimate=offerQuote(s,0)
    result.push(estimate.order===s.job,estimate.income===extended.income)
    result
  `)
  assert.ok(flags.every(Boolean))
})

test('actual bottleneck rate, variation, parts purchase and maintenance change the forecast without rerolling offers',()=>{
  const result=model(`
    const s=automatedShift()
    const o=s.contracts[0]
    const base=orderPlan(s,o)
    s.rates={0:[20,12]}
    const slower=orderPlan(s,o)
    s.presses[0].service=5
    s.presses[0].buildUntil=13
    const stopped=orderPlan(s,s.job)
    const fresh=deserialize(serialize(s))
    const restored=orderPlan(fresh,fresh.contracts[0])
    ;[slower.rate,slower.measured,slower.finish>base.finish,slower.range[0]<slower.load,
      slower.range[1]>slower.load,stopped.start,restored.rate]
  `)
  assert.deepEqual([...result],[15,true,true,true,true,18,15])
})

test('the lab quote uses attending scientists and the same early research surcharge as the actual payment',()=>{
  const result=model(`
    const s=startShift()
    const base=[researchYear(s,2),researchQuote(s,2).cost,labDuration(s,2)]
    s.workers.push({...s.workers[0],job:'Forschung',ability:4,serial:50,onDuty:true,
      agent:{x:1,y:1,targetX:1,targetY:1,dx:0,dy:0}})
    s.money=1000
    patentOffice(s).ahead=true
    const estimate=[researchYear(s,2),researchQuote(s,2).cost,labDuration(s,2)]
    learn(s,2)
    ;[...base,...estimate,s.money,s.research.months]
  `)
  assert.deepEqual([...result],[1951,230,4,1950,276,3,724,4])
})

test('a rush job sees the same loading delay, penalty and profit before and after the queue is changed',()=>{
  const result=model(`
    const s=automatedShift()
    s.skills.push(1,2)
    s.money=900
    s.presses[0].health=40
    selectOrder(s,{...s.contracts[1],due:9,tender:true})
    const [promise]=s.orderQueue
    const rush={...s.contracts[2],qty:100,price:6,due:3}
    const quote=orderCost(s,rush)
    selectOrder(s,rush)
    const second=s.orderQueue[1]
    const before=serialize(s)
    const swaps=new Map()
    const plans=scheduleOrders(s,s.orderQueue,swaps)
    const prior=plans.get(promise),after=swaps.get(promise)
    const preview=before===serialize(s)
    const queued=orderCost(s,second)
    editOrder(s,second,'up')
    const actual=orderPlan(s,promise),advanced=orderPlan(s,second)
    editOrder(s,promise,'remove')
    s.month++
    s.time+=MONTH
    refreshMarket(s)
    const copy=deserialize(serialize(s))
    ;[preview,quote.plan.start>prior.load,quote.plan.penalty,quote.income,quote.net===queued.net,
      after.load>prior.load,after.load===actual.load,after.penalty===actual.penalty,
      after.earlier.load===advanced.load,after.earlier.start===advanced.start,
      copy.orderQueue.length,copy.orderQueue[0].price,copy.orderQueue[0].due,copy.orderQueue[1].tender]
  `)
  assert.deepEqual([...result],[true,true,120,480,true,true,true,true,true,true,2,6,3,true])
})

test('actuals split wages and energy by runtime, charging each concurrent lot exactly once',()=>{
  const result=model(`
    const s=startShift()
    s.skills.push(2)
    s.job=null
    selectOrder(s,{...s.contracts[2],qty:10})
    const wages=payroll(s),power=costOfEnergy(s)
    s.time=MONTH/4
    accountLotTime(s)
    const second={remaining:6,since:s.time}
    s.lines.push(second)
    s.time=3*MONTH/4
    accountLotTime(s,s.time,wages,power)
    s.lines.pop()
    s.time=MONTH
    monthEnd(s)
    const expected=Math.round(((wages+power)*.75+3)*100)/100
    const original=s.job.actual
    const copy=deserialize(serialize(s))
    copy.delivered=10
    dispatch(copy)
    const bill=deserialize(serialize(copy)).firstDecorated
    ;[Math.abs(wages*.75-bill.charges.labour)<.001,Math.abs(power*.75-bill.charges.energy)<.001,
      Math.abs(original+second.actual-wages-power)<.001,bill.actual===expected,bill.charges.transport,
      Math.abs(costTotal(bill.charges)-bill.actual)<.01]
  `)
  assert.deepEqual([...result],[true,true,true,true,3,true])
})

test('the first invoice includes paid blanks, component purchases, water, repairs and a partial month',()=>{
  const result=model(`
    const s=startShift()
    s.skills.push(2)
    s.job=null
    s.money=900
    selectOrder(s,s.contracts[2])
    s.stock[2]=0
    valueDelivery(s,{qty:4,cost:12,product:2})
    s.stock[2]=4
    valueDelivery(s,{qty:6,cost:12,product:2})
    storeSupply(s,'coat',1)
    const fee=partsCost(s,2,0)
    consumeParts(s,2,s.presses[0],0)
    service(s,s.presses[0])
    s.time=MONTH/2
    const wages=payroll(s),power=costOfEnergy(s)
    dispatch(s)
    const bill=deserialize(serialize(s)).firstDecorated
    const row=bill.charges
    ;[Math.abs(row.materials-2.4-fee)<.001,row.upkeep===SERVICE_COST,row.water>0,
      row.labour===wages/2,row.energy===power/2,row.transport===3,bill.actual>0]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,true,true])
})

test('reject invalid actual costs, estimates, samples and first invoices without rejecting legacy lots',()=>{
  const result=model(`
    const s=startShift()
    s.skills.push(2)
    s.job=null
    selectOrder(s,s.contracts[2])
    s.time=MONTH/2
    accountLotTime(s)
    selectOrder(s,s.contracts[0])
    const current=serialize(s)
    const invalid=(source,edit)=>{
      const copy=deserialize(source)
      edit(copy)
      try {deserialize(serialize(copy));return false} catch(e) {return e.message==='Dateiformat'}
    }
    dispatch(s)
    const final=serialize(s)
    ;[invalid(current,g=>g.job.actual=-1),invalid(current,g=>g.job.estimate.cost='3'),
      invalid(current,g=>g.job.charges.labour=100000),invalid(current,g=>g.orderQueue[0].estimate.income=-1),
      invalid(current,g=>g.job.sample={time:-1,qty:12}),invalid(final,g=>g.firstDecorated.actual=null),
      invalid(final,g=>g.firstDecorated.penalty=-1),invalid(final,g=>g.firstDecorated.due=300),
      invalid(final,g=>g.firstDecorated.estimate.cost=-5),invalid(final,g=>g.firstDecorated.charges.transport=10),
      invalid(current,g=>{delete g.job.charges;delete g.job.estimate;delete g.job.actual})]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,true,true,true,true,true,false])
})

test('a train retains its paid price across saving, a new market and partial unloading',()=>{
  const result=model(`
    const s=startShift()
    s.money=1000
    s.network.upgrades.push(railTech)
    buildRail(s)
    s.available[0]=100
    railAction(s,'railCars','2')
    const quote=railQuote(s)
    orderRail(s)
    const copy=deserialize(serialize(s))
    copy.materials[0]*=3
    advanceRail(copy,19)
    const first=copy.stockPrices[0]
    advanceRail(copy,6)
    ;[first===quote.cost/quote.qty,copy.stockPrices[0]===first,copy.stock[0]===quote.qty]
  `)
  assert.deepEqual([...result],[true,true,true])
})
