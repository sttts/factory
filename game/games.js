'use strict'

const gameTitle=document.title
const games=document.getElementById('games')
const aboutGame=document.getElementById('about')
const posterView=document.getElementById('posterView')
const boxArt=document.getElementById('boxArt')
const reportToggle=document.getElementById('reportToggle')
const reportMenu=document.getElementById('reportMenu')
const saveDialog=document.getElementById('saveDialog')
const reloadedPage=performance.getEntriesByType('navigation')[0]?.type==='reload'&&!history.state?.factoryMenu?.splash
const wideMenu=matchMedia('(min-width:960px) and (min-height:500px)')
const imprint=document.getElementById('imprint')
const imprintAddress=imprint.querySelector('address')
const legalTitle=imprint.querySelector('#imprintTitle').textContent
let gameId=null
let questionIndex=0

// The first factory keeps the exact keys used by earlier releases, including both checkpoints.
function slotKey(slot,id=gameId) {
  return !id||id==='main'?'factory-'+slot:'factory-game-'+id+'-'+slot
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
  if(games.warning) {
    const alert=document.createElement('strong')
    alert.setAttribute('role','alert')
    alert.textContent=tr(games.warning)
    list.append(alert)
  }
  for(const {id,at} of gameEntries()) {
    const item=document.createElement('button')
    item.dataset.game=id
    item.setAttribute('aria-current',String(id===gameId))
    const name=document.createElement('strong'),when=document.createElement('time'),details=document.createElement('span')
    when.textContent=saveAge(at)
    if(at) when.title=new Date(at).toLocaleString(languageTags[language])
    item.append(name,when,details)
    try {
      // Older slots can have two checkpoints. Preview the one that opening the slot would select.
      const file=readSlot('resume',id)
      const s=file===null?readGame(id).game.state:JSON.parse(file).state
      name.textContent=s.identity?.companyName||tr('Blechstadt')
      details.textContent=[s.identity?.directorName,tr(dateAt(s.month)),tr(products[s.product].name),tr(mark(s.money))].filter(Boolean).join(' · ')

      // A negative balance can still recover. Only stamp a finished game.
      if(s.lost) {
        const dismissed=s.listing?.dismissed
        const stamp=document.createElement('b')
        item.dataset.result=dismissed?'dismissed':'insolvent'
        stamp.textContent=tr(dismissed?'ABBERUFEN':'INSOLVENT')
        item.append(stamp)
      }
    } catch {
      name.textContent=tr('Älterer Spielstand')
      details.textContent=tr(unreadable)
    }
    item.onclick=()=>startFromMenu(item,()=>selectGame(id))
    list.append(item)
    if(id===focus) item.focus({preventScroll:true})
  }
}

// Resize the cover without rebuilding the list or losing its current selection.
function fitGameMenu() {
  games.classList.toggle('wide',!!gameId&&wideMenu.matches)
}
wideMenu.addEventListener('change',fitGameMenu)

function labelGames() {
  games.classList.toggle('splash',!gameId&&!reloadedPage)
  fitGameMenu()
  $('#menuTitle').textContent=tr('Spielmenü')
  $('#coverDate').textContent=tr('Blechstadt · '+dateAt(gameId?state.month:0))
  $('#motto').textContent=tr('Die erste Million ist schon verplant.')
  translateTree($('#gameIntro p'),true)
  $('#gamesTitle').textContent=tr('Spielstände')
  translateTree(reportToggle,true)
  translateTree(reportMenu,true)
  $('#showImprint').textContent=tr(legalTitle)
  $('#newCompany').textContent=gameId?'+ '+tr('Neue Firma'):tr('Firma gründen')
  $('#showAbout span').textContent=tr('Über')
  $('#saveGame').hidden=!gameId
  translateTree($('#saveGame'),true)
  translateTree($('#importGame'),true)
  $('#menuPoster').setAttribute('aria-label',tr('Titelbild vergrößern'))
  $('#closePoster').setAttribute('aria-label',tr('Schließen'))
  $('#leaveGames').hidden=!gameId
  $('#leaveGames').setAttribute('aria-label',tr('Schließen'))
  if(aboutGame.open) printInterview()
  listGames()
}

