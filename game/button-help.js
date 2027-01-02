'use strict'

// Buttons in live windows, tool palettes and alert ribbons all use the same help catalogue.
function constructionHelp(type) {
  if(isFinisher(type)) return tr('Fertigt im eigenen Werk')+' · '+finishFamilies[type.slice(7)].products.map(id=>tr(products[id].name)).join(', ')
  const part=departments[type],device=devices[type]
  if(part) return tr('Fertigt im eigenen Werk')+' · '+tr(part[3])
  if(device&&!buildExamples[type]) return tr('Im Werk platzieren')+' · '+tr(device[3])
  return actionHelp('construct',type)
}
function planHelpTitle(type) {
  return tr(buildables[type][0])+' · '+sizeLabel(type)
}
function moveHelp() {
  if(floorPlan?.target) return actionHelp('relocate')+' '+tr('Drehen mit Rechtsklick, R oder Leertaste')+' · ↻'
  return canRotate()?tr('Zieh am Pfeilkreuz. Mit Rechtsklick oder Leertaste kannst du dabei drehen. Per Touch erst aufs Pfeilkreuz tippen, dann auf ↻.'):actionHelp('edit','move')
}
function buttonHelp(btn) {
  if(btn.id==='center'&&btn.hasAttribute('aria-haspopup')) return btn.getAttribute('aria-label')+' · '+tr('Am Titel ziehen, um das Fenster offen zu halten.')
  if(btn.closest('#worksMenu')) return btn.dataset.works?tr('Werk zeigen')+' · '+btn.getAttribute('aria-label'):actionHelp('close')
  if(btn.classList.contains('release-subject')) return btn.scrollWidth>btn.clientWidth?btn.textContent:''
  if(btn.id==='releaseCompare') return btn.getAttribute('aria-label')
  if(btn.closest('#party')&&!btn.dataset.panel) return tr('Feier schließen. Das Bild bleibt unter Karriere → Erinnerungen.')
  if(btn.dataset.action==='readingSize') return actionHelp('readingSize',btn.getAttribute('aria-pressed')==='true'?'restore':'open')
  if(btn.dataset.news) return actionHelp(btn.dataset.news==='open'?'extraPage':'close')
  if(btn.dataset.call) return guidanceHelp(btn)
  if(btn.matches('#notifications [role=button]')) return btn.getAttribute('aria-label')
  const {panel,tool,speed,action}=btn.dataset
  const [command,...args]=(action||'').split(':')
  const arg=args.join(':')
  if(btn.parentElement?.classList.contains('staff-activity')) return btn.getAttribute('aria-label')+' · '+actionHelp(command,arg)
  if(command==='transferWarning') return btn.getAttribute('aria-label')
  if(action==='briefing:tradeFile') return tr('Personalakte öffnen')
  if(command==='catalogLine') return tr(arg==='main'?'Ausstattung der Hauptlinie prüfen':'Zusätzliche Maschine und eigenen Packtisch prüfen')
  if(command==='catalogFilter') return tr(catalogFilters[arg])
  if(command==='catalogReset') return tr('Filter zurücksetzen')
  if(command==='catalogPage'||command==='catalog'&&btn.hasAttribute('aria-label')) return btn.getAttribute('aria-label')
  if(command==='newAdvert') return tr('Beruf und Mindesterfahrung auswählen.')
  if(command==='jobMenu') return tr('Beruf')
  if(command==='jobChoice') return tr(btn.disabled?'Stelle ausgeschrieben':arg)
  if(command==='jobLevel'||command==='withdrawAdvert') return btn.getAttribute('aria-label')
  if(command==='advertiseJob'&&btn.closest('.job-popup')) return tr('Erst bei der Einstellung fallen Löhne an.')
  if(action==='routineDesk:staff') return tr(routineDescriptions.staff)
  if(btn.dataset.routine) return routineButtonHelp(state,btn.dataset.routine,command)
  if(command==='delegate') return routineButtonHelp(state,arg,'delegate')
  if(command==='officer') return tr(arg.endsWith('-0')?'Die Stelle entfällt in allen Werken. Die bisherigen Einstellungen gelten wieder.':'Vorgaben prüfen. Bis zur Unterschrift ändert sich nichts.')
  if(command==='mandate') return tr(['Die bisherigen Einstellungen gelten wieder. Das Gehalt läuft weiter.',
    'Du bestätigst jede Entscheidung. Die Automatik pausiert.','Die Leitung handelt innerhalb deiner Vorgaben.'][arg])
  if(command==='draftUp'||command==='draftDown') return tr(policySteps[arg][0])+' · '+tr('Erst die Unterschrift ändert die Vorgaben dieses Werks.')
  if(command==='draftAdvice') return tr('Du bestätigst jede Entscheidung. Die Automatik pausiert.')
  if(command==='cancelAppointment') return tr('Zurück zur Auswahl. Die Vorgaben bleiben unverändert.')
  if(command==='hireDelegate') return tr('Bestätigt die Einstellung und die Vorgaben. Das Gehalt läuft bis zur Abberufung weiter.')
  if(command==='routineDesk'&&btn.closest('.lead-contact')) return tr('Vorgaben und Vollmacht prüfen.')+' '+tr('Das Gehalt läuft bis zur Abberufung weiter.')
  if(command==='pace'&&(arg==='auto'||arg==='pick')) return tr(routineHelp.production[arg==='auto'?1:0])
  if(btn.dataset.department) return deskMenus[btn.dataset.department].filter(id=>id!=='staffLetter'||state.news.some(n=>n.postcard))
    .map(id=>tr(deskLabels[id]||titles[id])).join(' · ')
  if(btn.dataset.destination) return deskMenuHelp(btn.dataset.destination)
  if(command==='siteMonth') return tr('Abrechnung zeigen')+' · '+btn.innerText
  if(command==='raceProduct'||command==='sitePlan') return tr('Zielvorschau')+' · '+btn.innerText
  if(command==='careerTab') return chapterHelp(state,+arg)
  if(command==='goalPreview'||command==='ambition') {
    const title=arg==='layout'?passageLesson(state).title:guideTitles[arg]
    return tr(command==='goalPreview'?'Zielvorschau':'Ziel wählen')+' · '+tr(title)
  }
  if(command==='compareDoor') return tr('Öffnet einen änderbaren Bauplan. Erst der Auftrag kostet Geld.')
  if(command==='goalOpen') return goalHelp()
  if(command==='goalBack') return tr('Zurück')+' · '+tr('Karriere')
  if(command==='goalMemory'||command==='goalProof') return tr(command==='goalMemory'?'Erinnerungen':'Abrechnung zeigen')+' · '+tr(albumTitles[arg])
  if(btn.id==='clearLayer') return actionHelp('overlay','Keine')
  if(btn.closest('#layerMenu')) return layerHelp(btn)
  if(btn.dataset.rating) return staffSkillHelp(btn)
  if(command==='staffFile') return tr(args[1]==='pay'?'Monatslohn erhöhen':'Personalakte öffnen')
  if(command==='fileBack') return btn.closest('.briefing')?tr(briefingHelp.back):actionHelp('back')
  if(command==='assign'&&!btn.disabled) {
    const w=state.workers.find(worker=>worker.serial===personSerial)
    if(w) return transferHelp(state,w,arg)
  }
  if(command==='offerRaise') {
    const w=state.workers.find(worker=>worker.serial===personSerial)
    if(w) return payHelp(state,w,arg)
  }
  if(command==='grantRaise'||command==='cancelRaise') return tr(briefingHelp[command])
  if(command==='remedy') return remedyHelp(action)
  if(btn.dataset.hint==='ask'||command==='deskBook') {
    if(arg==='closed'||arg==='back') return tr('Zurück')
    if(arg==='more') return tr('Zeigt Hildes nächsten Tipp für den Betrieb.')
    if(arg==='original') return tr('Hildes Randnotizen')
    return tr('Hildes Handbuch')+' · '+(btn.textContent||tr('Frag Hilde'))
  }
  if(command==='meterPick') return btn.getAttribute('aria-label')||tr('Details')
  if(['productionMode','lineMode'].includes(command)) return tr(releaseHint(arg))
  if(command==='reserveSize') return tr('Pufferziel')+' · '+btn.textContent
  const production=btn.dataset.deal==='production'
  if(production&&!btn.deal?.id) return tr('Zeigt Taktgeber, Puffer und Nachschub.')
  if(production||['deskCause','problem'].includes(command)) return tr('Ursache auf der Karte zeigen und Abhilfe vergleichen.')
  if(command==='focusLine'||command==='deskMachine') return tr('Öffnet die Station in der laufenden Fabrik.')
  if(command==='readingDoor') return tr('Durchgang planen')+' · '+tr(mark(DOOR_COST))
  if(command==='pace') {
    if(arg==='cancel') return tr('Abbrechen')
    if(arg==='auto') return tr('Die Automatik bevorzugt anhaltende Engpässe dieses Produkts in den letzten 30 Tagen.')
    return tr(arg==='pick'?'Wähle die Station hier oder in der Halle. Sie gibt den Takt für die ganze Stufe vor.':
      'Wählt diese Stufe als Taktgeber. Der Produktionsmodus bleibt gleich.')
  }
  if(command==='drumRead') return tr(arg==='done'?'Fertig':arg==='prev'?'Zurück':arg==='flow'?'Zeigt Taktgeber, Puffer und Nachschub.':
    arg==='basics'?'Hilde erklärt den Engpasstakt am Beispiel dieser Linie.':arg==='open'?'Hildes Randnotizen':'Zeigt Hildes nächsten Tipp für den Betrieb.')
  if(command==='drumLesson') return tr(arg==='done'?'Fertig':arg==='prev'?'Zurück':arg==='next'?'Weiter':'Hilde erklärt den Engpasstakt am Beispiel dieser Linie.')
  if(action==='floorPeriod:drum') return tr('Zeigt Taktgeber, Puffer und Nachschub.')
  if(command==='drumNode') return tr(arg==='all'?'Blendet weitere Verbindungen in der Halle ein oder aus.':
    arg==='home'?'Zum Taktgeber':btn.classList.contains('here')?'Öffnet die Station in der laufenden Fabrik.':'Zeigt Zulauf und Abnehmer.')
  if(command==='reviewStop') return tr('Öffnet die Station in der laufenden Fabrik.')
  if(command==='floorPeriod') return tr(arg==='live'?'Zeigt, was den Betrieb gerade aufhält.':arg==='next'?
    'Zeigt den nächsten Zeitverlust im Rückblick.':'Zeigt frühere Engpässe und ihre Folgen in der Halle.')
  if(tool==='constraints') return tr('Alle Ursachen und ihre Folgen im Werk zeigen.')
  if(command==='problemMotion') return tr('Blinken und laufende Pfeile auf der Karte umschalten.')
  if(command==='briefing') {
    if(arg==='advice'&&btn.closest('.content')?.querySelector('.invention')) return tr('Zeigt Frist, Kosten und Patentanwälte für diesen Vorschlag.')
    const visit=state.briefings?.current
    if(visit?.key.startsWith('raise-')&&(payOffers[arg]||arg==='decline')) {
      const w=briefingWorker(state,visit)
      if(w) return payHelp(state,w,arg)
    }
    const link={terminate:'dismiss',cancel:'cancelDismiss',recruit:'hire',coach:'training',advert:'advertiseJob',fire:'fire'}
    return link[arg]?actionHelp(link[arg]):tr(briefingHelp[payOffers[arg]?'raise':arg])
  }
  if(command==='recall'||panel==='help'&&(building||floorPlan)) return actionHelp('hints','recall')
  if(btn.dataset.hint) return actionHelp('hints',btn.dataset.hint)
  if(btn.id==='counter') return actionHelp('orderList')
  if(btn.dataset.deal==='pond') return actionHelp(btn.deal?.atPond?'pondFocus':'pondFund')
  if(btn.id==='supplyProduct') return actionHelp('supplierList')
  if(btn.closest('.material-options')) return btn.getAttribute('aria-label')
  if(btn.dataset.deal==='purchase') return actionHelp(btn.deal?.left!=null&&btn.deal.stock.cover!==null?'stockClock':'supplierList')
  if(btn.dataset.supply) {
    const key=btn.dataset.supply
    if(key==='automation') return actionHelp('guideAuto')
    return key==='vendor'||key==='buy'?actionHelp(key):actionHelp('panel',key)
  }
  if(btn.deal?.panel==='plant'&&btn.deal.ready) return actionHelp('visit')
  if(btn.deal?.device) return constructionHelp(btn.deal.device)
  if(btn.deal?.target) return actionHelp('panel',btn.deal.target)
  if(btn.dataset.queue) {
    const key=btn.dataset.queue
    if(key==='line') return actionHelp('panel','object')
    return key==='close'?actionHelp('close'):actionHelp('queue',key)
  }
  if(btn.deal) return actionHelp('panel',btn.deal.panel)
  if(btn.dataset.view==='overview') return actionHelp('boardOpen')
  if(command==='supplyFor'&&products[arg]) return tr(products[arg].material)+' · '+actionHelp(command,arg)
  if(panel==='guide'||action==='panel:guide') return goalHelp()
  if(command==='followGoal') return goalHelp(arg)
  if(panel==='plant'&&btn.classList.contains('notice-link')) {
    if(btn.closest('.memo')?.item?.key.startsWith('rescue:')) return actionHelp('visit')
    return tr('Zeigt die Firma und die Folgen für deinen Einkauf.')
  }
  if(action==='aid:decline'&&btn.closest('.boycott-case')) return tr('Lehnt die Forderung ab. Der Boykott beginnt sofort.')
  if(btn.classList.contains('clear-notice')) return actionHelp('clearNotice')
  if(command==='close') {
    const prior=btn.closest('.window')?.previousElementSibling
    const name=prior?.classList.contains('stowed')&&prior.querySelector('.title span')?.textContent
    return actionHelp('close')+(name?'\n← '+tr('Zurück')+' · '+name:'')
  }
  if(command==='offerPage') return actionHelp(command,String(Math.sign(+arg)))
  if(command==='finishPlan') return tr('Der Entwurf ist kostenlos. Erst der Bauauftrag kostet Geld.')
  if(command==='construct') return constructionHelp(arg)
  if(command==='unlock'||btn.dataset.tech) return actionHelp('unlock')+' · '+tr(techniques[buildTech(btn.dataset.plan)][0])
  if(tool==='plan') return actionHelp(floorPlan?'close':'planToggle')
  if(btn.dataset.category) return actionHelp('tool',btn.dataset.category)
  if(btn.dataset.prerequisite) return actionHelp('panel',btn.dataset.prerequisite)
  if(panel||tool) return actionHelp('panel',panel||tool)
  if(btn===playButton||btn===playMenuButton) return tr('Mit ▼ Tempo und Hintergrundbetrieb einstellen.')
  if(speed) return actionHelp('speed',speed)
  if(command==='inspection') {
    if(['fan','duct','stack','treatment'].includes(arg)) return constructionHelp(arg)
    if(arg==='service0'||arg==='service1'||arg.startsWith('asset')) return actionHelp('service')
  }
  if(action) return actionHelp(command,arg,btn)
  if(btn.closest('.alarm')) return actionHelp('repair')
  if(btn.dataset.game) return actionHelp('chooseGame',btn.dataset.result)
  if(btn.id==='leaveGames') return actionHelp('close')
  if(btn.id==='newCompany') return actionHelp('reset')
  if(btn.id==='registrySecondary') return actionHelp(registry.mode==='legacy'?'later':'cancelForm')
  if(btn.id==='register') return actionHelp(registry.founding?'found':'renameNow')
  if(btn.id==='runMyself') return tr('Du wählst Folgeaufträge, bestellst Material und veranlasst die Wartung selbst.')
  if(btn.id==='askHilde') return tr('Hilde schaltet Folgeaufträge, Einkauf und Maschinenwartung auf Automatik.')
  if(btn.closest('#catalogue')&&btn.dataset.plan) {
    const type=btn.dataset.plan
    return planHelpTitle(type)+' · '+constructionHelp(type)
  }
  if(btn.id==='moveHandle') return moveHelp()
  if(btn.dataset.edit==='compare'&&floorPlan?.compare) return actionHelp('edit','resume')
  if(btn.dataset.edit) return actionHelp('edit',btn.dataset.edit)
  if(floorPlan&&btn.id==='orderPlan') return actionHelp('edit','add')
  if(btn===menuSound||btn===soundSwitch) return actionHelp(audible?'mute':'unmute')+'\n'+tr('Ziehen oder gedrückt halten, um die Lautstärke einzustellen.')
  if(btn===volumeButton) return tr('Ziehen oder gedrückt halten, um die Lautstärke einzustellen.')
  return actionHelp(btn.id)
}

