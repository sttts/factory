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
    legacyPickup(s)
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
  assert.deepEqual([...results],[shipped,action,before,after,60,true,'layout','layout',before>0,false])
})

// The dispatcher can finish the lesson before there is enough history for a valid comparison.
for(const first of ['door','stagger']) test(first+' first, both workshop changes survive reload and only a finished doorway counts',()=>{
  const results=model(`
    ${workshop}
    advance(22)
    const snapshot=()=>[s.guideTarget.key,passageCount(s),openDoorCount(s),s.talks]
    const before=snapshot()
    act('${first}',openingPlan())
    advance(1)
    s=deserialize(serialize(s))
    const partial=snapshot()
    if('${first}'==='door') sharedBreaks(s,false)
    else act('door',openingPlan())
    advance(1)
    s=deserialize(serialize(s))
    const building=snapshot()
    advance(10)
    s=deserialize(serialize(s))
    ;[before,partial,building,snapshot(),!!s.passageCheck,!!s.careerChoice]
  `)
  assert.deepEqual(structuredClone(results),[
    ['layout',0,1,true],['layout',first==='door'?0:1,1,first==='door'],
    ['layout',1,1,false],['paidStreak',2,2,false],false,false
  ])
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
      const next=mode==='replacement'?'paidStreak':'layout'
      return !s.passageCheck&&!s.careerChoice&&!careerDone(s,'gain')&&s.guideTarget.key===next
    })
  `)
  assert.deepEqual([...flags],[true,true,true,true,true])
})
