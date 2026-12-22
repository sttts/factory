'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Two staffed tables, one signed lot and enough tinplate to expose the actual bottleneck.
const shift=`
  let s=startShift(null,0,112350)
  arrangeWorkshop(s,0)
  s.month=17
  s.time=s.month*MONTH
  s.money=850
  s.stock[0]=200
  s.purchase=null
  s.feeder.qty=15
  s.job.due=26
  s.network.holiday='verpasst'
  const preview=(id=9,key)=>researchRetrofitPreview(s,id,key)
`

test('the lab and fitting desk agree with the installed roller at both press speeds',()=>{
  for(const [speed,feed,before,after,limit] of [[.6,20.3,20.3,20.3,'Fertigung'],[1,33.9,24.1,25.4,'Teilewagen']]) {
    const result=model(shift+`
      for(const p of s.presses) setDriveSpeed(s,p,${speed})
      const saved=serialize(s)
      const {machine,stage,product,quote:q,flow}=preview()
      if(machine!==mainTables(s)[0]||serialize(s)!==saved||orderRetrofit(s,q.token)) throw Error('Preview changed state')
      if(JSON.stringify(q)!==JSON.stringify(retrofitQuote(s,machine))) throw Error('Different quotation')

      // Research unlocks the drawing. It does not pay for or install either roller.
      learn(s,9)
      if(s.money!==725||s.research.remaining!==2) throw Error('Research price')
      s=deserialize(serialize(s))
      if(preview().quote.after!==q.after) throw Error('Lost forecast on reload')
      for(let i=0;i<2;i++) {s.time+=MONTH;monthEnd(s)}
      if(mainTables(s).some(o=>o.retrofit)||preview().quote.before!==q.before) throw Error('Free hardware')
      const bill=preview().quote,bank=s.money
      if(!orderRetrofit(s,bill.token)||preview(9,q.key)) throw Error('Incorrect installation')
      advanceRetrofits(s,q.seconds)
      const capacity=mainCapacity(s)
      for(const k of stageKeys) if(Math.round(capacity[k]*10)/10!==flow[k].after) throw Error(k)
      ;[q.key,stage,product,q.next,q.price,q.seconds,bank-s.money,q.local,q.localAfter,
        flow.feed.before,flow.cart.before,flow.cart.after,flow.pack.before,flow.pack.after,
        q.before,q.after,q.nextBottleneck,preview().quote.key]
    `)
    assert.deepEqual([...result],['f1','pack',0,'Rolleneinzug',32,6,32,21.6,24.8,feed,24.1,25.4,43.2,46.4,before,after,limit,'f2'])
  }
})

test('missing production has a reason and a later stage needs every other design first',()=>{
  const result=model(shift+`
    const reason=()=>{const p=preview();return [!!p.flow,p.quote.nextBottleneck]}
    s.guideTarget={key:'invention',machine:'f2',tech:9}
    const pinned=preview().quote.key,chosen=preview(9,'f1').quote.key
    const future=preview(13)
    s.stock[0]=s.feeder.qty=0
    const empty=reason()
    s.job=null
    const idle=reason()
    const table=mainTables(s)[1]
    for(const id of [9,13]) {
      grantTechnology(s,id)
      const q=retrofitQuote(s,table)
      if(!orderRetrofit(s,q.token)) throw Error(q.status)
      advanceRetrofits(s,q.seconds)
    }
    const robot=preview(16)
    grantTechnology(s,productTech(46))
    ;[pinned,chosen,!!future,...empty,...idle,!!robot,preview(16).quote.next,!!preview(9,'f2')]
  `)
  assert.deepEqual([...result],['f2','f1',false,false,'Material fehlt',false,'Kein Auftrag',false,'Roboterbeschickung',false])
})

test('a selected side table follows its own product, staff and transport, even with no main order',()=>{
  const result=model(shift+`
    s.skills.push(2)
    s.stock[2]=80
    const press=installBuilding(s,footprint('press',8,8,0))
    const bench=installBuilding(s,footprint('bench',9,4,0))
    if(!commission(s,press,bench,2)) throw Error('Cannot commission')
    hireLineCrew(s)
    startSideOrder(s,s.lines[0],{...marketLot(s,2),qty:48,price:5,due:21})
    for(let i=0;i<15;i++) tick(s,.1,true)
    const key=machineKey(bench)
    const {machine,product,quote:q,flow}=preview(9,key)
    if(machine!==bench||q.local!==flow.pack.before||q.localAfter!==flow.pack.after) throw Error('Wrong table')
    s=deserialize(serialize(s))
    s.job=null
    const chosen=preview().quote.key
    s.lines[0].crew[1]=null
    const vacant=preview(9,key)
    ;[product,!!flow.lift,flow.cart.before===flow.cart.after,chosen===key,vacant.quote.nextBottleneck,!!vacant.flow]
  `)
  assert.deepEqual([...result],[2,false,true,true,'Personal',false])
})

test('the next seven tins retain their own demand while the old shipment clears',()=>{
  const result=model(shift+`
    s.skills.push(2)
    s.stock[2]=80
    for(const p of s.presses) p.made=s.job.qty
    s.delivered=114
    s.packed=6
    selectOrder(s,{...marketLot(s,2),qty:7,price:3,due:21,routeLine:0})
    dispatchQueue(s)
    s=deserialize(serialize(s))
    const {quote:q,product}=preview()
    ;[s.runout.product,product,q.before,q.after,q.nextBottleneck]
  `)
  assert.deepEqual([...result],[0,2,7,7,'Nachfrage'])
})
