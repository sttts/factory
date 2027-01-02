'use strict'

const $ = selector => document.querySelector(selector)
const panels=$('#windows')

// The same button can serve another caller or quote before a touch browser delivers the click.
function pressTarget(target) {
  const btn=target.closest('#officeCall button,#party button')
  if(btn) return [btn,officeCard.contains(btn)?officeCard.token:parties.get(state)]
  return dealPressTarget(target)||noticePressTarget(target)||[]
}

// Keep the window in place through click dispatch. A release outside the button may have no click.
let pressedPanel=null,pressedControl=null
window.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0) return
  pressedControl=pressTarget(e.target)
  pressedPanel=e.target.closest('button')?.closest('.window,#officeCall,#party')
},true)
window.addEventListener('pointerup',e=>{
  if(!e.isPrimary||!pressedPanel) return
  const press=pressedControl
  requestAnimationFrame(()=>{if(press===pressedControl) pressedPanel=null})
},true)

// WebKit can cancel the original pointer and still send a click on the new target.
for(const event of ['pointercancel','blur']) window.addEventListener(event,()=>{pressedPanel=null})
window.addEventListener('click',e=>{
  // Keyboard activation has no corresponding pointer press.
  if(!e.detail||!pressedControl) return
  const start=pressedControl,end=pressTarget(e.target)
  pressedPanel=pressedControl=null
  if(start.length===end.length&&start.every((value,i)=>value===end[i])) return
  e.preventDefault()
  e.stopImmediatePropagation()
},true)

// Changing the active control cancels only the draft, never the applications window.
for(const event of ['pointerdown','focusin']) document.addEventListener(event,e=>{
  if(!e.target.closest('.job-popup,[data-action=newAdvert]')) closeJobDraft($('#win-hire'))
},true)
window.addEventListener('blur',()=>closeJobDraft($('#win-hire')))

// A tap on the map or another control dismisses window options without consuming the tap.
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.window-options')) panels.querySelector('[data-action=windowOptions][aria-expanded=true]')?.setAttribute('aria-expanded','false')
},true)

function titleHandle(target) {
  return target.closest('#catalogue [data-edit=palette]')||
    !target.closest('button,select,input,a')&&target.closest('.title,#boxArt,.plan-head,#project>b,#planner>strong')
}

// Phones can retarget a heading to the adjacent Back button. Both events need the same hit test.
function titleAt(e) {
  const finger=e.changedTouches?.[0]||(e.pointerType==='touch'&&e)
  const hit=finger&&e.target.closest('button')?document.elementFromPoint(finger.clientX,finger.clientY):e.target
  const title=hit&&titleHandle(hit)
  if(title&&title.contains(e.target)) return title
}

function raiseDeskWindow(win) {
  if(win?.parentElement!==panels||win===panels.lastElementChild||win.classList.contains('reading-large')) return
  panels.append(win)
  sceneDirty=true
}

// A visitor's window can move from the desk into a native modal. Drag its current container.
function dragTitle(e) {
  if(!e.isPrimary||e.button!==0) return
  const title=titleAt(e)
  if(!title) return
  const win=e.currentTarget===panels?title.closest('.window'):e.currentTarget
  if(!win||win.classList.contains('reading-large')) return

  // WebKit can start dragging a portrait that slides under the mouse on the first move.
  if(e.pointerType==='mouse'&&!title.matches('button')) e.preventDefault()
  const x=win.offsetLeft,y=win.offsetTop

  // Only free panels change stacking order. The browser keeps the modal background inert.
  raiseDeskWindow(win)
  trackTitleDrag(title,e,(dx,dy,first)=>{
    if(win===worksMenu) {
      if(first) win.classList.add('floating')
      return positionWorksMenu(x+dx,y+dy)
    }
    if(first) {
      win.style.margin='0'
      win.classList.remove('cascade')
      win.style.bottom=win.style.right='auto'
    }
    moveWindow(win,x+dx,y+dy)
    if(coach.tip?.host===win) placeHint()
  })
}

// Some touch-capable browsers send a mouse click without a preceding pointerdown.
panels.addEventListener('click',e=>{
  const title=titleHandle(e.target)
  if(title) raiseDeskWindow(title.closest('.window'))
})

// A provider-owned dialog uses the same gesture but keeps its own layout and stacking context.
function trackTitleDrag(title,e,move) {
  title.moved=false
  title.setPointerCapture(e.pointerId)
  title.onpointermove=event=>{
    if(event.pointerId!==e.pointerId) return
    const dx=event.clientX-e.clientX,dy=event.clientY-e.clientY
    if(!title.moved&&Math.hypot(dx,dy)<5) return
    move(dx,dy,!title.moved)
    title.moved=true
  }
  title.onlostpointercapture=event=>{
    if(event.pointerId===e.pointerId) title.onpointermove=title.onlostpointercapture=null
  }
}

function resetDialogPosition(dialog) {
  dialog.style.margin=dialog.style.inset=''
}

// Keep a dragged dialog on screen after rotation, language changes and growing lists.
const deskDialogs=document.querySelectorAll('dialog')
const planWindows=[$('#planner'),$('#catalogue'),$('#project')]
const toolWindows=[...planWindows,layerMenu,supplierMenu]
const partyCard=document.getElementById('party')
for(const btn of partyCard.querySelectorAll('button:not([data-panel])')) btn.onclick=dismissParty
const dialogLayout=new ResizeObserver(()=>{
  if(!officeCard.hidden) refitWindow(officeCard)
  if(!partyCard.hidden) requestAnimationFrame(fitParty)
  for(const dialog of deskDialogs) {
    if(dialog.open&&dialog.style.left) moveWindow(dialog,dialog.offsetLeft,dialog.offsetTop)
  }
  for(const tool of toolWindows) if(!tool.hidden) refitWindow(tool)
})
dialogLayout.observe(document.body)
dialogLayout.observe(officeCard)
dialogLayout.observe(partyCard)
dialogLayout.observe(notificationShelf)

// A native fling can swallow the next tap. Keep title buttons on the normal tap and long-press path.
for(const host of [panels,officeCard,partyCard,worksMenu,...deskDialogs,...toolWindows]) {
  host.addEventListener('pointerdown',dragTitle)
  host.addEventListener('touchstart',e=>{
    const title=titleAt(e)
    if(e.cancelable&&title&&!title.matches('button,#boxArt')) e.preventDefault()
  },{passive:false})
}
for(const host of toolWindows) dialogLayout.observe(host)
for(const dialog of deskDialogs) {
  dialogLayout.observe(dialog)
  dialog.addEventListener('close',()=>resetDialogPosition(dialog))
}

// The same painted symbols serve the top bar, the business strip and window titles.
const panelCanvases=new Map()
function drawIcon(icon,key) {
  panelCanvases.set(key,icon)
  icon.width=132
  icon.height=110
  setup(icon.getContext('2d'))
  ctx.scale(2,2)
  ctx.translate(33,28)
  switch(key) {
    case 'order':
      ctx.scale(.73,.73)
      crate(-.25,-.25,0,.8)
      crate(.49,-.25,0,.65)
      crate(-.2,.51,0,.64)
      break
    case 'crew':
      ctx.scale(.74,.74)
      for (let i=0;i<3;i++) local((i-1)*23,50+6*(i%2),()=>person(i,0,0,.42,i===2?-1:1))
      break
    case 'bank':
      rect(-22,14,44,6,'#cb9764',ink,2)
      for(const x of [-18,-7,4,15]) {
        rect(x,-9,6,23,'#fff9d8',ink,2)
        rect(x-1,10,8,4,'#ead6a9')
      }
      poly([-24,-9,0,-23,24,-9,24,-6,-24,-6],'#f4e3bb',ink,2.4)
      dot(0,-13,3.2,'#d39234')
      break
    case 'market':
      rect(-18,-3,36,23,'#f3d996',ink,2)
      rect(-12,1,24,12,'#91c9ce',ink,2)
      for(let i=0;i<5;i++) {
        const x=-25+10*i,c=i%2?'#fff5ce':'#ea4934'
        poly([x,-4,x+10,-4,(x+10)*.8,-19,x*.8,-19],c)
        rect(x,-5,10,7,c,ink,1.35,3)
      }
      break
    case 'lab':
      poly([-6,-20,6,-20,6,-5,19,15,17,20,-17,20,-19,15,-6,-5],'#d4f3ec',ink,2.3)
      poly([-9,3,9,3,16,15,15,17,-15,17,-16,15],'#29a994',null)
      rect(-9,-22,18,5,'#adaf99',ink,2,2)
      for(let i=0;i<4;i++) dot((i%2)*7-4,11-i*6,2.4,'#ffe071',ink,1)
      break
    case 'paper':
      ctx.rotate(.12)
      rect(-23,-17,45,35,'#f1e7c9',ink,2.2,3)
      rect(-18,-13,36,6,ink,null)
      rect(-18,-3,13,12,'#8a999d')
      for(let i=0;i<5;i++) line([i===4?-18:0,-3+i*4,17,-3+i*4],ink,1.7)
      break
    case 'clock':
      rect(-18,-16,36,33,'#f9f2cf',ink,2,4)
      rect(-18,-16,36,10,'#7eb2b4',ink,2,2)
      for(const x of [-10,9]) rect(x,-21,3,10,'#bbd5ce',ink,2,2)
      for(let i=0;i<8;i++) rect(-13+7*(i%4),-1+Math.floor(i/4)*8,4,4,ink,null)
      break
    case 'account':
      for(let j=0;j<2;j++) for(let i=0;i<6-4*j;i++) {
        const x=-9+j*20,y=9+j*6-i*4
        oval(x,y,13,6,'#efa818')
        oval(x,y-2,13,6,'#ffde49')
        oval(x,y-2,8,3,null,'#d08b13',1.2)
      }
  }
}

