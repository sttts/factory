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
