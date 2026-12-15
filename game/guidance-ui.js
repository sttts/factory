'use strict'

// Keep the title and its pointer capture while live quotes change in the body.
const officeCard=document.getElementById('officeCall')
const callContent=officeCard.querySelector('.call-content')
const callGear=document.getElementById('callGear')
const callOptions=document.getElementById('callOptions')
const guidanceLevels=['Schritt für Schritt','Auf dem Laufenden halten','Nur Wichtiges','Bitte nicht stören']
const guidanceDetails=[
  'Hilde erklärt auch die ersten Aufträge und Einkäufe.',
  'Neue Möglichkeiten, Angebote und Probleme.',
  'Nur erhebliche Risiken und besondere Chancen.',
  'Notfälle und nötige Entscheidungen bleiben. Die Belegschaft kann weiter vorsprechen.'
]
const callControls={
  later:'Später erinnern',mute:'Thema ausblenden',settings:'Hinweise anpassen',read:'Zur Kenntnis genommen',
  listen:'Maßnahmen zeigen',restore:'Alle Themen wieder zulassen',now:'Hilde um Rat fragen'
}

// Optional prompts such as a survey own the foreground without becoming a commercial decision.
function occupiedDesk(allowFiles=false) {
  return !allowFiles&&(panels.childElementCount||deskTrigger||activeMenu)||document.activeElement?.closest('dialog[open]')
}

// Only new observations get an invitation. Saved visits, inventions and demands keep their decisions.
function advanceFloorVisits(s) {
  const before=s.briefings?.current

  // Keep observing the hall while a file is open. Do not send a packer to an occupied desk.
  const occupied=occupiedDesk()
  if(occupied&&!officeCard.hidden&&officeCard.dataset.subject==='floor') hideCall()
  advanceBriefings(s,briefingBusy(s)||!before&&occupied)
  const b=s.briefings,v=b?.current

  // Leave the desk free for a moment after a report, including for a waiting special edition.
  if(before?.guided&&!v&&s.guidance) pauseCalls(s)
  if(!v||personalVisit(v)||v.key.startsWith('patent-')||v.key==='union-letter') return
  if(v!==before&&s.guidance) v.guided=true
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
  if(code==='decide-decline') return tr('Legt nur diesen Vorschlag ab. Verträge und Warnungen bleiben bestehen.')
  if(code==='do-manage'&&btn.closest('[data-decision]')) return tr('Öffnet die passende Stelle. Du entscheidest dort über die Einstellung.')
  if(code==='options'&&officeCard.offer?.rank<90) return tr('Hinweise zu diesem Thema ausblenden oder Hildes Anrufe einstellen.')
  if(code==='options'||code==='settings') return tr('Lege fest, wann Hilde sich melden soll.')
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
  if(code==='later'||code==='decide-later') return tr('In 2, 5 oder 10 Minuten erneut erinnern.')+'\n'+tr('Nur wenn das Thema noch aktuell ist. Fristen laufen weiter.')
  if(code.startsWith('remind-')) return tr('Nach '+code.slice(7)+' Minuten erinnern. Die Pause zählt nicht, Zeitraffer verkürzt die Wartezeit nicht.')
  if(code==='mute') return tr('Dieses Thema pausiert bis zur Freigabe im Vorzimmer.')
  if(code==='listen') return tr('Öffnet den Bericht und die passenden Maßnahmen.')
  if(code==='read'||code==='close') return tr('Schließt nur den Hinweis. Kein Auftrag wird erteilt.')
  return callControls[code]?tr(callControls[code]):btn.textContent
}

function callControl(code,primary=false) {
  return guidanceButton(code,callControls[code],callIntents[code],primary)
}

