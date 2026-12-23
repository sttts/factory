'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const guide=code=>model('var speed=1\n'+code,['guide','opening','windows','investment-ui','commissioning'])

test('a series budget includes wages and missing stock without placing an order or switching on buying',()=>{
  const result=guide(`
    const s=startShift()
    s.skills.push(1)
    const before=serialize(s)
    const quote=openingBudget(s,1)
    ;[quote.wages>0,quote.materials>0,quote.minimum<0,!quote.issue,serialize(s)===before,
      orderPlan(s,s.contracts[1]).issue,!s.autoBuy]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,'Material fehlt',true])
})

test('a 90 M project after the first payment still needs the 95 M cell, supplies and wages before the balance clears',()=>{
  const result=guide(`
    const s=automatedShift(null,0,1)
    arrangeWorkshop(s,0)
    function advance(w,seconds) {
      for(let i=Math.round(motionSeconds(w.time)*60);i<seconds*60;i++) tick(w,step/secondsPerDay)
    }
    advance(s,22)
    buildDoor(s,6)
    advance(s,121)
    const save=serialize(s)
    const first=openingInvestment(s),q=first.budget
    const rows=[save===serialize(s),s.money,forecastCash(s).next-q.research>0,
      q.id,q.research,q.months,q.equipment,q.order.qty,q.materials>0,q.wages===payroll(s)*(q.due-s.month),
      q.minimum<0,q.affordable,first.actions[0].includes('followGoal:shipping'),
      first.actions.some(b=>b.includes('followGoal:lab')),first.details.includes('95 M')]

    // Both branches keep the same customer. Ignoring the advice still permits the experiment.
    const early=deserialize(save)
    learn(early,1)
    advance(early,405)
    advance(s,405)
    const waiting=openingInvestment(s)

    // The first blanks for the successor now add a penny to the previous month’s water bill.
    rows.push(early.money,early.skills.includes(1),!installedFinish(early,1),
      s.accounts[0].amount,waiting.actions[0].includes('panel:cash'),waiting.budget.affordable)
    advance(s,421)
    const paid=openingInvestment(s)
    rows.push(s.achievements.receipt.amount,s.settlements.rows[0].proceeds,paid.budget.affordable,paid.actions[0].includes('followGoal:lab'))
    s.money=paid.budget.required
    const funded=openingInvestment(s)
    rows.push(paid.budget.minimum>0,funded.budget.affordable,funded.actions[0].includes('followGoal:lab'))
    rows
  `)
  assert.deepEqual([...result],[true,336.43,true,1,90,2,95,24,true,true,true,false,true,true,true,
    82.19,true,true,288,true,false,72,36000,false,false,true,true,true])
})

test('research, tooling, stored parts and prepaid deliveries are never charged twice',()=>{
  const result=guide(`
    const s=automatedShift()
    s.money=1000
    s.job=s.purchase=null
    const quote=()=>openingBudget(s,1,marketLot(s,1))
    const proposal=quote()
    learn(s,1)
    const running=quote()
    grantTechnology(s,1)
    s.research=null
    const ready=quote()
    if(!orderRemodel(s,finishPlan(s,1).plan)) throw Error('Cannot build toolbox cell')
    const installed=quote()
    s.purchase={qty:10,product:1,arrives:2}
    s.stock[1]=7
    s.network.parts.join=10
    const cost=quote().materials
    s.stock[1]=14
    s.network.parts.join=24
    ;[running.research,running.months,proposal.minimum===running.minimum,ready.months,
      ready.due<proposal.due,installed.equipment,installed.pending>0,ready.minimum===installed.minimum,
      cost===bankAmount(blankCost(s,1,7)+14*purchasePrice(s,1,'join')),quote().materials]
  `)
  assert.deepEqual([...result],[0,2,true,0,true,0,true,true,true,0])
})

test('the low point precedes receipts and a stalled line never invents a payday',()=>{
  const result=guide(`
    const s=automatedShift()
    s.job=s.purchase=null
    s.deliveries=2
    s.money=260
    const base=openingInvestment(s)
    const q=base.budget
    const margin=s.money-q.research-q.equipment-q.materials
    s.accounts.push({month:q.due,amount:500})
    const later=openingInvestment(s).budget
    s.accounts[0].month=1
    const earlier=openingInvestment(s).budget
    s.strike=1
    const stopped=openingBudget(s,1)
    ;[margin>0,q.minimum<0,q.affordable,base.actions[0].includes('reviewOffer:0'),
      later.minimum>q.minimum,later.minimum<earlier.minimum,earlier.affordable,
      stopped.issue,stopped.due,stopped.minimum,stopped.wages,stopped.affordable]
  `)
  assert.deepEqual([...result],[true,true,false,true,true,true,false,'Streik',null,null,null,false])
})

test('each founding industry quotes its own project and only missing equipment',()=>{
  const result=guide(`
    const rows=[]
    for(const key of Object.keys(startingIndustries)) {
      const s=startShift(null,+key)
      s.time=2*MONTH
      s.month=2
      s.network.holiday='verpasst'
      const {budget:q,details}=openingInvestment(s)
      const names=usesFoundingLine(s,q.id)?s.presses.map(p=>p.name):[buildables[finishType(q.id)][0]]
      for(const name of names) if(!details.includes(name)) throw Error('Missing machine '+name)
      rows.push(q.id,q.equipment,q.research===researchQuote(s,productTech(q.id)).cost)
    }
    rows
  `)
  assert.deepEqual([...result],[1,95,true,15,0,true,10,85,true,17,0,true])
})

test('a second line protects six months of staff costs as well as signed bills and its first lot',()=>{
  const results=guide(`
    const s=startShift()
    Object.assign(s.contracts[0],{qty:24,due:9})
    const minimum=parallelReserve(s,230,6)
    const staffedMinimum=parallelReserve(s,230,0)
    s.liabilities=300
    const invoices=parallelReserve(s,230,6)

    // Once even base payroll exceeds the floor, another hire costs six monthly payslips.
    s.workers[0].wage=70
    const before=serialize(s)
    const staffed=parallelReserve(s,230,0)
    const newCrew=parallelReserve(s,230,6)
    const cheaper=parallelReserve(s,160,6)
    ;[newCrew.lot.product,newCrew.firstLot>0,newCrew.due-s.month,bankAmount(staffed.minimum-newCrew.minimum),
      bankAmount(cheaper.minimum-newCrew.minimum),before===serialize(s),
      minimum.required===staffedMinimum.required,bankAmount(invoices.required-minimum.required),newCrew.bills]
  `)
  assert.deepEqual([...results],[0,true,6,36,70,true,true,300,570])
})
