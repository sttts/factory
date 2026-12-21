'use strict'

// A customer order makes one production lot. Its serial stays unique inside the company's save slot.
const lotSources=['opening','manual','hilde','manager','standing','auto','legacy']
function settlementBook(company=null,since=0) {
  return {company,since,serial:0,open:{},sequence:0,operating:0,siteIncome:0,rows:[],links:[],current:[]}
}
function ensureLot(s,lot,source='legacy') {
  if(!lot||lot.internal) return
  if(lot.lotId===undefined) {
    const ledger=s.settlements
    lot.lotId=++ledger.serial
    lot.source=source
    ledger.open[lot.lotId]=true
  }
  return lot.lotId
}
function cancelLot(s,lot) {
  if(!lot?.lotId) return
  if(s.driveStops) for(const [key,entry] of Object.entries(s.driveStops)) {
    if(entry.lot===lot.lotId||entry.previous&&entry.line===(lot.line||0)) delete s.driveStops[key]
  }
  const {lotId}=lot,b=s.settlements
  delete b.open[lotId]
  b.links=b.links.filter(link=>!link.ids.includes(lotId))
}

// Use the cash book's actual cent delta. A daily sum cannot place payroll between two receipts.
function recordOperatingPosting(s,delta,type,site) {
  const b=s.settlements
  b.sequence++
  if(type==='expense'||type==='sale') b.operating+=delta
  if(site&&type==='sale') b.siteIncome+=delta
}

// Only a packer's mark can close a production span. Signing, pickup and payment can all happen on different days.
function packingRun(lot) {
  const p=lot.duoPack
  if(p&&p.lotId===lot.lotId&&p.product===lot.product) return [p.started,p.time]
  return lot.run
}

// The Christmas truck creates a receivable on the existing order. Its serial stays open until the balance clears.
function invoiceFirstDrop(s,qty) {
  const j=s.job
  const part={...j,qty}
  const {income:amount,payment:month}=settlement(s,part,s.month*MONTH)
  j.firstDrop={qty,amount,month}
  s.accounts.push({company:s.settlements.company,lotId:j.lotId,source:j.source,name:j.name,product:j.product,
    qty,amount,month,since:s.time,instalment:true,...modelFields(j)})
  firstInvoice(s,part,amount,month)
  recordSales(s,j.product,qty)
  soldAtHome(s,qty,j.product,j)
}

// Carriage belongs to the lot once. Late penalties have already been taken out of net proceeds.
function invoiceCustomer(s,lot,point) {
  const result=settlement(s,lot,s.month*MONTH)
  const {income,payable:amount,payment:month,penalty,late}=result
  const {product,line,spot,standing,firstDrop}=lot
  const qty=finalLoadQty(lot)
  const lotId=ensureLot(s,lot)
  const name=lot.customer||lot.name
  const freight=spot?0:3
  const cost=!lot.incompleteCost&&lot.actual>0&&lot.charges?.materials>0?Math.round((lot.actual+freight)*100):null
  const margin=cost===null?undefined:(Math.round(income*100)-cost)/100
  const account={company:s.settlements.company,lotId,source:lot.source,name,product,qty,
    since:s.time,run:packingRun(lot),amount,month,spot:!!spot,standing:!!standing,
    penalty:penalty*100,...modelFields(lot),...(line?{line,lineMargin:margin}:{mainMargin:margin})}
  if(firstDrop) account.firstDrop=firstDrop
  if(spot) settleCustomer(s,account,point)
  else {
    if(s.crisis&&!standing&&month===s.month+2) fileBrief(s,'slump',{customer:name,product,lotId,due:month})
    customerResult(s,{...lot,name},late)
    book(s,-freight,line?'Fracht · Linie '+line:'Fracht','freight',point)
    s.accounts.push(account)
  }
  return result
}