function callBody(face,name,quip,details,buttons,{later=true,opening=false}={}) {
  const clock=later?'<button id="callClock" data-call="later" data-intent="'+callIntents.later+'" aria-label="'+callControls.later+
    '" aria-controls="callOptions" aria-expanded="false">'+
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">'+
    '<circle cx="12" cy="12" r="10"/><path d="M12 5.5V12l4.5 3"/></svg></button>':''
  return '<div class="call-heading">'+face+'<div><strong>'+name+'</strong>'+
    '<p>„'+(quip||callFallback)+'“</p></div></div>'+details+group(...buttons)+
    '<div class="call-replies">'+callControl('read',opening)+clock+'</div>'
}

function officeContent(s,item) {
  const {topic,line}=s.guidance.call
  const quip=officeLine(s,topic,line,item)

  // The opening order is already signed. Only the acknowledgment needs emphasis.
  const opening=topic==='first'
  const choices=businessChoices(s,item).map(c=>guidanceButton('do-'+c.id,c.label,c.intent,!opening&&c.primary))
  return callBody(hildePortrait(item.face||'phone'),'Deine Chefsekretärin',quip,businessFacts(s,item),choices,{opening})
}

function knockContent(s,v,topic) {
  const w=briefingWorker(s,v)
  const quip=floorLine(s,v,topic,'observe')||
    (topic.kind==='make'?makeLine(s,topic,0):briefingLines[topic.kind]?.[0])
  const subject=topic.report?.primary?.reason||topic.press?.name||w.job
  const actions=[guidanceButton('listen',callControls.listen,'view',true)]
  return callBody(personnelFace(w,s,workerMood(s,w)),(v.urgent?'⚠ ':'')+properName(w.name)+' · <span>'+subject+'</span>',
    quip,'',actions,{later:s.briefings.deferred!==v.key})
}

// Settings and reminder times share one popup. Neither action dismisses the call by itself.
function closeCallOptions(restore=false) {
  if(callOptions.hidden) return
  const trigger=document.getElementById(callOptions.getAttribute('aria-labelledby'))
  callOptions.hidden=true
  trigger?.setAttribute('aria-expanded','false')
  if(restore) trigger?.focus({preventScroll:true})
}

function toggleCallOptions(btn,keyboard) {
  const close=btn.getAttribute('aria-expanded')==='true'
  closeCallOptions()
  if(close) return
  const times=btn.dataset.call==='later'
  callOptions.innerHTML=times?'<strong>Erneut erinnern in</strong>'+
    reminderMinutes.map(m=>guidanceButton('remind-'+m,m+' Min.','')).join(''):
    (officeCard.offer.rank<90?callControl('mute'):'')+callControl('settings')
  translateTree(callOptions)
  callOptions.setAttribute('aria-labelledby',btn.id)
  callOptions.hidden=false
  btn.setAttribute('aria-expanded','true')
  if(keyboard) callOptions.querySelector('button').focus()
}

function hideCall() {
  closeCallOptions()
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

  // Hilde stays at the desk while the player pans or opens an independent file.
  const reading=officeCard.owner===s&&!officeCard.hidden&&officeCard.token===s.guidance?.call
  return !focused||document.hidden||protectedSlot||!activeGame()||s.lost||
    s.visit&&!(v?.urgent&&v.remote)||s.incident||s.strike||briefingBusy(s,reading)||occupiedDesk(reading)||
    briefingShelf.childElementCount||hintBook.replay||!reading&&notificationShelf.querySelector('[data-view^="moment:"]')
}

