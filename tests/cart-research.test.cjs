'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('seven successive process projects increase movement, packing sets and handler coverage at the same lab and on adoption',()=>{
  const results=model(`
    const rows=[]
    for(const t of cartStages) {
      const s=startShift(null,0,112350)
      const w=s.workers[2]
      if(t.id) {
        s.month=(t.year-1950)*12-10
        s.money=9000
        adoptStandards(s)
        if(techIssue(s,t.id)||requirements(t.id)[0]!==(cartStages[t.art-1].id||0)) throw Error(t.name)
        learn(s,t.id)
        while(s.research) monthEnd(s)
        if(cartStage(s)!==t) throw Error('project')
        const old=startShift(null,0,112350)
        old.month=(standardYear(t.id)-1950)*12-10
        adoptStandards(old)
        if(cartStage(old)!==t) throw Error('adoption')
      }
      roster(s,mapOf(s))
      const ratio=cartWalkingPace(s,w)/walkingPace(w)/(hasTech(s,14)?1.15:1)
      rows.push([t.units,t.sets,Math.round(ratio*100),mapOf(s).handlers.length].join('/'))
    }
    rows
  `)
  assert.deepEqual([...results],['12/6/100/1','14/7/115/1','16/8/150/1','20/10/180/1',
    '24/12/210/1','12/6/240/3','12/6/300/6','12/6/400/12'])
})

test('each vehicle patent speeds up every cart once until expiry, including the shared route estimate',()=>{
  const results=model(`
    cartStages.slice(1).map(stage=>{
      const s=startShift(null,0,112350),driver=s.workers[2]
      grantTechnology(s,stage.id)
      s.month=patentReview
      const speeds=()=>{
        updateSpeed(s)
        return [s.travel,cartWalkingPace(s,driver),cartTravelBoost(s)]
      }
      const base=speeds()
      s.patents={cases:{[patentKey(stage.id)]:{filed:0}}}
      const single=speeds()
      s.patents.cases.t12={filed:0}
      const both=speeds()
      s.month+=patentTerm
      const expired=speeds()
      return base.every((v,i)=>Math.abs(single[i]/v-1.15)<1e-8&&both[i]===single[i]&&expired[i]===v)
    })
  `)
  assert.deepEqual([...results],Array(7).fill(true))
})

