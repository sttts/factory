'use strict'

// The report and the certificate use the same frozen comparison. A tie is never a lead.
function raceRows(r) {
  const title=!r.total?'Noch kein Absatz':!r.gap?'Gleichstand':r.lead?'Vorsprung':'Rückstand'
  return row(products[r.product].name+' · '+shareText(r.percent),dateAt(r.from)+' – '+dateAt(r.through))+
    (r.units?row(r.rival,r.units+' Stück'):'')+row(title,r.total?Math.abs(r.gap)+' Stück':'—')
}
function marketChallenge(s) {
  const ids=new Set([s.product,...s.skills])
  for(const p of allPlants(s)) if(p.owned&&siteFor(p).product!==undefined) ids.add(siteFor(p).product)
  if(s.ambition==='lead'&&ids.has(s.ambitionAt)) return marketRace(s,s.ambitionAt)
  const races=[...ids].map(id=>marketRace(s,id))
  return races.filter(r=>!r.lead).sort((a,b)=>Number(!a.total)-Number(!b.total)||b.gap-a.gap)[0]||races.sort((a,b)=>a.gap-b.gap)[0]
}

// A useful link has priority over distance alone. A quoted price only covers the missing shares.
function linkedPlant(s) {
  const options=[]
  for(const p of s.network.plants) {
    if(p.owned||p.offer) continue
    const site=siteFor(p),route=groupSupply(s,p)
    const price=stakeValue(p,51-holding(p))
    const local=route?.to===0&&route.material===s.product
    const fit=local?3:route?2:site.product!==undefined&&!s.skills.includes(site.product)?1:0
    options.push({p,site,price,fit})
  }
  return options.sort((a,b)=>Number(a.price>s.money)-Number(b.price>s.money)||b.fit-a.fit||a.price-b.price)[0]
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
  return link('Ziele & Erinnerungen','career')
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

// The contract book takes precedence over another quote for the same buyer.
function repeatCustomer(s) {
  const knows=o=>o&&!o.spot&&!o.internal&&s.network.clients[o.name]?.orders
  const signed=[s.job,...s.orderQueue].find(knows)
  const repeat=s.skills.map(id=>s.contracts[id]).find(o=>knows(o)&&!o.declined&&!quoteTaken(s,o))
  const customer=signed?.name||repeat?.name||Object.keys(s.network.clients).find(name=>s.network.clients[name].orders)||s.job?.name
  return {customer,signed,repeat}
}

// Use the freight desk's proposed pair of gates. A scheduled line already connects those works.
function missingConnection(s,owned) {
  for(const p of owned) {
    const route=groupSupply(s,p)
    if(!route||s.network.routes.some(r=>r.from===route.from&&r.to===route.to)) continue
    if([route.from,route.to].every(id=>!id||plantAt(s,id).open)) return {p,route}
  }
}

// Suggest a real first project even if someone else has already published the original plan.
function workshopResearch(s) {
  if(s.research) return s.research.id
  const goals=[s.researchGoal,9,...techniques.keys()]
  const possible=id=>id!==undefined&&!hasTech(s,id)&&!waitForStandard(s,id)&&requirements(id).every(p=>hasTech(s,p))
  return goals.find(id=>possible(id)&&!techIssue(s,id))??goals.find(possible)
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
  const ready=developed&&lines>=2
  const investor=ready&&expansion&&holding(expansion.p)>0&&expansion.price<=Math.min(s.money,forecastCash(s).next)
  const goals=new Map()
  const add=(key,score,fields={})=>{
    if(!goals.has(key)) goals.set(key,{key,title:careerTitles[key],score,...fields})
  }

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
  // Learning by doing comes before financial expansion. A standard design is free to use.
  if(!developed&&s.deliveries&&!count) {
    const tech=workshopResearch(s)
    if(tech!==undefined) add('invention',s.research?Math.floor(100*researchProgress(s))+' %':'0 / 1',
      {tech,title:'Eigene Forschung'})
  }

  if(investor) control()

  // Different products need overlapping runs. A recipe change alone does not count.
  if(lines>=2&&!careerDone(s,'duo')) add('duo',duoProgress(s)+' / 2')

  // A drawing is only the beginning of a series. Follow it through its first receipt.
  if(secondProduct(s)!==undefined) {
    const series=nextSeriesGoal(s)
    if(series) goals.set(series.key,series)
  }
  const parallel=()=>add('parallel',lines+' / 2',{title:'Zweite Fertigung'})
  if(!count&&s.deliveries&&lines<2) parallel()
  const regular=()=>add('regular',(s.network.clients[contract.customer]?.orders||0)+' / 2',contract)
  if((contract.signed||contract.repeat)&&!careerDone(s,'regular')) regular()
  if(!careerDone(s,'brand')) {
    const id=s.houseMark?.product??s.product
    const labelled=s.job?.product===id&&s.job.imprint?.qty
    add('brand',labelled?s.delivered+' / '+s.job.qty:'0 / 1',{id})
  }
  if(!careerDone(s,'profit')) {
    const m=s.runningMonth
    add('profit',unitMark(m?m.income-m.expenses:0))
  }
  const belt=()=>add('automatic',(s.job?.autoPacks||0)+' / '+automaticLot)
  if(!careerDone(s,'automatic')&&(hasTech(s,9)||!techIssue(s,9))) belt()
  if(!race.lead) lead()
  if(personal) director()
  if(count&&s.deliveries&&lines<2) parallel()
  if(lines===2) add('third','2 / 3',{title:'Dritte Fertigung'})

  // Manual bids remain available at every plant. Honour a goal pinned by an older company.
  if(expansion&&(ready||s.ambition==='control'||s.ambition==='stake')) {
    if(!careerDone(s,'stake')) add('stake','0 / 1 %',{expansion})
    control()
  }
  if(!careerDone(s,'regular')) regular()
  if(!careerDone(s,'automatic')) belt()
  const stage=s.ambition==='estate'?estateThresholds.indexOf(s.ambitionAt):estateStage(s)
  if(stage<estateThresholds.length) {
    const target=estateThresholds[stage]
    add('estate',Math.max(0,Math.floor(100*wealth(s)/target))+' %',{title:'Anwesen',stage,target})
  }
  lead()
  if(!s.firstRetrofit) add('retrofit','0 / 1',{title:'Erste Aufrüstung'})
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
    const info=row(products[line.product].name,status)+row('Besetzung',line.crew.length+' / 3')
    const actions=line.crew.length<3?[crew,inspect,shop]:[inspect,shop]
    return card('machines',title,'Sobald das erste Stück am eigenen Packtisch verpackt ist, zählt die Linie.',actions,info)
  }
  if(!s.lastBill) return card('cargo',title,'Mit der letzten Lieferung geht die Rechnung raus. Plane schon den nächsten Auftrag.',
    [link('Auftragsbuch','order'),link('Angebote','product')])
  const removed=s.presses.findIndex(p=>p.removed)
  if(removed>=0) return card('machines',title,'Fertigung planen',[link('Werkstatt','press'+removed)])
  const {minimum,due,room}=goal.funding.line
  const info=row('Nach Ausbau ohne Einnahmen bis '+dateAt(due),'≈&nbsp;'+profitLabel(minimum))
  if(s.remodel) return card('machines',title,'Erst den laufenden Umbau abschließen.',[shop],info)
  const issue=parallelPlan(s).issue
  if(issue&&issue!=='Zu wenig Geld') return card('machines',title,issue,[link('Bauland','land'),shop],info)
  const plan=button('Fertigungslinie planen','followGoal:parallel')
  const team=room?crew:shop
  const actions=goal.need==='land'?[link('Bauland','land'),plan]:goal.need==='staff'?[team,plan]:[plan,team]
  const tip=goal.need==='land'?'Für drei weitere Arbeitsplätze brauchst du mehr Platz.':
    'Die neue Linie arbeitet parallel. Sie braucht drei Leute und einen eigenen Packtisch.'
  return card('machines',title,tip,[...actions,link('Zahlungskalender','cash')],info)
}

