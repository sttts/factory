const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a useful tip comes from this worker, and trust improves only after action',()=>{
  const results=model(`
    const s=startShift(),w=s.workers[0],driver=s.workers[2]
    const first=askWorker(s,w,'work')
    const second=askWorker(s,driver,'work')
    for(let i=0;i<5;i++) askWorker(s,w,'idea',first)
    const account=deserialize(serialize(s))
    const worker=account.workers[0]
    const before=rapport(account,worker).trust
    account.presses[0].health=100
    askWorker(account,worker,'work')
    const gain=rapport(account,worker).trust-before
    ;[first.panel,second.voice,w.request.key,!driver.request,gain,!worker.request,w.goodwill===undefined]
  `)
  assert.deepEqual([...results],['press0','quiet','first',true,12,true,true])
})

test('packing remembers a local bottleneck for two months and still reports it after reload',()=>{
  const results=model(`
    let s=startShift(undefined,1,22)
    arrangeWorkshop(s,2)
    for(let i=0;i<60*109;i++) tick(s,step/secondsPerDay)
    const w=s.workers[3],record=askWorker(s,w,'work')
    s=deserialize(serialize(s))
    const loaded=askWorker(s,s.workers[3],'work')
    const advice=askWorker(s,s.workers[3],'idea',loaded)
    s.time+=workerReviewDays
    const expired=askWorker(s,s.workers[3],'work')
    ;[record.floor.ref,record.floor.role,record.voice,JSON.stringify(loaded.floor)===JSON.stringify(record.floor),
      advice.action[1],!expired.floor]
  `)
  assert.deepEqual([...results],['part:join:supply','waiting','past',true,'deskCause:0/part:join:supply/quarter/delivery/1',true])
})

test('calendar memory ages while the factory is in the background, even for an open conversation',()=>{
  const result=model(`
    let s=startShift(undefined,1,22)
    arrangeWorkshop(s,2)
    for(let i=0;i<60*109;i++) tick(s,step/secondsPerDay)
    const first=askWorker(s,s.workers[3],'work'),earlier=s.problemHistory.tick
    const tip=askWorker(s,s.workers[3],'idea',first)
    if(currentWorkerReply(s,s.workers[3],tip)!==tip) throw Error('A valid link must remain available')
    const until=s.time+100
    while(s.time<until) tick(s,.1,false)
    s=deserialize(serialize(s))
    const reply=askWorker(s,s.workers[3],'work')
    const follow=askWorker(s,s.workers[3],'idea',first)
    ;[first.floor.scene.stamp===first.floor.scene.end,earlier===s.problemHistory.tick,
      reply.voice!=='past',!follow.action,follow.text,currentWorkerReply(s,s.workers[3],first).stale,
      currentWorkerReply(s,s.workers[3],tip).stale,!currentWorkerReply(s,s.workers[3],tip).action]
  `)
  assert.deepEqual([...result],[true,true,true,true,'Das hat sich inzwischen erledigt.',true,true,true])
})
test('a live missing input on line one stays on that line and a confirmed delivery changes the advice',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    s.money=5000
    s.autoBuy=false
    s.purchase=null
    s.skills.push(1,2)
    const press=installBuilding(s,footprint(parallelTool(s,2),8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,bench,2)) throw Error('Start line')
    hireLineCrew(s)
    const l=s.lines[0]
    startSideOrder(s,l,{...marketLot(s,2),qty:24})
    for(let i=0;i<60;i++) tick(s,step/secondsPerDay,false)
    l.state='Material fehlt'
    s.stock[2]=0
    const w=s.workers.find(a=>a.serial===l.crew[0])
    w.lineId=l.id
    const first=askWorker(s,w,'work')
    const other=askWorker(s,s.workers[0],'work')
    const before=askWorker(s,w,'idea',first)
    if(!orderMaterials(s,24,2)) throw Error('Order the actual missing material')
    const after=askWorker(s,w,'idea',first)
    ;[first.floor.ref,first.floor.product,other.floor?.ref,before.action[1],after.action[1],after.arrival>0,after.text!==before.text]
  `)
  assert.deepEqual([...result],['stock:2',2,'stock:0','supplyFor:2','supplyFor:2',true,true])
})

test('a warehouse worker and purchasing agree when a paid truck is too late at the press',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,1)
    sharedBreaks(s,false)
    s.smoking='Verbot'
    s.autoBuy=s.autoOrder=s.talks=false
    s.lastReceipt=0
    s.purchase=null
    s.stock[0]=s.feeder.qty=12
    s.job.qty=84
    s.money=1000
    for(const p of s.presses) p.health=100
    if(!orderMaterials(s,72,0)) throw Error('No paid delivery')
    const report=()=>{
      roster(s,mapOf(s))
      const worker=regular(s,5)
      const first=askWorker(s,worker,'work')
      const tip=askWorker(s,worker,'idea',first)
      const supply=materialSchedule(s,orderOutlook(s)).find(r=>r.stock.id===0)
      return [first.floor?.ref,tip.text,tip.action?.[1],supply.slack<0]
    }
    const before=report()
    s=deserialize(serialize(s))
    ;[before,report()]
  `)
  assert.deepEqual(structuredClone(results),Array.from({length:2},()=>[
    'stock:0','Bis zur Ankunft reicht der Vorrat nicht.','supplyFor:0',true]))
})

