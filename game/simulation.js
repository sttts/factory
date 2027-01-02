'use strict'

// Coordinates are measured in tiles. The transport trolley needs a clear path through the partition.
const DOOR_COST = 25
const SERVICE_COST = 12
const wallX = 5
const doors = [2, 4, 5, 6, 8]
const home = [4, 5]
const delivery = [7, 6]
const step = 1 / 60

function startShift(identity,product=0,districtSeed) {
  const presses = [0,1].map(i => ({
    x: 1, y: 3 + 3*i, health: i ? 88 : 38, phase: 0, speed: 1,
    service: 0, auto: false, threshold:20, scrap:0, made: 0, buffer: 0, state: 'Läuft'
  }))
  const s = {
    ...company(product), ...newStaff(), ...workshopState(), editions:editionBook(),
    time: 0, estate:{level:0}, perimeter:{level:0}, presses, doors: new Set([5]), chatting: false,
    cart: {x: 4, y: 5, next: null, load: 0, distance: 0, waits: 0, stopped: false, heading: 1},
    waiting: 0, packing: 0, packed: 0, delivered: 0, lift: {load: 0, progress: 0},
    atLift:0, toLift:0, boxes:18, feeder:{product,qty:0}, partLoads:[]
  }
  fitStations(s)
  if(identity) s.identity=identity
  if(districtSeed!==undefined) foundDistrict(s,districtSeed)
  s.message=s.job.name+' · '+s.job.qty+' × '+products[product].name+' · 24 Stück bis Ende Dezember bringen 32 M extra.'

  // The founders bring the machinery and one operator per station. No cash changes hands.
  for(const [i,type] of toolChains[product].entries()) {
    const machine=footprint(type,1+2*i,1,0)
    s.objects.push(commissionAsset(s,{...machine,age:0,health:100}))
    s.assetValue+=machine.cost
    s.workers.push({...candidate(s),job:'Fertigung',wage:2})
  }

  // The starter pallet includes the first fill for the installed shops. Extra refills use normal purchasing.
  for(const o of s.objects) s.purchase.qty+=starterShopLoad(s,o,product)
  s.purchase.cost=Math.ceil(products[product].cost*s.purchase.qty)
  refreshMarket(s)
  ensureLot(s,s.job,'opening')
  bundleComponents(s,s.purchase)
  labelOrder(s,s.job)
  updateVolumes(s)
  s.foundingWealth=wealth(s)
  labourMonth(s)
  publish(s)
  syncCareerGoal(s)
  checkReserve(s)
  return s
}

// When a press moves away from the shared loading point the trolley calls at both stops.
function cartStops(s) {
  if(s.finishRun) return [s.finishRun.pickup||home]
  const [a,b]=s.presses.map(p=>p.access||home)
  if(finishingLine(s)) return [b]
  return a===b?[a]:[a,b]
}
function cartTarget(s,c=s.cart) {
  if(c===s.cart?c.load:driverLoad(s,c)) return deliveryPoint(s)
  if(c===s.cart&&c.parked?.length) return parkedSpot(s,c)
  const stops=cartStops(s),stop=stops[c.pickup||0]||stops[0]

  // Leave the pickup aisle clear between loads, even when the first press adjoins a doorway.
  if(!s.cart.robots?.length||cartBatch(s)) return stop
  return cartStandby(s,stop,(c===s.cart?employee(s,2):c)?.slot??0)
}
function resetCartPickups(s) {
  if(s.cart.pickup) s.cart.pickup=0
  for(const w of s.cart.robots||[]) delete w.pickup
  for(const w of s.workers) if(w.pickup) delete w.pickup
}
function route(s, start, end, withoutDoor) {
  const m=mapOf(s)

  // Keep the founding aisle whenever it connects the stops, even if a door is temporarily blocked.
  const inAisle=(x,y)=>x>=4&&x<=7&&y>=1&&y<=8
  const flexible=s.remodeled||s.finishRun||!inAisle(...start)||!inAisle(...end)||s.objects.some(o=>o.type==='wall')
  if(!flexible) {
    const path=cartPath(m,start,end,inAisle,s.chatting,withoutDoor)
    if(path) return path
    if((s.chatting||withoutDoor!=null)&&cartPath(m,start,end,inAisle)) return []
  }

  // A new rack can cut the aisle without moving a machine. Use the same walkable floor as the planner.
  return cartPath(m,start,end,null,s.chatting,withoutDoor)||[]
}
function cartPath(m,start,end,inside,chatting,withoutDoor) {
  const queue = [[...start, [],0]]
  const best = new Map([[cell(...start),0]])
  while(queue.length) {
    const [x,y,path,cost]=queue.shift()
    if (x === end[0] && y === end[1]) return path
    if(cost>best.get(cell(x,y))) continue
    for (const [dx,dy] of cardinal) {
      const a=x+dx,b=y+dy,i=cell(a,b)
      if(inside&&!inside(a,b)||!m.costs[i]) continue
      if(a===wallX&&(b===withoutDoor||b===5&&chatting)) continue
      const next=cost+m.costs[i]+m.busy[i]*12
      if(next>=(best.get(i)??Infinity)) continue
      best.set(i,next)
      const pos=queue.findIndex(item=>item[3]>next)
      queue.splice(pos<0?queue.length:pos,0,[a,b,[...path,[a,b]],next])
    }
  }
  return null
}

