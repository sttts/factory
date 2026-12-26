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
  assert.deepEqual([...results],['cart','waiting','past',true,'deskCause:0/cart/quarter/busy/1',true])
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
