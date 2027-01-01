'use strict'

// Progress belongs to one company. Existing factories start with contextual tips and can replay the tour.
const coach=document.getElementById('coach')

registerLocale(`
Bedienhilfe|Control help|Aide à l’utilisation|Guida ai comandi|Ayuda de controles|操作ガイド|操作提示
Der Stern öffnet dein nächstes Ziel. Dort siehst du den Fortschritt und die nächsten Schritte.|Select the star to see your next goal, progress and next steps.|L’étoile affiche ton prochain objectif, ta progression et les étapes à suivre.|La stella mostra il prossimo obiettivo, i progressi e i passi successivi.|La estrella muestra tu próximo objetivo, el progreso y los pasos siguientes.|星を押すと、次の目標、進捗、次の手順が表示されます。|点按星标可查看下一个目标、进度和后续步骤。
Die Balken zeigen Zustand und Auslastung. Unter „Ausbau“ findest du die nächste Stufe.|The bars show condition and utilisation. Open Upgrades for the next level.|Les barres indiquent l’état et l’utilisation. Ouvre Améliorations pour voir le niveau suivant.|Le barre indicano lo stato e l’utilizzo. Apri Migliorie per vedere il prossimo livello.|Las barras indican el estado y el uso. Abre Mejoras para ver el siguiente nivel.|バーは状態と稼働率を示します。「改良」で次の段階を確認できます。|进度条显示设备状况和利用率。打开“升级”可查看下一级。
Hier siehst du den Stand. Tippe auf den Eintrag, um die Details zu öffnen.|This shows the current status. Select the entry for details.|Tu vois ici l’avancement. Touche l’entrée pour ouvrir les détails.|Qui vedi lo stato attuale. Tocca la voce per aprire i dettagli.|Aquí ves el estado actual. Toca la entrada para abrir los detalles.|ここで進捗を確認できます。項目をタップすると詳細が開きます。|这里显示当前进度。点按条目可查看详情。
`)

// Moving a tip into a narrow window changes the height of the observed window itself.
const hintLayout=new ResizeObserver(()=>requestAnimationFrame(placeHint))
function newHints(step=0) {
  return {step,seen:[],after:0,off:false}
}

// Reading a hint must never change a simulation snapshot or an older manual checkpoint.
let hintBook=newHints()
function storeHints() {
  if(!hasControl||!gameId) return
  try { localStorage.setItem(slotKey('hints'),JSON.stringify(hintBook)) }
  catch { /* Without storage keep tips for the current page. */ }
}
function loadHints(founding) {
  hideHint()
  try {
    const book=JSON.parse(readSlot('hints'))
    if(!founding&&book&&Number.isSafeInteger(book.step)&&book.step>=0&&typeof book.off==='boolean'&&
       Number.isFinite(book.after)&&Array.isArray(book.seen)&&book.seen.every(id=>typeof id==='string')) {
      hintBook=book
      return
    }
  } catch { /* A damaged preference does not affect the save. */ }
  hintBook=newHints(founding?0:1)
  storeHints()
}

function hideHint() {
  if(coach.hidden&&!coach.tip) return
  if(coach.tip?.host) hintLayout.unobserve(coach.tip.host)
  coach.anchor?.classList.remove('hint-target')
  coach.anchor=coach.tip=coach.game=null
  coach.hidden=true
  if(coach.parentNode!==document.body) document.body.append(coach)
}

function setHints(action) {
  hintBook.off=action==='off'
  if(action==='reset'||action==='tour') {
    $('#win-help')?.remove()
    if(action==='reset') hintBook=newHints()
    hintBook.step=0
    hintBook.replay=true
  }
  hideHint()
  storeHints()
}

// Keep a reading break between unsolicited tips. Opening a new tool always gets its own explanation.
function nextHint() {
  if(coach.game!==state||!hasControl) return
  if(!hintBook.off) {
    if(coach.tip.tour) {
      hintBook.step=1
      delete hintBook.replay
    }
    hintBook.after=state.time+4*Math.max(1,speed)
    storeHints()
  }
  hideHint()
  sceneDirty=true
}

