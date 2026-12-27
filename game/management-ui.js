'use strict'

const mandateModes=['Vollmacht aus','Nur Vorschläge','Delegiert']
let deskUnit=0,deskRole='buying'
const managementSites=s=>[0,...allPlants(s).filter(p=>p.owned).map(p=>p.id)]
function managementLink(id=0) {
  return button('Geschäftsführung','manageSite:'+id)
}

// Contextual suggestions never interrupt play. The offer opens the relevant mandate for inspection.
const routineDescriptions={
  buying:'Bei knappem Vorrat Angebote vergleichen und fehlendes Material bestellen.',
  sales:'Freie Kapazität mit rentablen Folgeaufträgen füllen.',
  technical:'Pressen vor dem Ausfall warten. Über Umbauten entscheidest du.',
  production:'Termine, Pausen und Schichten planen. Einstellungen brauchen eine eigene Freigabe.',
  staff:'Die Produktionsleitung besetzt offene Stellen. Gespräche und Kündigungen bleiben bei dir.',
  director:'Die Werksleitung deckt zuerst den Eigenbedarf und verkauft Überschüsse.'
}

// Keep the free routine visible even when someone is employed. Only the last button opens a new window.
const routineHelp={
  buying:['Du wählst Lieferant, Menge und Zeitpunkt jeder Bestellung selbst.',
    'Bestellt beim gewählten Lieferanten innerhalb deiner Preis- und Budgetgrenzen nach. Kein Gehalt.',
    'Die Einkaufsleitung vergleicht Preise und Lieferzeiten.'],
  sales:['Du wählst die Folgeaufträge selbst. Angenommene Aufträge bleiben bestehen.',
    'Hilde wählt bei freier Linie einen passenden Folgeauftrag. Kein Gehalt.',
    'Die Vertriebsleitung prüft Marge und Lieferpuffer und wählt Folgeaufträge.'],
  technical:['Du veranlasst die Wartung dieser Maschine selbst.',
    'Wartet diese Maschine unter der eingestellten Grenze. Du zahlst nur die Wartung.',
    'Die technische Leitung betreut diese und alle automatisch gewarteten Maschinen.'],
  production:['Du bestimmst den Taktgeber selbst.','Der Engpass gibt den Takt vor. Kein Gehalt.',
    'Die Produktionsleitung plant Schichten und Pausen. Die Taktgeberwahl bleibt separat.']
}
function routineButtonHelp(s,role,action) {
  const person=executive(s,role)
  const salary=person?person[3]:Math.min(...mandates[role].slice(1).map(p=>p[3]))
  if(action==='delegate') {
    const intro=person?'Vorgaben und Vollmacht prüfen.':'Bewerbungen ansehen. Erst die Bestätigung kostet Gehalt.'
    return tr(routineHelp[role][2])+' '+tr(intro)+' '+(person?person[0]+' · ':'')+tr((person?'':'Ab ')+mark(salary)+' / Monat')
  }
  const note=person?' '+tr('Das Gehalt läuft bis zur Abberufung weiter.'):''
  return tr(routineHelp[role][action==='manual'?0:1])+note
}
function modeButton(command,label,current,role) {
  const task=role?' data-routine="'+role+'"':''
  return '<button data-action="'+command+'"'+task+' aria-pressed="'+current+'">'+(current?'✓ ':'')+tr(label)+'</button>'
}

