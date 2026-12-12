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
