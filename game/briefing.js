'use strict'

// The presses form one pair, the packing tables another. Only a colleague on this pair can speak for it.
const pairedPost=[1,0,null,4,3]
function teamBurden(s,w) {
  if(!s.job||!w.onDuty||w.training||w.sick) return
  const post=pairedPost[w.post]
  if(post==null||post<2&&activeStations(s)[post].removed) return
  const peer=employee(s,post)
  if(!peer) return {kind:'relief',post,job:duties[post]}
  const required=Math.max(2,difficulty(s.product))
  if(!peer.notice&&peer.ability<required&&w.ability>peer.ability) return {kind:'mentor',post,peer}
}

// Offer a fixed monthly increase at today's rate, then store a base wage for future shift changes.
const payOffers={raise:.5,raise2:1,raise3:1.5}
function raisedWage(s,w,extra) {
  const rate=monthlyRate(s)
  return (payslipCents(w,rate)+extra*100)/rate
}

// A quote lives only in the open window. Reloading a game always requires a fresh signature.
function raiseQuote(s,w,action) {
  if(s.lost||!Object.hasOwn(payOffers,action)||!w||w.notice||!s.workers.includes(w)) return
  const {serial,wage,job,ability}=w
  return {worker:w,serial,wage,job,ability,action,rate:s.wage,hours:s.hours,month:s.month}
}

function validRaise(s,w,q) {
  if(!q||w!==q.worker) return false
  const live=raiseQuote(s,w,q.action)
  return !!live&&Object.keys(live).every(key=>live[key]===q[key])
}

// The tooltip and the actual payslip use the same personal response. No cash changes hands today.
function payResponse(s,w,action,voluntary) {
  const extra=payOffers[action],goodwill=briefingGoodwill(w,action)
  if(!extra) return {goodwill,payRefused:s.month}
  return {goodwill,wage:raisedWage(s,w,extra),payRefused:undefined,lastRaise:{month:s.month,extra,voluntary}}
}

function grantRaise(s,w,q,voluntary=true) {
  if(!validRaise(s,w,q)) return false
  Object.assign(w,payResponse(s,w,q.action,voluntary))

  // Credit the same request only once, even if it also came up in a private conversation.
  if(w.request?.key==='wage') {
    w.answerMonth=s.month
    w.answerKey='wage'
    w.heard=true
    delete w.request
  }

  // Let a visitor already on the stairs reach reception and take the ordinary path back.
  const b=s.briefings,key='raise-'+w.serial
  if(b?.deferred===key) {
    b.deferred=null
    b.payReview=s.month+12
  }
  if(b?.current?.key===key&&voluntary) {
    const v=b.current
    if(v.phase==='walk') endBriefing(s,60)
    if(v.phase==='knock'||v.phase==='talk') Object.assign(v,{phase:'return',start:s.time,receptionOnly:v.phase==='knock',delay:60})
    b.payReview=s.month+12
  }
  return true
}

// A below-market company rate removes the usual grace period, even on the first day.
const probationMonths=6
function payGap(s,w,months=s.month-w.joined) {
  if(s.wage>=100&&months<probationMonths) return 0
  return Math.max(0,usualWage(s,w)-monthlyWage(s,w))*100/shiftPercent(s)
}

// Price the same shortfall in the counteroffer, the personnel file and the actual mood score.
function payMoodLoss(s,w,months) {
  return Math.min(15,Math.round(payGap(s,w,months)*8))
}

// Index recent recruits once per review, never once for every veteran in a large workforce.
function recentRecruits(s) {
  const hires=new Map()
  for(const w of s.workers) {
    if(w.notice||s.month-w.joined>=probationMonths) continue
    const key=department(w)+'-'+w.ability
    if(!hires.has(key)||hires.get(key).wage<w.wage) hires.set(key,w)
  }
  return hires
}

