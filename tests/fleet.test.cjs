const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const setup=`
  let s=startShift(null,0,112350)
  s.money=100000
  for(const id of [1,2,3]) {
    const p=plantAt(s,id)
    tradeShares(s,p,51)
    p.stock.fill(0)
    p.stock[0]=42
  }
  const route=from=>({from,to:0,material:0,type:1,auto:true,limit:6,interval:1})
  const reload=()=>s=deserialize(serialize(s))
  function sell(id) {
    const c=transferCar(s,id)
    return tradeVehicle(s,fleetOffer(s,id,c.type,c.model.size,true).token)
  }
  function finish(t,unload=false) {
    for(let i=0;i<2000&&s.network.trips.includes(t)&&!(unload&&t.returning);i++) drive(s,t,.1)
    if(unload?!t.returning:s.network.trips.includes(t)) throw Error('Trip did not finish')
  }
`
test('one estate car serves three connections in priority order, including empty returns and reload',()=>{
  const results=model(setup+`
    sell(2)
    const cash=s.money,stock=s.stock[0]
    setService(s,route(1))
    setService(s,route(2))
    setService(s,{...route(3),priority:true})
    reload()
    const first=s.network.trips[0]
    finish(first,true)
    const out=[s.network.mileage,s.network.trips.length,sell(1),cash-s.money,plantAt(s,3).stock[0]]
    reload()
    finish(s.network.trips[0])
    out.push(s.network.trips[0].from,s.network.trips[0].vehicle,cash-s.money)
    finish(s.network.trips[0])
    out.push(s.network.trips[0].from)
    finish(s.network.trips[0])
    reload()
    ;[...out,s.network.mileage,s.network.trips.length,s.stock[0]-stock,cash-s.money]
  `)
  assert.deepEqual([...results],[1,1,false,1,42,3,1,2,2,3,0,18,3])
})

test('a queued one-off does not reserve anything, survives zero vehicles and checks stock and fare again',()=>{
  const results=model(setup+`
    sell(1);sell(2)
    reload()
    const q={...route(1),reserve:12}
    const cash=s.money,space=depotSpace(s,0)
    const out=[requestPickup(s,q),requestPickup(s,q),depotSpace(s,0)===space,s.money===cash]
    reload()
    plantAt(s,1).stock[0]=14
    s.money=estatePrice
    const token=fleetOffer(s,0,0,0).token
    out.push(tradeVehicle(s,token),tradeVehicle(s,token),s.network.trips.length,s.network.fleet.pending[0].missed)
    s.money=1
    retryPickups(s)
    reload()
    ;[...out,s.network.fleet.pending.length,s.network.trips[0].qty,plantAt(s,1).stock[0],s.money]
  `)
  assert.deepEqual([...results],['','busy',true,true,true,false,0,'cash',0,2,12,0])
})

test('additional vehicles enable simultaneous trips and busy or obsolete offers cannot trade a different vehicle',()=>{
  const results=model(setup+`
    const stale=fleetOffer(s,1,0,0,true)
    const token=fleetOffer(s,0,1,2).token
    const out=[tradeVehicle(s,token),tradeVehicle(s,stale.token)]
    const quote=fleetOffer(s,2,1,1)
    for(const [from,limit] of [[1,6],[2,24],[3,36]]) requestPickup(s,{...route(from),to:from%3+1,limit})
    reload()
    out.push(tradeVehicle(s,quote.token))
    ;[...out,...s.network.trips.map(t=>t.vehicle),...s.network.trips.map(t=>t.qty)]
  `)
  assert.deepEqual([...results],[true,false,false,1,2,3,6,24,36])
})

test('legacy simultaneous trips keep identities, prices, reserves and clocks without resale windfall',()=>{
  const results=model(setup+`
    const f=s.network.fleet
    tradeVehicle(s,fleetOffer(s,0,1,0).token)
    for(const from of [1,2]) dispatchTrip(s,from,0,0,1,12)
    finish(s.network.trips[0],true)
    s.network.routes.push({...route(2),limit:24,next:1},{...route(3),type:0,auto:false,next:1})
    s.motorPool={fleet:{year:1950,size:2}}
    const data=JSON.parse(serialize(s))
    delete data.state.network.fleet
    for(const t of data.state.network.trips) delete t.vehicle
    s=deserialize(JSON.stringify(data))
    const snapshot=serialize(s)
    reload()
    const cars=s.network.fleet.cars
    const old=s.network.trips.map(({vehicle,...trip})=>trip)
    const extra=cars.find(c=>c.legacy)
    ;[snapshot===serialize(s),JSON.stringify(old)===JSON.stringify(data.state.network.trips),cars.length,
      new Set(s.network.trips.map(t=>t.vehicle)).size,roadCapacity(transferCar(s,2)),fleetOffer(s,extra.id,1,2,true).credit,
      s.money===data.state.money,s.assetValue===data.state.assetValue,routeCapacity(s,s.network.routes[1])]
  `)
  assert.deepEqual([...results],[true,true,3,2,48,0,true,true,6])
})

test('usage is sampled once per game day, expires and stays attached to its own vehicle',()=>{
  const results=model(setup+`
    requestPickup(s,route(1))
    for(let day=0;day<35;day++) {
      s.time=day
      s.month=Math.floor(day/MONTH)
      observeFleet(s);observeFleet(s)
      if(day===10) finish(s.network.trips[0])
    }
    const rows=s.network.fleet.days
    ;[rows.length,rows[0][0],rows.filter(r=>r.includes(1,1)).length]
  `)
  assert.deepEqual([...results],[30,5,6])
})

test('delivered stock keeps the original carrying capacity after sale and reload',()=>{
  const results=model(setup+`
    const p=plantAt(s,1)
    sellDepot(s,1,0,p.stock[0])
    p.wholesale=false
    operatePlant(s,p)
    s.stock[0]=2
    s.purchase=null
    if(!dispatchTrip(s,1,0,0,1)) throw Error('Truck failed to start')
    finish(s.network.trips[0])
    const out=[sell(2),s.stock[0],fleetLimit(s)]
    reload()
    out.push(s.stock[0],chainProgress(s).qty)
    const lot=s.siteLedger.home.find(r=>r.shipment).shipment
    delete lot.capacity
    reload()
    ;[...out,s.stock[0],chainProgress(s).qty,s.network.fleet.cars.length]
  `)
  assert.deepEqual([...results],[true,26,6,26,24,26,24,1])
})
