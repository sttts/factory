'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('all founding plans include one signed order and prepaid load, with each routine left to the owner',()=>{
  const rows=model(`
    Object.keys(startingIndustries).flatMap(id=>foundingLayouts.map((_,layout)=>{
      const s=startShift(null,+id,112350)
      arrangeWorkshop(s,layout)
      const modes=s=>[s.autoOrder,s.autoBuy,...s.presses.map(p=>p.auto)]
      const before=modes(s)
      const prepaid=s.job.source==='opening'&&s.job.product===+id&&s.purchase.product===+id&&
        s.purchase.qty===s.job.qty+({0:0,1:1,9:4,16:4})[id]&&!s.orderQueue.length&&!s.ledger.length
      s.autoBuy=s.presses[1].auto=true
      const copy=deserialize(serialize(s))
      copy.autoOrder=true
      const loaded=deserialize(serialize(copy))
      return {before,prepaid,after:modes(loaded),sameOrder:loaded.job.lotId===s.job.lotId&&loaded.purchase.qty===s.purchase.qty}
    }))
  `)
  assert.equal(rows.length,12)
  for(const row of rows) {
    assert.deepEqual([...row.before],[false,false,false,false])
    assert.ok(row.prepaid&&row.sameOrder)
    assert.deepEqual([...row.after],[true,true,false,true])
  }
})

test('only new firms get the higher opening balance and no fictional receipt',()=>{
  const rows=model(`
    Object.keys(startingIndustries).map(id=>{
      const s=deserialize(serialize(startShift(null,+id)))
      const data=JSON.parse(serialize(s))
      data.state.money=137.61
      delete data.state.startingCash
      const old=deserialize(JSON.stringify(data))
      return [s.startingCash,s.money,s.ledger.length,old.startingCash,old.money,old.ledger.length]
    })
  `)
  for(const row of rows) assert.deepEqual([...row],[300,300,0,undefined,137.61,0])
})

test('the first-year minimum price applies to the founding product only and never rewrites a signed price',()=>{
  const rows=model(`
    const s=startShift(null,1)
    const legacy=deserialize(serialize(s))
    delete legacy.startingCash
    for(const shop of [s,legacy]) {
      shop.time=5*MONTH
      shop.month=5
      shop.crisis=1
      shop.deliveries=1
      refreshMarket(shop)
    }
    const a=s.contracts[1],b=legacy.contracts[1]
    const same=a.name===b.name&&a.due===b.due&&a.qty===b.qty&&s.contracts[0].price===legacy.contracts[0].price
    selectOrder(s,a)
    const signed=s.orderQueue[0]
    s.deliveries=2
    refreshMarket(s)
    const expired=s.contracts[1].price===b.price
    s.deliveries=1
    s.month=12
    ;[a.price,b.price<a.price,same,signed.price,expired,openingPrice(s,1),
      marketLot(s,1).price===marketLot(legacy,1).price,openingPrice(legacy,1),openingPrice(legacy,0)]
  `)
  assert.deepEqual([...rows],[4.3,true,true,4.3,true,0,true,0,0])
})

test('an otherwise profitable order waits for financing while an explicit manual order can override it',()=>{
  const result=model(`
    const s=automatedShift()
    s.job=s.purchase=null
    s.money=25
    s.deliveries=2
    const o=s.contracts[0]
    Object.assign(o,{qty:48,price:8,due:10})
    handleMarket(s)
    const call=businessAdvice(s).find(i=>i.shortfall)
    const rows=[!s.job,call.estimate.net>0,call.shortfall>0,officeSubject(s,call)]
    const copy=deserialize(serialize(s))
    selectOrder(s,o)
    rows.push(s.job.qty===48)
    book(copy,call.shortfall,'Zahlung','sale')
    handleMarket(copy)
    rows.push(copy.job.qty===48,!businessAdvice(copy).some(c=>c.hold))
    rows
  `,['business-advice'])
  assert.deepEqual([...result],[true,true,true,'fundingGap',true,true,true])
})

test('a cash injection and taxable sales cover the same gap before and after the January assessment',()=>{
  const results=model(`
    [[0,0],[2,0],[0,40]].flatMap(([month,shares])=>{
      const s=automatedShift()
      if(shares) tradeEquity(s,shares)
      s.job=s.purchase=null
      s.money=25
      s.deliveries=2
      s.month=month
      s.time=month*MONTH
      Object.assign(s.contracts[0],{qty:48,price:8,due:10})
      const before=serialize(s)
      const {cashGap,shortfall}=businessAdvice(s).find(i=>i.shortfall)
      if(before!==serialize(s)) throw Error('A quote changed the books')
      function missing(amount,kind) {
        const copy=deserialize(before)
        book(copy,amount,'Zahlung',kind)
        return automaticFollowUp(copy).cashGap
      }
      return [cashGap,shortfall,missing(cashGap,'capital'),missing(cashGap,'sale'),
        missing(shortfall,'sale'),missing(shortfall-.01,'sale')]
    })
  `,['business-advice'])
  assert.deepEqual([...results],[103.3,121.3,0,15,0,.01,103.3,103.3,0,0,0,.01,103.3,147.37,0,27.26,0,.01])
})

