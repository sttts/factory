'use strict'

// A sample ends at the packing table. Count complete lots of twelve to smooth trolley batches.
function recordThroughput(s) {
  const j=s.job
  const made=s.delivered+s.packed+s.lift.load
  const sample=j.sample??={time:s.time,qty:made}
  if(made-sample.qty<12||s.time<=sample.time) return
  const samples=(s.rates??={})[j.product]??=[]
  samples.push(Math.max(.01,Math.round((made-sample.qty)*MONTH*100/(s.time-sample.time))/100))
  if(samples.length>6) samples.shift()
  j.sample={time:s.time,qty:made}
}

// Two stars match the standard pace of the founding crew.
function packingSkill(w) {
  return w?.ability?1+(w.ability-2)*.05:0
}

// An offer uses its own equipment, even while the floor is busy with an unrelated lot.
function forecastLine(s,id) {
  if(usesFoundingLine(s,id)) return {tools:s.presses}
  const installed=installedFinish(s,id)
  const type=finishType(id)
  const machine=installed||{type,name:buildables[type][0],health:100,speed:1}
  return {tools:[machine,machine],installed}
}

// Share the transport cycle and press speeds between quotations and the shop floor.
function feedCapacity(s,id,p,i,forecast=false) {
  return MONTH*pressAdvance(s,p,!i,1,forecast)*cycleTime(s.product)/cycleTime(id)
}
// Helpers can wrap boxes by hand. Only the extra work done at a relief table benefits from its drive.
function packingContribution(s,live,forecast=false,selected) {
  // A paused remodel can invalidate the walk map before the next shift assigns workers.
  const roster=live&&mapOf(s).roster
  let total=0
  for(let i=1;i<=2;i++) {
    const o=s.fittings[i]
    if(selected&&selected!==o) continue
    const w=employee(s,i+2)
    if(roster&&(o.buildUntil>s.time||!atWork(w,'pack'))) continue
    total+=(roster?airPace(s,w):1)*packingSkill(w)*hardwareRate(s,o,forecast)
  }
  if(selected?.fixture) return total
  let helpers=0,tables=0
  if(roster) {
    const m=mapOf(s)
    for(const w of roster) if(atWork(w,'assist')) {
      helpers++
      const table=m.relief?.get(w.serial),point=table?.spot
      if(point&&(!selected||table.bench===selected)&&point[0]===w.agent.x&&point[1]===w.agent.y)
        tables+=hardwareRate(s,table.bench)
    }
  } else if(s.objects.some(reliefTable)) {
    const assignments=mapOf(s).relief
    helpers=reservePackers(s).length
    for(const {bench} of assignments?.values()||[]) if(!selected||bench===selected) tables+=hardwareRate(s,bench,forecast)
  }
  return total+(selected?0:Math.min(2,helpers)*.45)+tables*.55
}
function tableCapacity(s,o,forecast=false) {
  const skill=packingContribution(s,false,forecast,o)
  return MONTH*.72*skill*(deviceActive(s,'conveyor')?1.3:1)*(hasTech(s,16)?1.25:1)*patentSpeed(s,'pack','bench')
}
function stageCapacity(s,id,line=forecastLine(s,id),forecast=false) {
  const feed=Math.min(...line.tools.map((p,i)=>feedCapacity(s,id,p,i,forecast)))
  const pack=tableCapacity(s,undefined,forecast)
  const pickup=line.installed&&finishSpots(s,line.installed)[2]
  const stops=pickup?[pickup,deliveryPoint(s)]:[...cartStops(s),deliveryPoint(s)]
  let path=0
  for(const [i,[x,y]] of stops.entries()) {
    const [a,b]=stops.at(i-1)
    path+=Math.abs(x-a)+Math.abs(y-b)
  }
  const trip=path/(1.94*(s.travel||1)*secondsPerDay)
  const load=9/(s.liftSpeed||1)/secondsPerDay
  const cart=6/(trip+6*.9)
  return {feed,cart:cart*MONTH,pack,lift:6*MONTH/load,load}
}

// The main line has separate feeding, transport and packing limits.
function productionPace(s,id,line) {
  const capacity=stageCapacity(s,id,line,true)
  const {load}=capacity
  const theoretical=Math.max(.1,Math.min(capacity.feed,capacity.cart,capacity.pack||.72*MONTH,capacity.lift))
  const changing=s.fittingKeys?.some(key=>feedsMainLine(s,machineByKey(s,key),id,line))
  const samples=changing?[]:s.rates?.[id]||[]
  const rate=samples.length?samples.length/samples.reduce((sum,n)=>sum+1/n,0):theoretical
  const fastest=Math.max(rate,...samples),slowest=Math.min(rate,...samples)
  return {rate,load,measured:!!samples.length,fastest,slowest}
}

