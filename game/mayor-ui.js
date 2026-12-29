'use strict'

// The mayor's eyebrows, moustache and mouth move together. The medal carries Blechstadt's gear.
function mayorPortrait(standing,successor) {
  const lip=standing*4
  return `<svg class="official" viewBox="0 0 96 108" aria-hidden="true" fill="#ffc48c" stroke="#1b3042" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path fill="${successor?'#245947':'#284664'}" d="M1 111Q2 85 17 81L37 74H58L81 82Q93 86 96 111Z"/>
    <path fill="#fff4dd" d="M28 75L48 105L67 75Z"/>
    <path fill="#b53d2b" d="M34 79L48 83L62 79V92L48 88L34 92Z"/>
    <path stroke="#ecad25" stroke-width="4" stroke-dasharray="2 4" fill="none" d="M20 81Q49 119 76 81"/>
    <circle cx="48" cy="99" r="8" fill="#ffb616"/><circle cx="48" cy="99" r="4" fill="#fff4bb"/>
    <path fill="${successor?'#803e29':'#dbd0b6'}" d="M18 45Q7 30 20 24Q22 15 34 15Q30 9 40 4Q51 2 62 8Q79 10 77 25Q88 32 77 46Z"/>
    <path d="M22 40Q12 32 12 45T21 55Q17 74 40 78Q48 84 57 78Q78 77 75 55Q85 54 83 43Q82 35 74 41L67 26Q47 27 37 19L25 29Z"/>
    <path d="M21 25Q27 14 42 13M37 9Q48 12 60 17M68 13Q75 16 73 22" fill="none" stroke="#fff9de" stroke-width="3"/>
    <g fill="#ee8769" stroke="none"><ellipse cx="27" cy="55" rx="8" ry="5"/><ellipse cx="68" cy="55" rx="8" ry="5"/></g>
    <path fill="#fff8d7" d="M21 40H42V46Q41 55 25 51ZM54 40H75L72 50Q54 56 54 45Z"/>
    <path d="M42 43H54M23 41L17 39M74 42L79 39M34 42V45M62 42V45" stroke-width="3"/>
    <path d="M24 35L39 ${34-lip}M57 ${34-lip}L71 35" stroke-width="4"/>
    <path fill="${successor?'#a55637':'#fff1d2'}" d="M48 54Q40 50 32 58L22 60Q29 ${75-lip} 48 62Q68 ${75-lip} 75 59Q68 62 60 54Z"/>
    <path fill="#ef9768" d="M44 43Q40 47 39 52Q40 60 53 57Q61 55 52 47"/>
    <path fill="none" stroke-width="2.8" d="M40 69Q48 ${69+lip*1.6} 56 69"/>
  </svg>`
}

function mayorQuote(s,m,standing) {
  const a=m.appeal
  if(a?.aeration!==undefined) return m.pondUntil?
    'Die Pumpen laufen. Der Bademeister steht schon mit der Badehose im Rathaus.':'Der Bademeister ist wieder im Dienst. Die Karpfen übrigens auch.'
  if(a?.followUp&&collectingDonations(s,a)) return followUpAppealRequest
  if(a?.kind==='pond'&&a.answer>0&&collectingDonations(s,a)) {
    return 'Ihre Spende ist da. Für die Pumpen fehlt noch Geld. Die Karpfen haben leider nur Kleingeld.'
  }
  if(a&&!a.answer) return townCauses[a.kind].request
  if(a&&s.month<a.opened+appealDuration&&m.met!==s.month) {
    return a.answer>0?'Ihr Beitrag ist angekommen. Ich habe ihn auf der Spendenliste verbucht.':
      'Schon wieder eine Lücke auf meiner Liste. Ich merke mir, wer hilft.'
  }
  if(m.action&&s.month===m.met) return {
    caught:'Im Tageblatt steht, ich sei unbestechlich. Hoffentlich liest meine Frau nur die Überschrift.',
    bribe:'Da ist wohl etwas zwischen die Akten gerutscht. Ihre liegt jetzt ganz oben.',
    gift:'Mit Nougat! Die kommen in die Schublade für dringende Angelegenheiten.',
    shelter:'Sie hätten den Dackel sehen sollen. Zum ersten Mal hat er den Lieferwagen ins Tor gewinkt.',
    donate:'Die Feuerwehr bestellt einen längeren Schlauch. Bislang mussten wir das Feuer näher ans Gerätehaus bitten.'
  }[m.action]
  if(m.remaining) return 'Den guten Namen müssen Sie sich wieder verdienen. Ich nehme Sie beim Wort und die Aufsicht nimmt Sie unter die Lupe.'
  if(s.checks.some(c=>problems(s)[c.authority])) return 'Erst die Mängel beheben. Mein Schreibtisch biegt sich schon unter den Wiedervorlagen.'
  if(standing<0) return 'Ihre Akte hat jetzt ein eigenes Regal. Das ist kein Kompliment.'
  if(standing>0) return 'Für Sie nehme ich sogar den guten Stempel. Der mit dem frischen Kissen.'
  return 'Willkommen in Blechstadt. Für einen Kaffee brauchen Sie keine Genehmigung. Für die Kanne schon.'
}

