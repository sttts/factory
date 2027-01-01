'use strict'

let floorPlan=null
function worksite() { return floorPlan?.draft||state }
function initPlan() {
  // Planning skips the normal window refresh. Keep both conversations and celebrations for the return.
  hideCall()
  setPartyHidden(true)
  for(const panel of planWindows) {
    resetDialogPosition(panel)
    panel.classList.remove('raised')
  }
  floorPlan={...newRemodel(state),catalogue:true,category:camera.width>=800?'all':null,
    folded:camera.width<800&&camera.height>camera.width}
  document.body.classList.add('planning')
  clearPlanTool()
  reviewPlan()
}
function startPlanner(target) {
  if(!floorPlan) openTool('plan')
  if(!target||!preparePlan()) return
  const {fittings,objects,presses}=worksite()
  const original=state.objects.indexOf(target)
  const part=target.fixture!==undefined?fittings[target.fixture]:target.type?objects.find(o=>o.lot===original):presses[state.presses.indexOf(target)]
  selectMove(part)
  updateUI(true)
}

// Opening another category leaves even the unconfirmed connector pins intact.
function preparePlan() {
  if(!floorPlan) openTool('plan')
  if(!floorPlan||floorPlan.confirmExit) return false
  if(floorPlan.visit) resumePlan(true)
  if(project?.positions.length) {
    placementError='Verbindung zuerst abschließen oder abbrechen.'
    updateUI(true)
    return false
  }
  clearPlanTool()
  floorPlan.catalogue=false
  floorPlan.folded=false
  pointer.x=pointer.y=-1
  return true
}

// Fixed sites and suggested repairs go into the same undo history as a painted row.
function planFixed(kind,i) {
  if(kind==='office') return startPlanner(state.fittings[0])
  if(!preparePlan()) return
  if(kind==='plot'&&i!==undefined) {
    queueChange({kind,i})
    focusPlan(plotCenter(i),1)
  } else plannerAction(kind)
}
// Start from the same geometry that the confirmation step will check again.
function proposeFinish(s,id) {
  if(!s.skills.includes(id)||floorPlan) return
  const q=finishPlan(s,id)
  if(q.issue&&q.issue!=='Zu wenig Geld') {
    beginConstruction(q.issue==='Kein Platz im Werk.'?'hall':finishType(id))
    placementError=q.issue
    return updateUI(true)
  }
  if(q.empty||!preparePlan()) return
  Object.assign(floorPlan,q.plan,{forProduct:id})
  const machine=q.added.find(o=>isFinisher(o.type))
  floorPlan.selection=machine||null
  reviewPlan()
  if(machine) focusPlan(equipmentPoint(machine),1.45)
  else if(q.harbor||q.rail) focusPlan(q.harbor?dockPoint:railDesk,1)
}

// Open a reversible, connected machine and table. The construction desk owns confirmation.
function proposeParallel(s,product=s.product) {
  if(floorPlan||s.remodel) return
  const q=parallelPlan(s,product)
  if(q.issue&&q.issue!=='Zu wenig Geld') {
    beginConstruction('hall')
    placementError=q.issue
    return updateUI(true)
  }
  if(!preparePlan()) return
  const machine=lineMachine(q.plan.draft,q.lines[0].id)
  Object.assign(floorPlan,q.plan,{selection:machine})
  reviewPlan()
  focusPlan(equipmentPoint(machine),1.35)
}
function proposeWork(edit,point) {
  if(!preparePlan()) return
  queueChange(edit)
  focusPlan(point)
  return true
}
function focusPlan(point,zoom=1.25) {
  const panel=$('#planner'),room=flowRoom(panel)
  if(panel.offsetTop<camera.height/3&&camera.width<=760) {
    room.top=8
    if(panel.offsetLeft>camera.width/3) room.right=panel.offsetLeft-8
    else room.bottom=panel.offsetTop-5
  }
  focusInRoom(room,...iso(...point),zoom)
}