function payComparison(s,w,hires=recentRecruits(s)) {
  if(s.month-w.joined<probationMonths) return
  const peer=hires.get(department(w)+'-'+w.ability)
  if(peer&&monthlyWage(s,peer)>monthlyWage(s,w)) return peer
}

function payComplaint(s,w,hires) {
  if(w.lastRaise?.month>s.month-12) return
  const approach=s.network.approach
  if(approach?.serial===w.serial&&approach.due>s.month&&openToOffer(s,w)) return {cause:'rival'}
  const peer=payComparison(s,w,hires)
  if(peer) return {cause:'newcomer',peer,gap:monthlyWage(s,peer)-monthlyWage(s,w)}
  const gap=payGap(s,w)
  if(gap) return {cause:w.advancement?.month>s.month-6&&w.advancement.level===w.ability?'promotion':'market',gap}
}

function canReport(s,w) {
  return w.agent&&w.onDuty&&!w.notice&&!w.lineId&&!w.department&&!w.sick&&!w.training&&!w.leaving&&!w.agent.cargo&&
    ![2,5,6,7,8].includes(w.post)&&!(w.post===4&&s.bringBoxes)
}

// One personal demand per round. Keep the same speaker on the stairs, on a reminder and after reloading.
function staffDemand(s) {
  const b=s.briefings
  if(b?.payReview>s.month&&b?.teamReview>s.month) return
  const key=b?.current?.key||b?.deferred||b?.watch

  // Give the first customer payment a moment before a routine salary visit.
  // A cut in wages, a reminder or a missing colleague still warrants an immediate conversation.
  const firstPayday=s.month<8&&!s.achievements?.receipt&&s.wage>=100&&!key?.startsWith('raise-')
  const review=!firstPayday&&!(b?.payReview>s.month)
  const hires=review&&recentRecruits(s)
  let best,score=0
  for(const w of s.workers) {
    if(!canReport(s,w)) continue
    const burden=b?.teamReview>s.month?null:teamBurden(s,w)
    const pay=review&&!burden&&payComplaint(s,w,hires)
    if(!burden&&!pay) continue
    const kind=burden?.kind||'raise'
    const id=kind+'-'+w.serial+(burden?'-'+(burden.peer?.serial??burden.post):'')
    const rank=burden||pay.cause==='rival'?Infinity:pay.gap
    if(rank<=score&&key!==id) continue
    const demand={kind,key:id,speaker:w.serial,...burden,...pay}
    if(key===id) return demand
    best=demand
    score=rank
  }
  return best
}

// Recheck the exact person and cost on acceptance. Attendance and pay use the ordinary factory rules.
function staffOffer(s,t) {
  if(t.kind==='raise') return {action:'raise'}
  if(t.kind==='mentor') return {action:'coach',disabled:!canTrain(s,t.peer)}
  const candidate=s.applicants.filter(w=>w.job===t.job).sort((a,b)=>b.ability-a.ability)[0]
  if(candidate) return {action:'recruit',candidate,disabled:s.workers.length>=staffLimit(s)}
  return {action:'advert',disabled:s.jobAds?.includes(t.job)||s.workers.length>=staffLimit(s)}
}

function settleDemand(s,v,w,action,quote) {
  if(!personalVisit(v)) return false
  const t=staffDemand(s)
  if(!t||t.key!==v.key||t.speaker!==w.serial) return false
  if(action!=='decline') {
    const offer=staffOffer(s,t)
    const raise=payOffers[action]
    if(offer.action!==(raise?'raise':action)||offer.disabled) return false
    if(raise&&(quote?.action!==action||!grantRaise(s,w,quote,false))) return false
    if(action==='coach') {
      train(s,t.peer)
      s.mentoring={month:s.month,serial:w.serial,peer:t.peer.serial}
    }
    if(action==='recruit') hire(s,s.applicants.indexOf(offer.candidate))
    if(action==='advert') advertiseJob(s,t.job)
  }
  if(t.kind==='raise') {
    if(action==='decline') w.payRefused=s.month
    s.briefings.payReview=s.month+12
  } else s.briefings.teamReview=s.month+3
  return true
}

