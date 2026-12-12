'use strict'

function workDetails(s,o) {
  return tr('Im Bau')+' · '+Math.floor(assemblyProgress(s,o)*100)+' % · '+countdown(o.buildUntil-s.time)+' s'
}

// Reveal the actual sprite from its footing upward. The translucent remainder shows the order.
function assemblePart(o,f,paint) {
  const {x,y,w=2,d=2,type}=o
  const ground=type==='path'||type==='road'
  const h=o.height??planHeight(o)
  const [u,v]=iso(x,y)
  const base=(w+d)*dy
  const cut=v+base-(base+h*unit+12)*Math.min(1,f*1.12)
  ctx.save()
  ctx.setLineDash([6,4])
  tile(x,y,.025,w,d,'#ffc25159','#c76a1b',2)
  ctx.restore()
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
    ctx.font='bold 12px Trebuchet MS,sans-serif'
    const w=title?Math.min(153,ctx.measureText(title).width+18):52
    rect(-w/2,title?-22:-6,w,title?29:12,'#233c48','#ffda7c',1.8,5)
    if(title) {
      ctx.textAlign='center'
      ctx.fillStyle='#fff4d8'
      ctx.fillText(title,0,-8,w-10)
    }
    rect(-w/2+4,-2,w-8,5,'#121f2b',null,0,2)
    if(f>0) rect(-w/2+4,-2,(w-8)*f,5,'#ffbd35',null,0,2)
  })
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

function siteTeam(s,o,f) {
  const {x,y,w=2,d=2,type}=o
  const t=motionTime(s)
  const mechanic=!o.removed&&(!type||departments[type]||['press','fan','gen','crane','transformer','duct','conveyor'].includes(type))
  const raised=o.raised||type==='stack'||type==='wall'||type==='gate'||type==='pane'
  const big=w+d>=3&&!strokes.includes(type)
  const u=x+w*.53,v=y+d+.14

  // Fit overhead ducts from a trestle. Keep the floor legible on small sites.
  const height=o.raised?1.26:raised&&f>.45?.79:0
  if(height) {
    for(const a of [u-.32,u+.28]) block(a,v-.12,0,.07,.11,height,darkSteel)
    line([...iso(u-.32,v,.06),...iso(u+.32,v,height)],ink,2)
    block(u-.41,v-.21,height-.09,.87,.41,.09,wood)
  }
  if(big) {
    siteBarrier(x+w*.52,y+d,w*.5,t)
    if(f<.77) crate(x+w-.52,y+d+.18,0,.47)
  }
  craftsperson(t,big?x+.32:u,v,height,1,mechanic)
  // A second fitter needs a free spot beside the machine, away from racks and walls.
  if(big&&w>=2&&d>=2) {
    const {costs}=mapOf(s)
    const side=[y+.55,y+d-.45].find(b=>costs[cell(Math.floor(x+w),Math.floor(b))])
    if(side!==undefined) craftsperson(t,x+w+.16,side,0,-1,mechanic,2)
  }
}

// Pick the leading active segment of each nearby run. Every tile still receives its own reveal.
function drawWorksite(s,enqueue) {
  const teams=[],signs=[]
  const scale=Math.max(.7,Math.min(1.3,camera.scale))
  function crewFor(o) {
    const {x,y,w=2,d=2}=o
    if(teams.length>=14||!inDistrictView(x+w/2,y+d/2,240)) return
    const f=assemblyProgress(s,o)
    if(o.removed) tile(x,y,.04,w,d,'#ffb84277','#c26d24',2)
    const spacing=strokes.includes(o.type)?3:1.1
    if(teams.some(p=>p.type===o.type&&Math.hypot(p.x-x,p.y-y)<spacing)) return
    teams.push(o)
    enqueue(depthAt(x,y)+w+d+.18,()=>siteTeam(s,o,f))

    // Labels stay above obstructing machinery. Move only the label, never a worker's depth.
    const title=!o.removed&&camera.scale>.65?partName(o):''
    const a=x+w/2,b=y+d/2,h=o.raised?3.2:Math.max(1.65,planHeight(o)+.33)
    const [u,v]=iso(a,b,h)
    const offset=34/scale
    let top=v
    while(signs.some(p=>Math.abs(p.u-u)<116/scale&&Math.abs(p.top-top)<offset-.1)) top-=offset
    signs.push({u,top})
    enqueue(Infinity,()=>{
      if(top<v) line([u,v,u,top],'#f4b230',2)
      workSign(a,b,h+(v-top)/unit,f,title)
    })
  }
  for(const list of [s.objects,s.fittings,s.presses]) for(const o of list) {
    if(o.buildUntil>s.time&&!(o.buildStart>s.time)) crewFor(constructionPose(s,o))
  }
  for(const o of s.doorWork||[]) crewFor({...o,x:5,w:1,d:1,type:'door'})

  // Demolished pieces and doors in legacy saves have only a job record.
  for(const o of s.remodel?.jobs||[]) {
    if(o.removed||o.type==='door'&&!s.doorWork?.some(door=>door.y===o.y)) crewFor({...o,buildUntil:s.remodel.until})
  }
}