// Keep contact details out of static markup and the closed dialog. This only deters simple scrapers.
games.querySelector('#showImprint').onclick=()=>{
  const [address,email]=atob('U3RlZmFuIFNjaGltYW5za2kKR2VobWVyd2VnIDlhCjY0MjkxIERhcm1zdGFkdApHZXJtYW55CgptYWlsQHBsYXlmdGQuY29t').split('\n\n')
  const mail=document.createElement('a')
  mail.href='mailto:'+email
  mail.textContent=email
  translateTree(imprint,true)
  imprintAddress.innerText=address
  imprintAddress.append(mail)
  imprint.showModal()
}
imprint.onclose=()=>imprintAddress.replaceChildren()

// Management and the shop floor get equal space in the same edition.
function printInterview() {
  const [question,boss,shop]=pressInterviews[questionIndex]
  translateTree(aboutGame,true)
  $('#pressQuestion').textContent=tr(question)
  $('#pressBoss').textContent=tr('Der Chef')
  $('.boss-quote span').textContent=tr('„'+boss+'“')
  $('.shop-quote span').textContent=tr('„'+shop+'“')
  $('#nextQuestion small').textContent=(questionIndex+1)+' / '+pressInterviews.length
}

games.querySelector('#showAbout').onclick=()=>{
  printInterview()
  aboutGame.showModal()
  aboutGame.querySelector('h1').focus({preventScroll:true})
}

// Keep the popup beside its button after moving or resizing the game menu.
function placeReportMenu() {
  if(reportMenu.hidden) return
  const key=reportToggle.getBoundingClientRect(),box=games.getBoundingClientRect()
  const center=key.left+key.width/2-box.left-games.clientLeft
  const left=Math.max(6,Math.min(center-reportMenu.offsetWidth/2,games.clientWidth-reportMenu.offsetWidth-6))
  reportMenu.style.left=left+'px'
  reportMenu.style.setProperty('--popup-y',key.bottom-box.top-games.clientTop+games.scrollTop+9+'px')
  reportMenu.style.setProperty('--tip-x',center-left+'px')
}
new ResizeObserver(placeReportMenu).observe(games)

function reportCopyState(copied) {
  $('#reportCopy').classList.toggle('copied',copied===true)
  $('#reportCopy').classList.toggle('failed',copied===false)
  $('#reportCopy span').textContent=tr(copied===undefined?'Protokoll kopieren':copied?'Protokoll kopiert':'Kopieren fehlgeschlagen')
}

function setReportMenu(open) {
  dismissButtonHelp()
  reportToggle.setAttribute('aria-expanded',String(open))
  reportMenu.hidden=!open
  logRequest++
  if(!open) return

  $('#reportCopy').hidden=!gameId
  if(gameId) reportCopyState()
  placeReportMenu()
  reportMenu.firstElementChild.scrollTop=0
}
reportToggle.onclick=event=>{
  setReportMenu(reportMenu.hidden)
  if(!reportMenu.hidden&&!event.detail) $('#reportLink').focus({preventScroll:true})
}

// Ignore clipboard results after dismissal or another attempt.
let logRequest=0
reportMenu.querySelector('#reportCopy').onclick=async()=>{
  if(!gameId) return
  const source=state,report=factoryReport(source),request=++logRequest
  let copied=true
  try { await navigator.clipboard.writeText(report) } catch { copied=false }
  if(request===logRequest&&state===source) reportCopyState(copied)
}
for(const event of ['pointerdown','focusin']) games.addEventListener(event,e=>{
  // WebKit can focus the dialog itself between pointerdown and click on a button.
  if(event==='focusin'&&e.target===games) return
  if(!reportMenu.hidden&&!reportMenu.contains(e.target)&&!reportToggle.contains(e.target)) setReportMenu(false)
})

aboutGame.querySelector('#nextQuestion').onclick=()=>{
  questionIndex=(questionIndex+1)%pressInterviews.length
  printInterview()
}
for(const button of aboutGame.querySelectorAll('#backToMenu,#closeAbout')) button.onclick=()=>aboutGame.close()

// Keep the interview and the selected save underneath the full-size print.
function showPoster() {
  dismissButtonHelp()
  posterView.showModal()
}
aboutGame.querySelector('#aboutPoster').onclick=showPoster
posterView.onclick=()=>posterView.close()

