const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a rival finances research, starts a contested auction and builds an operating subsidiary',()=>{
  const results=model(`
    let s=startShift()
    const before=s.money
    for(let i=1;i<=26;i++) {
      s.month=i
      s.time=i*MONTH
      refreshMarket(s)
      publish(s)
      advanceNetwork(s,step)
      if(s.network.auction) {
        const bid=deserialize(serialize(s))
        bid.money=5000
        if(!bid.network.auction.initiated||!raiseLandBid(bid,100)) throw Error('cannot intervene')
      }
      s=deserialize(serialize(s))
    }
    const q=plantAt(s,100),p=plantAt(s,q.parent)
    if(!q.shop||!p.rival.known.includes(q.product)||p.owned||q.owned||s.money!==before) throw Error('plant')
    if(!q.produced||!(p.rival.debt>0)||!Number.isFinite(p.rival.cash)) throw Error('subsidiary ledger')
    const skills=s.skills.slice()
    s.money=100000
    const tools=JSON.stringify(q.shop)
    tradeShares(s,p,51)
    const copy=deserialize(serialize(s))
    ;[p.owned,q.owned,siteOwned(copy,100),JSON.stringify(plantAt(copy,100).shop)===tools,
      copy.skills.join()===skills.join(),copy.news.some(n=>n.industry?.some(m=>m.kind==='open'&&m.target===100))]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true])
})

test('relief offers are negotiable, dated and cannot be accepted twice',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=5000
    const r=rivalAccount(p)
    r.cash=-80
    rescueCall(s,p)
    const listed=businessItems(s).find(t=>t.key==='rival:1')
    const before=rivalTerms(s,p).buy
    if(!helpRival(s,p,'haggle')||helpRival(s,p,'haggle')) throw Error('repeat')
    const cost=rivalTerms(s,p)
    const options=['invest','control','buy'].map(kind=>{
      const copy=deserialize(serialize(s)),q=plantAt(copy,1)
      if(!helpRival(copy,q,kind)||helpRival(copy,q,kind)||copy.money!==5000-cost[kind]) throw Error(kind)
      return holding(q)
    })
    const capital=wealth(s)
    if(!helpRival(s,p,'loan')||wealth(s)!==capital) throw Error('loan')
    s.month=r.loan.due
    r.cash=500
    settleRival(s,p)
    ;[listed.panel,cost.buy<before,...options,s.money===5000-cost.need+Math.ceil(cost.need*1.08),!r.loan]
  `)
  assert.deepEqual([...result],['plant',true,25,51,100,true,true])
})

test('a trip reaches the gate before a merger closes and the minority survives',()=>{
  const result=model(`
    let s=startShift()
    const buyer=plantAt(s,2),target=plantAt(s,1)
    rivalAccount(buyer).cash=3000
    tradeShares(s,target,10)
    rescueCall(s,target)
    helpRival(s,target,'decline')
    planTalks(s,[buyer,target],rivalStream(s))
    let elapsed=0
    for(;elapsed<20000&&s.network.meeting;elapsed++) {
      s.time+=step
      advanceRoads(s,motionSeconds(step))
      if(elapsed===120) {
        if(target.parent||s.network.meeting.queued) throw Error('not on the road')
        s=deserialize(serialize(s))
      }
    }
    const q=plantAt(s,1)
    const copy=deserialize(serialize(s))
    ;[!s.network.meeting,q.parent,holding(q),!q.owned,copy.news[0].industry.filter(m=>m.kind==='merger').length]
  `)
  assert.deepEqual([...result],[true,2,10,true,1])
})

test('gifts, supply agreements and price fixing change real negotiations and quotes',()=>{
  const results=model(`
    const s=startShift(undefined,9),p=plantAt(s,4),other=plantAt(s,2)
    s.money=2000
    if(negotiatePact(s,p,'ring')) throw Error('no trust')
    const price=s.prices[9],demand=s.contracts[9].qty
    const first=influenceRival(s,p,'gift')
    if(!negotiatePact(s,p,'ring')) throw Error('cartel')
    refreshMarket(s)
    const premium=pactPrice(s,9)
    const v={kind:'sell',id:2},a=visitTerms(s,v)
    const accord=negotiatePact(s,other,'pact'),b=visitTerms(s,v)
    const stillBids=landBidders(s,addresses[100]).some(q=>q.id===2)
    const copy=deserialize(serialize(s))
    negotiatePact(copy,plantAt(copy,4),'break')
    ;[first,influenceRival(s,p,'gift'),premium,s.prices[9]>price,s.contracts[9].qty<demand,accord,
      b.price===a.price*.9,stillBids,pactPrice(copy,9)]
  `)
  assert.deepEqual([...results],[true,false,1.18,true,true,true,true,false,1])
})

test('a threat targets our original input, independent of signed business with the two neighbours',()=>{
  const [checks,roles]=model(`
    const s=startShift()
    s.month=18
    s.time=s.month*MONTH
    const p=plantAt(s,2),q=plantAt(s,3),name=siteFor(p).name
    finishTalks(s,{from:p.id,to:q.id,kind:'alliance'})
    const d=p.rival.deal
    s.product=1
    const flags=[pendingBoycott(s)===p,!boycottAt(s,q),boycottHeadline(d).includes(products[0].material)]
    const roles=[]
    s.network.clients[name]={orders:3}
    s.orderQueue.push({name,office:'former'})
    roles.push(boycottTrade(s,p))
    s.orderQueue[0].office=rivalOffice(p)
    roles.push(boycottTrade(s,p))
    s.purchase.source=p.id
    roles.push(boycottTrade(s,p))
    s.orderQueue=[]
    roles.push(boycottTrade(s,p))
    s.network.clients[name].contract={end:s.month+2}
    roles.push(boycottTrade(s,p))
    const quantity=s.purchase.qty,stock=s.stock[0],supply=s.available[0],cash=s.money
    s.money=0
    flags.push(!helpRival(s,p,'pay'),pendingBoycott(s)===p)
    s.money=cash
    helpRival(s,p,'decline')
    flags.push(!pendingBoycott(s),boycottAt(s,p)===s.network.boycott,s.stock[0]===stock,
      s.purchase.qty===quantity,s.available[0]===Math.floor(supply/4),s.money===cash)
    s.month+=3
    flags.push(!boycottAt(s,p))
    ;[flags,roles]
  `)
  assert.ok(checks.every(Boolean))
  assert.deepEqual([...roles],['Kein Handel','Dein Kunde','Kunde und Lieferant','Dein Lieferant','Kunde und Lieferant'])
})

