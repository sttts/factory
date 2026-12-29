'use strict'

// Occupational safety is personal. A certificate leaves the factory with its holder.
const courses={
  induction:{name:'Sicherheitsunterweisung',cost:3,days:4},
  firstAid:{name:'Erste-Hilfe-Kurs',cost:18,days:6},
  fireSafety:{name:'Brandschutzfachkraft',cost:35,days:10}
}
const brigadeFee=4
const rescueGear=['kit','extinguisher','aed']
const aedYear=2001
const injuries={
  Staplerunfall:{days:11,sick:2,story:'Der Stapler hatte Vorfahrt. Der Fußweg wusste nichts davon.'},
  Verbrennung:{days:10,sick:1,story:'Die Maschine läuft heiß. Die Direktion nimmt das Lob für den hohen Ausstoß zurück.'},
  Kreislaufzusammenbruch:{days:9,sick:0,ambulance:true,story:'Die Halle war wärmer als die Kantinensuppe. Die Küche verlangt eine Gegendarstellung.'},
  Herzstillstand:{days:12,sick:2,story:'Die Belegschaft macht den Weg für den Rettungsdienst frei.'},
  Hexenschuss:{days:5,sick:0,story:'Auf der Kiste stand „Hier anheben“. Wie viele Leute dazu nötig sind, stand da nicht.'},
  Ausrutscher:{days:4,sick:0,story:'Die Öllache ist jetzt aktenkundig. Das Formular rutscht noch durch die Abteilungen.'},
  Schnittverletzung:{days:5,sick:0,story:'Die Verpackung bestand die Reißprobe. Der Handschuh leider nicht.'}
}
const fitForDuty=w=>!w.sick&&!w.training&&w.onDuty!==false
function courseCandidates(s,kind,serial) {
  const people=s.workers.filter(w=>(serial===undefined||w.serial===serial)&&!w[kind]&&!w.training&&!w.sick)
  return kind==='induction'?people:people.slice(0,1)
}
function startDrill(s,kind,serial) {
  if(s.drill||!Object.hasOwn(courses,kind)) return
  const {cost,days,name}=courses[kind]
  const people=courseCandidates(s,kind,serial)
  if(!people.length||s.money<cost*people.length) return
  s.drill={kind,serials:people.map(w=>w.serial),until:s.time+days}
  book(s,-cost*people.length,name,'payroll',staffPoint(s,people[0]))
}
function finishDrill(s) {
  const {kind,serials}=s.drill
  const signed=new Set(serials)
  const graduates=s.workers.filter(w=>signed.has(w.serial))
  for(const w of graduates) w[kind]=true
  if(graduates.length) fileBrief(s,'course',{name:graduates[0].name,serial:graduates[0].serial,course:kind})
  delete s.drill
  if(graduates.length) announce(s,courses[kind].name+' · '+(graduates.length===1?graduates[0].name:graduates.length)+' · Abgeschlossen','success','safety')
}
function brigadeAvailable(s) {
  return s.workers.some(w=>w.fireSafety&&fitForDuty(w))
}

// A planned cabinet still has a walkable tile. Discount it so previews match the finished cabinet.
function coverageField(m,x,y) {
  const pos=cell(x,y),distances=flow(m,pos),limit=60+m.costs[pos]
  return target=>distances[target]<=limit
}
function gearInReach(s,type,x,y) {
  if(type==='aed'&&year(s)<aedYear) return false
  const m=mapOf(s),target=cell(...nearGoal(m,[Math.floor(x),Math.floor(y)]))
  return s.objects.some(o=>o.type===type&&!(o.buildUntil>s.time)&&coverageField(m,o.x,o.y)(target))
}
function startFire(s) {
  if(!s.trial&&!s.design) localPress(s).fire=s.time
  const p=activeMachines(s)[0]
  const expert=brigadeAvailable(s),brigade=!!s.brigade&&expert
  const extinguisher=gearInReach(s,'extinguisher',...stationPoints(s)[0])
  const steps=Number(expert)+Number(extinguisher)+Number(brigade)
  s.incident={kind:'Feuer',start:s.time,until:s.time+24-steps*6,cost:55-steps*15,brigade,expert,extinguisher}
  if(p&&!p.removed) p.health=Math.max(0,p.health-17+steps*5)
  if(brigade) announce(s,'Werkfeuerwehr im Einsatz','info','safety')
}

function accidentSite(s,w) {
  if(w.agent||w.post===2||w.post===7) return staffPoint(s,w)
  return (stationPoints(s)[w.post??w.serial]||home).map(n=>n+.5)
}

