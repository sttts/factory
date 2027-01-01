const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Check actual occupied ground at every tick, independently of sprite order or the camera.
const checkRoad=`
  function checkRoad(s) {
    const bodies=roadOccupants(s)
    for(const car of s.network.traffic.cars) bodies.push(streetBody(car,year(s)>=1980))
    for(let i=0;i<bodies.length;i++) for(let j=0;j<i;j++) {
      const a=bodies[i],b=bodies[j]
      if(roadOverlap(a,b)) throw Error('Collision at '+motionTime(s)+' '+JSON.stringify([a,b]))
    }
  }
`
const fleet=`
  s.money=100000
  for(const type of [0,0,1,1,1,1,1]) tradeVehicle(s,fleetOffer(s,0,type,0).token)
  for(const p of s.network.plants) {
    p.owned=true
    p.stock.fill(0)
    p.stock[0]=40
    p.open=false
  }
  s.stock[0]=40
  for(const [a,b,type] of [[1,0,0],[1,2,1],[2,1,1],[0,2,1],[3,0,0],[0,3,1],[3,2,1],[5,6,1],[4,2,0]]) {
    if(!dispatchTrip(s,a,b,0,type)) throw Error('Dispatch failed')
  }
`

test('red and amber hold traffic at the line, green requires a clear junction and exit',()=>{
  const results=model(`
    const car=streetBody({lane:0,p:0},false)
    car.x=crossroads.x-crossroads.w-car.w
    const cross=streetBody({lane:1,p:16},false),blocked=streetBody({lane:0,p:21},false)
    const stop=(sec,others=[])=>stopDistance(car,1,0,sec,others)<.001
    const held=[stop(4),stop(7),stop(1,[cross]),stop(1,[blocked]),stop(1)]
    car.x+=.1
    ;[...held,stop(7),signalAt(6,false),signalAt(6,true),signalAt(8,true)]
  `)
  assert.deepEqual([...results],[true,true,true,true,false,false,'red','red','green'])
})

test('queued departures, turning trucks and a director visit share space and all return',()=>{
  const results=model(checkRoad+`
    let s=startShift()
    ${fleet}
    const queued=s.network.trips.filter(t=>t.queued).length
    beginVisit(s,1,'buy')
    let met=false
    const passed=streetLanes.map(()=>0)
    for(let i=0;i<60*180;i++) {
      tick(s,step/secondsPerDay)
      if(s.visit?.stage==='meeting') met=returnFromVisit(s)
      if(i===540) s=deserialize(serialize(s))
      checkRoad(s)
      for(const car of s.network.traffic.cars) {
        const exit=streetLanes[car.lane].dir===1?21:-13
        if(car.p>=exit&&car.p-exit<car.speed*step) passed[car.lane]++
      }
    }
    ;[queued>0,met,!s.visit,s.network.mileage,s.network.trips.length,passed.every(n=>n>1)]
  `,['sprites/visit'])
  assert.deepEqual([...results],[true,true,true,9,0,true])
})

test('director visits use the same cruising speed on new and restored trips',()=>{
  assert.equal(model(`
    for(const layout of [0,1,2]) {
      for(const id of [1,2,3,9]) {
        let s=startShift(null,0,112350)
        arrangeWorkshop(s,layout)
        if(!beginVisit(s,id,'buy')) throw Error('Could not start visit '+id)
        for(const back of [false,true]) {
          if(back) {
            s.visit.stage='meeting'
            s.visit.elapsed=s.visit.trip.total
            if(!returnFromVisit(s)) throw Error('Could not leave visit '+id)
          }
          let v=s.visit
          const at=back?v.trip.toDoor:v.trip.toCar
          const checkSpeed=()=>{
            const before=visitWhere(s,v.elapsed).car.distance
            const after=visitWhere(s,v.elapsed+step).car.distance
            const pace=(after-before)/step
            if(Math.abs(pace-2.5)>1e-8) throw Error('Wrong cruising speed '+[id,back,pace])
          }
          v.elapsed=at+v.trip.road*.44
          checkSpeed()

          // Older saves used the outbound journey at a higher speed in both directions.
          v.trip.road=visitGeometry(s,v).out.length/5.75+.91
          v.trip.total=v.trip.toCar+v.trip.road+v.trip.toDoor
          v.elapsed=at+v.trip.road*.44
          const before=visitWhere(s).car
          s=deserialize(serialize(s))
          v=s.visit
          const after=visitWhere(s).car
          if(Math.hypot(after.x-before.x,after.y-before.y)>1e-8) throw Error('Loading moved the director car')
          checkSpeed()
          if(serialize(deserialize(serialize(s)))!==serialize(s)) throw Error('Loading altered the new pace twice')
        }
      }
    }
    true
  `,['sprites/visit']),true)
})

test('returning visitors and cyclists clear the same turn after a reload',()=>{
  assert.equal(model(`
    for(const [id,car] of [[2,1],[6,1],[3,1],[2,4]]) {
      let s=startShift(null,0,112350)
      s.directorCarLevel=car
      if(!beginVisit(s,id,'buy')) throw Error('Could not start visit '+id)
      let reloaded=false
      for(let i=0;i<60*90&&s.visit;i++) {
        if(s.visit.stage==='meeting'&&!returnFromVisit(s)) throw Error('Could not leave visit '+id)
        tick(s,step/secondsPerDay,false)
        if(visitWhere(s)?.stage!=='road') continue
        const body=directorBody(s),modern=year(s)>=1980
        if(s.network.traffic.cars.some(c=>roadOverlap(body,streetBody(c,modern)))) {
          throw Error('Director collided during visit '+id+' with car '+car)
        }
        if(!reloaded&&s.visit.stage==='back') {
          s=deserialize(serialize(s))
          reloaded=true
        }
      }
      if(s.visit||!reloaded) throw Error('Director did not complete visit '+id+' with car '+car)
    }
    true
  `,['sprites/visit']),true)
})

