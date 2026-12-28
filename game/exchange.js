'use strict'

// Freeze the competitors and opening estimates. Buying a factory never rewrites past sales.
function updateVolumes(s) {
  const history=s.volumes??=[]
  if(history[0]?.month===s.month) return history[0]
  const local={},outside={},sources={},owners={},paused=[]
  for(const p of allPlants(s)) {
    const id=siteFor(p).product
    if(!p.owned&&id!==undefined) {
      const units=p.shop?p.output:independentOutput(s,p)
      local[id]=(local[id]||0)+units
      const book=sources[id]??={}
      book[p.id]=units
      if(!units&&!rivalAbility(s,p)) paused.push(p.id)
      if(p.parent) owners[p.id]=p.parent
    }
  }
  for(const [id] of products.entries()) {
    if(research[id][1]>year(s)) continue
    const demand=Math.round(demandFor(s,id)*rivalEfficiency(s,id))
    outside[id]=Math.max(0,demand-(local[id]||0))
  }
  const entry={month:s.month,main:{},branches:{},local,outside,sources}
  if(paused.length) entry.paused=paused
  if(Object.keys(owners).length) entry.owners=owners
  // A legacy company can start keeping volume records partway through its first recorded month.
  if(history[0]?.month!==s.month-1&&s.time>s.month*MONTH+step) entry.incomplete=true
  history.unshift(entry)

  // Market shares include this month. Keep its outgoing comparator for the closed year.
  if(history.length>12) s.previousVolume=history.pop()
  if(history.length===12) checkRollingLead(s)
  return history[0]
}

// Independent plants sell their completed output at close, before incidents and ownership
// change for the new month. Replace the opening estimate in that month's book only.
function closeRivalSales(s,plants) {
  const m=s.volumes?.find(book=>book.month===s.month-1)
  if(!m?.sources) return
  const paused=new Set(m.paused)
  const demand=new Map()
  for(const p of plants) {
    const id=siteFor(p).product
    const sources=m.sources[id]
    if(p.owned||sources?.[p.id]===undefined) continue
    if(!demand.has(id)&&m.outside[id]!=null) demand.set(id,m.local[id]+m.outside[id])
    m.local[id]+=p.output-sources[p.id]
    sources[p.id]=p.output
    if(!p.output&&(!p.open||p.rival?.incident)) paused.add(p.id)
    else paused.delete(p.id)
  }
  for(const [id,n] of demand) m.outside[id]=Math.max(0,n-m.local[id])
  if(paused.size) m.paused=[...paused]
  else delete m.paused
}

// Count units when shipped. Payment, stock movements and changes of ownership have no volume.
function recordSales(s,id,qty,plant=0,lot) {
  if(!qty||!products[id]) return
  const report=updateVolumes(s)
  if(s.finance.crisis&&!s.trial&&!s.design) s.finance.crisis.traded=true
  const book=plant?report.branches:report.main
  book[id]=(book[id]||0)+qty
  const loads=report.loads??=[]
  loads.push({product:id,day:Math.max(0,Math.min(MONTH,s.time-report.month*MONTH)),qty,
    total:lot?.qty??qty,lot:lot?.lotId??0})
  checkLead(s,id,plant)
}

// A mixed truck can leave before the invoice. Old saves have uncredited cargo on the road.
function recordLotSales(s,lot,sent) {
  const prior=lot.volumeSent??lot.firstDrop?.qty??0
  if(sent<=prior) return
  recordSales(s,lot.product,sent-prior,0,lot)
  if(sent<lot.qty) lot.volumeSent=sent
}

function outsideDemand(m,id) {
  return Math.max(0,(m.outside[id]||0)-(m.main[id]||0)-(m.branches[id]||0))
}

// Without a local producer an outside firm keeps half the opening market.
// Its sales cannot create spare demand for a new spot order.
function outsideSales(m,id) {
  const base=m.local[id]?0:Math.ceil((m.outside[id]||0)/2)
  return Math.max(base,outsideDemand(m,id))
}

function marketShare(s,id,books=s.volumes||[]) {
  let main=0,branches=0,local=0,outside=0
  for(const m of books) {
    main+=m.main[id]||0
    branches+=m.branches[id]||0
    local+=m.local[id]||0
    outside+=outsideSales(m,id)
  }
  const own=main+branches,total=own+local+outside
  return {main,branches,own,local,outside,total,percent:total?100*own/total:null}
}

// Early production by the player or a local pioneer can create a market before general release.
function marketListed(s,id,report) {
  return s.skills.includes(id)||research[id][1]<=year(s)||(report??marketShare(s,id)).total>0
}

function validateVolumes(s,fail) {
  if(s.volumes===undefined) return
  if(!Array.isArray(s.volumes)||s.volumes.length>12) fail()
  let newer=s.month+1
  if(s.previousVolume!==undefined&&s.volumes.length!==12) fail()
  for(const entry of s.previousVolume===undefined?s.volumes:[...s.volumes,s.previousVolume]) {
    if(!Number.isSafeInteger(entry?.month)||entry.month<0||entry.month>=newer) fail()
    newer=entry.month
    if(entry.incomplete!==undefined&&entry.incomplete!==true) fail()
    validateRaceHistory(entry,fail)
    if(entry.owners!==undefined) {
      if(!entry.owners||typeof entry.owners!=='object'||Array.isArray(entry.owners)) fail()
      for(const [id,owner] of Object.entries(entry.owners)) {
        if(id!==String(+id)||!addresses[id]||!Number.isSafeInteger(owner)||!owner||!sites[owner]||owner===+id) fail()
      }
    }
    if(entry.sources!==undefined) {
      if(!entry.sources||typeof entry.sources!=='object'||Array.isArray(entry.sources)) fail()
      for(const [product,book] of Object.entries(entry.sources)) {
        if(!products[product]||!book||typeof book!=='object'||Array.isArray(book)) fail()
        let total=0
        for(const [id,n] of Object.entries(book)) {
          if(id!==String(+id)||!addresses[id]||!Number.isSafeInteger(n)||n<0) fail()
          total+=n
        }
        if(total!==entry.local?.[product]) fail()
      }
    }
    for(const key of ['main','branches','local','outside']) {
      const row=entry[key]
      if(!row||typeof row!=='object'||Array.isArray(row)) fail()
      for(const [id,value] of Object.entries(row)) {
        if(!/^\d+$/.test(id)||!products[id]||!Number.isSafeInteger(value)||value<0) fail()
      }
    }
  }
}
