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

test('business advice offers only the unbooked balance and drops an accepted order',()=>{
  const result=run(`
    const s=startShift()
    s.autoBuy=false
    s.purchase=null
    const pick=topic=>businessAdvice(s).find(t=>t.topic===topic)
    const supply=pick('supply')
    const before=s.money
    if(!orderMaterials(s,supply.qty,supply.id)) throw Error('Missing quote')
    const remaining=pick('supply')?.qty
    const paid=before-s.money
    s.time=s.purchase.arrives
    handleMarket(s)
    s.autoOrder=false
    s.autoBuy=true
    s.job=null
    s.money=1000
    const offer=pick('order')

    // Free stock can cover all materials while a long wait for payment still breaks the company.
    const {plan,transport,upkeep}=offer.estimate
    s.money=Math.ceil(orderReserve(s)+openingInputs(s,offer.id,plan)+transport+upkeep)
    if(cashNeededUntil(s,plan.payment,transport+upkeep)<=s.money||pick('order')) throw Error('Payroll before collection')
    s.money=1000
    selectOrder(s,offer.order)
    ;[paid===supply.cost,supply.qty,remaining,offer.estimate.net>0,s.job.qty===offer.order.qty,!pick('order')]
  `)
  assert.deepEqual([...result],[true,72,48,true,true,true])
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
    book(s,-foundingCash-20,'Löhne','payroll')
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

test('the signed supplier, price and tab owner must still match when the card is clicked',()=>{
  const flags=model(`
    var state=startShift(),hasControl=true
    const s=state
    s.autoBuy=false
    s.purchase=null
    const item=businessAdvice(s).find(t=>t.topic==='supply')
    const action=businessChoices(s,item)[0].id
    const buy=()=>performBusinessChoice(s,item,action)
    const price=s.materials[0]
    s.materials[0]=price+.01
    const changed=buy()
    s.materials[0]=price
    chooseVendor(s,1)
    const other=buy()
    chooseVendor(s,0)
    hasControl=false
    const inactive=buy()
    hasControl=true
    ;[changed,other,inactive,buy(),buy(),s.money===foundingCash-item.cost]
  `,['business-advice','i18n','business-advice-ui'])
  assert.deepEqual([...flags],[false,false,false,true,false,true])
})

test('Hilde protects three months of bills and at least 300 M before suggesting research in every founding industry',()=>{
  const results=run(`
    Object.keys(startingIndustries).map(id=>{
      const s=startShift(null,+id)
      dispatch(s)
      const advice=()=>businessAdvice(s)
      const project=()=>advice().find(c=>c.topic==='research')
      s.money=100
      const constrained=advice()
      if(!constrained.some(c=>c.topic==='invoice')||forecastCash(s).next<200) throw Error('Expected outstanding payment')
      if(constrained.some(c=>c.topic==='research'||c.parallel||c.upgrade||c.plant)) throw Error('Premature investment '+id)
      s.money=500
      if(project()) throw Error('No positive operating history')
      s.month=3
      s.history=[2,1,0].map(month=>({month,operating:10}))
      const {cost,tech}=project()
      s.researchGoal=tech
      const plan=workshopProject(s,tech)
      if(!plan.part||plan.price!==24||plan.cost!==cost+24) throw Error('Missing drive '+id)
      s.money=plan.cost+299.99
      if(project()) throw Error('Below minimum '+id)
      s.money=plan.cost+300
      const ready=project()
      s.liabilities=301-reserveStatus(s).bills
      if(project()) throw Error('Overcommitted '+id)
      s.money++
      return ready.tech===tech&&ready.remaining===0&&project().tech===tech
    })
  `)
  assert.equal(results.length,4)
  assert.ok(results.every(Boolean))
})

test('a rich month cannot interrupt the three-month reserve lesson with a research pitch',()=>{
  const stages=run(`
    const s=startShift()
    dispatch(s)
    s.money=270
    checkReserve(s)
    s.month=3
    s.time=3*MONTH
    s.history=[2,1,0].map(month=>({month,operating:10}))
    s.money=1000
    careerFirst(s,'chapter1')
    chooseAmbition(s,'auto')
    const status=()=>[s.guideTarget.key,businessAdvice(s).some(c=>c.topic==='research')]
    const first=status()
    s.autoBuy=s.autoOrder=true
    for(const o of workshopMotors(s)) o.auto=true
    checkChapters(s)
    const saving=status()
    s.month+=3
    s.time+=3*MONTH
    s.history=[5,4,3].map(month=>({month,operating:10}))
    checkChapters(s)
    ;[...first,...saving,...status()]
  `)
  assert.deepEqual([...stages],['routines',false,'reserve',false,'invention',true])
})

test('old research calls close when the balance can no longer cover the project',()=>{
  const flags=run(`
    const s=startShift()
    s.month=3
    s.time=3*MONTH
    s.history=[2,1,0].map(month=>({month,operating:10}))
    dispatch(s)
    s.money=500
    s.guidance=newGuidance()
    const research=businessAdvice(s).filter(c=>c.topic==='research')
    const offer=chooseCall(s,research,0)
    const copy=deserialize(serialize(s))
    copy.money=100
    const next=chooseCall(copy,businessAdvice(copy),0)
    const note=copy.guidance.history[0]
    ;[offer.topic,!next&&!copy.guidance.call,note.key===offer.key&&note.outdated&&!pendingDecisions(copy).length,!copy.research,copy.money]
  `)
  assert.deepEqual([...flags],['research',true,true,true,100])
})

test('investment advice respects the chosen ambition and free knowledge is not own research',()=>{
  const flags=run(`
    const s=startShift()
    dispatch(s)
    grantTechnology(s,1)
    s.month=releaseMonth(standardYear(1))
    s.time=s.month*MONTH
    const offers=()=>businessAdvice(s)
    const before=offers().some(item=>item.plant)
    chooseAmbition(s,'modernize')
    s.money=300+retrofitQuote(s,s.presses[0]).price
    const next=offers().find(item=>item.upgrade)
    chooseAmbition(s,'parallel')
    if(offers().some(item=>item.parallel)) throw Error('A pinned goal does not prove a profitable first line')
    s.mainMargins=[12,15]
    s.history=[0,1,2].map(i=>({month:s.month-1-i,operating:10}))
    s.money=1000
    for(let i=0;i<3;i++) hire(s,0)
    const parallel=offers().find(item=>item.parallel)
    ;[before,researchEvidence(s),next.upgrade.key===machineKey(s.presses[0]),parallel.cost>0]
  `)
  assert.deepEqual([...flags],[false,undefined,true,true])
})

test('the desk carries a read research proposal across old and new saves while its budget is still safe',()=>{
  const flags=run(`
    const s=startShift()
    s.month=3
    s.time=3*MONTH
    s.history=[2,1,0].map(month=>({month,operating:10}))
    dispatch(s)
    s.money=500
    s.guidance=newGuidance()
    const research=businessAdvice(s).filter(c=>c.topic==='research')
    const project=chooseCall(s,research,0)
    finishCall(s,'read')
    const saved=serialize(s)
    const active=pendingDecisions(s)
    if(saved!==serialize(s)) throw Error('Rendering the tray changed the books')
    delete s.guidance.decisions
    const copy=deserialize(serialize(s))
    const legacy=pendingDecisions(copy).map(it=>it.key)
    copy.money=100
    ;[active.length,active[0].key===project.key,legacy.includes(project.key),pendingDecisions(copy).length,
      respondToDecision(copy,project.key,5)]
  `)
  assert.deepEqual([...flags],[1,true,true,0,false])
})

test('the third receipt teaches free reordering regardless of cash and stops after activation',()=>{
  const results=run(`
    const s=startShift()
    dispatch(s)
    manualRoutine(s,'buying')
    chooseAmbition(s,'paidStreak')
    s.money=500
    const offers=()=>businessAdvice(s).filter(a=>a.topic==='expansion'||a.topic==='research')
    const before=offers().length
    careerFirst(s,'buying',{qty:3})
    const after=offers()
    s.money=operatingReserve(s)
    if(!offers()[0].automation||buyerShortfall(s)!==0) throw Error('A small payroll fits under the minimum')
    s.liabilities=300-reserveStatus(s).bills
    const limited=offers()
    s.autoBuy=true
    ;[before,after.length,after[0].role,after[0].automation,limited.length,buyerShortfall(s),
      limited[0].key===after[0].key,limited[0].automation,s.guideTarget.key,offers().length]
  `)
  assert.deepEqual([...results],[0,1,'buying',true,1,9,true,true,'paidStreak',0])
})

test('applications survive acknowledgement and explicit reminders, and disappear after a hire or a refusal',()=>{
  const values=run(`
    const s=startShift()
    dispatch(s)
    s.money=500
    s.guidance=newGuidance()
    // A real vacancy warrants a second proposal. Repeated clicks alone must not trigger recruitment.
    s.workers.splice(5,1)
    for(const role of ['buying','staff']) {
      manualRoutine(s,role)
      manualRoutine(s,role)
    }
    s.purchasesLearned=3
    careerFirst(s,'buying',{qty:3})
    const before=serialize(s)
    const cards=pendingDecisions(s)
    if(before!==serialize(s)) throw Error('Unsolicited save')
    const job=chooseCall(s,cards,0)
    finishCall(s,'read')
    if(!respondToDecision(s,job.key,2)||!respondToDecision(s,cards[1].key,null)) throw Error('Missing proposal')
    const copy=deserialize(serialize(s))
    const visible=pendingDecisions(copy)
    advanceReminders(copy,119)
    const early=chooseCall(copy,businessAdvice(copy).filter(c=>c.role),0)
    advanceReminders(copy,1)
    const reminded=chooseCall(copy,businessAdvice(copy).filter(c=>c.role),2)
    if(chooseCall(copy,businessAdvice(copy),2)?.key!==job.key) throw Error('Reminder immediately disappeared')
    appointExecutive(copy,0,job.role,1)
    copy.money=1
    chooseCall(copy,businessAdvice(copy),3)
    copy.money=500
    chooseCall(copy,businessAdvice(copy),3)
    const after=deserialize(serialize(copy))
    const g=after.guidance
    ;[cards.length,visible.length,!!early,reminded?.key===job.key,!!g.reminders,
      pendingDecisions(after).length,!g.call&&g.history[0].key===job.key&&g.history[0].outdated,!!executive(after,cards[1].role)]
  `)
  assert.deepEqual([...values],[2,1,false,true,false,0,true,false])
})

test('each controlled factory has its own appointment and its own reminder',()=>{
  const values=run(`
    const s=startShift()
    dispatch(s)
    s.money=100000
    tradeShares(s,plantAt(s,1),51)
    const one=pendingDecisions(s).find(t=>t.site===1)
    respondToDecision(s,one.key,10)
    tradeShares(s,plantAt(s,2),51)
    const copy=deserialize(serialize(s))
    const both=pendingDecisions(copy).filter(t=>t.role==='director')
    setPlantDirector(copy,plantAt(copy,2),true)
    const pending=pendingDecisions(copy).filter(t=>t.role==='director')
    setPlantDirector(copy,plantAt(copy,1),true)
    chooseCall(copy,businessAdvice(copy),3)
    ;[both.length,both[0].site,pending.length,pending[0].key===one.key,
      pendingDecisions(copy).length,!!copy.guidance.reminders]
  `)
  assert.deepEqual([...values],[2,2,1,true,0,false])
})

test('a save cannot inject a command into the decision tray',()=>{
  for(const decisions of ['null','[]','{"research.1":"buy"}','{"invalid":"open"}','{"research.<img>":"open"}']) {
    assert.throws(()=>run(`const s=startShift();s.guidance=newGuidance();s.guidance.decisions=${decisions};deserialize(serialize(s))`),/Dateiformat/)
  }
})

// April 1, forty-eight tins to go and the entire month of May still available for delivery.
const deadline=`
  const s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.month=41
  s.time=s.month*MONTH
  s.money=250
  s.autoOrder=true
  s.network.holiday='verpasst'
  s.deliveries=2
  s.purchase=null
  s.stock[0]=s.feeder.qty=48
  s.delivered=12
  for(const p of s.presses) p.made=12
  Object.assign(s.job,{qty:60,price:3.36,due:42,started:1170,since:1170,hauled:12})
  s.rates={0:[24]}
  s.guidance=newGuidance()
  const warning=t=>businessAdvice(t).find(i=>i.urgent)
  const ring=t=>chooseCall(t,businessAdvice(t),0)
`

test('only a projected miss calls Hilde, once per lot and deadline unless explicitly postponed',()=>{
  const flags=run(deadline+`
    const before=serialize(s)
    const item=warning(s)
    if(item.race.gap!==-5||item.penalty!==41||item.gain!==24) throw Error('incorrect terms')
    const result=[before===serialize(s),ring(s).key===item.key]
    finishCall(s,'later',2)
    const saved=deserialize(serialize(s))
    advanceReminders(saved,119)
    result.push(!ring(saved))
    advanceReminders(saved,1)
    result.push(ring(saved).key===item.key)
    finishCall(saved,'read')
    saved.time+=25
    result.push(!ring(saved))
    extendContract(s)
    result.push(!ring(s),!s.guidance.call,!pendingDecisions(s).length)

    // Blocked or safely covered orders never sound the alarm, even in the final month.
    s.job.due=42
    s.time=1260
    s.month=42
    s.lift.blocked=true
    result.push(!warning(s))
    s.lift.blocked=false
    s.rates[0]=[58]
    result.push(!warning(s))
    s.rates[0]=[24]
    result.push(warning(s).gain===undefined)
    s.month=43
    s.time=1290
    result.push(!warning(s))
    result
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('the purchase behind a supplier warning really meets the deadline and never spends money on preview',()=>{
  const rows=run(deadline+`
    s.stock[0]=s.feeder.qty=4
    s.rates[0]=[26.6]
    const before=serialize(s)
    const {race,rescue,current,penalty}=warning(s)
    if(serialize(s)!==before||businessAdvice(s).some(i=>i.topic==='supply')) throw Error('duplicate purchase')
    const result=[race.gap,rescue.qty,current.cost,rescue.cost,rescue.days,rescue.load,penalty]
    for(const q of [current,rescue]) {
      const t=deserialize(before)
      chooseVendor(t,q.vendor)
      if(!orderMaterials(t,rescue.qty)) throw Error('truck unavailable')
      const plan=orderOutlook(t).get(t.job)
      result.push(plan.penalty,Math.floor(plan.load),t.purchase.cost)
    }

    // Reject unaffordable, embargoed or uneconomic substitutions. The book assumes on-time inputs.
    for(const change of [{money:58},{embargo:2},{job:{...s.job,price:.5}}]) {
      const t=Object.assign(deserialize(before),change)
      const warningNow=warning(t)
      if(!warningNow.current||warningNow.gain||warningNow.rescue) throw Error('unavailable remedy')
    }

    // When two trucks suffice, the less expensive alternative takes priority.
    s.rates[0]=[27]
    result.push(warning(s).rescue.cost)
    chooseVendor(s,2)
    result.push(!warning(s))
    result
  `)
  assert.deepEqual([...rows],[-4,44,55,66,3,1288,41,41,1293,55,0,1288,66,60,true])
})
