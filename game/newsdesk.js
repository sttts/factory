'use strict'

// Reuse the dated records from every desk. Subject keys never depend on the displayed language.
// Someone who just spoke on the floor or went upstairs needn't give this month's interview as well.
function deskSubject(topic,ref,subject) {
  if(topic.startsWith('rivals.')) return 'firm/'+ref+'/'+subject
  if(['staff.sick','staff.visitor','staff.training','staff.applicant'].includes(topic)) return 'worker/'+ref
  if(topic.startsWith('orders.')&&subject) return 'customer/'+subject
  return topic+'/'+(subject||ref)
}
function recentSubjects(s) {
  const spoken=new Map()
  function remember(key,month) {
    if(s.month-month<12&&month>(spoken.get(key)??-1)) spoken.set(key,month)
  }
  for(const e of [s.achievements?.thousand,s.achievements?.anniversary,...s.network.plants.map(p=>p.changeover)]) {
    if(e?.serial!==undefined) remember('worker/'+e.serial,e.month)
    if(e?.voice) remember(e.voice,e.month)
  }
  for(const entry of s.chronicle||[]) {
    if(entry.serial!==undefined) remember('worker/'+entry.serial,entry.month)
    else if(entry.site) remember('firm/'+entry.site+'/'+entry.name+' · '+entry.firm,entry.month)
    else if(entry.name) remember('customer/'+entry.name,entry.month)
  }
  for(const n of s.news.slice(0,12)) if(n.author&&n.month<s.month) remember('worker/'+n.author.serial,n.month)
  for(const c of s.conversations||[]) {
    for(const speaker of c.people) remember('worker/'+speaker.serial,Math.floor(c.time/MONTH))
  }
  if(s.briefings?.current) remember('worker/'+s.briefings.current.serial,s.month)
  for(const note of s.hilde?.history||[]) {
    const topic=hildeLines.get(note.id).topic
    remember(deskSubject(topic,note.ref,note.subject),note.month)
  }
  return spoken
}

function firmVoice(p) {
  const site=siteFor(p)
  return 'firm/'+p.id+'/'+site.owner+' · '+site.name
}

// A genuine witness always wins. Among equally qualified sources prefer one who has not spoken recently.
function freshSource(list,match,key,spoken,start=0) {
  let oldest,month=Infinity
  for(let i=0;i<list.length;i++) {
    const item=list[(i+start)%list.length]
    if(!match(item)) continue
    const when=spoken.get(key(item))
    if(when===undefined) return item
    if(when<month) {month=when;oldest=item}
  }
  return oldest
}

// Keep numerical comparisons and links to the original applications. Events have their own reporting
// in the headline, local column or chronicle. Never print an alert such as "details in the paper".
function paperNotices(s) {
  const printed=new Set()
  const letters=s.applicants.filter(w=>w.joined===s.month).length
  for(const {text,time} of s.messages) {
    if(time<=(s.month-1)*MONTH) break
    if(/^(Löhne|Steuern) · /.test(text)) printed.add(text)

    // Individual replies share one headcount in print, leaving room for payroll and taxes.
    if(/^\d+ neue Bewerbungen$|^Neue Bewerbung · /.test(text)) printed.add(letters>1?letters+' neue Bewerbungen':text)
  }
  return [...printed].slice(0,3)
}

// Once printed, a column carries the byline, product, prices and comparison it actually used.
const deskStories=new Map()
function column(id,writer,route,eligible,after,delay) {
  deskStories.set(id,{id,writer,route,eligible,after,delay})
}
column('loan','forecast','bank',s=>s.baseRate<5)
column('cost','finance','bank',s=>s.baseRate>=5)
column('boom','trade','product',s=>s.demand>1)
column('small','trade','product',s=>s.demand<1)
column('stock','trade','market',s=>s.stock[s.product]>0)
column('local','trade','region',s=>s.network.plants.some(p=>p.open&&!p.owned))
column('shift','floor','crew',s=>s.workers.length>=10)
column('family','floor','crew',s=>s.workers.length<10)
column('press','advert','production',s=>s.month>1)
column('branch','finance','region',s=>s.network.plants.some(p=>p.owned))
column('railway','floor','rail',s=>s.rail?.received>0)
column('port','trade','water',s=>hasDock(s))
column('patent','science','patents',s=>s.patents?.lawyers>0)
column('lab','science','lab',s=>s.completedResearch!=null)
column('listing','finance','exchange',s=>!!s.listing)
column('buffet','floor','canteen',s=>s.dinner?.month===s.month-1)

// A forecast is a prediction, a reply needs the earlier article, and a resale needs the actual advertisement.
column('dearer','forecast','bank',(s,old)=>s.baseRate>old.rate,'loan',4)
column('cheaper','forecast','bank',(s,old)=>s.baseRate<=old.rate,'loan',4)
column('mortgage','reader','bank',()=>true,'cost',2)
column('dispatch','reader','order',()=>true,'boom',3)
column('pair','reader','clients',()=>true,'small',2)
column('pallet','reader','storage',()=>true,'stock',5)
column('sign','reader','region',()=>true,'local',6)
column('badge','reader','crew',()=>true,'shift',3)
column('bell','reader','crew',()=>true,'family',3)
column('used','advert','production',()=>true,'press',48)
column('stationery','reader','region',()=>true,'branch',6)
column('whistle','reader','rail',()=>true,'railway',2)
column('gull','reader','water',()=>true,'port',2)
column('drawer','reader','patents',()=>true,'patent',4)
column('prototype','reader','lab',()=>true,'lab',8)
column('proxy','reader','exchange',()=>true,'listing',12)
column('plate','reader','canteen',()=>true,'buffet',3)

// No additional paper alerts. Every second month is left to ordinary local news.
function pressColumn(s) {
  if(s.month%2===0) return
  const printed=new Map()
  for(const n of s.news) if(n.column) printed.set(n.column.id,n.column)
  if(printed.size>=deskStories.size-1) return
  const options=[]
  for(const r of deskStories.values()) {
    if(printed.has(r.id)) continue
    const old=printed.get(r.after)
    if(r.after&&(!old||s.month-old.month<r.delay)) continue
    if(r.after==='loan'&&(printed.has('cheaper')||printed.has('dearer'))) continue
    if(r.eligible(s,old)) options.push({r,old})
  }
  if(!options.length) return
  const replies=options.filter(o=>o.old)
  const pool=replies.length&&s.month%4===3?replies:options
  const last=s.news.slice(0,8).find(n=>n.column)?.column
  const writer=deskStories.get(last?.id)?.writer
  const fresh=pool.filter(o=>o.r.writer!==writer)
  const choices=fresh.length?fresh:pool
  const {r,old}=choices[(s.month*7+printed.size)%choices.length]
  const product=old?.product??s.product
  return {id:r.id,month:s.month,product,rate:s.baseRate,price:s.materials[product],
    demand:Math.round(s.demand*100),...(old?{source:old.month}:{})}
}

function validateColumn(n,fail) {
  if(n.local!==undefined&&!(Number.isInteger(n.local)&&n.local>=0&&n.local<localQuips.length)&&!['strike','jam','fire'].includes(n.local)) fail()
  if(n.column===undefined) return
  const c=n.column,r=deskStories.get(c?.id)
  if(!r||c.month!==n.month||!Number.isInteger(c.product)||!products[c.product]||
    !Number.isFinite(c.rate)||!Number.isFinite(c.price)||!Number.isFinite(c.demand)||
    (r.after?(!Number.isInteger(c.source)||c.source<0||c.source>=c.month):c.source!==undefined)) fail()
}
