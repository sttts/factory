'use strict'

// These are suggested pages, never unlocks. A saved company needs no tutorial history.
const guideStages=chapters.map(c=>c.title)
function currentGuideStage(s) {
  return activeChapter(s)
}

// Additional links stay below the action that can restart the line.
function otherStops(s,problem) {
  const hints=[],seen=new Set([problem?.action])
  if(s.strike) hints.push(link('Streik','union'))
  for(const [,reason] of productionStops(s)) {
    const issue=remedyFor(s,reason)
    if(!issue||seen.has(issue.action)) continue
    seen.add(issue.action)
    if(issue.action==='find'&&openingJam(s)) hints.push(button('Tür und Pausen vergleichen','compareDoor'))
    else hints.push(button(issue.title,issue.action))
  }
  return hints.length?'<b>Weitere Hinweise</b>'+group(...hints):''
}

function guideView(s,problem) {
  if(s.incident) return button('Gefahren','guideView:Gefahren')
  if(s.strike) return link('Personal','crew')
  if(problem.action==='followGoal:air') return button('Abluft','guideView:Abluft')
  if(problem.action==='find'||problem.action==='panel:shipping') return button('Verkehr','guideView:Verkehr')
  if(problem.action.startsWith('panel:press')) return button('Wartung','guideView:Wartung')
  return link('Materialfluss & Engpässe','production')
}

// The holiday bonus is a partial shipment. The principal invoice follows the last pallet.
function workshopGuide(s) {
  const seats=s.posts.filter(serial=>serial!==null).length
  const crew=link('Personal · '+seats+' / '+duties.length,'crew')
  const past=s.deliveries?openingPayment(s):''
  const [drive]=workshopMotors(s)
  const routines=s.deliveries||s.orderQueue.length?group(button('Einkaufsautomatik','guideAuto:buying'),
    button('Folgeaufträge automatisch','guideAuto:sales'),drive?button('Wartung','followGoal:care-'+machineKey(drive)):''):''
  return past+comparisonSummary(s)+group(button('Verkehr','guideView:Verkehr'),crew,link('Zahlungskalender','cash'))+routines
}

// The active monthly offer is an example, not a reservation while the laboratory is busy.
function changeoverGuide(s) {
  const id=guideProduct(s),tech=productTech(id)
  const order=automaticOrder(s,id)
  const {net}=orderCost(s,order)
  const known=s.skills.includes(id)
  const cost=researchQuote(s,tech).cost
  const research=known?'✓ Serienreif':s.research?.id===tech?dateAt(s.month+labDuration(s,tech)):
    mark(cost)+' · '+labDuration(s,tech)+' Mon.'
  const needed=known||s.research?0:Math.max(cost,workshopProject(s,tech).cost)
  const gap=bankAmount(needed-careerFunds(s))
  return group(link('Zahlungskalender','cash'),link('Forschung','lab'))+
    row(products[id].name,research)+row(order.name,orderLabel(order))+
    row('Geschätzter Gewinn',unitMark(net))+
    (needed&&gap>0?row(needed>cost?'Fehlbetrag mit Rücklage und Einbau':'Fehlbetrag mit Rücklage',bankMark(gap)):'')+
    (known?'':paragraph('Das Angebot gilt diesen Monat. Prüfe nach der Forschung den neuen Preis.'))+
    group(known?button('Kundenanfragen','reviewOffer:'+id):button('Forschungsweg','upgradePath:'+tech),
      button('Produktion vorbereiten','prepare:'+id),button('Produktkatalog','catalog:'+id))
}

// Compare buying a component and installing its actual chain. Include paid and inbound stock only once.
function guideInvestmentDemo(s) {
  const options=new Set([s.product,...s.skills,guideProduct(s)])
  const chains=[...options].flatMap(id=>partLists[id].map(type=>({id,type})))
  const {id,type}=chains.find(c=>machineQuote(s,c.type).investment)||chains[0]
  const order=automaticOrder(s,id)
  const {buy:qty,vendor}=orderPlan(s,order)
  const raw=blankCost(s,id,qty,100,vendor)
  const estimate=payback(s,id,type,order)
  const balance=forecastCash(s).next-estimate.investment-raw
  return {id,type,order,qty,vendor,raw,estimate,balance}
}
function industryGuide(s) {
  const {id,type,order,qty,vendor,raw,estimate:q,balance}=guideInvestmentDemo(s)
  const toggle=(role,enabled,label)=>supervision(s,0,role)?mandates[role][0]:(enabled?'✓ ':'')+label
  return paragraph('Bei Folgeaufträgen prüft die Leitung auf Wunsch Mengen und Preise nach deinen Vorgaben.')+
    group(button(toggle('buying',s.autoBuy,'Einkaufsautomatik'),'guideAuto:buying'),
      button(toggle('sales',s.autoOrder,'Folgeaufträge automatisch'),'guideAuto:sales'),managementLink())+
    row(products[id].name+' · '+order.qty+' Stück',departments[type][3])+
    row(qty+' × '+products[id].material+(qty?' · '+vendors[vendor]:''),mark(raw))+
    row('Zukauf / Eigenfertigung',unitMark(q.buying)+' / '+unitMark(q.unit))+
    row('Investition · '+machineChain(type).map(k=>departments[k][0]).join(' → '),mark(q.investment))+
    paybackSummary(q)+
    row('Nach Monatswechsel, Bau und Rohstoffkauf','<span data-level="'+(balance<0?'critical':'success')+'">'+unitMark(balance)+'</span>')+
    group(order.spot?'':button('Investitionsvergleich','invest:'+id+'-'+type),
      button('Produktion vorbereiten','prepare:'+id),link('Vorfertigung','parts'),
      s.skills.includes(id)?button('Kundenanfragen · '+products[id].name,'reviewOffer:'+id):'',
      link('Hausbank','bank'),link('Zahlungskalender','cash'))
}

