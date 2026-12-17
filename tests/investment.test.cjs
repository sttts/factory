const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('break-even uses whole units and does not invent a return without demand or a gain',()=>{
  const values=model(`
    const example=capitalReturn(300,.50,100)
    ;[example.quantity,example.months,capitalReturn(300.01,.50,100).quantity,
      capitalReturn(300,.50,0).months,capitalReturn(300,.5,100,50).months,capitalReturn(50,-1,50).quantity]
  `)
  assert.deepEqual([...values],[600,6,601,Infinity,Infinity,Infinity])
})

test('inventory reservations, a second customer, payroll and scrap are accounted for without side effects',()=>{
  const values=model(`
    const s=startShift()
    s.network.parts.coat=12
    s.partLoads=[{type:'coat',qty:5,to:8}]
    s.presses[0].speed=1.2
    const order=s.contracts[2]
    const before=JSON.stringify(s)
    const q=payback(s,2,'coat')
    const options=investmentOptions(s)
    const unchanged=JSON.stringify(s)===before
    const ranked=options.every((o,i)=>!i||options[i-1].profit>=o.profit)
    const all=options.some(o=>o.type==='mirror')&&options.some(o=>o.id===12)
    s.objects.push(footprint('stamp',8,8,0))
    s.job=s.contracts[1]
    const shared=payback(s,2,'coat')
    s.network.parts.coat=order.qty+5
    ;[q.lot===order.qty-7,q.scrap>0,unchanged,ranked,all,shared.competing.includes(1),shared.loss>0,
      payback(s,2,'coat').months,shared.investment<q.investment]
  `)
  assert.deepEqual([...values],[true,true,true,true,true,true,true,Infinity,true])
})

test('advice prices just the missing upstream equipment and the unfinished share of a live order',()=>{
  const values=model(`
    const s=startShift(undefined,1)
    s.product=s.job.product=24
    s.job.qty=80
    s.network.parts.stamp=35
    s.network.parts.join=6
    s.materials[9]=1.44
    const machine=footprint(finishType(s.product),1,8,0)
    s.objects.push(commissionAsset(s,{...machine,age:0,health:100}))
    startStations(s,true)
    const quote=()=>payback(s,24,'plane',s.job)
    const advice=()=>briefingTopics(s).find(t=>t.kind==='make')?.key
    const first=quote()
    s.objects.push(footprint('plane',7,8,0))
    const second=quote(),upstream=advice()
    activeStations(s)[0].made=76
    activeStations(s)[1].made=74
    s.network.parts.plane=3
    const end=quote()
    activeStations(s)[0].made=80
    s.network.parts.plane=0
    const complete=advice()
    activeStations(s)[0].made=76
    s.objects.push(footprint('saw',9,8,0))
    ;[first.missing.join(','),first.investment,bankAmount(first.buying),second.missing.join(','),
      second.investment,upstream,end.lot,end.stocked,complete,advice(),quote().investment]
  `)
  assert.deepEqual([...values],['saw,plane',240,2.1,'saw',105,'make-plane',1,3,undefined,undefined,0])
})

test('the side line gets its own staged parts after reserving the main order',()=>{
  const values=model(`
    const s=startShift(undefined,1)
    s.job.qty=4
    const line={id:1,product:1,qty:20,remaining:16,packed:1,transit:2,parts:3}
    s.lines.push(line)
    s.network.parts.join=9
    s.partLoads=[{type:'join',to:1,qty:3}]
    const a=payback(s,1,'join',s.job),b=payback(s,1,'join',line)
    ;[a.lot,a.stocked,b.lot,b.stocked]
  `)
  assert.deepEqual([...values],[0,4,5,5])
})

test('a change in the bottleneck changes the suggested upgrade while small lots cannot fund a mirror shop',()=>{
  const values=model(`
    const s=automatedShift()
    const picks=['feed','pack','cart'].map(key=>{s.paceStation=key;return upgradePriority(s)})
    s.presses[1].service=4
    const q=payback(s,12,'mirror')
    const a=buildEstimate(s,[{type:'press'}])
    const b=buildEstimate(s,[{type:'press'},{type:'bench'}])
    const active=orderCost(s,s.contracts[2])
    s.money=0
    const cash=runway(s,s.contracts[2],active)
    ;[...picks,upgradePriority(s),q.quantity>10,q.quantity<1000,a.support,b.support,
      a.staff===b.staff,cash&&cash.minimum<0]
  `)
  assert.deepEqual([...values],['press','bench',null,'spares',true,true,70,0,true,true])
})
