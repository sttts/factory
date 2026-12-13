const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('booked results separate purchases from operations even when the journal has rolled over',()=>{
  const results=model(`
    const s=startShift(),p=plantAt(s,1)
    s.money=100000
    tradeShares(s,p,51)
    const share=s.siteBooks[0].sites[0].cash
    book(s,500,'Kredit erhalten','loan')
    enlargePlant(s,p)
    for(let i=0;i<140;i++) book(s,.10,'Verkauf','sale',plantPoint(1),1)
    const copy=deserialize(serialize(s))
    const {sites:totals}=copy.siteBooks[0]
    for(let i=0;i<3;i++) {
      copy.month++
      book(copy,-1,'Löhne')
    }
    const fail=()=>{
      try {deserialize(serialize(copy));return false}
      catch {return true}
    }
    copy.siteBooks[0].sites[0].cash='bad'
    ;[totals[0].cash===share,totals[1].profit,totals[1].cash,copy.siteBooks.length,fail()]
  `)
  assert.deepEqual([...results],[true,1400,1400-48000,2,true])
})

test('real supply links and unit-weighted shares can be compared without changing the game',()=>{
  const results=model(`
    const s=startShift()
    s.money=100000
    tradeShares(s,plantAt(s,4),51)
    s.volumes=[{month:0,main:{9:30,10:5},branches:{9:5},local:{9:65,10:95},outside:{}}]
    const before=serialize(s)
    const a=groupSupply(s,plantAt(s,1)),b=groupSupply(s,plantAt(s,5))
    const wood=sectorReport(s,'wood')
    ;[a.from,a.to,a.material,b.from,b.to,b.material,wood.share,before===serialize(s)]
  `)
  assert.deepEqual([...results],[1,0,0,4,5,10,20,true])
})
