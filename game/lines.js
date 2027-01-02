'use strict'

// Extra tables alongside the main packing station give up to two existing helpers their own workstations.
function reliefTable(o) { return o.type==='bench'&&o.relief===true&&!o.lineId }
function looseTable(o) { return o.type==='bench'&&!o.lineId&&!o.relief }
function reservePackers(s) {
  return s.workers.filter(w=>w.job==='Verpackung'&&w.post<0&&w.onDuty&&!w.lineId&&!w.department&&coversWorkshop(s,w))
}
function reliefSpot(s,m,bench,reserved) {
  if(!closeToTable(s,bench)) return
  const access=flow(m,cell(...home))
  return workSpots(m,bench,reserved).find(point=>access[cell(...point)]!==65535)
}
function assignReliefTables(s,m,staff) {
  delete m.relief
  if(!s.objects.some(reliefTable)) return
  const pool=reservePackers(s).slice(0,2)
  const reserved=new Set(stationPoints(s).map(point=>cell(...point)))
  reserveDispatch(s,m,reserved)
  for(const l of s.lines) for(const point of l.points) if(point) reserved.add(cell(...point))
  for(const w of staff) if(w.department) reserved.add(cell(...w.department.spot))
  m.relief=new Map()
  for(const bench of s.objects) {
    if(!pool.length) break
    if(!reliefTable(bench)||bench.buildUntil>s.time) continue
    const spot=reliefSpot(s,m,bench,reserved)
    if(!spot) continue
    const worker=pool.shift()
    reserved.add(cell(...spot))
    m.relief.set(worker.serial,{bench,worker,spot})
  }
}
function reliefOperator(s,o) {
  for(const item of mapOf(s).relief?.values()||[]) if(item.bench===o) return item
}

// The side gate handles ordinary shipments. Oversize jobs use the dedicated main dispatch.
function lineMachine(s,id) {
  return s.objects.find(o=>o.lineId===id&&o.type!=='bench')
}
function lineBench(s,id) {
  return s.objects.find(o=>o.lineId===id&&o.type==='bench')
}
function lineSupports(o,id) {
  const recipe=productionRecipe(id)
  return !!o&&recipe?.delivery==='truck'&&(o.type==='press'?recipe.paired:o.type===finishType(id))
}
function lineProducts(s,o) {
  return o&&(o.type==='press'||isFinisher(o.type))?s.skills.filter(id=>lineSupports(o,id)):[]
}
function availableForLine(s,o) {
  return !o.lineId&&(!s.job||activeFinisher(s)!==o)&&lineProducts(s,o).length>0
}

// A dedicated station and its own packing table cannot also feed the main trolley.
const lineJobs=['Fertigung','Verpackung','Transport']
function commission(s,press,partner,product=s.product,handover=0) {
  if(!press||!availableForLine(s,press)) return false
  const desks=s.objects.filter(looseTable)
  const dist=o=>Math.abs(o.x-press.x)+Math.abs(o.y-press.y)
  const table=partner||desks.sort((a,b)=>dist(a)-dist(b))[0]
  if(!desks.includes(table)) return false
  const options=lineProducts(s,press)
  if(!s.design&&isFinisher(press.type)) resetThroughput(s,press)
  const id=++s.lineSerial
  const line={id,collection:'full',releaseMode:'push',shipmentStart:s.time,product:options.includes(product)?product:options[0],remaining:0,parts:0,packed:0,phase:0,packing:0,done:0,
    service:0,auto:true,speed:1,state:'Bereit',crew:[],next:0,goal:1}
  const until=Math.max(press.buildUntil||0,table.buildUntil||0,handover)
  if(until>s.time) {
    holdLine(line,until)
    line.inauguration=true

    // Coupling two existing machines has a handover but no separate construction site.
    s.nextWork=Math.min(s.nextWork??Infinity,until)
  } else if(!s.design) printLine(s,line)
  s.lines.push(line)
  table.lineId=press.lineId=id
  s.revision++
  return true
}

// A reused bench may still be under installation when the press is moved.
function holdLine(line,until) {
  line.buildUntil=Math.max(until,line.buildUntil||0)
  line.state='Umbau'
}

function retireLine(s,id) {
  const line=s.lines.find(l=>l.id===id)
  if(line?.remaining) {
    buyerResult(s,{...line,price:line.rate},'failed')
    cancelLot(s,line)
    if(s.sideDispatch?.lotId===line.lotId) delete s.sideDispatch
  }
  s.lines=s.lines.filter(l=>l.id!==id)
  releaseInputs(s,id)
  for(const order of s.orderQueue) if(order.routeLine===id) delete order.routeLine
  for(const w of s.workers) {
    for(const key of ['assignment','pendingScope']) if(w[key]?.lines) {
      w[key].lines=w[key].lines.filter(n=>n!==id)
      if(w[key].routes) delete w[key].routes[id]
      if(w[key].paths) delete w[key].paths[id]
      if(!w[key].lines.length) w[key]=null
    }
  }
  for(const o of s.objects) if(o.lineId===id) {
    delete o.lineId
    delete o.usage
    delete o.observed
  }
  for(const w of [...s.workers,...s.cart.robots||[]]) if(w.lineId===id) {
    delete w.lineId
    delete w.station
  }
  s.revision++
}

// Secure distinct reachable working spaces around each machine.
function workSpots(m,o,reserved) {
  const points=[]
  for(let i=0;i<o.w;i++) points.push([o.x+i,o.y+o.d],[o.x+i,o.y-1])
  for(let i=0;i<o.d;i++) points.push([o.x+o.w,o.y+i],[o.x-1,o.y+i])
  // Prefer a post outside the forklift lane. Keep a constrained layout usable if there is no other access.
  return points.filter(([x,y])=>m.costs[cell(x,y)]&&!reserved.has(cell(x,y)))
    .sort((a,b)=>Number(inLiftLane(a))-Number(inLiftLane(b)))
}
function lineWorkplaces(m,press,bench,reserved) {
  const intake=workSpots(m,press,reserved)
  const desk=new Set(workSpots(m,bench,reserved).map(p=>cell(...p)))

  // Keep shared corners free for a table with fewer approaches.
  intake.sort((a,b)=>Number(desk.has(cell(...a)))-Number(desk.has(cell(...b))))
  for(const [x,y] of intake.slice(0,2)) reserved.add(cell(x,y))
  const out=workSpots(m,bench,reserved)
  for(const [x,y] of out.slice(0,2)) reserved.add(cell(x,y))
  return [intake[0],out[0],intake[1],out[1]]
}

// A restriction follows either the product or the physical line. The original workshop is line zero.
function coversLine(w,id,product) {
  const scope=w.assignment
  return !w.plantId&&(!scope||(scope.lines?scope.lines.includes(id):scope.product===product))
}

