'use strict'

// The mayor knows the director personally. Customers judge the whole firm.
const townDesk=[23.5,-1.7,1.9]
const shelterDoor=[26,-12.1,1.35]
const shelterProjects=['Katzenwintergarten','Tierarztpraxis','Kleintierstation','Taubenturm']
const shelterStory='Drei Monate Futter für das Tierheim. Kater Kalle hat die Lieferung geprüft und den Karton behalten.'
const localOffices=['Gewerbeaufsicht','Umweltamt','Wasserbehörde']
const recoveryMonths=12
const civicActions={
  gift:{name:'Pralinen',cost:12,favor:7,reputation:0},
  donate:{name:'Feuerwehrspende',cost:40,favor:5,reputation:3,donation:true},
  shelter:{name:'Futterspende',cost:25,favor:5,reputation:1,donation:true},
  bribe:{name:'Bestechung',cost:50,favor:28,reputation:0}
}
function newMayor() {
  return {favor:50,remaining:0,met:-1,action:null,fault:-1}
}
function changeFavor(s,amount) {
  const mayor=s.mayor??=newMayor()
  mayor.favor=Math.max(0,Math.min(100,mayor.favor+amount))
}

// Public contributions support the square for a year before upkeep starts eating into the balance.
const hallGrace=12,hallUpkeep=5,hallLimit=240
const hallGrades=[
  {at:0,name:'Sanierungsfall',mood:-5},
  {at:1,name:'Amtsstube',mood:0},
  {at:25,name:'Bürgerhaus',mood:0},
  {at:60,name:'Uhrturm',mood:2,car:0},
  {at:120,name:'Ratsflügel',mood:4,car:2},
  {at:200,name:'Stadtpalais',mood:6,car:4}
]
function hallBalance(hall,month) {
  return Math.max(0,hall.value-hallUpkeep*Math.max(0,month-hall.paid-hallGrace))
}

function creditHall(hall,paid,amount) {
  const prior=hall?hallBalance(hall,paid):0
  return {paid,value:Math.min(hallLimit,prior+amount)}
}

// Older registers only retained the last receipt per cause. Credit just those known payments.
function hallLedger(m) {
  if(m?.hall||!m?.giving) return m?.hall
  let hall
  for(const [kind,paid] of Object.entries(m.giving).sort((a,b)=>a[1]-b[1])) {
    const amount=(m.appeal?.kind===kind&&appealContribution(m.appeal))||(civicActions[kind]||townCauses[kind]).cost
    hall=creditHall(hall,paid,amount)
  }
  return hall
}
function townStatus(s) {
  const hall=hallLedger(s.mayor)
  const balance=hall?hallBalance(hall,s.month):0
  const level=hall?hallGrades.findLastIndex(g=>g.at<=balance):1
  const grade=hallGrades[level]
  return {balance,level,grade,car:directorCars[grade.car],upkeep:hall&&hall.paid+hallGrace+1}
}

// Only the goodwill above neutral can fade. Public standing and probation have their own rules.
function hallMonth(s) {
  const m=s.mayor,hall=hallLedger(m)
  if(!hall) return

  // Keep the paid shortfall from an old save even after its archived appeal expires.
  m.hall??=hall
  if(m.favor<=50) return
  const before=hallBalance(hall,s.month-1),now=hallBalance(hall,s.month)
  if(Math.ceil(before/10)>Math.ceil(now/10)) changeFavor(s,-1)
}

// Seasonal swings do not consume the random stream used for production and incidents.
function mayorMood(s,status=townStatus(s)) {
  const favor=s.mayor?.favor??50
  const swing=Math.round(8*Math.sin(s.month*1.7)+4*Math.sin(s.month*.39))
  const mood=Math.max(0,Math.min(100,favor+status.grade.mood+swing-(s.strike?10:0)-(s.incident?6:0)))
  const standing=mood>=70?1:mood<30?-1:0
  return {mood,standing,deadline:2+standing,build:2-standing}
}
function mayorTerms(s) {
  const scandals=s.visits?.scandals||0
  return {risk:Math.min(90,35+10*scandals),fine:300+100*scandals}
}
function nextAudience(mayor) {
  return mayor?.met>=0?mayor.met+3:0
}

