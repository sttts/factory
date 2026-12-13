'use strict'

// The diary observes existing decisions. It never advances an order, alters a price or draws market randomness.
const factoryTales=new Map()
function tale(id,section,route,months,open,settle,priority=1) {
  factoryTales.set(id,{id,section,route,months,open,settle,priority})
}

// Keep the original speaker and level even after a transfer, promotion or name change.
function personalTale(id,route,months,match,settle,priority) {
  tale(id,'staff',route,months,(s,spoken=recentSubjects(s))=>{
    const w=freshSource(s.workers,worker=>match(s,worker),worker=>'worker/'+worker.serial,spoken)
    return w&&{serial:w.serial,name:w.name,ability:w.ability}
  },(s,e)=>settle(s,s.workers.find(w=>w.serial===e.serial),e),priority)
}

personalTale('evening','shift',2,s=>s.hours>8,s=>s.hours<=8,3)
personalTale('envelope','shift',3,s=>s.wage<100,s=>s.wage>=100,3)
personalTale('course','crew',4,(s,w)=>w.ability<4&&w.joined>0,(s,w,e)=>w.ability>e.ability)
personalTale('coat','shift',3,(s,w)=>w.trait===2&&s.smoking==='Verbot',s=>s.smoking!=='Verbot',2)
personalTale('bench','safety',4,(s,w)=>w.job==='Verpackung'&&!count(s,'seat'),s=>count(s,'seat')>0)
personalTale('lunch','canteen',2,(s,w)=>w.job==='Lager'&&s.mood<70&&s.dinner?.month!==s.month,(s,w,e)=>s.dinner?.month>=e.month,2)
personalTale('veteran','crew',12,(s,w)=>s.month-w.joined>=60&&w.ability<5,(s,w,e)=>w.ability>e.ability)
personalTale('union','shift',4,s=>s.union&&!activePact(s),s=>!!activePact(s),3)
personalTale('listening','crew',3,(s,w)=>!!w.request,(s,w,e)=>w.answerMonth>=e.month&&w.heard,3)
personalTale('apprentice','hire',6,(s,w)=>w.interview?.asked.length===2&&w.joined>=s.month-1,
  (s,w,e)=>w.ability>e.ability||w.goodwill>0,3)

// Test the same equipment on the way out. Selling a faulty machine is not a repair.
const deskNote=condition=>condition?{}:null
tale('knock','desk','press0',2,s=>deskNote(!s.presses[0].removed&&s.presses[0].health<40),
  s=>!s.presses[0].removed&&s.presses[0].health>=70,2)
tale('gauge','desk','press1',2,s=>deskNote(!s.presses[1].removed&&!s.presses[1].auto),
  s=>!s.presses[1].removed&&s.presses[1].auto)
tale('delay','desk','cart',3,s=>deskNote(s.doors.size===1&&s.talks&&s.cart.waits>0),
  s=>s.doors.size>1||!s.talks,2)
tale('empty','desk','market',2,s=>s.job&&s.presses.some(p=>p.state==='Material fehlt')&&!s.stock[s.product]&&!nextSupply(s,s.product)&&
  {product:s.product,client:s.job.name,due:s.job.due},
  (s,e)=>s.stock[e.product]>0||!!nextSupply(s,e.product),3)
tale('cushion','desk','storage',6,s=>deskNote(s.waiting>=2&&!count(s,'buffer')),s=>count(s,'buffer')>0)
tale('night','desk','safety',12,s=>deskNote(s.incident?.kind==='Stromausfall'&&!count(s,'gen')),s=>count(s,'gen')>0,4)
tale('red','desk','bank',2,s=>deskNote(s.money<0),s=>s.money>=0,4)
tale('ink','desk','bank',12,s=>s.debt>0&&{value:s.debt},(s,e)=>s.debt<e.value)
tale('drawing','desk','lab',12,s=>s.research&&{value:s.research.id},(s,e)=>hasTech(s,e.value))
tale('lawyer','desk','patents',6,s=>deskNote(s.completedResearch!=null&&!s.patents?.lawyers),s=>s.patents?.lawyers>0)

