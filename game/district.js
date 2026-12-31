'use strict'

// The illustrated catalogue also supplies window and shortcut art outside the five permanent tools.
const toolList=[['plan','Bauen'],['constraints','Engpässe'],['overlays','Ansichten'],['region','Umgebung']]
const toolIcons=[
  ['plan','Bauen','<g transform="translate(24 21) rotate(40)"><path fill="#b66934" d="M-3-7H3L4 18Q4 21 1 21H-1Q-4 21-4 18Z"/><path stroke="#f8be74" d="M-1 0L-1.6 17"/><path fill="#879ca8" d="M-10-13H5Q14-13 18-3L9-6H6L4-3H-4L-6-6H-10Z"/><path fill="#c6d6d9" d="M-14-14H-9V-4H-14Z"/><path stroke="#e1edef" d="M-6-11H5"/></g>'],
  ['machines','Maschinen','<circle fill="#f5b22d" cx="34" cy="13" r="10"/><path d="M6 28L33 26L44 32L19 38L6 35Z" fill="#4c9567"/><path fill="#4b9e77" d="M8 32V10Q8 4 14 4H31Q35 4 35 9V16H20V25H34V32Z"/><path fill="#bbc9c1" d="M23 16H31V21H23ZM20 25H36V29H20Z"/><circle cx="14" cy="11" r="3" fill="#ffdb72"/>'],
  ['cargo','Logistik','<path fill="#ffc141" d="M5 26H35V32H5ZM7 26V9H23L28 26Z"/><path fill="#b3dfec" d="M12 13H20L24 23H12Z"/><path fill="#748a98" d="M30 30V5H33V27H46V30Z"/><path fill="#d78b4b" d="M34 15H45V27H34Z"/><path d="M35 16L44 26M44 16L35 26"/><circle fill="#445267" cx="11" cy="31" r="5"/><circle fill="#445267" cx="27" cy="31" r="5"/>'],
  ['ways','Wege','<path d="M2 27L23 14L15 10L27 3L46 13L13 35Z" fill="#858694"/><path fill="none" stroke="#fff1ba" stroke-width="2.7" stroke-dasharray="6 4" d="M8 31L34 14L21 7"/><path fill="#fcbd32" d="M34 22L39 35H29Z"/><path d="M27 36H42M32 30H36"/>'],
  ['constraints','Engpässe','<path fill="#d6812c" d="M22 4Q24 1 27 5L46 33Q48 38 42 38H6Q1 38 3 33Z"/><path fill="#ffda59" d="M22 3Q24 0 26 3L45 32Q47 35 42 35H5Q1 35 3 32Z"/><path fill="none" stroke="#fff4b6" stroke-width="2.5" d="M8 30L23 7"/><path fill="#46281c" d="M21 13Q24 10 27 13L26 23H22Z"/><circle fill="#45281a" cx="24" cy="29" r="2"/>'],
  ['overlays','Ansichten','<path fill="#75b991" d="M2 25L24 15L46 25L24 37Z"/><path fill="#e7ae4c" d="M2 18L24 8L46 18L24 30Z"/><path fill="#9cd8d7" d="M2 12L24 2L46 12L24 24Z"/><path d="M13 13L20 9L27 14L36 10" fill="none" stroke-width="3"/>'],
  ['hall','Halle','<path fill="#ed9655" d="M4 14L18 6L43 14V30L29 37L4 26Z"/><path fill="#904b37" d="M29 36V19L44 11V29Z"/><path fill="#8caeb7" d="M2 12L17 3L45 11L29 21Z"/><path d="M10 11L21 5M17 14L28 7M24 17L35 10"/><path fill="#4a888e" d="M11 30V19L21 23V34Z"/>'],
  ['safe','Schutz','<path fill="#ffc33a" d="M4 25Q4 7 22 6Q41 6 41 25L46 28Q33 40 4 32L2 29Z"/><path fill="#ffe997" d="M16 20L17 5Q21 2 26 5L27 19"/><path d="M5 26Q24 31 41 25" fill="none"/><path d="M11 13L13 21M34 13L32 21"/>'],
  ['utilities','Versorgung','<path fill="#79bdc7" d="M37 9Q29 19 29 24A8 8 0 0 0 45 24Q45 20 37 9Z"/><path fill="none" stroke="#f3ffff" d="M33 22Q31 26 35 28"/><path fill="#ffce3c" d="M18 3H31L21 16H28L9 37L15 22H5Z"/><path stroke="#fff1a4" d="M19 6H25L19 13"/>'],
  ['yard','Außenanlagen','<path fill="#a5ce64" d="M2 32L16 25L45 30L30 39Z"/><path fill="#8c5933" d="M16 32L18 14L21 32Z"/><path fill="#63af66" d="M10 23Q2 20 7 11Q10 1 18 2Q28 1 29 12Q34 25 21 24L18 18L15 24Z"/><path stroke="#afd982" stroke-width="3" fill="none" d="M11 12Q11 7 17 6"/><path fill="#eba955" d="M25 29L33 24L44 28L37 33Z"/><path d="M28 30V34M37 33V37M43 29V32"/>'],
  ['fleet','Fuhrpark','<path fill="#e68042" d="M2 8H28V28H2Z"/><path fill="#e1533e" d="M28 13H38L45 22V31H28Z"/><path fill="#a5d6e5" d="M32 16H37L41 22H32Z"/><path fill="#556272" d="M2 28H28V32H2Z"/><circle fill="#678190" cx="11" cy="31" r="5"/><circle fill="#678190" cx="36" cy="31" r="5"/><path d="M8 10V26M22 10V26"/>'],
  ['region','Werke','<path fill="#82c98c" d="M3 9L17 4L31 9L45 4V31L31 36L17 31L3 36Z"/><path fill="none" d="M17 5V31M31 10V35"/><path fill="#fff3cd" d="M4 23L19 15L33 23L44 14V19L32 29L19 21L4 29Z"/><path fill="#ed6044" d="M22 11A8 8 0 1 1 38 11Q38 16 30 25Q22 16 22 11Z"/><circle fill="#fff2b0" cx="30" cy="11" r="3"/>'],
  ['district','Bauland','<path fill="#92c85c" d="M2 25L22 13L46 25L24 37Z"/><path fill="#c38748" d="M22 30V6H26V30Z"/><path fill="#f3ae47" d="M7 6H42V21H7Z"/><path d="M10 9H39V18H10Z" fill="#ffefb9"/><path d="M15 13H21M25 13H34"/>']
]
// The seven categories are also the source of the all-parts matrix.
const categoryLabels={machines:'Maschinen',cargo:'Lager & Logistik',hall:'Gebäude',ways:'Wege',safe:'Sicherheit',utilities:'Versorgung',yard:'Außenanlagen'}
const toolGroups={
  machines:['press','bench',...finishTypes,...Object.keys(departments),'control'],
  cargo:['store','buffer','conveyor','dock','crane','spares'],
  hall:['hall','wall','pane','door','gate'],
  ways:['path','road'],
  safe:['fence',...rescueGear],
  utilities:['transformer','gen','well','treatment','fan','duct','stack','filter'],
  yard:['tree','seat']
}
function toolMark(key) {
  return '<svg viewBox="0 0 48 40" aria-hidden="true" fill="#ffeab9" stroke="#172c3f" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">'+toolIcons.find(i=>i[0]===key)[2]+'</svg>'
}

const areaTitles={staffing:'Personaleinsatz',staffScope:'Personaleinsatz',staffTransfer:'Werk wechseln',lineOrder:'Linie wechseln',groupDesk:'Konzernübersicht',management:'Geschäftsführung',invest:'Investitionsvergleich',land:'Industriegrundstücke',component:'Bauteile',water:'Hafen & Umwelt',rail:'Gleisanschluss',catalog:'Produktkatalog',region:'Umgebung',plant:'Betriebsbesuch',fleet:'Werksverkehr',garage:'Fuhrpark',vehicle:'Fahrzeug',vehicleShop:'Fahrzeug kaufen',routeEdit:'Strecke',tender:'Ausschreibungen',parts:'Vorfertigung'}
Object.assign(titles,areaTitles)
let siteIndex=1,siteTool=-1,offerValue=0,fromSite=1,toSite=0,shippingMaterial=0,vehicleIndex=0
function isNetworkPanel(id) {return Object.hasOwn(areaTitles,id)}
function networkPanel(id,s,win) {
  if(id==='groupDesk') return groupPanel(s,win?.groupPage)
  if(id==='land') return landPanel(s)
  if(id==='management') return managementPanel(s,win)
  if(id==='staffing') return shiftRoster(s,win)
  if(id==='staffScope'||id==='staffTransfer') return staffEditor(s,win)
  if(id==='lineOrder') return lineReservation(s,win)
  if(id==='invest') return investmentPanel(s)
  if(id==='component') return componentPanel(s)
  if(id==='rail') return railPanel(s)
  if(id==='water') return waterPanel(s)
  if(id==='catalog') return catalogPanel(s,win?.catalog)
  if(id==='region') return regionPanel(s,win?.atlasTab)
  if(id==='plant') return plantPanel(s,plantAt(s,siteIndex))
  if(id==='fleet') return fleetPanel(s,win)
  if(id==='garage') return garagePanel(s)
  if(id==='vehicle') return vehiclePanel(s,win)
  if(id==='vehicleShop') return vehicleShop(s,win)
  if(id==='routeEdit') return routeEditor(s,win)
  if(id==='parts') return partsPanel(s,win)
  return tenderPanel(s)
}

// The map and the active tool form one dialog. Keep panning, zoom and tool switching inside it.
let toolView=null
function toolModal(button) {
  const area=world.parentElement

  // Keep the live map pausable without reopening the other business windows.
  const fleet=!!button&&toolView?.key==='fleet'
  const watch=fleet
  clearFleetCue()
  document.body.classList.toggle('fleet-map',fleet)
  document.querySelector('header').inert=!!button&&!watch
  for(const el of document.querySelectorAll('header > :not(.speeds,#calendar)')) el.inert=watch
  for(const el of document.querySelectorAll('footer,#notifications,#nextNotice')) el.inert=!!button
  if(!button) {
    for(const attr of ['role','aria-modal','aria-label']) area.removeAttribute(attr)
    return
  }
  area.setAttribute('role','dialog')
  area.setAttribute('aria-modal',String(!watch))
  area.setAttribute('aria-label',button.getAttribute('aria-label'))
}

// The fleet window is also available on the ordinary desk. Only the map locks navigation.
const fleetCue=document.createElement('output')
fleetCue.id='fleetCue'
function clearFleetCue() {
  if(!fleetCue.isConnected) return
  clearTimeout(fleetCue.timer)
  fleetCue.key.classList.remove('fleet-exit')
  fleetCue.key=null
  fleetCue.remove()
}

