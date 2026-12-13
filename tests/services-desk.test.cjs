'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const panels=['i18n','lang-action-help','lang-satire','windows','satire-ui','insiders-ui']

test('Gustav remembers the actual covers, capped boost and last dish after hiring or reloading',()=>{
  const results=model(`
    const replies=[]
    for(const tier of [0,1,2]) {
      const s=startShift()
      s.mood=99
      const old=s.money,price=dinnerPrice(s,tier)
      if(!serveDinner(s,tier)||serveDinner(s,tier)||s.money!==old-price) throw Error('charged twice')
      const copy=deserialize(serialize(s))
      if(copy.dinner.seats!==s.workers.length||copy.dinner.gain!==1) throw Error('guest count')
      copy.month++
      replies.push(cookGreeting(copy))
      copy.missedMeal={month:0}
      if(cookGreeting(copy)!==asides.latePlate) throw Error('late shift')
      delete copy.missedMeal
      copy.workers[0].application={story:2}
      copy.workers[0].joined=copy.month
      if(cookGreeting(copy)!==asides.newApron) throw Error('newcomer')
    }
    replies
  `,panels)
  assert.equal(new Set(results).size,3)
})

test('consulting retains the paid finding and distinguishes resumption from a changed production order',()=>{
  const result=model(`
    let s=startShift()
    s.presses[0].health=0
    const before=s.money
    if(!hireAdvisor(s)||hireAdvisor(s)) throw Error('retainer')
    s=deserialize(serialize(s))
    const initial=adviceComparison(s,productionDiagnosis(s))
    s.presses[0].health=100
    s.stock[0]=100
    s.purchase=null
    const fixed=adviceComparison(s,productionDiagnosis(s))
    s.job={...s.job,started:2,name:customers[2]}
    const different=adviceComparison(s,productionDiagnosis(s))
    s.month++
    const past=adviceComparison(s,productionDiagnosis(s))
    ;[initial.includes(asides.stillFinding),fixed.includes(asides.clearedFinding)||fixed.includes(asides.movedFinding),
      different.includes(asides.changedLot),past.includes(asides.oldFinding),before-s.money]
  `,panels)
  assert.deepEqual([...result],[true,true,true,true,18])
})

test('a contact at the gate cannot quote private losses or a violation until a reliable report is paid for',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,1),r=rivalAccount(p)
    const observe=()=>insiderQuote(s,p,0,'willing')
    const original=observe()
    r.cash=-10
    r.violation=6
    const unknown=observe()
    r.intelUntil=1
    const known=observe()
    s.month=1
    ;[unknown===original,known!==original,insiderReport(s,p)==='',
      new Set([['tip','paid',true],['tip','paid',false],['caught','away',false],
        [null,'willing',false],[null,'loyal',false]].map(args=>detectiveNote(...args))).size]
  `,panels)
  assert.deepEqual([...result],[true,true,true,5])
})
