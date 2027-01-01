'use strict'

// A purchase replaces one class of equipment. Calendar changes alone never refit a vehicle.
const motorTypes={
  lift:{name:'Stapler',loads:[12,18,24],prices:[130,205,290]},
  truck:{name:'Versand-Lkw',loads:[48,72,96],prices:[235,335,445]},
  fleet:{name:'Werks-Lkw',loads:[24,36,48],prices:[195,270,375]}
}
const foundingMotor=Object.freeze({year:1950,size:0})
function motorYear(s) { return Math.min(2030,Math.floor(year(s)/10)*10) }
function ownedMotor(s,key) {
  if(key==='fleet'&&s.network.fleet) return transferCar(s,2)?.model||foundingMotor
  return s.motorPool?.[key]||foundingMotor
}
function motorTime(model=foundingMotor) { return .92**((model.year-1950)/10) }
function motorLoad(key,model=foundingMotor) { return motorTypes[key].loads[model.size] }
function liftModel(s) { return s.lift.motor||ownedMotor(s,'lift') }
function truckDeckHeight(model=foundingMotor) {return [.64,.7,.77][model.size]}
function liftRearAxle(model) {return [.45,.54,.5,.34,.29][Math.floor((model.year-1950)/20)]}
function liftLimit(s) { return motorLoad('lift',liftModel(s)) }
function loadingTruck(s) { return s.network.traffic?.shipment?.loading||ownedMotor(s,'truck') }
function truckLimit(s) { return motorLoad('truck',loadingTruck(s)) }
function tripLimit(t) { return t.type===1?motorLoad('fleet',t.motor):vehicles[t.type].lot }
function tripSpeed(t) { return vehicles[t.type].speed/motorTime(t.vintage?{year:t.vintage}:t.motor) }

// Leave a loaded vehicle on its original route and clock until it is back at the gate.
function travellingTruck(s) {
  return s.network.traffic?.shipment?.loading||s.shipment?.motor||foundingMotor
}
function truckFactor(s) { return motorTime(travellingTruck(s)) }
function truckPeriod(s) { return truckTurnaround*motorTime(ownedMotor(s,'truck')) }
function truckWait(s) { return Math.max(0,truckTurnaround-truckAge(s))*truckFactor(s) }

function motorQuote(s,key,size) {
  if(!Object.hasOwn(motorTypes,key)||!Number.isInteger(size)) return
  const spec=motorTypes[key],old=ownedMotor(s,key),year=motorYear(s)
  if(size<old.size||size>=spec.loads.length) return
  const price=spec.prices[size],current=spec.prices[old.size]
  const age=(year-old.year)/10
  const credit=age?Math.round(current*Math.max(.1,.55**age)):current
  const next={year,size},cost=price-credit
  const token=[key,size,year,old.year,old.size,cost].join('/')
  return {old,next,price,credit,cost,token,available:cost>0&&!s.lost&&s.money>=cost}
}

function buyMotor(s,token) {
  const [key,size]=token.split('/')
  const q=motorQuote(s,key,+size)
  if(!q?.available||q.token!==token) return false
  if(key==='lift'&&liftInTrip(s)) s.lift.motor??=q.old
  if(key==='fleet') {
    const truck=transferCar(s,2)
    if(!truck) return false
    truck.model=q.next
  } else s.motorPool={...s.motorPool,[key]:q.next}

  // Replace the previous chassis at book value. Repeated trade-ins cannot inflate the balance sheet.
  s.assetValue+=q.price-motorTypes[key].prices[q.old.size]
  book(s,-q.cost,motorTypes[key].name,'investment')
  return true
}

function validateMotors(s,fail) {
  const validYear=y=>Number.isInteger(y)&&y>=1950&&y%10===0&&y<=motorYear(s)
  const valid=m=>m&&validYear(m.year)&&Number.isInteger(m.size)&&m.size>=0&&m.size<=2
  if(s.unloadYear!==undefined&&!validYear(s.unloadYear)) fail()
  if(!Array.isArray(s.network?.trips)) fail()
  if(s.motorPool!==undefined&&(!s.motorPool||typeof s.motorPool!=='object'||Array.isArray(s.motorPool)||
    Object.entries(s.motorPool).some(([k,m])=>!Object.hasOwn(motorTypes,k)||!valid(m)))) fail()
  function previous(key,m) {
    const current=ownedMotor(s,key)
    if(m!==undefined&&(!valid(m)||m.year>current.year||m.size>current.size)) fail()
  }
  previous('lift',s.lift?.motor)
  if(s.lift?.motor&&!liftInTrip(s)) fail()
  previous('truck',s.shipment?.motor)
  previous('truck',s.network.traffic?.shipment?.loading)
  if(!Array.isArray(s.network.routes)) fail()
  restoreFleet(s,valid,fail)
  for(const t of s.network.trips) if(t?.motor!==undefined) {
    if(!valid(t.motor)) fail()
    if(t.type!==1||!Number.isInteger(t.departure)||t.departure>s.month||releaseMonth(t.motor.year)>t.departure) fail()
  }
}

// Compare the same live lines at full vehicle loads. Partial pallets and traffic can only reduce the ceiling.
function shippingEstimate(s,key,q) {
  if(!loadingStaff(s)||!employee(s,6)) return {issue:'Versand unbesetzt'}
  let boxed=0,dedicated=0,issue=''
  if(s.job&&(key==='lift'||boxedGoods(s.job))) {
    issue=routeIssue(s,null,s.product)
    if(!issue) {
      const {feed,cart,pack}=stageCapacity(s,s.product,undefined,true)
      const rate=Math.min(feed,cart,pack)
      if(boxedGoods(s.job)) boxed=rate
      else dedicated=rate
    }
  }
  for(const l of s.lines) {
    if(!l.remaining||!boxedGoods(l)) continue
    const blocked=routeIssue(s,l,l.product)||(missingLineJob(l)&&'Personal fehlt')
    if(blocked) issue ||= blocked
    else boxed+=routePace(s,l,l.product).rate
  }
  if(!boxed&&!dedicated) return {issue:issue||'Keine laufende Fertigung für dieses Fahrzeug.'}

  // The truck carries only boxes. The main line also uses the lift for dedicated pickups.
  function capacity(model) {
    const lift=key==='lift'?model:ownedMotor(s,'lift')
    const truck=key==='truck'?model:ownedMotor(s,'truck')
    const forks=loadingLimit(s,lift)*MONTH/liftTravelDays(s,lift)
    const gate=motorLoad('truck',truck)*MONTH*secondsPerDay/(truckTurnaround*motorTime(truck))
    return Math.floor(Math.min(dedicated+Math.min(boxed,gate),forks))
  }
  return {before:capacity(q.old),after:capacity(q.next)}
}

// Keep the same stock, space, reserve and explicit service limit on both sides of the comparison.
function fleetEstimate(s,r,model) {
  const units=Math.max(0,Math.min(freeStock(s,r.from,r.material)-(r.reserve||0),depotSpace(s,r.to)))
  const capacity=routeCapacity(s,r,model)
  const trips=Math.ceil(units/capacity)
  const small=s.network.fleet.cars.some(c=>!c.type)&&trips&&units-(trips-1)*capacity<=vehicles[0].lot?1:0
  return {units,trips,fee:(trips-small)*tripPrice(s,1)+small*tripPrice(s,0)}
}
