'use strict'

// Recognition follows the evidence, even when the owner is reading a different chapter.
const independenceGoals=['routines','reserve','invention','modernize','cover','doubleOutput']
const growthGoals=['expansion','parallel','paidDuo','capital']
const expansionGoals=['secondSite','siteDelivery','siteProfit']
const empireGoals=['chain','marketLead','managedPair','magnate']
const chapters=[
  {title:'Die ersten Gewinne',finalGoal:'paidStreak',goals:['layout','order','supply','care','paidStreak']},
  {title:'Auf eigenen Beinen',needs:independenceGoals,goals:independenceGoals},
  {title:'Der wachsende Betrieb',needs:growthGoals,goals:[...growthGoals,'buffer']},
  {title:'Vom Werk zum Konzern',finalGoal:'siteProfit',goals:expansionGoals},
  {title:'Aufstieg zum Factory Tycoon',finalGoal:'magnate',goals:empireGoals}
]
const learningGoals=new Set(chapters.flatMap(c=>c.goals))
const chapterTitles={
  ...lessonTitles,
  paidProfit:'Zurück im Plus',paidStreak:'Kein Zufallstreffer',paidCash:guideTitles.paidCash,
  businessStreak:'Drei Aufträge in Folge mit Gewinn.',
  paidDuo:'Zusammen rentabel',choice:'Eine eigene Entscheidung mit Wirkung',course:'Lehrgang abgeschlossen',
  delegated:'Einkauf in guten Händen',operated:guideTitles.operated,selfFunded:'Aus eigener Kraft',
  noOverdraft:'Liebling der Hausbank',resilient:'Krisenfest'
}
chapters.forEach((c,i)=>{
  c.key='chapter'+(i+1)
  chapterTitles[c.key]=c.title
})
for(const key of Object.keys(chapterTitles)) achievementKeys.add(key)

function chapterGoals(c,certificate) {
  // Show only what the original certificate proved, even after the curriculum grows.
  if(c.key==='chapter2'&&certificate?.required!=null) return ['reserve']
  if(c.key==='chapter2'&&certificate&&!certificate.lessons) return independenceGoals.slice(0,4)
  if(c.key==='chapter3'&&certificate&&!certificate.lessons) return ['series','parallel','paidDuo','capital']
  if(c.key==='chapter4'&&certificate&&!certificate.site) return ['operated']
  if(c.key==='chapter4'||c.key==='chapter5') return c.goals
  return c.finalGoal?[c.finalGoal]:c.needs
}

// A public catalogue removes the lab requirement without fabricating a research receipt.
// Keep paid work in progress, even if its design becomes public before the last experiment.
function lessonWaived(s,key) {
  return key==='invention'&&!s.research&&year(s)>=lastStandardYear&&!careerDone(s,key)
}

// The opening lessons have no newspaper certificate. Keep their firsts independent
// of the current floor layout. Deliveries already have a durable practice counter.
function recordWorkshopLesson(s,key) {
  if(s.trial||s.design||s.lost) return
  const learned=s.workshopLessons??={}
  learned[key]=true
}

function lessonSatisfied(s,key) {
  if(s.workshopLessons?.[key]===true) return true
  if(key==='supply') return !!(s.purchasesLearned||s.careerChoices?.supply||careerDone(s,'buying'))
  if(key==='capital') return careerDone(s,'chapter3')

  // A working second line is stronger evidence than an estimate, even if it predates the lesson.
  if(key==='expansion'&&careerDone(s,'parallel')) return true
  if((key==='expansion'||key==='parallel')&&(careerDone(s,'paidDuo')||careerDone(s,'chapter3'))) return true
  return careerDone(s,key)||lessonWaived(s,key)
}

// Keep the first thousand as a milestone. The lesson needs both results on the same day.
function growthFinanced(s) {
  return tradingWindow(s,6,'profit')>0&&earnedWealth(s)>=1000
}

function capitalScore(s) {
  const earned=earnedWealth(s)
  return earned<1000?unitMark(earned)+' / 1.000 M':periodBalance(s,6,'profit')
}

