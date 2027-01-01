'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

// Keep a signed tin order ahead of the side line's tools in the common book.
const workshop=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  sharedBreaks(s,false)
  buildDoor(s,6)
  s.skills.push(1)
  s.money=8000
  s.talks=s.network.buyParts=s.autoBuy=s.autoOrder=false
  s.network.holiday='verpasst'
  hireLineCrew(s)
  if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
  while(s.remodel&&s.time<30) tick(s,.1,false)
  const line=()=>s.lines[0]
  const sign=(product,qty,routeLine)=>selectOrder(s,{...marketLot(s,product),qty,routeLine})
  const start=qty=>{
    s.stock[1]=qty
    sign(1,qty,line().id)
    storeSupply(s,'join',qty)
    s.available[1]=140
    s.network.buyParts=s.autoBuy=true
    sign(0,24,0)
  }
  const rows=()=>materialSchedule(s,orderOutlook(s)).filter(r=>r.stock.id===1)
  const reload=()=>{s=deserialize(serialize(s))}
`

test('one toolbox handler brings material and the other only collects output after reload',()=>{
  model(workshop+`
    const supply=s.workers.find(w=>w.serial===2)
    const pickup=s.workers.find(w=>w.serial!==2&&shiftTrade(w)==='Transport')
    const route=(direction)=>({lines:[line().id],routes:{[line().id]:{machine:1,direction}}})
    if(!assignScope(s,supply,route('before'))||!assignScope(s,pickup,route('after'))) throw Error('assignment')
    start(24)
    let restored=false,shipped=false
    for(let i=0;i<18000&&!shipped;i++) {
      tick(s,step/secondsPerDay,false)
      const bin=inputLoad(s,line().id,'blank')
      if(bin?.carrying&&!bin.parked&&bin.worker!==supply.serial) throw Error('wrong material driver')
      const current=s.workers.find(w=>w.serial===supply.serial)
      if(current.assignment?.routes&&driverLoad(s,current)) throw Error('input driver took output')
      if(!restored&&bin?.worker===supply.serial) {
        const trip=lineRefillTrip(s,line())
        const expected=stockPickupDays(s,line().points[0],walkingPace(current))
        const recipient=s.workers.find(w=>w.serial===pickup.serial)
        const trait=recipient.trait
        recipient.trait=trait===4?0:4
        if(trip!==expected||lineRefillTrip(s,line())!==trip) throw Error('refill forecast used the output driver')
        recipient.trait=trait
        reload()
        restored=inputLoad(s,line().id,'blank').worker===supply.serial
      }
      if(line().transit&&line().crew[2]!==pickup.serial) throw Error('wrong output driver')
      shipped=s.settlements.rows.some(r=>r.product===1&&r.qty===24)
    }
    if(!restored||!shipped) throw Error('split routes did not deliver the order')
  `)
})

test('a main press input trip stays reserved on reload and finishes before the driver changes routes',()=>{
  model(`
    let s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoBuy=false
    s.purchase=null
    s.stock[0]=76
    s.feeder.qty=0
    s.workers.find(w=>w.serial===5).sick=5
    const driver=()=>s.workers.find(w=>w.serial===2)
    const before={lines:[0],routes:{0:{machine:2,direction:'before'}}}
    const after={lines:[0],routes:{0:{machine:1,direction:'after'}}}
    if(!assignScope(s,driver(),before)) throw Error('input assignment')
    if(openTrade(s)!=='Transport') throw Error('a dedicated input driver hides the vacant pickup route')
    roster(s,mapOf(s))
    const refill=stockPickupDays(s,feederPoint(s),walkingPace(driver()))
    if(employee(s,5)||!Number.isFinite(refill)||materialPickupDays(s,0)!==refill||mainRefill(s).capacity!==cartStage(s).units)
      throw Error('forecast did not count the dedicated input trip')
    const until=check=>{
      for(let i=0;i<1200&&!check();i++) tick(s,.1,false)
      if(!check()) throw Error('missing trip at '+s.time)
    }
    const bin=()=>inputLoad(s,0,'blank')
    until(()=>bin()?.worker===driver().serial)
    if(s.posts[2]!==null||s.feeder.qty!==0||!assignScope(s,driver(),after)||!driver().pendingScope)
      throw Error('input cart also covers the output or changed mid-trip')
    const carrying=bin().carrying
    s=deserialize(serialize(s))
    if(bin().carrying!==carrying||driver().assignment.routes[0].direction!=='before') throw Error('lost original trip')
    until(()=>!driver().pendingScope&&driver().assignment.routes[0].direction==='after')
    if(bin()||!s.feeder.qty||s.stock[0]>76||s.posts[2]!==driver().serial) throw Error('material not handed over')
    until(()=>s.cart.load>0)
    if(bin()) throw Error('output driver fetched material')
  `)
})

test('a toolbox pallet leaves its table by hand and reaches the lorry by forklift across reloads',()=>{
  model(workshop+`
    start(24)
    const id=line().lotId
    const lot=()=>sideDispatchLots(s).find(l=>l.lotId===id)
    function until(check) {
      for(let i=0;i<18000&&!check();i++) tick(s,step/secondsPerDay,false)
      if(!check()) throw Error('Toolbox dispatch stalled at '+s.time)
    }

    until(()=>sideTableStock(s,lot())>=3)
    if(loadingList(s).rows.some(r=>r.lot.lotId===id)) throw Error('Boxes on the table already counted for the lorry')
    until(()=>s.sideDispatch?.lotId===id&&s.sideDispatch.stage==='carry'&&employee(s,6)?.agent?.cargo==='goods')
    const n=s.sideDispatch.n
    if(sideTableStock(s,lot())+n!==lot().qty-lot().remaining||liftCargo(s)&&liftCargoLot(s)===lot())
      throw Error('The dispatcher took the wrong pallet')
    reload()
    until(()=>s.sideDispatch?.lotId===id&&s.sideDispatch.stage==='forks')
    if(liftCargo(s)!==n||liftCargoLot(s)!==lot()||!liftPosition(s).loaded||lot().truckReady)
      throw Error('The forklift did not collect the dispatcher’s pallet')
    reload()
    until(()=>lot().truckReady===n)
    if(!loadingList(s).rows.some(r=>r.lot.lotId===id&&r.now===n)) throw Error('The pallet did not reach the lorry')
    until(()=>s.settlements.rows.some(r=>r.lotId===id))
    const paid=s.settlements.rows.filter(r=>r.lotId===id)
    if(paid.length!==1||paid[0].qty!==24||s.sideDispatch?.lotId===id) throw Error('Duplicate or missing shipment')

    // The line retains custody of each handover through the common dispatch queue and two reloads.
    for(let i=0;i<6;i++) tick(s,.1,false)
    const totals=meterTotals(s,90),prefix=meterLine(line())
    for(const stage of ['cart','pack','hand','lift','ship','finished']) {
      if(totals[prefix+stage]!==24) throw Error('Wrong '+stage+' count '+totals[prefix+stage])
    }
  `)
})

test('the gantry transfers a side pallet once without the forklift, including a reload while suspended',()=>{
  model(workshop+`
    s.network.upgrades.push(10)
    const p=newRemodel(s),dock=footprint('dock',9,10,0)
    editRemodel(p,{kind:'add',cells:[dock]})
    editRemodel(p,{kind:'add',cells:[craneSite(dock)]})
    const q=reviewRemodel(p)
    if(q.issue) throw Error(q.issue)
    applyRemodel(s,p.draft,q,false)
    if(!activeDock(s,'Versand')) throw Error('Missing dispatch dock')
    s.applicants.unshift({...candidate(s),job:'Versand',trait:0})
    if(!hire(s,0)) throw Error('Missing second dispatcher')
    start(24)
    const id=line().lotId
    let seen=false
    for(let i=0;i<24000&&!s.settlements.rows.some(r=>r.lotId===id);i++){
      tick(s,step/secondsPerDay,false)
      if(!seen&&onHook(s)&&s.sideDispatch?.lotId===id&&s.sideDispatch.stage==='forks') {
        seen=true
        reload()
        if(liftCargo(s)||!loadingUnits(s)||liftCargoLot(s).lotId!==id||s.lift.hoist!=='direct') throw Error('Lost side pallet')
      }
    }
    const bills=s.settlements.rows.filter(r=>r.lotId===id)
    if(!seen||bills.length!==1||bills[0].qty!==24) throw Error('Missing side payment')
  `)
})

test('one truck replenishes both steel and frames while the old side lot is still running',()=>{
  const results=model(workshop+`
    start(36)
    const first=line().lotId
    sign(1,60,line().id)
    const next=s.orderQueue[1]
    const until=check=>{
      for(let i=0;i<18000&&!check();i++) tick(s,step/secondsPerDay,true)
      if(!check()) throw Error('stalled on day '+s.time)
    }
    const preview=serialize(s)
    const needs=rows()
    const checks=[needs.length===2,needs.every(r=>r.demand.missing===60),serialize(s)===preview]
    until(()=>s.purchase)
    checks.push(line().lotId===first,s.purchase.product===1,s.purchase.qty===60,s.purchase.automatic,
      pendingPart(s,'join')===60,rows().every(r=>!r.demand.missing&&r.places.inbound===60))
    reload()
    until(()=>!s.purchase&&!s.receipt)
    checks.push(line().lotId===first,s.stock[1]===lineRawNeed(line())+60,suppliedParts(s,'join')===s.stock[1])
    reload()
    until(()=>line().lotId===next.lotId&&s.stock[1]<60)
    checks.push(suppliedParts(s,'join')===59,s.ledger.filter(r=>r.reason==='Stahlblech × 60').length===1)
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('automatic sales reserve the next lot on the same line in time for a shared truck of steel and frames',()=>{
  model(workshop+`
    start(36)
    const first=line().lotId,main=s.orderQueue[0].lotId
    s.autoOrder=true

    function until(check) {
      for(let i=0;i<18000&&!check();i++) {
        Object.assign(s.contracts[1],{qty:60,price:8,due:20})
        tick(s,step/secondsPerDay,true)
      }
      if(!check()) throw Error('stalled on day '+s.time)
    }
    const followUps=()=>s.orderQueue.filter(o=>o.routeLine===line().id)
    if(followUps().length) throw Error('follow-up accepted before the booking window')
    until(()=>followUps().length)
    const next=followUps()[0],at=s.time
    if(next.product!==1||next.qty!==60||next.source!=='auto'||line().lotId!==first||!line().remaining||
      !s.orderQueue.some(o=>o.lotId===main&&o.routeLine===0)) throw Error('wrong lot or route')
    reload()
    until(()=>s.purchase?.product===1)
    if(s.purchase.qty!==60||pendingPart(s,'join')!==60||!s.purchase.automatic||line().lotId!==first)
      throw Error('purchase deferred until the previous lot was gone')
    reload()
    until(()=>!s.purchase&&!s.receipt)
    if(line().lotId!==first||s.stock[1]<60||followUps().length!==1)
      throw Error('refill did not arrive before the first pickup')
    until(()=>line().lotId===next.lotId)
    if(!s.freight.some(o=>o.lotId===first)||line().since!==next.since||
      line().estimate.cost!==next.estimate.cost||followUps().length)
      throw Error('The saved successor did not start while the first lot was in dispatch')
    const started=s.time
    until(()=>s.settlements.rows.some(r=>r.lotId===first))
    const shipped=s.settlements.rows.filter(r=>r.lotId===first)
    if(shipped.length!==1||shipped[0].shipped<=Math.max(at,started)||
      s.ledger.filter(r=>r.reason==='Stahlblech × 60').length!==1)
      throw Error('The first shipment or the shared purchase was duplicated')
  `)
})

