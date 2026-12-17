const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a bulk shipment crosses 1,000 once and keeps the model, company and actual item after a reload',()=>{
  const results=model(`
    let s=startShift({directorName:'Erna',companyName:"O'Neil & Gold"},9)
    s.totalSales=995
    const seen=[]
    onAchievement=(state,e)=>{if(state===s) seen.push(e.key)}
    s.delivered=s.job.qty
    const key=s.job.modelKey
    dispatch(s)
    s=deserialize(serialize(s))
    s.identity.companyName='Neu'
    const e=s.achievements.thousand
    s.components={9:8}
    sellComponents(s,9)
    const old=startShift()
    old.totalSales=1001
    soldAtHome(old,100,0)
    const parts=startShift()
    parts.totalSales=999
    parts.network.parts.stamp=9
    sellParts(parts,'stamp')
    const part=parts.achievements.thousand
    const trial=startShift()
    trial.trial=true
    soldAtHome(trial,1500,0)
    ;[seen.join(),e.qty,e.total,e.modelKey===key,e.companyName,e.product,e.customer,s.totalSales,
      !old.achievements,shipmentItem(part)===departments.stamp[3],part.qty,!trial.achievements]
  `)
  assert.deepEqual([...results],['lead,thousand',72,1067,true,"O'Neil & Gold",9,'Versandhaus Eil & Weile',1075,true,true,9,true])
})

test('the side gate marks the sold product, not the current main line or a subsidiary',()=>{
  const values=model(`
    const s=startShift()
    s.totalSales=990
    recordSales(s,9,40,4)
    if(s.achievements?.thousand) throw Error('subsidiary')
    s.freight=[{customer:'Sortiment',line:4,product:9,qty:24,price:8,spot:true,elapsed:8.999}]
    handlePickups(s,.02)
    const e=s.achievements.thousand
    ;[e.product,e.line,e.qty,e.total,e.customer,s.totalSales]
  `)
  assert.deepEqual([...values],[9,4,24,1014,'Sortiment',1014])
})

test('records compare complete calendar months, retain small improvements and ration notices and callbacks',()=>{
  const result=model(`
    let s=startShift()
    const issues=[]
    const next=(a,b=0)=>{
      const w=employee(s,3)
      for(let i=0;i<a;i++) packedForRecord(s,0,w)
      for(let i=0;i<b;i++) packedForRecord(s,1,w)
      s.time=++s.month*MONTH
      publish(s)
      issues.push(s.news[0])
    }
    noteAchievement(s,'product',{serial:3})
    noteAchievement(s,'invoice',{qty:20})
    next(20)
    s=deserialize(serialize(s))
    next(21,80)
    next(31,82)
    next(33,96)
    const first=recordTalk(s,employee(s,3),employee(s,4),s.time+1,'pack')
    s=deserialize(serialize(s))
    const record=recordTalk(s,employee(s,3),employee(s,4),s.time+1,'pack')
    for(let i=0;i<8;i++) next(2,2)
    const other=recordTalk(s,employee(s,3),employee(s,4),s.time+1,'pack')
    const headline=issues[2].packingRecord
    const copy=deserialize(serialize(s))
    ;[issues.filter(n=>n.packingRecord).length,headline.previous,headline.qty,headline.product,headline.month,
      copy.packingBook.best[1].qty,first.recollection?.serial,!!record.recollection?.qty,!other.recollection,
      !!issues[11].firstAd,!!issues[8].recordAd,first.people[chatSpeaker(first,0)].serial,
      record.people[chatSpeaker(record,0)].serial===record.recollection.serial,chatSpeaker(first,1)===first.voice,
      chatSpeaker(other,0)===other.voice]
  `)
  assert.deepEqual([...result],[1,21,31,0,2,96,3,true,true,true,false,3,true,true,true])
})