test('visits share driveway bends and leave the junction in their own lane',()=>{
  assert.equal(model(checkRoad+`
    for(const [id,car,warm,parking,freight] of [
      [2,1,21,false,false],[6,1,24,false,false],[2,4,21,false,false],
      [6,1,0,true,false],[2,1,12,false,true],[3,1,8,false,true]
    ]) {
      let s=startShift(null,0,112350)
      if(parking) {
        const road=footprint('road',14,4,0)
        installBuilding(s,road,equipmentPoint(road))
      }
      if(freight) {
        ${fleet}
      }
      for(let i=0;i<Math.round(warm/step);i++) tick(s,step/secondsPerDay,false)
      s.directorCarLevel=car
      if(!beginVisit(s,id,'buy')) throw Error('Could not start visit '+id)
      let reloaded=false
      for(let i=0;i<60*95&&s.visit;i++) {
        if(s.visit.stage==='meeting'&&!returnFromVisit(s)) throw Error('Could not leave visit '+id)
        tick(s,step/secondsPerDay,false)
        checkRoad(s)
        const pose=visitWhere(s)
        if(!reloaded&&s.visit?.stage==='out'&&pose?.stage==='road'&&pose.car.distance>5) {
          s=deserialize(serialize(s))
          reloaded=true
        }
      }
      if(s.visit||!reloaded) throw Error('Director did not complete visit '+[id,car,warm,parking,freight])
    }
    true
  `,['sprites/visit']),true)
})

test('a blocked works gate waits two minutes and delivers each load once across a reload',()=>{
  assert.equal(model(checkRoad+`
    let s=startShift(null,0,112350)
    s.money=100000
    for(const p of s.network.plants) {
      p.owned=true
      p.stock[0]=24
      p.open=false
    }
    s.stock[0]=40
    for(let i=0;i<2;i++) tradeVehicle(s,fleetOffer(s,0,1,0).token)
    for(const [a,b] of [[3,2],[0,3],[3,1]]) {
      if(!dispatchTrip(s,a,b,0,1,6)) throw Error('Could not dispatch '+[a,b])
    }
    const [leaving,arriving,queued]=s.network.trips
    Object.assign(leaving,{leg:0,offset:.42,wait:0})
    Object.assign(arriving,{leg:2,offset:5.31,wait:0})
    delete leaving.queued
    delete arriving.queued
    if(!queued.queued||!sameGate(fleetBody(leaving),fleetBody(arriving))) throw Error('Missing gate conflict')
    s=deserialize(serialize(s))

    const offsets=()=>s.network.trips.map(t=>[t.leg,t.offset,!!t.queued]).join('/')
    const blocked=offsets(),delivered=[],remember=rememberDelivery
    rememberDelivery=(state,trip)=>{
      delivered.push([trip.from,trip.to,trip.qty].join('/'))
      remember(state,trip)
    }
    for(let i=1;i<=60*215&&s.network.trips.length;i++) {
      tick(s,step/secondsPerDay,false)
      const owners=roadWaitActors(s).filter(a=>a.roadEscape)
      if(owners.length>1) throw Error('Multiple vehicles escaping')
      if(i<60*120&&(offsets()!==blocked||owners.length)) throw Error('Gate released earlier than two minutes')
      if(i===60*119) s=deserialize(serialize(s))
      if(i===60*120) {
        if(!owners[0]?.roadRecovery||offsets()===blocked||
           roadOccupants(s).some(body=>body.trip===owners[0])) throw Error('Saved wait did not move the lorry aside')
        s=deserialize(serialize(s))
      }
      checkRoad(s)
    }
    ;!s.network.trips.length&&s.network.mileage===3&&
      delivered.sort().join(',')==='0/3/6,3/1/6,3/2/6'&&!roadEscapeOwner(s)
  `,['sprites/visit']),true)
})

test('a returning dispatch lorry yields the road and reserves its return after reload',()=>{
  assert.equal(model(checkRoad+`
    let s=startShift(null,0,112350)
    const p=s.network.plants[0]
    p.owned=true
    p.stock[0]=24
    s.stock[0]=24
    s.money=100000
    tradeVehicle(s,fleetOffer(s,0,1,0).token)
    if(!dispatchTrip(s,0,1,0,1)||!dispatchTrip(s,1,0,0,1)) throw Error('Dispatch setup')
    Object.assign(s.network.trips[0],{returning:true,leg:1,offset:14.14,wait:0})
    Object.assign(s.network.trips[1],{returning:true,leg:1,offset:.105,wait:0})
    for(const t of s.network.trips) delete t.queued
    s.time=12
    s.lastShipment=5
    s.network.traffic=initialTraffic(motionTime(s),false)
    s.network.traffic.cars=[]
    s.network.traffic.walkers=[]
    s.network.traffic.shipment={event:s.lastShipment,delay:motionSeconds(s.time-s.lastShipment)-3.28,roadWait:9}
    let reload=false,backed=false,returned=false
    for(let i=0;i<60*30;i++) {
      tick(s,step/secondsPerDay,false)
      checkRoad(s)
      if(roadWaitActors(s).some(actor=>actor.roadRecovery)) throw Error('A safe retreat used the watchdog')
      const {retreat}=s.network.traffic.shipment
      backed||=retreat==='back'
      if(retreat==='return'&&!reload) {
        const y=shippingPosition(s).y
        s=deserialize(serialize(s))
        if(shippingPosition(s).y!==y||!shippingSweep(s)) throw Error('Lost the reservation on reload')
        reload=true
      }
      if(reload&&truckAge(s)>=truckTurnaround) {
        returned=true
        break
      }
    }
    ;backed&&reload&&returned&&!s.network.trips.length&&!shippingSweep(s)&&!roadEscapeOwner(s)
  `),true)
})