// Both presses share an intake and a trolley on paired orders. On sequential lines the
// first station receives material and the final station hands the product to the trolley.
function machineTransportSide(s,id,product,machine) {
  if(id===0&&machine&&finishingLine(s,product)) return machine===1?'before':'after'
}
function coversTransport(s,w,id,product,direction) {
  if(!coversLine(w,id,product)) return false
  const paths=w.assignment?.paths?.[id]
  if(paths) return direction==='after'?paths.includes('output'):paths.some(key=>key!=='output')
  const route=w.assignment?.routes?.[id]
  if(!route) return true
  if(route.direction!=='both'&&route.direction!==direction) return false
  const side=machineTransportSide(s,id,product,route.machine)
  return !side||side===direction
}

// Keep the old product's handlers and packing crew on duty until their last pallet leaves.
function coversWorkshop(s,w) {
  const job=s.runout&&department(w)
  const product=job==='Transport'||job==='Verpackung'?s.runout.product:s.product
  return (w.assignment?.routes?.[0]||w.assignment?.paths?.[0])&&shiftTrade(w)==='Transport'?
    coversTransport(s,w,0,product,'after'):coversLine(w,0,product)
}
function shiftTrade(w) {
  if(w.post===7) return
  const job=department(w)
  return lineJobs.includes(job)||job==='Instandhaltung'?job:undefined
}
function availableTrade(w) {
  const job=shiftTrade(w)
  return lineJobs.includes(job)&&(!w.department||job!=='Fertigung')
}
function lineStaff(s) {
  return s.workers.filter(w=>!w.plantId&&w.onDuty!==false&&!w.sick&&!w.training&&availableTrade(w))
}

// A temporarily absent specialist still owns a post. Only a genuinely uncovered trade needs an advert.
function lineCover(s,line,job,absentOnly=false) {
  return s.workers.find(w=>(!absentOnly||w.training||w.sick||w.onDuty===false)&&
    availableTrade(w)&&department(w)===job&&coversCrewSlot(s,w,line,job))
}
function coversCrewSlot(s,w,{id,product},job) {
  return job==='Transport'?coversTransport(s,w,id,product,'after'):coversLine(w,id,product)
}
function advertiseLine(s,line) {
  for(const job of lineJobs) if(!lineCover(s,line,job)) advertiseJob(s,job,true)
}

// The primary trolley retains its route and the legacy save fields. Other loads belong to a driver.
function lineDrivers(s,id=0,product=id?s.lines.find(l=>l.id===id)?.product:s.product) {
  return s.workers.filter(w=>w.serial!==s.posts[7]&&w.onDuty!==false&&!w.training&&!w.sick&&shiftTrade(w)==='Transport'&&coversLine(w,id,product))
}
function lineHaulers(s,id,product) {
  return lineDrivers(s,id,product).filter(w=>coversTransport(s,w,id,product,'after'))
}

// An idle product retains observations until the people allowed to handle it change.
function driverIds(s,id,product) {
  return lineHaulers(s,id,product).map(w=>w.serial).join(',')
}
function updateTransportTeams(s) {
  const teams=s.cart.teams??={}
  for(const id of measuredProducts(s)) {
    const next=driverIds(s,0,id)
    if(teams[id]!==undefined&&teams[id]!==next) resetProductPace(s,id)
    teams[id]=next
  }

  // Side lines retain their history for display. Only new observations count for forecasts.
  for(const l of s.lines) {
    const next=driverIds(s,l.id,l.product)
    const row=s.floorLog?.rates[l.id]
    if(row&&l.team!==undefined&&l.team!==next) row.current=0
    l.team=next
  }
}

// Only count each cart once. Floaters covering two live calls divide their time between them.
function transportShare(s,id,product) {
  let count=0
  for(const w of lineHaulers(s,id,product)) {
    const assigned=l=>l.crew?.[2]===w.serial
    const here=id?s.lines.some(l=>l.id===id&&assigned(l)):s.posts[2]===w.serial
    const other=Number(!!id&&!!s.job&&w.serial===s.posts[2])+s.lines.filter(l=>l.id!==id&&l.remaining&&assigned(l)).length
    if(here) count+=1/(1+other)
    else if(!other) {
      const main=id&&s.job&&coversWorkshop(s,w)
      const otherCalls=s.lines.filter(l=>l.id!==id&&l.remaining&&coversCrewSlot(s,w,l,'Transport')).length
      count+=1/(1+Number(!!main)+otherCalls)
    }
  }
  return count*cartStage(s).count
}
function sideCartRate(s,l,product=l.product) {
  const count=transportShare(s,l.id,product)
  if(!count||!l.points?.[2]||!l.points[3]) return count?MONTH:0
  const [x,y]=l.points[2],[a,b]=l.points[3]
  const trip=2*(Math.abs(x-a)+Math.abs(y-b))/(1.88*secondsPerDay*cartTravelBoost(s))
  const load=ruleFor(s,l,'cart')?expectedLoad(s,l):4
  return count*load*MONTH/(trip+.52+load*partTravel(s,product,l.points[0]))
}
function carrierBySerial(s,serial) {
  return serial<0?s.cart.robots?.find(r=>r.serial===serial):workerBySerial(s,serial)
}
function driverLoad(s,w) {
  if(!w) return 0
  if(w.lineId) {
    const l=s.lines.find(l=>l.id===w.lineId)
    return l?.loads?.[w.serial]??(!l?.loads&&l?.crew[2]===w.serial?l.transit||0:0)
  }
  return w.post===2?s.cart.load:s.cart.loads?.[w.serial]||0
}
function mainTransit(s) {
  return s.cart.load+(s.cart.transit||0)
}
function moveLoad(l,w,qty) {
  l.loads??={}
  l.transit=(l.transit||0)+qty
  const load=(l.loads[w.serial]||0)+qty
  if(load) l.loads[w.serial]=load
  else delete l.loads[w.serial]
}

// A shift change, illness or dismissal leaves a loaded trolley at its last reachable tile.
function parkCart(l,serial,spot,driver) {
  if(driver) delete driver.haulLeg
  l.parked??=[]
  const parked={qty:l.loads[serial],spot}
  if(driver?.cartSorted) {
    parked.cartSorted=driver.cartSorted
    delete driver.cartSorted
  }
  l.parked.push(parked)
  delete l.loads[serial]
}
function parkLoads(s,l,roster) {
  if(!l.transit) return
  const id=l===s.cart?0:l.id
  if(!l.loads) {
    const serial=l.crew?.[2]
    l.loads={[serial]:l.transit}
  }
  for(const key in l.loads) {
    const w=roster?.get(+key)
    if(w&&w.station===2&&w.lineId===id&&shiftTrade(w)==='Transport'&&(id||w.post<0)) continue
    const driver=w||carrierBySerial(s,+key),a=driver?.agent
    const spot=a?[a.x,a.y]:id?l.points?.[2]:home
    parkCart(l,key,spot||home,driver)
  }
}