// A new window, construction tool or inspection takes precedence over the background tour.
function panelAdvice(id,s) {
  switch(id) {
    case 'constraints': return tr('Wähle einen Eintrag oder eine Markierung in der Halle. Das Ausrufezeichen zeigt die Ursache, die Pfeile zeigen die Folgen.')
    case 'guide': return tr('Der Stern öffnet dein aktuelles Ziel. Über den Pfeil daneben kommst du zur Karriere und kannst das Ziel wechseln.')
    case 'career': return tr('Bild und Titel zeigen die Details. Dein Ziel bleibt, bis du es erreichst oder ein anderes wählst. Danach folgt automatisch das nächste.')
    case 'order': return actionHelp('orderList')+' '+actionHelp('queue','details')
    case 'help': return tr('Mit ▶ hältst du die Schicht an und startest sie wieder. Zieh die Karte und tippe Menschen oder Maschinen an.')
    case 'account': return tr('Die Kasse klingelt beim Bezahlen. Rot heißt, dass mehr Geld rausgeht als reinkommt. Öffne die Kurve für die Abrechnung.')
    case 'winter': return actionHelp('lotto','winter')
    case 'street': return actionHelp('askStreet','brand')
    case 'briefing': return tr('Kurzen Bericht anhören, dann direkt handeln oder eine Prämie geben.')
    case 'object': return selected?.type?constructionHelp(selected.type):actionHelp('panel','object')
    case 'worker': return actionHelp('worker')+' '+actionHelp('training')
    case 'market': return $('#win-market')?.classList.contains('overview')?actionHelp('boardOpen'):actionHelp('panel','market')
    case 'volumes': return actionHelp('volumes')
    case 'component': return actionHelp('component')
    case 'patents': return actionHelp('patentOffice')+' '+actionHelp('patentFile')
    case 'plant': return plantAt(s,siteIndex)?.owned?actionHelp('panel','fleet'):actionHelp('visit')
    case 'estate': return actionHelp('focusEstate')
    case 'press0': case 'press1': return tr('Die Balken zeigen Zustand und Auslastung. Unter „Ausbau“ findest du die nächste Stufe.')
    case 'product': return tr('Öffne eine Anfrage für Kosten und Preise. Erst mit der Annahme läuft die Lieferfrist.')
    case 'labTree': return actionHelp('labView','tree')+' '+actionHelp('labView','list')
    case 'labSheet': return actionHelp('labView','detach')
    case 'lab': return tr(s.research?'Der Balken füllt sich, während wir forschen. Ein Klick zeigt das laufende Projekt.':
      'Gelbe Felder kannst du erforschen. Folge den Linien zu den Voraussetzungen. Geld und Zeit stehen am Projekt.')
    case 'welcome': return tr('Das Original bleibt bis zur Auswahl geschützt.')
    case 'lost': return actionHelp('reset')
    default: return actionHelp('panel',id)
  }
}

function windowHint(win,s) {
  // Production has its own contextual Hilde bubble, including on visits from the planner.
  if(win.dataset.kind==='production') return
  if(inWorkerTalk(win)) return {key:'panel:worker:talk',host:win,
    text:actionHelp('interview','company')+' '+actionHelp('interview','idea')}
  const id=win.dataset.kind
  if(visibleLabPreview(win)) return {key:'panel:'+id,host:win,
    text:tr('Tippe auf eine Station, um ihre Leistung zu prüfen. „Zum Ausbau“ zeigt dir die Maschine, ohne etwas zu kaufen.')}
  const variant=id==='object'?selected?.type:id==='overlays'?overlay:id==='audit'?waitingFor?.authority:
    id==='visit'?s.visit?.stage:id==='plant'&&plantAt(s,siteIndex)?.owned?'owned':null
  const key='panel:'+id+(variant?':'+variant:'')
  const text=id==='overlays'&&overlay!=='Keine'?actionHelp('overlay',overlay.split('+')[0]):panelAdvice(id,s)
  return {key,host:win,text}
}

// The founding tip expires when the material has reached the trolley. A replay uses today's goal.
function foundingHint(s) {
  const opening=s.job&&!s.deliveries&&s.network.holiday==='offen'
  const first=opening&&!s.cart.stopped&&!s.cart.waits&&!s.packed&&!s.delivered&&s.talks&&s.doors.size===1
  if(!first&&!hintBook.replay) {
    hintBook.step=1
    storeHints()
    return
  }

  // Hilde introduces the running shift. Keep the route available before play and on explicit replay.
  if(!hintBook.replay&&(speed||!s.guidance?.welcome)) return
  const title=opening?openingCaption(s.job):guideGoal(s)
  const text=panelAdvice('guide',s)+(opening?'\n'+tr('24 Stück bis Ende Dezember bringen 32 M extra.')+' '+tr(machineRoute(s)):'')
  return {key:'tour:0',anchor:$('#guide'),title:tr(title),text,tour:true}
}

