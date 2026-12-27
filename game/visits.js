'use strict'

// The appointment is with the other firm's purchasing office, sales desk or director.
const visitRoles={buy:'Einkauf',sell:'Vertrieb',boss:'Geschäftsleitung'}
const visitRates=[0,7,15]
const visitResults=['order','goods','materials','stake','transfer','run','pause','stock','market','refused','caught']
function newVisits() {return {bans:{},trust:{},scandals:0}}

// A branch arranges tours through the director at its parent company's office.
const tourTrust=4,tourMonths=3
function tourHost(p) {return p.founder?p.parent:p.id}
function worksAccessUntil(s,p) {
  const r=p.rival
  if(!p.open||!r) return 0
  const tour=r.tourUntil>s.month&&!(visitRecord(s,plantAt(s,tourHost(p)),'bans')>s.month)?r.tourUntil:0
  return Math.max(tour||0,r.source?.until||0)
}
function canSeeWorks(s,p) {
  return p.owned||worksAccessUntil(s,p)>s.month
}

// Money can secure a meeting. Only a friend may ask for a personal tour of a specific plant.
function offersTour(s,p,host) {
  const director=plantAt(s,host)
  return !!p&&p.open&&!canSeeWorks(s,p)&&tourHost(p)===host&&director?.rival?.trust>=tourTrust&&
    !(visitRecord(s,director,'bans')>s.month)
}
function canRequestTour(s,p) {
  const v=s.visit
  return !s.lost&&v?.stage==='meeting'&&v.kind==='boss'&&sameHost(s,v)&&!v.result&&!v.bribe&&!v.counter&&offersTour(s,p,v.id)
}
function requestTour(s,id) {
  const p=plantAt(s,id)
  if(!canRequestTour(s,p)) return false
  rivalAccount(p).tourUntil=s.month+tourMonths
  return returnFromVisit(s,siteFor(p).name+' · Zutritt bis '+dateAt(p.rival.tourUntil))
}

// A funded bid counts as an introduction. A token bid cannot buy an audience.
function visitAccess(s,p) {
  const capital=wealth(s),stake=holding(p)
  const bid=p.offer&&p.offer.amount<=s.money&&p.offer.amount>=p.offer.limit*.9?p.offer.amount:0
  const standing=(40-s.network.reputation)/500
  const required=Math.max(0,Math.ceil((.78+standing)*p.ask-stakeValue(p,stake)*1.6-bid))
  const carpet=p.owned||capital>=1.8*p.ask||stake>=40||bid>=p.ask*.9
  const banned=p.owned?0:visitRecord(s,p,'bans')||0
  return {required,carpet,accepted:p.owned||!!p.rival?.deal||p.rival?.trust>=tourTrust||capital>=required,banned:banned>s.month?banned:0}
}

// The receptionist names the person the visitor asked for.
function declinedAppointment(id,s) {
  return (s?siteAt(s,id):sites[id]).owner+' hat leider keine Zeit für Sie.'
}

// Pin the route and car at departure. A promotion or a new car park need not teleport the passenger.
function beginVisit(s,id,kind) {
  if(s.lost||s.visit||!Number.isInteger(id)||!Object.hasOwn(visitRoles,kind)) return false
  const p=plantAt(s,id)
  if(!sites[id]||!p) return false
  const access=visitAccess(s,p)
  if(access.banned||kind==='boss'&&!access.accepted) {
    // Keep the first rejection, even if it happened in the founding month.
    if(!access.banned) {
      const card=rivalDesk(s,p)
      card.door=nextRivalLine(s,p,'snub')
      const refusals=s.visits.refusals??={}
      refusals[id]??=s.month
      hildeRefusal(s,p)
    }
    announce(s,siteAt(s,id).name+' · '+(access.banned?'Hausverbot bis '+dateAt(access.banned):declinedAppointment(id,s)))
    return false
  }
  if(s.fittings[0].buildUntil>s.time) {
    announce(s,'Im Bau')
    return false
  }
  const trip=typeof visitTrip==='function'?visitTrip(s,id):{toCar:4,road:7,toDoor:1.75,total:12.75}
  if(!trip) {
    announce(s,'Durchgang blockiert')
    return false
  }
  const car=directorCars.indexOf(companyCar(s))
  const {office}=rivalDesk(s,p)
  s.visit={id,office,kind,stage:'out',elapsed:0,trip,car,departure:s.month,carpet:access.carpet,counter:0,bribe:0,result:null}
  announce(s,'Geschäftsbesuch · '+siteAt(s,id).name+' · '+visitRoles[kind])
  return true
}

