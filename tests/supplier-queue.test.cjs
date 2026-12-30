'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('booked supplier trucks reserve storage, keep their vendor and are received once across reload',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:-1,autoBuy:false,autoOrder:false,talks:false})
    s.skills.push(1)
    s.stock.fill(0)
    s.job.qty=72
    for(const id of [0,1]) s.available[id]=120
    if(!orderMaterials(s,12,0)) throw Error('first tinplate order')
    const first=s.purchase
    if(!orderMaterials(s,18,0)) throw Error('second tinplate order')
    s.vendor=2
    if(!orderMaterials(s,12,1)) throw Error('express steel order')
    const paid=blankCost(s,0,12,100,0)+blankCost(s,0,18,100,0)+blankCost(s,1,12,100,2)
    const booking=[supplierQuantity(s,0),supplierQuantity(s,1),storage(s).used,2000-s.money===paid,first.vendor,s.purchase.product,incomingSupplies(s,0).length]
    s=deserialize(serialize(s))
    const unloaded=[]
    let stamp=s.lastReceipt,reloaded=false
    for(let i=0;i<5000&&supplierPurchases(s).length;i++) {
      const arriving=s.purchase
      tick(s,step/secondsPerDay)
      if(s.lastReceipt!==stamp) {
        stamp=s.lastReceipt
        unloaded.push(arriving.product+':'+arriving.qty)
        if(!reloaded) {
          if(s.purchase||!s.purchaseQueue.length) throw Error('another truck entered before the first left')
          s=deserialize(serialize(s))
          reloaded=true
        }
      }
    }
    ;[...booking,unloaded.join(','),supplierPurchases(s).length,reloaded,s.receipt?.qty]
  `)
  assert.deepEqual([...results],[30,12,42,true,0,1,2,'1:12,0:12,0:18',0,true,18])
})

test('a queued supplier forecasts the end of stockroom construction before accepting the next load',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:0,autoBuy:false,autoOrder:false,talks:false})
    s.stock.fill(0)
    s.feeder.qty=0
    s.job.qty=72
    s.available[0]=120
    if(!orderMaterials(s,12,0)||!orderMaterials(s,18,0)) throw Error('Order missing')
    for(let i=0;i<2400&&!s.receipt;i++) tick(s,step/secondsPerDay,false)
    if(s.receipt?.qty!==12) throw Error('First load missing')
    startAssembly(s,stockArea(s),30)
    const planned=supplierArrivalPlan(s)[0].at
    const until=stockArea(s).buildUntil
    s=deserialize(serialize(s))
    const restored=supplierArrivalPlan(s)[0].at
    for(let i=0;i<4800&&supplierPurchases(s).length;i++) tick(s,step/secondsPerDay,false)
    ;[planned>=until,restored>=until,Math.abs(s.lastReceipt-restored)<1,s.receipt?.qty,supplierPurchases(s).length]
  `)
  assert.deepEqual([...results],[true,true,true,18,0])
})

for(const delegated of [false,true]) test((delegated?'the purchasing director':'supply automation')+
  ' books different raw materials on the same pass and counts all paid orders',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:0,autoBuy:true,autoOrder:false,talks:false})
    s.skills.push(1)
    hireLineCrew(s)
    const drive=installBuilding(s,footprint('finish-metal',8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,drive,bench,1)) throw Error('missing second line')
    startSideOrder(s,s.lines[0],{...s.contracts[1],qty:36})
    roster(s,mapOf(s))
    if(!s.lines[0].crew[0]) s.lines[0].crew[0]=s.workers.findLast(w=>w.job==='Fertigung').serial
    s.stock.fill(0)
    s.job.qty=36
    for(const id of [0,1]) s.available[id]=120
    if(${delegated}) {
      appointExecutive(s,0,'buying',1)
      managementUnit(s,0).modes.buying=2
    }
    const reorder=()=>${delegated?'runExecutives(s)':'checkSupplies(s)'}
    reorder()
    const booked=[supplierQuantity(s,0),supplierQuantity(s,1),supplierPurchases(s).length]
    const before=s.money
    reorder()
    ;[...booked,supplierPurchases(s).length,s.money===before,
      ...supplierArrivalPlan(s).map(row=>Math.round(row.at*100)/100)]
  `)
  assert.deepEqual([...results],[36,36,2,2,true,9,13.75])
})

test('just-in-time purchasing applies its stock target to already booked lorries',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:0,autoBuy:true,autoOrder:false,productionMode:'jit'})
    s.network.upgrades.push(jitTech)
    s.stock.fill(0)
    s.feeder.qty=0
    s.job.qty=120
    s.available[0]=180
    checkSupplies(s)
    const first=supplierQuantity(s,0)
    for(let i=0;i<5;i++) checkSupplies(s)
    const paid=supplierQuantity(s,0)
    const cash=s.money
    s=deserialize(serialize(s))
    checkSupplies(s)
    ;[first,paid>0&&paid<=purchaseTrigger(s,0)+jitRefill,supplierQuantity(s,0)===paid,s.money===cash]
  `)
  assert.deepEqual([...results],[24,true,true,true])
})

