'use strict'

// A machine inspection is a temporary map layer. It never changes production or the saved overlay.
function inspectedMachine(s,win) {
  const kind=win?.dataset.kind
  if(kind==='object') {
    const o=win.objectTarget||selected
    if(o&&s.objects.includes(o)&&!win.saleTarget&&(departments[o.type]||isFinisher(o.type)||['press','bench'].includes(o.type))) return o
  }
  if(kind==='cart') return s.cart
  if(kind==='press0'||kind==='press1') return s.presses[+kind.at(-1)]
  if(kind==='table0'||kind==='table1') return s.fittings[1+Number(kind.at(-1))]
}

const flowColors={input:'#58d8ff',output:'#68f6b3',selected:'#ffd35a',blocked:'#ff8065'}
const normalFlowStates=new Set(['Läuft','Los fertig','Bereit','Bedienung unterwegs','Wartet auf Abruf',
  'Wartet auf Freigabe','Lkw unterwegs','Wartet auf Abholung','Unterwegs','Teile abholen','Teile unterwegs','Wartet auf Teilewagen','Kein Auftrag'])
function stationStatusLabel(status) {
  return status==='Betriebsmittel fehlen'?'Geld für Verarbeitung fehlt':status
}
function flowKey() {
  return '<div class="flow-key"><span>Eingang</span><span>Ausgabe</span>'+
    '<span>Störung</span>'+button('Übersicht','flowFit')+'</div>'
}

