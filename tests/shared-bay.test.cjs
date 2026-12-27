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

test('one gantry spans a connected driveway, including a combined construction order',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    s.network.upgrades.push(10)
    const p=newRemodel(s),dock=footprint('dock',9,10,0),crane=craneSite(dock)
    if(!buildingIssue(s,crane)) throw Error('Freestanding crane')
    editRemodel(p,{kind:'add',cells:[dock]})
    if(!buildingIssue(p.draft,footprint('crane',9,12,0))||!buildingIssue(p.draft,footprint('crane',9,11,1))) throw Error('Wrong bay')
    editRemodel(p,{kind:'add',cells:[crane]})
    const q=reviewRemodel(p)
    if(q.issue) throw Error(q.issue)
    applyRemodel(s,p.draft,q,false)
    const t=deserialize(serialize(s))
    for(const o of t.objects.filter(o=>o.type==='road'||o.type==='dock')) {
      const plan=newRemodel(t)
      editRemodel(plan,{kind:'remove',target:plan.draft.objects[t.objects.indexOf(o)]})
      if(!reviewRemodel(plan).issue) throw Error('Disconnected gantry')
      sellBuilding(t,o)
      if(!t.objects.includes(o)) throw Error('Driveway sold')
    }
    ;[q.cost,buildingIssue(t,crane),count(t,'crane'),count(t,'road')]
  `)
  assert.deepEqual([...result],[235,'Feld belegt',1,4])
})

test('an old crane can move to a dock and only shortens trips to that shipping lane',()=>{
  const result=model(yard(9)+`
    s.network.upgrades.push(10)
    s.objects.push({...footprint('crane',6,12,0),age:0,health:100})
    s=deserialize(serialize(s))
    if(deviceActive(s,'crane')) throw Error('Legacy crane bonus')
    const p=newRemodel(s)
    editRemodel(p,{kind:'move',target:p.draft.objects.find(o=>o.type==='crane'),x:9,y:11,rot:0})
    const q=reviewRemodel(p)
    if(q.issue) throw Error(q.issue)
    applyRemodel(s,p.draft,q,false)
    const dock=activeDock(s,'Versand')
    if(deviceActive(s,'crane')) throw Error('Unfinished dock bonus')
    while(s.time<dock.buildUntil) tick(s,step/secondsPerDay)
    s.lift.progress=0
    delete s.lift.targetDock
    updateSpeed(s)
    const normal=s.liftSpeed
    dock.mode='Eingang'
    updateSpeed(s)
    const inbound=s.liftSpeed
    dock.mode='Beides'
    updateSpeed(s)
    s.purchase={dock:9}
    advanceLift(s,step)
    const fallback=s.liftSpeed
    delete s.purchase
    const reserved=liftTripSpeed(s)
    s.lift.targetDock=6
    const other=liftTripSpeed(s)
    s.lift.targetDock=9
    ;[normal,inbound,fallback,reserved,other,liftTripSpeed(s)]
  `)
  assert.deepEqual([...result],[1.875,1,1.5,1.5,1.5,1.875])
})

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
