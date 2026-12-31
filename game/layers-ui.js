'use strict'

// Keep the saved specialist view separate from previews and the planner's private map.
const layerMenu=document.getElementById('layerMenu')
const clearLayer=document.getElementById('clearLayer')
const layerGroups={
  traffic:['Verkehr','Verkehr','ways'],machines:['Maschinen','Wartung','machines'],
  conditions:['Arbeitsbedingungen',airFilters.join('+'),'safe'],utilities:['Versorgung','power','utilities']
}
let layerPreview=null,layerMenuOpen=false
function selectedLayer() {
  return floorPlan&&!floorPlan.visit?floorPlan.layer||'Keine':overlay
}
function visibleLayer() {
  return layerPreview||selectedLayer()
}
function layerEnabled(key,mode=visibleLayer()) {
  return mode===key||mode.includes('+')&&mode.split('+').includes(key)
}
function layerGroup(mode) {
  if(utilityModes.includes(mode)) return 'utilities'
  if(airFilters.some(key=>layerEnabled(key,mode))) return 'conditions'
  if(mode==='Wartung') return 'machines'
  if(mode==='Verkehr') return 'traffic'
}
function layerName(key) {
  return ({Keine:'Übersicht',Wartung:'Maschinen',Abluft:'Smog',exhaust:'Abluft'})[key]||serviceLayers[key]||key
}
function layerHelp(button) {
  const {layer,filter}=button.dataset
  if(button.hasAttribute('data-layer-close')) return actionHelp('close')
  if(button.hasAttribute('data-layer-details')) return actionHelp('panel','overlays')
  if(button.hasAttribute('data-layer-trace')) return actionHelp('traceAir')
  if(layer==='conditions'||layer==='utilities') return actionHelp('layers',layer)
  return actionHelp('overlay',filter||layerGroups[layer]?.[1]||'Keine')
}

// The legend reads the same live counters as the report, including partially treated water.
function layerLegend(s,mode) {
  switch(layerGroup(mode)) {
    case 'traffic': return '→ '+tr('Wagen')+' · ➤ '+tr('Stapler')+' · ! '+tr('Wartezeit')+' '+Math.floor(s.cart.waits*secondsPerDay)+' s'
    case 'machines': return '↑ '+tr('Zustand')+' · ↓ '+tr('Auslastung')+' · ! '+tr('Defekt')
    case 'conditions': {
      const rows=[]
      if(layerEnabled('Hitze',mode)) rows.push(tr('Hitze')+' '+degrees(airPeak(s,1).peak)+' °C')
      if(layerEnabled('Abluft',mode)) rows.push(tr('Smog')+' '+smogPercent(airPeak(s,0).peak)+' %')
      if(layerEnabled('Gefahren',mode)) rows.push('⚠ '+tr('Schutzzaun')+' '+Math.min(3,protection(s))+'/3')
      return rows.join(' · ')
    }
    case 'utilities': return serviceSummary(s,mode)
    default: return tr('Erneut wählen zum Ausblenden.')
  }
}

function installLayerMenu() {
  // Closing a saved view must not discard an open report, map position or construction draft.
  clearLayer.onclick=()=>{
    layerPreview=null
    overlay='Keine'
    sceneDirty=true
    updateUI(true)
  }
  const option=([key,[label,,icon]])=>'<button data-intent="filter" data-layer="'+key+'">'+toolMark(icon)+'<span>'+label+'</span></button>'
  const filters=keys=>keys.map(key=>'<button data-intent="filter" data-filter="'+key+'">'+layerName(key)+'</button>').join('')
  layerMenu.innerHTML='<div class="title">Ansichten<button data-layer-close data-intent="decline" aria-label="Schließen"><span>×</span></button></div>'+
    '<div class="layer-grid">'+Object.entries(layerGroups).map(option).join('')+'</div>'+
    '<div class="layer-grid" data-filters="conditions">'+filters(airFilters)+'</div>'+
    '<div class="layer-grid" data-filters="utilities">'+filters(utilityModes)+'</div>'+
    '<div class="layer-legend"></div><div class="layer-actions">'+
    '<button data-layer-trace data-intent="view" hidden>Leitung prüfen</button>'+
    '<button data-filter="Keine" data-intent="filter">Normalansicht</button>'+
    '<button data-layer-details data-intent="view">Befund &amp; Abhilfe</button></div>'

  // Only actual mouse motion should preview a view. Relayout after a tap can fire mouseover.
  let hovered
  layerMenu.onmousemove=e=>{
    const b=e.target.closest('[data-layer]')
    if(!b||e.sourceCapabilities?.firesTouchEvents||hovered===b) return
    hovered=b
    if(b.getAttribute('aria-pressed')==='true') return
    layerPreview=layerGroups[b.dataset.layer][1]
    sceneDirty=true
  }
  layerMenu.onmouseout=e=>{
    if(!hovered||hovered.contains(e.relatedTarget)) return
    hovered=null
    if(!layerPreview) return
    layerPreview=null
    sceneDirty=true
  }
  layerMenu.addEventListener('inspectover',layerMenu.onmousemove)
  layerMenu.addEventListener('inspectout',layerMenu.onmouseout)
  layerMenu.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||decisionDesk.open) return
    if(b.hasAttribute('data-layer-close')) return toggleLayerMenu()
    if(b.hasAttribute('data-layer-trace')) {
      const target=damagedVent(state)
      if(!target) return updateLayerMenu()
      closeLayerMenu()
      return inspectExhaust(state,target)
    }
    if(b.hasAttribute('data-layer-details')) {
      closeLayerMenu()
      openPanel('overlays')
      return updateUI(true)
    }

    // A group click toggles all its marks. Conditions can be combined in any order.
    const {layer,filter}=b.dataset,current=selectedLayer()
    let next=filter
    if(layer) next=layerGroup(current)===layer?'Keine':layerGroups[layer][1]
    else if(airFilters.includes(filter)) {
      next=airFilters.filter(key=>layerEnabled(key,current)!==(key===filter)).join('+')||'Keine'
    }
    layerPreview=null
    if(floorPlan&&!floorPlan.visit) floorPlan.layer=next==='Keine'?null:next
    else overlay=next
    sceneDirty=true
    updateUI(true)
    if(b.closest('[hidden]')) layerMenu.querySelector('[data-layer=conditions]').focus({preventScroll:true})
  }
}