function otherLineProduct(s,side) {
  const options=s.skills.filter(id=>id!==side.product)
  return options.find(i=>!finishBudget(s,i))??options.find(i=>i!==0)??options[0]
}

// Prefer a live pair over a queued order. Two extra lines can also work without the main table.
function duoAdvice(s,goal,card) {
  const active=s.lines.filter(l=>l.remaining)
  const side=active.find(l=>l.product!==s.job?.product)||active[0]||s.lines.find(l=>l.done)
  const different=o=>o&&!o.internal&&o.product!==side.product
  const other=different(s.job)?s.job:active.find(different)||s.orderQueue.find(different)
  const secondLine=s.lines.includes(other)
  const id=other?.product??otherLineProduct(s,side)
  const book=link('Auftragsbuch','order')
  const inspect=l=>button('Linie '+l.id,'followGoal:line-'+l.id)
  const next=id===undefined?button('Zum Labor','followGoal:lab'):secondLine?inspect(other):other?book:finishBudget(s,id)?
    button('Fertigung planen','finishPlan:'+id):button('Angebot ansehen','reviewOffer:'+id)
  const rows=row('Linie '+side.id,products[side.product].name)+
    (id===undefined?'':row(secondLine?'Linie '+other.id:'Stammwerk',products[id].name))
  return card('machines',goal.title,'Verpacke zwei verschiedene Produkte auf getrennten Linien, während beide Aufträge laufen.',
    [next,inspect(side),next===book?'':book],rows)
}

