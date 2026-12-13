'use strict'

// The company carries unresolved messages. Only the short-lived information belongs to this tab.
const inboxes=new WeakMap()
const notificationShelf=document.getElementById('notifications')
const nextNotice=document.getElementById('nextNotice')
const infoLifetime=30000
const noticeRank={critical:4,warning:3,success:2,info:1}
const noticeCaptions={
  worker:'Akte',safety:'Arbeitsschutz',guide:'Hilfe',archive:'Chronik',account:'Kasse',cash:'Kasse',bank:'Bank',hire:'Bewerbungen',market:'Einkauf',
  management:'Werksbericht',region:'Werke',land:'Bauland',overlays:'Ansichten',order:'Auftrag',shift:'Belegschaft',press0:'Wartung',
  press1:'Wartung',tax:'Steuern',water:'Hafen & Umwelt',audit:'Prüfbericht',fleet:'Fuhrpark',rail:'Gleisanschluss'
}
let noticeTimer,noticeDeadline

// Use the simulation tick, independent of speed, pause, redraws or time spent away.
function celebrationTitle(events) {
  const keys=events.map(n=>n.key)
  const takeovers=keys.filter(key=>key.startsWith('takeover:')).length
  if(takeovers>1) return takeovers+' neue Mehrheiten'
  if(keys.includes('thousand')&&keys.includes('career:lead')) return 'Stück Nr. 1.000 und Platz eins!'
  if(keys.includes('invoice')&&keys.includes('receipt')) return 'Geliefert und bezahlt!'
  if(keys.includes('invoice')&&keys.includes('career:brand')) return 'Erste Lieferung unter eigener Marke'
  return events.length+' Erfolge auf einmal'
}

// Keep every original notice in the save. Undated legacy cards and actionable warnings stay separate.
function* noticeStories(board=[]) {
  const batches=new Map()
  for(const n of board) if(n.time!==undefined) {
    if(!batches.has(n.time)) batches.set(n.time,[])
    batches.get(n.time).push(n)
  }
  for(const n of board) {
    const events=batches.get(n.time)
    if(!events||events.length===1) yield n
    else if(events.at(-1)===n) yield {key:'moment:'+n.time,text:celebrationTitle(events),level:'success',panel:'archive',events}
  }
}

// Show the chosen story above the chronicle. A follow-up opens its usual window on the same stack.
function celebrationPage(item) {
  if(!item?.events) return ''
  const {events}=item
  const destinations=new Set(events.map(n=>n.panel))
  const links=[...destinations].filter(id=>id!=='archive'&&Object.hasOwn(titles,id))
  const sameMonth=events.every(n=>n.month===events[0].month)
  return '<section class="diary-entry celebration"><h3>'+item.text+'</h3>'+
    (sameMonth?'<small>'+dateAt(events[0].month)+'</small>':'')+
    events.map(n=>paragraph((sameMonth?'':'<strong>'+dateAt(n.month)+'</strong> · ')+properName(tr(n.text)))).join('')+
    (links.length?group(...links.map(id=>link(titles[id],id))):'')+'</section>'
}

// Do not print the selected lines twice. The original journal stays intact when the card is dismissed.
function noticeArchive(s,item) {
  const journal=s.messages.filter(m=>!item?.events?.some(n=>n.time===m.time&&n.text===m.text))
  const empty=!s.messages.length&&!s.chronicle?.length&&!item
  return celebrationPage(item)+memoryArchive(s)+(s.chronicle?diaryArchive(s):'')+
    (empty?'Noch keine Meldungen.':journal.map(m=>paragraph('<strong>'+dateAt(Math.floor(m.time/MONTH))+'</strong> · '+m.text)).join(''))
}

function inbox(s) {
  if(!inboxes.has(s)) inboxes.set(s,{notes:new Map(),deadlines:new Map()})
  const box=inboxes.get(s)

  // Reconcile on a new issue, acknowledgement or load, never replay the entire journal.
  if(box.board!==s.noticeBoard) {
    for(const n of box.notes.values()) if(!n.until) box.notes.delete(n.key)
    for(const n of noticeStories(s.noticeBoard)) box.notes.set(n.key,n)
    box.board=s.noticeBoard
  }
  return box
}

onInfo=(s,text,panel,key)=>{
  const items=inbox(s).notes
  if(items.has(key)&&!items.get(key).until) return
  items.delete(key)
  items.set(key,{text,level:'info',panel,key,until:performance.now()+infoLifetime})
}

