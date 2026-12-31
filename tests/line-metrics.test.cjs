const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const shippingRack=`
  const s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.skills.push(1)
  s.money=5000
  if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('build')
  s.waiting=5
  s.packed=18
  const points=stationPoints(s)
  for(const post of [3,4]) {
    const [x,y]=points[post]
    employee(s,post).agent={x,y,targetX:x,targetY:y,dx:0,dy:0,activity:'pack'}
  }
  const line=s.lines[0]
  function holdPallet() {
    line.remaining=0
    s.freight=[{line:line.id,product:1,lotId:72,qty:12,truckReady:0,hauled:0}]
    s.sideDispatch={lotId:72,n:6,stage:'forks'}
    s.lift.progress=.9
    s.lastShipment=s.time
  }
  function observe(tick) {
    s.time=tick/secondsPerDay
    observeProblems(s,true)
  }
`

test('one stalled handover holds a full packing rack and the lot on the forks, once per line',()=>{
  const result=model(shippingRack+`
    holdPallet()
    const read=()=>[null,s.lines[0]].map(l=>{
      const g=measuredLine(s,l)
      return [g.pace===g.ship,g.ship.impact,g.ship.loss?.time]
    })
    for(let i=1;i<=3;i++) observe(i)
    const before=read()
    const live=productionDiagnosis(s).ranked.some(r=>r.lines.has(line.id)&&r.reason===dispatchStops.truck.reason)
    observe(10)
    const returned=read()
    const cleared=!productionDiagnosis(s).ranked.some(r=>r.reason===dispatchStops.truck.reason)
    s.lineMeters=snapshotLineMeters(s.lineMeters)
    restoreLineMeters(s)
    s.freight=[]
    delete s.sideDispatch
    ;[before,returned,read(),live,cleared]
  `)
  for(const rows of result.slice(0,3)) for(const row of rows) assert.deepEqual([...row],[true,3,3])
  assert.deepEqual([...result.slice(3)],[true,true])
})

test('a missing collector and a blocked truck retain their own witnesses, even at the same dock',()=>{
  const result=model(shippingRack+`
    s.posts[6]=null
    s.workers=s.workers.filter(w=>w.serial!==6)
    for(let i=1;i<=5;i++) observe(i)
    const g=measuredLine(s,null)
    holdPallet()
    s.packed=2
    const causes=productionDiagnosis(s).causes
    ;[g.hand.impact,g.lift.impact,g.lift.loss?.time,causes.get('hand')?.kind,...causes.get('hand')?.lines||[],
      causes.get('ship')?.kind,...causes.get('ship')?.lines||[]]
  `)
  assert.deepEqual([...result],[5,0,undefined,'staff',0,'truck',1])
})

test('a loaded fork cannot retry a blocked path until the truck returns',()=>{
  const result=model(shippingRack+`
    Object.assign(s.lift,{load:6,progress:.9,blocked:true})
    s.lastShipment=0
    for(let d=1;d<=4;d++) observe(d)
    const before=measuredLine(s,null)
    const live=()=>productionDiagnosis(s).ranked.filter(r=>r.stage==='lift').map(r=>r.id)
    const waiting=live()
    observe(10)
    const after=measuredLine(s,null)
    ;[before.ship.impact,before.lift.impact,waiting.join(),after.ship.impact,after.lift.impact,live().join()]
  `)
  assert.deepEqual([...result],[4,0,'ship',4,1,'lift'])
})

test('a truck trip, a closed factory or stock absorbed by a buffer alone costs no dispatch time',()=>{
  const rows=model(`
    const s=startShift(null,0,112350),k=meterLine(s.job)
    const rack=k+meterStation(mainTables(s)[0])+':out'
    const v={observed:1,[k+'ticks']:1,[k+'boxes']:18,truckBusy:1}
    const sample=(i,stock)=>Object.assign(meterDay(s,i),v,stock)
    sample(1,{[k+'forks']:6})
    sample(2,{[rack]:1})
    sample(3,{[rack]:1,[k+'forks']:6,'dispatch:closed':1})
    sample(4,{[k+'release']:1,[k+'forks']:6,truckBusy:0})
    sample(5,{[k+'release']:1,[k+'stand']:6,'dispatch:lift':1})
    s.time=5/secondsPerDay
    const g=measuredLine(s,null)
    ;[g.ship,g.lift,g.hand].map(n=>[n.impact,n.loss?.scene.cause])
  `)
  assert.deepEqual(Array.from(rows,row=>[...row]),[[0,undefined],[1,'staff'],[1,'dispatch']])
})

