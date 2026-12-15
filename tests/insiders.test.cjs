const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// An independent rival facing a poor but still solvent employer.
function counterspy(code) {
  return [...model(`
    const s=startShift(),p=plantAt(s,2),w=s.workers[0],r=rivalAccount(p)
    s.money=200
    s.mood=23
    r.cash=500
    r.age=12
    s.network.competition={seed:1000}
    function advance(month) {
      s.month=s.network.lastMonth=month
      s.time=month*MONTH
      publish(s)
      approachMonth(s,[p])
    }
    s.month=s.network.lastMonth=12
    s.time=s.month*MONTH
    ${code}
  `)]
}

test('only disgruntled employees with little trust attract offers, and only funded rivals make one at a time',()=>{
  const result=counterspy(`
    s.network.competition.seed=2000
    s.mood=75
    approachMonth(s,[p])
    const seed=s.network.competition.seed
    s.mood=23
    w.goodwill=15
    const loyal=startApproach(s,p,w,'stop')
    w.goodwill=0
    r.cash=89
    const broke=startApproach(s,p,w,'stop')
    r.cash=500
    approachMonth(s,[p])
    const a=s.network.approach
    const repeated=startApproach(s,p,w,'tip')
    ;[seed,loyal,broke,a.buyer,a.due,approachedWorker(s).serial===a.serial,repeated,s.network.nextApproach]
  `)
  assert.deepEqual(result,[2000,false,false,2,14,true,false,26])
})

test('a saved offer follows its recipient, a loyalty payment works once and the mayor can act on the evidence',()=>{
  const result=counterspy(`
    startApproach(s,p,w,'stop')
    advance(13)
    const t=deserialize(serialize(s)),q=plantAt(t,2)
    const wrong=keepEmployee(t,t.workers[1].serial)
    const kept=keepEmployee(t,w.serial)
    const again=keepEmployee(t,w.serial)
    const proof=rivalViolation(t,q)
    influenceRival(t,q,'report')
    t.month=q.rival.audit.due
    inspectRival(t,q)
    ;[r.cash,wrong,kept,again,t.money,!!t.network.approach,proof,q.rival.cash<r.cash,rivalViolation(t,q)]
  `)
  assert.deepEqual(result,[470,false,true,false,182,false,'Bestechung',true,''])
})

test('a better climate, an answered request or taking over the rival prevents a leak',()=>{
  for(const action of ['s.mood=60','w.request={key:"hours",month:12};followUp(s,w)','s.money=10000;tradeShares(s,p,51)']) {
    const result=counterspy(`
      startApproach(s,p,w,'tip')
      ${action}
      advance(14)
      ;[!!s.network.approach,!!r.insight,s.checks.length]
    `)
    assert.deepEqual(result,[false,false,0])
  }
})

test('a fulfilled request prevents a stale button from charging a bonus and a departure clears the offer',()=>{
  const result=counterspy(`
    s.hours=10
    w.request={key:'hours',month:12}
    startApproach(s,p,w,'stop')
    const early=keepEmployee(s,w.serial,false)
    s.hours=8
    const done=keepEmployee(s,w.serial)
    ;[early,done,s.money,!!s.network.approach]
  `)
  assert.deepEqual(result,[false,true,200,false])
  const left=counterspy(`
    startApproach(s,p,w,'stop')
    s.workers.shift()
    advance(14)
    ;[!!s.incident,!!s.network.approach,r.cash]
  `)
  assert.deepEqual(left,[false,false,470])
})

test('a leaked price limits only this buyer for three months and exposes a real safety issue',()=>{
  const result=counterspy(`
    s.visits=newVisits()
    startApproach(s,p,w,'tip')
    advance(14)
    const t=deserialize(serialize(s))
    const active=visitLimit(t,{id:2})
    const other=visitLimit(t,{id:1})
    t.month=17
    ;[r.cash,active,other>1,visitLimit(t,{id:2})>1,t.checks[0].authority,t.news[0].industry.at(-1).kind]
  `)
  assert.deepEqual(result,[488,1,true,true,'Gewerbeaufsicht','leaked'])
})