const helpTarget='button,#reportLink,#releaseCompare,.release-subject,[data-rating],#notifications [role=button],details:not([open]) > .hover-summary'
const helpBubble=document.createElement('aside')
helpBubble.id='buttonHelp'
helpBubble.setAttribute('role','tooltip')
let hint=null,held=false
function dismissButtonHelp() {
  if(!hint) return
  if(coach.tip?.previewButton===hint.button) hideHint()
  clearTimeout(hint.timer)
  hint.button.removeAttribute('aria-describedby')
  hint.tile?.remove()
  hint.button.removeAttribute('data-preview')
  helpBubble.remove()
  hint=null
}

function unavailableReason(btn) {
  const {action}=btn.dataset
  const [command,arg]=(action||'').split(':')
  if(command==='wage') return +arg===state.wage?'Aktiv':wageFloor(activePact(state))
  if(command==='inspection') {
    const machine=inspectionMachine(state,arg)
    if(machine) return serviceIssue(state,machine)
    return 'Zu wenig Geld'
  }
  if(command==='stationTrain') return 'Zu wenig Geld'
  if(command==='service') return serviceIssue(state,inspectedMachine(state,btn.closest('.window')))
  const type=command==='construct'?arg:btn.dataset.plan
  return buildables[type]?.[1]>state.money?'Zu wenig Geld':'Nicht verfügbar'
}

