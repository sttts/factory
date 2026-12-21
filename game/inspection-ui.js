'use strict'

// Reuse the construction rules and quote only the missing segments of a legal fence.
const fencePlans=new WeakMap()
function safetyFence(s) {
  const cached=fencePlans.get(s)
  if(cached&&cached.revision===s.revision) return cached.best
  const preview={...s,rot:0,money:Infinity}
  let best
  for(const y of [11,9]) for(let x=4;x<=9;x++) {
    if(s.objects.some(o=>o.type==='fence'&&o.rot&&o.y===y&&o.x>=x&&o.x<x+3)) continue
    const plan=layout(preview,'fence',[x,y],[x+2,y])
    if(!plan.issue&&(!best||plan.cost<best.cost)) best=plan
  }
  fencePlans.set(s,{revision:s.revision,best})
  return best
}
function inspectionButton(label,key,disabled=false) {
  const target={door:'door',area:'fence',fence:'fence',fan:'fan'}[key]
  return button(label,'inspection:'+key,disabled,target)
}
function inspectionBuild(s,type) {
  const [name,price]=buildables[type]
  return inspectionButton(name+' · '+mark(price),type,!projectPairs[type]&&s.money<price)
}

function fenceAdvice(s) {
  const built=Math.min(3,protection(s))
  const progress=row('Zaunfelder in einer Reihe',built+' / 3')+meter(100*built/3)
  if(built===3) return progress+paragraph('Die Staplerspur ist gesichert.')
  const plan=safetyFence(s)
  return progress+paragraph('Setze drei Zaunfelder nebeneinander auf einen grünen Streifen am orangefarbenen Staplerweg.')+
    (plan?'':paragraph('Kein Platz für drei Felder. Räume einen grünen Streifen frei.'))+
    group(plan?inspectionButton('Zaun fertigstellen · '+mark(plan.cost),'fence',s.money<plan.cost):'',
      inspectionButton('Selbst bauen','area'))
}
function pressAdvice(s,urgent=false) {
  return activeMachines(s).map((p,i)=>{
    if(urgent&&(p.removed||p.health>=25)) return ''
    if(p.removed) return group(link(p.name+' · Neue Presse','press'+i))
    const label=p.service?'Wartung läuft':'Wartung · '+mark(SERVICE_COST)
    const id=isFinisher(p.type)?'obj:'+s.objects.indexOf(p):'press'+i
    const action=isFinisher(p.type)?'asset'+p.assetId:'service'+i
    return '<div class="press-check" data-map="'+id+'"><div><strong>'+(p.name||buildables[p.type][0])+'</strong><br>'+
      Math.floor(p.health)+' % · '+(p.state||'Bereit')+'</div>'+inspectionButton(label,action,!!serviceIssue(s,p))+'</div>'
  }).join('')
}
function climateReport(s,hot) {
  const i=hot?1:0
  const {peak}=airPeak(s,i)
  const affected=s.workers.filter(w=>workerAir(s,w)[i]>=(hot?sweatLevel:coughLevel)).length
  return row(hot?'Heißeste Stelle':'Dichtester Smog',hot?degrees(peak)+' °C':smogPercent(peak)+' %')+
    row(hot?'Beschäftigte, die schwitzen':'Beschäftigte mit Husten',affected)
}
function exhaustAdvice(s) {
  const live=liveExhaust(s)
  const leaks=live.leaks.length
  const hint=!leaks&&s.fumes>15?'Ohne neue Abgase sinkt die Belastung jeden Monat um 30 Prozentpunkte.':
    'Pro Abgasquelle eine Absaugung im Umkreis von fünf Feldern. Leitungen müssen bis zum Schornstein reichen.'
  return climateReport(s,false)+row('Abgase im Monatsbericht',s.fumes+' %')+row('Ohne Abzug',leaks)+row('Angeschlossene Absaugungen',live.fans.length)+
    paragraph(hint)+group(inspectionButton('Leitung prüfen','trace'),inspectionButton('Abluftanlage planen','fan'))
}
function inspectionRemedy(s,authority) {
  switch(authority) {
    case 'Gewerbeaufsicht': return fenceAdvice(s)
    case 'Qualitätsaudit': return paragraph('Maschinen unter 25 % warten.')+pressAdvice(s,true)
    case 'Umweltamt': return exhaustAdvice(s)
    case 'Finanzamt': {
      const penalty=s.taxes.reduce((sum,tax)=>sum+2*tax.hidden,0)
      return row('Nachzahlung und Strafe',mark(penalty))+
        paragraph('Nur künftige Steuererklärungen lassen sich ändern.')+inspectionButton('Steuererklärung','tax')
    }
    case 'Wasserbehörde': {
      const dirt=s.water.last.dirt>waterLimits(year(s)).dirt
      const action=dirt?inspectionBuild(s,'treatment'):s.water.well?inspectionButton('Brunnen abstellen','well'):''
      const advice=action?waterProblem(s):'Brunnen aus. Die Wasserbehörde misst am Monatsende erneut.'
      return paragraph(advice)+group(action,inspectionButton('Hafen & Umwelt','water'))
    }
  }
}

