'use strict'

// One reading per day is enough for the previous month's baseline. Count main-line shipments
// at the forklift, so a new order, component sale or external delivery cannot reset the counter.
function measureLine(s) {
  const log=s.lineLog??={loaded:0,days:[]}
  if(log.hardware) hardwareReadingDay(s,log)
  const last=log.days.at(-1)
  if(last?.product!==s.product) {
    log.days=[]
    if(log.refit) log.refit.changed=true
  } else if(Math.floor(last.time)===Math.floor(s.time)) return
  log.days.push({time:s.time,product:s.product,loaded:log.loaded})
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
        if(jobs[k]&&s.job!==jobs[k]&&finished[k]===undefined) {
          finished[k]=s.lastBill&&s.lastBill!==bills[k]?s.time:null
        }
      }
      if(i===monthEnd) month=copies.map((s,k)=>{
        const job=jobs[k]
        const plan=job&&s.job===job?orderPlan(s,job):{load:finished[k]}
        return {...trialDelta(s,start[k],1),race:job&&deliveryRace(base,job,plan)}
      })
    }
    if(i===regular) results=months===1&&month?month:copies.map((s,k)=>trialDelta(s,start[k],months))
    if(closing) holiday=copies.map((s,k)=>({shipped:shipped[k],earned:s.network.holiday==='geliefert',mood:s.mood}))
    if(i%10===0) yield Math.floor(i/frames*100)
  }
  return {months,results,holiday,month}
}
