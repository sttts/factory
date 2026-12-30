'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

const workshop=`
  const s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.money=8000
  s.skills.push(1)
  grantTechnology(s,9)
  const proposal=parallelPlan(s,1)
  if(!orderRemodel(s,proposal.plan)) throw Error('Missing additional line')
  for(let i=0;i<200&&s.remodel;i++) tick(s,.1,false)
  const line=s.lines[0],bench=lineBench(s,line.id)
`

test('a finished conveyor boosts its own packing line and a sale reverses the boost after reload',()=>{
  const results=model(workshop+`
    const packer={ability:2,lineId:line.id}
    const base=linePackingRate(s,packer,bench)
    const site=remedySite(s,'conveyor',line.id,equipmentPoint(bench))
    if(!site||!addBuilding(s,site.cells[0])) throw Error('No valid conveyor site')
    const belt=s.objects.at(-1)
    const phase=[conveyorRate(s,line.id),conveyorRate(s)]
    s.floorLog={rates:{[line.id]:{current:12}}}
    s.time=belt.buildUntil+.01
    finishWork(s)
    const arrived=[conveyorRate(s,line.id),conveyorRate(s),linePackingRate(s,packer,bench)/base,
      s.floorLog.rates[line.id].current]
    delete s.floorLog
    const main=remedySite(s,'conveyor',0,[9,7]).cells[0]
    installBuilding(s,main)
    const copy=deserialize(serialize(s))
    const both=[conveyorRate(copy,line.id),conveyorRate(copy)]
    sellBuilding(copy,copy.objects.find(o=>o.type==='conveyor'&&conveyorLine(copy,o)===line.id))
    ;[...phase,...arrived,...both,conveyorRate(copy,line.id),conveyorRate(copy)]
  `,['i18n','workshop-goals'])
  assert.deepEqual([...results],[1,1,1.3,1,1.3,0,1.3,1.3,1,1.3])
})

test('the control room speeds loaded and empty carts without speeding up a worker on foot',()=>{
  const results=model(workshop+`
    const w=employee(s,2)
    const m=mapOf(s)
    const run=(cargo,loaded=false)=>{
      w.agent={x:line.points[2][0],y:line.points[2][1],targetX:line.points[3][0],targetY:line.points[3][1],
        dx:1,dy:0,frac:0,distance:0,cargo}
      if(loaded) moveLoad(line,w,4)
      walk(s,w,m,.05)
      if(loaded) moveLoad(line,w,-4)
      return w.agent.distance
    }
    const measure=()=>[run('trolley',true),run('trolley'),run(),sideCartRate(s,line)]
    const before=measure()
    grantTechnology(s,14)
    const after=measure()
    ;[...after.slice(0,3).map((pace,i)=>Math.round(pace/before[i]*100)),after[3]>before[3]]
  `,['i18n','workshop-goals'])
  assert.deepEqual([...results],[115,115,100,true])
})