test('a lorry with no free retreat leaves traffic temporarily and frees the ramp after reload',()=>{
  assert.equal(model(`
    let s=startShift(null,0,112350)
    s.time=12
    s.lastShipment=5
    s.delivered=48
    s.network.holiday='verpasst'
    s.network.traffic=initialTraffic(motionTime(s),false)
    s.network.traffic.cars=[]
    s.network.traffic.walkers=[]
    const deadline=s.time+shippingRetreatLimit/secondsPerDay
    const hold={event:s.lastShipment,delay:motionSeconds(s.time-s.lastShipment)-3.28,
      retreat:'back',retreatUntil:deadline}
    s.network.traffic.shipment=hold
    const {x,y}=shippingPosition(s)
    const blockers=[roadBody(x,y-3.1,true,2.1,1.9),roadBody(x,y+3.1,true,2.1,1.9)]
    const ordinaryRoadUsers=roadUsers
    roadUsers=(state,key,includeCars)=>ordinaryRoadUsers(state,key,includeCars)
      .concat(key==='shipment'?blockers:[])
    let reloaded=false
    for(let i=0;i<60*52;i++) {
      tick(s,step/secondsPerDay,false)
      if(s.network.traffic.shipment.roadRecovery&&!reloaded) {
        if(s.time<deadline||roadOccupants(s).some(body=>body.x===x&&body.y===shippingPosition(s).y))
          throw Error('A trapped lorry stayed on the road during recovery')
        s=deserialize(serialize(s))
        reloaded=true
      }
      if(truckEvent(s)!==hold.event||s.job.hauled) throw Error('A new load departed while the old lorry was still aside')
    }
    if(!reloaded||shippingTruckReady(s)||roadEscapeOwner(s)) throw Error('An occupied bay reopened')
    s=deserialize(serialize(s))
    blockers.length=0
    tick(s,step/secondsPerDay,false)
    collectGoods(s)
    ;!roadVehicleAside(s,'shipment')&&!roadEscapeOwner(s)&&truckEvent(s)>hold.event&&s.job.hauled===48
  `),true)
})

test('a recovering lorry waits for an occupied ramp before dispatching its next load',()=>{
  assert.equal(model(checkRoad+`
    let s=startShift(null,0,112350)
    s.money=10000
    buildDoor(s,6)
    addBuilding(s,footprint('dock',9,10,0))
    for(const o of layout(s,'road',[9,11],[9,14]).cells) addBuilding(s,o)
    activeDock(s,'Versand').mode='Beides'
    s.time=12-8/secondsPerDay
    workplaceAccident(s,'Kreislaufzusammenbruch',s.workers[0])
    respondToIncident(s)
    s.time=12
    s.purchase=null
    s.network.traffic=initialTraffic(motionTime(s),false)
    s.network.traffic.cars=[]
    s.network.traffic.walkers=[]
    s.lift.dock=9
    s.lastShipment=s.time-5.01/secondsPerDay
    s.network.traffic.shipment={event:truckEvent(s),delay:0,roadWait:120,roadEscape:true,
      roadRecovery:true,retreat:'skipped',dock:9}
    const cargo={line:1,product:0,qty:12,customer:'Probe',name:'Probe',price:3,due:3,elapsed:0,hauled:0,truckReady:12}
    ensureLot(s,cargo,'manual')
    s.freight=[cargo]

    // A due clock is not proof the lorry has physically returned. The load remains committed.
    const dt=step/secondsPerDay
    for(let i=0;i<60*2;i++) {
      if(i===0||i===60) s=deserialize(serialize(s))
      tick(s,dt,false)
      checkRoad(s)
      if(!roadVehicleAside(s,'shipment')||shippingTruckReady(s)||s.deliveries||s.freight.length!==1)
        throw Error('Dispatched while the ambulance was still at the ramp')
    }
    for(let i=0;i<60*24;i++) {
      tick(s,dt,false)
      checkRoad(s)
    }
    ;s.rescue==null&&s.deliveries===1&&!s.freight.length&&s.accounts.filter(a=>a.lotId===cargo.lotId).length===1
  `),true)
})

test('a suspended side pickup lets other vehicles recover without losing its load',()=>{
  assert.equal(model(`
    let s=startShift(null,0,112350)
    s.money=100000
    for(const p of s.network.plants) {
      p.owned=true
      p.stock[0]=24
      p.open=false
    }
    s.stock[0]=40
    tradeVehicle(s,fleetOffer(s,0,1,0).token)
    if(!dispatchTrip(s,3,2,0,1,6)||!dispatchTrip(s,0,3,0,1,6)) throw Error('Could not dispatch')
    const [leaving,arriving]=s.network.trips
    Object.assign(leaving,{leg:0,offset:.42,wait:0,roadWait:120})
    Object.assign(arriving,{leg:2,offset:5.31,wait:0,roadWait:120})
    delete leaving.queued
    delete arriving.queued
    const cargo={line:1,product:12,qty:1,customer:'Probe',name:'Probe',price:100,due:3,elapsed:1.2,
      roadWait:120,roadEscape:true,roadRecovery:true}
    ensureLot(s,cargo,'manual')
    s.freight=[cargo]
    s.network.traffic=initialTraffic(motionTime(s),false)
    s.strike=1
    s.strikeSince=0
    const dt=step/secondsPerDay
    for(let i=0;i<60*30;i++) {
      if(i===0||i===60*15) s=deserialize(serialize(s))
      tick(s,dt,false)
      const pickup=sidePickup(s)
      if(pickup.elapsed!==1.2||pickup.roadEscape||!pickup.roadRecovery)
        throw Error('Lost or advanced a paused load')
    }
    if(s.network.trips.length||s.network.mileage!==2) throw Error('The paused pickup blocked other recoveries')
    s.strike=0
    for(let i=0;i<60*12;i++) tick(s,dt,false)
    ;!s.freight.length&&s.deliveries===1&&s.accounts.filter(a=>a.lotId===cargo.lotId).length===1
  `),true)
})