function fleetMapPress(e) {
  clearFleetCue()
  if(toolView?.key!=='fleet'||!e.isPrimary||e.button!==0) return

  // Inert controls retarget presses to the header, body or map. Preserve gaps between notices.
  const blocked=e.target.matches('header')||e.target===document.body&&e.clientY>=$('body > footer').getBoundingClientRect().top||
    e.target===world&&noticeCoversMap(e)
  if(!blocked) return

  // Giving the canvas focus here would select the first machine for keyboard inspection.
  e.preventDefault()

  // A detail window may hide the map's own close button. Point at the visible exit.
  const win=panels.lastElementChild,key=win?.querySelector('.title [data-action=close]')
  if(!key?.offsetWidth) return
  fleetCue.key=key
  fleetCue.textContent=tr('Erst {0} schließen.').replace('{0}',()=>win.querySelector('.title span').textContent)
  document.body.append(fleetCue)
  const r=key.getBoundingClientRect(),center=r.left+r.width/2
  const x=hintClamp(r.right+6-fleetCue.offsetWidth,5,innerWidth-fleetCue.offsetWidth-5)
  const y=r.top-fleetCue.offsetHeight-12
  fleetCue.classList.toggle('below',y<5)
  fleetCue.style.left=x+'px'
  fleetCue.style.top=(y<5?r.bottom+12:y)+'px'
  fleetCue.style.setProperty('--arrow-x',center-x-fleetCue.clientLeft+'px')
  key.classList.add('fleet-exit')
  fleetCue.timer=setTimeout(clearFleetCue,3200)
}

// Only an explicit navigation action (such as visiting a plant) keeps the new destination.
function leaveTool(restore=true) {
  if(!toolView) return
  const {before,layer,tracking,windows,button,catalogId:savedProduct}=toolView
  toolView.lit?.classList.remove('lit')
  toolView=restore?toolView.parent:null
  toolModal(toolView?.button)
  overlay=layer
  if(restore) {
    if(savedProduct!=null) catalogId=savedProduct
    panels.replaceChildren(...windows)
    Object.assign(camera,before)
    following=tracking
    projectCamera()
    button.focus({preventScroll:true})
  }
  panels.layoutKey=null
  sceneDirty=true
}

function toolButton(key) {
  if(key==='fleet') return $('#desk-production')
  const parent=key==='land'||key==='district'?'region':toolGroups[key]?'plan':key
  return $('#tools [data-tool="'+parent+'"]')
}
function openTool(key) {
  if(key==='overlays') return toggleLayerMenu()
  if(toolGroups[key]) {
    if(!floorPlan) openTool('plan')
    if(floorPlan) showCategory(key)
    return
  }
  if(state.lost||floorPlan||decisionDesk.open||key==='plan'&&state.remodel) return
  if(key==='constraints') {
    const current=panels.lastElementChild
    if(current?.id==='win-constraints') return act(current,'close')
    const fault=productionDiagnosis(state).ranked.find(r=>r.level==='fault')
    if(fault||state.problemFollowup) return showProblem(null,fault?[...fault.lines][0]:state.problemFollowup.line||0)
    return openPanel(key)
  }
  closeDealMenu()
  clearPlanTool()

  // A plan may temporarily borrow the map from the land office or a route register.
  const parent=key==='plan'?toolView:null
  if(!parent) leaveTool()
  updateTools()
  const windows=[...panels.children]
  const button=toolButton(key)

  // Park tracking with its source window before leaving the machine close-up.
  toolView={key,button,parent,windows,layer:overlay,tracking:following}
  if(windows.some(win=>win.catalog)) toolView.catalogId=catalogId
  panels.replaceChildren()
  panels.layoutKey=null
  following=null
  frameMachine(state)
  toolView.before=cameraPosition()
  overlay='Keine'
  toolModal(button)
  if(key==='plan') return initPlan()

  openPanel(key)
  updateUI(true)
  const dialog=$('#win-'+key)
  frameTool(dialog)
  dialog.querySelector('[data-action=close]').focus({preventScroll:true})
}

// Fit the map into the space beside the dialog, or above it on a phone.
function frameTool(dialog) {
  const {key}=toolView
  const room=flowRoom(dialog)
  const {left,right,top,bottom}=room
  let frame=[0,204,1200,820,1.14]
  if(key==='district') frame=[110,-18,1840,730,.95]
  if(key==='region'||key==='fleet') frame=[-140,318,2380,1280,.49]
  if(key==='land') frame=selectedLot?[...iso(...plantPoint(selectedLot)),920,600,1.18]:[1675,2080,3560,2160,.48]
  const [u,v,w,h,limit]=frame
  const zoom=Math.max(.32,Math.min(limit,(right-left)/w/baseScale(),(bottom-top)/h/baseScale()))
  focusInRoom(room,u,v,zoom)
  projectCamera()
  toolView.framed=cameraPosition()
}

function installTools() {
  const toolbar=$('#tools')
  document.addEventListener('pointerdown',fleetMapPress,true)
  document.addEventListener('keydown',clearFleetCue,true)

  // Repaint even when paused, but only when crossing a register row boundary.
  for(const event of ['pointerover','pointerout']) world.parentElement.addEventListener(event,e=>{
    if(!toolView||building||e.pointerType==='touch') return
    const row=e.target.closest('[data-map]')
    if(!row||row.contains(e.relatedTarget)) return
    toolView.hoverRow=event==='pointerover'?row:null
    updateMapHover()
  })
  window.addEventListener('resize',()=>{
    if(!toolView||floorPlan) return
    clearFleetCue()
    const dialog=$('#win-'+toolView.key)
    if(dialog) frameTool(dialog)
  })
  toolbar.innerHTML=toolList.map(([key,label])=>{
    const attrs=key==='plan'?'id="planToggle" aria-controls="planner catalogue"':
      key==='overlays'?'aria-controls="layerMenu"':'aria-haspopup="dialog"'
    return '<button type="button" data-tool="'+key+'" '+attrs+' aria-label="'+label+'">'+toolMark(key)+'<span>'+label+'</span></button>'
  }).join('')

  // A live bid has a separate focusable target. The map button always opens the surroundings.
  toolbar.insertAdjacentHTML('beforeend','<button id="auctionShortcut" data-panel="land" aria-label="Bauland" hidden>⚑</button>')
  installLayerMenu()
  toolbar.onclick=e=>{
    if(e.target.closest('#auctionShortcut')) {
      e.stopPropagation()
      if(!state.network.auction) return
      selectedLot=state.network.auction.id
      return floorPlan?switchPlannerTool('land'):openTool('land')
    }
    const key=e.target.closest('button')?.dataset.tool
    if(!key) return
    if(key==='overlays') return toggleLayerMenu()
    if(floorPlan) return switchPlannerTool(key)
    openTool(key)
  }
}

function updateTools() {
  if(toolView&&!floorPlan&&(state.lost||!$('#win-'+toolView.key))) leaveTool(false)
  if(!building) project=null
  planBoard()
  buildInstructions()
  $('#buildActions').hidden=!building
  const turn=$('#turnPiece'),target=floorPlan?.target
  turn.hidden=!canRotate()
  if(isWallPanel(target?.type||building)) turn.dataset.edge=worksite().rot||0
  else delete turn.dataset.edge
  const key=floorPlan?'plan':panels.lastElementChild?.id==='win-constraints'?'constraints':toolView?.button.dataset.tool
  const current=toolButton(key)
  const bid=$('#auctionShortcut')
  updateLayerMenu()
  const auction=state.network.auction
  const hidden=!auction
  if(bid.hidden!==hidden) bid.hidden=hidden
  if(!bid.hidden) {
    const title=tr('Auktion fortsetzen')+' · '+addresses[auction.id].town
    if(bid.getAttribute('aria-label')!==title) bid.setAttribute('aria-label',title)
  }
  for(const b of document.querySelectorAll('#tools [data-tool]')) {
    if(b.dataset.tool==='overlays') continue
    b.classList.toggle('active',b===current)
    const expanded=String(b.dataset.tool==='plan'?!!floorPlan:b===current&&!building)
    if(b.getAttribute('aria-expanded')!==expanded) b.setAttribute('aria-expanded',expanded)
  }
}

let following=null
function showDistrict(land=false,win) {
  if(win) return focusLocation(win,-140,318,.49,2380,1280)
  following=null
  const base=baseScale()
  const zoom=Math.max(.32,Math.min(land?.78:.49,(camera.width-480)/(base*(land?2180:2380))))
  focusMap(land?150:-140,land?-35:318,zoom)
}
function showSite(id,win) {
  following=null
  const p=plantAt(state,id)
  if(p||sites[id]?.product!==undefined) return frameWorks(id,p?siteFor(p):incomingSite(state,id)||sites[id],win)
  const [x,y]=addresses[id].frontage||addresses[id].gate
  const [u,v]=!sites[id]?iso(x,y+5.5):id===9?iso(x,y+3.5):id>=4?iso(x,y-4):id?iso(x-1,y-2):[0,204]
  if(win) focusLocation(win,u,v-(id?80:0),id?1.18:1)
  else focusMap(u,v-(id?80:0),id?1.18:1,!!id)
}
function visitSite(id,index=-1,slot=null) {
  const p=plantAt(state,id)
  if(!p) return
  if(slot===null) meetMaker(state,p)
  delete p.handover
  siteIndex=id
  diplomacyId=0
  const visible=canSeeWorks(state,p)
  privateTalk=slot!==null&&(visible||gateSlots(state,p).includes(slot))?{p,slot}:null
  siteTool=visible?index:-1
  offerValue=p.offer?null:p.counter||remainingPrice(p)
  openPanel('plant')
}

function pointedParcel(id) {
  return id?.startsWith('parcel:')?Number(id.slice(7)):plotAt(...tileUnderPointer())
}

// The original machines and storeroom predate the build catalogue.
function paletteType(o) {
  return o.type==='shed'?'store':o.type||'press'
}

function mapTarget(view,hit) {
  const id=hit?.id
  if(view.key==='district') {
    const index=pointedParcel(id)
    return index<0?null:index
  }
  if(view.key==='plan'&&floorPlan&&!floorPlan.visit) {
    const o=blueprintPick()
    return o&&buildables[paletteType(o)]?o:null
  }
  if(view.key==='fleet') {
    if(hit?.trip) return 'trip:'+state.network.trips.indexOf(hit.trip)
    const [x,y]=unproject(...screenToMap(pointer.x,pointer.y))
    const [gx,gy]=addresses[0].gate
    if(Math.abs(x-gx)<1&&Math.abs(y-gy)<1) return 0
  }
  if(/^(site|insider|lot|construction):/.test(id)) {
    const index=Number(id.split(':')[1])
    if(view.key!=='land'||!sites[index]) return index
  }
  return null
}

