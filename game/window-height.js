'use strict'

// Only long records, lists and reports get extra chrome. Choices and modal questions keep their natural size.
const readingWindows=new Set([
  'order','product','prepare','estimate','market','catalog','clients','component','parts','storage','shipping','fleet','rail',
  'production','constraints','lab','labMachines','patents','object','press0','press1','table0','table1','cart',
  'paper','archive','help','career','guide','shortcuts','office','reception','crew','worker','hire','pay',
  'account','cash','stats','bank','exchange','volumes','groupDesk','management','invest','plant','region','tender','district','land',
  'water','safety','exhaust','audit','lost'
])

// A phone in landscape must not inherit a desktop height or the portrait sheet's preference.
function readingKey(win) {
  const size=innerWidth>760&&innerHeight>500?'desktop':innerWidth>innerHeight?'landscape':'portrait'
  const kind=win.classList.contains('overview')?'market-board':win.dataset.kind||win.id
  return 'factory-window-height-'+size+'-'+kind
}

// Keep each window's original CSS height until the player drags a rim.
function setReadingHeight(win,height) {
  win.style.height=height?height+'px':''
  if(win===supplierMenu) win.querySelector('.deal-rows').style.maxHeight=height?'none':''
}

function restoreHeight(win) {
  const key=readingKey(win)
  if(win.readingKey===key) return
  win.readingKey=key
  let height
  try {height=Number(localStorage.getItem(key))} catch {}
  setReadingHeight(win,Number.isFinite(height)&&height>=140?height:0)
}

function expandReading(win,large) {
  win.classList.toggle('reading-large',large)
  const key=win.querySelector('[data-action=readingSize]')
  key.setAttribute('aria-pressed',String(large))
  if(win.parentElement===panels) {
    if(large&&win!==panels.lastElementChild) panels.append(win)
    panels.layoutKey=null
    arrangeDesk()
  }
  if(coach.tip?.host===win) placeHint()
}

// Capture the original bounds once. Moving the upper edge leaves the lower one in place.
function stretchReading(win,grip,e) {
  if(!e.isPrimary||e.button!==0) return
  e.preventDefault()
  const top=grip.classList.contains('upper')
  const paper=win.matches('.lost.paper'),fixed=paper||win===supplierMenu
  const y=win.offsetTop,x=win.offsetLeft,height=win.offsetHeight
  const bottom=fixed?innerHeight:world.parentElement.clientHeight
  const limit=top?y+height-(fixed?0:deskTop()):bottom-y
  const minimum=Math.min(limit,paper?280:180)
  let changed=false

  // Raise a background report before capturing the pointer on its rim.
  if(win.parentElement===panels&&panels.lastElementChild!==win) panels.append(win)
  grip.setPointerCapture(e.pointerId)
  grip.onpointermove=event=>{
    if(event.pointerId!==e.pointerId) return
    const delta=event.clientY-e.clientY
    if(!changed&&Math.abs(delta)<3) return
    changed=true
    const h=Math.round(Math.max(minimum,Math.min(limit,height+(top?-delta:delta))))
    if(win.parentElement===panels) win.style.maxHeight=''
    setReadingHeight(win,h)
    if(win.parentElement===panels||win.style.top) {
      win.classList.remove('cascade')
      win.style.margin='0'
      win.style.bottom=win.style.right='auto'
      moveWindow(win,x,top?y+height-win.offsetHeight:y)
    }
    if(coach.tip?.host===win) placeHint()
  }
  grip.onlostpointercapture=event=>{
    if(event.pointerId!==e.pointerId) return
    grip.onpointermove=grip.onlostpointercapture=null
    if(!changed) return
    try {localStorage.setItem(win.readingKey,String(win.offsetHeight))} catch {}
  }
}

function installReadingWindow(win) {
  const supplier=win===supplierMenu
  if(!supplier&&(!readingWindows.has(win.dataset.kind)||win.matches('.lost:not(.paper)'))) return
  win.classList.add('reading-window')
  const title=win.querySelector('.title')
  const key=document.createElement('button')
  key.type='button'
  key.dataset.action='readingSize'
  key.dataset.intent=dialogIntent(key,win.dataset.kind)
  key.setAttribute('aria-label','Fenster maximieren')
  key.setAttribute('aria-pressed','false')
  translateTree(key,true)
  title.insertBefore(key,title.querySelector('[data-action=close],[data-queue=close]'))
  const toggle=()=>expandReading(win,!win.classList.contains('reading-large'))
  title.ondblclick=e=>{if(titleHandle(e.target)) toggle()}
  key.onclick=e=>{
    e.stopPropagation()
    toggle()
  }

  // The supplier list opens right above the business strip and grows upwards.
  for(const edge of supplier?['upper']:['upper','lower']) {
    const grip=document.createElement('div')
    grip.className='height-grip '+edge
    grip.setAttribute('aria-hidden','true')
    grip.onpointerdown=e=>stretchReading(win,grip,e)
    win.append(grip)
  }
  restoreHeight(win)
}
