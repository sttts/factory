'use strict'

// Reuse the artwork from the floor, including the actual product, wear and trolley load.
function stationPortrait(canvas,s,o) {
  const prior=ctx
  canvas.width=166
  canvas.height=142
  setup(canvas.getContext('2d'))
  const cart=o===s.cart
  const w=o.w||2,d=o.d||2
  const height=o.retrofit||o.fitting?planHeight(o)*unit-24:100

  // Leave room for the driver's cap on the outbound trip and boots on the return trip.
  const scale=cart?1.2:Math.min(1.05,156/((w+d)*dx),134/((w+d)*dy+height))
  ctx.translate(83,cart?(o.away?104:120):135)
  ctx.scale(scale,scale)
  const [u,v]=iso(o.x+(cart?.5:w/2),o.y+(cart?.5:d/2))
  ctx.translate(-u,-v-(cart?0:(w+d)*dy/2))
  if(cart) trolley(s)
  else if(o.type) equipment(s,-1,o)
  else drawPress(o,motionTime(s),false,s.product)
  setup(prior)
}

// Offer the standard draft with a door at the blocked crossing.
function passageAction(s) {
  if(!s.chatting) return button('Konstruktion','blueprint',!!s.remodel)
  return canAddDoor(s)?button('Durchgang planen','compareDoor',!!s.remodel):''
}

function stationParts(s,d,type) {
  let {product}=d
  let line=d.line?.id??0
  if(d.part) {
    const {active,queued}=partDestinationOrders(s,d.type)
    if(!active&&!queued) return 'component:'+(type||d.type)
    product=(active||queued).product
    line=active?active===s.job?0:active.id:queued.routeLine
  }
  if(product==null) return 'panel:parts'

  // An upstream input can be a step of a purchased assembly rather than a separate recipe item.
  const needs=partLists[product]
  const part=needs.includes(type)?type:needs.find(key=>machineChain(key).includes(type))
  return ['proposalParts:'+product,part||'',line].filter(value=>value!=null).join('/')
}

function stationAction(s,d) {
  const {cause,status,product,drive,o,crew,line,part}=d
  if(o.removed) return button(o.name+' · '+mark(o.cost),'tradePress',!!s.remodel)
  if(s.incident) return s.incident.victim!==undefined?link('Erste Hilfe','safety'):
    s.money>=s.incident.cost?button('Soforthilfe · '+mark(s.incident.cost),'repair'):''
  if(s.strike) return link('Gewerkschaft','union')
  if(status==='Kein Auftrag') return product===null?link('Angebote','product'):button('Aufträge · '+products[product].name,'reviewOffer:'+product)
  if(status==='Ausgeschaltet') return button('Einschalten','machinePower')
  if(status==='Defekt'||status==='Wartung nötig') return s.money<SERVICE_COST?link('Hausbank','bank'):
    button('Wartung · '+mark(SERVICE_COST),part?'machineCare':line?'lineMaintain':'service',!!serviceIssue(s,drive))
  if(status==='Baudock fehlt') return button('Baudock','followGoal:dock')
  if(status==='Durchgang blockiert') return passageAction(s)
  if(cause==='staff') return staffingAction(s,line&&missingLineJob(line)||crew.job)
  if(cause==='warehouse'||cause==='receive') return staffingAction(s,cause==='warehouse'?'Lager':'Anlieferung')
  if(cause==='money'||d.reason==='Zu wenig Geld') return link('Hausbank','bank')
  if(d.reason==='Zu wenig Lagerplatz') return link('Lager','storage')
  if(cause==='supply') {
    const id=shopMaterials[o.type]?.[0]??product
    return button('Zum Einkauf · '+products[id].material,'supplyFor:'+id)
  }
  if(cause==='parts') return button('Vorfertigung',stationParts(s,d,part?.[5]||missingParts(s,product,line?.id||0)[0]))
  if(cause==='access') return button('Bedienplatz zeigen','stationSpot')
  if(cause==='exhaust') return inspectionButton('Leitung prüfen','trace')
  if(cause) return button('Ursache zeigen','stationCause')
  if(status==='Wartet auf Freigabe') return link('Materialfluss & Engpässe','production')
  return ''
}