// The final round accepts exactly the shortfall. First-round pond instalments keep their own receipts.
function appealChoices(s,a,gap,location) {
  const extra=a.answer>0
  const favor=a.followUp?followUpFavor:appealFavor
  const reputation=a.followUp?followUpReputation:appealReputation
  const publicity=extra?'':' · Nachfrage · +'+donationPercent+' %'
  const reward='Sympathie · +'+favor+(a.kind==='election'?'':' · Firmenruf · +'+reputation+publicity)
  if(a.followUp) {
    const cover=button('Fehlbetrag übernehmen · '+mark(gap),'appealTopUp:'+a.opened,s.money<gap)
    return '<small>'+followUpAppealLabel+'<br>'+reward+'</small>'+group(cover,location)+
      (s.money<gap?'<small>Geld fehlt</small>':'')
  }
  if(a.answer<0||extra&&a.kind!=='pond') return location
  const {cost}=townCauses[a.kind]
  const ticket=a.opened+(extra?'-'+a.answer:'')
  const offer=button((extra?'Nachspenden':'Spenden')+' · '+mark(cost),'appealGive:'+ticket,s.money<cost)
  const cover=gap>cost?button('Fehlbetrag übernehmen · '+mark(gap),'appealCover:'+ticket,s.money<gap):''
  const decline=extra?'':button('Absagen','appealNo:'+a.opened)
  const terms=extra?'':'<small>'+reward+'<br>Absage oder keine Antwort · Sympathie · −'+appealPenalty(s.mayor)+'</small>'
  return terms+group(offer,decline,cover,location)+(s.money<cost?'<small>Geld fehlt</small>':'')
}

