'use strict'

// Rates are budgeted per compressed game month, expressed in the same currency as each order.
const firstNames = ['Helga','Theo','Agnes','Henri','Else','Hein','Irene','Kurt','Gerda','Franz','Käthe','Max']
const surnames = ['Dorn','Schulze','Schmitz','Töpfer','Fricke','Blecher','Bergmann','Kurz','Sommer','Winter','Glanz']
const jobs = ['Fertigung','Verpackung','Transport','Instandhaltung','Forschung','Lager','Anlieferung','Versand']
const traits = ['Geschickt','Gesprächig','Raucher','Gewissenhaft','Schnell']
const startingWage=ability=>2+.5*ability
function candidate(s,minimum=1) {
  const serial=s.serial++
  const pick=list=>list[Math.floor(random(s)*list.length)]
  const training=s.mayor?.schoolUntil>s.month?1:0
  const base=1+Math.floor(random(s)*4)
  const first=pick(firstNames)
  const looks=firstNames.indexOf(first)%2?[1,2,5,6,8]:[0,3,4,7]
  const name=first+' '+pick(surnames),trait=Math.floor(random(s)*traits.length)

  // The school adds a star to the applicant's actual starting level, including gifted recruits.
  const trained=Math.max(trait===0?2:1,base)+training
  const ability=Math.min(4,Math.max(minimum,trained))
  return {serial,name,trait,job:pick(jobs),ability,wage:startingWage(ability),joined:s.month,look:looks[serial%looks.length]}
}

function newStaff() {
  const workers=crew.map(([name,job],i)=>({name,job,trait:[2,3,4,0,0,1,1,3,2][i],wage:2,
    ability:2,serial:i,joined:0,look:i}))
  return {workers,applicants:[],serial:9,wage:100,hours:8,smoking:'Hof',mood:78,
    union:false,strike:0,talks:true,posts:workers.map(w=>w.serial),replacement:true}
}

// The first nine workstations keep their familiar staff until someone leaves or changes roles.
const duties=['Fertigung','Fertigung','Transport','Verpackung','Verpackung','Lager','Versand','Transport','Anlieferung']
function department(w) {
  return w.serial>=0&&w.serial<9&&crew[w.serial][1]===w.job?duties[w.serial]:w.job
}

// Until the first explicit transfer, the current trade is also the qualification in older files.
const qualifiedTrade=w=>w.qualification??department(w)
function tradeChange(w,job) {
  const original=qualifiedTrade(w)
  if(job===original) return Math.min(w.transferLoss||0,20)
  if(job==='Fertigung'&&original==='Instandhaltung') return -5
  if(['Fertigung','Instandhaltung','Forschung'].includes(job)) {
    // Keep a documented return route from saves predating qualification restrictions.
    return w.practice?.[job]?0:null
  }
  if(original==='Fertigung') return -10
  if(original==='Instandhaltung'||original==='Forschung') return -20
  return 0
}
function canAssignJob(w,job) {
  return !!w&&!w.training&&jobs.includes(job)&&job!==department(w)&&tradeChange(w,job)!==null
}

// A point represents one month of practice. A course earns a full star in the current trade.
function monthsPerStar(w) {
  return w.trait===0?18:24
}
function practiceLevel(w,record) {
  return Math.floor(record.points/monthsPerStar(w))
}

// Older saves know only tenure and the current rating. Preserve both and the fraction of the old 24-month cycle.
function jobPractice(s,w,job=department(w),month=s.month) {
  const saved=w.practice?.[job]
  if(saved) return saved
  const period=monthsPerStar(w)
  if(job===department(w)) {
    const months=Math.max(0,month-w.joined)
    const progress=w.ability<5?Math.floor(months%24*period/24):0
    return {months,points:w.ability*period+progress,courses:w.advancement?1:0}
  }

  // Keep the first two stars and half of any further practice when entering an unfamiliar trade.
  const current=jobPractice(s,w)
  const foundation=Math.min(w.ability,2)*period
  return {months:0,points:Math.floor((current.points+foundation)/2),courses:0}
}

function assignJob(s,w,job) {
  if(!canAssignJob(w,job)) return false
  const practice=w.practice??={}
  const previous=department(w)
  w.qualification??=previous
  practice[previous]??=jobPractice(s,w)
  practice[job]??=jobPractice(s,w,job)
  parkPartTrip(s,w)
  w.job=job
  if(!shiftTrade(w)) delete w.plantId
  delete w.assignment
  delete w.pendingScope
  delete w.pendingPlant
  delete w.lineId
  delete w.station
  w.ability=practiceLevel(w,practice[job])
  s.revision++
  return true
}

function advanceSkill(s,w,strike) {
  if(!w.training&&s.month<=w.joined) return
  const job=department(w),period=monthsPerStar(w)
  const practice=w.practice??={}
  const record=practice[job]??=jobPractice(s,w,job,s.month-1)
  if(!w.training&&(w.sick||strike)) return
  if(w.training) record.courses++
  else record.months++
  record.points=Math.min(5*period,record.points+(w.training?period:1))
  w.ability=practiceLevel(w,record)
}

// All forecasts for an unchanged staff list can use the same serial index.
const staffBySerial=new WeakMap()
function staffIndex(s) {
  const {workers,revision}=s
  let index=staffBySerial.get(workers)
  if(!index||index.revision!==revision||index.size!==workers.length) {
    // Older saves can contain repeated serials. Lookup keeps the first employee, staffing counts every row.
    const roster=[],bySerial=new Map()
    for(const worker of workers) {
      roster.push(worker)
      if(!bySerial.has(worker.serial)) bySerial.set(worker.serial,worker)
    }
    index={revision,size:workers.length,roster,bySerial}
    staffBySerial.set(workers,index)
  }
  return index
}
function workerBySerial(s,serial) {
  if(serial!=null) return staffIndex(s).bySerial.get(serial)
}

function regular(s,post) {
  return workerBySerial(s,s.posts[post])
}
function onPost(s,w) {
  return w&&maps.get(s)?.covers?.get(w.serial)||w
}
function employee(s,post) {
  const w=regular(s,post)
  return w?.lineId?w:onPost(s,w)
}

// Keep established crews intact. A temporary vacancy is not a request to move another station.
function availableForRelief(s,w) {
  return !(w.breakEnd>s.time||w.chatUntil>s.time||w.entryAt>s.time||w.serial===s.briefings?.current?.serial||onLineTrip(s,w))
}
function withoutStation(s,w) {
  return !w.department&&!w.lineId&&!w.plantId&&!maps.get(s)?.relief?.has(w.serial)&&
    !s.lines?.some(l=>l.crew?.includes(w.serial))&&
    !s.objects?.some(o=>o.operator===w.serial)
}
function freeForCover(s,w) {
  return withoutStation(s,w)&&w.agent?.reliefFor==null&&availableForRelief(s,w)
}
function assignPosts(s,shifts=1,active=0) {
  const available=s.workers.filter(w=>!w.sick&&!w.training&&coversWorkshop(s,w))
  const posts=new Array(9).fill(null)
  const select=(post,w)=>{
    posts[post]=w.serial
    available.splice(available.indexOf(w),1)
  }
  for(const w of [...available]) {
    if(w.serial<9&&w.job===crew[w.serial][1]) select(w.serial,w)
  }
  for(let i=0;i<9;i++) {
    if(posts[i]!==null) continue
    const absent=s.workers.some(w=>(w.sick||w.training)&&(w.absentPost===i||w.serial===i&&w.job===crew[i][1]))
    const qualified=w=>w.job===duties[i]
    const spare=w=>(w.post==null||w.post<0||duties[w.post]!==w.job)&&w.serial%shifts===active&&freeForCover(s,w)
    const replacement=available.find(w=>qualified(w)&&w.absentPost===i)||
      (absent&&available.find(w=>qualified(w)&&w.post===i&&w.serial%shifts===active))||
      available.find(w=>qualified(w)&&(!absent||spare(w)))
    if(replacement) select(i,replacement)
  }
  s.posts=posts
  for(const w of s.workers) w.post=posts.indexOf(w.serial)
}