test('a machinist reports a real raw-material pickup and points to transport coverage',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    s.money=5000
    s.autoBuy=false
    s.purchase=null
    s.skills.push(2)
    const machine=installBuilding(s,footprint(parallelTool(s,2),8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,machine,bench,2)) throw Error('Start line')
    hireLineCrew(s)
    const l=s.lines[0]
    startSideOrder(s,l,{...marketLot(s,2),qty:24})
    s.stock[2]=24
    for(const w of s.workers) if(shiftTrade(w)==='Transport') assignScope(s,w,{lines:[0]})

    let operator
    for(let i=0;i<2000;i++){
      tick(s,step/secondsPerDay,false)
      const w=s.workers.find(a=>a.serial===l.crew[0])
      if(w?.agent?.partTo===l.id&&w.agent.partSlot==='blank') {operator=w;break}
    }
    if(!operator) throw Error('No operator pickup')
    const first=askWorker(s,operator,'work')
    const restored=deserialize(serialize(s))
    const w=restored.workers.find(a=>a.serial===operator.serial)
    const loaded=askWorker(restored,w,'work')
    const outside=askWorker(s,s.workers[0],'work')

    // Keep an open response current when a qualified cart is assigned or this trip ends.
    const driver=restored.workers.find(a=>a.serial!==restored.posts[7]&&shiftTrade(a)==='Transport')
    assignScope(restored,driver,{lines:[1],routes:{1:{machine:1,direction:'after'}}})
    const outputOnly=currentWorkerReply(restored,w,first)
    assignScope(restored,driver,{lines:[1],routes:{1:{machine:1,direction:'before'}}})
    const covered=currentWorkerReply(restored,w,first)
    w.agent.activity='blockedParts'
    const blocked=currentWorkerReply(restored,w,first)
    w.agent.activity='work'
    const ended=currentWorkerReply(restored,w,first)
    ;[first.pickup,...first.facts,first.action[1],loaded.pickup===first.pickup,!outside.pickup,
      outputOnly.advice===first.advice,covered.advice!==first.advice,blocked.action[1],ended.stale,!ended.action]
  `)
  assert.deepEqual([...result],['1/blank','Lackblech','Linie 1','staffFor:Transport',true,true,true,true,'panel:constraints',true,true])
})

test('a late supplier, a truck due at the bay and material waiting to be stored have different advice',()=>{
  const result=model(`
    const s=startShift(null,0,22),id=s.product
    s.purchase=null
    s.autoBuy=false
    s.stock[id]=0
    const mill=activeStations(s)[0]
    mill.state='Material fehlt'
    const fact=()=>workerFloorFact(s,productionDiagnosis(s).ranked.find(r=>r.id==='stock:'+id))
    const absent=fact()
    if(!orderMaterials(s,24,id)) throw Error('Order the missing sheets')
    const ordered=fact()
    s.time=s.purchase.arrives
    const due=fact(),receiving=workerReceiving(s,regular(s,8))
    s.receipt={product:id,qty:24}
    s.purchase=null
    const ramp=fact(),unloading=workerReceiving(s,regular(s,8))
    ;[absent,ordered,due,ramp].map(a=>a.text).length===new Set([absent,ordered,due,ramp].map(a=>a.text)).size&&
      [absent,ordered,due,ramp].every(a=>a.facts[0]===products[id].material)&&
      receiving.text!==unloading.text&&unloading.action[1]==='supplyFor:'+id
  `)
  assert.equal(result,true)
})

test('a purchased component and a raw delivery lead to the relevant supplier section',()=>{
  const result=model(`
    const s=startShift(null,1,112350)
    roster(s,mapOf(s))
    s.network.buyParts=true
    s.purchase={product:1,qty:0,parts:[{type:'join',qty:18}],arrives:s.time+5}
    const operator=regular(s,0),receiver=regular(s,8)
    s.presses[0].state='Wartet auf Lieferung'
    const incoming=workerPartsSupplyAdvice(s,operator)
    s.time=s.purchase.arrives+.5
    const due=workerPartsSupplyAdvice(s,operator)
    const atBay=workerReceiving(s,receiver)
    s.receipt=s.purchase
    s.purchase=null
    s.presses[0].state='Material einlagern'
    const unload=workerPartsSupplyAdvice(s,operator)
    ;[incoming.facts[0],incoming.action[1],atBay.action[1],due.action[1],due.text.includes('noch nicht angenommen'),
      new Set([incoming.text,due.text,unload.text]).size]
  `)
  assert.deepEqual([...result],['Schweißrahmen','supplyParts:1','supplyParts:1','supplyParts:1',true,3])
})

test('a founding cart operator reports the component trip that is blocked, even on line H',()=>{
  const result=model(`
    const s=startShift(null,1,112350),driver=regular(s,2)
    roster(s,mapOf(s))
    driver.agent={...walkerAt(s,[3,4]),activity:'blockedParts',partTo:0,partSlot:'join',partLine:0}
    s.cart.stopped=false
    const parts=workerTraffic(s,driver)
    delete driver.agent
    s.cart.stopped=true
    const cart=workerTraffic(s,driver)
    ;[parts?.facts[0],parts?.action[1],cart?.facts[0],cart?.action[1]]
  `)
  assert.deepEqual([...result],['Abkantbank','focusWorker','Teilewagen','problem:cart'])
})

test('a sick operator gets truthful cover advice and an open link clears when cover reaches the station',()=>{
  const result=model(`
    const s=startShift(null,0,22),owner=regular(s,0)
    owner.sick=1
    const map=mapOf(s)
    map.size=-1
    roster(s,map)
    const open=askWorker(s,owner,'work')
    const station=stationPoint(s,0)
    const helper={...owner,serial:98,sick:0,onDuty:true,post:0,agent:{...walkerAt(s,home),targetX:station[0],targetY:station[1]}}
    s.workers.push(helper)
    s.posts[0]=helper.serial
    const walking=currentWorkerReply(s,owner,open)
    helper.agent={...walkerAt(s,station),targetX:station[0],targetY:station[1]}
    const arrived=currentWorkerReply(s,owner,open)
    ;[open.observation,open.facts[0],open.action[1],walking.text.endsWith('Die Vertretung ist unterwegs.'),arrived.stale,!arrived.action]
  `)
  assert.deepEqual([...result],['absence','Bodenpresse','staffFor:Fertigung',true,true,true])
})

test('an overloaded driver reports two real calls, keeps short spikes quiet and distinguishes a blocked path',()=>{
  const result=model(`
    const s=startShift(null,0,22),w=regular(s,2)
    s.time=40
    roster(s,mapOf(s))
    s.cart.load=6
    w.lineId=1
    w.station=2
    w.mainCall=36
    w.agent=walkerAt(s,[4,5])
    w.activityDays=[[37,10,8,1],[38,6,9,1],[39,8,8,0]]
    const busy=workerOverload(s,w)
    w.mainCall=39
    const spike=workerOverload(s,w)
    w.mainCall=36
    w.agent.wait=2
    const stuck=workerTraffic(s,w)
    ;[busy?.facts,busy?.action[1],!spike,stuck?.action[1],!workerOverload(s,w)]
  `)
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[['Linie 1','Hauptlinie'],'staffFor:Transport',true,'focusWorker',true])
})

test('workplace conditions use real local evidence, and a short pause route does not need a new bench',()=>{
  const result=model(`
    const s=startShift(null,0,22)
    s.time=120
    s.month=4
    const m=mapOf(s)
    roster(s,m)
    const packer=regular(s,3),keeper=regular(s,5),operator=regular(s,0)
    const spot=stationPoint(s,0)
    packer.agent={...walkerAt(s,spot),targetX:spot[0],targetY:spot[1],activity:'pack'}
    keeper.agent=walkerAt(s,stationPoint(s,5))
    operator.agent={...walkerAt(s,spot),targetX:spot[0],targetY:spot[1],activity:'press'}
    s.floorLog={at:problemSecond(s.time),machines:{[shiftKey(s,s.presses[0])]:'wwww'},buffers:{}}
    const noise=workerPackingNoise(s,packer)
    s.floorLog.machines[shiftKey(s,s.presses[0])]='wwwb'
    const quiet=!workerPackingNoise(s,packer)
    s.air={ [cell(...spot)]:[0,sweatLevel+120] }
    const heat=workerClimateAdvice(s,operator)
    s.air[cell(...spot)]=[coughLevel+60,0]
    const fumes=workerClimateAdvice(s,operator)
    const safe=workerSafetyAdvice(s,operator)

    s.meeting={spots:[[15,12],[5,5]],duration:5}
    const distant=workerBreakWalk(s,keeper)
    s.meeting.spots[0]=stationPoint(s,5)
    const close=!workerBreakWalk(s,keeper)
    s.wage=80
    const pay=workerPayAdvice(s,operator)
    ;[noise?.facts[0],quiet,heat?.action[1],fumes?.action[1],safe?.action[1],safe?.advice.includes('Ersthelfer'),
      distant?.action[1],close,pay?.action[1],pay?.facts[0]!==pay?.facts[1]]
  `,['i18n','lang-action-help','floor-review'])
  assert.deepEqual([...result],['Bodenpresse',true,'overlay:Hitze','overlay:Abluft','panel:safety',true,'panel:shift',true,'panel:pay',true])
})

test('an intermediate rack is suggested for proven pickup pressure only when the normal remedy is feasible',()=>{
  const result=model(`
    const s=startShift(null,0,22)
    s.money=1000
    for(const o of s.presses) {o.state='Ausgabe voll';o.buffer=6}
    const cause={kind:'busy',stage:'cart',id:'cart',target:'cart',point:cartPoint(s,.4)}
    const advice=()=>workerFloorTip(s,{active:cause})
    const first=advice()
    s.floorLog={at:problemSecond(s.time),buffers:{cart:{product:s.product,samples:[6,6,6,6]}}}
    const sustained=advice()
    s.money=0
    const funds=advice()
    ;[first.action[1],sustained.action[1],sustained.text.includes('Zwischenlager'),funds.action[1]]
  `)
  assert.deepEqual([...result],['panel:cart','problem:cart',true,'panel:cart'])
})

test('a side-line packer points to the shared dispatch queue for their own boxed goods',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    s.money=5000
    s.skills.push(2)
    const machine=installBuilding(s,footprint(parallelTool(s,2),8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,machine,bench,2)) throw Error('Start line')
    hireLineCrew(s)
    const l=s.lines[0]
    startSideOrder(s,l,{...marketLot(s,2),qty:24})
    roster(s,mapOf(s))
    const packer=s.workers.find(a=>a.serial===l.crew[1])
    packer.lineId=l.id
    l.remaining=6
    s.lift.blocked=true
    const queued=workerDispatchAdvice(s,packer)
    const outside=workerDispatchAdvice(s,regular(s,3))
    l.truckReady=18
    ;[...queued.facts,queued.action[1],!outside,!workerDispatchAdvice(s,packer)]
  `)
  assert.deepEqual([...result],['Linie 1',18,'panel:shipping',true,true])
})