// Older saves report past food gifts in the local paper. The current month hasn't been printed yet.
function restoreShelter(s) {
  const m=s.mayor
  if(!m||m.met<0||m.shelterLevel!==undefined) return
  const printed=s.news.filter(issue=>issue.town?.startsWith(shelterStory))
  if(printed.length&&m.giving?.shelter===undefined) {
    rememberContribution(s,'shelter',Math.min(m.met,Math.max(0,printed[0].month-1)))
  }
  const latest=m.action==='shelter'
  const gifts=printed.length+(latest&&(m.met===s.month||!printed.length)?1:0)
  if(gifts) m.shelterLevel=Math.min(shelterProjects.length,gifts)
}
function shelterStocked(s) {
  return s.mayor?.action==='shelter'&&s.month<nextAudience(s.mayor)
}
function canMeetMayor(s,action) {
  const mayor=s.mayor
  if(s.lost||!Object.hasOwn(civicActions,action)||s.money<civicActions[action].cost) return false
  if(s.month<nextAudience(mayor)) return false
  return !mayor?.remaining||!!civicActions[action].donation
}
function meetMayor(s,action) {
  if(!canMeetMayor(s,action)) return false
  const mayor=s.mayor??=newMayor()
  const offer=civicActions[action]
  mayor.met=s.month
  mayor.action=action
  if(offer.donation) publicDonation(s,action,offer.cost)
  delete mayor.fine
  const place=action==='shelter'?'Tierheim':'Rathaus'
  const level=mayor.shelterLevel||0
  const project=action==='shelter'&&shelterProjects[level]
  if(project) mayor.shelterLevel=level+1
  book(s,-offer.cost,offer.name+' · '+place,'capital',action==='shelter'?shelterDoor:townDesk)

  // A public scandal also reaches the shareholders at the next quarterly vote.
  if(action==='bribe') {
    const {fine,risk}=mayorTerms(s)
    if(random(s)*100<risk) {
      mayor.action='caught'
      mayor.fine=fine
      fileBrief(s,'bribe',{amount:fine,mayor:true})
      mayor.favor=0
      mayor.remaining=recoveryMonths
      recordScandal(s,Math.ceil(s.network.reputation*.9))
      book(s,-fine,'Geldstrafe · Rathaus','capital',townDesk)
      announce(s,'Rathaus · Bestechung aufgeflogen · '+mark(fine),'warning','mayor')
      return true
    }
  }
  changeFavor(s,offer.favor)
  changeReputation(s,offer.reputation)
  const label=action==='bribe'?'Unter vier Augen':project||offer.name
  announce(s,place+' · '+label+' · '+mark(offer.cost),project?'success':'info','mayor')
  return true
}