// Inspect a prerequisite on the paused desktop. Closing its last window resumes the exact draft.
function visitFromPlan(id,tech) {
  floorPlan.visit={before:cameraPosition(),overlay}
  document.body.classList.add('plan-visit')
  if(tech!==undefined) readTechnology(Number(tech))
  else openPanel(id)
  updateUI(true)
}
function updatePlanVisit() {
  if(!panels.childElementCount) return resumePlan()
  arrangeDesk()
  for(const win of panels.children) refreshPanel(win)
}
function resumePlan(keepSource=false) {
  const {before,overlay:layer}=floorPlan.visit
  if(keepSource) floorPlan.source=[...panels.children]
  panels.replaceChildren()
  panels.layoutKey=null
  delete floorPlan.visit
  document.body.classList.remove('plan-visit')
  overlay=layer
  Object.assign(camera,before)
  projectCamera()
  reviewPlan()
}
function clearPlanTool() {
  building=false
  project=null
  placementError=''
  if(floorPlan) Object.assign(floorPlan,{target:null,selection:null,mode:'select',confirmExit:false,deviceSite:null,rackPick:false,rackPort:null})
}
function repeatsPlacement() {
  return !project&&(toolGroups.hall.includes(building)||toolGroups.ways.includes(building)||['fence','tree'].includes(building))
}
function lostProductionSkill(plan) {
  return plan.forProduct!==undefined&&!state.skills.includes(plan.forProduct)
}
function closePlanner(commit,nextTool) {
  if(!floorPlan) return
  const {remedy,base,exhaustSource:trace,source,visitor,visitDoor,returnDesk}=floorPlan
  if(commit) {
    if(building&&!repeatsPlacement()||!hasControl||lostProductionSkill(floorPlan)||remedy&&remedyPlanIssue(floorPlan)||
      !orderRemodel(state,floorPlan)) return reviewPlan()
    if(doorTrial(floorPlan)) rememberPassage(state,'door')
    if(visitor&&waitingFor===visitor) {
      if(visitDoor!==undefined&&state.doors.has(visitDoor)) visitor.site='door:'+visitDoor
      const ventilation=trace&&floorPlan.draft.ventTargets?.length
      if(visitor.site||remedy||ventilation||visitor.key==='crossing-'&&protection(state)>=3) visitor.ordered=true
    }
    if(remedy) recordIntervention(state,remedy.cause,remedy.ticket.item.key)
  }
  floorPlan=null
  clearPlanTool()
  selected=null
  document.body.classList.remove('planning','plan-visit')
  document.querySelector('header').inert=false
  if(toolView?.key==='plan') leaveTool()

  // A worker proposal returns to the same conversation for a separate answer or bonus.
  if(visitor&&waitingFor===visitor&&briefingShelf.firstElementChild) {
    decisionDesk.append(briefingShelf.firstElementChild)
    decisionDesk.showModal()
  }
  if(source&&!nextTool) for(const win of source) {
    if(!document.getElementById(win.id)) panels.append(win)
  }
  updateUI(true)
  if((!nextTool||nextTool==='plan')&&returnDesk?.win.isConnected) returnDesk.win.querySelector('.content').scrollTop=returnDesk.scroll
  if(commit) {
    saveLocal('resume')
    if(!remedy&&!visitor&&trace&&exhaustTarget(state,trace)) inspectExhaust(state,trace)
  } else if(nextTool&&nextTool!=='plan') return openTool(nextTool)
  if(!visitor&&remedy&&!trace&&hasControl&&base===state) showProblem(remedy.cause.id)
}
function reviewPlan() {
  floorPlan.tier=officeStatus(state).tier
  floorPlan.result=reviewRemodel(floorPlan)
  floorPlan.parts=buildParts(worksite(),floorPlan.result.doorsAdded)
  if(floorPlan.base!==state||!hasControl) floorPlan.result.issue='Vorschlag veraltet. Bitte erneut prüfen.'
  else if(lostProductionSkill(floorPlan)) floorPlan.result.issue='Forschung fehlt'
  if(floorPlan.remedy&&!floorPlan.result.issue) floorPlan.result.issue=remedyPlanIssue(floorPlan)
  floorPlan.compare=null
  floorPlan.choices=null
  updateUI(true)
}
function queueChange(edit,{placement=false}={}) {
  // Keep the grip attached after a turn in place so another turn needs no new selection.
  const {target}=edit
  const turn=edit.kind==='move'&&target===floorPlan.selection&&edit.x===target.x&&edit.y===target.y
  const index=turn?remodelParts(worksite(),target).indexOf(target):-1
  const issue=editRemodel(floorPlan,edit)
  if(issue) {
    placementError=issue
    return updateUI(true)
  }

  // The first successful edit needs space for undo and the quote, especially on phones.
  if(coach.tip?.key==='plan:select') hideHint()
  const tool=placement&&repeatsPlacement()?building:false
  const narrow=camera.width<800||camera.height<510
  const rack=placement&&building==='buffer'&&floorPlan.chooseRackMachine&&pointer.touch&&narrow&&edit.cells?.[0]
  if(placement&&!tool) {
    floorPlan.catalogue=!rack&&!(narrow&&building==='dock')
    floorPlan.category??=Object.keys(toolGroups).find(key=>toolGroups[key].includes(building))||'all'
  } else if(narrow) floorPlan.catalogue=false
  floorPlan.folded=false
  clearPlanTool()
  building=tool
  if(turn) floorPlan.selection=remodelParts(worksite(),target)[index]
  if(edit.kind==='replace') floorPlan.selection=worksite().presses[edit.i]
  reviewPlan()
  if(rack) focusPlan(equipmentPoint(rack),Math.min(camera.zoom,1))
}
function canRotate() {
  if(floorPlan?.confirmExit||floorPlan?.visit||floorPlan?.rackPick) return false
  const o=floorPlan?.target||floorPlan?.selection
  if(o) {
    if(!movable(o)||o.fixed&&!building||o.type==='path'||o.type==='duct'||o.type==='crane') return false
    return o.fixture===undefined||['bench','receiving','boiler'].includes(o.type)
  }
  if(!building) return false
  if(project) return project.positions.length<projectPins()&&!['fan','stack'].includes(building)
  return !['plot','door','tree','crane'].includes(building)
}
function selectMove(target) {
  if(!movable(target)) {placementError='Maschine wählen';return}
  floorPlan.target=target
  worksite().rot=target.type==='crane'?0:target.rot||0
  pointer.x=pointer.y=-1
  building='relocate'
  floorPlan.mode='select'
}
function moveProposal([x,y],target=floorPlan.target,rot=worksite().rot) {
  if(target.type==='crane') {
    const [anchor]=craneAnchor(worksite(),[x,y])
    const o=shiftPart(target,anchor,y,0)
    return {cells:[o],issue:buildingIssue(worksite(),o,target)}
  }
  const o=target.fixed?footprint('wall',x,y,rot):shiftPart(target,x,y,rot)
  return {cells:[o],issue:!owned(worksite(),x,y)?'Grundstück kaufen':''}
}
function queueMove(target,{x,y,rot}) {
  return queueChange({kind:target.fixed?'wallMove':'move',target,x,y,rot})
}

