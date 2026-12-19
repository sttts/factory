const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a toolbox takes a stamped shell to welding and the resulting frame to the shared press feeder',()=>{
  const results=model(`
    const s=startShift(null,1)
    s.talks=s.network.buyParts=s.autoOrder=false
    let pickup=false,delivered=false,trip
    for(let i=0;i<5000;i++) {
      tick(s)
      const shells=s.partLoads?.find(b=>b.type==='stamp')
      if(shells?.carrying) pickup=true
      if(readyQty(shells)) delivered=true
      const frames=inputLoad(s,0,'join')
      if(frames?.carrying&&employee(s,5).agent.frac>0) {
        trip=frames
        break
      }
      if(s.presses.some(p=>p.made)) throw Error('Worked before receiving a frame')
    }
    const before=[pickup,delivered,trip.worker,employee(s,5).agent.cargo,readyQty(trip),trip.carrying>0]
    sellParts(s,'join')
    if(s.network.parts.join!==trip.qty||freeParts(s,'join')) throw Error('Sold a moving frame')
    const copy=deserialize(serialize(s))
    for(let i=0;i<60*20;i++){tick(s);tick(copy)}
    ;[...before,s.presses.every(p=>p.made>0),s.ledger.every(e=>!e.reason.startsWith('Zulieferteile')),
      serialize(copy),serialize(s)]
  `)
  assert.deepEqual(JSON.parse(results.pop()),JSON.parse(results.pop()))
  assert.deepEqual([...results],[true,true,5,'trolley',0,true,true,true])
})

test('a sealed welding machine cannot supply the presses, even with automatic purchasing enabled',()=>{
  const results=model(`
    const s=startShift(null,1)
    s.talks=false
    const shop=s.objects[1]
    shop.stopped=true
    shop.output=s.network.parts.join=12
    const walls=[[3,2],[4,2],[2,1]].map(([x,y])=>footprint('wall',x,y,0))
    s.objects.push(...walls)
    s.revision++
    for(let i=0;i<1800;i++) tick(s)
    const checks=[employee(s,5).agent.activity,s.presses[0].made,shop.output,s.network.parts.join]
    s.objects.splice(s.objects.indexOf(walls[0]),1)
    s.revision++
    for(let i=0;i<1800&&!s.presses[0].made;i++) tick(s)
    ;[...checks,shop.output<12,s.presses[0].made>0]
  `)
  assert.deepEqual([...results],['blockedParts',0,12,12,true,true])
})

test('every configured upstream shop supplies the receiver through a physical handover',()=>{
  const results=model(`
    const pairs=Object.entries(departments).filter(([,d])=>d[5])
    for(const [type,info] of pairs) {
      const s=startShift(null,1)
      s.talks=false
      s.job=s.purchase=null
      s.autoOrder=false
      const input=info[5]
      const source={...footprint(input,1,1,0),health:100,stopped:true,output:4}
      const sink={...footprint(type,3,1,0),health:100}
      s.objects=[source,sink]
      s.network.parts[input]=4
      s.revision++
      let transported=false
      for(let i=0;i<3000&&!sink.output;i++) {
        tick(s)
        if(inputLoad(s,-cell(3,1),input)?.carrying) transported=true
      }
      if(!transported||sink.output!==1||s.network.parts[input]!==3) throw Error(input+' -> '+type)
    }
    pairs.length
  `)
  assert.ok(results>=10)
})

