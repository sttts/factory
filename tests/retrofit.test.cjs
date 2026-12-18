'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a paid drive survives reload, pauses in a blackout and hands over exactly once',()=>{
  const results=model(`
    let s=startShift(null,0,1)
    const p=s.presses[1]
    const locked=retrofitQuote(s,p)
    if(orderRetrofit(s,locked.token)) throw Error('Locked')
    learn(s,1)
    for(let i=0;i<800&&s.research;i++) tick(s,.1,false)
    const q=retrofitQuote(s,p),cash=s.money,cap=s.assetValue
    const order=JSON.stringify(s.job.estimate)
    if(!orderRetrofit(s,q.token)||orderRetrofit(s,q.token)||s.money!==cash-24||s.assetValue!==cap+24)
      throw Error('Wrong debit')
    const phase=p.phase
    service(s,p)
    tradePress(s,p)
    if(p.service||p.removed||!p.fitting) throw Error('Conflicting action')
    advanceRetrofits(s,1.25)
    const text=serialize(s)
    s=deserialize(text)
    if(serialize(s)!==text||orderRetrofit(s,q.token)) throw Error('Unstable resume')
    const machine=s.presses[1]
    s.incident={kind:'Stromausfall'}
    advanceRetrofits(s,10)
    s.incident=null
    const remaining=machine.fitting.remaining
    const heading=retrofitQuote(s,machine,true)
    advanceRetrofits(s,4.75)
    if(s.fittingKeys||!s.firstRetrofit||orderRetrofit(s,q.token)) throw Error('Duplicate')
    const saved=deserialize(serialize(s)),done=saved.presses[1]
    ;[locked.status,q.price,q.seconds,remaining,heading.stage,heading.status,
      done.retrofit.stage,done.retrofit.months.length,hardwareRate(saved,done),hardwareRate(saved,saved.presses[0]),
      done.health===p.health,done.age===p.age,done.phase===phase,order===JSON.stringify(saved.job.estimate),
      saved.ledger.filter(b=>b.reason===q.next).length,done.assetId===p.assetId]
  `)
  assert.deepEqual([...results],['research',24,6,4.75,1,'working',2,1,1.15,1,true,true,true,true,1,true])
})

test('old and stale offers cannot upgrade another company or a replacement at the same foundation',()=>{
  const results=model(`
    const s=startShift()
    s.money=1000
    grantTechnology(s,1)
    const p=s.presses[0],id=p.assetId
    const token=retrofitQuote(s,p).token
    const other=deserialize(serialize(s))
    if(orderRetrofit(other,token)) throw Error('Foreign quote')
    const base=pressResale(p)
    orderRetrofit(s,token)
    advanceRetrofits(s,6)
    const extra=pressResale(p)>base
    tradePress(s,p)
    tradePress(s,p,0)
    ;[extra,id!==p.assetId,orderRetrofit(s,token),hardwareRate(s,p),!p.retrofit,!p.fitting]
  `)
  assert.deepEqual([...results],[true,true,false,1,true,true])
})

