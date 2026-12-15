const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a stroke reserves and pays for all tiles, builds in order and resumes at the same frame',()=>{
  const results=model(`
    const s=startShift()
    const fence=layout(s,'fence',[5,9],[7,9])
    buildRow(s,fence.cells)
    const start=s.objects.map(o=>o.buildStart)
    for(let i=0;i<90;i++) tick(s)
    const saved=serialize(s)
    const copy=deserialize(saved)
    const phase=copy.objects.map(o=>assemblyProgress(copy,o))
    const same=phase.every((f,i)=>f===assemblyProgress(s,s.objects[i]))
    for(let i=0;i<300;i++) tick(copy)
    const handed=copy.objects.filter(o=>assemblyProgress(copy,o)===1).length
    for(let i=0;i<120;i++) tick(copy)
    const finished=!copy.nextWork&&copy.objects.every(o=>!o.buildUntil&&o.buildStart===undefined)
    ;[...start,phase[0]>phase[1]&&phase[1]>0&&phase[2]===0,same,handed,finished,copy.money===foundingCash-fence.cost]
  `)
  assert.deepEqual([...results],[0,1,2,true,true,1,true,true])
})

test('handover of a planned move leaves newer installations alone, including after reload',()=>{
  const results=model(`
    const s=startShift()
    s.money=900
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.presses[1],x:1,y:1,rot:0})
    if(!orderRemodel(s,plan)) throw Error('move')
    for(let i=0;i<120;i++) tick(s)
    buildDoor(s,6)
    const p=placeOrder(s,'press',[[8,8,0],[9,7,0]])
    const until=p.buildUntil
    const restored=deserialize(serialize(s))
    for(let i=0;i<345;i++) tick(restored)
    const l=restored.lines[0]
    const first=!restored.remodel&&!restored.presses[1].buildFrom&&restored.doorWork.length===1
    const second=l.buildUntil===until&&l.state==='Umbau'&&!l.done
    for(let i=0;i<360;i++) tick(restored)
    ;[first,second,!restored.doorWork,!restored.nextWork,!l.buildUntil,l.state!=='Umbau']
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true])
})

test('rail, dock and extra hall have independent crews and a single charge per order',()=>{
  const results=model(`
    const s=startShift()
    const p=plantAt(s,1)
    p.owned=true
    p.shares=100
    s.money=6000
    s.skills.push(14)
    s.network.upgrades.push(railTech)
    buildRail(s)
    buildDock(s)
    enlargePlant(s,p)
    enlargePlant(s,p)
    const paid=s.money===6000-railCost-dockCost-sites[1].base
    const copy=deserialize(serialize(s))
    const plant=plantAt(copy,1)
    copy.time=8
    const half=assemblyProgress(copy,plant)===.5&&assemblyProgress(copy,copy.water)===.5
    const before=activeHalls(copy,plant)
    copy.time=14
    finishWork(copy)
    const siding=!copy.rail.buildUntil&&copy.water.buildUntil===16
    copy.time=16
    finishWork(copy)
    ;[paid,half,before,siding,activeHalls(copy,plant),!copy.nextWork]
  `)
  assert.deepEqual([...results],[true,true,1,true,2,true])
})

test('invalid construction clocks are rejected, legacy remodelling needs no new timestamps',()=>{
  const results=model(`
    const s=startShift()
    addBuilding(s,footprint('seat',1,1,0))
    const data=JSON.parse(serialize(s))
    const rejects=()=>{try {deserialize(JSON.stringify(data));return false} catch {return true}}
    data.state.objects[0].buildStart=7
    const invalid=rejects()
    delete data.state.objects[0].buildStart
    delete data.state.nextWork
    data.state.remodel={start:0,until:7,jobs:[{type:'seat',x:1,y:1,w:2,d:1}]}
    const old=deserialize(JSON.stringify(data))
    old.time=3.5
    const phase=assemblyProgress(old,old.objects[0])
    old.time=7
    finishWork(old)
    ;[invalid,phase,!old.remodel,!old.objects[0].buildUntil]
  `)
  assert.deepEqual([...results],[true,.5,true,true])
})
