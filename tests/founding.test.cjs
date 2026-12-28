const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('starter shops can make the first shipment, earn the bonus and fund a related invention',()=>{
  const checks=model(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      const {qty,buyer,next}=startingIndustries[id]
      const s=deserialize(serialize(startShift(null,id)))
      if(s.foundingProduct!==id||s.product!==id||s.skills[0]!==id||s.money!==300||s.ledger.length) throw Error('Start '+id)
      if(s.purchase.product!==id||s.feeder.product!==id||s.purchase.qty!==qty+({0:0,1:1,9:4,16:4})[id]||
        s.job.product!==id||s.job.qty!==qty||s.job.name!==customers[buyer]) throw Error('Auftrag '+id)
      if(s.workers.length!==9+toolChains[id].length||s.objects.some(o=>buildingIssue(s,o,o))) throw Error('Halle '+id)
      if(id&&s.news[0].ticker.includes('Keksfabrik')) throw Error('Zeitung '+id)

      // The guide's second door should pay for itself before Christmas at the actual game speed.
      buildDoor(s,6)
      s.autoOrder=false
      for(let i=0;i<60*2*MONTH*secondsPerDay&&s.network.holiday==='offen';i++) tick(s,step/secondsPerDay)
      if(s.network.holiday!=='geliefert'||!s.ledger.some(a=>a.amount===32&&a.reason.includes(customers[buyer]))) throw Error('Prämie '+id)
      for(let i=0;i<60*8*MONTH&&(!s.deliveries||s.accounts.length);i++) tick(s)
      if(s.lost||s.totalSales!==qty||s.accounts.length||s.lastBill.income!==Math.round(qty*products[id].price)) throw Error('Zahlung '+id)
      if(s.objects.some(o=>o.health===100)) throw Error('Vorfertigung '+id)
      learn(s,productTech(next))
      if(s.research?.id!==productTech(next)) throw Error('Forschung '+id)
      return s.objects.map(o=>o.type).join('+')
    })
  `)
  assert.deepEqual([...checks],['','stamp+join','saw','loom'])
})

test('new toolbox quotes include the higher price while a saved contract pays its signed rate',()=>{
  const result=model(`
    const s=startShift(null,1)
    const rate=s.job.price

    // Load a metal shop that accepted its first order before the price adjustment.
    s.job.price=4
    const copy=deserialize(serialize(s))
    refreshMarket(copy)
    copy.delivered=copy.job.qty
    dispatch(copy)
    copy.time=MONTH
    monthEnd(copy)

    // Compare the July 1954 offer after the introductory price protection has expired.
    copy.month=releaseMonth(1954,7)
    copy.time=copy.month*MONTH+9
    refreshMarket(copy)
    ;[rate,copy.settlements.rows[0].proceeds/100,copy.contracts[1].price]
  `)
  assert.deepEqual([...result],[4.3,336,3.89])
})

test('old saves keep the active order and only known starting industries are valid',()=>{
  const result=model(`
    const s=startShift()
    delete s.foundingProduct
    s.skills.push(1)
    s.job=null
    startJob(s,s.contracts[1])
    const copy=deserialize(serialize(s))
    ;[copy.product,copy.job.product,copy.foundingProduct]
  `)
  assert.deepEqual([...result],[1,1,undefined])
  assert.throws(()=>model('const s=startShift();s.foundingProduct=12;s.skills.push(12);deserialize(serialize(s))'),/Dateiformat/)
})

test('wood, textiles and metal use a serial handover and the trolley only takes finished pieces',()=>{
  const results=model(`
    [1,9,16].map(id=>{
      const s=startShift(null,id)
      const [a,b]=s.presses
      s.operators=[true,true]
      s.stock[id]=s.feeder.qty=8
      s.network.buyParts=true
      for(const type of partLists[id]) storeSupply(s,type,8)
      runPress(s,b,1)
      if(b.phase||b.made||b.state!=='Wartet auf Teile'||stationData(s,b).cause!==a) throw Error('Vorlauf '+id)
      a.phase=.99
      runPress(s,a,.2)
      if(a.buffer!==1||cartStock(s)||s.stock[id]!==7||s.feeder.qty!==7) throw Error('Rohstoff '+id)
      b.phase=.99
      runPress(s,b,.2)
      if(a.buffer||cartStock(s)!==1||s.stock[id]!==7||s.feeder.qty!==7) throw Error('Übergabe '+id)
      const copy=deserialize(serialize(s))
      if(cartStock(copy)!==1||copy.presses[0].buffer||copy.presses[1].made!==1) throw Error('Laden '+id)
      const names=copy.presses.map(p=>p.name)
      const fresh=startShift(null,id)
      fresh.job=null
      startJob(fresh,startShift().job)
      for(const [i,p] of fresh.presses.entries()) {
        if(p.name!==names[i]||p.kind!==s.presses[i].kind||p.operation!==s.presses[i].operation) throw Error('Umbau '+id)
      }
      return names.join(' → ')
    })
  `)
  assert.deepEqual([...results],['Abkantbank → Nietbank','Besäumsäge → Bündelstation','Stoffschau → Wickelmaschine'])
})

test('old sawmills retain shipped pairs, finished pairs and unpaired blanks exactly once',()=>{
  const result=model(`
    const s=startShift(null,9)
    for(const [i,p] of s.presses.entries()) {
      delete p.operation
      p.name=i?'Deckelpresse':'Bodenpresse'
      p.made=i?10:8
      p.buffer=i?4:2
    }
    s.cart.load=6
    const copy=deserialize(serialize(deserialize(serialize(s))))
    ;[copy.presses[0].name,...copy.presses.map(p=>p.made),...copy.presses.map(p=>p.buffer),copy.cart.load]
  `)
  assert.deepEqual([...result],['Besäumsäge',10,8,2,2,6])
})

test('all founding plans have walkable loading and operator positions and the same paid equipment',()=>{
  const results=model(`
    foundingLayouts.map((layout,index)=>Object.keys(startingIndustries).map(Number).map(id=>{
      const s=startShift(null,id)
      const value=s.assetValue
      arrangeWorkshop(s,index)
      const m=mapOf(s),field=flow(m,cell(...home))
      const spots=[...stationPoints(s),...cartStops(s),deliveryPoint(s),officeExit(s),cartonPoint(s)]
      if(spots.some(a=>!m.costs[cell(...a)]||field[cell(...a)]===65535)) throw Error('Zugang '+layout.name+'/'+id)
      if(s.fittings.slice(0,5).some(o=>fittingsIssue(s,o))) throw Error('Einrichtung '+layout.name)
      if(s.presses.some(p=>buildingIssue(s,footprint('press',p.x,p.y,0),p))) throw Error('Maschine '+layout.name)
      if(s.money!==300||s.ledger.length||s.assetValue!==value||s.remodel||s.nextWork) throw Error('Kosten '+layout.name)
      const copy=deserialize(serialize(s))
      const office=copy.fittings[0]
      if(office.y!==hallBack(copy)||office.y!==s.fittings[0].y) throw Error('Rear wall '+layout.name+'/'+id)
      if(!visitTrip(copy,1)) throw Error('Car route '+layout.name+'/'+id)
      return deliveryPoint(copy).join(',')
    }).join(' '))
  `,['sprites/visit'])
  assert.deepEqual([...results],['7,6 7,6 7,6 7,6','7,7 7,7 7,7 7,7','7,6 7,6 7,6 7,6'])
})

test('every new workshop has space for a second working line without buying land',()=>{
  const sizes=model(`
    foundingLayouts.flatMap((layout,i)=>Object.keys(startingIndustries).map(id=>{
      const s=startShift(null,+id)
      arrangeWorkshop(s,i)
      const spaces=[]
      for(let x=1;x<13;x++) for(let y=hallBack(s)+1;y<10;y++) {
        if(!buildingIssue(s,footprint('buffer',x,y,0))) spaces.push([x,y])
      }

      // Finance the machines only. Reserve four walkable handover positions in the extension.
      borrow(s,100,true)
      const pair=[[1,-5,0],[4,-1,0]]
      const quote=projectQuote(s,'press',pair)
      if(!placeOrder(s,'press',pair)) throw Error(layout.name+' '+id+' '+quote.issue)
      const copy=deserialize(serialize(s)),field=flow(mapOf(copy),cell(...home))
      if(copy.money!==foundingCash+100-230||!copy.nextWork||copy.lines.length!==1||copy.objects.filter(o=>o.lineId).length!==2||
          quote.points.some(p=>field[cell(...p)]===65535)) throw Error('Ausbau '+layout.name)
      return spaces.length
    }))
  `)
  assert.ok(Math.min(...sizes)>=100,String(sizes))
})

test('the rear wall, staff capacity and price of the next plot follow the original deed',()=>{
  const checks=model(`
    const old=startShift()
    buyPlot(old,0)
    const legacy=deserialize(serialize(old))
    if(hallTile(legacy,2,-3)||!fixedWall(legacy,2,0)||plotPrice(legacy)!==170||plotIssue(legacy,0)) throw Error('Altbau')

    const s=startShift()
    arrangeWorkshop(s,0)
    if(!fixedWall(s,2,-6)||fixedWall(s,2,0)||!airPassages(s).some(p=>p.x===2&&p.y===-5)) throw Error('Rückwand')
    for(const i of foundingParcels) sellPlot(s,i)
    const before=[s.money,staffLimit(s),plotPrice(s),s.parcels.length]
    buyPlot(s,6)
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'outer',x:2,y:-6})
    if(!orderRemodel(s,plan)) throw Error('Öffnung')
    const copy=deserialize(serialize(s))
    ;[...before,copy.parcelCost[6],plotPrice(copy),fixedWall(copy,2,-6),!!mapOf(copy).costs[cell(2,-6)]]
  `)
  assert.deepEqual([...checks],[300,24,140,3,140,170,false,true])
})

test('the first expansion can hire its crew and pack a product after reloading',()=>{
  const results=model(`
    foundingLayouts.map((layout,index)=>{
      const s=startShift()
      arrangeWorkshop(s,index)
      borrow(s,100,true)
      if(!placeOrder(s,'press',[[1,-5,0],[4,-1,0]])) throw Error('Second line '+layout.name)
      hireLineCrew(s)
      selectOrder(s,{...marketLot(s,0),routeLine:1})
      const copy=deserialize(serialize(s)),line=copy.lines[0]
      for(let i=0;i<60*90&&!line.done&&!copy.lost;i++) tick(copy)
      if(!line.done||line.crew.length!==3||copy.lost) throw Error(layout.name+' '+line.state)
      return line.done
    })
  `)
  assert.deepEqual([...results],[1,1,1])
})

test('receiving follows the frontage and purchased ramps take precedence',()=>{
  const results=model(`
    foundingLayouts.map((layout,i)=>{
      const start=startShift(null,9)
      arrangeWorkshop(start,i)
      const s=deserialize(serialize(start))
      if(s.eastGate&&(!owned(s,14,-10)||!plotIssue(s,8)||plotPrice(s)!==140||staffLimit(s)!==24)) throw Error('Grundbuch')
      const [x,y]=receivingBay(null,s)
      const incoming=receivingPosition(s)
      if(incoming.x!==x||incoming.y===y||!mapOf(s).costs[cell(...receivingGoal(s))]) throw Error(layout.name)
      s.time=s.purchase.arrives
      if(receivingPosition(s).y!==y||!mapOf(s).costs[cell(...stockPoint(s))]) throw Error('Rampe')
      if(s.eastGate&&(!buildingIssue(s,footprint('store',14,-4,0))||!buildingIssue(s,footprint('buffer',12,-3,0)))) throw Error('Zufahrt')
      s.purchase.dock=7
      if(receivingPosition(s).x!==7.9||receivingGoal(s)[0]!==7) throw Error('Eigene Rampe')
      return Math.sign(incoming.y-y)
    })
  `)
  assert.deepEqual([...results],[1,-1,1])
})

test('gate surfaces, markings and the last player-built road tile stop at the pavement',()=>{
  const ends=model(`
    const limits=[]
    tile=(x,y,z,w,d)=>limits.push([x+w,y+d])
    for(const i of [0,1,2]) {
      const s=startShift()
      arrangeWorkshop(s,i)
      receivingApron(s)
      receivingApron(s,true)
      paintPaving(s,footprint('road',7,14,1))
      paintPaving(s,footprint('road',15,11,0))
    }
    ;[Math.max(...limits.map(p=>p[0])),Math.max(...limits.map(p=>p[1]))]
  `,['sprites/site','workshop'])
  assert.deepEqual([...ends],[15,14])
})
