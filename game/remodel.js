'use strict'

// All assembly times are in simulation seconds, including the stagger along a painted row.
function buildSeconds(o) {
  if(o.raised) return 4
  if(strokes.includes(o.type)) return ['path','road'].includes(o.type)?4:6
  if(isFinisher(o.type)) return 8+o.w*o.d*2
  if(!o.type||departments[o.type]||o.type==='press'||o.type==='stack') return 11
  return 7
}
function startAssembly(s,o,duration,delay=0) {
  if(!duration) return
  o.buildStart=s.time+delay
  o.buildUntil=s.time+duration
  s.nextWork=Math.min(s.nextWork??Infinity,o.buildUntil)
}
function assemblyProgress(s,o) {
  if(!(o.buildUntil>s.time)) return 1
  const start=o.buildStart??s.remodel?.start??s.time
  return Math.max(0,(s.time-start)/(o.buildUntil-start))
}

// Each team lays a short stretch in order. Longer rows get several teams in parallel.
function buildRow(s,cells) {
  const point=equipmentPoint(cells.at(-1))
  const first=cell(cells[0].x,cells[0].y)
  for(const [i,o] of cells.entries()) {
    if(addBuilding(s,o,point,i%8)&&cells.length>1&&strokes.includes(o.type)) {
      s.objects.at(-1).row={start:s.time,first}
    }
  }
}

function constructionParts(s) {
  return [...s.presses,...s.lines,...s.objects,...s.fittings,...(s.doorWork||[]),...allPlants(s),s.water,s.rail,s.estate,s.perimeter].filter(Boolean)
}

// Only visit the site list on a handover, preserving overlapping orders and older saves.
function finishWork(s) {
  const remodel=s.remodel&&s.time>=s.remodel.until
  if(!remodel&&!(s.time>=s.nextWork)) return
  delete s.nextWork
  const ready=new Set()
  let tiles=0
  let completed
  for(const o of constructionParts(s)) {
    if(o.buildUntil>s.time) s.nextWork=Math.min(s.nextWork??Infinity,o.buildUntil)
    else if(o.buildUntil!==undefined) {
      // Reassign operators at delivery without invalidating the cached walking routes.
      if(departments[o.type]||reliefTable(o)) delete mapOf(s).shift

      // A second belt on the same line does not change its measured pace.
      if(o.type==='conveyor') {
        const id=conveyorLine(s,o)
        if(!s.objects.some(b=>b.type==='conveyor'&&b.buildUntil===undefined&&conveyorLine(s,b)===id)) resetConveyorPace(s,id)
      }
      if(!s.remodel&&buildables[o.type]&&!strokes.includes(o.type)) {
        ready.add(buildables[o.type][0])
        completed??=o
      }
      if(o.type==='hall'&&!o.buildFrom) tiles++
      reportAssembly(s,o)
      delete o.row
      delete o.buildStart
      delete o.buildUntil
      delete o.buildFrom
    }
  }
  if(tiles) printExtra(s,'project',{project:'hall',tiles})
  if(s.doorWork) {
    s.doorWork=s.doorWork.filter(o=>o.buildUntil)
    if(!s.doorWork.length) delete s.doorWork
  }
  if(remodel) {
    const jobs=s.remodel.jobs
    const site=jobs.find(j=>!j.removed)||jobs[0]
    delete s.remodel
    announce(s,'Umbau abgeschlossen.','info','archive','remodel',undefined,site&&equipmentPoint(site))
  } else if(ready.size) announce(s,'Bau abgeschlossen · '+[...ready].join(', '),'info','archive','build',undefined,equipmentPoint(completed))
}

// A draft owns only the changing floor plan. The clock, workers and ledger stay on the live game.
function newRemodel(s) {
  const draft={...s,design:true,money:Infinity,objects:s.objects.map((o,lot)=>({...o,lot})),presses:s.presses.map(p=>({...p})),fittings:s.fittings.map(o=>({...o}))}

  // An unlimited planning budget must not bring a retired monument back into the yard.
  draft.donation=visibleTribute(s)
  if(s.ventTargets) draft.ventTargets=s.ventTargets.map(o=>draft.presses[s.presses.indexOf(o)]||draft.objects[s.objects.indexOf(o)])
  return {base:s,revision:s.revision,draft,history:[]}
}
function movable(o) {
  return o&&!o.removed&&!['tree','hall'].includes(o.type)&&(o.type!=='duct'||o.raised)
}
function remodelParts(s,o,objects=s.objects) {
  return o.fixture!==undefined?s.fittings:o.type?objects:s.presses
}
function shiftPart(o,x,y,rot=o.rot||0) {
  if(o.type==='receiving') return {...o,x,y,w:rot?3:2,d:rot?2:3,rot,access:undefined,drop:undefined}
  if(!o.type||o.type==='boiler') return {...o,x,y,rot}
  if(o.fixture!==undefined&&o.type!=='bench') return {...o,x,y}
  const {w,d}=footprint(o.type,x,y,rot)
  return {...o,x,y,w,d,rot}
}
function changedPlace(a,b) {
  // Square machines turn without changing their footprint. Older presses omit the default angle.
  return a.x!==b.x||a.y!==b.y||a.w!==b.w||a.d!==b.d||Number(a.rot||0)!==Number(b.rot||0)
}

