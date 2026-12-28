'use strict'

// Store facts instead of translated copy or pixels. The catalogue IDs survive a language change.
const printRuns=[1,100,1000]
function editionBook(legacy=false) {
  return {legacy,first:{},made:{},pages:[]}
}
// A print and its achievement may arrive in either order. The subject identifies the occasion.
function occasionId(kind,event) {
  switch(kind) {
    case 'product':return 'product:'+event.product+':'+event.qty
    case 'invention':case 'research':return 'research:'+event.tech
    case 'chapter5':return 'edition:magnate'
    case 'patent':return 'patent:'+event.key+':'+event.month
    case 'marketLead':return event.races?.length===leadMonths?'edition:marketLead:'+event.product:'edition:marketLead'
    case 'offering':case 'jubilee':case 'statue':case 'takeover':case 'magnate':
    case 'siteProfit':case 'managedPair':case 'chain':return 'edition:'+kind
    case 'recovery':return 'recovery:'+event.month
    case 'resumption':return 'resumption:'+event.start
    case 'secondSite':case 'opening':return 'edition:secondSite'
    case 'branch':return 'branch:'+event.site
    case 'parallel':case 'third':case 'line':return event.line?'line:'+event.line:undefined
    case 'retrofit':case 'upgrade':
      if(event.machine&&(event.stage||event.months)) return 'upgrade:'+event.machine+':'+(event.stage??event.months.length+1)
  }
}

// Front pages travel at once. Features retain their original event date until the next regular issue.
const printDelay=1800,specialSpacing=30000
const careerFeatures=['secondSite','siteProfit','chain','managedPair','marketLead','magnate']
const frontStories=['product','machine','upgrade','line','research','patent','secondSite','opening','branch',
  'takeover','offering','magnate','jubilee']
function frontEdition(page,month) {
  return page?.month===month&&page.release===undefined
}
function printedMonth(page) {
  return page.release??page.month
}
function headlineResearch(s,tech) {
  const page=s.editions?.pages.findLast(e=>e.kind==='research'&&e.tech===tech)
  return page?frontEdition(page,s.month):s.firstResearch===tech||year(s)<techniques[tech][1]
}
function illustratedOccasion(s,key) {
  return key==='Jubiläum'&&s.month===900||key==='Magnat'&&!!s.editions?.pages.some(e=>e.kind==='magnate')
}
function reportedDeal(s,p) {
  return !!s.editions?.pages.some(e=>e.month===p.bought&&e.site===p.id&&
    ['magnate','takeover','secondSite'].includes(e.kind))
}
function editionSite(s,id) {
  const p=id&&plantAt(s,id)
  return p?siteFor(p).name:sites[0].name
}

// Freeze the grant date, the team of counsel and the names on the buildings at press time.
function prepareEdition(s,e,pages) {
  if(e.site) e.works??=editionSite(s,e.site)
  if(e.kind==='branch'&&pages.some(page=>page.kind==='opening'&&page.site===e.site)) return false
  if(e.kind==='product'&&e.qty!==1)
    e.debut=pages.find(page=>page.kind==='product'&&page.product===e.product&&page.qty===1)?.month
  if(e.kind==='patent') {
    e.expiry=e.month+patentTerm
    e.counsel=lawyers.slice(0,s.patents?.lawyers||0)
    if(e.key[0]==='p') e.product=+e.key.slice(1)
  }
  if(e.kind==='research') {
    const office=s.patents
    if(office?.discovery?.id===e.tech) e.author=office.discovery.author.name
    e.lead=Math.max(0,techniques[e.tech][1]-year(s))
    const id=techProduct(e.tech)
    if(id!==null) e.product=id
  }
  if(e.kind==='upgrade'&&e.months.length&&(e.type||e.founder!=null)) {
    const path=retrofitPath(s,printedTool(e)),part=path[e.months.length],old=path[e.months.length-1]
    if(part) e.benefit={rate:old.rate,nextRate:part.rate,wear:old.wear,nextWear:part.wear}
  }
  if(!frontStories.includes(e.kind)&&!(e.kind==='marketLead'&&e.races?.length===leadMonths)) {
    const justClosed=['siteProfit','marketLead','managedPair'].includes(e.kind)&&s.news[0]?.month<e.month
    e.release??=justClosed?e.month:e.month+1
  }
  return true
}
let onEdition
function printExtra(s,kind,details) {
  if(s.trial||s.design||s.lost) return
  const page={kind,month:s.month,companyName:s.identity?.companyName??'FACTORY AG',...details}
  const b=s.editions??=editionBook(true)
  const id=page.eventId||occasionId(kind,page)
  if(id) {
    if(b.pages.some(e=>e.eventId===id)) return
    page.eventId=id
  }
  if(!prepareEdition(s,page,b.pages)) return
  if(page.product!=null&&!page.raw&&!['magnate','jubilee','managedPair','siteProfit','secondSite'].includes(kind))
    page.model??=modelFor(s,page.product)
  b.pages.push(page)
  onEdition?.(s,page)
  return page
}

