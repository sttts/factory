'use strict'

// A proposal is only a suggestion. The first different customer lot at the home factory takes priority.
function nextSeriesGoal(s,target) {
  if(careerDone(s,'series')) return null
  const order=seriesWork(s)
  if(!s.deliveries&&!order&&!careerDone(s,'chapter2')) return null
  const suggested=target===(s.foundingProduct??0)?undefined:target
  const id=order?.product??suggested??seriesSuggestion(s)
  if(s.accounts.includes(order)) return {key:'series',id,phase:'payment',score:mark(order.amount),sold:order}
  const goal=(phase,score='')=>({key:'series',id,phase,score,order})
  if(!order&&!s.skills.includes(id)) return {...goal('research'),tech:productTech(id)}

  // A staffed side line has its own machine and loading gate.
  if(s.freight?.includes(order)) return goal('pickup')
  if(s.lines.includes(order)) return goal('ship',order.qty-order.remaining+' / '+order.qty)
  if(order&&order===s.runout) return goal('ship',order.delivered+' / '+order.qty)
  const investment=order?.legacyFinish?0:finishBudget(s,id)
  if(investment) return goal('plan',mark(investment))
  if(!order) {
    const {pending}=launchTiming(s,id)
    return pending?goal('build',countdown(pending)+' s'):goal('offer')
  }
  if(order!==s.job) return goal('queue',String(1+s.orderQueue.indexOf(order)))
  return packedOnLine(s,order)?goal('ship',s.delivered+' / '+order.qty):goal('sample','0 / 1')
}

// Both the selected goal and the read-only preview show the two actual products.
function seriesGuide(s,goal,card) {
  const {id,phase,order,sold}=goal
  const item=(product,badge='')=>'<div>'+sampleImage(product,false)+'<b>'+products[product].name+'</b>'+badge+'</div>'
  const pair='<div class="project-pair series-item">'+item(s.foundingProduct??0)+'<i aria-hidden="true">→</i>'+
    item(id,'<span>Neu</span>')+'</div>'
  const view=phase==='research'?seriesResearch(s,goal):
    sold||order&&phase!=='plan'?seriesDelivery(s,goal):seriesOffer(s,goal)
  const details='<section class="workshop-picture" data-step="series">'+pair+view.picture+'</section>'
  const market=button('Markt','boardOpen:'+id)
  const voice=workshopVoice(s,view.remark)
  return card('cargo',goal.title,view.tip,[...view.actions,market],details,view.more||'','growth',voice)
}

// A current quote expires during research. Show the real project and its free public date instead.
function seriesResearch(s,goal) {
  const {tech}=goal,running=s.research?.id===tech
  const name=techniques[tech][0],months=labDuration(s,tech)
  const wait=!running&&waitForStandard(s,tech)
  const cost=running?'In Arbeit':wait?standardLabel(s,tech):mark(researchQuote(s,tech).cost)
  const timing=running?meter(100*researchProgress(s)):wait?'':row('Forschungszeit',months+' Mon.')
  const picture=row(name,cost)+timing
  const reason=running||wait?'':techIssue(s,tech)
  const tip=wait?'Warte auf die Freigabe oder wähle im Markt ein anderes Produkt.':
    running?'Das Angebot gilt diesen Monat. Prüfe nach der Forschung den neuen Preis.':
    (reason?reason+' · ':'')+'Erforsche das Verfahren oder wähle im Markt ein anderes Produkt.'
  const actions=[button('Forschung öffnen','readTech:'+tech)]
  const more=panelFold('funding-series','Voraussetzungen',row(name,standardLabel(s,tech))+fundingRows(s,goal))
  const remark='Eine Zeichnung verkauft sich schlecht. Unsere Kunden verlangen das Original.'
  return {picture,tip,actions,more,remark}
}