// Tables and carts have a workload, but no motor to inspect.
function stationGauges(s,d,bins) {
  const readings=d.health===null&&d.type!=='bench'?[usageGauge(d.usage)]:machineReadings(d.o,...machineAir(s,d.o))
  const {panel,paper,track,ticks,rule}=gaugePalette
  const rows=readings.map(({label,value,ratio,color,limit,tip})=>{
    const note=tip?' title="'+tip+'"':''
    const notch=limit?'<i style="left:'+limit*100+'%"></i>':''
    return (label==='Hitze'?'<hr>':'')+'<div style="--reading:'+color+'"'+note+'><span>'+label+'</span>'+
      '<span class="gauge-track" aria-hidden="true" style="--fill:'+ratio*100+'%">'+notch+'</span>'+
      '<b>'+value+'</b></div>'
  })

  // Keep the side scales live on every tab, including the exact stock behind each percentage.
  const {stock,full,empty,rim}=bufferPalette
  const buffers=bins?bins.map(({name,qty,limit,ratio,stop},out)=>{
    const label=tr(out?'Ausgabe':'Eingang')+' · '+tr(name),percent=Math.round(ratio*100)
    const warning=stop&&!out?';background:'+empty+';border:1px solid '+rim:''
    return '<span class="gauge-buffer" role="meter" aria-label="'+label+'" aria-valuenow="'+percent+
      '" title="'+label+' · '+qty+' / '+limit+' · '+percent+' %" style="--reading:'+(stop?full:stock)+
      ';--fill:'+ratio*100+'%'+warning+'"></span>'
  }).join(''):''
  return '<div class="machine-gauges" style="background:'+panel+';color:'+paper+';border-color:'+gaugeFrame(d.health)+
    ';--track:'+track+';--buffer:'+bufferPalette.track+';--ticks:'+ticks+';--rule:'+rule+'">'+rows.join('')+buffers+'</div>'
}

// Only quantities already at the station count here. The detailed delivery list includes goods in transit.
function stationStock(name,qty,limit) {
  const ratio=limit?Math.min(1,qty/limit):0
  const bar=limit?'<i aria-hidden="true" style="--level:'+ratio*100+'%"></i>':''
  return '<span class="station-stock"><span>'+name+'</span><b>'+qty+(limit?' / '+limit:'')+'</b>'+bar+'</span>'
}

// A target line describes an actual release rule, never an invented threshold for a local shelf.
function stationBufferGoal(s,d,port) {
  if(d.part) return useJit(s)&&port.id.startsWith('part-')?partsTarget(s,d.type):undefined
  const line=d.line
  if(line) {
    const paced=line.releaseMode?line.releaseMode==='rope':useJit(s)
    if(paced&&port.id==='line-'+line.id) return lineReserve(s,line)
  } else if(s.productionMode==='rope'||useJit(s)) {
    if(port.id===paceSetter(s)) return reserveOptions(s).goal
    if(port.id==='feed'&&useJit(s)) return feederTarget(s)
  }
}

function stationHistory(s,d,win,input,output) {
  const out=!input||win.stockSide==='out'
  const port=out?output:input
  const title=tr(out?'Ausgabe':'Eingang')+' · '+tr(port.name)
  const controls=input?'<b>Puffer</b><div>'+boardSwitch('stationBuffer:in','Eingang',!out)+
    boardSwitch('stationBuffer:out','Ausgabe',out)+'</div>':'<b>Puffer · '+title+'</b>'
  const chart=stockChart(observedStock(s,port.id,port.product),title,port.qty,port.limit,stationBufferGoal(s,d,port),controls)
  return '<section class="station-history">'+chart+'</section>'
}

// Both route diagrams use the same station links and artwork.
function stationCard(win,n,current=false) {
  win.stationStops.set(n.id,n)
  const note=n.note?'<small>'+n.note+'</small>':''
  const image='<canvas aria-hidden="true" data-stop="'+n.id+'"></canvas><span>'+n.name+note+'</span>'
  if(current) return '<div class="stop">'+image+'</div>'
  const action=n.action||'stationRoute:'+(n.machine?machineKey(n.machine):'dispatch')
  const more=n.key?cartToggle(win,n.key):''
  return '<button class="stop" data-action="'+action+'"'+more+'>'+image+'</button>'
}

// Use the very same route eligibility as the individual cart selector, including trips in progress.
function stationDrivers(s,key) {
  const line=shiftLines(s).find(l=>l.id===parseInt(key,10))
  const path=line?.product!=null&&transportPaths(s,line).find(p=>line.id+':'+p.key===key)
  if(!path) return []
  const way=cartWay(s,line,path)
  return s.workers.filter(w=>isCartDriver(s,w)&&servesWay(s,w,way))
    .sort((a,b)=>Number(cartLeg(s,b)===key)-Number(cartLeg(s,a)===key))
}

function cartToggle(win,key) {
  return ' aria-expanded="'+(win.cartPicker===key)+'" aria-haspopup="dialog"'
}

