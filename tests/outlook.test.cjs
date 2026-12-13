const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a pinned product or process is per company and survives reload without buying anything',()=>{
  const results=model(`
    const a=startShift(),b=startShift()
    const before=serialize(a)
    setResearchGoal(a,productTech(24))
    const copy=deserialize(serialize(a))
    const pinned=copy.researchGoal
    setResearchGoal(copy,16)
    setResearchGoal(copy,300)
    const process=deserialize(serialize(copy)).researchGoal
    setResearchGoal(a)
    const bad=[-1,null,72,1.1,'9'].every(value=>{
      const data=JSON.parse(before)
      data.state.researchGoal=value
      try {deserialize(JSON.stringify(data));return false} catch {return true}
    })
    ;[pinned,productTech(24),process,serialize(a)===before,b.researchGoal,bad]
  `)
  assert.deepEqual([...results],[34,34,16,true,undefined,true])
})

test('all paths schedule one lab and apply the actual quote at each future date',()=>{
  const errors=model(`
    const s=startShift()
    s.money=1000000
    const errors=[]
    for(const ahead of [true,false]) for(const id of techniques.keys()) {
      patentOffice(s).ahead=ahead
      const plan=researchGoalPlan(s,id)
      const seen=new Set()
      const sim={...s,skills:s.skills.slice(),network:{...s.network,upgrades:[]}}
      let cost=0,work=0,clock=s.month
      for(const step of plan.steps) {
        const k=step.id
        if(seen.has(k)) errors.push([id,k,'duplicate'])
        seen.add(k)
        sim.month=step.start
        adoptStandards(sim)
        if(step.public) {
          if(!standardTechnology(sim,k)||step.cost||step.work) errors.push([id,k,'standard'])
        } else {
          if(clock>step.start||techIssue(sim,k)||step.cost!==researchQuote(sim,k).cost||step.work!==labDuration(sim,k))
            errors.push([id,k,clock,step.start,techIssue(sim,k)])
          grantTechnology(sim,k)
          cost+=step.cost
          work+=step.work
          clock=step.end
        }
      }
      if(!hasTech(sim,id)||plan.cost!==cost||plan.work!==work||plan.total!==plan.wait+work) errors.push([id,'totals'])
    }
    errors
  `)
  assert.deepEqual([...errors],[])
})

test('ongoing research reserves the lab, public knowledge and acquired plans revise the estimate',()=>{
  const results=model(`
    const s=startShift()
    setResearchGoal(s,productTech(10))
    const original=researchGoalPlan(s)
    learn(s,1)
    const busy=researchGoalPlan(s)
    s.network.dossiers=[10]
    const discounted=researchGoalPlan(s)
    const during=s.research.remaining
    grantTechnology(s,productTech(9))
    const shorter=researchGoalPlan(s)
    s.month=releaseMonth(standardYear(productTech(10)))
    adoptStandards(s)
    const done=researchGoalPlan(s)
    ;[original.next,original.cost,busy.total-original.total,busy.steps[0].cost,discounted.cost<busy.cost,
      s.research.remaining===during,shorter.cost<discounted.cost,done.total,done.cost,done.next]
  `)
  assert.deepEqual([...results],[19,190,2,0,true,true,true,0,0,undefined])
})
