'use strict'

// Preference order, willingness to borrow, appetite for dirty tricks and personal history.
const directors=[
  null,
  [[15,19,21,35,43,41],1,2,'Erbte das Walzwerk und drei Brüder. Die Brüder hat sie ausgezahlt. Die Delle im Tor steht unter Denkmalschutz.'],
  [[16,17,18,29,30,61],2,5,'Verkaufte als Schüler graue Farbe als flüssigen Schatten. Im Rathaus hängt noch die Rechnung.'],
  [[21,28,37,38,41,46,54],3,1,'Baute mit vierzehn den ersten elektrischen Schneebesen der Stadt. Die Küche bekam zwei Jahre später wieder eine Decke.'],
  [[9,23,24,25,26,31],0,1,'Führt seit 1948 Buch über jeden Baum. Die Rubrik für den eigenen Stammbaum ist aus Datenschutzgründen furniert.'],
  [[10,23,24,31,37,38],1,3,'Begann mit einem Klappstuhl vor dem Finanzamt. Heute müssen ihre Gläubiger im Stehen warten.'],
  [[22,19,20,33,42,47,54],3,4,'Verlor seinen Führerschein bei der Eröffnung einer Fußgängerzone. Besteht seither auf einem besonders schnellen Chauffeur.'],
  [[19,20,21,33,34,42,52,53],2,3,'Gewann drei Bergrennen und eine feindliche Übernahme. Bei allen vier Gelegenheiten fehlten am Ende die Bremsen.'],
  [[15,27,36,41,46,57,60],3,2,'Sein erstes Flugzeug flog acht Meter. Die Bank spricht noch heute von einer geglückten Landung im Grundbuch.'],
  [[15,21,35,43,50,58],1,4,'Hat im Hafen jeden Kapitän einmal gerettet. Meistens vor einer Rechnung, die sie selbst geschrieben hatte.'],
  [[39,40,45,46,48,51,55,56],3,2,'Lötete den Taschenrechner ihres Vaters um. Seitdem rundet die ganze Familie zu ihren Gunsten.'],
  [[49,50,52,58,56],1,3,'Vermietete früher Sonnenschirme. Jetzt verkauft er den Strom und berechnet den Schatten als Nebenkosten.'],
  [[52,53,54,55,57,60],3,4,'Schlief als Kind über einer Ladestation für Milchwagen. Ihre erste Übernahme war das Verlängerungskabel des Nachbarn.']
].map(entry=>entry&&({fields:entry[0],risk:entry[1],guile:entry[2],bio:entry[3]}))

const rivalStories={
  leaked:'Unser Kalkulationsbuch ging auf Wanderschaft. Drei Monate lang kennt die Konkurrenz unsere Schmerzgrenze.',
  stolen:'Die Konkurrenz hat unsere Zeichnungen gekauft. Sogar der Kaffeefleck ging in Serie.',
  missing:'Unsere Auftragsbücher sind verschwunden. Ein Konkurrent hat für zwei Monate Stillstand bezahlt.',
  foiled:'Bestechungsversuch aufgeflogen. Der Werkschutz bedankt sich für den unterschriebenen Umschlag.',
  sabotage:'Sabotage im Werk. Die Auftragsbücher sind verschwunden. Zwei Monate Stillstand, bis alle Durchschläge wieder da sind.',
  spy:'Industriespionage aufgeflogen. Der Umschlag trug ausgerechnet unseren Firmenstempel.',
  build:'Die Baukräne drehen sich. Der Pförtner verhandelt schon über einen zweiten Schlüssel.',
  open:'Das neue Werk liefert aus. Der Bürgermeister hat das Band zweimal durchgeschnitten, einmal für jede Zeitung.',
  split:'Die alte Direktion kauft ihr Werk zurück. Das neue Firmenschild lag noch auf dem Dachboden.',
  hall:'Die nächste Halle wird gebaut. Der Werkhund erhält eine größere Runde.',
  help:'Die Bank will Geld sehen. Die Direktion sucht dringend einen Partner.',
  loan:'Ein Überbrückungskredit sichert die nächste Lohnzahlung.',
  invest:'Frisches Kapital für das Werk. Der neue Teilhaber bringt seinen eigenen Stuhl mit.',
  buy:'Die Mehrheit wechselt den Besitzer. Die Belegschaft behält ihre Spinde.',
  merger:'Übernahme besiegelt. Zwei Briefköpfe, ein Chef und eine überzählige Kaffeemaschine.',
  shut:'Die Bank dreht den Hahn zu. Das Werk steht zum Verkauf.',
  fire:'Feuer in der Halle. Die Feuerwehr rettet die Belegschaft und leider auch die Stechuhr.',
  accident:'Arbeitsunfall im Werk. Die Schicht ruht, die Aufsicht untersucht den Hergang.',
  water:'Rohrbruch legt die Fertigung lahm. Das Lager führt jetzt auch Schwimmflügel.',
  charge:'Anzeige beim Bürgermeister. Das Rathaus prüft die Beschwerde gegen unsere Firma.',
  cleared:'Die Anschuldigungen gegen unsere Firma waren haltlos. Das Rathaus verlangt eine Entschuldigung.',
  gossip:'„Die liefern so pünktlich, dass man nach ihnen den Kalender stellen kann. Den vom Vorjahr.“',
  bribe:'Ein Umschlag wechselt im Rathaus den Besitzer. Die Konkurrenz hat plötzlich bessere Karten.',
  caught:'Der Bürgermeister gibt den Umschlag zurück. Das Geld bleibt als Geldstrafe im Rathaus.',
  alliance:'Zwei Chefs, ein Mittagessen. Beim Dessert einigt man sich auf gemeinsame Einkaufspreise.',
  squeeze:'Zwei Nachbarwerke verlangen Geld von deiner Firma. Sonst verknappen sie den Rohstoff auf dem freien Markt.',
  boycott:'Der Lieferboykott gegen deine Firma beginnt. Drei Monate lang steht nur ein Viertel der freien Ware zum Kauf.',
  pact:'Ein Liefervertrag besiegelt die Zusammenarbeit. Die Konkurrenz zählt die Sektgläser.',
  bust:'Das Kartellamt findet zwei identische Preislisten. Sogar der Kaffeefleck stimmt überein.',
  break:'Die Preisabsprache platzt. Ein Partner unterbietet den anderen.',
  audit:'Die Prüfer finden belastende Unterlagen. Der Bürgermeister dankt für den Tipp.',
  falseTip:'Die Prüfung ergibt nichts. Der Bürgermeister wünscht sich künftig weniger Hörensagen.',
  exposed:'Im Geschenkkorb steckten zu viele große Scheine. Das Rathaus hat nachgezählt.',
  default:'Der Kredit fällt aus. Die Bank nimmt den Konferenztisch mit.'
}

