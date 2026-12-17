'use strict'

// Only call for help when the player can act. Routine refills, repairs and freight need no intervention.
function workProblem(s,report) {
  if(s.incident||s.strike) return

  // A deferred automatic order has no machine stop to flag the overdrawn account.
  if(!s.job&&s.money<0) return remedyFor(s,'Zu wenig Geld')
  if(s.job&&dockMissing(s,s.product)) return remedyFor(s,'Baudock fehlt')
  if(s.job&&!s.job.legacyFinish&&!usesFoundingLine(s)&&!installedFinish(s)) {
    const [name,cost]=buildables[finishType(s.product)]
    return {title:'Fehlt · '+name,tip:products[s.product].name+' · '+mark(cost),label:'Fertigung planen',action:'finishPlan:'+s.product}
  }

  // Prefer the same root as the heatmap. A truck already en route needs no second purchase.
  const root=(report||productionDiagnosis(s)).primary
  if(root?.kind==='delivery'&&root.incoming) {
    // Let routine unloading finish quietly. A persistent delay has one route to the truck.
    if(root.age<5||root.incoming.left<5) return
    return {title:root.reason,tip:products[root.product].material+' · '+dealClock(root.incoming.left),
      label:'Engpässe',action:'problem:'+root.id}
  }
  if(root) {
    if(isFinisher(root.target?.type)) return {title:root.reason,tip:buildables[root.target.type][0],
      label:'Engpässe',action:'problem:'+root.id}
    const lead=remedyFor(s,root.reason)
    if(lead) return lead
    if(root.line||root.kind==='material') return {title:root.reason,tip:'Materialfluss & Engpässe',
      label:'Engpässe',action:'problem:'+root.id}
  }
  for(const [,reason] of productionStops(s)) {
    const issue=remedyFor(s,reason)
    if(issue) return issue
  }
}
function remedyFor(s,reason) {
  if(reason==='Nachschub aus dem Lager fehlt') return
  const issue=(action,label,tip,title=reason)=>({action,label,tip,title})
  if(reason==='Durchgang blockiert') {
    return issue('find','Wagen zeigen',s.chatting?'Eine zweite Tür verkürzt den Umweg.':'Transportweg zum Packtisch blockiert.')
  }
  if(reason==='Abholung fehlt') return issue('panel:shipping','Versand','Erst die Abnahme prüfen. Mehr Lager bindet Kapital.')
  if(reason==='Packtisch voll') return issue('panel:table0','Packtisch','Erst die Abnahme prüfen. Mehr Lager bindet Kapital.')
  if(reason==='Wartet auf freien Weg'&&s.lift.blocked) return issue('panel:shipping','Versand','Zugang fehlt')
  if(reason==='Wartet auf freien Weg'||reason.endsWith('Zugang fehlt')) {
    const index=Math.max(0,s.presses.findIndex(p=>p.state===reason||reason.startsWith(p.name)))
    return issue('panel:press'+index,s.presses[index].name,'Zugang fehlt')
  }
  if(reason==='Baudock fehlt') return issue('followGoal:dock','Baudock · '+mark(dockCost),'Erst mit Baudock bestellt der Einkauf Material für das Schiff.')
  if(reason==='Abgase'&&!clearingAir(s)) return issue('followGoal:air','Abluft','Absaugung über Leitungen an einen Schornstein anschließen.')
  if(reason.startsWith('Fehlt · ')) return issue('panel:parts','Vorfertigung','Stelle die fehlenden Teile her oder schalte den Zukauf ein.')
  if(reason==='Zulieferer wartet auf Geld'||reason==='Zu wenig Geld') return issue('panel:bank','Hausbank','Prüfe die nächsten Zahlungseingänge und deinen Kreditrahmen.')
  if(reason==='Zu wenig Lagerplatz') return issue('panel:storage','Lager','Verkaufe freie Bestände oder erweitere das Lager.')
  if(reason==='Lieferant gesperrt') return issue('followGoal:market','Zum Einkauf','Wechsle zu einem anderen Lieferanten.')
  if(reason==='Rohmaterial fehlt') return issue('followGoal:market','Zum Einkauf','Bestelle Nachschub für die laufende Serie.','Material fehlt')
  if(reason==='Liefermenge zu klein') return issue('followGoal:market','Zum Einkauf','Neue Angebote gibt es am Monatsanfang.')
  if(reason.endsWith('unbesetzt')||reason==='Fahrer fehlt') return issue('panel:crew','Zur Belegschaft','Besetze den freien Arbeitsplatz.')
  const press=s.presses.findIndex(p=>reason.startsWith(p.name+' · '))
  if(press>=0&&(s.presses[press].removed||!s.presses[press].health&&!s.presses[press].service)) {
    const p=s.presses[press]
    return issue('panel:press'+press,p.name,p.removed?'Der Auftrag wartet auf eine Ersatzmaschine.':'Zeit für eine Wartung.')
  }
}

function problemCard(s,problem=workProblem(s)) {
  if(!problem) return ''
  const door=problem.action==='find'&&s.chatting&&canAddDoor(s)
  return '<section class="work-problem"><strong>'+problem.title+'</strong>'+paragraph(problem.tip)+
    group(door?button('Tür und Pausen vergleichen','compareDoor',!!s.remodel):'',button(problem.label,problem.action),guideView(s,problem))+otherStops(s,problem)+'</section>'
}

// Completed pairs, boxes and deliveries are cumulative counts of the same order.
function orderSteps(s) {
  const pairs=Math.min(...activeStations(s).map(p=>p.made))
  const boxes=s.packed+s.lift.load+s.delivered
  const counts=[[finishingLine(s)?.done||'Gepresst',pairs],['Verpackt',boxes],['Verladen',s.delivered]]
  return '<div class="order-steps">'+counts.map(([label,qty])=>
    '<div><small>'+label+'</small><b>'+qty+'</b>'+meter(100*qty/s.job.qty)+'</div>').join('')+'</div>'
}

function canAddDoor(s) {
  return singlePassage(s)&&s.money>=DOOR_COST
}