test('a durable record earns its own advert six issues later, without counting a partial legacy month',()=>{
  const result=model(`
    const s=startShift()
    delete s.packingBook
    const next=qty=>{
      for(let i=0;i<qty;i++) packedForRecord(s,0,s.workers[3])
      s.time=++s.month*MONTH
      publish(s)
    }
    next(70)
    next(20)
    next(27)
    for(let i=0;i<6;i++) next(0)
    const n=deserialize(serialize(s)).news[0]
    ;[n.recordAd?.previous,n.recordAd?.qty,n.recordAd?.month,n.month]
  `)
  assert.deepEqual([...result],[20,27,2,9])
})

test('a real founding colleague remembers the first-year decision, otherwise Hilde reads from the archive',()=>{
  for(const key of ['door','stagger']) for(const departed of [false,true]) {
    const values=model(`
      const s=startShift()
      if('${key}'==='stagger') sharedBreaks(s,false)
      else noteAchievement(s,'door')
      s.workers.forEach(w=>w.joined=1)
      if(!${departed}) s.workers[5].joined=0
      s.month=239
      rememberWorkshop(s)
      if(s.achievements.anniversary) throw Error('too early')
      s.time=++s.month*MONTH
      rememberWorkshop(s)
      rememberWorkshop(s)
      const e=deserialize(serialize(s)).achievements.anniversary
      ;[e.month,e.memory,e.serial,e.name===s.workers[5].name,s.messages.filter(m=>m.text.startsWith('20 Jahre')).length]
    `)
    assert.deepEqual([...values],[240,key,departed?undefined:5,!departed,1])
  }
})

test('only control changes the sign, preserving the original deal through a rename and a later buyout',()=>{
  const facts=model(`
    let s=startShift({directorName:'Herr Kurz',companyName:'Alte Firma'})
    s.money=100000
    let p=plantAt(s,1)
    tradeShares(s,p,40)
    const investment=!p.changeover
    tradeShares(s,p,11)
    tradeShares(s,p,49)
    s.identity.companyName='Neue Firma'
    s=deserialize(serialize(s))
    p=plantAt(s,1)
    const e=p.changeover
    ;[investment,e.shares,e.companyName,e.firm===siteFor(p).name,e.neighbour!==siteFor(p).owner,
      s.workers.some(w=>w.serial===e.serial&&w.name===e.name),!plantAt(s,2).changeover]
  `)
  assert.deepEqual([...facts],[true,51,'Alte Firma',true,true,true,true])
})

test('a documented snub can lead to one optional meeting, tied to the same office and a usable supply pact',()=>{
  const facts=model(`
    let s=startShift()
    s.money=0
    const host=plantAt(s,3),key=rivalOffice(host)
    beginVisit(s,3,'boss')
    s.money=100000
    tradeShares(s,host,10)
    s.month=1
    inviteOwner(s)
    const inactive=!pactCaller(s)
    s.skills.push(4)
    inviteOwner(s)
    const pending=pactCaller(s)?.id
    const wrong=answerOwner(s,'meet',rivalOffice(plantAt(s,1)))
    const before=s.money
    const met=answerOwner(s,'meet',key)
    const copy=()=>deserialize(serialize(s))
    const no=copy(),sold=copy(),late=copy(),changed=copy()
    answerOwner(no,'decline',key)
    inviteOwner(no)
    tradeShares(sold,plantAt(sold,3),41)
    late.month+=3
    plantAt(changed,3).charter={kind:3,variant:1,opens:1950}
    const stale=[no,sold,late,changed].some(state=>answerOwner(state,'agree',key))
    s=copy()
    const agreed=answerOwner(s,'agree',key)
    const repeat=answerOwner(s,'agree',key)
    ;[inactive,pending,wrong,met,!pactCaller(no),stale,agreed,repeat,before-s.money,
      activeAccord(s,plantAt(s,3)).until,no.money===before]
  `)
  assert.deepEqual([...facts],[true,3,false,true,true,false,true,false,15,13,true])
})

