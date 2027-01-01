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
  activeDock(s,'Versand').mode='Beides'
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
  assert.deepEqual([...result],[550,'Feld belegt',1,8])
})

test('a dock reuses paid paving and reserves the full width through to the street',()=>{
  model(`
    const s=startShift()
    s.money=1000
    const quote=()=>layout(s,'dock',[9,10],[9,10])
    if(quote().cost!==100||quote().driveway.length!==8) throw Error('Incorrect price')
    addBuilding(s,footprint('road',10,12,1))
    if(quote().cost!==95||quote().driveway.length!==7) throw Error('Paving charged twice')
    const p=newRemodel(s)
    editRemodel(p,{kind:'add',cells:quote().cells})
    if(reviewRemodel(p).cost!==95||count(p.draft,'road')!==8) throw Error('Quote mismatch')
    undoRemodel(p)
    if(count(p.draft,'road')!==1) throw Error('Lost original road')
    s.objects.push(footprint('seat',10,13,0))
    if(!quote().issue) throw Error('Obstructed driveway')
  `)
})

test('a gantry leaves the neighbouring lorry lane clear in either construction order',()=>{
  model(`
    for(const dx of [-3,-2,2,3]) for(const first of ['crane','dock']) {
      const s=startShift(),dock=footprint('dock',9,10,0),other=footprint('dock',9+dx,10,0)
      s.money=10000
      s.network.upgrades.push(10)
      const p=newRemodel(s),crane=craneSite(dock)

      // Isolate trestle spacing from forklift access using the existing level bays.
      const add=o=>{
        editRemodel(p,{kind:'add',cells:[o]})
        if(o.type==='dock') delete p.draft.objects.find(it=>it.type==='dock'&&it.x===o.x).rear
      }
      add(dock)
      add(first==='crane'?crane:other)
      if(reviewRemodel(p).issue) throw Error('First bay')
      const next=first==='crane'?other:crane
      const issue=buildingIssue(p.draft,next)
      add(next)
      const q=reviewRemodel(p)
      const [x,y]=receivingBay(other.x,s)
      const blocked=gantrySupports(crane).some(b=>roadOverlap(b,deliveryBody({x,y}))||roadOverlap(b,shipmentBody({x,y})))
      if(blocked!==!!issue||blocked!==!!q.issue) throw Error('Neighbouring bay at '+dx+' after '+first)
    }
  `)
})

test('both trucks and the full forklift turn clear the actual trestles at every dock',()=>{
  model(`
    for(let x=6;x<=13;x++) {
      const s=startShift(),dock=footprint('dock',x,10,0),crane=craneSite(dock)
      s.objects.push(dock,...dockRoads(s,dock),crane)
      s.revision++
      Object.assign(s.lift,{handling:true,targetDock:x})
      for(const post of gantrySupports(crane)) {
        if(!liftYard(s).blocks.some(b=>b.x===post.x&&b.y===post.y)) throw Error('Missing obstacle')
        for(const [bay,body] of [[shippingBay(s),shipmentBody],[receivingBay(x,s),deliveryBody]]) {
          if(roadOverlap(body({x:bay[0],y:bay[1]}),post)) throw Error('Truck at '+x)
        }
        for(const loaded of [false,true]) for(let i=0;i<=1000;i++) {
          const pose={...liftPosition(s,i/1000),loaded}
          if(liftOverlap(pose,post,.025)) throw Error('Forklift at '+x+' progress '+i)
        }
      }
    }
  `)
})

