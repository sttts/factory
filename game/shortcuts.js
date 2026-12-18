'use strict'

// Store a star on the actual asset. Neither a sale nor an array reordering can retarget it.
const shortcutPanels=['production','order','product','market','storage','crew','shift','pay','hire','guide','overlays',
  'build','region','fleet','account','cash','stats','lab','patents','catalog','audit','parts','safety']
let heldWindow=0
function objectWindow(o) {
  const wins=[...panels.querySelectorAll('.object')]
  const current=wins.find(win=>win.id==='win-object')
  if(current?.objectTarget===o) return current
  const match=wins.find(win=>win.objectTarget===o)
  if(current&&(current.pinned||current.preserve)) current.id='held-object-'+(++heldWindow)
  else if(current&&match) current.remove()
  if(match) match.id='win-object'
  return match||document.getElementById('win-object')
}
function bookmarkTarget(s,win) {
  if(win.proposal) return
  const id=win.dataset.kind
  if(id==='plant') return plantAt(s,siteIndex)
  if(shortcutPanels.includes(id)) return id
  const o=inspectedMachine(s,win)
  if(o&&!o.removed) return o
}
function isFavorite(s,target) {
  return typeof target==='string'?!!s.quickPanels?.includes(target):!!target?.favorite
}
function toggleFavorite(s,target) {
  if(typeof target==='string') {
    const list=s.quickPanels??=[]
    if(list.includes(target)) list.splice(list.indexOf(target),1)
    else list.push(target)
  } else if(target.favorite) delete target.favorite
  else target.favorite=true
}

// Keep the same controls and event handlers when a narrow title needs a single menu key.
function fitWindowOptions(win,compact) {
  const title=win.querySelector('.title')
  const old=title.querySelector('.window-options')
  if(!compact) {
    if(old) old.replaceWith(...old.lastElementChild.children)
    return
  }
  if(old) return
  const group=document.createElement('div')
  group.className='window-options'
  group.innerHTML='<button type="button" data-action="windowOptions" aria-label="Fensteroptionen" aria-expanded="false">⋯</button><div class="window-keys"></div>'
  const toggle=group.firstElementChild,tools=group.lastElementChild
  tools.id=win.id+'-keys'
  toggle.setAttribute('aria-controls',tools.id)
  toggle.dataset.intent=dialogIntent(toggle,win.dataset.kind)
  translateTree(toggle,true)
  title.insertBefore(group,title.querySelector('[data-action=close]'))
  tools.append(...title.querySelectorAll('[data-hint=recall],[data-action=readingSize],.bookmark'))

  // Return keyboard focus before hiding a control. The original handler still performs the action.
  const close=()=>{
    if(toggle.getAttribute('aria-expanded')!=='true') return
    toggle.setAttribute('aria-expanded','false')
    if(tools.contains(document.activeElement)) toggle.focus({preventScroll:true})
  }
  toggle.onclick=e=>{
    e.stopPropagation()
    if(toggle.getAttribute('aria-expanded')==='true') return close()
    toggle.setAttribute('aria-expanded','true')
    toggle.focus({preventScroll:true})
  }
  tools.addEventListener('click',close,true)
  group.onfocusout=e=>{
    if(e.relatedTarget&&!group.contains(e.relatedTarget)) close()
  }
  group.onkeydown=e=>{
    if(e.code==='Space') e.stopPropagation()
    if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true') {
      e.stopPropagation()
      close()
    }
  }
}

// Refresh the controls even when a window is reused for a different object or neighbour.
function updateWindowControls(s,win) {
  const target=bookmarkTarget(s,win)
  const station=target&&inspectedMachine(s,win)
  const title=win.querySelector('.title')
  const sync=(command,visible,label,glyph,pressed)=>{
    let b=title.querySelector('[data-action="'+command+'"]')
    if(!visible) return b?.remove()
    if(!b) {
      b=document.createElement('button')
      b.dataset.action=command
      b.className='bookmark'
      b.innerHTML=glyph
      const menu=title.querySelector('.window-keys')
      if(menu) menu.append(b)
      else title.insertBefore(b,title.querySelector('[data-action=close]'))
    }
    const active=String(!!pressed)
    if(b.getAttribute('aria-pressed')!==active) b.setAttribute('aria-pressed',active)
    if(b.getAttribute('aria-label')!==tr(label)) b.setAttribute('aria-label',tr(label))
  }
  sync('stationPin',station,'Anheften','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 3h10v2h-1v6l3 3v1H5v-1l3-3V5H7zM12 15v7" fill="#e65438" stroke="currentColor" stroke-width="1.7"/></svg>',win.pinned)
  sync('panelStar',target,'Schnellzugriff','★',isFavorite(s,target))
}