test('old saves keep only confirmed final handovers and never count the next lot against the old product',()=>{
  const result=model(`
    const s=startShift(null,0,112350),lot=s.job,k=meterLine(lot)
    s.time=4
    s.delivered=lot.qty-6
    s.lift.load=6
    const h=meterLot(s,lot)
    h.units[lot.qty-1]={start:1,work:0,ride:0,pack:2.4}
    for(let d=1;d<=8;d++) Object.assign(meterDay(s,d),{observed:1,[k+'ticks']:1,[k+'forks']:6,truckBusy:1})
    restoreLineMeters(s)
    const old=measuredLine(s,null)
    s.product=1
    const other=measuredLine(s,null)
    ;[old.ship.impact,other.ship.impact]
  `)
  assert.deepEqual([...result],[4,0])
})

test('equal interruption time follows capacity per finished unit, independent of diagram order',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    const g=lineDiagram(s,null,90),[a,b]=g.cart.from
    a.capacity=60
    b.capacity=30
    const rows=[a,b].map(n=>({scene:{},intervals:[{start:1,end:3,
      scene:{id:n.focus,cause:'repair',product:g.product,places:[[n.focus,'cause',0,0]]}}]}))
    lineEvidence(s,g,rows)
    const first=g.pace
    g.nodes.reverse()
    lineEvidence(s,g,rows)
    ;[first===b,g.pace===b]
  `)
  assert.deepEqual([...result],[true,true])
})

test('each recipe retains its branches, every installed shop and exactly one dispatch node',()=>{
  const results=model(`
    const seen=new Set()
    for(const [id,recipe] of productionRecipes.entries()) {
      const s=startShift(undefined,0,112350)
      s.product=s.job.product=id
      if(!usesFoundingLine(s,id)) {
        const tool=commissionAsset(s,footprint(finishType(id),1,4,0))
        s.objects.push(tool)
        s.finishRun={...finishingRun(s),assetId:tool.assetId}
      }
      const chain=toolChains[id]
      for(const [i,type] of chain.entries()) {
        seen.add(type)
        s.objects.push(commissionAsset(s,footprint(type,i+1,1,0)))
      }
      s.revision++
      const before=serialize(s)
      const g=lineDiagram(s,null,90),all=new Set()
      lineEvidence(s,g,[])
      if(!g.nodes.includes(g.pace)||g.nodes.some(n=>n.hot)) throw Error('Pace '+id)
      function upstream(n) {
        if(all.has(n)) return
        all.add(n)
        n.from.forEach(upstream)
      }
      upstream(g.ship)
      if(all.size!==g.nodes.length||new Set(g.rows.flat()).size!==all.size||
         g.nodes.some(n=>!n.name)||g.days!==0||Number.isFinite(g.ship.output)||
         chain.some(type=>!g.nodes.some(n=>n.machine?.type===type))||
         g.ship.delivery!==recipe.delivery||serialize(s)!==before) throw Error('Route '+id)
      if(id===12) {
        const steel=g.nodes.find(n=>n.machine?.type==='steel')
        if(g.nodes.filter(n=>n.from.includes(steel)).length!==2) throw Error('Missing split')
      }
    }
    ;[seen.size,products.length]
  `)
  assert.deepEqual([...results],[31,62])
})

test('one finished pair, one shipment and one clock per unit through packing and reload',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    const lot=s.job.qty=24
    for(let i=0;i<1800&&!s.deliveries;i++) {
      tick(s,.1)
      if(i===210) s=deserialize(serialize(s))
    }
    for(let i=0;i<5;i++) tick(s,.1)
    const g=lineDiagram(s,null,90),t=meterTotals(s,90)
    ;[lot,s.deliveries,t['0:0:cart'],t['0:0:pack'],Math.round(t['0:0:b1']+t['0:0:b2']),
      g.finished,t['0:0:ship'],packedThroughput(s,null,90).units,Math.abs(g.ship.output-lot*30/g.days)<1e-8,g.work>0,g.ride>0,g.elapsed>=g.work+g.ride,
      g.nodes.filter(n=>s.presses.includes(n.machine)).length]
  `)
  const [qty]=result
  assert.deepEqual([...result],[qty,1,qty,qty,qty,qty,qty,qty,true,true,true,true,2])
})