// A case in the log is a dated observation. The live findings below use today's readings.
function reportDetails(s,entry) {
  const {authority,month,due,note,cost}=entry
  const outstanding=entry.outcome==='open'
  const status=outstanding&&!problems(s)[authority]?'repaired':outstanding&&entry.answered?'promised':entry.outcome
  const route=note&&inspectionRoute(s,authority,note)
  return '<section class="finding"><strong>'+dateAt(month)+' · '+agencyStaff[authority]+'</strong>'+
    (note?paragraph(caseCopy[note]):'')+'<b>'+caseCopy[status]+'</b>'+
    (due?paragraph('Frist bis '+dateAt(due)):'')+
    (cost!=null?row(authority==='Finanzamt'?'Nachzahlung und Strafe':'Bußgeld',mark(cost)):'')+
    (route?group(link(titles[route],route)):'')+'</section>'
}

function inspectionRoute(s,office,id) {
  const panel=observationRules[office][id][0]
  return s.finishRun&&panel.startsWith('press')?'constraints':panel
}

function inspectionNotes(s,offices) {
  const municipal=offices[0]==='Rathaus'
  const notes=offices.map(office=>{
    const ids=observations(s,office)
    if(!ids.length) return ''
    const author=municipal?mayorName(s):agencyStaff[office]
    const routes=new Set(ids.map(id=>inspectionRoute(s,office,id)))
    routes.delete(municipal?'mayor':'audit')
    return '<section class="finding"><strong>'+author+'</strong>'+ids.map(id=>paragraph(caseCopy[id])).join('')+
      (routes.size?group(...Array.from(routes,k=>link(titles[k],k))):'')+'</section>'
  }).join('')
  if(!notes) return ''
  return '<details data-fold="findings"><summary>'+(municipal?caseCopy.municipal:caseCopy.evidence)+'</summary>'+notes+'</details>'
}

function inspectionHistory(s) {
  if(!s.inspectionLedger?.length) return ''
  return '<details data-fold="inspections"><summary>'+caseCopy.notebook+' · '+s.inspectionLedger.length+'</summary>'+
    s.inspectionLedger.map(e=>reportDetails(s,e)).join('')+'</details>'
}

function inspectionCard(s,authority,check,required) {
  const stamp=check?'Frist bis '+dateAt(check.due):'Vorsorge'
  return '<section class="finding'+(check?' urgent':'')+'">'+
    '<div class="finding-head"><strong>'+authority+'</strong><b>'+stamp+'</b></div>'+
    inspectionRemedy(s,authority)+
    (check?'<div class="finding-due">'+row('Bußgeld bei verpasster Frist',mark(inspectionFine))+
      (required?inspectionButton('Frist annehmen','accept'):'')+'</div>':'')+'</section>'
}
function inspectionPanel(s,win) {
  const pending=pendingInspection(s)
  const faults=problems(s)
  const inspector=(good,text)=>speech(official('audit',good),'Prüfer Ernst Recht',text)

  // A summons asks for one decision. Other warnings belong in the ordinary report.
  if(pending) {
    const preview=win?.inspectionPreview
    const details=preview==='water'?waterGauge(s):preview==='trace'?ductPanel(s,win,true):''
    return authorityGreeting(s,pending.authority)+
      '<strong>Sofort anpacken oder die Frist annehmen? Ich brauche Ihre Antwort.</strong>'+
      inspectionCard(s,pending.authority,pending,true)+
      (details?'<section class="finding inspection-preview">'+details+'</section>':'')
  }

  const authorities=Object.keys(faults)
  const open=authorities.filter(a=>faults[a])
  const due=a=>s.checks.find(c=>c.authority===a)
  open.sort((a,b)=>(due(a)?.due??Infinity)-(due(b)?.due??Infinity))
  const quote=open.some(due)?'Ihre Frist läuft. Der Kalender kennt keine Überstunden.':
    open.length?'Noch keine Frist. Wer jetzt nachbessert, spart sich später mein Formular.':'Ohne Beanstandung.'
  const ok=authorities.filter(a=>!faults[a])
  const taxVisit=s.lastAudit?.authority==='Finanzamt'&&s.lastAudit.fault&&s.time-s.lastAudit.time<19
  return (taxVisit?authorityGreeting(s,'Finanzamt'):inspector(!open.length,quote))+
    open.map(a=>inspectionCard(s,a,due(a),false)).join('')+
    (taxVisit?paragraph('Finanzamt · Nachzahlung und Strafe'):'')+
    '<div class="passed">'+ok.map(a=>row(a,due(a)?'✓ Behoben':'✓ In Ordnung')).join('')+'</div>'+
    group(link('Ansichten','overlays'),link('Rathaus','mayor'),link('Bank','bank'))+
    inspectionHistory(s)+inspectionNotes(s,authorities)
}