// A remodel may have covered the tile of an unattended cart.
function parkedSpot(s,l) {
  return l.parked?.length?nearGoal(mapOf(s),l.parked[0].spot):null
}
function recoverLoad(l,w) {
  const {qty,cartSorted}=l.parked.shift()
  if(cartSorted) (w||l).cartSorted=cartSorted
  l.transit-=qty
  if(w) moveLoad(l,w,qty)
  else l.load=qty
}

// A transfer already in hand is delivered before a new assignment takes effect.
function onLineTrip(s,w) {
  if(partTrip(s,w)) return true
  if(w.lineId) {
    if(w.station===2) return !!driverLoad(s,w)
    return false
  }
  if(w.post<0&&w.station===2) return !!(driverLoad(s,w)||w.pickup&&cartStock(s))
  return w.post===2&&!!(s.cart.load||s.job&&(s.cart.next||s.cart.pickup))||w.post===4&&s.bringBoxes
}
function validScope(s,scope) {
  if(scope==null) return true
  if(scope.product!==undefined) return !scope.lines&&scope.routes===undefined&&scope.paths===undefined&&s.skills.includes(scope.product)
  const ids=scope.lines
  if(!Array.isArray(ids)||!ids.length||ids.length!==new Set(ids).size||
    !ids.every(id=>id===0||s.lines.some(l=>l.id===id))) return false
  const rows=table=>table&&typeof table==='object'&&!Array.isArray(table)&&
    Object.keys(table).every(key=>ids.some(id=>String(id)===key))
  const {routes,paths}=scope
  if(paths!==undefined) return routes===undefined&&!!rows(paths)&&ids.every(id=>Object.hasOwn(paths,id)&&
    (paths[id]===null||Array.isArray(paths[id])&&paths[id].length&&paths[id].length===new Set(paths[id]).size&&
      paths[id].every(key=>validTransportPath(s,key))))
  return routes===undefined||!!rows(routes)&&Object.entries(routes).every(([key,route])=>
    Number.isInteger(route?.machine)&&route.machine>=0&&route.machine<=(key==='0'?2:1)&&
    ['both','before','after'].includes(route.direction))
}
function validTransportPath(s,key) {
  if(typeof key!=='string') return false
  if(key==='output'||key==='input:blank') return true
  if(key.startsWith('input:')) return Object.hasOwn(departments,key.slice(6))
  const shop=/^shop:([1-9]\d*)$/.exec(key)
  return !!shop&&Number.isSafeInteger(+shop[1])&&+shop[1]<=s.assetSerial
}

// A pending transfer drains the entire fleet before any cart accepts another pickup.
function canDispatchCart(s,w) {
  const owner=w?.operatorId==null?w:workerBySerial(s,w.operatorId)
  return owner?.pendingScope===undefined
}
function fleetBusy(s,w) {
  return onLineTrip(s,w)||s.cart.robots?.some(r=>r.operatorId===w.serial&&onLineTrip(s,r))
}
function assignScope(s,w,scope,plant=0) {
  if(!w||!shiftTrade(w)||!validScope(s,scope)||(scope?.routes||scope?.paths)&&shiftTrade(w)!=='Transport'||
    plant&&(!plantAt(s,plant)?.owned||scope)) return false
  if(fleetBusy(s,w)) {
    w.pendingScope=scope
    w.pendingPlant=plant
    return true
  }
  delete w.pendingScope
  delete w.pendingPlant
  delete w.pickup
  delete w.lineId
  delete w.station
  if(plant) w.plantId=plant
  else delete w.plantId
  if(scope) w.assignment=scope
  else delete w.assignment
  s.revision++
  return true
}

// Satellite sites use monthly capacity. Each distinct trade can support one of their crews.
function plantTrades(s,id) {
  const trades=new Set()
  for(const w of s.workers) if(w.plantId===id&&!w.sick&&!w.training) {
    const trade=shiftTrade(w)
    if(trade) trades.add(trade)
  }
  return trades
}
function plantStaffFactor(s,p) {
  const m=mapOf(s)
  m.crewFactors??={}
  return m.crewFactors[p.id]??=1+plantTrades(s,p.id).size*.05
}
function completeTransfers(s) {
  for(const w of s.workers) {
    if(w.plantId&&!plantAt(s,w.plantId)?.owned) assignScope(s,w,null)
    if(w.pendingScope!==undefined&&!fleetBusy(s,w)) {
      const target=w.pendingPlant
      if(target&&!plantAt(s,target)?.owned) {
        delete w.pendingScope
        delete w.pendingPlant
      } else assignScope(s,w,w.pendingScope,target)
    }
  }
}

// Match by profession. An applicant from a different trade must first be reassigned.
function takeLineCrew(pool,jobs=lineJobs) {
  return jobs.map(job=>{
    const i=pool.findIndex(w=>department(w)===job)
    if(i>=0) return pool.splice(i,1)[0]
  })
}
function nextLineCrew(s,target,product=target?.product??s.product) {
  const line={id:target?.id??s.lineSerial+1,product}
  const pool=lineStaff(s)
  return lineJobs.map((job,i)=>{
    const hands=pool.filter(w=>shiftTrade(w)===job&&coversCrewSlot(s,w,line,job))
    const current=hands.find(w=>w.serial===target?.crew?.[i])
    return (current||hands.find(w=>w.assignment)||hands.find(w=>w.post<0&&!w.lineId)||hands.find(w=>w.post<0)||hands[0])?.serial
  })
}
function missingLineJob(line) {
  return lineJobs.find((job,i)=>line.crew[i]==null)
}
function lineHeadcount(line) {
  return line.crew.filter(serial=>serial!=null).length
}

// Each slot is covered by one qualified person. Only an actual visit can perform work.
function assignLines(s,m) {
  const reserved=new Set(stationPoints(s).map(point=>cell(...point)))
  if(s.lines.length) reserveDispatch(s,m,reserved)
  for(const l of s.lines) {
    l.points=lineWorkplaces(m,lineMachine(s,l.id),lineBench(s,l.id),reserved)
  }
  for(const w of s.workers) if(w.lineId&&!s.lines.some(l=>l.id===w.lineId)) {
    delete w.lineId
    delete w.station
  }
}
function coverLines(s,m) {
  if(m.roster&&!s.design) {
    const active=new Map(m.handlers.map(w=>[w.serial,w]))
    parkLoads(s,s.cart,active)
    for(const l of s.lines) parkLoads(s,l,active)
  }
  const pool=lineStaff(s),load=new Map()
  for(const w of pool) load.set(w.serial,w.post>=0?1:0)
  for(const l of s.lines) {
    l.crew=lineJobs.map((job,i)=>{
      const absent=m.absent?.some(w=>w.absentLine===l.id&&department(w)===job)
      let best,score=Infinity
      for(const w of pool) {
        if(shiftTrade(w)!==job||!coversCrewSlot(s,w,l,job)) continue
        if(w.absentLine===l.id) {best=w;break}
        if(absent&&l.crew?.[i]!==w.serial&&(load.get(w.serial)||!freeForCover(s,w))) continue
        const current=w.lineId===l.id&&w.station===i
        const rank=current&&onLineTrip(s,w)?-10:load.get(w.serial)*2-Number(current)-Number(!!w.assignment)
        if(rank<score) {best=w;score=rank}
      }
      if(best) load.set(best.serial,load.get(best.serial)+1)
      return best?.serial??null
    })
  }
  m.coverage=true
}