test('all four founders have two compatible stations and one paid upgrade never changes the other',()=>{
  const result=model(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      const s=startShift(null,id,1)
      const [a,b]=s.presses
      const tech=productTech(startingIndustries[id].next)
      grantTechnology(s,tech)
      for(const o of s.presses) {
        const q=retrofitQuote(s,o)
        if(q.status!=='ready'||q.tech!==tech||q.price!==24) throw Error('Wrong first project '+id)
      }
      const rate=pressAdvance(s,a,true)
      orderRetrofit(s,retrofitQuote(s,a).token)
      if(pressAdvance(s,a,true)||!pressAdvance(s,b,false)) throw Error('Wrong outage')
      advanceRetrofits(s,6)
      const copy=deserialize(serialize(s))
      if(hardwareRate(copy,copy.presses[1])!==1||copy.presses[0].kind!==a.kind) throw Error('Shared part')
      return Math.round(100*pressAdvance(s,a,true)/rate)
    })
  `)
  assert.deepEqual([...result],[115,115,115,115])
})

test('per-table contributions, a single physical finishing cell and a parts department use local factors',()=>{
  const result=model(`
    const s=startShift()
    s.money=2000
    const table=s.fittings[1],other=s.fittings[2]
    grantTechnology(s,9)
    const before=stageCapacity(s,0).pack
    if(!orderRetrofit(s,retrofitQuote(s,table).token)) throw Error('table')
    const one=stageCapacity(s,0).pack
    advanceRetrofits(s,6)
    const both=stageCapacity(s,0).pack
    s.skills.push(1,15)
    const finisher=installBuilding(s,footprint('finish-metal',8,8,0))
    const parts=installBuilding(s,footprint('stamp',9,4,0))
    const worker=s.workers[0]
    const prior=departmentRate(s,parts,worker)
    for(const o of [finisher,parts]) if(!orderRetrofit(s,retrofitQuote(s,o).token)) throw Error(o.type)
    advanceRetrofits(s,6)
    const line=forecastLine(s,1)
    ;[one<before,both>before,both<before*1.15,hardwareRate(s,other),line.tools.every(o=>o===finisher),
      Math.round(100*departmentRate(s,parts,worker)/prior),machineAssets(s).length,hardwareRate(s,s.presses[0])]
  `)
  assert.deepEqual([...result],[true,true,true,1,true,115,6,1])
})

test('reject corrupt, duplicated or incompatible paid installations',()=>{
  const result=model(`
    const s=startShift()
    grantTechnology(s,1)
    orderRetrofit(s,retrofitQuote(s,s.presses[0]).token)
    const rejects=change=>{
      const data=JSON.parse(serialize(s))
      change(data.state,data.state.presses[0])
      try {deserialize(JSON.stringify(data));return false} catch {return true}
    }
    const before=[rejects((s,o)=>o.fitting.price=0),rejects((s,o)=>o.fitting.id='ram'),
      rejects(s=>s.fittingKeys.push('a1')),rejects(s=>s.skills=[0]),rejects((s,o)=>o.fitting.remaining=-1)]
    advanceRetrofits(s,6)
    ;[...before,rejects((s,o)=>o.retrofit.stage=9),rejects((s,o)=>o.retrofit.months=[1])]
  `)
  assert.deepEqual([...result],Array(7).fill(true))
})

test('a pair is limited by the slower tool, then by packing, even after both motors are bought',()=>{
  const results=model(`
    const capacity={feed:100,pack:108,lift:180}
    const one=retrofitEstimate(capacity,'feed',100,115,100)
    const both=retrofitEstimate(capacity,'feed',100,115,115)
    const s=startShift()
    grantTechnology(s,1)
    s.stock[0]=114
    const [a,b]=s.presses
    const cart=retrofitQuote(s,b)
    a.speed=b.speed=.5
    const text=serialize(s)
    const q=retrofitQuote(s,b)
    if(serialize(s)!==text) throw Error('A quotation touched the company')
    orderRetrofit(s,q.token)
    advanceRetrofits(s,q.seconds)
    const actual=Math.round(mainCapacity(s).feed*10)/10
    s.posts[2]=null
    const vacancy=retrofitQuote(s,a)
    s.posts[2]=2
    s.stock[0]=0
    s.purchase=null
    const empty=retrofitQuote(s,a)
    ;[one.after,both.after,both.nextBottleneck,cart.gain,cart.payback,cart.nextBottleneck,
      q.pairPrice,q.pairGain>q.gain,q.payback>0,q.after===actual,vacancy.gain,empty.gain]
  `)
  assert.deepEqual([...results],[100,108,'Packtisch',0,null,'Teilewagen',48,true,true,true,0,0])
})

test('handover earns a keepsake, a thirty-day reading cannot substitute for a good unit',()=>{
  const results=model(`
    let s=startShift()
    s.month=releaseMonth(standardYear(1))
    s.time=s.month*MONTH
    adoptStandards(s)
    chooseAmbition(s,'modernize')
    for(let i=0;i<=30;i++) {
      s.time=s.month*MONTH+i
      measureLine(s)
      if(i<30) s.lineLog.loaded++
    }
    s.month++
    orderRetrofit(s,retrofitQuote(s,s.presses[0]).token)
    s=deserialize(serialize(s))
    const pin=s.ambition
    const money=s.money
    advanceRetrofits(s,6)
    const h=s.lineLog.hardware
    s.time+=29
    s.lineLog.loaded+=18
    measureLine(s)
    if(h.after!=null) throw Error('Too early')
    s.time++
    measureLine(s)
    s.lineLog.loaded+=4
    s.time++
    measureLine(s)
    ;[pin,s.ambition,careerDone(s,'retrofit'),careerDone(s,'modernize'),s.firstRetrofit.part,
      s.firstResearch==null,productiveLines(s),money===s.money,h.before,h.after]
  `)
  assert.deepEqual([...results],['modernize','modernize',true,false,'drive',true,0,true,30,18])
})

test('control of a second works gives access only to its own machines, with actual timed production',()=>{
  const results=model(`
    let s=startShift()
    s.money=100000
    const p=plantAt(s,4),site=siteFor(p)
    tradeShares(s,p,50)
    if(machineByKey(s,'w4t0')||machineAssets(s).some(o=>o.worksId)) throw Error('Private works')
    tradeShares(s,p,1)
    const saw=branchTool(p,0)
    const raw=serialize(s)
    const key=machineKey(saw)
    if(!machineByKey(s,key)||raw!==serialize(s)) throw Error('Inspection started production')
    grantTechnology(s,productTech(10))
    const q=retrofitQuote(s,saw),cost=s.money
    if(!orderRetrofit(s,q.token)) throw Error('Order')
    const copy=deserialize(serialize(s)),shop=plantAt(copy,4)
    advanceRetrofits(copy,q.seconds)
    const faster=deserialize(serialize(copy)),modern=plantAt(faster,4)
    const plain=structuredClone(modern)
    delete plain.equipment
    runNeighbour(faster,modern,site,MONTH)
    runNeighbour(faster,plain,site,MONTH)
    tradeShares(s,plantAt(s,1),51)
    const mill=machineByKey(s,'w1t0')
    grantTechnology(s,retrofitQuote(s,mill).tech)
    orderRetrofit(s,retrofitQuote(s,mill).token)
    advanceRetrofits(s,6)
    ;[cost-copy.money,key,shop.equipment[0].retrofit.id,modern.produced>plain.produced,
      worksPace(plantAt(s,1))>1,hardwareRate(s,s.presses[0]),!machineByKey(s,'w5t0')]
  `)
  assert.deepEqual([...results],[24,'w4t0','guide',true,true,1,true])
})

test('unloaded stock, actual demand and margin decide whether a retrofit can repay its price',()=>{
  const results=model(`
    const s=startShift()
    s.money=100000
    grantTechnology(s,1)
    for(const press of s.presses) press.speed=.5
    const truck=retrofitQuote(s,s.presses[1])
    s.stock[0]=s.purchase.qty
    s.purchase=null
    const delivered=retrofitQuote(s,s.presses[1])

    // The branch can sell extra timber only if it can obtain logs and still needs another lot.
    const p=plantAt(s,4)
    tradeShares(s,p,51)
    grantTechnology(s,productTech(10))
    p.nextSales=40
    s.demand=1.6
    const saw=()=>retrofitQuote(s,branchTool(p,0))
    const profit=saw()
    p.finished=40
    const stocked=saw()
    p.finished=0
    s.prices[9]=.1
    const loss=saw()
    s.available[9]=0
    p.stock[9]=0
    const empty=saw()
    ;[truck.nextBottleneck,truck.gain,truck.payback,delivered.gain>0,
      profit.gain>0,profit.payback>0,profit.score>0,stocked.gain,stocked.payback,
      loss.score<0,loss.payback,empty.gain,empty.nextBottleneck,empty.payback]
  `)
  assert.deepEqual([...results],['Wartet auf Lieferung',0,null,true,true,true,true,0,null,true,null,0,'Material fehlt',null])
})
