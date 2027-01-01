'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.money=8000
  s.autoOrder=false
  s.network.holiday='verpasst'
  const buy=(key,size)=>buyMotor(s,motorQuote(s,key,size).token)
  const reload=()=>s=deserialize(serialize(s))
  const advance=year=>{
    s.month=releaseMonth(year,6)
    s.time=s.month*MONTH+5
    s.job.due=s.month+12
  }
`

test('a later decade offers the latest model without changing existing vehicles or charging twice',()=>{
  const values=model(workshop+`
    const initial=s.assetValue
    const stale=motorQuote(s,'lift',1)
    advance(1978)
    reload()
    const before=serialize(s)
    const q=motorQuote(s,'lift',0)
    const pure=before===serialize(s)
    const old=buyMotor(s,stale.token)
    s.money=q.cost-.01
    const broke=buyMotor(s,q.token)
    s.money=q.cost
    const ok=buyMotor(s,q.token),again=buyMotor(s,q.token)
    const balance=s.money
    s.money=2000
    const large=buy('lift',2)
    advance(2019)
    reload()
    const latest=motorQuote(s,'lift',2)
    ;[pure,old,broke,ok,again,balance,large,ownedMotor(s,'lift').year,latest.next.year,
      !!motorQuote(s,'lift',1),s.assetValue-initial,liftLimit(s),truckLimit(s),ownedMotor(s,'fleet').year]
  `)
  assert.deepEqual([...values],[true,false,false,true,false,0,true,1970,2010,false,160,24,48,1950])
})

test('the forklift finishes its old trip before taking four pallets on the next one',()=>{
  const values=model(workshop+`
    s.packed=s.atLift=24
    s.purchase=null
    s.stock[0]=0
    const run=until=>{
      for(let i=0;i<1800&&!until();i++) tick(s,step/secondsPerDay,false)
      if(!until()) throw Error('forklift stopped')
    }
    run(()=>s.lift.load>0)
    const amount=s.lift.load
    buy('lift',2)
    reload()
    const first=liftLimit(s)
    run(()=>s.delivered===12)
    const next=liftLimit(s)
    s.packed=s.atLift=24
    run(()=>s.lift.load===24)
    reload()
    run(()=>s.delivered>=36)
    ;[amount,first,next,s.delivered,s.packed,s.atLift,s.lift.load]
  `)
  assert.deepEqual([...values],[12,12,24,36,0,0,0])
})

test('a supplier keeps the booked model over New Year, unloading and reload',()=>{
  const values=model(workshop+`
    advance(1999)
    s.month=releaseMonth(2000)-1
    s.time=(s.month+1)*MONTH-1
    Object.assign(s,{purchase:null,lastReceipt:0,autoBuy:false,talks:false})
    s.available[0]=120
    s.stock.fill(0)
    if(!orderMaterials(s,12,0)) throw Error('December order missing')
    for(let i=0;i<500&&year(s)<2000;i++) tick(s,step/secondsPerDay,false)
    reload()
    const first=supplierYear(s,s.purchase)
    s.available[0]=120
    if(!orderMaterials(s,12,0)) throw Error('January order missing')
    for(let i=0;i<5000&&s.lastReceipt===0;i++) tick(s,step/secondsPerDay,false)
    reload()
    const leaving=s.unloadYear,next=supplierYear(s,s.purchaseQueue[0])
    delete s.unloadYear
    reload()
    ;[first,leaving,next,motorYear(s)]
  `)
  assert.deepEqual([...values],[1990,1990,2000,2000])
})

test('waiting at the dock cannot age an imported truck without a booking date',()=>{
  const values=model(workshop+`
    advance(2000)
    const boundary=releaseMonth(2000)*MONTH
    s.time=boundary+7.999
    s.month=Math.floor(s.time/MONTH)
    const older={product:0,vendor:0,dock:6,qty:12,arrives:s.time}
    s.purchase={...older}
    s.purchaseQueue=[{...older}]
    reload()
    const before=supplierYear(s,s.purchase)
    s.lift.targetDock=6
    s.nextCheck=s.time+1
    for(let i=0;i<2;i++) tick(s,step/secondsPerDay,false)
    if(s.purchase.arrives<=boundary+8||!receivingPosition(s)) throw Error('Expected delay at the dock')
    reload()
    ;[before,...supplierPurchases(s).map(p=>supplierYear(s,p))]
  `)
  assert.deepEqual([...values],[1990,1990,1990])
})

test('an older save keeps the empty supplier on the receipt decade until it leaves',()=>{
  const values=model(workshop+`
    advance(1999)
    const boundary=releaseMonth(2000)*MONTH
    Object.assign(s,{month:releaseMonth(2000)-1,time:boundary-.005,purchase:null,
      lastReceipt:boundary-.04,autoBuy:false,nextCheck:boundary+1})
    reload()
    const before=supplierYear(s,s.purchase)
    tick(s,step/secondsPerDay,false)
    reload()
    if(!receivingPosition(s)||year(s)!==2000) throw Error('Expected the return to cross New Year')
    const after=supplierYear(s,s.purchase)
    s.time+=receivingDeparture/secondsPerDay
    ;[before,after,supplierYear(s,s.purchase)]
  `)
  assert.deepEqual([...values],[1990,1990,2000])
})

test('a truck in traffic keeps its load, geometry and clock until the next departure',()=>{
  const values=model(workshop+`
    advance(1996)
    buy('truck',1)
    s.delivered=72
    collectGoods(s)
    s.time+=.52
    const old=truckAge(s),pose=shippingPosition(s)
    advance(2016)
    s.shipment.departed=s.time-.52
    buy('truck',2)
    reload()
    const age=truckAge(s)
    const trip=s.shipment
    const same=Math.abs(age-old)<.00001&&Math.abs(pose.y-shippingPosition(s).y)<.00001
    const waiting=truckWait(s)
    s.time+=waiting/secondsPerDay+.001
    const ready=shippingTruckReady(s)
    ;[same,trip.motor.year,trip.n,trip.total,ready,truckLimit(s),truckPeriod(s)<truckTurnaround*motorTime(trip.motor),s.accounts.length]
  `)
  assert.deepEqual([...values],[true,1990,72,72,true,96,true,0])
})

const plant=workshop+`
  const p=plantAt(s,1)
  tradeShares(s,p,51)
  p.stock[0]=84
  const r={from:1,to:0,material:0,type:1}
