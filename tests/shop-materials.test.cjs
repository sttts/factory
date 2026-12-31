const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('each first operation needs real stock at its own machine, even with full coffers',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    s.purchase=null
    const worker=s.workers[0]
    worker.agent={x:1,y:2,targetX:1,targetY:2,activity:'work'}
    const results=[]
    for(const [type,part] of Object.entries(departments)) {
      if(part[5]) continue
      const o={...s.objects[0],type,operator:worker.serial}
      results.push([type,departmentStatus(s,o,worker)])
    }
    results
  `)
  assert.equal(results.length,15)
  for(const [type,status] of results) assert.equal(status,'Material fehlt',type)
})

test('receiving steel, reserving it for a shop and consuming it never duplicate a sheet',()=>{
  const result=model(`
    let s=startShift(null,1,112350)
    s.network.buyParts=false
    s.purchase=null
    s.stock[1]=0
    s.money=1000
    orderMaterials(s,84,1)
    let moving=false,staged=false,finished=false
    for(let i=0;i<12000;i++) {
      tick(s,step/secondsPerDay,true)
      const o=s.objects.find(o=>o.type==='stamp')
      const b=inputLoad(s,-cell(o.x,o.y),'blank')
      if(b) {
        const reserved=s.partLoads.filter(l=>l.type==='blank'&&l.product===1).reduce((n,l)=>n+l.qty,0)
        if(freeStock(s,0,1)+reserved+s.feeder.qty+(s.receipt?.qty||0)!==s.stock[1]) throw Error('shared stock')
        if(!moving&&b.carrying) {
          if(readyQty(b)||o.output) throw Error('used a moving sheet')
          s=deserialize(serialize(s))
          moving=true
        }
        if(readyQty(b)) staged=true
      }
      if(o.output) {
        if(s.stock[1]!==83) throw Error('first sheet')
        s=deserialize(serialize(s))
        finished=true
        break
      }
    }
    ;[moving,staged,finished,s.stock[1]]
  `)
  assert.deepEqual([...result],[true,true,true,83])
})

test('all workshops use a delivered unit once and charge only the processing share',()=>{
  const results=model(`
    const rows=[]
    for(const [type,[,,,part,price,input]] of Object.entries(departments)) {
      const s=startShift(null,0,112350)
      s.money=10000
      const w=s.workers[0],o=installBuilding(s,footprint(type,8,7,0))
      w.agent={activity:'work',x:8,targetX:8,y:8,targetY:8}
      o.operator=w.serial
      const [id,units]=shopMaterials[type]||[null,1]
      const b={type:input||'blank',to:-cell(o.x,o.y),qty:1,carrying:1}
      if(input) s.network.parts[input]=1
      else {s.stock[id]=1;b.product=id}
      s.partLoads.push(b)
      const money=s.money
      o.progress=.999
      runDepartments(s,.1)
      if(o.output||stationBins(s,o)[0].qty||s.money!==money) throw Error(type+' in transit')
      delete b.carrying
      o.stopped=true
      runDepartments(s,.1)
      o.stopped=false
      s.network.parts[type]=partsTarget(s,type)
      runDepartments(s,.1)
      if(o.output||s.money!==money||!s.partLoads.length) throw Error(type+' stopped or full')
      s.network.parts[type]=0
      for(let i=0;i<units;i++) {
        o.progress=.999
        runDepartments(s,.1)
        if(o.output!==1||s.network.parts[type]!==1||s.partLoads.length) throw Error(type+' '+o.status)
        if(stationBins(s,o)[0].qty!==+(i<units-1)) throw Error(type+' partial unit')
        o.output=s.network.parts[type]=0
      }
      const raw=input?0:products[id].cost
      if((input?s.network.parts[input]:s.stock[id])||o.cuts||bankAmount(money-s.money+raw)!==bankAmount(units*price))
        throw Error(type+' cost')
      rows.push(type)
    }
    rows
  `)
  assert.equal(results.length,31)
})

test('one steel purchase covers the order and local fabrication, with no second order for staged or paid material',()=>{
  const rows=model(`
    const rows=[]
    for(const purchased of [false,true]) {
      let s=automatedShift(null,1,112350)
      s.network.buyParts=purchased
      s.money=1000
      s.purchase=null
      s.available[1]=100
      const n=purchaseNeeds(s)
      const plan=orderOutlook(s).get(s.job)
      checkSupplies(s)
      s=deserialize(serialize(s))
      rows.push([n.length,n[0].stock.id,n[0].missing,plan.buy,s.purchase.qty,pendingPart(s,'join'),purchaseNeeds(s).length])
    }
    rows
  `)
  assert.deepEqual(Array.from(rows,r=>[...r]),[[1,1,87,84,87,0,0],[1,1,84,84,84,84,0]])
})

test('automatic parts purchases are a fallback for an unavailable local chain',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    s.purchase=null
    s.money=1000
    s.stock[1]=100
    s.autoBuy=s.autoOrder=false
    tick(s,step/secondsPerDay,false)
    const shop=s.objects.find(o=>o.type==='join')
    const local=quoteInputs(s,1,s.job.qty,{},0)
    const owned=[local.components[0].made,local.shops[0].qty,orderComponents(s,1)]
    shop.stopped=true
    const fallback=orderComponents(s,1)
    ;[...owned,fallback,s.purchase.parts[0].type,s.purchase.parts[0].qty]
  `)
  assert.deepEqual([...results],[84,3,false,true,'join',36])
})

