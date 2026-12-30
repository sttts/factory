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
