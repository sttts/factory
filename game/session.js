'use strict'

// The current session, the monthly checkpoint and the player's manual save have distinct lifetimes.
let savedMonth=0
let lastResume=null
let protectedSlot=null
let saveWarning=''
const otherTab='Eine andere Registerkarte hat gespeichert. Zum Fortsetzen neu laden.'
const noStorage='Kein lokaler Speicher verfügbar. Nutze den Export.'
const unreadable='Der Spielstand ist nicht lesbar.'
const newerFormat='Dieser Spielstand braucht eine neuere Version von Factory.'

function readSlot(key) {
  try {
    return localStorage.getItem('factory-'+key)
  } catch {
    return null
  }
}

function snapshot() {
  const {u,v,zoom}=camera
  return serialize(state,{speed,u,v,zoom,overlay,unreadExtra,nextPaperMonth,nextPaperTime})
}

function storageChanged() {
  if(saveWarning===otherTab) return
  setSpeed(0)
  saveWarning=otherTab
}

function saveLocal(key) {
  if(registry.open||protectedSlot||saveWarning===otherTab) return false
  try {
    // A background tab must never replace a newer session when it finally closes.
    if(localStorage.getItem('factory-resume')!==lastResume) {
      storageChanged()
      return false
    }
    const text=key==='resume'?snapshot():serialize(state)
    if(key!=='resume'||text!==lastResume) localStorage.setItem('factory-'+key,text)
    if(key==='resume') lastResume=text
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
  building=false
  project=null
  overlay=session?.overlay??'Keine'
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
  Object.assign(camera,session?{u:session.u,v:session.v,zoom:session.zoom}:{u:0,v:204,zoom:1})
  closeDecision()
  panels.replaceChildren()
  setSpeed(state.lost?0:tempo)
}

function saveError(error) {
  return error.message==='Neueres Speicherformat'?newerFormat:unreadable
}

// Only an explicit load, import or restart may replace a protected session.
function replaceGame(next,session,tempo) {
  if(protectedSlot) {
    try {
      localStorage.setItem('factory-recovery',readSlot(protectedSlot))
      protectedSlot=null
      saveWarning=''
    } catch {
      saveWarning=noStorage
    }
  }
  enterGame(next,session,tempo)
  saveLocal('resume')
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
  if(registry.open) closeRegistry()
  replaceGame(game.state,game.session,0)
  offerRegistration()
  announce(state,'Spielstand geladen. Leertaste zum Fortsetzen.')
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
  } else if(best) {
    saveLocal('resume')
    offerRegistration()
  } else openRegistry('first')
}

function installPersistence() {
  resumeGame()
  const flush=()=>saveLocal('resume')
  window.addEventListener('pagehide',flush)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) flush()
    else last=performance.now()
  })
  window.addEventListener('storage',e=>{
    if((e.key===null||e.key==='factory-resume')&&readSlot('resume')!==lastResume) storageChanged()
  })
  setInterval(()=>{if(!document.hidden) flush()},5000)
}

function manageSave(action) {
  if(action==='save'&&saveLocal('manual')) announce(state,'Spielstand gespeichert.')
  if(action==='load'||action==='autosave') {
    const text=readSlot(action==='load'?'manual':'autosave')
    if(!text) return announce(state,'Kein Spielstand in diesem Speicherplatz.')
    restore(text)
  }
  if(action==='export'||action==='recover') {
    const original=action==='recover'
    const text=original?readSlot(protectedSlot||'recovery'):snapshot()
    if(!text) return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
    a.download=original?'Factory-original.json':'Factory-'+state.month+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  if(action==='import') {
    const input=document.createElement('input')
    input.type='file'
    input.accept='.json'
    input.onchange=async()=>{
      if(!input.files[0]) return
      try {
        restore(await input.files[0].text())
      } catch {
        if(registry.open) registryError(unreadable)
        else announce(state,unreadable)
      }
    }
    input.click()
  }
}
