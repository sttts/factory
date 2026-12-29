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
    const delayed=s.time-s.briefings.since>=2&&!atWork(w,'report')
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
    // Blocking just the door leaves a detour around the partition. Block the actual drop instead.
    s.objects.push(footprint('wall',...deliveryPoint(s),0))
    s.talks=false
    s.revision++
    const a=runTo('knock')
    answerBriefing(s,'later')
    const short=a.delay
    const b=runTo('knock',43),w=briefingWorker(s,b)
    const reminder=a.key===b.key&&s.briefings.deferred===b.key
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

test('ordinary pay reviews wait for the first payment but never beyond the eighth month',()=>{
  const flags=model(hall+`
    for(let i=0;i<30;i++) tick(s)
    s.time=(s.month=6)*MONTH
    for(const w of s.workers) w.wage=1
    const waiting=staffDemand(s)
    s.achievements={receipt:{month:6}}
    const paid=staffDemand(s)
    delete s.achievements.receipt
    s.time=(s.month=8)*MONTH
    ;[!!waiting,paid?.kind,staffDemand(s)?.kind]
  `)
  assert.deepEqual([...flags],[false,'raise','raise'])
})

test('a personal pay request reaches reception and offers three permanent raises, once only',()=>{
  const flags=model(hall+`
    s.talks=false
    s.wage=75
    const v=runTo('knock',50)
    const result=[v.key==='raise-'+v.serial,answerBriefing(s,'raise'),answerBriefing(s,'admit'),answerBriefing(s,'advice')]
    for(const action of ['raise','raise2','raise3','decline']) {
      const copy=deserialize(serialize(s)),w=briefingWorker(copy,v),money=copy.money
      result.push(answerBriefing(copy,action,raiseQuote(copy,w,action)),monthlyWage(copy,w),payroll(copy),w.goodwill,copy.money===money,copy.briefings.bonuses,
        copy.workers.every(other=>other===w||other.wage===2),answerBriefing(copy,'raise'),!!staffDemand(copy))
    }
    result
  `)
  assert.deepEqual([...flags],[true,false,true,false,
    true,2,14,8,true,0,true,false,false,true,2.5,14.5,12,true,0,true,false,false,
    true,3,15,16,true,0,true,false,false,true,1.5,13.5,-8,true,0,true,false,false])
})

test('personal raises match the payslip and the next ledger entry after saving, including overtime',()=>{
  const flags=model(hall+`
    s.talks=false
    s.wage=75
    const v=runTo('knock',50)
    answerBriefing(s,'admit')
    const result=[]
    for(const [rate,hours] of [[75,8],[100,8],[104.25,10],[125,9],[125,8]]) {
      const copy=deserialize(serialize(s)),w=briefingWorker(copy,v)
      copy.wage=rate
      copy.hours=hours
      w.joined=copy.month-6
      const total=payroll(copy)
      const accepted=answerBriefing(copy,'raise',raiseQuote(copy,w,'raise'))
      const loaded=deserialize(serialize(copy)),paid=briefingWorker(loaded,v)
      result.push(accepted,monthlyWage(loaded,paid),usualWage(loaded,paid))
      monthEnd(loaded)
      result.push(bankAmount(-loaded.ledger.find(e=>e.reason==='Löhne').amount-total))
    }
    result
  `)
  assert.deepEqual([...flags],[true,2,3,.5,true,2.5,3,.5,true,3.25,3.96,.5,true,3.4,3.48,.5,true,3,3,.5])
})

