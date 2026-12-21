'use strict'

// Customers remember the last eight invoices. Older saves still have their lifetime totals.
function recordInvoice(s,client,j,late) {
  const {product,qty,price}=j
  if(!products[product]||!qty||!Number.isFinite(price)) return
  const {income,penalty}=settlement(s,j,s.month*MONTH)
  buyerResult(s,j,late?'late':'met')
  const history=client.history??=[]
  history.unshift({month:s.month,lotId:j.lotId,product,qty,price,income,penalty,late,...modelFields(j)})
  if(history.length>8) history.pop()
  s.onTime=late?0:Math.min(5,(s.onTime||0)+1)
  if(s.onTime===5) careerFirst(s,'punctual',{product,customer:j.name,qty:5})
  if(client.orders===4) careerFirst(s,'loyal',{product,customer:j.name,qty:3})
  if(client.orders===2) {
    careerFirst(s,'regular',{product,customer:j.name,qty:client.orders,amount:income,...modelFields(j)})
    celebrate(s,'Stammkunde · '+j.name+' · Liefervertrag','clients','customer:'+j.name)
  }
}

function reliability(client) {
  return client.orders?Math.round(100*(client.orders-client.late)/client.orders):0
}

// Four fixed lots. A new price reflects both the market and the customer's experience.
function standingQuote(s,name,mode='sign') {
  const client=s.network.clients[name]
  if(!client||client.orders<2||s.lost) return null
  const prior=client.contract
  if(prior) {
    if(prior.renewal||s.month<prior.end-prior.interval||!['renew','negotiate'].includes(mode)) return null
  } else if(mode!=='sign') return null
  const product=prior?.product??client.history?.[0]?.product??s.product
  if(!s.skills.includes(product)) return null
  const price=mode==='renew'?prior.price:Math.round(s.prices[product]*(106+reliability(client)/10))/100
  const qty=24,interval=contractMonths(qty,product)-1
  const start=prior?.end??s.month
  return {name,product,qty,price,interval,start,end:start+4*interval,next:start}
}

function standingLot(contract,release) {
  const {name,product,price,qty,interval}=contract
  return {name,product,price,qty,release,due:release+interval-1,standing:true,...(contract.legacyFinish?{legacyFinish:true}:{})}
}

// Future releases occupy the main line only from their agreed month. Never create an order during a preview.
function standingJobs(s,proposal) {
  const future=[]
  for(const client of Object.values(s.network.clients)) {
    const current=client.contract
    if(!current) continue
    future.push(current)
    if(current.renewal) future.push(current.renewal)
  }
  if(proposal) future.push(proposal)
  const jobs=[]
  for(const contract of future) {
    for(let i=0;i<4;i++) {
      const release=contract.next+contract.interval*i
      if(release>=contract.end) break
      jobs.push(standingLot(contract,release))
    }
  }
  return jobs.sort((a,b)=>a.release-b.release)
}
function standingRisk(plans,unreported=false) {
  for(const [o,p] of plans) {
    if(o.standing&&(!unreported||!o.complaint)&&(p.late||p.issue)) return o
  }
  return null
}

function acceptStanding(s,name,mode,seen) {
  const offer=standingQuote(s,name,mode)
  if(!offer||standingTerms(offer)!==seen) return false
  const client=s.network.clients[name]
  if(client.contract) client.contract.renewal=offer
  else {
    client.contract=offer
    releaseStanding(s,offer)
  }
  announce(s,'Liefervertrag · '+name+' · '+dateAt(offer.start)+' – '+dateAt(offer.end-1),'success','clients')
  return true
}

function standingTerms(offer) {
  return [offer.start,offer.price,offer.product,offer.interval].join('-')
}

function releaseStanding(s,c) {
  if(c.next>s.month||c.next>=c.end) return
  const order=standingLot(c,c.next)
  c.next+=c.interval
  selectOrder(s,order,'standing')
}

function standingMonth(s) {
  for(const client of Object.values(s.network.clients)) {
    let c=client.contract
    if(!c) continue
    if(c.end<=s.month) {
      if(!c.renewal) {
        delete client.contract
        continue
      }
      client.contract=c=c.renewal
    }
    releaseStanding(s,c)
    if(s.month===c.end-c.interval) announce(s,'Vertragsende · '+c.name+' · '+dateAt(c.end-1),'warning','clients','renew:'+c.name)
  }

  // A missed deadline lowers reputation immediately, even when the plant never ships the lot.
  const orders=[s.runout,s.job,...s.orderQueue,...s.lines.filter(l=>l.remaining),...(s.freight||[])]
  for(const job of orders) {
    if(!job?.standing||job.complaint||s.month<=job.due) continue
    job.complaint=true
    changeReputation(s,-7)
    changeFavor(s,-3)
    const name=job.name||job.customer
    announce(s,'Reklamation · '+name+' · '+products[job.product].name,'warning','clients','complaint:'+name)
  }
  const future=standingJobs(s)
  if(!future.length&&!orders.some(o=>o?.standing)) return
  const risk=standingRisk(scheduleOrders(s,[...s.orderQueue,...future]),true)
  if(risk) announce(s,'Stammkunde gefährdet · '+risk.name+' · '+dateAt(risk.due),'warning','clients','risk:'+risk.name)
}
