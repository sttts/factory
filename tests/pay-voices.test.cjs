'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const panels=['i18n','lang-action-help','lang-satire','lang-talk','lang-hilde','satire-ui']

test('the better paid hire learns with the same veteran after a raise, a reload and reversed seating',()=>{
  const flags=model(`
    let s=startShift()
    s.month=8
    s.time=MONTH*s.month
    const veteran=employee(s,0)
    Object.assign(s.applicants[0],{job:'Fertigung',ability:veteran.ability,wage:veteran.wage+1})
    hire(s,0)
    const recruit=s.workers.at(-1),pair=[recruit,veteran]
    const first=recordTalk(s,...pair,s.time+15,'bench')
    const result=[first.topic==='payLesson',first.voice===1,livePayStory(s,first,pair)]
    grantRaise(s,veteran,raiseQuote(s,veteran,'raise2'))
    result.push(!livePayStory(s,first,pair),!choosePayStory(s,{pair}))
    for(let i=0;i<15;i++) recordTalk(s,employee(s,3),employee(s,4),s.time+15,'pack')
    s=deserialize(serialize(s))
    s.month++
    s.time+=MONTH
    const next=recordTalk(s,employee(s,0),s.workers.at(-1),s.time+15,'bench')
    result.push(next.topic==='lessonOver',next.voice===0,monthlyWage(s,s.workers.at(-1))===monthlyWage(s,employee(s,0)))
    result
  `)
  assert.deepEqual([...flags],Array(8).fill(true))
})

test('the blank back of a raise request becomes a loyalty list and then an order pad',()=>{
  const result=model(`
    let s=startShift()
    const meet=()=>recordTalk(s,employee(s,6),employee(s,5),s.time+15,'door')
    const w=employee(s,5),seed=s.seed
    grantRaise(s,w,raiseQuote(s,w,'raise2'))
    const a=meet()
    const flags=[a.topic==='foldedNote',chatLines(a).length===4,meet().topic!=='foldedNote']
    s=deserialize(serialize(s))
    s.month++
    s.time+=MONTH
    s.crisis=3
    for(const change of [
      t=>t.workers[5].goodwill=-28,t=>t.workers[6].notice={until:4},t=>t.lost=true,
      t=>t.hilde={arrears:15},t=>tradeEquity(t,51),t=>t.workers[5].serial=t.serial++
    ]) {
      const t=deserialize(serialize(s))
      change(t)
      flags.push(recordTalk(t,t.workers[5],t.workers[6],t.time+15,'bench').topic!=='scrapPaper')
    }
    const b=meet()
    s.month++
    s.time+=MONTH
    s.crisis=0
    s.history=[{profit:1}]
    const c=meet()
    flags.push(b.topic==='scrapPaper',c.topic==='orderPad',s.seed===seed,
      [a,b,c].every(chat=>chat.people[chatSpeaker(chat,0)].serial===5&&chat.people[chatSpeaker(chat,3)].serial===6))
    flags
  `,panels)
  assert.deepEqual([...result],Array(13).fill(true))
})

test('the mandate and the hot lunch survive a save, then expire without inventing a signature',()=>{
  const result=model(`
    let s=startShift()
    Object.assign(s,{union:true,mood:40})
    bargain(s,'meal')
    const flags=[cookGreeting(s)===asides.cookInk]
    s=deserialize(serialize(s))
    const hear=()=>recordTalk(s,employee(s,6),employee(s,5),s.time+15,'door')
    const c=hear()
    flags.push(c.topic==='soupClause',c.people[c.voice].serial===s.pact.serial)
    s.month++
    flags.push(cookGreeting(s)===asides.cookBowls,hear().topic!=='soupClause')
    s.month=s.pact.until
    const rep=unionRepresentative(s)
    flags.push(cookGreeting(s)!==asides.cookBowls,unionReply(s,rep)===asides.soupPact)
    giveNotice(s,rep.serial)
    flags.push(!unionReply(s,unionRepresentative(s)))
    flags
  `,panels)
  assert.deepEqual([...result],Array(8).fill(true))
})

