'use strict'

// A destination reuses the same panel and status as the corresponding shortcut in a window.
const deskMenus={
  crew:['crew','hire','shift','pay','union','safety','canteen','management'],
  order:['order','product','clients','tender','estimate','production'],
  market:['market','buying','storage','catalog','volumes'],
  bank:['bank','account','cash','exchange','tax','stats'],
  paper:['paper','staffLetter','archive','kiosk'],
  guide:['guide','career']
}
const deskLabels={guide:'Aktuelles Ziel',career:'Karriere',crew:'Mitarbeiter',hire:'Bewerbungen',market:'Marktübersicht',
  buying:'Einkauf',bank:'Hausbank',staffLetter:'Leserbrief lesen'}
const deskSymbols={safety:'safe',production:'machines',storage:'cargo',catalog:'overlays'}
const deskMenu=document.getElementById('deskMenu')
const orderTrigger=document.getElementById('counter')
let deskTrigger=null
const deskButton='header button[aria-controls=deskMenu]'

function deskMenuHelp(key) {
  if(key==='guide') return goalHelp()
  if(key==='crew') return rosterHelp(state)
  if(key==='market') return actionHelp('boardOpen')
  if(key==='volumes'||key==='staffLetter') return actionHelp(key)
  return actionHelp('panel',key==='buying'?'market':key)
}

function openDeskItem(key,keyboard) {
  closeDeskMenu(keyboard)
  if(key==='staffLetter') {
    const n=state.news.find(issue=>issue.postcard)
    if(n) {
      openPanel('paper',n.month)
      document.querySelector('#win-paper [data-letter]')?.scrollIntoView({block:'center'})
    }
    return
  }
  if(key==='order') return openDeal(orderTrigger.deal)
  if(key==='market') return openPanel('market','overview')
  if(key==='buying') return openPanel('market')
  if(key==='catalog') return showCatalog(state.product)
  if(key==='volumes') volumeProduct=state.product

  // A red count leads straight to the decisions that need authorisation.
  if(key==='management'&&executiveExceptions(state).length) deskRole='report'
  openPanel(key)
}

function closeDeskMenu(restore=false) {
  if(!deskTrigger) return
  const trigger=deskTrigger
  deskTrigger=null
  deskMenu.hidden=true
  if(trigger===orderTrigger) trigger.classList.remove('choosing')
  else trigger.setAttribute('aria-expanded','false')
  dismissButtonHelp()
  if(restore) trigger.focus({preventScroll:true})
}

// The menu count stays O(1). Only an open tooltip or roster needs the breakdown.
function shiftSummary(s) {
  const away={'Im Lehrgang':0,'Krankgeschrieben':0,'Schichtfrei':0}
  let onDuty=0
  for(const w of s.workers) {
    const reason=staffAbsence(w)
    if(reason) away[reason]++
    else onDuty++
  }
  return {onDuty,away}
}

function rosterHelp(s) {
  const {onDuty,away}=shiftSummary(s)
  return [tr('Stammwerk')+' · '+tr(s.workers.length+' Beschäftigte'),tr(onDuty+' im Dienst'),
    ...Object.entries(away).map(([label,count])=>tr(label)+' · '+count),actionHelp('panel','crew')].join('\n')
}

// Numbers refer to the open destination. Count a hazard once even if it has several alerts.
function staffBadges(s) {
  const pact=activePact(s)
  const incident=s.incident?.kind==='Feuer'||s.incident?.victim!==undefined
  const findings=Number(incident)+Number(protection(s)<3)
  const approvals=executiveExceptions(s).length
  const badges={
    crew:[s.workers.length],
    shift:[s.hours+' h'],
    pay:[s.wage.toLocaleString(language,{maximumFractionDigits:4})+' %']
  }
  if(s.applicants.length) badges.hire=[s.applicants.length]
  if(findings) badges.safety=[findings,incident?'urgent':'review']
  if(approvals) badges.management=[approvals,'review']
  if(s.union) {
    const due=s.refusal?.due>s.month?s.refusal.due:s.delayUntil
    if(s.strike) badges.union=[tr('Streik'),'urgent']
    else if(pact) badges.union=[pact.until===s.month+1?tr(dateAt(s.month)):tr((pact.until-s.month)+' Monate')]
    else if(due>s.month) badges.union=[tr(dateAt(due)),'review']
    else if(unionDemand(s)) badges.union=[tr('Verhandeln'),'review']
    if(pact?.meal) badges.canteen=['✓ '+tr('Tarifessen')]
  }
  return badges
}