// The same setting keeps its two modes in every window.
const settingModes={
  buyParts:['Teileversorgung','Nur Eigenfertigung','Fehlende zukaufen'],
  sourceLocal:['Materialbezug','Nur Lieferung','Vor Ort zukaufen'],
  railAuto:['Nachbestellung','Manuell','Automatisch'],
  replacement:['Bei Renteneintritt','Stelle frei lassen','Nachbesetzen'],
  wholesale:['Monatsverkauf','Manuell','Automatisch']
}
function settingSwitch(command,enabled,label=settingModes[command][0]) {
  const [,first,second]=settingModes[command]
  return '<div class="setting-switch" role="group" aria-label="'+label+'"><span>'+label+'</span>'+
    '<div class="routine-switch">'+modeButton(command+':0',first,!enabled)+modeButton(command+':1',second,!!enabled)+'</div></div>'
}
function delegateButton(s,role,mode) {
  const label=mode===2?'Delegiert':mode===1?'Nur Vorschläge':'Delegieren …'
  return modeButton('delegate:'+role,label,!!mode)
}
function officeContact(s,role) {
  const person=executive(s,role)
  if(!person) return ''
  return '<div class="lead-contact"><span>'+person[0]+' · '+tr(mark(person[3])+' / Monat')+'</span>'+
    '<button data-action="routineDesk:'+role+'" aria-label="'+tr('Vorgaben und Vollmacht prüfen.')+'">⚙</button></div>'
}
function routineSwitch(s,role,enabled,drive) {
  const mode=drive?careAuthority(s,drive):supervision(s,0,role)
  const automatic={buying:'autoBuy',sales:'autoOrder',technical:'care'}[role]
  return '<div class="routine-switch">'+modeButton('manual:'+role,'Manuell',!mode&&!enabled,role)+
    modeButton(automatic,'Automatik',!mode&&!!enabled,role)+delegateButton(s,role,mode)+'</div>'+officeContact(s,role)
}
function routineOffer(s,role) {
  // The pacemaker and the shift plan are independent. Never make one overwrite the other.
  if(role==='production') return '<div class="lead-contact"><span>Produktionsleitung</span>'+
    delegateButton(s,role,supervision(s,0,role))+'</div>'+officeContact(s,role)
  if(!routineSuggested(s,role)) return ''
  if(role==='buying') {
    if(s.autoBuy) return ''
    return '<div class="treeIntro">'+paragraph(routineHelp.buying[1])+button('Nicht mehr vorschlagen','muteRoutine:buying')+'</div>'
  }
  const director=role==='director'
  const p=director&&plantAt(s,s.routines.takeover.id)
  const person=executive(s,role)
  const wage=director?directorSalary(p):person?.[3]??Math.min(...executiveNames[role].slice(1).map(v=>v[3]))
  const pay=(director||person?'':'Ab ')+mark(wage)+' / Monat'
  const label=director?siteFor(p).name:mandates[managementTeam(role)][0]
  const action=director?'visit:'+p.id:'routineDesk:'+role
  return '<div class="treeIntro">'+paragraph(routineDescriptions[role])+
    group(button(label+' · '+pay,action),button('Nicht mehr vorschlagen','muteRoutine:'+role))+'</div>'
}

function takeoverSummary(s,p,showFirst=true) {
  const t=s.routines?.takeover
  if(!p?.owned||t?.id!==p.id) return ''
  const site=siteFor(p),f=t.first
  const product=site.product===undefined?products[site.material].material:products[site.product].name
  const labels={dispatch:'Nachschub fürs Stammwerk',sales:'Verkauf',production:'Fertigung'}
  const elapsed=s.time-t.at
  return '<div class="treeIntro">'+row('Übernahme · '+site.name,product)+
    row('Eigene Routineentscheidungen',t.before+' → '+t.after)+
    '<small>30 Tage vor und nach der Übernahme</small>'+
    (elapsed<MONTH?' · <small>'+countdown(MONTH-elapsed)+' s</small>':'')+
    (showFirst&&f?row('Erste Entscheidung · '+directorName(site),labels[f.action]+' · '+f.qty+' Stück'):'')+'</div>'
}

// A manual purchase can still use the reserve. Show why the automatic limit differs.
function reorderPanel(s,id) {
  const {cover}=stockForecast(s,id)
  const mode=supervision(s,0,'buying')
  const {price,available,reserve}=reorderLimits(s)
  const issue=reorderIssue(s,id)
  return row('Vorratsdauer · 1×',cover==null?'—':'≈ '+Math.ceil(cover)+' s')+
    (reserve?row('Betriebsreserve',unitMark(reserve))+'<small>Bis zur nächsten Zahlung für Löhne, Energie und Wartung zurückgelegt.</small>':'')+
    (mode?'':row('Zahlungsgrenze',unitMark(available))+
      row('Preisgrenze',Number.isFinite(price)?unitMark(price):'—')+
      (issue?'<b class="loss">'+issue+'</b>':''))+
    routineSwitch(s,'buying',s.autoBuy)+group(button('Vorgaben','routineDesk:limits'),link('Lager','storage'))+routineOffer(s,'buying')
}

function maintenanceControls(s,drive) {
  const mode=careAuthority(s,drive),active=careEnabled(s,drive)
  const threshold=serviceThreshold(s,drive)
  const issue=active&&serviceMachine(s,drive)?.health<threshold?
    serviceIssue(s,drive)||(mode===2?limitIssue(s,0,{cost:SERVICE_COST}):''):''
  return row('Wartung',mark(SERVICE_COST))+row('Dauer · 1×',serviceTimeLabel(s,drive))+
    (wearFactor(s,drive)<1?row('Vorbeugende Wartung','−80 % · '+tr('Verschleiß')):'')+routineSwitch(s,'technical',active,drive)+
    (active?row('Automatisch warten unter',choices([10,20,40],threshold,'threshold',' %')):'')+
    (issue?paragraph(issue):'')
}

