'use strict'

// Once a break starts, its topic, speakers and their feelings belong to that moment in the shift.
const conversationLimit=12
const conversationPlaces={door:'Am Durchgang',bench:'Auf der Pausenbank',pack:'An den Packtischen',press:'An den Pressen',floor:'In der Halle'}

// Keep the complaint within earshot of the same shift. The paper cannot invent the missed meal.
function sharedBreaks(s,shared) {
  s.talks=shared
  if(!shared&&s.missedMeal&&s.month-s.missedMeal.month<=3) s.missedMeal.resolved??=s.month
}
function lunchWitness(s,w) {
  const miss=s.missedMeal
  return miss&&s.month-miss.month<=3&&(w.serial===miss.receiver||miss.speakers?.includes(w.serial))
}
function gateStory(s,{pair}) {
  const miss=s.missedMeal
  if(!miss||s.month-miss.month>3) return
  if(!miss.speakers) {
    if(miss.resolved===undefined&&pair.some(w=>w.serial===s.posts[5])) return 'coldPlate'
    return
  }
  if(!pair.every(w=>miss.speakers.includes(w.serial))) return
  if(miss.resolved!==undefined&&miss.reported!==undefined&&!miss.thanked) return 'plateSaved'
  if(miss.resolved===undefined&&s.news[0]?.postcard==='gateLetter'&&!miss.read) return 'gateLetter'
}

// These conversations have their own endings. The paper can continue the story next month.
const staffStories={
  ...Object.fromEntries(staffLetters.map(key=>[key,s=>s.news[0]?.postcard===key])),
  coldPlate:(s,c)=>gateStory(s,c)==='coldPlate',
  plateSaved:(s,c)=>gateStory(s,c)==='plateSaved',
  gateLetter:(s,c)=>gateStory(s,c)==='gateLetter',
  ...Object.fromEntries(staffDinners.map(({topic},tier)=>[topic,s=>s.dinner?.month===s.month&&s.dinner.tier===tier&&s.missedMeal?.month!==s.month])),
  slides:s=>s.advisorMonth===s.month,
  noTime:s=>s.visits?.refusals&&s.network.plants.some(p=>visitRecord(s,p,'refusals')!==undefined&&
    p.rival?.deal?.kind==='help'&&!p.rival.deal.declined),
  lateLunch:s=>s.pact?.meal&&s.pact.until===s.month
}
const breakTopics={
  jam:s=>s.chatting&&s.cart.stopped,
  suggestion:(s,{heard})=>heard>=0,
  quit:(s,{people})=>people.some(p=>p.mood<35),
  ...staffStories,
  loyal:(s,{people})=>people.every(p=>p.mood>=72&&p.trust>=75),
  overtime:s=>s.hours>8,
  wages:s=>s.wage<100,
  raise:s=>s.wage>100,
  smoke:(s,{pair})=>s.smoking==='Verbot'&&pair.some(w=>w.trait===2),
  fumes:s=>s.fumes>15||airPeak(s,0).peak>=coughLevel,
  heat:s=>airPeak(s,1).peak>=sweatLevel,
  safety:s=>s.closeCalls&&protection(s)<3,
  press:s=>s.presses.some(p=>!p.removed&&p.health<40),
  money:s=>s.money<0,
  crisis:s=>s.crisis,
  win:s=>s.month<5&&s.network.holiday==='geliefert',
  deadline:s=>s.network.holiday==='offen',
  door:s=>s.doors.size>1,
  seat:(s,{place})=>place==='bench',
  stool:s=>!count(s,'seat'),
  meal:s=>activePact(s)?.meal,
  union:s=>s.union,
  train:s=>s.rail,
  lab:s=>s.research,
  shares:s=>s.listing,
  expansion:s=>controlledPlants(s)>0,
  cans:s=>s.job?.product===0,
  payday:s=>s.accounts.length,
  jammed:s=>s.waiting>=4,
  missing:s=>s.vacancies,
  driver:s=>s.purchase,
  pride:s=>s.deliveries>0
}
const smallTalk=['football','thermos','photo','radio','pencils','bread','clock','dance']

// The boss hears less than a colleague does. Concrete experiences take precedence over general morale.
function staffViews(s,w,{mood,trust}=rapport(s,w),privateTalk=false) {
  if(!privateTalk&&trust<35) return ['careful','notes','fine']
  const choices=[]
  if(s.month-w.answerMonth<=3) choices.push(w.heard?'heard':'ignored')
  const [smog,heat]=workerAir(s,w)
  if(smog>=coughLevel||heat>=sweatLevel) choices.push('breath')
  if(w.trait===2&&s.smoking==='Verbot') choices.push('ban')
  if(s.wage<100) choices.push('rent')
  if(s.hours>8) choices.push('late')
  if(s.wage>100) choices.push('reward')
  if(!s.talks) choices.push('alone')
  if(trust<35) choices.push('suspicion','silent')
  const tone=moodTone(mood)
  const outlook=tone==='bad'?['leave','tired','sunday','rain','listen','ideas']:
    tone==='mixed'?['mixed','fair','team','ideas','listen','laugh']:
    ['home','friends','quality','laugh','gate','apprentice']
  if(tone==='good'&&trust>=70) outlook.push('recommend','stay','respect')
  if(tone==='good'&&s.job?.product===0) outlook.push('craft')

  // Give colleagues on equal pay different answers, even on their first shift.
  const start=(w.serial+w.trait+Math.floor(s.month/3))%outlook.length
  return choices.concat(outlook.slice(start),outlook.slice(0,start))
}

