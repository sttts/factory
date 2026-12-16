'use strict'

function bankMark(amount) {
  return Number.isInteger(amount)?mark(amount):unitMark(amount)
}

// The selected term and the loan under review belong to this window, never to the saved business.
function bankOffers(s,win,free,rate,old) {
  const term=win.loanTerm||36
  const amounts=[...new Set([100,300,1000,3000,12000,free].filter(n=>n>0&&n<=free))].sort((a,b)=>a-b)
  const title=old?row('Kredit '+old.id+' · '+bankMark(old.balance),old.fixed?'Festzins':'Variabler Zins')+
    row('Neuer Jahreszins',old.rate+' % → '+rate+' %')+
    paragraph('Der heutige Zins gilt danach für die gesamte Restschuld.'):''
  if(!free) return paragraph('Kreditrahmen ausgeschöpft. Tilge Schulden oder erhöhe deine Rücklagen.')
  return (title||row('Neuer Jahreszins',rate+' %'))+
    choices(loanTerms,term,'loanTerm',' Monate')+
    amounts.map(n=>{
      const quote=loanQuote(bankAmount(n+(old?.balance||0)),rate,term)
      const cash=creditOutlook(s,n,term,old)
      const actions=old?button('Aufstocken','increaseLoan:'+n+':'+old.id):
        button('Fest','fixed:'+n)+button('Variabel','variable:'+n)
      return '<div class="bank-offer"><div><strong>'+(old?'+':'')+mark(n)+'</strong><br>'+
        '<small>Erste Rate '+unitMark(quote.first)+'<br>Gesamtzins '+unitMark(quote.total)+'</small></div>'+
        group(actions)+'<small class="loan-cash">'+tr('Kasse danach')+' '+tr(bankMark(cash.now))+
        ' · '+tr('Nach Fixkosten und Löhnen')+' ≈ '+flowAmount(cash.next,true)+'</small></div>'
    }).join('')+
    '<small>Erste Rate im '+dateAt(s.month+1)+'. Alle Beispiele bei gleichbleibendem Zinssatz.</small>'+
    (old?'':'<p>Bis zu 36 Monate. Festzins bleibt gleich, variabler Zins ändert sich vierteljährlich.</p>')
}

function refinanceComparison(s,items) {
  const offer=refinanceOffer(s)
  if(offer.redundant) return paragraph('Dein Festkredit läuft bereits zu gleichen oder besseren Konditionen.')+
    button('Umschulden','refinance',true)

  // Use the same quarterly reset as the next bill. The overdraft stays outside both plans.
  const loans=items.map(({c,apr})=>paymentSchedule(c.balance,apr,c.installment))
  const term=Math.max(...loans.map(c=>c.months))
  const first=bankAmount(loans.reduce((sum,c)=>sum+c.first,0))
  const interest=bankAmount(loans.reduce((sum,c)=>sum+c.total,0))
  const extra=bankAmount(offer.total+refinanceFee-interest)
  const title=items.length>1?'Kredite zusammenlegen':'Umschulden'
  const compare=(label,a,b)=>'<tr><th scope="row">'+label+'</th><td>'+a+'</td><td>'+b+'</td></tr>'
  return '<table class="loan-comparison"><thead><tr><th></th><th>Heute</th><th>Neuer Kredit</th></tr></thead><tbody>'+
    compare('Restlaufzeit',term+' Mon.',offer.months+' Mon.')+
    compare('Nächste Rate',unitMark(first),unitMark(offer.first))+
    compare('Restzinsen',unitMark(interest),unitMark(offer.total))+
    compare('Gebühr jetzt',mark(0),mark(refinanceFee))+
    compare('Insgesamt fällig',unitMark(offer.balance+interest),unitMark(offer.balance+offer.total+refinanceFee))+
    '</tbody></table>'+
    (items.some(({c})=>!c.fixed)?'<small>Schätzung bei gleichbleibenden Zinsen.</small>':'')+
    row('Änderung der nächsten Rate',flowAmount(bankAmount(offer.first-first),true))+
    row('Kostenunterschied insgesamt',flowAmount(extra,true))+
    row('Kasse danach',bankMark(bankAmount(s.money-refinanceFee)))+
    button(title+' · '+offer.rate+' % fest · '+mark(refinanceFee),'refinance',s.money<refinanceFee)
}

