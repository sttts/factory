const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('wells draw down a finite aquifer, with mains backup and a manual cut-off',()=>{
  const result=model(`
    const s=startShift()
    if(!addBuilding(s,footprint('well',8,8,0))) throw Error('well')
    s.water.level=10
    recordWaste(s,14,10)
    const w=s.water
    w.well=false
    recordWaste(s,14,10)
    const balance=[w.level,w.current.city,w.current.pumped]
    waterMonth(s)
    ;[...balance,w.level,w.last.volume,w.current.volume,w.bill]
  `)
  assert.deepEqual([...result],[0,40,20,7,60,0,2.4])
})

test('pollution accumulates from production, reaches the fish kill threshold and recovers after treatment',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    for(let i=0;i<3;i++){recordWaste(s,14,18);waterMonth(s)}
    const dirty=s.water.pollution
    const news=s.messages.some(m=>m.text.includes('Fischsterben'))
    for(const [key,x] of [['treatment',6],['filter',8]]) if(!addBuilding(s,footprint(key,x,12,0)))throw Error(key)
    for(let i=0;i<15;i++){recordWaste(s,14,18);waterMonth(s)}
    const copy=deserialize(serialize(s))
    ;[dirty>65,news,copy.water.pollution<dirty,copy.water.last.filtered,copy.water.last.treated,
      copy.water.last.dirt<3,copy.water.last.smoke]
  `)
  assert.deepEqual([...result],[true,true,true,18,54,true,18])
})

test('historical rates, discharge permits and groundwater protection change in the stated years',()=>{
  const result=model(`
    const s=startShift()
    s.water.last={...waterCounts(),volume:30,pumped:30,dirt:19,smoke:30}
    s.water.level=20
    const values=[1969,1970,1979,1980,2000].map(y=>{
      s.month=(y-1950)*12
      return waterProblem(s)
    })
    const fees=[1979,1980,2000].map(y=>waterCost(s.water.last,y))
    ;[values[0],values[1],values[2],values[3].startsWith('Grundwasser'),values[4].includes('Schmutzfracht'),fees[0],fees[1]>0,fees[2]>fees[1]]
  `)
  assert.deepEqual([...result],['','','',true,true,0,true,true])
})

test('unresolved water authority orders cause a fine, while a compliant month clears the order',()=>{
  const result=model(`
    function fined(treat) {
      const s=startShift()
      s.money=2000
      s.month=360
      s.nextIncident=9999
      s.water.last.dirt=44
      audit(s,'Wasserbehörde')
      if(s.checks[0].due!==362)throw Error('Frist')
      if(treat)addBuilding(s,footprint('treatment',8,8,0))
      for(let i=0;i<2;i++){recordWaste(s,14,15);monthEnd(s)}
      return s.ledger.some(item=>item.reason==='Bußgeld · Wasserbehörde')
    }
    ;[fined(false),fined(true)]
  `)
  assert.deepEqual([...result],[true,false])
})

test('no retroactive treatment or water billing without production, no corrupt water balances',()=>{
  const result=model(`
    const s=startShift()
    s.money=9000
    s.month=601
    recordWaste(s,14,10)
    addBuilding(s,footprint('treatment',8,8,0))
    recordWaste(s,14,10)
    const cleaned=s.water.current.treated
    waterMonth(s)
    const fee=s.water.bill
    waterMonth(s)
    const empty=s.water.bill
    s.water.level=104
    let invalid=false
    try{deserialize(serialize(s))} catch {invalid=true}
    ;[cleaned,fee>0,empty,invalid]
  `)
  assert.deepEqual([...result],[30,true,0,true])
})

test('capacity reports reconcile power peaks, municipal backup and effluent charges to actual invoices',()=>{
  const result=model(`
    const s=startShift()
    s.month=releaseMonth(2000)
    for(const type of ['stamp','stamp','stamp','well','treatment','filter']) s.objects.push({type})
    s.water.well=true
    s.water.level=10
    recordWaste(s,14,45)
    const p=serviceBalance(s,'power'),w=serviceBalance(s,'water'),d=serviceBalance(s,'drain'),f=serviceBalance(s,'exhaust')
    const paid=Math.round(100*(w.cost+d.cost+f.cost))===Math.round(100*waterCost(s.water.current,year(s)))
    s.water.well=false
    s.water.level=100
    const off=waterReserve(s,'well')
    s.water.well=true
    ;[p.demand,p.capacity,p.shortfall,p.cost,p.after,paid,w.used,w.shortfall,w.reserve,off,
      waterReserve(s,'well'),d.shortfall,f.shortfall]
  `)
  assert.deepEqual([...result],[145,100,45,13,4,true,20,115,0,0,25,75,5])
})