test('a manually reserved lot on line 1 leaves the main line free to reserve its own successor',()=>{
  model(workshop+`
    s.stock[1]=65
    s.stock[0]=70
    storeSupply(s,'join',65)
    sign(1,10,1)
    sign(1,12,1)
    const manual=s.orderQueue[0],job=s.job
    s.job.qty=72
    for(const p of s.presses) p.made=67
    s.autoBuy=s.autoOrder=true
    Object.assign(s.contracts[0],{qty:48,price:8,due:20})
    handleMarket(s)
    const [existing,next]=s.orderQueue
    if(existing!==manual||s.job!==job||next?.routeLine!==0||next.source!=='hilde'||next.qty!==48)
      throw Error('A reservation on line 1 blocked or displaced the follow-up on H')
    reload()
    handleMarket(s)
    if(s.orderQueue.length!==2||s.orderQueue[0].lotId!==manual.lotId||s.orderQueue[1].lotId!==next.lotId)
      throw Error('Duplicate or lost follow-up after reload')
  `)
})

test('automatic quotes allow the stock, packing and pickup time for both side lots',()=>{
  model(workshop+`
    const saved=serialize(s)
    // The last two pairs can meet the earlier deadline because packing frees the line before dispatch.
    for(const [qty,nextQty,due,extended] of [[4,36,2,5],[18,60,4,10],[24,24,2,6],[24,36,3,7],[4,24,2,3],[24,24,3,4]]) {
      s=deserialize(saved)
      start(qty)
      s.stock[1]=qty+nextQty
      storeSupply(s,'join',nextQty)
      s.autoOrder=true
      const offer=s.contracts[1]
      Object.assign(offer,{qty:nextQty,price:8,due})
      const first=line().lotId
      const quote=automaticLineQuote(s,line())
      if(!followUpDue(s,line())||quote.issue!=='Liefertermin gefährdet') throw Error('Impossible quote accepted')
      handleMarket(s)
      if(s.orderQueue.some(o=>o.routeLine===1)) throw Error('Promised an impossible pickup')
      if(qty===24) {
        const trial=deserialize(serialize(s))
        while(trial.time<59) {
          // Hold the original quote through the next market refresh and the first pickup.
          Object.assign(trial.contracts[1],offer)
          tick(trial,step/secondsPerDay,true)
          if(trial.orderQueue.some(o=>o.routeLine===1)||trial.lines[0].remaining&&trial.lines[0].lotId!==first)
            throw Error('A packing burst hid the next lot’s first stock trip')
        }
      }
      offer.due=extended
      handleMarket(s)
      const next=s.orderQueue.find(o=>o.routeLine===1)
      if(!next||line().lotId!==first) throw Error('Rejected a feasible successor with more time')
      s.autoOrder=false
      reload()
      while(s.time<(offer.due+2)*MONTH&&!s.settlements.rows.some(r=>r.lotId===next.lotId)) tick(s,step/secondsPerDay,true)
      const paid=s.settlements.rows.find(r=>r.lotId===next.lotId)
      if(!paid||paid.penalty) throw Error('The promised successor missed its deadline')
    }
  `)
})