test('only an investigation before the deadline can stand in for a decision',()=>{
  const flags=model(`
    const s=startShift()
    s.month=18
    s.time=s.month*MONTH
    const p=plantAt(s,2),q=plantAt(s,3)
    finishTalks(s,{from:p.id,to:q.id,kind:'alliance'})
    const {until,amount}=p.rival.deal,baseline=s.money
    q.rival.audit={due:until-1,tip:true}
    const timely=!pendingBoycott(s)
    q.rival.audit.due=until
    const late=pendingBoycott(s)===p
    const paid=helpRival(s,p,'pay')
    ;[timely,late,paid,!pendingBoycott(s),!boycottAt(s,p),!s.network.boycott,
      !helpRival(s,p,'pay'),s.money===baseline-amount]
  `)
  assert.ok(flags.every(Boolean))
})

test('a report can dismantle a purchasing alliance, but hearsay alone never proves a violation',()=>{
  const result=model(`
    let s=startShift()
    s.month=18
    s.time=MONTH*s.month
    publish(s)
    const p=plantAt(s,2),q=plantAt(s,3)
    finishTalks(s,{from:p.id,to:q.id,kind:'alliance'})
    if(p.rival.deal.kind!=='pressure') throw Error('no demand')
    const refusal=deserialize(serialize(s)),supply=refusal.available[0]
    helpRival(refusal,plantAt(refusal,2),'decline')
    const report=influenceRival(s,p,'report'),double=influenceRival(s,q,'report')
    s=deserialize(serialize(s))
    s.month++
    publish(s)
    inspectRival(s,plantAt(s,2))
    const after=s.mayor.favor
    s.month+=3
    const innocent=plantAt(s,5)
    influenceRival(s,innocent,'report')
    s.month++
    publish(s)
    inspectRival(s,innocent)
    ;[refusal.available[0]===Math.floor(supply/4),report,double,!plantAt(s,2).rival.deal,!plantAt(s,3).rival.ally,
      after,s.mayor.favor,s.news[0].industry[0].kind]
  `)
  assert.deepEqual([...result],[true,true,false,true,true,55,50,'falseTip'])
})

test('fire, accident and flooding stop output even through a takeover',()=>{
  const outcomes=model(`
    ;['fire','accident','water'].map(kind=>{
      const s=startShift(),p=plantAt(s,7)
      s.money=20000
      rivalIncident(s,p,kind)
      tradeShares(s,p,51)
      advanceNetwork(s,2)
      if(p.started||p.open||p.output) throw Error('unsafe restart')
      const copy=deserialize(serialize(s)),q=plantAt(copy,7)
      copy.month=q.rival.incident.until
      settleRival(copy,q)
      return q.open&&!q.rival.incident&&s.news[0].industry[0].kind===kind
    })
  `)
  assert.deepEqual([...outcomes],[true,true,true])
})

test('corrupt saved ownership, news and director journeys cannot enter the simulation',()=>{
  const errors=model(`
    const s=startShift(),p=plantAt(s,2)
    rivalAccount(p)
    companyTrip(s,p,plantAt(s,3),'alliance')
    rivalNews(s,p,'gossip')
    ;[()=>p.parent=2,()=>p.rival.trust=-22,()=>s.network.meeting.leg=33,()=>s.news[0].industry[0].kind='bogus'].map(edit=>{
      delete p.parent
      p.rival.trust=0
      s.network.meeting.leg=0
      edit()
      try {deserialize(serialize(s));return false} catch {return true}
    })
  `)
  assert.deepEqual([...errors],[true,true,true,true])
})

test('over 75 years the region sees real changes at least every three years, excluding rumours and incidents',()=>{
  const results=model(`
    const s=startShift(),months=[0],totals={}
    for(let i=1;i<=900;i++) {
      s.month=i
      s.time=i*MONTH
      refreshMarket(s)
      openIndustries(s)
      publish(s)
      advanceNetwork(s,step)

      // Run the same route to completion. The separate journey test also checks traffic and signals.
      const t=s.network.meeting
      if(t) {
        finishTalks(s,t)
        delete s.network.meeting
      }
      for(const item of s.news[0].industry||[]) {
        if(!['open','hall','shut','merger','split'].includes(item.kind)) continue
        totals[item.kind]=(totals[item.kind]||0)+1
        if(months.at(-1)!==i) months.push(i)
      }
    }
    const gaps=months.slice(1).map((m,i)=>m-months[i])
    const copy=deserialize(serialize(s))
    ;[totals.open,totals.hall,totals.merger,totals.shut,Math.max(...gaps,900-months.at(-1)),
      allPlants(copy).every(p=>Number.isFinite(p.rival.cash))]
  `)
  const [starts,halls,deals,failures,maximum,solvent]=results
  assert.ok(starts>=10&&halls>=5&&deals>0&&failures>0&&maximum<=36&&solvent,JSON.stringify(results))
})