test('finished pieces, observed idle days and the daily cutoff drive the rolling production average',()=>{
  const result=model(`
    let s=startShift()
    s.job=null
    const lot={line:0,product:s.product}
    let stamp=0
    function advance(to,units=0,shipment=0) {
      while(stamp<to) {
        s.time=++stamp/secondsPerDay
        if(stamp===to) {
          passUnits(s,lot,'pack',units)
          passUnits(s,lot,'ship',shipment)
        }
        sampleLineMeters(s,stamp)
      }
    }
    function measure(days=90,line=null) {
      const m=packedThroughput(s,line,days)
      return [m.units,m.days,m.monthly??null]
    }
    advance(24,18)
    const readings=[measure()]
    advance(60,12)
    readings.push(measure())
    advance(61,1,96)
    readings.push(measure())
    advance(62)
    readings.push(measure())
    advance(240)
    readings.push(measure(),measure(meterYear))
    s=deserialize(serialize(s))
    readings.push(measure(meterYear),measure(meterYear,{id:1,product:lot.product}))
    advance(743)
    readings.push(measure(meterYear))
    s.time+=.25
    passUnits(s,lot,'pack',4)
    s=deserialize(serialize(s))
    readings.push(measure(meterYear))
    advance(744)
    readings.push(measure(meterYear))
    readings
  `)
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[
    [18,12,null],[30,30,30],[30,30,30],[31,31,30],[1,90,1/3],[31,120,7.75],
    [31,120,7.75],[0,0,null],[31,360,31/12],[31,360,31/12],[17,360,17/12]
  ])
})

test('idle time, missing days, a product change and past samples survive the calendar boundary',()=>{
  const result=model(`
    const s=startShift()
    s.job=null
    for(let i=1;i<=200;i++) {
      s.time=i/secondsPerDay
      if(i===22) countMeter(s,'0:0:ship',12)
      if(i===150) countMeter(s,'0:0:ship',6)
      s.waiting=i>140?2:0
      sampleLineMeters(s,i)
    }
    const a=lineDiagram(s,null,90),b=lineDiagram(s,null,30)
    s.time+=30
    const c=lineDiagram(s,null,30)
    s.product=1
    const d=lineDiagram(s,null,90)
    s.lineMeters.days.at(-1).day=9999
    restoreLineMeters(s)
    ;[a.days,a.ship.output,b.days,b.ship.output,b.nodes.find(n=>n.focus==='cart').stock.mean,
      c.days,!Number.isFinite(c.ship.output),d.days,!s.lineMeters]
  `)
  assert.deepEqual([...result],[90,6,30,6,2,0,true,0,true])
})

test('packed annual readings keep exact changes, zeroes and gaps and accept earlier uncompressed saves',()=>{
  const result=model(`
    const s=startShift()
    s.job=null
    for(let i=1;i<=360*secondsPerDay;i++) {
      s.time=i/secondsPerDay
      const row=meterDay(s,i)
      row['0:0:cart:pickup']=i%3===0?0:1
      if(i%5===0) delete row['0:0:cart:pickup']
      sampleLineMeters(s,i)
    }
    const compact=serialize(s)
    const original=JSON.stringify(JSON.parse(compact).state.lineMeters)
    const data=JSON.parse(compact)
    const period=packedThroughput(s,null,meterYear)
    const unpacked=deserialize(compact)
    const earlier={...data,state:{...data.state,lineMeters:{...s.lineMeters,days:s.lineMeters.days.slice(-180)}}}
    const bad=JSON.parse(compact)
    bad.state.lineMeters.columns.observed.push(0,0,1)
    ;[
      unpacked.lineMeters.days.every(({day,values},i)=>day===s.lineMeters.days[i].day&&
        Object.keys(values).length===Object.keys(s.lineMeters.days[i].values).length&&
        Object.entries(values).every(([key,v])=>v===s.lineMeters.days[i].values[key])),
      original.length<JSON.stringify(s.lineMeters).length/2,
      JSON.stringify(packedThroughput(unpacked,null,meterYear))===JSON.stringify(period),
      deserialize(JSON.stringify(earlier)).lineMeters.days.length,
      deserialize(JSON.stringify(bad)).lineMeters===undefined
    ]
  `)
  assert.deepEqual([...result],[true,true,true,180,true])
})

