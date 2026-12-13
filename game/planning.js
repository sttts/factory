'use strict'

// Connector tools share one reversible draft. A click changes a pin, never the company balance.
let project=null
function beginProject(type) {
  project=Object.hasOwn(projectPairs,type)?{type,positions:[]}:null
}
function projectPreview(cursor=false) {
  const pos=project.positions
  const points=cursor&&pointer.x>=0?[...pos.slice(0,1),[...tileUnderPointer(),worksite().rot]]:pos
  const key=[worksite().revision,project.type,...points.flat()].join('/')
  if(project.key!==key) {
    project.key=key
    project.quote=projectQuote(worksite(),project.type,points)
  }
  return project.quote
}
function projectStep() {
  building=project.positions.length?projectPairs[project.type]:project.type
  placementError=''
}
function pinProject() {
  const preview=projectPreview(true)

  // A pickup outside the hall or a stack inside it cannot become a legal endpoint.
  if(building==='fan'&&!hallTile(worksite(),...tileUnderPointer())) return placementError='Die Absaugung gehört in die Halle.'
  if(building==='stack'&&hallTile(worksite(),...tileUnderPointer())) return placementError='Der Schornstein gehört ins Freie.'
  if(preview.issue) placementError=preview.issue
  else {
    project.positions[project.positions.length?1:0]=[...tileUnderPointer(),worksite().rot]
    projectStep()
  }
}
function confirmProject() {
  if(!project||!building) return
  queueChange({kind:'pair',quote:projectPreview()})
}

function projectInstructions() {
  const n=project.positions.length
  const q=projectPreview()
  const air=project.type==='fan'||project.type==='stack'
  const first=air?'Abluftanlage planen':'Fertigungslinie planen'
  let tip=building==='fan'?'Absaugung in der Halle setzen':building==='stack'?'Schornstein im Freien setzen':
    building==='press'?'Presse platzieren':'Packtisch platzieren'
  const items=q.items.reduce((m,o)=>{m[o.type]=(m[o.type]||0)+1;return m},{})
  const labels=Object.entries(items).map(([k,count])=>(count>1?count+' × ':'')+tr(buildables[k][0]))
  if(q.path&&wallCrossings(worksite(),q.path).length) labels.push(tr('Wanddurchführung'))
  if(n===2) tip=air?q.source?'Leitung prüfen und bestätigen':'Keine Maschine in Reichweite.':'Verbindung prüfen und bestätigen'
  const issue=placementError||q.issue||(q.cost+floorPlan.result.cost>state.money?'Zu wenig Geld':'')
  const board=$('#project')
  setLabel(board.querySelector('b'),tr(first)+' · '+Math.min(3,n+1)+'/3')
  setLabel(board.querySelector('span'),tr(issue||tip))
  setLabel(board.querySelector('small'),labels.length?labels.join(' + ')+' · '+tr(mark(q.cost)):tr('Bis zur Bestätigung ist der Plan kostenlos.'))
  board.classList.toggle('issue',!!issue)
  $('#revisePlan').disabled=!n
  $('#orderPlan').disabled=n!==2||!!q.issue
  setLabel($('#revisePlan'),tr('Schritt zurück'))
  setLabel($('#orderPlan'),tr('In den Plan'))
}

function projectSites(s) {
  const first=project.positions[0]
  const key=[building,s.rot,s.revision,...(first||[])].join('/')
  if(project.sitesKey!==key) {
    project.sitesKey=key
    project.sites=[]
    const view={...s,money:Infinity,objects:[...s.objects]}
    if(first) {
      const o=projectPart(s,project.type,first)
      if(!s.objects.includes(o)) view.objects.push(o)
    }
    for(let x=-11;x<16;x++) for(let y=-11;y<15;y++) {
      if(!owned(s,x,y)) continue
      const o=projectPart(s,building,[x,y,s.rot])
      if(!projectIssue(view,o)) project.sites.push([x,y,s.objects.includes(o)])
    }
  }
  for(const [x,y,old] of project.sites) tile(x+.05,y+.05,.03,.9,.9,old?'#ffcd578c':'#40deaf78','#166e61',1.8)
}

