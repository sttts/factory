const test=require('node:test')
const assert=require('node:assert/strict')
const journey=require('./production-journey.cjs')

function staffed(opening) {
  const s=deserialize(opening)
  const n=Math.max(...toolChains.map(list=>list.length))

  // A posting guarantees one qualified reply next month, even without unsolicited applications.
  const deadline=s.month+n
  while(s.workers.length<9+n) {
    const index=s.applicants.findIndex(w=>w.job==='Fertigung')
    if(index<0) {
      if(s.lost||s.month>=deadline) throw Error('Insufficient recruits')
      advertiseJob(s,'Fertigung')
      tick(s,1,false)
      continue
    }
    if(!hire(s,index)) throw Error('Could not hire an operator')
  }
  return serialize(s)
}

// Staging two real sets through every route catches a missing upstream machine, blocked worker or substitute.
function feedLine(checkpoint) {
  let checks=0
  for(const [id,chain] of toolChains.entries()) {
    if(!chain.length) continue
    const s=deserialize(checkpoint)
    s.autoBuy=!rawSlots[id]
    s.network.buyParts=false
    const plan=newRemodel(s)

    // Keep an aisle between rows and use the next empty bay when the office occupies a slot.
    const cells=[]
    for(let y=hallBack(s)+1;y<10&&cells.length<chain.length;y+=2) {
      for(let x=1;x<13&&cells.length<chain.length;x+=3) {
        const o=footprint(chain[cells.length],x,y,0)
        if(!buildingIssue(s,o)) cells.push(o)
      }
    }
    if(cells.length!==chain.length) throw Error('Missing upstream machine '+id)
    const issue=editRemodel(plan,{kind:'add',cells})
    if(issue||!orderRemodel(s,plan)) throw Error('Machine room '+id+' '+(issue||reviewRemodel(plan).issue))
    for(let i=0;i<600&&s.remodel;i++) advance(s)
    const order=startTarget(s,id)
    const [post]=activeStations(s)
    for(let i=0;i<1400&&post.made<2;i++) {
      // Manually supply the first shop without buying the finished substitute for this slot.
      if(!s.autoBuy&&!s.purchase) for(const {stock,missing} of purchaseNeeds(s)) {
        if(stock.id===id) throw Error('Ordered the finished substitute for '+id)
        if(orderMaterials(s,missing,stock.id)) break
      }
      advance(s)
    }
    const cost=partLists[id].reduce((sum,type)=>sum+materialRate(type),rawSlots[id]?0:s.stockPrices[id])
    const used=Math.max(...activeStations(s).map(o=>o.made))
    if(post.made!==2||!Number.isFinite(cost)||Math.abs(order.charges.materials-used*cost)>.0001) {
      throw Error(JSON.stringify({id,used,state:post.state,stock:s.network.parts,cost,paid:order.charges?.materials}))
    }
    checks+=partLists[id].length
  }
  return checks
}

// Each branch resumes the same genuine batch. On one branch it sells, on the others it feeds a downstream item.
function kitRoutes(opening) {
  let checks=0
  for(const [id,buyers] of downstream.entries()) {
    if(!buyers.length) continue
    const s=deserialize(opening)
    const lot=startTarget(s,id,true)
    for(let i=0;i<1800&&s.job;i++) advance(s)
    const checkpoint=serialize(s)
    if(s.job||s.deliveries!==1||freeKits(s,id)!==12||!lot.internal||Math.abs(kitCost(s,id)*12-lot.charges.materials)>.0001)
      throw Error('Internal lot '+id)
    const balance=s.money
    sellComponents(s,id)
    if(stores(s,id)!==0||Math.abs(s.money-balance-Math.round(s.prices[id]*1200)/100)>.001) throw Error('Sale '+id)
    for(const to of buyers) {
      const t=deserialize(checkpoint)
      const order=startTarget(t,to)
      const slot=partLists[to].find(type=>componentFor(to,type)===id)
      let carried=false
      for(let i=0;i<1400&&stores(t,id);i++) {
        advance(t)
        carried||=!!inputLoad(t,0,slot)?.carrying
      }
      if(!carried||stores(t,id)||activeStations(t)[0].made!==12||order.charges?.materials+.0001<lot.charges.materials) {
        throw Error(JSON.stringify({id,to,slot,carried,left:stores(t,id),state:activeStations(t)[0].state}))
      }
      checks++
    }
  }
  return checks
}

