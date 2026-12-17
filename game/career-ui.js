'use strict'

// The report and the certificate use the same frozen comparison. A tie is never a lead.
function raceRows(r) {
  const title=!r.total?'Noch kein Absatz':!r.gap?'Gleichstand':r.lead?'Vorsprung':'Rückstand'
  return row(products[r.product].name+' · '+shareText(r.percent),dateAt(r.from)+' – '+dateAt(r.through))+
    (r.units?row(r.rival,r.units+' Stück'):'')+row(title,r.total?Math.abs(r.gap)+' Stück':'—')
}
function plantContribution(s,p) {
  const site=siteFor(p)
  const result=p.bought!=null&&p.bought<s.month&&p.profit!=null
  return row(siteOutput(site),site.lot*activeHalls(s,p)+' Stück / Monat')+
    row(result?'Monatsergebnis':'Monatsprognose',unitMark(result?p.profit:outsideResult(s,p)))+
    partnership(s,p)
}
const firstDecisions={express:'Nachschub fürs Stammwerk',sell:'Verkauf',kit:'Fertigung begonnen',produce:'Produktion'}
function directorReceipt(p) {
  const item=p.firstDecision
  return item?'<div class="first-decision">'+row('Erste Amtshandlung',dateAt(item.month))+
    row(firstDecisions[item.action]+' · '+item.qty+' Stück',profitLabel(item.amount))+'</div>':''
}
function careerHome() {
  return button('Erste Werkstatt','locate:0')
}
function careerLink() {
  return link('Karriere','career')
}
function houseMarkActive(s,id) {
  return s.houseMark?.product===id&&s.houseMark.companyName===(s.identity?.companyName||'FACTORY AG')
}
function imprintButton(id) {
  return button('Unter eigenem Namen verkaufen','imprint:'+id)
}
function houseLabel(s,id,withButton=true) {
  if(!s.skills.includes(id)) return ''
  const active=houseMarkActive(s,id)
  const name=active?companyLabel(s.houseMark):companyLabel(s.identity)
  return row('Eigenmarke',name+' · '+(modelCards.get(modelFor(s,id))?.model||products[id].name))+
    (active?row('Verpackt',(s.job?.product===id?s.job.imprint?.qty||0:0)+' Stück'):
      withButton?imprintButton(id):'')
}

const expansionChecks={
  quarter:[careerTitles.quarter,'Die letzten drei vollen Monate müssen im Betrieb zusammen ein Plus ergeben. Kredite zählen nicht.'],
  stable:['Der Laden läuft','Schließe sechs Monate mit Gewinn in der Summe ab. Vergleiche die Kosten der Aufträge.'],
  demand:['Nachfrage prüfen','Der Absatz reicht noch nicht für eine weitere Linie. Prüfe neue Aufträge.'],
  pair:['Zwei rentable Linien','Fertige auf zwei Linien gleichzeitig verschiedene Produkte. Beide Aufträge müssen bezahlt sein und Gewinn bringen.']
}
// Show the rolling result while it can change and the number of statements while the book fills up.
function foundationOptions(s,add) {
  const result=operatingQuarter(s)
  if(!careerDone(s,'quarter')) add('quarter',result!=null?unitMark(result):
    (s.history||[]).slice(0,3).filter(m=>Number.isFinite(m.operating)).length+' / 3')
  if(!careerDone(s,'reserve')) add('reserve',requirementValue(s,'reserve'))
}

// Suggestions are ordered by what the company can actually do next. Other choices remain available.
function careerOptions(s) {
  const count=controlledPlants(s),owned=allPlants(s).filter(p=>p.owned)
  const personal=owned.find(p=>!p.director)
  const connection=missingConnection(s,owned)
  const contract=repeatCustomer(s)
  const expansion=count?linkedPlant(s):guidePlant(s)
  const lines=productiveLines(s)
  const developed=researchEvidence(s)!==undefined
  const ready=lines>=2&&provenPair(s)&&operatingQuarter(s)>0&&(developed||workshopResearch(s)==null)
  const investor=ready&&expansion&&holding(expansion.p)>0&&expansion.price<=Math.min(s.money,forecastCash(s).next)
  const goals=new Map()
  const add=(key,score,fields={})=>{
    if(!goals.has(key)) goals.set(key,{key,title:guideTitles[key],score,...fields})
  }

  if(passageAvailable(s)&&!s.remodel) add('layout','',passageLesson(s))
  if(!s.careerChoice) add('choice','0 / 1')
  if(!careerDone(s,'paidStreak')) {
    const focus=workshopFocus(s)
    if(focus!=='paidStreak'&&!passageAvailable(s)) add(focus,'')
    add('paidStreak',paymentProgress(s,personalWindow(s)).score)
  }
  if(lines>1&&!provenPair(s)) add('paidDuo',paidDuoProgress(s,true)+' / 2')
  const plant=owned.find(p=>!p.firstOperation)
  if(plant&&!careerDone(s,'operated')) add('operated','0 / 1',{plant})

  // A lead in one market is no reason to abandon the other sites. Pick a real gap, then the narrowest lead.
  const race=marketChallenge(s)
  const comparison={race,personal,connection}
  const lead=()=>add('lead',race.lead?shareText(race.percent):race.qty+' / '+(race.units+1),
    {comparison,title:race.lead?'Vorsprung sichern':careerTitles.lead})
  const control=()=>add('control',holding(expansion.p)+' / 51 %',{expansion,title:count?'Nächste Mehrheit':careerTitles.control})
  const director=()=>add('director',owned.filter(p=>p.director).length+' / '+owned.length,
    {comparison,title:careerDone(s,'director')?'Werksleitung':careerTitles.director})
  if(count>=magnateGoal&&!race.lead) lead()
  if(personal&&!careerDone(s,'director')) director()
  if(connection) add('link',s.network.routes.length+' / '+(s.network.routes.length+1),{comparison,title:'Werke verbinden'})

  // Keep the first workshop profitable before asking it to finance another plant.
  const regular=()=>add('regular',(s.network.clients[contract.customer]?.orders||0)+' / 2',contract)
  const foundation=()=>{
    if(!careerDone(s,'profit')) {
      const m=s.runningMonth
      add('profit',unitMark(m?m.income-m.expenses:0))
    }
    if((contract.signed||contract.repeat)&&!careerDone(s,'regular')) regular()
    foundationOptions(s,add)
  }
  const series=secondProduct(s)===undefined?null:nextSeriesGoal(s)
  const early=!count&&s.deliveries&&!s.research&&!s.lines.length&&!(series&&developed)
  if(early) foundation()
  if(!careerDone(s,'buying')&&s.purchasesLearned&&!s.autoBuy&&!supervision(s,0,'buying')) add('buying',s.purchasesLearned+' / 3')
  if(careerDone(s,'buying')&&(!careerDone(s,'delegated')||s.ambition==='delegated')) {
    const policy=managementPolicy(s,0)
    const steps=Number(!!executive(s,'buying'))+Number(supervision(s,0,'buying')===2)+Number(policy.budget>0&&policy.price>0)
    add('delegated',steps+' / 3')
  }

  // The player can learn ahead of schedule. The automatic path keeps the four lessons in order.
  if(!careerDone(s,'routines')) add('routines',requirementValue(s,'routines'))
  if(!developed&&!lessonSatisfied(s,'invention')) {
    const tech=workshopResearch(s)
    if(tech!==undefined) add('invention',requirementValue(s,'invention'),{tech})
  }
  if(!careerDone(s,'modernize')&&modernizationPlan(s).machine) add('modernize','0 / 1')

  if(investor) control()

  // Different products need overlapping runs. A recipe change alone does not count.
  if(lines>=2&&!careerDone(s,'duo')) add('duo',duoProgress(s)+' / 2')

  // A drawing is only the beginning of a series. Follow it through its first receipt.
  if(series) goals.set(series.key,{...series,title:guideTitles.series})
  const parallel=()=>add('parallel',lines+' / 2')
  if(!count&&s.deliveries&&lines<2) parallel()
  if(!early) foundation()
  if(!careerDone(s,'brand')) {
    const id=s.houseMark?.product??s.product
    const labelled=s.job?.product===id&&s.job.imprint?.qty
    add('brand',labelled?s.delivered+' / '+s.job.qty:'0 / 1',{id})
  }
  const belt=()=>add('automatic',(s.job?.autoPacks||0)+' / '+automaticLot)
  if(!careerDone(s,'automatic')&&(hasTech(s,9)||!techIssue(s,9))) belt()
  if(thirdLineReady(s)) add('third','2 / 3')
  if(!careerDone(s,'stable')) add('stable',periodBalance(s,6,'profit'))
  if(!careerDone(s,'punctual')) {
    const rescue=deliveryRescue(s)
    if(rescue) add('punctual',(s.onTime||0)+' / 5',{rescue})
  }
  if(!careerDone(s,'loyal')&&contract.customer) add('loyal',Math.max(0,(s.network.clients[contract.customer]?.orders||0)-1)+' / 3',contract)
  if(!careerDone(s,'employer')&&(s.ambition==='employer'||s.history?.[0]?.satisfaction<80)) {
    const mood=tradingWindow(s,3,'satisfaction')
    add('employer',mood==null?'— / 80 %':Math.floor(mood/3)+' / 80 %')
  }
  if(!careerDone(s,'gain')&&s.job&&!s.job.internal&&!s.remodel&&!s.incident&&!s.strike) {
    const fault=productionDiagnosis(s).primary
    if(fault?.level==='fault'&&['busy','overload','road','traffic'].includes(fault.kind)&&
      !fault.line&&remedyOffers(s,fault).some(o=>!o.blocked&&['door','assign','buffer','stagger'].includes(o.key)))
      add('gain','+20 %')
  }
  if(!careerDone(s,'capital')) add('capital',mark(earnedWealth(s))+' / 1.000 M')
  if(!careerDone(s,'car')) add('car',mark(wealth(s))+' / '+mark(directorCars[1].at))
  if(!race.lead) lead()
  if(personal) director()
  if(count&&s.deliveries&&lines<2) parallel()
  if(!careerDone(s,'branch')&&(ready||count||s.guideTarget?.key==='branch')) add('branch','0 / 1')

  // Manual bids remain available at every plant. Honour a goal pinned by an older company.
  if(expansion&&(ready||s.ambition==='control'||s.ambition==='stake')) {
    if(!careerDone(s,'stake')) add('stake','0 / 1 %',{expansion})
    control()
  }
  if(!careerDone(s,'regular')&&contract.customer) regular()
  if(!careerDone(s,'automatic')) belt()
  const stage=s.ambition==='estate'?estateThresholds.indexOf(s.ambitionAt):estateStage(s)
  if(stage<estateThresholds.length) {
    const target=estateThresholds[stage]
    add('estate',Math.max(0,Math.floor(100*wealth(s)/target))+' %',{title:'Anwesen',stage,target})
  }
  lead()
  if(!careerDone(s,'buying')&&!supervision(s,0,'buying')) add('buying',(s.purchasesLearned||0)+' / 3')
  return goals
}