// Claim the open serial before booking. A stale copy of a paid invoice cannot pay again, even after 24 newer ones.
function settleCustomer(s,account,point) {
  const b=s.settlements
  if(account.company!=null&&account.company!==b.company) return
  const lotId=ensureLot(s,account)
  if(!b.open[lotId]) return
  // An instalment is real operating cash, but only the last payment closes a lot and records its margin.
  const part=account.instalment||account.firstDrop?s.accounts.findIndex(a=>a.instalment&&a.lotId===lotId):-1
  if(account.instalment) {
    if(part<0) return
    const [bill]=s.accounts.splice(part,1)
    book(s,bill.amount,bill.name,'sale',point)
    receiptForInvoice(s,bill)
    return
  }
  if(part>=0) return
  delete b.open[lotId]
  const {line=0,source,name,amount,qty,product,firstDrop}=account
  const sequence=b.sequence+1,prior=b.operating
  book(s,amount,name||'Zahlungseingang','sale',point)
  const proceeds=b.operating-prior+Math.round((firstDrop?.amount||0)*100)
  const result=line?account.lineMargin:account.mainMargin
  const margin=Number.isFinite(result)?Math.round(result*100):null
  const previous=b.rows[0]
  const row={company:b.company,site:0,line,lotId,source,product:product??null,customer:name??null,
    qty:firstDrop?qty+firstDrop.qty:qty??null,
    spot:account.spot??null,standing:account.standing??null,shipped:account.since??null,paid:s.time,sequence,
    proceeds,cost:margin===null?null:proceeds-margin,penalty:account.penalty??null,margin,
    operating:b.operating,before:previous?.operating??0,siteIncome:b.siteIncome,beforeSiteIncome:previous?.siteIncome??0}
  if(account.run) row.run=account.run

  // Keep the operating balance after the preceding personal sale, even when it leaves both histories.
  if(personalOrder(row)) {
    const prior=b.rows.find(personalOrder)||b.olderPersonal?.[0]
    row.personalBefore=prior?.operating??row.before
  }
  b.rows.unshift(row)
  if(b.rows.length>24) {
    // A long spell of delegated sales must not erase the owner's last three receipts.
    const oldest=b.rows.pop()
    if(personalOrder(oldest)) b.olderPersonal=[oldest,...(b.olderPersonal||[]).slice(0,2)]
  }
  if(line) paidSideLot(s,line,result)
  else paidMainLot(s,result)
  if(!row.spot) {
    receiptForInvoice(s,account)

    // Drop the receivable before the career desk reads wealth or forecasts even the next same-day receipt.
    const index=s.accounts.findIndex(a=>a.lotId===lotId)
    if(index>=0) s.accounts.splice(index,1)
  }
  settleLinks(s,row)
  if(personalOrder(row)&&margin>0&&typeof noteCareerChoice==='function') {
    noteCareerChoice(s,'order',{lotId,product,customer:name,amount:margin/100})
  }
  if(typeof onCareerSettlement==='function') onCareerSettlement(s,row)
  return row
}

// The signature travels with the lot. Later changes to sales, purchasing or maintenance are immaterial.
function personalOrder(order) {
  return order?.source==='manual'&&!order.internal&&!order.standing
}

// Only identified external orders count. The opening contract and both its collections stay out.
function followUpOrder(order) {
  return !order.internal&&!order.instalment&&['manual','hilde','manager','auto','standing'].includes(order.source)
}

function workshopPayments(s,limit=3) {
  const rows=s.settlements.rows.filter(followUpOrder)

  // Keep the cash intervals contiguous even if a late opening invoice lands between two follow-ups.
  return rows.slice(0,limit).map((r,i)=>{
    const before=rows[i+1]?.operating??r.before
    return r.before===before?r:{...r,before}
  })
}

// Only the personal view uses the longer intervals. The cash book retains every ordinary boundary.
function personalPayments(s,limit=Infinity) {
  const b=s.settlements
  return b.rows.filter(personalOrder).concat(b.olderPersonal||[]).filter(r=>r.personalBefore!=null)
    .slice(0,limit).map(r=>r.personalBefore===r.before?r:{...r,before:r.personalBefore})
}
function personalWindow(s) {
  return personalPayments(s,3)
}
function paymentChange(r) {
  return r.operating-r.before
}
function paidWindow(s,rows=s.settlements.rows) {
  if(rows.length>=3) return rows[0].operating-rows[2].before
}

// Repeated packing on the same pair only needs one link. Other pairs can overlap either lot.
function linkLots(s,a,b) {
  const {open,links}=s.settlements
  if(!open[a]||!open[b]||a===b||links.some(l=>l.ids.includes(a)&&l.ids.includes(b))) return
  links.push({ids:[a,b]})
}
function settleLinks(s,row) {
  const b=s.settlements
  b.current=b.current.filter(pair=>pair.every(p=>p.line!==row.line))
  b.links=b.links.filter(link=>{
    if(link.first?.line===row.line) link.superseded=true
    if(!link.ids.includes(row.lotId)) return true
    if(!(row.margin>0)) {
      // The guide may explain the latest miss, but it never earns progress towards a future pair.
      if(row.margin!=null&&!link.superseded) b.missed=link.ids
      return false
    }
    if(!link.first) {
      link.first=row
      return true
    }
    const first=link.first
    if(first.line!==row.line&&first.product!==row.product) {
      const pair=[first,row]
      b.pair??=pair
      if(!link.superseded) b.current.push(pair)
    }
    return false
  })
}