// The list records who received the letter at the time, including directors who later sold their firm.
function appealPanel(s,m,location) {
  const a=m.appeal
  const collecting=collectingDonations(s,a)
  const effects=(m.schoolUntil>s.month?row(townCauses.school.title,'Bis '+dateAt(m.schoolUntil)):'')+
    (m.roadUntil>s.month?row(townCauses.road.title,'Bis '+dateAt(m.roadUntil)):'')+
    (m.pondUntil>s.month&&!collecting&&a?.aeration===undefined?row('Teich gesperrt','Bis '+dateAt(m.pondUntil)):'')
  if(!a) return effects
  const cause=townCauses[a.kind],due=appealDeadline(a)
  const {raised,target,gap}=appealBalance(a)
  const replies=a.replies.map(r=>row(siteAt(s,r.id).owner,r.paid?mark(cause.cost):'Abgesagt')).join('')
  const pond=a.kind==='pond',funded=a.aeration!==undefined
  const director=s.identity?properName(s.identity.directorName):companyLabel(s.identity)
  const contribution=appealContribution(a)
  const own=contribution>0?mark(contribution):a.answer<0?'Abgesagt':funded?'–':'Offen'
  const deadline=collecting?row('Spendenfrist',dateAt(due-1)):''
  const choice=collecting?appealChoices(s,a,gap,location):location
  let status
  if(funded&&m.pondUntil) {
    const percent=Math.floor(100*pondProgress(s))
    status=row('Teichsanierung',percent+' %')+meter(percent)+
      '<small>Die Belüfter laufen. Sobald das Wasser klar ist, darf wieder gebadet werden.</small>'
  } else if(!collecting) status=paragraph(gap?cause.failure:cause.success)
  else if(pond) status='<small>Die Sanierung beginnt, sobald das Spendenziel erreicht ist.</small>'
  else status='<small>Bei Erfolg · '+cause.success+'</small>'
  const progress=pond&&collecting?pondFigure(a):row(cause.title,mark(raised)+' / '+mark(target))+
    (funded?'':meter(100*raised/target))+(collecting&&gap?row('Fehlbetrag',mark(gap)):'')
  return '<div class="town-docket appeal">'+progress+deadline+
    (pond&&contribution>0?row('Dein Beitrag',own):row('Persönlich an',director))+choice+
    status+
    '<details data-fold="appeal"><summary>Antworten der Firmenchefs · '+(a.replies.length+1)+'</summary>'+
    row(director,own)+replies+'</details></div>'+effects
}

// Show the next milestone and the date when support starts to fade.
function hallPanel(s,{level,grade,car,balance,upkeep}) {
  const next=hallGrades[Math.max(2,level+1)],era=directorEra(s)
  const cars=hallGrades.filter(g=>g.car!==undefined)
  const label=car?directorBadge(car,era).name:'Ab '+mark(cars[0].at)
  const warning=upkeep&&balance&&s.month>=upkeep?' wearing':''
  const rate=mark(hallUpkeep)+' im Monat'
  const drain=!balance?'':row(s.month<upkeep?'Rückgang ab '+dateAt(upkeep):'Ohne neue Spende','−'+rate)
  return '<div class="town-docket hall-fund'+warning+'">'+
    row('Rathaus · '+grade.name,mark(balance)+' / '+mark(hallLimit))+meter(100*balance/hallLimit)+
    '<div class="hall-car">'+(car?carPortrait(car,era):'')+
      '<div>'+row('Bürgermeisterwagen',label)+(next?row('Ab '+mark(next.at),next.name):'')+drain+'</div></div>'+
    '<details data-fold="hall"><summary>Wie wächst das Rathaus?</summary>'+
    paragraph('Spenden für Feuerwehr, Tierheim und Sammelaktionen zählen. Nach einem Jahr ohne Spende sinkt der Stand monatlich um 5 M. Auch die Sympathie lässt bis zum neutralen Wert nach.')+
    cars.map(g=>row('Ab '+mark(g.at),directorBadge(directorCars[g.car],era).name)).join('')+
    (grade.mood?row('Laune',(grade.mood>0?'+':'')+grade.mood):'')+'</details></div>'
}