// Opposite handover squares can force a detour without ever stopping the trolley.
function packingShortcut(s) {
  if(!s.job||s.network.holiday!=='offen'||s.delivered>=24||s.remodel||s.money<DOOR_COST||
    s.cart.distance<2||!activeStations(s).every(p=>p.made>=4)) return
  return directCartDoor(s)
}

function directCartDoor(s) {
  if(!s.job||s.remodel||s.money<DOOR_COST||!employee(s,2)) return
  const [x,y]=cartStops(s).at(-1),[a,b]=deliveryPoint(s)
  if(y!==b||x!==wallX-1||a!==wallX+1||!doors.includes(y)||s.doors.has(y)||s.gaps?.includes(y)) return
  const site=remedySite(s,'door','',[wallX,y])
  if(site?.y===y) return site
}

// Recompute the evidence from the running works. Only the identity of a problem goes in a save.
function briefingTopics(s) {
  const topics=[]
  const report=productionDiagnosis(s)
  const prior=s.briefings?.current?.key
  const add=(kind,id='',data={})=>topics.push({kind,key:kind+'-'+id,...data})

  // Observe each physical fault once, even when several lines wait for the same delivery.
  for(const root of report.ranked) {
    const {part,reason,stage,product,kind,target,line}=root
    if(root.level!=='fault'||reason==='Wartung'||target?.service) continue
    const purchase=reason==='Zulieferer wartet auf Geld'||reason==='Zu wenig Geld'||
      part&&root.lines.has(0)&&activeStations(s).some(p=>p.state==='Zulieferer wartet auf Geld')
    const blocked=reason==='Wartet auf freien Weg'||reason==='Zugang fehlt'
    if(!purchase&&['stop','power','equipment'].includes(kind)) continue

    // Match the existing floor vocabulary while keeping the diagnostic target intact.
    const mapped=kind==='overload'?'busy':kind==='traffic'?'road':kind
    const topic=purchase?'credit':blocked?'road':kind==='repair'?'repair':part?'part':
      mapped==='road'&&s.chatting&&stage==='cart'?'chat':mapped
    const station=isFinisher(target?.type)?'a'+target.assetId:s.presses.indexOf(target)+1
    const id=topic==='busy'?[product,stage]:[product,part||stage,station]
    if(line&&!part&&typeof target==='object'&&prior!==topic+'-'+id.join('-')) id.push('l'+line.id)
    const primary=mapped===kind?root:{...root,kind:mapped}
    const current=problemReport(s,primary,root.capacity,root.steps,line)
    add(topic,id.join('-'),{report:current,bill:purchase?forecastCash(s):null,blocked,urgent:kind==='repair'})
  }
  if(prior==='cash-') add('cash','',{bill:forecastCash(s)})
  const shortcut=packingShortcut(s)
  if(shortcut) add('shortcut',shortcut.y,{shortcut})

  // Keep the witness tied to the actual incident, not merely an unbuilt fence.
  const fence=crossingPlan(s)
  if(fence) add('crossing','',{urgent:true,fence})
  const demand=staffDemand(s)
  if(demand) topics.unshift(demand)

  // The person facing the next deduction must be able to ask before payday.
  for(const w of s.workers) if(w.qualification&&transferWarning(s,w)) {
    add('transfer',w.serial,{speaker:w.serial,urgent:true})
  }
  const drive=preventiveDrive(s,report)
  if(drive) {
    const press=serviceMachine(s,drive)

    // Preserve reminders from the two original presses. Replacement assets have their own serials.
    const id=s.presses.includes(press)&&press.assetId<=2?press.assetId-1:machineKey(press)
    add('wear',id,{press,drive,urgent:press.health<=10})
  }
  if(airPeak(s,0).peak>=coughLevel) add('air','',{urgent:true})
  if(airPeak(s,1).peak>=sweatLevel) add('heat','',{urgent:true})
  if(s.hours>8||s.wage<100&&(!demand||prior==='shift-')) add('shift')

  // Let the inventor knock when free. A colleague can bring the named file from a staffed line.
  for(const [patent,c] of Object.entries(s.patents?.cases||{})) {
    if(!patentUse(s,patent)) continue
    const author=c.author&&s.workers.find(w=>w.serial===c.author.serial)
    add('patent',patent,{patent,speaker:author&&canReport(s,author)?author.serial:undefined})
  }
  if(s.job&&s.network.buyParts&&activeStations(s).every(p=>p.made<s.job.qty)) {
    const type=missingParts(s,s.product,0).find(t=>machineChain(t).some(k=>!count(s,k))&&purchasePrice(s,s.product,t)>materialRate(t))
    if(type) add('make',type,{type,product:s.product})
  }
  return topics
}

