'use strict'

// Bruno's eyebrows, moustache and mouth move together. The medal carries Blechstadt's gear.
function mayorPortrait(standing) {
  const lip=standing*4
  return `<svg class="official" viewBox="0 0 96 108" aria-hidden="true" fill="#ffc48c" stroke="#1b3042" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#284664" d="M1 111Q2 85 17 81L37 74H58L81 82Q93 86 96 111Z"/>
    <path fill="#fff4dd" d="M28 75L48 105L67 75Z"/>
    <path fill="#b53d2b" d="M34 79L48 83L62 79V92L48 88L34 92Z"/>
    <path stroke="#ecad25" stroke-width="4" stroke-dasharray="2 4" fill="none" d="M20 81Q49 119 76 81"/>
    <circle cx="48" cy="99" r="8" fill="#ffb616"/><circle cx="48" cy="99" r="4" fill="#fff4bb"/>
    <path fill="#dbd0b6" d="M18 45Q7 30 20 24Q22 15 34 15Q30 9 40 4Q51 2 62 8Q79 10 77 25Q88 32 77 46Z"/>
    <path d="M22 40Q12 32 12 45T21 55Q17 74 40 78Q48 84 57 78Q78 77 75 55Q85 54 83 43Q82 35 74 41L67 26Q47 27 37 19L25 29Z"/>
    <path d="M21 25Q27 14 42 13M37 9Q48 12 60 17M68 13Q75 16 73 22" fill="none" stroke="#fff9de" stroke-width="3"/>
    <g fill="#ee8769" stroke="none"><ellipse cx="27" cy="55" rx="8" ry="5"/><ellipse cx="68" cy="55" rx="8" ry="5"/></g>
    <path fill="#fff8d7" d="M21 40H42V46Q41 55 25 51ZM54 40H75L72 50Q54 56 54 45Z"/>
    <path d="M42 43H54M23 41L17 39M74 42L79 39M34 42V45M62 42V45" stroke-width="3"/>
    <path d="M24 35L39 ${34-lip}M57 ${34-lip}L71 35" stroke-width="4"/>
    <path fill="#fff1d2" d="M48 54Q40 50 32 58L22 60Q29 ${75-lip} 48 62Q68 ${75-lip} 75 59Q68 62 60 54Z"/>
    <path fill="#ef9768" d="M44 43Q40 47 39 52Q40 60 53 57Q61 55 52 47"/>
    <path fill="none" stroke-width="2.8" d="M40 69Q48 ${69+lip*1.6} 56 69"/>
  </svg>`
}

function mayorQuote(s,m,standing) {
  if(m.action&&s.month===m.met) return {
    caught:'Im Tageblatt steht, ich sei unbestechlich. Hoffentlich liest meine Frau nur die Überschrift.',
    bribe:'Da ist wohl etwas zwischen die Akten gerutscht. Ihre liegt jetzt ganz oben.',
    gift:'Mit Nougat! Die kommen in die Schublade für dringende Angelegenheiten.',
    donate:'Die Feuerwehr bestellt einen längeren Schlauch. Bislang mussten wir das Feuer näher ans Gerätehaus bitten.'
  }[m.action]
  if(m.remaining) return 'Den guten Namen müssen Sie sich wieder verdienen. Ich nehme Sie beim Wort und die Aufsicht nimmt Sie unter die Lupe.'
  if(s.checks.some(c=>problems(s)[c.authority])) return 'Erst die Mängel beheben. Mein Schreibtisch biegt sich schon unter den Wiedervorlagen.'
  if(standing<0) return 'Ihre Akte hat jetzt ein eigenes Regal. Das ist kein Kompliment.'
  if(standing>0) return 'Für Sie nehme ich sogar den guten Stempel. Der mit dem frischen Kissen.'
  return 'Willkommen in Blechstadt. Für einen Kaffee brauchen Sie keine Genehmigung. Für die Kanne schon.'
}
function mayorPanel(s) {
  const m=s.mayor||newMayor(),{standing,mood,deadline,build}=mayorMood(s)
  const {risk,fine}=mayorTerms(s)
  const next=nextAudience(m)
  const label=['Verstimmt','Sachlich','Bestens gelaunt'][standing+1]
  const offer=key=>{
    const a=civicActions[key]
    return button(a.name+' · '+mark(a.cost)+'<small>Sympathie · +'+a.favor+'</small>'+
      (a.reputation?'<small>Firmenruf · +'+a.reputation+'</small>':''),'civic:'+key,!canMeetMayor(s,key))
  }
  const hearing=next>s.month?row('Nächste Sprechstunde',dateAt(next)):
    '<div class="visit-contacts">'+offer('gift')+offer('donate')+'</div>'+
    (m.remaining?'':'<div class="visit-risk">'+offer('bribe')+'<div>'+row('Entdeckungsrisiko',risk+' %')+row('Geldstrafe',mark(fine))+'</div></div>'+
      '<small>Bei Entdeckung leiden Firmenruf und Sympathie. Der Aufsichtsrat erfährt davon.</small>')
  return speech(mayorPortrait(standing),'Bürgermeister Bruno Stempel',mayorQuote(s,m,standing))+
    (m.action==='caught'&&m.met===s.month?'<div class="probation">'+row('Bestechung aufgeflogen',mark(-m.fine))+'</div>':'')+
    '<div class="civic-ratings">'+row('Sympathie',m.favor+' / 100')+meter(m.favor)+
    row('Firmenruf',s.network.reputation+' / 100')+meter(s.network.reputation)+'</div>'+
    '<div class="town-docket">'+row('Laune · '+label,mood+' / 100')+
    row('Neue Auflagen',deadline+' Mon.')+row('Bauzeit für Zweigwerke',build+' Mon.')+
    '<small>'+localOffices.filter(k=>k!=='Wasserbehörde'||year(s)>=1970).join(' · ')+'</small></div>'+
    (m.remaining?'<div class="probation">'+row('Bewährung',recoveryMonths-m.remaining+' / '+recoveryMonths)+
      meter(100*(1-m.remaining/recoveryMonths))+'<small>Monate ohne offene Mängel zählen. Liefere pünktlich. Bis dahin sind nur Spenden möglich.</small></div>':'')+
    hearing+group(link('Prüfbericht','audit'),link('Bauland','district'),button('Rathaus zeigen','townFocus'))
}
function showTown() {
  following=null
  const [u,v]=iso(...townDesk)
  const zoom=Math.min(1.7,camera.height/(baseScale()*765),camera.width/(baseScale()*760))
  Object.assign(camera,{u:u+(camera.width>760?143:0),v:v-44,zoom})
  sceneDirty=true
}
function townAction(s,command,arg,win) {
  if(command==='panel'&&arg==='mayor') {
    win.remove()
    showTown()
    openPanel('mayor')
  } else if(command==='townFocus') {
    showTown()
    win.remove()
  } else if(command==='civic') meetMayor(s,arg)
  else return false
  return true
}