test('a lone packer requests a second pair of hands and can advertise or hire by trade',()=>{
  const flags=model(hall+`
    s.workers.splice(4,1)
    s.talks=false
    const v=runTo('knock',50)
    answerBriefing(s,'admit')
    s.applicants=[]
    const copy=deserialize(serialize(s))
    const result=[v.key,staffDemand(s).job,answerBriefing(copy,'advert'),copy.jobAds[0]]
    const newcomer={...candidate(s),job:'Verpackung',ability:4}
    s.applicants.push({...candidate(s),job:'Fertigung'},newcomer)
    result.push(answerBriefing(s,'advert'),answerBriefing(s,'recruit'))
    tick(s,step/secondsPerDay)
    result.push(employee(s,4)===newcomer,!!teamBurden(s,employee(s,3)))
    result
  `)
  assert.deepEqual([...flags],['relief-3-4','Verpackung',true,'Verpackung',false,true,true,false])
})

test('the experienced colleague asks for a real course and cannot charge for it twice',()=>{
  const flags=model(hall+`
    s.talks=false
    const peer=employee(s,1)
    peer.ability=1
    const v=runTo('knock',50)
    answerBriefing(s,'admit')
    s.money=15
    const result=[v.key,answerBriefing(s,'coach'),peer.training]
    s.money=16
    result.push(answerBriefing(s,'coach'),answerBriefing(s,'coach'),s.money,peer.training)
    labourMonth(s)
    result.push(peer.ability,peer.training)
    result
  `)
  assert.deepEqual([...flags],['mentor-0-1',false,undefined,true,false,0,1,2,0])
})

test('dismissal and resignation keep three paydays, survive a save and protect the final employee',()=>{
  const flags=model(hall+`
    const w=employee(s,3),pay=payroll(s)
    const result=[giveNotice(s,w.serial),giveNotice(s,w.serial),w.notice.until,w.notice.voluntary]
    const copy=deserialize(serialize(s))
    for(let i=0;i<3;i++) {
      monthEnd(copy)
      result.push(copy.ledger.find(entry=>entry.reason==='Löhne').amount===-pay,!!employee(copy,3))
    }
    result.push(payroll(copy)===pay-w.wage,copy.messages.some(m=>m.text===w.name+' verlässt den Betrieb.'))
    s.mood=0
    labourMonth(s)
    result.push(s.workers.length,s.workers.at(-1).notice.voluntary,s.workers.at(-1).notice.until)
    for(const other of s.workers) giveNotice(s,other.serial)
    result.push(s.workers.filter(w=>!w.notice).length)
    result
  `)
  assert.deepEqual([...flags],[true,false,3,false,true,true,true,true,true,false,true,true,9,true,3,1])
})

test('invalid notice periods and altered pay deadlines cannot enter a save',()=>{
  for(const field of ['until=0','until=4','until=1.5','voluntary=1']) {
    assert.throws(()=>model(hall+`
      giveNotice(s,0)
      s.workers[0].notice.${field}
      deserialize(serialize(s))
    `))
  }
  assert.throws(()=>model(hall+`
    advanceBriefings(s)
    s.briefings.payReview=-1
    deserialize(serialize(s))
  `))
})

test('a short queue in the toolbox workshop clears before the packer leaves the floor',()=>{
  const flags=model(`
    const s=startShift(null,1,1)
    legacyPickup(s)
    arrangeWorkshop(s,0)
    let observed=false
    for(let i=0;i<60*25;i++) {
      tick(s,step/secondsPerDay)
      advanceBriefings(s)
      observed||=!!s.briefings.watch?.startsWith('chat-')
      if(s.briefings.current) throw Error(JSON.stringify(s.briefings.current))
    }
    ;[observed,s.cart.stopped,!!s.briefings.watch]
  `)
  assert.deepEqual([...flags],[true,false,false])
})

