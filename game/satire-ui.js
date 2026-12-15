'use strict'

// Gustav and Dr Folie have desk portraits. Hilde has a separate illustrated expression sheet.
function deskPortrait(role) {
  const image=portraitSource(role,()=>{
    ctx.scale(2,2)
    const chef=role==='chef'
    const hair=chef?'#804225':'#64584f'
    const skin='#ffc291'
    coachwork('M4 84 Q6 60 28 57 H46 Q68 60 70 84Z',chef?'#fff5dc':'#37526a',ink,2)
    if(chef) {
      for(const x of [30,39]) for(const y of [71,78]) dot(x,y,1.2,ink,null)
      poly([18,60,28,54,51,54,56,60,36,68],'#d23d32',ink,2)
      poly([21,61,14,72,23,69,26,63],'#da4336')
    } else {
      poly([24,58,40,81,49,59],'#fffae5')
      poly([33,63,38,69,35,80,44,80,40,69,44,63],'#e7aa3e')
      line([27,59,20,66,26,67,22,70,31,80],'#9fb5bb',1.5)
    }
    oval(36,40,chef?22:18,22,skin,ink,2)
    oval(17,42,5,6,skin)
    if(chef) {
      coachwork('M15 31L14 22C1 17 10 5 20 9C24 -1 39 -1 43 7C54 1 66 13 57 21L57 29Z','#fffef2',ink,2)
      line([15,23,39,19,57,21],'#83a0a9',1.5)
      line([20,10,24,16,24,19,29,17],'#9cb6ba',1.4)
      line([43,8,41,16],'#9cb6ba',1.4)
      coachwork('M14 31L22 30Q18 37 22 42L17 39Z',hair)
    } else {
      coachwork('M17 37Q8 23 25 15L17 10Q38 5 49 15L55 13L55 22Q46 28 25 23L21 38Z',hair,ink,2)
      line([23,15,37,17,45,20],'#c2af8e',2)
      line([18,36,30,38],ink,2)
    }
    for(const x of [34,49]) {
      line([x-5,33,x+1,31,x+4,32],hair,2.4)
      oval(x,39,chef?4.6:7,chef?5:6,chef?'#fff8df':'#ccf1f0',ink,chef?1.2:2)
      dot(x+1.6,40,1.85,ink,null)
      if(!chef) line([x-4,38,x-2,36],'white',1.6)
    }
    oval(42,45,6,4,'#ff9b69',ink,1.6)
    line([37,54,42,56,47,54],ink,1.8)
    if(chef) coachwork('M42 49Q30 44 26 52Q34 52 42 50Q47 55 58 51Q55 45 42 49Z',hair)
    else {
      poly([44,68,64,59,74,78,56,84],'#fff4c9')
      line([53,73,55,69,61,71,63,64,67,65],'#b13025',2)
    }
  })
  return '<img class="mug" src="'+image+'" alt="">'
}

function interviewPanel(w) {
  const asked=w.interview?.asked||[]
  const questions={how:asides.how,why:asides.why}
  const answer=key=>'<b>'+questions[key]+'</b>'+paragraph('„'+asides[key+w.interview.story]+'“')
  const ask=key=>button(questions[key],'askApplicant:'+w.serial+':'+key)
  const remaining=Object.keys(questions).filter(key=>!asked.includes(key))
  return '<div class="interview">'+asked.map(answer).join('')+
    (remaining.length?group(...remaining.map(ask)):'')+'</div>'
}

// Only a few customers scribble in the margin. A quote keeps its own note all month.
function customerNote(id,order) {
  const note=asides['order'+id]
  if(!note||order.spot) return ''
  const month=order.due-contractMonths(order.qty,id)
  if((month+id)%12!==0) return ''
  return '<small class="customer-note">„'+note+'“</small>'
}

// Back issues use the printed facts and date, never the state of the current factory.
function localMailbox(n) {
  const followUp=asides['paper_'+n.postcard]
  if(followUp) return '<div class="classified" data-letter="'+n.month+'"><b>Leserbrief</b>'+paragraph(followUp)+'</div>'
  const era=Math.min(7,Math.floor((year(n)-1950)/10))
  const letter=n.month===0||n.month===releaseMonth(1950+era*10)
  if(!letter&&n.month%3!==1) return ''
  const note=letter?asides['era'+era]:n.demand<85&&n.month%2?asides.slump:n.rate>=8&&n.month%2?asides.savers:
    asides['ad'+(n.month%7)]
  return '<div class="classified"><b>'+(letter?'Leserbrief':'Kleinanzeigen')+'</b>'+paragraph(note)+'</div>'
}

