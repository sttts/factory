const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a mandate requires control, survives loading and costs exactly one monthly salary until revoked',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7)
    s.money=100000
    tradeShares(s,p,50)
    const refused=!setPlantDirector(s,p,true)&&!setPlantDirector(s,plantAt(s,0),true)
    const tampered=structuredClone(s)
    plantAt(tampered,7).director=true
    let invalid=false
    try { deserialize(serialize(tampered)) } catch { invalid=true }
    tradeShares(s,p,1)
    p.open=false
    const base=forecastCash(s)
    const ok=setPlantDirector(s,p,true)
    const copy=deserialize(serialize(s)),q=plantAt(copy,7)
    const wage=directorSalary(q)
    const forecast=forecastCash(copy).payments-base.payments===wage
    copy.month++
    for(let i=0;i<5;i++) advanceNetwork(copy,step)
    const closed=q.net===-1-wage&&!q.open
    setPlantDirector(copy,q,false)
    copy.month++
    advanceNetwork(copy,step)
    ;[refused,invalid,ok,forecast,closed,copy.ledger.filter(l=>l.reason.includes('Werksleitung')).length,
      !q.director,q.net===-2-wage,!!p.director]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,1,true,true,true])
})

test('director waits for inbound kits, honours machine stops and restarts only for profitable demand',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7),site=sites[7]
    s.money=100000
    tradeShares(s,p,51)
    setPlantDirector(s,p,true)
    p.stock.fill(0)
    const cash=s.money
    const price=s.prices[12]
    s.prices[12]=1
    runWorkshop(s,p,site,1)
    const paused=!p.started&&s.money===cash
    s.prices[12]=price
    s.network.trips.push({from:0,to:p.id,material:12,qty:3})
    runWorkshop(s,p,site,1)
    const waiting=!p.started&&s.money===cash
    s.network.trips=[]
    p.shop.tools[3].paused=true
    runWorkshop(s,p,site,1)
    const stopped=!p.started&&s.money===cash
    p.shop.tools[3].paused=false
    s.demand=.2
    runWorkshop(s,p,site,MONTH)
    const output=p.finished
    closeWorkshop(s,p,site)
    ;[paused,waiting,stopped,output,p.sold,p.finished,s.money>cash]
  `)
  assert.deepEqual([...result],[true,true,true,1,1,0,true])
})

test('supplier prioritizes real scheduled loads, then fills only the missing quantity at headquarters',()=>{
  const result=model(`
    function ship(mode) {
      const s=startShift(),p=plantAt(s,1)
      s.money=50000
      tradeShares(s,p,51)
      setPlantDirector(s,p,true)
      if(mode!=='paid') s.purchase=null
      s.stock[0]=stockForecast(s,0).needed-5
      if(mode==='route') s.network.routes.push({from:1,to:0,type:1,material:0})
      s.month++
      advanceNetwork(s,step)
      return s.network.trips.map(t=>t.qty).join()
    }
    ;['paid','route','missing'].map(ship)
  `)
  assert.deepEqual([...result],['','24','5'])
})
