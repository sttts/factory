'use strict'

// Keep the selected file on this desk only. Saved games store the applications, not the view.
const patentSelection=new WeakMap()
const patentLabels={idea:'Patentvorschlag',pending:'In Prüfung',active:'Patent erteilt',expired:'Abgelaufen'}
const stageTitles={press:'Pressen',travel:'Transportwagen',pack:'Packtisch',lift:'Stapler',parts:'Vorfertigung'}

function patentPopup(s) {
  if(!s.patents?.popup||s.lost||document.hidden||building||toolView||drag||$('#win-welcome')||$('#win-paper')||$('#win-visit')||waitForWindow(s)) return
  patentSelection.set(s,s.patents.popup)
  delete s.patents.popup
  automaticWindow(s,'patents')
}
function patentAction(s,command,arg,win) {
  switch(command) {
    case 'earlyLab':
      if(!s.lost) patentOffice(s).ahead=!s.patents?.ahead
      break
    case 'patentCase':
      if(s.patents?.cases[arg]) patentSelection.set(s,arg)
      openPanel('patents')
      break
    case 'patentOffice':
      patentSelection.delete(s)
      openPanel('patents')
      break
    case 'patentFile':
      if(filePatent(s,arg)&&win.dataset.kind==='briefing') saveLocal('resume')
      break
    case 'lawyers':
      if(changeLawyers(s,Number(arg))&&win.dataset.kind==='briefing') saveLocal('resume')
      break
    default:return false
  }
  return true
}

function standardHint(s,id) {
  return !hasTech(s,id)&&!waitForStandard(s,id)?'<small class="standard-date">'+standardLabel(s,id)+'</small>':''
}
function standardSchedule(s) {
  const now=year(s)
  const next=techniques.reduce((due,t,id)=>hasTech(s,id)?due:Math.min(due,standardYear(id)),Infinity)
  const current=standardsIn(now)
  const ids=current.length?current:standardsIn(next)
  if(!ids.length) return ''
  return '<div class="standards"><b>'+standardLabel(s,ids[0])+'</b>'+
    ids.map(id=>button(techniques[id][0],'readTech:'+id)).join('')+'</div>'
}

function earlySwitch(s) {
  return '<button data-action="earlyLab" aria-pressed="'+!!s.patents?.ahead+'">'+
    (s.patents?.ahead?'✓ ':'')+'Vorlaufforschung</button>'
}
function researchOptions(s) {
  const count=Object.values(s.patents?.cases||{}).filter(c=>patentState(s,c)==='idea').length
  return '<div class="earlyLab">'+
    earlySwitch(s)+
    '<div><b>Bis zu '+researchLead(s)+' Jahre vor Marktstart</b><small>Je Jahr 20 % Aufpreis. Fachkräfte erhöhen den Vorsprung.</small></div>'+
    button('Patentbüro'+(count?' · '+count:''),'patentOffice')+'</div>'+
    '<div class="standard-note">'+diffusionYears+' Jahre nach Marktstart erhältst du das Wissen kostenlos. Maschinen kaufst du selbst.</div>'+
    standardSchedule(s)
}

function patentLink(s,key) {
  const c=s.patents?.cases[key]
  let text=c?button(patentLabels[patentState(s,c)],'patentCase:'+key):''
  if(key[0]==='p') {
    const id=Number(key.slice(1))
    if(year(s)<research[id][1]) {
      if(!s.skills.includes(id)) text+=earlySwitch(s)
      else if(!patentActive(s,key)) text+=row('Forschungsvorsprung','+8 %')
    }
  }
  return text?'<div class="patentLink">'+text+'</div>':''
}

function patentEffect(key) {
  if(key[0]==='p') return 'Zehn Jahre Alleinvertrieb. Der Marktpreis steigt um 12 %.'
  const stage=Object.keys(patentStages).find(k=>patentStages[k].includes(Number(key.slice(1))))
  const name=key[0]==='m'?patentTitle(key):stageTitles[stage]
  return name+' · Zehn Jahre 15 % schneller. Die Konkurrenz muss auf langsamere Verfahren ausweichen.'
}

// The same application appears on the register and in the visitor's folder.
function patentApplication(s,key,c,visit) {
  const cost=patentCost(key),busy=patentWorkload(s)>=(s.patents?.lawyers||0)
  const issue=busy?'Kein Anwalt frei':cost>s.money?'Es fehlen '+mark(cost-s.money):''
  const deadline=row('Anmeldefrist',dateAt(c.created+patentWindow-1))
  const review=row('Prüfdauer',patentReview+' Monate')
  if(visit?.phase==='talk') return deadline+review+row('Anmeldegebühr',mark(cost))

  // Hiring and filing are separate decisions. Never charge for both on one click.
  const hire=visit&&busy&&s.patents.lawyers<lawyers.length
  const lawyer=hire?row(lawyers[s.patents.lawyers],mark(lawyerWage)+' / Monat'):''
  const plan=patentUse(s,key)
  const outlook=plan?row('Schutz endet',dateAt(plan.expiry))+
    row(products[plan.id].name,'≈ '+plan.capacity+' '+tr('Stück pro Monat'))+
    row('Kosten bis zur Entscheidung',mark(plan.cost))+
    row('Nach Rücklage',bankMark(plan.left)):''
  const budget=visit&&plan?panelFold('patent-budget',tr('Kosten bis zur Entscheidung')+' · '+mark(plan.cost),review+outlook):review+outlook
  return deadline+lawyer+budget+
    group(hire?button('Patentanwalt einstellen · '+mark(lawyerFee),'lawyers:1',s.money<lawyerFee):'',
      button('Patent anmelden · '+mark(cost),'patentFile:'+key,!!issue),visit?'':button('Später','close'))+
    (issue?'<strong class="lawIssue">'+issue+'</strong>':'')
}

