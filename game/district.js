'use strict'

// The illustrated catalogue also supplies window and shortcut art outside the five permanent tools.
const toolList=[['plan','Bauen'],['constraints','Engpässe'],['overlays','Ansichten'],['fleet','Transport'],['region','Umgebung']]
const toolIcons=[
  ['plan','Bauen','<g transform="translate(24 21) rotate(40)"><path fill="#b66934" d="M-3-7H3L4 18Q4 21 1 21H-1Q-4 21-4 18Z"/><path stroke="#f8be74" d="M-1 0L-1.6 17"/><path fill="#879ca8" d="M-10-13H5Q14-13 18-3L9-6H6L4-3H-4L-6-6H-10Z"/><path fill="#c6d6d9" d="M-14-14H-9V-4H-14Z"/><path stroke="#e1edef" d="M-6-11H5"/></g>'],
  ['machines','Maschinen','<circle fill="#f5b22d" cx="34" cy="13" r="10"/><path d="M6 28L33 26L44 32L19 38L6 35Z" fill="#4c9567"/><path fill="#4b9e77" d="M8 32V10Q8 4 14 4H31Q35 4 35 9V16H20V25H34V32Z"/><path fill="#bbc9c1" d="M23 16H31V21H23ZM20 25H36V29H20Z"/><circle cx="14" cy="11" r="3" fill="#ffdb72"/>'],
  ['cargo','Logistik','<path fill="#ffc141" d="M5 26H35V32H5ZM7 26V9H23L28 26Z"/><path fill="#b3dfec" d="M12 13H20L24 23H12Z"/><path fill="#748a98" d="M30 30V5H33V27H46V30Z"/><path fill="#d78b4b" d="M34 15H45V27H34Z"/><path d="M35 16L44 26M44 16L35 26"/><circle fill="#445267" cx="11" cy="31" r="5"/><circle fill="#445267" cx="27" cy="31" r="5"/>'],
  ['ways','Wege','<path d="M2 27L23 14L15 10L27 3L46 13L13 35Z" fill="#858694"/><path fill="none" stroke="#fff1ba" stroke-width="2.7" stroke-dasharray="6 4" d="M8 31L34 14L21 7"/><path fill="#fcbd32" d="M34 22L39 35H29Z"/><path d="M27 36H42M32 30H36"/>'],
  ['constraints','Engpässe','<path fill="#d6812c" d="M22 4Q24 1 27 5L46 33Q48 38 42 38H6Q1 38 3 33Z"/><path fill="#ffda59" d="M22 3Q24 0 26 3L45 32Q47 35 42 35H5Q1 35 3 32Z"/><path fill="none" stroke="#fff4b6" stroke-width="2.5" d="M8 30L23 7"/><path fill="#46281c" d="M21 13Q24 10 27 13L26 23H22Z"/><circle fill="#45281a" cx="24" cy="29" r="2"/>'],
  ['overlays','Ansichten','<path fill="#75b991" d="M2 25L24 15L46 25L24 37Z"/><path fill="#e7ae4c" d="M2 18L24 8L46 18L24 30Z"/><path fill="#9cd8d7" d="M2 12L24 2L46 12L24 24Z"/><path d="M13 13L20 9L27 14L36 10" fill="none" stroke-width="3"/>'],
  ['hall','Halle','<path fill="#ed9655" d="M4 14L18 6L43 14V30L29 37L4 26Z"/><path fill="#904b37" d="M29 36V19L44 11V29Z"/><path fill="#8caeb7" d="M2 12L17 3L45 11L29 21Z"/><path d="M10 11L21 5M17 14L28 7M24 17L35 10"/><path fill="#4a888e" d="M11 30V19L21 23V34Z"/>'],
  ['safe','Schutz','<path fill="#ffc33a" d="M4 25Q4 7 22 6Q41 6 41 25L46 28Q33 40 4 32L2 29Z"/><path fill="#ffe997" d="M16 20L17 5Q21 2 26 5L27 19"/><path d="M5 26Q24 31 41 25" fill="none"/><path d="M11 13L13 21M34 13L32 21"/>'],
  ['fleet','Fuhrpark','<path fill="#e68042" d="M2 8H28V28H2Z"/><path fill="#e1533e" d="M28 13H38L45 22V31H28Z"/><path fill="#a5d6e5" d="M32 16H37L41 22H32Z"/><path fill="#556272" d="M2 28H28V32H2Z"/><circle fill="#678190" cx="11" cy="31" r="5"/><circle fill="#678190" cx="36" cy="31" r="5"/><path d="M8 10V26M22 10V26"/>'],
  ['region','Werke','<path fill="#82c98c" d="M3 9L17 4L31 9L45 4V31L31 36L17 31L3 36Z"/><path fill="none" d="M17 5V31M31 10V35"/><path fill="#fff3cd" d="M4 23L19 15L33 23L44 14V19L32 29L19 21L4 29Z"/><path fill="#ed6044" d="M22 11A8 8 0 1 1 38 11Q38 16 30 25Q22 16 22 11Z"/><circle fill="#fff2b0" cx="30" cy="11" r="3"/>'],
  ['district','Bauland','<path fill="#92c85c" d="M2 25L22 13L46 25L24 37Z"/><path fill="#c38748" d="M22 30V6H26V30Z"/><path fill="#f3ae47" d="M7 6H42V21H7Z"/><path d="M10 9H39V18H10Z" fill="#ffefb9"/><path d="M15 13H21M25 13H34"/>']
]
const toolGroups={
  hall:['hall','wall','door','store','seat','gen','transformer','spares'],
  machines:['press','bench',...Object.keys(departments),'control'],
  ways:['path','wall','road','door','fence'],
  cargo:['buffer','dock','store','conveyor','crane'],
  safe:['fence',...rescueGear,'fan','duct','stack','filter','well','treatment','gen','seat']
}
function toolMark(key) {
  return '<svg viewBox="0 0 48 40" aria-hidden="true" fill="#ffeab9" stroke="#172c3f" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">'+toolIcons.find(i=>i[0]===key)[2]+'</svg>'
}

