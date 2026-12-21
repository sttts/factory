'use strict'

// Count the same outbound units as the existing sales counter. Moving stock or collecting a bill is not a shipment.
const liveThousands=new WeakSet()
function soldAtHome(s,qty,product,order={},part) {
  const before=s.totalSales
  s.totalSales+=qty
  if(before>=1000||s.totalSales<1000) return
  const w=employee(s,7)||employee(s,6)
  const e=noteAchievement(s,'thousand',{product,part,...modelFields(order),line:order.line||0,qty,
    customer:order.customer||order.name||'',serial:w?.serial,name:w?.name,total:s.totalSales})
  if(!e) return
  liveThousands.add(e)
  celebrate(s,'Stammwerk · Verkaufsstück Nr. 1.000 · '+shipmentItem(e),'archive','thousand')
}
function shipmentItem(e) {
  return e.part?departments[e.part][3]:products[e.product].name
}

// Keep one small, language-independent scene per milestone. Never create history from a preview.
const runColumns=['recovery','arrival','loss','paid']
const runScenes=['sample','sold','supplier',...runColumns]
function runScene(s,key,product,facts) {
  if(s.trial||s.design||s.lost||s.runNotes?.[key]) return
  const notes=s.runNotes??={}
  notes[key]={product,month:s.month,time:s.time,...facts}
}

// The packer witnesses the first new output. A proposed switch or an internal lot earns no byline.
function rememberSwitch(s,w) {
  const lot=dispatchLot(s)
  if(s.runNotes?.sample||!lot||lot.internal||!products[s.lastBill?.product]||s.lastBill.product===lot.product) return
  runScene(s,'sample',lot.product,{from:s.lastBill.product,serial:w?.serial,name:w?.name})
}

function rememberSale(s,order,bill) {
  const {product,estimate,actual}=order
  const {income,due}=bill
  const notes=s.runNotes
  if(!order.line&&notes?.sample?.product===product&&!notes.sold) {
    runScene(s,'sold',product,{lotId:order.lotId,customer:order.name,qty:order.qty,amount:income,due})
    if(order.spot) runScene(s,'paid',product)
  }

  // Compare the signed quote with this lot's cost, never with the whole month's expenses.
  if(!estimate||!Number.isFinite(actual)) return
  const margin=Math.round((income-actual-(order.spot?0:3))*100)/100
  if(margin<=-10&&estimate.income>estimate.cost) runScene(s,'loss',product,{margin})
  if(margin>0&&notes?.loss?.product===product&&s.time>notes.loss.time) runScene(s,'recovery',product,{margin})
}

// The first consignment has to arrive at the original works, not merely leave a subsidiary.
function rememberDelivery(s,t) {
  const source=s.runNotes?.supplier
  if(source&&t.from===source.site&&!t.to&&t.material===source.product) runScene(s,'arrival',t.material,{qty:t.qty})
}

// A legacy save first needs a whole month of observations. Tally completed units at both kinds of packing table.
function packedForRecord(s,product,w,order=s.job) {
  editionOutput(s,product,null,order?.product===product?order.modelKey:undefined)
  if(s.localPress?.fire!=null&&!s.incident&&!s.strike&&!s.trial&&!s.design) {
    fileBrief(s,'restart',{product,since:s.localPress.fire})
    delete s.localPress.fire
  }
  const book=s.packingBook
  if(book?.month!==s.month||s.trial||s.design) return
  const item=book.current[product]??={qty:0}
  item.qty++
  if(w) item.serial=w.serial
}
function recordLabel(e) {
  return 'Stammwerk · '+products[e.product].name+' · '+dateAt(e.month)+' · '+e.previous+' → '+e.qty
}
function closePackingBook(s,issue) {
  const book=s.packingBook??={month:s.month,current:{},best:{}}
  if(book.month===s.month) return
  let headline
  if(book.month===s.month-1) for(const [id,{qty,serial}] of Object.entries(book.current)) {
    const last=book.best[id],previous=last?.qty||0
    if(qty<=previous) continue
    const record=book.best[id]={product:+id,site:0,month:book.month,qty,previous,serial}
    if(!previous||qty-previous<Math.max(3,previous*.15)) continue
    if(!headline||qty-previous>headline.qty-headline.previous) headline=record
  }
  book.month=s.month
  book.current={}

  // Keep the true best even for a one-piece improvement. At most one front-of-desk notice per quarter.
  if(headline&&s.month-(book.reported??-3)>=3) {
    issue.packingRecord={...headline}
    book.reported=s.month
    celebrate(s,'Monatsrekord beim Verpacken · '+recordLabel(headline),'archive','record',headline.month)
  }
}