// Follow the same direct neighbours as Production control.
function stationFlow(s,d,win) {
  if(d.idle||!d.main&&!d.line&&!d.part) return ''
  const {o,part,product}=d
  const input=part?.[5]

  // A relief bench draws from the main tables' shared queue.
  const target=reliefTable(o)?s.fittings[1]:o
  const {nodes}=drumNetwork(s,machineFlow(s,target))
  const node=[...nodes.values()].find(n=>n.machine===target)
  if(!node) return ''

  // The intake and the per-stroke processing charge are separate.
  const [feed,exit]=stationBins(s,o,d.line)
  for(const port of [feed,exit]) if(typeof port?.limit==='string') port.limit=bufferLimit(s,port.limit)
  const raw=shopMaterials[o.type]
  const cost=part?'<span class="station-stock"><b>'+unitMark(shopFee(o.type))+' / Stück</b></span>':''
  const incoming=stationStock(feed.name,feed.qty,feed.limit)
  const outgoing=stationStock(exit.name,exit.qty,exit.limit)
  const dest=d.line?.id||0
  const from=node.from.filter(n=>!n.id.startsWith('stock:')||needsBlank(s,product,dest))
  const to=node.to
  const partCard=(key,name)=>({id:'part:'+key,name,part:key,action:stationParts(s,d,key)})
  if(raw) {
    const [id,units]=raw
    from.push({id:'stock:'+id,name:'Lager',note:o.cuts?tr('Rest')+' '+o.cuts+' / '+units:'1 → '+units,action:'supplyFor:'+id})
  }
  if(input&&!from.length) {
    const stocked=inputLoad(s,-cell(o.x,o.y),input)||freeParts(s,input)
    from.push(partCard(input,stocked?'Lager':'Fehlt'))
  }
  if(part&&!to.length) to.push(partCard(o.type,'Kein Abnehmer im Werk'))

  // The raw material has its own bar. Show other components at their actual feed point.
  if(node.supplies) for(const n of from) {
    const key=n.machine?.type
    if(departments[key]) n.note=recipeInputName(product,key)+' · '+readyQty(inputLoad(s,dest,key))
  }
  for(const {key,mode,label} of node.supplies||[]) {
    const local=from.find(n=>n.machine?.type===key)
    const source=mode+' · '+label
    if(local) local.note=source
    else {
      const feed=partCard(key,source)
      if(mode==='Lager') feed.note='Bereit · '+readyQty(inputLoad(s,dest,key))
      from.push(feed)
    }
  }

  // Keep the map and all other windows untouched until the player explicitly selects a neighbour.
  win.stationStops=new Map()
  const output=dest+':output'
  let popup=''
  const link=key=>{
    const drivers=stationDrivers(s,key)
    if(!drivers.length) return {note:tr('Unbesetzt'),action:'staffFor:Transport'}
    if(drivers.length===1) return {note:properName(drivers[0].name),action:'inspectCart:'+drivers[0].serial+':'+key}
    const title=drivers.length+' '+tr('Wagen')
    if(win.cartPicker===key) {
      popup='<section class="route-pop station-carts" role="dialog" aria-label="'+title+'"><div class="pop-title">'+
        title+'<button data-action="stationCarts" aria-label="'+tr('Schließen')+'">×</button></div>'+
        driverRows(s,Number(key.split(':')[0]),null,drivers,key)+'</section>'
    }
    return {key,note:title+' ▾',action:'stationCarts:'+key}
  }
  const card=n=>{
    if(n.machine===s.cart) return stationCard(win,{...n,...link(output)})
    if(n.id.startsWith('stock:')) return stationCard(win,{...n,action:'supplyFor:'+product})
    return stationCard(win,n,n===node)
  }

  // The press-to-bench tile and the incoming supply route may have different crews.
  const tile=[...from,...to].some(n=>n.machine===s.cart)
  const extra=win.cartReturn||(!tile&&d.line?output:null)
  let fleet=''
  if(extra&&(!tile||extra!==output)) {
    const {key,note,action}=link(extra)
    fleet='<button class="station-fleet" data-action="'+action+'"'+(key?cartToggle(win,key):'')+'>'+
      tr(extra===output?'Teilewagen':'Nachschub')+' · '+note+'</button>'
  }
  if(target!==o) Object.assign(node,{machine:o,name:d.name})
  return '<section class="drum-sheet station-flow"><div class="drum-graph">'+
    drumColumn(from.map(card),'Eingang','in',incoming)+drumColumn([card(node)],'Jetzt','here',cost)+
    drumColumn(to.map(card),'Ausgabe','out',outgoing)+'</div>'+fleet+popup+'</section>'+stationHistory(s,d,win,feed,exit)
}

// A loose machine, a dormant cell and a branch with a shared crew have no individual vacancy.
function stationRole(s,o,crew) {
  const line=o.lineId&&s.lines.find(l=>l.id===o.lineId)
  const slot=crew||stationAssignment(s,o,line)
  const {job,worker,post}=slot
  const needsOperator=post>=0||line?.points?.every(Boolean)||reliefTable(o)||departments[o.type]
  const vacant=!!(needsOperator&&!worker&&!o.worksId&&!o.removed&&!absentOperator(s,o,line,slot))
  const trade=job||lineJobs[0]
  const text='Benötigter Beruf · '+trade+(vacant?' · ⚠ Unbesetzt':'')
  const stop=o.type==='bench'?'Steht · Packkraft fehlt':'Steht · Personal fehlt'
  return {trade,text,vacant,stop,label:'<small class="station-role'+(vacant?' vacant':'')+'">'+text+'</small>'}
}

// The display follows the flow of parts. The simulation indexes the two operators before the runner.
const crewOrder=['Fertigung','Transport','Verpackung']
function servedLines(s,w,lines=s.lines) {
  if(shiftTrade(w)==='Transport') return shiftLines(s).filter(l=>coversLine(w,l.id,l.product)).map(l=>l.id)
  const ids=lines.filter(l=>l.crew.includes(w.serial)).map(l=>l.id)
  if(s.posts.includes(w.serial)||w.department||maps.get(s)?.relief?.has(w.serial)) ids.unshift(0)
  return ids
}
function crewPortrait(w,shared=false) {
  const face=w?personnelFace(w):'<i aria-hidden="true">?</i>'
  const state=!w?'missing':shared?'shared':'staffed'
  return '<span class="crew-face '+state+'">'+face+'<em aria-hidden="true">'+(!w?'!':shared?'↔':'✓')+'</em></span>'
}

