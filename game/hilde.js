'use strict'

// Payroll has already been booked. Only the uncovered part after overdraft is actually in arrears.
// Later cash inflows cover it first, without a second debit to the company.
function hildePosting(s,amount,reason) {
  if(s.money<0&&amount<0&&reason==='Löhne') {
    const h=s.hilde??={}
    h.arrears=bankAmount((h.arrears||0)+Math.min(-amount,-s.money))
  }
  const h=s.hilde
  if(!h||amount<=0) return
  if(h.arrears) {
    h.arrears=bankAmount(Math.max(0,h.arrears-amount))
    if(!h.arrears) h.paid=s.month
  }
  if(s.money>=0&&h.call) {
    h.recovered=s.month
    delete h.call
  }
}

// Settle the promise against the actual closing balance before the new month's receipts and wages.
function hildeDeadline(s) {
  const h=s.hilde
  if(h?.promise===undefined||h.promise>=s.month) return
  h[s.money>=0?'kept':'broken']=s.month
  delete h.promise
}

// A first-class car can reappear after losses. Record the first arrival only, including the wage status then.
function hildeDay(s,capital) {
  if(s.visit||s.hilde?.car||directorCar(capital)!==directorCars.at(-1)) return
  const h=s.hilde??={}
  h.car={month:s.month,late:!!h.arrears}
  if(s.wage<100&&!h.arrears) h.car.curb=true
}

// A plot can change hands. Remember the director behind the door, not just the street address.
function hildeCaller(p) {
  return [p.id,siteFor(p).owner,p.charter?.kind,p.charter?.variant].join('/')
}
function hildeRefusal(s,p) {
  const h=s.hilde??={}
  const refused=h.refused??={}
  refused[p.id]={month:s.month,caller:hildeCaller(p)}
}
function hildeTakeover(s,p) {
  if(!sites[p.id]) return
  const h=s.hilde??={}
  const deals=h.deals??={}
  const caller=hildeCaller(p)
  const friend=p.rival?.trust>=tourTrust||visitRecord(s,p,'trust')>=tourTrust||activeAccord(s,p)
  const tone=friend?'ally':h.refused?.[p.id]?.caller===caller?'snub':'majority'
  deals[p.id]={month:s.month,caller,tone}
}

