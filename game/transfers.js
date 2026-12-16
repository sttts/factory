'use strict'

// A load is a reserved subset of the existing stock. Zero is the main feeder, positive
// numbers are line IDs and negative cells identify individual consuming machines.
const cartCapacity=12
const refillAt=4

// Old games recorded a single stock per shop type. Restore it to one output shelf
// at the first shift change, even if several machines used to show the same batch.
function restorePartShelves(s,machines) {
  s.partLoads=[]
  const placed=new Set()
  for(const o of machines) {
    if(placed.has(o.type)||!s.network.parts[o.type]) continue
    o.output=s.network.parts[o.type]
    placed.add(o.type)
  }
}
function unassigned(s,type,product,stock) {
  if(s.partLoads) for(const b of s.partLoads) {
    if(b.type===type&&b.product===product) stock-=b.qty
  }
  return stock
}
function freeParts(s,type) {
  return unassigned(s,type,undefined,s.network.parts[type]||0)
}
function freeKits(s,id) {
  if(id==null) return 0
  return unassigned(s,null,id,stores(s,id))
}

// Incoming and staged goods stay in the inventory until the consuming stroke.
function stagedInputs(s,id,type,to) {
  if(to===0&&id!==s.product) return 0
  return inputLoad(s,to,type)?.qty||0
}
function partAvailability(s,id,type,to) {
  return freeParts(s,type)+freeKits(s,componentFor(id,type))+stagedInputs(s,id,type,to)
}
function substitutesOnHand(s,id,to) {
  const slot=rawSlots[id]
  return slot?partAvailability(s,id,slot,to):0
}
function availableInputs(s,id,to=0) {
  const raw=to?freeStock(s,0,id)+stagedInputs(s,id,'blank',to):availableBlanks(s,id)
  return raw+substitutesOnHand(s,id,to)
}
function needsBlank(s,id,to) {
  return !rawSlots[id]||!inputLoad(s,to,rawSlots[id])
}

// Reservations are subsets of the original goods. Releasing a bin never creates another unit.
function releaseInputs(s,to) {
  if(s.partLoads) s.partLoads=s.partLoads.filter(b=>b.to!==to)
  if(to===0) {
    s.feeder={product:s.product,qty:0}
    s.restock=false
  }
}
function partLabel(b) {
  return b.type==='blank'?products[b.product].material:b.type===null?products[b.product].name:departments[b.type][3]
}
function inputLoad(s,to,type) {
  return s.partLoads?.find(b=>b.to===to&&(b.slot||b.type)===type)
}
function readyQty(b) {
  return b?b.qty-(b.carrying||0):0
}
function useLoad(s,b) {
  if(b.type===null) s.components[b.product]--
  else if(b.type!=='blank') s.network.parts[b.type]--
  if(!--b.qty) s.partLoads.splice(s.partLoads.indexOf(b),1)
}

// The warehouse and the two primary presses share one feed point. A moved press has its own access.
function feederPoint(s) {
  if(s.finishRun) {
    const unit=installedFinish(s,s.product)
    const point=unit&&finishSpots(s,unit)[2]
    if(point) return point
  }
  if(finishingLine(s)) return activeStations(s)[0].access||stations[5]
  return activeStations(s).find(p=>p.access)?.access||stations[5]
}

// Choose a walkable face of a producing machine. Stock from a sold shop
// remains accessible at the warehouse.
function collectionPoint(s,m,type,available,drop,agent) {
  const dist=flow(m,cell(...drop))
  let best,score=Infinity
  const consider=(point,qty,machine)=>{
    const at=cell(...point)
    if(!qty||!m.costs[at]||dist[at]===65535) return
    const weight=dist[at]+Math.abs(point[0]-agent.x)+Math.abs(point[1]-agent.y)+(dist[at]===0?100:0)
    if(weight<score) {
      best={point,qty,machine}
      score=weight
    }
  }

  // Blanks, kits and parts without a dedicated shelf all come from the warehouse.
  if(type!==null&&type!=='blank') {
    for(const o of s.objects) if(o.type===type&&o.output) {
      available-=o.output
      if(!(o.buildUntil>s.time)) for(const p of workSpots(m,o,new Set())) consider(p,o.output,o)
    }
  }
  if(available>0&&!(stockArea(s).buildUntil>s.time)) consider(stockPoint(s),available)
  return best
}

