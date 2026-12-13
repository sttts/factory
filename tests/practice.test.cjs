'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a gifted recruit starts with at least two stars and gains the next one after 18 months of practice',()=>{
  const results=model(`
    const s=startShift(),w=s.workers[4],peer=s.workers[0]
    const levels=Array.from({length:250},()=>candidate(s)).filter(a=>!a.trait).map(a=>a.ability)
    const result=[w.name,Math.min(...levels)]
    for(let i=1;i<=24;i++) {
      s.month=i
      labourMonth(s)
      if([17,18,23,24].includes(i)) result.push(w.ability,peer.ability)
    }
    result
  `)
  assert.deepEqual([...results],['Lotte Kurz',2,2,2,3,2,3,2,3,3])
})

test('training grants one star, preserves partial progress and cannot be redirected mid-course',()=>{
  const results=model(`
    const s=startShift(),w=s.workers[4]
    while(s.month<17) {s.month++;labourMonth(s)}
    train(s,w)
    const result=[assignJob(s,w,'Lager')]
    s.month++
    labourMonth(s)
    result.push(w.ability,w.advancement.level,jobPractice(s,w).months,jobPractice(s,w).courses)
    w.sick=1
    s.month++
    labourMonth(s)
    result.push(w.ability,jobPractice(s,w).months)
    s.month++
    labourMonth(s)
    result.push(w.ability,jobPractice(s,w).months)
    train(s,w)
    s.month++
    labourMonth(s)
    result.push(w.ability,canTrain(s,w))
    result
  `)
  assert.deepEqual([...results],[false,3,3,17,1,3,17,4,18,5,false])
})

test('sick leave and a strike in the first two months do not count as practice',()=>{
  const results=model(`
    const s=startShift(),w=s.workers[4]
    w.sick=1
    s.month++
    labourMonth(s)
    s.strike=1
    s.month++
    labourMonth(s)
    s.month++
    labourMonth(s)
    ;[jobPractice(s,w).months,jobPractice(s,w).points%18]
  `)
  assert.deepEqual([...results],[1,1])
})

test('a new trade carries part of the skill, each prior trade resumes exactly after saving and repeated transfers',()=>{
  const results=model(`
    const s=startShift(),w=employee(s,0)
    const result=[w.job,department(w),assignJob(s,w,'Fertigung')]
    w.ability=4
    s.month=8
    const before=serialize(s)
    const future=jobPractice(s,w,'Lager')
    result.push(future.months,practiceLevel(w,future),serialize(s)===before)
    assignJob(s,w,'Lager')
    s.month++
    labourMonth(s)
    const copy=deserialize(serialize(s)),back=copy.workers[0]
    for(let i=0;i<8;i++) {
      assignJob(copy,back,'Fertigung')
      assignJob(copy,back,'Lager')
    }
    result.push(back.ability,jobPractice(copy,back).months,jobPractice(copy,back).points%24)
    assignJob(copy,back,'Fertigung')
    result.push(back.ability,jobPractice(copy,back).months,jobPractice(copy,back).points%24)
    result
  `)
  assert.deepEqual([...results],['Einrichterin','Fertigung',false,0,3,true,3,1,5,4,8,8])
})

test('old saves keep their rating and accrued fraction without awarding retroactive stars',()=>{
  const result=model(`
    const s=startShift()
    s.month=47
    s.workers[4].ability=3
    const copy=deserialize(serialize(s)),w=copy.workers[4]
    const result=[w.ability,jobPractice(copy,w).months,jobPractice(copy,w).points%18,!!w.practice]
    copy.month++
    labourMonth(copy)
    result.push(w.ability,jobPractice(copy,w).months)
    result
  `)
  assert.deepEqual([...result],[3,47,17,false,4,48])
  for(const field of ['points=-1','points=91','months=1.5','courses=6']) {
    assert.throws(()=>model(`
      const s=startShift(),w=s.workers[4]
      assignJob(s,w,'Lager')
      w.practice.Lager.${field}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('the quote and the actual packing tables respond to the same skill gain',()=>{
  const rates=model(`
    const s=startShift()
    function pack() {
      roster(s,mapOf(s))
      for(const i of [3,4]) employee(s,i).agent={activity:'pack',x:3,y:3,targetX:3,targetY:3}
      updateSpeed(s)
    }
    pack()
    const a=stageCapacity(s,0).pack,b=s.packSpeed,press=s.output
    const w=employee(s,4)
    train(s,w)
    s.month++
    labourMonth(s)
    pack()
    const afterPacking=[stageCapacity(s,0).pack/a,s.packSpeed/b,s.output/press]
    employee(s,0).ability++
    pack()
    ;[...afterPacking,s.output/press,s.packSpeed/b]
  `)
  const expected=[1.025,1.025,1,1.02,1.025]
  for(const [i,rate] of rates.entries()) assert.ok(Math.abs(rate-expected[i])<1e-8,rate)
})

test('retirement without a station transfers a trade and restores old personal titles with their experience',()=>{
  const results=model(`
    const s=startShift()
    s.month=540
    s.time=s.month*MONTH
    for(const w of s.workers) delete w.post
    labourMonth(s)
    const valid=s.workers.every(w=>jobs.includes(w.job))
    const [successor]=s.workers,oldTitle=crew[0][1]
    successor.job=oldTitle
    const points=successor.ability*monthsPerStar(successor)+3
    successor.practice={[oldTitle]:{months:3,points,courses:0}}
    s.time=(s.month+=3)*MONTH
    const copy=deserialize(serialize(s)),w=copy.workers[0]
    ;[valid,w.job===duties[0],jobPractice(copy,w).points===points,!Object.hasOwn(w.practice,oldTitle),
      serialize(deserialize(serialize(copy)))===serialize(copy)]
  `)
  assert.deepEqual([...results],[true,true,true,true,true])
})
