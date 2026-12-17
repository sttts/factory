const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('a disconnected route reuses the installed bends even when a new route would be shorter',()=>{
  const results=model(`
    const s=startShift()
    const fan=footprint('fan',3,2,0),stack=footprint('stack',3,-1,0)
    const sections=[[2,2],[2,1],[2,0],[2,-1]].map(([x,y])=>({...footprint('duct',x,y,0),raised:true}))
    s.objects.push(fan,stack,...sections)
    const direct=pipeRoute(s,fan,stack),intact=traceExhaust(s,fan)
    s.objects.splice(3,1)
    s.revision++
    const before=serialize(s)
    const same=[s.presses[0],fan,stack,sections[3]].every(target=>{
      const q=traceExhaust(s,target)
      return q.cost===6&&q.items.length===1&&q.items[0].x===2&&q.items[0].y===1&&
        q.source===s.presses[0]&&q.fan===fan&&q.stack===stack
    })
    ;[direct.length,intact.path.length,intact.cost,same,before===serialize(s)]
  `)
  assert.deepEqual([...results],[4,6,0,true,true])
})

// Switch the whole job. A can label on a different product is an invalid signed order.
const exhaustSource=`
  const s=startShift()
  s.money=900
  s.skills.push(2)
  s.product=2
  s.job=labelOrder(s,{...s.contracts[s.product],since:s.time})
`

