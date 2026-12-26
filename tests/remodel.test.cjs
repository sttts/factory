const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('an old yard can move its receiving bays during a delivery and finish the order after reload',()=>{
  const results=model(`
    const results=[]
    for(const [layout,x,y,rot] of [[0,1,-4,1],[1,-2,7,0],[2,-2,11,0]]) {
      const start=startShift()
      arrangeWorkshop(start,layout)
      start.autoOrder=false
      const old=JSON.parse(serialize(start))
      old.state.fittings=start.fittings.slice(0,7)
      const s=deserialize(JSON.stringify(old)),plan=newRemodel(s)
      const former=stockArea(s)
      const oldBay=cell(former.x,former.y)
      results.push(!mapOf(s).costs[oldBay]&&former.w===(layout===1?1:2))
      editRemodel(plan,{kind:'move',target:stockArea(plan.draft),x,y,rot})
      results.push(orderRemodel(s,plan))
      for(let i=0;i<60*3;i++) tick(s)
      const c=deserialize(serialize(s)),area=stockArea(c)
      results.push(c.remodel&&!!c.receipt&&area.w*area.d===6&&!!mapOf(c).costs[oldBay])
      const slots=new Set()
      for(let i=0;i<6;i++) {
        const [u,v]=stockPallet(area,i)
        const k=cell(Math.floor(u),Math.floor(v))
        if(!mapOf(c).costs[k]) slots.add(k)
      }
      results.push(slots.size===6)
      const arrived=(post,task,[x,y])=>{
        const w=employee(c,post)
        return atWork(w,task)&&w.agent.x===x&&w.agent.y===y
      }
      let unloaded=false,collected=false
      for(let t=0;t<60*350&&c.job;t++) {
        tick(c)
        unloaded||=arrived(8,'unload',stockDrop(c))
        collected||=arrived(5,'fetch',stockPoint(c))
      }
      results.push(unloaded&&collected&&!c.remodel&&!c.receipt&&c.totalSales===120&&!c.stock[0])
    }
    results
  `)
  assert.deepEqual([...results],Array(15).fill(true))
})

test('receiving must have a walkable side and cannot replace a press or block a lorry',()=>{
  const results=model(`
    const s=startShift()
    arrangeWorkshop(s,0)
    const plan=newRemodel(s)
    const move=(x,y)=>{
      editRemodel(plan,{kind:'move',target:stockArea(plan.draft),x,y,rot:1})
      return reviewRemodel(plan).issue
    }
    const result=[move(-5,7),move(1,3),move(1,-4)]
    const ring=[...[1,2,3].flatMap(x=>[[x,-5],[x,-2]]),[4,-4],[4,-3]]
    editRemodel(plan,{kind:'add',cells:ring.map(([x,y])=>footprint('wall',x,y,0))})
    result.push(reviewRemodel(plan).issue,orderRemodel(s,plan),stockArea(s).x)
    undoRemodel(plan)
    result.push(reviewRemodel(plan).issue,buildingIssue(s,footprint('store',-2,7,0)))
    result
  `)
  assert.deepEqual([...results],['Lkw-Zufahrt freihalten','Feld belegt','','Zugang fehlt',false,-2,'','Materialanlieferung'])
})

test('a press exchange permits temporary overlaps and charges only final moves',()=>{
  const results=model(`
    const s=startShift(),plan=newRemodel(s),initial=serialize(s)
    const move=(i,y)=>editRemodel(plan,{kind:'move',target:plan.draft.presses[i],x:1,y,rot:0})
    move(0,6)
    const invalid=reviewRemodel(plan).issue
    const blocked=!orderRemodel(s,plan)&&serialize(s)===initial
    move(1,3)
    const price=reviewRemodel(plan).cost
    undoRemodel(plan)
    const invalidAgain=reviewRemodel(plan).issue
    move(1,3)
    const ok=orderRemodel(s,plan)
    const p=s.presses[0]
    tick(s)
    const stopped=p.state
    const saved=deserialize(serialize(s))
    for(let i=0;i<60*90;i++) tick(saved)
    ;[invalid,blocked,price,invalidAgain,ok,s.money,p.y,p.health,stopped,!saved.remodel,saved.cart.distance>0,saved.presses.every(p=>p.made>0)]
  `)
  assert.deepEqual([...results],['Feld belegt',true,32,'Feld belegt',true,268,6,38,'Umbau',true,true,true])
})

