'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('all founders can hold exactly the minimum, their prepaid opening deliveries never interrupt it',()=>{
  const rows=model(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      let s=startShift(null,id,112350)
      const before=serialize(s)
      const quote=reserveStatus(s)
      if(before!==serialize(s)) throw Error('A preview wrote to the save')

      // Isolate unloading from a simultaneous purchase of components in the other industries.
      s.time=s.purchase.arrives
      advanceStaff(s,s.time)
      const expected=reserveStatus(s).committed
      handleMarket(s)
      checkReserve(s)
      s=deserialize(serialize(s))
      const q=reserveStatus(s)
      return !s.purchase&&quote.limit===300&&expected===q.committed&&q.cash===300&&q.limit===300&&
        q.since===0&&q.days===2&&!q.interrupted&&!careerDone(s,'reserve')
    })
  `)
  assert.deepEqual([...rows],[true,true,true,true])
})

test('the 90th day checks the simultaneous receipt and payroll together, exactly one cent separates both cases',()=>{
  const rows=model(`
    [300.99,301].flatMap(balance=>{
      let s=startShift()
      s.job=s.purchase=null
      s.money=balance
      s.accounts=[1,2,3].map(month=>({month,amount:month===3?20:21,name:'Customer'}))
      for(let i=0;i<89;i++) {
        tick(s,1,false)
        checkReserve(s,false)
        if(i===46) s=deserialize(serialize(s))
      }
      const before=reserveStatus(s)
      const early=careerDone(s,'reserve')
      tick(s,1,false)
      const saved=serialize(s)
      s=deserialize(saved)
      const after=reserveStatus(s),proof=s.achievements?.reserve
      return [before.days,early,after.cash,after.days,after.interrupted?.time,proof?.since,proof?.time,
        proof?.amount,proof?.required,careerDone(s,'chapter2'),serialize(s)===saved]
    })
  `)
  assert.deepEqual([...rows],[89,false,299.99,0,90,undefined,undefined,undefined,undefined,false,true,
    89,false,300,90,undefined,0,90,300,300,false,true])
})

test('a same-day dip survives a save, restarts the running clock and leaves the earned certificate intact',()=>{
  const rows=model(`
    let s=startShift()
    s.time=11.5
    book(s,-.01,'Repair','service')
    checkReserve(s)
    const dip=reserveStatus(s)
    s=deserialize(serialize(s))
    s.time=11.75
    book(s,.01,'Refund','capital')
    checkReserve(s)
    s=deserialize(serialize(s))
    const resumed=reserveStatus(s)
    const paused=serialize(s)
    for(let i=0;i<3;i++) checkReserve(s,true)
    if(serialize(s)!==paused) throw Error('Paused time advanced the run')
    s.time=101.74
    checkReserve(s)
    const early=careerDone(s,'reserve')
    s.time=101.75
    checkReserve(s)
    book(s,-2,'Repair','service')
    checkReserve(s)
    const copy=deserialize(serialize(s))
    const first=copy.achievements.reserve
    ;[dip.since,dip.interrupted.reason,resumed.since,resumed.interrupted.time,resumed.interrupted.cash,
      early,first.since,first.time,reserveStatus(copy).days,copy.noticeBoard.filter(n=>n.key==='career:reserve').length]
  `)
  assert.deepEqual([...rows],[null,'cash',11.75,11.5,299.99,false,11.75,101.75,0,1])
})

test('a higher payroll can break the run without touching the bank balance, even within a day',()=>{
  const rows=model(`
    const s=startShift()
    s.time=7.125
    s.liabilities=300-reserveStatus(s).bills
    checkReserve(s)
    const full=reserveStatus(s)
    s.workers[0].wage++
    checkReserve(s)
    const higher=reserveStatus(s)
    s.workers[0].wage--
    checkReserve(s)
    const lower=reserveStatus(deserialize(serialize(s)))
    ;[full.bills,full.days,higher.cash,higher.limit,higher.since,higher.interrupted.reason,lower.since,lower.days]
  `)
  assert.deepEqual([...rows],[300,7.125,300,303,null,'bills',7.125,0])
})

test('a paid research instalment disappears from the investment price, the floor applies once per company',()=>{
  const rows=model(`
    ;[180,420].flatMap(bills=>{
      const s=startShift()
      s.liabilities=bills-reserveStatus(s).bills
      const target=investmentReserve(s)+150+24
      s.money=target
      borrow(s,120,true,12)
      const cash=reserveStatus(s).cash
      settleDebt(s,120)
      book(s,-150,'Research','lab')
      const after=investmentReserve(s)+24
      book(s,-24,'Drive','investment')
      const q=reserveStatus(s)
      return [target,cash,after,q.cash,q.limit,q.bills]
    })
  `)
  assert.deepEqual([...rows],[474,474,324,300,300,180,594,594,444,420,420,420])
})

test('one cent short suppresses the upgrade recommendation without blocking a deliberate purchase',()=>{
  const rows=model(`
    const s=startShift()
    grantTechnology(s,1)
    const part=retrofitQuote(s,s.presses[0])
    const offer=()=>retrofitReturn(s,part,20,5,0)
    s.money=300+part.price
    const covered=offer()
    s.money-=.01
    const short=offer()
    const action=orderRetrofit(s,part.token)
    ;[covered.reserve,covered.score>0,short.reserve,short.score>0,action,s.money]
  `)
  assert.deepEqual([...rows],[0,true,-.01,false,true,299.99])
})

test('three months of subsidiary fees and management salaries use the same calendar as the plant',()=>{
  const rows=model(`
    const s=startShift()
    s.money=10000
    const p=plantAt(s,1)
    tradeShares(s,p,100)
    setPlantDirector(s,p,true)
    const q=reserveStatus(s),c=forecastCash(s)
    p.open=false
    const idle=reserveStatus(s)
    ;[q.breakdown.works===3*siteFor(p).fee,c.works===siteFor(p).fee,
      q.breakdown.wages===3*(payroll(s)+directorSalary(p)),idle.breakdown.works]
  `)
  assert.deepEqual([...rows],[true,true,true,3])
})

test('legacy closing balances prove no continuous run, a finished chapter keeps its original proof',()=>{
  const rows=model(`
    ;[false,true].flatMap(finished=>{
      const s=startShift()
      s.month=4
      s.time=4*MONTH
      s.history=[3,2,1].map(month=>({month,profit:2,cash:45000}))
      s.money=450
      delete s.finance.reserve
      careerFirst(s,'reserve',{amount:200,required:65})
      if(finished) careerFirst(s,'chapter2',{cash:200,required:65})
      const copy=deserialize(serialize(s))
      checkReserve(copy)
      const saved=serialize(copy)
      return [careerDone(copy,'reserve'),careerDone(copy,'chapter2'),reserveStatus(copy).days,
        copy.finance.legacyReserve?.amount,copy.achievements.reserve?.amount,serialize(deserialize(saved))===saved]
    })
  `)
  assert.deepEqual([...rows],[false,false,0,200,undefined,true,true,true,0,undefined,200,true])
})

test('corrupt clock, amounts, dates and contradictory interruptions cannot become evidence',()=>{
  for(const field of ['since=-1','since=1','history=[]','history[0].cash=299','history[0].limit=299',
    'history[0].cash=.001','history[0].time=1','history.push(r.history[0])',
    'interrupted={time:0,cash:300,limit:300,reason:"cash"}','interrupted={time:0,cash:200,limit:300,reason:"hack"}']) {
    assert.throws(()=>model(`
      const s=startShift(),r=s.finance.reserve
      r.${field}
      deserialize(serialize(s))
    `),/Dateiformat/,field)
  }
})
