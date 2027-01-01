'use strict'

// Process numbers are permanent, including when a later process comes after a product.
const improvements={
  9:['Rollenbahnen',1952,125,2,0,'Förderbänder am Packtisch'],
  10:['Hebetechnik',1957,205,3,9,'Portalkran über der Rollenbahn'],
  11:['Werkzeugbau',1962,360,4,3,'Ersatzteillager und schnellere Wartung'],
  12:['Tourenplanung',1970,540,5,10,'1 M weniger pro Fahrt'],
  13:['Prüfstand',1976,760,5,11,'Automatische Qualitätsprüfung'],
  14:['Leitstand',1986,1300,7,12,'15 % schnellerer Werkstransport'],
  15:['Feinmechanik',1998,1800,8,13,'20 % schnellere Vorfertigung'],
  16:['Robotik',2012,3200,10,14,'25 % mehr Leistung am Packtisch'],
  17:['Just-in-Time',1990,1250,5,14,'Kleine Lose nach Verbrauch'],
  [railTech]:['Gleisanschluss',1960,480,4,10,'Güterbahnhof'],
  [hydraulicTech]:['Hydraulik',1958,220,3,9,'Hydraulikantrieb zum Nachrüsten']
}

// Research, actual trips, estimates and the illustrated project cards share these values.
const cartStages=[
  {name:'Handwagen',units:12,speed:100,count:1},
  {id:73,name:'Handhubwagen',year:1957,cost:150,months:2,units:14,speed:115,count:1,effect:'Schneller umschlagen'},
  {id:74,name:'Elektrohubwagen',year:1965,cost:310,months:3,units:16,speed:150,count:1,effect:'Elektrischer Fahrantrieb'},
  {id:75,name:'Elektrokarren',year:1975,cost:570,months:4,units:20,speed:180,count:1,effect:'Größere Ladefläche'},
  {id:76,name:'Elektroschlepper',year:1988,cost:1050,months:5,units:24,speed:210,count:1,effect:'Anhänger für Sammelfahrten'},
  {id:77,name:'Fahrerlose Wagen',year:2005,cost:2150,months:7,units:12,speed:240,count:3,effect:'Halten Kreuzungen frei'},
  {id:78,name:'Vernetzte Wagen',year:2015,cost:3400,months:9,units:12,speed:300,count:6,effect:'Gemeinsame Durchfahrt'},
  {id:79,name:'Schwarmsteuerung',year:2025,cost:5000,months:10,units:12,speed:400,count:12,effect:'Weichen Staus frühzeitig aus'}
]
for(const [i,t] of cartStages.entries()) {
  t.art=i
  t.sets=t.units/2
  t.handling=i?1.15:1
  if(i) improvements[t.id]=[t.name,t.year,t.cost,t.months,cartStages[i-1].id??0,t.effect]
}
const cartProjects=new Map(cartStages.slice(1).map(stage=>[stage.id,stage]))
function cartStage(s) {
  const known=s.network?.upgrades
  if(Array.isArray(known)) for(let i=cartStages.length-1;i>0;i--) if(known.includes(cartStages[i].id)) return cartStages[i]
  return cartStages[0]
}

// Larger loads already in transit or on shelves may finish after automation takes over.
function cartLimit(s) {
  const stage=cartStage(s)
  return stage.count>1?cartStages[4]:stage
}

const processTechIds=Object.keys(improvements).map(Number)
const techniques=Object.assign([],improvements)
for(const [id,project] of research.entries()) techniques[productTech(id)]=project
const dependencies={3:[2,1],8:[7,3],16:[14,6],[hydraulicTech]:[9,productTech(21)]}
for(const [i,p] of products.entries()) if(p.parents) dependencies[productTech(i)]=p.parents.map(productTech)
dependencies[productTech(35)].push(railTech)

function requirements(id) {
  if(id===0) return []
  return dependencies[id]||[techniques[id][4]]
}

// A debut opens the normal lab window. Five years later the design is public knowledge.
const diffusionYears=5
function standardYear(id) {
  return techniques[id][1]+diffusionYears
}
const lastStandardYear=techniques.reduce((last,_,id)=>Math.max(last,standardYear(id)),0)

function standardTechnology(s,id) {
  return year(s)>=standardYear(id)
}

// The same public date appears in the lab, on the market and at the machine.
function standardLabel(s,id) {
  return (standardTechnology(s,id)?'Standard seit ':'Kostenlos ab ')+standardYear(id)
}

