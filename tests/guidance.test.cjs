const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['business-advice'])

test('new slot, same call after reload, one reminder, manual checkpoint and no welcome for a legacy company',()=>{
  const flags=run(`
    const s=startShift()
    arrangeWorkshop(s,0)
    const legacy=deserialize(serialize(s))
    legacy.guidance=newGuidance()
    s.guidance=newGuidance(true)
    const opening=chooseCall(s,businessAdvice(s),0)
    const checkpoint=serialize(s)
    const after=deserialize(checkpoint)
    const resumed=chooseCall(after,businessAdvice(after),0)
    finishCall(after,'later',2)
    const deferred=deserialize(serialize(after))
    const blocked=chooseCall(deferred,businessAdvice(deferred),0)
    deferred.time+=60
    deferred.month=2
    advanceReminders(deferred,120)
    const reminded=chooseCall(deferred,businessAdvice(deferred),0)
    finishCall(deferred,'read')
    const restored=deserialize(serialize(deferred))
    const old=deserialize(checkpoint)
    ;[opening.topic,resumed.key===opening.key,!blocked,reminded.key===opening.key,restored.guidance.history.length,
      old.guidance.call.key===opening.key,!chooseCall(legacy,businessAdvice(legacy),0),restored.money]
  `)
  assert.deepEqual([...flags],['first',true,true,true,1,true,true,300])
})

test('a late opening reminder survives calendar changes, keeps old saves and allows urgent calls',()=>{
  const results=run(`
    const rows=[]
    for(const day of [1,17.7]) {
      const s=startShift(undefined,1)
      s.guidance=newGuidance(true)
      const next=()=>chooseCall(s,businessAdvice(s),0)?.topic
      const first=next()
      s.time=day
      finishCall(s,'later',2)
      s.time=day+6
      advanceReminders(s,12)
      if(next()) throw Error('A follow-up interrupted the first order')
      s.time=day+60
      s.month=2
      advanceReminders(s,107.9)
      const early=next()
      advanceReminders(s,.2)
      rows.push([first,early,next()])
    }
    const s=startShift()
    s.guidance=newGuidance(true)
    chooseCall(s,businessAdvice(s),0)
    s.guidance.later={key:'research.9',until:s.time+5}
    const legacy=deserialize(serialize(s))
    if(legacy.guidance.reminders['research.9']!==10||legacy.guidance.later) throw Error('Legacy reminder')
    finishCall(s,'later',10)
    book(s,-foundingCash-45,'Miete','service')
    JSON.stringify([rows,chooseCall(s,businessAdvice(s),0).topic])
  `)
  assert.deepEqual(JSON.parse(results),[[['first',null,'first'],['first',null,'first']],'cash'])
})