// Only installed stages and current consumers belong on the map. A future recipe is shown in the window.
function machineFlow(s,target,overview=false) {
  const nodes=[],links=[],byType=new Map(),queues=new Set()
  const upstream=new Set(),downstream=new Set()
  const add=(id,point,name,status='',level='output')=>{
    const node={id,point,name,status,level}
    nodes.push(node)
    return node
  }
  const station=(o,id,name,status,level)=>{
    const pose=constructionPose(s,o)
    const n=add(id,equipmentPoint(pose),name,status,o===target?'selected':level)
    n.pose=pose
    n.machine=o
    return n
  }
  const connect=(from,to,via=[])=>{
    from.hasConsumer=true
    links.push({from,to,via})
  }
  const obj=o=>'obj:'+s.objects.indexOf(o)
  const part=departments[target.type]
  const machine=activeFinisher(s)
  const main=(s.finishRun?target===machine:s.presses.includes(target))||target===s.cart||target.fixture!==undefined
  const root=target.type
  for(const o of s.objects) if(departments[o.type]) {
    if(!byType.has(o.type)) byType.set(o.type,[])
    byType.get(o.type).push(o)
  }

  // Shared bins permit several producers and branches. Never infer a connection through a missing stage.
  function sources(key) {
    if(!byType.has(key)||upstream.has(key)) return
    upstream.add(key)
    sources(departments[key][5])
  }
  function consumers(key) {
    downstream.add(key)
    for(const k of byType.keys()) if(departments[k][5]===key&&!downstream.has(k)) consumers(k)
  }
  if(part) {
    sources(part[5])
    consumers(root)
  }
  const usesKit=(id,key,to)=>{
    const b=inputLoad(s,to,key)
    return b?b.type===null:freeKits(s,componentFor(id,key))>0
  }
  const needs=(id,to)=>partLists[id].some(key=>downstream.has(key)&&!usesKit(id,key,to))
  const lines=s.lines.filter(l=>overview&&l.remaining||target.lineId===l.id||part&&needs(l.product,l.id))

  // An idle main line may still have the last contract's status. Focus on the lines with work.
  const showMain=overview?s.job||!lines.length:main||part&&s.job&&needs(s.product,0)
  const productsInUse=lines.map(l=>[l.product,l.id])
  if(showMain&&s.job) productsInUse.push([s.product,0])
  for(const [id,to] of productsInUse) for(const key of partLists[id]) if(!downstream.has(key)&&!usesKit(id,key,to)) sources(key)
  const staff=new Map()
  if(upstream.size||downstream.size) for(const w of s.workers) staff.set(w.serial,w)
  const parts=new Map()
  for(const key of new Set([...upstream,...downstream])) {
    const [name,,,item,,input]=departments[key]
    const qty=freeParts(s,key),limit=partsTarget(s,key)
    queues.add('part-'+key)
    const batch=byType.get(key).map(o=>{
      const n=station(o,obj(o),name,departmentStatus(s,o,staff.get(o.operator)),upstream.has(key)?'input':'output')
      n.detail=item+' · '+qty+' / '+limit
      if(!input) {
        const [material]=shopMaterials[key]
        n.source=[products[material].material]
      }
      if(input&&!byType.has(input)) {
        const stocked=inputLoad(s,-cell(o.x,o.y),input)||freeParts(s,input)
        n.source=[(stocked?'Lager':'Fehlt')+' · '+departments[input][3]]
      }
      return n
    })
    parts.set(key,batch)
  }

  // The press takes stocked assemblies before buying missing parts. A purchased part has no local machine.
  function supply(product,presses,available,to) {
    const external=[],supplies=[]
    const source=(key,mode,label)=>{
      supplies.push({key,mode,label})
      external.push(mode+' · '+label)
    }
    for(const key of partLists[product]) {
      if(substitutesRaw(product,key)&&!partAvailability(s,product,key,to)) continue
      const component=componentFor(product,key)
      const b=inputLoad(s,to,key)
      if(b?.carrying) external.push(partCargoLabel(b))
      if(usesKit(product,key,to)) source(key,'Lager',products[component].name)
      else {
        for(const n of parts.get(key)||[]) for(const p of presses) connect(n,p)
        const stocked=b||freeParts(s,key)>0
        if(!byType.has(key)||!stocked&&s.network.buyParts) {
          const mode=stocked?'Lager':!s.network.buyParts?'Fehlt':pendingPart(s,key)?'Unterwegs':
            unloadingPart(s,key)?'Wird entladen':'Zukauf'
          source(key,mode,recipeInputName(product,key))
        }
      }
    }
    const stock=nodes.find(n=>n.stock===product)||add('storage',[...stockPallet(stockArea(s),0).slice(0,2),.4],products[product].material,
      available>0?'':blankTruck(s,product)?'Unterwegs':'Material fehlt','input')
    stock.stock=product
    stock.detail=String(available)
    for(const p of presses) {
      p.supplies=supplies
      connect(stock,p)
    }
    if(external.length) (presses.find(p=>p.level==='selected')||presses[0]).source=external
  }
  for(const [key,batch] of parts) {
    for(const producer of parts.get(departments[key][5])||[]) for(const n of batch) connect(producer,n)
  }

  // Only matched can halves meet at the trolley. Serial stations hand over their work first.
  if(showMain) {
    for(const key of stageKeys) queues.add(key)
    const packing=target.fixture!==undefined
    const presses=s.finishRun?[]:s.presses.map((p,i)=>station(p,'press'+i,p.name,
      p.removed?'Verkauft':!employee(s,i)?'Personal fehlt':p.state,main?'input':'output'))
    if(machine) {
      const data=stationData(s,machine)
      presses.push(station(machine,obj(machine),data.name,data.status,main?'input':'output'))
    }
    const serial=!s.finishRun&&finishingLine(s)
    if(s.job&&presses.length) supply(s.product,serial?[presses[0]]:presses,availableInputs(s,s.product),0)
    if(serial) {
      connect(presses[0],presses[1])
      presses[0].detail=serial.item+' · '+s.presses[0].buffer+' / '+bufferLimit(s,'cart')
      if(target===s.presses[0]) presses[1].level='output'
    }
    const stops=cartStops(s),end=deliveryPoint(s)
    const center=([x,y])=>[x+.5,y+.5,.25]
    const cart=add('cart',center(stops[0]),'Teilewagen',employee(s,2)?'':'Fahrer fehlt',
      target===s.cart?'selected':packing?'input':'output')
    const drop=add('cart',center(end),'','',packing?'input':'output')
    const pickups=[cart]
    if(stops.length>1) pickups.push(add('cart',center(stops[1]),'','',cart.level))
    if(serial) connect(presses[1],cart)
    else for(const [i,p] of presses.entries()) connect(p,pickups[i]||cart)
    for(const [i,from] of pickups.entries()) {
      const start=stops[i],dest=stops[i+1]||end
      const path=route(s,start,dest)
      if(!path.length&&cell(...start)!==cell(...dest)) {
        cart.status='Durchgang blockiert'
        cart.breakAt=center(s.chatting?[wallX,5]:start)

        // A conversation can stop both directions of travel. Trace each real approach out of the doorway.
        if(overview&&s.chatting) {
          const crossing=[wallX,5]
          const before=route(s,crossing,start),after=route(s,crossing,dest)
          if(before.length&&after.length) {
            const way=[...before.slice(0,-1).reverse(),crossing,...after.slice(0,-1)]
            connect(from,pickups[i+1]||drop,way.map(center))
          }
        }
      } else connect(from,pickups[i+1]||drop,path.slice(0,-1).map(center))
    }
    if(s.cart.stopped) cart.status='Durchgang blockiert'
    const lift=add('order',[9.5,9.5,.4],loadingMode(s)==='direct'?'Portalkran':'Stapler',!employee(s,6)||!loadingStaff(s)?'Versand unbesetzt':'')
    for(const [i,t] of mainTables(s).entries()) {
      const table=station(t,'table'+i,'Packtisch '+(i+1),t.buildUntil>s.time?'Umbau':employee(s,3+i)?'':'Personal fehlt','output')
      connect(drop,table)
      connect(table,lift)
    }
    const lot=dispatchLot(s)
    const ship=add(lot?.internal?'storage':'order',lot?.internal?equipmentPoint(s.fittings[4]):shippingBay(s),
      lot?.internal?'Lager':'Versand',lot?'':'Kein Auftrag')
    ship.detail=products[lot?.product??s.product].name
    connect(lift,ship)
  }

  // Cartons from every bench share the dispatch ramp. Special loads keep a separate haulier.
  for(const l of lines) {
    const press=lineMachine(s,l.id)
    const bench=lineBench(s,l.id)
    const a=station(press,obj(press),'Linie '+l.id+' · '+lineToolName(press.type,l.product),l.state,target===bench?'input':'output')
    const b=station(bench,obj(bench),'Packtisch',l.crew[1]==null?'Personal fehlt':'','output')
    queues.add('line-'+l.id)
    supply(l.product,[a],availableInputs(s,l.product,l.id),l.id)
    connect(a,b)
    const gate=add('order',boxedGoods(l)?shippingBay(s):sideGate,'Abholung')
    gate.detail=products[l.product].name
    connect(b,gate)
  }
  const d=stationData(s,target)
  if(!part&&!main&&!lines.length) station(target,root?obj(target):'press'+s.presses.indexOf(target),d.name,d.status,'selected')
  const inspected=nodes.find(n=>n.level==='selected')
  if(inspected) {
    if(d.reason) inspected.source=[...new Set([...(inspected.source||[]),d.reason])]
    if(d.cart&&d.status==='Durchgang blockiert') inspected.breakAt=[wallX+.5,5.5,.25]
    inspected.status=d.status
    if(d.cause==='access') inspected.breakAt=[d.crew.spot[0]+.5,d.crew.spot[1]+.5,.3]
    inspected.workplace=d.crew.spot
  }
  for(const n of nodes) {
    if(n.pose&&departments[n.pose.type]&&!n.hasConsumer) n.exit='Kein Abnehmer im Werk'
    n.blocked=!!(n.status&&!normalFlowStates.has(n.status)||n.source?.some(text=>text.startsWith('Fehlt')))
  }
  return {nodes,links,queues}
}