// Run the actual scheduler on draft rows. Shared operators can be busy on an earlier line in the same plan.
function plannedCrew(s,product) {
  const target={id:s.lineSerial+1,product}
  const lines=[...s.lines.map(({id,product})=>({id,product})),target]
  coverLines({...s,lines},{})
  const crew=target.crew.map((serial,i)=>serial??lineCover(s,target,lineJobs[i])?.serial)
  return {crew,lines:lines.slice(0,-1),...lineHiring(s,crew)}
}
function mainDemand(s,w) {
  if(!s.job||w.post<0||!coversWorkshop(s,w)) return false
  if(w.post===2) return !!(s.cart.load||s.cart.next||s.cart.parked?.length||cartBatch(s))
  if(w.post===3||w.post===4) return s.waiting>0||w.post===4&&(s.bringBoxes||s.boxes<8)
  const p=activeStations(s)[w.post]
  return p&&!p.removed&&p.health>0&&!p.service&&p.made<s.job.qty&&p.buffer<bufferLimit(s,'cart')
}

// Production and packing must both be staffed before a side line can receive a cart.
// The operator may still supply parts when only the transport post is vacant.
function sideStationsReady(s,l) {
  return l.crew[0]!=null&&l.crew[1]!=null&&l.points?.every(Boolean)&&!(l.buildUntil>s.time)
}
function sideDemand(s,l,i) {
  if(!l.remaining||!sideStationsReady(s,l)||l.service) return false
  if(i===1) return l.packed>0
  if(i===2) return !!l.parked?.length||!!outputPickup(s,l).take
  return l.formed||lineRawNeed(l)>0&&l.parts<6
}

// Rank waiting calls on the normal route-planning clock. Keep each walk and each loaded trip intact.
function planLineVisits(s,m) {
  if(!m.coverage) coverLines(s,m)
  const tasks=new Map(),homeLine=new Map()
  for(const l of s.lines) {
    l.calls??=[null,null,null]

    // Keep an interrupted load at its last tile. Another driver may collect it once the line reopens.
    if(!sideStationsReady(s,l)) {
      l.calls.fill(null)
      if(l.transit) parkLoads(s,l)
      continue
    }
    for(const [i,serial] of l.crew.entries()) {
      if(serial!=null&&!homeLine.has(serial)) homeLine.set(serial,{l,i})
      if(serial==null||!sideDemand(s,l,i)) {l.calls[i]=null;continue}
      l.calls[i]??=s.time
      if(!tasks.has(serial)) tasks.set(serial,[])
      tasks.get(serial).push({l,i,since:l.calls[i]})
    }
  }

  // A second call goes to a free handler when a batch is ready while the regular driver is away.
  const calls=s.lines.filter(l=>sideDemand(s,l,2))
  const waiting=new Set()
  function helpMain(w) {
    waiting.add(0)
    w.lineId=0
    w.station=2
    delete w.arrived
  }
  for(const w of m.carriers||m.roster) {
    if(onLineTrip(s,w)) continue
    if(!canDispatchCart(s,w)) continue
    const choices=tasks.get(w.serial)||[]
    const rule=shiftTrade(w)==='Transport'&&(w.visitRule||(s.collection?'age':null))

    // When the main line has no order, its driver can take the same calls as any other floater.
    let assistMain=false
    const extraDriver=(w.post<0||w.post===2&&!s.job)&&shiftTrade(w)==='Transport'
    if(extraDriver) {
      // Keep the sole handler close to an active side job between pickups.
      const dedicated=homeLine.get(w.serial)?.l||s.lines.find(l=>l.buildUntil>s.time&&l.crew[2]===w.serial)
      const reserved=dedicated&&(dedicated.remaining||s.orderQueue.some(o=>o.routeLine===dedicated.id))
      const main=!reserved&&coversWorkshop(s,w)&&!!s.job&&(w.operatorId==null||!!cartBatch(s))

      // Send one empty helper to each pickup. Loaded drivers keep travelling independently.
      const canHelp=l=>!waiting.has(l.id)&&coversCrewSlot(s,w,l,'Transport')&&l.crew[2]!==w.serial
      if(!reserved&&!choices.length) for(const l of calls) {
        if(!canHelp(l)||!rule&&main&&l.parts!==6&&cartBatch(s)) continue
        choices.push({l,i:2,since:l.calls[2]??s.time,extra:true})
        if(!rule) break
      }
      assistMain=rule&&main&&!waiting.has(0)&&!!cartBatch(s)
      if(!choices.length&&main&&!waiting.has(0)&&!assistMain) {
        delete w.mainCall
        helpMain(w)
        continue
      }
      if(w.operatorId==null&&!choices.length&&!dedicated&&!assistMain) {
        const idle=s.lines.find(l=>l.remaining&&sideStationsReady(s,l)&&canHelp(l))
        if(idle) {
          waiting.add(idle.id)
          homeLine.set(w.serial,{l:idle,i:2})
        }
      }
      if(w.lineId===0) {
        delete w.pickup
        delete w.lineId
        delete w.station
      }
    }

    // A dedicated operator can stay by an idle machine instead of walking out between strokes.
    if(!assistMain&&!choices.length&&(w.post<0||extraDriver)&&homeLine.has(w.serial)) choices.push({...homeLine.get(w.serial),since:s.time})
    if(!choices.length&&!w.lineId&&!assistMain) {
      delete w.mainCall
      continue
    }
    const a=w.agent
    const main=assistMain||mainDemand(s,w)
    if(main) w.mainCall??=s.time
    else delete w.mainCall
    const current=choices.find(c=>c.l.id===w.lineId)
    if(current&&a) {
      if(atStation(a)) w.arrived??=s.time
      if(!atStation(a)&&s.time-w.visitStart<18||s.time-w.arrived<4) {
        if(current.extra) waiting.add(current.l.id)
        continue
      }
    }
    if(!w.lineId&&main&&s.time<w.backUntil) continue
    let best,score=main?s.time-w.mainCall:-Infinity
    const origin=cell(a?.x??Math.round(s.cart.x),a?.y??Math.round(s.cart.y))
    let lead=main&&rule?{key:'0',since:w.mainCall,distance:flow(m,cell(...cartTarget(s,assistMain?w:s.cart)))[origin],
      threat:rule==='protect'&&outputThreat(s,null)}:null
    for(const offer of choices) {
      const {l,i,since}=offer
      const spot=i===2&&parkedSpot(s,l)||l.points[i]
      const distance=flow(m,cell(...spot))[origin]
      if(distance===65535) continue
      if(rule&&i===2) {
        const candidate={key:String(l.id),since,distance,threat:rule==='protect'&&outputThreat(s,l)}
        if(!lead||lead.distance===65535||compareVisit(rule,candidate,lead)<0) {lead=candidate;best=offer}
        continue
      }
      const urgent=!l.spot&&l.due<=s.month+1
      const value=s.time-since+Number(urgent)*2+Number(i===2&&l.parts===6)*2-distance/50
      if(value>score) {best=offer;score=value}
    }
    if(rule&&lead&&lead.distance!==65535) {
      recordVisit(s,w,rule,lead)
      if(assistMain&&lead.key==='0') {
        helpMain(w)
        continue
      }
    }
    if(!rule&&current&&(!best||current.l===best.l)&&main&&s.time-w.visitStart>=6) best=null
    if(best) {
      if(best.extra) waiting.add(best.l.id)
      if(w.lineId===best.l.id) continue
      w.lineId=best.l.id
      w.station=best.i
      delete w.arrived
      w.visitStart=s.time
      if(!best.extra) best.l.calls[best.i]=null
    } else if(w.lineId) {
      delete w.lineId
      delete w.station
      delete w.visitStart
      delete w.mainCall
      w.backUntil=s.time+6
    }
  }
}