// Only automatic reports on world events use the six-month delivery interval.
let unreadExtra=null
let nextPaperMonth=0,nextPaperTime=0

// Reading time follows the foreground desk, independently of simulation speed.
let modalHold=null,heldMillis=0
function readingNow() {
  return (modalHold?.tick??performance.now())-heldMillis
}

// Save the existing wall-clock deadline with any ongoing interruption already credited.
function paperDeadline() {
  if(modalHold?.owner!==state||nextPaperTime<=modalHold.wall) return nextPaperTime
  return nextPaperTime+Date.now()-modalHold.wall
}

// Nested dialogs and the planner share one hold. A manual pause leaves the desk readable.
function syncReadingClock() {
  const blocked=!!(floorPlan||briefingShelf.firstElementChild||guidancePaused(state)||specialReading()||$('dialog[open]'))
  if(blocked===!!modalHold) return
  if(blocked) modalHold={tick:performance.now(),wall:Date.now(),owner:state}
  else {
    nextPaperTime=paperDeadline()
    last=performance.now()
    heldMillis+=last-modalHold.tick
    modalHold=null
  }
  armNoticeTimer(readingNow())
}

// Observe modal transitions even when the paused game has no frame to render.
const modalStack=new Set()
const modalChanges=new MutationObserver(changes=>{
  syncReadingClock()

  // Native dialogs stack in opening order, independently of DOM order and keyboard focus.
  if(!changes.some(change=>change.attributeName==='open')) return
  for(const {target,attributeName} of changes) if(attributeName==='open') {
    modalStack.delete(target)
    if(target.matches(':modal')) modalStack.add(target)
  }
  const front=[...modalStack].at(-1)
  document.body.toggleAttribute('data-modal',!!gameId&&!!front)
  for(const dialog of modalStack) dialog.classList.toggle('covered',dialog!==front)
  if(front&&!playMenu.hidden) closePlayMenu()
  if(!volumeMenu.hidden&&volumeMenu.closest('dialog')!==(front??null)) closeVolumeMenu()
})
for(const dialog of document.querySelectorAll('dialog')) modalChanges.observe(dialog,{attributeFilter:['open']})
for(const el of [officeCard,callPause]) modalChanges.observe(el,{attributeFilter:['hidden']})
for(const el of [panels,briefingShelf]) modalChanges.observe(el,{childList:true})
modalChanges.observe(document.body,{attributeFilter:['class']})

function bookmarkPaper(month) {
  unreadExtra=month
  $('header [data-panel=paper]').classList.toggle('unread',month!==null)
}
function readPaper(month,opening=false) {
  if(opening||month!==issue) rustle(opening?0:Math.sign(month-issue))
  issue=month
  if(editionDesks.get(state)?.month===month) editionDesks.delete(state)
  if(month===unreadExtra) bookmarkPaper(null)
}

// Hidden tabs have no frame loop to notice the end of the month.
function checkpointMonth() {
  if(state.month===savedMonth||state.lost) return
  savedMonth=state.month

  // Yesterday's world news keeps its bookmark, but cannot block today's invitations.
  const pending=editionDesks.get(state)
  if(pending?.month!=null&&pending.month!==savedMonth) editionDesks.delete(state)
  if(!savedMonth) return
  const n=state.news[0]
  if(n.month!==savedMonth||!n.extra) return

  // Keep the latest bookmark, but let a pending illustrated front page lead.
  bookmarkPaper(n.month)
  if(editionDesks.get(state)?.pages) return
  if(!state.deliveries&&state.month<=2&&state.job&&state.achievements?.product) return
  editionDesks.set(state,{month:n.month})
  deliverWaitingPaper(state)
}

// Opening an invention from the paper or a machine only pins the relevant sheet.
function readTechnology(id,source) {
  openPanel('lab')
  const win=$('#win-lab')
  if(!win||!labIndex[id]) return
  if(source) win.labSource=source
  labAction(win,'labPick',id)
}

// Construct a window without touching the map tools or the existing desktop.
function createPanel(id) {
  const win=document.createElement('section')
  win.id='win-'+id
  win.dataset.kind=id
  win.className='window '+id
  if(id==='lost'&&!state.listing?.dismissed) win.classList.add('paper')
  win.innerHTML='<div class="title"><span></span><button aria-label="Schließen" data-action="close">×</button></div><div class="content"></div>'
  win.querySelector('.title span').textContent=id==='lost'&&state.listing?.dismissed?'Abberufung':titles[id]||(id==='end'?'Auftrag erfüllt':'Neue Schicht')
  if(win.matches('.lost.paper')) win.querySelector('.title span').after(document.createElement('small'))
  translateTree(win.querySelector('.title'),true)
  titleArt(win,id)
  if(id!=='production') addHintButton(win.querySelector('.title'))
  return win
}