const areaTitles={groupDesk:'Konzernübersicht',management:'Geschäftsführung',invest:'Investitionsvergleich',land:'Industriegrundstücke',component:'Vorfertigung',water:'Hafen & Umwelt',rail:'Gleisanschluss',catalog:'Produktkatalog',region:'Umgebung',plant:'Betriebsbesuch',fleet:'Transport',tender:'Ausschreibungen',parts:'Vorfertigung'}
Object.assign(titles,areaTitles)
let siteIndex=1,siteTool=-1,offerValue=0,fromSite=1,toSite=0,shippingMaterial=0,vehicleIndex=0,activeGroup=''
function isNetworkPanel(id) {return Object.hasOwn(areaTitles,id)}
function networkPanel(id,s,win) {
  if(id==='groupDesk') return groupPanel(s,win?.groupPage)
  if(id==='land') return landPanel(s)
  if(id==='management') return managementPanel(s,win)
  if(id==='invest') return investmentPanel(s)
  if(id==='component') return componentPanel(s)
  if(id==='rail') return railPanel(s)
  if(id==='water') return waterPanel(s)
  if(id==='catalog') return catalogPanel(s)
  if(id==='region') return regionPanel(s)
  if(id==='plant') return plantPanel(s,plantAt(s,siteIndex))
  if(id==='fleet') return fleetPanel(s,win)
  if(id==='parts') return partsPanel(s)
  return tenderPanel(s)
}

// The map and the active tool form one dialog. Keep panning, zoom and tool switching inside it.
let toolView=null
function toolModal(button) {
  const area=world.parentElement
  // Keep the live map pausable without reopening the other business windows.
  const watch=button?.dataset.tool==='constraints'
  document.querySelector('header').inert=!!button&&!watch
  for(const el of document.querySelectorAll('header > :not(.speeds)')) el.inert=watch
  for(const el of document.querySelectorAll('footer,#notifications,#nextNotice')) el.inert=!!button
  if(!button) {
    for(const attr of ['role','aria-modal','aria-label']) area.removeAttribute(attr)
    return
  }
  area.setAttribute('role','dialog')
  area.setAttribute('aria-modal',String(!watch))
  area.setAttribute('aria-label',button.getAttribute('aria-label'))
}

