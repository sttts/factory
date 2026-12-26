'use strict'

// Commercial calls are projections of the real books. Only the scheduler remembers a conversation.
function businessAdvice(s) {
  const calls=[]
  if(s.lost||s.design||s.trial) return calls
  function add(topic,ref,rank,face,details={}) {
    calls.push({topic,key:topic+'.'+ref,rank,face,...details})
  }
  const h=s.hilde||{},wages=payroll(s),cash=forecastCash(s,wages),board=s.listing
  if(board&&board.trust<=boardRules(board.outside).penalty) {
    add('board',board.since+'.'+board.trust,99,'ice',{board})
  }
  const broken=h.broken===s.month
  if(s.money<0||h.arrears||broken||cash.next<0) {
    const risk=broken?'broken':h.arrears?'arrears':s.money<0?'debit':'forecast'
    add('cash',risk+'.'+(s.unpaidSince??s.month),risk==='forecast'?75:96,'phone',{risk,cash})
  } else if([h.kept,h.recovered,h.paid].includes(s.month)) {
    add('recovery',s.month,65,'joy',{cash})
  }

  // The starting load is prepaid. A reminder of the bonus cannot sell that same contract.
  const job=s.job,opening=job&&!s.deliveries&&job.since===0&&job.product===s.foundingProduct
  const reminder=opening?s.guidance?.reminders?.['first.'+job.product]:undefined
  const reading=s.guidance?.call?.topic==='first'||s.guidance?.interrupted?.topic==='first'
  if(opening&&(s.month===0||s.guidance?.welcome&&job.due>=s.month||reading||reminder!==undefined)) {
    add('first',job.product,69,'listen',{job})
  }
  if(opening&&reminder===undefined&&s.network.holiday==='offen'&&s.time>=3&&s.time<2*MONTH&&s.delivered<24) {
    add('premium',job.product,62,'brow',{job,left:2*MONTH-s.time})
  }
  const plans=s.orderQueue.length?orderOutlook(s):null
  const shortage=deadlineCalls(s,add,plans)

  // Follow the invoice through settlement. Another customer's payment is not a match.
  const invoice=s.achievements?.invoice,receipt=s.achievements?.receipt
  if(receipt&&receipt.month===s.month) {
    add('payment',receipt.time,66,'proud',{receipt,cash})
  } else if(invoice&&!receipt) {
    const open=s.accounts.find(a=>a.since===invoice.time&&a.name===invoice.customer&&a.amount===invoice.amount&&
      a.product===invoice.product&&a.month===invoice.due)
    if(open) add('invoice',invoice.time,60,'listen',{invoice})
  }
  supplyCall(s,add,shortage,refillDemand(s,plans))

  // Three manual receipts teach the free switch. A salary needs a separate, live reason.
  if(routineSuggested(s,'buying')) {
    if(!s.autoBuy) add('expansion','manage.buying',67,'listen',{role:'buying',automation:true})
    else {
      const quote=buyerOpportunity(s)
      if(quote) add('expansion','buyer.compare',52,'listen',{role:'buying',quote})
    }
  }

  // Keep ordinary follow-up orders available while the owner builds the investment reserve.
  if(s.deliveries||!s.autoOrder) {
    const {committed}=purchaseBudget(s)
    const budget=s.money-orderReserve(s,cash,wages,committed)
    const turn=marketTurn(s)
    if(turn) add('order','market.'+s.month,72,'worry',turn)
    else followOnCall(s,add,budget,committed)
    if(s.deliveries) investmentCalls(s,add,committed)
  }
  return calls.sort((a,b)=>b.rank-a.rank)
}

