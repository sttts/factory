'use strict'

// Buying the same lot is the baseline. A negative margin never produces a payback date.
function capitalReturn(investment,saving,monthly,loss=0) {
  const extra=saving*monthly-loss
  const viable=extra>0&&monthly>0
  return {extra,quantity:viable?Math.ceil(investment/(extra/monthly)):Infinity,
    months:viable?investment/extra:Infinity}
}

function estimatedWage(s) {
  return payroll(s)/Math.max(1,s.workers.length)
}

// The queue has already allocated paid deliveries, kits and loose parts.
function openingInputs(s,id,{buy,vendor,inputs}) {
  let parts=inputs.parts-inputs.owned
  for(const item of inputs.shops||[]) {
    parts-=item.share
    if(item.id===id) buy+=item.buy
    else parts+=blankCost(s,item.id,item.buy,100,vendor)
  }
  return bankAmount(blankCost(s,id,buy,100,vendor)+parts)
}

// Allocate paid stock only once. Side lines use their own tools and gate but share the shelves.
function purchaseBudget(s,lot) {
  const slot=orderSlot(s)

  // Freight is paid at pickup, even when the last unit is already boxed.
  let total=3*(s.freight||[]).filter(load=>!load.spot).length
  let scheduled
  if(s.runout&&!s.runout.spot) total+=3
  function reserve(job) {
    const plan=scheduleLot(s,job,slot)

    // A signed launch order keeps its place in the stock allocation but is priced in the launch itself.
    if(job===lot) scheduled=plan
    else total+=plan.investment+openingInputs(s,job.product,plan)+(job.spot||job.internal?0:3)
  }

  // Match the order book. Every running line reserves its inputs before the queued lots.
  if(s.job) reserve(s.job)
  for(const line of s.lines) {
    if(line.remaining&&!line.spot) total+=3
    const qty=lineRawNeed(line)
    if(qty<=0) continue
    const id=line.product
    const inputs=quoteInputs(s,id,qty,slot.parts,line.id)
    const {buy}=reserveBlanks(s,slot.stock,id,inputs,line.id)
    total+=openingInputs(s,id,{buy,inputs})
  }
  for(const job of s.orderQueue) reserve(job)
  return {committed:bankAmount(total),plan:scheduled||lot&&scheduleLot(s,lot,slot)}
}

// A routine order still needs to cover its inputs and next payroll before collection.
function orderReserve(s,cash=forecastCash(s),wages=payroll(s),committed=purchaseBudget(s).committed) {
  return bankAmount(cash.payments+wages+committed+(s.overdraft?.used||0))
}

// Project the signed bills without relying on new credit or another customer's payment.
function fundedRunway(s,payment,spending,recurring=0) {
  const funded={...s,accounts:[],overdraft:{...s.overdraft,limit:s.overdraft.used}}
  return runway(funded,null,{plan:{payment},materials:spending,transport:0,upkeep:0,recurring})
}
function cashNeededUntil(s,payment,spending,recurring=0) {
  const cash=fundedRunway(s,payment,spending,recurring)
  return Math.ceil(bankAmount(s.money-cash.minimum))
}

// Subtract principal once from the till. The monthly schedule still amortizes the debt
// to calculate interest, but only interest goes into the protected operating expenses.
const reserveMonths=3
const reserveDays=reserveMonths*MONTH
const reserveMinimum=300
function reserveCalendar(s,committed=purchaseBudget(s).committed,recurring=0) {
  const {breakdown}=fundedRunway(s,s.month+reserveMonths,committed,recurring)
  breakdown.committed=committed
  const bills=bankAmount(Object.values(breakdown).reduce((sum,b)=>sum+b,0))
  return {cash:bankAmount(s.money-s.debt),limit:Math.max(reserveMinimum,bills),bills,breakdown,committed}
}

// Investment screens compare the required bank balance to the full balance, including loans.
function investmentReserve(s,{committed,recurring}={}) {
  return bankAmount(s.debt+reserveCalendar(s,committed,recurring).limit)
}

