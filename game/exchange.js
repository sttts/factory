'use strict'

// Freeze the competition at the start of each month. Buying a factory never rewrites past sales.
function updateVolumes(s) {
  const history=s.volumes??=[]
  if(history[0]?.month===s.month) return history[0]
  const local={},outside={},sources={},owners={}
  for(const p of allPlants(s)) {
    const id=siteFor(p).product
    if(!p.owned&&id!==undefined) {
      const units=p.shop?p.output:independentOutput(s,p)
      local[id]=(local[id]||0)+units
      const book=sources[id]??={}
      book[p.id]=units
      if(p.parent) owners[p.id]=p.parent
    }
  }
  for(const [id] of products.entries()) {
    if(research[id][1]>year(s)) continue
    const demand=Math.round(demandFor(s,id)*rivalEfficiency(s,id))
    outside[id]=Math.max(0,demand-(local[id]||0))
  }
  const entry={month:s.month,main:{},branches:{},local,outside,sources}
  if(Object.keys(owners).length) entry.owners=owners
  // A legacy company can start keeping volume records partway through its first recorded month.
  if(history[0]?.month!==s.month-1&&s.time>s.month*MONTH+step) entry.incomplete=true
  history.unshift(entry)
  history.length=Math.min(12,history.length)
  if(history.length===12) checkRollingLead(s)
  return history[0]
}

// Count units when shipped. Payment, stock movements and changes of ownership have no volume.
function recordSales(s,id,qty,plant=0) {
  if(!qty||!products[id]) return
  const report=updateVolumes(s)
  if(s.finance.crisis&&!s.trial&&!s.design) s.finance.crisis.traded=true
  const book=plant?report.branches:report.main
  book[id]=(book[id]||0)+qty
  checkLead(s,id,plant)
}

function marketShare(s,id) {
  let main=0,branches=0,local=0,outside=0
  for(const m of s.volumes||[]) {
    main+=m.main[id]||0
    branches+=m.branches[id]||0
    local+=m.local[id]||0
    outside+=Math.max(0,(m.outside[id]||0)-(m.main[id]||0)-(m.branches[id]||0))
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
  for(const entry of s.volumes) {
    if(!Number.isSafeInteger(entry?.month)||entry.month<0||entry.month>=newer) fail()
    newer=entry.month
    if(entry.incomplete!==undefined&&entry.incomplete!==true) fail()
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