// The model selects a subject at founding, by explicit request or on proof of completion.
// Resolve its current terms here without changing that choice, even during an alarm.
function selectedGoal(s,choices) {
  const saved=s.guideTarget
  const key=currentGoalKey(s)
  const {product,customer,site,machine,tech}=saved
  const goal={key,title:guideTitles[key],score:'0 / 1',subject:saved}
  const missing=reason=>({...goal,missing:reason,score:'—'})
  const expired=()=>missing('Dieses Angebot ist abgelaufen. Das Ziel bleibt gespeichert.')
  const gone=()=>missing('Dieses Ziel ist hier nicht mehr erreichbar. Wähle ein anderes Ziel.')
  const count=(n,total)=>({...goal,score:n+' / '+total,progress:n})
  if(Object.hasOwn(workshopTitles,key)) return {...goal,score:''}
  if(key==='routines') return count(routineStatus(s).count,3)
  if(key==='reserve') return count(Math.floor(reserveStatus(s).days/MONTH),3)
  if(key==='layout') return {...goal,...passageLesson(s)}
  if(key==='buffer') {
    const offer=packingBufferGoal(s)
    return offer&&product===s.product?{...goal,...offer}:gone()
  }
  if(key==='capital') return {...goal,score:capitalScore(s)}
  if(key==='choice') return goal
  if(key==='duo') return productiveLines(s)>=2?count(duoProgress(s),2):gone()
  if(key==='gain') return {...goal,score:'+20 %'}
  if(key==='punctual') return count(s.onTime||0,5)
  if(key==='paidDuo') return productiveLines(s)>=2?count(paidDuoProgress(s,true),2):gone()
  if(key==='operated') {
    const plant=plantAt(s,site)
    return plant?.owned?{...goal,plant}:gone()
  }
  if(key==='record') return {...goal,score:''}
  if(key==='paidCash'||key==='paidStreak') {
    const rows=key==='paidStreak'?personalWindow(s):s.settlements.rows
    return {...goal,...paymentProgress(s,rows)}
  }
  if(key==='automatic') return count(s.job?.autoPacks||0,automaticLot)
  if(key==='buying') return count(s.purchasesLearned||0,3)
  if(key==='brand') return s.skills.includes(product)?{...goal,id:product}:gone()
  if(key==='invention'||key==='modernize') {
    const project=key==='invention'?workshopProject(s,tech,machine):modernizationPlan(s,machine)
    const progress=project.phase==='running'?Math.floor(100*researchProgress(s)):0
    const score=project.phase==='running'?progress+' %':project.phase==='building'?'Umbau':
      project.phase==='trial'?'Probelauf':project.phase==='ready'?'Ausbau':''
    return {...goal,tech:project.tech,project,progress,score}
  }
  if(key==='retrofit') {
    const o=machineByKey(s,machine)
    const upgrade=o&&retrofitQuote(s,o,true)
    if(!upgrade||upgrade.stage+1!==saved.stage) return gone()
    return {...goal,upgrade}
  }
  if(key==='regular'||key==='loyal') {
    if(!customer) return gone()
    const signed=[s.job,...s.orderQueue].find(o=>o&&!o.internal&&!o.spot&&o.name===customer)
    const repeat=s.skills.map(id=>s.contracts[id]).find(o=>o.name===customer&&!o.declined&&!quoteTaken(s,o))
    if(saved.offer&&!signed&&(saved.offer.month!==s.month||repeat?.product!==saved.offer.product)) return expired()
    const qty=s.network.clients[customer]?.orders||0
    const score=key==='regular'?count(qty,2):count(Math.max(0,qty-1),3)
    return {...score,customer,signed,repeat}
  }
  if(key==='series') {
    const series=nextSeriesGoal(s,product)
    return series?{...series,...goal}:gone()
  }
  if(key==='parallel'||key==='third') {
    const pending=s.lines.find(l=>!l.done)
    if(key==='third'&&pending&&pending.product!==product) return gone()
    const id=pending?.product??product
    return s.skills.includes(id)?{...count(productiveLines(s),key==='parallel'?2:3),id}:gone()
  }
  if(key==='control'||key==='stake') {
    const p=plantAt(s,site)
    if(!p||p.owned) return gone()
    const shares=holding(p)
    const title=key==='control'&&saved.next?'Nächste Mehrheit':goal.title
    return {...goal,title,score:shares+' / '+(key==='control'?51:1)+' %',progress:shares,
      expansion:{p,price:stakeValue(p,51-shares)}}
  }
  if(key==='stable') return {...goal,score:periodBalance(s,6,'profit')}
  if(key==='quarter') {
    const amount=operatingQuarter(s)
    return {...goal,score:amount==null?'— M':unitMark(amount)}
  }
  if(key==='lead'||key==='director'||key==='link') {
    const p=site!=null&&plantAt(s,site)
    if(key!=='lead'&&!p?.owned) return gone()
    const race=key==='lead'?marketRace(s,product):marketChallenge(s)
    const owned=allPlants(s).filter(p=>p.owned)
    const personal=key==='director'?p:owned.find(p=>!p.director)
    if(key==='director'&&p.director) return gone()
    const connection=missingConnection(s,key==='link'?[p]:owned)
    if(key==='link'&&(!connection||['from','to','material'].some(k=>connection.route[k]!==saved[k]))) return gone()
    const score=key==='lead'?race.qty+' / '+(race.units+1):goal.score
    return {...goal,score,comparison:{race,personal,connection}}
  }
  const option=(choices||careerOptions(s)).get(key)
  return option?{...goal,...option}:gone()
}

function nextGuideGoal(s,choices) {
  const goal=selectedGoal(s,choices)
  return goal.missing?goal:fundedGoal(s,goal)
}
function fundedGoal(s,goal) {
  const funding=goalFunding(s,goal)
  if(!funding) return goal
  const {line,required}=funding

  // Keep the counter in its own units. The next step and cost belong inside the window.
  const waiting=need=>({...goal,aim:goal.title,need,funding})
  if(line&&line.wins<2) return waiting('proof')
  if(line?.proof) return waiting(line.proof)
  if(funding.profit<=0) return waiting('profit')
  if(s.money<required) return waiting('cash')
  if(line?.land) return waiting('land')
  if(line&&line.staff<lineJobs.length) return waiting('staff')
  return {...goal,funding}
}

