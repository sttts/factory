'use strict'

const playButton=document.getElementById('playButton')
const playMenu=document.getElementById('playMenu')
const playOptions=[...playMenu.querySelectorAll('[data-play]')]
let playHold,playStart,playHeld=false

function setPlayMode(mode) {
  playMode=mode
  playButton.dataset.mode=mode
  for(const option of playOptions) {
    const checked=option.dataset.play===mode
    option.setAttribute('aria-checked',checked)
    option.tabIndex=checked?0:-1
  }
}

function closePlayMenu() {
  clearTimeout(playHold)
  playStart=null
  playMenu.hidden=true
  playButton.setAttribute('aria-expanded','false')
}

function showPlayMenu(keyboard=false) {
  if(!hasControl||decisionDesk.open) return
  dismissButtonHelp()
  closeDealMenu()
  playMenu.hidden=false
  playButton.setAttribute('aria-expanded','true')

  // Keep the popup below the actual button, including the second row on phones.
  const rect=playButton.getBoundingClientRect()
  const x=rect.left+rect.width/2
  const left=Math.max(6,Math.min(x-playMenu.offsetWidth/2,innerWidth-playMenu.offsetWidth-6))
  playMenu.style.left=left+'px'
  playMenu.style.top=rect.bottom+8+'px'
  playMenu.style.maxHeight=Math.max(50,innerHeight-rect.bottom-16)+'px'
  if(keyboard) playMenu.querySelector('[aria-checked=true]').focus()
}

setPlayMode('focus')

// A long press opens the menu without changing the speed on release.
playButton.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary) return
  playHeld=false
  playStart=e.timeStamp
  e.target.setPointerCapture(e.pointerId)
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
  if(playHeld&&e.detail) playHeld=false
  else if(e.target!==playButton) {
    if(playMenu.hidden) showPlayMenu()
    else closePlayMenu()
  } else {
    closePlayMenu()
    return
  }
  e.stopPropagation()
}

playMenu.onclick=e=>{
  const option=e.target.closest('[data-play]')
  if(!option||!hasControl) return
  setPlayMode(option.dataset.play)
  saveLocal('resume')
  closePlayMenu()
  playButton.focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{
  if(!playMenu.hidden&&!playMenu.contains(e.target)&&!playButton.contains(e.target)) closePlayMenu()
},true)
window.addEventListener('resize',closePlayMenu)
window.addEventListener('keydown',e=>{
  if(playMenu.hidden) {
    if(e.target!==playButton||e.key!=='ArrowDown') return
    showPlayMenu(true)
  } else if(e.key==='Tab') {
    closePlayMenu()
    return
  } else if(e.key==='Escape') {
    closePlayMenu()
    playButton.focus()
  } else if(e.key==='ArrowDown'||e.key==='ArrowUp') {
    const count=playOptions.length
    const index=playOptions.indexOf(document.activeElement)
    const next=index<0?0:(index+count+(e.key==='ArrowDown'?1:-1))%count
    playOptions[next].focus()
  } else if(e.key==='Enter'||e.code==='Space') {
    if(playOptions.includes(e.target)) e.target.click()
  } else return
  e.preventDefault()
  e.stopPropagation()
},true)
