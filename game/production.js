'use strict'

// The same two foundations keep their workers, wear and upgrades across orders.
// Cans need matching halves. These products pass through the stations in sequence.
const pairedDies=['Bodenpresse','Deckelpresse']
const finishing={
  1:{names:['Abkantbank','Nietbank'],tools:['fold','rivet'],item:'Kastenschalen',done:'Vernietet',
    intro:'Die Abkantbank formt die Schalen. An der Nietbank kommen Griffe und Scharniere dran.'},
  9:{names:['Besäumsäge','Bündelstation'],tools:['trim','bundle'],item:'Besäumte Bretter',done:'Gebündelt',
    intro:'Die Gattersäge schneidet Stämme auf. Die Besäumsäge begradigt die Kanten. Dann werden die Bretter gebündelt.'},
  10:{names:['Holzzuschnitt','Möbelmontage'],tools:['plane','assemble'],item:'Möbelzuschnitte',done:'Montiert'},
  15:{names:['Profilwalze','Richtbank'],tools:['steel','straighten'],item:'Walzprofile',done:'Gerichtet'},
  16:{names:['Stoffschau','Wickelmaschine'],tools:['inspect','roll'],item:'Geprüfte Bahnen',done:'Gewickelt',
    intro:'Vom Webstuhl geht die Bahn zur Stoffschau. Nur geprüfter Stoff wird zu Ballen gewickelt.'},
  17:{names:['Stoffzuschnitt','Nähplatz'],tools:['inspect','sew'],item:'Nähteile',done:'Genäht'}
}

// The deed fixes the two original stations. A model change can never change their type.
const founderValues={fold:150,rivet:110,trim:105,bundle:70,inspect:90,roll:105}
function founderEquipment(s,i) {
  const line=finishing[s.foundingProduct]
  const operation=line?.tools[i]
  return {kind:operation||['dieBase','dieLid'][i],name:(line?.names||pairedDies)[i],operation,
    w:2,d:2,cost:founderValues[operation]??buildables.press[1]}
}
function registeredTool(o) {
  return !!departments[o.type]||o.type==='press'||o.type==='bench'||o.type?.startsWith('finish-')
}
function commissionAsset(s,o) {
  o.assetId=++s.assetSerial
  o.age??=s.month
  return o
}
function retireAsset(s,o,proceeds) {
  if(!o.assetId) return
  const sales=s.retiredEquipment??=[]
  sales.push({assetId:o.assetId,kind:o.kind||o.type,age:o.age,month:s.month,proceeds})
  if(sales.length>64) sales.shift()
}
function fitStations(s) {
  s.assetSerial=0
  for(const [i,p] of s.presses.entries()) {
    Object.assign(p,founderEquipment(s,i))
    commissionAsset(s,p)
  }
}

// Earlier saves counted matched pairs and unpaired halves. Each already paid for one blank.
function restoreSerial(a,b) {
  const complete=Math.min(a.buffer,b.buffer)
  a.buffer=Math.abs(a.buffer-b.buffer)
  b.buffer=complete
  if(b.made>a.made) [a.made,b.made]=[b.made,a.made]
}
function restoreStations(s) {
  const [a,b]=s.presses
  if(finishing[s.foundingProduct]&&!a.operation) restoreSerial(a,b)
  for(const [i,p] of s.presses.entries()) Object.assign(p,founderEquipment(s,i))
}

// A station's metalwork belongs to the machine. A job only selects which equipment to use.
function usesFoundingLine(s,id=s.product) {
  return productionRecipe(s.foundingProduct??0).family===productionRecipe(id)?.family
}
const additionalLines=[]
function finishingLine(s,id=s.product) {
  if(usesFoundingLine(s,id)) return finishing[s.foundingProduct]
  const recipe=productionRecipe(id)
  if(!recipe||recipe.paired) return
  if(finishing[id]) return finishing[id]
  return additionalLines[id]??={names:[finishFamilies[recipe.family].name,products[id].name],item:products[id].material,done:products[id].name}
}
function activeStations(s) {
  return s.finishRun?.steps||s.presses
}
function activeFinisher(s) {
  const id=s.finishRun?.assetId
  return id?s.objects.find(o=>o.assetId===id):null
}
function equipmentRequired(s,id=s.product) {
  if(usesFoundingLine(s,id)) return s.presses.some(p=>p.removed)
  return !(s.finishRun?.legacy&&s.job?.product===id)&&!installedFinish(s,id)
}

// A cell has independent work in progress at its two posts but just one motor and maintenance bill.
function finishingRun(s,legacy=false) {
  const product=s.product
  const {family,operations,paired}=productionRecipe(product)
  const name=finishFamilies[family].name
  const steps=operations.map(({key},i)=>({
    name:name+' '+(i+1),operation:paired?undefined:key,phase:0,buffer:0,made:0,
    speed:1,health:100,state:legacy?'Läuft':'Fehlt · '+name
  }))
  return {product,steps,legacy}
}

// A retained tool fits repeat orders immediately, even after another line used the hall.
function prepareTool(s,machine) {
  const last=machine.tooling??(machine===s.presses[0]?s.foundingProduct??0:undefined)
  if(last===s.product||s.setup?.product===s.product) return
  if(last!==undefined) {
    const duration=productionRecipe(s.product).setup
    s.setup={product:s.product,duration,remaining:duration}
  } else machine.tooling=s.product
}