function openPanel(id,subject) {
  if(floorPlan&&!floorPlan.visit) return
  if(id==='clock') return showGames()
  if(['district','land'].includes(id)&&toolView?.key!==id) return openTool(id)
  if(state.lost&&!['lost','welcome'].includes(id)) return
  if(id==='hire') readingPost.add(state)
  if(id==='paper') {
    // Only this month's and last month's headlines can take precedence over today's customer mail.
    if(unreadExtra!==null&&state.month-unreadExtra>1) bookmarkPaper(null)
    readPaper(Number.isInteger(subject)?subject:subject?.month??unreadExtra??state.month,true)
  }
  const previous=panels.lastElementChild

  // Conversations and goal previews have their own place in the window stack.
  const talking=id==='worker'&&subject==='talk'
  const panelId=talking?'win-workerTalk':id==='guide'&&subject?.target?'win-goalPreview':'win-'+id
  let win=id==='object'?objectWindow(selected):document.getElementById(panelId)

  // A map hit and the team list identify the same person, even while the floater serves a different line.
  const driver=id==='cart'?(subject?.driver??state.posts[2]):null
  const sameCart=win&&id==='cart'&&win.cartDriver===driver
  const sameFile=win?.id==='win-worker'&&subject?.fromTalk&&personSerial===state.workers[personIndex]?.serial
  const sameTalk=talking&&win&&win.talkSerial===state.workers[personIndex]?.serial
  const sameStaffDraft=subject&&['staffScope','staffTransfer'].includes(id)&&win?.draft===subject
  if(!win) {
    win=createPanel(id)
    win.id=panelId
    installReadingWindow(win)
    panels.layoutKey=null
  } else {
    if(!sameFile&&!sameTalk&&!sameCart&&!sameStaffDraft&&!productionDesk(win)&&id!=='cartReport'&&previous?.dataset.kind!=='cart')
      win.querySelector('.content').scrollTop=0

    // Choosing the career star again ends its one-off map preview.
    if(id==='guide'&&win.classList.contains('map-preview')) {
      win.classList.remove('map-preview')
      panels.layoutKey=null
    }
  }

  // A phone can change the width of a hidden window and clamp its previous scroll position.
  if(previous&&previous!==win&&(id==='management'||id==='paper'||previous.matches('.flow-view,.cartReport,.cart,.guide,.career,.lab,.catalog,.staffScope,#win-workerTalk'))) {
    previous.inspectionTop=previous.querySelector('.content').scrollTop
    if(previous.lab) rememberLabView(previous)
  }

  // Restore the route or lot's map when its facilities window closes.
  if(previous!==win&&['rail','water','shipping','lab','bank'].includes(id)) win.atlasPage=atlasPage()
  panels.append(win)

  // Only the active map tool and its site list need space for the district underneath.
  win.classList.toggle('map-tool',!!toolView&&(toolView.key===id||id==='groupDesk'))

  // A reused desk may still carry a back button from an earlier product comparison.
  if(previous?.dataset.kind==='guide'&&win.previousProduct) setProductReturn(win)
  delete win.returnTo
  delete win.fileView
  if(!sameFile) delete win.raiseQuote
  if(id==='cash') win.fromSupplier=subject?.fromSupplier
  if(id==='worker') {
    const serial=state.workers[personIndex]?.serial
    if(!sameTalk) win.reply=null
    if(talking) win.talkSerial=serial
    else {
      personSerial=serial
      fireSerial=null
      if(win.fromTalk!==subject?.fromTalk) panels.layoutKey=null
      win.fromTalk=subject?.fromTalk
    }
  }
  if(id==='career'||id==='guide') delete win.inspectionTop
  if(id==='career') {
    win.albumFirst=subject==='album'
    if(subject!=='album') delete win.careerChapter
  }
  if(id==='guide') win.proposal=subject?.target
  if(id==='constraints') win.forService=subject==='service'
  if(id==='vehicle'&&win.vehicle!==subject) {
    win.vehicle=subject
    win.motorOpen=subject
    win.vehicleTab=0
    delete win.motorSize
    delete win.shippingPost
    delete win.sale
  }
  if(id==='routeEdit'&&subject) selectService(state,win,subject.from,subject.to,subject)
  if(id==='hire') {
    closeJobDraft(win)
    win.hiringSource=subject
  }
  if(id==='paper') {
    // Explicit opens start a new reading even if the same issue was already on the desk.
    delete win.sponsorView
    if(subject?.bundle) {
      win.bundle=subject.bundle
      win.extraPage=win.bundle[0]
    } else if(subject?.month!=null) win.extraPage=state.editions.pages.indexOf(subject)
  }
  if(id==='market') {
    setProductReturn(win)
    win.classList.toggle('overview',!!subject)
    if(subject) win.board=subject==='overview'?win.board||marketBoard(state.product):subject
    panels.layoutKey=null
  }
  if(id==='order') win.truckView=subject==='truck'
  if(id==='order'&&subject) {
    win.orderStage=win.truckView?'all':subject
    win.orderQuery=''
    if(subject==='queued') win.expandedOrder=null
  }
  if(id==='prepare') win.preparedLot=subject
  if(['staffScope','staffTransfer','lineOrder'].includes(id)) win.draft=subject
  if(id==='staffing'&&subject) {win.trade=subject;win.staffPage=0}
  if(id==='parts') win.partAdvice=subject
  if(id==='catalog') {
    win.catalog=subject||catalogView(state,catalogId)
    delete win.inspectionTop
    const input=win.querySelector('.catalog-search input')
    if(input) {
      input.blur()
      updateSearch(input,'')
    }
    win.querySelector('.content').scrollTop=0
    win.lastText=null
  }
  if(id==='labMachines') {
    win.machineOffer=subject
    win.machineFilter=subject?'fresh':'all'
  }

  // The tree owns its selection and viewport. Direct opens use the same starting project as the list.
  if(id==='labTree'||id==='labSheet') {
    win.classList.add('lab')
    const tree=id==='labSheet'&&$('#win-labTree')
    if(tree) win.lab=tree.lab
    else {
      const book={...labBook(subject??defaultLabProject(state)),list:false,locate:true}
      if(previous?.lab?.id===book.id) book.machine=previous.lab.machine
      setLabBook(win,book)
    }
  }
  if(id==='lab') {
    // A research path opened from a specific table must lead back to that table.
    const machine=inspectedMachine(state,previous)
    if(machine&&machine!==state.cart) win.labSource=machineKey(machine)
    else delete win.labSource
    win.upgradeGoal=subject
    if(subject!==undefined) {
      const {next}=researchPath(state,subject)
      win.lab={...labBook(next??subject),detail:true,locate:true}
    }
    if(win.labSource&&win.lab) delete win.lab.machine
  }
  if(id==='street'&&subject) win.interview={person:subject,id:state.product}
  if(id==='reception'&&subject!=='handbook') {
    delete win.handbook
    win.hildeIndex=0
    win.hildeQuiet=false
    win.hildeReading=false
    greetHilde(state)
  }
  if(id==='exhaust') win.exhaustSource=subject
  if(id==='groupDesk') win.groupPage=subject
  if(id==='management') {
    win.leadFocus=subject==='lead'
    delete win.appointment
    delete win.careTarget
    if(previous!==win) win.decisionSource=previous?.dataset.kind==='guide'?null:previous
    if(win.leadFocus&&deskRole==='technical'&&previous) {
      const machine=inspectedMachine(state,previous)
      const drive=machine?.lineId?state.lines.find(l=>l.id===machine.lineId):machine
      if(drive&&serviceDrives(state).includes(drive)) win.careTarget=drive
    }
  }
  if(id==='object') {
    if(win.objectTarget!==selected) {
      delete win.stationTab
      delete win.cartReturn
      delete win.cartPicker
      delete win.crewTrade
    }
    win.objectTarget=selected
    win.owner=state
    delete win.saleTarget
  }
  // Following historical evidence keeps the same period and cause in the station window.
  const target=inspectedMachine(state,win)
  const past=previous!==win&&previous?.review
  if(target&&previous?.forService) win.stationTab='run'
  if(target&&id!=='cart'&&past?.days&&!previous.forService) {
    const rows=floorReview(state,target,false,past.days)
    const source=past.rows[past.index]?.key
    const index=Math.max(0,rows.findIndex(r=>r.key===source))
    win.review={rows,index,days:past.days,focus:floorKey(state,target),flow:false,prior:0}
  } else if(target&&previous!==win) delete win.review

  // Only a new report borrows the line and period from the bottleneck tree.
  const jump=id==='cartReport'&&win.days==null
  if(jump) {
    const tree=previous?.dataset.kind==='constraints'?previous:null
    win.scope=tree?.scope||0
    win.haulRoute=tree&&subject?.route
    win.days=tree?(tree.days||30):90
    win.haulYear=win.days===meterYear
  }
  if(id==='cart'&&!sameCart) {
    win.cartDriver=driver
    win.haulRoute=previous?.dataset.kind==='cartReport'?previous.haulRoute:null
    win.days=subject?.days===MONTH||past?.days===MONTH?MONTH:90
    win.scope=previous?.scope??cartLine(workerBySerial(state,driver)||{})??0
    delete win.haulDetail
    delete win.meterHidden
    delete win.cartPath
    delete win.stockSide
    delete win.inspectionTop
    win.querySelector('.content').replaceChildren()
    delete win.lastText
  }
  if(id==='cart') {
    win.cartRobot=subject?.robot
    if(subject?.path||subject?.robot!=null) win.cartPath=subject.path||cartLeg(state,cartActor(state,win,workerBySerial(state,driver)))
  }
  if(id==='staffScope'||talking) win.classList.add('map-preview')
  const inspect=productionDesk(win)||id==='exhaust'||!!target
  if(inspect!==win.classList.contains('flow-view')) {
    win.classList.toggle('flow-view',inspect)
    panels.layoutKey=null
  }

  // Even while paused, a floating hint must yield before the new window can receive clicks.
  if(coach.tip?.anchor) hideHint()
  sceneDirty=true

  // Measure the usable desk after the active alert has moved into or out of its window.
  if(previous!==win&&(panelCoversAlarm(id)||panelCoversAlarm(previous?.dataset.kind))) updateNotices(state,readPressure(state))
  arrangeDesk()
  refreshPanel(win)
  if(jump&&win.haulRoute) win.querySelector('.haul-select')?.scrollIntoView({block:'start'})
  if(id==='paper') markArticleRead(win)
  if(id==='career') revealCareer(win,subject)
}

// A workstation and a notification lead to the same letter, even after other people have left.
function showApplicant(serial,win) {
  const applicant=serial==null?null:state.applicants.find(w=>w.serial===serial)
  if(serial!=null&&!applicant) return
  const machine=inspectedMachine(state,win)
  openPanel('hire',machine&&applicationSource(state,win,machine,applicant))
  const letter=serial==null?$('#win-hire [data-fold=spontaneous] [data-candidate]')||$('#win-hire [data-candidate]:not(:has(.reply-time))'):
    $('#win-hire [data-candidate="'+serial+'"]')
  if(!letter) return
  letter.closest('details').open=true
  letter.tabIndex=-1
  letter.focus({preventScroll:true})
  const tall=letter.offsetHeight>letter.closest('.content').clientHeight
  letter.scrollIntoView({block:tall?'start':'center',inline:'nearest'})
}

