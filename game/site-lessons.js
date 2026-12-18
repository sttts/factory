'use strict'

// Reuse the actual quote, land registry and turnkey price. An existing order is already paid for.
function sitePlans(s) {
  const {land,auction}=s.network,allowed=branchProducts(s)
  const build=activeLots(s).flatMap(lot=>{
    const title=land?.[lot.id]
    if(title&&!siteOwned(s,title.owner)||plantAt(s,lot.id)||!title&&!allowed.length) return []
    const product=title?.plan?.product??(allowed.includes(s.product)?s.product:allowed[0])
    if(product==null) return []
    const site=branchSpec(lot.id,product)
    const price=title?0:auction?.id===lot.id?auction.price+(auction.leader?bidStep:0):lot.price
    const works=title?.plan?0:site.base
    return [{site,price,works,opening:title?.plan?.opening,rank:title?0:auction?.id===lot.id?1:2}]
  }).sort((a,b)=>a.rank-b.rank||a.price+a.works-b.price-b.works)[0]
  const candidate=linkedPlant(s)
  const buy=candidate&&{...candidate,works:0}
  const plans={build,buy}
  for(const plan of [build,buy]) {
    if(!plan) continue
    const plants=plan.p?takeoverPlants(s,plan.p).map(p=>siteStartup(s,siteFor(p),p)):[siteStartup(s,plan.site)]
    const startup=bankAmount(plants.reduce((sum,r)=>sum+r.startup,0))
    const monthly=plants.reduce((sum,r)=>sum+r.monthly,0)
    const cost=bankAmount(plan.price+plan.works+startup)
    const reserve=investmentReserve(s,{recurring:monthly})
    Object.assign(plan,{cost,reserve,startup,left:bankAmount(s.money-cost)})
  }
  return plans
}
function secondSiteWidget(s,win,key) {
  const plans=sitePlans(s)
  const route=plans[win.sitePlan]?win.sitePlan:plans.build?'build':'buy'
  const choice=(key,label)=>{
    const plan=plans[key]
    const art='<i class="plan-photo '+key+'"></i>'
    return raceChoice('sitePlan',key,route,art+'<b>'+label+'</b><small>'+(plan?'≈ '+bankMark(plan.cost):'—')+'</small>')
  }
  const options='<div class="site-plans">'+choice('build','Neubau')+choice('buy','Übernahme')+'</div>'
  const plan=plans[route]
  if(!plan) return options+group(link('Bauland','land'),link('Konzernübersicht','groupDesk'))
  const {site,p,price,works,startup,reserve,left,opening}=plan
  const gap=bankAmount(left-reserve),scale=Math.max(reserve*1.12,left,s.money,1)
  const title=p?'Anteile · '+(51-holding(p))+' %':'Bauland'
  const detail=row(title,bankMark(price))+(p?'':row('Baukosten',bankMark(works)))+
    row('Erste Produktion',bankMark(startup))+row('Verfügbar',bankMark(s.money))
  const bar='<div class="site-cash" aria-hidden="true"><i class="'+(gap<0?'short':'')+'" style="width:'+
    100*Math.max(0,left)/scale+'%"></i><b style="left:'+100*reserve/scale+'%"></b></div>'
  const preview=options+row(site.name,siteOutput(site))+(opening?row('Im Bau',dateAt(opening)):'')+
    row('Nach dem Start',bankMark(left))+bar+row('Betriebsreserve',conditionMark(gap>=0)+' '+bankMark(reserve))+
    row(gap<0?'Fehlbetrag':'Frei verfügbar',profitLabel(gap))
  const inspect=p?button('Beteiligungen','stakeAt:'+p.id):button('Bauland','lot:'+site.id)
  const income=gap<0?incomeStep(s):null
  return sitePicture(key,preview)+paragraph(gap<0?'Erst die Rücklage sichern.':goalStories.secondSite[1])+
    group(income?.action||'',inspect,link('Kassenbuch','account'))+
    panelFold('site-cost','Finanzbedarf · Schätzung',detail)+workshopVoice(s,'Die Bank finanziert auch zwei leere Hallen. Die Belegschaft hätte lieber Lohn.')
}

