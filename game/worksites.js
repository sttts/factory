'use strict'

// The sequence uses only the saved construction clock. Reloading never starts another delivery.
const pressParts=['Pressensockel','Pressenantrieb','Pressengehäuse']
function assemblyStep(o,f) {
  if(o.buildFrom) return {task:'Versetzen'}
  if(o.removed) return {task:'Demontage'}
  if(o.type==='press'||!o.type&&o.name&&o.phase!=null) {
    const stage=Math.min(2,Math.floor(f*3)),progress=f*3-stage
    const task=progress<.4?'Anlieferung':progress<.78?'Abladen':f<.96?'Einbau':'Schlussprüfung'
    return {stage,progress,task,part:pressParts[stage]}
  }
  return {task:f<.24?'Bauvorbereitung':f<.9?'Einbau':'Schlussprüfung'}
}
function workDetails(s,o) {
  const f=assemblyProgress(s,o)
  const {part,task}=assemblyStep(o,f)
  const stage=o.buildStart>s.time?'Bauvorbereitung':task
  return [tr('Im Bau'),Math.floor(f*100)+' %',part&&tr(part),tr(stage),countdown(o.buildUntil-s.time)+' s'].filter(Boolean).join(' · ')
}

// The same painted casting travels on the pallet and remains bolted to the foundation.
function pressModule(stage) {
  if(!stage) {
    pressFoot()
    for(const a of [.28,1.65]) for(const b of [.25,1.72]) at(a,b,.8,()=>{
      oval(0,0,4.2,2.4,'#586c71',ink,1)
      line([-1,-1,1,1],'#dedcc3',1.2)
    })
  } else if(stage===1) {
    for(const y of [.5,1.38]) block(.54,y,0,.82,.16,.14,darkSteel)
    face(.8,1.42,.97,1,()=>{
      rect(-6,-6,39,45,gradient(0,0,36,0,'#468287','#c7ded0','#518684'),ink,2,7)
      for(let j=0;j<5;j++) line([-3,j*7,30,j*7],'#2d4d56',2.4)
      dot(13,17,13,'#416267',ink,1.7)
      dot(13,17,7,'#e1b654',ink,1.2)
    })
    pipe([...iso(.94,.53,.53),...iso(1.48,.53,.53)],5)
    flywheel(...iso(1.44,.68,.54),.44)
  } else {
    local(0,unit*.76,pressHousing)
  }
}

function pressAssembly(o,f,paint) {
  const part=assemblyStep(o,f)
  const installed=part.stage+Number(part.progress>=.78)
  if(installed===3) return paint()
  ctx.save()
  ctx.globalAlpha*=.16
  paint()
  ctx.restore()
  at(o.x,o.y,0,()=>{
    if(installed) pressModule(0)
    if(installed===2) at(0,0,.76,()=>pressModule(1))
  })
}

// Reveal the actual sprite from its footing upward. The translucent remainder shows the order.
function assemblePart(o,f,paint,markSite=true) {
  const {x,y,w=2,d=2,type}=o
  const ground=type==='path'||type==='road'
  const h=o.height??planHeight(o)
  const [u,v]=iso(x,y)
  const base=(w+d)*dy
  const cut=v+base-(base+h*unit+12)*Math.min(1,f*1.12)
  if(markSite) {
    ctx.save()
    ctx.setLineDash([6,4])
    tile(x,y,.025,w,d,'#ffc25159','#c76a1b',2)
    ctx.restore()
  }
  if(assemblyStep(o,f).part) return pressAssembly(o,f,paint)
  if(!ground) {
    ctx.save()
    ctx.globalAlpha*=.2
    paint()
    ctx.restore()
  }
  if(!f) return
  ctx.save()
  if(ground) {
    const a=o.rot?w:w*f,b=o.rot?d*f:d
    path([...iso(x,y),...iso(x+a,y),...iso(x+a,y+b),...iso(x,y+b)])
  } else {
    // Follow both sloping faces across the cut, including sprites with projecting eaves.
    const left=u-d*dx-95,right=u+w*dx+95
    path([left,cut+dy*d,u,cut,right,cut+dy*w,right,v+base+90,left,v+base+90])
  }
  ctx.clip()
  paint()
  ctx.restore()
}

