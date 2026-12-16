'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Freeze the original workshop as a control. The full-size registered layouts have their own browser run.
test('a second passage and staggered breaks keep their real trade-offs at Christmas',()=>{
  const results=model(`
    const rows=[]
    for(const action of ['wait','door','stagger']) {
      const s=startShift()
      for(let i=0;i<121*60;i++) {
        if(i===22*60) {
          if(action==='door') buildDoor(s,6)
          if(action==='stagger') sharedBreaks(s,false)
        }
        tick(s,step/secondsPerDay)
      }
      const {product,pallet,relief,premium,missed}=s.achievements
      const seconds=e=>Math.round(motionSeconds(e.time)*100)/100
      rows.push([seconds(product),seconds(pallet),seconds(premium||missed),s.delivered,s.money,s.mood,
        s.network.reputation,relief?.action||null,!!(relief?.after>relief?.before),premium?.amount||0])
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(results),[
    [46.38,70.43,120.02,12,257.58,78,40,null,false,0],
    [27.32,63.1,104.72,28,264.43,78,45,'door',true,32],
    [27.32,51.77,96.58,24,289.43,74,45,'stagger',true,32],
  ])
})

test('handover keeps one first bill and only a matching payment creates a receipt',()=>{
  const results=model(`
    let s=startShift({companyName:"O'Neil & Co.",directorName:'Julia'})
    const events=[]
    onAchievement=(state,e)=>events.push(e.key)
    const buyer=s.job.name
    s.delivered=24
    holidayDelivery(s)
    s.delivered=s.job.qty
    dispatch(s)
    const {amount,name,month}=s.accounts[0]
    receiptForInvoice(s,{...s.accounts[0],name:'Anderer Kunde'})
    const before=[s.money,!!s.achievements.receipt]
    s=deserialize(serialize(s))
    holidayDelivery(s)
    while(s.month<month) {s.time+=MONTH;monthEnd(s)}
    s=deserialize(serialize(s))
    const {invoice,receipt}=s.achievements
    const copy=structuredClone(s)
    copy.trial=true
    noteAchievement(copy,'door')
    JSON.stringify([events,before,name===buyer,invoice.companyName,invoice.amount,receipt.month,
      receipt.amount===amount,receipt.customer===buyer,s.network.reputation])
  `)
  assert.deepEqual(JSON.parse(results),[['premium','lead','invoice','profit','receipt','reserve'],[329,false],true,"O'Neil & Co.",360,1,true,true,47])
})