const briefingPhases=['walk','climb','knock','talk','advice','return']
const stairDays=1.95
const receptionWait=.42
function briefingWorker(s,v) {
  return s.workers.find(w=>w.serial===v.serial)
}

// Seated drivers have no walking agent. Satellite staff work outside the main workshop's roster.
function canCallAboutTransfer(w) {
  return (w.onDuty||w.plantId)&&!w.leaving&&!w.notice&&!w.sick&&!w.training
}

function briefingCandidate(s,b,topic) {
  const m=mapOf(s),exit=cell(...officeExit(s))
  const distance=!s.visit&&!(s.fittings[0].buildUntil>s.time)&&m.costs[exit]&&flow(m,exit)
  const root=topic.report?.primary
  const station=topic.press||root?.target
  const operator=station?.operator??s.posts[s.presses.indexOf(station)]
  let best,score=-Infinity
  for(const w of s.workers) {
    if(topic.speaker!=null&&topic.speaker!==w.serial) continue

    // Let a driver or a lone operator call without abandoning cargo or interrupting a trip.
    if(topic.kind==='transfer'&&canCallAboutTransfer(w)&&!canReport(s,w)) {
      return {worker:w,remote:true,trust:rapport(s,w).trust}
    }

    // A witness on a dedicated line can call without abandoning their station or cargo.
    const a=w.agent
    if(!a||!w.onDuty||w.notice||w.sick||w.training||w.leaving||a.cargo||[2,7].includes(w.post)) continue
    const remote=!distance||distance[cell(a.x,a.y)]===65535||!canReport(s,w)
    if(remote&&topic.kind!=='transfer'&&(topic.speaker!=null||topic.kind==='patent'||s.visit&&!topic.urgent)) continue
    const {trust,mood}=rapport(s,w)
    const direct=operator===w.serial||topic.kind==='crossing'&&w.serial===topic.fence?.spot.witness||
      w.lineId&&root?.line?.id===w.lineId||
      topic.press&&w.job==='Instandhaltung'||topic.kind==='delivery'&&w.post===8||
      topic.kind==='material'&&w.post===5||topic.kind==='out'&&w.post===6||
      topic.shortcut&&w.job==='Verpackung'||
      topic.kind==='air'&&workerAir(s,w)[0]>=coughLevel||topic.kind==='heat'&&workerAir(s,w)[1]>=sweatLevel
    const rank=trust+Math.min(10,w.ability*2)+(w.post<0?14:w.post>=3?9:0)+(mood-50)*.2+
      (direct?30:root?.workers.has(w.serial)?18:0)-(remote?24:0)+
      (b.last!==w.serial?0:b.deferred===topic.key?100:-30)+(w.serial*13+b.count*7)%17
    if(rank>score) {best={worker:w,remote,trust};score=rank}
  }
  return best
}

function endBriefing(s,delay) {
  const b=s.briefings
  delete b.current
  delete b.watch
  b.restUntil=s.time+delay
  b.next=s.time
  s.nextPlan=0
}