// Every rectangle beside an obstruction is a possible place to frame the map.
function roomsOutside(room,{left,right,top,bottom}) {
  if(left>=right||top>=bottom||left>=room.right||right<=room.left||top>=room.bottom||bottom<=room.top) return [room]
  return [{...room,right:left},{...room,left:right},{...room,bottom:top},{...room,top:bottom}]
    .filter(r=>r.left<r.right&&r.top<r.bottom)
}

// Frame the chain once, leaving the player free to pan and zoom afterwards.
function flowRoom(win) {
  const {width,height}=camera
  const tools=$('#tools')
  const room={left:tools.offsetLeft+tools.offsetWidth+6,right:width-8,top:height>=430?60:8,bottom:height-8}

  // A right-docked landscape sheet and the diagnosis share the same camera bounds.
  const beside=win.offsetLeft>width/3||win.id==='win-constraints'&&width>=520&&innerHeight<=490
  if(width<=760&&!beside) {
    // The mayor's reminder can occupy more than one line above a phone's map.
    if(notificationShelf.pond) room.top=Math.max(room.top,deskTop())

    // A tall bottom sheet can start above the first third. Use the larger free space.
    if(win.offsetTop>height-win.offsetTop-win.offsetHeight) room.bottom=win.offsetTop-5
    else room.top=win.offsetTop+win.offsetHeight+5
  } else if(win.offsetLeft+win.offsetWidth/2>width/2) room.right=win.offsetLeft-8
  else room.left=win.offsetLeft+win.offsetWidth+8
  if(width>760) {
    for(const sibling of panels.children) if(sibling!==win&&sibling.pinned&&!sibling.classList.contains('stowed')) {
      room.left=Math.max(room.left,sibling.offsetLeft+sibling.offsetWidth+8)
    }
  }
  // The speech bubble lives outside the analysis sheet. Keep map markers clear of both.
  const note=win.id==='win-constraints'&&win.querySelector('.meter-note:not([hidden])')
  if(note?.offsetHeight) {
    const box=note.getBoundingClientRect(),origin=world.getBoundingClientRect()
    const area=r=>Math.max(0,r.right-r.left-36)*Math.max(0,r.bottom-r.top-36)
    const spaces=roomsOutside(room,{left:box.left-6,right:box.right+6,top:box.top-origin.top-6,bottom:box.bottom-origin.top+6})
    const best=spaces.sort((a,b)=>area(b)-area(a))[0]
    if(best&&area(best)) return best
  }
  return room
}

