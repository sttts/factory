'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Two real orders have separate customers, serials, packers and terms.
const workshop=`
  let s=startShift(null,0,112350)
  s.skills.push(1)
  s.money=5000
  s.autoOrder=s.talks=false
  s.network.holiday='verpasst'
  s.stock[0]=s.stock[1]=100
  s.purchase=null
  s.feeder={product:0,qty:24}
  Object.assign(s.job,{qty:60,price:5,due:12})
  hireLineCrew(s)
  const machine=installBuilding(s,footprint('finish-metal',8,8,0))
  const bench=installBuilding(s,footprint('bench',9,5,0))
  if(!commission(s,machine,bench,1)) throw Error('missing second line')
  startSideOrder(s,s.lines[0],{...s.contracts[1],name:'Versandhaus Eil & Weile',qty:48,due:12,price:8})
`

test('handling steps follow the signed quantity, not truck capacity or the number of departures',()=>{
  const cases=model(`
    const steps=(qty,done,product=0)=>{
      const {units,total,complete}=handlingSteps({qty,product},done)
      return [units,total,complete].join('/')
    }
    ;[steps(120,72),steps(60,24,2),steps(24,0),steps(55,53),steps(55,54),steps(55,55),
      steps(120,24),steps(48,20,1),steps(3,2,12),steps(2,1,59)]
  `)
  assert.deepEqual([...cases],['6/20/12','6/10/4','6/4/0','6/10/8','6/10/9','6/10/10',
    '6/20/4','6/8/3','1/3/2','1/2/1'])
})

test('real packers load one shared truck, preserve mixed trips across saves and charge each customer once',()=>{
  const result=model(workshop+`
    const sent=new Map(),paid=new Set()
    let mixed=0,partial=0,staged=false
    for(let i=0;i<6000&&s.settlements.rows.length<2;i++) {
      const prior=s.shipment
      tick(s,.1,false)
      if(!staged&&truckCargo(s,truckAge(s)).items?.length===2&&truckAge(s)>=5) {
        const before=JSON.stringify(loadingList(s))
        s=deserialize(serialize(s))
        staged=JSON.stringify(loadingList(s))===before
      }
      if(prior===s.shipment) continue
      const {items,n}=s.shipment
      if(n>48||n!==items.reduce((sum,o)=>sum+o.now,0)||pickupPosition(s)) throw Error('wrong truck')
      if(n<48&&!items.some(o=>o.done===o.qty)) throw Error('early departure')
      if(items.length>1) mixed++
      for(const row of items) {
        const {lotId,done,now,qty}=row
        if((sent.get(lotId)||0)+now!==done||done>qty) throw Error('lost or repeated units')
        sent.set(lotId,done)
        const billed=s.accounts.filter(a=>a.lotId===lotId)
        if(done===qty) {
          if(paid.has(lotId)||billed.length!==1||billed[0].qty!==qty) throw Error('wrong invoice')
          paid.add(lotId)
        } else {
          if(billed.length||!s.settlements.open[lotId]) throw Error('partial payment')
          partial++
        }
      }
      const before=JSON.stringify(items)
      s=deserialize(serialize(s))
      if(JSON.stringify(truckCargo(s,truckAge(s)).items)!==before) throw Error('wrong manifest')
    }
    ;[staged,mixed>0,partial>0,sent.size,paid.size,s.totalSales,s.deliveries,s.accounts.length,
      s.settlements.rows.map(r=>r.proceeds).sort().join(','),s.ledger.filter(b=>b.reason.startsWith('Fracht')).length]
  `)
  assert.deepEqual([...result],[true,true,true,2,2,108,2,0,'30000,38400',2])
})

test('a split pallet waits for the replacement truck, a completed order leaves with a partial partner',()=>{
  const result=model(workshop+`
    s.delivered=31
    s.lines[0].remaining=36
    s.lines[0].truckReady=12
    s.job.spot=true
    s.liftSpeed=1
    const before=s.money
    function pallet(n) {
      Object.assign(s.lift,{load:n,progress:.99999})
      ship(s,step/secondsPerDay)
    }
    pallet(12)
    const first=[s.shipment.n,s.shipment.items.map(i=>i.now).join(','),s.lift.load,s.money===before,s.accounts.length]
    s=deserialize(serialize(s))
    s.time+=4/secondsPerDay
    ship(s,step/secondsPerDay)
    const wait=[s.lift.load,truckCargo(s,truckAge(s)).n]
    s.time+=1/secondsPerDay
    ship(s,step/secondsPerDay)
    s.lines[0].remaining-=6
    s.lines[0].truckReady+=6
    pallet(12)
    pallet(5)
    const second=s.shipment
    ;[...first,...wait,second.n,second.items.map(i=>i.now+'/'+i.done).join(','),s.job===null,
      s.lines[0].hauled,s.settlements.rows.length,s.money-before,s.totalSales]
  `)
  assert.deepEqual([...result],[48,'36,12',7,true,0,7,0,30,'24/60,6/18',true,18,1,300,60])
})

test('same product and buyer still make two orders, even if only secondary lines are running',()=>{
  const result=model(`
    const s=startShift()
    s.job=null
    const lot=(line,qty)=>{
      const o={line,product:0,qty,customer:'West',price:2,spot:true,elapsed:0,hauled:0}
      ensureLot(s,o)
      return o
    }
    s.freight=[lot(1,18),lot(2,54)]
    handlePickups(s,.1)
    const first=[s.shipment.n,s.shipment.items.length,s.totalSales,s.freight[0].hauled,s.settlements.rows.length]
    s.time+=5/secondsPerDay
    handlePickups(s,.1)
    handlePickups(s,.1)
    ;[...first,s.shipment.n,s.freight.length,s.totalSales,s.settlements.rows.length]
  `)
  assert.deepEqual([...result],[48,2,18,30,1,24,0,72,2])
})

test('the shipping forecast counts only trips ahead of the order at its own gate',()=>{
  const result=model(`
    const s=startShift()
    s.delivered=22
    s.freight=[
      {line:1,elapsed:6,qty:24},
      {line:2,elapsed:0,qty:31,hauled:6},
      {line:3,elapsed:0,qty:12},
      {line:4,elapsed:0,qty:5,hauled:0}
    ]
    s.freight.map(o=>pickupWait(s,o))
  `)
  assert.deepEqual([...result],[3,0,12,5])
})

test('a former oversized main load drains without a phantom sale and inconsistent manifests are rejected',()=>{
  const result=model(`
    let s=startShift()
    s.network.holiday='verpasst'
    s.delivered=105
    s=deserialize(serialize(s))
    handlePickups(s,.1)
    s=deserialize(serialize(s))
    s.time+=5/secondsPerDay
    handlePickups(s,.1)
    s.time+=5/secondsPerDay
    const copy=JSON.parse(serialize(s))
    const changes=[data=>data.job.hauled=106,data=>data.shipment.n--,data=>data.shipment.items[0].product=88,
      data=>data.shipment.items[0].done=1,data=>data.shipment.departed=data.time+1]
    const rejected=changes.every(edit=>{
      const bad=structuredClone(copy)
      edit(bad.state)
      try {deserialize(JSON.stringify(bad))} catch {return true}
      return false
    })
    ;[s.job.hauled,truckCargo(s,truckAge(s)).n,s.delivered,s.totalSales,s.accounts.length,rejected]
  `)
  assert.deepEqual([...result],[96,9,105,0,0,true])
})
