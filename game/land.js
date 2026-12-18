'use strict'

// Permanent plot numbers keep branch addresses independent of later industrial arrivals.
const industrialLots=[
  [100,'Lindenau',31,170],[101,'Heidefeld',45,160],[102,'Mühlbach',59,150],
  [103,'Eichenried',73,140],[104,'Birkenhof',87,120],[105,'Weitblick',101,100]
].map(lotAddress)

// The municipality opens a new strip of land as the road and power grid reach it.
const newDistricts=[
  [106,'Erlengrund',-84,175,1956,true],[107,'Kupferhain',95,185,1962,true],[108,'Neukirchen',-98,210,1970,true],
  [109,'Birkental',109,220,1980,true],[110,'Westend',-112,235,1990,true],[111,'Morgenrot',-114,245,2000],
  [112,'Osttor',115,275,2010]
].map(lotAddress)
function lotAddress([id,town,x,price,opens=1950,north=false]) {
  return {id,town,name:'Zweigwerk · '+town,frontage:[x,north?3:19.5],gate:[x,north?13.4:30.5],price,opens,north,color:'#197a72',look:id%5}
}
function activeLots(s) {
  return industrialLots.concat(newDistricts.filter(lot=>lot.opens<=year(s)))
}
const addresses={...sites,...Object.fromEntries([...industrialLots,...newDistricts].map(lot=>[lot.id,lot]))}

// Leave braking room beyond the outermost possible driveway on each road.
const gateReach=[0,1].map(axis=>12+Math.max(...Object.values(addresses).map(site=>Math.abs(site.gate[axis]))))
const raises=[10,30,100]
const bidStep=raises[0]
const bidWindow=20

function allPlants(s) {
  const n=s.network
  return n.branches?.length?n.plants.concat(n.branches):n.plants
}

// Match existing lines for comparable products. Size other workshops by output and selling price.
const branchSpecs=new Map()
function branchSpec(id,product,founder=0,charter) {
  const key=id+':'+product+':'+founder+(charter?':'+[charter.kind,charter.variant,charter.style].join(':'):'')
  if(!branchSpecs.has(key)) {
    const peer=sites.find(site=>site.product===product)
    const lot=peer?.lot??Math.round(24/cycleTime(product))
    const base=peer?.base??Math.ceil(20+lot*products[product].price)*10
    const fee=peer?.fee??Math.ceil(base/80)
    const site={...addresses[id],material:product,product,base,fee,lot}
    if(founder) {
      const {name,owner,color,look,greeting}=charter?charterSite(founder,charter):sites[founder]
      Object.assign(site,{founder,name:name+' · '+site.town,owner,color,look,greeting})
    }
    branchSpecs.set(key,site)
  }
  return branchSpecs.get(key)
}
function plannedBranch(s,id,plan) {
  const {product,founder}=plan
  return branchSpec(id,product,founder,founder&&plantAt(s,founder)?.charter)
}
function siteFor(p) {
  if(!sites[p.id]) return branchSpec(p.id,p.product,p.founder,p.charter)
  return p.charter?charterSite(p.id,p.charter):sites[p.id]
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
  book(s,landResale(title),'Grundstücksverkauf · '+addresses[id].town,'disposal',plantPoint(id))
  return true
}
function landResale(title) {
  return Math.floor(title.price*.85)
}
function awardLand(s,lot,owner,price) {
  const land=s.network.land??={}
  land[lot.id]={owner,price}

  // Only delayed bids need a link back to the outcome. A direct sale already shows the building choices.
  if(s.network.auction&&(!owner||!s.network.auction.initiated)) land[lot.id].showResult=true
  if(s.network.auction?.price>lot.price) {
    const name=owner?siteAt(s,owner).name:s.identity?.companyName??'FACTORY AG'
    fileBrief(s,'auction',{site:owner,lot:lot.id,amount:price,companyName:name})
  }
  delete s.network.auction
  if(owner) {
    const p=plantAt(s,owner)
    rivalAccount(p).cash-=price
  } else {
    book(s,-price,'Bauland · '+lot.town,'investment',plantPoint(lot.id))
    s.assetValue+=price
  }
  announce(s,lot.town+' · Zuschlag · '+siteAt(s,owner).name+' · '+mark(price),owner?'warning':'success','land','auction')
}
function setLandBid(s,a,leader,price) {
  a.leader=leader
  a.price=price
  a.next=s.time+3
  a.ends=s.time+bidWindow
}
function landBidders(s,lot) {
  const local=neighbours(s,lot)
  const entrants=lot.opens>1950?s.network.plants.filter(p=>!p.owned&&p.open&&
    (local.includes(p)||p.rival?.known.length&&rivalProject(s,p,lot)!==null)):local
  return entrants.filter(p=>!activeAccord(s,p)&&!p.parent&&!p.rival?.deal).map(p=>{
    const distance=Math.abs(sites[p.id].gate[0]-lot.frontage[0])
    const premium=1+plantRank(s,p)+Math.round(Math.max(0,10-distance)*s.demand)+(p.rival?.influence>s.month?4:0)
    return {id:p.id,limit:lot.price+bidStep*premium,bid:0}
  })
}
function bidForLand(s,id) {
  const n=s.network,lot=addresses[id]
  if(!Number.isSafeInteger(id)||!lot?.price||lot.opens>year(s)||s.lost||n.land?.[id]||n.auction||s.money<lot.price) return false
  const bidders=landBidders(s,lot)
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
  const rivals=a.bidders.filter(b=>{
    const p=plantAt(s,b.id)
    return !p.owned&&p.open&&!p.parent&&!activeAccord(s,p)
  })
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
    if(!pass) announce(s,lot.town+' · Überboten · '+siteAt(s,next.id).name+' · '+mark(a.price),'warning','land','auction')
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
  book(s,-site.base,site.name+' · '+products[product].name,'investment',plantPoint(id))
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
    const id=Number(key),{product,founder}=title.plan
    const charter=founder&&plantAt(s,founder)?.charter
    const site=plannedBranch(s,id,title.plan)
    const p=newPlant(id,site)
    p.product=product
    p.builtMonth=title.plan.opening
    if(founder) {
      delete title.showResult
      p.founder=founder
      if(charter) p.charter=charter
      rivalNews(s,plantAt(s,founder),'open',id,0,product)
    }
    if(siteOwned(s,title.owner)) {
      p.stock.fill(0)
      Object.assign(p,{owned:true,shares:100,paid:site.base,bought:s.month,opening:0,handover:true})
    } else p.parent=title.owner
    const branches=s.network.branches??=[]
    branches.push(p)
    if(p.owned) {
      // The factory opened at the month boundary, even when the simulation step crossed it.
      siteRun(s,p,Math.min(s.time,s.month*MONTH))
      checkSiteLedger(s)
      printExtra(s,'branch',{site:id,product})
      careerFirst(s,'branch',{site:id,works:site.name,product})
    }
    delete title.plan
    announce(s,site.name+' · Eröffnung · '+products[product].name,'success','land')
  }
}