function productionIssue(s,id,blanks,line=forecastLine(s,id)) {
  if(s.strike) return 'Streik'
  if(!employee(s,7)||!employee(s,6)) return 'Versand unbesetzt'
  if(!employee(s,3)&&!employee(s,4)) return 'Verpackung unbesetzt'
  if(!employee(s,2)) return 'Fahrer fehlt'
  if(s.cart.stopped&&!s.chatting&&!s.doorWork?.length) return 'Durchgang blockiert'
  if(!blanks) return ''
  if(dockMissing(s,id)&&!(s.water.buildUntil>s.time)) return 'Baudock fehlt'
  if(!employee(s,5)) return 'Lager · unbesetzt'
  if(line.installed) {
    if(line.installed.stopped) return 'Stillstand'
    if(finishSpots(s,line.installed).length<3) return 'Zugang fehlt'
  }
  for(const [i,p] of line.tools.entries()) {
    const name=p.name||buildables[p.type][0]
    if(p.removed) return name+' · Verkauft'
    if(!employee(s,i)) return name+' · Unbesetzt'
    if(!p.service&&p.health<=0&&(!p.auto||s.money<SERVICE_COST)) return name+' · Defekt'
  }
  return ''
}

// Reserve each kit and loose part separately. Chairs and wardrobes can draw from the same shelf.
function quoteInputs(s,id,qty,stock,to) {
  const components=[]
  let raw=qty,parts=0,owned=0,issue=''
  const take=(key,available,n)=>{
    const balance=stock[key]??available
    const used=Math.min(n,balance)
    stock[key]=balance-used
    return used
  }
  for(const type of partLists[id]) {
    const source=componentFor(id,type)
    const bin=inputLoad(s,to,type)
    const staged=Math.min(qty,bin?.qty||0)
    const stored=source===null?0:take(source,freeKits(s,source),qty-staged)
    const loose=take(type,freeParts(s,type),qty-staged-stored)
    const kits=stored+(bin?.type===null?staged:0)
    const local=loose+(bin?.type===type?staged:0)
    const left=qty-kits-local
    owned+=(kits?kitCost(s,source)*kits:0)+local*materialRate(type)

    // One prepared set or one internal kit replaces one blank. Never order or cost both.
    if(substitutesRaw(id,type)) {
      raw=left
      continue
    }
    const make=left>0&&machineChain(type).every(key=>s.objects.some(o=>o.type===key&&!o.stopped&&o.health>0&&
      (o.operator!==undefined||o.buildUntil>s.time)))
    components.push({type,left,make})
    if(!left) continue
    const unit=make?materialRate(type):purchasePrice(s,id,type)
    parts+=left*unit
    if(!make&&!s.network.buyParts) issue||='Fehlt · '+departments[type][3]+' · Teilezukauf aus'
    if(s.money<unit) issue||='Zulieferer wartet auf Geld'
  }
  return {raw,owned,parts:parts+owned,issue,components}
}

// One signed quantity survives both pickups. Only the balance is on the last lorry.
function finalLoadQty(o) {
  return o.qty-(o.firstDrop?.qty||0)
}

// Compare absolute days. The due month is inclusive, the customer pays after collection.
function settlement(s,o,load) {
  const month=load===null?null:Math.floor(load/MONTH)
  const late=!o.spot&&month!==null&&month>o.due
  const payment=month===null?null:month+(o.spot?0:!o.standing&&s.crisis>month-s.month?2:1)
  // An extension or a late delivery can only change the goods still at the factory.
  const part=o.firstDrop
  const rest=finalLoadQty(o)*o.price
  const billed=part?.amount||0
  const gross=billed+Math.round(rest)
  const payable=Math.round(rest*(late?.8:1))
  const income=billed+payable
  return {late,payment,gross,income,payable,penalty:gross-income}
}