function seriesDelivery(s,{sold,order}) {
  const lot=sold||order
  const customer=row(properName(tr(lot.customer||lot.name||'')),lot.qty?lot.qty+' Stück':'—')
  const {margin}=receiptFigures(lot)
  const profit=margin==null?'':row(sold?'Marge':'Geschätzter Gewinn',profitLabel(margin/100))
  if(sold) {
    const picture=customer+row(dateAt(sold.month),'+'+unitMark(sold.amount))+profit
    const tip=margin>0?'Die Ware ist beim Kunden. Die Rechnung ist noch offen.':
      'Diese Lieferung bringt keinen belegten Gewinn. Vergleiche die nächsten Angebote.'
    const actions=[link('Zahlungskalender','cash')]
    if(!(margin>0)) actions.push(button('Angebote vergleichen','reviewOffer:'+sold.product))
    const remark='Die Rechnung ist schon unterwegs. Das Geld nimmt gern den längeren Weg.'
    return {picture,tip,actions,remark}
  }
  const step=signedOrderStep(s,order)
  const picture=customer+step.detail+profit
  const tip=step.blocked?step.tip:'Der Auftrag zählt, sobald der Kunde bezahlt und ein Gewinn bleibt.'
  const remark='Für das Muster gab es schon Beifall. Den nimmt die Bank leider nicht.'
  return {picture,tip,actions:[step.action],remark}
}

// Keep the comparison openable, even when the small spot lot is the only funded option.
function seriesOffer(s,goal) {
  const {id,order,phase,need,funding}=goal
  const quote=openingBudget(s,id,order||automaticOrder(s,id))
  const spot=!order&&!quote.order.spot&&(!quote.affordable||quote.net<=0)?openingBudget(s,id,marketLot(s,id)):null
  const plan=phase==='plan',short=!quote.affordable&&!spot?.affordable
  const canSpot=spot&&!plan&&currentTerms(s,id)
  const small=canSpot&&spot.affordable&&spot.net>0&&!need
  const show=small?spot:quote
  const buyer=q=>row(properName(tr(q.order.name)),q.order.qty+' Stück')
  const timing=show.order.spot?'':row('Liefertermin',dateAt(show.order.due))
  const picture=buyer(show)+timing+row('Geschätzter Gewinn',profitLabel(show.net))
  const offer=button('Angebote vergleichen','reviewOffer:'+id)
  const actions=[]
  if(plan&&!s.remodel) actions.push(button('Fertigung planen','finishPlan:'+id))
  if(plan&&short&&!order) actions.push(incomeStep(s).action)
  if(small) actions.push(button('Tagespreis · 24 Stück','followGoal:spot-'+id))
  if(order) actions.push(orderLink(order))
  else if(actions.length<2) actions.push(offer)

  const tip=plan&&s.remodel?'Erst den laufenden Umbau abschließen.':
    need==='profit'?'Zu diesen Preisen bleibt kein Gewinn. Vergleiche die Angebote oder warte auf bessere Preise.':
    plan&&short?'Halte genug Geld für Material und Löhne zurück. Du kannst den Bau schon planen.':
    plan?'Lege den Standort fest. Erst die Bauzusage kostet Geld.':
    small?'Mit 24 Stück zum Tagespreis bleibt die Kasse im Plus.':
    short?'Halte genug Geld für Material und Löhne zurück.':
    phase==='build'?'Die Montage läuft. Prüfe schon jetzt die Lieferfrist.':
    'Nutze die vorhandene Linie. Die erste bezahlte Lieferung mit Gewinn zählt.'
  const remark='Der Kunde vergleicht Preise. Wir vergleichen, was übrig bleibt.'
  const gap=need==='cash'?row('Fehlbetrag',unitMark(funding.required-s.money)):''
  const funds=need?panelFold('funding-series','Voraussetzungen',openingEquipment(s,quote)+fundingRows(s,goal)):''
  const budget=q=>row('Gewinn',profitLabel(q.net))+openingBudgetRows(s,q)
  const prepare=group(button('Produktion vorbereiten','prepare:'+id),!order&&!actions.includes(offer)?offer:'')
  const estimate=panelFold('series-budget','Kalkulation',buyer(quote)+budget(quote)+prepare)
  const alternative=spot?panelFold('series-spot','Tagespreis · 24 Stück · Zahlung bei Abholung.',
    budget(spot)+(canSpot?group(button('Kundenanfragen','followGoal:spot-'+id)):'')):''
  return {picture:picture+gap,tip,actions,remark,more:funds+alternative+estimate}
}