function lineGoal(s,w) {
  const l=s.lines.find(l=>l.id===w.lineId)
  if(!l||!l.points.every(Boolean)) return null
  const i=w.station
  const carrying=i===2&&!!driverLoad(s,w)
  const [x,y]=i===2&&!carrying&&parkedSpot(s,l)||l.points[carrying?3:i]

  // An empty cart can wait away from the pickup sweep until there is work at the station.
  if(i===2&&!carrying&&!sideDemand(s,l,i)) {
    const [u,v]=cartStandby(s,[x,y],w.slot)
    return {x:u,y:v,task:'Auf Fahrauftrag warten',action:'idle',face:1}
  }
  const task=i===2?carrying?'Teile zum Packtisch':'Teile abholen':lineJobs[i]
  return {x,y,task,action:i===2?'idle':'work',face:1}
}

// The compact cell carries two tools on one drive. A formed piece stays in the jig across stops.
function cellTooling(id) {
  const pair=finishing[id]
  return pair?.tools?.every(key=>Object.hasOwn(founderValues,key))?pair:null
}
function lineToolName(type,id) {
  const tooling=isFinisher(type)&&cellTooling(id)
  return tooling?tooling.names.join(' → '):buildables[type][0]
}
function lineRawNeed(l) {
  return l.remaining-l.parts-(l.transit||0)-l.packed-(l.formed?1:0)
}

// Each additional press draws its own blanks at its operator's pace.
function lineAdvance(s,l,operator,dt=1,press=lineMachine(s,l.id)) {
  return dt*l.speed*hardwareRate(s,press)*airPace(s,operator)*patentSpeed(s,'press','press')/cycleTime(l.product)*(.84+operator.ability*.07)
}

function linePackingRate(s,packer,bench=lineBench(s,packer.lineId)) {
  const belt=bench?.lineId?conveyorRate(s,bench.lineId):1
  return hardwareRate(s,bench)*belt*airPace(s,packer)*(1+packer.ability*.1)*patentSpeed(s,'pack','bench')
}

// Production permissions apply to signed batches. Sales permissions apply only to new business.
function compatibleRoute(s,o,line) {
  if(!line) return !!o.legacyFinish||!equipmentRequired(s,o.product)
  return !o.internal&&!o.legacyFinish&&!!lineBench(s,line.id)&&lineSupports(lineMachine(s,line.id),o.product)
}
function eligibleRoute(s,o,id) {
  const line=id===0?null:s.lines.find(l=>l.id===id)
  return line!==undefined&&compatibleRoute(s,o,line)
}
function assignOrderLine(s,o,id) {
  if(!s.orderQueue.includes(o)||id!=null&&!eligibleRoute(s,o,id)) return false
  if(id==null) delete o.routeLine
  else o.routeLine=id
  return true
}
function lineReadyAt(s,l,id=s.product) {
  if(!l) {
    const tools=forecastLine(s,id).tools
    return Math.max(s.time,...tools.map(p=>hardwareReady(s,p)+(p.service||0)/serviceRate(s,p)))
  }
  return Math.max(s.time,l.buildUntil||0,l.next||0,s.time+(l.service||0)/serviceRate(s,l),
    hardwareReady(s,lineMachine(s,l.id)),hardwareReady(s,lineBench(s,l.id)))
}

// Keep at most one earlier packed order in dispatch when a compatible boxed lot starts.
function sideFreightBlock(s,l,product) {
  const pending=s.freight?.filter(o=>o.line===l.id)
  if(!pending?.length) return
  const overlap=boxedGoods({product})&&pending.every(o=>o.hauled!==undefined)
  return pending.at(overlap&&!l.remaining?-2:-1)
}

function lineStartReadiness(s,l,product,pickups) {
  const cargo=l&&sideFreightBlock(s,l,product)
  const shipping=cargo&&(pickups??sidePickupPlans(s)).get(cargo)
  return {ready:Math.max(lineReadyAt(s,l,product),shipping?.load??s.time),held:!!cargo,issue:shipping?.issue}
}

function lineRefillTrip(s,l,product=l.product,[operator,,driver]=nextLineCrew(s,l,product)) {
  const drop=l.points?.[0]
  if(!drop) return Infinity
  const allowed=w=>coversPartRoute(s,w,l.id,{id:l.id,product},'blank')
  const assigned=workerBySerial(s,driver)
  const hauler=assigned&&allowed(assigned)?assigned:lineDrivers(s,l.id,product).find(allowed)
  const carrier=hauler||workerBySerial(s,operator)
  if(!carrier) return Infinity
  return stockPickupDays(s,drop,hauler?cartWalkingPace(s,hauler):walkingPace(carrier))
}

// A measured rate already includes the handler's deliveries from storage.
function lineSupplyDays(s,l,pace,raw,id) {
  if(!raw||pace.measured) return 0
  const crew=nextLineCrew(s,l,id)
  const trip=lineRefillTrip(s,l,id,crew)
  if(!Number.isFinite(trip)) return 0
  const trips=Math.ceil(raw/cartStage(s).units)

  // Only refills can overlap production. Leave enough cart time for parts and packing.
  const cycle=MONTH/pace.rate
  const spare=crew[2]!=null&&pace.cart?raw*Math.max(0,cycle-MONTH/pace.cart):0
  const overlap=(trips-1)*Math.min(trip,refillAt*cycle)
  return trips*trip-Math.min(spare,overlap)
}

