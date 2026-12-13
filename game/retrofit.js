'use strict'

// The stage ID belongs to one hardware family. Rates replace the prior part rather than stacking.
function retrofitStage(id,part,price,seconds,rate,wear,...requirements) {
  return {id,part,price,seconds,rate,wear,requirements}
}
const retrofitSeries=(()=>{
  const base=part=>retrofitStage('base',part,0,0,1,1)
  const drive=tech=>retrofitStage('drive','Verbesserter Antrieb',24,6,1.15,.96,tech)
  const rollers=retrofitStage('rollers','Automatische Zuführung',55,9,1.3,.92,9)
  const hydraulic=retrofitStage('ram','Hydraulikantrieb',105,12,1.5,.9,typeof hydraulicTech==='number'?hydraulicTech:72)
  const cabinet=retrofitStage('control','Elektronische Steuerung',190,15,1.65,.8,5)
  const robot=retrofitStage('robot','Roboterbeschickung',340,20,1.9,.75,16,productTech(46))
  const industrial=(name,tech)=>[base(name),drive(tech),rollers,hydraulic,cabinet,robot]
  const series={
    press:industrial('Mechanische Presse',1),
    metal:industrial('Mechanischer Vorschub',productTech(15)),
    industry:industrial('Riemenantrieb',4),
    wood:[base('Handanschlag'),retrofitStage('guide','Präzisionsführung',24,6,1.15,.9,productTech(10)),rollers,
      retrofitStage('cnc','CNC-Anschlag',145,14,1.65,.78,productTech(41))],
    textile:[base('Handvorschub'),retrofitStage('tension','Stoffspanner',24,6,1.15,.92,productTech(17)),rollers,
      retrofitStage('sensor','Fadensensor',128,12,1.55,.72,5)],
    bench:[base('Handverpackung'),retrofitStage('roller','Rolleneinzug',32,6,1.15,1,9),
      retrofitStage('scale','Prüfwaage',70,8,1.32,1,13),robot]
  }
  for(const [family,path] of Object.entries(series)) series[family]=path.map((part,i)=>({...part,stage:i+1}))
  return series
})()
function retrofitFamily(s,o) {
  if(!o||o.removed) return
  if(o.type==='bench') return 'bench'
  if(o.type==='press'||o.type==='finish-press'||o.kind==='dieBase'||o.kind==='dieLid') return 'press'
  if(['trim','bundle'].includes(o.kind)||['saw','plane','pulp','finish-wood','finish-furniture','finish-paper'].includes(o.type)) return 'wood'
  if(['inspect','roll'].includes(o.kind)||['loom','sew','dye','finish-textile'].includes(o.type)) return 'textile'
  if(['fold','rivet'].includes(o.kind)||['stamp','join','steel','turn','weld','finish-metal'].includes(o.type)) return 'metal'
  if(isFinisher(o.type)||departments[o.type]) return 'industry'
}

// A fixed table keeps its fixture number. A new machine always has a new serial even on an old foundation.
function machineKey(o) {
  return o.fixture!==undefined?'f'+o.fixture:'a'+o.assetId
}
function machineAssets(s) {
  return [...s.presses.filter(o=>!o.removed),...mainTables(s),...s.objects.filter(registeredTool)]
}
function machineByKey(s,key) {
  return machineAssets(s).find(o=>machineKey(o)===key)
}
function retrofitPath(s,o) {
  return retrofitSeries[retrofitFamily(s,o)]||[]
}
function installedPart(s,o) {
  return retrofitPath(s,o)[(o.retrofit?.stage||1)-1]
}
function hardwareReady(s,o) {
  return o.fitting?s.time+o.fitting.remaining/secondsPerDay:o.buildUntil||s.time
}
function hardwareRate(s,o,forecast=false) {
  if(o?.fitting) return forecast?retrofitPath(s,o)[o.fitting.stage-1].rate:0
  return o?.retrofit?installedPart(s,o).rate:1
}
function hardwareWear(s,o) {
  return o?.retrofit?installedPart(s,o).wear:1
}