// The same short comparison follows a purchase and the title. No suggested action signs a contract.
function groupAlternatives(s,goal) {
  if(!goal.comparison||!controlledPlants(s)) return ''
  const options=[]
  const {personal:p,connection:line,race}=goal.comparison
  if(p&&goal.key!=='director') {
    options.push(row('Einkauf und Verkauf abgeben · '+mark(directorSalary(p))+' / Monat',
      button('Werksleitung · '+siteFor(p).name,'visit:'+p.id)))
  }
  if(line&&goal.key!=='link') {
    options.push(row('Eigener Nachschub · '+unitMark(tripPrice(s,1))+' je Fahrt',
      button(routeLabel(line.route),'supplyRoute:'+line.p.id)))
  }
  if(goal.key!=='lead') {
    options.push(row((race.lead?'Vorsprung':'Rückstand')+' · '+Math.abs(race.gap)+' Stück',
      button('Marktanteile · '+products[race.product].name,'volumes:'+race.product)))
  }
  return options.length?'<div class="goal-comparison"><b>Andere Ziele</b>'+options.join('')+'</div>':''
}

// Only the extra table can prove that a new line has started. A second recipe uses the same floor.
function parallelAdvice(s,goal,card) {
  const title=goal.title
  const crew=link('Bewerbungen','hire')
  const shop=link('Belegschaft','crew')
  const line=s.lines.find(l=>!l.done)
  if(line) {
    const inspect=button('Linie '+line.id,'followGoal:line-'+line.id)
    const building=line.buildUntil>s.time
    const status=building?'Im Bau · '+countdown(line.buildUntil-s.time)+' s':line.state
    const info=row(products[line.product].name,status)+row('Besetzung',lineHeadcount(line)+' / 3')
    const actions=missingLineJob(line)?[crew,inspect,shop]:[inspect,shop]
    return card('machines',title,'Sobald das erste Stück am eigenen Packtisch verpackt ist, zählt die Linie.',actions,info)
  }
  const removed=s.presses.findIndex(p=>p.removed)
  if(removed>=0) return card('machines',title,'Fertigung planen',[link('Werkstatt','press'+removed)])
  const {need,funding}=goal
  const {room}=funding.line
  const second=goal.key==='parallel'
  const more=second?'':panelFold('funding-'+goal.key,need?'Was fehlt noch?':'Voraussetzungen',fundingRows(s,goal))
  const show=(tip,actions,details='')=>card('machines',title,tip,actions,details,more)
  if(s.remodel) return show('Erst den laufenden Umbau abschließen.',[link('Produktion','production')])
  const issue=parallelPlan(s,goal.id).issue
  if(issue&&issue!=='Zu wenig Geld') return show(issue,[link('Bauland','land'),shop])

  // Planning is free. A financial warning changes the next action, never the chosen product.
  const plan=button('Fertigungslinie planen','followGoal:parallel')
  const team=room?crew:shop
  if(need==='land') return show('Für drei weitere Arbeitsplätze brauchst du mehr Platz.',[link('Bauland','land'),plan])
  if(need==='staff') return show('Die neue Linie arbeitet parallel. Sie braucht drei Leute und einen eigenen Packtisch.',
    [team,plan])
  if(need==='pair') return show(expansionChecks.pair[1],[plan,pairedOrderAction(s)])
  if(need==='demand'||need==='profit') return show(need==='demand'?expansionChecks.demand[1]:
    'Zu diesen Preisen bleibt kein Gewinn. Vergleiche die Angebote oder warte auf bessere Preise.',
    [plan,button('Angebot ansehen','reviewOffer:'+goal.id)])
  if(need) {
    const step=incomeStep(s,{mainOnly:need==='proof'})
    if(need==='cash') return show('Du kannst schon planen. Für den Bau fehlt noch Geld.',second?[step.action,plan]:[plan,step.action])
    if(need==='proof') return show('Planen ist kostenlos. Baue erst, wenn zwei Aufträge in Folge bezahlt sind und Gewinn bringen.',[plan,step.action])
    const loss=need==='quarter'&&operatingQuarter(s)<0
    return show(loss?'Dein Betrieb hat in den letzten drei Monaten mehr ausgegeben als eingenommen. Plane jetzt, baue später.':
      expansionChecks[need][1],second&&loss?[link('Kassenbuch','account'),plan]:[plan,step.action])
  }
  if(second) return show('Prüfe, wie die zweite Linie in die Halle passt. Erst der Bauauftrag kostet Geld.',[plan,link('Kassenbuch','account')])
  return show('Die neue Linie arbeitet parallel. Sie braucht drei Leute und einen eigenen Packtisch.',
    [plan,team,link('Zahlungskalender','cash')])
}