function sidePackingTail(s,l,id,needsCart) {
  const [,pack,transport]=nextLineCrew(s,l,id)
  const driver=s.workers.find(w=>w.serial===transport),packer=s.workers.find(w=>w.serial===pack)
  const packing=packer?1/linePackingRate(s,packer,lineBench(s,l.id)):0
  let trip=0
  if(needsCart&&driver&&l.points?.[2]&&l.points[3]) {
    // When the final goods are ready, the cart may still be returning from its previous load.
    const m=mapOf(s),speed=cartWalkingPace(s,driver),pickup=l.points[2],drop=l.points[3]
    trip=coverWalk(m,drop,pickup,speed)+coverWalk(m,pickup,drop,speed)
  }
  return (Number.isFinite(trip)?trip:0)+(Number.isFinite(packing)?packing:0)
}

// Compare each receiving line with the same units as the order forecast. Use measured rates when available.
function routePace(s,l,id) {
  if(!l) return productionPace(s,id,forecastLine(s,id))
  const log=s.floorLog?.rates[l.id]
  const count=log?.current??log?.points.length
  const points=log?.product===id&&count>=12?log.points.slice(-count):[]
  const n=points.reduce((sum,v)=>sum+v,0)
  const measured=!!n&&points.slice(-18).some(Boolean)
  const press=lineMachine(s,l.id)
  const shared=(l.crew||[]).filter(serial=>serial!=null&&s.posts.includes(serial)).length
  const cart=sideCartRate(s,l,id)
  const nominal=MONTH*Math.min(1,(l.speed||1)*hardwareRate(s,press,true)/cycleTime(id))
  const rate=measured?MONTH*secondsPerDay*n/points.length:Math.min(cart||Infinity,nominal/(1+.35*shared))
  return {rate,measured,cart,fastest:rate,slowest:rate,load:boxedGoods({product:id})?0:dedicatedPickupSeconds/secondsPerDay}
}
function routeIssue(s,l,id) {
  if(!l) {
    if(s.product!==id&&s.workers.some(w=>w.assignment?.product!==undefined)) {
      const projected={...s,product:id,workers:s.workers.map(w=>({...w}))}
      assignPosts(projected)
      return productionIssue(projected,id,1)
    }
    return productionIssue(s,id,1)
  }
  if(s.strike) return 'Streik'
  const machine=lineMachine(s,l.id)
  if(!machine||!lineBench(s,l.id)) return 'Maschine fehlt'
  if(machine.stopped) return 'Stillstand'
  if(!(machine.health>0)&&!l.service) return 'Defekt'
  if(l.points&&!l.points.every(Boolean)) return 'Zugang fehlt'
  if(nextLineCrew(s,l,id).some(serial=>serial==null)) return 'Personal fehlt'
  return ''
}

// The previous lot in a preview may have left different tooling from the one fitted today.
function routeSetup(s,o,key,machine,tooling) {
  const last=tooling[key]??machine.tooling??(machine===s.presses[0]?s.foundingProduct??0:undefined)
  return o.legacyFinish||last===undefined||last===o.product?0:productionRecipe(o.product).setup
}
function lineChoices(s,o,tails={},issues={},tooling={},pickups) {
  const options=[]
  for(const l of [null,...s.lines]) {
    const id=l?.id||0
    if(!compatibleRoute(s,o,l)) continue
    const readiness=lineStartReadiness(s,l,o.product,pickups)
    const issue=issues[id]||routeIssue(s,l,o.product)||readiness.issue||''
    const busy=l?l.remaining:s.job&&!(mainCleared(s)&&allowsOverlap(s,o))
    const pace=routePace(s,l,o.product)
    const remaining=l?l.remaining:s.job?s.job.qty-s.delivered:0
    const occupied=busy&&tails[id]==null?remaining*MONTH/routePace(s,l,l?.product??s.product).rate+pace.load:0
    const start=Math.max(readiness.ready,tails[id]??(s.time+occupied),(o.release||0)*MONTH)
    const key=productionRecipe(o.product).family+(l?'-'+id:'')
    const machine=l?lineMachine(s,id):forecastLine(s,o.product).tools[0]
    const setup=routeSetup(s,o,key,machine,tooling)/secondsPerDay
    const walks=l?lineSupplyDays(s,l,pace,o.qty,o.product):0
    const load=start+setup+o.qty*MONTH/pace.rate+walks+pace.load
    const free=!busy&&!readiness.held&&start<=s.time&&!issue&&!l?.service&&!l?.setup
    options.push({id,l,pace,issue,start,load,free})
  }

  // Real dispatch takes the first free capable line. If several open together, compare completion.
  return options.sort((a,b)=>Number(b.free)-Number(a.free)||Number(!!a.issue)-Number(!!b.issue)||
    a.start-b.start||a.load-b.load||a.id-b.id)
}

// Keep internal transfers and legacy tooling on their original single-lot path.
function allowsOverlap(s,next,previous=s.job) {
  return !!previous&&!previous.internal&&!previous.legacyFinish&&!next.internal&&!next.legacyFinish&&
    s.skills.includes(next.product)&&compatibleRoute(s,next,null)
}

// Every piece must have left both machines and still be accounted for downstream.
function mainCleared(s) {
  return !!s.job&&!s.runout&&!s.strike&&!s.incident&&!rushPending(s)&&
    activeStations(s).every(p=>p.made===s.job.qty&&!p.buffer)&&
    mainTransit(s)+s.waiting+s.packed+s.lift.load+s.delivered===s.job.qty
}

// Remove the original reservation only after a compatible line has accepted it.
function dispatchQueue(s) {
  if(!s.orderQueue.length) return
  if(!s.lines.length) {
    // With no alternative route the original workshop can accept a job pending construction.
    const next=s.orderQueue[0]
    if(!s.job||mainCleared(s)&&allowsOverlap(s,next)) startJob(s,s.orderQueue.shift())
    return
  }
  if(s.job&&s.lines.every(l=>l.remaining)&&!mainCleared(s)) return
  for(const o of [...s.orderQueue]) {
    if(o.routeLine!=null&&!eligibleRoute(s,o,o.routeLine)) delete o.routeLine
    const fixed=o.routeLine
    const choice=lineChoices(s,o).find(q=>q.free&&(fixed==null||fixed===q.id))
    if(!choice) continue
    s.orderQueue.splice(s.orderQueue.indexOf(o),1)
    if(choice.l) startSideOrder(s,choice.l,o)
    else startJob(s,o)
  }
}

