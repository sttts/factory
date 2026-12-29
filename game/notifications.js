'use strict'

// The company carries unresolved issues. Each view manages its own chronological shelf.
const inboxes=new WeakMap()
const notificationShelf=document.getElementById('notifications')
const nextNotice=document.getElementById('nextNotice')
const readingTime={info:10000,success:15000,opportunity:60000}
const inspectionTasks={Gewerbeaufsicht:'Schutzzaun bauen',Qualitätsaudit:'Maschinen warten',Umweltamt:'Abgase absaugen'}
const noticeCaptions={
  worker:'Akte',safety:'Arbeitsschutz',bank:'Bank',hire:'Bewerbungen',market:'Einkauf',land:'Bauland',
  overlays:'Ansichten',shift:'Belegschaft',water:'Hafen & Umwelt',plant:'Ansehen',guide:'Hilfe'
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
    else if(events.at(-1)===n) yield {key:'moment:'+n.time,text:celebrationTitle(events),level:'success',order:n.order,events}
  }
}

// Stories and their follow-ups remain accessible through the newspaper after the toast expires.
function celebrationPage(item) {
  const {events}=item
  const destinations=new Set(events.map(n=>n.panel))
  const links=[...destinations].filter(id=>id!=='archive'&&Object.hasOwn(titles,id))
  const sameMonth=events.every(n=>n.month===events[0].month)
  return '<section class="diary-entry celebration"><h3>'+item.text+'</h3>'+
    (sameMonth?'<small>'+dateAt(events[0].month)+'</small>':'')+
    events.map(n=>paragraph((sameMonth?'':'<strong>'+dateAt(n.month)+'</strong> · ')+properName(tr(n.text)))).join('')+
    (links.length?group(...links.map(id=>link(titles[id],id))):'')+'</section>'
}

// Show recent simultaneous wins together, without repeating their lines in the journal below.
function noticeArchive(s) {
  const stories=[...noticeStories(s.noticeBoard)].filter(n=>n.events).reverse()
  const events=stories.flatMap(n=>n.events)
  const journal=s.messages.filter(m=>!events.some(n=>n.time===m.time&&n.text===m.text))
  const empty=!s.messages.length&&!s.chronicle?.length&&!stories.length
  return stories.map(celebrationPage).join('')+memoryArchive(s)+(s.chronicle?diaryArchive(s):'')+
    (empty?'Noch keine Meldungen.':journal.map(m=>paragraph('<strong>'+dateAt(Math.floor(m.time/MONTH))+'</strong> · '+m.text)).join(''))
}

// An open decision returns its simulation window, or true when it has no deadline.
function warningWindow(s,{key,panel}) {
  if(key==='union') {
    if(s.strike||activePact(s)) return false
    if(s.refusal) return s.refusal.due>s.month&&monthWindow(s.refusal.month,s.refusal.due-s.refusal.month)
    return s.union||s.unionWarned
  }
  if(key==='auction') {
    const a=s.network.auction
    return a?.leader&&{start:a.ends-bidWindow,end:a.ends}
  }
  if(key.startsWith('notice:')) {
    const notice=s.workers.find(w=>w.serial===Number(key.slice(7)))?.notice
    return panel==='worker'&&notice&&monthWindow(notice.until-noticeMonths,noticeMonths)
  }
  if(key.startsWith('complaint:')) return [s.runout,s.job,...s.orderQueue].some(j=>j?.complaint&&j.name===key.slice(10))
  if(key.startsWith('risk:')) {
    const order=standingRisk(scheduleOrders(s,[...s.orderQueue,...standingJobs(s)]),true)
    return order?.name===key.slice(5)&&monthWindow(order.release,order.due+1-order.release)
  }
  if(panel==='market') return s.shortage>0&&monthWindow(s.month+s.shortage-shortageMonths,shortageMonths)
  if(panel==='overlays') return protection(s)<3
  if(panel==='water') return s.water.pollution>=45
  if(panel==='bank') return s.loans.length&&s.money+spareOverdraft(s)<bankBill(s).total
  return false
}

function currentApplication(s,key) {
  const serial=Number(key.slice('applicant:'.length))
  return s.applicants.find(w=>w.serial===serial&&w.advertised&&!w.noticeHidden&&w.joined===s.month)
}

// Only specific invitations and newly available decisions get a shortcut, never a generic panel link.
function opportunityWindow(s,key) {
  if(key==='invitation') {
    const p=pactCaller(s)
    return p&&monthWindow(rivalContact(s,p).invited,invitationMonths)
  }
  if(key==='applicants') return s.applicants.some(w=>!w.advertised&&w.joined===s.month)
  if(key.startsWith('applicant:')) {
    const w=currentApplication(s,key)
    return w&&monthWindow(w.joined)
  }
  if(key.startsWith('counter:')) return !!plantAt(s,Number(key.slice(8)))?.counter
  if(key.startsWith('patent:')) {
    const file=s.patents?.cases[key.slice(7)]
    return file&&patentState(s,file)==='idea'&&monthWindow(file.created,patentWindow)
  }
  if(key.startsWith('renew:')) {
    const name=key.slice(6)
    if(!standingQuote(s,name,'renew')) return false
    const {end,interval}=s.network.clients[name].contract
    return monthWindow(end-interval,interval)
  }
  return key==='release'||key.startsWith('launch:')
}