function nextPassage(s) {
  return [6,4,...doors].find(y=>!s.doors.has(y)&&!s.gaps?.includes(y))
}
function hotMachines(s) {
  return [...activeMachines(s),...s.lines].filter(p=>!p.removed&&p.speed>1)
}

// The same view both marks the floor and offers remedies for the selected layer.
function viewAdvice(s,mode) {
  switch(mode) {
    case 'Gefahren': return fenceAdvice(s)
    case 'Wartung': return paragraph('Unter 40 % ist Wartung ratsam. Unter 25 % droht eine Beanstandung.')+pressAdvice(s)
    case 'Verkehr': return paragraph('Türkis zeigt den Weg des Wagens. Wo Menschen warten, wird der Boden orange oder rot.')+
      row('Wartezeit',Math.floor((s.cart.waits)*secondsPerDay)+' s')+
      group(nextPassage(s)===undefined?'':inspectionButton('Durchgang bauen · '+mark(DOOR_COST),'door',s.money<DOOR_COST),
        link('Pausen regeln','shift'))
    case 'Abluft': return exhaustAdvice(s)
    case 'exhaust': return exhaustAdvice(s)+utilityAdvice(s,mode)
    case 'power': case 'water': case 'drain': return utilityAdvice(s,mode)
    case 'Hitze': return climateReport(s,true)+
      paragraph('Hohe Drehzahl und Abgase heizen die Halle auf. Angeschlossene Absaugungen kühlen sie.')+
      group(hotMachines(s).length?inspectionButton('Alle auf Normaltempo','slow'):'',
        inspectionButton('Leitung prüfen','heat'),inspectionButton('Abluftanlage planen','fan'))
  }
}
function suggestedView(s) {
  const modes={'Gewerbeaufsicht':'Gefahren','Qualitätsaudit':'Wartung','Umweltamt':'Abluft',
    'Wasserbehörde':s.water.last.dirt>waterLimits(year(s)).dirt?'drain':'water'}
  const faults=problems(s)
  const urgent=s.checks.find(c=>modes[c.authority]&&faults[c.authority])
  if(urgent) return modes[urgent.authority]
  if(s.cart.stopped) return 'Verkehr'
  if(faults.Qualitätsaudit) return 'Wartung'
  if(uncovered(s).length||faults.Umweltamt) return 'Abluft'
  if(s.heat>30||airPeak(s,1).peak>=sweatLevel) return 'Hitze'
  if(faults.Gewerbeaufsicht) return 'Gefahren'
  return activeMachines(s).some(p=>!p.removed&&p.health<40)?'Wartung':'Verkehr'
}
function viewsPanel(s) {
  const modes=mapModes.map(mode=>'<button data-action="overlay:'+mode+'" aria-pressed="'+layerEnabled(mode,overlay)+'">'+layerName(mode)+'</button>')
  const top='<div class="map-modes">'+modes.join('')+'</div>'
  const main=overlay==='Keine'
  const mode=reportMode(s)
  return top+(main?paragraph('Wähle eine Ansicht. Die Karte markiert die Stellen, an denen du eingreifen kannst.'):'')+
    '<section class="finding"><div class="finding-head"><strong>'+(main?'Empfehlung · ':'')+layerName(mode)+'</strong>'+
      inspectionButton('Auf der Karte zeigen','show')+'</div>'+
    viewAdvice(s,mode)+'</section>'+group(link('Arbeitsschutz','safety'),link('Materialfluss & Engpässe','production'),link('Hafen & Umwelt','water'),link('Prüfbericht','audit'))
}
function reportMode(s) {
  if(!overlay.includes('+')&&overlay!=='Keine') return overlay
  const priority=suggestedView(s)
  return overlay==='Keine'||layerEnabled(priority,overlay)?priority:overlay.split('+')[0]
}

