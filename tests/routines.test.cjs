const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('purchasing needs three received orders, other roles need two decisions',()=>{
  const flags=model(`
    const s=startShift()
    s.purchase=null
    s.money=0
    orderMaterials(s,12)
    const failed=!s.routines
    s.money=1000
    replenish(s,0,12)
    const automatic=!s.routines
    s.purchase=null
    orderMaterials(s,12)
    const first=!routineSuggested(s,'buying')
    s.purchase=null
    orderMaterials(s,12)
    for(const press of s.presses) service(s,press)
    selectOrder(s,marketLot(s,0))
    selectOrder(s,marketLot(s,0))
    hire(s,0)
    hire(s,0)
    if(routineSuggested(s,'buying')) throw Error('Placed orders are not deliveries')
    s.purchasesLearned=3
    careerFirst(s,'buying',{qty:3})
    const proposed=['buying','sales','technical','staff'].every(role=>routineSuggested(s,role))
    s.routines.declined.push('buying')
    const copy=deserialize(serialize(s))
    ;[failed,automatic,first,proposed,!copy.management,!routineSuggested(copy,'buying'),
      routineSuggested(copy,'sales'),copy.routines.days[0].count]
  `)
  assert.deepEqual([...flags],[true,true,true,true,true,true,true,8])
})

test('old settings, workshop caps and the supplier forecast apply to actual reorders after reload',()=>{
  const result=model(`
    const original=automatedShift()
    original.autoBuy=false
    original.presses[0].auto=false
    original.presses[0].health=4
    original.presses[1].threshold=40
    original.presses[1].health=39
    original.purchase=null
    const s=deserialize(serialize(original))
    tick(s)
    const stayed=!s.purchase&&!s.presses[0].service&&s.presses[1].service>0
    s.autoBuy=true
    const unit=managementUnit(s,0)
    unit.policy.price=1
    const blocked=orderPlan(s,s.job).issue
    replenish(s,0,20)
    const rejected=!s.purchase
    unit.policy.price=2
    unit.policy.budget=10
    replenish(s,0,20)
    const paid=s.purchase.cost
    const copy=deserialize(serialize(s))
    copy.purchase=null
    replenish(copy,0,20)
    ;[stayed,blocked,rejected,paid,policyRemaining(copy,0),!copy.purchase]
  `)
  assert.deepEqual([...result],[true,'Preisgrenze',true,10,0,true])
})

test('staffing needs separate authority, leaves interviews alone and fills real vacancies with one paid worker',()=>{
  const result=model(`
    const s=startShift()
    appointExecutive(s,0,'production',1)
    setMandate(s,0,'production',2)
    s.workers[5].sick=1
    const temporary=!openTrade(s)
    s.workers.splice(5,1)
    s.wage=75
    const before=payroll(s)
    runExecutives(s)
    const owner=s.workers.length===8&&!supervision(s,0,'staff')
    setMandate(s,0,'staff',2)
    const unit=managementUnit(s,0)
    unit.policy.wage=3
    const pending=executiveProposal(s,0,'staff')
    runExecutives(s)
    const blocked=s.workers.length===8&&pending.issue==='Lohn je Neubesetzung'
    unit.policy.wage=4
    readingPost.add(s)
    runExecutives(s)
    const waiting=s.workers.length===8
    readingPost.delete(s)
    const cash=s.money
    runExecutives(s)
    runExecutives(s)
    const copy=deserialize(serialize(s)),report=copy.management.reports[0]
    const recruited=copy.workers.length===9&&copy.workers.at(-1).job==='Lager'&&report.action==='recruit'
    const single=report.count===1&&report.wage===2.63&&report.wage===bankAmount(payroll(copy)-before)&&copy.money===cash
    appointExecutive(copy,0,'production',0)
    ;[temporary,owner,blocked,waiting,recruited,single,!supervision(copy,0,'staff'),!managementSalary(copy)]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,true,true,true])
})

test('copying limits preserves local overrides and does not sign a mandate or transfer spending',()=>{
  const result=model(`
    const s=startShift()
    s.money=100000
    tradeShares(s,plantAt(s,7),51)
    appointExecutive(s,0,'buying',1)
    setMandate(s,0,'buying',2)
    const source=managementUnit(s,0)
    source.policy={price:10,budget:1000}
    source.spent=50
    managementUnit(s,7).policy.price=20
    const denied=!copyLimits(s,7,5)
    copyLimits(s,0,7)
    source.policy.price=100
    const copy=deserialize(serialize(s))
    const local=managementPolicy(copy,7).price
    changeLimit(copy,7,'price',0)
    ;[denied,policyRemaining(copy,7),local,managementPolicy(copy,7).price,supervision(copy,7,'buying')]
  `)
  assert.deepEqual([...result],[true,1000,20,10,0])
})

test('quotes expire on price change, manager departure, paused mandate, cash shortfall or loss of control',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7)
    s.money=100000
    tradeShares(s,p,51)
    p.stock.fill(0)
    appointExecutive(s,7,'buying',1)
    setMandate(s,7,'buying',2)
    const approve=q=>executeProposal(s,q,true)
    const q=executiveProposal(s,7,'buying')
    s.materials[12]+=.01
    const price=!approve(q)
    const next=executiveProposal(s,7,'buying')
    s.money=0
    const short=!approve(next)
    s.money=1000
    p.owned=false
    const revoked=!approve(next)
    p.owned=true
    setMandate(s,7,'buying',1)
    const paused=!approve(next)
    setMandate(s,7,'buying',2)
    appointExecutive(s,7,'buying',2)
    const gone=!approve(next)&&supervision(s,7,'buying')===1
    const pending=executiveProposal(s,7,'buying')
    s.lost=true
    ;[price,short,revoked,paused,gone,!approve(pending),s.money,p.stock[12]]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,true,1000,0])
})

test('a takeover remembers genuine work before and after the appointment, including the first production decision',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7)
    s.money=50000
    service(s,s.presses[0])
    tradeShares(s,p,51)
    const offered=routineSuggested(s,'director')
    service(s,s.presses[1])
    setPlantDirector(s,p,true)
    const waiting=!s.routines.takeover.first
    runWorkshop(s,p,siteFor(p),1)
    const copy=deserialize(serialize(s)),t=copy.routines.takeover
    const noRepeat=!routineSuggested(copy,'director')
    setPlantDirector(copy,plantAt(copy,7),false)
    ;[offered,waiting,noRepeat,t.before,t.after,t.first.action,t.first.qty,!directorPayroll(copy)]
  `)
  assert.deepEqual([...result],[true,true,true,1,1,'production',1,true])
})

