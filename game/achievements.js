'use strict'

// One immutable snapshot per first, local to this company. A forecast never earns a souvenir.
const achievementKeys=new Set(['product','pallet','invoice','receipt','premium','missed','door','stagger','relief',
  'thousand','anniversary'])
let onAchievement
function noteAchievement(s,key,facts={}) {
  if(s.trial||s.design||s.lost||!knownAchievement(key)||s.achievements?.[key]) return
  const event={key,time:s.time,month:s.month,site:0,companyName:s.identity?.companyName||'FACTORY AG',
    directorName:s.identity?.directorName,product:s.product,customer:s.job?.name||'',...facts}
  const opening=s.achievements?.secondSite
  const ribbon=(key==='control'||key==='branch')&&opening?.site===event.site&&opening?.time===event.time
  const id=ribbon?opening.eventId:occasionId(key,event)
  if(id) event.eventId=id
  const events=s.achievements??={}
  events[key]=event
  reportCertificate(s,event)
  closingChecks.delete(s)
  onAchievement?.(s,event)
  return event
}

// Older companies retain their existing shipment history. Never restage a first on load.
function firstPack(s,worker) {
  rememberSwitch(s,worker)
  if(s.packed||loadedMain(s)||s.lift.load||s.lineLog?.loaded||s.deliveries||s.totalSales) return
  const table=worker&&s.posts[4]===worker.serial?2:1
  const lot=dispatchLot(s)
  noteAchievement(s,'product',{...modelFields(lot),product:lot.product,customer:lot.name,qty:1,serial:worker?.serial,name:worker?.name,table})
}
function firstPallet(s,qty) {
  if(!qty||loadedMain(s)||s.lineLog.loaded||s.deliveries||s.totalSales) return
  const worker=employee(s,7)||employee(s,6)
  const lot=dispatchLot(s)
  noteAchievement(s,'pallet',{...modelFields(lot),product:lot.product,customer:lot.name,qty,serial:worker?.serial,name:worker?.name})
}

// Match the first invoice to the actual receivable, even when two customers pay in the same month.
function firstInvoice(s,order,amount,due) {
  if(s.deliveries||s.totalSales) return
  const invoice=noteAchievement(s,'invoice',{...modelFields(order),lotId:order.lotId,customer:order.customer||order.name,
    product:order.product,qty:order.qty,line:order.line||0,amount,due})
  if(invoice&&order.spot) firstPayment(s,invoice)
  return invoice
}
function firstPayment(s,invoice) {
  noteAchievement(s,'receipt',{...modelFields(invoice),lotId:invoice.lotId,product:invoice.product,customer:invoice.customer,qty:invoice.qty,
    amount:invoice.amount,due:invoice.due,invoiceMonth:invoice.month,line:invoice.line})
}
function receiptForInvoice(s,a) {
  const same=(e,r)=>e.time===r.since&&e.customer===r.name&&e.product===r.product&&e.due===r.month&&e.amount===r.amount
  const matches=e=>e&&same(e,a)&&(e.lotId?e.lotId===a.lotId:s.accounts.filter(r=>same(e,r)).length<=1)
  const invoice=s.achievements?.invoice
  if(matches(invoice)) firstPayment(s,invoice)
  if(matches(s.runNotes?.sold)) runScene(s,'paid',a.product)
}

// Packing witnesses retain their original names and line numbers after retirement or a remodel.
function validDuoPack(p,time) {
  return Number.isSafeInteger(p?.product)&&products[p.product]&&Number.isSafeInteger(p.line)&&p.line>=0&&
    Number.isSafeInteger(p.serial)&&p.serial>=0&&typeof p.name==='string'&&p.name.length>0&&
    Number.isFinite(p.started)&&p.started>=0&&Number.isFinite(p.time)&&p.time>=p.started&&p.time<=time
}
function validDuoEvent(e) {
  if(e.site!==0||!Array.isArray(e.packs)||e.packs.length!==2) return false
  const [a,b]=e.packs
  return validDuoPack(a,e.time)&&validDuoPack(b,e.time)&&a.line!==b.line&&a.product!==b.product&&
    a.product===e.product&&a.time>=b.started&&b.time===e.time
}

function knownAchievement(key) {
  return achievementKeys.has(key)||Object.hasOwn(careerTitles,key)
}

// Accept only known, dated events and an optional bounded snapshot from the local canvas.
function restoreAchievements(s) {
  const events=s.achievements
  if(!events||typeof events!=='object'||Array.isArray(events)) {
    delete s.achievements
    return
  }
  for(const [key,e] of Object.entries(events)) {
    if(!knownAchievement(key)||e?.key!==key||!Number.isFinite(e.time)||e.time<0||e.time>s.time||
      !Number.isSafeInteger(e.month)||e.month<0||e.month>s.month||!validName('companyName',e.companyName)||
      e.directorName!==undefined&&!validName('directorName',e.directorName)||
      !Number.isSafeInteger(e.product)||!products[e.product]||typeof e.customer!=='string'||key==='duo'&&!validDuoEvent(e)) {
      if(key==='duo') for(const lot of [s.runout,s.job,...s.lines]) if(lot) delete lot.duoPack
      delete events[key]
      continue
    }
    if(e.photo!==undefined&&(key!=='invoice'||typeof e.photo!=='string'||e.photo.length>49152||
      !/^data:image\/(?:jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(e.photo))) delete e.photo
  }
}
