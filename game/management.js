'use strict'

// A central team can advise one site while it operates another. Limits are inherited by field.
const mandates={
  production:['Produktionsleitung',['Herta Takt',4,17,5,'Ich sichere den Engpass ab. Vor jeder Pause zähle ich die Kisten nach.'],['Otto Eilig',2,9,4,'Ich rette knappe Termine mit längeren Schichten. Mein Wecker geht vor.']],
  buying:['Einkaufsleitung',['Rosa Vorrat',3,20,5,'Ich halte mehr Reserve. Das bindet Geld. Selbst Kaffee bestelle ich fassweise.'],['Theo Pfennig',1,12,3,'Ich kaufe kleine Lose zum besten Preis. Manchmal warten wir auf den letzten Cent.']],
  sales:['Vertriebsleitung',['Leni Treu',0,14,5,'Stammkunden zuerst. Dafür lasse ich manchen Eilauftrag liegen.'],['Karl Blitz',6,8,4,'Ich nehme auch knappe Aufträge. Meine Visitenkarte ist eine Stoppuhr.']],
  technical:['Technische Direktion',['Emil Öl',5,24,6,'Ich warte früh. Das kostet Maschinenzeit. Mein Sonntagsanzug hat eine Öltasche.'],['Ida Funke',7,11,4,'Ich nutze die Laufzeit aus. Dafür brauche ich manchmal nachts den Schlosser.']]
}
const policySteps={
  budget:['Monatsbudget',0,10,25,50,100,250,500,1000,5000,25000],
  stock:['Mindestbestand',0,6,12,24,48,96],
  margin:['Mindestmarge',0,5,10,15,20,30,40,50],
  price:['Preisgrenze',1,2,5,10,20,50,100,500,1000],
  lead:['Lieferpuffer',0,1,2,3,6]
}
const defaultPolicy={budget:250,stock:12,margin:5,price:100,lead:1}
function executive(s,role) {
  const index=s.management?.team[role]
  if(index) return mandates[role][index]
}
function managementSalary(s) {
  return Object.entries(s.management?.team||{}).reduce((sum,[role,i])=>sum+mandates[role][i][3],0)
}
function managementPolicy(s,id) {
  const m=s.management
  return {...defaultPolicy,...m?.policy,...m?.units[id]?.policy}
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
    s.management.team[role]=index
    unit.modes[role]||=1
  } else {
    delete s.management.team[role]
    for(const entry of Object.values(s.management.units)) {
      delete entry.modes[role]
      if(role==='buying') delete entry.batch
    }
  }
}

function policyRemaining(s,id) {
  const unit=s.management?.units[id]
  return managementPolicy(s,id).budget-(unit?.month===s.month?unit.spent:0)
}
function changeLimit(s,id,key,delta) {
  if(s.lost||!Object.hasOwn(policySteps,key)||id!==-1&&!siteOwned(s,id)) return
  const m=managementUnit(s,id===-1?0:id)
  const policy=id===-1?s.management.policy:m.policy
  if(!delta) {delete policy[key];return}
  const steps=policySteps[key]
  const next=steps.indexOf(managementPolicy(s,id)[key])+delta
  if(next>0&&next<steps.length) policy[key]=steps[next]
}

// Proposals are computed from the current save and never mutate it. The screen and daily run share them.
function purchaseTerms(s,product,missing,space,cover) {
  const careful=s.management.team.buying===1
  const rule=managementPolicy(s,0)
  const dock=activeDock(s,'Eingang')
  const candidates=vendors.map((_,i)=>i).filter(i=>i!==s.embargo)
  const timely=i=>motionSeconds(deliveryDays(i,dock))<cover&&offer(s,product,i)<=rule.price
  const vendor=careful&&cover!=null?candidates.find(timely)??candidates[0]:candidates[0]
  const qty=Math.min(missing,space,Math.max(12,rule.stock+(careful?24:6)))
  const price=offer(s,product,vendor)
  const cost=blankCost(s,product,qty,100,vendor)
  return {vendor,price,qty,cost}
}