// Use the advertised minimum until a named applicant has quoted an actual wage.
function workshopHireQuote(s,job,level=3) {
  const candidate=s.applicants.filter(w=>w.job===job).sort((a,b)=>a.wage-b.wage)[0]
  const posted=s.jobAds?.includes(job)
  const wage=monthlyWage(s,candidate||{wage:startingWage(posted?advertLevel(s,job):level)})
  const gap=Math.max(0,bankAmount(investmentReserve(s,{recurring:wage})-s.money))
  return {candidate,posted,wage,gap}
}

// The first expansion protects the original trade. Further lines use the ordinary investment reserve.
const expansionMinimum=500
const expansionMonths=6
function expansionBase(s) {
  return bankAmount(expansionMinimum+s.debt+(s.liabilities||0)+s.taxesDue)
}

// Quote the actual draft even if the owner is still saving. The ordinary confirmation still checks cash.
function plannedLine(s,product,q=parallelPlan({...s,money:Infinity},product)) {
  const draft=q.plan.draft
  if(q.issue==='Zu wenig Geld') q=reviewRemodel({...q.plan,base:{...s,money:Infinity}})
  if(q.issue||!q.lines.length) return {projected:s,issue:q.issue||'Nicht verfügbar'}

  // A planner visit can resume this very draft. Keep all workplace and shift assignments on copies.
  const projected={...newRemodel(draft).draft,autoBuy:true,messages:[],workers:s.workers.map(w=>({...w})),
    lines:draft.lines.map(l=>({...l}))}
  const line=projected.lines.find(l=>l.id===q.lines[0].id)
  line.product=product
  holdLine(line,s.time+q.duration)
  assignWorkplaces(projected,q)
  roster(projected,mapOf(projected))

  // Price a fully staffed shift, preserving the actual vacancies for the hiring decision.
  const crew=line.crew.slice()
  const hiring=lineHiring(s,crew)
  for(const [job,letter] of hiring.candidates) {
    const i=lineJobs.indexOf(job)
    const serial=letter?.serial??s.serial+i
    projected.workers.push({job,serial,trait:letter?.trait,assignment:{lines:[line.id]},wage:0,post:-1})
    line.crew[i]=serial
  }
  return {projected,line,crew,hiring,cost:q.cost,
    reuse:!q.added.includes(lineBench(draft,line.id)),reuseMachine:!q.added.includes(lineMachine(draft,line.id))}
}

// Keep signed purchases and outstanding invoices available on top of the protected operating balance.
function expansionReserve(s,payment,launch,orders,recurring) {
  const due=Math.max(s.month+expansionMonths,payment??0)
  const {breakdown}=fundedRunway(s,due,orders+launch,recurring)
  const invoices=(s.liabilities||0)+s.taxesDue
  const committed=bankAmount(orders+invoices)
  const bills=bankAmount(Object.values(breakdown).reduce((sum,n)=>sum+n,0)-invoices)
  const reserve=bankAmount(s.debt+committed+Math.max(expansionMinimum,bills))
  return {due,months:due-s.month,bills,committed,debt:s.debt,reserve}
}

// Only unsigned sales need a new reservation on the proposed line.
function parallelReserve(s,cost,monthlyWages,extraEnergy=0,product=s.product,cell=plannedLine(s,product),lot=automaticOrder(s,product)) {
  const {projected,line}=cell
  const signed=projected.orderQueue.includes(lot)
  const bid=signed?lot:{...lot,routeLine:line?.id}

  // The order book also schedules future releases. A profitable lot must not delay a standing delivery.
  const standing=s.runout?.standing||s.job?.standing||s.orderQueue.some(o=>o.standing)||
    Object.values(s.network.clients).some(c=>c.contract)
  const {committed,plan:scheduled}=purchaseBudget(projected,standing&&!signed?undefined:bid)
  const plan=standing?orderPlan(projected,bid):scheduled
  const firstLot=openingInputs(s,product,plan)

  // The quoted income already includes any penalty. Only the new hires are missing from payroll.
  const {transport,upkeep,months,net}=orderCost(projected,lot,plan)
  const profit=line&&plan.track===line.id?bankAmount(net-months*monthlyWages/(projected.lines.length+1)):0
  const other=bankAmount(transport+upkeep)
  const launch=bankAmount(cost+firstLot+other)
  const recurring=monthlyWages+extraEnergy
  const protection=s.lines.length?{committed,due:s.month+reserveMonths,months:reserveMonths,
    reserve:investmentReserve(s,{committed,recurring})}:expansionReserve(s,line&&plan.payment,launch,committed,recurring)
  const required=bankAmount(launch+protection.reserve)
  const issue=cell.issue||salesIssue({plan,net:profit})
  return {lot,plan,firstLot,other,launch,profit,minimum:bankAmount(s.money-required),required,issue,...protection}
}

