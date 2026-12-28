'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

const workshop=`
  const s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  grantTechnology(s,productTech(1))
  Object.assign(s.contracts[1],{qty:60,price:4.54,due:12})
`

test('each founding floor can price a profitable different product before saving or hiring',()=>{
  const counts=model(`
    const counts=[]
    for(const id of Object.keys(startingIndustries).map(Number)) for(const layout of foundingLayouts.keys()) {
      const s=startShift(null,id,112350)
      arrangeWorkshop(s,layout)
      const other=startingIndustries[id].next
      grantTechnology(s,productTech(other))
      grantTechnology(s,productTech(13))
      for(const p of s.skills) Object.assign(s.contracts[p],{price:18,qty:36,due:12})
      for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
      s.money=0
      const saved=serialize(s),options=expansionOptions(s)
      const eligible=s.skills.filter(p=>p!==id&&productionRecipe(p).delivery==='truck')
      const alternatives=eligible.map(p=>expansionBudget(s,p)).filter(q=>!q.issue)
      const q=expansionQuote(s)
      if(!q||q.product===id||options.join()!==eligible.join()||!options.includes(other)) throw Error('Wrong recipes for '+id)
      if(q.required!==Math.min(...alternatives.map(a=>a.required))) throw Error('Wrong price for '+id)
      if(!q.plan.payment||q.issue||q.profit<=0||q.staff||!q.wages||q.plan.track!==1) throw Error('Wrong projection for '+id)
      if(serialize(s)!==saved||s.autoBuy) throw Error('Preview changed company '+id)
      s.money=q.required
      const funded=expansionQuote(s)
      counts.push(funded.minimum===0&&funded.product===q.product&&funded.lot.qty===q.lot.qty)
    }
    counts
  `)
  assert.equal(counts.length,12)
  assert.ok(counts.every(Boolean))
})

