'use strict'

// Reuse the game's test runtime. A separate world per variant prevents stock or cash leaking across runs.
const model=require('../tests/model.cjs')

// Compare the registered layouts with the same district, new company and one decision at 0:22.
function* opening() {
  for(const founder of Object.keys(startingIndustries).map(Number)) {
    const {next,qty}=startingIndustries[founder]
    const tech=productTech(next)
    for(const layout of foundingLayouts.keys()) for(const choice of ['wait','door','stagger']) {
      const s=startShift(null,founder,1)
      arrangeWorkshop(s,layout)
      const result={founder,layout,choice}
      for(let frame=0;frame<900*60&&!s.lost;frame++) {
        if(frame===22*60) {
          if(choice==='door') buildDoor(s,6)
          if(choice==='stagger') sharedBreaks(s,false)
        }
        tick(s,step/secondsPerDay)
        if(frame===121*60-1) Object.assign(result,{loaded:s.delivered,cash:s.money,mood:s.mood,bonus:s.achievements?.premium?.amount||0})
        if(s.totalSales>=qty&&!result.ship) result.ship=Math.ceil(motionSeconds(s.time))
        if(s.achievements?.receipt&&!result.paid) result.paid=Math.ceil(motionSeconds(s.time))

        // Check a conservative threshold once a second without spending the quoted funds.
        if(!result.afford&&(frame+1)%60===0&&!techIssue(s,tech)) {
          const capital=researchQuote(s,tech).cost+finishBudget(s,next)+orderCost(s,marketLot(s,next)).materials
          if(s.money>=capital) result.afford=(frame+1)/60
        }
      }
      Object.assign(result,{sold:s.totalSales,cash15:s.money,lost:!!s.lost})
      yield result
    }
  }
}

// Start the controlled comparisons with an empty order book and a fixed investment budget.
function workshop(cash,...skills) {
  const s=startShift()
  arrangeWorkshop(s,0)
  s.skills.push(...skills)
  s.money=cash
  s.autoOrder=false
  s.job=s.purchase=null
  return s
}

// A controlled order with the same sale price and term at each site.
function sourcing(route,qty) {
  const s=workshop(10000,9,10)
  s.autoBuy=route==='buy'
  const p=plantAt(s,4)
  p.stock.fill(0)
  const audit=(ok,what)=>{if(!ok) throw Error(route+' '+qty+' '+what)}
  const lot={...s.contracts[10],qty,due:Math.ceil(qty/12)*2+1}

  // Compare only the extra investment over a common, paid furniture bench.
  audit(orderRemodel(s,finishPlan(s,10).plan),'bench')
  const before=s.money
  if(route==='make') {
    for(const [type,y] of [['saw',1],['plane',2]]) {
      audit(addBuilding(s,footprint(type,1,y,0)),type)
      audit(hire(s,0),'hiring')
    }
  }
  if(route==='haul') {
    audit(tradeShares(s,p,51),'mill')
    p.wholesale=false
  }
  const capital=bankAmount(before-s.money)
  let service=0
  onPayment=(plant,amount,reason)=>{if(reason==='Wartung') service-=amount}
  selectOrder(s,lot)
  const job=s.job
  let sent=0,peak=0
  for(let i=0;i<8000&&s.job;i++) {
    const n=Math.min(24,qty-sent)
    if(route==='haul'&&n>0&&p.finished>=n&&dispatchTrip(s,4,0,10,1,n)) {
      sent+=n
      if(sent===qty) p.open=false
    }
    tick(s,.1)
    peak=Math.max(peak,s.stock[10]+(s.network.parts.plane||0)+(s.network.parts.saw||0))
  }
  audit(s.totalSales===qty&&s.lastBill?.product===10&&s.accounts.length===1,'shipment')
  if(route==='haul') audit(sent===qty,'wrong number of boards')

  // Compare operating cash and the one outstanding invoice before and after the investment.
  const change=bankAmount(s.money-before+capital+s.accounts[0].amount)
  const area=s.objects.reduce((n,o)=>n+o.w*o.d,0)
  return {route,qty,capital,wage:payroll(s),area,service,peak,sent,sold:s.totalSales,
    material:bankAmount(job.charges.materials),days:Math.round(s.time),late:s.lastBill.penalty,
    invoice:s.lastBill.income,change,afterInvestment:bankAmount(change-capital)}
}

