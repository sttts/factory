'use strict'

// Names attach to the same catalogue product. Research can introduce the first family early,
// but discovering a 1950s car never brings its successors onto the road decades ahead of time.
function releasedModel(s,card) {
  return year(s)>=card.launch||card.launch===research[card.product][1]&&s.skills.includes(card.product)
}
function modelFor(s,id) {
  return modelFamily.get(id)?.findLast(card=>releasedModel(s,card))?.id
}
function modelLabel(key) {
  const card=modelCards.get(key)
  return card?card.maker+' · '+card.model:''
}
function labelOrder(s,o) {
  if(!o.internal&&!o.modelKey) {
    const key=modelFor(s,o.product)
    if(key) o.modelKey=key
  }
  return o
}
function brandMatch(s,id,match) {
  return modelFamily.get(id)?.some(c=>releasedModel(s,c)&&[c.maker,c.founder,c.model].some(match))
}
function modelFields(o) {
  const fields={}
  if(o.modelKey) fields.modelKey=o.modelKey
  if(o.requestKey) fields.requestKey=o.requestKey
  if(o.repeat) fields.repeat=true
  return fields
}

// Preserve the seventeen original annual notes. A second mailbag rotates independently of the market RNG.
const brandSeries=new Set(['williWrap','wolfFleet','wolfMirror'])
function annotateQuote(s,order) {
  const id=order.product,month=s.month
  if(research[id][1]>year(s)&&!s.skills.includes(id)) return order
  const model=labelOrder(s,order).modelKey
  const notes=notesByProduct.get(id)
  if(!notes) return order
  const annual=(month+id)%12
  const book=s.brandBook
  const pending=key=>s.job?.requestKey===key||s.orderQueue.some(o=>o.requestKey===key)||
    s.lines.some(l=>l.remaining&&l.requestKey===key)||s.freight?.some(o=>o.requestKey===key)
  let key
  if(id===12&&model==='wolf1'&&!book?.wolf&&annual===2&&!pending('wolfFleet')) key='wolfFleet'
  if(id===20&&book?.wolf&&!book.wolf.replaced&&modelFor(s,12)==='wolf2'&&annual===5&&!pending('wolfMirror')) {
    key='wolfMirror'
    order.name=book.wolf.buyer
  }
  if(id===25&&!book?.willi&&modelFor(s,24)==='willi'&&annual===4&&!pending('williWrap')) {
    key='williWrap'
    order.name=modelCards.get('willi').maker
  }
  if(!key&&!annual) key=notes.find(n=>n.copy[0].startsWith('@'))?.id
  if(!key&&(month+id)%4===3) {
    const pool=notes.filter(n=>!brandSeries.has(n.id)&&!n.copy[0].startsWith('@'))
    if(pool.length) key=pool[Math.floor((month+id)/4)%pool.length].id
  }
  if(key) order.requestKey=key
  return order
}

// Retain the exact order and its outcome. Requests are commercial correspondence only. Only
// existing quantity, price, deadline, freight and late-payment terms affect the model.
function buyerHistory(s) {return s.brandBook??={}}
function buyerResult(s,o,status) {
  const key=o.requestKey
  if(!key) return
  const {product,qty,price,due}=o,name=o.name||o.customer
  const book=buyerHistory(s),letters=book.letters??=[]
  const event={month:s.month,name,product,qty,price,due,status,...modelFields(o)}
  if(status==='met'||status==='late') {
    const {income,penalty}=settlement(s,o,s.month*MONTH)
    Object.assign(event,{income,penalty})
    if(key==='wolfFleet') book.wolf??={buyer:name,month:s.month}
    if(key==='wolfMirror'&&book.wolf) book.wolf.replaced=true
    if(key==='williWrap') book.willi??={buyer:name,month:s.month}
  }
  event.number=(book.number||0)+1
  book.number=event.number
  letters.unshift(event)
  if(letters.length>24) letters.pop()
}
function declineQuote(s,id) {
  const o=s.contracts[id]
  if(s.lost||!o?.requestKey||o.declined||quoteTaken(s,o)) return
  o.declined=true
  buyerResult(s,o,'declined')
}

// The old customer asks for a slightly larger run. The offer is optional, priced when issued,
// and has its own new deadline. A second order never spawns an infinite chain.
function repeatQuote(s,letter) {
  if(!letter||letter.repeat||letter.reordered||letter.status!=='met'||letter.month!==s.month||
     brandSeries.has(letter.requestKey)||!s.skills.includes(letter.product)) return
  const {name,product,price}=letter
  const qty=letter.qty+Math.max(1,Math.ceil(letter.qty/4))
  const o={name,product,price,qty,due:s.month+contractMonths(qty,product),...modelFields(letter),repeat:true}
  if(!quoteTaken(s,o)) return o
}
function repeatSale(s,number) {
  const letter=s.brandBook?.letters?.find(n=>n.number===number)
  const order=repeatQuote(s,letter)
  if(!order||s.lost||dockMissing(s,order.product)) return
  selectOrder(s,order)
  if(quoteTaken(s,order)) letter.reordered=true
}