const sideTerms=['volumeSent','release','standing','tender','extended','complaint','lessonId','modelKey','requestKey','repeat']
function setLineProduct(s,l,product) {
  if(l.product===product) return
  releaseInputs(s,l.id)
  l.product=product
  delete mapOf(s).queues
  l.phase=0
  delete l.setup

  // Product specialists follow the new recipe before the first stroke, even without a shift change.
  coverLines(s,mapOf(s))
}
function startSideOrder(s,l,bid) {
  accountLotTime(s)
  setLineProduct(s,l,bid.product)
  const signed=bid.estimate?bid:signedOrder(s,bid)
  ensureLot(s,signed,'auto')
  for(const key of sideTerms) {
    if(signed[key]!==undefined) l[key]=signed[key]
    else delete l[key]
  }
  delete l.duoPack
  delete l.hauled
  if(boxedGoods(signed)) l.truckReady=0
  Object.assign(l,{accounted:s.time,charges:{},actual:0,estimate:signed.estimate,accepted:Math.floor(signed.since/MONTH),
    started:s.time,since:signed.since,remaining:bid.qty,customer:bid.name,rate:bid.price,qty:bid.qty,due:bid.due,
    spot:!!bid.spot,lotId:signed.lotId,source:signed.source})
  if(l.lessonId) l.manualSupply=signed.since
  if(s.autoBuy&&!s.job) checkSupplies(s)
}

// Keep the quotation and the price recorded at signing on the same line.
function automaticSideOrder(s,l) {
  const quote=automaticLineQuote(s,l)
  if(quote&&!quote.issue) return signedOrder(s,quote.order,quote.estimate)
}

function lineWorkIssue(s,l,press) {
  if(missingLineJob(l)) return 'Personal fehlt'
  if(s.incident||s.strike) return 'Stillstand'
  if(s.fumes>90) return 'Abgase'
  if(dockMissing(s,l.product)) return 'Baudock fehlt'
  if(!l.legacyFinish&&!lineSupports(press,l.product)) return 'Fertigung planen'
  return ''
}

function sideProductionIssue(s,l,press,operator,servicing=false) {
  if(press.fitting) return 'Umbau'
  if(!servicing&&press.health<=0) return 'Defekt'
  if(!operator) return 'Wartet auf Personal'
  if(operator.agent?.activity==='blockedParts') return 'Wartet auf freien Weg'
  if(operator.agent?.activity==='getParts') return 'Teile abholen'
  if(operator.agent?.activity==='moveParts') return 'Teile unterwegs'
  if(!atWork(operator,'work')) return 'Bedienung fehlt'
  const inProcess=l.parts+(l.transit||0)+l.packed
  if(l.parts>=6||inProcess>=l.remaining) return 'Ausgabe voll'
  if((!l.formed&&releaseHeld(s,l))||
    (!l.releaseMode&&useJit(s)&&inProcess>=bufferLimit(s,'line-'+l.id))) return 'Wartet auf Freigabe'
  if(l.formed) return ''
  return sideRawIssue(s,l)||processIssue(s,l,true,l.product,l.id)
}

// Side cells check primary material before looking for the other recipe inputs.
function sideRawIssue(s,l) {
  if(availableInputs(s,l.product,l.id)<=0) return 'Material fehlt'
  const blanks=inputLoad(s,l.id,'blank')
  if(!substitutesOnHand(s,l.product,l.id)&&!readyQty(blanks)) return partWait(s,l.id,'blank')
  return ''
}

function linePost(s,l,employees,i) {
  const w=employees.get(l.crew[i])
  return w?.lineId===l.id&&w.station===i?onPost(s,w):undefined
}

// Use the same production checks for lost work and for the line diagnosis.
function sideServiceDisplacesWork(s,l,press,operator) {
  return l.remaining&&l.points?.every(Boolean)&&!l.setup&&
    (press.tooling===undefined||press.tooling===l.product)&&!lineWorkIssue(s,l,press)&&
    !sideProductionIssue(s,l,press,operator,true)
}

function operateLines(s,dt) {
  handlePickups(s,motionSeconds(dt))
  if(!s.lines.length) return
  const employees=new Map(s.workers.filter(w=>w.lineId).map(w=>[w.serial,w]))
  for(const r of s.cart.robots||[]) if(r.lineId) employees.set(r.serial,r)
  for(const l of s.lines) {
    const press=lineMachine(s,l.id)
    if(l.buildUntil>s.time) {l.state='Umbau';continue}
    sampleUsage(press,l.state==='Läuft'&&!l.service,dt)
    startLocalService(s,l)
    if(l.remaining&&(l.service>0||press.health<=0)) {
      const producing=sideServiceDisplacesWork(s,l,press,linePost(s,l,employees,0))
      driveStopped(s,press,l,dt,l.service>0,producing)
    }
    if(l.service>0) {
      if(!s.incident&&!s.strike) servicePending(s,l,dt)
      continue
    }
    if(!l.points?.every(Boolean)) {l.state='Zugang fehlt';continue}
    if(!l.remaining) {
      if(s.time<l.next||sideFreightBlock(s,l,l.nextProduct??l.product)) {l.state='Wartet auf Abholung';continue}
    }
    if(!l.remaining&&l.nextProduct!==undefined) {
      setLineProduct(s,l,l.nextProduct)
      delete l.nextProduct
    }
    const issue=lineWorkIssue(s,l,press)
    if(issue) {l.state=issue;continue}
    const operator=linePost(s,l,employees,0),packer=linePost(s,l,employees,1)
    if(!l.remaining) {
      // A new cell alone gives no authority to buy a contract or sell on the spot market.
      if(!canAutoBook(s)||hasFollowUp(s,l.id)) {
        l.state='Kein Auftrag'
        continue
      }
      const bid=automaticSideOrder(s,l)
      if(!bid) {l.state='Kein Auftrag';continue}
      startSideOrder(s,l,bid)
    }
    if(press.tooling!==undefined&&press.tooling!==l.product) {
      l.setup??=productionRecipe(l.product).setup
      l.setup-=motionSeconds(dt)
      if(l.setup>0) {l.state='Umbau';continue}
      delete l.setup
    }
    press.tooling=l.product
    const onSite=w=>w&&atStation(w.agent)&&w.agent.activity!=='smoke'
    const limit=bufferLimit(s,'line-'+l.id)
    const blocked=sideProductionIssue(s,l,press,operator)
    if(blocked) l.state=blocked
    else {
      l.state='Läuft'
      startUnit(s,l,l.qty-l.remaining+l.packed+(l.transit||0)+l.parts,dt)
      l.phase+=lineAdvance(s,l,operator,dt,press)
      if(!l.formed&&l.phase>=.5&&cellTooling(l.product)) {
        consumeInputs(s,l.product,press,l.id)
        l.formed=true
      }
      if(l.phase>=1) {
        l.phase--
        if(l.formed) delete l.formed
        else consumeInputs(s,l.product,press,l.id)
        l.worked=true
        finishStroke(s,l,press,l.qty-l.remaining+l.packed+(l.transit||0)+l.parts)
        l.parts++
        proveModernization(s,press,l.product)
        if(press.type==='press') recordPatentWork(s,'press',operator,l.product,l.id)
        press.health=Math.max(0,press.health-pressWear(l.speed)*hardwareWear(s,press)*wearFactor(s,l,press))
      }
    }

    // Reserve room on pickup. A second driver can collect the next batch before the first returns.
    for(const w of employees.values()) {
      if(w.lineId!==l.id||w.station!==2||w.agent?.partTo!=null||!onSite(w)) continue
      const a=w.agent,qty=driverLoad(s,w)
      const spot=qty?l.points[3]:parkedSpot(s,l)||l.points[2]
      if(a.x!==spot[0]||a.y!==spot[1]) continue
      if(qty) {
        const accepted=Math.min(qty,Math.max(0,limit-l.packed))
        passUnits(s,l,'cart',accepted,l.qty-l.remaining+l.packed)
        haulReceipt(s,w,l,accepted,accepted===qty)
        l.packed+=accepted
        moveLoad(l,w,-accepted)
      } else if(!canDispatchCart(s,w)) continue
      else if(l.parked?.length) {
        finishHaulLeg(s,w)
        recoverLoad(l,w)
      } else if(sideDemand(s,l,2)) {
        const batch=outputPickup(s,l).take
        if(batch) finishHaulLeg(s,w)
        passUnits(s,l,'pickup',batch,l.qty-l.remaining+l.packed+(l.transit||0))
        l.parts-=batch
        moveLoad(l,w,batch)
      }
    }
    const bench=lineBench(s,l.id)
    const packing=l.packed&&onSite(packer)&&!bench.fitting
    sampleUsage(bench,packing,dt)
    if(packing) {
      meterPacking(s,l,true,dt)
      l.packing+=dt*linePackingRate(s,packer,bench)
      if (l.packing>=1) {
        l.packing--
        passUnits(s,l,'pack',1,l.qty-l.remaining)
        countMeter(s,meterLine(l)+meterStation(bench))
        l.packed--
        if(boxedGoods(l)) l.truckReady??=l.qty-l.remaining
        if(l.remaining===1) accountLotTime(s)
        l.remaining--
        l.done++
        proveModernization(s,bench,l.product)
        careerPack(s,l,packer)
        packedForRecord(s,l.product,packer,l)
        recordPatentWork(s,'bench',packer,l.product,l.id)
        if (!l.remaining) {
          delete l.legacyFinish
          s.freight??=[]
          s.freight.push({...modelFields(l),lotId:l.lotId,source:l.source,line:l.id,product:l.product,
            qty:l.qty,customer:l.customer||'Großhandel',price:l.rate,incompleteCost:l.incompleteCost,
            run:packingRun(l),started:l.started,since:l.since,due:l.due,spot:l.spot,elapsed:0,
            actual:l.actual,charges:l.charges,estimate:l.estimate})
          for(const key of sideTerms) if(l[key]!==undefined) {
            s.freight.at(-1)[key]=l[key]
            delete l[key]
          }
          if(l.imprint) {
            s.freight.at(-1).imprint=l.imprint
            delete l.imprint
          }
          if(boxedGoods(l)) Object.assign(s.freight.at(-1),{hauled:hauled(l),truckReady:l.truckReady,
            dispatchPoint:sideDispatchPoint(s,l)})
          else announce(s,'Linie '+l.id+' ist fertig. Abholung am Seitentor.','info','production','line:'+l.id)
          delete l.hauled
          delete l.truckReady
          delete l.incompleteCost
          delete l.lotId
          delete l.source
        }
      }
    }
  }
}