// A click on a particular press or table always keeps its own operator, even if its twin is empty.
function crewStation(s,d,job) {
  if(job===d.crew.job) return d.o
  if(job==='Transport') return s.cart
  const bench=job==='Verpackung'
  if(d.line) return bench?lineBench(s,d.line.id):lineMachine(s,d.line.id)
  const choices=bench?mainTables(s):activeMachines(s).filter(o=>!o.removed)
  return choices.find(o=>stationRole(s,o).vacant)||choices[0]
}

// The route portrait shows coverage. The per-person rows show where each trolley actually is.
function driverFaces(s,drivers) {
  return '<span class="driver-faces">'+drivers.slice(0,2).map(w=>personnelFace(w,s)).join('')+
    (drivers.length>2?'<b>+'+(drivers.length-2)+'</b>':'')+'</span>'
}
function driverCount(s,id,drivers=lineDrivers(s,id)) {
  if(!drivers.length) return '⚠ '+tr('Transport')+' · '+tr('Unbesetzt')
  const count=drivers.filter(w=>cartLine(w)===id).length
  return count===1?'1 '+tr('Wagen'):tr(count+' Wagen')
}
function driverRows(s,id,selected,drivers=lineDrivers(s,id),route) {
  if(!drivers.length) return group(button('Personaleinsatz','staffFor:Transport'),button('Bewerbungen','panel:hire'))
  const buttons=selected!=null||!!route
  const tag=buttons?'button':'div'
  return '<div class="driver-rows">'+drivers.map(w=>{
    const current=cartLine(w),parts=w.agent?.partTo!=null
    const {qty,limit}=cartCargo(s,w)
    const leg=route&&cartLeg(s,w)
    const task=route&&!leg?tr(staffAbsence(w)||'Ohne Auftrag'):driverTask(s,w)
    const trip=(current==null||current===id?'':lineLabel(current)+' · ')+task
    const control=route?' data-action="inspectCart:'+w.serial+':'+route+'" class="'+(leg===route?'on-route':'away')+'"':
      buttons?' data-action="stationCrew:'+w.serial+'" aria-pressed="'+(selected===w.serial)+'"':''
    const meter='<span class="driver-load">'+qty+' / '+limit+(parts||route?'':' '+tr('Paar'))+'<span>'+
      Array.from({length:limit},(_,i)=>'<i'+(i<qty?' class="full"':'')+'></i>').join('')+'</span></span>'
    return '<'+tag+control+'>'+personnelFace(w,s)+'<span><b>'+properName(w.name)+'</b><br>'+trip+'</span>'+meter+
      (route?'↗':buttons?(selected===w.serial?'▾':'▸'):'')+'</'+tag+'>'
  }).join('')+'</div>'
}
function lineTeam(s,d,win) {
  return crewOrder.map(job=>{
    const o=crewStation(s,d,job)
    if(!o) return
    const slot=o===d.o?{...d.crew}:operatorSlot(s,o,d.line)
    const drivers=job==='Transport'?lineDrivers(s,d.line?.id||0):[]
    if(drivers.length) {
      slot.worker=drivers.find(w=>w.serial===win?.crewDriver)||drivers.find(w=>w===slot.worker)||drivers[0]
      if(slot.status!=='Zugang fehlt') slot.status=['smoke','talk'].includes(slot.worker.agent?.activity)?'Pause':''
    }
    const lines=slot.worker?servedLines(s,slot.worker):[]
    const shared=lines.some(id=>id!==(d.line?.id||0))
    return {station:o,current:slot,shared,lines,drivers,key:job,title:job,line:d.line}
  }).filter(Boolean)
}

