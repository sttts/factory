'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const journey=code=>model('globalThis.speed=1;\n'+code,['guide','series-goal'])

test('each founding trade can commission or reuse its own line, then pack, ship and collect a second product',()=>{
  const results=journey(`
    Object.keys(startingIndustries).map(Number).map(founder=>{
      const s=automatedShift(null,founder)
      const id=startingIndustries[founder].next
      s.skills.push(id)
      s.autoOrder=false
      s.money=10000
      s.job=s.purchase=null
      if(nextSeriesGoal(s)) throw Error('No first delivery yet')
      s.deliveries=1
      s.lastBill={product:founder}
      chooseAmbition(s,'series')
      const phases=new Set()
      function observe() {
        const goal=nextSeriesGoal(s)
        if(goal&&goal.id!==id) throw Error('Wrong product for '+founder)
        phases.add(goal?.phase||'done')
      }
      observe()
      if(finishBudget(s,id)) {
        const plan=finishPlan(s,id)
        if(plan.issue||!orderRemodel(s,plan.plan)) throw Error('Commissioning '+id)
        observe()
        for(let i=0;i<60*90&&s.remodel;i++) tick(s)
        observe()
      }
      selectOrder(s,marketLot(s,id))
      for(let i=0;i<60*480&&s.deliveries<2;i++) {
        if(i%30===0) observe()
        tick(s)
      }
      observe()
      if(s.ambition||s.runNotes?.paid?.product!==id||s.runNotes.sold.qty!==24) throw Error('Missing receipt '+id)
      return [founder,...phases].join(' ')
    })
  `)
  assert.deepEqual([...results],[
    '0 plan build offer sample ship done','1 offer sample ship done',
    '9 plan build offer sample ship done','16 offer sample ship done'
  ])
})

test('prioritise signed work over proposals, ignore internal work and never restart an old sale',()=>{
  const result=journey(`
    const s=startShift()
    s.deliveries=1
    s.skills.push(1,9,10)
    s.orderQueue=[{product:9,internal:true}]
    rememberOffer(s,10)
    const proposal=nextSeriesGoal(s).id
    s.orderQueue.push(s.contracts[1])
    const snapshot=serialize(s)
    const signed=nextSeriesGoal(s).id
    const untouched=serialize(s)===snapshot
    recordSales(s,9,24)
    const older=nextSeriesGoal(s)
    const sold={customer:'Weber',qty:24,amount:112,due:s.month+1}
    runScene(s,'sold',9,sold)
    const phase=nextSeriesGoal(s).phase
    const account={name:sold.customer,product:9,amount:112,since:s.time,month:sold.due}
    receiptForInvoice(s,{...account,amount:113})
    const unpaid=nextSeriesGoal(s).phase
    receiptForInvoice(s,account)
    ;[proposal,signed,untouched,older,phase,unpaid,nextSeriesGoal(s)]
  `)
  assert.deepEqual([...result],[10,1,true,null,'payment','payment',null])
})
