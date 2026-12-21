const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a staffed trade can seek additional experience even with an unsolicited application',()=>{
  const results=model(`
    const s=startShift()
    s.applicants[0].job='Transport'
    const before=[s.money,s.workers.length,s.seed,s.applicants.length].join()
    const automatic=advertiseJob(s,'Transport',true)
    const posted=advertiseJob(s,'Transport',false,3)
    const duplicate=advertiseJob(s,'Transport',false,4)
    const loaded=deserialize(serialize(s))
    ;[automatic,posted,duplicate,loaded.jobAds.join(),advertMonth(loaded,'Transport'),
      before===[s.money,s.workers.length,s.seed,s.applicants.length].join()]
  `)
  assert.deepEqual([...results],[false,true,false,'Transport',2,true])
})

test('all eight trades deliver exactly one qualified letter on the stated month across reloads',()=>{
  const result=model(`
    const due=[1,1,2,3,1,1,2,3],seen=[]
    let s=startShift()
    for(const [i,job] of jobs.entries()) advertiseJob(s,job,false,i%4+1)
    for(let i=1;i<=4;i++) {
      s=deserialize(serialize(s))
      s.time=MONTH*i
      monthEnd(s)
      s=deserialize(serialize(s))
      for(const w of s.applicants.filter(w=>w.advertised)) {
        const index=jobs.indexOf(w.job)
        if(w.joined!==i||i!==due[index]||w.ability<index%4+1||w.ability>4||
            w.wage!==startingWage(w.ability)||practiceLevel(w,jobPractice(s,w))!==w.ability) throw Error(w.job)
        seen.push(w.job)
      }
      if((s.jobAds||[]).length!==due.filter(m=>m>i).length) throw Error('missing or stale trade')
    }
    ;[seen.length,new Set(seen).size,!s.jobAds&&!s.jobSearch,s.news[4].jobAds.length,s.news[3].jobAds.length]
  `)
  assert.deepEqual([...result],[8,8,true,8,4])
})

test('withdrawing a live advert preserves the archive, current mail and unrelated old-style ads',()=>{
  const result=model(`
    const s=startShift()
    s.jobAds=['Lager']
    advertiseJob(s,'Forschung',false,4)
    s.time=MONTH
    monthEnd(s)
    const loaded=deserialize(serialize(s))
    const mail=JSON.stringify(loaded.applicants)
    withdrawAdvert(loaded,'Forschung')
    withdrawAdvert(loaded,'Forschung')
    const intact=mail===JSON.stringify(loaded.applicants)
    const copy=deserialize(serialize(loaded))
    for(let i=2;i<=3;i++) {
      copy.time=MONTH*i
      monthEnd(copy)
    }
    ;[intact,!!loaded.applicants.find(w=>w.advertised&&w.job==='Lager'),copy.news[3].jobAds.join(),
      !copy.jobAds&&!copy.jobSearch,!copy.applicants.some(w=>w.advertised),advertiseJob(copy,'Forschung',false,2)]
  `)
  assert.deepEqual([...result],[true,true,'Lager,Forschung',true,true,true])
})

test('a later job never appears in an archived issue while an earlier search continues',()=>{
  assert.equal(model(`
    const s=startShift()
    advertiseJob(s,'Versand',false,4)
    s.time=MONTH
    monthEnd(s)
    advertiseJob(s,'Forschung')
    s.news[1].jobAds.join()
  `),'Versand')
})

test('delegated hiring respects the requested level while waiting and through the reply month',()=>{
  const result=model(`
    const s=startShift(null,0,112350)
    s.workers.splice(5,1)
    appointExecutive(s,0,'production',1)
    setMandate(s,0,'staff',2)
    managementUnit(s,0).policy.wage=6
    s.applicants=[{...candidate(s),job:'Lager',ability:3,wage:3.5}]
    const stale=executiveProposal(s,0,'staff')
    advertiseJob(s,'Lager',false,4)
    const waiting=deserialize(serialize(s))
    const invalidated=!executeProposal(waiting,stale,true)
    runExecutives(waiting)
    const held=waiting.workers.length===8&&!staffingProposal(waiting)

    // Neither the old quote nor the mandate restricts the owner's own hiring decision.
    const manual=deserialize(serialize(s))
    const free=hire(manual,0)&&manual.workers.at(-1).ability===3
    withdrawAdvert(s,'Lager')
    const released=staffingProposal(s)?.at===s.applicants[0].serial

    // After delivery the cheaper unsolicited application is still in the same tray.
    waiting.month=3
    waiting.time=3*MONTH
    labourMonth(waiting)
    const reply=waiting.applicants.find(w=>w.advertised)
    waiting.applicants=[{...candidate(waiting),job:'Lager',ability:1,wage:2.5},reply]
    const copy=deserialize(serialize(waiting))
    const chosen=staffingProposal(copy)?.at
    runExecutives(copy)
    ;[!!stale,invalidated,held,free,released,!copy.jobAds,chosen===reply.serial,
      copy.workers.at(-1).serial===reply.serial,copy.applicants.length,copy.applicants[0].ability,
      !deserialize(serialize(copy)).workers.at(-1).advertLevel]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,true,true,true,1,1,true])
})

test('invalid professions, fifth stars and inconsistent saved deadlines are rejected',()=>{
  const result=model(`
    const s=startShift()
    const before=serialize(s)
    for(const bad of [0,5,1.5,'3',null]) advertiseJob(s,'Lager',false,bad)
    advertiseJob(s,'unknown')
    const unchanged=serialize(s)===before
    advertiseJob(s,'Lager',false,4)
    let refused=0
    for(const bad of [null,[],{Transport:{level:2,due:1}},{Lager:null},
      {Lager:{level:5,due:3}},{Lager:{level:3,due:0}},{Lager:{level:3,due:3}}]) {
      s.jobSearch=bad
      try {deserialize(serialize(s))} catch {refused++}
    }
    ;[unchanged,refused]
  `)
  assert.deepEqual([...result],[true,7])
})
