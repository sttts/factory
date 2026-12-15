const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// A running pre-portfolio contract with a 9 M instalment must survive unchanged.
test('a version-three fixed loan keeps its agreed payments when another loan is taken out',()=>{
  const results=model(`
    const data=JSON.parse(serialize(startShift()))
    data.version=3
    const old=data.state
    old.money=200
    delete old.startingCash
    delete old.loans
    delete old.lastLoan
    delete old.overdraft
    old.debt=237
    old.credit={fixed:true,rate:4,installment:9,next:1}
    const s=deserialize(JSON.stringify(data))
    const net=wealth(s),bill=bankBill(s)
    const free=availableCredit(s)
    const invalid=[-1,0,NaN,Infinity,1.2,free+1].every(n=>!borrow(s,n,false))
    const rejected=!borrow(s,100,true,0)
    borrow(s,100,false,12)
    const copy=deserialize(serialize(s))
    ;[invalid,rejected,bill.total,copy.debt,copy.money,copy.loans.length,copy.loans[0].rate,
      copy.loans[0].installment,copy.loans[1].installment,copy.loans[1].fixed,wealth(copy)===net,
      availableCredit(copy)===loanLimit(copy)-copy.debt,cashTrend(copy,true).current]
  `)
  assert.deepEqual([...results],[true,true,9.79,337,300,2,4,9,8.34,false,true,true,0])
})

test('the calendar, business strip and investment runway include every contract and never mutate one',()=>{
  const results=model(`
    const s=startShift()
    s.money=200
    borrow(s,100,true,12)
    borrow(s,300,false,24)
    const saved=serialize(s)
    const cash=forecastCash(s)
    const detail=businessItems(s).find(t=>t.key==='credit').detail
    const cost={materials:0,transport:0,upkeep:0,plan:{payment:13}}
    const reserve=runway(s,s.job,cost)
    const untouched=serialize(s)===saved
    const monthly=cash.payments-cash.interest-cash.installment
    for(let i=1;i<=13;i++) {
      s.month=i
      chargeCredit(s)
      book(s,-monthly,'Betrieb')
    }
    ;[untouched,cash.interest,cash.installment,cash.next,detail.includes(unitMark(22.84)),
      bankAmount(reserve.minimum),s.money,s.loans.length,s.loans[0].id]
  `)
  assert.deepEqual([...results],[true,2,20.84,556.16,true,46.35,46.35,1,2])
})

test('a scheduled quarterly change affects variable loans together, including after a missed payment',()=>{
  const results=model(`
    const s=startShift()
    s.money=200
    borrow(s,100,true)
    borrow(s,100,false)
    borrow(s,100,false)
    s.month=2
    s.baseRate=10
    s.money=6
    const before=bankBill(s)
    const rating=creditScore(s)
    s.month++
    chargeCredit(s)
    const next=deserialize(serialize(s))
    ;[before.items[1].apr, ...next.loans.map(c=>c.rate),next.missed,next.debt,
      next.loans.every(c=>c.next===4),creditScore(next)<rating]
  `)
  assert.ok(results[0]>6)
  assert.deepEqual([...results].slice(1),[6,results[0],results[0],2,297.22,true,true])
})

test('top-ups reprice just the selected contract and consolidation charges once without a new payout',()=>{
  const results=model(`
    const s=startShift()
    borrow(s,300,true)
    borrow(s,100,false)
    const old=JSON.stringify(s.loans[0])
    s.baseRate+=3
    const rate=loanRate(s)
    borrow(s,100,true,24,2)
    const changed=s.loans[1]
    const before=JSON.stringify(s.loans[0])===old&&changed.balance===200&&!changed.fixed&&changed.rate===rate
    settleDebt(s,50,1)
    const balances=s.loans.map(c=>c.balance)
    const net=wealth(s),cash=s.money,quoted=loanRate(s)
    refinance(s)
    const saved=serialize(s)
    settleDebt(s,50,1)
    borrow(s,100,false,36,2)
    ;[before,...balances,cash-s.money,s.loans.length,s.loans[0].fixed,s.loans[0].rate===quoted,
      s.debt,net-wealth(s),serialize(s)===saved]
  `)
  assert.deepEqual([...results],[true,250,200,5,1,true,true,450,5,true])
})

