'use strict'

// Only call for help when the player can act. Routine refills, repairs and freight need no intervention.
function workProblem(s,report) {
  if(s.incident||s.strike) return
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
    group(door?button('Tür und Pausen vergleichen','compareDoor',!!s.remodel):'',button(problem.label,problem.action))+'</section>'
}

// Completed pairs, boxes and deliveries are cumulative counts of the same order.
function orderSteps(s) {
  const pairs=Math.min(...activeStations(s).map(p=>p.made))
  const boxes=s.packed+s.lift.load+s.delivered
  const counts=[[finishingLine(s)?.done||'Gepresst',pairs],['Verpackt',boxes],['Verladen',s.delivered]]
  return '<div class="order-steps">'+counts.map(([label,qty])=>
    '<div><small>'+label+'</small><b>'+qty+'</b>'+meter(100*qty/s.job.qty)+'</div>').join('')+'</div>'
}

function singlePassage(s) {
  return s.doors.size===1&&s.doors.has(5)&&!s.gaps?.length
}
function canAddDoor(s) {
  return singlePassage(s)&&s.money>=DOOR_COST
}

// Extra founding products and the standard tin are known on the first day.
function secondProduct(s) {
  return s.skills.find(id=>id!==0&&id!==s.foundingProduct)
}

// The same immutable recommendation drives the star, the guide and the career card.
// Production emergencies borrow the space without changing the saved ambition.
function selectedGoal(s,problem,choices) {
  const holiday=s.network.holiday==='offen'
  const first=!s.deliveries&&s.job
  const loaded=s.job?s.delivered+' / '+(first&&holiday?24:s.job.qty):''
  if(problem) return {key:'problem',title:problem.title,score:loaded,problem}
  if(s.ambition) {
    choices??=careerOptions(s)
    if(choices.has(s.ambition)) return choices.get(s.ambition)
  }
  if(!controlledPlants(s)) {
    if(first) return {key:holiday?'premium':'delivery',title:holiday?'Weihnachtsprämie':'Erste Lieferung',score:loaded}
    if(secondProduct(s)===undefined) {
      if(!s.deliveries&&!s.job&&!s.orderQueue.length&&!s.autoOrder) return {key:'orders',title:'Aufträge',score:''}
      const progress=s.research?Math.floor(100*researchProgress(s))+' %':'0 / 1'
      return {key:'research',title:researchEvidence(s)===undefined?'Eigene Forschung':'Produkt erforschen',score:progress}
    }
  }
  return (choices||careerOptions(s)).values().next().value
}

// Give the toolbar, the short guide and the career book the same current prerequisite.
// Keep the original key so a pinned ambition resumes without a new choice or save migration.
function nextGuideGoal(s,problem=guideProblem(s),choices) {
  const goal=selectedGoal(s,problem,choices)
  const funding=goalFunding(s,goal)
  if(!funding) return goal
  const {line,required}=funding

  // A deliberately pinned counter stays legible while the card explains the missing funds.
  const waiting=(need,title,score)=>({...goal,...(s.ambition===goal.key?{}:{title,score}),aim:goal.title,need,funding})
  if(line&&line.wins<2) return waiting('proof','Hauptlinie rentabel machen',line.wins+' / 2')
  if(funding.profit<=0) return waiting('profit','Rentables Angebot finden',unitMark(funding.profit))
  if(s.money<required) {
    const cash=Math.round(s.money)<required?Math.round(s.money).toLocaleString('de-DE'):cents.format(s.money)
    const target=goal.key==='series'?products[goal.id].name:goal.title
    return waiting('cash','Sparen · '+target,cash+' / '+mark(required))
  }
  if(line?.land) return waiting('land','Betrieb erweitern',mark(line.land))
  if(line&&line.staff<lineJobs.length) return waiting('staff','Team zusammenstellen',line.staff+' / '+lineJobs.length)
  return {...goal,funding}
}

