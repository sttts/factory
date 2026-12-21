'use strict'

// A charter identifies the sign and founding family independently of the displayed language.
// A change of shareholder or the appointment of the existing owner as manager keeps this key.
function rivalOffice(p) {
  const c=p.charter
  return [p.id,c?.kind??p.id,c?.variant??0,c?.opens??0].join('/')
}
function rivalContact(s,p) {
  const note=s.visits?.contacts?.[p.id]
  if(note&&note.office===rivalOffice(p)) return note
}
function visitRecord(s,p,table) {
  if(!p||s.visits?.[table]?.[p.id]===undefined) return
  if(!s.visits.contacts?.[p.id]||rivalContact(s,p)) return s.visits[table][p.id]
}
function rivalDesk(s,p) {
  const record=rivalContact(s,p)
  if(record) return record
  const desk=s.visits??=newVisits()
  const contacts=desk.contacts??={}
  if(contacts[p.id]) {
    delete desk.trust[p.id]
    delete desk.bans[p.id]
    delete desk.refusals?.[p.id]
  }
  return contacts[p.id]={office:rivalOffice(p)}
}

// Bind old entries to the firm present at load time, before any possible change of occupant.
function restoreRivalOffices(s) {
  const d=s.visits
  if(!d) return
  for(const p of s.network.plants) {
    if(d.contacts?.[p.id]) continue
    if([d.refusals,d.bans,d.trust].some(table=>table?.[p.id]!==undefined)) rivalDesk(s,p)
  }
  if(s.visit) s.visit.office??=rivalOffice(plantAt(s,s.visit.id))
}
function sameHost(s,v) {
  return !v.office||v.office===rivalOffice(plantAt(s,v.id))
}

// Only an answer to a genuine bid leaves an impression. An unsigned quote has no effect.
function rememberBid(s,p,amount,limit) {
  if(!sites[p.id]) return
  if(amount*2<limit) {
    const note=rivalDesk(s,p)
    note.insult=s.month
    delete note.apology
  } else if(amount>=limit*.9) {
    const note=rivalContact(s,p)
    if(note?.insult!==undefined) note.apology=s.month
  }
}

// Stamp the order, then credit the buyer only when the agreed lot actually leaves our factory.
function rivalDelivery(s,p,late,until) {
  const card=rivalDesk(s,p)
  if(late) card.late=s.month
  else {
    delete card.late
    if(until>s.month) card.rescue=s.month
  }
}
function rememberShipment(s,j,late) {
  if(!j.office) return
  const p=s.network.plants.find(q=>rivalOffice(q)===j.office)
  if(p&&siteFor(p).name===j.name) rivalDelivery(s,p,late,j.relief)
}

// The handshake loyalist takes a broken promise hardest. An expansionist values uninterrupted supply.
const latePenalty=[2,6,1,4],reliefBonus=[1,3,4,2],insultPenalty=[3,2,1,5]
function rivalStyle(p) {
  return p.charter?.style??[0,1,3,2][directorProfile(p).risk]
}
function personalTerms(s,p,role) {
  const card=rivalContact(s,p)
  if(!card||p.owned) return 0
  const style=rivalStyle(p)
  if(role==='boss'&&card.insult!==undefined&&card.apology===undefined) return -insultPenalty[style]
  if(role!=='buy') return 0
  if(card.late!==undefined) return -latePenalty[style]
  if(card.rescue!==undefined) return reliefBonus[style]
  return 0
}

const rivalTopics=['buy','sell','pact','blocked','urgent','saved','late','ally','competitor',
  'boss','carpet','snub','return','stake','insult','control','bailout','counter','denied',
  'order','goods','materials','minority','acquired','transfer']