// A free visit, an order already being made and a running project require no new commitment.
function goalFunding(s,goal) {
  const {key,expansion,comparison}=goal
  if(key==='invention'||key==='modernize') {
    const p=goal.project||(key==='invention'?workshopProject(s,goal.tech):modernizationPlan(s,goal.machine))
    if(!p.cost) return
    return {price:p.price,research:p.research,required:bankAmount(investmentReserve(s)+p.cost)}
  }
  const studies=new Set()
  function study(id) {
    for(const step of researchPath(s,id).steps) if(step!==s.research?.id) studies.add(step)
  }
  let price=0,recurring=0,lot,upgrade
  if(key==='parallel'||key==='third') {
    if(s.lines.some(l=>!l.done)||s.presses.some(p=>p.removed)) return
    const line=parallelBudget(s,goal.id)
    return {line,required:line.required,price:line.cost,profit:line.profit}
  }
  if(key==='research') study(goal.tech??guideResearch(s))
  if(key==='automatic'&&!packingMachine(s)) {
    study(9)
    if(!count(s,'conveyor')) price=buildables.conveyor[1]
  }
  if(key==='retrofit') {
    // Match the individual station that the goal opens. A running installation has already been paid.
    upgrade=goal.upgrade||upgradeCandidate(s)
    if(upgrade?.status==='working') return
    if(upgrade) {
      price=upgrade.price
      upgrade.missing.forEach(study)
    }
  }
  if(key==='control') {
    price=expansion.price
    recurring=siteFor(expansion.p).fee
  }
  if(key==='stake') price=stakeValue(expansion.p,1)
  if(key==='director') recurring=directorSalary(comparison.personal)
  if(key==='link') recurring=tripPrice(s,1)
  if(key==='regular'&&!goal.signed&&goal.repeat) lot=goal.repeat
  if(key==='series'&&!goal.order&&!goal.sold) {
    study(productTech(goal.id))
    lot=marketLot(s,goal.id)
  }
  if(key==='duo'||key==='paidDuo'&&!currentLotLinks(s).length) {
    const side=s.lines.find(l=>l.remaining)||s.lines.find(l=>l.done)
    if(!side||[s.job,...s.orderQueue,...s.lines.filter(l=>l.remaining)].some(o=>o&&!o.internal&&o.product!==side.product)) return
    const id=otherLineProduct(s,side)
    if(id===undefined) study(guideResearch(s))
    else lot=marketLot(s,id)
  }
  if(!lot&&!price&&!recurring&&!studies.size) return

  // Price the smallest viable lot. A profitable contract must cover its own inputs, even if a smaller spot sale would cost less.
  const {committed,plan}=purchaseBudget(s,lot)
  let profit,payment,routine=false
  if(lot) {
    let estimate=orderCost(s,lot,plan)
    if(lot.spot&&estimate.net<=0) {
      const quote=automaticOrder(s,lot.product)
      if(!quote.spot) {
        const alternative=orderCost(s,quote,purchaseBudget(s,quote).plan)
        if(alternative.net>estimate.net) estimate=alternative
      }
    }
    price=estimate.plan.investment+openingInputs(s,lot.product,estimate.plan)+estimate.transport+estimate.upkeep
    profit=estimate.net
    payment=estimate.plan.payment
    routine=!estimate.plan.investment&&!studies.size
  }
  const research=[...studies].reduce((sum,id)=>sum+(waitForStandard(s,id)?0:researchQuote(s,id).cost),0)
  const reserve=routine?orderReserve(s,forecastCash(s),payroll(s),committed):investmentReserve(s,{committed,recurring})
  const floor=bankAmount(price+research+reserve)
  const required=payment==null?floor:Math.max(floor,cashNeededUntil(s,payment,price+committed+research))
  return {price,research,upgrade,studies:[...studies],committed,required,profit,payment,routine}
}

function fundingRows(s,goal) {
  const {price,required,line}=goal.funding
  if(!line) {
    const short=required-s.money
    const sum=row('Finanzbedarf',mark(required))+row('Verfügbar',unitMark(s.money))+
      (short>0?row('Fehlbetrag',unitMark(short)):'')
    const {research,studies,committed,payment}=goal.funding
    const projects=studies.map(id=>{
      const yearNeeded=researchYear(s,id)
      const date=yearNeeded>year(s)?'Ab '+yearNeeded+' · ':''
      const label=waitForStandard(s,id)?standardLabel(s,id):date+mark(researchQuote(s,id).cost)
      return row(techniques[id][0],label)
    }).join('')
    const purchase=price?row('Investition',unitMark(price)):''
    const orders=committed?row('Laufende Aufträge',unitMark(committed)):''
    const note=goal.funding.routine&&payment!=null?'Die Rücklage reicht bis zur Zahlung im '+dateAt(payment)+'.':
      'Mindestens 300 M oder die Ausgaben für drei Monate, falls diese höher sind.'
    return projects+purchase+orders+row('Betriebsreserve',unitMark(required-price-research-committed))+sum+
      '<small>'+note+'</small>'
  }
  const {firstLot,lot,committed,wages,staff,land}=line
  const proof=row('Besetzung',staff+' / '+lineJobs.length)+row('Verfügbar',bankMark(s.money))+
    row('Finanzbedarf',bankMark(required))+(s.money<required?row('Fehlbetrag',unitMark(required-s.money)):'')
  const investment=(land?row('Bauland',mark(land)):'')+row('Baukosten',mark(price))+
    row('Material für '+lot.qty+' Stück',unitMark(firstLot))+
    (committed?row('Laufende Aufträge',unitMark(committed)):'')+
    row('Zusätzliche Löhne · 3 Monate',unitMark(3*wages))+
    row('Betriebsreserve · 3 Monate',unitMark(required-price-land-firstLot-committed-3*wages))
  const results=row('Hauptlinie',(s.mainMargins||[]).map(profitLabel).join(' · ')||'—')+
    row('Gewinn · '+products[lot.product].name,'≈&nbsp;'+profitLabel(line.profit))
  return proof+panelFold('budget-'+goal.key,'Finanzbedarf · Schätzung',investment)+
    panelFold('results-'+goal.key,'Aufträge im Vergleich',results)
}