function advanceVisits(s,dt) {
  const v=s.visit
  if(!v||s.lost) return null
  if(v.stage==='meeting') {
    if(v.roadRecovery&&!gateBlocked(s,'visit',directorBody(s))) clearRoadWait(s,v)
    return null
  }

  // A colleague already on the narrow flight has priority on the way down.
  if(v.stage==='out'&&!v.elapsed&&s.briefings?.current&&s.briefings.current.phase!=='walk') return null
  const elapsed=Math.min(v.trip.total,v.elapsed+dt)
  if(s.network.traffic&&typeof visitWhere==='function') {
    const car=directorBody(s),next=directorBody(s,elapsed)
    const moving=next.x!==car.x||next.y!==car.y
    if(moving&&roadGateBlocked(s,'visit',next,dt,v,car)) {
      v.waiting=true
      return null
    }
    if(!moving&&!v.roadRecovery) clearRoadWait(s,v)
    if(v.waiting) delete v.waiting
  }
  v.elapsed=elapsed
  if(v.elapsed<v.trip.total) return null
  if(v.roadRecovery&&v.stage==='out'&&gateBlocked(s,'visit',directorBody(s))) waitToRejoinRoad(s,v)
  else clearRoadWait(s,v)
  if(v.stage==='back') {
    s.visit=null
    announce(s,'Der Chef ist zurück im Büro.')
    return 'home'
  }
  if(!sameHost(s,v)) {
    startVisitReturn(s,v)
    return 'back'
  }
  v.stage='meeting'
  meetingLine(s,v)
  announce(s,siteAt(s,v.id).name+' · '+(v.carpet?'Empfang auf dem roten Teppich':'Ihr Termin beginnt.'))
  return 'meeting'
}

function startVisitReturn(s,v) {
  v.stage='back'
  v.elapsed=0
  if(typeof updateVisitPace==='function') updateVisitPace(s)
}

function returnFromVisit(s,message) {
  const v=s.visit
  if(!v||v.stage!=='meeting') return false
  startVisitReturn(s,v)
  announce(s,message||'Rückfahrt · '+siteAt(s,v.id).name+' → Stammwerk')
  return true
}

// Sell a matching subassembly first. Packaging and workshop supplies make useful first jobs.
function visitProducts(s,id) {
  const m=siteAt(s,id).product
  const parts=m===undefined?[]:partLists[m].map(type=>componentFor(m,type))
  const offers=[...new Set([...parts,1,2,4,0])].filter(item=>
    item!==null&&s.skills.includes(item)&&(!dockMissing(s,item)||freeKits(s,item)))
  return offers.sort((a,b)=>Number(!!freeKits(s,b))-Number(!!freeKits(s,a)))
}

// A controlling stake turns both sales desks into internal freight offices.
function visitTerms(s,v=s.visit) {
  if(!sameHost(s,v)) return {type:'cancelled',issue:'Verhandlung abgebrochen'}
  const p=plantAt(s,v.id),site=siteAt(s,v.id),held=holding(p)
  if(v.kind==='boss') {
    if(p.owned) return {type:'control'}
    const options=[...new Set([10,51-held,100-held])].sort((a,b)=>a-b)
    const qty=options.includes(v.choice)?v.choice:51-held
    return {type:'stake',qty,options,price:p.ask/100,issue:p.offer?'Prüft Gebot':''}
  }
  const sales=v.kind==='sell'
  const material=pactMaterial(p)
  if(p.owned) {
    const from=sales?v.id:0,to=sales?0:v.id
    const product=sales?material:site.product===undefined?0:site.material
    const qty=Math.min(routeCapacity(s,{type:1}),freeStock(s,from,product),depotSpace(s,to))
    const issue=s.network.trips.some(t=>t.from===from&&t.to===to)?'Unterwegs':
      depotSpace(s,to)<=0?'Ziellager voll':!qty?'Keine freie Ware':s.money<tripPrice(s,1)?'Geld fehlt':''
    return {type:'transfer',from,to,product,qty,issue}
  }
  if(sales) {
    // At the sawmill an input log becomes a board. Other workshops release spare raw stock.
    const product=material
    const qty=Math.min(site.lot,p.stock[site.material],s.available[product],storage(s).free)
    const issue=s.purchase?'Wareneingang belegt':!storage(s).free?'Ziellager voll':!qty?'Keine freie Ware':''
    return {type:'materials',product,qty,issue,price:s.materials[product]*(activeAccord(s,p)?.product===null ? .9 : 1)}
  }
  const options=visitProducts(s,v.id)
  const product=options.includes(v.choice)?v.choice:options[0]
  const available=freeKits(s,product)
  const size=Math.max(1,Math.min(3,Math.round(site.lot*plantOutlook(s,p)*s.demand/12)))*24
  if(available) return {type:'goods',product,options,qty:Math.min(size,available),price:s.prices[product],issue:''}
  const qty=Math.max(12,12*Math.floor(size/12/cycleTime(product)))
  const due=s.month+contractMonths(qty,product)
  return {type:'order',product,qty,options,due,price:s.prices[product]*1.15,issue:''}
}