test('split loads retain ownership through handoff and repeated sales reports',()=>{
  const result=model(`
    const s=startShift()
    const l={id:1,product:1,lotId:10,qty:12}
    s.lines.push(l)
    s.time=1
    for(let i=0;i<12;i++) startUnit(s,l,i,.1)
    s.time=2
    passUnits(s,l,'pickup',12)
    s.time=3
    passUnits(s,l,'cart',12)
    sampleLineMeters(s,6)
    s.freight=[{line:1,product:1,lotId:10,qty:12,truckReady:12,season:0}]
    s.lines=[]
    s.time=4
    recordLotSales(s,s.freight[0],6)
    recordLotSales(s,s.freight[0],6)
    sampleLineMeters(s,8)
    s.time=5
    recordLotSales(s,s.freight[0],12)
    sampleLineMeters(s,10)
    const t=meterTotals(s,30)
    ;[t['1:1:cart'],t['1:1:ship'],t['1:1:finished'],t['1:1:moving'],t['0:0:ship']||0]
  `)
  assert.deepEqual([...result],[12,12,12,12,0])
})

test('rail drops and factory returns reach the same inbound counter as supplier deliveries',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    s.money=1000
    s.purchase=null
    s.autoBuy=false
    s.available[0]=100
    s.network.upgrades.push(railTech)
    if(!buildRail(s,0)||!orderRail(s)) throw Error('rail')
    for(let i=0;i<230;i++) tick(s,.1)
    s=deserialize(serialize(s))
    const dock=()=>lineDiagram(s,null,90).nodes.find(n=>n.name==='Anlieferung')
    const rail=meterTotals(s,90)['raw:0:dock']
    const rate=dock().output
    valueDelivery(s,{product:0,qty:12,cost:12})
    for(let i=0;i<6;i++) tick(s,.1)
    ;[s.rail.received,rail,rate>0,meterTotals(s,90)['raw:0:dock']]
  `)
  assert.deepEqual([...result],[48,48,true,60])
})

test('the second parallel press measures its own stroke after a long stop',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    s.purchase=null
    s.autoBuy=false
    s.stock[0]=60
    s.feeder.qty=24
    s.job.qty=6
    s.talks=false
    s.presses[1].health=0
    s.presses[1].auto=false
    for(let i=0;i<115;i++) {
      if(i===90) s.presses[1].health=100
      if(i===94) s=deserialize(serialize(s))
      tick(s,.1)
    }
    const presses=lineDiagram(s,null,90).nodes.filter(n=>s.presses.includes(n.machine))
    ;presses.map(n=>n.time)
  `)
  assert.ok(result[0]>0&&result[1]>0&&result[1]<2,result.join(', '))
})

test('moving one supplier changes only the capacity of its own branch',()=>{
  const [before,after]=model(`
    const s=startShift(null,0,112350)
    s.product=s.job.product=3
    const a=Object.assign(commissionAsset(s,footprint('mould',5,9,0)),{health:100})
    const b=Object.assign(commissionAsset(s,footprint('stamp',11,9,0)),{health:100})
    s.objects.push(a,b)
    const read=()=>Object.fromEntries(lineDiagram(s,null,30).nodes.filter(n=>n.slot).map(n=>[n.slot,n.capacity]))
    const before=read()
    b.x=9
    s.revision++
    ;[before,read()]
  `)
  assert.ok(before.mould>0&&after.stamp>before.stamp)
  assert.equal(after.mould,before.mould)
})