test('the quote prices the same trades and wages before and after the actual hires',()=>{
  const flags=model(workshop+`
    for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
    for(const [i,job] of lineJobs.entries()) Object.assign(s.applicants[i],{job,wage:3+i,trait:0})
    const first=expansionQuote(s)
    const signed=serialize(s)
    const restored=expansionQuote(deserialize(signed))
    for(const role of lineJobs) if(!hire(s,0)) throw Error(role)
    const after=expansionQuote(s)
    ;[first.staff===0,first.wages===12,first.plan.days===after.plan.days,first.profit===after.profit,
      first.required===after.required,after.staff===3,!after.wages,restored.required===first.required]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('fund the cheaper profitable batch without declining the customer or changing the default order',()=>{
  const results=model(workshop+`
    s.money=730
    const saved=serialize(s)
    const normal=parallelBudget(s,1)
    const best=expansionQuote(s)
    const review=expansionBudget(s,1,parallelPlan(s,1))
    const restored=expansionQuote(deserialize(saved))
    const unchanged=saved===serialize(s)
    const contract=s.contracts[1]
    s.contracts[1]={...contract,declined:true}
    const only=expansionQuote(s)
    s.contracts[1]={...contract,qty:18}
    const small=expansionQuote(s)
    ;[normal.lot.qty,normal.required,normal.profit,best.lot.qty,best.required,best.profit,best.minimum,
      best.lot.spot,review.required,restored.required,only.required,unchanged,small.lot.qty,small.required]
  `)
  assert.deepEqual([...results],[60,800.88,89.67,24,720.75,46.46,9.25,true,720.75,720.75,720.75,true,18,710.06])
})

test('matching capital requirements keep the regular quote, unless it has already been accepted',()=>{
  const results=model(workshop+`
    const seen=[]
    const quote=lot=>{
      seen.push(lot.qty)
      return {lot,required:710,issue:''}
    }
    const first=expansionOffer(s,1,quote)
    selectOrder(s,s.contracts[1])
    const second=expansionOffer(s,1,quote)
    ;[first.lot.qty,second.lot.spot,...seen]
  `)
  assert.deepEqual([...results],[60,true,60,24,24])
})

test('a cheaper cash sale without outside demand cannot displace a valid customer',()=>{
  const results=model(workshop+`
    const report=updateVolumes(s)
    const demand=marketShare(s,1).outside
    report.main[1]=demand
    const normal=expansionQuote(s)
    s.contracts[1].declined=true
    const empty=expansionPreview(s)
    ;[demand,outsideDemand(report,1),marketShare(s,1).outside,normal.lot.qty,normal.required,empty.quote,empty.fallback.issue]
  `)
  assert.deepEqual([...results],[85,0,43,60,800.88,null,'Nachfrage'])
})

test('settling a rival’s lower output does not reopen exhausted spot demand',()=>{
  const results=model(`
    let s=startShift(null,0,1)
    const close=()=>{
      s.month++
      s.time=s.month*MONTH
      advanceNetwork(s,step)
    }
    close()
    const opening=updateVolumes(s).outside[1]
    recordSales(s,1,opening)
    close()
    recordSales(s,1,updateVolumes(s).outside[1])
    s.volumes=s.volumes.filter(book=>book.month>0)

    // A cheaper spot quote can only win when there is demand left.
    const read=()=>{
      const offer=expansionOffer(s,1,lot=>({lot,required:lot.spot?10:20,issue:''}))
      return [s.volumes[1].local[1],outsideDemand(s.volumes[1],1),!!offer.lot.spot]
    }
    const before=read()
    s=deserialize(serialize(s))
    ;[opening,...before,...read()]
  `)
  assert.deepEqual([...results],[62,16,0,false,16,0,false])
})

test('a late or loss-making contract needs a real profitable fallback, without reusing a signed offer',()=>{
  const flags=model(workshop+`
    s.contracts[1].due=0
    const late=parallelBudget(s,1)
    const cash=expansionQuote(s)
    s.contracts[1].due=12
    s.contracts[1].price=.1
    const loss=expansionQuote(s)
    s.prices[1]=.1
    const blocked=expansionPreview(s)
    s.contracts[1].price=8
    const contract=expansionQuote(s)
    s.contracts[1].declined=true
    const declined=expansionQuote(s)
    delete s.contracts[1].declined
    s.network.buyParts=false
    const parts=expansionPreview(s)
    s.skills=[0,13]
    ;[!contract.lot.spot,late.plan.late,late.profit>0,cash.lot.spot,cash.profit>0,loss.lot.spot,
      !blocked.quote,blocked.fallback.profit<0,!declined,!parts.quote,!!parts.fallback.issue,
      !expansionQuote(s),!expansionOptions(s).length]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('future releases of a standing contract constrain each offer before and after reload',()=>{
  const results=model(`
    const s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    grantTechnology(s,productTech(2))
    s.autoOrder=false
    s.money=800
    s.stock[2]=100
    s.time=5
    const receipt={month:0,product:2,qty:24,price:5,income:120,penalty:0,late:false}
    s.network.clients.Hinz={orders:2,late:0,history:[receipt]}
    const offer=standingQuote(s,'Hinz')
    if(!acceptStanding(s,'Hinz','sign',standingTerms(offer))) throw Error('Contract declined')
    const checks=[]
    for(const state of [s,deserialize(serialize(s))]) {
      const saved=serialize(state)
      const {projected,line}=plannedLine(state,2)
      const next=standingJobs(projected)[0]
      const spot={...marketLot(state,2),routeLine:line.id}
      const arrival=lots=>scheduleOrders(projected,[...projected.orderQueue,...lots,next]).get(next).load
      const launch=expansionQuote(state),additional=parallelBudget(state,2)
      checks.push(arrival([])<(next.due+1)*MONTH,arrival([spot])>(next.due+1)*MONTH,
        launch.lot===state.orderQueue[0],launch.plan.track===line.id,!launch.plan.risk,
        additional.plan.risk?.name==='Hinz',!!additional.issue,serialize(state)===saved)

      // Even if only the spot sale is left, it still must honour the next fixed release.
      state.contracts[2].declined=true
      const fallback=parallelBudget(state,2)
      checks.push(expansionQuote(state).lot===launch.lot,fallback.lot.spot,fallback.profit>0,fallback.minimum>0,
        fallback.issue===salesIssue(orderCost(projected,spot)),fallback.plan.risk?.release===3,fallback.plan.risk?.due===5)

      // Finishing the current order frees enough capacity for both the cash sale and the next release.
      state.delivered=state.job.qty
      dispatch(state)
      const available=expansionQuote(state)
      checks.push(available.lot.spot,available.profit>0,!available.plan.risk)
    }
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('existing reservations take the planned machine and paid supplies once before the next sale',()=>{
  const result=model(workshop+`
    s.stock[1]=40
    s.purchase={...s.purchase,product:1,qty:60,arrives:8}
    s.stock[0]=s.job.qty
    selectOrder(s,{...marketLot(s,1),qty:42})
    const saved=serialize(s)
    const first=parallelPlan(s,1)
    const facts=q=>[q.cost,q.plan.start>first.duration+42,q.plan.buy,q.firstLot,q.committed,q.lot.qty,
      q.required,bankAmount(q.launch+500+3+(q.lot===s.orderQueue[0]?0:42*.4))]
    const additional=parallelBudget(s,1),launch=expansionQuote(s)
    if(saved!==serialize(s)) throw Error('preview changed the order book')
    s.contracts[1].declined=true
    ;[facts(additional),facts(parallelBudget(s,1)),facts(launch)]
  `)
  assert.deepEqual([...result[0]],[165,true,2,28,19.8,60,718.68,718.68])
  assert.deepEqual([...result[1]],[165,true,0,9.6,19.8,24,695.55,695.55])
  assert.deepEqual([...result[2]],[165,false,0,16.8,3,42,686.82,686.82])
})

test('with two signed lots the automatic line starts the quoted one and honours both stock reservations',()=>{
  const rows=model(workshop+`
    s.money=8000
    installBuilding(s,footprint('finish-metal',1,-4,0))
    s.autoBuy=s.autoOrder=true
    s.stock[1]=65
    const rows=[]
    for(const fixed of [false,true]) {
      const state=deserialize(serialize(s))
      const contract=state.contracts[1]
      selectOrder(state,fixed?{...contract,routeLine:0}:contract)
      selectOrder(state,{...marketLot(state,1),qty:7})
      const q=expansionBudget(state,1)
      if(!orderRemodel(state,parallelPlan(state,1).plan)) throw Error('assembly')
      const line=state.lines[0]
      for(let i=0;i<2400&&!line.remaining;i++) tick(state,step/secondsPerDay,true)
      if(q.lot.lotId!==line.lotId||q.plan.track!==line.id||q.lot.qty!==line.qty) throw Error('different launch order')
      rows.push([line.lotId,state.orderQueue[0].lotId,q.cost,q.firstLot,q.committed,q.required])
    }
    rows
  `)
  assert.deepEqual([...rows[0]],[2,3,70,24,9.8,609.68])
  assert.deepEqual([...rows[1]],[3,2,165,6.8,30,702.14])
})

test('a manually edited floor plan prices actual geometry even when the owner cannot buy yet',()=>{
  const flags=model(workshop+`
    const original=expansionQuote(s)
    const {plan}=parallelPlan(s,1)
    const issue=editRemodel(plan,{kind:'door',y:6})
    if(issue) throw Error(issue)
    s.money=0
    const q={...reviewRemodel(plan),plan}
    const saved=serialize(s),draft=JSON.stringify(plan)
    const changed=expansionBudget(s,1,q)
    ;[q.issue==='Zu wenig Geld',changed.cost===q.cost,changed.cost===original.cost+DOOR_COST,
      !changed.issue,changed.required===original.required+DOOR_COST,changed.plan.start>=q.duration,
      saved===serialize(s),draft===JSON.stringify(plan)]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('the reserve adds existing bills, signed costs and loan principal once without counting future receipts',()=>{
  const flags=model(workshop+`
    s.job=s.purchase=null
    s.money=2000
    s.taxesDue=31
    s.liabilities=16
    if(!borrow(s,120,true,12)) throw Error('Loan refused')
    s.accounts.push({month:1,name:'Pending',amount:10000})
    const first=expansionQuote(s)
    s.accounts=[]
    const second=expansionQuote(s)
    s.workers[0].wage=80
    Object.assign(s.contracts[1],{due:20,price:16,qty:90})
    const later=expansionQuote(s)
    const c=s.loans[0]
    let interest=0
    for(let i=0;i<later.months;i++) interest+=interestFor(Math.max(0,c.balance-i*c.installment),c.rate)
    const bills=bankAmount((payroll(s)+costOfEnergy(s)+later.wages+later.energy)*later.months+interest)
    ;[first.required===second.required,first.bills<500,first.reserve===667,first.debt===120,first.committed===47,
      later.months>6,later.due===later.plan.payment,later.bills===bills,later.reserve===bankAmount(bills+47+120),
      later.required===bankAmount(later.launch+later.reserve)]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('one cent short stays short while general reserves and later expansions keep their ordinary floor',()=>{
  const flags=model(workshop+`
    s.contracts[1].qty=36
    const starting=investmentReserve(s)
    const q=expansionQuote(s)
    s.money=bankAmount(q.required-.01)
    const short=expansionQuote(s)
    s.money=q.required
    const met=expansionQuote(s)
    const plan=parallelPlan(s,1)
    if(!orderRemodel(s,plan.plan)) throw Error('Build failed')
    for(let i=0;i<500&&s.remodel;i++) tick(s,.1,false)
    const later=parallelBudget(s,1)
    ;[starting===300,short.minimum===-.01,met.minimum===0,met.months===6,later.months===3,!expansionQuote(s),
      later.reserve===investmentReserve(s,{committed:later.committed,recurring:later.wages+later.energy})]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('a reusable machine and bench cost nothing twice, including after reload',()=>{
  const flags=model(workshop+`
    s.money=3000
    const first=expansionQuote(s)
    const [machine,bench]=parallelPlan(s,1).added
    function add(o) {
      delete o.lineId
      if(!addBuilding(s,o)) throw Error('Could not buy the equipment')
      for(let i=0;i<200&&s.objects.some(o=>o.buildUntil>s.time);i++) tick(s,.1,false)
      return expansionQuote(s)
    }
    const half=add(machine),both=add(bench)
    const saved=serialize(s)
    const restored=expansionQuote(deserialize(saved))
    ;[first.cost===machine.cost+bench.cost,half.cost===bench.cost,both.cost===0,both.reuse,both.reuseMachine,
      bankAmount(first.launch-both.launch)===first.cost,restored.launch===both.launch,restored.required===both.required]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('all public truck recipes give the same winner as individual plan reviews, including prepaid stock',()=>{
  const flags=model(`
    const results=[]
    for(const id of Object.keys(startingIndustries).map(Number)) {
      const s=startShift(null,id,112350)
      arrangeWorkshop(s,0)
      s.month=releaseMonth(lastStandardYear)
      s.time=s.month*MONTH
      adoptStandards(s)
      refreshMarket(s)
      s.money=5000
      for(const owned of [false,true]) {
        if(owned) s.stock[1]=s.contracts[1].qty
        const direct=products.flatMap((p,i)=>i===id||productionRecipe(i).delivery!=='truck'?[]:[expansionBudget(s,i)])
          .filter(q=>!q.issue).sort((a,b)=>a.required-b.required)
        const q=expansionQuote(s)
        results.push(s.skills.length===products.length&&direct.length>0&&q.required===direct[0].required)
      }
    }
    results
  `)
  assert.equal(flags.length,8)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})
