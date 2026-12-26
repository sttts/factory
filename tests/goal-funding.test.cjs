'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const run=code=>model(code,['business-advice','guide','guide-stages','career-ui','series-goal','exchange-ui'])

// These funding scenarios start after a profitable quarter, with all earlier goals proven.
const quarter=`
  s.month=3
  s.time=3*MONTH
  s.history=[2,1,0].map(month=>({month,profit:10,operating:10}))
  s.earlierFirsts=['profit','regular','quarter','reserve']
`

test('two paid main-line lots have to cover their measured costs, including after reload',()=>{
  const results=run(`
    let s=startShift()
    s.autoOrder=false
    const wins=()=>parallelBudget(s).wins
    recordLotCost(s.job,'materials',100)
    recordLotCost(s.job,'labour',27)
    dispatch(s)
    const pending=wins()
    s=deserialize(serialize(s))
    monthEnd(s)
    const first=s.mainMargins[0]
    const spot=cost=>{
      s.job=marketLot(s,0)
      recordLotCost(s.job,'materials',cost)
      dispatch(s)
      return wins()
    }
    const pair=spot(15)
    const restored=parallelBudget(deserialize(serialize(s))).wins
    const loss=spot(500)
    book(s,2000,'Kunde','sale')
    const unrelated=wins()
    ;[pending,first,pair,restored,loss,unrelated,spot(10),spot(20),s.mainMargins.length]
  `)
  assert.deepEqual([...results],[0,230,2,2,0,0,1,2,2])
})

test('old jobs without tracked costs remain playable without treating their whole price as profit',()=>{
  assert.equal(run(`
    let s=startShift()
    dispatch(s)
    delete s.accounts[0].mainMargin
    s=deserialize(serialize(s))
    monthEnd(s)
    parallelBudget(s).wins
  `),0)
  for(const field of ['s.mainMargins=[1,2,3]','s.mainMargins=["bonus"]','s.accounts[0].mainMargin="profit"']) {
    assert.throws(()=>run(`const s=startShift(); dispatch(s); ${field}; deserialize(serialize(s))`),/Dateiformat/)
  }
})

test('Hilde needs capital, staff and a feasible plan even for a pinned line goal',()=>{
  const flags=run(`
    const s=startShift()
    s.skills.push(1)
    dispatch(s)
    chooseAmbition(s,'parallel')
    const offer=()=>businessAdvice(s).find(t=>t.parallel)
    s.money=10000
    for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
    const early=offer()
    s.mainMargins=[23,40]
    ${quarter}
    const unstaffed=offer()
    hireLineCrew(s)
    s.liabilities=300
    const q=expansionQuote(s)
    s.overdraft.limit=500
    s.money=q.required-1
    const low=offer()
    const before=serialize(s)
    const pinned=nextGuideGoal(s,null)
    if(before!==serialize(s)) throw Error('The preview mutated the company')
    s.money++
    const ready=offer()
    s.liabilities++
    const bills=offer()
    s.liabilities--
    s.remodel={}
    ;[!early,!unstaffed,!low,pinned.funding.required===q.required,ready.parallel.required===q.required,
      ready.parallel.product===1,!bills,!offer()]
  `)
  assert.ok(flags.every(Boolean))
})

test('a pinned second line keeps its units and suggests another product while funding and staff needs change',()=>{
  const flags=run(`
    const s=startShift()
    s.skills.push(1)
    s.firstResearch=1
    s.runNotes={paid:{product:1}}
    dispatch(s)
    ${quarter}
    chooseAmbition(s,'parallel')
    for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
    const next=()=>nextGuideGoal(s)
    s.money=100
    const prove=next()
    s.mainMargins=[23,40]
    const cash=next()
    s.money=cash.funding.required
    const crew=next()
    hireLineCrew(s)
    const ready=next()
    ;[prove.need,cash.need,crew.need,ready.need,!!businessAdvice(s).find(c=>c.parallel),
      s.guideTarget.product==null,
      [prove,cash,crew,ready].every(g=>g.id===1&&g.title==='Zweite Linie aufbauen'&&g.score==='1 / 2')]
  `)
  assert.deepEqual([...flags],['proof','cash','staff',undefined,true,true,true])
})