// Match the exact order, including a second line making the same product.
function showGoalOrder(lotId) {
  const entry=orderEntries(state).find(e=>e.order.lotId===lotId)
  openPanel('order','all')
  const win=$('#win-order')
  if(!entry||!win) return
  win.expandedOrder=entry.order
  refreshPanel(win)
  const slip=win.querySelector('.order-slip[aria-expanded=true]')
  slip?.focus({preventScroll:true})
  slip?.scrollIntoView({block:'start'})
}
function signedOrderStep(s,order) {
  return orderStep(s,orderEntries(s).find(e=>e.order===order))
}
function orderLink(order,label='Auftrag zeigen') {
  return order.lotId?button(label,'followGoal:order-'+order.lotId):link(label,'order')
}
function orderStep(s,entry) {
  const {order,stage,done,line}=entry
  const id=order.product
  const action=orderLink(order,stage==='queued'?'Warteliste':'Auftrag zeigen')
  if(stage==='queued') return {action,tip:'Die Serie wartet auf die laufenden Aufträge.',detail:row('Warteliste',products[id].name)}
  if(stage==='pickup') return {action,tip:'Wartet auf Abholung',detail:row('Verladen',done+' × '+products[id].name)}
  const detail=row('Noch zu verladen',(order.qty-done)+' × '+products[id].name)+meter(100*done/order.qty)

  // Only surface a current obstruction on this line. High utilisation alone is not a stop.
  const root=productionDiagnosis(s).ranked.find(r=>r.level==='fault'&&r.lines.has(line||0)&&
    r.kind!=='busy'&&r.kind!=='overload')
  if(root?.kind==='delivery') return {action,detail,tip:'Wartet auf Lieferung'}
  if(root) {
    const fix=remedyFor(s,root.reason)
    if(root.key==='stock:'+id&&['Rohmaterial fehlt','Material fehlt','Lieferant gesperrt'].includes(root.reason))
      return {action:button('Material bestellen','supplyFor:'+id),tip:fix?.tip||root.reason,detail,blocked:true}
    if(fix?.action==='panel:crew') return {action:button(fix.label,fix.action),tip:fix.tip,detail,blocked:true}
    return {action:button('Engpass beheben','problem:'+root.id),tip:root.reason,detail,blocked:true}
  }
  return {action,detail,tip:'Deine Mannschaft arbeitet daran.'}
}

// Until the last invoice is paid there is useful work besides looking for a new customer.
function incomeStep(s,{mainOnly=false,shipment=false,preferWork=false}={}) {
  const entry=orderEntries(s).find(e=>(!mainOnly||!e.line)&&(!shipment||!e.order.spot&&!e.order.internal))
  const work=entry&&orderStep(s,entry)
  if(work&&(work.blocked||shipment||preferWork)) return work
  const bills=mainOnly?s.accounts.filter(a=>!a.line):s.accounts
  if(!shipment&&bills.length) {
    const due=Math.min(...bills.map(a=>a.month))
    const amount=invoiceTotal(bills.filter(a=>a.month===due))
    return {action:link('Zahlungskalender','cash'),tip:'Die Ware ist beim Kunden. Die Rechnung ist noch offen.',
      detail:row('Zahlungseingang · '+dateAt(due),'+'+unitMark(amount))}
  }
  if(work) return work
  if(pendingPurchase(s,s.product)) return {action:button('Material bestellen','supplyFor:'+s.product),
    tip:'Für den Folgeauftrag fehlt Material.',detail:''}
  return {action:button('Auftrag auswählen','followGoal:compare'),
    tip:'Wähle einen Auftrag, der nach allen Kosten Gewinn bringt.',detail:''}
}

function savingProgress(s,goal) {
  const {required}=goal.funding
  const gap=bankAmount(required-s.money)
  return '<div class="goal-saving">'+meter(100*s.money/required)+
    '<b>Es fehlen noch '+bankMark(gap)+'</b></div>'
}

// Research pays for the knowledge. Tooling, material and wages for a future series belong to its own plan.
function researchGuide(s,goal,card) {
  const tech=goal.tech??guideResearch(s),product=techProduct(tech)
  const project=techniques[tech][0]
  const lab=button('Forschung ansehen','followGoal:lab')
  const benefit=product===null?'Entwickle selbst ein Produkt oder ein Verfahren. Was alle schon kennen, zählt nicht als eigene Forschung.':
    'Danach kannst du die Fertigung für '+products[product].name+' planen.'
  if(s.research?.id===tech) {
    return card('machines',goal.title,benefit,[lab],meter(100*researchProgress(s))+
      row(project,'≈ '+dateAt(s.month+labDuration(s,tech))))
  }
  const {funding}=goal
  const price=funding?.research??researchQuote(s,tech).cost
  const saving=goal.need==='cash'
  const projectRow=row('Forschung · '+project,mark(price))
  const reserve=funding?row('Für den laufenden Betrieb',mark(funding.required-price)):''
  const more=funding?panelFold('funding-'+goal.key,saving?'Wie berechnet sich das Sparziel?':'Voraussetzungen',fundingRows(s,goal)):''
  if(!saving) return card('machines',goal.title,benefit,[lab],projectRow+reserve,more)
  const step=incomeStep(s)
  const note='<aside class="passage-note">'+hildePortrait('brow')+
    '<div><b>Hilde Band</b> „Wenn wir die Löhne ins Labor stecken, forschen wir morgen allein.“</div></aside>'
  return card('machines',goal.title,step.tip,[step.action,lab],
    savingProgress(s,goal)+projectRow+reserve+paragraph(benefit)+step.detail,note+more)
}

