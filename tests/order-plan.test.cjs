const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a late shipment and a one-time extension follow the same rounding as the invoice',()=>{
  const values=model(`
    const results=[]
    for(const mode of ['ontime','late','extended','spot','binding']) {
      const s=startShift()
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
    const s=startShift()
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

test('actual bottleneck rate, variation, parts purchase and maintenance change the forecast without rerolling offers',()=>{
  const result=model(`
    const s=startShift()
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
    const s=startShift()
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
    const actual=orderPlan(s,promise)
    editOrder(s,promise,'remove')
    s.month++
    s.time+=MONTH
    refreshMarket(s)
    const copy=deserialize(serialize(s))
    ;[preview,quote.plan.start>prior.load,quote.plan.penalty,quote.income,quote.net===queued.net,
      after.load>prior.load,after.load===actual.load,after.penalty===actual.penalty,
      copy.orderQueue.length,copy.orderQueue[0].price,copy.orderQueue[0].due,copy.orderQueue[1].tender]
  `)
  assert.deepEqual([...result],[true,true,120,480,true,true,true,true,2,6,3,true])
})
