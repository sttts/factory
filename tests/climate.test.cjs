const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a hot clean press affects its operator, while lacquer releases fumes in a different aisle',()=>{
  const results=model(`
    const s=startShift()
    s.stock[0]=100
    s.feeder.qty=10
    tick(s)
    s.presses[1].speed=1.6
    for(let i=0;i<24;i++) advanceClimate(s)
    const clean=workerAir(s,s.workers[1])
    const pace=airPace(s,s.workers[1])
    s.product=2
    for(let i=0;i<24;i++) advanceClimate(s)
    const [a,b]=s.workers.map(w=>workerAir(s,w))
    ;[!clean[0],degrees(clean[1])>=30,pace<1,a[0]>=coughLevel,b[0]<coughLevel,
      airPace(s,s.workers[3])===1,airAt(s,-1,4)===clearAir]
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('partitions contain the plume, a passage carries it into an extension and closing it blocks the flow',()=>{
  const results=model(`
    const s=startShift()
    s.product=2
    s.objects.push(footprint('hall',-1,4,0))
    const sample=()=>{
      for(let i=0;i<45;i++) advanceClimate(s)
      return airAt(s,-1,4)[0]
    }
    const before=sample()
    s.openings=[cell(0,4)]
    s.revision++
    const open=sample()
    s.objects.push(footprint('wall',0,4,0))
    s.revision++
    ;[before,open>0,sample()]
  `)
  assert.deepEqual([...results],[0,true,0])
})

test('only a working hood clears the air, residual heat and smog survive saving and then dissipate',()=>{
  const results=model(`
    const s=startShift()
    s.product=2
    s.money=5000
    placeOrder(s,'fan',[[1,2,0],[-1,2,0]])
    const duct=s.objects.find(o=>o.type==='duct')
    if(connectedFans(s,true).length) throw Error('fan runs during installation')
    duct.buildUntil=15
    s.time=12
    finishWork(s)
    for(let i=0;i<15;i++) advanceClimate(s)
    const before=airAt(s,2,4)[0]
    s.time=15
    finishWork(s)
    advanceClimate(s)
    const save=serialize(s)
    const restored=deserialize(save)
    const during=airAt(restored,2,4)[0]
    for(let i=0;i<90;i++) advanceClimate(restored)
    const data=JSON.parse(save)
    data.state.air[1000]=[-5,1]
    let rejected=false
    try { deserialize(JSON.stringify(data)) } catch { rejected=true }
    ;[before>during,during>0,!restored.air,rejected]
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('a stopped line no longer emits, even when it still appears in the monthly report',()=>{
  const results=model(`
    const s=startShift()
    s.money=8000
    addBuilding(s,footprint('press',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    commission(s,s.objects[0])
    s.time=s.lines[0].buildUntil
    finishWork(s)
    Object.assign(s.lines[0],{product:2,remaining:50,worked:true,state:'Läuft'})
    advanceClimate(s)
    const peak=airAt(s,8,8)[0]
    s.lines[0].state='Ausgabe voll'
    advanceClimate(s)
    ;[peak>0,airAt(s,8,8)[0]<peak,uncovered(s).length]
  `)
  assert.deepEqual([...results],[true,true,1])
})

test('a shared hood follows a running paint shop when the lacquer press is idle',()=>{
  const results=model(`
    const s=startShift()
    s.product=2
    s.money=5000
    const fan=placeOrder(s,'fan',[[1,2,0],[-1,2,0]])
    s.time=Math.max(...s.objects.map(o=>o.buildUntil))
    finishWork(s)
    const coat={...footprint('coat',3,2,0),status:'Läuft'}
    s.objects.push(coat)
    advanceClimate(s)
    const oneLeak=exhaustMap(s,climateSources(s)).leaks.length
    Object.assign(s.presses[0],{worked:true,state:'Ausgabe voll'})
    const serving=exhaustMap(s,climateSources(s)).serving
    for(let i=0;i<80;i++) advanceClimate(s)
    ;[oneLeak,serving.get(fan)===coat,!s.air]
  `)
  assert.deepEqual([...results],[1,true,true])
})
