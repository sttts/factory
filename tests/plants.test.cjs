const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('each of the six finished-goods factories can be purchased and runs on a finite supply',()=>{
  const results=model(`
    const s=startShift()
    s.money=100000
    const results=[]
    for(let id=4;id<=9;id++) {
      const p=plantAt(s,id),site=sites[id]
      if(site.product!==id+5||!partLists[site.product].length) throw Error(site.name)
      const before=s.money
      bidForPlant(s,id,p.ask)
      answerOffer(s,p)
      if(!p.owned||s.money!==before-site.base) throw Error('purchase')
      p.sourceLocal=p.wholesale=false
      p.stock[site.material]=1
      const water=s.water.current.volume
      for(let i=0;i<1801;i++) runWorkshop(s,p,site,step)
      if(p.finished!==1||p.produced!==1||p.stock[site.material]||p.started||s.water.current.volume<=water) throw Error('balance '+id)
      const cash=s.money
      sellFinished(s,p)
      sellFinished(s,p)
      if(p.finished||p.sold!==1||s.money!==Math.round((cash+s.prices[site.product])*100)/100) throw Error('sale '+id)
      results.push(site.product)
    }
    ;results
  `)
  assert.deepEqual([...results],[9,10,11,12,13,14])
})

test('the furniture shop can use timber hauled from the sawmill with no local purchase',()=>{
  const values=model(`
    const s=startShift(),mill=plantAt(s,4),chairs=plantAt(s,5)
    s.money=50000
    mill.owned=chairs.owned=true
    mill.wholesale=chairs.wholesale=chairs.sourceLocal=false
    chairs.stock.fill(0)
    for(let i=0;i<60*8;i++) {s.time+=step;advanceNetwork(s,step)}
    const made=mill.finished
    if(!dispatchTrip(s,4,5,10,0)) throw Error('no timber')
    const onRoad=inbound(s,5,10)
    const atMill=mill.finished
    mill.open=false
    const copy=deserialize(serialize(s))
    for(let i=0;i<60*19;i++)for(const g of [s,copy]){g.time+=step;advanceNetwork(g,step)}
    ;[made,onRoad,atMill,chairs.finished,chairs.stock[10],s.network.mileage,serialize(s)===serialize(copy)]
  `)
  assert.deepEqual([...values],[6,6,0,6,0,1,true])
})

test('a scheduled delivery reserves timber before monthly automatic sales',()=>{
  const values=model(`
    const s=startShift(),mill=plantAt(s,4),chairs=plantAt(s,5)
    mill.owned=chairs.owned=true
    chairs.stock.fill(0)
    mill.finished=10
    s.money=2000
    s.network.routes.push({from:4,to:5,material:10,type:0})
    s.month++
    advanceNetwork(s,step)
    ;[inbound(s,5,10),mill.sold,mill.finished]
  `)
  assert.deepEqual([...values],[6,4,0])
})

test('shutdown pauses the unit in progress and a cash shortage cannot consume raw material',()=>{
  const values=model(`
    const s=startShift(),p=plantAt(s,8),site=sites[8]
    p.owned=true
    s.money=0
    runWorkshop(s,p,site,step)
    if(p.stock[13]!==3||p.started) throw Error('unpaid work')
    s.money=1000
    runWorkshop(s,p,site,2)
    const paid=s.money
    p.open=false
    runWorkshop(s,p,site,10)
    const halfway=p.work
    p.open=true
    runWorkshop(s,p,site,8)
    ;[halfway,p.stock[13],p.finished,s.money===paid]
  `)
  assert.deepEqual([...values],[.2,2,1,true])
})

test('local purchasing respects availability and full warehouses, and shipyard ownership unlocks the dock',()=>{
  const values=model(`
    const s=startShift(),p=plantAt(s,9),site=sites[9]
    p.owned=true
    p.stock.fill(0)
    s.money=500
    s.available[14]=0
    runWorkshop(s,p,site,step)
    if(p.started) throw Error('shortage')
    p.finished=90
    s.available[14]=2
    runWorkshop(s,p,site,step)
    if(p.started) throw Error('full')
    p.finished=0
    runWorkshop(s,p,site,10)
    ;[p.finished,s.available[14],hasDock(s)]
  `)
  assert.deepEqual([...values],[1,1,true])
})
