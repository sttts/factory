'use strict'

// One share is one percent of the business. Proceeds from prior issues cannot inflate the next quote.
function stockPrice(s) {
  const b=s.listing
  const base=wealth(s)-(b?.capital||0)
  const earning=(s.history||[]).slice(0,3).reduce((sum,m)=>sum+m.profit,0)
  const premium=.86+s.demand*.17-s.baseRate*.012+((b?.trust??75)-50)/500
  return Math.max(.01,Math.round((base+earning*2)*premium)/100)
}
function boardRules(points) {
  if(points>=51) return {distribution:75,limit:40,penalty:30}
  if(points>=25) return {distribution:50,limit:70,penalty:20}
  if(points>0) return {distribution:25,limit:100,penalty:12}
  return {distribution:0,limit:100,penalty:0}
}

// Quotes are fixed for a month. A transaction pays a two percent commission in either direction.
function equityQuote(s,points,openingPrice) {
  const b=s.listing
  const price=b?.price??openingPrice??stockPrice(s)
  const amount=Math.round(price*points*(points>0?98:102))/100
  const after=(b?.outside||0)+points
  const valid=Number.isInteger(points)&&points!==0&&after>=0&&after<=100&&(!!b||points>=10)&&Number.isFinite(price)&&price>0
  const issue=!valid||s.lost?'Nicht verfügbar':b?.traded===s.month?'Nächster Handel im Folgemonat':
    points<0&&s.money+amount<0?'Geld fehlt':''
  return {amount,after,price,issue}
}
function tradeEquity(s,points,openingPrice) {
  const {amount,after,price,issue}=equityQuote(s,points,openingPrice)
  if(issue) return false
  const listing=!s.listing
  const b=s.listing??={price,previous:price,outside:0,capital:0,trust:75,result:0,dividend:0,
    since:s.month,scandals:s.visits?.scandals||0}
  const action=listing?'Börsengang':points>0?'Aktienausgabe':'Aktienrückkauf'
  s.finance.equity+=Math.round(price*points*100)
  b.capital=points>0?b.capital+amount:b.capital*after/b.outside

  // Retire personal exchanges when the controlling majority changes. All contracts remain binding.
  if((b.outside>=51)!==(after>=51)) {
    s.voiceSince=s.month+1
    delete s.payVoices
    delete s.mentoring
  }
  if(b.outside<51&&after>=51) fileBrief(s,'majority',{before:b.outside,after})
  b.outside=after
  b.traded=s.month
  book(s,amount,action,'equity')
  if(listing) printExtra(s,'offering',{amount,shares:after})
  if(!after) delete s.listing
  announce(s,action+' · '+Math.abs(points)+' % · '+unitMark(Math.abs(amount)),'info','exchange')
  return true
}

// Forecasts close a copy of the same profit accumulator as the board, without casting votes.
function accrueDividend(b,month,profit) {
  b.result=bankAmount(b.result+profit)
  if((month-b.since)%3) return
  b.last=b.result
  b.result=0
  b.dividend=Math.round(Math.max(0,b.last)*b.outside*boardRules(b.outside).distribution/100)/100
  return b.dividend
}

// Judge an entire quarter, including paid invoices. Neither loans nor stock sales can turn a loss into profit.
function boardMonth(s,closed=s.history[0]) {
  const b=s.listing
  if(!b||s.lost||b.reviewed===s.month||s.month<=b.since) return
  b.reviewed=s.month
  b.previous=b.price
  if(accrueDividend(b,s.month,closed?.profit||0)!==undefined) {
    const rules=boardRules(b.outside)
    const scandals=s.visits?.scandals||0
    const votes=b.last>0?15:b.last<0?-rules.penalty:0
    const prior=b.trust
    b.trust=Math.max(0,Math.min(100,prior+votes-20*(scandals-b.scandals)))
    reportTrust(s,b,prior)
    b.scandals=scandals
    if(b.dividend) book(s,-b.dividend,'Aktionärsdividende','equity')
    if(!b.trust) {
      s.lost=true
      b.dismissed=true
      announce(s,'Der Aufsichtsrat entlässt den Chef.')
    } else if(b.trust<=rules.penalty) {
      announce(s,'Letzte Warnung des Aufsichtsrats','critical',null)
    }
  }
  b.price=stockPrice(s)
}

function validateBoard(s,fail) {
  const b=s.listing
  if(b===undefined) return
  const date=d=>Number.isSafeInteger(d)&&d>=0&&d<=s.month
  if(!b||!Number.isInteger(b.outside)||b.outside<1||b.outside>100||
     !Number.isInteger(b.trust)||b.trust<0||b.trust>100||!date(b.since)||!date(b.traded)||b.traded<b.since||
     b.reviewed!==undefined&&!date(b.reviewed)||!Number.isSafeInteger(b.scandals)||b.scandals<0||
     ![b.capital,b.price,b.previous,b.result,b.last??0,b.dividend].every(Number.isFinite)||
     b.capital<0||b.price<=0||b.previous<=0||b.dividend<0||!!b.dismissed!==(b.trust===0)||b.dismissed&&!s.lost) fail()
}

// Quote zero is the listed parent. The following entries use the stable site IDs on the map.
function regionalQuotes(s) {
  return [s.listing?.price??0,...s.network.plants.map(p=>p.ask)]
}
function financialReport(s) {
  const product=s.product,job=s.contracts[product]
  const margin=orderCost(s,job).net/job.qty
  const b=s.listing
  return {product,qty:job.qty,price:job.price,material:s.materials[product],margin:Math.round(margin*100)/100,
    loan:loanRate(s),crisis:!!s.crisis,warning:!!b&&b.trust<=boardRules(b.outside).penalty,
    quotes:regionalQuotes(s),stakes:s.network.plants.filter(p=>holding(p)).map(p=>p.id)}
}
function validateReport(f,fail) {
  const positive=v=>Number.isFinite(v)&&v>0
  if(!f||!Number.isInteger(f.product)||!products[f.product]||!Number.isInteger(f.qty)||f.qty<1||
     !positive(f.price)||!positive(f.material)||!Number.isFinite(f.margin)||!positive(f.loan)||
     typeof f.crisis!=='boolean'||typeof f.warning!=='boolean'||!Array.isArray(f.quotes)||
     f.quotes.length>sites.length||f.quotes.length<=foundingWorks||!f.quotes.every((v,i)=>positive(v)||i===0&&v===0)||
     !Array.isArray(f.stakes)||!f.stakes.every(i=>Number.isInteger(i)&&i>0&&i<f.quotes.length)) fail()
}

// A mirror maker follows car makers, a car maker follows its component suppliers.
function quotationList(f,previous,s) {
  const id=f.product
  const ranked=f.quotes.slice(1).map((value,index)=>{
    const i=index+1,site=s?siteAt(s,i):sites[i],other=site.product
    const old=previous?.quotes[i]
    const change=old?(value-old)*100/old:null
    const relation=other===id?'Konkurrenz':ingredients[id].includes(other)||
      other===undefined&&products[site.material].material===products[id].material?'Lieferant':
      downstream[id].includes(other)?'Abnehmer':f.stakes.includes(i)?'Beteiligung':''
    return {i,value,change,relation}
  }).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))
  const picks=[ranked.find(r=>r.relation),ranked.find(r=>r.change>0),ranked.find(r=>r.change<0),...ranked]
  return [...new Set(picks.filter(Boolean))].slice(0,3)
}
