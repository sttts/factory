const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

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
  assert.deepEqual([...results],[false,false,'tip',false,188,3,true,true,1,-12,-17,6,1])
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
  assert.deepEqual([...results],[false,'recruited',false,false,'copied',false,125,31,1,true,20,116])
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
  for(const change of ['r.source={slot:-1,until:1}','r.intelUntil=-2','s.network.dossiers=[151]','s.network.dossiers=[5,5]']) {
    assert.throws(()=>model(`
      const s=startShift(),r=rivalAccount(plantAt(s,1))
      ${change}
      deserialize(serialize(s))
    `))
  }
})
