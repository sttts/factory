'use strict'

// A quote is an example, never a saved product selection. Recheck it when the player opens the plan.
function expansionProduct(s,preview=expansionPreview(s)) {
  return (preview.quote||preview.fallback)?.product
}
function expansionGoal(s,goal) {
  const current=expansionLine(s)
  if(current) {
    const phase=current.buildUntil>s.time?'build':current.done&&current.product!==s.product&&parallelProgress(s)===2?'ship':'sample'
    return {...goal,current,id:current.product,phase,score:goal.key==='expansion'?'':goal.score}
  }
  const preview=expansionPreview(s)
  const id=expansionProduct(s,preview)
  const score=goal.key==='expansion'?expansionScore(s,preview.quote):goal.score
  if(id==null) return {...goal,score,id:expansionStudy(s),phase:'research'}
  return {...goal,score,id,line:preview.quote||preview.fallback,phase:preview.quote?'plan':'offer'}
}

// A process improvement in chapter two need not have added a product to the catalogue.
function expansionResearch(s,goal,card) {
  const {id}=goal
  const tech=id==null?null:productTech(id)
  const actions=tech==null?[link('Forschung','lab'),link('Angebote vergleichen','product')]:
    [button('Forschung öffnen','readTech:'+tech),button('Markt','boardOpen:'+id)]
  const tip='Erforsche ein zweites Produkt für die neue Linie.'
  if(tech==null) return card('machines',goal.title,tip,actions)
  const running=s.research?.id===tech
  const wait=!running&&waitForStandard(s,tech)
  const cost=running?'In Arbeit':wait?standardLabel(s,tech):bankMark(researchQuote(s,tech).cost)
  const timing=running?meter(100*researchProgress(s)):wait?'':row('Forschungszeit',labDuration(s,tech)+' Mon.')
  const picture='<section class="workshop-picture" data-step="'+goal.key+'"><div class="workshop-offer">'+
    sampleImage(id,false)+'<b>'+products[id].name+'</b></div>'+row(techniques[tech][0],cost)+timing+'</section>'
  const remark='Eine Zeichnung verkauft sich schlecht. Unsere Kunden verlangen das Original.'
  return card('machines',goal.title,running?'Das Angebot gilt diesen Monat. Prüfe nach der Forschung den neuen Preis.':tip,
    actions,picture,'','growth',workshopVoice(s,remark))
}

// Use the same startup costs in the savings example and the player's editable plan.
function expansionCosts(s,line) {
  const {cost,land,firstLot,other,launch,months,bills,committed,debt,reserve,required}=line
  const start=row('Erstes Los',line.lot.spot?'Tagespreis':properName(line.lot.name))+
    row('Baukosten',bankMark(cost))+(land?row('Bauland',bankMark(land)):'')+
    row('Material und Zukaufteile',bankMark(firstLot))+row('Fracht und Wartung',bankMark(other))+
    row('Bau und erstes Los',bankMark(launch))
  const protection=row(tr('Beide Linien · {0} Monate Betrieb').replace('{0}',months),bankMark(bills))+
    row('Mindestrücklage',mark(expansionMinimum))+row('Höherer Betrag zählt',bankMark(Math.max(bills,expansionMinimum)))+
    (committed?row('Laufende Aufträge und Rechnungen',bankMark(committed)):'')+
    (debt?row('Schulden',bankMark(debt)):'')
  return '<div class="expansion-costs">'+start+'</div><div class="expansion-costs">'+protection+
    row('Rücklage',bankMark(reserve))+'</div>'+row('Benötigtes Kapital',bankMark(required))
}

// The shaded end shows the uncovered balance. Cash below zero cannot pay for any part of the launch.
function growthBudget(s,{required,launch,reserve,minimum},illustrate=false) {
  const width=n=>100*Math.max(0,Math.min(1,n/required))+'%'
  const caption=minimum<0?'<b class="loss">Es fehlen '+bankMark(-minimum)+'</b>':'<strong>Finanzierung gesichert</strong>'
  const status=conditionMark(minimum>=0)+' '+caption
  const hero=illustrate?'<div class="reserve-balance">'+reserveSafe+'<div><b>Kapital für die zweite Linie</b>'+
    '<div>'+bankMark(s.money)+' <small>/ '+bankMark(required)+'</small></div>'+status+'</div></div>':row('Kasse',bankMark(s.money))
  return '<div class="growth-budget">'+hero+
    '<div class="funds-track" aria-hidden="true" style="--build:'+width(launch)+'">'+
    '<i style="width:'+width(s.money)+'"></i></div>'+
    '<div class="budget-key"><span>Bau und erstes Los <b>'+bankMark(launch)+'</b></span>'+
    '<span>Rücklage <b>'+bankMark(reserve)+'</b></span></div>'+(illustrate?'':status)+'</div>'
}

function expansionAdvice(s,goal,card) {
  const {line}=goal
  const ledger=link('Kassenbuch','account')
  const offers=link('Angebote vergleichen','product')
  const example='<div class="growth-product">'+sampleImage(line.product,false)+'<div><b>Beispiel · '+
    line.lot.qty+' × '+products[line.product].name+'</b><small>'+(line.issue?properName(tr(line.lot.name)):'Günstigste rentable Variante')+'</small></div></div>'
  const wrap=body=>'<section class="workshop-picture" data-step="expansion">'+body+'</section>'

  // An inaccessible or loss-making draft must never set a savings target.
  if(line.issue) {
    const {tip,actions}=expansionBlocker(s,line)
    return card('machines',goal.title,tip,actions,wrap(example),'','growth',
      workshopVoice(s,'Der Kunde vergleicht Preise. Wir vergleichen, was übrig bleibt.'))
  }
  const covered=line.minimum>=0
  const tip=covered?'Die günstigste zweite Linie ist finanzierbar. Was sie herstellen soll, entscheidest du beim Bauen.':
    line.months>expansionMonths?'Die nächste Zahlung kommt später. Die Rücklage muss bis dahin reichen.':
    line.bills>expansionMinimum?'Sechs Monate Betrieb kosten mehr als die Mindestrücklage. Spare den höheren Betrag an.':
    'Verdiene mit der Hauptlinie weiter. Nach dem Bau und dem ersten Los muss die Rücklage übrig bleiben.'
  const estimate=panelFold('funding-expansion','Wie ergibt sich das Sparziel?',example+expansionCosts(s,line))
  const rest=panelFold('expansion-left','Was bleibt nach dem Start?',row('Kasse',bankMark(s.money))+
    row('Bau und erstes Los',bankMark(-line.launch))+row('Nach dem Start',bankMark(bankAmount(s.money-line.launch)))+
    row('Rücklage',bankMark(line.reserve))+row(covered?'Frei verfügbar':'Fehlbetrag',bankMark(Math.abs(line.minimum))))
  const next=covered?button('Fertigungslinie planen','followGoal:parallel'):offers
  const remark=covered?'Die Maschine können wir uns leisten. Die Leute davor sogar nächsten Monat noch.':
    'Die Hauptlinie bezahlt die zweite. Ich würde sie ungern vom Dienst freistellen.'
  return card('machines',goal.title,tip,[next,ledger],wrap(growthBudget(s,line,true)),estimate+rest,'growth',workshopVoice(s,remark))
}