// Round each payslip before adding it to the bill. A raise changes only that person's share.
const shiftPercent=s=>100+Math.max(0,s.hours-8)*16
const monthlyRate=s=>s.wage*shiftPercent(s)/100
function payslipCents(w,rate) {
  // Restore exact half cents lost to floating point multiplication of a negotiated rate.
  const cents=w.wage*rate
  return Math.round(cents+cents*Number.EPSILON)
}
const monthlyWage=(s,w)=>payslipCents(w,monthlyRate(s))/100
const usualWage=(s,w)=>startingWage(w.ability)*shiftPercent(s)/100
function payroll(s) {
  const rate=monthlyRate(s)
  return s.workers.reduce((sum,w)=>sum+payslipCents(w,rate),0)/100
}

// Higher pay helps retention, with smaller gains above the generous rate.
function nextPayMood(s) {
  const discomfort=s.smoking==='Verbot'?s.workers.filter(w=>w.trait===2).length*36/Math.max(1,s.workers.length):0
  const pay=Math.min(15,(s.wage-100)*.7,(s.wage-100)*.3+6)
  const target=78+(activePact(s)?.meal?10:0)+Math.min(5,count(s,'seat')*2)+pay-
    (s.hours-8)*9-(s.talks?0:8)-discomfort-s.fumes*.4-(s.money<0?25:0)
  return Math.round(Math.max(0,Math.min(100,s.mood*.69+target*.31)))
}

// A policy changes future payslips only. Keep personal agreements and the ledger untouched.
const payLevels=[85,100,115,130]
function payReview(s,wage) {
  if(!payLevels.includes(wage)||wage===s.wage||wage<(activePact(s)?.wage||0)) return
  const current=payroll(s),monthly=payroll({...s,wage})
  const key=[s.month,s.hours,s.wage,s.workers.length,current,wage,monthly].join('/')
  return {wage,current,monthly,key}
}
function applyPayLevel(s,review) {
  if(s.lost||!review?.key||payReview(s,review.wage)?.key!==review.key) return false
  s.wage=review.wage
  return true
}

function purchasedPlots(s) {
  return s.plots-(s.extendedHall?deedParcels(s).length:0)
}
function staffLimit(s,selling=0) {
  const count=purchasedPlots(s)-selling
  if(!s.extendedHall) return Math.min(2000,12+count*220)

  // Keep the 2,000-person ceiling reachable with the remaining plots.
  return 24+Math.floor((2000-24)*count/(plots.length-deedParcels(s).length))
}

// A specialist takes longer to find. The fifth star is earned on the job.
const validJobLevel=level=>Number.isInteger(level)&&level>=1&&level<=4
const searchMonths=level=>Math.max(1,level-1)
const advertMonth=(s,job)=>s.jobSearch?.[job]?.due??s.month+1
const advertLevel=(s,job)=>s.jobSearch?.[job]?.level??1

// Keep the trade list shared with the newspaper, machine shortcuts and older saves.
function advertiseJob(s,job,automatic=false,level=1) {
  if(!jobs.includes(job)||s.jobAds?.includes(job)||!validJobLevel(level)) return false
  if(automatic&&s.applicants.some(w=>w.job===job)) return false
  s.jobAds??=[]
  s.jobAds.push(job)
  if(level>1) {
    s.jobSearch??={}
    s.jobSearch[job]={level,due:s.month+searchMonths(level)}
  }
  if(!automatic) announce(s,'Stelle ausgeschrieben · '+job+' · '+dateAt(advertMonth(s,job)),'info','hire','vacancy:'+job)
  return true
}

function withdrawAdvert(s,job) {
  if(!s.jobAds?.includes(job)) return
  s.jobAds=s.jobAds.filter(other=>other!==job)
  if(!s.jobAds.length) delete s.jobAds
  if(s.jobSearch) {
    delete s.jobSearch[job]
    if(!Object.keys(s.jobSearch).length) delete s.jobSearch
  }
}

const counterWage=wage=>wage-.5
function counterOffer(s,index) {
  const w=s.applicants[index]
  if (!w||w.negotiated) return
  w.negotiated=true
  if (random(s)>.36) {
    w.wage=counterWage(w.wage)
    announce(s,w.name+' akzeptiert den niedrigeren Lohn.','success','hire')
  } else {
    s.applicants.splice(index,1)
    announce(s,w.name+' hat das Gegenangebot abgelehnt und die Bewerbung zurückgezogen.','warning','hire')
  }
}

function canTrain(s,w) {
  return w&&s.money>=16&&w.ability<5&&!w.training&&!w.sick
}

function train(s,w) {
  if(!canTrain(s,w)) return
  w.training=1
  w.absentPost=w.post??s.posts.indexOf(w.serial)
  const station=s.objects.find(o=>o.operator===w.serial||w.lineId===o.lineId&&w.lineId&&(w.station?o.type==='bench':o.type!=='bench'))
  if(station) w.lastStation=cell(station.x,station.y)
  s.revision++
  book(s,-16,'Lehrgang · '+w.name,'payroll',staffPoint(s,w))
}

function hire(s,index,automatic=false) {
  if(s.lost||s.workers.length>=staffLimit(s)||!s.applicants[index]) return false
  const p=s.applicants.splice(index,1)[0]
  delete p.advertised
  delete p.advertLevel
  delete p.noticeHidden
  p.joined=s.month
  s.workers.push(p)
  s.revision++
  if(!automatic) {
    manualRoutine(s,'staff')
    announce(s,p.name+' fängt heute an.','success','crew')
  }
  return true
}

// Notice is tied to a person, not a row in the personnel list. At least one employee must stay.
const noticeMonths=3
const resignationThreshold=30
function transferWarning(s,w,mood) {
  const change=tradeChange(w,department(w))
  return change<0&&(mood??workerMood(s,w))+change<resignationThreshold&&canGiveNotice(s,w)
}

// Only the transferred employee can resign on this account. Ordinary team unrest is separate.
function settleTransfers(s) {
  let resigned=false
  for(const w of s.workers) {
    if(!w.qualification||w.notice) continue
    const change=tradeChange(w,department(w))
    if(!change) continue
    w.transferLoss=(w.transferLoss||0)-change
    if(!w.transferLoss) delete w.transferLoss
    if(change<0&&workerMood(s,w)<resignationThreshold&&giveNotice(s,w.serial,true)) resigned=true
  }
  return resigned
}

function canGiveNotice(s,w) {
  return !s.lost&&w&&!w.notice&&s.workers.some(other=>other!==w&&!other.notice)
}

function noticeLabel(w) {
  return (w.notice.voluntary?'Eigenkündigung':'Kündigung')+' · '+dateAt(w.notice.until)
}

