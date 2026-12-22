'use strict'

// Buttons use stable command IDs. Ticket numbers change only when terms or the selected object change.
const remedyLabels={
  replace:'Ersatz kaufen',assign:'Personal versetzen',hire:'Einstellen',advert:'Stelle ausschreiben',bench:'Packtisch',conveyor:'Förderband',
  rope:productionModes.rope,reuse:'Puffer umwidmen',buffer:'Zwischenlager',service:'Wartung',door:'Durchgang',
  route:'Weg bearbeiten',stagger:'Pausen versetzen',store:'Materiallager',respond:'Soforthilfe',power:'Einschalten',
  parts:'Zukauf',watch:'Anlieferung',union:'Verhandeln',harbor:'Baudock',exhaust:'Abgase'
}
function remedyHelp(action) {
  const [,kind,key='']=action.split(':')
  if(kind==='plan') return tr('Öffnet einen änderbaren Bauplan. Erst der Auftrag kostet Geld.')
  if(key==='service') return tr('Die Wartung beginnt sofort an der markierten Maschine.')
  if(key==='power') return tr('Die Maschine braucht eine freie Bedienung.')
  if(key==='union') return actionHelp('panel','union')
  if(key==='exhaust') return tr('Absaugung und Schornstein gemeinsam planen.')
  return actionHelp(({watch:'focusStage',replace:'buyPress',reuse:'rack',parts:'buyParts',advert:'advertiseJob',rope:'pace',respond:'repair'})[key]||
    (key.startsWith('buy')?'buy':key))
}
function fixOption(body,first) {
  const clue=first?'<strong>'+tr('Empfohlene Maßnahme')+'</strong>':''
  return '<article class="fix-option'+(first?' best':'')+'">'+clue+body+'</article>'
}
function remedyCard(s,cause,o,first) {
  if(o.key==='shipbuilding') return '<article class="fix-option">'+button('Küstenfrachter · Labor','catalog:14')+
    '<div>'+o.note+'</div></article>'
  const ticket=remedyTicket(s,cause,o)
  const {key,person,job}=o
  const planning=o.build||key==='route'
  const view=['union','watch','exhaust'].includes(key)
  const kind=planning?'plan':view?'view':'apply'
  const command='remedy:'+kind+':'+key+':'+ticket.serial
  const price=o.cost?' · '+mark(o.cost):''
  const text=o.vendor!==undefined?'Bestellen':key==='capacity'?departments[o.build][0]:remedyLabels[key]
  const label=planning&&o.build?'Planen · '+text:text
  const blocked=o.blocked||o.tech!==undefined
  const control=o.tech!==undefined?button('Forschung · '+techniques[o.tech][0],'upgradePath:'+o.tech):
    button(label+(planning?'':price),command,blocked)
  const details=[]
  if(person) details.push(properName(person.name)+' → '+tr(job))
  else if(job) details.push(tr(job))
  if(key==='assign'&&person) {
    const change=tradeChange(person,job)
    if(change) details.push(tr('Stimmung')+' '+tr(transferDelta(change)))
  }
  if(o.sacrifice) details.push(tr('Verpackung')+' −'+o.sacrifice+' '+tr('Stück pro Monat'))
  if(o.station) details.push((o.from?tr(o.from)+' → ':'')+tr(queueMap(s).queues[o.station].name))
  if(o.drive) details.push(tr(cause.target.name||buildables[cause.target.type][0]))
  if(o.vendor!==undefined) details.push(tr(o.name)+' · '+o.amount+' × '+tr(products[cause.product].material))
  if(o.site?.duration) details.push(tr('Umbau')+' · '+dealClock(motionSeconds(o.site.duration)))
  if(key==='service') details.push(tr('Wartung')+' · '+dealClock(motionSeconds(serviceDuration(deviceActive(s,'spares')))))
  if(o.arrival!==undefined) details.push(tr('Lieferzeit')+' '+dealClock(o.arrival))
  if(key==='capacity') details.push(tr('Kapazität bei freiem Zulauf')+' +'+o.rate+' '+tr('Stück pro Monat'))
  if(o.gain!==undefined) details.push(tr('Schätzung')+' +'+o.gain+' '+tr('Stück pro Monat'))
  if(o.perUnit) details.push(tr(unitMark(o.perUnit))+' × '+tr(departments[cause.part][3]))
  const note=key==='stagger'?'Der Wagen kommt durch. Getrennte Pausen drücken die Stimmung.':o.note
  const costs=key==='route'||view?'':tr('Einmalig')+' '+tr(mark(o.cost))+' · '+tr('Monatlich')+' '+tr(mark(o.monthly))
  return fixOption(control+
    '<div translate="no">'+(details.length?'<b>'+details.join(' · ')+'</b>':'')+
    (costs?'<small>'+costs+'</small>':'')+'<span>'+tr(note)+'</span>'+
    (o.blocked?'<em>'+tr(o.blocked)+'</em>':'')+'</div>',first&&!blocked)
}
// Use a colleague who knows this station. Unstaffed lines get an unsigned workshop note.
function shopVoice(s,workers,job) {
  const available=w=>w.onDuty&&!w.sick&&!w.training
  const w=s.workers.find(w=>workers?.has(w.serial)&&available(w))||s.workers.find(w=>w.job===job&&available(w))
  return w?{face:personnelFace(w,s,workerMood(s,w)),name:properName(w.name)}:{face:'',name:'Werkstatt'}
}