function act(win,action,trigger) {
  const [command,arg]=action.split(":")
  const n=Number(arg),s=state
  const id=win.dataset.kind, p=id==='object'?win.objectTarget:state.presses[+id.slice(-1)]
  if(command==='staffFile'||command==='candidateFile'||command==='fileBack') return inspectStaffFile(s,win,action)
  if(command==='close') {
    if(win.parentElement!==panels||id==='lost') return
    const suppliers=win===panels.lastElementChild&&win.fromSupplier
    if(id==='labSheet') rememberLabView(win)
    if(win.atlasPage&&(id==='plant'||win.atlasPage.win===win.previousElementSibling)) return returnAtlas(win)
    if(toolView&&!floorPlan&&id===toolView.key) leaveTool()
    else win.remove()
    if(id==='order'&&win.fromCounter) $('#counter')?.focus({preventScroll:true})
    updateUI(true)
    if(suppliers) resumeSupplier(suppliers)
    const talk=panels.lastElementChild
    if(inWorkerTalk(win)&&win.returnTo===talk) {
      talk.querySelector('[data-action="stationTalk:'+win.talkSerial+'"]')?.focus({preventScroll:true})
    }
    if(win.fromTalk&&talk?.talkSerial===personSerial) talk.querySelector(win.fromTalk)?.focus({preventScroll:true})
    if(talk&&win.staffSource===talk&&win.draft) {
      talk.querySelector('[data-action="'+id+':'+win.draft.serial+'"]')?.focus({preventScroll:true})
    }
    if(id==='labTree'&&panels.lastElementChild?.id==='win-lab') {
      $('#win-lab [data-action="labView:tree"]')?.focus({preventScroll:true})
    }
    return
  }
  if(s.lost&&!['lost','welcome'].includes(id)) return
  if((win.reply?.observation||win.reply?.liveIssue)&&command!=='interview'&&
    [...win.querySelectorAll('.worker-answer [data-action]')].some(b=>b.dataset.action===action)) {
    const w=s.workers[windowWorkerIndex(s,win)]
    const live=currentWorkerReply(s,w,win.reply)
    if(live.action?.[1]!==action&&live.extra?.[1]!==action) return updateUI(true)
  }
  if(id==='lost'&&['readVerdict','returnVerdict','compareVerdict','ledgerStep'].includes(command)) {
    return turnLastEdition(win,command,n)
  }
  if(id==='object') {
    if(!s.objects.includes(win.objectTarget)) return
    selected=win.objectTarget
  }
  if(command==='stationCarts') {
    const key=action.slice(command.length+1)
    win.cartPicker=key&&win.cartPicker!==key?key:null
    refreshPanel(win)
    win.querySelector('.station-carts')?.scrollIntoView({block:'nearest'})
    return
  }
  if(win.cartPicker) {
    delete win.cartPicker
    refreshPanel(win)
  }
  if(shortcutAction(s,win,command,arg)||stationCommand(s,win,command,arg)) return updateUI(true)
  if(command==='askStreet') {
    askResident(s,win.interview,arg)
    return updateUI(true)
  }
  if(lotteryAction(s,win,command,arg)) return updateUI(true)
  if(command==='offerRaise'||command==='briefing'&&Object.hasOwn(payOffers,arg)||command==='grantRaise'||command==='cancelRaise') {
    return handleRaise(s,win,command,arg)
  }
  if(command==='briefing') return handleBriefing(s,arg)
  if(['meterPick','focusLine','deskMachine','deskCause','lineMode','reserveSize'].includes(command)) {
    return deskCommand(s,win,command,action.slice(command.length+1))
  }
  if(command==='readingDoor') {
    const site=directCartDoor(s)
    if(site&&site.y===+arg&&!floorPlan) {
      const scroll=win.querySelector('.content').scrollTop
      proposeWork(site,[wallX+.5,site.y+.5,.4])
      if(floorPlan) floorPlan.returnDesk={win,scroll}
    }
    return updateUI(true)
  }
  if(command==='deskBook') return deskBrowse(s,win,arg)
  if(command==='lineControl') return controlCommand(s,win,action.slice(command.length+1))
  if(command==='drumRead') return turnReadingPage(s,win,arg)
  if(command==='drumLesson') return drumLesson(win,arg)
  if(command==='drumNode') return drumFocus(s,win,action.slice(9))
  if(command==='reviewStop') return inspectReview(action.slice(11))
  if(command==='inspectCart') {
    if(win.dataset.kind==='cartReport') {
      win.cartPick=n
      refreshPanel(win)
    }
    const path=action.split(':').slice(2).join(':')
    if(path&&!stationDrivers(s,path).some(w=>w.serial===n)) return refreshPanel(win)
    return openPanel('cart',{driver:n,days:win.days,path})
  }
  if(command==='haulPath') {
    clearLane()
    win.meterHidden=false
    win.haulDetail=win.haulDetail===arg?null:arg
    panels.layoutKey=null
    updateUI(true)
    if(win.haulDetail) {
      const row=win.querySelector('.control-anchor')
      row?.scrollIntoView({block:'center'})
      placeMeterNote(win)
    }
    return
  }
  if(command==='floorPeriod') return changeFloorPeriod(s,win,arg)
  if(command==='problem') return showProblem(action.slice(8))
  if(command==='problemMotion') return toggleProblemMotion()
  if(command==='remedy') {
    if(id==='briefing') return visitRemedy(s,win,action)
    const cause=problemById(s,win.leadId)
    remedyAction(s,cause,action)
    return updateUI(true)
  }
  if(command==='flowFit') return frameMachine(s,true)
  if(command==='traceAir') return inspectExhaust(s,win.objectTarget||inspectedMachine(s,win))
  if(command==='ductQuote') return planDucts(s,win,arg==='filter')
  if(command==='finishPlan') return proposeFinish(s,n)
  if(command==='blueprint'||command==='construct') {
    if(arg) {
      const suggest=!floorPlan&&(devices[arg]||arg==='gen')&&win.querySelector('.upgrades')
      const anchor=suggest&&(inspectedMachine(s,win)||win.objectTarget||s.fittings[1])
      const desk=!floorPlan&&win?{win,scroll:win.querySelector('.content').scrollTop}:null
      const equipment=arg==='bench'&&win.catalog?.extra?parallelEquipment(s,catalogId):undefined
      beginConstruction(arg,equipment)
      if(desk&&floorPlan) floorPlan.returnDesk=desk
      if(anchor&&building===arg&&!project) {
        floorPlan.deviceSite=remedySite(s,arg,arg==='conveyor'?(anchor.lineId||0):'',equipmentPoint(anchor))
      }
    } else startPlanner()
    return updateUI(true)
  }
  if(command==='relocate') return startPlanner(id==='object'?selected:id==='office'?s.fittings[0]:id.startsWith('table')?s.fittings[1+Number(id.slice(-1))]:p)
  if(command==='equity') {
    exchangeAction(s,arg)
    return updateUI(true)
  }
  if(visitAction(s,action)) {
    updateVisitDesk(s)
    return updateUI(true)
  }
  if(command==='volumes') {
    volumeProduct=n
    openPanel('volumes')
    return
  }
  if(careerAction(s,command,arg,win)||guideAction(s,command,arg,win)||inspectionAction(s,command,arg,win)) return updateUI(true)
  if(townAction(s,command,arg,win)||patentAction(s,command,arg,win)||networkAction(s,command,arg,win)) return updateUI(true)
  switch(command) {
    case 'wealthPick': case 'wealthShow': case 'wealthReturn': wealthAction(s,win,command,arg); break
    case 'service': service(state,p); break
    case 'panel': openPanel(arg,trigger?.dataset.haul?{route:trigger.dataset.haul}:undefined); break
    case 'tradePress':
      if(!id.startsWith('trade')) return proposeWork({kind:'replace',i:s.presses.indexOf(p)},equipmentPoint(p))
      if(!p.removed) tradePress(s,p)
      if(p.removed) win.remove()
      break
    case 'manual':case 'autoBuy':case 'autoOrder': {
      const role=command==='manual'?arg:command==='autoBuy'?'buying':'sales'
      if(role==='technical') {
        const drive=p?.lineId?s.lines.find(l=>l.id===p.lineId):p
        if(drive) setLocalCare(s,drive,false,true)
      } else if(role==='buying'||role==='sales') {
        if(supervision(s,0,role)) setMandate(s,0,role,0)
        s[role==='buying'?'autoBuy':'autoOrder']=command!=='manual'
      }
      break
    }
    case 'threshold':case 'care': {
      const drive=p?.lineId?s.lines.find(l=>l.id===p.lineId):p
      if(!drive) break
      if(command==='care') setLocalCare(s,drive,true,true)
      else if([10,20,40].includes(n)) {
        drive.threshold=n
        drive.thresholdOverride=true
      }
      break
    }
    case 'deskSource':
      if(s.news.some(item=>item.month===issue&&item.column?.source===n)&&s.news.some(item=>item.month===n)) readPaper(n)
      break
    case 'extraPage': return turnExtra(win,n)
    case 'older': readPaper(issue-1); break
    case 'newer': readPaper(issue+1); break
    case 'today': readPaper(s.month); break
    case 'labMachines': openPanel('labMachines',latestMachineOffer(s,arg)); break
    case 'labMachineFilter': win.machineFilter=arg; break
    case 'labLocate': {
      const o=machineByKey(s,arg)
      if(o) focusLocation(win,...iso(...retrofitPoint(s,o)),1.6,240,170)
      break
    }
    case 'labView':case 'labZoom':case 'labPick':case 'labList':case 'labPage':case 'labFilter':case 'labClear':case 'labFlow':
      labAction(win,command,arg)
      break
    case 'readTech': {
      const [tech,source]=arg.split('/')
      readTechnology(+tech,source)
      break
    }
    case 'upgradePath': openPanel('lab',n); break
    case 'researchGoal': setResearchGoal(s,n); break
    case 'clearResearchGoal': setResearchGoal(s); break
    case 'research': learn(s,n); break
    case 'cashSpan': case 'cashPage': changeStatement(s,win,command,arg); break
    case 'bankPage': case 'loanTerm': case 'reviewLoan': case 'increaseLoan':
    case 'fixed': case 'variable': case 'pay': case 'refinance': case 'overdraft':
      bankAction(s,win,action)
      break
    case 'marketItem': marketIndex=n; break
    case 'supplyFor': marketIndex=n;openPanel('market');break
    case 'supplyParts': openSupplySection(n,'component-buy');break
    case 'buyComponents':
      if(!orderComponents(s,marketIndex??s.product,arg)) announce(s,'Konditionen geändert · Prüfen','warning','market')
      break
    case 'buy': {
      const product=marketIndex??s.product
      const terms=win.querySelector('.supply-action')?.dataset.terms
      if(terms===supplyTermsKey(s,product)&&marketListed(s,product)&&n<=affordableBlanks(s,product)) orderMaterials(s,n,product)
      else announce(s,'Konditionen geändert · Prüfen','warning','market')
      break
    }
    case 'stock': {
      const sale=freeStock(s,0,n)
      if(!sale) return announce(s,'Die Ware ist bereits für die Produktion reserviert.')
      book(s,Math.round(sale*s.materials[n]*.86),'Lagerverkauf','sale',[-3.1,4,1.4])
      takeSiteStock(s,0,n,sale)
      s.stock[n]-=sale
      break
    }
    case 'vendor': chooseVendor(s,n); break
    case 'orderList': openPanel('order',arg||'queued'); break
    case 'accept': if(currentTerms(s,n)) selectOrder(s,s.contracts[n]); break
    case 'declineQuote': if(currentTerms(s,n)) declineQuote(s,n); break
    case 'findFitting': findFitting(s); break
    case 'repeatSale': repeatSale(s,n); break
    case 'spot': if(currentTerms(s,n)) selectOrder(s,marketLot(s,n)); break
    case 'extend': {
      const lot=[s.runout,s.job].find(o=>o&&orderKey(o)===arg)
      if(lot) extendContract(s,lot)
      break
    }
    case 'focusWorker': {
      const w=s.workers[windowWorkerIndex(s,win)]
      if(!w) break
      const a=w.post===2&&!w.lineId&&w.agent?.partTo==null?s.cart:w.post===7?liftPosition(s):w.agent
      if(a) {
        // The narrow map preview rewraps the dossier. Keep the two map controls in place.
        const row=win.querySelector('.staff-activity'),content=win.querySelector('.content')
        const offset=()=>row.getBoundingClientRect().top-content.getBoundingClientRect().top
        const top=row&&offset()
        const [u,v]=iso(a.x+.5,a.y+.5,.8)
        focusLocation(win,u,v,1.75)
        if(row) content.scrollTop+=offset()-top
      }
      break
    }
    case 'focusBoss': {
      const {x,y}=s.fittings[0]
      focusLocation(win,...iso(x+2,y+2,officePlan.level),2.55)
      break
    }
    case 'focusTribute': {
      const place=tributeLocation(s)
      focusLocation(win,...iso(place.x,place.y,1.24),2.6)
      break
    }
    case 'focusCar': {
      const {x,y,w,d}=directorParking(s)
      const court=homeMotorCourt(s)
      const [u,v]=iso(x+w/2,court?3.5:y+d/2,.55)
      focusLocation(win,u,v,court?1.86:2.65)
      break
    }
    case 'wage':
      win.payReview=payReview(s,n)
      updateUI(true)
      win.querySelector('.primary-action')?.scrollIntoView({block:'nearest'})
      return
    case 'wageCancel': delete win.payReview; break
    case 'wageApply':
      if(win.payReview?.wage===n&&applyPayLevel(s,win.payReview)) delete win.payReview
      break
    case 'hours': s.hours=n; break
    case 'smoking': s.smoking=arg; break
    case 'declare': s.declaration=n; break
    case 'interview': {
      const w=s.workers[windowWorkerIndex(s,win)]
      if(!w) break
      win.reply=askWorker(s,w,arg,win.reply)
      updateUI(true)
      win.querySelector('.worker-answer')?.scrollIntoView({block:'nearest'})
      return
    }
    case 'worker': personIndex=n; openPanel('worker'); break
    case 'retain': case 'refuseOffer': keepEmployee(s,n,command==='retain'); break
    case 'transferWarning': case 'assign': {
      const target=win.querySelector('[data-action="'+action+'"]')
      if(!target) return
      if(command==='transferWarning'||target.hasAttribute('data-locked')) {
        target.focus({preventScroll:true})
        return queueButtonHelp({target},'focus',0)
      }

      // The course and staffing rows above can change height. Keep the chosen job under the pointer.
      const worker=s.workers.find(w=>w.serial===personSerial)
      if(!assignJob(s,worker,arg)) return
      const top=target.getBoundingClientRect().top
      roster(s,mapOf(s))
      updateUI(true)
      const pressed=win.querySelector('.trade-grid [aria-pressed=true]')
      if(pressed) win.querySelector('.content').scrollTop+=pressed.getBoundingClientRect().top-top
      return
    }
    case 'drill': startDrill(s,arg,id==='worker'?personSerial:undefined); break
    case 'brigade':
      if(s.brigade||brigadeAvailable(s)) s.brigade=!s.brigade
      break
    case 'accidentSite':
      if(s.lastAccident) {
        const {x,y}=s.lastAccident
        focusLocation(win,...iso(x,y,.8),1.85)
      }
      break
    case 'releaseFloor':
      if(s.incident?.victim!==undefined) respondToIncident(s)
      break
    case 'training': train(s,s.workers.find(w=>w.serial===personSerial)); break
    case 'counter': negotiatePay(s,n); break
    case 'replacement': s.replacement=arg==='1'; break
    case 'fire': fireSerial=personSerial; break
    case 'cancelDismiss': fireSerial=null; break
    case 'dismiss': {
      if(personSerial===n&&fireSerial===n&&giveNotice(s,n)) fireSerial=null
      break
    }
    case 'staffJob': staffJob=arg==='Alle'?'':arg;staffPage=0;break
    case 'staffSort': staffSort=arg;staffPage=0;break
    case 'firstStaff': staffPage=0;break
    case 'lastStaff': staffPage=s.workers.length;break
    case 'nextStaff': staffPage++; break
    case 'prevStaff': staffPage--; break
    case 'newAdvert': return win.jobDraft?closeJobDraft(win,true):openJobDraft(win)
    case 'jobMenu':
    case 'jobChoice':
    case 'jobLevel': return editJobDraft(win,command,arg)
    case 'withdrawAdvert':
      withdrawAdvert(s,arg)
      inbox(s).notes.delete('vacancy:'+arg)
      break
    case 'advertiseJob':
      if(id!=='hire') advertiseJob(s,arg)
      else if(win.jobDraft?.job===arg&&advertiseJob(s,arg,false,win.jobDraft.level)) closeJobDraft(win,true)
      break
    case 'showApplicant': showApplicant(n,win); break
    case 'hire':
      hire(s,n)
      roster(s,mapOf(s))
      break
    case 'dock': selected.mode=arg; break
    case 'cancelDrain': cancelRackDrain(s,selected); break
    case 'rackClear': if(selected?.type==='buffer'&&!selected.drain&&!rackLoad(s,selected,true)) setRackConnections(s,selected,selected.port,[]); break
    case 'rackPort': if(selected&&arg!==selected.port) changeRack(s,selected,arg); break
    case 'rackPick': if(selected) changeRack(s,selected,selected.port||(queueMap(s).links.get(selected)?.queue?.output?'out':'in'),arg); break
    case 'rack': assignRack(s,selected,arg); break
    case 'productionMode':
      if(Object.hasOwn(productionModes,arg)&&(arg!=='jit'||hasTech(s,jitTech))&&arg!==(s.productionMode||'push')) {
        s.productionMode=arg
        manualRoutine(s,'production')
      }
      break
    case 'pace': return choosePace(s,win,arg)
    case 'focusStage': {
      const [x,y]=stages[arg].at
      focusLocation(win,...iso(x+.5,y+.5,.8),1.55)
      break
    }
    case 'commission':
      if(commission(s,selected)) advertiseLine(s,s.lines.at(-1))
      break
    case 'retire': retireLine(s,selected.lineId);break
    case 'lineMaintain': service(s,s.lines.find(l=>l.id===selected.lineId));break
    case 'lineProduct': {
      const l=s.lines.find(l=>l.id===selected.lineId)
      if(l&&lineProducts(s,lineMachine(s,l.id)).includes(n)) l.nextProduct=n
      break
    }
    case 'lineBoost': {
      const l=s.lines.find(l=>l.id===selected.lineId)
      setDriveSpeed(s,l,l.speed===1?1.6:1)
      break
    }
    case 'reject': s.applicants.splice(n,1); break
    case 'pact':
      if(win.unionQuote&&!bargain(s,arg,win.unionQuote)) announce(s,'Angebot geändert. Bitte erneut prüfen.','warning','union','union')
      break
    case 'dinner': serveDinner(s,n); break
    case 'advisor': hireAdvisor(s); break
    case 'hilde': hildeAction(s,win,arg); break
    case 'askApplicant': askApplicant(s,n,action.split(':')[2]); break
    case 'repair': respondToIncident(s); break
    case 'unlock': readTechnology(n);break
    case 'sellPlot': sellPlot(s,n); break
    case 'reviewSale': win.saleTarget=selected;break
    case 'cancelSale': delete win.saleTarget;break
    case 'sell':
      if(win.saleTarget!==selected) break
      sellBuilding(s,selected)
      delete win.saleTarget
      if(!s.objects.includes(selected)) win.remove()
      break
    case 'autosave': case 'load': restore(readSlot(command==='load'?'manual':'autosave')); break
    case 'boost': setDriveSpeed(s,p,p.speed===1.6?1:1.6); break
    case 'compareDoor': planDoor(); break
    case 'talks':
      startComparison(s)
      sharedBreaks(s,!s.talks)
      if(!s.talks) rememberPassage(s,'stagger')
      break
    case 'find':
      // An inspection already leaves room for the floor. Keep the same height and scroll position.
      if(win.classList.contains('flow-view')) {
        frameMachine(s)
        if(flowFrame) flowFrame.showCart=true
        focusInRoom(flowRoom(win),...iso(...cartPoint(s,.8)),1.6)
      } else openingFocus(s,win,'cart')
      break
    case 'reset': openRegistry('restart'); break
    case 'rename': openRegistry('edit'); break
  }
  updateUI(true)
  if(id==='paper'&&['older','newer','today','deskSource'].includes(command)) markArticleRead(win)
}

