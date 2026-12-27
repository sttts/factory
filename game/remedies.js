'use strict'

// Reuse legal construction quotes. A recommendation never occupies a tile or touches the ledger.
const remedySites=new WeakMap()
const harborSite={kind:'harbor'}

// Compare the complete circuit on an unoccupied floor. Conversations and passing workers are temporary.
function rackTrips(d,q) {
  const s={...d,chatting:false}
  if(q) {
    // The planner can relocate access points. Keep its undo history and the running order untouched.
    s.presses=d.presses.map(p=>({...p}))
    s.fittings=d.fittings.map(o=>({...o}))
    assignWorkplaces(s,q)
    if(s.finishRun) {
      s.finishRun=structuredClone(s.finishRun)
      bindFinisher(s)
    }
    const rack=q.added[0]
    if(queueMap(s).links.get(rack)?.queue?.id!==rack.station) return
  }

  // The main trolley returns to the first pickup, visiting a second one for separate halves.
  const stops=[...cartStops(s),deliveryPoint(s)]
  const trips=stops.map((to,i)=>{
    const from=stops.at(i-1)
    if(cell(...from)===cell(...to)) return 0
    return route(s,from,to).length||Infinity
  })

  // Each side line has its own pickup and drop. Its drivers can use the whole walkable floor.
  const m=mapOf(s),reserved=new Set(stationPoints(s).map(point=>cell(...point)))
  for(const l of s.lines) {
    const [,,from,to]=lineWorkplaces(m,lineMachine(s,l.id),lineBench(s,l.id),reserved)
    if(!from||!to) return
    trips.push(cartPath(m,from,to)?.length,cartPath(m,to,from)?.length)
  }
  if(trips.every(Number.isFinite)) return trips
}

function remedySite(s,type,station,point) {
  const [a,b]=point.map(Math.floor)
  let cache=remedySites.get(s)
  if(cache?.revision!==s.revision) {
    cache={revision:s.revision,places:new Map()}
    remedySites.set(s,cache)
  }
  const key=[type,station,a,b,type==='buffer'?cartStops(s):''].join()
  if(cache.places.has(key)) return cache.places.get(key)
  const choices=[]
  if(type==='press') {
    const {x,y}=s.presses[station]
    choices.push({kind:'replace',i:station,x,y})
  } else if(type==='door') {
    for(const y of doors) choices.push({kind:'door',x:wallX,y})
  } else if(type==='crane') {
    for(const o of s.objects) if(o.type==='dock') choices.push({kind:'add',x:o.x,y:o.y+1})
  } else {
    const bottom=devices[type]||type==='gen'?15:10
    for(let x=0;x<13;x++) for(let y=hallBack(s);y<bottom;y++) {
      if(type==='bench'&&!closeToTable(s,{x,y})) continue
      choices.push({kind:'add',x,y})
    }
  }

  // Check nearest sites first, trying the short edge across the aisle if needed.
  const distance=({x,y})=>Math.abs(a-x)+Math.abs(b-y)
  choices.sort((x,y)=>distance(x)-distance(y))
  const draft=newRemodel(s)
  const site=draft.draft
  const before=type==='buffer'?rackTrips(s):null
  let best=null,detour=Infinity
  for(const choice of choices) for(const rot of type==='bench'||devices[type]?[0,1]:[0]) {
    const {x,y}=choice
    if(choice.kind==='add') {
      const o=footprint(type,x,y,rot)
      if(buildingIssue(site,o)) continue
      if(type==='bench') o.relief=true
      if(type==='buffer') {
        if(rackDestination(s,o,station)?.id!==station) continue
        o.station=station
      }
      choice.cells=[o]
    }
    if(editRemodel(draft,choice)) continue
    const q=reviewRemodel(draft)
    const after=!q.issue&&type==='buffer'?rackTrips(draft.draft,q):[]
    undoRemodel(draft)
    if(q.issue||!after) continue

    // Prefer the nearest site with no extra steps. A shorter return cannot hide a longer loaded trip.
    const extra=after.reduce((n,length,i)=>n+Math.max(0,length-(before?.[i]??0)),0)
    if(extra>=detour) continue
    best={...choice,duration:q.duration}
    detour=extra
    if(!extra) {
      cache.places.set(key,best)
      return best
    }
  }
  cache.places.set(key,best)
  return best
}

