'use strict'

// Prices are expressed in the game's fictional Mark. The calendar has twelve equal months.
const MONTH = 30
const statementMonths=24
const vendorReviewMonths=6

// The saved calendar is in days. Walking, driving and animation use seconds at the selected speed.
const secondsPerDay=60/MONTH
const motionSeconds=days=>days*secondsPerDay
const motionTime=s=>motionSeconds(s.time)
const secondsLeft=seconds=>Math.ceil(Math.max(0,seconds)/(speed||1))
const countdown=days=>secondsLeft(motionSeconds(days))

// A machine can make several strokes per finished piece without multiplying output or wear.
const motionPhase=progress=>motionSeconds(progress)%1
const dates = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez']
const cents=new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})
const unitMark=n=>cents.format(n)+' M'
const mark = n => Math.round(n).toLocaleString('de-DE')+' M'

// November 1950 is month zero for the simulation, vehicle releases and newspaper archive.
const releaseMonth=(year,month=1)=>(year-1950)*12+month-11
const year = s => 1950+Math.floor((10+s.month)/12)
const dateAt = month => dates[(10+month)%12]+' '+(1950+Math.floor((10+month)/12))
const products = [
  {name:'Blechdosen',material:'Weißblech',price:3,cost:1.25,skill:0},
  {name:'Werkzeugkästen',material:'Stahlblech',price:4.3,cost:1.6,skill:1},
  {name:'Schmuckdosen',material:'Lackblech',price:6,cost:2,skill:2,exhaust:true},
  {name:'Isolierkannen',material:'Kunststoff',price:8,cost:3,skill:3,exhaust:true},
  {name:'Tischventilatoren',material:'Kleinmotoren',price:13,cost:5,skill:4},
  {name:'Radiowecker',material:'Bauelemente',price:21,cost:9,skill:5},
  {name:'Messgeräte',material:'Sensoren',price:31,cost:13,skill:6},
  {name:'Energiemessgeräte',material:'Messmodule',price:48,cost:20,skill:7},
  {name:'Recyclingmodule',material:'Altgeräte',price:72,cost:29,skill:8,exhaust:true}
]
const research = [
  ['Blech pressen',1950,0,0,0],
  ['Biegen und Fügen',1950,90,2,0],
  ['Mehrfarblack',1951,230,4,0],
  ['Kunststofftechnik',1960,440,6,1],
  ['Elektromontage',1965,620,6,1],
  ['Elektronik',1980,1200,8,4],
  ['Präzisionstechnik',1990,1900,10,5],
  ['Vernetzte Sensoren',2005,2500,12,6],
  ['Materialrückgewinnung',2020,2900,12,3]
]
const customers=['Keksfabrik Krümel','Kaufhaus Soll & Haben','Handel Klein & Menge','Versandhaus Eil & Weile','Großmarkt Winzig']
const vendors=['Meyer & Söhne','Fa. Mittelmaß','Eil & Teuer']
function random(s) {
  s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
  return s.seed/4294967296
}

// One choice sets the first contract, prepaid delivery and suggested research.
const foundingCash=300
const startingIndustries={
  0:{name:'Verpackung',qty:120,buyer:0,next:1},
  1:{name:'Metallbau',qty:84,buyer:2,next:15},
  9:{name:'Holz & Papier',qty:72,buyer:3,next:10},
  16:{name:'Textilien',qty:60,buyer:1,next:17}
}

function company(product=0) {
  const {qty,buyer}=startingIndustries[product]
  const {price,cost}=products[product]
  return {
    network:newNetwork(),month:0, seed:112350, revenue:0, expenses:0, totalSales:0, deliveries:0,
    product, foundingProduct:product, startingCash:foundingCash, stock:products.map(()=>0), autoBuy:false,
    purchase:{cost:Math.ceil(cost*qty),qty,product,vendor:0,ordered:0,arrives:2},
    settlements:settlementBook(),contracts:[], job:{name:customers[buyer],price,qty,since:0,due:8,product}, orderQueue:[], autoOrder:false,
    sales:[], ledger:[], money:foundingCash, accounts:[], debt:0, loans:[], lastLoan:0, overdraft:{limit:0,used:0}, missed:0,
    cashflow:{since:0,days:[]},cashBook:{since:0,months:[]},finance:newFinance(),
    demand:1, baseRate:4, trend:0, vendor:0, prices:[], materials:[], available:[],
    embargo:-1, shortage:0, crisis:0, deposits:0, research:null, skills:product?[product,0]:[0],
    news:[], messages:[], taxes:[], declaration:100, liabilities:0, unpaidSince:null,
    taxesDue:0, assetValue:700, lastShipment:-100, lastReceipt:-100, lost:false
  }
}

// The journal and machine offers belong to the company. Reading time belongs to the current view.
let onBulletin
function onAnnouncement(s,text,level,panel,key=text,month,point) {
  const note={text,level,panel,key}
  if(level==='success'&&month!==undefined) Object.assign(note,{time:s.time,month})
  if(level!=='info') s.noticeBoard=[...(s.noticeBoard||[]).filter(n=>n.key!==key),note]
  onBulletin?.(s,note,point)
}

function dismissNotice(s,key) {
  if(s.noticeBoard?.some(note=>note.key===key)) s.noticeBoard=s.noticeBoard.filter(note=>note.key!==key)
}

function announce(s,text,level='info',panel='archive',group,month,point) {
  s.message=text
  s.messages.unshift({time:s.time,text,level})
  if (s.messages.length>40) s.messages.pop()
  if(panel) onAnnouncement(s,text,level,panel,group,month,point)
}

// Only celebrations share a card. Profit and packing records can refer to the month just closed.
function celebrate(s,text,panel,key,month=s.month) {
  announce(s,text,'success',panel,key,month)
}