function otherLineProduct(s,side) {
  const options=s.skills.filter(id=>id!==side.product)
  return options.find(i=>!finishBudget(s,i))??options.find(i=>i!==0)??options[0]
}

// Follow the partner of a paid lot before suggesting a fresh pair or an unrelated receipt.
function pairedOrderAction(s) {
  const pair=pendingLotPair(s)
  if(!pair) return link('Produktion','production')
  const entry=orderEntries(s).find(e=>pair.ids.includes(e.order.lotId))
  if(entry) return orderStep(s,entry).action
  return link('Zahlungskalender','cash')
}

// Prefer a live pair over a queued order. Two extra lines can also work without the main table.
function upcomingDuo(s) {
  const active=s.lines.filter(l=>l.remaining)
  const side=active.find(l=>l.product!==s.job?.product)||active[0]||s.lines.find(l=>l.done)
  const different=o=>o&&!o.internal&&o.product!==side.product
  const other=different(s.job)?s.job:active.find(different)||s.orderQueue.find(different)
  return {side,other,id:other?.product??otherLineProduct(s,side)}
}
function duoAdvice(s,goal,card,{side,other,id}=upcomingDuo(s)) {
  const secondLine=s.lines.includes(other)
  const book=link('Auftragsbuch','order')
  const inspect=l=>button('Linie '+l.id,'followGoal:line-'+l.id)
  const next=id===undefined?button('Zum Labor','followGoal:lab'):secondLine?inspect(other):other?book:finishBudget(s,id)?
    button('Fertigung planen','finishPlan:'+id):button('Angebot ansehen','reviewOffer:'+id)
  const rows=row('Linie '+side.id,products[side.product].name)+
    (id===undefined?'':row(secondLine?'Linie '+other.id:'Stammwerk',products[id].name))
  const tip=goal.key==='paidDuo'?expansionChecks.pair[1]:
    'Verpacke zwei verschiedene Produkte auf getrennten Linien, während beide Aufträge laufen.'
  return card('machines',goal.title,tip,[next,inspect(side),next===book?'':book],rows)
}