function careerAdvice(s,goal,card) {
  const {key,title,score}=goal
  const compare=button('Angebote vergleichen','followGoal:compare')
  if(key==='retrofit') {
    const best=goal.funding?.upgrade
    return card('machines',title,'Wähle eine Maschine. Erst der fertige Einbau zählt.',
      [best?button(best.name,'inspectRetrofit:'+best.key):'',link('Maschinen aufrüsten','labMachines')],
      best?row(best.next,mark(best.price)+' · '+best.seconds+' s'):'')
  }
  if(key==='duo') return duoAdvice(s,goal,card)
  if(key==='parallel'||key==='third') return parallelAdvice(s,goal,card)
  if(key==='invention') {
    const {tech}=goal
    const info=s.research?dateAt(s.month+labDuration(s,tech)):mark(researchQuote(s,tech).cost)+' · '+labDuration(s,tech)+' Mon.'
    return card('machines',title,'Entwickle selbst ein Produkt oder ein Verfahren. Was alle schon kennen, zählt nicht als eigene Forschung.',
      [button('Forschungsweg','upgradePath:'+tech),link('Aufträge','order')],row(techniques[tech][0],info))
  }
  if(key==='regular') {
    const {customer,signed,repeat}=goal
    const order=signed?link('Auftragsbuch','order'):repeat?
      button('Angebote · '+products[repeat.product].name,'reviewOffer:'+repeat.product):link('Angebote','product')
    return card('cargo',title,'Zwei Lieferungen an denselben Kunden öffnen den Weg zum Liefervertrag.',
      [order,link('Kundenkartei','clients')],row(customer||'Aufträge',score))
  }
  if(key==='profit') {
    return card('hall',title,'Mehr einnehmen als ausgeben. Die Bank leiht uns Geld, aber keinen Gewinn.',
      [compare,link('Betriebsstatistik','stats')],row('Gewinn vor Steuern · '+dateAt(s.month),score)+
      row('Zahlungskalender · '+dateAt(s.month+1),unitMark(forecastCash(s).next)))
  }
  if(key==='brand') {
    const {id}=goal
    const active=houseMarkActive(s,id)
    const order=s.job?.product===id&&active?link('Auftragsbuch','order'):button('Angebote','reviewOffer:'+id)
    const actions=active?[order]:[imprintButton(id),order]
    return card('cargo',title,'Das Etikett gilt ab dem nächsten Stück. Die erste Lieferung macht die Marke bekannt.',
      [...actions,button('Produktkatalog','catalog:'+id)],houseLabel(s,id,false))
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
    return card('region',title,tip,[tight?compare:'',visit,button('Übernahmekandidaten','groupView:bids')],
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
      s.skills.includes(race.product)?button('Angebote','reviewOffer:'+race.product):link('Konzernübersicht','groupDesk')],
    raceRows(race))
}

