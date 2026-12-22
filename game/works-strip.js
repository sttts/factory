'use strict'

// Reattach the original order and supply controls with their menu references intact.
const homeButtons=new Map([...document.querySelectorAll('#deals button')].map(btn=>[btn.dataset.deal,btn]))
const homeTasks=new Set(['order','purchase','production','holiday','rail','offers','tender'])

// The current kit has already paid for its inputs. Only the next one can be short.
function worksRun(s,p,site) {
  const m=site.material
  if(p.rival?.incident) return {status:'Störung',tone:'late'}
  if(!p.open) return {status:'Ruhend'}
  const paused=p.shop?.tools.findIndex(t=>t.paused&&t.progress<1)??-1
  if(paused>=0) return {status:'Ausgeschaltet',tone:'late',paused}
  if(p.started) return {status:'Fertigung läuft'}
  if(p.director||supervision(s,p.id,'production')) {
    const {hold}=directorPlan(s,p,site)
    if(hold) return {status:hold,tone:hold==='Bedarf gedeckt'?'normal':'soon'}
  }
  if(depotSpace(s,p.id)<=0&&(site.product===undefined?!m||!p.stock[0]:!p.stock[m]))
    return {status:'Ziellager voll',tone:'late'}
  if(site.product===undefined) return {status:'Bereit'}
  if(!p.stock[m]&&(!p.sourceLocal||!s.available[m]||supervision(s,p.id,'buying'))) {
    if(inbound(s,p.id,m)) return {status:'Wartet auf Lieferung',tone:'soon'}
    return {status:'Material fehlt',tone:'late'}
  }
  const cost=bankAmount(plantUnitFee(site.product)+(p.stock[m]?0:s.materials[m]))
  return s.money<cost?{status:'Geld fehlt',tone:'late'}:{status:'Bereit'}
}

// Branches sell existing goods against local demand. Supplier yards settle an entire batch each month.
function worksCards(s,p) {
  const site=siteFor(p),m=site.material,finished=site.product!==undefined
  const capacity=site.lot*activeHalls(s,p)
  const {status,tone,paused}=worksRun(s,p,site)
  const reserved=inbound(s,p.id,m),stock=p.stock[m]
  const short=finished&&p.open&&!reserved&&stock<=capacity*.15&&(!p.sourceLocal||!s.available[m]||supervision(s,p.id,'buying'))
  const card=(key,art,title,detail,amount,total,auto,tone='normal')=>({
    key,branch:p.id,art,title,detail,left:null,auto:!!auto,tone,panel:'plant',
    value:String(amount),progress:Math.min(1,amount/Math.max(1,total))
  })
  const inventory=card('worksStock','cargo','Vorrat',products[m].material,stock,capacity,
    finished?p.sourceLocal||supervision(s,p.id,'buying')===2:p.wholesale,short&&status!=='Bedarf gedeckt'?'soon':'normal')
  const run=card('worksRun','machines','Produktion',status,finished?p.work:p.output,finished?1:capacity,p.open,tone)
  run.value=finished?Math.floor(100*p.work)+' %':p.output+' / '+capacity
  run.station=paused
  const lines=s.network.routes.filter(r=>r.to===p.id||r.from===p.id)
  const missed=lines.find(r=>r.missed)
  const route=missed||lines[0]
  const transport=card('worksTransit','fleet','Werksverkehr',missed?missedTrips[missed.missed]:
    route?routeLabel(route):'Transport planen',lines.length,lines.length,lines.length,missed?'soon':'normal')
  transport.route=route
  if(!finished) return [inventory,run,transport]
  const sales=card('worksSale',null,'Verkauf',products[site.product].name,p.finished,p.nextSales,p.wholesale)
  sales.value=p.finished+' / '+p.nextSales
  return [sales,inventory,run,transport]
}

// Open the same controls used on the map. Selecting a card never buys, sells or dispatches anything.
function openWorksCard(item) {
  const p=plantAt(state,item.branch)
  if(!p?.owned||worksId!==p.id) return
  if(item.key==='worksTransit') {
    const route=item.route||(stagedWorkshop(p)&&siteFor(p).product!==9?
      {from:0,to:p.id,material:siteFor(p).material}:{from:p.id,to:0})
    return openFreight(route,item.route&&routeKey(route))
  }
  visitSite(p.id,item.station??-1)
  const command=item.key==='worksSale'?'finishedSale':item.key==='worksStock'?
    stagedWorkshop(p)?'sourceLocal':'shipFrom':item.station!=null?'worksPause':'runPlant'
  $('#win-plant [data-action^="'+command+'"]')?.scrollIntoView({block:'center'})
}

function worksProblem(item,danger) {
  if(item.stock) {
    if(item.failedVendor) return 'Lieferantenpleite'
    return item.blocked||(danger==='alert'?'Lieferlücke':'Wenig Material')
  }
  if(item.key==='order') {
    const late=item.lots?.find(lot=>lot.race.risk==='late')
    return orderWarning(item)||(late||item.lots?.[0])?.issue||'Liefertermin gefährdet'
  }
  if(item.key==='worksStock') return 'Wenig Material'
  return item.key==='production'||item.branch?item.detail:item.title
}

// Use the very same gauges as the visible strip, even when headquarters is off screen.
function worksWarning(items,previous) {
  const active=new Set()
  let warning
  for(const item of items) {
    const alarms=deliveryAlarms(item)
    const gauge=item.stock?supplyGauge(item):dealGauge(item.lots?.[0]||item)
    const danger=alarms?.size?'alert':dealDanger(item,gauge.tone)
    if(!danger||warning&&danger==='watch') continue

    // Track every idle line even behind an earlier forecast or an unrelated red tile.
    const key=item.branch?item.key+':'+item.detail:item.key
    const raised=[]
    if(danger==='alert') {
      active.add(key)
      for(const [id,row] of alarms||[]) {
        const event=key+':'+id
        active.add(event)
        if(!previous?.active.has(event)) raised.push(row)
      }
    }

    // Keep a new problem selected ahead of forecasts until it clears or another one arrives.
    const actual=!!alarms?.size||!!item.branch||item.key==='production'
    const pulse=danger==='alert'&&(raised.length>0||!previous?.active.has(key))
    const rank=danger==='watch'?0:!actual?1:pulse?3:2
    if(warning&&(warning.rank>rank||warning.rank===rank&&previous?.key!==key)) continue
    const text=worksProblem(item,danger)
    warning={danger,text,key,item,active,raised,pulse,rank,actual}
  }
  return warning
}

function worksDeals(s,home) {
  const ids=managementSites(s)
  if(worksMenu.game!==s||!ids.includes(worksId)||ids.length===1&&worksHome.hasAttribute('aria-haspopup')) restoreWorksMenu(s)
  if(ids.length===1) {
    // A first takeover can introduce an alarm. Existing alarms on a resumed group remain silent.
    worksMenu.warnings??=new Map()
    return home
  }

  // Keep group finances, acquisitions and shared decisions available in every works.
  const cards=new Map(ids.map(id=>[id,id?worksCards(s,plantAt(s,id)):[]]))
  const items=worksId?[...cards.get(worksId)]:[]
  for(const item of home) {
    if(homeTasks.has(item.key)) {
      cards.get(0).push(item)
      if(worksId) continue
    }
    if(item.key.startsWith('trip:')&&!item.key.split(':').slice(1).includes(String(worksId))) continue
    items.push(item)
  }
  updateWorksMenu(s,cards)
  return items
}
