'use strict'

// Extra tables alongside the main packing station give up to two existing helpers their own workstations.
function reliefTable(o) { return o.type==='bench'&&o.relief===true&&!o.lineId }
function looseTable(o) { return o.type==='bench'&&!o.lineId&&!o.relief }
function reservePackers(s) {
  return s.workers.filter(w=>w.job==='Verpackung'&&w.post<0&&w.onDuty&&!w.lineId&&!w.department&&coversLine(w,0,s.product))
}
function reliefSpot(s,m,bench,reserved) {
  if(!closeToTable(s,bench)) return
  const access=flow(m,cell(...home))
  return workSpots(m,bench,reserved).find(point=>access[cell(...point)]!==65535)
}
function assignReliefTables(s,m) {
  delete m.relief
  if(!s.objects.some(reliefTable)) return
  const pool=reservePackers(s).slice(0,2)
  const reserved=new Set(stationPoints(s).map(point=>cell(...point)))
  for(const l of s.lines) for(const point of l.points) if(point) reserved.add(cell(...point))
  for(const w of m.roster) if(w.department) reserved.add(cell(...w.department.spot))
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
  const id=++s.lineSerial
  const line={id,product:options.includes(product)?product:options[0],remaining:0,parts:0,packed:0,phase:0,packing:0,done:0,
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
  }
  s.lines=s.lines.filter(l=>l.id!==id)
  releaseInputs(s,id)
  for(const order of s.orderQueue) if(order.routeLine===id) delete order.routeLine
  for(const w of s.workers) {
    for(const key of ['assignment','pendingScope']) if(w[key]?.lines) {
      w[key].lines=w[key].lines.filter(n=>n!==id)
      if(!w[key].lines.length) w[key]=null
    }
  }
  for(const o of s.objects) if(o.lineId===id) {
    delete o.lineId
    delete o.usage
    delete o.observed
  }
  for(const w of s.workers) if(w.lineId===id) {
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
  const exposed=([x,y])=>x>=3&&Math.abs(y+.5-liftLane)<1
  return points.filter(([x,y])=>m.costs[cell(x,y)]&&!reserved.has(cell(x,y)))
    .sort((a,b)=>Number(exposed(a))-Number(exposed(b)))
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
    availableTrade(w)&&department(w)===job&&coversLine(w,line.id,line.product))
}
function advertiseLine(s,line) {
  for(const job of lineJobs) if(!lineCover(s,line,job)) advertiseJob(s,job,true)
}