function visitPrice(terms,rate) {
  const sale=terms.type==='order'||terms.type==='goods'
  const unit=Math.round(terms.price*(100+(sale?rate:-rate)))/100
  const cents=terms.type==='stake'?Math.round(terms.price*terms.qty*(100-rate)):Math.round(unit*terms.qty*100)

  // Dispatch settles finished orders to the nearest Mark. Cash deals settle to the Pfennig.
  return {unit,total:terms.type==='order'?Math.round(unit*terms.qty):cents/100,sale}
}

function visitLimit(s,v,personal=true) {
  if(v.bribe) return 15
  const p=plantAt(s,v.id),trust=visitRecord(s,p,'trust')||0
  if(p.rival?.insight>s.month) return 1
  const past=s.network.clients[siteAt(s,v.id).name]
  const reliability=past?Math.max(-3,Math.min(3,past.orders-past.late*3)):0
  return Math.min(15,Math.max(1,3+Math.floor(s.network.reputation/15)+Math.floor(holding(p)/10)+trust+
    reliability+(personal?personalTerms(s,p,v.kind):0)+(p.charter?directorProfile(p).terms:0)+
    (v.carpet?2:0)+(p.rival?.trust||0)+(p.rival?.bought>s.month?10:0)))
}

function bribeTerms(s,terms) {
  const cost=Math.max(2,Math.ceil(terms.price*terms.qty*.02))
  return {cost,fine:25+cost*8,risk:Math.min(85,28+9*s.visits.scandals)}
}

function recordScandal(s,damage) {
  s.visits??=newVisits()
  s.visits.scandals++
  changeReputation(s,-damage)
}

function bribeContact(s) {
  const v=s.visit
  if(s.lost||v?.stage!=='meeting'||v.result||v.bribe) return false
  const terms=visitTerms(s)
  if(terms.issue||!terms.price) return false
  const {cost,fine,risk}=bribeTerms(s,terms)
  if(s.money<cost) return false
  v.bribe=cost
  book(s,-cost,'Bestechung · '+siteAt(s,v.id).name,'capital',plantPoint(v.id))
  if(random(s)*100<risk) {
    recordScandal(s,16)
    fileBrief(s,'bribe',{amount:fine,site:v.id,name:siteAt(s,v.id).name})
    changeTrust(plantAt(s,v.id),-3)
    civicFault(s,12)
    s.visits.bans[v.id]=s.month+6
    s.visits.trust[v.id]=0
    book(s,-fine,'Geldstrafe · '+siteAt(s,v.id).name,'capital',plantPoint(v.id))
    v.result={type:'caught',amount:fine}
    announce(s,siteAt(s,v.id).name+' · Bestechung aufgeflogen · '+mark(fine))
  }
  return true
}

