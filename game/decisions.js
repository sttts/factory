'use strict'

// Keep the real window and its actions in the top layer. The rest of the desk stays inert.
const decisionDesk=document.getElementById('decisionDesk')
const briefingShelf=document.getElementById('briefingShelf')
decisionDesk.oncancel=event=>event.preventDefault()
let waitingFor=null
function closeDecision() {
  if(!waitingFor) return
  dismissButtonHelp()
  leaveBriefingSite(waitingFor.ordered)
  decisionDesk.classList.remove('show-floor')
  decisionDesk.close()
  decisionDesk.replaceChildren()
  briefingShelf.replaceChildren()
  waitingFor=null
  last=performance.now()
  sceneDirty=true
}

function updateDecision(s) {
  const meeting=!s.lost&&s.visit?.stage==='meeting'
  const visitor=pendingBriefing(s)
  const request=meeting?s.visit:pendingInspection(s)||visitor
  if(request!==waitingFor) {
    closeDecision()
    if(!request||registry.open) return

    // A window may have been open behind other windows when the visitor arrived.
    const id=meeting?'visit':request===visitor?'briefing':'audit'
    if(!$('#win-'+id)) openPanel(id)
    const win=$('#win-'+id)
    dismissButtonHelp()
    keys.clear()
    fingers.clear()
    drag=pinch=null
    waitingFor=request
    win.classList.remove('stowed')
    win.querySelector('.desk-nav')?.remove()
    win.querySelector('.content').scrollTop=0
    const title=win.querySelector('.title')
    title.id=id+'DecisionTitle'
    title.tabIndex=-1
    decisionDesk.setAttribute('aria-labelledby',title.id)
    decisionDesk.append(win)
    decisionDesk.showModal()
    if(id==='briefing'&&request.phase==='knock'&&hasControl) cue('knock',.85)
    title.focus({preventScroll:true})
  }
  if(!request) return
  const win=briefingShelf.firstElementChild||decisionDesk.querySelector('.window')
  win.querySelector('.title').dataset.prompt=tr('Spiel pausiert')
  decisionDesk.classList.toggle('waiting',!request.result)
  refreshPanel(win)
  if(visitor===request) syncBriefingSite(s,visitor)
}