function careerAdvice(s,goal,card) {
  const {key,title,score}=goal
  if(key==='delegated') {
    const lead=executive(s,'buying'),policy=managementPolicy(s,0)
    const gap=buyerShortfall(s)
    const budget=policy.price>0&&policy.budget>0
    const hire=button('Einkaufsleitung','routineDesk:buying')
    const next=gap>0?incomeStep(s).action:!budget?button('Vorgaben','routineDesk:limits'):hire
    const pay=buyerQuotes(s).map(q=>row(q.name,mark(q.salary)+' / Monat')).join('')
    const terms=row('Monatsbudget',mark(policy.budget))+row('Preisgrenze',mark(policy.price))+
      row('Einkauf',lead?mandateModes[supervision(s,0,'buying')]:'Unbesetzt')
    return card('cargo',title,gap>0?'Erst die laufenden Kosten sichern. Vergleiche den geschätzten Gewinn pro Monat.':
      'Stelle eine Einkaufsleitung ein. Wähle „In Grenzen ausführen“ und setze Monatsbudget und Preisgrenze.',
      [next,hire],pay+terms+(gap>0?row('Fehlbetrag',unitMark(gap)):''))
  }
  if(key==='operated') {
    const p=goal.plant
    return card('hall',title,'Lass das Werk produzieren oder liefern. Du kannst es selbst führen oder eine Werksleitung einsetzen.',
      [button('Werk ansehen','visit:'+p.id),managementLink(p.id)],row('Werk ansehen',siteFor(p).name))
  }
  if(key==='branch') return card('region',title,'Prüfe Bauland und laufende Kosten. Das Werk zählt am Tag der Eröffnung.',
    [link('Bauland','land'),link('Zahlungskalender','cash')])
  if(key==='buying') {
    const ordered=s.purchase?.product===s.product||inbound(s,0,s.product)>0
    const covered=s.autoBuy||supervision(s,0,'buying')
    const action=covered?button('Einkaufsautomatik','guideAuto:buying'):
      ordered?button('Einkauf','followGoal:market'):button('Lieferanten vergleichen','followGoal:vendors')
    const tip=ordered?'Diese Ladung ist schon bestellt. Den nächsten Auftrag kannst du selbst versorgen.':
      'Bestelle fehlendes Material selbst. Pro Auftrag zählt der erste Wareneingang. Automatische Bestellungen zählen nicht.'
    return card('cargo',title,tip,[action,link('Kundenanfragen','product')])
  }
  if(key==='quarter'||key==='stable'||key==='capital'||key==='car') {
    const step=incomeStep(s)
    const tip=expansionChecks[key]?.[1]||{
      capital:'Steigere das Firmenvermögen um 1.000 M über das Gründungsvermögen. Auch die erste Halle hatte schon einen Wert.',
      car:'Der bessere Dienstwagen kommt von selbst, sobald das Firmenvermögen reicht.'
    }[key]
    const months=key==='quarter'?(s.history||[]).slice(0,3).reverse()
      .map(m=>row(dateAt(m.month),Number.isFinite(m.operating)?profitLabel(m.operating):'—')).join(''):''
    // A shipment advances the order. The progress here is measured in money.
    const period=key==='quarter'||key==='stable'
    const label=key==='quarter'?'Operativer Cashflow · 3 Monate':'Gewinn · 6 Monate'
    const result=period?months+row(label,score):careerProgress(s,goal)
    return card('hall',title,tip,[step.action,link('Betriebsstatistik','stats')],result)
  }
  if(key==='punctual') {
    const rescue=deliveryRescue(s)
    if(rescue) return card('cargo',title,'Lieferanten vergleichen',
      [button('Lieferanten vergleichen','followGoal:vendors'),link('Auftrag zeigen','order')],
      row(s.job.name,dateAt(s.job.due))+row(rescue.name,rescue.qty+' × '+products[rescue.id].material+' · '+mark(rescue.cost)))
    const step=incomeStep(s,{shipment:true})
    return card('cargo',title,'Liefere fünf Kundenaufträge in Folge pünktlich. Sofortverkäufe zählen nicht.',
      [step.action,link('Kundenkartei','clients')],step.detail)
  }
  if(key==='employer') return card('hall',title,'Erreiche im Schnitt der letzten drei Monatsenden mindestens 80 % Zufriedenheit.',
    [link('Belegschaft','crew'),link('Pausen regeln','shift')],row('Stimmung',score))
  if(key==='gain') return card('machines',title,'Behebe einen Engpass und schaffe im Vergleich danach mindestens 20 % mehr Stück.',
    [link('Engpässe','constraints'),link('Produktion','production')])
  if(key==='retrofit') {
    const best=goal.upgrade
    return card('machines',title,'Wähle eine Maschine. Erst der fertige Einbau zählt.',
      [best?button(best.name,'inspectRetrofit:'+best.key):'',link('Maschinen aufrüsten','labMachines')],
      best?row(best.next,best.status==='working'?'Im Bau · '+Math.ceil(best.remaining)+' s':mark(best.price)+' · '+best.seconds+' s'):'')
  }
  if(key==='duo') return duoAdvice(s,goal,card)
  if(key==='parallel'||key==='third') return parallelAdvice(s,goal,card)
  if(key==='regular'||key==='loyal') {
    const {customer,signed,repeat}=goal
    const order=signed?signedOrderStep(s,signed).action:repeat?
      button('Kundenanfragen · '+products[repeat.product].name,'reviewOffer:'+repeat.product):link('Kundenanfragen','product')
    const tip=key==='loyal'?'Liefere nach dem ersten Auftrag noch dreimal an denselben Kunden.':
      'Zwei Lieferungen an denselben Kunden öffnen den Weg zum Liefervertrag.'
    return card('cargo',title,tip,
      [order,link('Kundenkartei','clients')],row(customer||'Aufträge',score))
  }
  if(key==='profit') {
    const step=incomeStep(s)
    return card('hall',title,step.tip,[step.action,link('Betriebsstatistik','stats')],step.detail)
  }
  if(key==='brand') {
    const {id}=goal
    const active=houseMarkActive(s,id)
    const order=s.job?.product===id&&active?signedOrderStep(s,s.job).action:button('Kundenanfragen','reviewOffer:'+id)
    const catalog=button(active?'Produktkatalog':'Eigenmarke','catalog:'+id)
    return card('cargo',title,'Das Etikett gilt ab dem nächsten Stück. Die erste Lieferung macht die Marke bekannt.',
      active?[order,catalog]:[catalog,order],houseLabel(s,id,false))
  }
  if(key==='automatic') {
    const device=packingMachine(s)
    const action=device?link('Packtisch','table0'):hasTech(s,9)?button('Förderband','construct:conveyor'):
      button('Rollenbahnen','upgradePath:9')
    return card('machines',title,'Verpacke zwölf Stück in Folge mit Förderband oder Robotik. Das Band spart Zeit am Packtisch.',
      [action,link('Materialfluss','production')],row(device||'Förderband',score))
  }
  if(key==='director') {
    const p=goal.comparison.personal,site=siteFor(p)
    return card('hall',title,'Die Werksleitung plant Einkauf, Produktion und Verkauf. Du bestimmst die Lieferlinien.',
      [button('Werk ansehen','visit:'+p.id),managementLink(p.id)],
      row(site.name,directorName(site))+row('Werksleitung',mark(directorSalary(p))+' / Monat'))
  }
  if(key==='link') {
    const {route,p}=goal.comparison.connection
    return card('fleet',title,'Eine eigene Lieferlinie spart Zukäufe. Der Fahrer stellt trotzdem eine Rechnung.',
      [button('Transport planen','supplyRoute:'+p.id),link('Fuhrpark','fleet')],
      row(routeLabel(route),products[route.material].material)+row('Transport',unitMark(tripPrice(s,1))+' je Fahrt'))
  }
  if(key==='control'||key==='stake') {
    const {p,price}=goal.expansion
    const minority=key==='stake',cost=minority?stakeValue(p,1):price
    const reserve=forecastCash(s).next-cost
    const tight=cost>s.money||reserve<0
    const visit=button('Werk ansehen','followGoal:site-'+p.id)
    const tip=tight?'Erst die laufenden Kosten sichern. Vergleiche den geschätzten Gewinn pro Monat.':
      minority?'Du erhältst Dividenden. Am Werkstor entscheidet weiter die bisherige Leitung.':
      'Ab 51 % entscheidest du über Produktion, Personal und Lieferungen.'
    return card('region',title,tip,[visit,button('Übernahmekandidaten','groupView:bids')],
      row(siteFor(p).name,holding(p)+' % → '+(minority?'1':'51')+' %')+
      row('Anteilskauf',unitMark(cost))+row('Verfügbar',unitMark(s.money))+
      (minority?row('Rest nach Monatswechsel',unitMark(reserve)):takeoverReserve(reserve))+plantContribution(s,p))
  }
  if(key==='estate') {
    return card('hall',title,'Jeder einbehaltene Gewinn bringt das nächste Anwesen näher.',
      [button('Investitionsvergleich','invest:list'),button('Anwesen zeigen','focusEstate')],
      row(residences[goal.stage+1],mark(wealth(s))+' / '+mark(goal.target)))
  }
  const {race}=goal.comparison
  return card('region',title,'Nur ein klarer Vorsprung zählt. Auswärtige Anbieter gelten zusammen als ein Konkurrent.',
    [button('Marktanteile','volumes:'+race.product),
      s.skills.includes(race.product)?button('Kundenanfragen','reviewOffer:'+race.product):link('Konzernübersicht','groupDesk')],
    raceRows(race))
}

// Offer a small set of decisions tied to the current workshop. Incidents keep their own alerts.
function careerSuggestions(s,choices,selected) {
  const suggestions=new Map()
  const cause=key=>({buying:'supply',punctual:'supply',duo:'pair',paidDuo:'pair',layout:'flow',gain:'flow'})[key]||key
  const seen=new Set([cause(selected)])
  const offer=(key,why)=>{
    const id=cause(key)
    if(suggestions.size>=2||!choices.has(key)||key===selected||seen.has(id)) return
    seen.add(id)
    suggestions.set(key,why)
  }
  const rescue=choices.get('punctual')?.rescue
  if(rescue&&s.job) offer('punctual',s.job.name+' · '+products[rescue.id].material+' → '+rescue.name)
  if(choices.has('delegated')&&!buyerShortfall(s)) offer('delegated','Einkauf abgeben')
  if(!s.autoBuy&&choices.has('buying')&&materialQuotes(s,s.product)&&
    purchaseNeeds(s).some(n=>n.stock.id===s.product&&!n.pending)) offer('buying','Material für den Auftrag fehlt.')
  if(s.history?.[0]?.satisfaction<80) offer('employer','Die Stimmung liegt unter 80 %.')
  if(choices.get('regular')?.signed&&s.network.clients[choices.get('regular').customer]?.orders) offer('regular','Ein Stammkunde hat wieder bestellt.')
  if(choices.has('operated')) offer('operated','Das neue Werk wartet auf dich.')
  if(choices.has('duo')&&s.skills.length>1&&!fundedGoal(s,choices.get('duo')).need)
    offer('duo','Zwei Linien können gleichzeitig arbeiten.')
  if(choices.has('paidDuo')&&currentLotLinks(s).length) offer('paidDuo','Zwei Linien können gleichzeitig arbeiten.')
  if(suggestions.size===2) return suggestions
  if(choices.has('modernize')&&careerDone(s,'reserve')) {
    const plan=modernizationPlan(s)
    if(plan.phase==='ready'&&!plan.quote.reason&&plan.cost<=careerFunds(s))
      offer('modernize','Der Einbau lässt die Betriebsreserve unangetastet.')
  }
  if(choices.has('third')) offer('third','Das Werk kann eine weitere Linie finanzieren.')
  const study=choices.get('invention')
  if(study&&!s.research&&careerDone(s,'chapter1')&&careerDone(s,'reserve')&&careerDone(s,'routines')&&
     study.tech===workshopResearch(s,careerFunds(s)))
    offer('invention','Das Labor ist frei und die Reserve gesichert.')
  return suggestions
}