// The receiving operator collects a small batch. The storekeeper supplies both
// main presses. Stock is claimed only when a worker physically reaches it.
function partsRun(s,w,m) {
  const a=w.agent
  if(!a||s.incident||s.strike) return
  let to,drop,product,wanted,types
  if(w.post===5&&s.job&&s.product) {
    to=0
    product=s.product
    drop=feederPoint(s)
    wanted=s.job.qty-Math.max(...activeStations(s).map(p=>p.made))
    types=partLists[product]
  } else if(w.station===0&&w.lineId) {
    const l=s.lines.find(line=>line.id===w.lineId)

    // Finish the clamped part before leaving the station to replenish the next batch.
    if(!l?.remaining||l.formed||!l.points[0]||l.buildUntil>s.time) return
    to=l.id
    product=l.product
    drop=l.points[0]
    wanted=lineRawNeed(l)
    types=['blank',...partLists[product]]
  } else if(w.department) {
    const {type,spot,receiver}=w.department
    const input=departments[type][5]
    if(!input) return
    to=receiver
    drop=spot
    wanted=partsTarget(s,type)-(s.network.parts[type]||0)
    types=[input]
  } else return

  const here=([x,y])=>a.x===x&&a.y===y&&!a.dx&&!a.dy
  const goal=([x,y],task,action,cargo)=>({x,y,task,action,cargo,face:a.face})
  const deliver=b=>{
    b.worker=w.serial
    return goal(drop,partLabel(b)+' × '+b.carrying+' · '+loadDestination(s,to),'moveParts','trolley')
  }
  const moving=s.partLoads?.find(b=>b.to===to&&b.worker!=null)
  if(moving) {
    if(!m.costs[cell(...drop)]||flow(m,cell(...drop))[cell(a.x,a.y)]===65535) {
      return goal([a.x,a.y],'Wartet auf freien Weg · '+partLabel(moving),'blockedParts','trolley')
    }
    if(!here(drop)) return deliver(moving)
    delete moving.worker
    delete moving.carrying
    return
  }
  if(wanted<=0||w.breakEnd>s.time||to===0&&(s.meeting||s.restock)) return
  const substitutes=to<0?0:substitutesOnHand(s,product,to)
  if(!to&&!s.feeder.qty&&!substitutes&&availableBlanks(s,product)) return
  for(const slot of types) {
    const bin=inputLoad(s,to,slot)
    const need=slot==='blank'?wanted-substitutes:wanted
    if(need<=0||bin&&(to<0||bin.qty>=need||bin.qty>refillAt)) continue
    const kit=product!=null&&slot!=='blank'?componentFor(product,slot):null
    const kits=freeKits(s,kit)
    const type=kits?null:slot
    const available=kits||(slot==='blank'?freeStock(s,0,product):freeParts(s,slot))
    if(!available||bin&&bin.type!==type) continue
    const id=kits?kit:slot==='blank'?product:undefined
    const pickup=collectionPoint(s,m,type,available,drop,a)
    const b=bin||{to,type,product:id,qty:0}
    if(type===null) b.slot=slot
    if(!pickup||flow(m,cell(...pickup.point))[cell(a.x,a.y)]===65535) {
      return goal([a.x,a.y],'Wartet auf freien Weg · '+partLabel(b),'blockedParts')
    }
    if(!here(pickup.point)) return goal(pickup.point,'Teile abholen · '+partLabel(b),'getParts')
    b.carrying=Math.min(need-b.qty,cartCapacity,pickup.qty)
    b.qty+=b.carrying
    if(pickup.machine) pickup.machine.output-=b.carrying
    if(!bin) s.partLoads.push(b)
    return deliver(b)
  }
}

function loadDestination(s,to) {
  if(!to) return finishingLine(s)?activeStations(s)[0].name:'Pressen'
  if(to>0) return 'Linie '+to
  const o=s.objects.find(o=>-cell(o.x,o.y)===to&&departments[o.type])
  return o?departments[o.type][0]:'Vorfertigung'
}

// Old reservations hold a subset of the inventory. Return retired inputs to the warehouse
// without deleting the original stock, charging the player or redirecting it to a new slot.
function restoreMaterialInputs(s,fail) {
  if(!s.partLoads?.length) return
  validateLoads(s,fail,true)
  s.partLoads=s.partLoads.filter(b=>{
    if(b.to<0||b.type==='blank') return true
    const id=b.to?s.lines.find(l=>l.id===b.to).product:s.product
    const slot=b.slot||b.type
    return partLists[id].includes(slot)&&(b.type!==null||componentFor(id,slot)===b.product)
  })
}
function previousComponent(id,type) {
  if(id===38&&type==='rubber') return 19
  if(type==='wire'&&id>=classicCount&&id!==39&&research[21][1]<=research[id][1]&&!legacyRecipeSlots(id).includes('engine')) return 21
  return componentFor(id,type)
}

// Never accept a duplicate consignment or reserve more stock than exists in a save.
function validateLoads(s,fail,legacy=false) {
  if(s.partLoads!==undefined&&!Array.isArray(s.partLoads)) fail()
  const seen=new Set(),moving=new Set()
  for(const b of s.partLoads||[]) {
    if(!b||!Number.isSafeInteger(b.to)||!Number.isInteger(b.qty)||b.qty<1||b.qty>cartCapacity+refillAt) fail()
    const slot=b.slot||b.type
    const key=b.to+':'+slot
    if(seen.has(key)) fail()
    seen.add(key)
    if(b.worker!=null) {
      if(!Number.isSafeInteger(b.worker)||moving.has(b.to)||!Number.isInteger(b.carrying)||b.carrying<1||b.carrying>Math.min(cartCapacity,b.qty)) fail()
      moving.add(b.to)
    } else if(b.carrying!==undefined) fail()
    const product=!b.to?s.product:s.lines.find(l=>l.id===b.to)?.product
    if(b.to<0) {
      const o=s.objects.find(o=>-cell(o.x,o.y)===b.to&&departments[o.type])
      if(!o||departments[o.type][5]!==b.type) fail()
    } else if(product==null||!(slot==='blank'&&b.to>0)&&!(legacy?legacyRecipeSlots(product):partLists[product])?.includes(slot)) fail()
    if(b.type==='blank') {
      if(b.product!==product||!b.to||unassigned(s,'blank',product,s.stock[product])<0) fail()
    } else if(b.type===null) {
      const expected=legacy?previousComponent(product,slot):componentFor(product,slot)
      if(!Number.isInteger(b.product)||expected!==b.product||freeKits(s,b.product)<0) fail()
    } else if(!Object.hasOwn(departments,b.type)||b.product!==undefined||b.slot!==undefined||freeParts(s,b.type)<0) fail()
  }
  const totals={}
  for(const o of s.objects) if(o.output!==undefined) {
    if(!departments[o.type]||!Number.isSafeInteger(o.output)||o.output<0) fail()
    totals[o.type]=(totals[o.type]||0)+o.output
  }
  for(const [type,qty] of Object.entries(totals)) if(qty>freeParts(s,type)) fail()
}