// Extra capacity is useful only until the next station or the remaining order becomes binding.
function packingGain(s,cause,extra,cart=cause.capacity.cart) {
  if(!s.job) return 0
  const {feed,pack,lift}=cause.capacity
  const demand=Math.max(0,s.job.qty-s.packed-s.delivered-s.lift.load)
  const limit=Math.min(feed,lift,demand)
  const before=Math.min(limit,cause.capacity.cart,pack)
  return Math.floor(Math.max(0,Math.min(limit,cart,pack+extra)-before))
}

// A conveyor speeds up unloading and wrapping together, up to the next constraint.
function conveyorGain(s,capacity) {
  if(conveyorRate(s)>1) return 0
  const cart=mainCartRate(s,s.product,forecastLine(s,s.product),cartUnloadDays(s,{belt:conveyorBoost}))
  return packingGain(s,{capacity},capacity.pack*(conveyorBoost-1),cart)
}

function packingProposal(s,cause,rows) {
  const helpers=reservePackers(s)
  const installed=s.objects.filter(reliefTable).length
  const staffed=helpers.length>installed
  const vacant=!employee(s,3)||!employee(s,4)
  const base=.72*MONTH*conveyorRate(s)*(hasTech(s,16)?1.25:1)
  const worker=staffProposal(s,rows,'Verpackung',vacant)
  worker.gain=packingGain(s,cause,base*(vacant||helpers.length<installed?1:helpers.length<2?.45:0))

  // A helper already contributes 45 percent without a table. Only the difference is new capacity.
  const belt=conveyorRate(s)>1
  const tech=devices.conveyor[2]
  rows.push({key:'bench',build:'bench',note:staffed?'Eine Aushilfe packt am eigenen Tisch.':'Eine freie Packkraft wird zusätzlich gebraucht.',
    blocked:installed>=2?'Beide Hilfsplätze sind eingerichtet.':'',gain:staffed?packingGain(s,cause,base*.55):0})
  rows.push({key:'conveyor',build:'conveyor',note:'30 % schneller abladen und verpacken',
    tech:!hasTech(s,tech)?tech:undefined,blocked:belt?'Bereits eingebaut':'',gain:conveyorGain(s,cause.capacity)})
  if(vacant||!worker.blocked&&worker.key==='assign') return
  const upgrade=rows.filter(o=>o.gain>0&&o.build&&!o.blocked&&o.tech===undefined&&s.money>=buildables[o.build][1])
    .sort((a,b)=>b.gain-a.gain)[0]
  if(upgrade) upgrade.preferred=true
}