function wallCrossings(s,path) {
  return path.slice(1).filter((o,i)=>hallTile(s,o.x,o.y)!==hallTile(s,path[i].x,path[i].y))
}
function joint(o,h=2.06) {return iso(o.x+.5,o.y+.5,h)}
function drawConnection(s,path,draft,connected=true) {
  const points=path.map(o=>joint(o))
  pipe(points.flat(),5)
  if(draft||visibleLayer()==='exhaust') {
    ctx.save()
    ctx.setLineDash([6,7])
    if(connected&&!reduceEffects) ctx.lineDashOffset=-motionTime(s)*19
    line(points.flat(),connected?'#64ffe4':'#ff623f',3)
    ctx.restore()
  }
  for(const o of wallCrossings(s,path)) {
    const [x,y]=joint(o),[u,v]=joint(path[path.indexOf(o)-1])
    oval((x+u)/2,(y+v)/2,8,11,'#ffb535',ink,2)
    oval((x+u)/2,(y+v)/2,4,6,'#426777',ink,1)
  }
}
function intakeHose(fan,p) {
  const [x,y]=iso(p.x+(p.w||2)/2,p.y+(p.d||2)/2,2.01)
  pipe([x,y,x,y-24,...joint(fan,2.51),...joint(fan,1.1)],4)
}
function drawProject(s) {
  const pinned=project.positions.length===2
  const hover=!pinned&&pointer.x>=0
  let q=projectPreview(hover)
  if(q.issue&&hover) {
    const [x,y]=tileUnderPointer(),o=footprint(building,x,y,s.rot)
    tile(x,y,.06,o.w,o.d,'#e9473866','#97311f',2)
    q=projectPreview()
  }
  for(const o of q.items) {
    if(o.raised) continue
    tile(o.x,o.y,.08,o.w,o.d,'#45eabd9c','#11483f',2)
    ctx.save()
    ctx.globalAlpha=.76
    blueprintPiece(o,false,true)
    ctx.restore()
  }
  if(q.points?.every(Boolean)) {
    for(const [x,y] of q.points) tile(x,y,.09,1,1,'#ffdf6799','#813808',2)
    const points=q.points.slice(2).flatMap(([x,y])=>iso(x+.5,y+.5,.2))
    line(points,ink,6)
    line(points,'#f9db5e',3)
  }
  if(q.source) intakeHose(q.fan,q.source)
  if(q.path) drawConnection(s,q.path,true)
}

// A broken line leaves visible stubs, and stops providing ventilation in the simulation.
function installedPipes(s) {
  if(!s.objects.some(o=>o.raised||o.type==='fan')) return
  const parts=s.objects.filter(o=>['fan','stack','duct'].includes(o.type))
  const grid=new Map(parts.map(o=>[cell(o.x,o.y),o]))
  const {serving}=exhaustMap(s,climateSources(s))
  const connected=visibleLayer()==='exhaust'?connectedVents(s,!floorPlan):null
  for(const o of parts) {
    const progress=assemblyProgress(s,o)
    if(o.type==='fan'&&progress>.83) {
      const source=serving.get(o)||intakeSource(s,o)
      if(source) intakeHose(o,source)
      pipe([...joint(o,1.05),...joint(o)],5)
    }
    for(const [a,b] of [[1,0],[0,1]]) {
      const next=grid.get(cell(o.x+a,o.y+b))
      if(!next||!(o.raised||next.raised||o.type==='fan'||next.type==='fan')) continue
      const length=Math.min(1,1.35*Math.min(progress,assemblyProgress(s,next)))
      if(length===1) drawConnection(s,[o,next],false,!connected||connected.has(o)&&connected.has(next))
      else {
        const [u,v]=joint(o),[x,y]=joint(next)
        ctx.save()
        ctx.setLineDash([5,4])
        line([u,v,x,y],'#ffbc47',3)
        ctx.restore()
        if(length) pipe([u,v,u+(x-u)*length,v+(y-v)*length],5)
      }
    }
    if(o.raised&&progress>.65) {
      const [u,v]=joint(o)
      oval(u,v,6,5,'#bbd6dc',ink,1.3)
    }
    if(o.raised) {
      hitBox('obj:'+s.objects.indexOf(o),o.x+.5,o.y+.5,1.82,34,32,buildables.duct[0],progress<1?workDetails(s,o):tr('Abluft'))
    }
  }
}
