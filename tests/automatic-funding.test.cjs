'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

// Idle East Gate workshop in month 52. The buyer has been invoiced but has not paid yet.
const workshop=`
function eastGate(money,month=53) {
  const s=automatedShift(null,1,15731)
  arrangeWorkshop(s,1)
  Object.assign(s,{job:null,purchase:null,time:1585,month:52,money,rates:{1:[36]}})
  s.accounts.push({month,amount:195,name:'Kunde'})
  refreshMarket(s)
  s.materials[1]=1.28
  Object.assign(s.contracts[1],{qty:84,due:60,price:5})
  return s
}
function quote(s) {
  const order=s.contracts[1]
  return checkAutomaticSale(s,order,orderCost(s,order),true)
}
`

test('idle main line cannot spend a receivable on an immediate material order',()=>{
  const results=model(workshop+`
    const s=eastGate(22.55)
    ;[s,deserialize(serialize(s))].map(t=>{
      const before=serialize(t)
      const {estimate,issue,cashGap,shortfall}=quote(t)
      const {plan}=estimate
      return [estimate.net>0,plan.payment,openingInputs(t,1,plan),issue,cashGap,shortfall,serialize(t)===before]
    })
  `)
  for(const row of results) assert.deepEqual([...row],[true,56,141.60,'Vorfinanzierung fehlt',126.08,126.08,true])
})

test('the first collection covers payroll on its due date but not a month earlier',()=>{
  const rows=model(workshop+`
    // 108 M sheets, 33.60 M parts, 3 M freight, 4.03 M wear. Each earlier month adds 25 M.
    const rows=[]
    for(const [month,need] of [[53,148.63],[54,173.63]]) {
      const s=eastGate(need,month)
      for(const t of [s,deserialize(serialize(s))]) {
        t.money=bankAmount(need-.01)
        const gap=quote(t).cashGap
        t.money=need
        const {issue}=quote(t)
        handleMarket(t)
        rows.push([gap,issue,t.job?.qty,t.purchase?.cost,t.purchase?.qty,t.money===bankAmount(need-108)])
      }
    }
    rows
  `)
  for(const row of rows) assert.deepEqual([...row],[.01,'',84,108,84,true])
})

test('paid stock and prepaid deliveries lower the gap once while an earlier loan payment increases it',()=>{
  const results=model(workshop+`
    const s=eastGate(300,54)
    s.stock[1]=12
    orderMaterials(s,24,1,true)
    borrow(s,60,true,12)
    s.money=100
    ;[s,deserialize(serialize(s))].map(t=>{
      const before=serialize(t)
      const {estimate,cashGap}=quote(t)
      const {incoming,buy}=estimate.plan
      return [incoming,buy,blankCost(t,1,buy),bankBill(t).total,cashGap,serialize(t)===before]
    })
  `)

  // 48 blanks, all components, freight and wear, plus one month of bills before collection.
  for(const row of results) assert.deepEqual([...row],[24,48,62,5.15,32.78,true])
})

test('the idle workshop rechecks the new quote after a due or overdue invoice is actually paid',()=>{
  const rows=model(workshop+`
    ;[51,52,53].map(month=>{
      const s=eastGate(109.63,month)
      s.time=53*MONTH-.001
      const t=deserialize(serialize(s))
      const before=quote(t)
      tick(t,step/secondsPerDay,true)
      return [before.issue,t.accounts.length,t.ledger.filter(b=>b.reason==='Kunde').length,
        t.job?.source,t.job?.price===t.contracts[1].price,t.job?.qty,t.purchase?.qty,t.purchase?.cost,t.money]
    })
  `)

  // One receipt of 195 M, 25 M overhead and 144 M for 84 sheets plus three for prefabrication.
  for(const row of rows) assert.deepEqual([...row],['Vorfinanzierung fehlt',0,1,'hilde',true,84,87,144,135.63])
})

test('a protected operating reserve still allows a partial first load if the purchase can start',()=>{
  const results=model(`
    const s=automatedShift(null,0,15731)
    arrangeWorkshop(s,1)
    Object.assign(s,{job:null,purchase:null,time:48*MONTH+25,month:48,deliveries:2})
    refreshMarket(s)
    s.accounts.push({month:49,amount:233,name:'Kunde'})
    s.contracts[0].declined=true
    ;[34.99,35,41].map(money=>{
      const t=deserialize(serialize(s))
      t.money=money
      const spot=marketLot(t,0)
      const next=checkAutomaticSale(t,spot,orderCost(t,spot),true)
      handleMarket(t)
      return [next.issue,next.cashGap,next.shortfall,t.job?.qty||0,t.purchase?.qty||0,t.money]
    })
  `)

  // Operating reserve 33 M. One sheet costs 2 M and six sheets cost 8 M.
  assert.deepEqual(Array.from(results,r=>[...r]),[
    ['Vorfinanzierung fehlt',.01,.01,0,0,34.99],['',0,0,24,1,33],['',0,0,24,6,33]
  ])
})

test('a later truck leaves room for an immediate purchase, while sold-out stock can use the next receipt',()=>{
  const rows=model(workshop+`
    const rows=[]
    for(const month of [53,54]) for(const day of [1580,1581,1585,null]) {
      const s=eastGate(100,month)
      s.liabilities=7
      if(day===null) s.available[1]=0
      else {
        s.time=day
        orderMaterials(s,24,1,true)
      }
      const t=deserialize(serialize(s))
      const before=serialize(t)
      const {issue,cashGap,shortfall}=quote(t)
      rows.push([t.purchase?.arrives||0,issue,cashGap,shortfall,serialize(t)===before])
    }
    rows
  `)

  // Month 53 starts at day 1590. The order needs 148.63 M in total, plus 25 M and a 7 M bill at settlement.
  assert.deepEqual(Array.from(rows,r=>[...r]),[
    ...[1589,1590,1594].map(day=>[day,'Vorfinanzierung fehlt',48.63,48.63,true]),[0,'',0,0,true],
    ...[1589,1590,1594,0].map(day=>[day,'Vorfinanzierung fehlt',80.63,80.63,true])
  ])
})

test('a sold-out supplier delivers after the receipt and Hilde’s signed lot reaches payment at 1×',()=>{
  const results=model(workshop+`
    const s=eastGate(100)
    delete s.rates
    s.accounts[0].amount=395
    s.contracts[1].due=65
    s.liabilities=7
    s.available[1]=0
    handleMarket(s)
    const lot=s.job.lotId
    const signed=[s.job.source,s.job.price,!s.purchase,s.money]

    // Keep only this lot and observe the actual purchase and final payment after reload.
    const t=deserialize(serialize(s))
    t.autoOrder=false
    while(!t.purchase&&t.month<54&&!t.lost) tick(t,step/secondsPerDay,true)
    const order=t.ledger[0],receipt=t.ledger.find(b=>b.reason==='Kunde')
    const bought=[t.purchase.qty,t.purchase.cost,receipt.amount,receipt.time<=order.time,order.balance]
    while(!t.lost&&t.month<66&&!t.settlements.rows.some(r=>r.lotId===lot)) tick(t,step/secondsPerDay,true)
    const bill=t.settlements.rows.find(r=>r.lotId===lot)
    ;[...signed,...bought,bill.qty,bill.proceeds,bill.margin>0]
  `)
  assert.deepEqual([...results],['hilde',5,true,100,87,144,395,true,319,84,42000,true])
})