// Copy only the edited items so an undo does not copy up to 2,000 employee records.
function editRemodel(plan,edit) {
  const old=plan.draft
  const d={...old,revision:old.revision+1,objects:[...old.objects],presses:[...old.presses],fittings:[...old.fittings]}
  const {target,kind}=edit
  const gap=(x,y)=>{
    if(outerWall(d,x,y)) d.openings=[...(d.openings||[]),cell(x,y)]
    else d.gaps=[...(d.gaps||[]),y]
  }
  const add=o=>{
    const placed={...o,age:d.month,health:100}
    if(o.type==='dock') prepareDock(placed)
    if(departments[placed.type]) {
      d.plannedAssets=(d.plannedAssets||0)+1
      placed.plannedAsset=d.plannedAssets
    }
    if(placed.type==='conveyor') connectConveyor(d,placed)
    d.objects.push(placed)
  }
  if(kind==='wallMove') {
    gap(target.x,target.y)
    add(footprint('wall',edit.x,edit.y,edit.rot))
  } else if(kind==='cut') {
    if(!owned(d,edit.x,edit.y)||!standingTree(d,edit.x,edit.y)) return 'Bauteil wählen'
    d.felled=[...(d.felled||[]),cell(edit.x,edit.y)]
  } else if(kind==='replace') {
    const p=d.presses[edit.i]
    if(!p?.removed||p.service>0||p.buildUntil>d.time) return 'Nicht verfügbar'
    d.presses[edit.i]={...p,...newPressState(d)}
  } else if(kind==='move') {
    const list=remodelParts(d,target)
    if(!movable(target)||!list.includes(target)) return 'Maschine wählen'
    const moved=shiftPart(target,edit.x,edit.y,edit.rot)
    if(moved.type==='conveyor'&&changedPlace(target,moved)) connectConveyor(d,moved)
    list[list.indexOf(target)]=moved
    if(moved.type==='dock'&&!moved.rot&&moved.y===10) for(const road of dockRoads(d,moved)) add(road)
    if(target.raised&&(moved.x!==target.x||moved.y!==target.y)) {
      const issue=divertDuct(d,target,moved)
      if(issue) return issue
    }
    if(d.ventTargets?.includes(target)) d.ventTargets=d.ventTargets.map(o=>o===target?moved:o)
  } else if(kind==='remove') {
    if(!d.objects.includes(target)) return 'Bauteil wählen'
    d.objects.splice(d.objects.indexOf(target),1)
    if(target.lineId) {
      d.lines=d.lines.filter(l=>l.id!==target.lineId)
      d.objects=d.objects.map(o=>o.lineId===target.lineId?{...o,lineId:undefined}:o)
    }
  } else if(kind==='outer') {
    if(!outerWall(d,edit.x,edit.y)||wallGap(d,edit.x,edit.y)) return 'Feld belegt'
    d.openings=[...(d.openings||[]),cell(edit.x,edit.y)]
  } else if(kind==='gap') {
    if(!partitionRow(d,edit.y)||d.doors.has(edit.y)||d.gaps?.includes(edit.y)) return 'Nur in der Trennwand'
    d.gaps=[...(d.gaps||[]),edit.y]
  } else if(kind==='door') {
    if(!doors.includes(edit.y)||d.doors.has(edit.y)||d.gaps?.includes(edit.y)) return 'Nur in der Trennwand'
    d.doors=new Set([...d.doors,edit.y])
  } else if(kind==='plot') {
    if(!plots[edit.i]||d.parcels.includes(edit.i)||!bordersWorks(d,edit.i)) return 'Kein Anschluss'
    keepTrees(d,edit.i)
    d.parcels=[...d.parcels,edit.i]
    d.plots++
  } else if(kind==='rail') {
    if(d.rail||!hasTech(d,railTech)) return 'Nicht verfügbar'
    d.rail={product:d.product,cars:2,auto:false,train:null,received:0}
  } else if(kind==='harbor') {
    if(hasDock(d)||!d.skills.includes(14)) return 'Nicht verfügbar'
    d.water={...d.water,dock:true}
  } else if(kind==='pair') {
    const q=edit.quote
    if(q.issue||!q.path&&!(q.press&&q.bench)) return q.issue||'Kein Anschluss'

    // Keep a suggested pickup bound to its machine through moves and undo, never in the save.
    if(q.pickup) {
      const {press,object}=q.pickup
      const source=press>=0?d.presses[press]:d.objects[object]
      if(!source) return 'Vorschlag veraltet. Bitte erneut prüfen.'
      d.ventTargets=[...new Set([...(d.ventTargets||[]),source])]
    }
    const parts=new Map()
    for(const o of q.items) {
      add(o)
      parts.set(o,d.objects.at(-1))
    }
    if(q.press) {
      d.lines=[...d.lines]
      const pair=[q.press,q.bench].map(o=>{
        if(parts.has(o)) return parts.get(o)
        const copy={...o}
        d.objects[d.objects.indexOf(o)]=copy
        return copy
      })
      if(!commission(d,...pair,q.product)) return 'Kein Anschluss'
    }
  } else if(kind==='add') {
    for(const o of edit.cells) {
      if(isWallPanel(o.type)) {
        const {x,y}=o
        if(fixedWall(d,x,y)) gap(x,y)
        d.objects=d.objects.filter(b=>b.x!==x||b.y!==y||!isWallPanel(b.type))
      }
      add(o)

      // Include the route to the street, reusing existing pavement.
      if(o.type==='dock') for(const road of dockRoads(d,o)) add(road)
    }
  } else return 'Nicht verfügbar'
  if(count(d,'well')!==count(old,'well')) d.water={...d.water,well:!!count(d,'well')}
  if(['stack','fan','office'].includes(target?.type)) rerouteDucts(d)
  plan.history.push(old)
  plan.draft=d
  return ''
}