test('a new side pickup waits outside the returning lorry’s reserved ramp',()=>{
  assert.equal(model(checkRoad+`
    let s=startShift(null,0,112350)
    s.money=10000
    buildDoor(s,6)
    addBuilding(s,footprint('dock',11,10,0))
    for(const o of layout(s,'road',[11,11],[11,14]).cells) addBuilding(s,o)
    activeDock(s,'Versand').mode='Beides'
    s.time=12
    s.purchase=null
    s.lift.dock=11
    s.network.traffic=initialTraffic(motionTime(s),false)
    s.network.traffic.cars=[]
    s.network.traffic.walkers=[]
    s.lastShipment=0
    const age=truckTurnaround-Math.sqrt((shippingWaitY-shippingBay(s)[1])/shippingCurve)
    s.network.traffic.shipment={event:truckEvent(s),delay:motionSeconds(s.time-truckEvent(s))-age,
      retreat:'hold',retreatUntil:s.time+shippingRetreatLimit/secondsPerDay,dock:11}
    const cargo={line:1,product:12,qty:1,customer:'Probe',name:'Probe',price:100,due:3,elapsed:0}
    ensureLot(s,cargo,'manual')
    const dt=step/secondsPerDay
    let returned=false
    for(let i=0;i<60*25;i++) {
      if(i===60*5) s.freight=[cargo]
      if(i===60*7) s=deserialize(serialize(s))
      tick(s,dt,false)
      checkRoad(s)
      const sweep=shippingSweep(s),pickup=pickupPosition(s)
      if(sweep&&pickup&&roadOverlap(sweep,pickupBody(pickup))) throw Error('Pickup entered a reserved return')
      returned||=shippingTruckReady(s)
    }
    ;returned&&!sidePickup(s)&&s.deliveries===1
  `),true)
})

test('a released lorry clears an overlap before it joins the queue again',()=>{
  assert.equal(model(`
    const s=startShift(null,0,112350)
    s.money=100000
    for(const id of [3,5]) {
      const p=plantAt(s,id)
      p.owned=true
      p.stock[0]=24
    }
    if(!dispatchTrip(s,3,5,0,1,6)) throw Error('Could not dispatch load')
    const t=s.network.trips[0]
    Object.assign(t,{returning:true,leg:1,offset:.49,wait:0,roadWait:roadEscapeDelay,roadEscape:true})
    delete t.queued
    s.network.traffic=initialTraffic(0,false)

    const car=x=>streetBody(streetCar(0,x,0,s.month),false)
    const lead=body=>car(body.x+body.w+1.26+.04)
    let body=fleetBody(t)
    const rear=car(body.x-body.w-1.26+.02)
    const distance=vehicles[t.type].speed*step
    const run=bodies=>drive(s,t,step,{bodies,seconds:0})
    if(!roadOverlap(body,rear)||roadOverlap(body,lead(body))) throw Error('Missing overlap at the queue')
    run([body,rear,lead(body)])
    if(!t.roadEscape||Math.abs(t.offset-.49-distance)>1e-8) throw Error('Lost release inside the overlap')

    body=fleetBody(t)
    if(roadOverlap(body,rear)) throw Error('Lorry did not emerge')
    const at=t.offset
    run([body,rear,lead(body)])
    ;t.offset===at&&!t.roadEscape&&!roadEscapeOwner(s)
  `),true)
})

test('normal loading holds and red lights never grant an escape',()=>{
  assert.equal(model(checkRoad+`
    const s=startShift(null,0,112350)
    s.money=100000
    for(const p of s.network.plants) {
      p.owned=true
      p.stock[0]=40
      p.open=false
    }
    if(!dispatchTrip(s,1,2,0,1)||!dispatchTrip(s,1,3,0,0)) throw Error('Trip setup')
    const [loading,queued]=s.network.trips
    loading.wait=150
    for(let i=0;i<60*225;i++) {
      tick(s,step/secondsPerDay,false)
      if(i+1<60*150&&(!queued.queued||loading.leg||loading.offset)) throw Error('Ordinary queue bypassed')
      checkRoad(s)
    }
    if(s.network.mileage!==2||s.network.trips.length) throw Error('A queued load did not finish')

    const stop=crossroads.x-crossroads.w-streetLength({lane:0},false)/2
    const car=streetCar(0,stop,6,0)
    car.speed=0
    s.network.traffic={seconds:6,cars:[car],walkers:[]}
    for(let n=0;n<150;n++) {
      s.network.traffic.cars=[car]
      moveStreetCars(s.network.traffic,[],1,false,0,s)
    }
    ;car.p===stop&&car.roadWait===undefined&&!car.roadEscape
  `,['sprites/visit']),true)
})

