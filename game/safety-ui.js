'use strict'

function courseButtons(s,w) {
  const buttons=[]
  for(const [kind,{name,cost,days}] of Object.entries(courses)) {
    const eligible=courseCandidates(s,kind,w?.serial)
    if(!eligible.length) continue
    const price=cost*eligible.length
    const target=w?'':kind==='induction'?' · '+eligible.length:' · '+eligible[0].name
    buttons.push(button(name+target+' · '+days+' Tage · '+mark(price),'drill:'+kind,!!s.drill||s.money<price))
  }
  const drill=s.drill
  const progress=drill&&(!w||drill.serials.includes(w.serial))?
    row(courses[drill.kind].name,'noch '+countdown(drill.until-s.time)+' s')+meter(100*(1-(drill.until-s.time)/courses[drill.kind].days)):''
  return progress+(buttons.length?group(...buttons):'')
}
function workerSafety(s,w) {
  const qualifications=Object.keys(courses).filter(k=>w[k]).map(k=>courses[k].name)
  return '<hr>'+link('Arbeitsschutz','safety')+qualifications.map(name=>paragraph('✓ '+name)).join('')+courseButtons(s,w)
}

function accidentReport(s,event) {
  const {kind,start,helper,kit,aed,absence}=event
  const active=s.incident?.victim===event.victim&&s.incident.start===start
  const aided=[helper&&properName(helper),kit&&'Verbandskasten',aed&&'Defibrillator'].filter(Boolean)
  const status=active?'Stillstand · noch '+countdown(event.until-s.time)+' s':dateAt(Math.floor(start/MONTH))
  const help=event.ambulance?'Rettungsdienst · '+(s.rescue?'Im Einsatz':'Abgeschlossen'):''
  return '<section class="finding'+(active?' urgent':'')+'">'+
    '<div class="finding-head"><strong>'+kind+'</strong>'+button('Auf der Karte zeigen','accidentSite')+'</div>'+
    row(properName(event.name),status)+paragraph(injuries[kind].story)+
    (help?paragraph(help):'')+(aided.length?paragraph('✓ '+aided.join(' · ')):row('Erste Hilfe','—'))+
    (absence?row('Krankgeschrieben',absence===1?'1 Monat':absence+' Monate'):'')+
    (active?button('Halle freigeben · '+mark(event.cost),'releaseFloor',s.money<event.cost):'')+'</section>'
}
function crossingReview(s) {
  const r=s.lastCrossingCheck
  if(!r) return ''
  const count=t=>t.hits+' / '+t.traffic
  return row('Begegnungen pro Durchfahrt',dateAt(r.month))+row('Stapler · '+r.x+', '+r.y,count(r.before)+' → '+count(r.after))
}

function safetyPanel(s) {
  const staff=s.workers.filter(fitForDuty)
  const qualified=kind=>staff.filter(w=>w[kind]).length
  const risk=safetyRisk(s,staff)
  const gear=rescueGear.filter(type=>listedForConstruction(s,type))
  const fire=s.incident?.kind==='Feuer'?s.incident:null
  const protection=fire&&[fire.expert&&'Brandschutzfachkraft',fire.extinguisher&&'Feuerlöscher'].filter(Boolean)
  const brigade=s.brigade?(brigadeAvailable(s)?'Bereit':'Schichtfrei'):'—'
  return (fire?'<section class="finding urgent">'+row('Feuer',fire.brigade?'Werkfeuerwehr im Einsatz':'Stadtfeuerwehr')+
      (protection.length?paragraph('✓ '+protection.join(' · ')):'')+
      button('Soforthilfe · '+mark(fire.cost),'repair',s.money<fire.cost)+'</section>':
    s.lastAccident?accidentReport(s,s.lastAccident):'')+
    crossingReview(s)+row('Unfallrisiko',risk>1.3?'Erhöht':risk<.7?'Gering':'Normal')+
    paragraph('Lange Schichten, Hitze, Abgase und verschlissene Pressen erhöhen das Risiko.')+
    group(link('Schicht & Pausen','shift'),link('Betriebsansichten','overlays'))+
    '<section class="finding">'+row('Sicherheitsunterweisung',qualified('induction')+' / '+staff.length)+
      row('Ersthelfer im Dienst',qualified('firstAid'))+row('Brandschutzfachkraft',qualified('fireSafety'))+
      courseButtons(s)+'</section>'+
    '<section class="finding"><div class="brigade-head"><canvas width="128" height="128"></canvas><div>'+
      row('Werkfeuerwehr',brigade)+paragraph('Mit einer Brandschutzfachkraft im Dienst löscht die Werkfeuerwehr sofort.')+'</div></div>'+
      button((s.brigade?'Bereitschaft beenden':'Bereitschaft starten')+' · '+mark(brigadeFee)+' / Monat','brigade',!s.brigade&&!brigadeAvailable(s))+'</section>'+
    '<section class="finding">'+fenceAdvice(s)+'</section>'+
    paragraph('Blau zeigt die Reichweite. Kurze Fußwege beschleunigen die Hilfe.')+
    '<div class="build-list">'+gear.map(type=>buildOption(s,type)).join('')+'</div>'
}

// Paint coverage on the floor, underneath people and equipment.
function drawSafetyRange(s,x,y) {
  const m=mapOf(s),covers=coverageField(m,x,y)
  for(const [i,j] of m.spots) {
    if(!covers(cell(i,j))) continue
    tile(i+.045,j+.045,.035,.91,.91,'#61ccff82','#087d9a',1)
  }
}
