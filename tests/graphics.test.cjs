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
    const preview=workshopCorners(previewWalls(plan.draft,[b])).length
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
    const preview=workshopCorners(previewWalls(plan.draft,[panel]))
    editRemodel(plan,{kind:'add',cells:[panel]})
    const built=workshopCorners(plan.draft)
    const original=fixedWallPanels(plan.draft).find(o=>o.x===5&&o.y===8)
    const moving=workshopCorners(previewWalls(plan.draft,[footprint('wall',6,9,1)],original)).length
    editRemodel(plan,{kind:'gap',y:8})
    const opened=workshopCorners(plan.draft).length
    undoRemodel(plan)
    ;[before,preview.map(o=>[o.x,o.y]),built.map(o=>[o.x,o.y]),moving,opened,workshopCorners(plan.draft).length]
  `,['blueprint'])
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[0,[[5,9]],[[5,9]],0,0,1])
})

const sideHall=`
    const s=startShift()
    arrangeWorkshop(s,0)
    s.parcels.push(3)
    s.plots++
    const add=(type,x,y,rot=0)=>s.objects.push({...footprint(type,x,y,rot),age:0,health:100})
    s.openings=[]
    for(let x=-6;x<0;x++) {
      for(let y=-6;y<=(x< -2?0:6);y++) add('hall',x,y)
      add('pane',x,-6)
      if(x!==-6) add('pane',x,0,2)
    }
    for(let y=-5;y<=0;y++) {
      add('wall',-6,y,1)
      s.openings.push(cell(0,y))
    }
`

test('a saved side hall meets both old walls and closes both occupied end tiles for free',()=>{
  const result=model(`
    ${sideHall}
    const before=serialize(s)
    const shape=hallGeometry(s),again=hallGeometry(deserialize(before))
    const check=g=>[
      g.floors.length,g.straight,g.corners.map(c=>[c.x,c.y,cornerJoint(c.joints).height]),
      [...g.returns.values()].flat().map(o=>[o.x,o.y,o.rot,o.type]).sort(),
      [g.covered(-5.9,-5.9),g.covered(-6.1,-5.9),g.covered(-1.1,6.8),g.covered(-2.1,6.8)],
      s.objects.filter(o=>isWallPanel(o.type)).every(o=>g.exterior(o))
    ]
    ;[check(shape),check(again),before===serialize(s),s.objects.length]
  `,['blueprint'])
  const expected=[54,true,[[0,.8,3]],[[-6,-6,1,'wall'],[-6,0,2,'pane']],[true,false,true,false],true]
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[expected,expected,true,71])
})

test('a gate and the windows beside it keep their lintel across the old facade and the extension',()=>{
  const results=model(`
    ${sideHall}
    const rows=[]
    for(const [x,y,type] of [[-1,0,'gate'],[-2,0,'gate'],[0,1,'pane'],[0,1,'gate']]) {
      const game=deserialize(serialize(s)),plan=newRemodel(game)
      const part=layout(plan.draft,type,[x,y],[x,y]).cells[0]
      const heights=d=>{
        const g=hallGeometry(d)
        const panels=[[-3,0,2],[-2,0,2],[-1,0,2],[0,1,1]].map(p=>g.edges.get(edgeKey(...p)))
        return panels.map(o=>planHeight(o,d))
      }
      const preview=heights(previewWalls(plan.draft,[part]))
      editRemodel(plan,{kind:'add',cells:[part]})
      const draft=heights(plan.draft)
      if(!orderRemodel(game,plan)) throw Error(reviewRemodel(plan).issue||'Order failed')
      game.time=game.remodel.until
      finishWork(game)
      rows.push(preview,draft,heights(game),heights(deserialize(serialize(game))))
    }
    rows
  `,['blueprint','sprites/site'])
  for(const row of results) assert.deepEqual([...row],[3.08,3.08,3.08,3.08])
})

test('a short exterior run keeps neighbouring interior walls and gates low after a reload',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.money=1000
    buyPlot(s,3)
    const plan=newRemodel(s)
    const add=(type,x,y,rot=0)=>editRemodel(plan,{kind:'add',cells:[footprint(type,x,y,rot)]})
    for(let x=-6;x<=-2;x++) {
      add('hall',x,-3)
      if(x!==-6) add('hall',x,-4)
      add(x===-2?'gate':x===-4?'pane':'wall',x,-3)
    }
    const flags=d=>d.objects.filter(o=>isWallPanel(o.type)).map(o=>hallGeometry(d).exterior(o))
    const preview=flags(plan.draft)
    if(!orderRemodel(s,plan)) throw Error(reviewRemodel(plan).issue||'Order failed')
    s.time=s.remodel.until
    finishWork(s)
    ;[preview,flags(s),flags(deserialize(serialize(s)))]
  `,['blueprint'])
  const expected=[true,false,false,false,false]
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[expected,expected,expected])
})