function retrofitBulletin(key) {
  return key==='standards'||key.startsWith('research:')
}

function postNotice(s,box,source,restoring=false) {
  const {key,panel}=source
  const warning=source.level==='warning'&&warningWindow(s,source)
  const opportunity=opportunityWindow(s,key)||retrofitBulletin(key)&&source.retrofits&&machineOfferCount(s,source.retrofits)>0
  const level=warning?'warning':opportunity?'opportunity':source.level==='success'?'success':'info'
  const duration=opportunity?.end?null:readingTime[level]
  if(restoring&&duration) return
  const item={...source,source,level,order:++box.serial}
  if(key.startsWith('applicant:')) item.applicant=currentApplication(s,key)
  if(key==='applicants') item.letters=s.applicants.filter(w=>w.joined===s.month&&!w.advertised).length
  if(duration) {
    const now=readingNow()
    item.until=now+duration
    if(item.letters) syncNoticeHold(item,now)
  }
  if(level==='info'||level==='success'||panel==='archive') delete item.panel
  if(key.startsWith('counter:')) item.plantId=Number(key.slice(8))
  box.notes.delete(key)
  box.notes.set(key,item)
  return item
}

function inbox(s) {
  if(!inboxes.has(s)) {
    const box={notes:new Map(),live:new Map(),serial:0,board:s.noticeBoard,seenAppeal:s.mayor?.appeal}
    inboxes.set(s,box)

    // Suggestions, letters and invitations are not stored as warnings. Restore only current decisions.
    const restore=(key,panel,text)=>postNotice(s,box,{key,panel,text,level:'info'},true)
    for(const [id,file] of Object.entries(s.patents?.cases||{})) {
      if(!file.research&&file.author&&patentState(s,file)==='idea') {
        restore('patent:'+id,'patents','Patentvorschlag · '+patentTitle(id)+' · '+file.author.name)
      }
    }
    const caller=pactCaller(s)
    if(caller) restore('invitation','reception',siteFor(caller).owner+' · Bittet um einen Termin')
    if(supervision(s,0,'staff')!==2) for(const w of s.applicants) {
      if(!w.advertised||w.noticeHidden||w.joined!==s.month) continue
      const {key,text}=applicationNotice(w)
      restore(key,'hire',text)
    }
    for(const n of s.noticeBoard||[]) if(n.level==='warning') postNotice(s,box,n,true)
  }
  return inboxes.get(s)
}

onBulletin=(s,note,point)=>{
  const item=postNotice(s,inbox(s),note)

  // Keep the dispatch in the chronicle and simultaneous celebrations. Its live invoice replaces a solo toast.
  const bill=s.accounts.at(-1)
  if(note.time!==undefined&&note.time===bill?.since&&(note.key==='invoice'||note.key===(bill.line?'line:'+bill.line:'shipment'))) {
    item.invoiced=true
  }
  if(point) item.point=point
  else if(note.key==='briefing') item.speaker=s.briefings?.current?.serial
  else if(note.key.startsWith('receipt:')) item.point=receivingBay(s.unloadAt,s)
  else if(note.key==='shipment'||note.key==='invoice') item.point=shippingBay(s)
  else if(note.key==='train') item.point=[railStop,railY,1]
  else if(note.panel==='press0'||note.panel==='press1') item.point=equipmentPoint(s.presses[+note.panel.at(-1)])
}

// Fixed events keep their original site. A person or a live blockage may have moved before the click.
function noticePoint(s,item) {
  if(item.level==='info'||item.level==='success') return
  const {key,point,plantId}=item
  if(point) return point
  if(item.pond) return bathingPond
  if(plantId) return plantPoint(plantId)
  if(item.events) return item.events.find(n=>n.point)?.point
  if(item.speaker!==undefined||key.startsWith('notice:')||key==='approach') {
    const w=key==='approach'?approachedWorker(s):s.workers.find(w=>w.serial===(item.speaker??Number(key.slice(7))))
    if(!w) return
    const guest=s.briefings?.current?.serial===w.serial&&briefingPose(s)
    if(guest) return [guest.x,guest.y,guest.z+1]
    if(w.agent||w.post===2||w.post===7) return staffPoint(s,w)
  }
  if(key==='incident'||key==='accident') return s.incident&&incidentPoint(s)
  if(key==='jam') return cartPoint(s,.4)
  if(key==='auction') return s.network.auction&&plantPoint(s.network.auction.id)
  if(key==='audit:Gewerbeaufsicht'||item.panel==='overlays') return [7.5,10,.5]
  if(key==='audit:Wasserbehörde'||item.panel==='water') return riverOutlet
  if(key==='audit:Umweltamt') return airPeak(s,0).point
  if(key==='audit:Qualitätsaudit') {
    const worn=activeMachines(s).find(p=>!p.removed&&p.health<25)
    if(worn) return equipmentPoint(worn)
  }
}