// Keep two months in cents even when the journal rolls over.
function recordCash(s,change,loan) {
  const day=Math.floor(s.time)
  const {days}=s.cashflow??={since:day,days:[]}
  while(days.length&&days[0].day<=day-2*MONTH) days.shift()
  if(days.at(-1)?.day!==day) days.push({day,net:0})
  const entry=days.at(-1)
  entry.net+=change
  if(loan) entry.loan=(entry.loan||0)+change
}

// Walk two adjacent windows together. The first and last samples are the comparison and today's flow.
function cashTrend(s,excludeLoans=false) {
  const today=Math.floor(s.time)
  const first=today-2*MONTH+1
  const amounts=Array(2*MONTH).fill(0)
  for(const {day,net,loan=0} of s.cashflow?.days||[]) {
    if(day>=first&&day<=today) amounts[day-first]=net-(excludeLoans?loan:0)
  }
  let net=0
  for(let i=0;i<MONTH;i++) net+=amounts[i]
  const series=[net]
  for(let i=0;i<MONTH;i++) {
    net+=amounts[i+MONTH]-amounts[i]
    series.push(net)
  }

  // A new company had no prior payments. Old saves have no daily records before their first new entry.
  const since=s.cashflow?.since
  const observed=since===0?2*MONTH:today-(since??today)+1
  const previous=observed>=2*MONTH?series[0]/100:null
  return {current:net/100,previous,partial:observed<MONTH,series}
}

// Merge closed months with the live 30-day sums. A legacy monthly total belongs only to its closing day.
function flowHistory(s,trend) {
  const today=Math.floor(s.time)
  const first=today-statementMonths*MONTH+1
  const live=Math.max(today-MONTH,s.cashflow?.since??today)
  const points=[]
  for(const record of (s.history||[]).slice().reverse()) {
    const values=record.dailyCash??[record.cash]
    const end=(record.month+1)*MONTH
    for(let i=0;i<values.length;i++) {
      const day=end-values.length+i
      if(day>=first&&day<live&&Number.isSafeInteger(values[i])) points.push({day,month:record.month,cash:values[i]})
    }
  }
  for(let day=live;day<=today;day++) {
    points.push({day,month:Math.floor(day/MONTH),cash:trend.series[MONTH+day-today]})
  }
  return points
}

// The display observes actual cash movements. Unpaid invoices and production never trigger it.
function officeDesk(s) {
  const office=s.fittings?.[0]??originalFurniture()[0]
  return [office.x+officePlan.chair[0],office.y+officePlan.desk[1],2.9]
}
let onPayment
function book(s,amount,reason,kind='expense',point=officeDesk(s),site=0) {
  const type=cashKinds[kind][0]
  const balance=Math.round((s.money+amount)*100)
  const delta=balance-Math.round(s.money*100)

  // The till, report and tax declaration must all see the same booked cents.
  amount=delta/100
  recordPosting(s,amount,type)
  financePosting(s,delta,type)
  recordCash(s,delta,type==='loan')
  recordSitePosting(s,site,delta,type)
  if(site) postSite(s,site,delta,kind)
  postCashItem(s,kind,reason,delta)
  recordOperatingPosting(s,delta,type,site)
  s.money=balance/100
  if (type==='expense') {
    s.expenses-=amount
    s.costs=(s.costs||0)-amount
  }
  if (type==='sale') s.revenue+=amount
  s.ledger.unshift({amount,reason,month:s.month,time:s.time,balance:s.money})
  if (s.ledger.length>120) s.ledger.pop()
  if(amount) onPayment?.(s,amount,reason,point,type)

  // A draw brings the account to zero or exhausts the line. Receipts repay it first.
  if(s.overdraft.limit) balanceOverdraft(s)
  hildePosting(s,amount,reason)
}

function wealth(s) {
  const components=Object.entries(s.components||{}).reduce((sum,[id,n])=>sum+n*products[id].cost,0)
  const materials=s.stock.reduce((sum,n,i)=>sum+n*products[i].cost,0)
  const open=invoiceTotal(s.accounts)
  const wear=s.objects.reduce((sum,o)=>sum+o.cost+(o.retrofit?.cost||0)-valueOf(s,o),0)
  const work=s.lines.reduce((sum,l)=>sum+((l.remaining?l.qty:0)-lineRawNeed(l))*products[l.product].cost,0)
  const pending=s.runout?s.runout.qty*products[s.runout.product].cost:0
  const queued=(s.freight||[]).reduce((sum,c)=>sum+c.qty*products[c.product].cost,pending)
  return s.money+s.assetValue+networkValue(s)+components-wear+materials+work+queued+supplierPurchases(s).reduce((total,p)=>total+(p.cost||0),0)+open-s.debt-s.liabilities-s.taxesDue+
    (s.job ? (activeStations(s)[0].made+activeStations(s)[1].made)/2*products[s.product].cost : 0)
}

function contractMonths(qty,product) {
  return Math.ceil(qty*cycleTime(product)/20)+2
}

// Introductory terms protect the founding product from an early slump, never spot sales or old saves.
function openingPrice(s,id) {
  return s.startingCash===foundingCash&&s.month<12&&s.deliveries<2&&id===s.foundingProduct?products[id].price:0
}

// A larger request comes with the normal lead time for the lot. The market price stays put.
function donationUnits(s,qty) {
  return qty>0&&donationUntil(s)>s.month?Math.max(1,Math.round(qty*donationPercent/100)):0
}
function localOffer(s,order) {
  if(order.extraDemand||!s.skills.includes(order.product)) return order
  const extraDemand=donationUnits(s,order.qty)
  if(!extraDemand) return order
  const qty=order.qty+extraDemand
  const due=Math.max(order.due,s.month+contractMonths(qty,order.product))
  return {...order,qty,due,extraDemand}
}

function canSeason(month) {
  return (10+month)%12>=9
}