// Keep the grabbed point on the object, including tall or multi-tile machines.
function handlePreview() {
  const o=drag?.handle
  if(!o||!drag.moved||floorPlan?.selection!==o) return
  const [x,y]=unproject((pointer.x-drag.x)/camera.scale,(pointer.y-drag.y)/camera.scale)
  return moveProposal([o.x+Math.round(x),o.y+Math.round(y)],o,drag.rot)
}
function releaseHandle(e) {
  const {handle}=drag
  const preview=handlePreview()
  releasePointer(e)
  if(floorPlan?.selection!==handle||floorPlan.confirmExit) return
  if(!preview) {
    if(!held) plannerAction('move')
    return
  }

  // A deliberate turn can end on the starting tile. A drop over the toolbar cancels it.
  const next=preview.cells[0]
  if(!changedPlace(handle,next)) return
  if(handle.type==='crane'&&preview.issue) {
    placementError=preview.issue
    return updateUI(true)
  }
  if(document.elementFromPoint(e.clientX,e.clientY)===world) queueMove(handle,next)
}

// The grip follows the centre of the wireframe in CSS pixels, independent of canvas resolution.
function positionHandle() {
  const o=floorPlan?.selection
  const hidden=!movable(o)||floorPlan.confirmExit||!!(drag?.handle&&drag.moved)
  if(moveHandle.hidden!==hidden) moveHandle.hidden=hidden
  if(hidden) return
  const {x,y,w=2,d=2}=isWallPanel(o.type)?wallPanelBox(o):o
  const [u,v]=iso(x+w/2,y+d/2,planHeight(o,worksite())/2)
  moveHandle.classList.toggle('compact',camera.scale<.7)
  moveHandle.style.left=camera.x+u*camera.scale+'px'
  moveHandle.style.top=camera.y+v*camera.scale+'px'
  moveHandle.setAttribute('aria-label',tr('Versetzen')+' · '+partName(o))
}

function removePart(o) {
  if(o.wild) return {kind:'cut',x:o.x,y:o.y}
  if(o.fixed) return {kind:outerWall(worksite(),o.x,o.y)?'outer':'gap',x:o.x,y:o.y}
  return {kind:'remove',target:o}
}
function planClick() {
  const target=blueprintPick()
  if(floorPlan.mode==='remove'&&target&&target.type!=='receiving') return queueChange(removePart(target))
  clearPlanTool()
  floorPlan.selection=target
  if(target&&!movable(target)) floorPlan.folded=false
  if(target?.type==='receiving'&&camera.width<800) floorPlan.folded=true
  updateUI(true)
}
function placeInDraft(edit,x,y) {
  const length=floorPlan.history.length
  queueChange(edit,{placement:true})
  if(!repeatsPlacement()||floorPlan.history.length===length) return

  // Keep the last field in view when the quote expands after a placement.
  const box=world.getBoundingClientRect()
  if($('#planner').contains(document.elementFromPoint(box.left+pointer.x,box.top+pointer.y))) {
    focusPlan([x+.5,y+.5,.4],camera.zoom)
  }
}
function planPlacement(plan) {
  const [x,y]=tileUnderPointer()
  const {target}=floorPlan
  if((target?.type||building)==='crane'&&plan.issue) return placementError=plan.issue
  if(target) return queueMove(target,target.type==='crane'?plan.cells[0]:{x,y,rot:worksite().rot})
  if(building==='plot') return queueChange({kind:'plot',i:plotAt(x,y)},{placement:true})
  if(building==='door') return placeInDraft({kind:'door',y:x===wallX?y:-1},x,y)
  if(!plan.cells.length) {placementError=plan.issue;return}
  placeInDraft({kind:'add',cells:plan.cells},x,y)
}

