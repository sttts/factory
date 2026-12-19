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
  if(arg==='doorSite'&&s.doorWork?.length) point=[wallX+.5,s.doorWork[0].y+.5,.4]
  if(arg==='cart') point=[s.cart.x+.5,s.cart.y+.5,.8]
  if(arg==='table') point=[...deliveryPoint(s),.7]
  if(arg==='shipping') point=shippingBay(s)
  if(point) focusLocation(win,...iso(...point),1.6,240,160)
}
function openingHelp(arg) {
  return {truck:'Zeigt den Wareneingang für die bezahlte Lieferung.',machine:'Zeigt die erste Maschine dieser Serie.',
    doorSite:'Zeigt, wo die zweite Tür eingebaut wird.',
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
  return foundingPassage(s)&&!s.remodel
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
  return '<section class="opening-choice">'+row('Abwarten','0 M · Eilauftrag in Gefahr')+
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
    '<small>Bis Ende Dezember holen wir 24 Stück vorab ab. Dafür gibt es sofort 32 M extra und eine eigene Rechnung. Sonst holen wir alles auf einmal ab.</small></aside>'
}
function openingOutcome(s) {
  if(s.network.holiday==='geliefert') {
    const part=s.job?.firstDrop
    return row('✓ Weihnachts-Eilauftrag','+32 M')+(part?firstDropRow(s,part):'')
  }
  if(s.network.holiday==='verpasst'&&s.month===2) return paragraph(s.foundingProduct?
    'Der Eilzuschlag entfällt. Der Restauftrag bleibt bestehen.':
    'Die Weihnachtskekse gehen in Papiertüten. Der Restauftrag bleibt bestehen.')
  if(s.network.holiday!=='offen') return ''
  return row('Bis Ende Dezember · +32 M',Math.min(24,s.delivered)+' / 24 · '+clockText(countdown(2*MONTH-s.time)))+meter(100*Math.min(24,s.delivered)/24)
}

function firstDropRow(s,part) {
  const status=s.month>=part.month?'Zahlung erhalten':dateAt(part.month)
  return row('Teilrechnung · '+part.qty+' × '+products[s.foundingProduct??0].name,mark(part.amount)+' · '+status)
}

// Separate money already invoiced from the forecast for the rest of the run.
function openingOrder(s) {
  const j=s.job,plan=orderPlan(s,j)
  const due=plan.issue||'≈ '+mark(plan.payable)+' · '+dateAt(plan.payment)
  return orderSteps(s)+row('Noch zu verladen',Math.max(0,j.qty-s.delivered)+' · '+dateAt(j.due))+
    (j.firstDrop?firstDropRow(s,j.firstDrop):'')+row(j.firstDrop?'Restzahlung':'Zahlung nach der letzten Palette',due)+group(link('Auftragsbuch','order'),link('Kalkulation','estimate'))
}
function openingPayment(s) {
  const split=s.lastBill?.firstDrop
  if(split) return firstDropRow(s,split)+row('Restzahlung · '+finalLoadQty(s.lastBill)+' × '+products[s.lastBill.product].name,
    mark(s.lastBill.income-split.amount)+' · '+(s.month>=s.lastBill.due?'Zahlung erhalten':dateAt(s.lastBill.due)))
  const first=s.deliveries<=1&&s.achievements?.invoice
  const invoice=first||s.lastBill
  if(!invoice) return ''
  const paid=first?!!s.achievements.receipt:s.month>=invoice.due
  return row('Rechnung gestellt · '+dateAt(invoice.month),properName(tr(invoice.customer||invoice.name||'')))+
    row(paid?'Zahlung erhalten':'Eingang '+dateAt(invoice.due),'+'+mark(invoice.amount??invoice.income))
}

// Research and construction can overlap the current order. Include open invoices on their expected payment dates.
function openingBudget(s,id,order=automaticOrder(s,id)) {
  const tech=productTech(id),ready=hasTech(s,tech),running=s.research?.id===tech
  const research=ready||running?0:researchQuote(s,tech).cost
  const months=ready?0:labDuration(s,tech)
  const {cost:equipment,build,pending}=launchTiming(s,id)
  const release=s.month+months+build/MONTH
  const lot=months?{...order,release:Math.max(order.release||0,release)}:order
  const queue=lot===s.job||s.orderQueue.includes(lot)?s.orderQueue:[...s.orderQueue,lot]

  // The estimate budgets for buying the missing inputs. The live order still waits for the owner's purchase.
  const plans=scheduleOrders(s.autoBuy?s:{...s,autoBuy:true},queue)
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

  // Keep the operating buffer intact when buying equipment or research. A signed lot
  // already has its inputs and missing equipment in the list of commitments.
  const signed=order===s.job||s.orderQueue.includes(order)
  const required=research||equipment?bankAmount(investmentReserve(s)+research+
    (signed?0:plan.investment+materials+transport+upkeep)):0
  const affordable=!issue&&minimum!==null&&minimum>=0&&s.money>=required
  return {id,order,tech,research,months,equipment,build,pending,materials,wages,due,income:plan.payable,net,minimum,issue,required,affordable}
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
  const payment=order.spot?'Der Käufer zahlt bei Abholung.':'Offene Rechnungen zählen erst am erwarteten Zahlungstag.'
  return row(products[id].name,project)+openingEquipment(s,q)+
    row('Material für '+order.qty+' Stück',unitMark(materials))+
    (q.required?row('Finanzbedarf',unitMark(q.required)):'')+
    (q.required>s.money?row('Fehlbetrag',unitMark(bankAmount(q.required-s.money))):'')+
    (due===null?row('Termin offen',issue):row('Löhne bis zur Zahlung',unitMark(wages))+
      row(order.name,'≈ '+mark(income)+' · '+dateAt(due))+
      row('Tiefster Kontostand bis '+dateAt(due),profitLabel(minimum)))+
    (due!==null&&issue?paragraph(issue):'')+
    '<small>Schätzung zu heutigen Preisen. Käufe sind sofort abgezogen. <span>'+payment+'</span></small>'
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

function openingGuide(s,goal,step,card) {
  const focus=(label,key)=>button(label,'followGoal:'+key)
  const cart=focus('Wagen zeigen','cart')
  const truck=s.purchase?focus('Anlieferung zeigen','truck'):''
  const machine=focus('Maschine zeigen','machine')
  const observe=group(truck,machine,cart,focus('Packtisch','table'),focus('Versand','shipping'))
  const material=extra=>s.job?
    '<details data-fold="material"><summary>Materialfluss · '+products[s.job.product].name+'</summary>'+
    paragraph(machineRoute(s))+observe+openingOrder(s)+extra+'</details>':''

  // Follow the moving load without offering a construction plan before the cart is involved.
  if(step==='flow') {
    const tip=truck?'Das Material ist bezahlt. Folge der Lieferung zur Fabrik.':'Die Fertigung läuft an. Als Nächstes holt der Teilewagen die ersten Teile ab.'
    return card('fleet',goal.title,tip,[orderLink(s.job),truck||machine],'',material(''),step)
  }
  // Keep the remaining step actionable while the optional comparison runs in the background.
  if(!openingCrossing(s)) return card('fleet',goal.title,
    'Kein messbarer Vorteil. Prüfe den nächsten Engpass oder wähle ein anderes Ziel.',
    [link('Engpässe','constraints'),button('Andere Ziele','guidePick')],'',material(''),step)
  const quote=singlePassage(s)&&!s.remodel?openingDoor(s):null
  const plan=quote&&!quote.issue&&canAddDoor(s)
  const stagger=s.talks?link('Pausen regeln','shift'):''
  const build=plan?button(s.talks?'Tür und Pausen vergleichen':'Durchgang planen','compareDoor'):''
  const site=s.doorWork?.length?focus('Baustelle zeigen','doorSite'):''
  const action=build||stagger||site||link('Engpässe','constraints')
  const tip=site?'Die Tür öffnet sich, sobald die Bauarbeiten fertig sind.':openDoorCount(s)>1?
    'Die zweite Tür ist fertig. Versetze die Pausen, damit der Weg zum Packtisch frei bleibt.':
    openingJam(s)||'Auf dem Weg zum Packtisch teilen sich Wagen und Belegschaft eine Tür.'
  return card('fleet',goal.title,tip,[action,cart,link('Auftrag','order')],'',
    material(quote&&!plan&&stagger?openingAlternatives(quote):''),step,quote)
}

// Keep every shortcut reversible. The quote, delivery, service and delegation each require a separate decision.
function workshopAdvice(s,goal,step,card) {
  if(step==='flow'||step==='layout') return openingGuide(s,goal,step,card)
  const pick=button('Auftrag selbst wählen','reviewOffer:'+s.product)
  const show=(icon,tip,...actions)=>card(icon,goal.title,tip,actions,'','',step)
  if(step==='order') {
    const automatic=s.autoOrder||supervision(s,0,'sales')
    const tip=automatic?'Nur selbst gewählte Aufträge zählen. Du kannst den nächsten selbst annehmen.':
      goal.key==='paidStreak'?'Wähle drei Aufträge selbst. Bleibt nach der dritten Zahlung insgesamt Geld übrig?':
      'Vergleiche Gewinn, Lieferfrist und den Geldbedarf bis zur Zahlung.'
    return show('cargo',tip,pick,automatic?button('Vertrieb','guideAuto:sales'):link('Zahlungskalender','cash'))
  }
  if(step==='supply') {
    const market=button('Lieferanten vergleichen','followGoal:vendors')
    if(!storage(s).free) return show('cargo','Verkaufe freie Bestände oder erweitere das Lager.',link('Lager','storage'),market)
    if(!s.available[s.product]) return show('cargo','Neue Angebote gibt es am Monatsanfang.',button('Einkauf','followGoal:market'))
    if(!comparisonLot(s,s.product,1)) return show('cargo','Prüfe die nächsten Zahlungseingänge und deinen Kreditrahmen.',
      link('Zahlungskalender','cash'),link('Hausbank','bank'))
    return show('cargo','Vergleiche Preis und Lieferzeit für die fehlende Menge.',market,button('Zum Einkauf','followGoal:market'))
  }
  if(step==='care') {
    const o=workshopDrive(s)
    const tip=o.health>0?'Eine kurze Wartung jetzt verhindert einen Ausfall.':'Die Maschine steht. Lass sie warten.'
    return show('machines',tip,button('Wartung prüfen','followGoal:care-'+machineKey(o)),link('Auftragsbuch','order'))
  }

  // Show the actual due date of the owner's next invoice, even if another customer pays first.
  const invoice=workshopInvoice(s)
  const ledger=link('Kassenbuch','account')
  if(invoice) return show('cargo','Die Ware ist beim Kunden. Die Rechnung ist noch offen.',link('Zahlungskalender','cash'),pick,ledger)
  const order=signedOrderStep(s,workshopOrder(s))
  const tip=order.blocked||s.purchase?.product===s.product?order.tip:
    'Vergleiche die Kalkulation mit der Abrechnung. Über drei Aufträge muss der Betrieb mehr einnehmen als ausgeben.'
  return show('cargo',tip,order.action,ledger,pick)
}
