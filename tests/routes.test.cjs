const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a priority pickup uses a small vehicle, protects the reserve and records the other missed load',()=>{
  const results=model(`
    const s=startShift(),n=s.network,p=plantAt(s,1)
    for(const id of [1,2,3]) plantAt(s,id).owned=true
    p.stock[0]=10
    for(const to of [2,3]) n.routes.push({from:1,to,type:1,material:0,priority:to===3,auto:true,reserve:6,interval:2})
    const before=s.money
    runServices(s)
    const t=n.trips[0]
    const copy=deserialize(serialize(s))
    runServices(copy)
    const first=[t.to,t.qty,t.type,t.fee,p.stock[0],before-s.money,n.routes[0].missed,n.routes[1].next,
      serialize(copy)===serialize(s)]
    copy.month++
    plantAt(copy,1).stock[0]=30
    runServices(copy)
    const skipped=copy.network.trips.length
    copy.month++
    runServices(copy)
    ;[...first,skipped,copy.network.trips[1].qty,copy.network.routes[1].missed]
  `)
  assert.deepEqual([...results],[3,4,0,1,6,1,'stock',2,true,1,24,'busy'])
})

test('changing and cancelling future journeys never modifies paid cargo, even across a handover',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    p.owned=true
    const before=s.money
    const rule={from:1,to:0,type:1,material:0,limit:12,interval:3,priority:true}
    setService(s,rule)
    const cargo=JSON.stringify(s.network.trips[0])
    setService(s,{...rule,limit:6,interval:2})
    const copy=deserialize(serialize(s))
    const next=copy.network.routes[0].next
    toggleRoute(copy,1,0,0,1)
    runServices(copy)
    const trip=copy.network.trips[0]
    const paid=JSON.stringify(trip)===cargo
    for(let i=0;i<1200&&!trip.returning;i++) drive(copy,trip,step)
    const saved=deserialize(serialize(copy))
    for(let i=0;i<1200&&saved.network.trips.length;i++) drive(saved,saved.network.trips[0],step)
    ;[paid,next,copy.network.routes.length,saved.network.mileage,saved.stock[0],p.stock[0],before-saved.money]
  `)
  assert.deepEqual([...results],[true,2,0,1,12,12,3])
})

test('old services stay monthly and stock, capacity, access and cash exceptions create no charge',()=>{
  const results=model(`
    const s=startShift()
    for(const id of [1,2]) plantAt(s,id).owned=true
    s.network.routes.push({from:1,to:2,type:0,material:0})
    const copy=deserialize(serialize(s)),r=copy.network.routes[0],target=plantAt(copy,2)
    const before=copy.money
    target.stock[2]=90
    runServices(copy)
    const space=r.missed
    target.stock[2]=0
    target.open=false
    copy.month++
    runServices(copy)
    const closed=r.missed
    target.open=true
    copy.month++
    copy.money=0
    runServices(copy)
    const cash=r.missed
    const pending=copy.network.trips.length
    copy.money=before
    copy.month++
    runServices(copy)
    ;[space,closed,cash,pending,r.next,copy.network.trips[0].qty,before-copy.money]
  `)
  assert.deepEqual([...results],['space','closed','cash',0,4,6,1])
})

test('the importer rejects forged limits and schedules as well as a dispatch without control',()=>{
  const results=model(`
    const s=startShift()
    const rule={from:1,to:0,type:1,material:0}
    const refused=!setService(s,rule)
    plantAt(s,1).owned=true
    const cases=[{interval:0},{limit:500},{priority:4},{reserve:-1},{auto:1},{next:8},{missed:'typo'}]
    ;[refused,...cases.map(settings=>{
      s.network.routes=[{...rule,...settings}]
      try { deserialize(serialize(s)) } catch {return true}
      return false
    })]
  `)
  assert.ok(results.every(Boolean))
})