// A free visit, an order already being made and a running project require no new commitment.
function goalFunding(s,goal) {
  const {key,expansion,comparison}=goal
  const studies=new Set()
  function study(id) {
    for(const step of researchPath(s,id).steps) if(step!==s.research?.id) studies.add(step)
  }
  let price=0,lot,upgrade
  if(key==='parallel'||key==='third') {
    if(!s.lastBill||s.lines.some(l=>!l.done)||s.presses.some(p=>p.removed)) return
    const line=parallelBudget(s)
    return {line,required:line.required,price:line.cost,profit:line.profit}
  }
  if(key==='research'||key==='invention') study(goal.tech??guideResearch(s))
  if(key==='automatic'&&!packingMachine(s)) {
    study(9)
    if(!count(s,'conveyor')) price=buildables.conveyor[1]
  }
  if(key==='retrofit') {
    // Match the individual station that the goal opens. A running installation has already been paid.
    upgrade=activeMachines(s).map(o=>retrofitQuote(s,o,true)).filter(q=>q?.price&&q.status!=='working'&&!q.reason)
      .sort((a,b)=>a.missing.length-b.missing.length||a.price-b.price)[0]
    if(upgrade) {
      price=upgrade.price
      upgrade.missing.forEach(study)
    }
  }
  if(key==='control') price=expansion.price+3*siteFor(expansion.p).fee
  if(key==='stake') price=stakeValue(expansion.p,1)
  if(key==='director') price=3*directorSalary(comparison.personal)
  if(key==='link') price=3*tripPrice(s,1)
  if(key==='regular'&&!goal.signed&&goal.repeat) lot=goal.repeat
  if(key==='series'&&!goal.order&&!goal.sold) lot=marketLot(s,goal.id)
  if(key==='duo') {
    const side=s.lines.find(l=>l.remaining)||s.lines.find(l=>l.done)
    if(!side||[s.job,...s.orderQueue,...s.lines.filter(l=>l.remaining)].some(o=>o&&!o.internal&&o.product!==side.product)) return
    const id=otherLineProduct(s,side)
    if(id===undefined) study(guideResearch(s))
    else lot=marketLot(s,id)
  }
  if(!lot&&!price&&!studies.size) return

  // Price the smallest viable lot. A profitable contract must cover its own inputs, even if a smaller spot sale would cost less.
  const {committed,plan}=purchaseBudget(s,lot)
  let profit,payment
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
  }
  const research=[...studies].reduce((sum,id)=>sum+(waitForStandard(s,id)?0:researchQuote(s,id).cost),0)
  const reserve=investmentReserve(s,forecastCash(s),payroll(s),committed)
  const floor=Math.ceil(bankAmount(price+research+reserve))
  const required=payment==null?floor:Math.max(floor,cashNeededUntil(s,payment,price+committed+research))
  return {price,research,upgrade,studies:[...studies],committed,required,profit,payment}
}

function fundingRows(s,goal) {
  const {price,required,line}=goal.funding
  const short=required-s.money
  const sum=row('Finanzbedarf',mark(required))+row('Verfügbar',unitMark(s.money))+
    (short>0?row('Fehlbetrag',unitMark(short)):'')
  if(!line) {
    const {research,studies,committed,payment}=goal.funding
    const projects=studies.map(id=>{
      const yearNeeded=researchYear(s,id)
      const date=yearNeeded>year(s)?'Ab '+yearNeeded+' · ':''
      const label=waitForStandard(s,id)?standardLabel(s,id):date+mark(researchQuote(s,id).cost)
      return row(techniques[id][0],label)
    }).join('')
    const purchase=price?row('Investition',unitMark(price)):''
    const orders=committed?row('Laufende Aufträge',unitMark(committed)):''
    const note=payment!=null?'Die Rücklage reicht bis zur Zahlung im '+dateAt(payment)+'.':
      'Die Reserve deckt die nächsten Rechnungen und einen weiteren Monatslohn für das Team.'
    return projects+purchase+orders+row('Betriebsreserve',unitMark(required-price-research-committed))+sum+
      '<small>'+note+'</small>'
  }
  const {type,reuse,firstLot,lot,committed,wages,wins,staff,land}=line
  const parts=tr(buildables[type][0])+(reuse?'':' + '+tr('Packtisch'))
  const proof=row('Bezahlte Aufträge mit Gewinn',wins+' / 2')+
    row('Hauptlinie',(s.mainMargins||[]).map(profitLabel).join(' · ')||'—')
  return proof+(land?row('Bauland',mark(land)):'')+row(parts,mark(price))+row('Material für '+lot.qty+' Stück',unitMark(firstLot))+
    (committed?row('Laufende Aufträge',unitMark(committed)):'')+
    row('Zusätzliche Löhne · 3 Monate',unitMark(3*wages))+
    row('Betriebsreserve · 3 Monate',unitMark(required-price-land-firstLot-committed-3*wages))+sum+
    row('Besetzung',staff+' / '+lineJobs.length)+
    row('Gewinn · '+products[lot.product].name,'≈&nbsp;'+profitLabel(line.profit))
}