function buildDoor(s,y,seconds=6) {
  if (s.lost || !doors.includes(y) || s.doors.has(y) || s.gaps?.includes(y) || s.money < DOOR_COST) return false
  startComparison(s)

  // The packer's shortcut shortens a moving trolley's route even without a stationary queue.
  const visitor=s.briefings?.current
  const cause=visitor?.phase==='advice'&&visitor.key==='shortcut-'+y?
    {id:'cart',stage:'cart',stock:queueStock(s,'cart')}:manualCause(s,'door')
  startPassageCheck(s,'door',y)
  s.doors.add(y)
  if(!s.trial&&!s.design&&!localPress(s).seen.includes('door')) s.localPress.door=y
  noteAchievement(s,'door',{y})
  if(seconds) {
    const door={y}
    startAssembly(s,door,seconds)
    s.doorWork??=[]
    s.doorWork.push(door)
  }
  recordIntervention(s,cause,'door')
  s.revision++
  book(s,-DOOR_COST,"Durchgang","investment",[wallX+.2,y+.5,1])
  s.assetValue+=DOOR_COST
  announce(s,'Neuer Durchgang für '+DOOR_COST+' M. Der Transportweg wird neu berechnet.','info','cart')
  return true
}

// Use the same rule for the machine, the inspection report and automatic maintenance.
function serviceMachine(s,p) {
  return p&&p.x===undefined?lineMachine(s,p.id):p
}
function serviceIssue(s,p) {
  const machine=serviceMachine(s,p)
  if(s.lost||!machine||machine.removed) return 'Nicht verfügbar'
  if(machine.fitting||machine.buildUntil>s.time) return 'Umbau'
  if(p.service>0) return 'Wartung läuft'
  if(machine.health>=99) return 'Keine Wartung nötig'
  return s.money<SERVICE_COST?'Zu wenig Geld':''
}
function serviceDuration(spares) { return spares?3.5:6 }
function serviceTimeLabel(s,drive) {
  const seconds=motionSeconds(serviceDuration(deviceActive(s,'spares')))
  const fast=serviceRate(s,drive)>1||s.workers.some(w=>maintenanceScope(s,w,drive)&&maintenanceAvailable(s,w))
  return (fast?cents.format(seconds/1.9)+'–':'')+cents.format(seconds)+' s'
}
function maintenancePoint(s,p) {
  if(departments[p.type]) return maintenanceSpots(s,mapOf(s),p)[0]
  return p.points?.[0]||p.access||(isFinisher(p.type)&&finishSpots(s,p)[0])||[3,p.y]
}

// A component station can supply more than one line. A restricted mechanic follows the recipe in use.
function maintenanceScope(s,w,drive) {
  if(w.job!=='Instandhaltung'||w.plantId) return false
  if(!w.assignment) return true
  if(!departments[drive.type]) return coversLine(w,drive.points?drive.id:0,drive.points?drive.product:s.product)
  const uses=(id,product)=>machineProducts[drive.type].includes(product)&&coversLine(w,id,product)
  return !!s.job&&uses(0,s.product)||s.lines.some(l=>l.remaining&&uses(l.id,l.product))
}
function maintenanceAvailable(s,w) {
  return w.onDuty&&!w.sick&&!w.training&&!(w.breakEnd>s.time)&&!['smoke','report'].includes(w.agent?.activity)
}
function maintenanceTask(s,w) {
  const eligible=p=>p.service>0&&p.mechanic===w.serial&&maintenanceScope(s,w,p)
  return s.presses.find(eligible)||s.objects.find(eligible)||s.lines.find(eligible)
}
function serviceRate(s,p) {
  if(p.mechanic===undefined) return 1
  const tech=s.workers.find(w=>w.serial===p.mechanic)
  if(!tech||!maintenanceAvailable(s,tech)||tech.agent?.task!=='Wartet die Presse'||
    !atStation(tech.agent)||maintenanceTask(s,tech)!==p) return 1
  const spot=maintenancePoint(s,p)
  return spot&&tech.agent.x===spot[0]&&tech.agent.y===spot[1]?1.9:1
}
function service(s,p,automatic=false) {
  if (serviceIssue(s,p)) return false
  const cause=automatic?null:manualCause(s,'service',p)
  if(!automatic) {
    manualRoutine(s,'technical')
    if(!lessonSatisfied(s,'care')) p.manualService=true
  }
  if(isFinisher(p.type)) s.finisherService=true
  p.service=serviceDuration(deviceActive(s,'spares'))
  const mechanic=s.workers.find(w=>maintenanceScope(s,w,p)&&maintenanceAvailable(s,w)&&!maintenanceTask(s,w))
  if(mechanic) p.mechanic=mechanic.serial
  else delete p.mechanic
  p[departments[p.type]?'status':'state']='Wartung'
  recordIntervention(s,cause,'service')
  const lot=p.name||p===activeFinisher(s)?s.job:p.remaining?p:null
  if(lot) recordLotCost(lot,'upkeep',SERVICE_COST)
  const machine=serviceMachine(s,p)
  book(s,-SERVICE_COST,"Wartung","service",equipmentPoint(machine))
  const name=p.name||buildables[p.type]?.[0]||'Linie '+p.id
  if(!automatic||!careAuthority(s,p)) announce(s,name+' wird gewartet. Kosten 12 M.','info',p.points?'overlays':machinePanel(s,p),name)
  return true
}
function startLocalService(s,p) {
  if(!p.service&&!s.incident&&!s.strike&&serviceMachine(s,p)?.health<serviceThreshold(s,p)&&
    !careAuthority(s,p)&&careEnabled(s,p)) service(s,p,true)
}

