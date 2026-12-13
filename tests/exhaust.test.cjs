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