function surfaceHint(s) {
  if(decisionDesk.open) return windowHint(decisionDesk.querySelector('.window'),s)
  if(activeMenu) return {key:'supplierList',host:activeMenu,text:actionHelp('supplierList')}
  if(floorPlan?.visit) return windowHint(panels.lastElementChild,s)
  if(floorPlan&&!project) {
    if(floorPlan.confirmExit) return

    // Introduce rotation before the first drag, including in companies that already saw selection help.
    if((floorPlan.selection||floorPlan.target)&&canRotate()) {
      return {key:'plan:rotate',host:$('#planner'),text:moveHelp()}
    }
    const text=floorPlan.target?actionHelp('relocate'):building==='plot'?actionHelp('mapLots'):building?constructionHelp(building):actionHelp('edit',floorPlan.mode)
    return {key:'plan:'+(building||floorPlan.mode),host:$('#planner'),text}
  }
  if(building) {
    const anchor=floorPlan?$('#project'):$('#tools button.active')||$('#tools')
    if(building==='plot') return {key:'build:plot',anchor,title:tr('Bauland'),text:actionHelp('mapLots')}
    return {key:'build:'+building,anchor,title:tr(buildables[building][0]),text:constructionHelp(building)}
  }
  if(coach.tip?.replay&&panels.lastElementChild===coach.tip.host) return replayEvent(s,coach.tip.key)
  if(panels.lastElementChild) return windowHint(panels.lastElementChild,s)
  if(hintBook.off||s.lost) return
  if(worksHome.hasAttribute('aria-haspopup')&&(coach.tip?.key==='event:works'||!hintBook.seen.includes('event:works')))
    return worksHint()
  if(coach.tip?.key==='controls'&&!speed) return coach.tip
  if(!hintBook.step) {
    const intro=foundingHint(s)
    if(intro) return intro
  }
  if(coach.tip?.event||s.time>=hintBook.after) return eventHint(s)
}

// Explain the control at its first appearance. Decisions belong in the office or on the floor.
function eventHint(s) {
  // The first batch already has a goal and live notices. Leave the floor clear until dispatch.
  if(!s.deliveries&&s.job) return

  // On a phone the notice itself owns the next action. Leave its explanation in Help.
  if((innerWidth<=760||innerHeight<=490)&&!notificationShelf.hidden) return
  return availableEvents(s,key=>coach.tip?.key===key||!hintBook.seen.includes(key)).next().value
}

// Recheck the underlying condition so old advice disappears when the problem is solved.
function replayEvent(s,id) {
  const tip=availableEvents(s,key=>key===id).next().value
  if(tip) return {...tip,replay:true,host:$('#win-help')}
}

function eventButtons(s) {
  // A deferred tip is still available by name. Reading the list never marks it as seen.
  const buttons=new Map()
  for(const tip of availableEvents(s,key=>!buttons.has(key))) {
    buttons.set(tip.key,button(properName('? '+tip.title),'recall:'+encodeURIComponent(tip.key)))
  }
  return buttons.size?group(...buttons.values()):''
}

// A majority purchase and a completed build unlock the same control, once per company.
function worksHint() {
  return {key:'event:works',event:true,anchor:worksHome,title:tr('Werke'),
    text:tr('Mit dem Haus wechselst du Werk und Leiste. Orange und Rot warnen vor Problemen in anderen Werken.')+' '+tr('Am Titel ziehen, um das Fenster offen zu halten.')}
}

