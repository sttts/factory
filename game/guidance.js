'use strict'

// A new deed is the only source of a welcome call. Legacy saves may still have a live visit.
const officeSubjects=['first','premium','order','supply','invoice','payment','cash','recovery','research','expansion','board','reading']
const officeMinimum=[0,40,70,90]
const reminderMinutes=[2,5,10]
const purchasingCall='expansion.manage.buying'
const explorationSeconds=90,windowSpacing=60

// Count active play independently of the calendar. A warning cannot cut the first break short.
function reserveWindow(s) {
  const g=s.guidance??=newGuidance()
  g.quiet=Math.max(g.quiet||0,windowSpacing)
}

function advanceWindowClock(s,elapsed) {
  const g=s.guidance
  if(!g?.quiet||g.call||s.briefings?.current?.phase==='knock') return
  g.quiet=Math.max(0,g.quiet-elapsed)
}

// Signed orders, imminent payroll and a shortfall on an active lot can require action before the next slot.
function urgentCall(item) {
  return item.rank>=90||!!item.urgent||item.risk==='forecast'||
    item.topic==='supply'&&!item.follow&&(item.gap||item.margin!=null&&item.margin<=0)
}

// Store seconds of running play, independent of the calendar and the wall clock between sessions.
function postponeReminder(owner,key,minutes) {
  if(!reminderMinutes.includes(minutes)) return false
  owner.reminders??={}
  owner.reminders[key]=minutes*60
  return true
}

function advanceReminders(s,elapsed) {
  if(!s.guidance?.reminders&&!s.briefings?.reminders) return
  for(const pending of [s.guidance?.reminders,s.briefings?.reminders]) {
    if(!pending) continue
    for(const key of Object.keys(pending)) pending[key]=Math.max(0,pending[key]-elapsed)
  }
}

function pruneReminders(owner,active) {
  if(!owner.reminders) return
  for(const key of Object.keys(owner.reminders)) {
    if(!active(key)) delete owner.reminders[key]
  }
  if(!Object.keys(owner.reminders).length) delete owner.reminders
}

function checkReminders(owner,key,fail) {
  const timers=owner.reminders
  if(timers===undefined) return
  if(!timers||typeof timers!=='object'||Array.isArray(timers)||Object.entries(timers).some(([id,left])=>
    !key(id)||!Number.isFinite(left)||left<0||left>Math.max(...reminderMinutes)*60)) fail()
}

function newGuidance(welcome=false) {
  return {welcome,history:[],muted:[],next:0}
}
function checkGuidance(s,fail) {
  const g=s.guidance
  if(g===undefined) return
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const key=k=>typeof k==='string'&&/^[a-zA-Z0-9._-]{1,160}$/.test(k)
  const note=n=>n&&key(n.key)&&officeSubjects.includes(n.topic)&&natural(n.line)&&
    (n.subject===undefined||key(n.subject))&&
    (n.outdated===undefined||n.outdated===true)&&
    Number.isFinite(n.at)&&n.at>=0&&n.at<=s.time
  if(!g||typeof g.welcome!=='boolean'||g.buyingIntroduced!==undefined&&g.buyingIntroduced!==true||
    g.quiet!==undefined&&(!Number.isFinite(g.quiet)||g.quiet<0||g.quiet>explorationSeconds)||
    g.waiting!==undefined&&(!Array.isArray(g.waiting)||!g.waiting.every(key)||new Set(g.waiting).size!==g.waiting.length)||
    g.level!==undefined&&(!natural(g.level)||g.level>3)||
    !Number.isFinite(g.next)||g.next<0||!Array.isArray(g.history)||g.history.length>48||
    !g.history.every(note)||!Array.isArray(g.muted)||g.muted.length>officeSubjects.length||
    !g.muted.every(topic=>officeSubjects.includes(topic))||g.call&&!note(g.call)||
    g.interrupted!==undefined&&(!g.call||!note(g.interrupted)||g.interrupted.key===g.call.key)||
    g.later&&(!key(g.later.key)||!Number.isFinite(g.later.until))) fail()

  // Restore an introduction from older saves, even if the player snoozed Hilde.
  if(!g.buyingIntroduced&&([g.call,g.interrupted,...g.history].some(n=>n?.key===purchasingCall)||
    g.decisions?.[purchasingCall]||g.reminders?.[purchasingCall]!==undefined)) g.buyingIntroduced=true

  // Earlier saves stored one due date in simulation days. Keep its remaining normal-speed delay.
  if(g.later) {
    g.reminders={[g.later.key]:motionSeconds(Math.max(0,g.later.until-s.time))}
    delete g.later
  }
  checkReminders(g,key,fail)
  if(g.decisions!==undefined&&(!g.decisions||typeof g.decisions!=='object'||Array.isArray(g.decisions)||
    Object.entries(g.decisions).some(([id,value])=>!key(id)||!officeSubjects.includes(id.split('.')[0])||
      !['open','declined'].includes(value)))) fail()
}

