const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Keep production, lead time and quantities fixed so only the monthly market can turn the bid.
const winter=`
  let s=automatedShift()
  s.job=s.purchase=null
  s.deliveries=2
  s.rates={0:[16]}
  s.vendor=1
  s.wage=128
  s.money=900
  function openMarket(m) {
    s.month=m
    s.time=m*MONTH
    refreshMarket(s)
    Object.assign(s.contracts[0],{qty:48,due:m+6})
    recordOfferMargins(s)
  }
  openMarket(49)
  openMarket(50)
`

test('the first loss after Christmas is explained once, survives reload and retires on recovery',()=>{
  const result=model(winter+`
    const calls=()=>businessAdvice(s).filter(c=>c.change)
    const [item]=calls()
    const figures=[s.sales[1].margins[0],s.sales[0].margins[0],item.change.price,item.change.material,item.change.season]
    s.guidance=newGuidance()
    const note=chooseCall(s,calls(),0)
    finishCall(s,'read')
    s=deserialize(serialize(s))
    const once=!chooseCall(s,calls(),0)
    s.rates={0:[40]}
    ;[...figures,note.key,once,calls().length]
  `,['business-advice'])
  assert.deepEqual([...result],[28.86,-3.14,-20,-5,true,'order.market.50',true,0])
})

test('signed prices stay fixed, gaps do not invent changes, legacy history uses spot prices',()=>{
  const result=model(winter+`
    const price=s.contracts[0].price
    selectOrder(s,s.contracts[0])
    const accepted=!!marketTurn(s)
    delete s.sales[1].bids
    const legacy=marketChanges(s,0)
    s.sales[1].month--
    const gap=marketChanges(s,0)
    openMarket(51)
    ;[price,s.job.price,accepted,legacy.bids,legacy.price,!!gap,!!marketTurn(s)]
  `,['business-advice'])
  assert.deepEqual([...result],[3,3,false,false,-20,false,false])
})

test('January public designs are opportunities until equipment is in place',()=>{
  const result=model(`
    const s=startShift()
    s.month=49
    s.time=50*MONTH
    monthEnd(s)
    ;[s.skills.includes(9),s.skills.includes(10),finishBudget(s,0),finishBudget(s,9),finishBudget(s,10),
      Object.hasOwn(s.sales[0].margins,9),Object.hasOwn(s.sales[0].margins,10)]
  `)
  assert.deepEqual([...result],[true,true,0,130,85,false,false])
})
