'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['business-advice','guide','guide-stages','career-ui','series-goal','exchange-ui','career-desk','workshop-goals'])

const supplied=`
  const s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.stock[0]=120
  s.purchase=null
  s.money=1000
  Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:startingWage(2),trait:0})
  if(!hire(s,0)) throw Error('recruitment')
  roster(s,mapOf(s))
`

test('a quiet line can research one profitable part, preserving both its purchase price and the reserve',()=>{
  const rows=run(supplied+`
    const before=serialize(s)
    const pick=outputInvestment(s)
    const rows=[pick.machine===s.presses[1],pick.tech===1,pick.q.gain===2.7,pick.cost===114,serialize(s)===before]
    s.money=investmentReserve(s)+pick.cost
    rows.push(outputInvestment(deserialize(serialize(s))).tech===1)
    s.money-=.01
    rows.push(!outputInvestment(s))
    s.money=1000
    s.workshopPacks=Array(34).fill(s.time)
    rows.push(!outputInvestment(s))
    s.workshopPacks.pop()
    rows.push(outputInvestment(s).tech===1)
    for(const override of [{incident:{}},{strike:true},{runout:{}},{research:{id:9}},{product:1},
      {job:{...s.job,internal:true}},{job:null},{job:{...s.job,estimate:{income:1,cost:2}}}]) {
      rows.push(!outputInvestment({...s,...override}))
    }
    grantTechnology(s,1)
    rows.push(!outputInvestment(s),throughputUpgrade(s).machine===pick.machine)
    rows
  `)
  assert.ok(rows.every(Boolean),JSON.stringify(rows))
})

test('a combined upgrade costs only the remaining parts, includes a working belt site and stops on pace',()=>{
  const rows=run(supplied+`
    function fit(machine) {
      const q=retrofitQuote(s,machine)
      if(!orderRetrofit(s,q.token)) throw Error(q.status)
      if(outputInvestment(s)) throw Error('purchase suggested during fitting')
      advanceRetrofits(s,q.seconds)
    }
    grantTechnology(s,1)
    grantTechnology(s,9)
    s.job=signedOrder(s,s.job)
    for(const o of [...s.presses,mainTables(s)[0]]) fit(o)
    recordWorkshopOutput(s,0)
    const before=serialize(s)
    const pick=outputInvestment(s)
    const rows=[pick.cost===217,serialize(s)===before,outputInvestment(deserialize(before)).cost===217]
    s.money=investmentReserve(s)+pick.cost-.01
    rows.push(!outputInvestment(s))
    s.money=1000
    fit(s.presses[1])
    rows.push(outputInvestment(s).cost===162)
    fit(s.presses[0])
    const belt=outputInvestment(s)
    rows.push(belt.cost===107,belt.price===75,!!belt.plan,!!servesProcess(belt.plan.draft,reviewRemodel(belt.plan).added[0]))
    const old=s.workshopPacks
    s.workshopPacks=Array(34).fill(s.time)
    rows.push(!outputInvestment(s))
    s.workshopPacks=old
    rows.push(orderRemodel(s,belt.plan),!outputInvestment(s))
    for(let i=0;i<1800&&s.remodel;i++) tick(s,step/secondsPerDay,true)
    rows.push(conveyorRate(s)===conveyorBoost,outputInvestment(s)?.cost===32)
    fit(mainTables(s)[1])
    rows.push(!outputInvestment(s))
    rows
  `)
  assert.ok(rows.every(Boolean),JSON.stringify(rows))
})