// A completed round protects a machine for a limited time. An idle or absent mechanic cannot renew it.
const maintenanceInterval=12, maintainedWear=.2
function wearFactor(s,drive,machine=serviceMachine(s,drive)) {
  const inspection=machine?.inspection
  if(!inspection||s.time-inspection.at>=maintenanceInterval) return 1
  const w=s.workers.find(w=>w.serial===inspection.worker)
  return w&&maintenanceScope(s,w,drive)&&maintenanceAvailable(s,w)?maintainedWear:1
}
function maintenanceSpots(s,m,o) {
  const occupied=new Set(stationPoints(s).map(point=>cell(...point)))
  for(const l of s.lines) for(const point of l.points) if(point) occupied.add(cell(...point))
  for(const w of m.roster||[]) if(w.department) occupied.add(cell(...w.department.spot))
  const outline=o.type?o:{...o,w:2,d:2}
  return workSpots(m,outline,occupied).filter(point=>safeWaitingSpot(...point))
}

function planMaintenance(s,m) {
  const prior=m.maintenance
  delete m.maintenance
  if(s.design||s.incident||s.strike) return
  const workers=m.roster.filter(w=>w.job==='Instandhaltung'&&w.agent&&maintenanceAvailable(s,w)&&!maintenanceTask(s,w))
  if(!workers.length) return
  m.maintenance=new Map()
  const drives=serviceDrives(s).filter(drive=>{
    const o=serviceMachine(s,drive)
    return o&&!o.removed&&!o.stopped&&!o.fitting&&!(o.buildUntil>s.time)&&!drive.service&&
      (departments[o.type]?o.operator!=null:drive.points?drive.remaining:activeMachines(s).includes(o)&&s.job)
  })
  const reserved=new Set(),positions=new Set()
  for(const worker of workers) {
    const {serial,agent}=worker
    const origin=cell(agent.x,agent.y)
    const previous=prior?.get(serial)
    const ready=drives.filter(drive=>!reserved.has(drive)&&maintenanceScope(s,worker,drive)&&
      (wearFactor(s,drive)===1||s.time-serviceMachine(s,drive).inspection.at>=maintenanceInterval-2))
    if(previous&&ready.includes(previous.drive)&&agent.activity==='preventive'&&atStation(agent)&&
      agent.x===previous.spot[0]&&agent.y===previous.spot[1]) {
      serviceMachine(s,previous.drive).inspection={at:s.time,worker:serial}
      reserved.add(previous.drive)
      positions.add(cell(...previous.spot))
    }
    let next,distance=65535
    for(const drive of ready) {
      if(reserved.has(drive)) continue
      const o=serviceMachine(s,drive)
      for(const spot of maintenanceSpots(s,m,o)) {
        const position=cell(...spot)
        if(positions.has(position)) continue
        const d=flow(m,position)[origin]
        if(d<distance) {
          distance=d
          next={drive,spot}
        }
      }
    }
    if(!next) continue
    reserved.add(next.drive)
    positions.add(cell(...next.spot))
    m.maintenance.set(serial,next)
  }
}

// Use the same stroke length for actual production and the stock forecast.
function pressAdvance(s,p,first,dt=1,forecast=false) {
  const pace=s.air?airPace(s,employee(s,first?0:1)):1
  const asset=s.finishRun?.steps.includes(p)?activeFinisher(s):p
  return dt*(p.speed||1)*(s.output??1)*pace/cycleTime(s.product)*(first?1.22:1.13)*hardwareRate(s,asset,forecast)
}

function scrapRisk(health) { return .016+(100-health)/1250 }
function pressWear(speed) { return .16*speed*speed }
function machinePanel(s,p) {
  const i=s.presses.indexOf(p)
  return i>=0?'press'+i:'overlays'
}

// Track the commissioned job, even if automatic service is toggled during the repair.
function finishManualService(s,p) {
  if(!p.manualService) return
  delete p.manualService
  recordWorkshopLesson(s,'care')
}

// Advance a service only once per machine, even if both posts are waiting on it.
function servicePending(s,p,dt) {
  if(!(p.service>0)) return false
  const machine=serviceMachine(s,p)
  p[departments[p.type]?'status':'state']='Wartung'
  p.service=Math.max(0,p.service-dt*serviceRate(s,p))
  if (!p.service) {
    finishManualService(s,p)
    if(departments[p.type]) {
      machine.grime=machineGrime(machine)
      machine.repairedAt=s.time
    }
    machine.health=100
    machine.lastService=s.time
    machine.serviceCount=(machine.serviceCount||0)+1
    const name=p.name||buildables[p.type]?.[0]||'Linie '+p.id
    announce(s,name+' ist wieder einsatzbereit.','success',p.points?'overlays':machinePanel(s,p),name)
  }
  return true
}

