const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const customer=`
  const s=startShift()
  s.money=8000
  s.autoOrder=false
  const name=s.job.name
  function deliver(game) {game.delivered=game.job.qty;dispatch(game)}
  deliver(s)
  const first=standingQuote(s,name)
  selectOrder(s,{...s.contracts[0],name})
  deliver(s)
  const client=s.network.clients[name]
  const offer=standingQuote(s,name)
  const approve=(state,quote,mode='sign')=>acceptStanding(state,name,mode,standingTerms(quote))
  function advance(game,months) {
    for(let i=0;i<months;i++) {
      game.time=(game.month+1)*MONTH
      monthEnd(game)
    }
  }
`

test('only delivered orders count, the contract is a read-only proposal until explicit acceptance',()=>{
  const result=model(customer+`
    const before=serialize(s)
    const preview=scheduleOrders(s,standingJobs(s,offer))
    const invalid=acceptStanding(s,name,'sign','stale terms')
    const unchanged=before===serialize(s)
    const accepted=approve(s,offer),duplicate=approve(s,offer)
    const income=s.job.price
    extendContract(s)
    const short=orderPlan(s,marketLot(s,0))
    const risk=orderPlan(s,s.contracts[0]).risk
    ;[first,client.history.length,client.orders,reliability(client),preview.size,invalid,unchanged,
      accepted,duplicate,s.job.standing,s.job.price===income,standingJobs(s).length,
      short.risk,risk.name===name,risk.due===2*offer.interval-1]
  `)
  assert.deepEqual([...result],[null,2,2,100,4,false,true,true,false,true,true,3,null,true,true])
})

test('fixed prices, payment terms and release dates survive reloading, with no silent renewal',()=>{
  const result=model(customer+`
    approve(s,offer)
    s.crisis=3
    deliver(s)
    const due=s.accounts.at(-1).month
    const copy=deserialize(serialize(s))
    advance(copy,offer.interval)
    const second=copy.job
    standingMonth(copy)
    const unique=!copy.orderQueue.length
    advance(copy,offer.interval*2)
    const queued=copy.orderQueue[0]
    editOrder(copy,queued,'remove')
    const binding=copy.orderQueue.includes(queued)
    const warning=copy.messages.some(m=>m.text.startsWith('Vertragsende'))
    const saved=deserialize(serialize(copy))
    advance(saved,offer.interval)
    ;[due,second.price===offer.price,second.release,unique,binding,warning,
      saved.orderQueue.length,saved.network.clients[name].contract??null,standingJobs(saved).length]
  `)
  assert.deepEqual([...result],[1,true,3,true,true,true,2,null,0])
})

test('a missed deadline incurs one complaint, one reputation hit and one deduction, even across a reload',()=>{
  const result=model(customer+`
    approve(s,offer)
    advance(s,offer.interval-1)
    const reputation=s.network.reputation
    advance(s,1)
    const hit=reputation-s.network.reputation
    const copy=deserialize(serialize(s))
    const charged=copy.network.reputation
    deliver(copy)
    const record=copy.network.clients[name]
    ;[hit,charged===copy.network.reputation,record.late,reliability(record),record.history[0].late,
      copy.lastBill.penalty>0,copy.lastBill.penalty===record.history[0].penalty]
  `)
  assert.deepEqual([...result],[7,true,1,67,true,true,true])
})

test('extend at the old price or sign new terms, releasing the next series exactly once',()=>{
  for(const mode of ['renew','negotiate']) {
    const result=model(customer+`
      approve(s,offer)
      const early=standingQuote(s,name,'renew')
      advance(s,offer.interval*3)
      s.prices[0]=10
      const next=standingQuote(s,name,'${mode}')
      const confirmed=approve(s,next,'${mode}')
      const second=approve(s,next,'${mode}')
      const copy=deserialize(serialize(s))
      advance(copy,offer.interval)
      const c=copy.network.clients[name].contract
      ;[early,confirmed,second,c.start,c.end,c.price===offer.price,copy.orderQueue.at(-1).price===next.price,
        copy.orderQueue.at(-1).release===offer.end,standingJobs(copy).length]
    `)
    assert.deepEqual([...result],[null,true,false,12,24,mode==='renew',true,true,3])
  }
})

test('imports reject invalid schedules but still allow legacy customers without a history',()=>{
  const result=model(customer+`
    delete client.history
    const old=deserialize(serialize(s))
    approve(old,standingQuote(old,name))
    let rejected=0
    for(const field of ['interval','next','end']) {
      const bad=structuredClone(old)
      bad.network.clients[name].contract[field]=0
      try {deserialize(serialize(bad))} catch {rejected++}
    }
    ;[old.job.standing,rejected]
  `)
  assert.deepEqual([...result],[true,3])
})

test('automatic repeat orders protect committed capacity until the next lot is released',()=>{
  const result=model(customer+`
    approve(s,offer)
    deliver(s)
    s.autoOrder=true
    s.time=MONTH
    monthEnd(s)
    s.contracts[0].qty=180
    handleMarket(s)
    const free=!s.job
    advance(s,2)
    ;[free,s.job.standing,s.job.release,s.orderQueue.length]
  `)
  assert.deepEqual([...result],[true,true,3,0])
})

test('HQ sales advice pauses auto-orders and delegated sales protect signed deliveries before taking safe work',()=>{
  const result=model(customer+`
    approve(s,offer)
    deliver(s)
    advance(s,1)
    appointExecutive(s,0,'sales',2)
    s.autoOrder=true
    Object.assign(s.contracts[0],{qty:24,price:8,due:14})
    const safe=executiveProposal(s,0,'sales')
    handleMarket(s)
    runExecutives(s)
    const advisory=!s.job
    managementUnit(s,0).modes.sales=2
    s.contracts[0].qty=120
    const blocked=orderCost(s,s.contracts[0])
    handleMarket(s)
    runExecutives(s)
    const protectedLot=!s.job&&!executiveProposal(s,0,'sales')
    s.contracts[0].qty=24
    runExecutives(s)
    handleMarket(s)
    const single=s.job?.qty===24&&!s.job.standing&&!s.orderQueue.length
    advance(s,2)
    ;[safe?.action,advisory,blocked.net>0,!blocked.plan.late,blocked.plan.risk?.name===name,protectedLot,
      single,s.orderQueue.length,s.orderQueue[0]?.standing]
  `)
  assert.deepEqual([...result],['contract',true,true,true,true,true,true,1,true])
})
