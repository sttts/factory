const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a repeat uses the same tool, reordering recosts the two transitions and keeps the budget once',()=>{
  const results=model(`
    const s=startShift()
    s.skills.push(2,10,23,24)
    const stock=serialize(s)
    const queue=[2,2,0,10,24,23,23].map(id=>marketLot(s,id))
    function inspect(items) {
      const plans=scheduleOrders(s,items)
      return items.map(o=>{
        const {setup,investment}=plans.get(o)
        return [setup>0,investment]
      })
    }
    const before=inspect(queue)
    ;[queue[1],queue[2]]=[queue[2],queue[1]]
    const after=inspect(queue)
    ;[before.map(([q])=>+q).join(''),after.map(([q])=>+q).join(''),
      before.reduce((n,[,price])=>n+price,0),buildables['finish-furniture'][1],serialize(s)===stock]
  `)
  assert.deepEqual([...results],['1010110','1110110',85,85,true])
})

// With overlap the original deadline is met. A tighter wardrobe deadline must still warn and charge.
for(const due of [3,1]) test('single-pallet queue includes handling and forecasts the wardrobe penalty in month '+due,()=>{
  const results=model(`
    const s=automatedShift()
    arrangeWorkshop(s,0)
    s.money=10000
    s.skills.push(23,24)
    s.autoOrder=false
    s.job=s.purchase=null
    if(!orderRemodel(s,finishPlan(s,23).plan)) throw Error('missing bench')
    for(const [i,id] of [23,23,24,24].entries()) selectOrder(s,{...s.contracts[id],qty:12,due:i===2?${due}:9+i})
    const plans=[...scheduleOrders(s).values()]
    const errors=[]
    let penalty=0
    for(let i=0;i<5000&&s.deliveries<4;i++) {
      tick(s,.1)
      if(s.deliveries===errors.length) continue
      errors.push(Math.abs(s.time-plans[errors.length].load))
      penalty+=s.lastBill.penalty
    }
    ;[s.totalSales,plans[2].late,plans[2].penalty===penalty,penalty>0,errors.every(days=>days<MONTH/2)]
  `)
  assert.deepEqual([...results],[48,due===1,true,due===1,true])
})

test('raw material and bought parts cannot replace any missing finishing line',()=>{
  const results=model(`
    const blocked=[]
    for(const id of products.keys()) {
      if(productionRecipe(id).paired) continue
      const s=startShift()
      s.job=s.purchase=null
      s.skills.push(id)
      s.money=100000
      s.network.buyParts=true
      s.operators=[true,true]
      selectOrder(s,marketLot(s,id))
      s.stock[id]=s.feeder.qty=24
      const before=s.money

      // Exercise the line rather than the offer filter. No stroke may claim an input.
      for(let i=0;i<80;i++) runMainLine(s,.25)
      if(!equipmentRequired(s,id)||activeStations(s).some(p=>p.made||p.phase||p.buffer)||
        s.stock[id]!==24||s.money!==before||s.delivered||s.totalSales) blocked.push([id,products[id].name])
    }
    blocked
  `)
  assert.deepEqual([...results],[])
})

test('a second line cannot borrow the main bench or sign an incompatible contract',()=>{
  const result=model(`
    const s=startShift()
    s.money=9000
    s.skills.push(9,10,12,13,24,45)
    arrangeWorkshop(s,0)
    if(!addBuilding(s,footprint('press',2,-5,0))||!addBuilding(s,footprint('bench',4,-1,0))) throw Error('Second line')
    const press=s.objects[0]
    commission(s,press)
    const line=s.lines[0]
    const offers=lineProducts(s,press)
    const none=[9,10,12,13,24,45].every(id=>!lineSupports(press,id))
    if(!orderRemodel(s,finishPlan(s,10).plan)) throw Error('missing bench')
    const bench=installedFinish(s,10)
    const uses=lineProducts(s,bench)
    retireLine(s,line.id)
    const reserved=commission(s,bench)&&!installedFinish(s,24)
    const restored=deserialize(serialize(s))
    retireLine(restored,restored.lines[0].id)
    const free=installedFinish(restored,24)
    ;[offers.join(','),none,uses.join(','),reserved,free.assetId===bench.assetId]
  `)
  assert.deepEqual([...result],['0',true,'10,24',true,true])
})