test('reserved components cannot be sold or counted twice and an auxiliary line fetches its own blanks',()=>{
  const results=model(`
    const s=startShift()
    s.money=8000
    s.talks=s.autoOrder=false
    s.job=s.purchase=null
    s.skills.push(10)
    s.components={9:9}
    s.stock[10]=48
    for(let i=0;i<3;i++)hire(s,0)
    addBuilding(s,footprint(finishType(10),8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    if(!commission(s,installedFinish(s,10))) throw Error('Missing auxiliary furniture bench')
    const l=s.lines[0]
    if(l.product!==10) throw Error('Wrong auxiliary tooling')
    selectOrder(s,{...marketLot(s,10),routeLine:l.id})
    let blanks=false,kit=false
    for(let i=0;i<6000&&!l.done;i++) {
      tick(s)
      const raw=inputLoad(s,l.id,'blank')
      if(raw?.carrying) blanks=freeStock(s,0,10)===s.stock[10]-raw.qty
      const wood=inputLoad(s,l.id,'plane')
      if(wood?.carrying) {
        sellComponents(s,9)
        kit=wood.type===null&&s.components[9]===wood.qty&&freeKits(s,9)===0
      }
    }
    const copy=deserialize(serialize(s))
    ;[blanks,kit,l.done>0,copy.components[9]<9,copy.stock[10]<48]
  `)
  assert.deepEqual([...results],[true,true,true,true,true])
})

test('old inventories still load, but invalid or duplicated part reservations do not',()=>{
  const results=model(`
    const s=startShift(null,1)
    delete s.partLoads
    s.network.parts.join=6
    const legacy=deserialize(serialize(s))
    advanceStaff(legacy,step)
    if(legacy.objects[1].output!==6||freeParts(legacy,'join')!==6) throw Error('Legacy stock mismatch')
    const b={to:0,type:'join',qty:5,worker:5,carrying:5}
    ;[[b,b],[{...b,qty:7}],[{...b,carrying:-1}],[{...b,to:18}],[{...b,type:'stamp'}]].map(loads=>{
      legacy.partLoads=loads
      try{deserialize(serialize(legacy));return false}catch(e){return e.message==='Dateiformat'}
    })
  `)
  assert.deepEqual([...results],[true,true,true,true,true])
})

test('every recipe waits for all its local inputs, including a stored kit instead of a loose part',()=>{
  const results=model(`
    let deliveries=0,kits=0
    for(const [id,types] of partLists.entries()) {
      if(!types.length) continue
      const s=startShift()
      s.talks=s.network.buyParts=s.autoOrder=false
      s.smoking='Verbot'
      s.water.dock=true
      s.product=id
      s.job={...s.contracts[id],qty:1}
      s.feeder={product:id,qty:1}
      s.stock[id]=1
      s.components={}
      for(const type of types) {
        const source=componentFor(id,type)
        if(source===null) s.network.parts[type]=1
        else s.components[source]=1
      }
      const seen=new Set()
      for(let i=0;i<2000;i++) {
        s.time+=.1
        advanceStaff(s,.1)
        for(const b of s.partLoads||[]) if(b.carrying) seen.add(b.slot||b.type)
        if(processReady(s,s.presses[0],true,id,0)) break
      }
      for(const type of types) {
        const b=inputLoad(s,0,type)
        if(!seen.has(type)||readyQty(b)!==1) throw Error(products[id].name+' · '+type)
        if(b.type===null) kits++
        deliveries++
      }
      if(!processReady(s,s.presses[0],true,id,0)) throw Error('Blocked at '+id)
      consumeParts(s,id,s.presses[0],0)
      if(s.partLoads.length||Object.values(s.components).some(Boolean)||Object.values(s.network.parts).some(Boolean)) throw Error('Unconsumed stock at '+id)
    }
    ;[deliveries===partLists.flat().length,kits===ingredients.flat().length]
  `)
  assert.deepEqual([...results],[true,true])
})

test('a trade with a neighbouring factory only sells unallocated kits, even when pickup happens during the visit',()=>{
  const results=model(`
    const s=startShift()
    s.skills.push(9,10)
    s.components={9:12}
    s.product=10
    s.job={...s.contracts[10],qty:12}
    beginVisit(s,5,'buy')
    advanceVisits(s,30)
    const first=visitTerms(s)
    s.partLoads=[{to:0,type:null,slot:'plane',product:9,qty:8,worker:5,carrying:8}]
    const agreed=signVisit(s,0)
    ;[first.qty,agreed,s.totalSales,s.components[9],freeKits(s,9),inputLoad(s,0,'plane').carrying]
  `)
  assert.deepEqual([...results],[12,true,4,8,0,8])
})
