'use strict'

// A district map is a temporary view. Store the player's actual zoom and position before opening it.
const siteViews=new WeakMap()
function switchWorks(s,id,win) {
  const view=siteViews.get(s)||{current:0,sites:new Map()}
  siteViews.set(s,view)
  const before=toolView?.before||cameraPosition()
  if(view.current!==id&&!following&&!flowFrame) view.sites.set(view.current,before)
  leaveTool()
  const pos=view.sites.get(id)
  if(pos&&id!==view.current) {
    following=null
    Object.assign(camera,pos)
    projectCamera()
  } else showSite(id,win)
  view.current=id
}

const groupPages={sites:'Werke',bids:'Übernahmekandidaten',strategy:'Branchen'}
function groupAction(s,command,arg,win) {
  if(command==='groupView') {
    if(Object.hasOwn(groupPages,arg)) openPanel('groupDesk',arg)
  } else if(command==='supplyRoute') {
    const p=plantAt(s,+arg)
    const route=p?.owned&&groupSupply(s,p)
    if(route) openFreight({...route,type:1})
  } else if(command==='resumeDesk') {
    win.remove()
    const old=win.decisionSource
    if(old?.isConnected) {
      // Moving the current window through the DOM resets its scroll position.
      if(old!==panels.lastElementChild) panels.append(old)

      // Removing the back bar temporarily shortens the scroll range at the end of long reports.
      arrangeDesk()
      old.querySelector('.content').scrollTop=win.decisionScroll
    } else if(s.visit) openPanel('visit')
  } else return false
  return true
}

function deliveryDates(s,id) {
  if(!id) {
    const jobs=orderEntries(s).filter(e=>e.left!=null).map(e=>e.order).sort((a,b)=>a.due-b.due)
    return jobs.length?button(jobs.length+' · '+dateAt(jobs[0].due),'panel:order'):'—'
  }
  const trips=s.network.trips.filter(t=>!t.returning&&(t.from===id||t.to===id))
  const scheduled=s.network.routes.find(t=>t.from===id||t.to===id)
  const lines=trips.map(t=>t.queued?'Wartet auf freien Weg':'≈ '+Math.ceil(deliveryClock(t).left)+' s')
  if(scheduled) lines.push(scheduled.missed?missedTrips[scheduled.missed]:dateAt(scheduled.next??s.month+1))
  return lines.length?button(lines.join(' · '),'editRoute:'+routeKey(trips[0]||scheduled)):'—'
}

function worksLimit(s,p) {
  if(!p) return stoppage(s)?.[1]||(s.job?stages[paceSetter(s)].name:'—')
  const site=siteFor(p),plan=directorPlan(s,p,site)
  if(plan.hold) return plan.hold
  if(depotSpace(s,p.id)<=0&&site.product===undefined) return 'Ziellager voll'
  if(site.product!==undefined&&!p.started&&!p.stock[site.material]&&(!p.sourceLocal||supervision(s,p.id,'buying'))) return 'Material fehlt'
  if(plantDemand(s,p)>site.lot*activeHalls(s,p)) return 'Kapazität'
  return '—'
}
function worksCapital(s,p) {
  if(!p) {
    const works=[...s.presses,...s.objects,...s.fittings].filter(o=>o.buildUntil>s.time)
    return works.length?works.length+' · '+countdown(Math.max(...works.map(o=>o.buildUntil))-s.time)+' s':
      button('Investitionsvergleich','invest:list')
  }
  if(p.buildUntil>s.time) return 'Im Bau · '+countdown(p.buildUntil-s.time)+' s'
  return p.level<3&&plantDemand(s,p)>siteFor(p).lot*p.level?'Halle · '+mark(siteFor(p).base*p.level):'—'
}

function partnership(s,p) {
  const route=groupSupply(s,p)
  if(!route) return ''
  const {from,to,material}=route
  const cost=unitMark(tripPrice(s,1))
  const label=addresses[from].town+' → '+addresses[to].town
  return row(products[material].material+' · '+cost+' je Fahrt',p.owned?button(label,'supplyRoute:'+p.id):label)
}

