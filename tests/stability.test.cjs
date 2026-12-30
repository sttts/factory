const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('one good operating quarter can contain two lean months, but no loans or asset sales',()=>{
  const result=model(`
    let s=startShift()
    s.job=s.purchase=null
    const close=(amount)=>{
      book(s,amount,'Cash',amount>0?'sale':'payroll')
      s.time=++s.month*MONTH
      closePlantMonth(s)
    }
    book(s,400,'Loan','loan')
    book(s,200,'Sale of land','disposal')
    close(-20)
    close(-30)
    close(40)
    const first=operatingQuarter(s)
    if(s.achievements?.quarter) throw Error('Financing is not operating income')
    s=deserialize(serialize(s))
    close(50)
    const a=s.achievements
    const quarter=a.quarter
    close(-10)
    close(80)
    const second=deserialize(serialize(s))
    ;[first,quarter.amount,quarter.month,quarter===a.quarter,a.stable.amount,
      second.achievements.quarter.amount,a.reserve.amount>=a.reserve.required]
  `)
  assert.deepEqual([...result],[-10,60,3,true,110,60,true])
})

test('older statements cannot manufacture cash or mood, and formation packages do not earn a thousand',()=>{
  const flags=model(`
    Object.keys(startingIndustries).map(id=>{
      let s=startShift(undefined,+id)
      delete s.foundingWealth
      s.month=3
      s.time=s.month*MONTH
      s.history=[2,1,0].map(month=>({month,profit:1000}))
      s=deserialize(serialize(s))
      updateWealthGoals(s)
      if(s.achievements?.capital||operatingQuarter(s)!=null||tradingWindow(s,3,'satisfaction')!=null) return false
      s.money+=1000-earnedWealth(s)
      updateWealthGoals(s)
      return s.achievements.capital.amount===1000
    })
  `)
  assert.ok(flags.every(Boolean))
})

test('only the first manual restock for a real shortfall in each job counts, on receipt and across reloads',()=>{
  const result=model(`
    let s=startShift()
    s.money=1000
    s.autoBuy=false
    s.autoOrder=false
    const receive=()=>{
      for(let i=0;i<60*25&&supplierPurchases(s).length;i++) tick(s)
      if(supplierPurchases(s).length) throw Error('Expected goods at gate')
      return s.purchasesLearned||0
    }
    const first=receive()
    s.stock[0]=s.job.qty
    orderMaterials(s,12)
    const surplus=receive()
    s.stock[0]=0
    orderMaterials(s,12,0,true)
    const auto=receive()
    const counts=[]
    for(let i=0;i<3;i++) {
      s.job.since=s.time
      orderMaterials(s,12)
      counts.push(s.purchasesLearned||0)
      if(i===0) s=deserialize(serialize(s))
      counts.push(receive())
      orderMaterials(s,12)
      counts.push(receive())
    }
    const offer=routineSuggested(s,'buying')
    const s2=deserialize(serialize(s))
    ;[first,surplus,auto,...counts,offer,s2.achievements.buying.qty,routineSuggested(s2,'buying')]
  `)
  assert.deepEqual([...result],[0,0,0,0,1,1,1,2,2,2,3,3,true,3,true])
})

test('18 sheets committed to the last 18 boxes leave no stock for a confirmed or automatic next run',()=>{
  const results=model(`
    ['none','auto','queued','saved'].map(mode=>{
      let s=startShift(undefined,1)
      s.money=500
      s.autoBuy=false
      s.autoOrder=mode==='auto'
      s.purchase=null
      s.stock[1]=18
      s.feeder.qty=18
      for(const p of activeStations(s)) p.made=s.job.qty-18
      if(mode==='queued') s.orderQueue.push(signedOrder(s,marketLot(s,1)))
      if(mode==='saved') rememberOffer(s,1)
      if(!orderMaterials(s,12)) throw Error('Order missing')
      s=deserialize(serialize(s))
      if(s.purchasesLearned) throw Error('Counted before receipt')
      s.job=null
      for(let i=0;i<60*25&&s.purchase;i++) tick(s)
      return s.purchasesLearned||0
    })
  `)
  assert.deepEqual([...results],[0,1,1,1])
})

test('a third line requires earned receipts and demand without manufacturing a problem first',()=>{
  const proof=model(`
    const s=startShift()
    s.lines=[{id:2,done:1,product:9}]
    s.mainMargins=[50,40]
    s.month=6
    s.history=[5,4,3,2,1,0].map(month=>({month,profit:1,operating:5}))
    const pending=expansionProof(s,true)
    paidSideLot(s,2,-5)
    const loss=expansionProof(s,true)
    paidSideLot(s,2,30)
    const unrelated=expansionProof(s,true)
    const main={name:'A',product:s.product,qty:12,amount:20,mainMargin:11}
    const side={name:'B',line:2,product:9,qty:12,amount:40,lineMargin:30}
    linkLots(s,ensureLot(s,main),ensureLot(s,side))
    settleCustomer(s,main)
    settleCustomer(s,side)
    const idle=expansionProof(s,false)

    // Solving an incidental problem does not decide the owner’s next investment.
    s.firstRetrofit={month:1}
    const improve=expansionProof(s,true)
    s.achievements={duo:{},relief:{}}
    const ready=expansionProof(s,true)
    s.history[4].profit=-6
    const weak=expansionProof(s,true)
    s.history[0].operating=-10
    ;[pending,loss,unrelated,idle,improve,ready,weak,expansionProof(s,true)]
  `)
  assert.deepEqual([...proof],['pair','pair','pair','demand',undefined,undefined,'stable','quarter'])
})

test('a late shipment resets the chain, a repeat customer is counted separately',()=>{
  const result=model(`
    const s=startShift()
    const order=s.job
    for(let i=0;i<4;i++) customerResult(s,order,false)
    customerResult(s,order,true)
    const reset=s.onTime
    for(let i=0;i<5;i++) customerResult(s,order,false)
    ;[s.achievements.loyal.qty,reset,s.achievements.punctual.qty]
  `)
  assert.deepEqual([...result],[3,0,5])
})
