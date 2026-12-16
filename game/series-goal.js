'use strict'

// A licence is a starting point. Follow the first different lot at the home factory to its receipt.
function nextSeriesGoal(s,target) {
  const notes=s.runNotes
  if(!s.deliveries||notes?.paid&&target==null) return null
  const sold=notes?.sold
  if(sold&&!notes.paid&&(target==null||sold.product===target)) return {key:'series',id:sold.product,phase:'payment',title:'Zahlungseingang',score:mark(sold.amount),sold}

  // Older saves and extra lines can already have sold a second product before a first-run diary existed.
  const founder=s.foundingProduct??0
  if(target==null&&((s.lastBill&&s.lastBill.product!==founder)||
    s.volumes?.some(m=>Object.keys(m.main).some(id=>+id!==founder&&m.main[id]>0)))) return null

  // A signed order takes precedence over a saved quote or a suggestion. Internal lots are supplies.
  const different=o=>!o.internal&&o.product!==founder&&(target==null||o.product===target)
  const order=s.job&&different(s.job)?s.job:s.orderQueue.find(different)
  const id=target??order?.product??s.proposals?.find(different)?.product??secondProduct(s)
  if(id===undefined) return null
  const goal=(phase,title,score)=>({key:'series',id,phase,title,score,order})
  const investment=order?.legacyFinish?0:finishBudget(s,id)
  if(investment) return goal('plan','Fertigung planen',mark(investment))
  if(!order) {
    const tool=installedFinish(s,id)
    return tool?.buildUntil>s.time?goal('build','Im Bau',countdown(tool.buildUntil-s.time)+' s'):
      goal('offer','Angebot prüfen','')
  }
  if(order!==s.job) return goal('queue','Warteliste',String(1+s.orderQueue.indexOf(order)))
  const packed=s.packed+s.lift.load+s.delivered
  if(!packed) return goal('sample','Erstes Stück','0 / 1')
  return goal('ship','Serie verladen',s.delivered+' / '+order.qty)
}

function seriesGuide(s,goal,card) {
  const {id,title,phase,order,sold}=goal
  const product=products[id].name
  const badge='<div class="series-item">'+sampleImage(id,false)+'<strong>'+product+'</strong></div>'
  const cash=link('Zahlungskalender','cash')
  const book=link('Auftragsbuch','order')
  if(sold) {
    const bill=row(properName(tr(sold.customer)),sold.qty+' Stück')+row(dateAt(sold.due),'+'+unitMark(sold.amount))
    return card('cargo',title,'Die Ware ist beim Kunden. Die Rechnung ist noch offen.',[cash,book],badge+bill)
  }

  // Show the real queue, operations and invoice terms. Only a shipment can start a receivable.
  if(order&&phase!=='plan') {
    const step=signedOrderStep(s,order)
    const lot=row(properName(tr(order.name)),order.qty+' Stück')
    if(phase==='queue') return card('cargo',title,'Die Serie wartet auf die laufenden Aufträge.',
      [step.action],badge+lot+row('Warteliste',goal.stepScore))
    const tip=phase==='sample'?'Am Packtisch erkennst du das erste fertige Stück.':
      order.spot?'Zahlung bei Abholung.':'Mit der letzten Lieferung geht die Rechnung raus.'
    return card('cargo',title,step.blocked?step.tip:tip,[step.action,link('Materialfluss & Engpässe','production')],
      badge+lot+orderSteps(s))
  }

  // The main estimate always matches the offer that opens. Compare the small, immediate sale separately.
  const quote=openingBudget(s,id,order||automaticOrder(s,id))
  const spot=!order&&!quote.affordable&&!quote.order.spot?openingBudget(s,id,marketLot(s,id)):null
  const plan=phase==='plan',short=!quote.affordable&&!spot?.affordable
  const canSpot=spot&&!plan&&currentTerms(s,id)
  const actions=[]
  if(plan&&!s.remodel) actions.push(button('Fertigung planen','finishPlan:'+id))
  if(plan&&short&&!order&&!goal.need) actions.push(incomeStep(s).action)
  if(canSpot&&spot.affordable&&spot.net>0&&!goal.need) actions.push(button('Tagespreis · 24 Stück','followGoal:spot'))
  if(!order) actions.push(button('Angebot ansehen','reviewOffer:'+id))
  if(plan&&!s.remodel&&!s.lines.length&&parallelReady(s)) actions.push(button(guideTitles.parallel,'followGoal:parallel'))
  actions.push(button('Vorhaben ansehen','prepare:'+id))
  const tip=plan&&s.remodel?'Erst den laufenden Umbau abschließen.':
    spot?.affordable&&spot.net>0?'Mit 24 Stück zum Tagespreis bleibt die Kasse im Plus.':
    plan&&short?'Halte genug Geld für Material und Löhne zurück. Du kannst den Bau schon planen.':
    plan?'Lege den Standort fest. Erst die Bauzusage kostet Geld.':
    short?'Halte genug Geld für Material und Löhne zurück.':
    phase==='build'?'Die Montage läuft. Prüfe schon jetzt die Lieferfrist.':
    quote.order.spot?'Ein kleines Los bringt bei Abholung sofort Geld.':
    'Prüfe Preis und Frist für die erste Serie.'
  const lot=row(properName(tr(quote.order.name)),quote.order.qty+' Stück')
  const low=!quote.affordable&&quote.minimum!=null?row('Tiefster Kontostand bis '+dateAt(quote.due),profitLabel(quote.minimum)):''
  const estimate=panelFold('series-budget','Finanzbedarf · Schätzung',row('Gewinn',profitLabel(quote.net))+openingBudgetRows(s,quote))
  const accept=s.job||s.orderQueue.length?'In Warteliste aufnehmen':'Jetzt annehmen'
  const alternative=spot?panelFold('series-spot','Tagespreis · 24 Stück · Zahlung bei Abholung.',
    row('Gewinn',profitLabel(spot.net))+openingBudgetRows(s,spot)+(canSpot?group(spotOrderButton(s,id,accept)):'')):''
  return card('machines',title,tip,actions,badge+openingEquipment(s,quote)+lot+low,alternative+estimate)
}