function canGiveFirstAid(w) {
  return w?.firstAid&&!w.plantId&&!w.leaving&&fitForDuty(w)
}

// Dispatch the ambulance independently of the temporary shutdown.
function workplaceAccident(s,kind,victim) {
  if(s.incident||!victim||!fitForDuty(victim)) return
  const {days,sick,ambulance=!!sick}=injuries[kind]
  const [x,y]=kind==='Staplerunfall'&&s.crossingPoint?s.crossingPoint:accidentSite(s,victim)
  const helper=s.workers.find(w=>w!==victim&&canGiveFirstAid(w))
  const kit=gearInReach(s,'kit',x,y),aed=kind==='Herzstillstand'&&gearInReach(s,'aed',x,y)
  const aid=Number(!!helper)+Number(kit)
  const absence=Math.max(0,sick-Number(!!helper&&kit)-Number(aed))
  const duration=Math.max(2,days-aid*1.5-Number(aed)*3)
  const event={kind,start:s.time,until:s.time+duration,cost:6+Math.ceil(duration),victim:victim.serial,
    name:victim.name,look:victim.look,x,y,helper:helper?.name,kit,aed,absence,ambulance}
  s.incident=event
  s.lastAccident=event
  if(ambulance) s.rescue={start:s.time}

  // The hall can reopen while the employee is still waiting for help or recovering.
  const care={victim:victim.serial,start:s.time,fallbackAt:s.time+days,baseline:absence*MONTH,ambulance}
  if(aed||kit) care.equipmentAt=s.time+(aed ? .25 : 1.5)
  if(helper) {
    care.helper=helper.serial
    care.helperAt=s.time+(kit ? .5 : 1)
  }
  s.accidentCare??=[]
  s.accidentCare.push(care)
  victim.sick=Math.max(1,absence)
  s.mood=Math.max(0,s.mood-(aid?2:5))
  s.revision++
  announce(s,kind+' · '+victim.name,'critical',null)
}

function advanceAccidentCare(s) {
  if(!s.accidentCare) return
  for(let i=s.accidentCare.length-1;i>=0;i--) {
    const care=s.accidentCare[i],victim=workerBySerial(s,care.victim)
    if(!victim) {
      s.accidentCare.splice(i,1)
      continue
    }

    // A traffic hold counts as waiting. The fallback covers accidents with no active ambulance.
    if(care.returnAt===undefined) {
      const rescue=care.ambulance&&s.rescue?.start===care.start
      const assisted=care.equipmentAt<=s.time||
        care.helperAt<=s.time&&canGiveFirstAid(workerBySerial(s,care.helper))
      const arrived=rescue&&ambulanceAtGate(s,s.rescue.start)
      if(!assisted&&!arrived&&(rescue||s.time<care.fallbackAt)) continue
      care.treatedAt=s.time
      const recovery=care.baseline+(care.treatedAt-care.start)
      care.returnAt=care.treatedAt+recovery
      for(const report of [s.lastAccident,s.incident]) {
        if(report?.victim===care.victim&&report.start===care.start) report.absence=Math.round(recovery/MONTH)
      }
    }

    const remaining=Math.max(0,Math.ceil((care.returnAt-s.time)/MONTH))
    if(victim.sick!==remaining) {
      victim.sick=remaining
      s.revision++
    }
    if(!remaining) s.accidentCare.splice(i,1)
  }
  if(!s.accidentCare.length) delete s.accidentCare
}