function standardsIn(yr) {
  const ids=[]
  for(let id=1;id<techniques.length;id++) if(standardYear(id)===yr) ids.push(id)
  return ids
}
function grantTechnology(s,id) {
  if(hasTech(s,id)) return false
  const product=techProduct(id)
  if(product===null) {
    s.network.upgrades.push(id)
    if(cartProjects.has(id)) {
      for(const product of measuredProducts(s)) resetProductPace(s,product)
      for(const l of s.lines) resetThroughput(s,{lineId:l.id})
      s.revision++
    }
  } else s.skills.push(product)
  return true
}

// Also catch up old companies. Paid experiments keep their remaining work and patent opportunity.
function adoptStandards(s) {
  const added=[]
  for(let id=0;id<techniques.length;id++) {
    if(standardTechnology(s,id)&&grantTechnology(s,id)) added.push(id)
  }

  // Also retire unfiled shop-floor drafts when a design goes public, including on reload.
  for(const [key,c] of Object.entries(s.patents?.cases||{})) {
    if(publicPatentDraft(s,key,c)) delete s.patents.cases[key]
  }
  return added
}

// Only a real release can add an invitation to the existing lab notice. Old-save catch-up stays silent.
function noteMachineUnlocks(s,discovery,added) {
  const targets=[]
  let paid=false,free=false
  for(const o of machineAssets(s)) {
    const q=retrofitQuote(s,o,true)
    if(!q||q.missing.length||q.status==='working') continue
    const research=q.requirements.includes(discovery)
    const standard=q.requirements.some(id=>added.includes(id))
    if(!research&&!standard) continue
    const tech=q.requirements.find(id=>added.includes(id)&&standardYear(id)===year(s))
    if(tech!=null&&workshopUses(s,o)) fileBrief(s,'standard',{tech,machine:q.key,part:q.next,amount:q.price})
    targets.push(q.key+'-'+q.stage)
    paid||=research
    free||=standard
  }
  if(!targets.length) return

  // Keep the offer on the standards card when both sources unlock equipment on the same day.
  const prior=s.noticeBoard.findLast(n=>n.retrofits)?.retrofits
  const note=s.noticeBoard.findLast(n=>n.panel==='lab'&&(n.key==='standards')===free)
  note.retrofits={targets,free,project:paid?discovery:null,alternate:!prior?.alternate}
}

// Sold machines may still be named on a card. Their old serial numbers must never target replacements.
function validMachineOffer(s,n) {
  const offer=n.retrofits
  if(n.panel!=='lab'||n.level!=='success'||!offer||!Array.isArray(offer.targets)||!offer.targets.length||
    typeof offer.alternate!=='boolean'||offer.free!==(n.key==='standards')) return false
  if(offer.project===null?!offer.free:!Number.isInteger(offer.project)||!techniques[offer.project]||!hasTech(s,offer.project)) return false
  const max=Math.max(...Object.values(retrofitSeries).map(path=>path.length))
  const seen=new Set()
  for(const entry of offer.targets) {
    if(typeof entry!=='string'||!/^\w+-[1-9]\d*$/.test(entry)) return false
    const [key,stage]=entry.split('-')
    if(seen.has(key)||!validMachineKey(s,key)||+stage>=max) return false
    seen.add(key)
  }
  return true
}

// Do not sell a project that would arrive no earlier than the public design.
function waitForStandard(s,id) {
  const left=releaseMonth(standardYear(id))-s.month
  return left<=techniques[id][3]&&left<=labDuration(s,id)
}

function techIssue(s,id) {
  if(hasTech(s,id)) return 'Serienreif'
  if(s.research?.id===id) return 'In Arbeit'
  if(waitForStandard(s,id)) return standardLabel(s,id)
  const missing=requirements(id).filter(k=>!hasTech(s,k)).map(k=>techniques[k][0])
  if(missing.length) return 'Braucht '+missing.join(' und ')
  const when=researchYear(s,id)
  if(year(s)<when) return 'Ab '+when
  if(s.research) return 'Labor belegt'
  const {cost}=researchQuote(s,id)
  if(s.money<cost) return 'Es fehlen '+mark(cost-s.money)
  return ''
}