test('every unpaid shipment protects the next payroll, energy and a repair without blocking a manual purchase',()=>{
  const result=model(`
    const s=automatedShift()
    s.purchase=null
    const overhead=payroll(s)+costOfEnergy(s)
    const rows=[]
    for(let i=0;i<2;i++) {
      s.job={...s.contracts[0],qty:48}
      s.delivered=48
      s.crisis=2
      dispatch(s)
      const floor=2*overhead+SERVICE_COST
      s.money=floor+blankCost(s,0,6)
      replenish(s,0,48)
      rows.push(buyingReserve(s)===floor,s.purchase?.qty===6,s.money===floor)
      s.purchase=null
      replenish(s,0,48)
      rows.push(!s.purchase)
      s.time=(s.month+1)*MONTH
      monthEnd(s)
      rows.push(buyingReserve(s)===overhead+SERVICE_COST,orderMaterials(s,1))
      s.purchase=null
      s.time=(s.month+1)*MONTH
      monthEnd(s)
      replenish(s,0,48)
      rows.push(!buyingReserve(s),s.purchase?.qty===48)
      s.purchase=null
    }
    rows
  `)
  assert.deepEqual([...result],Array(16).fill(true))
})

test('Hilde declines losing and late work, then rechecks live terms and honours signed work first',()=>{
  const rows=model(`
    const s=automatedShift()
    s.deliveries=2
    s.time=12
    s.job=s.purchase=null
    s.lastShipment=6
    const quote=s.contracts[0]
    Object.assign(quote,{price:.1,due:10,qty:36})
    const hold=()=>businessAdvice(s).find(i=>i.hold)
    const before=serialize(s)
    const first=hold()
    const rows=[officeSubject(s,first),first.estimate.net<0,serialize(s)===before]
    handleMarket(s)
    rows.push(!s.job,!s.purchase)
    Object.assign(quote,{price:12,due:0})
    const late=hold()
    handleMarket(s)
    rows.push(officeSubject(s,late),first.key===late.key,!s.job)
    quote.due=10
    s.autoOrder=false
    handleMarket(s)
    rows.push(!s.job)
    s.autoOrder=true
    const next=automaticFollowUp(s)
    handleMarket(s)
    rows.push(!next.issue,s.job.name===quote.name,s.job.price===quote.price,!hold())

    // A player's deliberate choice remains binding even if it would fail the automatic check.
    const manual={...marketLot(s,0),price:.1}
    selectOrder(s,manual)
    rows.push(!automaticFollowUp(s),s.orderQueue.length===1)
    s.job=null
    handleMarket(s)
    rows.push(s.job.spot,s.job.price===manual.price,!s.orderQueue.length)
    rows
  `,['business-advice'])
  assert.deepEqual([...rows],['unprofitable',true,true,true,true,'deliveryRisk',...Array(12).fill(true)])
})

// June 1954. The presses have used 64 of 72 sheets, but only 36 tins have left the building.
const june=`
  const s=automatedShift(undefined,0,112350)
  arrangeWorkshop(s,0)
  Object.assign(s,{money:257.26,month:43,time:43*MONTH+7,vendor:0,purchase:null,lastReceipt:42*MONTH,delivered:36,packed:7})
  s.job.qty=72
  s.job.due=47
  s.stock[0]=s.feeder.qty=8
  s.available[0]=120
  for(const p of s.presses){p.made=64;p.buffer=6}
  Object.assign(s.contracts[0],{qty:60,price:5,due:50})
`

test('a late-stage repeat reserves one lot, funds only its deficit and survives reload before dispatch',()=>{
  const results=model(`
    ${june}
    const running=s.job.lotId
    s.stock[0]+=4
    const before=s.money
    handleMarket(s)
    const next=s.orderQueue[0]
    const loaded=deserialize(serialize(s))
    loaded.contracts[0].price=.1
    handleMarket(loaded)
    observeFactoryLog(loaded)
    const log=factoryReport(loaded)
    const rows=[log.includes('Folgeauftrag · 60 × Blechdosen · Hilde'),log.includes('automatisch · Meyer'),s.job.lotId===running,s.delivered,next.source,loaded.orderQueue.length,loaded.purchase.qty,
      loaded.purchase.automatic,loaded.money===before-blankCost(s,0,56),loaded.orderQueue[0].price===5]
    loaded.delivered=72
    dispatch(loaded)
    loaded.time+=5.1
    handleMarket(loaded)
    ;[...rows,loaded.job.lotId===next.lotId,loaded.job.price,loaded.orderQueue.length]
  `,['diagnostic-log'])
  assert.deepEqual([...results],[true,true,true,36,'hilde',1,56,true,true,true,true,5,0])
})

