'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a same-size staff change replaces the indexed warehouse keeper',()=>{
  const flags=model(`
    const s=startShift()
    const old=regular(s,5),size=s.workers.length
    s.month=480
    s.time=s.month*MONTH
    s.replacement=true
    for(const w of s.workers) if(w!==old) w.joined=s.month
    labourMonth(s)
    assignPosts(s)
    const keeper=regular(s,5)
    ;[s.workers.length===size,!workerBySerial(s,old.serial),!!keeper&&keeper!==old,keeper?.job]
  `)
  assert.deepEqual([...flags],[true,true,true,'Lager'])
})

test('imported duplicate staff numbers keep the first posted worker and count both trades',()=>{
  const flags=model(`
    const s=startShift()
    s.workers[0].job='Forschung'
    s.workers.push({...s.workers[5],name:'Frieda Marx',job:'Fertigung'})
    const copy=deserialize(serialize(s))
    ;[regular(copy,5)===copy.workers[5],regular(copy,5).job,openTrade(copy)]
  `)
  assert.deepEqual([...flags],[true,'Lager',undefined])
})

// Use real shifts and paths. Every condition after a reload reads the newly deserialized worker.
const setup=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.talks=false
  const advance=days=>{
    for(let i=0;i<Math.round(days*secondsPerDay/step);i++) tick(s,step/secondsPerDay,true)
  }
  function recruit(job='Fertigung') {
    if(!s.applicants.length) s.applicants.push(candidate(s))
    Object.assign(s.applicants[0],{job,trait:3,ability:2,wage:3})
    if(!hire(s,0)) throw Error('recruitment')
    return s.workers.at(-1)
  }
  const check=(v,msg)=>{if(!v) throw Error(msg)}
  const reload=()=>{s=deserialize(serialize(s))}
  const workSamples=w=>w?.activityDays?.reduce((sum,[,work])=>sum+work,0)||0
