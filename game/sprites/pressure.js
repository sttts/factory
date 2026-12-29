'use strict'

// Small enamel pins. Their silhouettes still distinguish the seven states without colour.
function pressurePin(kind) {
  const critical=['road','busy','stop','staff'].includes(kind)
  dot(0,0,15,critical?'#ffe6b4':'#fff9dd',ink,2)
  oval(-3,-8,8,4,'#ffffffaa',null)
  if(kind==='delivery') {
    rect(-11,-7,13,11,'#dd4937',ink,1.3,2)
    poly([2,-6,7,-6,11,0,11,5,2,5],'#f4af32',ink,1.3)
    poly([4,-4,7,-4,9,0,4,0],'#9be5ed',ink,1)
    for(const x of [-6,6]) dot(x,6,2.7,'#c7dce1',ink,2)
  } else if(kind==='material') {
    poly([-7,-9,7,-9,6,-5,1,0,6,5,7,9,-7,9,-6,5,-1,0,-6,-5],'#bbf5ff',ink,1.4)
    poly([-5,-5,5,-5,0,0],'#ed932f',null)
    poly([0,4,6,8,-6,8],'#ed932f',null)
    for(const y of [-10,9]) rect(-8,y,16,2,'#ac6231',ink,1,1)
    line([0,0,0,5],'#f0922b',1.3)
  } else if(kind==='repair') {
    line([-7,8,5,-5],ink,6)
    line([-7,8,5,-5],'#99c5cc',3)
    dot(-7,8,3,'#94bfcc',ink,1.4)
    dot(-7,8,1,ink,null)
    poly([0,-4,1,-9,6,-11,4,-6,6,-4,11,-6,9,-1,4,0],'#a0c9d5',ink,1.4)
  } else if(kind==='road') {
    for(const x of [-7,7]) line([x,1,x,9],ink,3)
    rect(-11,-4,22,8,'#fff9e2',ink,1.5,1)
    for(const x of [-9,-2,5]) poly([x,-3,x+4,-3,x+1,3,x-3,3],'#de3928',null)
    for(const x of [-7,7]) dot(x,-7,2.5,'#ffb20c',ink,1)
  } else if(kind==='out') {
    poly([0,-11,10,-5,10,5,0,11,-10,5,-10,-5],'#f2ad50',ink,1.5)
    poly([-9,-5,0,-10,9,-5,0,0],'#ffda88',null)
    line([-10,-5,0,1,10,-5,0,1,0,11],ink,1.4)
    line([-5,-8,5,-2,5,7],'#9e5928',2)
  } else if(kind==='idle') {
    for(const [x,y,k] of [[-8,1,1],[1,-9,.82]]) line([x,y,x+8*k,y,x,y+7*k,x+8*k,y+7*k],'#225a83',2.4)
  } else {
    poly([0,-11,11,8,-11,8],'#e7452f',ink,1.5)
    line([0,-4,0,1],'#fff9da',2.6)
    dot(0,5,1.45,'#fff9da',null)
  }
}

function pressureMarker(x,y,z,kind,alpha,selected=false) {
  addMarker('pressure',x,y,z,34,selected?9:4,
    {id:'constraints',summary:'Engpässe',detail:'Materialfluss'},()=>{
      ctx.globalAlpha*=alpha
      cached('pin-'+kind,-17,-17,34,34,()=>pressurePin(kind),2)
    },0,33)
}

// Keep the map clear between brief warnings. The actual buffers stay visible throughout the cycle.
function floorPressure(s) {
  if(camera.zoom<.56||s.incident||s.strike) return
  const report=pressureHistory.get(s)
  if(!report) return
  const {primary:r,age}=report
  const t=motionTime(s)
  const pin=(point,kind,phase)=>{
    const [x,y,z]=point
    const bob=reduceEffects?0:.05*Math.sin(t*5)
    pressureMarker(x,y,z+bob,kind,Math.min(1,phase*5,(3-phase)*4))
  }
  if(r) {
    if(age<1.6) return
    const phase=(age-1.6)%10
    if(phase<3) {
      let point
      if(typeof r.target==='object') {
        const [x,y,z]=equipmentPoint(r.target)
        point=[x,y,z+1.6]
      } else if(r.stage==='cart') point=[s.cart.x+.5,s.cart.y+.5,2.35]
      else if(r.stage==='pack') point=[...equipmentPoint(s.fittings[1]).slice(0,2),2.1]
      else if(r.stage==='lift') {
        const {x,y}=liftPosition(s)
        point=[x,y,2.38]
      }
      else point=r.kind==='busy'?[...equipmentPoint(s.presses[1]).slice(0,2),3.2]:[-1.2,8.5,1.7]
      pin(point,r.kind,phase)
      return true
    } else if(phase<7&&s.talks&&camera.zoom>=.78&&!panels.lastElementChild) {
      return pressureRemark(s,r,age)
    }
  } else {
    const resting=s.workers.find(w=>w.pastime&&w.agent&&w.idleSince+4<s.time&&(t+w.serial*3)%17<3)
    if(resting) {
      const [x,y]=staffPoint(s,resting)
      pin([x,y,2.12],resting.pastime==='care'?'repair':'idle',(t+resting.serial*3)%17)
    }
  }
}

