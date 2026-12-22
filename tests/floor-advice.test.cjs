'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('a worn limiting drive reports through the office and measures downtime on its own asset across a reload',()=>{
  const result=model(`
    let s=startShift()
    tick(s)
    s.purchase=null
    s.stock[0]=120
    s.feeder.qty=10
    const p=s.presses[1]
    Object.assign(p,{auto:false,health:23,speed:.5,state:'Läuft'})
    const report=()=>briefingTopics(s).find(t=>t.kind==='wear')
    const key=machineKey(p)
    const offered=report()?.press===p
    p.state='Ausgabe voll'
    const blocked=!!report()
    p.state='Läuft'
    service(s,p)
    tick(s)
    const pending=!!report()
    while(p.service>0) tick(s)
    completeDriveRun(s,s.job)
    const copy=serialize(s)
    s=deserialize(copy)
    completeDriveRun(s,{lotId:s.job.lotId+1})
    const d=s.lastDriveCheck
    s=deserialize(copy)
    s.presses[1].removed=true
    completeDriveRun(s,{lotId:s.job.lotId+1})
    ;[offered,blocked,pending,d.key===key,d.before.service>5,d.before.failure,d.after.service,!!s.lastDriveCheck]
  `)
  assert.deepEqual([...result],[true,false,false,true,true,0,0,false])
})

test('a worn saw shows the funded routine without asking the owner to service it early',()=>{
  const result=model(`
    let s=startShift(null,9,112350)
    arrangeWorkshop(s,1)
    startRoutines(s,true)
    for(let i=0;i<2000;i++) tick(s,step/secondsPerDay,true)
    s.purchase=null
    s.stock[9]=120
    s.feeder.qty=10
    Object.assign(s.presses[0],{health:22,speed:.5,state:'Läuft'})
    s=deserialize(serialize(s))
    const saw=s.presses[0]
    const risk=()=>productionDiagnosis(s).ranked.find(r=>r.target===saw)
    const visit=()=>preventiveDrive(s,productionDiagnosis(s))===saw
    const before=[risk().level,risk().reason,visit()]

    // Both the quality inspector and the owner can require an earlier stop.
    s.checks.push({authority:'Qualitätsaudit',due:s.month+1})
    const audit=risk().reason
    s.checks=[]
    setLocalCare(s,saw,false)
    const manual=[risk().reason,visit()]
    setLocalCare(s,saw,true)
    s.money=SERVICE_COST-1
    const broke=risk().reason
    saw.health=0
    const fault=risk().kind

    // A mechanic only speeds up the work. The routine can start without one.
    s.money=SERVICE_COST
    saw.health=19.99
    s.nextCheck=0
    tick(s)
    ;[...before,audit,...manual,broke,fault,saw.service>0,saw.mechanic,s.money,!!risk()]
  `)
  assert.deepEqual([...result],['risk','Wartung < 20 %',false,'Wartung nötig','Wartung nötig',true,
    'Wartung nötig','repair',true,undefined,0,false])
})

test('a real pack vacancy is checked against the named reserve and the whole roster a second time',()=>{
  const results=model(`
    const s=startShift()
    tick(s)
    s.workers[4].sick=2
    s.applicants[0].job='Lager'
    hire(s,0)
    roster(s,mapOf(s))
    const c={id:'pack',kind:'busy',stage:'pack',target:'pack',point:[9,7],capacity:{feed:36,pack:18,cart:32,lift:40}}
    const offer=()=>remedyOffers(s,c).find(x=>x.key==='assign')
    const quiet=!offer()?.person
    s.waiting=5
    const posts=[...s.posts]
    const t=remedyTicket(s,c,offer())
    const {person,table,stars}=t.item
    const skill=practiceLevel(person,jobPractice(s,person,'Verpackung'))
    person.training={until:2}
    const stale=enactRemedy(s,c,t)
    delete person.training
    const same=s.posts.every((serial,i)=>serial===posts[i])
    const done=enactRemedy(s,c,t)
    ;[quiet,stars===skill,table,stale,same,done,employee(s,4)?.serial===person.serial,
      posts.every((n,i)=>n==null||s.posts[i]===n)]
  `)
  assert.deepEqual([...results],[true,true,4,false,true,true,true,true])
})

