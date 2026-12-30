const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a director checks wealth, credible bids and shares before a car is dispatched',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,3)
    const refused=beginVisit(s,3,'boss')
    const noTrip=!s.visit&&s.message.includes('keine Zeit')
    const original=visitAccess(s,p).required
    tradeShares(s,p,1)
    const minority=visitAccess(s,p).required
    s.money=1800
    p.ask=3800
    bidForPlant(s,3,1)
    const token=visitAccess(s,p).required
    p.offer=null
    p.ask=1660
    bidForPlant(s,3,1600)
    const bid=visitAccess(s,p)
    const accepted=beginVisit(s,3,'boss')
    ;[refused,noTrip,minority<original,token>wealth(s),bid.required,bid.carpet,accepted,beginVisit(s,1,'sell')]
  `)
  assert.deepEqual([...results],[false,true,true,true,0,true,true,false])
})

test('the appointment survives saving on both journeys and at the negotiating table',()=>{
  const result=model(`
    let s=startShift()
    const old=serialize(s)
    if(!validateVisits(s)||serialize(s)!==old) throw Error('legacy state changed')
    globalThis.visitTrip=()=>({toCar:4,road:6,toDoor:2,total:12,walk:[[1,2,3],[2,4,0]],bay:[2,4]})
    beginVisit(s,1,'buy')
    advanceVisits(s,5)
    const check=()=>{
      const copy=deserialize(serialize(s))
      if(!validateVisits(copy)||serialize(s)!==serialize(copy)) throw Error('unreadable route')
      return copy
    }
    s=check()
    const invalid=signVisit(s,0)
    const arrival=advanceVisits(s,7)
    s=check()
    const repeat=advanceVisits(s,100)
    returnFromVisit(s)
    advanceVisits(s,4)
    s=check()
    const home=advanceVisits(s,8)
    ;[invalid,arrival,repeat,home,s.visit]
  `)
  assert.deepEqual([...result],[false,'meeting',null,'home',null])
})

test('a counteroffer creates a binding job and market sales wait for actual delivery',()=>{
  const values=model(`
    const s=startShift()
    beginVisit(s,1,'buy')
    advanceVisits(s,30)
    const first=signVisit(s,15),counter=s.visit.counter
    const terms=visitTerms(s)
    const second=signVisit(s,counter),again=signVisit(s,counter)
    const j=s.orderQueue.shift()
    const before=marketShare(s,0).own
    s.job=j
    s.delivered=j.qty
    dispatch(s)
    ;[first,counter>0,second,again,j.tender,j.price>terms.price,j.name===sites[1].name,before,marketShare(s,0).own,s.accounts[0].amount===Math.round(j.price*j.qty)]
  `)
  assert.deepEqual([...values],[false,true,true,false,true,true,true,0,48,true])
})

test('an immediate sale removes the matching component and reports the units only once',()=>{
  const values=model(`
    const s=startShift()
    s.skills.push(9)
    s.components={9:12}
    beginVisit(s,5,'buy')
    advanceVisits(s,30)
    const t=visitTerms(s),before=s.money
    const sale=signVisit(s,0)
    const again=signVisit(s,0)
    ;[t.product,t.type,sale,again,s.components[9],marketShare(s,9).own,s.money>before,s.totalSales,validateVisits(s)]
  `)
  assert.deepEqual([...values],[9,'goods',true,false,0,12,true,12,true])
})

test('a material deal reserves a real truck, raw stock, market availability and space exactly once',()=>{
  const values=model(`
    const s=startShift(),p=plantAt(s,1)
    beginVisit(s,1,'sell')
    advanceVisits(s,30)
    s.stock[2]=storage(s).free
    const blocked=signVisit(s,0)
    s.stock[2]-=5
    const before=[s.money,p.stock[0],s.available[0]]
    const signed=signVisit(s,7)
    const orders=supplierPurchases(s),{cost:paid,qty}=orders.find(order=>order.source===1)
    ;[blocked,signed,orders.length,qty,storage(s).free,before[1]-p.stock[0],before[2]-s.available[0],
       s.money===Math.round((before[0]-paid)*100)/100,paid<s.materials[0]*5,signVisit(s,0),marketShare(s,0).own]
  `)
  assert.deepEqual([...values],[false,true,2,5,0,5,5,true,true,false,0])
})

test('the envelope costs cash either way and a scandal blocks the site and hurts tenders',()=>{
  const values=model(`
    const results=[]
    for(const seed of [0,1200]){
      const s=startShift()
      beginVisit(s,1,'buy')
      advanceVisits(s,30)
      const before=s.money,t=bribeTerms(s,visitTerms(s))
      s.seed=seed
      bribeContact(s)
      const repeat=bribeContact(s)
      const approved=signVisit(s,15)
      const spent=before-s.money
      returnFromVisit(s)
      advanceVisits(s,30)
      const reentry=beginVisit(s,1,'sell')
      results.push(repeat,approved,spent===t.cost+(approved?0:t.fine),s.network.reputation,reentry)
      if(!approved) {
        s.month+=6
        results.push(beginVisit(s,1,'boss'))
      }
    }
    ;results
  `)
  assert.deepEqual([...values],[false,false,true,24,false,true,false,true,true,40,true])
})

test('a 51 percent purchase gives operational control, and internal shipments are not sales',()=>{
  const values=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=700
    beginVisit(s,1,'boss')
    advanceVisits(s,30)
    const acquired=signVisit(s,7)
    returnFromVisit(s)
    advanceVisits(s,30)
    beginVisit(s,1,'boss')
    advanceVisits(s,30)
    const set=directVisit(s,'stock')
    returnFromVisit(s)
    advanceVisits(s,30)
    beginVisit(s,1,'sell')
    advanceVisits(s,30)
    const transfer=directVisit(s,'transfer')
    ;[acquired,holding(p),p.owned,set,p.open,p.wholesale,transfer,inbound(s,0,0),marketShare(s,0).own]
  `)
  assert.deepEqual([...values],[true,51,true,true,true,false,true,24,0])
})

