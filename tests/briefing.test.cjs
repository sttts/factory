const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Let the real cart, two colleagues in the doorway and the office stairs drive the first visit.
const hall=`
  const s=startShift()
  function runTo(phase,days=23) {
    for(let i=0;i<days*secondsPerDay/step;i++) {
      tick(s,step/secondsPerDay)
      advanceBriefings(s)
      if(s.briefings.current?.phase===phase) return s.briefings.current
    }
    throw Error(JSON.stringify(s.briefings))
  }
`

test('a knock comes after the actual walk and climb, respects the desk and survives saving',()=>{
  const flags=model(hall+`
    const v=runTo('walk'),w=briefingWorker(s,v)
    const delayed=s.time>10&&!atWork(w,'report')
    runTo('climb')
    const atDoor=atWork(w,'report')&&cell(w.agent.x,w.agent.y)===cell(...officeExit(s))
    s.time+=2
    advanceBriefings(s,true)
    const waited=v.phase==='climb'
    advanceBriefings(s)
    const copy=deserialize(serialize(s))
    const result=[delayed,atDoor,waited,v.phase,copy.briefings.current.phase,copy.briefings.current.serial===w.serial,
      answerBriefing(copy,'twenty'),answerBriefing(copy,'admit'),answerBriefing(copy,'five')]
    const back=deserialize(serialize(copy))
    result.push(back.briefings.current.phase,answerBriefing(back,'advice'))
    const before=back.money,prior=back.expenses
    result.push(answerBriefing(back,'twenty'),answerBriefing(back,'twenty'),before-back.money,back.expenses-prior,
      briefingWorker(back,v).goodwill,deserialize(serialize(back)).briefings.current.phase)
    result
  `)
  assert.deepEqual([...flags],[true,true,true,'knock','knock',true,false,true,false,'talk',true,true,false,20,20,16,'return'])
})

test('fixed problems do not knock, and a missing employee cannot strand the game',()=>{
  const flags=model(hall+`
    const v=runTo('climb')
    s.cart.stopped=false
    s.chatting=false
    s.time+=2
    advanceBriefings(s)
    const changed=v.phase
    s.workers=s.workers.filter(w=>w.serial!==v.serial)
    advanceBriefings(s)
    ;[changed,s.briefings.current,s.briefings.count,s.briefings.bonuses]
  `)
  assert.deepEqual([...flags],['return',undefined,0,0])
})

test('one reminder only for an unresolved fault and a refusal lowers trust',()=>{
  const flags=model(hall+`
    // A structural blockage lasts longer than the ordinary coffee break.
    s.doors.clear()
    s.talks=false
    s.revision++
    const a=runTo('knock')
    answerBriefing(s,'later')
    const short=a.delay
    const b=runTo('knock',43),w=briefingWorker(s,b)
    const reminder=s.briefings.deferred===b.key
    answerBriefing(s,'dismiss')
    const trust=w.goodwill
    s.time+=2
    advanceBriefings(s)
    s.time+=61
    advanceBriefings(s)
    ;[short,reminder,trust,s.briefings.heard.includes(b.key),s.briefings.watch!==b.key]
  `)
  assert.deepEqual([...flags],[15,true,-8,true,true])
})

test('a supplier awaiting payment also exposes the upstream route blocked inside the tooling plant',()=>{
  const facts=model(`
    const s=startShift(undefined,1)
    s.money=-36.52
    s.network.parts.stamp=36
    s.network.parts.join=0
    s.network.buyParts=true
    const welder=s.objects.find(o=>o.type==='join')
    welder.status='Wartet auf freien Weg'
    for(const p of s.presses) p.state='Zulieferer wartet auf Geld'
    const t=briefingTopics(s)[0],r=t.report.primary
    const before=[t.kind,t.blocked,r.target===welder,r.effects.has(s.presses[0]),r.effects.has(s.presses[1]),r.part]
    s.objects.push({...welder,status:'Läuft'})
    before.push(briefingTopics(s)[0].report.primary.target!==welder)
    before
  `)
  assert.deepEqual([...facts],['credit',true,true,true,true,'join',true])
})

test('the first edition without visits still loads, invalid phases and unearned bonuses are rejected',()=>{
  const flags=model(hall+`
    const old=deserialize(serialize(s))
    const v=runTo('knock')
    const copy=JSON.parse(serialize(s))
    copy.state.briefings.current.phase='forged'
    let rejected=false
    try {deserialize(JSON.stringify(copy))} catch {rejected=true}
    s.money=4
    answerBriefing(s,'admit')
    answerBriefing(s,'advice')
    const result=[old.briefings,rejected,answerBriefing(s,'five'),answerBriefing(s,'twenty'),s.money,v.phase]
    result.push(answerBriefing(s,'thanks'),briefingWorker(s,v).goodwill)
    result
  `)
  assert.deepEqual([...flags],[undefined,true,false,false,4,'advice',true,4])
})

test('the preview follows moved stations, local air peaks and the active receiving bay',()=>{
  const flags=model(`
    const s=startShift(),v={phase:'talk'}
    const site=topic=>briefingSite(s,v,topic)
    const target=primary=>site({report:{primary}})
    const same=(a,b)=>a.join()===b.join()
    Object.assign(s.presses[1],{x:2,y:7})
    s.air={[cell(3,4)]:[800,0],[cell(8,3)]:[0,650]}
    s.eastGate=true
    const stock={stage:'feed',target:'stock:0',product:0}
    const east=target(stock).point
    s.purchase.dock=8
    ;[same(target({target:s.presses[1]}).point,equipmentPoint(s.presses[1])),
      same(site({kind:'heat'}).point,[8.5,3.5,1.3]),same(site({kind:'air'}).point,[3.5,4.5,1.3]),
      same(east,receivingBay(undefined,s)),same(target(stock).point,receivingBay(8,s)),
      !site({kind:'cash'}),!site({kind:'shift'}),!site({kind:'patent'})]
  `,['briefing-ui'])
  assert.deepEqual([...flags],Array(8).fill(true))
})

test('an accepted maintenance visit remembers the press without keeping a stale fault or replaying the charge',()=>{
  const flags=model(`
    const s=startShift(),p=s.presses[0]
    service(s,p)
    const v={serial:3,phase:'advice',key:'wear-0',start:s.time,ordered:true,site:'press:0'}
    s.briefings={next:0,heard:[],count:0,bonuses:0,current:v}
    const copy=deserialize(serialize(s))
    const result=[briefingSite(copy,copy.briefings.current).machine===copy.presses[0],copy.money===s.money]
    for(const site of ['press:2','door:6','chair']) {
      v.site=site
      try {deserialize(serialize(s));result.push(false)} catch {result.push(true)}
    }
    result
  `,['briefing-ui'])
  assert.deepEqual([...flags],[true,true,true,true,true])
})