function rivalNews(s,p,kind,target=0,amount=0,product=null) {
  if(['open','merger','shut','hall','split'].includes(kind)) s.network.lastChange=s.month
  const issue=s.news[0]
  if(!issue) return

  // Firms opening between accounting and publication belong to the incoming edition.
  if(issue.month!==s.month) {
    const pending=s.network.industryNews??=[]
    pending.push({id:p.id,kind,target,amount,product})
    return
  }
  const items=issue.industry??=[]
  items.push({id:p.id,kind,target,amount,product})
  if(['merger','shut','fire','bust','buy','open'].includes(kind)) issue.extra=true
}

function rivalAccount(p) {
  return p.rival??={cash:Math.round(siteFor(p).base*.19),debt:0,losses:0,trust:0,age:0,known:[]}
}
function changeTrust(p,amount) {
  const r=rivalAccount(p)
  r.trust=Math.max(-10,Math.min(10,r.trust+amount))
}
function ownerId(p) {return p.founder||p.id}
function rivalProduct(s,p) {
  const id=siteFor(p).product
  return id!==undefined&&s.skills.includes(id)&&!excludesRivals(s,id)?id:null
}
function activeAccord(s,p) {
  const deal=p.rival?.accord
  return deal?.until>s.month&&!p.owned?deal:null
}
function priceRing(s,id) {
  return s.network&&allPlants(s).find(p=>activeAccord(s,p)?.product===id)
}
function pactPrice(s,id) {
  const partner=priceRing(s,id)
  if(!partner) return 1
  const rivals=allPlants(s).filter(q=>!q.owned&&q.open&&siteFor(q).product===id)
  return rivals.length===1&&partner.open?1.18:1.04
}
function rivalAbility(s,p) {
  const r=p.rival
  if(!p.open||r?.incident?.until>s.month) return 0
  return r?.ally?.until>s.month?1.08:1
}

// The offer is financed from the same treasury used to pay interest, accident bills and auction bids.
function rivalTerms(s,p) {
  const r=p.rival,held=holding(p)
  const discount=r?.deal?.kind==='help' ? .8 : 1
  const ask=Math.ceil(p.ask*discount*(r?.deal?.counter??1))
  const need=Math.ceil(Math.max(20,siteFor(p).base*.08-(r?.cash||0)))
  const quote=target=>Math.ceil(ask*(target-held)/100)
  const stake=Math.min(50,held+25)
  return {need,ask,stake,invest:quote(stake),control:quote(51),buy:quote(100)}
}
function helpRival(s,p,option) {
  const r=p?.rival,d=r?.deal
  if(!d||d.declined||p.owned||s.lost||p.offer||s.month>=d.until) return false
  if(d.kind==='pressure'&&boycottAudit(s,p)<d.until) return false
  if(option==='decline') {
    if(d.kind==='pressure') startBoycott(s,p)
    else d.declined=true
    return true
  }
  if(d.kind==='pressure') {
    if(option!=='pay'||s.money<d.amount) return false
    book(s,-d.amount,'Vergleich · '+siteFor(p).name,'expense',plantPoint(p.id))
    r.cash+=d.amount
    changeTrust(p,1)
    delete r.deal
    return true
  }
  if(option==='haggle') {
    if(d.counter) return false
    d.counter=r.trust>=1 ? .85 : .95
    changeTrust(p,-1)
    return true
  }
  const terms=rivalTerms(s,p)
  if(option==='loan') {
    if(r.loan||s.money<terms.need) return false
    r.loan={amount:terms.need,due:s.month+12}
    r.cash+=terms.need
    book(s,-terms.need,'Überbrückungskredit · '+siteFor(p).name,'capital',plantPoint(p.id))
    rivalNews(s,p,'loan',0,terms.need)
  } else {
    const target={invest:terms.stake,control:51,buy:100}[option]
    const cost=terms[option]
    if(!Number.isInteger(target)||target<=holding(p)||s.money<cost) return false
    takeShares(s,p,target-holding(p),cost)
    if(!p.owned) {
      r.cash+=cost
      rivalNews(s,p,'invest',0,cost)
    }
  }
  r.losses=0
  r.grace=s.month+12
  p.open=!r.incident
  changeTrust(p,3)
  delete r.deal
  return true
}

