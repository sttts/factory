'use strict'

// Names, machines and contact points come from this order and floor plan, including moved benches.
function openingCaption(order) {
  const model=modelCards.get(order.modelKey)
  return order.name+' · '+order.qty+' × '+products[order.product].name+(model?' · '+model.model:'')
}
function openingMachines(s) {
  const tools=toolChains[s.product].map(type=>s.objects.find(o=>o.type===type&&!o.lineId)).filter(Boolean)
  return [...tools,...s.presses.filter(p=>!p.removed)]
}
function machineRoute(s) {
  const names=openingMachines(s).map(o=>o.type?buildables[o.type][0]:o.name)
  const route=finishingLine(s)?names:[names.join(' / ')]
  return [products[s.product].material+' · Bezahlt',...route,'Wagen','Packtisch','Versand'].join(' → ')
}
function openingFocus(s,win,arg) {
  let point
  if(arg==='truck') point=receivingBay(s.purchase?.dock,s)
  if(arg==='machine') {
    const o=openingMachines(s)[0]
    if(o) point=[o.x+(o.w||2)/2,o.y+(o.d||2)/2,1.3]
  }
  if(arg==='cart') point=[s.cart.x+.5,s.cart.y+.5,.8]
  if(arg==='table') point=[...deliveryPoint(s),.7]
  if(arg==='shipping') point=shippingBay(s)
  if(point) focusLocation(win,...iso(...point),1.6,240,160)
}
function openingHelp(arg) {
  return {truck:'Zeigt den Wareneingang für die bezahlte Lieferung.',machine:'Zeigt die erste Maschine dieser Serie.',
    cart:'Zeigt den Wagen auf dem Weg zum Packtisch.',table:'Zeigt die Übergabe am Packtisch.',shipping:'Zeigt den Verladeplatz.'}[arg]
}

// A shared break can stop the cart only at this particular crossing.
function openingJam(s) {
  if(!s.chatting||!s.cart.stopped||!s.talks) return ''
  const pair=[employee(s,5),employee(s,6)]
  if(!pair.every(Boolean)) return 'Durchgang blockiert'
  return pair.map(w=>w.name).join(' und ')+' plaudern im Durchgang. Der Wagen kommt nicht zum Packtisch.'
}
function openingChoice(s) {
  return s.talks&&singlePassage(s)&&!s.remodel
}
function passageProgress(s) {
  if(s.doorWork?.length) return 'Durchgang im Bau · '+countdown(s.doorWork[0].buildUntil-s.time)+' s'
  if(!s.talks) return '✓ Pausen versetzt'
  if(openDoorCount(s)>1) return '✓ Zweiter Durchgang'
  return ''
}
function workshopHelp(s) {
  if(s.deliveries||!s.job) return guideGoal(s)
  if(openingChoice(s)&&openingJam(s)) return 'Der Wagen steht im Stau. Ein zweiter Durchgang oder versetzte Pausen können helfen.'
  return passageProgress(s)||'Folge dem Wagen von der Fertigung zum Packtisch.'
}
function openingDoor(s) {
  const plan=newRemodel(s)
  const issue=editRemodel(plan,{kind:'door',y:6})
  if(issue) return {issue}
  const quote=reviewRemodel(plan)
  if(quote.issue) return quote

  // A legal opening is no help if it doesn't connect the two sides of this route.
  const draft={...plan.draft,chatting:true}
  const fits=cartStops(draft).every(p=>route(draft,p,deliveryPoint(draft)).length)
  return fits?quote:{issue:'Transportweg zum Packtisch blockiert.'}
}
function openingAlternatives(quote) {
  const cost=quote.issue||mark(quote.cost)+' · '+countdown(quote.duration)+' s'
  return '<section class="opening-choice">'+row('Abwarten','0 M · Prämie in Gefahr')+
    row('Durchgang planen',cost)+row('Pausen versetzen','0 M · Stimmung kann sinken')+'</section>'
}
function holidayRequest(s) {
  const why=[
    'Die Kekse sind fertig. Ohne Dosen müssten wir sie einzeln einwickeln.',
    'Die Werkzeuge liegen bereit. Unter dem Baum macht sich ein Kasten besser als zwölf lose Schlüssel.',
    'Wir bauen die Weihnachtsbuden. Mit dem Holz im Januar können wir sie höchstens heizen.',
    'Die Schnittmuster liegen bereit. Der Weihnachtsmann wartet noch in Unterwäsche.'
  ][Object.keys(startingIndustries).indexOf(String(s.foundingProduct??0))]
  return '<aside class="holiday-letter"><b>'+s.job.name+'</b><q>'+why+'</q>'+
    '<small>Der Restauftrag läuft weiter. Bei Verspätung entfällt nur der Zuschlag.</small></aside>'
}
function openingOutcome(s) {
  if(s.network.holiday==='geliefert') return row('✓ Weihnachtsprämie','+32 M')
  if(s.network.holiday==='verpasst'&&s.month===2) return paragraph(s.foundingProduct?
    'Die Weihnachtsprämie ist weg. Der Auftrag bleibt bestehen.':
    'Die Weihnachtskekse gehen in Papiertüten. Der Restauftrag bleibt bestehen.')
  if(s.network.holiday!=='offen') return ''
  return row('Bis Ende Dezember · +32 M',s.delivered+' / 24 · '+clockText(countdown(2*MONTH-s.time)))+meter(100*s.delivered/24)
}

