'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Exercise the real ordering in tick, including work due exactly at the boundary.
const boundary=`
  const roll=()=>{
    s.time=(s.month+1)*MONTH-step
    tick(s)
    return s.history[0]
  }
`
function check(src,expected) {
  assert.deepEqual([...model(boundary+src)],expected)
}

test('the first day pays the new month, including the first day of a new tax year',()=>{
  check(`
    let s=startShift()
    s.accounts=[{amount:120,month:1,name:'Customer'}]
    const first=roll(),trend=cashTrend(s)
    const early=careerDone(s,'profit')
    const open=s.runningMonth.income-s.runningMonth.expenses
    closePlantMonth(s)
    s=deserialize(serialize(s))
    const second=roll(),annual=s.taxesDue
    const third=roll(),fourth=roll()
    ;[first.profit,first.operating,first.cash,early,open,trend.current,
      second.profit,second.operating,second.cash,s.achievements.profit.month,annual,
      third.profit,third.cash,fourth.profit,fourth.cash,s.taxesDue,s.history.length]
  `,[0,0,0,false,99,99,99,99,9900,1,18,-21,-2100,-21,-3900,0,4])
})

test('a branch finishes the old shift before payroll and its sales can avert insolvency on the last day',()=>{
  check(`
    [true,false].flatMap(wholesale=>{
      const s=startShift(null,1,35)
      s.money=10000
      const p=s.network.plants.find(p=>siteFor(p).product===17)
      tradeShares(s,p,100)
      s.job=s.purchase=null
      s.autoOrder=s.autoBuy=false

      // Three days of work precede payroll, two follow it. Only the old shift can be sold today.
      s.month=s.network.lastMonth=3
      s.time=4*MONTH-3
      s.money=16
      s.unpaidSince=0
      p.finished=p.produced=p.completed=10
      p.wholesale=wholesale
      tick(s,5,false)
      const m=s.history[0]
      return [m.profit,m.operating,p.output,p.sold,p.completed,s.money>0,s.unpaidSince,s.lost]
    })
  `,[-1.34,-1.34,11,11,2,true,null,false,-1.34,-1.34,11,0,1,false,0,true])
})

test('an installed drive and loan service belong to the day of handover, not the previous report',()=>{
  check(`
    const s=startShift()
    s.autoBuy=s.autoOrder=false
    borrow(s,120,true,12)
    grantTechnology(s,1)
    const p=s.presses[0]
    orderRetrofit(s,retrofitQuote(s,p).token)
    p.fitting.remaining=motionSeconds(step)
    const a=roll(),b=roll(),c=roll()
    ;[p.retrofit.months[0],s.firstRetrofit.month,s.achievements.retrofit.month,
      a.profit,a.operating,a.cash,b.profit,b.operating,b.cash,c.profit,c.cash]
  `,[1,1,1,0,0,-2400,-21.5,-21.5,-3150,-21.46,-3146])
})

test('the board distributes the three closed results, the new quarter reports the distribution in cash',()=>{
  check(`
    const s=startShift()
    s.autoBuy=s.autoOrder=false
    tradeEquity(s,40)
    book(s,363,'Customer','sale')
    const before=s.money,reserve=reserveStatus(s)
    roll()
    roll()
    const forecast=forecastCash(s)
    roll()
    const result=s.listing.last,dividend=s.listing.dividend
    const paid=[reserve.limit,reserve.bills,reserve.committed,bankAmount(before-s.money),forecast.next===s.money,forecast.dividend]
    const next=roll()
    ;[...paid,result,dividend,s.achievements.quarter.amount,next.profit,next.operating,next.cash,s.listing.result]
  `,[300,192.2,3,189.2,true,64.2,321,64.2,321,-21,-21,-14720,-21])
})

test('sub-cent differences never produce a fictional profitable month or a complete period from gaps',()=>{
  check(`
    const s=startShift()
    book(s,.004,'A','sale')
    book(s,.004,'B','sale')
    const a=roll()
    const incomplete=operatingQuarter(s)
    s.month=5
    s.history=[{month:4,operating:90},{month:2,operating:90},{month:1,operating:90}]
    ;[a.profit,a.operating,a.cash,careerDone(s,'profit'),incomplete,operatingQuarter(s),tradingWindow(s,6,'profit')]
  `,[0,0,0,false,undefined,undefined,undefined])
})