function refreshMarket(s) {
  s.trend=.25*Math.sin(s.month/8)+.12*Math.cos(s.month/3)
  s.demand=(1+s.trend)*(s.crisis>0?.56:1)
  s.baseRate=Math.max(1,Math.round(4+3*Math.sin(s.month/11)+s.trend*4))
  // A separate stream keeps the original staff, incidents and first nine quotes reproducible.
  const expansion={seed:(s.month+1)*19471}
  for(let i=0;i<products.length;i++) {
    const p=products[i]
    const holiday=i===0&&canSeason(s.month)
    const cycle=.11*Math.sin(s.month/3+i*2)
    s.prices[i]=Math.round(p.price*sectorOutlook(s,i)*patentPremium(s,i)*pactPrice(s,i)*(1+cycle+(s.demand-1)*.52+(holiday?.22:0))*100)/100
    s.materials[i]=Math.round(p.cost*(1+.08*Math.sin(i+s.month*.7))*(s.shortage>0?1.52:1)*100)/100
    s.available[i]=s.shortage>0?18:72+Math.round(random(i<classicCount?s:expansion)*90)
  }
  refreshBoycott(s)
  s.contracts=products.map((p,i)=>{
    let qty=i<classicCount?24+12*Math.max(1,Math.round((random(s)*4+1)*s.demand)):demandFor(s,i)
    if(priceRing(s,i)) qty=Math.max(1,Math.floor(qty*.8))
    const price=Math.max(openingPrice(s,i),Math.round(s.prices[i]*115)/100)
    return annotateQuote(s,localOffer(s,{name:customers[1+Math.floor(random(i<classicCount?s:expansion)*4)],price,
      qty,product:i,due:s.month+contractMonths(qty,i)}))
  })

  // Keep the quoted price separately from the spot price, including the introductory floor.
  const record={month:s.month,prices:[...s.prices],costs:[...s.materials],bids:s.contracts.map(o=>o.price)}
  if(s.sales[0]?.month===s.month) s.sales.shift()
  s.sales.unshift(record)
  if (s.sales.length>12) s.sales.pop()
}

function chooseVendor(s,id) {
  if(s.lost||!Number.isInteger(id)||!vendors[id]||id===s.embargo) return
  s.vendor=id
}

function offer(s,id=s.product,vendor=s.vendor) {
  return s.materials[id]*[1,1.08,1.19][vendor]
}

// Combine two-decimal material prices and percentage surcharges before rounding the invoice.
function blankRate(s,id,vendor) {
  return Math.round(offer(s,id,vendor)*10000)
}
function blankCost(s,id,qty,percent=100,vendor) {
  return Math.ceil(qty*blankRate(s,id,vendor)*percent/1000000)
}
function blanksForBudget(s,id,cash,vendor) {
  return Math.floor(Math.floor(Math.max(0,cash))*10000/blankRate(s,id,vendor))
}
function affordableBlanks(s,id=s.product) {
  if(s.lost||s.embargo===s.vendor) return 0
  return Math.min(s.available[id],storage(s).free,blanksForBudget(s,id,s.money))
}

// Wait for a normal refill unless a small load can bridge an imminent shortage.
function refillReady(s,id,qty,vendor,cover) {
  if(!qty) return false
  if(qty>=jitRefill) return true
  const arrives=s.time+deliveryDays(vendor,activeDock(s,'Eingang'))
  if(supplierPurchases(s).some(p=>p.product===id&&p.qty&&p.arrives<=arrives)) return false
  return cover==null?!s.stock[id]:cover<=motionSeconds(supplierLeadDays(s,id,vendor)+1)
}

// The purchase window already deducted all stock and booked freight.
function replenish(s,id,missing,onHand=s.stock[id],cover) {
  if(!s.autoBuy||supervision(s,0,'buying')||dockMissing(s,id)) return
  if(missing<=0) return
  const lot=purchaseLot(s,id,missing,onHand)
  if(lot<=0||reorderIssue(s,id)) return
  const {available,left}=reorderLimits(s)
  const qty=Math.min(lot,affordableBlanks(s,id),blanksForBudget(s,id,available))
  if(!refillReady(s,id,qty,s.vendor,cover)) return
  if(orderMaterials(s,qty,id,true)&&Number.isFinite(left)) reserveBudget(s,0,blankCost(s,id,qty))
}

// A direct purchase at a neighbour has no outside vendor. A dedicated dock saves a day either way.
function deliveryDays(vendor,dock) {
  return (vendor==null?4:[9,6,3][vendor])-(dock!=null?1:0)
}

// Older delivery slips only recorded the arrival date.
function supplierDeparture(p) {
  return p.ordered??Math.max(0,p.arrives-deliveryDays(p.vendor,p.dock))
}

function supplierYear(s,p) {
  // On older saves the receipt is the last known date of the empty vehicle.
  const vintage=day=>motorYear({month:Math.floor(day/MONTH)})
  if(p?.arrives!=null) return vintage(supplierDeparture(p))
  if(supplierDepartureAge(s)<=receivingDeparture) return s.unloadYear??vintage(s.lastReceipt)
  return motorYear(s)
}

const receivingApproach=5.5,receivingDeparture=4,receivingDockPause=1.6

// The head is the only truck allowed to approach the factory. All booked loads reserve stock.
function supplierPurchases(s) {
  const waiting=s.purchaseQueue||[]
  return s.purchase?[s.purchase,...waiting]:waiting
}

function supplierQuantity(s,id) {
  return supplierPurchases(s).reduce((total,p)=>total+(id==null||p.product===id?p.qty:0),0)
}

function nextSupplierTruck(s) {
  if(supplierApproaching(s)) return s.purchase
  return supplierPurchases(s).reduce((first,p)=>!first||p.arrives<first.arrives?p:first,null)
}

function supplierApproaching(s) {
  return s.purchase&&motionSeconds(s.purchase.arrives-s.time)<=receivingApproach
}