test('background production and its actual constraint share the same calendar without extending staff memory',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    s.purchase=null
    s.autoBuy=s.talks=false
    s.stock[0]=60
    s.feeder.qty=24
    s.presses[0].health=0
    s.presses[0].auto=false
    const loss=days=>floorReview(s,null,false,days,0,{calendar:true,background:true})
      .filter(row=>row.scene.id===floorKey(s,s.presses[0])).reduce((sum,row)=>sum+row.time,0)
    for(let i=0;i<200;i++) tick(s,.1,false)
    const times=[lineDiagram(s,null,90).days,loss(90),floorReview(s).length]
    s=deserialize(serialize(s))
    for(let i=0;i<50;i++) tick(s,.1)
    times.push(loss(90),floorReview(s)[0]?.time)
    for(let i=0;i<100;i++) tick(s,.1,false)
    s=deserialize(serialize(s))
    times.push(loss(90),loss(30),floorReview(s)[0]?.time)
    for(let i=0;i<910;i++) tick(s,.1)
    times.push(!!s.lineMeters.scenes?.length,loss(90))
    times
  `)
  assert.deepEqual([...result],[20,40,0,50,10,70,60,10,true,180])
})

test('a year of bottleneck evidence survives a save with foreground and background on their own clocks',()=>{
  const result=model(`
    let s=startShift(null,0,112350)
    s.purchase=null
    s.autoBuy=s.talks=false
    s.stock[0]=60
    s.feeder.qty=24
    s.presses[0].health=0
    s.presses[0].auto=false
    for(let i=0;i<100;i++) tick(s,.1)
    for(let i=0;i<100;i++) tick(s,.1,false)
    const loss=days=>floorReview(s,null,false,days,0,{background:true})
      .filter(row=>row.scene.id===floorKey(s,s.presses[0])).reduce((sum,row)=>sum+row.time,0)
    const samples=[loss(90),loss(meterYear)]
    s.job=null
    for(let i=41;i<=226;i++) {
      s.time=i/secondsPerDay
      sampleLineMeters(s,i)
    }
    observeProblems(s)
    samples.push(loss(90),loss(meterYear),floorReview(s,null,false,90).length)
    const saved=serialize(s),data=JSON.parse(saved).state.lineMeters
    samples.push(Array.isArray(data.scenePlaces)&&data.scenes.every(e=>e.places.every(Number.isSafeInteger)))
    s=deserialize(saved)
    samples.push(loss(meterYear))
    s.time=meterYear+21
    observeProblems(s)
    samples.push(loss(meterYear))
    samples
  `)
  assert.deepEqual([...result],[41,41,0,41,0,true,41,0])
})

test('a very noisy factory retains a bounded recent episode archive with its full production measurements',()=>{
  const result=model(`
    const s=startShift()
    s.job=null
    for(let i=1;i<=360*secondsPerDay;i++) {
      s.time=i/secondsPerDay
      sampleLineMeters(s,i)
    }
    const places=Array.from({length:41},(_,i)=>['press:0',i?'waiting':'cause',i,0])
    const scenes=s.lineMeters.scenes=Array.from({length:12*meterWindow},(_,i)=>{
      const end=1+Math.floor(i/12)
      return {id:'press:0',cause:'repair',start:end,end,stamp:end,product:0,witness:i,places}
    })
    const save=serialize(s),packed=JSON.parse(save).state.lineMeters
    const h=deserialize(save).lineMeters
    ;[h.days.length,packed.scenes.length===h.scenes.length,h.scenes.length<scenes.length,
      h.scenes[0].end>1,h.scenes.at(-1).witness===scenes.at(-1).witness,save.length<1_600_000]
  `)
  assert.deepEqual([...result],[720,true,true,true,true,true])
})

test('the most recent equally detailed observation locates a moved press across both clocks',()=>{
  const results=model(`
    [true,false].map(first=>{
      let s=startShift(null,0,112350)
      s.money=8000
      s.purchase=null
      s.autoBuy=s.talks=false
      s.stock[0]=60
      s.feeder.qty=24
      s.presses[0].health=0
      s.presses[0].auto=false
      for(let i=0;i<60;i++) tick(s,.1,first)
      const d=newRemodel(s)
      const issue=editRemodel(d,{kind:'move',target:d.draft.presses[0],x:1,y:1})
      if(issue||!orderRemodel(s,d)) throw Error(issue||'build')
      for(let i=0;i<200;i++) tick(s,.1,!first)
      s=deserialize(serialize(s))
      const {scene}=floorReview(s,null,false,90,0,{background:true})[0]
      return [scene.id,scene.stamp,...scene.places[0].slice(2)]
    })
  `)
  for(const row of results) assert.deepEqual([...row],['press:0',52,2,2])
})

test('a busy cart can hold up both ends without stopping, preserving the same port evidence after reload',()=>{
  const results=model(`
    let s=startShift(null,1,22)
    legacyPickup(s)
    cornerDetour(s)
    for(let i=0;i<60*50;i++) tick(s,step/secondsPerDay)
    function read() {
      const g=lineDiagram(s,null,90)
      lineEvidence(s,g,floorReview(s,null,false,90,0,{background:true}))
      const cart=g.cart
      const stops=cart.delays.filter(e=>e.station.ports.includes(e))
      return [cart===g.pace,cart.hot,cart.duration('both'),cart.ports.length,cart.duration('road'),
        stops.some(e=>e.kind==='out'&&e.station.machine===s.presses[1]),
        stops.some(e=>e.kind==='in'&&g.tables.includes(e.station)),cart.impact===cart.duration('both')]
    }
    const before=read()
    s=deserialize(serialize(s))
    ;[before,read()]
  `)
  for(const row of results) assert.deepEqual([...row],[true,true,12,0,0,true,true,true])
})

test('the pace diamond survives empty history and a full destination does not indict a loaded cart',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    const snapshot=()=>{
      const g=lineDiagram(s,null,90)
      lineEvidence(s,g,[])
      return [g.nodes.includes(g.pace),g.estimated,g.nodes.some(n=>n.hot),g.cart.ports.length]
    }
    const before=snapshot()
    s.waiting=bufferLimit(s,'pack')
    s.cart.load=1
    s.time=1
    sampleLineMeters(s,2)
    const g=lineDiagram(s,null,90)
    ;[...before,...snapshot(),g.cart.duration('blocked'),g.cart.duration('both')]
  `)
  assert.deepEqual([...results],[true,true,false,0,true,true,false,0,1,0])
})

