const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a jam compares identical commitments over one real-time month, without touching live state',()=>{
  const results=model(`
    const s=startShift()
    const frame=step/secondsPerDay
    for(let i=0;i<5000&&!s.cart.stopped;i++) tick(s,frame)
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'door',y:6})
    plan.result=reviewRemodel(plan)
    const snapshot=serialize(s)
    const copies=trialCopies(plan)
    const starts=copies.map(trialMetrics)
    const original=copies.every(c=>c.job.name===s.job.name&&c.job.qty===s.job.qty&&!c.autoOrder)
    for(let i=0;i<MONTH/frame;i++) for(const c of copies) tick(c,frame)
    const [existing,door,stagger]=copies.map((c,i)=>trialDelta(c,starts[i],1))
    const intact=serialize(s)===snapshot
    orderRemodel(s,plan)
    for(let i=0;i<MONTH/frame;i++) tick(s,frame)
    const result=refitResult(deserialize(serialize(s)))
    ;[original,intact,existing.waits>door.waits,door.delivered>existing.delivered,
      stagger.mood<door.mood,stagger.waits<existing.waits,existing.stock>door.stock,
      result.waits===door.waits,result.loaded===door.delivered,result.percent,result.reason]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,true,true,true,null,'Keine Vergleichslieferung'])
})

test('absolute counts survive a refit, a short baseline, a product change and a reload',()=>{
  const results=model(`
    const s=startShift()
    measureLine(s)
    s.time=MONTH
    s.lineLog.loaded=10
    startComparison(s)
    s.time+=2
    s.lineLog.loaded+=1
    const short=refitResult(s)
    s.time+=MONTH-2
    s.lineLog.loaded=25
    const prior=refitResult(s)
    s.product=1
    measureLine(s)
    s.product=0
    const switched=refitResult(s)
    ;[short.reason,short.percent,prior.loaded,prior.percent,switched.reason,switched.percent]
  `)
  assert.deepEqual([...results],['Messzeit zu kurz',null,15,50,'Produkt gewechselt',null])
})

test('the trial counts only stored materials once and only new invoices as profit',()=>{
  const results=model(`
    const s=startShift()
    s.accounts.push({amount:80})
    const start=trialMetrics(s)
    s.stock[0]=10
    s.feeder.qty=8
    s.network.parts.stamp=6
    s.components={1:5}
    s.accounts=[{amount:59}]
    book(s,80,'Eingang','sale')
    book(s,-15,'Wartung')
    const m=trialDelta(s,start,1)
    ;[start.stock,m.stock,m.profit]
  `)
  assert.deepEqual([...results],[0,21,44])
})
