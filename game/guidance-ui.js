'use strict'

// The desk has a single, non-modal place for either a call or a knock. Opening a file hides it.
const officeCard=document.getElementById('officeCall')
const guidanceLevels=['Schritt für Schritt','Auf dem Laufenden halten','Nur Wichtiges','Bitte nicht stören']
const guidanceDetails=[
  'Hilde erklärt auch die ersten Aufträge und Einkäufe.',
  'Neue Möglichkeiten, Angebote und Probleme.',
  'Nur erhebliche Risiken und besondere Chancen.',
  'Notfälle und nötige Entscheidungen bleiben. Die Belegschaft kann weiter vorsprechen.'
]
const callControls={
  later:'Später',mute:'Das kann ich schon',settings:'Hinweise anpassen',read:'Zur Kenntnis genommen',
  listen:'Maßnahmen zeigen',restore:'Alle Themen wieder zulassen',now:'Hilde um Rat fragen'
}

// Optional prompts such as a survey own the foreground without becoming a commercial decision.
function occupiedDesk() {
  return panels.childElementCount||deskTrigger||activeMenu||document.activeElement?.closest('dialog[open]')
}

// Only new observations get an invitation. Saved visits, inventions and demands keep their decisions.
function advanceFloorVisits(s) {
  const before=s.briefings?.current

  // Keep observing the hall while a file is open. Do not send a packer to an occupied desk.
  const occupied=occupiedDesk()
  if(occupied&&!officeCard.hidden) hideCall()
  advanceBriefings(s,briefingBusy(s)||!before&&occupied)
  const b=s.briefings,v=b?.current
  if(!v||personalVisit(v)||v.key.startsWith('patent-')||v.key==='union-letter') return
  if(v!==before&&s.guidance) {
    v.guided=true

    // The operator takes over this particular delivery or blocked passage.
    const topic=s.guidance.call?.topic,kind=v.key.split('-')[0]
    if(topic==='first'||topic==='supply'&&['part','delivery','material'].includes(kind)||
      topic==='premium'&&['chat','road','busy','shortcut'].includes(kind)) finishCall(s,'handoff')
  }
  if(!v.guided||v.phase!=='knock') return

  // The player can solve the problem in another window while the card is hidden.
  if(officeCard.hidden&&s.time>=b.next) {
    b.next=s.time+1
    if(!briefingTopics(s).some(t=>t.key===v.key)) {
      leaveKnock(s,v)
      return
    }
  }
  if(v.voice===undefined) startFloorLine(s,b,v,briefingWorker(s,v))
}

function guidanceButton(command,label,intent='view',primary=false) {
  return '<button data-call="'+command+'" data-intent="'+intent+'"'+(primary?' class="primary-action"':'')+'>'+label+'</button>'
}
function guidanceSettings(s) {
  const level=guidanceLevel(s,hintBook.off)
  const switches=guidanceLevels.map((name,i)=>'<button data-call="level-'+i+'" aria-pressed="'+(level===i)+
    '" data-intent="filter">'+(level===i?'✓ ':'')+'<span>'+name+'</span></button>')
  return '<div class="call-options">'+group(...switches)+paragraph(guidanceDetails[level])+
    group(guidanceButton('now',callControls.now),s.guidance?.muted.length?guidanceButton('restore',callControls.restore):'')+'</div>'
}