// Walk the same prerequisite graph as learn(). Shared branches appear just once.
function researchPath(s,goal) {
  const missing=new Set()
  function visit(id) {
    if(hasTech(s,id)||missing.has(id)) return
    for(const parent of requirements(id)) visit(parent)
    missing.add(id)
  }
  visit(goal)

  // Each project debuts at or after its parents. Keep the prerequisite order for ties.
  const steps=[...missing].sort((a,b)=>techniques[a][1]-techniques[b][1])
  const next=missing.has(s.research?.id)?s.research.id:steps.find(id=>!techIssue(s,id))??steps[0]
  return {steps,next}
}

// Parts come from the upstream department or the supplier's consignment stock.
const departments={
  stamp:['Stanzerei',95,0,'Gehäuse',.08],
  join:['Schweißerei',145,1,'Schweißrahmen',.12,'stamp'],
  coat:['Lackiererei',220,2,'Lackhülsen',.24,'stamp'],
  mould:['Spritzguss',300,3,'Kunststoffgriffe',.42],
  turn:['Dreherei',380,4,'Rotoren',.68],
  wire:['Elektromontage',470,4,'Antriebe',.55,'turn'],
  circuit:['Platinenwerk',650,5,'Steuerplatinen',1.25],
  optics:['Messlabor',850,6,'Messköpfe',1.65,'circuit'],
  sensor:['Sensorik',1280,7,'Sensormodule',2.4,'optics'],
  recover:['Aufbereitung',1600,8,'Rezyklat',3.3]
}
for(const [type,[name,cost,skill,...rest]] of Object.entries(machines)) departments[type]=[name,cost,productTech(skill),...rest]

// Raw material ID in the shared warehouse, followed by usable cuts per commercial unit.
// The historic unit rate includes both the raw share at list price and processing.
const shopMaterials={
  stamp:[1,40],mould:[3,15],turn:[15,10],circuit:[40,20],recover:[8,20],
  saw:[9,10],loom:[16,10],steel:[15,10],rubber:[19,10],wing:[13,40],
  cell:[52,20],glass:[27,10],print:[56,50],solar:[49,20],pulp:[25,10]
}
function cutValue(o) {
  if(!o.cuts) return 0
  const [id,units]=shopMaterials[o.type]
  return bankAmount(o.cuts*products[id].cost/units)
}
function shopFee(type) {
  const feed=shopMaterials[type],rate=departments[type][4]
  return feed?bankAmount(rate-products[feed[0]].cost/feed[1]):rate
}

const partLists=[[],['join'],['coat'],['mould','stamp'],['wire','stamp'],['circuit','mould'],['optics'],['sensor'],['recover','circuit'],...products.slice(classicCount).map(p=>p.parts)]
const toolChains=products.map((p,id)=>plantTools(id))

const ingredients=products.map((p,id)=>partLists[id].map(type=>componentFor(id,type)).filter(n=>n!==null))
const downstream=products.map((p,id)=>ingredients.flatMap((list,i)=>list.includes(id)?[i]:[]))
const devices={
  ...ecoAssets,
  transformer:['Transformator',145,0,'Erweitert den Netzanschluss um 100 kW.'],
  conveyor:['Förderband',75,9,'Bis zu zwei Felder vom Packtisch entfernt. 30 % schneller abladen und verpacken.'],
  crane:['Portalkran',450,10,'Eine zweite Versandkraft lädt bis zu 12 Stück in 1,8 Sekunden direkt von der Rollenbahn auf den Lkw.'],
  spares:['Ersatzteillager',180,11,'Ein Lager verkürzt jede laufende Wartung.'],
  control:['Qualitätsprüfung',310,13,'Erkannte Fehler vermeiden Ausschuss beim Schnelllauf.']
}