function officerPortrait(role,index) {
  const [name,look,years,wage,story]=executiveNames[role][index]
  const art='<img class="manager" src="'+portrait(look,look)+'" alt="">'
  const title=name+' · '+tr(mark(wage)+' / Monat')+'<small class="lead-years">'+tr(years+' Jahre Erfahrung')+'</small>'
  return speech(art,title,story)
}
function officerCard(s,role,index) {
  const current=s.management?.team[role]===index
  return '<div class="siteLine" style="border-color:'+(current?'#159f88':'#d99b42')+'">'+
    officerPortrait(role,index)+button(current?'Abberufen':'Vorgaben prüfen ›','officer:'+role+'-'+(current?0:index))+'</div>'
}

function policyValue(key,value) {
  if(key==='stock') return value+' Stück'
  if(key==='lead') return value+' Monate'
  return key==='margin'?value+' %':mark(value)
}

function limitPanel(s,id) {
  const policy=managementPolicy(s,id)
  const settings=id===-1?s.management?.policy:s.management?.units[id]?.policy
  return '<div class="share-sheet"><b>'+(id===-1?'Konzernvorgaben':siteAt(s,id).name)+'</b>'+
    Object.entries(policySteps).map(([key,steps])=>{
      const value=policy[key],n=steps.indexOf(value),arg=key+(id===-1?'-all':'')
      return '<div class="policy-line"><span>'+steps[0]+'</span>'+
        button('−','limitDown:'+arg,n<=1)+'<b>'+policyValue(key,value)+'</b>'+
        button('+','limitUp:'+arg,n===steps.length-1)+button('↺','limitReset:'+arg,!Object.hasOwn(settings||{},key))+'</div>'
    }).join('')+'</div>'
}

function policyCopies(s,to,ids) {
  if(ids.length<2) return ''
  const unit=s.management?.units[to]
  return '<details data-fold="limits-'+to+'"><summary>Vorgaben übernehmen</summary>'+
    paragraph('Eigene Werte und Vollmachten bleiben erhalten.')+
    ids.filter(id=>id!==to).map(id=>{
      const policy=managementPolicy(s,id)
      const fields=Object.entries(policySteps).filter(([key])=>!Object.hasOwn(unit?.policy||{},key))
      const terms=fields.map(([key,[label]])=>label+' · '+policyValue(key,policy[key])).join('<br>')
      return '<div class="siteLine"><small>'+terms+'</small>'+
        group(button('Vorgaben übernehmen · '+siteAt(s,id).name,'copyLimits:'+id+'-'+to,!terms))+'</div>'
    }).join('')+
    (unit?.template?button('Konzernvorgaben','clearTemplate:'+to):'')+'</details>'
}

function proposalText(s,q) {
  const {action,product,qty,at,cost}=q
  const item=product===undefined?'':products[product][['buy','restock','raw'].includes(action)?'material':'name']
  const actionText=action==='service'?(q.line?'Linie '+at:q.asset?buildables[proposedDrive(s,q).type][0]:s.presses[at].name)+' · '+countdown(serviceDuration(deviceActive(s,'spares')))+' s':
    action==='recruit'?jobs[q.trade]+' · '+s.applicants.find(w=>w.serial===at).name:
    action==='advert'?jobs[q.trade]:
    action==='expand'?'+'+qty+' / Monat · '+countdown(16)+' s':
    action==='hours'?qty+' h':qty?qty+' Stück':''
  const value=q.margin!=null?unitMark(q.rate)+' · '+Math.floor(q.margin)+' %':
    q.wage||action==='hours'&&cost?'+'+unitMark(cost)+' / Monat':cost?unitMark(cost):''
  const vendor=q.vendor==null?'':vendors[q.vendor]+' · '+unitMark(q.price)
  return [decisionLabels[action],item,actionText,vendor,value].filter(Boolean).join(' · ')
}