// A staff demand, a dangerous situation or an invention never needs Hilde's permission.
function allowFloorReport(s,t) {
  return s.guidance?.level!==3||t.urgent===true
}

function guidanceLevel(s,hintsOff) {
  return s.guidance?.level??(hintsOff?2:0)
}

// Use real outcomes to retire introductions. Reading or closing a card teaches us nothing.
function familiarBusiness(s,topic) {
  if(topic==='first'||topic==='premium') return s.deliveries>0
  if(['order','invoice','payment'].includes(topic)) return s.deliveries>=3
  if(topic==='expansion') return s.network.plants.some(p=>p.owned)
  if(topic==='supply') return s.deliveries>=3&&s.autoOrder
  return false
}

// The tray holds references, never prices, executable commands or copies of orders.
function officeDecision(item) {
  if(item.topic==='supply') return !!item.gap||!item.next||!!item.qty
  return ['order','premium','research','expansion','cash','board'].includes(item.topic)
}

// Recover calls acknowledged in older games. A notice of payment is not a decision.
function decisionIndex(g,items) {
  const entries={}

  // Briefly lacking the budget for a post does not undo a refusal.
  for(const [key,value] of Object.entries(g?.decisions||{})) {
    if(value==='declined'&&key.startsWith('expansion.manage.')) entries[key]=value
  }
  for(const item of items) {
    const {key}=item
    if(!officeDecision(item)) continue
    const saved=g?.decisions?.[key]
    const pending=g?.call?.key===key?g.call:g?.interrupted
    if(saved) entries[key]=saved
    else if(pending?.key===key&&!pending.outdated||g?.reminders?.[key]!==undefined||
      !g?.decisions&&g?.history.some(n=>n.key===key)) entries[key]='open'
  }
  return entries
}

// Even a quiet office can show affordable candidates on request after a takeover.
function pendingDecisions(s,items=businessAdvice(s)) {
  const g=s.guidance,entries=decisionIndex(g,items)
  return items.filter(item=>entries[item.key]==='open'||item.role&&!entries[item.key]&&
    !g?.muted.includes(item.topic)).sort((a,b)=>
      Number(!!g?.reminders?.[a.key])-Number(!!g?.reminders?.[b.key]))
}

// Declining Hilde's suggestion never cancels a contract or silences the next warning.
function respondToDecision(s,key,minutes) {
  const items=businessAdvice(s)
  if(!pendingDecisions(s,items).some(item=>item.key===key)) return false
  if(minutes!==null&&!reminderMinutes.includes(minutes)) return false
  const g=s.guidance??=newGuidance()
  g.decisions=decisionIndex(g,items)
  g.decisions[key]=minutes===null?'declined':'open'
  if(g.call?.key===key) finishCall(s,minutes===null?'read':'later',minutes)
  else {
    if(g.interrupted?.key===key) delete g.interrupted
    if(minutes!==null) postponeReminder(g,key,minutes)
    else pruneReminders(g,id=>id!==key)
  }
  return true
}

function requestedReminder(g,item,level) {
  return level<3&&item.topic!=='first'&&g.reminders?.[item.key]===0
}

function eligibleCall(s,item,level) {
  const g=s.guidance
  const {topic,key,rank}=item
  const reminder=g.reminders?.[key]
  if(!officeSubjects.includes(topic)||reminder>0||g.decisions?.[key]==='declined'||
    rank<90&&g.muted.includes(topic)) return false

  // An explicit reminder can revisit an acknowledged proposal, never a muted subject.
  if(requestedReminder(g,item,level)) return true
  if(rank<officeMinimum[level]||topic==='first'&&(!g.welcome||level>0)) return false

  // A past expansion, even a takeover, teaches nothing about purchasing. Respect explicit reminders and quiet settings.
  if(key===purchasingCall) return !g.buyingIntroduced

  // The welcome covers the bonus. Its live target stays on the business strip through December.
  if(topic==='premium'&&(g.welcome&&!level||g.history.some(n=>n.topic==='first'))) return false
  if(g.history.some(n=>n.key===key)||rank<70&&reminder!==0&&familiarBusiness(s,topic)) return false

  // An expired forecast is not an answer to a new emergency about the same subject.
  const last=g.history.find(n=>n.topic===topic&&(!n.outdated||!urgentCall(item)))
  return !last||s.time-last.at>=(rank>=90?8:rank>=70?24:MONTH*3)
}

