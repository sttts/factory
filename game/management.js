'use strict'

// A central team can advise one site while it operates another. Limits are inherited by field.
const mandates={
  production:['Produktionsleitung',['Herta Takt',4,17,5,'Ich sichere den Engpass ab. Vor jeder Pause zähle ich die Kisten nach.'],['Otto Eilig',2,9,4,'Ich rette knappe Termine mit längeren Schichten. Mein Wecker geht vor.']],
  buying:['Einkaufsleitung',['Rosa Vorrat',3,20,5,'Ich halte mehr Reserve. Das bindet Geld. Selbst Kaffee bestelle ich fassweise.'],['Theo Pfennig',1,12,3,'Ich kaufe kleine Lose zum besten Preis. Manchmal warten wir auf den letzten Cent.']],
  sales:['Vertriebsleitung',['Leni Treu',0,14,5,'Stammkunden zuerst. Dafür lasse ich manchen Eilauftrag liegen.'],['Karl Blitz',6,8,4,'Ich nehme auch knappe Aufträge. Meine Visitenkarte ist eine Stoppuhr.']],
  technical:['Technische Direktion',['Emil Öl',5,24,6,'Ich warte früh. Das kostet Maschinenzeit. Mein Sonntagsanzug hat eine Öltasche.'],['Ida Funke',7,11,4,'Ich nutze die Laufzeit aus. Dafür brauche ich manchmal nachts den Schlosser.']]
}
const executiveNames={...mandates,staff:['Personal',...mandates.production.slice(1)]}
const policySteps={
  budget:['Monatsbudget',0,10,25,50,100,250,500,1000,5000,25000],
  stock:['Mindestbestand',0,6,12,24,48,96],
  margin:['Mindestmarge',0,5,10,15,20,30,40,50],
  price:['Preisgrenze',1,2,5,10,20,50,100,500,1000],
  lead:['Lieferpuffer',0,1,2,3,6],
  wage:['Lohn je Neubesetzung',2,3,4,5,6,8,10]
}
const defaultPolicy={budget:250,stock:12,margin:5,price:100,lead:1,wage:4}

// Count successful owner decisions, never view changes, proposed work or automatic deliveries.
const routineRoles=[...Object.keys(executiveNames),'director']
function routines(s) {
  return s.routines??={counts:{},declined:[],days:[]}
}
function manualRoutine(s,role) {
  if(s.lost||s.trial) return
  const r=routines(s),day=Math.floor(s.time)
  r.counts[role]=(r.counts[role]||0)+1
  if(r.days.at(-1)?.day!==day) {
    r.days=r.days.filter(d=>d.day>day-MONTH)
    r.days.push({day,count:0})
  }
  r.days.at(-1).count++
  if(r.takeover&&s.time<r.takeover.at+MONTH) r.takeover.after++
}

function takeoverWork(s,p) {
  const r=routines(s)
  const before=r.days.reduce((n,d)=>n+(d.day>Math.floor(s.time)-MONTH?d.count:0),0)
  r.takeover={id:p.id,at:s.time,before,after:0}
}

function routineSuggested(s,role) {
  if(!s.routines||s.lost||!routineRoles.includes(role)||s.routines.declined.includes(role)) return false
  if(role==='director') {
    if(!s.routines.takeover) return false
    const p=plantAt(s,s.routines.takeover.id)
    return !!p?.owned&&!p.director
  }
  const ready=role==='buying'?careerDone(s,'buying'):s.routines.counts[role]>=2
  return ready&&!supervision(s,0,role)
}

// Reserve at most one lesson per order. A truck can arrive after this lot has shipped.
// The next order counts when all remaining stock is already needed by the running one.
function markManualSupply(s,id) {
  if(careerDone(s,'buying')||s.trial||s.design) return
  const {needed,qty}=stockForecast(s,id)
  const free=qty+inbound(s,0,id)-needed
  let lot
  if(free<0) {
    const main=s.job?.product===id&&activeStations(s).every(p=>p.made<s.job.qty)
    lot=main?s.job:s.lines.find(l=>l.product===id&&l.remaining>0)
  }

  // A workshop making stock can have a raw-material gap while the assembly line awaits its next order.
  if(!lot) {
    lot=s.orderQueue[0]||savedProposal(s,id)
    if(!lot) {
      if(!s.autoOrder||supervision(s,0,'sales')||s.product!==id||s.autoSupply===id||
         free>=automaticOrder(s,id).qty) return
      s.autoSupply=id
      return {auto:true}
    }
    if(lot.product!==id||free>=lot.qty) return
  }
  if(!lot||lot.internal||lot.manualSupply!==undefined&&lot.manualSupply===(lot.since??-1)) return

  // Keep the reservation on the actual run or saved quote. Removing it also cancels the lesson.
  lot.manualSupply=lot.since??-1
  return reserveLesson(s,lot)
}
function reserveLesson(s,lot) {
  lot.lessonId=s.lessonSerial=(s.lessonSerial||0)+1
  return {id:lot.lessonId}
}