function undoRemodel(plan) {
  if(plan.history.length) plan.draft=plan.history.pop()
}
function remodelDuration(added,replacements,facility,moves=0,extra=0) {
  const work=4+3*moves+Math.ceil((added.length+extra)/2)+(facility?12:0)
  return Math.max(...added.map(buildSeconds),...replacements.map(buildSeconds),Math.min(28,work))
}
function remodelingChanges(plan) {
  const {base:s,draft:d}=plan
  const placed=new Map(d.objects.map(o=>[o.lot,o]))
  const moves=[],sales=[],added=d.objects.filter(o=>o.lot===undefined)
  const doorsAdded=[...d.doors].filter(y=>!s.doors.has(y))
  const gaps=(d.gaps||[]).slice(s.gaps?.length||0)
  const land=d.parcels.slice(s.parcels.length)
  const rail=d.rail&&!s.rail,harbor=hasDock(d)&&!hasDock(s)
  const lines=d.lines.filter(l=>l.id>s.lineSerial)
  const move=(before,after,i)=>{
    if(!after) sales.push({before,i})
    else if(changedPlace(before,after)) moves.push({before,after,i,fee:Math.max(3,Math.round((before.cost||160)*.1))})
  }
  s.fittings.forEach((o,i)=>move(o,d.fittings[i],i))
  s.objects.forEach((o,i)=>move(o,placed.get(i),i))
  s.presses.forEach((p,i)=>move(p,d.presses[i],i))
  const replacements=s.presses.flatMap((p,i)=>p.removed&&!d.presses[i].removed?[i]:[])
  const purchase=added.reduce((n,o)=>n+o.cost,0)+doorsAdded.length*DOOR_COST+replacements.reduce((n,i)=>n+s.presses[i].cost,0)+
    land.reduce((n,id,i)=>n+plotPrice(s)+30*i,0)+(rail?railCost:0)+(harbor?dockCost:0)
  const resale=sales.reduce((n,{before})=>n+valueOf(s,before),0)
  const openings=(d.openings||[]).slice(s.openings?.length||0)
  const felled=(d.felled||[]).slice(s.felled?.length||0)
  const fees=felled.length*2+moves.reduce((n,m)=>n+m.fee,0)+(gaps.length+openings.length)*4
  const cost=purchase+fees-resale
  const extra=sales.length+doorsAdded.length+gaps.length
  const duration=remodelDuration(added,replacements.map(i=>d.presses[i]),rail||harbor,moves.length,extra)
  const empty=!purchase&&!fees&&!sales.length&&!lines.length
  return {felled,openings,replacements,moves,sales,added,doorsAdded,gaps,land,rail,harbor,lines,purchase,fees,resale,cost,duration,empty}
}

