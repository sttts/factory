'use strict'

// Keep the existing floor log as the only clock and source of waiting times. A new lot,
// a gap in observation or a different release rule starts a fresh comparison window.
function packingRelease(s) {
  if(s.runout||!s.job?.lotId||s.trial||s.design||s.lost||careerDone(s,'buffer')||
     s.productionMode!=='rope'&&!useJit(s)||packedOnLine(s,s.job)>=s.job.qty) return
  const stage=paceSetter(s)
  if(stage!=='cart'&&stage!=='pack') return
  const target=releaseLimit(s,stage)-stages[stage].lead
  return {stage,target,mode:s.productionMode,lotId:s.job.lotId,product:s.product}
}

function sameRelease(a,b) {
  return a&&b&&a.lotId===b.lotId&&a.product===b.product&&a.mode===b.mode&&a.stage===b.stage&&a.target===b.target
}

function logPackingRelease(s,prior) {
  const reading=packingRelease(s)
  if(!reading) return
  const log=s.floorLog
  const carry=prior?.at===log.at-1&&sameRelease(reading,prior.release)
  log.release={...reading,since:carry?prior.release.since:log.at}
}

// The two main tables draw from one rack. Never add two idle half-days for the same empty rack.
// Keep both time at work and actual packs to reject an apparent gain caused by absence or a stoppage.
function packingMonth(s) {
  const {machines,rates}=s.floorLog
  const tables=mainTables(s).map(o=>machines[shiftKey(s,o)])
  const rate=rates[0]
  if(tables.some(log=>log?.length!==reviewSeconds)||rate?.product!==s.product||rate.points.length!==reviewSeconds) return
  let wait=0,work=0
  for(let i=0;i<reviewSeconds;i++) {
    if(tables.some(log=>log[i]==='s')) wait++
    else if(tables.some(log=>log[i]==='w')) work++
  }
  return {wait,work,qty:rate.points.reduce((n,a)=>n+a,0)}
}

// The cart cannot help when raw materials are missing or the release point is already at capacity.
function packingOpportunity(s) {
  const release=packingRelease(s)
  const log=s.floorLog
  if(!sameRelease(release,log?.release)||log.at!==problemSecond(s.time)||log.at-log.release.since<reviewSeconds||
    stoppage(s)||!activeMachines(s).some(o=>log.machines[shiftKey(s,o)]?.includes('h'))) return
  const option=reserveOptions(s).options.find(([n])=>n>release.target)
  if(!option) return
  const before=packingMonth(s)
  if(!before?.qty||!before.work||before.wait<secondsPerDay||s.job.qty-packedOnLine(s,s.job)<=before.qty) return
  return {...release,beforeWait:before.wait,beforeWork:before.work,beforeQty:before.qty,option}
}

function packingBufferGoal(s) {
  const test=s.packingTrial
  const current=test&&sameRelease(test,packingRelease(s))
  const pending=current&&test.afterWait==null
  const pinned=current&&s.guideTarget?.key==='buffer'
  if(!pending&&!pinned&&!packingOpportunity(s)) return null
  const score=pending?Math.floor(s.time-test.time)+' / '+MONTH+' Tage':'0 / 1'
  return {key:'buffer',score,product:s.product}
}

// Only the player's main-line control can start a trial. Equivalent labels are the same setting.
function setProductionReserve(s,line,size) {
  if(!['auto','small','normal','large'].includes(size)) return
  const before=!line&&packingOpportunity(s)
  if(size==='auto') delete (line||s).reserveSize
  else (line||s).reserveSize=size
  if(line) return
  const current=packingRelease(s)
  if(s.packingTrial&&!sameRelease(s.packingTrial,current)) delete s.packingTrial
  if(before&&current?.target>before.target) {
    const {target:fromTarget,beforeWait,beforeWork,beforeQty}=before
    s.packingTrial={...current,time:s.time,fromTarget,beforeWait,beforeWork,beforeQty}
  }
}

function finishPackingTrial(s) {
  const t=s.packingTrial
  if(s.trial||s.design||s.lost) return
  const log=s.floorLog
  if(!log||log.at>problemSecond(t.time)&&!sameRelease(t,log.release)) {
    delete s.packingTrial
    return
  }
  if(t.afterWait!=null||s.time+1e-8<t.time+MONTH) return
  delete s.packingTrial
  if(log.at!==problemSecond(s.time)||!sameRelease(t,packingRelease(s))||log.at-log.release.since+1<reviewSeconds) return
  const after=packingMonth(s)
  if(!after) return

  // Time off shift cannot substitute for waiting. Each half-day saved must show up as work.
  if(after.wait>=t.beforeWait||after.work+after.wait<t.beforeWork+t.beforeWait||after.qty<t.beforeQty) {
    t.afterWait=after.wait
    s.packingTrial=t
    return
  }
  careerFirst(s,'buffer',{product:t.product,lotId:t.lotId,stage:t.stage,fromTarget:t.fromTarget,toTarget:t.target,
    beforeWait:t.beforeWait,afterWait:after.wait})
}

// Missing measurements in older saves simply require another observed month.
function restorePackingTrial(s) {
  const log=s.floorLog
  const t=s.packingTrial
  const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
  if(log?.release&&(!valid(log.at,0,problemSecond(s.time))||!valid(log.release.since,0,log.at))) delete log.release
  if(!t) return
  if(!sameRelease(t,packingRelease(s))||!log||!Number.isFinite(t.time)||t.time<0||t.time>s.time||
    !valid(t.beforeWait,secondsPerDay,reviewSeconds)||!valid(t.beforeWork,1,reviewSeconds-t.beforeWait)||
    !valid(t.beforeQty,1,s.job.qty)||!valid(t.fromTarget,1,t.target-1)||
    (t.afterWait==null?s.time>=t.time+MONTH:!valid(t.afterWait,0,reviewSeconds))) delete s.packingTrial
}