// Once the approach starts, the head keeps the gate until the physical truck leaves.
function supplierDepartureAge(s) {
  return s.lastReceipt>0&&s.lastReceipt<=s.time?gateTime(s,'receipt',s.lastReceipt):Infinity
}

// Pool only paid raw material already waiting outside the gate. Keep the approaching truck intact.
function poolWaitingLoads(s) {
  if(!s.purchaseQueue||s.purchaseQueue.length<2) return
  const groups=new Map(),pooled=new Set()
  for(const p of s.purchaseQueue) {
    if(!p.automatic||p.arrives>s.time||p.vendor==null||p.parts||p.lunchDue!=null||p.lesson||
       p.practice||p.alternative||!Number.isFinite(p.cost)) continue
    const key=[p.vendor,p.product,p.dock].join(':')
    const prior=groups.get(key)
    if(!prior) {
      groups.set(key,p)
      continue
    }

    // Keep the earliest slip, including its original place among deliveries due at the same time.
    const [first,other]=prior.arrives<=p.arrives?[prior,p]:[p,prior]
    if(!Number.isSafeInteger(first.qty+other.qty)||!Number.isFinite(first.cost+other.cost)) continue
    first.qty+=other.qty
    first.cost+=other.cost
    groups.set(key,first)
    pooled.add(other)
  }
  if(pooled.size) s.purchaseQueue=s.purchaseQueue.filter(p=>!pooled.has(p))
}

function advanceSupplierQueue(s) {
  poolWaitingLoads(s)
  const queue=s.purchaseQueue
  if(!queue?.length) return
  const head=s.purchase
  if(supplierApproaching(s)) return
  if(!head&&supplierDepartureAge(s)<receivingDeparture) return
  const next=nextSupplierTruck(s)
  if(next===head) return
  const remaining=queue.filter(p=>p!==next)
  if(head) remaining.unshift(head)
  if(remaining.length) s.purchaseQueue=remaining
  else delete s.purchaseQueue
  next.arrives=Math.max(next.arrives,s.time+receivingApproach/secondsPerDay)
  s.purchase=next
}

// Both the market and a neighbouring factory reserve the same storage and supply.
function scheduleDelivery(s,dock,order) {
  delete s.reorderProduct
  const p={...order,ordered:s.time,arrives:s.time+deliveryDays(order.vendor,dock),dock:dock?.x}
  s.available[order.product]-=order.qty
  if(s.purchase||s.purchaseQueue?.length||supplierDepartureAge(s)<receivingDeparture) {
    s.purchaseQueue=[...(s.purchaseQueue||[]),p]
    advanceSupplierQueue(s)
  } else s.purchase=p
  bundleComponents(s,p)
  return p
}

// The supplier carries blanks and parts on the same truck. Parts are billed only when used.
function deliveryCargo(p) {
  const cargo=p.parts?.map(({type,qty})=>qty+' × '+recipeInputName(p.product,type))||[]
  if(p.qty||!cargo.length) cargo.unshift(p.qty+' × '+products[p.product].material)
  return cargo.join(' · ')
}
function blankTruck(s,id) {
  return supplierPurchases(s).find(p=>p.product===id&&p.qty)??null
}
function pendingPart(s,type) {
  return supplierPurchases(s).reduce((total,p)=>total+(p.parts?.find(item=>item.type===type)?.qty||0),0)
}
function unloadingPart(s,type) {
  return s.receipt?.parts?.find(item=>item.type===type)?.qty||0
}
function suppliedParts(s,type) {
  return s.network.supplied?.[type]||0
}

// Allocate a common bin once across simultaneous orders. Raw substitutes already travel as blanks.
function componentDemand(s,id,standalone) {
  const rows=[]
  if(!partLists[id].length) return rows
  const reservations=standalone||refillDemand(s)
  const shortages=new Map()
  if(!reservations) activeInputQuotes(s,(product,{components})=>{
    if(product!==id) return
    for(const {type,left} of components) shortages.set(type,(shortages.get(type)||0)+left)
  })
  for(const type of partLists[id]) {
    if(substitutesRaw(id,type)) continue
    const part=reservations?.get(id)?.parts?.[type]
    rows.push({type,needed:(reservations?standalone?part?.standalone:part?.needed:shortages.get(type))||0})
  }
  return rows
}
function componentQuote(s,id,limit=useJit(s)?jitRefill:partCapacity,standalone) {
  if(s.lost||s.vendor===s.embargo||!s.skills.includes(id)||!s.network.buyParts) return
  const parts=componentDemand(s,id,standalone).filter(r=>r.needed).map(({type,needed})=>({type,qty:Math.min(needed,limit)}))
  if(!parts.length) return
  const terms=[id,s.vendor,...parts.map(p=>p.type+'-'+p.qty+'-'+Math.round(purchasePrice(s,id,p.type)*100))].join('/')
  return {parts,terms}
}

// Load the signed lot's components alongside its blanks, including the founding pallet.
function bundleComponents(s,p) {
  if(!s.network.buyParts||p.vendor==null||!p.qty) return
  const quote=componentQuote(s,p.product,p.qty)
  if(quote) p.parts=quote.parts
}

function orderComponents(s,id,terms,reservations) {
  const automatic=terms===undefined
  if(automatic&&(supplierPurchases(s).length||s.receipt?.parts)) return false

  // A prepared set or an internal lot can replace the blanks, even when staged at another line.
  if(automatic&&!s.stock[id]&&(!rawSlots[id]||!stockForecast(s,id).qty)) return false
  if(automatic) reservations??=refillDemand(s)
  const quote=componentQuote(s,id,undefined,reservations)
  if(!quote||!automatic&&terms!==quote.terms) return false
  if(automatic&&quote.parts.every(({type})=>suppliedParts(s,type)>refillAt)) return false
  scheduleDelivery(s,activeDock(s,'Eingang'),{qty:0,parts:quote.parts,product:id,vendor:s.vendor,automatic})
  return true
}