// The emergency owns its deadline and action. Leave the star on the company's chosen task.
function emergencyNotices(s) {
  const actions=[]
  const event=s.incident
  if(event) {
    const add=(key,title,detail,panel,caption,period)=>
      actions.push({key,level:'critical',title,detail,panel,caption,period,occurrence:event})
    const end=event.until,start=event.start??end-(event.kind==='Sabotage'?2*MONTH:24)
    const detail=(event.victim===undefined?'Stillstand':event.name)+' · noch '+countdown(end-s.time)+' s'
    if(event.victim!==undefined) add('accident',event.kind,detail,'safety','Erste Hilfe',{start,end})
    else if(s.money<event.cost) add('incident',event.kind,detail+' · '+mark(event.cost),'bank','Hausbank',{start,end})
    else add('incident',event.kind+(event.kind==='Feuer'?' · '+s.presses[0].name:''),
      detail,null,'Soforthilfe · '+mark(event.cost),{start,end})
  }
  const delegate=s.strike&&unionRepresentative(s)
  if(delegate) actions.push({key:'strike',level:'critical',title:'Streik',detail:delegate.name+' wartet',
    panel:'union',caption:'Verhandeln',period:monthWindow(s.strikeSince??s.month,s.strike),occurrence:s.strikeSince})
  return actions
}

// Later invoices count towards the backlog but never inflate the next payment.
function pendingPayment(s,period) {
  const count=s.accounts.length,bill=s.accounts[0]
  const lot=bill.qty&&products[bill.product]
  const title=count>1?count+' Rechnungen offen':lot?bill.qty+' × '+lot.name+' ausgeliefert':'Zahlung ausstehend'
  const payer=period.count>1?period.title:count>1?'Nächster Eingang':bill.name
  const clock=dealClock(dealTiming(s,period.end,period.start).left)
  const text=title+'\n+'+mark(period.amount)+' in '+clock+(payer?' · '+payer:'')
  return {key:'receivable:'+period.month,level:'info',period,text}
}