// Match each letter once. An unmatched vacancy uses the plant average.
function lineHiring(s,crew) {
  const roles=lineJobs.filter((job,i)=>crew[i]==null)
  const matches=takeLineCrew(s.applicants.slice(),roles)
  const candidates=new Map(roles.map((job,i)=>[job,matches[i]]))
  const workers=matches.filter(Boolean)
  const wages=bankAmount(payroll({...s,workers})+(roles.length-workers.length)*estimatedWage(s))
  return {wages,candidates,staff:lineJobs.length-roles.length}
}

function mainWins(s) {
  const [last,prior]=s.mainMargins||[]
  return last>0?1+Number(prior>0):0
}

// Quote both sales against the same line. Keep the contract if both require the same capital.
function expansionOffer(s,product,quote,allowSpot=true) {
  let budget=quote(automaticOrder(s,product))
  const market=marketShare(s,product)
  const spotDemand=!market.total||s.volumes?.some(m=>outsideDemand(m,product)>0)
  if(allowSpot&&spotDemand&&!budget.lot.spot) {
    const spot=quote(marketLot(s,product))
    if(!spot.issue&&(budget.issue||spot.required<budget.required)) budget=spot
  }
  const demand=!budget.lot.spot||spotDemand
  return {...budget,demand,issue:budget.issue||(demand?'':'Nachfrage')}
}

function parallelBudget(s,product=s.product,review,startup=false) {
  const cell=plannedLine(s,product,review)
  const crew=cell.crew||nextLineCrew(s,null,product)
  const {staff,wages}=cell.hiring||lineHiring(s,crew)
  const vacancies=lineJobs.length-staff
  const {projected,reuse=false,reuseMachine=false}=cell
  const cost=cell.cost??parallelEquipment(s,product).cost
  const energy=costOfEnergy(projected)-costOfEnergy(s)
  const limit=staffLimit(projected),room=limit-s.workers.length>=vacancies
  const land=!room&&limit<2000?plotPrice(projected):0
  const quote=lot=>parallelReserve(s,cost+land,wages,energy,product,cell,lot)

  // For startup, use the first order actually routed to this machine before looking for a new customer.
  const opening=startup&&!!cell.line
  let first
  if(opening&&projected.orderQueue.some(o=>o.product===product&&o.routeLine==null)) {
    const plans=scheduleOrders(projected)
    first=projected.orderQueue.find(o=>plans.get(o).track===cell.line.id)
  }
  const {demand,...budget}=first?.product===product?{...quote(first),demand:true}:expansionOffer(s,product,quote,opening)
  if(!room&&!land) budget.issue||='Personal fehlt'
  const proof=expansionProof(s,demand)
  return {product,type:parallelTool(s,product),cost,equipment:cost,reuse,reuseMachine,
    crew,staff,wages,energy,wins:mainWins(s),room,land,proof,...budget}
}

function expansionBudget(s,product,review) {
  return parallelBudget(s,product,review,true)
}
function expansionOptions(s) {
  const current=s.job?.product??s.product
  return s.skills.filter(id=>id!==current&&lineSupports({type:parallelTool(s,id)},id))
}

