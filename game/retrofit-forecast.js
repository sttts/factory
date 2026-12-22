'use strict'

// Parallel packing stations add up. The paired tools must each supply one part per unit.
function retrofitLimit(capacity) {
  const [key,rate]=Object.entries(capacity).reduce((a,b)=>a[1]<=b[1]?a:b)
  return {name:stages[key]?.name||key,units:Math.max(0,Math.round(rate*10)/10)}
}
function retrofitEstimate(capacity,stage,current,replacement,other=Infinity,changes={}) {
  const next=stage==='pack'?capacity.pack+replacement-current:Math.min(replacement,other)
  const improved={...capacity,...changes,[stage]:next}
  const before=retrofitLimit(capacity).units
  const {name,units:after}=retrofitLimit(improved)
  return {before,after,gain:Math.round((after-before)*10)/10,nextBottleneck:name,capacity,improved}
}

// Show one real installation. A later stage or a second missing design cannot follow this study alone.
function researchRetrofitPreview(s,id,key) {
  const matches=o=>{
    if(!o||o.worksId||o.fitting) return false
    const next=retrofitPath(s,o)[o.retrofit?.stage||1]
    return next?.requirements.includes(id)&&next.requirements.every(k=>k===id||hasTech(s,k))
  }
  let machine=machineByKey(s,key??s.guideTarget?.machine)
  if(!matches(machine)) {
    if(key!=null) return
    const choices=machineAssets(s).filter(matches)
    machine=choices.find(o=>(o.lineId||s.job&&!s.job.internal)&&workshopUses(s,o)&&!retrofitIssue(s,o))||choices[0]
  }
  if(!machine) return

  // Never substitute the main lot for a side order. The rates come from the very same machine quote.
  const lot=machine.lineId?s.lines.find(l=>l.id===machine.lineId):s.job
  const stage=machine.type==='bench'?'pack':departments[machine.type]?'Vorfertigung':'feed'
  const quote=retrofitQuote(s,machine)
  const preview={machine,quote,stage,product:lot?.product}
  if(!quote.before&&!quote.after) return preview
  const units=n=>Math.round(n*10)/10
  const flow={}
  for(const k of [...stageKeys,'Vorfertigung']) {
    if(quote.capacity[k]!=null) flow[k]={before:units(quote.capacity[k]),after:units(quote.improved[k])}
  }
  return {...preview,flow}
}

// Keep the pinned choice. Compare only the same active lot and the same baseline as its machine window.
function modernizationForecast(s,plan) {
  const {machine,phase}=plan
  if(!['ready','research'].includes(phase)||!machine||machine.worksId||!workshopUses(s,machine)) return
  const lot=machine.lineId?s.lines.find(l=>l.id===machine.lineId):s.job
  if(!lot||lot.internal) return
  const current=plan.quote.before==null?retrofitQuote(s,machine):plan.quote
  if(!current.before||current.reason) return
  const view={product:lot.product,current,funds:careerFunds(s)}
  if(current.gain>0) return view

  // A single obtainable study can unlock the alternative. Never suggest a whole chain as one purchase.
  const options=[]
  for(const other of machineAssets(s)) {
    if(other===machine||other.worksId||other.lineId!==machine.lineId||other.fitting||!workshopUses(s,other)) continue
    const option=workshopUpgrade(s,false,null,other)
    if(!option||option.quote.reason) continue
    const {quote,phase,tech}=option
    if(phase!=='ready'&&(phase!=='research'||quote.missing.length!==1||waitForStandard(s,tech))) continue
    Object.assign(quote,retrofitForecast(s,other,quote))
    if(quote.before===current.before&&quote.gain>0&&quote.payback>0) options.push(option)
  }

  // Put affordable alternatives first, then prefer parts the workshop can already install.
  view.alternative=options.sort((a,b)=>Number(a.cost>view.funds)-Number(b.cost>view.funds)||
    Number(a.phase==='research')-Number(b.phase==='research')||b.quote.gain-a.quote.gain||a.cost-b.cost)[0]
  return view
}

function overheatedPress(s) {
  return s.presses.find((p,i)=>{
    const worker=employee(s,i)
    return worker&&workerAir(s,worker)[1]>=sweatLevel
  })
}