function buyingProposal(s,id,plant,rule,careful) {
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
    const qty=Math.min(Math.max(1,limit)-stock,depotSpace(s,id),s.available[m])
    if(qty<=0||plant.finished>=plantDemand(s,plant)) return
    const price=s.materials[m]
    if(plant.wholesale&&s.prices[m]<=price+plantUnitFee(m)) return
    return {action:'restock',product:m,qty,cost:Math.round(qty*price*100)/100,price,why:'Material fehlt'}
  }
  if(s.purchase) return
  const productsNeeded=new Set([s.job?.product,...s.lines.filter(l=>l.remaining).map(l=>l.product)])
  for(const product of productsNeeded) {
    if(product==null||dockMissing(s,product)) continue
    const {needed,qty:stock,cover}=stockForecast(s,product)
    const missing=needed-stock-inbound(s,0,product)
    if(missing<1||stock>rule.stock+(careful?12:0)) continue
    const terms=purchaseTerms(s,product,missing,Math.min(s.available[product],storage(s).free),cover)
    if(terms.qty>0) return {action:'buy',product,...terms,why:'Material fehlt'}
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
  if(s.job&&(s.productionMode||'push')==='push') return {action:'pace',why:stages[paceSetter(s)].name}
  const deadline=s.job&&!s.job.spot&&s.job.due-s.month<=rule.lead
  const hours=deadline&&s.mood>=70&&!careful?10:8
  if(s.hours!==hours) return {action:'hours',qty:hours,why:hours>8?'Lieferfrist':'Stimmung'}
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
    if(qty>0) return {action:'sell',qty,product:m,reserve,margin,why:'Verkauf'}
    return
  }
  if(s.job||s.orderQueue.length||s.time-s.lastShipment<=5) return
  let best
  for(const product of s.skills) {
    const order=s.contracts[product]
    if(quoteTaken(s,order)||dockMissing(s,product)||!s.available[product]&&!s.stock[product]) continue
    const q=orderCost(s,order)
    if(q.plan?.risk||q.plan?.issue||q.plan?.late||q.net<=0) continue
    const slack=order.due-(q.plan?Math.floor(q.plan.load/MONTH):s.month+q.months)
    if(slack<rule.lead+(careful?1:0)) continue
    const margin=q.net/q.income*100
    const repeat=s.network.clients[order.name]?.contract
    const score=q.net/Math.max(1,q.months)*(repeat&&careful?1.5:1)
    if(!best||score>best.score) best={action:'contract',product,qty:order.qty,margin,score,why:'Lieferfrist'}
  }
  return best
}
function technicalProposal(s,p,rule,careful) {
  if(p) {
    if(!p.open||p.level>=3||p.buildUntil>s.time) return
    const site=siteFor(p),capacity=site.lot*p.level
    if(p.output>=capacity*.9&&plantDemand(s,p)>capacity) {
      return {action:'expand',cost:site.base*p.level,qty:site.lot,why:'Engpass',advice:true}
    }
    return
  }
  const index=s.presses.findIndex(p=>!p.removed&&!p.service&&p.health<(careful?38:20))
  if(index!==-1&&!s.strike&&!s.incident) return {action:'service',at:index,cost:SERVICE_COST,why:'Wartung'}
  if(protection(s)<3) return {action:'fence',advice:true,cost:3*buildables.fence[1],why:'Gewerbeaufsicht'}
  if(uncovered(s).length||waterProblem(s)) return {action:'air',advice:true,why:'Umweltamt'}
  if(!deviceActive(s,'spares')&&hasTech(s,11)) return {action:'spares',advice:true,cost:devices.spares[1],why:'Wartung'}
}

const decisionLabels={restock:'Zukauf',raw:'Rohstoff',sell:'Verkauf',buy:'Einkauf',service:'Wartung',
  buffer:'Lagerziel',contract:'Auftrag',sort:'Warteliste',hours:'Schichtlänge',stagger:'Pausen versetzen',
  pace:'Engpasstakt',expand:'Halle',spares:'Ersatzteillager',air:'Hafen & Umwelt',fence:'Arbeitsschutz'}
const executiveActions={production:productionProposal,sales:salesProposal,technical:technicalProposal}
function executiveProposal(s,id,role) {
  const mode=supervision(s,id,role)
  if(!mode||!siteOwned(s,id)||s.lost) return
  const p=plantAt(s,id),rule=managementPolicy(s,id),careful=s.management.team[role]===1
  const proposal=role==='buying'?buyingProposal(s,id,p,rule,careful):executiveActions[role](s,p,rule,careful)
  if(!proposal) return
  const issue=limitIssue(s,id,proposal,rule)
  return {cost:0,...proposal,issue,mode,id,role}
}

function limitIssue(s,id,{price=0,cost=0,margin=100},rule=managementPolicy(s,id)) {
  return cost>s.money?'Zu wenig Geld':cost>policyRemaining(s,id)?'Monatsbudget':
    price>rule.price?'Preisgrenze':margin<rule.margin?'Mindestmarge':''
}