test('malformed travel records cannot enter rendering or negotiation',()=>{
  const values=model(`
    const s=startShift()
    beginVisit(s,2,'sell')
    const mutations=[
      v=>v.id=0,v=>v.id=12,v=>v.kind='other',v=>v.elapsed=-1,v=>v.car=9,v=>v.carpet='yes',
      v=>v.stage='meeting',v=>v.trip.walk=[[1]],v=>v.trip.bay=[0,9999],v=>v.trip.road=0,
      v=>v.trip.total++,v=>v.result={type:'order'},v=>v.counter=7
    ]
    ;mutations.map(mutate=>{
      const copy=JSON.parse(JSON.stringify(s))
      mutate(copy.visit)
      return validateVisits(copy)
    })
  `)
  assert.equal(values.some(Boolean),false)
})

test('blocked stairs keep the director at home and a second rejected bid ends the meeting',()=>{
  const values=model(`
    const s=startShift()
    globalThis.visitTrip=()=>null
    const blocked=!beginVisit(s,1,'sell')&&!s.visit&&s.message==='Durchgang blockiert'
    delete globalThis.visitTrip
    beginVisit(s,1,'buy')
    advanceVisits(s,30)
    signVisit(s,15)
    signVisit(s,15)
    ;[blocked,s.visit.result.type,signVisit(s,0),bribeContact(s),!!s.orderQueue.length,validateVisits(s)]
  `)
  assert.deepEqual([...values],[true,'refused',false,false,false,true])
})

test('a visit keeps its car across a model change while the new generation costs nothing',()=>{
  const results=model(`
    const s=startShift()
    s.month=releaseMonth(1974,4)
    s.time=s.month*MONTH
    const cash=s.money
    if(!beginVisit(s,1,'sell')) throw Error('Visit refused')
    s.month++
    s.time=s.month*MONTH
    const copy=deserialize(serialize(s)),badge=car=>directorBadge(car,directorEra(copy)).name
    const pinned=directorEra(copy,copy.visit)
    delete copy.visit.departure
    const legacy=deserialize(serialize(copy))
    ;[pinned,directorEra(legacy,legacy.visit),copy.money===cash,...directorCars.map(badge),
      ...[1973,1975,1995,2018].map(y=>directorEra({month:releaseMonth(y)}))]
  `)
  assert.deepEqual([...results],[0,1,true,'Kompaktwagen','Sportkompakter','Mittelklasse-Limousine',
    'Direktionslimousine','Rolls-Royce',0,1,2,3])
})

test('only an invited guest sees a particular rival, until expiry or a ban',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=100000
    tradeShares(s,p,50)
    const minority=canSeeWorks(s,p)
    beginVisit(s,1,'boss')
    advanceVisits(s,60)
    const wealthy=requestTour(s,1)
    changeTrust(p,4)
    const friendly=canSeeWorks(s,p),wrong=requestTour(s,2)
    const accepted=requestTour(s,1),again=requestTour(s,1)
    const t=deserialize(serialize(s)),q=plantAt(t,1)
    const inside=canSeeWorks(t,q)
    t.visits.bans[1]=6
    const banned=canSeeWorks(t,q)
    delete t.visits.bans[1]
    t.month=3
    const expired=canSeeWorks(t,q)
    tradeShares(s,p,1)
    ;[minority,wealthy,friendly,wrong,accepted,again,inside,banned,expired,canSeeWorks(s,p),p.rival.tourUntil]
  `)
  assert.deepEqual([...results],[false,false,false,false,true,false,true,false,false,true,undefined])
})

test('friendship alone, unfinished trips and meetings with other departments give no access',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    changeTrust(p,4)
    const before=requestTour(s,1)
    beginVisit(s,1,'sell')
    advanceVisits(s,60)
    const seller=requestTour(s,1)
    returnFromVisit(s)
    advanceVisits(s,60)
    beginVisit(s,1,'boss')
    const onRoad=requestTour(s,1)
    advanceVisits(s,60)
    s.visit.bribe=20
    const bribe=requestTour(s,1)
    s.visit.bribe=0
    s.visit.result={type:'refused'}
    ;[before,seller,onRoad,bribe,requestTour(s,1),canSeeWorks(s,p)]
  `)
  assert.deepEqual([...results],[false,false,false,false,false,false])
})
