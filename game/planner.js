'use strict'

let floorPlan=null
function worksite() { return floorPlan?.draft||state }
function startPlanner(target) {
  if(floorPlan||state.lost||state.remodel||decisionDesk.open) return
  if(toolView?.key!=='plan') leaveTool(false)
  const draft=newRemodel(state)

  // Keep the factory visible above the quote on a portrait phone.
  floorPlan={...draft,catalogue:camera.width>=800,folded:!target&&camera.width<800&&camera.height>camera.width}
  following=null
  panels.replaceChildren()
  document.body.classList.add('planning')
  document.querySelector('header').inert=true
  clearPlanTool()
  if(target) {
    const {fittings,objects,presses}=worksite()
    selectMove(target.fixture!==undefined?fittings[target.fixture]:target.type?objects[state.objects.indexOf(target)]:presses[state.presses.indexOf(target)])
  }
  reviewPlan()
}
function clearPlanTool() {
  building=false
  project=null
  activeGroup=''
  placementError=''
  if(floorPlan) Object.assign(floorPlan,{target:null,selection:null,mode:'select',confirmExit:false})
}
function closePlanner(commit,nextTool) {
  if(!floorPlan) return
  const {remedy,base,exhaustSource:trace}=floorPlan
  if(commit) {
    if(building||remedy&&(!hasControl||remedyPlanIssue(floorPlan))||!orderRemodel(state,floorPlan)) return reviewPlan()
    if(remedy) recordIntervention(state,remedy.cause,remedy.ticket.item.key)
  }
  floorPlan=null
  clearPlanTool()
  selected=null
  document.body.classList.remove('planning')
  document.querySelector('header').inert=false
  if(toolView?.key==='plan') leaveTool()
  updateUI(true)
  if(commit) {
    saveLocal('resume')
    if(trace&&exhaustTarget(state,trace)) inspectExhaust(state,trace)
  } else if(nextTool&&nextTool!=='plan') return openTool(nextTool)
  if(remedy&&hasControl&&base===state) showProblem(remedy.cause.id)
}
function reviewPlan() {
  floorPlan.parts=buildParts(worksite())
  floorPlan.tier=officeStatus(state).tier
  floorPlan.result=reviewRemodel(floorPlan)
  if(floorPlan.remedy&&!floorPlan.result.issue) floorPlan.result.issue=remedyPlanIssue(floorPlan)
  floorPlan.compare=null
  floorPlan.choices=false
  updateUI(true)
}
function queueChange(edit) {
  const issue=editRemodel(floorPlan,edit)
  if(issue) {
    placementError=issue
    return updateUI(true)
  }

  // The first successful edit needs space for undo and the quote, especially on phones.
  if(coach.tip?.key==='plan:select') hideHint()
  if(camera.width<800) floorPlan.folded=false
  clearPlanTool()
  reviewPlan()
}
function canRotate() {
  if(!building) return false
  const o=floorPlan?.target
  if(o) return o.type==='bench'||o.type==='receiving'||o.fixture===undefined&&!!o.type
  if(project) return project.positions.length<2&&!['fan','stack'].includes(building)
  return !['plot','door','tree'].includes(building)
}
function selectMove(target) {
  if(!movable(target)) {placementError='Maschine wählen';return}
  floorPlan.target=target
  worksite().rot=target.rot||0
  pointer.x=pointer.y=-1
  building='relocate'
  floorPlan.mode='select'
}
function moveProposal([x,y],target=floorPlan.target,rot=worksite().rot) {
  const o=shiftPart(target,x,y,rot)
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
  return moveProposal([o.x+Math.round(x),o.y+Math.round(y)],o,o.rot||0)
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

  // A drop on the toolbar or back on the starting tile leaves the draft alone.
  const next=preview.cells[0]
  if((handle.x!==next.x||handle.y!==next.y)&&document.elementFromPoint(e.clientX,e.clientY)===world) queueMove(handle,next)
}