const gantryYard=`
    function staffedDock(x) {
      let s=startShift(null,0,112350)
      s.money=10000
      s.network.upgrades.push(10)
      buildDoor(s,6)
      const p=newRemodel(s),dock=footprint('dock',x,10,0)
      editRemodel(p,{kind:'add',cells:[dock]})
      editRemodel(p,{kind:'add',cells:[craneSite(dock)]})
      const q=reviewRemodel(p)
      if(q.issue) throw Error(q.issue)
      applyRemodel(s,p.draft,q,false)
      activeDock(s,'Versand').mode='Versand'
      Object.assign(s.applicants[0],{job:'Versand',trait:0,ability:2})
      if(!hire(s,0)) throw Error('Missing second dispatcher')
      sharedBreaks(s,false)
      s.talks=false
      return s
    }
`

test('a second dispatcher runs the gantry from the floor and keeps a pallet through reload',()=>{
  model(gantryYard+`
    for(const x of [6,7,8,9,10,11,12,13]) {
      let s=staffedDock(x)
      const direct=x===9||x===10
      let suspended=0,carried=false
      for(let i=0;i<6000&&!s.delivered;i++) {
        tick(s,step/secondsPerDay,false)
        if(!s.lift.progress) continue
        if(s.lift.hoist!==(direct?'direct':'relay')) throw Error('Wrong handover at '+x)
        if(liftCargo(s)) carried=true
        if(onHook(s)&&!suspended) {
          suspended=loadingUnits(s)
          s=deserialize(serialize(s))
          if(!suspended||loadingUnits(s)!==suspended||liftCargo(s)||!onHook(s)) throw Error('Suspended pallet')
        }
      }
      if(carried===direct||!suspended||s.delivered!==suspended||loadingUnits(s)) throw Error('Handover at '+x)
      if(!craneDriver(s,x)||employee(s,6)===craneDriver(s,x)) throw Error('Crew at '+x)
    }
  `)
})

for(const [x,progress] of [[9,0],[10,.25],[9,.7],[6,.88],[13,.93]]) {
  test('operator training preserves the forklift position and pallet at dock '+x+' phase '+progress,()=>{
    model(gantryYard+`
      const x=${x}
      let s=staffedDock(x),sent=false
      for(let i=0;i<6000&&!s.delivered;i++) {
        const before=liftPosition(s)
        if(!sent&&craneDriver(s,x)&&s.lift.progress>=${progress}) {
          train(s,craneDriver(s,x))
          s=deserialize(serialize(s))
          sent=true
        }
        tick(s,step/secondsPerDay,false)
        const after=liftPosition(s)
        if(sent&&Math.hypot(after.x-before.x,after.y-before.y)>.15) throw Error('Jump from '+before.x+' to '+after.x)
      }
      if(!sent||!s.delivered||loadingUnits(s)) throw Error('Unfinished handover')
    `)
  })
}

test('a returning crane operator lets the empty forklift drive clear of the dock after reload',()=>{
  model(gantryYard+`
    let s=staffedDock(9),resumed=false
    const worker=s.workers.at(-1)
    train(s,worker)
    for(let i=0;i<6000&&!s.delivered;i++) tick(s,step/secondsPerDay,false)
    if(!s.delivered||liftPosition(s).x!==liftRamp(s)) throw Error('Missing conventional load')
    worker.training=0
    s.revision++
    for(let i=0;i<6000;i++) {
      const before=liftPosition(s)
      tick(s,step/secondsPerDay,false)
      const after=liftPosition(s)
      if(Math.hypot(after.x-before.x,after.y-before.y)>.15) throw Error('Jump while parking')
      if(s.lift.hoist!=='direct') continue
      if(!resumed&&after.x<liftRamp(s)&&after.x>liftHome) {
        s=deserialize(serialize(s))
        if(liftPosition(s).x!==after.x) throw Error('Moved on reload')
        resumed=true
      }
      if(resumed&&after.x===liftHome) break
    }
    if(!resumed||liftPosition(s).x!==liftHome) throw Error('Forklift still under crane')
  `)
})