function guideAdvice(s,goal,card) {
  if(!goal.missing&&goal.key==='series') return seriesGuide(s,goal,card)
  if(goal.missing||goal.key==='record') {
    const message=goal.missing||'Alle Etappen im Blick. Wähle dein nächstes Ziel selbst.'
    return card('hall',goal.title,message,[button('Andere Ziele','guidePick')])
  }
  if(independenceGoals.includes(goal.key)) {
    const {picture,tip,actions,voice}=independenceAdvice(s,goal)
    let more=''
    if(goal.key==='invention'&&goal.need==='cash'&&goal.project.phase!=='running') {
      const step=incomeStep(s)
      more=panelFold('funding-invention','Wie berechnet sich das Sparziel?',
        row('Fehlbetrag',bankMark(goal.funding.required-s.money))+step.detail+paragraph(step.tip)+group(step.action))
    }
    return card('machines',goal.title,tip,actions,picture,more,'independence',voice)
  }
  if(goal.key==='research') return researchGuide(s,goal,card)
  if(goal.key==='parallel'||goal.key==='paidDuo') return lineGrowthAdvice(s,goal,card)
  if(goal.key==='buffer') return packingBufferAdvice(s,goal,card)
  if(goal.key==='capital') return capitalAdvice(s,goal,card)
  const {funding,need}=goal
  if(!funding||funding.line) return guideContents(s,goal,card)
  return guideContents(s,goal,(icon,headline,tip,actions,details='',more='')=>{
    let rows=fundingRows(s,goal)
    if(need==='profit'||need==='cash') {
      const step=incomeStep(s)

      // Let the player inspect the eventual investment without recommending a premature purchase.
      const pinnedPath=s.ambition===goal.key&&goal.key==='automatic'&&!hasTech(s,9)
      if(pinnedPath) actions.splice(1,0,step.action)
      else actions.unshift(step.action)
      if(need==='profit') tip='Zu diesen Preisen bleibt kein Gewinn. Vergleiche die Angebote oder warte auf bessere Preise.'
      else tip=step.tip
      rows+=details
      details=(need==='cash'?savingProgress(s,goal):'')+step.detail
    }
    const target=need==='cash'?row('Finanzbedarf',mark(funding.required)):''
    return card(icon,headline,tip,actions,target+details,panelFold('funding-'+goal.key,'Voraussetzungen',rows)+more)
  })
}

function guideGoal(s) {
  return nextGuideGoal(s).title
}

function updateGuide(s) {
  const el=$('#guide')
  if(!el.firstElementChild) el.innerHTML=skillStar+'<i class="menu-corner" aria-hidden="true"></i><span></span>'
  const goal=selectedGoal(s)

  // A new suggestion, a language switch or an unrelated award earns no pulse.
  const progress=goal.progress||0
  if(el.company===s&&el.subject===s.guideTarget&&el.dataset.goal===goal.key&&progress>el.progress&&hasControl&&focused&&!document.hidden&&!reducedPayments.matches) {
    el.firstElementChild.animate([
      {transform:'scale(1)'},{transform:'scale(1.25) rotate(12deg)',filter:'brightness(1.4)'},
      {transform:'scale(1)'}
    ],{duration:540,easing:'ease-out'})
  }
  el.company=s
  el.subject=s.guideTarget
  el.progress=progress

  const score=tr(goal.score)
  const label=tr('Karriere')+' · '+tr('Aktuelles Ziel')+' · '+tr(goal.title)+(score?' · '+score:'')
  if(el.getAttribute('aria-label')===label&&el.dataset.goal===goal.key) return
  el.dataset.goal=goal.key
  el.dataset.score=score
  setLabel(el.lastElementChild,tr(goal.title))
  el.setAttribute('aria-label',label)
}

function goalAttributes(goal) {
  return 'data-goal="'+goal.key+'" data-score="'+tr(goal.score)+'"'
}
function goalScore(goal) {
  if(!goal.score||goal.key==='capital'||goal.key==='paidCash'||goal.key==='paidStreak'&&goal.progress===3||
    goal.project?.phase==='running'||goal.project?.phase==='trial') return ''
  const loss=/^-/.test(goal.score)?' loss':''
  return '<small class="goal-score'+loss+'">'+goal.score+'</small>'
}

