'use strict'

// A risk applies to the drive setting the pace, even when two operations share its motor.
function preventiveDrive(s,report) {
  if(s.remodel||s.incident||s.strike) return
  const machines=activeMachines(s)
  for(const drive of machines.concat(s.lines)) {
    const o=serviceMachine(s,drive)
    if(!o||!Number.isFinite(o.health)||o.health<=0||o.health>=25||o.buildUntil>s.time||serviceIssue(s,drive)) continue
    const own=machines.includes(drive)
    if(report.ranked.some(r=>r.level==='fault'&&r.lines.has(own?0:drive.id))) continue
    if(routineCoversWear(s,drive)) continue
    if(!own) {
      if(drive.remaining&&drive.state==='Läuft'&&drive.parts<6&&drive.crew.every(n=>n!=null)) return drive
      continue
    }
    if(!s.job||s.job.internal||o.state!=='Läuft'||!availableInputs(s,s.product)&&!s.feeder.qty) continue
    const {feed,pack,lift,cart}=report.capacity
    if(feed>Math.min(pack,lift,cart)) continue
    if(machines.length>1) {
      const rate=p=>pressAdvance(s,p,p===machines[0])
      if(machines.some(p=>rate(p)<rate(o))) continue
    }
    return drive
  }
}

// Track only maintenance and failures. The same physical asset must complete both lots.
function driveStopped(s,o,lot,dt,service,producing=false) {
  if(!o||!lot?.lotId||s.trial||s.design) return
  const key=machineKey(o)
  const log=s.driveStops??={}
  let entry=log[key]
  if(!entry||entry.lot!==lot.lotId) {
    entry=log[key]={line:o.lineId||0,lot:lot.lotId,service:0,failure:0,previous:entry?.previous}
  }
  entry[service?'service':'failure']+=dt
  if(service&&producing) entry.productionLost=(entry.productionLost||0)+dt
  if(producing) recordMarketStop(s,lot.product,service?'maintenance':'machine',dt)
}

function completeDriveRun(s,order) {
  if(!s.driveStops||!order.lotId) return
  const machines=order.line?[lineMachine(s,order.line)]:activeMachines(s)
  for(const [key,entry] of Object.entries(s.driveStops)) {
    const o=machineByKey(s,key)
    if(!o||o.removed) {delete s.driveStops[key];continue}
    if(!machines.includes(o)) continue
    if(entry.lot===order.lotId&&entry.service&&!entry.previous) {
      s.driveStops[key]={line:o.lineId||0,previous:{service:entry.service,failure:entry.failure,lot:entry.lot}}
    } else if(entry.previous&&entry.previous.lot!==order.lotId) {
      s.lastDriveCheck={key,month:s.month,before:entry.previous,after:{service:entry.service||0,failure:entry.failure||0,lot:order.lotId}}
      delete s.driveStops[key]
    } else delete s.driveStops[key]
  }
}

// Count one passage at a tile regardless of the number of frames the driver waits.
function crossingPass(s,vehicle) {
  if(!s.crossingLog||!employee(s,7)||s.incident||s.strike) return
  for(const r of s.crossingLog) {
    const near=Math.abs(vehicle.x-r.x-.5)<1&&Math.abs(vehicle.y-r.y-.5)<1.5
    if(near&&!r.near&&(!r.before||s.time>=r.until&&!s.remodel)) r.traffic++
    r.near=near
  }
}
function noteCrossing(s,body,w) {
  if(s.trial||s.design) return
  const x=Math.floor(body.x),y=Math.floor(body.y)
  const rows=s.crossingLog??=[]
  let r=rows.find(p=>p.x===x&&p.y===y)
  if(!r) {
    if(rows.length===12) rows.shift()
    rows.push(r={x,y,since:s.time,hits:0,traffic:1,near:true})
  }
  if(r.before&&(r.until>s.time||s.remodel)) return
  if(!r.before&&s.time-r.since>MONTH) Object.assign(r,{since:s.time,hits:0,traffic:1})
  r.hits++
  r.last=s.time
  r.witness=w.serial
}

