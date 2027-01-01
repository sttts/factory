'use strict'

// One reading per day is enough for the previous month's baseline. Count main-line shipments
// at the forklift, so a new order, component sale or external delivery cannot reset the counter.
function measureLine(s) {
  const log=s.lineLog??={loaded:0,days:[]}
  if(log.hardware) hardwareReadingDay(s,log)
  const last=log.days.at(-1)
  const product=s.runout?.product??s.product
  if(last?.product!==product) {
    log.days=[]
    if(log.refit) log.refit.changed=true
  } else if(Math.floor(last.time)===Math.floor(s.time)) return
  log.days.push({time:s.time,product,loaded:log.loaded})
  if(log.days.length>MONTH+1) log.days.shift()
}
function startComparison(s) {
  measureLine(s)
  const {days,loaded}=s.lineLog
  s.lineLog.refit={time:s.time,loaded,waits:s.cart.waits,product:s.product,
    prior:s.time-days[0].time,baseline:loaded-days[0].loaded}
}

// The builder also starts a comparison. Tag the final reading once the chosen change has succeeded.
function rememberPassage(s,passage) {
  s.lineLog.refit.passage=passage
  s.lineLog.refit.bottleneck=monthlyPace(s)
}
function refitResult(s) {
  const refit=s.lineLog?.refit
  if(!refit) return
  const days=s.time-refit.time,loaded=s.lineLog.loaded-refit.loaded
  const waits=motionSeconds(s.cart.waits-refit.waits)
  const reason=refit.changed||s.product!==refit.product?'Produkt gewechselt':
    !refit.baseline?'Keine Vergleichslieferung':
    Math.min(days,refit.prior)<MONTH-1?'Messzeit zu kurz':''
  const percent=reason?null:Math.round((loaded/days/(refit.baseline/refit.prior)-1)*100)
  return {loaded,waits,days,percent,reason}
}
function validLineLog(s) {
  if(s.lineLog===undefined) return true
  if(!validHardwareReading(s)) return false
  const {loaded,days,refit}=s.lineLog||{}
  const reading=entry=>Number.isSafeInteger(entry?.loaded)&&entry.loaded>=0&&entry.loaded<=loaded&&
    Number.isInteger(entry.product)&&!!products[entry.product]&&Number.isFinite(entry.time)&&entry.time>=0&&entry.time<=s.time
  if(!Number.isSafeInteger(loaded)||loaded<0||!Array.isArray(days)||days.length>MONTH+1||!days.every(reading)) return false
  return refit===undefined||reading(refit)&&
    (refit.passage===undefined||['door','stagger'].includes(refit.passage))&&
    (refit.bottleneck===undefined||stageKeys.includes(refit.bottleneck))&&Number.isFinite(refit.prior)&&refit.prior>=0&&
    Number.isFinite(refit.waits)&&refit.waits>=0&&Number.isSafeInteger(refit.baseline)&&refit.baseline>=0
}

// Recognise receivables at dispatch. The corresponding payment is never counted a second time.
function trialMetrics(s) {
  const sum=quantities=>Object.values(quantities||{}).reduce((n,qty)=>n+qty,0)
  const stock=sum(s.stock)+sum(s.components)+sum(s.network.parts)
  const pending=s.accounts.reduce((n,a)=>n+a.amount,0)
  const profit=(s.runningMonth?.income||0)-(s.runningMonth?.expenses||0)+pending
  return {month:s.month,packed:packedLifetime(s),delivered:s.lineLog?.loaded||0,
    distance:s.cart.distance,waits:motionSeconds(s.cart.waits),stock,profit}
}
function trialDelta(s,start,months) {
  const end=trialMetrics(s)
  for(const entry of s.history||[]) if(entry.month>=start.month) end.profit+=entry.profit
  const result={stock:end.stock,mood:s.mood,pace:paceSetter(s),
    staff:9+s.lines.length*3+s.objects.filter(o=>departments[o.type]).length}
  for(const key of ['packed','delivered','distance','waits','profit']) result[key]=(end[key]-start[key])/months
  return result
}

// Staggering breaks is an alternative to this single door, never to an unrelated batch of work.
function doorTrial({base,result:q}) {
  return base.talks&&q.doorsAdded.length===1&&!q.added.length&&!q.sales.length&&!q.fees&&q.cost===DOOR_COST
}

// Freeze the signed backlog in every copy. A faster layout must not win by accepting a different
// buyer at a different price after the month changes. Side lines finish their accepted lots.
function trialCopies(plan) {
  const {base,draft,result:q}=plan
  const doorOnly=doorTrial(plan)
  const copies=Array.from({length:doorOnly?3:2},()=>structuredClone(base))
  for(const s of copies) s.trial=true
  applyRemodel(copies[1],draft,q)
  if(doorOnly) sharedBreaks(copies[2],false)
  for(const s of copies) {
    s.autoOrder=false
    for(const l of s.lines) l.next=Infinity
  }
  return copies
}