function locationRoom(win,w=0) {
  // Use the exposed space around each sheet, including beneath just one sheet in landscape.
  if(win.dataset.kind==='cart'||personnelMapSerial(win)!=null) {
    const map=world.getBoundingClientRect()
    const screen={left:8,right:map.width-8,top:Math.max(8,$('header').getBoundingClientRect().bottom-map.top),
      bottom:Math.min(map.height-8,$('body > footer').getBoundingClientRect().top-map.top)}
    const covers=[...panels.querySelectorAll(':scope > .window:not(.stowed)'),$('#tools'),$('.zoom'),notificationShelf,nextNotice]
    let rooms=[screen]
    for(const cover of covers) {
      const box=cover.getBoundingClientRect()
      if(!box.width||!box.height) continue
      rooms=rooms.flatMap(room=>roomsOutside(room,{left:box.left-map.left-6,right:box.right-map.left+6,
        top:box.top-map.top-6,bottom:box.bottom-map.top+6}))
    }
    const size=r=>Math.min(r.right-r.left,r.bottom-r.top)
    const best=rooms.reduce((a,b)=>a&&size(a)>=size(b)?a:b,null)
    return best||screen
  }

  const room=flowRoom(win)
  if(camera.width>760) {
    room.top=deskTop()
    room.bottom=camera.height

    // A previous window can extend beyond the active one in a cascade.
    for(const other of panels.children) {
      if(other===win||other.classList.contains('stowed')) continue
      if(other.offsetLeft<=room.left) room.left=Math.max(room.left,other.offsetLeft+other.offsetWidth+8)
    }

    // A wide window behind the list can leave just the map below the notifications.
    const right=deskWidth()
    if(right<room.right) {
      const bottom=notificationShelf.offsetTop+notificationShelf.offsetHeight+8
      if(right-room.left>=Math.max(180,w*baseScale())) room.right=right
      else if(room.bottom-bottom>=100) room.top=Math.max(room.top,bottom)
    }
  }
  return room
}

// Use the actual window bounds for a map preview, including a manually moved window.
function focusLocation(win,u,v,zoom,w=0,h=0) {
  sceneDirty=true
  const preview=win?.isConnected
  if(preview&&win.classList.contains('reading-large')) expandReading(win,false)
  if(preview) win.classList.add('map-preview')
  const room=preview?locationRoom(win,w):{left:0,right:camera.width,top:0,bottom:camera.height}
  if(w&&h) zoom=Math.max(.32,Math.min(zoom,(room.right-room.left)/(w*baseScale()),(room.bottom-room.top)/(h*baseScale())))
  if(preview) return focusInRoom(room,u,v,zoom)
  following=null
  focusMap(u,v,zoom)
}
function focusInRoom({left,right,top,bottom},u,v,zoom) {
  const scale=baseScale()*zoom
  focusMap(u+(camera.width-left-right)/2/scale,v+(camera.height-top-bottom)/2/scale,zoom,false)
  following=null
}
function cameraPosition() {
  const {u,v,zoom}=camera
  return {u,v,zoom}
}

function personnelMapSerial(win) {
  if(win?.dataset.kind==='worker') return inWorkerTalk(win)?win.talkSerial:personSerial
  if(win?.dataset.kind==='staffScope') return win.draft?.serial
}

function staffOnMap(s,w) {
  return w&&!w.plantId&&w.onDuty!==false&&!w.training&&!w.sick&&s.incident?.victim!==w.serial&&
    (w.agent||w.post===2||w.post===7)
}

function followStationPerson(s,win,w) {
  if(!staffOnMap(s,w)) {
    if(following?.workerSerial!=null) following=null
    return
  }
  win.inspectionTop=win.querySelector('.content').scrollTop
  focusLocation(win,...iso(...staffPoint(s,w)),1.75)
  following={win,workerSerial:w.serial}
}

