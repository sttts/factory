'use strict'

// One paid, movable finishing cell per family. An operator and a second assembler share its tooling.
const finishSizes={
  press:[175,2,2],metal:[95,2,1],assembly:[145,2,1],electronics:[240,2,1],wood:[130,2,1],
  furniture:[85,2,1],textile:[115,2,1],paper:[155,2,1],vehicle:[440,3,2],aircraft:[990,4,2],shipyard:[680,3,2]
}
const finishTypes=Object.keys(finishSizes).map(family=>{
  const type='finish-'+family
  buildables[type]=[finishFamilies[family].name,...finishSizes[family]]
  return type
})
function isFinisher(type) {return typeof type==='string'&&type.startsWith('finish-')&&Object.hasOwn(buildables,type)}
function finishType(id) {return 'finish-'+productionRecipe(id).family}
function canCommission(s,type) {
  return finishFamilies[type.slice(7)].products.some(id=>s.skills.includes(id))
}

// Always preserve the binding of a running job if another machine is added or an unrelated one is sold.
function installedFinish(s,id=s.product) {
  const type=finishType(id),run=s.finishRun
  if(run?.assetId&&run.product===id) {
    const current=s.objects.find(o=>!o.lineId&&o.assetId===run.assetId&&o.type===type)
    if(current) return current
  }
  return s.objects.find(o=>!o.lineId&&o.type===type&&o.health>0&&!o.stopped&&!(o.buildUntil>s.time))||
    s.objects.find(o=>!o.lineId&&o.type===type)||null
}

// Find two operator positions and a free transfer face in the same connected walking area.
function finishSpots(s,o) {
  if(!o) return []
  const m=mapOf(s)
  m.finishSpots??=new Map()
  if(!m.finishSpots.has(o)) {
    const field=flow(m,cell(...home))
    const blocked=[home,stations[5],...s.presses.map((p,i)=>p.access||stations[i]),...stations.slice(3).map((_,i)=>stationPoint(s,i+3)),
      stockPoint(s),stockDrop(s),officeExit(s)]
    const reserved=new Set(blocked.map(pos=>cell(...pos)))

    // Keep permanent posts off the forklift lane regardless of the driver's current position.
    const safe=([x,y])=>field[cell(x,y)]<65535&&hallTile(s,x,y)&&!blocksLift(s,o,x,y,false)
    const byDistance=(a,b)=>field[cell(...a)]-field[cell(...b)]
    const spots=workSpots(m,o,reserved).filter(safe).sort(byDistance)

    // A built cell against the yard may have lost its old outside pickup. Meet beside an operator.
    if(o.assetId&&spots.length===2) {
      for(const pos of spots) reserved.add(cell(...pos))
      const next=spots.flatMap(([x,y])=>workSpots(m,{x,y,w:1,d:1},reserved)).filter(safe).sort(byDistance)
      if(next.length) spots.push(next[0])
    }
    m.finishSpots.set(o,spots)
  }
  return m.finishSpots.get(o)
}

function finishInvestment(s,id) {
  if(usesFoundingLine(s,id)) return s.presses.reduce((total,p)=>total+(p.removed?p.cost:0),0)
  return installedFinish(s,id)?0:buildables[finishType(id)][1]
}

function siteInvestment(s,site) {
  return site==='dock'&&!hasDock(s)?dockCost:site==='rail'&&!s.rail?railCost:0
}
function finishBudget(s,id) {
  return finishInvestment(s,id)+siteInvestment(s,productionRecipe(id).site)
}

// Quote the actual plant once. Changing a plan never starts a job or books an expense.
function finishPlan(s,id) {
  const plan=newRemodel(s)
  const type=finishType(id)
  const recipe=productionRecipe(id)
  function check() {return {...reviewRemodel(plan),plan}}
  if(!s.skills.includes(id)) return {plan,issue:'Forschung fehlt'}
  if(recipe.site==='dock'&&!hasDock(s)) {
    const issue=editRemodel(plan,{kind:'harbor'})
    if(issue) return {plan,issue}
  }
  if(recipe.site==='rail'&&!s.rail) {
    const issue=editRemodel(plan,{kind:'rail'})
    if(issue) return {plan,issue}
  }
  if(usesFoundingLine(s,id)) {
    for(const [i,p] of s.presses.entries()) if(p.removed) {
      const issue=editRemodel(plan,{kind:'replace',i})
      if(issue) return {plan,issue}
    }
    return check()
  }
  if(installedFinish(s,id)) return check()

  // Put the transfer face close to packing. Prefer a connected hood for dirty work.
  const layout=plan.draft,spots=[]
  const fans=connectedFans(layout)
  const [dx,dy]=deliveryPoint(layout)
  for(const rot of [0,1]) {
    const shape=footprint(type,0,0,rot)
    for(let y=hallBack(layout)+1;y<=10-shape.d;y++) for(let x=1;x<=13-shape.w;x++) {
      const o={...shape,x,y}
      const unvented=products[id].exhaust&&fans.length&&!fans.some(f=>fanDistance(f,o)<=fanReach)
      spots.push({o,rank:Math.abs(dx-x-o.w/2)+Math.abs(dy-y-o.d/2)+(unvented?25:0)})
    }
  }
  for(const {o} of spots.sort((a,b)=>a.rank-b.rank)) {
    if(buildingIssue(layout,o)) continue
    const issue=editRemodel(plan,{kind:'add',cells:[o]})
    if(issue) continue
    const q=check()
    if(!q.issue||q.issue==='Zu wenig Geld') return q
    undoRemodel(plan)
  }
  return {plan,issue:'Kein Platz im Werk.'}
}