// Bind a line to the actual subject of a story. Never act on an array index from an old note.
function hildeOptions(s) {
  const h=s.hilde||{},items=[]
  const add=(key,rank,ref='',subject='',detail='',action='')=>{
    const topic=hildeTopics.get(key)
    items.push({topic,rank,ref:String(ref),subject,detail,action:action||'panel:'+topic.panel})
  }
  const cash=unitMark(s.money),bill=forecastCash(s)
  if(s.money<0) {
    const key=h.broken===s.month?'broken':h.promise!==undefined?'promise':
      h.call?.month===s.month?h.call.key:h.call?'deficit':h.excused?'again':h.called?'return':'first'
    add('cash.'+key,95,s.month,'Hausbank Blechstadt',cash)
  } else {
    if(h.kept===s.month) add('cash.kept',96,s.month,'Firmenkasse',cash)
    else if(h.recovered===s.month) add('cash.recovered',94,s.month,'Firmenkasse',cash)
    if(bill.next<0) add('cash.forecast',67,s.month,dateAt(s.month+1),unitMark(bill.next))
  }
  if(s.overdraft.used) add('cash.line',54,'','Dispo abgerufen',unitMark(s.overdraft.used))
  if(s.taxesDue) add('cash.taxes',47,s.month,'Steuern',unitMark(s.taxesDue))
  if((s.month+1)%3===0&&s.loans.some(c=>!c.fixed)) add('cash.rates',60,s.month,dateAt(s.month+1),loanRate(s)+' %')
  if(s.baseRate<=2) add('cash.low',12,'','Leitzins',s.baseRate+' %')
  if(s.baseRate>=7) add('cash.high',14,'','Leitzins',s.baseRate+' %')
  if(s.liabilities>0||s.money<0&&s.unpaidSince!=null) add('cash.bills',65,s.month,'Offene Rechnungen',unitMark(s.liabilities||-s.money))

  if(h.arrears) add('staff.arrears',92,s.month,'Löhne',unitMark(h.arrears))
  else if(h.paid===s.month) add('staff.paid',81,s.month,'Löhne',cash)
  if(s.strike) add('staff.strike',85,'','Streik')
  else if(unionDemand(s)) add('staff.union',56)
  if(s.hours>8) add('staff.hours',42,'','Arbeitsbedingungen',s.hours+' h')
  if(s.wage<100) add('staff.wage',43,'','Löhne',s.wage+' %')
  if(s.mood>=85&&!s.strike&&!h.arrears) add('staff.happy',19,'','Stimmung',s.mood+' %')
  if(s.mood<46) add('staff.low',61,'','Stimmung',s.mood+' %')
  for(const [index,w] of s.workers.entries()) {
    if(w.sick) add('staff.sick',65,w.serial,w.name,w.job,'worker:'+index)
    if(w.training) add('staff.training',21,w.serial,w.name,w.job,'worker:'+index)
  }
  for(const candidate of s.applicants) add('staff.applicant',23,candidate.serial,candidate.name,'','showApplicant:'+candidate.serial)
  const machine=activeMachines(s).find(p=>!p.removed&&!p.service&&p.health<25)
  if(machine) {
    const index=s.presses.indexOf(machine)
    const action=index>=0?'panel:press'+index:'locateTool:'+machine.type+'-'+cell(machine.x,machine.y)
    add('staff.press',73,machine.assetId,machine.name||buildables[machine.type][0],Math.floor(machine.health)+' %',action)
  }
  const visitor=s.briefings?.current
  if(visitor?.phase==='knock') {
    const w=s.workers.find(worker=>worker.serial===visitor.serial)
    if(w) add('staff.visitor',89,w.serial,w.name,w.job)
  }

  const job=s.job,last=s.lastBill
  if(job&&!job.internal) {
    const order=(key,rank)=>add('orders.'+key,rank,[job.product,job.since,job.qty,job.due].join('/'),job.name,
      job.qty+' × '+products[job.product].name+(job.spot?'':' · '+dateAt(job.due)))
    if(job.spot) order('spot',34)
    else if(job.due<s.month) order('late',83)
    else if(job.due===s.month) order('due',70)
    else if(!s.deliveries) order('first',39)
  }
  if(s.orderQueue.length) add('orders.queue',31,s.orderQueue[0].since,s.orderQueue[0].name,products[s.orderQueue[0].product].name)
  if(s.shortage||s.embargo===s.vendor) add('orders.short',69,s.vendor,vendors[s.vendor])
  if(s.purchase) {
    const p=s.purchase
    add('orders.truck',24,p.arrives,vendors[p.vendor]||'',p.qty+' × '+products[p.product].material)
  }
  if(!job&&!s.orderQueue.length) add('orders.idle',48)
  const invoice=s.accounts.reduce((a,b)=>a&&a.month<=b.month?a:b,null)
  if(invoice) add('orders.invoice',38,invoice.since,invoice.name,dateAt(invoice.month)+' · '+unitMark(invoice.amount))
  if(last?.month===s.month) {
    const penalty=last.penalty>0
    add(penalty?'orders.penalty':'orders.ontime',penalty?76:49,s.deliveries,last.name,unitMark(penalty?-last.penalty:last.income))
  }
  if(s.advisorMonth===s.month) add('orders.advice',36,s.month)

  for(const p of s.network.plants) {
    const site=siteFor(p),id=p.id,r=p.rival
    const note=(key,rank)=>add('rivals.'+key,rank,id,site.owner+' · '+site.name,holding(p)+' %','plant:'+id)
    const deal=h.deals?.[id],refused=h.refused?.[id]
    if(p.owned) {
      if(deal&&s.month-deal.month<3&&deal.caller===hildeCaller(p)) note(deal.tone,101)
      else if(p.open) note('control',14)
      continue
    }
    if(!p.open) continue
    if(p.offer) note('offer',56)
    else if(p.counter) note('counter',57)
    if(holding(p)) note('minority',29)
    if(visitRecord(s,p,'bans')>s.month) note('ban',55)
    else if(refused?.month===s.month&&refused.caller===hildeCaller(p)&&!visitAccess(s,p).accepted) note('refused',77)
    else if(r?.tourUntil>s.month) note('tour',46)
    else if(r?.trust>=tourTrust) note('friend',32)
    if(r?.source?.until>s.month) note('source',44)
    if(activeAccord(s,p)) note('deal',27)
  }
  if(s.visit) {
    const v=s.visit,site=siteAt(s,v.id)
    const key=v.stage==='meeting'?'meeting':v.stage==='out'&&v.carpet?'carpet':'travel'
    add('rivals.'+key,82,v.id,site.owner+' · '+site.name,visitRoles[v.kind])
  }

  if(s.research) add('public.lab',22,s.research.id,techniques[s.research.id][0])
  if(s.patents?.discovery) add('public.discovery',70,s.patents.discovery.id,techniques[s.patents.discovery.id][0])
  if(s.completedResearch!=null) add('public.done',48,s.completedResearch,techniques[s.completedResearch][0])
  const patents={idea:66,pending:22,active:29,expired:23}
  for(const [key,c] of Object.entries(s.patents?.cases||{})) {
    const status=patentState(s,c)
    if(patents[status]) add('public.'+status,patents[status],key,patentTitle(key))
    if(status==='idea'&&!s.patents.lawyers) add('public.lawyer',67,key,patentTitle(key))
  }
  if(s.mayor?.favor>=75) add('public.friend',15,'',mayorName(s))
  if(s.mayor?.favor<30) add('public.cold',41,'',mayorName(s))
  if(s.checks.length) {
    const pending=s.checks.find(c=>problems(s)[c.authority])
    if(pending) add('public.audit',79,pending.due,pending.authority,dateAt(pending.due))
    if(s.checks.length>1||s.lastAudit) add('public.inspection',64,s.month,'Betriebsprüfung',s.checks.length)
  }
  if(s.water.last.dirt>waterLimits(year(s)).dirt) add('public.water',72,s.month,'Abwasser',Math.ceil(s.water.last.dirt))
  if(s.fumes>15) add('public.air',74,'','Abgase',Math.ceil(s.fumes)+' %')
  if(s.heat>45) add('public.heat',64,'','Hitze',Math.ceil(s.heat)+' %')
  if(s.crisis) add('public.crisis',40)

  const capital=wealth(s)
  if(h.car&&recentPayEvent(s,h.car.month,3)&&h.car.late===!!h.arrears&&!s.visit&&capital>=directorCars.at(-1).at) {
    if(h.car.curb&&s.wage<100) add('memory.carKeys',84,h.car.month,'Löhne',s.wage+' %')
    else if(h.car.curb&&h.seen?.['hilde.memory.carKeys.drawer']!==undefined)
      add('memory.keysBack',72,h.car.month,'Löhne',s.wage+' %')
    else if(h.car.month===s.month)
      add(h.car.late?'memory.carLate':'memory.car',105,s.month,h.car.late?'Löhne':'Dienstwagen',h.car.late?unitMark(h.arrears):'')
  }
  const gift=visibleTribute(s,capital)
  if(tributes.includes(gift)) add('memory.'+['stone','copper','gold'][tributes.indexOf(gift)],52,'',gift.name)
  const stage=estateStage(s,capital)
  if(stage&&s.estate?.level>=stage&&!(s.estate.buildUntil>s.time)) add(stage===estateThresholds.length?'memory.manor':'memory.estate',18)
  if(fenceGrade(capital)===3&&s.perimeter?.level===3&&!(s.perimeter.buildUntil>s.time)) add('memory.fence',24)
  if(controlledPlants(s)>=magnateGoal) add('memory.magnate',79)
  if(s.dinner?.month===s.month) add('memory.dinner',37,s.month)
  if(s.rail?.train?.cars>1&&railInbound(s)) add('memory.rail',43,s.rail.train.product,products[s.rail.train.product].material)
  if(hasDock(s)&&!(s.water.buildUntil>s.time)) add('memory.harbour',21)
  if(s.deliveries===1&&last?.month===s.month) add('memory.first',69,1,last.name,unitMark(last.income))
  if(s.deliveries===100) add('memory.hundred',56)
  if(s.month===12) add('memory.year',44)
  if(s.month===120) add('memory.ten',54)
  if(!s.month) add('memory.open',51)
  if(s.pact?.until>s.month) add('memory.held',47,s.pact.until)
  if(s.delayUntil>s.month) add('memory.delayed',59,s.delayUntil,'Arbeitsbedingungen',dateAt(s.delayUntil))
  if(s.smoking==='Verbot'&&s.workers.some(w=>w.trait===2)) add('memory.ban',17)
  const [record,previous]=s.history||[]
  if(record?.profit>0&&previous?.profit<0) add('memory.rebound',43,s.month,'Gewinn',unitMark(record.profit))
  if(record?.profit<0) add('memory.loss',35,s.month,'Gewinn',unitMark(record.profit))
  if(s.listing) add(s.listing.trust<=boardRules(s.listing.outside).penalty?'memory.board':'memory.share',54,s.listing.since,'Börse',s.listing.outside+' %')
  return items.sort((a,b)=>b.rank-a.rank)
}

