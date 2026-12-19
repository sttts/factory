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
    if(!nextSeriesGoal(s)) throw Error('A shipment alone is not proof of profit')

    // The historic sale also needs evidence of a paid margin. Check a separate archived company.
    const archive=structuredClone(s)
    settleCustomer(archive,{product:9,name:'Weber',qty:24,month:0,amount:112,mainMargin:10,spot:true})
    const older=nextSeriesGoal(archive)
    const sold={customer:'Weber',qty:24,amount:112,due:s.month+1}
    runScene(s,'sold',9,sold)
    const account={name:sold.customer,product:9,qty:24,amount:112,since:s.time,month:sold.due,mainMargin:10}
    ensureLot(s,account)
    s.accounts.push(account)
    const phase=nextSeriesGoal(s).phase
    receiptForInvoice(s,{...account,amount:113})
    const unpaid=nextSeriesGoal(s).phase
    s.month=sold.due
    s.time=s.month*MONTH
    receiptForInvoice(s,account)
    if(careerDone(s,'series')) throw Error('Diary entry awarded a certificate')
    settleCustomer(s,account)
    ;[proposal,signed,untouched,older,phase,unpaid,nextSeriesGoal(s)]
  `)
  assert.deepEqual([...result],[10,1,true,null,'payment','payment',null])
})

test('a process in chapter two still leaves every founder a funded design and a real product route',()=>{
  const results=journey(`
    Object.keys(startingIndustries).map(Number).map(founder=>{
      const s=startShift(null,founder)
      arrangeWorkshop(s,0)
      s.deliveries=2
      s.month=16
      s.time=s.month*MONTH
      s.money=900
      grantTechnology(s,9)
      chooseAmbition(s,'series')
      const id=startingIndustries[founder].next,tech=productTech(id)
      const g=nextGuideGoal(s)
      if(g.id!==id||g.tech!==tech||g.phase!=='research'||g.need||
        g.funding.research!==researchQuote(s,tech).cost||g.funding.required>900) throw Error('Bad research '+founder)
      learn(s,tech)
      if(s.research?.id!==tech||nextGuideGoal(s).funding.research) throw Error('Double lab charge')
      grantTechnology(s,tech)
      return nextGuideGoal(s).phase
    })
  `)
  assert.deepEqual([...results],['plan','offer','plan','offer'])
})

test('a payment in the diary, a loss, no cost evidence and a zero margin all leave a retry after reload',()=>{
  const result=journey(`
    let s=startShift()
    s.deliveries=1
    s.skills.push(1,9)
    chooseAmbition(s,'series')
    const account={name:'Weber',product:9,amount:112,qty:24,since:s.time,month:s.month,mainMargin:-1}
    ensureLot(s,account,'manual')
    s.accounts.push(account)
    runScene(s,'sample',9,{from:0})
    runScene(s,'sold',9,{customer:'Weber',qty:24,amount:112,due:s.month,lotId:account.lotId})
    receiptForInvoice(s,{...account,amount:113})
    const unpaid=!s.runNotes.paid&&nextGuideGoal(s).phase==='payment'
    s=deserialize(serialize(s))
    settleCustomer(s,s.accounts[0])
    for(const [product,margin] of [[9,undefined],[1,0],[0,20]]) {
      const row={...account,product,mainMargin:margin,spot:true}
      delete row.lotId
      settleCustomer(s,row)
      s=deserialize(serialize(s))
      if(careerDone(s,'series')||s.ambition!=='series') throw Error('False proof')
    }
    const retry=nextGuideGoal(s)
    const paid=settleCustomer(s,{name:'Weber',product:9,amount:112,qty:24,month:s.month,mainMargin:.01,spot:true})
    const copy=deserialize(serialize(s)),e=copy.achievements.series
    ;[unpaid,s.runNotes.paid.product,retry.phase,e.product,e.lotId===paid.lotId,e.amount,copy.ambition,nextSeriesGoal(copy)]
  `)
  assert.deepEqual([...result],[true,9,'plan',9,true,.01,undefined,null])
})

test('a staffed side line proves a second product through real packing, pickup and settlement',()=>{
  const result=journey(`
    let s=automatedShift()
    s.money=8000
    s.autoOrder=s.talks=false
    s.skills.push(1,9)
    s.stock[9]=120
    for(let i=0;i<3;i++) hire(s,0)
    addBuilding(s,footprint('finish-wood',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    commission(s,s.objects[0])
    selectOrder(s,{...s.contracts[9],routeLine:1,qty:24,price:12})
    chooseAmbition(s,'invention')
    const stages=new Set()
    for(let i=0;i<5000&&!careerDone(s,'series');i++) {
      tick(s,.1,false)
      const goal=nextSeriesGoal(s)
      if(!goal) continue
      if(goal.id!==9) throw Error('Wrong product')
      if(!stages.has(goal.phase)) s=deserialize(serialize(s))
      stages.add(goal.phase)
    }
    const event=s.achievements.series
    const actual=s.settlements.rows.find(r=>r.lotId===event.lotId)
    const paid=event.amount===actual.margin/100&&event.amount>0&&event.customer===actual.customer
    delete s.achievements.series
    const legacy=deserialize(serialize(s))
    ;[...stages,event.product,event.line,paid,s.ambition,careerDone(legacy,'series'),!!legacy.achievements.series]
  `)
  assert.deepEqual([...result],['queue','ship','pickup','payment',9,1,true,'invention',true,false])
})