test('stolen drawings shorten a rival project and survive reload, patents protect the original',()=>{
  const result=counterspy(`
    s.skills.push(1)
    patentOffice(s).cases.p1={created:0,filed:0}
    const protectedPlan=startApproach(s,p,w,'copy',1)
    delete s.patents.cases.p1
    const plan=startApproach(s,p,w,'copy',1)
    advance(14)
    const t=deserialize(serialize(s)),q=plantAt(t,2)
    t.month=q.rival.study.until
    t.time=t.month*MONTH
    developRival(t,q)
    q.rival.cash=6000
    t.network.land={100:{price:150,owner:2}}
    developLand(t)
    const built=deserialize(serialize(t))
    built.month=built.network.land[100].plan.opening
    built.time=built.month*MONTH
    openBranches(built)
    const saved=deserialize(serialize(built))
    ;[protectedPlan,plan,r.cash,r.study.until,r.study.copied,saved.skills.includes(1),plantAt(saved,100).product]
  `)
  assert.deepEqual(result,[false,true,453,15,true,true,1])
})

test('sabotage stops the presses until recovery or emergency payment, exposure fines the buyer instead',()=>{
  const result=counterspy(`
    startApproach(s,p,w,'stop')
    advance(14)
    const t=deserialize(serialize(s))
    runPress(t,t.presses[0],1)
    const until=t.incident.until,paid=r.cash
    respondToIncident(t)
    s.month=15
    s.time=until-.01
    tick(s,.02)
    ;[paid,t.presses[0].state,until===16*MONTH,!!t.incident,t.money,!!s.incident]
  `)
  assert.deepEqual(result,[410,'Sabotage',true,false,152,false])
  const exposed=counterspy(`
    s.network.competition.seed=2000
    startApproach(s,p,w,'stop')
    advance(14)
    ;[r.cash,!!s.incident,s.news[0].industry.at(-1).kind]
  `)
  assert.deepEqual(exposed,[260,false,'foiled'])
})

test('a disgruntled operator can sell the real takeover threshold and a corroborated lead without accepting a bribe',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1),r=rivalAccount(p)
    const loyal=payInsider(s,p,1,'tip')
    const noContact=payInsider(s,p,0,'stop')
    const point=[-17,6,1],payments=[]
    onPayment=(s,amount,label,location)=>payments.push([amount,...location])
    r.violation=4
    const tip=payInsider(s,p,0,'tip',null,point)
    const again=payInsider(s,p,0,'tip')
    influenceRival(s,p,'report')
    const cost=s.money
    s.money=1000
    bidForPlant(s,p.id,plantBidLimit(s,p))
    const copy=plantAt(deserialize(serialize(s)),1)
    ;[loyal,noContact,tip,again,cost,copy.rival.intelUntil,copy.rival.audit.tip,copy.offer.amount===copy.offer.limit,
      payments.length,...payments[0]]
  `)
  assert.deepEqual([...results],[false,false,'tip',false,288,3,true,true,1,-12,-17,6,1])
})

test('only the paid contact can sell completed research, with a saved discount and intact prerequisites',()=>{
  const results=model(`
    let s=startShift()
    s.network.competition={seed:1000}
    const p=plantAt(s,5)
    const quote=researchQuote(s,productTech(10))
    const before=payInsider(s,p,0,'copy',10)
    const recruited=payInsider(s,p,0,'recruit')
    const wrong=payInsider(s,p,1,'copy',10)
    const invented=payInsider(s,p,0,'copy',57)
    s=deserialize(serialize(s))
    const result=payInsider(s,plantAt(s,5),0,'copy',10)
    const repeated=payInsider(s,plantAt(s,5),0,'copy',10)
    const copy=deserialize(serialize(s))
    const after=researchQuote(copy,productTech(10))
    learn(copy,productTech(10))
    const blocked=!copy.research&&!copy.skills.includes(10)
    copy.skills.push(9)
    learn(copy,productTech(10))
    ;[before,recruited,wrong,invented,result,repeated,quote.cost,after.cost,after.months,blocked,copy.research.id,copy.money]
  `)
  assert.deepEqual([...results],[false,'recruited',false,false,'copied',false,125,31,1,true,20,216])
})

test('an unfinished project is unavailable and stealing an active project saves time without refunding the lab',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1),r=rivalAccount(p)
    s.network.competition={seed:1000}
    s.month=12
    s.time=s.month*MONTH
    s.skills.push(1)
    s.money=500
    r.study={product:15,until:13}
    r.cash=-10
    r.losses=4
    const none=insiderPlans(s,p).length
    delete r.study
    r.known.push(15)
    learn(s,productTech(15))
    const before=s.money
    payInsider(s,p,0,'recruit')
    const result=payInsider(s,p,0,'copy',15)
    const copy=deserialize(serialize(s))
    ;[none,result,before-copy.money,copy.research.remaining,copy.skills.includes(15),copy.network.dossiers[0]]
  `)
  assert.deepEqual([...results],[0,'copied',57,1,false,15])
})