function* availableEvents(s,include) {
  const fresh=key=>include('event:'+key)
  const tip=(id,anchor,title,text)=>({key:'event:'+id,event:true,anchor,title:tr(title),text})
  if(fresh('works')&&worksHome.hasAttribute('aria-haspopup')) yield worksHint()

  // Production, finance and suppliers already have advice anchored to their own controls.
  for(const band of notificationShelf.querySelectorAll('.alarm')) {
    const [event,authority]=band.dataset.event.split(':')
    if(!['incident','accident','strike','vacancy','audit'].includes(event)) continue

    // The shelf leads with the repair. Keep its issuing authority searchable in Help.
    const task=band.querySelector('strong').textContent
    const title=event==='audit'&&inspectionTasks[authority]?tr(authority)+' · '+task:task
    const id=event==='incident'||event==='accident'?s.incident?.kind:event
    if(id&&fresh(id)) yield tip(id,band,title,buttonHelp(band.querySelector('button')))
  }
  if(s.money<0&&fresh('debit')) yield tip('debit',$('header [data-panel=bank]'),'Hausbank',actionHelp('panel','bank'))
  if(s.cart.stopped&&fresh('jam')) yield tip('jam',toolButton('constraints'),'Durchgang blockiert',panelAdvice('constraints',s))
  if(!worksId&&s.embargo===s.vendor&&fresh('embargo')) yield tip('embargo',$('[data-deal=purchase]'),'Lieferantenpleite',actionHelp('supplierList'))
  if(s.completedResearch!=null&&fresh('invention')) yield tip('invention',$('[data-deal=lab]'),'Serienreif',
    tr('Der grüne Haken führt direkt zum neuen Produkt, zur Bauvorschau oder zum verbesserten Verfahren.'))
  if(s.lastBill&&s.lastBill.due>s.month&&fresh('invoice')) yield tip('invoice',$('#account'),'Letzte Lieferung',
    tr('Die Ware ist raus. Viele Kunden zahlen erst später. Hier siehst du, wann das Geld kommt.'))
  if(!worksId&&s.orderQueue.length&&fresh('queue')) yield tip('queue',$('#counter'),'Vorgemerkt',
    tr('Neue Aufträge kommen ans Ende der Liste. Die Lieferfrist läuft ab Annahme.'))
  if(!worksId&&s.reorderProduct!=null&&s.time-s.lastReceipt<8&&fresh('receipt')) yield tip('receipt',$('[data-deal=purchase]'),'Anlieferung',
    tr('Das Material ist da! Vergleiche hier Preis und Lieferzeit. Erst wenn du eine Menge wählst, kaufst du ein.'))
  if(s.research&&fresh('research')) yield tip('research',$('[data-deal=lab]'),'Forschung',
    tr('Der Balken füllt sich, während wir forschen. Ein Klick zeigt das laufende Projekt.'))
  if(s.presses.some(p=>p.service>0)&&fresh('service')) yield tip('service',toolButton('overlays'),'Wartung',actionHelp('panel','overlays'))
  if(s.air) {
    if(fresh('smog')&&s.workers.some(w=>workerAir(s,w)[0]>=coughLevel))
      yield tip('smog',$('[data-tool=overlays]'),'Abgase',actionHelp('overlay','Abluft'))
    if(fresh('heat')&&s.workers.some(w=>workerAir(s,w)[1]>=sweatLevel))
      yield tip('heat',$('[data-tool=overlays]'),'Hitze',actionHelp('overlay','Hitze'))
  }
  if(s.water.pollution>0&&fresh('water')) yield tip('water',toolButton('overlays'),'Abwasser',actionHelp('panel','water'))
  if(s.taxesDue&&fresh('tax')) yield tip('tax',$('#account'),'Steuern',actionHelp('panel','tax'))
  if(s.listing&&fresh('board')) yield tip('board',$('#account'),'Aufsichtsrat',actionHelp('panel','exchange'))
  if(s.patents&&Object.keys(s.patents.cases).length&&fresh('patent'))
    yield tip('patent',$('[data-deal=lab]'),'Patentbüro',actionHelp('patentCase'))
  if(s.estate?.level&&fresh('estate')) yield tip('estate',$('[data-tool=region]'),'Anwesen',actionHelp('panel','office'))
  if(purchasedPlots(s)&&fresh('plot')) yield tip('plot',toolButton('hall'),'Halle',actionHelp('construct','hall'))
  if(s.remodel&&fresh('remodel')) yield tip('remodel',$('#planToggle'),'Umbau',actionHelp('edit','order'))
  if(s.applicants.length&&fresh('hire')) yield tip('hire',$('header [data-panel=crew]'),'Bewerbungen',actionHelp('panel','hire'))
  if(s.union&&fresh('union')) yield tip('union',$('header [data-panel=crew]'),'Gewerkschaft',actionHelp('panel','union'))
  if(s.crisis&&fresh('crisis')) yield tip('crisis',$('header [data-panel=paper]'),'Wirtschaftskrise',actionHelp('panel','paper'))
  if(s.shortage&&fresh('shortage')) yield tip('shortage',$('header [data-panel=market]'),'Lieferengpass',actionHelp('supplierList'))

  // A new kind of business or a changed decision gets one introduction, independent of company and route IDs.
  for(const btn of $('#deals').children) {
    const item=btn.deal
    if(!item||['order','purchase','cash','lab'].includes(item.key)) continue
    const type=item.key.split(':')[0]
    const key=type+':'+item.title
    if(!fresh(key)) continue
    yield tip(key,btn,item.title,tr('Hier siehst du den Stand. Tippe auf den Eintrag, um die Details zu öffnen.'))
  }
}