test('one trip reserves 24 sheets, unloads 12, 8 and 4 and records only one journey across reloads',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.purchase=null
    s.stock[1]=130
    s.network.buyParts=false
    s.objects.push({...s.objects[0],x:1,y:5,assetId:++s.assetSerial})
    grantTechnology(s,76)
    const m=mapOf(s)
    roster(s,m)
    const w=m.handlers[0]
    w.agent=walkerAt(s,stockPoint(s))
    const calls=[[-cell(1,1),[1,2],12],[-cell(1,5),[3,4],8],[0,[3,5],4]].map(([to,drop,wanted])=>({
      route:{to,drop,wanted,material:1,lines:[{id:0,product:1}]},slot:'blank',team:[w]
    }))
    m.partJobs=new Map([[w.serial,calls[0]]])
    m.pickups=calls
    s.time=.5
    meterDay(s).observed=1
    partsRun(s,w,m)
    const result=[partCargo(s,w.serial),freeStock(s,0,1)]
    let d=w
    for(const call of calls) {
      const mm=mapOf(s)
      roster(s,mm)
      mm.partJobs=new Map([[d.serial,call]])
      d.agent=walkerAt(s,call.route.drop)
      partsRun(s,d,mm)
      result.push(partCargo(s,d.serial))
      s=deserialize(serialize(s))
      d=workerBySerial(s,2)
    }
    const delivered=[...haulSummary(s,90).supplies.values()]
    result.push(s.feeder.qty,s.stock[1],freeStock(s,0,1),delivered.reduce((n,r)=>n+r.trips,0),
      delivered.reduce((n,r)=>n+r.units,0))
    result
  `)
  assert.deepEqual([...results],[24,106,12,4,0,4,130,106,1,24])
})

test('extra carts move real batches and share one duty clock through a loaded reload',()=>{
  const results=model(`
    let s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoOrder=false
    s.money=10000
    grantTechnology(s,77)
    let saved=false
    for(let i=0;i<2400&&s.job;i++) {
      tick(s,.1,false)
      if(!saved&&s.cart.transit) {
        s=deserialize(serialize(s))
        saved=true
      }
    }
    const report=haulSummary(s,90)
    ;[saved,s.totalSales,s.lastBill?.qty,Math.round(report.total),report.drivers.size]
  `)
  assert.deepEqual([...results],[true,120,120,90,1])
})

test('one handler supplies machines and serves the packing benches with three separate vehicles',()=>{
  const counts=model(`
    let s=automatedShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoOrder=s.network.buyParts=false
    s.money=10000
    grantTechnology(s,77)
    let restored=false,peak=0
    for(let i=0;i<2300&&s.job;i++) {
      tick(s,.1,false)
      const active=mapOf(s).handlers.filter(r=>partCargo(s,r.serial)||driverLoad(s,r))
      peak=Math.max(peak,active.length)
      if(!restored&&active.length>=2) {
        s=deserialize(serialize(s))
        restored=true
      }
    }
    ;[restored,peak,s.totalSales,s.lastBill?.qty,Math.round(haulSummary(s,90).total)]
  `)
  assert.deepEqual([...counts],[true,3,84,84,90])
})

test('six vehicles crossing the same narrow aisle at equal speed spend less time waiting and all arrive sooner',()=>{
  const results=model(`
    function run(tech) {
      const s=startShift(null,0,112350)
      grantTechnology(s,tech)
      const m={costs:new Uint8Array(4096),busy:new Uint8Array(4096),flows:new Map(),handlers:[]}
      for(let x=-4;x<=8;x++) for(let y=-2;y<=2;y++) if(x<=0||x>=4||!y) m.costs[cell(x,y)]=10
      for(const dir of [1,-1]) for(let i=0;i<3;i++) {
        const a={...walkerAt(s,[2-dir*(2+i),0]),cargo:'trolley',targetX:2+dir*6,targetY:0}
        m.handlers.push({operatorId:i,agent:a})
      }
      const delivered=[]
      let wait=0
      for(let n=0;n<200&&m.handlers.length;n++) {
        s.time=n*.1
        m.busy.fill(0)
        for(const {agent:a} of m.handlers) m.busy[cell(a.x,a.y)]++
        cartTraffic(s,m,true)
        for(const r of m.handlers) {
          const a=r.agent
          const d=nextTile(a,m,true,true)
          if(!d) {wait++;a.wait+=.1;continue}
          a.previous=cell(a.x,a.y)
          a.x+=d[0]
          a.y+=d[1]
          a.wait=0
          if(atStation(a)) delivered.push([n,a.targetX])
        }
        m.handlers=m.handlers.filter(w=>!atStation(w.agent))
      }
      return [wait,delivered.length,delivered.at(-1)?.[0]]
    }
    ;[77,78,79].map(run)
  `)
  for(const [,n] of results) assert.equal(n,6)
  for(const i of [1,2]) {
    assert.ok(results[i][0]<results[i-1][0],JSON.stringify(results))
    assert.ok(results[i][2]<results[i-1][2],JSON.stringify(results))
  }
})

test('a blocked exit holds traffic and swarm routing reconsiders the other doorway after traffic clears',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    grantTechnology(s,79)
    const m={costs:new Uint8Array(4096),busy:new Uint8Array(4096),flows:new Map(),handlers:[]}
    for(let x=0;x<=6;x++) for(const y of [0,1,2]) if(!x||x===6||y!==1) m.costs[cell(x,y)]=10
    const a={...walkerAt(s,[0,0]),cargo:'trolley',targetX:6,targetY:0}
    m.handlers.push({operatorId:2,agent:a})
    const path=()=>{
      cartTraffic(s,m,true)
      return nextTile(a,m,true,true)?.join(',')||'-'
    }
    const result=[path()]
    m.busy[cell(6,0)]=1
    m.costs[cell(7,0)]=10
    a.targetX=7
    result.push(path())
    m.busy[cell(6,0)]=0
    result.push(path())
    for(let x=2;x<=4;x++) m.handlers.push({operatorId:x,agent:{...walkerAt(s,[x,0]),cargo:'trolley',targetX:0,targetY:0}})
    result.push(path())
    m.handlers.splice(1)
    result.push(path())
    result
  `)
  assert.deepEqual([...results],['1,0','-','1,0','0,1','1,0'])
})