// The archive contains only facts that were actually discussed. It is also the short repeat buffer.
// Keep the last reading month of every punchline even after that note leaves the archive.
const hildeArchive=24
const hildeOnce=new Set(['memory.carKeys','memory.keysBack','memory.open','memory.stone','memory.copper','memory.gold','memory.estate','memory.manor',
  'memory.fence','memory.magnate','memory.first','memory.hundred','memory.harbour'])
function hildeMatches(note,item) {
  return hildeLines.get(note.id).topic===item.topic.key&&note.ref===item.ref&&note.subject===item.subject
}
function hildeLive(s,note,items) {
  if(note?.month!==s.month) return
  return items.find(item=>hildeMatches(note,item))
}
function hildeNext(s,items) {
  const {seen={},history=[]}=s.hilde||{}
  if(history.length===hildeArchive&&history.at(-1).month===s.month) return
  const topics=new Set(history.filter(n=>n.month===s.month).map(n=>hildeLines.get(n.id).topic))
  const openings=new Set(history.slice(0,4).filter(n=>!n.brief).map(n=>hildeLines.get(n.id).opening))
  const prior=line=>seen[line.id]??-Infinity
  function earlier(a,b) {
    if(prior(a)!==prior(b)) return prior(a)<prior(b)?a:b
    return openings.has(a.opening)&&!openings.has(b.opening)?b:a
  }
  let best,spoken
  function last({topic,ref,subject}) {
    spoken??=recentSubjects(s)
    return spoken.get(deskSubject(topic.key,ref,subject))??-1
  }
  for(const item of items) {
    // The options are already ordered by urgency. Only peers compete for a fresh subject.
    if(best&&item.rank<best.item.rank) break
    const {topic}=item
    if(topics.has(topic.key)) continue
    const line=topic.lines.reduce(earlier)
    if(seen[line.id]!==undefined&&hildeOnce.has(topic.key)) continue
    const brief=s.month-prior(line)<6
    if(brief&&item.rank<75) continue
    if(!best||best.brief&&!brief||best.brief===brief&&last(item)<last(best.item)) best={item,line,brief}
  }
  return best
}