function careerAmbition(s) {
  const choices=careerOptions(s)
  const goal=nextGuideGoal(s,guideProblem(s),choices)
  const selected=choices.has(s.ambition)?s.ambition:'auto'
  const option=(key,label)=>'<button data-action="ambition:'+key+'" aria-pressed="'+(key===selected)+'">'+label+'</button>'
  const names=[option('auto','Automatik')]
  for(const g of choices.values()) names.push(option(g.key,g.title))
  const pick='<details data-fold="ambitions"><summary>Andere Ziele · '+(choices.get(selected)?.title||'Automatik')+
    '</summary>'+group(...names)+'</details>'
  return guideAdvice(s,goal,(icon,headline,tip,actions,details='',more='')=>{
    const sheet=details+more+goalExtras(s,goal)
    return '<section class="ambition" '+goalAttributes(goal)+'><strong>'+headline+'</strong>'+goalScore(goal)+
      paragraph(tip)+group(...actions)+pick+(sheet?panelFold('goal-'+goal.key,'Details zum Ziel',sheet):'')+'</section>'
  })
}

const keepsakeTitles={product:'Erstes Produkt',invoice:'Erste Rechnung',receipt:'Erste Rechnung beglichen',premium:'Weihnachtsprämie',
  thousand:'Tausend Stück verkauft',anniversary:'Zwanzig Jahre',...careerTitles}
function keepsakeDetail(s,e) {
  const {key,product,customer,qty,companyName,amount}=e
  if(['product','invoice','receipt','premium'].includes(key)&&typeof sceneKeepsake==='function') return sceneKeepsake(s,e)
  const item=e.raw?products[product].material:products[product].name
  const cost=unitMark(amount)
  const label=e.modelKey?modelStamp(e.modelKey):''
  switch(key) {
    case 'product':return label+row(item,customer)
    case 'invoice':return row(customer,qty+' × '+item)+row('Rechnungsbetrag',cost)+row('Zahlungskalender',dateAt(e.due))
    case 'premium':return row(customer,qty+' × '+item)+row('Weihnachtsprämie',cost)
    case 'regular':return row(customer,qty+' × Aufträge')+row(item,cost)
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
// Feature the latest real milestone above the goal and keep the original papers accessible below it.
function careerPanel(s) {
  const events=Object.values(s.achievements||{}).filter(e=>Object.hasOwn(keepsakeTitles,e.key))
    .reverse().sort((a,b)=>b.time-a.time||Number(b.key==='receipt')-Number(a.key==='receipt'))
  const old=s.earlierFirsts?.map(key=>row(careerTitles[key],'✓')).join('')||''
  const cards=events.map(e=>{
    const {key,month,product,directorName,name}=e
    const art=key==='product'?'sample':['invoice','receipt','lead','magnate'].includes(key)?'clipping':'certificate'
    const paid=key==='receipt'?'<small>'+properName(tr(e.customer))+' · +'+unitMark(e.amount)+'</small>':''
    return '<details data-fold="keepsake-'+key+'" class="'+art+'"><summary>'+
      sampleImage(product,e.raw)+'<span>'+keepsakeTitles[key]+'<small>'+dateAt(month)+'</small>'+paid+'</span></summary>'+
      '<section><b>'+companyLabel(e)+'</b>'+(directorName?' · '+properName(directorName):'')+
      (name?'<div>'+name+'</div>':'')+keepsakeDetail(s,e)+'</section></details>'
  })
  const papers=html=>html?'<div class="keepsakes">'+html+'</div>':''
  return papers(cards.shift())+careerAmbition(s)+papers(cards.join('')+old)+
    group(careerHome(),link('Packtisch','table0'),link('Direktion','office'))+magnateProgress(s)+
    group(link('Konzernübersicht','groupDesk'),button('Branchen','groupView:strategy'),link('Forschung','lab'))
}
function careerAction(s,command,arg,win) {
  if(command==='imprint') setHouseMark(s,+arg)
  else if(command==='ambition') {
    const choice=careerOptions(s).get(arg)
    if(arg==='auto'||choice) chooseAmbition(s,arg,choice?.comparison?.race.product)
    saveLocal('resume')
    refreshPanel(win)
    win.querySelector('.ambition')?.scrollIntoView({block:'start'})
  } else return false
  return true
}
