'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('reloading a quiet workshop between readings never samples the same second twice',()=>{
  const flags=model(`
    const s=startShift()
    s.job=null
    observeProblems(s)
    const next=deserialize(serialize(s))
    observeProblems(next)
    const count=next.floorLog.count
    next.time+=1/secondsPerDay
    observeProblems(next)
    ;[!s.problemHistory,count,next.floorLog.count]
  `)
  assert.deepEqual([...flags],[true,1,2])
})

test('a cleared trolley bottleneck still explains a blocked riveter and idle packers after reload',()=>{
  const flags=model(`
    const s=startShift(undefined,1,22)
    arrangeWorkshop(s,2)
    for(let i=0;i<60*109;i++) tick(s,step/secondsPerDay)
    const [row]=floorReview(s)
    const history=JSON.stringify(floorReview(s))
    const resumed=deserialize(serialize(s))
    const result=[!productionDiagnosis(s).primary,row.scene.id,floorReview(s,s.presses[1])[0].role,
      ...mainTables(s).map(o=>floorReview(s,o)[0].role),history===JSON.stringify(floorReview(resumed)),
      row.days.length,row.time>0&&row.time===row.days.reduce((a,b)=>a+b)]
    s.problemHistory.scenes[0].places[0][2]='broken'
    result.push(!deserialize(serialize(s)).problemHistory?.scenes)
    result
  `)
  assert.deepEqual([...flags],[true,'cart','back','waiting','waiting',true,30,true,true])
})

test('normal handovers are ignored, sustained downstream pacing expires after the rolling month',()=>{
  const flags=model(`
    const s=startShift(undefined,1,22)
    arrangeWorkshop(s,2)
    s.presses[0].state='Ausgabe voll'
    s.presses[1].state='Läuft'
    const h=s.problemHistory={tick:0,since:0,rows:[]}
    for(h.tick=0;h.tick<5;h.tick++) observeSerialLine(s,h)
    const brief=floorReview(s).length
    observeSerialLine(s,h)
    const [cause]=floorReview(s)
    const [upstream]=floorReview(s,s.presses[0])
    h.tick+=reviewSeconds
    ;[brief,cause?.scene.id,cause?.scene.cause,upstream?.role,floorReview(s).length]
  `)
  assert.deepEqual([...flags],[0,'press:1','pace','back',0])
})

test('Hilde reads the current constraint first, keeps each lesson once and never takes the chair',()=>{
  const flags=model(`
    const s=startShift({companyName:'Froschwerke',directorName:'Greta Dorn'},1,22)
    arrangeWorkshop(s,2)
    for(let i=0;i<60*109;i++) tick(s,step/secondsPerDay)
    const original=serialize(s)
    const company=s.identity.directorName
    readNextPage(s)
    const next=deserialize(serialize(s))
    for(let i=0;i<18;i++) readNextPage(next)
    const notes=next.hilde.reading
    const saved=deserialize(serialize(next))
    const result=[notes[0].key,notes.length,new Set(notes.map(n=>n.key)).size,JSON.stringify(saved.hilde.reading)===JSON.stringify(notes),
      next.identity.directorName===company,!next.lost,s.money===next.money,s.seed===next.seed]
    next.hilde.reading.push({key:'unknown',month:0})
    result.push(!deserialize(serialize(next)).hilde.reading,!deserialize(original).hilde?.reading)
    result
  `)
  assert.deepEqual([...flags],['cart',12,12,true,true,true,true,true,true,true])
})

test('auto pace follows sustained delays of this main product, then releases obsolete evidence',()=>{
  const flags=model(`
    const s=startShift(undefined,1,22)
    cornerDetour(s)
    for(let i=0;i<60*109;i++) tick(s,step/secondsPerDay)
    const result=[paceSetter(s)]
    s.constraint='lift'
    result.push(paceSetter(s))
    s.paceStation='pack'
    const next=deserialize(serialize(s))
    result.push(paceSetter(next))
    delete next.paceStation
    result.push(paceSetter(next))
    next.product=0
    result.push(paceSetter(next))
    next.product=1
    next.problemHistory.tick+=reviewSeconds
    result.push(paceSetter(next))
    const sample=(id,cause,start,end)=>({id,cause,start,end,product:1})
    next.problemHistory={tick:59,scenes:[sample('press:0','repair',0,40),sample('line:1:bench','busy',0,50),
      sample('cart','busy',45,52),sample('pack','busy',50,55),sample('pack','overload',51,56),sample('lift','out',55,59)]}
    result.push(paceSetter(next))
    next.problemHistory={tick:59,scenes:[sample('pack','busy',55,59)]}
    result.push(paceSetter(next))
    result
  `)
  assert.deepEqual([...flags],['cart','cart','pack','cart','lift','lift','cart','lift'])
})