function pressNeedsStock(p,first,other) {
  return p.operation?first:p.made>=other.made
}
function pressIssue(s,p,first,other,servicing=false) {
  const needsStock=pressNeedsStock(p,first,other)
  const raw=needsStock&&needsBlank(s,s.product,0)
  const inputs=processIssue(s,p,needsStock,s.product,0)
  if(inputs) return inputs
  if(!s.job) return 'Kein Auftrag'
  if(p.made>=s.job.qty) return 'Los fertig'
  if(!s.operators?.[first?0:1]) return 'Wartet auf Personal'
  if(s.fumes>90) return 'Abgase'
  if(raw&&s.stock[s.product]<=0) return 'Material fehlt'
  if(raw&&!s.feeder.qty) return 'Wartet auf Lager'
  if(!servicing&&p.health<=0) return 'Defekt'
  if(p.operation&&!first&&!other.buffer) return 'Wartet auf Teile'
  if(p.buffer>=bufferLimit(s,'cart')) return 'Ausgabe voll'
  if(needsStock&&holdRelease(s)) return 'Wartet auf Freigabe'
  return ''
}

function serviceDisplacesPressWork(s,machine) {
  if(evacuation(s)||s.incident||s.strike||s.setup) return false
  if(s.finishRun&&cellBlocker(s,machine,true)) return false
  return activeStations(s).some((p,i,pair)=> (p===machine||s.finishRun)&&
    !p.removed&&!p.fitting&&!(p.buildUntil>s.time)&&!pressIssue(s,p,i===0,pair[1-i],true))
}

function runPress(s,p,dt) {
  if(p.removed) return
  if(p.fitting||p.buildUntil>s.time) {p.state='Umbau';return}
  if(evacuation(s)||s.incident) {
    p.state=s.strike?'Streik':s.incident.kind
    return
  }
  if(servicePending(s,p,dt)) return
  const pair=activeStations(s)
  if(p!==pair[0]&&p!==pair[1]) {p.state='Kein Auftrag';return}
  const first=pair[0]===p
  const other=pair[first?1:0]

  const reason=pressIssue(s,p,first,other)
  p.state=reason||'Läuft'
  if(reason) return
  const needsStock=pressNeedsStock(p,first,other)
  meterPress(s,p,first,dt)
  p.phase+=pressAdvance(s,p,first,dt)
  if (p.phase >= 1) {
    p.phase -= 1
    const machine=s.finishRun?activeFinisher(s):p
    const protection=wearFactor(s,machine)
    if (needsStock) {
      consumeInputs(s,s.product,p,0)
      if(p.speed>1&&!deviceActive(s,'control')&&random(s)<scrapRisk(p.health)) {
        p.scrap=(p.scrap||0)+1
        p.state='Ausschuss'
        p.health=Math.max(0,p.health-.36*protection)
        return
      }
    } else if(p.operation) other.buffer--
    if(!s.finishRun||!first) finishStroke(s,s.job,machine,p.made)
    p.made++
    if(!p.operation) recordPatentWork(s,'press',employee(s,first?0:1),s.product)
    p.worked=true
    p.buffer++
    p.health = Math.max(0, p.health - pressWear(p.speed)*hardwareWear(s,machine)*protection)
    if(!s.finishRun||!first) proveModernization(s,machine,s.product)
  }
}

// A short final batch and smaller just-in-time loads are also ready for pickup.
function cartBatch(s) {
  // The next lot can fill the machine buffers, but cannot mix with its predecessor at packing.
  if(s.runout) return 0
  return s.job?outputPickup(s,null).take:0
}

// Debit both outputs once, at the last pickup. No reservation is made just for approaching a press.
function pickCart(s,c) {
  const batch=cartBatch(s)
  if(!batch) {
    if(c.pickup) c.pickup=0
    return false
  }
  finishHaulLeg(s,c===s.cart?employee(s,2):c)
  if(!c.pickup&&cartStops(s).length>1) c.pickup=1
  else {
    c.pickup=0
    delete c.cartSorted
    passUnits(s,s.job,'pickup',batch,activeStations(s)[1].made-activeStations(s)[1].buffer)
    if(c===s.cart) c.load=batch
    else moveLoad(s.cart,c,batch)
    if(s.job.source==='opening'&&!lessonSatisfied(s,'flow')) recordWorkshopLesson(s,'flow')
    if(c===s.cart&&s.localPress?.door!=null) startDoorTrip(s,c)
    if(!finishingLine(s)) activeStations(s)[0].buffer-=batch
    activeStations(s)[1].buffer-=batch
  }
  return true
}

