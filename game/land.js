'use strict'

// Permanent plot numbers keep branch addresses independent of later industrial arrivals.
const industrialLots=[
  [100,'Lindenau',31,170],[101,'Heidefeld',45,160],[102,'Mühlbach',59,150],
  [103,'Eichenried',73,140],[104,'Birkenhof',87,120],[105,'Weitblick',101,100]
].map(([id,town,x,price])=>({id,town,name:'Zweigwerk · '+town,frontage:[x,19.5],gate:[x,30.5],price,color:'#197a72',look:id%5}))
const addresses={...sites,...Object.fromEntries(industrialLots.map(lot=>[lot.id,lot]))}
const raises=[10,30,100]
const bidStep=raises[0]
const bidWindow=20

function allPlants(s) {
  const n=s.network
  return n.branches?.length?n.plants.concat(n.branches):n.plants
}

// Match existing lines for comparable products. Size other workshops by output and selling price.
const branchSpecs=new Map()
function branchSpec(id,product) {
  const key=id+':'+product
  if(!branchSpecs.has(key)) {
    const peer=sites.find(site=>site.product===product)
    const lot=peer?.lot??Math.round(24/cycleTime(product))
    const base=peer?.base??Math.ceil(20+lot*products[product].price)*10
    const fee=peer?.fee??Math.ceil(base/80)
    branchSpecs.set(key,{...addresses[id],material:product,product,base,fee,lot})
  }
  return branchSpecs.get(key)
}
function siteFor(p) {
  return sites[p.id]||branchSpec(p.id,p.product)
}
function branchProducts(s) {
  return s.skills.filter(id=>products[id].sector!=='sea')
}

// Only operating, independent neighbours across the road have a use for the extra yard.
function neighbours(s,lot) {
  const [x,y]=lot.frontage
  return s.network.plants.filter(p=>{
    const [u,v]=sites[p.id].gate
    return !p.owned&&p.open&&Math.hypot(u-x,v-y)<=12
  })
}
function sellLand(s,id) {
  const title=s.network.land?.[id]
  if(!title||title.owner||title.plan||plantAt(s,id)||s.lost) return false
  delete s.network.land[id]
  s.assetValue-=title.price
  book(s,landResale(title),'Grundstücksverkauf · '+addresses[id].town,'capital',plantPoint(id))
  return true
}
function landResale(title) {
  return Math.floor(title.price*.85)
}
function awardLand(s,lot,owner,price) {
  const land=s.network.land??={}
  land[lot.id]={owner,price}

  // Only delayed bids need a link back to the outcome. A direct sale already shows the building choices.
  if(s.network.auction) land[lot.id].showResult=true
  delete s.network.auction
  if(!owner) {
    book(s,-price,'Bauland · '+lot.town,'capital',plantPoint(lot.id))
    s.assetValue+=price
  }
  announce(s,lot.town+' · Zuschlag · '+addresses[owner].name+' · '+mark(price),owner?'warning':'success','land','auction')
}
function setLandBid(s,a,leader,price) {
  a.leader=leader
  a.price=price
  a.next=s.time+3
  a.ends=s.time+bidWindow
}
function bidForLand(s,id) {
  const n=s.network,lot=addresses[id]
  if(!Number.isSafeInteger(id)||!lot?.price||s.lost||n.land?.[id]||n.auction||s.money<lot.price) return false
  const bidders=neighbours(s,lot).map(p=>{
    const distance=Math.abs(sites[p.id].gate[0]-lot.frontage[0])
    const premium=1+plantRank(s,p)+Math.round((10-distance)*s.demand)
    return {id:p.id,limit:lot.price+bidStep*premium,bid:0}
  })
  if(bidders.length) {
    n.auction={id,bidders}
    setLandBid(s,n.auction,0,lot.price)
    announce(s,lot.town+' · Bieterrennen · '+mark(lot.price),'info','land','auction')
  } else awardLand(s,lot,0,lot.price)
  return true
}
function raiseLandBid(s,increment) {
  const a=s.network.auction
  if(!a?.leader||s.lost||s.time>=a.ends||!raises.includes(increment)||s.money<a.price+increment) return false
  setLandBid(s,a,0,a.price+increment)
  announce(s,addresses[a.id].town+' · Führend · '+mark(a.price),'info','land','auction')
  return true
}