// Rebuild outstanding actions from the simulation, including after loading an older save.
// Opening a window is never in itself a resolution.
function outstandingNotices(s,report) {
  const actions=[]
  const add=(key,level,title,detail,panel,caption,period)=>actions.push({key,level,title,detail,panel,caption,period})
  const payment=nextReceivable(s)
  if(payment) actions.push(pendingPayment(s,payment))
  const exceptions=executiveExceptions(s),first=exceptions[0]
  if(first) {
    const effect=first.role==='staff'?'Personal fehlt':first.role==='buying'?'Ohne Nachschub droht Stillstand.':first.role==='technical'?'Ausfall droht':'Auftrag wartet'
    const extra=exceptions.length>1?' +'+(exceptions.length-1):''
    add('management','warning',siteAt(s,first.id).name+' · '+first.issue+extra,
      effect+' · '+unitMark(first.cost),'management','Werksbericht')
  }
  if(s.incident||s.strike) actions.push(...emergencyNotices(s))

  // A failed quote never becomes a commitment. Leave one warning until the next lot is secured.
  if(followUpDue(s)) {
    const next=automaticFollowUp(s)
    if(next?.issue&&!next.estimate.plan.issue) {
      add('follow-up','warning','Folgeauftrag offen',next.issue,'product','Kundenanfragen')
    }
  }
  const appeal=s.mayor?.appeal
  if(appealNeedsReply(s,appeal)) {
    const cause=townCauses[appeal.kind],due=appealDeadline(appeal)
    const detail=appeal.followUp?followUpAppealLabel+' · '+mark(appealBalance(appeal).gap):mark(cause.cost)
    const start=appeal.followUp?due-1:appeal.opened
    const key='appeal:'+appeal.opened+(appeal.followUp?':follow-up':'')
    add(key,appeal.followUp?'opportunity':'warning',cause.title,detail+' · Frist bis '+dateAt(due-1),
      'mayor','Rathaus',monthWindow(start,due-start))
    if(appeal.kind==='pond') actions.at(-1).pond=appeal
    else actions.at(-1).point=townDesk
  }

  // Only surface offers the player set aside. The business strip already covers the full market.
  for(const {product:id} of s.proposals||[]) {
    const offer=s.contracts[id]
    if(offer.declined||proposalChanged(s,id)||quoteTaken(s,offer)) continue
    actions.push({key:'offer:'+s.month+':'+id,level:'opportunity',panel:'product',offerId:id,period:monthWindow(s.month),
      text:offer.name+' · '+offer.qty+' × '+products[id].name})
  }

  // A new contract can start or end while the neighbour still needs capital.
  for(const p of allPlants(s)) {
    const risk=rescueRisk(s,p)
    if(risk) {
      const key='rescue:'+p.id+':'+p.rival.deal.until
      const text='Geldnot · '+risk+'\n'+siteFor(p).name
      actions.push({key,level:'warning',text,panel:'plant',plantId:p.id,period:monthWindow(p.rival.deal.until-rescueMonths,rescueMonths)})
    }

    // Threats and actual restrictions are different events. Resolve both from the live company.
    const d=boycottAt(s,p)
    if(!d||p===pendingBoycott(s)) continue
    const key='boycott:'+p.id+':'+d.until
    const audit=d.kind==='pressure'?boycottAudit(s,p):Infinity
    const subject=d.withheld===undefined?'Boykottdrohung':products[d.product].material
    const status=audit<d.until?subject+' · Prüfung · '+dateAt(audit):boycottHeadline(d)
    const text=status+'\n'+siteFor(p).name+' · '+boycottTrade(s,p)
    const start=d.until-(d.kind==='pressure'?2:3)
    actions.push({key,level:'warning',text,panel:'plant',plantId:p.id,period:monthWindow(start,Math.min(audit,d.until)-start)})
  }
  const contact=approachedWorker(s)
  if(contact) {
    const a=s.network.approach
    add('approach',a.due<=s.month+1?'critical':'warning','Fragwürdiges Angebot',
      contact.name+' · '+dateAt(a.due),'worker','Akte',monthWindow(a.due-2,2))
    actions.at(-1).occurrence=a
  }
  if(s.money<0) add('debit','critical','Kasse · '+unitMark(s.money),cashWarning(s),'bank','Bank',
    s.unpaidSince==null?null:monthWindow(s.unpaidSince,3))
  if(s.embargo===s.vendor) {
    const period=monthWindow(s.month-s.month%vendorReviewMonths,vendorReviewMonths)
    if(Number.isFinite(s.embargoStart)&&s.embargoStart>period.start) period.start=s.embargoStart
    add('supplier','critical','Lieferantenpleite',vendors[s.vendor],'market','Ersetzen',period)
    actions.at(-1).occurrence=s.embargo+':'+s.embargoStart
  }
  if(s.listing&&s.listing.trust<=boardRules(s.listing.outside).penalty) {
    add('board','critical','Letzte Warnung des Aufsichtsrats','Vertrauen · '+s.listing.trust+' %','exchange','Börse')
  }

  // Distinct authorities can have different deadlines. Show the earliest active one for each.
  if(s.checks.length) {
    const faults=problems(s),seen=new Set()
    for(const check of [...s.checks].sort((a,b)=>a.due-b.due)) {
      const {authority,due}=check
      if(!faults[authority]||seen.has(authority)) continue
      seen.add(authority)
      const start=reportFor(s,check)?.month??Math.max(0,due-2)
      add('audit:'+authority,due<=s.month+1?'critical':'warning',inspectionTasks[authority]||authority,
        'Frist bis '+dateAt(due),'audit','Prüfbericht',monthWindow(start,due-start))
      actions.at(-1).occurrence=check
    }
  }

  // Share the guide's rules for blocked production. Do not duplicate its cart and staff reports.
  const problem=workProblem(s,report)
  if(problem&&problem.action!=='find'&&problem.action!=='panel:crew'&&
     !(problem.action==='panel:bank'&&s.money<0)&&!(problem.action==='followGoal:market'&&s.embargo===s.vendor)) {
    const [command,target]=problem.action.split(':')
    add('production','critical',problem.title,problem.tip,command==='panel'?target:null,problem.label)
    const alert=actions.at(-1)
    alert.occurrence=JSON.stringify([problem.title,problem.action,report?.primary?.id])
    if(command!=='panel') alert.action=problem.action
    if(report?.primary) alert.point=problemPoint(s,report.primary)
  }
  if(s.vacancies) add('vacancy','warning','Personal fehlt',s.vacancies,'crew','Belegschaft')
  return actions
}

// Inert controls pass clicks to the map. Shield only the pager and the visible parts of each card.
function noticeCoversMap({clientX:x,clientY:y}) {
  const shelf=notificationShelf
  if(!shelf.inert||shelf.hidden) return false
  const covers=element=>{
    const r=element.getBoundingClientRect()
    return x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom
  }
  return covers(nextNotice)||covers(shelf)&&[...shelf.children].some(covers)
}

// Keep the action stable while the shelf moves, countdowns tick and map targets travel.
function noticePressTarget(target) {
  if(!notificationShelf.contains(target)) return null
  const card=target.closest('.alarm,.memo')
  if(!card) return null
  const button=target.closest('button')
  return [card,button,button?.dataset.panel,button?.dataset.action,card.item?.order,card.item?.collapsed,card.event,card.cost]
}

function alarmCard() {
  const card=document.createElement('aside')
  card.className='alarm'
  card.innerHTML='<div><strong></strong><span></span></div><button class="alarm-action"></button>'+closeNoticeButton
  return card
}