// Historical titles and live bids refer only to the original firms, never to another branch.
function validateLand(s,fail) {
  const {land={},branches=[],auction:a}=s.network
  const validLot=id=>Number.isSafeInteger(id)&&!!addresses[id]?.price&&addresses[id].opens<=year(s)
  const rival=id=>Number.isSafeInteger(id)&&id>0&&id<=s.network.plants.length
  const price=n=>Number.isSafeInteger(n)&&n>0
  if(!land||typeof land!=='object'||Array.isArray(land)||!Array.isArray(branches)||branches.length>activeLots(s).length) fail()
  const validProduct=({product},founder)=>{
    if(founder===undefined) return branchProducts(s).includes(product)
    if(!rival(founder)||!products[product]||products[product].sector==='sea') return false
    return directorProfile(plantAt(s,founder)).fields.includes(product)||plantAt(s,founder).rival?.known.includes(product)
  }
  const seen=new Set()
  for(const [key,title] of Object.entries(land)) {
    if(String(+key)!==key||!validLot(+key)||!price(title?.price)||title.owner!==0&&!rival(title.owner)) fail()
    const plan=title.plan
    if(plan!==undefined&&(!plan||!validProduct(plan,plan.founder)||plan.founder&&!title.owner||
       !plan.founder&&!siteOwned(s,title.owner)||
       !Number.isFinite(plan.start)||plan.start<0||plan.start>s.time||!Number.isSafeInteger(plan.opening)||
       plan.opening<=s.month||plan.opening>s.month+3)) fail()
  }
  for(const p of branches) {
    if(!validLot(p?.id)||seen.has(p.id)||!land[p.id]||land[p.id].plan||!validProduct(p,p.founder)||
       p.owned!==siteOwned(s,land[p.id].owner)||(!p.founder&&p.shares!==100)||
       !p.owned&&p.parent!==land[p.id].owner) fail()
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