test('the buyer orders only the deficit behind a partially covered manual lorry',()=>{
  const results=model(`
    ${june}
    orderMaterials(s,36)
    const paid=s.money
    handleMarket(s)
    const after=s.money
    const loaded=deserialize(serialize(s))
    handleMarket(loaded)
    const {missing}=purchaseWindow(loaded,stockForecast(loaded,0))
    ;[loaded.orderQueue.length,loaded.purchase.qty,logDelivery(loaded).includes('manuell'),
      paid-after===blankCost(s,0,24),loaded.money===after,supplierQuantity(loaded,0),missing]
  `,['diagnostic-log'])
  assert.deepEqual([...results],[1,36,true,true,true,60,0])
})

test('the booking window includes supplier lead, storage and a buffer and respects price and payroll',()=>{
  const results=model(`
    ${june}
    for(const p of s.presses) p.made=54
    s.stock[0]=18
    chooseVendor(s,2)
    handleMarket(s)
    const checks=[!s.orderQueue.length&&!s.purchase]
    chooseVendor(s,0)
    checks.push(followUpDue(s))
    const o=s.contracts[0]
    for(const [price,due,cash] of [[.1,50,500],[6,43,500],[6,50,65]]) {
      Object.assign(o,{price,due})
      s.money=cash
      const next=automaticFollowUp(s)
      handleMarket(s)
      checks.push(next.issue,!s.orderQueue.length&&!s.purchase&&s.money===cash)
    }
    s.money=500
    handleMarket(s)
    ;[...checks,s.orderQueue.length,s.purchase?.qty]
  `)
  assert.deepEqual([...results],[true,true,'Voraussichtlich unrentabel',true,'Liefertermin gefährdet',true,
    'Vorfinanzierung fehlt',true,1,60])
})

test('manual reservations win, and each switch authorizes only its own job',()=>{
  const results=model(`
    ${june}
    const sales=structuredClone(s)
    sales.autoBuy=false
    handleMarket(sales)
    const checks=[!sales.purchase&&sales.money===s.money]
    sales.stock[0]=68
    handleMarket(sales)
    checks.push(sales.orderQueue.length===1&&!sales.purchase)
    s.autoOrder=false
    handleMarket(s)
    checks.push(!s.purchase&&!s.orderQueue.length,purchaseSummary(s).covered)
    selectOrder(s,{...marketLot(s,0),qty:12})
    s.autoOrder=true
    handleMarket(s)
    checks.push(s.orderQueue.length,s.orderQueue[0].source,s.purchase?.qty)
    checks
  `)
  assert.deepEqual([...results],[true,true,true,true,1,'manual',12])
})

test('Hilde keeps a manually ordered delivery attached to the saved quote she signs',()=>{
  model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    buildDoor(s,6)
    Object.assign(s,{autoOrder:true,autoBuy:false,purchase:null,money:1000})
    s.stock[0]=s.feeder.qty=22
    s.job.qty=24
    for(const p of s.presses) p.made=21
    Object.assign(s.contracts[0],{name:'Probe',qty:24,price:8,due:6})
    rememberOffer(s,0)
    if(!orderMaterials(s,6,0)) throw Error('Manual delivery did not leave the supplier')
    const lesson=s.purchase.lesson.id
    handleMarket(s)
    const [order]=s.orderQueue
    if(order?.lessonId!==lesson||order.routeLine!==0||order.source!=='hilde') throw Error('Lost delivery lesson at booking')
    s=deserialize(serialize(s))
    for(let i=0;i<2400&&s.purchase;i++) tick(s,step/secondsPerDay,false)
    if(s.purchase||s.purchasesLearned!==1) throw Error('Manual purchase was not credited')
  `)
})

test('a real refill arrives before the current truck leaves and does not masquerade as a manual lesson',()=>{
  const results=model(`
    const s=automatedShift(undefined,0,112350)
    arrangeWorkshop(s,0)
    // The workshop can pay for two lots without drawing on the unbilled first delivery.
    s.money=450
    let bought=false,arrived=false,month=-1
    for(let i=0;i<60*900&&s.deliveries===0;i++) {
      if(month!==s.month) {
        month=s.month
        Object.assign(s.contracts[0],{price:6,due:20,qty:36})
      }
      tick(s,step/secondsPerDay)
      if(s.purchase?.automatic) bought=true
      if(bought&&!s.purchase&&s.stock[0]>=36&&!s.deliveries) arrived=true
    }

    // The previously queued order already owns six matched pairs in the machine buffers.
    ;[bought,arrived,s.deliveries,s.orderQueue.length,s.purchasesLearned||0,s.job.qty,cartStock(s),s.stock[0]]
  `)
  assert.deepEqual([...results],[true,true,1,0,0,36,6,30])
})