function siteResult(s,id,report) {
  const p=id?plantAt(s,id):null,site=p?siteFor(p):sites[0]
  const usage=p?100*p.output/Math.max(1,site.lot*activeHalls(s,p)):stageUsage(s,paceSetter(s))
  const result=report?.sites[id]
  const value=key=>result?profitLabel(result[key]/100):'—'
  return '<section class="siteLine" style="border-color:'+site.color+'">'+
    '<div class="report-heading"><div>'+siteHeading(p?site:{...site,product:s.product})+'</div>'+button('Werk zeigen','locate:'+id)+'</div>'+
    '<div class="work-totals"><div>Gewinn<b>'+value('profit')+'</b></div><div>Cashflow<b>'+value('cash')+
    '</b></div><div>Auslastung<b>'+shareText(Math.min(100,usage))+'</b></div></div>'+
    row('Engpass',worksLimit(s,p))+row('Liefertermin',deliveryDates(s,id))+row('Ausbau',worksCapital(s,p))+
    (p?partnership(s,p):'')+group(managementLink(id),!id?link('Materialfluss','production'):'')+'</section>'
}

function takeoverSheet(s,p,next) {
  const site=siteFor(p),price=stakeValue(p,51-holding(p))
  const remaining=Math.max(0,site.lot*activeHalls(s,p)-(p.profit==null?independentOutput(s,p):p.output))
  return '<section class="siteLine" style="border-color:'+site.color+'">'+
    '<div class="report-heading"><div>'+siteHeading(site)+'</div>'+button(p.offer?'Prüft Gebot':'Verhandeln','visit:'+p.id)+'</div>'+
    row(siteOutput(site)+' · '+holding(p)+' % → 51 %',unitMark(price))+row('Betriebsrendite p. a.',returnLabel(s,p))+
    row('Freie Kapazität',canSeeWorks(s,p)?remaining+' / '+site.lot*activeHalls(s,p):'Kein Zutritt')+partnership(s,p)+takeoverReserve(next-price)+'</section>'
}

function groupStrategy(s) {
  const patents=Object.entries(s.patents?.cases||{}).filter(([,c])=>patentState(s,c)==='active')
  const items=patents.map(([key,c])=>row(patentTitle(key),dateAt(c.filed+patentReview+patentTerm))).join('')
  return group(button('Patentbüro','patentOffice'),marketPanelLink(s,s.product))+
    (items?'<b>Patentschutz bis</b>'+items:'')+paragraph('Marktanteile nach Stückzahl · Nachfrage in 10 Jahren, geschätzt.')+
    Object.entries(sectors).map(([key,title])=>{
      const {rows,share,trend}=sectorReport(s,key)
      if(!rows.length) return ''
      const sign=Math.abs(trend)<.05?'→ ':trend<0?'↘ ':'↗ +'
      return '<details class="siteLine" data-fold="sector-'+key+'"><summary><b>'+title+'</b> · '+shareText(share)+
        ' · <span class="'+(trend<0?'loss':'gain')+'">'+sign+shareText(trend)+'</span></summary>'+
        rows.map(({id,share})=>row(button(products[id].name,'volumes:'+id),shareText(share))).join('')+'</details>'
    }).join('')
}

function groupPanel(s,page='sites') {
  const bar=group(...Object.entries(groupPages).map(([key,label])=>button(label,'groupView:'+key,page===key)))
  if(page==='strategy') return bar+groupStrategy(s)
  if(page==='bids') {
    const next=forecastCash(s).next
    return bar+salaryRows(s)+
      row('Verfügbar',unitMark(s.money))+s.network.plants.filter(p=>!p.owned).map(p=>takeoverSheet(s,p,next)).join('')+
      group(link('Werkskarte','region'),link('Hausbank','bank'))
  }
  const report=s.siteBooks?.find(entry=>entry.month===s.month-1)??s.siteBooks?.[0]
  return bar+row('Gewinn · Cashflow',dateAt(report?.month??s.month))+paragraph('Zentrale Kosten im Stammwerk. Cashflow ohne neue Kredite.')+
    routineOffer(s,'director')+managementSites(s).map(id=>siteResult(s,id,report)).join('')+group(link('Werksverkehr','fleet'),link('Werkskarte','region'))
}
