'use strict'

// The selected tempo belongs to the game. Permission to advance its clock belongs to one page.
let hasControl=false
let releaseLock=null
let pendingControl=null
let focused=document.hasFocus()
let pageSuspended=false
let playMode='focus'
let backgroundTimer
const gameWatch=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('factory-watch'):null

function eligiblePlayer() {
  if(pageSuspended) return false
  return playMode==='always'||!document.hidden&&(focused||playMode==='visible')
}

// One clock per owner. The visible loop draws normally and the hidden one only advances the model.
function updateBackgroundClock(enabled=hasControl&&document.hidden&&playMode==='always') {
  if(enabled===!!backgroundTimer) return
  if(enabled) backgroundTimer=setInterval(advanceBackground,1000)
  else {
    advanceBackground()
    clearInterval(backgroundTimer)
    backgroundTimer=null
    sceneDirty=true
  }
  last=performance.now()
}

function clearInteraction() {
  keys.clear()
  fingers.clear()
  drag=pinch=null
  closePlayMenu()
}

function releaseGame(vacant=true) {
  pendingControl=null
  if(!hasControl) return
  updateBackgroundClock(false)
  saveLocal('resume')
  hasControl=false
  clearInteraction()
  if(releaseLock) releaseLock()
  releaseLock=null
  if(vacant) gameWatch?.postMessage({vacant:gameId})
  sceneDirty=true
}

// Ignore stale event payloads. The previous owner flushes before releasing its exclusive lock.
function syncGame() {
  const text=readSlot('resume')
  if(!text||text===lastResume) return
  let game
  try {
    game=decodeSave(text)
  } catch(error) {
    protectedSlot='resume'
    saveWarning=saveError(error)
    setSpeed(0)
    openPanel('welcome')
    return
  }
  if(floorPlan) closePlanner(false)
  const tempo=game.session?.speed??0
  if(registry.open) registry.tempo=tempo
  lastResume=text
  protectedSlot=null
  saveWarning=''
  enterGame(game.state,game.session,registry.open?0:tempo)
  syncFirstDesk()
}

function controlTicket() {
  return crypto.getRandomValues(new Uint32Array(2)).join('-')
}

function publishClaim(ticket) {
  try {
    localStorage.setItem(slotKey('control'),ticket)
    return true
  } catch {
    // At quota an older ticket can still be readable. Ask the owner to release the Web Lock directly.
    gameWatch?.postMessage({take:gameId,ticket})
    return false
  }
}

// Both claim channels need the same storage ordering. Older broadcasts have no ticket.
function handoverTo(ticket) {
  releaseGame(false)
  if(!ticket) return
  try {
    localStorage.setItem(slotKey('handover'),ticket)
  } catch { return } // The lock still transfers at quota.
  gameWatch?.postMessage({receipt:ticket})
}

// WebKit can grant a contested lock before it delivers the previous owner's last storage write.
// A broadcast announces the write. Only the matching storage receipt proves that the save is visible.
function waitForReceipt(claim) {
  const {ticket}=claim
  if(readSlot('handover')===ticket) return
  const key=slotKey('handover')
  return new Promise(resolve=>{
    const finish=()=>{
      clearInterval(timer)
      window.removeEventListener('storage',receive)
      resolve()
    }
    const receive=e=>{
      if(e.key===key&&e.newValue===ticket) finish()
    }

    // Older pages and full stores can release without a receipt. A confirmed write can take longer.
    const timer=setInterval(()=>{
      if(pendingControl!==claim||!claim.posted||readSlot('handover')===ticket) finish()
    },750)
    window.addEventListener('storage',receive)
  })
}