test('two shops of the same type keep their own failures, including consecutive shifts and a move',()=>{
  const results=model(`
    const s=startShift(null,1,22)
    const first=s.objects.find(o=>o.type==='stamp')
    const second=commissionAsset(s,footprint('stamp',1,12,0))
    s.objects.push(second)
    s.revision++
    const h={tick:0},press=s.presses[0]
    for(const [tick,target] of [[1,first],[2,first],[3,second],[5,first]]) {
      h.tick=tick
      s.time=tick/secondsPerDay
      recordFloorScene(s,h,{id:'part:stamp',target,kind:'repair',stage:'feed',product:1,effects:new Map([[press,'waiting']])})
      Object.assign(meterDay(s,tick),{observed:1,'0:1:ticks':1,['0:1:'+meterStation(press)+':empty']:1})
    }
    s.lineMeters.scenes=h.scenes
    function read() {
      const g=lineDiagram(s,null,90)
      lineEvidence(s,g,floorReview(s,null,false,90,0,{background:true}))
      return g.nodes.filter(n=>n.machine?.type==='stamp').flatMap(n=>[n.hot,n.impact,n.loss?.time])
    }
    const before=read()
    first.x++
    s.revision++
    const moved=read()
    first.x--
    for(const e of h.scenes) for(const place of e.places) place.length=4
    ;[before,moved,read()]
  `)
  for(const row of results) assert.deepEqual([...row],[true,3,3,true,1,1])
})

test('removing a workshop never makes a supplier inherit its equipment failure',()=>{
  const results=model(`
    let s=startShift(undefined,1,112350)
    const join=s.objects.find(o=>o.type==='join'),press=s.presses[0]
    const history={tick:10}
    s.time=5
    recordFloorScene(s,history,{id:'part:join',target:join,kind:'repair',stage:'feed',product:1,effects:new Map([[press,'waiting']])})
    Object.assign(meterDay(s,10),{observed:1,'0:1:ticks':1,['0:1:'+meterStation(press)+':empty']:1})
    s.lineMeters.scenes=history.scenes
    s.objects=s.objects.filter(o=>o!==join)
    s.network.buyParts=true
    s.revision++
    s=deserialize(serialize(s))
    const g=lineDiagram(s,null,90)
    lineEvidence(s,g,floorReview(s,null,false,90,0,{background:true}))
    const purchase=g.nodes.find(n=>n.purchased)
    ;[purchase.hot,!!purchase.loss,purchase===g.pace]
  `)
  assert.deepEqual([...results],[false,false,false])
})

test('only a collectible load at a staffed empty table counts against the driver',()=>{
  const results=model(`
    let s=startShift(null,1,22)
    legacyPickup(s)
    cornerDetour(s)
    for(let i=0;i<60*50;i++) tick(s,step/secondsPerDay)
    s=deserialize(serialize(s))
    const g=lineDiagram(s,null,90)
    lineEvidence(s,g,floorReview(s,null,false,90,0,{background:true}))
    ;g.cart.delays.filter(e=>e.kind==='in').flatMap(e=>[e.time,e.pickup,e.transit,e.production,e.rule])
  `)
  // None of the five short partial batches could have arrived before the full one.
  assert.deepEqual([...results],[44,17,15,12,0,44,17,15,12,0])
})

test('unmatched halves and small batches wait for production until a complete pickup or the final trip',()=>{
  const results=model(`
    const s=startShift(null,0,112350),[a,b]=s.presses
    legacyPickup(s)
    function sample(n) {
      b.buffer=n
      const values={}
      readLineStock(s,values)
      return values['0:0:cart:pickup']
    }
    a.buffer=6
    const batches=[sample(0),sample(1),sample(3),sample(4)]
    a.made=b.made=s.job.qty
    a.buffer=1
    ;[...batches,sample(1)]
  `)
  assert.deepEqual([...results],[0,0,0,1,1])
})