// The elected employee delivers one copy at reception. No knock, payment or decision is required.
function bringUnionLetter(s,b) {
  if(!s.union||b.unionLetter||s.unionSince!==s.month||s.meeting) return
  const w=unionRepresentative(s),a=w?.agent
  if(!a||!w.onDuty||w.lineId||w.department||a.cargo||w.breakEnd>s.time||w.chatUntil>s.time) return
  if(w.post===5&&(s.restock||s.feeder.qty<12)||w.post===6&&(s.toLift||s.packed>s.atLift)||
    w.post===8&&(s.purchase||s.receipt)||w.post===4&&s.bringBoxes) return
  const m=mapOf(s),exit=cell(...officeExit(s))
  if(!m.costs[exit]||flow(m,exit)[cell(a.x,a.y)]===65535) return
  b.unionLetter=true
  b.current={serial:w.serial,key:'union-letter',phase:'walk',start:s.time}
  s.nextPlan=0
  return true
}

// A short handover between leading causes must not reset elapsed observation time.
function floorEvidence(s,b,topics) {
  const prior=b.evidence||{}
  const evidence={}
  for(const t of topics) {
    const since=prior[t.key]?.[0]??(b.watch===t.key?b.since:s.time)
    evidence[t.key]=[since,s.time]
  }
  for(const [key,pair] of Object.entries(prior)) {
    if(!evidence[key]&&s.time-pair[1]<=2) evidence[key]=pair
  }
  b.evidence=evidence
  b.heard=b.heard.filter(key=>evidence[key])
  if(b.deferred&&!evidence[b.deferred]) b.deferred=null
  pruneReminders(b,key=>!!evidence[key])
}

function floorDelay(s,t) {
  if(t.shortcut) return 2
  if(t.urgent) return t.kind==='crossing'?0:2
  if(s.network.holiday==='offen') {
    if(t.kind==='chat') return 2
    if(t.kind==='busy') return 5
  }
  return ['busy','make','patent','shift','raise','mentor','relief'].includes(t.kind)?24:8
}

function nextFloorReport(s,b,topics) {
  const rank=t=>t.urgent?0:t.key===b.deferred?1:personalVisit(t)?2:t.kind==='busy'?4:3
  delete b.watch
  for(const t of topics.sort((a,b)=>rank(a)-rank(b))) {
    // Queue the evidence, not the worker. They can keep producing until the desk is free.
    if(s.guidance?.call&&!t.urgent) continue
    if(!t.urgent&&s.guidance?.quiet>0) continue

    // Hilde initiates pure cash calls. A blocked machine and old visits still have a floor witness.
    if(t.kind==='credit'&&!t.blocked) continue
    if(b.reminders?.[t.key]>0||b.heard.includes(t.key)||s.remodel&&!t.urgent) continue
    if(b.restUntil>s.time&&(!t.urgent||b.deferred===t.key)) continue
    if(!t.urgent&&!personalVisit(t)&&t.kind!=='patent'&&
      typeof allowFloorReport==='function'&&!allowFloorReport(s,t)) continue
    const since=b.evidence[t.key][0]
    if(!b.watch) Object.assign(b,{watch:t.key,since})
    const delay=floorDelay(s,t)
    if(s.time-since<delay) continue
    const witness=briefingCandidate(s,b,t)
    if(!witness) continue
    const {worker:w,remote,trust}=witness
    const shy=Math.max(0,55-trust-Math.min(10,b.bonuses*2))
    const ready=since+delay+shy*(delay<8 ? .06 : .3)
    if(!t.urgent&&s.time<ready) {
      // Check a blocked opening shipment when its witness is ready, not a whole day later.
      if(t.kind==='chat'&&s.network.holiday==='offen') b.next=Math.min(b.next,ready)
      continue
    }
    if(b.reminders?.[t.key]===0) {
      b.deferred=t.key
      delete b.reminders[t.key]
    }
    b.current={serial:w.serial,key:t.key,phase:remote?'knock':'walk',start:s.time}
    if(remote) b.current.remote=true
    if(t.urgent) b.current.urgent=true
    s.nextPlan=0
    return
  }
}