test('turning a square founding station survives undo, refit and reload with its original tooling',()=>{
  for(const product of [0,1,9,16]) {
    const result=model(`
      const s=startShift(null,${product},1),plan=newRemodel(s),initial=serialize(s)
      const turn=rot=>editRemodel(plan,{kind:'move',target:plan.draft.presses[0],x:1,y:3,rot})
      turn(1)
      const q=reviewRemodel(plan)
      turn(0)
      const netZero=reviewRemodel(plan).empty
      undoRemodel(plan)
      const untouched=serialize(s)===initial
      const original=s.presses[0],money=s.money
      const ordered=orderRemodel(s,plan),copy=deserialize(serialize(s))
      for(let i=0;i<60*45;i++) tick(copy)
      const p=copy.presses[0]
      ;[q.moves.length,q.cost>0,netZero,untouched,ordered,s.money===money-q.cost,p.rot,p.kind===original.kind,
        p.assetId===original.assetId,!copy.remodel,p.made>0]
    `)
    assert.deepEqual([...result],[1,true,true,true,true,true,1,true,true,true,true],String(product))
  }
})

test('a replacement press can be proposed, moved and ordered exactly once',()=>{
  const results=model(`
    const s=startShift(),target=s.presses[1]
    tradePress(s,target)
    const cause={id:'replacement',target,stage:'feed',kind:'wear',point:equipmentPoint(target)}
    const item=remedyOffers(s,cause)[0],ticket=remedyTicket(s,cause,item)
    const plan=newRemodel(s),initial=serialize(s)
    const offer=checkedRemedy(s,cause,ticket),instant=enactRemedy(s,cause,ticket)
    editRemodel(plan,offer.site)
    const q=reviewRemodel(plan)
    undoRemodel(plan)
    const cancelled=reviewRemodel(plan).empty
    editRemodel(plan,offer.site)
    editRemodel(plan,{kind:'move',target:plan.draft.presses[1],x:1,y:1})
    const untouched=serialize(s)===initial
    s.money=160
    const blocked=!orderRemodel(s,plan)&&target.removed
    s.money=200
    const ordered=orderRemodel(s,plan),again=orderRemodel(s,plan)
    const copy=deserialize(serialize(s)),p=copy.presses[1]
    ;[instant,q.cost,q.duration,cancelled,untouched,blocked,ordered,again,copy.money,p.y,p.health,p.removed,p.buildUntil,copy.remodel.jobs.length]
  `)
  assert.deepEqual([...results],[false,160,11,true,true,true,true,false,24,1,100,false,11,1])
})

test('relocation keeps equipment, product, wear and staff intact and pauses only affected work',()=>{
  const result=model(`
    const s=startShift(),plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.presses[1],x:1,y:1,rot:0})
    const count=s.workers.length,ok=orderRemodel(s,plan)
    for(let i=0;i<200;i++) tick(s)
    const still=s.presses[1].state,active=s.presses[0].made
    for(let i=0;i<2400;i++) tick(s)
    ;[ok,still,active>0,s.presses[1].made>0,!s.remodel,s.cart.distance>0,s.workers.length===count]
  `)
  assert.deepEqual([...result],[true,'Umbau',true,true,true,true,true])
})

test('relocating a table moves its trolley handoff and a rotated table still packs',()=>{
  const result=model(`
    const s=startShift(),p=newRemodel(s)
    editRemodel(p,{kind:'move',target:p.draft.fittings[1],x:7,y:7,rot:1})
    const ok=orderRemodel(s,p)
    for(let i=0;i<3600;i++) tick(s)
    const c=deserialize(serialize(s)),b=c.fittings[1]
    ;[ok,b.w,b.d,deliveryPoint(c)[1]!==6,c.packed+c.delivered+c.lift.load>0,mapOf(c).costs[cell(7,5)]>0]
  `)
  assert.deepEqual([...result],[true,1,2,true,true,true])
})

test('doors, windows, paths and tree planting survive a save and change walkability',()=>{
  const result=model(`
    const s=startShift(),p=newRemodel(s)
    for(const [type,x,y] of [['pane',0,4],['gate',5,4],['path',6,4],['tree',1,12]])
      editRemodel(p,{kind:'add',cells:[footprint(type,x,y,1)]})
    const balance=reviewRemodel(p).cost,ok=orderRemodel(s,p)
    const c=deserialize(serialize(s))
    const m=mapOf(c)
    ;[ok,balance,c.money,!!wallGap(c,0,4),m.costs[cell(0,4)],m.costs[cell(5,4)],m.costs[cell(6,4)],movable(c.objects.at(-1))]
  `)
  assert.deepEqual([...result],[true,41,259,true,0,10,5,false])
})