// Check completed geometry. Temporary overlaps allow two machines to exchange places in two clicks.
function reviewRemodel(plan) {
  const {base:s,draft:d}=plan

  // A stale order must never sell a new object that happens to occupy an old index.
  if(s.revision!==plan.revision) return {...plan.result,cost:plan.result?.cost||0,issue:'Vorschlag veraltet. Bitte erneut prüfen.'}
  const q=remodelingChanges(plan)
  const fail=(issue,o)=>({...q,issue,problem:o})
  if(q.empty) return fail('')
  const busy=[...q.sales,...q.moves].find(change=>change.before.fitting||change.before.drain)
  if(busy) return fail('Umbau',busy.before)
  const lifting=[...q.sales,...q.moves].find(change=>hoisting(s,change.before))
  if(lifting) return fail('Nicht verfügbar',lifting.before)
  const activeRamp=s.lift.withdraw?.dock??(s.lift.rear?s.lift.targetDock:undefined)
  if(activeRamp&&!rearDock(d,activeRamp)) return fail('Nicht verfügbar')
  if(s.lost||s.remodel||d.objects.length>800) return fail('Nicht verfügbar')
  for(const {before:o} of q.sales) {
    if(o.type==='buffer'&&rackLoad(s,o,true)) return fail('Erst das Zwischenlager leeren.',o)
    if(o.type==='hall'&&[...d.objects,...d.fittings,...d.presses].some(it=>!it.raised&&it.type!=='hall'&&o.x>=it.x&&o.x<it.x+(it.w||2)&&o.y>=it.y&&o.y<it.y+(it.d||2))) return fail('Erst die Einrichtung verkaufen.',o)
  }
  if(storage(d).capacity<storage(d).used&&count(d,'store')<count(s,'store')) return fail('Zuerst das Lager leeren.')
  for(const o of [...q.added,...q.moves.map(m=>m.after)]) {
    if(o.fixture!==undefined) {
      const issue=fittingsIssue(d,o)
      if(issue) return fail(issue,o)
      continue
    }
    if(o.raised) continue
    const piece=o.type?o:footprint('press',o.x,o.y,0)
    const issue=buildingIssue(d,piece,o)
    if(issue) return fail(issue,o)
    if(o.type==='fan'&&!hallTile(d,o.x,o.y)) return fail('Die Absaugung gehört in die Halle.',o)
    if(o.type==='stack'&&hallTile(d,o.x,o.y)) return fail('Der Schornstein gehört ins Freie.',o)
  }
  const m=mapOf(d),field=flow(m,cell(...home))
  const clear=pos=>m.costs[cell(...pos)]&&field[cell(...pos)]<65535
  const [x,y]=officeExit(d)
  const guest=s.briefings?.current
  if(q.moves.some(m=>m.after.type==='office')&&(s.visit||guest&&guest.phase!=='walk')) {
    return fail('Erst die Treppe räumen lassen. Nach dem Besuch umbauen.',d.fittings[0])
  }
  if(!m.costs[cell(x,y)]) return fail('Das Feld vor der Bürotreppe freihalten.',{x,y})
  if(!clear([x,y])) return fail('Einen Weg vom Hallengang zur Bürotreppe öffnen.',{x,y})
  const gate=stationPoint(d,8)

  // The dispatcher visits the roller feed briefly. Only fixed posts and the turn need dedicated space.
  const aisles=[home,[3,5],gate]
  const reserved=new Set([...aisles,[x,y]].map(p=>cell(...p)))
  reserveDispatch(d,m,reserved)
  const furnitureAccess=[]
  const area=stockArea(d)
  if(!clear(gate)) return fail('Lkw-Zufahrt freihalten',area)
  if(changedPlace(stockArea(s),area)||stockArea(s).access) {
    // Separate unloading and collection wherever possible, favouring short walks to each side.
    const spots=workSpots(m,area,reserved).filter(clear)
    if(!spots.length) return fail('Zugang fehlt',area)
    const fromGate=flow(m,cell(...gate))
    const [drop]=spots.sort((a,b)=>fromGate[cell(...a)]-fromGate[cell(...b)])
    const [access=drop]=spots.slice(1).sort((a,b)=>field[cell(...a)]-field[cell(...b)])
    furnitureAccess[area.fixture]={access,drop}
  }
  const {access:pickup=stockPoint(d),drop=stockDrop(d)}=furnitureAccess[area.fixture]||{}
  if(!clear(pickup)||!clear(drop)) return fail('Zugang fehlt',area)
  reserved.add(cell(...pickup))
  reserved.add(cell(...drop))
  const access=[]
  for(const [i,p] of d.presses.entries()) {
    const preferred=p.access||stations[i]
    const spots=workSpots(m,{...p,w:2,d:2},reserved).filter(clear)
    const point=spots.find(a=>cell(...a)===cell(...preferred))||spots[0]
    if(!point) return fail('Zugang fehlt',p)
    reserved.add(cell(...point))
    access.push(point)
  }
  for(const [i,o] of d.fittings.entries()) {
    if(!i||i>=4) continue
    const spots=workSpots(m,o,reserved).filter(clear)
    if(i===2&&clear([o.x-1,o.y+1])&&!reserved.has(cell(o.x-1,o.y+1))) spots.push([o.x-1,o.y+1])
    const take=preferred=>{
      const j=spots.findIndex(a=>cell(...a)===cell(...preferred))
      const spot=spots.splice(Math.max(0,j),1)[0]
      if(spot) reserved.add(cell(...spot))
      return spot
    }
    const a=take(i===3?[o.x+1,o.y+1]:o.rot?[o.x+1,o.y]:[o.x+(i===1?1:0),o.y+1])
    const drop=i===3?null:take(i===1?[o.x,o.y+1]:[o.x-1,o.y+1])
    if(!a||i!==3&&!drop) return fail('Zugang fehlt',o)
    furnitureAccess[i]={access:a,drop}
  }

  // The trolley can still be returning from the last job. Keep its next routing point connected.
  const trolley=s.cart.next||[s.cart.x,s.cart.y]
  for(const [x,y] of [...aisles,dispatchSpot(d),trolley]) {
    if(!clear([x,y])) return fail('Transportweg zum Packtisch blockiert.',{x,y})
  }
  for(const l of d.lines) {
    const press=lineMachine(d,l.id),bench=lineBench(d,l.id)
    if(!lineWorkplaces(m,press,bench,reserved).every(pos=>pos&&clear(pos))) return fail('Zwei freie Bedienfelder nötig',press)
  }
  const fans=connectedFans(d),oldFans=connectedFans(s)
  for(const o of d.objects) {
    if(isFinisher(o.type)&&finishSpots(d,o).length<3) return fail('Zugang fehlt',o)
    if(departments[o.type]||reliefTable(o)) {
      if(reliefTable(o)&&!closeToTable(d,o)) return fail('Neben den Packtischen platzieren',o)
      const spot=workSpots(m,o,reserved).find(clear)
      if(!spot) return fail('Zugang fehlt',o)
      reserved.add(cell(...spot))
    }
    const original=s.objects[o.lot]
    if(o.type==='fan'&&!intakeSource(d,o)&&(!original||intakeSource(s,original))) return fail('Keine Maschine in Reichweite.',o)
    if(o.type==='fan'&&!fans.includes(o)&&(!original||oldFans.includes(original))) return fail('Kein Weg zum Schornstein.',o)
    if(o.type==='dock') {
      if(rearDock(d,o.x)&&liftCycle(d,o.x).blocked) return fail('Staplerweg freihalten',o)
      if(!dockReady(d,o)&&(!original||dockReady(s,original))) return fail('Kein Anschluss',o)
      if(dockRoads(d,o).length&&(!original||!dockRoads(s,original).length)) return fail('Kein Anschluss',o)
    }
    if(rollerCrane(o)&&craneLaneBlocked(d)) return fail('Lkw-Zufahrt freihalten',o)
    if(o.type==='crane'&&original&&craneDock(s,original)&&!craneDock(d,o)) return fail('Erst den Portalkran versetzen oder verkaufen.',o)
  }
  if(d.ventTargets) {
    const leaks=draftExhaust(d).leaks
    for(const o of d.ventTargets) {
      if(!d.objects.includes(o)&&!d.presses.includes(o)) return fail('Maschine wählen',o)
      if(leaks.includes(o)) return fail('Absaugung für diese Maschine außer Reichweite oder belegt.',o)
    }
  }
  if(d.objects.some(o=>o.type==='duct'&&o.raised&&onMap(d.fittings[0],o.x,o.y))) return fail('Feld belegt',d.fittings[0])
  if(q.cost>s.money) return fail('Zu wenig Geld')
  return {...q,access,furnitureAccess,issue:''}
}