// The quoted drive, packing table and new shift reflect the equipment the plan will actually use.
function expansionPicture(s,goal,current) {
  const line=goal.funding?.line
  const {type,crew,reuse,reuseMachine,cost,wins}=line||{type:lineMachine(s,current.id).type,
    crew:nextLineCrew(s,current),reuse:true,reuseMachine:true}
  const id=goal.id,tools=cellTooling(id)

  // Open requirements are still attainable. Fill the ring only for proven progress.
  const ready=(ok,progress=0)=>ok?'<i class="line-mark present" role="img" aria-label="'+tr('Abgeschlossen')+'">✓</i>':
    '<i class="line-mark missing" role="img" aria-label="'+tr('Offen')+'" style="--progress:'+100*progress+'%"></i>'
  const gear=(kind,present)=>{
    const plan=current?'followGoal:'+(kind==='bench'?'bench-':'line-')+current.id:
      s.remodel?'panel:production':'followGoal:parallel'
    const building=current?.buildUntil>s.time
    const price=building?'Im Bau':present?'Vorhanden':mark(buildables[kind][1])
    const name=kind===type&&tools?tools.names.map(t=>'<span>'+t+'</span>').join('<span aria-hidden="true">→</span>'):
      '<span>'+buildables[kind][0]+'</span>'
    return '<button data-action="'+plan+'" data-tooling="'+kind+'">'+ready(present&&!building)+
      '<canvas aria-hidden="true"></canvas><b>'+name+'</b><small>'+price+'</small></button>'
  }

  // A candidate is a suggestion, never a hire. A free hand is the same person the scheduler would pick.
  const {candidates}=lineHiring(s,crew)
  const team=lineJobs.map((job,i)=>{
    const worker=s.workers.find(w=>w.serial===crew[i])
    const candidate=candidates.get(job)
    const trained=candidate?.job===job
    const full=s.workers.length>=staffLimit(s)
    const action=worker?'staffFile:'+worker.serial:full?'panel:land':trained?'showApplicant:'+candidate.serial:'followGoal:job-'+i
    const face=worker||candidate||{look:[1,3,6][i],serial:i}
    return '<button data-action="'+action+'" data-job="'+i+'">'+ready(!!worker)+personnelFace(face)+
      '<b>'+job+'</b><small>'+(worker?properName(worker.name):full?'Bauland':trained?'Bewerbung ansehen':
        s.jobAds?.includes(job)?'Bewerbungen':'Unbesetzt')+'</small></button>'
  }).join('')
  const budget=current?'<b>Linie '+current.id+'</b>':'<span>Baukosten</span><b>'+mark(cost)+'</b>'
  const kit='<section class="line-plan" data-product="'+id+'" data-line="'+(current?.id||0)+'">'+
    '<div class="line-caption">'+sampleImage(id,false)+'<strong>'+products[id].name+'</strong>'+
      budget+'</div>'+
    '<div class="line-tools">'+gear(type,reuseMachine)+gear('bench',reuse)+'</div>'+
    '<div class="line-crew">'+team+'</div>'
  if(current) return kit+'</section>'

  // Only consecutive closed months qualify. A full but negative quarter stays open.
  const quarter=operatingQuarter(s)
  const months=quarter==null?[2,1].find(n=>tradingWindow(s,n,'operating')!=null)||0:0
  const milestone=(text,icon,value)=>'<div>'+icon+'<span>'+text+'</span><b>'+value+'</b></div>'
  return kit+'<div class="line-checks">'+milestone('Bezahlte Aufträge mit Gewinn',ready(wins===2,wins/2),wins+' / 2')+
    milestone('Operativer Cashflow · 3 Monate',ready(quarter>0,months/3),quarter==null?months+' / 3':profitLabel(quarter))+
    '</div>'+(goal.key==='parallel'?'':fundingPicture(s,goal))+'</section>'
}
function drawExpansionPicture(s,plan) {
  const product=Number(plan.dataset.product)
  const id=Number(plan.dataset.line)
  const {machine,bench}=id?{machine:lineMachine(s,id),bench:lineBench(s,id)}:parallelEquipment(s,product)
  const lanes=plan.closest('.content')?.querySelector('.growth-lanes')
  if(lanes) {
    const press=activeMachines(s).find(o=>!o.removed)
    if(press) stationPortrait(lanes.querySelector('[data-draw=main]'),s,press)
    stationPortrait(lanes.querySelector('[data-draw=table]'),s,mainTables(s)[0])
  }
  for(const canvas of plan.querySelectorAll('canvas')) {
    const type=canvas.parentElement.dataset.tooling
    const existing=type==='bench'?bench:machine
    const o=existing||{...footprint(type,0,0,0),age:s.month,health:100}
    stationPortrait(canvas,s,{...o,tooling:product})
    if(lanes) {
      const copy=lanes.querySelector('[data-draw="'+type+'"]')
      copy.width=canvas.width
      copy.height=canvas.height
      copy.getContext('2d').drawImage(canvas,0,0)
    }
  }
}

// Show how much of the full quote is funded. The remaining hatched part is the gap.
function fundingPicture(s,goal) {
  const {required}=goal.funding
  const covered=required>0?Math.max(0,Math.min(1,s.money/required)):1
  const caption=covered<1?'<span>Fehlbetrag</span> <b>'+unitMark(required-s.money)+'</b>':'✓ Finanzierung gesichert'
  return '<figure class="line-funds"><figcaption>'+caption+'</figcaption>'+
    '<div class="funds-track" aria-hidden="true"><i style="width:'+100*covered+'%"></i></div>'+
    '<small><span>Mit Betriebsreserve</span><b>'+bankMark(s.money)+' / '+mark(required)+'</b></small></figure>'
}

// The star and the album expose the same offer, applicants and free plan.
function expansionView(s,goal) {
  if(goal.key!=='third') return ''
  const current=!goal.missing&&s.lines.find(l=>!l.done)
  return goal.funding?.line||current?expansionPicture(s,goal,current):''
}
function guidePanel(s,win={}) {
  const proposal=win.proposal
  const goal=proposal?proposalGoal(s,proposal):nextGuideGoal(s)
  if(proposal&&!sameProposal(proposal,goalCandidate(s,goal.key))) {
    goal.missing='Dieses Ziel ist hier nicht mehr erreichbar. Wähle ein anderes Ziel.'
    delete goal.funding
  }
  const expansion=expansionView(s,goal)
  const investment=!proposal&&!expansion&&!independenceGoals.includes(goal.key)&&!growthGoals.includes(goal.key)&&!s.deliveries&&s.job&&s.network.holiday!=='offen'?openingInvestment(s):null
  const estimate=investment?panelFold('next-investment','Finanzbedarf · Schätzung',
    investment.details+group(...investment.actions)):''
  return guideAdvice(s,goal,(icon,headline,tip,actions,details='',more='',step,quote)=>{
    const illustratedStep=step==='independence'||step==='growth'
    const workshop=illustratedStep?'':workshopPicture(s,goal,quote)
    if(step==='layout') more+=workshopComparison(s)
    const voice=illustratedStep?quote:more.includes('passage-note')?'':careerRemark(s,goal,step)
    const illustrated=workshop||illustratedStep
    const header='<div class="guide-head" '+goalAttributes(goal)+'>'+(proposal?toolMark(icon):skillStar)+
      '<b>'+headline+'</b>'+goalScore(goal)+'</div>'+(expansion||illustrated?'':goalScene(goal.key))+
      (illustrated?'':voice)
    details=expansion+workshop+details
    if(goal.key==='paidStreak'&&step!=='cash') more+=personalLedger(s)
    if(goal.key==='supply'||goal.key==='care') more+=workshopEstimate(s)
    if(proposal) return header+goalPreview(s,goal,details,more,tip)+(illustrated?voice:'')
    const choices=[...new Set(actions.filter(Boolean))].slice(0,3)
    const extra=choices.length>2?panelFold('more-'+goal.key,'Weitere Möglichkeiten',group(...choices.slice(2))):''
    return header+details+paragraph(tip)+group(...choices.slice(0,2))+
      (illustrated?voice:'')+more+extra+problemFollowup(s)+estimate+guidePages(s,win,goal)
  })
}