// A shared shelf may feed several machines with the same trade. Keep their physical identities.
function componentTeam(s,d,win) {
  const {o}=d
  const lines=componentLines(s,o.type)
  const {links}=machineFlow(s,o)
  const receiver=-cell(o.x,o.y)
  const consumers=[]
  for(const {from,to} of links) {
    const station=to.machine
    if(from.machine!==o||!station||station.removed) continue
    const line=s.lines.find(l=>l.id===station.lineId)
    consumers.push({station,line,current:operatorSlot(s,station,line),key:machineKey(station),title:to.name})
  }

  // A shared item and destination cannot identify the supplying machine. Only credit a known pickup.
  const source=w=>(partTrip(s,w)||maps.get(s)?.partJobs?.get(w.serial))?.sourceAsset
  const drivers=s.workers.filter(w=>!w.plantId&&!staffAbsence(w)&&
    (w.agent?.partTo===receiver||o.assetId&&source(w)===o.assetId))
  const canDrive=(w,l)=>coversPartRoute(s,w,receiver,l,departments[o.type][5]||'blank',o.assetId)||
    partLists[l.product].includes(o.type)&&coversPartRoute(s,w,l.id,l,o.type)
  let busy=false
  for(const l of lines) for(const w of lineDrivers(s,l.id,l.product)) {
    if(drivers.includes(w)||!canDrive(w,l)) continue
    if(w.agent?.partSlot===o.type&&w.agent.activity!=='blockedParts') busy=true
    else drivers.push(w)
  }
  const worker=drivers.find(w=>w.serial===win?.crewDriver)||drivers[0]||
    (busy?null:s.workers.find(w=>shiftTrade(w)==='Transport'&&(w.training||w.sick||w.onDuty===false)&&lines.some(l=>canDrive(w,l))))
  const status=worker?staffAbsence(worker)||(['smoke','talk'].includes(worker.agent?.activity)?'Pause':''):
    busy?'Wartet auf Teilewagen':'Unbesetzt'
  const current={worker,post:-1,job:worker?department(worker):'Transport',spot:d.crew.spot,status}
  return [{station:o,current:d.crew,key:machineKey(o),title:d.name},
    {station:s.cart,current,key:'Transport',title:'Transport',drivers},...consumers]
}

function stationTeam(s,d,win) {
  if(!d.line&&!d.main&&!d.part) return {current:d.crew,station:d.o,tiles:''}
  const posts=d.part?componentTeam(s,d,win):lineTeam(s,d,win)
  const selected=posts.find(p=>p.key===win?.crewTrade)||posts.find(p=>p.station===d.o)
  const tiles=posts.map(p=>{
    const {worker}=p.current
    const many=p.drivers?.length>1
    const empty=p.current.status==='Wartet auf Teilewagen'?'Unterwegs':'Unbesetzt'
    const label=many?p.drivers.length+' '+tr('Transportkräfte'):
      worker?properName(worker.name.split(' ')[0])+(p.shared?' · geteilt':''):empty
    return '<button data-action="stationCrew:'+p.key+'" aria-pressed="'+(p===selected)+'"><strong>'+p.title+'</strong>'+
      (many?driverFaces(s,p.drivers):crewPortrait(worker,p.shared))+'<span>'+label+'</span></button>'
  }).join('')
  return {...selected,tiles:'<nav class="station-team">'+tiles+'</nav>'}
}

function machineHeading(s,{d,role,bins},win,quote) {
  const {name,status,health,output,product,reason,wait,date}=d
  const level=status==='Läuft'?'success':health!==null&&health<20?'critical':'warning'

  // A shared line may still be under construction after this particular bench is ready.
  const timing=d.o.fitting?'Bezahlt':d.o.buildUntil>s.time?workDetails(s,d.o):wait!==undefined?
    (status==='Umbau'?'Im Bau · ':d.paid?'Bezahlt · ':'')+'≈ '+secondsLeft(wait)+' s':date
  const productLink=product===null?output:button(output,'catalog:'+product)
  const back=win?.returnTo?.isConnected?button('← Zurück','stationBack'):''

  // When the nameplate already explains the vacancy, give the next action to this exact post.
  const staffTab=win?.stationTab==='staff'&&(d.cause==='staff'||role.vacant)
  const label=status==='Bedienung unterwegs'&&packerTravelling(s,d.o,d.crew,d.line)?'Packkraft unterwegs':stationStatusLabel(status)
  const heading=quote?retrofitHeading(quote):tr(name)
  const stop=role.vacant&&status==='Unbesetzt'?role.stop:label
  const action=staffTab?'<b>'+[stop,timing].filter(Boolean).join(' · ')+'</b>':
    role.vacant&&d.cause==='staff'?staffingAction(s,d.crew.job,''):
    '<b>'+[label,reason,timing].filter(Boolean).join(' · ')+'</b>'+stationAction(s,d)
  return '<section class="machine-sheet station-summary">'+
    '<div class="machine-head" data-level="'+level+'"><canvas aria-hidden="true"></canvas>'+
    '<div><strong translate="no">'+heading+'</strong>'+productLink+role.label+'</div></div>'+
    stationGauges(s,d,bins)+
    '<div class="station-state" data-level="'+level+'">'+action+back+
    (win?.stationTab==='staff'?'':stationDuty(s,d.o,d.crew.worker,true))+'</div></section>'
}