function unionReply(s,w) {
  if(s.delayUntil!==undefined) return asides.postponed
  if(ballotStory(s,w)) return s.strike?asides.gateAnswer:asides.gateVote
  if(s.strike) return asides.coffee
  const car=s.hilde?.car
  if(car?.curb&&recentPayEvent(s,car.month,2)&&s.wage<100&&!s.visit&&wealth(s)>=directorCars.at(-1).at)
    return asides.seatLeather

  // Both colleagues must still be here and the course must actually have finished.
  const lesson=s.mentoring
  if(lesson&&recentPayEvent(s,lesson.month,12)&&lesson.month<s.month) {
    const present=id=>s.workers.find(a=>a.serial===id&&!a.notice)
    const teacher=present(lesson.serial),pupil=present(lesson.peer)
    if(teacher&&pupil&&!pupil.training) return teacher===w?asides.ourTeacher:asides.theirTeacher.replace('{0}',teacher.name)
  }
  if(s.pact?.serial===w.serial&&s.pact.started>=(s.voiceSince||0)&&recentPayEvent(s,s.pact.until,3))
    return s.pact.kind==='bonus'?asides.lastBonus:s.pact.meal?asides.soupPact:asides.payPact
}

function authorityGreeting(s,authority) {
  const alt=s.month%2
  const inspectors={
    Gewerbeaufsicht:alt?asides.fork:asides.fence,
    Qualitätsaudit:alt?asides.rattle:asides.quality,
    Umweltamt:alt?asides.smog:asides.air,
    Finanzamt:alt?asides.pool:asides.tax,
    Wasserbehörde:s.water.last.dirt>waterLimits(year(s)).dirt?
      (alt?asides.eel:asides.river):(alt?asides.dry:asides.well)
  }
  const pending=pendingInspection(s)
  const current=pending&&reportFor(s,pending)
  const past=s.inspectionLedger?.find(e=>e.authority===authority&&e!==current)
  const unresolved=past?.outcome==='open'||past?.outcome==='fine'
  const reminder=unresolved?(past.answered?caseCopy.promise:caseCopy.repeatVisit):''
  const quote=current?.note?caseCopy[current.note]:inspectors[authority]
  return speech(official('audit',false),agencyStaff[authority],quote)+(reminder?paragraph(reminder):'')
}

// The detective's note is a postscript, so it never obscures the actual result or its cost.
function detectiveNote(result,status,confirmed) {
  const event={recruited:asides.infiltrate,caught:asides.caught,copied:asides.plans,stopped:asides.books}[result]
  const line=event||(confirmed?asides.confidential:result==='tip'?asides.expiredLead:
    status==='willing'||status==='paid'?asides.unconfirmed:asides.noEntry)
  return '<div class="classified"><b>Detektei Paul Spür</b>'+paragraph(line)+'</div>'
}

function receptionPanel(s,win) {
  const report=productionDiagnosis(s)
  const paid=s.advisorMonth===s.month
  const intro=appointmentRequest(s)+receptionMessage(s,win)+decisionTray(s,win)+
    '<div class="book-bar">'+readingInvitation(s)+button('Nachschlagen','deskBook:index')+'</div>'+
    panelFold('guidance','Hinweise anpassen',guidanceSettings(s))+deskMemory(s)+
    '<div class="reception-links">'+link('Werkskantine','canteen')+link('Bewerbungspost','hire')+
    managementLink()+link('Engpässe','constraints')+'</div>'+
    '<hr><b>Betriebsberatung</b>'
  const summary=intro+adviceComparison(s,report)
  if(!report.primary) return summary+paragraph(asides.noWork)
  if(!paid) return summary+paragraph(asides.terms)+button('Dr. Folie · '+mark(advisoryFee),'advisor',s.money<advisoryFee)
  return summary+advisoryReport(s,report)
}