test('a stopped upstream shop only triggers a purchase for the balance its staged output cannot cover',()=>{
  const results=model(`
    const rows=[]
    for(const tracks of [0,2]) {
      const s=startShift(null,1,112350)
      s.purchase=null
      s.autoBuy=s.autoOrder=false
      s.money=9000
      s.stock[1]=100
      arrangeWorkshop(s,0)
      buildDoor(s,6)
      s.job.qty=tracks?4:12
      while(s.applicants.length<tracks*3) s.applicants.push(candidate(s))
      for(const x of [8,12].slice(0,tracks)) {
        hireLineCrew(s)
        const press=installBuilding(s,footprint(parallelTool(s,1),x,8,0))
        const bench=installBuilding(s,footprint('bench',x+1,5,0))
        if(!commission(s,press,bench,1)) throw Error('missing line')
        startSideOrder(s,s.lines.at(-1),{...marketLot(s,1),qty:4})
      }
      tick(s,step/secondsPerDay,false)
      const stamp=s.objects.find(o=>o.type==='stamp'),join=s.objects.find(o=>o.type==='join')
      if(join.operator==null||s.lines.some(l=>!l.remaining||!sideStationsReady(s,l))) throw Error('missing line crew')
      stamp.stopped=true
      const to=-cell(join.x,join.y)
      for(const staged of [12,7,0]) {
        s.network.parts.stamp=staged
        s.partLoads=staged?[{to,type:'stamp',qty:staged}]:[]
        rows.push(componentQuote(s,1)?.parts[0]?.qty||0)
      }
    }
    rows
  `)
  assert.deepEqual([...results],[0,5,12,0,5,12])
})