function workSign(x,y,z,f,title) {
  at(x,y,z,()=>{
    const k=1/Math.max(.7,Math.min(1.3,camera.scale))
    ctx.scale(k,k)
    workPlate(f,title)
  })
}
function workPlateWidth(title) {
  ctx.font='bold 12px Trebuchet MS,sans-serif'
  return title?Math.min(177,ctx.measureText(title).width+18):52
}
function workPlate(f,title) {
  const w=workPlateWidth(title)
  rect(-w/2,title?-22:-6,w,title?29:12,'#233c48','#ffda7c',1.8,5)
  if(title) {
    ctx.textAlign='center'
    ctx.fillStyle='#fff4d8'
    ctx.fillText(title,0,-8,w-10)
  }
  rect(-w/2+4,-2,w-8,5,'#121f2b',null,0,2)
  if(f>0) rect(-w/2+4,-2,(w-8)*f,5,'#ffbd35',null,0,2)
}

// The feet stay planted. A hammer hits timber, a wrench turns at the machine housing.
function craftsperson(t,x,y,z,facing,mechanic,variant=0) {
  const phase=t*6.8+variant*1.9+x*.62+y*1.37
  const work=.5+.48*Math.sin(phase)
  const id=mechanic?6:3
  person(id,x,y,t,facing,mechanic?'repair':'hammer',0,work,z,variant,true)
  if(work>.79) {
    const h=z+(mechanic?.81:.37)
    const a=x+.34*facing,b=y-.34*facing
    hotRivets(a,b,h,t,!mechanic)
    if(mechanic) at(a,b,h,()=>dot(0,0,4,'#ffffde','#f8c13c',2))
  }
}

function siteBarrier(x,y,w,t) {
  for(const a of [x+.06,x+w-.12]) {
    block(a-.05,y-.06,.02,.19,.21,.08,darkSteel)
    block(a,y,.08,.08,.08,.49,wood)
    at(a+.04,y+.04,.6,()=>{
      const lit=Math.sin(t*6)>.1
      if(lit) dot(0,0,9,'#ffba383d',null)
      dot(0,0,4.2,lit?'#fff39a':'#ed7733')
    })
  }
  block(x,y,.26,w,.07,.19,gold)
  face(x,y+.07,.45,1,()=>{
    const n=Math.ceil(w*3),step=unit*w/n
    for(let i=0;i<n;i++) {
      const u=i*step
      poly([u+5,0,u+step,0,u+step-5,9,u,9],ink,null)
    }
  })
}

// Reserve distinct reachable tiles for the fitters and the delivery cart. Static objects and
// current pedestrian reservations use the same walkability grid as the running factory.
function sitePositions(s,o,reserved) {
  const m=mapOf(s)
  const {w=2,d=2}=o,x=Math.floor(o.x),y=Math.floor(o.y)
  const exit=nearGoal(m,[4,13])
  const distance=flow(m,cell(...exit))
  const spots=workSpots(m,{x,y,w,d},reserved)
  const free=spots.filter(p=>distance[cell(...p)]<65535)
  return free.sort(([a,b],[c,d])=>c+d-a-b)
}

// Follow the last three walkable tiles to the machine. The hoist lifts clear of its own pallet.
function arrivalRoute(s,spot,reserved) {
  const m=mapOf(s),distance=flow(m,cell(...nearGoal(m,[4,13])))
  const route=[spot]
  for(let i=0;i<3;i++) {
    const [x,y]=route[0]
    const next=cardinal.map(([dx,dy])=>[x+dx,y+dy]).filter(p=>{
      const k=cell(...p)
      return !reserved.has(k)&&distance[k]<distance[cell(x,y)]
    }).sort((a,b)=>distance[cell(...a)]-distance[cell(...b)])[0]
    if(!next) break
    route.unshift(next)
  }
  return route
}