// Compare grouping by product with moving the urgent contract forward.
function queue(order,urgent) {
  const s=workshop(10000,23,24)
  if(!orderRemodel(s,finishPlan(s,23).plan)) throw Error('Furniture bench')
  const before=s.money
  const lots=[23,23,24,24].map((id,i)=>({...s.contracts[id],qty:12,due:urgent&&i===2?3:9+i}))
  for(const i of order) selectOrder(s,lots[i])
  const jobs=[s.job,...s.orderQueue]
  const plans=scheduleOrders(s)
  const quoted=jobs.map(o=>orderCost(s,o,plans.get(o)))
  const dates=[]
  let penalty=0
  for(let i=0;i<5000&&s.deliveries<4;i++) {
    tick(s,.1)
    if(s.deliveries===dates.length) continue
    dates.push(Math.round(s.time))
    penalty+=s.lastBill.penalty
  }
  if(s.totalSales!==48) throw Error('Unfilled queue '+order)
  return {order:order.join(''),urgent,seconds:quoted.reduce((n,q)=>n+q.plan.setup,0),
    eta:quoted.map(q=>Math.ceil(q.plan.load)),actual:dates,penalty,estimate:bankAmount(quoted.reduce((n,q)=>n+q.net,0)),
    change:bankAmount(s.money-before+s.accounts.reduce((a,b)=>a+b.amount,0))}
}

function standard() {
  const s=startShift()
  const tech=productTech(1)
  s.month=releaseMonth(standardYear(tech))-1
  const {cost,months}=researchQuote(s,tech)
  if(!waitForStandard(s,tech)||hasTech(s,tech)) throw Error('Expected free release next month')
  const cash=s.money
  s.month++
  adoptStandards(s)
  if(!hasTech(s,tech)||cash!==s.money) throw Error('Public design charged')
  return {product:1,cost,months,free:standardYear(tech)}
}

// Measure the same profitable offer with and without authority to accept it.
function delegation(count,group,automatic) {
  const s=workshop(100000,13)
  s.lastShipment=-6
  for(let i=0;i<plots.length&&staffLimit(s)<count;i++) buyPlot(s,i)
  if(staffLimit(s)<count) throw Error('Insufficient staff capacity')
  while(s.workers.length<count) s.workers.push(candidate(s))
  if(group) for(const id of [1,4]) {
    const p=plantAt(s,id)
    if(!tradeShares(s,p,51)||!setPlantDirector(s,p,true)) throw Error('Missing plant director')
  }
  const plan=finishPlan(s,13)
  if(!orderRemodel(s,plan.plan)) throw Error(plan.issue)
  appointExecutive(s,0,'sales',2)
  setMandate(s,0,'sales',automatic?2:1)
  const q=executiveProposal(s,0,'sales')
  if(q?.product!==13||q.issue||q.margin<=0) throw Error('No feasible switch')
  runExecutives(s)
  const approvals=s.job?0:1
  if(Boolean(s.job)!==automatic) throw Error('Wrong mandate')
  if(approvals&&!executeProposal(s,q,true)) throw Error('Rejected recommendation')
  if(s.job?.product!==13||s.orderQueue.length) throw Error('Wrong or duplicate launch')
  return {count,group,automatic,approvals,product:s.job.product,qty:s.job.qty,margin:bankAmount(q.margin)}
}

const trials={
  opening:()=>opening(),
  sourcing:()=>['make','buy','haul'].flatMap(route=>[12,72,144].map(qty=>sourcing(route,qty))),
  queue:()=>[false,true].flatMap(urgent=>[[0,1,2,3],[0,2,1,3],[0,2,3,1]].map(order=>queue(order,urgent))),
  standard:()=>[standard()],
  delegation:()=>[[9,false],[500,false],[500,true]].flatMap(([n,g])=>[false,true].map(a=>delegation(n,g,a)))
}

// Functions run in one model scope so the trials use exactly the same globals as the game.
const program=[opening,workshop,sourcing,queue,standard,delegation].join('\n')
const names=process.argv.slice(2)
for(const name of names.length?names:Object.keys(trials)) {
  if(!Object.hasOwn(trials,name)) throw Error('Unknown trial '+name)
  for(const row of model(program+'\n('+trials[name]+')()')) console.log(JSON.stringify({trial:name,...row}))
}