// Even a free set of parts cannot replace a required blank. Ignore replaceable stock for this lower bound.
function expansionFloor(s,id) {
  const {cost}=parallelEquipment(s,id)
  if(!productionRecipe(id).inputs.some(input=>input.type==='blank')) return cost
  const queued=s.orderQueue.filter(o=>o.product===id&&o.routeLine==null)
  const qty=Math.min(automaticOrder(s,id).qty,marketLot(s,id).qty,...queued.map(o=>o.qty))
  const buy=Math.max(0,qty-paidBlanks(s,id).available)
  return cost+Math.min(...vendors.map((_,i)=>blankCost(s,id,buy,100,i)))
}

// A family shares one physical layout, but product assignments, inputs and sales are quoted separately.
function expansionPreview(s,options=expansionOptions(s)) {
  if(s.lines.length) return {quote:null,fallback:null}
  const plans=new Map()
  let quote=null,fallback=null
  const base=expansionBase(s)
  for(const id of options) {
    // Don't run the floor planner for a design which cannot possibly improve the current offer.
    if(quote&&bankAmount(base+expansionFloor(s,id))>=quote.required) continue
    const type=parallelTool(s,id)
    if(!plans.has(type)) plans.set(type,parallelPlan({...s,money:Infinity},id))
    const budget=expansionBudget(s,id,plans.get(type))
    if(!budget.issue) {
      if(!quote||budget.required<quote.required) quote=budget
    } else if(!fallback||budget.profit>fallback.profit) fallback=budget
  }
  return {quote,fallback}
}

function expansionQuote(s) {
  return expansionPreview(s).quote
}

// Physical expansion stays optional. Only recommend extra capacity against real sales.
function expansionProof(s,demand) {
  if(!(operatingQuarter(s)>0)) return 'quarter'
  if(!demand) return 'demand'
  if(!s.lines.length) return
  if(!provenPair(s)) return 'pair'
  if(!(tradingWindow(s,6,'profit')>0)) return 'stable'
}

function parallelReady(s,q=s.lines.length?parallelBudget(s):expansionBudget(s,s.product)) {
  if(!q||!s.lines.length&&q.issue) return false
  if(equipmentRequired(s)||activeMachines(s).some(o=>!o.health)) return false
  return !q.proof&&q.wins===2&&q.profit>0&&s.money>=q.required&&q.staff===lineJobs.length&&!s.remodel&&
    !s.strike&&!s.incident&&s.fumes<=90&&!parallelPlan(s,q.lot.product).issue
}

// Only incremental electricity and grid peaks count. An installed machine is sunk capital.
function buildEstimate(s,added,lines=[]) {
  const types=added.filter(o=>!reliefTable(o)).map(o=>o.type)
  const lineTools=added.filter(o=>o.type==='press'||o.lineId&&isFinisher(o.type)).length
  const paired=lines.length||added.some(o=>o.type==='bench'&&o.lineId)
  const missing=new Set()
  const available=type=>types.includes(type)||count(s,type)
  for(const type of types) {
    if(departments[type]) for(const part of machineChain(type)) if(!available(part)) missing.add(part)
    if(type==='press'&&!types.includes('bench')&&!s.objects.some(looseTable)) missing.add('bench')
    if(type==='bench'&&!lineTools&&!paired&&!s.objects.some(o=>o.type==='press'&&!o.lineId)) missing.add('press')
  }
  const equipment=[...missing].map(type=>({type,cost:buildables[type][1]}))
  const machines=added.concat(equipment)
  const cells=Math.max(lines.length,lineTools,types.filter(t=>t==='bench').length)

  // A shared shift only needs new salaries for missing trades.
  const projected=lines.length?lines:added.filter(o=>o.lineId&&o.type!=='bench')
  const coverage=projected.map(l=>nextLineCrew(s,l.id?l:{id:l.lineId,product:l.tooling??s.product}))
  const availableHands=coverage.reduce((n,crew)=>n+crew.filter(id=>id!=null).length,0)
  const extra=added.filter(reliefTable).length
  const helpers=extra?Math.max(0,reservePackers(s).length-s.objects.filter(reliefTable).length):0
  const staff=machines.filter(o=>departments[o.type]).length+cells*lineJobs.length-availableHands+Math.max(0,extra-helpers)
  const support=equipment.reduce((n,o)=>n+o.cost,0)
  const energy=costOfEnergy({...s,objects:s.objects.concat(machines)})-costOfEnergy(s)
  const wages=lines.length===1&&cells===1?lineHiring(s,coverage[0]).wages+
    (staff-lineJobs.length+availableHands)*estimatedWage(s):staff*estimatedWage(s)
  return {staff,support,energy,equipment,wages:bankAmount(wages)}
}

