const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('each founder can review, move and undo a complete line before paying in any starting hall',()=>{
  const prices=model(`
    foundingLayouts.map((layout,index)=>Object.keys(startingIndustries).map(Number).map(id=>{
      const s=startShift(null,id,1)
      arrangeWorkshop(s,index)
      s.money=0
      const before=serialize(s)
      const {plan,issue,cost,added,lines}=parallelPlan(s)
      const [machine,bench]=added
      const estimate=buildEstimate(s,added)
      if(issue!=='Zu wenig Geld'||lines.length!==1||lines[0].product!==id||
        machine.type!==parallelTool(s)||!lineSupports(machine,id)||bench.type!=='bench'||
        estimate.staff!==0||estimate.support||orderRemodel(s,plan)) throw Error(layout.name+' '+id)

      // Move onto the machine, then undo the move and the original pair separately.
      editRemodel(plan,{kind:'move',target:bench,x:machine.x,y:machine.y,rot:0})
      if(reviewRemodel(plan).issue!=='Feld belegt') throw Error('overlap')
      undoRemodel(plan)
      if(lineBench(plan.draft,lines[0].id)!==bench) throw Error('unpaired')
      undoRemodel(plan)
      if(!reviewRemodel(plan).empty||plan.draft.lines.length||serialize(s)!==before) throw Error('changed during preview')
      return machine.type+' '+cost
    }).join(', '))
  `)
  assert.deepEqual([...prices],Array(3).fill('press 230, finish-metal 165, finish-wood 200, finish-textile 185'))
})

for(const [ramp,training] of [[false,true],[true,false],[true,true]]) test(
  'all three lines share the crane, rear ramp '+ramp+', operator training '+training,()=>{
  model(`
    let s=automatedShift(null,0,1)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    s.money=10000
    s.autoOrder=s.talks=false
    s.network.upgrades.push(10)
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'add',cells:[craneSite()]})
    if(${ramp}) editRemodel(plan,{kind:'add',cells:[footprint('dock',6,10,0)]})
    if(!orderRemodel(s,plan)) throw Error('Gantry')
    s.applicants.unshift({...candidate(s),job:'Versand',trait:0,ability:2})
    if(!hire(s,0)) throw Error('Missing second dispatcher')
    for(let i=0;i<500&&s.remodel;i++) tick(s,.1,false)
    const lifts=new Set(),forks=new Set()
    const manifest=()=>JSON.stringify(loadingList(s).rows.map(r=>[r.line,r.now]))
    for(let n=0;n<2;n++) {
      selectOrder(s,{...s.contracts[0],routeLine:0})
      hireLineCrew(s)
      const q=parallelPlan(s)
      if(q.issue||!orderRemodel(s,q.plan)) throw Error('Line '+n+' '+q.issue)
      selectOrder(s,{...marketLot(s,0),routeLine:s.lines[n].id})
      for(let i=0;i<500&&(s.remodel||!s.month);i++) tick(s,.1,false)
    }
    let changed=false
    for(let i=0;i<30000;i++) {
      tick(s,step/secondsPerDay,false)
      if(${training}&&!changed&&!s.lift.progress&&loadingList(s).rows.some(r=>r.line)&&craneDriver(s,9)) {
        const load=manifest()
        train(s,craneDriver(s,9))
        s=deserialize(serialize(s))
        if(shippingPosition(s).x!==palletStand.x||manifest()!==load) throw Error('Mixed load left the crane')
        changed=true
      }
      if(s.totalSales===168) break
      if(!loadingUnits(s)&&!onHook(s)) continue
      const id=s.sideDispatch?.stage==='forks'?liftCargoLot(s).line??liftCargoLot(s).id:0
      if(liftCargo(s)) forks.add(id)
      if(onHook(s)) {
        if(liftCargo(s)||!loadingUnits(s)||s.lift.hoist!=='direct') throw Error('Duplicate pallet')
        if(!lifts.has(id)) {
          lifts.add(id)
          const held=loadingUnits(s)
          s=deserialize(serialize(s))
          if(!onHook(s)||loadingUnits(s)!==held) throw Error('Reload')
        }
      }
    }
    // With both a ramp and an absent operator, the forklift takes the second side line.
    const handled=lifts.has(0)&&lifts.has(1)&&(${ramp&&training}?forks:lifts).has(2)
    if(changed!==${training}||!handled||
       s.totalSales!==168||s.lines.some(l=>l.done<24)||s.freight?.length)
      throw Error('Crane '+[...lifts]+' forklift '+[...forks]+' sales '+s.totalSales)
  `)
})