test('only a funded upgrade of the limiting station can promise more units on the line',()=>{
  const rows=run(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.stock[0]=120
    s.purchase=null
    s.money=1000
    grantTechnology(s,1)
    grantTechnology(s,9)
    const results=[!throughputUpgrade(s,'feed')]
    Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:startingWage(2),trait:0})
    if(!hire(s,0)) throw Error('recruitment')
    roster(s,mapOf(s))
    const before=serialize(s)
    const best=throughputUpgrade(s)
    results.push(best.machine===s.presses[1],best.q.gain===2.7,best.q.gain<best.q.pairGain,
      !throughputUpgrade(s,'cart'),!throughputUpgrade(s,'pack'),serialize(s)===before)
    const busy={kind:'busy'}
    if(bottleneckUpgrade(s,'feed',{kind:'staff'})||bottleneckUpgrade(s,'feed',busy,[{gain:3}])||
        bottleneckUpgrade(s,'feed',busy,[{gain:4,blocked:'Umbau'},{gain:2}])?.machine!==best.machine)
      throw Error('A weaker purchase or a blocked option took priority')

    // Neither a single remaining unit nor idle, unfunded or interrupted machines justify the purchase.
    for(const patch of [{money:investmentReserve(s)+23},{job:null},{delivered:119},{incident:{kind:'Feuer'}},
      {stock:s.stock.map(()=>0)},{job:{...s.job,estimate:{income:1,cost:300}}}]) {
      const copy=deserialize(before)
      Object.assign(copy,patch)
      results.push(!throughputUpgrade(copy))
    }
    results
  `)
  assert.deepEqual([...rows],Array(13).fill(true))
})

test('34 recent packs suppress optional purchases and hiring, while current stoppages still take priority',()=>{
  const rows=run(supplied+`
    grantTechnology(s,1)
    s.time=40
    s.month=1
    s.workshopPacks=Array.from({length:34},(_,i)=>10+i*.8)
    const results=[!!outputDecision(s).upgrade]

    // Exactly 30 days ago does not count. Just inside the window the very same purchase is unnecessary.
    s.workshopPacks[0]+=.001
    const copy=deserialize(serialize(s))
    for(const shop of [s,copy]) {
      results.push(outputDecision(shop).onPace)
      const tick=problemSecond(shop.time)
      shop.problemHistory={tick,rows:[],scenes:[{start:tick-16,end:tick,id:'cart',product:0,cause:'busy',places:[]}]}
      shop.workers.pop()
      results.push(outputDecision(shop).onPace)
      shop.cart.stopped=true
      results.push(outputDecision(shop).root?.kind==='road')
      shop.cart.stopped=false
      shop.workshopPacks.shift()
      results.push(outputDecision(shop).stage==='cart')
    }
    results
  `)
  assert.deepEqual([...rows],Array(9).fill(true))
})

test('matching full outputs and idle packers guide a second handler until the new team clears the constraint',()=>{
  const rows=run(`
    const rows=[]
    for(const product of Object.keys(startingIndustries).map(Number)) for(const layout of [0,1,2]) {
      const s=startShift(null,product,112350)
      arrangeWorkshop(s,layout)
      s.stock[product]=120
      s.purchase=null
      s.money=1000
      const full=bufferLimit(s,'cart')
      const pack={product,samples:[0,1]}
      s.floorLog={at:problemSecond(s.time),count:2,machines:{},rates:{},staff:{},
        buffers:{cart:{product,samples:[full,full]},pack}}
      if(workshopLimit(s).stage) throw Error('A single sample is insufficient')
      pack.samples[1]=0
      const before=outputDecision(s)
      Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:3,trait:0})
      if(!hire(s,0)) throw Error('No second handler')
      roster(s,mapOf(s))
      rows.push([before.stage,lineDrivers(s).length,workshopLimit(s).stage])
    }
    rows
  `)
  assert.deepEqual(Array.from(rows,r=>[...r]),Array(12).fill(['cart',2,undefined]))
})

test('a stand-alone belt must improve the whole line and keep the reserve even after reopening the plan',()=>{
  const rows=run(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.stock[1]=120
    s.purchase=null
    s.money=1000
    Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:3,trait:0})
    hire(s,0)
    roster(s,mapOf(s))
    s.job=signedOrder(s,s.job)
    grantTechnology(s,9)
    grantTechnology(s,productTech(startingIndustries[1].next))
    s.time=12
    s.travel=.7
    const tick=problemSecond(s.time)
    s.problemHistory={tick,rows:[],scenes:[{start:tick-16,end:tick,id:'cart',product:1,cause:'busy',places:[]}]}
    const results=[!outputDecision(s).next]
    for(const machine of [...s.presses,...s.presses]) {
      const q=retrofitQuote(s,machine)
      if(!orderRetrofit(s,q.token)) throw Error(q.status)
      advanceRetrofits(s,q.seconds)
    }
    const before=serialize(s)
    const belt=outputDecision(s).next
    results.push(serialize(s)===before,belt.price===75,belt.gain===3,
      belt.gain===conveyorGain(s,mainCapacity(s)),reviewRemodel(belt.plan).cost===belt.price)
    s.money=investmentReserve(s)+belt.price-.01
    results.push(!outputDecision(s).next)
    s.money=bankAmount(s.money+.01)
    results.push(!!outputDecision(s).next)
    s.job.estimate.cost=s.job.estimate.income
    results.push(!outputDecision(s).next)
    s.job.estimate.cost-=100
    s.workshopPacks=Array(34).fill(s.time)
    results.push(outputDecision(s).onPace,!outputInvestment(s))
    s.workshopPacks=[]
    s.delivered=s.job.qty-1
    results.push(!outputDecision(s).next)
    results
  `)
  assert.deepEqual([...rows],Array(12).fill(true))
})