// Print a buyer only when removing that single delivery would cost the company the lead.
function decisiveDelivery(s,race) {
  function qualifies(bill) {
    if(race.races?.length===leadMonths) {
      const loaded=marketYear(s).at(-1)?.loads?.filter(l=>l.lot&&l.lot===bill?.lotId)
      if(!loaded||loaded.reduce((sum,l)=>sum+l.qty,0)!==bill?.qty) return false
    }
    return bill?.month===race.through&&bill.product===race.product&&bill.qty>=race.gap&&bill.qty<=race.qty
  }
  if(qualifies(s.lastBill)) {
    const {name,lotId,qty}=s.lastBill
    if(name) return {name,lotId,qty}
  }
  for(const [name,client] of Object.entries(s.network.clients)) {
    const bill=client.history?.find(qualifies)
    if(bill) return {name,lotId:bill.lotId,qty:bill.qty}
  }
}

// The ledger owns the qualification rules. Never recompute a historical result from today's portfolio.
function printCareerFeature(s,event) {
  const key=event.key
  if(!careerFeatures.includes(key)||s.trial||s.design||s.lost) return
  const {month,key:source,...facts}=structuredClone(event)
  facts.earned=month
  let kind=key
  if(key==='marketLead') facts.decisiveDelivery=decisiveDelivery(s,facts)
  if(key==='secondSite') {
    const plant=plantAt(s,event.site)
    if(plant?.builtMonth===s.month&&!plant.founder) kind='opening'
    if(plant) facts.town=siteFor(plant).town
  }
  if(key==='magnate') {
    if(facts.decisive) Object.assign(facts,facts.decisive)
    if(!(s.milestones??=[]).includes('Magnat')) s.milestones.push('Magnat')
  }
  if(key==='chain') {
    const t=facts.shipment
    facts.sourceName=editionSite(s,t.from)
    facts.targetName=editionSite(s,t.to)
    facts.product=t.product
    if(t.target!=null) facts.target=t.target
  }
  const page=printExtra(s,kind,facts)
  if(page) event.eventId=page.eventId
}

// Use the last closed sales book. Buying an idle supplier or an unproven rival never qualifies.
function printRivalTakeover(s,p) {
  if(!p.owned||s.trial||s.design||s.lost||s.editions?.pages.some(e=>e.kind==='takeover')) return
  const product=siteFor(p).product
  if(product===undefined||!s.month) return
  const rival=marketLeadMonth(s,product,s.month-1)
  if(!rival?.qty||!rival.units||rival.site!==p.id) return
  const past=s.achievements?.marketLead
  const contest=past?.product===product&&past.races?.at(-1)?.site===p.id?past.through:undefined
  printExtra(s,'takeover',{...careerSite(p),rival,contest})
}

// A signed settlement can precede a shutdown. Only fresh output at headquarters proves a return.
function printStrikeSettlement(s,name,offer) {
  if(!s.strike||s.trial||s.design||s.lost) return
  const b=s.editions??=editionBook(true)
  b.settlement={name,deal:offer.kind,start:s.strikeSince??s.month,signed:s.month,cost:offer.cost,wage:offer.wage}
}