test('a parked trolley needs pickup even though its contents are still reserved in transit',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    buildDoor(s,6)
    s.skills.push(1)
    s.money=8000
    s.talks=s.network.buyParts=s.autoBuy=s.autoOrder=false
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
    while(s.remodel&&s.time<30) tick(s,.1,false)
    let l=s.lines[0]
    s.stock[1]=36
    selectOrder(s,{...marketLot(s,1),qty:36,routeLine:l.id})
    storeSupply(s,'join',36)
    s.available[1]=140
    s.network.buyParts=s.autoBuy=true
    selectOrder(s,{...marketLot(s,0),qty:24,routeLine:0})
    for(let i=0;i<14000&&!l.transit;i++) tick(s,step/secondsPerDay,false)
    const serial=Object.keys(l.loads)[0],w=s.workers.find(worker=>worker.serial===+serial)
    parkCart(l,serial,[w.agent.x,w.agent.y])
    s=deserialize(serialize(s))
    l=s.lines[0]
    roster(s,mapOf(s))
    s.time=(problemSecond(s.time)+1)/secondsPerDay
    sampleLineMeters(s,problemSecond(s.time))
    const g=lineDiagram(s,l,90)
    lineEvidence(s,g,[])
    const wait=g.tables[0].ports.find(p=>p.kind==='in')
    ;[sideDemand(s,l,2),l.transit,l.parked[0].qty,wait.pickup,wait.transit,g.cart.delays.includes(wait)]
  `)
  assert.deepEqual([...results],[true,6,6,1,0,true])
})

test('analysis instruments distinguish missing samples, idle production and completed journeys by line',()=>{
  const results=model(`
    let s=startShift()
    s.job=null
    for(let i=1;i<=meterWindow;i++) {
      s.time=i/secondsPerDay
      sampleLineMeters(s,i)
    }
    const row=i=>meterDay(s,i)
    const ticks=s.lineMeters.days
    for(const [month,n,time] of [[10,1,1],[12,3,121.5]]) {
      const v=ticks[month*60-1].values
      v['0:0:total:flow:n']=n
      v['0:0:total:flow:time']=n*time
      v['0:0:pack']=n*4
      v['0:0:ship']=60
    }
    const read=()=>{
      const f=analysisHistory(s,null,true),p=analysisHistory(s,null,false)
      return [f.points.slice(-3),f.quarter,f.year,p.points.slice(-3),p.quarter,p.year]
    }
    const initial=read()
    s=deserialize(serialize(s))
    const loaded=read()
    s.time+=.5
    const v=row(meterWindow+1)
    Object.assign(v,{observed:1,'0:0:ticks':1,'0:0:pack':7,'0:0:total:flow:n':1,'0:0:total:flow:time':3})
    const cut=[analysisHistory(s,null,false).points.at(-1),analysisHistory(s,null,true).points.at(-1)]
    delete s.lineMeters.days.at(-3).values.observed
    const sparse=analysisHistory(s,null,false)
    const side={id:1,product:0},other={id:0,product:1}
    ;[initial,loaded,cut,sparse.points.at(-1),sparse.quarter,analysisHistory(s,side,false).points.at(-1),analysisHistory(s,other,true).points.at(-1)]
  `)
  const expected=[[1,null,121.5],91.375,91.375,[4,0,12],16/3,16/12]
  assert.deepEqual(JSON.parse(JSON.stringify(results)),[expected,expected,[12,91.875],null,null,null,null])
})

test('live and saved analysis follow a full shipment to the same truck and release it on return',()=>{
  const results=model(shippingRack+`
    holdPallet()
    observe(1)
    const read=()=>[0,90].map(days=>{
      const g=measuredLine(s,line,days)
      return [g.pace.focus,g.ship.impact,g.estimated]
    })
    const held=read()
    observe(10)
    const cleared=measuredLine(s,line,0)
    ;[...held,[cleared.ship.impact,cleared.estimated]]
  `)
  assert.deepEqual(Array.from(results,r=>[...r]),[['ship',1,false],['ship',1,false],[0,true]])
})

test('the first useful steel goes from delivery to unloading and resupply without a monthly loss estimate',()=>{
  const results=model(shippingRack+`
    s.time=line.buildUntil+1
    line.remaining=24
    line.state='Material fehlt'
    s.purchase={product:line.product,qty:24,arrives:s.time+10,vendor:0}
    const read=()=>{
      const report=productionDiagnosis(s)
      const r=[...report.causes.values()].find(r=>r.lines.has(line.id))
      const g=measuredLine(s,line,0)
      return [r?.kind,g.pace.name,r?.impact?.gap,r?.reason,report.ranked.includes(r)]
    }
    const inbound=read()
    s.purchase=null
    s.receipt={product:line.product,qty:24}
    const ramp=read()
    s.receipt=null
    s.stock[line.product]=24
    line.state='Wartet auf Lager'
    const shelf=read()
    line.state='Läuft'
    ;[inbound,ramp,shelf,read()]
  `)
  assert.deepEqual(Array.from(results,r=>Array.from(r).filter((_,i)=>i!==2)),[
    ['delivery','Anlieferung','Wartet auf Lieferung',true],['unload','Anlieferung','Material einlagern',true],
    ['resupply','Nachschub','Wartet auf Lager',false],[undefined,'Packtisch',undefined,false]
  ])
  assert.equal(results[1][2],undefined)
  assert.equal(results[2][2],undefined)
})

test('the purchased component at the ramp keeps its own cause whether or not steel is staged',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    roster(s,mapOf(s))
    s.network.buyParts=true
    s.purchase=null
    s.receipt={product:1,qty:0,parts:[{type:'join',qty:18}],vendor:0}
    const read=steel=>{
      s.stock[1]=s.feeder.qty=steel
      const first=activeStations(s)[0]
      first.state=processBlock(s,first,true,1,0).status
      const root=productionDiagnosis(s).ranked.find(r=>r.part==='join')
      const g=measuredLine(s,null,0)
      return [root?.kind,g.pace.name,g.pace.action,g.pace===meterRoot(s,g,root)]
    }
    ;[read(0),read(8)]
  `)
  for(const result of results) assert.deepEqual([...result],['unload','Schweißrahmen','supplyParts:1',true])
})

