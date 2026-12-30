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

test('a legacy conveyor keeps its main-line connection even if a side bench is closer',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.money=8000
    s.skills.push(1)
    grantTechnology(s,9)
    const drive=installBuilding(s,footprint('finish-metal',8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,drive,bench,1)) throw Error('Missing additional line')
    const o=footprint('conveyor',9,7,0)
    if(buildingIssue(s,o)) throw Error('Invalid conveyor site')
    const belt=installBuilding(s,o)
    const chosen=conveyorLine(s,belt)
    delete belt.beltBench
    const copy=deserialize(serialize(s))
    const old=copy.objects.find(o=>o.type==='conveyor')
    ;[chosen,conveyorLine(copy,old),conveyorRate(copy),conveyorRate(copy,1)]
  `)
  assert.deepEqual([...results],[1,0,1.3,1])
})

test('the main incoming cart uses the control room speed in both refill and purchasing estimates',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.workers.find(w=>w.serial===5).sick=5
    const driver=s.workers.find(w=>w.serial===2)
    if(!assignScope(s,driver,{lines:[0],routes:{0:{machine:2,direction:'before'}}})) throw Error('Input assignment')
    roster(s,mapOf(s))
    const before=mainRefill(s)
    grantTechnology(s,14)
    const after=mainRefill(s)
    ;[before.capacity,after.capacity,Math.round(before.days/after.days*100),materialPickupDays(s,0)===after.days]
  `)
  assert.deepEqual([...results],[12,12,115,true])
})

test('moving an installed conveyor reconnects it to the destination line after assembly',()=>{
  const results=model(workshop+`
    const main=remedySite(s,'conveyor',0,[9,7]).cells[0]
    const belt=installBuilding(s,main)
    const site=remedySite(s,'conveyor',line.id,equipmentPoint(bench)).cells[0]
    const plan=newRemodel(s)
    const error=editRemodel(plan,{kind:'move',target:plan.draft.objects.at(-1),x:site.x,y:site.y,rot:site.rot})
    const draftBelt=plan.draft.objects.at(-1)
    if(error||!orderRemodel(s,plan)) throw Error(error||'Conveyor move failed')
    const installing=[conveyorRate(s),conveyorRate(s,line.id)]
    s.time=belt.buildUntil+.01
    finishWork(s)
    ;[conveyorLine(plan.draft,draftBelt),...installing,conveyorRate(s),conveyorRate(s,line.id)]
  `,['i18n','workshop-goals'])
  assert.deepEqual([...results],[1,1,1,1,1.3])
})

test('a conveyor follows its packing table when the same equipment is recommissioned',()=>{
  const results=model(workshop+`
    const drive=lineMachine(s,line.id)
    const site=remedySite(s,'conveyor',line.id,equipmentPoint(bench)).cells[0]
    const belt=installBuilding(s,site)
    const installed=[belt.beltBench===bench.assetId,conveyorRate(s,line.id)]
    retireLine(s,line.id)
    const separated=[conveyorLine(s,belt),conveyorRate(s)]
    if(!commission(s,drive,bench,1)) throw Error('Could not reconnect identical station and bench')
    const id=s.lines[0].id,copy=deserialize(serialize(s))
    ;[...installed,...separated,id!==line.id,conveyorRate(s,id),conveyorRate(copy,id)]
  `,['i18n','workshop-goals'])
  assert.deepEqual([...results],[true,1.3,undefined,1,true,1.3,1.3])
})

test('only the conveyor serving the packing buffer with parts plays the roller sound',()=>{
  const results=model(workshop+`
    const site=remedySite(s,'conveyor',line.id,equipmentPoint(bench)).cells[0]
    const side=installBuilding(s,site)
    const main=installBuilding(s,remedySite(s,'conveyor',0,[9,7]).cells[0])
    const loops=[]
    globalThis.sustain=(o,name)=>{if(name==='rollers') loops.push(o===side?line.id:o===main?0:-1)}
    globalThis.impact=()=>{}
    globalThis.soundScene={phases:new WeakMap()}
    function hear(waiting,packed){
      s.waiting=waiting
      s.packSpeed=1
      line.packed=packed
      workshopSounds(s)
      return loops.splice(0).sort()
    }
    ;[hear(1,0),hear(0,1),hear(1,1),hear(0,0)]
  `,['i18n','workshop-goals','soundscape'])
  assert.deepEqual(Array.from(results,items=>[...items]),[[0],[1],[0,1],[]])
})