function deliverModule(s,o,part,spot,reserved,enqueue) {
  const {stage,progress:f}=part
  if(f>=.94) return
  const route=arrivalRoute(s,spot,reserved)
  const progress=Math.min(1,f/.4)*(route.length-1)
  const i=Math.floor(progress)
  const [a,b]=route[i],[c,d]=route[i+1]||route[i]
  const x=a+.5+(c-a)*(progress-i),y=b+.5+(d-b)*(progress-i)
  reserved.add(cell(a,b))
  reserved.add(cell(c,d))
  const turn=i===route.length-1?route[i-1]:route[i+1]
  const rotated=turn&&turn[0]===a
  const deck=.29
  enqueue(depthAt(x,y),()=>{
    at(x,y,0,()=>{
      if(rotated) ctx.scale(-1,1)
      shade(-.46,-.4,.91,.8)
      for(const side of [-.32,.32]) {
        for(const u of [-.32,.32]) wheel(u,side,.09,4,progress*9)
        block(-.45,side-.03,.13,.9,.09,.08,darkSteel)
      }
      for(let j=0;j<5;j++) block(-.45,-.4+j*.16,.21,.9,.145,.08,wood,ink,.96)
      for(const v of [-.25,.25]) limb([...iso(.4,v,.13),...iso(.54,v,.52)],steel[1],2.7)
      limb([...iso(.54,-.27,.52),...iso(.54,.27,.52)],red[1],3)
    })
  })
  if(f>=.78) return

  // Two slings, a travelling chain block and a gantry foot just inside the site boundary.
  const lift=Math.max(0,(f-.4)/.38)
  const travel=lift*lift*(3-2*lift)
  const u=x+(o.x+1-x)*travel,v=y+(o.y+1-y)*travel
  const z=deck*(1-travel)+(stage?.76:0)*travel+1.62*Math.sin(lift*Math.PI)
  const size=.72+.28*travel
  enqueue(depthAt(u,v)+.54,()=>{
    at(u,v,z,()=>{
      ctx.scale(size,size)
      at(-1,-1,0,()=>pressModule(stage))
    })
    if(lift<=0) return
    const [p,q]=iso(u,v,z+size*[.86,1.21,1.76][stage])
    const [left,top]=iso(o.x+.11,o.y+.11,4.35)
    pipe([...iso(o.x+.11,o.y+.11),left,top,p,top],3.7)
    line([left,top+18,left+Math.sign(p-left)*18,top],ink,2.1)
    rect(p-8,top-5,16,10,'#ffb620',ink,1.6,2)
    line([p,top+5,p,q-12,p-28*size,q+8,p,q-12,p+28*size,q+8],ink,2.25)
    dot(p,q-12,4,'#ffb620')
  })
}

function siteTeam(s,o,f,reserved,enqueue) {
  const {x,y,w=2,d=2,type}=o
  const t=motionTime(s)
  const part=assemblyStep(o,f)
  const raised=o.raised||['stack','wall','gate','pane'].includes(type)||part.stage===2
  const big=w+d>=3&&!strokes.includes(type)
  const positions=sitePositions(s,o,reserved)
  const place=positions.shift()
  if(place) reserved.add(cell(...place))
  if(part.part) {
    // When the machine is enclosed on three sides, use its still empty construction floor.
    const arrival=positions.shift()||[x+w-1,y+d-1]
    reserved.add(cell(...arrival))
    deliverModule(s,o,part,arrival,reserved,enqueue)
  }
  if(big) enqueue(depthAt(x+w*.72,y+d),()=>siteBarrier(x+w*.55,y+d,w*.43,t))
  if(!place) return

  // Hammer the footing, tighten the drive, then inspect the seams and stow the tools.
  const mechanical=part.stage>0||departments[type]||['fan','gen','crane','transformer','duct','conveyor'].includes(type)
  const inspect=part.task==='Schlussprüfung'||part.task==='Anlieferung'
  const height=o.raised?1.26:raised&&f>.45?.79:0
  const u=place[0]+.5,v=place[1]+.5
  const facing=iso(x+w/2,y+d/2)[0]<iso(u,v)[0]?-1:1
  enqueue(depthAt(u,v),()=>{
    if(height) {
      for(const x of [u-.32,u+.28]) block(x,v-.12,0,.07,.11,height,darkSteel)
      line([...iso(u-.32,v,.06),...iso(u+.32,v,height)],ink,2)
      block(u-.41,v-.21,height-.09,.87,.41,.09,wood)
    }
    if(inspect) person(3,u,v,t,facing,'notes',0,0,height,2,true)
    else if(part.task==='Abladen') person(6,u,v,t,facing,'work',0,.6+.3*Math.sin(t*5),height,2,true)
    else craftsperson(t,u,v,height,facing,mechanical)
  })
}

