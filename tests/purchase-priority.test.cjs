'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// A signed changeover from tins to decorated tins competes for the same warehouse and cash.
const workshop=`
  function setup(routeLine,product=2,used=120,onHand=0) {
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.money=8000
    s.skills.push(1,2)
    s.job=s.purchase=null
    s.lastReceipt=1
    s.stock[1]=used
    s.stock[0]=onHand
    s.autoOrder=s.autoBuy=s.talks=false
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,0).plan)) throw Error('commission')
    while(s.remodel&&s.time<30) tick(s,.1,false)
    s.available[0]=0
    selectOrder(s,{...marketLot(s,0),qty:24,routeLine})
    if(product!==null) selectOrder(s,{...marketLot(s,product),qty:60,routeLine})
    s.autoBuy=true
    return s
  }
`

test('after a shortage either line can buy its first 24 blanks, deliver and change products across reload',()=>{
  const results=model(workshop+`
    ;[0,1].flatMap(route=>[null,2].map(product=>{
      let s=setup(route,product)
      handleMarket(s)
      const first=s.purchase?.qty||0
      if(storage(s).free<24) throw Error('No room for the first order')
      s=deserialize(serialize(s))
      for(let i=0;i<1200;i++) tick(s,.1,false)
      const bill=s.settlements.rows[0]
      const active=route?s.lines[0].remaining&&s.lines[0]:s.job
      return [first,s.deliveries,bill.qty,bill.product,s.orderQueue.length,active?.product??null]
    }))
  `)
  assert.deepEqual(structuredClone(results),[
    [0,1,24,0,0,null],[0,1,24,0,0,2],[0,1,24,0,0,null],[36,1,24,0,0,2]
  ])
})

test('the routine and both directors protect storage and cash only against a different future material',()=>{
  const results=model(workshop+`
    ;[0,1,2].map(director=>{
      const buy=s=>{
        if(director) {
          appointExecutive(s,0,'buying',director)
          setMandate(s,0,'buying',2)
          runExecutives(s)
        } else handleMarket(s)
        return s.purchase?.qty||0
      }
      const exact=setup(1,2,156)
      const scarce=setup(1,2,132)
      scarce.money=54
      scarce.vendor=2
      const ready=setup(1,2,132,24)
      const repeat=setup(1,0,132)
      repeat.available[0]=100

      // The first 18 decorated tins run now on H. Its 12 free places can be used at once.
      const mixed=setup(1,2,168)
      selectOrder(mixed,{...marketLot(mixed,2),qty:18,routeLine:0})
      return [buy(setup(0)),buy(exact),buy(scarce),scarce.money,buy(ready),buy(repeat),buy(mixed)]
    })
  `)
  assert.deepEqual(structuredClone(results),[
    [0,0,7,36,24,48,12],[0,0,11,30,24,36,12],[0,0,11,30,18,18,12]
  ])
})

test('a later switch with an empty bin cannot consume the money for the running order at 1×',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.money=130
    s.skills.push(2)
    s.job=s.purchase=null
    s.lastReceipt=1
    s.stock[0]=24
    s.autoOrder=false
    s.autoBuy=true
    selectOrder(s,{...marketLot(s,0),qty:48,routeLine:0})
    selectOrder(s,{...marketLot(s,2),qty:60,routeLine:0})
    handleMarket(s)
    if(s.purchase||s.money!==130) throw Error('Premature changeover')
    const trucks=[]

    // The follow-up can be split across purchases. Keep the original day-120 cash check.
    for(let i=0;i<18000&&!s.lost;i++) {
      if(i===14400&&(s.money<=0||s.lastBill?.qty!==48)) throw Error('First contract not covered')
      const current=s.purchase
      tick(s,step/secondsPerDay,true)
      if(s.purchase&&current!==s.purchase) trucks.push(s.purchase)
    }
    const first=trucks[0]
    ;[first.product,first.qty,first.cost,s.lastBill?.qty,s.lost,s.money>0,
      trucks.slice(1).reduce((sum,p)=>sum+(p.product===2?p.qty:0),0)]
  `)
  assert.deepEqual([...result],[0,24,30,48,false,true,60])
})