function showGames(warning='') {
  if(gameId&&!warning) saveLocal('resume')
  games.warning=warning||saveWarning
  labelGames()
  if(!games.open) games.showModal()
  const first=$('#gameList button')||$(gameId?'#newCompany':'#boxArt')
  first.focus({preventScroll:true})
  $('#gameList').scrollTop=0
}

// Keep unsaved progress in memory. Retrying after freeing space can complete the switch.
function canLeaveGame() {
  if(!gameId||protectedSlot) return true
  if(hasControl&&!registry.open) saveLocal('resume')
  if(saveWarning!==noStorage) return true
  if(registry.open) registryError(noStorage)
  else showGames(noStorage)
  return false
}

games.oncancel=e=>{
  if(!gameId||!reportMenu.hidden) e.preventDefault()
  if(!reportMenu.hidden) {
    setReportMenu(false)
    reportToggle.focus({preventScroll:true})
  }
}

// A drag on the cover still moves the menu. A tap or the magnifier opens the print.
boxArt.onpointerdown=e=>{
  if(e.isPrimary) boxArt.origin=[e.clientX,e.clientY]
}
boxArt.onclick=e=>{
  if(e.detail&&boxArt.origin&&Math.hypot(e.clientX-boxArt.origin[0],e.clientY-boxArt.origin[1])>5) return
  showPoster()
}
boxArt.onkeydown=e=>{
  if(e.target===boxArt&&!gameId&&e.key==='Enter'&&!e.repeat) {
    e.preventDefault()
    $('#newCompany').click()
  }
}
games.onclose=()=>{
  importRequest++
  if(!reportMenu.hidden) setReportMenu(false)
  last=performance.now()
}
games.querySelector('#leaveGames').onclick=()=>games.close()

// Keep the chosen action intact while the hosted edition asks about newspaper ads.
function startFromMenu(button,start) {
  if(globalThis.beforePlay) globalThis.beforePlay(button,start)
  else start()
}
games.querySelector('#newCompany').onclick=event=>startFromMenu(event.currentTarget,()=>{
  if(!canLeaveGame()) return
  if(gameId) games.close()
  openRegistry(gameId?'restart':'create')
})

let shareRequest=0
const saveGameButton=games.querySelector('#saveGame')
saveGameButton.onclick=showSaveDialog
function showSaveDialog() {
  if(!gameId) return
  shareRequest++
  saveGameButton.removeAttribute('aria-description')
  $('#anonymizeGame').checked=false
  $('#saveStatus').textContent=''
  translateTree(saveDialog,true)
  $('#saveCompany').textContent=state.identity?.companyName??tr('Blechstadt')
  saveDialog.showModal()
}
saveDialog.onclose=()=>{
  if(games.open) saveGameButton.focus({preventScroll:true})
}

function exportSave() {
  const saved=snapshot(),anonymous=$('#anonymizeGame').checked
  const contents=anonymous?anonymizeSave(saved):saved
  const name=anonymous?'factory-anonymized.json':'factory-save.json'
  return {contents,name}
}