test('the employee uses the same research and machine forecast across the four founding industries',()=>{
  const result=model(`
    const rows=[]
    for(const id of [0,1,9,16]) {
      const s=startShift(null,id,22),w=regular(s,1),p=s.presses[1]
      Object.assign(s,{money:2000,month:6,time:181,purchase:null})
      s.stock[id]=120
      p.speed=.5
      s.presses[0].speed=1.6
      const q=retrofitQuote(s,p)
      const study=workerUpgradeAdvice(s,w)
      grantTechnology(s,q.tech)
      const install=workerUpgradeAdvice(s,w)
      s.cart.stopped=true
      rows.push([study.action[1],study.facts[2]===q.gain,install.action[1],!workerUpgradeAdvice(s,w)])
    }
    rows
  `)
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[1,25,20,27].map(id=>['readTech:'+id+'/a2',true,'deskMachine:asset:2',true]))
})

test('each language has ten shop-floor jokes without changing the observation or forecast amount',()=>{
  const result=model(`
    const text='Ich habe von „{1}“ gehört. Wenn wir „{0}“ damit ausbauen, wären laut Prognose {2} Stück mehr im Monat drin.'
    for(const code of Object.keys(languageNames)) {
      setLanguage(code)
      const ideas=workerShopJokes.map((_,i)=>workerSpeech(text,'report',i,['Anlage','Projekt',2.5],true))
      const fact=workerSpeech(text,null,null,['Anlage','Projekt',2.5])
      if(new Set(ideas).size!==10||ideas.some(line=>!line.includes(fact)||line.includes('{')||!line.includes(numberFormat.format(2.5))))
        throw Error(code)
    }
    true
  `,['i18n','lang-action-help','lang-feedback'])
  assert.equal(result,true)
})