// Sorting is work at the bench. Never put a pair into an already full input buffer.
function unloadCart(s,c,dt) {
  if(s.waiting>=bufferLimit(s,'pack')) return false
  const w=c===s.cart?employee(s,2):c
  c.handoff=(c.handoff||0)+dt/cartUnloadDays(s)
  if(c.handoff<1) return false
  c.handoff=0
  passUnits(s,dispatchLot(s),'cart',1,loadedMain(s)+s.packed+s.lift.load+s.waiting)
  haulReceipt(s,w,dispatchLot(s),1,driverLoad(s,w)===1)
  s.waiting++
  if(c===s.cart) return !--c.load
  moveLoad(s.cart,c,-1)
  return !driverLoad(s,c)
}
function transport(s, dt) {
  const c = s.cart
  if(s.job&&!s.strike&&!s.incident) for(const w of mapOf(s).handlers||[]) {
    const a=w.agent
    if(w.lineId!==0||w.station!==2||a?.partTo!=null||!personalCart(w)||!atStation(a)) continue
    const [x,y]=cartTarget(s,w)
    if(a.x!==x||a.y!==y) continue
    if(driverLoad(s,w)) unloadCart(s,w,dt)
    else if(canDispatchCart(s,w)) pickCart(s,w)
    else delete w.pickup
  }
  const driver=employee(s,2)
  if (!s.job||s.strike||s.incident||s.posts[2]===null||driver?.agent) return
  if (!c.next) {
    if(!c.load&&!canDispatchCart(s,driver)) {
      c.pickup=0
      return
    }
    const target = cartTarget(s)
    if (c.x === target[0] && c.y === target[1]) {
      if (c.load) {
        if(s.localPress?.trip) finishDoorTrip(s,c)
        if(!unloadCart(s,c,dt)) return
      } else if(c.parked?.length) {
        finishHaulLeg(s,driver)
        recoverLoad(c)
      } else if(!pickCart(s,c)) return
    }

    // A relocated bench can send the trolley back on the road mid-transfer.
    c.handoff=0
    if(c.stopped&&s.chatting&&s.doors.size===1&&!s.gaps?.length&&!s.remodeled) {
      c.waits+=dt
      return
    }
    const m=mapOf(s),[targetX,targetY]=cartTarget(s)
    if(m.traffic) {
      const a={x:c.x,y:c.y,targetX,targetY,cargo:'trolley',wait:c.wait||0,previous:c.previous}
      const step=nextTile(a,m,true,true)
      if(step) {
        c.previous=cell(c.x,c.y)
        c.next=[c.x+step[0],c.y+step[1]]
        c.wait=0
      } else if(flow(m,cell(targetX,targetY))[cell(c.x,c.y)]!==65535) {
        c.wait=(c.wait||0)+dt
        c.waits+=dt
        return
      }
    } else c.next=route(s,[c.x,c.y],[targetX,targetY])[0]??null
    if (!c.next) {
      if(!c.stopped) announce(s,s.chatting?'Zwei Kollegen plaudern im Durchgang. '+employee(s,2).name+' steckt fest.':'Transportweg zum Packtisch blockiert.','warning',null)
      c.stopped = true
      c.waits += dt
      return
    }

    if(c.stopped) announce(s,'Der Wagen rollt wieder.','success','archive','cart')
    c.stopped = false
  }
  const dx = c.next[0]-c.x, dy = c.next[1]-c.y
  const distance = Math.hypot(dx,dy), move = Math.min(distance,motionSeconds(dt)*1.94*s.travel)
  c.heading = Math.sign(dx-dy) || c.heading
  c.away=dx+dy<0
  if(c.load&&move>0) flowCart(s,0,c.load,dt)
  c.distance += move
  c.x += dx/distance*move
  c.y += dy/distance*move
  if (move === distance) {
    c.x = c.next[0]
    c.y = c.next[1]
    if(c.load&&c.x===wallX&&c.y===s.localPress?.door&&s.localPress.trip) s.localPress.trip.crossed=true
    c.next = null
  }
}

// Use the very same packing rate for the simulated stroke and the monthly comparison.
function packingRate(s) { return 1.44*s.packSpeed }