test('wall returns follow exposed edges on all four sides without closing a gate or a gap',()=>{
  const result=model(`
    const s=startShift(),plan=newRemodel(s)
    const add=(type,x,y,rot=0)=>footprint(type,x,y,rot)
    const floor=[]
    for(let x=-5;x<=-3;x++) for(let y=1;y<=3;y++) floor.push(add('hall',x,y))
    editRemodel(plan,{kind:'add',cells:floor})
    const d=plan.draft
    let turns=0
    for(const rot of [0,1,2,3]) for(const side of rot&1?[0,2]:[1,3]) {
      const [a,b]=acrossEdge[rot],[u,v]=acrossEdge[side]
      const x=-4+a+u,y=2+b+v
      const first=add('pane',x,y,rot),second=add('wall',x-a,y-b,side)
      const preview=(panels)=>hallGeometry(previewWalls(d,panels))
      const g=preview([first,second])
      if(g.returns.get(cell(x,y))?.[0]?.rot!==side) throw Error('Missing turn')
      if(preview([first]).returns.has(cell(x,y))||preview([first,{...second,type:'gate'}]).returns.has(cell(x,y))) throw Error('Closed gap')
      if(!g.exterior(first)||!g.exterior(second)) throw Error('Lost edge')

      // Both owners of the same turn must yield the same two non-overlapping solids, back to front.
      const faces=panelFaces(previewWalls(d,[first,second]),first)
      const swapped=panelFaces(previewWalls(d,[{...second,x,y},{...first,x:x-u,y:y-v}]),{...second,x,y})
      const bounds=arr=>arr.map(({x,y,w,d})=>[x,y,w,d])
      if(JSON.stringify(bounds(faces))!==JSON.stringify(bounds(swapped))) throw Error('Order depends on the owner')
      const [l,r]=faces
      const depth=o=>o.x+o.y+(o.w+o.d)/2
      if(!(depth(l)<depth(r))) throw Error('Wrong drawing order')
      const ix=Math.min(l.x+l.w,r.x+r.w)-Math.max(l.x,r.x)
      const iy=Math.min(l.y+l.d,r.y+r.d)-Math.max(l.y,r.y)
      if(Math.abs(Math.min(ix,iy))>1e-8||Math.abs(Math.max(ix,iy)-.2)>1e-8) throw Error('Overlapping or open turn')
      if(Math.abs(l.w*l.d+r.w*r.d-.36)>1e-8) throw Error('Missing masonry')
      turns++
    }
    const pane=add('pane',-5,1,0),wall=add('wall',-5,2,1)
    editRemodel(plan,{kind:'add',cells:[pane,wall]})
    const built=hallGeometry(plan.draft).returns.has(cell(-5,1))
    undoRemodel(plan)
    const inside=add('wall',-4,2,0),g=hallGeometry(previewWalls(plan.draft,[inside]))
    ;[turns,built,hallGeometry(plan.draft).returns.has(cell(-5,1)),g.exterior(inside)]
  `,['blueprint'])
  assert.deepEqual([...result],[8,true,false,false])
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
