'use strict'

// A first belongs to the event that caused it. Older books can prove a milestone without
// preserving its first date. Never invent a date or replay the celebration in that case.
const lessonTitles={routines:'Routine automatisieren',modernize:'Maschine modernisieren',cover:'Vertretung sicherstellen',
  doubleOutput:'Produktion verdoppeln',buffer:'Den Packtisch versorgen'}
const careerTitles={
  secondSite:'Zweites Werk sichern',siteDelivery:'Das neue Werk in Gang bringen',siteProfit:'Das zweite Werk trägt sich',
  chain:'Die Lieferkette beherrschen',managedPair:'Den Konzern führen',marketLead:'Marktführer werden',
  buying:'Dreimal selbst eingekauft',quarter:'Positives Geschäftsquartal',reserve:'Für schlechte Zeiten',loyal:'Die bestellen ja schon wieder!',
  punctual:'Pünktlich wie die Bundesbahn',stable:'Der Laden läuft',employer:'Ein guter Arbeitgeber',
  gain:'Mehr aus weniger',capital:'Die erste Tausend',car:'Der Chef fährt jetzt selbst',
  parallel:'Zweite Fertigungslinie',third:'Dritte Fertigungslinie',invention:'Eigene Forschung',retrofit:'Erste Aufrüstung',
  link:'Werke verbinden',series:'Erste neue Serie',branch:'Erstes Zweigwerk',estate:'Anwesen',
  regular:'Erster Stammkunde',profit:'Erster Gewinnmonat',brand:'Erste Eigenmarke',
  automatic:'Automatische Verpackung',duo:'Zwei Produkte gleichzeitig',lead:'Marktführer',stake:'Erste Minderheitsbeteiligung',
  control:'Erste Mehrheit',director:'Erste Werksleitung',magnate:'Factory Tycoon'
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
  return reserveCalendar(s).limit
}
function provenPair(s) {
  return !!paidPair(s,true)
}