// An alliance buys better terms and keeps this partner out of new land bids. A price ring is risky.
function negotiatePact(s,p,kind) {
  if(!p||s.lost||p.owned||!p.open&&kind!=='break') return false
  const r=rivalAccount(p)
  if(kind==='break') {
    if(!r.accord) return false
    delete r.accord
    changeTrust(p,-3)
    return true
  }
  if(activeAccord(s,p)||r.deal||r.trust< -3||p.founder&&kind==='pact') return false
  const product=kind==='ring'?rivalProduct(s,p):null
  if(kind==='ring'&&(product===null||priceRing(s,product)||r.trust<1&&holding(p)<10)) return false
  if(!['ring','pact'].includes(kind)) return false
  const cost=kind==='ring'?30:15
  if(s.money<cost) return false
  book(s,-cost,'Verhandlung · '+siteFor(p).name,'expense',plantPoint(p.id))
  r.accord={product,until:s.month+12}
  changeTrust(p,2)
  if(product===null) rivalNews(s,p,'pact')
  return true
}

function rivalAuditMonth(s) {
  return s.month+(mayorMood(s).standing<0?2:1)
}

// A timely investigation of either ally is a real response. Do not pause again while the mayor checks.
function boycottAudit(s,p) {
  const r=p.rival
  const partner=r.ally&&plantAt(s,r.ally.id)
  return Math.min(r.audit?.due??Infinity,partner?.rival?.audit?.due??Infinity)
}

// Either conspirator can be reported. The mayor, the works and the summons quote the same terms.
const boycottFee=5
function rivalReport(s,p) {
  const ally=p.rival?.ally
  const partner=ally?.until>s.month?plantAt(s,ally.id):null
  const leader=partner?.rival?.ally?.id===p.id&&partner.rival.deal?.kind==='pressure'?partner:p
  const d=leader.rival?.deal
  const demand=d?.kind==='pressure'&&d.until>s.month?d:null
  const due=rivalAuditMonth(s)
  const pending=demand?boycottAudit(s,leader):p.rival?.audit?.due??Infinity
  const blocked=pending!==Infinity||s.network.reportAfter>s.month||
    !!demand&&(s.money<boycottFee||due>=demand.until)
  return {demand,due,pending,blocked}
}

function pendingBoycott(s) {
  if(s.lost) return
  return s.network.plants.find(p=>{
    const d=p.rival?.deal
    return d?.kind==='pressure'&&!p.offer&&d.until>s.month&&boycottAudit(s,p)>=d.until
  })
}

// A threat concerns our input market even when the neighbour has never traded with us.
function boycottAt(s,p) {
  const d=p?.rival?.deal,b=s.network.boycott
  if(d?.kind==='pressure'&&d.until>s.month) return d
  if(b&&b.id===p?.id&&b.until>s.month) return b
}

function boycottHeadline(d) {
  const effect=d.kind==='pressure'?'Dir droht ein Boykott · '+mark(d.amount):'Boykott gegen dich'
  return effect+' · '+products[d.product].material
}

// Count signed business only. A past invoice, an unsigned quote or an old tenant is not a customer.
function rivalTrade(s,p) {
  const name=siteFor(p).name
  const matches=order=>order?.name===name&&(!order.office||order.office===rivalOffice(p))
  const buyer=matches(s.runout)||matches(s.job)||s.orderQueue.some(matches)||s.network.clients[name]?.contract?.end>s.month||
    s.lines.some(l=>l.remaining&&l.customer===name)||s.freight?.some(f=>f.customer===name)
  if(s.purchase?.source===p.id) return buyer?'Kunde und Lieferant':'Dein Lieferant'
  return buyer?'Dein Kunde':''
}
function boycottTrade(s,p) {
  return rivalTrade(s,p)||'Kein Handel'
}

const rescueMonths=4
function rescueWindow(s,p) {
  const deal=p.rival?.deal
  return deal?.kind==='help'&&!deal.declined&&deal.until>s.month?deal.until:0
}

// A neighbour's call for funds matters here only while our own business is exposed.
function rescueRisk(s,p) {
  if(!rescueWindow(s,p)) return
  const trade=rivalTrade(s,p)
  if(trade) return trade
  if(p.rival.loan?.due>s.month) return 'Kredit · '+mark(p.rival.loan.amount)
  if(holding(p)) return 'Beteiligung · '+holding(p)+' %'
  if(activeAccord(s,p)?.product===null) return 'Lieferpakt'
}

const boycottShare=free=>Math.floor(free/4)
function withholdSupply(s,product) {
  const free=s.available[product]
  s.available[product]=boycottShare(free)
  return free-s.available[product]
}

