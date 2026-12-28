const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('buying a group funds each acquired workshop once and protects the enlarged payroll',()=>{
  const results=model(`
    const s=startShift(),parent=plantAt(s,1),mill=plantAt(s,4)
    s.money=650
    s.liabilities=300
    rivalAccount(parent).cash=50000
    rivalAccount(mill).deal={kind:'help',until:s.month+4}
    finishTalks(s,{from:parent.id,to:mill.id,kind:'merger'})
    if(mill.parent!==parent.id) throw Error('Missing subsidiary')
    const {buy}=sitePlans(s)
    if(!tradeShares(s,parent,51)||!mill.owned) throw Error('Missing takeover')
    ;[buy.p.id,buy.price,buy.startup,buy.cost,buy.left,buy.reserve,investmentReserve(s),buy.left>=buy.reserve]
  `,['site-lessons'])
  assert.deepEqual([...results],[1,244.8,37.64,282.44,367.56,402,402,false])
})

test('a turnkey branch must open, manufacture and collect the actual sale',()=>{
  const results=model(`
    let s=startShift()
    s.money=10000
    bidForLand(s,105)
    const land=siteProgress(s)
    buildBranch(s,105,0)
    const plan=siteProgress(s)
    s=deserialize(serialize(s))
    s.month=s.network.land[105].plan.opening
    s.time=s.month*MONTH
    openBranches(s)
    const p=plantAt(s,105),site=siteFor(p)
    const opened=s.achievements.secondSite.site
    runWorkshop(s,p,site,MONTH/site.lot)
    const before=siteProgress(s)
    sellFinished(s,p)
    s=deserialize(serialize(s))
    const after=siteProgress(s)
    ;[land,plan,opened,before.output,before.delivery,after.delivery.stage,after.delivery.qty,
      s.achievements.siteDelivery.site,after.months.length,careerDone(s,'siteProfit')]
  `)
  assert.deepEqual([...results],[null,null,105,1,null,'paid',1,105,0,false])
})