test('two extra crews pack and ship the founding product after reload without stopping upstream shops',()=>{
  const results=model(`
    const cases=Object.keys(startingIndustries).map(id=>[Number(id)])

    // Every autonomous stage must keep the only exit from the machine row clear.
    cases.push([1,77],[1,78],[1,79])
    cases.map(([id,stage])=>{
      let s=automatedShift(null,id,1)
      arrangeWorkshop(s,0)
      if(stage) grantTechnology(s,stage)
      s.money=2000
      s.autoOrder=false
      s.network.buyParts=false
      for(let n=0;n<2;n++) {
        // Reserve the monthly quote for the main queue. The new crew must sell a separate spot lot.
        selectOrder(s,{...s.contracts[id],routeLine:0})
        hireLineCrew(s)
        const q=parallelPlan(s),cash=s.money
        if(q.issue||!orderRemodel(s,q.plan)||s.money!==cash-q.cost) throw Error('purchase '+id)
        selectOrder(s,{...marketLot(s,id),routeLine:s.lines[n].id})
        s=deserialize(serialize(s))
        if(s.lines[n].state!=='Umbau'||s.lines[n].remaining) throw Error('early contract')
        for(let i=0;i<500&&(s.remodel||!s.month);i++) tick(s,.2,false)
      }

      const loads=new Set()
      for(let i=0;i<1800&&(loads.size<2||s.freight?.length);i++) {
        tick(s,.2,false)
        for(const cargo of s.freight||[]) if(cargo.product===id&&cargo.spot&&cargo.qty===24&&!loads.has(cargo.line)) {
          const start=s.lines.find(l=>l.id===cargo.line).started
          if(!Number.isFinite(start)||cargo.started!==start) throw Error('production start '+id)
          const saved=deserialize(serialize(s))
          if(saved.freight.find(c=>c.lotId===cargo.lotId)?.started!==start) throw Error('saved start '+id)
          loads.add(cargo.line)
        }
      }
      if(s.lost||s.totalSales<48||!loadedMain(s)&&!s.lastBill||s.freight?.length||
        s.lines.some(l=>l.product!==id||l.crew.length!==3||l.done<24||!loads.has(l.id))) throw Error('shipping '+id)
      if(s.objects.some(o=>departments[o.type]&&!(o.health<100))) throw Error('idle shop '+id)

      // An idle cart may not park where another cart has to unload, on any of the three lines.
      if(stage) {
        const drops=[deliveryPoint(s),...s.lines.map(l=>l.points[3])]
        for(const point of drops) {
          const [x,y]=cartStandby(s,point,2)
          if(drops.some(([u,v])=>x===u&&y===v)) throw Error('occupied handover '+stage+' '+point)
        }
      }
      const saved=deserialize(serialize(s))
      return saved.lines.map(l=>lineMachine(saved,l.id).type).join('+')
    })
  `)
  assert.deepEqual([...results],['press+press','finish-metal+finish-metal','finish-wood+finish-wood','finish-textile+finish-textile',
    ...Array(3).fill('finish-metal+finish-metal')])
})

