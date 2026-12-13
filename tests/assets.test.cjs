const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Genuine v4 snapshots from b447f48 before any station changes, including outstanding obligations.
const fixtures=require('./fixtures/factory-4.json')

test('each founding machine keeps its deed, value and location across assignments and resumes',()=>{
  const results=model(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      let checks=0
      for(const layout of [0,1,2]) {
        const s=startShift(null,id)
        arrangeWorkshop(s,layout)
        const register=s=>[...s.presses,...s.objects].map(o=>[o.assetId,o.kind||o.type,o.name,o.operation,o.x,o.y,o.age,o.health,o.cost,o.access])
        const before=JSON.stringify(register(s))
        s.skills=products.map((_,i)=>i)
        s.job=null
        const resumed=deserialize(serialize(s))
        for(const target of products.keys()) {
          resumed.job=null
          startJob(resumed,marketLot(resumed,target))
          const reloaded=deserialize(serialize(resumed))
          if(resumed.product!==target||reloaded.product!==target||
             [resumed,reloaded].some(state=>JSON.stringify(register(state))!==before)) throw Error([id,layout,target])
          checks++
        }
      }
      return checks
    })
  `)
  assert.deepEqual([...results],[186,186,186,186])
})

test('old saves keep staff, paid shipments, standing terms, research, negotiations and construction',()=>{
  for(const [name,save] of Object.entries(fixtures)) {
    const text=model(`serialize(deserialize(${JSON.stringify(JSON.stringify(save))}))`)
    const copy=JSON.parse(text)
    assert.equal(copy.version,5)
    assert.equal(model(`serialize(deserialize(${JSON.stringify(text)}))`),text,name)
    const s=copy.state,original=save.state
    for(const key of ['money','assetValue','purchase','accounts','stock','workers','lines','union','research',
      'cart','packed','packing','waiting','lift','partLoads','feeder','remodel']) {
      assert.deepEqual(s[key],original[key],name+' '+key)
    }
    for(const key of ['trips','clients']) assert.deepEqual(s.network[key],original.network[key],key)
    for(const [i,p] of s.presses.entries()) {
      assert.equal(p.assetId,i+1)
      for(const key of ['health','x','y','removed','buildUntil','access']) assert.deepEqual(p[key],original.presses[i][key])
    }
    if(name==='removed') assert.ok(s.presses[0].removed&&s.presses[1].buildUntil>0)
    if(name==='standing') assert.ok(s.job.standing&&s.network.trips.length&&s.lines.length&&s.research&&s.union)
    if(name==='textile') assert.ok(s.remodel&&s.presses[0].x===1)
    if(name==='sawmill') assert.deepEqual(s.presses.map(p=>p.name),['Besäumsäge','Bündelstation'])
  }
})

test('moving an asset preserves service history, replacing it issues another serial and charges its own price',()=>{
  const flags=model(`
    const s=startShift(null,9)
    s.money=1000
    const a=s.presses[0]
    const first=a.assetId
    service(s,a)
    runPress(s,a,12)
    arrangeWorkshop(s,0)
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.presses[0],x:2,y:-4,rot:0})
    if(!orderRemodel(s,plan))throw Error(reviewRemodel(plan).issue)
    const copy=deserialize(serialize(s))
    const b=copy.presses[0]
    const retained=b.assetId===first&&b.serviceCount===1&&b.health===100&&b.x===2
    copy.time=copy.remodel.until
    finishWork(copy)
    tradePress(copy,b)
    const sold=deserialize(serialize(copy)),replacement=sold.presses[0]
    const price=sold.money
    tradePress(sold,replacement)
    const commissioned=deserialize(serialize(sold))
    ;[retained,b.removed,commissioned.retiredEquipment[0].assetId===first,price-sold.money===105,
      replacement.assetId!==first,!replacement.serviceCount,replacement.kind==='trim',!replacement.removed]
  `)
  assert.deepEqual([...flags],Array(8).fill(true))
})

test('missing and duplicate machine serials or a changed founding type cannot enter the live session',()=>{
  for(const edit of ['delete s.presses[0].assetId','s.objects[0].assetId=s.presses[1].assetId',
    's.presses[1].assetId=9999','s.presses[1].kind="dieBase"']) {
    assert.throws(()=>model(`const s=startShift(null,9);${edit};deserialize(serialize(s))`),/Dateiformat/)
  }
})