// Refresh immediately when the value under the pointer changes, keeping only one timer alive.
function refreshButtonHelp(button) {
  if(hint?.button!==button||hint.mode!=='mouse'||!helpBubble.isConnected) return
  clearTimeout(hint.timer)
  showButtonHelp()
}

// Copy the actual card so the wide layout and the normal tooltip remain independent.
function previewDeal(button) {
  const tile=button.cloneNode(true)
  tile.id='dealPreview'
  tile.inert=true
  tile.setAttribute('aria-hidden','true')
  tile.dataset.preview=tile.dataset.deal
  if(tile.dataset.deal==='order'&&tile.hasAttribute('data-parallel')) {
    const warning=orderWarning(button.deal)
    if(warning) setLabel(tile.querySelector('strong'),tr(warning))
  }
  delete tile.dataset.deal
  delete tile.dataset.pulse
  delete tile.dataset.quiet
  const canvas=tile.querySelector('canvas')
  if(canvas) canvas.getContext('2d').drawImage(button.querySelector('canvas'),0,0)
  if(hint.tile) hint.tile.replaceWith(tile)
  else $('#business').append(tile)
  hint.tile=tile
  button.dataset.preview=''
  return tile
}

// Keep the preview over its own tile even when a window is open behind it.
function placeDealHelp(button,rect) {
  helpBubble.style.maxWidth=''
  const center=rect.left+rect.width/2
  let bottom=rect.top
  function above(node) {
    const width=node.offsetWidth
    bottom=Math.max(5,bottom-node.offsetHeight-7)
    node.style.left=hintClamp(center-width/2,5,innerWidth-width-5)+'px'
    node.style.top=bottom+'px'
  }
  if($('#deals').icons) above(previewDeal(button))
  if(button.deal.materials?.length>1) fitMaterialOverview(helpBubble,bottom-12)
  else if(button.deal.materials?.length===1) fitHoverShipments(helpBubble,bottom-12,true)
  above(helpBubble)
}