// Transfer a reserved purchase to the accepted lot without mutating the market's quote.
function practiceOrder(s,order,source) {
  const saved=savedProposal(s,order.product)
  if(saved?.lessonId&&order===s.contracts[order.product]&&!proposalChanged(s,order.product))
    return {...order,lessonId:saved.lessonId}
  if(s.autoSupply===order.product&&source==='hilde') {
    delete s.autoSupply
    const lessonId=s.lessonSerial=(s.lessonSerial||0)+1
    const booked=supplierPurchases(s).find(p=>p.product===order.product&&p.lesson?.auto)
    if(booked) booked.lesson={id:lessonId}
    return {...order,lessonId}
  }
  return order
}
function receivePractice(s,p) {
  if(p.practice!==true||s.trial||s.design||s.lost||careerDone(s,'buying')) return
  const {product,lesson}=p
  if(lesson?.auto) {
    if(s.autoSupply!==product) return
    if(!s.autoOrder||supervision(s,0,'sales')) {
      delete s.autoSupply
      return
    }
  } else if(lesson&&!lesson.finished) {
    const saved=savedProposal(s,product)
    const lot=[s.job,...s.lines,...s.orderQueue,saved].find(l=>l?.lessonId===lesson.id)
    if(!lot||lot.product!==product||lot===saved&&proposalChanged(s,product)) return
  }
  s.purchasesLearned=(s.purchasesLearned||0)+1
  noteCareerChoice(s,'supply',{product,qty:p.qty||1,lessonId:lesson?.id})
  if(s.purchasesLearned===3) careerFirst(s,'buying',{product,qty:3})
}

function recordDelegation(s,id) {
  if(supervision(s,id,'buying')!==2) return
  const {budget,price}=managementPolicy(s,id)
  if(budget>0&&price>0) careerFirst(s,'delegated',{site:id,name:executive(s,'buying')[0],budget,price})
}

function managementTeam(role) {
  return role==='staff'?'production':role
}
function executive(s,role) {
  const index=s.management?.team[managementTeam(role)]
  if(index) return executiveNames[role][index]
}
function buyerQuotes(s) {
  const current=executive(s,'buying')
  const {committed}=purchaseBudget(s)
  return (current?[current]:mandates.buying.slice(1)).map(([name,,,salary])=>{
    const required=investmentReserve(s,{committed,recurring:current?0:salary})
    return {name,salary,left:bankAmount(s.money-required)}
  })
}

// Count the new salary in the protected monthly bills, once.
function buyerShortfall(s) {
  if(executive(s,'buying')) return 0
  const best=Math.max(...buyerQuotes(s).map(q=>q.left))
  return Math.max(0,-best)
}

// Only compare identical quantities at prices actually available when the order was signed.
function buyingDifference(s,q) {
  if(q.action!=='buy'||s.vendor===s.embargo||q.vendor===s.vendor) return
  return blankCost(s,q.product,q.qty,100,s.vendor)-q.cost
}

// Start each appointment with an empty ledger. Old saves start recording at the next booking.
function managementResult(s,role) {
  const results=s.management.results??={}
  return results[role]??={paid:0,count:0,compared:0,difference:0}
}
function payManagement(s) {
  const salary=managementSalary(s)
  if(!salary) return
  book(s,-salary,'Geschäftsführung','payroll')
  for(const role of Object.keys(s.management.team)) managementResult(s,role).paid+=executive(s,role)[3]
}

function managementSalary(s) {
  return Object.entries(s.management?.team||{}).reduce((sum,[role,i])=>sum+mandates[role][i][3],0)
}
function managementPolicy(s,id) {
  const m=s.management
  return {...defaultPolicy,...m?.policy,...m?.units[id]?.template,...m?.units[id]?.policy}
}
function supervision(s,id,role) {
  return executive(s,role)?s.management.units[id]?.modes[role]||0:0
}
function managementUnit(s,id) {
  const m=s.management??={team:{},policy:{},units:{},reports:[]}
  return m.units[id]??={modes:{},policy:{},month:s.month,spent:0}
}
function appointExecutive(s,id,role,index) {
  if(s.lost||!Object.hasOwn(mandates,role)||!siteOwned(s,id)||!Number.isInteger(index)||index<0||index>2) return
  const unit=managementUnit(s,id)
  if(index) {
    // A replacement may advise first. The predecessor's authority does not transfer.
    if(executive(s,role)&&s.management.team[role]!==index) appointExecutive(s,id,role,0)
    s.management.team[role]=index
    unit.modes[role]||=1
  } else {
    if(role==='production') for(const owner of [s,...s.lines]) delete owner.authority
    delete s.management.team[role]
    if(s.management.results) delete s.management.results[role]
    if(role==='technical') clearCareAssignments(s)
    for(const entry of Object.values(s.management.units)) {
      delete entry.modes[role]
      if(role==='production') {
        delete entry.modes.staff
        delete entry.target
      }
      if(role==='buying') delete entry.batch
    }
  }
}