test('use the last legal loading day, show uncertainty and refuse unknown promises',()=>{
  const flags=model(`
    const s=startShift(null,1,22)
    const o=s.job
    const end=(o.due+1)*MONTH
    const loads=[end-1.5,end-.01,end,end+1.5]
    const deadlines=loads.map(load=>deliveryRace(s,o,{load}))
    const risk=deliveryRace(s,o,{load:end-2,range:[end-3,end]})
    const unknown=deliveryRace(s,o,{issue:'Fahrer fehlt',load:null})
    const skip=deliveryRace(s,{...o,spot:true},{load:end})
    const before=serialize(s)
    const plan=orderPlan(s,o)
    const first=deliveryRace(s,o,plan)
    const cargo={id:19,product:s.product,remaining:0}
    const unchanged=serialize(s)===before
    s.freight=[{line:8,elapsed:5},{line:19,elapsed:0}]
    const side=sideLoadPlan(s,cargo)
    ;[...deadlines.map(d=>d.gap),...deadlines.map((d,i)=>(d.gap<0)===settlement(s,o,loads[i]).late),
      risk.risk,unknown.risk,unknown.gap,skip===undefined,first.load===Math.floor(plan.load),unchanged,side.load===s.time+13/secondsPerDay]
  `)
  assert.deepEqual([...flags],[1,0,-1,-2,true,true,true,true,'tight','unknown',null,true,true,true,true])
})

test('the line can be limited by a moving truck, while the actual input buffer varies',()=>{
  const flags=model(`
    const s=startShift(null,1,22)
    cornerDetour(s)
    for(let i=0;i<60*109;i++) tick(s,step/secondsPerDay)
    const b=observedStock(s,'cart',s.product)
    const log=s.floorLog
    const activity=log.machines[shiftKey(s,s.cart)]
    const next=deserialize(serialize(s))
    const result=[b.samples.length,b.min<=b.mean&&b.mean<=b.max,b.samples.at(-1)===cartStock(s),
      !!monthlyRestriction(s),activity.split('w').length>50,observedStock(s,'cart',0)===undefined,
      JSON.stringify(next.floorLog)===JSON.stringify(log),log.rates[0].points.length]
    log.buffers.cart.samples=[-1]
    result.push(!deserialize(serialize(s)).floorLog?.buffers)
    delete s.floorLog
    const legacy=deserialize(serialize(s))
    result.push(!legacy.floorLog)
    for(let i=0;i<135;i++) tick(legacy,step/secondsPerDay)
    result.push(legacy.floorLog.count>0&&legacy.floorLog.count<4)
    result
  `)
  assert.deepEqual([...flags],[60,true,true,true,true,true,true,60,true,true,true])
})

test('a small feeder and all other pacing choices survive a reload and ship the whole odd lot',()=>{
  const lots=model(`
    ['rope','jit'].flatMap(mode=>stageKeys.flatMap(stage=>['small','normal','large'].map(size=>{
      let s=startShift(null,1,22)
      arrangeWorkshop(s,2)
      s.autoOrder=false
      s.money=1000
      if(mode==='jit') s.network.upgrades.push(jitTech)
      s.productionMode=mode
      s.paceStation=stage
      s.reserveSize=size
      const {options,goal}=reserveOptions(s)
      if(options.filter(([n])=>n===goal).length!==1||goal>bufferLimit(s,stage)) throw Error('unrepresented target')
      s.job.qty=47
      for(let j=0;j<3200&&!s.deliveries;j++) {
        tick(s,.2,false)
        if(j===170) s=deserialize(serialize(s))
      }
      if(!s.deliveries||s.paceStation!==stage||s.reserveSize!==size||
        s.presses.some(p=>p.buffer||p.made!==47)) throw Error(stage+' '+size)
      return s.delivered
    })))
  `)
  assert.deepEqual([...lots],Array(24).fill(47))
})

test('parallel lines hold individual settings and finish independent orders after reload',()=>{
  const flags=model(`
  let s=startShift(null,0,1)
  arrangeWorkshop(s,0)
  s.money=2000
  s.autoOrder=false
  s.network.buyParts=false
  for(let n=0;n<2;n++) {
    selectOrder(s,{...s.contracts[0],routeLine:0})
    hireLineCrew(s)
    const q=parallelPlan(s)
    if(q.issue||!orderRemodel(s,q.plan)) throw Error('purchase')
    const l=s.lines[n]
    selectOrder(s,{...marketLot(s,0),routeLine:l.id})
    l.releaseMode=n?'push':'rope'
    l.reserveSize=n?'normal':'small'
    for(let i=0;i<500&&(s.remodel||!s.month);i++) tick(s,.2,false)
  }
  s=deserialize(serialize(s))
  const loads=new Set()
  for(let i=0;i<1800&&(loads.size<2||s.freight?.length);i++) {
    tick(s,.2,false)
    for(const cargo of s.freight||[]) if(cargo.product===0&&cargo.spot&&cargo.qty===24) loads.add(cargo.line)
  }
  ;[s.lines[0].releaseMode,s.lines[0].reserveSize,s.lines[1].releaseMode,s.lines[1].reserveSize,loads.size,s.totalSales,!s.productionMode]
  `)
  assert.deepEqual([...flags],['rope','small','push','normal',2,48,true])
})