// A single pallet cannot hide feeder and dispatch trips behind a steady stream of work.
// The first lorry supplies the stations directly. Later deliveries travel via the warehouse.
function smallBatchDelay(s,o,line,slot,pace,buy,blanks) {
  if(!blanks||o.qty>cartCapacity||o.legacyFinish||productionRecipe(o.product).paired) return 0
  const remaining=blanks/o.qty
  const handover=Math.min(6,o.qty)*MONTH/pace.rate+2*pace.load
  if(!buy||s.lastReceipt<0&&slot.next===s.time) return remaining*handover
  const [x,y]=stockPoint(s)
  const [a,b]=line.installed&&finishSpots(s,line.installed)[2]||home
  const distance=Math.abs(x-a)+Math.abs(y-b)
  const supply=2*distance/(1.75*secondsPerDay)
  return remaining*(handover+supply+pace.load)
}

function paidBlanks(s,id) {
  const truck=s.purchase?.product===id?s.purchase:null
  const paid=(truck?.qty||0)+inbound(s,0,id)
  return {truck,paid,available:unassigned(s,'blank',id,s.stock[id])+paid}
}

// On-site stock is used before the part of each paid shipment still free for this lot.
function reserveBlanks(s,stock,id,raw) {
  const {truck,paid,available:initial}=paidBlanks(s,id)
  const available=stock[id]??initial
  stock[id]=Math.max(0,available-raw)
  return {truck,paid,available,buy:Math.max(0,raw-available),incoming:Math.max(0,Math.min(paid,available)-stock[id])}
}

