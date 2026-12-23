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
// An existing auxiliary machine can fulfil a sale without another purchase for the founding line.
function saleMachine(s,id) {
  return installedFinish(s,id)||s.objects.find(o=>o.lineId&&o.type!=='bench'&&lineSupports(o,id))
}
function finishBudget(s,id,mainOnly=false) {
  const equipment=!mainOnly&&s.lines.length&&saleMachine(s,id)?0:finishInvestment(s,id)
  return equipment+siteInvestment(s,productionRecipe(id).site)
}

// Include flooring laid beyond the original walls. The building check verifies the entire footprint.
function* finishSites(s,type) {
  for(const rot of [0,1]) {
    const shape=footprint(type,0,0,rot)
    if(rot&&shape.w===shape.d) continue
    for(let y=hallBack(s)+1;y<10;y++) for(let x=1;x<13;x++) yield {...shape,x,y}
    for(const o of s.objects) if(o.type==='hall') yield {...shape,x:o.x,y:o.y}
  }
}

// A chosen line keeps its own product. Direct construction defaults to the founding trade.
function parallelTool(s,product=s.foundingProduct??0) {
  return productionRecipe(product).paired?'press':finishType(product)
}

function readyForLine(s,o) {
  return !o.stopped&&!o.fitting&&o.health>0&&!(o.buildUntil>s.time)&&availableForLine(s,o)
}

// An unassigned order can run on the new line. Never take the only drive promised to the main crew.
function benchConnection(s,equipment) {
  const reserved=new Set()
  if(s.job&&!usesFoundingLine(s,s.job.product)) reserved.add(installedFinish(s,s.job.product))
  for(const order of s.orderQueue) {
    if(order.routeLine>0||usesFoundingLine(s,order.product)) continue
    if(order.routeLine===0||order.internal||order.legacyFinish||productionRecipe(order.product).delivery!=='truck')
      reserved.add(installedFinish(s,order.product))
  }

  // Match the catalogue's machine in the draft by asset ID, even after a move. The palette considers all machines.
  const candidates=equipment?s.objects.filter(o=>o.assetId&&o.assetId===equipment.machine?.assetId):s.objects
  const free=candidates.filter(o=>!reserved.has(o)&&readyForLine(s,o))
  if(!free.length) return

  // Match actual demand first, even if an idle generic press was bought earlier.
  for(const order of s.orderQueue) {
    if(order.routeLine!=null||order.internal||order.legacyFinish||!s.skills.includes(order.product)) continue
    const machine=free.find(o=>lineSupports(o,order.product))
    if(machine) return {machine,product:order.product,order}
  }
  const machine=free.find(o=>lineSupports(o,s.product))||free[0]
  const options=lineProducts(s,machine)
  const product=[machine.tooling,s.product].find(id=>options.includes(id))??options[0]
  return {machine,product}
}

// Spare equipment can be linked without buying it twice. Keep the drive for a signed main order.
function parallelEquipment(s,product) {
  const type=parallelTool(s,product)
  const reserved=[s.job,...s.orderQueue].some(o=>o&&!usesFoundingLine(s,o.product)&&finishType(o.product)===type)
  const keep=reserved&&installedFinish(s,product)
  const machine=s.objects.find(o=>o.type===type&&o!==keep&&readyForLine(s,o)&&lineSupports(o,product))
  const bench=s.objects.find(looseTable)
  const cost=(machine?0:buildables[type][1])+(bench?0:buildables.bench[1])
  return {type,machine,bench,cost}
}

function parallelPlan(s,product=s.foundingProduct??0) {
  const plan=newRemodel(s),d=plan.draft
  const fail=issue=>({...reviewRemodel(plan),plan,issue})
  if(s.remodel||s.lost) return fail('Nicht verfügbar')
  if(!s.skills.includes(product)) return fail('Forschung fehlt')
  const {type,machine}=parallelEquipment(d,product)
  if(!lineSupports({type},product)) return fail('Nicht verfügbar')
  const desks=d.objects.filter(looseTable)
  if(d.objects.length+Number(!machine)+Number(!desks.length)>800) return fail('Kein Platz im Werk.')

  // Prefer existing equipment, then the open rear hall near receiving.
  const available=type=>[...finishSites(d,type)].filter(o=>!buildingIssue(d,o))
  const near=([x,y])=>(a,b)=>Math.abs(a.x-x)+Math.abs(a.y-y)-Math.abs(b.x-x)-Math.abs(b.y-y)
  const machines=machine?[machine]:available(type).sort(near([stockPoint(d)[0],hallBack(d)+2]))
  const tables=desks.length?desks:available('bench')
  for(const press of machines) {
    for(const bench of tables.sort(near(equipmentPoint(press)))) {
      if(press.x<bench.x+bench.w&&bench.x<press.x+press.w&&press.y<bench.y+bench.d&&bench.y<press.y+press.d) continue
      const items=[press,bench].filter(o=>o.lot===undefined)
      const issue=editRemodel(plan,{kind:'pair',quote:{press,bench,items,product}})
      if(issue) return fail(issue)
      const q=reviewRemodel(plan)
      if(!q.issue||q.issue==='Zu wenig Geld') return {...q,plan}
      undoRemodel(plan)
    }
  }
  return fail('Kein Platz im Werk.')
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

  // For equally close packing sites, prefer the shorter supply trip from the stockroom.
  const layout=plan.draft,spots=[]
  const fans=connectedFans(layout)
  const [dx,dy]=deliveryPoint(layout),[sx,sy]=stockPoint(layout)
  for(const o of finishSites(layout,type)) {
    const unvented=products[id].exhaust&&fans.length&&!fans.some(f=>fanDistance(f,o)<=fanReach)
    const x=o.x+o.w/2,y=o.y+o.d/2
    spots.push({o,rank:Math.abs(dx-x)+Math.abs(dy-y)+(unvented?25:0),supply:Math.abs(sx-x)+Math.abs(sy-y)})
  }
  for(const {o} of spots.sort((a,b)=>a.rank-b.rank||a.supply-b.supply)) {
    if(buildingIssue(layout,o)) continue
    const issue=editRemodel(plan,{kind:'add',cells:[o]})
    if(issue) continue
    const q=check()
    if(!q.issue||q.issue==='Zu wenig Geld') return q
    undoRemodel(plan)
  }
  return {plan,issue:'Kein Platz im Werk.'}
}
