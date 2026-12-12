'use strict'

// The current session, the monthly checkpoint and the player's manual save have distinct lifetimes.
let savedMonth=0
let lastResume=null
let protectedSlot=null
let saveWarning=''
const noStorage='Im Browser ist kein Speicherplatz verfügbar.'
const unreadable='Der Spielstand ist nicht lesbar.'
const newerFormat='Dieser Spielstand braucht eine neuere Version von Factory.'

const startingView={u:0,v:204,zoom:1,overlay:'Keine',unreadExtra:null,nextPaperMonth:0,nextPaperTime:0}

function readSlot(key,id=gameId) {
  try {
    return localStorage.getItem(slotKey(key,id))
  } catch {
    return null
  }
}

function snapshot() {
  const {u,v,zoom}=camera
  return serialize(state,{speed,u,v,zoom,overlay,unreadExtra,nextPaperMonth,nextPaperTime})
}

function storeResume(id,text) {
  localStorage.setItem(slotKey('resume',id),text)
  try {
    localStorage.setItem(slotKey('saved',id),Date.now())
  } catch { /* The game was saved even if the timestamp did not fit. */ }
}

function saveLocal(key) {
  if(!hasControl||protectedSlot||registry.open&&!(registry.mode==='legacy'&&lastResume===null)) return false
  try {
    // Older builds can still be open. Never write an outdated copy over their newer save.
    if(localStorage.getItem(slotKey('resume'))!==lastResume) return false
    if(key==='resume') {
      const text=snapshot()
      if(text!==lastResume) storeResume(gameId,text)
      lastResume=text
    } else localStorage.setItem(slotKey(key),serialize(state))
    saveWarning=''
    return true
  } catch {
    saveWarning=noStorage
    return false
  }
}

// Replace simulation and camera together. Keep the simulation clock independent of wall time.
function enterGame(next,session,tempo) {
  state=next
  updateCompanyTitle()
  clearPlanTool()
  const view=session??startingView
  overlay=view.overlay
  staffPage=0
  fingers.clear()
  selected=marketIndex=following=drag=pinch=null
  layers.clear()
  savedMonth=state.month
  bookmarkPaper(session?.unreadExtra??null)
  nextPaperMonth=session?.nextPaperMonth??0
  nextPaperTime=session?.nextPaperTime??0
  remaining=0
  last=performance.now()
  Object.assign(camera,{u:view.u,v:view.v,zoom:view.zoom})
  closeDecision()
  panels.replaceChildren()
  setSpeed(state.lost?0:tempo)
}

function saveError(error) {
  return error.message==='Neueres Speicherformat'?newerFormat:unreadable
}

function restore(text) {
  let game
  try {
    game=decodeSave(text)
  } catch(error) {
    if(registry.open) return registryError(saveError(error))
    announce(state,saveError(error))
    return
  }
  if(!replaceGame(game.state,game.session,0)) return
  offerRegistration()
  announce(state,'Spielstand geladen. Leertaste zum Fortsetzen.')
}

// Replacing the current slot is distinct from founding an independent company.
function replaceGame(next,session,tempo) {
  if(gameId&&!hasControl) return false
  if(protectedSlot) {
    try {
      localStorage.setItem(slotKey('recovery'),readSlot(protectedSlot))
      protectedSlot=null
    } catch {
      announce(state,noStorage)
      return false
    }
  }
  if(registry.open) closeRegistry()
  enterGame(next,session,tempo)
  return saveLocal('resume')
}

function resumeGame() {
  lastResume=readSlot('resume')
  let best=null
  for(const key of ['resume','autosave','manual']) {
    const text=key==='resume'?lastResume:readSlot(key)
    if(text===null) continue
    try {
      const game=decodeSave(text)
      if(key==='resume') {
        enterGame(game.state,game.session,game.session?.speed??0)
        return offerRegistration()
      }

      // Old browsers have no session slot. Pick the furthest game without modifying either original.
      if(!best||game.state.time>best.state.time) best=game
    } catch(error) {
      if(!protectedSlot) {
        protectedSlot=key
        saveWarning=saveError(error)
      }
    }
  }
  if(best) enterGame(best.state,best.session,0)
  if(protectedSlot) {
    setSpeed(0)
    openPanel('welcome')
  } else if(best) offerRegistration()
  else openRegistry('first')
}

function installPersistence() {
  installHandover()
  const entries=gameEntries()
  const remembered=rememberedGame()
  const current=entries.find(e=>e.id===remembered)
  const legacy=entries.find(e=>e.id==='main'&&readSlot('saved','main')===null)
  if(current||legacy) selectGame((current||legacy).id)
  else if(entries.length) showGames()
  else openRegistry('first')
  setInterval(()=>{if(hasControl) saveLocal('resume')},5000)
  setInterval(()=>{if(games.open) listGames()},30000)
}