test('a folded toolbox survives reload and riveting never consumes a second sheet',()=>{
  const result=model(`
    let s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.money=3000
    s.stock[1]=160
    s.autoOrder=false
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
    selectOrder(s,{...marketLot(s,1),routeLine:1})
    for(let i=0;i<5000&&s.lines[0].phase<.35;i++) tick(s)

    // Older saves can have a late stroke but no charged workpiece in the fixture.
    const old=deserialize(serialize(s)),sheets=old.stock[1]
    old.lines[0].phase=.73
    const resumed=deserialize(serialize(old))
    for(let i=0;i<600&&!resumed.lines[0].parts;i++) tick(resumed)
    if(resumed.lines[0].parts!==1||resumed.stock[1]!==sheets-1) throw Error('legacy charge')
    for(let i=0;i<600&&!s.lines[0].formed;i++) tick(s)
    const l=s.lines[0],stock=s.stock[1],cost=l.charges.materials,main=s.presses[0].made
    if(!(l.formed&&l.phase>=.5&&cost>0&&lineRawNeed(l)===l.qty-1)) throw Error('fold')
    s=deserialize(serialize(s))
    for(let i=0;i<600&&s.lines[0].formed;i++) tick(s)

    // Only the main press can withdraw more sheets while the auxiliary one rivets.
    const finished=s.lines[0],used=s.presses[0].made-main
    ;[lineToolName(lineMachine(s,l.id).type,1),l.parts,finished.parts,!!finished.formed,
      s.stock[1]===stock-used,finished.charges.materials===cost,lineRawNeed(finished)===l.qty-1]
  `)
  assert.deepEqual([...result],['Abkantbank → Nietbank',0,1,false,true,true,true])
})

test('spare tools and crew lower the actual quote, preview does not commission the line',()=>{
  const result=model(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.money=3000
    const [machine,bench]=parallelPlan(s,1).added
    delete machine.lineId
    delete bench.lineId
    addBuilding(s,machine)
    for(let i=0;i<5000&&s.objects.some(o=>o.buildUntil>s.time);i++) tick(s)
    for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
    const candidate=s.applicants[0]
    candidate.job='Transport'
    hire(s,0)
    const single=parallelPlan(s,1)
    const estimate=buildEstimate(s,single.added,single.lines)
    addBuilding(s,bench)
    for(let i=0;i<5000&&s.objects.some(o=>o.buildUntil>s.time);i++) tick(s)
    const before=serialize(s),budget=parallelBudget(s,1),q=parallelPlan(s,1)
    const preview=buildEstimate(s,q.added,q.lines)
    if(before!==serialize(s)||q.added.length||q.issue) throw Error('preview')
    const money=s.money,asset=parallelEquipment(s,1).machine.assetId
    if(!orderRemodel(s,q.plan)||money!==s.money) throw Error('link')
    const line=s.lines[0]
    for(let i=0;i<500&&line.buildUntil>s.time;i++) tick(s)
    const copy=deserialize(serialize(s)),crew=copy.lines[0]
    if(crew.crew[2]!==candidate.serial||lineHeadcount(crew)!==1||missingLineJob(crew)!=='Fertigung'||
      crew.state!=='Personal fehlt'||shiftTrade(candidate)!=='Transport') throw Error('unfilled stations')
    ;[single.cost,estimate.support,estimate.staff,q.cost,budget.cost,budget.crew[2]===candidate.serial,
      preview.staff,lineMachine(copy,line.id).assetId===asset,!!line.buildUntil,!!line.inauguration]
  `)
  assert.deepEqual([...result],[70,0,2,0,0,true,2,true,false,false])
})

test('the next signed main contract keeps its drive even before work starts',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.skills.push(1)
    s.money=3000
    s.autoBuy=true
    const machine=parallelPlan(s,1).added[0]
    delete machine.lineId
    addBuilding(s,machine)
    for(let i=0;i<5000&&s.objects.some(o=>o.buildUntil>s.time);i++) tick(s)
    const before=parallelPlan(s,1).cost
    selectOrder(s,{...s.contracts[1],routeLine:0})
    s.autoOrder=true
    const rows=[]
    for(const state of [s,deserialize(serialize(s))]) {
      const main=state.job.lotId,order=state.orderQueue[0]
      const budget=expansionBudget(state,1),extra=parallelBudget(state,1),review=parallelPlan(state,1)
      if(benchConnection(state)||!orderRemodel(state,review.plan)) throw Error('drive already reserved')
      const line=state.lines[0]
      for(let i=0;i<2400&&!line.remaining;i++) tick(state,step/secondsPerDay,true)
      if(state.job.lotId!==main||state.orderQueue[0]!==order||order.routeLine!==0) throw Error('lost main order')
      if(budget.plan.track!==line.id||line.lotId===order.lotId||line.qty!==budget.lot.qty||!line.spot) throw Error('wrong sale')
      rows.push([before,extra.cost,review.cost,budget.committed,budget.required,extra.required,line.qty])
    }
    rows
  `)
  for(const row of result) assert.deepEqual([...row],[70,165,165,133,850.75,850.75,24])
})

