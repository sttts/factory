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
    const listed=s.news[0].industry.find(t=>t.id===p.id&&t.kind==='help')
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
    ;[listed.amount,cost.buy<before,...options,s.money===5000-cost.need+Math.ceil(cost.need*1.08),!r.loan]
  `)
  assert.deepEqual([...result],[119,true,25,51,100,true,true])
})

test('capital calls stay in the paper while stale catch-all warnings retire on reload',()=>{
  const flags=model(`
    let s=startShift()
    const first=plantAt(s,1)
    const extra=s.news[0].extra
    rescueCall(s,first)
    const quiet=!s.noticeBoard?.length&&!s.messages.length&&s.news[0].extra===extra
    const strip=businessItems(s).some(t=>t.key.startsWith('rival:'))
    announce(s,siteFor(first).name+' · Kapital gesucht','warning','region','rival-help')
    announce(s,'Vertragsende','warning','clients','renew:1')
    s=deserialize(serialize(s))
    const restored=s.noticeBoard.length===1&&s.noticeBoard[0].key==='renew:1'&&!Object.keys(s.achievements||{}).length

    // The first payroll takes the balance below the floor. Neither this nor a second call deserves an alert.
    s.time=MONTH
    monthEnd(s)
    rescueCall(s,plantAt(s,2))
    const text=serialize(s)
    s=deserialize(text)
    const p=plantAt(s,1)
    ;[quiet,!strip,restored,serialize(s)===text,s.noticeBoard.map(n=>n.key).join()==='renew:1',
      reserveStatus(s).cash===279,!careerDone(s,'reserve'),s.history[0].month===0,s.history[0].profit===0,
      s.messages.some(m=>m.text.includes('Kapital gesucht')),
      s.news[0].industry[0].id===2,s.news[1].industry[0].id===1,!rescueRisk(s,p),!rescueRisk(s,plantAt(s,2)),
      tradeShares(s,p,1),holding(p)===1,rescueRisk(s,p)==='Beteiligung · 1 %',tradeShares(s,p,-1),!rescueRisk(s,p)]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})

