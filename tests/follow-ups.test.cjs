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
        s.purchase.qty===s.job.qty&&!s.orderQueue.length&&!s.ledger.length
      s.autoBuy=s.presses[1].auto=true
      const copy=deserialize(serialize(s))
      copy.autoOrder=true
      const loaded=deserialize(serialize(copy))
      return {before,prepaid,after:modes(loaded),sameOrder:loaded.job.lotId===s.job.lotId&&loaded.purchase.qty===s.job.qty}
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
  assert.deepEqual([...rows],[4,true,true,4,true,0,true,0,0])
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