function setMandate(s,id,role,mode) {
  if(s.lost||!siteOwned(s,id)||![0,1,2].includes(mode)||role==='staff'&&id!==0||
     !executive(s,role)) return false
  const unit=managementUnit(s,id)
  unit.modes[role]=mode
  if(role==='buying') recordDelegation(s,id)
  if(mode!==2) {
    if(role==='buying') delete unit.batch
    if(role==='production') {
      delete unit.target
      if(!id&&!mode) for(const owner of [s,...s.lines]) delete owner.authority
    }
    if(!id&&role==='technical'&&!mode) clearCareAssignments(s)
  }
  return true
}

// A shortlist and edited limits belong to the window. Only a signed appointment changes the company.
function signAppointment(s,id,role,draft,drive) {
  const team=managementTeam(role)
  if(!draft||draft.role!==role||draft.id!==id||!siteOwned(s,id)||s.lost||
     draft.incumbent!==s.management?.team[team]||!mandates[team]?.[draft.index]||
     ![1,2].includes(draft.index)||role==='staff'&&id!==0||
     drive&&!serviceDrives(s).includes(drive)) return false
  for(const [key,value] of Object.entries(draft.limits)) {
    if(!Object.hasOwn(policySteps,key)||policySteps[key].indexOf(value)<1) return false
  }
  appointExecutive(s,id,team,draft.index)
  const unit=managementUnit(s,id)
  Object.assign(unit.policy,draft.limits)
  if(role==='staff') setMandate(s,0,'production',0)
  setMandate(s,id,role,draft.advice?1:2)
  if(drive) drive.careLead=true
  return true
}

// Copy limits only. Local entries remain editable and no roles or costs are transferred.
function copyLimits(s,from,to) {
  if(s.lost||from===to||!siteOwned(s,from)||!siteOwned(s,to)) return false
  managementUnit(s,to).template=managementPolicy(s,from)
  return true
}

function policyRemaining(s,id) {
  const unit=s.management?.units[id]
  return managementPolicy(s,id).budget-(unit?.month===s.month?unit.spent:0)
}
function changeLimit(s,id,key,delta) {
  if(s.lost||!Object.hasOwn(policySteps,key)||id!==-1&&!siteOwned(s,id)) return
  const m=managementUnit(s,id===-1?0:id)
  const policy=id===-1?s.management.policy:m.policy
  if(!delta) delete policy[key]
  else {
    const steps=policySteps[key]
    const next=steps.indexOf(managementPolicy(s,id)[key])+delta
    if(next>0&&next<steps.length) policy[key]=steps[next]
  }

  // Restoring an inherited limit can also put a purchasing mandate into effect.
  if(key==='budget'||key==='price') {
    if(id===-1) for(const unit of Object.keys(s.management.units)) recordDelegation(s,+unit)
    else recordDelegation(s,id)
  }
}

// While customers owe money, protect payroll and power through the first collection plus one repair.
// With no outstanding invoice, keep paid work supplied so it can generate the next receipt.
function buyingReserve(s) {
  if(!s.accounts.length) return 0
  const due=Math.min(...s.accounts.map(a=>a.month))
  return bankAmount(Math.max(1,due-s.month)*(payroll(s)+costOfEnergy(s))+SERVICE_COST)
}

function reorderLimits(s) {
  const m=s.management,u=m?.units[0]
  const {price,budget}={...m?.policy,...u?.template,...u?.policy}
  const left=budget===undefined?Infinity:budget-(u?.month===s.month?u.spent:0)
  const reserve=buyingReserve(s)
  const available=Math.max(0,Math.min(bankAmount(s.money-reserve),left))
  return {price:price??Infinity,left,reserve,available}
}
function reorderIssue(s,id) {
  const {price,left}=reorderLimits(s)
  return offer(s,id)>price?'Preisgrenze':blankCost(s,id,1)>left?'Monatsbudget':''
}