function orderMaterials(s,qty,product=s.product,automatic=false) {
  if(s.lost||s.embargo===s.vendor||!products[product]||!Number.isInteger(qty)||qty<1) return false
  const n=Math.min(qty,s.available[product],storage(s).free)
  if(n<=0) return false
  const cost=blankCost(s,product,n)
  if (cost>s.money) return false
  const dock=activeDock(s,'Eingang')
  const comparison=!automatic&&materialQuotes(s,product,n)
  const comparisonOffer=comparison&&comparison.onTime.find(q=>q.vendor!==s.vendor)
  book(s,-cost,products[product].material+' × '+n,'material',receivingBay(dock?.x,s))
  const practice=!automatic&&markManualSupply(s,product)
  const purchase=scheduleDelivery(s,dock,{cost,qty:n,product,vendor:s.vendor,automatic})
  if(comparisonOffer&&!comparison.rows[s.vendor].late&&comparisonOffer.cost>cost) {
    purchase.alternative={cost:comparisonOffer.cost,vendor:comparisonOffer.vendor,until:s.time+comparison.cover/secondsPerDay}
  }
  if(practice) Object.assign(purchase,{practice:true,lesson:practice})
  if(!automatic) manualRoutine(s,'buying')
  return true
}

function startJob(s,job,quiet=false) {
  if(!s.skills.includes(job.product)||s.job&&(!mainCleared(s)||!allowsOverlap(s,job))) return
  accountLotTime(s)

  // The loaded carts, packing tables and ramp keep working on the preceding lot.
  if(s.job) {
    s.runout=s.job
    s.runout.delivered=s.delivered
  }
  const changed=s.product!==job.product
  if(changed) {
    s.product=job.product
    releaseInputs(s,0)
  }
  s.job={...(job.estimate?job:signedOrder(s,job)),started:s.time}
  ensureLot(s,s.job)
  if(s.job.lessonId) s.job.manualSupply=s.job.since
  s.delivered=0
  startStations(s,changed)
  if(!quiet) announce(s,job.name+' bestellt '+job.qty+' '+products[job.product].name+'.','info','order','order')
}

// Only paid main-line lots prove a margin. Keep the two most recent settlements, not the entire ledger.
function paidMainLot(s,margin) {
  s.mainMargins=margin===undefined?[]:[margin,...(s.mainMargins||[]).slice(0,1)]
}
function sendTruck(s,qty) {
  s.lastShipment=s.time
  const lot=dispatchLot(s)
  if(boxedGoods(lot)) {
    const load=loadingList(s)
    if(load.rows[0]?.lot===lot) return departLoaded(s,load)
  }
  s.shipment={id:lot.product,n:qty}
}
function dispatch(s) {
  accountLotTime(s)
  const j=dispatchLot(s)
  if(j.lessonId) for(const p of supplierPurchases(s)) if(p.lesson?.id===j.lessonId) p.lesson.finished=true
  if(!s.runout) {
    delete s.setup
    if(s.finishRun?.legacy) delete s.finishRun
  }
  if(j.internal) return storeBatch(s,j)
  const {income,payable,payment:due,penalty}=invoiceCustomer(s,j,shippingBay(s))
  const qty=finalLoadQty(j)
  recordLotSales(s,j,j.qty)
  sendTruck(s,qty)
  s.lastBill={...modelFields(j),lotId:j.lotId,source:j.source,delivery:productionRecipe(j.product).delivery,
    month:s.month,qty:j.qty,income,name:j.name,due,penalty,product:j.product,estimate:j.estimate,
    material:Math.ceil(j.qty*products[j.product].cost),costs:s.costs||0}
  if(j.firstDrop) s.lastBill.firstDrop=j.firstDrop
  const first=firstInvoice(s,j,payable,due)
  s.deliveries++
  soldAtHome(s,qty,j.product,j)
  recordFirstDelivery(s,j,s.lastBill)
  s.costs=0
  if(s.runout) {
    delete s.runout
    if(j.product!==s.product&&s.workers.some(w=>w.assignment)) s.revision++
  } else s.job=null
  celebrate(s,qty+' Stück ausgeliefert. '+mark(payable)+(j.spot?' sofort bezahlt.':' fällig im '+dateAt(due)+'.'),first?'account':'cash',first?'invoice':'shipment')
}

function handleMarket(s) {
  advanceSupplierQueue(s)
  if (s.purchase&&s.time>=s.purchase.arrives&&receiveBlanks(s,s.purchase)) {
    const p=s.purchase
    s.lastReceipt=s.time
    if(p.roadRecovery) {
      // The truck can unload off the road and stays aside until its departure has cleared.
      waitToRejoinRoad(s,p)
      s.network.traffic.receipt={event:s.time,delay:0,roadWait:roadEscapeDelay,roadRecovery:true}
    }
    if(p.qty) s.reorderProduct=p.product
    s.unloadAt=p.dock
    s.unloadYear=supplierYear(s,p)
    s.purchase=null
    const quote=p.alternative
    if(quote&&quote.until>=s.time&&Number.isSafeInteger(quote.cost)&&quote.cost>p.cost&&vendors[quote.vendor]) {
      s.supplySaving={id:p.product,qty:p.qty,cost:p.cost,other:quote.cost,month:s.month}
    }
    receivePractice(s,p)
    const message=p.parts?deliveryCargo(p)+' · Wareneingang':p.qty+' Einheiten '+products[p.product].material+' angekommen.'
    announce(s,message,'info','market','receipt:'+p.product+':'+s.time)
  }

  // A reservation authorizes purchasing now. The next lot needs empty machine outputs.
  if(s.orderQueue.length) dispatchQueue(s)
  if(s.job?followUpDue(s):s.time-s.lastShipment>5) {
    const next=automaticFollowUp(s)
    if(next&&!next.issue) selectOrder(s,next.offer||next.order,'hilde',next)
  }
  for(const line of s.lines) if(line.remaining&&followUpDue(s,line)) {
    const next=automaticLineQuote(s,line)
    if(next&&!next.issue) selectOrder(s,next.offer,'auto',next)
  }
  const components=s.network.buyParts&&!s.receipt?.parts
  if(!s.autoBuy&&!components) return
  const reservations=refillDemand(s)
  checkSupplies(s,reservations)
  if(!components||supplierPurchases(s).length) return
  for(const id of refillProducts(s,reservations)) if(orderComponents(s,id,undefined,reservations)) break
}

