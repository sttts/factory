'use strict'

// Retained operating funds and capital from shareholders are independent cent balances.
function newFinance() {
  return {surplus:0,equity:0,clearMonths:0,observed:0}
}
function financePosting(s,delta,type) {
  if(s.trial||s.design||!delta) return
  const f=s.finance
  if(type==='sale'||type==='expense') {
    f.surplus+=delta
    if(f.crisis) f.crisis.operating+=delta
  } else if(delta<0&&f.surplus>0) {
    // Investments, taxes and repayments can spend earnings. Outside funds cannot generate them.
    f.surplus=Math.max(0,f.surplus+delta)
  }
}
function recordOverdraft(s) {
  if(s.trial||s.design) return
  const f=s.finance
  f.lastDraw=s.month
  f.clearMonths=0
}
function closeCreditMonth(s) {
  if(s.trial||s.design) return
  const f=s.finance,month=s.month-1

  // A draw carried over the boundary counts even if the opening payment clears it.
  if(s.overdraft.used>0) f.lastDraw=month
  f.clearMonths=f.observed!==month||f.lastDraw===month?0:f.clearMonths+1
  f.observed=s.month
  if(f.clearMonths===6) careerFirst(s,'noOverdraft',{month,qty:6})
}
function finishCrisis(s) {
  const f=s.finance,c=f.crisis
  if(!c||s.trial||s.design) return
  f.lastCrisis={...c,end:s.time}
  delete f.crisis
  if(c.traded&&c.operating>0) careerFirst(s,'resilient',{start:c.start,end:s.time,amount:c.operating/100})
}

// Before v6 the first day of a month could land in the previous plant report.
// Only a complete, dated cash book can correct the displayed result and the open tally.
function reconcileReports(s) {
  const book=s.cashBook
  const since=book?Math.ceil((book.since+(book.legacy?1:0))/MONTH):Infinity
  const first=Math.max(statementStart(s.month,12)-24,since)
  function report(month) {
    return cashTotals(s,{from:month*MONTH,end:(month+1)*MONTH})
  }
  const total=groups=>groups.reduce((sum,g)=>sum+g.sum,0)/100
  for(const entry of s.history||[]) {
    if(entry.month<first||entry.month>=s.month) {
      entry.incomplete=true
      continue
    }
    const result=report(entry.month)
    entry.profit=entry.operating=result.operating/100
    entry.unitCost=entry.units?-total(result.costs)/entry.units:null
  }
  const m=plantMonth(s)
  if(s.month<first) m.incomplete=true
  else {
    const current=report(s.month)
    m.income=total(current.receipts)
    m.expenses=-total(current.costs)
  }

  // A pending board review can use corrected reports. Leave paid dividends and awards untouched.
  const b=s.listing
  if(b) {
    const n=(s.month-b.since)%3
    const result=tradingWindow(s,n,'profit')
    if(result!==undefined) b.result=result
  }
  return first===0
}

function migrateFinance(s) {
  const complete=reconcileReports(s)
  const f=s.finance=newFinance()

  // A same-day draw cannot be ruled out from the closing overdraft balance alone.
  f.observed=s.month+1
  if(s.overdraft.used) f.lastDraw=s.month
  if(!complete) {
    // The outstanding proceeds still prove at least the capital of the remaining shares.
    f.equity=Math.round((s.listing?.capital||0)*100/.98)
    return
  }

  // Reverse the issue or buyback commission. Shareholder dividends are distributions.
  for(const sheet of s.cashBook.months) for(const {kind,label,days} of sheet.items) {
    const type=cashKinds[kind][0]
    for(const [,delta] of days) {
      if(kind==='equity'&&label!=='Aktionärsdividende') f.equity+=Math.round(delta/(delta>0?.98:1.02))
      if(type==='expense'||type==='sale'||delta<0) f.surplus+=delta
    }
  }
}

function restoreFinance(s,fail,version) {
  if(version<6&&s.finance===undefined) migrateFinance(s)
  const f=s.finance
  const count=n=>Number.isSafeInteger(n)&&n>=0
  if(!f||!Number.isSafeInteger(f.surplus)||!Number.isSafeInteger(f.equity)||
    !count(f.clearMonths)||f.clearMonths>s.month||!count(f.observed)||f.observed>s.month+1||
    f.lastDraw!==undefined&&(!count(f.lastDraw)||f.lastDraw>s.month)) fail()
  for(const item of [f.crisis,f.lastCrisis]) {
    if(item===undefined) continue
    if(!Number.isFinite(item?.start)||item.start<0||item.start>s.time||
      !Number.isSafeInteger(item.operating)||typeof item.traded!=='boolean') fail()
    if(item===f.crisis?item.end!==undefined||!s.crisis:
      !Number.isFinite(item.end)||item.end<item.start||item.end>s.time) fail()
  }
}