test('a follow-up explains the same issue even when another problem takes priority',()=>{
  const results=model(`
    const s=startShift(),w=s.workers[0],driver=s.workers[2]
    const problem=askWorker(s,w,'work')
    s.fumes=30
    const advice=askWorker(s,w,'idea',problem)
    const wrongPerson=askWorker(s,driver,'idea',problem)
    const again=askWorker(s,w,'idea',advice)
    const request=w.request
    s.presses[0].health=100
    const resolved=askWorker(s,w,'idea',problem)
    ;[advice.key,advice.panel,advice.problem===problem.text,advice.text!==problem.text,
      request.key,!wrongPerson,!again,!resolved.panel,!resolved.key,w.goodwill]
  `)
  assert.deepEqual([...results],['first','press0',true,true,'first',true,true,true,true,12])
})

test('packing advice requires both an unpaired press and a missing table',()=>{
  const results=model(`
    const s=startShift(),w=s.workers[3]
    const before=askWorker(s,w,'work')
    installBuilding(s,footprint('press',1,1,0))
    const about=askWorker(s,w,'work')
    const idea=askWorker(s,w,'idea',about)
    installBuilding(s,footprint('bench',8,7,0))
    const resolved=askWorker(s,w,'idea',about)
    ;[before.key!=='bench',about.key,concerns[idea.key].plan,!resolved.panel]
  `)
  assert.deepEqual([...results],[true,'bench','bench',true])
})

