const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const advise=script=>model(script,['business-advice'])

// Exercise the actual first delivery, the stock handover, a save and the next supplier decision.
test('the 18 tool-box blanks are on the input pallet, not missing or counted twice',()=>{
  const results=advise(`
    let s=automatedShift(undefined,1)
    arrangeWorkshop(s,0)
    s.autoBuy=false
    const samples=[]
    for(const n of [18,13,8]) {
      for(let i=0;i<20000&&s.stock[1]!==n;i++) tick(s,step/secondsPerDay)
      if(n===18) {
        s=deserialize(serialize(s))

        // The last delivery can still be on the way from storage. Check both sides of that handover.
        if(s.stock[1]!==n) throw Error('Missing stock after reload')
        const {yard,machines}=stockLocations(s,purchaseSummary(s).stock)
        if(yard+machines!==n) throw Error('Incorrect stock in transit')
        for(let i=0;i<600&&s.feeder.qty<n&&s.stock[1]===n;i++) tick(s,step/secondsPerDay)
      }
      const before=serialize(s)
      const {stock}=purchaseSummary(s)
      const {yard,machines,inbound}=stockLocations(s,stock)
      const prompt=businessAdvice(s).find(t=>t.topic==='supply')
      if(n===13&&stock.cover<motionSeconds(supplierLeadDays(s,1,2))) throw Error('Express should still fit')
      if(before!==serialize(s)) throw Error('A preview spent money or changed stock')
      samples.push(yard,machines,inbound,stock.qty,stock.follow,!!prompt,prompt?.faster)
    }
    chooseVendor(s,2)
    const b=purchaseSummary(s)
    if(b.stock.cover>=b.stock.lead) throw Error('Express cannot reach production before the last eight sheets run out')
    orderMaterials(s,12,1)
    const after=stockLocations(s,purchaseSummary(s).stock)
    ;[...samples,after.inbound,after.machines]
  `)
  assert.deepEqual([...results],[0,18,0,18,true,true,1,0,13,0,13,true,true,2,0,8,0,8,true,true,undefined,12,8])
})

test('inventory reconciles the dock, staged loads, trolley, feeder and train',()=>{
  const results=model(`
    const s=startShift()
    s.stock[0]=38
    s.feeder.qty=8
    s.receipt={product:0,qty:9}
    s.partLoads=[{type:'blank',product:0,to:1,qty:6,carrying:2}]
    s.rail={received:0,train:{product:0,cars:2,unloaded:1,elapsed:12}}
    const locations=stockLocations(s,stockForecast(s,0))
    ;[locations.yard,locations.unloading,locations.machines,locations.moving,locations.inbound]
  `)
  assert.deepEqual([...results],[15,9,12,2,144])
})

test('a fast parallel line orders before running dry and the main line shares its purchase',()=>{
  const results=model(`
    const s=automatedShift()
    s.purchase=null
    s.lastReceipt=0
    s.stock[0]=21
    s.money=1000
    s.available[0]=150
    handleMarket(s)
    if(s.purchase) throw Error('One line still has enough lead time')
    const l={id:1,product:0,remaining:12,qty:24,parts:0,packed:0,crew:[0],phase:0,speed:1}
    s.lines.push(l)
    const {lead,margin}=purchaseNeeds(s)[0]
    const quoted=motionSeconds(supplierLeadDays(s,0))
    handleMarket(s)
    const paid=s.money
    handleMarket(s)
    ;[lead===quoted,lead>motionSeconds(deliveryDays(0)),margin<6,
      s.purchase?.qty,paid===s.money,s.purchase?.vendor]
  `)
  assert.deepEqual([...results],[true,true,true,111,true,0])
})

test('a finished line releases its last blanks to a second line using the same stock',()=>{
  const results=model(`
    const s=startShift()
    s.job=null
    s.stock[0]=s.feeder.qty=12
    s.lines.push({id:1,product:0,remaining:12})
    handovers(s)
    ;[s.feeder.qty,freeStock(s,0,0),s.stock[0]]
  `)
  assert.deepEqual([...results],[0,12,12])
})