function pressureRemark(s,r,age) {
  const post=r.stage==='cart'?2:r.stage==='pack'?3:r.stage==='lift'?6:0
  const w=r.target?.lineId?s.workers.find(w=>w.lineId===r.target.lineId):employee(s,post)||employee(s,1)
  if(!w||!w.onDuty||w.pastime==='cot'||w.pastime==='doze') return
  const [x,y]=staffPoint(s,w)
  const material=r.part?departments[r.part][3]:products[r.product].material
  const alternative=Math.floor(age/10)%2
  const quote=r.kind==='delivery'||r.kind==='material'?
    (alternative?'Seit '+Math.floor(age/secondsPerDay)+' Tagen fehlt '+material+'!':'Ich sehe das Tor. Wo bleibt '+material+'?'):
    r.kind==='staff'?'Chef, wir brauchen hier Verstärkung!':
    r.kind==='road'?(alternative?'Ich liefere heute im Schritttempo. Rückwärts.':'Der Weg ist zu. Soll ich den Wagen falten?'):
    r.kind==='repair'?'Die Maschine möchte zum Doktor.':
    r.stage==='pack'?(alternative?'Die Pressen sind schon morgen. Wir packen noch gestern.':'Noch ein Paar, dann packe ich im Stehen auf dem Stapel!'):
    r.stage==='lift'?'Die Kartons stapeln sich bis zur Stechuhr!':
    r.kind==='busy'?'So schnell kann ich kaum gucken!':''
  if(!quote) return
  const [u,v]=iso(x,y,2.15)
  const k=Math.max(.82,Math.min(1.13,camera.scale))/camera.scale
  const left=(camera.x+u*camera.scale)
  if(left<196||left>camera.width-120||camera.y+v*camera.scale<74) return
  local(u,v,()=>{
    ctx.scale(k,k)
    ctx.font='bold 14px Trebuchet MS,sans-serif'
    const lines=speechLines(tr(quote),204)
    const h=lines.length*16+12
    rect(-112,-h,224,h,'#fff3c9',ink,1.8,9)
    poly([-7,-1,1,9,7,-1],'#fff3c9',ink,1.5)
    line([-6,-1,6,-1],'#fff3c9',2)
    ctx.textAlign='center'
    ctx.fillStyle=ink
    lines.forEach((text,i)=>ctx.fillText(text,0,-h+18+i*16,208))
  })
  return true
}

// A coloured ring identifies a floor location. The enamel badge above it stays readable at district scale.
const problemColors={limit:'#ff594b',back:'#ff953e',waiting:'#50baff',staff:'#ac79ff',risk:'#ffd449',free:'#bac8cd'}
function problemBadge(role) {
  const color=problemColors[role]
  dot(0,1.5,14,ink,null)
  dot(0,0,13,color,'#fffada',1.8)
  if(role==='back') {
    for(const x of [-7,0]) line([x,-5,x+6,0,x,5],ink,3)
  } else if(role==='waiting') {
    for(const x of [-6,2]) rect(x,-6,4,12,ink,null,0,.8)
  } else if(role==='staff') {
    dot(0,-4,4,ink,null)
    oval(0,5,7,3.8,ink,null)
  } else {
    if(role==='risk') poly([0,-10,9,6,-9,6],null,ink,1.9)
    line([0,role==='risk'?-3:-7,0,1],ink,role==='risk'?2:3.9)
    dot(0,role==='risk'?3.5:6,role==='risk'?1:2.1,ink,null)
  }
}

function problemRole(r) {
  if(r.level!=='fault') return 'risk'
  return r.kind==='overload'?'staff':'limit'
}