function executiveDecision(s,q) {
  if(!q) return ''
  const {action,id,role,issue}=q
  const buttons={fence:link('Arbeitsschutz','safety'),air:link('Hafen & Umwelt','water'),spares:button('Ersatzteillager','construct:spares')}
  const approve=buttons[action]||button('Einmal freigeben','authorize:'+decisionKey(q),q.cost>s.money)
  const rule=managementPolicy(s,id)
  const comparison=issue==='Preisgrenze'?unitMark(q.price)+' > '+unitMark(rule.price):
    issue==='Lohn je Neubesetzung'?unitMark(q.wage)+' > '+mark(rule.wage):
    issue==='Mindestmarge'?Math.floor(q.margin)+' % < '+rule.margin+' %':
    issue==='Monatsbudget'?unitMark(policyRemaining(s,id)):unitMark(s.money)
  const info=issue?row('<span class="loss">'+issue+'</span>',comparison):''
  const detail=action==='service'?'Wartung vor dem Ausfall.':action==='fence'?'Drei Zaunfelder trennen Menschen und Stapler.':
    action==='spares'?'Wartung · '+countdown(6)+' s → '+countdown(3.5)+' s':
    role==='production'?'Weniger Wartezeit am Engpass.':role==='sales'?'Lieferzusagen haben Vorrang.':
    role==='buying'?'Ohne Nachschub droht Stillstand.':q.why
  return '<div class="treeIntro"><b>'+siteAt(s,id).name+' · '+executiveNames[role][0]+'</b>'+
    paragraph(proposalText(s,q))+info+'<small>'+[q.why,detail].filter((v,i,a)=>a.indexOf(v)===i).join(' · ')+'</small>'+
    group(approve,button('Vorgaben','manageLimits:'+id))+'</div>'
}

// Only a decision beyond a limit needs a separate alert. Ordinary activity goes into one report.
function executiveExceptions(s) {
  const list=[]
  if(!s.management) return list
  for(const [key,unit] of Object.entries(s.management.units)) {
    for(const role of Object.keys(unit.modes)) {
      if(unit.modes[role]!==2) continue
      const q=executiveProposal(s,+key,role)
      if(q?.issue&&!q.advice) list.push(q)
    }
  }

  // A stopped main line comes before a supplier's next batch or a missed sales margin.
  const rank=q=>q.action==='service'&&serviceMachine(s,proposedDrive(s,q)).health<=0?0:
    !q.id&&q.action==='buy'&&!s.stock[q.product]||q.role==='staff'?1:q.role==='sales'?4:q.id?3:2
  return list.sort((a,b)=>rank(a)-rank(b)||a.id-b.id)
}

function executiveReport(s) {
  const blocked=executiveExceptions(s)
  const reports=s.management?.reports||[]
  const month=reports.filter(r=>r.month===s.month)
  const count=month.reduce((n,r)=>n+r.count,0)
  const total=month.reduce((n,r)=>n+r.amount,0)
  const takeover=s.routines?.takeover
  return blocked.map(q=>executiveDecision(s,q)).join('')+
    (takeover?takeoverSummary(s,plantAt(s,takeover.id)):'')+
    (count?row('Diesen Monat · '+count+' ×',profitLabel(total)):'')+
    (reports.length?reports.slice(0,20).map(r=>{
      const [person]=executiveNames[r.role][r.index]
      return '<div class="siteLine" style="border-color:#268a83"><b>'+siteAt(s,r.id).name+' · '+person+'</b>'+
        row(dateAt(r.month),decisionLabels[r.action]+(r.qty?' · '+r.qty:''))+
        row(jobs[r.trade]||executiveNames[r.role][0],r.wage?unitMark(r.wage)+' / Monat':profitLabel(r.amount))+
        (r.why?'<small>'+r.why+' · '+r.count+' ×</small>':'')+'</div>'
    }).join(''):paragraph('Noch keine Entscheidungen.'))
}

