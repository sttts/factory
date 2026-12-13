'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a preventable warning precedes organising, then a real delegate keeps the mandate until departure',()=>{
  const flags=model(`
    let s=startShift()
    s.hours=12
    s.wage=75
    for(let i=0;i<8&&!s.unionWarned;i++) labourMonth(s)
    const result=[s.unionWarned,!s.union,unionGrievance(s).panel,s.message.includes('Zu lange Schichten')]
    const repaired=deserialize(serialize(s))
    repaired.hours=8
    repaired.wage=100
    for(let i=0;i<10;i++) labourMonth(repaired)
    result.push(!repaired.union,!repaired.unionWarned)
    for(let i=0;i<8&&!s.union;i++) labourMonth(s)
    const first=unionRepresentative(s)
    result.push(s.union,!s.strike,first.serial===s.unionSerial,s.workers.includes(first))
    s.workers.reverse()
    s.workers.find(w=>w.serial===0).trait=1
    s=deserialize(serialize(s))
    result.push(first.serial===unionRepresentative(s).serial)
    giveNotice(s,first.serial,true)
    const second=unionRepresentative(s)
    result.push(second.serial!==first.serial,second.serial===s.unionSerial)
    second.joined=-500
    labourMonth(s)
    result.push(!s.workers.includes(second),s.unionSerial===unionRepresentative(s).serial)
    s.workers=[]
    result.push(unionRepresentative(s)===null,!unionDemand(s),!bargain(s,'meal'))
    result
  `)
  assert.deepEqual([...flags],[true,true,'shift',...Array(15).fill(true)])
})

test('payroll and cash quotes bind only this roster, month, rate, cash balance and game owner',()=>{
  const result=model(`
    const s=startShift()
    Object.assign(s,{union:true,mood:40,wage:115,hours:10})
    const flags=[]
    for(const change of [s=>s.month++,s=>s.wage++,s=>s.hours=12,s=>s.money--,s=>hire(s,0),s=>s.workers[0].wage+=.50]) {
      const current=deserialize(serialize(s))
      const quote=unionQuote(current,unionRepresentative(current))
      change(current)
      flags.push(!bargain(current,'meal',quote)&&!current.pact)
    }
    const owner=unionQuote(s,unionRepresentative(s))
    flags.push(!bargain(deserialize(serialize(s)),'meal',owner))
    const offer=unionOffer(s,'raise')
    flags.push(bargain(s,'raise',owner),s.wage===124.2,payroll(s)===offer.monthly)
    s.time=MONTH
    monthEnd(s)
    flags.push(s.ledger.find(e=>e.reason==='Löhne').amount===-offer.monthly)
    flags
  `)
  assert.deepEqual([...result],Array(11).fill(true))
})

test('a cash shortage blocks prepaid terms and a bonus is booked just once without imposing a floor',()=>{
  const result=model(`
    let s=startShift()
    Object.assign(s,{union:true,mood:35,money:1})
    const flags=[!bargain(s,'meal'),!bargain(s,'bonus'),s.money===1&&!s.ledger.length]
    const poor=deserialize(serialize(s))
    flags.push(bargain(poor,'raise')&&poor.money===1&&poor.wage===108)
    s.money=12
    flags.push(bargain(s,'bonus'),s.money===0,s.wage===100,activePact(s).wage===0)
    s=deserialize(serialize(s))
    flags.push(!bargain(s,'bonus'),s.ledger.length===1,s.ledger[0].reason==='Tarifliche Einmalzahlung',s.expenses===12)
    s.month=11
    flags.push(!!activePact(s))
    s.month++
    s.mood=70
    flags.push(!activePact(s),!unionDemand(s),!bargain(s,'meal'))
    flags
  `)
  assert.deepEqual([...result],Array(16).fill(true))
})

test('a saved ballot respects its exact risk and strike date, with a quiet period and a way back',()=>{
  const result=model(`
    const flags=[]
    for(const seed of [0,1300]) {
      let s=startShift()
      Object.assign(s,{union:true,mood:40,seed})
      const before=strikeRisk(s),expected=random({seed})*100<before
      const worse=strikeRisk({...s,hours:12,fumes:40})
      flags.push(before<worse,bargain(s,'refuse'),!bargain(s,'refuse'),!s.strike,s.refusal.risk===before)
      s=deserialize(serialize(s))
      const early=deserialize(serialize(s))
      bargain(early,'meal')
      early.month++
      labourMonth(early)
      flags.push(!early.strike)
      s.month++
      s.mood=10
      labourMonth(s)
      flags.push(!!s.strike===expected,!!s.refusal.walkout===expected,s.refusal.due===s.month)
      const copy=deserialize(serialize(s))
      if(expected) {
        copy.incident={kind:'Stromausfall',cost:22,until:20}
        copy.presses[0].health=0
        flags.push(!bargain(copy,'refuse'),bargain(copy,'raise'),!copy.strike,!!copy.incident,copy.presses[0].health===0)
      }
      for(let m=2;m<=3;m++) {
        s.month=m
        s.mood=15
        labourMonth(s)
        flags.push(!s.strike,!canRefusePact(s))
      }
      s.mood=40
      flags.push(strikeRisk(s)>before)
    }
    flags
  `)
  assert.deepEqual([...result],Array(33).fill(true))
})

test('a legacy strike and exact wage survive reload and only fresh agreements use the new duration',()=>{
  const result=model(`
    const old=startShift()
    Object.assign(old,{union:true,month:7,strike:1,wage:114.37})
    old.pact={until:7,wage:114.37,meal:false,cost:0,monthly:payroll(old)}
    const s=deserialize(serialize(old))
    const during=[s.wage,s.strike,s.strikeSince,s.pact.until,s.pact.started,s.pact.serial]
    bargain(s,'meal')
    const after=deserialize(serialize(s))
    ;[...during,after.strike,after.wage,after.pact.until,after.pact.serial===after.unionSerial]
  `)
  assert.deepEqual([...result],[114.37,1,7,7,1,null,0,118.94,31,true])
})

test('inconsistent signed terms and impossible saved ballots fail validation',()=>{
  for(const payload of ['s.pact.until++','s.pact.serial=-1','s.pact.meal=false','s.refusal.due+=2',
    's.refusal.risk=150','s.refusal.walkout=1','s.unionSerial=-1']) {
    assert.throws(()=>model(`
      const s=startShift()
      Object.assign(s,{union:true,mood:40})
      bargain(s,'refuse')
      bargain(s,'meal')
      ${payload}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})