function activeChapter(s) {
  if(careerDone(s,'magnate')||careerDone(s,'chapter5')) return chapters.length-1
  const i=chapters.findIndex(c=>!careerDone(s,c.key))
  return i<0?chapters.length-1:i
}

function noteCareerChoice(s,key,facts) {
  if(s.trial||s.design||s.lost) return
  const proof={...facts,key,time:s.time,month:s.month}
  const choices=s.careerChoices??={}
  choices[key]=proof
  if(!s.careerChoice) {
    s.careerChoice=proof
    careerFirst(s,'choice',{...facts,decision:key})
  }
}

// Freeze a compact payment trail. The rolling book will eventually drop even the winning receipts.
function careerPayments(rows) {
  return rows.map(({lotId,paid,product,customer,qty,cost,margin,line})=>({lotId,paid,product,customer,qty,cost,margin,line}))
}
function workshopCashFacts(s,rows) {
  const net=paidWindow(s,rows)
  if(!(net>0)) return
  const [last]=rows
  const payments=careerPayments(rows).map((r,i)=>({...r,source:rows[i].source,change:paymentChange(rows[i])}))
  const source=rows.every(r=>r.source===last.source)?last.source:'mixed'
  return {product:last.product??s.product,customer:last.customer??'',source,qty:3,net,payments}
}
function onCareerSettlement(s,row) {
  const {lotId,product,customer,line,margin}=row
  const subject={product:product??s.product,customer:customer??''}
  if(profitableSeries(s,row))
    careerFirst(s,'series',{...subject,lotId,line,qty:row.qty,amount:margin/100})
  if(margin>0) {
    careerFirst(s,'paidProfit',{...subject,lotId,line,amount:margin/100})
    const pair=!careerDone(s,'paidDuo')&&paidPair(s)
    if(pair) careerFirst(s,'paidDuo',{product,payments:careerPayments(pair)})
  }

  // The final lesson itself closes the workshop. No margin, month or reserve check follows it.
  if(followUpOrder(row)&&!careerDone(s,'paidStreak')) {
    const facts=workshopCashFacts(s,workshopPayments(s))
    if(facts) {
      careerFirst(s,'paidStreak',facts)
      careerFirst(s,'chapter1',subject)
    }
  }
  const net=paidWindow(s)
  if(net>0&&(!careerDone(s,'paidCash')||s.guideTarget?.key==='paidCash'))
    careerFirst(s,'paidCash',{...subject,amount:net/100,payments:careerPayments(s.settlements.rows.slice(0,3))})
}

function operatingSite(s,p,action,qty) {
  if(!p?.owned||holding(p)<51||!qty||s.trial||s.design||s.lost) return
  const facts={action,qty,directed:!!p.director}
  p.firstOperation??={...facts,month:s.month}
  const site=careerSite(p)
  if(action==='produce'&&!site.raw) facts.eventId=occasionId('product',{
    product:site.product,qty:(s.editions?.made[site.product]||0)+1
  })
  careerFirst(s,'operated',{...site,...facts})
}

// Re-evaluate the cost calendar on a new posting or commitment, once a day for changing stock.
const closingChecks=new WeakMap()
function closingChanged(s) {
  const prior=closingChecks.get(s),day=Math.floor(s.time)
  const sequence=s.settlements.sequence
  if(prior&&prior.sequence===sequence&&prior.day===day&&prior.revision===s.revision&&prior.money===s.money&&
     prior.job===s.job&&prior.queue===s.orderQueue.length&&prior.lines===s.lines.length&&
     prior.skills===s.skills.length&&prior.debt===s.debt&&prior.vendor===s.vendor) return false
  closingChecks.set(s,{day,sequence,revision:s.revision,money:s.money,job:s.job,queue:s.orderQueue.length,
    lines:s.lines.length,skills:s.skills.length,debt:s.debt,vendor:s.vendor})
  return true
}