// Changing or moving a machine invalidates its access points. Rebind the job without resetting its bins.
function bindFinisher(s) {
  const run=s.finishRun
  if(!run||run.legacy) return
  const machine=installedFinish(s)
  const spots=finishSpots(s,machine)
  if(machine) {
    run.assetId=machine.assetId
    prepareTool(s,machine)
  } else {
    delete run.assetId
    delete s.setup
  }
  run.pickup=spots[2]
  for(const [i,p] of run.steps.entries()) {
    p.access=spots[i]
    if(machine) {
      p.x=machine.x
      p.y=machine.y
      p.health=machine.health
      p.state=machine.buildUntil>s.time?'Umbau':'Wartet auf Personal'
    }
  }
  run.revision=s.revision
  delete mapOf(s).queues
  delete s.nextPlan
}

function startStations(s,changed) {
  delete s.setup
  delete s.finishRun
  resetCartPickups(s)
  if(usesFoundingLine(s)) {
    prepareTool(s,s.presses[0])
    for(const p of s.presses) {
      p.made=0
      if(changed) p.phase=0
    }
  } else {
    s.finishRun=finishingRun(s,!!s.job.legacyFinish)
    bindFinisher(s)
    for(const p of s.presses) if(!p.removed&&!p.service) p.state='Kein Auftrag'
  }
  if(changed) {
    if(s.lines.length||s.workers.some(w=>w.assignment)) s.revision++
    delete s.nextPlan
    delete s.nextCheck
    delete mapOf(s).queues
  }
}

function cartStock(s) {
  const [a,b]=activeStations(s)
  return b.operation?b.buffer:Math.min(a.buffer,b.buffer)
}

// A rack is a physical extension of a queue. Its contents are already in the material balance.
const rackSize=12
const rackReach=4
const partCapacity=36
const jitTech=17
const stages={
  feed:{name:'Fertigung',stock:'Rohlinge',at:[3,5],base:24,lead:12},
  cart:{name:'Teilewagen',outputName:'Fertigung',stock:'Pressenteile',at:[4,5],base:6,lead:0},
  pack:{name:'Packtisch',outputName:'Teilewagen',stock:'Unverpackt',at:[7,6],base:8,lead:6},
  lift:{name:'Stapler',outputName:'Packtisch',stock:'Versandbereit',at:[9,9],base:24,lead:6}
}
const stageKeys=Object.keys(stages)
const productionModes={push:'Auf Vorrat',half:'Halbvoll',pull:'Auf Abruf',rope:'Engpasstakt',jit:'Just-in-Time'}
function useJit(s) { return (s.productionMode==='jit'||s.justInTime===true)&&hasTech(s,jitTech) }

// Count steps from each open face of the rack. A wall or an occupied tile breaks the connection.
function nearbyQueues(m,o,targets,route) {
  const cells=[[o.x,o.y,[]]],seen=new Set([cell(o.x,o.y)])
  const choices=[]
  for(const [x,y,path] of cells) {
    if(path.length===rackReach) continue
    for(const [a,b] of cardinal) {
      const i=x+a,j=y+b,k=cell(i,j)
      if(!m.costs[k]||seen.has(k)) continue
      seen.add(k)
      const next=[...path,[i,j]]
      cells.push([i,j,next])
      for(const q of targets) if(q.access.includes(k)&&!choices.includes(q)) {
        choices.push(q)
        if(route&&!route.length) route.push(...next)
        if(choices.length===targets.length) return choices
      }
    }
  }
  return choices
}

// A shared handoff is an output for one station and an input for the next.
function rackUsesOutput(q,port) { return !!(q.output||q.outputName&&port==='out') }
function rackMatchesPort(rack,q) { return !rack.port||rackUsesOutput(q,rack.port)===(rack.port==='out') }
function rackPort(rack,queue) { return rack.port||(queue?.output?'out':'in') }

function rackDestination(s,rack,preferred) {
  const options=nearbyQueues(mapOf(s),rack,queueMap(s).targets).filter(q=>rackMatchesPort(rack,q))
  return options.find(q=>q.id===preferred)||(!rack.port&&options.find(q=>!q.output))||options[0]
}

function shopInputQueue(o) {
  return o?.assetId?'in-'+o.assetId:o?.plannedAsset?'in-plan'+o.plannedAsset:undefined
}
function shopInputStock(s,o,reserved=false) {
  const slot=departments[o.type][5]||'blank'
  const load=inputLoad(s,-cell(o.x,o.y),slot)
  return (reserved?load?.qty||0:readyQty(load))+Number(!!o.cuts)
}
function shopInputLimit(s,o) {
  const id=o&&shopInputQueue(o)
  return id&&queueMap(s).queues[id]?bufferLimit(s,id):shopInputBase
}