// The certificate keeps the first winning pair. Expansion advice needs the latest results on the installed lines.
function activeReceipt(s,p) {
  return p.product===(p.line?s.lines.find(l=>l.id===p.line)?.product:s.product)
}
function paidPair(s,current=false) {
  const b=s.settlements
  if(!current) return b.pair
  return b.current.find(pair=>pair.every(p=>activeReceipt(s,p)))
}

// An invoice and a loaded truck retain the product that was made before a changeover.
function currentLotLinks(s) {
  const links=s.settlements.links
  if(!links.length) return links
  const outstanding=new Map()
  for(const a of s.accounts) outstanding.set(a.lotId,a)
  for(const cargo of s.freight||[]) outstanding.set(cargo.lotId,cargo)
  return links.filter(link=>!link.superseded&&(!link.first||activeReceipt(s,link.first))&&
    link.ids.every(id=>!outstanding.has(id)||activeReceipt(s,outstanding.get(id))))
}

// Count the best overlapping pair. Two independent first payments still need a profitable partner.
function pendingLotPair(s) {
  const links=currentLotLinks(s)
  return links.find(l=>l.first)||links[0]
}
function paidDuoProgress(s,current=false) {
  if(paidPair(s,current)) return 2
  return pendingLotPair(s)?.first?1:0
}