function giveNotice(s,serial,voluntary=false) {
  const w=s.workers.find(person=>person.serial===serial)
  if(!canGiveNotice(s,w)) return false
  w.notice={until:s.month+noticeMonths,voluntary}
  if(s.unionSerial===serial) electRepresentative(s)
  announce(s,w.name+' · '+noticeLabel(w),'warning','worker','notice:'+serial)

  // Visitors take the stairs back to work, including those turned away at reception.
  const v=s.briefings?.current
  if(v?.serial===serial&&v.phase!=='return') {
    s.briefings.deferred=null
    if(v.phase==='walk'||v.phase==='climb') endBriefing(s,60)
    else Object.assign(v,{phase:'return',start:s.time,receptionOnly:v.phase==='knock',delay:60})
  }
  return true
}

// Payroll for the final month is already booked when the monthly roster is updated.
function finishNotice(s,w) {
  parkPartTrip(s,w)
  s.workers.splice(s.workers.indexOf(w),1)
  if(s.network.approach?.serial===w.serial) delete s.network.approach
  if(s.briefings?.current?.serial===w.serial) endBriefing(s,60)
  s.revision++
  s.nextPlan=0
  announce(s,w.name+' verlässt den Betrieb.','warning','crew','notice:'+w.serial)
}

// Replies arrive on the first day of a month and expire at the next payroll, even in an open tray.
function withdrawApplications(s) {
  const expired=s.applicants.filter(w=>w.advertised&&w.joined<s.month)
  if(readingPost.has(s)) withdrawnPost.set(s,expired)
  if(!expired.length) return
  s.applicants=s.applicants.filter(w=>!expired.includes(w))
  if(expired.some(w=>w.serial===s.mailReply?.serial)) delete s.mailReply
}

function applicationNotice(w) {
  return {key:'applicant:'+w.serial,text:'Neue Bewerbung · '+w.job+' · '+w.name}
}

function labourMonth(s) {
  for(const w of s.workers.filter(w=>w.notice?.until<=s.month)) finishNotice(s,w)

  // Keep unsolicited letters in place while they are being read. Draw the same candidates either way.
  withdrawApplications(s)
  const next=[candidate(s),candidate(s),candidate(s)]
  const notify=supervision(s,0,'staff')!==2
  if(!readingPost.has(s)||!s.applicants.length) {
    s.applicants=next
    delete s.mailReply
    if(s.month&&notify) announce(s,next.length+' neue Bewerbungen','info','hire','applicants')
  }

  // Each reply is a separate decision, independent of the monthly digest.
  if(s.jobAds) {
    // Archive each edition before removing the trades that have found a candidate.
    if(s.news[0]?.month===s.month-1) s.news[0].jobAds=[...s.jobAds]
    for(const job of s.jobAds) {
      const request=s.jobSearch?.[job]
      if(request?.due>s.month) continue
      const w={...candidate(s,request?.level),job,advertised:true}
      if(request) w.advertLevel=request.level
      withdrawAdvert(s,job)
      s.applicants.push(w)
      if(notify) {
        const {key,text}=applicationNotice(w)
        announce(s,text,'info','hire',key)
      }
    }
  }
  s.mood=nextPayMood(s)
  const strike=s.strike>0
  unionMonth(s)
  if(!settleTransfers(s)&&s.mood<resignationThreshold) giveNotice(s,s.workers.findLast(w=>!w.notice)?.serial,true)
  for(const w of [...s.workers]) {
    followUp(s,w)
    advanceSkill(s,w,strike)
    if(s.month-w.joined===300) fileBrief(s,'service',{name:w.name,serial:w.serial,joined:w.joined})
    if(w.training) {
      // Record the first advancement by course even after a later transfer or further training.
      w.advancement??={month:s.month,level:w.ability}
      careerFirst(s,'course',{name:w.name,serial:w.serial,level:w.ability})
      w.training=0
      s.revision++
      announce(s,w.name+' hat den Lehrgang abgeschlossen.','success','crew')
    }
    if(w.sick) {
      if(w.accidentCareId===undefined) {
        w.sick--
        s.revision++
      }
    } else if(s.hours>=10&&s.mood<60&&random(s)<.03) {
      w.sick=1
      s.revision++
      announce(s,w.name+' fällt vor Erschöpfung aus.','warning','shift')
    }
    if(!w.notice&&s.month-w.joined>=420+w.serial%120) {
      const i=s.workers.indexOf(w)
      const managed=supervision(s,0,'staff')
      if((!s.replacement||managed)&&!canGiveNotice(s,w)) continue
      parkPartTrip(s,w)
      s.workers.splice(i,1)
      let message=w.name+' geht in Rente.'
      if(s.replacement) {
        const successor=candidate(s)
        successor.job=duties[w.post]||department(w)
        if(managed) {
          // A nominated successor is still subject to the same wage limit and approval as other recruits.
          if(!s.applicants.some(a=>a.job===successor.job)) s.applicants.push(successor)
        } else {
          if(!w.lastRaise) successor.wage=w.wage
          s.workers.splice(i,0,successor)
          message+=' '+successor.name+' übernimmt.'
        }
      }
      if(s.unionSerial===w.serial) electRepresentative(s)
      s.revision++
      announce(s,message,'info','crew')
    }
  }
  signApplications(s)
}

// A fixed grid cell is the unit of ownership and construction.
const buildables = {
  path:['Fußweg',2,1,1],road:['Straße',5,1,1],fence:['Schutzzaun',3,1,1],
  door:['Durchgang',25,1,1],dock:['Laderampe',60,2,1],press:['Zusatzpresse',160,2,2],
  fan:['Absaugung',55,1,1],duct:['Luftleitung',6,1,1],stack:['Schornstein',75,1,1],
  tree:['Baum',6,1,1],pane:['Fenster',10,1,1],gate:['Tür',15,1,1],
  wall:['Trennwand',8,1,1],hall:['Hallenboden',9,1,1],store:['Materiallager',65,2,1],bench:['Packtisch',70,2,1],
  kit:['Verbandskasten',14,1,1],extinguisher:['Feuerlöscher',20,1,1],aed:['Defibrillator',65,1,1],
  gen:['Notstrom',85,1,1],seat:['Pausenbank',12,2,1],buffer:['Zwischenlager',45,1,1]
}
const plots=[
  [-1,-6,6,5],[5,-6,6,5],[11,-6,5,5],[-6,-6,5,5],[-11,0,5,6],[-11,6,5,6],
  [0,-11,6,5],[6,-11,6,5],[12,-11,4,5],[-6,-11,6,5]
]
function workshopState() {
  return {collection:'full',water:waterState(),fittings:originalFurniture(),lines:[],lineSerial:0,objects:[],parcels:[],plots:0,fumes:0,rot:0,revision:0,incident:null,nextIncident:3,
    checks:[],lastAudit:null,pressure:0}
}
function plotAt(x,y) {
  return plots.findIndex(([a,b,w,d])=>x>=a&&x<a+w&&y>=b&&y<b+d)
}
function plotCenter(i) {
  const [x,y,w,d]=plots[i]
  return [x+w/2,y+d/2,0]
}