test('wall panels retain all four edges after construction and inherit the edge when replaced',()=>{
  const result=model(`
    const results=[]
    const original=startShift(),back=[8,hallBack(original)],side=[0,4]
    original.rot=3
    results.push(layout(original,'pane',back,back).cells[0].rot)
    results.push(layout(original,'pane',side,side).cells[0].rot)
    for(let edge=0;edge<4;edge++) {
      const s=startShift(),plan=newRemodel(s)
      const tile=[8,8]
      plan.draft.rot=edge
      editRemodel(plan,{kind:'add',cells:layout(plan.draft,'wall',tile,tile).cells})
      plan.draft.rot=(edge+1)%4
      const window=layout(plan.draft,'pane',tile,tile)
      results.push(window.cells[0].rot, !window.issue)
      editRemodel(plan,{kind:'add',cells:window.cells})
      results.push(orderRemodel(s,plan))
      for(let i=0;i<1800&&s.remodel;i++) tick(s)
      const saved=deserialize(serialize(s)),panel=saved.objects.at(-1),move=newRemodel(saved)
      results.push(panel.rot,mapOf(saved).costs[cell(...tile)])
      editRemodel(move,{kind:'move',target:move.draft.objects.at(-1),x:tile[0],y:tile[1],rot:(edge+2)%4})
      results.push(reviewRemodel(move).moves[0]?.after.rot)
    }
    results
  `)
  assert.deepEqual([...result],[0,1,...Array.from({length:4},(_,edge)=>[edge,true,true,edge,0,(edge+2)%4]).flat()])
})

test('replacing a fixed partition panel gives the same preview and remodel verdict',()=>{
  const result=model(`
    const s=startShift(),plan=newRemodel(s)
    plan.draft.rot=3
    const tile=[5,4],target=layout(plan.draft,'pane',tile,tile)
    const free=layout(plan.draft,'pane',[6,4],[6,4])
    editRemodel(plan,{kind:'add',cells:target.cells})
    const quote=reviewRemodel(plan)
    ;[!target.issue,target.cells[0].rot,quote.issue,quote.cost,free.issue]
  `)
  assert.deepEqual([...result],[true,1,'',14,'Transportweg freihalten'])
})

test('one quote combines a plot, a loading lane, a plant and a sale, with no draft postings',()=>{
  const result=model(`
    const s=startShift()
    s.money=1000
    addBuilding(s,footprint('seat',1,1,0))
    const initial=serialize(s),p=newRemodel(s)
    editRemodel(p,{kind:'remove',target:p.draft.objects[0]})
    editRemodel(p,{kind:'plot',i:0})
    editRemodel(p,{kind:'add',cells:[footprint('dock',6,10,0)]})
    const quote=projectQuote(p.draft,'fan',[[1,2,0],[-1,2,0]])
    editRemodel(p,{kind:'pair',quote})
    const q=reviewRemodel(p),untouched=serialize(s)===initial
    const done=orderRemodel(s,p)
    ;[q.issue,untouched,q.purchase,q.resale,done,s.money,!!activeDock(s,'Eingang'),ventilation(s),s.plots]
  `)
  assert.deepEqual([...result],['',true,356,10,true,642,true,1,1])
})

test('a complete line may be planned before it can be afforded',()=>{
  const result=model(`
    const s=startShift()
    s.money=200
    const p=newRemodel(s)
    const quote=projectQuote(p.draft,'press',[[8,7,0],[10,4,0]])
    editRemodel(p,{kind:'pair',quote})
    const issue=reviewRemodel(p).issue,blocked=!orderRemodel(s,p)
    s.money=500
    const ok=orderRemodel(s,p)
    ;[issue,blocked,ok,s.money,s.lines.length,s.objects.every(o=>o.lineId===1)]
  `)
  assert.deepEqual([...result],['Zu wenig Geld',true,true,270,1,true])
})

test('utilities track installed machines, capacity and the actual river outlet',()=>{
  const results=model(`
    const s=startShift()
    s.money=900
    const base=costOfEnergy(s)
    for(const [type,x,y] of [['stamp',1,1],['stamp',1,2],['well',-1,1],['treatment',-1,2]]) {
      installBuilding(s,footprint(type,x,y,0),[x,y,1])
    }
    const before=gridBalance(s)
    const fee=costOfEnergy(s)-base
    installBuilding(s,footprint('transformer',1,12,0),[1,12,1])
    const after=gridBalance(s)
    const water=servicePoints(s,'water'),drain=servicePoints(s,'drain')
    ;[before.demand,before.capacity,fee,after.capacity,after.peak,water.length,drain[0].point[1]]
  `)
  assert.deepEqual([...results],[120,100,4,200,0,5,24.53])
})