function bankContracts(s,bill,free) {
  if(!s.loans.length) return paragraph('Keine laufenden Ratenkredite.')
  return bill.items.map(({c,pay,cost,apr})=>{
    const payments=[...new Set([Math.min(50,c.balance),c.balance])]
    const term=remainingPayments(c.balance,c.installment)
    const terms='<span>'+(c.fixed?'Festzins':'Variabler Zins')+'</span> '+apr+' % · <span>'+term+' Monate</span>'
    return '<div class="bank-contract" data-loan="'+c.id+'">'+
      row('<strong>Kredit '+c.id+'</strong> · '+terms,bankMark(c.balance))+
      row('Rate im '+dateAt(s.month+1),unitMark(pay+cost))+
      '<small>'+row('Davon Zinsen',unitMark(cost))+'</small>'+
      (c.fixed?'':'<small>Nächste Anpassung im '+dateAt(s.month+3-s.month%3)+'. Die Rate ist bis dahin eine Schätzung.</small>')+
      group(button('Aufstocken','reviewLoan:'+c.id,!free),
        ...payments.map(n=>button('Tilgen · '+bankMark(n),'pay:'+n+':'+c.id,s.money<n)))+'</div>'
  }).join('')+panelFold('refinance','Umschuldung prüfen',refinanceComparison(s,bill.items))
}

function overdraftPanel(s,free,rate) {
  const {used,limit}=s.overdraft
  const offer=Math.min(free,overdraftCap)
  return row('Variabler Zins',(rate+overdraftPremium)+' %')+
    row('Dispo genutzt',bankMark(used)+' / '+mark(limit||offer))+
    row('Kreditzinsen · '+dateAt(s.month+1),unitMark(interestFor(used,rate+overdraftPremium)))+
    paragraph('Der Dispo deckt ein Minus automatisch. Eingänge zahlen ihn zuerst zurück. Zinsen fallen nur auf den genutzten Betrag an.')+
    (limit?button('Dispo schließen','overdraft:0',used>0):
      button('Dispo einrichten · '+mark(offer),'overdraft:'+offer,!offer))+
    paragraph('Die Bank reserviert den Betrag im Kreditrahmen.')
}

function bankPanel(s,win={}) {
  const score=creditScore(s),rate=loanRate(s),free=availableCredit(s),bill=bankBill(s)
  const old=s.loans.find(c=>c.id===win.bankTarget)
  const page=old?'increase':win.bankPage||'offers'
  const quote=s.missed?'Die ausgefallenen Raten kosten Sie Punkte. Jede Sondertilgung senkt Ihre Zinslast.':
    s.money<0?'Erst die Löhne sichern. Dann reden wir über den goldenen Wasserhahn.':
    s.debt?'Für Zinsen bekommen Sie von uns jeden Monat eine Quittung. Für Vertrauen leider keinen Rabatt.':
    'Die Kasse ist gut gefüllt. Ich nehme Ihnen gern ein wenig von der Sorge ab.'
  const cash=forecastCash(s)
  return '<div class="bank-book">'+row('Nach Fixkosten und Löhnen',flowAmount(cash.next,true))+
    row('Verfügbarer Kreditrahmen',mark(free))+
    row('Restschuld',bankMark(s.debt))+
    (s.overdraft.used?row('Dispo genutzt',unitMark(s.overdraft.used)):'')+
    row('Rate im '+dateAt(s.month+1),unitMark(bill.total))+'</div>'+
    group(button('Neuer Kredit','bankPage:offers',page==='offers'),
      button('Kredite · '+s.loans.length,'bankPage:loans',page==='loans'),
      button('Dispo'+(s.overdraft.limit?' · '+bankMark(spareOverdraft(s)):''),'bankPage:line',page==='line'))+
    (page==='loans'?bankContracts(s,bill,free):page==='line'?overdraftPanel(s,free,rate):bankOffers(s,win,free,rate,old))+
    '<hr>'+group(link('Zahlungskalender','cash'),link('Börse · '+(s.listing?'Aufsichtsrat':'Börsengang'),'exchange'),link('Statistik','stats'))+
    '<details data-fold="credit-rating"><summary>Bonität</summary>'+row('Bonität',score+' / 100')+meter(score)+row('Kreditrahmen',mark(loanLimit(s)))+
    row('Marktzins + Aufschlag',s.baseRate+' % + '+(rate-s.baseRate)+' Punkte')+
    row('Ausgefallene Raten',s.missed)+
    paragraph('Rücklagen stärken die Bonität. Schulden und verpasste Raten erhöhen den Aufschlag.')+'</details>'+
    speech(official('bank',score>=75),'Bankdirektor Zinsfuß',quote)
}

function bankAction(s,win,action) {
  const [cmd,arg,id]=action.split(':')
  const n=Number(arg)
  switch(cmd) {
    case 'bankPage': win.bankPage=arg; delete win.bankTarget; break
    case 'loanTerm': win.loanTerm=n; return
    case 'reviewLoan': win.bankTarget=n; break
    case 'fixed': case 'variable': case 'increaseLoan':
      if(!borrow(s,n,cmd==='fixed',win.loanTerm,cmd==='increaseLoan'?Number(id):0)) return
      win.bankPage='loans'
      delete win.bankTarget
      break
    case 'pay': return settleDebt(s,n,Number(id))
    case 'refinance': return refinance(s)
    case 'overdraft': return setOverdraft(s,n)
    default: return
  }
  win.querySelector('.content').scrollTop=0
}