// The grip follows the centre of the wireframe in CSS pixels, independent of canvas resolution.
function positionHandle() {
  const o=floorPlan?.selection
  const hidden=!movable(o)||floorPlan.confirmExit||!!(drag?.handle&&drag.moved)
  if(moveHandle.hidden!==hidden) moveHandle.hidden=hidden
  if(hidden) return
  const [u,v]=iso(o.x+(o.w||2)/2,o.y+(o.d||2)/2,planHeight(o)/2)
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
function planPlacement(plan) {
  const [x,y]=tileUnderPointer()
  const {target}=floorPlan
  if(target) return queueMove(target,{x,y,rot:worksite().rot})
  if(building==='plot') return queueChange({kind:'plot',i:plotAt(x,y)})
  if(building==='door') return queueChange({kind:'door',y:x===5?y:-1})
  if(!plan.cells.length) {placementError=plan.issue;return}
  if(['gate','pane','wall'].includes(building)&&plan.cells.length===1) {
    const o=plan.cells[0]
    const b=worksite().objects.find(b=>b.x===x&&b.y===y&&['wall','gate','pane'].includes(b.type))
    if(b||fixedWall(worksite(),x,y)) o.rot=b?.rot??Number(y!==hallBack(worksite())&&(x===0||x===5&&y>=0))
  }
  queueChange({kind:'add',cells:plan.cells})
}

// Step out of the current tool before leaving a draft. Only an explicit discard loses edits.
function escapePlanner() {
  if(floorPlan.confirmExit) {
    floorPlan.confirmExit=false
    floorPlan.exitTool=null
    return updateUI(true)
  }
  if(project?.positions.length) return $('#revisePlan').click()
  if(building||floorPlan.selection||floorPlan.mode==='remove') clearPlanTool()
  else if(floorPlan.compare) floorPlan.compare=null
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
  if(Object.hasOwn(serviceLayers,action)) {
    floorPlan.layer=floorPlan.layer===action?null:action
    return updateUI(true)
  }
  if(action==='fold') {floorPlan.folded=!floorPlan.folded;return planBoard()}
  if(action==='stagger') return staggerInstead()
  if(action==='order') return closePlanner(true)
  if(action==='discard') return closePlanner(false,floorPlan.confirmExit&&floorPlan.exitTool)
  if(action==='resume') return escapePlanner()
  if(action==='compare') {
    if(!floorPlan.compare) return comparePlans(floorPlan)
    floorPlan.compare=null
    floorPlan.choices=false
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
  if(floorPlan.result.empty&&!project?.positions.length) return closePlanner(false,key)
  floorPlan.confirmExit=true
  floorPlan.exitTool=key
  floorPlan.folded=false
  updateUI(true)
}

function installPlanner() {
  // The grip owns the whole gesture. A native fling can swallow the next tap on the quote.
  moveHandle.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})

  // Pointer taps go through the map gesture handler. Keep keyboard activation available.
  moveHandle.onclick=e=>{
    if(!e.detail&&movable(floorPlan?.selection)) plannerAction('move')
  }
  $('#planner').onclick=e=>{
    const action=e.target.closest('button')?.dataset.edit
    if(action) plannerAction(action)
  }
  $('#catalogue').onclick=e=>{
    const b=e.target.closest('button')
    if(!b) return
    if(b.dataset.edit==='matrix') {
      floorPlan.catalogue=!floorPlan.catalogue
    } else {
      if(b.dataset.edit) plannerAction(b.dataset.edit)
      else if(b.dataset.plan) beginConstruction(b.dataset.plan)
      if(camera.width<800) floorPlan.catalogue=false
    }
    updateUI(true)
  }
}

