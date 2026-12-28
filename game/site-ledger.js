'use strict'

// Estimate one full batch before the first sale. Land, turnkey buildings and shares are separate investments.
function siteStartup(s,site,p=null) {
  const halls=p?activeHalls(s,p):1
  const monthly=site.fee*halls,qty=site.lot*halls,m=site.material
  const stock=p?.stock[m]||0
  if(site.product===undefined) {
    const metal=m?Math.min(qty,p?.stock[0]||0):0
    return {monthly,startup:monthly+Math.ceil(qty*supplierUnitCost(m)-metal*.92)}
  }
  const kits=qty-Number(!!p?.started)
  const tool=plantUnitFee(site.product)
  const costs=Math.min(stock,kits)*tool+Math.max(0,kits-stock)*(tool+s.materials[m])
  return {monthly,startup:monthly+bankAmount(costs)}
}

// The journal is in booked cents. Observations begin at control, never at the plant's founding.
function siteManager(p) {
  return p.director?directorName(siteFor(p)):''
}
function newSiteMonth(s,p) {
  return {month:s.month,sales:0,savings:0,costs:0,freight:0,salary:0,director:siteManager(p),uses:[]}
}

// Compare on the simulation clock. Accumulated day fractions can drift even at an exact tick.
function fullSiteMonth(month,since) {
  return Math.round((since-month*MONTH)*secondsPerDay/step)<=0
}
function siteRun(s,p,since=s.time) {
  if(!p?.owned||holding(p)<51||s.trial||s.design||s.lost) return
  const ledger=s.siteLedger??={serial:0,sites:{},home:[]}
  const run=ledger.sites[p.id]??={site:p.id,epoch:++ledger.serial,controlledSince:since,output:0,
    stock:[],months:[],current:newSiteMonth(s,p)}
  if(run.current.month!==s.month) {
    const r=run.current
    if(r.month===s.month-1&&fullSiteMonth(r.month,run.controlledSince)) {
      run.months.push(r)
      if(run.months.length>3) run.months.shift()
    } else run.months=[]
    run.current=newSiteMonth(s,p)
  }

  // Replacing a director without a gap preserves the run. Even one owner-run day breaks it.
  if(p.director) {
    if(run.offSince!==undefined&&run.offSince<s.time) run.managedSince=s.time
    run.managedSince??=s.time
    delete run.offSince
    run.current.director=siteManager(p)
  } else if(run.managedSince!==undefined) run.offSince??=s.time
  return run
}

// Savings are analytical only. Never send them through book(), the tax return or the market report.
function postSite(s,id,cents,kind) {
  if(!id||!cents) return
  const field=kind==='sale'?'sales':kind==='freight'?'freight':kind==='payroll'?'salary':
    cashKinds[kind][0]==='expense'?'costs':null
  if(!field) return
  const run=siteRun(s,plantAt(s,id))
  if(run) run.current[field]+=field==='sales'?cents:-cents
}

function siteStatement(r) {
  const {month,sales,savings,costs,freight,salary,director,uses}=r
  return {month,sales:sales/100,savings:savings/100,costs:costs/100,freight:freight/100,salary:salary/100,director,
    uses:uses.map(u=>({...u})),net:(sales+savings-costs-freight-salary)/100}
}
function siteTotal(rows) {
  return rows.length===3?bankAmount(rows.reduce((sum,r)=>sum+r.net,0)):null
}

// Mark ranges in the actual bin. Unmarked gaps are bought or inherited goods, key -1 is finished stock.
function observeSiteOutput(s,p,key,qty) {
  const run=siteRun(s,p)
  if(!run||!qty) return
  const at=(key<0?p.finished:p.stock[key])-qty
  const tail=run.stock.at(-1)
  if(tail&&!tail.shipment&&tail.key===key&&tail.at+tail.qty===at) tail.qty+=qty
  else run.stock.push({key,at,qty})
  run.output+=qty
}