// Every independent owner gets one letter, even when several works share the same director.
const townCauses={
  pond:{title:'Rettet den Badeteich!',cost:20,request:'Der Teich ist umgekippt. Die Karpfen schnappen schon an der Luft nach Wasser. Helfen Sie uns mit den Belüftern?',
    success:'Der Teich ist wieder klar. Die Angler melden den ersten nassen Stiefel.',
    failure:'Der Teich bleibt bis zum Frühjahr gesperrt.'},
  school:{title:'Werkstatt für die Berufsschule',cost:25,request:'Die Lehrlinge lernen Drehen am Bleistiftspitzer. Stiften Sie etwas für die neue Schulwerkstatt?',
    success:'Ein Jahr lang kommen Bewerber mit einem zusätzlichen Fähigkeitspunkt, höchstens vier.',
    failure:'Die Berufsschule muss weiter mit der alten Werkstatt auskommen.'},
  road:{title:'Straßen ausbessern',cost:30,request:'Das größte Schlagloch hat jetzt eine Hausnummer. Helfen Sie uns, die Werksstraße zu erneuern?',
    success:'Die Straße ist neu. Ein Jahr lang kostet jede Fahrt zwischen Werken bis zu 1 M weniger.',
    failure:'Die Schlaglöcher bleiben. Die Werkstätten freuen sich.'},
  election:{title:'Hilfe zur Wiederwahl',cost:15,request:'Die Wahl steht an. Mein Gegenkandidat hat Plakate in Farbe. Tragen Sie etwas zu meinem Wahlkampf bei?',
    success:'Wiedergewählt! Die Amtskette bleibt, wo sie ist.',
    failure:'Machtwechsel im Rathaus. Der neue Bürgermeister beginnt mit neutraler Sympathie.'}
}
const appealDuration=2,appealFavor=6,appealReputation=2
const followUpFavor=3,followUpReputation=1
const followUpAppealLabel='Einmalige Nachsammlung'
const followUpAppealRequest='Die erste Sammlung reicht nicht. Übernehmen Sie den noch fehlenden Betrag?'
const aerationDays=10
function mayorName(s) {
  return s.mayor?.successor?'Bürgermeister Otto Siegel':'Bürgermeister Bruno Stempel'
}
function appealContribution(a) {
  return Math.max(0,a.answer)+(a.topUp??0)
}
function appealBalance(a) {
  const cost=townCauses[a.kind].cost
  const target=Math.ceil((a.replies.length+1)*.55)*cost
  const raised=a.replies.filter(r=>r.paid).length*cost+appealContribution(a)
  return {target,raised,gap:Math.max(0,target-raised)}
}
function appealDeadline(a) {
  return a.opened+appealDuration+(a.followUp?1:0)
}
function collectingDonations(s,a=s.mayor?.appeal) {
  return !!a&&a.aeration===undefined&&a.topUp===undefined&&s.month<appealDeadline(a)
}
function appealNeedsReply(s,a) {
  return collectingDonations(s,a)&&(!a.answer||a.followUp)
}
function appealPenalty(m) {
  return 4+3*(m.refusals||0)
}
function openAppeal(s,kind) {
  const m=s.mayor??=newMayor()
  const {cost}=townCauses[kind]
  const replies=[]
  for(const p of s.network.plants) {
    if(p.owned||p.parent) continue
    const account=rivalAccount(p)
    const willing=(p.id*37+s.month*17)%100<68-5*directorProfile(p).guile
    const paid=p.open&&account.cash>=cost*3&&willing
    if(paid) account.cash-=cost
    replies.push({id:p.id,paid})
  }
  m.appeal={kind,opened:s.month,replies,answer:0}
  if(kind==='pond') {
    m.pondUntil=s.month+8
    startAeration(s)
  }
}

function declineAppeal(s) {
  const m=s.mayor
  changeFavor(s,-appealPenalty(m))
  m.refusals=Math.min(3,(m.refusals||0)+1)
  m.appeal.answer=-1
}

// Use game days so pausing, a tab handover or a reload preserves the work on the pier.
function startAeration(s) {
  const a=s.mayor?.appeal
  if(a?.kind==='pond'&&a.aeration===undefined&&s.month<appealDeadline(a)&&!appealBalance(a).gap) {
    a.aeration=Math.max(s.time,s.month*MONTH)
  }
}

function pondProgress(s) {
  const start=s.mayor?.appeal?.aeration
  if(start===undefined) return 0
  return Math.min(1,Math.max(0,(Math.max(s.time,s.month*MONTH)-start)/aerationDays))
}

function checkPond(s) {
  const m=s.mayor
  if(!m?.pondUntil||pondProgress(s)<1) return
  delete m.pondUntil
  announce(s,townCauses.pond.success,'success','mayor')
}

// Match the displayed receipt as well as the letter so a stale click cannot pay twice.
function answerAppeal(s,opened,choice,paid=0) {
  const m=s.mayor,a=m?.appeal
  if(s.lost||!collectingDonations(s,a)||opened!==a.opened) return false
  const followUp=choice==='topUp'
  if(followUp!==!!a.followUp||!followUp&&(a.answer!==paid||paid<0||paid&&a.kind!=='pond')) return false
  if(choice==='decline') {
    if(paid) return false
    declineAppeal(s)
    return true
  }
  const cause=townCauses[a.kind]
  const amount=followUp||choice==='cover'?appealBalance(a).gap:choice==='give'?cause.cost:0
  if(!amount||s.money<amount) return false
  book(s,-amount,'Rathaus · '+cause.title,'capital',townDesk)

  if(followUp||!paid) {
    changeFavor(s,followUp?followUpFavor:appealFavor)
    if(a.kind!=='election') changeReputation(s,followUp?followUpReputation:appealReputation)
    m.refusals=0
  }

  // Further payments count toward the hall without restarting the publicity.
  if(a.answer>0) m.hall=creditHall(hallLedger(m),s.month,amount)
  else publicDonation(s,a.kind,amount)
  if(followUp) {
    a.topUp=amount
    if(a.kind!=='pond') resolveAppeal(s,a,true)
  } else a.answer+=amount
  startAeration(s)
  return true
}