test('only ongoing commitments expose the player to a neighbour seeking capital',()=>{
  model(`
    const s=startShift(undefined,0,45),p=plantAt(s,1),other=plantAt(s,2),name=siteFor(p).name
    const check=expected=>{
      const actual=rescueRisk(s,p)
      if(actual!==expected) throw Error('Expected '+expected+', got '+actual)
    }

    // No unsigned quote, previous invoice or earlier tenant makes us a trading partner.
    rescueCall(s,p)
    s.network.clients[name]={orders:3,contract:{end:s.month}}
    s.contracts[0].name=name
    s.orderQueue.push({name,office:rivalOffice(other)})
    check()
    s.orderQueue[0].office=rivalOffice(p)
    check('Dein Kunde')
    s.purchase.source=p.id
    check('Kunde und Lieferant')
    s.orderQueue=[]
    check('Dein Lieferant')
    s.purchase=null
    check()

    // A shipment still counts between packing and the actual handover.
    s.job.name=name
    check('Dein Kunde')
    s.job.name=customers[0]
    s.lines.push({customer:name,remaining:1})
    check('Dein Kunde')
    s.lines[0].remaining=0
    check()
    s.freight=[{customer:name}]
    check('Dein Kunde')
    s.freight=[]

    // Check ongoing agreements and both ways to end the appeal.
    s.network.clients[name].contract.end++
    check('Dein Kunde')
    s.month++
    check()
    p.rival.accord={product:null,until:s.month+1}
    check('Lieferpakt')
    s.month++
    check()
    p.rival.loan={amount:50,due:s.month+6}
    check('Kredit · 50 M')
    s.month=p.rival.deal.until
    check()
    s.month--
    helpRival(s,p,'decline')
    check()
  `)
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
    s.runout=s.orderQueue.pop()
    roles.push(boycottTrade(s,p))
    delete s.runout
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
  assert.deepEqual([...roles],['Kein Handel','Dein Kunde','Kunde und Lieferant','Kunde und Lieferant','Dein Lieferant','Kunde und Lieferant'])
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

test('reporting either conspirator costs five marks once and limits only free supplies until the verdict',()=>{
  model(`
    for(const id of [2,3]) {
      let s=startShift()
      s.month=s.network.lastMonth=18
      s.time=MONTH*s.month+12
      s.available[0]=59
      const other=s.available[1],stock=s.stock[0],signed=JSON.stringify(s.purchase)
      finishTalks(s,{from:2,to:3,kind:'alliance'})
      const p=plantAt(s,id)
      s.money=4.99
      const before=serialize(s)
      if(influenceRival(s,p,'report')||serialize(s)!==before) throw Error('short of cash')
      s.money=5
      if(!influenceRival(s,p,'report')||s.money!==0||s.ledger[0].amount!==-5||p.rival.audit.due!==19) throw Error('fee')
      if(s.available[0]!==14||s.available[1]!==other||s.stock[0]!==stock||JSON.stringify(s.purchase)!==signed) throw Error('supply')
      s=deserialize(serialize(s))
      s.money=300
      const leader=plantAt(s,2),paid=serialize(s)
      if(pendingBoycott(s)||helpRival(s,leader,'decline')||helpRival(s,leader,'pay')||
         influenceRival(s,leader,'report')||influenceRival(s,plantAt(s,3),'report')||serialize(s)!==paid) throw Error('second decision')
      if(businessItems(s).some(t=>t.key.startsWith('rival:'))) throw Error('resolved demand in the business strip')

      // Even a purchase during the investigation must not restore or spend next month's supply.
      s.purchase=null
      if(!orderMaterials(s,50)||s.purchase.qty!==14||s.available[0]) throw Error('orders still unrestricted')
      s=deserialize(serialize(s))
      const market=deserialize(serialize(s))
      market.month++
      delete plantAt(market,2).rival.deal
      refreshMarket(market)
      s.month++
      s.time=s.month*MONTH
      refreshMarket(s)
      inspectRival(s,plantAt(s,id))
      if(plantAt(s,2).rival.deal||s.network.boycott||s.available[0]!==market.available[0]) throw Error('new market')
    }
  `)
})

test('an early breakup releases only withheld supply and a late tip never replaces a decision',()=>{
  model(`
    for(const id of [2,3]) {
      const s=startShift()
      s.month=s.network.lastMonth=18
      s.time=s.month*MONTH
      s.money=10000
      s.available[0]=59
      s.purchase=null
      finishTalks(s,{from:2,to:3,kind:'alliance'})
      const p=plantAt(s,id)
      s.mayor=newMayor()
      s.mayor.favor=0
      if(influenceRival(s,p,'report')||!pendingBoycott(s)||s.money!==10000||s.available[0]!==59) throw Error('late tip')
      s.mayor.favor=50
      if(!influenceRival(s,p,'report')||!orderMaterials(s,3)) throw Error('early tip')
      if(!tradeShares(s,p,51)||s.available[0]!==56||s.purchase.qty!==3) throw Error('early breakup')
    }
  `)
})

test('paying protects the whole offer, declining quarters three months, and ordinary reports remain free',()=>{
  model(`
    for(const option of ['pay','decline']) {
      const s=startShift()
      s.month=s.network.lastMonth=18
      s.time=s.month*MONTH
      s.money=1000
      s.available[0]=97
      const p=plantAt(s,2)
      finishTalks(s,{from:2,to:3,kind:'alliance'})
      if(!helpRival(s,p,option)) throw Error('decision')
      const fee=option==='pay'?40:0
      const free=fee?97:24
      if(s.money!==1000-fee||s.available[0]!==free) throw Error('immediate')
      if(!influenceRival(s,plantAt(s,4),'report')||s.money!==1000-fee||s.available[0]!==free) throw Error('ordinary tip')
      for(let month=19;month<=21;month++) {
        s.month=month
        s.time=month*MONTH
        const ordinary=structuredClone(s)
        delete ordinary.network.boycott
        refreshMarket(ordinary)
        refreshMarket(s)
        const divisor=!fee&&month<21?4:1
        if(s.available[0]!==Math.floor(ordinary.available[0]/divisor)) throw Error('duration '+month)
      }
    }
  `)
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
