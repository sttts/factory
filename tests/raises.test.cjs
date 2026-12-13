const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a voluntary offer affects one payslip once and follows a transfer, overtime and a save',()=>{
  const flags=model(`
    const s=startShift(),w=employee(s,0)
    s.wage=104.25
    s.hours=10
    const cash=s.money,before=payroll(s),old=serialize(s)
    const quote=raiseQuote(s,w,'raise3')
    const free=old===serialize(s)
    s.workers.reverse()
    const applied=grantRaise(s,w,quote)
    const first=monthlyWage(s,w)
    const again=grantRaise(s,w,quote)
    const rest=s.workers.every(a=>a===w||a.wage===2&&!a.lastRaise)
    assignJob(s,w,'Lager')
    const copy=deserialize(serialize(s)),paid=copy.workers.find(a=>a.serial===w.serial)
    const result=[free,applied,first,!again,rest,copy.money===cash,bankAmount(payroll(copy)-before),paid.job,
      paid.lastRaise.month,paid.lastRaise.extra,paid.lastRaise.voluntary,paid.goodwill,paid.wage===w.wage]
    copy.hours=8
    const next=payroll(copy)
    result.push(monthlyWage(copy,paid))
    monthEnd(copy)
    const slips=copy.ledger.filter(e=>e.reason==='Löhne')
    ;[...result,slips.length,slips[0].amount===-next]
  `)
  assert.deepEqual([...flags],[true,true,4.25,true,true,true,1.5,'Lager',0,1.5,true,16,true,3.22,1,true])
})

test('stale or unsigned offers cannot change wages, even in a tab resuming the same save',()=>{
  const flags=model(`
    const tests=[
      (s,w)=>s.wage=115,(s,w)=>s.hours=7,(s,w)=>w.wage+=.5,(s,w)=>s.month++,(s,w)=>w.ability++,
      (s,w)=>w.serial++,(s,w)=>assignJob(s,w,'Versand'),(s,w)=>giveNotice(s,w.serial),
      (s,w)=>s.workers.splice(0,1,{...w}),(s,w)=>s.lost=true
    ]
    const flags=tests.map(change=>{
      const s=startShift(),w=s.workers[0],quote=raiseQuote(s,w,'raise')
      change(s,w)
      const before=serialize(s)
      return !grantRaise(s,w,quote)&&serialize(s)===before
    })
    const s=startShift(),w=s.workers[0],q=raiseQuote(s,w,'raise'),copy=deserialize(serialize(s))
    ;[...flags,!grantRaise(copy,copy.workers[0],q),!grantRaise(s,w),!raiseQuote(s,w,'decline'),
      !grantRaise(s,s.workers[1],q),!raiseQuote(s,s.applicants[0],'raise')]
  `)
  assert.ok(flags.every(Boolean))
})

test('a better paid recruit, completed course or real approach can justify one personal request',()=>{
  const flags=model(`
    const s=startShift(),w=employee(s,0)
    tick(s)
    s.month=8
    for(const a of s.workers) a.wage=startingWage(a.ability)
    const quiet=!staffDemand(s)
    const recruit={...candidate(s),job:'Fertigung',wage:3.5,ability:w.ability}
    s.workers.push(recruit)
    const ask=staffDemand(s)
    recruit.ability++
    const different=!payComparison(s,w)
    recruit.ability--
    giveNotice(s,recruit.serial)
    const leaving=!payComparison(s,w)
    w.ability++
    w.advancement={month:s.month,level:w.ability}
    const promotion=staffDemand(s)?.cause
    w.wage=startingWage(w.ability)
    s.mood=30
    w.goodwill=-15
    s.network.approach={serial:w.serial,due:s.month+2}
    const rival=staffDemand(s)?.cause
    delete s.network.approach
    ;[quiet,ask.cause,ask.peer===recruit,ask.speaker===w.serial,different,leaving,promotion,rival,!staffDemand(s)]
  `)
  assert.deepEqual([...flags],[true,'newcomer',true,true,true,true,'promotion','rival',true])
})