// Only propose a legal barrier beside the actual encounter. A remote fence proves nothing here.
const crossingPlans=new WeakMap()
function crossingPlan(s) {
  if(!s.crossingLog||!s.job||s.remodel||s.incident||s.strike||!employee(s,7)||
    s.checks.some(c=>c.authority==='Gewerbeaufsicht'&&c.due>s.month)||s.lost) return
  for(const r of s.crossingLog) {
    if(r.hits<2||r.before||s.time-r.last>MONTH||r.x<4||r.x>11||Math.abs(r.y-10)>1||
      !s.workers.some(w=>w.serial===r.witness&&fitForDuty(w))) continue
    const low=Math.max(4,Math.min(9,r.x-1))
    const cached=crossingPlans.get(r)
    if(cached?.revision===s.revision&&cached.money===s.money) {
      if(cached.plan) return cached.plan
      continue
    }
    let plan
    for(const y of r.y===10?[9,11]:[r.y]) {
      const fence=layout({...s,rot:0},'fence',[low,y],[low+2,y])
      if(fence.issue||!fence.cells.length) continue
      const draft=newRemodel(s)
      if(editRemodel(draft,{kind:'add',cells:fence.cells})||reviewRemodel(draft).issue) continue
      plan={...fence,spot:r}
      break
    }
    crossingPlans.set(r,{revision:s.revision,money:s.money,plan})
    if(plan) return plan
  }
}
function startCrossingCheck(s,q) {
  for(const r of s.crossingLog||[]) {
    if(r.hits<2||r.before||s.time-r.last>MONTH) continue
    if(!q.added.some(o=>['fence','path'].includes(o.type)&&Math.abs(o.x-r.x)<=1&&Math.abs(o.y-r.y)<=1)) continue
    r.before={hits:r.hits,traffic:r.traffic}
    r.until=s.time+q.duration
    r.hits=r.traffic=0
    r.near=true
  }
}
function observeCrossings(s) {
  if(!s.crossingLog) return
  for(const r of s.crossingLog) {
    if(!r.before||s.time<r.until||s.remodel||r.traffic<Math.max(2,r.before.traffic)) continue
    s.lastCrossingCheck={x:r.x,y:r.y,month:s.month,before:r.before,after:{hits:r.hits,traffic:r.traffic}}
    delete r.before
    r.since=s.time
    r.hits=r.traffic=0
  }
}

// Compare like shifts. Moving material to a third bench or changing the crew starts a new sample.
function shiftCrew(s,lot) {
  const members=lot===s.job?s.posts:lot.crew
  return [s.hours,...members,...(lot===s.job?reservePackers(s).map(w=>w.serial):[])].join(',')
}
function bufferChoice(s,r) {
  if(!s.job||r.line||r.part||s.job.internal||s.remodel||s.incident||s.strike||s.demand<=0||
    !['pack','cart'].includes(r.stage)||!['busy','overload','out'].includes(r.kind)||!r.repeats||
    !s.waiting||s.job.qty<=packedOnLine(s,s.job)||!employee(s,2)) return false
  if(!activeStations(s).some(p=>p.state==='Ausgabe voll')||!mainTransit(s)) return false
  const parts=stockForecast(s,s.product)
  if(parts.needed&&!parts.qty||missingParts(s,s.product,0).length) return false
  return true
}

