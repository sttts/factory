const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a pinned product or process is per company and survives reload without buying anything',()=>{
  const results=model(`
    const a=startShift(),b=startShift()
    const before=serialize(a)
    setResearchGoal(a,productTech(24))
    const copy=deserialize(serialize(a))
    const pinned=copy.researchGoal
    setResearchGoal(copy,16)
    setResearchGoal(copy,300)
    const process=deserialize(serialize(copy)).researchGoal
    setResearchGoal(a)
    const bad=[-1,null,techniques.length,1.1,'9'].every(value=>{
      const data=JSON.parse(before)
      data.state.researchGoal=value
      try {deserialize(JSON.stringify(data));return false} catch {return true}
    })
    ;[pinned,productTech(24),process,serialize(a)===before,b.researchGoal,bad]
  `)
  assert.deepEqual([...results],[34,34,16,true,undefined,true])
})

test('all paths schedule one lab and apply the actual quote at each future date',()=>{
  const errors=model(`
    const s=startShift()
    s.money=1000000
    const errors=[]
    for(const ahead of [true,false]) for(const id of techniques.keys()) {
      patentOffice(s).ahead=ahead
      const plan=researchGoalPlan(s,id)
      const seen=new Set()
      const sim={...s,skills:s.skills.slice(),network:{...s.network,upgrades:[]}}
      let cost=0,work=0,clock=s.month
      for(const step of plan.steps) {
        const k=step.id
        if(seen.has(k)) errors.push([id,k,'duplicate'])
        seen.add(k)
        sim.month=step.start
        adoptStandards(sim)
        if(step.public) {
          if(!standardTechnology(sim,k)||step.cost||step.work) errors.push([id,k,'standard'])
        } else {
          if(clock>step.start||techIssue(sim,k)||step.cost!==researchQuote(sim,k).cost||step.work!==labDuration(sim,k))
            errors.push([id,k,clock,step.start,techIssue(sim,k)])
          grantTechnology(sim,k)
          cost+=step.cost
          work+=step.work
          clock=step.end
        }
      }
      if(!hasTech(sim,id)||plan.cost!==cost||plan.work!==work||plan.total!==plan.wait+work) errors.push([id,'totals'])
    }
    errors
  `)
  assert.deepEqual([...errors],[])
})

test('ongoing research reserves the lab, public knowledge and acquired plans revise the estimate',()=>{
  const results=model(`
    const s=startShift()
    setResearchGoal(s,productTech(10))
    const original=researchGoalPlan(s)
    learn(s,1)
    const busy=researchGoalPlan(s)
    s.network.dossiers=[10]
    const discounted=researchGoalPlan(s)
    const during=s.research.remaining
    grantTechnology(s,productTech(9))
    const shorter=researchGoalPlan(s)
    s.month=releaseMonth(standardYear(productTech(10)))
    adoptStandards(s)
    const done=researchGoalPlan(s)
    ;[original.next,original.cost,busy.total-original.total,busy.steps[0].cost,discounted.cost<busy.cost,
      s.research.remaining===during,shorter.cost<discounted.cost,done.total,done.cost,done.next]
  `)
  assert.deepEqual([...results],[19,190,2,0,true,true,true,0,0,undefined])
})

test('all launches quote the real site bill and assembly time without changing cash, orders or the lab',()=>{
  const results=model(`
    const s=startShift()
    arrangeWorkshop(s,0)
    s.money=100000
    for(const id of techniques.keys()) grantTechnology(s,id)
    const before=serialize(s)
    const mismatches=[]
    for(const id of products.keys()) {
      const q=finishPlan(s,id)
      const forecast=launchTiming(s,id)
      if(q.issue||forecast.cost!==q.cost||forecast.build!==(q.empty?0:q.duration))
        mismatches.push([id,q.issue,forecast.cost,q.cost,forecast.build,q.duration])
    }
    const p=processOutlook(s,16)
    const unchanged=serialize(s)===before
    const stationary=p.base.rate===p.withUpgrade.rate&&p.withUpgrade.label===stages.feed.name

    // A handcart still limits this same line even with the packing upgrade.
    s.network.upgrades=s.network.upgrades.filter(id=>!cartStages.some(t=>t.id===id))
    const manual=processOutlook(s,16)
    const limited=manual.base.rate===manual.withUpgrade.rate&&manual.withUpgrade.label===stages.cart.name
    ;[unchanged,stationary,limited,p.withUpgrade.capacity.pack/p.base.capacity.pack,JSON.stringify(mismatches)]
  `)
  assert.deepEqual([...results],[true,true,true,1.25,'[]'])
})

test('the head start is a bounded estimate, not a patent, and expiry follows actual filing',()=>{
  const results=model(`
    const s=startShift()
    const before=serialize(s)
    const tech=productTech(12)
    const early=researchGoalPlan(s,tech,true),normal=researchGoalPlan(s,tech,false)
    const offer=launchOutlook(s,12,early,normal)
    const patent=patentOutlook(s,tech,early.end)
    const untouched=before===serialize(s)
    s.money=5000
    const legal=patentOffice(s)
    legal.cases.p12={created:0,research:true}
    changeLawyers(s,1)
    const filed=filePatent(s,'p12')
    const after=patentOutlook(s,tech,early.end)
    ;[untouched,early.end<normal.end,offer.start>early.end,offer.order.spot,
      offer.units<=offer.capacity*offer.headStart,offer.units<=offer.demand*offer.headStart,
      patent.free,patent.cost===patentCost('p12'),filed,after.state,after.free,after.review,after.expiry]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,0,true,true,'pending',0,12,132])
})

test('the JIT preview uses the selected supplier, reserved stock, paid value and real delay',()=>{
  const results=model(`
    const s=startShift()
    s.stock[0]=50
    s.stockPrices={0:1.75}
    s.partLoads=[{qty:10,type:'blank',product:0,to:1}]
    s.purchase.arrives=s.time+90
    s.lastReceipt=0
    const before=serialize(s)
    const q=processOutlook(s,jitTech).stock
    const intact=before===serialize(s)
    const paid=nextSupply(s,0)
    s.vendor=2
    const faster=jitOutlook(s)
    ;[intact,q.tied,q.level,q.released,q.value,q.risk,faster.level,faster.delivery===q.delivery,
      q.delivery===paid.readyIn/secondsPerDay,paid.readyIn>paid.left]
  `)
  assert.deepEqual([...results],[true,87.5,18,16,28,true,11,true,true,true])
})
