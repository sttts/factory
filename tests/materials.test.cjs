const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a chair consumes and costs one set, whether purchased, prepared or internally made',()=>{
  const results=model(`
    const rows=[]
    for(const mode of ['kit','raw','prepared','both']) {
      const s=startShift()
      s.product=10
      s.job={...s.contracts[10],qty:12}
      s.purchase=null
      s.network.buyParts=false
      s.feeder={product:10,qty:s.stock[10]=['raw','both'].includes(mode)?12:0}
      s.stockPrices={10:4}
      s.kitCosts={9:3}
      s.components={9:['kit','both'].includes(mode)?12:0}
      s.network.parts.plane=mode==='prepared'?12:0
      s.partLoads=mode==='raw'?[]:mode==='prepared'?[{to:0,type:'plane',qty:12}]:
        [{to:0,type:null,slot:'plane',product:9,qty:12}]
      const price=mode==='raw'?4:mode==='prepared'?materialRate('plane'):3
      const plan=orderPlan(s,s.job)
      if(plan.buy||plan.inputs.raw!==(mode==='raw'?12:0)) throw Error('Wrong purchase for '+mode)
      handleMarket(s)
      for(let i=0;i<12;i++) {
        if(!processReady(s,{},true,10,0)) throw Error('Stalled on '+mode)
        consumeInputs(s,10,s.presses[0],0)
        if(Math.abs(s.job.charges.materials-price*(i+1))>1e-8) throw Error('Wrong price for '+mode)
      }
      rows.push([s.stock[10],s.feeder.qty,s.components[9],s.network.parts.plane,s.partLoads.length,!!s.purchase])
    }
    rows
  `)
  const empty=[0,0,0,0,0,false]
  assert.deepEqual(JSON.parse(JSON.stringify(results)),[empty,empty,empty,[12,12,0,0,0,false]])
})

test('all bills consume every independent input once, bypassing only equivalent stock',()=>{
  const ids=model(`
    const bypass=[]
    for(let id=0;id<products.length;id++) {
      const s=startShift()
      s.product=id
      s.job={...s.contracts[id],qty:12}
      s.stock[id]=s.feeder.qty=1
      s.partLoads=partLists[id].map(type=>({type,to:0,qty:s.network.parts[type]=1}))
      consumeInputs(s,id,s.presses[0],0)
      if(s.stock[id]) bypass.push(id)
      if(s.partLoads.length||s.feeder.qty!==s.stock[id]||partLists[id].some(type=>s.network.parts[type])) throw Error('Unbalanced '+id)
    }
    bypass
  `)
  assert.deepEqual([...ids],[10,17,26])
})

test('a moving kit is reserved once, cannot fund a second quote and is released on a change',()=>{
  const results=model(`
    const s=startShift()
    s.product=10
    s.job={...s.contracts[10],qty:12}
    s.components={9:7}
    s.partLoads=[{to:0,type:null,product:9,slot:'plane',qty:5,worker:5,carrying:5}]
    const stock={}
    const first=quoteInputs(s,10,12,stock,0)
    const second=quoteInputs(s,10,12,stock)
    const ready=processReady(s,{},true,10,0)
    const free=freeKits(s,9)
    releaseInputs(s,0)
    ;[first.raw,second.raw,ready,free,freeKits(s,9),s.components[9]]
  `)
  assert.deepEqual([...results],[5,12,false,2,7,7])
})

test('old workshop reservations unbind only retired slots without losing carried goods',()=>{
  const results=model(`
    const s=startShift()
    s.product=24
    s.components={9:6}
    s.network.parts.join=2
    s.partLoads=[{to:0,type:'join',qty:2,worker:5,carrying:2},{to:0,type:null,slot:'plane',product:9,qty:6}]
    const fail=()=>{throw Error('Rejected a legal load')}
    restoreMaterialInputs(s,fail)
    validateLoads(s,fail)
    ;[freeParts(s,'join'),s.network.parts.join,freeKits(s,9),stores(s,9),inputLoad(s,0,'plane').qty]
  `)
  assert.deepEqual([...results],[2,2,0,6,6])
})

test('a sawmill can dispatch twelve chairs after reload with any mix of equivalent timber',()=>{
  const results=model(`
    const rows=[]
    for(const mode of ['kit','raw','prepared','mixed']) {
      let s=startShift(null,9)
      s.autoOrder=s.network.buyParts=s.talks=false
      s.job=s.purchase=null
      s.nextIncident=50
      s.money=10000
      s.skills.push(10)
      const quote=finishPlan(s,10)
      if(!orderRemodel(s,quote.plan)) throw Error(quote.issue)
      s.components={9:mode==='kit'?12:mode==='mixed'?5:0}
      s.network.parts.plane=mode==='prepared'?12:mode==='mixed'?3:0
      s.stock[10]=mode==='raw'?12:mode==='mixed'?4:0
      selectOrder(s,{...s.contracts[10],qty:12})
      let reloaded=false
      for(let i=0;i<60*200&&s.job;i++) {
        tick(s)
        if(!reloaded&&activeStations(s)[0].made>1) {
          s=deserialize(serialize(s))
          reloaded=true
        }
        if(s.purchase?.product===10) throw Error('Duplicated timber purchase '+mode)
      }
      rows.push([reloaded,s.totalSales,s.stock[10],s.components[9],s.network.parts.plane,!!s.job])
    }
    rows
  `)
  for(const row of results) assert.deepEqual([...row],[true,12,0,0,0,false])
})