function scheduleLot(s,o,slot) {
  const {parts,stock,service}=slot
  const id=o.product,active=o===s.job
  const route=productionRecipe(id)
  const choice=!active&&s.lines.length?lineChoices(s,o,slot.tails).find(q=>o.routeLine==null||q.id===o.routeLine):null
  const side=choice?.l,track=side?.id||0
  const tool=side&&lineMachine(s,side.id)
  const line=side?{tools:[tool],installed:tool}:forecastLine(s,id)
  const pace=choice?.pace||productionPace(s,id,line)
  const key=side?route.family+'-'+track:route.family
  const investment=side||o.legacyFinish||slot.assets.has(key)?0:finishInvestment(s,id)
  const siteCost=o.legacyFinish||slot.sites.has(route.site)?0:siteInvestment(s,route.site)
  if(!o.legacyFinish) {
    slot.assets.add(key)
    slot.sites.add(route.site)
  }
  const machine=line.tools[0]
  const last=slot.tooling[key]??machine.tooling??(machine===s.presses[0]?s.foundingProduct??0:undefined)
  const setup=active?s.setup?.remaining||0:!o.legacyFinish&&last!==undefined&&last!==id?route.setup:0
  if(!o.legacyFinish) slot.tooling[key]=id
  const health=slot.health[key]??=line.tools.map(p=>p.service?100:p.health)
  const done=active?s.delivered+s.packed+s.lift.load:0
  const remaining=Math.max(0,o.qty-done)
  const blanks=active?o.qty-Math.max(...activeStations(s).map(p=>p.made)):o.qty

  // Parallel lines share the stock ledger, but a delay on one line doesn't stop another.
  const primary=slot.blocked
  if(side) slot.blocked=slot.issues[track]||''
  let start=Math.max(choice?.start??slot.next,(o.release||0)*MONTH,active||side?s.time:s.lastShipment+5,s.incident?.until||0)
  if(investment&&equipmentRequired(s,id)) {
    const lead=buildSeconds(footprint(finishType(id),0,0,0))
    start=Math.max(start,s.time+lead)
  }
  slot.blocked||=side?choice.issue:productionIssue(s,id,blanks,line)
  const inputs=quoteInputs(s,id,blanks,parts,active?0:undefined)
  if(!slot.timelySupply) slot.blocked||=inputs.issue
  if(o.internal) parts[id]=(parts[id]??freeKits(s,id))+o.qty

  // Reserve existing stock and each paid shipment once, in queue order.
  const {truck,paid,available,buy,incoming}=reserveBlanks(s,stock,id,inputs.raw)
  if(inputs.raw&&available>0&&available<=paid) {
    const delivery=nextSupply(truck?s:{...s,purchase:null},id)
    if(delivery) start=Math.max(start,s.time+delivery.left/secondsPerDay)
    if(truck&&!employee(s,8)) slot.blocked||='Anlieferung · unbesetzt'
  }

  // The order display assumes timely replenishment. Actual purchasing and quotes still check feasibility.
  const mode=buy&&supervision(s,0,'buying')
  const room=Math.min(s.available[id]||buy,slot.room||buy)
  const terms=mode&&purchaseTerms(s,id,buy,room,stockForecast(s,id).cover)
  const vendor=mode?terms.vendor:s.vendor
  let prefetch=false
  if(buy&&!slot.timelySupply) {
    if(mode) slot.blocked||=limitIssue(s,0,terms)||(mode===1?'Einkaufsleitung · Vorschläge':'')
    else if(!s.autoBuy) slot.blocked||=s.guidance?.buyingIntroduced?'Einkaufsautomatik aus':'Material fehlt'
    else if(s.vendor===s.embargo) slot.blocked||='Lieferant gesperrt'
    else slot.blocked||=reorderIssue(s,id)
    if(!employee(s,8)) slot.blocked||='Anlieferung · unbesetzt'
    else if(!slot.room&&!available) slot.blocked||='Zu wenig Lagerplatz'
    else if(s.money<blankCost(s,id,1,100,vendor)) slot.blocked||='Zu wenig Geld'
    const lead=deliveryDays(vendor,activeDock(s,'Eingang'))

    // A signed repeat can share the previous lot's delivery and already be staged at changeover.
    const automatic=mode?mode===2:s.autoBuy
    prefetch=!side&&automatic&&slot.previous===id&&s.orderQueue.includes(o)&&s.available[id]>=buy&&slot.room>=buy
    const orderAt=prefetch?slot.previousStart:start
    const earliest=s.available[id]?orderAt:Math.max(orderAt,(s.month+1)*MONTH)
    const arrives=Math.max(earliest,s.purchase?.arrives||0)+lead
    start=Math.max(start,arrives-available*MONTH/pace.rate)
  }
  slot.room+=Math.min(available,inputs.raw)

  // Downtime of two presses overlaps. A service due during a lot adds time only once.
  let stopped=0
  if(blanks) {
    const packAt=side?hardwareReady(s,lineBench(s,track)):Math.min(...mainTables(s).map((table,i)=>employee(s,i+3)?hardwareReady(s,table):Infinity))
    if(Number.isFinite(packAt)) start=Math.max(start,packAt)
    if(products[id].sector==='sea') start=Math.max(start,s.water.buildUntil||0)
    if(route.site==='rail') start=Math.max(start,s.rail?.buildUntil||0)
    for(const [i,p] of line.tools.entries()) {
      if(i&&p===machine) continue
      start=Math.max(start,hardwareReady(s,p)+(p.service||0))
      const wear=blanks*pressWear(p.speed||1)*hardwareWear(s,p,true)*(line.tools[1]===machine?2:1)
      if(careEnabled(s,p)&&careAuthority(s,p)!==1&&health[i]-wear<serviceThreshold(s,p)) {
        if(health[i]<serviceThreshold(s,p)) start=Math.max(start,s.time+service)
        else stopped=service
        health[i]=100
      }
      health[i]-=wear
    }
  }
  const handover=side?0:smallBatchDelay(s,o,line,slot,pace,prefetch||slot.timelySupply?0:buy,blanks)
  const duration=remaining*MONTH/pace.rate+stopped+setup/secondsPerDay+handover
  const finish=start+duration
  const dispatchTime=o.internal||o.legacyFinish?0:((active&&s.outbound?s.outbound.remaining:handoverSeconds[route.delivery])||0)/secondsPerDay
  const load=finish+dispatchTime+(active&&s.outbound?0:pace.load)*(active&&!remaining&&s.lift.load?1-s.lift.progress:1)

  // Charge occupied production days, including work already done. Queue time belongs to earlier lots.
  const elapsed=active?s.time-(o.started??s.time):0
  const days=Math.max(1,Math.ceil(duration+elapsed-1e-8))
  const wait=(start-s.time)/MONTH
  const range=pace.fastest>pace.slowest*1.1?[pace.fastest,pace.slowest].map(n=>load+remaining*MONTH*(1/n-1/pace.rate)):null
  const dates=slot.blocked?{start:null,finish:null,load:null,wait:null,range:null}:{start,finish,load,wait,range}
  const issue=slot.blocked
  slot.tails[track]=load+(side?0:5)
  if(side) {
    slot.issues[track]=issue
    slot.blocked=primary
  } else {
    slot.previous=id
    slot.previousStart=start
    slot.next=load+5
  }
  return {...dates,track,days,months:days/MONTH,buy,incoming,vendor,inputs,setup,investment:investment+siteCost,rate:pace.rate,measured:pace.measured,issue,risk:null,...settlement(s,o,dates.load)}
}