// Count effective settings, not the switch hidden behind an advisory mandate.
function routineEnabled(s,role,value) {
  const mode=supervision(s,0,role)
  return mode?mode===2:!!value
}
function automaticSales(s) {
  return routineEnabled(s,'sales',s.autoOrder)
}
function routineStatus(s) {
  const buy=routineEnabled(s,'buying',s.autoBuy),orders=automaticSales(s)
  const main=workshopMotors(s)
  const productsInWork=[...(s.job?[s.product]:[]),...s.lines.filter(l=>l.remaining).map(l=>l.product)]
  const tools=serviceDrives(s).filter(drive=>{
    const o=serviceMachine(s,drive)
    return o&&!o.removed&&!(o.buildUntil>s.time)&&(main.includes(drive)||
      drive.points&&(drive.remaining||drive.done)||
      departments[o.type]&&!o.stopped&&productsInWork.some(product=>machineProducts[o.type].includes(product)))
  })
  const missing=tools.filter(o=>!careEnabled(s,o)||careAuthority(s,o)===1)
  const total=tools.length,maintained=total-missing.length
  const care=total>0&&maintained===total
  return {buy,orders,care,maintained,total,machine:missing[0]||tools[0],tools,count:Number(buy)+Number(orders)+Number(care)}
}

// Read the permanent posts even while a floater is standing in for an operator on a break.
function workshopCover(s) {
  const eligible=w=>w&&department(w)==='Fertigung'&&coversWorkshop(s,w)&&!w.sick&&!w.training&&
    w.onDuty!==false&&withoutStation(s,w)
  const operators=s.presses.slice(0,2).map((p,i)=>{
    const w=regular(s,i)
    if(!p.removed&&!(p.buildUntil>s.time)&&eligible(w)) return w
  })
  if(operators[0]===operators[1]) operators[1]=null

  // Packing help and a break cover keep the post free. A sealed aisle prevents real cover.
  const spare=s.workers.find(w=>{
    if(!(w.post<0&&w.onDuty&&w.agent)||w.entryAt!=null||s.posts.includes(w.serial)||
      !eligible(w)||!availableForRelief(s,w)) return false
    const m=mapOf(s)
    if(m.partJobs?.has(w.serial)) return false
    return operators.every((_,i)=>{
      const dest=cell(...stationPoint(s,i))
      return m.costs[dest]&&flow(m,dest)[cell(w.agent.x,w.agent.y)]<65535
    })
  })
  return {operators,spare,count:operators.filter(Boolean).length+Number(!!spare)}
}

// Keep exact pack times until the first qualifying 90-day run. Counting from the
// dispatched lot preserves the final packs when production has already switched.
const workshopDays=90,workshopTarget=100

// The left edge is open. Allow for rounding across 10,800 ticks at normal speed.
function recentWorkshopPack(now,time) {
  return now-time<workshopDays-1e-7
}
function workshopOutput(s) {
  const count=s.achievements?.doubleOutput?.qty??s.workshopPacks?.reduce((n,t)=>n+Number(recentWorkshopPack(s.time,t)),0)??0
  return {count,target:workshopTarget}
}
function recordWorkshopOutput(s,product) {
  if(careerDone(s,'doubleOutput')) return
  const packs=s.workshopPacks??=[]
  while(packs.length&&!recentWorkshopPack(s.time,packs[0])) packs.shift()
  packs.push(s.time)
  if(packs.length<workshopTarget) return
  careerFirst(s,'doubleOutput',{product,qty:packs.length,since:packs[0]})
  delete s.workshopPacks
}

// Recheck shifts daily and immediately after a staffing change, without scanning large rosters per frame.
const coverChecks=new WeakMap()
function checkWorkshopCover(s,force) {
  if(careerDone(s,'cover')) return
  const day=Math.floor(s.time),last=coverChecks.get(s),posts=s.posts
  if(!force&&last?.day===day&&last.revision===s.revision&&last.posts===posts) return
  coverChecks.set(s,{day,revision:s.revision,posts})
  const {spare,count}=workshopCover(s)
  if(count===3) careerFirst(s,'cover',{serial:spare.serial,name:spare.name,qty:count})
}