test('automatic feeding changes only the fitted machine and remains below the next stage in every founding shop',()=>{
  const results=run(`
    const rows=[]
    for(const id of [0,1,9,16]) {
      const s=startShift(null,id,112350)
      s.money=1000
      grantTechnology(s,productTech(startingIndustries[id].next))
      grantTechnology(s,9)
      const p=s.presses[1],path=retrofitPath(s,p)
      const base=pressAdvance(s,p,false)
      for(let stage=2;stage<=3;stage++) {
        const q=retrofitQuote(s,p)
        if(!orderRetrofit(s,q.token)) throw Error(q.status)
        advanceRetrofits(s,q.seconds)
      }
      const copy=deserialize(serialize(s))
      rows.push(Math.abs(pressAdvance(s,p,false)/base-1.4)<1e-8&&path[3].rate>1.4&&
        hardwareRate(copy,copy.presses[1])===1.4&&hardwareRate(copy,copy.presses[0])===1&&
        copy.presses.every(o=>o.speed===1)&&copy.hours===8&&s.money===921)
    }
    rows
  `)
  assert.deepEqual([...results],[true,true,true,true])
})

test('all twelve workshops need a third free operator even before upstream jobs are assigned',()=>{
  const results=run(`
    const rows=[]
    for(const id of [0,1,9,16]) for(let layout=0;layout<3;layout++) {
      let s=startShift(null,id,112350)
      arrangeWorkshop(s,layout)
      checkIndependence(s,true)
      if(workshopCover(s).count!==2||careerDone(s,'cover')) throw Error('Unassigned starter '+id)
      const recruit=job=>{
        const w=candidate(s)
        w.job=job
        s.applicants.unshift(w)
        if(!hire(s,0)) throw Error('Could not hire')
        tick(s,.1,false)
        return w
      }
      recruit('Transport')
      if(careerDone(s,'cover')) throw Error('Driver or upstream operator counted')
      const w=recruit('Fertigung')
      checkIndependence(s,true)
      const proof=s.achievements?.cover
      s=deserialize(serialize(s))
      rows.push(proof?.serial===w.serial&&careerDone(s,'cover')&&!careerDone(s,'chapter1'))
    }
    rows
  `)
  assert.deepEqual([...results],Array(12).fill(true))
})

