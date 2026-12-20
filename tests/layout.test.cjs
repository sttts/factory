const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('one bench placement reuses a saved metal cell for the waiting toolboxes while the cans keep running',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.skills.push(1)
    s.money=445.75
    s.stock[1]=100
    s.talks=false
    hireLineCrew(s)
    if(!orderRemodel(s,finishPlan(s,1).plan)) throw Error('install metal cell')
    for(let i=0;i<5000&&s.remodel;i++) tick(s)
    selectOrder(s,{...s.contracts[1],qty:48})
    s=deserialize(serialize(s))
    const asset=installedFinish(s,1).assetId,order=s.orderQueue[0].lotId
    const plan=newRemodel(s),d=plan.draft
    const quote=projectQuote(d,'bench',[[2,-3,0]],benchConnection(d))
    if(quote.product!==1||quote.items.length!==1||quote.items[0].type!=='bench'||quote.cost!==70) throw Error('quote')
    if(editRemodel(plan,{kind:'pair',quote})||s.lines.length||s.money!==350.75) throw Error('preview')
    undoRemodel(plan)
    if(benchConnection(plan.draft).machine.assetId!==asset||!reviewRemodel(plan).empty) throw Error('undo')
    if(editRemodel(plan,{kind:'pair',quote})||!orderRemodel(s,plan)) throw Error('order')
    s=deserialize(serialize(s))
    const l=s.lines[0]
    if(s.money!==280.75||s.objects.length!==2||lineMachine(s,l.id).assetId!==asset||benchConnection(s)) throw Error('reused')
    for(let i=0;i<4000&&l.done<48;i++) tick(s,.1,false)
    ;[s.job.product,l.product,l.done,s.orderQueue.length,s.objects.some(o=>o.type==='press'),
      s.freight.some(f=>f.line===l.id&&f.lotId===order&&f.qty===48)]
  `)
  assert.deepEqual([...result],[0,1,48,0,false,true])
})

test('a bench prefers unassigned demand and leaves fixed main orders and unavailable equipment alone',()=>{
  const choices=model(`
    const s=startShift(null,0,112350)
    s.skills.push(1)
    const press={...footprint('press',2,1,0),health:100}
    const machine={...footprint('finish-metal',8,8,0),health:100}
    const order={...s.contracts[1]}
    s.orderQueue.push(order)
    s.objects.push(press,machine)
    const selected=()=>benchConnection(s)?.machine.type||'-'
    const matches=[selected()]
    order.routeLine=0
    matches.push(selected())
    s.objects.shift()
    matches.push(selected())
    delete order.routeLine
    for(const flags of [{lineId:3},{health:0},{stopped:true},{buildUntil:s.time+1},{fitting:true}]) {
      s.objects[0]={...machine,...flags}
      matches.push(selected())
    }
    matches
  `)
  assert.deepEqual([...choices],['finish-metal','press','-','-','-','-','-','-'])
})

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
