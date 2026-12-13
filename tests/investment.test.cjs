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

test('a change in the bottleneck changes the suggested upgrade while small lots cannot fund a mirror shop',()=>{
  const values=model(`
    const s=startShift()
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
