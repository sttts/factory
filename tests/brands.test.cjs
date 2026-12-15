const assert=require('node:assert/strict')
const test=require('node:test')
const run=require('./model.cjs')
const inventory=require('./brands-inventory.cjs')
const dictionary=['i18n','lang-action-help','lang-satire','lang-plants','lang-district','lang-brands']

test('16 model sets, 100 distinct mail cases and seven complete editions',()=>{
  const all=inventory()
  const brands=all.filter(e=>e.category==='brand')
  const customers=all.filter(e=>e.category==='customer')
  assert.equal(brands.length,16)
  assert.equal(customers.length,100)
  assert.equal(new Set(all.map(e=>e.id)).size,116)
  for(const entry of all) for(const row of entry.lines) {
    assert.equal(row.length,7)
    assert.ok(row.every(text=>text&&!/[{}]/.test(text)))
  }
  for(let lang=0;lang<7;lang++) {
    assert.equal(new Set(customers.map(e=>e.lines[0][lang])).size,100)
    for(const field of [2,3,4]) assert.equal(new Set(brands.map(e=>e.lines[field][lang])).size,16)
  }
  const audit=run(`
    const missing=[]
    for(const note of buyerNotes.values()) if(!tradeCopy[note.kind+'Met']) missing.push(note.id)
    for(const card of modelCards.values()) {
      const [x,y,w,h]=card.crop
      if(!products[card.product]||x<0||y<0||w<100||h<100||x+w>1254||y+h>1254) missing.push(card.id)
    }
    for(const key of Object.values(tradeCopy)) if(!messages.has(key)) missing.push(key)
    missing
  `,dictionary)
  assert.deepEqual([...audit],[])
})

test('all case and review branches can appear in the actual monthly circular over 75 years',()=>{
  const result=run(`
    const s=startShift(undefined,0,71)
    const cases=new Set(),ads=new Set(),reviews=new Set(),productsSeen=new Set(),prior=new Map()
    const story=[],fail=[]
    let closest=Infinity
    for(let i=0;i<900;i++) {
      s.month=i
      adoptStandards(s)

      // The final three products become public standards after the 75-year run. Research them early.
      for(const id of [59,60,61]) {
        const tech=productTech(id)
        if(year(s)>=researchYear(s,tech,true)&&requirements(tech).every(parent=>hasTech(s,parent))) grantTechnology(s,tech)
      }
      refreshMarket(s)
      for(const o of s.contracts) {
        if(o.modelKey&&!releasedModel(s,modelCards.get(o.modelKey))) fail.push(o.modelKey)
        if(!o.requestKey||!s.skills.includes(o.product)) continue
        cases.add(o.requestKey)
        productsSeen.add(o.product)
        const note=buyerNotes.get(o.requestKey)
        if(note.product!==o.product) fail.push(o.requestKey)
        if(prior.has(note.id)) closest=Math.min(closest,i-prior.get(note.id))
        prior.set(note.id,i)
        if(brandSeries.has(note.id)) buyerResult(s,o,'met')
      }
      const issue={month:i}
      printBrands(s,issue)
      s.news.unshift(issue)
      if(issue.brandAd) (issue.brandReview?reviews:ads).add(issue.brandAd)
      if(issue.brandStory) {
        story.push(issue.brandStory)
        findFitting(s)
      }
    }
    ;[cases.size,productsSeen.size,ads.size,reviews.size,story.join('/'),closest,fail.length]
  `)
  assert.deepEqual([...result],[100,62,16,16,'missing/shelf/mirror',4,0])
})

test('a latecomer sees exactly the historical launch, an early lab sees only its current technology',()=>{
  const result=run(`
    const s=startShift()
    s.month=releaseMonth(1982)
    const early=modelFor(s,45)
    s.skills.push(45)
    const pear=modelFor(s,45)
    const car=modelFor(s,12)
    const issue={month:s.month,completed:productTech(45)}
    printBrands(s,issue)
    const frozen=JSON.stringify(issue)
    s.month=releaseMonth(1983)
    const matched=brandMatch(s,12,x=>x==='Kolf I')&&brandMatch(s,45,x=>x==='Birne II')
    const noFuture=!brandMatch(s,55,x=>x==='iBirne')
    ;[early,pear,car,modelFor(s,12),matched,noFuture,JSON.stringify(issue)===frozen,issue.completedModel]
  `)
  assert.deepEqual([...result],[undefined,'pear','wolf1','wolf2',true,true,true,'pear'])
})

test('a fleet delivery survives a save and the next generation requests mirrors from the same buyer',()=>{
  const result=run(`
    let s=startShift()
    s.month=278
    s.time=s.month*MONTH
    s.skills.push(12,20)
    s.job=null
    refreshMarket(s)
    const initial=s.contracts[12]
    selectOrder(s,initial)
    const signed=serialize(s)
    s=deserialize(signed)
    s.delivered=initial.qty
    dispatch(s)
    const card=s.network.clients[initial.name].history[0]
    const first=s.lastBill
    s=deserialize(serialize(s))
    s.month=386
    const issue={month:s.month}
    printBrands(s,issue)
    s.month=393
    refreshMarket(s)
    const quote=s.contracts[20]
    const original=JSON.stringify(quote)
    const plain={...quote}
    delete plain.requestKey
    const unchanged=JSON.stringify(orderCost(s,quote))===JSON.stringify(orderCost(s,plain))
    const snapshot=JSON.stringify(first)
    s.month++
    refreshMarket(s)
    ;[initial.modelKey,initial.requestKey,card.requestKey,s.accounts[0].modelKey,issue.brandStory,
      issue.brandBuyer===initial.name,quote.requestKey,quote.name===initial.name,quote.product,
      modelFor(s,12),unchanged,JSON.stringify(quote)===original,JSON.stringify(s.lastBill)===snapshot]
  `)
  assert.deepEqual([...result],['wolf1','wolfFleet','wolfFleet','wolf1','mirror',true,'wolfMirror',true,20,'wolf2',true,true,true])
})

