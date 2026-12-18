'use strict'

// Extra tables alongside the main packing station give up to two existing helpers their own workstations.
function reliefTable(o) { return o.type==='bench'&&o.relief===true&&!o.lineId }
function looseTable(o) { return o.type==='bench'&&!o.lineId&&!o.relief }
function reservePackers(s) {
  return s.workers.filter(w=>w.job==='Verpackung'&&w.post<0&&w.onDuty&&!w.lineId&&!w.department)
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
  return recipe?.delivery==='truck'&&(o.type==='press'?recipe.paired:o.type===finishType(id))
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

// Keep existing crews and reserve eligible hands for the shops supplying both lines.
function lineStaff(s) {
  let shops=s.objects.filter(o=>departments[o.type]&&!o.stopped&&!(o.buildUntil>s.time)).length
  return s.workers.filter(w=>{
    if(s.posts.includes(w.serial)||w.onDuty===false||w.sick||w.training) return false
    if(!shops||!departmentWorker(w)) return true
    shops--
    return false
  })
}

function freeLineStaff(s) {
  return Math.max(0,lineStaff(s).length-s.lines.length*lineJobs.length)
}

// Forecast and actual assignment must prefer the same trained people, including substitutes.
function takeLineCrew(pool,jobs=lineJobs) {
  const crew=jobs.map(job=>{
    const index=pool.findIndex(w=>w.job===job)
    if(index>=0) return pool.splice(index,1)[0]
  })
  return crew.map(worker=>worker||pool.shift())
}
function nextLineCrew(s,target) {
  const pool=lineStaff(s)
  for(const line of s.lines) {
    if(line===target) break
    takeLineCrew(pool)
  }
  return takeLineCrew(pool).map(w=>w?.serial)
}

// Keep the role index even when only the runner has signed. Older crews may end before slot three.
function missingLineJob(line) {
  return lineJobs.find((job,i)=>line.crew[i]==null)
}
function lineHeadcount(line) {
  return line.crew.filter(serial=>serial!=null).length
}

function assignLines(s,m) {
  const pool=s.lines.length?lineStaff(s):[]
  for(const w of s.workers) {
    delete w.station
    delete w.lineId
  }
  const reserved=new Set(stationPoints(s).map(([x,y])=>cell(x,y)))
  for(const l of s.lines) {
    const press=lineMachine(s,l.id)
    const bench=lineBench(s,l.id)
    l.points=lineWorkplaces(m,press,bench,reserved)
    l.crew=[]
    if(!l.points.every(Boolean)) continue
    l.crew=takeLineCrew(pool).map((w,station)=>{
      if(!w) return null
      w.lineId=l.id
      w.station=station
      return w.serial
    })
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

function operateLines(s,dt) {
  handlePickups(s,motionSeconds(dt))
  if(!s.lines.length) return
  const employees=new Map(s.workers.filter(w=>w.lineId).map(w=>[w.serial,w]))
  for(const l of s.lines) {
    const press=lineMachine(s,l.id)
    if(l.buildUntil>s.time) {l.state='Umbau';continue}
    sampleUsage(press,l.state==='Läuft'&&!l.service,dt)
    if(!s.incident&&!s.strike&&!supervision(s,0,'technical')&&l.auto!==false&&press.health<serviceThreshold(s,l)&&!l.service) service(s,l,true)
    if(l.remaining&&(l.service>0||press.health<=0)) driveStopped(s,press,l,dt,l.service>0)
    if (l.service>0) {
      l.state='Wartung'
      l.service=Math.max(0,l.service-dt)
      if(!l.service) {
        finishManualService(s,l)
        press.health=100
        announce(s,'Linie '+l.id+' ist wieder einsatzbereit.','success','overlays','Linie '+l.id)
      }
      continue
    }
    if(!l.points?.every(Boolean)) {l.state='Zugang fehlt';continue}
    const people=l.crew.map(n=>employees.get(n))
    if (people.length<lineJobs.length||people.some(w=>!w)) {l.state='Personal fehlt'; continue}
    if (s.incident||s.strike) {l.state='Stillstand';continue}
    if (s.fumes>90) {l.state='Abgase';continue}
    const [operator,packer,runner]=people
    if(!l.remaining) {
      if(s.freight?.some(load=>load.line===l.id)) {l.state='Lkw unterwegs';continue}
      if(s.time<l.next) {l.state='Wartet auf Abholung';continue}
      if(l.nextProduct!==undefined) {
        if(l.product!==l.nextProduct) {
          releaseInputs(s,l.id)
          delete l.setup
          l.phase=0
        }
        l.product=l.nextProduct
        delete l.nextProduct
      }
    }

    // Wait before taking on a new contract so the player can still choose another product.
    if(dockMissing(s,l.product)) {l.state='Baudock fehlt';continue}
    if(!l.legacyFinish&&!lineSupports(press,l.product)) {
      l.state='Fertigung planen'
      continue
    }
    if(!l.remaining) {
      if(press.tooling!==undefined&&press.tooling!==l.product) {
        l.setup??=productionRecipe(l.product).setup
        l.setup-=motionSeconds(dt)
        if(l.setup>0) {l.state='Umbau';continue}
        delete l.setup
      }
      press.tooling=l.product

      // One contract per buyer and month. Surplus lines sell smaller lots on the spot market.
      const bid=automaticOrder(s,l.product)
      accountLotTime(s)
      l.accounted=s.time
      l.charges={}
      l.actual=0
      l.estimate=signedOrder(s,bid).estimate
      l.accepted=s.month
      delete l.duoPack
      ensureLot(s,l,'auto')
      l.since=s.time
      l.remaining=bid.qty
      l.customer=bid.name
      l.rate=bid.price
      l.qty=bid.qty
      l.due=bid.due
      l.spot=!!bid.spot
      l.modelKey=bid.modelKey
      l.requestKey=bid.requestKey

      // Opening a line can create new demand between two market checks.
      if(s.autoBuy&&!s.purchase&&!s.job) checkSupplies(s)
    }
    const blanks=inputLoad(s,l.id,'blank')
    const stock=availableInputs(s,l.product,l.id)
    const inProcess=l.parts+(l.transit||0)+l.packed
    const onSite=w=>atStation(w.agent)&&w.agent.activity!=='smoke'
    const limit=bufferLimit(s,'line-'+l.id)
    if(press.fitting) l.state='Umbau'
    else if(press.health<=0) l.state='Defekt'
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
          if(l.imprint) {
            s.freight.at(-1).imprint=l.imprint
            delete l.imprint
          }
          delete l.incompleteCost
          delete l.lotId
          delete l.source
          delete l.modelKey
          delete l.requestKey
          announce(s,'Linie '+l.id+' ist fertig. Abholung am Seitentor.','info','production','line:'+l.id)
        }
      }
    }
  }
}

