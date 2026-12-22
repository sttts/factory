'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Keep pay and the other contributors to morale constant across monthly assessments.
const setup=`
  let s=startShift(null,0,112350)
  Object.assign(s.applicants[0],{job:'Instandhaltung',trait:1,ability:4,wage:5})
  if(!hire(s,0)) throw Error('recruitment')
  let w=s.workers.at(-1)
  const month=()=>{s.time=++s.month*MONTH;labourMonth(s)}
  const reload=()=>{s=deserialize(serialize(s));w=s.workers.at(-1)}
`

test('all first moves respect the original trade, including bottleneck suggestions',()=>{
  const rows=model(`
    const s=startShift(),p=candidate(s)
    const matrix=jobs.map(original=>jobs.map(job=>{
      const w={...p,job:original},before=JSON.stringify(w)
      const rate=tradeChange(w,job),allowed=original!==job&&rate!==null
      if(canAssignJob(w,job)!==allowed||assignJob(s,w,job)!==allowed) throw Error(original+' → '+job)
      if(qualifiedTrade(w)!==original||(!allowed&&JSON.stringify(w)!==before)) throw Error('changed qualification')
      return rate
    }))
    const options=[]
    staffProposal(s,options,'Fertigung')
    if(options[0].person||!options[0].blocked) throw Error('an unqualified packer can operate a press')
    matrix
  `)
  // Production, packing, transport, maintenance, research, warehouse, receiving and dispatch.
  const general=[null,0,0,null,null,0,0,0]
  assert.deepEqual(Array.from(rows,row=>[...row]),[
    [0,-10,-10,null,null,-10,-10,-10],general,general,
    [-5,-20,-20,0,null,-20,-20,-20],[null,-20,-20,null,0,-20,-20,-20],general,general,general
  ])
})

test('a floater keeps losing five points, returning restores twenty at most and never changes pay',()=>{
  const result=model(setup+`
    assignJob(s,w,'Fertigung')
    roster(s,mapOf(s))
    const result=[workerMood(s,w),w.assignment==null]
    for(let i=0;i<6;i++) {month();reload();result.push(workerMood(s,w))}
    result.push(w.transferLoss,tradeChange(w,'Verpackung'),w.ability)
    assignJob(s,w,'Instandhaltung')
    reload()
    result.push(workerMood(s,w),w.ability,tradeChange(w,w.job))
    for(let i=0;i<3;i++) {month();reload();result.push(workerMood(s,w),w.transferLoss||0)}
    result.push(s.mood,w.wage)
    result
  `)
  assert.deepEqual([...result],[78,true,73,68,63,58,53,48,30,-20,3,48,4,20,68,10,78,0,78,0,78,5])
})

test('moving on from production still costs a mechanic twenty and training stays with its trade',()=>{
  const result=model(setup+`
    assignJob(s,w,'Fertigung')
    train(s,w)
    reload()
    const result=[assignJob(s,w,'Verpackung'),w.ability]
    month()
    result.push(w.ability,w.practice.Fertigung.courses,w.practice.Instandhaltung.courses,w.transferLoss)
    assignJob(s,w,'Verpackung')
    month()
    reload()
    result.push(w.transferLoss,qualifiedTrade(w))
    assignJob(s,w,'Fertigung')
    result.push(w.ability,w.transferLoss)
    month()
    result.push(w.transferLoss)
    result
  `)
  assert.deepEqual([...result],[false,3,4,1,0,5,25,'Instandhaltung',4,25,30])
})

test('real packing help, line scope and press cover leave the mechanic’s permanent transfer intact',()=>{
  const result=model(setup+`
    arrangeWorkshop(s,0)
    s.talks=false
    const advance=days=>{
      for(let i=0;i<Math.round(days*secondsPerDay/step);i++) tick(s,step/secondsPerDay,true)
    }
    assignJob(s,w,'Fertigung')
    const result=[assignScope(s,w,{product:0}),assignScope(s,w,null)]
    advance(5)
    train(s,s.workers[4])
    advance(24.85)
    result.push(atWork(w,'assist'),department(w),qualifiedTrade(w))
    reload()
    advance(2)
    result.push(w.transferLoss,!!w.practice.Verpackung,w.practice.Fertigung.months)
    advance(15)
    result.push(atWork(w,'press'),employee(s,0)===w,w.transferLoss)
    result
  `)
  assert.deepEqual([...result],[true,true,true,'Fertigung','Instandhaltung',5,false,1,true,true,5])
})