// Follow the signed lot through queue, overlapping production and pickup. The strip takes over after expiry.
function deadlineCalls(s,add,plans) {
  const entries=orderEntries(s).filter(e=>e.left>0).sort((a,b)=>a.left-b.left)
  if(!entries.length) return
  plans??=orderOutlook(s)
  let shortage
  for(const urgent of entries) {
    const {order:o}=urgent,plan=plans.get(o)
    const outlook=deliveryRace(s,o,plan)
    if(!outlook||outlook.load===null) continue

    // The order book assumes timely replenishment. A late supplier needs one call, never a competing buy button.
    const delivery=o===s.job&&outlook.gap>=0?deliveryRescue(s,plan):null
    const race=delivery?.race||outlook
    if(race.risk!=='late') continue
    if(delivery) shortage=o.product
    const signed=o.price==null?{...o,price:o.rate}:o
    const bill=settlement(s,signed,race.load)
    let gain
    if(!delivery&&(o===s.job||o===s.runout)&&!o.extended&&!bindingOrder(o)) {
      const after=settlement(s,extendedOrder(o),race.load)
      if(!after.late&&after.income>bill.income) gain=after.income-bill.income
    }
    add('order','due.'+o.lotId+'.'+o.due,78,'worry',
      {urgent,id:o.product,race,penalty:bill.penalty,gain,...delivery})
  }
  return shortage
}

// One call per issue. A signed lot keeps its agreed price and a recovered quote needs no warning.
function marketTurn(s) {
  const [now,last]=s.sales
  if(!now?.margins||!last?.margins) return
  for(const key in now.margins) {
    if(!(now.margins[key]<0&&last.margins[key]>0)) continue
    const id=Number(key),order=s.contracts[id]
    const change=marketChanges(s,id)
    if(!change||!(change.price<0||change.material>0)||!order||order.declined||quoteTaken(s,order)||finishBudget(s,id)) continue
    const estimate=orderCost(s,order)
    if(bankAmount(estimate.net)<0&&!estimate.plan.penalty&&!estimate.plan.risk) return {id,order,estimate,change}
  }
}

// Repetition alone is not a reason to put someone on the payroll.
function managementNeed(s,role) {
  if(role==='staff') return !!staffingProposal(s)
  if(role==='production') return !!s.cart.stopped&&s.talks||s.orderQueue.length>1
  if(role==='sales') return !!s.job&&s.lines.some(l=>l.remaining>0)
  return serviceDrives(s).filter(d=>!d.removed&&!d.service&&serviceMachine(s,d)?.health<38).length>1
}

// Use the very order the candidate would place. A cheaper late lorry is not a saving.
function buyerOpportunity(s) {
  if(s.purchase||!s.vendor||s.vendor===s.embargo||executive(s,'buying')||!s.autoBuy) return
  const rule=managementPolicy(s,0)
  for(const [i,candidate] of buyerQuotes(s).entries()) {
    if(candidate.left<0) continue
    const q=buyingProposal(s,0,null,rule,i===0)
    if(!q||limitIssue(s,0,q,rule)) continue
    const difference=buyingDifference(s,q)
    if(!(difference>candidate.salary)) continue
    const quotes=materialQuotes(s,q.product,q.qty)
    if(quotes?.rows[s.vendor].usable&&quotes.onTime.some(row=>row.vendor===q.vendor))
      return {...candidate,qty:q.qty,product:q.product,vendor:q.vendor,difference}
  }
}

