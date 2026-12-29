const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('a retired packing experiment is dropped without losing the order or an earned certificate',()=>{
  const results=model(`
    const s=startShift()
    careerFirst(s,'chapter1')
    careerFirst(s,'chapter2')
    const lot=s.job.lotId
    s.packingTrial={lotId:lot,time:s.time,stage:'cart'}
    s.ambition='buffer'
    s.guideTarget={key:'buffer',condition:'buffer',unit:'result',product:s.product,chosen:s.time}
    const current=deserialize(serialize(s))
    const key=currentGoalKey(current)
    chooseAmbition(current,'buffer')
    const evidence={product:s.product,lotId:lot,stage:'cart',fromTarget:4,toTarget:6,beforeWait:18,afterWait:6}
    noteAchievement(s,'buffer',evidence)
    const old=deserialize(serialize(s))
    const again=deserialize(serialize(old))
    ;[!current.packingTrial,!careerDone(current,'buffer'),key!=='buffer',key===currentGoalKey(current),
      current.job.lotId===lot,!careerOptions(current).has('buffer'),!learningGoals.has('buffer'),
      !old.packingTrial,old.achievements.buffer.beforeWait,again.achievements.buffer.afterWait,
      !again.localPress?.pending.some(e=>e.kind==='buffer'),chapters[2].goals.length]
  `,['career-ui'])
  assert.deepEqual([...results],[true,true,true,true,true,true,true,true,18,6,true,4])
})

test('changing the real protection setting compares equal periods and survives reload without an award',()=>{
  const results=model(`
    let s=automatedShift(undefined,1,112350)
    legacyPickup(s)
    arrangeWorkshop(s,0)
    s.productionMode='rope'
    s.paceStation='cart'
    s.reserveSize='small'
    const run=n=>{for(let i=0;i<n;i++) tick(s,step/secondsPerDay)}
    run(7200)
    const side={}
    setProductionReserve(s,side,'normal')
    changeControl(s,null,'buffer','normal')
    const stamp=s.controlChange.time
    run(1800)
    s=deserialize(serialize(s))
    changeControl(s,null,'buffer','normal')
    const partial=controlComparison(s)
    run(1800)
    s=deserialize(serialize(s))
    const {before,after}=controlComparison(s)
    ;[side.reserveSize,s.controlChange.time===stamp,partial.before.days,partial.after.days,before.days,after.days,
      before.tableWait>after.tableWait,after.tableWork>before.tableWork,after.packed>before.packed,
      !careerDone(s,'buffer'),!s.packingTrial]
  `)
  assert.deepEqual([...results],['normal',true,15,15,30,30,true,true,true,true,true])
})

test('a shared rack counts once, without mistaking missing observations or time away for more work',()=>{
  const results=model(`
    const s=startShift(),prefix=meterLine(s.job)
    s.time=30
    changeControl(s,null,'loads','half')
    for(let i=1;i<=120;i++){
      s.time=i/secondsPerDay
      const v=meterDay(s,i)
      v.observed=v[prefix+'ticks']=v[prefix+'table']=1
      if(i<=60) v[prefix+'tableWait']=v[prefix+'b1:empty']=v[prefix+'b2:empty']=1
      if(i===60||i===61) v[prefix+'pack']=1
    }
    const a=controlComparison(s)
    delete s.lineMeters.days[80].values.observed
    const broken=controlComparison(s)
    delete s.lineMeters.days[30].values[prefix+'table']
    const older=controlComparison(s)
    s.product=1
    ;[a.before.tableWait,a.after.tableWait,a.after.tableWork,a.before.packed,a.after.packed,
      broken.after.days,older.before.tableWait,!controlComparison(s)]
  `)
  assert.deepEqual([...results],[30,0,0,1,1,29.5,null,true])
})

test('an empty table alone cannot justify a buffer, a missed recoverable slot can',()=>{
  const results=model(`
    const s=startShift()
    s.time=15
    const w=employee(s,3)
    w.agent={activity:'pack',x:3,y:7,targetX:3,targetY:7}
    s.collection='full'
    s.productionMode='rope'
    s.paceStation=s.drum='cart'
    s.reserveSize='small'
    s.feeder.qty=12
    for(const o of s.presses) o.state='Wartet auf Freigabe'
    const key=meterLine(s.job)
    const v=meterDay(s,30)
    v.observed=v[key+'ticks']=v[key+'tableWait']=1
    const flags=[!packingOpportunity(s)]
    const plan=releaseSchedule(s)
    s.firstBeat=s.time+plan.travel+1.5
    observePackingSlot(s,key,v,true,0)
    for(let d=31;d<=35;d++){
      s.time=d/secondsPerDay
      const row=meterDay(s,d)
      row.observed=row[key+'ticks']=1
      if(d>31) for(const o of s.presses) o.state='Läuft'
      if(d===35) for(const o of s.presses) o.buffer=o.made=6
      observePackingSlot(s,key,row,true,cartBatch(s))
    }
    for(const o of s.presses) o.buffer=0
    flags.push(packingOpportunity(s)?.protection===1)
    s.cart.stopped=true
    flags.push(!packingOpportunity(s))
    s.cart.stopped=false
    s.feeder.qty=0
    flags.push(!packingOpportunity(s))
    s.feeder.qty=12
    changeControl(s,null,'buffer','large')
    flags.push(!packingOpportunity(s))
    flags
  `)
  assert.deepEqual([...results],[true,true,true,true,true])
})

test('a pickup delay must still be happening at a staffed packing table',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.time=40
    s.collection='full'
    s.job.qty=120
    for(const o of s.presses) o.made=o.buffer=5
    const key=meterLine(s.job),now=problemSecond(s.time)
    for(let i=now-20;i<=now;i++){
      const row=meterDay(s,i)
      row.observed=row[key+'ticks']=1
      if(i<=now-15) row[key+'cart:rule']=1
    }
    const w=employee(s,3)
    w.agent={activity:'pack',x:3,y:7,targetX:3,targetY:7}
    const old=packingOpportunity(s)
    for(const {values:v} of s.lineMeters.days.slice(-2)) v[key+'cart:rule']=1
    const live=packingOpportunity(s)
    w.breakEnd=s.time+2
    w.agent.activity='smoke'
    ;[!old,live.wait,live.load.ready,live.load.minimum,!packingOpportunity(s)]
  `)
  assert.deepEqual([...results],[true,2,5,6,true])
})

test('all seven languages explain the production ideas, evidence and destinations',()=>{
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
