'use strict'

const loanTerms=[12,24,36]
const refinanceFee=5
const overdraftCap=200
const overdraftPremium=6
const bankAmount=n=>(Math.round(n*100)+0)/100

function creditScore(s) {
  const rating=80+Math.min(s.money/30,12)-s.missed*16-s.debt/Math.max(1,wealth(s))*24
  return Math.max(0,Math.min(100,Math.round(rating)))
}

function loanRate(s) {
  return s.baseRate+Math.max(1,Math.ceil((100-creditScore(s))/10))
}

function loanLimit(s) {
  const limit=(wealth(s)*.8+100)*creditScore(s)/100
  return Math.max(0,Math.floor(limit*boardRules(s.listing?.outside||0).limit/100/50)*50)
}

// A committed line is reserved even before the first shortfall. Never count the drawn part twice.
function spareOverdraft(s) {
  return bankAmount(s.overdraft.limit-s.overdraft.used)
}
function availableCredit(s) {
  return Math.max(0,Math.floor(bankAmount(loanLimit(s)-s.debt-spareOverdraft(s))))
}

function principalOwed(s) {
  return bankAmount(s.loans.reduce((sum,c)=>sum+c.balance,s.overdraft.used))
}

function updateDebt(s) {
  s.loans=s.loans.filter(c=>c.balance>0)
  s.debt=principalOwed(s)
}

// The last payment absorbs the rounding difference. Every quote uses the same schedule as collection.
function interestFor(amount,rate) {return Math.round(amount*rate/12)/100}
function monthlyPrincipal(balance,months) {
  return Math.ceil(Math.round(balance*100)/months)/100
}
function loanQuote(balance,rate,months) {
  return paymentSchedule(balance,rate,monthlyPrincipal(balance,months))
}
function remainingPayments(balance,installment) {
  return Math.ceil(Math.round(balance*100)/Math.round(installment*100))
}
function paymentSchedule(balance,rate,installment) {
  const months=remainingPayments(balance,installment)
  let total=0
  for(let m=0;m<months;m++) {
    const left=bankAmount(balance-installment*m)
    total+=interestFor(left,rate)
  }
  return {months,installment,first:bankAmount(Math.min(balance,installment)+interestFor(balance,rate)),total:bankAmount(total)}
}

function loanContract(s,balance,fixed,months,id=++s.lastLoan) {
  return {id,balance,fixed,rate:loanRate(s),installment:monthlyPrincipal(balance,months),next:s.month+1}
}

// Use the same instalments and overdraft rules as a signed loan. Never touch the live ledger.
function creditOutlook(s,amount,months,old) {
  const extra=loanContract(s,bankAmount(amount+(old?.balance||0)),old?.fixed??true,months,old?.id??s.lastLoan+1)
  const money=bankAmount(s.money+amount)
  const move=overdraftMovement(money,s.overdraft)
  const draft={...s,money:bankAmount(money+move),overdraft:{...s.overdraft,used:bankAmount(s.overdraft.used+move)},
    loans:[...s.loans.filter(c=>c!==old),extra]}
  updateDebt(draft)
  return {now:draft.money,next:forecastCash(draft).next}
}

// Increasing one loan replaces only that contract. A separate loan preserves every existing rate.
function borrow(s,amount,fixed,months=36,id=0) {
  if(!Number.isSafeInteger(amount)||amount<=0||amount>availableCredit(s)||!loanTerms.includes(months)) return
  const old=s.loans.find(c=>c.id===id)
  if(id!==0&&!old) return
  if(old) Object.assign(old,loanContract(s,bankAmount(old.balance+amount),old.fixed,months,id))
  else s.loans.push(loanContract(s,amount,!!fixed,months))
  updateDebt(s)
  book(s,amount,'Kredit erhalten','loan')
  announce(s,'Die Bank hat '+mark(amount)+' ausgezahlt.','info','bank')
  return true
}

function settleDebt(s,amount,id=s.loans[0]?.id) {
  const c=s.loans.find(c=>c.id===id)
  if(!c||!Number.isFinite(amount)) return
  const pay=bankAmount(Math.min(amount,c.balance))
  if(pay<=0||s.money<pay) return
  c.balance=bankAmount(c.balance-pay)
  updateDebt(s)
  book(s,-pay,'Sondertilgung','repayment')
}