function closeLayerMenu() {
  resetDialogPosition(layerMenu)
  layerMenuOpen=false
  layerPreview=null
  layerMenu.hidden=true
}
function toggleLayerMenu() {
  if(state.lost||decisionDesk.open) return
  if(!layerMenu.hidden) {
    closeLayerMenu()
    toolButton('overlays').focus({preventScroll:true})
  } else {
    if(!floorPlan&&toolView) leaveTool()
    closeDealMenu()
    layerMenuOpen=true
  }
  sceneDirty=true
  updateUI(true)
  if(!layerMenu.hidden) {
    const active=layerMenu.querySelector('[data-layer][aria-pressed=true]')||layerMenu.querySelector('[data-layer]')
    active.focus({preventScroll:true})
  }
}
function layerKeys(e) {
  if(e.code==='Space'&&e.target.closest('#layerMenu,[data-tool=overlays]')) return true
  if(layerMenu.hidden||e.key!=='Escape'||e.repeat) return false
  toggleLayerMenu()
  return true
}

// Suspend the chooser during a diagnosis. Closing the diagnosis restores the same view and desktop.
function updateLayerMenu() {
  const b=toolButton('overlays')
  const mode=selectedLayer(),group=layerGroup(mode)
  const diagnosis=panels.lastElementChild?.id==='win-constraints'
  const hidden=!layerMenuOpen||!!state.lost||diagnosis||!!toolView&&!floorPlan
  const visible=!hidden

  // Keep the active filter identifiable after a reload, even with its chooser closed.
  const hideFilter=visible||!group||!!toolView||!!floorPlan||!!state.lost||!!flowFrame
  if(clearLayer.hidden!==hideFilter) clearLayer.hidden=hideFilter
  if(!clearLayer.hidden&&clearLayer.key!==mode+language) {
    clearLayer.key=mode+language
    const title=mode.split('+').map(key=>tr(layerName(key))).join(' + ')
    setLabel(clearLayer,title+' ×')
    clearLayer.setAttribute('aria-label',title+' · '+tr('Normalansicht'))
  }
  if(layerMenu.hidden!==hidden) layerMenu.hidden=hidden
  b.classList.toggle('active',visible||!!group&&!toolView&&!diagnosis)
  if(b.getAttribute('aria-expanded')!==String(visible)) b.setAttribute('aria-expanded',visible)
  if(!visible) {
    layerPreview=null
    return
  }

  // Keep the focused switch in place while the simulation updates the readings.
  const key=[mode,language,!!floorPlan].join('/')
  if(layerMenu.lastKey!==key) {
    layerMenu.lastKey=key
    translateTree(layerMenu,true)
    const condition=layerMenu.querySelector('[data-layer=conditions] span').firstChild
    if(language==='de') condition.data='Arbeits\u00adbedingungen'
    for(const row of layerMenu.querySelectorAll('[data-filters]')) row.hidden=row.dataset.filters!==group
    for(const button of layerMenu.querySelectorAll('[data-layer],[data-filter]')) {
      const {layer,filter}=button.dataset
      button.setAttribute('aria-pressed',String(layer?layer===group:layerEnabled(filter,mode)))
    }
    layerMenu.querySelector('[data-layer-details]').hidden=!!floorPlan
  }
  const trace=layerMenu.querySelector('[data-layer-trace]')
  const showTrace=!floorPlan&&!state.remodel&&(mode==='exhaust'||layerEnabled('Abluft',mode))&&damagedVent(state)
  trace.hidden=!showTrace
  setLabel(layerMenu.querySelector('.layer-legend'),layerLegend(worksite(),mode))
}
