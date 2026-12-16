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

const areaTitles={groupDesk:'Konzernübersicht',management:'Geschäftsführung',invest:'Investitionsvergleich',land:'Industriegrundstücke',component:'Bauteile',water:'Hafen & Umwelt',rail:'Gleisanschluss',catalog:'Produktkatalog',region:'Umgebung',plant:'Betriebsbesuch',fleet:'Transport',tender:'Ausschreibungen',parts:'Vorfertigung'}
Object.assign(titles,areaTitles)
let siteIndex=1,siteTool=-1,offerValue=0,fromSite=1,toSite=0,shippingMaterial=0,vehicleIndex=0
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
  if(id==='region') return regionPanel(s,win?.atlasTab)
  if(id==='plant') return plantPanel(s,plantAt(s,siteIndex))
  if(id==='fleet') return fleetPanel(s,win)
  if(id==='parts') return partsPanel(s,win)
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
  const {before,layer,tracking,windows,button}=toolView
  toolView.lit?.classList.remove('lit')
  toolView=restore?toolView.parent:null
  toolModal(toolView?.button)
  overlay=layer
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
  if(key==='overlays') return toggleLayerMenu()
  if(toolGroups[key]) {
    if(!floorPlan) openTool('plan')
    if(floorPlan) showCategory(key)
    return
  }
  if(state.lost||floorPlan||decisionDesk.open||key==='plan'&&state.remodel) return
  if(key==='constraints'&&toolView?.key===key) {
    leaveTool()
    return updateUI(true)
  }
  closeDealMenu()
  clearPlanTool()

  // A plan may temporarily borrow the map from the land office or a route register.
  const parent=key==='plan'?toolView:null
  if(!parent) leaveTool()
  updateTools()
  const windows=[...panels.children]
  const button=toolButton(key)
  toolView={key,button,parent,windows,before:cameraPosition(),layer:overlay,tracking:following}
  panels.replaceChildren()
  panels.layoutKey=null
  following=null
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
  $('#turnPiece').hidden=!canRotate()
  const key=floorPlan?'plan':toolView?.button.dataset.tool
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
    const expanded=String(b.dataset.tool==='plan'?!!floorPlan:b===toolView?.button&&!building)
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
  const hardware=q?back+'<strong translate="no">'+retrofitHeading(q)+'</strong>'+retrofitOffer(s,q,win):''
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
function tenderPanel(s) {
  const t=tenderFor(s),n=s.network
  const clients=Object.entries(n.clients).map(([name,c])=>row(clientLabel(name),(c.orders-c.late)+' von '+c.orders+' pünktlich'))
  return row('Firmenruf',n.reputation+' / 100')+
    (n.round===t.round?paragraph(n.decision+' Nächste Ausschreibung im '+dateAt(3*(t.round+1))+'.'):
      '<div class="letter"><b>'+t.name+'</b>'+businessCard(sampleImage(t.product,false),t.qty+' × '+products[t.product].name,
        '<span>Lieferfrist</span> · '+dateAt(t.due),unitMark(t.price)+' je Stück')+
      paragraph('Wer uns pünktlich beliefert, ist auch bei der nächsten Vergabe gern gesehen.')+
      standingImpact(s,orderPlan(s,t))+group(...[0,5,10].map(v=>button('<span>'+(v?v+' % Nachlass':'Voller Preis')+
        '</span><strong>'+unitMark(tenderPrice(t,v))+'</strong>','tenderBid:'+v)))+'</div>'+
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
      status==='Wartung nötig'?'':button('Warten · '+mark(SERVICE_COST),'machineCare',o.health>=99||s.money<SERVICE_COST),
      link('Materialfluss','production'),link('Vorfertigung','parts'))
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
  const to=note?.proposal!=null?undefined:focus&&order!==s.job?order.id:0
  const needs=partLists[id],tools=toolChains[id]
  const highlighted=focus&&needs.find(key=>machineChain(key).includes(focus.type))
  const list=highlighted?[highlighted,...needs.filter(t=>t!==highlighted)]:needs
  const other=Object.keys(departments).filter(type=>!tools.includes(type)&&listedForConstruction(s,type))
  const controls=row('Produkt',button(product,'catalog:'+id))+
    (rawSlots[id]?paragraph('Eigene Sätze ersetzen die Lieferung Stück für Stück.'):'')+
    (needs.length?row('Zukauf je Stück',unitMark(partsCost(s,id,to))):
      paragraph('Für Blechdosen reicht Weißblech. Die erste Schweißerei liefert später Rahmen für Werkzeugkästen.'))+
    group(button((s.network.buyParts?'✓ ':'')+'Fehlende Teile zukaufen','buyParts'))
  const sections=list.map(type=>{
    const recommended=type===highlighted
    const chain=machineChain(type)
    const title=recipeInputName(id,type)
    const q=payback(s,id,type,note?.proposal!=null?s.contracts[id]:focus?.order||s.job||s.contracts[id])
    const next=recommended&&q.extra>0?q.missing[0]:null
    const comparison='Zukauf / Eigenfertigung'+(recommended?' · '+unitMark(q.buying)+' / '+unitMark(q.unit):'')
    return '<section class="part-chain'+(recommended?' part-focus':'')+'" data-output="'+type+'">'+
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
    case 'visit':case 'stakeAt': {
      const page=atlasPage(i)
      switchWorks(s,i)

      // The atlas still owns the original desk. Do not offer its windows as the visit's back button.
      if(page) panels.replaceChildren()
      visitSite(i)
      atlasDestination(page)
      if(command==='stakeAt') $('#win-plant .share-sheet')?.scrollIntoView({block:'start'})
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
    case 'sourceLocal': if(p.owned) p.sourceLocal=!p.sourceLocal;break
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
    case 'wholesale': if(p.owned) p.wholesale=!p.wholesale;break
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
    case 'buyParts': s.network.buyParts=!s.network.buyParts;break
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

function researchTerms(s,id) {
  if(s.research?.id===id) return 'Noch '+labDuration(s,id)+' Mon.'
  if(hasTech(s,id)) return standardTechnology(s,id)?'✓ '+standardLabel(s,id):'✓ Serienreif'
  if(waitForStandard(s,id)) return standardLabel(s,id)
  return 'Ab '+researchYear(s,id)+' · '+mark(researchQuote(s,id).cost)+' · '+labDuration(s,id)+' Mon.'
}