test('a ninety-day trial keeps a distinct first month, Christmas cutoff and due date',()=>{
  const flags=model(`
    const s=startShift(undefined,1,22)
    cornerDetour(s)
    for(let i=0;i<60*109;i++) tick(s,step/secondsPerDay)
    s.network.upgrades.push(14)
    const p=newRemodel(s)
    editRemodel(p,{kind:'door',y:6})
    p.result=reviewRemodel(p)
    const before=serialize(s)
    const trial=planTrial(p)
    let output
    do output=trial.next();while(!output.done)
    const {months,month,holiday,results}=output.value
    const untouched=before===serialize(s)
    const comparisons=[months===3,untouched,month.some((m,k)=>m.delivered!==results[k].delivered),
      holiday.every(h=>!h.earned),month.every(m=>m.race.due===(s.job.due+1)*MONTH-1)]
    for(const [k,copy] of trialCopies(p).entries()) {
      const start=trialMetrics(copy)
      for(let i=0;i<MONTH*secondsPerDay/step;i++) tick(copy,step/secondsPerDay)
      const m=trialDelta(copy,start,1)
      comparisons.push(m.delivered===month[k].delivered,m.profit===month[k].profit,
        month[k].race.load===Math.floor(orderPlan(copy,copy.job).load))
    }
    comparisons
  `)
  assert.deepEqual([...flags],Array(14).fill(true))
})

test('each die has a separate history and only paired halves reach the cart after a reload',()=>{
  const counts=model(`
    const s=startShift()
    for(let i=0;i<reviewSeconds+3;i++) {
      s.presses[0].buffer=5
      s.presses[1].buffer=2
      s.packed=8
      s.atLift=3
      s.toLift=1
      logFloorWork(s,i)
    }
    const next=deserialize(serialize(s))
    const sample=(o,i)=>{
      const p=stationBins(next,o)[i]
      const b=observedStock(next,p.id,p.product)
      return [b.samples.length,b.samples.at(-1)]
    }
    ;[...sample(next.presses[0],1),...sample(next.presses[1],1),...sample(next.cart,0),
      ...sample(next.fittings[1],1),next.floorLog.buffers.lift.samples.at(-1)]
  `)
  assert.deepEqual([...counts],[60,5,60,2,60,2,60,4,4])
})

test('only delivered inputs count, serial ports agree and old saves start new histories without guessing',()=>{
  const flags=model(`
    const s=startShift(null,1)
    const [stamp,join]=s.objects
    s.presses[0].buffer=4
    s.network.parts.stamp=9
    s.partLoads=[{type:'stamp',qty:5,carrying:3,to:-cell(join.x,join.y)}]
    logFloorWork(s,0)
    const [steel,housings]=stationBins(s,stamp)
    const [incoming]=stationBins(s,join)
    const serial=stationBins(s,s.presses[0])[1]
    const b=s.floorLog.buffers
    const values=[steel.name===products[1].material&&b[steel.id].samples[0]===0,b[housings.id].samples[0],b[incoming.id].samples[0],
      serial.id===stationBins(s,s.presses[1])[0].id,b[serial.id].samples.length]
    s.partLoads=[]
    s.floorLog.buffers=Object.fromEntries(stageKeys.map(k=>[k,b[k]]))
    const old=deserialize(serialize(s))
    values.push(!observedStock(old,serial.id,1))
    logFloorWork(old,1)
    values.push(observedStock(old,serial.id,1).samples.length,observedStock(old,'cart',1).samples.length)
    values
  `)
  assert.deepEqual([...flags],[true,4,2,true,1,true,1,2])
})

test('a staged substitute uses its own input history until the line switches back to raw stock',()=>{
  const counts=model(`
    const s=startShift()
    const line={id:1,product:10,parts:0}
    const machine={assetId:23}
    s.partLoads=[{to:1,type:'plane',qty:5,carrying:2}]
    const [kit]=stationBins(s,machine,line)
    s.partLoads=[{to:1,type:'blank',qty:4}]
    const [raw]=stationBins(s,machine,line)
    ;[kit.qty,raw.qty,kit.id!==raw.id,kit.name===departments.plane[3],raw.name===products[10].material]
  `)
  assert.deepEqual([...counts],[3,4,true,true,true])
})