// Only a letter arriving during play pulses. Restoring a company or returning from the planner is silent.
function showPondNotice(card,s,appeal) {
  const box=inbox(s)
  if(!card.pond) {
    card.classList.add('pond-alarm')
    card.pond=pondIcon()
    card.prepend(card.pond)
  }
  if(box.seenAppeal!==appeal) {
    box.seenAppeal=appeal
    if(!reducedDeals.matches) card.pond.animate([
      {boxShadow:'0 0 0 0 #146c7dce'}, {transform:'scale(1.11)',offset:.3}, {boxShadow:'0 0 0 7px #146c7d00'}
    ],{duration:1150,iterations:2,easing:'ease-out'})
  }

  // Keep the action and the existing deadline in place when the mayor follows up.
  if(appeal.followUp||card.clock.percent>25) {
    card.reminder?.remove()
    card.reminder=null
    return
  }
  if(!card.reminder||card.successor!==s.mayor.successor) {
    card.successor=s.mayor.successor
    card.reminder??=document.createElement('em')
    card.reminder.className='pond-reminder'
    card.reminder.innerHTML=mayorPortrait(mayorMood(s).standing,card.successor)+'<span></span>'
    card.append(card.reminder)
  }
  setLabel(card.reminder.lastElementChild,tr('„Das Wasser ist inzwischen grün. Ihre Zusage wäre uns in jeder anderen Farbe recht.“'))
}

function showAlarm(card,item,s) {
  const {title,detail,panel,caption,level}=item
  const action=card.querySelector('.alarm-action')
  card.item=item
  alertLevel(card,level)
  setLabel(card.querySelector('strong'),tr(title))
  setLabel(card.querySelector('span'),tr(detail))
  setLabel(action,tr(caption))
  const description=tr(title)+' · '+tr(detail)
  labelNoticeClose(card,description)
  if(item.key==='save') {
    action.onclick=showSaveDialog
    action.dataset.window=''
    return
  }
  if(action.getAttribute('aria-description')!==description) action.setAttribute('aria-description',description)

  // A persistent alarm can change from the bank route to affordable aid and back.
  if(panel||item.action) {
    if(item.key==='incident'||item.key==='accident') {
      action.onclick=null
      card.event=s.incident
      card.cost=s.incident.cost
    }
    if(item.key==='approach') card.event=s.network.approach
    if(item.action) {
      delete action.dataset.panel
      action.dataset.action=item.action
      return
    }
    delete action.dataset.action
    if(item.key==='approach'&&!action.onclick) action.onclick=()=>{personIndex=state.workers.indexOf(approachedWorker(state))}
    if(action.dataset.panel!==panel) action.dataset.panel=panel
    return
  }

  delete action.dataset.panel

  // Both the gesture and the payment must match the incident and price last shown.
  const event=s.incident,cost=event.cost
  const disabled=s.money<cost
  if(action.disabled!==disabled) action.disabled=disabled
  if(action.onclick&&card.event===event&&card.cost===cost) return
  card.event=event
  card.cost=cost
  action.onclick=()=>{
    if(s===state&&s.incident===event&&event.cost===cost) respondToIncident(s)
    updateUI(true)
  }
}

// Count overlapping pauses and hover or keyboard focus only once.
function syncNoticeHold(item,now) {
  if(item.reading||item.letters&&!speed) item.held??=now
  else if(item.held!==undefined) {
    item.until+=now-item.held
    delete item.held
    if(item.until<noticeDeadline) scheduleNotices(item.until,now)
  }
}

function syncApplicationPause() {
  const digest=inboxes.get(state)?.notes.get('applicants')
  if(digest?.letters) syncNoticeHold(digest,readingNow())
}

function holdNotice(card,held) {
  const item=card.item
  if(!item) return
  const now=readingNow()
  for(const n of item.events||[item]) {
    if(!n.until) continue
    n.reading=held
    syncNoticeHold(n,now)
  }
}

const closeNoticeButton='<button class="clear-notice">×</button>'

function labelNoticeClose(card,text) {
  const close=card.querySelector('.clear-notice')
  if(!close) return
  const description=card.item.key==='release'?tr('Später'):tr('Schließen')+' · '+text
  if(close.getAttribute('aria-label')!==description) close.setAttribute('aria-label',description)
}

function noticeCard(panel,map) {
  const card=document.createElement('div')
  card.className='memo'
  card.innerHTML='<div class="notice"><span></span></div>'
  if(panel) {
    card.firstElementChild.insertAdjacentHTML('beforeend','<button class="notice-link"><i></i></button>')
  }
  if(panel||map) {
    card.insertAdjacentHTML('beforeend',closeNoticeButton)
  }
  card.onpointerenter=e=>{
    card.reading=e.pointerType!=='touch'
    if(card.reading) holdNotice(card,true)
  }
  card.onpointerleave=()=>{
    card.reading=false
    holdNotice(card,card.matches(':has(:focus-visible)'))
  }
  card.onfocusin=e=>{if(e.target.matches(':focus-visible')) holdNotice(card,true)}
  card.onfocusout=()=>holdNotice(card,card.reading)
  return card
}