// Keep the anchor at the centre of the footprint even after the object is sold.
function equipmentPoint(o) {
  const h=strokes.includes(o.type)?.22:o.type==='press'||!o.type?1.7:.9
  return [o.x+(o.w??2)/2,o.y+(o.d??2)/2,h]
}
function powerPoint(s) {
  const generator=s.objects.find(o=>o.type==='gen')
  return generator?equipmentPoint(generator):equipmentPoint(s.fittings[6])
}
function owned(s,x,y) {
  return x>=-6&&x<16&&y>=-1&&y<15||s.parcels.includes(plotAt(x,y))
}
function onMap(o,x,y) {
  return x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.d
}

// In older saves a player may have built here already. Park across the street until the bay is free.
const staffParking={x:13,y:3,w:2,d:4}
function directorParking(s) {
  const {x,y,w,d}=staffParking
  const occupied=s.objects.some(o=>o.x<x+w&&o.x+o.w>x&&o.y<y+d&&o.y+o.d>y)
  return occupied?{x:20,y:10,w,d}:staffParking
}

// The same thresholds drive the office panel and the in-world rewards. Debt reduces the tier.
const officeThresholds=[350,800,1250,1800,2600,3800,5500,8000,12000,18000,27000,40000,60000,90000,150000,250000,500000,1000000]
const officeRewards=['Klapptisch','Schreibtisch','Polsterstuhl','Gummibaum','Perserteppich','Ledersessel','Maßanzug','Monokel','Goldkette','Tresor','Goldbarren','Diamantring','Zylinder','Tigerfell','Zweiter Diamantring','Butler','Blumenkranz','Goldstatue','Brunnen mit Goldregen']

// The staff remembers earlier gifts. Only a new material calls for a collection and an unveiling.
const tributes=[
  {at:officeThresholds[8],art:'chef-stein',width:64,name:'Steinbüste',
    headline:'Belegschaft stiftet dem Chef eine Büste',
    quote:'Für den ganzen Chef hat die Sammlung noch nicht gereicht. Die Nase ist aber schon lebensgroß.'},
  {at:officeThresholds[13],art:'chef-kupfer',width:93,name:'Kupferstatue',
    headline:'Der Chef hat jetzt auch Beine',
    quote:'Alle haben für den Chef aus Kupfer zusammengelegt. Den Spazierstock hat die Dreherei spendiert.'},
  {at:officeThresholds[16],art:'chef-gold',width:129,name:'Goldstatue',
    headline:'Belegschaft vergoldet den Chef mitsamt der ersten Dose',
    quote:'Die Dose in seiner Hand ist aus purem Gold. Laut Buchhaltung war das unsere teuerste Verpackung.'}
]
const estateThresholds=[1800,5500,18000,60000,250000]
function estateStage(s,capital=wealth(s)) {
  return estateThresholds.findLastIndex(amount=>capital>=amount)+1
}

// Completed extensions can reappear after a loss without a second construction ceremony.
function checkLandmarks(s) {
  const capital=wealth(s)
  updateCompanyCar(s,capital)
  hildeDay(s)
  const routes=maps.get(s)
  if(routes&&routes.motorCourt!==homeMotorCourt(s,capital)) s.revision++

  function upgrade(key,level) {
    if(!s[key]) s[key]={level}
    if(level<=s[key].level) return
    s[key]={level}
    startAssembly(s,s[key],16)
  }
  upgrade('estate',estateStage(s,capital))
  upgrade('perimeter',fenceGrade(capital))
  updateWealthGoals(s,capital)

  // A loss or recovery can remove or restore the plinth without a new donation.
  const map=maps.get(s)
  if(map&&map.monument!==!!visibleTribute(s,capital)) s.revision++
}
const tributeMood=60
const tributeSquare={x:0,y:12}
function visibleTribute(s,capital) {
  if(s.design) return s.donation
  if(!s.milestones?.length) return
  capital??=wealth(s)
  return tributes.findLast(item=>capital>=item.at&&s.milestones.includes(item.art))
}
function tributeLocation(s) {
  // Leave the player's buildings and roads in place. The alternative is on the public green.
  const {x,y}=tributeSquare
  return s.objects.some(o=>onMap(o,x,y))?{x:-2.5,y:19.5}:{x:x+.5,y:y+.5}
}
function officeStatus(s,capital=wealth(s)) {
  const tier=officeThresholds.findLastIndex(n=>capital>=n)+1
  const gift=visibleTribute(s,capital)

  // The wreath needs a statue, the fountain needs the gold statue.
  const ceiling=!gift?15:gift===tributes.at(-1)?tier:16
  return {capital,gift,tier:Math.min(tier,ceiling)}
}
function staffGift(s) {
  if(s.strike||s.mood<tributeMood||s.money<0) return

  // Even after a windfall the staff unveils just one new sculpture per month.
  const gift=tributes.find(item=>!s.milestones.includes(item.art))
  if(gift&&wealth(s)>=gift.at) {
    s.milestones.push(gift.art)
    if(gift===tributes[0]) s.revision++
    return gift
  }
}

// The company car is assigned by net worth without a separate purchase.
const directorCars=[
  {at:0,name:'Alter VW Käfer',quote:'Wenn er morgens anspringt, bekommt er den ganzen Tag frei.'},
  {at:2600,name:'Käfer de Luxe',quote:'Derselbe Käfer. Nur der Rost hat jetzt Hausverbot.'},
  {at:8000,name:'Ponton-Limousine',quote:'Vier Türen! Der Meister fragt, ob wir eine für die Halle übrig haben.'},
  {at:27000,name:'Direktionslimousine',quote:'Zum ersten Mal hat der Chef hinten mehr Platz als vorn im Büro.'},
  {at:90000,name:'Rolls-Royce',quote:'Der Aschenbecher ist voll. Der Chef lässt schon mal einen neuen Wagen kommen.'}
]
const fences=['Bretterzaun','Eisenzaun','Schmiedezaun','Goldzaun']
const fenceThresholds=[2600,12000,90000]
function fenceGrade(capital) {
  return fenceThresholds.findLastIndex(n=>capital>=n)+1
}
function directorCarRank(capital,held=0) {
  // A car already assigned keeps its class down to 80 percent of its upgrade threshold.
  return Math.max(0,directorCars.findLastIndex((car,i)=>capital>=car.at*(i<=held ? .8 : 1)))
}
function directorCar(capital) {
  return directorCars[directorCarRank(capital)]
}
function companyCar(s,capital) {
  return directorCars[s.directorCarLevel]??directorCar(capital??wealth(s))
}
function updateCompanyCar(s,capital=wealth(s)) {
  s.directorCarLevel=directorCarRank(capital,s.directorCarLevel)
}

// Wealth determines the class. The same class is available in successive model years.
function directorEra(s,trip) {
  const month=trip?.departure??s.month
  return compactDebuts.findLastIndex(start=>month>=start)+1
}

function directorBadge(car,era) {
  if(!era) return car
  const rank=directorCars.indexOf(car)
  if(rank===0) return {name:'Kompaktwagen',quote:car.quote}
  if(rank===1) return {name:'Sportkompakter',quote:'Die Buchhaltung fragt, ob der Heckspoiler als Werbung zählt.'}
  if(rank===2) return {name:'Mittelklasse-Limousine',quote:car.quote}
  return car
}