function guideContents(s,goal,card) {
  const {key,title}=goal
  const step=workshopStep(s,goal)
  if(step==='cash') return operatingCashAdvice(s,card,title,true)
  if(step) return workshopAdvice(s,goal,step,card)
  if(key==='paidCash') return operatingCashAdvice(s,card,title)
  return careerAdvice(s,goal,card)
}

// Favour the founding trade. An alternative starter product can be cheaper or available sooner.
function guideProduct(s) {
  const active=s.research&&techProduct(s.research.id)
  if(active!=null) return active
  const learned=secondProduct(s)
  if(learned!==undefined) return learned
  const preferred=startingIndustries[s.foundingProduct??0].next

  // Keep the first toolbox quote in view even if payroll temporarily puts it out of reach.
  if(!s.foundingProduct&&s.network.holiday!=='offen'&&s.deliveries<=1) return preferred
  const choices=[preferred,...Object.keys(startingIndustries).map(Number)].filter(i=>!s.skills.includes(i))
  const ready=choices.find(i=>!techIssue(s,productTech(i)))
  if(ready!==undefined) return ready
  const open=choices.filter(i=>researchYear(s,productTech(i))<=year(s))
  return open.sort((a,b)=>researchQuote(s,productTech(a)).cost-researchQuote(s,productTech(b)).cost)[0]??preferred
}
function guideResearch(s) {
  return s.research?.id??productTech(guideProduct(s))
}

// Use the very same known receipts and bills as the cash calendar.
function takeoverReserve(after) {
  return row('Rest bei 51 % nach Monatswechsel','<span class="'+(after<0?'loss':'gain')+'">'+unitMark(after)+'</span>')
}

// Reveal a regular control without clicking it or arming it for a repeated Enter key.
function revealGoalControl(win,action) {
  const control=win?.querySelector('[data-action="'+action+'"]')
  if(!control) return
  const fold=control.closest('details')
  if(fold) fold.open=true
  control.scrollIntoView({block:'center',inline:'nearest'})
}

// The crate opens the menu. The rest of the same tile opens the order book.
function goalEntrance(win) {
  if(floorPlan) return [$('#planToggle'),tr('Bauen')]
  const id=win.dataset.kind
  if(['lab','labTree','labMachines','patents'].includes(id)) {
    const path=id==='patents'?tr('Forschung')+' › '+tr(titles.patents):tr('Forschung')
    return [$('[data-deal=lab]'),path]
  }
  if(id==='account') return [$('#account'),tr(titles.account)]

  // The catalog links to the same equipment, costs and preparation as the guide.
  const catalogStep={prepare:'Produktion vorbereiten',invest:'Spezialmaschinen',parts:'Vorfertigung',component:'Bauteile'}[id]
  let item=catalogStep?'catalog':id
  if(id==='worker') item='crew'
  if(id==='market'&&!win.classList.contains('overview')) item='buying'
  const menu=Object.keys(deskMenus).find(k=>deskMenus[k].includes(item))
  if(!menu) {
    // Infrastructure, works and holdings are also accessible through the district map.
    const routes={water:[atlasTabs.routes,'Hafen & Umwelt'],rail:[atlasTabs.routes,'Gleisanschluss'],
      plant:[atlasTabs.works],land:[atlasTabs.land],district:[atlasTabs.land,'Stammwerk erweitern'],
      groupDesk:['Konzernübersicht'],mayor:[atlasTabs.town]}
    const route=routes[id],tool=toolButton(route?'region':id)
    if(!tool) return []
    return [tool,[tool.querySelector('span').textContent,...(route||[]).map(name=>tr(name))].join(' › ')]
  }
  const label=tr(deskLabels[item]||titles[item])+(catalogStep?' › '+tr(catalogStep):'')
  if(menu==='order') {
    if(item==='order') return [orderTrigger,label]
    if(item==='product'&&$('#deals').icons) return [orderTrigger,tr(titles.order)+' › '+tr('Neue Aufträge')]
    return [orderTrigger.querySelector('.order-shortcut'),tr('Aufträge')+' › '+label]
  }
  const header=$('header [data-panel="'+menu+'"]')
  const name=header.textContent.trim()
  return [header,name===label?label:name+' › '+label]
}

// A control inside a machine window can be found again by clicking the machine on the floor.
function goalMachinePoint(machine) {
  const hit=hits.find(h=>floorMachine(state,h)===machine)
  if(!hit) return
  const rect=world.getBoundingClientRect()
  for(const height of [.58,.4,.72]) {
    const u=hit.u+hit.w/2,v=hit.v+hit.h*height
    const x=rect.left+camera.x+u*camera.scale,y=rect.top+camera.y+v*camera.scale
    if(mapHit(u,v)===hit&&document.elementFromPoint(x,y)===world) return [x,y]
  }
}

