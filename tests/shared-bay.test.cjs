const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Use an actual connected dock and let the first order clear the yard.
const yard=x=>`
  let s=startShift()
  s.money=10000
  buildDoor(s,6)
  addBuilding(s,footprint('dock',${x},10,0))
  for(const o of layout(s,'road',[${x},11],[${x},14]).cells) addBuilding(s,o)
  activeDock(s,'Eingang').mode='Beides'
  for(let i=0;i<600;i++) tick(s,step/secondsPerDay)
  if(s.lift.dock!==${x}) throw Error('Missing shipping ramp')
`

for(const moving of [false,true]) test('a shared dock accepts supplies with a '+(moving?'departing':'parked')+' outbound lorry',()=>{
  const results=model(yard(9)+`
    const initial=s.lastReceipt
    if(${moving}) {
      s.delivered=s.job.qty
      dispatch(s)
      for(let i=0;i<30;i++) tick(s,step/secondsPerDay)
      s=deserialize(serialize(s))
    }
    s.vendor=2
    if(!orderMaterials(s,5)||s.purchase.dock!==9) throw Error('Missing purchase')
    let overlaps=0,switchedLane=false
    for(let i=0;i<60*31;i++) {
      tick(s,step/secondsPerDay)
      const red=shippingPosition(s),green=receivingPosition(s)
      if(green&&roadOverlap(deliveryBody(green),shipmentBody(red))) overlaps++
      if(red.departure<5&&red.x!==9.9) switchedLane=true
    }
    ;[s.lastReceipt>initial,!s.purchase,overlaps,switchedLane,shippingPosition(s).x]
  `)
  assert.deepEqual([...results],[true,true,0,false,9.9])
})

test('a side pickup and express delivery clear a shared dock beside the gate',()=>{
  const results=model(yard(11)+`
    s.freight=[{line:1,product:0,qty:12,customer:'Großhandel',price:1,spot:true,elapsed:0}]
    s.vendor=2
    if(!orderMaterials(s,5)) throw Error('Missing purchase')
    for(let i=0;i<60*31;i++) {
      tick(s,step/secondsPerDay)
      const trucks=roadOccupants(s)
      for(const car of s.network.traffic.cars) trucks.push(streetBody(car,false))
      for(let j=1;j<trucks.length;j++) for(let k=0;k<j;k++) {
        if(roadOverlap(trucks[j],trucks[k])) throw Error('Blocked at '+motionTime(s))
      }
    }
    ;[!s.purchase,!s.freight.length,shippingPosition(s).x]
  `)
  assert.deepEqual([...results],[true,true,11.9])
})