// The alarm shelf and the optional guide offer the same immediate aid.
function emergencyNotices(s) {
  const actions=[]
  const add=(key,title,detail,panel,caption)=>actions.push({key,level:'critical',title,detail,panel,caption})
  const event=s.incident
  if(event?.victim!==undefined) {
    add('accident',event.kind+' · '+event.name,'Stillstand · noch '+countdown(event.until-s.time)+' s','safety','Erste Hilfe')
  } else if(event) {
    add('incident',event.kind+(event.kind==='Feuer'?' · '+s.presses[0].name:''),
      'Stillstand · noch '+countdown(event.until-s.time)+' s',null,'Soforthilfe · '+mark(event.cost))
  }
  const delegate=s.strike&&unionRepresentative(s)
  if(delegate) add('strike','Streik',delegate.name+' wartet','union','Verhandeln')
  return actions
}

// Rebuild outstanding actions from the simulation, including after loading an older save.
// Opening a window is never in itself a resolution.
function outstandingNotices(s,report) {
  const actions=[]
  const add=(key,level,title,detail,panel,caption)=>actions.push({key,level,title,detail,panel,caption})
  const exceptions=executiveExceptions(s),first=exceptions[0]
  if(first) {
    const effect=first.role==='staff'?'Personal fehlt':first.role==='buying'?'Ohne Nachschub droht Stillstand.':first.role==='technical'?'Ausfall droht':'Auftrag wartet'
    const extra=exceptions.length>1?' +'+(exceptions.length-1):''
    add('management','warning',siteAt(s,first.id).name+' · '+first.issue+extra,
      effect+' · '+unitMark(first.cost),'management','Werksbericht')
  }
  if(s.incident||s.strike) actions.push(...emergencyNotices(s))
  const appeal=s.mayor?.appeal
  if(collectingDonations(s,appeal)&&!appeal.answer) {
    const cause=townCauses[appeal.kind]
    add('appeal:'+s.month,'warning',cause.title,mark(cause.cost)+' · Frist bis '+dateAt(appeal.opened+appealDuration-1),'mayor','Rathaus')
  }

  // A new contract can start or end while the neighbour still needs capital.
  for(const p of allPlants(s)) {
    const risk=rescueRisk(s,p)
    if(risk) {
      const key='rescue:'+p.id+':'+p.rival.deal.until
      const text='Geldnot · '+risk+'\n'+siteFor(p).name
      actions.push({key,level:'warning',text,panel:'plant',plantId:p.id})
    }

    // Threats and actual restrictions are different events. Resolve both from the live company.
    const d=boycottAt(s,p)
    if(!d||p===pendingBoycott(s)) continue
    const key='boycott:'+p.id+':'+d.until
    const audit=d.kind==='pressure'?boycottAudit(s,p):Infinity
    const status=audit<d.until?'Boykottdrohung · Prüfung · '+dateAt(audit):boycottHeadline(d)
    const text=status+'\n'+siteFor(p).name+' · '+boycottTrade(s,p)
    actions.push({key,level:'warning',text,panel:'plant',plantId:p.id})
  }
  const contact=approachedWorker(s)
  if(contact) {
    const a=s.network.approach
    add('approach',a.due<=s.month+1?'critical':'warning','Fragwürdiges Angebot',
      contact.name+' · '+dateAt(a.due),'worker','Akte')
  }
  if(s.money<0) add('debit','critical','Kasse · '+unitMark(s.money),cashWarning(s),'bank','Bank')
  if(s.embargo===s.vendor) add('supplier','critical','Lieferant gesperrt',vendors[s.vendor],'market','Einkauf')
  if(s.listing&&s.listing.trust<=boardRules(s.listing.outside).penalty) {
    add('board','critical','Letzte Warnung des Aufsichtsrats','Vertrauen · '+s.listing.trust+' %','exchange','Börse')
  }

  // Distinct authorities can have different deadlines. Show the earliest active one for each.
  if(s.checks.length) {
    const faults=problems(s),seen=new Set()
    for(const {authority,due} of [...s.checks].sort((a,b)=>a.due-b.due)) {
      if(!faults[authority]||seen.has(authority)) continue
      seen.add(authority)
      add('audit:'+authority,due<=s.month+1?'critical':'warning',authority,'Frist bis '+dateAt(due),'audit','Prüfbericht')
    }
  }

  // Share the guide's rules for blocked production. Do not duplicate its cart and staff reports.
  const problem=workProblem(s,report)
  if(problem&&problem.action!=='find'&&problem.action!=='panel:crew'&&
     !(problem.action==='panel:bank'&&s.money<0)&&!(problem.action==='followGoal:market'&&s.embargo===s.vendor)) {
    const [command,target]=problem.action.split(':')
    const panel=command==='panel'||target==='market'?target:'guide'
    add('production','critical',problem.title,problem.tip,panel,panel==='guide'?'Hilfe':problem.label)
  }
  if(s.vacancies) add('vacancy','info','Personal fehlt',s.vacancies,'crew','Belegschaft')
  return actions
}