test('personal discomfort, distrust and ignored suggestions produce different replies',()=>{
  const results=model(`
    const s=startShift()
    s.smoking='Verbot'
    const smoker=s.workers[0],other=s.workers[1]
    const personal=askWorker(s,smoker,'mood')
    const unhappy=rapport(s,smoker).mood<rapport(s,other).mood
    s.month+=3
    followUp(s,smoker)
    const miss=smoker.goodwill
    s.mood=0
    s.hours=12
    ;[personal.panel,unhappy,miss,!askWorker(s,smoker,'work').panel]
  `)
  assert.deepEqual([...results],['shift',true,-6,true])
})

test('the mood gauge follows personal feedback, including smoke rules and local heat',()=>{
  const results=model(`
    const s=startShift(),smoker=s.workers[0],other=s.workers[1]
    s.mood=63
    s.smoking='Verbot'
    const personal=[smoker,other].map(w=>rapport(s,w).mood)
    const saved=serialize(s)
    const tones=[0,41,42,69,70,100].map(moodTone)
    const hot=workerMood(s,other,[coughLevel,sweatLevel])
    const unchanged=saved===serialize(s)
    s.smoking='Hof'
    ;[...personal,hot,unchanged,workerMood(s,smoker),...tones]
  `)
  assert.deepEqual([...results],[41,63,49,true,63,'bad','bad','mixed','mixed','good','good'])
})