// Called only after a full review, on the live factory or an isolated forecast copy.
function applyRemodel(s,d,q,site=true) {
  const until=s.time+q.duration
  const belts=conveyorLines(s)
  const beltsToConnect=[],jobs=[]
  const originals=[...s.objects]
  const byDraft=new Map(d.objects.map(o=>[o,originals[o.lot]]))
  const job=(o,from,delay=0)=>{
    const {x,y,w=2,d=2,type='press'}=o
    jobs.push({x,y,w,d,type})
    if(site) {
      startAssembly(s,o,q.duration,delay)
      if(from) {
        o.buildFrom=from
        if(!o.type&&q.replacements.includes(s.presses.indexOf(o))) o.replacement=true
      }
      if(o.lineId) holdLine(s.lines.find(l=>l.id===o.lineId),until)
    }
  }
  for(const {i,before} of q.sales) {
    releaseBuilding(s,originals[i])
    jobs.push({x:before.x,y:before.y,w:before.w,d:before.d,type:before.type,removed:true})
  }
  for(const i of q.replacements) {
    tradePress(s,s.presses[i],0)
    if(!q.moves.some(m=>!m.before.type&&m.i===i)) job(s.presses[i])
  }
  for(const i of q.land) buyPlot(s,i)
  const duration=site?q.duration:0
  if(q.rail) buildRail(s,Math.min(duration,railRun))
  if(q.harbor) buildDock(s,duration)
  for(const y of q.doorsAdded) {
    buildDoor(s,y,duration)
    jobs.push({x:5,y,w:1,d:1,type:'door'})
  }
  for(const k of q.felled) {
    const x=Math.floor(k/64)-14,y=k%64-14
    s.felled??=[]
    s.felled.push(k)
    book(s,-2,'Baum fällen','service',[x,y,1])
    jobs.push({x,y,w:1,d:1,type:'tree',removed:true})
  }
  for(const k of q.openings) {
    const x=Math.floor(k/64)-14,y=k%64-14
    s.openings??=[]
    s.openings.push(k)
    book(s,-4,'Umbau','service',[x,y,1])
    jobs.push({x,y,w:1,d:1,type:'wall',removed:true})
  }
  for(const y of q.gaps) {
    s.gaps??=[]
    s.gaps.push(y)
    book(s,-4,'Umbau','service',[5,y,1])
    jobs.push({x:5,y,w:1,d:1,type:'wall',removed:true})
  }

  // Retarget each cart once, including a swap of two machines.
  if(s.partLoads) for(const b of s.partLoads) if(b.to<0) {
    const move=q.moves.find(({before:o})=>departments[o.type]&&-cell(o.x,o.y)===b.to)
    if(move) b.to=-cell(move.after.x,move.after.y)
  }
  for(const {before,after,i,fee} of q.moves) {
    const o=remodelParts(s,before,originals)[i]
    const from=[o.x,o.y]
    const {x,y,w,d:depth,rot}=after
    Object.assign(o,{x,y,rot})
    if(after.type) Object.assign(o,{w,d:depth})
    if(o.type==='conveyor') beltsToConnect.push(o)
    job(o,from)
    book(s,-fee,'Umbau','service',equipmentPoint(o))
  }
  assignWorkplaces(s,q)
  if(q.moves.some(m=>m.before.fixture!==undefined||!m.before.type)||q.gaps.length||q.openings.length) s.remodeled=true
  resetCartPickups(s)

  // A continuous stroke has one cash overlay, independent of how many pieces it buys.
  const strokesAt=new Map()
  for(const o of q.added) if(strokes.includes(o.type)) strokesAt.set(o.type,equipmentPoint(o))
  let run=0,last
  for(const o of q.added) {
    const item={...o}
    delete item.lineId
    delete item.plannedAsset
    if(item.type==='buffer'&&item.station?.startsWith('in-plan')) delete item.station
    const placed=installBuilding(s,item,strokesAt.get(o.type)||equipmentPoint(o))
    if(placed.type==='conveyor') beltsToConnect.push(placed)
    byDraft.set(o,placed)
    run=strokes.includes(o.type)&&o.type===last?(run+1)%8:0
    last=o.type
    job(placed,null,run*q.duration/14)
  }
  // Resolve a rack linked to a shop purchased in the same blueprint.
  const inputs=new Map(q.added.filter(o=>o.plannedAsset).map(o=>[shopInputQueue(o),shopInputQueue(byDraft.get(o))]))
  for(const o of q.added) if(o.type==='buffer'&&o.station?.startsWith('in-plan')) {
    byDraft.get(o).station=inputs.get(o.station)
  }
  for(const l of q.lines) {
    commission(s,byDraft.get(lineMachine(d,l.id)),byDraft.get(lineBench(d,l.id)),l.product,site?until:0)
  }
  for(const belt of beltsToConnect) connectConveyor(s,belt)
  refreshConveyorPace(s,belts)
  s.revision++
  if(site&&jobs.length) s.remodel={start:s.time,until,jobs}
}
function orderRemodel(s,plan) {
  if(s!==plan.base) return false
  const q=reviewRemodel(plan)
  if(q.issue||q.empty) return false

  // Keep the last pre-purchase balance when the owner builds while the clock is paused.
  if(q.lines.length) checkExpansion(s)
  startComparison(s)
  startCrossingCheck(s,q)
  applyRemodel(s,plan.draft,q)

  // Only a confirmed project can post vacancies. Drafts and comparison runs never post them.
  for(const line of q.lines) advertiseLine(s,line)
  return true
}