test('running workshops share the raw balance with the main line and multiple side lines',()=>{
  const rows=model(`
    const values=[]
    for(const tracks of [0,2]) {
      const s=startShift(null,1,112350)
      s.purchase=null
      s.autoBuy=s.autoOrder=false
      s.money=5000
      arrangeWorkshop(s,0)
      buildDoor(s,6)
      tick(s,step/secondsPerDay,false)
      const shop=s.objects.find(o=>o.type==='stamp'),to=-cell(shop.x,shop.y)
      s.job.qty=47-tracks*12
      s.stock[1]=45
      s.network.supplied={join:100}
      s.network.parts.stamp=12
      shop.cuts=19
      while(s.applicants.length<tracks*3) s.applicants.push(candidate(s))
      for(const x of [8,12].slice(0,tracks)) {
        hireLineCrew(s)
        const press=installBuilding(s,footprint(parallelTool(s,1),x,8,0))
        const bench=installBuilding(s,footprint('bench',x+1,5,0))
        if(!commission(s,press,bench,1)) throw Error('missing line')
        const l=s.lines.at(-1)
        startSideOrder(s,l,{...marketLot(s,1),qty:12})
      }
      tick(s,step/secondsPerDay,false)
      if(s.lines.some(l=>!l.remaining||!sideStationsReady(s,l))||
        new Set([s.posts[0],...s.lines.map(l=>l.crew[0])]).size!==tracks+1) throw Error('missing line crew')
      const blocked=pickupBlanks(s,1,to)
      s.autoBuy=true
      const missing=()=>purchaseNeeds(s).find(n=>n.stock.id===1)?.missing
      const result=[blocked,stockForecast(s,1).needed,missing(),pickupBlanks(s,1,to)]
      orderMaterials(s,3,1)
      result.push(missing()??0)
      values.push(result)
    }
    values
  `)
  assert.deepEqual(structuredClone(rows),[[0,48,3,1,0],[0,48,3,1,0]])
})

test('a paid opening load from an old save is unchanged, and an opened sheet survives repeated reloads',()=>{
  const row=model(`
    let s=startShift(null,1,112350)
    s.purchase.qty=84
    const paid=s.purchase.cost
    s=deserialize(serialize(s))
    const result=[s.purchase.qty,s.purchase.cost===paid,s.money,s.stock[1]]
    const o=s.objects[0]
    o.cuts=39
    o.progress=.4
    s=deserialize(serialize(deserialize(serialize(s))))
    result.push(s.objects[0].cuts,s.objects[0].progress,stationBins(s,s.objects[0])[0].qty,s.money)
    const bad=JSON.parse(serialize(s))
    bad.state.objects[0].cuts=40
    try { deserialize(JSON.stringify(bad)); result.push(false) } catch { result.push(true) }
    result
  `)
  assert.deepEqual([...row],[84,true,300,0,39,.4,1,300,true])
})

test('all 62 product recipes share balances across repeated lots and allow one purchase per grade',()=>{
  const results=model(`
    const rows=[]
    for(const [id,p] of products.entries()) {
      const s=startShift(null,0,112350)
      s.network.buyParts=false
      s.purchase=null
      s.money=100000
      for(const type of toolChains[id]) installBuilding(s,footprint(type,8,7,0))
      const need=quantities=>{
        const parts={},stock={},goods={}
        for(const n of quantities) {
          const inputs=quoteInputs(s,id,n,parts)
          const line=reserveBlanks(s,stock,id,inputs,0)
          goods[id]=(goods[id]||0)+line.buy
          for(const row of inputs.shops) goods[row.id]=(goods[row.id]||0)+row.buy
        }
        return JSON.stringify(goods)
      }
      if(need([7,13,39])!==need([59])) throw Error('split changed material needs for '+p.name)
      rows.push(id)
    }
    rows
  `)
  assert.equal(results.length,62)
})

test('two stamping shops cannot promise the last sheet twice and a sale returns the remaining value',()=>{
  const row=model(`
    const s=startShift(null,1,112350)
    s.money=1000
    s.job=s.purchase=null
    const a=s.objects[0],b=installBuilding(s,footprint('stamp',8,7,0))
    const route=o=>({material:1,to:-cell(o.x,o.y),wanted:1})
    s.stock[1]=1
    const {load,available}=partBatch(s,route(a),'blank')
    s.partLoads.push({...load,qty:1})
    const duplicate=partBatch(s,route(b),'blank')
    const before=valueOf(s,a)
    a.cuts=39
    const cash=s.money
    sellBuilding(s,a)
    ;[available,!!duplicate,freeStock(s,0,1),bankAmount(s.money-cash-before),s.partLoads.length]
  `)
  assert.deepEqual([...row],[1,false,1,1.56,0])
})