function orderSlot(s) {
  const service=serviceDuration(deviceActive(s,'spares'))
  return {next:s.time,tails:{},issues:{},blocked:'',room:storage(s).free,parts:{},stock:{},health:{},tooling:{},assets:new Set(),sites:new Set(),service}
}

function scheduleOrders(s,queue=s.orderQueue,swaps,{timelySupply=false}={}) {
  const plans=new Map(),slot=orderSlot(s)
  slot.timelySupply=timelySupply
  if(s.job) plans.set(s.job,scheduleLot(s,s.job,slot))

  // Running secondary lines also claim shared inventory before any waiting lot does.
  if(timelySupply) for(const line of s.lines) {
    if(!line.remaining) continue
    const id=line.product
    const inputs=quoteInputs(s,id,Math.max(0,lineRawNeed(line)),slot.parts,line.id)
    const raw=Math.max(0,inputs.raw-stagedInputs(s,id,'blank',line.id))
    const {buy,incoming}=reserveBlanks(s,slot.stock,id,raw)
    plans.set(line,{...sideLoadPlan(s,line),buy,incoming,inputs})
  }
  for(const [index,o] of queue.entries()) {
    // Reuse the prefix. Each pair gets the exact same incoming stock, wear and elapsed time.
    const next=queue[index+1]
    if(swaps&&next) {
      const trial={...slot,tails:{...slot.tails},issues:{...slot.issues},parts:{...slot.parts},stock:{...slot.stock},tooling:{...slot.tooling},
        assets:new Set(slot.assets),sites:new Set(slot.sites),health:Object.fromEntries(Object.entries(slot.health).map(([k,v])=>[k,v.slice()]))}
      const earlier=scheduleLot(s,next,trial)
      swaps.set(o,{...scheduleLot(s,o,trial),earlier})
    }
    plans.set(o,scheduleLot(s,o,slot))
  }
  return plans
}
function orderPlan(s,order) {
  const queue=order===s.job||s.orderQueue.includes(order)?s.orderQueue:[...s.orderQueue,order]
  const plans=scheduleOrders(s,[...queue,...standingJobs(s)])
  const plan=plans.get(order)
  plan.risk=standingRisk(plans)
  return plan
}

// A signed quote already holds its place in the queue. Do not schedule a second lot for the preview.
function offerQuote(s,id,order=acceptedQuote(s,s.contracts[id])||s.contracts[id]) {
  const e=orderCost(s,order)
  return {order,...e,rate:e.net/e.months}
}

// Compare the same type of price across consecutive issues. Old saves have only spot history.
function marketChanges(s,id) {
  const [now,last]=s.sales
  if(now?.month!==s.month||last?.month!==s.month-1) return
  const bids=last.bids?.[id]>0&&now.bids?.[id]>0
  const field=bids?'bids':'prices'
  const change=key=>last[key]?.[id]>0&&Number.isFinite(now[key]?.[id])?
    Math.round(100*(now[key][id]/last[key][id]-1)):null
  return {price:change(field),material:change('costs'),bids,season:id===0&&canSeason(last.month)&&!canSeason(s.month)}
}

// Only track the workshop's actual trades. New public designs and unfunded plants are not lost business.
function recordOfferMargins(s) {
  const row=s.sales[0]
  row.margins={}
  const ids=new Set([s.product,s.foundingProduct,s.lastBill?.product,...s.lines.map(line=>line.product)])
  for(const id of ids) {
    if(id==null||!s.skills.includes(id)||finishBudget(s,id)) continue
    const order=s.contracts[id]
    if(!order||order.declined||quoteTaken(s,order)) continue
    const e=orderCost(s,order)
    if(!e.plan.penalty&&!e.plan.risk) row.margins[id]=bankAmount(e.net)
  }
}
function marketQuote(s,id) {
  const estimate=offerQuote(s,id),job=estimate.order
  const profit=estimate.net/job.qty
  return {job,estimate,profit,margin:Math.round(100*profit/job.price)}
}

// The price is rounded per piece when the customer grants an extension.
function extendedOrder(o) {
  return {...o,price:Math.round(o.price*92)/100,due:o.due+3,extended:true}
}

// Keep the estimate at signing. A later change of price or operator cannot rewrite it.
function signedOrder(s,order) {
  const {income,net}=orderCost(s,order)
  if(order.lessonId) order={...order,manualSupply:s.time}
  return labelOrder(s,{...order,since:s.time,estimate:{income,cost:income-net}})
}