test('loading bay manoeuvres and ordinary traffic yield to one another over a full game year',()=>{
  const results=model(checkRoad+`
    const s=startShift()
    s.money=100000
    buildDoor(s,6)
    for(let i=0;i<60*730;i++) {
      tick(s,step/secondsPerDay)
      checkRoad(s)
    }
    ;[s.month>=12,s.lastReceipt>0,s.lastShipment>0]
  `)
  assert.deepEqual([...results],[true,true,true])
})

test('older overlapping loads keep their goods, and a modern traffic queue resumes identically',()=>{
  const results=model(checkRoad+`
    let s=startShift()
    s.time=12000
    s.month=400
    s.purchase=null
    ${fleet}
    for(const t of s.network.trips) delete t.queued
    s=deserialize(serialize(s))
    const deferred=s.network.trips.some(t=>t.queued)
    for(let i=0;i<60*6;i++) tick(s,step/secondsPerDay)
    const copy=deserialize(serialize(s))
    for(let i=0;i<60*175;i++) {
      tick(s,step/secondsPerDay)
      if(i<300) tick(copy,step/secondsPerDay)
      if(i===299&&serialize(s)!==serialize(copy)) throw Error('Traffic diverged on reload')
      checkRoad(s)
    }
    copy.network.traffic.cars[0].lane=9
    let invalid=false
    try {deserialize(serialize(copy))} catch {invalid=true}
    ;[deferred,s.network.mileage,s.network.trips.length,invalid]
  `)
  assert.deepEqual([...results],[true,9,0,true])
})

test('models enter gradually, wait through the launch month and survive a reload without rerolling',()=>{
  const results=model(`
    const may=releaseMonth(1974,5),s=startShift()
    const mix=month=>new Set(Array.from({length:7},(_,i)=>streetModel(month,i)))
    for(const [id,month] of carReleases) {
      if(month&&mix(month-1).has(id)) throw Error('Early model '+id)
      if(!mix(month).has(id)) throw Error('Missing model '+id)
    }
    s.month=may-1
    s.time=s.month*MONTH
    s.network.traffic=initialTraffic(motionTime(s),false,[],s.month)
    const car=s.network.traffic.cars.find(c=>c.lane===0),before=car.model
    s.month++
    s.time=s.month*MONTH
    const copy=deserialize(serialize(s))
    const after=copy.network.traffic.cars.find(c=>c.lane===0).model
    for(const c of copy.network.traffic.cars) delete c.model
    const legacy=deserialize(serialize(copy))
    advanceRoads(legacy,.1)
    legacy.network.traffic.cars[0].model='unknown'
    let rejected=false
    try {deserialize(serialize(legacy))} catch {rejected=true}
    ;[dateAt(may),mix(may-1).has('compact1'),mix(may).has('fins'),streetModel(may,0),before===after,rejected]
  `)
  assert.deepEqual([...results],['Mai 1974',false,true,'compact1',true,true])
})

test('both roads mix body styles by decade without changing an industrial model or the random stream',()=>{
  const results=model(`
    const s=startShift(),before=JSON.stringify(s)
    for(const yr of [1950,1960,1970,1980,1990,2000,2010,2020,2025]) {
      const month=releaseMonth(yr,11)
      const cars=initialTraffic(0,yr>=1980,[],month).cars
      if(streetModel(month,0)!==passengerCars.findLast(([,start])=>start<=month)[0]) throw Error('Factory model '+yr)
      for(const lane of [0,1]) {
        const ids=new Set(cars.filter(c=>c.lane===lane).map(c=>c.model))
        if(ids.size<(yr===1950?4:5)) throw Error('Too few cars '+yr)
        for(const id of ids) {
          const age=month-carReleases.find(([name])=>name===id)[1]
          if(age<0||age>24*12) throw Error('Wrong model year '+yr+' '+id)
        }
      }
    }
    const traffic=initialTraffic(0,false)
    const unchanged=JSON.stringify(s)===before
    s.network.traffic=traffic
    ;[unchanged,JSON.stringify(deserialize(serialize(s)).network.traffic)===JSON.stringify(traffic)]
  `)
  assert.deepEqual([...results],[true,true])
})

test('each road has a right-hand cycle lane and a two-way pavement beyond it on each side',()=>{
  const streets=model(`
    const sides=new Set()
    for(const lane of streetLanes.slice(2)) {
      const {vertical,dir,fixed}=lane
      const mid=vertical?crossroads.x:crossroads.y
      const side=vertical?-dir:dir
      if((fixed-mid)*side<1.5) throw Error('Riding on the wrong side')
      const walkers=walkingLanes.filter(w=>w.vertical===vertical&&(w.fixed-fixed)*side>pathWidth/2)
      if(walkers.length!==2||walkers[0].dir===walkers[1].dir) throw Error('Missing pavement')
      sides.add([vertical,side].join(','))
    }
    sides.size
  `)
  assert.equal(streets,4)
})