function materialRate(type) {
  const d=departments[type]
  return d[4]+(d[5]?materialRate(d[5]):0)
}
function missingParts(s,id,to) {
  return partLists[id].filter(type=>!substitutesRaw(id,type)&&!inputLoad(s,to,type)&&!freeKits(s,componentFor(id,type))&&!freeParts(s,type))
}
function partsCost(s,id,to) {
  return Math.round(missingParts(s,id,to).reduce((sum,type)=>sum+purchasePrice(s,id,type),0)*100)/100
}
function dockMissing(s,id) {
  return products[id].sector==='sea'&&!hasDock(s)
}
function processBlock(s,p,needsStock,id,to) {
  if(dockMissing(s,id)) return {status:'Baudock fehlt'}
  if(!id||!needsStock||p.made!==undefined&&(!s.job||p.made>=s.job.qty)) return

  // Wait for stock we already own. Only a genuinely missing part may be bought from outside.
  if(to!==undefined) for(const type of partLists[id]) {
    const b=inputLoad(s,to,type)
    if(b?!readyQty(b):freeKits(s,componentFor(id,type))||freeParts(s,type)) return {type,status:partWait(s,to,type)}
  }
  const cost=partsCost(s,id,to)
  if(!cost) return
  const type=missingParts(s,id,to).find(type=>!s.network.buyParts||!suppliedParts(s,type))
  if(!type) {
    if(s.money>=cost) return
    return {status:'Zulieferer wartet auf Geld'}
  }
  const status=s.network.buyParts&&unloadingPart(s,type)?'Material einlagern':
    s.network.buyParts&&pendingPart(s,type)?'Wartet auf Lieferung':'Fehlt · '+recipeInputName(id,type)
  return {type,status}
}
function processIssue(s,p,needsStock,id=s.product,to) {
  return processBlock(s,p,needsStock,id,to)?.status||''
}
function processReady(s,p,needsStock,id=s.product,to) {
  const issue=processIssue(s,p,needsStock,id,to)
  if(issue) p.state=issue
  return !issue
}

// Both the main line and an extra line withdraw physical stock at the first stroke only.
function consumeBlank(s,id,to) {
  takeSiteStock(s,0,id,1,id)
  s.stock[id]--
  if(to) useLoad(s,inputLoad(s,to,'blank'))
  else s.feeder.qty--
}
function consumeInputs(s,id,station,to) {
  flowAssembly(s,id,to,station)
  if(needsBlank(s,id,to)) consumeBlank(s,id,to)
  consumeParts(s,id,station,to)
}
function consumeParts(s,id=s.product,press=s.presses[0],to) {
  const water=waterCost(s.water.current,year(s))
  recordWaste(s,id,1)
  const fee=partsCost(s,id,to)
  consumeOrderInput(s,id,to,fee,waterCost(s.water.current,year(s))-water)
  if(!id) return
  if(fee) {
    for(const type of missingParts(s,id,to)) {
      s.network.supplied[type]--
      countMeter(s,(to||0)+':'+id+':buy:'+type)
    }
    book(s,-fee,'Zulieferteile · '+products[id].name,'material',equipmentPoint(press))
  }
  for(const type of partLists[id]) {
    const load=inputLoad(s,to,type)
    if(load) {
      if(load.type===null) countMeter(s,(to||0)+':'+id+':kit:'+type)
      useLoad(s,load)
    }
    else if(to===undefined) {
      const source=componentFor(id,type)
      if(freeKits(s,source)) s.components[source]--
      else if(freeParts(s,type)) {
        s.network.parts[type]--
        const shop=s.objects.find(o=>o.type===type&&o.output)
        if(shop) shop.output--
      }
    }
  }
}

function departmentWorker(s,w) {
  return shiftTrade(w)!=='Transport'&&!w.lineId&&coversWorkshop(s,w)&&!['Forschung','Instandhaltung'].includes(w.job)
}
function assignDepartments(s,m) {
  const machines=s.objects.filter(o=>departments[o.type])
  if(!s.partLoads) restorePartShelves(s,machines)
  s.departments=machines.length
  const protect=m.absent?.length||m.roster.some(w=>w.lastStation!=null)
  for(const w of s.workers) delete w.department
  if(!machines.length) return
  const pool=s.workers.filter(w=>w.onDuty&&w.post<0&&departmentWorker(s,w)&&(!s.lines.length||department(w)==='Fertigung'))
  const reserved=new Set(stationPoints(s).map(a=>cell(...a)))
  for(const line of s.lines) for(const spot of line.points) if(spot) reserved.add(cell(...spot))
  for(const o of machines) {
    const previous=o.operator
    delete o.operator
    if(o.buildUntil>s.time) continue
    if(o.stopped) {o.status='Ausgeschaltet';continue}
    const spot=workSpots(m,o,reserved)[0]
    if(!spot) {o.status='Zugang fehlt';continue}
    let w
    if(protect) {
      const key=cell(o.x,o.y)
      const absent=m.absent.find(p=>p.lastStation===key)
      w=pool.find(p=>p.lastStation===key)||pool.find(p=>p.serial===previous)||
        pool.find(p=>!p.lastStation&&(!absent||department(p)===department(absent))&&freeForCover(s,p))
      if(w) pool.splice(pool.indexOf(w),1)
    } else w=pool.shift()
    if(!w) {o.status='Personal fehlt';continue}
    reserved.add(cell(...spot))
    w.department={spot,type:o.type,receiver:-cell(o.x,o.y)}
    o.operator=w.serial
    o.status='Bedienung unterwegs'
  }
}
function departmentGoal(s,w) {
  const {spot:[x,y],type}=w.department
  return {x,y,task:departments[type][3]+' fertigen',action:'work',face:-1}
}