function requestGame(passive=!focused||document.hidden) {
  if(!gameId||!eligiblePlayer()||hasControl||pendingControl) return
  if(passive&&!navigator.locks) return
  const ticket=controlTicket()
  const key=slotKey('control')
  const claim=pendingControl={ticket}

  // A later focus change can supersede a request while the browser is granting the lock.
  const acquire=stored=>{
    if(pendingControl!==claim) return
    pendingControl=null
    if(stored&&readSlot('control')!==ticket) return
    syncGame()
    if(!eligiblePlayer()) return
    hasControl=true
    updateBackgroundClock()
    loadHints(registry.starting)
    if(registry.starting) {
      registry.starting=false
      registry.close()
    }
    syncFirstDesk()
    last=performance.now()
    sceneDirty=true
    if(!lastResume) saveLocal('resume')

    // Old releases stored no timestamp. Record the migration without inventing a save date.
    if(gameId==='main'&&readSlot('saved')===null&&!protectedSlot) {
      try { localStorage.setItem(slotKey('saved'),'0') } catch { saveWarning=noStorage }
    }
    return new Promise(resolve=>{releaseLock=resolve})
  }

  // Only a focused instance can displace an owner. An idle tab may take a vacant lock, never queue for it.
  if(!navigator.locks) return acquire(publishClaim(ticket))
  navigator.locks.request(key,{ifAvailable:true},lock=>{
    if(lock) return acquire(false)
    if(pendingControl!==claim) return
    if(passive) {
      pendingControl=null
      return
    }
    const stored=publishClaim(ticket)
    return navigator.locks.request(key,async()=>{
      if(pendingControl===claim) await waitForReceipt(claim)
      return acquire(stored)
    })
  }).catch(()=>{
    if(pendingControl===claim) pendingControl=null
  })
}

function installHandover() {
  const leave=()=>{
    focused=false
    clearInteraction()
    if(!eligiblePlayer()) return releaseGame()
    if(hasControl) saveLocal('resume')
    updateBackgroundClock()
  }
  const focus=()=>{
    // A rapid switch back can precede the other tab's storage event. Supersede its queued ticket.
    if(!focused&&!document.hidden) {
      pendingControl=null
      if(hasControl) publishClaim(controlTicket())
    }
    focused=true
    updateBackgroundClock()
    requestGame()
  }
  const visibility=()=>{
    if(!document.hidden&&document.hasFocus()) return focus()
    leave()
    requestGame(true)
  }

  // A visibility event can follow pagehide. A cached page must not reclaim the lock it just released.
  const suspend=()=>{pageSuspended=true;focused=false;releaseGame()}
  const resume=()=>{
    pageSuspended=false
    visibility()

    // On reload, focus can become observable after pageshow without another focus event.
    // Reconcile on first paint, but never displace a different owner for a missed event.
    if(gameId&&!focused&&!document.hidden) requestAnimationFrame(()=>{
      if(pageSuspended||focused||document.hidden||!document.hasFocus()) return
      focused=true
      requestGame(true)
    })
  }
  window.addEventListener('blur',leave)
  window.addEventListener('focus',focus)
  window.addEventListener('pagehide',suspend)
  window.addEventListener('pageshow',resume)
  document.addEventListener('freeze',suspend)
  document.addEventListener('resume',resume)
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('storage',e=>{
    if(games.open&&e.key?.endsWith('-saved')) listGames()
    if(!gameId) return
    if(e.key===slotKey('control')&&hasControl&&e.newValue===readSlot('control')) {
      handoverTo(e.newValue)
    }

    // The lock and the vacancy message can arrive before the last storage event, even in a hidden owner.
    if(e.key===slotKey('resume')&&(!document.hidden||hasControl)) {
      syncGame()
      if(hasControl&&!eligiblePlayer()) releaseGame()
    }
  })

  // Two visible windows can both report focus. Only a real interaction requests control back.
  window.addEventListener('pointerdown',focus,true)
  for(const name of ['click','keydown','pointerup','submit']) window.addEventListener(name,e=>{
    if(!gameId||hasControl||games.open&&!registry.open) return
    if(name==='keydown') requestGame()
    if(!hasControl) {
      e.stopImmediatePropagation()
      e.preventDefault()
    }
  },true)

  // A second visible view asks for fresh snapshots without increasing single-player writes.
  if(gameWatch) {
    gameWatch.onmessage=e=>{
      if(!hasControl) {
        if(pendingControl&&e.data?.receipt===pendingControl.ticket) pendingControl.posted=true
        if(e.data?.vacant===gameId&&!pendingControl) {
          syncGame()
          if(playMode!=='focus') requestGame(true)
        }
        return
      }
      if(e.data?.take===gameId) handoverTo(e.data.ticket)
      else if(e.data===gameId) saveLocal('resume')
    }
    setInterval(()=>{
      if(gameId&&!hasControl&&!document.hidden&&!games.open) gameWatch.postMessage(gameId)
    },750)
  }
}
