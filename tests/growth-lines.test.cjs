'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['growth-lines'])

// Both real packers must keep the same production timestamps across pickup, invoicing and payment.
test('a late bank transfer never lengthens the measured overlap, even after a reload at the gate',()=>{
  const results=run(`
    let s=startShift(undefined,0,112350)
    s.money=8000
    s.autoOrder=s.talks=false
    s.skills.push(9)
    s.stock[9]=s.stock[0]=200
    hireLineCrew(s)
    addBuilding(s,footprint('finish-wood',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    if(!commission(s,s.objects[0])) throw Error('missing second line')
    // Slow payments keep both invoices open while the shared forklift works through both lots.
    s.job.qty=30
    s.job.price=12
    s.crisis=6
    s.autoBuy=true
    const observed=new Map()
    let joined=false,gate=false,invoice=false
    for(let i=0;i<16000&&!paidPair(s);i++) {
      if(!s.lines[0].remaining&&!s.orderQueue.some(o=>o.routeLine===1)&&!s.freight?.length)
        selectOrder(s,{...automaticOrder(s,9),qty:28,price:12,routeLine:1})
      tick(s)
      for(const lot of [s.job,...s.lines]) {
        const p=lot?.duoPack
        if(p) observed.set(p.lotId,[p.started,p.time])
      }
      if(!joined&&s.settlements.links.length) {
        const {phase,rows}=growthPair(s)
        joined=phase==='working'&&growthTimeline(rows).length===2
      }
      if(!gate&&s.freight?.length) {
        gate=!!s.freight[0].run
        s=deserialize(serialize(s))
      }
      if(!invoice&&s.accounts.length===2) {
        invoice=growthPair(s)?.phase==='due'
        s=deserialize(serialize(s))
      }
    }
    s=deserialize(serialize(s))
    const {rows,phase}=growthPair(s)
    const stamps=rows.every(r=>JSON.stringify(r.run)===JSON.stringify(observed.get(r.lotId))&&r.run[1]<=r.shipped&&r.shipped<=r.paid)
    ;[joined,gate,invoice,phase,stamps,rows.every(r=>r.margin>0),rows[0].product!==rows[1].product]
  `)
  assert.deepEqual([...results],[true,true,true,'paid',true,true,true])
})

test('old links keep their proof without invented dates and a lost pair resets to zero',()=>{
  const results=run(`
    let s=startShift()
    s.skills.push(9)
    const press=installBuilding(s,footprint('finish-wood',8,8,0))
    const table=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,table,9)) throw Error('missing second line')
    const a={name:'A',product:0,qty:12,amount:20,mainMargin:10}
    const b={name:'B',line:1,product:9,qty:12,amount:10,lineMargin:-1.55,month:1}
    linkLots(s,ensureLot(s,a),ensureLot(s,b))
    settleCustomer(s,a)
    s.accounts.push(b)
    s=deserialize(serialize(s))
    const pair=growthPair(s)
    const old=[pair.phase,growthTimeline(pair.rows).length,paidDuoProgress(s,true)]
    settleCustomer(s,s.accounts[0])
    s=deserialize(serialize(s))
    const missed=growthPair(s)
    s.product=9
    ;[...old,missed.phase,missed.rows[1].margin,paidDuoProgress(s,true),!!growthPair(s)]
  `)
  assert.deepEqual([...results],['due',0,1,'missed',-155,0,false])
})

test('a run cannot claim time after shipment, before the start of work, or in the future',()=>{
  for(const time of [[2,1],[-1,0],[0,11],[0,4]]) {
    assert.throws(()=>run(`
      const s=startShift()
      s.time=10
      const a={name:'A',product:0,qty:12,amount:20,mainMargin:10,since:3,run:${JSON.stringify(time)}}
      settleCustomer(s,a)
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('both timelines mark precisely the same interval across a month boundary',()=>{
  const results=run(`
    const tracks=growthTimeline([{run:[12,36]},{run:[24,52]}])
    const match='left:30%;width:30%'
    ;[tracks[0].start,tracks[1].end,tracks.every(t=>t.bar.includes(match)),growthTimeline([{run:[1,3]},{run:[4,8]}]).length]
  `)
  assert.deepEqual([...results],[12,52,true,0])
})
