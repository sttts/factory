'use strict'

// The report and the certificate use the same frozen comparison. A tie is never a lead.
function raceRows(r) {
  const title=!r.total?'Noch kein Absatz':!r.gap?'Gleichstand':r.lead?'Vorsprung':'Rückstand'
  return row(products[r.product].name+' · '+shareText(r.percent),dateAt(r.from)+' – '+dateAt(r.through))+
    (r.units?row(r.rival,r.units+' Stück'):'')+row(title,r.total?Math.abs(r.gap)+' Stück':'—')
}
function plantContribution(s,p) {
  const site=siteFor(p)

  // The valuation cycle includes inventory and next month's sale. Report only closed ledger entries.
  const last=s.siteLedger?.sites[p.id]?.months.at(-1)
  const result=last?.month===s.month-1?siteStatement(last):null
  return row(siteOutput(site),site.lot*activeHalls(s,p)+' Stück / Monat')+
    row(result?'Monatsergebnis · '+dateAt(result.month):'Monatsprognose',unitMark(result?result.net:outsideResult(s,p)))+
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
// The entire picker, including previews and saved pins, uses the current chapter.
function careerOptions(s) {
  const choices=new Map()
  if(careerDone(s,'magnate')||careerDone(s,'chapter5')) return choices
  for(const key of chapters[activeChapter(s)].goals) {
    if(lessonSatisfied(s,key)) continue
    const option={key,title:guideTitles[key],score:''}
    switch(key) {
      case 'layout':
        if(!passageAvailable(s)) continue
        Object.assign(option,passageLesson(s))
        break
      case 'order':case 'supply':case 'care':
        if(key!==workshopFocus(s)||passageAvailable(s)) continue
        break
      case 'paidStreak': {
        const paid=workshopPayments(s)
        if(!paid.length&&!workshopOrder(s)&&!workshopInvoice(s)&&
           (!automaticSales(s)||passageAvailable(s))) continue
        option.score=paymentProgress(s,paid).score
        break
      }
      case 'invention':
        option.tech=workshopResearch(s)
        if(option.tech==null) continue
        break
      case 'modernize':
        if(!modernizationPlan(s).machine) continue
        break
      case 'cover':case 'doubleOutput':
        option.score=requirementValue(s,key)
        break
      case 'expansion':case 'parallel':
        option.score=requirementValue(s,key)
        break
      case 'paidDuo':
        if(!lessonSatisfied(s,'parallel')) continue
        option.score=requirementValue(s,key)
        break
      case 'buffer': {
        const trial=packingBufferGoal(s)
        if(!trial) continue
        Object.assign(option,trial)
        break
      }
      case 'siteDelivery':case 'siteProfit':
        if(!careerDone(s,'secondSite')||key==='siteProfit'&&!careerDone(s,'siteDelivery')) continue
        break
      case 'marketLead':
        option.id=marketLeadProduct(s)
        if(option.id==null) continue
        break
      case 'managedPair':
        if(allPlants(s).filter(p=>p.owned).length<2) continue
        break
    }
    choices.set(key,option)
  }
  return choices
}

// A failed quote always leads back to the existing decision that can make a new quote viable.
function expansionBlocker(s,{issue,lot}) {
  if(s.remodel) return {tip:'Erst den laufenden Umbau abschließen.',actions:[link('Produktion','production')]}
  if(lot&&(issue==='Material fehlt'||issue==='Einkaufsautomatik aus')) {
    const p=products[lot.product]
    const tip=tr('Für {0} brauchst du noch {1}.').replace('{0}',tr(p.name)).replace('{1}',tr(p.material))
    return {tip,actions:[button('Zum Einkauf','supplyFor:'+lot.product)],
      remark:'Vor dem ersten Auftrag schaue ich lieber ins Lager.'}
  }
  const fix=remedyFor(s,issue)
  if(fix) return {tip:fix.tip,actions:[button(fix.label,fix.action)]}
  if(issue==='Kein Platz im Werk.') return {tip:issue,actions:[link('Bauland','land'),link('Produktion','production')]}
  if(issue==='Personal fehlt') return {tip:issue,actions:[link('Personaleinsatz','staffing'),link('Belegschaft','crew')]}
  const tip=issue==='Voraussichtlich unrentabel'?'Zu diesen Preisen bleibt kein Gewinn. Vergleiche die Angebote oder warte auf bessere Preise.':
    issue==='Nachfrage'?expansionChecks.demand[1]:issue
  return {tip,actions:[link('Angebote vergleichen','product'),link('Forschung','lab')]}
}

function expansionCatalog() {
  return button('Produktkatalog','followGoal:catalog')
}

// The usual sales window dispatches to the first free line. Check both live offers on that same route.
function launchOffer(s,product) {
  const {committed}=purchaseBudget(s)
  return expansionOffer(s,product,lot=>{
    const estimate=orderCost(s,lot)
    const {plan,transport,upkeep}=estimate
    const {issue}=checkAutomaticSale(s,lot,estimate)
    const launch=openingInputs(s,product,plan)+transport+upkeep
    const {reserve}=expansionReserve(s,plan.payment,launch,committed,0)
    const track=lineChoices(s,lot).find(choice=>choice.free)?.id
    return {lot,track,issue,inputs:plan.inputs,required:bankAmount(launch+reserve)}
  })
}

// Check the same inputs as the offer, including parts already waiting at the line.
function partsAdvice(s,id,inputs,inspect) {
  if(s.network.buyParts) return
  const part=inputs.components.find(c=>c.left&&!c.make)
  if(!part) return
  const missing=recipeInputName(id,part.type)
  return {missing,tip:'Für '+products[id].name+' fehlen '+missing+'. Prüfe die Eigenfertigung oder schalte den Zukauf ein.',
    actions:[button('Vorfertigung','proposalParts:'+id),inspect],
    remark:'Zukaufen geht schnell. Selbst herstellen lohnt sich, wenn wir genug davon brauchen.'}
}

// Keep the main trade running when an idle main machine would take the new product.
function launchAdvice(s,product,current,inspect) {
  const offer=launchOffer(s,product)
  const main=offer.track===0
  const next=main?launchOffer(s,s.product):offer
  const {lot}=next
  const parts=partsAdvice(s,lot.product,next.inputs,inspect)
  if(parts) return parts
  if(next.issue) return expansionBlocker(s,next)
  if(next.track==null||main&&next.track!==0)
    return {tip:'Beobachte in der Produktion, wo die Linie Zeit verliert.',actions:[link('Produktion','production'),inspect]}
  const action=lot.spot?button(tr('Tagespreis')+' · '+lot.qty+' × '+tr(products[lot.product].name),'followGoal:spot-'+lot.product):
    button('Angebot ansehen','reviewOffer:'+lot.product)
  const tip=main?tr('Wähle für die Hauptlinie wieder einen Auftrag für {0}.').replace('{0}',tr(products[s.product].name)):
    next.track!==current.id?tr('Den Auftrag für {0} übernimmt voraussichtlich Linie {1}.').replace('{0}',tr(products[product].name)).replace('{1}',next.track):
    'Die Linie ist bereit. Wähle jetzt einen Auftrag für '+products[product].name+'.'
  return {tip,actions:[action,inspect]}
}

// The catalogue and the building tool are independent. Neither one reserves an example product.
function linePlanningAdvice(s,{need,line},browse=expansionCatalog()) {
  if(s.remodel) return {tip:'Der Umbau läuft. Sobald er fertig ist, kannst du die nächste Maschine bauen.',
    actions:[link('Produktion','production')]}
  if(line.issue) return expansionBlocker(s,line)
  if(need==='proof') return {tip:'Verdiene zuerst an zwei Aufträgen hintereinander.',
    actions:[incomeStep(s,{mainOnly:true}).action,browse]}
  if(need==='quarter') {
    const quarter=operatingQuarter(s)
    const tip=quarter<0?'Dein Betrieb gibt noch mehr aus, als er einnimmt. Prüfe vor dem Bau das Kassenbuch.':
      expansionChecks.quarter[1]
    return {tip,actions:[link('Kassenbuch','account'),browse]}
  }
  if(need==='cash') return {tip:tr('Mit Rücklage fehlen für den Umbau noch {0}.').replace('{0}',bankMark(line.required-s.money)),
    actions:[incomeStep(s).action,browse]}
  if(need==='land') return {tip:'Für die offenen Stellen brauchst du mehr Platz.',actions:[link('Bauland','land'),browse]}
  if(need==='staff') return {tip:'Ein eigener Packtisch ist nötig. Fertigung, Transport und Verpackung können sich die Linien teilen.',
    actions:[link('Personaleinsatz','staffing'),browse]}
  if(need) return {tip:expansionChecks[need][1],actions:[incomeStep(s).action,browse]}
  return {tip:'Im Produktkatalog siehst du, welche Maschine du für ein anderes Produkt brauchst.',
    actions:[browse,button('Maschine auswählen','followGoal:parallel')]}
}

// Follow the machine that the standard packing table tool would connect, even before a line exists.
function lineSetup(s,current) {
  const loose=current?null:benchConnection(s)
  const machine=current?lineMachine(s,current.id):loose?.machine||
    s.objects.find(o=>o.buildUntil>s.time&&availableForLine(s,o))
  const table=current?lineBench(s,current.id):s.objects.find(looseTable)
  if(!machine) return {table}
  const building=current?.buildUntil>s.time||machine.buildUntil>s.time||table?.buildUntil>s.time
  const choices=lineProducts(s,machine)
  const compatible=choices.some(id=>id!==s.product)
  const next=current?.nextProduct??current?.product
  const running=!!current?.remaining
  const queued=running&&next!==current.product
  const product=running?current.product:next!==s.product?next:null

  // Keep the crew of a signed lot until it finishes. Product assignments can change with the next batch.
  const scheduled=current?.crew.length&&!building&&(running||current.product===next)
  const crew=scheduled?current.crew:nextLineCrew(s,current,next??loose?.product??choices[0])
  const vacancy=missingLineJob({crew})
  return {machine,table,building,compatible,next,running,queued,product,crew,vacancy}
}

function parallelAdvice(s,goal,setup) {
  const {current}=goal
  const {machine,table,building,compatible,next,running,queued,product,vacancy}=setup
  if(equipmentRequired(s)) {
    const action=usesFoundingLine(s)?link('Werkstatt','press'+s.presses.findIndex(p=>p.removed)):
      button('Fertigung planen','finishPlan:'+s.product)
    return {tip:'Fertigung planen',actions:[action]}
  }
  if(!machine) return linePlanningAdvice(s,goal)
  if(building) return {
    tip:table?'Der Umbau läuft. Prüfe schon jetzt, wer die neue Linie bedienen kann.':
      'Sobald die Maschine steht, kannst du ihren Packtisch bauen. Prüfe schon jetzt den Personaleinsatz.',
    actions:[link('Personaleinsatz','staffing')],remark:'Bis der Monteur fertig ist, kann ich schon mal den Schichtplan prüfen.'}
  if(!compatible) return {tip:'Diese Maschine kann bisher nur das Stammprodukt fertigen. Prüfe die anderen Maschinen.',
    actions:[expansionCatalog(),link('Forschung','lab')]}
  if(!table) {
    if(s.remodel) return expansionBlocker(s,{})
    const plan=button('Packtisch planen','construct:bench')
    if(goal.need&&goal.line) return linePlanningAdvice(s,goal,plan)
    return {tip:'Die Maschine steht. Stelle einen eigenen Packtisch dazu. Beim Platzieren siehst du die Verbindung.',actions:[plan]}
  }
  if(!current) return {tip:'Maschine und Packtisch sind frei. Verbinde die beiden an der Maschine.',
    actions:[button('Maschine ansehen','followGoal:looseDrive')]}

  // An idle machine may have a full crew for a different product already.
  const staffedChoice=vacancy&&!running&&next===s.product&&lineProducts(s,machine).some(id=>
    id!==s.product&&!missingLineJob({crew:nextLineCrew(s,current,id)}))
  if(vacancy&&!staffedChoice) return {tip:'Prüfe, wer die zweite Linie mitbetreuen kann, bevor du jemanden einstellst.',
    actions:[link('Personaleinsatz','staffing'),link('Bewerbungen','hire')],
    remark:'Ein Blick in den Schichtplan kostet uns noch keinen zusätzlichen Lohn.'}

  // The actual lot owns the product until handover, irrespective of today's automation settings.
  const inspect=button('Maschine ansehen','followGoal:line-'+current.id)
  if(queued) return {tip:'Der laufende Auftrag für '+products[product].name+' bleibt auf der Linie. Danach sind '+products[next].name+' eingestellt.',
    actions:[link('Auftragsbuch','order'),inspect],
    remark:'Der Kunde bekommt, was wir ihm versprochen haben. Die neue Sorte kommt danach.'}
  if(next===s.product) {
    const automatic=current.source==='auto'||current.source==='hilde'
    const tip=running?(automatic?'Die Automatik hat schon einen Auftrag angenommen. ':'Der Auftrag läuft bereits. ')+
      'Wähle jetzt die nächste Sorte an der Maschine.':'Öffne an der Maschine „Betrieb“ und wähle unter „Nächstes Los“ ein anderes Produkt.'
    return {tip,actions:[button('Nächstes Los wählen','followGoal:nextLot-'+current.id)]}
  }

  // A compatible machine need not be the destination in the shipping plan.
  const plans=!running&&s.orderQueue.length?scheduleOrders(s):null
  const order=running?current:s.orderQueue.find(o=>o.product===next&&plans.get(o).track===current.id)
  if(!order) return launchAdvice(s,next,current,inspect)
  if(running&&lineRawNeed(current)>0&&!s.network.buyParts) {
    const parts=partsAdvice(s,product,quoteInputs(s,product,1,{},current.id),inspect)
    if(parts) return parts
  }
  const step=signedOrderStep(s,order)
  if(step.blocked) return {tip:step.tip,actions:[step.action,inspect]}
  return {tip:'Sobald das erste Stück am eigenen Packtisch verpackt ist, zählt die Linie.',actions:[inspect,step.action]}
}

function otherLineProduct(s,side) {
  const options=s.skills.filter(id=>id!==side.product)
  if(options.includes(s.product)&&!finishBudget(s,s.product,true)) return s.product
  return options.map(id=>({id,cost:finishBudget(s,id)})).sort((a,b)=>a.cost-b.cost)[0]?.id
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

// Show actionable alternatives only. The chapter checklist still explains later lessons.
function careerSuggestions(s,choices,selected) {
  const alternatives=new Map()
  for(const [key,option] of choices) {
    if(key===selected) continue
    if(key==='modernize'&&(!careerDone(s,'reserve')||modernizationPlan(s).cost>careerFunds(s))) continue
    if(key==='cover'&&!careerDone(s,'modernize')||key==='doubleOutput'&&!careerDone(s,'cover')) continue
    if(key==='invention'&&!s.research&&(!careerDone(s,'reserve')||option.tech!==workshopResearch(s,careerFunds(s)))) continue
    if(key==='parallel'&&!lessonSatisfied(s,'expansion')||key==='capital'&&!careerDone(s,'paidDuo')) continue
    alternatives.set(key,goalCaption(option))
    if(alternatives.size===2) break
  }
  return alternatives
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
    case 'secondSite':return row(e.works,e.shares+' %')+row('Produkt',item)
    case 'chain':case 'siteDelivery': {
      const t=e.shipment
      if(!t) return ''
      const end=t.to==null?'Kunde':t.to===0?'Stammwerk':siteAt(s,t.to).name
      return row(e.works+' → '+end,(t.consumed||t.qty)+' × '+item)+
        (t.target!=null?row('Produktion',products[t.target].name):'')
    }
    case 'siteProfit':case 'managedPair':
      return (e.pair||[e]).map(plant=>row(plant.works,profitLabel(plant.amount))+
        (plant.months||[]).map(r=>panelFold('report-'+plant.site+'-'+r.month,dateAt(r.month)+' · '+bankMark(r.net),siteBreakdown(r))).join('')).join('')
    case 'marketLead':return (e.races||[]).map(r=>row(dateAt(r.month)+' · '+r.rival,r.qty+' / '+r.units)).join('')
    case 'magnate':return (e.holdings||[]).map(h=>row(h.works,h.shares+' %')).join('')+
      row('Mehrheit',qty+' / '+magnateGoal)+paragraph('Der Titel gehört dir. Du kannst weiterspielen.')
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
  const picking=index===activeChapter(s)&&goal.key!=='record'?careerDeck(s,win,choices,goal):''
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
  const figures=cash==='workshop'?receiptBreakdown([...paid,...open]):''
  const cards='<div class="receipt-goods">'+pictures+waiting.join('')+empty+'</div>'
  return '<figure class="receipt-pictures'+(figures?' itemized':'')+'">'+
    (figures?'<section class="receipt-orders">'+cards+figures+'</section>':cards)+chart+
    (label?'<figcaption>'+label+'</figcaption>':'')+'</figure>'
}

function cashStatus(net) {
  return net<0?'Betrieb im Minus':net>0?'Betrieb im Plus':'Betrieb ausgeglichen'
}

// Only known follow-up orders get an illustration. The next payment can be months after dispatch.
function workshopReceipts(s) {
  const paid=workshopPayments(s)
  const invoices=s.accounts.filter(followUpOrder).sort((a,b)=>a.month-b.month)
  const orders=orderEntries(s).filter(e=>followUpOrder(e.order))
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
  return receiptPictures(paid,note,'workshop',pending)
}

// Match the original estimate by lot. A later order for the same product can have different terms.
function workshopLedger(s) {
  const rows=workshopPayments(s)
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
    const proof=k==='capital'?e:s.achievements[k]
    const value=lessonWaived(s,k)?requirementValue(s,k):proof?dateAt(proof.month):lessonSatisfied(s,k)?'✓':'—'
    return row(guideTitles[k]||albumTitles[k],value)
  }).join('')
  if(e.key==='buffer') detail=packingBufferPicture(s,e)
  if(e.key==='routines') detail=row('Automatik','3 / 3')+row('Maschinen',e.qty)
  if(e.key==='modernize') detail=row('Erste Aufrüstung',e.upgrade)+row('Produkt',products[e.product].name)
  if(e.key==='cover') detail=row('Fertigung',e.qty+' / 3')
  if(e.key==='doubleOutput') detail=row(products[e.product].name,e.qty)+row('Beginn',shipmentStamp(Math.floor(e.since)))
  if(e.key==='operated') detail=row(e.works,e.directed?'Werksleitung':'Eigenregie')+row(products[e.product].name,e.qty)
  if(e.key==='course') detail=row('Lehrgang',e.level+' ★')
  if(e.key==='delegated') detail=row('Monatsbudget',mark(e.budget))+row('Preisgrenze',unitMark(e.price))
  if(e.key==='chapter1'||e.key==='paidStreak'||e.key==='businessStreak') {
    const streak=c?s.achievements.paidStreak:e
    const wins=streak?.payments
    if(streak?.net>0) {
      const first=wins.at(-1)
      const name=[first.customer,products[first.product]?.name].filter(Boolean).join(' · ')
      story=paragraph(name)+receiptPictures(wins,'✓ <span>Betrieb über drei Zahlungen</span> · <b>'+signedCents(streak.net)+'</b>','workshop')
      if(c) detail+=wins.map(r=>paymentEvidence(r)+row('Betrieb seit voriger Zahlung',signedCents(r.change))).join('')
    } else if(wins?.length) {
      const first=wins.at(-1)
      if(streak.source==='manual'&&products[first.product]&&first.customer)
        story=decisionResult({...first,decision:'order',amount:first.margin/100})
      story+=receiptPictures(wins,'Drei Aufträge in Folge mit Gewinn.')
      if(c) detail+=wins.map(r=>paymentEvidence(r)).join('')
    } else if(c) story=paragraph('Drei Aufträge in Folge mit Gewinn.')
  }
  if(e.key==='chapter4'&&!e.site&&s.achievements.operated) detail+=certificateDetail(s,s.achievements.operated)
  if(e.payments) detail+=e.payments.map(r=>paymentEvidence(r)).join('')
  if(e.key==='reserve') {
    if(e.since!=null) detail+=row('Beginn',shipmentStamp(Math.floor(e.since)))
    detail+=row('Eigene Kasse',unitMark(e.amount))+row('Betriebsreserve',unitMark(e.required))
  } else if(e.key==='expansion') {
    detail+=row('Kasse',bankMark(e.amount))+row('Benötigtes Kapital',bankMark(e.required))
  } else if(e.key==='chapter3'&&e.halfYear!=null) {
    detail+=row('Selbst erwirtschaftet',unitMark(e.amount))+row('Gewinn · 6 Monate',profitLabel(e.halfYear))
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
  const body=paragraph(guide)+row(guideTitles.paidStreak,paymentProgress(s,workshopPayments(s)).score)+
    (rows.length?rows.map(r=>paymentEvidence(r,true)).join(''):paragraph('Noch keine bezahlten Aufträge.'))+
    row('Betrieb über drei Zahlungen',signedCents(settled))+
    (later?row('Schon gebucht seit letzter Zahlung',signedCents(later)):'')+forecast+
    (b.rows.length>3?panelFold('older-payments','Frühere Zahlungen',b.rows.slice(3).map(r=>paymentEvidence(r,true)).join('')):'')+
    group(link('Kassenbuch','account'),!outlook?link('Auftragsbuch','order'):'',link('Kundenanfragen','product'))
  return panelFold('career-payments','Bezahlte Aufträge · '+rows.length+' / 3',body)
}

function requirementValue(s,key) {
  if(lessonWaived(s,key)) return 'Entfällt · Allgemeinwissen'
  if(key==='capital') return lessonSatisfied(s,key)?'✓':capitalScore(s)
  const e=s.achievements?.[key]
  if(lessonSatisfied(s,key)) return '✓'+(e?' '+dateAt(e.month):'')
  switch(key) {
    case 'paidStreak':return paymentProgress(s,workshopPayments(s)).score
    case 'routines':return routineStatus(s).count+' / 3'
    case 'cover':return workshopCover(s).count+' / 3'
    case 'doubleOutput':return workshopOutput(s).count+' / '+workshopTarget
    case 'reserve':return Math.floor(reserveStatus(s).days/MONTH)+' / 3'
    case 'invention':return s.research?Math.floor(100*researchProgress(s))+' %':'0 / 1'
    case 'paidDuo':return paidDuoProgress(s)+' / 2'
    case 'siteProfit':case 'managedPair':return siteScore(s,key)
    case 'marketLead':return marketLeadScore(s)
    case 'expansion':return expansionScore(s)
    case 'parallel':return parallelProgress(s)+' / 2'
    case 'magnate':return magnateScore(s)
    default:return '0 / 1'
  }
}
function chapterChecklist(s,c) {
  const win=s.achievements?.[c.key]
  if(win) return '<div class="chapter-proof">'+row('✓ '+c.title,dateAt(win.month))+certificateDetail(s,win,'chapter')+'</div>'

  if(c.key==='chapter2'||c.key==='chapter3') return chapterGoals(c).map(key=>row(guideTitles[key],requirementValue(s,key))).join('')
  const rows=chapterGoals(c).map(key=>row(albumTitles[key],requirementValue(s,key))).join('')
  if(c.key==='chapter1') return rows+paragraph(goalStories.paidStreak[1])
  if(c.key==='chapter4') return rows+group(link('Bauland','land'),link('Konzernübersicht','groupDesk'))
  return rows+group(link('Konzernübersicht','groupDesk'),careerHome())
}

// The oldest contribution drops out. A receipt due at opening comes before that month's payroll.
function nextCashTarget(s,workshop=false) {
  const rows=workshop?workshopPayments(s):s.settlements.rows.slice(0,3)
  const invoice=workshop?workshopInvoice(s):s.accounts.reduce((a,b)=>!a||b.month<a.month?b:a,null)
  const bill=invoice?paymentOutlook(s,rows,invoice):null
  const base=carriedOperating(s,rows),costs=bill?.bills||0
  return {rows,bill,base,costs,needed:Math.max(1,1-base+costs)/100}
}
function operatingCashAdvice(s,card,title,workshop=false) {
  const target=nextCashTarget(s,workshop)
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
  const paid=workshop?'':receiptPictures(target.rows,label,true)
  return card('cargo',title,tip,[action,link('Kassenbuch','account'),link('Lieferanten','market')],
    paid,cashProof(s,'guide',target),workshop?'cash':undefined)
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