const voicesByStyle=['late','insult','counter','denied']
function rivalTopic(s,p,v) {
  const result=v.result?.type
  if(result==='stake') return p.owned?'acquired':'minority'
  if(result==='refused') return 'denied'
  if(result) return ['order','goods','materials'].includes(result)?result:null
  if(v.bribe) return null
  if(v.counter) return 'counter'
  if(p.owned) return v.kind==='boss'?'control':'transfer'
  const card=rivalContact(s,p)
  if(v.kind==='boss') {
    if(card?.insult!==undefined&&card.apology===undefined) return 'insult'
    if(rescueWindow(s,p)) return 'bailout'
    if(visitRecord(s,p,'refusals')!==undefined) return 'return'
    if(holding(p)>0) return 'stake'
    if(v.carpet) return 'carpet'
    return 'boss'
  }
  if(v.kind==='buy') {
    if(card?.late!==undefined) return 'late'
    if(card?.rescue!==undefined) return 'saved'
    if(rescueWindow(s,p)) return 'urgent'
  } else {
    if(visitTerms(s,v).issue) return 'blocked'
    if(activeAccord(s,p)?.product===null) return 'pact'
  }
  if(p.rival?.trust>=tourTrust) return 'ally'
  if(rivalProduct(s,p)!==null) return 'competitor'
  return v.kind
}

// A director keeps their own voice. Other topics start a new round after four exchanges.
function rivalTurn(s,p,topic) {
  if(voicesByStyle.includes(topic)) return topic+rivalStyle(p)
  const recent=s.visits?.recent||[]
  const start=(p.id+s.month+recent.length)%4
  for(let i=0;i<4;i++) {
    const id=topic+(start+i)%4
    if(!recent.includes(id)) return id
  }
  const last=recent.findLast(id=>id.slice(0,-1)===topic)
  const stream=districtStream(s.network.district?.seed||0,p.id+s.month+recent.length)
  return topic+((Number(last.at(-1))+1+Math.floor(random(stream)*3))%4)
}

// Only record a choice at the door, at the table or after a decision.
function nextRivalLine(s,p,topic) {
  if(!topic) return
  const id=rivalTurn(s,p,topic)
  const recent=s.visits.recent||[]
  const round=recent.includes(id)?recent.filter(key=>key.slice(0,-1)!==topic):recent
  s.visits.recent=round.concat(id).slice(-24)
  return id
}
function meetingLine(s,v) {
  const p=plantAt(s,v.id)
  v.line=nextRivalLine(s,p,rivalTopic(s,p,v))
}
function liveMeetingLine(s,v) {
  if(!sameHost(s,v)) return
  const p=plantAt(s,v.id),topic=rivalTopic(s,p,v)
  if(!topic) return

  // Old saves may be silent, and a resolved issue must never lend its joke to a new offer.
  return v.line?.slice(0,-1)===topic?v.line:rivalTurn(s,p,topic)
}

function validReception(s) {
  const d=s.visits
  const line=k=>typeof k==='string'&&/[0-3]$/.test(k)&&rivalTopics.includes(k.slice(0,-1))
  const key=k=>typeof k==='string'&&/^\d{1,2}\/\d{1,2}\/\d\/\d{1,5}$/.test(k)
  const date=n=>n===undefined||Number.isInteger(n)&&n>=0&&n<=s.month
  if(d.recent!==undefined&&(!Array.isArray(d.recent)||d.recent.length>24||!d.recent.every(line))) return false
  if(s.visit?.line!==undefined&&!line(s.visit.line)||s.visit?.office!==undefined&&!key(s.visit.office)) return false
  for(const j of [s.runout,s.job,...s.orderQueue]) {
    if(j?.office===undefined&&j?.relief===undefined) continue
    if(!j.tender||!key(j.office)||!Number.isInteger(j.relief)||j.relief<0||j.relief>s.month+rescueMonths) return false
  }
  if(d.contacts===undefined) return true
  return !!d.contacts&&typeof d.contacts==='object'&&!Array.isArray(d.contacts)&&Object.entries(d.contacts).every(([id,n])=>
    +id>0&&String(+id)===id&&!!sites[id]&&!!plantAt(s,+id)&&n&&key(n.office)&&n.office.startsWith(id+'/')&&
    (n.apology===undefined||n.apology>=n.insult)&&
    [n.insult,n.apology,n.late,n.rescue,n.invited].every(date)&&
    (n.met===undefined||n.met===true&&n.invited!==undefined)&&
    (n.reply===undefined||n.invited!==undefined&&['signed','declined'].includes(n.reply))&&(n.door===undefined||/^snub[0-3]$/.test(n.door)))
}
