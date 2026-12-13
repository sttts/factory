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
    ;[first.panel,second.panel,w.request.key,driver.request.key,gain,!worker.request,w.goodwill===undefined]
  `)
  assert.deepEqual([...results],['press0','blueprint','first','traffic',12,true,true])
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
