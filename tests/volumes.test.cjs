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