// Follow the actual cart stops, worker posts and loaded fork carriage, including a diversion around a building.
function problemRoute(s,{from,to,via}) {
  if(from.id==='order'&&to.id==='order') {
    const road=s.lift.route?.points
    const pickup=[[forkStop,handoverLane],...pickupCurve.slice().reverse()]
    if(road) return pickup.concat(liftCargo(s)?road:road.slice().reverse())
    const end=liftRamp(s),steps=Math.ceil(Math.abs(liftBay-end))||1
    for(let i=1;i<=steps;i++) pickup.push([liftBay+(end-liftBay)*i/steps,liftLane])
    return pickup
  }
  if(via.length||from.id==='cart'&&to.id==='cart') return via
  const start=from.access,end=to.access
  if(!start||!end) return via
  const [x,y]=start,[targetX,targetY]=end
  const steps=plannedWalk(s,{agent:{x,y,targetX,targetY}})
  const stop=steps.at(-1)||start
  if(stop[0]!==targetX||stop[1]!==targetY) return null
  return [start,...steps].map(([a,b])=>[a+.5,b+.5])
}

// Extra shelves are linked through their real accessible face, just as in the logistics inspector.
function problemGraph(s,data) {
  const {nodes,links}=data
  for(const n of nodes) {
    n.key=pressureNode(n)
    if(n.stock!=null) {
      n.access=stockPoint(s)
      n.pose=stockArea(s)
    } else if(n.machine) {
      n.access=operatorSlot(s,n.machine,n.machine.lineId&&s.lines.find(l=>l.id===n.machine.lineId)).spot
      if(s.presses.includes(n.machine)) n.stage='feed'
      else if(n.machine.fixture) n.stage='pack'
    } else if(n.id==='cart'||n.id==='order') n.access=n.point.slice(0,2).map(Math.floor)
  }
  const paths=[]
  for(const link of links) {
    const via=problemRoute(s,link)
    if(via) paths.push({...link,points:[link.from.point,...via,link.to.point]})
  }
  for(const [rack,{queue}] of queueMap(s).links) {
    if(!queue||!data.queues.has(queue.id)) continue
    const to=nodes.find(n=>n.stage===queue.id||n.key===queue.id||
      n.machine&&(queue.id==='part-'+n.machine.type||queue.id==='line-'+n.machine.lineId&&n.machine.type==='bench'))
    if(!to) continue
    const steps=[]
    nearbyQueues(mapOf(s),rack,[queue],steps)
    const from={key:to.key,stage:to.stage,point:equipmentPoint(rack),pose:rack,id:'obj:'+s.objects.indexOf(rack),queue}
    nodes.push(from)
    paths.push({from,to,points:[from.point,...steps.map(([x,y])=>[x+.5,y+.5])]})
  }
  return paths
}

// Resolve a shared station only once. The selected chain takes precedence, then business impact.
function problemChain(data,causes,selected) {
  const assignments=new Map()
  for(const r of causes) {
    const target=r.target==='plant'?'feed':r.target
    if(!assignments.has(target)) assignments.set(target,{r,role:problemRole(r)})
    for(const [key,role] of r.effects) if(!assignments.has(key)) assignments.set(key,{r,role})
  }
  for(const n of data.nodes) {
    const stage=assignments.get(n.stage)
    const match=stage&&stage.r.id===selected?stage:assignments.get(n.key)||stage
    n.cause=match?.r
    n.role=match?.role||'free'
  }
}

function problemStrength(r,now,selected,still) {
  if(!r) return .24
  if(selected&&r.id!==selected) return .22
  const age=r.age||0
  const load=Math.min(1,age/14+(r.waitingShare||0)*.35+(r.repeats||0)*.17)
  const pulse=still?0:.08*Math.sin(now*3.6)
  return Math.min(1,.63+load*.28+pulse+(selected ? .09 : 0))
}

// Colour belongs to the actual floor. The engine draws the whole depth queue over these isometric diamonds.
function problemArea(pose,x,y) {
  return pose?{x:pose.x,y:pose.y,w:pose.w??2,d:pose.d??2}:{x:Math.floor(x),y:Math.floor(y)}
}
function heatFootprint({x,y,w=1,d=1},role,strength,root=false) {
  const color=problemColors[role]
  const stroke=Math.min(2,1/camera.scale)
  ctx.save()
  ctx.globalAlpha=strength
  tile(x,y,.035,w,d,color+'84',ink,(root?6:4)*stroke)
  tile(x,y,.035,w,d,null,color,(root?3.9:2.3)*stroke)
  for(let i=1;i<w;i++) line([...iso(x+i,y),...iso(x+i,y+d)],color,stroke)
  for(let i=1;i<d;i++) line([...iso(x,y+i),...iso(x+w,y+i)],color,stroke)
  ctx.restore()
}