test('a resolved request cannot cost trust, cash or a second raise on the stairs or upstairs',()=>{
  const flags=model(`
    function visit(phase) {
      const s=startShift()
      tick(s)
      s.wage=75
      const t=staffDemand(s)
      s.briefings={next:0,heard:[],count:0,bonuses:0,deferred:t.key,current:{phase,key:t.key,serial:t.speaker,start:s.time}}
      return s
    }
    const result=[]
    for(const phase of ['walk','climb','knock','talk']) {
      const s=visit(phase),v=s.briefings.current,w=briefingWorker(s,v),q=raiseQuote(s,w,'raise2')
      w.request={key:'wage',month:s.month}
      result.push(grantRaise(s,w,q),!w.request,w.heard,!concerns.wage.open(s,w))
      if(phase==='climb') {
        result.push(v.phase==='climb')
        s.time+=stairDays
        advanceBriefings(s)
      }
      result.push(!s.briefings.deferred,!staffDemand(s),!answerBriefing(s,'decline'),
        !answerBriefing(s,'raise2',q),w.goodwill===12,phase==='walk'?!s.briefings.current:v.phase==='return')
    }
    const s=visit('talk'),v=s.briefings.current,w=briefingWorker(s,v)
    const q=raiseQuote(s,w,'raise2')
    s.hours=9
    result.push(!answerBriefing(s,'raise2',q),!answerBriefing(s,'raise2'),v.phase==='talk')
    s.wage=150
    result.push(!answerBriefing(s,'decline'),answerBriefing(s,'resolved'),v.phase==='return',!w.goodwill,!w.lastRaise)
    result
  `)
  assert.ok(flags.every(Boolean))
})

test('personal morale, trust and refusal facts survive reload without changing team morale',()=>{
  const result=model(`
    const s=startShift()
    tick(s)
    s.wage=75
    const t=staffDemand(s)
    s.briefings={next:0,heard:[],count:0,bonuses:0,current:{phase:'talk',key:t.key,serial:t.speaker,start:s.time}}
    const actions=[]
    for(const action of ['raise','raise2','raise3','decline']) {
      const copy=deserialize(serialize(s)),w=briefingWorker(copy,copy.briefings.current),before=rapport(copy,w)
      const expected=rapport(copy,{...w,...payResponse(copy,w,action,false)})
      if(!answerBriefing(copy,action,raiseQuote(copy,w,action))) throw Error(action)
      const loaded=deserialize(serialize(copy)),a=briefingWorker(loaded,loaded.briefings.current),after=rapport(loaded,a)
      const direction=action==='decline'?-1:1
      actions.push(after.trust===expected.trust,after.mood===expected.mood,loaded.mood===s.mood,
        (after.mood-before.mood)*direction>0,(after.trust-before.trust)*direction>0,
        action==='decline'?a.payRefused===s.month:a.lastRaise.voluntary===false)
    }
    actions
  `)
  assert.ok(result.every(Boolean))
})

test('retirement appointments respect the staffing mandate and share the existing exception report',()=>{
  const flags=model(`
    const s=startShift(),w=s.workers[0]
    s.month=420
    s.time=s.month*MONTH
    appointExecutive(s,0,'production',1)
    setMandate(s,0,'staff',2)
    const unit=managementUnit(s,0)
    unit.policy.wage=2
    labourMonth(s)
    const cash=s.money
    runExecutives(s)
    const pending=executiveExceptions(s).filter(q=>q.role==='staff')
    const held=s.workers.length===8&&!s.workers.includes(w)
    const copy=deserialize(serialize(s))
    const [q]=executiveExceptions(copy).filter(q=>q.role==='staff')
    const approved=executeProposal(copy,q,true)
    runExecutives(copy)
    ;[held,pending.length,q.issue,approved,copy.workers.length,copy.money===cash,!executeProposal(copy,q,true),
      copy.management.reports[0].wage===q.cost,managementPolicy(copy,0).wage,executiveExceptions(copy).length]
  `,['management-ui'])
  assert.deepEqual([...flags],[true,1,'Lohn je Neubesetzung',true,9,true,true,true,2,0])
})

test('old workers load without a pay history, invalid raises and future refusals do not',()=>{
  assert.equal(model("deserialize(serialize(startShift())).workers[0].lastRaise"),undefined)
  for(const entry of ["lastRaise={month:0,extra:3,voluntary:true}","lastRaise={month:1,extra:1,voluntary:false}",
    "lastRaise={month:0,extra:1,voluntary:'yes'}","payRefused=1"]) {
    assert.throws(()=>model(`
      const s=deserialize(serialize(startShift()))
      s.workers[0].${entry}
      deserialize(serialize(s))
    `))
  }
})