function validRemodel(s) {
  const point=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isInteger)&&owned(s,...a)
  const original=originalFurniture()
  if(!Array.isArray(s.fittings)||s.fittings.length!==original.length||original.some((o,i)=>{
    const b=s.fittings[i]
    if(!b||b.type!==o.type||b.fixture!==i||!point([b.x,b.y])||b.access&&!point(b.access)||b.drop&&!point(b.drop)) return true
    if(o.type==='receiving') {
      if(!b.access||!b.drop) return !!(b.access||b.drop)||changedPlace(s.eastGate?eastStockArea:o,b)
      if(!point([b.x+b.w-1,b.y+b.d-1])) return true
    }
    return b.w!==(b.rot?o.d:o.w)||b.d!==(b.rot?o.w:o.d)
  })) return false
  for(const list of [s.trunks,s.felled]) {
    if(list!==undefined&&(!Array.isArray(list)||list.length>trees.length||list.some(k=>!Number.isInteger(k)||k<0||k>=4096))) return false
  }
  if(s.openings!==undefined&&(!Array.isArray(s.openings)||s.openings.some(k=>!Number.isInteger(k)||!outerWall(s,Math.floor(k/64)-14,k%64-14)))) return false
  if(s.gaps!==undefined&&(!Array.isArray(s.gaps)||s.gaps.some(y=>!partitionRow(s,y)||s.doors.includes(y)))) return false
  if(s.presses.some(p=>p.access&&!point(p.access))) return false
  if(s.cart.pickup&&!(s.cart.pickup===1&&cartStops(s).length===2)) return false
  if([...s.objects,...s.presses,...s.fittings].some(o=>o.buildFrom&&!point(o.buildFrom))) return false
  if(s.doorWork!==undefined&&(!Array.isArray(s.doorWork)||s.doorWork.length>doors.length||
      s.doorWork.some(o=>!o||!s.doors.includes(o.y)||!Number.isFinite(o.buildUntil)))) return false
  if(s.nextWork!==undefined&&!Number.isFinite(s.nextWork)) return false
  for(const [o,max] of [[s.estate,estateThresholds.length],[s.perimeter,fences.length-1]]) {
    if(o!==undefined&&(!Number.isInteger(o?.level)||o.level<0||o.level>max)) return false
  }
  for(const o of constructionParts(s)) {
    if(o.buildUntil!==undefined&&!Number.isFinite(o.buildUntil)) return false
    if(o.row!==undefined&&(!Number.isFinite(o.row?.start)||!(o.row.start<=o.buildStart)||!Number.isInteger(o.row.first))) return false
    if(o.buildStart!==undefined&&(!Number.isFinite(o.buildStart)||!(o.buildUntil>o.buildStart))) return false
  }
  const site=s.remodel
  if(!site) return true
  return Number.isFinite(site.start)&&site.start<=s.time&&Number.isFinite(site.until)&&site.until>site.start&&
    Array.isArray(site.jobs)&&site.jobs.length<=1700&&site.jobs.every(o=>point([o.x,o.y])&&
      (Object.hasOwn(buildables,o.type)||original.some(b=>b.type===o.type))&&[o.w,o.d].every(n=>Number.isInteger(n)&&n>=1&&n<=6))
}