// A return visit earns the continuation only where the original sign and its owner were actually seen.
function meetMaker(s,p) {
  const site=siteFor(p)
  if(p.owned||![1,3].includes(p.id)||site.name!==sites[p.id].name||site.owner!==sites[p.id].owner) return
  const greetings=buyerHistory(s).greetings??={}
  greetings[p.id]??=s.month
}
function makerRecall(s,p) {
  const site=siteFor(p)
  return !p.owned&&s.brandBook?.greetings?.[p.id]<s.month&&sites[p.id]?.name===site.name&&
    sites[p.id]?.owner===site.owner
}

// One letter, advertisement or review per edition at most. Each issue keeps its own immutable ID.
function printBrands(s,issue) {
  const completed=modelFor(s,techProduct(issue.completed))
  if(completed) issue.completedModel=completed
  const book=s.brandBook,w=book?.willi
  if(w&&w.month<s.month&&w.complaint===undefined) {
    w.complaint=s.month
    issue.brandStory='missing'
    return
  }
  if(w?.found<s.month&&w.listing===undefined) {
    w.listing=s.month
    issue.brandStory='shelf'
    return
  }
  if(book?.wolf&&book.wolf.month<s.month&&!book.wolf.review&&modelFor(s,12)==='wolf2') {
    book.wolf.review=true
    issue.brandStory='mirror'
    issue.brandBuyer=book.wolf.buyer
    return
  }
  const eligible=[...modelCards.values()].filter(c=>releasedModel(s,c)&&modelFor(s,c.product)===c.id)
  const previous=s.news.slice(0,12)
  const launch=eligible.find(c=>(c.launch===year(s)||techProduct(issue.completed)===c.product)&&
    !previous.some(n=>n.brandAd===c.id))

  // Give readers a full month with the new model before printing a road test.
  const last=s.news[1]?.brandAd
  if(launch) issue.brandAd=launch.id
  else if(last&&!s.news[1].brandReview) {
    issue.brandAd=last
    issue.brandReview=true
  } else if(s.month%3===0) {
    const fresh=eligible.filter(c=>!previous.some(n=>n.brandAd===c.id))
    if(fresh.length) issue.brandAd=fresh[Math.floor(s.month/3)%fresh.length].id
  }
}
function findFitting(s) {
  const w=s.brandBook?.willi
  if(!s.lost&&w?.complaint!==undefined&&w.found===undefined) w.found=s.month
}

// All additions are optional for old saves. Saved customer names and prices never come from the live quote.
function validateBrands(s,fail) {
  const month=m=>Number.isSafeInteger(m)&&m>=0&&m<=s.month
  const name=v=>typeof v==='string'&&v.length>0&&v.length<=120&&!/[<>]/.test(v)
  function check(o) {
    if(!o) return
    if(o.modelKey!==undefined&&(!modelCards.has(o.modelKey)||modelCards.get(o.modelKey).product!==o.product)) fail()
    if(o.requestKey!==undefined&&(!buyerNotes.has(o.requestKey)||buyerNotes.get(o.requestKey).product!==o.product)) fail()
    if(o.declined!==undefined&&(typeof o.declined!=='boolean'||!o.requestKey)) fail()
    if(o.repeat!==undefined&&typeof o.repeat!=='boolean') fail()
  }
  for(const order of [s.job,s.lastBill,...s.contracts,...s.accounts,...s.orderQueue,...s.lines,...(s.freight||[])]) check(order)
  for(const entry of s.chronicle||[]) if(entry.invoice!==undefined) check(entry)
  for(const client of Object.values(s.network.clients)) for(const item of client.history||[]) check(item)
  for(const n of s.news) {
    if(n.completedModel!==undefined) check({modelKey:n.completedModel,product:techProduct(n.completed)})
    if(n.brandAd!==undefined&&!modelCards.has(n.brandAd)) fail()
    if(n.brandStory!==undefined&&!['missing','shelf','mirror'].includes(n.brandStory)) fail()
    if(n.brandStory==='mirror'&&!name(n.brandBuyer)) fail()
    if(n.brandReview!==undefined&&(!n.brandAd||typeof n.brandReview!=='boolean')) fail()
  }
  const b=s.brandBook
  if(b===undefined) return
  if(!b||typeof b!=='object'||Array.isArray(b)) fail()
  for(const [id,m] of Object.entries(b.greetings||{})) if(!['1','3'].includes(id)||!month(m)) fail()
  for(const event of [b.wolf,b.willi]) if(event!==undefined&&(!month(event?.month)||!name(event.buyer))) fail()
  const w=b.willi
  for(const [key,prior] of [['complaint','month'],['found','complaint'],['listing','found']]) {
    if(w?.[key]!==undefined&&(!month(w[key])||!month(w[prior])||w[key]<w[prior])) fail()
  }
  for(const key of ['review','replaced']) if(b.wolf?.[key]!==undefined&&typeof b.wolf[key]!=='boolean') fail()
  const letters=b.letters??[]
  if(!Array.isArray(letters)||letters.length>24) fail()
  if(b.number!==undefined&&(!Number.isSafeInteger(b.number)||b.number<letters.length)) fail()
  for(const [i,l] of letters.entries()) {
    if(!month(l?.month)||!name(l.name)||l.number!==b.number-i||!Number.isSafeInteger(l.qty)||l.qty<=0||
       !Number.isSafeInteger(l.due)||!Number.isFinite(l.price)||l.price<0||!l.requestKey||
       !['met','late','declined','failed'].includes(l.status)) fail()
    check(l)
  }
}
