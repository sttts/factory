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
  // Store the normal camera. A briefing or tool can frame its own subject again after loading.
  const tool=toolView?.parent||toolView
  const view=flowFrame?.analysis?flowFrame.before:camera
  const {u,v,zoom}=tool?.before||briefingFocus?.before||worksPan?.destination||view

  // A replaced company must never inherit an issue missing from its own archive.
  const bookmark=hasPaperExtra(state,unreadExtra)?unreadExtra:null
  return serialize(state,{speed,playMode,playRate:!speed&&playRate>1?playRate:undefined,u,v,zoom,worksId:worksId||undefined,overlay:tool?.layer??overlay,unreadExtra:bookmark,
    press:savedPress(state),nextPaperMonth,nextPaperTime:paperDeadline()})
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
  leaveTool(false)
  state=next

  // Older saves receive their immutable slot identity on entry, before the next receipt.
  if(!state.settlements.rows.length) state.settlements.company??=gameId
  updateCompanyTitle()
  clearPlanTool()
  const view=session??startingView
  restoreWorksMenu(state,view.worksId)
  closeLayerMenu()
  overlay=view.overlay
  staffPage=0
  fingers.clear()
  selected=marketIndex=following=drag=pinch=null
  layers.clear()
  savedMonth=state.month
  bookmarkPaper(session?.unreadExtra??null)
  nextPaperMonth=session?.nextPaperMonth??0
  nextPaperTime=session?.nextPaperTime??0
  restorePress(state,session?.press)
  remaining=0
  last=performance.now()
  Object.assign(camera,{u:view.u,v:view.v,zoom:view.zoom})
  closeDecision()
  panels.replaceChildren()
  setPlayMode(view.playMode??'focus')
  playRate=view.speed||view.playRate||1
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

// Inspect the whole slot before releasing the running company. A broken file can have a usable checkpoint.
function readGame(id) {
  const file={resume:readSlot('resume',id),game:null,protectedSlot:null,warning:''}
  for(const key of ['resume','autosave','manual']) {
    const text=key==='resume'?file.resume:readSlot(key,id)
    if(text===null) continue
    try {
      const game=decodeSave(text)

      // Old browsers have no session slot. Pick the furthest game without modifying either original.
      if(!file.game||game.state.time>file.game.state.time) file.game=game
      if(key==='resume') break
    } catch(error) {
      if(!file.protectedSlot) {
        file.protectedSlot=key
        file.warning=saveError(error)
      }
    }
  }
  return file
}

function installPersistence() {
  installHandover()

  // Read the tab's known slot directly. Restoring it does not depend on enumerating storage.
  const remembered=rememberedGame()
  if(typeof remembered==='string'&&/^(main|[a-f0-9]+)$/.test(remembered)) selectGame(remembered)
  else showGames()

  // A tab can be discarded without a pagehide event. Try a vacant lock without disturbing a live owner.
  setInterval(()=>{
    if(hasControl) saveLocal('resume')
    else if(playMode!=='focus'&&!games.open) requestGame(true)
  },5000)
  setInterval(()=>{if(games.open) listGames()},30000)
}
