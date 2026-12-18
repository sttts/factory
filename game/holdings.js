'use strict'

// Industrial change is gradual. The same price and volume effects apply to headquarters and its rivals.
function sectorOutlook(s,id) {
  const age=year(s)-research[id][1]
  const decline=Math.min(1,Math.max(0,(year(s)-1973)/28))
  if([15,21,43].includes(id)) return 1-.41*decline
  if([9,10].includes(id)) return 1-.34*decline
  if([11,12,14,34,35,44].includes(id)) return 1-.28*decline
  if(['electric','future'].includes(products[id].sector)||[41,46,53,54,57,59,60,61].includes(id)) {
    return age<0?1:1+.45*Math.max(0,1-age/25)
  }
  return 1
}
function supplierOutlook(s,material) {
  if(material===0) return sectorOutlook(s,15)
  return material===4?sectorOutlook(s,21):1
}
function plantOutlook(s,p) {
  const site=siteFor(p)
  return site.product===undefined?supplierOutlook(s,site.material):sectorOutlook(s,site.product)
}
function basePlantDemand(s,p) {
  return Math.ceil(siteFor(p).lot*p.level*s.demand*plantOutlook(s,p))
}
function plantDemand(s,p) {
  const qty=basePlantDemand(s,p)
  return p.owned?qty+donationUnits(s,qty):qty
}
function independentOutput(s,p) {
  const {lot,product}=siteFor(p)
  const efficiency=product===undefined?1:rivalEfficiency(s,product)
  const demand=plantDemand(s,p)*(product!==undefined&&activeAccord(s,p)?.product===product ? .8 : 1)
  return Math.floor(Math.min(lot*activeHalls(s,p),demand)*efficiency*rivalAbility(s,p))
}
function depotProceeds(s,m,qty) {
  return Math.floor(qty*s.materials[m]*.88*supplierOutlook(s,m))
}

function openingYear(site) {return site.opens??research[site.product][1]}
function incomingSite(s,id) {
  const district=s.network.district
  if(!district) return sites[id]
  if(id<=s.network.plants.length) return siteAt(s,id)
  return district.plan&&id===s.network.plants.length+1?charterSite(id,district.plan):null
}
const constructionMonths=24
function upcomingWorks(s) {
  const id=s.network.plants.length+1,site=incomingSite(s,id)
  if(!site) return null
  const opening=(openingYear(site)-1950)*12-10
  const left=opening-s.month
  if(left<=0||left>constructionMonths) return null
  return {id,site,opening,left,progress:1-left/constructionMonths}
}

function openIndustries(s) {
  const plants=s.network.plants
  while(plants.length<sites.length-1) {
    const id=plants.length+1,district=s.network.district
    planDistrict(s,id)
    const site=incomingSite(s,id)
    if(!site||year(s)<openingYear(site)) break
    plants.push(district?charteredPlant(id,district.plan):newPlant(id))
    if(district) delete district.plan
    rivalNews(s,plants.at(-1),'open',0,0,site.product)
    announce(s,site.name+' eröffnet ein Werk in '+site.town+'.','info','region')
  }
}

// A majority of all twelve possible neighbours earns the title, even before the last plants arrive.
const magnateGoal=Math.floor((sites.length-1)/2)+1
function controlledPlants(s) {
  return s.network.plants.filter(p=>p.owned).length
}

// Old saves only distinguish independent and wholly owned works.
function holding(p) {return p.shares??(p.owned?100:0)}
function stakeValue(p,points) {return p.ask*points/100}
function remainingPrice(p) {return Math.ceil(stakeValue(p,100-holding(p)))}
function minorityValue(s) {
  return allPlants(s).reduce((sum,p)=>p.owned?sum:sum+stakeValue(p,holding(p)),0)
}
function plantInventory(p) {
  const site=siteFor(p)
  const raw=inventoryValue(p.stock)
  if(site.product===undefined) return raw

  // Sawn timber keeps its inventory value when it leaves the mill for the furniture shop.
  return raw+p.finished*products[site.product===9?10:site.product].cost+(p.started?products[site.material].cost:0)
}

