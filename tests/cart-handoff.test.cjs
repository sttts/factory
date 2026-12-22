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