// Match the map and its register without changing the selection or moving the scroll bar.
function updateMapHover() {
  const view=toolView
  const row=view.hoverRow?.isConnected?view.hoverRow:null
  let target=null
  if(row) target=row.dataset.map
  else if(pointer.x>=0&&!pointer.touch&&!drag) target=mapTarget(view,pointer.over)
  const item=target&&typeof target==='object'?target:null
  const id=item?paletteType(item):/^\d+$/.test(target)?Number(target):target
  if(view.hover===id&&view.item===item&&(!view.lit||view.lit.isConnected)&&(!row||row===view.lit)) return
  const panel=view.key==='plan'?$('#catalogue'):$('#win-'+view.key)
  view.lit?.classList.remove('lit')
  const selector='[data-map="'+id+'"]'
  view.lit=row
  if(!row&&id!=null&&panel) {
    // At a gate, prefer its selected endpoint over the button that would reverse the route.
    if(view.key==='fleet') view.lit=panel.querySelector(selector+':disabled')
    view.lit??=panel.querySelector(selector)
  }
  view.lit?.classList.add('lit')
  view.item=item
  view.hover=id
  sceneDirty=true
}

function regionClick(id) {
  // Only the open plot register turns ordinary ground into selectable parcels.
  const parcel=toolView?.key==='district'?pointedParcel(id):-1
  if(parcel>=0) {
    toolView.parcel=parcel
    updateUI(true)
    $('#win-district .lot.chosen')?.scrollIntoView({block:'nearest'})
    return true
  }
  if(panels.lastElementChild?.id==='win-constraints') return !/^(press[01]|table[01]|cart|order|storage|obj:\d+|worker:\d+)$/.test(id)

  // The regional register also links to the town hall and its two public sites.
  if(toolView?.key==='region'&&id==='mayor') return false
  if(toolView&&!['region','fleet','land'].includes(toolView.key)) return true
  if(id==='fleet'&&pointer.over?.trip) {
    openPanel('vehicle',pointer.over.trip.vehicle)
    return true
  }
  if(id?.startsWith('lot:')) {
    showLot(+id.split(':')[1])
    return true
  }
  if(toolView?.key==='land') return true
  if(id?.startsWith('insider:')) {
    const [,site,slot]=id.split(':')
    visitSite(+site,-1,+slot)
    return true
  }
  if(id?.startsWith('construction:')) {
    const site=incomingSite(state,+id.split(':')[1])
    if(site) showCatalog(site.product)
    return true
  }
  if(id?.startsWith('site:')) {
    const [,site,tool=-1]=id.split(':')
    if(toolView?.key==='region') toolView.chosen=+site
    visitSite(+site,+tool)
    return true
  }
  return !!toolView
}

function districtPanel(s) {
  const available=plots.map(([x,y,w,h],i)=>{
    const mine=s.parcels.includes(i),access=bordersWorks(s,i)
    const chosen=toolView?.parcel===i?' chosen':''
    return '<div data-map="'+i+'" class="lot '+(mine?'mine':'')+chosen+'"><b>B '+(i+1)+'</b><small>'+w+' × '+h+' Felder</small>'+
      (mine?button(plotIssue(s,i)||'Verkaufen · '+mark(Math.floor(.85*s.parcelCost[i])),'sellPlot:'+i,!!plotIssue(s,i)):
        button(access?'Kaufen · '+mark(plotPrice(s)):'Kein Anschluss','land:'+i,!access||s.money<plotPrice(s)))+'</div>'
  })
  return landLink(s)+row('Eigene Flurstücke',s.plots+' von '+plots.length)+
    paragraph('Das Bauamt verkauft angrenzende Wiesen. Die Maulwürfe ziehen auf eigene Kosten um.')+
    group(button('Auf der Karte kaufen','mapLots'),button('Hallenboden ziehen','construct:hall'))+
    '<div class="lots">'+available.join('')+'</div>'+group(link('Hausbank','bank'),link('Nachbarwerke','region'))
}

function industryIndex(factor) {
  return row('Branchenindex',Math.round(factor*100)+' / 100')
}

// Use the same smoothed operating return for the share certificate and the objects at the gate.
function returnLabel(s,p) {
  const rate=plantYield(s,p)
  return '<span class="'+(rate<0?'loss':'gain')+'">'+Math.round(rate)+' %</span>'
}
function stakePanel(s,p) {
  const held=holding(p),{car,gift,grade,rank}=plantStatus(s,p)
  const garage=[directorBadge(car,directorEra(s)).name,...sportsCollection(s,rank).map(c=>c.name)]
  const target=p.owned?100:51
  const choices=[1,10,25].filter(n=>n+held<target)
  if(held<target) choices.push(target-held)
  const trades=choices.map(points=>{
    const price=stakeValue(p,points)
    return button((points+held===target?'→ '+target:'+'+points)+' %'+
      '<small>'+unitMark(price)+'</small><small>'+unitMark(s.money-price)+' · Kasse</small>','shares:'+points,s.money<price||p.offer)
  })
  const sale=held&&!p.owned?button('Verkaufen · '+unitMark(stakeValue(p,held)),'shares:'+(-held),!!p.offer):''
  const note=p.owned?'Mehrheit bleibt gebunden. Die übrigen Eigentümer erhalten ihren Gewinnanteil.':
    'Die Hälfte des Gewinns wird ausgeschüttet. Ab 51 % übernimmst du das Werk dauerhaft.'
  return '<section class="share-sheet"><div class="share-head"><b>Beteiligung</b><strong>'+held+' %</strong></div>'+
    '<div class="stake-track"><i style="width:'+held+'%"></i></div>'+
    industryIndex(plantOutlook(s,p))+
    row('Betriebsrendite p. a.',returnLabel(s,p))+row(p.profit==null?'Monatsprognose':'Monatsergebnis',unitMark(p.profit??outsideResult(s,p)))+
    (held&&held<100?row(p.owned?'Gewinnanteil Dritter':'Dividende',unitMark(p.dividend||0)):'')+
    '<div class="insignia">'+[...garage,fences[grade],gift?.name].filter(Boolean).join(' · ')+'</div>'+
    (!p.owned&&!p.offer?takeoverReserve(forecastCash(s).next-stakeValue(p,51-held)):'')+
    (trades.length?'<div class="trade-title">Anteile kaufen</div><div class="share-orders">'+trades.join('')+'</div><small>'+note+'</small>':'')+
    (sale?group(sale):'')+'</section>'
}
// Public names and samples depend on the advertised output, never on a hidden warehouse.
function siteOutput(site) {
  return site.product===undefined?products[site.material].material:products[site.product].name
}
function siteHeading(site) {
  const raw=site.product===undefined
  const action=raw?'supplyFor:'+site.material:'boardOpen:'+site.product
  const label=(raw?'Einkauf':'Markt')+' · '+siteOutput(site)
  return '<b>'+site.name+'</b> <button class="site-offer" data-action="'+action+'" aria-label="'+label+'">'+
    sampleImage(site.product??site.material,raw)+'</button>'
}

function constructionPanel(s) {
  const project=upcomingWorks(s)
  if(!project) return ''
  const {id,site,opening,progress}=project
  return '<div data-map="'+id+'" class="siteLine" style="border-color:'+site.color+'">'+siteHeading(site)+' · '+site.town+
    row('Im Bau',products[site.product].name)+meter(progress*100)+row('Eröffnung',dateAt(opening))+
    group(button('Baustelle','locate:'+id),button('Produktkatalog','catalog:'+site.product))+'</div>'
}

// A visit may leave the map tool for a full-size works window. Keep its actual register and
// camera on the detail window so that returning does not reconstruct a different view.
function atlasPage(selected) {
  const view=toolView,win=panels.lastElementChild
  if(!['region','land','district','fleet'].includes(view?.key)) return

  // The takeover report can be open above the atlas when the player starts a negotiation.
  if(win?.dataset.kind!==view.key&&win?.dataset.kind!=='groupDesk') return
  if(selected!=null) view.chosen=selected
  const stack=new Map([...panels.children].map(w=>[w,w.querySelector('.content').scrollTop]))
  return {view,win,stack,position:cameraPosition(),tracking:following,
    selectedLot,branchProduct,route:freightTerms(),focus:document.activeElement?.dataset.action}
}
function atlasDestination(page) {
  const win=panels.lastElementChild
  if(!page||!win||page.win===win) return
  win.atlasPage=page
  const title=win.querySelector('.title')
  if(!title.querySelector('.return-atlas')) {
    title.insertAdjacentHTML('afterbegin','<button class="return-atlas" data-action="returnAtlas" aria-label="Zurück">←</button>')
    translateTree(title.firstElementChild,true)
  }
}
function returnAtlas(win) {
  const page=win.atlasPage
  if(!page) return
  delete win.atlasPage
  win.querySelector('.return-atlas')?.remove()
  leaveTool()
  toolView=page.view
  const {from,to,material,type}=page.route
  fromSite=from
  toSite=to
  shippingMaterial=material
  vehicleIndex=type
  selectedLot=page.selectedLot
  branchProduct=page.branchProduct
  overlay='Keine'
  following=page.tracking
  panels.replaceChildren(...page.stack.keys())
  toolModal(toolView.button)
  panels.layoutKey=null
  Object.assign(camera,page.position)
  projectCamera()
  sceneDirty=true
  updateUI(true)
  for(const [panel,top] of page.stack) panel.querySelector('.content').scrollTop=top
  const item=[...page.win.querySelectorAll('button')].find(btn=>btn.dataset.action===page.focus)
  ;(item||page.win.querySelector('[data-action=close]')).focus({preventScroll:true})
}

function atlasPlots(s) {
  const auction=s.network.auction
  const options=activeLots(s).filter(lot=>!s.network.land?.[lot.id]&&lot.id!==auction?.id)
  const plots=options.map(lot=>{
    const [sale]=lotSummary(s,lot)
    const label=lot.town+'<small>'+sale+' · '+mark(lot.price)+'</small>'
    return button((toolView?.chosen===lot.id?'✓ ':'')+label,'lot:'+lot.id,false,lot.id)
  })
  return '<div class="atlas-lots">'+landLink(s)+(plots.length?group(...plots):'')+'</div>'
}

