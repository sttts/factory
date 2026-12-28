const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a single missing shipment stops four lines and eight workstations, without duplicate alerts',()=>{
  const flags=model(`
    const s=startShift()
    s.job=null
    for(let i=0;i<4;i++) {
      const press=footprint('press',i*2,1,0),bench=footprint('bench',i*2,8,0)
      s.objects.push(press,bench)
      commission(s,press,bench)
      Object.assign(s.lines.at(-1),{remaining:20,state:'Material fehlt'})
    }
    const {causes,primary}=productionDiagnosis(s)
    const {nodes}=machineFlow(s,s.cart,true)
    const roles=nodes.map(n=>pressureRole(s,n,primary))
    const result=[causes.size,primary.kind,primary.lines.size,primary.effects.size,
      roles.filter(r=>r==='limit').length,roles.filter(r=>r==='waiting').length]
    s.lines[0].packed=4
    result.push(productionDiagnosis(s).primary.effects.size)
    s.lines[0].product=1
    result.push(productionDiagnosis(s).causes.size)
    result
  `,['blueprint','machine-flow','constraints-ui'])
  assert.deepEqual([...flags],[1,'delivery',4,8,1,8,7,2])
})

test('a bottleneck in a separate line uses its own operators and never charges the main order',()=>{
  const flags=model(`
    const s=startShift()
    const press=footprint('press',2,1,0),bench=footprint('bench',2,8,0)
    s.objects.push(press,bench)
    commission(s,press,bench)
    const l=s.lines[0]
    Object.assign(l,{crew:s.workers.slice(0,3).map(w=>w.serial),qty:20,remaining:12,state:'Defekt',estimate:{income:60,cost:20}})
    press.health=0
    const report=productionDiagnosis(s)
    const quote=constraintImpact(s,report)
    ;[report.line===l,report.ratio,report.capacity.pack===MONTH*linePackingRate(s,s.workers[1]),quote.gap,quote.profit]
  `)
  assert.deepEqual([...flags],[true,0,true,12,24])
})

test('120 units going into 78 packing slots cost at most 42 sales, bounded by the order',()=>{
  const flags=model(`
    const s=startShift()
    Object.assign(s.job,{qty:120,estimate:{income:360,cost:120}})
    s.waiting=bufferLimit(s,'pack')
    s.packSpeed=78/(1.44*MONTH)
    const report=productionDiagnosis(s)
    Object.assign(report.capacity,{feed:120,cart:140,lift:140})
    const loss=constraintImpact(s,report)
    s.delivered=113
    ;[loss.gap,loss.profit,constraintImpact(s,report).gap]
  `)
  assert.deepEqual([...flags],[42,84,7])
})

test('the first actual trolley jam backs up presses and starves packers until transport resumes',()=>{
  const flags=model(`
    const s=startShift()
    for(let i=0;i<1800&&!(s.cart.stopped&&s.presses.every(p=>p.state==='Ausgabe voll'));i++) tick(s)
    const before=serialize(s)
    const report=productionDiagnosis(s)
    const {primary:r}=report
    const estimate=constraintImpact(s,report)
    const result=[r.reason,r.effects.get(s.presses[0]),r.effects.get(s.fittings[1]),
      report.rates.cart,estimate.gap>0,estimate.gap<=Math.round(report.capacity.cart),serialize(s)===before]
    for(let i=0;i<1800&&s.cart.stopped;i++) tick(s)
    result.push(productionDiagnosis(s).primary?.reason!=='Durchgang blockiert')
    result
  `)
  assert.deepEqual([...flags],['Durchgang blockiert','back','waiting',0,true,true,true,true])
})

test('a full input bin leaves the packers working, and a blocked forklift takes precedence over them',()=>{
  const flags=model(`
    const s=startShift()
    s.waiting=bufferLimit(s,'pack')
    s.packSpeed=.3
    s.cart.load=4
    const before=productionDiagnosis(s)
    const other=Math.min(before.capacity.feed,before.capacity.cart,before.capacity.lift)
    const lost=constraintImpact(s,before)
    s.lift.blocked=true
    s.packed=18
    const after=productionDiagnosis(s)
    ;[before.primary.stage,before.rates.pack===packingRate(s)*MONTH,lost.gap===Math.round(other-before.rates.pack),
      after.primary.stage,after.primary.effects.get(s.fittings[1]),after.primary.effects.get('cart')]
  `)
  assert.deepEqual([...flags],['pack',true,true,'lift','back','back'])
})

test('a later delivery is distinct from broken upstream machinery and an intentional JIT hold',()=>{
  const flags=model(`
    const s=startShift()
    for(const p of s.presses) p.state='Material fehlt'
    const report=productionDiagnosis(s)
    const {incoming}=report.primary
    const flags=[incoming.source,incoming.incoming,incoming.readyIn===incoming.left,constraintImpact(s,report).gap<3]
    s.purchase=null
    flags.push(productionDiagnosis(s).primary.reason)
    for(const p of s.presses) p.state='Wartet auf Freigabe'
    flags.push(!productionDiagnosis(s).primary)
    s.product=1
    s.presses[0].state='Fehlt · Schweißrahmen'
    const join={...footprint('join',0,0,0),status:'Fehlt · Gehäuse'}
    const stamp={...footprint('stamp',3,0,0),status:'Wartung nötig',health:0}
    s.objects.push(join,stamp)
    const root=productionDiagnosis(s).primary
    flags.push(root.target===stamp,root.effects.get(join),root.kind)
    flags
  `)
  assert.deepEqual([...flags],['Lieferant',24,true,true,'Rohmaterial fehlt',true,true,'waiting','repair'])
})