function competingRuns(s,id,chain) {
  const busy=new Set()
  for(const run of [s.job,...s.lines.filter(l=>l.remaining)]) {
    if(!run||run.product===id) continue
    const shared=toolChains[run.product].some(type=>chain.includes(type)&&count(s,type)===1)
    if(shared) busy.add(run.product)
  }
  return [...busy]
}

function payback(s,id,type,order=s.contracts[id]) {
  const chain=machineChain(type)
  const quote=machineQuote(s,type)
  const {investment,missing}=quote
  const {energy}=buildEstimate(s,missing.map(type=>({type})))
  const buying=purchasePrice(s,id,type)

  // Let the dispatch queue reserve kits and incoming loads before quoting a running order.
  const current=order===s.job||s.lines.includes(order)
  const unstarted=order===s.job?order.qty-Math.max(...activeStations(s).map(p=>p.made)):
    current?lineRawNeed(order):order.qty
  const lot=current?partCommitments(s,type).orders.find(entry=>entry.lot===order)?.qty||0:
    Math.max(0,order.qty-partAvailability(s,id,type))
  const stocked=Math.max(0,unstarted-lot)
  const demand=Math.max(0,Math.min(lot,demandFor(s,id)))
  const rate=Math.min(22,demand)
  const competing=competingRuns(s,id,chain)
  const displaced=competing.reduce((sum,key)=>{
    const job=key===s.job?.product?s.job:s.contracts[key]
    return sum+Math.max(0,orderCost(s,job).net/job.qty)
  },0)
  const power=energy/Math.max(1,rate)
  const unit=quote.unit+power
  const scrap=scrapQuote(s)
  const saving=(buying-unit)/(1-scrap)
  const loss=displaced*rate
  return {...quote,unit,buying,saving,power,scrap,
    stocked,lot,rate,loss,competing,...capitalReturn(investment,saving,rate,loss)}
}

// Simulated pressing scrap affects purchased and in-house components equally.
function scrapQuote(s) {
  if(deviceActive(s,'control')) return 0
  return Math.max(0,...s.presses.filter(p=>!p.removed&&p.speed>1).map(p=>.016+(100-p.health)/1250))
}

