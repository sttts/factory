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

// Quote a fresh point without advancing the clock in a preview or a second tab.
function reserveStatus(s) {
  const calendar=reserveCalendar(s)
  const {cash,limit}=calendar,time=s.time
  const point={time,cash,limit}
  const run=s.finance.reserve
  const history=run?.history.slice()||[]
  const last=history.at(-1)
  let {since=null,interrupted=null}=run||{}
  if(cash>=limit) since??=time
  else {
    if(since!=null&&time>since) {
      const reason=limit>last.limit&&cash>=last.limit?'bills':'cash'
      interrupted={...point,reason}
    }
    since=null
  }

  // Keep the last change per day. Reading the same values on reload must not redate the sample.
  if(last&&Math.floor(last.time)===Math.floor(time)) {
    if(last.cash===cash&&last.limit===limit) point.time=last.time
    history.pop()
  }
  while(history.length&&history[0].time<time-reserveDays) history.shift()
  history.push(point)
  const days=since==null?0:time>=since+reserveDays?reserveDays:time-since
  return {...calendar,since,days,interrupted,history}
}

// Avoid repricing the full queue on every animation tick. Commands also request a
// fresh quote after the entire decision, including changes made while paused.
const reserveChecks=new WeakMap()
function observeReserve(s,force) {
  const prior=reserveChecks.get(s),run=s.finance.reserve
  const day=Math.floor(s.time),workers=s.workers.length,rate=monthlyRate(s),meter=s.water.current
  const due=run?.since!=null&&s.time>=run.since+reserveDays&&!careerDone(s,'reserve')
  if(!force&&!due&&prior&&prior.day===day&&prior.month===s.month&&prior.revision===s.revision&&
     prior.money===s.money&&prior.debt===s.debt&&prior.rate===rate&&prior.workers===workers&&prior.taxes===s.taxesDue&&
     prior.liabilities===s.liabilities&&prior.declaration===s.declaration&&prior.job===s.job&&
     prior.queue===s.orderQueue.length&&prior.lines===s.lines.length&&prior.stock===s.stock[s.product]&&
     prior.volume===meter.volume&&prior.smoke===meter.smoke&&prior.vendor===s.vendor) return
  reserveChecks.set(s,{day,month:s.month,revision:s.revision,money:s.money,debt:s.debt,rate,workers,
    taxes:s.taxesDue,liabilities:s.liabilities,declaration:s.declaration,job:s.job,
    queue:s.orderQueue.length,lines:s.lines.length,stock:s.stock[s.product],
    volume:meter.volume,smoke:meter.smoke,vendor:s.vendor})
  const status=reserveStatus(s)
  const {since,interrupted,history}=status
  s.finance.reserve={since,interrupted,history}
  return status
}

function restoreReserve(s,fail) {
  const f=s.finance,run=f.reserve,award=s.achievements?.reserve
  const time=t=>Number.isFinite(t)&&t>=0&&t<=s.time
  const amount=n=>Number.isFinite(n)&&Number.isSafeInteger(Math.round(n*100))&&n===bankAmount(n)
  const point=p=>time(p?.time)&&amount(p.cash)&&amount(p.limit)&&p.limit>=reserveMinimum
  if(award?.since!==undefined&&(!time(award.since)||award.time<award.since+reserveDays||
     !amount(award.amount)||!amount(award.required)||award.required<reserveMinimum||award.amount<award.required)) fail()

  // A single old balance is a keepsake. A completed chapter remains completed.
  if(run===undefined) {
    if(!s.achievements?.chapter2&&award?.since===undefined) {
      if(award) {
        f.legacyReserve=award
        delete s.achievements.reserve
        dismissNotice(s,'career:reserve')
      }
      if(Array.isArray(s.earlierFirsts)) s.earlierFirsts=s.earlierFirsts.filter(key=>key!=='reserve')
    }
    return
  }
  if(!run||!Array.isArray(run.history)||!run.history.length||run.history.length>reserveDays+1) fail()
  const {since,interrupted,history}=run
  let day=-1
  for(const p of history) {
    if(!point(p)||Math.floor(p.time)<=day||since!=null&&p.time>=since&&p.cash<p.limit) fail()
    day=Math.floor(p.time)
  }
  const last=history.at(-1)
  if(since===null?last.cash>=last.limit:!time(since)||since>last.time) fail()
  if(interrupted!==null&&(!point(interrupted)||interrupted.cash>=interrupted.limit||
     !['cash','bills'].includes(interrupted.reason)||interrupted.time>(since??last.time))) fail()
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
  restoreReserve(s,fail)
  for(const item of [f.crisis,f.lastCrisis]) {
    if(item===undefined) continue
    if(!Number.isFinite(item?.start)||item.start<0||item.start>s.time||
      !Number.isSafeInteger(item.operating)||typeof item.traded!=='boolean') fail()
    if(item===f.crisis?item.end!==undefined||!s.crisis:
      !Number.isFinite(item.end)||item.end<item.start||item.end>s.time) fail()
  }
}