// Proposals are computed from the current save and never mutate it. The screen and daily run share them.
function purchaseVendor(s,product,cover,careful,rule=managementPolicy(s,0)) {
  const candidates=vendors.map((_,i)=>i).filter(i=>i!==s.embargo)
  const timely=i=>motionSeconds(supplierLeadDays(s,product,i))<cover&&offer(s,product,i)<=rule.price
  return careful&&cover!=null?candidates.find(timely)??candidates[0]:candidates[0]
}
function purchaseTerms(s,product,missing,space,cover,careful=s.management.team.buying===1) {
  const rule=managementPolicy(s,0)
  const vendor=purchaseVendor(s,product,cover,careful,rule)
  const qty=Math.min(missing,space,Math.max(12,rule.stock+(careful?24:6)))
  const price=offer(s,product,vendor)
  const cost=blankCost(s,product,qty,100,vendor)
  return {vendor,price,qty,cost}
}

function buyingProposal(s,id,plant,rule,careful,ordered) {
  if(plant) {
    const site=siteFor(plant),m=site.material
    if(!plant.open) return
    if(site.product===undefined) {
      if(s.management.units[id].batch) return
      const qty=Math.min(site.lot*activeHalls(s,plant),depotSpace(s,id))
      const price=supplierUnitCost(m)
      if(qty>0) return {action:'raw',product:m,qty,cost:Math.ceil(qty*price),price,why:'Material fehlt'}
      return
    }
    if(!plant.sourceLocal||!s.available[m]) return
    const stock=plant.stock[m]+inbound(s,id,m)
    const limit=Math.min(site.lot*activeHalls(s,plant),rule.stock+(careful?6:0))

    // Buy one batch for outstanding demand. A completed sale need not trigger a new single kit.
    const {booked,express}=directorOrders(s,plant,site)
    const remaining=plant.wholesale?plant.nextSales+booked+express-plant.finished-Number(plant.started):Infinity
    const qty=Math.min(Math.min(Math.max(1,limit),remaining)-stock,depotSpace(s,id),s.available[m])
    if(qty<=0) return
    const price=s.materials[m]
    if(plant.wholesale&&s.prices[m]<=price+plantUnitFee(m)) return
    return {action:'restock',product:m,qty,cost:Math.round(qty*price*100)/100,price,why:'Material fehlt'}
  }
  for(const {stock,limit,cover,planned} of purchaseNeeds(s,undefined,careful)) {
    const product=stock.id
    if(ordered?.has(product)||dockMissing(s,product)) continue
    const earliest=vendors.findIndex((_,i)=>i!==s.embargo)
    const lead=supplierLeadDays(s,product,earliest)
    const urgent=cover!==null&&cover<=motionSeconds(lead+rule.lead+1)
    if(!urgent&&(planned&&!stock.needed&&cover!==null||stock.qty>rule.stock+(careful?12:0))) continue
    const terms=purchaseTerms(s,product,limit,Math.min(s.available[product],storage(s).free),cover,careful)
    if(!refillReady(s,product,terms.qty,terms.vendor,cover)) continue
    const proposal={action:'buy',product,...terms,why:'Material fehlt'}
    if(!ordered||!limitIssue(s,id,proposal,rule)) return proposal
  }
}