// Compare the signed instalments (including partial repayments) with a single new fixed loan.
function refinanceOffer(s) {
  const balance=bankAmount(s.debt-s.overdraft.used)
  const rate=loanRate(s)
  const quote=loanQuote(balance,rate,36)
  const old=s.loans[0]
  const redundant=s.loans.length===1&&old.fixed&&old.rate<=rate&&Math.min(balance,old.installment)===quote.installment
  return {...quote,balance,rate,redundant}
}

// Consolidation never pays out principal and never changes the revolving line.
function refinance(s) {
  if(!s.loans.length||s.money<refinanceFee) return
  const offer=refinanceOffer(s)
  if(offer.redundant) return
  s.loans=[loanContract(s,offer.balance,true,36)]
  book(s,-refinanceFee,'Umschuldung','interest')
  announce(s,'Die Bank verteilt die Restschuld neu auf 36 Monate.','info','bank')
}

// Opt in explicitly. A lower rating can block new borrowing without revoking an approved facility.
function setOverdraft(s,limit) {
  if(!Number.isSafeInteger(limit)||limit<0||limit>overdraftCap||s.overdraft.used>0) return
  if(limit&&(s.overdraft.limit||limit>availableCredit(s))) return
  s.overdraft.limit=limit
  balanceOverdraft(s)
}

function overdraftMovement(cash,{limit,used}) {
  return bankAmount(Math.max(-used,Math.min(-cash,limit-used)))
}

function balanceOverdraft(s) {
  const amount=overdraftMovement(s.money,s.overdraft)
  if(!amount) return
  recordOverdraft(s)
  s.overdraft.used=bankAmount(s.overdraft.used+amount)
  updateDebt(s)
  book(s,amount,amount>0?'Dispo abgerufen':'Dispo getilgt',amount>0?'loan':'repayment')
}

// Forecast and collect one bill per contract. All variable rates use the same quarterly snapshot.
function bankBill(s,month=s.month+1) {
  const {loans,overdraft:{used}}=s
  const reset=month%3===0
  const rate=(used||reset&&loans.some(c=>!c.fixed))?loanRate(s):0
  const items=[]
  let interest=interestFor(used,rate+overdraftPremium),installment=0
  for(const c of loans) {
    if(c.next>month) continue
    const apr=!c.fixed&&reset?rate:c.rate
    const cost=interestFor(c.balance,apr)
    const pay=Math.min(c.balance,c.installment)
    interest+=cost
    installment+=pay
    items.push({c,apr,cost,pay})
  }
  return {items,interest:bankAmount(interest),installment:bankAmount(installment),total:bankAmount(interest+installment)}
}

function chargeCredit(s,bill=bankBill(s,s.month)) {
  if(bill.interest) book(s,-bill.interest,'Kreditzinsen','interest')
  let missed=0
  for(const {c,apr,pay,cost} of bill.items) {
    const before=interestFor(c.balance,c.rate)
    if(!c.fixed&&before!==cost) fileBrief(s,'interest',{loan:c.id,before,after:cost,rate:apr})
    c.rate=apr
    c.next=s.month+1
    if(bankAmount(s.money+spareOverdraft(s))<pay) {
      missed++
      continue
    }
    c.balance=bankAmount(c.balance-pay)
    book(s,-pay,'Tilgung','repayment')
  }
  updateDebt(s)
  if(missed) {
    s.missed+=missed
    announce(s,'Rate ausgefallen. Die Bank prüft deine Bonität.','warning','bank')
  }
}

// The aggregate is also used by company valuation. Reject inconsistent balances before loading.
function validateBank(s,fail) {
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const money=n=>Number.isFinite(n)&&n>=0&&bankAmount(n)===n&&Number.isSafeInteger(Math.round(n*100))
  const line=s.overdraft
  if(!Array.isArray(s.loans)||!natural(s.lastLoan)||!natural(s.missed)||!money(s.debt)||
     !line||!natural(line.limit)||line.limit>overdraftCap||!money(line.used)||line.used>line.limit) fail()
  const ids=new Set()
  for(const c of s.loans) {
    if(!c||!natural(c.id)||!c.id||c.id>s.lastLoan||ids.has(c.id)||typeof c.fixed!=='boolean'||
       !natural(c.rate)||!natural(c.next)||c.next>s.month+1||!money(c.balance)||!c.balance||
       !money(c.installment)||!c.installment) fail()
    ids.add(c.id)
  }
  if(principalOwed(s)!==s.debt) fail()
}