test('the early sales window on a side line keeps existing reservations and checks terms and purchasing',()=>{
  const results=model(workshop+`
    start(4)
    s.autoOrder=true
    const saved=serialize(s),checks=[]
    for(const mode of ['manual sales','manual purchase','no funds','loss','late','manual lot','paid truck']) {
      s=deserialize(saved)
      const offer=s.contracts[1]
      Object.assign(offer,{qty:60,price:8,due:20})
      if(mode==='manual sales') s.autoOrder=false
      if(mode==='manual purchase') s.autoBuy=s.network.buyParts=false
      if(mode==='no funds') s.money=0
      if(mode==='loss') offer.price=.10
      if(mode==='late') offer.due=s.month
      if(mode==='manual lot') sign(1,12,1)
      if(mode==='paid truck') {
        s.purchase={...s.purchase,product:1,vendor:0,qty:60,parts:[{type:'join',qty:60}],arrives:s.time+8}
      }
      const before=s.purchase
      handleMarket(s)
      const queued=s.orderQueue.filter(o=>o.routeLine===1)
      if(mode==='manual lot') checks.push(queued.length===1&&queued[0].qty===12&&queued[0].source==='manual')
      else if(mode==='paid truck') checks.push(queued.length===1&&queued[0].qty===60&&s.purchase===before)
      else checks.push(!queued.length&&s.purchase===before)
    }
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('a short side order needs no pace sample to pre-order, but a quote alone spends nothing',()=>{
  const results=model(workshop+`
    start(4)
    const before=s.money
    handleMarket(s)
    const checks=[!s.purchase,s.money===before]
    sign(1,60)
    const plan=orderOutlook(s).get(s.orderQueue[1])
    checks.push(plan.track===1,plan.start===null,rows().every(r=>r.orderBy===null))
    reload()
    handleMarket(s)
    checks.push(s.purchase?.qty===60,pendingPart(s,'join')===60)
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('the side reservation obeys the buying switch, reserve, quota and pull limit',()=>{
  const results=model(workshop+`
    start(4)
    sign(1,60,1)
    const saved=serialize(s),checks=[]
    for(const mode of ['manual','reserve','sold out','quota','pull','paid']) {
      s=deserialize(saved)
      if(mode==='manual') s.autoBuy=false
      if(mode==='reserve') {
        s.accounts=[{month:s.month+1,amount:84}]
        s.money=buyingReserve(s)
      }
      if(mode==='sold out') s.available[1]=0
      if(mode==='quota') s.available[1]=8
      if(mode==='pull') {
        s.network.upgrades.push(jitTech)
        s.productionMode='jit'
      }
      if(mode==='paid') s.stock[1]+=60
      const before=s.money,raw=purchaseLot(s,1,60)
      handleMarket(s)
      if(mode==='quota') checks.push(s.purchase?.qty===8,pendingPart(s,'join')===8)
      else if(mode==='pull') checks.push(raw<60,s.purchase?.qty===raw,pendingPart(s,'join')===raw)
      else if(mode==='paid') checks.push(s.purchase?.qty===0,pendingPart(s,'join')>0,s.money===before)
      else checks.push(!s.purchase,s.money===before)
    }
    checks
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('a later main reservation cannot claim the next side lot’s sheets, frames or prepaid delivery',()=>{
  const rows=model(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.talks=s.autoBuy=s.autoOrder=false
    s.money=8000
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
    while(s.remodel&&s.time<30) tick(s,.1,false)
    for(const routeLine of [1,0,0,1]) selectOrder(s,{...marketLot(s,1),qty:24,routeLine})
    for(const o of s.objects) if(o.type==='join'||o.type==='stamp') o.stopped=true
    const active=stockForecast(s,1).needed
    const results=[]
    for(const extra of [0,36,48]) for(const truck of [0,12]) {
      s.stock[1]=active+extra
      s.network.supplied={join:s.stock[1]-(s.network.parts.join||0)}
      s.purchase=truck?{product:1,vendor:0,qty:truck,parts:[{type:'join',qty:truck}],arrives:s.time+9}:null
      const needs=purchaseNeeds(s).find(r=>r.stock.id===1)
      const frames=componentDemand(s,1).find(r=>r.type==='join')
      const rows=materialSchedule(s,orderOutlook(s))
      const raw=rows.find(r=>!r.part&&r.stock.id===1)
      const expected=Math.max(0,48-extra-truck)
      results.push([needs?.missing||0,frames.needed,raw.demand.missing,raw.reorder.missing,expected,72-extra-truck])
    }
    results
  `)
  for(const [steel,frames,overview,reorder,expected,all] of rows) {
    assert.deepEqual([steel,frames,reorder,overview],[expected,expected,expected,all])
  }
})

// Rolls can arrive after a driver has already picked up paper for the current batch.
const books=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.skills.push(25,26)
  s.money=8000
  s.job=s.purchase=null
  s.lastReceipt=0
  s.autoBuy=s.autoOrder=s.talks=false
  hireLineCrew(s)
  const until=check=>{
    for(let i=0;i<1000&&!check();i++) tick(s,.1,false)
    if(!check()) throw Error('stalled on day '+s.time)
  }
  if(!orderRemodel(s,parallelPlan(s,26).plan)) throw Error('commission')
  until(()=>!s.remodel)
  s.stock[26]=12
  s.available[26]=100
  storeSupply(s,'stamp',24)
  const sign=()=>selectOrder(s,{...marketLot(s,26),qty:12,routeLine:1})
  sign()
  until(()=>inputLoad(s,1,'blank')?.carrying===12)
  sign()
  const missing=()=>purchaseNeeds(s)[0]?.missing||0
  const forecast=()=>orderOutlook(s).get(s.orderQueue[0]).buy
`

test('paper left on a line covers its next books after local rolls or kits replace the first lot',()=>{
  const results=model(books+`
    const saved=serialize(s),results=[]
    for(const kit of [false,true]) for(const reload of [false,true]) {
      s=deserialize(saved)
      if(kit) s.components={25:12}
      else s.network.parts.pulp=12
      s.autoBuy=true
      const row=[missing(),forecast()]
      until(()=>lineRawNeed(s.lines[0])===3)
      if(reload) s=deserialize(serialize(s))
      row.push(inputLoad(s,1,'blank').qty,inputLoad(s,1,'pulp').qty,missing(),forecast(),purchaseBudget(s).committed)
      until(()=>s.deliveries===2)
      results.push([...row,s.stock[26],s.month,s.money])
    }
    results
  `)
  // Both lots ship before the third payroll and energy charge.
  for(const row of results) assert.deepEqual([...row],[0,0,12,3,0,0,2.4,0,2,8018.72])
})

test('only unused paper rolls over, and the next books can claim it only once',()=>{
  const result=model(books+`
    s.network.parts.pulp=6
    sign()
    s=deserialize(serialize(s))
    const [next,later]=s.orderQueue
    ;[missing(),forecast(),purchaseBudget(s,next).plan.buy,orderOutlook(s).get(later).buy]
  `)
  assert.deepEqual([...result],[6,6,6,12])
})

test('moving the next books to a different line does not release reserved paper',()=>{
  const result=model(books+`
    s.network.parts.pulp=12
    if(!orderRemodel(s,finishPlan(s,26).plan)) throw Error('commission')
    until(()=>!s.remodel)
    const before=missing()
    if(!assignOrderLine(s,s.orderQueue[0],0)) throw Error('assignment')
    s=deserialize(serialize(s))
    ;[before,inputLoad(s,1,'blank').qty,missing(),forecast()]
  `)
  assert.deepEqual([...result],[0,12,12,12])
})

test('fixed routes split direct inputs and survive a reload during the delivery',()=>{
  model(workshop+`
    const id=line().id
    const steel=s.workers.find(w=>w.serial===2)
    const parts=s.workers.find(w=>w!==steel&&shiftTrade(w)==='Transport')
    const scope=(...paths)=>({lines:[id],paths:{[id]:paths}})
    if(!assignScope(s,steel,scope('input:blank'))||!assignScope(s,parts,scope('input:join','output')))
      throw Error('route assignment')
    start(24)
    s.network.parts.join=24
    const carried=new Set()
    let restored=false,shipped=false
    for(let i=0;i<18000&&!shipped;i++) {
      tick(s,step/secondsPerDay,false)
      for(const slot of ['blank','join']) {
        const bin=inputLoad(s,id,slot)
        if(!bin?.carrying||bin.parked) continue
        if(bin.worker!==(slot==='blank'?steel:parts).serial) throw Error('wrong driver for '+slot)
        carried.add(slot)
      }
      if(!restored&&inputLoad(s,id,'join')?.carrying) {
        reload()
        const actual=s.workers.find(w=>w.serial===parts.serial)
        if(!actual.assignment.paths[id].includes('output')||inputLoad(s,id,'join').worker!==parts.serial)
          throw Error('lost route or load')
        restored=true
      }
      shipped=s.settlements.rows.some(r=>r.product===1&&r.qty===24)
    }
    if(!restored||!shipped||carried.size!==2) throw Error(JSON.stringify({restored,shipped,carried:[...carried],time:s.time,
      line:[line().state,line().remaining,line().parts,line().packed,line().crew],loads:s.partLoads,
      workers:s.workers.filter(w=>shiftTrade(w)==='Transport').map(w=>[w.serial,w.assignment,w.pendingScope,w.agent?.task])}))
  `)
})

test('all paths cover a newly built shop while a fixed list retains its original machine',()=>{
  const results=model(workshop+`
    const id=line().id
    const w=s.workers.find(w=>w.serial===2)
    const install=()=>installBuilding(s,remedySite(s,'stamp','',[8,7]).cells[0])
    const first=install()
    const keys=transportPaths(s,line()).map(p=>p.key)
    if(!assignScope(s,w,{lines:[id],paths:{[id]:keys}})) throw Error('fixed route set')
    const second=install()
    const exists=transportPaths(s,line()).some(p=>p.key==='shop:'+second.assetId)
    reload()
    const driver=s.workers.find(a=>a.serial===w.serial)
    const eligible=(worker,shop)=>coversPartRoute(s,worker,-cell(shop.x,shop.y),line(),'blank',shop.assetId)
    const fixed=[eligible(driver,first),eligible(driver,second)]
    if(!assignScope(s,driver,{lines:[id],paths:{[id]:null}})) throw Error('all routes')
    reload()
    const all=s.workers.find(a=>a.serial===w.serial)
    const valid=validScope(s,{lines:[id],paths:{[id]:['shop:'+(s.assetSerial+1)]}})
    ;[exists,...fixed,...[first,second].map(shop=>eligible(all,shop)),all.assignment.paths[id],valid]
  `)
  assert.deepEqual([...results],[true,true,false,true,true,null,false])
})

test('a fixed shop route supplies stock before its side line has an order',()=>{
  model(workshop+`
    const id=line().id
    const shop=installBuilding(s,remedySite(s,'stamp','',[8,7]).cells[0])
    const driver=s.workers.find(w=>w.serial===2)
    for(const w of s.workers.filter(w=>shiftTrade(w)==='Transport'&&w!==driver))
      assignScope(s,w,{lines:[0],paths:{0:['output']}})
    if(!assignScope(s,driver,{lines:[id],paths:{[id]:['shop:'+shop.assetId]}})) throw Error('driver assignment')
    s.stock[1]=100
    s.applicants.push({...candidate(s),job:'Fertigung'})
    if(!hire(s,s.applicants.length-1)) throw Error('shop operator')
    const m=mapOf(s)
    roster(s,m)
    planParts(s,m)
    if(line().remaining||m.partJobs.get(driver.serial)?.route.asset!==shop.assetId)
      throw Error('no assigned stock run')
  `)
})

test('the route lists warehouse stock and only a usable local pickup source',()=>{
  const results=model(workshop+`
    const welder=installBuilding(s,remedySite(s,'join','',[10,7]).cells[0])
    const input=()=>transportPaths(s,line()).find(p=>p.key==='input:join')
    const working=input()
    welder.stopped=true
    const empty=input()
    welder.output=2
    const stocked=input()
    ;[working.from,working.source,empty.from,empty.source,stocked.from,stocked.source]
  `)
  assert.deepEqual([...results],['Lager','Schweißerei','Lager',undefined,'Lager','Schweißerei'])
})