// Never reuse an open purchase button after a different company or save has taken control.
const retrofitOwners=new WeakMap()
let retrofitOwnerId=0
function retrofitToken(s,key,part) {
  if(!retrofitOwners.has(s)) retrofitOwners.set(s,++retrofitOwnerId)
  return [key,retrofitOwners.get(s),part.id,part.price,part.rate,part.wear,part.seconds].join('-')
}
function retrofitIssue(s,o) {
  if(s.lost||o.removed||o.assetId===undefined&&o.fixture===undefined) return 'Nicht verfügbar'
  if(o.buildUntil>s.time) return 'Im Bau'
  if(o.health<=0) return 'Defekt'
  if(o.service>0||o.lineId&&s.lines.some(l=>l.id===o.lineId&&l.service>0&&o.type!=='bench')) return 'Wartung läuft'
  if(s.strike) return 'Streik'
  if(s.incident) return s.incident.kind
  return ''
}
function retrofitQuote(s,o,quick=false) {
  const path=retrofitPath(s,o)
  if(!path.length) return null
  const key=machineKey(o),stage=o.retrofit?.stage||1,installed=path[stage-1],target=path[stage]
  const name=(o.name||buildables[o.type][0])+(o.fixture?' '+o.fixture:o.lineId?' · Linie '+o.lineId:'')
  const q={key,name,stage,max:path.length,part:installed.part,rate:installed.rate,wear:installed.wear,
    score:0,gain:0,payback:null,pairPrice:null,requirements:[],missing:[],reason:'',status:'max'}
  if(!target) return q
  const missing=target.requirements.filter(id=>!hasTech(s,id))
  const tech=missing[0]??target.requirements[0]
  const reason=retrofitIssue(s,o)
  const status=o.fitting?'working':missing.length?
    (requirements(tech).some(id=>!hasTech(s,id))||year(s)<researchYear(s,tech)?'locked':'research'):
    reason?'blocked':s.money<target.price?'funds':'ready'
  Object.assign(q,{status,tech,requirements:target.requirements,missing,reason,next:target.part,
    price:target.price,seconds:target.seconds,nextRate:target.rate,nextWear:target.wear,
    remaining:o.fitting?.remaining,token:retrofitToken(s,key,target)})
  if(!quick&&q.status!=='working') Object.assign(q,retrofitForecast(s,o,q))
  return q
}

// Capital stays with the physical asset. A job already paid for is counted at cost until handover.
function retrofitValue(o) {
  return (o.retrofit?.cost||0)+(o.fitting?.price||0)
}
function retrofitResale(s,o) {
  if(!o.retrofit) return 0
  const path=retrofitPath(s,o)
  return Math.round(o.retrofit.months.reduce((value,month,i)=>
    value+path[i+1].price*.85*Math.max(.35,1-(s.month-month)/300),0)*(o.health??100)/100)
}
function orderRetrofit(s,token) {
  if(typeof token!=='string'||s.design||s.trial||s.lost) return false
  const o=machineByKey(s,token.split('-')[0])
  const q=retrofitQuote(s,o,true)
  if(q?.status!=='ready'||q.token!==token) return false

  // Keep the paid quote, including the duration, independent of later market changes.
  o.fitting={key:q.key,stage:q.stage+1,id:retrofitPath(s,o)[q.stage].id,price:q.price,
    duration:q.seconds,remaining:q.seconds,start:s.time}
  startHardwareReading(s,o)
  ;(s.fittingKeys??=[]).push(q.key)
  s.assetValue+=q.price
  book(s,-q.price,q.next,'capital',equipmentPoint(o))
  invalidateRetrofit(s)
  return true
}
function invalidateRetrofit(s) {
  s.revision++
  delete s.nextCheck
  delete s.nextPlan
}
function advanceRetrofits(s,seconds) {
  if(s.strike||s.incident) return
  const keys=s.fittingKeys
  for(let i=keys.length-1;i>=0;i--) {
    const o=machineByKey(s,keys[i]),work=o.fitting
    if(o.health<=0||o.buildUntil>s.time) continue
    work.remaining-=seconds
    if(work.remaining>1e-8) continue

    // Only the handover changes the installed stage. A second tick cannot complete it again.
    const path=retrofitPath(s,o),part=path[work.stage-1],previous=path[work.stage-2]
    o.retrofit={stage:work.stage,id:work.id,cost:retrofitValue(o),months:[...(o.retrofit?.months||[]),s.month]}
    delete o.fitting
    beginHardwareMonth(s,o)
    keys.splice(i,1)
    if(!keys.length) delete s.fittingKeys
    invalidateRetrofit(s)
    s.firstRetrofit??={month:s.month,key:work.key,part:part.id}
    if(s.ambition==='retrofit') chooseAmbition(s,'auto')

    // A previous series still belongs in the comparison, never in the new delivery estimate.
    if(s.job) delete s.job.sample
    if(s.rates) for(const key of Object.keys(s.rates)) {
      if(o.type!=='bench'&&!forecastLine(s,+key).tools.includes(o)) continue
      ;(s.previousRates??={})[key]=s.rates[key]
      delete s.rates[key]
    }
    if(s.trial||s.design) continue
    if(typeof retrofitHandover==='function') retrofitHandover(s,o,part.part,Math.round(100*(part.rate/previous.rate-1)))
  }
}