// Use the same reason in the window and the simulation, including after a sale while paused.
function departmentStatus(s,o,w,servicing=false) {
  const input=departments[o.type][5]
  if(o.fitting||o.buildUntil>s.time) return 'Umbau'
  if(!servicing&&o.service>0) return 'Wartung'
  if(o.stopped) return 'Ausgeschaltet'
  if(o.operator===undefined) return o.status||'Einrichtung'
  if(w?.agent?.activity==='blockedParts') return 'Wartet auf freien Weg'
  if(w?.agent?.activity==='getParts') return 'Teile abholen'
  if(w?.agent?.activity==='moveParts') return 'Teile unterwegs'
  if(!atWork(w,'work')) return 'Bedienung unterwegs'
  if(s.incident||s.strike||s.fumes>90) return 'Stillstand'
  if((s.network.parts[o.type]||0)>=partsTarget(s,o.type)||!outputRoom(s,o)) return useJit(s)?'Wartet auf Abruf':'Fach voll'
  if(input) {
    const to=-cell(o.x,o.y),bin=inputLoad(s,to,input)
    if(!readyQty(bin)) return bin||freeParts(s,input)?partWait(s,to,input):'Fehlt · '+departments[input][3]
  }
  if(s.money<shopFee(o.type)) return 'Betriebsmittel fehlen'
  if(!input&&!o.cuts) {
    const to=-cell(o.x,o.y),b=inputLoad(s,to,'blank')
    if(!readyQty(b)) return b||freeStock(s,0,shopMaterials[o.type][0])?partWait(s,to,'blank'):'Material fehlt'
  }
  return !servicing&&o.health<=0?'Wartung nötig':'Läuft'
}

function departmentRate(s,o,w) {
  return hardwareRate(s,o)*airPace(s,w)*(.66+w.ability*.12)*(hasTech(s,15)?1.2:1)*patentSpeed(s,'parts',o.type)
}

function runDepartments(s,dt) {
  const parts=s.network.parts
  for(const o of s.objects) {
    if(!departments[o.type]) continue
    if(o.buildUntil>s.time) {o.status='Umbau';continue}
    const w=o.operator===undefined?null:onPost(s,s.workers.find(a=>a.serial===o.operator))

    // Only saleable parts have their own market. Check the same operator, inputs and free shelf as a real stroke.
    const market=componentSource[o.type]
    if(market!==undefined&&(o.service>0||o.health<=0)&&w&&departmentStatus(s,o,w,true)==='Läuft')
      recordMarketStop(s,market,o.service>0?'maintenance':'machine',dt)
    if(o.service>0&&!s.incident&&!s.strike&&servicePending(s,o,dt)) {
      sampleUsage(o,false,dt)
      continue
    }
    const [, , ,name,,input]=departments[o.type]
    o.status=departmentStatus(s,o,w)
    sampleUsage(o,o.status==='Läuft',dt)
    if(o.status==='Läuft') {
      meterBegin(s,meterStation(o),dt)
      flowShopWork(s,o,dt)
      o.progress=(o.progress||0)+dt*departmentRate(s,o,w)
      if(o.progress>=1) {
        const product=techProduct(departments[o.type][2])
        recordWaste(s,product,1,o.type)
        o.worked=true
        o.progress--
        const to=-cell(o.x,o.y)
        flowShop(s,o,to,input)
        if(input) useLoad(s,inputLoad(s,to,input))
        else {
          // Open one delivered unit. Unused cuts stay with this machine across shifts and moves.
          if(!o.cuts) {
            const [material,yieldPerUnit]=shopMaterials[o.type]
            consumeBlank(s,material,to)
            o.cuts=yieldPerUnit
          }
          o.cuts--
        }
        meterEnd(s,meterStation(o))
        countMeter(s,meterStation(o))
        o.output=(o.output||0)+1
        proveModernization(s,o,product)
        recordPatentWork(s,o.type,w)
        parts[o.type]=(parts[o.type]||0)+1
        o.health=Math.max(0,o.health-.12*hardwareWear(s,o)*wearFactor(s,o))
        book(s,-shopFee(o.type),'Vorfertigung · '+name,'parts',equipmentPoint(o))
      }
    }
  }
}

