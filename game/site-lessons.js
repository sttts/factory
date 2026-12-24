'use strict'

// Startup is an estimate. Only a confirmed construction order fixes the branch product.
function siteBudget(s,price,works,plants,committed) {
  const startup=bankAmount(plants.reduce((sum,r)=>sum+r.startup,0))
  const recurring=plants.reduce((sum,r)=>sum+r.monthly,0)
  const reserve=investmentReserve(s,{recurring,committed})
  const cost=bankAmount(price+works+startup)
  const required=bankAmount(cost+reserve)
  return {price,works,startup,recurring,cost,reserve,required,left:bankAmount(s.money-cost),gap:bankAmount(s.money-required)}
}

function branchBudget(s,site,price=0,ordered=false,committed) {
  return siteBudget(s,price,ordered?0:site.base,[siteStartup(s,site)],committed)
}

function sitePlans(s) {
  const {land,auction}=s.network,allowed=branchProducts(s)
  const committed=purchaseBudget(s).committed

  // Every plot offers the same equipment. Prefer paid work, then the lowest available land price.
  const lots=activeLots(s).flatMap(lot=>{
    const title=land?.[lot.id]
    if(title&&!siteOwned(s,title.owner)||plantAt(s,lot.id)||!title?.plan&&!allowed.length) return []
    if(!title&&auction&&auction.id!==lot.id) return []
    const price=title?0:auction?auction.price+(auction.leader?bidStep:0):lot.price
    return [{lot,price,plan:title?.plan}]
  })
  const best=lots.sort((a,b)=>(a.plan?.opening??Infinity)-(b.plan?.opening??Infinity)||a.price-b.price)[0]
  let build
  if(best) {
    const {lot,price,plan}=best
    if(plan) {
      const site=plannedBranch(s,lot.id,plan)
      build={site,opening:plan.opening,...branchBudget(s,site,0,true,committed)}
    } else {
      // Keep the components of the cheapest complete example together, without retaining its recipe.
      const bounds=allowed.map(id=>branchBudget(s,branchSpec(lot.id,id),price,false,committed))
      bounds.sort((a,b)=>a.required-b.required||a.cost-b.cost)
      build={site:lot,...bounds[0]}
    }
  }
  const candidate=linkedPlant(s)
  const buy=candidate&&{...candidate,...siteBudget(s,candidate.price,0,
    takeoverPlants(s,candidate.p).map(p=>siteStartup(s,siteFor(p),p)),committed)}
  return {build,buy}
}

function siteFunding(s,plan) {
  const {price,works,startup,recurring,reserve,required,gap,p,opening}=plan
  let detail
  if(opening) {
    // The total for the first batch is already visible above the fold.
    detail=row('Fixkosten',bankMark(recurring))+row('Material und Verarbeitung',bankMark(bankAmount(startup-recurring)))
  } else {
    const fees=p?row('Anteilskauf · '+(51-holding(p))+' %',bankMark(price)):
      (price?row('Bauland',bankMark(price)):'')+row('Baukosten',bankMark(works))
    detail=fees+row('Erste Produktion',bankMark(startup))
  }
  detail+=row('Betriebsreserve',bankMark(reserve))
  const scale=Math.max(required,s.money,1)*1.02
  const bar='<div class="site-cash" aria-hidden="true"><i class="'+(gap<0?'short':'')+'" style="width:'+
    100*Math.max(0,s.money)/scale+'%"></i><b style="left:'+100*required/scale+'%"></b></div>'
  const difference=gap<0?'<span class="loss">'+bankMark(-gap)+'</span>':profitLabel(gap)
  return row('Kasse',bankMark(s.money))+bar+row('Start inkl. Rücklage',bankMark(required))+
    row(gap<0?'Fehlbetrag':'Frei verfügbar',conditionMark(gap>=0)+' '+difference)+
    panelFold('site-cost','Finanzbedarf · Schätzung',detail)
}

function secondSiteWidget(s,win,key) {
  const plans=sitePlans(s)
  const route=plans[win.sitePlan]?win.sitePlan:plans.build?'build':plans.buy?'buy':null
  const choice=(key,label)=>{
    const plan=plans[key]
    const art='<i class="plan-photo '+key+'"></i>'
    const amount=!plan?'—':key==='build'?'Start ab '+bankMark(plan.cost):'≈ '+bankMark(plan.cost)
    return raceChoice('sitePlan',key,route,art+'<b>'+label+'</b><small>'+amount+'</small>',!plan)
  }
  const options='<div class="site-plans">'+choice('build','Neubau')+choice('buy','Übernahme')+'</div>'
  const plan=plans.build?.opening?plans.build:plans[route]
  if(!plan) return options+group(link('Bauland','land'),link('Konzernübersicht','groupDesk'))
  const {site,p,gap,opening}=plan
  const inspect=p?button('Beteiligungen','stakeAt:'+p.id):button('Bauland','lot:'+site.id)
  if(opening) {
    const paid=siteProduct(site.name,site.product)+'<div>'+row('Bauland',conditionMark(true)+' '+tr('Bezahlt'))+
      row('Baukosten',conditionMark(true)+' '+tr('Bezahlt'))+'</div>'+row('Eröffnung',dateAt(opening))+
      row('Erste Produktion · Schätzung',bankMark(plan.startup))
    return sitePicture(key,paid+siteFunding(s,plan))+paragraph('Das Werk öffnet von selbst. Halte das Geld für die erste Produktion bereit.')+
      group(inspect,link('Kassenbuch','account'))
  }

  const details=p?row(site.name,siteOutput(site))+row('Beteiligung · sofort',holding(p)+' % → 51 %'):
    row(site.name,'Bauzeit · '+mayorMood(s).build+' Monate')+paragraph('Das Produkt wählst du beim Bau. Der Preis ist ein Einstiegsbeispiel.')
  const income=gap<0?incomeStep(s):null
  return sitePicture(key,options+details+siteFunding(s,plan))+
    group(income?.action||'',inspect,link('Kassenbuch','account'))+
    workshopVoice(s,gap<0?'Erst die Rücklage sichern.':'Bis zum ersten Verkauf laufen die Kosten weiter.')
}

