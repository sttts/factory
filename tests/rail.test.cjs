const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a siding needs the technology and cash and is capitalised once',()=>{
  const results=model(`
    const s=startShift()
    s.money=1000
    const locked=!buildRail(s)
    s.network.upgrades.push(railTech)
    s.money=railCost-1
    const poor=!buildRail(s)
    s.money=1000
    const worth=wealth(s)
    const built=buildRail(s)
    ;[locked,poor,built,buildRail(s),s.money,worth===wealth(s)]
  `)
  assert.deepEqual([...results],[true,true,true,false,460,true])
})

test('a prepaid train reserves space, releases one car per drop and returns empty',()=>{
  const results=model(`
    const s=startShift()
    s.money=1000
    s.network.upgrades.push(railTech)
    buildRail(s)
    s.available[0]=100
    railAction(s,'railCars','3')
    const noRoom=!orderRail(s)
    railAction(s,'railCars','2')
    const sent=orderRail(s)
    const blocked=!orderRail(s)
    const origin=railPosition(s.rail.train)
    const before=[storage(s).free,railInbound(s,0),railInbound(s,1),s.available[0],s.money]
    const worth=wealth(s)
    advanceRail(s,18.8)
    const parked=railPosition(s.rail.train)
    const atStop=s.stock[0]
    advanceRail(s,.2)
    const mid=[s.stock[0],railInbound(s),storage(s).free,wealth(s)===worth]
    s.strike=1
    advanceRail(s,20)
    const paused=s.rail.train.elapsed===19
    s.strike=0
    advanceRail(s,6)
    const unloaded=[s.stock[0],railInbound(s),s.rail.received,storage(s).free,wealth(s)===worth]
    advanceRail(s,10)
    const reverse=railPosition(s.rail.train)
    advanceRail(s,7)
    ;[noRoom,sent,blocked,...before,atStop,...mid,paused,...unloaded,origin<reverse&&reverse<parked,s.rail.train,s.stock[0]]
  `)
  assert.deepEqual([...results],[true,true,true,12,48,0,52,406,0,24,24,12,true,true,48,0,48,12,true,true,null,48])
})

test('reordering respects road freight, supplier stoppages, available stock and train capacity',()=>{
  const results=model(`
    const s=startShift()
    s.network.upgrades.push(railTech)
    s.money=1000
    buildRail(s)
    railAction(s,'railAuto','1')
    railAction(s,'railAuto','1')
    advanceRail(s,step)
    const noDuplicate=!s.rail.train
    s.purchase=null
    s.embargo=s.vendor
    const embargo=!orderRail(s)
    s.embargo=-1
    s.available[0]=47
    const short=!orderRail(s)
    s.available[0]=48
    s.money=53
    const poor=!orderRail(s)
    s.money=54
    s.time+=2
    advanceRail(s,step)
    ;[noDuplicate,embargo,short,poor,s.money,s.available[0],inbound(s,0,0)]
  `)
  assert.deepEqual([...results],[true,true,true,true,0,0,48])
})

test('saving mid-unload preserves the manifest even if the next order changes',()=>{
  const results=model(`
    const s=startShift()
    s.network.upgrades.push(railTech)
    s.money=2000
    s.skills.push(2)
    s.available[2]=80
    buildRail(s)
    railAction(s,'railMaterial','2')
    railAction(s,'railOrder')
    for(let i=0;i<60*20;i++)tick(s,step/secondsPerDay)
    railAction(s,'railMaterial','0')
    railAction(s,'railCars','1')
    const copy=deserialize(serialize(s))
    const halfway=copy.rail.train.unloaded===1&&copy.stock[2]===24
    for(let i=0;i<60*25;i++) {tick(s,step/secondsPerDay);tick(copy,step/secondsPerDay)}
    ;[serialize(copy),serialize(s),halfway,s.stock[2],s.rail.received,s.rail.train]
  `)
  assert.deepEqual(JSON.parse(results[0]),JSON.parse(results[1]))
  assert.deepEqual([...results.slice(2)],[true,48,48,null])
})

test('an imported train cannot claim nonexistent cargo or replay an unload',()=>{
  for(const payload of ['t.cars=4','t.product=200','t.elapsed=-2','t.unloaded=1','t.elapsed=20','s.stock[0]=180']) {
    assert.throws(()=>model(`
      const s=startShift()
      s.money=2000
      s.network.upgrades.push(railTech)
      buildRail(s)
      orderRail(s)
      const t=s.rail.train
      `+payload+';deserialize(serialize(s))'),/Dateiformat/)
  }
})