for(const delegated of [false,true]) test((delegated?'director':'routine')+' batches freed warehouse slots but can rescue an empty line',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:0,autoBuy:true,autoOrder:false,talks:false})
    s.stock.fill(0)
    s.feeder.qty=0
    s.job.qty=84
    s.available[0]=150
    if(${delegated}) {
      appointExecutive(s,0,'buying',1)
      managementUnit(s,0).modes.buying=2
    }
    const buy=()=>${delegated?'runExecutives(s)':'checkSupplies(s)'}

    // A previous delivery is already on its way. The other line frees one slot at a time.
    s.stock[1]=storage(s).capacity-50
    orderMaterials(s,50,0,true)
    const paid=s.money
    for(let i=0;i<5;i++) {
      s.stock[1]--
      buy()
    }
    const first=[s.money===paid,supplierPurchases(s).length]
    s=deserialize(serialize(s))
    s.stock[1]--
    buy()
    const loads=supplierPurchases(s).map(p=>p.qty)

    // With no booked supply the empty line can take even the last free slot.
    s.purchase=null
    delete s.purchaseQueue
    s.stock[1]=storage(s).capacity-1
    buy()
    ;[first,loads,s.purchase?.qty]
  `)
  assert.deepEqual(structuredClone(results),[[true,1],[50,6],1])
})

test('queued overdue automatic loads share one approach without changing paid stock or moving a later purchase forward',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:-1,autoBuy:false,autoOrder:false,talks:false})
    s.stock.fill(0)
    s.available[0]=s.available[1]=150
    for(let i=0;i<4;i++) orderMaterials(s,1,0,true)
    orderMaterials(s,1,1,true)
    orderMaterials(s,38,0,true)
    orderMaterials(s,2,0)
    s.time=10
    orderMaterials(s,5,0,true)
    const cash=s.money,used=storage(s).used,paid=supplierPurchases(s).reduce((a,p)=>a+p.cost,0)

    // The paused import must agree with the live market even before the player resumes.
    const copy=deserialize(serialize(s))
    const head=s.purchase
    handleMarket(s)
    if(JSON.stringify(supplierPurchases(s))!==JSON.stringify(supplierPurchases(copy)))
      throw Error('different queue after reload')
    const rows=supplierPurchases(s)
    const first=[head===s.purchase,rows.map(p=>p.qty),s.money===cash,storage(s).used===used,
      rows.reduce((a,p)=>a+p.cost,0)===paid,supplierQuantity(s,0)]
    s=deserialize(serialize(s))
    const receipts=[]
    for(let i=0;i<5000&&supplierPurchases(s).length;i++) {
      const p=s.purchase
      tick(s,step/secondsPerDay,false)
      if(p&&s.purchase!==p) receipts.push(p.qty)
    }
    ;[first,receipts.sort((a,b)=>a-b),supplierPurchases(s).length]
  `)
  assert.deepEqual(structuredClone(results),[[true,[1,41,1,2,5],true,true,true,49],[1,1,2,5,41],0])
})

test('a short refill waits while the line is covered and can beat a later truck with express delivery',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:0,autoBuy:true,autoOrder:false})
    s.stock.fill(0)
    s.available[0]=100
    const limit=motionSeconds(supplierLeadDays(s,0)+1)
    const normal=refillReady(s,0,6,0,limit+1)
    const early=refillReady(s,0,5,0,limit+1)
    const urgent=refillReady(s,0,5,0,limit)
    orderMaterials(s,12,0,true)
    ;[normal,early,urgent,refillReady(s,0,1,0,0),refillReady(s,0,1,2,0)]
  `)
  assert.deepEqual([...results],[true,false,true,false,true])
})

test('different suppliers, docks, bundled components and individual promises retain their own receipts',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    s.time=12
    const base={product:1,vendor:0,dock:3,ordered:1,arrives:10,qty:1,cost:2,automatic:true}
    s.purchaseQueue=[{},{vendor:1},{dock:9},{parts:[{type:'join',qty:1}]},{lunchDue:10},{automatic:false},{}]
      .map(extra=>({...base,...extra}))
    poolWaitingLoads(s)
    ;s.purchaseQueue.map(p=>p.qty)
  `)
  assert.deepEqual([...results],[2,1,1,1,1,1])
})

test('the earliest due slip keeps its queue position even if a later one is listed first',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:2000,purchase:null,lastReceipt:0,autoBuy:false,autoOrder:false})
    s.stock.fill(0)
    s.available[0]=s.available[1]=100
    orderMaterials(s,3,0,true)
    orderMaterials(s,2,1)
    orderMaterials(s,4,0,true)
    const later=s.purchase,[manual,early]=s.purchaseQueue
    Object.assign(later,{ordered:5,arrives:14})
    Object.assign(manual,{ordered:3,arrives:12})
    Object.assign(early,{ordered:2,arrives:11})
    s.time=15
    s.purchase=null
    s.purchaseQueue=[later,manual,early]
    const copy=deserialize(serialize(s))
    const plan=supplierArrivalPlan(copy).map(({purchase:p})=>[p.qty,p.ordered,p.arrives])
    advanceSupplierQueue(s)
    ;[plan,s.purchase===early,s.purchase.qty,s.purchaseQueue[0]===manual]
  `)
  assert.deepEqual(structuredClone(results),[[[7,2,11],[2,3,12]],true,7,true])
})