// The trip and the internal order together cover 18 of 24. Delay the external balance until the floor has to wait.
function receiveTimber(opening) {
  let s=deserialize(opening)
  const mill=s.network.plants.find(p=>siteFor(p).product===9)
  if(!tradeShares(s,mill,51)) throw Error('Mill takeover')
  mill.wholesale=false
  const batch=startTarget(s,9,true)
  for(let i=0;i<1600&&(s.job||mill.finished<6);i++) advance(s)
  const held=mill.finished
  if(!dispatchTrip(s,mill.id,0,10,1,6)||held-mill.finished!==6) throw Error('No timber van')
  const cost=s.network.trips[0].cost
  s=deserialize(serialize(s))
  s.autoBuy=false
  const order=startTarget(s,10)
  let consumed=0
  for(let i=0;i<1800&&s.job;i++) {
    advance(s,.125)
    if(i===1000) {
      consumed=activeStations(s)[0].made
      if(consumed!==18||s.stock[10]||stores(s,9)||s.network.trips.length||s.deliveries!==1)
        throw Error('Unexpected delivery '+JSON.stringify({consumed,stock:s.stock[10],kits:stores(s,9),trips:s.network.trips}))
      s.autoBuy=true
    }
  }
  const paid=batch.charges.materials+cost+6*s.stockPrices[10]
  if(s.deliveries!==2||s.delivered!==24||consumed!==18||s.stock[10]||!Number.isFinite(paid)||Math.abs(paid-order.charges.materials)>.0001)
    throw Error('Timber delivery '+JSON.stringify({paid,used:order.charges.materials,consumed,delivered:s.delivered}))
}

// Fill the shelf and reserve the last free kits concurrently on a new side line and the main floor.
function sharedTimber(opening) {
  const s=deserialize(opening)
  startTarget(s,9,true)
  for(let i=0;i<3;i++) companyOrder(s,9)
  if(s.orderQueue.length!==2||batchFits(s,9)) throw Error('Allowed fourth batch')
  for(let i=0;i<1800&&(s.job||s.orderQueue.length);i++) advance(s)
  if(stores(s,9)!==36) throw Error('Missing batches '+stores(s,9))
  const plan=newRemodel(s)
  const cells=[footprint(finishType(10),1,-5,0),footprint('bench',4,-4,0)]
  const issue=editRemodel(plan,{kind:'add',cells})
  if(issue||!orderRemodel(s,plan)) throw Error('Auxiliary '+(issue||reviewRemodel(plan).issue))
  for(let i=0;i<600&&s.remodel;i++) advance(s)
  s.autoBuy=false
  if(!commission(s,installedFinish(s,10))) throw Error('Commission')
  const line=s.lines[0]
  line.nextProduct=10
  const order=startTarget(s,10,false,0)
  selectOrder(s,{...marketLot(s,10),routeLine:line.id})
  const price=kitCost(s,9)
  let both=false
  for(let i=0;i<2000&&stores(s,9);i++) {
    advance(s,.125)
    const reserved=s.partLoads.filter(b=>b.product===9).reduce((n,b)=>n+b.qty,0)
    if(freeKits(s,9)+reserved!==stores(s,9)) throw Error('Reservation '+i)
    both||=!!inputLoad(s,0,'plane')&&!!inputLoad(s,line.id,'plane')
  }
  const charges=order.charges.materials+line.charges.materials
  if(!both||stores(s,9)||Math.abs(charges-36*price)>.0001) throw Error('Timber shared twice '+JSON.stringify({both,charges,price}))
}

test('every internal parts route, all kit buyers, resale, delayed transport and concurrent consumers',()=>{
  const results=journey(staffed,feedLine,kitRoutes,receiveTimber,sharedTimber,`
    const opening=openWorks(0,0,1)
    receiveTimber(opening)
    const recruited=staffed(opening)
    sharedTimber(recruited)
    ;[feedLine(recruited),partLists.flat().length,kitRoutes(opening),ingredients.flat().length]
  `)
  assert.equal(results[0],results[1])
  assert.equal(results[2],results[3])
})