function decisionKey(q) {
  return [q.role,q.id,q.action,q.product,q.at,q.qty,q.vendor,Math.round(q.cost*100)].join('-')
}

const decisionReasons=['Material fehlt','Mindestbestand','Lieferfrist','Stimmung','Verkauf','Engpass','Wartung',
  'Gewerbeaufsicht','Umweltamt','Pressen','Teilewagen','Packtisch','Stapler']

// Log actual commitments only. A single approval spends no more than the displayed amount.
function reportDecision(s,q,amount) {
  const {id,role,action,qty=0}=q,unit=managementUnit(s,id)
  if(unit.month!==s.month) {unit.month=s.month;unit.spent=0}
  if(amount<0) unit.spent-=amount
  const log=s.management.reports
  const index=s.management.team[role]
  const why=q.why||'Material fehlt'
  const last=log[0]
  if(last&&last.month===s.month&&last.id===id&&last.action===action&&last.why===why&&last.index===index&&last.role===role) {
    last.qty+=qty
    last.amount+=amount
    last.count++
  } else log.unshift({month:s.month,id,role,index,action,qty,amount,count:1,why})
  if(log.length>60) log.pop()
}

function executeProposal(s,q,once=false) {
  if(!q||s.lost||q.cost>s.money||!once&&(q.issue||q.mode!==2||q.advice)) return false
  if(once) {
    const current=executiveProposal(s,q.id,q.role)
    if(!current||decisionKey(current)!==decisionKey(q)) return false
  }
  const {id,product,qty,action}=q
  const p=plantAt(s,id),cash=s.money,unit=managementUnit(s,id)
  switch(action) {
    case 'buy': {
      const current=s.vendor
      chooseVendor(s,q.vendor)
      const ordered=orderMaterials(s,qty,product)
      s.vendor=current
      if(!ordered) return false
      break
    }
    case 'restock':
      p.stock[product]+=qty
      s.available[product]-=qty
      p.net-=q.cost
      book(s,-q.cost,siteFor(p).name+' · Einkauf','expense',plantPoint(id),id)
      break
    case 'raw':
      unit.batch={month:s.month+1,qty,cost:q.cost}
      return true
    case 'sell':
      if(siteFor(p).product===undefined) sellDepot(s,id,product,qty)
      else sellFinished(s,p,q.reserve)
      break
    case 'contract':selectOrder(s,s.contracts[product]);break
    case 'buffer':unit.target=qty;break
    case 'sort':s.orderQueue.unshift(...s.orderQueue.splice(q.at,1));break
    case 'pace':s.productionMode='rope';break
    case 'stagger':sharedBreaks(s,false);break
    case 'hours':s.hours=qty;break
    case 'service':
      if(serviceIssue(s,s.presses[q.at])) return false
      service(s,s.presses[q.at])
      break
    case 'expand':enlargePlant(s,p);break
    default:return false
  }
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
      executeProposal(s,executiveProposal(s,id,role))
    }
  }
}

function validateManagement(s,fail) {
  const m=s.management
  if(m===undefined) return
  const dict=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const valid=(o,fn)=>dict(o)&&Object.entries(o).every(([k,v])=>fn(k,v))
  const policy=o=>valid(o,(k,v)=>Object.hasOwn(policySteps,k)&&Number.isFinite(v)&&policySteps[k].includes(v))
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  if(!dict(m)||!policy(m.policy)||!dict(m.units)||!Array.isArray(m.reports)||m.reports.length>60||
    !valid(m.team,(k,v)=>Object.hasOwn(mandates,k)&&[1,2].includes(v))) fail()
  for(const [key,u] of Object.entries(m.units)) {
    if(String(+key)!==key||!siteOwned(s,+key)||!dict(u)||!policy(u.policy)||!natural(u.month)||
      !Number.isFinite(u.spent)||u.spent<0||!valid(u.modes,(k,v)=>Object.hasOwn(m.team,k)&&[0,1,2].includes(v))) fail()
    if(u.target!==undefined&&!natural(u.target)) fail()
    if(u.batch!==undefined&&(!natural(u.batch?.qty)||!natural(u.batch.cost)||u.batch.month!==s.month+1)) fail()
  }
  for(const r of m.reports) {
    if(!r||!decisionReasons.includes(r.why)||!natural(r.id)||!addresses[r.id]||!Object.hasOwn(mandates,r.role)||![1,2].includes(r.index)||
       !natural(r.month)||!natural(r.qty)||!natural(r.count)||!Number.isFinite(r.amount)||!Object.hasOwn(decisionLabels,r.action)) fail()
  }
}