// Placement and assembly decide whether an installed device already helps the process.
function servesProcess(s,o) {
  if(o.type==='conveyor') return conveyorLine(s,o)!=null
  if(o.type==='crane') {
    if(rollerCrane(o)) return true
    const dock=craneDock(s,o)
    return !!dock&&!(dock.buildUntil>s.time)&&dock.x===shippingDock(s)&&(dock.mode==='Versand'||dock.mode==='Beides')
  }
  return true
}
function deviceActive(s,type) {
  return s.objects.some(o=>o.type===type&&!(o.buildUntil>s.time)&&servesProcess(s,o))
}
const conveyorBoost=1.3

// Use the nearest connected bench. The main tables share one receiving buffer.
function conveyorSiteBench(s,o) {
  let distance=Infinity,bench
  const benches=mainTables(s)
  if(s.lines.length) benches.push(...s.objects.filter(b=>b.type==='bench'&&b.lineId))
  for(const b of benches) {
    if(!besidePackingTable(o,b)) continue
    const gap=Math.max(0,b.x-o.x,o.x-b.x-b.w+1)+Math.max(0,b.y-o.y,o.y-b.y-b.d+1)
    if(gap>=distance) continue
    distance=gap
    bench=b
  }
  return bench
}
function conveyorSiteLine(s,o) {
  const bench=conveyorSiteBench(s,o)
  if(bench) return bench.lineId||0
}
function connectConveyor(s,o) {
  const bench=conveyorSiteBench(s,o)
  o.beltBench=bench?.lineId?bench.assetId:undefined
}

// A side belt follows its physical bench when the bench joins a different line.
// Unmarked belts from earlier saves use the shared main-line buffer.
function conveyorLine(s,o) {
  if(!o.beltBench) return closeToTable(s,o)?0:undefined
  const bench=s.objects.find(b=>b.assetId===o.beltBench)
  if(bench?.lineId&&besidePackingTable(o,bench)) return bench.lineId
}

function activeConveyor(s,id=0) {
  return s.objects.find(o=>o.type==='conveyor'&&!(o.buildUntil>s.time)&&conveyorLine(s,o)===id)
}

function conveyorRate(s,id=0) {
  return activeConveyor(s,id)?conveyorBoost:1
}

// Each leading piece occupies one working belt belonging to its packing buffer.
function packingBelt(s,line) {
  return (line?line.packed:s.waiting)&&activeConveyor(s,line?.id)
}

function conveyorLines(s) {
  return new Set(s.objects.filter(o=>o.type==='conveyor'&&!(o.buildUntil>s.time)).map(o=>conveyorLine(s,o)))
}

function resetConveyorPace(s,id) {
  if(id==null) return
  resetThroughput(s,id?{lineId:id}:s.fittings[1])
}

function refreshConveyorPace(s,before) {
  const after=conveyorLines(s)
  for(const id of new Set([...before,...after])) if(before.has(id)!==after.has(id)) resetConveyorPace(s,id)
}

// Both fixed benches share a receiving buffer. Each equipped inlet helps half the load.
function cartUnloadDays(s,{forecast=false,bench,rate,belt=conveyorRate(s)}={}) {
  const inlet=o=>o===bench?rate:o.buildUntil>s.time?1:Math.max(1,hardwareRate(s,o,forecast))
  return .9/(cartStage(s).handling*belt*(inlet(s.fittings[1])+inlet(s.fittings[2]))/2)
}
function liftTripSpeed(s) {
  return (loadingMode(s)==='relay'?1.25:1)*patentSpeed(s,'lift')
}
function cartTravelBoost(s) {
  return cartStage(s).speed/100*(hasTech(s,14)?1.15:1)*patentSpeed(s,'travel')
}
function applyUpgrades(s) {
  s.packSpeed*=conveyorRate(s)
  s.liftSpeed=liftTripSpeed(s)
  s.travel*=cartTravelBoost(s)
  if(hasTech(s,16)) s.packSpeed*=1.25
  applyPatentSpeeds(s)
}

// One catalogue drives construction, saved footprints and the palette.
for(const [key,[name,price]] of Object.entries({...departments,...devices})) {
  buildables[key]=[name,price,key==='crane'?3:2,1]
}