// Recompute local connections only when the floor plan changes.
function queueMap(s) {
  const m=mapOf(s)
  if(m.queues) return m.queues
  const queues={}
  for(const id of stageKeys) {
    const stage=stages[id]
    queues[id]={...stage,id,access:[cell(...stage.at)],racks:[],limit:stage.base}
  }

  if(finishingLine(s)) {
    queues.feed.stock=products[s.product].material
    queues.cart.stock=products[s.product].name
  }

  // Part stocks are shared by all departments of one type, including after a machine sale.
  for(const [type,info] of Object.entries(departments)) {
    const id='part-'+type
    queues[id]={id,base:partCapacity,limit:partCapacity,name:info[3],stationName:info[0],output:true,racks:[],access:[]}
  }
  for(const o of s.objects) {
    let q=queues['part-'+o.type]
    if(o.type==='bench'&&o.lineId) {
      const id='line-'+o.lineId
      q=queues[id]={id,base:8,limit:8,name:'Linie '+o.lineId+' · Packtisch',outputName:'Linie '+o.lineId+' · Teilewagen',racks:[],access:[]}
    }
    if(!q) continue
    const access=workSpots(m,o,new Set()).map(pos=>cell(...pos))
    q.access.push(...access)
    const id=departments[o.type]&&shopInputQueue(o)
    if(id) queues[id]={id,base:shopInputBase,limit:shopInputBase,name:departments[o.type][0],machine:o,racks:[],access}
  }
  queues.pack.at=deliveryPoint(s)
  queues.pack.access=[cell(...queues.pack.at)]
  queues.cart.at=cartStops(s)[0]
  queues.cart.access=cartStops(s).map(pos=>cell(...pos))

  // Assembly inputs are distinct physical goods even when the same machine receives them.
  const assemblyBase=cartStage(s).units+refillAt
  queues.feed.machine=activeStations(s)[0]
  Object.assign(queues.feed,{to:0,slot:'blank',good:'raw-'+s.product})
  for(const l of [{id:0,product:s.product},...s.lines]) {
    const machine=l.id?lineMachine(s,l.id):queues.feed.machine
    if(!machine) continue
    const access=l.id&&l.points?.[0]?[cell(...l.points[0])]:queues.feed.access
    for(const slot of transportInputs(l.product)) {
      if(!l.id&&slot==='blank') continue
      const id='slot-'+l.id+'-'+slot,good=slot==='blank'?'raw-'+l.product:'part-'+slot
      queues[id]={id,machine,access,to:l.id,slot,good,name:machine.name||buildables[machine.type]?.[0]||stages.feed.name,
        base:assemblyBase,limit:assemblyBase,racks:[]}
    }
  }
  for(const q of Object.values(queues)) {
    if(q.id.startsWith('in-')) {
      const o=q.machine,slot=departments[o.type][5]||'blank'
      Object.assign(q,{to:-cell(o.x,o.y),slot,good:slot==='blank'?'raw-'+shopMaterials[o.type][0]:'part-'+slot})
    }
    q.good??=q.id
  }
  const targets=Object.values(queues).filter(q=>q.access.length),links=new Map()
  const grouped=new Set()
  for(const rack of s.objects) if(rack.type==='buffer') {
    const options=nearbyQueues(m,rack,targets)
    const keys=rack.connections||[rack.station||options.find(q=>rackMatchesPort(rack,q))?.id]
    const assigned=[...new Set(keys.map(key=>queues[key?.split('@')[0]]).filter(q=>q&&(!rack.good||q.good===rack.good)))]
    const connected=assigned.filter(q=>options.includes(q)&&keys.some(key=>rackKeyReachable(s,m,rack,q,key)))
    for(const q of assigned) {
      q.racks.push(rack)
      if(!rack.drain&&connected.includes(q)) q.limit+=rackSize
      if(assigned.length>1||rack.drain) grouped.add(q.id)
    }
    links.set(rack,{options,queue:connected[0],assigned,connected})
  }
  return m.queues={queues,links,targets,grouped}
}

function rackKeyReachable(s,m,rack,q,key) {
  if(!key||key.split('@')[0]!==q.id) return false
  if(!key.includes('@')) return true
  const o=s.objects.find(o=>o.assetId===Number(key.split('@')[1])&&'part-'+o.type===q.id)
  return o&&nearbyQueues(m,rack,[{access:workSpots(m,o,new Set()).map(p=>cell(...p))}]).length>0
}

// Cleared output remains part of its lot until collected. It cannot fill another shelf
// or allow a new stroke above the station's reduced capacity.
function queueExcess(s,q,reserved) {
  return Math.max(0,queueStock(s,q.id,reserved)-q.base)
}
function rackSurplus(s,q,reserved) {
  return queueExcess(s,q,reserved)-(s.rackReturns?.[q.id]||0)
}
function shelfStock(machines) {
  return machines.reduce((sum,o)=>sum+(o.output||0),0)
}

// Parts already collected before a sale are still in the total until the next shop uses them.
function preserveCollectedParts(s) {
  const capacity=partCapacity+count(s,'buffer')*rackSize
  for(const [type,qty] of Object.entries(s.network.parts)) {
    const id='part-'+type
    if(qty-capacity>(s.rackReturns?.[id]||0)) (s.rackReturns??={})[id]=qty-capacity
  }
}
function reconcileRackReturns(s) {
  const {queues}=queueMap(s)
  for(const [id,n] of Object.entries(s.rackReturns)) {
    const q=queues[id]
    let remaining=q&&Math.min(n,queueExcess(s,q))

    // A withdrawal from storage leaves the other machines' physical shelves untouched.
    if(q?.output) remaining=Math.min(remaining,queueStock(s,id)-shelfStock(s.objects.filter(o=>'part-'+o.type===id)))
    if(remaining>0) s.rackReturns[id]=remaining
    else delete s.rackReturns[id]
  }
  if(!Object.keys(s.rackReturns).length) delete s.rackReturns
}