// Private gifts never appear in the public record. The latest payment per cause is enough.
function rememberContribution(s,kind,month=s.month) {
  const record=s.mayor.giving??={}
  record[kind]=month
}

// The same public record drives street interviews and the extra demand. Campaign funding
// is remembered but does not advertise our products. Overlapping collections renew the quarter.
const donationPercent=10
function donationUntil(s) {
  const gifts=s.mayor?.giving
  let until=0
  if(gifts) for(const cause in gifts) if(cause!=='election') until=Math.max(until,gifts[cause]+3)
  return until
}

function publicDonation(s,kind,amount) {
  const active=donationUntil(s)>s.month
  s.mayor.hall=creditHall(hallLedger(s.mayor),s.month,amount)
  rememberContribution(s,kind)
  if(active||kind==='election') return

  // Keep the accepted quantities, signed prices and sales already made by each workshop.
  for(const order of s.contracts) {
    if(order&&!quoteTaken(s,order)) s.contracts[order.product]=localOffer(s,order)
  }
  for(const p of allPlants(s)) {
    if(p.owned&&p.nextSales!=null) p.nextSales+=donationUnits(s,basePlantDemand(s,p))
  }
}

function resolveAppeal(s,a,funded) {
  const m=s.mayor
  if(funded&&a.kind==='road') m.roadUntil=s.month+12
  if(funded&&a.kind==='school') m.schoolUntil=s.month+12
  if(!funded&&a.kind==='election') {
    m.successor=!m.successor
    m.favor=50
    m.refusals=0
  }
  const cause=townCauses[a.kind]
  announce(s,cause.title+' · '+(funded?cause.success:cause.failure),funded?'success':'info','mayor')
}

function appealMonth(s) {
  const m=s.mayor,a=m?.appeal
  checkPond(s)
  if(a&&s.month===appealDeadline(a)&&a.aeration===undefined&&a.topUp===undefined) {
    const funded=appealBalance(a).gap===0
    if(!a.followUp) {
      if(!a.answer) declineAppeal(s)
      if(!funded&&!s.lost) a.followUp=true
    }
    if(s.month===appealDeadline(a)) resolveAppeal(s,a,funded)
  }
  if(a&&s.month>=appealDeadline(a)+3) delete m.appeal

  // One summer letter at most. In a clean district later algal blooms can skip an entire term.
  if(s.month%12!==8||s.lost||m?.appeal||m?.remaining) return
  const kind=['pond','school','road','election'][Math.floor(s.month/12)%4]
  if(kind==='pond'&&s.month>8&&s.water.pollution<30&&Math.sin(s.month*.78)<0) return
  openAppeal(s,kind)
}

function appealStory(s,issue) {
  const a=s.mayor?.appeal
  if(!a) return
  const cause=townCauses[a.kind]
  const opened=s.month===a.opened

  // The next issue announces the additional round. The result follows at closing or after the cleanup.
  const followUp=a.followUp&&s.month===a.opened+appealDuration
  const completed=a.aeration===undefined?appealDeadline(a):
    Math.max(appealDeadline(a),Math.ceil((a.aeration+aerationDays)/MONTH))
  if(!opened&&!followUp&&s.month!==completed) return
  const text=opened?cause.request:followUp?followUpAppealRequest:appealBalance(a).gap?cause.failure:cause.success
  issue.town=[issue.town,cause.title,text].filter(Boolean).join(' · ')
}

// An inspection sets its deadline before the finding changes the mayor's opinion.
function civicFault(s,penalty) {
  changeFavor(s,-penalty)
  s.mayor.fault=s.month
}
function mayorMonth(s) {
  hallMonth(s)
  appealMonth(s)
  const mayor=s.mayor
  if(!mayor?.remaining||mayor.met===s.month||mayor.fault===s.month) return
  const faults=problems(s)
  if(s.checks.some(c=>faults[c.authority])) return
  mayor.remaining--
  changeFavor(s,2)
  changeReputation(s,1)
  if(!mayor.remaining) announce(s,'Rathaus · Bewährungszeit beendet','success','mayor')
}