// Prefer a new subject, then the least recent one. No draw from the economic random stream.
function freshStory(log,field,choices) {
  const age=id=>log.findIndex(c=>c[field]===id)
  const fresh=choices.find(id=>age(id)<0)
  return fresh||choices.reduce((a,b)=>age(a)>age(b)?a:b)
}
function recordTalk(s,a,b,until,place) {
  const log=s.conversations??=[]
  const id=(log[0]?.id||0)+1
  const pair=[a,b]
  const people=pair.map(w=>({serial:w.serial,name:w.name,look:w.look,...rapport(s,w)}))
  const heard=pair.findIndex(w=>w.heard&&s.month-w.answerMonth<=3)
  const context={people,pair,place,heard}
  const topics=Object.keys(breakTopics).filter(key=>breakTopics[key](s,context))

  // Make room for lunch and football even if a large works always has news.
  const start=(a.serial+b.trait+id)%smallTalk.length
  const everyday=smallTalk.slice(start).concat(smallTalk.slice(0,start))
  const topic=gateStory(s,context)||freshStory(log,'topic',id%4===0?everyday.concat(topics):topics.concat(everyday))
  const first=people[0].mood===people[1].mood?id%2:Number(people[1].mood<people[0].mood)
  let voice=first,view=null

  // Some stories have their own ending. Otherwise let a colleague change the subject.
  if(topic==='coldPlate') {
    voice=pair.findIndex(w=>w.serial===s.posts[5])
    s.missedMeal.speakers=[pair[voice].serial,pair[1-voice].serial]
    s.missedMeal.reported=s.month
  } else if(topic==='plateSaved'||topic==='gateLetter') {
    voice=pair.findIndex(w=>w.serial===s.missedMeal.speakers[0])
    if(topic==='plateSaved') s.missedMeal.thanked=true
    else s.missedMeal.read=true
  } else if(topic==='jam') view=people[first].mood>=65?'jamGood':'jamBad'
  else if(topic==='suggestion') voice=heard
  else if(topic!=='quit'&&topic!=='loyal'&&!Object.hasOwn(staffStories,topic)) {
    const views=pair.map((w,i)=>staffViews(s,w,people[i],true))
    view=freshStory(log,'view',[...views[first],...views[1-first]])
    if(!views[first].includes(view)) voice=1-first
  }
  const entry={id,time:s.time,until,place,people,topic,view,voice}
  log.unshift(entry)
  if(log.length>conversationLimit) log.pop()
  return entry
}

// A chat across two nearby workstations never holds up a job or a delivery.
function benchTalk(s,m) {
  const last=s.conversations?.[0]
  if(!s.talks||s.incident||s.strike||s.meeting||s.time<(last?last.until+10:MONTH)) return
  const pairs=[[3,4,'pack'],[0,1,'press']]
  if(last?.place==='pack') pairs.reverse()
  for(const [i,j,task] of pairs) {
    const a=employee(s,i),b=employee(s,j)
    if(!a||!b||a.pastime||b.pastime||!atWork(a,task)||!atWork(b,task)) continue
    const {x,y}=a.agent,dx=b.agent.x-x,dy=b.agent.y-y
    const distance=Math.abs(dx)+Math.abs(dy)
    if(!distance||distance>3||dx&&dy) continue
    let clear=true
    for(let n=1;n<distance;n++) if(!m.costs[cell(x+n*Math.sign(dx),y+n*Math.sign(dy))]) clear=false
    if(!clear) continue
    recordTalk(s,a,b,s.time+15,task)
    return
  }
}

function validateTalk(s,fail) {
  if(s.conversations===undefined) return
  if(!Array.isArray(s.conversations)||s.conversations.length>conversationLimit) fail()
  for(const entry of s.conversations) {
    if(!entry||!Number.isSafeInteger(entry.id)||entry.id<1||![entry.time,entry.until].every(Number.isFinite)||
        entry.time>s.time||entry.until<entry.time||typeof entry.place!=='string'||
        !Object.hasOwn(conversationPlaces,entry.place)||typeof entry.topic!=='string'||
        !Object.hasOwn(breakTopics,entry.topic)&&!smallTalk.includes(entry.topic)||
        entry.view!==null&&typeof entry.view!=='string'||![0,1].includes(entry.voice)||
        !Array.isArray(entry.people)||entry.people.length!==2) fail()
    for(const w of entry.people) {
      if(!w||!Number.isInteger(w.serial)||!Number.isInteger(w.look)||!crew[w.look]||typeof w.name!=='string'||
         ![w.mood,w.trust].every(v=>Number.isInteger(v)&&v>=0&&v<=100)) fail()
    }
  }
}
