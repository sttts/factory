const test = require('node:test')
const assert = require('node:assert/strict')
const model = require('./model.cjs')

test('receiving, supply and dispatch are separate jobs and can resume after reassignment', () => {
  const values=model(`
    const values=[]
    for(const i of [8,5,6]) {
      const s=startShift()
      s.autoOrder=false
      s.workers.splice(i,1)
      s.revision++
      for(let t=0;t<60*50;t++) tick(s)
      if(i===8) values.push(s.stock[0]===0&&s.purchase.qty===120)
      if(i===5) values.push(s.stock[0]>0&&s.feeder.qty===0&&s.presses.some(p=>p.state==='Wartet auf Lager'))
      if(i===6) values.push(s.packed>0&&!s.atLift&&!s.delivered)
      s.applicants[0].job=duties[i]
      hire(s,0)
      for(let t=0;t<60*350&&s.job;t++)tick(s)
      values.push(s.totalSales===120&&!s.stock[0])
    }
    values
  `)
  assert.deepEqual([...values],[true,true,true,true,true,true])
})

test('warehouse, carton and dispatch runs carry real goods, and a save preserves the pallet', () => {
  const result=model(`
    const s=startShift()
    const loads=new Set()
    let copy
    for(let i=0;i<60*310&&!s.totalSales;i++) {
      tick(s)
      if(copy)tick(copy)
      if(s.toLift&&!copy) copy=deserialize(serialize(s))
      if(s.toLift+s.atLift>s.packed||s.atLift<0) throw Error('Palette doppelt gezählt')
      for(const w of s.workers) if(w.agent?.cargo) loads.add(w.agent.cargo)
    }
    ;[...Array.from(loads).sort(),s.totalSales,serialize(s)===serialize(copy)]
  `)
  assert.deepEqual([...result],['boxes','goods','material',120,true])
})

test('a partial Christmas pallet still needs a handover and a full forklift trip before payment',()=>{
  const result=model(`
    const rows=[]
    for(const [daysLeft,packed] of [[15,2],[9,1],[9,2],[0,2]]) {
      const s=startShift()
      tick(s)
      s.time=2*MONTH-daysLeft
      s.month=Math.floor(s.time/MONTH)
      s.delivered=22
      s.packed=packed
      const a=employee(s,6).agent
      Object.assign(a,{activity:'collect',targetX:a.x,targetY:a.y,dx:0,dy:0})
      handovers(s)
      const carried=s.toLift
      a.activity='stage'
      handovers(s)
      const staged=s.atLift
      let inTransit=0
      for(let i=0;i<60*15&&s.delivered===22;i++) {
        ship(s,step/secondsPerDay)
        holidayDelivery(s)
        if(s.lift.load) {
          if(s.network.holiday!=='offen'||s.packed||s.atLift) throw Error('Early payment or duplicate stock')
          inTransit=s.lift.load
        }
      }
      rows.push([carried,staged,inTransit,s.delivered,s.packed,s.network.holiday])
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(result),[
    [0,0,0,22,2,'offen'],[0,0,0,22,1,'offen'],[2,2,2,24,0,'geliefert'],[0,0,0,22,2,'verpasst']
  ])
})

test('a chat can be interrupted, a queue can be bypassed and a lone worker never talks to thin air', () => {
  const result=model(`
    const s=startShift()
    for(let i=0;i<60*12;i++)tick(s)
    const blocked=s.cart.stopped
    s.talks=false
    for(let i=0;i<60*2;i++)tick(s)
    const free=!s.cart.stopped&&!s.meeting
    const m=mapOf(s)
    m.busy.fill(0)
    m.busy[cell(4,4)]=1
    const a={x:4,y:3,targetX:4,targetY:5,wait:.5}
    const stepAside=nextTile(a,m)
    s.talks=true
    s.workers.splice(5,1)
    s.revision++
    for(let i=0;i<60*50;i++)tick(s)
    ;[blocked,free,stepAside[0]!==0,!s.meeting]
  `)
  assert.deepEqual([...result],[true,true,true,true])
})

test('idle polluting equipment cools down and stops adding fumes', () => {
  const result=model(`
    const s=startShift()
    s.product=2
    s.autoOrder=false
    s.job=null
    s.fumes=46
    s.heat=32
    s.presses[0].speed=1.6
    s.presses[1].speed=1.6
    for(let i=0;i<60*61;i++) tick(s)
    ;[s.fumes,s.heat,uncovered(s).length]
  `)
  assert.deepEqual([...result],[0,18,0])
})

test('a real crossing triggers a single near miss, isolated fence fragments do not provide full protection', () => {
  const result=model(`
    const s=startShift()
    tick(s)
    const w=employee(s,8)
    Object.assign(w.agent,{x:5,y:10,dx:0,dy:0,frac:0})
    crossing(s)
    crossing(s)
    for(const x of [4,6,8])addBuilding(s,footprint('fence',x,9,0))
    const weak=protection(s)
    disaster(s,'Arbeitsunfall')
    const injured=w.sick
    addBuilding(s,footprint('fence',5,9,0))
    ;[s.closeCalls,weak,injured,protection(s)]
  `)
  assert.deepEqual([...result],[1,1,2,3])
})

test('auxiliary shipments pay the same late penalty and keep one receivable', () => {
  const result=model(`
    const s=startShift()
    s.month=2
    s.freight=[{customer:'Blecher',line:1,elapsed:0,product:0,qty:24,price:3,due:1}]
    handlePickups(s,9)
    handlePickups(s,9)
    ;[s.totalSales,s.accounts.length,s.accounts[0].amount,s.network.clients.Blecher.late]
  `)
  assert.deepEqual([...result],[24,1,58,1])
})
