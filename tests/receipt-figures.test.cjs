'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['career-ui'])

test('a signed quote stays an estimate after a price cut, then the invoice replaces it down to the cent',()=>{
  const result=run(`
    let s=startShift(undefined,1,112350)
    cancelLot(s,s.job)
    s.job=s.purchase=null
    selectOrder(s,{name:'Teileversand',product:1,qty:12,price:8.25,due:3})
    const signed=receiptFigures(s.job)
    extendContract(s)
    s=deserialize(serialize(s))
    const after=receiptFigures(s.job)
    recordLotCost(s.job,'materials',40.25)
    recordLotCost(s.job,'water',.009)
    dispatch(s)
    const invoice=receiptFigures(s.accounts[0])
    s=deserialize(serialize(s))
    const paid=receiptFigures(settleCustomer(s,s.accounts[0]))
    ;[signed.estimated,signed.cost+signed.margin,JSON.stringify(signed)===JSON.stringify(after),
      invoice.qty,invoice.cost,invoice.margin,invoice.estimated,paid.qty,paid.cost,paid.margin,paid.proceeds]
  `)
  assert.deepEqual([...result],[true,9900,true,12,4326,4774,undefined,12,4326,4774,9100])
})

test('the certificate preserves quantities, costs and signed margins after a late side shipment and a reload',()=>{
  const result=run(`
    let s=startShift()
    for(const qty of [12,36]) {
      const account={name:'Z',product:0,qty,amount:2*qty,mainMargin:qty-.01,month:0}
      ensureLot(s,account,'manual')
      settleCustomer(s,account)
    }
    const lot={line:1,product:9,qty:24,price:2.5,due:-1,customer:'Holz'}
    ensureLot(s,lot,'manual')
    recordLotCost(lot,'materials',45.01)
    invoiceCustomer(s,lot,sideGate)
    const invoice=receiptFigures(s.accounts[0])
    s=deserialize(serialize(s))
    const paid=settleCustomer(s,s.accounts[0])
    for(let i=0;i<30;i++) {
      const a={name:'Automatik',amount:3,month:0,product:0,qty:1}
      ensureLot(s,a,'hilde')
      settleCustomer(s,a)
    }
    s=deserialize(serialize(s))
    const items=s.achievements.paidStreak.payments.map(receiptFigures)
    ;[invoice.qty,invoice.cost,invoice.margin,paid.penalty,...items.flatMap(p=>[p.qty,p.cost,p.margin])]
  `)
  assert.deepEqual([...result],[24,4801,-1,1200,24,4801,-1,36,3601,3599,12,1201,1199])
})

test('an old receipt missing amounts remains unknown instead of adopting another order’s price',()=>{
  const result=run(`
    const pending=receiptFigures({qty:24,amount:90})
    const signed=receiptFigures({qty:36,price:4})
    const old=receiptFigures({margin:100})
    ;[pending.qty,pending.cost,pending.margin,signed.qty,signed.cost,signed.margin,old.qty,old.cost,old.margin]
  `)
  assert.deepEqual([...result],[24,undefined,undefined,36,undefined,undefined,undefined,undefined,100])
})