function atlasPlants(s,owned) {
  const plants=allPlants(s).filter(p=>p.owned===owned)
  if(!plants.length) return ''
  const heading=owned?'Eigene Werke':'Nachbarwerke'
  return '<h4>'+heading+' · '+plants.length+'</h4>'+plants.map(p=>{
    const site=siteFor(p)
    const town=sites[p.id]?' · '+site.town:''
    const status=p.owned?(p.open?'Eigenes Werk':'Ruhend'):p.offer?'Prüft Gebot':mark(p.counter||remainingPrice(p))
    const event=rivalStatus(s,p)
    const current=rescueWindow(s,p)?row('Kapital gesucht',rescueDetails(rivalTerms(s,p).need,p.rival.deal.until)):
      event?row('Aktuell',event):''
    const actions=group(button('Zeigen','locate:'+p.id),button(p.owned?'Verwalten':'Verhandeln','visit:'+p.id),
      p.owned?managementLink(p.id):button('Anteile kaufen','stakeAt:'+p.id,!!p.offer))
    return '<div data-map="'+p.id+'" class="siteLine'+(toolView?.chosen===p.id?' chosen':'')+'" style="border-color:'+site.color+'">'+siteHeading(site)+town+
      row(siteOutput(site),status)+current+
      (p.director?row('Werksleitung',directorName(site)):'')+
      row('Betriebsrendite p. a.',returnLabel(s,p))+(holding(p)?row('Beteiligung',holding(p)+' %'):'')+actions+'</div>'
  }).join('')
}

const atlasTabs={works:'Werke',land:'Bauland',town:'Rathaus',routes:'Infrastruktur'}
function regionPanel(s,tab='works') {
  const tabs='<div class="atlas-tabs">'+Object.entries(atlasTabs).map(([id,name])=>
    boardSwitch('atlasTab:'+id,name,id===tab)).join('')+'</div>'
  if(tab==='land') return tabs+group(link('Stammwerk erweitern','district'))+atlasPlots(s)
  if(tab==='town') return tabs+
    row(mayorName(s),link('Rathaus','mayor'))+row('Laune',mayorMood(s).mood+' / 100')+
    row('Firmenruf',s.network.reputation+' / 100')+
    group(button('Rathaus zeigen','townFocus'),link('Ausschreibungen','tender'),button('Anwesen','focusEstate'))
  if(tab==='routes') return tabs+'<div class="atlas-routes">'+
    link('Hafen & Umwelt','water')+link('Gleisanschluss','rail')+link('Werksverkehr','fleet')+'</div>'
  const plants=s.network.plants
  return tabs+'<div class="maphead">'+toolMark('region')+'<div><b>Industrieatlas · '+year(s)+'</b><br>'+plants.filter(p=>p.owned).length+' von '+plants.length+' Betrieben übernommen</div></div>'+
    group(button('Stammwerk','locate:0'),button('Übersicht','wide'))+
    group(link('Konzernübersicht','groupDesk'),button('Übernahmekandidaten','groupView:bids'),managementLink())+
    (s.visit?link('Geschäftsbesuch','visit'):'')+
    routineOffer(s,'director')+constructionPanel(s)+atlasPlants(s,true)+atlasPlants(s,false)+magnateProgress(s)
}

// Use the same estimate, internal supplier and salary as the group and management desks.
function acquisitionSheet(s,p) {
  if(!p.owned) return ''
  return '<section class="acquisition">'+takeoverSummary(s,p,false)+plantContribution(s,p)+
    group(managementLink(p.id),link('Konzernübersicht','groupDesk'),careerHome())+'</section>'
}

function worksToolButton(station) {
  const {name,index}=station
  return button(String(index+1).padStart(2,'0')+' · '+name,'worksFocus:'+index)
}

function stationPanel(s,p,site,stations) {
  const station=stations[siteTool]
  if(!station) return row('Halle · '+worksSize(site,activeHalls(s,p)),'Maschinen · '+stations.length)
  const asset=branchTool(p,siteTool)
  const q=asset&&retrofitQuote(s,asset)
  const win=$('#win-plant')
  const back=win?.returnTo?.isConnected?button('← Zurück','stationBack'):''
  const hardware=q?back+'<strong translate="no">'+retrofitHeading(q)+'</strong>'+
    stationRole(s,asset).label+retrofitOffer(s,q,win):''
  if(!stagedWorkshop(p)) return hardware+row(worksToolButton(station),worksStatus(s,p,station))+
    button('Werk zeigen','locate:'+p.id)
  const tool=p.shop?.tools[siteTool]
  const next=stations.filter(other=>other.input===siteTool).map(worksToolButton)
  if(partLists[site.product].includes(station.type)) next.push(button('Endmontage','locate:'+p.id))
  const input=station.input<0?products[site.material].material:worksToolButton(stations[station.input])
  const progress=Math.floor((tool?.progress||0)*100)
  return hardware+'<div class="siteLine" style="border-color:'+site.color+'">'+
    row(worksToolButton(station),worksStatus(s,p,station)+' · '+progress+' %')+meter(progress)+
    row('Eingang',input)+row('Ausgabe',station.item+' × '+station.count)+
    row('Zwischenlager',tool?.stock||0)+row('Weiterverarbeitung',next.join(' '))+
    group(p.owned?button(tool?.paused?'Einschalten':'Anhalten','worksPause:'+siteTool):'',
      button('Werk zeigen','locate:'+p.id))+'</div>'
}

function worksChain(s,p,site,stations) {
  return stations.map(station=>{
    const tool=p.shop?.tools[station.index]
    return row(worksToolButton(station),station.item+'<br><small>'+worksStatus(s,p,station)+
      ' · '+Math.floor((tool?.progress||0)*100)+' %</small>')
  }).join('')+row('Endmontage',products[site.product].name+' · '+Math.floor((p.shop?.assembly||0)*100)+' %')
}

function directorPanel(s,p,site) {
  const name=directorName(site)
  const salary=mark(directorSalary(p))+' / Monat'
  const portraitArt='<img class="manager" src="'+portrait(site.look,site.look)+'" alt="">'
  const head='<section class="plant-director'+(p.director?' appointed':'')+'">'
  if(!p.director) return head+speech(portraitArt,name+' · '+site.name,
    'Ich plane Einkauf, Produktion und Verkauf. Ihre Lieferlinien haben Vorrang.')+
    button('Werksleitung einsetzen · '+salary,'managePlant:on')+'</section>'

  const {hold,target,express,stock}=directorPlan(s,p,site)
  const status=p.started&&p.open&&hold!=='Ausgeschaltet'?'Fertigung läuft':hold||'Bereit'
  return head+'<div class="director-head">'+portraitArt+'<div><b>'+site.name+'</b><br>Werksleitung · '+name+
    '<br><strong>'+status+'</strong></div></div>'+
    row('Lagerziel',stock+' / '+target)+
    (express?row('Nachschub fürs Stammwerk',express+' Stück'):'')+
    directorReceipt(p)+row(button('Selbst leiten','managePlant:off'),salary)+'</section>'
}

function plantIntro(s,p,site,bid='') {
  const director=p.owned?directorPanel(s,p,site):''
  if(!sites[p.id]&&!p.founder) return '<div class="maphead">'+toolMark('region')+'<div><b>'+site.name+'</b><br>'+companyLabel(s.identity)+'</div></div>'+
    director+row('Betriebsrendite p. a.',returnLabel(s,p))
  const greeting=p.owned?director:
    speech('<img class="manager" src="'+portrait(site.look,site.look)+'" alt="">',site.owner+' · '+site.name,
      p.offer?'Ich rechne das kurz nach. Hat jemand den Bleistift gesehen?':
      p.counter?'Für '+mark(p.counter)+' gehört Ihnen die ganze Firma. Den Bleistift behalte ich.':site.greeting)
  return acquisitionNote(s,p)+greeting+bid+producerLine(s,p)+rivalPanel(s,p)+(sites[p.id]?visitLinks(s,p.id):'')+stakePanel(s,p)
}

function plantPanel(s,p) {
  if(privateTalk?.p===p&&!p.owned) return insiderPanel(s,p,privateTalk)
  const site=siteFor(p),m=site.material
  const final=site.product!==undefined
  const access=boycottPanel(s,p)
  const upfront=!p.owned&&p.counter&&sites[p.id]
  const overview=plantIntro(s,p,site,upfront?plantBidPanel(s,p,site):'')+(s.chronicle?diaryAside(s,e=>e.site===p.id):'')
  const later=()=>upfront?'':plantBidPanel(s,p,site)
  if(!canSeeWorks(s,p)) return access+overview+later()

  // Only a visitor or owner can see work in progress, costs and the layout.
  const stations=worksPlan(site).stations
  const intro=acquisitionSheet(s,p)+access+stationPanel(s,p,site,stations)+overview
  const chain='<div class="siteLine" style="border-color:'+site.color+'">'+
    (final?row('Rohstoff',products[m].material):'')+
    (stagedWorkshop(p)?worksChain(s,p,site,stations):
      stations.map(tool=>row(worksToolButton(tool),worksStatus(s,p,tool))).join(''))+
    (final?button('Produkt im Labor','catalog:'+site.product):'')+'</div>'
  const expansion=p.buildUntil>s.time?row('Halle '+p.level,workDetails(s,p)):
    p.level<3?button('Halle '+(p.level+1)+' bauen · '+mark(site.base*p.level),'enlarge',s.money<site.base*p.level):paragraph('Voll ausgebaut.')
  const info=row('Produkt',final?products[m].name:products[m].material)+row('Monatliche Kapazität',site.lot*activeHalls(s,p)+' Stück')+
    row('Fixkosten',mark(p.open?site.fee*activeHalls(s,p):1)+' / Monat')
  if(!p.owned) return intro+info+chain+row('Materialkosten pro Stück',unitMark(final?s.materials[m]:products[m].cost*.56))+
    (final?row('Bearbeitung',unitMark(plantUnitFee(m))):'')+later()

  // Production and dispatch controls require a majority stake.
  const inventory=p.stock.map((qty,i)=>qty?row(products[i].material+' × '+qty,button('Verkaufen · '+mark(depotProceeds(s,i,qty)),'depotSale:'+i)):'').join('')
  if(final) {
    const sale=plantSale(s,p)
    const partner=product=>allPlants(s).find(other=>other.owned&&siteFor(other).product===product)?.id
    const supply=m===10?partner(9)||0:0
    const furniture=m===9?partner(10):null
    const run=worksRun(s,p,site)
    const status=run.paused!=null?worksToolButton(stations[run.paused])+' · '+run.status:run.status
    return intro+row(status,Math.floor(p.work*100)+' %')+meter(p.work*100)+
      row(products[m].material,p.stock[m]+' · '+inbound(s,p.id,m)+' unterwegs')+
      row(products[m].name,p.finished+' Stück')+row('Offene Nachfrage',p.nextSales+' Stück')+
      row('Verkaufspreis',unitMark(s.prices[m]))+
      button('Verkaufen · '+unitMark(sale.revenue),'finishedSale',!sale.qty)+
      settingSwitch('wholesale',p.wholesale)+
      settingSwitch('sourceLocal',p.sourceLocal)+
      group(button('Anlieferung planen','feedPlant:'+supply),
        furniture?button('Holz zur Möbelfabrik','plankRoute:'+furniture):'',button(p.open?'Stilllegen':'Anfahren','runPlant',!!p.rival?.incident))+
      paragraph('Zuerst gehen Sendungen an eigene Werke ab. Die Automatik verkauft den Rest bis zur Nachfragegrenze.')+
      info+row('Zukauf je Stück',unitMark(s.materials[m]))+row('Bearbeitung',unitMark(plantUnitFee(m)))+
      row('Zuletzt gefertigt',p.output)+row('Verkaufte Stücke',p.sold)+row(sites[p.id]?'Seit Übernahme':'Seit Eröffnung',unitMark(p.net))+
      expansion+
      chain+group(button('Werk zeigen','locate:'+p.id),link('Werkskarte','region'))+inventory
  }
  return intro+info+row('Zuletzt gefertigt',p.output)+row('Seit Übernahme',mark(p.net))+
    group(button('Transport planen','shipFrom:'+p.id),button(p.open?'Stilllegen':'Anfahren','runPlant',!!p.rival?.incident))+
    settingSwitch('wholesale',p.wholesale,'Überschüsse verkaufen')+
    (p.director?paragraph('Zuerst gehen Sendungen an eigene Werke ab. Die Automatik verkauft den Rest bis zur Nachfragegrenze.'):
      paragraph('Automatik verkauft den Bestand über '+site.lot+' Stück. '+(m?'Angeliefertes Weißblech spart je 0,92 M.':'')))+
    (inventory||paragraph('Das Lager ist leer.'))+expansion+chain+
    group(button('Werk zeigen','locate:'+p.id),link('Werkskarte','region'))
}

