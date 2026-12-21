const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Exercise both the scheduled driver and the original handover during an absence.
for(const [post,role] of [[2,'transport'],[5,'fallback']]) {
  test('a toolbox takes a stamped shell to welding and the resulting frame to the shared press feeder · '+role,()=>{
    const results=model(`
      const s=startShift(null,1)
      if(${post}===5) {s.workers[2].sick=6;s.revision++}
      s.talks=s.network.buyParts=s.autoOrder=false
      let pickup=false,delivered=false,trip
      for(let i=0;i<5000;i++) {
        tick(s)
        const shells=s.partLoads?.find(b=>b.type==='stamp')
        if(shells?.carrying) {
          if(shells.worker!==(${post}===2?2:s.objects[1].operator)) throw Error('Wrong upstream handler')
          pickup=true
        }
        if(readyQty(shells)) delivered=true
        const frames=inputLoad(s,0,'join')
        if(frames?.carrying&&employee(s,${post}).agent.frac>0) {
          trip=frames
          break
        }
        if(s.presses.some(p=>p.made)) throw Error('Worked before receiving a frame')
      }
      const before=[pickup,delivered,trip.worker,employee(s,${post}).agent.cargo,readyQty(trip),trip.carrying>0]
      sellParts(s,'join')
      if(s.network.parts.join!==trip.qty||freeParts(s,'join')) throw Error('Sold a moving frame')
      const copy=deserialize(serialize(s))
      for(let i=0;i<60*20;i++){tick(s);tick(copy)}
      ;[...before,s.presses.every(p=>p.made>0),s.ledger.every(e=>!e.reason.startsWith('Zulieferteile')),
        serialize(copy),serialize(s)]
    `)
    assert.deepEqual(JSON.parse(results.pop()),JSON.parse(results.pop()))
    assert.deepEqual([...results],[true,true,post,'trolley',0,true,true,true])
  })

  test('a sealed welding machine cannot supply the presses, even with automatic purchasing enabled · '+role,()=>{
    const results=model(`
      const s=startShift(null,1)
      if(${post}===5) {s.workers[2].sick=6;s.revision++}
      s.talks=false
      const shop=s.objects[1]
      shop.stopped=true
      shop.output=s.network.parts.join=12
      const walls=[[3,2],[4,2],[2,1]].map(([x,y])=>footprint('wall',x,y,0))
      s.objects.push(...walls)
      s.revision++
      for(let i=0;i<1800;i++) tick(s)
      const checks=[employee(s,${post}).agent.activity,s.presses[0].made,shop.output,s.network.parts.join]
      s.objects.splice(s.objects.indexOf(walls[0]),1)
      s.revision++
      for(let i=0;i<1800&&!s.presses[0].made;i++) tick(s)
      ;[...checks,shop.output<12,s.presses[0].made>0]
    `)
    assert.deepEqual([...results],['blockedParts',0,12,12,true,true])
  })
}

