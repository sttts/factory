const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a full shift of small payments survives journal rollover, saves and reloads',()=>{
  const results=model(`
    const s=startShift()
    for(let i=0;i<420;i++) book(s,-.08,'Vorfertigung · Gehäuse','parts')
    book(s,-.12,'Vorfertigung · Schweißrahmen','parts')
    const copy=deserialize(serialize(s))
    const {costs,net,operating}=cashStatement(copy)
    const item=costs[0].items.get('Vorfertigung · Gehäuse')
    ;[copy.ledger.length,copy.cashBook.months[0].items.length,net,operating,item.units,item.sum,item.count,copy.money]
  `)
  assert.deepEqual([...results],[120,2,-3372,-3372,420,-3360,420,266.28])
})

test('the February comparison ends on the same November day and crosses the calendar year',()=>{
  const results=model(`
    const s=startShift()
    const pay=(month,day,value)=>{
      s.month=month
      s.time=month*MONTH+day
      book(s,value,'Verkauf','sale')
    }
    pay(11,0,10)
    pay(12,4,20)
    pay(12,5,50)
    pay(13,29,100)
    pay(14,0,200)
    pay(15,4,300)
    const q=cashStatement(s),last=cashStatement(s,3,13),m=cashStatement(s,1),y=cashStatement(s,12)
    ;[q.net,q.receipts[0].before,q.range.compare,last.net,m.net,m.receipts[0].before,y.net,y.range.start]
  `)
  assert.deepEqual([...results],[50000,3000,true,18000,30000,20000,50000,14])
})

test('operating payments and changes in cash reconcile even after borrowing and purchase',()=>{
  const values=model(`
    const s=startShift()
    const opening=s.money
    borrow(s,100,true)
    settleDebt(s,20)
    book(s,-70,'Maschine','investment')
    book(s,-16.3,'Steuern','tax')
    book(s,50.09,'ABC','sale')
    book(s,-13.80,'Löhne','payroll')
    s.accounts.push({name:'Offen',amount:120,month:3})
    const r=cashStatement(s)
    ;[r.range.start,r.range.from,r.range.compare,r.operating,r.net,Math.round((s.money-opening)*100),
      r.other.find(g=>g.kind==='repayment').sum,r.other.find(g=>g.kind==='loan').sum]
  `)
  assert.deepEqual([...values],[-1,0,false,3629,2999,2999,-2000,10000])
})

test('old saves keep the original journal and flag incomplete history without reconstructing totals',()=>{
  const result=model(`
    const s=startShift()
    s.month=15
    s.time=458
    book(s,-50,'Wartung')
    delete s.cashBook
    const copy=deserialize(serialize(s))
    const initial=cashStatement(copy)
    book(copy,-10,'Löhne','payroll')
    const next=deserialize(serialize(copy))
    const q=cashStatement(next)
    next.month=17
    next.time=510
    const later=cashStatement(next)
    ;[initial.net,initial.range.partial,copy.ledger.length,q.net,q.range.from,q.range.partial,
      later.range.partial,later.range.compare,later.net,copy.money]
  `)
  assert.deepEqual([...result],[0,true,2,-1000,458,true,false,false,0,240])
})

test('cash books keep two complete prior calendar years and reject invalid rows',()=>{
  const results=model(`
    const s=startShift()
    for(let month=0;month<=61;month++) {
      s.time=month*MONTH
      s.month=month
      book(s,-10,'Weißblech × 8','material')
      book(s,-15,'Weißblech × 12','material')
    }
    const copy=deserialize(serialize(s)),yearly=cashStatement(copy,12)
    const saved=copy.cashBook.months[0].items[0]
    const units=yearly.costs[0].items.get('Weißblech').units
    const rejects=[]
    for(const bad of [{days:[[0,1,1,1]]},{days:[[1830,1.5,1,1]]},{kind:'unknown'},{label:1}]) {
      copy.cashBook.months[0].items[0]={...saved,...bad}
      try {deserialize(serialize(copy))} catch(e) {rejects.push(e.message)}
    }
    ;[copy.cashBook.months.length,yearly.net,yearly.costs[0].before,units,rejects.length]
  `)
  assert.deepEqual([...results],[36,-30000,-30000,240,4])
})


test('real production, material purchases and the new month payroll use the correct categories',()=>{
  const results=model(`
    const s=startShift()
    s.purchase=null
    const bought=orderMaterials(s,12)
    const o=installBuilding(s,footprint('stamp',8,7,0))
    const w=s.workers[0]
    o.operator=w.serial
    w.agent={activity:'work',x:8,targetX:8,y:8,targetY:8}
    s.stock[1]=1
    s.partLoads.push({type:'blank',product:1,to:-cell(o.x,o.y),qty:1})
    o.progress=.99
    runDepartments(s,.1)
    const old=cashStatement(s,1)
    const raw=old.costs.find(g=>g.kind==='material')
    const parts=old.costs.find(g=>g.kind==='parts')
    const cost=s.purchase.cost
    s.time=MONTH
    monthEnd(s)
    const next=cashStatement(s,1)
    ;[bought,raw.items.get('Weißblech').units,raw.sum===-100*cost,o.output,parts.sum,
      old.other.some(g=>g.kind==='investment'),next.costs.some(g=>g.kind==='payroll'),
      next.costs.some(g=>g.kind==='energy'),old.net+next.net===cashStatement(s).net]
  `)
  assert.deepEqual([...results],[true,12,true,1,-4,true,true,true,true])
})
