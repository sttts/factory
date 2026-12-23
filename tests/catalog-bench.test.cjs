const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

function workshop(scenario) {
  return model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.skills.push(1,2)
    s.money=1300
    const press=installBuilding(s,footprint('press',8,-4,0))
    const metal=installBuilding(s,footprint('finish-metal',1,-4,0))
    ${scenario}
  `,['planner','planning'])
}

test('a catalogue bench uses the displayed machine while the palette still chooses freely',()=>{
  const result=workshop(`
    const before=serialize(s),cash=s.money
    floorPlan=newRemodel(s)
    beginProject('bench')
    const normal=project.connection.machine.assetId
    beginProject('bench',parallelEquipment(s,1))
    const chosen=project.connection.machine.assetId
    const quote=projectQuote(worksite(),'bench',[[2,-3,0]],project.connection)
    if(editRemodel(floorPlan,{kind:'pair',quote})||serialize(s)!==before) throw Error('preview')
    if(!orderRemodel(s,floorPlan)) throw Error('order')
    const copy=deserialize(serialize(s))
    ;[normal===press.assetId,chosen===metal.assetId,lineMachine(copy,1).assetId===metal.assetId,
      copy.lines[0].product,copy.job.product,cash-copy.money]
  `)
  assert.deepEqual([...result],[true,true,true,1,0,70])
})

test('a missing or reserved specialist never silently connects the bench to a free press',()=>{
  const cases=workshop(`
    const target=parallelEquipment(s,1)
    const result=[]
    const check=equipment=>{
      floorPlan=newRemodel(s)
      beginProject('bench',equipment)
      if(project) throw Error('unexpected connection or extra press')
      beginProject('bench')
      return project.connection.machine.assetId===press.assetId
    }
    for(const flags of [{health:0},{stopped:true},{buildUntil:1},{fitting:true}]) {
      s.objects[1]={...metal,...flags}
      result.push(check(parallelEquipment(s,1))&&check(target))
    }
    s.objects[1]=metal
    s.orderQueue.push({...s.contracts[1],product:1,routeLine:0})
    result.push(check(parallelEquipment(s,1))&&check(target))
    s.orderQueue=[]
    s.objects.pop()
    result.push(check(parallelEquipment(s,1))&&check(target))
    result
  `)
  assert.deepEqual([...cases],Array(6).fill(true))
})

test('a catalogue request does not preselect a recipe or override a queued order for that machine',()=>{
  const result=workshop(`
    floorPlan=newRemodel(s)
    const tools=parallelEquipment(s,2)
    beginProject('bench',tools)
    const first=project.connection.product
    s.orderQueue.push({...marketLot(s,2),qty:18})
    beginProject('bench',tools)
    const {machine,product,order}=project.connection
    s.objects.shift()
    floorPlan=newRemodel(s)
    beginProject('bench',parallelEquipment(s,2))
    ;[first,machine.assetId===press.assetId,product,order.qty,projectPins(),!project.connection]
  `)
  assert.deepEqual([...result],[0,true,2,18,2,true])
})

test('a draft follows the quoted machine through a move but never substitutes another of the same type',()=>{
  const result=workshop(`
    const equipment=parallelEquipment(s,1)
    floorPlan=newRemodel(s)
    if(editRemodel(floorPlan,{kind:'move',target:worksite().objects[1],x:2,y:-5})) throw Error('move')
    beginProject('bench',equipment)
    const moved=project.connection.machine
    if(editRemodel(floorPlan,{kind:'remove',target:moved})) throw Error('remove')
    if(editRemodel(floorPlan,{kind:'add',cells:[footprint(metal.type,metal.x,metal.y,0)]})) throw Error('replace')
    beginProject('bench',equipment)
    ;[moved.x,moved.y,moved.assetId===metal.assetId,!project]
  `)
  assert.deepEqual([...result],[2,-5,true,true])
})

test('a queued truck lot opens the quoted line once, both before and after reload',()=>{
  const rows=model(`
    const rows=[]
    for(const spot of [true,false]) {
      const base=startShift(null,0,112350)
      arrangeWorkshop(base,0)
      base.autoOrder=false
      base.autoBuy=true
      base.money=8000
      grantTechnology(base,productTech(1))
      const machine=installBuilding(base,footprint('finish-metal',1,-4,0))
      selectOrder(base,spot?marketLot(base,1):base.contracts[1])
      for(const s of [base,deserialize(serialize(base))]) {
        const saved=serialize(s),main=s.job.lotId,order=s.orderQueue[0]
        const equipment=parallelEquipment(s,1),budget=expansionBudget(s,1)
        floorPlan=newRemodel(s)
        beginProject('bench',equipment)
        const link=project?.connection
        if(!link||link.machine.assetId!==machine.assetId||link.order!==order) throw Error('catalogue lost the machine')
        const quote=projectQuote(worksite(),'bench',[[2,-3,0]],link)
        if(editRemodel(floorPlan,{kind:'pair',quote})||saved!==serialize(s)) throw Error('preview')
        if(!orderRemodel(s,floorPlan)) throw Error('assembly')
        const line=s.lines[0]
        for(let i=0;i<2400&&!line.remaining;i++) tick(s,step/secondsPerDay,true)
        if(line.lotId!==order.lotId||s.orderQueue.length||s.job.lotId!==main) throw Error('wrong dispatch')
        if(budget.lot!==order||budget.plan.track!==line.id||budget.lot.qty!==line.qty) throw Error('wrong first lot')
        rows.push([equipment.cost,budget.cost,budget.firstLot,budget.other,budget.committed,budget.required])
      }
    }
    rows
  `,['planner','planning'])
  const expected=[[70,70,51.60,1.15,3,625.75],[70,70,127,5.88,3,705.88]]
  assert.deepEqual(Array.from(rows,r=>[...r]),expected.flatMap(row=>[row,row]))
})