function plantBidPanel(s,p,site) {
  // A new reply resets the amount once. Subsequent refreshes preserve the player's edits.
  if(!p.offer&&offerValue==null) offerValue=p.counter||remainingPrice(p)
  const accept=p.counter&&offerValue===p.counter
  const label=holding(p)?'Restanteile':'Richtpreis'
  return (p.counter?row('<span>'+label+'</span> '+mark(remainingPrice(p)),'<span>Restkasse</span> '+bankMark(s.money-offerValue)):
    row(label,mark(remainingPrice(p))))+
    (site.product!==undefined?row('Verkaufspreis',unitMark(s.prices[site.product])):'')+
    (p.offer?row('Angebot liegt vor',mark(p.offer.amount)+' · '+countdown(p.offer.reply-s.time)+' s'):
      '<div class="bid">'+row('Dein Angebot',mark(offerValue))+
      group(...[-50,-10,10,50].map(n=>button((n<0?'−':'+')+Math.abs(n),'adjust:'+n,
        offerValue+n<10||!!p.counter&&offerValue+n>p.counter)),
        p.counter?button('Gegenangebot','restoreBid',accept):button('Richtpreis','ask'))+
      button((accept?'Gegenangebot annehmen':'Verbindlich bieten')+' · '+mark(offerValue),
        accept?'counterBid':'bid',s.money<offerValue)+
      paragraph('Bei Zusage gehen Kaufpreis und Werk sofort über. Die Antwort kommt nach vier Spieltagen.')+'</div>')+
    group(link('Bank','bank'),button('Werk zeigen','locate:'+p.id),link('Werkskarte','region'))
}

function orderExtras(s) {
  const n=s.network
  const progress=n.holiday==='offen'?Math.min(s.delivered,24)+' / 24 bis Dezember · +32 M':n.holiday
  return (s.month<3?row('Weihnachtslos',progress):'')+
    row('Firmenruf',n.reputation+' / 100')+group(link('Kundenkartei','clients'),link('Ausschreibungen','tender'),link('Vorfertigung','parts'))
}

// Stationery for the buying office, the reputation medal and the next tender date.
const tenderShop=`<svg viewBox="0 0 84 68" aria-hidden="true">
    <g fill="#e8bf84" stroke="#233747" stroke-linejoin="round" stroke-width="2.2">
    <path d="M9 22h66v39H9z"/>
    <path d="M6 57h72v5H6zm-3 5h78v3H3z" fill="#bf9f77"/>
    <path d="M14 30h16v23H14zm40 0h16v23H54zM35 30h14v30H35z" fill="#9ad0ce"/>
    <path d="M35 36h14m-7 0v24M14 46h16m24 0h16m-56-9h16m24 0h16"/>
    <path d="m16 44 5-5m1 5 5-5m29 5 5-5m1 5 5-5m-29 5 2-2m4 0 2-2" stroke="#fdf9d5"/>
    <path d="M11 7h62v12H11z" fill="#897454"/>
    <rect x="7" y="4" width="70" height="15" rx="1.8" fill="#175756"/>
    <path d="M10 19h64l6 12H4z" fill="#ffe5aa"/>
    <path d="M10 19h8l-4 12H4zm16 0h8l-1 12H23zm16 0h8l2 12H42zm16 0h8l5 12H61zm16 0 6 12h-2z" stroke="none" fill="#df5436"/>
    <path d="M4 31v2a4.75 4.75 0 0 0 9.5 0 4.75 4.75 0 0 0 9.5 0 4.75 4.75 0 0 0 9.5 0 4.75 4.75 0 0 0 9.5 0 4.75 4.75 0 0 0 9.5 0 4.75 4.75 0 0 0 9.5 0 4.75 4.75 0 0 0 9.5 0 4.75 4.75 0 0 0 9.5 0v-2z" fill="#ffeba8" stroke-width="1.7"/>
    <path d="M5 32h7q-3 7-7 0m19 0h8q-4 7-8 0m19 0h8q-4 7-8 0m19 0h8q-4 7-8 0" fill="#d7472f" stroke="none"/>
    <path d="M16 48h12v3H16zm40 0h12v3H56z" fill="#cf7340" stroke="none"/>
    </g>
    <path d="M25 11h34m-34 3h34" stroke="#f8de87" stroke-width="1.5"/>
  </svg>`
const tenderMedal=`<svg viewBox="0 0 60 66" aria-hidden="true">
    <linearGradient id="bid-gilt" x1="0" y1="0" x2=".8" y2="1">
    <stop stop-color="#fff7b4"/><stop offset=".38" stop-color="#ffd45c"/><stop offset=".56" stop-color="#ec941c"/><stop offset=".82" stop-color="#fcdd61"/><stop offset="1" stop-color="#bb6d1b"/>
    </linearGradient>
    <g stroke="#1b3040" stroke-width="2.2" stroke-linejoin="round">
    <path d="M17 33 4 59l11-3 5 8 11-25 12 25 4-9 10 3-11-26" fill="#d45139"/>
    <path d="M11 54 22 36m-4 20 9-20m17 18-8-16m13 14-8-16" stroke="#ffb96a" stroke-width="2.1"/>
    <path d="M30 2l6 3 7 0 4 6 5 4v7l3 6-4 6-1 6-7 3-4 5-7-1-6 2-6-4-7-1-2-6-5-5 1-7-2-6 5-5 3-7 6-1 5-4z" fill="url(#bid-gilt)"/>
    <circle cx="30" cy="25" r="18" fill="#ffdc62" stroke="#9e570e" stroke-width="1.6"/>
    <path d="M13 25a17 17 0 0 1 31-10" fill="none" stroke="#fff6bb"/>
    <path d="M30 11l4 9 10 1-8 7 3 10-9-6-9 6 2.5-10-7.5-7 10-1z" fill="#dc8514" stroke="#75421c" stroke-width="1.65"/>
    </g>
  </svg>`
const tenderCalendar=`<svg viewBox="0 0 52 50" aria-hidden="true">
    <g stroke="#152f41" stroke-linejoin="round" stroke-width="2.6">
    <rect x="4" y="7" width="44" height="39" rx="4" fill="#d79256"/>
    <path d="M4 15h44v26l-3 2H7l-3-3z" fill="#fff6d4"/>
    <path d="M4 17v-6q0-5 4-5h36q4 0 4 5v6z" fill="#e16342"/>
    <rect x="12" y="2" width="4.5" height="10" rx="2" fill="#a2c6c8"/>
    <rect x="35" y="2" width="4.5" height="10" rx="2" fill="#a2c6c8"/>
    <path d="M10 24h6m4 0h5m5 0h4m4 0h4M10 30h6m4 0h5m5 0h4m4 0h4M10 36h6m4 0h5m5 0h4" stroke-width="3"/>
    </g>
  </svg>`

// One signed slip stands for the customer's record. No invented sequence when history was truncated.
function tenderRecord({orders=0,late=0}) {
  const icon=!orders?'':late?
    '<circle cx="32" cy="31" r="12" fill="#b13d29"/><path d="m28 27 8 8m0-8-8 8" stroke="#fff9e0" stroke-width="3"/>':
    '<circle cx="32" cy="31" r="12" fill="#157451"/><path d="m26 31 5 4 7-9" fill="none" stroke="#fffcec" stroke-width="3"/>'
  return `<svg viewBox="0 0 46 45" aria-hidden="true">
    <g stroke="#1c3745" stroke-linejoin="round" stroke-width="2.1">
    <path d="M5 2h22l8 9v26H5z" fill="#fffdf0"/>
    <path d="M27 2v10h8" fill="#d7bb8d"/>
    <path d="M10 11h12M10 16h19m-19 5h17m-17 5h8" stroke="#8f6e45"/>
    <path d="M10 32q6-10 5 0 4-4 4-1" fill="none" stroke="#235f88"/>
    </g>
    ${icon}</svg>`
}

function tenderStamp(won) {
  const sign=won?'m56 47 14 13 27-29':'m62 32 28 27m0-27L62 59'
  return `<div class="bid-stamp" role="status">
    <svg viewBox="0 0 152 139" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="76" cy="70" r="62" stroke-width="4"/>
      <circle cx="76" cy="70" r="56" stroke-width="1.8"/>
      <circle cx="76" cy="70" r="51" stroke-width="2" stroke-dasharray="2 3"/>
      <path d="${sign}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
      <rect x="4" y="69" width="144" height="35" rx="2" stroke-width="3" fill="#fff9e8"/>
      <path stroke-width="1.2" d="M8 73h136M8 100h136"/>
      <path d="m76 106 2 5 6 .2-5 4 1.6 5.3-4.6-3.1-5 3.1 1.6-5.3-4.6-4 6-.2z" fill="currentColor"/>
      <path d="m56 110 9 3.4m22 0 9-3.4" stroke-width="2.8"/>
    </svg><b>${won?'ZUSCHLAG':'ABSAGE'}</b></div>`
}

