'use strict'

// Once a break starts, its topic, speakers and their feelings belong to that moment in the shift.
const conversationLimit=12
const conversationPlaces={door:'Am Durchgang',bench:'Auf der Pausenbank',pack:'An den Packtischen',press:'An den Pressen',floor:'In der Halle'}

// Keep the complaint within earshot of the same shift. The paper cannot invent the missed meal.
function sharedBreaks(s,shared,byOwner=true) {
  if(s.talks&&!shared&&byOwner) {
    startPassageCheck(s,'stagger')
    recordIntervention(s,manualCause(s,'stagger'),'stagger')
    noteAchievement(s,'stagger')
  }
  s.talks=shared

  // Changing the last setting can complete the lesson while the clock is paused.
  if(!shared&&byOwner&&s.guideTarget?.key==='layout'&&openDoorCount(s)>1) syncCareerGoal(s)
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

// A pay story belongs to two real colleagues. A raise follows its recipient, never a post or a surname.
function paySpeaker(s,pair,key) {
  const note=s.payVoices?.[key]
  return note&&recentPayEvent(s,note.month,12)?pair.findIndex((w,i)=>w.serial===note.serial&&pair[1-i].serial===note.peer):-1
}
function recentPayEvent(s,month,limit) {
  return !s.lost&&month>=Math.max(s.voiceSince||0,s.month-limit)&&month<=s.month
}
function loyalAfterRaise(s,w,person) {
  return w.lastRaise?.voluntary&&recentPayEvent(s,w.lastRaise.month,12)&&person.trust>=65&&
    person.mood>=45&&!s.hilde?.arrears&&!(w.payRefused>=w.lastRaise.month)
}
const payWitnesses={
  // Compare just the two payslips on this bench. There may be 500 people in the works.
  payLesson(s,{pair}) {
    const recruits=recentRecruits({month:s.month,workers:pair})
    return pair.findIndex((w,i)=>payComparison(s,w,recruits)===pair[1-i]&&
      recentPayEvent(s,pair[1-i].joined,5)&&!(w.lastRaise?.month>=pair[1-i].joined))
  },
  lessonOver(s,{pair}) {
    const i=paySpeaker(s,pair,'payLesson')
    if(i<0) return -1
    const a=pair[i],b=pair[1-i]
    return a.lastRaise?.month>=s.payVoices.payLesson.month&&department(a)===department(b)&&
      a.ability===b.ability&&monthlyWage(s,a)>=monthlyWage(s,b)?i:-1
  },
  foldedNote(s,{pair,people}) {
    return pair.findIndex((w,i)=>loyalAfterRaise(s,w,people[i])&&s.month-w.lastRaise.month<=1&&
      !(w.answerKey==='wage'&&w.answerMonth===w.lastRaise.month))
  },
  scrapPaper(s,{pair,people}) {
    const i=paySpeaker(s,pair,'foldedNote')
    return i>=0&&s.month>s.payVoices.foldedNote.month&&loyalAfterRaise(s,pair[i],people[i])&&
      people[1-i].trust>=45&&pair[i].lastRaise.month<=s.payVoices.foldedNote.month&&
      (s.crisis||s.history?.[0]?.profit<0)?i:-1
  },
  orderPad(s,{pair,people}) {
    const i=paySpeaker(s,pair,'scrapPaper')
    return i>=0&&s.month>s.payVoices.scrapPaper.month&&loyalAfterRaise(s,pair[i],people[i])&&
      !s.crisis&&s.history?.[0]?.profit>0&&s.job?i:-1
  },
  soupClause(s,{pair}) {
    const pact=activePact(s)
    return pact?.meal&&recentPayEvent(s,pact.started,2)&&pair.every(w=>w.joined<=pact.started)?
      pair.findIndex(w=>w.serial===pact.serial):-1
  },
  backInside(s,{pair}) {
    const pact=activePact(s)
    return pact&&recentPayEvent(s,pact.started,2)&&s.refusal?.walkout&&s.refusal.due===s.strikeSince&&
      s.strikeSince===pact.started&&s.refusal.serial===pact.serial&&pair.every(w=>w.joined<=s.strikeSince)?
      pair.findIndex(w=>w.serial===pact.serial):-1
  }
}

// Leave a month between these exchanges and keep longer silences for each individual punchline.
function choosePayStory(s,context) {
  if(s.lost||s.strike||context.pair.some(w=>w.notice)||Object.values(s.payVoices||{}).some(n=>n.month===s.month)) return
  for(const [key,witness] of Object.entries(payWitnesses)) {
    if(s.payVoices?.[key]?.month>=s.month-12) continue
    const voice=witness(s,context)
    if(voice>=0) return {key,voice}
  }
}

// A decision during an exchange can retire its remaining lines before the next bubble.
function livePayStory(s,chat,pair) {
  if(!Object.hasOwn(payWitnesses,chat.topic)) return true
  return !pair.some(w=>w.notice)&&paySpeaker(s,pair,chat.topic)===chat.voice&&
    payWitnesses[chat.topic](s,{pair,people:pair.map(w=>rapport(s,w))})===chat.voice
}

// These conversations have their own endings. The paper can continue the story next month.
const staffStories={
  ...Object.fromEntries(Object.keys(payWitnesses).map(key=>[key,(_,c)=>c.payStory?.key===key])),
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
  fumes:(s,c)=>c.air.some(a=>a[0]>=coughLevel),
  heat:(s,c)=>c.air.some(a=>a[1]>=sweatLevel),
  safety:(s,c)=>s.closeCalls&&protection(s)<3&&c.pair.some(w=>w.serial===s.endangered),
  press:s=>!finishingLine(s)&&wornPress(s)>=0,
  money:s=>s.money<0&&(s.accounts.length||s.job&&!s.job.spot&&!s.job.internal),
  crisis:s=>s.crisis,
  win:s=>s.month<5&&s.network.holiday==='geliefert',
  deadline:s=>s.network.holiday==='offen',
  door:s=>openDoorCount(s)>1,
  seat:(s,{place})=>place==='bench'&&count(s,'seat'),
  stool:s=>!count(s,'seat'),
  meal:s=>activePact(s)?.meal,
  union:s=>s.union,
  train:s=>s.rail?.received>0,
  lab:s=>s.research,
  shares:s=>s.listing,
  expansion:s=>controlledPlants(s)>0,
  cans:s=>s.job?.product===0&&s.presses.every(p=>!p.removed),
  payday:s=>s.accounts.length,
  jammed:s=>!finishingLine(s)&&s.waiting>=4,
  missing:s=>s.vacancies,
  driver:s=>s.purchase,
  pride:s=>s.deliveries>0
}
const smallTalk=['football','thermos','photo','radio','pencils','bread','clock','dance']

// The boss hears less than a colleague does. Concrete experiences take precedence over general morale.
function staffViews(s,w,{mood,trust}=rapport(s,w),privateTalk=false) {
  if(!privateTalk&&trust<35) return ['careful','notes','fine']
  const choices=[]
  if(recentReview(w,s,w.heard)) choices.push(w.heard?'heard':'ignored')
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
  const heard=pair.findIndex(w=>recentReview(w,s,true))
  const context={people,pair,place,heard,air:pair.map(w=>workerAir(s,w))}
  const history=log[0]?.history||log.map(c=>c.topic)
  context.payStory=choosePayStory(s,context)
  const topics=eligibleScripts(s,context,log)

  // Make room for lunch and football even if a large works always has news.
  const start=(a.serial+b.trait+id)%smallTalk.length
  const everyday=smallTalk.slice(start).concat(smallTalk.slice(0,start))
  const rotation=id%4===0?everyday.concat(topics):topics.concat(everyday)
  const followUp=topics.find(key=>scriptRules.get(key)?.followUp&&!log.some(c=>c.topic===key))
  const personal=topics.find(key=>(key==='suggestion'||Object.hasOwn(staffStories,key))&&!log.some(c=>c.topic===key))
  const topic=gateStory(s,context)||context.payStory?.key||personal||followUp||
    rotation.find(key=>!history.includes(key))||
    rotation.reduce((a,b)=>history.indexOf(a)>history.indexOf(b)?a:b)
  const first=people[0].mood===people[1].mood?id%2:Number(people[1].mood<people[0].mood)
  let voice=first,view=null

  // Some stories have their own ending. Otherwise let a colleague change the subject.
  const script=scriptRules.get(topic)
  if(topic===context.payStory?.key) {
    voice=context.payStory.voice
    const memories=s.payVoices??={}
    memories[topic]={month:s.month,serial:pair[voice].serial,peer:pair[1-voice].serial}
  } else if(script?.speaker) voice=script.speaker(s,context)
  else if(topic==='coldPlate') {
    voice=pair.findIndex(w=>w.serial===s.posts[5])
    s.missedMeal.speakers=[pair[voice].serial,pair[1-voice].serial]
    s.missedMeal.reported=s.month
  } else if(topic==='plateSaved'||topic==='gateLetter') {
    voice=pair.findIndex(w=>w.serial===s.missedMeal.speakers[0])
    if(topic==='plateSaved') s.missedMeal.thanked=true
    else s.missedMeal.read=true
  } else if(topic==='jam') view=people[first].mood>=65?'jamGood':'jamBad'
  else if(topic==='suggestion') voice=heard
  else if(!script&&!['quit','loyal','safety','heat','fumes'].includes(topic)&&!Object.hasOwn(staffStories,topic)) {
    const views=pair.map((w,i)=>staffViews(s,w,people[i],true))
    view=freshStory(log,'view',[...views[first],...views[1-first]])
    if(!views[first].includes(view)) voice=1-first
  }
  if(topic==='safety') voice=pair.findIndex(w=>w.serial===s.endangered)
  if(topic==='fumes'||topic==='heat') {
    const index=topic==='heat'?1:0
    voice=context.air[0][index]>=context.air[1][index]?0:1
  }
  const entry={id,time:s.time,until,place,people,topic,view,voice}
  if(!Object.hasOwn(payWitnesses,topic)) recallRun(s,entry)

  // Keep the entire rotation and unresolved questions once, even after the corresponding transcript expires.
  const next=followUpFor.get(topic)
  const pending=context.notes.filter(q=>(q.key!==topic&&q.key!==next)||!pair.every(w=>q.speakers.includes(w.serial)))
  if(next) pending.unshift({key:next,month:s.month,speakers:[pair[voice].serial,pair[1-voice].serial],
    ...(next==='fullBin'?{product:s.product}:{})})
  if(pending.length) entry.notes=pending.slice(0,32)
  if(log[0]) {
    delete log[0].history
    delete log[0].notes
  }
  entry.history=[topic,...history.filter(key=>key!==topic)]
  log.unshift(entry)
  if(log.length>conversationLimit) log.pop()
  return entry
}

// A packer can recall a previous shift in person. The next reply starts with the original speaker.
function chatLines(chat) {
  const lines=shopScenes.get(chat.topic).concat(shopScenes.get(chat.view)||[])
  const memory=chat.recollection
  if(memory) lines.unshift(memory.qty?'Beim Rekord haben wir alles eingepackt. Jetzt suchen wir die Urkunde.':
    'Beim ersten Stück haben wir nachgemessen. Jetzt messen sie, wie lange wir dafür brauchen.')
  return lines
}
function chatSpeaker(chat,turn) {
  if(chat.recollection&&!turn) return chat.people.findIndex(p=>p.serial===chat.recollection.serial)
  return (turn+chat.voice+(chat.recollection?1:0))%2
}

// Among simultaneous encounters prefer people we have not just heard together.
function lastExchange(s,a,b) {
  return s.conversations?.find(chat=>sameCrew(chat,[a,b]))?.id||0
}

// A chat across two nearby workstations never holds up a job or a delivery.
function benchTalk(s,m) {
  const last=s.conversations?.[0]
  if(!s.talks||s.incident||s.strike||s.meeting||s.time<(last?last.until+10:MONTH)) return
  let best
  for(const [i,j,task] of [[3,4,'pack'],[0,1,'press']]) {
    const a=employee(s,i),b=employee(s,j)
    if(!a||!b||a.pastime||b.pastime||!atWork(a,task)||!atWork(b,task)) continue
    const {x,y}=a.agent,dx=b.agent.x-x,dy=b.agent.y-y
    const distance=Math.abs(dx)+Math.abs(dy)
    if(!distance||distance>3||dx&&dy) continue
    let clear=true
    for(let n=1;n<distance;n++) if(!m.costs[cell(x+n*Math.sign(dx),y+n*Math.sign(dy))]) clear=false
    if(!clear) continue
    const recent=lastExchange(s,a,b)
    if(!best||recent<best.recent) best={a,b,task,recent}
    if(!recent) break
  }
  if(best) recordTalk(s,best.a,best.b,s.time+15,best.task)
}

function validateTalk(s,fail) {
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  const serial=n=>valid(n)&&n<s.serial
  const pair=n=>valid(n?.month)&&n.month<=s.month&&serial(n.serial)&&serial(n.peer)&&n.serial!==n.peer
  if(s.voiceSince!==undefined&&(!valid(s.voiceSince)||s.voiceSince>s.month+1)) fail()
  if(s.mentoring!==undefined&&!pair(s.mentoring)) fail()
  if(s.payVoices!==undefined&&(!s.payVoices||typeof s.payVoices!=='object'||Array.isArray(s.payVoices)||
      Object.entries(s.payVoices).some(([key,n])=>!Object.hasOwn(payWitnesses,key)||!pair(n)))) fail()
  if(s.conversations===undefined) return
  if(!Array.isArray(s.conversations)||s.conversations.length>conversationLimit) fail()
  for(const entry of s.conversations) {
    if(!entry||!Number.isSafeInteger(entry.id)||entry.id<1||![entry.time,entry.until].every(Number.isFinite)||
        entry.time>s.time||entry.until<entry.time||typeof entry.place!=='string'||
        !Object.hasOwn(conversationPlaces,entry.place)||typeof entry.topic!=='string'||
        !Object.hasOwn(breakTopics,entry.topic)&&!smallTalk.includes(entry.topic)||
        entry.view!==null&&typeof entry.view!=='string'||![0,1].includes(entry.voice)||
        !Array.isArray(entry.people)||entry.people.length!==2) fail()
    if(entry.notes!==undefined&&(entry!==s.conversations[0]||!Array.isArray(entry.notes)||entry.notes.length>32||
       entry.notes.some(q=>!scriptRules.get(q?.key)?.followUp||!Number.isSafeInteger(q.month)||q.month<0||q.month>s.month||
         q.product!==undefined&&(!Number.isInteger(q.product)||!products[q.product])||
         !Array.isArray(q.speakers)||q.speakers.length!==2||q.speakers[0]===q.speakers[1]||
         q.speakers.some(id=>!Number.isSafeInteger(id)||id<0||id>=s.serial)))) fail()
    if(entry.history!==undefined&&(!Array.isArray(entry.history)||entry!==s.conversations[0]||
       entry.history[0]!==entry.topic||new Set(entry.history).size!==entry.history.length||
       entry.history.some(key=>typeof key!=='string'||!Object.hasOwn(breakTopics,key)&&!smallTalk.includes(key)))) fail()
    for(const w of entry.people) {
      if(!w||!Number.isInteger(w.serial)||!Number.isInteger(w.look)||!crew[w.look]||typeof w.name!=='string'||
         ![w.mood,w.trust].every(v=>Number.isInteger(v)&&v>=0&&v<=100)) fail()
    }
  }
}

// A script has exactly two voices. The first is chosen once from the pair actually present.
const coreSubjects=Object.keys(breakTopics)
const originalIssues={press:'press',jam:'traffic',heat:'heat',fumes:'air',safety:'crossing',
  overtime:'hours',wages:'wage',smoke:'smoke',stool:'rest'}
const scriptRules=new Map(),scriptGroups=[]
function exchangeGroup(section,names,when,attributes={}) {
  const keys=names.split(' ')
  const rule={section,keys,when,...attributes}
  scriptGroups.push(rule)
  for(const key of keys) {
    if(Object.hasOwn(breakTopics,key)||smallTalk.includes(key)) throw Error('Duplicate scene '+key)
    scriptRules.set(key,rule)
    breakTopics[key]=when
  }
}

function openDoorCount(s) { return s.doors.size-(s.doorWork?.length||0) }
function wornPress(s) { return s.presses.findIndex(p=>!p.removed&&!p.service&&p.health<40) }
function sameCrew(chat,pair) { return pair.every(w=>chat.people.some(p=>p.serial===w.serial)) }

function eligibleScripts(s,context,log) {
  const topics=coreSubjects.filter(key=>breakTopics[key](s,context))
  const extra=[],resolved=[]
  context.prior=log.filter(chat=>sameCrew(chat,context.pair))
  context.notes=(log[0]?.notes||[]).filter(q=>s.month-q.month<=6&&(q.product===undefined||q.product===s.product))

  // Evaluate shared conditions once per group. Do not mix the end of one scene with another.
  for(const rule of scriptGroups) {
    if(!rule.when(s,context)) continue
    if(rule.speaker&&rule.speaker(s,context)<0) continue
    const pool=rule.followUp?resolved:extra
    pool.push(...rule.keys)
  }
  const offset=(context.pair[0].serial+context.pair[1].serial+(log[0]?.id||0)*13)%Math.max(1,extra.length)
  return resolved.concat(topics,extra.slice(offset),extra.slice(0,offset))
}

// A fix belongs to the colleagues who raised the issue. Stop thanking management after the first time.
const followUpFor=new Map()
function afterRepair(section,name,names,fixed) {
  const source=names.split(' ')
  for(const key of source) followUpFor.set(key,name)
  const note=c=>c.notes.find(q=>q.key===name&&c.pair.every(w=>q.speakers.includes(w.serial)))
  exchangeGroup(section,name,(s,c)=>note(c)&&fixed(s,c),{
    followUp:source,
    speaker:(s,c)=>c.pair.findIndex(w=>w.serial===note(c).speakers[0])
  })
}

const productionScene=(...args)=>exchangeGroup('production',...args)
productionScene('tinSong upside lidStamp dent twist counting',s=>s.job?.product===0&&s.presses.every(p=>!p.removed))
productionScene('pressBeat chalkTurn earTest',s=>!finishingLine(s)&&wornPress(s)>=0,{issue:'press'})
productionScene('greaseTag wrenchLoan',s=>s.presses.some(p=>p.service&&!p.removed))
productionScene('brownPaper tieLoop signature corners returnBox',(_,c)=>c.place==='pack')
productionScene('cartWhistle palletLane detour singleFile',s=>s.cart.stopped&&openDoorCount(s)===1,{issue:'traffic'})
productionScene('shelfCount parcelTower fastSide',s=>s.waiting>=4)
productionScene('emptyBin orderBook lastBlank',s=>concerns.stock.open(s),{issue:'stock'})
productionScene('grain knots',s=>s.job?.product===9&&finishingLine(s))
productionScene('selvedge rollMark',s=>s.job?.product===16&&finishingLine(s))
productionScene('hinge handle',s=>s.job?.product===1&&finishingLine(s))
productionScene('stockCard bufferChalk',s=>count(s,'buffer'))
productionScene('together paceLabel',s=>s.presses.every(p=>!p.removed&&p.health>=70)&&s.deliveries>0)
productionScene('trainingNotes sampleShelf batchCard gaugeZero',s=>s.job)
afterRepair('production','steadyBeat','press pressBeat chalkTurn earTest',s=>s.presses.every(p=>!p.removed&&!p.service&&p.health>=70))
afterRepair('production','newShortcut','jam cartWhistle palletLane detour singleFile',s=>openDoorCount(s)>1&&!s.cart.stopped)
afterRepair('production','fullBin','emptyBin orderBook lastBlank',s=>s.stock[s.product]>0)
afterRepair('production','clearTable','jammed shelfCount parcelTower fastSide',s=>s.job&&s.waiting===0&&s.deliveries>0)

// The same light cycle, roster, breathing zone and idle poses as the people drawn on the floor.
function nightCrew(s) {
  return Math.cos(motionTime(s)*Math.PI/60)<0&&s.workers.some(w=>w.onDuty===false&&!w.training&&!w.sick)
}
function neighbourAtRest(s,c,activity) {
  return s.workers.some(w=>w.onDuty&&w.agent&&w.pastime===activity&&!c.pair.includes(w)&&
    c.pair.some(({agent:a})=>a&&Math.abs(a.x-w.agent.x)+Math.abs(a.y-w.agent.y)<=5))
}
const conditionsScene=(...args)=>exchangeGroup('conditions',...args)
const affectedBy=(issue,index)=>({issue,roles:'Exposed worker and colleague',
  speaker:(_,c)=>c.air.findIndex(a=>a[index]>=(index?sweatLevel:coughLevel))})
const smokerSpeaks={roles:'Smoker and colleague',speaker:(_,c)=>c.pair.findIndex(w=>w.trait===2)}
conditionsScene('lastTram soupKeys spareApron schoolGate inkSleeve',s=>s.hours>8,{issue:'hours'})
conditionsScene('doubleEntry longDivision tiredHands',s=>s.hours===12,{issue:'hours'})
conditionsScene('moonClock bakery silentHall nightBus',s=>nightCrew(s))
conditionsScene('matchbook spareMinute coatPocket',s=>s.smoking==='Verbot',{...smokerSpeaks,issue:'smoke'})
conditionsScene('rainRoof outsideOnly',s=>s.smoking==='Hof',smokerSpeaks)
conditionsScene('ashTray',s=>s.smoking==='Halle',smokerSpeaks)
conditionsScene('greySleeve chalkCloud finePrint scarf',breakTopics.fumes,affectedBy('air',0))
conditionsScene('coldWater butterPaper coolSide saltLine',breakTopics.heat,affectedBy('heat',1))
conditionsScene('yellowPaint shoePrint',s=>s.closeCalls>0&&protection(s)<3,{issue:'crossing'})
conditionsScene('mirrorHalf',breakTopics.safety,{issue:'crossing',roles:'Worker at the crossing and colleague',
  speaker:(s,c)=>c.pair.findIndex(w=>w.serial===s.endangered)})
conditionsScene('firstAidBox bandage',(_,c)=>c.pair.some(w=>w.firstAid),
  {speaker:(_,c)=>c.pair.findIndex(w=>w.firstAid),roles:'First aider and colleague'})
conditionsScene('rollCall',(_,c)=>c.pair.some(w=>w.fireSafety),
  {speaker:(_,c)=>c.pair.findIndex(w=>w.fireSafety),roles:'Fire warden and colleague'})
conditionsScene('sportsPage', (s,c)=>neighbourAtRest(s,c,'read'))
conditionsScene('cotRental', (s,c)=>neighbourAtRest(s,c,'cot'))
conditionsScene('dustMap', (s,c)=>neighbourAtRest(s,c,'wipe'))
conditionsScene('lullaby', (s,c)=>neighbourAtRest(s,c,'doze'))
conditionsScene('oilCan', (s,c)=>neighbourAtRest(s,c,'care'))
afterRepair('conditions','earlyHome','overtime lastTram soupKeys spareApron schoolGate inkSleeve doubleEntry longDivision tiredHands',s=>s.hours<=8)
afterRepair('conditions','freshShirt','fumes greySleeve chalkCloud finePrint scarf',(s,c)=>!breakTopics.fumes(s,c)&&airPeak(s,0).peak<coughLevel)
afterRepair('conditions','coolRoom','heat coldWater butterPaper coolSide saltLine',(s,c)=>!breakTopics.heat(s,c)&&airPeak(s,1).peak<sweatLevel)
afterRepair('conditions','safeWalk','safety yellowPaint mirrorHalf shoePrint',s=>protection(s)>=3)
afterRepair('conditions','courtyard','matchbook spareMinute coatPocket',s=>s.smoking==='Hof')
afterRepair('conditions','firstSeat','stool',breakTopics.seat)

// Short greetings turn into familiar rituals only after the two people have met.
const breakScene=(...args)=>exchangeGroup('breaks',...args)
const newestHire=(s,c)=>c.pair.findIndex((w,i)=>w.joined>c.pair[1-i].joined&&s.month-w.joined<3)
breakScene('benchSlat cushion seatMark lunchBox carvedHeart crumbTrail longSeat',breakTopics.seat)
breakScene('forgottenKey spoon cocoa raincoat parcelString quietBook pickle',(_,c)=>['door','bench'].includes(c.place))
breakScene('firstDay wrongName coatHook lunchBell',(s,c)=>newestHire(s,c)>=0,{speaker:newestHire,roles:'New arrival and veteran'})
breakScene('chessMove radioPlay spareTicket musicLesson pictureFrame borrowedCup',(_,c)=>c.prior.length>=2)
breakScene('hardDay halfBread emptyChair',(_,c)=>c.people.some(p=>p.mood<45))
breakScene('braveFace',(_,c)=>c.people.some(p=>p.trust<40),
  {speaker:(_,c)=>c.people.findIndex(p=>p.trust<40),roles:'Wary employee and confidant'})
breakScene('newTune picnic cookBook halfway',(_,c)=>c.people.every(p=>p.mood>=70))
breakScene('secretPlan keepsake',(_,c)=>c.people.every(p=>p.trust>=65))

// The person with the experience speaks first, independent of which portrait is on the left.
const payScene=(...args)=>exchangeGroup('pay',...args)
const recentReview=(w,s,heard)=>w.heard===heard&&s.month-w.answerMonth<=3&&
  (!w.answerKey||Boolean(concerns[w.answerKey].open(s,w))!==heard)
function employeeStory(names,roles,qualifies) {
  payScene(names,(s,c)=>c.pair.some(w=>qualifies(w,s)),{roles,
    speaker:(s,c)=>c.pair.findIndex(w=>qualifies(w,s))})
}
payScene('rentBook cheeseScale shoeShop payWindow tramTicket',breakTopics.wages,{issue:'wage'})
payScene('pianoLesson redEnvelope savingsBox cinema',breakTopics.raise)
payScene('roundSum passbook coins',s=>s.wage===100)
employeeStory('noticePin answeredNote noSignature','Employee whose request was met and colleague',(w,s)=>recentReview(w,s,true))
employeeStory('carbonCopy thirdMonth','Employee whose request was ignored and colleague',(w,s)=>recentReview(w,s,false))
employeeStory('firstStep newBadge apprenticeBook proudLetter','Newly promoted employee and colleague',(w,s)=>s.month-w.advancement?.month<3)
payScene('motion quorum chalkVote minuteBook',s=>s.union)
payScene('redColumn shortPencil',s=>s.money<0)
payScene('chairCount shareholderTea',breakTopics.shares)
payScene('newLetterhead twoGates',breakTopics.expansion)
employeeStory('trialDay samePhoto freshStart','Former applicant and colleague',w=>!!w.application)
payScene('opinionBox openDoor straightTalk',(_,c)=>c.people.some(p=>p.trust>=65)&&c.people.some(p=>p.trust<45),
  {speaker:(_,c)=>c.people.findIndex(p=>p.trust>=65),roles:'Confident employee and sceptic'})
afterRepair('pay','fairRaise','wages rentBook cheeseScale shoeShop payWindow tramTicket',s=>s.wage>=100)

// Talk about an invoice only while the matching consignment is still recent.
const customerScene=(...args)=>exchangeGroup('customers',...args)
const currentInvoice=s=>s.lastBill&&s.lastBill.due>s.lastBill.month&&s.month-s.lastBill.month<=1
const lateInvoice=s=>currentInvoice(s)&&s.lastBill.penalty>0
const repeats=s=>Object.values(s.network.clients).some(client=>client.orders>=2)
customerScene('streetNumber stampPad sampleCase fragile ribbonCut',s=>s.job&&!s.job.internal)
customerScene('gateBell packingSlip incomingScale loadingSpace',s=>s.purchase?.arrives>s.time)
customerScene('expressCup fastParcel',s=>s.purchase?.vendor===2)
customerScene('neighbourReceipt shortJourney',s=>s.purchase?.source&&s.purchase.vendor===null)
customerScene('halfLot reserveSheet supplierCall',s=>s.shortage>0)
customerScene('pencilQueue paperChain',s=>s.orderQueue.length)
customerScene('dateStamp',s=>s.orderQueue.some(o=>o.due<s.orderQueue[0].due))
customerScene('rushJob',s=>s.orderQueue[0]?.due<=s.month+1)
customerScene('standingChair regularThursday fourLots',s=>s.job?.standing||s.orderQueue.some(o=>o.standing))
customerScene('calendarDebt twoLedgers unpaidPostage',s=>s.accounts.length)
customerScene('shortCheque lateStamp promise',lateInvoice)
customerScene('untouchedSeal exactTime',s=>currentInvoice(s)&&!s.lastBill.penalty)
customerScene('fullPrice',s=>currentInvoice(s)&&!s.lastBill.penalty&&s.accounts.some(a=>a.name===s.lastBill.name))
customerScene('repeatLabel customerChair',repeats)
customerScene('familiarVoice',s=>s.job&&s.network.clients[s.job.name]?.orders>0)
customerScene('dockList emptyTruck reversingBell',(s,c)=>s.job&&[5,6].every(i=>c.pair.includes(employee(s,i))),
  {speaker:(s,c)=>c.pair.indexOf(employee(s,6)),roles:'Dispatch clerk and storekeeper'})
customerScene('driverKnot rearDoor',(s,c)=>s.job&&['Transport','Verpackung'].every(job=>c.pair.some(w=>w.job===job)),
  {speaker:(s,c)=>c.pair.findIndex(w=>w.job==='Transport'),roles:'Driver and packer'})
afterRepair('customers','fullLot','halfLot reserveSheet supplierCall',s=>!s.shortage&&s.lastReceipt>=0&&s.time-s.lastReceipt<=MONTH)
afterRepair('customers','paidInFull','shortCheque lateStamp promise',s=>currentInvoice(s)&&!s.lastBill.penalty)

// The district has its own calendar. New processes can arrive early through the actual research tree.
const localScene=(...args)=>exchangeGroup('district',...args)
const thisMonth=s=>s.news[0]?.month===s.month?s.news[0]:null
const hasPatentStatus=(s,state)=>Object.values(s.patents?.cases||{}).some(p=>patentState(s,p)===state)
localScene('testBatch chalkBoard labCoat',breakTopics.lab)
localScene('tomorrowPaper aheadClock',s=>s.research&&year(s)<techniques[s.research.id][1])
localScene('testPassed newManual',s=>thisMonth(s)?.completed!=null)
localScene('inventorName legalWait stampFee',s=>hasPatentStatus(s,'pending'))
localScene('exclusiveDoor lastPage',s=>hasPatentStatus(s,'active'))
localScene('publicPlan standardSheet',s=>(s.month+10)%12===0&&standardsIn(year(s)).some(id=>hasTech(s,id)))
localScene('railWatch',s=>s.rail?.train?.cars>1&&railInbound(s)>0,{era:'1955+'})
localScene('freightBell railCount',s=>s.rail?.train&&!(s.rail.buildUntil>s.time),{era:'1955+'})
localScene('rollerSong backwards',s=>deviceActive(s,'conveyor'))
localScene('craneHook signalHands',s=>deviceActive(s,'crane'),{era:'1952+'})
localScene('justEnough smallPiles lateMinute',s=>useJit(s),{era:'1985+'})
localScene('robotName steadyArm',s=>hasTech(s,16),{era:'2007+'})
localScene('drawerKey',s=>deviceActive(s,'spares'),{era:'1957+'})
localScene('secondSpare',s=>deviceActive(s,'spares')&&s.presses.some(p=>p.service),{era:'1957+'})
localScene('canalRace newSign',s=>s.network.plants.some(p=>p.open))
localScene('wireless dayTrip repairCafe',s=>year(s)<1960,{era:'1950–1959'})
localScene('television transistor',s=>year(s)>=1960&&year(s)<1970,{era:'1960–1969'})
localScene('carPool cassette',s=>year(s)>=1970&&year(s)<1980,{era:'1970–1979'})
localScene('homeComputer floppy',s=>year(s)>=1980&&year(s)<1990,{era:'1980–1989'})
localScene('dialTone faxPaper',s=>year(s)>=1990&&year(s)<2000,{era:'1990–1999'})
localScene('messageLimit streetMap',s=>year(s)>=2000&&year(s)<2010,{era:'2000–2009'})
localScene('phoneLens chatGroup',s=>year(s)>=2010&&year(s)<2020,{era:'2010–2019'})
localScene('scooterPark videoCall',s=>year(s)>=2020,{era:'2020+'})
