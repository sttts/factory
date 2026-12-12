const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a remote plot is bought once, binds cash and becomes contested as industry arrives',()=>{
  const results=model(`
    const s=deserialize(serialize(startShift()))
    const before=wealth(s)
    const free=industrialLots.filter(lot=>!neighbours(s,lot).length).map(lot=>lot.id)
    if(!bidForLand(s,105)||bidForLand(s,105)||bidForLand(s,99)||s.network.auction) throw Error('sale')
    s.month=700
    openIndustries(s)
    ;[...free,s.money,s.network.land[105].owner,wealth(s)-before,neighbours(s,addresses[104])[0].id]
  `)
  assert.deepEqual([...results],[104,105,100,0,0,12])
})

test('only a vacant plot bought with company funds can be sold back',()=>{
  const results=model(`
    const s=startShift()
    s.money=2000
    bidForLand(s,105)
    if(!sellLand(s,105)||sellLand(s,105)) throw Error('double sale')
    const after=s.money
    bidForLand(s,105)
    buildBranch(s,105,0)
    ;[after,sellLand(s,105),s.network.land[105].plan.product]
  `)
  assert.deepEqual([...results],[1985,false,0])
})

test('neighbours outbid each other and keep the land until a takeover',()=>{
  const results=model(`
    const s=startShift()
    s.money=10000
    bidForLand(s,100)
    if(raiseLandBid(s,10)||bidForLand(s,101)||buildBranch(s,100,0)) throw Error('pending')
    s.time=3
    advanceAuction(s)
    const first=s.network.auction.leader
    const copy=deserialize(serialize(s))
    advanceAuction(s,true)
    for(;copy.time<60;copy.time++) advanceAuction(copy)
    const title=s.network.land[100],winner=plantAt(s,title.owner)
    if(bidForLand(s,100)||buildBranch(s,100,0)||JSON.stringify(title)!==JSON.stringify(copy.network.land[100])) throw Error('title')
    const balance=s.money
    tradeShares(s,winner,51)
    ;[first,title.owner,title.price>180,balance,buildBranch(s,100,0)]
  `)
  assert.deepEqual([...results],[2,6,true,10000,true])
})

test('late bids reset the deadline and an unfunded winner falls back to the last actual offer',()=>{
  const result=model(`
    const s=startShift()
    s.money=1000
    bidForLand(s,103)
    s.time=3
    advanceAuction(s)
    s.time=22
    if(raiseLandBid(s,-10)||!raiseLandBid(s,100)||raiseLandBid(s,30)) throw Error('raise')
    const broke=deserialize(serialize(s))
    s.time=41
    advanceAuction(s)
    if(!s.network.auction) throw Error('early')
    broke.money=10
    for(const run of [s,broke]){
      run.time=42
      advanceAuction(run)
      if(run.network.auction) throw Error('unsettled')
    }
    const a=s.network.land[103],b=broke.network.land[103]
    ;[s.money,a.owner,a.price,broke.money,b.owner,b.price]
  `)
  assert.deepEqual([...result],[750,0,250,10,8,150])
})

test('a completed branch starts empty, buys real inputs and reports only sold units',()=>{
  const result=model(`
    let s=startShift()
    s.money=3000
    const before=wealth(s)
    bidForLand(s,105)
    s.skills.push(14)
    if(buildBranch(s,105,14)||buildBranch(s,105,12)||!buildBranch(s,105,0)||buildBranch(s,105,0)) throw Error('plan')
    s=deserialize(serialize(s))
    if(plantAt(s,105)||before!==wealth(s)||siteOwned(s,105)) throw Error('too early')
    s.month=2
    s.time=2*MONTH
    advanceNetwork(s,step)
    const p=plantAt(s,105)
    if(!p.owned||p.stock.some(Boolean)||p.started||before!==wealth(s)||beginVisit(s,105,'boss')) throw Error('opening')
    p.wholesale=false
    s.available[0]=4
    for(let i=0;i<600;i++) advanceNetwork(s,step)
    const held=marketShare(s,0).branches
    sellFinished(s,p)
    enlargePlant(s,p)
    const copy=deserialize(serialize(s))
    ;[held,marketShare(copy,0).branches,p.produced,p.finished,s.available[0],plantAt(copy,105).level,controlledPlants(s)]
  `)
  assert.deepEqual([...result],[0,4,4,0,0,2,0])
})

test('a branch can ship its own boards to a second new factory and return via the service road',()=>{
  const result=model(`
    const s=startShift()
    s.money=20000
    s.skills.push(9,10)
    for(const [id,m] of [[104,9],[105,10]]) {
      bidForLand(s,id)
      buildBranch(s,id,m)
    }
    s.month=2
    s.time=60
    advanceNetwork(s,step)
    const mill=plantAt(s,104),chairs=plantAt(s,105)
    mill.finished=5
    mill.sourceLocal=chairs.sourceLocal=false
    for(const a of [0,1,3,9,104,105]) for(const b of [104,105,3,0]) {
      if(a===b) continue
      const path=itinerary(a,b)
      if(path[0].join()!==addresses[a].gate.join()||path.at(-1).join()!==addresses[b].gate.join()) throw Error('gate')
      for(let j=1;j<path.length;j++) {
        const [x,y]=path[j-1],[u,v]=path[j]
        if((x===u)===(y===v)) throw Error('segment')
      }
    }
    toggleRoute(s,104,105,10,1)
    for(let i=0;i<180;i++) advanceNetwork(s,step)
    const copy=deserialize(serialize(s))
    for(let i=0;i<4800;i++)advanceNetwork(copy,step)
    ;[copy.network.mileage,plantAt(copy,104).finished,plantAt(copy,105).finished,copy.network.trips.length]
  `)
  assert.deepEqual([...result],[1,0,5,0])
})

test('save import rejects invented addresses, orphan works, foreign plans and forged bidders',()=>{
  const result=model(`
    const s=startShift()
    s.money=3000
    bidForLand(s,104)
    buildBranch(s,104,0)
    s.month=2
    s.time=60
    advanceNetwork(s,step)
    bidForLand(s,103)
    const changes=[
      n=>n.land[99]={owner:0,price:200},
      n=>delete n.land[104],
      n=>n.branches.push(n.branches[0]),
      n=>n.branches[0].product=13,
      n=>n.land[105]={owner:1,price:220,plan:{product:0,start:60,opening:4}},
      n=>n.auction.bidders[0].id=105,
      n=>n.auction.leader=7,
      n=>n.auction.bidders[0].limit=1e10
    ]
    changes.every(change=>{
      const copy=deserialize(serialize(s))
      change(copy.network)
      try {deserialize(serialize(copy))} catch(e) {return e.message==='Dateiformat'}
      return false
    })
  `)
  assert.equal(result,true)
})