function alarmCard() {
  const card=document.createElement('aside')
  card.className='alarm'
  card.innerHTML='<div><strong></strong><span></span></div><button></button>'
  return card
}

function showAlarm(card,item,s) {
  const {title,detail,panel,caption,level}=item
  const action=card.querySelector('button')
  alertLevel(card,level)
  setLabel(card.querySelector('strong'),tr(title))
  setLabel(card.querySelector('span'),tr(detail))
  setLabel(action,tr(caption))
  const description=tr(title)+' · '+tr(detail)
  if(action.getAttribute('aria-description')!==description) action.setAttribute('aria-description',description)
  if(panel) {
    if(item.key==='approach'&&!action.onclick) action.onclick=()=>{personIndex=state.workers.indexOf(approachedWorker(state))}
    if(action.dataset.panel!==panel) action.dataset.panel=panel
    return
  }

  // A stale gesture must not pay for a different emergency.
  const event=s.incident
  const disabled=s.money<event.cost
  if(action.disabled!==disabled) action.disabled=disabled
  if(card.event===event) return
  card.event=event
  action.onclick=()=>{
    if(s===state&&s.incident===event) respondToIncident(s)
    updateUI(true)
  }
}

function noticeCard() {
  const card=document.createElement('div')
  card.className='memo'
  card.innerHTML='<button class="notice"><span></span></button><button class="clear-notice">×</button>'
  return card
}

function showNotice(card,item) {
  const prior=card.item
  const unlocked=item.key==='standards'&&item.retrofits&&machineOfferCount(state,item.retrofits)
  if(card.unlocked===unlocked&&card.language===language&&prior?.text===item.text&&prior.level===item.level&&prior.panel===item.panel&&
     prior.events===item.events) return
  card.unlocked=unlocked
  card.language=language
  const {text,level,panel}=item
  const button=card.firstElementChild,close=card.querySelector('.clear-notice')
  button.disabled=!panel
  button.dataset.panel=panel||''
  if(item.events) button.dataset.view=item.key
  button.dataset.caption=tr(noticeCaptions[panel]||titles[panel]||'Chronik')
  button.classList.toggle('jam',item.jam===true)
  alertLevel(button,level)
  setLabel(button.querySelector('span'),tr(text))
  close.hidden=!item.panel
  close.setAttribute('aria-label',tr('Schließen')+' · '+tr(text))

  // Reuse the same row for the product art and the link to its offer.
  if(String(item.key).startsWith('launch:')) {
    const id=Number(item.key.slice(7))
    delete button.dataset.panel
    button.dataset.action='prepare:'+id
    button.dataset.caption=tr('Ansehen')
    button.innerHTML=sampleImage(id,false)+'<span></span>'
    setLabel(button.querySelector('span'),tr('Serienreif')+' · '+tr(products[id].name))
  }
  if(unlocked) {
    button.dataset.panel='labMachines'
    button.dataset.caption=tr('Maschinen')+' ('+unlocked+')'
    button.setAttribute('aria-description',tr('Aufrüstbare Maschinen anzeigen ('+unlocked+')'))
  } else button.removeAttribute('aria-description')
  card.item=item
}

notificationShelf.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button) return
  const item=button.closest('.memo')?.item
  const panel=button.dataset.panel
  if(item&&button.classList.contains('clear-notice')) {
    if(item.plantId) inbox(state).deadlines.set(item.key,0)
    else if(item.until) inbox(state).notes.delete(item.key)
    else if(item.events) state.noticeBoard=state.noticeBoard.filter(n=>!item.events.includes(n))
    else dismissNotice(state,item.key)
    return updateUI(true)
  }
  if(panel==='labMachines'&&item?.retrofits) {
    e.stopPropagation()
    buttonSound()
    return openPanel('labMachines',item.retrofits)
  }
  if(item?.plantId) {
    e.stopPropagation()
    buttonSound()
    showRival(item.plantId)
    return
  }
  if(panel==='worker'&&String(item?.key).startsWith('notice:')) {
    personIndex=state.workers.findIndex(w=>w.serial===Number(item.key.slice(7)))
  }
  if(panel==='patents'&&String(item?.key).startsWith('patent:')) patentSelection.set(state,item.key.slice(7))
  if(panel==='land'&&state.network.auction) selectedLot=state.network.auction.id
  if(panel==='market') marketIndex=state.product
  if(panel==='management') deskRole='report'
  if(item&&button.dataset.action) {
    e.stopPropagation()
    buttonSound()
    const [command,arg]=button.dataset.action.split(':')
    return industryAction(state,command,arg)
  }
  if(item?.until) {
    inbox(state).notes.delete(item.key)
    updateUI(true)
  }
})

