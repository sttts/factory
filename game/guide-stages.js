'use strict'

// These are suggested pages, never unlocks. A saved company needs no tutorial history.
const guideStages=['Werkstatt','Fabrik','Industriebetrieb','Konzern','Industrieimperium']
function currentGuideStage(s) {
  const count=controlledPlants(s)
  if(count>1) return 4
  if(count) return 3
  if(!s.deliveries) return 0
  return secondProduct(s)===undefined?1:2
}

// The guide follows the same emergency card as the notification shelf, even without an open order.
function guideProblem(s) {
  if(!s.incident&&!s.strike) return workProblem(s)
  const alert=emergencyNotices(s)[0]
  const bank=alert.key==='incident'&&s.money<s.incident.cost
  const action=bank?'panel:bank':alert.panel?'panel:'+alert.panel:'repair'
  return {title:alert.title,tip:alert.detail,label:bank?'Hausbank':alert.caption,action}
}

// Additional links stay below the action that can restart the line.
function otherStops(s,problem) {
  const hints=[],seen=new Set([problem?.action])
  if(s.incident&&s.strike) hints.push(link('Streik','shift'))
  for(const [,reason] of productionStops(s)) {
    const issue=remedyFor(s,reason)
    if(!issue||seen.has(issue.action)) continue
    seen.add(issue.action)
    hints.push(button(issue.title,issue.action))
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
  const order=s.network.holiday
  const bill=s.lastBill
  const paid=bill&&s.month>=bill.due
  const first=bill?row(paid?'Zahlung erhalten':'Eingang '+dateAt(bill.due),unitMark(bill.income)):''
  const compare=order==='offen'&&s.talks&&canAddDoor(s)&&!s.remodel
  const seats=s.posts.filter(serial=>serial!==null).length
  const crew=link('Personal · '+seats+' / '+duties.length,'crew')
  return first+(order==='offen'?paragraph('Eine freie Tür ermöglicht mehr Fahrten. Im Probelauf siehst du, wie viele Stücke den Versand erreichen.'):
    paragraph(order==='geliefert'?'Die Prämie kommt sofort. Der Kunde bezahlt den ganzen Auftrag nach der letzten Palette.':
      'Die Weihnachtsprämie ist weg. Der Auftrag bleibt bestehen.'))+
    comparisonSummary(s)+group(compare?button('Tür und Pausen vergleichen','compareDoor'):'',
      button('Verkehr','guideView:Verkehr'),crew,link('Zahlungskalender','cash'))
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
  return row(products[id].name,research)+row(order.name,orderLabel(order))+
    row('Geschätzter Gewinn',unitMark(net))+
    (!known&&!s.research&&s.money<cost?row('Es fehlen '+mark(cost-s.money),link('Hausbank','bank')):'')+
    (known?'':paragraph('Das Angebot gilt diesen Monat. Prüfe nach der Forschung den neuen Preis.'))+
    group(known?button('Angebote','reviewOffer:'+id):button('Forschungsweg','upgradePath:'+tech),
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
      s.skills.includes(id)?button('Angebote · '+products[id].name,'reviewOffer:'+id):'',
      link('Hausbank','bank'),link('Zahlungskalender','cash'))
}

function siteGuide(s) {
  const p=s.network.plants.filter(p=>p.owned).at(-1)
  const powers=paragraph('Ab 51 % entscheidest du über Produktion, Personal und Lieferungen.')
  const compare=button('Übernahmekandidaten','groupView:bids')
  if(!p) return powers+group(compare)
  return row(siteFor(p).name,holding(p)+' %')+powers+
    (partnership(s,p)||paragraph('Prüfe, welcher Betrieb den Rohstoff deines Werks benötigt.'))+
    group(button('Werk ansehen · '+siteFor(p).name,'followGoal:site-'+p.id),managementLink(p.id),link('Fuhrpark','fleet'),compare)
}

function empireGuide(s) {
  const id=s.product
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

function guidePages(s,win,problem) {
  const step=win?.guideStep??currentGuideStage(s)
  const page=[workshopGuide,changeoverGuide,industryGuide,siteGuide,empireGuide][step]
  const auto=win?.guideStep===undefined
  const tabs=guideStages.map((title,i)=>'<button data-action="guideStep:'+i+'" aria-pressed="'+(step===i)+'">'+title+'</button>')
  return otherStops(s,problem)+group(careerLink(),controlledPlants(s)?careerHome():'')+
    '<section class="guide-page"><h4>'+guideStages[step]+'</h4>'+page(s)+
    '<nav>'+tabs.join('')+button('Automatik','guideStep:auto',auto)+'</nav></section>'
}

function guidePageAction(s,command,arg,win) {
  if(command==='guideStep') {
    win.guideStep=guideStages[+arg]?+arg:undefined
    refreshPanel(win)
    win.querySelector('.guide-page')?.scrollIntoView({block:'start'})
  } else if(command==='guideView') {
    focusInspection(s,arg,true)
    openPanel('overlays')
  } else if(command==='guideAuto') {
    if(supervision(s,0,arg)) {
      deskRole=arg
      managementAction(s,'manageSite','0',win)
    } else {
      const buy=arg==='buying'
      if(buy) marketIndex=s.product
      const panel=buy?'market':'product'
      openPanel(panel)
      $('#win-'+panel+' [data-action='+(buy?'autoBuy':'autoOrder')+']')?.scrollIntoView({block:'center'})
    }
  } else return false
  return true
}