// A repeat customer is identified by its account and original invoice, never by its row in the list.
function customerTale(id,route,months,match,settle) {
  tale(id,'client',route,months,(s,spoken=recentSubjects(s))=>{
    const clients=s.network.clients
    const name=freshSource(Object.keys(clients),key=>{
      const c=clients[key],invoice=c.history?.[0]
      return invoice&&match(c,invoice,s)
    },key=>'customer/'+key,spoken)
    if(!name) return
    const c=clients[name],invoice=c.history[0]
    return {name,product:invoice.product,orders:c.orders,late:c.late||0,invoice:invoice.month,qty:invoice.qty,...modelFields(invoice)}
  },(s,e)=>settle(s.network.clients[e.name],e,s),2)
}
customerTale('sample','product',8,c=>c.orders===1,(c,e)=>c.orders>e.orders)
customerTale('second','clients',6,c=>c.orders>=2&&!c.contract,c=>!!c.contract)
customerTale('watch','order',10,(c,i)=>i.late,(c,e)=>c.orders>e.orders&&c.late===e.late)
customerTale('crate','clients',12,(c,i)=>i.qty<=36,(c,e)=>c.orders>e.orders&&c.history[0].qty>e.qty)
customerTale('returns','product',18,(c,i)=>i.qty>=72,(c,e)=>c.orders>e.orders&&c.history[0].product===e.product)
customerTale('colour','lab',24,(c,i,s)=>i.product===0&&!s.skills.includes(2),(c,e,s)=>s.skills.includes(2))
customerTale('catalogue','product',18,(c,i,s)=>s.skills.length>=3,(c,e)=>c.orders>e.orders&&c.history[0].product!==e.product)
customerTale('season','clients',8,(c,i,s)=>c.contract&&!c.contract.renewal&&c.contract.end-s.month<=c.contract.interval,
  (c,e)=>!!c.contract&&(c.contract.start>e.month||!!c.contract.renewal))
customerTale('depot','rail',18,(c,i,s)=>c.orders>=3&&hasTech(s,railTech)&&!s.rail,(c,e,s)=>s.rail?.received>0)
customerTale('yearbook','clients',24,(c,i,s)=>s.month-i.month>=12,(c,e)=>c.orders>e.orders)

// A site can change hands. Remember the sign, the proprietor and the original charter together.
function neighbourTale(id,months,match,settle,priority=2) {
  tale(id,'rival','region',months,(s,spoken=recentSubjects(s))=>{
    const p=freshSource(s.network.plants,p=>p.open&&match(p,s),firmVoice,spoken)
    if(!p) return
    const site=siteFor(p)
    return {site:p.id,opens:p.charter?.opens??0,kind:p.charter?.kind??p.id,variant:p.charter?.variant??0,
      name:site.owner,firm:site.name,level:p.level,shares:holding(p)}
  },(s,e)=>settle(plantAt(s,e.site),s,e),priority)
}
neighbourTale('chair',24,(p,s)=>!p.owned&&visitRecord(s,p,'refusals')!=null,p=>p.owned,3)
neighbourTale('bid',6,p=>!p.owned&&p.offer,p=>p.owned,4)
neighbourTale('vote',24,p=>holding(p)>0&&!p.owned,p=>holding(p)>=51)
neighbourTale('keys',12,p=>p.owned&&!p.director,p=>!!p.director)
neighbourTale('roof',24,p=>p.owned&&p.level<3,(p,s,e)=>activeHalls(s,p)>e.level)
neighbourTale('handshake',12,p=>!p.owned&&p.rival?.trust>0&&p.rival.trust<tourTrust,p=>p.rival?.trust>=tourTrust)
neighbourTale('tour',6,p=>!p.owned&&p.rival?.trust>=tourTrust&&!p.rival.tourUntil,(p,s,e)=>p.rival?.tourUntil>e.month)
neighbourTale('rescue',6,(p,s)=>!p.owned&&p.rival?.cash<0&&visitRecord(s,p,'refusals')!=null,p=>p.rival?.cash>=0,3)
neighbourTale('nameplate',36,p=>p.id===1&&!p.owned&&!holding(p),p=>holding(p)>0,1)
neighbourTale('sister',36,p=>p.owned&&holding(p)<100,p=>holding(p)===100)

// Only public subjects can reach a reader's letter. Nothing learned in a private meeting is printed.
tale('fence','town','safety',3,s=>deskNote(protection(s)<3),s=>protection(s)>=3)
tale('wind','town','exhaust',3,s=>deskNote(s.fumes>15),s=>s.fumes<=15,3)
tale('river','town','water',6,s=>s.water.pollution>25&&{value:s.water.pollution},(s,e)=>s.water.pollution<e.value,3)
tale('well','town','water',6,s=>deskNote(s.water.well&&s.water.level<65),s=>!s.water.well,2)
tale('filter','town','water',12,s=>deskNote(year(s)>=1970&&s.water.last.smoke>0&&!count(s,'filter')),s=>count(s,'filter')>0)
tale('return','town','tax',6,s=>deskNote(s.declaration<100),s=>s.declaration===100,3)
tale('fire','town','mayor',12,s=>deskNote(s.incident?.kind==='Feuer'&&s.mayor?.met!==s.month),(s,e)=>s.mayor?.action==='donate'&&s.mayor.met>=e.month,4)
tale('paws','town','mayor',12,s=>deskNote(s.mayor?.action==='shelter'),(s,e)=>s.mayor?.action==='shelter'&&s.mayor.met>e.month)
tale('balcony','town','mayor',6,s=>deskNote(s.mayor?.remaining>0&&s.mayor.met!==s.month),(s,e)=>s.mayor?.met>=e.month&&!!civicActions[s.mayor.action]?.donation,3)
tale('launch','town','water',36,s=>deskNote(s.skills.includes(14)&&!hasDock(s)),s=>hasDock(s))

