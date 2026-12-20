'use strict'

// A quote is disposable. Only the final order touches the ledger, the floor and the staff roster.
const projectPairs={fan:'stack',stack:'fan',press:'bench',bench:'press'}

// The rear wall is part of the deed. Older factories may already have built on the lots behind it.
const foundingParcels=[0,1,2],eastParcels=[...foundingParcels,8]
function deedParcels(s) {return s.eastGate?eastParcels:foundingParcels}
function foundingPlot(s,i) {return s.extendedHall&&deedParcels(s).includes(i)}
function hallBack(s) {return s.extendedHall?plots[0][1]:0}
function originalHall(s,x,y) {return x>=0&&x<13&&y>=hallBack(s)&&y<10}
function hallTile(s,x,y) {
  return originalHall(s,x,y)||s.objects.some(o=>o.type==='hall'&&o.x===x&&o.y===y)
}
function projectPart(s,type,[x,y,rot]) {
  const installed=s.objects.find(o=>o.type===type&&!o.lineId&&!o.relief&&onMap(o,x,y))
  return installed||footprint(type,x,y,rot)
}
function projectIssue(s,o) {
  if(s.objects.includes(o)) return ''
  const indoor=hallTile(s,o.x,o.y)
  if(o.type==='fan'&&!indoor) return 'Die Absaugung gehört in die Halle.'
  if(o.type==='fan'&&!intakeSource(s,o)) return 'Keine Maschine in Reichweite.'
  if(o.type==='stack'&&indoor) return 'Der Schornstein gehört ins Freie.'
  return buildingIssue(s,o)
}
function intakeSource(s,fan) {
  const candidates=[...s.presses.filter(p=>!p.removed),...s.objects.filter(o=>o.type==='press'||isFinisher(o.type)||departments[o.type])]
  return candidates.filter(p=>fanDistance(fan,p)<=fanReach).sort((a,b)=>fanDistance(fan,a)-fanDistance(fan,b))[0]
}

// Wall sleeves are part of the overhead joint. A sleeve never opens a walking route.
function wallCrossings(s,path) {
  return path.slice(1).filter((o,i)=>hallTile(s,o.x,o.y)!==hallTile(s,path[i].x,path[i].y))
}

// During a repair, traverse connected pipework first. Each new section costs one step.
// For new construction the same search still picks the shortest legal overhead route.
function pipeRoute(s,fan,stack,repair=false,avoid=[]) {
  const vents=new Map(s.objects.filter(o=>['fan','stack','duct'].includes(o.type)).map(o=>[cell(o.x,o.y),o]))
  const targets=new Map((Array.isArray(stack)?stack:[stack]).map(o=>[cell(o.x,o.y),o]))
  const seen=new Set([cell(fan.x,fan.y),...avoid])
  let queue=[fan]
  while(queue.length) {
    const next=[]
    for(const p of queue) for(const [a,b] of cardinal) {
      const x=p.x+a,y=p.y+b,k=cell(x,y)
      if(seen.has(k)||!owned(s,x,y)||onMap(s.fittings[0],x,y)) continue
      if(targets.has(k)) {
        const path=[targets.get(k)]
        for(let point=p;point!==fan;point=point.previous) {
          const installed=vents.get(cell(point.x,point.y))
          path.push(installed||{...footprint('duct',point.x,point.y,0),raised:true})
        }
        return [...path,fan].reverse()
      }
      seen.add(k)
      const part=vents.get(k)
      if(part?.type==='stack'||!repair&&part?.type==='fan') continue
      const layer=repair&&part?queue:next
      layer.push({x,y,previous:p})
    }
    queue=next
  }
  return null
}

