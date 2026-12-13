'use strict'

// Only call for help when the player can act. Routine refills, repairs and freight need no intervention.
function workProblem(s) {
  if(s.incident||s.strike) return
  // Prefer the same root as the heatmap. A truck already en route needs no second purchase.
  const root=productionDiagnosis(s).primary
  if(root?.kind==='delivery'&&root.incoming&&!root.incoming.late) return
  if(root) {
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

function extraDoor() {
  return button('Zweiten Durchgang bauen · '+mark(DOOR_COST),'followGoal:door')
}
function problemCard(s) {
  const problem=workProblem(s)
  if(!problem) return ''
  const door=problem.action==='find'&&s.chatting&&canAddDoor(s)
  return '<section class="work-problem"><strong>'+problem.title+'</strong>'+paragraph(problem.tip)+
    group(door?extraDoor():'',button(problem.label,problem.action))+'</section>'
}

// Completed pairs, boxes and deliveries are cumulative counts of the same order.
function orderSteps(s) {
  const pairs=Math.min(...s.presses.map(p=>p.made))
  const boxes=s.packed+s.lift.load+s.delivered
  const counts=[[finishingLine(s)?.done||'Gepresst',pairs],['Verpackt',boxes],['Verladen',s.delivered]]
  return '<div class="order-steps">'+counts.map(([label,qty])=>
    '<div><small>'+label+'</small><b>'+qty+'</b>'+meter(100*qty/s.job.qty)+'</div>').join('')+'</div>'
}

function canAddDoor(s) {
  return s.doors.size===1&&s.doors.has(5)&&!s.gaps?.length&&s.money>=DOOR_COST
}

// Extra founding products and the standard tin are known on the first day.
function secondProduct(s) {
  return s.skills.find(id=>id!==0&&id!==s.foundingProduct)
}

// Read the same milestones as the simulation, including on an old save. Nothing here gates play.
function guideGoal(s,count=controlledPlants(s),problem=guideProblem(s)) {
  const firstJam=problem?.action==='find'&&!s.deliveries&&s.network.holiday==='offen'
  if(problem&&!firstJam) return problem.title
  if(!s.job&&!s.orderQueue.length&&!s.autoOrder) return 'Aufträge'
  if(count>=magnateGoal) return 'Industriemagnat'
  if(count) return 'Nächste Mehrheit'
  if(!s.deliveries&&s.job) return s.network.holiday==='offen'?'Weihnachtsprämie':'Erste Lieferung'
  if(secondProduct(s)===undefined) return 'Zweites Produkt'
  return 'Erste Mehrheit'
}

function updateGuide(s) {
  const el=$('#guide')
  if(!el.firstElementChild) {
    el.innerHTML='<svg viewBox="0 0 28 28" aria-hidden="true" stroke="#14283b" stroke-linejoin="round" stroke-width="1.7">'+
      '<path fill="#edac41" d="M3 25V5H6V25ZM1 25H9V27H1Z"/><circle fill="#ffda50" cx="4.5" cy="4" r="2.7"/>'+
      '<path fill="#e35232" d="M6 5Q12 1 17 5T27 5L24 11L27 17Q21 21 16 17T6 17Z"/>'+
      '<path fill="#ffe664" stroke="none" d="M12 5L13 8L17 9L14 11L15 14L12 12L9 14L10 11L7 9L11 8Z"/></svg><span></span>'
  }
  const count=controlledPlants(s),problem=guideProblem(s),goal=guideGoal(s,count,problem)
  el.classList.toggle('urgent',!!problem)
  const score=goal==='Weihnachtsprämie'?s.delivered+' / 24':
    goal==='Erste Mehrheit'||goal==='Nächste Mehrheit'?count+' / '+magnateGoal:''
  const label=tr('Nächstes Ziel')+' · '+tr(goal)+(score?' · '+score:'')
  if(el.getAttribute('aria-label')===label) return
  el.dataset.score=score
  setLabel(el.lastElementChild,tr(goal))
  el.setAttribute('aria-label',label)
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
  const problem=guideProblem(s)
  const goal=guideGoal(s,controlledPlants(s),problem)
  const orders=link('Angebote','product')
  const map=link('Werkskarte','region')
  const card=(icon,headline,tip,actions,details='')=>
    '<div class="guide-head">'+toolMark(icon)+'<b>'+headline+'</b></div>'+
    details+paragraph(tip)+group(...actions)+guidePages(s,win,problem)+magnateProgress(s)

  // A stopped line takes precedence over suggesting an investment.
  if(problem&&goal===problem.title) {
    const actions=[button(problem.label,problem.action)]
    if(problem.action==='find') actions.push(link('Pausen regeln','shift'))
    else if(s.job) actions.push(link('Auftrag','order'))
    actions.push(guideView(s,problem))
    return card('overlays',goal,problem.tip,actions,s.job?row(products[s.product].name,s.delivered+' / '+s.job.qty):'')
  }
  if(goal==='Industriemagnat') {
    return card('hall',companyLabel(s.identity),'Dein Imperium steht. Wie viel vom Markt gehört dir?',
      [button('Marktanteile','volumes:'+s.product),button('Anwesen zeigen','focusEstate')])
  }
  if(goal==='Aufträge') {
    return card('cargo',goal,'Die Halle wartet. Such dir einen Auftrag aus oder verkaufe 24 Stück zum Tagespreis.',[orders])
  }

  if(goal==='Weihnachtsprämie') {
    const door=canAddDoor(s)
    const tip='24 Stück bis Ende Dezember bringen 32 M extra. '+(door?
      'Mit einer zweiten Tür kommt der Wagen am Kaffeeklatsch vorbei.':'Folge dem Wagen von der Fertigung zum Packtisch.')
    const actions=[button('Wagen zeigen','find')]
    if(door) actions.unshift(extraDoor())
    if(s.cart.stopped) actions.push(link('Pausen regeln','shift'))
    return card('fleet',goal,tip,actions,
      row(s.job.name+' · '+products[s.product].name,s.delivered+' / 24')+meter(100*s.delivered/24))
  }
  if(goal==='Erste Lieferung') {
    const bonus=s.network.holiday==='geliefert'?row('✓ Weihnachtsprämie','+32 M'):''
    return card('fleet',goal,'Mit der letzten Lieferung geht die Rechnung raus. Plane schon den nächsten Auftrag.',
      [orders,link('Materialfluss & Engpässe','production')],bonus+row(s.job.name,s.job.qty+' × '+products[s.product].name)+orderSteps(s))
  }
  if(goal==='Zweites Produkt') {
    const tech=guideResearch(s)
    const tip=s.research?'Während das Labor arbeitet, kannst du den nächsten Auftrag sichern.':
      'Als Nächstes kannst du '+products[techProduct(tech)].name+' erforschen. Das Labor zeigt dir Kosten und Dauer.'
    const lab=button('Zum Labor','followGoal:lab')
    const bill=s.accounts[0]
    const receipt=bill?row('Eingang '+dateAt(bill.month),'+'+mark(bill.amount)):
      s.lastBill&&s.month>=s.lastBill.due?row('Zahlung erhalten','+'+mark(s.lastBill.income)):''
    return card('machines',goal,tip,techIssue(s,tech)?[orders,lab]:[lab,orders],
      receipt+(techProduct(tech)==null?row(techniques[tech][0],dateAt(s.month+labDuration(s,tech))):''))
  }

  // Offer a comparison, never a one-click takeover. Profitability is visible before a purchase.
  const offer=guidePlant(s)
  if(!offer) return card('region',goal,'Besuche deine Werke und halte Ausschau nach neuen Nachbarn.',[map,orders])
  const {p,price}=offer
  const visit=button('Werk ansehen','followGoal:site-'+p.id)
  const reserve=forecastCash(s).next-price
  const tight=price>s.money||reserve<0
  const compare=button('Angebote vergleichen','followGoal:compare')
  const tip=tight?'Erst die laufenden Kosten sichern. Vergleiche den geschätzten Gewinn pro Monat.':
    'Hier kostet die Mehrheit am wenigsten. Prüfe die Rendite und behalte Geld für die Löhne.'
  return card('region',goal,tip,tight?[compare,visit]:[visit,map],
    row(siteFor(p).name,holding(p)+' % → 51 %')+row('Anteilskauf',unitMark(price))+row('Verfügbar',unitMark(s.money))+
    takeoverReserve(reserve))
}

// Favour the founding trade. An alternative starter product can be cheaper or available sooner.
function guideProduct(s) {
  const active=s.research&&techProduct(s.research.id)
  if(active!=null) return active
  const learned=secondProduct(s)
  if(learned!==undefined) return learned
  const preferred=startingIndustries[s.foundingProduct??0].next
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
    const tip=replayEvent(s,hintBook.seen[+arg])
    if(tip) showHint(s,tip)
    return true
  }
  if(command==='hints') {
    setHints(arg)
    return true
  }
  if(command.startsWith('guide')) return guidePageAction(s,command,arg,win)
  if(command!=='followGoal') return false
  if(arg==='door') {
    const jam=s.cart.stopped&&s.chatting
    if((jam||guideGoal(s)==='Weihnachtsprämie')&&canAddDoor(s)&&buildDoor(s,6)) showSite(0)
    return true
  }
  if(arg==='compare') showOffer()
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
  if(arg==='air') return actionHelp('overlay','Abluft')
  if(arg==='dock') return actionHelp('panel','water')
  if(arg==='door') return tr('Baut sofort für 25 M eine zweite Tür neben der ersten. Der Wagen kann ausweichen.')
  if(arg==='lab') return tr('Zeigt das Projekt im Labor. Du entscheidest dort, ob du es finanzierst.')
  if(arg==='market') return tr('Zeigt die Lieferangebote für das fehlende Material.')
  if(arg.startsWith('site-')) return tr('Zeigt Rendite und Kaufpreise dieses Werks. Du kaufst noch keine Anteile.')
  return tr('Zeigt dein nächstes Ziel und wie du es erreichst. Du kannst jederzeit anders weiterspielen.')
}
