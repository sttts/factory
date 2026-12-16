'use strict'

// A first belongs to the event that caused it. Older books can prove a milestone without
// preserving its first date. Never invent a date or replay the celebration in that case.
const careerTitles={
  buying:'Dreimal selbst eingekauft',quarter:'Kein Zufallstreffer',reserve:'Für schlechte Zeiten',loyal:'Die bestellen ja schon wieder!',
  punctual:'Pünktlich wie die Bundesbahn',stable:'Der Laden läuft',employer:'Ein guter Arbeitgeber',
  gain:'Mehr aus weniger',capital:'Die erste Tausend',car:'Der Chef fährt jetzt selbst',
  parallel:'Zweite Fertigung',third:'Dritte Fertigung',invention:'Eigene Forschung',retrofit:'Erste Aufrüstung',
  link:'Werke verbinden',series:'Erste neue Serie',branch:'Erstes Zweigwerk',estate:'Anwesen',
  regular:'Erster Stammkunde',profit:'Erster Gewinnmonat',brand:'Erste Eigenmarke',
  automatic:'Automatische Verpackung',duo:'Zwei Produkte gleichzeitig',lead:'Marktführer',stake:'Erste Minderheitsbeteiligung',
  control:'Erste Mehrheit',director:'Erste Werksleitung',magnate:'Industriemagnat'
}
function careerDone(s,key) {
  return !!s.achievements?.[key]||!!s.earlierFirsts?.includes(key)
}

// Each window ends with the most recently closed month. Missing records in older books
// cannot turn a single payment into three months of proven cash flow.
function tradingWindow(s,n,field) {
  let total=0
  for(let i=0;i<n;i++) {
    const entry=s.history?.[i]
    if(entry?.month!==s.month-i-1||!Number.isFinite(entry[field])||entry.incomplete&&field!=='satisfaction') return
    total+=entry[field]
  }
  return bankAmount(total)
}
function operatingQuarter(s) {
  return tradingWindow(s,3,'operating')
}
function operatingReserve(s) {
  return cashNeededUntil(s,s.month+3,purchaseBudget(s).committed)
}
function provenPair(s) {
  return s.mainMargins?.[0]>0&&s.lines.some(l=>l.done&&l.paidMargin>0)
}

// Only a settled sale can prove a side line. A removed line cannot pass its record on.
function paidSideLot(s,id,margin) {
  if(margin===undefined) return
  const line=s.lines.find(l=>l.id===id)
  if(line) line.paidMargin=margin
}

// A completed lot at the main works and real output at separate packing tables count once each.
// A product change, a relief table and a pair of machines under construction add no capacity.
function productiveLines(s) {
  const main=s.lastBill&&!s.presses.some(p=>p.removed)
  return Number(!!main)+s.lines.filter(l=>l.done>0).length
}
function lineGoalMet(s,key) {
  return key==='parallel'&&productiveLines(s)>=2||key==='third'&&productiveLines(s)>=3
}

// Older companies have no permanent lab receipt. Before public release only in-house work can prove a discovery.
function researchEvidence(s) {
  if(s.firstResearch!=null||s.completedResearch!=null) return s.firstResearch??s.completedResearch
  const product=s.skills.find(id=>id!==0&&id!==s.foundingProduct&&!standardTechnology(s,productTech(id)))
  return product!==undefined?productTech(product):s.network.upgrades.find(id=>!standardTechnology(s,id))
}

// The ambition belongs to the company's book. Never persist a translated title, quote or window.
function knownAmbition(key) {
  return typeof key==='string'&&Object.hasOwn(careerTitles,key)&&key!=='magnate'
}
function chooseAmbition(s,key,product=s.product) {
  if(key!=='auto'&&!knownAmbition(key)) return
  delete s.ambitionAt
  if(key==='auto') delete s.ambition
  else {
    s.ambition=key

    // A different product or a downturn must not move a goal the player deliberately picked.
    if(key==='estate') s.ambitionAt=estateThresholds[estateStage(s)]
    if(key==='lead') s.ambitionAt=product
  }
}
function careerFirst(s,key,facts={}) {
  // A later takeover or appointment can complete a new choice without earning a second certificate.
  if(s.ambition===key&&(key!=='lead'||s.ambitionAt===facts.product)) chooseAmbition(s,'auto')
  if(careerDone(s,key)) return
  const event=noteAchievement(s,key,{customer:'',...facts})
  if(!event||['regular','stake','control','invention','retrofit','gain','branch'].includes(key)) return
  const subject=key==='duo'?event.packs.map(p=>products[p.product].name).join(' · '):
    event.amount!=null?unitMark(event.amount):key==='magnate'?event.qty+' / '+magnateGoal:
    event.works||event.customer||products[event.product].name
  celebrate(s,careerTitles[key]+' · '+subject,'career','career:'+key,event.month)
}