// Small goods leave on the forklift. Large assemblies require a final handover at the exit.
const airfieldPoint=[-8,-31,1]
const handoverSeconds={rail:8,launch:12,flight:10,heavy:6}
function handoverReady(s,delivery) {
  if(delivery==='launch') return hasDock(s)&&!(s.water.buildUntil>s.time)
  if(delivery==='rail') return s.rail&&!(s.rail.buildUntil>s.time)
  return true
}
function completeShipment(s) {
  const exit=s.outbound
  if(exit?.delivery==='launch'||exit?.delivery==='rail') fileBrief(s,exit.delivery,{product:exit.product,qty:loadedMain(s)})
  delete s.outbound
  if(s.job.internal) s.shipment={id:s.product,n:s.delivered}
  dispatch(s)
}
function ship(s, dt) {
  const {lift}=s
  const before=lift.progress,back=lift.withdraw?.dist,cargo=lift.rear&&loadingUnits(s)
  loadGoods(s,dt)
  if(lift.rear&&before===0&&!lift.clock) lift.clock={drive:0,wait:0}
  if(lift.clock) {
    const moved=before!==lift.progress||back!==lift.withdraw?.dist
    lift.clock[moved?'drive':'wait']+=motionSeconds(dt)
    if(back&&!lift.withdraw&&!lift.rear) {
      const o=s.objects.find(o=>o.type==='dock'&&o.x===lift.dock)
      if(o) o.lastTrip=lift.clock
      delete lift.clock
    }
  }
  if(lift.blocked) return
  if(!lift.progress||cargo>loadingUnits(s)) startWithdrawal(lift)
  if(lift.progress) return

  // Bind a departing truck to the unloading bay before releasing it for the next order.
  if(lift.targetDock!==undefined&&(!lift.blocked||lift.hoist)) {
    reserveShipmentBay(s)
    delete lift.hoist
    delete lift.targetDock
  }
  if(lift.motor&&!liftInTrip(s)) delete lift.motor
}
function loadGoods(s,dt) {
  const lot=dispatchLot(s)
  if(s.strike||s.incident) return
  const exit=s.outbound
  if(exit) {
    if(!handoverReady(s,exit.delivery)) return
    exit.remaining-=motionSeconds(dt)
    if(exit.remaining<=0) completeShipment(s)
    return
  }
  if (lot&&s.waiting > 0&&canPack(s)) {
    if(s.packSpeed>0) meterPacking(s,lot,false,dt)
    s.packing += dt*packingRate(s)
    if (s.packing >= 1) {
      s.packing -= 1
      passUnits(s,lot,'pack',1,loadedMain(s)+s.packed+s.lift.load)
      packedAtTables(s,lot)
      s.waiting--
      const worker=packingInventor(s)
      firstPack(s,worker)
      careerPack(s,lot,worker)
      packedForRecord(s,lot.product,worker,lot)
      s.packed++
      provePackingUpgrade(s,lot.product)
      recordPatentWork(s,'bench',worker,lot.product)
      recordThroughput(s)
      s.boxes=Math.max(0,s.boxes-1)
    }
  }
  const lift = s.lift
  if(!liftInTrip(s)&&lift.dock&&!shippingDock(s)) clearLiftBay(s,motionSeconds(dt))
  advanceRollers(s,motionSeconds(dt))
  if(lift.withdraw) {
    withdrawLift(s,motionSeconds(dt))
    return
  }
  const side=s.sideDispatch
  const sideTurn=side&&(side.stage==='pickup'||side.stage==='forks'||side.stage==='stage'&&!lift.progress&&!s.toLift)
  if((s.posts[7]===null||employee(s,7)?.agent)&&loadingMode(s,sideTurn?dispatchPalletLot(s):lot)!=='direct') return
  if(shipSidePallet(s,dt)) return
  if(!lot&&!lift.progress) return
  if (lift.progress === 0 && s.atLift < palletUnits && s.atLift + loadedMain(s) < dispatchTarget(s)) return

  // Hold a mixed pallet at the ramp until the replacement truck has actually backed in.
  if(lift.load&&!shippingTruckReady(s)) return
  const old = lift.progress
  lift.progress=advanceLift(s,motionSeconds(dt))
  if(lift.load&&lift.progress>old) flowMove(s,lot,'fork','lift',dt)
  if (old < .5 && lift.progress >= .5) {
    lift.load = Math.min(loadingLimit(s),s.atLift)
    passUnits(s,lot,'fork',lift.load,loadedMain(s))
    s.atLift -= lift.load
    if(s.atLift||sidePalletAtStand(s)) lift.rolling=rollerSeconds
    s.packed -= lift.load
  }
  if (lift.progress >= 1) {
    if(!lot) {lift.progress=0;return}
    const rush=rushPending(s)
    const boxed=boxedGoods(lot)
    const before=loadedMain(s)
    const room=boxed?truckLimit(s)-loadingList(s).n:lift.load
    const lifted=Math.min(room,lift.load,rush&&before<24?24-before:lift.load)
    if(!lot.internal) {
      measureLine(s)
      firstPallet(s,lifted)
      s.lineLog.loaded+=lifted
    }
    passUnits(s,lot,'lift',lifted,before)
    const done=before+lifted
    if(s.runout) lot.delivered=done
    else s.delivered=done
    lift.load-=lifted
    lift.progress=lift.load?old:0

    // A handover on the last tick of December belongs to December.
    if(rush&&done>=24) holidayDelivery(s)
    else if(boxed&&done<lot.qty&&lifted===room) departLoaded(s,loadingList(s))
    if(done===lot.qty) {
      const {delivery}=productionRecipe(lot.product)
      const duration=handoverSeconds[delivery]
      if(duration&&!lot.internal&&!lot.legacyFinish) s.outbound={product:lot.product,delivery,duration,remaining:duration}
      else completeShipment(s)
    } else if(before<lot.qty/2&&done>=lot.qty/2) {
      announce(s,loadingProgress(lot.product,done,lot.qty),'info','order','shipment')
    }
  }
}

