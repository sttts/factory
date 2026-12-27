'use strict'

const soundSwitch=document.getElementById('soundButton')
const volumeButton=document.getElementById('volumeButton')
const menuSound=document.getElementById('audio')
const volumeMenu=document.getElementById('volumeMenu')
const volumeSlider=document.getElementById('soundVolume')
const volumeOutput=volumeMenu.querySelector('output')
const soundWaves=[...soundSwitch.querySelectorAll('[data-wave]')]
let volumeAnchor=null

function labelSound() {
  const level=audible?soundVolume:0
  const label=tr(audible?'Ton an':'Ton aus')
  menuSound.querySelector('span').textContent=label
  soundSwitch.setAttribute('aria-label',label)
  for(const button of [menuSound,soundSwitch]) button.setAttribute('aria-pressed',String(audible))
  for(const [i,wave] of soundWaves.entries()) wave.style.visibility=i<Math.ceil(level*3/100)?'':'hidden'
  volumeSlider.value=level
  volumeOutput.value=formatValues(level+' %')
  volumeSlider.setAttribute('aria-valuetext',volumeOutput.value)
}

function setSoundLevel(level) {
  if(!SoundContext||level===(audible?soundVolume:0)) return
  if(level>0) soundVolume=level
  setSound(level>0)
  rememberSound()
}

function closeVolumeMenu(restore=false) {
  volumeMenu.hidden=true
  volumeButton.setAttribute('aria-expanded','false')
  if(restore) volumeAnchor?.focus({preventScroll:true})
  volumeAnchor=null
}

function showVolumeMenu(anchor,keyboard=false) {
  if(!SoundContext) {
    announce(state,'Dieser Browser unterstützt keine Tonausgabe.')
    return false
  }
  dismissButtonHelp()
  closePlayMenu()
  closeDealMenu()
  closeDeskMenu()

  // Use one control even when the game menu is in the browser's modal layer.
  const dialog=anchor.closest('dialog[open]')
  const parent=dialog||document.body
  if(volumeMenu.parentElement!==parent) parent.append(volumeMenu)
  volumeAnchor=anchor
  volumeMenu.hidden=false
  volumeButton.setAttribute('aria-expanded',String(!dialog))
  const soundControl=dialog?anchor:soundSwitch.parentElement
  const roomBelow=innerHeight-soundControl.getBoundingClientRect().bottom
  positionPlaybackPopup(volumeMenu,soundControl,{center:true,above:!!dialog&&roomBelow<volumeMenu.offsetHeight+12})
  if(keyboard) volumeSlider.focus({preventScroll:true})
  return true
}

function bindVolumeGesture(button,onClick) {
  let timer,pointer,startX,startY,startLevel
  let adjusted=false,moved=false,reachedTrack=false

  function openSlider() {
    clearTimeout(timer)
    adjusted=showVolumeMenu(button)
  }

  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0) return
    pointer=e.pointerId
    adjusted=moved=reachedTrack=false
    startX=e.clientX
    startY=e.clientY
    startLevel=audible?soundVolume:0
    button.setPointerCapture(pointer)
    timer=setTimeout(openSlider,500)
  }
  button.onpointermove=e=>{
    if(e.pointerId!==pointer) return
    const dy=e.clientY-startY
    if(!adjusted) {
      if(Math.hypot(e.clientX-startX,dy)<6) return
      moved=true
      clearTimeout(timer)
      if(Math.abs(dy)<6) return
      openSlider()
    }
    if(!adjusted||volumeMenu.hidden) return

    // Follow the vertical gesture on the key, then use the track position once the pointer reaches it.
    const {top,bottom,height}=volumeSlider.getBoundingClientRect()
    if(e.clientY>=top&&e.clientY<=bottom) reachedTrack=true
    const level=reachedTrack?(bottom-e.clientY)/height*100:startLevel-dy/height*100
    setSoundLevel(Math.min(100,Math.max(0,Math.round(level))))
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>{
    clearTimeout(timer)
    pointer=null
  }
  button.oncontextmenu=e=>e.preventDefault()
  button.onclick=e=>{
    e.stopPropagation()
    if((adjusted||moved)&&e.detail) return
    onClick(e)
  }
}

function installSoundControls() {
  bindVolumeGesture(soundSwitch,toggleSound)
  bindVolumeGesture(menuSound,toggleSound)
  bindVolumeGesture(volumeButton,e=>{
    if(!volumeMenu.hidden) closeVolumeMenu()
    else showVolumeMenu(volumeButton,e.detail===0)
  })
  volumeSlider.oninput=()=>setSoundLevel(volumeSlider.valueAsNumber)

  document.addEventListener('pointerdown',e=>{
    if(!volumeMenu.hidden&&!volumeMenu.contains(e.target)&&!e.target.closest('#audio,#soundButton,#volumeButton')) closeVolumeMenu()
  },true)
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!volumeMenu.hidden) closeVolumeMenu(true)
    else if(e.key==='ArrowDown'&&[soundSwitch,volumeButton,menuSound].includes(e.target)) showVolumeMenu(e.target,true)
    else return
    e.preventDefault()
    e.stopPropagation()
  },true)
  window.addEventListener('resize',()=>closeVolumeMenu())
  window.addEventListener('blur',()=>closeVolumeMenu())
}
