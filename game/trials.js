'use strict'

// One reading per day is enough for the previous month's baseline. Count main-line shipments
// at the forklift, so a new order, component sale or external delivery cannot reset the counter.
function measureLine(s) {
  const log=s.lineLog??={loaded:0,days:[]}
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
  const {loaded,days,refit}=s.lineLog||{}
  const reading=entry=>Number.isSafeInteger(entry?.loaded)&&entry.loaded>=0&&entry.loaded<=loaded&&
    Number.isInteger(entry.product)&&!!products[entry.product]&&Number.isFinite(entry.time)&&entry.time>=0&&entry.time<=s.time
  if(!Number.isSafeInteger(loaded)||loaded<0||!Array.isArray(days)||days.length>MONTH+1||!days.every(reading)) return false
  return refit===undefined||reading(refit)&&Number.isFinite(refit.prior)&&refit.prior>=0&&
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

// Freeze the signed backlog in every copy. A faster layout must not win by accepting a different
// buyer at a different price after the month changes. Side lines finish their accepted lots.
function trialCopies({base,draft,result:q}) {
  const doorOnly=base.talks&&q.doorsAdded.length===1&&!q.added.length&&!q.sales.length&&!q.fees&&q.cost===DOOR_COST
  const copies=Array.from({length:doorOnly?3:2},()=>structuredClone(base))
  applyRemodel(copies[1],draft,q)
  for(const s of copies) {
    s.autoOrder=false
    s.trial=true
    for(const l of s.lines) l.next=Infinity
  }
  if(doorOnly) copies[2].talks=false
  return copies
}