test('the affected employee warns in time, then gives personal notice below thirty despite a happy team',()=>{
  const result=model(setup+`
    assignJob(s,w,'Fertigung')
    roster(s,mapOf(s))
    for(let i=0;i<8;i++) month()
    const result=[transferWarning(s,w)]
    month()
    reload()
    const topic=briefingTopics(s).find(t=>t.kind==='transfer')
    result.push(workerMood(s,w),topic.urgent,topic.speaker===w.serial)
    s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:topic.key,serial:w.serial,phase:'knock',start:s.time}}
    reload()
    result.push(answerBriefing(s,'admit'),answerBriefing(s,'resolved'),w.goodwill||0)
    delete s.briefings
    month()
    reload()
    result.push(s.mood,w.notice.voluntary,w.notice.until-s.month,w.transferLoss)
    month()
    result.push(s.workers.filter(p=>p.notice).length,w.notice.until-s.month)
    result
  `)
  assert.deepEqual([...result],[false,33,true,true,true,true,0,78,true,3,50,1,2])
})

test('drivers and satellite staff can call about a transfer without a walking agent, even after reload',()=>{
  const rows=model(`
    const results=[]
    for(const post of [2,7,-1]) {
      let s=startShift(null,0,112350)
      arrangeWorkshop(s,0)
      const w=s.workers[1]
      if(post<0) {
        plantAt(s,1).owned=true
        assignJob(s,w,'Verpackung')
        if(!assignScope(s,w,null,1)) throw Error('plant transfer')
      } else {
        assignJob(s,s.workers[post],'Verpackung')
        assignJob(s,w,'Transport')
      }
      for(let i=0;i<500;i++) tick(s,step/secondsPerDay,true)
      s.month=5
      s.time=s.month*MONTH
      w.transferLoss=40
      s.briefings={count:0,bonuses:0,heard:[],next:0}
      advanceBriefings(s)
      s.time+=3
      advanceBriefings(s)
      if(w.post!==post||w.agent||workerMood(s,w)!==38) throw Error('wrong post or morale')
      s=deserialize(serialize(s))
      advanceBriefings(s)
      const v=s.briefings.current
      results.push([v?.key,v?.remote,answerBriefing(s,'admit'),answerBriefing(s,'resolved')])
    }
    results
  `)
  for(const row of rows) assert.deepEqual([...row],['transfer-1',true,true,true])
})

test('thirty points is safe and the last employee is protected',()=>{
  const result=model(setup+`
    assignJob(s,w,'Verpackung')
    s.mood=50
    const result=[transferWarning(s,w)]
    settleTransfers(s)
    result.push(workerMood(s,w),!!w.notice,transferWarning(s,w))
    s.workers=[w]
    result.push(transferWarning(s,w),settleTransfers(s),!!w.notice)
    result
  `)
  assert.deepEqual([...result],[false,30,false,true,false,false,false])
})

test('older files keep their recorded trades and start without debt, invalid transfer data is rejected',()=>{
  const result=model(setup+`
    assignJob(s,w,'Verpackung')
    delete w.qualification
    reload()
    const result=[qualifiedTrade(w),workerMood(s,w),assignJob(s,w,'Instandhaltung')]
    reload()
    result.push(qualifiedTrade(w),w.ability,tradeChange(w,w.job))
    result
  `)
  assert.deepEqual([...result],['Verpackung',78,true,'Verpackung',4,0])
  for(const field of ["qualification='Forschung'","qualification='Unknown'",'transferLoss=-5','transferLoss=4','transferLoss=25']) {
    assert.throws(()=>model(setup+`
      assignJob(s,w,'Fertigung')
      month()
      w.${field}
      reload()
    `),/Dateiformat/)
  }
})
