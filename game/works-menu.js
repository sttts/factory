'use strict'

const worksMenu=document.getElementById('worksMenu')
const worksHome=document.getElementById('center')
const worksArrival=document.getElementById('worksArrival')
let worksId=0,worksPan=null

// Keep the business context independent of temporary map previews, visits and vehicle tracking.
function restoreWorksMenu(s,id=0) {
  resetWorksMenu()
  worksId=Number.isSafeInteger(id)&&siteOwned(s,id)?id:0
  worksMenu.game=s
  worksMenu.warnings=null
  worksMenu.querySelector('.works-list').replaceChildren()
  worksHome.removeAttribute('aria-haspopup')
  worksHome.removeAttribute('aria-controls')
  worksHome.removeAttribute('aria-expanded')
  worksHome.setAttribute('aria-label',tr('Zum Werk'))
  worksHome.classList.remove('works-flash')
  delete worksHome.dataset.danger
}

function resetWorksMenu() {
  worksPan=null
  worksArrival.hidden=true
  clearWorksHop()
  if(!worksMenu.hidden) closeWorksMenu()
}

function closeWorksMenu(focus=false) {
  worksMenu.hidden=true
  worksMenu.classList.remove('floating','idle')
  for(const row of worksMenu.querySelectorAll('.works-flash')) row.classList.remove('works-flash')
  worksHome.setAttribute('aria-expanded','false')
  if(focus) worksHome.focus({preventScroll:true})
}

function leaveWorksMenu() {
  if(worksMenu.hidden) return
  if(worksMenu.classList.contains('floating')) worksMenu.classList.add('idle')
  else closeWorksMenu()
}

// The real hall renderers also draw the small menu views. They must never add targets to the map.
function paintWorksPreview(canvas,s,p) {
  const prior=ctx
  try {
    setup(canvas.getContext('2d'))
    ctx.fillStyle='#b8c975'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    if(!stagedWorkshop(p)||p.id===9) {
      ctx.setTransform(.43,0,0,.43,88,67)
      if(p.id===9) drawShipyard(s,p,0,0,0)
      else drawPlant(s,p,0,0,0)
    } else {
      ctx.setTransform(.27,0,0,.27,84,29)
      drawWorkshop(s,p,0,0,0)
    }
  } finally {
    setup(prior)
  }
}

function updateWorksRow(s,id,warning,pulse) {
  const list=worksMenu.lastElementChild
  let row=list.querySelector('[data-works="'+id+'"]')
  const plant=plantAt(s,id),site=id?siteFor(plant):sites[0]
  if(!row) {
    row=document.createElement('button')
    row.dataset.works=id
    row.innerHTML='<canvas aria-hidden="true" width="183" height="126"></canvas><span><strong></strong><small></small></span><i aria-hidden="true"></i>'
    row.onclick=()=>chooseWorks(id)
    list.append(row)
    if(plant) paintWorksPreview(row.firstChild,s,plant)
  }
  const name=tr(site.name),detail=warning?tr(warning.text):tr(site.town)+' · '+tr(id?siteOutput(site):products[s.product].name)
  const label=name+' · '+detail
  if(row.getAttribute('aria-label')!==label) {
    row.setAttribute('aria-label',label)
    setLabel(row.querySelector('strong'),name)
    setLabel(row.querySelector('small'),detail)
  }
  if(row.getAttribute('aria-current')!==String(id===worksId)) {
    row.setAttribute('aria-current',String(id===worksId))
    setLabel(row.lastChild,id===worksId?'✓':'›')
  }
  worksSignal(row,warning?.danger,pulse)
}

function worksSignal(node,danger,pulse) {
  if(node.dataset.danger!==danger) {
    if(danger) node.dataset.danger=danger
    else delete node.dataset.danger
    node.classList.remove('works-flash')
  }
  if(pulse&&!reducedDeals.matches) {
    node.classList.remove('works-flash')
    void node.offsetWidth
    node.classList.add('works-flash')
  }
}

function clearWorksHop() {
  worksHome.hop?.remove()
  worksHome.hop=null
}

// Keep the lens above open windows, with its handle pointing to the actual Home control.
function positionWorksHop() {
  const hop=worksHome.hop
  if(!hop) return
  const home=worksHome.getBoundingClientRect()
  const x=home.left+home.width/2
  const left=Math.max(6,Math.min(innerWidth-hop.offsetWidth-6,x-16))
  const top=Math.max(20,worksHome.parentElement.getBoundingClientRect().top-hop.offsetHeight-27)
  hop.style.left=left+'px'
  hop.style.top=top+'px'
  hop.style.transformOrigin=(x-left)+'px '+(home.top-top+home.height/2)+'px'
}