function productionProposal(s,p,rule,careful) {
  if(p) {
    if(!p.open) return
    const site=siteFor(p)
    const target=Math.min(plantDemand(s,p),site.lot*activeHalls(s,p))+(careful?rule.stock:0)
    if(target!==s.management.units[p.id].target) return {action:'buffer',qty:target,why:'Mindestbestand'}
    return
  }
  const queue=s.orderQueue
  const urgent=queue.reduce((best,j)=>!best||j.due<best.due?j:best,null)
  if(urgent&&urgent!==queue[0]&&urgent.due<queue[0].due) {
    return {action:'sort',at:queue.indexOf(urgent),product:urgent.product,why:'Lieferfrist'}
  }
  if(s.cart.stopped&&s.talks) return {action:'stagger',why:'Teilewagen'}
  const delegated=delegatedControl(s)
  if(delegated) return delegated
  const deadline=s.job&&!s.job.spot&&s.job.due-s.month<=rule.lead
  const hours=deadline&&s.mood>=70&&!careful?10:8
  if(s.hours!==hours) {
    const cost=Math.max(0,bankAmount(payroll({...s,hours})-payroll(s)))
    return {action:'hours',cost,qty:hours,why:hours>8?'Lieferfrist':'Stimmung'}
  }
}
function salesProposal(s,p,rule,careful) {
  if(p) {
    const site=siteFor(p),m=site.material
    if(!p.open||!p.wholesale) return
    const supply=site.product===undefined
    const price=supply?s.materials[m]*.88*supplierOutlook(s,m):s.prices[m]
    const cost=supply?supplierUnitCost(m):plantUnitFee(m)+s.materials[m]
    const margin=100*(price-cost)/Math.max(.01,price)
    const {booked,express}=directorOrders(s,p,site)
    const reserve=booked+express+(careful?rule.stock:0)
    const qty=Math.min((supply?p.stock[m]:p.finished)-reserve,supply?plantDemand(s,p):p.nextSales)
    if(qty>0) return {action:'sell',qty,product:m,reserve,rate:price,margin,why:'Verkauf'}
    return
  }
  if(s.job||s.orderQueue.length||s.time-s.lastShipment<=5) return
  let best
  for(const product of s.skills) {
    const order=s.contracts[product]
    if(finishBudget(s,product)||order.declined||quoteTaken(s,order)||!s.available[product]&&!s.stock[product]&&!substitutesOnHand(s,product,0)) continue
    const q=orderCost(s,order)
    if(salesIssue(q)) continue
    const slack=order.due-(q.plan?Math.floor(q.plan.load/MONTH):s.month+q.months)
    if(slack<rule.lead+(careful?1:0)) continue
    const margin=q.net/q.income*100
    const repeat=s.network.clients[order.name]?.contract
    const score=q.net/q.months*(repeat&&careful?1.5:1)
    if(!best||score>best.score) best={action:'contract',product,qty:order.qty,rate:order.price,due:order.due,margin,score,why:'Lieferfrist'}
  }
  return best
}

// Match permanent posts before adding people. A sick or training colleague still owns their place.
function openTrade(s) {
  const {roster}=staffIndex(s),pool=[]
  const main={id:0,product:s.product}
  for(const w of roster) {
    const job=department(w)
    if(coversCrewSlot(s,w,main,job)) pool.push(job)
  }
  for(const job of duties) {
    const index=pool.indexOf(job)
    if(index<0) return job
    pool.splice(index,1)
  }

  // Shared posts only need recruitment when nobody in that trade can cover a line.
  for(const line of s.lines) {
    if(!line.points?.every(Boolean)) continue
    const missing=new Set(lineJobs)
    for(const w of roster) {
      const trade=shiftTrade(w)
      if(missing.has(trade)&&coversCrewSlot(s,w,line,trade)) missing.delete(trade)
      if(!missing.size) break
    }
    if(missing.size) return missing.values().next().value
  }
  const operators=s.objects.filter(o=>departments[o.type]&&!o.stopped&&!(o.buildUntil>s.time)).length
  if(operators>pool.filter(job=>job==='Fertigung').length&&pool.length<operators) return 'Fertigung'
}

function staffingProposal(s) {
  if(readingPost.has(s)||s.workers.length>=staffLimit(s)) return
  const job=openTrade(s)
  if(!job) return

  // Keep the requested minimum through the reply month, even after the advert leaves the paper.
  const pending=s.jobAds?.includes(job)
  const letters=s.applicants.filter(w=>w.job===job)
  const minimum=pending?advertLevel(s,job):letters.find(w=>w.advertised)?.advertLevel??1
  const candidates=letters.filter(w=>!w.interview&&w.ability>=minimum)
  const person=candidates.sort((a,b)=>a.wage-b.wage||b.ability-a.ability)[0]
  const trade=jobs.indexOf(job)
  if(!person) {
    if(!pending&&!letters.length) return {action:'advert',trade,why:'Personal fehlt'}
    return
  }
  const cost=monthlyWage(s,person)

  // A discount cannot hide a high base commitment. Overtime also counts against the ceiling.
  return {action:'recruit',trade,at:person.serial,wage:Math.max(person.wage,cost),cost,why:'Personal fehlt'}
}

// A machine can opt in or out while the technical director is employed. Keep its former automatic setting.
function serviceDrives(s) {
  return [...s.presses,...s.lines,...s.objects.filter(o=>(isFinisher(o.type)||departments[o.type])&&!o.lineId)]
}
function clearCareAssignments(s) {
  for(const drive of serviceDrives(s)) delete drive.careLead
}
function setLocalCare(s,drive,enabled,explicit=false) {
  drive.auto=enabled
  if(explicit&&!enabled) drive.careManual=true
  else delete drive.careManual
  if(supervision(s,0,'technical')) drive.careLead=false
  else delete drive.careLead
}