// Place each queue's overflow once, first in dedicated racks, then in shared racks.
function rackShares(s,reserved,sources) {
  const {links}=queueMap(s),loads=new Map(),placed=new Map(),stockByMachine=new Map()
  const ordered=[...links].sort((a,b)=>Number(!!a[0].drain)-Number(!!b[0].drain)||a[1].assigned.length-b[1].assigned.length)
  for(const [rack,{assigned}] of ordered) {
    const amounts=new Map()
    let free=rackSize
    for(const q of assigned) {
      const used=placed.get(q)||0
      const producers=q.output&&rack.connections?s.objects.filter(o=>'part-'+o.type===q.id):null
      const available=producers?shelfStock(producers)-q.base:rackSurplus(s,q,reserved)
      let n=Math.max(0,Math.min(free,available-used))
      if(producers) {
        let placedHere=0
        for(const o of producers) if(rack.connections.includes(q.id+'@'+o.assetId)) {
          const prior=stockByMachine.get(o)||0
          const add=Math.min(n-placedHere,Math.max(0,(o.output||0)-prior))
          if(add&&sources&&!sources.has(rack)) sources.set(rack,o)
          stockByMachine.set(o,prior+add)
          placedHere+=add
        }
        n=placedHere
      }
      amounts.set(q,n)
      placed.set(q,used+n)
      free-=n
    }
    loads.set(rack,amounts)
  }
  return loads
}
// A second producer cannot fill a shelf assigned exclusively to its neighbour.
function outputRoom(s,o) {
  const id='part-'+o.type
  const {queues,links}=queueMap(s),q=queues[id]
  if(!q.racks.some(r=>r.connections)) return true
  const loads=rackShares(s,false)
  let usable=q.base
  for(const rack of q.racks) {
    const link=links.get(rack),open=!rack.drain&&link.connected.includes(q)&&
      (!rack.connections||rack.connections.includes(id+'@'+o.assetId)&&rackKeyReachable(s,mapOf(s),rack,q,id+'@'+o.assetId))
    usable+=open?rackSize:loads.get(rack).get(q)||0
  }
  return (s.network.parts[o.type]||0)<usable
}
function bufferLimit(s,id) {
  const {queues,links,grouped}=queueMap(s),q=queues[id]
  if(!grouped.has(id)) return q.limit
  const loads=rackShares(s,true)
  let limit=q.base
  for(const rack of q.racks) if(!rack.drain&&links.get(rack).connected.includes(q)) {
    limit+=rackSize
    for(const [other,n] of loads.get(rack)) if(other!==q) limit-=n
  }
  return limit
}
function queueStock(s,id,reserved=false) {
  switch(id) {
    case 'feed':return (s.feeder?.qty||0)+(reserved?(inputLoad(s,0,'blank')?.carrying||0)+(s.feeder?.incoming||0):0)
    case 'cart':return finishingLine(s)?cartStock(s):Math.max(...activeStations(s).map(p=>p.buffer))
    case 'pack':return s.waiting
    case 'lift':return s.atLift+s.toLift+sidePalletAtStand(s)+(s.sideDispatch?.stage==='carry'?s.sideDispatch.n:0)
  }
  if(id.startsWith('slot-')) {
    const q=queueMap(s).queues[id],load=inputLoad(s,q.to,q.slot)
    return reserved?load?.qty||0:readyQty(load)
  }
  if(id.startsWith('part-')) return s.network.parts[id.slice(5)]||0
  if(id.startsWith('in-')) {
    const o=queueMap(s).queues[id]?.machine
    return o?shopInputStock(s,o,reserved):0
  }
  const line=s.lines.find(l=>l.id===+id.slice(5))
  return line?line.packed+(line.transit||0):0
}
function rackLoad(s,rack,reserved=false) {
  const {links,grouped}=queueMap(s)
  const link=links.get(rack),q=link?.assigned[0]
  if(q?.output&&rack.connections||link?.assigned.some(item=>grouped.has(item.id))) {
    return [...rackShares(s,reserved).get(rack).values()].reduce((a,b)=>a+b,0)
  }
  const index=q?.racks.indexOf(rack)??-1
  if(index<0) return 0
  const overflow=rackSurplus(s,q,reserved)-index*rackSize
  return Math.min(rackSize,Math.max(0,overflow))
}
function assignRack(s,rack,id) {
  const link=queueMap(s).links.get(rack)
  const q=link?.options.find(q=>q.id===id)
  if(!q||rack.drain||rackLoad(s,rack,true)) return
  delete rack.connections
  delete rack.good
  rack.station=id
  rack.port=rackUsesOutput(q,rack.port)?'out':'in'
  s.revision++
}

// A pick identifies the physical endpoint. Several endpoints may draw on the same recorded queue.
function rackOptions(s,rack,port) {
  const {links,targets}=queueMap(s),m=mapOf(s),picks=[]
  const options=links.get(rack)?.options||nearbyQueues(m,rack,targets)
  const add=(q,key,machine,access)=>{
    const path=[]
    if(!nearbyQueues(m,rack,[{access}],path).length) return
    const peers=machine&&s.objects.filter(o=>o.type===machine.type)
    let name=machine?.name||buildables[machine?.type]?.[0]||q.stationName||q.name
    if(!machine&&rackUsesOutput(q,port)&&q.outputName) name=q.outputName
    picks.push({q,key,machine,name,number:peers?.length>1?peers.indexOf(machine)+1:0,path})
  }
  for(const q of options) {
    if(!rackMatchesPort({port},q)) continue
    if(q.output) {
      for(const o of s.objects) if('part-'+o.type===q.id&&(o.assetId||o.plannedAsset)) {
        const key=q.id+'@'+(o.assetId||'plan'+o.plannedAsset)
        add(q,key,o,workSpots(m,o,new Set()).map(p=>cell(...p)))
      }
    } else add(q,q.id,q.machine,q.access)
  }
  return picks
}
function selectedRackKeys(s,rack,port,picks) {
  if(rack.connections) return rack.connections
  const queue=queueMap(s).links.get(rack)?.queue
  if(!queue||!rackMatchesPort({port},queue)) return []
  return picks.filter(p=>p.q===queue).map(p=>p.key)
}
function changeRack(s,rack,port,key) {
  if(!['in','out'].includes(port)||!s.objects.includes(rack)||rack.type!=='buffer'||rack.drain) return
  const picks=rackOptions(s,rack,port)
  const current=rackPort(rack,queueMap(s).links.get(rack).queue)
  if(!key&&port!==current&&(!picks.length||requestRackDrain(s,rack,port))) return
  const keys=port===current?[...selectedRackKeys(s,rack,port,picks)]:[]
  if(rackLoad(s,rack,true)&&(!key||keys.includes(key)||!keys.length)) return
  if(key) {
    const pick=picks.find(p=>p.key===key)
    if(!pick) return
    const index=keys.indexOf(key)
    if(index>=0) keys.splice(index,1)
    else {
      const first=queueMap(s).queues[keys[0]?.split('@')[0]]
      if(keys.length&&(rack.good||first?.good)!==pick.q.good) return
      keys.push(key)
    }
  }
  setRackConnections(s,rack,port,keys)
}
function setRackConnections(s,rack,port,keys) {
  rack.connections=keys
  rack.port=port
  rack.station=keys[0]?.split('@')[0]
  rack.good=keys.length?(rack.good||queueMap(s).queues[rack.station]?.good):undefined
  s.revision++
}