// Cash is only due on the full consignment. A forecast may change after a repair or a faster run.
function openingOrder(s) {
  const j=s.job,plan=orderPlan(s,j)
  const due=plan.issue||'≈ '+mark(plan.income)+' · '+dateAt(plan.payment)
  return orderSteps(s)+row('Noch zu verladen',Math.max(0,j.qty-s.delivered)+' · '+dateAt(j.due))+
    row('Zahlung nach der letzten Palette',due)+group(link('Auftragsbuch','order'),link('Kalkulation','estimate'))
}
function openingPayment(s) {
  const first=s.deliveries<=1&&s.achievements?.invoice
  const invoice=first||s.lastBill
  if(!invoice) return ''
  const paid=first?!!s.achievements.receipt:s.month>=invoice.due
  return row('Rechnung gestellt · '+dateAt(invoice.month),properName(tr(invoice.customer||invoice.name||'')))+
    row(paid?'Zahlung erhalten':'Eingang '+dateAt(invoice.due),'+'+mark(invoice.amount??invoice.income))
}

// Research and construction can overlap the current order. Only invoices already issued count as receipts.
function openingBudget(s,id,order=automaticOrder(s,id)) {
  const tech=productTech(id),ready=hasTech(s,tech),running=s.research?.id===tech
  const research=ready||running?0:researchQuote(s,tech).cost
  const months=ready?0:labDuration(s,tech)
  const {cost:equipment,build,pending}=launchTiming(s,id)
  const release=s.month+months+build/MONTH
  const lot=months?{...order,release:Math.max(order.release||0,release)}:order
  const queue=lot===s.job||s.orderQueue.includes(lot)?s.orderQueue:[...s.orderQueue,lot]
  const plans=scheduleOrders(s,queue)
  const plan=plans.get(lot)
  const issue=(!ready&&!running&&techIssue(s,tech))||plan.issue
  const materials=openingInputs(s,id,plan)

  // Hold back committed purchases once, even when two lots share a new machine.
  let reserve=research+plan.investment+materials
  for(const [job,p] of plans) {
    if(job===lot) break
    reserve+=p.investment+openingInputs(s,job.product,p)+orderCost(s,job,p).transport
  }
  const {upkeep,transport,net}=orderCost(s,lot,plan)
  const cash=runway(s,lot,{plan,materials:reserve,upkeep,transport})
  const minimum=cash?.minimum??null,due=plan.payment
  const wages=cash?bankAmount(payroll(s)*cash.months):null
  const affordable=!issue&&minimum!==null&&minimum>=0&&s.money>=research+equipment
  return {id,order,tech,research,months,equipment,build,pending,materials,wages,due,income:plan.income,net,minimum,issue,affordable}
}

function openingEquipment(s,{id,equipment,build,pending}) {
  const site=productionRecipe(id).site
  const facility=siteInvestment(s,site)
  const machine=usesFoundingLine(s,id)?s.presses.filter(p=>equipment===facility||p.removed).map(p=>p.name).join(' / '):
    buildables[finishType(id)][0]
  const missing=[equipment>facility&&machine,facility&&dispatchLabels[site]].filter(Boolean).join(' · ')
  return equipment?row(missing,mark(equipment)+' · '+countdown(build)+' s'):
    row(machine,pending?'Im Bau · '+countdown(pending)+' s':'✓ Vorhanden')
}

function openingBudgetRows(s,q) {
  const {id,order,research,months,materials,wages,due,income,minimum,issue}=q
  const project=months?(research?mark(research):'In Arbeit')+' · '+months+' Mon.':'✓ Serienreif'
  return row(products[id].name,project)+openingEquipment(s,q)+
    row('Material für '+order.qty+' Stück',unitMark(materials))+
    (due===null?row('Termin offen',issue):row('Löhne bis zur Zahlung',unitMark(wages))+
      row(order.name,'≈ '+mark(income)+' · '+dateAt(due))+
      row('Tiefster Kontostand bis '+dateAt(due),profitLabel(minimum)))+
    (due!==null&&issue?paragraph(issue):'')+
    '<small>Schätzung zu heutigen Preisen. Käufe sind sofort abgezogen, Einnahmen zählen erst ab Rechnungsstellung.</small>'
}