// At the monthly press deadline the last three gains must follow a documented losing spell.
function printCompanyFeatures(s,closed,gift) {
  if(s.trial||s.design||s.lost) return
  if(s.month===900&&!s.editions?.pages.some(e=>e.kind==='jubilee')) {
    if(!s.milestones.includes('Jubiläum')) s.milestones.push('Jubiläum')
    const memories=Object.values(s.achievements||{}).filter(e=>e.month<s.month&&
      ['product','invoice','thousand','invention','magnate','anniversary','retrofit','branch'].includes(e.key))
    const keepsakes=[...new Set([memories[0],memories.at(-1)])].filter(Boolean)
      .map(({month,key,product,customer,tech,upgrade})=>({month,key,product,customer,tech,upgrade}))
    printExtra(s,'jubilee',{product:s.foundingProduct??s.product,keepsakes})
  }
  if(gift===tributes.at(-1)) {
    const previous=tributes.slice(0,-1).findLast(t=>s.milestones.includes(t.art))?.name
    printExtra(s,'statue',{previous,release:s.month})
  }
  if(!closed||closed.month!==s.month-1||s.history.length<3) return
  const signedQuarter=(start,sign)=>{
    const entries=s.history.slice(start,start+3)
    if(entries.length===3&&entries.every((m,i)=>m.month===closed.month-start-i&&!m.incomplete&&
      Math.round(m.operating*100)*sign>0)) return entries.map(m=>m.operating).reverse()
  }
  const b=s.editions??=editionBook(true)
  const losses=signedQuarter(0,-1)
  if(losses) b.losses={month:closed.month,results:losses}
  const gains=signedQuarter(0,1)
  if(!gains) return

  // A break-even month after the slump moves the recovery date but cannot erase the losses.
  const prior=b.losses||{month:closed.month-3,results:signedQuarter(3,-1)}
  if(!prior.results||prior.month>closed.month-3) return
  printExtra(s,'recovery',{release:s.month,lostThrough:prior.month,results:[...prior.results,...gains]})
  delete b.losses
}

// Both packing desks and the last process in a neighbour's works hand over finished pieces.
// The winning site never changes hands retroactively when the company buys its rival.
function editionOutput(s,product,plant,model,count=1) {
  if(s.trial||s.design||s.lost||!Number.isSafeInteger(count)||count<=0) return
  const b=s.editions??=editionBook(true)
  if(!b.legacy) b.first[product]??=plant&&!plant.owned?plant.id:0
  if(plant&&!plant.owned) return
  if(!plant&&b.settlement&&!s.strike) {
    printExtra(s,'resumption',{...b.settlement,product})
    delete b.settlement
  }
  const before=b.made[product]||0
  b.made[product]=before+count
  if(before>=printRuns.at(-1)) return
  for(const qty of printRuns) {
    if(qty<=before||qty>before+count) continue

    // Older saves have no lifetime ledger. Never claim a debut we know already happened.
    if(b.legacy&&qty===1&&(s.packingBook?.current[product]||s.packingBook?.best[product]||
      s.achievements?.product?.product===product&&s.achievements.product.time<s.time)) continue
    const site=plant?.id??0
    const details={product,qty,site,world:qty===1&&b.first[product]===0,model}
    if(!product&&qty===1) details.successor=!!s.mayor?.successor
    printExtra(s,'product',details)
  }
}

// Capture the immutable founder's operation, vintage and installation dates before another rebuild.
function printMachine(s,o) {
  const seat=s.presses.indexOf(o)
  const tool=seat<0?{type:o.type}:{founder:s.foundingProduct??0,seat}
  const months=o.retrofit?.months?.slice()
  if(months&&(o.worksId||o.fixture!==undefined||o.assetId!==undefined)) tool.machine=machineKey(o)
  printExtra(s,months?'upgrade':'machine',{...tool,age:o.age??0,site:o.worksId??0,months})
}
function printedTool(e) {
  const tool=e.type?footprint(e.type,0,0,0):{...founderEquipment({foundingProduct:e.founder},e.seat),x:0,y:0}
  tool.age=e.age
  if(e.months) tool.retrofit={stage:e.months.length+1,months:e.months}
  return tool
}