const keepsakeTitles={product:'Erstes Produkt',pallet:'Erste Palette',relief:'Engpass behoben',
  invoice:'Erste Rechnung',receipt:'Erste Rechnung beglichen',premium:'Weihnachts-Eilauftrag',
  thousand:'Tausend Stück verkauft',anniversary:'Zwanzig Jahre',...careerTitles}
const albumTitles={...keepsakeTitles,...chapterTitles}
function keepsakeDetail(s,e) {
  if(Object.hasOwn(chapterTitles,e.key)) return certificateDetail(s,e)
  const {key,product,customer,qty,companyName,amount}=e
  if(['product','invoice','receipt','premium'].includes(key)&&typeof sceneKeepsake==='function') return sceneKeepsake(s,e)
  const item=e.raw?products[product].material:products[product].name
  const cost=unitMark(amount)
  const label=e.modelKey?modelStamp(e.modelKey):''
  switch(key) {
    case 'product':return label+row(item,customer)
    case 'invoice':return row(customer,qty+' × '+item)+row('Rechnungsbetrag',cost)+row('Zahlungskalender',dateAt(e.due))
    case 'premium':return row(customer,qty+' × '+item)+row('Weihnachts-Eilauftrag',cost)
    case 'regular':return row(customer,qty+' × Aufträge')+row(item,cost)
    case 'pallet':return row(item,qty+' Stück')
    case 'buying':return row('Einkauf','3 / 3')
    case 'relief':case 'gain':return row(item,e.before+' → '+e.after)
    case 'loyal':case 'punctual':return row(customer,qty+' × Aufträge')
    case 'employer':return row('Stimmung',e.percent+' %')
    case 'quarter':case 'stable':case 'reserve':case 'capital':case 'car':case 'estate':return row(careerTitles[key],cost)
    case 'branch':return row(e.works,item)
    case 'invention':return row('Forschung',techniques[e.tech]?.[0]||item)
    case 'retrofit':return row('Erste Aufrüstung',e.upgrade||item)
    case 'parallel':case 'third':case 'series':case 'link':return row(careerTitles[key],item)
    case 'thousand':return row(departments[e.part]?.[3]||item,'1.000 Stück')
    case 'anniversary':return row('Stammwerk',item)
    case 'profit':return row('Einnahmen',unitMark(e.income))+row('Ausgaben',unitMark(e.expenses))+row('Gewinn vor Steuern',cost)
    case 'brand':return label+row(customer,qty+' × '+item)+row('Eigenmarke',properName(companyName))+
      row('Rechnungsbetrag · '+e.shipment+' Stück',cost)
    case 'automatic':return label+row('Stammwerk · '+e.machine,qty+' × '+item)
    case 'duo':return row('Stammwerk','Verpackt von')+
      e.packs.map(p=>row((p.line?'Linie '+p.line:'Hauptlinie')+' · '+products[p.product].name,properName(p.name))).join('')+
      paragraph('Hilde Band · „Und ich wollte die zweite Rolle Etiketten schon zurückschicken.“')
    case 'lead':return raceRows(e)+row('Eigener Absatz',qty+' / '+e.total+' Stück')
    case 'stake':case 'control':return row(e.works,e.before+' % → '+e.shares+' %')+
      row(item,cost)+row('Kasse',unitMark(e.cash))
    case 'director':return row(e.works,item)+row('Werksleitung',cost+' / Monat')
    case 'magnate':return row('Mehrheit',qty+' / '+magnateGoal)+paragraph('Der Titel gehört dir. Du kannst weiterspielen.')
  }
}

// When the winning payment closes the chapter, its certificate already contains all three receipts.
function memoryKey(s,key) {
  const a=s.achievements
  return key==='paidStreak'&&a?.chapter1&&a.paidStreak?.time===a.chapter1.time?'chapter1':key
}

// Keep original receipts together with the most recently celebrated event.
function careerPanel(s,win={}) {
  const events=Object.values(s.achievements||{}).filter(e=>Object.hasOwn(albumTitles,e.key)&&memoryKey(s,e.key)===e.key)
    .reverse().sort((a,b)=>b.time-a.time||Number(b.key==='receipt')-Number(a.key==='receipt'))
  const old=s.earlierFirsts?.map(key=>row(careerTitles[key],'✓')).join('')||''
  const cards=events.map(e=>{
    const {key,month,product,directorName,name}=e
    const art=key==='product'?'sample':['invoice','receipt','lead','magnate'].includes(key)?'clipping':'certificate'
    const paid=key==='receipt'?'<small>'+properName(tr(e.customer))+' · +'+unitMark(e.amount)+'</small>':''
    return '<details data-fold="keepsake-'+key+'" class="'+art+'"><summary>'+
      sampleImage(product,e.raw)+'<span>'+albumTitles[key]+'<small>'+dateAt(month)+'</small>'+paid+'</span></summary>'+
      '<section><b>'+companyLabel(e)+'</b>'+(directorName?' · '+properName(directorName):'')+
      (name?'<div>'+name+'</div>':'')+partyPicture(s,e)+keepsakeDetail(s,e)+'</section></details>'
  })
  const latest=events[0]
  const last=latest?'<div class="last-party">'+partyPicture(s,latest)+'<span>✓ '+tr('Zuletzt gefeiert')+
    '<strong>'+albumTitles[latest.key]+'</strong></span></div>':''
  const papers=last+'<div class="keepsakes">'+cards.join('')+old+'</div>'
  const album=panelFold('memories','Erinnerungen',latest||old?papers:paragraph('Noch keine Erfolge.'),win.albumFirst)
  const index=win.careerChapter??activeChapter(s),selected=chapters[index]
  const choices=careerOptions(s),goal=selectedGoal(s,choices)
  const heading=careerTabs(s,index)+
    '<section class="chapter-sheet" id="chapter-sheet" role="tabpanel" aria-labelledby="chapter-'+index+'">'+
    careerMilestones(s,index,choices)
  const proof=panelFold('proof-'+selected.key,'Abrechnung zeigen',chapterChecklist(s,selected))
  const picking=index===activeChapter(s)?careerDeck(s,win,choices,goal):''
  const ledger=panelFold('career-finances','Ergebnis und Rücklage',chapterBook(s))
  const links=group(careerHome(),link('Packtisch','table0'),link('Direktion','office'))+magnateProgress(s)+
    group(link('Konzernübersicht','groupDesk'),button('Branchen','groupView:strategy'),link('Forschung','lab'))
  return heading+picking+proof+'</section>'+album+ledger+panelFold('career-more','Weitere Möglichkeiten',links)
}
function careerAction(s,command,arg,win) {
  if(command!=='imprint') return deskGoalAction(s,command,arg,win)
  setHouseMark(s,+arg)
  return true
}

