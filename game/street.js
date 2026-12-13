'use strict'

// A journey keeps its identity through queues, redraws and reloads. No economy RNG is consumed.
const streetNames=[
  ['Hans','Franz','Kurt','Otto','Ali','Heinz','Rudi','Walter','Emil','Gustav','Erwin','Vito','Jonas','Karl','Jan','Leo'],
  ['Olga','Rosa','Lotte','Leyla','Eva','Grete','Marta','Ada','Inge','Hedi','Frida','Anni','Rita','Pia','Luise','Klara']
]
const streetFamilies=['Feierabend','Kurz','Siebenschön','Yilmaz','Flott','Schuster','Bunt','Weber','Lang','Rossi','Klein',
  'Kupfer','Pfeiffer','König','Schmitz','Blum','Wolke','Nguyen','Krause','Hellwig','Sommer','Müller','Funke','Vogel']

function streetResident(serial,route,rider) {
  // A stride coprime to the story count cycles through every story on every route.
  const key=((serial+streetLimit)*11+route)>>>0
  let bits=Math.imul(key^0x7f4a7c15,0x45d9f3b)
  bits=Math.imul(bits^(bits>>>16),0x45d9f3b)>>>0
  const female=!!((rider??bits)&1)
  const name=streetNames[+female][bits>>>1&15]+' '+streetFamilies[(bits>>>5)%streetFamilies.length]
  return {key,route,rider,name,female,look:bits>>>10&255,tone:bits>>>18&3,hair:(bits>>>20)%5,voice:bits>>>8}
}

// Fresh donations make the local news. Regulars remember a favourite cause for years.
function streetMemory(s,person) {
  const gifts=s.mayor?.giving
  if(!gifts) return
  const known=Object.keys(gifts).filter(kind=>{
    const age=s.month-gifts[kind]
    return Math.floor(person.voice/43)%100<Math.max(28,100-4*Math.max(0,age-6))
  })
  if(known.length) return known[person.voice%known.length]
}

// Awareness, purchase intent and civic memory measure different things.
// Each resident has a stable reach threshold and a personal price ceiling.
function streetOpinion(s,person,id,topic) {
  const {voice}=person,kind=streetMemory(s,person)
  if(topic==='town') return {yes:!!kind,line:kind||'none',variant:voice%3}
  const share=marketShare(s,id)
  const reach=share.own?Math.min(96,20+(share.percent||0)*1.3+Math.log2(share.own)*3):0
  const seen=voice%100<reach
  const supporter=!seen&&share.own>0&&donationUntil(s)>s.month&&voice%100<reach+donationPercent
  const reputation=s.network.reputation
  const variant=Math.floor(voice/100)%3
  if(topic==='brand') {
    const knows=seen||!!kind||voice%100<reputation||s.strike
    const line=!knows?'unknown':s.strike?'strike':s.water.pollution>40?'water':
      reputation<30?'bad':reputation>=70?'good':'familiar'
    return {yes:!!knows,line,variant}
  }
  const expensive=s.prices[id]>products[id].price*(.93+(voice%24)/100)
  const line=!share.own?'missing':!seen&&!supporter?'unseen':expensive?'price':
    reputation<30?'doubt':supporter?'support':'buy'
  return {yes:line==='buy'||line==='support',line,variant}
}

const pollTopics=['brand','goods','town']
const pollSize=48

// A follow-up question must not renew old votes on the other two topics.
function askResident(s,interview,topic) {
  if(!interview||!pollTopics.includes(topic)) return
  const {person,id}=interview,{key}=person
  const result=streetOpinion(s,person,id,topic)
  interview.reply={topic,...result}
  const poll=s.streetPoll??=[]
  const index=poll.findIndex(r=>r.key===key&&r.id===id)
  const row=index<0?{id,key}:poll.splice(index,1)[0]
  row[topic]={yes:result.yes,month:s.month}
  poll.push(row)
  if(poll.length>pollSize) poll.shift()
}

function streetCounts(s,id) {
  if(!s.streetPoll) return []
  const rows=s.streetPoll.filter(r=>r.id===id)
  return pollTopics.map(topic=>{
    const voters=rows.filter(r=>r[topic]&&s.month-r[topic].month<12)
    return {topic,count:voters.length,yes:voters.filter(r=>r[topic].yes).length}
  }).filter(r=>r.count)
}

function validateStreetPoll(s,fail) {
  if(!Array.isArray(s.streetPoll)||s.streetPoll.length>pollSize) fail()
  const voters=new Set()
  for(const r of s.streetPoll) {
    if(!Number.isSafeInteger(r?.id)||!products[r.id]||!Number.isSafeInteger(r.key)||r.key<0) fail()
    const key=r.key+'-'+r.id
    if(voters.has(key)||!pollTopics.some(topic=>r[topic])) fail()
    voters.add(key)
    for(const topic of pollTopics) {
      const v=r[topic]
      if(v!==undefined&&(typeof v?.yes!=='boolean'||!Number.isSafeInteger(v.month)||v.month<0||v.month>s.month)) fail()
    }
  }
}