// Never pull a driver from a moving vehicle or take the last worker from an active process.
function staffProposal(s,rows,job,vacant=true) {
  const free=w=>canAssignJob(w,job)&&w.post<0&&w.onDuty&&w.lineId==null&&!w.department&&
    !(w.job==='Verpackung'&&mapOf(s).relief?.has(w.serial))&&
    !w.sick&&!w.notice&&!(w.job==='Forschung'&&s.research)&&
    !(w.job==='Instandhaltung'&&s.presses.some(p=>p.service))
  const packing=job==='Verpackung'
  const table=packing&&[3,4].find(post=>!employee(s,post)&&!(s.fittings[post-2].buildUntil>s.time))
  const allowed=table&&s.waiting>0&&canPack(s)&&s.job&&s.job.qty>packedOnLine(s,s.job)
  const stars=w=>practiceLevel(w,jobPractice(s,w,'Verpackung'))
  const available=packing?(allowed?s.workers.filter(w=>free(w)&&stars(w)>0).sort((a,b)=>stars(b)-stars(a))[0]:null):
    s.workers.find(free)
  const second=vacant&&job!=='Verpackung'&&employee(s,3)&&employee(s,4)
  const worker=available||(second&&!second.notice&&canAssignJob(second,job)?second:null)
  const assign={key:'assign',person:worker,job,blocked:worker?'':'Keine freie Kraft',
    note:available?'Die Reserve hat keinen festen Arbeitsplatz.':worker?'Ein Packplatz bleibt frei.':''}
  if(packing&&available) {
    assign.table=table
    assign.stars=stars(available)
    assign.note='Packtisch '+(table-2)+' · '+'★'.repeat(assign.stars)
    assign.preferred=true
  }
  if(!available&&worker) assign.sacrifice=Math.ceil(stageCapacity(s,s.product).pack/2)
  rows.push(assign)
  const applicant=s.applicants.find(w=>w.job===job)
  const hire={key:'hire',person:applicant,job,blocked:s.workers.length>=staffLimit(s)?'Kein Platz im Werk.':'',
    note:'Der Lohn fällt auch in ruhigen Monaten an.'}
  if(applicant) {
    hire.monthly=monthlyWage(s,applicant)
    rows.push(hire)
  } else rows.push({key:'advert',job,blocked:s.jobAds?.includes(job)?'Stelle ausgeschrieben':hire.blocked,
    note:'Bewerbungen kommen frühestens im nächsten Monat.'})
  return worker?assign:rows.at(-1)
}

// The first truck may cover every signed order even before the warehouse has stock.
function deliveryNote(stock,incoming,missing) {
  if(!stock.qty||stock.cover===null) return missing?'Ein Teil ist unterwegs. Für den Rest fehlt noch Material.':
    'Auf die Entladung warten. Kein zweiter Einkauf nötig.'
  if(incoming.left>stock.cover) return 'Bis zur Ankunft reicht der Vorrat nicht.'
  return missing?'Die Lieferung kommt rechtzeitig. Für den Rest fehlt noch Material.':
    'Die bestätigte Lieferung reicht. Kein zweiter Einkauf nötig.'
}

function materialProposals(s,cause,rows) {
  const id=cause.product
  const stock=stockForecast(s,id)
  const {cover,missing,planned}=purchaseWindow(s,stock)
  const incoming=cause.incoming||nextSupply(s,id)
  const free=storage(s).free
  if(!employee(s,8)) staffProposal(s,rows,'Anlieferung')
  else if(!employee(s,5)) staffProposal(s,rows,'Lager')
  if(incoming) rows.push({key:'watch',arrival:incoming.left,note:deliveryNote(stock,incoming,missing)})
  else if(s.receipt?.product===id) rows.push({key:'watch',note:'Material einlagern'})
  else if(s.purchase) rows.push({key:'watch',note:'Die Rampe ist noch für eine andere Lieferung reserviert.'})

  // Only a shortfall on running lines justifies another purchase from this problem.
  const shortfall=missing-planned
  if(shortfall<=0||s.purchase||s.receipt?.product===id) return
  if(!free) {
    rows.push({key:'store',build:'store',note:'Zusätzliche Lagerfläche bindet Kapital.'})
    return
  }

  // Cover this lot only. Choose the cheapest timely truck, then the fastest affordable fallback.
  const dock=activeDock(s,'Eingang')
  const amount=comparisonLot(s,id,shortfall,shortfall)
  if(!amount&&useJit(s)&&!purchaseLot(s,id,shortfall)) return
  const choices=vendors.map((name,vendor)=>{
    const cost=blankCost(s,id,amount,100,vendor)
    const arrival=motionSeconds(deliveryDays(vendor,dock))
    const late=arrival>(cover??0)
    const blocked=s.embargo===vendor?'Lieferant gesperrt':!s.available[id]?'Liefermenge zu klein':!amount||cost>s.money?'Zu wenig Geld':''
    return {key:'buy'+vendor,vendor,name,cost,amount,arrival,late,blocked,rate:blankRate(s,id,vendor),
      note:late?'Bis zur Ankunft reicht der Vorrat nicht.':'Lieferung vor dem letzten Rohling.'}
  })
  choices.sort((a,b)=>!!a.blocked-!!b.blocked||a.late-b.late||(a.late?a.arrival-b.arrival:a.rate-b.rate))
  if(incoming&&choices[0].arrival<incoming.left&&!choices[0].blocked) choices[0].preferred=true
  rows.push(...choices)
}