// Step out of the current tool before leaving a draft. Only an explicit discard loses edits.
function escapePlanner() {
  if(floorPlan.confirmExit) {
    floorPlan.confirmExit=false
    floorPlan.exitTool=null
    return updateUI(true)
  }
  if(floorPlan.rackPick) {
    floorPlan.rackPick=false
    syncRackPortMenu()
    return $('#catalogue [data-plan=buffer]')?.focus({preventScroll:true})
  }
  if(project?.positions.length) return $('#revisePlan').click()
  if(building||floorPlan.selection||floorPlan.mode==='remove') clearPlanTool()
  else if(floorPlan.compare) return plannerAction('compare')
  else return switchPlannerTool('plan')
  updateUI(true)
}
function showPlanProblem() {
  const o=floorPlan.result.problem
  if(!o) return
  clearPlanTool()
  const [u,v]=iso(o.x+(o.w||1)/2,o.y+(o.d||1)/2,.65)
  Object.assign(camera,{u,v,zoom:Math.max(1.35,Math.min(1.8,camera.zoom))})

  // Leave the problem visible above the quote on a small screen.
  if(camera.width<=800||camera.height<=510) {
    floorPlan.catalogue=false
    floorPlan.folded=true
  }
  updateUI(true)
}
function plannerAction(action) {
  if(!floorPlan) return
  const {selection,mode}=floorPlan
  if(action==='undo'&&(project||floorPlan.confirmExit)) return escapePlanner()
  if(action==='problem') return showPlanProblem()

  // Treat the suggested site like a manual placement. It can still move or be undone.
  if(action==='proposed'&&floorPlan.deviceSite) {
    queueChange(floorPlan.deviceSite,{placement:!!building})
    if(!building) {
      floorPlan.selection=floorPlan.result.added[0]
      planBoard()
      focusPlan(equipmentPoint(floorPlan.selection))
    }
    return
  }
  if(Object.hasOwn(serviceLayers,action)) {
    floorPlan.layer=floorPlan.layer===action?null:action
    return updateUI(true)
  }
  const trial=floorPlan.choices
  if(trial&&!floorPlan.folded&&!floorPlan.confirmExit) trial.expanded=!!$('#planner .trial-details')?.open
  if(action==='fold') {
    floorPlan.folded=!floorPlan.folded
    planBoard()
    return $('#planner [data-edit=fold]')?.focus({preventScroll:true})
  }

  // Forecast rows only change the preview. Keep keyboard focus on the selected row.
  const picked=passageOptions.indexOf(action)
  if(trial&&picked>=0) {
    trial.picked=picked
    planBoard()
    $('#planner [data-edit="'+action+'"]')?.focus({preventScroll:true})
    return
  }
  if(action==='order') {
    if(!trial||trial.picked===1) closePlanner(true)
    return
  }
  if(action==='discard') return closePlanner(false,floorPlan.confirmExit&&floorPlan.exitTool)
  if(action==='resume') return escapePlanner()
  if(action==='compare') {
    if(repeatsPlacement()) clearPlanTool()
    if(!floorPlan.compare) return comparePlans(floorPlan)
    floorPlan.compare=null
    floorPlan.choices=null
    return planBoard()
  }
  clearPlanTool()
  if(action==='undo') {
    undoRemodel(floorPlan)
    if(!floorPlan.history.length) delete floorPlan.exhaustSource
    return reviewPlan()
  }
  if(action==='move') {
    floorPlan.folded=false
    selectMove(selection)
  }
  if(action==='cut') return queueChange(removePart(selection))
  if(action==='remove'&&mode!=='remove') floorPlan.mode='remove'
  if(action==='plot') {building='plot';showDistrict(true)}
  if(action==='rail'||action==='harbor') {
    if(action==='rail') focusRail()
    else focusHarbor()
    return queueChange({kind:action})
  }
  updateUI(true)
}

// Preserve edits and unfinished connections until the player explicitly discards them.
function switchPlannerTool(key) {
  if(floorPlan.visit) resumePlan()
  if(floorPlan.result.empty&&!project?.positions.length) return closePlanner(false,key)
  floorPlan.confirmExit=true
  floorPlan.exitTool=key
  floorPlan.folded=false
  updateUI(true)
}

// Keep the two directions beside their tile, even as the palette scrolls.
function syncRackPortMenu() {
  const menu=$('#rackPortMenu'),tile=$('#catalogue [data-plan=buffer]')
  const visible=!!(floorPlan?.rackPick&&floorPlan.catalogue&&!floorPlan.confirmExit&&!floorPlan.visit&&tile)
  tile?.setAttribute('aria-expanded',visible)
  menu.hidden=!visible
  if(!visible) return

  if(menu.language!==language) {
    const labels=[['in','Eingang'],['out','Ausgang']]
    menu.setAttribute('aria-label',tr('Zwischenlager'))
    menu.innerHTML=labels.map(([id,label])=>'<button type="button" data-port="'+id+'" data-intent="filter"'+
      ' aria-pressed="'+(id==='in')+'">'+tr(label)+'</button>').join('')
    menu.language=language
  }
  const anchor=tile.getBoundingClientRect(),palette=$('#catalogue').getBoundingClientRect()
  if(anchor.bottom<=palette.top+$('#catalogue [data-edit=palette]').offsetHeight||anchor.top>=palette.bottom) {
    floorPlan.rackPick=false
    tile.setAttribute('aria-expanded',false)
    menu.hidden=true
    return
  }
  const w=menu.offsetWidth,h=menu.offsetHeight,gap=9
  const area=$('main').getBoundingClientRect()
  const above=anchor.top-h-gap,below=anchor.bottom+gap
  const onTop=below+h>area.bottom-5&&above>=area.top+5
  const x=anchor.left+anchor.width/2
  const left=hintClamp(x-w/2,5,innerWidth-w-5)
  menu.style.left=left+'px'
  menu.style.top=(onTop?above:below)+'px'
  menu.style.setProperty('--point',hintClamp(x-left,10,w-10)+'px')
  menu.dataset.edge=onTop?'bottom':'top'
}