function hintClamp(n,min,max) {
  return Math.max(min,Math.min(n,max))
}

// Map and toolbar tips normally stay near the pointer. Yield to a window in their path.
function placeTooltip(note,anchor,button,touch) {
  note.style.maxWidth=''
  const w=note.offsetWidth,h=note.offsetHeight
  const above=anchor.top-h-8,below=anchor.bottom+8
  const x=button?anchor.left+(anchor.width-w)/2:anchor.left+14

  // In the newspaper the headline begins immediately below the page arrows.
  const preferAbove=touch||button?.closest('.extra-nav')
  const y=button?(preferAbove&&above>=5||below+h>innerHeight-5?above:below):anchor.top+18
  const left=hintClamp(x,5,innerWidth-w-5),top=hintClamp(y,5,innerHeight-h-5)
  let host=button?.closest('.window,.deal-menu,dialog,#planner,#catalogue')
  if(!host&&(activeMenu||panels.childElementCount)) {
    host=[activeMenu,...panels.children].find(el=>{
      if(!el||el.classList.contains('stowed')) return false
      const r=el.getBoundingClientRect()
      return left<r.right&&left+w>r.left&&top<r.bottom&&top+h>r.top
    })
  }
  if(host&&placeByPanel(note,host,anchor)) return

  // On a landscape phone the planner fills both sides. Keep the held tile visible.
  if(host?.id==='catalogue'&&buildExamples[button?.dataset.plan]&&above<5&&below+h>innerHeight-5&&innerWidth-anchor.right>=230) {
    note.style.maxWidth=Math.min(w,innerWidth-anchor.right-13)+'px'
    note.style.left=anchor.right+8+'px'
    note.style.top=hintClamp(anchor.top,5,innerHeight-note.offsetHeight-5)+'px'
    return
  }

  // On a phone the toolbar can use the whole row. Leave period switches tappable.
  if(button?.closest('.production-desk,.floor-period')&&host) {
    const panelTop=host.getBoundingClientRect().top
    if(panelTop-h>14) {
      note.style.left=left+'px'
      note.style.top=panelTop-h-8+'px'
      return
    }
  }
  note.style.left=left+'px'
  note.style.top=top+'px'
}