// Keep only keys in arrival order. Rebuild terms from the current books and drop obsolete proposals.
function officeCandidate(s,items,level) {
  const g=s.guidance
  const offers=items.filter(item=>eligibleCall(s,item,level)).sort((a,b)=>b.rank-a.rank)
  const urgent=offers.find(urgentCall)
  if(g.call) return urgent
  const available=new Map(offers.filter(item=>!urgentCall(item)).map(item=>[item.key,item]))
  const queue=new Set(g.waiting?.filter(key=>available.has(key)))
  for(const key of available.keys()) queue.add(key)

  // An optional book note may wait for a contract, but never the other way round.
  let first
  for(const key of queue) {
    first=available.get(key)
    if(first.topic!=='reading') break
  }
  const ready=first&&!g.quiet&&(s.time>=g.next||requestedReminder(g,first,level))
  const next=urgent??(ready?first:undefined)
  if(next) queue.delete(next.key)
  if(queue.size) g.waiting=[...queue]
  else delete g.waiting
  return next
}

function pauseCalls(s) {
  s.guidance.next=Math.max(s.guidance.next,s.time+6)
}

function finishCall(s,action,minutes) {
  const g=s.guidance,n=g.call
  if(!n) return
  if(action==='later'&&(n.outdated||!postponeReminder(g,n.key,minutes))) return
  delete g.call
  if(g.interrupted) {
    g.call=g.interrupted
    delete g.interrupted
  }
  if(action!=='later') {
    if(action==='expired') n.outdated=true
    if(action==='mute'&&!g.muted.includes(n.topic)) g.muted.push(n.topic)
    if(n.topic==='first') g.welcome=false
    if(g.reminders) delete g.reminders[n.key]
    g.history.unshift(n)
    if(g.history.length>48) g.history.pop()
  }
  pauseCalls(s)
}

function officeSubject(s,item) {
  if(item.topic==='first'&&s.autoOrder&&!supervision(s,0,'sales')) return 'firstAuto'
  if(item.shortfall) return 'fundingGap'
  if(item.hold) return item.hold==='Voraussichtlich unrentabel'?'unprofitable':'deliveryRisk'
  if(item.topic==='order'&&item.urgent) return item.urgent.left?'due':'late'
  if(item.topic==='supply'&&item.next&&!item.qty) return item.gap?'gap':'incoming'
  if(item.topic==='cash'&&['broken','arrears'].includes(item.risk)) return item.risk
  if(item.topic==='recovery') {
    if(s.hilde?.kept===s.month) return 'kept'
    if(s.hilde?.paid===s.month) return 'paid'
  }
  if(item.topic==='expansion') {
    if(item.plant) return 'stake'
    if(item.upgrade) return 'upgrade'
    if(item.role) return 'delegate'
  }
  return item.topic
}

// Only an emergency or an urgent commitment may interrupt. Keep the original note across saves.
function chooseCall(s,items,level) {
  const g=s.guidance
  pruneReminders(g,key=>items.some(item=>item.key===key))
  if(g.decisions||g.history.length||g.call||g.reminders) g.decisions=decisionIndex(g,items)

  // Closing an expired warning can uncover an older call. Check it against the same snapshot.
  let live
  while(g.call) {
    if(!g.call.outdated) live=items.find(i=>i.key===g.call.key&&i.topic===g.call.topic)
    if(live) break
    finishCall(s,'expired')
  }
  if(g.interrupted) return live
  const candidates=live?items.filter(i=>i.rank>live.rank&&i.key!==live.key):items
  const item=officeCandidate(s,candidates,level)
  if(!item) return live
  if(g.call) g.interrupted=g.call
  const {key,topic}=item
  const subject=officeSubject(s,item)
  const previous=g.history.find(n=>(n.subject||n.topic)===subject)
  const line=previous?previous.line+1:0
  recordBusinessCall(s,item)
  g.call={key,topic,subject,line,at:s.time}

  // Keep the shortcut after the original conversation leaves the bounded history.
  if(key===purchasingCall) g.buyingIntroduced=true
  if(officeDecision(item)) (g.decisions??={})[key]='open'
  return item
}