// Preserve the exact ground hit area even when the diamond overlaps the bounding box of another one.
function problemHit(s,r,role) {
  return {id:'problem:'+r.id,summary:role==='waiting'||role==='back'?pressureNames[role]:r.reason,
    detail:problemSummary(s,r)}
}
function heatTarget(pose,hit) {
  const {x,y,w=1,d=1}=pose
  const [u,v]=iso(x,y,.035)
  hits.push({...hit,u:u-d*dx,v,w:(w+d)*dx,h:(w+d)*dy,contains:(a,b)=>{
    const [i,j]=unproject(a,b+.035*unit)
    return i>=x&&i<=x+w&&j>=y&&j<=y+d
  }})
}

function drawProblemFloor(s) {
  if(flowFrame.review?.graph) return drumFloor(s,flowFrame.review)
  if(flowFrame.review) return reviewFloor(s,flowFrame.review)
  const now=motionTime(s)
  const data=refreshMachineFlow(s,now)
  const {ranked}=pressureHistory.get(s)||readPressure(s)
  const selected=problemSelection(s)
  const still=problemReducedMotion()||reduceEffects
  const scope=panels.lastElementChild?.id==='win-constraints'?panels.lastElementChild.scope:-1
  const causes=ranked.filter(r=>(scope<0||r.lines.has(scope))&&(r.level!=='opportunity'||r.id===selected))
  if(selected) causes.sort((a,b)=>Number(b.id===selected)-Number(a.id===selected))
  const paths=data.problemPaths??=problemGraph(s,data)
  problemChain(data,causes,selected)
  const strength=r=>problemStrength(r,now,selected,still)
  const spots=[],badges=[],marks=new Set(),titles=new Map()
  const footprints=new Map()

  // Carry the last stain for less than a second. Gone causes cannot intercept clicks or survive a rebuild.
  const heat=flowFrame.heat??=new Map()
  if(still||flowFrame.heatRevision!==s.revision) heat.clear()
  flowFrame.heatRevision=s.revision
  for(const [id,old] of heat) {
    const fade=1-(now-old.at)/.8
    if(fade<=0) heat.delete(id)
    else if(!causes.some(r=>r.id===id)) {
      for(const {pose,role} of old.areas) heatFootprint(pose,role,.6*fade)
    }
  }

  // At a machine the foot of the badge stays on its current footprint throughout a move.
  function area(r,pose,role,root=false) {
    heatFootprint(pose,role,strength(r),root)
    if(!r) return
    if(!footprints.has(r.id)) footprints.set(r.id,[])
    const id=r.id+role
    if(!titles.has(id)) titles.set(id,problemHit(s,r,role))
    const hit=titles.get(id)
    const spot={pose,role,hit}
    footprints.get(r.id).push(spot)
    spots.push(spot)
    return hit
  }
  for(const n of data.nodes) {
    const {cause:r,role,point:[x,y,z=0]}=n
    const hit=area(r,problemArea(n.pose,x,y),role)
    if(!hit) continue
    n.hit=hit
    if(!n.queue&&(role==='back'||role==='waiting')&&!marks.has(n.key)) {
      marks.add(n.key)
      badges.push({r,role,point:[x,y,Math.max(1.95,z+1.05)],hit})
    }
  }

  // Discrete lane tiles show where a cart or a forklift actually runs, including detours.
  const trail=new Set()
  for(const {from,to,points} of paths) {
    if(!from.cause||from.id!==to.id||!['cart','order'].includes(from.id)) continue
    for(const [x,y] of points) {
      const pose={x:Math.floor(x),y:Math.floor(y)}
      const key=cell(pose.x,pose.y)
      if(trail.has(key)) continue
      trail.add(key)
      area(from.cause,pose,from.role)
    }
  }

  // Screen-width arrows retain their direction and speed at every zoom level.
  const scale=camera.scale,rays=[]
  ctx.save()
  ctx.scale(1/scale,1/scale)
  for(const {from,to,points} of paths) {
    const side=!from.cause||selected&&to.cause?.id===selected?to:from
    if(!side.cause) continue
    const route=points.map(([x,y])=>iso(x,y).map(v=>v*scale))
    if(!selected||side.cause.id===selected) rays.push(route)
    ctx.globalAlpha=strength(side.cause)*.91
    flowArrow(route,problemColors[side.role],now*.65,still||!!from.breakAt)
  }
  ctx.restore()

  // Paint selected cells last so a secondary warning cannot steal their pointer targets.
  const staff=new Set()
  for(const r of causes.reverse()) {
    if(!selected||r.id===selected) for(const serial of r.workers) staff.add(serial)
    const role=problemRole(r)
    const n=!r.blockage&&data.nodes.find(n=>n.machine===r.target)
    const [x,y,z=0]=n?n.point:r.point
    const hit=area(r,problemArea(n?.pose,x,y),role,true)
    badges.push({r,role,point:[x,y,Math.max(2.16,z+1.2)],root:true,hit})
    if(r.kind==='overload') for(const i of [3,4]) {
      const w=employee(s,i)
      if(!w?.agent||!r.workers.has(w.serial)) continue
      const [x,y]=staffPoint(s,w)
      area(r,{x:x-.45,y:y-.45,w:.9,d:.9},'staff')
    }
    if(!still) heat.set(r.id,{at:now,areas:footprints.get(r.id)})
  }
  while(heat.size>24) heat.delete(heat.keys().next().value)
  flowFrame.problemStaff=staff
  return {spots,badges,selected,nodes:data.nodes,now,still,rays,staff}
}