function siteGuide(s) {
  const p=plantAt(s,s.siteLedger?.second)||allPlants(s).find(p=>p.owned&&p.open)
  const powers=paragraph('Ab 51 % entscheidest du über Produktion, Personal und Lieferungen.')
  const compare=button('Übernahmekandidaten','groupView:bids')
  if(!p) return powers+group(compare)
  return row(siteFor(p).name,holding(p)+' %')+powers+
    (partnership(s,p)||paragraph('Prüfe, welcher Betrieb den Rohstoff deines Werks benötigt.'))+
    group(button('Werk ansehen · '+siteFor(p).name,'followGoal:site-'+p.id),managementLink(p.id),link('Fuhrpark','fleet'),compare)
}

function empireGuide(s) {
  const id=marketLeadProduct(s)
  const share=marketShare(s,id).percent
  const sector=products[id].sector||'classic'
  const {trend}=sectorReport(s,sector)
  const rights=Object.entries(s.patents?.cases||{}).filter(([,c])=>patentState(s,c)==='active')
  const expiry=rights.sort((a,b)=>a[1].filed-b[1].filed)[0]
  return paragraph('Vergleiche Nachfrage und Marktanteile vor dem nächsten Zukauf. Prüfe, wann dein Patentschutz endet.')+
    row(products[id].name+' · Marktanteile',shareText(share))+
    row(sectors[sector]+' · Nachfrage in 10 Jahren',Math.round(trend)+' %')+
    (expiry?row('Patentschutz bis · '+patentTitle(expiry[0]),dateAt(expiry[1].filed+patentReview+patentTerm)):'')+
    group(button('Branchen','groupView:strategy'),button('Marktanteile','volumes:'+id),
      button('Patentbüro','patentOffice'),link('Konzernübersicht','groupDesk'))
}

function guidePages(s,win,goal) {
  const step=win?.guideStep??currentGuideStage(s)
  const page=[workshopGuide,changeoverGuide,industryGuide,siteGuide,empireGuide][step]
  const auto=win?.guideStep===undefined
  const tabs=guideStages.map((title,i)=>'<button data-action="guideStep:'+i+'" aria-pressed="'+(step===i)+'">'+title+'</button>')
  const chapter='<section class="guide-page"><h4>'+guideStages[step]+'</h4>'+chapterChecklist(s,chapters[step])+page(s)+
    '<nav>'+tabs.join('')+button('Aktuelles Kapitel','guideStep:auto',auto)+'</nav></section>'
  return panelFold('guide-stages','Etappen & Tipps · '+guideStages[step],
    chapter+magnateProgress(s))+group(careerLink(),controlledPlants(s)?careerHome():'')
}

// The guide and the supplier menu must land on the effective control without changing it.
function openAutomation(s,role,id=s.product) {
  if(supervision(s,0,role)) return managementAction(s,'routineDesk',role)
  const buy=role==='buying'
  if(buy) marketIndex=id
  const panel=buy?'market':'product'
  openPanel(panel)
  const toggle=$('#win-'+panel+' [data-action='+(buy?'autoBuy':'autoOrder')+']')
  if(!toggle) return
  const fold=toggle.closest('details')
  if(fold) fold.open=true
  toggle.scrollIntoView({block:'center'})
  toggle.focus({preventScroll:true})
}

function guidePageAction(s,command,arg,win) {
  if(command==='guidePick') {
    openPanel('career','pick')
  } else if(command==='guideStep') {
    win.guideStep=guideStages[+arg]?+arg:undefined
    refreshPanel(win)
    win.querySelector('.guide-page')?.scrollIntoView({block:'start'})
  } else if(command==='guideView') {
    focusInspection(s,arg,true)
    openPanel('overlays')
  } else if(command==='guideAuto') openAutomation(s,arg)
  else return false
  return true
}