// Archive the story with the issue. Later donations cannot erase an old scandal.
function townStory(s,issue) {
  const m=s.mayor
  if(!m||m.met!==s.month-1) return
  if(m.action==='caught') {
    issue.extra=true
    issue.town='Umschlag im Rathaus sorgt für Aufsehen. Der Bürgermeister bestreitet, je einen Briefschlitz besessen zu haben.'
  } else if(m.action==='shelter') {
    issue.town=shelterStory
  } else if(m.action==='donate') {
    issue.town='Die Feuerwehr bedankt sich für die Spende. Zum ersten Mal reicht der Schlauch bis zum Brand.'
  }
}
function validateMayor(s,fail) {
  const m=s.mayor
  if(m===undefined) return
  const date=n=>Number.isSafeInteger(n)&&n>=-1&&n<=s.month
  if(!m||!Number.isInteger(m.favor)||m.favor<0||m.favor>100||!date(m.met)||!date(m.fault)||
     !Number.isInteger(m.remaining)||m.remaining<0||m.remaining>recoveryMonths) fail()
  if(m.met===-1?m.action!==null:m.action!=='caught'&&!Object.hasOwn(civicActions,m.action)) fail()
  if((m.remaining||m.action==='caught')&&!s.visits?.scandals) fail()
  if(m.action==='caught'&&(!Number.isSafeInteger(m.fine)||m.fine<=0)) fail()
  if(m.remaining&&m.action!=='caught'&&!civicActions[m.action]?.donation) fail()

  // Optional fields keep pre-countryside saves valid, including an ongoing probation.
  if(m.shelterLevel!==undefined&&(!Number.isInteger(m.shelterLevel)||m.shelterLevel<1||m.shelterLevel>shelterProjects.length)) fail()
  if(m.successor!==undefined&&typeof m.successor!=='boolean') fail()
  if(m.refusals!==undefined&&(!Number.isInteger(m.refusals)||m.refusals<0||m.refusals>3)) fail()
  for(const key of ['pondUntil','schoolUntil','roadUntil']) {
    if(m[key]!==undefined&&(!Number.isSafeInteger(m[key])||m[key]<0||m[key]>s.month+12)) fail()
  }
  if(m.hall!==undefined&&(!Number.isSafeInteger(m.hall?.value)||m.hall.value<1||m.hall.value>hallLimit||
     !date(m.hall.paid)||m.hall.paid<0)) fail()
  if(m.giving!==undefined) {
    if(!m.giving||typeof m.giving!=='object'||Array.isArray(m.giving)) fail()
    for(const [kind,month] of Object.entries(m.giving)) {
      if(!civicActions[kind]?.donation&&!Object.hasOwn(townCauses,kind)||!date(month)||month<0) fail()
    }
  }
  const a=m.appeal
  if(a===undefined) return
  if(!a||typeof a.kind!=='string'||!Object.hasOwn(townCauses,a.kind)||!date(a.opened)||a.opened<0||appealDeadline(a)+3<=s.month||
     !Array.isArray(a.replies)||a.replies.length>s.network.plants.length) fail()
  const seen=new Set()
  for(const r of a.replies) {
    if(!Number.isInteger(r?.id)||r.id<=0||r.id>s.network.plants.length||seen.has(r.id)||typeof r.paid!=='boolean') fail()
    seen.add(r.id)
  }
  const {gap}=appealBalance({...a,answer:0,topUp:undefined})
  const cost=townCauses[a.kind].cost
  const partial=a.kind==='pond'&&a.answer>0&&a.answer<gap&&a.answer%cost===0
  if(!Number.isSafeInteger(a.answer)||!partial&&![-1,0,cost,gap].includes(a.answer)) fail()
  const firstDeadline=a.opened+appealDuration
  if(a.followUp!==undefined) {
    const unpaid=appealBalance({...a,topUp:undefined}).gap
    if(a.followUp!==true||s.month<firstDeadline||!a.answer||!unpaid) fail()
    if(a.topUp!==undefined&&(a.topUp!==unpaid||a.kind==='pond'&&a.aeration===undefined)) fail()
  } else if(a.topUp!==undefined) fail()
  if(a.aeration!==undefined) {
    const start=a.followUp?firstDeadline:a.opened
    if(a.kind!=='pond'||!Number.isFinite(a.aeration)||a.aeration<start*MONTH||
       a.aeration>Math.max(s.time,s.month*MONTH)||a.aeration>=appealDeadline(a)*MONTH||
       appealBalance(a).gap||pondProgress(s)<1&&!m.pondUntil) fail()
  } else if(!a.answer&&s.month>=firstDeadline) fail()
}