// Only opening the desk and clicking through the diary advance the conversation. Repainting never does.
function greetHilde(s,mode='open') {
  const h=s.hilde??={},history=h.history??=[],seen=h.seen??={}
  const items=hildeOptions(s),active=hildeLive(s,history[0],items)
  const next=hildeNext(s,items)
  if(mode==='open'&&active&&(!next||next.item.rank<75||next.item.rank<=active.rank)) return
  if(mode==='today') {
    // Revisit today's highest priority including an already heard note. Don't record a repeat.
    const index=history.findIndex(n=>n.month===s.month&&items.some(i=>i.rank===items[0].rank&&hildeMatches(n,i)))
    if(index>=0) {
      history.unshift(history.splice(index,1)[0])
      return
    }
  }
  if(!next) return
  const {item,line,brief}=next,{ref,subject,detail}=item
  if(hildeAnswers(line.topic)) {
    h.call={month:s.month,key:line.topic.slice(5)}
    h.called=true
  }

  // A persistent urgent issue keeps its live figures and actions, without retelling the joke.
  history.unshift({id:line.id,month:s.month,ref,subject,detail:String(detail),...(brief?{brief:true}:{})})
  history.length=Math.min(hildeArchive,history.length)
  if(!brief) seen[line.id]=s.month
}
function hildeAnswers(key) {
  return ['cash.first','cash.again','cash.return','cash.deficit'].includes(key)
}
function hildeAnswer(s,reply) {
  const h=s.hilde,note=h?.history?.[0]
  if(!note||!h.call||s.lost||!hildeLive(s,note,hildeOptions(s))) return
  const key=hildeLines.get(note.id).topic
  if(!hildeAnswers(key)&&!(key==='cash.excused'&&reply==='promise')) return
  if(reply==='excuse') {
    h.call.key='excused'
    h.excused=true
  } else if(reply==='promise') h.promise=s.month
  else return
  greetHilde(s,'next')
}

