const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const run=code=>model(code,['business-advice'])

test('each real founding has a prepaid load and one customer, with the premium still in reach',()=>{
  const results=run(`
    const rows=[]
    for(const id of Object.keys(startingIndustries).map(Number)) for(let layout=0;layout<3;layout++) {
      const s=startShift(null,id)
      arrangeWorkshop(s,layout)
      const before=serialize(s)
      const [first]=businessAdvice(s)
      if(first.topic!=='first'||first.job!==s.job||s.purchase.product!==id||s.money!==foundingCash) throw Error(id)
      if(serialize(s)!==before) throw Error('A preview changed the save')
      s.time=11
      handleMarket(s)
      const call=businessAdvice(s).find(t=>t.topic==='premium')
      if(!call||call.left!==49||businessAdvice(s).some(t=>t.topic==='supply')) throw Error('Shipment '+id)
      s.delivered=24
      holidayDelivery(s)
      rows.push(!businessAdvice(s).some(t=>t.topic==='premium'))
    }
    rows
  `)
  assert.equal(results.length,12)
  assert.ok(results.every(Boolean))
})

test('an accepted order and an inbound load consume their opportunities exactly once',()=>{
  const result=run(`
    const s=startShift()
    s.autoBuy=false
    s.purchase=null
    const pick=topic=>businessAdvice(s).find(t=>t.topic===topic)
    const supply=pick('supply')
    const before=s.money
    if(!orderMaterials(s,supply.qty,supply.id)) throw Error('Missing quote')
    const duplicate=pick('supply')?.qty
    const paid=before-s.money
    s.time=s.purchase.arrives
    handleMarket(s)
    s.autoOrder=false
    s.autoBuy=true
    s.job=null
    s.money=1000
    const offer=pick('order')
    selectOrder(s,offer.order)
    ;[paid===supply.cost,!duplicate,offer.estimate.net>0,s.job.qty===offer.order.qty,!pick('order')]
  `)
  assert.deepEqual([...result],[true,true,true,true,true])
})

test('only the matched payment triggers Hilde, including instant spot receipts',()=>{
  const result=run(`
    const s=startShift()
    const active=()=>businessAdvice(s).filter(c=>['invoice','payment'].includes(c.topic)).map(c=>c.topic).join()
    dispatch(s)
    const charge=active()
    receiptForInvoice(s,{...s.accounts[0],name:'Another buyer'})
    const wrong=active()
    monthEnd(s)
    const paid=active()
    const other=startShift()
    other.job=marketLot(other,0)
    dispatch(other)
    ;[charge,wrong,paid,businessAdvice(other).some(t=>t.topic==='payment')]
  `)
  assert.deepEqual([...result],['invoice','invoice','payment',true])
})

test('only an actual debt call creates a bank callback, with board danger taking precedence',()=>{
  const result=run(`
    const s=startShift()
    book(s,-220,'Löhne','payroll')
    const first=businessAdvice(s)[0]
    const before=!!s.hilde.call
    recordBusinessCall(s,first)
    const copy=deserialize(serialize(s))
    book(copy,100,'Kunde','sale')
    const recovery=businessAdvice(copy).find(t=>t.topic==='recovery')
    tradeEquity(copy,51)
    copy.listing.trust=30
    ;[first.risk,first.rank>=90,before,!!recovery,businessAdvice(copy)[0].topic]
  `)
  assert.deepEqual([...result],['arrears',true,false,true,'board'])
})