test('JIT treats a paid delivery as an alternative to machining the same wood, never as staged stock',()=>{
  const results=model(`
    const s=startShift()
    s.money=800
    s.skills.push(10)
    grantTechnology(s,jitTech)
    s.productionMode='jit'
    s.job=s.purchase=null
    selectOrder(s,marketLot(s,10))
    const first=partsTarget(s,'plane')
    orderMaterials(s,24,10)
    ;[first,partsTarget(s,'plane'),s.purchase?.qty,availableInputs(s,10),s.stock[10]]
  `)
  assert.deepEqual([...results],[4,0,24,0,0])
})

test('a vehicle line built over the receiving clerk releases the clerk on site and on reload',()=>{
  const results=model(`
    const s=startShift(null,9,1)
    arrangeWorkshop(s,1)
    tick(s)
    s.skills.push(12)
    s.money=1000
    const plan=finishPlan(s,12)

    // The automatic proposal follows the current floor plan. Stand on the future machine.
    const {x,y}=plan.plan.draft.objects.find(o=>o.type===finishType(12))
    if(!mapOf(s).costs[cell(x,y)]) throw Error('expected free floor')
    Object.assign(employee(s,8).agent,{x,y,dx:0,dy:0,frac:0})
    if(!orderRemodel(s,plan.plan)||mapOf(s).costs[cell(x,y)]) throw Error('expected occupied footprint')
    ;[s,deserialize(serialize(s))].map(plant=>{
      tick(plant)
      const a=employee(plant,8).agent
      if(!mapOf(plant).costs[cell(a.x,a.y)]) return false
      for(let i=0;i<1800&&plant.lastReceipt<0;i++) tick(plant)
      return plant.lastReceipt>0&&plant.stock[9]>0
    })
  `)
  assert.deepEqual([...results],[true,true])
})

test('a saved battery cell against the yard moves pickup indoors and releases its pallet once',()=>{
  const results=model(`
    const s=automatedShift()
    arrangeWorkshop(s,0)
    s.money=8000
    s.skills.push(52)
    s.autoOrder=false
    s.job=s.purchase=null
    const items=[footprint('fence',5,9),footprint('fan',2,9),footprint(finishType(52),3,9)]
    if(!items.every(o=>addBuilding(s,o))) throw Error('missing equipment')
    selectOrder(s,marketLot(s,52))

    // Two operator faces and the forklift lane were the only direct approaches.
    s.finishRun.pickup=[4,10]
    const saved=deserialize(serialize(s))
    tick(saved)
    const point=saved.finishRun.pickup
    const free=hallTile(saved,...point)&&activeStations(saved).every(p=>p.access.join()!==point.join())
    for(let i=0;i<1300&&saved.job;i++) tick(saved,.2,false)
    ;[free,saved.deliveries,saved.totalSales,saved.lastBill?.product]
  `)
  assert.deepEqual([...results],[true,1,24,52])
})

test('a save during an oversize handover cannot be redirected, duplicated or cashed twice',()=>{
  const results=model(`
    const exits=[]
    for(const id of [13,14,35,50]) {
      const s=automatedShift()
      arrangeWorkshop(s,0)
      s.autoOrder=false
      s.money=40000
      s.skills.push(...new Set([14,id]))
      grantTechnology(s,railTech)
      s.purchase=s.job=null
      const plan=finishPlan(s,id)
      if(plan.issue||!orderRemodel(s,plan.plan)) throw Error(id+' '+plan.issue)
      selectOrder(s,marketLot(s,id))
      for(let i=0;i<60*360&&!s.outbound;i++) tick(s)
      if(!s.outbound) throw Error(JSON.stringify([id,s.delivered,s.money,activeStations(s).map(p=>p.state)]))
      const half=s.outbound.duration/2
      while(s.outbound.remaining>half) tick(s)
      const live=serialize(s),bad=JSON.parse(live)
      bad.state.outbound.delivery='truck'
      let rejected=false
      try {deserialize(JSON.stringify(bad))} catch {rejected=true}
      const saved=deserialize(live)
      const unbilled=!saved.deliveries&&!saved.totalSales&&saved.outbound.remaining===s.outbound.remaining
      for(let i=0;i<60*30;i++) tick(saved)
      if(rejected&&unbilled&&saved.deliveries===1&&saved.totalSales===24&&!saved.outbound) exits.push(saved.lastBill.delivery)
    }
    exits
  `)
  assert.deepEqual([...results],['flight','launch','rail','heavy'])
})