// Keep the monthly sample comparable even when Christmas falls outside it. Read the actual
// deadline outcome on each copy before the next month's first shipment can inflate its count.
function* planTrial(plan) {
  const {base}=plan
  const months=hasTech(base,14)?3:1
  const copies=trialCopies(plan),start=copies.map(trialMetrics)
  const frame=step/secondsPerDay
  const monthEnd=Math.round(MONTH/frame)
  const regular=monthEnd*months
  const jobs=copies.map(s=>s.job)
  const bills=copies.map(s=>s.lastBill)
  const finished=[]
  const christmas=copies.length===3&&base.job&&base.network.holiday==='offen'
  const frames=christmas?Math.max(regular,Math.ceil((2*MONTH-base.time)/frame)+1):regular
  let results,holiday,month
  for(let i=1;i<=frames;i++) {
    const closing=christmas&&!holiday&&copies[0].time+frame>=2*MONTH
    const shipped=closing&&copies.map((s,k)=>Math.min(base.job.qty,base.delivered+(s.lineLog?.loaded||0)-start[k].delivered))
    for(const s of copies) tick(s,frame)

    // A longer research trial still compares the next 30 days on the choice card. Track the
    // original contract only, even when a queued order starts during the trial.
    if(copies.length===3&&i<=monthEnd) {
      for(const [k,s] of copies.entries()) {
        if(jobs[k]&&s.job!==jobs[k]&&s.runout!==jobs[k]&&finished[k]===undefined) {
          finished[k]=s.lastBill&&s.lastBill!==bills[k]?s.time:null
        }
      }
      if(i===monthEnd) {
        month=copies.map((s,k)=>{
          const job=jobs[k]
          const plan=job&&(s.job===job||s.runout===job)?orderPlan(s,job):{load:finished[k]}
          return {...trialDelta(s,start[k],1),race:job&&deliveryRace(base,job,plan)}
        })

        // Christmas can be a month later. Freeze the control at the comparison date on the card.
        if(canCheckPassage(base)&&copies[0].job===jobs[0]) {
          passageForecasts.set(base,passageBaseline(base,copies[0],month[0].delivered))
        }
      }
    }
    if(i===regular) results=months===1&&month?month:copies.map((s,k)=>trialDelta(s,start[k],months))
    if(closing) holiday=copies.map((s,k)=>({shipped:shipped[k],earned:s.network.holiday==='geliefert',mood:s.mood}))
    if(i%10===0) yield Math.floor(i/frames*100)
  }
  return {months,results,holiday,month}
}

// Time one uninterrupted circuit with the real controls and the factory's own vehicle.
// Only the test driver's pose changes. No orders, cash, pedestrians or invoices participate.
function dockTrial(site,dock) {
  const s={...site,network:{...site.network,trips:[],meeting:null,traffic:{}},
    purchase:null,lastReceipt:-1000,lastShipment:-1000,shipment:null,visit:null,rescue:null,
    incident:null,freight:[],sideDispatch:null,workers:site.workers.map(w=>({...w,agent:null})),
    lift:{dock,handling:true,progress:.5,targetDock:dock||0,load:palletUnits}}
  const lift=s.lift
  s.liftSpeed=liftTripSpeed(s)
  if(liftCycle(s,dock).blocked) return
  if(rearDock(s,dock)) lift.rear=true
  let loaded=true
  for(let i=1;i<=180/step;i++) {
    if(lift.withdraw) withdrawLift(s,step)
    else {
      lift.progress=advanceLift(s,step)
      if(lift.blocked) return
      if(!loaded&&lift.progress>=.5) return i*step
      if(lift.progress===1) {
        lift.load=lift.progress=0
        startWithdrawal(lift)
        delete lift.targetDock
        loaded=false
      }
    }
  }
}