// A resting driver stands next to the parked vehicle.
function focusWorkerOnMap(s,win,w,personnel=false) {
  const before=personnel&&!flowFrame&&cameraPosition()
  const room=locationRoom(win)
  const scale=Math.min(1.6,(room.bottom-room.top)/128,(room.right-room.left)/125)
  const actor=cartActor(s,win,w)
  const point=actor===w&&restingByCart(s,w)||staffPoint(s,actor)
  focusInRoom(room,...iso(...point),Math.max(.32,Math.min(3.2,scale/baseScale())))
  following={win,workerSerial:w.serial,front:panels.lastElementChild}
  if(personnel) {
    flowFrame??={target:w,personnel:win,before,width:camera.width,height:camera.height}
    flowFrame.framed=cameraPosition()
  }
}

function frameFollowedWorker(s,force) {
  const track=following
  const {win,workerSerial}=track
  const w=s.workers.find(person=>person.serial===workerSerial)
  const personnel=personnelMapSerial(win)===workerSerial
  const selected=personnel?(!flowFrame||flowFrame.personnel===win&&flowFrame.target===w)&&!toolView&&!decisionDesk.open:
    win.dataset.kind==='cart'?win.cartDriver===workerSerial:win.dataset.kind==='shipping'?employee(s,win.shippingPost)===w:win.stationTab==='staff'

  // A location shortcut can focus a background file without rearranging the windows.
  const front=panels.lastElementChild
  if(force||floorPlan||building||briefingFocus||!win.isConnected||front!==win&&front!==track.front||
     win.classList.contains('stowed')||!selected||!staffOnMap(s,w)) {
    following=null
    return false
  }
  if(win.dataset.kind==='cart'||personnel) focusWorkerOnMap(s,win,w,personnel)
  else {
    focusInRoom(locationRoom(win),...iso(...staffPoint(s,w)),camera.zoom)
    following=track
  }
  return true
}

// A build tool, a different window or a restored session can all dismiss an inspection without a close click.
let flowFrame
function rackFlow(s,rack) {
  const {queue}=queueMap(s).links.get(rack),port=rackPort(rack,queue)
  const picks=rackOptions(s,rack,port),keys=selectedRackKeys(s,rack,port,picks)
  const base={id:'obj:'+s.objects.indexOf(rack),point:equipmentPoint(rack),machine:rack,pose:rack,level:'selected'}
  const nodes=[base],links=[]
  for(const p of picks) if(keys.includes(p.key)&&(!rack.good||p.q.good===rack.good)) {
    const via=p.path.map(([x,y])=>[x+.5,y+.5,.12])
    const pose=p.machine&&constructionPose(s,p.machine)
    const node={point:pose?equipmentPoint(pose):via.at(-1),pose,level:port==='in'?'input':'output',machine:p.machine}
    nodes.push(node)
    links.push(port==='in'?{from:base,to:node,via}:{from:node,to:base,via:via.reverse()})
  }
  return {nodes,links,queues:new Set()}
}

