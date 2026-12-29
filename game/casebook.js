'use strict'

// These observations explain evidence. Only problems() can open a statutory deadline.
const agencyStaff={
  Gewerbeaufsicht:'Prüfer Ernst Recht',Qualitätsaudit:'Norma Maß',Finanzamt:'Dr. Theodor Pfennig',
  Umweltamt:'Klara Luft',Wasserbehörde:'Ingeborg Kiesel'
}
const observationRules={
  Gewerbeaufsicht:{
    lane:['safety',({f})=>f===0],
    stub:['safety',({f})=>f===1],
    gap:['safety',({f})=>f===2],
    guard:['safety',({f})=>f>=3],
    crossing:['safety',({s})=>s.closeCalls>0],
    shift:['shift',({s})=>s.hours>8],
    training:['safety',({s})=>!!s.drill],
    aid:['safety',({s})=>!s.workers.some(w=>w.firstAid)],
    cabinet:['safety',({s})=>!!count(s,'kit')],
    medic:['safety',({s})=>s.workers.some(w=>w.firstAid)&&!count(s,'kit')],
    fire:['safety',({s})=>s.incident?.kind==='Feuer'],
    brigade:['safety',({s})=>s.brigade&&!brigadeAvailable(s)],
    safecrew:['safety',({s})=>s.workers.every(w=>w.induction)],
    sick:['crew',({s})=>s.workers.some(w=>w.sick)]
  },
  Qualitätsaudit:{
    wear:['press0',({a})=>a&&!a.removed&&a.health<25],
    wear2:['press1',({b})=>b&&!b.removed&&b.health<25],
    emptybase:['production',({a,b})=>a?.removed||b?.removed],
    scrap:['production',({s})=>activeStations(s).some(p=>p.scrap>0)],
    matched:['production',({a,b})=>b&&!a.removed&&!b.removed&&a.health>=80&&b.health>=80],
    service:['press0',({a})=>a&&!a.removed&&a.service],
    manual:['press1',({b})=>b&&!b.removed&&!b.auto],
    cycles:['press0',({a})=>a&&!a.removed&&a.speed>1],
    skew:['production',({a,b})=>b&&!a.removed&&!b.removed&&Math.abs(a.made-b.made)>5],
    packing:['storage',({s})=>s.boxes<4],
    claim:['order',({s})=>[s.runout,s.job,...s.orderQueue].some(job=>job?.complaint)],
    supplier:['market',({s})=>s.embargo!=null&&s.embargo===s.vendor],
    lot:['clients',({s})=>Object.values(s.network.clients).some(c=>c.contract)],
    batch:['storage',({s})=>count(s,'buffer')>0]
  },
  Finanzamt:{
    honest:['tax',({s})=>s.taxes.length&&s.taxes.every(q=>!q.hidden)],
    firstyear:['tax',({s})=>!s.taxes.length],
    omit:['tax',({s})=>s.taxes.filter(q=>q.hidden).length===1],
    repeat:['tax',({s})=>s.taxes.filter(q=>q.hidden).length>1],
    future:['tax',({s})=>s.declaration<100],
    arrears:['tax',({s})=>s.declaration===100&&s.taxes.some(q=>q.hidden)],
    bill:['tax',({s})=>s.lastAudit?.authority==='Finanzamt'&&s.lastAudit.fault],
    loss:['account',({s})=>s.expenses>s.revenue],
    receivables:['cash',({s})=>s.accounts.length>0],
    loan:['bank',({s})=>s.debt>0],
    reserves:['account',({s})=>s.money<0],
    dividend:['exchange',({s})=>s.listing]
  },
  Umweltamt:{
    smog:['exhaust',({s})=>s.fumes>15&&!clearingAir(s)],
    clear:['exhaust',({s})=>s.fumes>15&&clearingAir(s)],
    heat:['overlays',({s})=>s.heat>45],
    hood:['exhaust',({s})=>count(s,'fan')&&!count(s,'stack')],
    stack:['exhaust',({s})=>count(s,'stack')&&!count(s,'fan')],
    duct:['exhaust',({s})=>count(s,'duct')&&!count(s,'stack')],
    breeze:['exhaust',({s})=>ventilation(s)>0],
    filter:['water',({s,v})=>year(s)>=1980&&v.smoke>v.filtered],
    captured:['water',({v})=>v.filtered>0&&v.filtered>=v.smoke],
    cough:['overlays',({s})=>s.workers.some(w=>workerAir(s,w)[0]>=coughLevel)],
    plants:['overlays',({s})=>s.heat>20&&activeMachines(s).some(p=>p.speed>1)],
    fresh:['overlays',({s})=>!s.fumes&&!s.heat&&!uncovered(s).length]
  },
  Wasserbehörde:{
    murky:['water',({v,limit})=>v.dirt>limit.dirt],
    pump:['water',({u,v,limit})=>v.pumped>0&&u.level<limit.level&&u.well],
    rest:['water',({u,v,limit})=>v.pumped>0&&u.level<limit.level&&!u.well],
    half:['water',({v})=>v.treated>0&&v.treated<v.volume],
    treated:['water',({v})=>v.volume>0&&v.treated>=v.volume],
    raw:['water',({v})=>v.volume>0&&!v.treated],
    supply:['water',({v})=>v.city>0&&!v.pumped],
    mixed:['water',({v})=>v.city>0&&v.pumped>0],
    low:['water',({u})=>u.pollution>50],
    jacket:['water',({s,v})=>year(s)>=1980&&v.pumped>0],
    strict:['water',({s,v})=>year(s)>=2000&&v.dirt>10&&v.dirt<=24],
    harbour:['water',({s,v,limit})=>hasDock(s)&&v.dirt<=limit.dirt]
  },
  Rathaus:{
    gift:['mayor',({m})=>m.action==='gift'],
    brigadeGift:['mayor',({m})=>m.action==='donate'],
    feed:['mayor',({m})=>m.action==='shelter'],
    caught:['mayor',({m})=>m.action==='caught'&&m.remaining>0],
    trust:['mayor',({m})=>m.remaining>0&&m.action!=='caught'],
    appeal:['mayor',({s,m})=>appealNeedsReply(s,m.appeal)],
    pledge:['mayor',({m})=>m.appeal&&appealContribution(m.appeal)>0],
    refuse:['mayor',({m})=>m.appeal?.answer===-1&&!m.appeal.topUp],
    school:['hire',({s,m})=>m.schoolUntil>s.month],
    warm:['mayor',({s})=>mayorMood(s).standing===1],
    cold:['mayor',({s})=>mayorMood(s).standing===-1],
    successor:['mayor',({m})=>m.successor&&m.met<0],
    extension:['mayor',({m})=>m.shelterLevel>0],
    aidOrders:['product',({s})=>donationUntil(s)>s.month],
    deadline:['audit',({s})=>s.checks.some(c=>c.answered&&localOffices.includes(c.authority)&&problems(s)[c.authority])],
    openHouse:['mayor',({m})=>m.met===-1&&!m.successor]
  }
}