// Founding plans use the same physical access and delivery points as later construction.
function assignWorkplaces(s,q) {
  for(const [i,p] of s.presses.entries()) {
    const a=q.access[i]
    if(a[0]===stations[i][0]&&a[1]===stations[i][1]&&p.x===1&&p.y===3+3*i) delete p.access
    else p.access=a
  }
  for(const [i,points] of q.furnitureAccess.entries()) if(points) Object.assign(s.fittings[i],points)
}

// Every plan starts with the same equipment, one passage and the same working capital.
// Fixture numbers refer to the permanent positions in originalFurniture, not their coordinates.
const foundingLayouts=[
  {name:'Reihenbau',officeX:6},
  {name:'Osttor',officeX:3,eastGate:true,machines:[[2,3,4,4],[2,6,4,6]],
    fixtures:[[1,7,6],[2,10,5],[3,9,1]]},
  {name:'Winkelbau',officeX:9,corner:true,machines:[[1,3,3,4],[2,6,4,6]],
    fixtures:[[1,7,4,1],[2,6,7],[3,10,5],[4,2,8]]}
]
function arrangeWorkshop(s,index) {
  // Include all land under the building and driveway in the deed.
  const layout=foundingLayouts[index]||foundingLayouts[0]
  s.extendedHall=true
  if(layout.eastGate) {
    s.eastGate=true
    Object.assign(stockArea(s),eastStockArea)
  }
  s.parcels=[...deedParcels(s)]
  s.plots=s.parcels.length

  // Only new deeds put the office against the rear wall. Saved layouts keep their own stairs.
  Object.assign(s.fittings[0],{x:layout.officeX,y:hallBack(s)})
  s.revision++
  if(!layout.fixtures) return

  // Keep the side entrance and the corner office stairs clear of the old roadside tree.
  if(s.eastGate||layout.corner) s.felled=[cell(13,-1)]
  if(s.eastGate) {
    // Align the preparation tools with the aisle from the east stockroom.
    for(const [i,o] of s.objects.entries()) Object.assign(o,{x:3,y:1+i})
  }
  const plan=newRemodel(s)
  const d=plan.draft
  for(const [i,[x,y,a,b]] of layout.machines.entries()) {
    Object.assign(d.presses[i],{x,y,access:[a,b]})
  }
  for(const [i,x,y,rot=0] of layout.fixtures) {
    d.fittings[i]=shiftPart(d.fittings[i],x,y,rot)
  }
  const q=reviewRemodel(plan)
  if(q.issue) throw Error(layout.name+' · '+q.issue)
  s.presses=d.presses
  s.fittings=d.fittings
  assignWorkplaces(s,q)
  s.revision++
  syncCareerGoal(s)
}