function sitePicture(key,body) {
  return '<section class="workshop-picture" data-step="'+key+'">'+body+'</section>'
}
function siteProduct(name,id,raw=false) {
  return '<div class="workshop-stock">'+sampleImage(id,raw)+'<div><b>'+name+'</b><div>'+
    (raw?products[id].material:products[id].name)+'</div></div></div>'
}
function directorLink(id) {
  return button('Werksleitung','visitDirector:'+id)
}

function siteActions(id) {
  return group(button('Werk ansehen','visit:'+id),directorLink(id),link('Werksverkehr','fleet'))
}

// A compatible recipe can still be idle, fully stocked or already covered by incoming supplies.
function siteHomeRoute(s,p) {
  const route=groupSupply(s,p)
  if(route?.from!==p.id||route.to!==0) return
  const stock=stockForecast(s,route.material)
  if(purchaseWindow(s,stock).missing>0) return route
}

function siteSalesLink(id) {
  return button('Verkauf ansehen','visitSales:'+id)
}
function siteSaleStatus(s,p,site) {
  const supplier=site.product===undefined
  const sales=supervision(s,p.id,'sales')
  const owner=siteManager(p)||'Eigenregie'
  const mode=!p.wholesale?'Aus':sales?'Vertrieb':'Ein'
  const retain=supplier&&!sales&&!p.director&&p.wholesale?
    row('Mindestbestand',Math.max(site.lot,routeReserve(s,p.id,site.material))+' Stück'):''
  return row('Werksleitung',owner)+row(supplier?'Überschüsse verkaufen':'Monatsverkauf',mode)+retain
}

// Until the first truck leaves, label the proposed route and never invent a load or a destination.
function siteShipment(s,key) {
  const ready=siteProgress(s)
  const chain=key==='chain'
  const lot=chain?chainProgress(s):ready?.shipment
  const p=ready&&plantAt(s,ready.site)
  const route=lot||(chain?allPlants(s).filter(q=>q.owned&&q.open).map(q=>groupSupply(s,q)).find(Boolean):
    p?.open&&siteHomeRoute(s,p))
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
  const status=lot?'':'<small>'+cargo+' · '+tr('In Planung')+'</small>'
  const body=status+routeView+'<div class="site-steps">'+captions+'</div>'+evidence
  if(!chain&&!route) {
    const advice=!p.open?'Das Werk ruht. Prüfe den Betrieb vor dem Verkauf.':
      !p.wholesale?'Der automatische Verkauf ist aus. Verkaufe neue Ware beim Betriebsbesuch.':
      'Für das Ziel zählt erst der Verkauf neuer Ware. Übernommene Bestände zählen nicht.'
    return sitePicture(key,body+siteSaleStatus(s,p,source))+
      group(p.open?siteSalesLink(from):button('Werk ansehen','visit:'+from),directorLink(from))+
      workshopVoice(s,advice)
  }
  const next=step===2?'Erst der Verbrauch in der Fertigung zählt.':goalStories[key][1]
  const transport=lot?link('Werksverkehr','fleet'):button('Werksverkehr','supplyRoute:'+from)
  const receiving=to===0?link('Produktion','production'):button(receiver,'visit:'+to)
  return sitePicture(key,body)+paragraph(next)+
    group(button('Werk ansehen','visit:'+from),transport,receiving,directorLink(from))+
    workshopVoice(s,step===2?'Der Lastwagen hat seinen Teil getan. Jetzt ist die Maschine dran.':'')
}