function fillHelpBubble(current) {
  if(current.id==='guide'||current.closest('.goal-card')||current.dataset.destination==='guide') {
    return showGoalHint(current,helpBubble)
  }
  if(current.deal?.stock) {
    const rows=current.deal.materials
    if(rows.length===1) supplyDiagram(state,current.deal,helpBubble)
    else {
      const id=hint.mode!=='focus'?supplyColumn(document.elementFromPoint(hint.x,hint.y)):null
      materialOverview(state,rows,helpBubble,id,hint.materialOrder??=new Map())
    }
    return true
  }

  if(current.deal&&dealDiagram(state,current.deal,helpBubble)) return true

  // A click or tap pins the details in the window instead of showing them twice.
  if(current.matches('.hover-summary')) {
    if(current.parentElement.open) return false
    const details=current.nextElementSibling
    if(!details.isEqualNode(helpBubble.firstElementChild)) helpBubble.replaceChildren(details.cloneNode(true))
    return true
  }
  if(current.dataset.action?.startsWith('staffFile:')) {
    const w=state.workers.find(worker=>worker.serial===Number(current.dataset.action.split(':')[1]))
    if(!w) return false
    const card='<b>'+properName(w.name)+'</b>'+skillDetails(state,w,'hint')+
      '<div class="skill-effect">'+staffSkillEffect(current)+'</div><strong>Personalakte öffnen</strong>'
    if(card!==hint.card||language!==hint.language) {
      helpBubble.innerHTML=card
      translateTree(helpBubble)
      hint.card=card
      hint.language=language
    }
    return true
  }

  // Preview the part under the pointer without changing the selected tool or its pinned help.
  const type=current.dataset.plan
  if(buildExamples[type]&&current.closest('#catalogue')) {
    if(type==='buffer'&&floorPlan?.rackPick) return false
    if(hint.part!==type||hint.language!==language) {
      const title=document.createElement('b')
      title.textContent=planHelpTitle(type)
      const figure=coach.querySelector('figure').cloneNode(true)
      setBuildExample(figure,type)
      helpBubble.replaceChildren(title,figure,current.dataset.tech?buttonHelp(current):constructionHelp(type))
      hint.part=type
      hint.language=language
    }
    return true
  }
  const message=buttonHelp(current)
  if(!message) return false
  const details=current.getAttribute('aria-description')||(current.id==='account'?current.getAttribute('aria-label'):'')
  const space=type?'\n'+tr('Freie Fläche')+' · '+sizeLabel(type)+(['press','bench'].includes(type)?' · '+tr('Gelb zeigt die Bedienplätze.'):''):''
  const prefix=current.disabled?tr(unavailableReason(current))+' · ':''
  const timer=current.closest('.notice,.alarm')?.clock
  const remaining=timer?'\n'+tr('Restzeit')+' · '+timer.clock:''
  const text=prefix+message+space+(details?'\n'+details:'')+remaining
  if(helpBubble.textContent!==text) helpBubble.textContent=text
  return true
}