// A separate exposure budget keeps accidents independent of audits, sales and the market RNG.
function safetyRisk(s,staff) {
  if(!staff.length||s.strike) return 0
  const trained=staff.filter(w=>w.induction).length/staff.length
  const wear=activeMachines(s).some(p=>!p.removed&&p.health<25)
  const workload=Math.min(1.6,Math.sqrt(staff.length/9))
  const danger=(s.heat||0)/100+s.fumes/150+Math.max(0,s.hours-8)*.16+(wear?.35:0)
  return (workload+danger)*(1-.55*trained)*(brigadeAvailable(s)?.9:1)
}
function accidentMonth(s,worked,hot) {
  if(s.incident||s.strike||s.month<3) return
  const staff=s.workers.filter(fitForDuty)
  if(!staff.length) return
  const risk=s.safety??={seed:s.seed}
  risk.remaining??=4+random(risk)*7
  risk.remaining-=safetyRisk(s,staff)*(worked?1:.5)

  // Give the player four months to train staff and correct the layout after each incident.
  if(s.lastAccident&&s.time-s.lastAccident.start<4*MONTH) return
  const gaps=s.closeCalls?Math.max(0,3-protection(s)):0
  const crossing=gaps&&staff.find(w=>w.serial===s.endangered)
  const exposure=crossing?s.closeCalls*gaps*(crossing.induction?.35:1):0
  if(exposure&&random(risk)<Math.min(.4,exposure*.025)) {
    workplaceAccident(s,'Staplerunfall',crossing)
  } else {
    if(risk.remaining>0) return
    const choices=['Hexenschuss','Ausrutscher','Schnittverletzung','Kreislaufzusammenbruch']
    if(worked) choices.push('Verbrennung','Schnittverletzung','Hexenschuss')
    if(hot||s.heat>=40) choices.push('Verbrennung','Verbrennung','Kreislaufzusammenbruch')
    if(s.hours>8||s.fumes>40) choices.push('Kreislaufzusammenbruch','Kreislaufzusammenbruch')
    if(crossing) choices.push('Staplerunfall','Staplerunfall')
    const pick=list=>list[Math.floor(random(risk)*list.length)]
    const cardiac=s.lastAccident?.kind!=='Herzstillstand'&&random(risk)<.035
    const kind=cardiac?'Herzstillstand':pick(choices.filter(k=>k!==s.lastAccident?.kind))
    const preferred=staff.filter(w=>{
      if(kind==='Verbrennung') return w.post===0||w.post===1||w.job==='Fertigung'
      if(kind==='Hexenschuss') return ['Versand','Anlieferung','Lager'].includes(w.job)
      return kind==='Kreislaufzusammenbruch'&&workerAir(s,w)[1]>=sweatLevel
    })
    workplaceAccident(s,kind,kind==='Staplerunfall'?crossing:pick(preferred.length?preferred:staff))
  }
  risk.remaining=6+random(risk)*10
}

// All fields are optional for earlier saves. Only retain incidents with a known case and a valid portrait.
function validateSafety(s,fail) {
  if(s.crossingPoint&&(!Array.isArray(s.crossingPoint)||s.crossingPoint.length!==2||!s.crossingPoint.every(Number.isFinite))) fail()
  if(s.safety&&(!Number.isInteger(s.safety.seed)||!Number.isFinite(s.safety.remaining))) fail()
  if(s.drill&&(!Object.hasOwn(courses,s.drill.kind)||!Number.isFinite(s.drill.until)||
     !Array.isArray(s.drill.serials)||!s.drill.serials.every(Number.isInteger))) fail()
  if(s.brigade!==undefined&&typeof s.brigade!=='boolean') fail()
  if(s.rescue&&(!s.lastAccident||!Number.isFinite(s.rescue.start))) fail()
  if(s.accidentCare!==undefined) {
    if(!Array.isArray(s.accidentCare)||s.accidentCare.length>2000) fail()
    const victims=new Set()
    for(const care of s.accidentCare) {
      if(!care||!Number.isSafeInteger(care.victim)||victims.has(care.victim)||
         !Number.isFinite(care.start)||care.start<0||care.start>s.time||
         !Number.isFinite(care.fallbackAt)||care.fallbackAt<=care.start||
         !Number.isFinite(care.baseline)||care.baseline<0||care.baseline>2*MONTH||
         typeof care.ambulance!=='boolean') fail()
      if(care.equipmentAt!==undefined&&(!Number.isFinite(care.equipmentAt)||care.equipmentAt<care.start)) fail()
      if(care.helperAt!==undefined&&(!Number.isFinite(care.helperAt)||care.helperAt<care.start||
         !Number.isSafeInteger(care.helper)||care.helper===care.victim)) fail()
      if(care.returnAt!==undefined?(!Number.isFinite(care.treatedAt)||care.treatedAt<care.start||
         care.treatedAt>s.time||!Number.isFinite(care.returnAt)||care.returnAt<care.treatedAt):care.treatedAt!==undefined) fail()
      victims.add(care.victim)
    }
  }
  for(const event of [s.lastAccident,s.incident?.victim!==undefined?s.incident:null]) {
    if(!event) continue
    if(!Object.hasOwn(injuries,event.kind)||!Number.isInteger(event.victim)||!Number.isInteger(event.look)||!crew[event.look]||
       ![event.x,event.y,event.start,event.until,event.cost,event.absence].every(Number.isFinite)||
       typeof event.name!=='string'||event.helper!==undefined&&typeof event.helper!=='string') fail()
  }
}