test('signed negotiations and spot lots keep the shipped model while internal stock stays generic',()=>{
  const result=run(`
    const s=startShift()
    s.month=278
    const order={name:'Touring',product:12,price:25,qty:2,due:420}
    const signed=signedOrder(s,order)
    const stock=signedOrder(s,{...order,internal:true})
    const spot=marketLot(s,12)
    s.month=393
    ;[signed.modelKey,stock.modelKey,spot.modelKey,marketLot(s,12).modelKey,order.modelKey]
  `)
  assert.deepEqual([...result],['wolf1',undefined,'wolf1','wolf2',undefined])
})

test('no former fleet or cancelled paper order creates a later complaint or spare-part request',()=>{
  const result=run(`
    const s=startShift()
    s.month=327
    s.skills.push(25,20)
    refreshMarket(s)
    selectOrder(s,s.contracts[25])
    editOrder(s,s.orderQueue[0],'remove')
    s.month=393
    refreshMarket(s)
    const issue={}
    printBrands(s,issue)
    ;[s.contracts[20].requestKey!=='wolfMirror',!issue.brandStory,!s.brandBook.willi,s.brandBook.letters[0].status]
  `)
  assert.deepEqual([...result],[true,true,true,'failed'])
})

test('WILLI packaging has to arrive, be queried, and be checked before the shelf ad appears',()=>{
  const result=run(`
    let s=startShift()
    s.month=327
    s.time=s.month*MONTH
    s.skills.push(25)
    refreshMarket(s)
    const o=s.contracts[25]
    s.job=null
    selectOrder(s,o)
    const before={}
    printBrands(s,before)
    s.delivered=o.qty
    dispatch(s)
    s=deserialize(serialize(s))
    const next=()=>{s.month++;const issue={};printBrands(s,issue);return issue.brandStory||''}
    const complaint=next(),wait=next()
    const money=s.money,stock=s.stock[25]
    findFitting(s)
    findFitting(s)
    const classified=next()
    ;[o.requestKey,o.product,o.name,!before.brandStory,complaint,wait,classified,next(),money===s.money,stock===s.stock[25]]
  `)
  assert.deepEqual([...result],['williWrap',25,'EIKÅ',true,'missing','','shelf','',true,true])
})

test('requests use existing deadlines and monetary rules. Repeat orders are opt-in and do not duplicate',()=>{
  const result=run(`
    ;['declined','failed','met','late'].map(status=>{
      const s=startShift(),o=s.contracts[0]
      if(status==='declined') {
        declineQuote(s,0)
        selectOrder(s,o)
        if(s.orderQueue.length||!automaticOrder(s,0).spot||s.money!==foundingCash) throw Error('declined')
      } else if(status==='failed') {
        selectOrder(s,o)
        editOrder(s,s.orderQueue[0],'remove')
      } else {
        s.job=null
        selectOrder(s,o)
        if(status==='late') s.month=o.due+1
        s.delivered=o.qty
        dispatch(s)
      }
      const l=s.brandBook.letters[0]
      if(l.status!==status||l.requestKey!==o.requestKey) throw Error(status)
      const next=repeatQuote(s,l)
      if(status==='met') {
        if(!next||next.qty<=o.qty||next.price!==o.price) throw Error('offer')
        repeatSale(s,l.number)
        repeatSale(s,l.number)
        if(!s.job?.repeat||s.orderQueue.length) throw Error('repeat')
      } else if(next||status==='late'&&l.penalty!==settlement(s,o,s.month*MONTH).penalty) throw Error('late')
      return l.status
    })
  `)
  assert.deepEqual([...result],['declined','failed','met','late'])
})

test('a later director recall belongs to the actual greeting and not just the address',()=>{
  const result=run(`
    let s=startShift()
    const before=makerRecall(s,plantAt(s,1))
    meetMaker(s,plantAt(s,1))
    const first=makerRecall(s,plantAt(s,1))
    s=deserialize(serialize(s))
    s.month++
    const later=makerRecall(s,plantAt(s,1))
    plantAt(s,1).charter={kind:1,variant:1,style:1,tier:0}
    ;[!!before,!!first,!!later,!!makerRecall(s,plantAt(s,1))]
  `)
  assert.deepEqual([...result],[false,false,true,false])
})

test('old saves keep generic orders. Broken references cannot replace a company',()=>{
  const result=run(`
    const s=startShift()
    for(const o of [s.job,...s.contracts]) {delete o.modelKey;delete o.requestKey}
    delete s.news[0].brandAd
    const original=serialize(s)
    const legacy=serialize(deserialize(original))===original
    const bad=[]
    for(const edit of [x=>x.job.modelKey='wolf2',x=>x.contracts[1].requestKey='family',
      x=>x.news[0].brandAd='unknown',x=>x.news[0].completedModel='wolf2',x=>x.brandBook={willi:{buyer:'EIKÅ',month:0,listing:0}},
      x=>x.brandBook={letters:[{}]}]) {
      const x=deserialize(original)
      edit(x)
      try {deserialize(serialize(x));bad.push(edit.toString())} catch {}
    }
    ;[legacy,bad.length]
  `)
  assert.deepEqual([...result],[true,0])
})