test('relief must be possible on both posts without pulling someone from another duty',()=>{
  const result=run(`
    const s=startShift(null,0,112350)
    tick(s,.1,false)
    const w={...candidate(s),job:'Fertigung',onDuty:true,post:-1,agent:{x:3,y:6}}
    s.workers.push(w)
    const counts=[]
    const count=()=>counts.push(workshopCover(s).count)
    for(const patch of [{job:'Transport'},{lineId:1},{plantId:2},{sick:1},{training:1},{onDuty:false},
      {department:{}},{entryAt:2},{assignment:{lines:[2]}},{assignment:{product:1}}]) {
      s.workers[s.workers.length-1]={...w,...patch}
      count()
    }
    s.workers[s.workers.length-1]=w
    s.lines.push({crew:[w.serial,null,null]})
    count()
    s.lines.pop()
    s.posts[1]=s.posts[0]
    count()
    s.posts[1]=1
    w.agent.activity='assist'
    const map=mapOf(s),dst=cell(...stationPoint(s,1))
    const cost=map.costs[dst]
    map.costs[dst]=0
    count()
    map.costs[dst]=cost
    count()
    checkIndependence(s,true)
    ;[...counts,careerDone(s,'cover')]
  `)
  assert.deepEqual([...result],[...Array(13).fill(2),3,true])
})