function localDemandRow(s) {
  const until=donationUntil(s)
  return until>s.month?row('Nachfrage durch Spenden','+'+donationPercent+' % · Bis '+dateAt(until-1)):''
}
function mayorPanel(s) {
  const status=townStatus(s),m=s.mayor||newMayor()
  const {standing,mood,deadline,build}=mayorMood(s,status)
  const {risk,fine}=mayorTerms(s)
  const next=nextAudience(m),level=m.shelterLevel||0
  const label=['Verstimmt','Sachlich','Bestens gelaunt'][standing+1]
  const offer=key=>{
    const a=civicActions[key]
    return button(a.name+' · '+mark(a.cost)+'<small>Sympathie · +'+a.favor+'</small>'+
      (a.reputation?'<small>Firmenruf · +'+a.reputation+'</small>':'')+
      (a.donation?'<small>Nachfrage · +'+donationPercent+' %</small>':''),'civic:'+key,!canMeetMayor(s,key))
  }

  // Keep the map link beside the decision while the mayor is collecting for the pond.
  const pond=button('Teich zeigen','pondFocus'),pondAppeal=m.appeal?.kind==='pond'
  const donations=next>s.month?row('Nächste Sprechstunde',dateAt(next)):
    '<div class="visit-contacts">'+offer('donate')+offer('shelter')+'</div>'+
    (s.money<civicActions.shelter.cost?'<small>Geld fehlt</small>':'')
  const privateOffers=next>s.month?'':group(offer('gift'))+
    (m.remaining?'':'<div class="visit-risk">'+offer('bribe')+'<div>'+row('Entdeckungsrisiko',risk+' %')+row('Geldstrafe',mark(fine))+'</div></div>'+
      '<small>Bei Entdeckung leiden Firmenruf und Sympathie. Der Aufsichtsrat erfährt davon.</small>')
  return speech(mayorPortrait(standing,m.successor),mayorName(s),mayorQuote(s,m,standing))+
    appealPanel(s,m,pondAppeal?pond:'')+hallPanel(s,status)+donations+localDemandRow(s)+
    '<div class="town-docket">'+row('Tierheim',level+' / '+shelterProjects.length)+
    (level?row('Ausbau',shelterProjects[level-1]):'')+
    (shelterProjects[level]?row('Nächste Spende',shelterProjects[level]):'<small>Voll ausgebaut.</small>')+
    (shelterStocked(s)?row('Futter reicht bis',dateAt(next-1)):'<div><small>Futter für drei Monate</small></div>')+'</div>'+
    group(button('Rathaus zeigen','townFocus'),button('Tierheim zeigen','shelterFocus'),pondAppeal?'':pond)+
    (m.action==='caught'&&m.met===s.month?'<div class="probation">'+row('Bestechung aufgeflogen',mark(-m.fine))+'</div>':'')+
    '<div class="civic-ratings">'+row('Sympathie',m.favor+' / 100')+meter(m.favor)+
    row('Firmenruf',s.network.reputation+' / 100')+meter(s.network.reputation)+'</div>'+
    '<div class="town-docket">'+row('Laune · '+label,mood+' / 100')+
    row('Neue Auflagen',deadline+' Mon.')+row('Bauzeit für Zweigwerke',build+' Mon.')+
    '<small>'+localOffices.filter(k=>k!=='Wasserbehörde'||year(s)>=1970).join(' · ')+'</small></div>'+
    (m.remaining?'<div class="probation">'+row('Bewährung',recoveryMonths-m.remaining+' / '+recoveryMonths)+
      meter(100*(1-m.remaining/recoveryMonths))+'<small>Monate ohne offene Mängel zählen. Liefere pünktlich. Bis dahin sind nur Spenden möglich.</small></div>':'')+
    privateOffers+rivalReports(s)+inspectionNotes(s,['Rathaus'])+group(link('Prüfbericht','audit'),link('Bauland','district'))
}
function showTown(win) {
  const [u,v]=iso(...townDesk)
  focusLocation(win,u,v-44,1.7,760,765)
}
function focusTownSite(spot,win) {
  const [u,v]=iso(...spot)
  const high=spot===shelterDoor&&state.mayor?.shelterLevel>=3
  focusLocation(win,u,high?v-57:v,2.1,630,high?754:640)
}
function townAction(s,command,arg,win) {
  if(command==='panel'&&arg==='mayor') {
    openPanel('mayor')
    showTown($('#win-mayor'))
  } else if(command==='pondFocus'||command==='shelterFocus') {
    focusTownSite(command==='pondFocus'?bathingPond:shelterDoor,win)
  } else if(command==='appealGive'||command==='appealCover') {
    const [opened,paid=0]=arg.split('-').map(Number)
    answerAppeal(s,opened,command==='appealGive'?'give':'cover',paid)
  } else if(command==='appealTopUp') answerAppeal(s,+arg,'topUp')
  else if(command==='appealNo') answerAppeal(s,+arg,'decline')
  else if(command==='townFocus') showTown(win)
  else if(command==='civic') meetMayor(s,arg)
  else return false
  return true
}