// Draft limits are inherited until explicitly changed. Keep other roles' settings untouched on signature.
function appointmentReview(s,draft,keys) {
  const {id,role,index,limits,advice}=draft
  const current=executive(s,role)
  const quote=!current&&role==='buying'?buyerQuotes(s)[index-1]:null
  const policy={...managementPolicy(s,id),...limits}
  const fields=['budget',...keys].map(key=>{
    const steps=policySteps[key],value=policy[key],n=steps.indexOf(value)
    return '<div class="policy-line"><span>'+steps[0]+'</span>'+
      button('−','draftDown:'+key,n<=1)+'<b>'+policyValue(key,value)+'</b>'+
      button('+','draftUp:'+key,n===steps.length-1)+'</div>'
  }).join('')
  const confirm=advice?'Einstellen & beraten lassen':'Einstellen & delegieren'
  return '<div class="lead-review">'+officerPortrait(role,index)+
    (current?'<p class="loss">'+current[0]+' · '+tr('Wird konzernweit abgelöst.')+'</p>':'')+
    paragraph(routineDescriptions[role])+
    (quote?.left<0?row('Erst die Lohnreserve sichern.','<span class="loss">'+tr('Fehlbetrag')+' · '+unitMark(-quote.left)+'</span>'):'')+
    '<b>'+tr('Vorgaben')+' · '+siteAt(s,id).name+'</b>'+fields+
    '<button data-action="draftAdvice" aria-pressed="'+advice+'">'+(advice?'✓ ':'')+tr('Nur Vorschläge')+'</button>'+
    (advice?paragraph('Du bestätigst jede Entscheidung. Die Automatik pausiert.'):'')+
    group(button('Bewerbungen ansehen','cancelAppointment'),button(confirm,'hireDelegate'))+'</div>'
}
function performancePanel(s,team) {
  const result=s.management.results?.[team]
  const start='<details data-fold="lead-'+team+'"><summary>Leistungsbilanz</summary>'
  if(!result) return start+paragraph('Noch keine Entscheidungen.')+'</details>'
  return start+row('Entscheidungen',result.count)+row('Gezahltes Gehalt',unitMark(result.paid))+
    (result.compared?row('Preisvorteil zum gewählten Lieferanten',profitLabel(result.difference))+
      row('Nach Gehalt',profitLabel(result.difference-result.paid))+
      '<small>'+tr('Gleiche Menge zum Bestellzeitpunkt. Lieferzeiten sind nicht eingerechnet.')+'</small>':'')+'</details>'
}

function managementPanel(s,win) {
  const ids=managementSites(s)
  if(!ids.includes(deskUnit)) deskUnit=0
  if(deskUnit&&deskRole==='staff') deskRole='production'
  const source=win?.decisionSource
  const back=source?.isConnected?(source.dataset.kind==='market'?'Einkauf':titles[source.dataset.kind]):s.visit?'Geschäftsbesuch':''
  const resume=back?button('← '+back,'resumeDesk'):''
  const tabs=resume+group(...Object.entries(deskUnit?mandates:executiveNames).map(([role,[name]])=>button(name,'manageTab:'+role,role===deskRole)),
    button('Vorgaben','manageTab:limits',deskRole==='limits'),button('Werksbericht','manageTab:report',deskRole==='report'))
  if(deskRole==='report') return tabs+executiveReport(s)
  const select=group(...ids.map(id=>button(siteAt(s,id).name,'manageSite:'+id,id===deskUnit)))
  if(deskRole==='limits') return tabs+select+limitPanel(s,deskUnit)+policyCopies(s,deskUnit,ids)+limitPanel(s,-1)
  const team=managementTeam(deskRole)
  const active=executive(s,team)
  const policy=managementPolicy(s,deskUnit)
  const limits={buying:['price','stock'],sales:['margin','lead'],staff:['wage'],production:['stock','lead'],technical:[]}[deskRole]
  const draft=win?.appointment
  if(draft&&draft.role===deskRole&&draft.id===deskUnit) return appointmentReview(s,draft,limits)
  const head=win?.leadFocus?'<div class="lead-contact">'+resume+'<b>'+executiveNames[deskRole][0]+'</b></div>':tabs+select
  const overview=win?.leadFocus?managementLink():''
  const terms=deskRole==='technical'&&!deskUnit?'Wartung · '+mark(SERVICE_COST)+' · '+countdown(serviceDuration(deviceActive(s,'spares')))+' s':
    limits.map(key=>policySteps[key][0]+' · '+policyValue(key,policy[key])).join(' · ')
  const scope=deskUnit?{production:'Lagerziel',buying:'Vor Ort zukaufen',sales:'Überschüsse verkaufen',technical:'Ausbau · Vorschläge'}[deskRole]:
    routineDescriptions[deskRole]
  const mode=win?.careTarget?careAuthority(s,win.careTarget):supervision(s,deskUnit,deskRole)
  if(!active) return head+paragraph(scope)+
    (team==='buying'&&buyerShortfall(s)?paragraph('Erst die Lohnreserve sichern.'):'')+
    officerCard(s,team,1)+officerCard(s,team,2)+
    group(button('Vorgaben','manageLimits:'+deskUnit),overview)
  const order=group(...mandateModes.map((label,i)=>'<button data-action="mandate:'+i+'" aria-pressed="'+(mode===i)+'">'+
    (mode===i?'✓ ':'')+tr(label)+'</button>'))+
    (mode===1?paragraph('Du bestätigst jede Entscheidung. Die Automatik pausiert.'):
      mode===0?paragraph('Das Gehalt läuft bis zur Abberufung weiter.'):'')+
    performancePanel(s,team)+executiveDecision(s,executiveProposal(s,deskUnit,deskRole))
  return head+paragraph(scope)+row('Monatsbudget',mark(policyRemaining(s,deskUnit))+' / '+mark(policy.budget))+
    '<small>'+terms+'</small>'+group(button('Vorgaben','manageLimits:'+deskUnit),overview)+
    row(active[0],mark(active[3])+' / Monat')+
    order+(deskRole==='staff'&&readingPost.has(s)?paragraph('Während du Bewerbungen liest, wartet die Leitung.'):'')+
    paragraph('Über Kosten außerhalb der Vorgaben entscheidest du.')+
    '<details data-fold="replace-'+team+'"><summary>Besetzung ändern</summary>'+
    officerCard(s,team,1)+officerCard(s,team,2)+'</details>'
}