// The desks must distinguish a blocked refill from one that is not due yet.
function reorderDue(s,stock,{margin,planned}) {
  // An empty bin for a different product is expected until the changeover approaches.
  const due=margin!==null&&margin<=motionSeconds(1)
  if(planned&&!stock.needed&&margin!==null) return due
  const early=planned&&stock.qty<=reorderPoint(s,stock.rate)
  return useJit(s)||early||stock.qty<16||due
}

// Recheck all lines on the market clock, even when a machine is still drawing blanks.
function checkSupplies(s,reservations) {
  if(!s.autoBuy||supervision(s,0,'buying')) return
  for(const need of purchaseNeeds(s,reservations)) {
    const {stock,limit}=need
    if(!reorderDue(s,stock,need)) continue
    replenish(s,stock.id,limit,stock.qty,need.cover)
  }
}

function learn(s,id) {
  if (!techniques[id]||techIssue(s,id)) return
  const [name]=techniques[id]
  const {cost,months}=researchQuote(s,id)
  delete s.completedResearch
  s.research={id,remaining:months,months,started:s.time}

  // Follow the project actually commissioned, even after the pinned invention went public.
  if(s.guideTarget?.key==='invention') {
    const target=ambitionSubject(s,'invention',s.product,{tech:id})
    s.guideTarget={...target,chosen:s.guideTarget.chosen}
  }
  const scientist=s.workers.find(w=>w.job==='Forschung'&&w.onDuty&&w.agent&&!w.lineId)
  book(s,-cost,'Forschung · '+name,'lab',staffPoint(s,scientist))
}

function taxYear(s) {
  const net=Math.max(0,s.revenue-s.expenses)
  const should=Math.round(net*.18)
  const declared=Math.round(Math.max(0,s.revenue*s.declaration/100-s.expenses)*.18)
  s.taxes.push({year:year(s)-1,declared,hidden:should-declared})
  s.taxesDue+=declared
  s.expenses=s.revenue=0
}

function cashWarning(s) {
  return 'Die Kasse ist im Minus. Noch '+(3-s.month+(s.unpaidSince??s.month))+' Monate bis zur Insolvenz.'
}

function invoiceTotal(bills) {
  return bills.reduce((sum,bill)=>sum+bill.amount,0)
}

function monthEnd(s,networkPending=false) {
  // Lock the closing balances before new receipts or payroll change the revolving line.
  const creditDue=bankBill(s),taxDue=s.taxesDue
  s.month++

  // Freeze the old year and report before the first receipt or payment of the new month.
  const closed=closePlantMonth(s,true)
  if(s.siteLedger) checkSiteLedger(s)
  if((10+s.month)%12===0) taxYear(s)
  hildeDeadline(s)
  const paid=s.accounts.filter(a=>a.month<=s.month)
  for(const account of paid) settleCustomer(s,account)
  const wages=payroll(s),energy=costOfEnergy(s)
  accountLotTime(s,s.month*MONTH,wages,energy)
  book(s,-wages,'Löhne','payroll')
  if(s.management) payManagement(s)
  if(s.brigade) book(s,-brigadeFee,'Werkfeuerwehr','service')
  book(s,-energy,'Energie und Unterhalt','energy',powerPoint(s))
  announce(s,'Löhne · '+unitMark(wages)+' · Energie und Unterhalt · '+unitMark(energy),'info','account','overhead')
  chargeCredit(s,creditDue)
  if(s.liabilities) {
    book(s,-s.liabilities,'Offene Rechnungen','capital')
    s.liabilities=0
  }
  if(taxDue) {
    book(s,-taxDue,'Steuern','tax')
    announce(s,'Steuern · '+unitMark(taxDue),'info','tax')
    s.taxesDue-=taxDue
  }
  if(s.research) {
    const scientists=labTeam(s)
    s.research.remaining-=labSpeed(scientists)
    researchBreakthrough(s,scientists)
  }
  const completed=s.research&&s.research.remaining<=0?s.research.id:null
  const discovery=completed!==null&&grantTechnology(s,completed)?completed:null
  if (completed!==null) {
    if(discovery!==null) printExtra(s,'research',{tech:completed})
    const product=techProduct(completed)
    announce(s,techniques[completed][0]+' ist serienreif.','success','lab',product===null?'research:'+completed:'launch:'+product)

    // Opening the lab clears its notification. The workshop keeps credit for doing the research.
    s.firstResearch??=completed
    careerFirst(s,'invention',{tech:completed})
    s.completedResearch=completed
    s.research=null
  }

  // Announce a year's public releases together, independently of the lab and patent desk.
  const added=(10+s.month)%12===0?adoptStandards(s):[]
  if(added.length) announce(s,'Neu als Standard · '+added.map(id=>techniques[id][0]).join(' · '),'success','lab','standards')
  if(discovery!==null||added.length) noteMachineUnlocks(s,discovery,added)
  if (s.shortage>0) s.shortage--
  if(s.crisis>0) {
    s.crisis--
    if(!s.crisis) finishCrisis(s)
  }
  if(s.embargo>=0&&s.month%vendorReviewMonths===0) {
    s.embargo=-1
    delete s.embargoStart
  }
  patentMonth(s,completed)
  renewCompanySigns(s)
  refreshMarket(s)
  standingMonth(s)
  recordOfferMargins(s)
  openIndustries(s)
  if((s.month+1)%3===0&&s.loans.some(c=>!c.fixed)) announce(s,'Variable Zinsen werden im kommenden Monat neu festgesetzt. Heute wären es '+loanRate(s)+' %.','info','bank')
  factoryMonth(s,completed,closed)

  // Close the countdown after the routine monthly notices so the receipt is visible on a one-row shelf.
  if(paid.length) {
    const payer=paid.length===1?paid[0].name+' hat bezahlt.':paid.length+' Rechnungen bezahlt'
    announce(s,'+'+mark(invoiceTotal(paid))+' eingegangen\n'+payer,'success','account','settled')
  }
  if(!networkPending) closeCashDay(s)
}