// The bookmark belongs to this firm. Only an explicit turn of the page adds a note.
const readingSubjects=['cart','door','pair','parts','stock','buffer','pace','wear','orders','cost','shipping','again']
function nextReading(s) {
  const read=s.hilde?.reading||[]
  if(read.length>=readingSubjects.length) return
  const cause=floorReview(s,null,true).find(r=>r.scene.product===s.product)?.scene
  const prefer=[]
  if(cause?.cause==='door') prefer.push('door')
  if(cause?.id==='cart') prefer.push('cart')
  if(cause?.id.startsWith('stock:')||s.purchase) prefer.push('stock')
  if(cause?.id.startsWith('part:')) prefer.push('parts')
  if(cause?.cause==='repair'||s.presses.some(p=>!p.removed&&p.health<40)) prefer.push('wear')
  if(cause?.id==='lift'||s.atLift) prefer.push('shipping')
  if(!s.job) prefer.push('orders')
  if(!finishingLine(s)&&!s.finishRun&&s.job) prefer.push('pair')
  if(holdRelease(s)) prefer.push('pace')
  if(s.job&&!queueStock(s,paceSetter(s))) prefer.push('buffer')
  return [...prefer,...readingSubjects].find(key=>!read.some(n=>n.key===key))
}

function readNextPage(s) {
  const key=nextReading(s)
  if(!key) return
  const h=s.hilde??={}
  const notes=h.reading??=[]
  notes.push({key,month:s.month})
  return notes.length-1
}

// Older games had no diary. Never infer a first appearance or a broken promise from current wealth alone.
function restoreHilde(s) {
  // A stale bookmark may be discarded without discarding the firm's accounts or correspondence.
  const notes=s.hilde?.reading
  if(notes!==undefined&&(!Array.isArray(notes)||notes.length>readingSubjects.length||
    notes.some((n,i)=>!readingSubjects.includes(n?.key)||!Number.isSafeInteger(n.month)||n.month<0||n.month>s.month||
      i>0&&n.month<notes[i-1].month||notes.findIndex(p=>p?.key===n.key)!==i))) delete s.hilde.reading

  if(!s.hilde&&wealth(s)>=directorCars.at(-1).at) s.hilde={car:{month:-1,late:false}}
}
function validateHilde(s,fail) {
  const h=s.hilde
  if(h===undefined) return
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const month=m=>Number.isSafeInteger(m)&&m>=0&&m<=s.month
  const text=x=>typeof x==='string'&&x.length<=256
  if(!object(h)||h.arrears!==undefined&&(!Number.isFinite(h.arrears)||h.arrears<0)) fail()
  for(const key of ['promise','kept','broken','paid','recovered']) if(h[key]!==undefined&&!month(h[key])) fail()
  for(const key of ['called','excused']) if(h[key]!==undefined&&typeof h[key]!=='boolean') fail()
  if(h.car!==undefined&&(!object(h.car)||h.car.month!==-1&&!month(h.car.month)||typeof h.car.late!=='boolean'||
    h.car.curb!==undefined&&h.car.curb!==true)) fail()
  if(h.call!==undefined&&(!month(h.call?.month)||!['first','again','return','deficit','excused'].includes(h.call.key))) fail()
  for(const key of ['refused','deals','seen']) if(h[key]!==undefined&&!object(h[key])) fail()
  for(const table of [h.refused,h.deals]) {
    for(const [id,event] of Object.entries(table||{})) {
      if(!sites[id]||String(Number(id))!==id||!month(event?.month)||!text(event.caller)) fail()
      if(table===h.deals&&!['ally','snub','majority'].includes(event.tone)) fail()
    }
  }
  for(const [id,when] of Object.entries(h.seen||{})) if(!hildeLines.has(id)||!month(when)) fail()
  if(h.history!==undefined&&(!Array.isArray(h.history)||h.history.length>hildeArchive)) fail()
  for(const n of h.history||[]) {
    if(!hildeLines.has(n?.id)||!month(n.month)||![n.ref,n.subject,n.detail].every(text)||n.brief!==undefined&&n.brief!==true) fail()
  }
}