test('early buying respects a same-product queue, in-flight freight, manual mode and cash caps',()=>{
  const result=model(`
    const s=startShift()
    s.purchase=null
    s.autoBuy=false
    s.stock[0]=10
    s.job.qty=10
    s.autoOrder=false
    const enough=purchaseSummary(s).stock.lead
    s.orderQueue.push({...s.contracts[0],qty:24})
    const lead=purchaseSummary(s).stock.lead
    checkSupplies(s)
    if(s.purchase) throw Error('Manual')
    s.autoBuy=true
    s.rail={train:{product:0,cars:1,unloaded:0,elapsed:14}}
    checkSupplies(s)
    if(s.purchase) throw Error('Already covered')
    delete s.rail
    managementUnit(s,0).policy.budget=10
    checkSupplies(s)
    ;[enough,lead,s.purchase?.cost<=10,s.purchase?.qty>0]
  `)
  assert.deepEqual([...result],[undefined,18,true,true])
})

test('the bonus has its own load forecast, delayed lots outrank safe ones and idle work has no clock',()=>{
  const result=model(`
    const s=automatedShift()
    const before=businessItems(s)
    const bonus=before.find(t=>t.key==='holiday')
    s.job.due=6
    s.orderQueue.push({...s.contracts[0],due:7,qty:150})
    const urgent=businessItems(s)[0]
    s.job=null
    s.orderQueue=[]
    ;[bonus.work>0&&bonus.work<before[0].work,bonus.left,urgent.left,urgent.margin<0,businessItems(s)[0].left]
  `)
  assert.deepEqual([...result],[true,120,480,true,null])
})

test('buying in person leaves a visible next step if the previous delivery used the last sheet',()=>{
  const results=advise(`
    const s=automatedShift(undefined,1)
    arrangeWorkshop(s,0)
    s.autoBuy=false
    for(let i=0;i<20000&&(!s.deliveries||s.time-s.lastShipment<=5);i++) tick(s,step/secondsPerDay)
    const {pending,waiting,stock}=purchaseSummary(s)
    const call=businessAdvice(s).find(t=>t.pending)
    const before=[stock.stockProduction,pending,waiting,call.pending===pending,!s.job&&!s.purchase]
    const mixed=deserialize(serialize(s))
    mixed.skills.push(9)
    mixed.money=9000
    for(const o of mixed.objects) if(departments[o.type]) o.stopped=true
    const saw=installBuilding(mixed,footprint('saw',1,-5,0))
    tick(mixed,step/secondsPerDay,false)
    if(saw.operator==null) throw Error('Sawmill has no operator')
    const {materials}=businessItems(mixed).find(item=>item.key==='purchase')
    const materialRows=materials.map(row=>[row.stock.id,row.pending||0])
    const poor=structuredClone(s)
    poor.contracts[1].price=.1
    if(purchaseSummary(poor).pending) throw Error('Unprofitable restock')
    if(!orderMaterials(s,pending,1)) throw Error('Owner could not place the suggested order')
    const copy=deserialize(serialize(s))
    if(copy.purchasesLearned) throw Error('A pending shipment counted as a delivery')
    for(let i=0;i<3000&&(!copy.job||!copy.purchasesLearned);i++) tick(copy,step/secondsPerDay)
    ;[...before,copy.job?.product,copy.purchasesLearned,!!copy.autoBuy,materialRows]
  `)
  assert.deepEqual(structuredClone(results),[1,49,true,true,true,1,1,false,[[1,48],[9,0]]])
})