function announceWorksAlarm(s,id,warning,name) {
  const {item,text,raised}=warning
  const hop=document.createElement('div')
  hop.className='works-hop'
  hop.dataset.remote=id
  hop.setAttribute('aria-hidden','true')
  hop.innerHTML='<div><canvas width="183" height="126"></canvas></div><section><strong></strong><span></span><b></b></section>'
  const lens=hop.firstChild,tile=hop.lastChild
  if(id) paintWorksPreview(lens.firstChild,s,plantAt(s,id))
  lens.append(worksHome.querySelector('svg').cloneNode(true))
  tile.firstChild.textContent=name
  tile.lastChild.textContent=tr(text)
  const icons=tile.querySelector('span')
  if(raised.length) showAlarmGoods(icons,raised)
  else if(id&&text==='Material fehlt') icons.innerHTML=sampleImage(siteFor(plantAt(s,id)).material,true)
  else icons.innerHTML=toolMark(item.art||'machines')
  hop.onanimationend=hop.onanimationcancel=e=>{
    if(e.target===hop&&worksHome.hop===hop) clearWorksHop()
  }
  worksHome.hop=hop
  document.body.append(hop)
  positionWorksHop()
}

// Only new red conditions pulse. Changing the current works, opening the list or reloading never does.
function updateWorksMenu(s,cards) {
  const previous=worksMenu.warnings,warnings=new Map()
  let worst
  for(const [id,items] of cards) {
    const warning=worksWarning(items,previous?.get(id))
    warnings.set(id,warning)
    if(!worksMenu.hidden) updateWorksRow(s,id,warning,previous&&warning?.pulse)
    if(id===worksId||!warning) continue
    if(!worst||warning.rank>worst.rank||warning.rank===worst.rank&&worksMenu.target===id) worst={...warning,id}
  }
  worksMenu.warnings=warnings
  const flash=previous&&worst?.pulse
  if(worksHome.hop&&(flash||!worst||worst.id!==worksMenu.target||previous?.get(worst.id)?.text!==worst.text)) clearWorksHop()
  worksMenu.target=worst?.id??worksId
  if(!worksHome.hasAttribute('aria-haspopup')) {
    worksHome.setAttribute('aria-haspopup','dialog')
    worksHome.setAttribute('aria-expanded','false')
    worksHome.setAttribute('aria-controls','worksMenu')
  }
  const name=id=>id?tr(siteFor(plantAt(s,id)).name):tr('Stammwerk')
  const label=tr('Werke')+' · '+name(worksId)+(worst?' · ⚠ '+name(worst.id)+' · '+tr(worst.text):'')
  if(worksHome.getAttribute('aria-label')!==label) worksHome.setAttribute('aria-label',label)
  worksSignal(worksHome,worst?.danger,flash)
  if(flash&&worst.actual) {
    if(worst.raised.length||worst.text==='Material fehlt') stampSound()
    if(worksMenu.hidden&&!reducedDeals.matches) announceWorksAlarm(s,worst.id,worst,name(worst.id))
  }
  if(worksMenu.hidden) return
  for(const row of [...worksMenu.lastElementChild.children]) if(!cards.has(+row.dataset.works)) row.remove()
  setLabel($('#worksTitle'),tr('Werke'))
  worksMenu.querySelector('.title button').setAttribute('aria-label',tr('Schließen'))
}

// Use map coordinates for both attachment and dragging. Keep Home reachable even after a rotation.
function positionWorksMenu(x=worksMenu.offsetLeft,y=worksMenu.offsetTop) {
  const menu=worksMenu,dock=worksHome.parentElement
  const side=dock.offsetHeight>dock.offsetWidth
  menu.classList.toggle('side',side)
  if(menu.hidden) return
  const left=dock.offsetLeft+worksHome.offsetLeft,top=dock.offsetTop+worksHome.offsetTop
  const right=left+worksHome.offsetWidth
  const free=menu.classList.contains('floating')
  menu.style.maxHeight=(free||side?camera.height-12:top-16)+'px'
  if(!free) {
    x=side?right+10:Math.max(6,left-38)
    y=side?top+worksHome.offsetHeight/2-menu.offsetHeight*.59:top-menu.offsetHeight-10
  }
  y=Math.max(5,Math.min(y,camera.height-menu.offsetHeight-5))
  const clear=free&&y<top+worksHome.offsetHeight&&y+menu.offsetHeight>top
  x=Math.max(clear?right+3:5,Math.min(x,camera.width-menu.offsetWidth-5))
  menu.style.top=Math.round(y)+'px'
  menu.style.left=Math.round(x)+'px'
  menu.style.setProperty('--tip',(side?top+worksHome.offsetHeight/2-y:left+worksHome.offsetWidth/2-x)+'px')
}

function showWorksMenu(focus) {
  clearWorksHop()
  const opening=worksMenu.hidden
  if(!opening&&!worksMenu.classList.contains('floating')) return closeWorksMenu()
  worksMenu.hidden=false
  worksMenu.classList.remove('idle')
  worksHome.setAttribute('aria-expanded','true')
  updateUI(true)
  positionWorksMenu()

  // Reveal the alarm that led the player here without reordering a live list.
  if(focus) worksMenu.querySelector('[aria-current=true]')?.focus()
  else if(opening) worksMenu.querySelector('[data-works="'+worksMenu.target+'"]')?.scrollIntoView({block:'nearest'})
}