test('a second click or a reload cannot charge for the same fixed schedule twice',()=>{
  const result=model(`
    const s=startShift()
    s.money=200
    borrow(s,100,true,12)
    const offer=refinanceOffer(s)
    refinance(s)
    const saved=serialize(s)
    refinance(s)
    const copy=deserialize(saved)
    refinance(copy)
    const identical=saved===serialize(s)&&serialize(copy)===saved
    copy.baseRate++
    refinance(copy)
    const worse=copy.money
    copy.baseRate-=2
    refinance(copy)
    ;[offer.first,offer.total,identical,worse,copy.money,copy.loans[0].rate]
  `)
  assert.deepEqual([...result],[3.28,9.24,true,295,290,5])
})

test('the final fractional payment clears the debt and quoted interest matches the ledger',()=>{
  for(const months of [12,24,36]) {
    const results=model(`
      const s=startShift()
      const quote=loanQuote(100,loanRate(s),${months})
      borrow(s,100,true,${months})
      for(let m=1;m<=${months};m++) {
        if(!s.loans.length) throw Error('early payoff')
        s.month=m
        chargeCredit(s)
      }
      ;[s.debt,s.loans.length,bankAmount(foundingCash-s.money)===quote.total,s.missed,serialize(deserialize(serialize(s)))===serialize(s)]
    `)
    assert.deepEqual([...results],[0,0,true,0,true])
  }
})

test('an optional revolving line covers deficits, reserves capacity only once and sweeps receipts',()=>{
  const results=model(`
    const s=startShift()
    s.money=200
    const free=availableCredit(s)
    setOverdraft(s,201)
    const refused=!s.overdraft.limit
    setOverdraft(s,200)
    const reserved=availableCredit(s)===free-200&&bankBill(s).total===0
    book(s,-270.25,'Rechnung')
    const cost=bankBill(s).interest
    const drawn=s.money===0&&s.debt===70.25&&s.overdraft.used===70.25&&availableCredit(s)===loanLimit(s)-200
    setOverdraft(s,0)
    const copy=deserialize(serialize(s))
    const rate=loanRate(copy)
    const higher=cost===interestFor(70.25,rate+6)&&cost>interestFor(70.25,rate)
    copy.month++
    chargeCredit(copy)
    const capitalized=copy.debt===bankAmount(70.25+cost)
    book(copy,40,'Lieferung','sale')
    const partial=copy.money===0&&copy.debt===bankAmount(30.25+cost)
    book(copy,60,'Lieferung','sale')
    setOverdraft(copy,0)
    ;[refused,reserved,drawn,higher,capitalized,partial,copy.overdraft.limit,copy.debt,copy.money,
      copy.revenue,bankAmount(copy.expenses-270.25),cost]
  `)
  assert.deepEqual([...results].slice(0,8),[true,true,true,true,true,true,0,0])
  assert.equal(results[8],Number((29.75-results[11]).toFixed(2)))
  assert.equal(results[9],100)
  assert.equal(results[10],results[11])
})

test('an approved line can cover loan payments, but crossing it still leaves an actual shortfall',()=>{
  const results=model(`
    const s=startShift()
    s.money=200
    borrow(s,100,true)
    setOverdraft(s,50)
    book(s,-300,'Baustelle')
    const due=bankBill(s)
    const forecast=forecastCash(s)
    s.month++
    chargeCredit(s)
    const paid=s.missed===0&&s.overdraft.used===due.total&&s.money===0&&s.debt===100+due.interest
    book(s,-80,'Rechnung')
    ;[paid,forecast.next,forecast.movement===forecast.payments,s.money,s.overdraft.used]
  `)
  assert.deepEqual([...results],[true,0,true,-33.28,50])
})

test('malformed portfolios cannot replace an existing save',()=>{
  for(const edit of ['s.loans=null','s.debt++','s.loans[0].rate=-1','s.loans[0].installment=0',
    's.loans[0].balance=0.005','s.loans[1].id=1','s.lastLoan=0','s.overdraft.limit=201','s.overdraft.used=1']) {
    assert.throws(()=>model(`
      const s=startShift()
      borrow(s,100,true)
      borrow(s,100,false)
      ${edit}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('payroll outlook matches an actual new loan and a top-up even with a drawn credit line',()=>{
  const results=model(`
    const s=startShift()
    setOverdraft(s,100)
    book(s,-250,'Rechnung')
    const rows=[]
    for(const old of [undefined,1]) {
      const current=s.loans.find(c=>c.id===old)
      const before=serialize(s)
      const preview=creditOutlook(s,100,24,current)
      const unchanged=serialize(s)===before
      const ok=borrow(s,100,true,24,old)
      rows.push(unchanged,ok,preview.now===s.money,preview.next===forecastCash(s).next)
    }
    rows
  `)
  assert.deepEqual([...results],Array(8).fill(true))
})