// A short click ripple is purely illustrative. No menu opens and existing keyboard focus stays put.
function showGoalRoute(source,action) {
  const win=panels.lastElementChild
  if(!floorPlan&&(!win||win===source||win.dataset.kind==='career')) return
  if(action.startsWith('catalog:')&&source.querySelector('[data-goal=brand]'))
    revealGoalControl(win,'imprint:'+catalogId)
  if(win?.dataset.kind==='shift') revealGoalControl(win,'talks')
  if(source.querySelector('[data-goal=routines]')&&action.startsWith('followGoal:care-')) revealGoalControl(win,'care')
  if(source.querySelector('[data-goal=reserve],[data-goal=invention],[data-goal=modernize]')&&win?.dataset.kind==='cash') {
    const reserve=win.querySelector('[data-fold="operating-reserve"]')
    if(reserve) reserve.open=true
  }
  const machine=inspectedMachine(state,win)
  const [entry,path]=goalEntrance(win)
  if(!machine&&!entry) return
  if(entry?.closest('#deals')) entry.scrollIntoView({block:'nearest',inline:'nearest'})
  const cue=document.createElement('div')
  cue.className='goal-route'
  cue.setAttribute('role','status')
  const label=document.createElement('span')
  if(machine) cue.setAttribute('aria-label',win.querySelector('.title span').textContent)
  else label.textContent=path
  cue.append(label)
  document.body.append(cue)
  const start=performance.now()

  // Wait for the newly framed floor to expose a clickable part of the machine.
  function place(now) {
    if(!cue.isConnected) return
    if(panels.lastElementChild!==win) return cue.remove()
    let point
    if(machine) point=flowFrame?.target===machine&&goalMachinePoint(machine)
    else {
      const r=entry.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
      if(entry.contains(document.elementFromPoint(x,y))) point=[x,y]
    }
    if(!point) {
      if(now-start<450) return requestAnimationFrame(place)
      return cue.remove()
    }
    const [x,y]=point
    cue.style.left=x+'px'
    cue.style.top=y+'px'

    // On a phone the bottom row sits directly against the window's action buttons.
    if(!machine) {
      const half=label.offsetWidth/2+6
      const beside=y>innerHeight/2&&x+28+2*half<innerWidth
      cue.classList.toggle('beside',beside)
      cue.classList.toggle('above',!beside&&y>innerHeight/2)
      if(!beside) label.style.left=Math.max(half-x,Math.min(innerWidth-half-x,0))+'px'
    }
    cue.classList.add('visible')
  }
  requestAnimationFrame(place)
  setTimeout(()=>cue.remove(),2000)
}

function guideAction(s,command,arg,win) {
  if(command==='recall') {
    const tip=replayEvent(s,decodeURIComponent(arg))
    if(tip) showHint(s,tip)
    return true
  }
  if(command==='hints') {
    setHints(arg)
    return true
  }
  if(command.startsWith('guide')) return guidePageAction(s,command,arg,win)
  if(command!=='followGoal') return false
  if(openingHelp(arg)) {
    openingFocus(s,win,arg)
    return true
  }
  if(arg==='parallel'&&!floorPlan) {
    const scroll=win?.querySelector('.content')?.scrollTop
    proposeParallel(s,s.guideTarget?.product)
    if(floorPlan&&win) floorPlan.returnDesk={win,scroll}
  }
  if(arg.startsWith('order-')) showGoalOrder(Number(arg.slice(6)))
  if(arg.startsWith('care-')) {
    const o=machineByKey(s,arg.slice(5))
    if(o&&activeMachines(s).includes(o)) openService(s,o)
  }
  if(arg.startsWith('job-')) {
    openPanel('hire')
    revealGoalControl($('#win-hire'),'advertiseJob:'+lineJobs[Number(arg.slice(4))])
  }
  if(arg.startsWith('line-')||arg.startsWith('bench-')) {
    const machine=arg.startsWith('bench-')?lineBench(s,Number(arg.slice(6))):lineMachine(s,Number(arg.slice(5)))
    if(machine) {
      selected=machine
      openPanel('object')
    }
  }
  if(arg==='compare') showOffer()
  if(arg.startsWith('spot-')) {
    const id=Number(arg.slice(5))
    showOffer(id)
    revealGoalControl($('#win-product'),'spot:'+id)
  }
  if(arg==='air') {
    focusInspection(s,'Abluft',true)
    openPanel('overlays')
  }
  if(arg==='dock') {
    focusHarbor()
    openPanel('water')
    $('#win-water :is([data-action="buildDock"],[data-action="catalog:14"])')?.scrollIntoView({block:'center'})
  }
  if(arg==='lab') readTechnology(guideResearch(s))
  if(['market','vendors','reorder'].includes(arg)) openSupplySection(s.product,arg)
  if(arg.startsWith('site-')) {
    const id=Number(arg.slice(5))
    switchWorks(s,id)
    visitSite(id)
    $('#win-plant .share-sheet')?.scrollIntoView({block:'start'})
  }
  return true
}

function goalHelp(arg='') {
  if(arg==='compare') return tr('Sortiert die Angebote nach Gewinn pro Monat. Du entscheidest, was du annimmst.')
  if(arg.startsWith('spot-')) return tr('Zeigt den Tagespreis für 24 Stück in den Kundenanfragen. Dort kannst du den Auftrag annehmen.')
  if(arg==='air') return actionHelp('overlay','Abluft')
  if(arg==='dock') return actionHelp('panel','water')
  if(openingHelp(arg)) return tr(openingHelp(arg))
  if(arg==='lab') return tr('Zeigt das Projekt im Labor. Du entscheidest dort, ob du es finanzierst.')
  if(arg==='parallel') return tr('Öffnet einen änderbaren Bauplan. Erst der Auftrag kostet Geld.')
  if(arg.startsWith('order-')) return actionHelp('panel','order')
  if(arg.startsWith('care-')) return tr('Zeigt die Wartung an dieser Maschine. Du entscheidest, wann sie stillsteht.')
  if(arg.startsWith('job-')) return tr('Bewerbungen')+' · '+tr(lineJobs[Number(arg.slice(4))])
  if(arg.startsWith('bench-')) return tr('Packtisch')+' · '+actionHelp('panel','object')
  if(arg.startsWith('line-')) return tr('Zeigt Maschine, Besetzung und Auftrag der neuen Fertigung.')
  if(arg==='reorder') return tr('Einkaufsautomatik')
  if(arg==='vendors') return tr('Lieferanten vergleichen')
  if(arg==='market') return tr('Zeigt die Lieferangebote für das fehlende Material.')
  if(arg.startsWith('site-')) return tr('Zeigt Rendite und Kaufpreise dieses Werks. Du kaufst noch keine Anteile.')

  // The star explains the benefit and the same first action that its window offers.
  return guideAdvice(state,nextGuideGoal(state),(icon,title,tip,actions)=>{
    const preview=document.createElement('template')
    preview.innerHTML=actions.find(Boolean)
    return tr(title)+' · '+tr(preview.content.textContent)+'\n'+tr(tip)
  })
}
