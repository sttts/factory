'use strict'

// Follow the first blocked transfer downstream. A full cart need not be the cause of the queue.
function blockedTransfer(s,dispatch=dispatchBlock(s)) {
  if(s.posts[2]===null) {
    const {status}=operatorSlot(s,s.cart)
    return ['cart',status==='Unbesetzt'?'Fahrer fehlt':status]
  }
  if(s.cart.stopped) return ['cart','Durchgang blockiert']
  if(s.posts[6]===null||s.posts[7]===null) return ['lift','Versand unbesetzt']
  if(s.posts[3]===null&&s.posts[4]===null) return ['pack','Verpackung unbesetzt']
  if(dispatch==='road') return ['lift',dispatchStops.road.reason]
  if(!canPack(s)||s.atLift+s.toLift>=bufferLimit(s,'lift')) return ['lift','Abholung fehlt']
  if(s.waiting>=bufferLimit(s,'pack')) return ['pack','Packtisch voll']
}

// The tooltip needs the same assignment as the inspector, without planning a walking route.
function stationAssignment(s,o,line) {
  const part=departments[o.type]
  const station=o===s.cart?2:o.type==='bench'?1:0
  const steps=activeStations(s)
  const post=line?-1:o===s.cart?2:o.fixture!==undefined?o.fixture+2:o===activeFinisher(s)?
    Math.max(0,steps.findIndex((p,i)=>s.posts[i]===null||p.state==='Wartet auf Personal')):steps.indexOf(o)
  const job=post>=0?duties[post]:lineJobs[station]
  const helper=reliefTable(o)&&reliefOperator(s,o)
  const serial=post>=0?s.posts[post]:part?o.operator:helper?helper.worker.serial:line?.crew[station]
  const person=s.workers.find(w=>w.serial===serial)
  const worker=post>=0?employee(s,post):line&&person?.lineId!==line.id?person:onPost(s,person)
  return {worker,post,job,helper,station,part}
}

// Keep temporary absence separate from a missing hire in the map, the tooltip and the station tab.
function absentOperator(s,o,line,{post,job}) {
  if(line) return lineCover(s,line,job,true)
  return s.workers.find(w=>(w.training||w.sick)&&coversLine(w,0,s.product)&&department(w)===job&&
    (post>=0?(w.absentPost===post||w.serial===post&&w.job===crew[post][1]):w.lastStation===cell(o.x,o.y)))
}

// Keep the station's job, former occupant and walking destination together, even during training.
function operatorSlot(s,o,line) {
  const slot=stationAssignment(s,o,line)
  const {worker,post,job,helper,station,part}=slot
  const former=!worker&&absentOperator(s,o,line,slot)
  const point=post>=0?stationPoints(s)[post]:part?worker?.department?.spot:helper?helper.spot:line?.points?.[station]
  const spot=point||workSpots(mapOf(s),o,new Set())[0]||[o.x,o.y+o.d]
  const map=mapOf(s),at=cell(...spot)
  const blocked=!map.costs[at]||flow(map,cell(...home))[at]===65535||
    (!point&&(part?o.status:line?.state)==='Zugang fehlt')
  const absent=worker||former
  const status=blocked?'Zugang fehlt':absent?.training?'Im Lehrgang':absent?.sick?'Krankgeschrieben':
    absent?.onDuty===false?'Schichtfrei':!absent?'Unbesetzt':['smoke','talk'].includes(absent.agent?.activity)?'Pause':''
  const until=status==='Pause'?(absent.agent.activity==='smoke'?absent.breakEnd:s.meeting?.until):null
  return {worker:absent,post,job,spot,status,until}
}

// The fixed founding stations are idle during a change of industry. Temporary legacy steps have no owned motor.
function activeMachines(s) {
  if(!s.finishRun) return s.presses
  const o=activeFinisher(s)
  return o?[o]:[]
}