test('bikes approach on both axes from both sides, queue on red and clear their crossing on green',()=>{
  const directions=model(`
    const directions=[]
    for(const lane of [2,3,4,5]) {
      const {vertical,dir}=streetLanes[lane]
      const at=dir*(vertical?crossroads.y:crossroads.x)-(vertical?crossroads.d:crossroads.w)-.9
      const front=streetCar(lane,at-2,0,0),rear=streetCar(lane,at-5,0,0)
      const road={cars:[rear,front],seconds:vertical?0:8}
      const before=streetBody(front,false)
      for(let i=0;i<60*4;i++) moveStreetCars(road,[],step,false,0)
      if(front.speed||rear.speed||Math.abs(front.p-at)>.001||Math.abs(front.p-rear.p-2.22)>.001)
        throw Error('Crossed a red light or overlapped on lane '+lane)
      const stopped=streetBody(front,false)
      directions.push([Math.sign(stopped.x-before.x),Math.sign(stopped.y-before.y)].join(','))
      road.seconds=vertical?8:0
      for(let i=0;i<60*7;i++) moveStreetCars(road,[],step,false,0)
      if(!front.speed||!rear.speed||roadOverlap(streetBody(rear,false),crossroads)) throw Error('Stuck on lane '+lane)
    }
    ;directions
  `)
  assert.deepEqual([...directions],['1,0','-1,0','0,1','0,-1'])
})

test('old traffic gains the other three cycle lanes exactly once without replacing a saved journey',()=>{
  const result=model(checkRoad+`
    const s=startShift(),road=s.network.traffic=initialTraffic(0,false,roadUsers(s))
    road.cars=road.cars.filter(c=>c.lane<3)
    road.walkers=road.walkers.filter(w=>w.lane<4)
    const original=JSON.stringify(road.cars),loaded=deserialize(serialize(s)),queue=loaded.network.traffic
    if(new Set(queue.walkers.map(w=>w.lane)).size!==8) throw Error('Empty pavement after loading')
    if(JSON.stringify(queue.walkers.filter(w=>w.lane<4))!==JSON.stringify(road.walkers)) throw Error('Replaced saved pedestrians')
    checkRoad(loaded)
    ;[new Set(queue.cars.map(c=>c.lane)).size,JSON.stringify(queue.cars.filter(c=>c.lane<3))===original,
      JSON.stringify(deserialize(serialize(loaded)).network.traffic)===JSON.stringify(queue),s.seed===loaded.seed]
  `)
  assert.deepEqual([...result],[6,true,true,true])
})

test('moving an old two-way track past an active loading gate keeps the rider behind the truck',()=>{
  const result=model(checkRoad+`
    const s=startShift(),road=s.network.traffic=initialTraffic(0,false)
    road.walkers=road.walkers.filter(w=>w.lane<4)
    s.purchase=null
    s.lastShipment=s.time-1.25/secondsPerDay
    const bike=road.cars.find(c=>c.lane===3&&c.p>=0)
    bike.p=-shippingPosition(s).x
    const loaded=deserialize(serialize(s)),queue=loaded.network.traffic
    const same=queue.cars.find(c=>c.lane===bike.lane&&c.passenger===bike.passenger)
    checkRoad(loaded)
    ;[same.p<bike.p,same.speed,loaded.lastShipment===s.lastShipment,serialize(deserialize(serialize(loaded)))===serialize(loaded)]
  `)
  assert.deepEqual([...result],[true,0,true,true])
})

test('scooters share the bike lane from June 2019, stop in mixed queues and keep their rider on reload',()=>{
  const results=model(`
    const s=startShift(),june=releaseMonth(2019,6)
    const lane=month=>initialTraffic(0,true,[],month).cars.filter(c=>c.lane===2)
    if(lane(june-1).some(c=>c.scooter)) throw Error('Early scooter')
    const mix=new Set(lane(june).map(c=>c.scooter||0))
    s.month=june
    s.time=june*MONTH
    s.network.traffic=initialTraffic(motionTime(s),true,[],june)
    const saved=deserialize(serialize(s))
    if(JSON.stringify(saved.network.traffic)!==JSON.stringify(s.network.traffic)) throw Error('Rider changed')
    const rider=saved.network.traffic.cars.find(c=>c.scooter)
    rider.scooter=3
    let invalid=false
    try {deserialize(serialize(saved))} catch {invalid=true}
    for(const lead of [0,1]) {
      const pair=[{lane:2,p:8,speed:1.72},{lane:2,p:11,speed:1.72}]
      pair[lead].scooter=1
      const [rear,front]=pair
      const traffic={seconds:7,cars:pair}
      for(let i=0;i<100;i++) moveStreetCars(traffic,[],.1,true,june)
      const a=streetBody(rear,true),b=streetBody(front,true)
      if(rear.speed||front.speed||Math.abs(b.x+b.w-crossroads.x+crossroads.w)>.001||
         Math.abs(b.x-b.w-a.x-a.w-.42)>.001) throw Error('Mixed queue '+lead)
      traffic.seconds=1
      for(let i=0;i<10;i++) moveStreetCars(traffic,[],.1,true,june)
      if(!front.speed||!rear.speed) throw Error('Queue stuck')
    }
    ;[...Array.from(mix).sort(),invalid]
  `)
  assert.deepEqual([...results],[0,1,2,true])
})

test('traffic continues past the old map edge and respects queues outside the last factory gate',()=>{
  const results=model(`
    const s=startShift()
    s.network.traffic=initialTraffic(0,false)
    const outer=deserialize(serialize(s)).network.traffic.cars
    const through=outer.some(c=>c.p>130)&&outer.some(c=>c.p< -130)

    // Only the leading vehicle reaches the area with driveways. The follower must still stop.
    const lead=streetCar(0,-gateReach[0]+.1,0,0),rear=streetCar(0,lead.p-3,0,0)
    const traffic={seconds:0,cars:[rear,lead]}
    const barrier=streetBody({...lead,p:lead.p+2.94},false)
    for(let i=0;i<60;i++) moveStreetCars(traffic,[barrier],step,false,0)
    ;[through,nearDriveways(lead),nearDriveways(rear),lead.speed,rear.speed,lead.p-rear.p]
  `)
  assert.deepEqual([...results.slice(0,3)],[true,true,false])
  for(const speed of results.slice(3,5)) assert.ok(speed<.001)
  assert.ok(Math.abs(results[5]-2.94)<.001)
})