function guidanceHelp(btn) {
  const code=btn.dataset.call
  if(code.startsWith('level-')) return tr(guidanceDetails[Number(code.slice(6))])
  if(code==='now') return actionHelp('hilde','today')
  if(code==='settings') return tr('Lege fest, wann Hilde sich melden soll.')
  if(code==='restore') return tr('Hilde darf auch zu stummgeschalteten Themen wieder anrufen.')
  if(code.startsWith('do-')) {
    const id=code.split('-')[1]
    if(id==='accept'||id==='buy') return actionHelp(id)
    if(id==='track') return actionHelp('supplyFor')
    if(id==='manage') return actionHelp('routineDesk')
    if(id==='compare') return tr('Vergleiche Baukosten und Pausen, bevor du dich entscheidest.')
    if(id==='upgrade') return tr('Zeigt die Maschine und die Kosten der nächsten Ausbaustufe.')
    if(id==='parallel') return tr('Der Entwurf ist kostenlos. Erst der Bauauftrag kostet Geld.')
    const panel={quote:'estimate',research:'lab',alternatives:'tender',suppliers:'market',stake:'exchange'}
    return actionHelp('panel',panel[id]||id)||btn.textContent
  }
  if(code==='later') return tr('Erinnert dich später, falls die Sache noch offen ist.')
  if(code==='mute') return tr('Dieses Thema pausiert bis zur Freigabe im Vorzimmer.')
  if(code==='listen') return tr('Öffnet den Bericht und die passenden Maßnahmen.')
  if(code==='read') return tr('Schließt nur den Hinweis. Kein Auftrag wird erteilt.')
  return callControls[code]?tr(callControls[code]):btn.textContent
}

function callBody(face,name,quip,details,buttons,controls) {
  return '<div class="call-heading">'+face+'<div><strong>'+name+'</strong>'+
    (quip?'<p>„'+quip+'“</p>':'')+'</div></div>'+details+group(...buttons)+
    '<div class="call-controls">'+controls.map(code=>guidanceButton(code,callControls[code],
      code==='later'?'decline':'view')).join('')+'</div>'
}

function officeContent(s,item) {
  const {topic,line}=s.guidance.call
  const quip=officeLine(s,topic,line,item)
  const choices=businessChoices(s,item).map(c=>guidanceButton('do-'+c.id,c.label,c.intent,c.primary))
  const controls=['read','later']
  if(item.rank<90) controls.push('mute')
  controls.push('settings')
  return callBody(hildePortrait(item.face||'phone'),'Hilde Band',quip,businessFacts(s,item),choices,controls)
}

function knockContent(s,v,topic) {
  const w=briefingWorker(s,v)
  const quip=floorLine(s,v,topic,'observe')||
    (topic.kind==='make'?makeLine(s,topic,0):briefingLines[topic.kind]?.[0])
  const subject=topic.report?.primary?.reason||topic.press?.name||w.job
  const controls=s.briefings.deferred===v.key?['read']:['later','read']
  return callBody(personnelFace(w,s,workerMood(s,w)),(v.urgent?'⚠ ':'')+properName(w.name)+' · <span>'+subject+'</span>',quip,'',
    [guidanceButton('listen',callControls.listen,'view',true)],controls)
}

function hideCall() {
  officeCard.hidden=true
  officeCard.last=null
}

function leaveKnock(s,v) {
  // Closing a report is neither a rejection of a personal request nor a pay decision.
  const b=s.briefings
  if(!b.heard.includes(v.key)) b.heard=[...b.heard,v.key].slice(-16)
  b.last=v.serial
  b.count++
  b.deferred=null
  Object.assign(v,{phase:'return',start:s.time,receptionOnly:true,delay:5})
}

function callsBlocked(s) {
  const v=s.briefings?.current
  return !hasControl||!focused||document.hidden||protectedSlot||!activeGame()||s.lost||
    s.visit&&!(v?.urgent&&v.remote)||s.incident||s.strike||briefingBusy(s)||occupiedDesk()||
    briefingShelf.childElementCount||hintBook.replay||notificationShelf.querySelector('[data-view^="moment:"]')
}