// Show only this buyer here. The customer file compares all delivery records.
function tenderStanding(reputation,customer,submitted) {
  const meter='<span class="bid-meter" aria-hidden="true"><i style="width:'+reputation+'%"></i></span>'
  const donation=civicActions.donate
  const facts='<details data-fold="bid-ruf"><summary>'+tenderMedal+'<span><b>Firmenruf</b>'+meter+
    '<small>'+reputation+' von 100</small></span></summary>'+
    '<div class="bid-rules">'+paragraph('Du startest mit 40 von 100 Punkten. Jeder Rufpunkt zählt bei der Vergabe.')+
    row('Pünktlich geliefert','+2')+row('Lieferfrist verpasst','−7')+row(donation.name,'+'+donation.reputation)+'</div></details>'
  const record=timelyRecord(customer)
  const clients=link(tenderRecord(customer)+'<span><b>Bei diesem Kunden</b><small>'+record+'</small></span>','clients')
  return '<div class="bid-standing">'+facts+clients+'</div>'+
    (submitted?'<small class="bid-when">Stand bei Angebotsabgabe</small>':'')
}

// The tin buyer gets the original three-can engraving from the award letter.
const tenderTins='<img alt="" src="data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 124 105">
  <defs>
    <linearGradient id="ft-tin">
    <stop stop-color="#65727b"/><stop offset=".08" stop-color="#b6c8cf"/><stop offset=".24" stop-color="#fffcef"/><stop offset=".38" stop-color="#d0dce2"/><stop offset=".66" stop-color="#a1b5b8"/><stop offset=".85" stop-color="#566878"/><stop offset="1" stop-color="#ccd5d5"/>
    </linearGradient>
    <linearGradient id="ft-vermilion">
    <stop stop-color="#b0211c"/><stop offset=".24" stop-color="#ff6341"/><stop offset=".4" stop-color="#ed3821"/><stop offset=".7" stop-color="#b82119"/><stop offset="1" stop-color="#6d1819"/>
    </linearGradient>
    <g id="ft-can" stroke="#1b3040" stroke-linejoin="round" stroke-width="1.85">
    <path d="M1 9v43c1 11 42 11 44 0V9" fill="url(#ft-tin)"/>
    <path d="M1 12c.5 10 43 10 44 0v36c-1 10-43.5 10-44 0z" fill="url(#ft-vermilion)" stroke-width=".95"/>
    <path d="M3 16c6 7 36 7 40 0m-40 29c5 7 35 7 40 0" fill="none" stroke="#ffce69" stroke-width="1.6"/>
    <path d="M3 24q18 5 40 0v16q-20 6-40 0" fill="#ffefb6" stroke="none"/>
    <path d="M4 23q18 6 38 1M4 41q18 6 38 0" fill="none" stroke="#88331d" stroke-width=".9"/>
    <ellipse cx="22" cy="34" rx="14" ry="12" fill="#fff3cd" stroke="#973924" stroke-width=".9"/>
    <path d="M22 28c-10-4-13 9-5 13q6 3 12-2c5-6-1-12-7-11" fill="#e84121" stroke="#81251a" stroke-width="1.2"/>
    <path d="M21 28l-5-3 5 .8 1.5-4 1 4 5-1-4 3 2 3-5-2-4 2z" fill="#2d8146" stroke="#195436" stroke-width=".9"/>
    <path d="M15 35q0-3 3-4" stroke-linecap="round" fill="none" stroke="#ffdc97"/>
    <path d="M25 40q5-2 4-7" fill="none" stroke="#ac2017" stroke-width="1.3"/>
    <path d="M7 17v31" fill="none" stroke="#fff9cd" opacity=".3" stroke-width="3"/>
    <path d="M1 51c1 11 43 11 44 0v3c-3 11-42 10-44 0z" fill="url(#ft-tin)" stroke-width="1.15"/>
    <path d="M1 9c0-10 44-10 44 0v2c0 11-44 11-44 0z" fill="#ced7d5"/>
    <ellipse cx="23" cy="9" rx="20" ry="6" fill="url(#ft-tin)" stroke="#fffbe4" stroke-width="1.4"/>
    <ellipse cx="23" cy="9" rx="16.5" ry="4.3" fill="none" stroke="#627580" stroke-width="1"/>
    <ellipse cx="23" cy="9" rx="12.2" ry="2.8" fill="none" stroke="#687985" stroke-width=".8"/>
    <path d="M7 11Q12 14 25 14" stroke="#ffffea" stroke-width="1.2" fill="none"/>
    </g>
  </defs>
  <path d="M3 73q12-23 45-24l48 7q33 12 23 24-18 17-62 19Q20 97 3 73" fill="#835426" opacity=".18"/>
  <use href="#ft-can" transform="translate(9 17) scale(1.02)"/>
  <use href="#ft-can" transform="translate(63 4) scale(1.1)"/>
  <use href="#ft-can" transform="translate(36 30) scale(1.14)"/>