function adviceComparison(s,report) {
  const saved=s.advice
  if(!saved||s.month-s.advisorMonth>1) return ''
  const lot=report.line||s.job
  const label='<span>'+asides.savedFinding+'</span> · '+dateAt(s.advisorMonth)
  const details=row(stages[saved.stage].name,saved.reason)+row('Entgangene Stückzahl',saved.gap+' × '+products[saved.product].name)
  const current=report.primary&&diagnosisRecord(s,report)
  const same=r=>saved.product===r.product&&saved.stage===r.stage&&saved.reason===r.reason
  function conclusion() {
    if(s.month!==s.advisorMonth) return asides.oldFinding
    if(!lot) return asides.endedLot
    if(saved.started!==(lot.started??lot.since??null)||saved.order!==(lot.name??null)) return asides.changedLot
    if(!current) return asides.clearedFinding
    if(![...report.causes.values()].some(same)) return asides.movedFinding
    return same(current)&&current.gap<saved.gap?asides.lessFinding:asides.stillFinding
  }
  return '<div class="diary-entry"><b>'+label+'</b>'+details+paragraph(conclusion())+'</div>'
}

function advisoryReport(s,report) {
  const {primary:r,capacity,steps}=report
  const impact=constraintImpact(s,report)
  const quote=r.kind==='staff'?asides.staffShort:asides[r.kind]||asides[r.stage]
  const next=steps.filter(step=>step!==r.stage).sort((a,b)=>capacity[a]-capacity[b])[0]
  const limit=next&&capacity[next]<=capacity[r.stage]?row('Nächster Engpass',stages[next].name):''
  const estimate=impact?.gap?row('Entgangene Stückzahl',impact.gap)+
    (impact.profit===null?'':row('Entgangener Gewinn',mark(impact.profit))):''
  return speech(deskPortrait('advisor'),'Dr. Folie',quote)+row(products[r.product].name,r.reason)+
    estimate+limit+group(pressureActions(s,r))
}

function cookGreeting(s) {
  if(s.missedMeal?.month===s.month-1&&!s.missedMeal.resolved) return asides.latePlate
  const pact=activePact(s)
  if(pact?.meal&&s.workers.length) {
    const age=s.month-pact.started
    if(pact.serial!=null&&recentPayEvent(s,pact.started,2)) {
      if(!age) return asides.cookInk
      if(!s.strike) return asides.cookBowls
    }
    if(s.month%6===0) return asides.cookPact
  }
  if(s.workers.some(w=>w.application&&w.joined===s.month)) return asides.newApron
  if(s.dinner?.month===s.month-1) return [asides.cookThin,asides.cookPlain,asides.cookFine][s.dinner.tier]
  return asides['cook'+(s.month%6||'')]
}

function trayPicture(tier) {
  const image=portraitSource('canteen:'+tier,()=>{
    ctx.translate(73,98)
    ctx.scale(5,5)
    lunchTray(.6,tier)
  })
  return '<img width="58" height="62" alt="" src="'+image+'">'
}

function canteenPanel(s) {
  const ordered=s.dinner?.month===s.month?s.dinner.tier:null
  const quote=ordered===null?cookGreeting(s):asides['meal'+ordered+['','b','c','d'][s.dinner.serving||0]]
  const header=speech(deskPortrait('chef'),'Gustav Kelle',quote)+row('Stimmung',s.mood+' %')+meter(s.mood)
  const back=group(link('Schicht & Pausen','shift'),s.union?link('Gewerkschaft','union'):'',link('Vorzimmer','reception'))
  if(ordered!==null) {
    const {seats,gain}=s.dinner
    const receipt=seats?row(seats+' × '+staffDinners[ordered].name,mark(Math.ceil(seats*staffDinners[ordered].cost)))+
      row('Stimmung','+'+gain):row(dateAt(s.month),staffDinners[ordered].name)
    return header+group(trayPicture(ordered),receipt)+row('Nächstes Werksessen',dateAt(s.month+1))+back
  }
  return header+paragraph(asides.dinner)+row('Belegschaft',s.workers.length)+staffDinners.map((meal,i)=>{
    const price=dinnerPrice(s,i)
    return '<div class="menu-dish">'+row(meal.name,button('+'+Math.min(100-s.mood,meal.mood)+' · '+mark(price),'dinner:'+i,
      !s.workers.length||s.money<price||s.mood>=100))+'<small>'+asides['dish'+i]+'</small></div>'
  }).join('')+back
}