`
test('staffing shows the last 30 completed days across month boundaries and reloads',()=>{
  model(setup+`
    s.workers[0].activityLog={month:0,work:120,walk:10,wait:2}
    reload()
    let w=s.workers[0]
    check(!shiftHistory(s,w).days,'monthly totals were treated as daily observations')
    const clock=time=>{s.time=time;s.month=Math.floor(time/MONTH)}
    const sample=(time,working)=>{
      clock(time)
      w.post=0
      s.presses[0].state=working?'Läuft':'Material fehlt'
      sampleShift(s,[w])
    }
    const equals=(days,work,wait)=>{
      const h=shiftHistory(s,w)
      check(h.days===days&&h.work===work&&h.walk===0&&h.wait===wait,JSON.stringify(h))
    }

    sample(0,true)
    equals(0,0,0)
    for(let i=1;i<30;i++) sample(i,true)
    sample(30.25,false)
    equals(30,30,0)
    sample(30.75,false)
    equals(30,30,0)
    reload()
    w=s.workers[0]
    equals(30,30,0)
    sample(31,true)
    equals(30,29,2)
    check(w.activityDays[0][0]===1&&w.activityDays.length===31,'history did not prune the oldest day')
    clock(70)
    equals(0,0,0)
    sample(70,false)
    check(w.activityDays.length===1,'expired observations were retained on return to work')
    equals(0,0,0)
  `)
})

test('the regular smoker keeps her post while the floater actually walks, works and hands back after reload',()=>{
  model(setup+`
    recruit()
    advance(42.6)
    const phase=s.presses[0].phase
    check(s.posts[0]===0&&employee(s,0).serial===9,'normal assignment')
    check(!atStation(s.workers[9].agent)&&!s.operators[0],'started during walk')
    advance(.2)
    check(s.presses[0].phase===phase,'ghost operation')
    advance(1)
    check(atWork(employee(s,0),'press')&&s.operators[0]&&s.presses[0].phase!==phase,'no cover')
    const pos=JSON.stringify(s.workers[9].agent)
    reload()
    check(employee(s,0).serial===9&&operatorSlot(s,s.presses[0]).worker.serial===9,'paused inspection')
    check(JSON.stringify(s.workers[9].agent)===pos,'position changed')
    advance(.4)
    check(employee(s,0).serial===9&&atWork(employee(s,0),'press'),'cover lost')
    advance(7)
    check(employee(s,0).serial===9&&!atStation(s.workers[0].agent),'left during walk back')
    advance(5)
    check(employee(s,0).serial===0&&atWork(s.workers[0],'press')&&!atWork(s.workers[9],'press'),'return')
  `)
})

test('sickness, injury and training release one real operator and never start a second chain',()=>{
  for(const kind of ['sick','injured','course']) model(setup+`
    recruit()
    advance(5)
    const w=s.workers[0]
    if('${kind}'==='course') train(s,w)
    else if('${kind}'==='injured') workplaceAccident(s,'Verbrennung',w)
    else {w.sick=1;s.revision++}
    advance(.05)
    check(!s.operators[0]&&!atStation(employee(s,0).agent),'teleport')
    advance(12)
    check(employee(s,0).serial===9&&atWork(employee(s,0),'press')&&!w.agent,'no actual relief')
    reload()
    advance(1)
    check(employee(s,0).serial===9,'saved cover')
    recruit()
    s.workers[9].breakEnd=s.time+3
    advance(1)
    check(!s.operators[0]&&employee(s,0).serial===9,'cover chain')
    if('${kind}'==='injured') {
      const care=s.accidentCare.find(c=>c.id===s.workers[0].accidentCareId)
      check(care.treatedAt<care.returnAt,'recovery clock')
      advance(care.returnAt-s.time-.1)
      check(s.workers[0].sick&&employee(s,0).serial===9,'relief ended before recovery')
      advance(.2)
      check(!s.workers[0].sick,'sick leave outlasted recovery')
      advance(20)
    } else advance(20)
    check(employee(s,0).serial===0&&atWork(employee(s,0),'press'),'regular did not return after ${kind}')
  `)
})

test('a live upstream station is never pulled away, even if its operator is first on the payroll',()=>{
  for(const product of [1,9,16]) for(const extra of [false,true]) model(setup+`
    s=startShift(null,${product},112350)
    if(${extra}) recruit()
    advance(3)
    const machines=s.objects.filter(o=>departments[o.type])
    const owners=machines.map(o=>o.operator)
    train(s,s.workers[0])
    advance(3)
    check(machines.every((o,i)=>o.operator===owners[i]),'upstream vacancy')
    check(s.posts[0]===(${extra}?s.workers.at(-1).serial:null),'wrong substitute')
  `)
})

test('scope, trade, a simultaneous absence and an unreachable workplace all exclude the floater',()=>{
  for(const restriction of ['scope','trade','course','plant','wall']) model(setup+`
    const w=recruit('${restriction}'==='trade'?'Lager':'Fertigung')
    advance(5)
    if('${restriction}'==='scope') {s.skills.push(1);assignScope(s,w,{product:1})}
    if('${restriction}'==='course') train(s,w)
    if('${restriction}'==='plant') {plantAt(s,1).owned=true;assignScope(s,w,null,1)}
    if('${restriction}'==='wall') {
      const m=mapOf(s)
      for(const [x,y] of cardinal) m.costs[cell(3+x,4+y)]=0
      m.flows.clear()
    }
    s.workers[0].breakEnd=s.time+8
    advance(1)
    check(!s.operators[0]&&employee(s,0).serial===0,'ineligible cover')
  `)
})

test('a machinist adds only half a packing helper, at the table, until regular cover calls',()=>{
  model(setup+`
    legacyPickup(s)
    const helper=recruit()
    advance(5)
    s.waiting=bufferLimit(s,'pack')
    advance(.4)
    check(!atWork(helper,'assist')&&packingContribution(s,true)===2,'remote help')
    for(let i=0;i<80&&!atWork(helper,'assist');i++) advance(.1)
    check(atWork(helper,'assist')&&packingContribution(s,true)===2.225,'extra packing')
    check(employee(s,3).serial===3&&employee(s,4).serial===4,'displaced packer')
    reload()
    advance(.35)
    check(packingContribution(s,true)===2.225,'saved help')
    s.workers[0].breakEnd=s.time+10
    advance(.6)
    check(employee(s,0).serial===9&&!atWork(s.workers[9],'assist')&&packingContribution(s,true)===2,'still helping')
    advance(5)
    check(atWork(employee(s,0),'press'),'failed to reach press')
  `)
})

test('parallel staffing stays local, including an unrestricted absence and a fixed reserve on line one',()=>{
  for(const reason of ['course','break']) model(setup+`
    s.money=5000
    const press=installBuilding(s,footprint(parallelTool(s,0),8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,bench,0)) throw Error('commission')
    hireLineCrew(s)
    const spare=recruit()
    assignScope(s,spare,{lines:[1]})
    assignScope(s,s.workers[9],{lines:[1]})
    startSideOrder(s,s.lines[0],{...marketLot(s,0),qty:48})
    advance(7)
    const regular=s.workers.find(w=>w.serial===s.lines[0].crew[0])
    const id=regular===spare?9:spare.serial
    check(regular.serial>=9,'no dedicated crew')
    s.workers[0].sick=1
    s.revision++
    if('${reason}'==='course') train(s,regular)
    else regular.breakEnd=s.time+20
    advance(8)
    reload()
    advance(.5)
    const line=s.lines[0],o=lineMachine(s,line.id)
    const who=stationAssignment(s,o,line).worker
    check(!employee(s,0)&&employee(s,1).serial===1,'wrong line')
    check(who?.serial===id&&atWork(who,'work'),'line cover')
    check(who.agent.x===line.points[0][0]&&who.agent.y===line.points[0][1],'wrong station')
    if('${reason}'==='break') {
      const work=workSamples(who)
      for(let i=0;i<80&&workSamples(who)===work;i++) advance(.1)
      check(workSamples(who)>work,'productive relief counted as waiting')
    }
    advance(19)
    check(employee(s,0).serial===0&&stationAssignment(s,o,line).worker.serial===regular.serial,'line return')
  `)
})

test('no spare means no cover and a packing assistant cannot operate an unstaffed table',()=>{
  const flags=model(setup+`
    advance(44)
    const noHelp=employee(s,0).serial===0&&!s.operators[0]
    recruit()
    s.workers[3].sick=s.workers[4].sick=1
    s.revision++
    s.waiting=8
    advance(6)
    ;[noHelp,packingContribution(s,true),atWork(s.workers.at(-1),'assist')]
  `)
  assert.deepEqual([...flags],[true,0,false])
})

test('warehouse and dispatch substitutes do not join the conversation or abandon a delivery after reload',()=>{
  model(setup+`
    legacyPickup(s)
    s.talks=true
    recruit('Lager')
    recruit('Versand')
    advance(13)
    for(const i of [5,6]) {
      check(regular(s,i).agent.activity==='talk','conversation interrupted')
      check(employee(s,i).serial===i+4,'absent worker doing two jobs')
    }
    check(s.restock&&employee(s,5).agent.cargo==='material','no delivery')
    reload()
    check(employee(s,5).serial===9&&s.restock,'lost the carrier')
    s.talks=false
    advance(.6)
    check(employee(s,5).serial===9&&employee(s,6).serial===6,'abandoned a loaded trip')
    advance(6)
    check(!s.restock&&employee(s,5).serial===5&&!s.workers[9].agent.cargo,'no handover')
  `)
})

test('a fresh sick note only calls an available floater and rechecks after their own break',()=>{
  for(const other of [false,true]) model(setup+`
    const first=recruit()
    if(${other}) recruit()
    advance(6)
    first.breakEnd=s.time+6
    advance(1)
    s.workers[0].sick=1
    s.revision++
    advance(.6)
    check(employee(s,0)?.serial===(${other}?10:undefined),'called the smoker')
    reload()
    advance(12)
    check(employee(s,0)?.serial===(${other}?10:9)&&atWork(employee(s,0),'press'),'missed return')
  `)
})

test('a later absence at the first press cannot pull a substitute off the second one',()=>{
  for(const reason of ['break','sick']) model(setup+`
    recruit()
    advance(5)
    s.workers[1].breakEnd=s.time+21
    advance(7)
    check(atWork(employee(s,1),'press')&&employee(s,1).serial===9,'no cover on second press')
    if('${reason}'==='sick') {s.workers[0].sick=1;s.revision++}
    else s.workers[0].breakEnd=s.time+18
    advance(1)
    reload()
    advance(3)
    check(employee(s,1)?.serial===9&&s.operators[1]&&!s.operators[0],'pulled away')
    advance(13)
    check(!s.operators[1]||atWork(employee(s,1),'press'),'worked before arrival')
    advance(1)
    check(employee(s,1)?.serial===1&&s.operators[1],'no handback')
    if('${reason}'==='sick') check(employee(s,0)?.serial===9,'idle despite vacancy')
  `)
})

test('a real packer course creates temporary help without retraining the machinist or paying a different wage',()=>{
  model(setup+`
    const helper=recruit()
    advance(5)
    train(s,s.workers[4])
    advance(24.85)
    check(!employee(s,4)&&atWork(employee(s,3),'pack'),'assistant filled a skilled vacancy')
    check(atWork(helper,'assist')&&packingContribution(s,true)===1.225,'real backlog not helped')
    check(cell(helper.agent.x,helper.agent.y)!==cell(...deliveryPoint(s)),'blocked delivery')
    reload()
    advance(2)
    const w=s.workers[9]
    check(w.job==='Fertigung'&&department(w)==='Fertigung'&&w.ability===2&&w.wage===3,'permanent change')
    check(!w.practice?.Verpackung&&w.practice?.Fertigung?.months===1,'wrong profession credited')
    advance(15)
    check(atWork(w,'press')&&employee(s,0)===w,'packing delayed break cover')
  `)
})

test('overlapping lots use the product at each workplace when selecting substitutes',()=>{
  model(setup+`
    s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    buildDoor(s,6)
    s.skills.push(2)
    s.autoOrder=false
    s.money=8000
    s.stock[2]+=80
    selectOrder(s,{...marketLot(s,2),qty:24,routeLine:0})
    for(let i=0;i<42000&&!s.runout;i++) tick(s,step/secondsPerDay,true)
    for(const job of ['Verpackung','Fertigung']) for(const product of [0,2]) assignScope(s,recruit(job),{product})
    s.workers[1].breakEnd=s.workers[3].breakEnd=s.time+21
    advance(5)
    reload()
    check(s.runout?.product===0&&s.product===2,'no overlap')
    check(employee(s,1).assignment.product===2&&employee(s,3).assignment.product===0,'used the wrong product')
    check(employee(s,3).agent.task===products[0].name+' verpacken','wrong label')
    advance(11)
    reload()
    check(!s.runout&&employee(s,3).assignment.product===2&&employee(s,1).assignment.product===2,'stale product')
    check(employee(s,3).agent.task===products[2].name+' verpacken','stale label')
  `)
})

test('hiring during a course starts at the entrance and a reload keeps the remaining walk',()=>{
  for(const post of [0,2,3,5,6,7,8]) model(setup+`
    const post=${post}
    advance(3)
    train(s,s.workers[post])
    advance(1)
    check(!employee(s,post),'unexpected substitute')
    const w=recruit(duties[post]),phase=s.presses[0].phase
    advance(.05)
    const a=employee(s,post).agent
    check(a&&a.y===13&&!atStation(a),'skipped entrance '+post)
    if(!post) check(!s.operators[0]&&phase===s.presses[0].phase,'instant production')
    reload()
    check(employee(s,post).agent?.y===13,'skipped walk after reload')
    advance(14)
    const worker=employee(s,post)
    check(worker.serial===w.serial,'assignment lost')
    check([2,7].includes(post)?!worker.agent:atStation(worker.agent),'never arrived '+post)
  `)
})

test('the saw respects the product scope and credits working time to the substitute across a reload',()=>{
  for(const reason of ['course','break','sick']) for(const product of [9,10]) model(setup+`
    s=startShift(null,9,112350)
    legacyPickup(s)
    arrangeWorkshop(s,0)
    s.talks=false
    s.skills.push(10)
    const w=recruit()
    check(assignScope(s,w,{product:${product}}),'scope')
    advance(18)
    const saw=()=>s.objects.find(o=>o.type==='saw')
    const operator=()=>onPost(s,s.workers.find(a=>a.serial===saw().operator))
    const owner=operator()
    if('${reason}'==='course') train(s,owner)
    else if('${reason}'==='sick') {owner.sick=1;s.revision++}
    else owner.breakEnd=s.time+15
    advance(6)
    const snapshot=serialize(s)
    advance(4)
    const continuous=JSON.stringify(w.activityDays)
    s=deserialize(snapshot)
    check((operator()?.serial===w.serial)===${product===9},'wrong scope')
    const work=workSamples(operator())
    advance(4)
    if(${product===9}) {
      check(atWork(operator(),'work'),'operator not at saw')
      check(workSamples(operator())>work,'saw work counted as waiting')
      check(JSON.stringify(operator().activityDays)===continuous,'lost work sample on reload')
    }
    advance(15)
    check(operator()?.serial===owner.serial,'no return')
  `)
})

test('the extra table keeps its operator when reloading during a regular packer break',()=>{
  model(setup+`
    const w=recruit('Verpackung')
    addBuilding(s,{...footprint('bench',8,7,0),relief:true})
    advance(23.3)
    s.workers[3].breakEnd=s.time+6
    advance(.8)
    for(let i=0;i<2;i++) {
      if(i) reload()
      check(employee(s,3)===s.workers[3],'table operator wrongly covering')
      check(reliefOperator(s,s.objects.find(reliefTable))?.worker.serial===w.serial,'lost extra table')
    }
  `)
})

test('a running extra table is never stripped of its packer for a long absence',()=>{
  for(const spare of [false,true]) model(setup+`
    const w=recruit('Verpackung')
    addBuilding(s,{...footprint('bench',8,7,0),relief:true})
    if(${spare}) recruit('Verpackung')
    advance(8)
    s.waiting=bufferLimit(s,'pack')
    for(let i=0;i<200&&!atWork(w,'assist');i++) advance(.1)
    check(atWork(w,'assist')&&s.waiting,'table not running')
    train(s,s.workers[3])
    advance(.5)
    reload()
    advance(.4)
    check(reliefOperator(s,s.objects.find(reliefTable))?.worker.serial===w.serial,'stripped extra table')
    check(employee(s,3)?.serial===${spare?10:undefined},'ignored free reserve')
  `)
})

// The last step to the east-gate brake is still useful when Erna starts the long walk back.
test('a nearer substitute finishes the trip from the aisle and hands the machine back in person',()=>{
  for(const saved of [false,true]) model(setup+`
    s=startShift(null,1,112350)
    arrangeWorkshop(s,1)
    s.talks=false
    recruit()
    advance(18)
    const owner=regular(s,0),spare=s.workers.at(-1)
    const place=(w,x,y,targetX,targetY,activity)=>Object.assign(w.agent,
      {x,y,targetX,targetY,activity,dx:0,dy:0,frac:0,wait:0,detour:0})
    place(owner,1,12,1,12,'smoke')
    Object.assign(owner,{breakEnd:s.time,lit:true})
    place(spare,4,5,4,4,'press')
    spare.agent.reliefFor=owner.serial
    s.nextPlan=0
    if(${saved}) reload()
    advance(.05)
    check(employee(s,0)===s.workers.at(-1),'sent away one step before arrival')
    check(!s.operators[0]&&s.workers.at(-1).agent.y===5,'operating en route')
    advance(2)
    check(s.operators[0]&&atWork(s.workers.at(-1),'press')&&!atStation(regular(s,0).agent),'missing cover')
    if(${saved}) reload()
    advance(10)
    check(employee(s,0)===regular(s,0)&&atWork(regular(s,0),'press'),'no handback')
    check(s.workers.at(-1).agent.reliefFor==null&&!atWork(s.workers.at(-1),'press'),'second operator')
  `)
})

test('the east-gate spare walks to a safe standby position before the scheduled break',()=>{
  model(setup+`
    s=startShift(null,1,112350)
    arrangeWorkshop(s,1)
    s.talks=false

    // Keep the spare free. Otherwise Käthe calls them to the stamping machine until day 39.
    s.workers[9].trait=3
    recruit()
    advance(37)
    const m=mapOf(s),spare=s.workers.at(-1)
    const positions=[...stationPoints(s),...cartStops(s),deliveryPoint(s),feederPoint(s),cartonPoint(s)]
    for(const w of s.workers) if(w.department) positions.push(w.department.spot)
    const distance=flow(m,cell(...stationPoint(s,0)))
    const before=spare.agent.distance
    advance(4.9)
    const a=spare.agent,here=cell(a.x,a.y)
    check(a.distance>before&&atWork(spare,'idle')&&distance[here]<=40,'no nearby standby')
    check(!positions.some(p=>cell(...p)===here)&&safeWaitingSpot(a.x,a.y),'blocked workplace')
    check(a.x!==wallX&&!(s.doors.has(a.y)&&Math.abs(a.x-wallX)===1),'blocked door')
    check(employee(s,0)===regular(s,0)&&a.reliefFor==null&&atWork(regular(s,0),'press'),'premature handover')
    reload()
    advance(2.5)
    check(atWork(s.workers.at(-1),'press')&&regular(s,0).agent.activity==='smoke','late relief')
  `)
})

test('a nearer returning operator keeps the last approach, even after reloading the two walks',()=>{
  model(setup+`
    const spare=recruit()
    advance(18)
    const owner=regular(s,0)
    Object.assign(owner.agent,{x:3,y:2,dx:0,dy:1,frac:.5})
    Object.assign(spare.agent,{x:1,y:9,dx:0,dy:-1,frac:.5,activity:'press',targetX:3,targetY:4,reliefFor:owner.serial})
    s.nextPlan=0
    updateSpeed(s)
    reload()
    advance(.05)
    check(employee(s,0)===regular(s,0)&&s.workers.at(-1).agent.reliefFor==null,'longer walk won')
    check(!s.operators[0],'started during return')
    advance(2)
    check(atWork(regular(s,0),'press')&&s.operators[0],'regular blocked on return')
  `)
})

test('standby never displaces a real substitute or anticipates a forbidden or out-of-scope break',()=>{
  for(const reason of ['occupied','scope','ban']) model(setup+`
    s=startShift(null,1,112350)
    arrangeWorkshop(s,1)
    s.talks=false
    const spare=recruit()
    if('${reason}'==='ban') s.smoking='Verbot'
    if('${reason}'==='scope') check(assignScope(s,spare,{product:0}),'scope')
    advance(38.5)
    if('${reason}'==='occupied') check(spare.agent.reliefFor===9&&atWork(spare,'work'),'abandoned the stamping machine')
    else {
      advance(3)
      check(!mapOf(s).duties.get(spare.serial)?.standby,'unexpected standby')
      advance(3)
      check(employee(s,0)===regular(s,0),'ineligible cover')
    }
  `)
})
