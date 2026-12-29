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
    legacyPickup(s)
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
      legacyPickup(s)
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
    legacyPickup(s)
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

test('side-line parts and raw sheets use an eligible driver or fall back to the operator',()=>{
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
      const expected=mode==='excluded'?l.crew[0]:driver.serial
      let arrived=false,raw=false
      for(let i=0;i<1200&&!(arrived&&raw);i++) {
        tick(s,.1,false)
        const blank=inputLoad(s,l.id,'blank')
        if(blank?.carrying) {
          if(blank.worker!==expected) throw Error('Wrong blank pickup '+mode)
          raw=true
        }
        const bin=inputLoad(s,l.id,'join')
        if(bin?.carrying) {
          if(bin.worker!==expected) throw Error('Misrouted '+mode)
          arrived=cartLine(s.workers.find(w=>w.serial===bin.worker))===l.id
        }
      }
      return arrived&&raw
    })
  `)
  assert.deepEqual([...results],[true,true,true,true])
})

test('packing keeps its cart on each busy line before another handler can collect blanks',()=>{
  const rows=model(`
    const s=startShift(null,0,112350)
    legacyPickup(s)
    s.money=8000
    s.stock[0]=48
    s.talks=false
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,0).plan)) throw Error('Second line')
    selectOrder(s,{...marketLot(s,0),routeLine:1,qty:24})
    for(let i=0;i<5000&&!s.lines[0].remaining;i++) tick(s,step/secondsPerDay,true)
    const l=s.lines[0],m=mapOf(s)
    ;[[6,6],[0,6],[6,0]].map(([main,side])=>{
      for(const p of activeStations(s)) p.buffer=p.made=main
      l.parts=side
      planParts(s,m)
      return [...m.partJobs.keys()]
    })
  `)
  assert.deepEqual(Array.from(rows,r=>[...r]),[[],[2],[11]])
})

test('two side carts reserve steel and frames once through a sick note or plant transfer and reload',()=>{
  const rows=model(`
    ;['transfer','sick'].map(mode=>{
      let s=startShift(null,0,112350)
      arrangeWorkshop(s,0)
      s.money=8000
      s.skills.push(1)
      s.talks=s.network.buyParts=s.autoOrder=s.autoBuy=false
      s.smoking='Verbot'
      s.stock[1]=s.network.parts.join=36
      hireLineCrew(s)
      s.applicants.push({...s.workers.at(-1),serial:s.serial++})
      if(!hire(s,0)||!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('Second line')
      for(const w of lineDrivers(s,1)) assignScope(s,w,{lines:[w.serial===2?0:1]})
      selectOrder(s,{...marketLot(s,1),routeLine:1,qty:36})
      const advance=()=>tick(s,step/secondsPerDay,true)
      const blanks=()=>inputLoad(s,1,'blank')

      // Interrupt a real trip while both drivers hold distinct loads.
      for(let i=0;i<6000;i++) {
        advance()
        if(blanks()?.carrying&&inputLoad(s,1,'join')?.carrying) break
      }
      const raw=blanks(),frames=inputLoad(s,1,'join')
      if(raw.carrying!==12||frames.carrying!==12||raw.worker===frames.worker) throw Error('Missing parallel trips')
      const serial=raw.worker,driver=s.workers.find(w=>w.serial===serial)
      if(mode==='sick') {
        const spot=[driver.agent.x,driver.agent.y]
        driver.sick=3
        s.revision++
        advance()
        if(raw.worker!=null||raw.parked?.join()!==spot.join()) throw Error('Missing parked load')
      } else {
        plantAt(s,1).owned=true
        if(!assignScope(s,driver,null,1)||driver.plantId||driver.pendingPlant!==1) throw Error('Premature transfer')
      }
      s=deserialize(serialize(s))
      const l=s.lines[0],handler=s.workers.find(w=>w.serial===serial)
      let recovered=false
      for(let i=0;i<24000&&l.done<36;i++) {
        advance()
        const b=blanks()
        if(s.stock[1]!==lineRawNeed(l)||s.stock[1]!==s.network.parts.join||
          freeStock(s,0,1)+(b?.qty||0)!==s.stock[1]) throw Error('Wrong inventory')
        for(const w of s.workers) {
          if(driverLoad(s,w)&&partTrip(s,w)) throw Error('Double load')
          if(w.agent?.partSlot==='blank'&&(w.serial===l.crew[0]||w.serial===2||w.plantId)) throw Error('Wrong driver')
        }
        if(b?.worker!=null&&b.worker!==serial) recovered=true
        if(mode==='transfer'&&handler.plantId===1&&(handler.agent||handler.onDuty)) throw Error('Working at two sites')
      }
      return [l.done,s.stock[1],s.delivered>0,recovered,handler.plantId===1]
    })
  `)
  assert.deepEqual(Array.from(rows,r=>[...r]),[[36,0,true,true,true],[36,0,true,true,false]])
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

// Six units are on the cart. Stop the saw so that every remaining input can be accounted for.
const busyCart=`
  function timber(layout=0,raw=24,qty=0) {
    const s=startShift(null,9,112350)
    arrangeWorkshop(s,layout)
    s.talks=s.network.buyParts=s.autoOrder=false
    s.smoking='Verbot'
    s.purchase=null
    s.lastReceipt=0
    s.stock[9]=s.job.qty-6
    s.feeder.qty=raw
    const saw=s.objects[0]
    saw.stopped=true
    s.network.parts.saw=12+qty
    saw.output=12
    if(qty) s.partLoads=[{to:0,type:'saw',qty}]
    for(const p of s.presses) p.made=6
    s.cart.load=6
    return s
  }
  const advance=s=>tick(s,step/secondsPerDay,true)
  const bin=s=>inputLoad(s,0,'saw')
`

test('only time saved at the constraint counts, with the return leg and refill budgeted once',()=>{
  const results=model(`
    [usefulCover(3,6,0,8,1,3,1),usefulCover(3.001,6,0,8,1,3,1),
      usefulCover(1,5,5,8,1,3,1),usefulCover(3,3,0,8,1,3,1),
      usefulCover(3,5,4,8,1,3,1),usefulCover(3,Infinity,0,8,1,3,1)]
  `)
  assert.deepEqual([...results],[true,false,false,false,true,false])
})

test('raw consumption pauses for missing inputs and resumes at full stroke speed once delivered',()=>{
  const days=model(busyCart+`
    const s=timber()
    roster(s,mapOf(s))
    const call={route:{wanted:50},team:[employee(s,2)]}
    const budget=(ready,helper)=>coverStockDays(s,call,8,ready,0,1,helper)
    ;[budget(0,3),budget(2,3),budget(4,3),budget(8,12)]
  `)
  assert.deepEqual([...days],[11,9,8,8])
})

test('a refill request may wait on the short route, never an accepted pickup or an east gate detour',()=>{
  const tasks=model(busyCart+`
    const tasks=[]
    for(const mode of ['near','far','accepted']) {
      const s=timber(mode==='far'?1:0,mode==='accepted'?14:24)
      advance(s)
      s.feeder.qty=14
      if(warehouseGoal(s)[3]!=='fetch') throw Error('Expected a refill request')
      for(let i=0;i<60;i++) advance(s)
      tasks.push(employee(s,5).agent.activity)
      for(let i=0;i<2400;i++) {
        advance(s)
        if(s.presses[0].state==='Wartet auf Lager'&&!s.feeder.qty) throw Error('Late refill')
      }
      if(s.presses[0].made<=6||s.feeder.qty<=2) throw Error('Missing work or refill')
    }
    tasks
  `)
  assert.deepEqual([...tasks],['getParts','fetch','fetch'])
})

test('the warehouse starts sooner on the long route and keeps its pickup after reload',()=>{
  const result=model(`
    const rows=[]
    for(const layout of [0,1]) {
      let s=startShift(null,0,112350)
      arrangeWorkshop(s,layout)
      sharedBreaks(s,false)
      s.smoking='Verbot'
      s.autoBuy=s.autoOrder=s.talks=false
      s.lastReceipt=0
      s.purchase=null
      s.stock[0]=80
      s.feeder.qty=16
      s.job.qty=84
      for(const p of s.presses) p.speed=1.6
      const initial=warehouseGoal(s)[3]
      let beenToShelf=false,stocked=false
      for(let i=0;i<1200;i++) {
        tick(s)
        if(i===90) s=deserialize(serialize(s))
        if(s.restock) beenToShelf=true
        if(beenToShelf&&!s.restock&&s.feeder.qty>16) {stocked=true;break}
      }
      rows.push([initial,stocked])
    }
    rows
  `)
  assert.deepEqual(structuredClone(result),[['work',true],['fetch',true]])
})

test('when the only driver leaves for training, the storekeeper finishes the raw pickup before covering',()=>{
  const runs=model(`
    ;[false,true].map(reload=>{
      let s=startShift(null,9,112350)
      arrangeWorkshop(s,1)
      s.talks=false
      s.smoking='Verbot'
      const dt=step/secondsPerDay
      while(s.time<MONTH&&employee(s,5)?.agent?.activity!=='fetch') tick(s,dt)
      if(s.time>=MONTH||s.restock) throw Error('Expected the walk to the east stockroom')
      const driver=employee(s,2)
      train(s,driver)
      if(!driver.training) throw Error('Driver did not leave')
      if(reload) s=deserialize(serialize(s))

      // The storekeeper still has to collect parts after completing the round trip for blanks.
      const remaining=s.feeder.qty,initial=s.presses[0].made
      let refill,covered=false
      for(let i=0;i<MONTH/dt;i++) {
        tick(s,dt)
        if(s.feeder.qty>remaining) refill??=s.time
        if(!refill&&employee(s,5).agent.partTo===0) throw Error('Interrupted raw pickup')
        if(inputLoad(s,0,'saw')?.worker===5) covered=true
        if(!s.feeder.qty&&s.presses[0].state==='Wartet auf Lager') throw Error('Late raw supply')
      }
      if(!refill||!covered||s.presses[0].made<=initial+remaining) throw Error('Incomplete fallback')
      return [refill,s.presses[0].made]
    })
  `)
  assert.deepEqual([...runs[0]],[...runs[1]])
})

test('a confirmed empty return for packing and a batch already finishing both delay the sole handler',()=>{
  const tasks=model(busyCart+`
    const tasks=[]
    for(const mode of ['return','idle','finishing']) {
      const s=timber(),[a,b]=s.presses
      s.cart.x=7
      s.cart.y=6
      if(mode==='finishing') {
        // Two finished boards and two already in the second operation form the next batch during sorting.
        a.buffer=b.buffer=2
        a.made=8
        s.stock[9]-=2
        s.cart.load=4
      } else {
        s.cart.load=0
        s.cart.x=6.75
        s.cart.next=[6,6]
        if(mode==='return') b.buffer=6
        else s.waiting=6
      }
      for(let i=0;i<40;i++) advance(s)
      tasks.push(employee(s,5).agent.activity)
      if(mode==='return'&&(!s.cart.next||s.cart.load)) throw Error('Expected empty moving trolley')
      let owner,second=false
      for(let i=0;i<1700;i++) {
        advance(s)
        owner??=bin(s)?.worker
        if(s.cart.load&&s.cart.x<6) second=true
      }
      tasks.push(owner)
      if(mode!=='idle'&&!second) throw Error('Projected pickup did not take place')
    }
    tasks
  `)
  assert.deepEqual([...tasks],['getParts',5,'work',2,'getParts',5])
})

test('work queued at a full second station waits for the cart before requesting extra parts',()=>{
  model(busyCart+`
    const s=timber(),[a,b]=s.presses
    const full=bufferLimit(s,'cart')
    b.buffer=full
    a.buffer=1
    b.made+=full
    a.made=b.made+1
    s.stock[9]-=full+1
    const made=a.made
    let cleared=false,helped=false
    for(let i=0;i<2400&&a.made===made;i++) {
      advance(s)
      if(b.buffer<full) cleared=true
      if(!cleared&&employee(s,5).agent.partTo!=null) throw Error('More inputs behind a full output')
      if(bin(s)?.worker===5) helped=true
    }
    if(!cleared||!helped||a.made<=made) throw Error('No relief after the cart collected the batch')
  `)
})

test('finite output space and handover of the signed lot bound the next raw duty',()=>{
  const result=model(busyCart+`
    const s=timber(),[a,b]=s.presses
    roster(s,mapOf(s))
    s.travel=1
    s.cart.load=4
    a.buffer=b.buffer=2
    const call={route:{wanted:40},team:[employee(s,2)]}
    const budget=()=>coverStockDays(s,call,16,4,0,2,1)
    const one=budget()
    call.team.push({post:-1})
    const two=budget()
    call.team.pop()
    call.route.wanted=16
    s.orderQueue=[{...s.job}]
    ;[one>10,two,budget()]
  `)
  assert.deepEqual([...result],[true,8,21.6])
})

test('one continuous warehouse trip supplies the stopped press exactly once across reload and shift changes',()=>{
  const result=model(busyCart+`
    const counts=[]
    for(const change of ['none','before','after']) {
      let s=timber(),started=false,picked=false,away=false,recovered=false
      for(let i=0;i<3600;i++) {
        advance(s)
        const b=bin(s),w=s.workers[5]
        if(s.presses[0].made+s.network.parts.saw!==18||s.stock[9]+s.presses[0].made!==s.job.qty||
          freeParts(s,'saw')!==s.objects[0].output) throw Error('Input balance changed')
        if(s.workers.filter(w=>w.agent?.partTo===0).length>1) throw Error('Two trips for one bin')
        if(b?.worker===2) recovered=true
        const getting=w.agent?.activity==='getParts'&&!started
        const carrying=b?.worker===5&&!picked
        if(!getting&&!carrying) continue
        if(getting) {
          if(!s.cart.load||b||s.objects[0].output!==12) throw Error('Premature reservation')
          started=true
        }
        if(carrying) {
          if(b.carrying!==12||readyQty(b)||s.objects[0].output) throw Error('Pickup')
          picked=true
        }

        // Simulate leaving the roster on either side of the pickup. Only a physical load can be parked.
        if(change===(getting?'before':'after')) {
          w.training=2
          s.revision++
          advance(s)
          away=true
          if(getting?bin(s):!bin(s)?.parked||bin(s).worker!=null) throw Error('Shift handover')
        }
        s=deserialize(serialize(s))
      }
      counts.push(started,picked,away,recovered,s.presses[0].made)
    }
    counts
  `)
  assert.deepEqual([...result],[true,true,false,false,18,true,false,true,true,18,true,true,true,true,18])
})

test('a blocked shelf, a planned hold, a small pull buffer or stock lasting until handover do not need cover',()=>{
  model(busyCart+`
    for(const mode of ['blocked','hold','small','enough','fetch','supply','full']) {
      const s=timber(0,mode==='small'?6:24,mode==='enough'?4:0)
      if(mode==='blocked') {
        for(const [x,y] of workSpots(mapOf(s),s.objects[0],new Set())) s.objects.push(footprint('wall',x,y,0))
        s.revision++
      }
      if(mode==='small'||mode==='hold') {
        s.productionMode='rope'
        s.paceStation=mode==='hold'?'pack':'feed'
        s.reserveSize='small'
        if(mode==='hold') s.waiting=5
      }
      if(mode==='enough') {
        s.presses[0].speed=.4
        s.cart.load=1
        ;[s.cart.x,s.cart.y]=deliveryPoint(s)
      }
      if(mode==='full') s.presses[0].buffer=bufferLimit(s,'cart')
      if(mode==='fetch'||mode==='supply') s.feeder.qty=8
      for(let i=0;i<(mode==='supply'?480:50);i++) {
        advance(s)
        if(employee(s,5).agent.partTo!=null) throw Error(mode+' interrupted')
      }
      if(mode==='blocked'&&partWait(s,0,'saw')!=='Wartet auf freien Weg') throw Error('Reachable shelf')
      if(mode==='small'&&(feederTarget(s)!==6||warehouseGoal(s)[3]==='fetch')) throw Error('Not a small buffer')
      if(mode==='hold'&&!holdRelease(s)) throw Error('No hold')
      if(mode==='enough'&&(!s.cart.load||!readyQty(bin(s)))) throw Error('No remaining buffer')
      if(['fetch','supply'].includes(mode)&&employee(s,5).agent.activity!==mode) throw Error('Lost refill')
    }
  `)
})

test('a blocked return to storage matters only if this or the next signed lot needs a refill',()=>{
  const tasks=model(busyCart+`
    const tasks=[]
    for(const mode of ['last','follow','refill']) {
      const s=timber()
      if(mode!=='refill') s.job.qty=24
      if(mode==='follow') s.orderQueue=[{...s.job}]
      mapOf(s).costs[cell(...stockPoint(s))]=0
      for(let i=0;i<60;i++) advance(s)
      tasks.push(employee(s,5).agent.activity)
    }
    tasks
  `)
  assert.deepEqual([...tasks],['getParts','work','work'])
})

test('collecting a full upstream shelf only frees production capacity at the consuming stroke',()=>{
  const stages=model(busyCart+`
    const s=timber(),saw=s.objects[0],limit=partsTarget(s,'saw')
    saw.stopped=false
    saw.output=s.network.parts.saw=limit
    let aboard=false,full=false
    for(let i=0;i<1800&&s.presses[0].made===6;i++) {
      advance(s)
      if(bin(s)?.worker===5) aboard=saw.output===limit-12&&s.network.parts.saw===limit
      if(readyQty(bin(s))&&saw.status==='Fach voll') full=true
    }
    ;[aboard,full,s.presses[0].made,s.network.parts.saw===limit-1]
  `)
  assert.deepEqual([...stages],[true,true,7,true])
})

test('the first of two loaded drivers can beat depletion even when the regular driver cannot',()=>{
  const decisions=model(busyCart+`
    const decisions=[]
    for(const qty of [1,6]) {
      const s=timber(0,24,4)
      s.presses[0].speed=.5
      Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
      if(!hire(s,0)) throw Error('Hire')
      advance(s)

      // The second cart is already at packing. Its load determines whether it can return in time.
      const w=s.workers.at(-1),m=mapOf(s)
      w.lineId=0
      w.station=2
      moveLoad(s.cart,w,qty)
      w.handoff=.7
      for(const p of s.presses) p.made+=qty
      s.stock[9]-=qty
      ;[w.agent.x,w.agent.y]=deliveryPoint(s)
      for(let i=0;i<2;i++) {
        planParts(s,m)
        decisions.push(m.partJobs.has(s.posts[5]))
        m.handlers.reverse()
      }
    }
    decisions
  `)
  assert.deepEqual([...decisions],[false,false,true,true])
})

test('on the east gate detour unrestricted help trades a parts delay for a longer raw shortage',()=>{
  const days=model(busyCart+`
    const rows=[]
    for(const rule of [storekeeperCover,()=>true]) {
      const s=timber(1,4,4)
      legacyPickup(s)
      storekeeperCover=rule
      s.operators=[true,true]
      let raw=0,parts=0
      for(let i=0;i<3600;i++) {
        advance(s)
        const state=s.presses[0].state
        if(state==='Wartet auf Lager') raw++
        if(state.startsWith('Teile ')||state==='Wartet auf Teilewagen') parts++
      }
      rows.push(raw/120,parts/120)
    }
    rows
  `)
  const [raw,parts,otherRaw,otherParts]=days
  assert.equal(raw,0)
  assert.ok(otherRaw>10&&otherParts<parts&&raw+parts<otherRaw+otherParts)
})