function shortcutList(s) {
  const items=[]
  for(const key of s.quickPanels||[]) if(shortcutPanels.includes(key)) items.push([key,key==='build'?'Bauen':titles[key]])
  for(const o of [...s.presses,s.cart,...mainTables(s),...s.objects]) {
    if(!o.favorite||o.removed||o.type&&!departments[o.type]&&!['press','bench'].includes(o.type)) continue
    const location=o===s.cart?'':' · '+(o.x+1)+' / '+(o.y+1)
    items.push([o,stationData(s,o).name+location])
  }
  for(const p of allPlants(s)) if(p.favorite) items.push([p,siteFor(p).name])
  return items
}
function shortcutsPanel(s,win) {
  const items=shortcutList(s)
  if(win) win.bookmarks=items
  const body=items.map(([,label],i)=>'<div class="shortcut">'+
    button(label,'jumpFavorite:'+i)+button('−','unstar:'+i)+'</div>').join('')
  return body+paragraph('Mit dem Stern am Fenster merkst du dir Maschinen, Werke und Menüs.')+
    group(link('Materialfluss','production'),link('Werkskarte','region'),link('Auftragsbuch','order'))
}

// Draw once when the list changes. Use the same portraits and public samples as the destination windows.
function drawShortcutIcons(content,s) {
  const tools={production:'machines',storage:'cargo',build:'plan',safety:'safe',parts:'machines'}
  const bookmarks=content.closest('.window').bookmarks
  const plants=allPlants(s)
  for(const btn of content.querySelectorAll('[data-action^="jumpFavorite:"],[data-action^="panel:"]')) {
    const [command,id]=btn.dataset.action.split(':')
    const target=command==='panel'?id:bookmarks[id][0]
    if(command==='jumpFavorite') btn.nextElementSibling.setAttribute('aria-label',actionHelp('unstar')+' '+tr(btn.textContent))
    if(typeof target==='string') {
      const icon=tools[target]||target
      if(toolIcons.some(([key])=>key===icon)) btn.insertAdjacentHTML('afterbegin',toolMark(icon))
      else btn.prepend(target==='guide'?$('#guide svg').cloneNode(true):panelIcon(target==='cash'?'clock':target))
    } else if(plants.includes(target)) {
      const site=siteFor(target)
      btn.insertAdjacentHTML('afterbegin',sampleImage(site.product??site.material,site.product===undefined))
    } else {
      const canvas=document.createElement('canvas')
      stationPortrait(canvas,s,target)
      btn.prepend(canvas)
    }
    btn.firstElementChild.setAttribute('aria-hidden','true')
  }
}

function shortcutAction(s,win,command,arg) {
  if(command==='stationPin') {
    win.pinned=!win.pinned
    panels.layoutKey=null
    return true
  }
  if(command==='panelStar') {
    const target=bookmarkTarget(s,win)
    if(target) toggleFavorite(s,target)
    return true
  }
  if(command==='switchWindow') {
    const target=document.getElementById(arg)
    if(target?.parentElement===panels) panels.append(target)
    return true
  }
  if(!['jumpFavorite','unstar'].includes(command)) return false
  const target=win.bookmarks?.[+arg]?.[0]
  if(!target||!isFavorite(s,target)) return true
  if(command==='unstar') toggleFavorite(s,target)
  else if(target==='build') openTool('plan')
  else if(typeof target==='string') openPanel(target,target==='market'?'overview':undefined)
  else if(allPlants(s).includes(target)) {
    showSite(target.id)
    visitSite(target.id)
  } else openStation(s,target)
  return true
}