function speedSheet(s,d) {
  const {drive,press,part,line,crew,type}=d
  const worker=crew.worker
  let rate
  const powered=type==='press'||isFinisher(type)
  const speed=drive.speed||1
  if(d.idle||d.o.fitting) return ''
  if(powered) {
    rate=line?(worker&&lineAdvance(s,line,worker)):isFinisher(type)?
      Math.min(...activeStations(s).map((p,i)=>pressAdvance(s,d.o,!i))):pressAdvance(s,press,press===s.presses[0])
  } else if(type==='bench') {
    rate=line?(worker&&linePackingRate(s,worker,d.o)):d.o.fixture?tableCapacity(s,d.o)/MONTH:
      worker&&.55*.72*hardwareRate(s,d.o)
  } else if(part&&worker) rate=departmentRate(s,press,worker)
  if(!rate&&!powered) return ''
  const cycle=value=>value?cents.format(motionSeconds(1/value)):'–'
  const base=rate/speed
  const cadence=powered?cycle(base)+' → '+cycle(base*1.6):cycle(rate)
  const sheet=row('Takt · 1×',cadence+' s')
  if(!powered) return sheet
  const wear=speed=>cents.format(pressWear(speed)*hardwareWear(s,d.o))+' %'
  const risk=line||deviceActive(s,'control')?0:scrapRisk(press.health)
  return sheet+row('Tempo',Math.round(speed*100)+' %')+
    '<div class="speed-impact"><b>100 % → 160 %</b>'+
      row('Verschleiß je Stück',wear(1)+' → '+wear(1.6))+
      row('Ausschuss','0 % → '+cents.format(100*risk)+' %')+
      '<small>Mehr Hitze belastet das Personal. Der Engpass begrenzt den Gewinn.</small></div>'
}

// Use the same physical bin as the operating diagram and the map hover.
function crewBin(s,o,line) {
  if(o===s.cart) return {qty:line?line.parts:cartStock(s),limit:line?6:bufferLimit(s,'cart'),label:'Eingang'}
  const bench=o.type==='bench'
  const bin=stationBins(s,o,line)[bench?0:1]
  if(!bin) return
  const limit=typeof bin.limit==='string'?bufferLimit(s,bin.limit):bin.limit
  return {qty:bin.qty,limit,label:bench?'Eingang':'Ausgabe'}
}
function stationJobName(s,o,line) {
  if(o===s.cart) return 'Teilewagen'
  return o.name||lineToolName(o.type,line?.product??s.product)+(o.fixture?' '+o.fixture:'')
}
function postDescription(s,o,line) {
  return lineLabel(line?.id||0)+' · '+tr(stationJobName(s,o,line))
}

// A signed contract fills a post immediately. The first box still has to wait for the real walk.
function packerTravelling(s,o,crew,line) {
  const w=crew.worker
  if(o.type!=='bench'||!w||crew.status||o.buildUntil>s.time||o.fitting) return false
  if(line) return sideDemand(s,line,1)&&!missingLineJob(line)&&
    (w.lineId===line.id?!atStation(w.agent):!w.agent&&w.post<0)
  return s.waiting>0&&!w.lineId&&!atWork(w,o.fixture?'pack':'assist')
}

function vacancySheet(s,d,station,job) {
  const bin=d.part&&station===s.cart?null:crewBin(s,station,d.line)
  const impact=bin?.qty?(station.type==='bench'?bin.qty+' × '+products[d.product].name+' · '+tr('Wartet auf Verpackung'):
    bin.label+' · '+bin.qty+' / '+bin.limit):''
  const person=s.applicants.find(w=>w.job===job)
  const advert=person&&s.workers.length<staffLimit(s)?
    '<section class="crew-letter"><div>'+personnelFace(person)+'<div><b>'+properName(person.name)+'</b> '+staffStars(person,'candidateFile')+
    '<br>'+job+' · '+unitMark(monthlyWage(s,person))+' / Monat</div></div>'+
    button('Bewerbung ansehen','showApplicant:'+person.serial)+'</section>':staffingAction(s,job,'')
  return (impact?paragraph(impact):'')+advert+group(button('Personal versetzen','staffFor:'+job),button('Bedienplatz zeigen','stationSpot'))
}
function stationStaffSheet(s,d,win) {
  const {station,current,tiles,lines,shared,drivers,line}=stationTeam(s,d,win)
  const {worker:w,job,status}=current
  const where=d.part&&drivers?tr('Transport')+(w&&!status?' · '+driverTask(s,w):''):
    departments[station.type]?tr(departments[station.type][0]):
    shared?lines.map(lineLabel).join(', ')+' · '+tr(stationJobName(s,station,line)):postDescription(s,station,line)
  const place='<small class="crew-place" translate="no">'+where+'</small>'
  const vacancy=status==='Im Lehrgang'||status==='Krankgeschrieben'
  const walking=packerTravelling(s,station,current,line)
  const role=row('Arbeitsplatz',job)+row('Schicht',s.hours+' Stunden · '+(status||(walking?'Unterwegs':'Aktiv')))
  const assign=group(button('Bedienplatz zeigen','stationSpot'),link('Schicht & Pausen','shift'))
  if(!w) {
    if(!tiles) return role+row('Besetzung',d.status)+assign
    if(status==='Wartet auf Teilewagen') return tiles+role+assign
    return tiles+place+vacancySheet(s,{...d,line},station,job)
  }
  const mismatch=department(w)!==job
  const air=workerAir(s,w)
  const drive=line||station
  const load=[s.hours>8?'Überstunden':'',airSymptoms(air),job==='Fertigung'&&drive.speed>1?'160 %':''].filter(Boolean)
  const act=(label,key,disabled=false)=>button(label,key+':'+w.serial,disabled)
  const person=(tiles?'':personnelFace(w,s))+'<b>'+properName(w.name)+' '+staffStars(w)+'</b>'
  const identity=!tiles&&staffOnMap(s,w)?'<button class="station-person" data-action="stationFollow:'+w.serial+'">'+person+'</button>':
    '<div class="station-person">'+person+'</div>'
  const riders=drivers?.length>1?driverRows(s,line?.id||0,w.serial,drivers):''
  return tiles+riders+identity+place+stationDuty(s,station,w)+stationBreakdown(s,{...d,crew:current},'staff')+role+
    row('Eignung',w.job+' · '+w.ability+' / 5')+
    (mismatch?row('Fehlt',job):'')+
    row('Stimmung',rapport(s,w).mood+' %')+
    row('Belastung',load.join(' · ')||'Normaltempo')+row('Abluft',airReading(air))+
    group(act('Gespräch','stationTalk'),act('Versetzen','stationAssign'),
      w.ability<5&&!vacancy?act('Schulen · 16 M · 1 Monat','stationTrain',s.money<16):'')+
    (vacancy||mismatch?staffingAction(s,job):'')+assign
}