function count(s,type) { return s.objects.filter(o=>o.type===type).length }
function isWallPanel(type) { return type==='wall'||type==='pane'||type==='gate' }
function footprint(type,x,y,rotate) {
  const [,cost,w,h]=buildables[type]
  return {type,x,y,w:rotate?h:w,d:rotate?w:h,cost,rot:rotate}
}
function plotPrice(s) {return 140+30*purchasedPlots(s)}
function bordersWorks(s,index) {
  const [x,y,w,d]=plots[index]
  for(let i=0;i<w;i++) if(owned(s,x+i,y-1)||owned(s,x+i,y+d)) return true
  for(let i=0;i<d;i++) if(owned(s,x-1,y+i)||owned(s,x+w,y+i)) return true
  return false
}
function buyPlot(s,index) {
  if(!plots[index]||s.parcels.includes(index)) return
  if(!bordersWorks(s,index)) return announce(s,'Für den Kauf muss die Parzelle an dein Werksgelände grenzen.')
  const cost=plotPrice(s)
  if(s.money<cost) return announce(s,'Zum Grundstückskauf fehlen '+mark(cost-s.money)+'.')
  s.parcelCost??={}
  s.parcelCost[index]=cost
  keepTrees(s,index)
  s.parcels.push(index)
  s.plots++
  s.assetValue+=cost
  s.revision++
  book(s,-cost,'Grundstück','investment',plotCenter(index))
  announce(s,'Neues Grundstück. Jetzt kannst du die Halle erweitern.')
}
function buildingIssue(s,o,ignore,replaceWall=false) {
  if(o.type==='aed'&&year(s)<aedYear) return 'Ab '+aedYear
  const [name]=buildables[o.type]
  const parking=ignore?directorParking({...s,objects:s.objects.filter(it=>it!==ignore)}):directorParking(s)
  if(s.money<o.cost) return 'Zu wenig Geld'
  if(isFinisher(o.type)&&!canCommission(s,o.type)) return 'Forschung fehlt'
  const machine=departments[o.type]||devices[o.type]
  if(machine&&!hasTech(s,machine[2])) return 'Erst '+techniques[machine[2]][0]+' erforschen'
  if(o.type==='crane'&&!rollerCrane(o)) return cranePlacement
  if(o.type==='conveyor'&&conveyorSiteLine(s,o)==null) return 'Neben den Packtischen platzieren'
  if(o.type==='dock'&&(o.rot||o.y!==10||o.x<6||o.x>13)) return 'Rampe quer am südlichen Hallenrand, Reihe 10'

  // Keep the entire approach open in both build orders. Paving can stay under the truck.
  if(o.type==='crane'?craneLaneBlocked(s,ignore):
    s.objects.some(rollerCrane)&&inCraneLane(o)) return 'Lkw-Zufahrt freihalten'
  if(o.type==='dock'&&s.objects.some(it=>it.type==='crane'&&!rollerCrane(it)&&sharedLane(o.x,it.x)&&
    o.x!==it.x&&craneDock(s,it))) return 'Zwischen Kran und Nachbarrampe ein Feld frei lassen.'
  if(!ignore&&['press','bench'].includes(o.type)) {
    const reserved=new Set(stationPoints(s).map(a=>cell(...a)))
    if(workSpots(mapOf(s),o,reserved).length<2) return 'Zwei freie Bedienfelder nötig'
  }
  if(o.type==='door') return o.x===5&&doors.includes(o.y)&&!s.doors.has(o.y)&&!s.gaps?.includes(o.y)?'':'Nur in der Trennwand'
  const replacingPanel=replaceWall&&isWallPanel(o.type)
  for(let x=o.x;x<o.x+o.w;x++) for(let y=o.y;y<o.y+o.d;y++) {
    if(!owned(s,x,y)) return 'Grundstück kaufen'
    if(standingTree(s,x,y)) return 'Baum fällen'
    if(onMap(parking,x,y)) return 'Parkplatz der Direktion'
    const indoor=originalHall(s,x,y)
    const occupants=s.objects.filter(it=>it!==ignore&&!it.raised&&onMap(it,x,y))

    // Both halves of the drive pass under the gantry, regardless of construction order.
    const resident=occupants.filter(it=>!(replacingPanel&&isWallPanel(it.type))&&
      !(o.type==='crane'&&it.type==='road')&&
      !(o.type==='road'&&it.type==='crane'&&craneDock(s,it)))
    if(x===tributeSquare.x&&y===tributeSquare.y&&!resident.length&&visibleTribute(s)) return 'Ehrenplatz am Werkstor'
    const floor=resident.some(it=>it.type==='hall')
    if(o.type==='hall'?resident.some(it=>!ignore||it.type==='hall'):resident.some(it=>it.type!=='hall')) return 'Feld belegt'
    if(s.presses.some(p=>p!==ignore&&x>=p.x&&x<p.x+2&&y>=p.y&&y<p.y+2)&&o.type!=='hall') return 'Feld belegt'
    if(o.type==='tree'&&(indoor||floor)) return 'Kein Platz im Werk.'
    if(isWallPanel(o.type)&&!indoor&&!floor) return name+' braucht Hallenboden'
    if(o.type==='hall'&&indoor) return 'Hier ist schon eine Halle'
    if(o.type==='road'&&(indoor||floor)) return 'Straßen gehören auf den Hof'
    if((departments[o.type]||isFinisher(o.type)||['press','bench','buffer'].includes(o.type))&&!indoor&&!floor) return name+' braucht Hallenboden'
    if(!ignore&&o.type==='buffer'&&[...stationPoints(s),dispatchSpot(s),stockPoint(s),cartonPoint(s)].some(([a,b])=>x===a&&y===b)) return 'Arbeitsplatz freihalten'
    if(!ignore&&o.type!=='path'&&stationPoints(s).slice(0,7).some(([a,b])=>x===a&&y===b)) return 'Arbeitsplatz freihalten'
    if(x===11&&y===3||!ignore&&o.type!=='path'&&[stockPoint(s),stockDrop(s)].some(p=>cell(x,y)===cell(...p))) return 'Feld belegt'
    if(stockArea(s)!==ignore&&onMap(stockArea(s),x,y)) return 'Materialanlieferung'
    if(s.fittings.some(b=>b!==ignore&&onMap(b,x,y)&&!(o.type==='path'&&belowOffice(b,x,y)))&&o.type!=='hall') return 'Feld belegt'
    const driveway=s.eastGate?eastLane(x,y)||x===12&&y===-2:y>=6&&x>=-5&&x<=-3
    if(driveway&&!['road','path'].includes(o.type)) return 'Lkw-Zufahrt freihalten'
    if(blocksLift(s,o,x,y)) return 'Staplerweg freihalten'
    if(!ignore&&!o.raised&&o.type!=='hall'&&cell(x,y)===cell(...shipmentFeed)) return 'Staplerweg freihalten'
    const fixed=fixedWall(s,x,y)
    if ((!replacingPanel&&fixed)||(x===5&&s.doors.has(y)&&o.type!=='path')||
        (x>=2&&x<=3&&y>=10&&y<=13)) return 'Feld belegt'
    const aisle=s.eastGate?y===5||y===6:y>=1&&y<=8
    if(!ignore&&x>=4&&x<=7&&aisle&&!['path','wall'].includes(o.type)) {
      // Replacing a solid panel leaves the lane as it was. The remodel still checks the complete route.
      if(!replacingPanel||!fixed&&!occupants.some(it=>it.type==='wall'||it.type==='pane')) return 'Transportweg freihalten'
    }
  }
  return ''
}