// Avoid invalidating the layout for a clock or balance that has not changed.
function setLabel(node,text) {
  if(node.textContent!==text) node.textContent=text
}

// Preserve the chart between postings. A new game day can also move payments out of the window.
let lastFlow
function updateAccount(s,force) {
  const day=Math.floor(s.time)
  if(!force&&lastFlow?.state===s&&lastFlow.day===day&&lastFlow.money===s.money) return
  lastFlow={state:s,day,money:s.money}

  const trend=cashTrend(s,true)
  const {current,previous,partial}=trend
  const flow=$('#cashflow')
  flow.dataset.sign=flowSign(current)
  const balance=tr(mark(s.money)),amount=tr(flowAmount(current))
  setLabel($('#money'),balance)
  setLabel($('#flowAmount'),amount)
  $('#money').classList.toggle('long',balance.length>9)
  flow.classList.toggle('long',amount.length>8)
  setLabel($('#flowTrend'),previous===null?'—':current>previous?'↗':current<previous?'↘':'→')

  const chart=flowChart(flowHistory(s,trend),true)
  const graph=$('#flowGraph')
  if(graph.lastChart!==chart) {
    graph.innerHTML=chart
    graph.lastChart=chart
  }

  const label=tr('Firmenkasse')+' · '+tr(unitMark(s.money))+'\n'+tr('Cashflow')+' · '+tr(flowPeriod(partial))+' '+tr(flowAmount(current,true))+
    '\n'+tr('Vorherige 30 Tage')+' '+(previous===null?'—':tr(flowAmount(previous,true)))
  const account=$('#account')
  account.setAttribute('aria-label',label+'\n'+tr('Ohne Kreditauszahlungen'))
}

