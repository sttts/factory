'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a faster handoff compares both capacities before and after the belt, limited by signed demand',()=>{
  const results=model(`
    const s=startShift()
    const cause={capacity:{feed:36,pack:28,cart:22,lift:40}}
    const results=[packingGain(s,cause,10),packingGain(s,cause,10,31)]
    s.delivered=s.job.qty-24
    results.push(packingGain(s,cause,10,31))
    results
  `)
  assert.deepEqual([...results],[0,9,2])
})

const workshop=`
  let s=startShift(null,0,112350)
  roster(s,mapOf(s))
  s.money=1000
  grantTechnology(s,9)
  const days=()=>Math.round(cartUnloadDays(s)*1000)
  const fit=o=>{
    const q=retrofitQuote(s,o)
    if(!orderRetrofit(s,q.token)) throw Error(q.reason||q.status)
    return q
  }
  const belt=()=>{
    const place=remedySite(s,'conveyor','pack',[9,7]).cells[0]
    if(!addBuilding(s,place)) throw Error('conveyor')
    return s.objects.at(-1)
  }
`

test('the first roller helps half the shared intake and the cart-limited quote matches commissioning',()=>{
  const result=model(workshop+`
    for(const p of s.presses) p.speed=1.6
    s.stock[0]=120
    s.purchase=null
    const before=stageCapacity(s,0),q=fit(s.fittings[1])
    const building=days(),planned=stageCapacity(s,0,forecastLine(s,0),true)
    advanceRetrofits(s,q.seconds)
    const one=days(),installed=stageCapacity(s,0)
    if(planned.cart!==installed.cart||q.before!==Math.round(before.cart*10)/10||
      q.after!==Math.round(installed.cart*10)/10||q.gain<=0) throw Error('missing intake in forecast')
    advanceRetrofits(s,fit(s.fittings[2]).seconds)
    const both=days()

    // A relief bench does not add another inlet at the trolley stop.
    const helper=installBuilding(s,{...footprint('bench',8,7,0),relief:true})
    advanceRetrofits(s,fit(helper).seconds)
    ;[building,one,both,days(),q.nextBottleneck]
  `)
  assert.deepEqual([...result],[900,837,783,783,'Teilewagen'])
})

test('only an active belt accelerates the rollers and invalidates earlier samples once',()=>{
  const result=model(workshop+`
    for(const o of mainTables(s)) advanceRetrofits(s,fit(o).seconds)
    const first=belt()
    s.rates={0:[20]}
    const building=days()
    s.time=first.buildUntil
    finishWork(s)
    if(s.rates[0]||s.previousRates[0][0]!==20) throw Error('stale pace')
    const running=days(),second=belt()
    s.rates[0]=[23]
    s.time=second.buildUntil
    finishWork(s)
    const extra=days()
    sellBuilding(s,first)
    const single=days(),pace=s.rates[0][0]
    sellBuilding(s,second)
    ;[building,running,extra,single,pace,days(),s.rates[0]]
  `)
  assert.deepEqual([...result],[783,602,602,602,23,783,undefined])
})

test('a half unloaded unit survives reload and uses the new speed only for its remaining work',()=>{
  const result=model(workshop+`
    const [x,y]=deliveryPoint(s)
    Object.assign(s.cart,{load:2,x,y})
    for(const p of s.presses) p.made=2
    unloadCart(s,s.cart,.45)
    s=deserialize(serialize(s))
    advanceRetrofits(s,fit(s.fittings[1]).seconds)
    const time=cartUnloadDays(s)
    const [first,second]=packingTimes(s,0,10*MONTH,()=>0)
    if(Math.abs(first-(.5*time+.1))>1e-8||Math.abs(second-(1.5*time+.1))>1e-8)
      throw Error('incorrect arrival')
    const half=s.cart.handoff
    unloadCart(s,s.cart,.49*time)
    if(s.cart.load!==2||s.waiting) throw Error('premature handoff')
    unloadCart(s,s.cart,.02*time)
    ;[half,s.cart.load,s.waiting,s.cart.handoff]
  `)
  assert.deepEqual([...result],[.5,1,1,0])
})

test('a second handler uses the same inlet and cannot unload through a full buffer',()=>{
  const result=model(workshop+`
    Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
    if(!hire(s,0)) throw Error('hire')
    const w=s.workers.at(-1)
    advanceRetrofits(s,fit(s.fittings[1]).seconds)
    moveLoad(s.cart,w,1)
    unloadCart(s,w,.42)
    s.waiting=bufferLimit(s,'pack')
    const before=w.handoff
    if(unloadCart(s,w,1)||w.handoff!==before||mainTransit(s)!==1) throw Error('overfilled')
    s.waiting--
    const done=unloadCart(s,w,.42)
    ;[done,mainTransit(s),s.waiting===bufferLimit(s,'pack'),w.handoff]
  `)
  assert.deepEqual([...result],[true,0,true,0])
})

test('removing a conveyor cannot mix eleven earlier packs with the final pack of the outgoing lot',()=>{
  const results=model(`
    let s=automatedShift(null,0,112350)
    legacyPickup(s)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    buildDoor(s,6)
    s.autoOrder=false
    s.money=8000
    s.stock[0]+=80
    grantTechnology(s,9)
    const advance=until=>{
      for(let i=0;i<180*secondsPerDay/step;i++) {
        if(until()) return
        tick(s,step/secondsPerDay,true)
      }
      throw Error('Timed out')
    }
    advance(()=>loadedMain(s)+s.packed+s.lift.load>=7)
    if(!addBuilding(s,remedySite(s,'conveyor','pack',[9,7]).cells[0])) throw Error('Belt')
    selectOrder(s,{...marketLot(s,0),qty:24,routeLine:0})
    advance(()=>s.runout)
    const old=s.runout.sample,qty=loadedMain(s)+s.packed+s.lift.load
    const saved=serialize(s)
    const rows=[]
    for(const reload of [false,true]) {
      if(reload) s=deserialize(saved)
      sellBuilding(s,s.objects.find(o=>o.type==='conveyor'))
      if(reload) s=deserialize(serialize(s))
      const gone=!s.runout.sample
      advance(()=>loadedMain(s)+s.packed+s.lift.load===120)
      rows.push([old.qty,qty,gone,!s.rates[0],s.previousRates[0].length>0,s.runout.sample?.qty])
    }
    rows
  `)
  for(const row of results) assert.deepEqual([...row],[108,119,true,true,true,120])
})

test('resetting the pace preserves independent lines and separates transport teams by product',()=>{
  const results=model(`
    const s=startShift()
    s.floorLog={rates:{1:{current:3},2:{current:4}}}
    s.runout={product:1,sample:{time:1,qty:12}}
    s.job.sample={time:2,qty:0}
    s.rates={0:[35]}
    s.cart.teams={1:'retired'}
    resetThroughput(s,{lineId:1})
    if(!s.runout.sample||!s.job.sample||!s.rates[0]) throw Error('Cleared the main line')
    updateTransportTeams(s)
    const result=[!s.runout.sample,!!s.job.sample,s.rates[0]?.[0]]
    resetThroughput(s,s.fittings[1])
    ;[...result,!s.job.sample,s.floorLog.rates[1].current,s.floorLog.rates[2].current]
  `)
  assert.deepEqual([...results],[true,true,35,true,0,4])
})