// Before the first delivery there may be no useful history, even when the owner acts immediately.
// Keep the planning preview out of the save and compare only against the very same signed batch.
const passageForecasts=new WeakMap()
function canCheckPassage(s) {
  return !s.trial&&!s.design&&!s.lost&&!s.careerChoices?.layout&&!s.passageCheck&&!s.deliveries&&s.time<2*MONTH&&
    s.job?.lotId&&!s.job.internal&&s.talks&&s.doors.size===1&&s.doors.has(5)&&!s.gaps?.length&&!s.lines.length
}
function passageBaseline(s,control,before) {
  return {time:s.time,lotId:s.job.lotId,revision:s.revision,team:passageTeam(s),stock:s.stock[s.product],qty:s.job.qty,
    before,waits:control.cart.waits,receipt:control.lastReceipt,demand:control.demand}
}
function passageTeam(s) {
  return [s.hours,s.workers.length,...s.posts,...s.presses.map(p=>p.speed),s.objects.length,s.productionMode].join(',')
}
function startPassageCheck(s,action,y) {
  if(!canCheckPassage(s)) return
  const {lotId,product,qty}=s.job
  const p={action,y,lotId,product,qty,time:s.time,loaded:s.delivered,team:passageTeam(s),initialWait:s.cart.waits}
  const quote=passageForecasts.get(s)
  if(quote?.lotId===lotId&&quote.time===s.time&&quote.revision===s.revision&&quote.qty===qty&&
     quote.team===p.team&&quote.stock===s.stock[product]) {
    const {before,waits,receipt,demand}=quote
    Object.assign(p,{before,waits,receipt,demand})
  } else {
    // Direct workshop actions have no plan preview. Run the untouched factory alongside the live
    // one for one month, one simulation step at a time, so the click never waits for a full trial.
    p.control=structuredClone(s)
    p.control.trial=true
    p.control.autoOrder=false
  }
  s.passageCheck=p
}

function observePassageCheck(s) {
  const p=s.passageCheck,door=p.action==='door'
  // A short packing sample can earn the lesson before the waiting-time comparison is complete.
  if(door&&s.careerChoices?.layout||s.job?.lotId!==p.lotId||s.job.qty!==p.qty||s.product!==p.product||
     s.talks!==door||s.doors.size!==(door?2:1)||door&&!s.doors.has(p.y)||s.gaps?.length||
     s.incident||s.strike||s.lines.length||s.lost||s.design) {
    delete s.passageCheck
    return
  }

  // A loaded cart must actually use the selected passage after handover.
  const y=door?p.y:5
  if(s.cart.load&&s.cart.x===wallX&&s.cart.y===y&&!s.doorWork?.some(d=>d.y===y&&d.buildUntil>s.time)) p.crossed=true

  // An unrelated hire, speed change or delivery must not turn a forecast into a certificate.
  const c=p.control
  if(c) {
    const dt=s.time-c.time
    if(dt>0) tick(c,dt,false)
    if(c.lost||c.job?.lotId!==p.lotId||c.lastReceipt!==s.lastReceipt||c.demand!==s.demand) {
      delete s.passageCheck
      return
    }
  }
  if(s.time-p.time<MONTH-1e-7) return
  delete s.passageCheck
  if(!p.crossed||p.team!==passageTeam(s)||s.lastReceipt!==(c?.lastReceipt??p.receipt)||s.demand!==(c?.demand??p.demand)) return
  const before=c?c.delivered-p.loaded:p.before,after=s.delivered-p.loaded

  // Compare only the time blocked after the decision. Earlier saves may lack that baseline.
  const blocked=(c?.cart.waits??p.waits)-p.initialWait,actual=s.cart.waits-p.initialWait
  if(!door&&actual>=0&&blocked>actual&&after>=before) {
    fileBrief(s,'stagger',{lotId:p.lotId,product:p.product,before:motionSeconds(blocked),after:motionSeconds(actual)})
  }
  if(s.careerChoices?.layout||before<0||after<before+2) return
  creditImprovement(s,{action:p.action,lotId:p.lotId,product:p.product,before,after,span:motionSeconds(MONTH),stage:'cart',line:0})
}

// A damaged comparison drops just this reading, never the player's order or the committed building work.
function restorePassageCheck(s) {
  const p=s.passageCheck
  if(p!==undefined&&!restorePassageControl(s,p)) delete s.passageCheck
}
function restorePassageControl(s,p) {
  if(!p||p.action!=='stagger'&&!(p.action==='door'&&doors.includes(p.y))||
     !Number.isFinite(p.time)||p.time<0||p.time>s.time||s.time-p.time>MONTH||
     !s.job||p.lotId!==s.job.lotId||p.qty!==s.job.qty||p.product!==s.product||
     !Number.isSafeInteger(p.loaded)||p.loaded<0||p.loaded>s.delivered||typeof p.team!=='string') return
  if(p.crossed!==undefined&&p.crossed!==true) return
  if(p.control) {
    const c=p.control
    if(c.passageCheck!==undefined||c.trial!==true||c.time!==s.time||c.job?.lotId!==p.lotId||
       c.job.qty!==p.qty||c.product!==p.product||!c.talks||c.doors?.length!==1||c.doors[0]!==5) return
    try {
      p.control=deserialize(JSON.stringify({version:saveVersion,format:'factory',state:c}))
    } catch {return}
  } else if(!Number.isSafeInteger(p.before)||p.before<0||!Number.isFinite(p.receipt)||!Number.isFinite(p.demand)) return
  return true
}
