'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Freeze the original workshop as a control. The full-size registered layouts have their own browser run.
test('a second passage and staggered breaks keep their real trade-offs at Christmas',()=>{
  const results=model(`
    const rows=[]
    for(const action of ['wait','door','stagger']) {
      const s=startShift()
      legacyPickup(s)
      for(let i=0;i<121*60;i++) {
        if(i===22*60) {
          if(action==='door') buildDoor(s,6)
          if(action==='stagger') sharedBreaks(s,false)
        }
        tick(s,step/secondsPerDay)
      }
      const {product,pallet,relief,premium,missed}=s.achievements
      const seconds=e=>Math.round(motionSeconds(e.time)*100)/100
      rows.push([seconds(product),seconds(pallet),seconds(premium||missed),s.delivered,s.money,s.mood,
        s.network.reputation,relief?.action||null,!!(relief?.after>relief?.before),premium?.amount||0])
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(results),[
    [46.38,70.43,120.02,12,257.58,78,40,null,false,0],
    [27.32,63.1,104.7,28,336.43,78,45,'door',true,32],
    [27.32,51.77,96.57,24,361.43,74,45,'stagger',true,32],
  ])
})

test('only the matching first invoice earns a receipt when both trucks leave in the same month',()=>{
  const results=model(`
    let s=startShift({companyName:"O'Neil & Co.",directorName:'Julia'})
    const events=[]
    onAchievement=(state,e)=>events.push(e.key)
    const buyer=s.job.name
    s.delivered=24
    holidayDelivery(s)
    s.delivered=s.job.qty
    dispatch(s)
    const {amount,name,month}=s.accounts[0]
    const invoices=s.accounts.map(a=>[a.qty,a.amount])
    const duplicate={...s.accounts[0]}
    receiptForInvoice(s,{...s.accounts[0],name:'Anderer Kunde'})
    const before=[s.money,!!s.achievements.receipt]
    s=deserialize(serialize(s))
    holidayDelivery(s)
    while(s.month<month) {s.time+=MONTH;monthEnd(s)}
    s=deserialize(serialize(s))
    const {invoice,receipt}=s.achievements
    settleCustomer(s,duplicate)
    const payments=s.ledger.filter(b=>b.reason===buyer).map(b=>b.amount)
    const copy=structuredClone(s)
    copy.trial=true
    noteAchievement(copy,'door')
    JSON.stringify([events,before,name===buyer,invoice.companyName,invoice.amount,receipt.month,
      receipt.amount===amount,receipt.customer===buyer,s.network.reputation,invoices,payments,s.settlements.rows.length])
  `)
  assert.deepEqual(JSON.parse(results),[['premium','invoice','lead','profit','receipt'],[329,false],true,"O'Neil & Co.",72,1,true,true,47,
    [[24,72],[96,288]],[288,72],1])
})

test('all twelve workshops can ship 24 in December and resume while the second truck is backing in',()=>{
  const results=model(`
    const rows=[]
    for(const id of Object.keys(startingIndustries).map(Number)) for(let layout=0;layout<3;layout++) {
      let s=startShift(undefined,id,112350)
      const {qty,name,price,lotId}=s.job
      const payments=[]
      onPayment=(state,amount,reason)=>{if(reason===name&&state===s) payments.push(amount)}
      arrangeWorkshop(s,layout)
      for(let i=0;i<120*60&&!s.job.firstDrop;i++) {
        if(i===22*60) sharedBreaks(s,false)
        tick(s,step/secondsPerDay,true)
      }
      const check=(ok,what)=>{if(!ok) throw Error([id,layout,what,s.time,s.delivered].join(' · '))}
      const part=Math.round(price*24),total=Math.round(price*qty)
      check(s.month===1&&s.delivered===24&&s.totalSales===24&&s.shipment.n===24,'truck')
      const a=s.accounts[0]
      check(a.instalment&&a.amount===part&&a.month===2&&a.lotId===lotId&&!s.deliveries,'invoice')
      check(!s.settlements.rows.length&&s.ledger.every(b=>b.reason!==name),'no early income')
      const atBay=shippingPosition(s)
      s=deserialize(serialize(s))
      for(let i=0;i<60;i++) tick(s,step/secondsPerDay,true)
      check(shippingPosition(s).y>atBay.y&&truckCargo(s,shippingPosition(s).departure).n===24,'departure')
      // Measure four seconds of manoeuvring. Traffic may hold the truck at the gate.
      for(let i=0;i<600&&truckAge(s)<4;i++) tick(s,step/secondsPerDay,true)
      const incoming=shippingPosition(s)
      check(incoming.departure>=4&&incoming.departure<4.02,'manoeuvre')
      const replacement=truckCargo(s,incoming.departure)
      check(incoming.departure>2.5&&replacement.total===48&&replacement.n===0&&s.job.qty-s.delivered===qty-24,'replacement truck')
      s=deserialize(serialize(s))
      while(s.month<2) tick(s,step/secondsPerDay,true)
      check(s.accounts.length===0&&s.ledger.some(b=>b.reason===name&&b.amount===part),'January receipt')
      check(s.settlements.open[lotId]&&!s.settlements.rows.length&&s.achievements.receipt.amount===part,'open order')
      if(!layout) {
        s=deserialize(serialize(s))
        let last=s.shipment,remaining=qty-24
        while(!s.deliveries&&s.month<=8) {
          tick(s,step/secondsPerDay,true)
          if(last===s.shipment) continue
          last=s.shipment
          check(last.n===Math.min(48,remaining),'truck contents')
          remaining-=last.n
          if(remaining) check(!s.accounts.length&&s.totalSales===24,'no early balance')
        }
        check(!remaining&&s.totalSales===qty&&marketShare(s,id).main===qty,'goods')
        check(s.deliveries===1&&s.accounts.length===1&&s.accounts[0].amount===total-part,'balance')
        s=deserialize(serialize(s))
        while(s.accounts.length&&s.month<=10) tick(s,step/secondsPerDay,true)
        const [row]=s.settlements.rows
        check(payments.length===2&&payments[0]===part&&payments[1]===total-part,'two payments')
        check(row.qty===qty&&row.proceeds===100*total&&row.margin===row.proceeds-row.cost,'lot margin')
        check(s.settlements.rows.length===1&&!personalPayments(s).length&&s.network.clients[name].orders===1,'one order')
      }
      rows.push([id,layout,part])
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(results),[[0,72],[1,103],[9,108],[16,120]].flatMap(([id,part])=>[0,1,2].map(n=>[id,n,part])))
})

test('the first release keeps its legacy order and can send its own Christmas truck after loading',()=>{
  const results=model(`
    const old=deserialize(${JSON.stringify(JSON.stringify(require('./fixtures/factory-1.json')))})
    for(let i=0;i<60*120&&old.network.holiday==='offen';i++) tick(old,step/secondsPerDay,true)
    const s=deserialize(serialize(old))
    ;[s.job.source,s.network.holiday,s.job.firstDrop?.amount,s.accounts[0]?.month,s.shipment?.n]
  `)
  assert.deepEqual([...results],['legacy','geliefert',72,2,24])
})

test('an oversized pallet waits for the replacement truck, even across a reload',()=>{
  const result=model(`
    let s=startShift()
    legacyPickup(s)
    for(let i=0;i<120*60&&!s.job.firstDrop;i++) {
      if(i===22*60) buildDoor(s,6)
      tick(s,step/secondsPerDay,true)
    }
    const before=[s.delivered,s.lift.load,s.shipment.n]
    s=deserialize(serialize(s))
    for(let i=0;i<60*4;i++) tick(s,step/secondsPerDay,true)
    const wait=[s.delivered,s.lift.load]
    for(let i=0;i<60*2;i++) tick(s,step/secondsPerDay,true)
    ;[...before,...wait,s.delivered,s.lift.load,truckCargo(s,shippingPosition(s).departure).n]
  `)
  assert.deepEqual([...result],[24,4,24,24,4,28,0,4])
})

test('a late final truck and an extension can change only the unpaid units, even during a slump',()=>{
  const result=model(`
    let s=startShift()
    s.crisis=2
    s.delivered=24
    holidayDelivery(s)
    const bill=s.accounts[0]
    const late=settlement(s,s.job,9*MONTH)
    extendContract(s)
    const extended=settlement(s,s.job,2*MONTH)
    s=deserialize(serialize(s))
    s.time=MONTH
    monthEnd(s)
    const outstanding=s.accounts.length
    s.time=2*MONTH
    monthEnd(s)
    ;[bill.amount,bill.month,late.gross,late.income,late.payable,late.penalty,extended.income,
      extended.payable,outstanding,s.accounts.length,s.achievements.receipt.amount,s.settlements.rows.length]
  `)
  assert.deepEqual([...result],[72,2,360,302,230,58,337,265,1,0,72,0])
})

// Real save from e9d47e3 on the frame that awarded the old bonus without issuing a bill.
test('an earned version six bonus never triggers a second truck, fee or retroactive invoice',()=>{
  const results=model(`
    let s=deserialize(${JSON.stringify(JSON.stringify(require('./fixtures/factory-6-christmas.json')))})
    const before=[s.money,s.delivered,s.accounts.length,s.job.qty,truckCargo(s,5).total]
    while(s.month<2) tick(s,step/secondsPerDay,true)
    s=deserialize(serialize(s))
    const interim=s.accounts.length
    const trips=[]
    while(!s.deliveries&&s.month<=8) {
      const truck=s.shipment
      tick(s,step/secondsPerDay,true)
      if(s.shipment!==truck) trips.push(s.shipment.n)
    }
    const bill=s.accounts[0]
    while(s.accounts.length&&s.month<=10) tick(s,step/secondsPerDay,true)
    ;[...before,interim,bill.amount,trips.join('/'),s.totalSales,s.settlements.rows.length,
      s.ledger.filter(b=>b.amount===32).length,s.ledger.filter(b=>b.reason===bill.name).length]
  `)
  assert.deepEqual([...results],[310.67,24,0,120,48,0,360,'48/48/24',120,1,1,1])
})

test('a missing, duplicate or altered Christmas receivable cannot be loaded',()=>{
  for(const edit of ['s.accounts=[]','s.accounts.push({...s.accounts[0]})','s.accounts[0].amount++',
    's.accounts[0].lotId++','s.job.firstDrop.qty++','s.job.firstDrop.month++','delete s.job.firstDrop']) {
    assert.throws(()=>model(`
      const s=startShift()
      s.delivered=24
      holidayDelivery(s)
      ${edit}
      deserialize(serialize(s))
    `),/Dateiformat/,edit)
  }
})
