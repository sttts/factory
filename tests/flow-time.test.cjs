const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a shipped pair has one elapsed time from receipt, even with two presses and a shared packing buffer',()=>{
  const results=model(`
    function production(reload) {
      let s=startShift(null,0,112350),received,sent
      s.job.qty=24
      for(let i=0;i<1800&&!s.deliveries;i++) {
        tick(s,.1)
        if(s.receipt) received??=s.time
        if(reload&&i%37===0) s=deserialize(serialize(s))
      }
      sent=s.time
      for(let i=0;i<6;i++) tick(s,.1)
      const g=lineDiagram(s,null,90),f=g.flow
      const times=g.nodes.map(n=>n.flow).filter(Boolean)
      return [f.n,Math.abs(f.time-(sent-received))<1e-6,f.parts.slice(0,3).every(v=>v>0),
        [f,...times].every(c=>Math.abs(c.time-c.parts.reduce((a,b)=>a+b))<1e-6),
        g.tables.every(n=>n.flow.parts[3]===0),g.tables.reduce((sum,n)=>sum+n.flow.n,0),
        g.nodes.find(n=>n.focus==='pack').flow.n,JSON.stringify(times)]
    }
    ;[production(false),production(true)]
  `)
  assert.deepEqual([...results[0].slice(0,-1)],[24,true,true,true,true,24,24])
  assert.deepEqual([...results[0]],[...results[1]])
})

test('old stock stays unknown and FIFO clocks follow the remaining batch across a save',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    s.time=1
    flowReceive(s,0,4)
    s.time=2
    flowReceive(s,0,3)
    const taken=[]
    const pick=(n,c)=>taken.push(n,c.origin??null)
    flowTake(s,'raw:0:issued',9,3,pick)
    s=deserialize(serialize(s))
    flowTake(s,'raw:0:issued',6,6,pick)
    flowPut(s,'0:0:in:blank',1,flowClock(1))
    releaseInputs(s,0)
    ;[...taken,Object.keys(s.lineMeters.bins).length]
  `)
  assert.deepEqual([...result],[2,null,1,1,3,1,3,2,0])
})

test('completed stays are quantity weighted in the selected window and exclude incomplete steps',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    const key='0:0:cart'
    for(let i=1;i<=200;i++) {
      s.time=i/secondsPerDay
      if(i===20) flowSample(s,key,5,50)
      if(i===21) flowSample(s,key,3,4,0,4)
      if(i===141) flowSample(s,key,1,8,0,8)
      sampleLineMeters(s,i)
    }
    s.time+=.1
    flowSample(s,key,20,20)
    const a=lineDiagram(s,null,90),b=lineDiagram(s,null,30)
    ;[a.cart.flow.n,a.cart.flow.time,a.cart.flow.parts[2],b.cart.flow.n,b.cart.flow.time,!!a.flow]
  `)
  assert.deepEqual([...result],[4,5,5,1,8,false])
})

test('five days without a receiver stay waiting time through a reload',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    s.talks=s.autoBuy=s.autoOrder=false
    s.lastReceipt=0
    for(let i=0;i<5000&&!s.receipt;i++) tick(s,step/secondsPerDay,false)
    const start=s.time,n=s.receipt.qty,receiver=employee(s,8)
    receiver.sick=30
    s.revision++
    for(let i=0;i<600;i++) tick(s,step/secondsPerDay,false)
    s=deserialize(serialize(s))
    const waited=s.time-start
    s.workers.find(w=>w.serial===receiver.serial).sick=0
    s.revision++
    for(let i=0;i<5000&&s.receipt;i++) tick(s,step/secondsPerDay,false)
    const elapsed=s.time-start
    for(let i=0;i<61;i++) tick(s,step/secondsPerDay,false)
    const dock=flowAverage(meterTotals(s,90),'raw:0:dock')
    ;[n===dock.n,Math.abs(elapsed-dock.time)<1e-6,dock.parts[0]>=waited-1e-6,
      dock.parts[2]>0,dock.parts[2]<2,Math.abs(flowBins(s)['raw:0:issued'][0].ride-dock.parts[2])<1e-6]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,true])
})

test('internal storage preserves the original material path and leaves unobserved origins unknown',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    s.time=12
    const lot=s.job={product:9,qty:2,lotId:200,internal:true}
    const h=meterLot(s,lot)
    h.units[0]={start:8,pack:11,work:3,ride:0,flow:{origin:2,work:2,ride:1}}
    h.units[1]={start:8,pack:11,work:3,ride:0}
    storeBatch(s,lot)
    s.product=10
    s.time=15
    flowPickup(s,0,'plane',{type:null,product:9},null,2)
    sampleLineMeters(s,problemSecond(s.time))
    const kit=flowAverage(meterTotals(s,90),'0:10:kit:plane')
    s.time=16
    flowDrop(s,0,'plane',2)
    const [known,unknown]=flowBins(s)['0:10:in:plane']
    ;[kit.n,kit.time,known.origin,known.work,unknown.origin]
  `)
  assert.deepEqual([...result],[2,3,2,5,undefined])
})

test('waiting on a loaded cart, at dispatch and on the forks stays out of moving time',()=>{
  const result=model(`
    const s=startShift(null,0,112350),lot=s.job
    s.time=1
    startUnit(s,lot,0,.25)
    meterLot(s,lot).units[0].flow=flowClock(0)
    const pass=(gate,at)=>{s.time=at;passUnits(s,lot,gate,1);sampleLineMeters(s,problemSecond(at))}
    pass('pickup',2)
    flowMove(s,lot,'pickup','cart',.5)
    pass('cart',5)
    pass('pack',6)
    pass('collect',7)
    flowMove(s,lot,'collect','hand',1)
    pass('hand',10)
    pass('fork',12)
    flowMove(s,lot,'fork','lift',.75)
    pass('lift',15)
    pass('ship',16)
    const values=meterTotals(s,90)
    ;['cart','hand','lift','total'].flatMap(k=>{
      const f=flowAverage(values,'0:0:'+k)
      return [f.time,f.parts[2]]
    })
  `)
  assert.deepEqual([...result],[3,.5,5,1,3,.75,16,2.25])
})