test('one affordable basket survives a supplier change and savings are earned only at the receiving dock',()=>{
  const result=model(`
    let s=startShift()
    Object.assign(s,{autoBuy:false,purchase:null,lastReceipt:0,vendor:2,money:100})
    s.stock[0]=42
    s.feeder.qty=21
    s.available[0]=300
    const q=materialQuotes(s,0)
    const costs=q.rows.map(x=>x.cost)
    const mode=s.productionMode
    s.network.upgrades.push(jitTech)
    s.productionMode='jit'
    const jit=!!materialQuotes(s,0)
    s.stock[0]=6
    const batches=[2,0,1,2].map(k=>{chooseVendor(s,k);return materialQuotes(s,0)?.qty})
    s.stock[0]=42
    s.productionMode=mode
    s.network.upgrades.pop()
    chooseVendor(s,0)
    const next=materialQuotes(s,0).qty
    orderMaterials(s,next)
    const before=[!!s.supplySaving,s.purchasesLearned||0,!!materialQuotes(s,0)]
    s=deserialize(serialize(s))
    for(let i=0;i<1300&&!s.supplySaving;i++) tick(s)
    const saving=s.supplySaving
    s=deserialize(serialize(s))
    tick(s)
    ;[q.qty,next,...costs,q.rows[2].usable,jit,...batches,...before,saving.other-saving.cost,s.purchasesLearned]
  `)
  assert.deepEqual([...result],[72,72,90,98,108,false,false,6,6,6,6,false,0,false,8,1])
})

test('a witness at the same crossing must see separate encounters and subsequent traffic after actual construction',()=>{
  const result=model(`
    let s=startShift()
    tick(s)
    const w=employee(s,8)
    const visit=y=>{Object.assign(w.agent,{x:5,y,dx:0,dy:0,frac:0});crossing(s)}
    visit(10)
    visit(10)
    const first=!!crossingPlan(s)
    visit(4)
    visit(10)
    s=deserialize(serialize(s))
    const r=s.crossingLog[0]
    const money=s.money
    s.crossingLog.unshift({...r,x:10})
    const spots=Array.from({length:3},()=>crossingPlan(s)?.spot.x)
    s.crossingLog.shift()
    const plan=crossingPlan(s)
    const topic=briefingTopics(s).find(t=>t.kind==='crossing')
    s.checks.push({authority:'Gewerbeaufsicht',due:1})
    const audited=!!crossingPlan(s)
    s.checks.pop()
    startCrossingCheck(s,{added:[{type:'fence',x:9,y:9}],duration:6})
    const remote=!!r.before
    startCrossingCheck(s,{added:plan.cells,duration:6})
    function pass() {
      crossingPass(s,{x:1,y:10.5})
      crossingPass(s,{x:5.5,y:10.5})
    }
    pass()
    pass()
    s.time+=7
    observeCrossings(s)
    const early=!!s.lastCrossingCheck
    pass()
    pass()
    observeCrossings(s)
    const after=s.lastCrossingCheck
    ;[first,spots[0]===spots[1]&&spots[1]===spots[2],plan.cost,money===s.money,topic.fence.spot===r,
      audited,remote,early,after.before.hits,after.after.traffic,after.after.hits]
  `)
  assert.deepEqual([...result],[false,true,9,true,true,false,false,false,2,2,0])
})

test('a private useful discovery needs finance and a grant before the first matching customer shipment',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    const key='p0'
    const c=patentOffice(s).cases[key]={created:0,research:true}
    const data=serialize(s)
    const price=patentUse(s,key).cost
    const same=serialize(s)===data
    s.money=price
    const poor=!!patentUse(s,key)
    s.money=10000
    changeLawyers(s,1)
    const saved=price-patentUse(s,key).cost
    filePatent(s,key)
    const pending=!!patentUse(s,key)
    recordExclusiveDelivery(s,s.job)
    s.month+=patentReview
    recordExclusiveDelivery(s,{...s.job,internal:true})
    recordExclusiveDelivery(s,{...s.job,product:1})
    const early=!!c.firstDelivery
    recordExclusiveDelivery(s,s.job)
    recordExclusiveDelivery(s,{...s.job,qty:12})
    const first=c.firstDelivery
    s.month+=patentTerm
    ;[same,poor,saved,pending,early,first.month,first.qty===s.job.qty,patentActive(s,key)]
  `)
  assert.deepEqual([...result],[true,false,46,false,false,12,true,false])
})
