const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('starter shops can make the first shipment, earn the bonus and fund a related invention',()=>{
  const checks=model(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      const {qty,buyer,next}=startingIndustries[id]
      const s=deserialize(serialize(startShift(null,id)))
      if(s.foundingProduct!==id||s.product!==id||s.skills[0]!==id||s.money!==200||s.ledger.length) throw Error('Start '+id)
      if(s.purchase.product!==id||s.feeder.product!==id||s.purchase.qty!==qty||
        s.job.product!==id||s.job.qty!==qty||s.job.name!==customers[buyer]) throw Error('Auftrag '+id)
      if(s.workers.length!==9+toolChains[id].length||s.objects.some(o=>buildingIssue(s,o,o))) throw Error('Halle '+id)
      if(id&&s.news[0].ticker.includes('Keksfabrik')) throw Error('Zeitung '+id)

      // The guide's second door should pay for itself before Christmas at the actual game speed.
      buildDoor(s,6)
      s.autoOrder=false
      for(let i=0;i<60*2*MONTH*secondsPerDay&&s.network.holiday==='offen';i++) tick(s,step/secondsPerDay)
      if(s.network.holiday!=='geliefert'||!s.ledger.some(a=>a.amount===32&&a.reason.includes(customers[buyer]))) throw Error('Prämie '+id)
      for(let i=0;i<60*8*MONTH&&(!s.deliveries||s.accounts.length);i++) tick(s)
      if(s.lost||s.totalSales!==qty||s.accounts.length||s.lastBill.income!==qty*products[id].price) throw Error('Zahlung '+id)
      if(s.objects.some(o=>o.health===100)) throw Error('Vorfertigung '+id)
      learn(s,productTech(next))
      if(s.research?.id!==productTech(next)) throw Error('Forschung '+id)
      return s.objects.map(o=>o.type).join('+')
    })
  `)
  assert.deepEqual([...checks],['','stamp+join','saw','loom'])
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
      if(fresh.presses.some(p=>p.operation)||fresh.presses[0].name!=='Bodenpresse') throw Error('Umrüsten '+id)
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
      if(s.money!==200||s.ledger.length||s.assetValue!==value||s.remodel||s.nextWork) throw Error('Kosten '+layout.name)
      const copy=deserialize(serialize(s))
      return deliveryPoint(copy).join(',')
    }).join(' '))
  `)
  assert.deepEqual([...results],['7,6 7,6 7,6 7,6','6,5 6,5 6,5 6,5','6,6 6,6 6,6 6,6'])
})