// A founding choice is just a shortcut to the three existing switches. No director or ongoing mode.
function startRoutines(s,enabled) {
  s.autoBuy=s.autoOrder=enabled
  for(const drive of serviceDrives(s)) setLocalCare(s,drive,enabled)
  delete s.firstDesk
  checkIndependence(s)
}

function careAuthority(s,drive) {
  return (drive.careLead??(drive.auto!==false))?supervision(s,0,'technical'):0
}
function careEnabled(s,drive) {
  return localCare(s,drive)||!!careAuthority(s,drive)
}
function localCare(s,drive) {
  return !drive.careManual&&(drive.auto===true||drive.auto===undefined&&!departments[drive.type]||
    s.workers.some(w=>maintenanceScope(s,w,drive)))
}
function serviceThreshold(s,drive) {
  const threshold=drive.threshold||20
  if(drive.thresholdOverride||threshold!==20||!careAuthority(s,drive)) return threshold
  return s.management.team.technical===1?Math.max(38,threshold):threshold
}

// A quality inspection can require earlier service than the owner's automatic threshold.
function routineCoversWear(s,drive) {
  if(serviceIssue(s,drive)) return false
  if(s.checks.some(c=>c.authority==='Qualitätsaudit')&&activeMachines(s).includes(drive)) return false
  const mode=careAuthority(s,drive)
  return mode?mode===2&&!limitIssue(s,0,{cost:SERVICE_COST}):localCare(s,drive)
}

function proposedDrive(s,q) {
  if(q.line) return s.lines.find(l=>l.id===q.at)
  if(q.asset) return s.objects.find(o=>o.assetId===q.asset&&!o.lineId)
  return s.presses[q.at]
}
function technicalProposal(s,p) {
  if(p) {
    if(!p.open||p.level>=3||p.buildUntil>s.time) return
    const site=siteFor(p),capacity=site.lot*p.level
    if(p.output>=capacity*.9&&plantDemand(s,p)>capacity) {
      return {action:'expand',cost:site.base*p.level,qty:site.lot,why:'Engpass',advice:true}
    }
    return
  }
  if(!s.strike&&!s.incident) {
    for(const drive of serviceDrives(s)) {
      if(!careAuthority(s,drive)||drive.service||drive.removed||drive.buildUntil>s.time) continue
      if(serviceMachine(s,drive)?.health<serviceThreshold(s,drive)) {
        return {action:'service',at:drive.id??s.presses.indexOf(drive),asset:drive.type?drive.assetId:undefined,line:!!drive.id,cost:SERVICE_COST,why:'Wartung'}
      }
    }
  }
  if(protection(s)<3) return {action:'fence',advice:true,cost:3*buildables.fence[1],why:'Gewerbeaufsicht'}
  if(uncovered(s).length||waterProblem(s)) return {action:'air',advice:true,why:'Umweltamt'}
  if(!deviceActive(s,'spares')&&hasTech(s,11)) return {action:'spares',advice:true,cost:devices.spares[1],why:'Wartung'}
}

const decisionLabels={advert:'Stelle ausschreiben',recruit:'Einstellen',restock:'Zukauf',raw:'Rohstoff',sell:'Verkauf',buy:'Einkauf',service:'Wartung',
  buffer:'Lagerziel',contract:'Auftrag',sort:'Warteliste',hours:'Schichtlänge',stagger:'Pausen versetzen',
  pace:'Engpasstakt',expand:'Halle',spares:'Ersatzteillager',air:'Hafen & Umwelt',fence:'Arbeitsschutz'}
const executiveActions={staff:staffingProposal,production:productionProposal,sales:salesProposal,technical:technicalProposal}
function executiveProposal(s,id,role,ordered) {
  const mode=supervision(s,id,role)
  if(!mode||!siteOwned(s,id)||s.lost) return
  const p=plantAt(s,id),rule=managementPolicy(s,id),careful=s.management.team[role]===1
  const proposal=role==='buying'?buyingProposal(s,id,p,rule,careful,ordered):executiveActions[role](s,p,rule,careful)
  if(!proposal) return
  const issue=limitIssue(s,id,proposal,rule)
  const index=s.management.team[managementTeam(role)]
  return {cost:0,...proposal,issue,mode,id,role,index}
}

function limitIssue(s,id,{action,price=0,cost=0,margin=100,wage=0},rule=managementPolicy(s,id)) {
  if(wage>rule.wage) return 'Lohn je Neubesetzung'
  return cost>s.money?'Zu wenig Geld':cost>policyRemaining(s,id)?'Monatsbudget':
    price>rule.price?'Preisgrenze':margin<rule.margin?'Mindestmarge':
    action==='buy'&&cost>reorderLimits(s).available?'Betriebsreserve':''
}