// Old saves have no hardware records. Reject impossible purchases before they can debit or grant any effect.
function validateRetrofits(s,fail) {
  const keys=new Set()
  if(s.fittings.some(o=>o.assetId!==undefined)||s.presses.some(o=>o.fixture!==undefined)||
    s.objects.some(o=>o.fixture!==undefined)) fail()
  for(const o of [...s.presses,...s.fittings,...s.objects]) {
    const {retrofit:r,fitting:f}=o
    if(r===undefined&&f===undefined) continue
    const path=retrofitPath(s,o)
    if(!path.length||[r,f].some(v=>v!==undefined&&(!v||typeof v!=='object'||Array.isArray(v)))) fail()
    if(r) {
      if(!Number.isInteger(r.stage)||r.stage<2||r.stage>path.length||r.id!==path[r.stage-1].id||
        !Array.isArray(r.months)||r.months.length!==r.stage-1||
        r.months.some((m,i)=>!Number.isSafeInteger(m)||m>s.month||m<(i?r.months[i-1]:o.age||0))||
        r.cost!==path.slice(1,r.stage).reduce((sum,p)=>sum+p.price,0)) fail()
    }
    if(f) {
      const expected=path[r?.stage||1]
      if(!expected||f.id!==expected.id||f.stage!==expected.stage||f.price!==expected.price||
        f.duration!==expected.seconds||!Number.isFinite(f.remaining)||f.remaining<=0||f.remaining>f.duration||
        !Number.isFinite(f.start)||f.start<0||f.start>s.time||o.service>0||o.buildUntil>s.time||
        f.key!==machineKey(o)||keys.has(f.key)) fail()
      keys.add(f.key)
    }
    for(const part of path.slice(1,f?.stage||r.stage)) if(part.requirements.some(id=>!hasTech(s,id))) fail()
  }
  if(s.fittingKeys!==undefined||keys.size) {
    if(!Array.isArray(s.fittingKeys)||!keys.size||keys.size!==s.fittingKeys.length||s.fittingKeys.some(key=>!keys.delete(key))) fail()
  }
  const first=s.firstRetrofit
  if(first!==undefined&&(!Number.isSafeInteger(first?.month)||first.month<0||first.month>s.month||
    typeof first.key!=='string'||!/^([af])[1-9]\d*$/.test(first.key)||
    (first.key.startsWith('a')?Number(first.key.slice(1))>s.assetSerial:!mainTables(s).some(t=>machineKey(t)===first.key))||
    !Object.values(retrofitSeries).some(path=>path[1].id===first.part))) fail()
}