function managementAction(s,command,arg,win) {
  if(['manageTab','manageSite','manageLimits'].includes(command)) {
    delete win.appointment
    delete win.careTarget
    delete win.leadFocus
  }
  switch(command) {
    case 'muteRoutine':
      if(routineSuggested(s,arg)) s.routines.declined.push(arg)
      break
    case 'delegate':
    case 'routineDesk':
      if(Object.hasOwn(executiveNames,arg)||arg==='limits') {
        deskRole=arg
        deskUnit=0
        openPanel('management',arg==='limits'?undefined:'lead')
        const desk=$('#win-management')
        if(desk) desk.querySelector('.content').scrollTop=0
      }
      break
    case 'copyLimits': {
      const [from,to]=arg.split('-').map(Number)
      if(to===deskUnit) copyLimits(s,from,to)
      break
    }
    case 'clearTemplate':
      if(+arg===deskUnit&&siteOwned(s,deskUnit)) delete managementUnit(s,deskUnit).template
      break
    case 'manageSite':
      if(!siteOwned(s,+arg)) return true
      deskUnit=+arg
      if(deskRole==='report') deskRole='buying'
      openPanel('management')
      break
    case 'manageLimits':
      deskRole='limits'
      deskUnit=+arg
      win.querySelector('.content').scrollTop=0
      break
    case 'manageTab':
      if(Object.hasOwn(executiveNames,arg)||['limits','report'].includes(arg)) deskRole=arg
      win.querySelector('.content').scrollTop=0
      break
    case 'officer': {
      const [team,index]=arg.split('-')
      if(team!==managementTeam(deskRole)) break
      if(+index===0) appointExecutive(s,deskUnit,team,0)
      else win.appointment={id:deskUnit,role:deskRole,index:+index,incumbent:s.management?.team[team],limits:{},advice:false}
      win.querySelector('.content').scrollTop=0
      break
    }
    case 'draftDown':case 'draftUp': {
      const draft=win.appointment,steps=policySteps[arg]
      if(!draft||!Array.isArray(steps)) break
      const value=draft.limits[arg]??managementPolicy(s,draft.id)[arg]
      const n=steps.indexOf(value)+(command==='draftUp'?1:-1)
      if(n>0&&n<steps.length) draft.limits[arg]=steps[n]
      break
    }
    case 'draftAdvice':
      if(win.appointment) win.appointment.advice=!win.appointment.advice
      break
    case 'hireDelegate':
      if(!signAppointment(s,deskUnit,deskRole,win.appointment,win.careTarget)) break
      delete win.appointment
      win.querySelector('.content').scrollTop=0
      break
    case 'cancelAppointment':
      delete win.appointment
      win.querySelector('.content').scrollTop=0
      break
    case 'mandate':
      if(win.careTarget&&!+arg) win.careTarget.careLead=false
      else if(setMandate(s,deskUnit,deskRole,+arg)&&win.careTarget) win.careTarget.careLead=true
      break
    case 'limitReset':case 'limitDown':case 'limitUp': {
      const [key,scope]=arg.split('-')
      changeLimit(s,scope==='all'?-1:deskUnit,key,command==='limitReset'?0:command==='limitUp'?1:-1)
      break
    }
    case 'authorize': {
      const [role,key]=arg.split('-')
      const q=executiveProposal(s,+key,role)
      if(q&&decisionKey(q)===arg) commitProposal(s,q,true)
      break
    }
    default:return false
  }
  return true
}
