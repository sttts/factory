const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a free preview preserves legacy levels, the payroll, personal agreements and the ledger',()=>{
  const results=model(`
    const amounts=[]
    for(const wage of [75,125,150,108.16]) {
      const s=startShift()
      Object.assign(s,{wage,hours:10})
      const loaded=deserialize(serialize(s))
      const before=serialize(loaded)
      const review=payReview(loaded,115)
      if(!payPanel(loaded,{payReview:review}).includes(wagePercent(wage))||serialize(loaded)!==before) throw Error(wage)
      const next=forecastCash(loaded,review.monthly).next
      const mood=nextPayMood({...loaded,month:1,money:next,wage:115})
      if(!applyPayLevel(loaded,review)||applyPayLevel(loaded,review)||loaded.money!==s.money||loaded.ledger.length) throw Error(wage)
      if(loaded.workers.some(w=>w.wage!==2)||monthlyWage(loaded,loaded.workers[0])!==3.04) throw Error('contract')
      monthEnd(loaded)
      const payrolls=loaded.ledger.filter(l=>l.reason==='Löhne')
      if(payrolls.length!==1||payrolls[0].amount!==-review.monthly||loaded.money!==next||loaded.mood!==mood) throw Error('payday')
      amounts.push(review.current)
    }
    amounts
  `,['windows','pay-ui'])
  assert.deepEqual([...results],[17.82,29.7,35.64,25.74])
})

test('apply requires a current quote, an available rate and an expired or respected floor',()=>{
  const results=model(`
    const s=startShift()
    const old=payReview(s,85)
    s.pact={until:6,wage:96.25}
    s.wage=96.25
    const blocked=!applyPayLevel(s,old)&&!payReview(s,85)&&!payReview(s,95)
    const allowed=applyPayLevel(s,payReview(s,100))
    s.month=6
    const released=applyPayLevel(s,payReview(s,85))
    const review=payReview(s,130)
    s.hours=12
    const shift=!applyPayLevel(s,review)
    s.hours=8
    hire(s,0)
    const hireBlocked=!applyPayLevel(s,review)
    const fresh=payReview(s,115)
    s.month++
    ;[blocked,allowed,released,shift,hireBlocked,!applyPayLevel(s,fresh),s.wage]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,85])
})

test('per-person rounding, group recruiting and delegation all respect the amount due at payday',()=>{
  const results=model(`
    const s=startShift()
    Object.assign(s,{wage:115,hours:10,plots:1})
    const before=serialize(s)
    const recruits=recruitmentGroup(s,10)
    if(serialize(s)!==before||recruits.workers.length!==10) throw Error('preview consumed applicants')
    const cost=payroll(s)
    for(let i=0;i<10;i++) {
      s.applicants.push(candidate(s))
      hire(s,s.applicants.length-1)
    }
    const group=bankAmount(payroll(s)-cost)===recruits.monthly
    const t=startShift()
    appointExecutive(t,0,'production',1)
    setMandate(t,0,'staff',2)
    t.workers.splice(5,1)
    t.hours=10
    t.wage=115
    const proposal=executiveProposal(t,0,'staff')
    runExecutives(t)
    const blocked=t.workers.length===8&&proposal.issue==='Lohn je Neubesetzung'
    const rule=managementUnit(t,0)
    rule.policy.wage=6
    runExecutives(t)
    const report=t.management.reports[0]
    ;[group,blocked,proposal.wage,proposal.cost,report.wage,t.workers.length,
      payroll({workers:[{wage:3.5},{wage:3.5}],wage:115,hours:8}),payslipCents({wage:2.55},50)]
  `)
  assert.deepEqual([...results],[true,true,5.31,5.31,5.31,9,8.06,128])
})

test('a recruitment preview preserves its exact team, salaries, mail and intervening events',()=>{
  const results=model(`
    const s=startShift()
    arrangeWorkshop(s,0)
    const start=serialize(s),letters=JSON.stringify(s.applicants)
    const full=recruitmentGroup(s,50)
    const untouched=start===serialize(s)
    random(s)
    const small=recruitmentGroup(s,10,full.origin)
    const expected=JSON.stringify(full.workers)
    const prefix=JSON.stringify(small.workers)===JSON.stringify(full.workers.slice(0,10))
    const after=recruitmentGroup(s,15).seed
    const accepted=hireGroup(s,full)
    const saved=deserialize(serialize(s))
    ;[untouched,prefix,accepted,!hireGroup(s,full),!hireGroup(s,small),s.seed===after,
      s.serial===full.serial,s.workers.length===staffLimit(s),JSON.stringify(s.workers.slice(9))===expected,
      letters===JSON.stringify(s.applicants),s.routines.counts.staff,s.noticeBoard.filter(n=>n.key==='groupHire').length,
      payroll(s),payroll(saved),saved.workers.length,!hireGroup(s,recruitmentGroup(s,10))]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,true,true,true,true,1,1,65,65,24,true])
})

test('stale group offers cannot silently hire fewer people or charge a different rate',()=>{
  const all=model(`
    const stale=change=>{
      const s=startShift()
      arrangeWorkshop(s,0)
      const offer=recruitmentGroup(s,15)
      change(s)
      const before=serialize(s)
      return !hireGroup(s,offer)&&serialize(s)===before
    }
    ;[s=>s.wage=130,s=>s.hours=10,s=>s.workers[1].wage+=.5,s=>hire(s,0),s=>s.plots++,
      s=>s.serial++,s=>s.month++,s=>s.lost=true].every(stale)
  `)
  assert.equal(all,true)
})

test('the group total itemises supervisors, directors and patent counsel separately',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,7)
    s.money=100000
    tradeShares(s,p,51)
    setPlantDirector(s,p,true)
    appointExecutive(s,0,'production',1)
    s.patents={lawyers:1}
    const other=directorPayroll(s)+managementSalary(s)+patentPayroll(s)
    const sheet=salaryRows(s)
    applyPayLevel(s,payReview(s,130))
    ;[...['Löhne','Werksleitung','Geschäftsführung','Patentanwälte','Personal gesamt',unitMark(18+other)].map(label=>sheet.includes(label)),
      salaryRows(s).includes(unitMark(23.4+other)),salaryRows(s,-1).includes(unitMark(-23.4))]
  `,['windows','pay-ui'])
  assert.deepEqual([...results],Array(8).fill(true))
})

test('six paydays preserve the cost and morale trade-off, while heat and overtime still affect retention',()=>{
  const results=model(`
    const rows=[]
    for(const wage of payLevels) {
      const s=startShift(),o=startShift()
      s.wage=o.wage=wage
      o.hours=10
      o.fumes=30
      const skilled=o.workers[0]
      Object.assign(skilled,{ability:4,wage:3.5})
      for(let i=0;i<6;i++) {
        monthEnd(s)
        o.month++
        labourMonth(o)
      }
      const heat=workerMood(o,skilled,[0,sweatLevel])<workerMood(o,skilled,[0,0])
      rows.push([wage,s.mood,!!s.union,s.strike,openToOffer(o,skilled),heat,s.mood>o.mood])
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(results),[
    [85,69,false,0,true,true,true],[100,78,false,0,true,true,true],
    [115,87,false,0,false,true,true],[130,92,false,0,false,true,true]
  ])
})