function frameMachine(s,force=false,source=panels.lastElementChild) {
  // The chosen line borrows the map until the player leaves its preview.
  if(liveLanePreview(s)) return
  if(lanePreview) clearLane()
  if(s===state&&following?.workerSerial!=null&&frameFollowedWorker(s,force)) return
  const win=decisionDesk.classList.contains('show-floor')?decisionDesk:briefingFocus?null:source
  const air=win?.dataset.kind==='exhaust'
  const review=win?.review
  const analysis=win?.dataset.kind==='constraints'
  const overview=!!review||win===decisionDesk||analysis
  const cart=win?.dataset.kind==='cart'
  const worker=s===state&&!toolView&&!decisionDesk.open&&workerBySerial(s,personnelMapSerial(win))
  const personnel=staffOnMap(s,worker)&&!win.classList.contains('stowed')?win:undefined
  const rack=win?.dataset.kind==='object'&&win.objectTarget?.type==='buffer'&&!win.saleTarget&&!win.classList.contains('stowed')&&s.objects.includes(win.objectTarget)&&win.objectTarget
  const target=floorPlan||building?undefined:personnel?worker:cart?null:overview?s:air?exhaustTarget(s,win.exhaustSource):rack||inspectedMachine(s,win)
  if(!force&&flowFrame?.target===target&&(!target||flowFrame.personnel===personnel&&flowFrame.review===review&&flowFrame.air===air&&(!rack||flowFrame.revision===s.revision)&&
    flowFrame.width===camera.width&&flowFrame.height===camera.height)) return
  if(flowFrame&&(flowFrame.analysis||Object.entries(flowFrame.framed).every(([key,value])=>camera[key]===value))) {
    Object.assign(camera,flowFrame.before)
  }
  flowFrame=null

  // A cart window follows its own driver even when another route is being inspected.
  if(cart&&!floorPlan&&!building&&!win.classList.contains('stowed')) {
    const w=workerBySerial(s,win.cartDriver)
    if(staffOnMap(s,w)) focusWorkerOnMap(s,win,w)
    return
  }
  if(!target) return
  if(personnel) return focusWorkerOnMap(s,win,worker,true)
  const graph=()=>{
    if(rack) return rackFlow(s,rack)
    if(air) return ductFlow(s,target)
    const g=machineFlow(s,overview?s.cart:target,overview)
    if(target!==s.cart) return g

    // A cart inspection follows the pickup, actual route and drop-off only.
    const links=g.links.filter(e=>e.from.id==='cart'||e.to.id==='cart')
    const nodes=[...new Set(links.flatMap(e=>[e.from,e.to]))]
    return {...g,nodes,links,queues:new Set(['cart','pack'])}
  }
  if(force&&win.classList.contains('reading-large')) expandReading(win,false)
  const data=graph()
  const room=flowRoom(win)
  const {left,right,top,bottom}=room
  const pins=review&&reviewPins(review)
  const points=review?.graph?drumNodes(review).map(n=>iso(...drumPoint(s,n))):
    pins?.length?pins.map(([,,x,y])=>iso(x,y)):data.nodes.map(n=>iso(...n.point))
  if(!review&&data.range) for(const p of data.range) points.push(iso(...p))
  const spot=data.nodes.find(n=>n.workplace)?.workplace
  if(spot&&!review) points.push(iso(spot[0]+.5,spot[1]+.5,.3))
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const a=Math.min(...xs)-85,b=Math.max(...xs)+85,c=Math.min(...ys)-100,d=Math.max(...ys)+80
  const scale=Math.min((right-left-52)/(b-a),(bottom-top-64)/(d-c),Math.max(baseScale()*camera.zoom,1.25))
  const before=cameraPosition()
  focusInRoom(room,(a+b)/2,(c+d)/2,Math.max(.32,Math.min(3.2,scale/baseScale())))
  flowFrame={target,air,overview,analysis,review,graph,before,framed:cameraPosition(),width:camera.width,height:camera.height,data,
    revision:s.revision,next:motionTime(s)+.125}
}

// A small alpha mask softens the rest of the factory without filtering or redrawing any sprites.
let flowShade
function shadeMap(cutouts,color) {
  flowShade??=document.createElement('canvas')
  const w=Math.ceil(camera.width/3),h=Math.ceil(camera.height/3)
  if(flowShade.width!==w||flowShade.height!==h) {
    flowShade.width=w
    flowShade.height=h
  }
  const shade=flowShade.getContext('2d')
  shade.save()
  shade.clearRect(0,0,w,h)
  shade.fillStyle=color
  shade.fillRect(0,0,w,h)
  shade.globalCompositeOperation='destination-out'
  shade.fillStyle='black'
  shade.scale(w/camera.width,h/camera.height)
  cutouts(shade)
  shade.restore()
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(flowShade,0,0,world.width,world.height)
  ctx.restore()
}

function spotlight(shade,x,y,w,h=w,core=.47) {
  shade.save()
  shade.translate(x,y)
  shade.scale(w,h)
  const light=shade.createRadialGradient(0,0,core,0,0,1)
  light.addColorStop(0,'black')
  light.addColorStop(1,'transparent')
  shade.fillStyle=light
  shade.fillRect(-1,-1,2,2)
  shade.restore()
}

function shadeFlow(nodes) {
  shadeMap(shade=>{
    for(const n of nodes) spotlight(shade,n.x,n.y,Math.max(45,camera.scale*(n.pose?114:87)))
  },'#102236b5')
}

function flowArrow(points,color,time,blocked) {
  const distance=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]))
  const total=distance.reduce((a,b)=>a+b,0)
  if(total<8) return
  const flat=points.flat()
  line(flat,ink,6)
  line(flat,color,3)
  const count=Math.max(1,Math.floor(total/58))
  for(let i=0;i<count;i++) {
    let at=(i+(blocked?.5:time%1))*total/count
    let j=0
    while(at>distance[j]) at-=distance[j++]
    const [x,y]=points[j],[a,b]=points[j+1]
    local(x,y,()=>{
      ctx.rotate(Math.atan2(b-y,a-x))
      ctx.translate(at,0)
      poly([-6,-6,6,0,-6,6,-3,0],color,ink,1.7)
    })
  }
}