saveDialog.querySelector('#downloadGame').onclick=()=>{
  const {contents,name}=exportSave(),url=URL.createObjectURL(new Blob([contents],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=url
  link.download=name
  saveDialog.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  saveDialog.close()
}

saveDialog.querySelector('#sendGame').onclick=async()=>{
  const request=++shareRequest,status=saveDialog.querySelector('#saveStatus')
  const current=()=>saveDialog.open&&request===shareRequest
  const show=message=>{
    if(current()) status.textContent=tr(message)
  }
  show('')
  try {
    const {contents,name}=exportSave()
    const file=new File([contents],name,{type:'application/json'})

    // Some share sheets accept text files but exclude JSON. Both carry the same loadable save.
    const text=new File([file],file.name.replace(/\.json$/,'.txt'),{type:'text/plain'})
    const shared=navigator.share&&[file,text].find(item=>navigator.canShare?.({files:[item]}))
    if(shared) await navigator.share({files:[shared]})
    else await navigator.clipboard.writeText(contents)
    if(!current()) return
    if(!shared) saveGameButton.setAttribute('aria-description',tr('Spielstand kopiert. Du kannst ihn in deine Nachricht einfügen.'))
    saveDialog.close()
  } catch(error) {
    if(error.name!=='AbortError') show('Senden fehlgeschlagen. Du kannst den Spielstand herunterladen.')
  }
}

const importGameFile=document.getElementById('importGameFile')
const importGameButton=document.getElementById('importGame')
let importRequest=0
importGameButton.onclick=()=>importGameFile.click()
importGameFile.onchange=async()=>{
  const file=importGameFile.files[0]
  importGameFile.value=''
  if(!file) return
  const source=state,request=++importRequest
  const current=()=>games.open&&state===source&&request===importRequest
  let game
  try {
    // UTF-8 needs at most three bytes per UTF-16 code unit. Decode still applies the save's character limit.
    if(file.size>3*saveTextLimit) throw Error(unreadable)
    const text=await file.text()
    if(!current()) return
    game=decodeSave(text)
  } catch(error) {
    if(current()) showGames(saveError(error))
    return
  }
  startFromMenu(importGameButton,()=>{
    if(current()&&canLeaveGame()) openRegistry('import',game)
  })
}

// Retyping the address can create a fresh history entry. Only a departing tab leaves that marker.
window.addEventListener('pagehide',()=>{
  if(!gameId) return
  try { sessionStorage.setItem('factory-current',gameId) } catch { /* Storage is optional. */ }
})
window.addEventListener('pageshow',()=>{
  // A new tab may have copied its opener's session storage. Reloading its chooser must stay there.
  try {
    sessionStorage.removeItem('factory-current')
    if(!gameId) sessionStorage.removeItem('factory-reload')
  } catch { /* Storage is optional. */ }
})
function rememberedGame() {
  if(history.state?.factoryMenu) return null
  if(history.state?.factory) return history.state.factory
  try {
    return sessionStorage.getItem('factory-current')||(reloadedPage&&sessionStorage.getItem('factory-reload'))
  } catch { return null }
}

function selectGame(id) {
  if(gameId===id) return games.close()
  const file=readGame(id)
  if(!file.game) return showGames(file.warning)
  if(canLeaveGame()) enterSlot(id,file)
}

function enterSlot(id,file) {
  if(games.open) games.close()
  releaseGame()
  gameId=id
  history.replaceState({factory:id},'')

  // Keep the selected slot ready for a true reload even if pagehide or history state is lost.
  try { sessionStorage.setItem('factory-reload',id) } catch { /* History still identifies the slot. */ }
  lastResume=file.resume
  protectedSlot=file.protectedSlot
  saveWarning=file.warning
  const {state:next,session}=file.game
  enterGame(next,session,protectedSlot?0:session?.speed??0)
  if(protectedSlot) openPanel('welcome')
  else offerRegistration()
  requestGame()
}

function newGameSlot() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
}

function importCompany(game,identity) {
  if(!canLeaveGame()) return
  const id=newGameSlot()
  game.state.identity=identity
  game.session={...(game.session??startingView),speed:0}
  const resume=serialize(game.state,game.session)
  try {
    storeResume(id,resume)
  } catch {
    return registryError(noStorage)
  }
  closeRegistry()
  enterSlot(id,{game,resume,protectedSlot:null,warning:''})
}

function foundCompany(identity,product,layout=0) {
  if(!canLeaveGame()) return
  const id=newGameSlot()
  // Only a new save slot draws a district. Loading, switching tabs and previewing saves never reroll it.
  const game={state:startShift(identity,product,parseInt(id.slice(0,8),16)),session:{...startingView,speed:1}}
  game.state.settlements.company=id
  arrangeWorkshop(game.state,layout)

  // Keep the exchange across reloads without drawing from the factory's simulation seed.
  game.state.firstDesk=Math.floor(Math.random()*firstConversations.length)
  game.state.guidance={...newGuidance(true),quiet:explorationSeconds}
  let resume=serialize(game.state,game.session)
  try {
    storeResume(id,resume)
  } catch {
    // Keep an existing firm intact when storage is full. A first game can run in memory.
    if(gameId||gameEntries().length) return registryError(noStorage)
    resume=null
  }

  // Keep the form modal until this page can accept input for the new factory.
  registry.starting=true
  enterSlot(id,{game,resume,protectedSlot:null,warning:resume?'':noStorage})
}