function decisionKey(q) {
  return [q.role,q.id,q.action,q.field,q.value,q.index,q.mode,q.product,q.at,q.line,q.asset,q.qty,q.vendor,q.price,q.rate,q.due,q.trade,
    q.reserve,q.wage,Math.round(q.cost*100)].join('-')
}

const decisionReasons=['Personal fehlt','Material fehlt','Mindestbestand','Lieferfrist','Stimmung','Verkauf','Engpass','Wartung',
  'Gewerbeaufsicht','Umweltamt','Pressen','Fertigung','Teilewagen','Packtisch','Stapler']

function reserveBudget(s,id,cost) {
  const unit=managementUnit(s,id)
  if(unit.month!==s.month) {unit.month=s.month;unit.spent=0}
  unit.spent=Math.round((unit.spent+cost)*100)/100
}

// A new monthly wage reserves budget on appointment. Payroll remains the only cash entry.
function reportDecision(s,q,amount) {
  const {id,role,action,qty=0}=q
  const result=managementResult(s,managementTeam(role))
  result.count++
  const difference=buyingDifference(s,q)
  if(difference!==undefined) {
    result.compared++
    result.difference+=difference
  }
  const wage=['recruit','hours'].includes(action)?q.cost:0
  reserveBudget(s,id,wage||Math.max(0,-amount))
  const log=s.management.reports
  const index=q.index||s.management.team[role]
  const why=q.why||'Material fehlt'
  const last=log[0]
  if(last&&last.month===s.month&&last.id===id&&last.action===action&&last.why===why&&
     last.index===index&&last.role===role&&!wage&&!last.wage&&q.trade===undefined) {
    last.qty+=qty
    last.amount+=amount
    last.count++
  } else log.unshift({month:s.month,id,role,index,action,qty,amount,count:1,why,trade:q.trade,wage})
  if(log.length>60) log.pop()
}

function executeProposal(s,q,once=false) {
  if(!q) return false
  const live=executiveProposal(s,q.id,q.role)
  if(!live||decisionKey(live)!==decisionKey(q)) return false
  return commitProposal(s,live,once)
}

function commitProposal(s,q,once=false) {
  if(!q||s.lost||q.cost>s.money||!once&&(q.issue||q.mode!==2||q.advice)) return false
  const {id,product,qty,action}=q
  const p=plantAt(s,id),cash=s.money,unit=managementUnit(s,id)
  switch(action) {
    case 'advert':advertiseJob(s,jobs[q.trade],true);break
    case 'recruit': {
      const i=s.applicants.findIndex(w=>w.serial===q.at)
      if(!hire(s,i,true)) return false
      break
    }
    case 'buy': {
      const current=s.vendor
      chooseVendor(s,q.vendor)
      const ordered=orderMaterials(s,qty,product,true)
      s.vendor=current
      if(!ordered) return false
      break
    }
    case 'restock':
      p.stock[product]+=qty
      s.available[product]-=qty
      p.net-=q.cost
      book(s,-q.cost,siteFor(p).name+' · Einkauf','material',plantPoint(id),id)
      break
    case 'raw':
      if(once) manualRoutine(s,'director')
      unit.batch={month:s.month+1,qty,cost:q.cost}
      return true
    case 'sell':
      if(siteFor(p).product===undefined) sellDepot(s,id,product,qty)
      else sellFinished(s,p,q.reserve)
      break
    case 'contract':selectOrder(s,s.contracts[product],'manager');break
    case 'buffer':unit.target=qty;break
    case 'sort':s.orderQueue.unshift(...s.orderQueue.splice(q.at,1));break
    case 'pace': {
      const line=q.line?s.lines.find(l=>l.id===q.line):null
      const owner=line||s
      if(q.line&&!line||!owner.authority?.[q.field]) return false
      if(!changeControl(s,line,q.field,q.value,q)) return false
      break
    }
    case 'stagger':sharedBreaks(s,false,once);break
    case 'hours':s.hours=qty;break
    case 'service': {
      const drive=proposedDrive(s,q)
      if(!drive||serviceIssue(s,drive)) return false
      service(s,drive,true)
      break
    }
    case 'expand':enlargePlant(s,p);break
    default:return false
  }
  if(once) manualRoutine(s,id?'director':q.role)
  reportDecision(s,q,Math.round((s.money-cash)*100)/100)
  return true
}