test('wealth unlocks a period garage while the limousine remains available for visits',()=>{
  const results=model(`
    const s=startShift()
    const balance=amount=>{
      s.money+=amount-wealth(s)
      checkLandmarks(s)
    }
    const names=()=>sportsCollection(s,directorCars.indexOf(directorCar(wealth(s)))).map(c=>c.name).join(' / ')
    const r=[names(),mapOf(s).motorCourt]
    balance(27000)
    r.push(names(),mapOf(s).costs[cell(14,2)],!!visitTrip(s,1))
    balance(90000)
    r.push(names())
    for(const yr of [1966,1967,1987,2025]) {
      s.month=releaseMonth(yr)
      r.push(names())
      for(const p of s.network.plants) if(!visitTrip(s,p.id)) throw Error('Visit blocked')
    }
    balance(26999)
    r.push(names(),mapOf(s).costs[cell(14,2)])
    balance(100000)
    s.objects.push(footprint('road',14,1,0))
    s.revision++
    r.push(mapOf(s).motorCourt,sportsBay(s,0,0).x>19,mapOf(s).costs[cell(14,1)])
    ;r
  `,['sprites/visit'])
  assert.deepEqual([...results],['',false,'Ferrari 166 MM',0,true,'Ferrari 166 MM / British Roadster',
    'Ferrari 250 GTO / British Roadster','Ferrari 250 GTO / Lamborghini Miura','Ferrari Testarossa / Lamborghini Countach',
    'Ferrari 488 GTB / Lamborghini Revuelto','',10,false,true,14])
})

test('the full sports collection clears gates, traffic, guest parking, monuments and adjacent works',()=>{
  const results=model(`
    const s=startShift(),parked=[],obstacles=[]
    s.money=100000
    for(const key of Object.keys(addresses)) {
      const id=Number(key)
      if(id) {
        const {a,b,vx,vy,garden:[u,v]}=forecourt(id)
        obstacles.push(roadBody(a,b,!!vy,3.3,1.35),roadBody(u,v,false,2,2))
        if(sites[id]) {
          const {bay,vx}=visitGate(id)
          obstacles.push(roadBody(...bay,!vx,3.3,1.35))
        }
      } else obstacles.push(roadBody(14,5,true,3.3,1.35))
      const [x,y]=addresses[id].gate
      if(id) obstacles.push(roadBody(x,y,id!==3,3.28,1.18))
      for(const index of [0,1]) {
        const {x,y,horizontal}=sportsBay(s,id,index)
        const body=roadBody(x,y,!horizontal,2.7,1.22)
        if(x-body.w<19&&x+body.w>16||y-body.d<18.42&&y+body.d>15) throw Error('Car in traffic '+key)
        if(parked.some(p=>roadOverlap(p,body))) throw Error('Two cars parked together '+key)
        parked.push(body)
      }
    }
    for(const car of parked) for(const obstacle of obstacles) {
      if(roadOverlap(car,obstacle)) throw Error('Blocked gate '+JSON.stringify([car,obstacle]))
    }
    ;parked.length===2*Object.keys(addresses).length
  `,['sprites/visit'])
  assert.equal(results,true)
})

test('a returning alliance car clears the junction beside a waiting hatchback without losing lateral clearance',()=>{
  const results=model(`
    const s=startShift()
    s.month=385
    s.time=s.month*MONTH
    const t={from:3,to:8,kind:'alliance',car:0,departure:372,type:0,leg:2,offset:0,wait:0,returning:true}
    s.network.meeting=t

    // Position at the 1982 deadlock in the complete product campaign.
    const car=streetCar(0,14.695,motionTime(s),s.month)
    car.speed=0
    s.network.traffic={seconds:motionTime(s),cars:[car]}
    const distance=at=>freeRoute(t,tripPose(t),.06,{
      bodies:[fleetBody(t),streetBody({...car,p:at},true)],seconds:motionTime(s)})
    const progress=distance(car.p),obstructed=distance(14.79)
    for(let i=0;i<1200&&s.network.meeting;i++) {
      s.time+=step/secondsPerDay
      advanceRoads(s,step)
      if(s.network.meeting&&roadOverlap(fleetBody(t),streetBody(car,true))) throw Error('overlap')
    }
    ;[progress,obstructed,!!s.network.meeting]
  `)
  assert.deepEqual([...results],[.06,0,false])
})

test('a rival returning to works nine frees the cycle lane and the steel delivery in district six',()=>{
  const results=model(checkRoad+`
    const s=startShift(null,0,6)
    s.month=13
    s.time=395
    s.lastShipment=380
    s.purchase={cost:84,qty:48,product:1,vendor:0,arrives:s.time+4.3333333333/secondsPerDay}

    // The visitor has turned south. A saloon leaves 0.058 tiles clear, inside the approach margin but outside the turn.
    const t=s.network.meeting={from:9,to:3,kind:'alliance',car:2,departure:8,type:0,leg:3,offset:0,wait:0,returning:true}
    const cars=[[0,-7.928],[2,-5.76],[3,1.89],[3,4.11]].map(([lane,p])=>({...streetCar(lane,p,motionTime(s),s.month),speed:0}))
    s.network.traffic={seconds:motionTime(s),cars,walkers:[]}
    const distance=p=>freeRoute(t,tripPose(t),.06,{
      bodies:[fleetBody(t),streetBody({...cars[0],p},false)],seconds:motionTime(s)})
    const progress=distance(cars[0].p),blocked=distance(-7.89)
    const long=fleetBody({...t,car:4})
    if(roadOverlap(long,streetBody(cars[0],false),turnClearance)) throw Error('Saved driveway obstructed')
    checkRoad(s)
    for(let i=0;i<60*20&&s.time<s.purchase.arrives;i++) {
      s.time+=step/secondsPerDay
      advanceRoads(s,step)
      checkRoad(s)
    }
    ;[progress,blocked,!s.network.meeting,s.time>=s.purchase.arrives,s.purchase.qty]
  `)
  assert.deepEqual([...results],[.06,0,true,true,48])
})