// Count committed road, plant and rail loads once, including a lorry still waiting at the gate.
function supplyCall(s,add,shortage,reservations) {
  const ids=new Set([s.product,...purchaseProducts(s,reservations)])
  for(const id of ids) {
    if(id==null||id===shortage||dockMissing(s,id)) continue
    const stock=stockForecast(s,id)
    const loads=incomingSupplies(s,id),next=loads[0]

    // The persistent failure alert already links to the comparison. Do not quote the bankrupt supplier.
    if(!next&&s.vendor===s.embargo) continue
    const truck=blankTruck(s,id)
    const gap=supplyGap(stock,loads)
    const {lead,missing,margin,preview,planned,pending}=purchaseWindow(s,stock,loads,reservations)
    if(pending) {
      add('supply',[id,'pending',s.deliveries].join('.'),71,'phone',
        {id,stock,lead,pending,follow:true,vendor:s.vendor})
      continue
    }
    if(stock.qty>=stock.needed) {
      if(s.purchase||next||margin===null||margin>motionSeconds(3)||s.autoBuy||supervision(s,0,'buying')) continue
      if(preview) {
        add('supply',[id,'next',s.job.since??0].join('.'),71,'phone',
          {id,stock,lead,margin,follow:true,vendor:s.vendor,faster:margin<0?timelyVendor(s,stock):undefined})
        continue
      }
    }
    if(s.purchase||missing<=0) {
      if(!next||truck&&s.lastReceipt<0&&!s.deliveries&&!gap) continue
      add('supply',[id,'road',truck?.arrives??s.month].join('.'),gap?74:25,'listen',
        {id,stock,truck,next,gap})
      continue
    }
    if(supervision(s,0,'buying')) continue
    const need=purchaseLot(s,id,missing,stock.qty)
    if(!need||margin!==null&&margin>motionSeconds(3)) continue
    const qty=Math.min(need,affordableBlanks(s,id),72)
    const cost=blankCost(s,id,qty)
    const issue=reorderIssue(s,id)
    const faster=margin<0?timelyVendor(s,stock):undefined
    if(s.autoBuy&&qty&&!issue&&faster==null) continue
    const ready=!issue&&cost<=reorderLimits(s).available
    add('supply',[id,'short',s.job?.since??s.month].join('.'),margin<=0?76:64,'phone',
      {id,stock,next,lead,margin,faster,follow:planned>0&&stock.qty>=stock.needed,
        qty:ready?qty:0,cost,vendor:s.vendor})
  }
}

// Never pledge spare capacity twice. The signed queue and standing customers have first claim.
function followOnCall(s,add,budget,committed) {
  // Warn once for this pause in production, even when the market issues another losing quote.
  if(!s.job&&s.autoOrder&&s.time-s.lastShipment>5) {
    const next=automaticFollowUp(s,true)
    if(next?.issue&&!next.estimate.plan.issue&&!next.estimate.plan.investment) {
      add('order','hold.'+s.deliveries+'.'+s.product,72,'worry',
        {id:s.product,hold:next.issue,order:next.order,estimate:next.estimate,cashGap:next.cashGap,shortfall:next.shortfall})
    }
    return
  }
  if(s.autoOrder||supervision(s,0,'sales')||s.orderQueue.length||
    s.job&&packedOnLine(s,s.job)<s.job.qty*.75) return
  const ids=new Set([s.product,...s.skills])
  for(const id of ids) {
    const order=s.contracts[id]
    if(!order||order.declined||quoteTaken(s,order)||proposalChanged(s,id)||dockMissing(s,id)) continue
    const estimate=orderCost(s,order),p=estimate.plan
    if(salesIssue(estimate)) continue
    const inputs=s.lines.length?purchaseBudget(s,order).plan:p
    const spending=openingInputs(s,id,inputs)+estimate.transport+estimate.upkeep
    if(spending>budget||p.payment==null||cashNeededUntil(s,p.payment,committed+spending)>s.money) continue
    add('order','offer.'+s.month+'.'+id,s.job?48:64,'phone',{id,order,estimate})
    break
  }
}