function installPlanner() {
  addHintButton($('#project'))

  // A moved quote may overlap the tiles revealed by a category change.
  for(const panel of planWindows) {
    const raise=()=>{for(const other of planWindows) other.classList.toggle('raised',other===panel)}
    panel.addEventListener('pointerdown',raise)
    panel.addEventListener('focusin',raise)
  }

  // Pointer events handle the map. A native click can hit a dialog opened by the same tap.
  for(const surface of [world,moveHandle]) surface.addEventListener('touchstart',e=>{
    if(e.cancelable) e.preventDefault()
  },{passive:false})

  // Pointer taps go through the map gesture handler. Keep keyboard activation available.
  moveHandle.onclick=e=>{
    if(!e.detail&&movable(floorPlan?.selection)) plannerAction('move')
  }
  $('#planner').onclick=e=>{
    const action=e.target.closest('button')?.dataset.edit
    if(action) plannerAction(action)
  }
  const palette=$('#catalogue'),rackMenu=$('#rackPortMenu')
  palette.addEventListener('scroll',syncRackPortMenu)
  document.addEventListener('pointerdown',e=>{
    if(!floorPlan?.rackPick||e.target.closest('#rackPortMenu,#catalogue [data-plan=buffer]')) return
    floorPlan.rackPick=false
    syncRackPortMenu()
  })
  rackMenu.onclick=e=>{
    const port=e.target.closest('button')?.dataset.port
    if(!floorPlan?.rackPick||!port) return
    beginConstruction('buffer')
    if(building==='buffer') { floorPlan.rackPort=port; floorPlan.chooseRackMachine=true }
    updateUI(true)
  }
  palette.onclick=e=>{
    const b=e.target.closest('button')
    if(!b) return
    const {edit,category,plan,prerequisite,tech}=b.dataset
    if(plan==='buffer'&&!prerequisite) {
      floorPlan.rackPick=!floorPlan.rackPick
      dismissButtonHelp()
      syncRackPortMenu()
      if(floorPlan.rackPick) rackMenu.firstElementChild?.focus({preventScroll:true})
      return
    }
    floorPlan.rackPick=false
    if(prerequisite) return visitFromPlan(prerequisite,tech)
    if(category) return showCategory(category,e.detail>0)
    if(edit==='palette'&&e.detail&&b.moved) return
    if(edit==='palette') floorPlan.catalogue=!floorPlan.catalogue
    else if(edit==='matrix') return showCategory('all',e.detail>0)
    else if(edit) planFixed(edit)
    else if(plan) beginConstruction(plan)
    updateUI(true)
  }
}

function showCategory(category,pointer) {
  floorPlan.rackPick=false
  floorPlan.catalogue=true
  floorPlan.category=category
  if(camera.width<800&&camera.height>camera.width) floorPlan.folded=true
  updateUI(true)
  const box=$('#catalogue')
  box.scrollTop=0
  box.querySelector(category==='all'?'[data-edit=matrix]':'[data-category="'+category+'"]').focus({preventScroll:true})

  // Keep the first row of parts in reach on a short phone. Keyboard users keep their category in view.
  const tile=box.querySelector('.matrix button')
  const header=box.querySelector('[data-edit=palette]')
  if(pointer&&tile&&tile.offsetTop+tile.offsetHeight>box.clientHeight) {
    box.scrollTop=tile.offsetTop-header.offsetHeight-8
  }
}

// A valid quote and a repair prompt are mutually exclusive in the planner.
const planIntents={order:'accept',discard:'decline',cut:'danger',problem:'view'}
function planControl(key,label,disabled=false,active=false) {
  const layer=Object.hasOwn(serviceLayers,key)
  const intent=layer?'filter':planIntents[key]
  const primary=key==='problem'||key==='resume'||key==='order'&&!disabled
  const cls=primary?'primary-action':active?'active':''
  return '<button data-edit="'+key+'"'+(cls?' class="'+cls+'"':'')+(intent?' data-intent="'+intent+'"':'')+
    (layer?' aria-pressed="'+active+'"':'')+(disabled?' disabled':'')+'>'+tr(label)+'</button>'
}

// Show only unlocked alternatives that a machine can actually run on its own line.
function planOutputs(site,type) {
  const options=lineProducts(site,{type})
  const other=options.filter(id=>id!==site.product)
  if(!other.length) return ''
  const names=other.slice(0,2).map(id=>tr(products[id].name)).join(' · ')+(other.length>2?' +'+(other.length-2):'')
  const label=options.includes(site.product)?tr('Auch {0}').replace('{0}',names):names
  return '<small class="makes">'+label+'</small>'
}