// A valid quote and a repair prompt are mutually exclusive in the planner.
const planIntents={order:'accept',discard:'decline',cut:'danger',problem:'view'}
function planControl(key,label,disabled=false,active=false) {
  const layer=Object.hasOwn(serviceLayers,key)
  const intent=layer?'filter':planIntents[key]
  const primary=key==='problem'||key==='resume'||key==='order'&&!disabled||key==='stagger'
  const cls=primary?'primary-action':active?'active':''
  return '<button data-edit="'+key+'"'+(cls?' class="'+cls+'"':'')+(intent?' data-intent="'+intent+'"':'')+
    (layer?' aria-pressed="'+active+'"':'')+(disabled?' disabled':'')+'>'+tr(label)+'</button>'
}
function planCatalogue(site) {
  const box=$('#catalogue')
  const visible=floorPlan.catalogue
  box.classList.toggle('folded',!visible)
  const key=[visible,language,site.plots,!!site.rail,hasDock(site)].join('/')

  // Time and research are frozen for one draft, but may have changed since the previous one.
  if(floorPlan.catalogueKey!==key) {
    floorPlan.catalogueKey=key
    const list=['wall','pane','gate','door','hall','path','road','tree','fence','dock','store','buffer']
    const types=[...new Set([...list,...Object.keys(buildables)])].filter(t=>listedForConstruction(site,t))
    const tiles=types.map(type=>{
      const tech=buildTech(type)
      const locked=tech!==undefined&&!hasTech(site,tech)
      const [name,cost]=buildables[type]
      const need=locked?tr('Forschung')+' · '+tr(techniques[tech][0]):''
      return '<button data-plan="'+type+'" '+(locked?'disabled aria-description="'+need+'"':'')+'><canvas></canvas><span>'+tr(name)+'</span><small>'+
        (need||tr(mark(cost))+' · '+sizeLabel(type))+'</small></button>'
    })
    box.innerHTML=planControl('matrix','Bauteile')+(visible?'<div class="matrix">'+tiles.join('')+'</div><div class="plan-buttons">'+
      planControl('plot','Bauland')+(!site.rail&&hasTech(site,railTech)?planControl('rail','Gleisanschluss'):'')+
      (!hasDock(site)&&site.skills.includes(14)?planControl('harbor','Baudock'):'')+'</div>':'')
    if(visible) drawBuildSamples(box,site)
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
  if(!floorPlan) return
  planCatalogue(worksite())
  if(panel.hidden) return
  const html=planContents()
  if(panel.lastHTML!==html) {
    panel.innerHTML=html
    const head=panel.querySelector('.plan-head')
    if(head) addHintButton(head)
    panel.lastHTML=html
  }
}
function planContents() {
  if(floorPlan.confirmExit) return '<strong>'+tr('Entwurf verwerfen?')+'</strong><div class="plan-buttons">'+
    planControl('resume','Weiterplanen')+planControl('discard','Verwerfen')+'</div>'
  const {result:q,mode,history,compare,folded,target,selection:o}=floorPlan
  const tip=placementError||(target?'Neuen Standort wählen':building?building==='plot'?'Grundstück':buildables[building][0]:
    mode==='remove'?'Bauteil zum Abreißen wählen':'Objekt markieren oder links ein Bauteil wählen.')
  const reason=q.issue?tr(q.issue)+(q.problem?' · '+(q.problem.x+1)+' / '+(q.problem.y+1):''):''
  const title='<div class="plan-head"><strong>'+tr('Bauen')+' · '+tr(mark(q.cost))+'</strong>'+planControl('fold',folded?'+':'−')+'</div>'
  const canOrder=!q.empty&&!q.issue&&!target&&!building
  const totals=[['Kaufen',q.purchase],['Verkauf',q.resale],['Umbau',q.fees]].map(([k,v])=>'<span>'+tr(k)+'<b>'+tr(mark(v))+'</b></span>').join('')
  const name=o||target
  const details=name?'<b>'+partName(name)+' · '+(name.w||2)+' × '+(name.d||2)+'</b>':''
  const hint=o?.type==='receiving'?'Für Lieferungen nötig. Zum Versetzen am Doppelpfeil ziehen.':'Doppelpfeil ziehen oder antippen.'
  const prompt=o?(movable(o)?'<br>'+tr(hint):''):(target?' · ':'')+tr(tip)
  const action=o?(o.type&&o.fixture===undefined?planControl('cut',o.type==='tree'?'Baum fällen':'Abreißen'):''):
    planControl('remove','Abreißen',false,mode==='remove')
  const compact=!!building&&(camera.width<800||camera.height<460)
  const choices=floorPlan.choices
  const order=planControl('order','Umbau beauftragen',!canOrder).replace('</button>',(q.empty?'':' · '+countdown(q.duration)+' s')+'</button>')
  const decision=choices?'<div class="opening-actions">'+order+planControl('stagger','Nur Pausen versetzen · 0 M')+
    planControl('discard','Abwarten')+'</div>':''
  return title+(folded?'':compact?'<p>'+tr(tip)+'</p>':(
    (choices?(floorPlan.outlook||'')+decision:'')+'<div class="plan-cost">'+totals+'</div><p>'+details+prompt+'</p>'+
    (reason?'<p class="plan-error">'+reason+'</p>'+(q.problem?planControl('problem','Problem zeigen'):''):'')+
    '<div class="plan-buttons">'+action+planControl('undo','Rückgängig',!history.length)+'</div>'+
    servicePanel(worksite())+(!compare&&!q.empty?investmentPreview(floorPlan.base,q.added,q):'')+(compare||'')+
    '<div class="plan-buttons">'+planControl('compare','Probelauf',!canOrder,!!compare)+(choices?'':planControl('discard','Verwerfen'))+'</div>'+
    (choices?'':order)))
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
  const {results,months,holiday}=sample.value
  plan.choices=results.length===3
  plan.compare=trialTable(results,months)+investmentPreview(base,q.added,q,results)
  plan.outlook=holiday?holidayTable(holiday,q):''
  planBoard()
  if(plan.choices) $('#planner').scrollTop=0
  else $('#planner .projection')?.scrollIntoView({block:'nearest'})
}
function holidayTable(holiday,q) {
  const options=['Abwarten','Tür','Pausen versetzen']
  const values=holiday.map(({shipped,mood,earned},i)=>{
    const cost=i===1?tr(mark(q.cost))+' · '+countdown(q.duration)+' s':'0 M'
    return '<tr><th>'+tr(options[i])+'<small>'+cost+'</small></th><td>'+shipped+
      '<small>'+(earned?'✓ +32 M':'−')+'</small></td><td>'+mood+' %</td></tr>'
  })
  return '<table class="holiday-trial"><caption>≈ '+tr('Bis Ende Dezember')+'</caption><thead><tr><th>'+
    tr('Probelauf')+'</th><th>'+tr('Verladen')+'</th><th>'+tr('Stimmung')+'</th></tr></thead><tbody>'+values.join('')+'</tbody></table>'
}
function trialTable(results,months) {
  const alternatives=results.length===3
  const titles=alternatives?['Vorher','Tür','Pausen versetzen']:['Vorher','Nachher']
  const rows=[
    ['Stück / Monat',m=>Math.round(m.packed)],
    ['Verladen · Stammwerk',m=>Math.round(m.delivered)],
    ['Weg des Wagens',m=>Math.round(m.distance)],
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

// Apply a free change of shifts only after the player selects it, leaving the door unbuilt.
function staggerInstead() {
  if(!hasControl||floorPlan.base!==state||!floorPlan.choices||!state.talks||!$('#planner [data-edit=stagger]')) return
  startComparison(state)
  sharedBreaks(state,false)
  closePlanner(false)
  saveLocal('resume')
}
function compareDoor() {
  if(!canAddDoor(state)||state.remodel) return
  openTool('plan')
  if(!floorPlan) return
  floorPlan.catalogue=false
  queueChange({kind:'door',y:6})
  const trial=comparePlans(floorPlan)

  // Keep the new opening above the quote on a phone and beside it in landscape.
  const panel=$('#planner'),room=flowRoom(panel)
  if(panel.offsetTop<camera.height/3&&camera.width<=760) {
    room.right=panel.offsetLeft-8
    room.top=8
  }
  focusInRoom(room,...iso(wallX+.5,6.5,.4),1.2)
  return trial
}
function comparisonSummary(s) {
  const m=refitResult(s)
  if(!m) return ''
  const trend=m.reason||((m.percent>0?'+':'')+m.percent+' % · '+products[s.product].name+' / Monat')
  return '<section class="refit-result">'+row('Seit dem Umbau',trend)+
    '<small>'+['Stammwerk','Verladen',m.loaded,'Wartezeit',Math.round(m.waits)+' s'].join(' · ')+'</small></section>'
}