test('expansion, plan and payroll price the same three application letters, including partial hiring',()=>{
  const result=run(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
    for(const job of lineJobs) advertiseJob(s,job)
    for(let i=0;i<3800&&!s.month;i++) tick(s)
    const before=payroll(s),budget=parallelBudget(s,1),q=parallelPlan(s,1)
    const plan=buildEstimate(s,q.added,q.lines)
    const quotes=[]
    for(const role of ['Transport','Fertigung','Verpackung']){
      const i=s.applicants.findIndex(w=>w.job===role)
      if(i<0||!hire(s,i)) throw Error(role)
      const next=parallelBudget(s,1)
      quotes.push(next.required===budget.required&&next.wages+payroll(s)-before===budget.wages)
    }
    const empty=lineHiring({...s,applicants:[]},[null,1,2])
    ;[plan.wages,budget.wages,payroll(s)-before,...quotes,empty.wages===bankAmount(estimatedWage(s))]
  `)
  assert.deepEqual([...result],[10,10,10,true,true,true,true])
})

test('all founders can staff the line at the saved target, including the cost of land in smaller workshops',()=>{
  const flags=run(`
    Object.keys(startingIndustries).map(id=>{
      const s=startShift(null,+id)
      for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
      for(const [i,job] of lineJobs.entries()) s.applicants[i].job=job
      const small=parallelBudget(s)
      if(small.land!==(s.workers.length+3>staffLimit(s)?plotPrice(s):0)) return false
      arrangeWorkshop(s,0)
      dispatch(s)
      s.mainMargins=[12,15]
      ${quarter}

      // Quote an open contract in this quarter, not the expired founding offer.
      Object.assign(s.contracts[s.product],{due:s.month+12,price:8})
      const q=parallelBudget(s)
      s.money=q.required
      hireLineCrew(s)
      const staffed=parallelBudget(s)
      return !q.land&&q.wages>0&&!staffed.wages&&q.required===staffed.required&&parallelReady(s)
    })
  `)
  assert.equal(flags.length,4)
  assert.ok(flags.every(Boolean))
})

test('even a wealthy company with two profitable receipts should avoid a loss on its next line',()=>{
  const flags=run(`
    const s=startShift()
    s.skills.push(1)
    dispatch(s)
    s.money=10000
    s.mainMargins=[20,21]
    ${quarter}
    Object.assign(s.contracts[1],{due:s.month+12,price:8})
    for(let i=0;i<3;i++) hire(s,0)
    chooseAmbition(s,'parallel')
    const advice=()=>businessAdvice(s).some(c=>c.parallel)
    const good=advice()
    s.contracts[1].price=s.prices[1]=.1
    const blocked=nextGuideGoal(s,null)
    ;[good,blocked.need==='profit',blocked.funding.profit<0,!advice(),!expansionQuote(s)]
  `)
  assert.ok(flags.every(Boolean))
})

test('a running side order consumes paid stock once before the next proposal',()=>{
  const flags=run(`
    const s=startShift()
    s.job=s.purchase=null
    s.stock[0]=30
    const lot=marketLot(s,0)
    const need=()=>purchaseBudget(s,lot)
    const initial=need()
    s.lines.push({id:1,product:0,remaining:20,parts:3,transit:2,packed:1,spot:true})
    const shared=need()
    s.lines[0].remaining+=30
    const short=need()
    ;[!initial.plan.buy,!shared.committed,shared.plan.buy===8,short.plan.buy===24,
      short.committed===blankCost(s,0,14),s.stock[0]===30]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('a loss on a small spot sale cannot lower the savings target for a larger viable contract',()=>{
  const flags=run(`
    const s=automatedShift()
    arrangeWorkshop(s,0)
    dispatch(s)
    s.skills.push(1)
    s.money=1000
    s.liabilities=300
    s.prices[1]=.1
    const order=Object.assign(s.contracts[1],{qty:84,price:10,due:9})
    chooseAmbition(s,'expansion')
    const {line:q}=nextGuideGoal(s)
    const {projected,line}=plannedLine(s,1)
    const contract={...order,routeLine:line.id}
    const cost=orderCost(projected,contract),p=cost.plan
    const purchase=q.cost+openingInputs(s,1,p)+cost.transport+cost.upkeep
    order.price=.1
    ;[orderCost(s,marketLot(s,1)).net<0,!q.lot.spot,q.profit===bankAmount(cost.net),q.launch===bankAmount(purchase),
      q.required>Math.ceil(purchase+investmentReserve(s)),q.plan.payment===8,q.months===8,
      q.required===bankAmount(purchase+s.liabilities+500),nextGuideGoal(s).line.profit<0,!expansionQuote(s)]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('paid goals keep a reserve for running orders, wages and bills and resume at the threshold',()=>{
  const flags=run(`
    const s=startShift()
    s.liabilities=300
    const check=(key,extra={})=>{
      const goal={key,score:'0 / 1',title:key,...extra}
      const get=()=>fundedGoal(s,goal)
      s.money=10000
      const {required}=get().funding
      s.money=required-1
      const blocked=get()
      s.money++
      const ready=get()
      s.taxesDue=1
      const tax=get()
      s.taxesDue=0
      return !!blocked.aim&&!ready.aim&&!!tax.aim&&required>investmentReserve(s)
    }
    const tests=[check('invention',{tech:1}),check('modernize')]
    grantTechnology(s,1)
    tests.push(check('modernize'))
    chooseAmbition(s,'expansion')
    const goal=()=>nextGuideGoal(s)
    const required=goal().funding.required
    s.money=bankAmount(required-.01)
    tests.push(goal().need==='cash')
    s.money=required
    tests.push(!goal().need)
    s.taxesDue=.01
    tests.push(goal().need==='cash',goal().funding.required===bankAmount(required+.01),required>investmentReserve(s))
    for(const key of ['automatic','director','link','stake','control','retrofit','regular']) {
      if(knownAmbition(key)||goalFunding(s,{key})) throw Error('Retired investment: '+key)
    }
    tests
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})