// Liquidity is independent of past profit. Test only after all bills due today have cleared.
function checkReserve(s) {
  if(careerDone(s,'reserve')||s.lost) return
  const required=operatingReserve(s)
  if(s.money>=required) careerFirst(s,'reserve',{amount:s.money,required})
}

// The monthly report is denominated in booked receipts and expenses. A draw, share issue
// or change in stock value can move the balance without improving the operating result.
function careerProfit(s,entry,m) {
  if(m.incomplete) entry.incomplete=true
  if(!entry.incomplete&&Math.round(entry.profit*100)>0) careerFirst(s,'profit',{month:entry.month,
    amount:entry.profit,income:m.income,expenses:m.expenses,qty:entry.units})

  // The financial desk dates payments on the first of the new month. Use its operating
  // ledger for cash and keep the plant's own six-month profit comparison separate.
  const from=entry.month*MONTH
  if(s.cashBook?.since<=from) entry.operating=cashTotals(s,{from,end:from+MONTH}).operating/100
  entry.satisfaction=s.workers.reduce((sum,w)=>sum+workerMood(s,w),0)/s.workers.length
  const quarter=operatingQuarter(s),half=tradingWindow(s,6,'profit')
  const mood=tradingWindow(s,3,'satisfaction')
  if(quarter>0) careerFirst(s,'quarter',{month:entry.month,amount:quarter})
  if(half>0) careerFirst(s,'stable',{month:entry.month,amount:half})
  if(mood>=240) careerFirst(s,'employer',{month:entry.month,percent:Math.round(mood/3)})
}

// Record the actual printer's mark when a unit leaves the bench, not when a design
// becomes available. Already wrapped goods keep their label through a company rename.
function setHouseMark(s,product) {
  if(s.lost||!s.skills.includes(product)||!products[product]) return
  s.houseMark={product,month:s.month,companyName:s.identity?.companyName||'FACTORY AG'}
}
function packingMachine(s) {
  if(hasTech(s,16)) return 'Robotik'
  if(deviceActive(s,'conveyor')) return 'Förderband'
}

// A queued order can be much older than its production run. The founding job only has a signing date.
function duoWitness(s,lot,worker) {
  if(!lot?.qty||lot.internal||!worker&&!lot.duoPack) return
  const main=lot===s.job
  const customer=main?lot.name:lot.customer,price=main?lot.price:lot.rate
  if(!customer||!(price>0)||(main?lot.product!==s.product:!lot.id)) return
  const line=main?0:lot.id,started=main?lot.started??lot.since:lot.since
  const p=worker?{line,started,product:lot.product,time:s.time,serial:worker.serial,name:worker.name}:lot.duoPack
  if(!validDuoPack(p,s.time)||p.started!==started||p.line!==line||p.product!==lot.product) return

  // The main counter advances just after this hook. Count a final pack only during this tick.
  const made=packedOnLine(s,lot)+(main&&worker?1:0)
  if(made>0&&(made<lot.qty||made===lot.qty&&p.time===s.time)) return p
}
function duoProgress(s) {
  if(careerDone(s,'duo')) return 2
  return duoWitness(s,s.job)||s.lines.some(l=>duoWitness(s,l))?1:0
}
function noteDuoPack(s,lot,worker) {
  if(careerDone(s,'duo')||!worker||lot!==s.job&&!s.lines.includes(lot)) return
  const pack=duoWitness(s,lot,worker)
  if(!pack) return
  lot.duoPack=pack
  if(!s.lines.length) return

  // The earlier pack must fall within both runs, including when two side lines work without the main one.
  const runs=[s.job,...s.lines]
  for(const other of runs) {
    if(!other||other.product===pack.product) continue
    const first=duoWitness(s,other)
    if(!first||first.line===pack.line||first.time<pack.started) continue
    careerFirst(s,'duo',{product:first.product,packs:[first,pack]})
    for(const run of runs) if(run) delete run.duoPack
    break
  }
}
const automaticLot=12
function careerPack(s,lot,worker) {
  if(s.design||s.trial||s.lost) return
  noteDuoPack(s,lot,worker)
  if(!lot.internal&&s.houseMark?.product===lot.product) {
    lot.imprint??={...s.houseMark,modelKey:lot.modelKey||modelFor(s,lot.product),qty:0,
      name:worker?.name,serial:worker?.serial}
    lot.imprint.qty++
  }

  // Do not advance to the next line until the packer has handled a real item.
  if(s.lines.length) for(const key of ['parallel','third']) {
    if((!careerDone(s,key)||s.ambition===key)&&lineGoalMet(s,key)) careerFirst(s,key,{product:lot.product})
  }

  // The installed conveyor and robotics affect the main packing rate only.
  if(lot!==s.job||careerDone(s,'automatic')) return
  const machine=packingMachine(s)
  if(!machine) {
    delete lot.autoPacks
    return
  }
  lot.autoPacks=(lot.autoPacks||0)+1
  if(lot.autoPacks===automaticLot) careerFirst(s,'automatic',{machine,qty:lot.autoPacks,
    name:worker?.name,serial:worker?.serial,modelKey:lot.modelKey})
}
function careerSale(s,lot,amount) {
  if(!lot.imprint) return
  const {companyName,modelKey,product,qty,month,name,serial}=lot.imprint
  careerFirst(s,'brand',{companyName,modelKey,product,qty,labelled:month,name,serial,
    customer:lot.customer||lot.name,line:lot.line||0,amount,shipment:lot.qty})
}