// Preserve the original sign even when a successor moves into the same building.
function sameTaleSubject(s,e) {
  switch(factoryTales.get(e.id).section) {
    case 'staff': return s.workers.some(w=>w.serial===e.serial)
    case 'client': return Object.hasOwn(s.network.clients,e.name)
    case 'rival': {
      const p=plantAt(s,e.site)
      return p?.open&&e.kind===(p.charter?.kind??p.id)&&e.variant===(p.charter?.variant??0)&&
        e.opens===(p.charter?.opens??0)&&siteFor(p).owner===e.name
    }
    default: return true
  }
}

// A month is a deadline. An action during the last month still counts, even before the next payroll.
function taleOutcome(s,e) {
  if(e.end!=null) return e.result
  if(!sameTaleSubject(s,e)) return 'gone'
  const rule=factoryTales.get(e.id)
  if(e.id==='empty'&&(s.job?.name!==e.client||s.job.due!==e.due)) return 'gone'
  if(rule.settle(s,e)) return 'yes'
  if(e.id==='bid'&&!plantAt(s,e.site).offer) return 'no'
  if((e.id==='knock'&&s.presses[0].removed)||(e.id==='gauge'&&s.presses[1].removed)) return 'gone'
  if(s.month>=e.month+rule.months) return 'no'
}

function closeTales(s) {
  for(const entry of s.chronicle||[]) {
    if(entry.end!=null) continue
    const result=taleOutcome(s,entry)
    if(result) {
      entry.end=s.month
      entry.result=result
      s.revision++
    }
  }
}

// The journal doubles as the no-repeat list. Stable ties rotate without consuming the economic seed.
function advanceChronicle(s,urgent=false) {
  closeTales(s)
  const log=s.chronicle||[]
  if(log[0]?.month===s.month||log.length>=factoryTales.size) return
  const used=new Set(log.map(e=>e.id))
  const busy=new Set(log.filter(e=>e.end==null).map(e=>factoryTales.get(e.id).section))
  const recent=log.slice(0,3),spoken=recentSubjects(s)
  let next,best=-1
  let index=0
  for(const rule of factoryTales.values()) {
    index++
    if(used.has(rule.id)||busy.has(rule.section)||urgent&&rule.priority<4) continue
    const data=rule.open(s,spoken)
    if(!data) continue
    const entry={id:rule.id,month:s.month,...data}
    if(taleOutcome(s,entry)) continue
    const repeated=recent.some(e=>factoryTales.get(e.id).section===rule.section&&e.name===entry.name)
    const rotation=(index*17+s.month*23)%factoryTales.size
    const score=rule.priority*100-(repeated?50:0)+rotation
    if(score>best) {
      best=score
      next=entry
    }
  }
  if(!next) return
  if(s.identity) next.identity={...s.identity}
  log.unshift(next)
  s.chronicle=log
}

// Missing journals are old saves. Never reconstruct an encounter from current conditions on load.
function validateChronicle(s,fail) {
  if(s.chronicle===undefined) return
  if(!Array.isArray(s.chronicle)||s.chronicle.length>factoryTales.size) fail()
  const seen=new Set()
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const label=t=>typeof t==='string'&&t.length>0&&t.length<=128
  let prior=s.month+1
  for(const e of s.chronicle) {
    const rule=factoryTales.get(e?.id)
    if(!rule||seen.has(e.id)||!natural(e.month)||e.month>=prior) fail()
    if(e.end!==undefined||e.result!==undefined) {
      if(!natural(e.end)||e.end<e.month||e.end>s.month||!['yes','no','gone'].includes(e.result)) fail()
    }
    validateIdentity(e.identity,fail)
    if(rule.section==='staff'&&(!natural(e.serial)||!label(e.name)||!natural(e.ability)||e.ability>5)) fail()
    if(rule.section==='client'&&(!label(e.name)||!natural(e.invoice)||e.invoice>e.month||
      !natural(e.orders)||!natural(e.qty)||!natural(e.late))) fail()
    if(rule.section==='rival'&&(!natural(e.site)||!sites[e.site]||!natural(e.kind)||!natural(e.variant)||
      !natural(e.opens)||!label(e.name)||!label(e.firm)||!natural(e.level)||!natural(e.shares))) fail()
    if((rule.section==='client'||e.id==='empty')&&(!natural(e.product)||!products[e.product])) fail()
    if(e.id==='empty'&&(!label(e.client)||!natural(e.due))) fail()
    if(['river','ink','drawing'].includes(e.id)&&!Number.isFinite(e.value)) fail()
    prior=e.month
    seen.add(e.id)
  }
}