// Withdraw the extension from all replenishment plans while keeping existing consignments intact.
function requestRackDrain(s,rack,target) {
  if(!rackLoad(s,rack,true)) return false
  if(!rack.drain) {
    rack.drain={target,at:s.time}
    s.revision++
  }
  return true
}
function cancelRackDrain(s,rack) {
  if(!rack?.drain) return
  delete rack.drain
  s.revision++
}

function rackInput(s,q) {
  return q.id==='feed'?s.feeder:inputLoad(s,q.to,q.slot)
}

// Inputs already belong to inventory. Return the reservation and its clock, never a second unit.
function takeRackInput(s,q,dest) {
  const b=rackInput(s,q)
  const store=q.slot==='blank'?'raw:'+b.product+':issued':b.type===null?'kit:'+b.product:null
  const clock=flowInput(s,q.to,q.slot)
  if(dest) flowPut(s,inputMeterKey(s,dest.to,dest.slot),1,clock)
  else if(store) flowPut(s,store,1,{...clock,at:s.time})
  if(!--b.qty&&b!==s.feeder) s.partLoads.splice(s.partLoads.indexOf(b),1)
}

// Clear one place per simulation second. Work in progress stays with its original job, just
// as when a disconnected rack leaves a station over capacity until the next collection.
function advanceRackDrain(s,rack) {
  const d=rack.drain
  while(true) {
    const sources=new Map(),amounts=rackShares(s,true,sources).get(rack)
    if(![...amounts.values()].some(Boolean)) break
    if(motionSeconds(s.time-d.at)<1) return
    d.at+=1/secondsPerDay
    const q=[...amounts.keys()].find(q=>amounts.get(q)&&(!q.slot||readyQty(rackInput(s,q))))
    if(!q) return
    if(q.slot) takeRackInput(s,q)
    else {
      const returns=s.rackReturns??={}
      returns[q.id]=(returns[q.id]||0)+1
    }
    const source=sources.get(rack)||(q.output&&!rack.connections&&s.objects.find(o=>'part-'+o.type===q.id&&o.output))
    if(source) source.output--
    noteRackMovement(s,rack,-1,q.good,source||q.machine)
  }
  if(d.target==='sell') sellBuilding(s,rack)
  else {
    cancelRackDrain(s,rack)
    if(rackOptions(s,rack,d.target).length) setRackConnections(s,rack,d.target,[])
  }
}

// Reassign one delivered unit from shared overflow to a connected, empty working bin.
// Reservations and bought stock keep their original ledger until the actual consuming stroke.
function shareRackInputs(s) {
  const {grouped,links}=queueMap(s)
  if(!grouped.size) return
  for(const [rack,{connected}] of links) {
    if(connected.length<2) continue
    for(const dst of connected) {
      if(!dst.slot||queueStock(s,dst.id)||dst.to===0&&!s.job||
        dst.to>0&&!s.lines.some(l=>l.id===dst.to&&l.remaining)) continue
      const amounts=rackShares(s,false).get(rack)
      const bin=inputLoad(s,dst.to,dst.slot)
      const src=connected.find(q=>{
        if(q===dst||!amounts.get(q)) return false
        const batch=rackInput(s,q)
        if(!readyQty(batch)) return false
        const type=q.id==='feed'?'blank':batch.type
        if(bin&&(bin.type!==type||bin.product!==batch.product)) return false

        // A bought substitute remains its actual product until an eligible assembly line consumes it.
        if(type===null) {
          const recipe=dst.to?s.lines.find(l=>l.id===dst.to)?.product:s.product
          return recipe!=null&&componentFor(recipe,dst.slot)===batch.product
        }
        return type===dst.slot
      })
      if(!src) continue
      const from=src.id==='feed'?null:inputLoad(s,src.to,src.slot)
      const type=from?from.type:'blank',product=from?from.product:s.product
      takeRackInput(s,src,dst)
      if(dst.id==='feed') s.feeder.qty++
      else if(bin) bin.qty++
      else (s.partLoads??=[]).push({to:dst.to,type,product,qty:1,...(dst.slot!==type?{slot:dst.slot}:{})})
      noteRackMovement(s,rack,-1,dst.good,dst.machine)
    }
  }
}