function worksMenuKeys(e) {
  const inside=worksMenu.contains(e.target)
  if(e.key==='Escape'&&!worksMenu.hidden&&!worksMenu.classList.contains('idle')) {
    e.preventDefault()
    closeWorksMenu(true)
    return true
  }
  if(!inside&&e.target!==worksHome) return false
  if(e.key==='ArrowDown'||e.key==='ArrowUp') {
    e.preventDefault()
    if(worksMenu.hidden) {
      if(worksHome.hasAttribute('aria-haspopup')) showWorksMenu(true)
    } else {
      const row=e.target.closest('[data-works]'),list=worksMenu.lastElementChild
      const next=e.key==='ArrowUp'?row?.previousElementSibling||list.lastElementChild:row?.nextElementSibling||list.firstElementChild
      next?.focus()
    }
    return true
  }
  return e.code==='Space'||inside
}

function installWorksMenu() {
  const title=worksMenu.firstElementChild
  title.insertAdjacentHTML('afterbegin',toolMark('region'))
  title.querySelector('button').onclick=()=>closeWorksMenu(true)
  worksHome.onclick=e=>{
    if(!floorPlan&&!state.lost&&worksHome.hasAttribute('aria-haspopup')) return showWorksMenu(!e.detail)
    following=worksPan=null
    Object.assign(camera,{u:0,v:204,zoom:1})
  }
  const focus=e=>{
    if(worksMenu.hidden) return
    if(worksMenu.contains(e.target)) worksMenu.classList.remove('idle')
    else if(!worksHome.contains(e.target)) leaveWorksMenu()
  }
  document.addEventListener('pointerdown',focus,true)
  document.addEventListener('focusin',focus)
  window.addEventListener('blur',leaveWorksMenu)
  document.addEventListener('visibilitychange',()=>{if(document.hidden) leaveWorksMenu()})
  const observer=new ResizeObserver(()=>{
    positionWorksMenu()
    positionWorksHop()
  })
  for(const el of [world,worksHome.parentElement,worksMenu]) observer.observe(el)
}

// Ordinary map inspection never changes the business strip. Only an explicit selection changes both.
function chooseWorks(id) {
  if(!siteOwned(state,id)||floorPlan||state.lost) return
  const floating=worksMenu.classList.contains('floating')
  if(!floating) closeWorksMenu(true)
  worksArrival.hidden=true
  while(toolView) leaveTool()
  const from=cameraPosition()
  following=null
  worksId=id
  const view=siteViews.get(state)
  if(view) view.current=id
  const win=floating?worksMenu:panels.querySelector('.window:last-child:not(.stowed)')
  const room=win?flowRoom(win):{left:$('#tools').offsetWidth+14,right:camera.width-8,top:8,bottom:camera.height-8}
  const {u,v,w,h}=id?worksBounds(id,siteFor(plantAt(state,id))):{u:0,v:204,w:1160,h:700}
  const zoom=Math.max(.32,Math.min(id?1.3:1,(room.right-room.left)/(w*baseScale()),(room.bottom-room.top)/(h*baseScale())))
  focusInRoom(room,u,v,zoom)
  const destination=cameraPosition()
  const distance=Math.hypot(u-from.u,v-from.v)
  worksPan=null
  if(!reducedDeals.matches&&distance>1) {
    worksPan={from,destination,previous:from,room,time:0,duration:Math.min(.9,.35+distance*.00025)}
    Object.assign(camera,from)
  } else markWorksArrival(room)
  updateUI(true)
}

function markWorksArrival(room) {
  const site=worksId?siteFor(plantAt(state,worksId)):sites[0]
  const flag=worksArrival
  flag.innerHTML=worksId?sampleImage(site.product??site.material,site.product===undefined):sampleImage(state.product,false)
  flag.append(tr(site.name))
  flag.hidden=false
  const half=flag.offsetWidth/2+6
  flag.style.left=Math.max(half,Math.min(camera.width-half,(room.left+room.right)/2))+'px'
  flag.style.top=(room.top+.07*(room.bottom-room.top))+'px'
  clearTimeout(flag.timer)
  flag.timer=setTimeout(()=>flag.hidden=true,1750)
}

function advanceWorksPan(dt) {
  const {from,destination,previous,duration}=worksPan
  if(drag||pinch||keys.size||following||floorPlan||Object.keys(previous).some(k=>camera[k]!==previous[k])) {
    worksPan=null
    return
  }
  const t=Math.min(1,(worksPan.time+=dt)/duration),ease=t*t*(3-2*t)
  for(const k of ['u','v','zoom']) camera[k]=from[k]+(destination[k]-from[k])*ease
  if(t===1) {
    Object.assign(camera,destination)
    markWorksArrival(worksPan.room)
    worksPan=null
  } else worksPan.previous=cameraPosition()
  sceneDirty=true
}