function showNotice(card,item) {
  const prior=card.item
  const unlocked=item.unlocked
  card.item=item
  if(card.reading) holdNotice(card,true)
  if(card.unlocked===unlocked&&card.language===language&&prior?.text===item.text&&prior?.level===item.level&&prior.panel===item.panel) return
  card.unlocked=unlocked
  card.language=language
  const {text,level,panel}=item
  const row=card.firstElementChild,label=row.querySelector('span')
  const bill=item.key==='settled'||item.key.startsWith('receivable:')
  if(item.events||bill) row.dataset.view=item.key
  row.classList.toggle('jam',item.jam===true)
  alertLevel(row,level)
  const translated=item.letters?tr(item.letters+' neue Initiativbewerbungen'):tr(text)
  if(item.applicant) {
    const w=item.applicant
    row.dataset.candidate=w.serial
    label.innerHTML='<strong></strong><small>'+properName(w.name)+skillStar.repeat(Math.min(5,w.ability))+'</small>'
    label.querySelector('strong').textContent=tr(w.job)
  } else if((bill||item.key==='briefing')&&translated.includes('\n')) {
    const [headline,detail]=translated.split('\n')
    if(!label.firstElementChild) label.innerHTML=bill?'<strong></strong><small></small>':'<strong></strong><em></em>'
    setLabel(label.firstChild,headline)
    setLabel(label.lastChild,detail)
  } else setLabel(label,item.letters?translated.replace('Initiativbewerbungen','Initiativ\u00adbewerbungen'):translated)
  labelNoticeClose(card,translated)
  if(!panel) return
  const button=row.querySelector('.notice-link')

  // The change log is a local dialog. Product offers use the same row to open a live offer.
  if(item.key==='release') {
    button.id='reviewRelease'
    button.dataset.caption=tr('Was ist neu?')
    button.onclick=showReleaseNotes
  } else if(item.offerId!==undefined) {
    button.dataset.action='reviewOffer:'+item.offerId
    button.dataset.caption=tr('Ansehen')
  } else if(item.key.startsWith('launch:')) {
    const id=Number(item.key.slice(7))
    button.dataset.action='prepare:'+id
    button.dataset.caption=tr('Ansehen')
    if(!row.querySelector('img')) {
      row.querySelector('svg').remove()
      row.insertAdjacentHTML('afterbegin',sampleImage(id,false))
    }
    setLabel(label,tr('Serienreif')+' · '+tr(products[id].name))
  } else {
    button.dataset.panel=unlocked?'labMachines':panel
    const caption=item.applicant?'Bewerbung':item.letters?'Öffnen':noticeCaptions[panel]||titles[panel]
    button.dataset.caption=unlocked?tr('Maschinen')+' ('+unlocked+')':tr(caption)
  }
  button.setAttribute('aria-label',button.dataset.caption)
  button.setAttribute('aria-description',unlocked?tr('Aufrüstbare Maschinen anzeigen ('+unlocked+')'):item.applicant?translated:label.textContent)
  setLabel(button.querySelector('i'),button.dataset.caption)
}

// The message body dismisses a receipt, reopens an alarm or uses its existing shortcut.
function noticeTarget(card,item,s) {
  const label=item.title?card.querySelector('div'):card.querySelector('span')
  const point=noticePoint(s,item)
  card.point=point
  const operation=item.collapsed?'Öffnen':point?'Auf der Karte zeigen':item.applicant||item.letters?'Bewerbungen':
    !card.querySelector('.clear-notice')?'Schließen':null
  if(operation) {
    if(!label.hasAttribute('role')) {
      label.setAttribute('role','button')
      label.tabIndex=0
    }
    const description=tr(operation)+' · '+tr(item.text||item.title)
    if(label.getAttribute('aria-label')!==description) label.setAttribute('aria-label',description)
  } else if(label.hasAttribute('role')) {
    label.removeAttribute('role')
    label.removeAttribute('tabindex')
    label.removeAttribute('aria-label')
  }
}

notificationShelf.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.code!=='Space'||!e.target.matches('[role=button],button')) return
  e.stopPropagation()
  if(e.target.matches('[role=button]')) {
    e.preventDefault()
    if(!e.repeat) e.target.click()
  }
})

function dismissShelfNotice(card) {
  const item=card.item,box=inbox(state)
  const active=box.live.get(item.key)
  if(active&&item.level==='critical') {
    active.collapsed=true
  } else {
    if(item.key==='build') box.dismissedPlacement=item.text
    for(const note of item.events||[item]) box.notes.delete(note.key)
    if(item.applicant) item.applicant.noticeHidden=true
    if(active) active.muted=true
    if(item.source&&item.level==='warning') dismissNotice(state,item.key)
  }
  updateUI(true)
  if(item.level==='critical') card.querySelector('[role=button]')?.focus({preventScroll:true})
}

