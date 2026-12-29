const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('a larger parts buffer counts only after comparable work on the same real order, including a reload',()=>{
  const results=model(`
    let s=automatedShift(undefined,1,112350)
    legacyPickup(s)
    arrangeWorkshop(s,0)
    s.productionMode='rope'
    s.paceStation='cart'
    s.reserveSize='small'
    const run=n=>{for(let i=0;i<n;i++) tick(s,step/secondsPerDay)}
    const flags=[!packingBufferGoal(s)]
    run(7200)
    const before=packingMonth(s)
    flags.push(packingBufferGoal(s)?.key==='buffer',before.wait>0,before.wait<=reviewSeconds)
    const side={}
    setProductionReserve(s,side,'normal')
    setProductionReserve(s,null,'small')
    flags.push(side.reserveSize==='normal',!s.packingTrial)
    setProductionReserve(s,null,'normal')
    const stamp=s.packingTrial.time
    flags.push(s.packingTrial.beforeWait===before.wait,!careerDone(s,'buffer'))
    run(1800)
    s=deserialize(serialize(s))
    setProductionReserve(s,null,'large')
    flags.push(s.packingTrial.time===stamp,packingBufferGoal(s)?.key==='buffer')
    run(1799)
    flags.push(!careerDone(s,'buffer'))
    run(1)
    const after=packingMonth(s)
    s=deserialize(serialize(s))
    const e=s.achievements.buffer
    flags.push(!packingBufferGoal(s),!s.packingTrial,e.lotId===s.job.lotId,e.product===1,e.fromTarget===4,e.toTarget===6,
      e.beforeWait===before.wait,e.afterWait===after.wait,after.wait<before.wait,after.qty>before.qty)

    // The comparison remains earned even if the owner later reduces the buffer.
    setProductionReserve(s,null,'small')
    s=deserialize(serialize(s))
    chooseAmbition(s,'buffer')
    flags.push(lessonSatisfied(s,'buffer'),!packingBufferGoal(s),currentGoalKey(s)!=='buffer')
    flags
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

// Drive the same floor sampler as the normal clock, keeping one of the two tables unstaffed.
const sample=`
  const s=startShift()
  s.productionMode='rope'
  s.paceStation='cart'
  s.reserveSize='small'
  s.posts[4]=null
  const worker=employee(s,3)
  worker.agent={activity:'pack',x:7,y:6,targetX:7,targetY:6}
  logFloorWork(s,0)
  function period(wait,packed=8,off=0) {
    for(let i=0;i<reviewSeconds;i++) {
      s.time+=1/secondsPerDay
      s.presses[0].state='Wartet auf Freigabe'
      s.waiting=Number(i>=wait)
      if(i>=wait&&i<wait+packed) s.delivered++
      worker.onDuty=i>=off
      logFloorWork(s,problemSecond(s.time))
      if(s.packingTrial) finishPackingTrial(s)
    }
  }
  period(24)
`

test('only observed starvation with a usable higher main-line target suggests the optional lesson',()=>{
  const flags=model(sample+`
    const check=()=>!!packingBufferGoal(s)
    const flags=[check()]
    const log=s.floorLog
    s.productionMode='push'
    flags.push(!check())
    s.productionMode='rope'
    s.cart.stopped=true
    flags.push(!check())
    s.cart.stopped=false
    s.job.qty=10
    flags.push(!check())
    s.job.qty=120
    s.reserveSize='normal'
    period(18)
    period(18)
    flags.push(!check())
    s.reserveSize='small'
    period(0)
    flags.push(!check())
    period(24)
    flags.push(check())
    logFloorWork(s,problemSecond(s.time)+3)
    flags.push(!check())
    s.floorLog=log
    log.machines[shiftKey(s,s.presses[0])]='w'.repeat(reviewSeconds)
    s.time=MONTH
    flags.push(!check())
    flags
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('inactivity, fewer packs, unchanged waiting, an order switch and altered settings cannot earn proof',()=>{
  const flags=model(`
    const flags=[]
    for(const what of ['none','pause','slower','equal','other','revert','mode','gap','improved']) {
      ${sample}
      setProductionReserve(s,null,'normal')
      if(!s.packingTrial) throw Error(what)
      if(what==='other') s.job.lotId++
      if(what==='revert') setProductionReserve(s,null,'small')
      if(what==='mode') s.productionMode='push'
      if(what==='gap') s.time++
      period(what==='equal'||what==='pause'?24:10,what==='slower'?3:8,what==='none'?reviewSeconds:what==='pause'?10:0)
      flags.push(careerDone(s,'buffer')===(what==='improved'))
    }
    flags
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('an absent baseline and corrupted measurements do not fabricate credit on load',()=>{
  const flags=model(`
    const s=startShift()
    s.productionMode='rope'
    s.paceStation='cart'
    s.reserveSize='small'
    const legacy=deserialize(serialize(s))
    s.packingTrial={lotId:s.job.lotId,mode:'rope',stage:'cart',product:0,target:4,fromTarget:3,
      time:0,beforeWait:100,beforeQty:1,beforeWork:3}
    const broken=deserialize(serialize(s))
    ;[!packingBufferGoal(legacy),!broken.packingTrial,!careerDone(broken,'buffer')]
  `)
  assert.deepEqual([...flags],[true,true,true])
})

test('all seven languages explain the target, trial, outcome and shop-floor remarks',()=>{
  const counts=model(`
    compileMessages()
    Object.keys(languageNames).map(code=>{
      setLanguage(code)
      for(const [key] of messages) {
        const text=tr(key.replace('{0}',6))
        if(!text||text.includes('{0}')||key.includes('{0}')&&!text.includes('6')||
           code!=='de'&&text===key.replace('{0}',6)) throw Error(code+' · '+key)
      }
      return messages.size
    })
  `,['i18n','lang-packing-buffer'])
  assert.equal(counts.length,7)
  assert.ok(counts.every(n=>n>0))
})