</svg>`)+'">'

// Recommend only a discount that could actually have changed the result.
function tenderAdvice(t,won) {
  if(t.discount===undefined) return ['listen','Der Einkauf möchte einen guten Preis. Am liebsten unseren Einkaufspreis.']
  const enough=tenderDiscounts.find(discount=>tenderScore({...t,discount}).total>=t.threshold)
  if(!won) return enough===undefined?
    ['worry','Selbst mit zehn Prozent hätten wir verloren. Unser Ruf braucht ein paar pünktliche Lieferungen.']:
    ['brow',enough+' % Nachlass hätten gereicht. So reicht es nur für ein Dankeschön.']
  if(!enough) return t.discount?['brow','Den Zuschlag gab es auch zum vollen Preis. Den Rabatt verbuche ich unter Geschenke.']:
    ['proud','Voller Preis und trotzdem gewonnen. Soll ich den Rabattstempel einmotten?']
  if(enough<t.discount) return ['brow','Fünf Prozent hätten gereicht. Soll ich für die übrigen fünf eine Spendenquittung anfordern?']
  return ['joy','Genau der nötige Nachlass. Den Rotstift können wir jetzt wieder wegschließen.']
}

function bidComparison(t,score,won) {
  const scale=Math.max(score.total,t.threshold)
  const band=(value,key)=>'<i class="'+key+'" style="width:'+value/scale*100+'%"></i>'
  const rival=t.rival==='einen auswärtigen Anbieter'?'Auswärtiger Anbieter':t.rival
  const why=won?'Warum haben wir gewonnen?':properName(tr('Warum gewann '+rival+'?'))
  const bar=parts=>'<div class="bid-bands" aria-hidden="true">'+parts+'</div>'
  return '<details class="bid-score" data-fold="bid-score-'+t.round+'"><summary>'+
    why+'</summary>'+
    row('Unser Gebot',score.total+' Punkte')+bar(band(t.reputation,'renown')+band(score.loyalty,'loyal')+band(score.rebate,'rebate'))+
    row(properName(tr(rival)),t.threshold+' Punkte')+bar(band(t.threshold,'rival'))+
    '<div class="bid-key"><span class="renown">'+t.reputation+' Ruf</span><span class="loyal">'+score.loyalty+
    ' Kundenbindung</span><span class="rebate">'+score.rebate+' Nachlass</span></div>'+
    paragraph('Jeder frühere Auftrag bei diesem Kunden bringt 2 Punkte, höchstens 12. Pro Prozent Nachlass gibt es 3 Punkte.')+'</details>'
}

function tenderNext(round,action) {
  return '<div class="tender-next">'+tenderCalendar+'<span><small>Nächste Ausschreibung</small><b>'+
    dateAt(3*(round+1))+'</b></span>'+action+'</div>'
}

function tenderPanel(s) {
  const n=s.network,round=tenderRound(s)
  const submitted=n.round===round

  // Keep the original letter from pre-receipt saves, even if the price or product has changed since.
  if(submitted&&!n.tenderResult) {
    const text=String(n.decision||'')
    const status=text.includes(' nimmt unser Angebot über ')?'won':text.startsWith('Zuschlag an ')?'lost':''
    const stamp=status?tenderStamp(status==='won'):''
    return '<div class="bid-letter '+status+'"><div class="bid-legacy">'+paragraph(properName(tr(text)))+stamp+'</div></div>'+
      tenderNext(round,link('Zum Auftragsbuch','order'))+link('Kundenkartei','clients')
  }

  const t=submitted?n.tenderResult:tenderFor(s)
  const score=submitted?tenderScore(t):null
  const won=submitted&&score.total>=t.threshold
  const [face,remark]=tenderAdvice(t,won)
  const status=submitted?won?'won':'lost':'open'
  const price=submitted?unitMark(t.price)+' je Stück':'<span>Richtpreis</span> · '+unitMark(t.price)
  const terms='<span>'+price+'</span><span>Bis '+dateAt(t.due)+'</span>'
  const product=businessCard(t.product===0?tenderTins:sampleImage(t.product,false),t.qty+' × '+products[t.product].name,terms)
  const letter='<div class="letter bid-letter '+status+'"><div class="bid-heading">'+tenderShop+'<div><b>'+
    clientLabel(t.name)+'</b><small>Abteilung Einkauf · '+dateAt(t.month??s.month)+'</small></div></div>'+
    '<div class="bid-lot">'+product+(submitted?tenderStamp(won):'')+'</div></div>'
  const advice='<aside class="bid-hilde">'+hildePortrait(face)+'<div><b>Hilde Band</b><p>„'+remark+'“</p></div></aside>'
  const standing=tenderStanding(submitted?t.reputation:n.reputation,submitted?t:n.clients[t.name]||{},submitted)
  const body=letter+advice+standing
  if(submitted) {
    const entry=won&&orderEntries(s).find(({order})=>order.tender&&order.round===round)
    const action=entry?orderLink(entry.order,'Zum Auftrag'):won?link('Zum Auftragsbuch','order'):link('Kundenkartei','clients')
    return body+bidComparison(t,score,won)+tenderNext(round,action)
  }

  // Give binding alternatives equal emphasis and preserve warnings about other commitments.
  const offers=tenderDiscounts.map(v=>button('<span>'+(v?v+' % Nachlass':'Voller Preis')+
    '</span><strong>'+unitMark(tenderPrice(t,v))+'</strong>','tenderBid:'+v,s.lost))
  const plan=orderPlan(s,t)
  const bid=standingImpact(s,plan)+'<div class="bid-offers"><b>Verbindlich bieten</b>'+
    group(...offers)+'</div>'+paragraph('Lokale Mitbieter konkurrieren um den Auftrag. Bei Zuschlag ist das Angebot verbindlich.')+
    link('Zum Auftragsbuch','order')
  if(!finishBudget(s,t.product)) return body+bid

  // Keep the award visible once signed. A new round or product starts folded again.
  const fold='plant-offers-tender-'+round+'-'+t.product
  const preview=body+finishAdvice(s,t,{plan},true)+bid
  return paragraph('Zurzeit passt keine Ausschreibung zu deinen Anlagen.')+
    tenderNext(round,link('Kundenanfragen','product'))+
    '<div class="offer-book">'+expansionOffers(fold,1,preview)+'</div>'
}

// Offer the next real step, whether a neighbouring machine exists, is still locked or needs building.
function processStep(s,type) {
  const [name,cost,tech]=departments[type]
  if(count(s,type)) return button(name+' ↗','showMachine:'+type)
  if(!hasTech(s,tech)) return button('Forschung · '+techniques[tech][0],'upgradePath:'+tech)
  return button('Bauen · '+name+' · '+mark(cost),'construct:'+type,cost>s.money)+
    (cost>s.money?link('Hausbank','bank'):'')
}

// A shared department belongs to the orders whose recipes use its output.
function partDestinationOrders(s,type) {
  const options=machineProducts[type]
  const usesPart=order=>options.includes(order.product)
  const active=s.job&&usesPart(s.job)?s.job:s.lines.find(l=>l.remaining&&usesPart(l))
  const queued=s.orderQueue.find(usesPart)
  return {active,queued}
}

// Trace the selected part towards a current customer, then a queued or researchable product.
function partDestination(s,type) {
  const options=machineProducts[type]
  if(!options.length) return ''
  const {active,queued}=partDestinationOrders(s,type)
  const id=active?.product??queued?.product??options.find(i=>s.skills.includes(i))??techProduct(nextRecipe(s,type))
  const tech=productTech(id),ready=hasTech(s,tech)
  const path=partLists[id].map(machineChain).find(chain=>chain.includes(type))
  const steps=path.slice(path.indexOf(type)+1)
  const route=[departments[type][3],...steps.map(key=>departments[key][0]),products[id].name]
  const action=ready?button('Auftrag · '+products[id].name,'reviewOffer:'+id):
    button('Forschung · '+techniques[tech][0],'upgradePath:'+tech)
  return '<div class="part-route"><strong>'+route.join(' → ')+'</strong>'+
    (!active&&s.job?'<small>Für '+products[s.product].name+' wird dieses Teil nicht benötigt.</small>':'')+
    group(action,ready&&steps.length?processStep(s,steps[0]):'',active||queued?link('Auftragsbuch','order'):'')+'</div>'
}

function departmentSheet(s,o,d) {
  const input=d.part[5]
  const {status}=d
  const waiting=status==='Fach voll'||status==='Wartet auf Abruf'
  const reason=waiting?paragraph(status==='Fach voll'?'Verkauf oder Weiterverarbeitung schafft Platz.':'Just-in-Time · Wartet auf Abruf'):''
  const key=-cell(o.x,o.y)
  return '<section class="machine-sheet">'+
    (input&&!count(s,input)?row('Eingang · '+departments[input][3],processStep(s,input)):'')+
    deliveryRows(s,key,o.type)+reason+partInventory(s,o.type,true)+
    sharedPartPanel(o.type,partCommitments(s,o.type))+partDestination(s,o.type)+'</section>'+
    group(o.stopped?'':button('Anhalten','machinePower'),
      status==='Wartung nötig'?'':button('Warten · '+mark(SERVICE_COST),'machineCare',!!serviceIssue(s,o)),
      link('Materialfluss','production'),link('Vorfertigung','parts'))+maintenanceControls(s,o)
}

function equipmentDetails(s,o) {
  if(o.type==='crane') return row('Laderampe',craneStatus(s,o))+paragraph(devices.crane[3])
  if(o.type==='transformer') return paragraph(devices.transformer[3])+paragraph(serviceSummary(s,'power'))
  if(o.type==='buffer') return bufferChoices(s,o)
  if(['fan','duct','stack'].includes(o.type)) {
    const info=o.type==='fan'?row('Abluft',connectedFans(s,true).includes(o)?'Angeschlossen':'Anschluss fehlt'):''
    return info+group(button('Leitung prüfen','traceAir'),button('Abluftanlage planen','construct:fan'),link('Ansichten','overlays'))
  }
  return devices[o.type]?paragraph(devices[o.type][3])+(ecoAssets[o.type]?link('Hafen & Umwelt','water'):''):''
}

function partQuote(q,type) {
  const {buying,unit,investment,lot,missing}=q

  // Subtract the displayed cents so the visible prices reconcile.
  const difference=bankAmount(buying)-bankAmount(unit)
  const tools=missing.map(key=>departments[key][0])
  const recovery=investment?paybackSummary(q)+(Number.isFinite(q.quantity)&&q.quantity>lot?
    '<small>Die Investition braucht Folgeaufträge.</small>':''):''
  return '<div class="make-quote">'+
    row('Großhandel',unitMark(buying))+row('Eigenfertigung',unitMark(unit))+
    row(difference<0?'Mehrkosten je Stück':'Ersparnis je Stück','<span class="'+(difference<0?'loss':'gain')+'">'+unitMark(Math.abs(difference))+'</span>')+
    (tools.length?row('Fehlt',tools.join(' → '))+row('Investition',mark(investment)):'')+
    recovery+panelFold('cost-'+type,'Kalkulation',row('Offener Bedarf',lot+' Stück')+
      row('Materialkosten',unitMark(q.material))+row('Löhne',unitMark(q.labour))+
      row('Transport',unitMark(q.transport))+row('Wartung',unitMark(q.upkeep))+
      row('Energie und Unterhalt',unitMark(q.power))+
      (q.loss?row('Engpassverlust',unitMark(q.loss)+' / Monat'):'')+
      paragraph('Stückkosten geschätzt. Die Amortisation berücksichtigt Auslastung und Ausschuss.'))+'</div>'
}

function partStage(s,type,{id,output,next}={}) {
  const [name,cost,skill,item]=departments[type]
  const installed=s.objects.filter(o=>o.type===type)
  const known=hasTech(s,skill)
  const build=button((installed.length?'Weitere Maschine planen':'Bau planen')+' · '+mark(cost),'construct:'+type,cost>s.money||!!s.remodel)
  const plan=known?build:techLink(skill,'Forschung · '+techniques[skill][0])
  const tools=installed.map((o,i)=>{
    const spot=cell(o.x,o.y)
    const {usage,health,status}=stationData(s,o)
    const location=installed.length>1?'#'+(i+1)+' · ':''
    return '<div class="part-installed">'+row(location+tr('Auslastung'),usage+' %')+
      row('Zustand',Math.floor(health)+' %')+'<small>'+status+'</small>'+
      group(button('Zeigen','partSpot:'+spot),button('Details','locateTool:'+type+'-'+spot))+'</div>'
  }).join('')
  const image=listedForConstruction(s,type)?'<span aria-hidden="true" data-plan="'+type+'"><canvas></canvas></span>':''
  const stock=freeParts(s,type)

  // Keep the recommended build beside its machine, above the inventory link on small screens.
  const inventory=row(output?componentLink(type,id):item,'Freier Bestand · '+stock)+tools
  const action=installed.length?panelFold('expand-'+(output||type)+'-'+type,'Kapazität erweitern',plan):
    '<div class="'+(next===type?'part-next':'')+'">'+plan+'</div>'
  return '<div class="part-stage" data-stage-part="'+type+'">'+
    '<div class="part-tool">'+image+'<div><b>'+name+'</b><small>'+(installed.length?tr('Vorhanden')+' · '+installed.length:'Fehlt')+
      '</small></div></div>'+
    (next===type?action+inventory:inventory+action)+'</div>'
}

function partsPanel(s,win) {
  // A visit refers to one order. A later product must never inherit its highlighted chain.
  const note=win?.partAdvice
  const order=note?.order
  const active=order&&(order===s.job||s.lines.includes(order)&&order.remaining)
  const focus=active&&order.product===note.id?note:null
  const id=note?.proposal??focus?.id??s.product,product=products[id].name
  const to=note?.proposal!=null?note.line:focus&&order!==s.job?order.id:0
  const needs=partLists[id],tools=toolChains[id]
  const highlighted=focus&&needs.find(key=>machineChain(key).includes(focus.type))
  const first=highlighted||(needs.length>1&&needs.includes(note?.part)?note.part:null)
  const list=first?[first,...needs.filter(t=>t!==first)]:needs
  const other=Object.keys(departments).filter(type=>!tools.includes(type)&&listedForConstruction(s,type))
  const controls=row('Produkt',button(product,'catalog:'+id))+
    (rawSlots[id]?paragraph('Eigene Sätze ersetzen die Lieferung Stück für Stück.'):'')+
    (needs.length?row(needs.length>1?'Alle Teile je Endprodukt':'Zukauf je Stück',unitMark(partsCost(s,id,to)))+
      componentControls(s,id):paragraph('<b>Keine Vorprodukte nötig</b><br>Blechdosen werden direkt aus Weißblech hergestellt.'))
  const sections=list.map(type=>{
    const recommended=type===highlighted
    const chain=machineChain(type)
    const title=recipeInputName(id,type)
    const q=payback(s,id,type,note?.proposal!=null?s.contracts[id]:focus?.order||s.job||s.contracts[id])
    const next=recommended&&q.extra>0?q.missing[0]:null
    const comparison='Zukauf / Eigenfertigung'+(type===first?' · '+unitMark(q.buying)+' / '+unitMark(q.unit):'')
    return '<section class="part-chain'+(type===first?' part-focus':'')+'" data-output="'+type+'">'+
      '<div class="part-output"><b>1 × '+title+'</b><small>→ <span>'+product+'</span></small></div>'+
      (recommended?'<div class="part-note">'+personnelFace(focus.worker,s,workerMood(s,focus.worker))+
        '<div><b>'+properName(focus.worker.name)+'</b><br>'+focus.text+'</div></div>':'')+
      panelFold('compare-'+type,comparison,partQuote(q,type))+
      chain.map(key=>partStage(s,key,{id,output:type,next})).join('<div class="part-join" aria-hidden="true">↓</div>')+
      '</section>'
  })
  return (highlighted?sections.shift():'')+controls+sections.join('')+
    (needs.length?paragraph('Jede Abteilung braucht eine freie Kraft in der Fertigung und einen freien Zugang.'):'')+
    (other.length?panelFold('other-parts','Andere Teile',group(...other.map(key=>componentLink(key)))):'')
}

function networkAction(s,command,arg,win) {
  if(win?.dataset.kind==='boycott') {
    boycottAction(s,win,command,arg)
    return true
  }
  if(shiftEditorAction(s,command,arg,win)||lineOrderAction(s,command,arg,win)) return true
  if(fleetAction(s,command,arg,win)||groupAction(s,command,arg,win)||managementAction(s,command,arg,win)) return true
  if(landAction(s,command,arg)||railAction(s,command,arg,win)||industryAction(s,command,arg,win)) return true
  const p=plantAt(s,siteIndex)
  const i=+arg
  switch(command) {
    case 'meetHand':visitSite(p.id,-1,i);break
    case 'confide':case 'steal':
      if(privateTalk?.p===p) insiderAction(s,privateTalk,command,arg)
      break
    case 'insideBid':
      if(p.rival?.intelUntil>s.month&&bidForPlant(s,p.id,i)) visitSite(p.id)
      break
    case 'diplomacy': diplomacyId=diplomacyId===p.id?0:p.id;break
    case 'aid': if(helpRival(s,p,arg)) offerValue=remainingPrice(p);break
    case 'accord': negotiatePact(s,p,arg);break
    case 'gesture': influenceRival(s,p,arg);break
    case 'requestAudit': influenceRival(s,plantAt(s,i),'report');break
    case 'focusEstate': {
      const [u,v]=iso(...estateSpot)
      if(camera.width>760) openPanel('estate')
      focusLocation(panels.lastElementChild,u,v-30,1.48,860,670)
      break
    }
    case 'returnAtlas': returnAtlas(win);break
    case 'atlasTab': {
      const current=win.atlasTab||'works'
      if(current===arg||!Object.hasOwn(atlasTabs,arg)) break
      const content=win.querySelector('.content')
      const scroll=win.atlasScroll??={}
      scroll[current]=content.scrollTop
      win.atlasTab=arg
      refreshPanel(win)
      content.scrollTop=scroll[arg]||0
      break
    }
    case 'wide': showDistrict(false,win);break
    case 'locate':
      if(toolView?.key==='region') toolView.chosen=i
      if(toolView) showSite(i,win)
      else switchWorks(s,i,win)
      break
    case 'worksFocus':
      if(!p||!canSeeWorks(s,p)||!worksPlan(siteFor(p)).stations[i]) break
      siteTool=i
      focusWorksTool(p,i)
      win.querySelector('.content').scrollTop=0
      break
    case 'worksPause': {
      if(!p?.owned||!stagedWorkshop(p)||i!==siteTool) break
      const tool=plantShop(p).tools[i]
      if(tool) tool.paused=!tool.paused
      break
    }
    case 'visit':case 'stakeAt':case 'visitDirector':case 'visitSales': {
      const target=plantAt(s,i)
      if(!target||((command==='visitDirector'||command==='visitSales')&&!target.owned)) break
      const page=atlasPage(i)
      switchWorks(s,i)

      // The atlas still owns the original desk. Do not offer its windows as the visit's back button.
      if(page) panels.replaceChildren()
      visitSite(i)
      atlasDestination(page)
      if(command==='stakeAt') $('#win-plant .share-sheet')?.scrollIntoView({block:'start'})
      else if(command==='visitDirector') revealGoalControl($('#win-plant'),'managePlant:'+(target.director?'off':'on'))
      else if(command==='visitSales') revealGoalControl($('#win-plant'),target.wholesale?'wholesale:0':'wholesale:1')
      else if(win.dataset.kind==='groupDesk') $('#win-plant .bid')?.scrollIntoView({block:'start'})
      break
    }
    case 'panel':
      if(arg==='region'||arg==='district') {
        if(win.atlasPage?.view.key===arg) returnAtlas(win)
        else {
          const page=atlasPage()
          openTool(arg)
          atlasDestination(page)
        }
        break
      }
      return false
    case 'adjust': offerValue=Math.max(10,offerValue+i);break
    case 'ask': offerValue=remainingPrice(p);break
    case 'restoreBid': if(p.counter) offerValue=p.counter;break
    case 'shares': {
      const controlled=p.owned
      if(tradeShares(s,p,i)) {
        offerValue=remainingPrice(p)
        if(!controlled&&p.owned) win.querySelector('.content').scrollTop=0
      }
      break
    }
    case 'bid': case 'counterBid':
      if(bidForPlant(s,p.id,command==='bid'?offerValue:p.counter)) offerValue=null
      break
    case 'finishedSale': {
      const sold=p.sold
      sellFinished(s,p)
      if(p.sold>sold) manualRoutine(s,'director')
      break
    }
    case 'sourceLocal': if(p.owned) p.sourceLocal=arg==='1';break
    case 'feedPlant': case 'plankRoute': {
      const from=command==='plankRoute'?p.id:i,to=command==='plankRoute'?i:p.id
      openFreight({from,to,material:siteFor(plantAt(s,to)).material})
      break
    }
    case 'depotSale':
      if(p.owned&&p.stock[i]) {
        sellDepot(s,p.id,i,p.stock[i])
        manualRoutine(s,'director')
      }
      break
    case 'wholesale': if(p.owned) p.wholesale=arg==='1';break
    case 'invest': investmentAction(s,arg);break
    case 'managePlant':
      if(arg==='on'||arg==='off') setPlantDirector(s,p,arg==='on')
      break
    case 'runPlant': if(p.owned&&!p.rival?.incident) p.open=!p.open;break
    case 'enlarge': enlargePlant(s,p);break
    case 'shipFrom': openFreight({from:i,to:0});break
    case 'land': planFixed('plot',i);break
    case 'mapLots': planFixed('plot');break
    case 'tenderBid': submitTender(s,i);break
    case 'buyParts': s.network.buyParts=arg==='1';break
    case 'partSpot': {
      const o=s.objects.find(o=>departments[o.type]&&cell(o.x,o.y)===i)
      if(o) focusLocation(win,...iso(...equipmentPoint(o)),1.6,240,160)
      break
    }
    case 'showMachine': {
      const machine=s.objects.find(o=>o.type===arg)
      if(!machine) break
      selected=machine
      openPanel('object')
      break
    }
    case 'machinePower':
      selected.stopped=!selected.stopped
      s.revision++
      roster(s,mapOf(s))
      break
    case 'machineCare':
      careMachine(s,selected)
      break
    default: return false
  }
  return true
}

// The catalogue shows the same products that leave the factory.
const prototypes=new Map()
const processIcons={9:'ways',10:'cargo',11:'machines',12:'fleet',13:'safe',14:'region',15:'machines',16:'cargo',
  17:'cargo',[railTech]:'fleet',[hydraulicTech]:'machines'}
function researchSample(id) {
  const product=techProduct(id)
  const stage=cartStages.find(t=>t.id===id)
  if(stage) {
    const key='cart-'+id
    if(!prototypes.has(key)) {
      const img=assets['transportwagen-vorne']
      if(!img.naturalWidth||location.protocol==='file:'&&!img.src.startsWith('data:')) return toolMark('cargo')
      const before=ctx,canvas=document.createElement('canvas')
      canvas.width=canvas.height=112
      setup(canvas.getContext('2d'))
      ctx.translate(56,74)
      const scale=99/cartWidths[stage.art]
      ctx.scale(scale,scale)
      cartPainting(stage,1,false)
      setup(before)
      prototypes.set(key,'<img alt="" src="'+canvas.toDataURL()+'">')
    }
    return prototypes.get(key)
  }
  if(product===null) return toolMark(processIcons[id])
  return sampleImage(product,false)
}

// Render once at catalogue resolution for both the canvas signs and the HTML buttons.
function goodsSample(id,raw) {
  const edition=raw?0:productEdition(id)
  const key=raw?'raw'+id:id+'-'+edition
  if(!prototypes.has(key)) {
    const before=ctx,canvas=document.createElement('canvas')
    canvas.width=canvas.height=90
    setup(canvas.getContext('2d'))
    if(raw&&typeof id==='string') {
      ctx.translate(45,55)
      ctx.scale(1.9,1.9)
      partBundle(id,4)
    } else if(raw) {
      ctx.translate(45,69)
      const scale=id===4?2:1.55
      ctx.scale(scale,scale)
      materialLot(id)
    } else {
      ctx.translate(45,[54,63,54,78,78,69,72,72,72][id]??67)
      const scale=id===0||id===2?2.55:id===3?2.4:id>=classicCount?2:2.1
      ctx.scale(scale,scale)
      goods(id,0,0,0,.7)
    }
    setup(before)
    const sample={canvas},art=!raw&&assets[productArt(id,edition)]
    if(art&&!art.naturalWidth) return sample
    prototypes.set(key,sample)
  }
  return prototypes.get(key)
}
function localProductImage(id,edition,name) {
  const src=assets[name].getAttribute('src')
  let crop,clip=''
  if(name==='jahrgaenge') crop=compactFrames[edition].crop
  if(name==='verkehrstechnik') crop=transportFrames[id===11?'bike':'ship'].crop

  // Neighbouring rows interlock around the wheels and roof. Use the same outlines as vehicleFrame.
  if(name==='spedition'||name==='strassenverkehr') {
    const truck=name==='spedition'
    const rows=truck?carrierRows:streetRows
    const row=truck?Number(edition>=2015):Number(edition!=='saloon')
    const outline=rows[row].concat([...rows[row+1]].reverse())
    const w=rows[row].at(-1)[0]
    const ys=outline.map(p=>p[1]),top=Math.min(...ys),h=Math.max(...ys)-top
    crop=[edition==='sport'?w:0,top,w,h]
    clip=';clip-path:polygon('+outline.map(([x,y])=>100*x/w+'% '+100*(y-top)/h+'%').join(',')+')'
  }
  if(!crop) return '<img src="'+src+'" alt="" style="object-fit:contain">'

  // CSS can display a single frame of a file:// sprite sheet without reading pixels.
  const [x,y,w,h]=crop
  const [width,height]=name==='jahrgaenge'?[1024,1536]:name==='strassenverkehr'?[1254,1254]:[1536,1024]
  const pos=(n,d)=>d?100*n/d:50
  const style='background:url('+src+') '+pos(x,width-w)+'% '+pos(y,height-h)+'% / '+width*100/w+'% '+height*100/h+
    '% no-repeat;transform:scaleY('+h/w+')'+clip
  return '<img src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'/%3E" style="'+style+'" alt="">'
}
function sampleImage(id,raw) {
  // Local PNG files can be displayed but cannot be read back through a file:// canvas.
  const edition=raw?0:productEdition(id)
  const name=!raw&&productArt(id,edition)
  if(name&&location.protocol==='file:'&&!assets[name].src.startsWith('data:')) return localProductImage(id,edition,name)
  const sample=goodsSample(id,raw)
  sample.src??=sample.canvas.toDataURL()
  return '<img src="'+sample.src+'" alt="">'
}

function researchTerms(s,id) {
  if(s.research?.id===id) return 'Noch '+labDuration(s,id)+' Mon.'
  if(hasTech(s,id)) return standardTechnology(s,id)?'✓ '+standardLabel(s,id):'✓ Serienreif'
  if(waitForStandard(s,id)) return standardLabel(s,id)
  return 'Ab '+researchYear(s,id)+' · '+mark(researchQuote(s,id).cost)+' · '+labDuration(s,id)+' Mon.'
}