function addBuilding(s,o,point=equipmentPoint(o),delay=0) {
  if(buildingIssue(s,o)) return false
  if(o.type==='door') return buildDoor(s,o.y)
  orderBuilding(s,o,point,delay)
  return true
}
function orderBuilding(s,o,point,delay) {
  const placed=installBuilding(s,o,point)
  startAssembly(s,placed,delay+buildSeconds(o),delay)
  return placed
}
function installBuilding(s,o,point) {
  book(s,-o.cost,buildables[o.type][0],'investment',point)
  s.assetValue+=o.cost
  if(o.type==='dock') prepareDock(o)
  if(o.type==='well') s.water.well=true
  if(o.type==='buffer'&&!o.station&&!o.connections) o.station=rackDestination(s,o)?.id
  const placed={...o,age:s.month,health:100}
  if(placed.type==='conveyor') connectConveyor(s,placed)
  if(registeredTool(placed)) commissionAsset(s,placed)
  s.objects.push(placed)
  s.revision++
  return placed
}
function valueOf(s,o) {
  if(o.type==='tree') return 0
  return Math.round(o.cost*.85*Math.max(.35,1-(s.month-o.age)/300)*o.health/100)+retrofitResale(s,o)+cutValue(o)
}
function sellBuilding(s,o) {
  if(!s.objects.includes(o)) return
  if(hoisting(s,o)) return announce(s,'Nicht verfügbar')
  if(o.type==='dock'&&dockCrane(s,o)||o.type==='road'&&s.objects.some(c=>
    c.type==='crane'&&!rollerCrane(c)&&o.x>=c.x&&o.x<c.x+c.w&&o.y>=c.y&&o.y<15&&craneDock(s,c))) {
    return announce(s,'Erst den Portalkran versetzen oder verkaufen.')
  }
  if(o.type==='buffer'&&requestRackDrain(s,o,'sell')) return
  if(o.type==='hall'&&s.objects.some(it=>it!==o&&onMap(it,o.x,o.y))) return announce(s,'Erst die Einrichtung verkaufen.')
  if(o.type==='store'&&storage(s).free<120) return announce(s,'Zuerst das Lager leeren.')
  const belts=conveyorLines(s)
  releaseBuilding(s,o)
  refreshConveyorPace(s,belts)
}
function releaseBuilding(s,o) {
  if(o.fitting) return
  if(!o.lineId&&isFinisher(o.type)) resetThroughput(s,o)
  if(o.assetId&&s.finishRun?.assetId===o.assetId) {
    delete s.finishRun.assetId
    delete s.finishRun.pickup
    delete s.setup
  }
  if(o.lineId) retireLine(s,o.lineId)
  if(s.partLoads&&departments[o.type]) s.partLoads=s.partLoads.filter(b=>b.to!==-cell(o.x,o.y))
  const proceeds=valueOf(s,o)
  retireAsset(s,o,proceeds)
  book(s,proceeds,'Verkauf · '+buildables[o.type][0],'disposal',equipmentPoint(o))
  s.assetValue-=o.cost+retrofitValue(o)
  s.objects.splice(s.objects.indexOf(o),1)
  if(o.type==='well'&&!count(s,'well')) s.water.well=false
  if(o.type==='buffer') preserveCollectedParts(s)
  s.revision++
}

function connectedVents(s,live=false) {
  const vents=s.objects.filter(o=>(!live||!(o.buildUntil>s.time))&&['stack','fan','duct'].includes(o.type))
  const queue=vents.filter(o=>o.type==='stack')
  const seen=new Set(queue)
  for(const a of queue) for(const b of vents) {
    if(!seen.has(b)&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1) {
      seen.add(b)
      queue.push(b)
    }
  }
  return seen
}
function connectedFans(s,live=false) {
  return [...connectedVents(s,live)].filter(o=>o.type==='fan')
}
function ventilation(s) { return connectedFans(s).length }
const fanReach=5
function fanDistance(f,p) {
  return Math.hypot(f.x+.5-p.x-(p.w??2)/2,f.y+.5-p.y-(p.d??2)/2)
}
function exhaustMap(s,active,live=!!active) {
  const sources=(active||climateSources(s,true)).filter(a=>a.dirty).map(a=>a.p)
  const fans=connectedFans(s,live)
  const serving=new Map()

  // Reassign a shared fan when another source has no other fan in reach.
  function connect(p,seen) {
    for(const f of fans) {
      if(seen.has(f)||fanDistance(f,p)>fanReach) continue
      seen.add(f)
      if(serving.has(f)&&!connect(serving.get(f),seen)) continue
      serving.set(f,p)
      return true
    }
    return false
  }
  const leaks=sources.filter(p=>!connect(p,new Set()))
  return {sources,leaks,serving,fans}
}
function uncovered(s) { return exhaustMap(s).leaks }
function costOfEnergy(s) {
  return 3+count(s,'press')*2+count(s,'fan')+count(s,'gen')+count(s,'transformer')+gridBalance(s).peak
}

const inspectionFine=25
function problems(s) {
  return {
    'Gewerbeaufsicht':protection(s)<3?'Drei zusammenhängende Zaunfelder längs der markierten Staplerspur bauen.':'',
    ...(year(s)>=1970?{'Wasserbehörde':waterProblem(s)}:{}),
    'Umweltamt':s.fumes>15&&!clearingAir(s)?'Absaugung über Leitungen an einen Schornstein anschließen.':'',
    'Qualitätsaudit':activeMachines(s).some(p=>!p.removed&&p.health<25)?'Maschinen unter 25 % warten.':'',
    'Finanzamt':s.taxes.some(a=>a.hidden>0)?'Nicht deklarierte Einnahmen.':''
  }
}

// The director can accept a deadline without solving the entire problem at the desk.
function pendingInspection(s) {
  if(s.lost||!s.checks.length) return null
  return s.checks.find(c=>!c.answered&&c.due>s.month&&problems(s)[c.authority])||null
}
function acceptInspection(s) {
  const check=pendingInspection(s)
  if(!check) return false
  const report=reportFor(s,check)
  if(report) report.answered=true
  check.answered=true
  announce(s,check.authority+' · Frist bis '+dateAt(check.due),'warning',null)
  return true
}

function audit(s,authority) {
  const fault=problems(s)[authority]
  const tax=authority==='Finanzamt'
  const report=openReport(s,authority,fault)
  s.lastAudit={authority,fault,time:s.time}
  if(fault&&tax) {
    const bill=s.taxes.reduce((sum,a)=>sum+a.hidden*2,0)
    report.outcome='paid'
    report.cost=bill
    fileBrief(s,'tax',{amount:bill})
    for(const a of s.taxes) a.hidden=0
    book(s,-bill,'Nachzahlung und Strafe','tax')
    announce(s,'Finanzamt fordert '+mark(bill)+' nach. Der Chef legt den Füller weg.','warning','tax')
  } else if(fault) {
    const months=localOffices.includes(authority)?mayorMood(s).deadline:2
    const due=s.month+months
    s.checks.push({authority,due})
    report.due=due
    s.lastAudit.due=due
    announce(s,authority+' · Frist bis '+dateAt(due)+' · '+fault,'warning',null)
  } else announce(s,authority+' hat nichts zu beanstanden.','success','audit')
  if(fault) civicFault(s,tax?15:6)
  else changeFavor(s,3)
}