function takeSiteStock(s,id,key,qty,target,slots,offset=0) {
  if(!qty||!s.siteLedger||s.trial||s.design||s.lost) return 0
  const stock=id?s.siteLedger.sites[id]?.stock:s.siteLedger.home
  if(!stock?.length) return 0
  let made=0
  for(let i=0;i<stock.length;) {
    const item=stock[i]
    if(item.key!==key) {i++;continue}

    // On a mixed load only the marked positions prove consumption, even across a gap in the bin.
    const at=item.at
    if(item.slots) item.slots=item.slots.filter(pos=>pos>=qty).map(pos=>pos-qty)
    const used=item.slots?item.qty-item.slots.length:Math.min(item.qty,Math.max(0,qty-at))
    item.at=item.slots?.[0]??Math.max(0,at-qty)
    item.qty-=used
    if(item.qty) i++
    else stock.splice(i,1)
    if(!used) continue
    if(!item.shipment) {
      made+=used
      if(slots) for(let j=0;j<used;j++) slots.push(offset+at+j)
    } else if(target!==undefined) useSiteInput(s,item.shipment,used,target)
  }
  return made
}

function siteLot(s,p,material,qty,to=null,type=null) {
  if(!qty) return
  const run=siteRun(s,p)
  if(!run) return
  return {lot:++s.siteLedger.serial,epoch:run.epoch,from:p.id,to,type,product:siteFor(p).product??material,
    material,qty,consumed:0,stage:to===null?'paid':'loaded'}
}

// Keep the positions of locally made goods only on mixed loads. The sawmill loads finished boards first.
function loadSiteLot(s,trip,boards) {
  const {from,to,material,qty,type}=trip,slots=[]
  takeSiteStock(s,from,-1,boards,undefined,slots)
  takeSiteStock(s,from,material,qty-boards,undefined,slots,boards)
  if(!slots.length) return
  trip.shipment=siteLot(s,plantAt(s,from),material,slots.length,to,type)
  trip.shipment.capacity=tripLimit(trip)
  if(slots.length<qty) trip.shipment.slots=slots
}
function receiveSiteLot(s,trip) {
  const t=trip.shipment
  if(!t||s.trial||s.design||s.lost) return
  delete trip.shipment
  const ledger=s.siteLedger
  if(ledger?.sites[t.from]?.epoch!==t.epoch) return
  const stock=t.to?siteRun(s,plantAt(s,t.to))?.stock:ledger.home
  if(!stock) return
  t.stage='received'

  // Translate truck positions to bin positions. Older saves only marked the tail of the load.
  const end=depot(s,t.to).stock[t.material]
  const item={key:t.material,at:end-t.qty,qty:t.qty,shipment:t}
  if(t.slots) {
    item.slots=t.slots.map(pos=>end-trip.qty+pos)
    item.at=item.slots[0]
    delete t.slots
  }
  stock.push(item)
}

function siteFacts(p,run) {
  return {...careerSite(p),controlledSince:run.controlledSince}
}
function deliveredSiteLot(s,p,t) {
  const run=s.siteLedger.sites[p.id]
  if(run.delivery?.lot===t.lot) run.delivery={...t}
  if(run.delivery||t.to!==null&&t.to!==0) return
  run.delivery={...t}
  checkSiteLedger(s)
}
function paidSiteLot(s,p,material,qty,revenue) {
  if(!(qty&&revenue>0)||s.siteLedger?.sites[p.id]?.delivery) return
  const t=siteLot(s,p,material,qty)
  if(t) deliveredSiteLot(s,p,t)
}

function useSiteInput(s,t,qty,target) {
  const p=plantAt(s,t.from),run=siteRun(s,p)
  if(run?.epoch!==t.epoch) return
  const m=t.material
  const price=t.to?s.materials[m]:s.embargo===s.vendor?null:offer(s,m)
  const quote=s.available[m]>0&&Number.isFinite(price)&&price>0?price:null
  const row=run.current,last=row.uses.at(-1)
  const prior=last?.lot===t.lot&&last.quote===quote?last.qty:0
  if(prior) last.qty+=qty
  else row.uses.push({lot:t.lot,to:t.to,material:m,qty,quote})
  const saved=quote===null?0:Math.round(quote*(qty+prior)*100)-Math.round(quote*prior*100)
  row.savings+=saved
  t.stage='consumed'
  t.target=target
  t.consumed+=qty
  t.quote=quote
  t.saving=bankAmount((t.saving||0)+saved/100)
  if(!careerDone(s,'chain')) careerFirst(s,'chain',{...siteFacts(p,run),shipment:{...t}})
  deliveredSiteLot(s,p,t)
}