// Move crowded labels around their anchors, prioritising the selected machine and interruptions.
function flowBadge(n,room,taken) {
  if(!n.name) return
  const selected=n.level==='selected',color=n.color??flowColors[n.blocked?'blocked':n.level]
  const symbol=n.symbol??(n.blocked?'! ':n.level==='input'?'↘ ':n.level==='output'?'↗ ':'◆ ')
  const rows=[symbol+tr(n.name)]
  if(n.detail) rows.push(tr(n.detail))
  if(n.status&&(n.blocked||selected||n.status==='Unterwegs')) rows.push((n.blocked?'! ':'')+tr(stationStatusLabel(n.status)))
  for(const source of n.source||[]) if(source!==n.status) rows.push('↳ '+tr(source))
  if(n.exit) rows.push('→ '+tr(n.exit))
  const size=camera.width<760?11:13
  ctx.font='bold '+size+'px "Trebuchet MS",sans-serif'
  const width=Math.min(210,room.right-room.left,Math.ceil(Math.max(...rows.map(row=>ctx.measureText(row).width)))+20)
  const height=rows.length*(size+3)+8
  const near=(a,b)=>a.x<b.x+b.w+4&&a.x+a.w+4>b.x&&a.y<b.y+b.h+4&&a.y+a.h+4>b.y
  let box
  const pad=Math.min(100,Math.max(28,camera.scale*(n.pose?55:38)))
  for(const [x,y] of [[0,-pad-height],[0,pad],[pad,-height/2],[-pad-width,-height/2],[0,-pad-height-40],[0,pad+40]]) {
    const u=n.x+x-(x?0:width/2),v=n.y+y
    const test={x:Math.round(Math.max(room.left,Math.min(u,room.right-width))),
      y:Math.round(Math.max(room.top,Math.min(v,room.bottom-height))),w:width,h:height}
    if(!taken.some(b=>near(b,test))) {box=test;break}
  }
  if(!box) return
  taken.push(box)
  const {x,y,w,h}=box
  const a=Math.max(x,Math.min(x+w,n.x)),b=Math.max(y,Math.min(y+h,n.y))
  line([n.x,n.y,a,b],ink,4)
  line([n.x,n.y,a,b],color,2)
  if(n.point!==n.breakAt) dot(n.x,n.y,selected?6:4,selected?flowColors.selected:color,ink,2)
  rect(x-1,y-1,w+2,h+2,ink,ink,2,6)
  rect(x,y,w,h,'#122a39',selected?flowColors.selected:color,selected?2.5:1.5,5)
  ctx.textAlign='center'
  for(const [i,row] of rows.entries()) {
    const warning=row.startsWith('!')||row.startsWith('→')
    ctx.fillStyle=i===0?(selected?flowColors.selected:color):warning?'#ff9e80':'#fff5d6'
    ctx.fillText(row,x+w/2,y+size+3+i*(size+3),w-10)
  }
  const [u,v]=screenToMap(x,y)
  hits.push({id:n.id,u,v,w:w/camera.scale,h:h/camera.scale,summary:n.name,detail:rows.slice(1).join(' · '),flow:true})
}

// The painted floor and machine inspector use the same live topology.
function refreshMachineFlow(s,now) {
  if(!speed||s.remodel||flowFrame.revision!==s.revision||now>=flowFrame.next) {
    flowFrame.data=flowFrame.graph()
    flowFrame.next=now+.125
    flowFrame.revision=s.revision
  }
  return flowFrame.data
}

function drawFollowedWorker(s,win,serial) {
  const index=s.workers.findIndex(w=>w.serial===serial)
  const w=s.workers[index]
  const id='worker:'+index
  const hit=hits.findLast(h=>h.id===id&&h.robot===win.cartRobot)
  const [u,v]=hit?[hit.u+hit.w/2,hit.v+hit.h/2]:iso(...staffPoint(s,w))
  const {x,y,scale}=camera
  const node={id,x:x+u*scale,y:y+v*scale,name:w.name,level:'selected',symbol:'',color:flowColors.input,pose:true}
  if(flowFrame?.personnel&&!projectedInView(u,v,0)) return false
  shadeFlow([node])

  // Draw the label and ground mark in screen coordinates, like the station badges.
  ctx.save()
  ctx.translate(-x/scale,-y/scale)
  ctx.scale(1/scale,1/scale)
  if(hit) {
    ctx.beginPath()
    ctx.ellipse(node.x,y+(hit.v+hit.h)*scale,15,5,0,0,Math.PI*2)
    ctx.strokeStyle=flowColors.input
    ctx.lineWidth=2
    ctx.stroke()
  }
  flowBadge(node,locationRoom(win),[])
  ctx.restore()
  return true
}