// A single handoff is normal. Require a day's worth of full readings at this station's current limit.
function bufferPressure(s,cause,station,limit) {
  if(s.floorLog?.at!==problemSecond(s.time)) return false
  const product=cause.part?null:station==='cart'?s.product:dispatchLot(s)?.product
  const stock=observedStock(s,station,product)
  if(!stock||stock.samples.filter(n=>n>=limit).length<secondsPerDay) return false

  // A shared supplier can run out after being unable to build ahead for several orders.
  if(cause.part) return !freeParts(s,cause.part)&&partsTarget(s,cause.part)>=limit&&cause.demand?.needed>limit
  if(station==='cart') return !s.runout&&cartStock(s)>=limit&&activeStations(s).some(p=>p.state==='Ausgabe voll')
  if(queueStock(s,station)<limit) return false
  if(station==='pack') return mainTransit(s)>0
  return station==='lift'&&s.packed>limit
}

function bufferProposals(s,cause,rows) {
  const station=cause.part?'part-'+cause.part:cause.target?.lineId?'line-'+cause.target.lineId:cause.stage
  const {links,queues}=queueMap(s)
  if(!queues[station]||!bufferPressure(s,cause,station,queues[station].limit)) return
  const note='Der Puffer nimmt zwölf Teile auf. Der Maschinentakt bleibt gleich.'
  for(const [rack,{options,queue}] of links) {
    if(queue?.id===station||rack.buildUntil>s.time||rackLoad(s,rack)||!options.some(q=>q.id===station)) continue
    rows.push({key:'reuse',rack,station,from:queue?.name,note})
    break
  }
  rows.push({key:'buffer',station,build:'buffer',note})
}