// Visits use simulation days, including the walk and the climb. A saved knock stays unanswered.
function advanceBriefings(s,busy=false) {
  const b=s.briefings??={next:3,count:0,bonuses:0,heard:[]}
  const v=b.current
  if(v) {
    const w=briefingWorker(s,v),elapsed=s.time-v.start
    const available=w&&(v.remote&&transferVisit(v)?canCallAboutTransfer(w):w.agent&&w.onDuty&&!w.training&&!w.sick)
    if(!available||s.lost||s.incident||s.strike) return endBriefing(s,5)
    if(v.phase==='return') {
      if(v.remote||elapsed>=stairDays) endBriefing(s,v.delay)
      return
    }
    if(v.phase==='walk') {
      if(s.visit||s.fittings[0].buildUntil>s.time||elapsed>14) return endBriefing(s,10)

      // A routine caller yields the stairs to immediate danger. Keep the underlying request open.
      if(!v.urgent&&v.key!=='union-letter'&&s.time>=b.next) {
        b.next=s.time+1
        const topics=briefingTopics(s)
        floorEvidence(s,b,topics)
        if(topics.some(t=>t.urgent&&!b.heard.includes(t.key))) return endBriefing(s,0)
      }
      if(!atWork(w,'report')) return
      v.phase='climb'
      v.start=s.time
    } else if(v.phase==='climb'&&v.key==='union-letter') {
      if(elapsed>=stairDays+1.6) Object.assign(v,{phase:'return',start:s.time,receptionOnly:true,delay:5})
    } else if(v.phase==='climb'&&elapsed>=stairDays&&(!busy||s.visit)) {
      // A late lorry can have arrived while the employee was walking upstairs.
      if(s.visit||!briefingTopics(s).some(t=>t.key===v.key)) {
        Object.assign(v,{phase:'return',start:s.time,receptionOnly:true,delay:5})
        return
      }
      v.phase='knock'
    }
    return
  }
  if(s.lost||s.incident||s.strike||s.time<b.next) return
  b.next=s.time+1
  const topics=briefingTopics(s)
  floorEvidence(s,b,topics)
  if(busy) return
  if(!s.guidance?.call&&!s.remodel&&!s.visit&&!(s.fittings[0].buildUntil>s.time)&&bringUnionLetter(s,b)) return
  nextFloorReport(s,b,topics)
}

const demandResponses={raise:8,raise2:12,raise3:16,coach:9,recruit:10,advert:5,decline:-8}
const briefingResponses={thanks:4,five:9,twenty:16,dismiss:-8,later:0,...demandResponses}
const briefingBonuses={five:5,twenty:20}
const briefingGoodwill=(w,action)=>Math.max(-28,Math.min(40,(w.goodwill||0)+briefingResponses[action]))
const personalVisit=v=>/^(raise|relief|mentor)-/.test(v.key)
const transferVisit=v=>v.key==='transfer-'+v.serial
function answerBriefing(s,action,quote) {
  const b=s.briefings,v=b?.current
  if(!v||s.lost) return false

  // A stale request requires no further payment and is never treated as a refusal.
  if(personalVisit(v)&&['knock','talk'].includes(v.phase)&&staffDemand(s)?.key!==v.key) {
    if(action!=='resolved') return false
    b.deferred=null
    Object.assign(v,{phase:'return',start:s.time,receptionOnly:v.phase==='knock',delay:60})
    return true
  }
  if(v.phase==='knock'&&action==='admit'||v.phase==='talk'&&!personalVisit(v)&&action==='advice') {
    v.phase=action==='admit'?'talk':'advice'
    return true
  }
  const acknowledge=transferVisit(v)&&v.phase==='talk'&&action==='resolved'
  if(!acknowledge&&!Object.hasOwn(briefingResponses,action)) return false
  const waiting=action==='later'||action==='dismiss'
  const personal=Object.hasOwn(demandResponses,action)
  if(!acknowledge&&(waiting?v.phase!=='knock':personal?v.phase!=='talk':v.phase!=='advice')) return false
  const w=briefingWorker(s,v)
  const bonus=briefingBonuses[action]||0
  if(!w||bonus&&s.money<bonus||action==='later'&&b.deferred===v.key) return false
  if(personal&&!settleDemand(s,v,w,action,quote)) return false
  if(action==='dismiss'&&personalVisit(v)&&!settleDemand(s,v,w,'decline')) return false
  if(bonus) {
    book(s,-bonus,'Prämie · '+w.name,'payroll')
    b.bonuses++
  }
  if(!acknowledge&&!payOffers[action]) w.goodwill=briefingGoodwill(w,action)
  if(bonus) s.mood=staffScore(s.mood+1)

  // Postponing buys one reminder, all other decisions stand until the fault clears.
  const retry=action==='later'
  if(!retry) b.heard=[...b.heard,v.key].slice(-16)
  b.deferred=retry?v.key:null
  b.last=w.serial
  b.count++
  Object.assign(v,{phase:'return',start:s.time,receptionOnly:waiting,delay:retry?15:60})
  return true
}