// Receipts use the date of the actual payment, even if an older delivery is paid later.
const signedCents=n=>Number.isSafeInteger(n)?(n>0?'+':'')+unitMark(n===0?0:n/100):'—'
function receiptSummary(r) {
  const product=products[r.product]?.name
  return [r.customer,r.qty&&product?r.qty+' × '+product:product,'#'+r.lotId].filter(Boolean).join(' · ')
}
function paymentCosts(r) {
  return row('Kosten',r.cost==null?'—':signedCents(-r.cost))+(r.penalty?row('Bereits abgezogen',signedCents(-r.penalty)):'')
}
function paymentEvidence(r,full=false) {
  const date=cashDate(Math.floor(r.paid),3)
  const margin=row(date+' · Marge',signedCents(r.margin))
  if(!full) return '<b>'+receiptSummary(r)+'</b>'+margin
  const movement=r.operating-r.before
  const sites=r.siteIncome-r.beforeSiteIncome
  const source=r.spot?'Freier Markt':r.standing?'Dauerauftrag':'Auftrag'
  const context=r.spot&&r.margin!=null&&r.margin<=0?
    paragraph(r.source==='manual'?'Der Verkauf deckte die Kosten nicht.':'Automatisch verkauft. Der Erlös deckte die Kosten nicht.'):''
  return panelFold('paid-'+r.lotId,date+' · '+receiptSummary(r)+' · '+signedCents(r.margin),
    row(source,r.qty??'—')+(r.shipped!=null?row('Verladen',cashDate(Math.floor(r.shipped),3)):'')+
    row('Zahlungseingang',signedCents(r.proceeds))+paymentCosts(r)+margin+context+
    row('Betrieb seit voriger Zahlung',signedCents(movement))+(sites?row('Davon Zweigwerke',signedCents(sites)):''))
}

// A keepsake tells the owner what paid off, even after the underlying order has left the book.
function decisionResult(e) {
  const product=products[e.product]
  if(e.decision==='layout') {
    const action={door:'Du hast einen zweiten Durchgang gebaut.',stagger:'Du hast die Pausen versetzt.'}
    return paragraph((action[e.action]||'Du hast den Transportweg verbessert.')+
      ' In derselben Zeit wurden '+e.after+' statt '+e.before+' Stück verladen.')
  }
  if(e.decision==='supply') return paragraph('Du hast den Nachschub selbst bestellt. Angekommen sind '+e.qty+' × '+product.material+'.')
  const buyer=tr('Du hast den Folgeauftrag von {0} angenommen.').replace('{0}',()=>properName(tr(e.customer)))
  return paragraph(buyer+' <span>Dein Gewinn mit '+product.name+' betrug '+bankMark(e.amount)+'.</span>')
}

// An issued invoice already has the final margin. Before dispatch only the signed estimate is available.
function receiptFigures(order) {
  const {qty,estimate}=order
  if('margin' in order) return order
  if(order.amount!=null) {
    const value=order.line?order.lineMargin:order.mainMargin
    if(!Number.isFinite(value)) return {qty}
    const margin=Math.round(value*100)
    return {qty,margin,cost:Math.round(order.amount*100)-margin}
  }
  if(!estimate) return {qty}
  const cost=Math.round(estimate.cost*100)
  return {qty,cost,margin:Math.round(estimate.income*100)-cost,estimated:true}
}

// Each product owns one column. A dash means that an older receipt has no figure for that field.
function receiptBreakdown(orders) {
  if(!orders.length) return ''
  const facts=orders.map(receiptFigures)
  const line=(key,title)=>{
    const entries=facts.map(r=>{
      const n=r[key]
      if(!Number.isSafeInteger(n)) return '<dd>—</dd>'
      if(key==='qty') return '<dd>'+n+'</dd>'
      const sign=key==='margin'&&n>0?'+':''
      const style=(r.estimated?'estimated ':'')+(key==='margin'&&n!==0?n<0?'loss':'gain':'')
      return '<dd class="'+style+'">'+(r.estimated?'≈':'')+sign+bankMark(n/100)+'</dd>'
    })
    return '<dt>'+title+'</dt>'+entries.join('')+'<dd></dd>'.repeat(3-entries.length)
  }
  return '<dl class="order-figures">'+line('qty','Anzahl')+line('cost','Kosten')+line('margin','Marge')+'</dl>'
}

// The mark on each order follows its cash interval. Only the sum decides the lesson.
function receiptPictures(rows,label,cash=false,pending=[]) {
  const paid=rows.slice(0,3).reverse()
  const values=cash?paid.map(r=>r.change??paymentChange(r)):paid.map(r=>r.margin)
  const pictures=paid.map((r,i)=>{
    const item=products[r.product]?sampleImage(r.product,false):toolMark('cargo')
    const name=products[r.product]?.name
    const customer=r.customer?r.customer.replaceAll('&','&amp;').replaceAll('"','&quot;')+' · ':''
    const hint=customer+(name?name+' · ':'')+(cash?'Betrieb seit voriger Zahlung':'Marge')+' · '+signedCents(values[i])
    const mark=values[i]>0?'<i aria-hidden="true">✓</i>':'<i class="missed" aria-hidden="true">✕</i>'
    return '<span role="img" aria-label="'+hint+'" title="'+hint+'">'+item+mark+'</span>'
  }).join('')
  const open=pending.slice(0,3-paid.length)
  const waiting=open.map(order=>{
    const hint=products[order.product].name+' · Ausstehend'
    return '<span role="img" aria-label="'+hint+'" title="'+hint+'">'+sampleImage(order.product,false)+
      '<i class="open-receipt" aria-hidden="true"></i></span>'
  })
  const empty='<span class="unpaid" aria-hidden="true"></span>'.repeat(3-paid.length-waiting.length)
  const chart=cash&&paid.length===3?receiptBars(values):''
  const figures=cash==='personal'?receiptBreakdown([...paid,...open]):''
  const cards='<div class="receipt-goods">'+pictures+waiting.join('')+empty+'</div>'
  return '<figure class="receipt-pictures'+(figures?' itemized':'')+'">'+
    (figures?'<section class="receipt-orders">'+cards+figures+'</section>':cards)+chart+
    (label?'<figcaption>'+label+'</figcaption>':'')+'</figure>'
}

function cashStatus(net) {
  return net<0?'Betrieb im Minus':net>0?'Betrieb im Plus':'Betrieb ausgeglichen'
}

// Only known personal orders get an illustration. The next payment can be months after dispatch.
function personalReceipts(s) {
  const paid=personalWindow(s)
  const invoices=s.accounts.filter(personalOrder).sort((a,b)=>a.month-b.month)
  const orders=orderEntries(s).filter(e=>personalOrder(e.order))
  const pending=[...invoices,...orders.map(e=>e.order)].filter(o=>products[o.product])
  const invoice=invoices[0]
  let note=invoice?invoice.name+' · Erwartet im '+dateAt(invoice.month):
    orders.length?({queued:'Warteliste',pickup:'Wartet auf Abholung'})[orders[0].stage]||'':''
  if(pending.slice(0,3-paid.length).some(o=>o.estimate))
    note+='<small class="order-estimate">≈ <span>Vorkalkulation</span></small>'
  const net=paidWindow(s,paid)
  if(net!=null) {
    const status=cashStatus(net)
    note='<b class="'+(net<=0?'loss':'gain')+'">'+(net>0?'✓':'✕')+' <span>'+status+'</span></b>'+(note?'<small>'+note+'</small>':'')
  }
  return receiptPictures(paid,note,'personal',pending)
}