test('an empty cart can reverse through a staffed handover but never into a pedestrian or another cart',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    grantTechnology(s,79)
    const m={costs:new Uint8Array(4096),busy:new Uint8Array(4096),flows:new Map(),handlers:[],roster:[]}
    for(let y=0;y<4;y++) m.costs[cell(4,y)]=10
    Object.assign(s.cart,{x:4,y:1})
    const a={x:4,y:1,cargo:'trolley',targetX:4,targetY:0,previous:cell(4,2),wait:1}
    const operator={...walkerAt(s,[4,2]),targetX:4,targetY:2}
    m.roster.push({agent:operator})
    m.busy[cell(4,2)]=1
    m.handlers.push({operatorId:2,agent:{...walkerAt(s,[4,0]),cargo:'trolley',targetX:4,targetY:3}})
    const retreat=()=>{
      cartTraffic(s,m,true)
      return nextTile(a,m,true,true)?.join(',')||'-'
    }
    const result=[retreat()]
    m.roster.push({agent:{...operator,y:3,dy:-1}})
    result.push(retreat())
    m.roster[1].agent={...operator,dy:1,frac:.15,targetY:3}
    result.push(retreat())
    const passerby=m.roster[1]
    Object.assign(passerby,{serial:4,agent:{...walkerAt(s,[4,3]),targetX:4,targetY:1,wait:2}})
    cartTraffic(s,m,true)
    walk(s,passerby,m,step/secondsPerDay)
    if(passerby.agent.dy!==-1||!passerby.agent.frac) throw Error('Pedestrian did not move')
    result.push(nextTile(a,m,true,true)?.join(',')||'-')

    // In the opposite roster order even a long wait cannot override a moving cart.
    passerby.agent={...walkerAt(s,[4,3]),targetX:4,targetY:1,wait:2}
    const cart={serial:5,agent:{...walkerAt(s,[4,1]),...a,detour:0}}
    m.roster.push(cart)
    cartTraffic(s,m,true)
    walk(s,cart,m,step/secondsPerDay)
    if(cart.agent.dy!==1||!cart.agent.frac) throw Error('Cart did not reverse')
    walk(s,passerby,m,step/secondsPerDay)
    result.push(passerby.agent.frac)
    m.roster.splice(1)
    m.handlers.push({operatorId:3,agent:{...operator,cargo:'trolley'}})
    result.push(retreat())
    result
  `)
  assert.deepEqual([...results],['0,1','-','-','-',0,'-'])
})

test('the main cart holds both tiles until it has completed its step in either direction',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    grantTechnology(s,79)
    const m={costs:new Uint8Array(4096),busy:new Uint8Array(4096),flows:new Map(),handlers:[],roster:[]}
    for(const [x,y] of cardinal) m.costs[cell(5+x,5+y)]=10
    m.costs[cell(5,5)]=10
    const check=(dx,dy,left)=>{
      m.busy.fill(0)
      Object.assign(s.cart,{x:5-dx*left,y:5-dy*left,next:left?[5,5]:null})
      const walker={serial:4,agent:{...walkerAt(s,[5+dx,5+dy]),targetX:5,targetY:5,wait:2}}
      m.roster[0]=walker
      cartTraffic(s,m,true)
      walk(s,walker,m,step/secondsPerDay)
      return [m.busy[cell(5-dx,5-dy)],walker.agent.frac>0]
    }
    cardinal.flatMap(([dx,dy])=>[.7,.3,0].map(left=>check(dx,dy,left)))
  `)
  for(let i=0;i<results.length;i++) assert.deepEqual([...results[i]],i%3===2?[0,true]:[1,false])
})

test('upgrading a loaded robot keeps it in the packing forecast and completes the deferred assignment after handover',()=>{
  const results=model(`
    let s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoOrder=false
    s.money=10000
    grantTechnology(s,77)
    for(let i=0;i<1800&&!s.cart.transit;i++) tick(s,.1,false)
    const id=s.cart.robots.find(c=>driverLoad(s,c)).serial,w=workerBySerial(s,2)
    const result=[s.cart.transit,packingTimes(s,0,30,()=>0).length-s.waiting]
    const scope={lines:[0],paths:{0:['input:blank']}}
    assignScope(s,w,scope)
    result.push(!!w.pendingScope)
    grantTechnology(s,78)
    s=deserialize(serialize(s))
    const d=workerBySerial(s,2)
    result.push(driverLoad(s,carrierBySerial(s,id)),!!d.pendingScope)
    for(let i=0;i<800&&d.pendingScope;i++) tick(s,.1,false)
    result.push(!!d.pendingScope,d.assignment?.paths?.[0][0],s.cart.transit)
    result
  `)
  assert.deepEqual([...results],[6,6,true,6,true,false,'input:blank',0])
})

test('a repeated legacy number retains both employees but owns only one identifiable fleet',()=>{
  const counts=model(`
    let s=startShift(null,0,112350)
    s.workers.push({...workerBySerial(s,2),name:'Zweite Transportkraft',post:-1})
    s=deserialize(serialize(s))
    grantTechnology(s,77)
    roster(s,mapOf(s))
    const copy=deserialize(serialize(s))
    const vehicles=copy.cart.robots
    ;[copy.workers.filter(w=>w.serial===2).length,vehicles.length,new Set(vehicles.map(r=>r.serial)).size]
  `)
  assert.deepEqual([...counts],[2,2,2])
})

test('no vehicle starts another pickup on the old route while the handler changes to supply only',()=>{
  const ok=model(`
    let s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoOrder=false
    s.money=10000
    grantTechnology(s,77)
    const driver=()=>workerBySerial(s,2)
    for(let i=0;i<1800;i++){
      tick(s,.1,false)
      if(!onLineTrip(s,driver())&&s.cart.transit) break
    }
    const loaded=s.cart.robots.find(r=>driverLoad(s,r)).serial
    assignScope(s,driver(),{lines:[0],paths:{0:['input:blank']}})
    s=deserialize(serialize(s))
    if(!driver().pendingScope) throw Error('missing deferred assignment')
    for(let i=0;i<800&&driver().pendingScope;i++) {
      tick(s,.1,false)
      if(s.cart.load||s.cart.transit!==driverLoad(s,carrierBySerial(s,loaded))) throw Error('new pickup')
    }
    !driver().pendingScope&&driver().assignment.paths[0][0]==='input:blank'&&!s.cart.transit
  `)
  assert.equal(ok,true)
})