notificationShelf.addEventListener('click',e=>{
  const button=e.target.closest('button')
  const card=e.target.closest('.memo,.alarm')
  const item=card?.item
  if(!item) return
  if(button?.classList.contains('clear-notice')) {
    e.stopPropagation()
    buttonSound()
    return dismissShelfNotice(card)
  }
  if(item.collapsed) {
    e.stopPropagation()
    buttonSound()
    inbox(state).live.get(item.key).collapsed=false
    updateUI(true)
    card.querySelector('.clear-notice').focus({preventScroll:true})
    return
  }
  if(item.applicant||item.letters) {
    e.stopPropagation()
    buttonSound()
    return showApplicant(item.applicant?.serial)
  }
  if(!button) {
    const point=card.point
    if(!point&&card.querySelector('.clear-notice')||point&&(floorPlan||building)) return
    e.stopPropagation()
    buttonSound()
    if(!point) return dismissShelfNotice(card)
    const [u,v]=iso(...point)
    const win=panels.lastElementChild
    if(win) focusLocation(win,u,v,1.4)
    else {
      const room={left:0,right:camera.width,top:0,bottom:camera.height}
      if(camera.width<=760) room.top=notificationShelf.offsetHeight
      else room.right=notificationShelf.offsetLeft
      focusInRoom(room,u,v,1.4)
      sceneDirty=true
    }
    return
  }
  const panel=button.dataset.panel
  if(panel==='labMachines'&&item?.source?.retrofits) {
    e.stopPropagation()
    buttonSound()
    return openPanel('labMachines',item.source.retrofits)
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
  if(button.dataset.action) {
    e.stopPropagation()
    buttonSound()
    const [command,arg]=button.dataset.action.split(':')
    if(card.classList.contains('memo')) return industryAction(state,command,arg)

    // Shelf shortcuts have no parent window. Only dispatch remedies that need no window state.
    if(command==='problem') return showProblem(button.dataset.action.slice(8))
    if(command==='finishPlan') return proposeFinish(state,+arg)
    if(command==='followGoal') return guideAction(state,command,arg)
  }
})

// A single row leaves room for the open window on phones. A tap cycles through the same scrollable list.
nextNotice.onclick=()=>{
  const shelf=notificationShelf
  const next=[...shelf.children].find(card=>card.offsetTop>shelf.scrollTop+shelf.clientHeight/2)
  shelf.scrollTop=next?.offsetTop||0
}

// One wakeup for the first expiring card, disarmed while a modal task owns the desk.
function armNoticeTimer(now) {
  clearTimeout(noticeTimer)
  if(!modalHold&&Number.isFinite(noticeDeadline)) noticeTimer=setTimeout(()=>{
    noticeDeadline=null
    updateUI(true)
  },Math.ceil(noticeDeadline-now))
}

function scheduleNotices(next,now) {
  if(next===noticeDeadline) return
  noticeDeadline=next
  armNoticeTimer(now)
}

// A short landscape screen can show the decision in its window and keep the shelf for other emergencies.
function panelCoversAlarm(kind) {
  return innerHeight<=420&&['union','bank','audit','exchange','safety'].includes(kind)
}

function updateNotices(s,report) {
  if(hintBook.off&&!inboxes.has(s)&&!s.messages.length&&s.time<2) {
    onAnnouncement(s,'24 Stück bis Ende Dezember bringen 32 M extra.','info','order','intro')
  }
  const box=inbox(s)
  if(pendingRelease&&activeGame()&&!s.lost&&!building&&!modalHold&&!document.hidden&&focused&&claimRelease()) {
    postNotice(s,box,{key:'release',level:'info',panel:'releases',text:'Neue Version verfügbar'})
  }
  const {notes:items,live}=box
  const now=readingNow()
  let next=Infinity
  const boardChanged=box.board!==s.noticeBoard
  box.board=s.noticeBoard
  for(const [key,item] of items) {
    if(retrofitBulletin(key)&&item.source.retrofits) {
      item.unlocked=machineOfferCount(s,item.source.retrofits)
      // The completed research bulletin is posted before its actual machine offers are known.
      if(item.unlocked&&item.level==='success') {
        item.level='opportunity'
        item.panel='lab'
        item.until=now+readingTime.opportunity
      }
    }
    const active=item.level==='warning'?warningWindow(s,item):item.level==='opportunity'?
      retrofitBulletin(key)?item.unlocked:opportunityWindow(s,key):true
    if(!active||boardChanged&&item.source.level!=='info'&&!box.board?.includes(item.source)) {
      items.delete(key)
      continue
    }
    if(active!==true) item.period=active
    if(!item.until||item.held!==undefined) continue
    if(item.until<=now) items.delete(key)
    else next=Math.min(next,item.until)
  }
  const cards=[]
  if(floorPlan||building) {
    if(placementError&&box.dismissedPlacement!==placementError) cards.push({key:'build',text:placementError,level:'warning'})
  }
  if(!placementError) box.dismissedPlacement=null
  if(!floorPlan&&!s.lost) {
    // Keep countdowns steady and acknowledge each occurrence independently, even within one update.
    const open=outstandingNotices(s,report)
    if(saveWarning) open.push({key:'save',level:'critical',title:saveWarning,detail:'',caption:'Spielstand speichern',occurrence:saveWarning})
    if(!building&&s.cart.stopped&&!s.incident&&!s.strike&&!open.some(item=>item.key==='production')) {
      items.delete('cart')
      open.push({key:'jam',level:'critical',jam:true,text:'Durchgang blockiert',map:true})
    }
    const front=panels.lastElementChild?.dataset.kind
    for(const key of live.keys()) if(!open.some(a=>a.key===key)) live.delete(key)
    for(const action of open.reverse()) {
      let active=live.get(action.key)
      if(!active||active.occurrence!==action.occurrence) {
        active={order:++box.serial,occurrence:action.occurrence}
        live.set(action.key,active)
      }
      action.order=active.order
      if(active.muted&&action.level!=='critical'||action.panel===front&&panelCoversAlarm(front)) continue
      action.collapsed=action.level==='critical'&&Boolean(active.collapsed)
      cards.push(action)
    }
    if(!building) {
      // The first operator and the guide share a single shelf slot. Every entry remains in the journal.
      const notes=[...noticeStories([...items.values()])].filter(n=>!n.invoiced&&(n.key!=='union'||!s.strike))
      if(!hintBook.off&&!s.deliveries&&s.month<=2) {
        cards.push(...notes.filter(n=>n.level!=='info'||n.key==='briefing'||n.key==='remodel'))
        if(!cards.length&&notes.length) cards.push(notes.at(-1))
      } else cards.push(...notes)
    }
  }
  scheduleNotices(next,now)
  cards.sort((a,b)=>b.order-a.order)
  renderNotices(s,cards)
}

// Match the business strip's game clock. A hover holds reading time only, never a deadline.
function showNoticeTime(row,s,period,digest) {
  if(!digest&&(!Number.isFinite(period?.end)||!(period.end>period.start))) {
    row.clock?.remove()
    row.clock=null
    return
  }
  if(!row.clock) {
    row.clock=document.createElement('i')
    row.clock.className='notice-time'
    row.clock.setAttribute('role','progressbar')
    row.append(row.clock)
  }
  const bar=row.clock
  const {left,duration}=digest?{left:Math.max(0,digest.until-(digest.held??readingNow()))/1000,duration:readingTime.opportunity/1000}:
    dealTiming(s,period.end,period.start)
  const percent=Math.ceil(1000*left/duration)/10
  if(bar.percent!==percent) {
    bar.style.setProperty('--remaining',percent+'%')
    bar.setAttribute('aria-valuenow',percent)
    bar.percent=percent
  }
  const clock=dealClock(left)
  if(bar.clock!==clock) {
    bar.clock=clock
    bar.setAttribute('aria-valuetext',clock)
  }
  if(bar.language!==language) {
    bar.setAttribute('aria-label',tr('Restzeit'))
    bar.language=language
  }
}

// Keep the actual controls under the pointer stable across countdown, zoom and language changes.
function renderNotices(s,cards) {
  const shelf=notificationShelf
  const old=new Map([...shelf.children].map(card=>[card.key,card]))
  let firstAlarm='alarmBand',firstNotice='notice',pond
  for(const [index,item] of cards.entries()) {
    const alarm=!!item.title
    const key=(alarm?'alarm:':item.map?'map:':item.panel?'action:':'note:')+item.key
    const card=old.get(key)||(alarm?alarmCard():noticeCard(item.panel,item.map))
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
    card.classList.toggle('collapsed-notice',!!item.collapsed)
    showNoticeTime(alarm?card:card.firstElementChild,s,item.period,item.letters?item:null)
    if(item.pond) {
      showPondNotice(card,s,item.pond)
      pond=card
    }
    noticeTarget(card,item,s)
  }
  for(const card of old.values()) {
    holdNotice(card,false)
    card.remove()
  }
  if(shelf.hidden!==!cards.length) shelf.hidden=!cards.length
  if(shelf.language!==language) {
    shelf.language=language
    shelf.setAttribute('aria-label',tr('Betriebsmeldungen'))
    nextNotice.setAttribute('aria-label',actionHelp('nextNotice'))
  }
  if(cards.length>1) setLabel(nextNotice,'+'+(cards.length-1))

  // Keep the first-aid route within reach even if newer alerts fill a phone screen.
  const emergency=cards.findIndex(c=>['accident','incident','strike'].includes(c.key))
  const critical=emergency<0?cards.findIndex(c=>c.level==='critical'):emergency
  const urgent=critical>=0?cards[critical].order:cards.find(c=>c.plantId)?.order
  for(const card of shelf.children) card.classList.toggle('urgent',card===shelf.children[critical])
  const incoming=pond&&pond!==shelf.pond&&pond===shelf.firstElementChild
  if(urgent?shelf.urgent!==urgent:incoming) shelf.scrollTop=0
  shelf.urgent=urgent
  shelf.pond=pond
  if(pond) fitPondNotice()
}

// Fit the visible row only. A narrow, translated appeal may wrap above the portrait.
function fitPondNotice() {
  const shelf=notificationShelf,pond=shelf.pond
  if(!pond) return
  const height=Math.abs(pond.offsetTop-shelf.scrollTop)<24?pond.offsetHeight:47
  if(shelf.pondHeight===height) return
  shelf.pondHeight=height
  shelf.style.setProperty('--pond-height',height+'px')
}
notificationShelf.addEventListener('scroll',fitPondNotice)