// A side-line pallet travels through the same apron and forklift route as the main load.
function shipSidePallet(s,dt) {
  const pallet=s.sideDispatch
  if(!pallet) return false
  const lift=s.lift
  if(pallet.stage==='stage'&&!lift.progress&&!s.toLift) pallet.stage='pickup'
  if(pallet.stage!=='pickup'&&pallet.stage!=='forks') return false
  if(pallet.stage==='forks'&&!shippingTruckReady(s)) return true

  const old=lift.progress
  const lot=dispatchPalletLot(s)
  lift.progress=advanceLift(s,motionSeconds(dt),lot)
  if(pallet.stage==='forks'&&lift.progress>old) flowMove(s,lot,'fork','lift',dt)
  if(old<.5&&lift.progress>=.5) {
    passUnits(s,lot,'fork',pallet.n,lot?.truckReady)
    pallet.stage='forks'
    if(s.atLift) lift.rolling=rollerSeconds
  }
  if(lift.progress<1) return true

  const n=Math.min(truckLimit(s)-loadingList(s).n,pallet.n)
  lift.progress=0
  if(lot) {
    passUnits(s,lot,'lift',n,lot.truckReady)
    lot.truckReady+=n
    pallet.n-=n
    if(pallet.n) lift.progress=old
  }
  if(!lift.progress) delete s.sideDispatch
  collectGoods(s)
  return true
}

function updateSpeed(s) {
  // A packer's progress already affects the tables. Only the press team sets the press pace.
  let pressStars=0
  s.operators=activeStations(s).map((p,i)=>{
    const assigned=employee(s,i)
    pressStars+=assigned?.ability??2
    if (!assigned) return false
    return !assigned.agent||assigned.agent.activity==='press'&&atStation(assigned.agent)
  })
  const skill=pressStars/s.operators.length
  const staffed=Math.min((s.shiftSize||s.workers.length)/9,1)
  const morale=(.78+s.mood/365)*(1-s.fumes*.005)*(1-(s.heat||0)*.003)
  s.output=staffed*(.92+skill*.04)*morale*(s.hours/8)
  const fast=mapOf(s).costs[cell(Math.floor(s.cart.x),Math.floor(s.cart.y))]===5
  s.travel=(fast?1.5:1)*Math.max(.5,morale)
  s.packSpeed=morale*packingContribution(s,true)/2*(s.boxes?1:.6)
  const dock=activeDock(s,'Versand')
  if(!liftInTrip(s)&&s.lift.dock!==dock?.x) {
    s.lift.parkedX=liftOrigin(s)
    s.lift.dock=dock?.x
  }
  applyUpgrades(s)
}

// Both workers must reach the same cell. The trolley collects from a third free face.
function cellBlocker(s,o,servicing=false) {
  if(!s.job) return 'Kein Auftrag'
  if(s.finishRun.legacy) return
  if(dockMissing(s,s.product)) return 'Baudock fehlt'
  if(productionRecipe(s.product).site==='dock'&&s.water.buildUntil>s.time) return 'Umbau'
  if(productionRecipe(s.product).site==='rail'&&(!s.rail||s.rail.buildUntil>s.time)) return 'Gleisanschluss'
  if(!o) return 'Fehlt · '+finishFamilies[productionRecipe(s.product).family].name
  if(o.fitting||o.buildUntil>s.time) return 'Umbau'
  if(o.stopped) return 'Stillstand'
  if(!servicing&&o.service>0) return 'Wartung'
  if(!servicing&&o.health<=0) return 'Defekt'
  if(!s.finishRun.pickup) return 'Zugang fehlt'
}

function runMainLine(s,dt) {
  const run=s.finishRun
  const machine=activeFinisher(s)
  let blocked=run&&cellBlocker(s,machine)

  // A mechanic can finish maintenance even if the contract changed meanwhile.
  if(s.finisherService&&!s.incident&&!s.strike) {
    s.finisherService=false
    for(const o of s.objects) if(o.service>0&&isFinisher(o.type)) {
      servicePending(s,o,dt)
      if(o.service>0) s.finisherService=true
    }
  }

  // The final tick of a repair belongs to maintenance, even when it finishes this frame.
  if(!run&&!s.setup) {
    for(const p of s.presses) runPress(s,p,dt)
    return
  }
  const pair=activeStations(s)
  if(run) for(const p of s.presses) if(p.service>0) runPress(s,p,dt)
  if(!blocked&&s.setup) {
    if(!run&&s.presses.some(p=>p.service>0)) {
      for(const p of s.presses) servicePending(s,p,dt)
      blocked='Wartung'
    } else {
      blocked='Umbau'
      if(!s.incident&&!s.strike&&s.operators?.every(Boolean)&&!pair.some(p=>p.removed||p.fitting||p.buildUntil>s.time)) {
        s.setup.remaining-=motionSeconds(dt)
        if(s.setup.remaining<=0) {
          const owner=machine||s.presses[0]
          owner.tooling=s.product
          delete s.setup
        }
      }
    }
  }
  for(const p of pair) {
    if(blocked) p.state=blocked
    else {
      if(machine) {
        p.health=machine.health
        p.speed=machine.speed||1
      }
      runPress(s,p,dt)
      if(machine) machine.health=p.health
    }
  }
  if(machine) {
    for(const p of pair) p.health=machine.health
    const busy=pair.some(p=>p.state==='Läuft')
    machine.state=busy?'Läuft':pair[0].state
    sampleUsage(machine,busy,dt)
  }
}