function remedyOffers(s,cause) {
  if(!cause||s.lost) return []
  const {kind,stage,target,part}=cause
  const rows=[]
  if(target==='plant') {
    if(s.incident) rows.push({key:'respond',cost:s.incident.cost,note:'Die Produktion ruht bis zur Reparatur.'})
    else rows.push({key:'union',note:'Streik'})
  } else if(kind==='power') {
    rows.push({key:'power',note:'Die Maschine braucht eine freie Bedienung.'})
  } else if(target?.removed&&s.presses.includes(target)) {
    rows.push({key:'replace',build:'press',drive:target,monthly:0,note:'Die Ersatzpresse läuft erst nach dem Einbau.'})
  } else if(kind==='wear'||kind==='repair') {
    const drive=target?.lineId?s.lines.find(l=>l.id===target.lineId):target
    if(drive&&typeof drive==='object') rows.push({key:'service',drive,cost:SERVICE_COST,blocked:serviceIssue(s,drive),
      note:part||isFinisher(target?.type)?'Maschine auf 100 % instand setzen.':'Während der Wartung ruht die Presse.'})
  } else if(kind==='road'||kind==='traffic') {
    if(!part) rows.push({key:'door',build:'door',note:'Ein zweiter Durchgang entlastet den Teilewagen.'})
    rows.push({key:'route',note:'Am Hindernis den Weg anpassen. Kosten laut Bauplan.'})
    if(!part&&s.talks) rows.push({key:'stagger',note:'Versetzte Pausen halten den Durchgang frei.'})
  } else if(cause.reason==='Baudock fehlt') {
    if(!s.skills.includes(14)) rows.push({key:'shipbuilding',note:'Das Baudock ermöglicht Schiffbau.'})
    else rows.push({key:'harbor',build:'harbor',cost:dockCost,note:'Das Baudock ermöglicht Schiffbau.'})
  } else if(cause.reason==='Abgase') {
    rows.push({key:'exhaust',note:'Absaugung und Schornstein gemeinsam planen.'})
  } else if(part) {
    if(target?.stopped) rows.push({key:'power',note:'Die Maschine braucht eine freie Bedienung.'})
    if(substitutesRaw(cause.product,part)) materialProposals(s,cause,rows)
    else if(!s.network.buyParts) rows.push({key:'parts',perUnit:purchasePrice(s,cause.product,part),
      note:'Der Zukauf gilt für alle fehlenden Komponenten.'})

    // Compare another staffed machine with local storage. Neither increases the upstream supply.
    const demand=cause.demand
    if(demand?.orders.length>1&&demand.staffed) {
      rows.push({key:'capacity',build:part,rate:Math.round(demand.capacity/demand.staffed),
        note:'Gleiche Besetzung vorausgesetzt. Personal und Nachschub werden zusätzlich gebraucht.'})
      bufferProposals(s,cause,rows)
    }
  } else if(kind==='delivery'||kind==='material') materialProposals(s,cause,rows)
  else if(stage==='pack'&&!target?.lineId) packingProposal(s,cause,rows)
  else if(stage==='cart'&&kind==='busy') staffProposal(s,rows,'Transport',false)
  else if(kind==='staff'||kind==='overload') {
    const line=target?.lineId&&s.lines.find(l=>l.id===target.lineId)
    const job=line?missingLineJob(line)||'Fertigung':stage==='lift'&&!employee(s,6)?'Versand':
      ['lift','cart'].includes(stage)?'Transport':!employee(s,8)?'Anlieferung':!employee(s,5)?'Lager':'Fertigung'
    staffProposal(s,rows,job)
  }
  if(['busy','overload','out'].includes(kind)) {
    if(!target?.lineId&&stage!=='feed'&&stageKeys.includes(stage)) rows.push({key:'rope',station:stage,
      preferred:stage==='pack'&&!packingGain(s,cause,1)&&!!employee(s,3)&&!!employee(s,4),
      blocked:s.productionMode==='rope'&&paceSetter(s)===stage?'Bereits aktiv':'',
      note:'Weniger Umlaufbestand. Engere Freigabe erhöht den Durchsatz nicht.'})
    if(bufferChoice(s,cause)) rows.push({key:'route',note:'Weg des Teilewagens verkürzen.'})
    if(!cause.line||cause.part) bufferProposals(s,cause,rows)
  }

  // Use current construction and energy prices. A disabled option must explain its prerequisite.
  for(const o of rows) {
    o.cost??=o.build?o.build==='door'?DOOR_COST:buildables[o.build][1]:0
    o.monthly??=o.build?costOfEnergy({...s,objects:s.objects.concat({type:o.build})})-costOfEnergy(s):0
    if((o.build||o.key==='route')&&s.remodel) o.blocked='Umbau'
    if(!o.blocked&&o.cost>s.money) o.blocked='Zu wenig Geld'
    if(o.build&&o.tech===undefined&&!o.blocked) {
      const point=o.build==='buffer'?queueMap(s).queues[o.station].at:cause.point
      const station=o.key==='replace'?s.presses.indexOf(o.drive):o.station
      o.site=o.build==='harbor'?harborSite:remedySite(s,o.build,station,point||cause.point||stages[stage].at)
      if(!o.site) o.blocked='Kein Platz im Werk.'
    }
  }
  const best=rows.find(o=>o.preferred&&!o.blocked)??rows.find(o=>!o.blocked&&o.tech===undefined)
  return best?[best,...rows.filter(o=>o!==best)]:rows
}

// Keep immediate fixes ahead of hardware. Compare only actions available for this live constraint.
function bottleneckUpgrade(s,stage,cause,offers) {
  if(cause&&cause.kind!=='busy') return
  const option=throughputUpgrade(s,stage)
  if(!option||!cause) return option
  const alternatives=offers||remedyOffers(s,cause)
  if(alternatives.some(o=>!o.blocked&&o.tech===undefined&&o.gain>=option.q.gain)) return
  return option
}