test('actual ballots get a gate reply, a dated local report and a return to work without additional interruptions',()=>{
  const result=model(`
    const flags=[]
    for(const seed of [0,1300]) {
      let s=startShift()
      Object.assign(s,{union:true,seed,mood:40})
      bargain(s,'refuse')
      const walkout=s.refusal.walkout
      flags.push(unionReply(s,unionRepresentative(s))===asides.gateVote)
      s=deserialize(serialize(s))
      s.month++
      s.time+=MONTH
      unionMonth(s)
      publish(s)
      const rep=unionRepresentative(s)
      flags.push((unionReply(s,rep)===asides.gateAnswer)===walkout,s.news[0].humor.includes('Maschinenverschleiß')===walkout)
      const before=s.news.length,printed=s.news[0].humor
      bargain(s,'raise')
      const c=recordTalk(s,employee(s,6),employee(s,5),s.time+15,'door')
      flags.push((c.topic==='backInside')===walkout,!s.strike,s.news.length===before,
        s.news[0].humor===printed,!ballotStory(s,rep))
    }
    flags
  `,panels)
  assert.deepEqual([...result],Array(16).fill(true))
})

test('Hilde keeps the keys only while the cuts last and a delegate remembers a completed apprenticeship',()=>{
  const result=model(`
    let s=startShift()
    Object.assign(s,{assetValue:110000,wage:85,union:true,mood:40})
    checkLandmarks(s)
    greetHilde(s)
    const note=s.hilde.history[0]
    const flags=[note.id==='hilde.memory.carKeys.drawer',unionReply(s,unionRepresentative(s))===asides.seatLeather]
    s=deserialize(serialize(s))
    s.wage=100
    greetHilde(s)
    flags.push(s.hilde.history[0].id==='hilde.memory.keysBack.ring',!hildeLive(s,note,hildeOptions(s)))
    s=startShift()
    tick(s)
    employee(s,1).ability=1
    const t=staffDemand(s)
    s.briefings={next:0,heard:[],count:0,bonuses:0,current:{phase:'talk',key:t.key,serial:t.speaker,start:s.time}}
    flags.push(answerBriefing(s,'coach'))
    s.month++
    s.time+=MONTH
    labourMonth(s)
    s.union=true
    s=deserialize(serialize(s))
    const rep=unionRepresentative(s)
    flags.push(unionReply(s,rep).includes(employee(s,0).name))
    giveNotice(s,employee(s,1).serial)
    flags.push(!unionReply(s,rep))
    flags
  `,panels)
  assert.deepEqual([...result],Array(7).fill(true))
})

test('corrupt speaker references, fake subjects and future dates cannot be restored',()=>{
  for(const change of ['s.payVoices.foldedNote.peer=5','s.payVoices.fake=s.payVoices.foldedNote',
    's.payVoices.foldedNote.month=1','s.mentoring={serial:0,peer:999,month:0}','s.voiceSince=2']) {
    assert.throws(()=>model(`
      const s=startShift(),w=employee(s,5)
      grantRaise(s,w,raiseQuote(s,w,'raise2'))
      recordTalk(s,w,employee(s,6),15,'door')
      ${change}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('personal replies, attributed remarks and the printed column follow the language selected after the event',()=>{
  const flags=model(`
    compileMessages()
    const result=[]
    const s=startShift()
    Object.assign(s,{union:true,mood:40,seed:0})
    const rep=unionRepresentative(s),w=employee(s,0)
    const replies=[true,false].map(voluntary=>{
      grantRaise(s,w,raiseQuote(s,w,'raise'),voluntary)
      return workerRemark(s,w)
    })
    bargain(s,'refuse')
    s.month++
    s.time+=MONTH
    unionMonth(s)
    const column=frontPage(s).humor
    const teacher=asides.theirTeacher.replace('{0}',w.name)
    for(const code of Object.keys(languageNames)) {
      setLanguage(code)
      result.push(tr(teacher).includes(w.name),tr(column).includes(rep.name),
        [teacher,column,...replies].every(line=>code==='de'||tr(line)!==line))
    }
    result
  `,panels)
  assert.deepEqual([...flags],Array(21).fill(true))
})