function focusInspection(s,mode,keepPanel=false) {
  overlay=mode
  following=null
  const peak=mode==='Hitze'||mode==='Abluft'?airPeak(s,mode==='Hitze'?1:0).point:null
  const source=(mode==='Abluft'||mode==='exhaust')&&liveExhaust(s).leaks[0]
  const station=utilityModes.includes(mode)&&s.objects.find(o=>sourceLayer(o.type)===mode)
  const at=mode==='drain'?riverOutlet:station&&!source?equipmentPoint(station):
    mode==='Gefahren'?[7.5,10,.5]:mode==='Wartung'?equipmentPoint(activeMachines(s).find(p=>!p.removed&&p.health<40)||activeFinisher(s)||s.presses[0]):
    peak||(source?[source.x+1,source.y+1,.8]:[6,5,.9])
  const [u,v]=iso(...at)
  const zoom=mode==='Gefahren'?1.48:1.14
  if(keepPanel) focusLocation(panels.lastElementChild,u,v,zoom)
  else focusMap(u,v,zoom,false)
}

// Choosing a remedy acknowledges the deadline but never removes the actual finding.
function inspectionMachine(s,arg) {
  if(arg==='service0'||arg==='service1') return !s.finishRun&&s.presses[+arg.at(-1)]
  const machine=activeFinisher(s)
  if(machine&&arg==='asset'+machine.assetId) return machine
}

function inspectionAction(s,command,arg,win) {
  if(command==='overlay'&&mapModes.includes(arg)) {
    if(win.dataset.kind!=='overlays') {
      overlay=arg
      openPanel('overlays')
      focusInspection(s,arg,true)
    } else overlay=arg===overlay?'Keine':arg
    return true
  }
  if(command!=='inspection') return false

  // Check a live quote before it can count as a binding response to the inspector.
  const plan=arg==='fence'&&safetyFence(s)
  if(arg==='fence'&&(!plan||s.money<plan.cost||protection(s)>=3)) return true
  const machine=inspectionMachine(s,arg)
  if(machine&&serviceIssue(s,machine)) return true

  // A required answer stays on the desk while the player checks the supporting measurements.
  if(win.dataset.kind==='audit'&&pendingInspection(s)) {
    if(arg==='trace'||arg==='water') {
      win.inspectionPreview=win.inspectionPreview===arg?null:arg
      refreshPanel(win)
      win.querySelector('.inspection-preview')?.scrollIntoView({block:'nearest'})
      return true
    }
    if(arg==='ductQuote'&&(s.remodel||!ductQuote(s,win)?.items.length)) return true
    if(!machine&&!['accept','fence','area','fan','treatment','well','ductQuote'].includes(arg)) return true
    if(acceptInspection(s)) closeDecision()
  }
  if(arg==='ductQuote') {
    planDucts(s,win)
    return true
  }
  if(arg==='accept') return true
  if(arg==='trace'||arg==='heat') {
    const source=arg==='heat'?climateSources(s,true).find(o=>o.fast)?.p:leakingMachine(s,inspectedMachine(s,win))
    inspectExhaust(s,source)
  } else if(arg==='show') {
    focusInspection(s,reportMode(s),true)
  } else if(arg==='fence') {
    const {x,y}=plan.cells[0]
    proposeWork({kind:'add',cells:plan.cells},[x+.5,y+.5,.4])
  } else if(arg==='area'||['fan','duct','stack','treatment'].includes(arg)) {
    const type=arg==='area'?'fence':arg
    beginConstruction(type)
    if(building===type) {
      worksite().rot=0
      if(type==='fence') focusMap(...iso(7.5,10,.5),1.48,false)
      else if(type==='fan') focusMap(...iso(...equipmentPoint(uncovered(s)[0]||s.presses[0])),1.14,false)
    }
  } else if(arg==='water'||arg==='tax') {
    openPanel(arg)
    if(arg==='water') focusHarbor($('#win-water'))
  } else if(arg==='well') s.water.well=false
  else if(arg==='door') {
    const y=nextPassage(s)
    if(y!==undefined) proposeWork({kind:'door',y},[5.5,y+.5,.4])
  } else if(arg==='slow') {
    for(const p of hotMachines(s)) setDriveSpeed(s,p,1)
  } else if(machine) {
    service(s,machine)
    focusInspection(s,'Wartung',win.isConnected)
  }
  return true
}