// A saved proposal is a comparison with the current quote. It never joins the dispatch queue.
function savedProposal(s,id) {
  return s.proposals?.find(item=>item.product===id)
}

function rememberOffer(s,id) {
  const quote=s.contracts[id]
  if(!s.skills.includes(id)||quote.declined||quoteTaken(s,quote)) return
  dismissNotice(s,'launch:'+id)
  const {product,qty,price,due,name}=quote
  const item=savedProposal(s,id)
  const snapshot={product,qty,price,due,name}
  if(item&&proposalChanged(s,id)) {
    delete item.lessonId
    delete item.manualSupply
  }
  if(item) Object.assign(item,snapshot)
  else (s.proposals??=[]).push(snapshot)
}

function forgetOffer(s,id) {
  if(s.proposals) s.proposals=s.proposals.filter(item=>item.product!==id)
}

function proposalChanged(s,id) {
  const item=savedProposal(s,id)
  const quote=s.contracts[id]
  return item&&['name','qty','price','due'].some(key=>item[key]!==quote[key])
}

// The project effort stays in laboratory months. Only scientists actually present speed up a settlement.
function labSpeed(scientists) {
  return 1+Math.min(1,scientists.reduce((n,w)=>n+w.ability*.12,0))
}
function labTeam(s) {
  return s.workers.filter(w=>w.job==='Forschung'&&w.onDuty&&atStation(w.agent)&&!w.lineId)
}
function labDuration(s,tech) {
  const work=s.research?.id===tech?s.research.remaining:researchQuote(s,tech).months
  return Math.ceil(work/labSpeed(labTeam(s)))
}

// Attribute consumed stock to the lot, including a rejected blank. The warehouse holds a moving average.
function valueDelivery(s,shipment) {
  const {product:id,qty,cost}=shipment
  if(!qty||!Number.isFinite(cost)) return
  const prices=s.stockPrices??={}
  const prior=s.stock[id]*(prices[id]??products[id].cost)
  prices[id]=(prior+cost)/(s.stock[id]+qty)
}

const lotCosts={materials:'Material',labour:'Lohnanteil',energy:'Energieanteil',water:'Hafen & Umwelt',
  upkeep:'Wartung',transport:'Fracht'}
function recordLotCost(lot,type,amount) {
  if(!amount) return
  const charges=lot.charges??={}
  charges[type]=(charges[type]||0)+amount
  lot.actual=(lot.actual||0)+amount
}

// Settle before a line joins or leaves production. Each active line gets one share of the elapsed time.
function accountLotTime(s,until=s.time,wages=payroll(s),energy=costOfEnergy(s)) {
  const lots=[s.job,...s.lines.filter(l=>l.remaining)].filter(Boolean)
  for(const lot of lots) {
    const start=lot.accounted??lot.started??lot.since??Math.max(0,Math.ceil(until/MONTH)-1)*MONTH
    if(until<=start) continue
    const share=(until-start)/MONTH/lots.length
    recordLotCost(lot,'labour',wages*share)
    recordLotCost(lot,'energy',energy*share)
    lot.accounted=until
  }
}

function consumeOrderInput(s,id,to,fee,water) {
  const order=to?s.lines.find(l=>l.id===to):s.job
  if(!order||order.product!==id) return
  let material=fee+(needsBlank(s,id,to)?s.stockPrices?.[id]??products[id].cost:0)
  for(const type of partLists[id]) {
    const load=inputLoad(s,to,type)
    if(load) material+=load.type===null?kitCost(s,load.product):materialRate(type)
  }
  recordLotCost(order,'materials',material)
  recordLotCost(order,'water',water)
}

function recordFirstDelivery(s,order,bill) {
  recordExclusiveDelivery(s,order)
  completeDriveRun(s,order)
  careerSale(s,order,bill.income)
  rememberSale(s,order,bill)
  if(order.product!==2||s.firstDecorated) return
  const transport=order.spot?0:3
  const actual=Math.round(((order.actual||0)+transport)*100)/100
  const {qty,income,due,penalty}=bill
  const charges={...order.charges,transport}
  s.firstDecorated={qty,income,due,penalty,estimate:order.estimate,actual}

  // Older in-progress lots can have an aggregate but no cost breakdown.
  if(Math.abs(actual-costTotal(charges))<.01) s.firstDecorated.charges=charges
}

function costTotal(charges) {
  return Object.values(charges).reduce((sum,n)=>sum+n,0)
}