// Cash obligations through the payment date are different from costs allocated to one order.
function runway(s,order,cost,receipt=0) {
  const due=cost.plan?cost.plan.payment:s.month+cost.months+(order.spot?0:s.crisis?2:1)
  if(due===null||!Number.isFinite(due)) return null
  const months=Math.max(0,due-s.month)

  // Project next quarter's rating from the declining balances without posting to any live ledger.
  const projected={...s,taxes:[],loans:s.loans.map(c=>({...c})),overdraft:{...s.overdraft}}
  function projectBalance(amount) {
    const cash=bankAmount(projected.money+amount)
    const draw=overdraftMovement(cash,projected.overdraft)
    projected.money=bankAmount(cash+draw)
    projected.overdraft.used=bankAmount(projected.overdraft.used+draw)
    updateDebt(projected)
    return projected.money
  }
  projected.revenue+=receipt
  let minimum=projectBalance(receipt-cost.materials-cost.transport-cost.upkeep)
  let bills=0,lastBills=0
  const {wages,energy,brigade,lottery}=monthlyBills(s)
  const monthly=wages+energy+brigade+(cost.recurring||0)
  const breakdown={wages:bankAmount(wages*months),energy:energy*months,works:0,interest:0,tax:0,other:0}
  const board=s.listing&&{...s.listing}
  let profit=bankAmount(openProfit(s)+receipt)
  for(let m=s.month+1;m<=due;m++) {
    // Match monthEnd: pay the previous assessment, declare the old year before today's receipts.
    const payment=bankBill(projected,m),taxDue=projected.taxesDue
    projected.month=m
    projected.taxesDue=0
    if((10+m)%12===0) taxYear(projected)
    for(const {c,apr,pay} of payment.items) {
      c.balance=bankAmount(c.balance-pay)
      c.rate=apr
    }

    // Only the water already metered and open bills are known. They do not recur each month.
    const water=m===s.month+1?waterCost(s.water.current,year(s)):0
    const works=worksFees(s,m)
    const expenses=bankAmount(monthly+works+payment.interest+water)
    const receipts=invoiceTotal(projected.accounts.filter(b=>b.month===m))
    lastBills=Math.round(expenses*100)
    bills+=lastBills
    projected.expenses+=expenses
    projected.revenue+=receipts

    // The distribution uses the outgoing result. Today's payroll starts the next period.
    const dividend=board?accrueDividend(board,m,profit)||0:0
    profit=bankAmount(receipts-expenses)
    const other=dividend+lottery+(projected.liabilities||0)
    const net=profit-payment.installment-taxDue-other
    breakdown.works+=works
    breakdown.interest=bankAmount(breakdown.interest+payment.interest)
    breakdown.tax+=taxDue
    breakdown.other=bankAmount(breakdown.other+other+water+brigade+(cost.recurring||0))
    projected.liabilities=0
    projected.accounts=projected.accounts.filter(b=>b.month>m)
    minimum=Math.min(minimum,projectBalance(net))
  }
  return {months,due,minimum,bills,lastBills,breakdown}
}

// A taxable sale can change the next assessment and shareholder payout. Requote the whole
// payment from the same books each time, so neither obligation is deducted twice.
function salesToCover(s,order,cost,cashGap) {
  let receipt=cashGap
  for(let i=0;i<512;i++) {
    const {minimum}=runway(s,order,cost,receipt)
    if(minimum>=0) return receipt
    receipt=bankAmount(receipt-minimum)
  }

  // At most 18% tax and 75% distributions leave at least 7% per step. Corrupt rates
  // in an older save must not stall the UI. Show only the verified cash gap then.
  return cashGap
}

// Keep products and independently saleable components on one comparable monthly scale.
function investmentOptions(s) {
  const ready=new Set(s.objects.filter(o=>o.health!==0&&!o.stopped&&!(o.buildUntil>s.time)).map(o=>o.type))
  const options=products.map((product,id)=>{
    const order=s.contracts[id],tools=toolChains[id],cost=orderCost(s,order)
    const monthly=Math.min(demandFor(s,id),order.qty/Math.max(1,cost.months))
    const profit=cost.plan?.payment===null?0:cost.net/order.qty*monthly
    const missing=tools.filter(t=>!ready.has(t))
    const tech=productTech(id)
    const setup=(hasTech(s,tech)?0:researchQuote(s,tech).cost)+(dockMissing(s,id)?dockCost:0)
    return {id,tools,missing,tech,setup,profit,monthly,demand:order.qty}
  })
  for(const [type,department] of Object.entries(departments)) {
    const tools=machineChain(type),missing=tools.filter(t=>!ready.has(t))
    const {investment,unit}=machineQuote(s,type)
    const demand=machineProducts[type].reduce((n,id)=>n+demandFor(s,id),0)
    const monthly=Math.min(22,demand)
    const profit=(materialRate(type)*1.58*s.demand-unit)*monthly
    options.push({type,tools,missing,tech:department[2],setup:investment,profit,monthly,demand})
  }
  return options.sort((a,b)=>b.profit-a.profit)
}

// An extra bench does not speed up the original table. It needs a counterpart and a line crew.
function upgradePriority(s) {
  if(!s.job&&!s.orderQueue.length) return null
  const service=s.presses.some(p=>!p.removed&&(p.service>0||p.health<=p.threshold))
  if(service&&!count(s,'spares')) return 'spares'
  const stage=paceSetter(s)
  if(stage==='pack') return 'bench'
  if(stage==='feed') return 'press'
  return null
}
