'use strict'

// Recompute only when the player opens the comparison. Prices and the order stay together.
let investmentView=null
function investmentAction(s,arg) {
  if(arg==='list') investmentView={s,month:s.month,items:investmentOptions(s)}
  else {
    const [id,type]=arg.split('-')
    investmentView={s,id:+id,type}
  }
  openPanel('invest')
  const box=$('#win-invest .content')
  if(box) box.scrollTop=0
}

function profitLabel(n) {
  return '<span class="'+(n<0?'loss':'gain')+'">'+unitMark(n)+'</span>'
}

function investmentChoices(s,items,month) {
  const name=t=>departments[t]?.[0]||buildables[t][0]
  return '<div class="treeIntro">Geschätzter Gewinn · '+dateAt(month)+'</div>'+upgradeComparison(s)+items.map(q=>{
    const {id,type,profit,tools,missing,monthly,tech,setup,demand}=q
    const built=tools.filter(t=>!missing.includes(t))
    const target=type?componentLink(type):button(products[id].name,'catalog:'+id)
    const absent=missing.map(name)
    if(!type&&dockMissing(s,id)) absent.push('Baudock')
    return '<div class="siteLine" style="border-color:'+(type?'#975b34':'#1f897c')+'">'+
      row(target,profitLabel(profit))+
      row(type?'Vorfertigung':'Produkt',(Math.floor(monthly*10)/10).toLocaleString('de-DE')+' / Monat')+
      row('Nachfrage',demand+' Stück')+
      (built.length?row('Vorhanden',built.map(name).join(' · ')):'')+
      (absent.length?row('Fehlt',absent.join(' · ')):'')+
      (!hasTech(s,tech)?row('Forschung',techLink(tech,techniques[tech][0])):'')+
      row('Umrüstung',mark(setup))+'</div>'
  }).join('')
}

function upgradeComparison(s) {
  const preferred=upgradePriority(s)
  return '<div class="treeIntro">'+row('Engpass',stages[paceSetter(s)].name)+
    ['spares','press','bench'].map(type=>{
      const q=buildEstimate(s,[{type}])
      const [name,cost]=buildables[type]
      const tag=(preferred===type?'★ ':'')+name
      const action=type==='spares'&&!hasTech(s,11)?techLink(11,tag):button(tag,'construct:'+type)
      return row(action,mark(cost+q.support)+' · '+unitMark(q.wages+q.energy)+' / Monat')
    }).join('')+'<small>★ '+tr('Empfehlung')+' · '+tr('Kaufpreis')+' + '+tr('Zusatzgeräte')+' · '+tr('Laufende Kosten')+'</small></div>'
}

function capitalLabel(months) {
  return Number.isFinite(months)?(Math.ceil(months*10)/10).toLocaleString('de-DE')+' Monate':'—'
}

function paybackSummary({quantity,months,lot,saving}) {
  if(Number.isFinite(quantity)) return row('Rentabel ab',quantity?quantity+' Stück · '+capitalLabel(months):'Vorhanden')
  return paragraph(!lot?'Bedarf gedeckt':saving<=0?'Zukauf günstiger':'Der Engpass frisst die Ersparnis auf.')
}

function componentCalculation(s,id,type) {
  const order=s.contracts[id]
  const q=payback(s,id,type,order)
  const {buying,unit,investment,extra,lot,stocked,loss,competing,scrap}=q
  const cost=orderCost(s,order),cash=runway(s,order,cost)
  const factor=lot/(1-scrap)
  return row(button(products[id].name,'catalog:'+id),componentLink(type))+
    row('Geschätzter Mehrgewinn',profitLabel(extra)+' / Monat')+paybackSummary(q)+
    row('Investition',mark(investment))+row('Kasse danach',profitLabel(s.money-investment))+
    row('Mehrmarge je Stück',profitLabel(q.saving))+row('Engpassverlust',unitMark(loss)+' / Monat')+
    (competing.length?row('Wartezeit',competing.map(key=>products[key].name).join(' · ')):'')+
    row('Auftrag',order.qty+' Stück')+row('Vorrat',stocked+' Stück')+
    '<div class="siteLine" style="border-color:#21776c">'+
    row('Zukauf · '+lot+' Stück',unitMark(buying*factor))+
    row('Eigenfertigung · '+lot+' Stück',unitMark(unit*factor))+
    '<details data-fold="component-cost"><summary>Kalkulation</summary>'+
    row('Materialkosten',unitMark(q.material*lot))+row('Löhne',unitMark(q.labour*lot))+
    row('Energie und Unterhalt',unitMark(q.power*lot))+row('Wartung',unitMark(q.upkeep*lot))+
    row('Transport',unitMark(q.transport*lot))+row('Ausschuss',unitMark((factor-lot)*unit))+
    paragraph('Beispiel · 300 M ÷ 0,50 M = 600 Stück · 100 / Monat → 6 Monate')+'</details></div>'+
    '<div class="treeIntro">'+row('Geschätzter Gewinn',profitLabel(cost.net))+
    (cash?row('Tiefster Kontostand bis '+dateAt(cash.due),profitLabel(cash.minimum)):row('Verfügbar','—'))+'</div>'+
    button('Was kann mein Werk noch herstellen?','invest:list')
}

function investmentPanel(s) {
  const v=investmentView
  if(v?.s!==s) return ''
  return v.items?investmentChoices(s,v.items,v.month):componentCalculation(s,v.id,v.type)
}

// Construction previews use the actual itemised quote. Trial gains are measured on both copies.
function investmentPreview(s,added,q,results) {
  const {staff,support,energy,equipment,wages}=buildEstimate(s,added,q.lines)
  const total=q.cost+support
  const recurring=energy+wages
  const pair=(label,value)=>'<span>'+tr(label)+'<b>'+tr(value)+'</b></span>'
  const increase=results?results[1].profit-results[0].profit-wages:0
  return '<div class="plan-cost">'+pair('Kasse danach',bankMark(s.money-q.cost))+
    (q.fees?pair('Einbau',mark(q.fees)):'')+pair('Personal',String(staff))+
    pair('Laufende Kosten',unitMark(recurring)+' / Monat')+'</div>'+
    (support?'<p>'+tr('Zusatzgeräte')+' · '+equipment.map(o=>tr(buildables[o.type][0])).join(' · ')+' + '+tr(mark(support))+'</p>':'')+
    '<div class="plan-cost">'+pair('Gebundenes Kapital',mark(Math.max(0,total)))+
    (results?pair('Geschätzter Mehrgewinn',unitMark(increase)+' / Monat'):'')+'</div>'+
    (results?'<p>'+(increase>0?tr('Rentabel ab')+' · '+tr(capitalLabel(Math.max(0,total)/increase)):
      tr(results.length===3?'Kein Mehrgewinn im Probelauf. Prüfe die letzte Verladung.':'Kein Mehrgewinn. Prüfe Nachfrage und Engpass.'))+'</p>':'')
}