// The panel, coloured map badge and maintenance advice all describe the same live machine.
function stationData(s,o) {
  const cart=o===s.cart,part=departments[o.type]
  const type=cart?'cart':o.type||'press'
  const line=o.lineId&&s.lines.find(l=>l.id===o.lineId)
  const finisher=isFinisher(o.type)
  const idle=!line&&(finisher?o!==activeFinisher(s):!!s.finishRun&&s.presses.includes(o))
  const main=!idle&&(!o.type||finisher&&!line||o.fixture!==undefined||reliefTable(o))
  const crew=idle?{post:-1}:operatorSlot(s,o,line)
  const press=line?lineMachine(s,line.id):o
  const drive=line||o
  const product=part?null:line?.product??(main?s.product:null)
  const name=cart?'Teilewagen':o.name||(line?'Linie '+line.id+' · ':'')+lineToolName(type,product)+(o.fixture?' '+o.fixture:'')
  const intermediate=main&&o===s.presses[0]&&finishingLine(s)?.item
  const output=intermediate||(part?part[3]:product!=null?products[product].name:'')
  const usage=cart?stageUsage(s,'cart'):utilization(o)
  const health=type==='press'||finisher||part?press.health:null
  const blocked=main&&s.job&&blockedTransfer(s)
  let status=part?departmentStatus(s,o,crew.worker):line?.state||o.state
  if(o.removed) status='Verkauft'
  else if(o.fitting||drive.buildUntil>s.time||o.buildUntil>s.time) status='Umbau'
  else if(idle) status=drive.service?'Wartung läuft':'Kein Auftrag'
  else if(!main&&!line&&!part) status='Anschluss fehlt'
  else if(s.incident||s.strike) status=s.incident?.kind||'Streik'
  else if(drive.service) status='Wartung läuft'
  else if(o.stopped&&!cart) status='Ausgeschaltet'
  else if(main&&!s.job) status='Kein Auftrag'
  else if(main&&finisher&&!s.finishRun.pickup) status='Zugang fehlt'
  else if(crew.status) status=crew.status
  else if(line&&type==='bench'&&line.remaining&&!missingLineJob(line)&&line.points?.every(Boolean)) {
    // The press operator can be on another line while the packer is already working.
    const w=crew.worker
    const here=w?.lineId===line.id||mapOf(s).duties?.get(w?.serial)?.owner?.lineId===line.id
    status=!line.packed?'Wartet auf Teile':here&&atStation(w.agent)?'Läuft':'Bedienung unterwegs'
  } else if(['Bedienung fehlt','Wartet auf Personal'].includes(status)) status='Bedienung unterwegs'
  else if(health!==null&&health<=0) status=part?'Wartung nötig':'Defekt'
  else if(cart) status=blocked?.[1]||cartStatus(s,crew.worker)
  else if(o.fixture||reliefTable(o)) status=blocked?.[0]==='lift'?blocked[1]:!s.waiting?'Wartet auf Teile':
    atWork(crew.worker,o.fixture?'pack':'assist')?'Läuft':'Bedienung unterwegs'

  status||='Bereit'
  const data={o,idle,main,part,type,line,cart,crew,press,drive,name,product,output,usage,health,status}
  explainStation(s,data,blocked)
  return data
}

function cartStatus(s,driver) {
  if(driver?.agent?.activity==='blockedParts') return 'Wartet auf freien Weg'
  return s.cart.next||s.cart.handoff||driver?.agent?.partTo!=null?'Unterwegs':'Bereit'
}