// A raw supplier orders one batch in advance. Settlement uses only material actually processed.
function releaseBatch(s,p,qty,price,fee) {
  const unit=s.management?.units[p.id]
  if(!supervision(s,p.id,'buying')) {
    if(unit) delete unit.batch
    return qty
  }
  const batch=unit.batch
  if(!batch||batch.month!==s.month) return 0
  delete unit.batch
  const n=Math.min(qty,batch.qty)
  const cost=Math.ceil(n*price-(siteFor(p).material?Math.min(n,p.stock[0])*.92:0))
  if(!n||cost>batch.cost||cost+fee>s.money) return 0
  reportDecision(s,{id:p.id,role:'buying',action:'raw',qty:n},-cost)
  return n
}

// One daily pass is sufficient. There is no work on the hot path for games without management.
function runExecutives(s) {
  if(!s.management||s.lost) return
  for(const [key,unit] of Object.entries(s.management.units)) {
    const id=Number(key)
    for(const role of Object.keys(unit.modes)) {
      if(unit.modes[role]!==2||s.trial&&role==='sales'&&id===0) continue
      if(id===0&&role==='buying') {
        const ordered=new Set()
        let proposal
        while((proposal=executiveProposal(s,id,role,ordered))&&commitProposal(s,proposal)) ordered.add(proposal.product)
      } else commitProposal(s,executiveProposal(s,id,role))
    }
  }
}

function validateManagement(s,fail) {
  const m=s.management
  const dict=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const valid=(o,fn)=>dict(o)&&Object.entries(o).every(([k,v])=>fn(k,v))
  const policy=o=>valid(o,(k,v)=>Object.hasOwn(policySteps,k)&&Number.isFinite(v)&&policySteps[k].includes(v))
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const money=n=>Number.isFinite(n)&&natural(Math.round(n*100))&&bankAmount(n)===n
  const r=s.routines
  if(r!==undefined) {
    if(!dict(r)||!valid(r.counts,(role,n)=>routineRoles.includes(role)&&natural(n))||
       !Array.isArray(r.declined)||r.declined.length>routineRoles.length||!r.declined.every(role=>routineRoles.includes(role))||
       !Array.isArray(r.days)||r.days.length>MONTH||r.days.some(d=>!natural(d?.day)||!natural(d.count))) fail()
    const t=r.takeover,f=t?.first
    if(t!==undefined&&(!natural(t?.id)||!t.id||!addresses[t.id]||!Number.isFinite(t.at)||t.at<0||t.at>s.time||
       !natural(t.before)||!natural(t.after))) fail()
    if(f!==undefined&&(!['production','sales','dispatch'].includes(f?.action)||!natural(f.qty)||!natural(f.month))) fail()

    // A replacement owner keeps the workshop address, never our director's report.
    if(t&&!siteOwned(s,t.id)) delete r.takeover
  }
  if(m===undefined) return
  if(!dict(m)||!policy(m.policy)||!dict(m.units)||!Array.isArray(m.reports)||m.reports.length>60||
    !valid(m.team,(k,v)=>Object.hasOwn(mandates,k)&&[1,2].includes(v))) fail()
  if(m.team.technical&&serviceDrives(s).some(d=>d.careLead!==undefined&&typeof d.careLead!=='boolean')) fail()
  if(m.results!==undefined&&!valid(m.results,(role,r)=>Object.hasOwn(m.team,role)&&dict(r)&&
     natural(r.paid)&&natural(r.count)&&natural(r.compared)&&r.compared<=r.count&&Number.isSafeInteger(r.difference))) fail()
  for(const [key,u] of Object.entries(m.units)) {
    if(String(+key)!==key||!siteOwned(s,+key)||!dict(u)||!policy(u.policy)||!natural(u.month)||
      !Number.isFinite(u.spent)||u.spent<0||!valid(u.modes,(k,v)=>
        (k==='staff'?key==='0'&&m.team.production:Object.hasOwn(m.team,k))&&[0,1,2].includes(v))) fail()
    if(u.template!==undefined&&!policy(u.template)) fail()
    if(u.target!==undefined&&!natural(u.target)) fail()
    if(u.batch!==undefined&&(!natural(u.batch?.qty)||!natural(u.batch.cost)||u.batch.month!==s.month+1)) fail()
  }
  for(const r of m.reports) {
    if(!r||!decisionReasons.includes(r.why)||!natural(r.id)||!addresses[r.id]||!Object.hasOwn(executiveNames,r.role)||![1,2].includes(r.index)||
       r.trade!==undefined&&(!natural(r.trade)||!jobs[r.trade])||r.wage!==undefined&&!money(r.wage)||
       !natural(r.month)||!natural(r.qty)||!natural(r.count)||!Number.isFinite(r.amount)||!Object.hasOwn(decisionLabels,r.action)) fail()
  }
}
