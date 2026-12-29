'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a new company and a commissioned line start on stock, full loads and no mandate',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.skills.push(1)
    s.money=5000
    const plan=parallelPlan(s,1)
    if(!orderRemodel(s,plan.plan)) throw Error('build')
    s=deserialize(serialize(s))
    const defaults=[s,...s.lines].every(owner=>owner.collection==='full'&&!owner.drum&&!owner.routesPolicy&&!owner.authority)
    ;[defaults,releaseMode(s,null),releaseMode(s,s.lines[0]),s.lines.length]
  `)
  assert.deepEqual([...results],[true,'push','push',1])
})

test('temporary room cannot shrink the agreed lot, but an actual remainder or release limit can',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    s.money=5000
    arrangeWorkshop(s,0)
    s.skills.push(1)
    orderRemodel(s,parallelPlan(s,1).plan)
    const line=s.lines[0],limit=bufferLimit(s,'line-'+line.id)
    Object.assign(line,{remaining:30,parts:4,packed:limit-2,transit:1})
    const amounts=['now','half','full'].map(rule=>outputPickup(s,line,rule).take)
    delete line.collection
    amounts.push(outputPickup(s,line).take)
    line.collection='full'
    line.packed=line.transit=0
    line.releaseMode='half'
    amounts.push(outputPickup(s,line).take,releaseHeld(s,line))
    line.parts=3
    amounts.push(releaseHeld(s,line),outputPickup(s,line).take)
    line.remaining=3
    amounts.push(outputPickup(s,line).take,pickupPlan('half',5,2,5).take,pickupPlan('half',5,4,5).take)
    amounts
  `)
  assert.deepEqual([...results],[1,0,0,1,4,true,false,0,3,0,4])
})

