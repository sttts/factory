'use strict'

// Pin the destination, never the estimate. A new recruit or a takeover may change the route.
function setResearchGoal(s,id) {
  if(s.lost) return
  if(id===undefined) delete s.researchGoal
  else if(Number.isInteger(id)&&techniques[id]) s.researchGoal=id
}

// Compare plans on the same calendar. Each settlement can advance only the occupied laboratory.
function researchGoalPlan(s,id=s.researchGoal,ahead=s.patents?.ahead) {
  if(!Number.isInteger(id)||!techniques[id]) return
  const path=researchPath(s,id).steps
  const opening=k=>releaseMonth(researchYear(s,k,ahead))
  const standard=k=>releaseMonth(standardYear(k))
  const known=new Set()
  const pending=new Set(path)
  for(const k of path) for(const parent of requirements(k)) if(hasTech(s,parent)) known.add(parent)

  // A prerequisite that will be public before its first use never needs a paid experiment.
  const needed=new Set([id])
  for(const k of [...path].reverse()) if(needed.has(k)) {
    for(const parent of requirements(k)) if(opening(k)<standard(parent)) needed.add(parent)
  }
  const steps=[]
  let cost=0,work=0,clock=s.month
  if(pending.size&&s.research) {
    const current=s.research.id
    const end=Math.min(clock+labDuration(s,current),standard(id))
    steps.push({id:current,start:clock,end,cost:0,work:end-clock,wait:0,running:true})
    pending.delete(current)
    work+=end-clock
    clock=end
  }

  // Free releases on other branches may overlap paid work. Only idle months count as waiting.
  while(pending.size) {
    let pick,at=Infinity,free=false
    for(const k of pending) {
      const start=!needed.has(k)||requirements(k).some(parent=>pending.has(parent))?Infinity:Math.max(clock,opening(k))
      const release=standard(k)
      if(release<=start&&release<at) {pick=k;at=release;free=true}
      if(start<release&&start<at) {pick=k;at=start;free=false}
    }
    const now=Object.assign(Object.create(s),{month:at})
    const duration=free?0:labDuration(now,pick)
    const end=at+duration
    if(!free&&end>=standard(pick)) {
      needed.delete(pick)
      continue
    }
    const quote=free?null:researchQuote(now,pick)
    steps.push({id:pick,start:at,end,cost:quote?.cost||0,work:duration,wait:Math.max(0,at-clock),public:free,quote})
    pending.delete(pick)
    cost+=quote?.cost||0
    work+=duration
    clock=Math.max(clock,end)
  }
  const total=clock-s.month
  const next=steps.find(step=>!step.public&&!step.running)?.id
  return {id,next,cost,wait:total-work,work,total,steps,known:[...known],end:clock}
}
