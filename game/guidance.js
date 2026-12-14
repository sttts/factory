'use strict'

// A new deed is the only source of a welcome call. Legacy saves may still have a live visit.
const officeSubjects=['first','premium','order','supply','invoice','payment','cash','recovery','research','expansion','board']
const officeMinimum=[0,40,70,90]
const reminderMinutes=[2,5,10]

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
    Number.isFinite(n.at)&&n.at>=0&&n.at<=s.time
  if(!g||typeof g.welcome!=='boolean'||g.level!==undefined&&(!natural(g.level)||g.level>3)||
    !Number.isFinite(g.next)||g.next<0||!Array.isArray(g.history)||g.history.length>48||
    !g.history.every(note)||!Array.isArray(g.muted)||g.muted.length>officeSubjects.length||
    !g.muted.every(topic=>officeSubjects.includes(topic))||g.call&&!note(g.call)||
    g.later&&(!key(g.later.key)||!Number.isFinite(g.later.until))) fail()

  // Earlier saves stored one due date in simulation days. Keep its remaining normal-speed delay.
  if(g.later) {
    g.reminders={[g.later.key]:motionSeconds(Math.max(0,g.later.until-s.time))}
    delete g.later
  }
  checkReminders(g,key,fail)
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

function officeCandidate(s,items,level) {
  const g=s.guidance
  let best
  for(const item of items) {
    const {topic,key,rank}=item
    if(!officeSubjects.includes(topic)||rank<officeMinimum[level]||best&&best.rank>=rank) continue

    // A postponed conversation must not suppress a different safety or cash warning.
    const reminder=g.reminders?.[key]
    if(reminder>0) continue
    if(topic==='first'&&(!g.welcome||level>0||s.time>22&&reminder!==0)) continue
    if(rank<90&&g.muted.includes(topic)||g.history.some(n=>n.key===key)) continue
    if(rank<70&&reminder!==0&&familiarBusiness(s,topic)) continue
    const last=g.history.find(n=>n.topic===topic)
    if(last&&s.time-last.at<(rank>=90?8:rank>=70?24:MONTH*3)) continue
    if(rank<90&&s.time<g.next) continue
    best=item
  }
  return best
}

function pauseCalls(s) {
  s.guidance.next=Math.max(s.guidance.next,s.time+6)
}

function finishCall(s,action,minutes) {
  const g=s.guidance,n=g.call
  if(!n) return
  if(action==='later'&&!postponeReminder(g,n.key,minutes)) return
  delete g.call
  if(action!=='later') {
    if(action==='mute'&&!g.muted.includes(n.topic)) g.muted.push(n.topic)
    if(n.topic==='first') g.welcome=false
    if(g.reminders) delete g.reminders[n.key]
    g.history.unshift(n)
    if(g.history.length>48) g.history.pop()
  }
  pauseCalls(s)
}

function officeSubject(s,item) {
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

// Resolve references again after every interruption. A change of numbers alone is not a new call.
function chooseCall(s,items,level) {
  const g=s.guidance
  pruneReminders(g,key=>items.some(item=>item.key===key))
  if(g.call) {
    const live=items.find(i=>i.key===g.call.key&&i.topic===g.call.topic)
    if(live&&live.rank>=officeMinimum[level]&&!items.some(i=>i.rank>=90&&i.rank>live.rank)) return live
    finishCall(s,'expired')
  }
  const item=officeCandidate(s,items,level)
  if(!item) return
  const {key,topic}=item
  const subject=officeSubject(s,item)
  const previous=g.history.find(n=>(n.subject||n.topic)===subject)
  const line=previous?previous.line+1:0
  recordBusinessCall(s,item)
  g.call={key,topic,subject,line,at:s.time}
  return item
}