// Match the original estimate by lot. A later order for the same product can have different terms.
function personalLedger(s) {
  const rows=personalWindow(s)
  const evidence=rows.map(r=>{
    const estimate=s.lastBill?.lotId===r.lotId&&s.lastBill.estimate
    return '<b>'+receiptSummary(r)+'</b>'+row(cashDate(Math.floor(r.paid),3),signedCents(r.proceeds))+paymentCosts(r)+
      (estimate?row('Vorkalkulation',unitMark(estimate.income-estimate.cost)):'')+row('Marge',signedCents(r.margin))+
      row('Betrieb seit voriger Zahlung',signedCents(paymentChange(r)))
  }).join('')
  const total=rows.length===3?row('Betrieb über drei Zahlungen',signedCents(paidWindow(s,rows))):''
  return evidence?panelFold('own-payments','Abrechnung zeigen',evidence+total):''
}

// Each column ends at one payment. Equal height above and below zero means equal operating cash.
function receiptBars(values) {
  const scale=Math.max(1,...values.map(Math.abs))
  const label=tr('Betrieb seit voriger Zahlung')+' · '+values.map(n=>tr(signedCents(n))).join(', ')
  const bars=values.map(n=>'<i class="'+(n<0?'negative':'positive')+'" style="height:'+
    49*Math.abs(n)/scale+'%"></i>').join('')
  return '<div class="receipt-bars" role="img" data-axis="'+tr('Cashflow')+'" aria-label="'+label+'">'+bars+'</div>'
}
function certificateDetail(s,e,scope='album') {
  if(e.decision) return decisionResult(e)
  const c=chapters.find(c=>c.key===e.key)
  let detail='',story=''
  if(c) detail=chapterGoals(c,e).map(k=>{
    const proof=s.achievements[k]
    const value=lessonWaived(s,k)?requirementValue(s,k):proof?dateAt(proof.month):'✓'
    return row(c.key==='chapter2'?guideTitles[k]:albumTitles[k],value)
  }).join('')
  if(e.key==='routines') detail=row('Automatik','3 / 3')+row('Maschinen',e.qty)
  if(e.key==='modernize') detail=row('Erste Aufrüstung',e.upgrade)+row('Produkt',products[e.product].name)
  if(e.key==='operated') detail=row(e.works,e.directed?'Werksleitung':'Eigenregie')+row(products[e.product].name,e.qty)
  if(e.key==='course') detail=row('Lehrgang',e.level+' ★')
  if(e.key==='delegated') detail=row('Monatsbudget',mark(e.budget))+row('Preisgrenze',unitMark(e.price))
  if(e.key==='chapter1'||e.key==='paidStreak'||e.key==='businessStreak') {
    const streak=c?s.achievements.paidStreak:e
    const wins=streak?.payments
    if(streak?.net>0) {
      const first=wins.at(-1)
      const name=[first.customer,products[first.product]?.name].filter(Boolean).join(' · ')
      story=paragraph(name)+receiptPictures(wins,'✓ <span>Betrieb über drei Zahlungen</span> · <b>'+signedCents(streak.net)+'</b>','personal')
      if(c) detail+=wins.map(r=>paymentEvidence(r)+row('Betrieb seit voriger Zahlung',signedCents(r.change))).join('')
    } else if(wins?.length) {
      const first=wins.at(-1)
      if(streak.source==='manual'&&products[first.product]&&first.customer)
        story=decisionResult({...first,decision:'order',amount:first.margin/100})
      story+=receiptPictures(wins,'Drei Aufträge in Folge mit Gewinn.')
      if(c) detail+=wins.map(r=>paymentEvidence(r)).join('')
    } else if(c) story=paragraph('Drei Aufträge in Folge mit Gewinn.')
  }
  if(e.key==='chapter4'&&s.achievements.operated) detail+=certificateDetail(s,s.achievements.operated)
  if(e.payments) detail+=e.payments.map(r=>paymentEvidence(r)).join('')
  if(e.key==='reserve') {
    if(e.since!=null) detail+=row('Beginn',shipmentStamp(Math.floor(e.since)))
    detail+=row('Eigene Kasse',unitMark(e.amount))+row('Betriebsreserve',unitMark(e.required))
  } else if(e.amount!=null) detail+=row(e.customer||albumTitles[e.key],unitMark(e.amount))
  if(e.cash!=null&&e.required!=null) detail+=row('Kasse',unitMark(e.cash))+row('Für schlechte Zeiten',unitMark(e.required))
  if(e.key==='noOverdraft') detail+=row('Ohne Dispo','6 / 6')
  if(!c&&!story) return detail

  // Reuse the printed chapter story without advancing the random party reading.
  const legacy=c.key==='chapter2'&&e.required!=null
  const summary=story||paragraph(legacy?legacyReserveStory:chapterStories[chapters.indexOf(c)])
  return summary+panelFold(scope+'-proof-'+e.key,'Abrechnung zeigen',detail)
}

function paymentReport(s) {
  const b=s.settlements,rows=b.rows.slice(0,3)
  const settled=paidWindow(s)
  const current=rows[0]
  const later=b.operating-(current?.operating??0)
  const outlook=paymentOutlook(s)
  const forecast=outlook?panelFold('career-forecast','Prognose · '+dateAt(outlook.due)+' · '+signedCents(outlook.net),
    paragraph('Schätzung bis zur nächsten Zahlung. Sie zählt erst bei Geldeingang.')+
    row('Bereits gebucht',signedCents(outlook.posted))+
    row((outlook.customer||'Auftrag')+' · '+(outlook.invoice?'Rechnung':'Nach direkten Kosten'),signedCents(outlook.incoming))+
    row('Weitere Betriebsausgaben',signedCents(-outlook.bills))+
    row('Prognose · Zahlungen · '+outlook.count+' / 3',signedCents(outlook.net))+
    (outlook.after?row('Danach fällig',signedCents(-outlook.after))+
      row('Nach diesen Rechnungen',signedCents(outlook.net-outlook.after)):'')+
    group(outlook.invoice||s.job||s.orderQueue.length?link('Auftragsbuch','order'):
      button('Angebot ansehen','reviewOffer:'+outlook.product),link('Zahlungskalender','cash'))):''
  const guide=settled<=0?'Drei Margen zahlen noch keine Löhne. Prüfe die Kosten bis zum Geldeingang.':
    'Die Marge gehört zum Auftrag. Beim Betrieb zählen alle Ein- und Auszahlungen aus dem laufenden Geschäft.'
  const body=paragraph(guide)+row(guideTitles.paidStreak,paymentProgress(s,personalWindow(s)).score)+
    (rows.length?rows.map(r=>paymentEvidence(r,true)).join(''):paragraph('Noch keine bezahlten Aufträge.'))+
    row('Betrieb über drei Zahlungen',signedCents(settled))+
    (later?row('Schon gebucht seit letzter Zahlung',signedCents(later)):'')+forecast+
    (b.rows.length>3?panelFold('older-payments','Frühere Zahlungen',b.rows.slice(3).map(r=>paymentEvidence(r,true)).join('')):'')+
    group(link('Kassenbuch','account'),!outlook?link('Auftragsbuch','order'):'',link('Kundenanfragen','product'))
  return panelFold('career-payments','Bezahlte Aufträge · '+rows.length+' / 3',body)
}

