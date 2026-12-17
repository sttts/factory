'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=`
  let s=startShift(undefined,0,112350)
  arrangeWorkshop(s,0)
  s.autoBuy=false
  const advance=seconds=>{for(let i=0;i<60*seconds;i++) tick(s,step/secondsPerDay)}
  function openingPlan() {
    const plan=newRemodel(s)
    const issue=editRemodel(plan,{kind:'door',y:6})
    if(issue) throw Error(issue)
    plan.result=reviewRemodel(plan)
    return plan
  }
  function act(action,plan) {
    if(action==='door') applyRemodel(s,plan.draft,plan.result)
    else {
      startComparison(s)
      sharedBreaks(s,false)
    }
    rememberPassage(s,action)
  }
`

// The untouched control is the same signed order, not an earlier month or a different founder.
for(const [action,when,before,after,shipped] of [
  ['door',0,0,10,28],['stagger',0,0,12,30],['door',32,12,16,26]
]) test(action+' at second '+when+' earns the first choice only on measured deliveries, including reload',()=>{
  const results=model(`
    ${workshop}
    advance(${when})
    const plan=openingPlan()
    const preview=${action==='door'&&when===0}
    if(preview) {
      const prior=serialize(s)
      const trial=planTrial(plan)
      let step
      do {step=trial.next()} while(!step.done)
      if(prior!==serialize(s)||step.value.month[0].delivered!==${before}) throw Error('A preview changed the workshop')
    }
    act('${action}',plan)
    if(s.careerChoice||!!s.passageCheck.control===preview) throw Error('Wrong source for the control')
    advance(9)
    s=deserialize(serialize(s))
    if(s.careerChoice||!s.passageCheck) throw Error('A click is not an improvement')
    advance(${121-when-9})
    const loaded=s.delivered
    s=deserialize(serialize(s))
    advance(32)
    const proof=s.careerChoices.layout
    ;[loaded,proof.action,proof.before,proof.after,proof.span,proof.lotId===s.job.lotId,
      s.careerChoice.key,s.guideTarget.key,!!s.achievements.gain,!!s.passageCheck]
  `)
  assert.deepEqual([...results],[shipped,action,before,after,60,true,'layout','paidStreak',before>0,false])
})

test('delegated, reverted, unrelated and damaged changes cannot complete a personal layout decision',()=>{
  const flags=model(`
    ['delegated','undo','replacement','demand','damaged'].map(mode=>{
      ${workshop}
      sharedBreaks(s,false,mode!=='delegated')
      if(mode==='undo') sharedBreaks(s,true)
      if(mode==='replacement') {
        delete s.job.lotId
        ensureLot(s,s.job,'manual')
      }
      if(mode==='demand') s.demand+=2
      if(mode==='damaged') {
        s.passageCheck.control.passageCheck={}
        s=deserialize(serialize(s))
      }
      advance(1)
      const next=mode==='undo'?'layout':'paidStreak'
      return !s.passageCheck&&!s.careerChoice&&!careerDone(s,'gain')&&s.guideTarget.key===next
    })
  `)
  assert.deepEqual([...flags],[true,true,true,true,true])
})