// Keep movements on the rack across changes of commodity or attached machine.
function noteRackMovement(s,rack,n,good,machine) {
  const at=problemSecond(s.time),events=rack.movements??=[]
  const name=machine?.type||''
  const actor=machine?.assetId||0
  while(events.length&&events[0][0]<at-reviewSeconds) events.shift()
  const matching=events.findLast(e=>e[0]===at&&Math.sign(e[1])===Math.sign(n)&&e[2]===good&&e[3]===name&&e[4]===actor)
  if(matching) matching[1]+=n
  else events.push([at,n,good,name,actor])
}
function rackSnapshot(s) {
  if(!s.objects.some(o=>o.type==='buffer')) return
  const amounts=rackShares(s,false),outputs=new Map()
  for(const o of s.objects) if(departments[o.type]) outputs.set(o,o.output||0)
  return {amounts,outputs}
}
function recordRackChanges(s,before,after) {
  if(!before||!after) return
  for(const [rack,amounts] of after.amounts) for(const [q,n] of amounts) {
    const old=before.amounts.get(rack)
    if(!old) continue
    const entry=[...old].find(([prior])=>prior.id===q.id)
    if(!entry) continue
    let delta=n-entry[1]
    if(!delta) continue
    if(q.output) for(const [o,qty] of after.outputs) {
      if('part-'+o.type!==q.id) continue
      const diff=qty-(before.outputs.get(o)??qty)
      if(!diff||Math.sign(diff)!==Math.sign(delta)) continue
      const change=Math.sign(delta)*Math.min(Math.abs(diff),Math.abs(delta))
      noteRackMovement(s,rack,change,q.good,o)
      delta-=change
    }
    if(delta) noteRackMovement(s,rack,delta,q.good,delta<0?q.machine:undefined)
  }
}

// A train or a works truck unloads directly. A supplier's lorry needs the receiving clerk.
function supplyIssue(s,id=s.product) {
  if(availableInputs(s,id)>0) return s.posts[5]===null?'Lager · unbesetzt':'Nachschub aus dem Lager fehlt'
  if(inbound(s,0,id)) return ''
  if(s.posts[8]===null) return 'Anlieferung · unbesetzt'
  if(supplierQuantity(s,id)||s.receipt?.product===id) return ''
  if(s.embargo===s.vendor) return 'Lieferant gesperrt'
  if(!storage(s).free) return 'Zu wenig Lagerplatz'
  if(!s.available[id]) return 'Liefermenge zu klein'
  return s.money<blankCost(s,id,1)?'Zu wenig Geld':'Rohmaterial fehlt'
}

// The gauge follows the first physical stop. Advice can continue to the next actionable one.
function pressStop(s,p,i) {
  if(p.made>=s.job.qty) return
  if(p.buildUntil>s.time) return p.name+' · Umbau'
  if(p.removed||p.health<=0||p.service) return p.name+' · '+(p.removed?'verkauft':p.service?'Wartung':'defekt')
  if(s.posts[i]===null) {
    const {status}=operatorSlot(s,p)
    return p.name+' · '+(status==='Unbesetzt'?'unbesetzt':status)
  }
  if(dockMissing(s,s.product)) return 'Baudock fehlt'
  if(s.fumes>90) return 'Abgase'
  if(p.state==='Wartet auf Personal') {
    const {status}=operatorSlot(s,p)
    if(status) return p.name+' · '+status
  }
  if(p.state==='Wartet auf Lager'&&!employee(s,5)) return 'Lager · unbesetzt'
  if(p.state==='Wartet auf freien Weg'||p.state.startsWith('Fehlt · ')||p.state==='Zulieferer wartet auf Geld') return p.state
}
function* productionStops(s) {
  if(!s.job) return
  if(s.incident||s.strike) yield ['feed',s.incident?.kind||'Streik']
  const transfer=blockedTransfer(s)
  if(transfer) yield transfer
  for(const [i,p] of activeStations(s).entries()) {
    const reason=pressStop(s,p,i)
    if(reason) yield ['feed',reason]
  }
  if(!s.feeder.qty&&activeStations(s).some(p=>p.made<s.job.qty&&(p.state==='Material fehlt'||p.state==='Wartet auf Lager'))) {
    const issue=supplyIssue(s)
    if(issue) yield ['feed',issue]
  }
}
function stoppage(s) {
  return productionStops(s).next().value||null
}

// Count observed restrictions of this product once per stage and second. Deliveries,
// repairs and staff absences belong in the fault list, not in the production rhythm.
const paceHistory=new WeakMap()
function monthlyRestriction(s) {
  const h=s.problemHistory
  if(!s.job||!h?.scenes?.length) return
  const cached=paceHistory.get(h)
  if(cached?.tick===h.tick&&cached.product===s.product) return cached.result
  const times={},until={}
  for(const scene of h.scenes) {
    if(!sceneIncludes(scene,0)||scene.product!==s.product||!['busy','overload','door','pace','out','road'].includes(scene.cause)) continue
    const id=scene.id.startsWith('press:')?'feed':scene.id
    if(!stageKeys.includes(id)) continue
    const start=Math.max(h.tick-reviewSeconds+1,scene.start,(until[id]??-1)+1)
    if(start>scene.end) continue
    times[id]=(times[id]||0)+scene.end-start+1
    until[id]=scene.end
  }

  // A single short handover is insufficient evidence to replace the live estimate.
  let stage
  for(const id of stageKeys) if(times[id]>(times[stage]??5)) stage=id
  const result=stage&&{stage,seconds:times[stage],observed:Math.min(reviewSeconds,h.tick)}
  paceHistory.set(h,{tick:h.tick,product:s.product,result})
  return result
}

function monthlyPace(s) {
  return monthlyRestriction(s)?.stage
}

function paceSetter(s) {
  return s.paceStation||monthlyPace(s)||s.constraint||'feed'
}