// At control, exchange the listed stake for a book value and inventory. Only the new points cost cash.
function takeShares(s,p,points,amount) {
  const before=holding(p)
  p.shares=before+points
  p.paid=Math.round(((p.paid||0)+amount)*100)/100
  p.counter=0
  p.dividend=0
  if(p.owned) s.assetValue+=amount
  else if(p.shares>=51) {
    hildeTakeover(s,p)
    p.owned=true
    delete p.firstDecision
    delete p.firstOperation
    p.bought=s.month
    takeoverWork(s,p)
    p.net=p.produced=0
    p.opening=plantInventory(p)
    s.assetValue+=stakeValue(p,p.shares)-p.opening
    takeGroup(s,p,amount)
  }
  const action=before<51&&p.owned?'Übernahme':'Anteilskauf'
  book(s,-amount,action+' · '+siteFor(p).name,'shares',plantPoint(p.id))
  if(before<51&&p.owned) checkSiteLedger(s)
  careerDeal(s,p,before,amount)
}
function tradeShares(s,p,points) {
  if(!p||s.lost||p.offer||!Number.isInteger(points)||!points) return false
  const after=holding(p)+points
  if(after<0||after>100||p.owned&&points<0) return false
  const name=siteFor(p).name
  if(points>0) {
    const cost=stakeValue(p,points)
    if(s.money<cost) return false
    takeShares(s,p,points,cost)
  } else {
    const proceeds=stakeValue(p,-points)
    p.shares=after
    p.counter=0
    p.paid=Math.round((p.paid||0)*after/(after-points)*100)/100
    p.dividend=0
    book(s,proceeds,'Anteilsverkauf · '+name,'shares',plantPoint(p.id))
  }
  const text=name+' · '+after+' % · '+(p.owned?'Mehrheit':'Beteiligung')
  if(p.owned&&after-points<51) celebrate(s,text,'exchange','takeover:'+p.id)
  else if(after===points) celebrate(s,text,'exchange','stake:'+p.id)
  else announce(s,text,'success','exchange')
  return true
}

// Independent plants sell a local batch each month. They use the district's input and sales prices.
function outsideResult(s,p,qty=independentOutput(s,p)) {
  const site=siteFor(p),m=site.material
  const fees=site.fee*activeHalls(s,p)
  if(site.product===undefined) return depotProceeds(s,m,qty)-Math.ceil(qty*products[m].cost*.56)-fees
  return Math.round((qty*(s.prices[m]-s.materials[m]-plantUnitFee(m))-fees)*100)/100
}
function plantCapital(p) {
  return siteFor(p).base*(1+p.level*(p.level-1)/2)
}
function plantYield(s,p) {
  return (p.earnings??outsideResult(s,p))*1200/plantCapital(p)
}
function plantRank(s,p) {
  if(!p.open) return 0
  const rate=plantYield(s,p)
  return [4,14,24,34,49].filter(limit=>rate>=limit).length
}
function plantStatus(s,p) {
  const rank=plantRank(s,p)
  const car=directorCars[Math.min(rank,4)]
  const gift=rank<2?null:tributes[Math.min(2,rank-2)]
  return {rank,car,gift,grade:Math.min(3,rank),tier:13+rank}
}
function settleInvestment(s,p,output) {
  const site=siteFor(p),points=holding(p)
  const balance=p.owned?p.net+plantInventory(p):0
  let result
  if(p.owned) {
    result=balance-(p.opening??balance)+(p.transfers||0)
    p.transfers=0
  } else {
    result=outsideResult(s,p,output)
    reportCompetition(s,p,output)
  }
  p.profit=Math.round(result*100)/100

  // Smooth local operating profits so a single lorry does not turn a wooden fence to gold.
  p.earnings=Math.round((p.earnings??p.profit)*84+p.profit*16)/100
  const rate=plantYield(s,p)
  const multiple=Math.min(1.9,Math.max(.35,.68+rate/70+.12*(s.demand-1)))
  if(!p.offer&&!p.rival?.liquidation) {
    const subsidiaries=allPlants(s).reduce((sum,q)=>q.parent===p.id?sum+remainingPrice(q):sum,0)
    p.ask=Math.round(p.ask*.8+(plantCapital(p)*multiple+subsidiaries)*.2)
  }

  // A minority gets its share of half the profit. Consolidated subsidiaries pay outside owners.
  const share=p.owned?points-100:points/2
  p.dividend=p.profit>0?Math.round(p.profit*share)/100:0
  if(p.dividend) {
    const line=p.owned?'Gewinnanteil Dritter':'Dividende'
    book(s,p.dividend,line+' · '+site.name,p.owned?'expense':'dividend',plantPoint(p.id),p.owned?p.id:0)
    if(p.owned) p.net+=p.dividend
  }
  if(p.owned) p.opening=balance+p.dividend
}