// Local rivals keep their identities even after a takeover. Outside sales are a single
// estimate. Compare against the whole estimate, never a speculative division into firms.
function marketRace(s,product,report=marketShare(s,product)) {
  const sources=new Map()
  for(const entry of s.volumes||[]) {
    for(const [id,n] of Object.entries(entry.sources?.[product]||{})) sources.set(id,(sources.get(id)||0)+n)
  }
  let rival='Auswärtige Anbieter',units=report.outside,unknown=report.local
  for(const [id,qty] of sources) {
    unknown-=qty
    const p=plantAt(s,+id)
    if(qty>units) {
      rival=p?siteFor(p).name:'Andere Werke am Ort'
      units=qty
    }
  }
  if(unknown>units) {rival='Andere Werke am Ort';units=unknown}
  const gap=report.own-units
  return {product,rival,units,gap,lead:gap>0,from:s.volumes?.at(-1)?.month??s.month,
    through:s.volumes?.[0]?.month??s.month,qty:report.own,total:report.total,percent:report.percent}
}
function checkLead(s,product,site=0) {
  if(careerDone(s,'lead')&&!(s.ambition==='lead'&&s.ambitionAt===product)) return
  const race=marketRace(s,product)
  if(race.lead) careerFirst(s,'lead',{...race,site})
}
function checkRollingLead(s) {
  if(s.ambition==='lead') checkLead(s,s.ambitionAt)
  if(careerDone(s,'lead')) return
  for(const m of s.volumes) for(const row of [m.main,m.branches]) {
    for(const id of Object.keys(row)) {
      checkLead(s,+id)
      if(careerDone(s,'lead')) return
    }
  }
}

// The same owner can buy a minority, cross 51%, take over directly or acquire subsidiaries.
function careerSite(p) {
  const site=siteFor(p)
  return {site:p.id,works:site.name,product:site.product??site.material,raw:site.product===undefined,
    name:site.owner,shares:holding(p)}
}
function careerDeal(s,p,before,amount) {
  if(before>=51) return
  const facts={...careerSite(p),before,amount,cash:s.money}
  careerFirst(s,p.owned?'control':'stake',facts)
  if(p.owned) checkMagnate(s)
}
function checkMagnate(s) {
  const qty=controlledPlants(s)
  if(qty>=magnateGoal) careerFirst(s,'magnate',{qty})
}

// An appointment is reversible. Keep the first action only if an actual transaction
// took place under that director. A salary charge alone is not a useful result.
function directorResult(s,p,action,qty,amount) {
  if(!p.director||!p.owned||!qty||s.trial||s.design||s.lost) return

  // The group comparison resets on reacquisition. The site's original receipt stays dated.
  const entry=s.routines?.takeover
  if(entry?.id===p.id&&!entry.first) {
    const role=action==='express'?'dispatch':action==='sell'?'sales':'production'
    entry.first={action:role,qty,month:s.month}
  }
  p.firstDecision??={month:s.month,action,qty,amount}
}