test('a sealed shelf keeps its stock but the driver takes finished goods to packing and reports the obstruction',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    s.talks=s.network.buyParts=s.autoOrder=false
    const shop=s.objects.find(o=>o.type==='join')
    shop.stopped=true
    shop.output=12
    s.network.parts.join=18
    s.partLoads=[{to:0,type:'join',qty:6}]
    s.objects.push(...[[3,2],[4,2],[2,1]].map(([x,y])=>({...footprint('wall',x,y,0),age:0,health:100})))
    s.revision++
    for(let i=0;i<2200;i++) tick(s,.1,false)
    // Four units make a normal pickup. The remaining two await the next batch.
    const result=[s.packed,cartStock(s),s.network.parts.join,stationData(s,s.cart).status]
    s=deserialize(serialize(s))
    s.objects.splice(s.objects.findIndex(o=>o.type==='wall'&&o.x===3&&o.y===2),1)
    s.revision++
    for(let i=0;i<1800&&!s.delivered;i++) tick(s,.1,false)
    ;[...result,s.presses[0].made>6,s.delivered]
  `)
  assert.deepEqual([...results],[4,2,12,'Wartet auf freien Weg',true,6])
})

test('one floater serves the side line while the main pickup is too small or its supply is inaccessible',()=>{
  const results=model(`
    ;[false,true].map(sealed=>{
      let s=startShift(null,1,112350)
      s.money=8000
      s.talks=s.network.buyParts=s.autoOrder=false
      s.skills.push(0)
      s.stock[0]=100
      Object.assign(s.applicants[0],{job:'Fertigung',trait:0})
      if(!hire(s,0)||!orderRemodel(s,parallelPlan(s,0).plan)) throw Error('Second line')

      // Twelve frames leave a short batch at the press. In the other run none can be collected.
      const shop=s.objects.find(o=>o.type==='join')
      shop.stopped=true
      shop.output=s.network.parts.join=12
      if(sealed) for(const [x,y] of [[3,2],[4,2],[2,1]]) {
        s.objects.push({...footprint('wall',x,y,0),age:0,health:100})
      }
      s.revision++
      selectOrder(s,{...marketLot(s,0),routeLine:1,qty:24})
      let carried=false
      for(let i=0;i<11000;i++) {
        tick(s,step/secondsPerDay,true)
        const w=employee(s,2)
        if(w.lineId===1&&driverLoad(s,w)) carried=true
        if(i===5500) s=deserialize(serialize(s))
      }
      return [lineDrivers(s,1).length,carried,s.lines[0].done,cartStock(s),s.objects.find(o=>o.type==='join').output]
    }).flat()
  `)
  assert.deepEqual([...results],[1,true,24,2,0,1,true,24,0,12])
})

test('withdrawing production or packing frees a shared driver before and after pickup, including a shift reload',()=>{
  const results=model(`
    const rows=[]
    for(const trade of ['Verpackung','Fertigung']) for(const loaded of [false,true]) {
      let s=startShift(null,1,112350)
      s.money=8000
      s.talks=s.network.buyParts=s.autoOrder=false
      s.skills.push(0)
      s.stock[0]=100
      Object.assign(s.applicants[0],{job:'Fertigung',trait:0})
      if(!hire(s,0)||!orderRemodel(s,parallelPlan(s,0).plan)) throw Error('Second line')
      s.network.parts.join=24
      selectOrder(s,{...marketLot(s,0),routeLine:1,qty:24})
      const advance=()=>tick(s,step/secondsPerDay,true)
      const cover=scope=>{
        for(const w of s.workers) if(shiftTrade(w)===trade&&!assignScope(s,w,scope)) throw Error('Scope')
      }

      // Withdraw a trade just as the first cart is called or as it leaves the machine.
      for(let i=0;i<13000;i++) {
        advance()
        const l=s.lines[0]
        if(loaded?l.transit===6:l.parts===4&&!l.transit) break
      }
      const a=employee(s,2).agent,spot=loaded&&[a.x,a.y].join()
      const prior=s.delivered
      cover({lines:[0]})
      for(let i=0;i<120;i++) advance()
      s=deserialize(serialize(s))
      const l=s.lines[0]
      if(loaded&&l.parked?.[0]?.spot.join()!==spot) throw Error('Cart left the pickup tile')
      for(let i=0;i<14600&&s.delivered<prior+12;i++) advance()
      if(l.state!=='Personal fehlt'||l.done||l.packed||sideDemand(s,l,2)||employee(s,2).lineId===1) throw Error('Stale call')
      if(loaded?l.parked[0].qty!==6||l.transit!==6:l.parts!==4||l.transit) throw Error('Lost or duplicated goods')
      if(s.delivered<prior+12) throw Error('Main line stalled')

      // Restoring coverage must clear the parked load and finish the same signed lot exactly once.
      cover(null)
      for(let i=0;i<25000&&l.done<24;i++) advance()
      rows.push(l.done,l.parked?.length||0,l.transit)
    }
    rows
  `)
  assert.deepEqual([...results],[24,0,0,24,0,0,24,0,0,24,0,0])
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
        const trip=inputLoad(s,-cell(3,1),input)
        if(trip?.carrying) {
          if(trip.worker!==s.posts[2]) throw Error('The receiving operator left '+type)
          transported=true
        }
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
        for(const b of s.partLoads||[]) if(b.carrying) {
          if(b.worker!==s.posts[2]) throw Error('Wrong handler for product '+id)
          seen.add(b.slot||b.type)
        }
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

test('two handlers run different stages of the same chain concurrently and finish trips before changing product',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    s.talks=s.network.buyParts=s.autoOrder=false
    s.money=8000
    s.skills.push(0)
    Object.assign(s.applicants[0],{job:'Transport',trait:0})
    if(!hire(s,0)) throw Error('Missing second driver')
    const second=s.workers.at(-1)
    if(!assignScope(s,second,{product:1})||!assignScope(s,s.workers[2],{lines:[0]})) throw Error('Assignment')
    const receiver=-cell(s.objects[1].x,s.objects[1].y)
    let pair=false,done=false,packed=false
    for(let i=0;i<3200&&!done;i++) {
      tick(s,.1,false)
      const moving=s.partLoads.filter(b=>b.carrying)
      if(new Set(moving.map(b=>b.worker)).size!==moving.length) throw Error('Two trips on one cart')
      for(const b of moving) {
        const driver=s.workers.find(w=>w.serial===b.worker)
        if(shiftTrade(driver)!=='Transport'||driverLoad(s,driver)||cartLine(driver)!==0) throw Error('Double duty')
      }
      if(!pair&&moving.some(b=>b.to===receiver)&&moving.some(b=>b.to===0)) {
        const w=s.workers.find(w=>w.serial===second.serial)
        if(!assignScope(s,w,{product:0})||!w.pendingScope) throw Error('Cannot interrupt a trip')
        s=deserialize(serialize(s))
        pair=true
      }
      if(pair) {
        const w=s.workers.find(w=>w.serial===second.serial)
        done=w.assignment?.product===0&&!partTrip(s,w)&&s.delivered>=6
      }
      if(s.cart.load) packed=true
    }
    ;[pair,done,packed]
  `)
  assert.deepEqual([...results],[true,true,true])
})