test('inherited inventory, unfinished takeover lots and another works cannot earn the second delivery',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,4),site=siteFor(p),other=plantAt(s,1)
    s.money=100000
    runNeighbour(s,p,site,1.5*MONTH/independentOutput(s,p))
    tradeShares(s,p,50)
    const minority=siteProgress(s)
    tradeShares(s,p,1)
    runWorkshop(s,p,site,.5*MONTH/site.lot)
    const inherited=p.finished
    sellFinished(s,p)
    tradeShares(s,other,100)
    sellDepot(s,1,0,other.stock[0])
    operatePlant(s,other)
    sellDepot(s,1,0,6)
    const before=siteProgress(s),otherStage=siteProgress(s,1).delivery.stage
    runWorkshop(s,p,site,MONTH/site.lot)
    sellFinished(s,p)
    ;[minority,inherited,before.output,before.delivery,otherStage,s.achievements.siteDelivery.site,
      s.achievements.siteDelivery.shipment.qty]
  `)
  assert.deepEqual([...results],[null,2,0,null,'paid',4,1])
})

test('stock, reload in transit, partial consumption and changed outside quotes preserve one physical lot',()=>{
  const results=model(`
    let s=startShift()
    s.money=10000
    const p=plantAt(s,1)
    tradeShares(s,p,100)
    sellDepot(s,1,0,p.stock[0])
    p.wholesale=false
    operatePlant(s,p)
    s.stock[0]=2
    s.purchase=null
    dispatchTrip(s,1,0,0,1)
    const loaded=chainProgress(s).stage
    s=deserialize(serialize(s))
    while(s.network.trips.length) drive(s,s.network.trips[0],.25)
    const received=siteProgress(s).shipment.stage
    s.feeder.qty=26
    s.materials[0]=2
    s.available[0]=60
    const before=[s.money,s.revenue,s.settlements.operating,JSON.stringify(s.volumes)].join()
    const use=()=>consumeInputs(s,0,s.presses[0],0)
    use();use()
    const pending=!careerDone(s,'chain')&&!careerDone(s,'siteDelivery')
    for(let i=0;i<6;i++) use()
    s=deserialize(serialize(s))
    const row=s.siteLedger.sites[1].current
    const first=row.savings
    s.materials[0]=3
    use()
    s.available[0]=0
    use()
    const after=[s.money,s.revenue,s.settlements.operating,JSON.stringify(s.volumes)].join()
    const trace=s.achievements.chain.shipment
    ;[loaded,received,pending,before===after,first,row.savings,row.freight,row.uses.length,row.uses[2].quote,
      row.uses[0].qty,trace.qty,trace.lot===s.achievements.siteDelivery.shipment.lot,s.stock[0]]
  `)
  assert.deepEqual([...results],['loaded','received',true,true,1200,1500,300,3,null,6,24,true,16])
})

test('forwarding bought stock proves nothing, a sawmill can supply its sister works directly',()=>{
  const results=model(`
    let s=startShift()
    s.money=100000
    const mill=plantAt(s,4),shop=plantAt(s,5)
    tradeShares(s,mill,100)
    tradeShares(s,shop,100)
    shop.stock[10]=0
    s.stock[10]=6
    function send(from,to) {
      if(!dispatchTrip(s,from,to,10,0)) throw Error('dispatch')
      while(s.network.trips.length) drive(s,s.network.trips[0],.25)
    }
    send(0,4)
    send(4,5)
    runWorkshop(s,shop,siteFor(shop),6*MONTH/siteFor(shop).lot)
    const bought=chainProgress(s)
    runWorkshop(s,mill,siteFor(mill),6*MONTH/siteFor(mill).lot)
    send(4,5)
    const pending=chainProgress(s)
    runWorkshop(s,shop,siteFor(shop),MONTH/siteFor(shop).lot)
    s=deserialize(serialize(s))
    const trace=s.achievements.chain.shipment
    ;[bought,pending.qty,trace.from,trace.to,trace.product,trace.material,trace.target,careerDone(s,'siteDelivery')]
  `)
  assert.deepEqual([...results],[null,6,4,5,9,10,10,false])
})

test('a mixed load keeps own boards ahead of purchased boards through transit and partial consumption',()=>{
  const results=model(`
    let s=startShift()
    s.money=100000
    const mill=plantAt(s,4)
    tradeShares(s,mill,100)
    tradeShares(s,plantAt(s,5),100)
    plantAt(s,5).stock[10]=1
    s.stock[10]=4
    s.materials[10]=2
    s.available[10]=60
    function deliver() {
      s=deserialize(serialize(s))
      while(s.network.trips.length) drive(s,s.network.trips[0],.25)
    }
    tradeVehicle(s,fleetOffer(s,0,0,0).token)
    if(!dispatchTrip(s,0,4,10,0)) throw Error('Bought boards missing')
    runWorkshop(s,mill,siteFor(mill),2*MONTH/siteFor(mill).lot)
    deliver()
    if(!dispatchTrip(s,4,5,10,0)) throw Error('Mixed shipment missing')
    const lot=chainProgress(s).lot
    deliver()
    const savings=[]
    for(let i=0;i<7;i++) {
      const shop=plantAt(s,5)
      runWorkshop(s,shop,siteFor(shop),MONTH/siteFor(shop).lot)
      s=deserialize(serialize(s))
      savings.push(s.siteLedger.sites[4].current.savings)
    }
    const trace=s.achievements.chain.shipment
    ;[...savings,trace.lot===lot,trace.qty,plantAt(s,5).stock[10]]
  `)
  assert.deepEqual([...results],[0,200,400,400,400,400,400,true,2,0])
})

test('a mixed load can have bought sheets between two runs of the same supplier',()=>{
  const results=model(`
    let s=startShift()
    s.money=10000
    const p=plantAt(s,1)
    tradeShares(s,p,100)
    sellDepot(s,1,0,p.stock[0])
    p.wholesale=false
    operatePlant(s,p)
    sellDepot(s,1,0,p.stock[0]-2)

    // Send two bought sheets back to the supplier before its next batch.
    s.stock[0]=2
    s.feeder.qty=0
    s.purchase=null
    tradeVehicle(s,fleetOffer(s,0,0,0).token)
    if(!dispatchTrip(s,0,1,0,0)) throw Error('Missing bought sheets')
    while(s.network.trips.length) drive(s,s.network.trips[0],.25)
    operatePlant(s,p)
    if(!dispatchTrip(s,1,0,0,0)) throw Error('Missing mixed load')
    s=deserialize(serialize(s))
    while(s.network.trips.length) drive(s,s.network.trips[0],.25)
    s.feeder.qty=6
    s.materials[0]=2
    s.available[0]=60
    const savings=[]
    for(let i=0;i<6;i++) {
      consumeInputs(s,0,s.presses[0],0)
      s=deserialize(serialize(s))
      savings.push(s.siteLedger.sites[1].current.savings)
    }
    const {uses}=s.siteLedger.sites[1].current
    ;[...savings,uses.length,uses[0].qty,s.siteLedger.home.length]
  `)
  assert.deepEqual([...results],[200,400,400,400,600,800,1,4,0])
})

test('the three latest complete months follow a single site, exclude capital and restart on lost control',()=>{
  const results=model(`
    let s=startShift()
    s.money=100000
    s.time=1
    const p=plantAt(s,4)
    tradeShares(s,p,100)
    runWorkshop(s,p,siteFor(p),MONTH/siteFor(p).lot)
    sellFinished(s,p)
    function close(){
      s.time=(s.month+1)*MONTH
      monthEnd(s,true)
    }
    close()
    const totals=[]
    for(const net of [-46,10,26,16]) {
      book(s,-200,'hall','investment',null,4)
      book(s,net,net>0?'sold':'tools',net>0?'sale':'works',null,4)
      close()
      totals.push(siteProgress(s).total)
    }
    const proof=s.achievements.siteProfit
    checkChapters(s)
    const early=careerDone(s,'chapter4')

    // Early performance is banked, but the chapter opens after the home works is established.
    s.earlierFirsts=['chapter1','chapter2','chapter3']
    s.time++
    checkChapters(s)
    const promoted=s.achievements.chapter4.site
    p.owned=false
    p.shares=20
    checkSiteLedger(s)
    tradeShares(s,p,31)
    const fresh=siteProgress(s)
    ;[early,promoted,...totals,proof.amount,proof.months[0].month,proof.months[2].month,fresh.output,fresh.delivery,fresh.months.length]
  `)
  assert.deepEqual([...results],[false,4,null,null,-10,52,52,2,4,0,null,0])
})

test('a director gap restarts the period, a same-instant handover keeps it, and both totals must be positive',()=>{
  const results=model(`
    let s=startShift()
    s.money=100000
    for(const id of [4,5]) {
      const p=plantAt(s,id)
      tradeShares(s,p,100)
      setPlantDirector(s,p,true)
    }
    function close(a,b) {
      for(const [id,net] of [[4,a],[5,b]]) {
        const p=plantAt(s,id)
        settleDirector(s,p,siteFor(p))
        book(s,-3,'truck','freight',null,id)
        const sum=net+3+directorSalary(p)
        book(s,sum,'operations',sum>0?'sale':'works',null,id)
      }
      s.time=(s.month+1)*MONTH
      monthEnd(s,true)
    }
    close(10,-10)
    const p=plantAt(s,5)
    setPlantDirector(s,p,false)
    s.time+=1
    setPlantDirector(s,p,true)
    close(10,10)
    close(20,10)
    close(10,-20)
    const afterGap=siteProgress(s,5).managedMonths.length
    setPlantDirector(s,p,false)
    setPlantDirector(s,p,true)
    close(-8,6)
    const total=siteProgress(s,5).managedTotal
    const waiting=!careerDone(s,'managedPair')
    s=deserialize(serialize(s))
    close(25,50)
    const [a,b]=s.achievements.managedPair.pair
    ;[afterGap,total,waiting,a.amount,b.amount,a.months[0].month,b.months[2].month,
      b.months.every(r=>r.freight===3&&r.salary===directorSalary(p)&&r.director===b.director)]
  `)
  assert.deepEqual([...results],[2,-4,true,27,36,3,5,true])
})

test('control and director service use the same complete month despite accumulated clock drift',()=>{
  const counts=model(`
    const cases=[],dt=step/secondsPerDay
    let time=0,ticks=0
    for(const month of [65,600,930]) {
      // Accumulate the same clock as 1× play instead of rounding the start to a whole day.
      while(ticks<month*MONTH/dt) {time+=dt;ticks++}
      for(const reload of [false,true]) for(const start of [month*MONTH,time,time+dt,time+10]) {
        let s=startShift()
        s.money=10000
        s.month=month
        s.time=start
        const p=plantAt(s,1)
        tradeShares(s,p,51)
        setPlantDirector(s,p,true)
        checkSiteLedger(s)
        if(reload) s=deserialize(serialize(s))
        for(let m=month+1;m<=month+3;m++) {
          s.time=m*MONTH
          s.month=m
          checkSiteLedger(s)
        }
        const a=siteProgress(s)
        cases.push([a.months.length,a.managedMonths.length])
      }
    }
    cases
  `)
  assert.deepEqual(Array.from(counts,c=>[...c]),Array(6).fill([[3,3],[3,3],[2,2],[2,2]]).flat())
})

test('the plant visit shows the last complete booked month even after a later operating cycle',()=>{
  const results=model(`
    let s=startShift()
    s.money=10000
    bidForLand(s,105)
    buildBranch(s,105,0)
    s.month=s.network.land[105].plan.opening
    s.time=s.month*MONTH
    openBranches(s)
    const post=amount=>book(s,amount,'Branch',amount>0?'sale':'works',plantPoint(105),105)
    const close=()=>{s.time+=MONTH;monthEnd(s,true)}
    post(-30.48)
    close()
    post(71.04)
    post(-12)
    const p=plantAt(s,105)
    p.profit=28.56
    const cash=s.money
    Object.assign(globalThis,{row:(k,v)=>k+v,partnership:()=>'',siteOutput:()=>''})
    const visit=()=>plantContribution(s,plantAt(s,105))
    const first=visit()
    s=deserialize(serialize(s))
    const restored=visit()
    const changed=s.money!==cash
    post(-30)
    close()
    ;[first.includes(unitMark(-30.48)),restored===first,changed,visit().includes(unitMark(29.04)),
      siteProgress(s).months.map(m=>m.net).join(',')]
  `,['career-ui'])
  assert.deepEqual([...results],[true,true,false,true,'-30.48,29.04'])
})

test('the site estimate compares feasible complete budgets without choosing a product',()=>{
  const results=model(`
    const examples=[]
    for(const founder of [0,1,9,16]) {
      let s=startShift(null,founder,112350)
      s.skills=[...new Set([...s.skills,0,1,9,16])]
      s.money=10000
      const before=serialize(s)
      const build=sitePlans(s).build
      const expected=branchProducts(s).map(id=>{
        const site=branchSpec(build.site.id,id)
        const {monthly,startup}=siteStartup(s,site)
        return bankAmount(build.price+site.base+startup+investmentReserve(s,{recurring:monthly}))
      })
      if(serialize(s)!==before) throw Error('A preview changed the company')
      if(build.site.product!=null) throw Error('A preview chose a product')
      if(build.required!==Math.min(...expected)) throw Error('Incomplete budget')
      s.skills.reverse()
      if(sitePlans(s).build.required!==build.required) throw Error('Recipe order changed the budget')
      bidForLand(s,build.site.id)
      const owned=sitePlans(s).build
      if(owned.price||owned.site.product!=null) throw Error('Bare land is not a factory')
      const other=founder===9?16:9
      const cost=branchSpec(owned.site.id,other).base
      const cash=s.money
      buildBranch(s,owned.site.id,other)
      s=deserialize(serialize(s))
      const q=sitePlans(s).build
      examples.push([q.site.product,q.price,q.works,q.cost===q.startup,s.money===cash-cost,!!q.opening])
    }
    examples
  `,['site-lessons'])
  assert.deepEqual(Array.from(results,r=>[...r]),[9,9,16,9].map(p=>[p,0,0,true,true,true]))
})

test('the supply suggestion needs an actual shortage and leaves manual transfers available',()=>{
  const result=model(`
    const trial=(id,mode)=>{
      const s=startShift(null,id,112350),p=plantAt(s,1)
      s.money=5000
      tradeShares(s,p,51)
      s.skills.push(0)
      s.purchase=null
      s.stock[0]=mode==='stock'?200:0
      if(mode==='incoming') s.purchase={product:0,qty:200,arrives:100,vendor:0}
      if(mode==='idle') s.job=null
      return [groupSupply(s,p)?.to,siteHomeRoute(s,p)?.to]
    }
    ;[trial(9),trial(0),trial(0,'stock'),trial(0,'incoming'),trial(0,'idle')]
  `,['site-lessons'])
  assert.deepEqual(Array.from(result,r=>[...r]),[[0,undefined],[0,0],[0,undefined],[0,undefined],[0,undefined]])
})

test('actual construction quotes cover every available product and respect the reserve to the cent',()=>{
  const results=model(`
    const s=startShift()
    s.skills=products.map((p,i)=>i)
    s.debt=100
    s.liabilities=350
    const eligible=branchProducts(s)
    for(const id of eligible) {
      const site=branchSpec(105,id),q=branchBudget(s,site)
      const {startup,monthly}=siteStartup(s,site)
      const cash=bankAmount(site.base+startup+investmentReserve(s,{recurring:monthly}))
      s.money=bankAmount(cash-.01)
      if(branchBudget(s,site).gap!==-.01) throw Error('Missed shortfall for '+id)
      s.money=cash
      if(branchBudget(s,site).gap!==0) throw Error('Missed coverage for '+id)
    }
    ;[eligible.length,products.filter(p=>p.sector!=='sea').length]
  `,['site-lessons'])
  assert.ok(results[0]>0)
  assert.equal(results[0],results[1])
})

test('the open auction uses the next payable bid, including an outbid owner',()=>{
  const results=model(`
    const s=startShift()
    const {id}=activeLots(s)[0]
    const auction=s.network.auction={id,leader:0,price:200}
    const leading=sitePlans(s).build
    auction.leader=3
    const second=sitePlans(s).build
    s.skills=[]
    ;[leading.site.id===id,leading.price,second.price,bankAmount(second.required-leading.required),!!sitePlans(s).build]
  `,['site-lessons'])
  assert.deepEqual([...results],[true,200,210,10,false])
})

test('the next positive period needs one cent above break-even on the retained months',()=>{
  const results=model(`
    const next=(...values)=>nextSiteResult(values.map(net=>({net})))
    ;[next(),next(5),next(-30.48,29.04),next(-46,10,26),next(34,12,-12)]
  `,['site-lessons'])
  assert.deepEqual([...results],[undefined,undefined,1.45,-35.99,.01])
})

test('a zero balance cannot complete the three-month goal but one cent can',()=>{
  const results=model(`
    function finish(last) {
      const s=startShift()
      s.money=100000
      s.time=1
      const p=plantAt(s,4)
      tradeShares(s,p,100)
      runWorkshop(s,p,siteFor(p),MONTH/siteFor(p).lot)
      sellFinished(s,p)
      const close=()=>{s.time=(s.month+1)*MONTH;monthEnd(s,true)}
      close()
      for(const amount of [-30.48,29.04,last]) {
        book(s,amount,'Operations',amount>0?'sale':'works',null,p.id)
        close()
      }
      return [siteProgress(s).total,!!s.achievements.siteProfit]
    }
    ;[finish(1.44),finish(1.45)]
  `)
  assert.deepEqual(Array.from(results,r=>[...r]),[[0,false],[.01,true]])
})