// Keep the private municipal file separate from the inspection file.
function observations(s,office) {
  if(office==='Wasserbehörde'&&year(s)<1970) return []
  const [a,b]=activeMachines(s),u=s.water
  const context={s,a,b,u,v:u.last,limit:waterLimits(year(s)),m:s.mayor||newMayor(),f:protection(s)}
  return Object.keys(observationRules[office]).filter(id=>observationRules[office][id][1](context))
}

// Use the evidence at the visit, before collecting arrears or adjusting civic standing.
function openReport(s,authority,fault) {
  const ledger=s.inspectionLedger??=[]
  const ids=observations(s,authority)
  const previous=ledger.filter(e=>e.authority===authority)
  const urgent={Gewerbeaufsicht:['lane','stub','gap'],Qualitätsaudit:['wear','wear2'],
    Finanzamt:['omit','repeat'],Umweltamt:['smog'],Wasserbehörde:['murky','pump','rest']}
  const focus=fault?ids.filter(id=>urgent[authority].includes(id)):ids
  const note=focus.find(id=>!previous.slice(0,3).some(e=>e.note===id))||focus[0]
  const entry={authority,month:s.month,note,outcome:fault?'open':'clean'}
  ledger.unshift(entry)
  if(ledger.length>16) ledger.pop()
  return entry
}

function reportFor(s,check) {
  return s.inspectionLedger?.find(e=>e.authority===check.authority&&e.due===check.due&&e.outcome==='open'&&!!e.answered===!!check.answered)
}

function validateInspections(s,fail) {
  const ledger=s.inspectionLedger
  if(ledger===undefined) return
  if(!Array.isArray(ledger)||ledger.length>16) fail()
  let latest=s.month
  for(const entry of ledger) {
    if(!entry||typeof entry.authority!=='string'||!Object.hasOwn(agencyStaff,entry.authority)) fail()
    const {authority,month,note,outcome,due,answered,cost}=entry
    if(!Number.isSafeInteger(month)||month<0||month>latest||authority==='Wasserbehörde'&&month<releaseMonth(1970)) fail()
    if(note!==undefined&&(typeof note!=='string'||!Object.hasOwn(observationRules[authority],note))) fail()
    if(!['clean','paid','open','fine','repaired'].includes(outcome)||answered!==undefined&&answered!==true) fail()
    if(['open','fine','repaired'].includes(outcome)) {
      if(!Number.isSafeInteger(due)||due<=month||due>month+3||authority==='Finanzamt') fail()
      if(outcome==='open'?!s.checks?.some(c=>c.authority===authority&&c.due===due&&due>s.month):due>s.month) fail()
    } else if(due!==undefined||answered!==undefined) fail()
    if(outcome==='paid'&&authority!=='Finanzamt') fail()
    if(outcome==='paid'||outcome==='fine') {
      if(!Number.isFinite(cost)||cost<0) fail()
    } else if(cost!==undefined) fail()
    latest=month
  }
}
