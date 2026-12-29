'use strict'

const leadMonths=12
const marketStopKinds=['order','material','machine','maintenance']

// Retain the union of simultaneous stops for the same product, including parallel lines.
function recordMarketStop(s,product,kind,dt) {
  const m=s.volumes?.[0]
  if(m?.month!==s.month||s.trial||s.design) return
  const to=Math.min(MONTH,s.time-s.month*MONTH),from=Math.max(0,to-dt)
  if(to<=from) return
  const stops=m.stops??={}
  const book=stops[product]??={}
  const spans=book[kind]??=[]
  const last=spans.at(-1)
  if(last&&from<=last[1]+1e-7) last[1]=to
  else spans.push([from,to])
}

function observeMarketStops(s,dt) {
  const missing=state=>state==='Material fehlt'||state==='Wartet auf Lieferung'||state?.startsWith('Fehlt · ')
  if(!s.job) {
    if(!s.runout&&!hasFollowUp(s,0)) recordMarketStop(s,s.product,'order',dt)
  } else if(!s.job.internal&&activeStations(s).some(p=>missing(p.state))) recordMarketStop(s,s.product,'material',dt)
  for(const l of s.lines) {
    if(!l.remaining&&l.state==='Kein Auftrag'&&!hasFollowUp(s,l.id)) recordMarketStop(s,l.product,'order',dt)
    else if(l.remaining&&missing(l.state)) recordMarketStop(s,l.product,'material',dt)
  }
}

function validateRaceHistory(m,fail) {
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  const day=n=>Number.isFinite(n)&&n>=0&&n<=MONTH
  if(m.paused!==undefined&&(!Array.isArray(m.paused)||!m.paused.every(id=>valid(id)&&id&&addresses[id]))) fail()
  if(m.loads!==undefined) {
    if(!Array.isArray(m.loads)) fail()
    const counts={}
    for(const l of m.loads) {
      if(!valid(l?.product)||!products[l.product]||!day(l.day)||!valid(l.lot)||!valid(l.qty)||!l.qty||
        !valid(l.total)||l.total<l.qty||l.line!==undefined&&!valid(l.line)) fail()
      const id=l.product
      counts[id]=(counts[id]||0)+l.qty
      if(counts[id]>(m.main?.[id]||0)+(m.branches?.[id]||0)) fail()
    }
  }
  if(m.stops===undefined) return
  const book=o=>o&&typeof o==='object'&&!Array.isArray(o)
  if(!book(m.stops)) fail()
  for(const [product,causes] of Object.entries(m.stops)) {
    if(!products[product]||String(+product)!==product||!book(causes)) fail()
    for(const [kind,spans] of Object.entries(causes)) {
      if(!marketStopKinds.includes(kind)||!Array.isArray(spans)) fail()
      let end=0
      for(const pair of spans) {
        if(!Array.isArray(pair)||pair.length!==2||!day(pair[0])||!day(pair[1])||pair[0]<end||pair[0]>=pair[1]) fail()
        end=pair[1]
      }
    }
  }
}

// Freeze attribution at sale. An undivided local estimate from an old save competes as one firm.
function raceStatement(m,product) {
  const qty=(m.main[product]||0)+(m.branches[product]||0)
  const firms=new Map([[0,outsideSales(m,product)]])
  let unknown=m.local[product]||0
  for(const [id,n] of Object.entries(m.sources?.[product]||{})) {
    const owner=m.owners?.[id]??+id
    firms.set(owner,(firms.get(owner)||0)+n)
    unknown-=n
  }
  if(unknown) firms.set(-1,unknown)
  return {month:m.month,qty,firms}
}

// Each product keeps the same outside competitor across seasons and reloads.
const outsideFirms=['Hansewerk AG','Kraft & Sohn','Rheinwerke','Roth & Partner','Nordstern AG']

// Choose the strongest firm over the entire period, then compare that same firm in every month.
function marketComparison(s,product,books) {
  const rows=books.map(m=>raceStatement(m,product))
  const totals=new Map()
  let qty=0
  for(const row of rows) {
    qty+=row.qty
    for(const [owner,n] of row.firms) totals.set(owner,(totals.get(owner)||0)+n)
  }
  const [owner,units]=[...totals].sort((a,b)=>b[1]-a[1]||Number(!a[0])-Number(!b[0]))[0]||[0,0]
  const site=Math.max(0,owner),p=site&&plantAt(s,site)
  const rival=p?siteFor(p).name:owner?'Andere Werke am Ort':outsideFirms[product%outsideFirms.length]
  const rank=1+[...totals.values()].filter(n=>n>qty).length
  const races=rows.map(({month,qty,firms})=>{
    const units=firms.get(owner)||0
    return {month,qty,rival,site,units,gap:qty-units}
  })
  return {product,rival,site,qty,units,gap:qty-units,rank,races}
}
function marketLeadMonth(s,product,month) {
  const m=s.volumes?.find(entry=>entry.month===month)
  if(m&&!m.incomplete) return marketComparison(s,product,[m]).races[0]
}