// A ticket belongs to a single live company and job. Rebuild the offer before every commitment.
const remedyTickets=new WeakMap()
let remedySerial=0
function sameRemedy(a,b) {
  return ['key','cost','monthly','drive','person','job','table','stars','rack','station','amount','rate','late','arrival','perUnit','tech','blocked','site']
    .every(field=>a[field]===b[field])
}
function remedyTicket(s,cause,item) {
  let menu=remedyTickets.get(s)
  if(!menu||menu.id!==cause.id||menu.job!==s.job||menu.revision!==s.revision||menu.target!==cause.target) {
    menu={id:cause.id,job:s.job,revision:s.revision,target:cause.target,items:new Map()}
    remedyTickets.set(s,menu)
  }
  const old=menu.items.get(item.key)
  if(old&&sameRemedy(old.item,item)) return old
  const ticket={menu,item,serial:++remedySerial}
  menu.items.set(item.key,ticket)
  return ticket
}
function checkedRemedy(s,cause,ticket) {
  if(!ticket||!cause||s.lost) return
  const {menu,item}=ticket
  if(remedyTickets.get(s)!==menu||menu.items.get(item.key)!==ticket||s.job!==menu.job||s.revision!==menu.revision||
    cause.id!==menu.id||cause.target!==menu.target||item.blocked||item.tech!==undefined) return
  const now=remedyOffers(s,cause).find(o=>o.key===item.key)
  if(now&&sameRemedy(item,now)) return now
}

// The same maintenance rule serves the object sheet and the selected problem.
function careMachine(s,machine) {
  if(!s.objects.includes(machine)||machine.health>=99||s.money<SERVICE_COST||s.lost) return false
  machine.grime=machineGrime(machine)
  machine.repairedAt=s.time
  machine.health=100
  book(s,-SERVICE_COST,'Wartung · '+buildables[machine.type][0],'service',equipmentPoint(machine))
  return true
}
function enactRemedy(s,cause,ticket) {
  const item=checkedRemedy(s,cause,ticket)
  if(!item||item.build) return false
  const {key,person,job,drive,rack,station,vendor}=item
  if(vendor!==undefined) {
    const saved=s.vendor
    chooseVendor(s,vendor)
    const bought=orderMaterials(s,item.amount,cause.product)
    s.vendor=saved
    if(!bought) return false
  } else switch(key) {
    case 'assign':
      if(item.table) {
        const trial={workers:s.workers.map(w=>({...w,job:w===person?job:w.job}))}
        assignPosts(trial)
        if(trial.posts[item.table]!==person.serial||s.posts.some((n,i)=>n!=null&&trial.posts[i]!==n)) return false
      }
      if(!assignJob(s,person,job)) return false
      roster(s,mapOf(s))
      break
    case 'hire':
      hire(s,s.applicants.indexOf(person))
      if(!s.workers.includes(person)) return false
      roster(s,mapOf(s))
      break
    case 'advert':
      advertiseJob(s,job)
      if(!s.jobAds?.includes(job)) return false
      break
    case 'service':
      if(!s.presses.includes(drive)&&!s.lines.includes(drive)&&!s.objects.includes(drive)) return false
      if(departments[drive.type]) {
        if(!careMachine(s,drive)) return false
      } else {
        service(s,drive)
        if(!drive.service) return false
      }
      break
    case 'rope':
      s.productionMode='rope'
      s.paceStation=station
      break
    case 'reuse':
      assignRack(s,rack,station)
      if(rack.station!==station) return false
      break
    case 'stagger': sharedBreaks(s,false);break
    case 'parts': s.network.buyParts=true;break
    case 'power':
      if(!s.objects.includes(cause.target)) return false
      cause.target.stopped=false
      s.revision++
      roster(s,mapOf(s))
      break
    case 'respond':
      respondToIncident(s)
      if(s.incident) return false
      break
    default: return false
  }
  ticket.menu.items.delete(key)
  return true
}