// Older saves have outstanding invoices but no reliable order of payments. Begin the cash clock at takeover.
function restoreSettlements(s,fail) {
  if(s.settlements===undefined) {
    s.settlements=settlementBook(null,s.time)

    // Future material purchases cannot restore the missing costs of an already started batch.
    if(s.job&&!s.job.charges?.materials&&(s.delivered||s.presses.some(p=>p.made))) s.job.incompleteCost=true
    for(const l of s.lines) {
      if(l.remaining&&!l.charges?.materials&&(l.remaining<l.qty||l.parts||l.transit||l.packed)) l.incompleteCost=true
    }
  }
  const b=s.settlements
  const cents=Number.isSafeInteger
  const natural=n=>cents(n)&&n>=0
  const day=t=>Number.isFinite(t)&&t>=0&&t<=s.time
  const id=n=>natural(n)&&n>0&&n<=b.serial
  const run=(r,end)=>r===undefined||Array.isArray(r)&&r.length===2&&day(r[0])&&day(r[1])&&r[0]<=r[1]&&r[1]<=end
  if(!b||!natural(b.serial)||!natural(b.sequence)||!cents(b.operating)||!cents(b.siteIncome)||!day(b.since)||
     b.company!==null&&typeof b.company!=='string'||!b.open||typeof b.open!=='object'||Array.isArray(b.open)||
     !Array.isArray(b.rows)||b.rows.length>24||!Array.isArray(b.links)||!Array.isArray(b.current)) fail()

  if(b.missed!==undefined&&(!Array.isArray(b.missed)||b.missed.length!==2||
     !b.missed.every(id)||b.missed[0]===b.missed[1])) fail()

  // One run is in exactly one place, from the signed queue to the outstanding receivables.
  const active=new Set()
  const lots=[s.runout,s.job,...s.orderQueue,...s.lines.filter(l=>l.remaining),...(s.freight||[]),...s.accounts.filter(a=>!a.instalment)]
  for(const lot of lots) {
    if(!lot||lot.internal) continue
    const n=ensureLot(s,lot)
    if(!id(n)||active.has(n)||b.open[n]!==true||!lotSources.includes(lot.source)) fail()
    if(!run(lot.run,lot.amount!=null?lot.since:s.time)) fail()
    if(lot.duoPack) {
      if(lot.duoPack.lotId!==undefined&&lot.duoPack.lotId!==n) delete lot.duoPack
      else lot.duoPack.lotId=n
    }
    active.add(n)
  }

  // An unpaid Christmas invoice must have exactly one matching order or final invoice.
  const parts=s.accounts.filter(a=>a.instalment)
  const split=lots.filter(l=>l?.firstDrop)
  if(parts.length>1||split.length>1||parts.length&&!split.length) fail()
  if(split.length) {
    const [lot]=split,[bill]=parts,{qty,month,amount}=lot.firstDrop
    if(!['opening','legacy'].includes(lot.source)||s.network.holiday!=='geliefert'||qty!==24||
       !natural(amount)||!amount||!natural(month)||!month||month>3||month>s.month+2||(month>s.month)!==!!bill) fail()
    if(lot===dispatchLot(s)) {
      if(!openingContract(s,lot)||loadedMain(s)<qty) fail()
    } else if(!s.accounts.includes(lot)||lot.month<month) fail()
    if(bill&&(bill.instalment!==true||bill.lotId!==lot.lotId||bill.product!==lot.product||bill.name!==lot.name||
       bill.amount!==amount||bill.month!==month||bill.qty!==qty||bill.source!==lot.source)) fail()
  }
  for(const n of Object.keys(b.open)) {
    if(n!==String(+n)||!id(+n)||b.open[n]!==true) fail()
    if(!active.has(+n)) delete b.open[n]
  }
  for(const a of s.accounts) {
    if(a.company!=null&&a.company!==b.company||
       a.penalty!==undefined&&!natural(a.penalty)||a.since!==undefined&&!day(a.since)||
       a.spot!==undefined&&a.spot!==false||a.standing!==undefined&&typeof a.standing!=='boolean') fail()
  }

  // Every cent in each visible window must refer to the end of the preceding settlement.
  function valid(r) {
    return r&&id(r.lotId)&&!active.has(r.lotId)&&lotSources.includes(r.source)&&r.company===b.company&&
      r.site===0&&natural(r.line)&&(r.product===null||natural(r.product)&&products[r.product])&&
      (r.qty===null||natural(r.qty))&&(r.customer===null||typeof r.customer==='string')&&
      (r.spot===null||typeof r.spot==='boolean')&&(r.standing===null||typeof r.standing==='boolean')&&
      run(r.run,r.shipped)&&day(r.paid)&&r.paid>=b.since&&(r.shipped===null||day(r.shipped)&&r.shipped<=r.paid)&&
      natural(r.sequence)&&r.sequence>0&&r.sequence<=b.sequence&&natural(r.proceeds)&&
      (r.penalty===null||natural(r.penalty))&&(r.margin===null?r.cost===null:
        cents(r.margin)&&natural(r.cost)&&r.margin===r.proceeds-r.cost)&&
      [r.operating,r.before,r.siteIncome,r.beforeSiteIncome].every(cents)
  }
  const paid=new Set()
  let next
  for(const r of b.rows) {
    if(!valid(r)||paid.has(r.lotId)||next&&(r.paid>next.paid||r.sequence>=next.sequence||
       r.operating!==next.before||r.siteIncome!==next.beforeSiteIncome)) fail()
    paid.add(r.lotId)
    next=r
  }

  if(next&&b.rows.length<24&&(next.before!==0||next.beforeSiteIncome!==0)) fail()

  // Older personal receipts precede the cash history, with intervening delegated sales omitted.
  if(b.olderPersonal!==undefined) {
    if(b.rows.length!==24||!Array.isArray(b.olderPersonal)||b.olderPersonal.length>3) fail()
    for(const r of b.olderPersonal) {
      if(!valid(r)||!personalOrder(r)||paid.has(r.lotId)||r.paid>next.paid||r.sequence>=next.sequence) fail()
      paid.add(r.lotId)
      next=r
    }
  }

  // Older saves lack personal boundaries. An unprovable first receipt can anchor the next one only.
  const personal=b.rows.filter(personalOrder).concat(b.olderPersonal||[])
  const archived=b.olderPersonal?.length||0
  const truncated=b.rows.length===24&&b.serial>active.size+paid.size
  for(const [i,r] of personal.entries()) {
    const prior=personal[i+1]
    const known=prior||!truncated||archived>0&&archived<3
    const before=prior?.operating??r.before
    if(r.personalBefore===undefined) r.personalBefore=known?before:null
    if(r.personalBefore===null&&truncated&&!prior) continue
    if(!cents(r.personalBefore)||known&&r.personalBefore!==before) fail()
  }

  // A link may outlive both a line and the 24-entry history, but must have at least one unpaid partner.
  for(const link of b.links) {
    if(!Array.isArray(link?.ids)||link.ids.length!==2||link.ids[0]===link.ids[1]||
       link.first!==undefined&&(!valid(link.first)||!(link.first.margin>0)||!link.ids.includes(link.first.lotId))||
       !link.ids.every(n=>active.has(n)||n===link.first?.lotId)||
       link.superseded!==undefined&&link.superseded!==true) fail()
  }
  for(const pair of b.pair===undefined?b.current:[b.pair,...b.current]) {
    if(!Array.isArray(pair)||pair.length!==2||!pair.every(r=>valid(r)&&r.margin>0)||
       pair[0].sequence>=pair[1].sequence||pair[0].line===pair[1].line||pair[0].product===pair[1].product) fail()
  }
}
