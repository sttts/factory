'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.skills.push(1)
  s.money=5000
  s.stock[1]=100
  s.talks=false
  const build=parallelPlan(s,1)
  if(!orderRemodel(s,build.plan)) throw Error('build')
  selectOrder(s,{...marketLot(s,0),qty:18})
  selectOrder(s,{...marketLot(s,1),qty:18})
  const advance=days=>{for(let i=0;i<days*10;i++) tick(s,.1,false)}
`

test('only commissioning a genuinely unstaffed line posts a job, once and without hiring',()=>{
  for(const mode of ['needed','advertised','letter','training','covered','transfer']) {
    const result=model(`
      const mode='${mode}'
      const s=startShift(null,0,112350)
      arrangeWorkshop(s,0)
      s.money=5000
      s.skills.push(1)
      for(const w of s.workers) if(department(w)==='Verpackung') {
        if(mode==='training') w.training=1
        else if(mode!=='covered') assignScope(s,w,{lines:[0]})
      }
      roster(s,mapOf(s))
      for(const w of s.applicants) w.job='Lager'
      if(mode==='advertised') advertiseJob(s,'Verpackung')
      if(mode==='letter') s.applicants[0].job='Verpackung'
      const before=serialize(s)
      const preview=plannedCrew(s,1)
      let plan=parallelPlan(s,1).plan
      const {cost}=reviewRemodel(plan)
      const unchanged=serialize(s)===before
      if(mode==='transfer') {
        assignScope(s,s.workers[3],null)
        if(orderRemodel(s,plan)||s.jobAds?.length) throw Error('stale plan')
        plan=parallelPlan(s,1).plan
      }
      const n=s.workers.length,cash=s.money
      if(!orderRemodel(s,plan)) throw Error('cannot confirm '+mode)
      const restored=deserialize(serialize(s))
      const worker=operatorSlot(restored,lineBench(restored,1),restored.lines[0]).worker
      ;[unchanged,preview.crew[2],preview.crew[1]==null,preview.wages,
        restored.jobAds||[],restored.workers.length===n,restored.money===cash-cost,worker?.training||0]
    `)
    const [unchanged,driver,missing,wages,ads,headcount,cash,training]=result
    assert.ok(unchanged&&headcount&&cash,mode)
    assert.equal(driver,2,mode)
    assert.equal(missing,!['covered','training'].includes(mode),mode)
    assert.equal(wages>0,missing,mode)
    assert.deepEqual(Array.from(ads),['needed','advertised'].includes(mode)?['Verpackung']:[],mode)
    assert.equal(training,mode==='training'?1:0,mode)
  }
})

test('one handler takes the same cart to the other line and back, including an older save mid-trip',()=>{
  const result=model(workshop+`
    let pickup=false,restored=false,back=false,returned=false
    for(let i=0;i<3200&&!returned;i++) {
      tick(s,.1,false)
      const w=employee(s,2),a=w.agent,l=s.lines[0]
      if(personalCart(w)) {
        if(a.cargo!=='trolley'||s.cart.load||s.cart.next) throw Error('missing or duplicate cart')
        const [x,y]=cartPoint(s)
        if(x!==a.x+a.dx*a.frac+.5||y!==a.y+a.dy*a.frac+.5) throw Error('map focus left the driver')
        pickup||=w.lineId===1&&!l.transit
        if(!restored&&l.transit&&a.frac) {
          a.cargo='goods'
          delete a.cartBack
          const copy=deserialize(serialize(s)),driver=employee(copy,2)
          restored=driver.agent.cargo==='trolley'&&copy.lines[0].transit===l.transit&&
            driver.agent.cartBack===(a.dx+a.dy<0)&&cartPoint(copy)[0]===x
          s=copy
        }
        back||=restored&&!w.lineId&&a.activity==='board'&&!l.transit
      } else if(back&&!a) returned=true
    }
    ;[pickup,restored,back,returned]
  `)
  assert.deepEqual([...result],[true,true,true,true])
})

test('a second handler brings an independent trolley without a construction charge or a forklift change',()=>{
  const result=model(workshop+`
    // Two half-load calls overlap even on the short workshop route.
    changeControl(s,null,'loads','half')
    const money=s.money,items=s.objects.length
    Object.assign(s.applicants[0],{job:'Transport',trait:0})
    if(!hire(s,0)) throw Error('hire')
    const free=s.money===money&&s.objects.length===items
    const driver=s.workers.at(-1)
    let simultaneous=false,loaded=false
    for(let i=0;i<2800&&s.lines[0].done<18;i++) {
      tick(s,.1,false)
      const l=s.lines[0]
      if(!personalCart(driver)) continue
      if(driver.agent.cargo!=='trolley'||personalCart(employee(s,7))) throw Error('wrong vehicle')
      simultaneous||=!!s.cart.load&&!!driver.agent.frac&&employee(s,2).serial!==driver.serial
      loaded||=l.crew[2]===driver.serial&&l.transit>0&&driver.agent.frac>0
    }
    ;[free,simultaneous,loaded,s.lines[0].done,s.stock[1]]
  `)
  assert.deepEqual([...result],[true,true,true,18,82])
})

test('a waiting can lot leaves the side gate free for tools, with one payroll and no authority to sell again',()=>{
  const flags=model(workshop+`
    const [cans,tools]=s.orderQueue
    const plan=scheduleOrders(s)
    const choice=plan.get(tools)
    const wages=payroll(s)
    const parallel=choice.track===1&&choice.investment===0&&choice.start<plan.get(s.job).load&&plan.get(cans).issue==='Material fehlt'
    const sign=tools.lotId
    advance(20)
    const l=s.lines[0]
    const entries=orderEntries(s)
    const active=l.lotId===sign&&l.since===tools.since&&l.due===tools.due&&l.rate===tools.price&&
      s.orderQueue.length===1&&s.orderQueue[0]===cans&&entries.filter(e=>e.stage==='active').length===2
    const book=orderSummary(s,entries)
    const trade=l.crew.every((serial,i)=>lineJobs[i]===department(s.workers.find(w=>w.serial===serial)))
    const before=s.workers.length
    let hauling=false,main=false,shared=false
    for(let i=0;i<3700;i++) {
      tick(s,.1,false)
      const w=s.workers[2]
      hauling||=w.lineId===1&&!!s.lines[0].transit
      main||=!w.lineId&&!!s.cart.load
      if(w.lineId&&s.cart.next) throw Error('driver moving both loads')
      if(i===550) {
        shared=!!s.delivered&&s.lines[0].remaining>0
        s=deserialize(serialize(s))
      }
    }
    const bills=s.settlements.rows.filter(r=>r.lotId===sign)
    ;[parallel,active,trade,book.detail==='2 aktiv · 1 vorgemerkt',hauling,main,shared,before===s.workers.length,
      payroll(s)===wages,s.lines[0].done===18&&s.lines[0].state==='Kein Auftrag',bills.length===1&&bills[0].qty===18,
      s.stock[1]===82,s.job.lotId===cans.lotId,!!s.workers[2].activityDays?.length]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('fixed selection excludes future lines, while a product assignment follows the recipe across reload',()=>{
  const result=model(workshop+`
    const w=s.workers[2]
    const only={lines:[0,1]}
    if(assignScope(s,w,{lines:[]})||assignScope(s,w,{lines:[1,1]})||assignScope(s,w,{lines:[8]})) throw Error('invalid scope')
    assignScope(s,w,only)
    const fixed=coversLine(w,1,1)&&coversLine(w,0,0)&&!coversLine(w,2,1)
    assignScope(s,w,{product:1})
    s=deserialize(serialize(s))
    const after=s.workers[2]
    const follows=coversLine(after,2,1)&&coversLine(after,0,1)&&!coversLine(after,1,0)
    advance(20)
    const isolated=s.posts[2]==null&&s.lines[0].crew[2]===after.serial
    assignScope(s,after,null)
    advance(8)
    ;[fixed,follows,isolated,s.posts[2]===after.serial,coversLine(after,3,9)]
  `)
  assert.ok(result.every(Boolean),JSON.stringify(result))
})

