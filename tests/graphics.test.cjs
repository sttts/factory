const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('right-angle wall and window joins fill the meeting corner without an extra build item',()=>{
  const result=model(`
    let pairs=0
    for(const x of [8,9]) for(const y of [7,8]) {
      for(const vx of [8,9]) for(const vy of [7,8]) {
        if(x===vx&&y===vy) continue
        const a=footprint('wall',x,y,y===7?2:0),b=footprint('pane',vx,vy,vx===8?3:1)
        const [corner,...extra]=wallCorners([a,b])
        if(extra.length||corner.x!==(vx===8?8.8:9)||corner.y!==(y===7?7.8:8)) throw Error('Wrong corner')
        if(cornerJoint(corner.joints).height!==1.88) throw Error('Corner exceeds the lower panel')
        b.buildUntil=10
        if(cornerJoint(corner.joints,9)||!cornerJoint(corner.joints,10)) throw Error('Early corner')
        pairs++
      }
    }
    const s=startShift(),plan=newRemodel(s)
    const a=footprint('wall',8,7,2),b=footprint('pane',9,8,1)
    editRemodel(plan,{kind:'add',cells:[a]})
    const initial=workshopCorners(plan.draft).length
    const preview=previewWallCorners(plan.draft,[b]).length
    editRemodel(plan,{kind:'add',cells:[b]})
    const applied=workshopCorners(plan.draft).length,cost=reviewRemodel(plan).cost
    undoRemodel(plan)
    const straight=wallCorners([a,footprint('wall',9,7,2)]).length
    const opening=wallCorners([a,footprint('gate',9,8,1)]).length
    ;[pairs,initial,preview,applied,cost,workshopCorners(plan.draft).length,straight,opening]
  `,['blueprint'])
  assert.deepEqual([...result],[12,0,1,1,18,0,0,0])
})

test('a corner can join an original partition and disappears when that section is removed',()=>{
  const result=model(`
    const plan=newRemodel(startShift()),panel=footprint('wall',4,9,0)
    const before=workshopCorners(plan.draft).length
    const preview=previewWallCorners(plan.draft,[panel])
    editRemodel(plan,{kind:'add',cells:[panel]})
    const built=workshopCorners(plan.draft)
    const original=fixedWallPanels(plan.draft).find(o=>o.x===5&&o.y===8)
    const moving=previewWallCorners(plan.draft,[footprint('wall',6,9,1)],original).length
    editRemodel(plan,{kind:'gap',y:8})
    const opened=workshopCorners(plan.draft).length
    undoRemodel(plan)
    ;[before,preview.map(o=>[o.x,o.y]),built.map(o=>[o.x,o.y]),moving,opened,workshopCorners(plan.draft).length]
  `,['blueprint'])
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[0,[[5,9]],[[5,9]],0,0,1])
})

test('press modules arrive, unload and mount in order across saves on an accessible site',()=>{
  const results=model(`
    let s=startShift()
    s.money=1000
    placeOrder(s,'press',[[8,8,0],[9,7,0]])
    const press=()=>s.objects.find(o=>o.type==='press')
    const result=[]
    for(let i=0;i<3;i++) {
      for(const f of [.18,.52,.85]) {
        s.time=press().buildUntil*(i+f)/3
        const part=()=>assemblyStep(press(),assemblyProgress(s,press()))
        const original=part()
        s=deserialize(serialize(s))
        if(JSON.stringify(original)!==JSON.stringify(part())) throw Error('Phase changed on reload')
        result.push(original.stage,original.task)
      }
    }
    const spots=sitePositions(s,press(),new Set())
    const m=mapOf(s),route=arrivalRoute(s,spots[0],new Set())
    if(route.length<2||!route.every(p=>m.costs[cell(...p)])) throw Error('Blocked route')
    if(sitePositions(s,press(),new Set(spots.map(p=>cell(...p)))).length) throw Error('Crew overlap')
    s.time=press().buildUntil
    finishWork(s)
    if(workGroups(s).length) throw Error('Fitters still on site')
    ;result
  `,['worksites','blueprint'])
  assert.deepEqual([...results],[0,'Anlieferung',0,'Abladen',0,'Einbau',1,'Anlieferung',1,'Abladen',1,'Einbau',
    2,'Anlieferung',2,'Abladen',2,'Einbau'])
})

test('one continuous row keeps one clock and one sign when alternating sections finish',()=>{
  const results=model(`
    let s=startShift()
    const cells=layout(s,'fence',[1,11],[11,11]).cells.filter(o=>!buildingIssue(s,o))
    if(cells.length<9) throw Error('Not enough test positions')
    buildRow(s,cells)
    const result=[workGroups(s).length]
    s.time=6.5
    finishWork(s)
    s=deserialize(serialize(s))
    const groups=workGroups(s)
    result.push(groups.length,groups[0][0].row.start)
    s.time=14
    finishWork(s)
    result.push(workGroups(s).length,s.objects.every(o=>!o.row))
    ;result
  `,['worksites','blueprint'])
  assert.deepEqual([...results],[1,1,0,0,true])
})

test('cleaning removes settled dust independently of repairs, with no free fix for a broken press',()=>{
  const results=model(`
    let s=startShift()
    s.autoOrder=false
    s.smoking='Verbot'
    s.job=null
    Object.assign(s.presses[0],{health:0,auto:false})
    for(let i=0;i<60*11;i++) tick(s)
    const p=s.presses[0]
    const result=[machineGrime(p),p.health]
    p.grime=.8
    service(s,p)
    for(let i=0;i<60*6+5;i++) tick(s)
    result.push(p.health,machineGrime(p))
    s=deserialize(serialize(s))
    result.push(machineGrime(s.presses[0]))
    result
  `)
  assert.deepEqual([...results],[0,0,100,.8,.8])
})

test('relief enters via the gates and outgoing crews tidy up, walk home and resume in step after loading',()=>{
  const results=model(`
    const s=startShift()
    while(s.workers.length<160) s.workers.push(candidate(s))
    s.money=10000
    s.time=89.4
    s.month=2
    for(let i=0;i<50;i++) tick(s)
    const arrivals=s.workers.filter(w=>w.entryAt)
    const leaving=s.workers.filter(w=>w.leaving)
    const result=[arrivals.length>20,leaving.length>20,leaving.some(w=>w.leaving.start>s.time)]
    const copy=deserialize(serialize(s))
    let walking=false,entering=false
    for(let i=0;i<60*35;i++) {
      tick(s)
      tick(copy)
      if(i<600) {
        walking||=leaving.some(w=>w.leaving?.frac>0)
        entering||=arrivals.some(w=>w.agent?.y===13)
      }
    }
    result.push(walking,entering,leaving.every(w=>!w.leaving),arrivals.every(w=>w.agent||w.sick&&!w.onDuty),serialize(copy)===serialize(s))
    ;result
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,true,true])
})