test('three months without receipts cover the last instalment, tax declaration and water bill exactly once',()=>{
  check(`
    const s=startShift()
    s.autoBuy=s.autoOrder=false
    s.job=s.purchase=null
    s.accounts=[{amount:500,month:1,name:'Customer'}]
    book(s,300,'Lot','sale')
    s.taxesDue=11
    s.liabilities=7
    s.water.current.city=10
    borrow(s,120,true,12)
    settleDebt(s,110)
    setOverdraft(s,100)
    const before=s.money,unchanged=serialize(s)
    const {cash,limit,bills,breakdown}=reserveStatus(s)
    const same=serialize(s)===unchanged
    s.accounts=[]
    s.overdraft.limit=0
    const noCredit=reserveStatus(s).bills
    roll()
    const first=bankAmount(before-s.money)
    roll()
    const assessment=s.taxesDue
    roll()
    ;[cash,limit,bills,breakdown.interest,breakdown.tax,breakdown.other,same,noCredit,first,assessment,bankAmount(before-s.money)]
  `,[600,300,131.64,.04,61,7.6,true,131.64,49.64,50,141.64])
})

test('today’s receipts cannot earn a reserve before payroll, an unused credit line cannot fill the gap',()=>{
  check(`
    const s=startShift()
    s.autoBuy=s.autoOrder=false
    s.job=s.purchase=null
    setOverdraft(s,100)
    s.money=45
    s.accounts=[{amount:20,month:1,name:'Customer'}]
    roll()
    const afterPayday=[s.money,operatingReserve(s),careerDone(s,'reserve')]
    borrow(s,120,true,12)
    checkReserve(s)
    ;[...afterPayday,reserveStatus(s).cash,investmentReserve(s),careerDone(s,'reserve'),careerDone(s,'quarter')]
  `,[44,300,false,44,420,false,false])
})

test('freight stays reserved until side-gate pickup and is never charged in advance for spot sales',()=>{
  check(`
    const s=startShift()
    const reserve=()=>purchaseBudget(s).committed
    const initial=reserve()
    s.lines.push({id:1,product:9,remaining:8,parts:8,packed:0,spot:false})
    const boxed=reserve()
    s.lines[0].remaining=s.lines[0].parts=0
    s.freight=[{line:1,product:9,qty:8,spot:false}]
    const waiting=reserve()
    s.freight[0].spot=true
    ;[initial,boxed,waiting,reserve()]
  `,[3,6,6,3])
})

test('the chosen product determines the quoted lot, tool, floor plan and installation',()=>{
  check(`
    const s=startShift()
    const early=parallelPlan(s,9)
    s.skills.push(9,13)
    const cans=parallelBudget(s),wood=parallelBudget(s,9)
    const q=parallelPlan(s,wood.lot.product)
    const air=parallelPlan(s,13)
    const order=orderRemodel(s,q.plan)
    ;[early.issue,cans.type,wood.type,wood.lot.product,wood.cost,q.cost,wood.firstLot!==cans.firstLot,
      q.added[0].type,air.issue,order,s.lines[0].product]
  `,['Forschung fehlt','press','finish-wood',9,200,200,true,'finish-wood','Nicht verfügbar',true,9])
})

test('v5 first-day receipts move to the proved period on reload without repeating a sale or award',()=>{
  check(`
    let s=startShift()
    s.accounts=[{amount:120,month:1,name:'Customer'}]
    roll()
    const old=JSON.parse(serialize(s))
    old.version=5
    delete old.state.finance
    old.state.history[0].profit=99
    old.state.runningMonth.income=old.state.runningMonth.expenses=0
    const saved=old.state
    s=deserialize(JSON.stringify(old))
    const a=s.history[0],opening=s.runningMonth.income-s.runningMonth.expenses
    const same=['money','ledger','accounts','achievements','news','cashBook'].every(k=>JSON.stringify(s[k])===JSON.stringify(saved[k]))
    const b=roll()
    const copy=deserialize(serialize(s))
    ;[a.month,a.profit,a.operating,opening,same,b.month,b.profit,b.operating,copy.history.length,copy.history[1].profit]
  `,[0,0,0,99,true,1,99,99,2,0])
})