function sitePicture(key,body) {
  return '<section class="workshop-picture" data-step="'+key+'">'+body+'</section>'
}
function siteProduct(name,id,raw=false) {
  return '<div class="workshop-stock">'+sampleImage(id,raw)+'<div><b>'+name+'</b><div>'+
    (raw?products[id].material:products[id].name)+'</div></div></div>'
}
function siteActions(id) {
  return group(button('Werk ansehen','visit:'+id),managementLink(id),link('Werksverkehr','fleet'))
}

// Until the first truck leaves, label the proposed route and never invent a load or a destination.
function siteShipment(s,key) {
  const ready=siteProgress(s)
  const chain=key==='chain'
  const lot=chain?chainProgress(s):ready?.shipment
  const sources=chain?allPlants(s).filter(p=>p.owned&&p.open):ready?[plantAt(s,ready.site)]:[]
  const route=lot||sources.map(p=>groupSupply(s,p)).find(r=>r&&(chain||r.from===ready.site&&r.to===0))
  const from=route?.from??ready?.site
  if(!from||chain&&!route) {
    return sitePicture(key,goalScene('chain')+paragraph(goalStories[key][1]))+
      group(link('Konzernübersicht','groupDesk'),link('Werksverkehr','fleet'),careerHome())
  }
  const source=siteAt(s,from),to=route?.to
  const id=source.product??source.material,raw=source.product==null
  const receiver=to===0?'Stammwerk':to==null?'Kunde':siteAt(s,to).name
  const target=lot?.target??(to?siteAt(s,to).product:route?.material)
  const cargo=raw?products[id].material:products[id].name
  const ends=to==null?['Verladen','Geliefert','Bezahlt']:['Verladen','Eingelagert','Verbraucht']
  const step=!lot?0:lot.stage==='loaded'?1:lot.stage==='received'?2:3
  const captions=ends.map((label,i)=>'<span class="'+(i<step?'gain':'')+'">'+
    conditionMark(i<step)+label+'</span>').join('')
  const truck='<div class="site-truck">'+workshopTruck(s)+'<b>'+(lot?lot.qty+' × '+cargo:'—')+'</b></div>'
  const destination=target==null?toolMark('region'):sampleImage(target,false)
  const routeView='<div class="site-road"><div>'+sampleImage(id,raw)+'<b>'+source.name+'</b></div>'+truck+
    '<div>'+destination+'<b>'+receiver+'</b></div></div>'
  const evidence=lot?.consumed?row('Verbraucht',lot.consumed+' × '+cargo)+(lot.quote!=null?row('Einkauf gespart',bankMark(lot.saving)):''):''
  const status=lot?'':'<small>'+(raw?products[id].material:products[id].name)+' · '+tr('In Planung')+'</small>'
  const body=status+routeView+'<div class="site-steps">'+captions+'</div>'+evidence
  const next=step===2?'Erst der Verbrauch in der Fertigung zählt.':goalStories[key][1]
  const transport=lot?link('Werksverkehr','fleet'):button('Werksverkehr','supplyRoute:'+from)
  const receiving=to===0?link('Produktion','production'):to?button(receiver,'visit:'+to):link('Aufträge','order')
  return sitePicture(key,body)+paragraph(next)+
    group(button('Werk ansehen','visit:'+from),route?transport:'',receiving,managementLink(from))+
    workshopVoice(s,chain&&lot?.stage==='received'?'Der Lastwagen hat seinen Teil getan. Jetzt ist die Maschine dran.':'Der Kunde zahlt für die Ware. Spazierfahrten gehen auf uns.')
}

