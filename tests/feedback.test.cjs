const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a useful tip comes from this worker, and trust improves only after action',()=>{
  const results=model(`
    const s=startShift(),w=s.workers[0],driver=s.workers[2]
    const first=askWorker(s,w,'work')
    const second=askWorker(s,driver,'work')
    for(let i=0;i<5;i++) askWorker(s,w,'idea')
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