// Only an explicit navigation action (such as visiting a plant) keeps the new destination.
function leaveTool(restore=true) {
  if(!toolView) return
  const {before,layer,tracking,windows,button,key}=toolView
  toolView.lit?.classList.remove('lit')
  toolView=null
  activeGroup=''
  toolModal()
  if(restore||key!=='overlays') overlay=layer
  if(restore) {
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
  const parent=key==='land'||key==='district'?'region':toolGroups[key]?'plan':key
  return $('#tools [data-tool="'+parent+'"]')
}
function openTool(key) {
  if(state.lost||floorPlan||decisionDesk.open||key==='plan'&&state.remodel) return
  if(key==='constraints'&&toolView?.key===key) {
    leaveTool()
    return updateUI(true)
  }
  closeDealMenu()
  clearPlanTool()
  leaveTool()
  updateTools()
  const windows=[...panels.children]
  const button=toolButton(key)
  toolView={key,button,windows,before:cameraPosition(),layer:overlay,tracking:following}
  panels.replaceChildren()
  panels.layoutKey=null
  following=null
  overlay='Keine'
  toolModal(button)
  if(key==='plan') return startPlanner()

  // Each palette previews the relevant part of the factory before an item is selected.
  if(toolGroups[key]) {
    activeGroup=key
    overlay={ways:'Verkehr',machines:'Wartung',safe:'Gefahren'}[key]||'Keine'
  } else {
    if(key==='overlays') overlay=toolView.layer==='Keine'?suggestedView(state):toolView.layer
    openPanel(key)
  }
  updateUI(true)
  const dialog=activeGroup?$('#toolcard'):$('#win-'+key)
  frameTool(dialog)
  dialog.querySelector('[data-action=close],[data-choice=close]').focus({preventScroll:true})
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

  // Repaint even when paused, but only when crossing a register row boundary.
  for(const event of ['pointerover','pointerout']) world.parentElement.addEventListener(event,e=>{
    if(!toolView||building||e.pointerType==='touch') return
    const row=e.target.closest('[data-map]')
    if(!row||row.contains(e.relatedTarget)) return
    toolView.hoverRow=event==='pointerover'?row:null
    updateMapHover()
  })
  window.addEventListener('resize',()=>{
    if(!toolView||toolView.placing) return
    const dialog=activeGroup?$('#toolcard'):$('#win-'+toolView.key)
    if(dialog) frameTool(dialog)
  })
  toolbar.innerHTML=toolList.map(([key,label])=>{
    const attrs=key==='plan'?'id="planToggle" aria-controls="planner catalogue"':'aria-haspopup="dialog"'
    return '<button type="button" data-tool="'+key+'" '+attrs+' aria-label="'+label+'">'+toolMark(key)+'<span>'+label+'</span></button>'
  }).join('')
  // A live bid has a separate focusable target. The map button always opens the surroundings.
  toolbar.insertAdjacentHTML('beforeend','<button id="auctionShortcut" data-panel="land" aria-label="Bauland" hidden>⚑</button>')
  toolbar.onclick=e=>{
    if(e.target.closest('#auctionShortcut')) {
      e.stopPropagation()
      if(!state.network.auction) return
      selectedLot=state.network.auction.id
      return floorPlan?switchPlannerTool('land'):openTool('land')
    }
    const key=e.target.closest('button')?.dataset.tool
    if(!key) return
    if(floorPlan) return switchPlannerTool(key)
    openTool(key)
  }
  $('#toolcard').onclick=e=>{
    const choice=e.target.closest('button')?.dataset.choice
    if(!choice||state.lost) return
    activeGroup=''
    if(!buildables[choice]) {
      // Restore the desktop before opening the window linked from a temporary palette.
      leaveTool()
      if(choice.startsWith('unlock:')) readTechnology(+choice.slice(7))
      else if(choice!=='close') openPanel(choice)
      if(choice==='water') focusHarbor()
    } else {
      // Removing the palette frees up the whole canvas. Respect any manual pan or zoom.
      if(toolView&&Object.entries(toolView.framed).every(([k,v])=>camera[k]===v)) {
        Object.assign(camera,toolView.before)
        projectCamera()
        if(!inDistrictView(6,5,0)) showSite(0)
      }
      beginConstruction(choice)
    }
    updateUI(true)
  }
}

function updateTools() {
  // A placement keeps the return position until the build is finished or cancelled.
  if(toolView&&!floorPlan) {
    if(state.lost) leaveTool(false)
    else if(building&&!toolView.placing) {
      toolView.placing=true
      toolModal()
    } else if(!building&&!activeGroup&&!$('#win-'+toolView.key)) leaveTool(!!toolView.placing)
  }
  if(!building) project=null
  planBoard()
  buildInstructions()
  $('#buildActions').hidden=!building
  $('#turnPiece').hidden=!canRotate()
  const key=floorPlan?'plan':building==='plot'?'region':
    toolView?.button.dataset.tool||activeGroup||Object.keys(toolGroups).find(k=>toolGroups[k].includes(building))
  const card=$('#toolcard')
  const current=toolButton(key)
  const bid=$('#auctionShortcut')
  bid.hidden=!state.network.auction
  if(!bid.hidden) bid.setAttribute('aria-label',tr('Bauland')+' · '+tr('Auktion'))
  for(const b of document.querySelectorAll('#tools [data-tool]')) {
    b.classList.toggle('active',b===current)
    const expanded=String(b.dataset.tool==='plan'?!!floorPlan:b===toolView?.button&&!building)
    if(b.getAttribute('aria-expanded')!==expanded) b.setAttribute('aria-expanded',expanded)
  }
  card.hidden=!activeGroup
  if(!activeGroup) return
  const label=toolIcons.find(t=>t[0]===activeGroup)[1]
  const tools=toolGroups[activeGroup].filter(type=>listedForConstruction(state,type)).map(type=>buildOption(state,type,true))
  const html='<div class="title">'+label+'<button data-choice="close" aria-label="Schließen">×</button></div>'+
    '<div class="build-tip">Erst beim Platzieren bezahlst du. Grün zeigt freie Bauplätze.</div>'+
    (activeGroup==='cargo'?'<button data-choice="production">Materialfluss &amp; Engpässe</button><button data-choice="rail">Gleisanschluss</button><button data-choice="water">Hafen &amp; Umwelt</button>':'')+
    (activeGroup==='machines'?'<button data-choice="catalog">Produktkatalog</button>':'')+
    (activeGroup==='safe'?'<button data-choice="safety">Arbeitsschutz</button><button data-choice="water">Hafen &amp; Umwelt</button>':'')+tools.join('')
  if(card.lastHTML!==html) {
    card.innerHTML=html
    translateTree(card)
    addHintButton(card.querySelector('.title'))
    drawBuildSamples(card,state)
    card.lastHTML=html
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
  offerValue=p.counter||remainingPrice(p)
  openPanel('plant')
}

function pointedParcel(id) {
  return id?.startsWith('parcel:')?Number(id.slice(7)):plotAt(...tileUnderPointer())
}

// Preview a layer without changing the saved layer, the findings or the camera.
function visibleLayer() {
  const view=toolView
  return view?.key==='overlays'&&!building&&mapModes.includes(view.hover)?view.hover:overlay
}

// The original machines and storeroom predate the build catalogue.
function paletteObject(s,id) {
  let o
  if(id.startsWith('obj:')) o=s.objects[+id.slice(4)]
  else if(id.startsWith('press')) o=s.presses[+id.slice(5)]
  else if(id.startsWith('table')) o=s.fittings[1+Number(id.slice(5))]
  else if(id==='storage') o=s.fittings.find(o=>o.type==='shed')
  if(o&&!o.removed&&toolGroups[activeGroup].includes(paletteType(o))) return o
}
function paletteType(o) {
  return o.type==='shed'?'store':o.type||'press'
}

function mapTarget(view,hit) {
  const id=hit?.id
  if(view.key==='district') {
    const index=pointedParcel(id)
    return index<0?null:index
  }
  if(activeGroup) {
    if(id) return paletteObject(state,id)
    const [x,y]=tileUnderPointer()
    if(x===5&&(activeGroup==='ways'||activeGroup==='hall')) {
      if(state.doors.has(y)) return 'door'
      if(fixedWall(state,x,y)) return 'wall'
    }
    return null
  }
  if(view.key==='overlays') return overlay==='Wartung'&&id?.startsWith('press')?id:null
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
  const panel=activeGroup?$('#toolcard'):$('#win-'+view.key)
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
  if(toolView?.key==='constraints') return !/^(press[01]|table[01]|cart|order|storage|obj:\d+|worker:\d+)$/.test(id)

  // The regional register also links to the town hall and its two public sites.
  if(toolView?.key==='region'&&id==='mayor') return false
  if(toolView&&!['region','fleet','land'].includes(toolView.key)) return true
  if(id==='fleet'&&pointer.over?.trip) {
    openFreight(pointer.over.trip,routeKey(pointer.over.trip))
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
      '<small>'+unitMark(price)+'</small>','shares:'+points,s.money<price||p.offer)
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
  if(!['region','land','district','fleet'].includes(view?.key)||win?.dataset.kind!==view.key) return
  if(selected!=null) view.chosen=selected
  return {view,win,top:win.querySelector('.content').scrollTop,position:cameraPosition(),tracking:following,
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
  panels.replaceChildren(page.win)
  toolModal(toolView.button)
  panels.layoutKey=null
  Object.assign(camera,page.position)
  projectCamera()
  sceneDirty=true
  updateUI(true)
  page.win.querySelector('.content').scrollTop=page.top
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
    const actions=group(button('Zeigen','locate:'+p.id),button(p.owned?'Verwalten':'Verhandeln','visit:'+p.id),
      p.owned?managementLink(p.id):button('Anteile kaufen','stakeAt:'+p.id,!!p.offer))
    return '<div data-map="'+p.id+'" class="siteLine'+(toolView?.chosen===p.id?' chosen':'')+'" style="border-color:'+site.color+'">'+siteHeading(site)+town+
      row(siteOutput(site),status)+(rivalStatus(p)?row('Aktuell',rivalStatus(p)):'')+
      (p.director?row('Werksleitung',directorName(site)):'')+
      row('Betriebsrendite p. a.',returnLabel(s,p))+(holding(p)?row('Beteiligung',holding(p)+' %'):'')+actions+'</div>'
  }).join('')
}

function regionPanel(s) {
  const plants=s.network.plants
  return '<div class="maphead">'+toolMark('region')+'<div><b>Industrieatlas · '+year(s)+'</b><br>'+plants.filter(p=>p.owned).length+' von '+plants.length+' Betrieben übernommen</div></div>'+
    group(button('Stammwerk','locate:0'),link('Bauland','district'),button('Übersicht','wide'))+
    group(link('Konzernübersicht','groupDesk'),button('Übernahmekandidaten','groupView:bids'),managementLink())+
    atlasPlots(s)+(s.visit?link('Geschäftsbesuch','visit'):'')+
    constructionPanel(s)+atlasPlants(s,true)+atlasPlants(s,false)+magnateProgress(s)+
    group(link('Rathaus','mayor'),button('Anwesen','focusEstate'),link('Hafen & Umwelt','water'),link('Gleisanschluss','rail'),
      link('Werksverkehr','fleet'),link('Ausschreibungen','tender'))
}

// Stock and a proposed internal supply chain are available immediately. Only settled profit is a result.
function acquisitionSheet(s,p,site) {
  if(!p.owned||p.bought===undefined) return ''
  const supply=site.product===undefined
  const output=supply?p.stock[site.material]:p.finished
  const reported=s.month>p.bought&&p.profit!=null
  return '<section class="acquisition">'+
    '<b>'+site.name+' · '+holding(p)+' %</b>'+
    row(siteOutput(site),output+' Stück')+
    row(reported?'Monatsergebnis':'Seit Übernahme',unitMark(reported?p.profit:p.net))+
    partnership(s,p)+group(managementLink(p.id),link('Konzernübersicht','groupDesk'))+'</section>'
}

function worksToolButton(station) {
  const {name,index}=station
  return button(String(index+1).padStart(2,'0')+' · '+name,'worksFocus:'+index)
}

function stationPanel(s,p,site,stations) {
  const station=stations[siteTool]
  if(!station) return row('Halle · '+worksSize(site,activeHalls(s,p)),'Maschinen · '+stations.length)
  if(!stagedWorkshop(p)) return row(worksToolButton(station),worksStatus(s,p,station))+
    button('Werk zeigen','locate:'+p.id)
  const tool=p.shop?.tools[siteTool]
  const next=stations.filter(other=>other.input===siteTool).map(worksToolButton)
  if(partLists[site.product].includes(station.type)) next.push(button('Endmontage','locate:'+p.id))
  const input=station.input<0?products[site.material].material:worksToolButton(stations[station.input])
  const progress=Math.floor((tool?.progress||0)*100)
  return '<div class="siteLine" style="border-color:'+site.color+'">'+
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

// The previous owner can stay on. Newly founded branches have a local candidate of their own.
function directorName(site) {
  return site.owner||['Eva Schicht','Paul Bolz','Hanna Werk','Fritz Hebel','Ida Kern','Leo Stahl',
    'Rita Niete','Jan Winkel','Rosa Dorn','Gerd Draht','Anni Kurbel','Ben Bach','Clara Kern'][site.id-100]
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
    row(button('Selbst leiten','managePlant:off'),salary)+'</section>'
}

function plantIntro(s,p,site) {
  const director=p.owned?directorPanel(s,p,site)+(p.bought===undefined?managementLink(p.id):''):''
  if(!sites[p.id]&&!p.founder) return '<div class="maphead">'+toolMark('region')+'<div><b>'+site.name+'</b><br>'+companyLabel(s.identity)+'</div></div>'+
    director+row('Betriebsrendite p. a.',returnLabel(s,p))
  const greeting=p.owned?director:
    speech('<img class="manager" src="'+portrait(site.look,site.look)+'" alt="">',site.owner+' · '+site.name,
      p.offer?'Ich rechne das kurz nach. Hat jemand den Bleistift gesehen?':
      p.counter?'Für '+mark(p.counter)+' gehört Ihnen die ganze Firma. Den Bleistift behalte ich.':site.greeting)
  return greeting+producerLine(s,p)+rivalPanel(s,p)+(sites[p.id]?visitLinks(s,p.id):'')+stakePanel(s,p)
}

function plantPanel(s,p) {
  if(privateTalk?.p===p&&!p.owned) return insiderPanel(s,p,privateTalk)
  const site=siteFor(p),m=site.material
  const final=site.product!==undefined
  const access=boycottPanel(s,p)+worksAccessPanel(s,p),overview=plantIntro(s,p,site)+(s.chronicle?diaryAside(s,e=>e.site===p.id):'')
  if(!canSeeWorks(s,p)) return access+overview+plantBidPanel(s,p,site)

  // Only a visitor or owner can see work in progress, costs and the layout.
  const stations=worksPlan(site).stations
  const intro=acquisitionSheet(s,p,site)+access+stationPanel(s,p,site,stations)+overview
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
    (final?row('Bearbeitung',unitMark(plantUnitFee(m))):'')+plantBidPanel(s,p,site)

  // Production and dispatch controls require a majority stake.
  const inventory=p.stock.map((qty,i)=>qty?row(products[i].material+' × '+qty,button('Verkaufen · '+mark(depotProceeds(s,i,qty)),'depotSale:'+i)):'').join('')
  if(final) {
    const sale=plantSale(s,p)
    const partner=product=>allPlants(s).find(other=>other.owned&&siteFor(other).product===product)?.id
    const supply=m===10?partner(9)||0:0
    const furniture=m===9?partner(10):null
    const stopped=p.shop?.tools.findIndex(tool=>tool.paused&&tool.progress<1)??-1
    const hold=p.director?directorPlan(s,p,site).hold:''
    const status=!p.open?'Ruhend':stopped>=0?worksToolButton(stations[stopped])+' · Ausgeschaltet':
      p.started?'Fertigung läuft':hold?hold:
      depotSpace(s,p.id)<=0&&!p.stock[m]?'Ziellager voll':
      !p.stock[m]&&(!p.sourceLocal||!s.available[m])?'Material fehlt':s.money<plantUnitFee(m)+(p.stock[m]?0:s.materials[m])?'Geld fehlt':'Bereit'
    return intro+row(status,Math.floor(p.work*100)+' %')+meter(p.work*100)+
      row(products[m].material,p.stock[m]+' · '+inbound(s,p.id,m)+' unterwegs')+
      row(products[m].name,p.finished+' Stück')+row('Offene Nachfrage',p.nextSales+' Stück')+
      row('Verkaufspreis',unitMark(s.prices[m]))+
      group(button('Verkaufen · '+unitMark(sale.revenue),'finishedSale',!sale.qty),button((p.wholesale?'✓ ':'')+'Monatsverkauf','wholesale'))+
      group(button((p.sourceLocal?'✓ ':'')+'Vor Ort zukaufen','sourceLocal'),button('Anlieferung planen','feedPlant:'+supply),
        furniture?button('Holz zur Möbelfabrik','plankRoute:'+furniture):'',button(p.open?'Stilllegen':'Anfahren','runPlant',!!p.rival?.incident))+
      paragraph('Zuerst gehen Sendungen an eigene Werke ab. Die Automatik verkauft den Rest bis zur Nachfragegrenze.')+
      info+row('Zukauf je Stück',unitMark(s.materials[m]))+row('Bearbeitung',unitMark(plantUnitFee(m)))+
      row('Zuletzt gefertigt',p.output)+row('Verkaufte Stücke',p.sold)+row(sites[p.id]?'Seit Übernahme':'Seit Eröffnung',unitMark(p.net))+
      expansion+
      chain+group(button('Werk zeigen','locate:'+p.id),link('Werkskarte','region'))+inventory
  }
  return intro+info+row('Zuletzt gefertigt',p.output)+row('Seit Übernahme',mark(p.net))+
    group(button('Transport planen','shipFrom:'+p.id),button(p.open?'Stilllegen':'Anfahren','runPlant',!!p.rival?.incident),button((p.wholesale?'✓ ':'')+'Überschüsse verkaufen','wholesale'))+
    (p.director?paragraph('Zuerst gehen Sendungen an eigene Werke ab. Die Automatik verkauft den Rest bis zur Nachfragegrenze.'):
      paragraph('Automatik verkauft den Bestand über '+site.lot+' Stück. '+(m?'Angeliefertes Weißblech spart je 0,92 M.':'')))+
    (inventory||paragraph('Das Lager ist leer.'))+expansion+chain+
    group(button('Werk zeigen','locate:'+p.id),link('Werkskarte','region'))
}

function plantBidPanel(s,p,site) {
  return row(holding(p)?'Restanteile':'Richtpreis',mark(remainingPrice(p)))+
    (site.product!==undefined?row('Verkaufspreis',unitMark(s.prices[site.product])):'')+
    (p.offer?row('Angebot liegt vor',mark(p.offer.amount)+' · '+countdown(p.offer.reply-s.time)+' s'):
      '<div class="bid">'+row('Dein Angebot',mark(offerValue))+
      group(...[-50,-10,10,50].map(n=>button((n<0?'−':'+')+Math.abs(n),'adjust:'+n,offerValue+n<10)),button('Richtpreis','ask'))+
      (p.counter?button('Gegenangebot annehmen · '+mark(p.counter),'counterBid',s.money<p.counter):'')+
      button('Verbindlich bieten · '+mark(offerValue),'bid',s.money<offerValue)+
      paragraph('Bei Zusage gehen Kaufpreis und Werk sofort über. Die Antwort kommt nach vier Spielsekunden.')+'</div>')+
    group(link('Bank','bank'),button('Werk zeigen','locate:'+p.id),link('Werkskarte','region'))
}

function orderExtras(s) {
  const n=s.network
  const progress=n.holiday==='offen'?Math.min(s.delivered,24)+' / 24 bis Dezember · +32 M':n.holiday
  return (s.month<3?row('Weihnachtslos',progress):'')+
    row('Firmenruf',n.reputation+' / 100')+group(link('Kundenkartei','clients'),link('Ausschreibungen','tender'),link('Vorfertigung','parts'))
}
function tenderPanel(s) {
  const t=tenderFor(s),n=s.network
  const clients=Object.entries(n.clients).map(([name,c])=>row(clientLabel(name),(c.orders-c.late)+' von '+c.orders+' pünktlich'))
  return row('Firmenruf',n.reputation+' / 100')+
    (n.round===t.round?paragraph(n.decision+' Nächste Ausschreibung im '+dateAt(3*(t.round+1))+'.'):
      '<div class="letter"><b>'+t.name+'</b>'+paragraph('Wir benötigen '+t.qty+' '+products[t.product].name+' bis '+dateAt(t.due)+'. Wer uns pünktlich beliefert, ist auch bei der nächsten Vergabe gern gesehen.')+
      row('Preis pro Stück',unitMark(t.price))+standingImpact(s,orderPlan(s,t))+group(...[0,5,10].map(v=>button(v?v+' % Nachlass':'Voller Preis','tenderBid:'+v)))+'</div>'+
      paragraph('Lokale Mitbieter konkurrieren um den Auftrag. Bei Zuschlag ist das Angebot verbindlich.'))+
    '<hr>'+link('Kundenkartei','clients')+(clients.join('')||paragraph('Noch keine Aufträge abgerechnet.'))+link('Zum Auftragsbuch','order')
}

// Offer the next real step, whether a neighbouring machine exists, is still locked or needs building.
function processStep(s,type) {
  const [name,cost,tech]=departments[type]
  if(count(s,type)) return button(name+' ↗','showMachine:'+type)
  if(!hasTech(s,tech)) return button('Forschung · '+techniques[tech][0],'upgradePath:'+tech)
  return button('Bauen · '+name+' · '+mark(cost),'construct:'+type,cost>s.money)+
    (cost>s.money?link('Hausbank','bank'):'')
}

// Trace the selected part towards a current customer, then a queued or researchable product.
function partDestination(s,type) {
  const options=machineProducts[type]
  if(!options.length) return ''
  const active=[s.job,...s.lines].find(order=>order&&options.includes(order.product))
  const queued=s.orderQueue.find(order=>options.includes(order.product))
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
  const [,,,part,fee,input]=d.part
  const {status}=d
  const qty=freeParts(s,o.type)
  const waiting=status==='Fach voll'||status==='Wartet auf Abruf'
  const reason=waiting?paragraph(status==='Fach voll'?'Verkauf oder Weiterverarbeitung schafft Platz.':'Just-in-Time · Wartet auf Abruf'):''
  const key=-cell(o.x,o.y)
  return '<section class="machine-sheet">'+
    (input?row('Eingang · '+departments[input][3]+' · '+readyQty(inputLoad(s,key,input)),processStep(s,input)):'')+
    deliveryRows(s,key,o.type)+
    row('Ausgabe · '+part,qty+' / '+partsTarget(s,o.type))+reason+partInventory(s,o.type,true)+
    partDestination(s,o.type)+'</section>'+
    group(o.stopped?'':button('Anhalten','machinePower'),
      status==='Wartung nötig'?'':button('Warten · '+mark(SERVICE_COST),'machineCare',o.health>=99||s.money<SERVICE_COST),
      link('Materialfluss','production'),link('Vorfertigung','parts'))+
    row('Materialkosten',unitMark(fee)+' / Stück')
}

function equipmentDetails(s,o) {
  if(o.type==='transformer') return paragraph(devices.transformer[3])+paragraph(serviceSummary(s,'power'))
  if(o.type==='buffer') return bufferChoices(s,o)
  if(['fan','duct','stack'].includes(o.type)) {
    const info=o.type==='fan'?row('Abluft',connectedFans(s,true).includes(o)?'Angeschlossen':'Anschluss fehlt'):''
    return info+group(button('Leitung prüfen','traceAir'),button('Abluftanlage planen','construct:fan'),link('Ansichten','overlays'))
  }
  return devices[o.type]?paragraph(devices[o.type][3])+(ecoAssets[o.type]?link('Hafen & Umwelt','water'):''):''
}

function partsPanel(s) {
  const n=s.network
  const needs=toolChains[s.product]
  return row('Aktiv',products[s.product].name)+
    paragraph(needs.length?'Je Stück wird ein Teil jeder genannten Sorte gebraucht. Fehlende Teile liefert der Großhandel, solange der Zukauf an ist.':'Für Blechdosen reicht Weißblech. Die erste Schweißerei liefert später Rahmen für Werkzeugkästen.')+
    row('Zukauf je Stück',unitMark(partsCost(s,s.product,0)))+button((n.buyParts?'✓ ':'')+'Fehlende Teile zukaufen','buyParts')+
    button('Produktkatalog','catalog:'+s.product)+Object.entries(departments).filter(([type])=>listedForConstruction(s,type))
      .sort(([a],[b])=>Number(needs.includes(b))-Number(needs.includes(a)))
      .map(([type,[name,cost,skill,item,fee,source]])=>'<hr>'+row(button((needs.includes(type)?'★ ':'')+item+' · '+(n.parts[type]||0),'component:'+type),
        hasTech(s,skill)?button(name+' · '+mark(cost),'construct:'+type,cost>s.money):techLink(skill,'Labor · '+techniques[skill][1]))+
      '<small>'+(source?departments[source][3]+' + ':'')+unitMark(fee)+' je Stück</small>').join('')+
    paragraph('Jede Abteilung braucht eine freie Kraft in der Fertigung und einen freien Zugang.')
}

function networkAction(s,command,arg,win) {
  if(win?.dataset.kind==='boycott') {
    boycottAction(s,win,command,arg)
    return true
  }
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
    case 'visit':case 'stakeAt': {
      const page=atlasPage(i)
      switchWorks(s,i)
      visitSite(i)
      atlasDestination(page)
      if(command==='stakeAt') $('#win-plant .share-sheet')?.scrollIntoView({block:'start'})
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
    case 'shares': {
      const controlled=p.owned
      if(tradeShares(s,p,i)) {
        offerValue=remainingPrice(p)
        if(!controlled&&p.owned) win.querySelector('.content').scrollTop=0
      }
      break
    }
    case 'bid': case 'counterBid': bidForPlant(s,p.id,command==='bid'?offerValue:p.counter);break
    case 'finishedSale': sellFinished(s,p);break
    case 'sourceLocal': if(p.owned) p.sourceLocal=!p.sourceLocal;break
    case 'feedPlant': case 'plankRoute': {
      const from=command==='plankRoute'?p.id:i,to=command==='plankRoute'?i:p.id
      openFreight({from,to,material:siteFor(plantAt(s,to)).material})
      break
    }
    case 'depotSale': sellDepot(s,p.id,i,p.stock[i]);break
    case 'wholesale': if(p.owned) p.wholesale=!p.wholesale;break
    case 'invest': investmentAction(s,arg);break
    case 'managePlant':
      if(arg==='on'||arg==='off') setPlantDirector(s,p,arg==='on')
      break
    case 'runPlant': if(p.owned&&!p.rival?.incident) p.open=!p.open;break
    case 'enlarge': enlargePlant(s,p);break
    case 'shipFrom': openFreight({from:i,to:0});break
    case 'land': buyPlot(s,i);break
    case 'mapLots':
      showDistrict(true)
      building='plot'
      win.remove()
      break
    case 'tenderBid': submitTender(s,i);break
    case 'buyParts': s.network.buyParts=!s.network.buyParts;break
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
function researchSample(id) {
  const product=techProduct(id)
  if(product===null) {
    const key=['ways','cargo','machines','fleet','safe','region','machines','cargo','cargo','fleet'][id-classicCount]
    return toolMark(key)
  }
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
    if(raw) {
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

// Columns denote the three disciplines. Each edge represents a real prerequisite in learn().
const researchGrid=[[1,0],[1,1],[0,1],[0,2],[1,2],[1,3],[1,4],[1,5],[1,6],[2,1],[2,2],[0,3],[2,3],[0,4],[2,4],[0,5],[2,6],[2,5]]
function researchTerms(s,id) {
  if(s.research?.id===id) return 'Noch '+labDuration(s,id)+' Mon.'
  if(hasTech(s,id)) return standardTechnology(s,id)?'✓ '+standardLabel(s,id):'✓ Serienreif'
  if(waitForStandard(s,id)) return standardLabel(s,id)
  return 'Ab '+researchYear(s,id)+' · '+mark(researchQuote(s,id).cost)+' · '+labDuration(s,id)+' Mon.'
}

function techTree(s) {
  const edges=[],cards=[]
  for(const [id,[c,r]] of researchGrid.entries()) {
    const [label,,,,,effect]=techniques[id]
    const ready=hasTech(s,id),inWork=s.research?.id===id
    const issue=techIssue(s,id)
    for(const k of requirements(id)) {
      const [a,b]=researchGrid[k]
      const x=116+a*212,y=b*93+73,X=116+c*212,Y=r*93+1
      const d=r-b>1?'M'+x+' '+y+'v9H'+(a===2?652:4)+'V'+(Y-11)+'H'+(X+(a===2?30:-30))+'v11':'M'+x+' '+y+'v9H'+X+'V'+Y
      edges.push('<path d="'+d+'" stroke="'+(hasTech(s,k)?'#247663':'#a7885b')+'" />')
    }
    const detail=effect||products[id].name
    const status=researchTerms(s,id)
    const title=(issue?issue+' · ':'Erforschen · ')+detail
    cards.push('<button class="tech '+(ready?'ready':inWork?'studying':!issue?'possible':'')+'" style="grid-area:'+(r+1)+'/'+(c+1)+'" aria-description="'+title+'" data-action="research:'+id+'" '+(issue?'disabled':'')+'>'+researchSample(id)+'<strong>'+label+'</strong><span>'+detail+'</span><b>'+status+'</b>'+standardHint(s,id)+'</button>')
  }
  return '<div class="treeIntro"><b>Entwicklungsbüro · '+year(s)+'</b><br>'+
    (s.research?techniques[s.research.id][0]+' in Arbeit · noch '+Math.ceil(s.research.remaining)+' Monate':'Gelb markierte Verfahren können jetzt erforscht werden. Alle Verbindungen von oben müssen grün sein.')+
    (s.research?meter(Math.floor(researchProgress(s)*100)):'')+
    '</div><div class="tree"><svg viewBox="0 0 656 630" preserveAspectRatio="none" fill="none" stroke-width="3">'+edges.join('')+'</svg>'+cards.join('')+'</div>'+
    group(link('Materialfluss','production'),link('Vorfertigung','parts'),link('Forschung einstellen','hire'),link('Aufträge','product'))
}