test('an auxiliary line obeys service authority and never gets charged by two maintenance systems',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    addBuilding(s,footprint('press',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    commission(s,s.objects[0])
    const line=s.lines[0]
    s.time=line.buildUntil
    finishWork(s)
    s.objects[0].health=15
    line.threshold=20
    line.auto=false
    appointExecutive(s,0,'technical',2)
    setMandate(s,0,'technical',2)
    runExecutives(s)
    const manual=!line.service
    line.auto=true
    managementUnit(s,0).policy.budget=10
    operateLines(s,step)
    runExecutives(s)
    const paused=!line.service&&executiveProposal(s,0,'technical').issue==='Monatsbudget'
    changeLimit(s,0,'budget',1)
    const before=s.money
    runExecutives(s)
    operateLines(s,step)
    runExecutives(s)
    ;[manual,paused,line.service>0,before-s.money,policyRemaining(s,0)]
  `)
  assert.deepEqual([...result],[true,true,true,12,13])
})

// Compare the same paid team advising the owner with authority to execute its own recommendations.
test('one operating month in a workshop and a group counts interventions, exceptions, output and booked costs',()=>{
  const results=model(`
  function operate(delegated,multi) {
    const s=automatedShift()
    // A paid manager now needs an explicit production mandate for this intervention.
    s.drum='cart'
    s.authority={release:true}
    s.money=multi?10000:500
    s.purchase=null
    s.taxesDue=7
    s.job.qty=6
    s.job.due=1
    s.presses[0].health=18
    s.workers.splice(5,1)
    buildDoor(s,6)
    const p=plantAt(s,7)
    if(multi) {
      tradeShares(s,p,51)
      p.stock.fill(0)
      if(delegated) setPlantDirector(s,p,true)
    }
    const ids=multi?[0,7]:[0]
    for(const id of ids) {
      for(const role of Object.keys(mandates)) {
        appointExecutive(s,id,role,2)
        setMandate(s,id,role,delegated?2:1)
      }
    }
    setMandate(s,0,'staff',delegated?2:1)
    let manual=0,interruptions=0,exceptions=0,warnings=0
    onAnnouncement=(_,text,level)=>{
      if(['warning','critical'].includes(level)) warnings++
    }

    // Each simulated day with pending sign-offs counts as one interruption.
    for(let i=0;i<60*MONTH+1;i++) {
      const day=Math.floor(s.time)
      tick(s)
      if(day===Math.floor(s.time)||s.month) continue
      let approvals=0
      for(const id of ids) for(const role of Object.keys(s.management.units[id].modes)) {
        const q=executiveProposal(s,id,role)
        if(!q||q.advice) continue
        if(q.issue) exceptions++
        if(!delegated&&executeProposal(s,q,true)) {
          manual++
          approvals++
        }
      }
      if(approvals) interruptions++
    }
    const paid=reason=>s.ledger.find(l=>l.reason===reason)?.amount
    const charges=['Löhne','Fracht','Steuern','Wartung','Weißblech × 6','Geschäftsführung'].map(paid)
    const missed=s.missed+Number(s.lastBill?.penalty>0)
    const pending=Number(!!s.vacancies)+Number(!!s.job)+Number(s.presses[0].health<20)
    const manager=paid('Sonder & Wunsch Automobile · Werksleitung')||0
    return [manual,interruptions,exceptions,warnings,missed,pending,s.deliveries,multi?p.sold:0,
      s.routines?.takeover?.after||0,manager,...charges]
  }
  ;[operate(false,false),operate(true,false),operate(false,true),operate(true,true)]
`)
  // Eight original workers at 2 M and the new warehouse hire at 3.50 M.
  const bills=[-19.5,-3,-7,-12,-8,-15]
  assert.deepEqual(Array.from(results,r=>[...r]),[
    [6,3,0,0,0,0,1,0,0,0,...bills],
    [0,0,0,0,0,0,1,0,0,0,...bills],
    [12,7,0,0,0,0,1,4,12,0,...bills],
    [0,0,0,0,0,0,1,4,0,-8,...bills]
  ])
})