test('incomplete v5 cash records preserve the figures but cannot prove a positive half-year',()=>{
  check(`
    const s=startShift()
    s.month=6
    s.time=MONTH*6
    s.history=[5,4,3,2,1,0].map(month=>({month,profit:99,operating:99}))
    const old=JSON.parse(serialize(s))
    old.version=5
    delete old.state.finance
    delete old.state.cashBook
    const copy=deserialize(JSON.stringify(old))
    ;[copy.history[0].profit,operatingQuarter(copy),tradingWindow(copy,6,'profit'),copy.finance.clearMonths]
  `,[99,undefined,undefined,0])
})

test('share issues at 51% and 49% do not earn a thousand even though cash and company value rise',()=>{
  check(`
    let s=startShift()
    const first=tradeEquity(s,51)
    for(let i=0;i<3601;i++) tick(s,step/secondsPerDay)
    const second=tradeEquity(s,49)
    updateWealthGoals(s)
    const gross=bankAmount(wealth(s)-s.foundingWealth)
    const adjusted=earnedWealth(s)
    const empty=!careerDone(s,'capital')
    s=deserialize(serialize(s))
    const principal=s.finance.equity
    const old=JSON.parse(serialize(s))
    old.version=5
    delete old.state.finance
    const migrated=deserialize(JSON.stringify(old))
    book(s,1100,'Customer','sale')
    updateWealthGoals(s)
    ;[first,second,gross,adjusted,empty,principal,earnedWealth(migrated),careerDone(s,'capital')]
  `,[true,true,1149.71,-45.1,true,119481,-45.1,true])
})

test('delisting keeps the net principal independent of the commission and borrowing',()=>{
  check(`
    let s=startShift()
    tradeEquity(s,20)
    const price=s.listing.price
    s.month++
    s.listing.price=price-1
    const bought=tradeEquity(s,-20)
    s=deserialize(serialize(s))
    const growth=earnedWealth(s)
    borrow(s,100,true,12)
    ;[bought,!s.listing,s.finance.equity,growth,earnedWealth(s),careerDone(s,'capital')]
  `,[true,true,2000,-9.28,-9.28,false])
})

test('one retained 24 M surplus can pay for only one of two simultaneous drives, even across a reload',()=>{
  check(`
    let s=startShift()
    grantTechnology(s,1)
    book(s,24,'First sale','sale')
    for(const p of s.presses) {
      if(!orderRetrofit(s,retrofitQuote(s,p).token)) throw Error('Order rejected')
    }
    const before=[s.finance.surplus,...s.presses.map(o=>o.fitting.retained),careerDone(s,'selfFunded')]
    s=deserialize(serialize(s))

    // Finish the second drive first. The ordinary handover cannot inherit the first drive's earnings.
    s.presses[0].health=0
    advanceRetrofits(s,6)
    const second=[s.achievements.retrofit.machine,careerDone(s,'selfFunded')]
    s.presses[0].health=100
    advanceRetrofits(s,6)
    const a=deserialize(serialize(s)).achievements.selfFunded
    ;[...before,...second,a.amount,a.machine,a.stage,s.finance.surplus]
  `,[0,2400,0,false,'a2',false,24,'a1',2,0])
})

test('founding money, loans, shares and spent profits do not count as retained funds',()=>{
  check(`
    ;['start','loan','shares','spent','loss'].map(mode=>{
      const s=startShift()
      grantTechnology(s,1)
      if(mode==='loan') borrow(s,100,true,12)
      if(mode==='shares') tradeEquity(s,30)
      if(mode==='spent') {
        book(s,24,'Sale','sale')
        book(s,-1,'Plant','investment')
      }
      if(mode==='loss') {
        book(s,-1,'Wages','payroll')
        book(s,24,'Sale','sale')
      }
      orderRetrofit(s,retrofitQuote(s,s.presses[0]).token)
      advanceRetrofits(s,6)
      return careerDone(s,'retrofit')&&!careerDone(s,'selfFunded')
    })
  `,[true,true,true,true,true])
})

