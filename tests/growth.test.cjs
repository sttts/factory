'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['business-advice','guide','guide-stages','career-ui','series-goal','exchange-ui','career-desk'])

// The design unlocked in chapter two can be a process. A product lesson must still be actionable.
test('each founder has a second product and the other proven recipe is proposed for a new line',()=>{
  const results=run(`
    [0,1,9,16].flatMap(id=>{
      let s=startShift(undefined,id,112350)
      arrangeWorkshop(s,0)
      careerFirst(s,'chapter1')
      careerFirst(s,'chapter2')
      s.deliveries=2
      s.lastBill={name:'Z',product:id,qty:12}
      chooseAmbition(s,'auto')
      s=deserialize(serialize(s))
      const offer=nextGuideGoal(s)
      const other=offer.id
      if(!s.skills.includes(other)) grantTechnology(s,productTech(other))
      if(!s.skills.includes(other)) throw Error('Missing product '+other)
      const a={name:'Z',product:other,qty:12,amount:42,mainMargin:10,month:0}
      ensureLot(s,a,'manual')
      settleCustomer(s,a)
      const target=nextGuideGoal(s)
      const preview=proposalGoal(s,goalCandidate(s,'parallel'))
      s.product=other
      const returnToFirst=secondLineProduct(s)
      return [offer.key,other!==id,!!offer.phase,target.key,target.id===other,preview.id===target.id,returnToFirst===id]
    })
  `)
  assert.deepEqual([...results],Array(4).fill(['series',true,true,'parallel',true,true,true]).flat())
})

// An old milestone and a later profit cannot be combined if the corresponding wealth is gone.
test('growth requires retained wealth and six complete results at once, down to the cent',()=>{
  const result=run(`
    const s=startShift()
    for(const key of ['chapter1','chapter2','series','parallel','paidDuo']) careerFirst(s,key)
    s.month=6
    s.time=MONTH*6
    s.history=Array.from({length:6},(_,i)=>({month:5-i,profit:i===0?-5:1}))
    const check=earned=>{
      s.money=bankAmount(s.money+earned-earnedWealth(s))
      updateWealthGoals(s)
      checkChapters(s)
      return careerDone(s,'chapter3')
    }
    const zero=check(1100)
    const plaque=careerDone(s,'capital')
    s.history[0].profit=-4.99
    const short=check(999.99)
    const active=careerOptions(s).has('capital')
    s.finance.equity+=20000
    s.money+=200
    const shares=check(999.99)
    s.history[5].incomplete=true
    const gap=check(1000)
    s.history[5].incomplete=false
    s.time++
    const earned=check(1000)
    const proof=s.achievements.chapter3
    const kept=check(0)
    ;[zero,plaque,short,active,shares,gap,earned,proof.amount,proof.halfYear,kept,careerOptions(s).has('capital')]
  `)
  assert.deepEqual([...result],[false,true,false,true,false,false,true,1000,.01,true,false])
})