test('an unventilated source receives an editable legal quote and stays flagged until handover',()=>{
  const results=model(`
    ${exhaustSource}
    s.fumes=26
    const q=traceExhaust(s,s.presses[0])
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'pair',quote:q})
    const review=reviewRemodel(plan)
    const quiet=s.objects.length===0&&s.money===900
    const placed=orderRemodel(s,plan)
    const work=deserialize(serialize(s))
    const pending=!!problems(work).Umweltamt
    work.time=work.remodel.until
    finishWork(work)
    const ready=traceExhaust(work,work.presses[0])
    ;[quiet,!q.issue,!review.issue,placed,pending,work.money===900-q.cost,
      fanDistance(ready.fan,ready.source)<=fanReach,!hallTile(work,ready.stack.x,ready.stack.y),
      ready.cost,!problems(work).Umweltamt]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,true,true,0,true])
})

test('a fan in another room does not clear an unserved source during a fumes stoppage',()=>{
  const results=model(`
    ${exhaustSource}
    s.fumes=95
    s.presses[0].state='Abgase'
    s.objects.push(footprint('fan',12,8,0),footprint('stack',13,8,0))
    const q=traceExhaust(s,s.presses[0])
    ;[!!problems(s).Umweltamt,stationData(s,s.presses[0]).cause,q.items.includes(q.fan)]
  `)
  assert.deepEqual([...results],[true,'exhaust',true])
})

test('all founding layouts quote a continuous route and a separate, optional site filter',()=>{
  const results=model(`
    foundingLayouts.map((_,i)=>{
      ${exhaustSource}
      arrangeWorkshop(s,i)
      s.month=releaseMonth(2000)
      s.time=s.month*MONTH
      s.presses[0].state='Abgase'
      s.fumes=95
      recordWaste(s,2,12)
      const before=serialize(s)
      const q=traceExhaust(s)
      const full=q.withFilter
      if(!full||q.issue||s.objects.includes(full.filter)||q.cost+devices.filter[1]!==full.cost) throw Error('filter quote '+i)
      if(!wallCrossings(s,q.path).length||q.path.some((o,j)=>!owned(s,o.x,o.y)||onMap(s.fittings[0],o.x,o.y)||
        j&&Math.abs(q.path[j-1].x-o.x)+Math.abs(q.path[j-1].y-o.y)!==1)) throw Error('broken route '+i)
      const plan=newRemodel(s)
      editRemodel(plan,{kind:'pair',quote:full})
      const review=reviewRemodel(plan)
      if(review.issue||review.duration!==full.duration||review.cost!==full.cost||before!==serialize(s)) throw Error('review '+i)
      if(!orderRemodel(s,plan)||orderRemodel(s,plan)||s.money!==900-full.cost) throw Error('duplicate sale')
      recordWaste(s,2,2)
      if(s.water.current.filtered||liveExhaust(s).fans.length) throw Error('premature handover')
      s.time=s.remodel.until
      finishWork(s)
      recordWaste(s,2,5)
      return !liveExhaust(s).leaks.length&&s.water.current.filtered===5&&!traceExhaust(s).withFilter
    })
  `)
  assert.deepEqual([...results],[true,true,true])
})

test('a joint can be dragged around a tile and a pickup must still reach the selected press at order time',()=>{
  const results=model(`
    ${exhaustSource}
    const q=traceExhaust(s,s.presses[0]),plan=newRemodel(s)
    editRemodel(plan,{kind:'pair',quote:q})
    const move=(type,x,y)=>editRemodel(plan,{kind:'move',target:plan.draft.objects.find(o=>o.type===type),x,y,rot:0})
    const blocked=move('duct',7,2)
    if(move('duct',0,1)) throw Error('failed to divert')
    const diversion=reviewRemodel(plan)
    const routed=diversion.added.filter(o=>o.raised).map(o=>cell(o.x,o.y))
    if(diversion.issue||routed.includes(cell(0,2))||!routed.includes(cell(0,1))) throw Error('bad detour')
    undoRemodel(plan)
    move('fan',2,9)
    const invalid=reviewRemodel(plan)
    if(!invalid.issue.includes('Reichweite')||orderRemodel(s,plan)) throw Error('wrong pickup '+invalid.issue)
    undoRemodel(plan)
    s.money=q.cost-1
    if(orderRemodel(s,plan)) throw Error('stale budget')
    s.money=900
    s.revision++
    if(orderRemodel(s,plan)) throw Error('stale plan')
    ;[blocked,diversion.cost-q.cost,s.money,s.objects.length]
  `)
  assert.deepEqual([...results],['Feld belegt',12,900,0])
})

test('an occupied extractor cannot be promised twice and a full hall names the constraint',()=>{
  const result=model(`
    ${exhaustSource}
    s.presses[0].state='Läuft'
    const fan=placeOrder(s,'fan',[[1,2,0],[-1,2,0]])
    s.time=12
    finishWork(s)
    const next=traceExhaust(s,s.presses[1])
    if(next.issue||next.fan===fan||!next.items.includes(next.fan)||next.items.includes(next.stack)) throw Error('wrong reuse')
    for(let x=0;x<13;x++) for(let y=0;y<10;y++) s.objects.push(footprint('path',x,y,0))
    s.revision++
    traceExhaust(s,s.presses[1]).issue
  `)
  assert.match(result,/Kein freier Platz/)
})

test('a month-end while installers are still on site does not credit a working extractor',()=>{
  const fumes=model(`
    ${exhaustSource}
    s.presses[0].state='Läuft'
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'pair',quote:traceExhaust(s,s.presses[0])})
    if(!orderRemodel(s,plan)) throw Error('refit')
    factoryMonth(s)
    const pending=s.fumes
    s.time=s.remodel.until
    finishWork(s)
    factoryMonth(s)
    ;[pending,s.fumes]
  `)
  assert.deepEqual([...fumes],[23,0])
})

test('shipyard ventilation leaves a forklift route in both directions at the east gate',()=>{
  const results=model(`
    const s=automatedShift(null,1,35)
    arrangeWorkshop(s,1)
    s.month=releaseMonth(2030)
    s.time=s.month*MONTH
    s.skills=products.map((_,i)=>i)
    s.money=10000
    buildDoor(s,6)
    s.autoOrder=false
    s.job=s.purchase=null
    const p=finishPlan(s,44)
    if(!orderRemodel(s,p.plan)) throw Error('Shipyard build failed')
    for(let i=0;i<1000&&s.remodel;i++) tick(s,.1)
    selectOrder(s,marketLot(s,44))
    const source=activeFinisher(s)

    // This chimney clears the ramp and the turning bay but leaves no room around the fan.
    const blocked=ventProposal(s,source,footprint('fan',5,9,0),[footprint('stack',7,10,0)])
    const q=traceExhaust(s,source)
    const plan=newRemodel(s)
    const issue=editRemodel(plan,{kind:'pair',quote:q})
    if(issue||!orderRemodel(s,plan)) throw Error(issue||reviewRemodel(plan).issue)
    for(let i=0;i<2000&&s.job;i++) tick(s,.25)
    ;[blocked.issue,liftLaneOpen(s),s.delivered,s.lastBill?.product]
  `)
  assert.deepEqual([...results],['Staplerweg freihalten',true,24,44])
})