function deskBadges(key,s) {
  if(key==='crew') {
    deskMenu.querySelector('[data-destination=union]').hidden=!s.union
    return staffBadges(s)
  }
  if(key==='order') {
    const due=orderEntries(s).filter(e=>e.left!=null&&e.left<=motionSeconds(MONTH))
    if(due.length) return {order:[due.length,due.some(e=>e.left<=0)?'urgent':'review']}
  }
  if(key==='bank') {
    const due=s.accounts.filter(a=>a.month<=s.month+1)
    if(due.length) return {cash:[due.length,'review']}
  }
  if(key==='paper') {
    deskMenu.querySelector('[data-destination=staffLetter]').hidden=!s.news.some(n=>n.postcard)
    if(unreadExtra!==null) return {paper:[tr('Neu'),'review']}
  }
  if(key==='market'&&s.purchase) return {buying:[tr('Unterwegs')]}
  return {}
}

function updateDeskMenu(s,force=false) {
  if(!deskTrigger) return
  if(decisionDesk.open||registry.open||games.open||floorPlan||state.lost||toolView||!hasControl) return closeDeskMenu()

  // Poll each game day and immediately after a player action.
  const day=Math.floor(s.time)
  if(!force&&day===deskMenu.checkedAt) return
  deskMenu.checkedAt=day
  const chapter=deskMenu.querySelector('.menu-chapter')
  if(chapter) {
    const i=activeChapter(s)
    setLabel(chapter,tr('Kapitel')+' '+(i+1)+' · '+tr(chapters[i].title))
  }
  const badges=deskBadges(deskMenu.dataset.department,s)
  for(const badge of deskMenu.querySelectorAll('small')) {
    const [label='',level='']=badges[badge.parentNode.dataset.destination]||[]
    if(badge.className!==level) badge.className=level
    const symbol=level==='urgent'?'! ':level==='review'?'◆ ':''
    setLabel(badge,symbol+label)
  }
}

function showDeskMenu(trigger,focus=false) {
  if(!hasControl||decisionDesk.open||floorPlan||state.lost||toolView) return
  closePlayMenu()
  closeDealMenu()
  closeLayerMenu()
  closeDeskMenu()
  dismissButtonHelp()
  deskTrigger=trigger
  const above=trigger===orderTrigger
  const key=trigger.dataset.department||trigger.dataset.panel||trigger.dataset.deal
  deskMenu.dataset.department=key
  if(above) trigger.classList.add('choosing')
  else trigger.setAttribute('aria-expanded','true')
  deskMenu.setAttribute('aria-labelledby',trigger.id)
  deskMenu.replaceChildren()
  for(const id of deskMenus[key]) {
    const button=document.createElement('button')
    button.type='button'
    button.dataset.destination=id
    button.dataset.intent=dialogIntent(button)
    button.tabIndex=-1
    button.setAttribute('role','menuitem')
    if(deskSymbols[id]) button.innerHTML=toolMark(deskSymbols[id])
    else if(deskArt[id]) button.innerHTML=deskIcon(id)
    else button.append(panelIcon(id))
    button.firstElementChild.setAttribute('aria-hidden','true')
    const label=tr(deskLabels[id]||titles[id])
    if(id==='career') {
      const title=document.createElement('span')
      const chapter=document.createElement('span')
      chapter.className='menu-chapter'
      title.append(label,chapter)
      button.append(title)
    } else button.append(label)
    button.append(document.createElement('small'))
    deskMenu.append(button)
  }
  updateDeskMenu(state,true)
  if(!deskTrigger) return
  const r=(trigger.closest('.desk-split')||trigger).getBoundingClientRect()
  deskMenu.hidden=false
  deskMenu.style.left=Math.max(4,Math.min(r.left,innerWidth-deskMenu.offsetWidth-4))+'px'
  deskMenu.style.top=above?'auto':r.bottom+'px'
  deskMenu.style.bottom=above?(innerHeight-r.top)+'px':'auto'
  deskMenu.style.maxHeight=((above?r.top:innerHeight-r.bottom)-4)+'px'
  deskMenu.scrollTop=0
  if(focus) deskMenu.firstElementChild.focus({preventScroll:true})
}