function drawMachineFlow(s) {
  if(liveLanePreview(s)) return false
  const win=panels.lastElementChild
  const serial=following?.workerSerial??(flowFrame?.personnel?flowFrame.target.serial:undefined)
  if(s===state&&serial!=null) return drawFollowedWorker(s,following?.win??flowFrame?.personnel??win,serial)
  if(!flowFrame) return false
  const now=motionTime(s)
  const {nodes,links,queues,range}=refreshMachineFlow(s,now)
  const screen=point=>{
    const [u,v]=iso(...point)
    return [camera.x+u*camera.scale,camera.y+v*camera.scale]
  }
  for(const n of nodes) [n.x,n.y]=screen(n.point)
  const room=flowRoom(win)
  const visible=n=>n.x>=room.left-12&&n.x<room.right+12&&n.y>=room.top-12&&n.y<=room.bottom+12
  if(room.right-room.left<72||room.bottom-room.top<44||!nodes.some(visible)) return false
  ctx.save()
  ctx.translate(-camera.x/camera.scale,-camera.y/camera.scale)
  ctx.scale(1/camera.scale,1/camera.scale)
  shadeFlow(nodes)
  if(range?.length) {
    ctx.save()
    ctx.setLineDash([9,5])
    const ring=range.flatMap(screen)
    line(ring,ink,4)
    line(ring,flowColors.input,2)
    ctx.restore()
  }
  for(const {from,to,via} of links) {
    const color=flowColors[from.blocked||to.blocked?'blocked':from.level==='input'?'input':'output']
    flowArrow([[from.x,from.y],...via.map(screen),[to.x,to.y]],color,now,from.blocked||to.blocked)
  }
  ctx.restore()
  for(const [rack,{queue}] of queueMap(s).links) if(queue&&queues.has(queue.id)) drawRackLink(s,rack,queue)
  for(const n of nodes) if(n.pose) {
    const {x,y,w=2,d=2}=n.pose
    const ring=n.level==='selected'
    tile(x,y,.035,w,d,null,ink,(ring?6:4)/camera.scale)
    tile(x,y,.035,w,d,null,flowColors[ring?n.level:n.blocked?'blocked':n.level],(ring?3:2)/camera.scale)
  }
  ctx.save()
  ctx.translate(-camera.x/camera.scale,-camera.y/camera.scale)
  ctx.scale(1/camera.scale,1/camera.scale)
  const priority=n=>n.level==='selected'?2:n.blocked?1:0

  // An inspection or a delivery notice can appear after the view was framed.
  const taken=[]
  const shelf=notificationShelf
  if(!shelf.hidden) taken.push({x:shelf.offsetLeft,y:shelf.offsetTop,w:shelf.offsetWidth,h:shelf.offsetHeight})

  // Keep the selected machine's click area clear even when neighbouring labels grow wider.
  const selected=nodes.find(n=>n.level==='selected'&&n.machine)
  const hit=selected&&hits.find(h=>h.id===selected.id)
  if(hit) {
    const {x,y,scale}=camera
    taken.push({x:x+(hit.u+hit.w*.25)*scale,y:y+(hit.v+hit.h*.35)*scale,w:hit.w*.5*scale,h:hit.h*.45*scale})
  }
  for(const n of nodes) if(n.workplace&&!n.breakAt) {
    const [x,y]=screen([n.workplace[0]+.5,n.workplace[1]+.5,.25])
    dot(x,y,9,'#16775f','#fff0bc',2)
    line([x-4,y,x-1,y+3,x+4,y-4],'white',2)
    taken.push({x:x-10,y:y-10,w:20,h:20})
  }
  for(const n of nodes) if(n.breakAt) {
    const [x,y]=screen(n.breakAt)
    taken.push({x:x-11,y:y-11,w:22,h:22})
    dot(x,y,11,'#bd2b1c','#fff0bc',2)
    line([x-4,y-4,x+4,y+4],'white',3)
    line([x-4,y+4,x+4,y-4],'white',3)
  }
  for(const n of nodes.filter(visible).sort((a,b)=>priority(b)-priority(a))) flowBadge(n,room,taken)
  ctx.restore()
  return true
}
