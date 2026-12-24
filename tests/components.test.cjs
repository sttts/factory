const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a real in-house mirror batch is stored without a sale, feeds a car exactly once and has a resale value',()=>{
  const results=model(`
    const s=automatedShift()
    s.money=10000
    s.skills.push(12,20)
    s.autoOrder=false
    s.job=s.purchase=null
    s.nextIncident=50
    const quote=finishPlan(s,20)
    if(!orderRemodel(s,quote.plan)) throw Error(quote.issue)
    companyOrder(s,20)
    for(let i=0;i<60*200&&s.job;i++) tick(s)
    const mirrorCount=stores(s,20)
    const sold=s.totalSales
    const revenue=s.revenue
    const after=deserialize(serialize(s))
    after.network.buyParts=false
    const need=missingParts(after,12)
    for(const k of need)after.network.parts[k]=1
    const ready=processReady(after,{},true,12)
    const cash=after.money
    consumeParts(after,12)
    const noCharge=cash===after.money
    const stillNeeded=stores(after,20)
    sellComponents(after,20)
    const paid=after.money
    sellComponents(after,20)
    ;[mirrorCount,sold,revenue,need.includes('mirror'),ready,noCharge,stillNeeded,after.totalSales,paid>cash,paid===after.money]
  `)
  assert.deepEqual([...results],[12,0,0,false,true,true,11,11,true,true])
})

test('inventory and sales distinguish outsourced parts, machine stock and a batch of components',()=>{
  const values=model(`
    const s=startShift()
    s.components={20:1}
    s.network.parts={mirror:1}
    for(const type of partLists[12]) storeSupply(s,type,2)
    const price=partsCost(s,12)
    consumeParts(s,12)
    const left=s.network.parts.mirror
    consumeParts(s,12)
    const external=partsCost(s,12)
    s.network.parts.mirror=8
    const sale=partProceeds(s,'mirror')
    const money=s.money
    sellParts(s,'mirror')
    sellParts(s,'mirror')
    ;[left,stores(s,20),external>price,Math.abs(s.money-money-sale)<.001,s.network.parts.mirror,s.totalSales]
  `)
  assert.deepEqual([...values],[1,0,true,true,0,8])
})

test('a shared glass furnace lowers mirror investment and development costs, per-unit wages affect payback',()=>{
  const values=model(`
    const s=startShift()
    s.money=5000
    s.skills.push(27)
    const tech=productTech(20)
    const price=researchQuote(s,tech)
    const before=payback(s,12,'mirror')
    if(!addBuilding(s,footprint('glass',8,8,0)))throw Error('ofen')
    const after=payback(s,12,'mirror'),quote=researchQuote(s,tech)
    s.wage=180
    const expensive=payback(s,12,'mirror')
    ;[before.investment-after.investment,before.quantity>after.quantity,
      quote.cost<price.cost,quote.shared,expensive.unit>after.unit,expensive.quantity>=after.quantity]
  `)
  assert.deepEqual([...values],[210,true,true,1,true,true])
})

test('an internal order cannot exceed its shelf capacity including in-flight orders',()=>{
  const restored=model(`
    const s=startShift()
    s.skills.push(20)
    s.job=null
    s.components={20:24}
    companyOrder(s,20)
    companyOrder(s,20)
    const normal=deserialize(serialize(s))
    s.orderQueue.push({...s.job})
    let invalid=false
    try {deserialize(serialize(s))} catch {invalid=true}
    ;[normal.job.internal,!normal.orderQueue.length,invalid]
  `)
  assert.deepEqual([...restored],[true,true,true])
})

test('old nine-product saves expand with contracted prices, original technologies and trucks intact',()=>{
  const result=model(`
    const s=startShift()
    s.network.upgrades.push(9,10,17)
    const p=plantAt(s,1)
    p.owned=true
    dispatchTrip(s,1,0,0,0)
    const seed=s.seed
    for(const k of ['stock','prices','materials','available','contracts'])s[k].length=9
    s.network.plants.length=3
    for(const p of s.network.plants)p.stock.length=9
    delete s.water
    const restored=deserialize(JSON.stringify({format:'factory-1',state:{...s,doors:[...s.doors]}}))
    ;[restored.seed===seed,restored.stock.length,restored.contracts[8].price===s.contracts[8].price,
      restored.network.plants.length,restored.network.trips[0].qty,hasTech(restored,17),
      hasTech(restored,productTech(17)),restored.water.pollution,serialize(restored)===serialize(deserialize(serialize(restored)))]
  `)
  assert.deepEqual([...result],[true,62,true,9,6,true,false,0,true])
})