function floorAdvice(s,cause,choice) {
  const line=problemAdvice(s,cause,choice)
  if(!line) return ''
  const job=cause.kind==='wear'?'Instandhaltung':cause.stage==='pack'?'Verpackung':cause.stage==='cart'?'Transport':'Lager'
  const {face,name}=shopVoice(s,cause.workers,job)
  return '<aside class="intervention-advice">'+face+'<div><b>'+name+'</b> <i>'+line+'</i></div></aside>'
}

function remedyPanel(s,cause) {
  if(cause?.reason==='Abgase'&&clearingAir(s))
    return paragraph('Ohne neue Abgase sinkt die Belastung jeden Monat um 30 Prozentpunkte.')
  const offers=remedyOffers(s,cause)
  const best=cause&&!cause.line&&bottleneckUpgrade(s,cause.stage,cause,offers)
  const side=cause?.line&&['busy','overload'].includes(cause.kind)&&['pack','feed'].includes(cause.stage)?
    retrofitQuote(s,cause.target):null
  const advice=best?'':floorAdvice(s,cause,offers[0]?.key)
  const transport=cause?.stage==='cart'&&['busy','staff'].includes(cause.kind)
  const cards=offers.map((o,i)=>remedyCard(s,cause,o,i===0&&!transport&&!best))
  if(transport) cards.unshift(fixOption(button('Personaleinsatz','staffFor:Transport')+
    '<div><span>'+tr('Prüfe, ob ein Springer aushelfen kann.')+'</span></div>',!best))
  if(best) cards.unshift(retrofitRemedy(best.q,true))
  if(side?.status==='ready'&&side.gain>0&&side.score>0) cards.push(retrofitRemedy(side,false))
  if(!cards.length) return advice
  cards.splice(1,0,advice)
  return '<section class="fix-options">'+cards.join('')+'</section>'
}

// The order button uses a fresh diagnosis too. Moving the proposed bench or rack is allowed.
function remedyPlanIssue(plan) {
  if(!plan.remedy) return ''
  const {ticket,cause}=plan.remedy
  const live=productionDiagnosis(state).ranked.find(r=>r.id===cause.id)
  const o=checkedRemedy(state,live,ticket)
  if(!o||plan.base!==state) return 'Vorschlag veraltet. Bitte erneut prüfen.'
  const q=plan.result
  if(o.key==='route'||q.empty||q.issue) return ''
  if(o.key==='replace') return q.replacements.includes(o.site.i)?'':'Vorschlag veraltet. Bitte erneut prüfen.'
  if(o.key==='exhaust') return plan.draft.ventTargets?.length?'':'Kein Anschluss'
  if(o.key==='harbor') return q.harbor?'':'Baudock fehlt'
  if(o.key==='door') return q.doorsAdded.length?'':'Nur in der Trennwand'
  const added=q.added.find(b=>b.type===o.build&&(o.key!=='bench'||reliefTable(b)))
  if(!added) return 'Vorschlag veraltet. Bitte erneut prüfen.'
  if(o.key==='buffer'&&queueMap(plan.draft).links.get(added)?.queue?.id!==o.station) return 'Kein Anschluss'
  return ''
}

function openRemedyPlan(s,cause,ticket,o) {
  openTool('plan')
  if(!floorPlan) return
  floorPlan.remedy={ticket,cause}
  floorPlan.catalogue=false
  if(o.site) {
    queueChange(o.site)
    if(o.site.kind==='add') floorPlan.selection=floorPlan.result.added[0]
  } else beginConstruction('path')
  const pos=o.key==='harbor'?dockPoint:o.site?[o.site.x+.5,o.site.y+.5,.4]:cause.point
  // Keep the doorway clear of the quote on narrow screens.
  if(o.site?.kind==='door') {
    focusPlan(pos,1.6)
    return updateUI(true)
  }
  focusMap(...iso(...pos),1.6,false)
  updateUI(true)
  const panel=$('#planner')
  if(panel.offsetTop>camera.height/3) camera.v+=(camera.height-panel.offsetTop)/2/(baseScale()*camera.zoom)
  sceneDirty=true
}

function remedyAction(s,cause,action) {
  const [,,key,id]=action.split(':')
  const ticket=remedyTickets.get(s)?.items.get(key)
  const live=cause&&productionDiagnosis(s).ranked.find(r=>r.id===cause.id)
  const o=s===state&&hasControl&&ticket?.serial===Number(id)&&checkedRemedy(s,live,ticket)
  if(o) {
    if(o.build||key==='route') return openRemedyPlan(s,live,ticket,o)
    if(key==='watch') return focusMap(...iso(...live.point),1.55)
    if(key==='union') return openPanel('union')
    if(key==='exhaust') return inspectExhaust(s,leakingMachine(s,live.target),{ticket,cause:live})
    if(enactRemedy(s,live,ticket)) {
      recordIntervention(s,live,key)
      saveLocal('resume')
      return updateUI(true)
    }
  }
  announce(s,'Vorschlag veraltet. Bitte erneut prüfen.','info','constraints')
  updateUI(true)
}