// Group touching segments, including those waiting for their turn on the same stroke.
function workGroups(s) {
  const jobs=[]
  for(const list of [s.objects,s.fittings,s.presses]) for(const o of list) {
    if(o.buildUntil>s.time) jobs.push(constructionPose(s,o))
  }
  for(const o of s.doorWork||[]) jobs.push({...o,x:5,w:1,d:1,type:'door'})
  for(const o of s.remodel?.jobs||[]) {
    if(o.removed||o.type==='door'&&!s.doorWork?.some(door=>door.y===o.y)) jobs.push({...o,buildUntil:s.remodel.until})
  }

  // A staggered run may lose its centre sections first. Keep both active ends on one sign.
  const rows=new Map()
  for(const o of jobs) if(o.row) {
    const key=[o.type,o.row.start,o.row.first].join('/')
    if(!rows.has(key)) rows.set(key,[])
    rows.get(key).push(o)
  }
  const key=(o,x=o.x,y=o.y)=>[o.type,cell(x,y)].join('/')
  const grid=new Map(jobs.filter(o=>!o.row&&strokes.includes(o.type)).map(o=>[key(o),o]))
  const groups=[...rows.values()]
  const seen=new Set()
  for(const job of jobs) {
    if(job.row||seen.has(job)) continue
    const group=[job]
    seen.add(job)
    if(strokes.includes(job.type)) for(const o of group) {
      for(const [a,b] of cardinal) {
        const next=grid.get(key(o,o.x+a,o.y+b))
        if(!next||seen.has(next)) continue
        seen.add(next)
        group.push(next)
      }
    }
    groups.push(group)
  }
  return groups
}

function drawWorksite(s,enqueue) {
  const lift=liftPosition(s)
  const reserved=new Set([cell(Math.floor(lift.x),Math.floor(lift.y)),cell(Math.round(s.cart.x),Math.round(s.cart.y))])
  for(const w of s.workers) if(w.agent||w.leaving) {
    const {x,y,dx,dy}=w.agent||w.leaving
    reserved.add(cell(x,y))
    reserved.add(cell(x+dx,y+dy))
  }

  // Fitters and building crews reserve the same walkable floor and never share a post.
  for(const key of s.fittingKeys||[]) {
    const o=machineByKey(s,key)
    const [x,y]=retrofitPoint(s,o)
    if(!inDistrictView(x,y,220)) continue
    const f=retrofitProgress(o)
    const spot=!o.worksId&&sitePositions(s,o,reserved)[0]
    if(spot) {
      reserved.add(cell(...spot))
      const [a,b]=spot.map(n=>n+.5)
      const facing=iso(x,y)[0]<iso(a,b)[0]?-1:1
      enqueue(depthAt(a,b),()=>craftsperson(reducedPayments.matches?0:f*o.fitting.duration,a,b,0,facing,true))
    }
    const title=camera.scale>.65?Math.floor(f*100)+' %':''
    addMarker('fitting',x,y,planHeight(o)+.31,55,1.5,null,()=>workPlate(f,title))
  }

  let crews=0
  for(const group of workGroups(s)) {
    const active=group.filter(o=>!(o.buildStart>s.time)&&inDistrictView(o.x+(o.w||2)/2,o.y+(o.d||2)/2,220))
    if(!active.length) continue
    const o=active.find(p=>p===selected)||active[0]
    const {x,y,w=2,d=2}=o
    for(const job of active) if(job.removed) tile(job.x,job.y,.04,job.w,job.d,'#ffb84277','#c26d24',2)
    const progress=assemblyProgress(s,o)
    if(crews++<14) siteTeam(s,o,progress,reserved,enqueue)
    const part=assemblyStep(o,progress).part
    const title=!o.removed&&camera.scale>.65?(part?tr(part):partName(o))+(group.length>1?' × '+group.length:''):''
    const a=x+w/2,b=y+d/2,h=part?4.5:o.raised?3.2:Math.max(1.65,planHeight(o)+.33)

    // A row retains its start until the very last crew leaves. Finished tiles no longer need jobs.
    const start=Math.min(...group.map(p=>p.row?.start??p.buildStart??s.remodel?.start??s.time))
    const end=Math.max(...group.map(p=>p.buildUntil))
    const f=Math.max(0,(s.time-start)/(end-start))
    const index=s.objects.indexOf(o)
    const id=index>=0?'obj:'+index:'press'+s.presses.indexOf(o)
    enqueue(Infinity,()=>{
      const hit=hits.findLast(item=>item.id===id)
      addMarker('site',a,b,h,Math.max(58,workPlateWidth(title)),1.5,hit,count=>workPlate(f,count>1?'× '+count:title))
    })
  }
}