// A running production line can replace the hovered button between entering and showing the hint.
function showButtonHelp() {
  const {button,mode,x,y}=hint
  const current=mode==='focus'?document.activeElement:document.elementFromPoint(x,y)?.closest(helpTarget)
  if(current!==button) {
    if(button.isConnected||!current||!button.dataset.action||button.dataset.action!==current.dataset.action) return dismissButtonHelp()
    hint.button=current
  }

  // The meter has its own anchored explanation.
  if(current.matches('.meter-station')) {
    const win=current.closest('.window')
    if(win.dataset.kind==='production') return
    inspectMeter(win,win.meterGraph.nodes[current.dataset.index])
    if(win.classList.contains('meter-above')) current.scrollIntoView({block:'nearest',behavior:'instant'})
    return
  }

  // Preview the same illustrated help as a click. A click keeps it open after leaving the key.
  if(mode==='mouse'&&current.matches('#planner [data-hint=recall]')&&buildExamples[building]) {
    if(coach.tip?.recalled&&coach.tip.key==='plan:'+building) return
    updateHints(state,true)
    if(coach.tip?.key==='plan:'+building) coach.tip.previewButton=current
    return
  }
  if(!fillHelpBubble(current)) return dismissButtonHelp()
  if(!helpBubble.isConnected) (current.closest('dialog')||document.body).append(helpBubble)
  current.setAttribute('aria-describedby',helpBubble.id)

  const rect=current.getBoundingClientRect()
  if(current.deal) placeDealHelp(current,rect)
  else placeTooltip(helpBubble,rect,current,mode==='touch')
  hint.timer=setTimeout(showButtonHelp,300)
}
function queueButtonHelp(event,mode,delay) {
  const button=event.target?.closest(helpTarget)
  if(hint?.mode===mode) {
    hint.x=event.clientX
    hint.y=event.clientY
    if(hint.button===button) return
    if(!hint.button.isConnected&&button?.dataset.action&&button.dataset.action===hint.button.dataset.action) {
      hint.button=button
      if(helpBubble.isConnected) button.setAttribute('aria-describedby',helpBubble.id)
      return
    }
  }
  dismissButtonHelp()
  if(!button||button.hasAttribute('data-route-tip')) return
  hint={button,mode,x:event.clientX,y:event.clientY}
  if(delay) hint.timer=setTimeout(showButtonHelp,delay)
  else showButtonHelp()
}