// A locked design opens its research card. A red price still permits a trial or a trade-in.
function planTile(site,type,budget) {
  const tech=buildTech(type)
  const locked=tech!==undefined&&!hasTech(site,tech)
  const [name,cost]=buildables[type]
  const price=tr(mark(cost))+' · '+sizeLabel(type)
  const warning=cost>budget?'<small class="plan-error">! '+tr('Zu wenig Geld')+'</small>':''
  const need=locked?'<small>'+tr('Forschung')+' · '+tr(techniques[tech][0])+'</small>':''
  const link=locked?' data-prerequisite="lab" data-tech="'+tech+'" data-intent="view"':''
  const outputs=floorPlan.category==='machines'?planOutputs(site,type):''
  const menu=type==='buffer'?' aria-haspopup="dialog" aria-controls="rackPortMenu" aria-expanded="false"':''
  return '<button data-plan="'+type+'" data-map="'+type+'"'+link+menu+'><canvas aria-hidden="true"></canvas><span>'+
    tr(name)+'</span><small>'+price+'</small>'+need+warning+outputs+'</button>'
}
function planShortcuts(site,category) {
  const inspect=id=>'<button data-prerequisite="'+id+'" data-intent="view">'+tr(titles[id])+'</button>'
  const actions=[]
  if(category==='machines') actions.push(inspect('catalog'),inspect('lab'))
  if(category==='safe') actions.push(inspect('safety'))
  if(category==='utilities') actions.push(inspect('exhaust'),inspect('water'))
  if(category==='cargo') actions.push(inspect('production'),inspect('rail'),inspect('water'))
  if(category==='hall'||category==='all') actions.push(planControl('office','Direktion'),planControl('plot','Bauland'))
  if(category==='cargo'||category==='all') {
    if(!site.rail&&hasTech(site,railTech)) actions.push(planControl('rail','Gleisanschluss'))
    if(!hasDock(site)&&site.skills.includes(14)) actions.push(planControl('harbor','Baudock'))
  }
  return actions.length?'<div class="plan-buttons">'+actions.join('')+'</div>':''
}
function planCatalogue(site) {
  const box=$('#catalogue')
  const {catalogue:visible,category,result}=floorPlan
  const budget=state.money-result.cost
  box.classList.toggle('folded',!visible)
  const key=[visible,language,category,budget,!!site.rail,hasDock(site),camera.height<460].join('/')

  // Time and research are frozen for one draft, but may have changed since the previous one.
  if(floorPlan.catalogueKey!==key) {
    floorPlan.catalogueKey=key
    const types=category==='all'?Object.values(toolGroups).flat():toolGroups[category]||[]
    const tabs=Object.entries(categoryLabels).map(([id,label])=>
      '<button data-category="'+id+'" aria-pressed="'+(category===id)+'" aria-label="'+tr(label)+'">'+toolMark(id)+'<span>'+tr(label)+'</span></button>')
    const title=visible?'<div class="categories">'+tabs.join('')+
      '<button data-edit="matrix" aria-label="'+tr('Alle Teile')+'" aria-pressed="'+(category==='all')+'">'+toolMark('plan')+'<span>'+tr('Alle Teile')+'</span></button></div>':''
    const tiles=visible?types.filter(type=>listedForConstruction(site,type)).map(type=>planTile(site,type,budget)):[]
    const scroll=box.scrollTop
    const heading=visible&&camera.height<460&&categoryLabels[category]||'Bauteile'
    box.innerHTML=planControl('palette',heading)+title+(visible?planShortcuts(site,category):'')+
      (tiles.length?'<div class="matrix">'+tiles.join('')+'</div>':'')
    box.querySelector('[data-edit=palette]').setAttribute('aria-expanded',visible)
    if(tiles.length) drawBuildSamples(box,site)
    box.scrollTop=scroll
  }
  for(const b of box.querySelectorAll('[data-plan]')) b.classList.toggle('active',building===b.dataset.plan)
}
function planBoard() {
  positionHandle()
  const panel=$('#planner'),toggle=$('#planToggle')
  toggle.disabled=!!state.remodel||state.lost
  const label=state.remodel?tr('Umbau')+' · '+countdown(state.remodel.until-state.time)+' s':tr('Bauen')
  setLabel(toggle.querySelector('span'),label)
  if(toggle.getAttribute('aria-label')!==label) toggle.setAttribute('aria-label',label)
  $('#catalogue').hidden=!floorPlan||floorPlan.confirmExit
  panel.hidden=!floorPlan||!!project&&!floorPlan.confirmExit
  if(floorPlan) planCatalogue(worksite())
  syncRackPortMenu()
  if(!floorPlan||panel.hidden) return
  const html=planContents()
  if(panel.lastHTML!==html) {
    panel.innerHTML=html
    const head=panel.querySelector('.plan-head')
    if(head) addHintButton(head)
    panel.lastHTML=html
  }
}
function plannedDock({result:q}) {
  return q.added.find(o=>o.type==='dock')||q.moves.find(m=>m.after.type==='dock')?.after
}

// A controlled test drive has no street traffic or queue time. The ordinary
// monthly plan comparison below continues to include both.
function tripSeconds(t) {
  return t.toLocaleString(language,{minimumFractionDigits:2,maximumFractionDigits:2})+' s'
}
function dockComparison(plan,measure=false) {
  const o=plannedDock(plan)
  if(!o||plan.result.issue||!rearDock(plan.draft,o.x)) return ''
  const old=liftCycle(plan.base),next=liftCycle(plan.draft,o.x)
  const value=(s,x,route)=>measure?dockTrial(s,x):route.seconds
  const a=value(plan.base,0,old),b=value(plan.draft,o.x,next)
  const reading=(key,route,t)=>'<br>'+tr(key)+' · '+(Number.isFinite(t)?
    tr('{0} Felder').replace('{0}',route.tiles.toLocaleString(language,{maximumFractionDigits:1}))+' · '+tripSeconds(t):tr('Wartet auf freien Weg'))
  const difference=Number.isFinite(b-a)?' · '+(b>a?'+':'')+tripSeconds(b-a):''
  return '<p class="plan-time"><b>'+tr(measure?'Probefahrt':'Prognose')+' · '+tr('Staplerfahrt')+difference+'</b>'+
    reading('Alter Ladeplatz',old,a)+reading('Laderampe',next,b)+'<br>'+tr('Ohne Wartezeit')+'</p>'
}

