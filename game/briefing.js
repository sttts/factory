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

// A negotiated starting rate can fall behind after a promotion or a cut to the general wage.
function payGap(s,w) {
  if(s.wage>=100&&s.month-w.joined<6) return 0
  return Math.max(0,usualWage(s,w)-monthlyWage(s,w))*100/shiftPercent(s)
}

// Index recent recruits once per review, never once for every veteran in a large workforce.
function recentRecruits(s) {
  const hires=new Map()
  for(const w of s.workers) {
    if(w.notice||s.month-w.joined>=6) continue
    const key=department(w)+'-'+w.ability
    if(!hires.has(key)||hires.get(key).wage<w.wage) hires.set(key,w)
  }
  return hires
}

function payComparison(s,w,hires=recentRecruits(s)) {
  if(s.month-w.joined<6) return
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

// Recompute the evidence from the running works. Only the identity of a problem goes in a save.
function briefingTopics(s) {
  const topics=[]
  const report=productionDiagnosis(s),root=report.primary
  const bill=forecastCash(s)
  const add=(kind,id='',data={})=>topics.push({kind,key:kind+'-'+id,...data})
  if(root&&(!['stop','power','equipment'].includes(root.kind)||root.reason==='Zulieferer wartet auf Geld')) {
    const {part,reason,stage,product,kind}=root
    const purchase=reason==='Zulieferer wartet auf Geld'||reason==='Zu wenig Geld'||
      part&&root.lines.has(0)&&activeStations(s).some(p=>p.state==='Zulieferer wartet auf Geld')
    const blocked=reason==='Wartet auf freien Weg'||reason==='Zugang fehlt'
    const topic=purchase?'credit':blocked?'road':part?'part':kind==='road'&&s.chatting?'chat':kind
    const key=[product,part||stage,isFinisher(root.target?.type)?'a'+root.target.assetId:s.presses.indexOf(root.target)+1].join('-')
    if(kind!=='busy'&&reason!=='Wartung'&&!root.target?.service) add(topic,key,{report,bill:purchase?bill:null,blocked})
  }
  if(topics[0]?.kind!=='credit'&&(s.money<0||bill.next<0&&s.month>0)) add('cash','',{bill})

  // Keep the immediate cash emergency ahead of a personal request.
  const demand=staffDemand(s)
  if(demand) topics.splice(['credit','cash'].includes(topics[0]?.kind)?1:0,0,demand)
  for(const [i,p] of activeMachines(s).entries()) {
    if(!p.removed&&!p.service&&p.health>0&&p.health<25&&(!p.auto||p.health<=p.threshold)) add('wear',isFinisher(p.type)?'a'+p.assetId:i,{press:p})
  }
  if(airPeak(s,0).peak>=coughLevel) add('air')
  if(airPeak(s,1).peak>=sweatLevel) add('heat')
  if(s.hours>8||s.wage<100&&(!demand||s.briefings?.current?.key==='shift-')) add('shift')
  if(root?.kind==='busy') add('busy',root.product+'-'+root.stage,{report})

  // Let the inventor knock when free. A colleague can bring the named file from a staffed line.
  for(const [patent,c] of Object.entries(s.patents?.cases||{})) {
    if(patentState(s,c)!=='idea') continue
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

function briefingCandidate(s,b,topic) {
  const m=mapOf(s),exit=cell(...officeExit(s))
  if(!m.costs[exit]) return
  const distance=flow(m,exit)
  let best,score=-Infinity
  for(const w of s.workers) {
    // Never pull a driver, a porter carrying parts, or a special-line operator off the job.
    const a=w.agent
    if(topic?.speaker!=null&&topic.speaker!==w.serial||!canReport(s,w)||distance[cell(a.x,a.y)]===65535) continue
    if(b.deferred===b.watch&&b.last===w.serial) return w
    const {trust,mood}=rapport(s,w)
    const rank=trust+Math.min(10,w.ability*2)+(w.post<0?14:w.post>=3?9:0)+(mood-50)*.2-
      (b.last===w.serial?30:0)+(w.serial*13+b.count*7)%17
    if(rank>score) {best=w;score=rank}
  }
  return best
}

function endBriefing(s,delay) {
  const b=s.briefings
  delete b.current
  delete b.watch
  b.next=s.time+delay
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

// Visits use simulation days, including the walk and the climb. A saved knock stays unanswered.
function advanceBriefings(s,busy=false) {
  const b=s.briefings??={next:3,count:0,bonuses:0,heard:[]}
  const v=b.current
  if(v) {
    const w=briefingWorker(s,v),elapsed=s.time-v.start
    if(!w?.agent||!w.onDuty||s.lost||s.incident||s.strike) return endBriefing(s,5)
    if(v.phase==='return') {
      if(elapsed>=stairDays) endBriefing(s,v.delay)
      return
    }
    if(v.phase==='walk') {
      if(s.visit||s.fittings[0].buildUntil>s.time||elapsed>14) return endBriefing(s,10)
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
  if(s.fittings[0].buildUntil>s.time||busy||s.lost||s.incident||s.strike||s.visit) return
  if(s.time<b.next) return
  b.next=s.time+1
  if(bringUnionLetter(s,b)) return
  const topics=briefingTopics(s)
  const stillOpen=key=>topics.some(t=>t.key===key)
  b.heard=b.heard.filter(stillOpen)
  if(b.deferred&&!stillOpen(b.deferred)) b.deferred=null
  const topic=topics.find(t=>t.key===b.deferred)||topics.find(t=>!b.heard.includes(t.key))
  if(!topic||topic.key!==b.watch) {
    b.watch=topic?.key
    b.since=s.time
    return
  }
  const w=briefingCandidate(s,b,topic)
  if(!w) return
  const {trust}=rapport(s,w)
  const urgent=topic.kind==='credit'||topic.kind==='cash'&&s.money<0
  const shy=Math.max(0,55-trust-Math.min(10,b.bonuses*2))
  const delay=urgent?3:['busy','make','patent','shift','raise','mentor','relief'].includes(topic.kind)?24:8
  if(s.time-b.since<delay+shy*.3) return
  b.current={serial:w.serial,key:topic.key,phase:'walk',start:s.time}
  s.nextPlan=0
}

const demandResponses={raise:8,raise2:12,raise3:16,coach:9,recruit:10,advert:5,decline:-8}
const briefingResponses={thanks:4,five:9,twenty:16,dismiss:-8,later:0,...demandResponses}
const briefingBonuses={five:5,twenty:20}
const briefingGoodwill=(w,action)=>Math.max(-28,Math.min(40,(w.goodwill||0)+briefingResponses[action]))
const personalVisit=v=>/^(raise|relief|mentor)-/.test(v.key)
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
  if(!Object.hasOwn(briefingResponses,action)) return false
  const waiting=action==='later'||action==='dismiss'
  const personal=Object.hasOwn(demandResponses,action)
  if(waiting?v.phase!=='knock':personal?v.phase!=='talk':v.phase!=='advice') return false
  const w=briefingWorker(s,v)
  const bonus=briefingBonuses[action]||0
  if(!w||bonus&&s.money<bonus||action==='later'&&b.deferred===v.key) return false
  if(personal&&!settleDemand(s,v,w,action,quote)) return false
  if(action==='dismiss'&&personalVisit(v)&&!settleDemand(s,v,w,'decline')) return false
  if(bonus) {
    book(s,-bonus,'Prämie · '+w.name,'payroll')
    b.bonuses++
  }
  if(!payOffers[action]) w.goodwill=briefingGoodwill(w,action)
  if(bonus) s.mood=staffScore(s.mood+1)

  // Postponing buys one reminder, all other decisions stand until the fault clears.
  const retry=action==='later'
  if(!retry) b.heard.push(v.key)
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
  if(b.unionLetter!==undefined&&typeof b.unionLetter!=='boolean') fail()
  if(b.payReview!==undefined&&!natural(b.payReview)||b.teamReview!==undefined&&!natural(b.teamReview)) fail()
  const v=b.current
  if(v?.site!==undefined&&(!v.ordered||
    !s.doors.some(y=>v.site==='door:'+y)&&!s.presses.some((p,i)=>v.site==='press:'+i)&&
    !s.objects.some(o=>isFinisher(o.type)&&v.site==='asset:'+o.assetId))) fail()
  if(v!==undefined&&(!v||!natural(v.serial)||!key(v.key)||!briefingPhases.includes(v.phase)||
    v.receptionOnly!==undefined&&typeof v.receptionOnly!=='boolean'||!Number.isFinite(v.start)||v.start>s.time||
    v.ordered!==undefined&&typeof v.ordered!=='boolean'||v.phase==='return'&&![5,15,60].includes(v.delay))) fail()
}