function guideAdvice(s,goal,card) {
  const {funding,aim,need}=goal
  if(!funding) return guideContents(s,goal,card)
  return guideContents(s,goal,(icon,headline,tip,actions,details='',more='')=>{
    const rows=fundingRows(s,goal)
    if(need==='proof'||need==='profit'||need==='cash') {
      const wait=s.accounts.length&&need!=='profit'
      const next=wait?link('Zahlungskalender','cash'):button('Angebote vergleichen','followGoal:compare')
      tip=need==='proof'?'Schließe zwei Aufträge der Hauptlinie nacheinander mit Gewinn ab. Erst der Zahlungseingang zählt.':
        need==='profit'?'Zu diesen Preisen bleibt kein Gewinn. Vergleiche die Angebote oder warte auf bessere Preise.':
        wait?'Warte den Zahlungseingang ab. Dann rechne die neue Serie noch einmal durch.':
        'Erst die laufenden Kosten sichern. Vergleiche den geschätzten Gewinn pro Monat.'

      // Keep direct access to a deliberately selected research path. The path itself is free.
      const pinnedPath=s.ambition===goal.key&&goal.key==='automatic'&&!hasTech(s,9)
      if(!pinnedPath) actions=[next,...actions.filter(a=>a&&a!==next)]
    }
    const target=aim&&!headline.includes(aim)?row('Danach',aim):''
    const fold=panelFold('funding-'+goal.key,'Voraussetzungen',rows,!!aim)
    return card(icon,headline,tip,actions,target+details,fold+more)
  })
}

function guideGoal(s) {
  return nextGuideGoal(s).title
}

function updateGuide(s,report) {
  const el=$('#guide')
  if(!el.firstElementChild) el.innerHTML=skillStar+'<span></span>'
  const goal=nextGuideGoal(s,guideProblem(s,report))
  el.classList.toggle('urgent',!!goal.problem)

  // Only celebrate gains in this live company. A changed suggestion or locale earns no star.
  const progress=Number(s.network.holiday==='geliefert')+Number(!!s.deliveries)+Number(secondProduct(s)!==undefined)+
    Number(!!s.runNotes?.paid)+Math.min(controlledPlants(s),magnateGoal)+
    Object.keys(careerTitles).filter(key=>careerDone(s,key)).length
  if(el.company===s&&progress>el.progress&&hasControl&&focused&&!document.hidden&&!reducedPayments.matches) {
    el.firstElementChild.animate([
      {transform:'scale(1)'},{transform:'scale(1.25) rotate(12deg)',filter:'brightness(1.4)'},
      {transform:'scale(1)'}
    ],{duration:540,easing:'ease-out'})
  }
  el.company=s
  el.progress=progress

  const score=tr(goal.score)
  const label=tr('Nächstes Ziel')+' · '+tr(goal.title)+(score?' · '+score:'')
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
  return goal.score?'<small class="goal-score">'+goal.score+'</small>':''
}

// Quote only the missing shares. A pending bid blocks trading at that plant.
function guidePlant(s) {
  let best
  for(const p of s.network.plants) {
    if(p.owned||p.offer) continue
    const price=stakeValue(p,51-holding(p))
    if(!best||price<best.price) best={p,price}
  }
  return best
}

function guidePanel(s,win) {
  const goal=nextGuideGoal(s)
  return guideAdvice(s,goal,(icon,headline,tip,actions,details='',more='')=>
    '<div class="guide-head" '+goalAttributes(goal)+'>'+toolMark(icon)+'<b>'+headline+'</b>'+goalScore(goal)+'</div>'+
    details+paragraph(tip)+group(...actions)+more+goalExtras(s,goal)+guidePages(s,win,goal.problem)+magnateProgress(s))
}