// The new market replaces last month's unsold goods before the mayor announces the verdict.
function refreshBoycott(s) {
  const b=s.network?.boycott
  if(b?.until>s.month) withholdSupply(s,b.product)
  for(const p of s.network?.plants||[]) {
    const d=p.rival?.deal
    if(d?.withheld!==undefined) d.withheld=boycottAudit(s,p)>s.month?withholdSupply(s,d.product):0
  }
}

function startBoycott(s,p) {
  const r=p.rival
  const product=r.deal.product
  if(s.network.boycott?.product!==product||s.network.boycott.until<=s.month) withholdSupply(s,product)
  s.network.boycott={until:s.month+3,id:p.id,product}
  rivalNews(s,p,'boycott',0,0,product)
  announce(s,siteFor(p).name+' · '+boycottHeadline(s.network.boycott),'warning',null)
  changeTrust(p,-2)
  delete r.deal
}

// A takeover can break the cartel mid-month. Release exactly what it held back, never purchases.
function withdrawDemand(s,r) {
  const d=r.deal
  if(d?.kind!=='pressure') return
  if(d.withheld) s.available[d.product]+=d.withheld
  delete r.deal
}

function disband(s,p) {
  const r=p.rival
  if(!r?.ally) return
  const partner=plantAt(s,r.ally.id)
  if(partner.rival?.ally?.id===p.id) {
    delete partner.rival.ally
    withdrawDemand(s,partner.rival)
  }
  withdrawDemand(s,r)
  delete r.ally
}

function takeGroup(s,p,amount) {
  if(s.network.approach?.buyer===p.id) delete s.network.approach
  const r=p.rival
  if(r) {
    // Loan receivables become internal balances at control. A takeover never creates free cash.
    if(r.loan) s.assetValue+=r.loan.amount
    disband(s,p)
    delete r.audit
    delete r.loan
    delete r.deal
    delete r.accord
    delete r.source
    delete r.tourUntil
    delete r.intelUntil
    delete r.insight
    delete r.liquidation
    if(!r.incident) p.open=true
  }
  if(p.parent) {
    rivalAccount(plantAt(s,p.parent)).cash+=amount
    delete p.parent
    if(p.founder) s.network.land[p.id].owner=0
  }
  for(const other of allPlants(s)) if(other.parent===p.id&&!other.owned) {
    s.assetValue+=stakeValue(other,holding(other))
    other.offer=null
    other.counter=0
    other.owned=true
    delete other.firstDecision
    delete other.firstOperation
    other.shares=100
    other.bought=s.month
    other.net=other.produced=0
    other.opening=plantInventory(other)
    s.assetValue-=other.opening
    takeGroup(s,other,0)
  }
  if(s.network.boycott?.id===p.id) delete s.network.boycott
  markAcquisition(s,p)
  rivalNews(s,p,'buy',0,amount)
}

function rivalIncident(s,p,kind) {
  const r=rivalAccount(p)
  if(p.owned||!p.open||r.incident) return
  const cost=Math.ceil(siteFor(p).base*({fire:.23,accident:.055,water:.09,sabotage:.04}[kind]))
  r.cash-=cost
  if(kind==='accident') r.violation=s.month+5
  r.rumor=s.month+5
  r.incident={kind,until:s.month+(kind==='fire'?3:kind==='sabotage'?2:1)}
  p.open=false
  rivalNews(s,p,kind,0,cost)
}

// Allegations are checked against real findings. A false report can backfire.
function smear(s,p,kind) {
  const r=rivalAccount(p)
  if(kind==='charge') {
    const fault=localOffices.find(key=>problems(s)[key])
    if(fault) {
      changeFavor(s,-7)
      if(!s.checks.some(c=>c.authority===fault)) s.checks.push({authority:fault,due:s.month+mayorMood(s).deadline})
    } else {
      kind='cleared'
      changeFavor(s,2)
    }
  } else if(kind==='bribe') {
    if(r.cash<50) return
    r.cash-=50
    if((p.id+s.month)%3===0) {
      r.cash-=200
      kind='caught'
      changeFavor(s,3)
    } else {
      r.influence=s.month+9
      r.rumor=s.month+3
      changeFavor(s,-4)
    }
  } else changeReputation(s,-2)
  rivalNews(s,p,kind)
}

function rescueCall(s,p) {
  const r=rivalAccount(p)
  if(!p.open||r.deal||p.offer||r.grace>s.month||p.parent||r.incident) return
  r.deal={kind:'help',until:s.month+rescueMonths}
  rivalNews(s,p,'help',0,rivalTerms(s,p).need)
}

function closeRival(s,p) {
  const r=p.rival
  if(!p.open) return
  p.open=false
  p.ask=Math.max(1,Math.round(p.ask*.65))
  r.liquidation=s.month+3
  delete r.accord
  rivalNews(s,p,'shut')
}