// Both first-use tips and hover help can use the space alongside the active window.
function placeByPanel(note,host,anchor,box=host.getBoundingClientRect(),blocks=[]) {
  const modal=host.closest('dialog')
  const area=modal?{top:0,bottom:innerHeight}:$('main').getBoundingClientRect()
  const gap=note===coach?18:9
  const x=anchor.left+anchor.width/2,y=anchor.top+anchor.height/2
  const obstacles=modal?'#coach':'.window:not(.stowed),.deal-menu,#tools,#layerMenu,#notifications,#planner,#catalogue,#moveHandle,.zoom,#coach,.meter-note:not([hidden])'
  let west=box.left,east=box.right
  for(const el of (modal||document).querySelectorAll(obstacles)) {
    if(el===note||el===host) continue
    const r=el.getBoundingClientRect()
    if(!r.width||!r.height) continue
    blocks.push(r)

    // Include the visible steps of a stack, leaving both older titles and pinned comparisons clear.
    if(el.matches('.window')&&r.left<box.right&&r.right>box.left&&r.bottom>box.top&&r.top<box.bottom) {
      west=Math.min(west,r.left)
      east=Math.max(east,r.right)
    }
  }

  // Try the closest side first. A narrow gutter can still fit a wrapped explanation.
  const sides=x-west<east-x?['right','left']:['left','right']
  const edges=host===world&&pointer.over?.marker?['top',...sides,'bottom']:[...sides,'top','bottom']
  for(const edge of edges) {
    const side=edge==='left'||edge==='right'
    const room=edge==='left'?innerWidth-east-gap:edge==='right'?west-gap:innerWidth
    if(room<216) continue
    note.style.maxWidth=Math.min(host===world?452:320,Math.floor(room)-6)+'px'
    const w=note.offsetWidth,h=note.offsetHeight
    const left=edge==='left'?east+gap:edge==='right'?west-w-gap:hintClamp(x-w/2,6,innerWidth-w-6)
    const top=edge==='top'?box.bottom+gap:edge==='bottom'?box.top-h-gap:hintClamp(y-h/2,area.top+6,area.bottom-h-6)

    // Slide past a notice or a second window without covering its controls.
    const offsets=[0]
    for(const r of blocks) {
      if(side) offsets.push(r.bottom+7-top,r.top-7-h-top)
      else offsets.push(r.right+7-left,r.left-7-w-left)
    }
    for(const shift of offsets.sort((a,b)=>Math.abs(a)-Math.abs(b))) {
      const u=side?left:left+shift,v=side?top+shift:top
      if(u<6||u+w>innerWidth-6||v<area.top+6||v+h>area.bottom-6) continue
      if(side?v>box.bottom-18||v+h<box.top+18:u>box.right-18||u+w<box.left+18) continue
      if(blocks.some(r=>u<r.right+6&&u+w>r.left-6&&v<r.bottom+6&&v+h>r.top-6)) continue
      note.style.left=u+'px'
      note.style.top=v+'px'
      if(note===coach) {
        note.dataset.edge=edge
        note.style.setProperty('--point',hintClamp(side?y-v:x-u,22,(side?h:w)-22)+'px')
      }
      return true
    }
  }
  note.style.maxWidth=''
  delete note.dataset.edge
  return false
}

// Each caption points to the object in a 580 × 300 crop from the running game.
const buildExamples={
  dock:['Zufahrt',213,244],
  crane:['Rollenbahn',350,141],
  store:['Rohstoffe',253,90],
  buffer:['+'+rackSize+' Plätze',270,173],
  conveyor:['Förderband',301,208],
  path:['Fußweg',299,225],
  spares:['Wartung',252,95]
}
function setBuildExample(figure,type) {
  const example=buildExamples[type]
  figure.hidden=!example
  if(!example) return
  const [label,x,y]=example
  figure.dataset.part=type
  figure.style.setProperty('--pin-x',x/580*100+'%')
  figure.style.setProperty('--pin-y',y/300*100+'%')
  setLabel(figure.firstElementChild,tr(label))
}
function showBuildExample(tip) {
  const type=tip.recalled&&tip.host?.id==='planner'&&tip.key==='plan:'+building&&building
  const figure=coach.querySelector('figure')
  setBuildExample(figure,type)
  if(figure.hidden) return
  setLabel(coach.querySelector('small'),tr('Bedienhilfe')+' · '+tr(buildables[type][0]))
  coach.querySelector('.advice').scrollTop=0
}