// Evaluate the final state of an action or a tick. The reserve clock also runs between statements.
function checkIndependence(s,force=false) {
  if(s.trial||s.design||s.lost) return
  checkWorkshopCover(s,force)
  if(!careerDone(s,'routines')&&routineEnabled(s,'buying',s.autoBuy)&&automaticSales(s)) {
    const {count,total}=routineStatus(s)
    if(count===3) careerFirst(s,'routines',{qty:total})
  }
  checkReserve(s,force)
  if(force) checkExpansion(s)

  // A good stroke or a switch can finish a chapter without changing the order, date or till.
  if(careerDone(s,'chapter1')) checkRequirements(s,chapters[1])
}

// Capture the cheapest viable plan, never the player's later product selection.
function checkExpansion(s) {
  if(s.trial||s.design||s.lost||s.remodel||s.lines.length||lessonSatisfied(s,'expansion')) return
  if(s.money<expansionBase(s)) return
  const q=expansionQuote(s)
  if(q&&s.money>=q.required) careerFirst(s,'expansion',{product:q.lot.product,amount:s.money,required:q.required})
}

function checkRequirements(s,c) {
  if(careerDone(s,c.key)||!c.needs.every(key=>key==='capital'?growthFinanced(s):lessonSatisfied(s,key))) return
  const proof=c.needs.map(key=>s.achievements?.[key]).find(e=>e?.time===s.time&&e.eventId)
  const facts={lessons:c.needs.length}
  if(proof) facts.eventId=proof.eventId
  if(c.key==='chapter3') Object.assign(facts,{amount:earnedWealth(s),halfYear:tradingWindow(s,6,'profit')})
  careerFirst(s,c.key,facts)
}

function checkChapters(s) {
  if(s.trial||s.design||s.lost) return
  checkIndependence(s)
  const closing=closingChanged(s)
  if(closing) {
    checkExpansion(s)
    checkRequirements(s,chapters[2])
    checkSiteLedger(s)
    checkMarketLead(s)

    // Opening the site and proving a delivery are already part of the site result.
    const result=s.achievements?.siteProfit
    if(result&&careerDone(s,'chapter3')&&!careerDone(s,'chapter4'))
      careerFirst(s,'chapter4',{site:result.site,works:result.works,eventId:result.eventId})
  }
  syncCareerGoal(s)
}

// The star and both career views switch from receipt count to the actual cash result together.
function paymentProgress(s,rows) {
  const net=paidWindow(s,rows),progress=Math.min(3,rows.length)
  return {progress,score:net==null?progress+' / 3':(net>0?'+':'')+unitMark(net/100)}
}

// The oldest of three payments drops out when the next one arrives. Keep intervening costs.
function carriedOperating(s,rows=s.settlements.rows) {
  return s.settlements.operating-(rows[1]?.before??0)
}

// A paid invoice is cash. A margin includes costs which may have left the till much earlier.
// Project only the next receipt, using the same dated operating bills as the investment quote.
function paymentOutlook(s,rows=s.settlements.rows,invoice=s.accounts.reduce((a,r)=>!a||r.month<a.month?r:a,null)) {
  const count=Math.min(3,rows.length+(invoice?.instalment?0:1))
  const order=s.job||s.orderQueue[0]||automaticOrder(s,s.product)
  let due,direct,customer,product
  if(invoice) {
    due=invoice.month
    direct=invoice.amount
    customer=invoice.name
    product=invoice.product
  } else {
    if(order.internal) return
    const {plan,transport,upkeep}=orderCost(s,order)
    if(plan.issue||plan.payment==null) return
    due=plan.payment
    direct=plan.payable-openingInputs(s,order.product,plan)-transport-upkeep
    customer=order.name
    product=order.product
  }

  // Invoices settle at opening before payroll. A spot sale occurs after the opening bills.
  const calendar=runway(s,null,{plan:{payment:due},materials:0,transport:0,upkeep:0})
  const after=invoice||!order.spot?calendar.lastBills:0
  const bills=calendar.bills-after
  const incoming=Math.round(direct*100)
  const posted=carriedOperating(s,rows)
  return {due,product,customer,posted,incoming,bills,after,net:posted+incoming-bills,count,invoice:!!invoice}
}

