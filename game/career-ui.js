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
  const races=[...ids].map(id=>marketRace(s,id))
  return races.filter(r=>!r.lead).sort((a,b)=>Number(!a.total)-Number(!b.total)||b.gap-a.gap)[0]||races[0]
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
function houseLabel(s,id) {
  if(!s.skills.includes(id)) return ''
  const active=s.houseMark?.product===id&&s.houseMark.companyName===(s.identity?.companyName||'FACTORY AG')
  const name=active?companyLabel(s.houseMark):companyLabel(s.identity)
  return row('Eigenmarke',name+' · '+(modelCards.get(modelFor(s,id))?.model||products[id].name))+
    (active?row('Verpackt',(s.job?.product===id?s.job.imprint?.qty||0:0)+' Stück'):
      button('Unter eigenem Namen verkaufen','imprint:'+id))
}

// Advice follows current capabilities. None of the tabs or ambitions gates a purchase.
function careerOptions(s) {
  const offers=s.skills.map(id=>s.contracts[id]).filter(o=>!o.declined&&!quoteTaken(s,o))
  const repeat=offers.find(o=>s.network.clients[o.name]?.orders)
  const personal=allPlants(s).find(p=>p.owned&&!p.director)
  const expansion=linkedPlant(s)
  const goals=[]
  const add=(key,ready=true)=>{
    if(ready&&!goals.includes(key)) goals.push(key)
  }
  add('director',!!personal&&!careerDone(s,'director'))
  if(controlledPlants(s)>=magnateGoal) add('lead')
  add('regular',!!repeat&&!careerDone(s,'regular'))
  add('brand',s.deliveries&&!careerDone(s,'brand'))
  add('profit',!careerDone(s,'profit'))
  add('automatic',!careerDone(s,'automatic')&&(hasTech(s,9)||!techIssue(s,9)))
  add('control',!!expansion)
  add('stake',!!expansion&&!careerDone(s,'stake'))
  add('brand',!careerDone(s,'brand'))
  add('regular',!careerDone(s,'regular'))
  add('automatic',!careerDone(s,'automatic'))
  add('lead')
  add('estate',estateStage(s)<estateThresholds.length)
  return {goals,repeat,personal,expansion}
}
function careerAmbition(s,win) {
  const {goals,repeat,personal:p,expansion}=careerOptions(s)
  const key=goals.includes(win?.ambition)?win.ambition:goals[0]
  const label=k=>k==='estate'?'Anwesen':k==='control'&&controlledPlants(s)?'Nächste Mehrheit':careerTitles[k]
  const names=goals.map(k=>'<button data-action="ambition:'+k+'" aria-pressed="'+(k===key)+'">'+label(k)+'</button>')
  const card=(body,tip,...actions)=>'<section class="ambition" data-goal="'+key+'">'+
    '<strong>'+label(key)+'</strong>'+body+paragraph(tip)+group(...actions)+
    '<details data-fold="ambitions"><summary>Andere Ziele</summary>'+group(...names)+'</details></section>'
  if(key==='regular') {
    const customer=repeat?.name||Object.keys(s.network.clients)[0]||s.job?.name
    return card(row(customer||'Aufträge',(s.network.clients[customer]?.orders||0)+' / 2'),
      'Zwei Lieferungen an denselben Kunden öffnen den Weg zum Liefervertrag.',
      repeat?button('Angebote · '+products[repeat.product].name,'reviewOffer:'+repeat.product):link('Angebote','product'),
      link('Kundenkartei','clients'))
  }
  if(key==='profit') {
    const closed=s.history?.[0]
    return card((closed?row('Gewinn vor Steuern · '+dateAt(closed.month),unitMark(closed.profit)):'')+
      row('Zahlungskalender · '+dateAt(s.month+1),unitMark(forecastCash(s).next)),
      'Mehr einnehmen als ausgeben. Die Bank leiht uns Geld, aber keinen Gewinn.',
      button('Angebote vergleichen','followGoal:compare'),link('Betriebsstatistik','stats'))
  }
  if(key==='brand') {
    const id=s.houseMark?.product??s.product
    return card(houseLabel(s,id),'Das Etikett gilt ab dem nächsten Stück. Die erste Lieferung macht die Marke bekannt.',
      button('Angebote','reviewOffer:'+id),button('Produktkatalog','catalog:'+id))
  }
  if(key==='automatic') {
    const device=packingMachine(s)
    return card(row(device||'Förderband',(s.job?.autoPacks||0)+' / '+automaticLot),
      'Verpacke zwölf Stück in Folge mit Förderband oder Robotik. Das Band spart Zeit am Packtisch.',
      device?link('Packtisch','table0'):hasTech(s,9)?button('Förderband','construct:conveyor'):
        button('Rollenbahnen','upgradePath:9'),link('Materialfluss','production'))
  }
  if(key==='director') {
    const site=siteFor(p)
    return card(row(site.name,directorName(site))+row('Werksleitung',mark(directorSalary(p))+' / Monat'),
      'Die Werksleitung plant Einkauf, Produktion und Verkauf. Du bestimmst die Lieferlinien.',
      button('Werk ansehen','visit:'+p.id),managementLink(p.id))
  }
  if(key==='control'||key==='stake') {
    const {p,site,price}=expansion
    const minority=key==='stake'
    const cost=minority?stakeValue(p,1):price
    return card(row(site.name,holding(p)+' % → '+(minority?'1':'51')+' %')+
      row('Anteilskauf',unitMark(cost))+row('Rest nach Monatswechsel',unitMark(forecastCash(s).next-cost))+
      plantContribution(s,p),minority?'Du erhältst Dividenden. Am Werkstor entscheidet weiter die bisherige Leitung.':
        'Ab 51 % entscheidest du über Produktion, Personal und Lieferungen.',
      button('Werk ansehen','followGoal:site-'+p.id),button('Übernahmekandidaten','groupView:bids'))
  }
  if(key==='estate') {
    const stage=estateStage(s)
    return card(row(residences[stage+1],mark(wealth(s))+' / '+mark(estateThresholds[stage])),
      'Jeder einbehaltene Gewinn bringt das nächste Anwesen näher.',
      button('Investitionsvergleich','invest:list'),button('Anwesen zeigen','focusEstate'))
  }
  const race=marketChallenge(s)
  return card(raceRows(race),'Nur ein klarer Vorsprung zählt. Auswärtige Anbieter gelten zusammen als ein Konkurrent.',
    button('Marktanteile','volumes:'+race.product),
    s.skills.includes(race.product)?button('Angebote','reviewOffer:'+race.product):link('Konzernübersicht','groupDesk'))
}