// Only a settled sale can prove a side line. A removed line cannot pass its record on.
function paidSideLot(s,id,margin) {
  const line=s.lines.find(l=>l.id===id)
  if(!line) return
  if(margin===undefined) delete line.paidMargin
  else line.paidMargin=margin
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

// A useful link has priority over distance alone. A quoted price only covers the missing shares.
function linkedPlant(s) {
  const options=[]
  for(const p of s.network.plants) {
    if(!p.open||p.owned||p.offer) continue
    const site=siteFor(p),route=groupSupply(s,p)
    const price=stakeValue(p,51-holding(p))
    const local=route?.to===0&&route.material===s.product
    const fit=local?3:route?2:site.product!==undefined&&!s.skills.includes(site.product)?1:0
    options.push({p,site,price,fit})
  }
  return options.sort((a,b)=>Number(a.price>s.money)-Number(b.price>s.money)||b.fit-a.fit||a.price-b.price)[0]
}
// The first useful installation belongs in the budget even while the lab is still closed.
function workshopResearch(s,funds) {
  const project=workshopProject(s)
  if(funds==null||project.phase==='running'||project.phase==='research'&&project.cost<=funds) return project.tech
}

// Extra founding products and the standard tin are known on the first day.
function secondProduct(s) {
  return s.skills.find(id=>id!==0&&id!==s.foundingProduct)
}

const workshopCashTip='Bleibt über drei vollständig bezahlte Folgeaufträge insgesamt Geld übrig? Der Gründungsauftrag zählt nicht.'
const workshopTitles={order:'Folgeauftrag wählen',supply:'Material nachbestellen',care:'Maschine warten'}

// Save identifiers, never the translated headline, current quote or an object reference.
// An automatic suggestion is just as durable as a player pick. Only a manual pin is echoed
// in the legacy ambition field, which is still read by older versions and business advice.
const guideTitles={
  ...workshopTitles,...careerTitles,...lessonTitles,paidCash:'Die Werkstatt trägt sich',layout:'Durchgang verbessern',paidStreak:'Rentabel wirtschaften',choice:'Selbst entscheiden',
  reserve:'Rücklagen bilden',invention:'In die Zukunft investieren',
  series:'Zweites Produkt verkaufen',parallel:'Zweite Linie aufbauen',paidDuo:'Zwei Linien mit Gewinn',
  operated:'Das zweite Werk arbeitet',record:'Ziele & Erinnerungen',delegated:'Einkauf abgeben'
}
const goalUnits={
  paidStreak:'orders',parallel:'lines',reserve:'months',invention:'percent',cover:'people',doubleOutput:'units',capital:'cash',
  siteProfit:'months',marketLead:'months',managedPair:'works',magnate:'works'
}
function knownAmbition(key) {
  return learningGoals.has(key)||key==='record'
}
// The first paid profit counts on either home line, independently of the suggested product.
function differentProduct(s,lot) {
  return lot&&!lot.internal&&products[lot.product]&&lot.product!==(s.foundingProduct??0)
}
function profitableSeries(s,row) {
  return row.site===0&&row.margin>0&&row.proceeds>0&&differentProduct(s,row)
}

// Follow the player's choice through the queue, the gate and the customer's open account.
function seriesWork(s) {
  const other=lot=>differentProduct(s,lot)
  return s.accounts.find(other)||(s.freight||[]).find(other)||(other(s.runout)&&s.runout)||(other(s.job)&&s.job)||
    s.lines.find(l=>l.remaining&&other(l))||s.orderQueue.find(other)
}
function seriesProduct(s) {
  return seriesWork(s)?.product??seriesSuggestion(s)
}
function seriesSuggestion(s) {
  const kept=s.proposals?.find(o=>differentProduct(s,o))
  if(kept) return kept.product

  // Start with a known product which can use the current machines. Avoid recommending
  // a loss on both markets while another design could earn the certificate today.
  const founder=s.foundingProduct??0,preferred=startingIndustries[founder].next
  const known=s.skills.filter(id=>id!==founder&&id!==0)
  const ready=known.filter(id=>!finishBudget(s,id))
  const options=new Set([...ready,...known])
  for(const id of options) {
    if(orderCost(s,marketLot(s,id)).net>0||orderCost(s,automaticOrder(s,id)).net>0) return id
  }
  if(known.length) return known[0]

  // Process research gives the tin works no second design. Open the appropriate lab sheet.
  const running=techProduct(s.research?.id)
  if(running!=null&&running!==founder) return running
  if(founder&&year(s)<researchYear(s,productTech(preferred))) return 0
  return preferred
}

// Prefer the other proven recipe for the new table. Keep a project already under construction.
function secondLineProduct(s) {
  const building=s.lines.find(l=>!l.done)
  if(building) return building.product
  if(!careerDone(s,'series')) return s.product
  const sold=s.achievements?.series?.product
  const candidates=[sold,s.foundingProduct??0,...s.skills]
  return candidates.find(id=>id!==s.product&&s.skills.includes(id)&&
    lineSupports({type:parallelTool(s,id)},id))??s.product
}

function careerFunds(s) {
  const {cash,limit}=reserveStatus(s)
  return bankAmount(cash-limit)
}

// A delivery to the home factory may have completed the supply lesson before this chapter opened.
function profitableDirectors(s) {
  return Math.min(2,managedSites(s).filter(r=>r.managedTotal>0).length)
}
function siteScore(s,key) {
  if(key==='managedPair') return profitableDirectors(s)+' / 2'
  if(key==='siteProfit') {
    const site=siteProgress(s)
    return site?.total!=null?unitMark(site.total):(site?.months.length||0)+' / 3'
  }
  return (careerDone(s,key)?1:0)+' / 1'
}
function groupGoal(s) {
  if(!careerDone(s,'chapter4')&&!careerDone(s,'siteProfit')) {
    if(!careerDone(s,'secondSite')) return {key:'secondSite'}
    return {key:careerDone(s,'siteDelivery')?'siteProfit':'siteDelivery'}
  }
  if(!careerDone(s,'chain')) return {key:'chain'}
  if(!careerDone(s,'marketLead')&&marketLeadProducts(s).length) return {key:'marketLead'}
  if(!careerDone(s,'managedPair')) return {key:'managedPair'}
  return {key:'magnate'}
}

function singlePassage(s) {
  const doors=s.doors
  return !s.gaps?.length&&(doors.size===1&&doors.has(5)||doors.length===1&&doors[0]===5)
}

// Older east-gate plans and custom refits can have both stops on the same side.
function openingCrossing(s) {
  if(s.deliveries||s.job?.source!=='opening'||s.gaps?.length) return false
  const [x]=deliveryPoint(s)
  return cartStops(s).some(([start])=>(start-wallX)*(x-wallX)<0)
}
function foundingPassage(s) {
  return s.talks&&singlePassage(s)&&openingCrossing(s)
}

// Only usable doors count. A comparison can be interrupted when both changes happen together.
function passageCount(s) {
  return Number(openDoorCount(s)>1)+Number(!s.talks)
}
function passageAvailable(s) {
  return !lessonSatisfied(s,'layout')&&openingCrossing(s)&&passageCount(s)<2
}

// The settings shortcut and the service reminder both start with the most worn installed drive.
function workshopMotors(s) {
  return activeMachines(s).filter(o=>!o.removed).sort((a,b)=>a.health-b.health)
}
function workshopDrive(s) {
  if(!s.job||s.job.internal||s.remodel||s.incident||s.strike) return null
  return workshopMotors(s).find(o=>o.health<25&&!careEnabled(s,o)&&!o.stopped&&!(o.buildUntil>s.time)&&!serviceIssue(s,o))||null
}
function workshopInvoice(s) {
  return s.accounts.reduce((a,b)=>followUpOrder(b)&&(!a||b.month<a.month)?b:a,null)
}
function workshopOrder(s) {
  return orderEntries(s).find(e=>followUpOrder(e.order))?.order||null
}

// The first cartload marks the handover from following the order to improving the passage.
function followingFirstOrder(s) {
  return !lessonSatisfied(s,'flow')&&foundingPassage(s)&&!s.cart.load&&!s.waiting&&!packedOnLine(s,s.job)
}
function passageLesson(s) {
  if(followingFirstOrder(s)) return {title:'Ersten Auftrag verfolgen',score:'',step:'flow'}
  const progress=passageCount(s)
  let instruction=''
  if(s.doorWork?.length||openDoorCount(s)>1) instruction=s.talks?'Pausen versetzen':'Durchgang im Bau'
  else if(!s.talks) instruction='Zweiten Durchgang bauen'
  return {title:guideTitles.layout,score:progress+' / 2',progress,step:'layout',instruction}
}

// The action can change while the financial goal keeps the same evidence.
function workshopStep(s,goal=s.guideTarget) {
  if(!goal||goal.missing) return ''
  if(Object.hasOwn(workshopTitles,goal.key)) return goal.key
  if(!['layout','choice','paidStreak'].includes(goal.key)) return ''
  if(goal.key==='layout') return goal.step||passageLesson(s).step
  const order=workshopOrder(s)
  if(!order&&goal.key==='paidStreak'&&paidWindow(s,workshopPayments(s))<=0) return 'cash'
  return workshopAction(s,order)
}
function workshopAction(s,order) {
  if(!order&&!workshopInvoice(s)) return 'order'
  if(!lessonSatisfied(s,'supply')&&s.job&&!s.autoBuy&&!supervision(s,0,'buying')&&
     !dockMissing(s,s.product)&&materialQuotes(s,s.product)) return 'supply'
  return order&&!lessonSatisfied(s,'care')&&workshopDrive(s)?'care':'review'
}

// Follow the receipts once invoiced. Delegation never earns credit for a manual lesson.
function workshopFocus(s) {
  if(workshopPayments(s).length||workshopInvoice(s)) return 'paidStreak'
  const action=workshopAction(s,workshopOrder(s))
  return action==='review'||action==='order'&&(automaticSales(s)||lessonSatisfied(s,'order'))?'paidStreak':action
}
function currentGoalKey(s) {
  const key=s.guideTarget.key
  if(Object.hasOwn(workshopTitles,key)||key==='paidStreak'&&!s.ambition) return workshopFocus(s)
  return key
}

// Keep the opening and every chosen subject steady until the player earns or changes it.
function automaticGoal(s) {
  if(careerDone(s,'magnate')||careerDone(s,'chapter5')||controlledPlants(s)>=magnateGoal) return {key:'record'}
  if(!careerDone(s,'chapter1')&&!careerDone(s,'paidStreak'))
    return {key:passageAvailable(s)?'layout':'paidStreak'}
  if(!careerDone(s,'chapter2')) {
    const key=independenceGoals.find(k=>!lessonSatisfied(s,k))
    if(key) return {key}
  }

  // The order and its payment belong to one lesson, as do the two overlapping runs.
  if(!careerDone(s,'chapter3')) {
    if(!lessonSatisfied(s,'series')) return {key:'series'}
    if(!lessonSatisfied(s,'parallel')&&productiveLines(s)<2) return {key:'parallel'}
    if(!careerDone(s,'paidDuo')) return {key:'paidDuo'}
    return {key:'capital'}
  }
  return groupGoal(s)
}

// Resolve a proposal without writing the pin. The preview and the decision share the exact same subject.
function ambitionSubject(s,key,product=s.product,choice) {
  const manual=key!=='auto'
  if(!manual) {
    choice??=automaticGoal(s)
    key=choice.key
  }
  if(!knownAmbition(key)) return
  const target={key,unit:goalUnits[key]||'result',condition:key,chosen:s.time}
  if(key==='marketLead') target.product=choice?.id??marketLeadProduct(s)
  if(key==='siteDelivery'||key==='siteProfit') target.site=siteProgress(s)?.site
  if(key==='invention'||key==='modernize') {
    const project=key==='invention'?workshopProject(s,choice?.tech):modernizationPlan(s)
    if(key==='invention') target.tech=project.tech
    const {machine,part}=project
    if(machine&&part) {
      target.machine=machineKey(machine)
      target.stage=part.stage
    }
  }
  if(key==='series') target.product=choice?.id??seriesProduct(s)
  if(key==='buffer') target.product=s.product
  if(key==='parallel') target.product=choice?.id??secondLineProduct(s)
  return target
}
function chooseAmbition(s,key,product,choice) {
  const manual=key!=='auto'
  if(manual&&lessonSatisfied(s,key)) return
  const target=ambitionSubject(s,key,product,choice)
  if(!target) return

  // A new choice alone does not count as evidence for a chapter.
  key=target.key
  s.guideTarget=target
  delete s.ambitionAt
  if(manual) s.ambition=key
  else delete s.ambition
}

// Resolution and reload consult the same permanent evidence as the picker. A receipt
// for another subject must not dislodge a deliberately pinned experiment or plant.
function automaticStepOver(s,goal) {
  if(!goal) return false
  const {key,site,tech}=goal
  if(lessonSatisfied(s,key)) {
    if(s.ambition==='invention'&&tech!=null&&!hasTech(s,tech)&&!lessonWaived(s,key)) return false
    return !s.ambition||site==null||s.achievements?.[key]?.site===site
  }
  if(s.ambition) return false

  // Lost prerequisites change the next action. Only unfinished lessons can become unavailable.
  if(key==='layout') return !passageAvailable(s)
  if((key==='siteDelivery'||key==='siteProfit')&&site!==s.siteLedger?.second) return true
  if(key==='paidDuo'&&!lessonSatisfied(s,'parallel')&&productiveLines(s)<2) return true
  if(expansionGoals.includes(key)&&careerDone(s,'chapter4')) return true
  if(growthGoals.includes(key)&&careerDone(s,'chapter3')) return true
  return key==='invention'&&tech!=null&&s.research?.id!==tech&&hasTech(s,tech)
}

function syncCareerGoal(s) {
  const goal=s.guideTarget
  if(!s.workshopLessons?.layout&&passageCount(s)===2&&(goal?.key==='layout'||openingCrossing(s)))
    recordWorkshopLesson(s,'layout')
  const finishedStep=goal&&Object.hasOwn(workshopTitles,goal.key)&&goal.key!==workshopFocus(s)
  if(!goal||finishedStep||automaticStepOver(s,goal)) chooseAmbition(s,'auto')
}
function matchesGoal(s,key,facts) {
  const goal=s.guideTarget
  if(goal?.key!==key) return false
  if(key==='series'||key==='parallel') return true
  if(key==='capital') return false
  if(key==='invention') return goal.tech==null||facts.tech===goal.tech
  if(key==='marketLead') return facts.product===goal.product
  if(goal.site!=null&&goal.site!==facts.site) return false
  return goal.product==null||goal.product===facts.product
}
function validCareerTarget(s,natural) {
  const g=s.guideTarget
  if(!g||!knownAmbition(g.key)||g.condition!==g.key||g.unit!==(goalUnits[g.key]||'result')||
     !Number.isFinite(g.chosen)||g.chosen<0||g.chosen>s.time||s.ambition!=null&&s.ambition!==g.key||
     g.product!=null&&(!natural(g.product)||!products[g.product])||
     g.tech!=null&&(!natural(g.tech)||!techniques[g.tech])||
     g.customer!=null&&!validName('companyName',g.customer)||
     g.machine!=null&&(!validMachineKey(s,g.machine)||!natural(g.stage))||
     g.site!=null&&!natural(g.site)||g.threshold!=null&&!estateThresholds.includes(g.threshold)) return false
  if(g.key==='marketLead') return natural(g.product)
  if(g.key==='record') return careerDone(s,'magnate')||careerDone(s,'chapter5')
  return true
}
function careerFirst(s,key,facts={}) {
  // The certificate may predate this choice. Check the actual subject even on a repeat.
  const event=careerDone(s,key)?null:noteAchievement(s,key,{customer:'',...facts})
  if(event) printCareerFeature(s,event)
  if(matchesGoal(s,key,facts)) chooseAmbition(s,'auto')
  if(expansionGoals.includes(key)||empireGoals.includes(key)&&key!=='magnate') return
  if(!event||Object.hasOwn(chapterTitles,key)||['regular','stake','control','invention','retrofit','gain','branch'].includes(key)) return
  const subject=key==='duo'?event.packs.map(p=>products[p.product].name).join(' · '):
    event.amount!=null?unitMark(event.amount):key==='magnate'?event.qty+' / '+magnateGoal:
    event.works||event.customer||products[event.product].name
  celebrate(s,careerTitles[key]+' · '+subject,'career','career:'+key,event.month)
}

// Test the final balance after simultaneous receipts, loan repayments and payroll.
function checkReserve(s,force=true) {
  if(s.lost||s.design||s.trial) return
  const status=observeReserve(s,force)
  if(status?.days===reserveDays&&!careerDone(s,'reserve'))
    careerFirst(s,'reserve',{amount:status.cash,required:status.limit,since:status.since})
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
  const main=lot===dispatchLot(s)
  const customer=main?lot.name:lot.customer,price=main?lot.price:lot.rate
  if(!customer||!(price>0)||(main?lot===s.job&&lot.product!==s.product:!lot.id)) return
  const line=main?0:lot.id,started=main?lot.started??lot.since:lot.since
  const p=worker?{line,started,product:lot.product,time:s.time,serial:worker.serial,name:worker.name}:lot.duoPack
  if(!validDuoPack(p,s.time)||p.started!==started||p.line!==line||p.product!==lot.product) return

  // The main counter advances just after this hook. Count a final pack only during this tick.
  const made=packedOnLine(s,lot)+(main&&worker?1:0)
  if(made>0&&(made<lot.qty||made===lot.qty&&p.time===s.time)) return p
}
function duoProgress(s) {
  if(careerDone(s,'duo')) return 2
  return duoWitness(s,dispatchLot(s))||s.lines.some(l=>duoWitness(s,l))?1:0
}
function noteDuoPack(s,lot,worker) {
  if(!worker||lot!==dispatchLot(s)&&!s.lines.includes(lot)) return
  const pack=duoWitness(s,lot,worker)
  if(!pack) return
  pack.lotId=ensureLot(s,lot)
  lot.duoPack=pack
  if(!s.lines.length) return

  // The earlier pack must fall within both runs, including when two side lines work without the main one.
  const runs=[dispatchLot(s),...s.lines]
  for(const other of runs) {
    if(!other||other.product===pack.product) continue
    const first=duoWitness(s,other)
    if(!first||first.line===pack.line||first.time<pack.started) continue
    linkLots(s,first.lotId,pack.lotId)
    if(!careerDone(s,'duo')) careerFirst(s,'duo',{product:first.product,packs:[first,pack]})
  }
}
const automaticLot=12
function careerPack(s,lot,worker) {
  if(s.design||s.trial||s.lost) return
  if(lot===dispatchLot(s)&&lot.product===(s.foundingProduct??0)) recordWorkshopOutput(s,lot.product)
  noteDuoPack(s,lot,worker)
  if(!lot.internal&&s.houseMark?.product===lot.product) {
    lot.imprint??={...s.houseMark,modelKey:lot.modelKey||modelFor(s,lot.product),qty:0,
      name:worker?.name,serial:worker?.serial}
    lot.imprint.qty++
  }

  // Do not advance to the next line until the packer has handled a real item.
  if(s.lines.length) for(const key of ['parallel','third']) {
    if((!careerDone(s,key)||s.ambition===key)&&lineGoalMet(s,key)) {
      const line=lot===dispatchLot(s)?s.lines.filter(l=>l.done).at(-1)?.id:lot.id
      careerFirst(s,key,{product:lot.product,line})
    }
  }

  // The installed conveyor and robotics affect the main packing rate only.
  if(lot!==dispatchLot(s)||careerDone(s,'automatic')) return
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
  if(careerDone(s,'lead')) return
  const race=marketRace(s,product)
  if(race.lead) careerFirst(s,'lead',{...race,site})
}
function checkRollingLead(s) {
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
  if(p.owned) {
    if(majorityHoldings(s).length!==magnateGoal||careerDone(s,'magnate')) printRivalTakeover(s,p)
    checkMagnate(s,p)
  }
}
function checkMagnate(s,transfer) {
  if(s.trial||s.design||s.lost||careerDone(s,'magnate')) return
  const firms=majorityHoldings(s)
  if(firms.length<magnateGoal) return

  // Freeze the first seven stakes before the player can buy another percentage point.
  if(transfer&&firms.length>magnateGoal) firms.sort((a,b)=>Number(b===transfer)-Number(a===transfer))
  const holdings=firms.slice(0,magnateGoal).map(titleStake)
  const decisive=holdings.find(h=>h.site===transfer?.id)
  careerFirst(s,'magnate',{qty:magnateGoal,holdings,decisive})
  careerFirst(s,'chapter5')
  chooseAmbition(s,'auto')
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
  // Discard incomplete or impossible readings. Old sales records cannot tell us when packing finished.
  const times=s.workshopPacks
  if(times!==undefined&&(!Array.isArray(times)||times.length>=workshopTarget||
     times.some((t,i)=>!Number.isFinite(t)||t<0||t>s.time||i&&t<=times[i-1]))) delete s.workshopPacks
  const month=m=>Number.isSafeInteger(m)&&m>=0&&m<=s.month
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const markValid=m=>month(m?.month)&&validName('companyName',m.companyName)&&s.skills.includes(m.product)
  if(s.houseMark!==undefined&&!markValid(s.houseMark)) fail()
  for(const lot of [s.runout,s.job,...s.lines,...(s.freight||[])]) {
    if(lot?.duoPack!==undefined&&!validDuoPack(lot.duoPack,s.time)) delete lot.duoPack
    const m=lot?.imprint
    if(m!==undefined&&(!markValid(m)||m.product!==lot.product||!natural(m.qty)||!m.qty||m.qty>lot.qty||
       m.modelKey!==undefined&&modelCards.get(m.modelKey)?.product!==m.product)) fail()
  }
  for(const lot of [s.runout,s.job]) if(lot?.autoPacks!==undefined&&(!natural(lot.autoPacks)||lot.autoPacks>automaticLot)) fail()
  for(const p of allPlants(s)) {
    const item=p.firstDecision
    if(item!==undefined&&(!month(item?.month)||!natural(item.qty)||!Number.isFinite(item.amount)||
      !['express','sell','kit','produce'].includes(item.action))) fail()
  }

  // Older saves recorded decisions at commissioning. Check for actual completion
  // before crediting a doorway or repair, and never replay an award during restore.
  if(!s.workshopLessons) {
    if(s.lastBill?.source==='opening'||s.job?.source==='opening'&&(s.cart.load||s.waiting||packedOnLine(s,s.job)))
      recordWorkshopLesson(s,'flow')
    if(openDoorCount(s)>1&&(!s.talks||careerDone(s,'stagger'))) recordWorkshopLesson(s,'layout')
    if(s.routines?.counts.sales||s.careerChoices?.order||orderEntries(s).some(e=>personalOrder(e.order))||
       s.accounts.some(personalOrder)||personalWindow(s).length)
      recordWorkshopLesson(s,'order')
    if(s.routines?.counts.technical) {
      const machines=[...s.presses,...s.objects,...s.lines]
      if(machines.some(p=>p.lastService!=null)&&!machines.some(p=>p.service>0)) recordWorkshopLesson(s,'care')
    }
  }

  // Preserve the selected subject even if a different buyer earned the first certificate.
  recordEarlierFirsts(s)
  if(s.guideTarget?.key==='reserve'&&s.guideTarget.unit==='cash') s.guideTarget.unit='months'
  if((careerDone(s,'magnate')||careerDone(s,'chapter5'))&&s.guideTarget?.key!=='record') return chooseAmbition(s,'auto')
  if(validCareerTarget(s,natural)) return

  // Retired selections become history. Their underlying receipts and firsts stay intact.
  const key=s.ambition
  chooseAmbition(s,learningGoals.has(key)&&!lessonSatisfied(s,key)?key:'auto')
}

// A checkpoint and its resumed copy need the same undated certificates, including for
// pre-shareholding works. Put them last so later additions preserve byte-stable snapshots.
function recordEarlierFirsts(s) {
  const evidence=researchEvidence(s)
  if(evidence!=null) s.firstResearch=evidence
  const prior=new Set(Array.isArray(s.earlierFirsts)?s.earlierFirsts:[])
  if(evidence!=null) prior.add('invention')
  if(s.firstRetrofit) prior.add('retrofit')

  // The diary also remembers unprofitable sales. Only a paid margin can add missing evidence.
  const book=s.settlements
  const provesSeries=r=>profitableSeries(s,r)
  if(!s.achievements?.series&&(book.rows.some(provesSeries)||book.olderPersonal?.some(provesSeries)||
     book.pair?.some(provesSeries)||book.links.some(link=>link.first&&provesSeries(link.first)))) prior.add('series')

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