// Reuse a printed record only once, while it is still the best. The first invoice has its own anniversary.
function workshopAdvert(s,issue) {
  // Use one actual event from the previous month, at most once per quarter.
  const notes=s.runNotes
  if(notes&&!s.news[0]?.runColumn&&!s.news[1]?.runColumn) {
    const key=runColumns.find(k=>notes[k]?.month===s.month-1)
    if(key) issue.runColumn=key
  }

  const first=s.achievements?.invoice
  if(first&&first.month+12===s.month) issue.firstAd=true
  else {
    const old=s.news[5]?.packingRecord
    if(old&&!s.packingBook.advertised&&old.month===s.month-7&&s.packingBook.best[old.product]?.month===old.month) {
      issue.recordAd={...old}
      s.packingBook.advertised=true
    }
  }
}

function rememberWorkshop(s) {
  if(s.month!==240) return
  const memory=['door','stagger','product','invoice'].map(key=>s.achievements?.[key])
    .find(e=>e&&e.month<12)
  const veteran=freshSource(s.workers,w=>w.joined===0,w=>'worker/'+w.serial,recentSubjects(s))
  const e=noteAchievement(s,'anniversary',{product:memory?.product??s.foundingProduct??s.product,
    memory:memory?.key,serial:veteran?.serial,name:veteran?.name,joined:veteran?.joined})
  if(e) celebrate(s,'20 Jahre Stammwerk · '+(e.name||'Hilde Band'),'archive','anniversary')
}

// A worker can tell a story only about a deal they witnessed. Keep the true founding firm even after a later rename.
function markAcquisition(s,p) {
  if(!sites[p.id]||s.trial||s.design) return
  const spoken=recentSubjects(s)
  const neighbour=freshSource(s.network.plants,q=>q!==p&&!q.owned&&q.open&&!q.parent,firmVoice,spoken)
  const worker=freshSource(s.workers,w=>w.joined<=s.month,w=>'worker/'+w.serial,spoken)
  const site=siteFor(p)
  const other=s.network.plants.map(q=>q.changeover).filter(Boolean)
  const first=s.achievements?.invoice
  const supplier=site.product===undefined||site.product===9
  const suppliesFirst=supplier&&first&&worker?.joined<=first.month&&first.product===pactMaterial(p)
  if(supplier) runScene(s,'supplier',pactMaterial(p),{site:p.id,firm:site.name,owner:site.owner})
  const labour=suppliesFirst?'source':site.product===undefined?'supply':'sign'
  const rival=holding(p)===100?'all':'chair'
  p.changeover={month:s.month,office:rivalOffice(p),shares:holding(p),firm:site.name,
    companyName:s.identity?.companyName||'FACTORY AG',serial:worker?.serial,name:worker?.name,
    neighbour:neighbour&&siteFor(neighbour).owner,voice:neighbour&&firmVoice(neighbour),
    labour:other.some(e=>e.labour===labour)?undefined:labour,rival:other.some(e=>e.rival===rival)?undefined:rival}
}

// Only a firm that actually turned us away can ask for a meeting. Its own sales desk must have something to offer.
function pactMaterial(p) {
  const site=siteFor(p)
  return site.product===9?10:site.material
}
function wantsPact(s,p) {
  if(!p||s.lost||p.owned||!p.open||p.parent||p.offer||p.rival?.deal||p.rival?.trust< -3||activeAccord(s,p)) return false
  const refusal=visitRecord(s,p,'refusals')
  if(!(refusal<s.month)||!s.skills.includes(pactMaterial(p))) return false
  const access=visitAccess(s,p)
  return access.accepted&&!access.banned&&(holding(p)>=10||s.network.reputation>=50||access.carpet)
}
const invitationMonths=3
function pactCaller(s) {
  if(!s.visits?.refusals) return
  return s.network.plants.find(p=>{
    const card=rivalContact(s,p)
    return card?.invited>s.month-invitationMonths&&!card.reply&&wantsPact(s,p)
  })
}
function inviteOwner(s) {
  if(!s.visits?.refusals||s.trial||s.design||pactCaller(s)) return
  const p=freshSource(s.network.plants,p=>rivalContact(s,p)?.invited===undefined&&wantsPact(s,p),firmVoice,recentSubjects(s))
  if(!p) return
  rivalDesk(s,p).invited=s.month
  announce(s,siteFor(p).owner+' · Bittet um einen Termin','info','reception','invitation')
}

// Recheck the office, active offer and cash on every click, including a handover in the middle of a meeting.
function answerOwner(s,choice,office) {
  const p=pactCaller(s)
  if(!p||office!==rivalOffice(p)) return false
  const card=rivalContact(s,p)
  if(choice==='meet') card.met=true
  else if(choice==='decline') card.reply='declined'
  else if(choice==='agree'&&card.met&&negotiatePact(s,p,'pact')) card.reply='signed'
  else return false
  return true
}