// Stop at the first missing close. An empty month with a statement is still part of the year.
function marketYear(s,includePartial=false) {
  const books=[]
  for(const m of [...(s.volumes||[]),s.previousVolume]) {
    if(m?.month===s.month) continue
    if(!m||m.month!==s.month-books.length-1||books.length===leadMonths) break
    if(!m.incomplete||includePartial) books.unshift(m)
    if(m.incomplete) break
  }
  return books
}

// Outside estimates and other plants' production are set at opening, but only settle at close.
// Show actual departures and recorded stops immediately, without changing the books.
function marketWindow(s) {
  // An import can start mid-month. Keep known departures on screen, even after the close.
  const books=marketYear(s,true)
  const open=s.volumes?.[0]
  if(open?.month===s.month) {
    if(books.length===leadMonths) books.shift()
    books.push({...open,local:{},outside:{},sources:{},paused:[]})
  }
  return books
}

// Count each order's shipments inside this window, including either edge of a split lot.
function marketHistory(books,race) {
  const trips=[],rival=[],causes=new Map()
  function stop(kind,from,to,at) {
    if(!causes.has(kind)) causes.set(kind,[])
    const list=causes.get(kind),last=list.at(-1)
    if(last&&from-last.to<1e-6) last.to=to
    else list.push({kind,from,to,at})
  }
  const id=race.product
  let competing=0
  for(const [i,m] of books.entries()) {
    const base=m.month*MONTH
    const row=race.races[i]

    // A legacy opening balance predates every timed trip and interruption added after import.
    const loads=m.loads?.filter(load=>load.product===id)||[]
    const untracked=row.qty-loads.reduce((n,load)=>n+load.qty,0)
    if(untracked) trips.push({from:base,qty:untracked,monthly:true})
    for(const load of loads) {
      const time=base+Math.min(MONTH-1e-7,load.day)
      trips.push({from:time,to:time,lot:load.lot,qty:load.qty,total:load.total})
    }
    if(row.units) rival.push({from:base,qty:row.units,monthly:true})
    else if(race.site&&m.paused?.some(n=>m.sources?.[id]?.[n]===0&&(m.owners?.[n]??n)===race.site))
      stop('rival',base,base+MONTH,competing)
    competing+=row.units
    for(const [kind,spans] of Object.entries(m.stops?.[id]||{}))
      for(const [a,b] of spans) stop(kind,base+a,base+b)
  }
  const events=[...causes.values()].flat().sort((a,b)=>a.to-b.to)

  // Combine consecutive trips only. Preserve the running shipment total at each break.
  const own=[]
  const gaps=causes.get('order')||[]
  let next=0,sold=0
  for(const trip of trips) {
    let last=own.at(-1)
    while(next<gaps.length&&gaps[next].from<trip.from-1e-7) {
      gaps[next++].at=sold
      last=null
    }
    if(trip.lot&&trip.lot===last?.lot) {
      last.qty+=trip.qty
      last.to=trip.to
    } else own.push(trip)
    sold+=trip.qty
  }
  while(next<gaps.length) gaps[next++].at=sold
  return {own,rival,events}
}

const marketMaintenanceJob='Instandhaltung', marketMaintenanceLevel=2

// Count only recorded production losses in the visible sales comparison.
function marketMaintenancePlan(s,product,books=marketYear(s)) {
  if(s.lost||s.workers.length>=staffLimit(s)||!books.some(m=>m.stops?.[product]?.maintenance?.length)) return
  const drives=[
    ...(s.product===product?activeMachines(s):[]),
    ...s.lines.filter(l=>l.product===product&&!missingLineJob(l)&&l.points?.every(Boolean)),
    ...s.objects.filter(o=>componentSource[o.type]===product)
  ]
  const uncovered=drives.some(drive=>{
    const o=serviceMachine(s,drive)
    return o&&!o.removed&&!o.stopped&&!(o.buildUntil>s.time)&&!(drive.buildUntil>s.time)&&
      !s.workers.some(w=>maintenanceScope(s,w,drive))
  })
  if(!uncovered) return
  const quote=workshopHireQuote(s,marketMaintenanceJob,marketMaintenanceLevel)
  if(!quote.gap) return quote
}