// A quiet floor can still be capacity-limited. Never treat a packer's short absence as a slow table.
function throughputUpgrade(s,observed) {
  if(!s.job||s.job.internal||s.runout||s.strike||s.incident||s.job.product!==s.product||
    !employee(s,3)||!employee(s,4)) return
  const capacity=stageCapacity(s,s.product)
  const stage=stageKeys.reduce((a,b)=>capacity[b]<capacity[a]?b:a)
  if(observed&&stage!==observed||stage==='lift'||stage==='cart'&&lineDrivers(s).length<2) return
  if(stage==='feed'&&overheatedPress(s)) return
  const tools=stage==='feed'?activeMachines(s):stage==='cart'?mainTables(s):
    [...mainTables(s),...s.objects.filter(reliefTable)]

  // Compare whole-line gains after the paired machine, signed orders and material are accounted for.
  let best
  for(const machine of tools) {
    if(!workshopUses(s,machine)) continue
    const q=retrofitQuote(s,machine)
    if(q?.status!=='ready'||!(q.payback>0&&q.score>0&&q.gain>0)) continue
    if(!best||q.gain>best.q.gain||q.gain===best.q.gain&&q.score>best.q.score) best={stage,machine,q}
  }
  return best
}

// Use signed lots, actual stock and staffed stations. Never turn hypothetical market demand into a sale.
function retrofitForecast(s,o,q) {
  if(o.worksId) return branchForecast(s,o,q)
  const side=o.lineId&&s.lines.find(l=>l.id===o.lineId)
  const component=departments[o.type]&&partCommitments(s,o.type)
  const lot=side||s.job
  const pack=o.type==='bench'
  const stage=pack?'pack':'feed'
  const idle=reason=>({before:0,after:0,nextBottleneck:reason})
  if(q.reason||!lot||lot.internal) return idle(q.reason||'Kein Auftrag')
  const id=lot.product
  const remaining=side?side.remaining:lot.qty-packedOnLine(s,lot)
  if(!remaining) return idle('Kein Auftrag')
  const main=!side&&forecastLine(s,id)
  const index=main?main.tools.indexOf(o):-1
  if(!side&&!component&&!pack&&index<0||!side&&pack&&!o.fixture&&!reliefTable(o)) return idle('Kein Auftrag')
  if(s.fumes>90) return idle('Abgase')
  if(side?missingLineJob(side):[0,1,2,6,7].some(i=>!employee(s,i))||!employee(s,5)&&!s.feeder.qty&&needsBlank(s,id,0))
    return idle('Personal')
  if(!side) {
    const block=blockedTransfer(s)
    if(block&&(!pack||block[0]!=='pack')) return idle(block[1])
    if(!pack&&!component&&activeStations(s).some(p=>p.buffer>=bufferLimit(s,'cart'))) return idle('Ausgabe voll')
  }
  const offline=p=>p.removed||p.health<=0||p.service||p.fitting||p.stopped||p.buildUntil>s.time
  if(side?offline(lineMachine(s,side.id)):main.tools.some(offline)||s.cart.stopped||s.lift.blocked) return idle('Stillstand')

  // A truck can replenish running production, but a standstill needs its delivery first.
  const stock=stockForecast(s,id),supplies=incomingSupplies(s,id)
  const available=Math.max(0,remaining-stock.needed)+stock.qty
  if(!available&&supplies.length) return idle('Wartet auf Lieferung')
  const {capacity,steps}=problemRates(s,side,side?null:mainCapacity(s))
  const limits=Object.fromEntries(steps.map(key=>[key,capacity[key]]))
  limits['Nachfrage']=Math.min(remaining,lot.spot?demandFor(s,id):Infinity)
  limits['Material fehlt']=supplies.reduce((n,t)=>t.left<=motionSeconds(MONTH)?n+t.incoming:n,available)
  for(const type of missingParts(s,id,side?.id||0)) {
    if(type!==o.type&&!s.network.buyParts) limits[departments[type][3]]=partCommitments(s,type).capacity
  }
  let current=capacity[stage],other=Infinity,mate
  if(component) {
    const worker=s.workers.find(w=>w.serial===o.operator)
    if(!worker||!component.orders.some(a=>a.lot===lot)) return idle(worker?'Kein Auftrag':'Personal')
    if(o.stopped||o.status?.startsWith('Fehlt · ')) return idle(o.status||'Stillstand')
    current=MONTH*departmentRate(s,o,worker)
    limits['Vorfertigung']=component.capacity
    limits['Nachfrage']=Math.min(limits['Nachfrage'],component.needed)
  } else if(!side&&pack) {
    const live=s.packSpeed!=null
    const weight=packingContribution(s,live,false,o)
    const sum=packingContribution(s,live)
    current=sum?capacity.pack*weight/sum:0
  } else if(!side&&main.tools[0]!==main.tools[1]) {
    current=feedCapacity(s,id,o,index)
    mate=main.tools[1-index]
    other=feedCapacity(s,id,mate,1-index)
  }
  const upgraded=current*q.nextRate/q.rate

  // Upgrading one fixed table changes both wrapping and unloading, but never the travel time.
  const receiving=pack&&o.fixture?{cart:mainCartRate(s,id,main,cartUnloadDays(s,{bench:o,rate:q.nextRate}))}:undefined
  const result=component?
    retrofitEstimate(limits,'Vorfertigung',current,component.capacity+upgraded-current):
    retrofitEstimate(limits,stage,current,upgraded,other,receiving)
  if(mate) {
    const peer=retrofitQuote(s,mate,true)
    if(peer&&['ready','funds'].includes(peer.status)) {
      const both=retrofitEstimate(limits,stage,current,upgraded,other*peer.nextRate/peer.rate)
      if(both.gain>result.gain) Object.assign(result,{pairPrice:q.price+peer.price,pairGain:both.gain,pairKey:peer.key})
    }
  }

  // Existing drives do not change the connected load. Account for lost cycles, upkeep and the next payroll.
  const margin=lot.estimate?(lot.estimate.income-lot.estimate.cost)/lot.qty:
    (lot.price??lot.rate)-products[id].cost-partLists[id].reduce((sum,type)=>sum+materialRate(type),0)
  const during=component?component.capacity-current:pack?capacity.pack-current:0
  const stopped={...limits,[component?'Vorfertigung':stage]:during}
  const lost=Math.max(0,result.before-retrofitLimit(stopped).units)
  const wear=pack?0:component ? .12 : pressWear(side?.speed||o.speed||1)
  const savings=wear*(q.wear-q.nextWear)*result.before*SERVICE_COST/100
  return {...result,local:Math.round(current*10)/10,localAfter:Math.round(upgraded*10)/10,
    ...retrofitReturn(s,q,result.gain,margin,lost,savings)}
}