// No interest or credit line is ever posted to the player's ledger on behalf of a competitor.
function settleRival(s,p) {
  if(p.owned&&!p.rival?.incident) return
  const r=rivalAccount(p),base=siteFor(p).base
  if(r.incident?.until<=s.month) {
    delete r.incident
    p.open=true
  }
  if(p.owned) return
  r.age++
  const due=Math.ceil(r.debt*(s.baseRate+3)/1200)
  const profit=p.profit??0
  const net=p.open||r.incident?Math.round(profit-Math.max(0,profit)*.5-due):0
  r.cash=Math.min(2*base,r.cash+net)
  if(p.parent) {
    const parent=plantAt(s,p.parent)
    const transfer=Math.round(Math.max(0,net)*.6)
    rivalAccount(parent).cash+=transfer
    r.cash-=transfer
    if(r.cash<0&&parent.rival.cash> -r.cash) {
      parent.rival.cash+=r.cash
      r.cash=0
    }
  }
  if(r.loan?.due<=s.month) {
    const repayment=Math.ceil(r.loan.amount*1.08)
    if(r.cash>=repayment) {
      r.cash-=repayment
      book(s,repayment,'Kreditrückzahlung · '+siteFor(p).name,'capital',plantPoint(p.id))
    } else rivalNews(s,p,'default',0,r.loan.amount)
    delete r.loan
  }
  if(r.debt&&r.cash>base*.2) {
    const payment=Math.min(r.debt,Math.ceil(base*.03))
    r.cash-=payment
    r.debt-=payment
  }
  r.losses=net<0?r.losses+1:0
  if(r.deal?.until<=s.month) {
    if(r.deal.kind==='pressure') startBoycott(s,p)
    else {
      delete r.deal
      r.grace=s.month+12
      if(r.cash<0) closeRival(s,p)
    }
  }
  if(r.ally?.until<=s.month) disband(s,p)
  if(r.accord?.until<=s.month) delete r.accord
  if(r.accord&&r.accord.product!==null) {
    const roll=random(rivalStream(s))
    if(roll<.035) {
      const fine=Math.max(50,Math.round(p.ask*.025))
      book(s,-fine,'Kartellstrafe','fine',plantPoint(p.id))
      changeFavor(s,-12)
      recordScandal(s,10)
      rivalNews(s,p,'bust',0,fine)
      delete r.accord
    } else if(roll<.035+.008*directorProfile(p).guile) {
      rivalNews(s,p,'break')
      if(directorProfile(p).guile>=3) smear(s,p,'charge')
      delete r.accord
      changeTrust(p,-2)
    }
  }
  if(!p.parent&&(r.cash<0||r.losses>=4)&&!r.deal) rescueCall(s,p)
}

// A sighting is a lead. The mayor's inspector must still find a violation.
function rivalRisk(s) {return Math.min(80,35+(s.visits?.scandals||0)*8)}
function influenceRival(s,p,kind) {
  if(s.lost||!p||p.owned) return false
  const r=rivalAccount(p)
  if(kind==='report') {
    const {demand,due,blocked}=rivalReport(s,p)
    if(blocked) return false
    if(demand) {
      book(s,-boycottFee,'Stadtprüfung · '+siteFor(p).name,'expense',plantPoint(p.id))
      demand.withheld=withholdSupply(s,demand.product)
    }
    s.network.reportAfter=s.month+3
    r.audit={due,tip:r.rumor>s.month}
    announce(s,siteFor(p).name+' · Prüfung · '+dateAt(r.audit.due),'info','mayor','rival-audit')
    changeTrust(p,-2)
    return true
  }
  const cost=kind==='gift'?12:kind==='bribe'?50:0
  if(!cost||s.money<cost||r.contact>s.month) return false
  r.contact=s.month+3
  book(s,-cost,(kind==='gift'?'Pralinen':'Umschlag')+' · '+siteFor(p).name,'capital',plantPoint(p.id))
  if(kind==='bribe') {
    if(random(rivalStream(s))*100<rivalRisk(s)) {
      book(s,-150,'Geldstrafe · '+siteFor(p).name,'fine',plantPoint(p.id))
      recordScandal(s,10)
      changeFavor(s,-12)
      changeTrust(p,-4)
      rivalNews(s,p,'exposed',0,150)
      announce(s,siteFor(p).name+' · Bestechung aufgeflogen · '+mark(-150),'warning','paper','rival-gift')
      return true
    }
    r.bought=s.month+6
  }
  changeTrust(p,kind==='gift'?2:5)
  return true
}
function inspectRival(s,p) {
  const r=p.rival
  if(!r?.audit||r.audit.due>s.month) return
  const fault=rivalViolation(s,p)
  if(fault) {
    disband(s,p)
    const fine=Math.max(60,Math.ceil(p.ask*.04))
    r.cash-=fine
    delete r.influence
    delete r.bribery
    delete r.violation
    changeFavor(s,5)
    rivalNews(s,p,'audit',0,fine)
  } else {
    changeFavor(s,r.audit.tip?-1:-5)
    rivalNews(s,p,'falseTip')
  }
  announce(s,siteFor(p).name+' · '+(fault?'Verstoß bestätigt':'Verdacht unbegründet'),fault?'success':'warning','paper','rival-audit')
  delete r.audit
}