test('a loaded driver changes scope once, after delivery, even if saved on the way',()=>{
  const flags=model(workshop+`
    for(let i=0;i<2600&&!s.lines[0].transit;i++) tick(s,.1,false)
    const driver=s.workers[2],before=s.lines[0].transit
    if(!before||!assignScope(s,driver,{lines:[0]})) throw Error('expected driver with load')
    const deferred=!driver.assignment&&driver.pendingScope.lines[0]===0
    s=deserialize(serialize(s))
    const line=s.lines[0],karl=s.workers[2]
    for(let i=0;i<180&&!karl.assignment;i++) tick(s,.1,false)
    advance(1)
    ;[deferred,!line.transit,line.packed+line.done>=before,karl.assignment?.lines[0]===0,
      !karl.pendingScope,missingLineJob(line)==='Transport',!karl.lineId]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('reserving a waiting order does not rebuild the lot, move a running job or bypass machine compatibility',()=>{
  const result=model(workshop+`
    const [cans,tools]=s.orderQueue
    const before=JSON.stringify(tools)
    const reject=!assignOrderLine(s,cans,1)&&!assignOrderLine(s,tools,0)&&!assignOrderLine(s,s.job,1)
    const ok=assignOrderLine(s,tools,1)
    s=deserialize(serialize(s))
    const kept=s.orderQueue[1]
    const reserved=kept.routeLine===1
    assignOrderLine(s,kept,null)
    const same=JSON.stringify(kept)===before
    assignOrderLine(s,kept,1)
    advance(25)
    ;[reject,ok,reserved,same,!assignOrderLine(s,kept,0),s.lines[0].lotId===tools.lotId]
  `)
  assert.ok(result.every(Boolean),JSON.stringify(result))
})

test('a plant transfer keeps the trade, pay and skills and ownership loss returns the same worker',()=>{
  const flags=model(workshop+`
    const w=s.workers[2]
    const wages=payroll(s),p=plantAt(s,1)
    if(assignScope(s,w,null,p.id)) throw Error('unowned plant')
    p.owned=true
    assignScope(s,w,{product:0})
    assignScope(s,w,null,p.id)
    advance(1)
    s=deserialize(serialize(s))
    const k=s.workers[2],dest=plantAt(s,1)
    const away=!k.onDuty&&!k.agent&&!k.assignment&&s.posts[2]==null&&k.plantId===dest.id
    const effect=plantStaffFactor(s,dest)===1.05
    dest.owned=false
    advance(1)
    ;[away,effect,k.ability===w.ability,k.job===w.job,wages===payroll(s),s.posts[2]===k.serial,!k.plantId]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('one mechanic only improves service at the assigned machine',()=>{
  const result=model(workshop+`
    s.applicants[0].job='Instandhaltung'
    hire(s,0)
    advance(21)
    const w=s.workers.at(-1),line=s.lines[0],main=s.presses[0]
    lineMachine(s,1).health=main.health=51
    assignScope(s,w,{lines:[1]})
    service(s,main)
    service(s,line)
    const [x,y]=maintenancePoint(s,line)
    w.agent={task:'Wartet die Presse',x,y,targetX:x,targetY:y}
    ;[main.mechanic===undefined,line.mechanic===w.serial,serviceRate(s,main),serviceRate(s,line)]
  `)
  assert.deepEqual([...result],[true,true,1,1.9])
})

test('changing tooling rechecks a product specialist before the next batch without waiting for a shift change',()=>{
  const flags=model(`
    const s=startShift()
    s.money=1000
    s.skills.push(14)
    s.autoOrder=false
    addBuilding(s,footprint('press',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    commission(s,s.objects[0])
    const l=s.lines[0]
    assignScope(s,s.workers[2],{product:0})
    for(let i=0;i<800&&l.buildUntil>s.time;i++) tick(s)
    const shared=l.crew[2]===2
    l.nextProduct=14
    tick(s)
    const paused=l.crew[2]===null&&l.state==='Personal fehlt'
    l.nextProduct=0
    tick(s)
    ;[shared,paused,l.crew[2]===2,l.remaining===0]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})