// Dropping out leaves the other bidders to compete up to their own limits.
function advanceAuction(s,pass=false) {
  const a=s.network.auction
  if(!a||s.lost||(pass?!a.leader:s.time<a.next)) return
  const lot=addresses[a.id]
  const rivals=a.bidders.filter(b=>!siteOwned(s,b.id)&&plantAt(s,b.id).open)
  if(a.leader&&!rivals.some(b=>b.id===a.leader)) {
    // An acquisition must not force a new bid on behalf of the player.
    delete s.network.auction
    return announce(s,lot.town+' · Auktion aufgehoben','info','land','auction')
  }
  while(a.next<=s.time||pass) {
    const next=rivals.find(b=>b.id!==a.leader&&b.limit>=a.price+bidStep)
    if(!next) {
      a.next=a.ends
      break
    }
    next.bid=a.price+bidStep
    setLandBid(s,a,next.id,next.bid)
    if(!pass) announce(s,lot.town+' · Überboten · '+sites[next.id].name+' · '+mark(a.price),'warning','land','auction')
  }
  if(!pass&&s.time<a.ends) return

  // Solvency is checked at the hammer. The runner-up pays only its own last bid.
  if(!a.leader&&s.money<a.price) {
    const backup=rivals.sort((l,r)=>r.bid-l.bid)[0]
    if(!backup?.bid) {
      delete s.network.auction
      return announce(s,lot.town+' · Geld fehlt · Auktion aufgehoben','warning','land','auction')
    }
    return awardLand(s,lot,backup.id,backup.bid)
  }
  awardLand(s,lot,a.leader,a.price)
}

function buildBranch(s,id,product) {
  const title=s.network.land?.[id]
  if(!title||title.plan||!siteOwned(s,title.owner)||plantAt(s,id)||s.lost||!branchProducts(s).includes(product)) return false
  const site=branchSpec(id,product)
  if(s.money<site.base) return false
  book(s,-site.base,site.name+' · '+products[product].name,'capital',plantPoint(id))
  s.assetValue+=site.base
  delete title.showResult
  title.plan={product,start:s.time,opening:s.month+mayorMood(s).build}
  announce(s,site.name+' · Im Bau · '+dateAt(title.plan.opening),'info','land')
  return true
}
function buildingProgress(s,plan) {
  return (s.time-plan.start)/(plan.opening*MONTH-plan.start)
}
function openBranches(s) {
  for(const [key,title] of Object.entries(s.network.land)) {
    if(!title.plan||title.plan.opening>s.month) continue
    const id=Number(key),product=title.plan.product,site=branchSpec(id,product)
    const p=newPlant(id,site)
    p.stock.fill(0)
    Object.assign(p,{product,owned:true,shares:100,paid:site.base,bought:s.month,opening:0,handover:true})
    const branches=s.network.branches??=[]
    branches.push(p)
    delete title.plan
    announce(s,site.name+' · Eröffnung · '+products[product].name,'success','land')
  }
}

// Historical titles and live bids refer only to the original firms, never to another branch.
function validateLand(s,fail) {
  const {land={},branches=[],auction:a}=s.network
  const validLot=id=>Number.isSafeInteger(id)&&!!addresses[id]?.price
  const rival=id=>Number.isSafeInteger(id)&&id>0&&id<=s.network.plants.length
  const price=n=>Number.isSafeInteger(n)&&n>0
  if(!land||typeof land!=='object'||Array.isArray(land)||!Array.isArray(branches)||branches.length>industrialLots.length) fail()
  const seen=new Set()
  for(const [key,title] of Object.entries(land)) {
    if(String(+key)!==key||!validLot(+key)||!price(title?.price)||title.owner!==0&&!rival(title.owner)) fail()
    const plan=title.plan
    if(plan!==undefined&&(!plan||!siteOwned(s,title.owner)||!branchProducts(s).includes(plan.product)||
       !Number.isFinite(plan.start)||plan.start<0||plan.start>s.time||!Number.isSafeInteger(plan.opening)||
       plan.opening<=s.month||plan.opening>s.month+3)) fail()
  }
  for(const p of branches) {
    if(!validLot(p?.id)||seen.has(p.id)||!land[p.id]||land[p.id].plan||!siteOwned(s,land[p.id].owner)||
       !p.owned||p.shares!==100||!branchProducts(s).includes(p.product)) fail()
    seen.add(p.id)
  }
  if(a===undefined) return
  if(!validLot(a?.id)||land[a.id]||!price(a.price)||![a.next,a.ends].every(Number.isFinite)||
     a.next>a.ends||a.ends<s.time||a.ends>s.time+bidWindow+1||!Array.isArray(a.bidders)||!a.bidders.length) fail()
  const ids=new Set()
  for(const b of a.bidders) {
    if(!rival(b?.id)||ids.has(b.id)||!price(b.limit)||b.limit>1000||
       !Number.isSafeInteger(b.bid)||b.bid<0||b.bid>b.limit||b.bid>a.price) fail()
    ids.add(b.id)
  }
  if(a.leader!==0&&!a.bidders.some(b=>b.id===a.leader&&b.bid===a.price)) fail()
}
