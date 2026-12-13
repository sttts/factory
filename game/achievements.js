'use strict'

// One immutable snapshot per first, local to this company. A forecast never earns a souvenir.
const achievementKeys=new Set(['product','pallet','invoice','receipt','premium','missed','door','stagger','relief',
  'regular','profit','brand','automatic','lead','stake','control','director','magnate','thousand','anniversary'])
let onAchievement
function noteAchievement(s,key,facts={}) {
  if(s.trial||s.design||s.lost||!achievementKeys.has(key)||s.achievements?.[key]) return
  const event={key,time:s.time,month:s.month,site:0,companyName:s.identity?.companyName||'FACTORY AG',
    directorName:s.identity?.directorName,product:s.product,customer:s.job?.name||'',...facts}
  const events=s.achievements??={}
  events[key]=event
  onAchievement?.(s,event)
  return event
}

// Older companies retain their existing shipment history. Never restage a first on load.
function firstPack(s,worker) {
  rememberSwitch(s,worker)
  if(s.packed||s.delivered||s.lift.load||s.lineLog?.loaded||s.deliveries||s.totalSales) return
  const table=worker&&s.posts[4]===worker.serial?2:1
  noteAchievement(s,'product',{...modelFields(s.job),qty:1,serial:worker?.serial,name:worker?.name,table})
}
function firstPallet(s,qty) {
  if(!qty||s.delivered||s.lineLog.loaded||s.deliveries||s.totalSales) return
  const worker=employee(s,7)||employee(s,6)
  noteAchievement(s,'pallet',{...modelFields(s.job),qty,serial:worker?.serial,name:worker?.name})
}

// Match the first invoice to the actual receivable, even when two customers pay in the same month.
function firstInvoice(s,order,amount,due) {
  if(s.deliveries||s.totalSales) return
  const invoice=noteAchievement(s,'invoice',{...modelFields(order),customer:order.customer||order.name,
    product:order.product,qty:order.qty,line:order.line||0,amount,due})
  if(invoice&&order.spot) firstPayment(s,invoice)
  return invoice
}
function firstPayment(s,invoice) {
  noteAchievement(s,'receipt',{...modelFields(invoice),product:invoice.product,customer:invoice.customer,qty:invoice.qty,
    amount:invoice.amount,due:invoice.due,invoiceMonth:invoice.month,line:invoice.line})
}
function receiptForInvoice(s,a) {
  const matches=e=>e&&e.time===a.since&&e.customer===a.name&&e.product===a.product&&e.due===a.month&&e.amount===a.amount
  const invoice=s.achievements?.invoice
  if(matches(invoice)) firstPayment(s,invoice)
  if(matches(s.runNotes?.sold)) runScene(s,'paid',a.product)
}

// Accept only known, dated events and an optional bounded snapshot from the local canvas.
function restoreAchievements(s) {
  const events=s.achievements
  if(!events||typeof events!=='object'||Array.isArray(events)) {
    delete s.achievements
    return
  }
  for(const [key,e] of Object.entries(events)) {
    if(!achievementKeys.has(key)||e?.key!==key||!Number.isFinite(e.time)||e.time<0||e.time>s.time||
      !Number.isSafeInteger(e.month)||e.month<0||e.month>s.month||!validName('companyName',e.companyName)||
      e.directorName!==undefined&&!validName('directorName',e.directorName)||
      !Number.isSafeInteger(e.product)||!products[e.product]||typeof e.customer!=='string') {
      delete events[key]
      continue
    }
    if(e.photo!==undefined&&(key!=='invoice'||typeof e.photo!=='string'||e.photo.length>49152||
      !/^data:image\/(?:jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(e.photo))) delete e.photo
  }
}