// A fixed bubble follows the highlighted control. Use the paging arrow for an off-screen deal.
function placeHint() {
  if(!coach.isConnected||coach.hidden) return
  const tip=coach.tip
  if(tip?.host) {
    coach.classList.remove('inline')
    const key=tip.host.querySelector('[data-hint=recall]')
    const help=(key.offsetWidth?key:tip.host.querySelector('[data-action=windowOptions]')||key).getBoundingClientRect()
    if(placeByPanel(coach,tip.host,help)) return

    // On a full-width phone keep the tip in the layout so it never covers an action.
    coach.classList.add('inline')
    coach.style.setProperty('--point',help.left+help.width/2-coach.getBoundingClientRect().left+'px')
    return
  }
  if(!tip?.anchor) return
  let anchor=tip.anchor
  let box=anchor.getBoundingClientRect()
  if(anchor.parentElement===$('#deals')) {
    const strip=$('#deals').getBoundingClientRect()
    if(box.left<strip.left-1) anchor=$('#earlierDeals')
    if(box.right>strip.right+1) anchor=$('#laterDeals')
    box=anchor.getBoundingClientRect()
  }
  coach.anchor?.classList.remove('hint-target')
  coach.anchor=anchor
  anchor.classList.add('hint-target')

  // A scrolled-out alarm has no usable anchor. Place visible alarms beside the entire list.
  if(anchor.parentElement===notificationShelf) {
    const shelf=notificationShelf.getBoundingClientRect()
    if(box.top<shelf.top||box.bottom>shelf.bottom||!placeByPanel(coach,notificationShelf,box)) hideHint()
    return
  }
  const side=anchor.closest('#tools')||anchor===worksHome&&worksMenu.classList.contains('side')
  const below=box.top<innerHeight/2
  const x=box.left+box.width/2,y=box.top+box.height/2
  const zoom=$('.zoom').getBoundingClientRect()

  // Keep the welcome clear of the construction tools and both rows of phone controls.
  const edge=anchor.closest('header,footer')?.getBoundingClientRect()||box
  const tucked=tip.tour&&innerWidth>=520&&innerHeight<=490
  coach.classList.toggle('tucked',!!tucked)
  const gap=tucked?4:16
  if(tip.tour) coach.style.setProperty('--tour-space',Math.floor(zoom.top-edge.bottom-gap-6)+'px')
  const width=coach.offsetWidth,height=coach.offsetHeight
  const end=innerWidth-width-6
  const start=anchor.id==='guide'?Math.min(end,$('#tools').getBoundingClientRect().right+6):
    anchor.dataset.deal&&innerWidth>760?Math.min(box.right-24,zoom.right+4):6

  // Point at the right edge of the goal so a tall welcome leaves the starting presses accessible.
  const preferred=side?box.right+17:tip.tour?box.right-32:x-width/2
  const left=tucked?end:hintClamp(preferred,Math.max(6,start),end)
  const limit=left<zoom.right?zoom.top:innerHeight
  const top=hintClamp(side?y-height/2:below?edge.bottom+gap:edge.top-height-gap,6,limit-height-6)
  coach.dataset.edge=side?'left':below?'top':'bottom'
  coach.classList.toggle('corner',!side&&!below&&x<left)
  coach.style.left=left+'px'
  coach.style.top=top+'px'
  coach.style.setProperty('--point',hintClamp(side?y-top:x-left,24,(side?height:width)-24)+'px')
}

function showHint(s,tip) {
  hideHint()
  coach.game=s
  coach.tip=tip
  coach.lang=language
  coach.dataset.topic=tip.key
  delete coach.dataset.edge
  coach.style.maxWidth=''
  coach.className=tip.host?'panel-hint':''
  if(tip.host) {
    const head=tip.host.querySelector('.title,.plan-head')
    if(!head) return hideHint()
    head.after(coach)
    hintLayout.observe(tip.host)
  }
  const ask=coach.querySelector('[data-hint=ask]')
  const show=tip.host?.parentElement===panels&&!tip.host.handbook&&tip.host.dataset.kind!=='lost'
  ask.hidden=!show
  if(show) setLabel(ask,tr(questionAt(s,tip.host)?'Frag Hilde':'Nachschlagen'))
  setLabel(coach.querySelector('small'),tr('Bedienhilfe'))
  setLabel($('#coachTitle'),tip.title||'')
  setLabel(coach.querySelector('p'),tip.text)
  showBuildExample(tip)
  const dismiss=coach.querySelector('.dismiss')
  dismiss.dataset.hint=tip.tour?'skip':'close'
  dismiss.setAttribute('aria-label',tr(tip.tour?'Einführung überspringen':'Schließen'))
  setLabel(coach.querySelector('[data-hint=off]'),tr('Tipps aus'))
  setLabel(coach.querySelector('[data-hint=next]'),tr('Alles klar'))
  coach.hidden=false
  placeHint()
  if(!coach.hidden&&!tip.tour&&!hintBook.off&&!hintBook.seen.includes(tip.key)) {
    hintBook.seen.push(tip.key)
    storeHints()
  }
}

