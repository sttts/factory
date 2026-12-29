const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a real conversation begins on arrival, keeps the same speakers and survives a reload',()=>{
  const results=model(`
    const s=startShift()
    legacyPickup(s)
    for(let i=0;i<60*6;i++) tick(s)
    const quiet=!s.conversations
    for(let i=0;i<60*6;i++) tick(s)
    const entry=s.conversations[0], saved=serialize(s)
    const copy=deserialize(saved)
    for(let i=0;i<60*2;i++) tick(copy)
    const current=copy.conversations[0]
    copy.talks=false
    for(let i=0;i<60*45;i++) tick(copy)
    ;[quiet,entry.topic,entry.view,entry.people.map(w=>w.serial).join(),s.meeting.talkId,
      JSON.stringify(current)===JSON.stringify(entry),!copy.meeting,copy.conversations.length]
  `)
  assert.deepEqual([...results],[true,'jam','jamGood','5,6',1,true,true,1])
})

test('employees confide in each other about low pay, keep quiet around the boss and remember help',()=>{
  const results=model(`
    const s=startShift(),a=s.workers[5],b=s.workers[6]
    const record=()=>recordTalk(s,a,b,s.time+15,'door')
    s.mood=10
    s.wage=75
    const sad=record()
    const privateReply=record()
    const boss=askWorker(s,a,'company')
    const again=askWorker(s,a,'company',boss)
    s.mood=85
    s.wage=100
    a.request={key:'traffic',month:s.month}
    buildDoor(s,6)
    const heard=askWorker(s,a,'company')
    const news=record()
    ;[sad.topic,privateReply.topic,privateReply.view,boss.idea,again.idea,heard.idea,
      news.topic,news.people[news.voice].serial,sad.people[0].mood<news.people[0].mood]
  `)
  assert.deepEqual([...results],['quit','wages','rent','careful','notes','heard','suggestion',5,true])
})

test('a long shift varies locations and subjects, with a bounded log independent of the market',()=>{
  const results=model(`
    const s=startShift()
    for(let i=0;i<60*360;i++) tick(s)
    const log=s.conversations
    const places=new Set(log.map(c=>c.place))
    const topics=new Set(log.map(c=>c.topic))
    const snapshot=serialize(s)
    for(let i=0;i<20;i++) recordTalk(s,s.workers[5],s.workers[6],s.time+12,'door')
    delete s.conversations
    const previous=deserialize(snapshot)
    delete previous.conversations
    ;[log.length,places.size,topics.size,serialize(s)===serialize(previous)]
  `)
  assert.equal(results[0],12)
  assert.ok(results[1]>=2)
  assert.ok(results[2]>=10)
  assert.equal(results[3],true)
})

test('a partition or a missing colleague prevents a conversation across the packing tables',()=>{
  const results=model(`
    const s=startShift(),m=mapOf(s)
    const a=employee(s,3),b=employee(s,4)
    for(const [w,x] of [[a,8],[b,10]]) w.agent={activity:'pack',x,y:6,targetX:x,targetY:6}
    s.time=50
    m.costs[cell(9,6)]=0
    benchTalk(s,m)
    const quiet=!s.conversations
    m.costs[cell(9,6)]=10
    b.agent=null
    benchTalk(s,m)
    ;[quiet,!s.conversations]
  `)
  assert.deepEqual([...results],[true,true])
})

test('corrupt speakers and unknown story IDs are rejected on import',()=>{
  for(const edit of ["chat.people[1].look=500","chat.topic='lost'","chat.voice=4","chat.people.pop()"]) {
    assert.throws(()=>model(`
      const s=startShift(),chat=recordTalk(s,s.workers[5],s.workers[6],12,'door')
      ${edit}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('a late truck costs receiving lunch, then the same pair discuss the letter and thank the director',()=>{
  const results=model(`
    let s=startShift()
    serveDinner(s,1)
    s.purchase.arrives+=1
    s=deserialize(serialize(s))
    for(let i=0;i<60*20;i++) tick(s)
    const chat=s.conversations[0]
    const first=chat.people[chat.voice].serial
    const a=askWorker(s,employee(s,8),'work')
    s.time=MONTH
    monthEnd(s)
    s=deserialize(serialize(s))
    const page=s.news[0]
    const meet=()=>recordTalk(s,employee(s,6),employee(s,5),s.time+10,'door')
    const letter=meet()
    sharedBreaks(s,false)
    const reply=askWorker(s,employee(s,5),'work')
    s=deserialize(serialize(s))
    sharedBreaks(s,true)
    const thanks=meet()
    const quiet=meet()
    ;[chat.topic,a.panel,page.postcard,letter.topic,letter.people[letter.voice].serial===first,
      reply.text.includes('warm'),thanks.topic,thanks.people[thanks.voice].serial===first,
      !['coldPlate','gateLetter','plateSaved'].includes(quiet.topic),localMailbox(page).includes(asides.paper_gateLetter)]
  `,['i18n','lang-action-help','lang-satire','windows','satire-ui'])
  assert.deepEqual([...results],['coldPlate','shift','gateLetter','gateLetter',true,true,'plateSaved',true,true,true])
})

test('there is no missed meal if the truck is punctual, breaks are staggered or there was no lunch',()=>{
  const results=model(`
    const outcomes=[]
    for(const mode of ['punctual','staggered','noLunch','noWitnesses']) {
      const s=startShift()
      if(mode==='staggered') sharedBreaks(s,false)
      if(mode!=='noLunch') serveDinner(s,0)
      if(mode!=='punctual') s.purchase.arrives+=1
      if(mode==='noWitnesses') s.nextMeeting=100
      for(let i=0;i<60*18;i++) tick(s)
      s.time=MONTH
      monthEnd(s)
      outcomes.push(s.news[0].postcard!=='gateLetter'&&(!s.missedMeal||mode==='noWitnesses'))
    }
    outcomes
  `)
  assert.deepEqual([...results],[true,true,true,true])
})