function serviceReview(s,o) {
  const d=s.lastDriveCheck
  if(!d||machineKey(o)!==d.key) return ''
  const duration=(v,k)=>dealClock(motionSeconds(v[k]))
  const compare=k=>duration(d.before,k)+' → '+duration(d.after,k)
  return panelFold('service-review','Vorherige und nächste Charge',
    row('Wartung',compare('service'))+row('Defekt',compare('failure')))
}

function stationTabs(tab,idle=false) {
  const tabs=[['run','Betrieb'],['improve','Ausbau'],['staff','Personal']]
  if(idle) tabs.pop()
  return '<nav class="station-tabs">'+tabs.map(([key,label])=>
    '<button data-action="stationTab:'+key+'" aria-pressed="'+(tab===key)+'">'+label+'</button>').join('')+'</nav>'
}
function machineWindow(s,o,win) {
  if(o===s.cart) return cartWindow(s,win||{})
  if(win) delete win.stationStops
  const readings=floorReadings(s,o),d=readings.d
  const tab=d.idle&&win?.stationTab==='staff'?'run':win?.stationTab||'run'
  const quote=retrofitQuote(s,o,tab!=='improve')
  const head=machineHeading(s,readings,win,quote)
  if(o.removed) return head+paragraph('Der Auftrag wartet auf eine Ersatzmaschine.')
  const nav=stationTabs(tab,d.idle)
  const art=win&&win===panels.lastElementChild?flowKey():''
  let body
  if(tab==='improve') body=retrofitComparison(s,o,quote)+machineUpgrades(s,o)+
    group(link('Patentbüro','patents'),link('Forschung','lab'),link('Maschinen aufrüsten','labMachines'))
  else if(tab==='staff') body=stationStaffSheet(s,d,win)
  else {
    const station=o.fixture?tablePanel(s,o):s.presses.includes(o)?pressPanel(s,s.presses.indexOf(o)):objectPanel(s,o,d)
    body=speedSheet(s,d)+station+serviceReview(s,o)
    if(d.cause!=='exhaust'&&d.health!==null) body+=row('Abluft',button('Leitung prüfen','traceAir'))
  }
  const overview=win&&tab==='run'?stationFlow(s,d,win):''
  const offer=tab==='improve'?retrofitOffer(s,quote,win):''
  if(tab==='staff') return head+nav+body+art
  return head+nav+overview+stationBreakdown(s,d,tab)+offer+art+body
}

// The graphic above already shows both buffers. Keep the operating controls and deliveries below it.
function tablePanel(s,o) {
  return group(button('Versetzen','relocate',!!s.remodel||!!o.fitting),link('Materialfluss','production'))
}
function pressPanel(s,index) {
  const p=s.presses[index]
  const line=finishingLine(s)
  const output=line&&!index?line.item:products[s.product].name
  const running=s.finishRun?'':(s.job?row(output+' · '+p.made+' / '+s.job.qty,link('Auftragsbuch','order')):'')+
    (line&&index?'':deliveryRows(s,0))+row('Ausschuss',p.scrap||0)+
    (s.product&&!(line&&index)?link('Vorfertigung · '+unitMark(partsCost(s,s.product,0))+' Zukauf je Stück','parts'):'')
  return running+group(p.health<=0?'':button('Wartung · '+mark(SERVICE_COST),'service',!!serviceIssue(s,p)),
      button(p.speed===1?'160 % · mehr Verschleiß':'Normaltempo','boost'),
      p.state==='Wartet auf Freigabe'?'':link('Materialfluss','production'))+
    group(button('Wagen zeigen','find'),link('Wagen öffnen','cart'))+
    maintenanceControls(s,p)+
    group(button('Versetzen','relocate',!!s.remodel||!!p.fitting),button('Maschine verkaufen · '+mark(pressResale(p)),'panel:trade'+index,p.service>0||!!p.fitting))
}