function explainStation(s,d,blocked) {
  const {o,drive,main,line,product,crew,status,type}=d
  if(status==='Anschluss fehlt') return
  if(o.fitting) {
    d.wait=o.fitting.remaining
    if(s.strike||s.incident) d.reason=s.incident?.kind||'Streik'
  } else if(status==='Umbau') d.wait=motionSeconds(Math.max(0,(o.buildUntil||0)-s.time,(drive.buildUntil||0)-s.time))||s.setup?.remaining||0
  else if(status==='Wartung läuft') d.wait=motionSeconds(drive.service/serviceRate(s,drive))
  else if(s.incident) d.wait=motionSeconds(s.incident.until-s.time)
  else if(status==='Pause'&&crew.until>s.time) d.wait=motionSeconds(crew.until-s.time)
  else if(status==='Im Lehrgang'||status==='Krankgeschrieben') {
    d.date=dateAt(s.month+(crew.worker.training||crew.worker.sick))
  } else if(status==='Zugang fehlt'||status==='Wartet auf freien Weg') d.cause='access'
  else if(['Unbesetzt','Personal fehlt','Bedienung fehlt'].includes(status)) d.cause='staff'
  else if(status==='Material fehlt'||status==='Wartet auf Lager'&&!d.part&&!d.cart) {
    const material=shopMaterials[type]?.[0]??product
    const supply=nextSupply(s,material)
    const stock=d.part?freeStock(s,0,material):availableInputs(s,material)
    if(s.receipt?.product===material&&s.receipt.qty&&stock===0) {
      d.reason='Material einlagern · '+s.receipt.qty+' × '+products[material].material
      if(!employee(s,8)) d.cause='receive'
    } else if(supply&&stock===0) {
      d.reason=supply.source+' · '+supply.incoming+' × '+products[material].material
      d.wait=supply.left
      d.paid=supply.source!=='Werksverkehr'
      if(supply.source==='Lieferant'&&!employee(s,8)) d.cause='receive'
    } else if(stock>0) {
      if(main&&!employee(s,5)) {d.reason='Lager · unbesetzt'; d.cause='warehouse'}
      else d.reason='Nachschub aus dem Lager fehlt'
    } else {
      d.reason=supplyIssue(s,material)
      d.cause='supply'
    }
  } else if(status.startsWith('Fehlt · ')) {
    const key=d.part?.[5]||missingParts(s,product,line?.id||0)[0]
    const source=s.objects.find(b=>b.type===key)
    if(!d.part&&!s.network.buyParts) d.reason='Teilezukauf aus'
    d.cause=source||'parts'
  } else if(status==='Zulieferer wartet auf Geld'||status==='Betriebsmittel fehlen') d.cause='money'
  else if(status==='Abgase'||status==='Stillstand'&&s.fumes>90) {
    if(clearingAir(s)) d.wait=motionSeconds((s.month+1)*MONTH-s.time)
    else d.cause='exhaust'
  } else if(o.operation&&status==='Wartet auf Teile') {
    d.cause=s.presses[0]
    d.reason=d.cause.name+' · '+d.cause.state
  } else if(main&&(status==='Ausgabe voll'||d.cart||type==='bench')) {
    if(blocked) {
      const [stage,reason]=blocked
      d.reason=reason
      d.cause=stage==='lift'?'dispatch':stage==='pack'?s.fittings[1]:s.cart
      if(d.cause===o) delete d.cause
    } else if(status==='Ausgabe voll') {
      const other=s.presses.find(p=>p!==o)
      const needsOther=!s.finishRun&&(o.operation?o===s.presses[0]:other.buffer<Math.min(o.buffer,useJit(s)?3:4))
      d.cause=needsOther?other:s.cart
      d.reason=d.cause===other?other.name+' · '+other.state:'Teilewagen'
    }
  } else if(line&&type==='bench'&&status==='Wartet auf Teile'&&!line.transit&&!line.parts&&line.state!=='Läuft') {
    d.cause=d.press
    d.reason=line.state
  } else if(line&&status==='Ausgabe voll') {
    d.cause=s.objects.find(b=>b.lineId===line.id&&b.type==='bench')
    d.reason='Packtisch'
  }
  if(d.reason===status) delete d.reason
}

// An empty input queue is evidence for a reserve only if stock is available upstream.
function reserveAdvice(s,id) {
  if(!s.job) return ''
  const back=blockedTransfer(s)
  if(back||activeStations(s).some(p=>p.state==='Ausgabe voll')) return 'Erst die Abnahme prüfen. Mehr Lager bindet Kapital.'
  if(stoppage(s)||queueStock(s,id)||s.time<4) return ''
  if(id==='feed'&&!availableInputs(s,s.product)) return 'Prüfe Bestand und Wareneingang.'
  return 'Puffer vor dem Engpass prüfen · '+stages[id].name
}