// Losing focus suspends the conversation, even when the tab temporarily releases the game lock.
function updateGuidance(s) {
  if((!focused||document.hidden)&&officeCard.owner===s) {
    officeCard.last=null
    return
  }
  const v=s.briefings?.current
  const knock=v?.guided&&v.phase==='knock'
  const approaching=v?.guided&&(v.phase==='walk'||v.phase==='climb')&&s.guidance?.call
  if(callsBlocked(s)||v&&v.phase!=='return'&&!knock&&!approaching) return hideCall()
  if(!knock&&!s.guidance?.call&&(v||!speed||s.time<1)) return hideCall()
  const g=s.guidance??=newGuidance()
  if(officeCard.owner!==s) {
    resetDialogPosition(officeCard)
    officeCard.owner=s
    officeCard.check=-1
    officeCard.token=null
    officeCard.html=null
  }

  // Only a worker waiting at the door needs to return to the floor. Hilde can wait for an answer.
  const token=knock?v:g.call
  if(knock) {
    const now=performance.now()
    if(officeCard.token!==v) officeCard.remaining=22000
    else if(officeCard.last&&speed&&callOptions.hidden&&!officeCard.matches(':hover,:focus-within')) {
      officeCard.remaining-=Math.min(500,now-officeCard.last)
    }
    officeCard.last=now
    if(officeCard.remaining<=0) {
      leaveKnock(s,v)
      officeCard.check=-1
      return hideCall()
    }
  }

  // Check changing offers at most once per simulation day. Recheck each click independently.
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

    // Hand the same problem over only once its witness actually reaches the door.
    const previous=g.call?.topic,kind=topic.kind
    if(previous==='first'||previous==='supply'&&['part','delivery','material'].includes(kind)||
      previous==='premium'&&['chat','road','busy','shortcut'].includes(kind)) finishCall(s,'handoff')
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
    officeCard.token=live
    closeCallOptions()
    callGear.hidden=knock
    callContent.scrollTop=0
    officeCard.querySelector('.title canvas')?.remove()
    titleArt(officeCard,knock?'briefing':'reception')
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
  if(!knock) callGear.setAttribute('aria-label',tr(callControls.settings))
  officeCard.querySelector('#callTitle').textContent=tr(knock?'Aus der Werkhalle':'Hilde Band')
  officeCard.querySelector('[data-call=close]').setAttribute('aria-label',tr('Schließen'))
  // Keep the route open while the lorry arrives and the dispatch count changes.
  const followingRoute=callContent.querySelector('[data-fold=first-route]')?.open
  updateDialogMarkup(callContent,html)
  const route=callContent.querySelector('[data-fold=first-route]')
  if(route&&followingRoute) route.open=true
  translateTree(callContent)

  // A delivery can update the stock while the player is choosing a duration.
  if(!callOptions.hidden) document.getElementById(callOptions.getAttribute('aria-labelledby'))?.setAttribute('aria-expanded','true')
}

function handleCall(btn,keyboard) {
  const s=state,code=btn.dataset.call==='close'?'read':btn.dataset.call
  if(!hasControl||!focused||document.hidden||protectedSlot||s.lost) return
  const card=btn.closest('[data-decision]')
  if(card) return handleDecision(s,btn,card)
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
    if(code==='options'||code==='later') return toggleCallOptions(btn,keyboard)
    const minutes=code.startsWith('remind-')?Number(code.slice(7)):null
    if(minutes!==null&&(!reminderMinutes.includes(minutes)||callOptions.hidden||!callOptions.contains(btn))) return
    const v=s.briefings?.current
    if(officeCard.token===v&&v?.guided&&v.phase==='knock') {
      if(minutes) {
        if(answerBriefing(s,'later')) postponeReminder(s.briefings,v.key,minutes)
      }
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
      if(minutes) finishCall(s,'later',minutes)
      else if(code==='settings') {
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

      // A file opened from this call borrows its space. Return to the same call on close.
      if(panels.childElementCount&&(code==='settings'||code.startsWith('do-'))) hideCall()
    }
  }
  officeCard.check=-1
  updateUI(true)
}

// Dismiss only the popup when leaving it. The call still needs its own answer.
for(const type of ['pointerdown','focusin']) document.addEventListener(type,event=>{
  if(!callOptions.hidden&&!event.target.closest('#callOptions,#callGear,#callClock')) closeCallOptions()
},true)

document.addEventListener('click',event=>{
  const btn=event.target.closest('button[data-call]')
  if(btn) handleCall(btn,event.detail===0)
})