// The first bill stays visible if an interruption or a personal goal replaces the investment card.
function goalExtras(s,goal) {
  const invoice=s.deliveries===1&&s.achievements?.invoice&&!['series','research','orders'].includes(goal.key)
  return (invoice?openingPayment(s):'')+groupAlternatives(s,goal)
}

function guideContents(s,goal,card) {
  const {key,title,problem}=goal

  // Keep the first jam's comparison and route, including the names on this shift.
  if(key==='premium'||key==='delivery'||problem?.action==='find'&&!s.deliveries&&s.job) {
    return openingGuide(s,title,card)
  }
  if(problem) {
    const actions=[button(problem.label,problem.action)]
    if(problem.action==='find') {
      if(openingJam(s)&&openingChoice(s)) actions.unshift(button('Tür und Pausen vergleichen','compareDoor'))
      actions.push(link('Pausen regeln','shift'))
    }
    else if(s.job) actions.push(link('Auftrag','order'))
    actions.push(guideView(s,problem))
    const status=s.job?row(products[s.product].name,s.delivered+' / '+s.job.qty):''
    const next=s.deliveries===1&&s.achievements?.invoice&&secondProduct(s)===undefined?openingInvestment(s):null
    const investment=next?group(...next.actions)+panelFold('next-investment','Finanzbedarf · Schätzung',next.details):''
    return card('overlays',title,problem.tip,actions,status,investment)
  }
  if(key==='orders') {
    return card('cargo',title,'Die Halle wartet. Such dir einen Auftrag aus oder verkaufe 24 Stück zum Tagespreis.',
      [link('Angebote','product')],openingPayment(s))
  }
  if(key==='research') {
    const next=openingInvestment(s)
    const tip=s.research?'Während das Labor arbeitet, kannst du den nächsten Auftrag sichern.':
      'Vergleiche eine weitere Serie mit dem nächsten Forschungsprojekt.'
    return card('machines',title,next.tip||tip,next.actions,openingPayment(s),next.details)
  }
  if(key==='series') return seriesGuide(s,goal,card)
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
  if(arg==='parallel') proposeParallel(s)
  if(arg.startsWith('line-')) {
    const machine=lineMachine(s,Number(arg.slice(5)))
    if(machine) {
      selected=machine
      openPanel('object')
    }
  }
  if(arg==='compare') showOffer()
  if(arg==='spot') {
    const offer=win.querySelector('[data-fold="series-spot"]')
    if(offer) {
      offer.open=true
      offer.querySelector('summary').focus()
      offer.scrollIntoView({block:'start'})
    }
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
  if(arg==='market') {
    marketIndex=s.product
    openPanel('market')
  }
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
  if(arg==='spot') return tr('Zeigt Gewinn und Kosten für 24 Stück. Erst die Bestätigung startet den Auftrag.')
  if(arg==='air') return actionHelp('overlay','Abluft')
  if(arg==='dock') return actionHelp('panel','water')
  if(openingHelp(arg)) return tr(openingHelp(arg))
  if(arg==='lab') return tr('Zeigt das Projekt im Labor. Du entscheidest dort, ob du es finanzierst.')
  if(arg==='parallel') return tr('Öffnet einen änderbaren Bauplan. Erst der Auftrag kostet Geld.')
  if(arg.startsWith('line-')) return tr('Zeigt Maschine, Besetzung und Auftrag der neuen Fertigung.')
  if(arg==='market') return tr('Zeigt die Lieferangebote für das fehlende Material.')
  if(arg.startsWith('site-')) return tr('Zeigt Rendite und Kaufpreise dieses Werks. Du kaufst noch keine Anteile.')

  // The star explains the benefit and the same first action that its window offers.
  return guideAdvice(state,nextGuideGoal(state),(icon,title,tip,actions)=>{
    const preview=document.createElement('template')
    preview.innerHTML=actions.find(Boolean)
    return tr(title)+' · '+tr(preview.content.textContent)+'\n'+tr(tip)
  })
}
