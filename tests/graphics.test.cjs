const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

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