// Today's contract will expire while the lab works. The smaller open-market lot stays available.
function openingInvestment(s) {
  const id=s.product,o=automaticOrder(s,id),plan=orderPlan(s,o)
  const cash=forecastCash(s).next,raw=openingInputs(s,id,plan)
  const tech=guideResearch(s),other=techProduct(tech)
  const budget=other==null?null:openingBudget(s,other,marketLot(s,other))
  const ready=hasTech(s,tech)
  const lab=ready?button('Produktion vorbereiten','prepare:'+other):button('Zum Labor','followGoal:lab')
  const active=s.deliveries&&s.job
  const offer=button(active?'Weitere Serie prüfen':'Angebot ansehen','reviewOffer:'+id)
  const wait=budget&&!budget.affordable&&(s.accounts.length||!s.deliveries&&s.job)
  const tip=wait?'Warte den Zahlungseingang ab. Dann rechne die neue Serie noch einmal durch.':
    s.research?'Während das Labor arbeitet, kannst du den nächsten Auftrag sichern.':
    !budget?.affordable?'Prüfe erst eine weitere Serie auf der vorhandenen Anlage.':
    'Vergleiche eine weitere Serie mit dem nächsten Forschungsprojekt.'
  const actions=wait?[s.accounts.length?link('Zahlungskalender','cash'):button('Versand','followGoal:shipping'),offer,lab]:
    s.research||!budget?.affordable?[offer,lab]:[lab,offer]
  const details='<section class="opening-investment">'+
    (budget?openingBudgetRows(s,budget):row(techniques[tech][0],'In Arbeit · '+labDuration(s,tech)+' Mon.'))+
    row('Nach Löhnen und Fälligkeiten · '+dateAt(s.month+1),unitMark(cash))+
    (active?row('Bereits in Arbeit',s.delivered+' / '+active.qty+' × '+products[active.product].name):'')+
    row('Weitere Serie · '+o.name,o.qty+' × '+products[id].name)+
    (plan.issue?row('Termin offen',plan.issue):row('Geschätzter Gewinn',unitMark(orderCost(s,o,plan).net)))+
    row('Rest nach Materialkauf · '+unitMark(raw),unitMark(cash-raw))+'</section>'
  return {details,actions,tip,budget}
}

function openingGuide(s,goal,card) {
  const open=s.network.holiday==='offen'
  const next=open?null:openingInvestment(s)
  const jam=openingJam(s),quote=jam&&openingChoice(s)?openingDoor(s):null
  const compare=quote&&!quote.issue?button('Tür und Pausen vergleichen','compareDoor'):''
  const focus=(label,key)=>button(label,'followGoal:'+key)
  const cart=focus('Wagen zeigen','cart')
  const head=row(s.job.name,s.job.qty+' × '+products[s.product].name)+openingOutcome(s)
  const observe=group(s.purchase?focus('Anlieferung','truck'):'',focus('Maschinen','machine'),cart,
    focus('Packtisch','table'),focus('Versand','shipping'))
  let tip,actions,details=''
  if(jam&&quote) {
    tip=jam
    actions=[compare,cart,compare?'':button('Pausen versetzen · 0 M','talks')]
    details=open?openingAlternatives(quote):''
  } else if(s.cart.stopped&&!s.chatting&&!s.doorWork?.length) {
    tip='Transportweg zum Packtisch blockiert.'
    actions=[link('Engpässe','constraints'),cart]
  } else {
    const shipping=!open||s.packed+s.lift.load+s.delivered
    const action=s.purchase&&s.lastReceipt<0?focus('Anlieferung','truck'):s.cart.load||s.waiting?cart:focus('Maschinen','machine')
    const preview=!shipping&&openingChoice(s)&&canAddDoor(s)
    tip=passageProgress(s)||(shipping?'Mit der letzten Lieferung geht die Rechnung raus.':
      'Folge dem Wagen von der Fertigung zum Packtisch.')
    actions=[shipping?focus('Versand','shipping'):action,
      preview?button('Tür und Pausen vergleichen','compareDoor'):link('Auftrag','order')]
  }
  if(open) {
    details=paragraph(tip)+holidayRequest(s)+details
    tip='Verladet bis Ende Dezember 24 Stück. Wir zahlen sofort 32 M extra.'
  }
  details+=problemFollowup(s)+openingOrder(s)+brandHint(s.job.modelKey)+
    '<details data-fold="material"><summary>Materialfluss</summary>'+paragraph(machineRoute(s))+observe+'</details>'
  if(next) details+=panelFold('next-investment','Finanzbedarf · Schätzung',next.details+group(...next.actions))
  return card('fleet',goal,tip,actions,head,details)
}
