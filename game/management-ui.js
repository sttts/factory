'use strict'

const mandateModes=['Selbst entscheiden','Vorschläge','In Grenzen ausführen']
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
function routineOffer(s,role) {
  if(!routineSuggested(s,role)) return ''
  const director=role==='director'
  const p=director&&plantAt(s,s.routines.takeover.id)
  const team=role==='staff'?'production':role
  const wage=director?directorSalary(p):executive(s,team)?.[3]??Math.min(mandates[team][1][3],mandates[team][2][3])
  const pay=(director||executive(s,team)?'':'Ab ')+mark(wage)+' / Monat'
  const label=director?siteFor(p).name:executiveNames[role][0]
  const count=director?'Übernahme':role==='buying'?'':s.routines.counts[role]+' × · Selbst entschieden'
  const action=director?'visit:'+p.id:'routineDesk:'+role
  if(role==='buying'&&!buyerQuotes(s).some(q=>q.left>=0)) {
    return paragraph('Erst die Lohnreserve sichern.')+group(link('Angebote vergleichen','order'),link('Kassenbuch','account'))
  }
  return '<div class="treeIntro">'+(count?'<small>'+count+'</small>':'')+paragraph(routineDescriptions[role])+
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
  const toggle=button((s.autoBuy?'✓ ':'')+'Einkaufsautomatik','autoBuy')
  const controls=mode?button('Einkaufsleitung · '+mandateModes[mode],'routineDesk:buying'):
    toggle+button('Vorgaben','routineDesk:limits')
  return row('Vorratsdauer · 1×',cover==null?'—':'≈ '+Math.ceil(cover)+' s')+
    (reserve?row('Betriebsreserve',unitMark(reserve))+'<small>Bis zur nächsten Zahlung für Löhne, Energie und Wartung zurückgelegt.</small>':'')+
    (mode?'':row('Zahlungsgrenze',unitMark(available))+
      row('Preisgrenze',Number.isFinite(price)?unitMark(price):'—')+
      (issue?'<b class="loss">'+issue+'</b>':''))+
    group(controls,link('Lager','storage'))+routineOffer(s,'buying')
}

function maintenanceControls(s,drive) {
  const mode=supervision(s,0,'technical'),active=drive.auto!==false
  const threshold=serviceThreshold(s,drive)
  const issue=active&&serviceMachine(s,drive)?.health<threshold?
    serviceIssue(s,drive)||(mode===2?limitIssue(s,0,{cost:SERVICE_COST}):''):''
  return row('Wartung · '+mark(SERVICE_COST),button((active?'✓ ':'')+'Automatik','care'))+
    (active?row('Automatisch warten unter',choices([10,20,40],threshold,'threshold',' %')):'')+
    (mode?button('Technische Direktion · '+mandateModes[mode]+(active?' · '+threshold+' %':''),'routineDesk:technical'):'')+
    (issue?paragraph(issue):'')+routineOffer(s,'technical')
}

function officerCard(s,role,index) {
  const [name,look,years,wage,story]=mandates[role][index]
  const current=s.management?.team[role]===index
  const portraitArt='<img class="manager" src="'+portrait(look,look)+'" alt="">'
  const title=name+' · '+years+' Jahre · '+mark(wage)+' / Monat'
  return '<div class="siteLine" style="border-color:'+(current?'#159f88':'#d99b42')+'">'+
    speech(portraitArt,title,story)+
    button(current?'Abberufen':'Einstellen','officer:'+role+'-'+(current?0:index))+'</div>'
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

function managementPanel(s,win) {
  const ids=managementSites(s)
  if(!ids.includes(deskUnit)) deskUnit=0
  if(deskUnit&&deskRole==='staff') deskRole='production'
  const source=win?.decisionSource
  const back=source?.isConnected?titles[source.dataset.kind]:s.visit?'Geschäftsbesuch':''
  const tabs=(back?button('← '+back,'resumeDesk'):'')+group(...Object.entries(deskUnit?mandates:executiveNames).map(([role,[name]])=>button(name,'manageTab:'+role,role===deskRole)),
    button('Vorgaben','manageTab:limits',deskRole==='limits'),button('Werksbericht','manageTab:report',deskRole==='report'))
  if(deskRole==='report') return tabs+executiveReport(s)
  const select=group(...ids.map(id=>button(siteAt(s,id).name,'manageSite:'+id,id===deskUnit)))
  const head=tabs+select
  if(deskRole==='limits') return head+limitPanel(s,deskUnit)+policyCopies(s,deskUnit,ids)+limitPanel(s,-1)
  const team=deskRole==='staff'?'production':deskRole
  const active=executive(s,team)
  const policy=managementPolicy(s,deskUnit)
  const limits={buying:['price','stock'],sales:['margin','lead'],staff:['wage'],production:['stock','lead'],technical:[]}[deskRole]
  const terms=deskRole==='technical'&&!deskUnit?'Wartung · '+mark(SERVICE_COST)+' · '+countdown(serviceDuration(deviceActive(s,'spares')))+' s':
    limits.map(key=>policySteps[key][0]+' · '+policyValue(key,policy[key])).join(' · ')
  const scope=deskUnit?{production:'Lagerziel',buying:'Vor Ort zukaufen',sales:'Überschüsse verkaufen',technical:'Ausbau · Vorschläge'}[deskRole]:
    routineDescriptions[deskRole]
  const mode=supervision(s,deskUnit,deskRole)
  const order=active?group(...mandateModes.map((label,i)=>button(label,'mandate:'+i,mode===i)))+
    executiveDecision(s,executiveProposal(s,deskUnit,deskRole)):''
  return head+paragraph(scope)+row('Monatsbudget',mark(policyRemaining(s,deskUnit))+' / '+mark(policy.budget))+
    '<small>'+terms+'</small>'+group(button('Vorgaben','manageLimits:'+deskUnit))+
    (active?row(active[0],mark(active[3])+' / Monat'):'')+
    order+(deskRole==='staff'&&readingPost.has(s)?paragraph('Während du Bewerbungen liest, wartet die Leitung.'):'')+
    paragraph('Über Kosten außerhalb der Vorgaben entscheidest du.')+
    row('Konzernvorgaben',mandates[team][0])+
    officerCard(s,team,1)+officerCard(s,team,2)
}

function managementAction(s,command,arg,win) {
  switch(command) {
    case 'muteRoutine':
      if(routineSuggested(s,arg)) s.routines.declined.push(arg)
      break
    case 'routineDesk':
      if(Object.hasOwn(executiveNames,arg)||arg==='limits') {
        deskRole=arg
        deskUnit=0
        openPanel('management')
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
      const [role,index]=arg.split('-')
      const staff=deskRole==='staff'&&role==='production'&&+index>0
      appointExecutive(s,deskUnit,role,+index)
      if(staff) {
        setMandate(s,0,'production',0)
        setMandate(s,0,'staff',1)
      }
      break
    }
    case 'mandate':
      setMandate(s,deskUnit,deskRole,+arg)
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
