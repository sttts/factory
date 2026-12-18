'use strict'

// Compare outside sales for one calendar month. The competition's works belong to the
// company recorded when the volume was booked, even after a merger or a takeover.
function marketLeadMonth(s,product,month) {
  const m=s.volumes?.find(entry=>entry.month===month)
  if(!m||m.incomplete) return
  const qty=(m.main[product]||0)+(m.branches[product]||0)
  const firms=new Map()
  let unknown=m.local[product]||0
  for(const [id,n] of Object.entries(m.sources?.[product]||{})) {
    const owner=m.owners?.[id]??+id
    firms.set(owner,(firms.get(owner)||0)+n)
    unknown-=n
  }

  // Use the same estimate as Market shares. An old unsplit local total can only
  // prove a lead if even the entire total is smaller than the company's sales.
  let units=Math.max(0,(m.outside[product]||0)-qty),site=0,rival='Auswärtige Anbieter'
  if(unknown>units) {units=unknown;rival='Andere Werke am Ort'}
  for(const [id,n] of firms) {
    if(n<=units) continue
    const p=plantAt(s,id)
    units=n
    site=id
    rival=p?siteFor(p).name:'Andere Werke am Ort'
  }
  return {month,qty,rival,site,units,gap:qty-units}
}

// A sale stays eligible through a changeover. Knowing a recipe alone is not production.
function marketLeadProducts(s) {
  const ids=new Set([s.product])
  for(const line of s.lines) ids.add(line.product)
  for(const p of allPlants(s)) {
    if(!p.owned) continue
    const {product}=siteFor(p)
    if(product!=null) ids.add(product)
  }
  for(const m of s.volumes||[]) {
    if(m.month<s.month-3) break
    for(const book of [m.main,m.branches]) for(const id of Object.keys(book)) if(book[id]) ids.add(+id)
  }
  return [...ids]
}

// Stop at the first missing statement, loss, tie or zero. Never count the open month.
function marketLeadRun(s,product) {
  const races=[]
  for(let i=1;i<=3;i++) {
    const result=marketLeadMonth(s,product,s.month-i)
    if(!result||result.gap<=0) break
    races.unshift(result)
  }
  return races
}
function marketLeadCount(s,product=marketLeadProduct(s)) {
  return s.achievements?.marketLead?.product===product?3:marketLeadRun(s,product).length
}
function marketLeadScore(s,product) {
  return marketLeadCount(s,product)+' / 3'
}
function marketLeadProduct(s) {
  const goal=s.guideTarget
  if(goal?.key==='marketLead'&&products[goal.product]) return goal.product
  if(s.achievements?.marketLead) return s.achievements.marketLead.product
  const options=marketLeadProducts(s).map(product=>({product,wins:marketLeadCount(s,product),
    gap:marketLeadMonth(s,product,s.month)?.gap??0}))
  return options.sort((a,b)=>b.wins-a.wins||b.gap-a.gap)[0].product
}

function checkMarketLead(s) {
  if(s.month<3||s.trial||s.design||s.lost||careerDone(s,'marketLead')) return
  const closed=s.volumes?.find(m=>m.month===s.month-1)
  if(!closed) return

  // The paper can cover another product while the player pursues a particular market.
  // Check that choice first if several products qualify in the same month.
  const goal=s.guideTarget
  const pinned=goal?.key==='marketLead'?goal.product:null
  const ids=new Set(pinned==null?[]:[pinned])
  for(const book of [closed.main,closed.branches]) for(const id of Object.keys(book)) ids.add(+id)
  for(const product of ids) {
    const races=marketLeadRun(s,product)
    if(races.length!==3) continue
    const {month,qty,rival,units,gap}=races[2]
    const facts={product,month,from:races[0].month,through:month,qty,rival,units,gap,races}
    if(pinned==null||pinned===product) careerFirst(s,'marketLead',facts)
    else if(typeof printCareerFeature==='function'&&!s.editions?.pages.some(e=>e.kind==='marketLead'))
      printCareerFeature(s,{key:'marketLead',...facts})
    break
  }
}

// Only the neighbouring companies have voting shares. Their additional branches
// cannot add votes, even if a single takeover brought several factories into the group.
function majorityHoldings(s) {
  return s.network.plants.filter(p=>holding(p)>=51)
}
function magnateCount(s) {
  return careerDone(s,'magnate')?magnateGoal:Math.min(magnateGoal,majorityHoldings(s).length)
}
function magnateScore(s) {
  return magnateCount(s)+' / '+magnateGoal
}
function titleStake(p) {
  return {site:p.id,works:siteFor(p).name,shares:holding(p)}
}

// The share price covers the parent, but control also brings its subsidiaries onto the payroll.
function takeoverPlants(s,p) {
  return allPlants(s).filter(q=>q===p||q.parent===p.id)
}

// Price just the votes needed for control.
function majorityQuote(s) {
  const offers=s.network.plants.filter(p=>!p.offer&&holding(p)<51)
  const price=p=>bankAmount(stakeValue(p,51-holding(p)))
  const p=offers.sort((a,b)=>price(a)-price(b))[0]
  if(!p) return
  const recurring=takeoverPlants(s,p).reduce((n,q)=>n+plantFee(s,q),0)
  const reserve=investmentReserve(s,{recurring})
  const cost=price(p)
  return {...titleStake(p),cost,reserve,free:bankAmount(s.money-cost-reserve)}
}

function restoreMarketLead(s,fail) {
  const win=s.achievements?.marketLead
  const natural=n=>Number.isSafeInteger(n)&&n>=0
  if(win&&(!Array.isArray(win.races)||win.races.length!==3||win.month>=s.month||
      !win.races.every((r,i)=>natural(r?.month)&&r.month===win.month-2+i&&natural(r.qty)&&natural(r.units)&&
        r.qty>r.units&&r.gap===r.qty-r.units&&typeof r.rival==='string'&&natural(r.site)&&(!r.site||addresses[r.site])))) fail()

  // Legacy titles do not identify their original seven neighbours. Keep them undated.
  const title=s.achievements?.magnate
  if(title?.holdings===undefined) return
  const list=title.holdings
  if(!Array.isArray(list)||list.length!==magnateGoal||
    !list.every(h=>natural(h?.site)&&h.site&&sites[h.site]&&typeof h.works==='string'&&
      natural(h.shares)&&h.shares>=51&&h.shares<=100)||new Set(list.map(h=>h.site)).size!==magnateGoal||
      title.decisive&&!list.some(h=>h.site===title.decisive.site&&h.shares===title.decisive.shares&&h.works===title.decisive.works)) fail()
}
