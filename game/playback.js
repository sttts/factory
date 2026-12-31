'use strict'

const playButton=document.getElementById('playButton')
const playMenuButton=document.getElementById('playMenuButton')
const playMenu=document.getElementById('playMenu')
const playRateLabel=document.getElementById('playRate')
const playModeSelect=document.getElementById('playModeSelect')
const playbackModes={
  focus:'Pause, sobald du das Fenster oder den Tab wechselst.',
  visible:'Die Schicht läuft weiter, wenn du in einem anderen Fenster arbeitest.',
  always:'Auch beim Tabwechsel läuft die Schicht weiter. Der Browser kann sie drosseln.'
}
let playHold,playStart,playHeld=false
let playRate=1

function labelPlayMode() {
  const description=tr(playbackModes[playMode])
  playModeSelect.title=description
  playModeSelect.setAttribute('aria-description',description+' '+tr('Pause gilt immer. Öffnest du dieselbe Firma in einem anderen Tab, übernimmt der aktive Tab.'))
}

function setPlayMode(mode) {
  playMode=mode
  playButton.dataset.mode=mode
  playModeSelect.value=mode
  labelPlayMode()
}

function labelPlayback() {
  if(playbackRates.includes(speed)) playRate=speed
  playButton.setAttribute('aria-pressed',String(!!speed))
  playRateLabel.textContent=playRate+'×'
  for(const option of playMenu.querySelectorAll('[data-speed]')) {
    option.setAttribute('aria-pressed',String(Number(option.dataset.speed)===playRate))
  }
}

function closePlayMenu() {
  clearTimeout(playHold)
  playStart=null
  playMenu.hidden=true
  playMenuButton.setAttribute('aria-expanded','false')
}

// Anchor both controls to their real row, including the second row on phones.
function positionPlaybackPopup(popup,button,{above=false,center=false}={}) {
  const rect=button.getBoundingClientRect()
  const anchorLeft=center?rect.left+(rect.width-popup.offsetWidth)/2:rect.left
  const left=Math.max(6,Math.min(anchorLeft,innerWidth-popup.offsetWidth-6))
  const top=above?Math.max(6,rect.top-popup.offsetHeight-6):rect.bottom+6
  popup.style.left=left+'px'
  popup.style.top=top+'px'
  popup.style.maxHeight=Math.max(50,innerHeight-top-6)+'px'
}

function showPlayMenu(keyboard=false) {
  if(!hasControl||decisionDesk.open) return
  dismissButtonHelp()
  closeDealMenu()
  closeDeskMenu()
  closeVolumeMenu()
  playMenu.hidden=false
  playMenuButton.setAttribute('aria-expanded','true')
  positionPlaybackPopup(playMenu,playButton)
  if(keyboard) playMenu.querySelector('[data-speed][aria-pressed=true]').focus({preventScroll:true})
}

function togglePlayback() {
  setSpeed(speed?0:playRate)
}

setPlayMode('focus')

// A mouse hold opens the menu. A touch hold uses the same preview as other split buttons.
playButton.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary) return
  playHeld=false
  if(e.pointerType==='touch') return
  playStart=e.timeStamp
  playButton.setPointerCapture(e.pointerId)
  playHold=setTimeout(openHeldPlay,500)
}
function openHeldPlay() {
  playHeld=true
  showPlayMenu()
}

// On a busy frame the release may be delivered before the timer callback.
playButton.onpointerup=playButton.onpointercancel=e=>{
  clearTimeout(playHold)
  if(e.type==='pointerup'&&playStart!=null&&!playHeld&&e.timeStamp-playStart>=500) openHeldPlay()
  playStart=null
}
playButton.oncontextmenu=e=>e.preventDefault()
playButton.onclick=e=>{
  e.stopPropagation()
  if(playHeld&&e.detail) return
  closePlayMenu()
  buttonSound()
  const wasPlaying=!!speed
  togglePlayback()
  if(wasPlaying&&!speed) hintPlaybackPause()
}

playMenuButton.onclick=e=>{
  e.stopPropagation()
  buttonSound()
  if(playMenu.hidden) showPlayMenu(e.detail===0)
  else closePlayMenu()
}

playMenu.onclick=e=>{
  const option=e.target.closest('[data-speed]')
  if(!option||!hasControl) return
  e.stopPropagation()
  buttonSound()
  setSpeed(Number(option.dataset.speed))
  saveLocal('resume')
  closePlayMenu()
  playMenuButton.focus({preventScroll:true})
}
playModeSelect.onchange=()=>{
  if(!hasControl) return setPlayMode(playMode)
  setPlayMode(playModeSelect.value)
  saveLocal('resume')
  closePlayMenu()
  playMenuButton.focus({preventScroll:true})
}
playMenu.onfocusout=e=>{
  if(e.relatedTarget&&!playMenu.contains(e.relatedTarget)&&e.relatedTarget!==playMenuButton) closePlayMenu()
}
document.addEventListener('pointerdown',e=>{
  if(!playMenu.hidden&&!playMenu.contains(e.target)&&!playButton.contains(e.target)&&!playMenuButton.contains(e.target))
    closePlayMenu()
},true)
window.addEventListener('resize',closePlayMenu)
window.addEventListener('keydown',e=>{
  const trigger=e.target===playButton||e.target===playMenuButton
  if(playMenu.hidden) {
    if(!trigger||e.key!=='ArrowDown') return
    showPlayMenu(true)
  } else if(e.key==='Escape') {
    closePlayMenu()
    playMenuButton.focus({preventScroll:true})
  } else return
  e.preventDefault()
  e.stopPropagation()
},true)