// The main ramp and special hauliers can collect independent lots in parallel.
function handlePickups(s,dt) {
  collectGoods(s)
  const cargo=sidePickup(s)
  if(!cargo) return
  if(s.incident||s.strike) {
    waitToRejoinRoad(s,cargo)
    return
  }

  // Hold a new truck outside the yard while the forklift is manoeuvring.
  if(!cargo.elapsed&&(s.lift.targetDock>=10||s.lift.progress>pickupStart&&s.lift.progress<pickupEnd)) return
  if(cargo.elapsed<3||cargo.elapsed+dt>6) {
    const current=pickupBody(pickupPosition(s))
    if(roadGateBlocked(s,'pickup',pickupBody(pickupPosition(s,dt)),dt,cargo,current)) return
  }
  cargo.elapsed+=dt
  if(cargo.elapsed<dedicatedPickupSeconds) return
  clearRoadWait(s,cargo)
  finishPickup(s,cargo,sideGate)
}

function finishPickup(s,cargo,point) {
  const {late,income:amount,payment:due,penalty}=invoiceCustomer(s,cargo,point)
  const first=firstInvoice(s,cargo,amount,due)
  recordFirstDelivery(s,cargo,{qty:cargo.qty,income:amount,due,penalty})
  s.deliveries++
  soldAtHome(s,cargo.qty,cargo.product,cargo)
  recordLotSales(s,cargo,cargo.qty)
  s.freight.splice(s.freight.indexOf(cargo),1)
  announce(s,'Linie '+cargo.line+' hat '+cargo.qty+' Stück ausgeliefert.'+(late?' 20 % Abzug wegen Verspätung.':''),
    late?'warning':'success',first?'account':'cash',first?'invoice':'line:'+cargo.line,s.month)
}

function lineInfo(s,o) {
  const l=s.lines.find(l=>l.id===o.lineId)
  if(!l) {
    if(availableForLine(s,o)) return button('Mit freiem Packtisch verbinden','commission',!s.objects.some(looseTable))
    if(reliefTable(o)) return row('Packtisch',reliefOperator(s,o)?.worker.name||'Unbesetzt')
    return o.type==='bench'?paragraph('Öffne die Maschine und verbinde sie mit dem freien Packtisch.'):''
  }
  const press=lineMachine(s,l.id)
  const tools=cellTooling(l.product)
  const stroke=tools&&o===press?row(tools.names[l.formed?1:0],l.formed?tools.item:products[l.product].material)+meter(100*l.phase):''
  return row(laneBadge(l.id)+' '+lineLabel(l.id),l.state)+row('Besetzung',lineHeadcount(l)+' / 3')+
    group(button('Personaleinsatz','panel:staffing'),l.remaining||l.buildUntil>s.time?'':button('Angebot ansehen','reviewOffer:'+(l.nextProduct??l.product)))+
    stroke+
    row('Vor dem Packtisch',queueStock(s,'line-'+l.id)+' / '+bufferLimit(s,'line-'+l.id))+
    row(products[l.product].name,l.done+' gefertigt')+meter(press.health)+
    maintenanceControls(s,l)+row('<span class="lot-pulse">Nächstes Los</span>',products[l.nextProduct??l.product].name)+
    group(...lineProducts(s,press).map(i=>button(products[i].name,'lineProduct:'+i,i===(l.nextProduct??l.product))))+
    group(press.health<=0?'':button('Wartung · '+mark(SERVICE_COST),'lineMaintain',!!serviceIssue(s,l)),
      button(l.speed===1?'Beschleunigen':'Normaltempo','lineBoost'),button('Linie trennen','retire'))+
    (dockMissing(s,l.nextProduct??l.product)?link('Baudock fehlt','water'):'')
}