function restoreCareer(s,fail) {
  const month=m=>Number.isSafeInteger(m)&&m>=0&&m<=s.month
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const markValid=m=>month(m?.month)&&validName('companyName',m.companyName)&&s.skills.includes(m.product)
  if(s.houseMark!==undefined&&!markValid(s.houseMark)) fail()
  for(const lot of [s.job,...s.lines,...(s.freight||[])]) {
    if(lot?.duoPack!==undefined&&!validDuoPack(lot.duoPack,s.time)) delete lot.duoPack
    const m=lot?.imprint
    if(m!==undefined&&(!markValid(m)||m.product!==lot.product||!natural(m.qty)||!m.qty||m.qty>lot.qty||
       m.modelKey!==undefined&&modelCards.get(m.modelKey)?.product!==m.product)) fail()
  }
  if(s.job?.autoPacks!==undefined&&(!natural(s.job.autoPacks)||s.job.autoPacks>automaticLot)) fail()
  for(const p of allPlants(s)) {
    const item=p.firstDecision
    if(item!==undefined&&(!month(item?.month)||!natural(item.qty)||!Number.isFinite(item.amount)||
      !['express','sell','kit','produce'].includes(item.action))) fail()
  }

  // Older saves have no pin. Ignore an unknown preference without losing the company.
  recordEarlierFirsts(s)
  const key=s.ambition,at=s.ambitionAt
  if(!knownAmbition(key)||key==='estate'&&!estateThresholds.includes(at)||
     key==='lead'&&(!natural(at)||!products[at])||key==='series'&&s.runNotes?.paid||
     lineGoalMet(s,key)||key==='retrofit'&&s.firstRetrofit||key==='invention'&&s.firstResearch!=null||
     !['lead','director','link','control','parallel','third','estate'].includes(key)&&careerDone(s,key)) chooseAmbition(s,'auto')
  if(key!=='estate'&&key!=='lead') delete s.ambitionAt
}

// A checkpoint and its resumed copy need the same undated certificates, including for
// pre-shareholding works. Put them last so later additions preserve byte-stable snapshots.
function recordEarlierFirsts(s) {
  const evidence=researchEvidence(s)
  if(evidence!=null) s.firstResearch=evidence
  const prior=new Set(Array.isArray(s.earlierFirsts)?s.earlierFirsts:[])
  if(evidence!=null) prior.add('invention')
  if(s.firstRetrofit) prior.add('retrofit')
  if(s.runNotes?.paid) prior.add('series')
  if(s.network.routes.length) prior.add('link')
  if(s.network.branches?.some(p=>p.owned)) prior.add('branch')
  if(s.estate?.level) prior.add('estate')
  for(const key of ['parallel','third']) if(lineGoalMet(s,key)) prior.add(key)
  if(s.wealthGoals?.first.car1!=null) prior.add('car')
  if(s.foundingWealth==null&&earnedWealth(s)>=1000) prior.add('capital')
  if(Object.values(s.network.clients).some(c=>c.orders>=4)) prior.add('loyal')
  if(Object.values(s.network.clients).some(c=>c.orders>=2||c.contract)) prior.add('regular')
  if(s.history?.some(m=>!m.incomplete&&Math.round(m.profit*100)>0)) prior.add('profit')

  // Control can change just before month-end. Only a title already awarded is historical.
  if(s.milestones?.includes('Magnat')) prior.add('magnate')
  if(s.network.plants.some(p=>p.owned)) prior.add('control')
  if(allPlants(s).some(p=>p.director)) prior.add('director')
  if(allPlants(s).some(p=>!p.owned&&holding(p))) prior.add('stake')
  if(!s.achievements?.lead&&s.volumes?.some(m=>[m.main,m.branches].some(book=>
    Object.keys(book).some(id=>marketRace(s,+id).lead)))) prior.add('lead')

  // Historic sales and production totals cannot prove that two different lots overlapped.
  const known=Object.keys(careerTitles).filter(key=>key!=='duo'&&prior.has(key)&&!s.achievements?.[key])
  delete s.earlierFirsts
  if(known.length) s.earlierFirsts=known
}