// The score compares an extra month's contribution to the price and the lost fitting time.
function retrofitReturn(s,q,gain,margin,lost,savings=0) {
  const investment=q.price+lost*q.seconds/motionSeconds(MONTH)*Math.max(0,margin)
  const profit=gain*margin+savings
  const reserve=bankAmount(s.money-investmentReserve(s)-q.price)
  return {reserve,payback:gain>0&&margin>0&&profit>0?investment/profit:null,
    score:reserve<0?Math.min(0,profit/investment):profit/investment}
}

function branchForecast(s,o,q) {
  const p=plantAt(s,o.worksId)
  const site=siteFor(p),base=site.lot*activeHalls(s,p)
  const rate=base*worksPace(p)
  const target=base*worksPace(p,{slot:o.slot,rate:q.nextRate})
  const online=p.open&&!p.shop?.tools.some(t=>t.paused)&&!p.rival?.incident&&!s.strike&&!s.incident
  const staged=stagedWorkshop(p),m=site.material
  const demand=plantDemand(s,p)
  const sale=staged?Math.min(p.nextSales,demand)-p.finished:demand-p.stock[m]
  const local=p.sourceLocal&&!supervision(s,p.id,'buying')?s.available[m]:0
  const supply=staged?p.stock[m]+local+Number(!!p.started):depotSpace(s,p.id)+(m?p.stock[0]:0)
  const limits={feed:online?rate:0,'Nachfrage':Math.max(0,sale),'Material fehlt':supply}
  const result=retrofitEstimate(limits,'feed',rate,online?target:0)
  const margin=staged?s.prices[site.product]-plantUnitFee(site.product)-s.materials[m]:
    s.materials[m]*.88*supplierOutlook(s,m)-supplierUnitCost(m)
  return {...result,local:Math.round(base*q.rate),localAfter:Math.round(base*q.nextRate),
    ...retrofitReturn(s,q,result.gain,margin,result.before)}
}

// Freeze the previous thirty daily buckets at purchase. Start counting again only after handover.
function startHardwareReading(s,o) {
  if(!feedsMainLine(s,o,s.product)) return
  measureLine(s)
  const log=s.lineLog,first=log.days[0]
  const before=log.days.length>MONTH?log.loaded-first.loaded:null
  log.hardware={key:machineKey(o),product:s.product,before}
}
function beginHardwareMonth(s,o) {
  const h=s.lineLog?.hardware
  if(h?.key!==machineKey(o)||h.changed) return
  h.loaded=s.lineLog.loaded
  h.start=s.time
}
function hardwareReadingDay(s,log) {
  const h=log.hardware
  if(!h||h.changed||h.after!=null) return
  if(s.product!==h.product) h.changed=true
  else if(h.start!=null&&s.time>=h.start+MONTH) h.after=log.loaded-h.loaded
}
function validHardwareReading(s) {
  const h=s.lineLog?.hardware
  if(h===undefined) return true
  const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=s.lineLog.loaded
  return !!h&&typeof h.key==='string'&&/^[af][1-9]\d*$/.test(h.key)&&Number.isInteger(h.product)&&!!products[h.product]&&
    (h.before===null||count(h.before))&&(h.changed===undefined||h.changed===true)&&
    (h.start===undefined?h.loaded===undefined&&h.after===undefined:
      Number.isFinite(h.start)&&h.start>=0&&h.start<=s.time&&count(h.loaded)&&(h.after===undefined||count(h.after)))
}