const keepsakeTitles={product:'Erstes Produkt',invoice:'Erste Rechnung',premium:'Weihnachtsprämie',
  thousand:'Tausend Stück verkauft',anniversary:'Zwanzig Jahre',...careerTitles}
function keepsakeDetail(s,e) {
  const {key,product,customer,qty,companyName,amount}=e
  if(['product','invoice','premium'].includes(key)&&typeof sceneKeepsake==='function') return sceneKeepsake(s,e)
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
    case 'lead':return raceRows(e)+row('Eigener Absatz',qty+' / '+e.total+' Stück')
    case 'stake':case 'control':return row(e.works,e.before+' % → '+e.shares+' %')+
      row(item,cost)+row('Kasse',unitMark(e.cash))
    case 'director':return row(e.works,item)+row('Werksleitung',cost+' / Monat')
    case 'magnate':return row('Mehrheit',qty+' / '+magnateGoal)+paragraph('Der Titel gehört dir. Du kannst weiterspielen.')
  }
}
function keepsakes(s) {
  const events=Object.values(s.achievements||{}).filter(e=>Object.hasOwn(keepsakeTitles,e.key))
    .reverse().sort((a,b)=>b.time-a.time)
  const old=s.earlierFirsts?.map(key=>row(careerTitles[key],'✓')).join('')||''
  if(!events.length&&!old) return ''
  return '<div class="keepsakes">'+events.map(e=>{
    const {key,month,product,directorName,name}=e
    const art=key==='product'?'sample':['invoice','lead','magnate'].includes(key)?'clipping':'certificate'
    return '<details data-fold="keepsake-'+key+'" class="'+art+'"><summary>'+
      sampleImage(product,e.raw)+'<span>'+keepsakeTitles[key]+'<small>'+dateAt(month)+'</small></span></summary>'+
      '<section><b>'+companyLabel(e)+'</b>'+(directorName?' · '+properName(directorName):'')+
      (name?'<div>'+name+'</div>':'')+keepsakeDetail(s,e)+'</section></details>'
  }).join('')+old+'</div>'
}
function careerPanel(s,win) {
  return group(careerHome(),link('Packtisch','table0'),link('Direktion','office'))+
    careerAmbition(s,win)+keepsakes(s)+magnateProgress(s)+
    group(link('Konzernübersicht','groupDesk'),button('Branchen','groupView:strategy'),link('Forschung','lab'))
}
function careerAction(s,command,arg,win) {
  if(command==='imprint') setHouseMark(s,+arg)
  else if(command==='ambition') {
    win.ambition=arg
    refreshPanel(win)
    win.querySelector('.ambition')?.scrollIntoView({block:'start'})
  } else return false
  return true
}