// The closed-period view has a signed shortfall. Six statements alone cannot imply success.
function periodBalance(s,n,field) {
  const amount=tradingWindow(s,n,field)
  if(amount!=null) return (amount>0?'+':'')+unitMark(amount)
  const closed=Array.from({length:n},(_,i)=>s.history?.[i]).filter((item,i)=>
    item?.month===s.month-i-1&&!item.incomplete&&Number.isFinite(item[field])).length
  return closed+' / '+n+' · —'
}

function validateChapters(s,fail) {
  const learned=s.workshopLessons
  if(learned!==undefined&&(!learned||typeof learned!=='object'||Array.isArray(learned)||
     Object.keys(learned).some(k=>!['flow','layout','order','care'].includes(k)||learned[k]!==true))) fail()
  for(const p of [...s.presses,...s.objects,...s.lines]) {
    if(p.manualService!==undefined&&(p.manualService!==true||!(p.service>0))) fail()
  }
  if(s.lessonSerial!==undefined&&(!Number.isSafeInteger(s.lessonSerial)||s.lessonSerial<1)) fail()
  if(s.autoSupply!==undefined&&(!Number.isSafeInteger(s.autoSupply)||!products[s.autoSupply])) fail()
  const validLesson=id=>Number.isSafeInteger(id)&&id>0&&id<=s.lessonSerial
  if(s.purchase?.practice===true||s.purchase?.lesson!==undefined) {
    const lesson=s.purchase.lesson
    if(s.purchase.practice!==true||!lesson||lesson.auto!==true&&!validLesson(lesson.id)||
       lesson.finished!==undefined&&lesson.finished!==true) fail()
  }
  for(const order of [s.runout,s.job,...s.orderQueue,...s.lines,...s.proposals||[]]) {
    if(order?.lessonId!==undefined&&!validLesson(order.lessonId)) fail()
  }
  const validDay=t=>Number.isFinite(t)&&t>=0&&t<=s.time
  const validChoice=(v,key)=>v?.key===key&&validDay(v.time)&&Number.isSafeInteger(v.month)&&v.month>=0&&
    v.month<=s.month&&Number.isSafeInteger(v.product)&&!!products[v.product]&&(
    key==='order'?Number.isSafeInteger(v.lotId)&&v.lotId>0&&v.amount>0:
    key==='supply'?Number.isSafeInteger(v.qty)&&v.qty>0:
    key==='layout'&&Number.isFinite(v.before)&&v.before>=0&&Number.isFinite(v.after)&&v.after>v.before)
  if(s.careerChoices!==undefined) {
    if(!s.careerChoices||Array.isArray(s.careerChoices)||typeof s.careerChoices!=='object') fail()
    for(const [key,v] of Object.entries(s.careerChoices)) if(!validChoice(v,key)) fail()
  }
  if(s.careerChoice!==undefined&&(!validChoice(s.careerChoice,s.careerChoice?.key)||
     !s.careerChoices?.[s.careerChoice.key])) fail()
  for(const e of Object.values(s.achievements||{})) {
    if(e.payments===undefined) continue
    if(!Array.isArray(e.payments)||e.payments.length!==(e.key==='paidDuo'?2:3)) fail()
    if(e.key==='paidStreak'&&e.net!==undefined&&(!Number.isSafeInteger(e.net)||e.net<=0||
       !e.payments.every(r=>Number.isSafeInteger(r?.change))||e.payments.reduce((n,r)=>n+r.change,0)!==e.net)) fail()
    const seen=new Set()
    for(const r of e.payments) {
      if(!Number.isSafeInteger(r?.lotId)||r.lotId<=0||seen.has(r.lotId)||!validDay(r.paid)||r.paid>e.time||
        r.product!==null&&(!Number.isSafeInteger(r.product)||!products[r.product])||
        r.customer!==null&&typeof r.customer!=='string'||
        r.qty!=null&&(!Number.isSafeInteger(r.qty)||r.qty<0)||
        r.cost!=null&&(!Number.isSafeInteger(r.cost)||r.cost<0)||
        !(Number.isSafeInteger(r.margin)||r.margin===null)) fail()
      seen.add(r.lotId)
    }
  }
}
