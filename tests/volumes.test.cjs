const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('delivered units displace estimated imports, but invoices and inventory do not',()=>{
  const results=model(`
    const s=startShift()
    const potential=marketShare(s,0).total
    s.job.qty=12
    s.delivered=12
    const before=marketShare(s,0).own
    dispatch(s)
    const after=marketShare(s,0)
    book(s,30,'Rechnung','sale')
    const copy=deserialize(serialize(s))
    ;[before,after.own,after.total===potential,after.percent===1200/potential,marketShare(copy,0).own]
  `)
  assert.deepEqual([...results],[0,12,true,true,12])
})

test('sales from controlled plants and components are credited once and expire after twelve months',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,4)
    s.money=10000
    const old=marketShare(s,9).local
    tradeShares(s,p,51)
    p.finished=4
    sellFinished(s,p)
    s.components={9:7}
    sellComponents(s,9)
    const first=marketShare(s,9)
    for(let i=1;i<=12;i++) {s.month=i;updateVolumes(s)}
    const now=marketShare(deserialize(serialize(s)),9)
    ;[first.local===old,first.main,first.branches,first.own,now.local,now.own,s.volumes.length]
  `)
  assert.deepEqual([...result],[true,7,4,11,0,0,12])
})

test('the market includes early producers and opens future products on research or release',()=>{
  const flags=model(`
    const s=startShift(),car=12,phone=55
    const early=research[car][1]>year(s)&&!s.skills.includes(car)&&marketShare(s,car).local>0
    const flags=[early,marketListed(s,car),marketListed(s,phone)]
    s.skills.push(phone)
    flags.push(marketListed(s,phone))
    s.skills.pop()
    s.month=releaseMonth(research[phone][1],1)
    flags.push(marketListed(s,phone))
    flags
  `)
  assert.deepEqual([...flags],[true,true,false,true,true])
})

test('browsing a full market uses the offer costs once and changes no orders, cash or stock',()=>{
  const flags=model(`
    const s=automatedShift()
    const before=JSON.stringify(s)
    const quotes=products.map((p,id)=>marketQuote(s,id))
    const valid=quotes.every(({job,profit,margin,estimate:e},id)=>{
      const costs=e.materials+e.labour+e.energy+e.upkeep+e.transport
      const balance=Math.round(job.price*job.qty)-e.plan.penalty-costs
      return job===s.contracts[id]&&Math.abs(profit*job.qty-balance)<1e-8&&
        margin===Math.round(100*profit/job.price)
    })
    ;[valid,quotes.some(q=>q.estimate.plan.penalty>0),JSON.stringify(s)===before]
  `)
  assert.deepEqual([...flags],[true,true,true])
})