`
test('inter-plant loads honor reserves, saved limits and automatic car selection after a trade-in',()=>{
  const result=model(plant+`
    const limited=fleetEstimate(s,r,foundingMotor)
    s.purchase=null
    const before=fleetEstimate(s,r,foundingMotor)
    const after=fleetEstimate(s,r,motorQuote(s,'fleet',1).next)
    setService(s,{...r,limit:12,reserve:6})
    const t=s.network.trips[0]
    const age=deliveryClock(t).duration
    buy('fleet',2)
    reload()
    const active=s.network.trips[0]
    const stock=s.stock[0]||0
    for(let i=0;i<3000&&s.network.trips.length;i++) drive(s,active,.1)
    const limit=shipmentQuote(s,s.network.routes[0]).qty
    const full=shipmentQuote(s,r).qty
    const small=shipmentQuote(s,{...r,auto:true,reserve:67})
    const sent=sendShipment(s,r)
    reload()
    ;[limited.units,limited.trips,before.trips,after.trips,active.qty,deliveryClock(t).duration===age,s.stock[0]-stock,
      limit,full,small.qty,small.type,sent,s.network.trips[0].qty,tripLimit(s.network.trips[0])]
  `)
  assert.deepEqual([...result],[60,3,4,3,12,true,12,12,48,5,0,'',48,48])
})

test('a later works model shortens only the next journey, in both the clock and the actual drive',()=>{
  const result=model(plant+`
    advance(2005)
    dispatchTrip(s,1,0,0,1)
    const old=deliveryClock(s.network.trips[0]).duration
    buy('fleet',0)
    reload()
    const duration=deliveryClock(s.network.trips[0]).duration
    const driveHome=()=>{
      let i=0
      const t=s.network.trips[0]
      while(s.network.trips.length&&i<5000) {drive(s,t,.02);i++}
      return i
    }
    const before=driveHome()
    dispatchTrip(s,1,0,0,1)
    const present=deliveryClock(s.network.trips[0]).duration
    const after=driveHome()
    ;[old===duration,present<old,after<before,before<5000,s.network.mileage]
  `)
  assert.deepEqual([...result],[true,true,true,true,2])
})

test('invalid equipment, future models and hidden extra capacity cannot enter a save',()=>{
  for(const change of [
    's.motorPool={lift:{year:1960,size:0}}','s.motorPool={truck:{year:1950,size:3}}',
    's.motorPool={car:foundingMotor}','s.lift.motor=foundingMotor',
    's.lift.load=18','dispatchTrip(s,1,0,0,1);s.network.trips[0].qty=36',
    'dispatchTrip(s,1,0,0,0);s.network.trips[0].motor=foundingMotor'
  ]) assert.throws(()=>model(plant+change+';reload()'),/Dateiformat/)
})

test('two packing lines fill the upgraded truck, keep six-unit steps and bill both customers once',()=>{
  const counts=model(workshop+`
    s.skills.push(1)
    s.talks=false
    s.stock[0]=s.stock[1]=100
    s.purchase=null
    s.feeder={product:0,qty:24}
    Object.assign(s.job,{qty:84,price:5,due:12})
    hireLineCrew(s)
    const machine=installBuilding(s,footprint('finish-metal',8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,machine,bench,1)) throw Error('missing second line')
    startSideOrder(s,s.lines[0],{...s.contracts[1],name:'Versandhaus Eil & Weile',qty:72,due:12,price:8})
    buy('truck',1)
    buy('lift',1)
    const steps=handlingSteps(s.job,0).total
    const packed=[0,0],paid=new Set()
    let mixed=0
    for(let i=0;i<6000&&paid.size<2;i++) {
      const prior=s.shipment
      tick(s,.1,false)
      if(s.shipment===prior) continue
      const {items,n,total}=s.shipment
      if(n>total||total!==72||n!==items.reduce((sum,o)=>sum+o.now,0)) throw Error('wrong manifest')
      if(items.length>1&&n===72) mixed++
      for(const row of items) {
        packed[row.product]+=row.now
        const bills=s.accounts.filter(a=>a.lotId===row.lotId)
        if(row.done<row.qty?bills.length:bills.length!==1||paid.has(row.lotId)) throw Error('wrong payment')
        if(bills.length) paid.add(row.lotId)
      }
      reload()
    }
    ;[steps,...packed,paid.size,mixed>0]
  `)
  assert.deepEqual([...counts],[14,84,72,2,true])
})

test('a dedicated pickup keeps its clock while future side pallets use the newly purchased forklift',()=>{
  const results=model(workshop+`
    advance(2005)
    s.skills.push(1,12)
    hireLineCrew(s)
    const machine=installBuilding(s,footprint('finish-metal',8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,machine,bench,1)) throw Error('missing second line')
    const line=s.lines[0]
    const before=sideDispatchTiming(s,line,24).days
    s.lift.progress=.2
    const old=liftTravelDays(s)
    buy('lift',2)
    const during=sideDispatchTiming(s,line,24).days
    const pickup=routePace(s,line,12).load
    s.sideDispatch={lotId:line.lotId,n:6,stage:'stage'}
    const staged=sideDispatchTiming(s,line,6,{live:true}).days
    s.lift.progress=0
    delete s.lift.motor
    const after=sideDispatchTiming(s,line,24).days
    ;[pickup,before>after,during===after,staged===.8*old+liftTravelDays(s)]
  `)
  assert.deepEqual([...results],[4.5,true,true,true])
})

test('shipping quotes count only working lines and report a standstill when neither can produce',()=>{
  const results=model(workshop+`
    s.skills.push(1)
    hireLineCrew(s)
    const machine=installBuilding(s,footprint('finish-metal',8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,machine,bench,1)) throw Error('missing second line')
    startSideOrder(s,s.lines[0],{...s.contracts[1],name:'Probe',qty:72,due:12,price:8})
    tick(s,.1,false)
    const quote=key=>shippingEstimate(s,key,motorQuote(s,key,2))
    const both=quote('lift').before
    machine.stopped=true
    const main=quote('lift').before
    for(const p of s.presses) p.stopped=true
    const stopped=quote('lift').issue
    reload()
    const saved=quote('truck').issue
    lineMachine(s,s.lines[0].id).stopped=false
    const side=quote('lift').before
    const expected=Math.floor(routePace(s,s.lines[0],1).rate)
    ;[both>main&&main>0,both>side&&side>0,side===expected,stopped,saved]
  `)
  assert.deepEqual([...results],[true,true,true,'Stillstand','Stillstand'])
})