function companyTrip(s,from,to,kind) {
  if(s.network.meeting||!from||!to||from===to||from.owned||to.owned||!from.open||
     !sites[from.id]||!sites[to.id]||from.parent||to.parent) return false
  const car=directorCars.indexOf(plantStatus(s,from).car)
  s.network.meeting={from:from.id,to:to.id,kind,car,departure:s.month,type:0,leg:0,offset:0,wait:1,returning:false,queued:true}
  return true
}
function finishTalks(s,t) {
  const p=plantAt(s,t.from),q=plantAt(s,t.to)
  if(p.owned||q.owned||p.parent||q.parent||!p.open||q.offer||q.rival?.incident) return
  const r=rivalAccount(p),other=rivalAccount(q)
  if(t.kind==='merger') {
    const cost=Math.ceil(q.ask*.68)+Math.max(0,-other.cash)
    if(r.cash<cost||!other.deal&&q.open||other.deal?.kind==='pressure') return
    r.cash-=cost
    other.cash=Math.max(other.cash,0)+Math.ceil(q.ask*.08)
    other.losses=0
    disband(s,q)
    q.parent=p.id
    q.open=true
    delete other.liquidation
    delete other.deal
    delete other.accord
    for(const child of allPlants(s)) if(child.parent===q.id) child.parent=p.id
    for(const title of Object.values(s.network.land||{})) if(title.owner===q.id) title.owner=p.id
    rivalNews(s,p,'merger',q.id,cost)
  } else {
    if(!q.open||activeAccord(s,p)||activeAccord(s,q)||r.deal||other.deal) return
    r.ally={id:q.id,until:s.month+9}
    other.ally={id:p.id,until:s.month+9}
    r.rumor=other.rumor=s.month+6
    rivalNews(s,p,'alliance',q.id)
    const pressure=s.network.boycott?.until>s.month||s.network.plants.some(peer=>peer.rival?.deal?.kind==='pressure')
    if(!pressure&&r.trust<=0&&s.month>12&&directorProfile(p).guile>=3) {
      const amount=Math.max(10,Math.min(150,Math.ceil(s.money*.04)))
      r.deal={kind:'pressure',until:s.month+2,amount,product:s.product}
      rivalNews(s,p,'squeeze',q.id,amount,s.product)
      announce(s,siteFor(p).name+' · '+boycottHeadline(r.deal),'warning',null)
    }
  }
}

function planTalks(s,peers,rng) {
  if(s.network.meeting||peers.length<2) return
  const target=peers.find(p=>!p.offer&&!p.rival.incident&&(!p.open?p.rival.liquidation<=s.month:
    p.rival.deal?.kind==='help'&&(p.rival.deal.declined||p.rival.cash>=0&&p.rival.deal.until<=s.month+1)))
  if(target) {
    const buyer=peers.filter(p=>p!==target&&p.open&&!p.rival.deal&&!activeAccord(s,p)&&
      p.rival.cash>=target.ask*.68+Math.max(0,-target.rival.cash))
      .sort((a,b)=>directorProfile(b).risk-directorProfile(a).risk||b.rival.cash-a.rival.cash)[0]
    if(buyer&&companyTrip(s,buyer,target,'merger')) return
  }
  if(s.month%4) return
  const free=peers.filter(p=>p.open&&!p.rival.deal&&!activeAccord(s,p)&&!(p.rival.ally?.until>s.month))
  if(free.length<2) return
  const first=free.splice(Math.floor(random(rng)*free.length),1)[0]
  companyTrip(s,first,free[Math.floor(random(rng)*free.length)],'alliance')
}

