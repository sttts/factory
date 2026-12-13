'use strict'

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
  const {r,old}=pool[(s.month*7+printed.size)%pool.length]
  const product=old?.product??s.product
  return {id:r.id,month:s.month,product,rate:s.baseRate,price:s.materials[product],
    demand:Math.round(s.demand*100),...(old?{source:old.month}:{})}
}

function validateColumn(n,fail) {
  if(n.column===undefined) return
  const c=n.column,r=deskStories.get(c?.id)
  if(!r||c.month!==n.month||!Number.isInteger(c.product)||!products[c.product]||
    !Number.isFinite(c.rate)||!Number.isFinite(c.price)||!Number.isFinite(c.demand)||
    (r.after?(!Number.isInteger(c.source)||c.source<0||c.source>=c.month):c.source!==undefined)) fail()
}