// Drum-buffer-rope: each withdrawal at the paced step releases the next blank.
// Count all upstream work, including loads in transit, but never block the matching half of a pair.
function upstreamWork(s,id) {
  if(id==='feed') return queueStock(s,'feed')
  const waiting=queueStock(s,'cart')+(finishingLine(s)?activeStations(s)[0].buffer:0)
  if(id==='cart') return waiting
  if(id==='pack') return waiting+mainTransit(s)+s.waiting
  const made=Math.max(...activeStations(s).map(p=>p.made))
  return made+(s.runout?.qty||0)-loadedMain(s)-s.lift.load
}
// The order point is independent of the installed limit. Keep a complete pickup possible.
function reserveTarget(limit,base,size,min) {
  if(size==='small') return Math.min(limit,Math.max(min,Math.ceil(base/2)))
  if(size==='normal') return Math.min(base,limit)
  if(size==='large') return limit
  return Math.min(limit,base)
}

function lineReserve(s,l,size=l.reserveSize) {
  const capacity=bufferLimit(s,'line-'+l.id)
  return reserveTarget(capacity,8,size,4)
}

function releaseLimit(s,id,size=s.reserveSize) {
  const base={feed:12,cart:6,pack:8,lift:12}[id]
  const capacity=bufferLimit(s,id)
  const target=useJit(s)?Math.ceil(base/2):base
  if(!size) return stages[id].lead+target+capacity-stages[id].base
  return stages[id].lead+reserveTarget(capacity,target,size,id==='cart'&&useJit(s)?3:id==='lift'?6:4)
}
function holdRelease(s) {
  if(!s.job) return false
  if(s.productionMode!=='jit'&&(s.productionMode!=='rope'||s.drum)) return releaseHeld(s,null)
  const id=paceSetter(s)
  return id!=='feed'&&upstreamWork(s,id)>=releaseLimit(s,id)
}

// When the presses set the pace, regulate the feeder. They must always be free to consume its stock.
function feederTarget(s,size=s.reserveSize) {
  const capacity=bufferLimit(s,'feed')
  if(s.productionMode==='rope'&&s.drum==='feed') {
    const rate=mainCapacity(s).feed/MONTH
    return Math.min(capacity,Math.max(1,Math.ceil(rate*((pacingDays[size]||2)+1))))
  }
  if(s.productionMode==='rope'&&size&&paceSetter(s)==='feed') {
    return reserveTarget(capacity,12,size,4)
  }
  return useJit(s)?Math.min(capacity,releaseLimit(s,'feed',size)):capacity
}

// A rack may make two size labels equivalent. Keep exactly one visible choice for each real target.
function reserveOptions(s,line) {
  const stage=line?'line-'+line.id:paceSetter(s)
  const current=(line||s).reserveSize
  const target=size=>line?lineReserve(s,line,size):stage==='feed'?feederTarget(s,size):releaseLimit(s,stage,size)-stages[stage].lead
  const goal=target(current)
  const options=new Map()
  for(const size of ['small','normal','large','']) {
    const n=target(size)
    if(!options.has(n)||size==='normal') options.set(n,size)
  }
  return {stage,goal,options:[...options].sort(([a],[b])=>a-b)}
}

// A pull order replaces consumed stock in small lots, allowing for the selected supplier's lead time.
const jitRefill=6
function purchaseTrigger(s,id=s.product) {
  const reserve=bufferLimit(s,'feed')-stages.feed.base
  const lead=supplierLeadDays(s,id)
  const rate=stockForecast(s,id).rate
  return Math.max([12,9,6][s.vendor],Math.ceil(rate*lead)+1)+reserve
}
function purchaseLot(s,id,needed,onHand=s.stock[id]) {
  if(!useJit(s)) return needed
  const trigger=purchaseTrigger(s,id)
  const stock=onHand+inbound(s,0,id)+supplierQuantity(s,id)
  return stock>trigger?0:Math.min(needed,trigger+jitRefill-stock)
}
function partsTarget(s,type) {
  const limit=bufferLimit(s,'part-'+type)
  if(!useJit(s)) return limit

  // Net off finished subassemblies before asking their suppliers for another batch.
  const demand={},kits={},blanks={}
  const request=(id,n,to)=>{
    for(const part of partLists[id]) {
      const source=componentFor(id,part)
      const b=inputLoad(s,to,part)
      let needed=Math.max(0,n-(b?.type===null?b.qty:0))
      if(substitutesRaw(id,part)) {
        const paid=blanks[id]??unassigned(s,'blank',id,s.stock[id])+inbound(s,0,id)+supplierQuantity(s,id)
        const covered=Math.min(needed,paid)
        blanks[id]=paid-covered
        needed-=covered
      }
      const available=kits[source]??freeKits(s,source)
      const used=Math.min(needed,available)
      kits[source]=available-used
      demand[part]=(demand[part]||0)+needed-used
    }
  }
  if(s.job) request(s.product,s.job.qty-Math.max(...activeStations(s).map(p=>p.made)),0)
  for(const l of s.lines) request(l.product,lineRawNeed(l),l.id)
  const required=k=>{
    let n=demand[k]||0
    for(const child in departments) if(departments[child][5]===k)
      n+=Math.max(0,required(child)-(s.network.parts[child]||0))
    return n
  }
  return Math.min(required(type),4+limit-partCapacity)
}