test('the shortcut follows Hilde’s actual introduction and outlives the short history',()=>{
  const results=advise(`
    const s=startShift()
    dispatch(s)
    s.money=500
    s.autoBuy=false
    s.guidance=newGuidance()
    for(let i=0;i<3;i++) {
      manualRoutine(s,'buying')
      receivePractice(s,{product:0,practice:true})
    }
    const buy=businessAdvice(s).filter(a=>a.role==='buying')
    const before=[buy.length,!!s.guidance.buyingIntroduced]
    chooseCall(s,buy,3)
    const muted=!!s.guidance.buyingIntroduced
    chooseCall(s,buy,0)
    const shown=s.guidance.buyingIntroduced
    finishCall(s,'read')
    const old=structuredClone(s)
    delete old.guidance.buyingIntroduced
    s.guidance.history=[]
    delete s.guidance.decisions
    const copy=deserialize(serialize(s))
    ;[...before,muted,shown,copy.guidance.buyingIntroduced,copy.autoBuy,deserialize(serialize(old)).guidance.buyingIntroduced]
  `)
  assert.deepEqual([...results],[1,false,false,true,true,false,true])
})

test('another ambition and a recent expansion do not swallow the three-receipt lesson',()=>{
  const results=advise(`
    const s=startShift()
    s.autoBuy=false
    s.guidance=newGuidance()
    s.money=500
    chooseAmbition(s,'invention')
    const target=JSON.stringify(s.guideTarget)
    s.guidance.history.push({key:'expansion.manage.sales',topic:'expansion',line:0,at:s.time})
    const offers=()=>businessAdvice(s).filter(a=>a.key===purchasingCall)
    for(let i=0;i<3;i++) {
      if(offers().length) throw Error('Premature introduction')
      manualRoutine(s,'buying')
      receivePractice(s,{product:0,practice:true})
    }
    const intro=chooseCall(s,offers(),0)
    finishCall(s,'read')
    s.guidance.history=[]
    s.time+=3*MONTH
    const copy=deserialize(serialize(s))
    const again=chooseCall(copy,businessAdvice(copy).filter(a=>a.key===purchasingCall),0)
    ;[intro?.role,intro?.automation,copy.guidance.buyingIntroduced,!!again,copy.autoBuy,
      JSON.stringify(copy.guideTarget)===target,copy.ambition,copy.money]
  `)
  assert.deepEqual([...results],['buying',true,true,false,false,true,'invention',500])
})

test('automatic purchasing reports blocked limits and does not spend the operating reserve',()=>{
  const rows=model(`
    const s=automatedShift()
    s.lastReceipt=0
    s.purchase=null
    s.stock[0]=10
    s.money=0
    const blocked=()=>purchaseSummary(s).blocked
    const rows=[blocked()]
    s.money=10
    s.accounts.push({month:1,amount:200})
    rows.push(blocked())
    checkSupplies(s)
    rows.push(!s.purchase,s.money)
    s.accounts=[]
    managementUnit(s,0).policy.budget=0
    rows.push(blocked())
    s.autoBuy=false
    rows.push(blocked())
    rows
  `)
  assert.deepEqual([...rows],['Zu wenig Geld','Betriebsreserve',true,10,'Monatsbudget',undefined])
})