function requirementValue(s,key) {
  if(lessonWaived(s,key)) return 'Entfällt · Allgemeinwissen'
  const e=s.achievements?.[key]
  if(careerDone(s,key)) return '✓'+(e?' '+dateAt(e.month):'')
  switch(key) {
    case 'paidStreak':return paymentProgress(s,personalWindow(s)).score
    case 'routines':return routineStatus(s).count+' / 3'
    case 'reserve':return Math.floor(reserveStatus(s).days/MONTH)+' / 3'
    case 'invention':return s.research?Math.floor(100*researchProgress(s))+' %':'0 / 1'
    case 'paidDuo':return paidDuoProgress(s)+' / 2'
    case 'profit':return '—'
    case 'capital':return mark(earnedWealth(s))+' / 1.000 M'
    case 'stable':return periodBalance(s,6,'profit')
    case 'magnate':return controlledPlants(s)+' / '+magnateGoal
    default:return '0 / 1'
  }
}
function chapterChecklist(s,c) {
  const win=s.achievements?.[c.key]
  if(win) return '<div class="chapter-proof">'+row('✓ '+c.title,dateAt(win.month))+certificateDetail(s,win,'chapter')+'</div>'

  if(c.key==='chapter2') return independenceGoals.map(key=>row(guideTitles[key],requirementValue(s,key))).join('')
  const rows=chapterGoals(c).map(key=>row(albumTitles[key],requirementValue(s,key))).join('')
  if(c.key==='chapter1') return rows+paragraph(goalStories.paidStreak[1])
  if(c.key==='chapter3') {
    const amount=tradingWindow(s,6,'profit')
    return rows+(amount<=0?row('Fehlbetrag',unitMark(.01-amount)):'')+
      paragraph('Zwei verschiedene Produkte gleichzeitig fertigen und beide mit Gewinn bezahlt bekommen.')
  }
  if(c.key==='chapter4') return rows+paragraph('Im eigenen Zweigwerk produzieren, versenden oder verkaufen. Auch die Werksleitung kann das.')+
    group(link('Bauland','land'),link('Konzernübersicht','groupDesk'))
  return rows+group(link('Konzernübersicht','groupDesk'),careerHome())
}

// The oldest contribution drops out. A receipt due at opening comes before that month's payroll.
function nextCashTarget(s,personal=false) {
  const rows=personal?personalWindow(s):s.settlements.rows.slice(0,3)
  const invoice=personal?workshopInvoice(s):s.accounts.reduce((a,b)=>!a||b.month<a.month?b:a,null)
  const bill=invoice?paymentOutlook(s,rows,invoice):null
  const base=carriedOperating(s,rows),costs=bill?.bills||0
  return {rows,bill,base,costs,needed:Math.max(1,1-base+costs)/100}
}
function operatingCashAdvice(s,card,title,personal=false) {
  const target=nextCashTarget(s,personal)
  const step=incomeStep(s,{preferWork:true}),net=paidWindow(s,target.rows)
  let action=step.action
  let tip='Die ersten drei Zahlungen zeigen, ob der Betrieb seine Kosten deckt.'
  if(net>0) {
    const gap=-careerFunds(s)
    tip=gap>0?'Für die Rücklage fehlen noch '+bankMark(gap)+'.':'Überschuss und Rücklage müssen gleichzeitig reichen.'
  } else if(target.bill?.count===3) {
    if(target.bill.net>0) {
      tip='Zahlt der Kunde wie erwartet, reicht es fürs Plus. Prüfe den Zahlungstermin.'
      if(!step.blocked) action=link('Zahlungskalender','cash')
    } else tip='Auch wenn der Kunde pünktlich zahlt, reicht es noch nicht fürs Plus. Vergleiche die nächsten Aufträge.'
  } else if(net!=null) {
    tip='Vom nächsten Auftrag müssen nach Kosten mindestens '+unitMark(target.needed)+' übrig bleiben.'
  }
  const status=cashStatus(net)
  const label=net==null?'Zahlungseingänge · '+s.settlements.rows.length+' / 3':
    '<small>Betrieb seit voriger Zahlung</small><b class="'+(net<0?'loss':'')+'">'+status+'</b>'
  const paid=personal?'':receiptPictures(target.rows,label,true)
  return card('cargo',title,tip,[action,link('Kassenbuch','account'),link('Lieferanten','market')],
    paid,cashProof(s,'guide',target),personal?'cash':undefined)
}
function cashProof(s,scope,{rows,bill,base,costs,needed}) {
  const net=paidWindow(s,rows)
  const score=net==null?rows.length+' / 3':signedCents(net)
  let next=''
  if(net!=null&&net<=0) {
    next=paragraph('Die älteste Zahlung fällt heraus. Vergleiche, was vom nächsten Auftrag nach Kosten bleibt.')+
      row('Letzte zwei Zahlungen inkl. Kosten',signedCents(base))+
      (costs?row('Weitere Betriebsausgaben',signedCents(-costs)):'')+
      row('Fürs nächste Plus',unitMark(needed))+
      (bill?row((bill.customer||'Rechnung')+' · '+dateAt(bill.due),signedCents(bill.incoming)):'')
  }
  const movements=rows.map(r=>
    row(cashDate(Math.floor(r.paid),3)+' · '+(r.customer||'Zahlung erhalten'),signedCents(paymentChange(r)))).reverse().join('')
  const flow=movements?'<b>Betrieb seit voriger Zahlung</b>'+movements:''
  return panelFold(scope+'-cash-proof','Abrechnung zeigen',flow+row('Betrieb über drei Zahlungen',score)+next+reserveRows(s))
}

// The same three-month total drives the star, the ledger and the cost of the next investment.
function reserveCalendarRows(s) {
  const {cash,bills,limit,breakdown}=reserveStatus(s)
  const captions={wages:'Löhne',energy:'Energie und Unterhalt',interest:'Kreditzinsen',tax:'Steuern',
    works:'Weitere Werke',committed:'Laufende Aufträge',other:'Sonstige Ausgaben'}
  const items=Object.entries(captions).map(([k,label])=>breakdown[k]?row(label,bankMark(breakdown[k])):'').join('')
  const free=bankAmount(cash-limit)
  return panelFold('operating-reserve','Rücklage für drei Monate',
    items+row('Ausgaben',bankMark(bills))+'<hr>'+row('Eigene Kasse',bankMark(cash))+
    row('Betriebsreserve',bankMark(limit))+row(free<0?'Fehlbetrag':'Frei verfügbar',bankMark(Math.abs(free)))+
    paragraph('Mindestens 300 M oder die Ausgaben für drei Monate, falls diese höher sind.'))
}
function reserveRows(s) {
  const {cash,limit}=reserveStatus(s)
  return row('Eigene Kasse',unitMark(cash))+row('Rücklage für drei Monate',unitMark(limit))+
    (limit>cash?row('Fehlbetrag',unitMark(limit-cash)):'')
}
function chapterBook(s) {
  const last=s.finance?.lastDraw
  const periods=row('Operativer Cashflow · 3 Monate',periodBalance(s,3,'operating'))+
    row('Gewinn · 6 Monate',periodBalance(s,6,'profit'))+reserveRows(s)+
    row('Ohne Dispo',Math.min(6,s.finance?.clearMonths||0)+' / 6')+
    (last!=null?row('Zuletzt im Dispo',dateAt(last)):'')+
    group(link('Kassenbuch','account'),link('Betriebsstatistik','stats'))
  return '<section class="chapter-book">'+paymentReport(s)+panelFold('career-bills','Ergebnis und Rücklage',periods)+'</section>'
}