// Refresh an open tooltip as the mouse moves between days inside the same button.
function describeFlow(text) {
  const account=$('#account')
  if(account.getAttribute('aria-description')===text) return
  if(text) account.setAttribute('aria-description',text)
  else account.removeAttribute('aria-description')
  refreshButtonHelp(account)
}

// Snap to the closest recorded day, including sparse monthly readings from older games.
function inspectFlow(e) {
  const graph=e.target.closest('.flow-chart')
  if(!graph) return
  const points=flowHistory(state,cashTrend(state,true)),bounds=graph.getBoundingClientRect()
  const fraction=Math.max(0,Math.min(1,((e.clientX-bounds.left)/bounds.width*240-6)/228))
  const day=points[0].day+fraction*(points.at(-1).day-points[0].day)
  const p=points.reduce((best,next)=>Math.abs(next.day-day)<Math.abs(best.day-day)?next:best)
  const text=tr(dateAt(p.month))+' · '+tr('Tag '+(p.day%MONTH+1))+' · '+tr(flowAmount(p.cash/100,true))
  graph.querySelector('.flow-marker').setAttribute('d','M'+flowX(p.day,points)+' 0V72')
  const report=graph.closest('.flow-report')
  if(report) setLabel(report.querySelector('.flow-period b'),text)
  else describeFlow(tr('Monatsverlauf')+' · '+text+'\n'+tr('Ohne Kreditauszahlungen'))
}
$('#flowGraph').onpointermove=inspectFlow
document.addEventListener('inspectmove',inspectFlow)
$('#flowGraph').onpointerleave=()=>{
  describeFlow(null)
  $('#flowGraph .flow-marker')?.removeAttribute('d')
}
$('#flowGraph').addEventListener('inspectout',$('#flowGraph').onpointerleave)
panels.addEventListener('pointermove',inspectFlow)
panels.addEventListener('pointerdown',inspectFlow)

// Filter unsigned offers in place without visiting the catalogue.
panels.addEventListener('input',e=>{
  if(!e.target.matches('.offer-filter input')) return
  const book=offerBook(state)
  book.query=e.target.value
  book.page=0
  refreshPanel(e.target.closest('.window'))
})

// Ignore passing workers and street traffic while picking a machine in construction mode.
function mapHit(u,v) {
  const hit=hits.findLast(h=>u>=h.u&&v>=h.v&&u<=h.u+h.w&&v<=h.v+h.h&&
    (!h.contains||h.contains(u,v))&&(!h.bench||!underBench(h.bench,u,v)))

  // Only the upgrade symbol opens Ausbau. The adjacent gauges belong to the station itself.
  if(hit?.retrofit&&hit.badgeX) {
    const k=markerScale()/camera.scale
    const dx=u-hit.u-hit.w/2-hit.badgeX*k,dy=v-hit.v-hit.h+14*k
    if(Math.abs(dx)>16*k||Math.abs(dy)>18*k) return {...hit,retrofit:null}
  }
  if(!hit?.citizen) return hit

  // Keep the heart of a working lorry selectable as a rider passes in front.
  return hits.findLast(h=>h.trip&&Math.abs(u-h.u-h.w*.5)<h.w*.18&&Math.abs(v-h.v-h.h*.68)<h.h*.12)??hit
}

let nextUpdate=0
function updateUI(force=false) {
  if(force) {
    sceneDirty=true
    if(hasControl&&!floorPlan) checkIndependence(state,true)
  }
  const [u,v]=screenToMap(pointer.x,pointer.y)

  const previous=pointer.over
  pointer.over=keyboardStation?hits.find(h=>h.id===keyboardStation):mapHit(u,v)
  if(!speed&&!pointer.touch&&(previous?.id!==pointer.over?.id||previous?.trip!==pointer.over?.trip)) sceneDirty=true
  if(toolView&&!building) updateMapHover()
  const tip=$('#tip')
  tip.hidden=state.lost||!keyboardStation&&(pointer.touch||pointer.x<0)||!pointer.over||pointer.over.flow||
    pointer.over.nameplate||!!drag||!!building&&building!=='door'
  world.style.cursor=building?'crosshair':drag?'grabbing':pointer.over?'pointer':'grab'
  const locked=!!(floorPlan||state.lost)
  if(locked) resetWorksMenu()
  if(locked) closeDealMenu()
  if(locked&&deskTrigger) closeDeskMenu()
  if($('#guide').disabled!==locked) $('#business').inert=$('#guide').disabled=$('#desk-guide').disabled=locked
  if(floorPlan) {
    if(floorPlan.visit) updatePlanVisit()
    if(pendingInspection(state)&&!decisionDesk.open) updateDecision(state)
    tip.hidden=true
    updateTools()
    updateNotices(state)
    updateHints(state)
    return
  }
  if (state.lost && !document.getElementById('win-lost')) {
    setSpeed(0)
    building=false
    panels.replaceChildren()
    openPanel('lost')
    saveLocal('resume')
  }
  checkpointMonth()
  updateVisitDesk(state)
  updateDecision(state)
  if(!decisionDesk.open) patentPopup(state)
  offerLottery(state)
  tip.classList.toggle('truck-tip',!!pointer.over?.manifest)
  if(!tip.hidden&&pointer.over.manifest) {
    tip.classList.remove('retrofit-tip')
    updateTruckCard(tip,pointer.over.manifest)
    const h=pointer.over,{x,y,scale}=camera,bounds=world.getBoundingClientRect()
    const truck=new DOMRect(bounds.left+x+h.u*scale,bounds.top+y+h.v*scale,h.w*scale,h.h*scale)
    if(!placeByPanel(tip,world,truck,truck)) placeTooltip(tip,truck)
  } else if(!tip.hidden&&!showRetrofitTip(state,tip,pointer.over)) {
    // Keep the operating status below the gauges when the pointer moves onto their label.
    const h=pointer.over
    const role=h.id==='cart'?tr(stationRole(state,state.cart).text)+'\n':''
    const w=h.id?.startsWith('worker:')&&state.workers[Number(h.id.slice(7))]
    if(w&&w.agent) {
      const [first,...extra]=h.detail.split('\n')
      const task=w.agent.partTo!=null?tr(first):staffTask(state,w)
      const html='<strong>'+properName(w.name)+'</strong><br>'+properName([task,...extra.map(tr)].join('\n'))+dutyNote(state,w,'tip')
      if(tip.workerCard!==html||!tip.firstElementChild?.matches('strong')) tip.innerHTML=tip.workerCard=html
    } else setLabel(tip,tr(h.summary)+'\n'+role+tr(h.detail))
    const bottom=h.marker?camera.y+(h.v+h.h)*camera.scale:pointer.y
    const y=bottom+world.getBoundingClientRect().top
    placeTooltip(tip,new DOMRect(pointer.x,y,0,0))
  }
  if(!force&&speed&&performance.now()<nextUpdate) return
  nextUpdate=performance.now()+(compactGraphics?160:95)
  // One snapshot keeps the production strip, urgent actions and next goal in agreement.
  const report=readPressure(state)
  updateTools()
  updateNotices(state,report)
  arrangeDesk()
  if(!$('#win-hire')&&readingPost.delete(state)) withdrawnPost.delete(state)
  const staff=[...panels.children].findLast(win=>win.dataset.kind==='worker')
  if(staff) personIndex=windowWorkerIndex(state,staff)
  setLabel($('#date'),tr(dateAt(state.month)))
  updateAccount(state,force)

  updateDeskMenu(state,force)
  updateDeals(state,report)
  updateGuide(state,report)
  if(!decisionDesk.open) for(const win of panels.children) refreshPanel(win)
  updateGuidance(state,force&&!clockRunning())
  deliverWaitingPaper(state)
  updateParty(state)
  updateHints(state)
}