function deskKeys(e) {
  if(e.target===orderTrigger&&!deskTrigger&&e.key==='ArrowUp') {
    e.preventDefault()
    showDeskMenu(orderTrigger,true)
    return true
  }
  const button=e.target.closest(deskButton)
  if(e.code==='Space'&&!deskTrigger&&(button||e.target.closest('.desk-split'))) return true
  if(button&&!deskTrigger&&['ArrowDown','ArrowUp'].includes(e.key)) showDeskMenu(button)
  if(!deskTrigger) return false
  if(e.key==='Tab') {
    closeDeskMenu(true)
    return true
  }
  if(e.key==='Escape') {
    e.preventDefault()
    closeDeskMenu(true)
    return true
  }
  if(['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault()
    if(deskTrigger===orderTrigger) return true
    const buttons=[...document.querySelectorAll(deskButton)]
    const next=buttons.indexOf(deskTrigger)+(e.key==='ArrowLeft'?-1:1)
    showDeskMenu(buttons[(next+buttons.length)%buttons.length],true)
  }
  if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)) {
    e.preventDefault()
    const entries=[...deskMenu.querySelectorAll('button:not([hidden])')]
    const i=entries.indexOf(document.activeElement)
    const target=e.key==='Home'?entries[0]:e.key==='End'?entries.at(-1):
      e.key==='ArrowUp'?entries[i<=0?entries.length-1:i-1]:entries[(i+1)%entries.length]
    target.focus()

    // WebKit on touch screens can omit :focus-visible for a keyboard move within a menu.
    queueButtonHelp({target},'focus',160)
  }
  return true
}

function installDeskMenus() {
  const header=document.querySelector('header')

  // A split key reserves its main face for direct navigation.
  for(const button of header.querySelectorAll(':scope > [data-panel], [data-department]')) {
    const key=button.dataset.department||button.dataset.panel
    if(!Object.hasOwn(deskMenus,key)) continue
    button.id||='desk-'+key
    button.setAttribute('aria-controls','deskMenu')
    button.setAttribute('aria-haspopup','menu')
    button.setAttribute('aria-expanded','false')
  }

  // Firefox on touch screens can report real mouse motion without pointermove.
  header.addEventListener('mousemove',e=>{
    if(!deskTrigger||e.buttons||e.sourceCapabilities?.firesTouchEvents) return
    const next=e.target.closest(deskButton)
    if(next&&next!==deskTrigger) showDeskMenu(next)
  })
  const dismissOutside=e=>{
    // A long touch can synthesize a mouse press on the main face after the menu has opened.
    if(e.type==='mousedown'&&held&&e.target.closest('.desk-split')?.contains(deskTrigger)) return
    if(deskTrigger&&!deskMenu.contains(e.target)&&!deskTrigger.contains(e.target)) closeDeskMenu()
  }
  document.addEventListener('mousedown',dismissOutside,true)
  document.addEventListener('touchstart',dismissOutside,{capture:true,passive:true})
  document.getElementById('deals').addEventListener('scroll',()=>{
    if(deskTrigger===orderTrigger) closeDeskMenu()
  })
  window.addEventListener('blur',()=>closeDeskMenu())
  window.addEventListener('resize',()=>closeDeskMenu())
}

