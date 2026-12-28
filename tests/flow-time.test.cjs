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