// Rank known processes by return per invested Mark, expected sales and competition.
function rivalProject(s,p,lot) {
  const r=p.rival
  let best=null,score=0
  for(const id of r.known) {
    if(excludesRivals(s,id)||products[id].sector==='sea') continue
    const site=branchSpec(lot.id,id)
    const supply=allPlants(s).reduce((n,q)=>n+(siteFor(q).product===id&&q.open?q.output:0),0)
    const units=Math.min(site.lot,demandFor(s,id)-supply)
    const margin=s.prices[id]-s.materials[id]-plantUnitFee(id)
    const value=(units*margin-site.fee)/(site.base*(1+supply/Math.max(1,site.lot)))
    if(value>score&&units>0&&r.cash+creditRoom(p)>=site.base+lot.price+120) {
      score=value
      best=id
    }
  }
  return best
}
function creditRoom(p) {
  return Math.max(0,Math.floor(siteFor(p).base*directorProfile(p).risk*.27)-p.rival.debt)
}
function investRival(p,cost) {
  const r=p.rival
  if(r.cash+creditRoom(p)<cost) return false
  r.debt+=Math.max(0,cost-r.cash)
  r.cash=Math.max(0,r.cash-cost)
  return true
}
function developRival(s,p) {
  const r=p.rival,profile=directorProfile(p)

  // Public designs in the firm's own industries no longer require a research budget.
  for(const id of profile.fields) {
    if(!standardTechnology(s,productTech(id))||excludesRivals(s,id)) continue
    if(!r.known.includes(id)) r.known.push(id)
    if(r.study?.product===id) delete r.study
  }
  if(!p.open||r.deal||r.cash<20||r.age<6) return
  if(r.study) {
    if(r.study.until<=s.month&&!excludesRivals(s,r.study.product)) {
      r.known.push(r.study.product)
      delete r.study
    }
  } else if(s.network.approach?.buyer!==p.id||s.network.approach.kind!=='copy') {
    const id=profile.fields.findLast(i=>research[i][1]<=year(s)&&!r.known.includes(i)&&!excludesRivals(s,i))
    if(id!==undefined) {
      const cost=Math.ceil(research[id][2]*.08)
      if(r.cash>cost+30) {
        r.cash-=cost
        r.study={product:id,until:s.month+Math.max(2,research[id][3]-profile.risk)}
      }
    }
  }
}
function planExpansion(s) {
  const n=s.network
  if(n.auction||s.month<18||n.nextEstate>s.month||s.demand<.88&&s.month-(n.lastChange||0)<27) return
  const viable=activeLots(s).filter(lot=>!n.land?.[lot.id])

  // Keep the remote plots available for the player's first independent factory.
  for(const lot of viable) {
    const bidders=landBidders(s,lot).filter(b=>{
      const p=plantAt(s,b.id)
      return p.rival?.age>=12&&!p.parent&&!p.rival.deal&&rivalProject(s,p,lot)!=null
    })
    if(!bidders.length) continue
    const leader=bidders[0]
    leader.bid=lot.price
    n.auction={id:lot.id,bidders,initiated:true}
    setLandBid(s,n.auction,leader.id,lot.price)
    n.nextEstate=s.month+29
    announce(s,lot.town+' · Bieterrennen · '+siteAt(s,leader.id).name,'info','land','auction')
    return
  }
}
function developLand(s) {
  for(const [key,title] of Object.entries(s.network.land||{})) {
    const id=Number(key)
    if(!title.owner||siteOwned(s,title.owner)||title.plan||plantAt(s,id)) continue
    const p=plantAt(s,title.owner)
    if(!p.open||!p.rival||p.rival.deal||p.parent) continue
    const product=rivalProject(s,p,addresses[id])
    if(product==null||!investRival(p,branchSpec(id,product).base)) continue
    title.plan={product,start:s.time,opening:s.month+3,founder:p.id}
    rivalNews(s,p,'build',id,0,product)
  }
}

// After two quiet years, invite viable projects. Never build or borrow on the player's behalf.
function regionalInvestment(s) {
  const n=s.network,quiet=s.month-(n.lastChange||0)
  if(quiet<24&&s.month!==18) return
  const pending=Object.values(n.land||{}).some(t=>t.plan?.founder)
  if(!pending) planExpansion(s)
  if(quiet<30&&(n.auction||pending)) return
  const firms=allPlants(s).filter(p=>!p.owned&&p.open&&!p.offer&&!p.rival?.deal&&p.rival?.age>=12)
  const utilization=quiet<30 ? .85 : .45
  const profitable=firms.filter(p=>p.profit>0&&p.level<3&&p.output>=siteFor(p).lot*p.level*utilization&&
    p.rival.cash+creditRoom(p)>=siteFor(p).base*p.level)
  const best=profitable.sort((a,b)=>plantYield(s,b)-plantYield(s,a))[0]
  if(best) {
    investRival(best,siteFor(best).base*best.level)
    best.level++
    startAssembly(s,best,16)
    rivalNews(s,best,'hall')
    return
  }
  if(quiet<29) return

  // A profitable old firm may finance its independence again. Minority shareholders keep their stake.
  const spinoff=firms.find(p=>p.parent&&!p.founder&&p.profit>0&&p.rival.cash+creditRoom(p)>=remainingPrice(p)*.65)
  if(spinoff) {
    const parent=plantAt(s,spinoff.parent),price=Math.ceil(remainingPrice(spinoff)*.65)
    if(!investRival(spinoff,price)) return
    parent.rival.cash+=price
    delete spinoff.parent
    rivalNews(s,spinoff,'split',parent.id,price)
  }
}

// Independent randomness keeps hiring, sales quotes and disasters in existing saves reproducible.
function rivalStream(s) {return s.network.competition??={seed:318075}}
function rivalMonth(s) {
  const n=s.network,rng=rivalStream(s)
  if(n.boycott?.until<=s.month) delete n.boycott
  const peers=n.plants.filter(p=>!p.owned&&!p.parent)
  for(const p of allPlants(s)) {
    settleRival(s,p)
    inspectRival(s,p)
  }
  approachMonth(s,peers)
  for(const p of peers) developRival(s,p)
  developLand(s)
  regionalInvestment(s)
  if(s.month<6||!peers.length) return
  const open=peers.filter(p=>p.open&&!p.rival.deal)
  if(open.length&&random(rng)<.115) {
    const p=open[Math.floor(random(rng)*open.length)]
    rivalIncident(s,p,['fire','accident','water'][Math.floor(random(rng)*3)])
  }
  if(s.month%5===0) {
    const hostile=open.filter(p=>hostileBuyer(s,p))
    if(hostile.length) {
      const p=hostile[Math.floor(random(rng)*hostile.length)]
      // Give a young business time to learn the ropes before the first hostile inspection.
      const tactic=['charge','bribe','gossip'][Math.floor(random(rng)*3)]
      smear(s,p,s.month<12?'gossip':tactic)
    }
  }
  planTalks(s,peers,rng)
}