test('an absent handler leaves a reserved batch for another driver, at its actual position',()=>{
  const results=model(`
    let s=startShift(null,9)
    s.talks=s.autoOrder=s.network.buyParts=false
    for(let i=0;i<1200&&!inputLoad(s,0,'saw')?.carrying;i++) tick(s)
    const b=inputLoad(s,0,'saw'),qty=b.carrying
    const w=employee(s,2),spot=[w.agent.x,w.agent.y]
    w.sick=3
    s.revision++
    tick(s)
    const parked=b.parked?.join()===spot.join()
    s=deserialize(serialize(s))
    Object.assign(s.applicants[0],{job:'Transport',trait:0})
    if(!hire(s,0)) throw Error('Missing replacement')
    const other=s.workers.at(-1)
    let recovered=false
    for(let i=0;i<3000&&!s.presses[0].made;i++) {
      tick(s)
      const load=inputLoad(s,0,'saw')
      if(load?.worker===other.serial&&load.carrying===qty) recovered=true
      if((load?.qty||0)+freeParts(s,'saw')!==s.network.parts.saw) throw Error('Incorrect reservation')
    }
    ;[parked,recovered,s.presses[0].made]
  `)
  assert.deepEqual([...results],[true,true,1])
})

test('side-line parts use the eligible driver and raw sheets still belong to the operator',()=>{
  const results=model(`
    ;['floater','line','product','excluded'].map(mode=>{
      const s=startShift(null,0,112350)
      s.talks=s.autoOrder=false
      s.money=8000
      s.skills.push(1)
      s.stock[1]=100
      hireLineCrew(s)
      const driver=s.workers.at(-1)
      if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('Installation')
      const l=s.lines[0]
      assignScope(s,s.workers[2],{lines:[0]})
      if(mode==='line') assignScope(s,driver,{lines:[l.id]})
      if(mode==='product') assignScope(s,driver,{product:1})
      s.network.parts.join=24
      selectOrder(s,{...marketLot(s,1),routeLine:l.id})

      // Assign the handler elsewhere only after acceptance. An uncovered line cannot accept a new lot.
      for(let i=0;i<300&&!l.remaining;i++) tick(s,.1,false)
      if(!l.remaining) throw Error('Order not started')
      if(mode==='excluded') assignScope(s,driver,{product:0})
      let arrived=false,raw=false
      for(let i=0;i<1200&&!(arrived&&raw);i++) {
        tick(s,.1,false)
        const blank=inputLoad(s,l.id,'blank')
        if(blank?.carrying) raw=blank.worker===l.crew[0]
        const bin=inputLoad(s,l.id,'join')
        if(bin?.carrying) {
          if(bin.worker!==(mode==='excluded'?l.crew[0]:driver.serial)) throw Error('Misrouted '+mode)
          arrived=cartLine(s.workers.find(w=>w.serial===bin.worker))===l.id
        }
      }
      return arrived&&raw
    })
  `)
  assert.deepEqual([...results],[true,true,true,true])
})

test('closing the welding shop mid-trip parks the shells, frees the cart and resumes after reload',()=>{
  const results=model(`
    ;['stopped','training'].map(mode=>{
      let s=startShift(null,1,112350)
      s.money=8000
      s.talks=s.network.buyParts=s.autoOrder=false
      const receiver=-cell(s.objects[1].x,s.objects[1].y)
      const shells=()=>inputLoad(s,receiver,'stamp')
      const advance=()=>tick(s,step/secondsPerDay,true)
      for(let i=0;i<9000&&!(shells()?.carrying&&freeParts(s,'join')&&cartStock(s));i++) advance()
      if(!shells()?.carrying||!freeParts(s,'join')||!cartStock(s)) throw Error('Missing competing demands')
      const w=employee(s,2),op=s.objects[1].operator
      const qty=shells().carrying,spot=[w.agent.x,w.agent.y]
      const close=value=>{
        if(mode==='stopped') s.objects[1].stopped=value
        else s.workers.find(w=>w.serial===op).training=value?2:0
        s.revision++
      }
      close(true)
      advance()
      if(shells().worker!=null||shells().parked?.join()!==spot.join()) throw Error('Cart still occupied')
      s=deserialize(serialize(s))
      let packed=false
      for(let i=0;i<3600&&(!packed||freeParts(s,'join'));i++) {
        advance()
        if(s.cart.load) packed=true
        if(s.cart.load&&partTrip(s,employee(s,2))) throw Error('Double load')
      }
      if(!packed||freeParts(s,'join')||shells().carrying!==qty) throw Error('Abandoned stock')
      if(!factoryReport(s).includes(qty+' wartet auf Abholung')) throw Error('Parked load reported as moving')
      close(false)
      for(let i=0;i<3600&&(shells()?.carrying||!s.objects[1].output);i++) advance()
      return !shells()?.carrying&&s.objects[1].output>0
    })
  `,['diagnostic-log'])
  assert.deepEqual([...results],[true,true])
})