test('independent running-time reminders survive reload and disappear with the original job or fault',()=>{
  const results=run(`
    const rows=[]
    for(const minutes of reminderMinutes) {
      const s=startShift()
      s.guidance=newGuidance(true)
      chooseCall(s,businessAdvice(s),0)
      finishCall(s,'later',minutes)
      s.briefings={next:3,count:0,bonuses:0,heard:[]}
      postponeReminder(s.briefings,'wear-0',10)
      advanceReminders(s,59.5)
      const copy=deserialize(serialize(s))
      const g=copy.guidance,b=copy.briefings
      rows.push([g.reminders['first.0'],b.reminders['wear-0']])
      dispatch(copy)
      chooseCall(copy,businessAdvice(copy),0)
      floorEvidence(copy,b,[])
      if(g.reminders||b.reminders) throw Error('Resolved reminder survived')
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(results),[[60.5,540.5],[240.5,540.5],[540.5,540.5]])
})

test('four levels, topic silence, urgent escalation, and one live bank callback after recovery',()=>{
  const flags=run(`
    const s=startShift()
    const g=s.guidance=newGuidance(true)
    const example=(topic,rank,key=topic)=>({key,topic,rank})
    const offers=[example('research',45),example('invoice',25),example('supply',71)]
    const counts=officeMinimum.map((_,level)=>offers.filter(i=>officeCandidate(s,[i],level)).length)
    chooseCall(s,offers,0)
    finishCall(s,'mute')
    s.time=12
    const again=chooseCall(s,offers,0)
    const hintOff=guidanceLevel(s,true)
    g.level=3
    book(s,-foundingCash-20,'Miete','service')
    const debt=chooseCall(s,businessAdvice(s),3)
    const c=deserialize(serialize(s))
    book(c,42,'Zahlung','sale')
    chooseCall(c,businessAdvice(c),3)
    c.guidance.level=0
    c.time+=8
    const recovery=businessAdvice(c).find(i=>i.topic==='recovery')
    ;[counts.join(),again.topic,debt.topic,!!s.hilde.call,!!recovery,!!c.hilde.call,c.guidance.muted[0],
      hintOff,allowFloorReport(s,{kind:'busy'}),allowFloorReport(s,{kind:'heat',urgent:true}),c.money]
  `)
  assert.deepEqual([...flags],['3,2,1,0','research','cash',true,true,false,'supply',2,false,true,22])
})

test('a quiet company can learn about a new investment decades later without repeating its introduction',()=>{
  const flags=run(`
    const s=startShift()
    const g=s.guidance=newGuidance(true)
    chooseCall(s,businessAdvice(s),0)
    finishCall(s,'read')
    g.level=3
    const item={topic:'research',key:'research.hydraulics',rank:48}
    for(let i=0;i<30*12;i++) {
      s.time+=MONTH
      if(chooseCall(s,[item],3)) throw Error('Interrupted quiet play')
    }
    const saved=structuredClone(g)
    checkGuidance(s,()=>{throw Error('Invalid history')})
    g.level=1
    const current=chooseCall(s,[item],g.level)
    ;[saved.level,saved.welcome,saved.history.length,current.topic,current.key]
  `)
  assert.deepEqual([...flags],[3,false,1,'research','research.hydraulics'])
})

test('emergencies return to the same unread call after a reload and never revive an expired action',()=>{
  const flags=run(`
    const s=startShift()
    s.guidance=newGuidance(true)
    const first=chooseCall(s,businessAdvice(s),0)
    const original=JSON.stringify(s.guidance.call)
    const order={topic:'order',key:'order.next',rank:85}
    if(chooseCall(s,[order,first],0)!==first) throw Error('A normal offer cut in')
    book(s,-foundingCash-45,'Miete','service')
    const urgent=chooseCall(s,businessAdvice(s),0)
    const c=deserialize(serialize(s)),g=c.guidance
    finishCall(c,'read')
    if(JSON.stringify(g.call)!==original||g.history.length!==1) throw Error('Lost interrupted note')
    if(chooseCall(c,businessAdvice(c),0)?.key!==first.key) throw Error('Duplicate alert')
    dispatch(c)
    if(chooseCall(c,businessAdvice(c),0)||g.call||!g.history[0].outdated) throw Error('Expired offer still active')
    const end=deserialize(serialize(c))
    if(chooseCall(end,[first],0)) throw Error('Obsolete command restored')
    ;[urgent.topic,g.welcome,end.guidance.history.map(n=>n.topic).join(),!!end.guidance.call]
  `)
  assert.deepEqual([...flags],['cash',false,'first,cash',false])
})

test('a resolved warning restores only a live interruption and leaves queued offers for their turn',()=>{
  const rows=run(`
    const rows=[]
    for(const mode of ['live','expired','legacy']) {
      const s=startShift()
      s.guidance=newGuidance(true)
      const first=businessAdvice(s).find(t=>t.topic==='first')
      const research={topic:'research',key:'research.9',rank:48}
      chooseCall(s,[first,research],0)
      reserveWindow(s)
      book(s,-foundingCash-45,'Miete','service')
      chooseCall(s,businessAdvice(s),0)
      if(mode==='legacy') s.guidance.interrupted.outdated=true
      const c=deserialize(serialize(s)),g=c.guidance
      book(c,100,'Kunde','sale')
      const items=mode==='expired'?[research]:[first,research]
      const resumed=chooseCall(c,items,0)
      if(g.interrupted||resumed?.key!==g.call?.key||g.waiting.join()!==research.key) throw Error(mode)
      rows.push([resumed?.topic,g.history.map(n=>n.topic).join(),g.history.every(n=>n.outdated)])
      if(resumed) finishCall(c,'read')
      c.time+=6
      advanceWindowClock(c,59)
      if(chooseCall(c,items,0)) throw Error('Skipped quiet time')
      advanceWindowClock(c,1)
      if(chooseCall(c,items,0)!==research) throw Error('Lost queued offer')
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(rows),[['first','cash',true],[null,'first,cash',true],[null,'first,cash',true]])
})

test('an expired payroll forecast cannot silence an actual overdraft or consume the interrupted welcome',()=>{
  const result=run(`
    const s=startShift()
    s.guidance=newGuidance(true)
    const next=()=>chooseCall(s,businessAdvice(s),0)
    const welcome=next()
    book(s,1-foundingCash,'Miete','service')
    const warning=next()
    book(s,-46,'Miete','service')
    const debt=next(),g=s.guidance
    ;[warning.risk,debt?.risk,g.history.length,g.history[0].outdated,g.interrupted?.key===welcome.key,
      g.call?.key===debt?.key&&pendingDecisions(s).some(d=>d.key===debt?.key)]
  `)
  assert.deepEqual([...result],['forecast','debit',1,true,true,true])
})

test('opening queue survives a reload, refreshes current terms and drops a resolved topic',()=>{
  const result=run(`
    const s=startShift()
    s.guidance={...newGuidance(true),quiet:explorationSeconds}
    const project={topic:'research',key:'research.9',rank:48,cost:120}
    const stale={topic:'invoice',key:'invoice.1',rank:60}
    const later={topic:'expansion',key:'expansion.2',rank:66}
    const first=businessAdvice(s).find(t=>t.topic==='first')
    for(let i=0;i<5;i++) {
      if(chooseCall(s,[first,stale,project],0)) throw Error('Interrupted exploration')
    }
    advanceWindowClock(s,89)
    const c=deserialize(serialize(s)),queue=c.guidance.waiting.join()
    c.time=45
    c.month=1
    const items=[...businessAdvice(c).filter(t=>t.topic==='first'),later,{...project,cost:85}]
    if(chooseCall(c,items,0)) throw Error('Lost quiet time on reload')
    advanceWindowClock(c,1)
    const greeting=chooseCall(c,items,0)
    reserveWindow(c)
    advanceWindowClock(c,80)
    finishCall(c,'read')
    c.time+=30
    advanceWindowClock(c,59)
    if(chooseCall(c,items,0)) throw Error('Interrupted reading break')
    advanceWindowClock(c,1)
    const offer=chooseCall(c,items,0)
    ;[queue,greeting.topic,offer.key,offer.cost,c.guidance.waiting.join()]
  `)
  assert.deepEqual([...result],['first.0,invoice.1,research.9','first','research.9',85,'expansion.2'])
})

test('a queued reading suggestion yields to a new business decision and stays out of the decision tray',()=>{
  const result=run(`
    const s=startShift()
    s.guidance={...newGuidance(),quiet:60}
    const book={topic:'reading',key:'reading.0.cart.traffic.0',rank:30}
    const project={topic:'research',key:'research.9',rank:48,cost:120}
    chooseCall(s,[book],0)
    const c=deserialize(serialize(s))
    advanceWindowClock(c,60)
    const first=chooseCall(c,[book,project],0)
    finishCall(c,'read')
    c.time+=6
    const next=chooseCall(c,[book],0)
    ;[first.topic,next.topic,c.guidance.decisions[book.key],deserialize(serialize(c)).guidance.call.key]
  `)
  assert.deepEqual([...result],['research','reading',undefined,'reading.0.cart.traffic.0'])
})

test('a binding deadline takes priority without cutting the break short or reviving a completed introduction',()=>{
  assert.equal(run(`
    const s=startShift()
    s.guidance={...newGuidance(true),quiet:explorationSeconds}
    const calls=()=>chooseCall(s,businessAdvice(s),0)
    if(calls()) throw Error('Early introduction')
    s.job.due=0
    const deadline=calls()
    reserveWindow(s)
    finishCall(s,'read')
    const remaining=s.guidance.quiet
    dispatch(s)
    advanceWindowClock(s,90)
    const topics=businessAdvice(s)
    chooseCall(s,topics,0)
    deadline.topic==='order'&&deadline.urgent.left>0&&remaining===90&&
      !topics.some(i=>i.topic==='first')&&!s.guidance.waiting?.includes('first.0')
  `),true)
})

test('preferences and saved knock metadata reject broken records without changing older snapshots',()=>{
  for(const change of ['g.level=4','g.muted=["unknown"]','g.call={topic:"first"}',
    'g.interrupted={topic:"first"}','g.call={key:"first.0",topic:"first",at:0,line:0,outdated:"yes"}',
    'g.history=[{topic:"supply",key:"x",line:2,at:s.time+1}]',
    'g.quiet=-1','g.quiet=91','g.waiting=[1]','g.waiting=["first.0","first.0"]',
    'g.reminders={"first.0":-1}','g.reminders={"first.0":601}',
    's.briefings={next:3,count:0,bonuses:0,heard:[],reminders:{"wear-0":"no"}}',
    's.briefings={next:3,count:0,bonuses:0,heard:[],voices:{air:256}}']) {
    assert.throws(()=>run(`const s=startShift(),g=s.guidance=newGuidance();${change};deserialize(serialize(s))`),/Dateiformat/)
  }
})