test('the component on the way binds to its handover in both periods, even beside a shop with its own inputs',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    const shop=s.objects.find(o=>o.type==='join')||installBuilding(s,footprint('join',7,2,0))
    shop.status='Läuft'
    roster(s,mapOf(s))
    s.purchase=null
    s.network.buyParts=false
    s.stock[1]=24
    s.feeder.qty=8
    s.network.parts.join=6
    s.partLoads=[{to:0,type:'join',qty:6,worker:5,carrying:6}]
    const first=activeStations(s)[0]
    first.state=processBlock(s,first,true,1,0).status
    for(let i=1;i<=5;i++) {
      s.time=i/secondsPerDay
      observeProblems(s,true)
    }
    const root=[...productionDiagnosis(s).causes.values()].find(r=>r.part==='join')
    ;[0,90].map(days=>{
      const g=measuredLine(s,null,days)
      const n=meterRoot(s,g,root)
      return [n===g.pace,n.name,n.action,n.transit.now,n.impact,g.nodes.find(n=>n.machine===shop).impact]
    })
  `)
  assert.deepEqual(Array.from(results,r=>[...r]),[
    [true,'Schweißrahmen','panel:cartReport',6,1,0],
    [true,'Schweißrahmen','panel:cartReport',6,5,0]
  ])
})

test('a sold workshop does not turn its measured delivery into an outside purchase after consumption and reload',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.objects=s.objects.filter(o=>o.type!=='join')
    roster(s,mapOf(s))
    s.purchase=null
    s.network.buyParts=false
    s.stock[1]=24
    s.feeder.qty=8
    s.network.parts.join=6
    const cargo={to:0,type:'join',qty:6,worker:5,carrying:6}
    s.partLoads=[cargo]
    const press=activeStations(s)[0]
    press.state=processBlock(s,press,true,1,0).status
    for(let i=1;i<=5;i++) {
      s.time=i/secondsPerDay
      observeProblems(s,true)
    }
    function read() {
      return measuredLine(s,null).nodes.filter(n=>n.focus==='part:join')
        .map(n=>[n.machine===s.cart,!!n.purchased,n.impact])
    }
    const before=read()
    delete cargo.worker
    delete cargo.carrying
    meterInput(s,0,'join',6)
    for(let i=0;i<6;i++) useLoad(s,cargo)
    press.state='Läuft'
    s.time=3
    observeProblems(s,true)
    const delivered=read()
    s=deserialize(serialize(s))
    ;[before,delivered,read()]
  `)
  for(const result of results) assert.deepEqual(Array.from(result,r=>[...r]),[[true,false,5]])
})