function tick(s, dt = step, observe=true) {
  if (s.lost) return
  const before=s.time,seconds=motionSeconds(dt)
  const boundary=(s.month+1)*MONTH
  const closing=before+dt>=boundary

  // Settle work already performed under yesterday's prices, stock and cash balance.
  if(closing) advanceOwnedWorks(s,boundary-before)
  s.time+=dt
  if(closing) monthEnd(s,true)
  finishWork(s)
  if(s.fittingKeys) advanceRetrofits(s,seconds)
  if(s.finishRun&&!s.finishRun.legacy&&s.finishRun.revision!==s.revision) bindFinisher(s)
  if(s.drill&&s.time>=s.drill.until) finishDrill(s)
  if(s.mayor?.pondUntil) checkPond(s)
  if (s.incident&&s.incident.until<=s.time) {
    s.incident=null
    s.revision++
    announce(s,'Die Störung ist behoben. Die Produktion läuft wieder an.','success')
  }
  advanceRail(s,seconds)
  advanceNetwork(s,dt,closing?0:dt)
  advanceAccidentCare(s)
  if(closing&&s.time>boundary) advanceOwnedWorks(s,s.time-boundary)
  if(s.visit) advanceVisits(s,seconds)
  const previousRacks=rackSnapshot(s)
  advanceStaff(s,dt)
  if(previousRacks) {
    recordRackChanges(s,previousRacks,rackSnapshot(s))
    shareRackInputs(s)
  }
  const suppliedRacks=previousRacks&&rackSnapshot(s)
  if(s.departments) runDepartments(s,dt)
  if (s.time>=(s.nextCheck||0)) {
    handleMarket(s)
    updateSpeed(s)
    s.nextCheck=s.time+.2
    const machine=activeFinisher(s)
    for(const p of machine?[machine]:s.presses) startLocalService(s,p)
    for(const o of s.objects) if(departments[o.type]&&!o.stopped) startLocalService(s,o)
  }

  if(s.job&&!s.trial&&!s.design) {
    for(const o of s.finishRun?[activeFinisher(s)]:s.presses) {
      if(o&&!o.removed&&(o.service>0||o.health<=0))
        driveStopped(s,o,s.job,dt,o.service>0,serviceDisplacesPressWork(s,o))
    }
  }
  operateLines(s,dt)
  samplePlant(s,dt)
  runMainLine(s,dt)
  observeMarketStops(s,dt)
  const {distance,handoff}=s.cart,driver=employee(s,2)
  transport(s,dt)
  if(driver&&!driver.agent) measureHaul(s,driver,dt,s.cart.distance-distance,handoff!==s.cart.handoff&&!!(handoff||s.cart.handoff))

  // Older saves recorded packing deliveries before machine handovers were measured.
  if(!s.design) {
    countMeter(s,'cartClock',dt)
    countMeter(s,'supplyClock',dt)
  }
  ship(s,dt)
  sampleProduction(s,dt)
  if(s.rackReturns) reconcileRackReturns(s)
  if(suppliedRacks) {
    recordRackChanges(s,suppliedRacks,rackSnapshot(s))
    for(const rack of suppliedRacks.amounts.keys()) if(rack.drain) advanceRackDrain(s,rack)
  }
  observeProblems(s,observe)
  observeIntervention(s,observe)
  if(Math.floor(s.time*2)!==Math.floor(before*2)) advanceClimate(s)
  if(Math.floor(s.time)!==Math.floor(before)) {
    observeCrossings(s)
    measureLine(s)
    if(s.management) runExecutives(s)
    checkLandmarks(s)
    if(s.network.plants.some(p=>p.offer)||s.incident) advanceChronicle(s,true)
    else closeTales(s)
  }

  // Settle all costs of this tick before testing solvency and the reserve.
  if(closing) closeCashDay(s)
  checkChapters(s)
}

// Both original presses retain their assigned foundations and can be replaced at the same spot.
function pressResale(p) {
  return Math.round((p.cost+retrofitValue(p))*.85*(p.health/100))
}
function newPressState(s) {
  return {health:100,grime:0,age:s.month,removed:false,state:'Umbau'}
}
function tradePress(s,p,duration=buildSeconds(p)) {
  if(s.lost||p.fitting||p.service>0||p.buildUntil>s.time) return
  const cost=p.cost
  if(p.removed) {
    if(s.money<cost) return
    resetThroughput(s,p)
    book(s,-cost,'Ersatz · '+p.name,'investment',equipmentPoint(p))
    s.assetValue+=cost

    // A replacement inherits the order counts and paid blanks, not the old motor's odometer.
    Object.assign(p,newPressState(s),{phase:0,usage:0,observed:0,scrap:0})
    delete p.lastService
    delete p.serviceCount
    delete p.repairedAt
    commissionAsset(s,p)
    startAssembly(s,p,duration)
  } else {
    const proceeds=pressResale(p)
    retireAsset(s,p,proceeds)
    book(s,proceeds,'Verkauf · '+p.name,'disposal',equipmentPoint(p))
    s.assetValue-=cost+retrofitValue(p)
    delete p.retrofit
    delete p.favorite
    p.removed=true
    p.state='Verkauft'
  }
  s.revision++
}