test('the office, stairs and door to the yard are reachable after moving the director',()=>{
  const result=model(`
    const s=startShift(),plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.fittings[0],x:6,y:1})
    const ok=orderRemodel(s,plan),c=deserialize(serialize(s))
    ;[ok,...officeExit(c),!!mapOf(c).costs[cell(...officeExit(c))],c.money]
  `)
  assert.deepEqual([...result],[true,9,5,true,270])
})

test('new land keeps its trees until a felling order, and planted trees cannot be moved',()=>{
  const results=model(`
    const s=startShift(),plan=newRemodel(s)
    s.money=800
    editRemodel(plan,{kind:'plot',i:2})
    const before=standingTree(plan.draft,13,-4)
    editRemodel(plan,{kind:'add',cells:[footprint('hall',13,-4,0)]})
    const issue=reviewRemodel(plan).issue
    editRemodel(plan,{kind:'cut',x:13,y:-4})
    const ok=orderRemodel(s,plan),c=deserialize(serialize(s))
    ;[before,issue,ok,!standingTree(c,13,-4),c.money,c.objects[0].type,movable(footprint('tree',13,-4,0))]
  `)
  assert.deepEqual([...results],[true,'Baum fällen',true,true,649,'hall',false])
})

test('relocating a chimney reroutes the duct and preserves installed equipment until confirmation',()=>{
  const results=model(`
    const s=startShift()
    s.money=1000
    placeOrder(s,'fan',[[1,2,0],[-1,2,0]])
    const p=newRemodel(s),old=serialize(s)
    editRemodel(p,{kind:'move',target:p.draft.objects.find(o=>o.type==='stack'),x:-1,y:5,rot:0})
    const quote=reviewRemodel(p)
    const unchanged=serialize(s)===old
    const ok=orderRemodel(s,p)
    ;[unchanged,quote.issue,ok,s.money===864-quote.cost,ventilation(s),count(s,'duct')]
  `)
  assert.deepEqual([...results],[true,'',true,true,1,4])
})

test('a shipyard cannot cover the trolley before or during a return trip',()=>{
  const results=model(`
    const results=[]
    for(const moving of [false,true]) {
      const s=startShift()
      arrangeWorkshop(s,0)
      s.money=10000
      s.skills.push(14)
      const proposal=finishPlan(s,14)
      if(proposal.issue) throw Error(proposal.issue)
      const {x,y}=proposal.added[0]

      // The trolley reaches a proposed site after the quote but before the order.
      Object.assign(s.cart,moving?{x:x-.5,y,next:[x,y]}:{x,y})
      const before=serialize(s)
      const blocked=reviewRemodel(proposal.plan)
      results.push(blocked.issue,!orderRemodel(s,proposal.plan)&&serialize(s)===before)
      const alternative=finishPlan(s,14)
      if(alternative.issue) throw Error(alternative.issue)
      results.push(orderRemodel(s,alternative.plan),!!mapOf(s).costs[cell(x,y)],route(s,[x,y],cartTarget(s)).length>0)
      const c=deserialize(serialize(s))
      for(let i=0;i<60*90;i++) tick(c)
      results.push(c.cart.distance>0&&!c.remodel)
    }
    results
  `)
  const check=['Transportweg zum Packtisch blockiert.',true,true,true,true,true]
  assert.deepEqual([...results],[...check,...check])
})

test('an older company with a trapped trolley can reopen the route by moving its shipyard',()=>{
  const results=model(`
    const old=startShift()
    arrangeWorkshop(old,0)
    old.fittings[0]=originalFurniture()[0]
    old.money=10000
    old.skills.push(14,12,9)

    // Recreate the three occupied footprints of a pre-fix yard with no adjacent exit.
    for(const [family,x,y] of [['vehicle',3,-2],['wood',6,-1],['shipyard',6,-3]]) {
      const o=footprint('finish-'+family,x,y,0)
      installBuilding(old,o,equipmentPoint(o))
    }
    Object.assign(old.cart,{x:6,y:-2,stopped:true})
    const s=deserialize(serialize(old))
    if(officeExit(s).join()!=='9,4') throw Error('Legacy office moved on reload')
    const trapped=!route(s,[6,-2],cartTarget(s)).length

    // A corrective move clears the route without relocating or replacing the trapped trolley on load.
    const plan=newRemodel(s),yard=installedFinish(plan.draft,14)
    const issue=editRemodel(plan,{kind:'move',target:yard,x:9,y:-3,rot:0})||reviewRemodel(plan).issue
    if(issue) throw Error(issue)
    const moved=orderRemodel(s,plan)
    for(let i=0;i<60*90;i++) tick(s)
    ;[trapped,moved,s.delivered>0,s.cart.distance>0,!s.remodel,s.objects.filter(o=>isFinisher(o.type)).length]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,3])
})