test('manual changes preserve a route override, revoke only that mandate and keep a remembered drum',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    s.authority={loads:true,drum:true,buffer:true,release:true}
    s.routesPolicy={cart:'now'}
    changeControl(s,null,'drum','pack',true)
    changeControl(s,null,'release','rope',true)
    changeControl(s,null,'buffer','large',true)
    changeControl(s,null,'loads','half')
    changeControl(s,null,'release','pull')
    const copy=deserialize(serialize(s))
    ;[ruleFor(copy,null,'cart'),ruleFor(copy,null,'blank'),copy.productionMode,copy.drum,copy.reserveSize,
      Object.keys(copy.authority).sort().join(','),plannedRelease(8,1,2),plannedRelease(8,1,3)]
  `)
  assert.deepEqual([...results],['now','half','pull','pack','large','buffer,drum',5,4])
})

test('age, distance and a threatened station order eligible visits with stable ties',()=>{
  const results=model(`
    const calls=[{key:'a',since:1,distance:8},{key:'b',since:3,distance:1},
      {key:'d',since:2,distance:3,threat:true},{key:'c',since:2,distance:3,threat:true}]
    for(const c of calls) c.threat=!!c.threat
    Object.keys(visitRules).map(rule=>[...calls].sort((a,b)=>compareVisit(rule,a,b)).map(c=>c.key).join(''))
  `)
  assert.deepEqual([...results],['acdb','bcda','cdab'])
})

test('rolling dispatch history splits mixed departures once and separates unknown periods from zero',()=>{
  const results=model(`
    const s=startShift()
    s.time=12*MONTH+5
    s.month=12
    s.volumes=Array.from({length:12},(_,i)=>({month:12-i,loads:[],main:{}}))
    s.previousVolume={month:0,loads:[],main:{}}
    s.settlements.rows.push({lotId:24,line:1})
    s.volumes[0].loads.push({day:3,qty:24,lot:24},{day:3,qty:12,line:0})
    s.volumes[1].loads.push({day:6,qty:24,line:0},{day:5,qty:21,line:0})
    s.volumes[2].loads.push({day:5,qty:18,line:0})
    const h=dispatchHistory(s)
    const line=dispatchHistory(s,{id:1,shipmentStart:s.time-20})
    s.volumes.length=2
    const old=dispatchHistory(s)
    ;[...h.points.slice(-3),h.quarter,h.year,h.points[0],line.points.at(-1),line.points.at(-2),line.days,
      old.days,old.points.at(-3),old.year]
  `)
  assert.deepEqual([...results],[18,21,36,25,6.25,0,24,null,20,35,null,null])
})

test('every release policy and drum delivers the final partial load across a reload',()=>{
  const results=model(`
    const runs=[]
    for(const rule of ['push','half','pull',...stageKeys]) {
      let s=automatedShift(null,0,112350)
      s.money=5000
      s.autoOrder=false
      buildDoor(s,6)
      s.job.qty=47
      const drum=stageKeys.includes(rule)
      changeControl(s,null,'release',drum?'rope':rule)
      if(drum) changeControl(s,null,'drum',rule)
      let saved=false
      for(let i=0;i<3200&&s.job;i++) {
        tick(s,.1,false)
        if(!saved&&s.cart.load) {
          s=deserialize(serialize(s))
          saved=true
        }
      }
      runs.push([rule,saved,s.delivered,dispatchHistory(s).points.reduce((a,b)=>a+b,0)])
    }
    runs
  `)
  for(const [rule,saved,delivered,total] of results) assert.deepEqual([saved,delivered,total],[true,47,47],rule)
})

test('small transfers can save a deadline or spend a round trip on an almost empty cart',()=>{
  const results=model(`
    function ship(n,rule) {
      const s=automatedShift(null,0,112350)
      s.autoOrder=false
      s.money=5000
      buildDoor(s,6)
      s.job.qty=n
      changeControl(s,null,'loads',rule)
      let trips=0
      for(let i=0;i<1000&&s.job;i++) {
        const before=s.cart.load
        tick(s,.1,false)
        if(!before&&s.cart.load) trips++
      }
      if(s.delivered!==n||s.job) throw Error(rule+' did not finish '+n)
      return [trips,Math.round(s.time*10)/10]
    }
    ;[7,12].flatMap(n=>['now','full'].map(rule=>ship(n,rule)))
  `)
  assert.deepEqual(structuredClone(results),[[3,23.5],[2,25.6],[4,30.8],[2,27.4]])
})

test('the first line does not reset a shared carrier or grant a manager authority on hire',()=>{
  const flags=model(`
    let s=startShift(null,0,112350)
    s.money=5000
    arrangeWorkshop(s,0)
    const driver=employee(s,2)
    driver.visitRule='near'
    s.skills.push(1)
    if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
    const line=s.lines[0]
    const before=[driver.visitRule,line.collection,releaseMode(s,line),!!line.authority,!!line.drum]
    appointExecutive(s,0,'production',1)
    setMandate(s,0,'production',2)
    if(delegatedControl(s)) throw Error('implicit permission')
    changeControl(s,null,'drum','cart')
    s.authority={release:true}
    const q=delegatedControl(s)
    changeControl(s,null,q.field,q.value,{...q,index:1})
    s=deserialize(serialize(s))
    const record=s.controlChange
    changeControl(s,null,'release','push')
    const manual=!!delegatedControl(s)
    s.authority={release:true,buffer:true,drum:true,loads:true}
    setMandate(s,0,'production',0)
    ;[...before,record.field,record.from,record.to,record.index,record.why,manual,!!s.authority]
  `)
  assert.deepEqual([...flags],['near','full','push',false,false,'release','push','rope',1,'cart',false,false])
})

test('one line compares equal windows and excludes other recipes and an unobserved half day',()=>{
  const values=model(`
    const s=startShift(null,0,112350)
    s.time=1
    changeControl(s,null,'loads','half')
    s.time=2
    for(let i=1;i<=4;i++) {
      const row=meterDay(s,i)
      Object.assign(row,{observed:1,'0:0:ticks':1,'0:0:ship':i,'0:1:ship':40,'1:0:ship':20,
        '0:0:total:flow:n':2,'0:0:total:flow:time':i,'0:0:a:empty':1,'0:0:b:empty':1})
    }
    const {before,after}=controlComparison(s,null)
    s.lineMeters.days.shift()
    const partial=controlComparison(s,null)
    ;[before.days,after.days,before.shipped,after.shipped,before.wait,after.flow,partial.before.days]
  `)
  assert.deepEqual([...values],[1,1,3,7,1,1.75,.5])
})

test('a waiting cart is blamed only after a reachable alternative delivery with a free driver',()=>{
  const values=model(`
    const s=startShift(null,0,112350)
    const driver=employee(s,2)
    const key='0:0:cart'
    function sample(n) {
      s.time=n/secondsPerDay
      return missedPickup(s,null,key,meterDay(s,n))
    }
    const first=sample(1)
    let late
    for(let i=2;i<=40;i++) late=sample(i)
    driver.breakEnd=s.time+4
    const busy=sample(41)
    driver.sick=3
    ;[first,late,busy,sample(42)]
  `)
  assert.deepEqual([...values],['forming','rule','occupied','absent'])
})

test('the branch clock, the protective time and Just-in-Time ordering are independent',()=>{
  const result=model(`
    const s=startShift(null,1,112350)
    grantTechnology(s,jitTech)
    s.justInTime=true
    changeControl(s,null,'release','rope')
    changeControl(s,null,'drum','pack')
    const plan=releaseSchedule(s,null)
    const branches=branchSchedule(s,null,{...plan,travel:1,next:8,protection:2})
    const t=deserialize(serialize(s))
    changeControl(t,null,'release','half')
    ;[branches.length,branches.every(b=>b.due===5-b.trip),plannedRelease(8,1,1),t.drum,t.productionMode,useJit(t),
      outputLimit(t,null),changeControl(t,{id:1},'drum','lift')]
  `)
  assert.deepEqual([...result],[2,true,6,'pack','half',true,3,undefined])
})
