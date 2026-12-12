const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a ventilation quote is free, respects the envelope and connects only after confirmation',()=>{
  const results=model(`
    const s=startShift()
    const points=[[1,2,0],[-1,2,0]]
    const before=serialize(s)
    const plan=projectQuote(s,'fan',points)
    if(!plan.path[1].raised||plan.source!==s.presses[0]||serialize(s)!==before) throw Error('preview')
    if(placeOrder(s,'fan',points.slice(0,1))||placeOrder(s,'fan',points.slice().reverse())) throw Error('invalid')
    s.money=135
    if(placeOrder(s,'fan',points)||s.objects.length||s.money!==135) throw Error('short')
    s.money=200
    placeOrder(s,'stack',points.slice().reverse())
    const copy=deserialize(serialize(s))
    const data=[plan.cost,copy.money,copy.objects.length,ventilation(copy)]
    sellBuilding(copy,copy.objects.find(o=>o.raised))
    data.push(ventilation(copy))
    data
  `)
  assert.deepEqual([...results],[136,64,3,1,0])
})

test('reuse a free packing table, recheck obstacles and commission the selected pair only',()=>{
  const ok=model(`
    const s=startShift()
    s.money=900
    const points=[[8,8,0],[9,7,0]]
    addBuilding(s,footprint('bench',9,7,0))
    if(projectQuote(s,'press',points).cost!==160) throw Error('double charge')
    addBuilding(s,footprint('stamp',8,8,0))
    const before=serialize(s)
    if(placeOrder(s,'press',points)||serialize(s)!==before) throw Error('stale plan')
    sellBuilding(s,s.objects.at(-1))
    const cash=s.money
    const placed=placeOrder(s,'press',points)
    tick(s)
    const copy=deserialize(serialize(s))
    copy.money===cash-160&&copy.lines.length===1&&copy.lines[0].points.every(Boolean)&&placed.lineId===copy.objects[0].lineId
  `)
  assert.equal(ok,true)
})