// The original furniture predates the catalogue. Give it real footprints without charging old saves.
const eastStockArea={x:12,y:-5,w:1,d:5}
function originalFurniture(east=false) {
  return [
    {type:'office',x:6,y:0,w:officePlan.width,d:officePlan.depth,cost:300},
    footprint('bench',7,5,0),footprint('bench',10,5,0),
    {type:'cartons',x:10,y:1,w:3,d:1,cost:50},
    {type:'crates',x:10,y:8,w:3,d:1,cost:30},
    {type:'shed',x:-5,y:3,w:4,d:2,cost:140},
    {type:'boiler',x:-3,y:1,w:1,d:1,cost:110},
    {type:'receiving',cost:60,...(east?eastStockArea:{x:-2,y:7,w:2,d:3})}
  ].map((o,fixture)=>({...o,fixture}))
}
function mainTables(s) {return s.fittings.slice(1,3)}
function deliveryPoint(s) {return s.fittings[1].drop||delivery}
function cartonPoint(s) {return s.fittings[3].access||[11,2]}

// All upstairs positions refer to the original 4 × 4 fixture. The extra approach square
// belongs to the walking network, not to the building or the construction bill.
const officePlan={
  width:4,depth:4,level:2.22,partition:2.14,
  flight:3,landing:1.13,steps:10,entry:.69,aisle:2.55,
  chair:[1.14,2.73],desk:[.23,3.05],secretary:[1.22,.78],
  wait:[2.56,1.21],guest:[2.55,2.94]
}

function stairPoint(i) {
  const {flight,landing,depth,steps,level}=officePlan
  return [flight+.5,landing+(i-.5)*(depth-landing)/steps,level*(1-i/(steps+1))]
}

function officeExit(s) {
  const {x,y}=s.fittings[0]
  return [x+officePlan.flight,y+officePlan.depth]
}

// Walk from the leather chair to the street via the same two doors and landing as the visitor.
function officeStairs(s) {
  const {x,y}=s.fittings[0]
  const {level,steps,chair,wait,aisle,flight,entry,depth}=officePlan
  const path=[chair,[aisle,chair[1]],wait,[aisle,entry],[flight+.5,entry],stairPoint(0)]
  for(let i=1;i<=steps;i++) path.push(stairPoint(i))
  path.push(stairPoint(steps+1),[flight+.5,depth+.5,0])
  return path.map(([u,v,z=level])=>[x+u,y+v,z])
}

function belowOffice(o,x,y) {
  return o.type==='office'&&(x<o.x+officePlan.flight||y<o.y+1)
}

function besidePackingTable(o,b) {
  return o.x>=b.x-2&&o.x<b.x+b.w+2&&o.y>=b.y-1&&o.y<=b.y+b.d+1
}
function closeToTable(s,o) {
  return mainTables(s).some(b=>besidePackingTable(o,b))
}
function outerWall(s,x,y) {return originalHall(s,x,y)&&(x===0||y===hallBack(s))}
function wallGap(s,x,y) {return s.openings?.includes(cell(x,y))}
function partitionRow(s,y) {return Number.isInteger(y)&&y>=(s.extendedHall?0:1)&&y<9}
function fixedWall(s,x,y) {
  if(outerWall(s,x,y)) return !wallGap(s,x,y)
  return x===5&&partitionRow(s,y)&&!s.doors.has(y)&&!s.gaps?.includes(y)
}
function existingWallRotation(s,x,y) {
  const panel=s.objects.find(o=>o.x===x&&o.y===y&&isWallPanel(o.type))
  if(panel) return Number(panel.rot||0)
  if(fixedWall(s,x,y)) return Number(y!==hallBack(s))
}
function fittingsIssue(s,o) {
  if(o.type==='receiving') return buildingIssue(s,{...o,type:'store'},o)
  if(o.type==='shed'||o.type==='boiler') {
    for(let x=o.x;x<o.x+o.w;x++) for(let y=o.y;y<o.y+o.d;y++) {
      if(hallTile(s,x,y)) return 'Kein Platz im Werk.'
    }
    return buildingIssue(s,{...o,type:'store'},o)
  }
  for(let x=o.x;x<o.x+o.w;x++) for(let y=o.y;y<o.y+o.d;y++) {
    if(!hallTile(s,x,y)) return 'Kein Platz im Werk.'
    if(fixedWall(s,x,y)&&!(o.type==='office'&&y===hallBack(s))) return 'Feld belegt'
    if(s.objects.some(b=>b.type!=='hall'&&(!b.raised||o.type==='office')&&onMap(b,x,y)&&
      !(b.type==='path'&&belowOffice(o,x,y)))) return 'Feld belegt'
    if(s.presses.some(p=>x>=p.x&&x<p.x+2&&y>=p.y&&y<p.y+2)) return 'Feld belegt'
    if(s.fittings.some(b=>b!==o&&onMap(b,x,y))) return 'Feld belegt'
  }
  return ''
}