const shortageMonths=4
const disasters = ['Wasserschaden','Stromausfall','Feuer','Lieferantenpleite','Lieferengpass','Wirtschaftskrise']
function disaster(s,kind) {
  if(kind==='Arbeitsunfall'||kind==='Staplerunfall') {
    if(protection(s)<3) workplaceAccident(s,'Staplerunfall',s.workers.find(w=>w.serial===s.endangered))
    return
  }
  if(Object.hasOwn(injuries,kind)) return workplaceAccident(s,kind,s.workers.find(fitForDuty))
  if(kind==='Lieferantenpleite') {
    s.embargo=s.vendor
    s.embargoStart=s.time
    fileBrief(s,'closed',{vendor:s.embargo})
    if(s.purchase?.vendor===s.embargo) s.purchase=null
    if(s.purchaseQueue) s.purchaseQueue=s.purchaseQueue.filter(p=>p.vendor!==s.embargo)
  } else if(kind==='Lieferengpass') {
    s.shortage=shortageMonths
    s.available.fill(18)
    reportShortage(s)
  } else if(kind==='Wirtschaftskrise') {
    if(!s.crisis) s.finance.crisis={start:s.time,operating:0,traded:false}
    s.crisis=8
  } else {
    if(s.incident) return
    if(kind==='Stromausfall'&&count(s,'gen')) return announce(s,'Stromausfall. Das Notstromaggregat springt an.')
    s.revision++
    if(kind==='Feuer') startFire(s)
    else s.incident={kind,until:s.time+24,cost:22}
  }
  const panel=kind==='Lieferengpass'?'market':kind==='Wirtschaftskrise'?'paper':null
  announce(s,kind+'! Einzelheiten in der Zeitung.',s.incident?.kind===kind?'critical':'warning',panel)
}
function factoryMonth(s,completed,closed) {
  labourMonth(s)
  const air=exhaustMap(s,climateSources(s,true))
  const leaks=air.leaks.length
  s.fumes=Math.min(100,Math.max(0,s.fumes+(leaks?23*leaks:-30)))
  const machines=[...s.presses,...(s.finishRun?.steps||[]),...s.lines,...s.objects.filter(o=>departments[o.type])]
  const worked=machines.some(p=>p.worked)
  const hot=machines.filter(p=>p.worked&&p.speed>1)
  s.heat=Math.min(100,Math.max(0,(s.heat||0)+leaks*18+hot.length*6-7-air.fans.length*9))
  for(const p of machines) p.worked=false
  for(const c of s.checks.filter(c=>c.due===s.month)) {
    const report=reportFor(s,c)
    if(problems(s)[c.authority]) {
      if(report) Object.assign(report,{outcome:'fine',cost:inspectionFine})
      book(s,-inspectionFine,'Bußgeld · '+c.authority,'fine')
      announce(s,c.authority+' · Bußgeld · '+mark(inspectionFine),'warning','audit')
      civicFault(s,8)
    } else {
      if(report) report.outcome='repaired'
      if(c.authority==='Gewerbeaufsicht') fileBrief(s,'recheck',{qty:protection(s)})
      announce(s,c.authority+' hat nichts zu beanstanden.','success','audit')
      changeFavor(s,5)
    }
  }
  s.checks=s.checks.filter(c=>c.due>s.month)
  accidentMonth(s,worked,hot.length)
  if(!s.incident&&s.month>=s.nextIncident) {
    const which=Math.floor(random(s)*(disasters.length+4))
    if(which<disasters.length) disaster(s,disasters[which])
    else audit(s,['Gewerbeaufsicht','Umweltamt','Qualitätsaudit','Finanzamt'][which-disasters.length])
    s.nextIncident=s.month+5+Math.floor(random(s)*8)
  }
  waterMonth(s)
  mayorMonth(s)
  s.closeCalls=0
  s.endangered=null
  delete s.crossingPoint
  rememberWorkshop(s)
  inviteOwner(s)
  advanceChronicle(s)
  publish(s,completed,closed)
}
function publish(s,completed,closed=closePlantMonth(s)) {
  boardMonth(s,closed)
  s.milestones??=[]
  const issue=frontPage(s,completed)
  const column=pressColumn(s)
  if(column) issue.column=column
  closePackingBook(s,issue)
  workshopAdvert(s,issue)
  printBrands(s,issue)
  townStory(s,issue)
  lotteryMonth(s,issue)
  appealStory(s,issue)
  if(s.identity) issue.identity=s.identity
  issue.finance=financialReport(s)
  if(issue.finance.warning&&!s.news[0]?.finance?.warning) issue.extra=true
  const gift=staffGift(s)
  printCompanyFeatures(s,closed,gift)
  if(gift) {
    issue.tribute=gift.art
    if(gift.art!=='chef-gold') {
      issue.extra=true
      issue.headline=gift.headline
      issue.lead=gift.quote
    }
    celebrate(s,gift.name+' · Ehrenplatz am Werkstor','office','tribute:'+gift.art)
  }

  // A monument or urgent headline may have displaced a second milestone from the front page.
  const {milestone,...paper}=issue
  const stories=paperNotices(s)
  if(milestone&&milestone!==issue.headline) stories.unshift(milestone)
  updateCompanyCar(s)
  printBriefs(s,paper)
  s.news.unshift({...paper,stories})
  for(const item of s.network.industryNews||[]) {
    rivalNews(s,plantAt(s,item.id),item.kind,item.target,item.amount,item.product)
  }
  delete s.network.industryNews
}

// Build drags are atomic. Roads bend at one right angle and a floor fills the whole rectangle.
const strokes=['path','road','fence','duct','hall','wall']
function layout(s,type,start,end) {
  const [x0,y0]=start,[x1,y1]=end
  const cells=[]
  const wall=isWallPanel(type)
  const place=(x,y,rot=s.rot)=>cells.push(footprint(type,x,y,wall?existingWallRotation(s,x,y)??rot:rot))
  if(type==='hall') {
    for(let i=Math.min(x0,x1);i<=Math.max(x0,x1);i++) {
      for(let j=Math.min(y0,y1);j<=Math.max(y0,y1);j++) place(i,j)
    }
  } else if(!strokes.includes(type)||x0===x1&&y0===y1) place(x1,y1)
  else {
    let x=x0,y=y0,rot=0
    const vertical=Math.abs(y1-y0)>Math.abs(x1-x0)
    const opposite=wall?s.rot&2:0
    while(x!==x1||y!==y1) {
      const alongY=y!==y1&&(vertical||x===x1)
      rot=opposite+Number(alongY)
      place(x,y,rot)
      if(alongY) y+=Math.sign(y1-y)
      else x+=Math.sign(x1-x)
    }
    place(x,y,rot)
  }
  const fresh=cells.filter(o=>!strokes.includes(type)||!s.objects.some(it=>it.type===type&&it.x===o.x&&it.y===o.y))
  const driveway=type==='dock'?dockRoads(s,fresh[0]):undefined
  const items=driveway?fresh.concat(driveway):fresh
  const cost=items.reduce((sum,o)=>sum+o.cost,0)
  let issue=!fresh.length?'Schon gebaut':cost>s.money?'Zu wenig Geld':items.map(o=>buildingIssue(s,o,undefined,wall)).find(Boolean)
  if(driveway&&!issue) {
    fresh[0].rear=true
    const site={...s,objects:s.objects.concat(items)}
    if(liftCycle(site,x1).blocked) issue='Staplerweg freihalten'
  }
  return {cells:fresh,cost,issue,driveway}
}

