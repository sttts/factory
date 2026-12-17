'use strict'

// Use the same completed months as the certificate. An empty column is not a zero-profit month.
function growthChart(s) {
  const months=Array.from({length:6},(_,i)=>{
    const month=s.month-6+i,entry=s.history?.[5-i]
    const known=entry?.month===month&&!entry.incomplete&&Number.isFinite(entry.profit)
    return {month,value:known?entry.profit:null}
  })
  const max=Math.max(.01,...months.map(m=>Math.abs(m.value)))
  const bars=months.map(({month,value})=>{
    const label=month<0?'—':dateAt(month).split(' ')[0]
    const style=value==null?'unknown':value<0?'negative':value>0?'positive':'flat'
    const height=value==null?60:value?Math.max(3,Math.abs(value)/max*50):0
    return '<span class="'+style+'"><i style="height:'+height+'%"></i><b>'+label+'</b></span>'
  }).join('')
  const entries=months.filter(m=>m.month>=0).map(({month,value})=>
    row(dateAt(month),value==null?'—':profitLabel(value))).join('')
  const profit=tradingWindow(s,6,'profit')
  const result=profit==null?periodBalance(s,6,'profit'):profitLabel(profit)
  const summary=row('Gewinn · 6 Monate',result)+'<div class="growth-chart" aria-hidden="true">'+bars+'</div>'
  return '<details class="growth-half" data-fold="growth-months"><summary>'+summary+'</summary>'+entries+'</details>'
}

// The safe tracks net worth, not the cash balance. Keep equity separate from operating results.
function capitalAdvice(s,goal,card) {
  const total=wealth(s),earned=earnedWealth(s,total),gap=bankAmount(1000-earned)
  const profit=tradingWindow(s,6,'profit')
  const status=gap>0?row('Fehlbetrag',bankMark(gap)):'<b class="gain">✓ Tausend erreicht</b>'
  const balance='<div class="reserve-balance">'+reserveSafe+'<div><b>Selbst erwirtschaftet</b>'+
    '<div>'+bankMark(earned)+' <small>/ 1.000 M</small></div>'+meter(earned/10)+status+'</div></div>'
  const picture='<section class="workshop-picture growth-capital" data-step="capital">'+balance+growthChart(s)+'</section>'
  const detail=panelFold('growth-proof','Was zählt zum Vermögen?',row('Firmenvermögen',bankMark(total))+
    row('Abzüglich Gründungsvermögen',bankMark(foundingWealth(s)))+
    row('Abzüglich Aktionärsgeld',bankMark((s.finance?.equity||0)/100))+row('Selbst erwirtschaftet',bankMark(earned)))

  // If the six months are incomplete, avoid projecting a profit from a partial period.
  const check=profit!=null&&profit<=0
  const tip=profit==null?'Für die Bilanz brauchen wir sechs abgeschlossene Monate. Sichere dir den nächsten rentablen Auftrag.':
    check?'Das letzte Halbjahr bringt keinen Gewinn. Prüfe im Kassenbuch, wo das Geld bleibt.':
    'Das Halbjahr ist im Plus. Vergleiche, welcher Folgeauftrag dir den meisten Gewinn bringt.'
  const remark=check?'Die roten Monate habe ich eingekreist. In derselben Farbe.':
    'Ja, die neue Maschine zählt zum Vermögen. Nein, Sie können sie nicht am Samstag bei der Bank abheben.'
  const offers=link('Angebote vergleichen','product'),ledger=link('Kassenbuch','account')
  return card('hall',goal.title,tip,check?[ledger,offers]:[offers,ledger],picture,detail,'growth',
    workshopVoice(s,remark,null,check?'brow':'proud'))
}