test('shared stock can start both operations before the final refill, on the main or a side line',()=>{
  const flags=model(`
    const s=startShift(null,1,112350)
    s.purchase=null
    s.network.buyParts=false
    s.stock[1]=84
    const plan=()=>orderOutlook(s).get(s.job)
    const result=[plan().forecastIssue,plan().buy,purchaseNeeds(s)[0].missing]
    s.stock[1]=1
    result.push(plan().forecastIssue)
    s.network.parts.join=1
    result.push(plan().forecastIssue)
    s.network.parts.join=0
    s.stock[1]=2
    s.lines=[{id:1,product:1,remaining:2,qty:2,parts:0,packed:0}]
    s.job=null
    const call=partBatch(s,{to:1,lines:s.lines,wanted:2},'blank')
    result.push(call.available)
    result
  `)
  assert.deepEqual([...flags],[undefined,3,3,'Material fehlt',undefined,1])
})

test('the first manual reorder includes local sheet demand and a paid truck needs a receiving clerk',()=>{
  const results=model(`
    const s=automatedShift(null,1,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:3000,autoBuy:false,autoOrder:false,lastReceipt:0,purchase:null})
    s.network.buyParts=false
    s.stock[1]=84
    s.feeder.qty=16
    tick(s,step/secondsPerDay,true)
    const result=[]
    const idle=deserialize(serialize(s))
    Object.assign(idle,{job:null,time:150,month:5,deliveries:2,lastShipment:60,autoOrder:true})
    refreshMarket(idle)
    Object.assign(idle.contracts[1],{qty:84,due:50,price:8})
    result.push(automaticFollowUp(idle).issue,pendingPurchase(idle,1),purchaseSummary(idle).pending)
    idle.stock[1]=0
    result.push(pendingPurchase(idle,1))
    if(!orderMaterials(s,3,1)) throw Error('three sheets')
    s.posts[8]=null
    for(const now of [s.time,s.purchase.arrives+1]) {
      s.time=now
      const plan=orderOutlook(s).get(s.job)
      result.push(plan.issue,plan.start,plan.load,receiveBlanks(s,s.purchase))
    }
    result
  `)
  const blocked=['Anlieferung · unbesetzt',null,null,false]
  assert.deepEqual([...results],['Material fehlt',3,3,87,...blocked,...blocked])
})

test('a truck carrying only upstream material delays the correct grade and needs a receiving clerk',()=>{
  const results=model(`
    const s=startShift(null,0,112350)
    s.purchase={product:1,qty:1,arrives:12,vendor:0}
    s.network.buyParts=false
    s.stock[2]=12
    for(const type of toolChains[2]) installBuilding(s,footprint(type,8,7,0))
    const plan=()=>reserveInputs(s,{},2,quoteInputs(s,2,12,{},0),{rate:30},0)
    const {ready,issue,rawWait}=plan()
    s.posts[8]=null
    ;[ready,issue,rawWait.id,rawWait.qty,plan().issue]
  `)
  assert.deepEqual([...results],[12,'',1,1,'Anlieferung · unbesetzt'])
})

test('interchangeable inputs use paid blanks first and purchase only the raw balance for local production',()=>{
  const results=model(`
    const rows=[]
    for(const id of [10,17,26]) {
      const s=startShift(null,0,112350)
      s.network.buyParts=false
      s.purchase=null
      s.stock[id]=12
      s.job.product=s.product=id
      s.job.qty=24
      for(const type of toolChains[id]) {
        installBuilding(s,footprint(type,8,7,0))
        s.objects.at(-1).operator=1
      }
      const parts={},stock={}
      const split=[7,17].map(n=>{
        const q=quoteInputs(s,id,n,parts)
        const cost=reserveBlanks(s,stock,id,q,0)
        return [q.raw,q.replaced,cost.buy]
      })
      rows.push([split,purchaseNeeds(s).map(n=>[n.stock.id,n.missing])])
    }
    JSON.stringify(rows)
  `)
  const split=[[7,0,0],[5,12,0]]
  assert.deepEqual(JSON.parse(results),[[split,[[9,2]]],[split,[[16,2]]],[split,[[25,2],[1,1]]]])
})