test('unsafe dates, part IDs, product tables and call histories cannot enter an imported save',()=>{
  for(const edit of ["s.packingBook.best[555]={qty:1}","s.packingBook.current[1]={qty:-1}",
    "s.achievements.thousand.part='foo'","p.changeover.shares=19","rivalDesk(s,p).invited=8"]) {
    assert.throws(()=>model(`
      const s=startShift(),p=plantAt(s,1)
      soldAtHome(s,1001,0)
      s.money=10000
      tradeShares(s,p,51)
      ${edit}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('a changeover remembers the packer, invoice and matching deposit at their real times',()=>{
  const results=model(`
    let s=automatedShift(undefined,9)
    s.autoOrder=false
    s.money=10000
    s.skills.push(24)
    function until(done) {
      for(let i=0;i<5000&&!done();i++) tick(s,.1,false)
      if(!done()) throw Error('milestone did not occur')
    }
    until(()=>!s.job)
    const quote=finishPlan(s,24)
    if(quote.issue||!orderRemodel(s,quote.plan)) throw Error(quote.issue)
    selectOrder(s,{...s.contracts[24],qty:12})
    const unearned=!s.runNotes
    until(()=>s.runNotes?.sample)
    const {sample}=s.runNotes
    const before=!s.runNotes.sold&&s.workers.some(w=>w.serial===sample.serial&&w.name===sample.name)
    s=deserialize(serialize(s))
    until(()=>!s.job)
    const {sold}=s.runNotes
    const account=s.accounts.find(a=>a.product===24)
    receiptForInvoice(s,{...account,name:'Nicht der Käufer'})
    const pending=!s.runNotes.paid&&sold.amount===account.amount&&sold.customer===account.name
    s=deserialize(serialize(s))
    until(()=>s.runNotes.paid)
    const {paid}=s.runNotes
    until(()=>s.month===paid.month+2)
    s=deserialize(serialize(s))
    ;[unearned,sample.from,sample.product,before,pending,sample.time<sold.time,sold.time<paid.time,
      sold.due===paid.month,s.news.filter(n=>n.runColumn==='paid').length]
  `)
  assert.deepEqual([...results],[true,9,24,true,true,true,true,true,1])
})

test('the eraser needs a positive quote, a real loss and a later profit on the same product',()=>{
  const results=model(`
    let s=startShift()
    const sale=(id,cost,price)=>rememberSale(s,{product:id,actual:cost,estimate:{income:price,cost:100}},{income:price})
    sale(0,160,90)
    sale(0,120,119)
    const noStory=!s.runNotes
    sale(0,150,119)
    const loss=s.runNotes.loss
    function next() {
      s.time=++s.month*MONTH
      publish(s)
    }
    next()
    sale(2,100,119)
    const unrelated=!s.runNotes.recovery
    sale(0,250,119)
    next()
    next()
    s=deserialize(serialize(s))
    sale(0,92,119)
    next()
    sale(0,67,119)
    next()
    const copy=deserialize(serialize(s))
    const invalid=JSON.parse(serialize(s))
    delete invalid.state.runNotes.loss
    let rejected=false
    try {deserialize(JSON.stringify(invalid))} catch {rejected=true}
    ;[noStory,loss.margin,copy.runNotes.loss.margin,unrelated,copy.runNotes.recovery.margin,
      copy.news.map(n=>n.runColumn).filter(Boolean).join(),rejected]
  `)
  assert.deepEqual([...results],[true,-34,-34,true,24,'recovery,loss',true])
})

test('a supplier answers only at control and the newspaper waits for a real inbound consignment',()=>{
  const results=model(`
    let s=startShift()
    s.money=10000
    const p=plantAt(s,1)
    tradeShares(s,p,50)
    const minority=!s.runNotes
    tradeShares(s,p,1)
    const owner=s.runNotes.supplier.owner
    if(!dispatchTrip(s,1,0,0,0)) throw Error('trip rejected')
    const waiting=!s.runNotes.arrival
    s=deserialize(serialize(s))
    for(let i=0;i<400;i++) tick(s,.1,false)
    const copy=deserialize(serialize(s))
    ;[minority,owner===siteFor(p).owner,waiting,copy.runNotes.arrival.qty,
      copy.news[0].runColumn,copy.runNotes.supplier.firm===p.changeover.firm]
  `)
  assert.deepEqual([...results],[true,true,true,6,'arrival',true])
})
