'use strict'

// Transfer vehicles belong to the company. A trip owns a vehicle until the empty return ends.
const estatePrice=75
function startingFleet(model=foundingMotor) {
  return {serial:2,cars:[{id:1,type:0,model:foundingMotor},{id:2,type:1,model}],pending:[]}
}
function roadCapacity(car) { return car.type?motorLoad('fleet',car.model):vehicles[0].lot }
function carTrip(s,id) { return s.network.trips.find(t=>t.vehicle===id) }
function transferCar(s,id) { return s.network.fleet.cars.find(c=>c.id===id) }
function fleetLimit(s) {
  return s.network.fleet.cars.reduce((n,c)=>Math.max(n,roadCapacity(c)),0)
}
function freeCar(s,qty) {
  let best
  for(const c of s.network.fleet.cars) {
    if(roadCapacity(c)<qty||carTrip(s,c.id)) continue
    if(!best||roadCapacity(c)<roadCapacity(best)||roadCapacity(c)===roadCapacity(best)&&c.model.year>best.model.year) best=c
  }
  return best
}

// Earlier releases could have a separate vehicle on every directed connection at once.
// Reuse each founding vehicle once. Extra capacity carries no new book or resale value.
function restoreFleet(s,valid,fail) {
  const n=s.network
  if(n.fleet===undefined) {
    const model=ownedMotor(s,'fleet'),fleet=n.fleet=startingFleet(model)
    const used=new Set()
    for(const r of [...n.trips,...n.routes]) {
      const pair=r.from+'-'+r.to
      if(used.has(pair)) continue
      used.add(pair)
      let car=fleet.cars.find(c=>c.type===r.type&&!c.used)
      if(!car) {
        car={id:++fleet.serial,type:r.type,model:r.type?model:foundingMotor,legacy:true}
        fleet.cars.push(car)
      }
      car.used=true
      if(r.qty) r.vehicle=car.id
    }
    for(const c of fleet.cars) delete c.used
  }
  const f=n.fleet,ids=new Set(),busy=new Set()
  if(!f||!Number.isSafeInteger(f.serial)||f.serial<2||!Array.isArray(f.cars)||!Array.isArray(f.pending)) fail()
  for(const c of f.cars) {
    if(!c||!Number.isSafeInteger(c.id)||c.id<1||c.id>f.serial||ids.has(c.id)||![0,1].includes(c.type)||
       !valid(c.model)||!c.type&&c.model.size||c.legacy!==undefined&&c.legacy!==true) fail()
    ids.add(c.id)
  }
  for(const t of n.trips) {
    const c=transferCar(s,t.vehicle)
    if(!c||c.type!==t.type||busy.has(c.id)||t.qty>roadCapacity(c)) fail()
    if(t.motor&&(t.motor.year>c.model.year||t.motor.size>c.model.size)) fail()
    if(t.vintage!==undefined&&(c.type||!valid({year:t.vintage,size:0})||t.vintage>c.model.year||!Number.isInteger(t.departure)||t.departure>s.month||releaseMonth(t.vintage)>t.departure)) fail()
    busy.add(c.id)
  }
  const pairs=new Set()
  for(const r of f.pending) {
    if(!r||!siteOwned(s,r.from)||!siteOwned(s,r.to)||r.from===r.to||!Number.isInteger(r.material)||!products[r.material]||
       r.type!==1||r.managed!==undefined&&(r.managed!==true||!r.from||r.to!==0)||!validService(r)||r.missed!==undefined&&!Object.hasOwn(missedTrips,r.missed)||pairs.has(r.from+'-'+r.to)||!Number.isFinite(r.waiting)||r.waiting<0||r.waiting>s.time) fail()
    pairs.add(r.from+'-'+r.to)
  }
  if(f.days!==undefined&&(!Array.isArray(f.days)||f.days.length>30||f.days.some((row,i)=>!Array.isArray(row)||
    !Number.isInteger(row[0])||row[0]<0||row[0]>Math.floor(s.time)||i&&f.days[i-1][0]>=row[0]||
    row.slice(1).some(id=>!Number.isSafeInteger(id)||id< -1||id>f.serial)))) fail()
}

// One observation at each day boundary keeps the rolling sample independent of render speed.
function observeFleet(s) {
  const n=s.network,f=n.fleet,day=Math.floor(s.time)
  if(f.days?.at(-1)?.[0]===day) return
  const row=[day,...n.trips.map(t=>t.vehicle)]
  if(s.lift.progress) row.push(-1)
  if(!shippingTruckReturned(s)||loadingList(s).n) row.push(0)
  f.days??=[]
  while(f.days.length&&f.days[0][0]<=day-30) f.days.shift()
  f.days.push(row)
}

function fleetPrice(type,size) { return type?motorTypes.fleet.prices[size]:estatePrice }
function fleetOffer(s,id,type,size,sale=false) {
  const old=transferCar(s,id),year=motorYear(s)
  if(![0,1].includes(type)||!Number.isInteger(size)||size<0||size>(type?2:0)||id&&!old||sale&&!old||
    old&&(type!==old.type||size<old.model.size)) return
  const price=sale?0:fleetPrice(type,size)
  const value=old&&!old.legacy?fleetPrice(type,old.model.size):0
  const credit=value?Math.round(value*Math.max(.1,.55**((year-old.model.year)/10))):0
  const cost=price-credit,serial=s.network.fleet.serial
  const token=[id,type,size,+sale,serial,year,old?.model.year,old?.model.size,cost].join('/')
  const available=!s.lost&&(!id||!carTrip(s,id))&&(sale||cost>0&&s.money>=cost)
  return {old,price,credit,cost,value,token,available,model:{year,size}}
}
function tradeVehicle(s,token) {
  const [id,type,size,sale]=token.split('/').map(Number)
  const q=fleetOffer(s,id,type,size,!!sale)
  if(!q?.available||q.token!==token) return false
  const f=s.network.fleet
  if(sale) f.cars.splice(f.cars.indexOf(q.old),1)
  else if(q.old) {
    q.old.model=q.model
    delete q.old.legacy
  } else f.cars.push({id:++f.serial,type,model:q.model})
  s.assetValue+=q.price-q.value
  if(q.cost) book(s,-q.cost,vehicles[type].name,'investment')
  retryPickups(s)
  return true
}

// Only the lack of a free vehicle creates a reservation-free wait. Other constraints remain visible.
function requestPickup(s,r) {
  const f=s.network.fleet
  if(f.pending.some(p=>p.from===r.from&&p.to===r.to)) return 'busy'
  const issue=sendShipment(s,r)
  if(issue!=='vehicle') return issue
  f.pending.push({...r,waiting:s.time,missed:issue})
  return ''
}
function retryPickups(s) {
  const n=s.network,pending=n.fleet.pending
  const queue=pending.concat(n.routes.filter(r=>r.waiting!==undefined))
  queue.sort((a,b)=>+!!b.priority- +!!a.priority||a.waiting-b.waiting)
  for(const r of queue) {
    const issue=sendShipment(s,r)
    if(issue&&!(r.managed&&issue!=='vehicle')) {
      r.missed=issue
      if(issue!=='vehicle'&&!pending.includes(r)) delete r.waiting
    } else {
      delete r.missed
      delete r.waiting
      const index=pending.indexOf(r)
      if(index>=0) pending.splice(index,1)
    }
  }
}
