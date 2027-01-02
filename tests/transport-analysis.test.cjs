'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const workshop=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.talks=false
  s.money=8000
  function hireDriver() {
    Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
    if(!hire(s,0)) throw Error('hire')
    return s.workers.at(-1)
  }
  function check(report) {
    let days=report.idle
    for(const l of report.lines.values()) {
      const t=Object.values(l.activities).reduce((v,k)=>v+k.time,0)
      if(Math.abs(l.time-t)>1e-6) throw Error('line total')
      days+=t
    }
    if(Math.abs(days-report.total)>1e-6) throw Error('crew total')
  }
`

test('the forklift is not a second parts cart before the first roster update',()=>{
  const results=model(`
    const s=startShift(null,1,22)
    ;[...haulSummary(s,30).drivers.keys()]
  `)
  assert.deepEqual([...results],[2])
})

test('one trip survives a reload between two of the six handovers',()=>{
  const results=model(workshop+`
    let saved=false
    for(let i=0;i<350;i++) {
      tick(s,.1,false)
      if(s.cart.cartSorted===3&&!saved) {
        s=deserialize(serialize(s))
        saved=true
      }
      if(saved&&!s.cart.load) break
    }
    while(Math.abs(s.time*2-Math.round(s.time*2))>1e-6) tick(s,.1,false)
    const r=haulSummary(s,30),load=r.outputs.get('0:0')
    check(r)
    ;[saved,load.units,load.trips,load.load,Math.round(r.total*10),Math.round(s.time*10),r.lines.get(0).activities.sort.time>0]
  `)
  assert.deepEqual([...results],[true,6,1,6,results[5],results[5],true])
})

test('actual empty approaches follow the receiving line and never count as delivered parts',()=>{
  const results=model(workshop+`
    s.skills.push(1)
    s.stock[1]=100
    orderRemodel(s,parallelPlan(s,1).plan)
    for(let i=0;i<200&&s.remodel;i++) tick(s,.1,false)
    selectOrder(s,{...marketLot(s,1),qty:18})
    selectOrder(s,{...marketLot(s,0),qty:36})
    for(let i=0;i<800;i++) tick(s,.1,false)
    s=deserialize(serialize(s))
    const r=haulSummary(s,90),short=haulSummary(s,30)
    for(const report of [r,short]) check(report)
    for(const id of [0,1]) {
      const changes=r.lines.get(id).activities.change
      if(!changes.time||changes.paths.some(p=>p.from===id)) throw Error('wrong destination')
    }
    ;[Math.round(r.total),Math.round(short.total),r.outputs.get('0:0').units,r.outputs.get('1:1').units,r.outputs.get('1:1').trips]
  `)
  assert.deepEqual([...results],[90,30,30,6,1])
})

test('person days follow actual tenure and the team is exactly the sum of its carts',()=>{
  const results=model(workshop+`
    for(let i=0;i<100;i++) tick(s,.1)
    hireDriver()
    hireDriver()
    for(let i=0;i<200;i++) tick(s,.1)
    const r=haulSummary(s,90),people=[...r.drivers.keys()].map(id=>haulSummary(s,90,id))
    for(const report of [r,...people]) check(report)
    const sum=f=>people.reduce((v,p)=>v+f(p),0)
    for(const kind of haulKinds) {
      const read=p=>p.lines.get(0)?.activities[kind]?.time||0
      if(Math.abs(read(r)-sum(read))>1e-6) throw Error(kind)
    }
    const units=p=>p.outputs.get('0:0')?.units||0
    ;[people.length,Math.round(r.total),Math.round(sum(p=>p.total)),units(r)>0,units(r)===sum(units)]
  `)
  assert.deepEqual([...results],[3,70,70,true,true])
})

test('old saves do not invent history and malformed route context cannot become markup',()=>{
  const results=model(workshop+`
    for(let i=0;i<100;i++) tick(s,.1)
    for(const row of s.lineMeters.days) for(const key of Object.keys(row.values)) {
      if(/^(haul:|drop:|cartClock)/.test(key)) delete row.values[key]
    }
    employee(s,2).cartOrigin=[0,'<img>','bench']
    let rejected=false
    try {deserialize(serialize(s))} catch {rejected=true}
    if(!rejected) throw Error('accepted markup')
    employee(s,2).cartOrigin=[0,'bad key','bench']
    s=deserialize(serialize(s))
    if(employee(s,2).cartOrigin) throw Error('invalid route')
    const old=haulSummary(s,30)
    for(let i=0;i<10;i++) tick(s,.1,false)
    const after=haulSummary(s,30)
    ;[old.total,old.days,old.outputs.size,Math.round(after.total),Math.round(after.days)]
  `)
  assert.deepEqual([...results],[0,0,0,1,1])
})

test('the second pickup on the main line starts at the first press, not the packing bench',()=>{
  const results=model(workshop+`
    sharedBreaks(s,false)
    s.autoBuy=s.autoOrder=false
    s.purchase=null
    s.presses[0].access=[5,3]
    s.presses[1].access=[6,3]
    for(const p of s.presses) Object.assign(p,{made:12,buffer:6})
    Object.assign(s.cart,{x:5,y:3,pickup:0,load:0,next:null})
    employee(s,2).cartOrigin=[0,'shop','bench']
    for(let i=0;i<60;i++) tick(s,step/secondsPerDay,false)
    const r=haulSummary(s,30)
    check(r)
    const a=r.lines.get(0).activities
    ;[a.switch?.paths[0].a,a.switch?.paths[0].b,a.back?.time||0,a.loaded?.paths[0].a]
  `)
  assert.deepEqual([...results],['dieBase','dieLid',0,'dieLid'])
})

test('the stamping cart can collect only surplus sheets, including in its buffer history',()=>{
  const results=model(`
    let s=startShift(undefined,1,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoOrder=s.autoBuy=false
    s.network.buyParts=true
    s.purchase=null
    s.job.qty=12
    s.feeder={product:1,qty:0}
    const o=s.objects.find(o=>o.type==='stamp'),to=-cell(o.x,o.y)
    const port={metric:'raw:1:shop',coverage:'raw:1:shop'}
    roster(s,mapOf(s))
    const end=problemSecond(s.time),rows=[],results=[]
    for(const n of [12,15,12]) {
      s.stock[1]=n
      const values={}
      readLineStock(s,values)
      const route=partDestinations(s,mapOf(s)).find(r=>r.to===to)
      results.push(partBatch(s,route,'blank',true)?.available||0,values[port.metric])
      rows.push({day:end-2+rows.length,values})
    }
    const graph=cartHistory({...s,lineMeters:{days:rows}},employee(s,2),{key:'0:shop:'+o.assetId},port)
    ;[...results,graph?.samples.join()]
  `)
  assert.deepEqual([...results],[0,0,3,3,0,0,'0,3'])
})

test('a pickup uses the same kit priority in the live route and the opening stock after reload',()=>{
  const results=model(workshop+`
    for(let i=0;i<60;i++) tick(s,.1,false)
    const driver=employee(s,2),end=problemSecond(s.time)
    const way={key:'0:input:plane'}
    const port={metric:'shelf:plane',coverage:'shelves',kit:'kit:9'}
    const values=[12,0,0].map(n=>({observed:1,shelves:1,'kit:9':n,'shelf:plane':4}))
    s.lineMeters.days=values.map((v,i)=>({day:end-2+i,values:v}))
    s=deserialize(serialize(s))
    const graph=cartHistory(s,driver,way,port)
    s.components={9:12}
    s.network.parts={plane:4}
    const kits=pickupStock(s,10,'plane').stock
    s.components={}
    ;[graph.samples.join(),kits,pickupStock(s,10,'plane').stock]
  `)
  assert.deepEqual([...results],['12,4',12,4])
})

test('route visits use opening stocks and distinguish drivers, lines and machines after reload',()=>{
  const results=model(workshop+`
    for(let i=0;i<60;i++) tick(s,.1,false)
    const driver=employee(s,2),other=hireDriver()
    const end=problemSecond(s.time)
    const values=Array.from({length:5},(_,i)=>({observed:1,seen:1,pickup:i?0:5,drop:i}))
    const way={key:'1:shop:42'}
    const mark=(i,w,key)=>values[i]['leg:'+w.serial+':'+key+':loaded']=1
    mark(1,driver,way.key)
    mark(2,other,way.key)
    mark(3,driver,'1:shop:43')
    mark(4,driver,'0:shop:42')
    s.lineMeters.days=values.map((v,i)=>({day:end-4+i,values:v}))
    s=deserialize(serialize(s))
    const graph=(w,metric)=>cartHistory(s,w,way,{metric,coverage:'seen'})
    const pickup=graph(driver,'pickup'),drop=graph(driver,'drop')
    const flags=b=>b.visits.map(v=>+!!v).join('')
    const missing=graph(other,'pickup')
    delete s.lineMeters.days[0].values.seen
    const shortened=graph(driver,'pickup')
    ;[pickup.samples.join(),drop.samples.join(),flags(pickup),flags(drop),flags(missing),flags(shortened)]
  `)
  assert.deepEqual([...results],['5,0,0,0','0,1,2,3','1000','1000','0100','000'])
})

test('each completed leg keeps its actual detour, moving time and direction through reload and partial unloading',()=>{
  const results=model(workshop+`
    let saved=false,partial=false,distance=0,moving=0
    for(let i=0;i<800;i++) {
      const was=s.cart.distance
      tick(s,.1,false)
      if(s.cart.load&&s.cart.distance>was) {
        distance+=s.cart.distance-was
        moving+=.1
        if(!saved) {
          s=deserialize(serialize(s))
          saved=true
        }
      }
      if(!partial&&s.cart.cartSorted===3) {
        s=deserialize(serialize(s))
        partial=true
      }
      if(partial&&!s.cart.load) break
    }
    while(Math.abs(s.time*2-Math.round(s.time*2))>1e-6) tick(s,.1,false)
    const r=haulSummary(s,30),leg=r.routes.get('0:output'),ride=leg.activities.loaded
    check(r)
    ;[saved,partial,leg.deliveries,ride.trips,Math.abs(ride.tiles-distance)<1e-6,
      Math.abs(ride.moving-moving)<1e-6,leg.activities.sort.trips]
  `)
  assert.deepEqual([...results],[true,true,1,1,true,true,0])
})

test('machine and line changes are charged once to the next pickup, excluding blocked steps',()=>{
  const results=model(workshop+`
    const w=employee(s,2)
    s.time=.5
    meterDay(s).observed=1
    w.lineId=1
    w.station=2
    w.agent=walkerAt(s,[3,3])
    for(const last of [1,1,1,0,2]) {
      w.cartOrigin=[last,'store','bench']
      w.agent.wait=0
      measureHaul(s,w,.2,6)
      w.agent.wait=1
      measureHaul(s,w,.3,0)
      w.agent.wait=0
      measureHaul(s,w,.4,last===1?7:10)
      finishHaulLeg(s,w)
    }
    measureHaul(s,w,.1,3)
    const r=haulSummary(s,30),line=r.lines.get(1),a=r.routes.get('1:output').activities
    check(r)
    const c=haulChanges(a),blocked=a.blocked
    ;[r.lines.size,r.routes.size,a.switch.trips,a.change.trips,c.tiles,c.completed/c.trips,c.moving.toFixed(2),
      blocked.time,blocked.tiles,blocked.paths.every(p=>p.direction==='back'),line.time.toFixed(2)]
  `)
  assert.deepEqual([...results],[1,1,3,2,74,14.2,'3.00',1.5,0,true,'4.60'])
})

test('transport times on all three working lines reconcile with real drivers, including autonomous carts',()=>{
  const results=model(`
    let s=automatedShift(null,0,1)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    s.money=10000
    s.autoOrder=s.talks=false
    grantTechnology(s,77)

    // A reassignment may interrupt a long trip. Reconcile every step with the
    // distance on the moving cart before the dispatcher assigns its next route.
    let moved=0,rerouted=false
    const measure=measureHaul
    measureHaul=(state,w,dt,distance,unloading)=>{
      const previous=w.haulLeg,before=previous?.tiles
      measure(state,w,dt,distance,unloading)
      if(distance>0&&w.haulLeg&&(previous!==w.haulLeg||before!==w.haulLeg.tiles)) {
        moved+=distance
        if(previous&&previous!==w.haulLeg&&previous.tiles>1) rerouted=true
      }
    }

    for(let i=0;i<2;i++) {
      selectOrder(s,{...s.contracts[0],routeLine:0})
      hireLineCrew(s)
      if(!orderRemodel(s,parallelPlan(s).plan)) throw Error('line')
      selectOrder(s,{...marketLot(s,0),routeLine:s.lines[i].id})
      for(let j=0;j<500&&(s.remodel||!s.month);j++) tick(s,.1,false)
    }
    for(let i=0;i<1200;i++) {
      tick(s,.1,false)
      if(i===200) s=deserialize(serialize(s))
    }
    while(Math.abs(s.time*2-Math.round(s.time*2))>1e-6) tick(s,.1,false)
    const team=haulSummary(s,360),people=[...team.drivers.keys()].map(id=>haulSummary(s,360,id))
    const measured=[...team.lines.values()].reduce((v,line)=>v+Object.values(line.activities).reduce((n,a)=>n+a.tiles,0),0)
    if(!rerouted||Math.abs(measured-moved)>1e-6) throw Error('rerouted '+rerouted+' logged '+measured+' moved '+moved)
    for(const [key,route] of team.routes) {
      for(const [name,part] of Object.entries(route.activities)) for(const field of ['trips','time','tiles','moving','completed']) {
        const sum=people.reduce((n,r)=>n+(r.routes.get(key)?.activities[name]?.[field]||0),0)
        if(Math.abs(sum-part[field])>1e-6) throw Error(key+' '+name+' '+field)
      }
    }
    ;[0,1,2].map(id=>{
      const line=team.lines.get(id),output=team.routes.get(id+':output')
      const total=[...team.routes].reduce((n,[k,r])=>k.startsWith(id+':')?n+r.time:n,0)
      return Math.abs(total-line.time)<1e-6&&output.deliveries>0&&output.activities.loaded.tiles>0
    })
  `)
  assert.deepEqual([...results],[true,true,true])
})

test('old person-time remains on the line without inventing route distances',()=>{
  const result=model(workshop+`
    s.time=.5
    Object.assign(meterDay(s),{observed:1,'haul:2:0:loaded:0:shop:bench':.5})
    const r=haulSummary(deserialize(serialize(s)),30)
    const a=r.lines.get(0).activities.loaded
    ;[r.total,r.routes.size,a.time,a.trips,a.tiles]
  `)
  assert.deepEqual([...result],[.5,0,.5,0,0])
})