// Keep two calendar months in cents. The 120-entry journal can roll over several times in one month.
function recordSitePosting(s,id,cents,type) {
  if(type==='loan'||!cents) return
  const books=s.siteBooks??=[]
  if(books[0]?.month!==s.month) {
    books.unshift({month:s.month,sites:{}})
    books.length=Math.min(books.length,2)
  }
  const site=books[0].sites[id]??={profit:0,cash:0}
  site.cash+=cents
  if(type==='sale'||type==='expense') site.profit+=cents
}

function validateSiteBooks(s,fail) {
  if(s.siteBooks===undefined) return
  if(!Array.isArray(s.siteBooks)||s.siteBooks.length>2) fail()
  let month=s.month+1
  for(const entry of s.siteBooks) {
    if(!Number.isSafeInteger(entry?.month)||entry.month<0||entry.month>=month||
       !entry.sites||typeof entry.sites!=='object'||Array.isArray(entry.sites)) fail()
    month=entry.month
    for(const [key,r] of Object.entries(entry.sites)) {
      if(key!==String(+key)||!addresses[key]||!Number.isSafeInteger(r?.profit)||!Number.isSafeInteger(r.cash)) fail()
    }
  }
}

// Only raw lots and the sawmill's finished boards can feed another plant directly.
function groupSupply(s,p) {
  const suppliers=[p,...allPlants(s).filter(q=>q.owned&&q!==p)]
  const main=[s.product,...s.lines.filter(l=>l.remaining).map(l=>l.product),...s.orderQueue.map(o=>o.product)]
  for(const source of suppliers) {
    const site=siteFor(source)
    if(site.product!==undefined&&site.product!==9) continue
    const material=site.product===9?10:site.material
    const from=source.id
    if(source===p&&main.includes(material)) return {from,to:0,material}
    for(const dest of suppliers) {
      if(dest===source||source!==p&&dest!==p) continue
      const next=siteFor(dest)
      if(next.product!==undefined?next.material===material:material===0&&next.material!==0) {
        return {from,to:dest.id,material}
      }
    }
    if(source===p&&s.skills.includes(material)) return {from,to:0,material}
  }
}

function sectorReport(s,key) {
  let total=0,own=0,now=0,later=0
  const rows=[]
  for(const [id,p] of products.entries()) {
    if((p.sector||'classic')!==key) continue
    const report=marketShare(s,id)
    if(!report.total&&!s.skills.includes(id)&&research[id][1]>year(s)) continue
    total+=report.total
    own+=report.own
    const weight=62/cycleTime(id)
    now+=weight*sectorOutlook(s,id)
    later+=weight*sectorOutlook({month:s.month+120},id)
    rows.push({id,share:report.percent})
  }
  return {rows,share:total?100*own/total:null,trend:now?100*(later/now-1):0}
}
