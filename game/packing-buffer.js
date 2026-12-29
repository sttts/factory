'use strict'

function setProductionReserve(s,line,size) {
  if(size==='auto') delete (line||s).reserveSize
  else if(Object.hasOwn(pacingDays,size)) (line||s).reserveSize=size
}

// Did the normal line-wide loading rule leave enough time for a smaller trip?
function packingOpportunity(s) {
  if(!s.job||s.strike||s.incident||s.setup||s.runout||s.cart.stopped||mainTransit(s)||s.waiting) return
  const key=meterLine(s.job)
  const start=Math.max(s.time-MONTH,s.job.started||0,s.controlChange?.time||0)
  const load=outputPickup(s,null)
  if(!load.minimum||load.space<load.minimum||load.take) return
  const rows=s.lineMeters?.days||[]
  const now=problemSecond(s.time)
  let wait=0,late
  for(let i=rows.length-1;i>=0&&rows[i].day>problemSecond(start);i--) {
    const {day,values:v}=rows[i]
    if(!v.observed||!v[key+'ticks']) break
    if(day===now-wait&&v[key+'cart:rule']) wait++
    if(!late&&v[key+'lateSlot']) late={due:v[key+'lateSlot'],ready:day/secondsPerDay}
  }
  if(!wait&&!late||!carrierAvailable(s)) return

  // Recheck the shared rack between samples. A shift or break can end the wait immediately.
  const current={}
  readLineStock(s,current)
  if(!current[key+'tableWait']) return
  if(wait&&!s.routesPolicy?.cart&&load.minimum>1&&load.ready) return {wait,load}
  if(!late||s.productionMode!=='rope'||!['cart','pack'].includes(s.drum)) return
  const plan=releaseSchedule(s)
  if(!canAdvanceRelease(s,plan,load)||late.ready<=late.due||late.ready>late.due+1) return
  return {...late,drum:s.drum,protection:plan.protection}
}

function carrierAvailable(s) {
  return Number.isFinite(pickupJourney(s,null))
}

// A larger buffer can advance the start even if rounding leaves the piece count unchanged.
function canAdvanceRelease(s,plan,load) {
  const missing=load.minimum-load.ready
  return plan.protection<3&&plan.rate>0&&!plan.incoming&&plan.stock<plan.target+plan.batch&&
    readySets(s)>=missing&&branchSchedule(s,null,plan).every(b=>!b.needed||b.stock>=missing)
}

// Follow a scheduled slot from a release hold to an actual pickup opportunity or delivery.
// A gap in staffing, available material or destination space invalidates the comparison.
function observePackingSlot(s,key,values,starved,pickup) {
  if(!['cart','pack'].includes(s.drum)||s.reserveSize==='large'||s.cart.stopped) return
  const now=problemSecond(s.time),slot=key+'slotDue'
  const prior=s.lineMeters?.days.slice(-3).find(r=>r.day===now-1)?.values
  const due=prior?.[slot]
  const since=Math.max(s.job.started||0,s.controlChange?.time||0)
  const tracking=due&&now-1>problemSecond(since)&&s.time<=due+1
  const moving=mainTransit(s)
  if(tracking&&(s.drum==='cart'?pickup||moving:s.waiting)) {
    if(s.time>due) values[key+'lateSlot']=due
    return
  }
  if(!starved) return
  if(moving) {
    if(tracking) values[slot]=due
    return
  }
  const load=outputPickup(s,null)
  if(!load.minimum||load.space<load.minimum||!carrierAvailable(s)) return
  const status=activeStations(s).map(o=>o.state)
  if(status.some(v=>!['Läuft','Wartet auf Freigabe','Wartet auf Teile'].includes(v))) return
  if(tracking) values[slot]=due
  else if(status.includes('Wartet auf Freigabe')) {
    const plan=releaseSchedule(s)
    if(plan.due>s.time&&plan.due<=s.time+1&&canAdvanceRelease(s,plan,load)) values[slot]=plan.next
  }
}