test('an old crane can move to a dock but cannot replace its own operator',()=>{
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
  assert.deepEqual([...result],[1,1,1,1,1,1])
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
    if(!orderMaterials(s,5)||nextSupplierTruck(s)?.dock!==9) throw Error('Missing purchase')
    let overlaps=0,switchedLane=false
    for(let i=0;i<60*31;i++) {
      tick(s,step/secondsPerDay)
      const red=shippingPosition(s),green=receivingPosition(s)
      if(green&&roadOverlap(deliveryBody(green),shipmentBody(red))) overlaps++
      if(red.departure<5&&red.x!==9.9) switchedLane=true
    }
    ;[s.lastReceipt>initial,!supplierPurchases(s).length,overlaps,switchedLane,shippingPosition(s).x]
  `)
  assert.deepEqual([...results],[true,true,0,false,9.9])
})

for(const qty of [36,120]) test('a material order during the return trip preserves the bay after reload, lot '+qty,()=>{
  model(yard(9)+`
    s.job.qty=${qty}
    let ordered=false,unloaded=false
    const receipt=s.lastReceipt

    // Include the departing lorry's entire turnaround before the shared lane admits incoming stock.
    for(let i=0;i<12000;i++) {
      if(!ordered&&s.lift.progress>.8&&liftCargo(s)&&(s.job.qty===120||s.delivered+liftCargo(s)===s.job.qty)) {
        if(!orderMaterials(s,5)||s.purchase.dock!==9) throw Error('Missing order')
        s=deserialize(serialize(s))
        ordered=true
      }
      const before=liftPosition(s)
      tick(s,step/secondsPerDay,false)
      const after=liftPosition(s)
      if(ordered&&Math.hypot(after.x-before.x,after.y-before.y)>.15) throw Error('Jump from '+before.x+' to '+after.x)
      if(ordered&&!unloaded&&!s.lift.progress) {
        s=deserialize(serialize(s))
        if(liftPosition(s).x!==10.4||!(s.delivered||s.lastBill)) throw Error('Wrong bay after unloading')
        if(s.lastBill&&shippingPosition(s).x!==9.9) throw Error('Departed from another dock')
        unloaded=true
      }
      if(unloaded&&!shippingTruckReturned(s)&&shippingPosition(s).x!==9.9) throw Error('Changed dock on departure')
      if(unloaded&&!s.purchase&&s.lastReceipt>receipt) break
    }
    if(!unloaded||s.purchase||s.lastReceipt===receipt||${qty}===36&&s.lastBill?.qty!==36) throw Error('Unfinished delivery')
  `)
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

test('a rear ramp serves the main order and two operating side lines after reload',()=>{
  const result=model(`
    let s=automatedShift(null,0,1)
    arrangeWorkshop(s,0)
    s.money=10000
    s.autoOrder=false
    s.network.buyParts=false
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'add',cells:[footprint('dock',6,10,0)]})
    if(!orderRemodel(s,plan)) throw Error('Dock')
    for(let i=0;i<200&&s.remodel;i++) tick(s,.2,false)
    for(let i=0;i<2;i++) {
      selectOrder(s,{...s.contracts[0],routeLine:0})
      hireLineCrew(s)
      const q=parallelPlan(s)
      if(q.issue||!orderRemodel(s,q.plan)) throw Error('Line')
      selectOrder(s,{...marketLot(s,0),routeLine:s.lines[i].id})
      s=deserialize(serialize(s))
      for(let j=0;j<500&&(s.remodel||!s.month);j++) tick(s,.2,false)
    }
    const loads=new Set()
    for(let i=0;i<1800;i++) {
      tick(s,.2,false)
      if(s.lift.rear&&s.sideDispatch?.stage==='forks'&&!loads.has(s.sideDispatch.lotId)) {
        loads.add(s.sideDispatch.lotId)
        s=deserialize(serialize(s))
      }
    }
    ;[loads.size,s.totalSales,s.lastBill?.qty,...s.lines.map(l=>l.done)]
  `)
  assert.deepEqual([...result],[2,168,120,24,24])
})