// Act on the employee who was displayed. A changed roster must never train a different person.
function stationCommand(s,win,command,arg) {
  if(command.startsWith('motor')) return motorCommand(s,win,command,arg)
  if(command==='inspectRetrofit') {
    inspectRetrofit(s,machineByKey(s,arg))
    return true
  }
  if(command==='orderRetrofit'||command==='cancelRetrofit') {
    const o=win.dataset.kind==='plant'?branchTool(plantAt(s,siteIndex),siteTool):inspectedMachine(s,win)
    if(o) {
      const current=retrofitQuote(s,o,true)
      if(command==='cancelRetrofit') {
        if(current?.cancelToken===arg) cancelRetrofit(s,arg)
        return true
      }
      if(current?.status==='working'||current?.status==='max') return true
      if(current?.token===arg&&orderRetrofit(s,arg)) delete win.changedRetrofit
      else win.changedRetrofit=machineKey(o)
    }
    return true
  }
  if(!command.startsWith('station')) return false
  if(command==='stationTalk'&&win.matches('.cart,.staffScope')) {
    const serial=win.draft?.serial??win.cartDriver
    const index=s.workers.findIndex(w=>w.serial===serial&&w.serial===+arg)
    if(index>=0) {
      personIndex=index
      openPanel('worker','talk')
      const talk=panels.lastElementChild
      if(win.dataset.kind==='staffScope'&&inWorkerTalk(talk)) talk.returnTo=win
    }
    return true
  }
  if(command==='stationBack') {
    if(win.returnTo?.isConnected) panels.append(win.returnTo)
    if(!win.pinned) win.remove()
    return true
  }
  const o=inspectedMachine(s,win)
  if(!o) return true
  const d=stationData(s,o)
  const slot=win.stationTab==='staff'?stationTeam(s,d,win).current:d.crew
  if(command==='stationTab') {
    win.stationTab=arg
    win.querySelector('.content').scrollTop=0
  } else if(command==='stationCrew') {
    const driver=/^\d+$/.test(arg)
    if(driver) {
      win.crewTrade='Transport'
      win.crewDriver=+arg
    } else win.crewTrade=arg
    const team=stationTeam(s,d,win)
    const w=team.current?.worker
    if(driver?w?.serial===+arg:team.key===arg&&(team.drivers?.length||0)<2) followStationPerson(s,win,w)
  } else if(command==='stationFollow') {
    if(slot.worker?.serial===+arg) followStationPerson(s,win,slot.worker)
  } else if(command==='stationBuffer') win.stockSide=arg
  else if(command==='stationSpot') {
    const [x,y]=slot.spot
    frameMachine(s,true)
    focusInRoom(flowRoom(win),...iso(x+.5,y+.5,.4),1.7)
  } else if(command==='stationCause'||command==='stationRoute') {
    const target=command==='stationCause'?d.cause:arg==='cart'?s.cart:arg==='dispatch'?'dispatch':machineByKey(s,arg)
    if(target==='dispatch') {
      openPanel('shipping')
      frameMachine(s,true)
      focusMap(...iso(9.5,9.5,.4),1.5)
    } else if(typeof target==='object') {
      win.preserve=true
      if(o===s.cart) {
        const panel=openStationRun(s,target)
        panel.cartReturn=win.cartWay
        refreshPanel(panel)
      } else openStation(s,target)
      delete win.preserve
    }
    const next=panels.lastElementChild
    if(next&&next!==win&&target!==s.cart&&o!==s.cart) next.returnTo=win
  } else if(slot.worker&&slot.worker.serial===+arg) {
    const w=slot.worker
    if(command==='stationTrain') {
      train(s,w)
      roster(s,mapOf(s))
    } else {
      personIndex=s.workers.indexOf(w)
      openPanel('worker',command==='stationTalk'?'talk':undefined)
      if(command==='stationAssign') $('#win-worker [data-action^="assign:"]')?.scrollIntoView({block:'center'})
    }
  }
  return true
}

function openStation(s,o) {
  if(o===s.cart) openPanel('cart')
  else if(s.presses.includes(o)) openPanel('press'+s.presses.indexOf(o))
  else if(o.fixture) openPanel('table'+(o.fixture-1))
  else if(s.objects.includes(o)) {
    selected=o
    openPanel('object')
  }
}

// The normal operating tab owns lot selection, packing table connections and maintenance.
function openStationRun(s,o) {
  openStation(s,o)
  const panel=panels.lastElementChild
  if(panel.stationTab!=='run') {
    panel.stationTab='run'
    refreshPanel(panel)
  }
  return panel
}

function openService(s,o) {
  const panel=openStationRun(s,o)
  const action=panel.querySelector('[data-action="service"],[data-action="lineMaintain"],[data-action="machineCare"]')
  action?.scrollIntoView({block:'center'})
  action?.focus({preventScroll:true})
}

function shippingPanel(s,win) {
  return row('Versandbereit',queueStock(s,'lift')+' / '+bufferLimit(s,'lift'))+
    row('Abholung',s.packed-s.toLift-s.atLift+' / 18')+
    motorPanel(s,win,'lift')+motorPanel(s,win,'truck')+shippingTeam(s,win)+
    group(link('Zur Belegschaft','crew'),button('Verkehr','overlay:Verkehr'),link('Auftragsbuch','order'))
}
