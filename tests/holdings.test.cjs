const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a single extra percentage point gives control without duplicating plant stock or the initial stake',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=1000
    const before=wealth(s)
    tradeShares(s,p,50)
    const minority=[s.money,minorityValue(s),siteOwned(s,1),dispatchTrip(s,1,0,0,0)]
    tradeShares(s,p,1)
    const control=[s.money,minorityValue(s),siteOwned(s,1),Math.round(wealth(s)-before),holding(p)]
    tradeShares(s,p,49)
    ;[...minority,...control,s.money,holding(p),Math.round(wealth(s)-before),dispatchTrip(s,1,0,0,0)]
  `)
  assert.deepEqual([...results],[760,240,false,false,755.2,0,true,0,51,520,100,0,true])
})

test('cash, whole points, offer lock and the price of the remaining shares are enforced',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=120
    const order=[.5,-1,101,26,25].map(points=>tradeShares(s,p,points))
    s.money=500
    bidForPlant(s,1,300)
    const frozen=tradeShares(s,p,-25)
    answerOffer(s,p)
    const quote=[p.counter,remainingPrice(p)]
    bidForPlant(s,1,remainingPrice(p))
    answerOffer(s,p)
    ;[...order,frozen,...quote,holding(p),p.paid,s.money]
  `)
  assert.deepEqual([...results],[false,false,false,false,true,false,338,360,100,480,140])
})

test('minority investors receive a dividend, bear price risk and can sell at the current quote',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=500
    tradeShares(s,p,25)
    s.month++
    advanceNetwork(s,1/60)
    const dividend=Math.round(p.profit*25/2)/100
    const paid=s.ledger[0].reason.startsWith('Dividende')&&dividend>0&&p.dividend===dividend
    const copy=deserialize(serialize(s)),q=plantAt(copy,1)
    const saved=holding(q)===25&&p.ask===q.ask&&q.dividend===dividend&&q.ask!==480
    const sale=tradeShares(copy,q,-25)
    ;[paid,saved,sale,holding(q),q.paid,Math.round((copy.money-dividend-380)*100)-25*q.ask]
  `)
  assert.deepEqual([...results],[true,true,true,0,0,0])
})

test('a subsidiary pays outside owners once and internal shipments create no earnings',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1),q=plantAt(s,2)
    s.money=4000
    tradeShares(s,p,51)
    tradeShares(s,q,51)
    const sent=dispatchTrip(s,1,2,0,0)
    const cash=s.money
    p.net+=100
    settleInvestment(s,p)
    const first=[sent,p.profit,p.dividend,Math.round(cash-s.money)]
    for(let i=0;i<600&&s.network.trips.length;i++) drive(s,s.network.trips[0],.25)
    settleInvestment(s,q)
    settleInvestment(s,p)
    p.net-=20
    settleInvestment(s,p)
    ;[...first,q.stock[0],q.profit,p.profit,p.dividend,Math.round(cash-s.money)]
  `)
  assert.deepEqual([...results],[true,100,-49,49,6,0,-20,0,49])
})

test('new industries join in their debut years, while the industry cycle changes yields and gates',()=>{
  const results=model(`
    const s=startShift(),steel=plantAt(s,1)
    const initial=plantYield(s,steel)
    const counts=[1979,1980,1993,1994,2007,2008].map(y=>{
      s.month=(y-1950)*12-10
      refreshMarket(s)
      openIndustries(s)
      return s.network.plants.length
    })
    for(let i=0;i<24;i++) {
      s.month++
      refreshMarket(s)
      for(const p of s.network.plants) settleInvestment(s,p)
    }
    const solar=plantAt(s,11),old=plantStatus(s,steel),modern=plantStatus(s,solar)
    const later=deserialize(serialize(s))
    ;[...counts,later.network.plants.length,plantYield(s,steel)<initial,plantYield(s,solar)>initial,
      old.grade,modern.grade,old.car.name,modern.car.name,modern.gift.name,...[0,2600,12000,90000].map(fenceGrade)]
  `)
  assert.deepEqual([...results],[9,10,10,11,11,12,12,true,true,0,3,'Alter VW Käfer','Rolls-Royce','Goldstatue',0,1,2,3])
})

test('old ownership flags still mean 100 percent, inconsistent share data is rejected',()=>{
  const results=model(`
    const s=startShift()
    plantAt(s,1).owned=true
    const copy=deserialize(serialize(s))
    advanceNetwork(copy,1/60)
    const bad=[-1,.5,51,101].map(points=>{
      plantAt(s,2).shares=points
      try {deserialize(serialize(s));return false} catch {return true}
    })
    ;[holding(plantAt(copy,1)),holding(plantAt(copy,2)),...bad]
  `)
  assert.deepEqual([...results],[100,0,true,true,true,true])
})

test('each new industry has a two-year building site and cannot be bought before opening',()=>{
  const results=model(`
    const s=startShift(),checks=[]
    for(let id=foundingWorks+1;id<sites.length;id++) {
      const opening=(openingYear(sites[id])-1950)*12-10
      s.month=opening-25
      checks.push(!upcomingWorks(s))
      s.month++
      checks.push(upcomingWorks(s).id===id,!plantAt(s,id),upcomingWorks(s).progress===0)
      const n=frontPage(s)
      checks.push(n.extra,n.headline.includes('Baubeginn'))
      s.month=opening-1
      checks.push(upcomingWorks(s).left===1)
      s.month++
      openIndustries(s)
      checks.push(!upcomingWorks(s),!!plantAt(s,id))
    }
    ;checks
  `)
  assert.ok(results.every(Boolean))
})