// Positive and negative bars share a zero line and a scale across both directors.
function sitePeriod(progress,managed,active,scale,s) {
  const {site,works,product,raw,director}=progress
  const rows=managed?progress.managedMonths:progress.months
  const net=managed?progress.managedTotal:progress.total
  const months=Array.from({length:3},(_,i)=>{
    const m=s.month-3+i,r=rows.find(entry=>entry.month===m)
    const label=m<0?'—':dateAt(m)
    if(!r) return '<div class="site-blank">'+label+'<small>—</small></div>'
    const value=(r.net>0?'+':'')+bankMark(r.net)
    const bar='<span class="site-axis"><i class="'+(r.net<0?'down':'')+'" style="height:'+
      Math.abs(r.net)*50/scale+'%"></i></span>'
    return raceChoice('siteMonth',site+'-'+m,active,'<small>'+label+'</small>'+bar+'<b>'+value+'</b>')
  }).join('')
  const detail=rows.find(r=>site+'-'+r.month===active)
  const title=managed?director+' · '+works:works
  const sum=net==null?rows.length+' / 3':profitLabel(net)
  return '<div class="site-report">'+siteProduct(title,product,raw)+row('Drei Monate',conditionMark(net>0,net!=null&&net<=0,rows.length/3)+' '+sum)+
    '<div class="site-months">'+months+'</div>'+(detail?siteBreakdown(detail):'')+'</div>'
}
function siteBreakdown(r) {
  return '<div class="site-detail"><b>'+dateAt(r.month)+'</b>'+row('Umsatz',bankMark(r.sales))+
    row('Einkauf gespart',bankMark(r.savings))+row('Betriebskosten',bankMark(-r.costs||0))+
    row('Transport',bankMark(-r.freight||0))+row(r.director||'Werksleitung',bankMark(-r.salary||0))+
    (r.uses||[]).map(u=>row(u.qty+' × '+products[u.material].material,u.quote==null?'—':bankMark(u.quote))).join('')+'</div>'
}
function siteResults(s,win,managed) {
  const key=managed?'managedPair':'siteProfit'
  const owned=allPlants(s).filter(p=>p.owned&&p.open)
  const sites=managed?managedSites(s).sort((a,b)=>(b.managedTotal>0)-(a.managedTotal>0)||
    b.managedMonths.length-a.managedMonths.length||b.managedTotal-a.managedTotal).slice(0,2):[siteProgress(s)].filter(Boolean)
  const scale=Math.max(1,...sites.flatMap(p=>p.months.map(r=>Math.abs(r.net))))
  const missing=managed?2-sites.length:0
  const open=owned.find(p=>!p.director)
  const lead=missing?open?managementLink(open.id):link('Konzernübersicht','groupDesk'):''
  const cards=sites.map(p=>sitePeriod(p,managed,win.siteMonth,scale,s)).join('')
  const vacancy=missing?row('Werksleitung',conditionMark(false,false,sites.length/2)+' '+sites.length+' / 2'):''
  const status=missing?'Besetze die Werksleitung an zwei Standorten.':goalStories[key][1]
  const inspect=sites.find(p=>p.site===Number(win.siteMonth?.split('-')[0]))||sites.find(p=>p.total<=0)||sites[0]
  if(!inspect) return sitePicture(key,goalScene('managedPair')+vacancy)+paragraph(status)+group(lead,careerHome())
  const sum=field=>inspect.months.reduce((n,r)=>n+r[field],0)
  const freight=sum('freight')>Math.max(sum('salary'),sum('costs'))
  const buttons=freight?group(link('Werksverkehr','fleet'),managementLink(inspect.site),button('Werk ansehen','visit:'+inspect.site)):
    siteActions(inspect.site)
  return sitePicture(key,cards+vacancy)+paragraph(status)+(lead?group(lead):'')+buttons+
    workshopVoice(s,managed?'Zwei Direktionen, zwei Ergebnisse. Den Verlust zu halbieren wäre Buchhaltung für Anfänger.':
      'Die Eröffnung war ein voller Erfolg. Jetzt fehlen nur noch die Einnahmen.')
}
function siteWidget(s,goal,win) {
  // Replacing a lost facility is a prerequisite of the open goal, never a new lesson.
  const key=goal.key
  const site=siteProgress(s)
  if(key==='secondSite'||!site&&expansionGoals.includes(key)) return secondSiteWidget(s,win,key)
  if(key==='siteDelivery'||key==='chain'||key==='siteProfit'&&!site.delivery) return siteShipment(s,key)
  return siteResults(s,win,key==='managedPair')
}