// A subsidiary may cover today's wages with a sale, or consume the remaining cash in fees.
function closeCashDay(s) {
  checkReserve(s)
  if (s.money>=0) s.unpaidSince=null
  else {
    if (s.unpaidSince===null) s.unpaidSince=s.month
    if (s.month-s.unpaidSince>=3) s.lost=true
    announce(s,cashWarning(s),'critical',null)
  }
}

function monthlyBills(s,wages=payroll(s)) {
  return {wages:bankAmount(wages+directorPayroll(s)+managementSalary(s)+patentPayroll(s)),
    energy:costOfEnergy(s),brigade:s.brigade?brigadeFee:0,lottery:s.lottery?.auto?lottoPrice:0}
}
function forecastCash(s,wages=payroll(s)) {
  const {interest,installment}=bankBill(s)
  const receipts=invoiceTotal(s.accounts.filter(a=>a.month===s.month+1))
  const dividend=s.listing?accrueDividend({...s.listing},s.month+1,openProfit(s))||0:0
  const monthly=monthlyBills(s,wages),works=worksFees(s,s.month+1)
  const payments=bankAmount(monthly.wages+monthly.energy+monthly.brigade+monthly.lottery+works+
    waterCost(s.water.current,year(s))+installment+interest+s.taxesDue+(s.liabilities||0)+dividend)
  const cash=s.money+receipts-payments
  const movement=overdraftMovement(cash,s.overdraft)
  return {interest,installment,dividend,works,receipts,payments,movement,next:bankAmount(cash+movement)}
}

// Cash sales are smaller lots without a deadline or contract premium.
function marketLot(s,i) {
  return labelOrder(s,{name:'Freier Markt',qty:24,price:s.prices[i],due:s.month,product:i,spot:true})
}

// A monthly quote belongs to one line. Spot lots and separate negotiations can repeat.
function acceptedQuote(s,quote) {
  const same=j=>j&&!j.spot&&!bindingOrder(j)&&j.product===quote.product&&j.name===quote.name&&
    j.qty===quote.qty&&j.due-(j.extended?3:0)===quote.due
  return same(s.job)?s.job:same(s.runout)?s.runout:s.orderQueue.find(same)
}
function quoteTaken(s,quote) {
  return !!acceptedQuote(s,quote)||s.lines.some(l=>!l.spot&&l.product===quote.product&&l.accepted===s.month)||
    !!s.freight?.some(l=>!l.spot&&l.product===quote.product&&Math.floor(l.since/MONTH)===s.month)
}
function automaticOrder(s,id) {
  const quote=s.contracts[id]
  return quote.declined||quoteTaken(s,quote)?marketLot(s,id):quote
}

// Quote the next unsigned lot against the actual queue, measured pace and standing deliveries.
function salesIssue(estimate) {
  const {plan,net}=estimate
  if(plan.issue) return plan.issue
  if(plan.investment) return 'Pflichtanschaffungen'
  if(plan.risk||plan.late) return 'Liefertermin gefährdet'
  return bankAmount(net)<=0?'Voraussichtlich unrentabel':''
}

// Quote the next lot as a reservation so the forecast includes the same prefetch as the signed queue.
function automaticLineQuote(s,line,quoteSales=false) {
  const product=line?line.nextProduct??line.product:s.product
  const track=line?.id||0
  const offer=automaticOrder(s,product)
  const order={...offer,routeLine:track}
  const busy=line?line.remaining:s.job
  const preview=busy?{...s,orderQueue:[...s.orderQueue,order]}:s
  const estimate=orderCost(preview,order,orderPlan(preview,order,{safePickup:!!line}))
  if(estimate.plan.track!==track) return
  return {offer,...checkAutomaticSale(s,order,estimate,quoteSales)}
}

function automaticFollowUp(s,quoteSales=false) {
  if(!canAutoBook(s)||hasFollowUp(s,0)) return
  const next=automaticLineQuote(s,null,quoteSales)
  if(!next||!next.issue||s.job||next.order.spot) return next
  const {order,estimate}=next

  // Only bridge a real shipment. Older companies can retain the invoice without a settlement history.
  if(!s.accounts.length&&!s.settlements.rows.length&&!s.lastBill) return next
  const spot={...marketLot(s,s.product),routeLine:0}
  if(spot.qty>=order.qty) return next

  // A manual buyer may have supplied exactly the smaller lot suggested by pendingPurchase.
  if(!next.cashGap) {
    if(s.autoBuy||!estimate.plan.buy||supervision(s,0,'buying')) return next
    const preview={...s,autoBuy:true}
    if(!checkAutomaticSale(preview,order,orderCost(preview,order)).cashGap) return next
  }

  // A short cash sale cannot count on a new supplier quota. Paid stock is already excluded from buy.
  const alternative=orderCost(s,spot)
  const {plan,net}=alternative
  if(plan.track!==0||plan.buy>s.available[s.product]) return next
  const sale=checkAutomaticSale(s,spot,alternative)
  if(sale.issue) return next

  // Charge the idle line through pickup. If a customer will pay first, prefer waiting to a loss at the slower measured pace.
  const canWait=plan.range&&s.accounts.some(a=>a.amount>0&&a.month<=plan.payment)
  const pickup=canWait?plan.range[1]:plan.load
  const extra=Math.max(0,pickup-s.time-plan.days)
  const lines=1+s.lines.filter(l=>l.remaining).length
  const overhead=(payroll(s)+costOfEnergy(s))*extra/(MONTH*lines)
  return bankAmount(net-overhead)>0?sale:next
}