// Exercise the browser's real admission check. The original model-only test never saw the hint veto.
test('a novice and a returning owner can both still rescue the premium at the first knock',()=>{
  const results=model(`
    Object.assign(globalThis,{hintBook:{},toolView:false,building:false,floorPlan:null,drag:false,
      registry:{open:false},games:{open:false},$:()=>null})
    const results=[]
    for(const [action,delay] of [['ignore',0],['door',0],['stagger',0],['door',10],['stagger',10]]) {
      const s=startShift()
      legacyPickup(s)
      arrangeWorkshop(s,0)
      hintBook.off=action==='stagger'
      let first,answered
      for(let i=0;i<60*121;i++) {
        tick(s,step/secondsPerDay)
        advanceBriefings(s,briefingBusy(s))
        const v=s.briefings.current
        if(v?.phase!=='knock') continue
        if(answered||!v.key.startsWith('chat-')||s.time>22) throw Error(JSON.stringify(v))
        first??=motionSeconds(s.time)
        if(motionSeconds(s.time)-first<delay) continue
        answered=true
        if(briefingWorker(s,v).job!=='Verpackung') throw Error('Wrong witness')
        answerBriefing(s,'admit')
        answerBriefing(s,'advice')
        if(action==='door') {
          const plan=newRemodel(s)
          editRemodel(plan,{kind:'door',y:6})
          orderRemodel(s,plan)
        }
        if(action==='stagger') sharedBreaks(s,false)
        answerBriefing(s,'thanks')
      }
      if(!answered) throw Error('No warning before the deadline')
      results.push({first,bonus:s.network.holiday,loaded:s.delivered,cash:s.money,mood:s.mood})
    }
    results
  `,['briefing-ui'])
  const [ignored,door,stagger]=results
  assert.equal(ignored.bonus,'verpasst')
  for(const choice of results.slice(1)) {
    assert.equal(choice.first,ignored.first)
    assert.equal(choice.bonus,'geliefert')
    assert.ok(choice.loaded>=24&&choice.loaded>ignored.loaded)
  }
  assert.ok(door.cash<stagger.cash&&door.mood>stagger.mood)
})

test('the office remembers independent problems, yields to danger and never interrupts a driver',()=>{
  const checks=model(`
    const s=startShift()
    for(let i=0;i<180;i++) tick(s,step/secondsPerDay)
    const b=s.briefings={next:0,count:0,bonuses:0,heard:[]}
    const wear={key:'wear-0',kind:'wear',press:s.presses[0]}
    floorEvidence(s,b,[wear])
    const since=s.time
    s.time++
    floorEvidence(s,b,[{key:'road-0',kind:'road'}])
    s.time++
    floorEvidence(s,b,[wear])
    const restored=deserialize(serialize(s)).briefings
    const result=[restored.evidence[wear.key][0]===since]
    b.current={key:'wear-0',phase:'walk',serial:0,start:s.time}
    const witness=employee(s,3)
    for(const y of [10,4,10]) {
      Object.assign(witness.agent,{x:5,y,dx:0,dy:0,frac:0})
      crossing(s,{x:5.5,y:10.5,angle:0})
    }
    advanceBriefings(s)
    result.push(!b.current)
    b.restUntil=s.time+60
    s.fittings[0].buildUntil=s.time+5
    advanceBriefings(s)
    result.push(b.current.key,b.current.remote,b.current.urgent,b.current.serial,
      staffGoal(s,briefingWorker(s,b.current),mapOf(s)).action!=='report')
    const invalid=JSON.parse(serialize(s))
    invalid.state.briefings.evidence['crossing-']=[-1,s.time]
    try {deserialize(JSON.stringify(invalid));result.push(false)} catch {result.push(true)}
    result
  `)
  assert.deepEqual([...checks],[true,true,'crossing-',true,true,3,true,true])
})

test('cash alone belongs to Hilde, but an older outstanding visit can still be answered',()=>{
  const flags=model(`
    const s=startShift()
    s.money=-10
    s.talks=false
    const fresh=briefingTopics(s)
    s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:'cash-',serial:3,start:0,phase:'knock'}}
    const c=deserialize(serialize(s))
    ;[fresh.some(t=>t.kind==='cash'),briefingTopics(c).some(t=>t.kind==='cash'&&t.bill),
      answerBriefing(c,'admit'),answerBriefing(c,'advice'),answerBriefing(c,'thanks'),c.money]
  `)
  assert.deepEqual([...flags],[false,true,true,true,true,-10])
})
