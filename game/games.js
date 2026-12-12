'use strict'

// The first factory keeps the exact keys used by earlier releases, including both checkpoints.
const games=document.getElementById('games')
let gameId=null
function slotKey(slot,id=gameId) {
  return !id||id==='main'||slot==='paper-auto'?'factory-'+slot:'factory-game-'+id+'-'+slot
}

function gameEntries() {
  const ids=new Set()
  try {
    for(const key of Object.keys(localStorage)) {
      if(/^factory-(resume|manual|autosave)$/.test(key)) ids.add('main')
      const match=/^factory-game-([a-f0-9]+)-resume$/.exec(key)
      if(match) ids.add(match[1])
    }
  } catch { /* Local storage may be disabled. */ }
  return [...ids].map(id=>({id,at:Number(readSlot('saved',id))||0})).sort((a,b)=>b.at-a.at)
}

function saveAge(at) {
  if(!at) return tr('Älterer Spielstand')
  const seconds=Math.max(0,(Date.now()-at)/1000)
  if(seconds<60) return tr('Gerade eben')
  const [unit,length]=seconds<3600?['minute',60]:seconds<86400?['hour',3600]:['day',86400]
  return new Intl.RelativeTimeFormat(languageTags[language]).format(-Math.floor(seconds/length),unit)
}

function listGames() {
  const list=$('#gameList')
  const focus=document.activeElement?.dataset.game
  list.replaceChildren()
  for(const {id,at} of gameEntries()) {
    const item=document.createElement('button')
    item.dataset.game=id
    item.setAttribute('aria-current',String(id===gameId))
    const name=document.createElement('strong'),when=document.createElement('time'),details=document.createElement('span')
    when.textContent=saveAge(at)
    if(at) when.title=new Date(at).toLocaleString(languageTags[language])
    try {
      const file=readSlot('resume',id)??readSlot('autosave',id)??readSlot('manual',id)
      const s=JSON.parse(file).state
      name.textContent=s.identity?.companyName||tr('Blechstadt')
      details.textContent=[s.identity?.directorName,tr(dateAt(s.month)),tr(mark(s.money))].filter(Boolean).join(' · ')
    } catch {
      name.textContent=tr('Älterer Spielstand')
      details.textContent=tr(unreadable)
    }
    item.append(name,when,details)
    item.onclick=()=>selectGame(id)
    list.append(item)
    if(id===focus) item.focus({preventScroll:true})
  }
}

function showGames() {
  if(gameId) saveLocal('resume')
  $('#gamesTitle').textContent=tr('Spielstände')
  $('#newCompany').textContent='+ '+tr('Neue Firma')
  $('#leaveGames').hidden=!gameId
  $('#leaveGames').setAttribute('aria-label',tr('Schließen'))
  listGames()
  games.showModal()
  $('#gameList button')?.focus()
}

games.oncancel=e=>{if(!gameId) e.preventDefault()}
games.onclose=()=>{last=performance.now()}
games.querySelector('#leaveGames').onclick=()=>games.close()
games.querySelector('#newCompany').onclick=()=>{
  if(gameId) games.close()
  openRegistry(gameId?'restart':'create')
}

// Some browsers rebuild the history entry on reload. A newly opened child can inherit
// session storage from its opener, so only use that fallback on independent pages.
function rememberGame(id) {
  history.replaceState({factory:id},'')
  try { sessionStorage.setItem('factory-current',id) } catch { /* Storage is optional. */ }
}
function rememberedGame() {
  if(history.state?.factory||window.opener) return history.state?.factory
  try { return sessionStorage.getItem('factory-current') } catch { return null }
}

function selectGame(id) {
  if(games.open) games.close()
  if(gameId===id) return
  releaseGame()
  gameId=id
  rememberGame(id)
  lastResume=null
  protectedSlot=null
  saveWarning=''
  resumeGame()
  requestGame()
}

function foundCompany(identity) {
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
  const next=startShift(identity)
  try {
    storeResume(id,serialize(next,{...startingView,speed:1}))
  } catch {
    // Keep an existing firm intact when storage is full. A first game can run in memory.
    if(gameId||gameEntries().length) return registryError(noStorage)
    saveWarning=noStorage
    gameId=id
    enterGame(next,startingView,1)
    registry.starting=true
    return requestGame()
  }

  // Keep the form modal until this page can accept input for the new factory.
  registry.starting=true
  selectGame(id)
}