function planContents() {
  if(floorPlan.confirmExit) return '<strong>'+tr('Entwurf verwerfen?')+'</strong><div class="plan-buttons">'+
    planControl('resume','Weiterplanen')+planControl('discard','Verwerfen')+'</div>'
  const {result:q,mode,history,compare,folded,target,selection:o}=floorPlan
  const crane=building==='crane'||target?.type==='crane'
  const tip=placementError||(crane?craneHint(worksite()):target?'Neuen Standort wählen':building?building==='plot'?'Grundstück':buildables[building][0]:
    mode==='remove'?'Bauteil zum Abreißen wählen':'Objekt markieren oder links ein Bauteil wählen.')
  const reason=q.issue?tr(q.issue)+(q.problem?' · '+(q.problem.x+1)+' / '+(q.problem.y+1):''):''
  const repeat=repeatsPlacement()
  const canOrder=!q.empty&&!q.issue&&!target&&(!building||repeat)
  const heading=tr('Bauen')+' · '+tr(mark(q.cost))
  const title='<div class="plan-head"><strong>'+heading+'</strong>'+planControl('fold',folded?'+':'−')+'</div>'
  if(folded) return title

  // A trial adds a forecast to the regular quote. Only the draft can be commissioned.
  const forecast=floorPlan.choices?passageChoices(floorPlan)+passageDetails(floorPlan):compare||''
  const alternative=floorPlan.choices&&floorPlan.choices.picked!==1
  const stopped=q.replacements.length||q.moves.some(({before:o})=>!o.type||o.type==='bench'||o.lineId||departments[o.type]||isFinisher(o.type))
  const id=floorPlan.forProduct
  const purpose=id===undefined?'':'<p class="plan-time"><b>'+tr(products[id].name)+'</b><br>'+
    tr('Nur den Bau beauftragen. Der Auftragsbestand bleibt unverändert.')+'</p>'
  const work=q.empty?'':'<p class="plan-time">'+tr('Bauzeit')+' · '+countdown(q.duration)+' s<br>'+
    tr('Stillstand der betroffenen Stationen')+' · '+countdown(stopped?q.duration:0)+' s</p>'
  const totals=[['Kaufen',q.purchase],['Verkauf',q.resale],['Umbau',q.fees]].map(([k,v])=>'<span>'+tr(k)+'<b>'+tr(mark(v))+'</b></span>').join('')
  const name=handlePreview()?.cells[0]||(target?shiftPart(target,target.x,target.y,worksite().rot):o)
  const details=name?'<b>'+partName(name)+' · '+(name.w||2)+' × '+(name.type==='dock'?6:name.d||2)+'</b>':''
  const hint=o?.type==='receiving'?'Für Lieferungen nötig. Zum Versetzen am Pfeilkreuz ziehen.':'Pfeilkreuz ziehen oder antippen.'
  const prompt=o&&!placementError?(movable(o)?'<br>'+tr(hint):''):(name?'<br>':'')+tr(tip)
  const action=o?(o.type&&o.fixture===undefined?planControl('cut',o.type==='tree'?'Baum fällen':'Abreißen'):''):
    planControl('remove','Abreißen',false,mode==='remove')
  const compact=!!building&&(!repeat||q.empty)&&(camera.width<800||camera.height<460)
  const order=planControl('order','Umbau beauftragen',!canOrder||alternative).replace('</button>',(q.empty?'':' · '+countdown(q.duration)+' s')+'</button>')
  const test=planControl('compare',compare?'Bauplan bearbeiten':'Probelauf',!canOrder,!!compare)
  const discard=planControl('discard','Verwerfen')
  const actions='<div class="plan-actions">'+test+discard+order+'</div>'
  const suggestion=floorPlan.deviceSite?planControl('proposed','Platz vorschlagen'):''
  return title+suggestion+(compact?'<p>'+tr(tip)+'</p>':(
    purpose+'<div class="plan-cost">'+totals+'</div><p>'+details+prompt+'</p>'+
    (reason?'<p class="plan-error">'+reason+'</p>'+(q.problem?planControl('problem','Problem zeigen'):''):'')+
    '<div class="plan-buttons">'+action+planControl('undo','Rückgängig',!history.length)+'</div>'+
    (compare?'':dockComparison(floorPlan))+servicePanel(worksite())+(!compare&&!q.empty?investmentPreview(floorPlan.base,q.added,q):'')+forecast+work+actions))
}

// The same fixed timestep as the live game keeps trolley handoffs and break times comparable.
async function comparePlans(plan) {
  const {base,draft,result:q}=plan
  if(q.issue||q.empty) return
  const trial=planTrial(plan)
  const token=plan.run={}
  plan.compare='<small data-trial>'+tr('Probelauf')+' …</small>'
  planBoard()
  let next=performance.now()+12
  let sample
  while(!(sample=trial.next()).done) {
    if(performance.now()<=next) continue
    const progress=$('#planner [data-trial]')
    if(progress) setLabel(progress,tr('Probelauf')+' · '+sample.value+' %')
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(plan!==floorPlan||plan.draft!==draft||!plan.compare||token!==plan.run) return
    next=performance.now()+12
  }
  const {results,months,holiday,month}=sample.value
  plan.choices=month?{holiday,month,months,picked:1}:null
  const caption=plan.choices?'<b class="plan-investment">'+tr('Investition')+' · '+tr(singlePassage(base)?'Zweite Tür':'Tür')+'</b>':''
  plan.compare=dockComparison(plan,true)+trialTable(results,months)+caption+investmentPreview(base,q.added,q,results)
  planBoard()
  $('#planner .holiday-trial, #planner .projection')?.scrollIntoView({block:plan.choices?'start':'nearest'})
}