// One binding agreement per visit. Never overwrite another shipment or a queued contract.
function signVisit(s,rate) {
  const v=s.visit
  if(s.lost||v?.stage!=='meeting'||v.result||!visitRates.includes(rate)&&rate!==v.counter) return false
  const p=plantAt(s,v.id),site=siteAt(s,v.id),terms=visitTerms(s)
  const {type,product,qty,issue}=terms
  if(issue||!terms.price) return false
  const {unit,total,sale}=visitPrice(terms,rate)
  if(!sale&&s.money<total) return false
  const limit=visitLimit(s,v)
  if(rate>limit) {
    if(v.counter) v.result={type:'refused'}
    else v.counter=limit
    meetingLine(s,v)
    return false
  }
  if(type==='stake') {
    takeShares(s,p,qty,total)
  } else if(type==='order') {
    selectOrder(s,{name:site.name,price:unit,product,qty,due:terms.due,tender:true,office:v.office,relief:rescueWindow(s,p)})
  } else if(type==='goods') {
    rivalDelivery(s,p,false,rescueWindow(s,p))
    s.components[product]-=qty
    soldAtHome(s,qty,product,{name:site.name})
    recordSales(s,product,qty)
    book(s,total,site.name+' · '+products[product].name+' × '+qty,'sale',shippingBay(s))
  } else {
    const dock=activeDock(s,'Eingang')
    p.stock[site.material]-=qty
    book(s,-total,site.name+' · '+products[product].material+' × '+qty,'material',receivingBay(dock?.x,s))

    // The local works ships its own truck, independent of the selected market supplier.
    scheduleDelivery(s,dock,{cost:total,qty,product,vendor:null,source:v.id})
  }
  v.result={type,amount:total,qty,product}
  meetingLine(s,v)
  if(!v.bribe&&!p.owned) changeTrust(p,1)
  if(!v.bribe) s.visits.trust[v.id]=Math.min(4,(s.visits.trust[v.id]||0)+1)
  announce(s,site.name+' · Vertrag unterzeichnet · '+unitMark(total))
  return true
}

function directVisit(s,command) {
  const v=s.visit
  if(s.lost||v?.stage!=='meeting'||v.result) return false
  const p=plantAt(s,v.id)
  if(!p.owned||p.rival?.incident||!sameHost(s,v)) return false
  const terms=visitTerms(s)
  if(terms.type==='transfer') {
    if(command!=='transfer'||terms.issue||!dispatchTrip(s,terms.from,terms.to,terms.product,1)) return false
    v.result={type:'transfer',qty:terms.qty,product:terms.product}
  } else {
    if(command==='pause') p.open=false
    else if(command==='run') p.open=true
    else if(command==='stock'||command==='market') {
      p.open=true
      p.wholesale=command==='market'
    } else return false
    v.result={type:command}
    announce(s,siteAt(s,v.id).name+' · Weisung erteilt')
  }
  return true
}

// Legacy saves carry no travel record. Validate new route geometry before camera or sprite code sees it.
function validateVisits(s) {
  if(s.visits===undefined) return s.visit==null
  const data=s.visits,v=s.visit
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const validId=n=>natural(n)&&!!sites[n]&&!!plantAt(s,n)
  const table=(o,max)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([key,n])=>
    String(+key)===key&&validId(+key)&&natural(n)&&n<=max)
  if(!data||!validReception(s)||!natural(data.scandals)||!table(data.trust,4)||!table(data.bans,s.month+6)) return false
  if(data.refusals!==undefined&&!table(data.refusals,s.month)) return false
  if(v==null) return true
  const t=v.trip
  if(!validId(v.id)||typeof v.kind!=='string'||!Object.hasOwn(visitRoles,v.kind)||!['out','meeting','back'].includes(v.stage)||
    v.departure!==undefined&&!natural(v.departure)||
    !natural(v.car)||!directorCars[v.car]||typeof v.carpet!=='boolean'||!natural(v.counter)||v.counter>15||
    !natural(v.bribe)||v.choice!==undefined&&(!natural(v.choice)||v.choice>100)) return false
  if(!t||![t.toCar,t.road,t.toDoor,t.total].every(n=>Number.isFinite(n)&&n>0&&n<3600)||
    Math.abs(t.total-t.toCar-t.road-t.toDoor)>1e-5||!Number.isFinite(v.elapsed)||v.elapsed<0||v.elapsed>t.total||
    v.stage==='meeting'&&v.elapsed!==t.total) return false
  const point=(a,size)=>Array.isArray(a)&&a.length===size&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<500)
  if(t.bay!==undefined&&!point(t.bay,2)||t.walk!==undefined&&(!Array.isArray(t.walk)||t.walk.length<2||
    t.walk.length>256||!t.walk.every(q=>point(q,3)))) return false
  const r=v.result
  if(v.stage==='out'&&(r!==null||v.counter||v.bribe)) return false
  if(r===null) return true
  if(!r||!visitResults.includes(r.type)) return false
  const goods=['order','goods','materials','transfer'].includes(r.type)
  const money=goods&&r.type!=='transfer'||r.type==='stake'||r.type==='caught'
  if(money?!Number.isFinite(r.amount)||r.amount<0:r.amount!==undefined) return false
  if((goods||r.type==='stake')&&(!natural(r.qty)||!r.qty||r.qty>100)) return false
  if(goods?!natural(r.product)||!products[r.product]:r.product!==undefined) return false
  return true
}