// One callback per subject in the company history, spoken only by an actual packer in an existing conversation.
function recallRun(s,chat) {
  const book=s.packingBook
  if(!book||s.trial||s.design) return
  const present=e=>e&&e.month<s.month&&chat.people.some(w=>w.serial===e.serial)
  const first=s.achievements?.product
  if(!book.firstTalk&&present(first)) {
    chat.recollection={month:first.month,product:first.product,serial:first.serial}
    book.firstTalk=true
  } else if(!book.recordTalk) {
    const record=Object.values(book.best).find(e=>e.previous&&present(e))
    if(!record) return
    chat.recollection={...record}
    book.recordTalk=true
  }
}

// New state is bounded by the product catalogue and by the existing offices. Never infer events on load.
function validateMemories(s,fail) {
  const count=n=>Number.isSafeInteger(n)&&n>=0
  const month=m=>count(m)&&m<=s.month
  const serial=n=>n===undefined||count(n)&&n<s.serial
  const record=e=>e&&e.site===0&&count(e.product)&&!!products[e.product]&&month(e.month)&&
    count(e.previous)&&count(e.qty)&&e.qty>e.previous&&serial(e.serial)

  // Allow an older save to omit all scenes. Each callback needs its original dated event.
  const notes=s.runNotes
  if(notes!==undefined) {
    if(!notes||typeof notes!=='object'||Array.isArray(notes)) fail()
    const follows=(e,before)=>before&&e.product===before.product&&e.time>=before.time
    for(const [key,e] of Object.entries(notes)) {
      if(!runScenes.includes(key)||!month(e?.month)||!count(e.product)||!products[e.product]||
        !Number.isFinite(e.time)||e.time<0||e.time>s.time) fail()
      if(key==='sample'&&(!count(e.from)||!products[e.from]||e.from===e.product||
        !serial(e.serial)||e.name!==undefined&&typeof e.name!=='string')) fail()
      if(key==='sold'&&(!follows(e,notes.sample)||!count(e.amount)||!count(e.due)||e.due<e.month||
        !count(e.qty)||!e.qty||typeof e.customer!=='string')) fail()
      if(key==='paid'&&(!follows(e,notes.sold)||e.month<notes.sold.due)) fail()
      if(key==='loss'&&(!Number.isFinite(e.margin)||e.margin> -10)) fail()
      if(key==='recovery'&&(!follows(e,notes.loss)||!Number.isFinite(e.margin)||e.margin<=0)) fail()
      if(key==='supplier'&&(!count(e.site)||!sites[e.site]||!e.site||typeof e.owner!=='string'||typeof e.firm!=='string')) fail()
      if(key==='arrival'&&(!follows(e,notes.supplier)||!count(e.qty)||!e.qty)) fail()
    }
  }
  const b=s.packingBook
  if(b!==undefined) {
    if(!month(b?.month)||b.reported!==undefined&&!month(b.reported)) fail()
    if([b.firstTalk,b.recordTalk,b.advertised].some(flag=>flag!==undefined&&flag!==true)) fail()
    for(const entries of [b.best,b.current]) {
      if(!entries||typeof entries!=='object'||Array.isArray(entries)) fail()
      for(const [id,e] of Object.entries(entries)) {
        if(id!==String(+id)||!count(+id)||!products[id]||!count(e?.qty)||!serial(e.serial)) fail()
        if(entries===b.best&&(!record(e)||e.product!==+id)) fail()
      }
    }
  }
  for(const n of s.news) {
    for(const e of [n.packingRecord,n.recordAd]) if(e!==undefined&&!record(e)) fail()
    if(n.runColumn!==undefined&&(!runColumns.includes(n.runColumn)||
      notes?.[n.runColumn]?.month!==n.month-1)) fail()
    if(n.firstAd!==undefined&&n.firstAd!==true) fail()
  }
  for(const chat of s.conversations||[]) {
    const e=chat.recollection
    if(e!==undefined&&(!month(e?.month)||!count(e.product)||!products[e.product]||
      !chat.people.some(w=>w.serial===e.serial)||e.qty!==undefined&&!record(e))) fail()
  }
  const part=s.achievements?.thousand?.part
  if(part!==undefined&&(typeof part!=='string'||!Object.hasOwn(departments,part))) fail()
  const jubilee=s.achievements?.anniversary
  if(jubilee?.memory!==undefined&&!['door','stagger','product','invoice'].includes(jubilee.memory)) fail()
  for(const key of ['anniversary','thousand']) {
    const e=s.achievements?.[key]
    if(e&&(!serial(e.serial)||e.name!==undefined&&typeof e.name!=='string')) fail()
  }
  for(const p of s.network.plants) {
    const e=p.changeover
    if(e!==undefined&&(!month(e?.month)||!serial(e.serial)||typeof e.office!=='string'||!validName('companyName',e.companyName)||
      !count(e.shares)||e.shares<51||e.shares>100||typeof e.firm!=='string'||
      [e.name,e.neighbour,e.voice].some(t=>t!==undefined&&typeof t!=='string'))) fail()
  }
}