// The same low-resolution mask as the station inspector, with a gentler blue-grey wash.
// Real sprite bounds follow the moving workers, lorry and forklift without another depth pass.
function shadeProblems(s,{spots,selected,staff,rays},linked) {
  const active=hit=>hit&&(!selected||hit.id==='problem:'+selected)
  const {scale}=camera
  shadeMap(shade=>{
    shade.translate(camera.x,camera.y)
    shade.lineCap=shade.lineJoin='round'
    shade.beginPath()
    for(const route of rays) {
      shade.moveTo(...route[0])
      for(let i=1;i<route.length;i++) shade.lineTo(...route[i])
    }

    // Use the narrow material line as the core of a soft, continuous highlight.
    for(const [width,alpha] of [[56,.18],[38,.4],[19,1]]) {
      shade.lineWidth=width*scale
      shade.globalAlpha=alpha
      shade.stroke()
    }
    shade.scale(scale,scale)
    for(const {pose,hit} of spots) if(active(hit)) {
      const {x,y,w=1,d=1}=pose
      const size=w+d
      spotlight(shade,...iso(x+w/2,y+d/2),dx*size,dy*size,.51)
    }
    for(const h of hits) {
      const person=h.id.startsWith('worker:')&&staff.has(s.workers[+h.id.slice(7)]?.serial)
      if(!person&&!active(linked.get(h.id))) continue
      spotlight(shade,h.u+h.w/2,h.v+h.h/2,h.w+12,h.h+8,.55)
    }
  },selected?'#2439526b':spots.length?'#263b525b':'#41516838')
}

function drawProblemMarks(s,heat) {
  if(heat.review?.graph) return drawDrumMarks(heat)
  if(heat.review) return drawReviewMarks(heat)
  const {spots,badges,selected,nodes,now,still}=heat
  const linked=new Map()
  for(const n of nodes) if(n.cause) {
    if(n.stock!=null) {
      if(n.stock===s.purchase?.product) linked.set('market',n.hit)
    } else linked.set(n.id,n.hit)
  }
  shadeProblems(s,heat,linked)
  for(const h of hits) if(linked.has(h.id)) Object.assign(h,linked.get(h.id))
  for(const {pose,hit} of spots) heatTarget(pose,hit)
  for(const {r,role,hit,point,root} of badges) {
    const chosen=r.id===selected
    const width=root?44:38
    addMarker(hit.id+role,...point,width,(root?14:7)+(chosen?3:0),hit,()=>{
      if(selected&&!chosen) ctx.globalAlpha*=.48
      if(!root) ctx.scale(.77,.77)
      if(root&&r.level==='fault') {
        const radius=still?17:17+2*Math.sin(now*3.6)
        dot(0,0,radius,'#ff45344f',problemColors.limit,2.1)
      }
      if(chosen&&root) dot(0,0,16,'#ffffe8',ink,2)
      cached('problem-'+role,-17,-17,34,35,()=>problemBadge(role),2)
    },0,width)
  }
}