test('only an unassigned extra table can be reused and only the new machine joins it',()=>{
  const results=model(`
    const s=startShift(null,9,1)
    arrangeWorkshop(s,0)
    s.money=1000
    addBuilding(s,{...footprint('bench',8,7,0),relief:true})
    const full=parallelPlan(s)
    addBuilding(s,footprint('bench',4,-4,0))
    const bench=s.objects.at(-1),q=parallelPlan(s)
    const estimate=buildEstimate(s,q.added)
    if(!orderRemodel(s,q.plan)) throw Error(q.issue)
    const other=projectQuote(s,'press',[[10,-5,0],[10,-2,0]])
    ;[full.cost,q.cost,q.added.length,estimate.support,estimate.staff,lineBench(s,1)===bench,
      s.objects.some(reliefTable),other.issue,other.points.every(Boolean)]
  `)
  assert.deepEqual([...results],[200,130,1,0,0,true,true,'',true])
})

test('an active main cell, a queued internal batch and the founding tools survive the expansion',()=>{
  const result=model(`
    const s=startShift(null,9,1)
    arrangeWorkshop(s,1)
    s.money=1000
    s.skills.push(10)
    s.job=s.purchase=null
    if(!orderRemodel(s,finishPlan(s,10).plan)) throw Error('chair cell')
    selectOrder(s,marketLot(s,10))
    companyOrder(s,9)
    for(let i=0;i<200&&s.remodel;i++) tick(s,.1,false)
    const state=t=>JSON.stringify([t.job,t.orderQueue,t.presses,t.finishRun,t.partLoads])
    const before=state(s),machine=activeFinisher(s)
    const q=parallelPlan(s)
    if(!orderRemodel(s,q.plan)) throw Error(q.issue)
    const copy=deserialize(serialize(s))
    ;[state(s)===before,activeFinisher(copy).assetId===machine.assetId,copy.orderQueue[0].internal,
      copy.lines[0].product,lineMachine(copy,1).type,copy.presses[0].kind]
  `)
  assert.deepEqual([...result],[true,true,true,9,'finish-wood','trim'])
})

test('another product on compatible main tools does not redirect the new crew',()=>{
  const result=model(`
    const s=startShift(null,1,1)
    arrangeWorkshop(s,0)
    s.money=1000
    s.skills.push(15)
    s.job=s.purchase=null
    selectOrder(s,marketLot(s,15))
    const q=parallelPlan(s)
    if(!orderRemodel(s,q.plan)) throw Error(q.issue)
    ;[s.job.product,q.lines[0].product,s.lines[0].product]
  `)
  assert.deepEqual([...result],[15,1,1])
})

test('a crowded legacy hall reports lack of space without leaving a partial purchase',()=>{
  const result=model(`
    const s=startShift()
    delete s.foundingProduct
    s.money=10000
    for(let y=1;y<10;y++) for(let x=1;x<13;x++) addBuilding(s,footprint('seat',x,y,0))
    const before=serialize(s)
    const q=parallelPlan(s)
    ;[parallelTool(s),q.issue,q.cost,q.added.length,q.lines.length,orderRemodel(s,q.plan),serialize(s)===before]
  `)
  assert.deepEqual([...result],['press','Kein Platz im Werk.',0,0,0,false,true])
})