test('one real floater remains the third person while covering a break and after reload',()=>{
  const rows=run(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.talks=false
    Object.assign(s.applicants[0],{job:'Fertigung',trait:3,ability:2,wage:3})
    if(!hire(s,0)) throw Error('recruitment')
    const advance=days=>{
      for(let i=0;i<Math.round(days*secondsPerDay/step);i++) tick(s,step/secondsPerDay,true)
    }
    const row=()=>{
      const {operators,spare,count}=workshopCover(s)
      return [...operators.map(w=>w.serial),spare.serial,count,employee(s,0).serial,s.achievements.cover.serial]
    }
    advance(43.8)
    const rows=[row()]
    s=deserialize(serialize(s))
    rows.push(row())
    advance(12)
    rows.push(row())
    rows
  `)
  assert.deepEqual(Array.from(rows,r=>[...r]),[[0,1,9,3,9,9],[0,1,9,3,9,9],[0,1,9,3,0,9]])
})

test('only new main packs of the founding product count across a handover and the open left edge',()=>{
  const result=run(`
    const s=startShift(null,0,112350),w=s.workers[3]
    const results=[]
    const read=()=>results.push(workshopOutput(s).count)
    s.time=1
    const old=s.job
    s.runout=old
    s.job={...old,product:1}
    s.product=1
    careerPack(s,s.job,w)
    careerPack(s,{...old},w)
    s.delivered=36
    read()
    s.waiting=1
    s.packSpeed=1
    s.packing=.99
    ship(s,.1)
    read()
    delete s.runout
    s.time=10
    careerPack(s,s.job,w)
    read()
    s.job={...old,lotId:22}
    s.product=0
    careerPack(s,s.job,w)
    read()
    s.time=90.99
    read()
    s.time=91
    read()
    s.time=100
    read()
    results
  `)
  assert.deepEqual([...result],[0,1,1,2,2,1,0])
})

test('a late lesson can be earned early, survive a reload and become the final proof exactly once',()=>{
  const rows=run(`
    const rows=[]
    for(const id of [0,1,9,16]) {
      let s=startShift(null,id,112350)
      const n=workshopTarget,book=[]
      onAchievement=(s,e)=>{if(e.key==='chapter2') book.push(e.time)}
      for(const key of ['chapter1','routines','invention']) careerFirst(s,key)
      s.money=1000
      for(let i=0;i<90;i++) tick(s,1,false)
      const machine=s.presses[0]
      grantTechnology(s,productTech(startingIndustries[id].next))
      const quote=retrofitQuote(s,machine,true)
      if(!orderRetrofit(s,quote.token)) throw Error('Upgrade '+id)
      advanceRetrofits(s,quote.seconds)
      proveModernization(s,machine,id)
      chooseAmbition(s,'auto')
      if(nextGuideGoal(s).key!=='cover') throw Error('Lesson order')
      chooseAmbition(s,'doubleOutput')
      for(let i=workshopOutput(s).count;i<n-1;i++) {
        s.time+=.1
        careerPack(s,s.job,s.workers[3])
      }
      s=deserialize(serialize(s))
      const expected=(n-1)+' / '+n
      const scores=[nextGuideGoal(s).score,careerOptions(s).get('doubleOutput').score,requirementValue(s,'doubleOutput')]
      if(scores.some(x=>x!==expected)||careerDone(s,'chapter2')) throw Error('Premature or wrong counter '+scores)
      s.time+=.1
      careerPack(s,s.job,s.workers[3])
      checkChapters(s)
      if(s.guideTarget.key!=='cover'||s.workshopPacks||book.length) throw Error('Missing cover')
      s=deserialize(serialize(s))
      s.applicants[0].job='Fertigung'
      hire(s,0)
      tick(s,.1,false)
      checkChapters(s)
      s.time+=95
      checkChapters(s)
      const proof=s.achievements.chapter2
      const funded=careerDone(s,'expansion')
      rows.push([workshopOutput(s).count===n,proof?.lessons,book.length,activeChapter(s),funded,currentGoalKey(s)])
    }
    rows
  `)
  for(const row of rows) assert.deepEqual([...row],[true,6,1,2,true,'parallel'])
})

test('legacy certificates keep their original evidence and malformed recent readings give no credit',()=>{
  const result=run(`
    const s=startShift(null,0,112350)
    careerFirst(s,'chapter1')
    careerFirst(s,'chapter2')
    s.packed=6
    s.time=6
    const rows=[]
    for(const data of [undefined,{},[-1],[1,1],[2,1],[7],[null],Array(100).fill(1)]) {
      s.workshopPacks=data
      const copy=deserialize(serialize(s))
      if(workshopOutput(copy).count||careerDone(copy,'cover')||activeChapter(copy)!==2) throw Error('Invented progress')
      rows.push(chapterGoals(chapters[1],copy.achievements.chapter2).length)
    }
    rows.push(chapterGoals(chapters[1],{required:30}).length)
    rows
  `)
  assert.deepEqual([...result],[...Array(8).fill(4),1])
})

test('hiring protects the minimum and exactly three extra payslips for each suggested trade',()=>{
  const results=run(`
    const s=startShift()
    tick(s,.1,false)
    const rows=[]
    for(const job of ['Fertigung','Transport']) {
      const w=candidate(s)
      Object.assign(w,{job,wage:3.5})
      s.applicants=[w]
      for(const wage of [2,13]) {
        for(const worker of s.workers) worker.wage=wage
        s.debt=50
        const base=reserveCalendar(s)
        s.money=bankAmount(50+Math.max(300,base.bills+3*monthlyWage(s,w))-.01)
        const rejected=workshopHireQuote(s,job)
        s.money=bankAmount(s.money+.01)
        const ready=workshopHireQuote(s,job)
        rows.push([rejected.gap,ready.gap,ready.candidate===w])
      }
    }
    rows
  `)
  for(const row of results) assert.deepEqual([...row],[.01,0,true])
})

test('the production hint follows observed main-line restrictions and live faults, never side lines or a chosen pace',()=>{
  const results=run(`
    const s=startShift(null,0,112350)
    s.paceStation='pack'
    const observe=(id,lines,product=0)=>{
      s.problemHistory={tick:80,scenes:[{id,lines,product,start:50,end:76,cause:'busy',places:[]}],rows:[]}
      return workshopLimit(s).stage
    }
    const before=[observe('cart',[1]),observe('feed',[0],1),observe('cart',[0]),observe('pack',[0])]
    s.cart.stopped=true
    const blocked=workshopLimit(s)
    s.job=null
    ;[...before,blocked.stage,blocked.root?.kind,workshopLimit(s).stage]
  `)
  assert.deepEqual([...results],[undefined,undefined,'cart','pack','cart','road',undefined])
})

test('east-gate route advice follows measured waits and leaves the workshop untouched until confirmation',()=>{
  const rows=run(`
    const rows=[]
    for(const product of [1,0]) for(const paved of [false,true]) {
      const s=startShift(null,product,112350)
      arrangeWorkshop(s,1)
      s.money=1000
      sharedBreaks(s,false)
      buildDoor(s,6)
      if(paved&&!addBuilding(s,footprint('path',6,5,0))) throw Error('Path')
      if(workshopRoutePlan(s)) throw Error('No observations yet')
      let suggestion
      for(let i=0;i<60*secondsPerDay/step;i++) {
        tick(s,step/secondsPerDay)
        if(i%60===0&&(suggestion=workshopRoutePlan(s))) break
      }
      if(!suggestion) throw Error('Never offered a shorter route')
      const saved=serialize(s)
      const {plan,quote,before,after}=workshopRoutePlan(s)
      if(serialize(s)!==saved||after.supply>=before.supply) throw Error('Unsafe preview')
      if(before.between!==(product?0:2)||before.between!==after.between) throw Error('Skipped a pickup')
      const cash=s.money
      const price=quote.fees-quote.resale
      if(!orderRemodel(s,plan)) throw Error('Confirmation failed')
      const copy=deserialize(serialize(s))
      const route=workshopWays(copy)
      rows.push([before.out,before.back,after.out,after.back,quote.moves.length,quote.sales.length,
        quote.fees,price,bankAmount(cash-copy.money),route.out,route.back,!!workshopRoutePlan(copy)])
    }
    rows
  `)
  assert.deepEqual([...rows].map(row=>[...row]),[
    [4,4,2,2,2,0,13,13,13,2,2,false],[4,4,2,2,2,1,13,11,11,2,2,false],
    [4,6,2,4,2,0,13,13,13,2,4,false],[4,6,2,4,2,1,13,11,11,2,4,false]
  ])
})

test('all founders get the same east-gate draft for matching backlogs, subject to staffing, reserve and space',()=>{
  const rows=run(`
    const rows=[]
    for(const product of Object.keys(startingIndustries).map(Number)) for(const layout of [0,1,2]) {
      const s=startShift(null,product,112350)
      arrangeWorkshop(s,layout)
      s.money=1000
      buildDoor(s,6)
      sharedBreaks(s,false)
      for(let i=0;i<1800;i++) tick(s,step/secondsPerDay,false)
      const at=problemSecond(s.time),limit=bufferLimit(s,'cart'),full=[limit,limit]
      const observe=(ready,pack,when=at,id=product)=>{
        s.floorLog={at:when,buffers:{cart:{product:id,samples:ready},pack:{product:id,samples:pack}}}
        return !!workshopRoutePlan(s)
      }
      if(layout!==1) {
        if(observe(full,[0,0])) throw Error('Changed another workshop')
        continue
      }
      const other=startingIndustries[product].next
      if(observe([limit],[0])||observe(full,[0,1])||observe(full,[0,0],at-1)||observe(full,[0,0],at,other))
        throw Error('Missing, stale or unrelated measurements '+product)
      if(!observe(full,[0,0])) throw Error('Missed matching backlog '+product)
      const {before,after,quote}=workshopRoutePlan(s)
      rows.push([product,before.out,after.out,before.back,after.back,before.between,after.between,before.supply,after.supply,quote.cost])

      // Recheck the live floor when the owner opens the draft.
      const reject=reason=>{if(workshopRoutePlan(s)) throw Error(reason+' '+product)}
      s.money=investmentReserve(s)+12.99
      reject('Short of reserve')
      s.money=bankAmount(s.money+.01)
      if(!workshopRoutePlan(s)) throw Error('Fully funded '+product)
      s.job.product=other
      reject('Changed order')
      s.job.product=product
      const driver=regular(s,2)
      driver.sick=30
      reject('Absent driver')
      delete driver.sick
      s.cart.stopped=true
      reject('Blocked aisle')
      s.cart.stopped=false
      s.money=1000
      if(!workshopRoutePlan(s)) throw Error('Cleared aisle '+product)
      if(!addBuilding(s,footprint('buffer',8,3,0))) throw Error('Buffer')
      reject('Occupied destination')
    }
    rows
  `)
  assert.deepEqual(Array.from(rows,r=>[...r]),[
    [0,4,2,6,4,2,2,160,60,13],
    [1,4,2,4,2,0,0,180,60,13],
    [9,4,2,4,2,0,0,180,60,13],
    [16,4,2,4,2,0,0,180,60,13]
  ])
})

test('east-gate plans keep active and unfinished conveyors within reach after the move and reload',()=>{
  const results=run(`
    const rows=[]
    for(const id of [0,1]) for(const delay of [0,25]) for(const [x,y] of [[6,8],[7,8],[8,8],[9,7]]) {
      let s=startShift(null,id,112350)
      legacyPickup(s)
      arrangeWorkshop(s,1)
      s.money=1000
      sharedBreaks(s,false)
      buildDoor(s,6)
      grantTechnology(s,9)
      if(!addBuilding(s,footprint('conveyor',x,y,0),undefined,delay)) throw Error('Belt '+[x,y])
      for(let i=0;i<20*secondsPerDay/step;i++) {
        tick(s,step/secondsPerDay)
        if(i%60) continue
        const suggestion=workshopRoutePlan(s)
        if(!suggestion) continue
        if(y===8) throw Error('Disconnected belt '+[id,x,y,delay])

        // The belt at (9,7) stays in range. Do not suppress a useful move.
        const before=conveyorRate(s)
        if(!orderRemodel(s,suggestion.plan)) throw Error('Confirmation failed')
        s=deserialize(serialize(s))
        for(let j=0;j<30*secondsPerDay/step;j++) tick(s,step/secondsPerDay)
        rows.push([id,before,conveyorRate(s)])
        break
      }
    }
    rows
  `)
  assert.deepEqual(Array.from(results,r=>[...r]),[[0,1.3,1.3],[0,1,1.3],[1,1.3,1.3],[1,1,1.3]])
})

test('the 90-day boundary expires the first pack on the same tick before and after reload',()=>{
  const results=run(`
    const rows=[]
    for(const start of [0,120,3900]) {
      let s=startShift()
      s.job=null
      s.money=8000
      s.time=start
      s.month=start/MONTH
      const ticks=Math.round(90*secondsPerDay/step)
      let packed=0
      for(let i=0;i<=ticks+1;i++) {
        if(packed<99&&i===Math.round(packed*ticks/99)) {
          recordWorkshopOutput(s,0)
          if(++packed===99) s=deserialize(serialize(s))
        }
        if(i>=ticks-1) {
          const copy=deserialize(serialize(s))
          const count=workshopOutput(s).count
          if(count!==workshopOutput(copy).count) throw Error('Count changed during reload')
          recordWorkshopOutput(copy,0)
          rows.push([count,workshopOutput(copy).count,careerDone(copy,'doubleOutput')])
        }
        tick(s,step/secondsPerDay,true)
      }
    }
    rows
  `)
  assert.deepEqual(Array.from(results,r=>[...r]),Array(3).fill([[99,100,true],[98,99,false],[98,99,false]]).flat())
})

test('a normal replenishment remains visible without blocking the operating reserve goal',()=>{
  const result=run(`
    const control=(label,action)=>({label,action})
    Object.assign(globalThis,{button:control,link:control,row:(...value)=>value,meter:()=>[]})
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    roster(s,mapOf(s))
    s.purchase=null
    s.network.buyParts=false
    s.stock[1]=24
    s.feeder.qty=8
    s.network.parts.join=6
    s.partLoads=[{to:0,type:'join',qty:6,worker:5,carrying:6}]
    const first=activeStations(s)[0]
    first.state=processBlock(s,first,true,1,0).status
    const report=productionDiagnosis(s),live=measuredLine(s,null,0),work=incomeStep(s,{preferWork:true})
    ;[live.pace.name,live.pace.loss?.scene.cause,report.ranked.length,work.blocked,work.tip]
  `)
  assert.deepEqual([...result],['Schweißrahmen','resupply',0,undefined,'Deine Mannschaft arbeitet daran.'])
})