// A newly coupled line may already be operational or may wait for a construction order.
function printLine(s,line) {
  printExtra(s,'line',{product:line.product,line:line.id})
  delete line.inauguration
}
function reportAssembly(s,o) {
  if(o.inauguration) return printLine(s,o)
  if(o.buildFrom&&!o.replacement) return
  delete o.replacement
  if(s.presses.includes(o)||registeredTool(o)||devices[o.type]||o.type==='dock') return printMachine(s,o)
  const project=o===s.water?'harbour':o===s.rail?'rail':o===s.estate?'estate':o===s.perimeter?'perimeter':
    o.owned?'works':o.type
  if(!project||strokes.includes(project)||['tree','door','pane','gate'].includes(project)) return
  printExtra(s,'project',{project,level:o.level,site:o.owned?o.id:0})
}

function validateEditions(s,fail) {
  const b=s.editions
  if(b===undefined) return
  const product=id=>Number.isInteger(id)&&id>=0&&id<products.length
  const whole=n=>Number.isSafeInteger(n)&&n>=0
  const tool=type=>typeof type==='string'&&Object.hasOwn(buildables,type)
  const dict=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  if(!dict(b)||typeof b.legacy!=='boolean'||!dict(b.first)||!dict(b.made)||!Array.isArray(b.pages)) fail()
  for(const counts of [b.first,b.made]) for(const [id,n] of Object.entries(counts)) {
    if(String(+id)!==id||!product(+id)||!whole(n)) fail()
  }
  const name=v=>typeof v==='string'&&v.length<=200
  const validSettlement=e=>name(e.name)&&['raise','meal','bonus'].includes(e.deal)&&whole(e.start)&&
    whole(e.signed)&&e.signed>=e.start&&e.signed<=s.month&&Number.isFinite(e.cost)&&Number.isFinite(e.wage)
  const positiveQuarter=p=>Number.isFinite(p?.amount)&&p.amount>0&&Array.isArray(p.months)&&p.months.length===3&&
    p.months.every(m=>whole(m?.month)&&Number.isFinite(m.net))
  if(b.settlement!==undefined&&(!dict(b.settlement)||!validSettlement(b.settlement))) fail()
  if(b.losses!==undefined&&(!whole(b.losses?.month)||b.losses.month>=s.month||
    !Array.isArray(b.losses.results)||b.losses.results.length!==3||!b.losses.results.every(n=>Number.isFinite(n)&&n<0))) fail()
  let month=0
  for(const e of b.pages) {
    if(!dict(e)||!whole(e.month)||e.month<month||e.month>s.month||!validName('companyName',e.companyName)) fail()
    month=e.month
    if(e.release!==undefined&&e.release!==month&&e.release!==month+1||e.works!==undefined&&!name(e.works)||
      e.eventId!==undefined&&!name(e.eventId)) fail()
    if(e.debut!==undefined&&(!whole(e.debut)||e.debut>month)||e.author!==undefined&&!name(e.author)||
      e.benefit!==undefined&&['rate','nextRate','wear','nextWear'].some(k=>!Number.isFinite(e.benefit?.[k])||e.benefit[k]<=0)) fail()
    if(e.site!==undefined&&!whole(e.site)||e.model!==undefined&&(!product(e.product)||modelCards.get(e.model)?.product!==e.product)) fail()
    switch(e.kind) {
      case 'offering':
        if(!whole(e.shares)||e.shares<10||e.shares>100||!Number.isFinite(e.amount)||e.amount<=0) fail()
        break
      case 'secondSite': case 'opening':
        if(!whole(e.site)||!e.site||!product(e.product)||!whole(e.shares)||e.shares<51||e.shares>100) fail()
        break
      case 'magnate':
        if(!whole(e.qty)||e.qty<magnateGoal||!Array.isArray(e.holdings)||e.holdings.length<magnateGoal||
          e.holdings.some(h=>!whole(h?.site)||!whole(h.shares)||h.shares<51||h.shares>100)) fail()
        break
      case 'siteProfit':
        if(!whole(e.site)||!e.site||!positiveQuarter(e)) fail()
        break
      case 'managedPair':
        if(!Array.isArray(e.pair)||e.pair.length!==2||!e.pair.every(p=>positiveQuarter(p)&&name(p.director)&&name(p.works))||
          e.pair[0].site===e.pair[1].site) fail()
        break
      case 'marketLead':
        if(e.decisiveDelivery!==undefined&&(!name(e.decisiveDelivery?.name)||!whole(e.decisiveDelivery.qty)||
          e.decisiveDelivery.qty<e.gap||e.decisiveDelivery.qty>e.qty)) fail()
        if(!product(e.product)||!name(e.rival)||!whole(e.gap)||!e.gap||!validMarketWin(e)) fail()
        break
      case 'takeover':
        if(!product(e.product)||!whole(e.site)||e.rival?.site!==e.site||!whole(e.rival.units)||!e.rival.units||!whole(e.rival.month)) fail()
        break
      case 'jubilee':
        if(e.month!==900||!product(e.product)||!Array.isArray(e.keepsakes)||e.keepsakes.length>2||
          !e.keepsakes.every(m=>whole(m?.month)&&m.month<900&&product(m.product)&&knownAchievement(m.key)&&
          (m.tech==null||whole(m.tech)&&techniques[m.tech]))) fail()
        break
      case 'chain':
        if(!product(e.product)||!product(e.target)||e.raw&&!product(e.shipment?.material)||
          !name(e.sourceName)||!name(e.targetName)||
          e.shipment?.stage!=='consumed'||e.shipment.from===e.shipment.to) fail()
        break
      case 'resumption':
        if(!validSettlement(e)||!product(e.product)) fail()
        break
      case 'recovery':
        if(!Array.isArray(e.results)||e.results.length!==6||!e.results.every((n,i)=>Number.isFinite(n)&&n*(i<3?-1:1)>0)) fail()
        break
      case 'statue':
        if(e.previous!==undefined&&!tributes.some(t=>t.name===e.previous)) fail()
        break
      case 'product':
        if(e.successor!==undefined&&typeof e.successor!=='boolean') fail()
        if(!product(e.product)||!printRuns.includes(e.qty)||!(b.made[e.product]>=e.qty)||
          e.world!==(e.qty===1&&b.first[e.product]===0)||!whole(e.site)) fail()
        break
      case 'line':
      case 'branch':
        if(!product(e.product)||e.kind==='line'&&!whole(e.line)) fail()
        break
      case 'machine':
      case 'upgrade': {
        if(!whole(e.age)||e.age>month||!(e.type?tool(e.type):product(e.founder)&&[0,1].includes(e.seat))) fail()
        if(e.kind==='machine'&&e.months!==undefined) fail()
        if(e.kind==='upgrade'&&(!Array.isArray(e.months)||e.months.at(-1)!==month||
          e.months.some(m=>!whole(m)||m>month)||!retrofitPath(s,printedTool(e))[e.months.length])) fail()
        break
      }
      case 'project':
        if(!tool(e.project)&&!['hall','rail','harbour','estate','perimeter','works'].includes(e.project)) fail()
        if(e.level!==undefined&&!whole(e.level)||e.tiles!==undefined&&!whole(e.tiles)) fail()
        if(e.project==='estate'&&!(e.level<=estateThresholds.length)||e.project==='perimeter'&&!(e.level<fences.length)) fail()
        break
      case 'research':
        if(!whole(e.tech)||!techniques[e.tech]) fail()
        break
      case 'patent':
        if(typeof e.key!=='string'||!(e.key[0]==='m'?tool(e.key.slice(1)):
          /^p\d+$/.test(e.key)?product(+e.key.slice(1)):/^t\d+$/.test(e.key)&&techniques[+e.key.slice(1)])) fail()
        if(e.expiry!==undefined&&e.expiry!==month+patentTerm||
          e.counsel!==undefined&&(!Array.isArray(e.counsel)||!e.counsel.every(n=>lawyers.includes(n)))) fail()
        break
      default: fail()
    }
  }
}