// Drag one overhead joint to route its branches around a particular tile. Leave unrelated runs alone.
function divertDuct(s,before,after) {
  const vents=s.objects.filter(o=>o!==after&&['fan','stack','duct'].includes(o.type))
  if(!owned(s,after.x,after.y)) return 'Grundstück kaufen'
  if(onMap(s.fittings[0],after.x,after.y)||vents.some(o=>onMap(o,after.x,after.y))) return 'Feld belegt'
  const avoid=[cell(before.x,before.y)]
  for(const o of vents) {
    if(Math.abs(o.x-before.x)+Math.abs(o.y-before.y)!==1) continue
    const path=pipeRoute(s,o,after,false,avoid)
    if(!path) return 'Kein Weg zum Schornstein.'
    for(const node of path.slice(0,-1)) {
      avoid.push(cell(node.x,node.y))
      if(!s.objects.includes(node)) s.objects.push({...node,age:s.month,health:100})
    }
  }
}

function projectQuote(s,type,positions,connection) {
  const plan={items:[],cost:0,issue:''}
  const preview={...s,objects:[...s.objects],money:Infinity}
  const add=o=>{
    if(!s.objects.includes(o)) {
      plan.items.push(o)
      preview.objects.push(o)
      plan.cost+=o.cost
    }
    plan[o.type]=o
  }
  for(const [i,pos] of positions.entries()) {
    const o=projectPart(s,i?projectPairs[type]:type,pos)
    plan.issue=s.design?'':projectIssue(preview,o)
    if(plan.issue) return plan
    add(o)
  }
  if(plan.fan) plan.source=intakeSource(s,plan.fan)
  if(plan.bench&&connection) {
    plan.press=connection.machine
    plan.product=connection.product
  } else if(positions.length<2) return plan
  if(plan.fan) {
    plan.path=pipeRoute(s,plan.fan,plan.stack,true)
    if(!plan.path) plan.issue='Kein Weg zum Schornstein.'
    else {
      for(const o of plan.path) if(o.type==='duct') add(o)
      plan.source=exhaustMap(preview).serving.get(plan.fan)||plan.source
    }
  } else {
    const m=mapOf(preview)
    const reserved=new Set(stationPoints(s).map(a=>cell(...a)))
    for(const l of s.lines) {
      lineWorkplaces(m,lineMachine(s,l.id),lineBench(s,l.id),reserved)
    }
    plan.points=lineWorkplaces(m,plan.press,plan.bench,reserved)
    if(!s.design&&(!plan.points.every(Boolean)||flow(m,cell(...plan.points[2]))[cell(...plan.points[3])]===65535))
      plan.issue='Zwei freie Bedienfelder nötig'
  }
  if(preview.objects.length>800) plan.issue='Kein Platz im Werk.'
  return plan
}

function placeOrder(s,type,positions) {
  if(s.lost||!Object.hasOwn(projectPairs,type)||positions.length!==2) return
  const plan=projectQuote(s,type,positions)
  if(plan.issue||plan.cost>s.money) return

  // The exact same placements were validated together, including any pieces reused for free.
  const installed=new Map()
  let section=0
  for(const o of plan.items) {
    const delay=o.raised?3+section++%6:0
    installed.set(o,orderBuilding(s,o,equipmentPoint(o),delay))
  }
  const get=o=>installed.get(o)||o
  if(plan.press) commission(s,get(plan.press),get(plan.bench))
  return get(plan.press||plan.fan)
}

// Keep shared duct sections, price only new bends and return obsolete raised sections to the quote.
function rerouteDucts(s) {
  const stacks=s.objects.filter(o=>o.type==='stack')
  const used=new Set()
  for(const fan of s.objects.filter(o=>o.type==='fan')) {
    const best=stacks.length&&pipeRoute(s,fan,stacks,true)
    if(!best) continue
    for(const o of best) if(o.raised) {
      if(!s.objects.includes(o)) {
        o.age=s.month
        o.health=100
        s.objects.push(o)
      }
      used.add(o)
    }
  }
  s.objects=s.objects.filter(o=>!o.raised||used.has(o))
}