test('a patent can leave enough cash for a manual purchase while automatic buying waits for payment',()=>{
  const rows=model(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{month:17,time:17*MONTH,money:239,purchase:null,autoBuy:true,autoOrder:false})
    s.nextIncident+=s.month
    s.job.due=26
    learn(s,9)
    for(let i=0;i<2;i++) {s.time+=MONTH;monthEnd(s)}
    changeLawyers(s,1)
    filePatent(s,'t9')
    s.accounts.push({month:20,name:'Kaufhaus Soll & Haben',amount:185,product:0})
    const hold=f=>purchaseHold(f,stockForecast(f,0))
    const before=serialize(s)
    const h=hold(s)
    const rows=[s.money,h.cost,h.reserve,h.gap,h.payment.month,h.payment.amount,affordableBlanks(s,0),serialize(s)===before]
    for(const n of [31,34.99,35]) {
      const copy=deserialize(before)
      copy.money=n
      rows.push(hold(copy)?.gap)
      checkSupplies(copy)
      rows.push(copy.purchase?.qty)
    }
    for(let i=0;i<3800&&!s.purchase;i++) tick(s,step/secondsPerDay,true)
    ;[...rows,s.month,s.purchase.qty,s.purchase.cost,s.purchase.automatic,s.money,hold(s)]
  `)
  assert.deepEqual([...rows],[31,2,33,4,20,185,23,true,4,undefined,.01,undefined,undefined,1,20,120,162,true,30,undefined])
})

test('a purchase explanation belongs to a due refill or the actual delegated lot',()=>{
  const rows=model(`
    const s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    Object.assign(s,{money:10,purchase:null,autoOrder:false})
    s.accounts=[{month:1,amount:45},{month:2,amount:200},{month:1,amount:12}]
    const hold=(id=0)=>purchaseHold(s,stockForecast(s,id))
    const rows=[hold().payment.amount,hold(1)]
    s.stock[0]=s.job.qty
    rows.push(hold())
    s.stock[0]=72
    rows.push(hold())
    s.stock[0]=0
    s.purchase={product:1,qty:12,arrives:3,vendor:1}
    rows.push(hold().issue)
    s.purchase=null
    s.autoBuy=false
    rows.push(hold())
    s.autoBuy=true
    managementUnit(s,0).policy.budget=0
    rows.push(hold().issue,hold().gap)
    delete s.management.units[0].policy.budget
    appointExecutive(s,0,'buying',1)
    rows.push(hold())
    setMandate(s,0,'buying',2)
    const proposal=executiveProposal(s,0,'buying')
    rows.push(proposal.qty>1,hold().cost===proposal.cost,hold().gap===proposal.cost+buyingReserve(s)-s.money)
    rows
  `)
  assert.deepEqual([...rows],[57,undefined,undefined,undefined,'Betriebsreserve',undefined,'Monatsbudget',undefined,undefined,true,true,true])
})

test('the material strip groups repeats and side lines without reusing freight or spending money',()=>{
  const results=model(`
    const s=startShift(undefined,1,112350)
    s.purchase={qty:24,product:1,vendor:1,arrives:6}
    s.stock[1]=18
    s.feeder.qty=6
    s.skills=[0,1,2,3,9]
    s.orderQueue=[9,2,0,9].map((product,i)=>({name:'Lilo',qty:36,price:6,due:3+i,product}))
    s.stock[9]=12
    s.stock[0]=42
    const read=()=>businessItems(s)[1].materials
    const before=serialize(s)
    const rows=read()
    const steel=rows.find(r=>r.stock.id===1)
    const wood=rows.find(r=>r.stock.id===9)
    const same=serialize(s)===before
    s.lines.push({id:1,product:0,remaining:12,qty:24,parts:0,packed:0,crew:[0],phase:0,speed:1})
    const tin=read().find(r=>r.stock.id===0)
    s.purchase={qty:24,product:9,vendor:1,arrives:6}
    const paid=read().find(r=>r.stock.id===9)
    ;[same,rows.map(r=>r.stock.id).join(','),steel.demand.missing,steel.places.inbound,steel.stock.qty,
      wood.demand.orders,wood.demand.missing,wood.orderBy>0,tin.demand.orders,tin.demand.missing,
      paid.demand.missing,paid.places.inbound,paid.orderBy>wood.orderBy]
  `)
  assert.deepEqual([...results],[true,'1,9,2,0',42,24,18,2,60,true,2,6,36,24,true])
})

test('an immediate shortage outranks a separate delivery, a covered lot and a later purchase',()=>{
  const results=model(`
    const s=startShift(undefined,1)
    s.lastReceipt=0
    s.stock[1]=s.feeder.qty=1
    s.purchase={product:0,vendor:1,qty:36,arrives:6}
    s.skills=[1,0,9]
    s.orderQueue=[0,9].map((product,i)=>({name:'Lilo',qty:36,price:6,due:3+i,product}))
    const a=businessItems(s)[1]
    s.stock[1]=84
    const b=businessItems(s)[1]
    s.orderQueue=[]
    const c=businessItems(s)[1]
    ;[a.stock.id,a.orderBy<0,a.rank,b.stock.id,b.orderBy>0,c.stock.id,c.places.inbound,c.materials.length]
  `)
  assert.deepEqual([...results],[1,true,0,9,true,0,36,2])
})