// Find a real truck or a real bin. A scheduled service alone has no output to follow.
function pendingSiteLot(s,id,to) {
  const matches=t=>t&&(id===undefined||t.from===id)&&(to===undefined||t.to===to)&&
    s.siteLedger.sites[t.from]?.epoch===t.epoch
  for(const stock of [s.siteLedger.home,...Object.values(s.siteLedger.sites).map(r=>r.stock)]) {
    const item=stock.find(r=>matches(r.shipment))
    if(item) return item.shipment
  }
  return s.network.trips.find(t=>matches(t.shipment))?.shipment||null
}
function chainProgress(s) {
  return s.achievements?.chain?.shipment||(s.siteLedger?pendingSiteLot(s):null)
}
function siteProgress(s,id=s.siteLedger?.second) {
  const run=s.siteLedger?.sites[id],p=plantAt(s,id)
  if(!run||!p?.owned||holding(p)<51) return null
  const months=run.months.map(siteStatement)
  const director=siteManager(p)
  const managedMonths=director?months.filter(r=>r.director&&fullSiteMonth(r.month,run.managedSince)):[]
  const shipment=run.delivery||pendingSiteLot(s,id,0)
  return {...siteFacts(p,run),output:run.output,shipment,delivery:run.delivery||null,months,total:siteTotal(months),
    director,managedMonths,managedTotal:siteTotal(managedMonths)}
}
function managedSites(s) {
  return allPlants(s).filter(p=>p.owned&&p.open&&p.director).map(p=>siteProgress(s,p.id)).filter(Boolean)
}

// Stock survives a change of ownership, but its former provenance cannot be used for credit.
function detachSite(s,id) {
  const b=s.siteLedger
  if(!b?.sites[id]) return
  delete b.sites[id]
  if(b.second===id) delete b.second
  for(const t of s.network.trips) if(t.from===id) delete t.shipment
  const keep=r=>r?.shipment?.from!==id
  if(Array.isArray(b.home)) b.home=b.home.filter(keep)
  for(const other of Object.values(b.sites)) if(Array.isArray(other?.stock)) other.stock=other.stock.filter(keep)
}

function checkSiteLedger(s) {
  if(s.trial||s.design||s.lost) return
  for(const p of allPlants(s)) {
    const run=siteRun(s,p)
    if(!run) {
      detachSite(s,p.id)
      continue
    }
    if(!p.open||activeHalls(s,p)<1) continue
    s.siteLedger.second??=p.id
    if(s.siteLedger.second!==p.id) continue
    if(!careerDone(s,'secondSite')) careerFirst(s,'secondSite',siteFacts(p,run))
    if(!run.delivery) continue
    if(!careerDone(s,'siteDelivery')) {
      // The first delivery and the supply chain can share one physical lot and one newspaper story.
      const chain=s.achievements?.chain
      const eventId=chain?.shipment?.lot===run.delivery.lot?chain.eventId:undefined
      careerFirst(s,'siteDelivery',{...siteFacts(p,run),shipment:run.delivery,eventId})
    }
    if(run.months.length===3&&!careerDone(s,'siteProfit')) {
      const months=run.months.map(siteStatement),amount=siteTotal(months)
      if(amount>0) careerFirst(s,'siteProfit',{...siteFacts(p,run),months,amount})
    }
  }
  if(!s.siteLedger||careerDone(s,'managedPair')) return
  const winners=managedSites(s).filter(r=>r.managedTotal>0)
  if(winners.length>=2) {
    const pair=winners.slice(0,2).map(({site,works,product,raw,director,managedMonths,managedTotal})=>
      ({site,works,product,raw,director,months:managedMonths,amount:managedTotal}))
    careerFirst(s,'managedPair',{pair})
  }
}

