'use strict'

// The stage ID belongs to one hardware family. Rates replace the prior part rather than stacking.
function retrofitStage(id,part,price,seconds,rate,wear,...requirements) {
  return {id,part,price,seconds,rate,wear,requirements}
}
const retrofitSeries=(()=>{
  const base=part=>retrofitStage('base',part,0,0,1,1)
  const drive=tech=>retrofitStage('drive','Verbesserter Antrieb',24,6,1.15,.96,tech)
  const rollers=retrofitStage('rollers','Automatische Zuführung',55,9,1.3,.92,9)
  const hydraulic=retrofitStage('ram','Hydraulikantrieb',105,12,1.5,.9,hydraulicTech)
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
      retrofitStage('scale','Prüfwaage',70,8,1.32,1,13),{...robot,wear:1}]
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
  if(o.worksId) return 'w'+o.worksId+'t'+o.slot
  return o.fixture!==undefined?'f'+o.fixture:'a'+o.assetId
}
// An acquired plant owns fixed stations. Inspecting its drawing must not open a new production batch.
function worksTypes(p) {
  const site=siteFor(p)
  return stagedWorkshop(p)?worksRecipes[site.product].stages.map(step=>step.type):supplyShops[site.material].tools
}
const branchTools=new WeakMap()
function branchTool(p,slot,type) {
  if(!p?.owned) return
  if(p.equipment?.[slot]) return p.equipment[slot]
  if(!Number.isInteger(slot)||slot<0) return
  type??=worksTypes(p)[slot]
  if(!type) return
  if(!branchTools.has(p)) branchTools.set(p,[])
  return branchTools.get(p)[slot]??={worksId:p.id,slot,type}
}
function machineAssets(s) {
  const assets=[...s.presses.filter(o=>!o.removed),...mainTables(s),...s.objects.filter(registeredTool)]
  for(const p of allPlants(s)) if(p.owned) worksTypes(p).forEach((type,i)=>assets.push(branchTool(p,i,type)))
  return assets
}
function machineByKey(s,key) {
  if(typeof key!=='string') return
  if(key[0]==='w') {
    const [id,i]=key.slice(1).split('t')
    return branchTool(plantAt(s,+id),+i)
  }
  if(key[0]==='f') return mainTables(s).find(o=>machineKey(o)===key)
  return s.presses.find(o=>!o.removed&&machineKey(o)===key)||s.objects.find(o=>o.assetId&&machineKey(o)===key)
}
function validMachineKey(s,key) {
  if(typeof key!=='string') return false
  if(/^a[1-9]\d*$/.test(key)) return +key.slice(1)<=s.assetSerial
  return /^f[12]$/.test(key)||/^w[1-9]\d*t(0|[1-9]\d*)$/.test(key)&&!!machineByKey(s,key)
}
function retrofitPoint(s,o) {
  if(!o.worksId) return equipmentPoint(o)
  if(typeof worksPlan!=='function') return plantPoint(o.worksId)
  const [x,y]=worksOrigin(o.worksId),station=worksPlan(siteFor(plantAt(s,o.worksId))).stations[o.slot]
  return equipmentPoint({...station,x:x+station.x,y:y+station.y})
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
function hardwareWear(s,o,forecast=false) {
  if(forecast&&o?.fitting) return retrofitPath(s,o)[o.fitting.stage-1].wear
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
  if(s.lost||o.removed||!o.worksId&&o.assetId===undefined&&o.fixture===undefined) return 'Nicht verfügbar'
  if(o.worksId&&!plantAt(s,o.worksId)?.owned) return 'Nicht verfügbar'
  if(o.buildUntil>s.time) return 'Im Bau'
  if(o.health<=0) return 'Defekt'
  if(o.service>0||o.lineId&&s.lines.some(l=>l.id===o.lineId&&l.service>0&&o.type!=='bench')) return 'Wartung läuft'
  if(s.strike) return 'Streik'
  if(s.incident) return s.incident.kind
  return ''
}
// Rendering reuses a short offer while the asset and its prerequisites stay unchanged.
// Buying always calls retrofitQuote again so a stale marker can never authorize a purchase.
const hardwareLabels=new WeakMap()
function retrofitLabel(s,o) {
  const prior=hardwareLabels.get(o)
  const issue=retrofitIssue(s,o)
  if(prior&&prior.company===s&&prior.revision===s.revision&&prior.installed===o.retrofit&&prior.tooling===o.tooling&&
    prior.month===s.month&&prior.skills===s.skills.length&&prior.processes===s.network.upgrades.length&&
    prior.ahead===s.patents?.ahead&&prior.cash===s.money&&prior.issue===issue&&prior.remaining===o.fitting?.remaining)
    return prior.q
  const q=retrofitQuote(s,o,true)
  hardwareLabels.set(o,{company:s,revision:s.revision,installed:o.retrofit,tooling:o.tooling,month:s.month,skills:s.skills.length,
    processes:s.network.upgrades.length,ahead:s.patents?.ahead,cash:s.money,issue,remaining:o.fitting?.remaining,q})
  return q
}
function retrofitQuote(s,o,quick=false) {
  const path=retrofitPath(s,o)
  if(!path.length) return null
  const key=machineKey(o),stage=o.retrofit?.stage||1,installed=path[stage-1],target=path[stage]
  const product=o.lineId?s.lines.find(l=>l.id===o.lineId)?.product:o.tooling
  const name=(o.name||lineToolName(o.type,product))+(o.worksId?' '+(o.slot+1):o.fixture?' '+o.fixture:o.lineId?' · Linie '+o.lineId:'')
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
  if(o.fitting&&o.fitting.remaining===o.fitting.duration) q.cancelToken=q.token+'-'+s.revision
  if(!quick&&q.status!=='working') Object.assign(q,retrofitForecast(s,o,q))
  return q
}

// The research window and the workshop use the same release dates, discounted quotes and occupied lab.
function workshopStudy(s,goals) {
  const {cost,steps}=researchSchedule(s,goals)

  // A company may still be finishing a paid experiment at the time of its public release.
  if(goals.includes(s.research?.id)) return {phase:'running',tech:s.research.id,research:cost,start:s.month}
  const next=steps.find(step=>step.running?step.required:!step.public)
  const phase=next?.running?'running':!next||next.start>s.month?'future':'research'
  return {phase,tech:next?.id??goals[0],research:cost,start:next?.start??steps.at(-1)?.end}
}

// Exclude spare foundations and unused cells. A full parts buffer calls for work downstream.
function workshopUses(s,o) {
  if(o.worksId) return plantAt(s,o.worksId).open
  if(o.lineId) return s.lines.some(l=>l.id===o.lineId&&l.remaining&&!missingLineJob(l))
  if(o.type==='bench') return o.fixture?!!employee(s,o.fixture+2):!!reliefOperator(s,o)
  if(departments[o.type]) return !o.stopped&&o.operator!=null&&partCommitments(s,o.type).orders.some(a=>!a.queued)
  if(o.stopped||!activeMachines(s).includes(o)) return false
  return s.finishRun?!!employee(s,0)&&!!employee(s,1):!!employee(s,s.presses.indexOf(o))
}

function workshopPart(s,machine,phase,part=machine&&installedPart(s,machine)) {
  return {machine,quote:machine&&retrofitQuote(s,machine,true),phase,part,research:0,price:0,cost:0}
}

// Prefer actual improvements in monthly output. A lack of cash changes the saving target, never the machine.
function workshopUpgrade(s,study,tech,selected) {
  const options=[],studies=new Map()

  // A normal six-piece handoff can fill a buffer briefly. Require a whole handoff of sustained backlog.
  const presses=activeMachines(s),blocked='b'.repeat(Math.ceil(motionSeconds(6*.9)))
  const full=s.cart.stopped||presses.some(o=>s.floorLog?.machines[shiftKey(s,o)]?.endsWith(blocked))
  for(const machine of selected?[selected]:machineAssets(s)) {
    const quote=retrofitQuote(s,machine,true)
    if(!quote?.next||machine.fitting) continue
    const paid=study&&quote.requirements.includes(s.research?.id)
    if(study&&!quote.missing.length&&!paid) continue
    if(!selected&&(!workshopUses(s,machine)||tech==null&&full&&presses.includes(machine))) continue
    const part=retrofitPath(s,machine)[quote.stage],price=part.price
    const plan={machine,quote,part,price,phase:'ready',research:0}
    if(quote.missing.length||paid) {
      const key=quote.requirements.join()
      if(!studies.has(key)) studies.set(key,workshopStudy(s,quote.requirements))
      Object.assign(plan,studies.get(key))
    }
    if(study&&plan.phase==='future'&&!plan.research) continue
    if(tech!=null&&plan.tech!==tech&&!quote.missing.includes(tech)) continue
    plan.cost=plan.research+price

    // A selected subject updates only its remaining bill. Compare line forecasts once, when choosing it.
    if(selected||tech!=null) return plan
    Object.assign(quote,retrofitForecast(s,machine,quote))
    options.push(plan)
  }
  const rank={ready:0,running:1,research:2,future:3}
  return options.sort((a,b)=>rank[a.phase]-rank[b.phase]||
    Number(!!a.quote.reason)-Number(!!b.quote.reason)||b.quote.gain-a.quote.gain||
    (a.start??0)-(b.start??0)||a.cost-b.cost)[0]
}

// Follow a paid study wherever the player started it. Public knowledge never earns personal lab credit.
function workshopProject(s,tech,key) {
  const goal=s.guideTarget?.key==='invention'?s.guideTarget:null
  const target=tech??goal?.tech??s.researchGoal
  const open=techniques[target]&&!hasTech(s,target)&&!waitForStandard(s,target)
  const focus=s.research?.id??(open?target:undefined)
  if(goal&&goal.tech===focus) key??=goal.machine
  const selected=machineByKey(s,key)
  const pinned=selected&&focus!=null&&workshopUpgrade(s,true,focus,selected)
  const hardware=pinned||workshopUpgrade(s,true,focus)
  if(hardware) return hardware

  // With no further useful part to research, offer a real product or process with known prerequisites.
  const possible=id=>id&&!hasTech(s,id)&&!waitForStandard(s,id)&&requirements(id).every(p=>hasTech(s,p))
  const candidates=[productTech(startingIndustries[s.foundingProduct??0].next),9,...techniques.keys()]
  const id=focus??candidates.filter(possible).sort((a,b)=>researchYear(s,a)-researchYear(s,b))[0]
  if(id==null) return workshopPart(s,null,'none')
  const plan=workshopStudy(s,[id])
  return {...plan,price:0,cost:plan.research}
}

// An installed drive on an old save is eligible for a real trial, never evidence of a past good unit.
function modernizationPlan(s,key) {
  const proof=s.achievements?.modernize
  if(proof) {
    const machine=machineByKey(s,proof.machine)
    return workshopPart(s,machine,'done',retrofitPath(s,machine)[proof.stage-1])
  }
  const goal=s.guideTarget
  if(goal?.key==='invention'||goal?.key==='modernize') key??=goal.machine
  const selected=machineByKey(s,key)
  const fitting=selected?.fitting?selected:machineByKey(s,s.fittingKeys?.[0])
  if(fitting) return workshopPart(s,fitting,'building',retrofitPath(s,fitting)[fitting.fitting.stage-1])
  const trial=selected?.retrofit?selected:machineAssets(s).find(o=>o.retrofit&&workshopUses(s,o))
  if(trial) return workshopPart(s,trial,'trial')
  const pinned=selected&&workshopUpgrade(s,false,null,selected)
  return pinned||workshopUpgrade(s,false)||workshopPart(s,null,'none')
}

// Only a successful operation on the upgraded asset proves the new stage. Historic totals include old work.
function proveModernization(s,o,product) {
  if(!o?.retrofit||o.fitting||s.trial||s.design||s.lost||careerDone(s,'modernize')) return
  const part=installedPart(s,o)
  careerFirst(s,'modernize',{machine:machineKey(o),stage:part.stage,partId:part.id,upgrade:part.part,product,site:o.worksId||0})
}

// One shared pack can be credited only to a table contributing to this stroke.
function provePackingUpgrade(s,product=s.product) {
  if(!s.firstRetrofit||careerDone(s,'modernize')) return
  const working=o=>o.retrofit&&packingContribution(s,true,false,o)>0
  const table=mainTables(s).find(working)||s.objects.find(o=>reliefTable(o)&&working(o))
  if(table) proveModernization(s,table,product)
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
  const retained=Math.min(q.price*100,Math.max(0,s.finance.surplus))
  o.fitting={key:q.key,stage:q.stage+1,id:retrofitPath(s,o)[q.stage].id,price:q.price,retained,
    duration:q.seconds,remaining:q.seconds,start:s.time}
  if(o.worksId) {
    const p=plantAt(s,o.worksId)
    ;(p.equipment??={})[o.slot]=o
  } else startHardwareReading(s,o)
  ;(s.fittingKeys??=[]).push(q.key)
  s.assetValue+=q.price
  book(s,-q.price,q.next,'investment',retrofitPoint(s,o),o.worksId||0)
  invalidateRetrofit(s)
  return true
}

function clearFitting(s,o,index) {
  delete o.fitting
  s.fittingKeys.splice(index,1)
  if(!s.fittingKeys.length) delete s.fittingKeys
  invalidateRetrofit(s)
}

// Only an unstarted installation can be reversed. Return its actual retained share exactly once.
function cancelRetrofit(s,token) {
  if(typeof token!=='string'||s.design||s.trial||s.lost) return false
  const o=machineByKey(s,token.split('-')[0])
  if(!o?.fitting) return false
  const q=retrofitQuote(s,o,true)
  if(q.cancelToken!==token) return false
  const work=o.fitting
  clearFitting(s,o,s.fittingKeys.indexOf(work.key))
  if(o.worksId&&!o.retrofit) {
    const p=plantAt(s,o.worksId)
    delete p.equipment[o.slot]
    if(!Object.keys(p.equipment).length) delete p.equipment
  }
  if(s.lineLog?.hardware?.key===work.key) delete s.lineLog.hardware
  s.assetValue-=work.price
  s.finance.surplus+=work.retained||0
  book(s,work.price,q.next,'investment',retrofitPoint(s,o),o.worksId||0)
  return true
}

// Samples belong to a route. A different line or another plant cannot invalidate them.
function feedsMainLine(s,o,id,line) {
  if(!o||o.lineId||o.worksId) return false
  if(o.type==='bench') return !!o.fixture||reliefTable(o)
  if(departments[o.type]) return toolChains[id]?.includes(o.type)
  return (line||forecastLine(s,id)).tools.includes(o)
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
    clearFitting(s,o,i)
    beginHardwareMonth(s,o)
    s.firstRetrofit??={month:s.month,key:work.key,part:part.id}
    const upgrade={upgrade:part.part,machine:work.key,stage:work.stage}
    careerFirst(s,'retrofit',upgrade)
    if(work.retained===work.price*100) careerFirst(s,'selfFunded',{...upgrade,amount:work.price})

    // A previous series still belongs in the comparison, never in the new delivery estimate.
    if(s.job&&feedsMainLine(s,o,s.job.product)) delete s.job.sample
    if(s.rates) for(const key of Object.keys(s.rates)) {
      if(!feedsMainLine(s,o,+key)) continue
      ;(s.previousRates??={})[key]=s.rates[key]
      delete s.rates[key]
    }
    if(s.trial||s.design) continue
    printMachine(s,o)
    if(typeof retrofitHandover==='function') retrofitHandover(s,o,part.part,Math.round(100*(part.rate/previous.rate-1)))
  }
}