// Research and an operating second line precede unsolicited takeover advice. A pinned ambition wins.
function investmentCalls(s,add,committed) {
  const target=s.guideTarget
  const goal=s.ambition
  if(['paidCash','routines','reserve'].includes(target?.key)) return
  const available=recurring=>bankAmount(s.money-investmentReserve(s,{committed,recurring}))
  const budget=available(0)
  const developed=researchEvidence(s)!==undefined
  if(budget>0&&!s.research&&(!goal||goal==='invention')&&
    (goal||developed||operatingQuarter(s)>0)) {
    const firstTech=productTech(startingIndustries[s.foundingProduct??0].next)
    const pinned=target?.key==='invention'&&target.tech!=null
    const options=pinned?[target.tech]:[s.researchGoal,firstTech]
    if(!developed&&!pinned) options.push(9,...techniques.keys())
    const tech=options.find(id=>id!=null&&!hasTech(s,id)&&!waitForStandard(s,id)&&
      requirements(id).every(p=>hasTech(s,p))&&year(s)>=researchYear(s,id))
    if(tech!==undefined) {
      const {cost}=researchQuote(s,tech)
      const needed=Math.max(cost,workshopProject(s,tech,pinned?target.machine:undefined).cost)
      if(needed<=budget) add('research',tech,53,'brow',{tech,cost,remaining:bankAmount(budget-needed)})
    }
  }

  // A second vacancy cannot displace an open application. Each takeover has its own appointment.
  if(!goal||goal==='director') {
    if(!s.routines?.declined.includes('director')) {
      for(const p of allPlants(s)) {
        if(p.owned&&!p.director&&available(directorSalary(p))>=0)
          add('expansion','manage.director.'+p.id,51,'listen',{role:'director',site:p.id})
      }
    }
    if(!goal) for(const role of Object.keys(executiveNames)) {
      if(role==='buying'||!routineSuggested(s,role)||executive(s,role)) continue
      if(role==='sales'&&!s.autoOrder||role==='technical'&&!routineStatus(s).care) continue
      if(!managementNeed(s,role)) continue
      const wage=Math.max(...executiveNames[role].slice(1).map(person=>person[3]))
      if(available(wage)>=0) add('expansion','manage.'+role,51,'listen',{role})
    }
  }
  const lines=productiveLines(s)
  if(!s.remodel&&s.lastBill&&lines&&s.lines.length===lines-1&&
    ((!goal||goal==='parallel'||goal==='expansion')&&lines===1||goal==='third'&&lines===2)) {
    const growth=target?.key==='parallel'||target?.key==='expansion'
    const q=growth?expansionQuote(s):lines===1?expansionBudget(s,s.product):parallelBudget(s,target?.product)
    if(q&&parallelReady(s,q)) {
      add('expansion','parallel.'+lines,46,'proud',{parallel:q,cost:q.cost})
    }
  }
  if(goal==='retrofit'||goal==='modernize'||!goal&&!s.firstRetrofit&&target?.key!=='invention') {
    for(const machine of activeMachines(s)) {
      const upgrade=retrofitQuote(s,machine,true)
      if(target?.machine&&upgrade?.key!==target.machine) continue
      if(upgrade?.status!=='ready'||upgrade.price>budget) continue
      add('expansion','upgrade.'+upgrade.key+'.'+upgrade.stage,44,'listen',{upgrade})
      break
    }
  }
  if((goal==='stake'||goal==='control'||!goal&&!controlledPlants(s))&&developed&&provenPair(s)&&operatingQuarter(s)>0) {
    const candidates=s.network.plants.filter(p=>p.open&&!p.owned&&!p.offer&&(!target?.site||target.site===p.id))
    const plant=candidates.sort((a,b)=>stakeValue(a,51-holding(a))-stakeValue(b,51-holding(b)))[0]
    if(plant) {
      const points=goal==='control'?51-holding(plant):1
      const cost=stakeValue(plant,points)
      if(cost<=available(points+holding(plant)>=51?siteFor(plant).fee:0)) {
        add('expansion','stake.'+plant.id+'.'+holding(plant),42,'brow',{plant,points,cost})
      }
    }
  }
}

// A real call about an overdraft makes a later recovery meaningful even without visiting reception.
function recordBusinessCall(s,item) {
  if(item.topic!=='cash'||s.money>=0||s.hilde?.call||s.hilde?.promise!==undefined) return
  const h=s.hilde??={}
  h.call={month:s.month,key:h.excused?'again':h.called?'return':'first'}
  h.called=true
}
