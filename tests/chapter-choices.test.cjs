'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a restock belongs to its run through reload, acceptance, cancellation and same-product replacement',()=>{
  const results=model(`
    ['active','queued','removed','saved','forgotten','accepted','changed','manual-off','auto','split'].map(mode=>{
      let s=startShift(undefined,1)
      s.autoBuy=false
      s.autoOrder=['manual-off','auto'].includes(mode)
      s.purchase=null
      s.stock[1]=s.feeder.qty=18
      for(const p of activeStations(s)) p.made=s.job.qty-(mode==='active'?25:18)
      if(['queued','removed','split'].includes(mode)) selectOrder(s,marketLot(s,1))
      if(['saved','forgotten','accepted','changed'].includes(mode)) rememberOffer(s,1)
      if(!orderMaterials(s,6)) throw Error('purchase rejected')
      if(s.careerChoice) throw Error('award before receipt')
      s=deserialize(serialize(s))
      if(mode==='removed') {
        editOrder(s,s.orderQueue[0],'remove')
        selectOrder(s,marketLot(s,1))
      }
      if(mode==='forgotten') {
        forgetOffer(s,1)
        rememberOffer(s,1)
      }
      if(mode==='accepted') selectOrder(s,s.contracts[1])
      if(mode==='changed') s.contracts[1].price++
      if(mode==='manual-off') s.autoOrder=false
      const receive=()=>{
        nextSupplierTruck(s).arrives=s.time
        for(let i=0;i<2400&&supplierPurchases(s).length;i++) tick(s)
        if(supplierPurchases(s).length) throw Error('goods not received')
      }
      receive()
      if(mode==='split') {
        orderMaterials(s,6)
        receive()
      }
      return deserialize(serialize(s)).purchasesLearned||0
    })
  `)
  assert.deepEqual([...results],[1,1,0,1,0,1,0,0,1,1])
})

test('a pending v5 purchase credits only an unambiguous signed lot after the truck arrives',()=>{
  const results=model(`
    [true,false].map(known=>{
      const s=startShift(undefined,1)
      s.autoBuy=s.autoOrder=false
      s.purchase=null
      if(!orderMaterials(s,6)) throw Error('purchase rejected')
      const data=JSON.parse(serialize(s)),old=data.state
      data.version=5
      delete old.lessonSerial
      delete old.job.lessonId
      delete old.purchase.lesson
      if(!known) delete old.job.manualSupply
      const loaded=deserialize(JSON.stringify(data))
      if(loaded.purchasesLearned||loaded.careerChoice) throw Error('premature credit')
      const copy=deserialize(serialize(loaded))
      for(let i=0;i<2400&&copy.purchase;i++) tick(copy)
      if(copy.purchase) throw Error('missing truck')
      return [copy.purchasesLearned||0,copy.careerChoice?.qty]
    }).flat()
  `)
  assert.deepEqual([...results],[1,6,0,undefined])
})

test('abandoning automatic sales releases only the pending lesson and never a completed one',()=>{
  const results=model(`
    let s=startShift(undefined,1,112350)
    arrangeWorkshop(s,0)
    s.autoBuy=false
    s.autoOrder=true
    s.purchase=null
    s.stock[1]=s.feeder.qty=18
    for(const p of activeStations(s)) p.made=s.job.qty-18
    const counts=[]
    for(let i=0;i<3;i++) {
      s.autoOrder=true
      if(!orderMaterials(s,3)) throw Error('purchase rejected')
      if(i===0) s.autoOrder=false
      s=deserialize(serialize(s))
      for(let j=0;j<2400&&supplierPurchases(s).length;j++) tick(s,step/secondsPerDay,true)
      counts.push(s.purchasesLearned||0)
    }
    counts
  `)
  assert.deepEqual([...results],[0,1,1])
})

test('authority needs an appointed buyer, execution mode and a positive budget',()=>{
  const result=model(`
    const s=startShift()
    appointExecutive(s,0,'buying',1)
    const unit=managementUnit(s,0),quotes=buyerQuotes(s)
    const salary=quotes[0].salary
    unit.policy.budget=0
    setMandate(s,0,'buying',2)
    const empty=careerDone(s,'delegated')
    changeLimit(s,0,'budget',1)
    const e=deserialize(serialize(s)).achievements.delegated
    ;[salary,empty,e.budget,e.price,s.purchasesLearned||0,!!s.careerChoice]
  `)
  assert.deepEqual([...result],[5,false,10,100,0,false])
})

test('restoring the factory budget can activate the purchasing mandate once',()=>{
  const amounts=model(`
    const s=startShift()
    appointExecutive(s,0,'buying',1)
    const unit=managementUnit(s,0)
    unit.policy.budget=0
    setMandate(s,0,'buying',2)
    if(careerDone(s,'delegated')) throw Error('unfunded')
    changeLimit(s,0,'budget',0)
    const limit=managementPolicy(s,0).budget
    changeLimit(s,0,'budget',1)
    ;[s.achievements.delegated.budget,limit,managementPolicy(s,0).budget]
  `)
  assert.ok(amounts[0]>0 && amounts[0]===amounts[1] && amounts[2]>amounts[1])
})

test('an assigned course counts at completion, experience and free knowledge confer no credit',()=>{
  const result=model(`
    const s=startShift(),w=s.workers[4]
    while(s.month<24) {s.month++;labourMonth(s)}
    adoptStandards(s)
    train(s,w)
    const pending=careerDone(s,'course')
    s.month++
    labourMonth(s)
    ;[pending,s.achievements.course.serial===w.serial,careerDone(s,'invention'),!!s.careerChoice]
  `)
  assert.deepEqual([...result],[false,true,false,false])
})

test('a sale of inherited stock records the operator but cannot prove a new delivery or a profitable site',()=>{
  const result=model(`
    [false,true].map(director=>{
      const s=startShift()
      s.money=100000
      const p=s.network.plants[0]
      tradeShares(s,p,50)
      const minority=controlledPlants(s)
      p.firstDecision={action:'sell',month:0,qty:1,amount:10}
      tradeShares(s,p,1)
      if(director) setPlantDirector(s,p,true)
      checkChapters(s)
      if(p.firstDecision||careerDone(s,'chapter4')) throw Error('stale proof')
      const m=siteFor(p).material
      p.stock[m]=12
      sellDepot(s,p.id,m,6)
      checkChapters(s)
      const copy=deserialize(serialize(s))
      return [minority,controlledPlants(s),copy.achievements.operated.directed,copy.achievements.secondSite.site,
        careerDone(copy,'siteDelivery'),careerDone(copy,'chapter4'),activeChapter(copy)]
    }).flat()
  `)
  assert.deepEqual([...result],[0,1,false,1,false,false,0,0,1,true,1,false,false,0])
})