// A patent is worth discussing only while there is an affected product, a market and room for counsel.
function patentUse(s,key) {
  const office=s.patents,c=office?.cases[key]
  if(!c||s.lost||patentState(s,c)!=='idea'||publicPatentDraft(s,key,c)||s.demand<=0) return
  const type=key.slice(1)
  const tech=key[0]==='p'?productTech(+type):key[0]==='t'?+type:null
  if(tech!=null&&standardTechnology(s,tech)) return
  const lots=[s.job,...s.orderQueue,...s.lines.filter(l=>l.remaining)].filter(o=>o&&!o.internal)
  const relevant=id=>key[0]==='p'?id===+type:key[0]==='m'?
    ['bench','press'].includes(type)||plantTools(id).includes(type):
    Object.entries(patentStages).some(([stage,ids])=>ids.includes(tech)&&(stage!=='parts'||partLists[id].length))
  const id=lots.find(o=>relevant(o.product))?.product
  if(id==null||!s.skills.includes(id)) return
  const hire=office.lawyers<=patentWorkload(s)
  if(hire&&office.lawyers===lawyers.length) return
  const cost=patentCost(key)+(hire?lawyerFee+patentReview*lawyerWage:0)
  const left=bankAmount(s.money-cost-investmentReserve(s))
  if(left<0) return
  const grant=s.month+patentReview,expiry=grant+patentTerm
  const capacity=Math.floor(Math.min(demandFor(s,id),productionPace(s,id).rate))
  const headStart=key[0]==='p'?Math.min(patentTerm,Math.max(0,releaseMonth(research[id][1])-grant)):0
  const rate=key[0]==='p'?(.12*patentTerm-.08*headStart):.15*patentTerm
  const value=key[0]==='p'?s.prices[id]:Math.max(0,s.prices[id]-s.materials[id])
  if(capacity*rate*value<=cost) return
  return {key,id,cost,left,hire,grant,expiry,capacity}
}

function recordExclusiveDelivery(s,order) {
  const key='p'+order.product
  if(order.internal||!order.qty||!patentActive(s,key)) return
  const c=s.patents.cases[key]
  c.firstDelivery??={month:s.month,qty:order.qty}
}

// These are observations only. An older save can start measuring at the next real encounter.
function restoreFloorAdvice(s) {
  const count=n=>Number.isSafeInteger(n)&&n>=0
  const time=n=>Number.isFinite(n)&&n>=0
  const spot=r=>r&&count(r.x)&&count(r.y)&&r.x<64&&r.y<64
  const traffic=r=>r&&count(r.traffic)&&count(r.hits)
  const stop=r=>r&&count(r.lot)&&time(r.service)&&time(r.failure)&&
    (r.productionLost===undefined||time(r.productionLost)&&r.productionLost<=r.service)
  const recent=r=>count(r?.month)&&r.month<=s.month
  if(!Array.isArray(s.crossingLog)||s.crossingLog.length>12||!s.crossingLog.every(r=>
    spot(r)&&traffic(r)&&time(r.since)&&time(r.last)&&r.last<=s.time&&count(r.witness)&&
    (!r.before||traffic(r.before)&&time(r.until)))) delete s.crossingLog
  const cross=s.lastCrossingCheck
  if(!recent(cross)||!spot(cross)||!traffic(cross.before)||!traffic(cross.after)) delete s.lastCrossingCheck
  const keyOk=k=>/^a[1-9]\d*$/.test(k)&&!!machineByKey(s,k)
  if(s.driveStops) {
    if(typeof s.driveStops!=='object'||Array.isArray(s.driveStops)) delete s.driveStops
    else for(const [k,r] of Object.entries(s.driveStops)) {
      if(!keyOk(k)||!r||!count(r.line)||r.previous&&!stop(r.previous)||(!r.previous||r.lot!=null)&&!stop(r)) delete s.driveStops[k]
    }
  }
  const check=s.lastDriveCheck
  if(!recent(check)||!keyOk(check.key)||!stop(check.before)||!stop(check.after)) delete s.lastDriveCheck
  const saving=s.supplySaving
  if(!recent(saving)||!count(saving.id)||!products[saving.id]||![saving.qty,saving.cost,saving.other].every(count)||
     saving.cost>=saving.other) delete s.supplySaving
  for(const p of supplierPurchases(s)) {
    const alt=p.alternative
    if(alt&&(!count(alt.vendor)||!vendors[alt.vendor]||!count(alt.cost)||!time(alt.until))) delete p.alternative
  }
  for(const c of Object.values(s.patents?.cases||{})) {
    const d=c.firstDelivery
    if(d&&(!recent(d)||!count(d.qty)||c.filed==null||d.month<c.filed+patentReview||
      d.month>=c.filed+patentReview+patentTerm)) delete c.firstDelivery
  }
}