// Reading time is wall time. A fast clock, a hidden tab or a pointer over a button must not eat it.
function updateGuidance(s) {
  const v=s.briefings?.current
  const knock=v?.guided&&v.phase==='knock'
  if(callsBlocked(s)||v&&v.phase!=='return'&&!knock) return hideCall()
  if(!knock&&!s.guidance?.call&&(!speed||s.time<1)) return hideCall()
  const g=s.guidance??=newGuidance()
  const now=performance.now(),held=officeCard.matches(':hover,:focus-within')
  if(officeCard.owner!==s) {
    officeCard.owner=s
    officeCard.check=-1
    officeCard.token=null
    officeCard.html=null
  }
  if(officeCard.last&&speed&&!held) officeCard.remaining-=Math.min(500,now-officeCard.last)
  officeCard.last=now

  // Check changing offers at most once per simulation day. Recheck each click independently.
  const token=knock?v:g.call
  if(officeCard.token===token&&token&&officeCard.remaining<=0) {
    if(knock) leaveKnock(s,v)
    else finishCall(s,'read')
    officeCard.check=-1
    return hideCall()
  }
  if(s.time<officeCard.check&&officeCard.token===token&&officeCard.lang===language&&!officeCard.hidden) return
  if(!token&&officeCard.check>s.time&&officeCard.token===token) return hideCall()
  officeCard.check=s.time+1
  officeCard.lang=language
  let html,subject
  if(knock) {
    const topic=briefingTopics(s).find(t=>t.key===v.key)
    if(!topic||!briefingWorker(s,v)) {
      leaveKnock(s,v)
      return hideCall()
    }
    subject='floor'
    html=knockContent(s,v,topic)
  } else {
    const item=chooseCall(s,businessAdvice(s),guidanceLevel(s,hintBook.off))
    if(!item) {
      officeCard.token=undefined
      return hideCall()
    }
    subject=item.topic
    html=officeContent(s,item)
    officeCard.pose=hildePose(item)
    officeCard.offer=item
  }
  const live=knock?v:g.call
  if(officeCard.token!==live) {
    officeCard.remaining=22000
    officeCard.token=live
    officeCard.scrollTop=0
    if(knock&&!v.rang) {
      v.rang=true
      cue('knock',.85)
    }
  }
  officeCard.hidden=false
  officeCard.dataset.subject=subject
  if(officeCard.html===html&&officeCard.rendered===language) return
  officeCard.html=html
  officeCard.rendered=language
  updateDialogMarkup(officeCard,html)
  translateTree(officeCard)
}

function handleCall(btn) {
  const s=state,code=btn.dataset.call
  if(!hasControl||!focused||document.hidden||protectedSlot||s.lost) return
  const g=s.guidance??=newGuidance()
  if(code.startsWith('level-')) g.level=Number(code.slice(6))
  else if(code==='restore') g.muted=[]
  else if(code==='now') {
    const desk=$('#win-reception')
    if(desk) hildeAction(s,desk,'today')
    else openPanel('reception')
    updateUI(true)
    $('#win-reception .hilde-note')?.scrollIntoView({block:'nearest'})
    return
  }
  else {
    if(officeCard.hidden||officeCard.owner!==s||callsBlocked(s)) return
    const v=s.briefings?.current
    if(officeCard.token===v&&v?.guided&&v.phase==='knock') {
      if(code==='later') answerBriefing(s,'later')
      else if(code==='read') leaveKnock(s,v)
      else if(code==='listen') {
        if(!briefingTopics(s).some(t=>t.key===v.key)) {
          leaveKnock(s,v)
          return updateUI(true)
        }
        delete v.guided
        answerBriefing(s,'admit')
        answerBriefing(s,'advice')
        if(!v.remote) admissions.set(v,0)
      }
    } else if(g.call&&officeCard.token===g.call) {
      if(code==='settings') {
        openPanel('reception')
        const prefs=$('#win-reception [data-fold="guidance"]')
        if(prefs) {
          prefs.open=true
          prefs.scrollIntoView({block:'nearest'})
        }
      } else if(code.startsWith('do-')) {
        const item=officeCard.offer,id=code.slice(3)
        if(item.key!==g.call.key||!performBusinessChoice(s,item,id,null)) {
          officeCard.check=-1
          return announce(s,'Die Zahlen haben sich geändert. Bitte erneut prüfen.','info')
        }
        if(btn.dataset.intent==='accept') finishCall(s,'done')
      } else finishCall(s,code)
    }
  }
  officeCard.check=-1
  updateUI(true)
}

document.addEventListener('click',event=>{
  const btn=event.target.closest('button[data-call]')
  if(btn) handleCall(btn)
})