// These scenarios share one batch and one deadline. Shift changes belong to the shift window.
const passageOptions=['pickWait','pickDoor','pickStagger']
function passageChoices({choices,result:q,base}) {
  const {holiday,month,picked}=choices
  const options=['Abwarten',singlePassage(base)?'Zweite Tür':'Tür','Pausen versetzen']
  const costs=[0,q.cost,0]
  const current=month[picked]
  const cols='<div class="trial-columns"><b>'+tr('Nächste 30 Tage')+'</b><b>'+tr('Verladen')+'</b><b>'+tr('Kosten')+'</b></div>'
  const rows=options.map((name,i)=>'<button data-edit="'+passageOptions[i]+'" aria-pressed="'+(picked===i)+'">'+
    '<span>'+tr(name)+'</span><b>'+month[i].delivered+'</b><span>'+tr(mark(costs[i]))+'</span></button>')
  const bonus=holiday?.[picked]
  const impossible=holiday&&!holiday.some(p=>p.earned)
  const reward=!bonus?'':impossible?'<div class="plan-error">'+tr('Prämie für keine Option erreichbar.')+'</div>':
    '<div class="trial-bonus">'+tr('Bis Ende Dezember')+' · '+bonus.shipped+' / 24 <b>'+
    (bonus.earned?'✓ +32 M':tr('Eilauftrag in Gefahr'))+'</b></div>'
  const {race}=current
  const due=race?'<div class="trial-date"><span>'+tr('Verladung')+' '+(race.load==null?tr('Prognose offen'):'≈ '+shipmentStamp(race.load))+
    '</span><span>'+(race.risk==='early'?'✓ ':race.risk==='late'||race.risk==='tight'?'⚠ ':'')+tr('Frist')+' '+shipmentStamp(race.due)+'</span></div>':''
  const gain='<div class="month-gain"><span>'+tr('Betriebsgewinn · 30 Tage')+'</span><b>'+tr(unitMark(current.profit))+'</b></div>'
  const remark=passageRemark(choices,q.cost)
  return '<section class="holiday-trial"><strong>'+tr('Tür und Pausen vergleichen')+'</strong>'+cols+rows.join('')+
    '<div class="trial-result" aria-live="polite">'+due+gain+reward+'</div>'+
    remark+'</section>'
}

// Keep the bonus sample separate from the operating results and from the cost of the new door.
function passageDetails({choices,result:q,base,compare}) {
  const {holiday,month,picked,months}=choices
  const price=picked===1?q.cost:0
  const time=picked===1?' · '+tr('Bauzeit')+' '+countdown(q.duration)+' s':''
  const cash=tr('Kasse danach')+' '+tr(bankMark(base.money-price))
  const mood=tr('Stimmung')+' '+month[picked].mood+' %'
  const effect=month[picked].profit-month[0].profit
  const difference=tr('Gewinn gegenüber Abwarten')+' '+tr(unitMark(effect))
  const bonus=holiday?.[picked]
  const cutoff=bonus?'<div class="trial-cutoff">'+tr('Bis Ende Dezember')+' · '+bonus.shipped+' / 24 · '+
    tr('Stimmung')+' '+bonus.mood+' %'+(bonus.earned?' · +32 M':'')+'</div>':''
  return '<details class="trial-details"'+(choices.expanded?' open':'')+'><summary>'+tr('Ausführliche Kalkulation')+'</summary>'+
    '<div class="trial-facts"><b>'+cash+time+'</b><div>'+tr('Nächste 30 Tage')+' · '+mood+'</div><div>'+difference+'</div>'+cutoff+'</div>'+
    (months>1?'<b>'+tr('Monatsmittel · 90 Tage')+'</b>':'')+compare+'</details>'
}
function trialTable(results,months) {
  const alternatives=results.length===3
  const titles=alternatives?['Vorher','Tür','Pausen versetzen']:['Vorher','Nachher']
  const rows=[
    ['Stück / Monat',m=>Math.round(m.packed)],
    ['Verladen · Stammwerk',m=>Math.round(m.delivered)],
    ['Weg des Wagens · Felder je Monat',m=>Math.round(m.distance)],
    ['Wartezeit',m=>Math.round(m.waits)+' s'],
    ['Endbestand',m=>m.stock],
    ['Stimmung',m=>m.mood+' %'],
    ['Personalbedarf',m=>m.staff],
    ['Engpass',m=>tr(stages[m.pace].name)],
    ['Gewinn / Monat',m=>tr(unitMark(m.profit))]
  ]
  return '<div class="projection'+(alternatives?' routes':'')+'"><small>≈ '+months+' × '+motionSeconds(MONTH)+' s</small>'+
    titles.map(title=>'<b>'+tr(title)+'</b>').join('')+
    rows.map(([label,read])=>'<span>'+tr(label)+'</span>'+results.map(m=>'<b>'+read(m)+'</b>').join('')).join('')+
    '</div><p><small>'+tr('Nur bestätigte Aufträge. Monatswerte bei 1×. Bestand und Stimmung am Ende.')+'</small></p>'
}

function planDoor() {
  if(!canAddDoor(state)||state.remodel||floorPlan) return false
  return proposeWork({kind:'door',y:6},[wallX+.5,6.5,.4])
}
function comparisonSummary(s) {
  const m=refitResult(s)
  if(!m) return ''
  const trend=m.reason||((m.percent>0?'+':'')+m.percent+' % · '+products[s.product].name+' / Monat')
  const refit=s.lineLog.refit
  const title=refit.passage==='stagger'?'Seit dem Pausenwechsel':'Seit dem Umbau'
  const rate=(qty,days)=>(qty*MONTH/days).toLocaleString(languageTags[language],{maximumFractionDigits:1})
  const basis=m.reason?'':'<small>'+tr('Verladen je 30 Tage (hochgerechnet)')+' · '+
    rate(refit.baseline,refit.prior)+' → '+rate(m.loaded,m.days)+'</small><br>'
  return '<section class="refit-result">'+row(title,trend)+basis+
    '<small>'+['Stammwerk','Verladen',m.loaded,'Wartezeit',Math.round(m.waits)+' s'].join(' · ')+'</small>'+passageFollowup(s,m)+'</section>'
}