function setSpeed(n) {
  sceneDirty=true
  sampleStart=nextPaint=0
  speed=state.lost?0:n
  pausePress(!speed)
  syncApplicationPause()
  labelPlayback()
}
document.addEventListener('click',e=>{
  $('.goal-route')?.remove()
  sceneDirty=true
  const btn=e.target.closest('button')
  if (!btn) return
  buttonSound()
  if(btn.matches(deskButton)) return btn===deskTrigger?closeDeskMenu():showDeskMenu(btn,e.detail===0)
  if(btn.dataset.destination) return openDeskItem(btn.dataset.destination,e.detail===0)
  if (btn.dataset.panel==='help'&&(building||floorPlan)) return updateHints(state,true)
  if (btn.dataset.panel) openPanel(btn.dataset.panel,btn.dataset.view)
  if (btn.dataset.action) {
    const win=btn.closest('.window')

    // The payroll tick can fall between pointer-down and release, while panel refresh is suspended.
    const letter=btn.closest('[data-candidate]')
    if(letter&&/^(hire|counter|reject):/.test(btn.dataset.action)) {
      const index=Number(btn.dataset.action.split(':')[1])
      if(state.applicants[index]?.serial!==Number(letter.dataset.candidate)) return refreshPanel(win)
    }
    const entry=win&&productNavigation(win,btn.dataset.action)
    act(win,btn.dataset.action,btn)
    if(win?.id==='win-guide') showGoalRoute(win,btn.dataset.action)

    // On a phone the map shares the screen with a shorter version of the same panel.
    const opensRoute=/^(supplyRoute|editRoute):/.test(btn.dataset.action)
    if(!opensRoute&&camera.width<=760&&btn.isConnected&&win?.matches('.map-preview:last-child')) {
      btn.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    if(entry) setProductReturn(panels.lastElementChild,entry)
  }
})
const moveHandle=$('#moveHandle')
let drag=null,pinch=null
const fingers=new Map()
world.tabIndex=0
world.setAttribute('aria-description',stationKeysHelp)
world.setAttribute('aria-describedby','tip')
world.onfocus=()=>{
  if(!drag) selectFloorStation()
}
world.onblur=()=>{
  keyboardStation=null
  sceneDirty=true
}

// The ordinary hover coordinates also work when a finger slides onto the map from a button.
world.addEventListener('inspectmove',trackPointer)
world.addEventListener('inspectout',()=>{
  pointer.x=pointer.y=-1
  pointer.touch=true
  $('#tip').hidden=true
  sceneDirty=true
})

function trackPointer(e) {
  keyboardStation=null
  placementError=''
  pointer.touch=e.pointerType==='touch'
  if(e.currentTarget===moveHandle||e.type==='inspectmove') {
    const r=world.getBoundingClientRect()
    pointer.x=e.clientX-r.left
    pointer.y=e.clientY-r.top
  } else {
    pointer.x=e.offsetX
    pointer.y=e.offsetY
  }

  // A visit can pause automatic painting while the selected speed stays at 1×.
  if(!clockRunning()) sceneDirty=true
  if(pointer.touch&&e.type!=='pointerup') fingers.set(e.pointerId,[pointer.x,pointer.y])

  // Clear the tip as soon as a grip or build stroke moves, before hit-testing its destination.
  if(drag&&drag.id===e.pointerId&&!drag.moved&&Math.hypot(pointer.x-drag.x,pointer.y-drag.y)>(pointer.touch?10:5)) {
    drag.moved=true
    if(drag.handle||drag.start) hideHint()
  }
}
function fingerSpan() {
  const [[a,b],[x,y]]=fingers.values()
  return {x:(x+a)/2,y:(y+b)/2,distance:Math.max(1,Math.hypot(x-a,y-b))}
}
function releasePointer(e) {
  fingers.delete(e.pointerId)
  if(e.pointerType==='touch') pointer.x=pointer.y=-1
  if(!fingers.size) pinch=null
  drag=null
  sceneDirty=true
}
world.onpointerdown=moveHandle.onpointerdown=e=>{
  if(noticeCoversMap(e)) return
  following=null
  if(!fingers.size) pinch=null
  world.setPointerCapture(e.pointerId)
  trackPointer(e)

  // A second finger cancels the build stroke. Neither finger may place a tile on release.
  if(fingers.size>1) {
    drag=null

    // Keep the next stroke reachable even when the construction tip wraps across the map.
    if(floorPlan&&building) hideHint()
    const {x,y,distance}=fingerSpan()
    pinch={anchor:screenToMap(x,y),distance,zoom:camera.zoom}
    return
  }
  const start=e.button===0&&strokes.includes(building)?tileUnderPointer():null
  const grip=e.currentTarget===moveHandle
  const handle=e.button===0?(grip?floorPlan.selection:blueprintDragTarget()):null

  // A moving car may already be elsewhere by the time the finger lifts.
  const hit=e.button===0&&!building&&!floorPlan?mapHit(...screenToMap(pointer.x,pointer.y)):null
  const station=hit?.retrofit&&floorMachine(state,hit)
  drag={id:e.pointerId,x:pointer.x,y:pointer.y,u:camera.u,v:camera.v,start,handle,grip,station,citizen:!toolView&&hit?.citizen}
  if(handle) drag.rot=handle.rot||0
}
world.onpointermove=moveHandle.onpointermove=e=>{
  if(e.currentTarget===moveHandle&&!drag&&!pinch) return
  if(e.pointerType==='touch'&&!fingers.has(e.pointerId)) return

  // Hovering a locked message must not show the machine behind it.
  if(!drag&&!pinch&&toolView?.key==='fleet'&&noticeCoversMap(e)) return world.onpointerleave()
  trackPointer(e)

  // With the primary button held, a second mouse button produces pointermove, not pointerdown.
  if(drag?.handle&&e.button===2&&(e.buttons&2)) return turnPiece()
  if(pinch) {
    if(fingers.size!==2) return
    const {x,y,distance}=fingerSpan()
    return zoomAt(pinch.zoom*distance/pinch.distance,x,y,pinch.anchor)
  }
  if(!drag?.moved||drag.id!==e.pointerId||drag.start||drag.handle) return
  camera.u=drag.u-(pointer.x-drag.x)/camera.scale
  camera.v=drag.v-(pointer.y-drag.y)/camera.scale
  clampCamera()
  projectCamera()
}
world.onpointerleave=()=>{
  if(!fingers.size) {
    pointer.x=pointer.y=-1
    sceneDirty=true
  }
}
world.onpointercancel=moveHandle.onpointercancel=releasePointer
world.onlostpointercapture=e=>{
  if(fingers.has(e.pointerId)||drag?.id===e.pointerId) releasePointer(e)
}

// WebKit can deliver a quick tap to the grip even after capture moved to the canvas.
world.onpointerup=moveHandle.onpointerup=e=>{
  if(state.lost||pinch||drag?.id!==e.pointerId) return releasePointer(e)
  trackPointer(e)
  fingers.delete(e.pointerId)
  if(pointer.touch&&held&&!drag.moved) {
    releasePointer(e)
    return updateUI(true)
  }

  // Only the dedicated grip enters move mode on a tap. A tap through a face still picks the floor.
  if(drag.handle&&(drag.moved||drag.grip)) return releaseHandle(e)

  // Turn once on release so a drag with the right button still pans the map.
  if(!drag.moved&&e.button===2) {
    drag=null
    return turnPiece()
  }
  const {citizen,station}=drag
  const single=!drag.moved&&e.button===0&&!noticeCoversMap(e)
  const build=building&&(drag.start||single)
  const plan=build&&!project&&building!=='plot'&&building!=='door'?proposal():null
  drag=null
  updateUI(true)
  if (build) {
    place(plan)
    updateUI(true)
    return
  }
  if(!single) return
  if(floorPlan) return planClick()
  if(pickDrumObject(state,panels.lastElementChild,pointer.over)) return
  if(station) return inspectRetrofit(state,station)
  if(pointer.over?.id?.startsWith('drum:')) return drumFocus(state,panels.lastElementChild,pointer.over.id.slice(5))
  if(pointer.over?.id?.startsWith('review:')) return inspectReview(pointer.over.id.slice(7))
  if(pointer.over?.id?.startsWith('problem:')) return showProblem(pointer.over.id.slice(8))
  if(citizen) return openPanel('street',citizen)
  if(regionClick(pointer.over?.id)||pointer.over?.citizen) return
  if (!pointer.over) return
  const {id,fold}=pointer.over
  if (id.startsWith('worker:')) {
    const index=+id.slice(7),w=state.workers[index]
    if(isCartDriver(state,w)) return openPanel('cart',{driver:w.serial,robot:pointer.over.robot})
    personIndex=index
    openPanel('worker','talk')
  }
  else if (id.startsWith('obj:')) {selected=state.objects[+id.slice(4)];openPanel('object')}
  else if(pointer.over.vehicle||pointer.over.drum==='lift') openPanel('vehicle',pointer.over.vehicle||'lift')
  else openPanel(id)

  // Reveal the collection when a car itself was the way into the office.
  if(!fold) return
  const section=panels.lastElementChild?.querySelector('[data-fold="'+fold+'"]')
  if(section) {
    section.open=true
    section.scrollIntoView({block:'start'})
  }
}

// Keep the same map point under the cursor or the moving midpoint of two fingers.
function zoomAt(value,x,y,[u,v]) {
  sceneDirty=true
  camera.zoom=Math.max(.32,Math.min(3.2,value))
  const scale=baseScale()*camera.zoom
  camera.u=u-(x-camera.width/2)/scale
  camera.v=v-(y-camera.height/2)/scale
  clampCamera()
  projectCamera()
}
function zoom(factor,x=camera.width/2,y=camera.height/2) {
  if(following?.workerSerial!=null) following=null
  zoomAt(camera.zoom*factor,x,y,screenToMap(x,y))
}
function wheelZoomFactor(e,height) {
  // Trackpad pinches arrive as Ctrl-wheel with a logarithmic scale in hundredths.
  const pixels=e.deltaMode===1?32:e.deltaMode===2?height:1
  const sensitivity=e.ctrlKey&&pixels===1 ? .01 : .0015
  return Math.exp(-e.deltaY*pixels*sensitivity)
}
world.onwheel=moveHandle.onwheel=e=>{
  e.preventDefault()
  if(pinch) return
  following=null
  trackPointer(e)

  zoom(wheelZoomFactor(e,camera.height),pointer.x,pointer.y)
}

// Safari on Mac sends cumulative gesture scales. On a touchscreen the pointers own the pinch.
function trackpadGesture(e) {
  e.preventDefault()
  if(fingers.size) return
  if(e.type==='gesturestart') {
    following=null
    const r=world.getBoundingClientRect()
    const x=e.clientX>=r.left?e.clientX-r.left:pointer.x
    const y=e.clientY>=r.top?e.clientY-r.top:pointer.y
    pinch={x,y,anchor:screenToMap(x,y),zoom:camera.zoom}
  } else if(e.type==='gestureend') pinch=null
  else if(pinch&&e.scale>0) zoomAt(pinch.zoom*e.scale,pinch.x,pinch.y,pinch.anchor)
}
for(const type of ['gesturestart','gesturechange','gestureend']) {
  for(const el of [world,moveHandle]) el.addEventListener(type,trackpadGesture,{passive:false})
}
$('#orderPlan').onclick=confirmProject
$('#revisePlan').onclick=()=>{
  project.positions.pop()
  projectStep()
  updateUI(true)
}
function turnPiece() {
  if(!canRotate()) return
  const o=floorPlan?.selection
  const type=floorPlan?.target?.type||o?.type||building
  const turn=rot=>(Number(rot||0)+1)%(isWallPanel(type)?4:2)
  if(drag?.handle) {
    // Keep a drag and all its turns in a single undo step, even before leaving the first tile.
    drag.rot=turn(drag.rot)
    drag.moved=true
    hideHint()
  } else if(o) return queueMove(o,{x:o.x,y:o.y,rot:turn(o.rot)})
  else worksite().rot=turn(worksite().rot)
  placementError=''
  updateUI(true)
}
$('#turnPiece').onclick=turnPiece
$('#cancelBuild').onclick=()=>{clearPlanTool();updateUI(true)}
$('#plus').onclick=()=>zoom(1.25)
$('#minus').onclick=()=>zoom(.8)

const keys=new Set()
function scrollMap(dt) {
  if(worksPan) advanceWorksPan(dt)
  if(drag||pinch||!dt) return
  const x=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
  const y=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
  if(following?.workerSerial!=null) {
    if(!x&&!y) return
    following=null
  }
  if(following&&(x||y||following!==state.visit&&!state.network.trips.includes(following))) following=null
  if(following&&following===state.visit) return centerVisit(state)
  if(following) {
    const pos=tripPose(following)
    const [u,v]=iso(pos.x,pos.y)
    const win=$('#win-fleet')
    if(win&&!win.classList.contains('stowed')) {
      const vehicle=following
      focusLocation(win,u,v-80,camera.zoom)
      following=vehicle
    } else focusMap(u,v-80,camera.zoom)
    return
  }
  if(!x&&!y) return
  camera.u+=x*dt*510/camera.scale
  camera.v+=y*dt*510/camera.scale
  clampCamera()
}
window.addEventListener('keyup',e=>keys.delete(e.key))
window.addEventListener('blur',()=>keys.clear())
world.oncontextmenu=moveHandle.oncontextmenu=e=>e.preventDefault()
window.addEventListener('keydown',e=>{
  // Holding Enter while opening a window must never confirm the newly focused purchase or switch.
  if(e.key==='Enter'&&e.repeat&&e.target.closest('button')) {
    e.preventDefault()
    return
  }
  if(registry.open||firstDesk.open||games.open||releaseDialog.open||e.target===document.getElementById('language')||document.getElementById('privacyDialog')?.open) return

  // The focused history slider owns its navigation keys even while the map is live.
  if(e.target.matches('.production-desk .course input')&&(e.key.startsWith('Arrow')||e.key==='Home'||e.key==='End')) return

  // Arrow keys, Space and Escape belong to the native picker while it has focus.
  if(e.target.matches('select.desk-lines,select.cart-path,#soundVolume')||e.target.closest('#playMenu')) return
  if(e.key==='Escape'&&panels.lastElementChild?.cartPicker) {
    e.preventDefault()
    return act(panels.lastElementChild,'stationCarts')
  }
  const hiring=$('#win-hire')
  if(hiring?.jobDraft&&e.key==='Escape') {
    e.preventDefault()
    if(hiring.jobDraft.menu) editJobDraft(hiring,'jobMenu')
    else closeJobDraft(hiring,true)
    return
  }
  if(e.code==='Space'&&e.target.closest('#win-hire button')) return
  if(e.key==='Escape'&&!callOptions.hidden) {
    closeCallOptions(true)
    return
  }
  if(e.target.matches('.book-search')) {
    if(e.isComposing) return
    if(e.key==='Enter') e.target.closest('.window').querySelector('[data-entry]:not([hidden])')?.click()
    if(e.key==='Escape') e.target.blur()
    return
  }
  if(!decisionDesk.open&&deskKeys(e)) return
  if(!decisionDesk.open&&worksMenuKeys(e)) return
  if(e.code==='Space'&&partyCard.contains(e.target)) return
  if(e.key==='Escape'&&!partyCard.hidden&&!decisionDesk.open) {
    dismissParty()
    return
  }
  if(e.target.matches('.market-tools input,.market-tools select,.buy-selector')) {
    if(e.isComposing) return
    if(e.key==='Escape'&&!e.target.value) e.target.blur()
    if(e.key==='Enter'&&e.target.type==='search') {
      e.target.blur()
      $('#win-market .goods-row')?.click()
    }
    return
  }
  if(e.target.matches('.order-tools input,.offer-filter input')) {
    if(e.isComposing) return
    if(e.key==='Escape'&&!e.target.value) e.target.blur()
    if(e.key==='Enter'&&e.target.closest('.order-tools')) $('#orderRows .order-slip')?.click()
    return
  }
  if(e.target.matches('.catalog-search input')) {
    if(e.key==='Enter') {
      const first=e.target.closest('.window').querySelector('.catalog-results button')
      if(first) {e.target.blur();first.click()}
    }
    return
  }
  if(!decisionDesk.open&&layerKeys(e)) return
  if(hintKeys(e)||decisionDesk.open||dealMenuKeys(e)) return
  if(e.key==='Escape'&&panels.lastElementChild?.review?.picking&&!floorPlan) {
    e.preventDefault()
    if(!e.repeat) choosePace(state,panels.lastElementChild,'cancel')
    return
  }
  if(!floorPlan&&floorStationKey(e)) return
  if(e.code==='Space'&&e.target.closest('.staffScope input[type=checkbox],.speeds,#volumeMenu,[data-action=readingSize],#counter,#win-order button,#officeCall button,[data-rating],[data-action=fileBack],.retrofit-offer button,.floor-period button,.production-desk button,[data-action^="meterPick:"],[data-action^="stationTalk:"],.review-path button,.drum-sheet button,.drum-sheet+.group button,.reading-invite,.hover-summary,[data-action^="deskBook:"]')) return
  sceneDirty=true
  if(e.key.startsWith('Arrow')) {keys.add(e.key);e.preventDefault()}
  if(state.lost&&panels.lastElementChild?.id==='win-lost') return
  if(floorPlan?.visit) {
    if(e.key==='Escape'&&!e.repeat) act(panels.lastElementChild,'close')
    return
  }
  if((e.code==='Space'||e.key.toLowerCase()==='r')&&!e.metaKey&&!e.ctrlKey&&(building||canRotate())) {
    if(!building&&e.code==='Space'&&e.target!==moveHandle&&e.target.closest('button')) return
    e.preventDefault()
    if(!e.repeat) turnPiece()
    return
  }
  if(floorPlan) {
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z') {e.preventDefault();plannerAction('undo')}
    if(e.key==='Escape'&&!e.repeat) escapePlanner()
    return
  }
  if(e.code==='Space') {e.preventDefault(); if (!e.repeat) togglePlayback()}
  if(e.key==='Escape'&&!e.repeat) {
    if(!officeCard.hidden&&(!panels.lastElementChild||officeCard.contains(e.target))) officeCard.querySelector('[data-call=close]').click()
    else if(panels.lastElementChild) act(panels.lastElementChild,panels.lastElementChild.fileView?'fileBack':'close')
  }
})
window.addEventListener('resize',fit)
new ResizeObserver(fit).observe(world)
for(const icon of document.querySelectorAll('header canvas')) drawIcon(icon,icon.closest('button')?.dataset.panel||'clock')
for(const key of ['order','lab']) drawIcon(document.createElement('canvas'),key)
installTools()
installDeskMenus()
installDeals()
installPlanner()
installButtonHelp()
installHints()
installLanguages()
fit()

// Keep the initial description in the document when the playable menu takes over.
$('#cover .strap').prepend($('#gameIntro'))
installPersistence()
installSound()
requestAnimationFrame(frame)