// A sale stays eligible through a changeover. Knowing a recipe alone is not production.
function marketLeadProducts(s,books=marketWindow(s)) {
  const ids=new Set([s.product])
  for(const line of s.lines) ids.add(line.product)
  for(const p of allPlants(s)) {
    if(!p.owned) continue
    const {product}=siteFor(p)
    if(product!=null) ids.add(product)
  }
  for(const m of books) {
    for(const book of [m.main,m.branches]) for(const id of Object.keys(book)) if(book[id]) ids.add(+id)
  }
  return [...ids]
}

function marketLeadScore(s,product=marketLeadProduct(s)) {
  if(s.achievements?.marketLead?.product===product) return '✓ Platz 1'
  const books=marketYear(s)
  if(books.length<leadMonths) return books.length+' / '+leadMonths
  const race=marketComparison(s,product,marketWindow(s))
  return !race.qty?'Noch kein Absatz':!race.units?'Zwischenstand':!race.gap?'Gleichstand':'Platz '+race.rank
}
function marketLeadProduct(s) {
  const goal=s.guideTarget
  if(goal?.key==='marketLead'&&products[goal.product]) return goal.product
  if(s.achievements?.marketLead) return s.achievements.marketLead.product
  const books=marketWindow(s)
  const options=marketLeadProducts(s,books).map(product=>marketComparison(s,product,books))
  return options.sort((a,b)=>Number(!!b.qty)-Number(!!a.qty)||Number(!!b.units)-Number(!!a.units)||b.gap-a.gap)[0].product
}

function checkMarketLead(s) {
  if(s.month<leadMonths||s.trial||s.design||s.lost||careerDone(s,'marketLead')) return
  const books=marketYear(s)
  if(books.length!==leadMonths) return

  // The paper can cover another product while the player pursues a particular market.
  const goal=s.guideTarget
  const pinned=goal?.key==='marketLead'?goal.product:null
  const ids=new Set(pinned==null?[]:[pinned])
  for(const id of marketLeadProducts(s,books)) ids.add(id)
  for(const product of ids) {
    const {qty,rival,units,gap,races}=marketComparison(s,product,books)
    if(!units||gap<=0) continue
    const month=s.month-1
    const facts={product,month,from:books[0].month,through:month,qty,rival,units,gap,races}
    if(pinned==null||pinned===product) careerFirst(s,'marketLead',facts)
    else if(typeof printCareerFeature==='function'&&!s.editions?.pages.some(e=>e.kind==='marketLead'))
      printCareerFeature(s,{key:'marketLead',...facts})
    break
  }
}

// Preserve previously earned three-month titles without applying their streak rule to a year.
function validMarketWin(win) {
  const {races,from,through}=win
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  if(!Array.isArray(races)||!valid(from)||through!==from+races.length-1||
    !races.every((r,i)=>r?.month===from+i&&valid(r.qty)&&valid(r.units))) return false
  if(races.length===3) return races.every(r=>r.qty>r.units)
  return races.length===leadMonths&&win.qty===races.reduce((n,r)=>n+r.qty,0)&&
    win.units===races.reduce((n,r)=>n+r.units,0)&&win.gap===win.qty-win.units&&win.gap>0&&
    races.every(r=>r.rival===win.rival&&r.site===races[0].site)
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
  if(win&&(!validMarketWin(win)||win.through!==win.month||win.month>=s.month||
      !win.races.every(r=>r.gap===r.qty-r.units&&typeof r.rival==='string'&&natural(r.site)&&(!r.site||addresses[r.site])))) fail()

  // Legacy titles do not identify their original seven neighbours. Keep them undated.
  const title=s.achievements?.magnate
  if(title?.holdings===undefined) return
  const list=title.holdings
  if(!Array.isArray(list)||list.length!==magnateGoal||
    !list.every(h=>natural(h?.site)&&h.site&&sites[h.site]&&typeof h.works==='string'&&
      natural(h.shares)&&h.shares>=51&&h.shares<=100)||new Set(list.map(h=>h.site)).size!==magnateGoal||
      title.decisive&&!list.some(h=>h.site===title.decisive.site&&h.shares===title.decisive.shares&&h.works===title.decisive.works)) fail()
}