// Old saves have no hardware records. Reject impossible purchases before they can debit or grant any effect.
function validateRetrofits(s,fail) {
  const keys=new Set()
  if(s.fittings.some(o=>o.assetId!==undefined)||s.presses.some(o=>o.fixture!==undefined||o.type!==undefined)||
    s.objects.some(o=>o.fixture!==undefined)) fail()
  const assets=[...s.presses,...s.fittings,...s.objects]
  if(assets.some(o=>o.worksId!==undefined)) fail()
  for(const p of allPlants(s)) if(p.equipment!==undefined) {
    if(!p.owned||!p.equipment||typeof p.equipment!=='object'||Array.isArray(p.equipment)) fail()
    const types=worksTypes(p)
    for(const [slot,o] of Object.entries(p.equipment)) {
      if(!o||o.worksId!==p.id||!Number.isInteger(o.slot)||String(o.slot)!==slot||o.type!==types[o.slot]||
        !types[o.slot]||!o.retrofit&&!o.fitting||o.assetId!==undefined||o.fixture!==undefined) fail()
      assets.push(o)
    }
  }
  for(const o of assets) {
    const {retrofit:r,fitting:f}=o
    if(r===undefined&&f===undefined) continue
    const path=retrofitPath(s,o)
    if(!path.length||o.kind!==undefined&&!s.presses.includes(o)||machineByKey(s,machineKey(o))!==o||
      [r,f].some(v=>v!==undefined&&(!v||typeof v!=='object'||Array.isArray(v)))) fail()
    if(r) {
      if(!Number.isInteger(r.stage)||r.stage<2||r.stage>path.length||r.id!==path[r.stage-1].id||
        !Array.isArray(r.months)||r.months.length!==r.stage-1||
        r.months.some((m,i)=>!Number.isSafeInteger(m)||m>s.month||m<(i?r.months[i-1]:o.age||0))||
        r.cost!==path.slice(1,r.stage).reduce((sum,p)=>sum+p.price,0)) fail()
    }
    if(f) {
      const expected=path[r?.stage||1]
      if(!expected||f.id!==expected.id||f.stage!==expected.stage||f.price!==expected.price||
        f.retained!==undefined&&(!Number.isSafeInteger(f.retained)||f.retained<0||f.retained>f.price*100)||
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

  // A later upgrade or sale preserves the original unit. A replacement has a different serial.
  const proof=s.achievements?.modernize
  if(proof) {
    const o=machineByKey(s,proof.machine)
    const paths=o?[retrofitPath(s,o)]:Object.values(retrofitSeries)
    const part=paths.map(path=>path[proof.stage-1]).find(p=>p&&
      (proof.partId===undefined?p.part===proof.upgrade:p.id===proof.partId))
    if(!validMachineKey(s,proof.machine)||!Number.isInteger(proof.stage)||proof.stage<2||!part||
      o&&!(o.retrofit?.months[proof.stage-2]<=proof.month)) fail()
    proof.upgrade=part.part
  }
  const first=s.firstRetrofit
  if(first!==undefined&&(!Number.isSafeInteger(first?.month)||first.month<0||first.month>s.month||
    !validMachineKey(s,first.key)||
    !Object.values(retrofitSeries).some(path=>path[1].id===first.part))) fail()
  if(first) {
    const original=machineByKey(s,first.key)
    if(original&&(original.retrofit?.months[0]!==first.month||retrofitPath(s,original)[1].id!==first.part)) fail()
  }
}