function patentOrigin(key,c) {
  if(c.research) return 'Forschung'
  const note=c.source
  if(!note) return ''
  const place=note.line?'Linie '+note.line:'Stammwerk'
  const item=key[0]==='p'?'Packtisch':note.product!=null?products[note.product].name:departments[key.slice(1)][3]
  return place+' · '+item+' · '+dateAt(note.month)
}

function patentQuip(key,c) {
  if(c.research) return 'Der Versuch war ein voller Erfolg. Diesmal sogar beim ersten Mal.'
  return key[0]==='m'?'Ein Hebel ersetzt drei Handgriffe. Den vierten hat noch nie jemand gebraucht.':
    'Die neue Ausführung passt in dieselbe Kiste. Nur das Preisschild braucht mehr Platz.'
}

function patentFile(s,key,visit) {
  const c=s.patents.cases[key],state=patentState(s,c)
  const kind={p:'Produktpatent',m:'Maschinenpatent',t:'Verfahrenspatent'}[key[0]]
  const subject=key[0]==='m'?toolMark('machines'):researchSample(key[0]==='t'?+key.slice(1):productTech(+key.slice(1)))
  const label=c.research&&state==='idea'?c.author?'Forschungsdurchbruch':'Forschung abgeschlossen':patentLabels[state]
  const since=c.filed+patentReview
  const origin=patentOrigin(key,c)
  let story=''
  const author=c.author&&s.workers.find(w=>w.serial===c.author.serial)
  if(c.author&&!visit) story='<div class="inventor">'+personnelFace(c.author)+'<div><b>'+properName(c.author.name)+' '+staffStars(author)+'</b>'+
    paragraph('„'+patentQuip(key,c)+'“')+'</div></div>'
  if(visit&&c.author&&c.author.serial!==visit.serial) story=row('Idee von',properName(c.author.name)+' '+staffStars(author))
  const timeline=state==='idea'?patentApplication(s,key,c,visit):
    row('Antrag eingereicht',dateAt(c.filed))+
    (state==='pending'?meter((s.month-c.filed)*100/patentReview)+row('Entscheidung',dateAt(since)):
      row('Patent erteilt',dateAt(since)))+
    row('Schutz endet',dateAt(since+patentTerm))+
    (c.firstDelivery?row('Erste geschützte Lieferung',dateAt(c.firstDelivery.month)+' · '+c.firstDelivery.qty+' ×'):'')
  const more=visit?'':key[0]==='p'?button('Produktkatalog','catalog:'+key.slice(1)):key[0]==='t'?link('Forschung','lab'):
    departments[key.slice(1)]?button('Vorfertigung','component:'+key.slice(1)):link('Materialfluss','production')
  const description='<div class="patentHeading"><div>'+subject+'</div><div><small>'+label+
    '</small><h3>'+patentTitle(key)+'</h3><span>'+kind+' · '+dateAt(c.created)+'</span></div></div>'+
    (origin?'<div class="patent-origin">'+origin+'</div>':'')+story+(state==='expired'?'':paragraph(patentEffect(key)))
  const application=timeline+(more?'<div class="caseMore">'+more+'</div>':'')
  return '<section class="invention '+state+'"><div>'+description+'</div><div>'+application+'</div></section>'
}

function lawyerDesk(s) {
  const hired=s.patents?.lawyers||0,busy=patentWorkload(s)
  const hire=hired<lawyers.length?button('Einstellen · '+mark(lawyerFee),'lawyers:1',s.money<lawyerFee):''
  return '<div class="lawyerDesk">'+row('<strong>Patentanwälte</strong>',patentPayroll(s)+' M / Monat')+
    lawyers.slice(0,hired).map((name,i)=>row(name,i<busy?'In Prüfung':'Mandat frei')).join('')+
    (hired<lawyers.length?row('Bewerbungen · '+lawyers[hired],mark(lawyerWage)+' / Monat'):'')+
    group(hire,hired?button('Vertrag beenden','lawyers:-1',busy>=hired):'')+
    '<small>Ein Antrag je Anwalt. Das Gehalt läuft nach der Prüfung weiter.</small></div>'
}

function patentPanel(s) {
  const cases=s.patents?.cases||{}
  const list=Object.keys(cases).sort((a,b)=>cases[b].created-cases[a].created)
  const selected=patentSelection.get(s)
  const key=list.includes(selected)?selected:list[0]
  const details=key?patentFile(s,key):'<section class="invention"><h3>Patentbüro</h3>'+
    paragraph('Nach jeder Entwicklung kannst du ein Patent anmelden. Auch die Belegschaft reicht Entwürfe ein.')+'</section>'
  const register=Object.keys(patentLabels).map(stage=>{
    const items=list.filter(id=>patentState(s,cases[id])===stage)
    return items.length?'<b>'+patentLabels[stage]+'</b>'+group(...items.map(id=>button(patentTitle(id),'patentCase:'+id,key===id))):''
  }).join('')
  return details+machineInvitation(s,key)+lawyerDesk(s)+(list.length>1?'<div class="patentRegister">'+register+'</div>':'')+
    group(key?.startsWith('t')?'':link('Forschung','lab'),key?.startsWith('p')?'':link('Produktkatalog','catalog'))
}