function updateHints(s,manual=false) {
  if(coach.game&&coach.game!==s) hideHint()
  if(!worksMenu.hidden&&!worksMenu.classList.contains('idle')) return hideHint()
  if(!manual&&(!officeCard.hidden||!partyCard.hidden||panels.lastElementChild?.handbook)) return hideHint()
  if(!hasControl||registry.open||protectedSlot||document.hidden) return hideHint()

  // Preserve the current tip under the modal so it can reappear in the newly selected language.
  if(games.open&&!coach.tip) return

  if(!manual&&!coach.tip&&hintBook.off) return
  const tip=surfaceHint(s)
  if(!tip?.text||tip.anchor?.hidden) return hideHint()
  if(!manual) {
    const current=coach.tip

    // Only the linked review already has an introduction. A parked call must not suppress tool help.
    if(!current&&tip.key==='panel:constraints'&&s.guidance?.call?.topic==='reading') return

    // Never let the automatic welcome obscure an alarm or the place the player just located.
    if(tip.tour&&!hintBook.replay&&(notificationShelf.urgent||!inDistrictView(6,5,0))) return hideHint()

    // On a short desk even one more paragraph pushes the first action out of the window.
    const panel=tip.host?.dataset.kind
    const readingMemory=panel==='career'&&tip.host.querySelector('[data-fold=memories][open]')
    if((readingMemory||tip.host?.classList.contains('map-preview'))&&
       !(current?.recalled&&current.host===tip.host)) return hideHint()
    const reading=decisionDesk.open||floorPlan?.compare||tip.host?.classList.contains('paper')||['guide','patents','help'].includes(panel)||panel&&innerHeight<=420
    if(reading&&!(current?.key===tip.key&&current.host===tip.host)) return hideHint()
    if(current?.key===tip.key) {
      // Starting a project or changing an alarm's remedy can change the advice on the same control.
      if(coach.isConnected&&current.host===tip.host&&current.anchor===tip.anchor&&coach.lang===language&&
        current.title===tip.title&&current.text===tip.text) return
      tip.recalled=current.recalled
    } else if(hintBook.off||hintBook.seen.includes(tip.key)) return hideHint()
  }
  if(manual) tip.recalled=true
  showHint(s,tip)
}

function hintKeys(e) {
  if(e.key==='?'&&!e.ctrlKey&&!e.metaKey&&!e.altKey) {
    e.preventDefault()
    if(!e.repeat) {
      if(activeMenu||panels.childElementCount||decisionDesk.open||building||floorPlan) updateHints(state,true)
      else openPanel('help')
    }
    return true
  }
  if(e.code==='Space'&&(coach.contains(e.target)||e.target.dataset?.hint)) return true
  if(coach.hidden) return false
  if(e.key!=='Escape'||e.repeat||coach.tip.host||building) return false
  nextHint()
  return true
}

// Replay works even on an older save or when automatic tips are switched off.
function addHintButton(head) {
  const button=document.createElement('button')
  button.type='button'
  button.dataset.hint='recall'
  button.textContent='?'
  button.setAttribute('aria-label',tr('Tipp anzeigen'))
  button.onclick=e=>{
    e.stopPropagation()
    const win=head.closest('.window')
    if(win?.parentElement===panels) {
      panels.append(win)
      arrangeDesk()
    }
    updateHints(state,true)
  }

  // Keep the help key first and the close or collapse key last, including in keyboard order.
  head.insertBefore(button,head.querySelector(':scope > button'))
}

function hintPlaybackPause() {
  if(hintBook.off||hintBook.seen.includes('controls')||!hasControl||
     panels.childElementCount||building||activeMenu||decisionDesk.open) return
  nextHint()
  showHint(state,{key:'controls',anchor:$('.speeds'),title:tr('Zeitsteuerung'),text:panelAdvice('help',state)})
}

function installHints() {
  addHintButton(supplierMenu.querySelector('.title'))
  coach.onclick=e=>{
    e.stopPropagation()
    const action=e.target.closest('button')?.dataset.hint
    if(!action||!hasControl||coach.game!==state) return
    if(action==='ask') {
      const {host}=coach.tip
      const topic=questionAt(state,host)
      nextHint()
      return askAtDesk(state,host,topic)
    }
    if(action==='off') setHints('off')
    else nextHint()
    updateUI(true)
  }
  document.addEventListener('click',e=>{
    if(coach.anchor?.contains(e.target)&&coach.anchor===coach.tip.anchor) nextHint()
  },true)
  $('#deals').addEventListener('scroll',placeHint)
  $('#tools').addEventListener('scroll',placeHint)
  hintLayout.observe(coach)
  hintLayout.observe(notificationShelf)
  notificationShelf.addEventListener('scroll',placeHint)
  window.addEventListener('resize',placeHint)
}
