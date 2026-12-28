const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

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
      g.finished,t['0:0:ship'],Math.abs(g.ship.output-lot*30/g.days)<1e-8,g.work>0,g.ride>0,g.elapsed>=g.work+g.ride,
      g.nodes.filter(n=>s.presses.includes(n.machine)).length]
  `)
  const [qty]=result
  assert.deepEqual([...result],[qty,1,qty,qty,qty,qty,qty,true,true,true,true,2])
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