// Legacy books lack both ownership intervals and the origin of their inventory. Start observing now.
function restoreSiteLedger(s,fail) {
  const b=s.siteLedger
  if(b===undefined) {
    for(const p of allPlants(s)) if(p.owned) siteRun(s,p)
    return
  }
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  const serial=n=>natural(n)&&n>0&&n<=b.serial
  const time=t=>Number.isFinite(t)&&t>=0&&t<=s.time
  const record=r=>r&&typeof r==='object'&&!Array.isArray(r)
  if(!record(b)||!natural(b.serial)||!record(b.sites)||b.second!==undefined&&(!natural(b.second)||!b.sites[b.second])) fail()

  // A successor at an existing address must not inherit the previous operator's accounting.
  for(const p of allPlants(s)) if(!p.owned) detachSite(s,p.id)

  // A trace may be on one truck or in one bin. A dated delivery snapshot is never spendable stock.
  const lots=new Set()
  function validShipment(t,to,stage,snapshot=false) {
    if(!record(t)||!serial(t.lot)||!natural(t.from)||!t.from||!serial(t.epoch)||t.to!==to||t.stage!==stage||
      !natural(t.material)||!products[t.material]||!natural(t.product)||!products[t.product]||
      !natural(t.qty)||!t.qty||!natural(t.consumed)||t.consumed>t.qty) return false
    const source=b.sites[t.from]
    if(stage==='paid') return snapshot&&to===null
    if(stage==='consumed'&&(!t.consumed||!natural(t.target)||!products[t.target])) return false
    if(snapshot) return to===0

    // The carrier may have been sold. Older waybills recorded only the vehicle type.
    const limits=t.type?motorTypes.fleet.loads:[vehicles[0].lot]
    const capacity=t.capacity===undefined?limits.at(-1):t.capacity
    if(!source||source.epoch!==t.epoch||lots.has(t.lot)||!natural(t.type)||!vehicles[t.type]||!limits.includes(capacity)||t.qty>capacity||
      t.from===to||pactMaterial(plantAt(s,t.from))!==t.material) return false
    lots.add(t.lot)
    return true
  }
  function validSlots(slots,qty,size) {
    return Array.isArray(slots)&&slots.length===qty&&slots.every((pos,i)=>
      natural(pos)&&pos<size&&(!i||pos>slots[i-1]))
  }
  function validateBin(id,bin) {
    if(!Array.isArray(bin)) fail()
    const next=new Map(),d=depot(s,id)
    for(const r of bin) {
      if(!record(r)||!natural(r.qty)||!r.qty||!natural(r.at)||r.at<(next.get(r.key)||0)||
         !(r.key===-1&&id&&stagedWorkshop(d)||natural(r.key)&&products[r.key])||
         r.at+r.qty>(r.key===-1?d.finished:d.stock[r.key])) fail()
      if(r.slots!==undefined&&(!r.shipment||!validSlots(r.slots,r.qty,d.stock[r.key])||r.slots[0]!==r.at)) fail()
      next.set(r.key,r.slots?r.slots.at(-1)+1:r.at+r.qty)
      if(r.shipment) {
        const t=r.shipment
        if(!validShipment(t,id,t.consumed?'consumed':'received')||r.key!==t.material||r.qty+t.consumed>t.qty) fail()
      } else if(!id||r.key!==(stagedWorkshop(d)?-1:siteFor(d).material)) fail()
    }
  }
  for(const [id,r] of Object.entries(b.sites)) {
    const p=plantAt(s,+id)
    if(!record(r)||!p?.owned||r.site!==p.id||id!==String(r.site)||!serial(r.epoch)||!time(r.controlledSince)||
       !natural(r.output)||!Array.isArray(r.months)||r.months.length>3||!record(r.current)||
       !natural(r.current.month)||r.current.month>s.month||r.started!==undefined&&(!p.started||r.started!==true)||
       r.managedSince!==undefined&&!time(r.managedSince)||r.offSince!==undefined&&!time(r.offSince)||
       r.delivery!==undefined&&(!validShipment(r.delivery,r.delivery?.to,r.delivery?.to===null?'paid':'consumed',true)||
         r.delivery.from!==p.id||r.delivery.epoch!==r.epoch)) fail()
    validateBin(r.site,r.stock)
    let month=r.current.month-r.months.length
    for(const row of [...r.months,r.current]) {
      if(!record(row)||row.month!==month++||!natural(row.month)||typeof row.director!=='string'||
         ![row.sales,row.costs,row.salary,row.freight,row.savings].every(Number.isSafeInteger)||!Array.isArray(row.uses)) fail()
      let savings=0
      for(const u of row.uses) {
        if(!record(u)||!serial(u.lot)||!natural(u.to)||!addresses[u.to]||!natural(u.material)||!products[u.material]||
          !natural(u.qty)||!u.qty||u.quote!==null&&(!Number.isFinite(u.quote)||u.quote<=0)) fail()
        savings+=Math.round(u.qty*u.quote*100)
      }
      if(row.savings!==savings) fail()
    }
  }
  validateBin(0,b.home)
  for(const t of s.network.trips) if(t.shipment!==undefined) {
    const lot=t.shipment
    if(t.returning||!validShipment(lot,t.to,'loaded')||lot.from!==t.from||lot.material!==t.material||
      lot.type!==t.type||lot.qty>t.qty||lot.capacity!==undefined&&lot.capacity!==tripLimit(t)||
      lot.slots!==undefined&&!validSlots(lot.slots,lot.qty,t.qty)) fail()
  }
}