// Older saves have none of these records. Validate references before resuming any trip or agreement.
function validateCompetition(s,fail) {
  // Retire the old catch-all card. The journal and newspaper keep their historical entries.
  dismissNotice(s,'rival-help')

  const n=s.network,t=n.meeting
  const natural=x=>Number.isSafeInteger(x)&&x>=0
  const peer=id=>natural(id)&&id>0&&id<=n.plants.length
  const product=id=>natural(id)&&!!products[id]
  const a=n.approach
  if(n.nextApproach!==undefined&&(!natural(n.nextApproach)||n.nextApproach>s.month+14)) fail()
  if(a!==undefined) {
    if(!a||!peer(a.buyer)||!plantAt(s,a.buyer).rival||!natural(a.serial)||!Object.hasOwn(leakLabels,a.kind)||
       !natural(a.due)||a.due>s.month+2||a.due<=s.month||n.nextApproach!==a.due+12) fail()
    if(a.kind==='copy' ? !product(a.product)||!s.skills.includes(a.product)||!a.product : a.product!==null) fail()
  }
  if(s.incident?.kind==='Sabotage'&&(s.incident.cost!==48||!natural(s.incident.until))) fail()
  if(n.dossiers!==undefined&&(!Array.isArray(n.dossiers)||!n.dossiers.every(product)||
     new Set(n.dossiers).size!==n.dossiers.length)) fail()
  for(const key of ['reportAfter','lastChange','nextEstate']) if(n[key]!==undefined&&!natural(n[key])) fail()
  if(n.competition!==undefined&&!natural(n.competition?.seed)) fail()
  if(n.boycott!==undefined&&(!n.boycott||!plantAt(s,n.boycott.id)||!product(n.boycott.product)||!natural(n.boycott.until))) fail()
  if(n.meeting!==undefined&&(!t||!peer(t.from)||!peer(t.to)||t.from===t.to||!['merger','alliance'].includes(t.kind)||
     t.type!==0||t.departure!==undefined&&!natural(t.departure)||
     !natural(t.car)||!directorCars[t.car]||typeof t.returning!=='boolean'||!natural(t.leg)||
     t.leg>=itinerary(t.from,t.to,t.from).length-1||!Number.isFinite(t.offset)||t.offset<0||t.offset>tripPose(t).length||
     !Number.isFinite(t.wait)||t.queued!==undefined&&typeof t.queued!=='boolean')) fail()
  for(const p of allPlants(s)) {
    if(sites[p.id]&&p.founder!==undefined) fail()
    if(p.parent!==undefined&&(!peer(p.parent)||p.parent===p.id||p.owned||plantAt(s,p.parent).parent||siteOwned(s,p.parent))) fail()
    const r=p.rival
    if(r===undefined) continue
    const fields=directorProfile(p)?.fields
    const available=id=>fields.includes(id)||id>0&&s.skills.includes(id)&&products[id]?.sector!=='sea'
    if(!r||!fields||!Number.isFinite(r.cash)||![r.age,r.debt,r.losses].every(natural)||
       !Number.isInteger(r.trust)||Math.abs(r.trust)>10||!Array.isArray(r.known)||r.known.length>products.length||
       !r.known.every(available)||new Set(r.known).size!==r.known.length) fail()
    for(const key of ['contact','influence','violation','rumor','grace','bought','liquidation','intelUntil','quietUntil','insight','bribery']) {
      if(r[key]!==undefined&&!natural(r[key])) fail()
    }
    if(r.tourUntil!==undefined&&(!natural(r.tourUntil)||r.tourUntil>s.month+tourMonths||p.owned)) fail()
    if(r.source!==undefined&&(!natural(r.source?.slot)||r.source.slot>=50||!natural(r.source.until)||p.owned)) fail()
    if(r.study?.copied!==undefined&&(r.study.copied!==true||!s.skills.includes(r.study.product))) fail()
    for(const key of ['incident','study','ally','deal','accord']) if(r[key]!==undefined&&!natural(r[key]?.until)) fail()
    if(r.incident&&!['fire','accident','water','sabotage'].includes(r.incident.kind)||r.study&&!available(r.study.product)||
       r.ally&&(!peer(r.ally.id)||r.ally.id===p.id)||r.accord&&r.accord.product!==null&&r.accord.product!==siteFor(p).product||
       r.audit!==undefined&&(!natural(r.audit?.due)||typeof r.audit.tip!=='boolean')||
       r.loan!==undefined&&(!natural(r.loan?.due)||!natural(r.loan.amount))) fail()
    const d=r.deal
    if(d&&(p.owned||!['help','pressure'].includes(d.kind)||d.kind==='pressure'&&(!natural(d.amount)||!product(d.product))||
       d.withheld!==undefined&&(d.kind!=='pressure'||!natural(d.withheld)||boycottAudit(s,p)>=d.until)||
       d.counter!==undefined&&![.85,.95].includes(d.counter))) fail()
  }
  for(const issue of [...s.news,{industry:n.industryNews}]) if(issue.industry!==undefined) {
    if(!Array.isArray(issue.industry)) fail()
    for(const item of issue.industry) if(!item||!Object.hasOwn(rivalStories,item.kind)||!natural(item.id)||!plantAt(s,item.id)||
       !natural(item.target)||!addresses[item.target]||!Number.isFinite(item.amount)||item.product!==null&&!product(item.product)) fail()
  }
}