// Small enamel illustrations share the navy outline and the 48 by 40 drawing area of the building tools.
const deskArt={
  pay:'<path fill="#447369" d="M3 9 39 5l3 23-36 4z"/><path fill="#aad589" d="M6 11l30-3 2 17-30 4z"/><circle fill="#f3f5b2" cx="21" cy="18" r="7"/><path fill="none" d="M18 21v-6l3 4 3-4v6"/><path fill="#f1b122" d="M25 25h20v9q-10 6-20 0z"/><path fill="none" d="M25 29q10 6 20 0"/><ellipse fill="#ffda59" cx="35" cy="25" rx="10" ry="4"/><path d="M30 25q4-3 9-1" stroke="#fff5a8" fill="none"/>',
  union:'<path d="M20 24 24 36h7l-4-12" fill="#9c523d"/><path d="M5 14h12Q28 13 38 4v28Q28 23 17 23H5z" fill="#e2523b"/><path d="M6 14h9v9H6q-4-5 0-9z" fill="#f4cb76"/><ellipse fill="#ffcd9a" cx="38" cy="18" rx="6" ry="14"/><ellipse fill="#953627" cx="39" cy="18" rx="3" ry="7"/><path stroke="#ffb766" d="M18 16 31 12"/>',
  hire:'<path fill="#edb45c" d="M3 16 24 2l21 14v20H3z"/><path fill="#fffdf1" d="M9 29V5h30v24"/><circle fill="#f3b990" cx="16" cy="12" r="3"/><path fill="#398a83" d="M11 21q0-8 10-4v4"/><path d="M25 11h10M25 16h9M25 21h5"/><path fill="#ffdc87" d="M3 16l21 12 21-12v20H3z"/><path d="m3 36 15-11m27 11L30 25"/>',
  shift:'<circle fill="#57b9ab" cx="20" cy="20" r="17"/><circle fill="#fffbde" cx="20" cy="20" r="14"/><path d="M20 8v2m0 20v2M8 20h2m20 0h2m-12-9v9l6 4" stroke-width="2.6"/><path fill="#e69c22" d="M29 27h16v7q-8 5-16 0z"/><ellipse fill="#ffdc47" cx="37" cy="27" rx="8" ry="3"/><path stroke="#90580f" d="M30 31q7 3 14 0"/>',
  canteen:'<path stroke="#8e5944" fill="none" d="M15 12q-5-3 0-8m8 7q-5-4 0-9m8 10q-4-4 1-7"/><path fill="#83d8c6" d="M3 20q4 17 21 17t21-17z"/><ellipse fill="#fff8d9" cx="24" cy="19" rx="21" ry="7"/><ellipse fill="#e99036" cx="24" cy="20" rx="17" ry="4"/><path stroke="#458432" stroke-width="3" d="m14 19 3 1m11-2 2 2"/><path fill="#b3c5ca" d="M31 19 42 5q6-3 3 3L33 20z"/><path stroke="#fffadf" d="M11 28l5 4"/>',
  management:'<path fill="#e0a865" d="M17 11V5h14v6h-4V8h-6v3z"/><rect fill="#ad5735" x="4" y="11" width="40" height="25" rx="4"/><path fill="#d28750" d="M4 20v-6q0-3 4-3h32q4 0 4 3v6q-18 7-40 0z"/><path stroke="#f8c58a" d="M9 14h30"/><rect fill="#fac24b" x="19" y="20" width="10" height="8" rx="2"/><path d="M24 23v2"/>',
  product:'<path fill="#53aca4" d="M3 19 17 4h15l13 14-21 20z"/><path fill="#ffda77" d="M3 16 16 3h16l12 13-21 19z"/><circle fill="#fff5c3" cx="23" cy="8" r="2.8"/><path fill="none" stroke="#996335" d="M23 7q-6-7-10-2"/><path stroke-width="2.8" d="m16 18 2-3 5 4 5-4 3 3-8 8z" fill="#db5134"/>',
  clients:'<rect x="4" y="6" width="40" height="30" rx="4" fill="#73baa8"/><path fill="#fff3d4" d="M9 32V10h5V5h12v5h13v22z"/><circle cx="18" cy="18" r="4" fill="#f1b18a"/><path fill="#4585a6" d="M12 29q0-7 6-7t6 7z"/><path d="M27 16h8m-8 5h8m-8 5h5"/>',
  tender:'<path fill="#cc8749" d="M4 30h25l2 5H2z"/><g transform="rotate(-35 20 17)"><rect x="4" y="9" width="37" height="6" fill="#b97439" rx="3"/><path fill="#8d5132" d="M10 4h13v17H10z"/><path fill="#fac257" d="M7 2h19v5H7zm0 16h19v5H7z"/></g><path stroke="#fcf1b1" d="M10 32h12"/>',
  estimate:'<rect x="9" y="2" width="30" height="36" rx="4" fill="#588d91"/><path fill="#fff5cf" d="M13 6h22v8H13z"/><path d="M29 8v4h3M17 19h2m4 0h2m4 0h2m-14 6h2m4 0h2m-8 6h2m4 0h2" stroke="#ffe0a2" stroke-width="3.5"/><rect x="29" y="23" width="5" height="10" rx="1" fill="#e65238"/>',
  buying:'<path stroke-width="3" d="M3 6h6l6 22h23" fill="none"/><path fill="#c38443" d="M15 20V4h15v16M30 8h9v12h-9z"/><path fill="#ffdc72" d="M20 4h5v9h-5z"/><path fill="#99ccca" d="M11 13h33l-4 11H14z"/><path d="m19 16 1 5m7-5v5m8-5-1 5"/><circle cx="18" cy="33" r="4" fill="#556478"/><circle cx="36" cy="33" r="4" fill="#556478"/>',
  volumes:'<path fill="#3ba796" d="M21 21V4a17 17 0 1 0 17 17Z"/><path fill="#f5b62a" d="M25 17V2a17 17 0 0 1 17 15Z"/><path fill="#ee7555" d="M21 21 9 33a17 17 0 0 1-5-12Z"/><path stroke="#fff8d8" d="m17 9-5 4"/>',
  cash:'<rect fill="#fff5d3" x="4" y="7" width="35" height="29" rx="3"/><path fill="#db6444" d="M4 6h35v9H4z"/><path d="M12 3v7M30 3v7m-20 9h3m5 0h3m-11 6h3m5 0h3" stroke-width="3"/><circle fill="#f1b629" cx="35" cy="27" r="10"/><circle fill="#ffe574" stroke="#b87716" cx="35" cy="27" r="7"/><path d="M31 30v-6l4 4 4-4v6" fill="none"/>',
  exchange:'<path fill="#daaa68" d="M21 5h6v32h-6z"/><path fill="#8fd0b1" d="M3 6h32v-3l11 9-11 9v-4H3z"/><path fill="#ee9372" d="M45 22H14v-3L2 28l12 9v-4h31z"/><path d="M10 11h16m-6 16h16"/>',
  tax:'<path fill="#fff1cd" d="M4 5h25v31H4z"/><path d="M9 11h15M9 16h12M9 21h9M9 29h7"/><path fill="#b44b31" d="M33 22q0-5-3-9c-9-13 18-13 10 0q-4 4-3 9z"/><path fill="#dc9d59" d="M25 23q10-6 19 0v7H25z"/><path fill="#5f5146" d="M23 29h23v5H23z"/><path stroke="#fdb383" d="m31 8 2-2"/>',
  stats:'<path fill="#6ba6c2" d="M6 22h8v13H6z"/><path fill="#f9ba4b" d="M20 17h8v18h-8z"/><path fill="#51ae90" d="M34 10h8v25h-8z"/><path d="M3 36h42M5 17l11-8 7 3L38 3" fill="none"/><path d="M30 3h8l-3 6" fill="#da563b"/>',
  archive:'<path fill="#cb824e" d="M6 7h36v29H6z"/><path fill="#ffcb7a" d="M4 4h40v7H4z"/><path d="M6 23h36"/><path fill="#fff3d4" d="M16 14h16v6H16zM16 26h16v6H16z"/><path d="M21 17h6m-6 12h6"/>',
  kiosk:'<path fill="#4a9d8b" d="M7 14h34v23H7z"/><path fill="#ffefc2" d="M10 15h28v13H10z"/><path fill="#db6243" d="M3 15 9 5h30l6 10z"/><path stroke="#fff3c9" stroke-width="4" d="m15 7-3 6m12-6v6m9-6 3 6"/><path fill="#f3c677" d="M5 27h38v4H5z"/><path d="M15 20h8m-8 3h7"/><circle fill="#edb333" cx="32" cy="21" r="4"/>'
}
deskArt.staffLetter=deskArt.hire
function deskIcon(id) {
  return '<svg viewBox="0 0 48 40" fill="#fff1c8" stroke="#182d40" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+deskArt[id]+'</svg>'
}
