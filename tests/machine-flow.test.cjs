const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['blueprint','machine-flow'])

test('an isolated full stamping machine has neither an invented raw supply nor a can customer',()=>{
  const values=run(`
    const s=startShift()
    addBuilding(s,footprint('stamp',8,8,0))
    const o=s.objects[0]
    o.buildUntil=0
    s.network.parts.stamp=36
    const before=JSON.stringify(s)
    const {nodes,links}=machineFlow(s,o)
    const n=nodes[0]
    ;[nodes.length,links.length,n.level,n.source[0],n.exit,n.detail,before===JSON.stringify(s)]
  `)
  assert.deepEqual([...values],[1,0,'selected','Ohne Vorstufe','Kein Abnehmer im Werk','Gehäuse · 36 / 36',true])
})

test('toolboxes go from welding to folding and riveting in order, missing stages break the chain',()=>{
  const values=run(`
    const s=startShift(undefined,1)
    const [stamp,join]=s.objects
    const {nodes,links}=machineFlow(s,join)
    const edges=links.map(e=>e.from.name+'>'+e.to.name)
    s.objects.splice(1,1)
    s.revision++
    s.network.buyParts=false
    const inspect=()=>machineFlow(s,s.presses[0]).nodes.find(n=>n.level==='selected')
    const missing=inspect()
    s.network.buyParts=true
    const arriving=inspect()
    s.purchase=null
    const purchase=inspect()
    s.network.parts.join=2
    ;[nodes.find(n=>n.pose===stamp).level,edges.includes('Stanzerei>Schweißerei'),
      edges.includes('Schweißerei>Abkantbank'),edges.includes('Abkantbank>Nietbank'),edges.includes('Nietbank>Teilewagen'),
      edges.includes('Schweißerei>Nietbank'),edges.includes('Abkantbank>Teilewagen'),
      machineFlow(s,stamp).links.length,missing.source[0],missing.blocked,arriving.source[0],purchase.source[0],inspect().source[0]]
  `)
  assert.deepEqual([...values],['input',true,true,true,true,false,false,0,'Fehlt · Schweißrahmen',true,
    'Unterwegs · Schweißrahmen','Zukauf · Schweißrahmen','Lager · Schweißrahmen'])
})

test('the trolley follows real doors, indicates a jam, and reroutes through an added passage',()=>{
  const values=run(`
    const s=startShift()
    const trace=()=>machineFlow(s,s.fittings[1])
    const crossing=()=>trace().links.find(e=>e.from.id==='cart'&&e.to.id==='cart')?.via.find(p=>p[0]===5.5)
    const open=crossing()
    s.chatting=true
    const blocked=trace().nodes.find(n=>n.name==='Teilewagen')
    const closed=crossing()
    buildDoor(s,6,0)
    ;[open[1],blocked.status,blocked.breakAt[1],closed,crossing()[1]]
  `)
  assert.deepEqual([...values],[5.5,'Durchgang blockiert',5.5,undefined,6.5])
})

test('an auxiliary line feeds its own table and the common ramp, and an unpaired press has no path',()=>{
  const values=run(`
    const s=startShift()
    const a=footprint('press',1,1,0),b=footprint('bench',8,8,0)
    s.objects.push(a,b)
    const alone=machineFlow(s,a).nodes[0].status
    commission(s,a,b)
    const {nodes,links}=machineFlow(s,b)
    ;[alone,nodes.some(n=>n.name==='Teilewagen'),links.some(e=>e.from.pose===a&&e.to.pose===b),
      links.some(e=>e.from.pose===b&&e.to.point.every((v,i)=>v===shippingBay(s)[i])),nodes.find(n=>n.pose===b).blocked]
  `)
  assert.deepEqual([...values],['Anschluss fehlt',false,true,true,true])
})

test('a resumed sawmill diagnoses a single physical assembly cell, never the idle saws',()=>{
  const flags=run(`
    let s=startShift(null,9)
    s.job=null
    s.skills.push(24)
    s.money=10000
    s.network.buyParts=true
    selectOrder(s,marketLot(s,24))
    const missing=productionDiagnosis(s).primary
    const plan=finishPlan(s,24)
    if(!orderRemodel(s,plan.plan)) throw Error(plan.issue)
    s=deserialize(serialize(s))
    tick(s)
    s.time=s.remodel.until
    finishWork(s)
    s.operators=[true,true]
    s.stock[24]=s.feeder.qty=8
    for(const type of partLists[24]) storeSupply(s,type,8)

    // A broken founding machine neither works on the wardrobe nor blocks the new job.
    const p=activeFinisher(s)
    s.presses[0].health=0
    runMainLine(s,.2)
    const idle=stationData(s,s.presses[0])
    const clear=!problems(s).Qualitätsaudit&&!productionDiagnosis(s).primary
    const solo=machineFlow(s,s.presses[0]).nodes
    const {nodes,links}=machineFlow(s,s.cart,true)
    const tool=nodes.find(n=>n.machine===p)
    const path=links.some(e=>e.from.stock===24&&e.to===tool)&&links.some(e=>e.from===tool&&e.to.id==='cart')

    // Both staffed operations share exactly one repair order and its saved follow-up.
    p.health=0
    runMainLine(s,.2)
    const {primary:r,ranked}=productionDiagnosis(s)
    const charge=s.money
    const ticket=remedyTicket(s,r,remedyOffers(s,r)[0])
    const acted=enactRemedy(s,r,ticket)
    const copy=deserialize(serialize(s))
    const motor=activeFinisher(copy)
    const saved=copy.problemFollowup?.id===r.id&&stationData(copy,motor).status==='Wartung läuft'
    runMainLine(copy,motor.service)
    ;[missing?.kind==='equipment',clear,idle.status==='Kein Auftrag'&&idle.product===null,
      solo.length===1&&solo[0].machine===s.presses[0],nodes.every(n=>!s.presses.includes(n.machine)),
      nodes.filter(n=>n.machine===p).length===1,path,ranked.length===1,r.target===p,r.id==='asset:'+p.assetId,
      r.stations.has(p)&&r.workers.has(s.posts[0])&&r.workers.has(s.posts[1]),acted,saved,
      motor.health===100&&charge-copy.money===SERVICE_COST,copy.presses[0].health===0&&!problems(copy).Qualitätsaudit]
  `)
  assert.deepEqual([...flags],Array(15).fill(true))
})