test('cancelling an untouched order releases only its original funding, stale and late requests do nothing',()=>{
  check(`
    let s=startShift()
    grantTechnology(s,1)
    book(s,9,'First sale','sale')
    const before=[s.money,s.assetValue]
    const q=()=>retrofitQuote(s,s.presses[0],true)
    orderRetrofit(s,q().token)
    const stale=q().cancelToken
    s=deserialize(serialize(s))
    const wrong=cancelRetrofit(s,stale),live=q().cancelToken
    const once=cancelRetrofit(s,live),again=cancelRetrofit(s,live)
    const restored=[s.money===before[0],s.assetValue===before[1],s.finance.surplus,!s.fittingKeys]
    book(s,15,'Second sale','sale')
    orderRetrofit(s,q().token)
    const prior=cancelRetrofit(s,live),ticket=q().cancelToken
    advanceRetrofits(s,1)
    const late=cancelRetrofit(s,ticket)
    advanceRetrofits(s,5)
    ;[wrong,once,again,...restored,prior,late,s.finance.surplus,careerDone(s,'selfFunded')]
  `,[false,true,false,true,true,900,true,false,false,0,true])
})

test('an unused facility is harmless, a draw repaid the same day breaks six complete months',()=>{
  check(`
    let s=startShift()
    s.autoBuy=s.autoOrder=false
    s.job=s.purchase=null
    setOverdraft(s,100)
    for(let i=0;i<4;i++) roll()
    const before=s.finance.clearMonths
    book(s,-s.money-1,'Temporary','capital')
    book(s,400,'Release','capital')
    const after=[s.finance.lastDraw,s.finance.clearMonths,s.overdraft.used]
    for(let i=0;i<6;i++) roll()
    s=deserialize(serialize(s))
    const five=[s.finance.clearMonths,careerDone(s,'noOverdraft')]
    roll()
    ;[before,...after,...five,s.finance.clearMonths,s.achievements.noOverdraft.month,s.finance.lastDraw]
  `,[4,4,0,0,5,false,6,10,4])
})

test('a recession requires trading and a positive operating balance during the exact interval',()=>{
  check(`
    const results=[]
    let s
    for(const mode of ['idle','loss','win']) {
      s=startShift()
      s.autoBuy=s.autoOrder=false
      s.job=s.purchase=null
      s.money=500
      book(s,250,'Previous receipt','sale')
      s.time=1
      disaster(s,'Wirtschaftskrise')
      if(mode==='idle') book(s,400,'Previous shares','dividend')
      else {
        s.components={9:mode==='win'?40:1}
        s.prices[9]=10
        s.skills.push(9)
        sellComponents(s,9)
      }
      for(let i=0;i<8;i++) {
        roll()
        if(i===2) s=deserialize(serialize(s))
        if(i<7&&careerDone(s,'resilient')) throw Error('Premature award')
      }
      const c=s.finance.lastCrisis
      book(s,300,'Later receipt','sale')
      results.push(c.start,c.end,c.traded,c.operating,careerDone(s,'resilient'))
    }
    results
  `,[1,240,false,23200,false,1,240,true,-15800,false,1,240,true,23200,true])
})

test('invalid credit history, crisis dates and excess retrofit funding cannot enter a save',()=>{
  for(const field of ['finance.clearMonths=2','finance.equity=0.1','finance.surplus=null',
    'finance.lastDraw=1','finance.crisis={start:5,traded:false,operating:0}','presses[0].fitting.retained=2401']) {
    assert.throws(()=>model(`
      const s=startShift()
      grantTechnology(s,1)
      orderRetrofit(s,retrofitQuote(s,s.presses[0]).token)
      s.${field}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})