test('sabotage suspends production through transfer, restarts in two months and makes the newspaper',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,5)
    s.network.competition={seed:1000}
    s.money=5000
    runNeighbour(s,p,siteFor(p),2)
    const work=JSON.stringify(p.shop)
    payInsider(s,p,0,'recruit')
    const done=payInsider(s,p,0,'stop')
    const again=payInsider(s,p,0,'stop')
    const output=independentOutput(s,p)
    tradeShares(s,p,51)
    runNeighbour(s,p,siteFor(p),3)
    const copy=deserialize(serialize(s)),q=plantAt(copy,5)
    const news=copy.news[0].industry.some(x=>x.kind==='sabotage')
    const same=JSON.stringify(q.shop)===work
    copy.month=1
    settleRival(copy,q)
    const closed=!q.open
    copy.month=2
    settleRival(copy,q)
    ;[done,again,output,news,same,closed,q.open,payInsider(copy,q,0,'recruit')]
  `)
  assert.deepEqual([...results],['stopped',false,0,true,true,true,true,false])
})

test('exposure and cooldown survive saves, expired and unaffordable assignments cannot be charged',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    s.network.competition={seed:2000}
    s.money=29
    const rejected=payInsider(s,p,0,'recruit')
    s.money=400
    const caught=payInsider(s,p,0,'recruit')
    const copy=deserialize(serialize(s)),q=plantAt(copy,1)
    const blocked=payInsider(copy,q,0,'recruit')
    copy.network.competition.seed=1000
    copy.month=6
    Object.assign(rivalAccount(q),{losses:6,cash:-20})
    const again=payInsider(copy,q,0,'recruit')
    copy.month=12
    const expired=payInsider(copy,q,0,'stop')
    ;[rejected,caught,blocked,s.money,copy.visits.scandals,copy.news[0].industry.at(-1).kind,again,expired,copy.money]
  `)
  assert.deepEqual([...results],[false,'caught',false,220,1,'spy','recruited',false,190])
})

test('invalid sources and counterfeit research cannot be imported into old or new saves',()=>{
  for(const change of ['r.source={slot:-1,until:1}','r.tourUntil=-1','r.tourUntil=4','r.intelUntil=-2','s.network.dossiers=[151]','s.network.dossiers=[5,5]',
    'r.insight=-1','r.bribery=-1','s.network.nextApproach=1000','r.study={product:15,until:1,copied:true}',
    's.network.approach={buyer:1,serial:0,due:2,kind:"copy",product:2};s.network.nextApproach=14']) {
    assert.throws(()=>model(`
      const s=startShift(),r=rivalAccount(plantAt(s,1))
      ${change}
      deserialize(serialize(s))
    `))
  }
})

test('only a successful recruitment opens the gate, until the contact expires or is used',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,5)
    payInsider(s,p,0,'tip')
    const report=canSeeWorks(s,p)
    s.network.competition={seed:1000}
    payInsider(s,p,0,'recruit')
    const t=deserialize(serialize(s)),q=plantAt(t,5)
    const paid=canSeeWorks(t,q)
    t.month=6
    const expired=canSeeWorks(t,q)
    payInsider(s,p,0,'copy',10)
    const used=canSeeWorks(s,p)
    const first=plantAt(s,1)
    s.network.competition.seed=2000
    const caught=payInsider(s,first,0,'recruit')
    ;[report,paid,expired,used,caught,canSeeWorks(s,first)]
  `)
  assert.deepEqual([...results],[false,true,false,false,'caught',false])
})