test('visitors clear the receiving drive before waiting for a gap in the opposing lane',()=>{
  const results=model(checkRoad+`
    function crossing(to,car,dt) {
      const s=startShift(null,0,15731)
      s.month=36
      s.time=1080
      s.lastShipment=1021
      s.purchase={cost:59,qty:48,product:0,vendor:0,arrives:s.time+4.75/secondsPerDay}
      const leg=itinerary(to,9,9).length-3
      const trip=s.network.meeting={from:9,to,kind:'alliance',car,departure:32,type:0,leg,offset:0,wait:0,returning:true}
      trip.offset=tripPose(trip).length-3.665
      const cars=[[0,-6.12],[2,-7.98],[2,-5.76]].map(([lane,p])=>({...streetCar(lane,p,motionTime(s),s.month),speed:0}))
      s.network.traffic={seconds:motionTime(s),cars,walkers:[]}
      let waited=false
      checkRoad(s)
      for(let i=0;i<20/dt;i++) {
        s.time+=dt/secondsPerDay
        const before=trip.offset
        advanceRoads(s,dt)
        if(trip.leg===leg&&trip.offset===before&&tripPose(trip).x< -5.85) waited=true
        checkRoad(s)
      }
      return waited&&!s.network.meeting&&s.time>=s.purchase.arrives&&s.purchase.qty===48
    }
    const bad=[]
    for(const to of [2,3,6,7,8,12]) for(const car of [2,3,4]) for(const dt of [step,.2]) {
      if(!crossing(to,car,dt)) bad.push([to,car,dt])
    }
    bad
  `)
  assert.deepEqual([...results],[])
})

test('a rider clears a reserved turn before a visitor pulls out and the supply truck can enter',()=>{
  const results=model(checkRoad+`
    const s=startShift(null,16,10)
    s.purchase.arrives=4.5/secondsPerDay
    const trip=s.network.meeting={from:1,to:4,kind:'alliance',car:1,departure:0,type:0,leg:0,offset:0,wait:0,returning:false}

    // A long idle update used to carry a rider from inside the junction into the reserved turn.
    const rider=p=>streetCar(3,p,0,0)
    const approaching=rider(-18.3)
    moveStreetCars({seconds:20,cars:[approaching]},roadUsers(s,undefined,false),20,false,0)
    const turn=cornerSpace(trip)
    const stopped=approaching.p<16.1&&!roadOverlap(streetBody(approaching,false),turn)

    // In the saved queue the lead bicycle already occupies the turn, but the car is still in its bay.
    const cars=Array.from({length:7},(_,i)=>({...rider(2.78+2.22*i),speed:0}))
    s.network.traffic={seconds:0,cars,walkers:[]}
    const lead=cars.at(-1)
    if(!roadOverlap(streetBody(lead,false),turn)) throw Error('Missing turn conflict')
    checkRoad(s)
    let held=false
    for(let i=0;i<60*30&&s.purchase;i++) {
      const previous=lead.p
      tick(s,step/secondsPerDay)
      if(lead.p<previous||lead.p-previous>streetLanes[3].speed*step+1e-8) throw Error('Rider jumped')
      if(roadOverlap(streetBody(lead,false),turn)) {
        if(trip.offset||trip.leg) throw Error('Car turned into the rider')
        held=true
      }
      checkRoad(s)
    }
    ;[stopped,held,lead.p>18.18,trip.returning||trip.leg>0,!s.purchase]
  `)
  assert.deepEqual([...results],[true,true,true,true,true])
})

test('a long update lets a visitor leave the junction before reserving the next turn',()=>{
  assert.equal(model(checkRoad+`
    const s=startShift(null,0,1)
    s.purchase=null
    const trip=s.network.meeting={from:3,to:9,kind:'alliance',car:0,departure:0,type:0,leg:2,offset:0,wait:0,returning:false}
    const car=streetCar(0,-9.72,0,0)
    s.network.traffic={seconds:0,walkers:[],cars:[car]}
    checkRoad(s)
    s.time=20/secondsPerDay
    advanceRoads(s,20)
    checkRoad(s)
    trip.returning
  `),true)
})

test('a sparse lane repopulates at the edge instead of spawning a car through a visiting director',()=>{
  assert.equal(model(checkRoad+`
    const s=startShift(null,1,35)
    s.purchase=null
    s.network.meeting={from:10,to:7,kind:'alliance',car:4,departure:0,type:0,leg:0,offset:1.65,wait:0,returning:false}

    // A long gap in the old stream placed the next arrival directly on the moving car.
    const lead=streetCar(0,-28.22,0,0)
    s.network.traffic={seconds:0,walkers:[],cars:[lead]}
    checkRoad(s)
    s.time=.5/secondsPerDay
    advanceRoads(s,.5)
    checkRoad(s)
    const entering=s.network.traffic.cars.find(c=>c.lane===0&&c!==lead)
    entering.p<=-streetLimit+streetLanes[0].speed*.5
  `),true)
})
