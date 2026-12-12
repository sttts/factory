const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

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
  assert.deepEqual([...results],['Feld belegt',true,32,'Feld belegt',true,168,6,38,'Umbau',true,true,true])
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
  assert.deepEqual([...result],[true,41,159,true,0,10,5,false])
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
    const s=startShift(),p=newRemodel(s)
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
    const water=supplyLinks(s,'water'),drain=supplyLinks(s,'drain')
    ;[before.demand,before.capacity,fee,after.capacity,after.peak,water.length,drain[0].at(-1)[1]]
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
  assert.deepEqual([...result],[true,9,5,true,170])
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
