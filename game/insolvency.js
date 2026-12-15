'use strict'

// Only quote the cash book the player actually kept. Include the spending that preceded the first red close.
function hildeVerdict(s) {
  const gap=Math.round(-s.money*100),open=Math.round(invoiceTotal(s.accounts)*100)
  if(open>=gap&&gap>0) return {kind:'invoices',amount:open}
  if(s.cashBook) {
    const from=Math.max(s.cashBook.since,(s.month-4)*MONTH)
    const {receipts,costs,other}=cashTotals(s,{from,end:cashDay(s)+1})
    const sales=receipts.find(g=>g.kind==='sale')?.sum||0

    // A trivial fee should not take the blame for a large shortfall. Purchases of shares are net of resales.
    const expenses=costs.concat(other).sort((a,b)=>a.sum-b.sum)
    for(const {kind,sum,items} of expenses) {
      if(-sum<Math.max(1,gap/4)||!Object.hasOwn(lastWords,kind)) continue
      if((kind==='material'||kind==='payroll')&&-sum<=sales) continue
      const penalty=kind==='fine'?[...items.values()].sort((a,b)=>a.sum-b.sum)[0].label:null
      return {kind,amount:-sum,from:Math.floor(from/MONTH),sales,penalty}
    }
  }
  return {kind:'balance',amount:gap}
}

// Turn the old figures into a decision rule for the next company, not a fixed savings target.
function retryAdvice(s,{kind,penalty}) {
  const {tip}=lastWords[kind]
  if(kind==='invoices') return tip.replace('{0}',dateAt(Math.min(...s.accounts.map(a=>a.month))))
  if(kind==='investment'||kind==='shares') return tip.replace('{0}',unitMark(investmentReserve(s)))
  if(penalty==='Kartellstrafe') return cartelLesson
  if(penalty?.startsWith('Geldstrafe · ')) return bribeLesson
  return tip
}

function insolvencyEdition(s) {
  const decade=Math.min(2020,Math.floor(year(s)/10)*10)
  const verdict=hildeVerdict(s)
  const {kind,amount,from,sales=0}=verdict
  const quote=lastWords[kind].quote.replace('{0}',unitMark(amount/100)).replace('{1}',unitMark(sales/100))
  const span=from===undefined?'':'<small>'+dateAt(from)+' – '+dateAt(s.month)+'</small>'
  return '<article class="last-edition">'+paperHeading(s.month,true)+
    '<h3>'+companyLabel(s.identity)+' <span>meldet Insolvenz an</span></h3>'+
    '<div class="last-photo" data-decade="'+decade+'" role="img" aria-label="Hilde und der Chef am letzten Arbeitstag"></div>'+
    '<div><div class="last-balance"><span>Drei Monate in den roten Zahlen. Die Gläubiger haben das Werk übernommen.</span>'+
      '<strong>Kasse · '+unitMark(s.money)+'</strong></div>'+
    '<blockquote>'+hildePortrait('brow')+'<div><div class="last-byline"><b>Hilde Band</b>'+span+'</div>'+
      paragraph('„'+quote+'“')+'</div></blockquote>'+
    '<aside class="retry-advice"><b>Hildes Rat für den nächsten Versuch</b> <span>'+retryAdvice(s,verdict)+'</span></aside></div></article>'
}