// Positive and negative bars share a zero line and a scale across both directors.
function sitePeriod(progress,managed,active,scale,s) {
  const {site,works,product,raw,director}=progress
  const rows=managed?progress.managedMonths:progress.months
  const net=managed?progress.managedTotal:progress.total
  const first=managed?s.month-3:rows[0]?.month??(fullSiteMonth(s.month,progress.controlledSince)?s.month:s.month+1)
  const months=Array.from({length:3},(_,i)=>{
    const m=first+i,r=rows.find(entry=>entry.month===m)
    const label=m<0?'—':dateAt(m)
    if(!r) {
      const status=m<s.month?'—':m===s.month?'Läuft':'Offen'
      return '<div class="site-blank">'+label+'<small>'+status+'</small></div>'
    }
    const value=(r.net>0?'+':'')+bankMark(r.net)
    const bar='<span class="site-axis"><i class="'+(r.net<0?'down':'')+'" style="height:'+
      Math.abs(r.net)*50/scale+'%"></i></span>'
    return raceChoice('siteMonth',site+'-'+m,active,'<small>'+label+'</small>'+bar+'<b>'+value+'</b>')
  }).join('')
  const detail=rows.find(r=>site+'-'+r.month===active)
  const title=managed?director+' · '+works:works
  const sum=net==null?rows.length+' / 3':profitLabel(net)
  const subtotal=!managed&&rows.length&&net==null?
    row('Zwischensumme',profitLabel(bankAmount(rows.reduce((total,r)=>total+r.net,0)))):''
  return '<div class="site-report">'+siteProduct(title,product,raw)+row('Drei Monate',conditionMark(net>0,net!=null&&net<=0,rows.length/3)+' '+sum)+
    '<div class="site-months">'+months+'</div>'+subtotal+(detail?siteBreakdown(detail):'')+'</div>'
}
function siteBreakdown(r) {
  return '<div class="site-detail"><b>'+dateAt(r.month)+'</b>'+row('Umsatz',bankMark(r.sales))+
    row('Einkauf gespart',bankMark(r.savings))+row('Betriebskosten',bankMark(-r.costs||0))+
    row('Transport',bankMark(-r.freight||0))+row(r.director||'Werksleitung',bankMark(-r.salary||0))+
    (r.uses||[]).map(u=>row(u.qty+' × '+products[u.material].material,u.quote==null?'—':bankMark(u.quote))).join('')+'</div>'
}

// When the oldest month rolls out, only the last two results count toward the next close.
function nextSiteResult(months) {
  if(months.length<2) return
  const retained=bankAmount(months.at(-2).net+months.at(-1).net)
  return bankAmount(.01-retained)
}

function siteResults(s,win,managed) {
  const key=managed?'managedPair':'siteProfit'
  const owned=allPlants(s).filter(p=>p.owned&&p.open)
  const sites=managed?managedSites(s).sort((a,b)=>(b.managedTotal>0)-(a.managedTotal>0)||
    b.managedMonths.length-a.managedMonths.length||b.managedTotal-a.managedTotal).slice(0,2):[siteProgress(s)].filter(Boolean)
  const scale=Math.max(1,...sites.flatMap(p=>p.months.map(r=>Math.abs(r.net))))
  const missing=managed?2-sites.length:0
  const open=owned.find(p=>!p.director)
  const lead=missing?open?directorLink(open.id):link('Konzernübersicht','groupDesk'):''
  if(win.siteMonth&&!sites.some(p=>p.months.some(m=>p.site+'-'+m.month===win.siteMonth))) delete win.siteMonth
  const cards=sites.map(p=>sitePeriod(p,managed,win.siteMonth,scale,s)).join('')
  const vacancy=missing?row('Werksleitung',conditionMark(false,false,sites.length/2)+' '+sites.length+' / 2'):''
  const status=missing?'Besetze die Werksleitung an zwei Standorten.':goalStories[key][1]
  const inspect=sites.find(p=>p.site===Number(win.siteMonth?.split('-')[0]))||sites.find(p=>p.total<=0)||sites[0]
  if(!inspect) return sitePicture(key,goalScene('managedPair')+vacancy)+paragraph(status)+group(lead,careerHome())
  const sum=field=>inspect.months.reduce((n,r)=>n+r[field],0)
  const freight=sum('freight')>Math.max(sum('salary'),sum('costs'))
  if(!managed) {
    const need=nextSiteResult(inspect.months)
    const tip=need>0?'Für ein Plus braucht das Werk im nächsten Abschluss mindestens '+unitMark(need)+' Gewinn.':status
    const action=freight?link('Werksverkehr','fleet'):sum('salary')>sum('costs')?directorLink(inspect.site):siteSalesLink(inspect.site)
    return sitePicture(key,cards)+paragraph(tip)+group(button('Werk ansehen','visit:'+inspect.site),action)
  }
  const buttons=freight?group(link('Werksverkehr','fleet'),directorLink(inspect.site),button('Werk ansehen','visit:'+inspect.site)):
    siteActions(inspect.site)
  return sitePicture(key,cards+vacancy)+paragraph(status)+(lead?group(lead):'')+buttons+
    workshopVoice(s,'Zwei Direktionen, zwei Ergebnisse. Den Verlust zu halbieren wäre Buchhaltung für Anfänger.')
}
function siteWidget(s,goal,win) {
  // Replacing a lost facility is a prerequisite of the open goal, never a new lesson.
  const key=goal.key
  const site=siteProgress(s)
  if(key==='secondSite'||!site&&expansionGoals.includes(key)) return secondSiteWidget(s,win,key)
  if(key==='siteDelivery'||key==='chain'||key==='siteProfit'&&!site.delivery) return siteShipment(s,key)
  return siteResults(s,win,key==='managedPair')
}