// A transfer already in hand is delivered before a new assignment takes effect.
function onLineTrip(s,w) {
  if(w.lineId) {
    if(w.station===2) return !!s.lines.find(l=>l.id===w.lineId)?.transit
    return w.station===0&&s.partLoads.some(b=>b.worker===w.serial&&b.carrying)
  }
  return w.post===2&&!!(s.cart.load||s.cart.next||s.cart.pickup)||w.post===4&&s.bringBoxes
}
function validScope(s,scope) {
  if(scope==null) return true
  if(scope.product!==undefined) return !scope.lines&&s.skills.includes(scope.product)
  const ids=scope.lines
  return Array.isArray(ids)&&ids.length>0&&ids.length===new Set(ids).size&&
    ids.every(id=>id===0||s.lines.some(l=>l.id===id))
}
function assignScope(s,w,scope,plant=0) {
  if(!w||!shiftTrade(w)||!validScope(s,scope)||plant&&(!plantAt(s,plant)?.owned||scope)) return false
  if(onLineTrip(s,w)) {
    w.pendingScope=scope
    w.pendingPlant=plant
    return true
  }
  delete w.pendingScope
  delete w.pendingPlant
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
    if(w.pendingScope!==undefined&&!onLineTrip(s,w)) {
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
  const id=target?.id??s.lineSerial+1
  const pool=lineStaff(s).filter(w=>coversLine(w,id,product))
  return lineJobs.map((job,i)=>{
    const hands=pool.filter(w=>shiftTrade(w)===job)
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
  for(const l of s.lines) {
    l.points=lineWorkplaces(m,lineMachine(s,l.id),lineBench(s,l.id),reserved)
  }
  for(const w of s.workers) if(w.lineId&&!s.lines.some(l=>l.id===w.lineId)) {
    delete w.lineId
    delete w.station
  }
}
function coverLines(s,m) {
  const pool=lineStaff(s),load=new Map()
  for(const w of pool) load.set(w.serial,w.post>=0?1:0)
  for(const l of s.lines) {
    l.crew=lineJobs.map((job,i)=>{
      let best,score=Infinity
      for(const w of pool) {
        if(shiftTrade(w)!==job||!coversLine(w,l.id,l.product)) continue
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
  if(!s.job||w.post<0||!coversLine(w,0,s.product)) return false
  if(w.post===2) return !!(s.cart.load||s.cart.next||cartStock(s))
  if(w.post===3||w.post===4) return s.waiting>0||w.post===4&&(s.bringBoxes||s.boxes<8)
  const p=activeStations(s)[w.post]
  return p&&!p.removed&&p.health>0&&!p.service&&p.made<s.job.qty&&p.buffer<bufferLimit(s,'cart')
}
function sideDemand(s,l,i) {
  if(!l.remaining||!l.points?.every(Boolean)||l.buildUntil>s.time||l.service) return false
  if(i===1) return l.packed>0
  if(i===2) return l.transit||l.parts&&l.packed<bufferLimit(s,'line-'+l.id)&&
    (l.parts>=4||l.parts+l.packed===l.remaining)
  return l.formed||lineRawNeed(l)>0&&l.parts<6
}

// Rank waiting calls on the normal route-planning clock. Keep each walk and each loaded trip intact.
function planLineVisits(s,m) {
  if(!m.coverage) coverLines(s,m)
  const tasks=new Map(),homeLine=new Map()
  for(const l of s.lines) {
    l.calls??=[null,null,null]
    for(const [i,serial] of l.crew.entries()) {
      if(serial!=null&&l.points?.every(Boolean)&&!(l.buildUntil>s.time)&&!homeLine.has(serial)) homeLine.set(serial,{l,i})
      if(serial==null||!sideDemand(s,l,i)) {l.calls[i]=null;continue}
      l.calls[i]??=s.time
      if(!tasks.has(serial)) tasks.set(serial,[])
      tasks.get(serial).push({l,i,since:l.calls[i]})
    }
  }
  for(const w of m.roster) {
    if(onLineTrip(s,w)) continue
    const choices=tasks.get(w.serial)||[]

    // A dedicated operator can stay by an idle machine instead of walking out between strokes.
    if(!choices.length&&w.post<0&&homeLine.has(w.serial)) choices.push({...homeLine.get(w.serial),since:s.time})
    if(!choices.length&&!w.lineId) {
      delete w.mainCall
      continue
    }
    const a=w.agent
    const main=mainDemand(s,w)
    if(main) w.mainCall??=s.time
    else delete w.mainCall
    const current=choices.find(c=>c.l.id===w.lineId)
    if(current&&a) {
      if(!atStation(a)&&s.time-w.visitStart<18) continue
      if(atStation(a)) w.arrived??=s.time
      if(s.time-w.arrived<4) continue
    }
    if(!w.lineId&&main&&s.time<w.backUntil) continue
    let best,score=main?s.time-w.mainCall:-Infinity
    for(const offer of choices) {
      const {l,i,since}=offer
      const spot=l.points[i]
      const x=a?.x??Math.round(s.cart.x),y=a?.y??Math.round(s.cart.y)
      const distance=flow(m,cell(...spot))[cell(x,y)]
      if(distance===65535) continue
      const urgent=!l.spot&&l.due<=s.month+1
      const value=s.time-since+Number(urgent)*2+Number(i===2&&l.parts===6)*2-distance/50
      if(value>score) {best=offer;score=value}
    }
    if(current&&(!best||current.l===best.l)&&main&&s.time-w.visitStart>=6) best=null
    if(best) {
      if(w.lineId===best.l.id) continue
      w.lineId=best.l.id
      w.station=best.i
      delete w.arrived
      w.visitStart=s.time
      best.l.calls[best.i]=null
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
  const carrying=i===2&&!!l.transit
  const [x,y]=l.points[carrying?3:i]
  const task=i===2?carrying?'Teile zum Packtisch':'Teile abholen':lineJobs[i]
  return {x,y,task,action:i===2?'idle':'work',cargo:carrying?'goods':undefined,face:1}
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
  return hardwareRate(s,bench)*airPace(s,packer)*(1+packer.ability*.1)*patentSpeed(s,'pack','bench')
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
    return Math.max(s.time,s.lastShipment+5,...tools.map(p=>hardwareReady(s,p)+(p.service||0)/serviceRate(s,p)))
  }
  const truck=s.freight?.find(load=>load.line===l.id)
  return Math.max(s.time,l.buildUntil||0,l.next||0,s.time+(l.service||0)/serviceRate(s,l),
    hardwareReady(s,lineMachine(s,l.id)),hardwareReady(s,lineBench(s,l.id)),
    truck?s.time+pickupWait(s,truck)/secondsPerDay:0)
}

// Compare each receiving line with the same units as the order forecast. Use measured rates when available.
function routePace(s,l,id) {
  if(!l) return productionPace(s,id,forecastLine(s,id))
  const log=s.floorLog?.rates[l.id]
  const points=log?.product===id&&log.points.length>=12?log.points:[]
  const n=points.reduce((sum,v)=>sum+v,0)
  const measured=!!n&&points.slice(-18).some(Boolean)
  const press=lineMachine(s,l.id)
  const shared=(l.crew||[]).filter(serial=>serial!=null&&s.posts.includes(serial)).length
  const nominal=MONTH*Math.min(1,(l.speed||1)*hardwareRate(s,press,true)/cycleTime(id))
  const rate=measured?MONTH*secondsPerDay*n/points.length:nominal/(1+.35*shared)
  return {rate,measured,fastest:rate,slowest:rate,load:boxedGoods({product:id})?0:9/secondsPerDay}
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
function lineChoices(s,o,tails={},issues={},tooling={}) {
  const options=[]
  for(const l of [null,...s.lines]) {
    const id=l?.id||0
    if(!compatibleRoute(s,o,l)) continue
    const ready=lineReadyAt(s,l,o.product)
    const issue=issues[id]||routeIssue(s,l,o.product)
    const busy=l?l.remaining:s.job
    const pace=routePace(s,l,o.product)
    const remaining=l?l.remaining:s.job?s.job.qty-s.delivered:0
    const occupied=busy&&tails[id]==null?remaining*MONTH/routePace(s,l,l?.product??s.product).rate+pace.load:0
    const start=Math.max(ready,tails[id]??(s.time+occupied),(o.release||0)*MONTH)
    const key=productionRecipe(o.product).family+(l?'-'+id:'')
    const machine=l?lineMachine(s,id):forecastLine(s,o.product).tools[0]
    const setup=routeSetup(s,o,key,machine,tooling)/secondsPerDay
    const load=start+setup+o.qty*MONTH/pace.rate+pace.load
    const free=!busy&&start<=s.time&&!issue&&!l?.service&&!l?.setup&&!s.freight?.some(c=>c.line===id)
    options.push({id,l,pace,issue,start,load,free})
  }

  // Real dispatch takes the first free capable line. If several open together, compare completion.
  return options.sort((a,b)=>Number(b.free)-Number(a.free)||Number(!!a.issue)-Number(!!b.issue)||
    a.start-b.start||a.load-b.load||a.id-b.id)
}

// Remove the original reservation only after a compatible line has accepted it.
function dispatchQueue(s) {
  if(!s.orderQueue.length) return
  if(!s.lines.length) {
    // With no alternative route the original workshop can accept a job pending construction.
    if(!s.job&&s.time-s.lastShipment>5) startJob(s,s.orderQueue.shift())
    return
  }
  if(s.job&&s.lines.every(l=>l.remaining)) return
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

const sideTerms=['release','standing','tender','extended','complaint','lessonId','modelKey','requestKey','repeat']
function setLineProduct(s,l,product) {
  if(l.product===product) return
  releaseInputs(s,l.id)
  l.product=product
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
  Object.assign(l,{accounted:s.time,charges:{},actual:0,estimate:signed.estimate,accepted:Math.floor(signed.since/MONTH),
    started:s.time,since:signed.since,remaining:bid.qty,customer:bid.name,rate:bid.price,qty:bid.qty,due:bid.due,
    spot:!!bid.spot,lotId:signed.lotId,source:signed.source})
  if(l.lessonId) l.manualSupply=signed.since
  if(s.autoBuy&&!s.purchase&&!s.job) checkSupplies(s)
}

function operateLines(s,dt) {
  handlePickups(s,motionSeconds(dt))
  if(!s.lines.length) return
  const employees=new Map(s.workers.filter(w=>w.lineId).map(w=>[w.serial,w]))
  for(const l of s.lines) {
    const press=lineMachine(s,l.id)
    if(l.buildUntil>s.time) {l.state='Umbau';continue}
    sampleUsage(press,l.state==='Läuft'&&!l.service,dt)
    if(!s.incident&&!s.strike&&!careAuthority(s,l)&&l.auto!==false&&press.health<serviceThreshold(s,l)&&!l.service) service(s,l,true)
    if(l.remaining&&(l.service>0||press.health<=0)) driveStopped(s,press,l,dt,l.service>0)
    if (l.service>0) {
      l.state='Wartung'
      l.service=Math.max(0,l.service-dt*serviceRate(s,l))
      if(!l.service) {
        finishManualService(s,l)
        press.health=100
        announce(s,'Linie '+l.id+' ist wieder einsatzbereit.','success','overlays','Linie '+l.id)
      }
      continue
    }
    if(!l.points?.every(Boolean)) {l.state='Zugang fehlt';continue}
    if(!l.remaining) {
      if(s.freight?.some(load=>load.line===l.id)) {l.state='Lkw unterwegs';continue}
      if(s.time<l.next) {l.state='Wartet auf Abholung';continue}
    }
    if(!l.remaining&&l.nextProduct!==undefined) {
      setLineProduct(s,l,l.nextProduct)
      delete l.nextProduct
    }
    const people=l.crew.map((n,i)=>{
      const w=employees.get(n)
      if(w?.lineId===l.id&&w.station===i) return w
    })
    if(missingLineJob(l)) {l.state='Personal fehlt'; continue}
    if (s.incident||s.strike) {l.state='Stillstand';continue}
    if (s.fumes>90) {l.state='Abgase';continue}
    const [operator,packer,runner]=people

    // Wait before taking on a new contract so the player can still choose another product.
    if(dockMissing(s,l.product)) {l.state='Baudock fehlt';continue}
    if(!l.legacyFinish&&!lineSupports(press,l.product)) {
      l.state='Fertigung planen'
      continue
    }
    if(!l.remaining) {
      // A new cell alone gives no authority to buy a contract or sell on the spot market.
      if(!s.autoOrder||supervision(s,0,'sales')||s.orderQueue.some(o=>
        (o.routeLine==null||o.routeLine===l.id)&&compatibleRoute(s,o,l))) {
        l.state='Kein Auftrag'
        continue
      }
      startSideOrder(s,l,automaticOrder(s,l.product))
    }
    if(press.tooling!==undefined&&press.tooling!==l.product) {
      l.setup??=productionRecipe(l.product).setup
      l.setup-=motionSeconds(dt)
      if(l.setup>0) {l.state='Umbau';continue}
      delete l.setup
    }
    press.tooling=l.product
    const blanks=inputLoad(s,l.id,'blank')
    const stock=availableInputs(s,l.product,l.id)
    const inProcess=l.parts+(l.transit||0)+l.packed
    const onSite=w=>w&&atStation(w.agent)&&w.agent.activity!=='smoke'
    const limit=bufferLimit(s,'line-'+l.id)
    if(press.fitting) l.state='Umbau'
    else if(press.health<=0) l.state='Defekt'
    else if(!operator) l.state='Wartet auf Personal'
    else if(operator.agent?.activity==='blockedParts') l.state='Wartet auf freien Weg'
    else if(operator.agent?.activity==='getParts') l.state='Teile abholen'
    else if(operator.agent?.activity==='moveParts') l.state='Teile unterwegs'
    else if(!atWork(operator,'work')) l.state='Bedienung fehlt'
    else if(l.parts>=6||inProcess>=l.remaining) l.state='Ausgabe voll'
    else if((l.releaseMode==='rope'&&inProcess>=lineReserve(s,l))||
      (!l.releaseMode&&useJit(s)&&inProcess>=limit)) l.state='Wartet auf Freigabe'
    else if(!l.formed&&stock<=0) l.state='Material fehlt'
    else if(!l.formed&&!substitutesOnHand(s,l.product,l.id)&&!readyQty(blanks)) l.state='Wartet auf Lager'
    else if(l.formed||processReady(s,l,true,l.product,l.id)) {
      l.state='Läuft'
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
        l.parts++
        proveModernization(s,press,l.product)
        if(press.type==='press') recordPatentWork(s,'press',operator,l.product,l.id)
        press.health=Math.max(0,press.health-pressWear(l.speed)*hardwareWear(s,press))
      }
    }
    if(onSite(runner)) {
      if(l.transit&&runner.agent.task==='Teile zum Packtisch') {
        l.packed+=l.transit
        l.transit=0
      } else if(!l.transit&&l.parts&&l.packed<limit&&runner.agent.task==='Teile abholen'&&(l.parts>=4||l.parts+l.packed===l.remaining)) {
        l.transit=Math.min(l.parts,limit-l.packed)
        l.parts-=l.transit
      }
    }
    const bench=lineBench(s,l.id)
    const packing=l.packed&&onSite(packer)&&!bench.fitting
    sampleUsage(bench,packing,dt)
    if(packing) {
      l.packing+=dt*linePackingRate(s,packer,bench)
      if (l.packing>=1) {
        l.packing--
        l.packed--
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
            run:packingRun(l),since:l.since,due:l.due,spot:l.spot,elapsed:0,actual:l.actual,charges:l.charges,estimate:l.estimate})
          for(const key of sideTerms) if(l[key]!==undefined) {
            s.freight.at(-1)[key]=l[key]
            delete l[key]
          }
          if(l.imprint) {
            s.freight.at(-1).imprint=l.imprint
            delete l.imprint
          }
          if(boxedGoods(l)) s.freight.at(-1).hauled=hauled(l)
          else announce(s,'Linie '+l.id+' ist fertig. Abholung am Seitentor.','info','production','line:'+l.id)
          delete l.hauled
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
  if(!cargo||s.incident||s.strike) return

  // Hold a new truck outside the yard while the forklift is manoeuvring.
  if(!cargo.elapsed&&(s.lift.targetDock>=10||s.lift.progress>pickupStart&&s.lift.progress<pickupEnd)) return
  if((cargo.elapsed<3||cargo.elapsed+dt>6)&&gateBlocked(s,'pickup',pickupBody(pickupPosition(s,dt)))) return
  cargo.elapsed+=dt
  if(cargo.elapsed<9) return
  finishPickup(s,cargo,sideGate)
}

function finishPickup(s,cargo,point) {
  const {late,income:amount,payment:due,penalty}=invoiceCustomer(s,cargo,point)
  const first=firstInvoice(s,cargo,amount,due)
  recordFirstDelivery(s,cargo,{qty:cargo.qty,income:amount,due,penalty})
  s.deliveries++
  soldAtHome(s,cargo.qty,cargo.product,cargo)
  recordSales(s,cargo.product,cargo.qty)
  s.freight.splice(s.freight.indexOf(cargo),1)
  announce(s,'Linie '+cargo.line+' hat '+cargo.qty+' Stück ausgeliefert.'+(late?' 20 % Abzug wegen Verspätung.':''),
    late?'warning':'success',first?'account':'cash',first?'invoice':'line:'+cargo.line,s.month)
}

function lineInfo(s,o) {
  const l=s.lines.find(l=>l.id===o.lineId)
  if(!l) {
    if(availableForLine(s,o)) return button('Mit freiem Packtisch verbinden','commission',!s.objects.some(looseTable))
    if(reliefTable(o)) return row('Packtisch',reliefOperator(s,o)?.worker.name||'Unbesetzt')
    return o.type==='bench'?paragraph('Ordne die zusätzliche Presse diesem Packtisch zu.'):''
  }
  const press=lineMachine(s,l.id)
  const tools=cellTooling(l.product)
  const stroke=tools&&o===press?row(tools.names[l.formed?1:0],l.formed?tools.item:products[l.product].material)+meter(100*l.phase):''
  return row(laneBadge(l.id)+' '+lineLabel(l.id),l.state)+row('Besetzung',lineHeadcount(l)+' / 3')+
    group(button('Personaleinsatz','panel:staffing'),l.remaining||l.buildUntil>s.time?'':button('Angebot ansehen','reviewOffer:'+(l.nextProduct??l.product)))+
    stroke+
    row('Vor dem Packtisch',queueStock(s,'line-'+l.id)+' / '+bufferLimit(s,'line-'+l.id))+
    row(products[l.product].name,l.done+' gefertigt')+meter(press.health)+
    maintenanceControls(s,l)+row('Nächstes Los',products[l.nextProduct??l.product].name)+
    group(...lineProducts(s,press).map(i=>button(products[i].name,'lineProduct:'+i,i===(l.nextProduct??l.product))))+
    group(press.health<=0?'':button('Wartung · '+mark(SERVICE_COST),'lineMaintain',!!serviceIssue(s,l)),
      button(l.speed===1?'Beschleunigen':'Normaltempo','lineBoost'),button('Linie trennen','retire'))+
    (dockMissing(s,l.nextProduct??l.product)?link('Baudock fehlt','water'):'')
}