// Only barriers along the marked forklift corridor separate traffic.
function protection(s) {
  const fences=new Set(s.objects.filter(o=>o.type==='fence'&&!o.rot).map(o=>cell(o.x,o.y)))
  let longest=0
  for(const y of [9,11]) {
    let length=0
    for(let x=4;x<=11;x++) {
      length=fences.has(cell(x,y))?length+1:0
      longest=Math.max(longest,length)
    }
  }
  return longest
}

function storage(s) {
  const capacity=180+count(s,'store')*120
  const used=s.stock.reduce((sum,n)=>sum+n,0)+supplierQuantity(s)+inbound(s,0)
  return {capacity,used,free:Math.max(0,capacity-used)}
}

// Older level bays retain their assignment and side access.
function prepareDock(o) {
  o.mode??='Versand'
  o.rear=true
}

// Quote and build only the missing paving across the full width of the dock.
function dockRoads(s,o) {
  const roads=[]
  for(let x=o.x;x<o.x+o.w;x++) for(let y=o.y+1;y<15;y++) {
    if(!s.objects.some(p=>p.type==='road'&&p.x===x&&p.y===y)) roads.push(footprint('road',x,y,1))
  }
  return roads
}

// Keep the original single strip operational in older factories.
function dockReady(s,o) {
  if(o.type!=='dock') return false
  for(let y=o.y+1;y<15;y++) {
    if(!s.objects.some(p=>p.type==='road'&&p.x===o.x&&p.y===y)) return false
  }
  return true
}
function activeDock(s,mode) {
  return s.objects.find(o=>o.type==='dock'&&(o.mode===mode||o.mode==='Beides')&&dockReady(s,o))
}

// The pickup tile fixes the crossbeam and the centre of the lorry lane.
const cranePlacement='Die mittlere Kachel muss über dem Ende der Rollenbahn liegen.'
function craneSite() {
  return footprint('crane',trolleyStand[0]-1,trolleyStand[1],0)
}
function rollerCrane(o) {
  return o.type==='crane'&&!o.rot&&o.w===3&&o.x+1===trolleyStand[0]&&o.y===trolleyStand[1]
}
function inCraneLane(o) {
  if(o.raised||o.type==='road'||o.type==='path') return false
  const {x,y,w}=craneSite()
  return o.x<x+w&&o.x+(o.w||2)>x&&o.y<15&&o.y+(o.d||2)>y+1
}
function craneLaneBlocked(s,ignore) {
  return [...s.objects,...s.fittings,...s.presses].some(it=>it!==ignore&&inCraneLane(it))
}

// Keep installed two-tile gantries attached to their original docks in older saves.
function craneDock(s,crane) {
  if(rollerCrane(crane)) return crane
  if(crane.rot||crane.y!==11) return
  return s.objects.find(o=>o.type==='dock'&&o.x===crane.x&&o.y+1===crane.y&&dockReady(s,o))
}
function dockCrane(s,dock) {
  return s.objects.find(o=>o.type==='crane'&&craneDock(s,o)===dock)
}
function hoisting(s,o) {
  const trip=s.network.traffic?.shipment
  const dock=s.lift.withdraw?.dock??s.lift.targetDock??(trip?.loading?trip.dock:undefined)
  if(o.type==='dock') return dock===o.x
  if(o.type==='road'&&dock&&rearDock(s,dock)) return o.x>=dock&&o.x<dock+2&&o.y>10&&o.y<15
  return o.type==='crane'&&dock===o.x&&(s.lift.hoist||trip?.loading)&&craneDock(s,o)
}

// Milestones make the front page once, then normal production continues.
function anniversary(s) {
  const value=wealth(s)
  checkMagnate(s)
  const firsts=[
    [controlledPlants(s)>=magnateGoal,'Magnat','Blechstadt kürt seinen Factory Tycoon'],
    [s.month===900,'Jubiläum','75 Jahre Blechstadt · Der erste Deckel sitzt noch'],
    [value>=1000000,'Million','Eine Million! Direktor bestellt zweiten Tresor'],
    [value>=18000,'Gold','Erster Goldbarren dient als Briefbeschwerer'],
    [s.totalSales>=10000,'Export','Zehntausend Stück verlassen das Werk'],
    [s.workers.length>=2000,'Belegschaft','Werk Nummer eins in Blechstadt beschäftigt 2.000 Menschen']
  ]
  const event=firsts.find(([condition,key])=>condition&&!s.milestones.includes(key))
  if(!event) return ''
  s.milestones.push(event[1])
  const fact={Magnat:careerTitles.magnate,Jubiläum:'75 Jahre',Million:mark(1000000),Gold:'Goldbarren',
    Export:'10.000 Stück',Belegschaft:'Belegschaft · 2.000'}
  celebrate(s,'Sonderausgabe · '+fact[event[1]],'paper','extra:'+event[1])
  return illustratedOccasion(s,event[1])?'':event[2]
}

function marketStory(s) {
  const index=s.product
  const p=products[index]
  const quote=p.material+' kostet '+unitMark(s.materials[index])+' je Einheit. '
  if(s.shortage) return quote+'Händler liefern vorerst höchstens 18 Einheiten im Monat.'
  if(s.crisis) return quote+'Zahlungsziele verlängern sich. Die Hausbank mahnt zur Vorsicht.'
  if(s.embargo>=0) return quote+'Nach der Pleite von '+vendors[s.embargo]+' buhlen Konkurrenten um dessen Kundschaft.'
  if(s.sales.length<2&&!s.foundingProduct) return quote+'Die Keksfabrik braucht 120 Dosen. Der Direktor verspricht, alle persönlich zu kosten.'
  const bid=s.contracts[index]
  return quote+bid.name+' sucht '+bid.qty+' Stück für '+unitMark(bid.price)+' pro Stück. '+
    (s.demand>1?'Die Händler rechnen mit steigenden Bestellungen.':'Der Großhandel räumt seine Lager.')
}

// Return the last free parcel without removing the ground below equipment or staff.
function plotIssue(s,i) {
  if(!s.parcels.includes(i)) return 'Kein Besitz'
  if(foundingPlot(s,i)) return 'Die Fläche ist bebaut'
  if(s.workers.length>staffLimit(s,1)) return 'Zu viele Beschäftigte'
  const [x,y,w,d]=plots[i]
  if([...s.fittings,...s.objects,...s.presses].some(o=>o.x<x+w&&o.x+(o.w||2)>x&&o.y<y+d&&o.y+(o.d||2)>y)) return 'Die Fläche ist bebaut'
  // A sale must leave a connection to the original premises for every remaining parcel.
  const remaining=s.parcels.filter(id=>id!==i)
  const connected={parcels:[]}
  for(let j=0;j<remaining.length;j++) {
    const next=remaining.find(id=>!connected.parcels.includes(id)&&bordersWorks(connected,id))
    if(next===undefined) return 'Zugang zu anderem Flurstück'
    connected.parcels.push(next)
  }
  return ''
}

function sellPlot(s,i) {
  if(plotIssue(s,i)) return
  const price=s.parcelCost?.[i]??(plotPrice(s)-30)
  s.assetValue-=price
  s.parcels.splice(s.parcels.indexOf(i),1)
  s.plots--
  s.revision++
  for(const w of s.workers) {
    const a=w.agent
    if(a&&(plotAt(a.x,a.y)===i||plotAt(a.x+a.dx,a.y+a.dy)===i)) delete w.agent
  }
  book(s,Math.floor(price*.85),'Grundstücksverkauf','disposal',plotCenter(i))
}