function validateBriefings(s,fail) {
  const b=s.briefings
  if(b===undefined) return
  const key=k=>typeof k==='string'&&/^[a-z]+-[a-zA-Z0-9-]{0,60}$/.test(k)
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  if(!b||!Number.isFinite(b.next)||!natural(b.count)||!natural(b.bonuses)||b.bonuses>b.count||
    !Array.isArray(b.heard)||b.heard.length>16||!b.heard.every(key)||b.deferred!=null&&!key(b.deferred)||
    b.watch!==undefined&&(!key(b.watch)||!Number.isFinite(b.since))) fail()
  checkReminders(b,key,fail)
  if(b.restUntil!==undefined&&!Number.isFinite(b.restUntil)) fail()
  if(b.voices!==undefined&&(!b.voices||typeof b.voices!=='object'||Array.isArray(b.voices)||
    Object.keys(b.voices).length>20||Object.entries(b.voices).some(([id,mask])=>
      !/^[a-z]{2,12}$/.test(id)||!natural(mask)||!mask||mask>255))) fail()
  if(b.evidence!==undefined) {
    if(!b.evidence||typeof b.evidence!=='object'||Array.isArray(b.evidence)) fail()
    for(const [id,pair] of Object.entries(b.evidence)) {
      if(!key(id)||!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite)||
        pair[0]<0||pair[0]>pair[1]||pair[1]>s.time) fail()
    }
  }
  if(b.unionLetter!==undefined&&typeof b.unionLetter!=='boolean') fail()
  if(b.payReview!==undefined&&!natural(b.payReview)||b.teamReview!==undefined&&!natural(b.teamReview)) fail()
  const v=b.current
  if(v?.site!==undefined&&(!v.ordered||
    !s.doors.some(y=>v.site==='door:'+y)&&!s.presses.some((p,i)=>v.site==='press:'+i)&&
    !s.objects.some(o=>isFinisher(o.type)&&v.site==='asset:'+o.assetId))) fail()
  if(v!==undefined&&(!v||!natural(v.serial)||!key(v.key)||!briefingPhases.includes(v.phase)||
    v.voice!==undefined&&(!natural(v.voice)||v.voice>8)||
    v.rang!==undefined&&typeof v.rang!=='boolean'||
    v.guided!==undefined&&(v.guided!==true||personalVisit(v)||v.key.startsWith('patent-'))||
    v.remote!==undefined&&typeof v.remote!=='boolean'||v.urgent!==undefined&&typeof v.urgent!=='boolean'||
    v.receptionOnly!==undefined&&typeof v.receptionOnly!=='boolean'||!Number.isFinite(v.start)||v.start>s.time||
    v.ordered!==undefined&&typeof v.ordered!=='boolean'||v.phase==='return'&&![5,15,60].includes(v.delay))) fail()
}