// Smooth actual running time, independent of production speed, over twelve game days.
function sampleUsage(machine,working,dt) {
  sampleOccupancy(machine,working?1:0,dt)
}
function sampleOccupancy(machine,share,dt) {
  const elapsed=Math.min(12,(machine.observed||0)+dt)
  machine.observed=elapsed
  machine.usage=(machine.usage||0)+(share-(machine.usage||0))*dt/elapsed
}
function utilization(o) { return Math.round((o.usage||0)*100) }
function sampleProduction(s,dt) {
  const gauge=s.gauge??={pack:{},lift:{},cart:{}}
  if(s.finishRun) for(const p of s.presses) sampleUsage(p,false,dt)
  for(const p of activeStations(s)) sampleUsage(p,!p.removed&&p.state==='Läuft'&&!p.service,dt)
  const open=s.job&&!s.incident&&!s.strike

  // Two carts with one working are at half capacity. Ignore trips for other lines.
  const driver=employee(s,2)
  let carts=0,moving=0
  for(const w of mapOf(s).handlers||[]) {
    if(cartLine(w)!==0||w!==driver&&!personalCart(w)) continue
    carts++
    if(personalCart(w)?w.handoff||!atStation(w.agent):s.cart.next||s.cart.handoff) moving++
  }
  sampleOccupancy(gauge.cart,open&&carts?moving/carts:0,dt)
  const packing=open&&s.waiting&&s.packSpeed>0&&canPack(s)
  sampleUsage(gauge.pack,packing,dt)
  for(let i=1;i<=2;i++) {
    const table=s.fittings[i]
    sampleUsage(table,packing&&!(table.buildUntil>s.time)&&atWork(employee(s,i+2),'pack'),dt)
  }
  sampleUsage(gauge.lift,open&&s.lift.progress&&!s.lift.blocked&&loadingStaff(s),dt)
  if(s.time<(s.measureAt||0)) return
  s.measureAt=s.time+1
  const fault=stoppage(s)
  s.constraint=fault?.[0]||stageKeys.reduce((a,b)=>stageUsage(s,a)>=stageUsage(s,b)?a:b)
}
function stageUsage(s,id) {
  if(id==='feed') return Math.max(...activeStations(s).map(utilization))
  return utilization(s.gauge?.[id]||{})
}
// The packing tables hold one carton delivery. The forklift apron has two pallet bays.
function canPack(s) { return s.packed-s.atLift-s.toLift<18 }

// A blocked walk, a break, a delivery or a conversation is never counted as lack of work.
const idleTasks={
  care:['Wartet die Maschine','Jeden Tropfen Öl trage ich persönlich ins Wartungsbuch ein.'],
  wipe:['Putzt den Arbeitsplatz','Noch einmal drüber und man kann sich in der Werkbank rasieren.'],
  read:['Liest das Tageblatt','Ich prüfe die Auftragslage. Hinten, gleich neben dem Kreuzworträtsel.'],
  doze:['Nickt ein','Ich habe die Augen zu, damit ich den nächsten Auftrag besser höre.'],
  cot:['Schläft auf dem Feldbett','Das Bett ist geliehen. Die Matratze gehört schon zum Anlagevermögen.']
}
function hasWork(s,w,machine) {
  const a=w.agent
  if(evacuation(s)||!w.onDuty) return true
  if(a?.partTo!=null) return true
  if(w.lineId===0&&w.station===2) return !!(driverLoad(s,w)||w.pickup)
  if(!w.lineId&&w.post===2) return !!(s.cart.next||s.cart.load||s.cart.stopped)
  if(w.post===7) return loadingMode(s)!=='direct'&&!!(s.lift.progress||s.lift.load||s.atLift>=6)
  if(!atStation(a)||a.cargo||['smoke','talk','cartons','fetch','unload','supply','assist'].includes(a.activity)) return true
  if(machine) return machine.service>0||machine.state==='Läuft'||machine.status==='Läuft'
  if(w.lineId) {
    const l=s.lines.find(line=>line.id===w.lineId)
    return w.station===1?l.packed>0:!!(driverLoad(s,w)||l.parts>=4)
  }
  switch(a.activity) {
    case 'receive':return !!s.purchase
    case 'collect':return s.packed>s.atLift||s.sideDispatch?.stage==='collect'
    case 'pack':return s.waiting>0&&canPack(s)
    case 'work':return w.post!==5
    case 'idle':return false
    default:return true
  }
}

// Old equipment starts with settled dust. Cleaning is independent of mechanical condition.
function machineGrime(o) {
  return o.grime??Math.max(0,1-o.health/100)
}
function cleanWorkplace(o,active,wiping) {
  const change=wiping?-.08:active?.004:0
  o.grime=Math.max(0,Math.min(1,machineGrime(o)+change))
}

// Preserve the assigned post and cargo. A new task takes priority over every idle pose.
function updateDowntime(s,m) {
  const tools=new Map()
  for(const o of s.objects) {
    if(o.operator!==undefined) tools.set(o.operator,o)
    if(o.type!=='bench'&&o.lineId) {
      const line=s.lines.find(l=>l.id===o.lineId)
      if(line?.crew[0]!=null) tools.set(line.crew[0],o)
    }
  }
  for(const w of m.roster) {
    const machine=w.post===0||w.post===1?(s.finishRun?activeFinisher(s):s.presses[w.post]):tools.get(w.serial)
    const line=machine?.lineId&&s.lines.find(l=>l.id===machine.lineId)
    const busy=hasWork(s,w,line||machine)
    if(machine&&!machine.removed) {
      const active=(line?.state||machine.state||machine.status)==='Läuft'
      cleanWorkplace(machine,active,w.pastime==='wipe'&&!busy)
    }
    if(busy) {
      delete w.idleSince
      delete w.pastime
      continue
    }
    w.idleSince??=s.time
    const age=s.time-w.idleSince
    const lag=w.serial%4
    const care=machine&&!machine.removed&&machine.health>0&&machine.health<100
    const prior=w.pastime
    w.pastime=age<3?'':age<7&&care?'care':age<11+lag?'wipe':age<20+lag?'read':age<32+2*lag?'doze':'cot'

    // Oil prevents a little wear once per stop. It cannot revive a failed machine.
    if(prior==='care'&&w.pastime==='wipe'&&care) machine.health=Math.min(100,machine.health+.6)
  }
}
function activityName(w) {
  return idleTasks[w.pastime]?.[0]||w.agent?.task||''
}