// A single row leaves room for the open window on phones. A tap cycles through the same scrollable list.
nextNotice.onclick=()=>{
  const shelf=notificationShelf
  const next=[...shelf.children].find(card=>card.offsetTop>shelf.scrollTop+shelf.clientHeight/2)
  shelf.scrollTop=next?.offsetTop||0
}

// One wall-clock wakeup also expires cards while paused. Fast forward never shortens reading time.
function scheduleNotices(next,now) {
  if(next===noticeDeadline) return
  clearTimeout(noticeTimer)
  noticeDeadline=next
  if(Number.isFinite(next)) noticeTimer=setTimeout(()=>{
    noticeDeadline=null
    updateUI(true)
  },Math.ceil(next-now))
}

function updateNotices(s,report) {
  if(hintBook.off&&!inboxes.has(s)&&!s.messages.length&&s.time<2) {
    onAnnouncement(s,'24 Stück bis Ende Dezember bringen 32 M extra.','info','guide','intro')
  }
  const {notes:items,deadlines}=inbox(s)
  const now=performance.now()
  let next=Infinity
  for(const [key,item] of items) {
    if(!item.until) continue
    if(item.until<=now) items.delete(key)
    else next=Math.min(next,item.until)
  }
  const cards=[]
  if(floorPlan||building) {
    if(placementError) cards.push({key:'build',text:placementError,level:'warning'})
  }
  if(!floorPlan&&!s.lost) {
    // Live warnings stay until their cause clears. Only routine information has a timer.
    const open=outstandingNotices(s,report)
    const front=innerHeight<=420&&panels.lastElementChild?.dataset.kind
    for(const key of deadlines.keys()) if(!open.some(a=>a.key===key)) deadlines.delete(key)
    for(const action of open) {
      if(action.plantId&&deadlines.has(action.key)) continue
      if(action.level==='info') {
        const until=deadlines.get(action.key)??now+infoLifetime
        deadlines.set(action.key,until)
        if(until<=now) continue
        next=Math.min(next,until)
      }

      // In landscape the active task already explains its own alarm. Keep other emergencies in reach.
      if(front&&action.panel===front&&['union','bank','audit','exchange','safety'].includes(front)) continue
      cards.push(action)
    }
    if(saveWarning) cards.push({key:'save',level:'critical',text:saveWarning})
    if(!building&&s.cart.stopped&&!s.incident&&!s.strike&&!open.some(item=>item.key==='production')) {
      items.delete('cart')
      cards.push({key:'jam',level:'critical',jam:true,text:'Durchgang blockiert · Hilfe →',panel:'guide'})
    }
    if(!building) {
      // The first operator and the guide share a single shelf slot. Every entry remains in the journal.
      const notes=[...items.values()].reverse().filter(n=>n.key!=='union'||!s.strike)
      if(!hintBook.off&&!s.deliveries&&s.month<=2) {
        cards.push(...notes.filter(n=>n.level!=='info'))
        if(!cards.length&&notes.length) cards.push(notes[0])
      } else cards.push(...notes)
    }
  }
  scheduleNotices(next,now)
  cards.sort((a,b)=>noticeRank[b.level]-noticeRank[a.level])
  renderNotices(s,cards)
}

// Keep the actual controls under the pointer stable across countdown, zoom and language changes.
function renderNotices(s,cards) {
  const shelf=notificationShelf
  const old=new Map([...shelf.children].map(card=>[card.key,card]))
  let firstAlarm='alarmBand',firstNotice='notice'
  for(const [index,item] of cards.entries()) {
    const alarm=!!item.title
    const key=alarm?'alarm:'+item.key:'note:'+item.key
    const card=old.get(key)||(alarm?alarmCard():noticeCard())
    old.delete(key)
    card.key=key
    const before=shelf.children[index]
    if(card!==before) shelf.insertBefore(card,before||null)
    if(alarm) {
      if(card.id!==firstAlarm) card.id=firstAlarm
      firstAlarm=''
      if(card.dataset.event!==item.key) card.dataset.event=item.key
      showAlarm(card,item,s)
    } else {
      const button=card.firstElementChild
      if(button.id!==firstNotice) button.id=firstNotice
      firstNotice=''
      showNotice(card,item)
    }
  }
  for(const card of old.values()) card.remove()
  if(shelf.hidden!==!cards.length) shelf.hidden=!cards.length
  if(shelf.language!==language) {
    shelf.language=language
    shelf.setAttribute('aria-label',tr('Betriebsmeldungen'))
    nextNotice.setAttribute('aria-label',actionHelp('nextNotice'))
  }
  if(cards.length>1) setLabel(nextNotice,'+'+(cards.length-1))
  const urgent=cards[0]?.level==='critical'||cards[0]?.plantId?cards[0].key:null
  if(urgent&&shelf.urgent!==urgent) shelf.scrollTop=0
  shelf.urgent=urgent
}