// All lines share the till and the paid stock of signed lots. An invoice is cash only on collection.
function automaticFunding(s,order,{plan,transport,upkeep}) {
  const id=order.product
  const materials=purchaseBudget(s).committed+openingInputs(s,id,plan)
  const cost={plan,transport,upkeep,materials}
  let projected=s,firstPurchase=Infinity
  if(!s.job&&!plan.track&&s.accounts.length&&plan.buy) {
    // With no market stock, monthEnd runs before the next purchase.
    if(!s.available[id]) {
      const later=blankCost(s,id,plan.buy,100,plan.vendor)
      projected={...s,liabilities:bankAmount((s.liabilities||0)+later)}
      cost.materials=bankAmount(materials-later)
    } else if(plan.buy===order.qty&&!supervision(s,0,'buying')) {
      // With no paid inputs, replenishment needs room for at least one blank above the operating reserve.
      firstPurchase=bankAmount(s.money-buyingReserve(s)-blankCost(s,id,1))
    }
  }
  const minimum=Math.min(firstPurchase,runway(projected,order,cost).minimum)
  return {projected,cost,minimum}
}

function checkAutomaticSale(s,order,estimate,quoteSales=false) {
  let issue=dockMissing(s,order.product)?'Baudock fehlt':salesIssue(estimate)
  let cashGap=0,shortfall=0
  if(!issue) {
    const {projected,cost,minimum}=automaticFunding(s,order,estimate)
    if(minimum<0) {
      cashGap=-minimum
      if(quoteSales) shortfall=salesToCover(projected,order,cost,cashGap)
      issue='Vorfinanzierung fehlt'
    }
  }
  return {order,estimate,issue,cashGap,shortfall}
}

function bindingOrder(o) {
  return !!(o.tender||o.standing)
}

function selectOrder(s,order,source='manual',approval) {
  if(!order||order.declined||s.lost||!s.skills.includes(order.product)) return
  if(!order.spot&&!bindingOrder(order)&&quoteTaken(s,order)) return
  const quote=order===s.contracts[order.product]
  order=practiceOrder(s,order,source)
  if(quote) {
    forgetOffer(s,order.product)
    dismissNotice(s,'launch:'+order.product)
  }
  if(source==='manual'&&!order.internal&&!bindingOrder(order)) manualRoutine(s,'sales')

  // Only acceptance assigns a serial. Previewing a quote must leave both the offer and the company alone.
  const signed=approval?signedOrder(s,{...order,routeLine:approval.order.routeLine},approval.estimate):{...order}
  ensureLot(s,signed,source)
  if(personalOrder(signed)) recordWorkshopLesson(s,'order')
  const mainOnly=signed.routeLine===0||signed.routeLine==null&&!s.lines.some(l=>compatibleRoute(s,signed,l))
  if(!s.job&&!s.orderQueue.length&&mainOnly) return startJob(s,signed,source==='manager')
  s.orderQueue.push(approval?signed:signedOrder(s,signed))
  if(s.lines.length) {
    dispatchQueue(s)
    if(!s.orderQueue.some(o=>o.lotId===signed.lotId)) return
  }
  announce(s,'Vorgemerkt · '+products[order.product].name+' · '+s.orderQueue.length,'info','order','queue')
}

// Use the original order, not a row number that may have changed during dispatch.
function editOrder(s,order,action) {
  const queue=s.orderQueue,i=queue.indexOf(order)
  if(s.lost||i<0) return
  if(action==='remove') {
    if(!bindingOrder(order)) {
      buyerResult(s,order,'failed')
      cancelLot(s,order)
      queue.splice(i,1)
    }
    return
  }
  if(action==='up'||action==='down') moveOrder(s,order,queue[action==='up'?i-1:i+1])
}
function moveOrder(s,order,target) {
  const queue=s.orderQueue,from=queue.indexOf(order),to=queue.indexOf(target)
  if(s.lost||from<0||to<0||from===to) return
  queue.splice(from,1)
  queue.splice(to,0,order)
}
function extendContract(s,j=s.job) {
  if(!j||j!==s.job&&j!==s.runout||j.spot||j.extended||bindingOrder(j)) return
  Object.assign(j,extendedOrder(j))
  announce(s,j.name+' gibt drei Monate Aufschub gegen acht Prozent Preisnachlass.')
}
function orderCost(s,order,plan=orderPlan(s,order)) {
  // Only the missing blanks follow the purchasing manager's alternative quote.
  const id=order.product
  const {raw,parts}=plan.inputs
  const reserved=raw-plan.buy
  const consumed=order===s.job||order===s.runout?order.charges?.materials||0:0
  const materials=Math.ceil(consumed+parts+(reserved*blankRate(s,id)+plan.buy*blankRate(s,id,plan.vendor))/10000)
  const {months,income}=plan
  const labour=payroll(s)*months/Math.max(1,s.lines.length+1)
  const profile=waterProfile(id)
  const volume=profile.volume*order.qty,smoke=profile.smoke*order.qty
  const pumped=s.water.well?Math.min(volume,s.water.level*2,45*count(s,'well')*months):0
  const impact={city:volume-pumped,pumped,volume,dirt:profile.load*(volume-.96*Math.min(volume,60*count(s,'treatment')*months)),smoke,filtered:Math.min(smoke,40*count(s,'filter')*months)}
  const energy=costOfEnergy(s)*months/Math.max(1,s.lines.length+1)+waterCost(impact,year(s))
  const upkeep=24*order.qty*.16/80
  const transport=order.spot?0:3
  return {plan,months,materials,labour,energy,upkeep,transport,income,net:income-materials-labour-energy-upkeep-transport}
}
