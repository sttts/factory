'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

// Read the advice through the same callback that supplies both the star and the goal window.
const guide=code=>model(`
  var speed=1
  function advice(s) {
    const before=serialize(s)
    const goal=selectedGoal(s)
    const action=guideContents(s,goal,(icon,title,tip,actions)=>actions[0])
    if(before!==serialize(s)) throw Error('A hint changed the company')
    return workshopStep(s,goal)+' '+action.match(/data-action="([^"]+)"/)[1]
  }
  `+code,['guide','opening','windows','investment-ui','commissioning'])

test('each opening follows the delivery before the first load introduces the shared passage',()=>{
  const rows=guide(`
    Object.keys(startingIndustries).flatMap(id=>foundingLayouts.map((layout,index)=>{
      const s=startShift(undefined,+id,112350)
      arrangeWorkshop(s,index)
      const first=advice(s),introduction=selectedGoal(s)
      const star=JSON.stringify(s.guideTarget)
      for(let i=0;i<60*60&&!s.cart.load;i++) tick(s,step/secondsPerDay)
      if(!s.cart.load||star!==JSON.stringify(s.guideTarget)) throw Error(layout.name+' '+id)
      return [introduction.title,introduction.score,first,selectedGoal(s).title,advice(deserialize(serialize(s)))]
    }))
  `)
  assert.equal(rows.length,12)
  for(const [title,score,first,second,next] of rows) {
    assert.equal(title,'Ersten Auftrag verfolgen')
    assert.equal(score,'')
    assert.equal(first,'flow followGoal:order-1')
    assert.equal(second,'Durchgang verbessern')
    assert.equal(next,'layout compareDoor')
  }
})

test('a personal contract guides ordering, one necessary purchase and service without replacing the star',()=>{
  const steps=guide(`
    let s=startShift(undefined,0,112350)
    arrangeWorkshop(s,0)
    s.job=s.purchase=null
    s.deliveries=1
    syncCareerGoal(s)
    const star=JSON.stringify(s.guideTarget)
    const steps=[advice(s)]
    s.autoOrder=true
    steps.push(advice(s))
    selectOrder(s,s.contracts[0])
    steps.push(advice(s))
    s.autoBuy=true
    steps.push(workshopStep(s))
    s.autoBuy=false
    if(!orderMaterials(s,Math.min(72,s.job.qty))) throw Error('missing supplier')
    steps.push(advice(s))
    s=deserialize(serialize(s))
    const o=s.presses[0]
    o.health=18
    steps.push(advice(s))
    o.auto=true
    steps.push(workshopStep(s))
    o.auto=false
    const cash=s.money
    service(s,o)
    steps.push(advice(s),cash-s.money===SERVICE_COST,!!o.service,star===JSON.stringify(s.guideTarget))
    steps
  `)
  assert.deepEqual([...steps],['order reviewOffer:0','order panel:order','supply followGoal:vendors',
    'review','review followGoal:order-2','care followGoal:care-a1','review','review followGoal:order-2',true,true,true])
})

test('the first manual run has distinct decisions and keeps its accounts between later orders',()=>{
  const results=guide(`
    let s=startShift(undefined,0,112350)
    arrangeWorkshop(s,0)
    for(let i=0;i<60*700&&!careerDone(s,'receipt');i++) tick(s,step/secondsPerDay,true)
    if(!careerDone(s,'receipt')||s.purchase||s.job||s.stock[0]) throw Error('Expected the end of the prepaid run')
    const steps=[]
    function record() {
      const g=selectedGoal(s)
      steps.push([g.key,g.title,g.score].join('|'))
      if(selectedGoal(deserialize(serialize(s))).key!==g.key) throw Error('Changed after reload')
    }
    record()
    chooseAmbition(s,'order')
    selectOrder(s,s.contracts[0])
    record()
    syncCareerGoal(s)
    chooseAmbition(s,'supply')
    if(!orderMaterials(s,72)) throw Error('Supply order failed')
    record()
    syncCareerGoal(s)
    chooseAmbition(s,'care')
    const o=workshopDrive(s)
    service(s,o)
    if(!o.service) throw Error('Service failed')
    record()
    for(let i=0;i<60*1000&&!personalWindow(s).length;i++) tick(s,step/secondsPerDay,true)
    if(s.job||s.ambition||!personalWindow(s).length) throw Error('Missing first receipt')
    record()
    steps.push(advice(s))
    steps
  `)
  assert.deepEqual([...results],['order|Folgeauftrag wählen|','supply|Material nachbestellen|','care|Maschine warten|',
    'paidStreak|Rentabel wirtschaften|0 / 3','paidStreak|Rentabel wirtschaften|1 / 3','order reviewOffer:0'])
})

test('after a changeover the technician goes to the installed drive, never an unused founding press',()=>{
  const results=guide(`
    const s=startShift()
    s.job=s.purchase=null
    s.skills.push(1)
    const o=installBuilding(s,footprint('finish-metal',8,8,0))
    s.presses[0].health=0
    s.stock[1]=100
    selectOrder(s,marketLot(s,1))
    syncCareerGoal(s)
    const idle=workshopDrive(s)
    o.health=15
    o.auto=false
    const action=advice(s)
    o.buildUntil=3
    const pending=workshopDrive(s)
    delete o.buildUntil
    s.money=0
    ;[idle,action==='care followGoal:care-'+machineKey(o),pending,workshopDrive(s)]
  `)
  assert.deepEqual([...results],[null,true,null,null])
})

test('the payment calendar follows Hilde and personal invoices in due order while excluding the founding invoice',()=>{
  const results=guide(`
    let s=startShift()
    s.job=s.purchase=null
    chooseAmbition(s,'paidStreak')
    const invoices=['opening','manual','manual','hilde'].map((source,i)=>{
      const a={name:'K',month:[1,3,2,1][i],product:0,qty:24,amount:90,mainMargin:20}
      ensureLot(s,a,source)
      s.accounts.push(a)
      return a.lotId
    })
    s=deserialize(serialize(s))
    const result=[advice(s),workshopInvoice(s).lotId===invoices[3]]
    settleCustomer(s,workshopInvoice(s))
    result.push(workshopInvoice(s).lotId===invoices[2],selectedGoal(s).score)
    settleCustomer(s,workshopInvoice(s))
    result.push(advice(s),workshopInvoice(s).lotId===invoices[1],selectedGoal(s).score,s.ambition)
    settleCustomer(s,workshopInvoice(s))
    result.push(!!workshopInvoice(s),careerDone(s,'chapter1'))
    result
  `)
  assert.deepEqual([...results],['review panel:cash',true,true,'1 / 3','review panel:cash',true,'2 / 3','paidStreak',false,true])
})

test('an explicit layout pin survives a lost opportunity and later work elsewhere',()=>{
  const results=guide(`
    const s=startShift()
    chooseAmbition(s,'layout')
    sharedBreaks(s,false,false)
    s.job=s.purchase=null
    s.deliveries=1
    syncCareerGoal(s)
    const copy=deserialize(serialize(s))
    const actions=guideContents(copy,selectedGoal(copy),(icon,title,tip,actions)=>actions.join(''))
    ;[copy.ambition,copy.guideTarget.key,actions.includes('guidePick'),actions.includes('compareDoor'),!!copy.careerChoice]
  `)
  assert.deepEqual([...results],['layout','layout',true,false,false])
})
