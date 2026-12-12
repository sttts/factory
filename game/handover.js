'use strict'

// The selected tempo belongs to the game. Permission to advance its clock belongs to one page.
let hasControl=false
let releaseLock=null
let pendingControl=null
let focused=document.hasFocus()
const gameWatch=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('factory-watch'):null

function releaseGame() {
  pendingControl=null
  if(!hasControl) return
  saveLocal('resume')
  hasControl=false
  keys.clear()
  fingers.clear()
  drag=pinch=null
  if(releaseLock) releaseLock()
  releaseLock=null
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
}

function requestGame() {
  if(!gameId||!focused||document.hidden||hasControl||pendingControl) return
  const ticket=crypto.getRandomValues(new Uint32Array(2)).join('-')
  const key=slotKey('control')
  pendingControl=ticket
  let stored=true
  try {
    localStorage.setItem(key,ticket)
  } catch {
    // At quota an older ticket can still be readable. Ask the owner to release the Web Lock directly.
    stored=false
    gameWatch?.postMessage({take:gameId})
  }

  // A later focus change can supersede a request while the browser is granting the lock.
  const acquire=()=>{
    if(pendingControl!==ticket) return
    pendingControl=null
    if(stored&&readSlot('control')!==ticket) return
    syncGame()
    hasControl=true
    loadHints(registry.starting)
    if(registry.starting) {
      registry.starting=false
      registry.close()
    }
    last=performance.now()
    sceneDirty=true
    if(!lastResume) saveLocal('resume')

    // Old releases stored no timestamp. Record the migration without inventing a save date.
    if(gameId==='main'&&readSlot('saved')===null&&!protectedSlot) {
      try { localStorage.setItem(slotKey('saved'),'0') } catch { saveWarning=noStorage }
    }
    return new Promise(resolve=>{releaseLock=resolve})
  }
  if(navigator.locks) navigator.locks.request(key,acquire).catch(acquire)
  else acquire()
}

function installHandover() {
  const leave=()=>{focused=false;releaseGame()}
  const focus=()=>{focused=true;requestGame()}
  window.addEventListener('blur',leave)
  window.addEventListener('pagehide',leave)
  window.addEventListener('focus',focus)
  const visibility=()=>document.hidden||!document.hasFocus()?leave():focus()
  window.addEventListener('pageshow',visibility)
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('storage',e=>{
    if(games.open&&e.key?.endsWith('-saved')) listGames()
    if(!gameId) return
    if(e.key===slotKey('control')&&hasControl&&e.newValue===readSlot('control')) releaseGame()
    if(e.key===slotKey('resume')&&!document.hidden) syncGame()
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
      if(!hasControl) return
      if(e.data?.take===gameId) releaseGame()
      else if(e.data===gameId) saveLocal('resume')
    }
    setInterval(()=>{
      if(gameId&&!hasControl&&!document.hidden&&!games.open) gameWatch.postMessage(gameId)
    },750)
  }
}