// A shared side gate queues finished production lots. Cash is due only after loading.
function handlePickups(s,dt) {
  const cargo=s.freight?.[0]
  if(!cargo||s.incident||s.strike) return

  // Hold a new truck outside the yard while the forklift is manoeuvring.
  if(!cargo.elapsed&&(s.lift.targetDock>=10||s.lift.progress>pickupStart&&s.lift.progress<pickupEnd)) return
  if((cargo.elapsed<3||cargo.elapsed+dt>6)&&gateBlocked(s,'pickup',pickupBody(pickupPosition(s,dt)))) return
  cargo.elapsed+=dt
  if(cargo.elapsed<9) return
  const {late,income:amount,payment:due,penalty}=invoiceCustomer(s,cargo,sideGate)
  const first=firstInvoice(s,cargo,amount,due)
  recordFirstDelivery(s,cargo,{qty:cargo.qty,income:amount,due,penalty})
  s.deliveries++
  soldAtHome(s,cargo.qty,cargo.product,cargo)
  recordSales(s,cargo.product,cargo.qty)
  s.freight.shift()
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
  return row('Linie '+l.id,l.state)+row('Besetzung',lineHeadcount(l)+' / 3')+
    stroke+
    row('Vor dem Packtisch',queueStock(s,'line-'+l.id)+' / '+bufferLimit(s,'line-'+l.id))+
    row(products[l.product].name,l.done+' gefertigt')+meter(press.health)+
    maintenanceControls(s,l)+row('Nächstes Los',products[l.nextProduct??l.product].name)+
    group(...lineProducts(s,press).map(i=>button(products[i].name,'lineProduct:'+i,i===(l.nextProduct??l.product))))+
    group(press.health<=0?'':button('Wartung · '+mark(SERVICE_COST),'lineMaintain',!!serviceIssue(s,l)),
      button(l.speed===1?'Beschleunigen':'Normaltempo','lineBoost'),button('Linie trennen','retire'))+
    (dockMissing(s,l.nextProduct??l.product)?link('Baudock fehlt','water'):'')
}
