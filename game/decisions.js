'use strict'

// Keep the real window and its actions in the top layer. The rest of the desk stays inert.
const decisionDesk=document.getElementById('decisionDesk')
const briefingShelf=document.getElementById('briefingShelf')
decisionDesk.oncancel=event=>{
  event.preventDefault()
  const win=decisionDesk.querySelector('.window')
  if(win?.fileView) act(win,'fileBack')
}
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

// A hidden tab must stop for the same decisions even when it never draws the desk.
function pendingDecision(s) {
  return !s.lost&&s.visit?.stage==='meeting'?s.visit:pendingInspection(s)||pendingBoycott(s)||pendingBriefing(s)
}

function updateDecision(s) {
  const request=pendingDecision(s)
  const briefing=request===s.briefings?.current
  if(request!==waitingFor) {
    closeDecision()
    if(!request||registry.open) return

    // Continue a trip in its travel card, but never borrow an open report for a summons.
    const id=request===s.visit?'visit':briefing?'briefing':request.rival?'boycott':'audit'
    const prior=$('#win-'+id)
    const win=id==='visit'&&prior?prior:createPanel(id)
    if(id==='boycott') win.demand=request.rival.deal
    if(prior&&prior!==win) win.id+='-decision'
    sceneDirty=true
    hideHint()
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

    // A queued paper already owns the next slot and will start the break when it arrives.
    if(id!=='visit'&&!editionDesks.has(s)) reserveWindow(s)
    if(id==='briefing'&&request.phase==='knock'&&hasControl) cue('knock',.85)
    title.focus({preventScroll:true})
  }
  if(!request) return
  const win=briefingShelf.firstElementChild||decisionDesk.querySelector('.window')
  win.querySelector('.title').dataset.prompt=tr('Spiel pausiert')
  decisionDesk.classList.toggle('waiting',!request.result)
  refreshPanel(win)
  if(briefing) syncBriefingSite(s,request)
}