// Decide once, before a long press or a change of target can take over a drag.
function hasTouchDrag(e) {
  if(titleAt(e)||e.target.closest('#world,#moveHandle,.height-grip,.lab-viewport,[data-queue=move],'+
    '.stock-track,.closing-track,.flow-chart,#soundButton,#volumeButton,#audio')) return true
  if(e.target.matches('input:not([type=checkbox],[type=radio]),select,textarea')) return true

  // A list that fits has no scrolling gesture. Its contents can be inspected like a row of buttons.
  for(let el=e.target;el;el=el.parentElement) {
    const x=el.scrollWidth>el.clientWidth,y=el.scrollHeight>el.clientHeight
    if(!x&&!y) continue
    const style=getComputedStyle(el)
    if(x&&/auto|scroll/.test(style.overflowX)||y&&/auto|scroll/.test(style.overflowY)) return true
  }
  return false
}

function installButtonHelp() {
  // Mobile WebKit can synthesize a mouse hover over tools revealed by a tap.
  let touch,lastTouch
  const moved=(e,p)=>Math.hypot(e.clientX-p.x,e.clientY-p.y)>10
  const mouseReady=e=>!touch&&(!lastTouch||performance.now()>=lastTouch.until||moved(e,lastTouch))
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch'||!mouseReady(e)) return
    if(e.pointerType==='mouse') showPointerLane(e.target)

    // Redrawing a window under a stationary mouse must not replace a keyboard hint.
    if(e.target.closest('.meter-station')) return
    if(!e.buttons&&(!hint||hint.mode==='mouse')) queueButtonHelp(e,'mouse',300)
  },true)
  document.addEventListener('pointerout',e=>{
    if(e.pointerType==='mouse'&&mouseReady(e)&&(lanePreview||document.getElementById('route-tip'))) showPointerLane(e.relatedTarget)
    if(hint?.mode==='mouse'&&e.target.isConnected&&!hint.button.contains(e.relatedTarget)) dismissButtonHelp()
  },true)
  document.addEventListener('focusin',e=>{
    if(e.target.matches(helpTarget)&&e.target.matches(':focus-visible')) queueButtonHelp(e,'focus',160)
  })
  document.addEventListener('focusout',()=>{
    if(hint?.mode==='focus') dismissButtonHelp()
  })

  // Touch capture leaves e.target on the original control. Read the actual location for previews only.
  function inspectTouch() {
    held=true
    if(touch.native) return
    const {clientX,clientY}=touch.point
    const target=document.elementFromPoint(clientX,clientY)
    const previous=touch.target
    touch.target=target

    // Only notify preview handlers. A regular pointermove would also drive the drag handles below.
    const options={bubbles:true,clientX,clientY}
    if(previous!==target) {
      previous?.dispatchEvent(new MouseEvent('inspectout',{...options,relatedTarget:target}))
      target?.dispatchEvent(new MouseEvent('inspectover',{...options,relatedTarget:previous}))
    }
    target?.dispatchEvent(new MouseEvent('inspectmove',options))
    queueButtonHelp({target,clientX,clientY},'touch',0)
  }
  function finishTouch() {
    if(!touch) return
    clearTimeout(touch.timer)
    touch.target?.dispatchEvent(new MouseEvent('inspectout',{bubbles:true}))
    touch=null
    dismissButtonHelp()
  }
  document.addEventListener('pointerdown',e=>{
    const second=touch&&touch.id!==e.pointerId&&!e.isPrimary
    finishTouch()
    held=false
    dismissButtonHelp()
    if(e.pointerType!=='touch'||second) return
    const {pointerId:id,clientX:x,clientY:y}=e
    touch={id,x,y,start:e.timeStamp,point:e,native:hasTouchDrag(e)}
    if(!touch.native) touch.timer=setTimeout(inspectTouch,500)
  },true)

  // Keep the browser's own scrolling and two-finger gestures intact.
  document.addEventListener('touchmove',e=>{
    if(touch&&!touch.native&&e.touches.length===1&&e.cancelable) e.preventDefault()
  },{passive:false,capture:true})
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch') {
      if(!touch||touch.id!==e.pointerId) return
      touch.point=e
      if(!held&&!moved(e,touch)) return
      clearTimeout(touch.timer)
      return inspectTouch()
    }

    // WebKit may have sent pointerover during the touch. Resume on the first real mouse move.
    if(lastTouch&&e.pointerType==='mouse'&&mouseReady(e)) {
      lastTouch=null
      showPointerLane(e.target)
    }

    // Scrolling to the diamond can put another station under a stationary mouse.
    if(e.pointerType==='mouse'&&!e.buttons&&e.target.closest('.meter-station')&&mouseReady(e))
      return queueButtonHelp(e,'mouse',300)
    if(!hint) return
    if(hint.mode==='focus'&&!e.buttons) return queueButtonHelp(e,'mouse',300)
    if(hint.mode==='touch') {
      if(held&&Math.hypot(e.movementX,e.movementY)>0) queueButtonHelp(e,'mouse',300)
      return
    }
    if(hint.mode==='mouse') {
      hint.x=e.clientX
      hint.y=e.clientY
    }
  },true)
  document.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch') return
    lastTouch={x:e.clientX,y:e.clientY,until:performance.now()+500}
    if(!touch||touch.id!==e.pointerId) return
    if(e.timeStamp-touch.start>=500||moved(e,touch)) held=true
    if(!held) showLane(e.target)
    finishTouch()
  },true)
  document.addEventListener('click',e=>{
    if(held&&e.detail) {
      held=false
      e.preventDefault()
      e.stopImmediatePropagation()
    } else dismissButtonHelp()
  },true)
  document.addEventListener('contextmenu',e=>{
    if(touch&&!touch.native) e.preventDefault()
  },true)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&helpBubble.isConnected&&hint?.button.matches('.hover-summary')) e.stopPropagation()
    dismissButtonHelp()
  },true)
  document.addEventListener('pointercancel',finishTouch,true)
  window.addEventListener('blur',finishTouch)

  // A queued scroll can arrive after pointerover. Keep the timer while the
  // same control is under the mouse, and reposition a visible card with it.
  document.addEventListener('scroll',()=>{
    // Tabbing to a control can scroll it into view after focusin but before its help appears.
    if(hint?.mode==='focus'&&!helpBubble.isConnected) return
    if(hint?.mode==='mouse') refreshButtonHelp(hint.button)
    else dismissButtonHelp()
  },true)
  window.addEventListener('blur',dismissButtonHelp)
  window.addEventListener('resize',dismissButtonHelp)
}
