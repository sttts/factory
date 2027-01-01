'use strict'

// Compare the destination, not the live item that gets replaced on every refresh.
function dealPressTarget(target) {
  const btn=target.closest('#business [data-deal]')
  const item=btn?.deal
  if(!item) return null
  const {key,panel,id,stock,branch,station,route}=item
  if(stock) {
    if(target.closest('.material-more')) return [btn,key,'list']
    const column=supplyColumn(target)
    return [btn,key,column,column??materialKey(item)]
  }
  if(branch) return [btn,key,branch,station,route&&routeKey(route)]
  return [btn,key,panel,id,item.atPond,item.device,item.target]
}

// Keep the target tied to the entry, even when a new auction arrives or a truck leaves the list.
function openDeal(item,material) {
  const {key,panel,id}=item
  if(item.branch) return openWorksCard(item)
  if(key==='order'||key==='holiday') {
    openPanel('order','all')
    const win=$('#win-order')
    if(win) {
      win.fromCounter=key==='order'
      win.bonusOrder=key==='holiday'?state.job:null
      refreshOrders(win,state)
      const target=key==='holiday'&&win.querySelector('.lot-choice:not([hidden]) [data-queue=holiday]')
      if(target) target.closest('article').scrollIntoView({block:'start'})
      const focus=target||win.querySelector('.proposals button,.order-slip,.order-new button')
      focus.focus({preventScroll:true})
    }
    return
  }

  // The compact rows share one tap target. Every material remains reachable in the picker.
  if(key==='purchase') return showSupplierMenu($('#deals').icons?null:material)
  if(item.atPond) return focusTownSite(bathingPond,$('#win-mayor'))
  if(key==='lab') {
    if(!item.ready) return id==null?openPanel('lab'):readTechnology(id)
    delete state.completedResearch
    if(item.device) beginConstruction(item.device)
    else if(item.target==='product') showOffer(techProduct(id))
    else openPanel(item.target)
    updateUI(true)
    return
  }
  if(key==='production') {
    if(id) return showProblem(id)
    return openPanel('production')
  }
  if(key==='credit') {
    openPanel('bank')
    const win=$('#win-bank')
    win.bankPage=state.loans.length?'loans':'line'
    delete win.bankTarget
    refreshPanel(win)
    return
  }
  if(panel==='product') return showOffer()
  if(panel==='land') return showLot(id)
  if(panel==='fleet'&&key.startsWith('trip:')) {
    const trip=state.network.trips.find(t=>key==='trip:'+t.from+':'+t.to)
    if(trip) openFreight(trip,routeKey(trip))
    return
  }
  if(panel==='plant'&&key.startsWith('rival:')&&boycottAt(state,plantAt(state,id))) return showRival(id)
  if(panel==='plant') return visitSite(id)
  if(panel==='object') {
    selected=lineMachine(state,id)
    if(!selected) return
  }
  openPanel(panel)
}

function dealClock(left) {
  return left===null?'':clockText(secondsLeft(left))
}

function clockText(seconds) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

// A single marker sits at the deadline, clear of the clock and the tile's main illustration.
const dealMarker='<svg viewBox="0 0 32 32">'+
  '<g class="deadline"><circle cx="16" cy="16" r="15" fill="var(--disc)" stroke="#fff9df" stroke-width="2"/>'+
  '<path fill="var(--symbol)" d="M13 5.6h6l-1 13h-4Z"/><circle fill="var(--symbol)" cx="16" cy="23.1" r="2.65"/></g>'+
  '<g class="gear" stroke="#283f49" stroke-linejoin="round" stroke-width="2.3">'+
  '<path fill="#94acaf" d="M13 2h6l.8 4 2 .9 3.5-2.2 4 4.8-2.7 3.2.7 2.4 3.2 1.7-1.6 5.4-3.8-.2-1.6 1.8.4 3.9-5.3 2.4-2.2-3.1h-2.5l-2.4 3-5-3 1-3.7-1.8-1.9-3.8-.1L1 15.6l3.6-1.4.8-2.3-2.3-3.2L7.6 4l3.5 2.3 1.5-.6Z"/>'+
  '<circle cx="16" cy="16" r="5.6" fill="#fff9e2"/></g></svg>'

function initDeal(btn,item) {
  btn.dataset.deal=item.key
  btn.innerHTML='<span><strong></strong><small></small></span><b></b><i aria-hidden="true">'+dealMarker+'</i>'
  const tool=item.art||{market:'fleet',land:'district',plant:'hall',fleet:'fleet',object:'machines',production:'machines',visit:'region',rail:'cargo'}[item.panel]
  if(item.key==='pond') btn.prepend(pondIcon())
  else if(item.key==='worksSale') btn.prepend(panelIcon('order'))
  else if(tool) btn.insertAdjacentHTML('afterbegin',toolMark(tool))
  else btn.prepend(panelIcon({offers:'market',holiday:'account'}[item.key]||item.panel))
  if(item.stock) btn.querySelector('small').innerHTML='<em></em>'

  // Keep the press in place as the live diagnosis changes under the pointer.
  if(item.key==='production'||item.key==='worksRun') btn.firstElementChild.insertAdjacentHTML('beforeend',
    '<g class="production-warning" transform="translate(20 12) scale(1.16)">'+alertIcons.warning+'</g>')

  // The entire order tile, including the crate, has one destination.
  btn.onclick=e=>{
    closeDeskMenu()
    if(e.target.closest('.material-more')) {
      if(activeMenu!==supplierMenu) showSupplierMenu()
      if(activeMenu===supplierMenu) toggleMaterials(true)
    } else openDeal(btn.deal,supplyColumn(e.target))
  }
}

// Deadlines run down. Deliveries and research fill up, then lead to the next action.
function dealGauge(item) {
  const {key='',left,duration,progress,filling,ready,waiting,work,margin,uncertain}=item
  let {tone='normal'}=item
  const passive=filling||['cash','rail','visit','lab'].includes(key)||key.startsWith('trip:')||key.startsWith('plant:')
  const fraction=duration?Math.min(1,left/duration):0
  const fill=ready?1:progress??(passive?1-fraction:fraction)
  const width=Math.ceil(fill*1000)/10+'%'
  if(ready) tone='ready'
  else if(waiting) tone='waiting'
  else if(work!=null) tone=margin<=0?'late':uncertain||margin<=motionSeconds(3)?'soon':'safe'
  else if(item.issue) tone=left===0?'late':'soon'
  else if(progress==null&&left===null) tone='open'
  else if(passive) tone='passive'
  else if(progress==null) tone=!left?'late':fraction<=.25?'soon':'normal'
  return {tone,width,passive}
}

function dealProgress(btn,item) {
  const {key,left,duration,progress,ready,waiting,work}=item
  const {tone,width,passive}=dealGauge(item)

  // Deadlines count down towards the required work. Passive events advance to the finish.
  if(key&&!item.stock) {
    const marker=ready||waiting||tone==='open'||item.issue?null:work!=null?work/duration:passive?1:progress==null?0:null
    setDealPoint(btn,marker)
  }
  if(btn.dataset.tone!==tone) btn.dataset.tone=tone
  if(btn.style.getPropertyValue('--left')!==width) btn.style.setProperty('--left',width)
}

function setDealPoint(btn,ratio) {
  const pos=ratio==null?'':Math.max(0,Math.min(100,ratio*100)).toFixed(2)+'%'
  if(btn.style.getPropertyValue('--point')!==pos) btn.style.setProperty('--point',pos)
  btn.toggleAttribute('data-point',!!pos)
}

// A mandate supersedes the stored switch. An adviser cannot sign for the player.
function taskStatus(s,role,enabled,mode=supervision(s,0,role)) {
  const active=mode?mode===2:enabled

  // Name the player's job from day one. Hilde introduces the switch after the third receipt.
  if(role==='buying'&&!mode&&!active&&!s.guidance?.buyingIntroduced)
    return {active,label:tr('Du bestellst selbst')}
  const label=tr(mode===2?'Delegiert':mode===1?'Nur Vorschläge':active?'Automatik an':'Automatik aus')
  const owner=mode?executive(s,role)[0]:active?'':tr(role==='buying'?'Du bestellst selbst':'Chefsache')
  return {active,label,owner}
}

function buyingStatus(s) {
  return taskStatus(s,'buying',s.autoBuy)
}

// The mark refers to the decision on this card, not to the entire factory.
function dealResponsibility(s,item) {
  const {key,service}=item
  if(item.branch) return {active:item.auto,label:tr(item.auto?'Läuft automatisch':'Chefsache'),scope:siteFor(plantAt(s,item.branch)).name}
  if(item.part) return taskStatus(s,'buying',s.network.buyParts,0)
  if(item.stock) return buyingStatus(s)
  if(key==='order'||key==='offers') return {...taskStatus(s,'sales',s.autoOrder),scope:tr('Folgeaufträge')}
  if(key==='production') {
    if(service) {
      return {...taskStatus(s,'technical',careEnabled(s,service),careAuthority(s,service)),scope:tr('Wartung')}
    }
    return {...taskStatus(s,'production',false),scope:tr('Produktionsleitung')}
  }

  // A running project needs no approval. Choosing what to research next is always the owner's job.
  const active=!!(item.filling||item.atPond||!item.ready&&(
    ['cash','credit','rail','visit','holiday'].includes(key)||key.startsWith('trip:')||
    key.startsWith('plant:')||key==='lab'&&s.research))
  return {active,label:tr(active?'Läuft automatisch':'Chefsache')}
}

// Include separate in-house transfers and usable substitutes in the accessible description.
function stockLedger({yard,unloading,moving,machines,substitutes,inbound}) {
  const lines=[['Anlieferungslager',yard],['An den Maschinen',machines]]
  if(unloading) lines.push(['Wird entladen',unloading])
  if(moving) lines.push(['Im Werk unterwegs',moving])
  if(substitutes) lines.push(['Passende Vorprodukte',substitutes])
  lines.push(['Unterwegs',inbound])
  return lines.map(([name,n])=>tr(name)+' '+n).join(' · ')
}

function supplyDifference(cover,lead) {
  return clockText(Math.abs(secondsLeft(cover)-secondsLeft(lead)))
}

// The first short delivery may cover only part of the wait for the next truck.
function supplyMargin(item) {
  const {supply,lead,cover}=item.stock
  const available=supply?.cover??cover
  const required=supply?supplyReadyIn(supply.incoming):lead
  if(available==null||required==null) return
  const margin=available-required
  return {margin,name:margin<0?'Lieferlücke':supply?'Zeitpuffer':'Bestellen binnen',time:supplyDifference(available,required)}
}

// Place a real pallet in front of the matching vehicle and machine, as on the shop floor.
function supplyPictures(s,item,canvases,quantities,vintage) {
  const id=item.stock.id
  const side=s.lines.find(l=>l.product===id&&l.remaining)
  const active=id===s.product?activeFinisher(s)||s.presses[0]:side&&lineMachine(s,side.id)
  const machine=active||forecastLine(s,id).tools[0]
  const prior=ctx
  try {
    for(const [i,canvas] of canvases.entries()) {
      const n=quantities[i]
      canvas.width=166
      canvas.height=142
      setup(canvas.getContext('2d'))
      if(i===0) local(n?63:85,n?85:98,()=>{
        ctx.scale(-.51,.51)
        if(item.source==='Güterzug') sprite('rangierlok',0,0,244,.71)
        else supplierTruck(0,0,vintage)
      })
      if(i===2&&machine&&!machine.removed) {
        const portrait=document.createElement('canvas')
        // Show a queued line's required equipment in the same muted style as any idle machine.
        const pose=machine.x==null?{...footprint(machine.type,0,0,0),...machine,tooling:id}:machine
        stationPortrait(portrait,s,pose)
        ctx.drawImage(portrait,n?-6:4,1,145,124)
      }
      if(i===1||n) local(i===1?83:107,i===1?94:104,()=>{
        ctx.scale(1.62,1.62)
        if(item.part) partBundle(item.part,n)
        else inputPallet(id,n)
      })
    }
  } finally {
    setup(prior)
  }
}

// Count freight separately from stock. Goods being carried are between the two piles.
function supplyDiagram(s,item,host) {
  const {stock,left,failedVendor}=item
  const {id}=stock
  const locations=item.places??stockLocations(s,stock)
  const {yard,unloading,moving,machines,substitutes,inbound}=locations
  const stored=yard+unloading+substitutes
  const mode=item.part?dealResponsibility(s,item).label:
    host===helpBubble||!s.guidance?.buyingIntroduced?buyingStatus(s).label:''
  const margin=supplyMargin(item)?.margin

  // A change of supplier applies only to the next shipment. Never name an alternative as the carrier.
  const source=stock.supply?.incoming.source??item.source
  const shipment=stock.supply?.incoming.purchase??item.purchase
  const supplier=tr(source&&source!=='Lieferant'?source:shipment?shipmentSender(s,shipment):vendors[s.vendor])
  const late=margin<0
  const timely=left!==null&&margin>=0
  const status=late?'! '+supplier:timely?'✓ '+tr('Pünktlich')+' · '+supplier:supplier
  const failure=failedVendor?'<strong class="loss"><s>'+tr(failedVendor)+'</s> · '+tr('pleite')+'</strong>':''
  const showCarrier=host===helpBubble?(!failedVendor||source):late&&!source&&!failedVendor
  const carrier=showCarrier?'<strong class="'+(late?'loss':timely?'timely':'')+'">'+status+'</strong>':''
  const coverage=item.covered&&host===helpBubble?'<small>'+tr(item.detail)+'</small>':''
  const node=(name,n)=>'<span class="stock-stop'+(n?'':' empty')+'"><canvas></canvas><b>'+n+'</b>'+tr(name)+'</span>'
  const arrow=n=>'<span class="stock-arrow'+(n?' moving':'')+'">'+(n?'<b>'+n+'</b>':'')+'➜</span>'
  const hover=host===helpBubble&&item.loads
  const card='<div class="stock-route" role="img">'+node('Unterwegs',inbound)+arrow(0)+
    node(unloading?'Wird entladen':'Lager',stored)+arrow(moving)+node('Maschinen',machines)+
    '</div>'+(hover?'<div class="supply-hover-detail"><div><strong>'+materialName(item)+'</strong><b></b></div>'+
      '<u aria-hidden="true"></u><small></small>'+hoverShipmentList+'</div>':'')+
    '<div class="stock-mode">'+carrier+failure+(mode?'<span>'+mode+'</span>':'')+coverage+'</div>'
  const description=tr('Verfügbar')+' '+(hover?item.available:stock.qty)+' · '+stockLedger(locations)
  const vintage=supplierYear(s,shipment)
  const key=[card,id,year(s),vintage,item.source,description].join('|')

  // The shared help bubble may have shown another control since the previous visit.
  if(host.firstElementChild?.stockKey!==key) {
    host.innerHTML=card
    host.querySelector('.stock-route').setAttribute('aria-label',description)
    supplyPictures(s,item,host.querySelectorAll('canvas'),[inbound,stored,machines],vintage)
    host.firstElementChild.stockKey=key
  }
  if(hover) {
    const detail=host.querySelector('.supply-hover-detail')
    supplyBar(detail,item)
    setLabel(detail.querySelector('b'),item.needed?item.available+' / '+item.needed:String(item.available))
    const dates=detail.querySelector('small'),text=materialDates(s,item)
    if(dates.dates!==text) {
      dates.innerHTML=text
      dates.dates=text
    }
    refreshHoverShipments(s,item,detail)
  }
}

// The factory calendar has thirty days even in February. Localize the month without rolling day 30 into March.
const orderMonths=new Map()
function lotDate(day,compact=false) {
  const d=day%MONTH+1,m=(10+Math.floor(day/MONTH))%12+1
  if(compact) return ['en','ja','zh'].includes(language)?m+'/'+d:d+'.'+m+'.'
  const key=language+m
  if(!orderMonths.has(key)) {
    const format=new Intl.DateTimeFormat(languageTags[language],{day:'numeric',month:'short',timeZone:'UTC'})
    orderMonths.set(key,format.formatToParts(Date.UTC(2000,m-1,1)).map(p=>p.type==='day'?'#':p.value).join(''))
  }
  return orderMonths.get(key).replace('#',d)
}

// The scheduler emits each track's pickups and reservations in dispatch order.
function lotGroups(lots) {
  const groups=new Map()
  for(const lot of lots) {
    if(!groups.has(lot.track)) groups.set(lot.track,[])
    groups.get(lot.track).push(lot)
  }
  return [...groups].sort(([a],[b])=>(a??Infinity)-(b??Infinity))
}

function lotLine(track) {
  return track==null?tr('Linie')+' · '+tr('Offen'):lineLabel(track)
}

function lotStage({entry:{stage,order,done,line,phase},race},label) {
  if(stage==='queued') return tr('Vorgemerkt')+(race.start==null?'':' · '+tr('ab {0}').replace('{0}',lotDate(race.start)))
  const progress=label||lotProgress(order,done,!!line,true).label
  if(phase) return tr(phase)+' · '+progress
  return stage==='pickup'?progress+' · '+tr('Wartet auf Abholung'):progress
}

// One to three days of spare time leave little room for a setback.
function lotTone(race) {
  return race.risk==='early'&&race.gap<=3?'tight':race.risk
}

function lotDeadline(due) {
  return due==null?'':'<span class="lot-due">'+deliveryFlag()+tr('Frist')+' '+lotDate(due)+'</span>'
}

// A spot order has no customer deadline. Its price and pickup terms stay together.
function marketTerms(order,price='') {
  if(order.spot&&!order.internal) return tr('Marktpreis')+price+' · '+tr('Zahlung bei Abholung.')
}

function lotTimeline(lot,axis,shared) {
  const {race,product,issue,plan,entry:{order,stage,done,line}}=lot
  const progress=lotProgress(order,done,!!line,true)
  const loads=progress.steps.units===1?'':' · '+progress.loads
  const {due,load,gap}=race
  const name=(stage==='queued'?order.qty+' × ':'')+tr(products[product].name)
  const estimate=load==null?tr('Prognose offen'):'≈ '+lotDate(load)
  const result=load==null?tr(issue||'Noch keine Messung'):gap!=null?raceOutcome(gap):
    marketTerms(order)||tr('Ohne Lieferfrist')
  const caution=race.risk==='tight'&&gap>0&&'Frist gefährdet'
  const warning=plan.capability===issue?caution:plan.capability||caution
  return '<section class="load-race '+lotTone(race)+'" data-stage="'+stage+'" data-lot="'+order.lotId+'">'+
    '<div class="lot-header">'+sampleImage(product,false)+'<div><strong>'+name+'</strong><small>'+lotStage(lot,progress.label)+loads+'</small></div>'+
    '<div><strong'+(load==null?'':' class="lot-estimate"')+'>'+estimate+'</strong><b class="race-margin">'+result+'</b></div></div>'+
    (warning?'<small class="lot-assumption">⚠ '+tr(warning)+'</small>':'')+
    (shared?'':lotDeadline(due))+loadingTrack(order,race,progress,axis,true)+'</section>'
}

// The order hover and the accessible label describe the same reserved quantities.
function lotMaterials({product,buy,incoming,parts},add) {
  const raw=products[product].material
  if(buy) add('Nachbestellen',raw,buy,product)
  if(incoming) add('Unterwegs',raw,incoming,product)
  for(const p of parts) {
    const name=recipeInputName(product,p.type)
    if(p.left) add('Nachbestellen',name,p.left)
    if(p.incoming) add('Unterwegs',name,p.incoming)
    if(p.unloading) add('Wird entladen',name,p.unloading)
  }
}

// Combine the outstanding quantities only after the schedule has allocated stock and deliveries.
function lotSupplies(lots,{showCovered=true,brief=false}={}) {
  const groups={'Nachbestellen':new Map(),'Unterwegs':new Map(),'Wird entladen':new Map()}
  for(const lot of lots) lotMaterials(lot,(status,name,qty,id)=>{
    const list=groups[status]
    const row=list.get(name)||{name,id,qty:0}
    row.qty+=qty
    list.set(name,row)
  })
  const notes=Object.entries(groups).map(([status,list])=>{
    if(!list.size) return ''
    const mode=status==='Nachbestellen'?'short':'inbound'
    const rows=[...list.values()]
    const art=rows.find(row=>row.id!=null)
    const icon=art?sampleImage(art.id,true):''
    const names=rows.slice(0,3).map(({qty,name})=>qty+' × '+tr(name))
    if(rows.length>3) names.push('+'+(rows.length-3))
    const text=!brief&&mode==='short'&&!lots.some(lot=>lot.supply?.missing)?tr('Prognose bei rechtzeitiger Nachbestellung von {0}.').replace('{0}',names.join(', ')):
      tr(status)+' · '+names.join(', ')
    return '<div class="lot-stock '+mode+'">'+icon+'<span>'+text+'</span></div>'
  }).join('')
  if(notes||!showCovered) return notes
  return '<div class="lot-stock covered">✓ '+tr('Bedarf gedeckt')+'</div>'
}

// Keep a delayed reservation and its own line together if the translated rows no longer fit.
function fitLotOutlook(s,host,lots) {
  const maxHeight=$('#business').getBoundingClientRect().top-($('#deals').icons?74:13)
  const outlook=host.querySelector('.lot-outlook')
  host.style.maxWidth=''
  if(!host.isConnected) document.body.append(host)
  if(host.offsetHeight<=maxHeight) return
  outlook.classList.add('dense')
  if(host.offsetHeight<=maxHeight) return
  const rows=[...outlook.querySelectorAll('.load-race')]
  const queued=rows.filter(row=>row.dataset.stage==='queued')
  const keep=queued.find(row=>row.classList.contains('late'))||queued[0]
  const first=keep?.parentElement.querySelector('.load-race')||rows[0]
  const more=outlook.querySelector('.lot-more')
  let omitted=0
  const trim=rows.filter(row=>row!==first&&row!==keep).reverse()
  trim.sort((a,b)=>(b.dataset.stage==='queued')-(a.dataset.stage==='queued'))
  for(const row of trim) {
    if(host.offsetHeight<=maxHeight) break
    const group=row.parentElement
    row.remove()
    if(group.childElementCount===1) group.remove()
    more.textContent=tr('+{0} im Auftragsbuch').replace('{0}',++omitted)
  }

  // A far-off job hidden in the book must not compress today's shipments into a single pixel.
  if(!omitted) return
  const visible=new Map(rows.filter(row=>row.isConnected).map(row=>[+row.dataset.lot,row]))
  const shown=lots.filter(lot=>visible.has(lot.entry.order.lotId))
  const axis=loadingAxis(shown)
  for(const lot of shown) {
    const row=visible.get(lot.entry.order.lotId)
    row.querySelector('.race-track').outerHTML=orderTrack(s,lot,axis,true)
  }
}

function orderDiagram(s,item) {
  const {entry,race,margin,lots}=item
  const missing=item.followUps?.length?'<div class="loss">'+followUpLabel(item)+'</div>':''
  if(lots?.length) {
    const axis=loadingAxis(lots)
    const today=tr('Heute')+' · '+lotDate(Math.floor(s.time))
    const groups=lotGroups(lots).map(([track,group])=>{
      const due=group[0].race.due
      const shared=group.every(l=>l.race.due===due)
      return '<div class="lot-group"><div class="lot-lane">'+(track==null?'':laneBadge(track))+lotLine(track)+
        (shared?lotDeadline(due):'')+'</div>'+group.map(lot=>lotTimeline(lot,axis,shared)).join('')+'</div>'
    })
    return '<div class="lot-outlook"><div class="lot-title"><strong>'+tr('Verladeprognose')+'</strong><span>'+today+'</span></div>'+
      missing+groups.join('')+'<small class="lot-more"></small>'+lotSupplies(lots)+'</div>'
  }
  if(race?.load!=null) {
    const clock=dealClock(Math.abs(margin))
    const result=margin<=0?'! '+tr('Verzug')+' '+clock:
      race.risk==='tight'?'! '+tr('Frist gefährdet'):'✓ '+tr('Zeitpuffer')+' '+clock
    const progress=lotProgress(entry.order,entry.done,!!entry.line)
    const title='★ '+tr('Weihnachts-Eilauftrag')+' · +32 M'
    return '<section class="load-race '+race.risk+'"><strong>'+title+'</strong>'+raceHeading(race,progress)+
      loadingTrack(entry.order,race,progress)+
      '<b class="race-margin">'+result+'</b></section>'
  }
  if(item.key==='holiday'&&!entry) return dealFigure(toolMark('fleet'),tr('Weihnachts-Eilauftrag'),tr('Prognose offen'))
  if(missing) return dealFigure(deliveryAlarmImages(item.followUps),followUpLabel(item),tr('Kundenanfragen'))
  const offer=entry?.order||s.proposals?.[0]
  if(!offer) return dealFigure(toolMark('fleet'),tr('Keine Aufträge'))
  const id=offer.product
  return dealFigure(sampleImage(id,false),tr(products[id].name),tr(entry?item.issue||'Prognose offen':'Unverbindlich'))
}

function dealFigure(art,name,note='') {
  return '<span class="task-figure">'+art+'<strong>'+name+'</strong>'+(note?'<small>'+note+'</small>':'')+'</span>'
}

// The bar lengths compare the same monthly capacities as the production desk, with a single line total.
function productionDiagram(s,item) {
  const {steps,rates,line,stage}=item.flow
  const lot=line||s.job
  if(!lot) return dealFigure(sampleImage(s.product,false),tr(products[s.product].name))
  const machines={feed:line?lineMachine(s,line.id):activeFinisher(s)||s.presses.find(p=>!p.removed),
    pack:line?lineBench(s,line.id):mainTables(s).find(t=>!t.removed)}
  const halted=item.id==='plant'
  const values=steps.map(k=>halted?0:rates[k])
  const max=Math.max(1,...values)
  const min=Math.min(...values)
  const slowest=steps.filter(k=>rates[k]===min)
  const stations=steps.map((k,i)=>{
    const issue=!halted&&stage===k
    const machine=machines[k]
    const stop=issue&&item.id?.startsWith('press:')?item.id:machine?floorKey(s,machine):k
    const width=Math.round(100*values[i]/max)
    const art='<canvas data-stop="'+stop+'" aria-hidden="true"></canvas><i><i style="width:'+width+'%"></i></i>'
    const label=(issue?'! ':'')+tr(stages[k].name)
    const tone=issue?item.tone:''
    return '<span class="'+tone+'">'+art+label+'</span>'
  })
  const amount=Math.floor(min)+' '+tr(products[lot.product].name)
  const bottleneck=min>0&&slowest.length===1?tr('Flaschenhals {0}').replace('{0}',tr(stages[slowest[0]].name))+' · ':''
  return '<strong>'+tr('Möglicher Durchsatz pro Monat')+'</strong><div class="task-flow">'+stations.join('')+
    '</div><strong>'+bottleneck+amount+'</strong>'
}

// Reuse the construction catalogue for a process or finishing line the player can now build.
function labEquipment(type) {
  return '<span data-plan="'+type+'"><canvas aria-hidden="true"></canvas></span>'
}

function labDiagram(s,item) {
  const {id,ready}=item
  if(id==null) return labChoices(s)
  const {product,outcome,tools}=labIndex[id]
  const date=ready?'':'≈ '+tr(dateAt(s.month+labDuration(s,id)))
  if(product==null) {
    const type=item.device||tools.find(t=>devices[t])
    const price=type&&ready?tr(mark(buildables[type][1])):date
    return dealFigure(type?labEquipment(type):researchSample(id),tr(outcome),price)
  }

  // Once the tile names the product, show the materials and equipment needed to launch it.
  const raw=dealFigure(sampleImage(product,true),tr(products[product].material))
  const equipment=item.detail===outcome
  const type=finishType(product)
  const result=equipment?dealFigure(labEquipment(type),tr(buildables[type][0])):dealFigure(researchSample(id),tr(outcome))
  const cost=ready&&finishBudget(s,product)
  const caption=date||(cost?tr('Investition')+' · '+tr(mark(cost)):'✓ '+tr('Vorhanden'))
  return '<div class="task-samples">'+raw+'<b>'+(equipment?'+':'➜')+'</b>'+result+'</div><strong>'+caption+'</strong>'
}

// Only projects that can actually start now appear under the availability heading.
function labChoices(s) {
  const goal=researchGoalPlan(s)?.next??guideResearch(s)
  const candidates=[labIndex[goal],...labByDate.filter(t=>t.id!==goal)]
  const options=[]
  for(const t of candidates) {
    if(!techIssue(s,t.id)) options.push(t)
    if(options.length===3) break
  }
  if(!options.length) {
    const next=candidates.find(t=>!hasTech(s,t.id)&&requirements(t.id).every(k=>hasTech(s,k)))
    if(!next) return dealFigure(toolMark('machines'),'✓ '+tr('Serienreif'))
    return dealFigure(researchSample(next.id),tr(next.outcome),tr(techIssue(s,next.id)))
  }
  const projects=options.map(t=>dealFigure(researchSample(t.id),tr(t.product===null?t.name:t.outcome),
    tr(mark(researchQuote(s,t.id).cost))))
  return '<strong>'+tr('Jetzt möglich')+'</strong><div class="task-samples">'+projects.join('')+'</div>'
}

function dealDiagram(s,item,host) {
  let card
  if(item.branch) {
    const plant=plantAt(s,item.branch)
    if(!plant?.owned) return false
    const site=siteFor(plant)
    card=businessCard(sampleImage(site.product??site.material,site.product===undefined),site.name,item.title,item.detail)
  } else if(item.key==='order'||item.key==='holiday') card=orderDiagram(s,item)
  else if(item.key==='production') card=productionDiagram(s,item)
  else if(item.key==='lab') card=labDiagram(s,item)
  else card=businessPreview(s,item)
  if(!card) return false

  // Passive trips, bills and research show who acts next, just like switchable routines.
  const {scope,label}=dealResponsibility(s,item)
  const prefix=scope&&(item.key!=='production'||item.service)?scope+' · ':''
  card+='<div class="task-mode">'+prefix+label+'</div>'

  // Keep the illustrated strips in place between clock ticks.
  if(host.firstElementChild?.taskCard===card&&(!item.lots?.length||host.isConnected)) return true
  host.innerHTML='<div class="task-diagram">'+card+'</div>'
  if(!['order','production','holiday','lab'].includes(item.key)) translateTree(host)
  if(item.lots?.length) fitLotOutlook(s,host,item.lots)
  paintBusinessArt(host)
  if(item.key==='production') paintReviewPath(s,host)
  if(item.key==='lab') drawBuildSamples(host,s)
  host.firstElementChild.taskCard=card
  return true
}

// Keep both clocks on the same axis. Without consumption, show the ordinary trip progress.
function supplyGauge(item) {
  const {stock:{qty,lot,lead,supply,rate},waiting,blocked}=item
  const cover=supply?.cover??(lead==null?null:item.stock.cover)
  const load=supply?.incoming??item
  const left=supply?supplyReadyIn(load):load.left
  const duration=load.duration+(left-load.left)
  let tone=waiting?'blocked':'idle'
  let fill=Math.min(1,qty/lot),marker=null
  if(lead!=null) {
    // Keep the ordering point fixed as the lot runs down.
    const span=Math.max(lead*1.35,cover,rate?motionSeconds(lot/rate):0)
    if(rate) fill=cover/span
    marker=lead/span
    tone=cover<lead?'late':cover-lead<=motionSeconds(3)?'low':'safe'
  } else if(left!==null) {
    if(cover===null) tone='transit'
    else {
      const span=Math.max(duration,cover+duration-left)
      fill=cover/span
      marker=left/span
      tone=cover<left?'late':cover-left<motionSeconds(1)?'soon':'safe'
    }
  }
  if(blocked) tone='blocked'
  if(item.loads) {
    if(item.receiptBlocked) tone='blocked'
    else if(!waiting&&!blocked&&(item.slack<0||item.orderBy<0)) tone='late'
    return {...materialRail(item),tone}
  }
  return {tone,marker,fill}
}

function supplyBar(btn,item) {
  const {tone,marker,fill,bands}=supplyGauge(item)
  setDealPoint(btn,marker)
  if(btn.dataset.supplyTone!==tone) btn.dataset.supplyTone=tone
  const level=!bands&&tone==='transit'&&item.duration?1-item.left/item.duration:fill
  const width=Math.round(level*1000)/10+'%'
  if(btn.style.getPropertyValue('--stock')!==width) btn.style.setProperty('--stock',width)
  if(!bands) return
  const bar=btn.querySelector(':scope > :is(i,u)')
  if(!bar) return
  btn.toggleAttribute('data-material-rail',true)
  btn.toggleAttribute('data-order-by',marker!=null)
  const {lead,cover}=item.stock
  const margin=item.orderBy??(lead!=null&&cover!=null?cover-lead:0)
  btn.toggleAttribute('data-order-late',margin<0)
  bar.hidden=!item.needed&&!bands.length&&marker==null
  let layer=bar.querySelector('.supply-bands')
  if(!layer) {
    layer=document.createElement('span')
    layer.className='supply-bands'
    layer.setAttribute('aria-hidden','true')
    bar.append(layer)
  }
  const percent=n=>Math.round(n*1000)/10+'%'
  const html=bands.map(({from,to,kind,progress,shipmentEnd})=>'<span class="supply-band '+kind+'"'+(shipmentEnd?' data-shipment-end':'')+' style="left:'+percent(from)+
    ';width:'+percent(to-from)+'">'+(progress==null?'':'<span class="supply-travel"'+(progress===1?' data-at-end':'')+
    ' style="left:'+percent(progress)+'"></span>')+'</span>').join('')
  if(layer.bands!==html) {
    layer.innerHTML=html
    layer.bands=html
  }
}

function renderSupply(btn,item,clock,{active,label,owner}) {
  const {stock:{id,qty,cover,lead,gap,follow},incoming,left,waiting}=item
  const amount=item.available??qty
  const material=materialName(item)
  const estimate=cover===null?'':'≈'+dealClock(cover)
  const summary=[tr('Vorrat')+' · '+amount+' × '+material,estimate]
  summary.push(label,owner)
  if(item.failedVendor) summary.push(tr(item.failedVendor)+' · '+tr('pleite'))
  if(item.pending) summary.push(tr('Für den Folgeauftrag')+' · '+item.pending+' × '+material)
  else if(follow) summary.push(tr('Für den Folgeauftrag'))
  if(incoming) summary.push(tr(item.source)+' +'+incoming)
  if(left!==null||lead) summary.push(tr(lead?'An den Maschinen':'Lieferzeit')+' '+(lead?dealClock(lead):clock))
  else summary.push(tr(item.receipt?'Wird entladen':item.detail))
  if(gap&&gap.incoming.left>left) summary.push(tr(gap.incoming.source)+' · '+dealClock(gap.incoming.left))
  const usable=item.stock.supply?.incoming
  if(usable&&supplyReadyIn(usable)>usable.left) {
    summary.push(tr('An den Maschinen')+' '+dealClock(supplyReadyIn(usable)))
  }

  // One clock gives the decision window, then arrival, or the shortage if delivery will be late.
  const timing=supplyMargin(item)
  if(timing) summary.push(tr(timing.name)+' '+timing.time)
  const late=timing?.margin<0
  const arriving=left!==null&&!waiting&&!late
  const value=item.receiptBlocked?'!':late?(timing.time==='0:00'?'':'−')+timing.time:arriving?clock:lead?timing.time:waiting?'!':''
  const title=item.receiptBlocked?tr('Entladung unterbrochen'):item.blocked?tr(item.blocked):waiting?tr(item.detail):lead&&(!active||late)?tr('Bestellen'):
    incoming?'+'+incoming+' '+material:tr(item.title)
  if(item.blocked) summary.push(tr(item.blocked))
  btn.toggleAttribute('data-supplier-failed',!!item.failedVendor)
  btn.toggleAttribute('data-arrival',arriving)
  setLabel(btn.querySelector('strong'),item.materials.length>1?tr('Lieferanten'):title)
  const stockLabel=btn.querySelector(':scope > span small em')
  setLabel(stockLabel,incoming&&!waiting?tr(amount+' auf Lager'):amount+' '+material)
  if(item.loads) {
    let needed=stockLabel.nextElementSibling
    if(!needed) stockLabel.after(needed=Object.assign(document.createElement('span'),{className:'material-need'}))
    setLabel(needed,item.needed?' / '+item.needed:'')
    if(item.needed) summary.push(tr('Bedarf')+' '+item.needed)
    if(item.orderBy<0&&item.places.inbound) summary.push(materialNote(state,item))
    if(item.receiptBlocked) summary.push(tr('Lieferlücke'),tr('Entladung unterbrochen'))
  }
  setLabel(btn.querySelector('b'),value)
  supplyBar(btn,item)
  renderMaterialStrip(btn,item.materials)
  if(item.materials.length>1) return [tr('Lieferanten'),...materialModes(state,item.materials,true),...item.materials.map(row=>[
    materialName(row),tr('Verfügbar')+' '+row.available,row.needed?tr('Bedarf')+' '+row.needed:'',
    row.places.inbound?tr('Unterwegs')+' '+row.places.inbound:'',
    row.places.unloading?tr('Wird entladen')+' '+row.places.unloading:'',materialNote(state,row)
  ].filter(Boolean).join(' · '))].join('\n')
  summary.push(stockLedger(item.places))
  return summary.filter(Boolean).join(' · ')
}

function followUpLabel(item) {
  const lines=item.followUps.map(f=>lotLine(f.track)+' · '+tr(products[f.product].name))
  const reason=item.followUps[0].autoFailed?'Die Automatik findet keinen passenden Auftrag.':'Folgeauftrag fehlt'
  return tr(reason)+' · '+lines.join(', ')
}

function lotDescription(lot) {
  const {entry,product,race,issue,track,plan}=lot
  const article=products[product]
  const status=entry.stage==='queued'?'Folgeauftrag':'Aktiver Auftrag'
  const facts=[lotLine(track),tr(status),entry.order.qty+' × '+tr(article.name),lotStage(lot)]
  if(lot.left===0) facts.push(tr('Überfällig'))
  if(plan.capability&&plan.capability!==issue) facts.push(tr(plan.capability))
  facts.push(race.load==null?tr(issue||'Prognose offen'):tr('Geschätzt')+' '+shipmentStamp(race.load))
  const payment=marketTerms(entry.order)
  if(payment&&race.due==null) facts.push(payment)
  if(race.due!=null) facts.push(tr('Frist')+' '+shipmentStamp(race.due))
  lotMaterials(lot,(status,name,qty)=>facts.push(tr(status)+' · '+qty+' × '+tr(name)))
  return facts.join(' · ')
}

function lotCell(lot,queued) {
  const {race,product,entry,track}=lot
  const day=race.due??race.load
  const date=day==null?'—':(race.due==null?'≈':'')+lotDate(day,true)
  const count=queued?'<sub'+(queued>9?' data-wide':'')+'>+'+queued+'</sub>':''
  return '<em class="'+lotTone(race)+'" data-track="'+track+'" data-lot="'+entry.order.lotId+'">'+sampleImage(product,false)+
    '<abbr>'+laneNumber(track)+'</abbr><time>'+date+'</time>'+count+lotBar(lot)+'</em>'
}

function lotTileStart({entry:{order},race:{now}}) {
  const started=Number.isFinite(order.started)?order.started:orderSince(order)
  return Number.isFinite(started)?Math.min(now,Math.floor(started)):now
}

// Each tile row runs to the later of its own deadline and last load. Only the detailed views share a calendar.
function lotBar(lot) {
  const {race:{load,due,now},entry:{order,done}}=lot
  const start=lotTileStart(lot)
  const days=Math.max(1,(load??now)-start)
  const term=due==null?days:Math.max(1,due-start)
  const span=Math.max(days,term)
  const target=load==null?1:days/span
  const filled=target*lotFraction(order,done)
  const color=load==null?' unknown':due==null?'':due<now?' missed':due<load?' late':''
  const pin=load==null?'':'<span class="lot-pin"></span>'
  const limit=due==null?'':' data-deadline'
  const style='--filled:'+filled*100+'%;--target:'+target*100+'%;--deadline:'+term/span*100+'%'
  return '<u class="lot-bar'+color+'" aria-hidden="true"'+limit+' style="'+style+'">'+pin+'</u>'
}

// Show the line's reservation count only once, including when two active lots share the ramp.
function runningCells(btn,text,{lots,running,detail,followUps},limit) {
  const queued=new Map()
  for(const lot of lots) if(lot.entry.stage==='queued') queued.set(lot.track,(queued.get(lot.track)||0)+1)
  const overflow=running.length>limit
  if(overflow) {
    const rank=l=>followUps?.some(f=>f.track===l.track)?-1:l.race.risk==='late'?0:l.issue?1:lotTone(l.race)==='tight'?2:3
    const others=running.slice(1).sort((a,b)=>rank(a)-rank(b)||(a.race.due??Infinity)-(b.race.due??Infinity))
    running=[running[0],...others.slice(0,limit-1)]
  }
  text.innerHTML=running.map((lot,i)=>{
    const last=!running.slice(i+1).some(l=>l.track===lot.track)
    const n=last&&queued.get(lot.track)
    if(n) queued.delete(lot.track)
    return lotCell(lot,n)
  }).join('')
  const rest=[...queued.values()].reduce((a,b)=>a+b,0)
  setLabel(btn.querySelector('b'),!running.length?tr(detail):rest?'+'+rest:overflow?'…':'')
}

// Keep the button under the pointer. Replace the contents only when a visible value changes.
function renderOrderTile(btn,item,clock) {
  const {lots,detail,running,followUps}=item
  const single=!item.stacked
  const limit=$('#deals').orderCapacity
  const stamp=[language,year(state),detail,limit,lots[0].race.now,followUps?.map(f=>f.track),...lots.map(l=>[l.product,l.entry.stage,l.entry.phase,l.entry.order.lotId,
    l.entry.order.qty,l.entry.done,l.track,lotTileStart(l),l.race.start,l.race.load,l.race.due,l.race.risk,l.left===0,l.issue,l.plan.capability,
    l.buy,l.incoming,...l.parts.map(p=>[p.type,p.left,p.make,p.incoming,p.unloading])])].join('|')
  const text=btn.querySelector('small')
  if(text.stamp!==stamp) {
    text.stamp=stamp
    btn.dataset.lots=String(lots.length)
    btn.lotDescription=lots.map(lotDescription).join('\n')
    btn.toggleAttribute('data-parallel',!single)
    if(single) {
      const {race,entry,product}=running[0]
      btn.querySelector('i').innerHTML=lotBar(running[0])
      const estimate=race.load==null?'—':'<time>≈ '+lotDate(race.load)+'</time><time>≈ '+lotDate(race.load,true)+'</time>'
      text.innerHTML='<em class="'+lotTone(race)+'">'+sampleImage(product,false)+'<span>'+entry.done+' / '+entry.order.qty+'</span>'+estimate+'</em>'
    } else {
      btn.querySelector('i').replaceChildren()
      runningCells(btn,text,item,limit)
    }
  }
  if(single) setLabel(btn.querySelector('b'),lots[0].left===0?tr('Überfällig'):clock)
  return tr('Aufträge')+' · '+tr(detail)+'\n'+btn.lotDescription
}

function renderDealLabel(btn,item,clock) {
  const {key,title,detail,left}=item
  if(item.lots?.length) return renderOrderTile(btn,item,clock)
  if(btn.dataset.lots) {
    btn.querySelector('i').innerHTML=dealMarker
    delete btn.dataset.lots
    delete btn.dataset.parallel
    delete btn.querySelector('small').stamp
  }

  // Dates and descriptions change less often than the timer. Keep their full text in the help.
  if(!btn.deal||btn.deal.title!==title||btn.deal.detail!==detail||btn.deal.ready!==item.ready||btn.lang!==language) {
    btn.lang=language
    const label={auction:'Auktion',holiday:'Eilauftrag',tender:'Ausschreibung'}[key]||title
    const brief=['offers','tender','auction'].includes(key)?detail.replace(/ · [^·]+$/,''):detail
    setLabel(btn.querySelector('strong'),tr(label))
    setLabel(btn.querySelector('small'),(item.ready?'→ ':'')+tr(brief))
  }
  const passive=btn.dataset.tone==='passive'
  const deadline=key==='auction'?'Letztes Gebot in':['offers','tender'].includes(key)?'Annahmefrist':passive?'Fertig in':'Restzeit'
  const timing=left===null?clock:left?tr(deadline)+' '+clock:tr('Abgelaufen')
  const summary=tr(title)+' · '+tr(detail)+(timing?' · '+timing:'')
  if(item.issue) return summary+'\n'+tr(item.issue)
  if(item.work==null) return summary
  return summary+'\n'+tr(products[item.product].name)+' · '+tr('Zeit bis zur Verladung')+' ≈ '+dealClock(item.work)+
    '\n'+tr(item.margin<=0?'Frist überschritten um':'Zeitpuffer')+' '+dealClock(Math.abs(item.margin))+
    '\n'+tr('Die Markierung zeigt die benötigte Zeit bis zur Verladung.')
}

const reducedDeals=matchMedia('(prefers-reduced-motion: reduce)')

function orderWarning(item) {
  if(item.followUps?.length) return 'Folgeauftrag fehlt'
  if(item.lots?.some(l=>l.left===0)) return 'Auftrag überfällig'
}

function dealDanger(item,tone) {
  if(orderWarning(item)) return item.followUps?.length?'alert':'watch'
  if(item.lots?.some(l=>l.race.risk==='late')) return 'alert'
  if(item.lots?.some(l=>lotTone(l.race)==='tight')) return 'watch'
  if(tone==='late'||tone==='blocked'||item.failedVendor) return 'alert'
  return tone==='low'||tone==='soon'?'watch':''
}

// Follow the same gap from the last units through pickup, even after the bill has been sent.
function deliveryAlarms(item) {
  if(item.key!=='order'&&item.key!=='purchase') return
  const alarms=new Map()
  for(const gap of item.followUps||[]) alarms.set(gap.track,gap)

  // Use the buyer's urgent rows, except unsigned offers and the ordinary handover at the dock.
  for(const row of item.materials||[]) {
    const urgent=row.rank===0&&!row.pending&&(!row.waiting||!employee(state,8))
    if(urgent||row.failedVendor&&row.demand.missing) alarms.set(materialKey(row),row)
  }
  if(item.failedVendor) alarms.set(item.failedVendor,item)
  return alarms
}

// A lot can share a product with another lot. The supplier itself only stands in for unspecified shortages.
function deliveryAlarmImages(items) {
  const images=new Map()
  let vendor=false
  for(const item of items) {
    if(item.materials) {
      vendor=true
      continue
    }
    const id=item.stock?materialKey(item):item.product
    const key=item.stock?'stock'+id:id
    if(!images.has(key)) images.set(key,sampleImage(id,!!item.stock))
  }
  return vendor&&!images.size?toolMark('fleet'):[...images.values()].join('')
}

function showAlarmGoods(host,items) {
  host.innerHTML=deliveryAlarmImages(items)
  host.style.setProperty('--cols',Math.ceil(Math.sqrt(host.childElementCount)))
}

// Keep the decoration outside the scrolling footer, in front of windows and out of hit testing.
function positionDealAlarms() {
  let edge=0,clearance=0
  for(const btn of homeButtons.values()) {
    if(!btn.hop?.isConnected) continue
    const box=btn.getBoundingClientRect()
    const wide=btn.hop.firstChild.childElementCount>1&&box.width>=100
    const scale=Math.min(1,(box.width-4)/68)
    const radius=(wide?49:34)*scale
    const x=box.right-Math.min(radius+8,box.width/2)
    const center=Math.max(radius,Math.min(innerWidth-radius,x))

    // Two warnings beyond the same scroll arrow stack above one another.
    const lift=center-radius<edge?clearance:0
    edge=center+radius
    clearance=(wide?160:147)*scale
    btn.hop.classList.toggle('wide',wide)
    btn.hop.style.left=center+'px'
    btn.hop.style.top=box.top-lift+'px'
    btn.hop.style.transform='scale('+scale+')'
  }
}

function announceDealAlarm(btn,items) {
  stampSound()
  if(reducedDeals.matches) return
  btn.dataset.pulse='delivery'
  const hop=btn.hop=document.createElement('div')
  hop.className='deal-hop'
  hop.setAttribute('aria-hidden','true')
  const icons=document.createElement('span')
  hop.append(icons)
  showAlarmGoods(icons,items)
  hop.onanimationend=hop.onanimationcancel=e=>{
    if(e.animationName!=='deal-hop') return
    hop.remove()
    if(btn.hop===hop) btn.hop=null
  }
  document.body.append(hop)
  positionDealAlarms()
}

// Keep warnings local to the current game and material. A clock refresh must never replay a pulse.
function dealSignal(btn,item,active) {
  const alarms=deliveryAlarms(item)
  const pending=!!alarms?.size,previous=!!btn.alarms?.size
  const raised=[]
  if(pending&&btn.dealGame===state) {
    for(const [key,row] of alarms) if(!btn.alarms?.has(key)) raised.push(row)
  }
  const danger=pending?'alert':dealDanger(item,item.stock?btn.dataset.supplyTone:btn.dataset.tone)
  const alert=danger==='alert',watch=danger==='watch'
  const gear=(active||item.incoming)&&!(watch&&item.key==='order')
  const sign=alert?'alert':gear?'gear':watch?'watch':'manual'
  const source=item.branch??item.stock?.id??item.id??item.key
  const fresh=btn.dealGame!==state||!pending&&btn.dealSource!==source
  if(fresh||raised.length||btn.danger!==danger||pending!==previous) {
    btn.hop?.remove()
    btn.hop=null
    btn.toggleAttribute('data-alarm',pending)

    // Separate consecutive threshold crossings, even within one animation.
    if(btn.hasAttribute('data-pulse')) {
      delete btn.dataset.pulse
      if(!fresh) void btn.offsetWidth
    }
    const warn=(alert||watch&&!active)&&!pending&&!previous
    const timed=item.branch||item.left!==null||item.stock&&!item.waiting
    if(raised.length) announceDealAlarm(btn,raised)
    else if(!fresh&&warn&&timed&&!reducedDeals.matches) btn.dataset.pulse=danger
    btn.danger=danger
    btn.dealGame=state
    btn.dealSource=source
  }
  btn.alarms=alarms
  if(btn.dataset.sign!==sign) {
    if(sign==='alert'||btn.dataset.sign==='alert') $('#deals').checkAlerts=true
    btn.dataset.sign=sign
  }
  btn.toggleAttribute('data-quiet',!!active&&!alert&&!watch&&(!item.ready||!!item.stock)&&!item.waiting)
}

function renderDeal(btn,item) {
  const clock=item.value??(item.waiting?'!':item.ready?'✓':
    item.progress!=null&&item.left==null?Math.floor(item.progress*100)+' %':dealClock(item.left))
  const current=item.lots?.[0]
  dealProgress(btn,current?{key:item.key,...current}:item)
  if(!item.stock&&!current) setLabel(btn.querySelector('b'),clock)
  const mode=dealResponsibility(state,item)
  const key=mode.active?'auto':'owner'
  if(btn.dataset.responsibility!==key) btn.dataset.responsibility=key
  let summary=item.stock?renderSupply(btn,item,clock,mode):renderDealLabel(btn,item,clock)+'\n'+
    [mode.scope,mode.label,mode.owner].filter(Boolean).join(' · ')
  if(item.key==='order') {
    const warning=orderWarning(item)
    btn.toggleAttribute('data-overdue',warning==='Auftrag überfällig')
    btn.toggleAttribute('data-tight',!warning&&item.lots?.some(l=>lotTone(l.race)==='tight')&&
      !item.lots.some(l=>l.race.risk==='late'))
    const compact=$('#deals').icons&&item.stacked
    setLabel(btn.querySelector('strong'),tr(!compact&&warning||item.title))
    if(item.followUps?.length) summary=followUpLabel(item)+'\n'+summary
  }
  if(btn.getAttribute('aria-description')!==summary) btn.setAttribute('aria-description',summary)
  dealSignal(btn,item,mode.active)
  btn.deal=item
}

// On narrow displays research joins the swipeable row. Move its live button when rotating the phone.
function sizeDeals() {
  const strip=$('#dealPages'),list=$('#deals'),lab=$('[data-deal=lab]')
  const style=getComputedStyle(strip)
  const icon=parseInt(style.getPropertyValue('--icon-width'))
  list.icons=!!icon
  const host=icon?list:$('#business')
  if(lab.parentElement!==host) {
    const focused=document.activeElement===lab
    host.append(lab)
    if(focused) lab.focus({preventScroll:true})
  }

  // Stack orders and materials on phones. Divide the rest of the strip among whole buttons.
  const stacked=icon?list.summaries||0:0
  const wide=stacked*(parseInt(style.getPropertyValue('--summary-width'))||0)
  const slots=list.childElementCount-stacked
  const min=icon||170
  const overflow=strip.clientWidth<wide+slots*min
  $('#earlierDeals').hidden=$('#laterDeals').hidden=!overflow
  const room=list.clientWidth-wide
  const visible=Math.max(1,overflow?Math.floor(room/min):slots)
  list.style.setProperty('--reserved',wide+'px')
  list.style.setProperty('--visible',visible)
  list.orderCapacity=icon?2:Math.max(2,Math.floor((room/visible-4)/85))
  dealArrows()
}

// Point to the nearest red card on each side, including a card cut off halfway through a swipe.
function dealArrows() {
  const list=$('#deals'),before=$('#earlierDeals'),after=$('#laterDeals')
  positionDealAlarms()
  let left=null,right=null
  if(!before.hidden) {
    before.disabled=list.scrollLeft<1
    after.disabled=list.scrollLeft+list.clientWidth>=list.scrollWidth-1
    if(list.icons) {
      const strip=list.getBoundingClientRect()
      for(const btn of list.querySelectorAll('[data-sign=alert]')) {
        const card=btn.getBoundingClientRect()
        if(card.left<strip.left-1&&!before.disabled) left=btn
        if(card.right>strip.right+1&&!after.disabled) right??=btn
      }
    }
  }
  for(const [arrow,target] of [[before,left],[after,right]]) {
    arrow.alertCard=target
    arrow.toggleAttribute('data-alert',!!target)
    if(target) arrow.setAttribute('aria-description','⚠ '+target.querySelector('strong').textContent)
    else arrow.removeAttribute('aria-description')
  }
}

function pageDeals(arrow,direction) {
  const list=$('#deals')
  if(!arrow.alertCard) return list.scrollBy(direction*list.clientWidth,0)

  // Target a whole slot explicitly. Firefox otherwise snaps the warning to the leading edge.
  const box=arrow.alertCard.getBoundingClientRect(),width=box.width
  const x=box.left-list.getBoundingClientRect().left+list.scrollLeft
  const left=x-Math.floor((list.clientWidth/width-1)/2)*width
  list.scrollTo({left:Math.max(0,left),behavior:reducedDeals.matches?'instant':'smooth'})
}
function installDeals() {
  installDealMenus()
  installWorksMenu()
  $('#business').addEventListener('animationend',event=>{
    if(event.animationName==='tile-light') delete event.target.dataset.pulse
  })
  const list=$('#deals')
  list.onscroll=()=>{
    dealArrows()
    positionDealMenu()
  }
  $('#earlierDeals').onclick=e=>pageDeals(e.currentTarget,-1)
  $('#laterDeals').onclick=e=>pageDeals(e.currentTarget,1)
  new ResizeObserver(sizeDeals).observe($('#dealPages'))
}

// Update existing buttons in place so the clock never interrupts a tap, hover or keyboard focus.
function updateDeals(s,report) {
  const list=$('#deals'),home=businessItems(s)

  // Keep the three workshop cards together. The research button survives a change of layout.
  home.splice(2,0,productionItem(s,report))
  const items=worksDeals(s,home)
  const lab=$('[data-deal=lab]'),research=researchSummary(s)
  if(!lab.deal) initDeal(lab,research)
  renderDeal(lab,research)

  if(activeMenu&&(activeMenu.game!==s||games.open||registry.open||decisionDesk.open)) closeDealMenu()

  // A new contribution can move the pond from the decisions to the timed work.
  const pond=items.find(item=>item.key==='pond')
  const pledged=pond&&appealContribution(s.mayor.appeal)
  const revealPond=pledged>0&&list.pledged!==pledged
  list.pledged=pledged
  const keys=items.map(item=>item.key+'@'+item.panel).join(',')
  const orders=items.find(item=>item.lots?.length)
  if(orders) {
    orders.running=orders.lots.filter(lot=>lot.entry.stage!=='queued')
    orders.stacked=orders.lots.length>1||!orders.running.length
  }
  const summaries=items.filter(i=>i.stacked||i.materials?.length>1).length
  if(list.keys!==keys||list.worksId!==worksId||list.summaries!==summaries) {
    const current=new Map([...list.children].map(btn=>[btn.dataset.deal,btn]))
    current.delete('lab')
    const auction=items.find(item=>item.key==='auction')
    const newBid=auction&&current.get('auction')?.deal?.id!==auction.id
    for(const [index,item] of items.entries()) {
      const btn=current.get(item.key)||homeButtons.get(item.key)||document.createElement('button')
      current.delete(item.key)
      if(btn.deal?.panel!==item.panel) initDeal(btn,item)
      if(list.children[index]!==btn) list.insertBefore(btn,list.children[index]||null)
    }
    for(const btn of current.values()) {
      btn.hop?.remove()
      btn.dealGame=null
      btn.remove()
    }
    list.keys=keys
    list.summaries=summaries
    if(list.worksId!==worksId) list.scrollLeft=0
    list.worksId=worksId
    sizeDeals()
    if(newBid) list.querySelector('[data-deal="auction"]').scrollIntoView({block:'nearest',inline:'nearest'})
  }
  if(revealPond) list.querySelector('[data-deal="pond"]').scrollIntoView({block:'nearest',inline:'nearest'})
  for(const [index,item] of items.entries()) renderDeal(list.children[index],item)
  if(activeMenu) refreshSuppliers(s)
  if(list.checkAlerts) {
    list.checkAlerts=false
    dealArrows()
  }
}

const supplierMenu=document.getElementById('supplierMenu')
let activeMenu=null
function positionDealMenu() {
  if(!activeMenu) return
  restoreHeight(activeMenu)
  const top=$('#business').getBoundingClientRect().top
  activeMenu.style.maxHeight=Math.max(0,top-10)+'px'
  if(activeMenu.style.top) return refitWindow(activeMenu)
  const left=activeMenu.trigger.getBoundingClientRect().left
  activeMenu.style.bottom=(innerHeight-top+4)+'px'
  activeMenu.style.left=Math.max(5,Math.min(left,innerWidth-activeMenu.offsetWidth-5))+'px'
}

function closeDealMenu(restore=false) {
  if(!activeMenu) return
  const menu=activeMenu
  activeMenu=null
  resetMaterialPicker()
  sceneDirty=true
  menu.hidden=true
  resetDialogPosition(menu)
  if(menu.classList.contains('reading-large')) expandReading(menu,false)
  menu.game=null
  menu.trigger.setAttribute('aria-expanded','false')
  dismissButtonHelp()
  if(restore) menu.trigger.focus({preventScroll:true})
}
function showSupplierMenu(material) {
  const menu=supplierMenu
  if(floorPlan||state.lost) return
  if(typeof material==='string') {
    const row=menu.trigger.deal.materials.find(item=>item.part===material)
    if(!row) return
    closeDealMenu()
    return openSupplySection(row.stock.id,'component-buy')
  }
  const calendar=$('#win-cash')
  if(calendar) delete calendar.fromSupplier
  if(activeMenu===menu) {
    if(material==null||material===menu.product) return closeDealMenu()
    resetMaterialPicker()
    menu.product=material
    menu.querySelector('.deal-rows').scrollTop=0
    return refreshSuppliers(state)
  }
  closeDealMenu()
  activeMenu=menu
  menu.game=state
  menu.hidden=false
  menu.trigger.setAttribute('aria-expanded','true')
  menu.querySelector('.deal-rows').scrollTop=0
  menu.product=material??menu.trigger.deal.stock.id
  delete state.reorderProduct
  refreshSuppliers(state)
  positionDealMenu()
  menu.querySelector('[data-queue=close]').focus({preventScroll:true})
}
function dealMenuKeys(e) {
  if(!activeMenu) return false
  if(e.key==='Escape') {
    e.preventDefault()
    if($('#supplyProduct').getAttribute('aria-expanded')==='true') toggleMaterials(false,true)
    else closeDealMenu(true)
    return true
  }
  return activeMenu.contains(e.target)
}

// Allow scrolling and tapping a row while the clock ticks or a shipment is picked up.
function installDealMenus() {
  supplierMenu.trigger=$('[aria-controls="supplierMenu"]')
  supplierMenu.querySelector('[data-queue=close]').onclick=()=>closeDealMenu(true)
  supplierMenu.querySelector('.title').insertAdjacentHTML('afterbegin',toolMark('fleet'))
  installReadingWindow(supplierMenu)
  installSuppliers()
  new ResizeObserver(positionDealMenu).observe($('#business'))
  const outside=e=>{
    if(activeMenu&&!activeMenu.contains(e.target)&&!activeMenu.trigger.contains(e.target)) closeDealMenu()
  }
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  panels.addEventListener('click',e=>{
    const btn=e.target.closest('#win-order [data-queue]')
    if(!btn) return
    const action=btn.dataset.queue,win=btn.closest('.window'),row=btn.closest('article')
    if(['all','active','queued'].includes(action)) {
      win.orderStage=action
      win.querySelector('.content').scrollTop=0
    } else {
      const {order,line}=row.entry
      if(action==='move'&&btn.dragged&&e.detail) return
      if(action==='holiday'||action==='contract') win.bonusOrder=action==='holiday'?order:null
      else if(action==='details'||action==='move') win.expandedOrder=win.expandedOrder===order?null:order
      else if(action==='line') return openDeal({panel:'object',id:line})
      else if(action==='promote') {
        // Never displace a different customer if the current batch finished during a tap.
        const index=state.orderQueue.indexOf(order)
        if(index>0&&state.orderQueue[index-1]===btn.previousLot) editOrder(state,order,'up')
        updateUI(true)
        const slip=[...win.querySelectorAll('#orderRows article')].find(row=>row.entry.order===order)?.firstElementChild
        slip?.focus({preventScroll:true})
        slip?.scrollIntoView({block:'nearest'})
        return
      } else editOrder(state,order,action)
    }
    updateUI(true)
    if(!btn.isConnected) return
    const slip=row?.firstElementChild
    if(slip&&(action==='details'||action==='move')&&slip.getAttribute('aria-expanded')==='true') {
      const detail=row.querySelector('.order-detail')
      const room=win.querySelector('.content').clientHeight-win.querySelector('.order-new').offsetHeight
      const anchor=detail.getBoundingClientRect().top-slip.getBoundingClientRect().top+80<=room?slip:row.querySelector('.order-disclosure')
      anchor.scrollIntoView({block:'start'})
    } else btn.scrollIntoView({block:'nearest'})
  })
}

// Only the grip captures touch. The rest of the ticket scrolls as usual.
function beginOrderMove(e) {
  if(!e.isPrimary||e.button!==0) return
  const grip=e.currentTarget,source=grip.closest('article'),list=source.parentElement
  const scroller=list.closest('.content'),game=state,startScroll=scroller.scrollTop
  grip.dragged=false
  grip.setPointerCapture(e.pointerId)
  let target,frame,y=e.clientY
  function markDrop() {
    if(!grip.isConnected||game!==state) return
    const rect=scroller.getBoundingClientRect()
    const bottom=rect.bottom-scroller.querySelector('.order-new').offsetHeight
    const step=y<rect.top+25?-7:y>bottom-25?7:0
    if(step) scroller.scrollTop+=step
    const next=[...list.children].find(row=>{
      if(row.dataset.stage!=='queued') return false
      const box=row.getBoundingClientRect()
      return y>=box.top&&y<=box.bottom+5
    })
    if(next!==target) {
      target?.removeAttribute('data-drop')
      target=next
      if(target&&target!==source) {
        const queue=game.orderQueue
        target.dataset.drop=queue.indexOf(target.entry.order)<queue.indexOf(source.entry.order)?'before':'after'
      }
    }
    frame=step?requestAnimationFrame(markDrop):null
  }
  grip.onpointermove=event=>{
    if(!grip.dragged&&Math.abs(event.clientY-e.clientY)<5) return
    grip.dragged=true
    source.classList.add('moving')
    y=event.clientY
    if(!frame) markDrop()
  }
  grip.onpointerup=event=>{
    if(!grip.dragged||game!==state) return
    cancelAnimationFrame(frame)
    y=event.clientY
    markDrop()
    const bounds=scroller.getBoundingClientRect()
    if(target&&event.clientX>=bounds.left&&event.clientX<=bounds.right) moveOrder(game,source.entry.order,target.entry.order)
  }
  grip.onpointercancel=()=>{
    // A system gesture cancels the tentative move and any automatic scrolling along with it.
    cancelAnimationFrame(frame)
    if(game===state) scroller.scrollTop=startScroll
    grip.dragged=false
  }
  grip.onlostpointercapture=()=>{
    cancelAnimationFrame(frame)
    grip.onpointermove=grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=null
    target?.removeAttribute('data-drop')
    source.classList.remove('moving')
    if(grip.dragged&&game===state) {
      // A completed drag has no pending tap. Release the panel before redrawing the new order.
      if(pressedPanel===grip.closest('.window')) pressedPanel=null
      updateUI(true)
      if(grip.isConnected) grip.scrollIntoView({block:'nearest'})
    }
  }
}

function orderRow({order,stage,line}) {
  const row=document.createElement('article')
  row.dataset.stage=stage
  row.ticket=orderKey(order)
  row.product=order.product
  row.innerHTML='<button class="order-slip" data-queue="details">'+researchSample(productTech(order.product))+
    '<span class="order-summary"><strong></strong><small></small>'+
    '<span class="order-money"><b></b></span>'+
    '<span class="order-terms"><small></small><small></small></span></span></button>'
  const detail=document.createElement('div')
  detail.className='order-detail'
  if(stage!=='queued') {
    const block=document.createElement('div')
    block.className='order-forecast'
    block.innerHTML=line?'<div></div>':'<div class="lot-choice"><button data-queue="contract" data-intent="filter"></button>'+
      '<button data-queue="holiday" data-intent="filter"></button></div><div></div>'
    row.append(block)
  }
  if(stage==='queued') {
    const grip=document.createElement('button')
    grip.dataset.queue='move'
    grip.innerHTML='<span aria-hidden="true">↕</span>'
    grip.onpointerdown=beginOrderMove

    // A native fling can swallow the next tap. Keep taps and long presses on the grip itself.
    grip.addEventListener('touchmove',e=>{
      if(e.cancelable) e.preventDefault()
    },{passive:false})
    grip.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key)) return
      e.preventDefault()
      e.stopPropagation()
      editOrder(state,order,e.key==='ArrowUp'?'up':'down')
      updateUI(true)
      grip.focus()
    }
    row.append(grip)

    // Keep a late delivery and its remedy in view without expanding the full account.
    const warning=document.createElement('div')
    warning.className='order-forecast queue-warning'
    warning.innerHTML='<div></div><div class="queue-rescue"><button data-queue="promote"></button><span><b></b><small></small></span></div>'
    row.append(warning)
    const remove=bindingOrder(order)?'':'<button data-queue="remove">'+tr('Vormerkung entfernen')+'</button>'
    detail.innerHTML='<div class="order-controls"><button data-queue="up">↑</button><button data-queue="down">↓</button>'+remove+
      '</div><small class="order-effect"></small>'
  }
  detail.prepend(document.createElement('div'))
  row.insertAdjacentHTML('beforeend','<div class="order-notes"></div><div class="order-footer"><div class="order-routing"></div>'+
    '<button class="order-disclosure" data-queue="details"><svg aria-hidden="true" viewBox="0 0 22 8">'+
    '<path d="M2 1.5 11 6.5 20 1.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>')
  detail.id='order-detail-'+row.ticket
  for(const button of row.querySelectorAll('[data-queue=details]')) button.setAttribute('aria-controls',detail.id)
  row.append(detail)
  return row
}

// The swap was priced on the same schedule as both order slips. Name the customer who must wait.
function showQueueRescue(s,rescue,order,index,plan,swaps) {
  const btn=rescue.firstElementChild
  const previous=s.orderQueue[index-1],after=swaps?.get(previous)
  const gain=after&&!after.issue?Math.floor(plan.load)-Math.floor(after.earlier.load):0
  btn.hidden=gain<=0
  btn.previousLot=previous
  rescue.classList.remove('conflict')
  let effect=tr(after?.issue?'Termin offen':previous?'Kein Zeitgewinn durch Vorziehen':'Bereits als Nächstes geplant')
  let impact=''
  if(gain>0) {
    const next=deliveryRace(s,order,after.earlier)
    effect=tr('Danach')+' '+(next.risk==='tight'?tr('Frist gefährdet'):raceOutcome(next.gap))
    const delay=deliveryRace(s,previous,after)
    const customer=tr(previous.name||previous.customer||products[previous.product].name)
    const cost=after.penalty?' · −'+tr(mark(after.penalty)):''
    const safe=!delay||delay.risk==='early'
    impact=delay?.gap<0?'⚠ '+tr('{0} dann zu spät').replace('{0}',customer)+cost:
      (safe?'':'⚠ ')+customer+' · '+tr(!delay?'Ohne Lieferfrist':safe?'Bleibt pünktlich':'Frist gefährdet')
    btn.classList.toggle('primary-action',safe)
    rescue.classList.toggle('conflict',!safe)
    setLabel(btn,'↑ '+tr('Vorziehen'))
  }
  setLabel(rescue.querySelector('b'),effect)
  setLabel(rescue.querySelector('small'),impact)
}

// The rush target uses the same calendar as all visible orders, even with the account closed.
function showOrderForecast(s,{row,lot,bonus,view},axis,n,swaps) {
  const {entry,plan}=lot
  const {order}=entry
  const block=row.querySelector('.order-forecast')
  const chart=orderTrack(s,{...view,forecastDetails:true},axis)
  updateOrderSection(n?block.firstElementChild:block.lastElementChild,chart)
  if(n) {
    const rescue=block.lastElementChild
    const late=lot.race.risk==='late'
    rescue.hidden=!late
    if(late) showQueueRescue(s,rescue,order,n-1,plan,swaps)
    return
  }
  const choices=block.querySelector('.lot-choice')
  if(choices) choices.hidden=order!==s.job||s.network.holiday!=='offen'||order.qty<24||entry.done>=24
  if(choices&&!choices.hidden) {
    setLabel(choices.firstElementChild,tr('Auftrag'))
    setLabel(choices.lastElementChild,'★ '+tr('Weihnachts-Eilauftrag')+' · +32 M')
    choices.firstElementChild.setAttribute('aria-pressed',String(!bonus))
    choices.lastElementChild.setAttribute('aria-pressed',String(!!bonus))
  }
}

function renderOrderRow(row,lot,n,figures,bonus,expanded,sortable) {
  const {entry,track}=lot
  const {order,stage}=entry
  const plan=bonus?.plan||lot.plan
  row.entry=entry
  const slip=row.firstElementChild
  const queued=stage==='queued'
  const title=queued&&state.orderQueue.length>1?n+'. ':''
  const model=modelCards.get(requestModel(order))
  const product=tr(products[order.product].name)+(model?' · '+tr(model.model):'')
  const customer=tr(order.name||order.customer||'Eigenfertigung')
  const price=order.internal?'':' · '+tr(unitMark(order.price??order.rate))

  // The forecast already gives the full deadline below the clock.
  const left=bonus?.left??entry.left
  const label=bonus?'Eilauftrag':queued?bindingOrder(order)?'Verbindlich':'Vorgemerkt':stage==='pickup'?
    order.hauled===undefined?'Seitentor':'Versand':entry.phase||'In Produktion'
  const risk=plan.issue||plan.capability||(bonus?plan.late:lot.race.risk==='late')
  setLabel(slip.querySelector('strong'),title+order.qty+' × '+product)
  const spot=!bonus&&marketTerms(order,price)
  setLabel(slip.querySelector('small'),spot||customer+price)
  const terms=slip.querySelector('.order-terms')
  const badge=track==null?'':laneBadge(track)+' '
  const status=badge+(risk?'⚠ ':'')+tr(label)
  if(terms.lastStatus!==status) {
    terms.firstElementChild.innerHTML=status
    terms.lastStatus=status
  }
  slip.classList.toggle('at-risk',!!risk)
  setLabel(slip.querySelector('b'),spot?'':left===0?tr('Überfällig'):left===null?tr('Offen'):dealClock(left))

  // Include all trips at the signed price, even when the last pickup is only a partial load.
  const margin=figures.margin===null?'':' · <span class="'+(figures.margin<0?'negative':'')+'">'+tr('Marge')+' '+figures.margin+' %</span>'
  const money=order.internal||!Number.isFinite(figures.gross)?'':tr('Umsatz')+' '+tr(unitMark(figures.gross))+margin
  if(terms.lastMoney!==money) {
    terms.lastElementChild.innerHTML=money
    terms.lastMoney=money
  }
  const {tone}=dealGauge(bonus||entry)
  if(slip.dataset.tone!==tone) slip.dataset.tone=tone
  const toggle=row.querySelector('.order-disclosure')
  toggle.setAttribute('aria-label',tr('Details')+' · '+product+' · '+customer)
  for(const button of [slip,toggle]) button.setAttribute('aria-expanded',String(expanded))
  if(queued) {
    const grip=row.querySelector('[data-queue=move]')
    grip.hidden=!sortable
    row.querySelector('.order-effect').hidden=!sortable
    grip.setAttribute('aria-label',actionHelp('queue','move')+' '+product)
    const promoted=lot.race.risk==='late'&&!row.querySelector('[data-queue=promote]').hidden
    for(const btn of row.querySelector('.order-controls').children) {
      const key=btn.dataset.queue
      btn.hidden=!sortable&&key!=='remove'||key==='up'&&promoted
      btn.disabled=key==='up'&&n===1||key==='down'&&n===state.orderQueue.length
      btn.setAttribute('aria-label',actionHelp('queue',key)+' '+product)
    }
  }
}

function refreshOrders(win,s) {
  const list=win.querySelector('#orderRows'),entries=orderEntries(s)
  const cargo=win.querySelector('.order-truck')
  cargo.hidden=!win.truckView
  if(win.truckView) updateTruckCard(cargo,truckCargo(s,truckAge(s)))
  const search=win.querySelector('.order-tools input')
  if(win.orderQuery!==undefined&&search.value!==win.orderQuery) search.value=win.orderQuery
  const compact=!s.lines.length&&entries.length<5&&!search.value
  win.querySelector('.order-tools').hidden=compact
  if(compact) win.orderStage='all'
  const stage=win.orderStage||'all'
  const match=search.value.trim()&&productMatcher(search.value)
  const results=match?entries.filter(({order})=>matchesOrder(order,match)):entries
  const queued=results.filter(e=>e.stage==='queued').length
  const counts={all:results.length,active:results.length-queued,queued}
  for(const [key,text] of [['all','Alle'],['active','In Produktion'],['queued','Warteliste']]) {
    const btn=win.querySelector('[data-queue="'+key+'"]')
    btn.setAttribute('aria-pressed',String(stage===key))
    setLabel(btn,tr(text)+' · '+counts[key])
  }

  // Match by order identity so that two identical lots remain independently selectable.
  if(win.expandedOrder&&!entries.some(e=>e.order===win.expandedOrder)) win.expandedOrder=null
  const visible=new Set(results.filter(e=>stage==='all'||(e.stage==='queued')===(stage==='queued')))
  const empty=win.querySelector('.order-empty')
  const saved=win.querySelector('.proposals')
  updateOrderSection(saved,stage==='all'&&!match?proposalList(s):'')
  empty.hidden=!!visible.size||!!saved.childElementCount
  if(!visible.size) setLabel(empty,tr(match?'Keine Treffer':'Keine Aufträge'))
  updateOrderSection(win.querySelector('.order-history'),orderHistory(s))

  const prior=new Map([...list.children].map(row=>[row.entry.order,row]))
  const swaps=s.orderQueue.length>1?new Map():null
  const plans=orderOutlook(s,swaps)
  const {lots=[]}=orderSummary(s,entries,plans)

  // Match the hover's line groups, but keep the queue tab in global dispatch priority.
  const groups=lotGroups(lots)
  const last=new Set(groups.map(([,group])=>group.at(-1)))
  const grouped=stage!=='queued'&&s.lines.length>0
  const ordered=grouped?groups.flatMap(([,group])=>group):lots

  // Dragging down must never move a reservation up in the dispatch queue.
  const sortable=!grouped&&s.orderQueue.length>1
  const cards=ordered.filter(lot=>visible.has(lot.entry)).map((lot,index,shown)=>{
    const {entry}=lot

    // A side line keeps its object across lots. Its artwork and open controls belong to the old ticket.
    let row=prior.get(entry.order)
    if(row&&(row.ticket!==orderKey(entry.order)||row.product!==entry.order.product||row.dataset.stage!==entry.stage)) {
      if(win.expandedOrder===entry.order) win.expandedOrder=null
      row.remove()
      row=null
    }
    row??=orderRow(entry)
    prior.delete(entry.order)
    if(list.children[index]!==row) list.insertBefore(row,list.children[index]||null)
    row.classList.toggle('lane-break',grouped&&index>0&&shown[index-1].track!==lot.track)
    const bonus=win.bonusOrder===entry.order&&entry.order===s.job?holidayLot(s):null
    const view=bonus?{entry:bonus,plan:bonus.plan,race:deliveryRace(s,bonus.order,bonus.plan),holiday:true}:lot
    return {row,lot,bonus,view}
  })
  for(const row of prior.values()) row.remove()

  // Filters change the visible time scale, never the underlying reservation or release date.
  const axis=loadingAxis(cards.map(card=>card.view))
  const advice=planAdvice(s,cards.map(card=>card.lot))
  for(const card of cards) {
    const {row,lot,bonus}=card
    const {entry}=lot
    const figures=orderFigures(s,entry.order,entry.line?null:lot.plan)
    const n=entry.stage==='queued'?s.orderQueue.indexOf(entry.order)+1:0
    const expanded=win.expandedOrder===entry.order
    showOrderForecast(s,card,axis,n,swaps)
    renderOrderRow(row,lot,n,figures,bonus,expanded,sortable)
    const free=!bonus&&last.has(lot)&&lot.track!=null&&entry.stage!=='pickup'?lineRelease(lot):''
    updateOrderSection(row.querySelector('.order-routing'),laneStatus(s,lot))
    const notes=row.querySelector('.order-notes')
    const material=lot.supply?{...lot,buy:lot.supply.missing?0:lot.buy,incoming:0}:lot
    updateOrderSection(notes,free+lotSupplies([material],{showCovered:false,brief:!expanded})+(advice?.lot===lot?advice.html:''))
    const detail=row.querySelector('.order-detail')
    detail.hidden=!expanded
    if(expanded) {
      if(n&&sortable) renderQueuePreview(row,n-1,plans,swaps)
      updateOrderSection(detail.firstElementChild,orderDetail(s,lot,figures,!bonus))
    }
  }
}

// The compact supplier popup sits outside the window stack. Keep its place for the calendar.
function supplierCalendar() {
  const menu=supplierMenu,scroll=menu.querySelector('.deal-rows').scrollTop
  const fromSupplier={game:state,id:menu.product,scroll,inset:menu.style.inset,large:menu.classList.contains('reading-large')}
  closeDealMenu()
  openPanel('cash',{fromSupplier})
}

function resumeSupplier({game,id,scroll,inset,large}) {
  if(activeMenu||game!==state||state.lost||floorPlan||!supplierMenu.trigger.isConnected) return
  showSupplierMenu(id)
  if(inset) supplierMenu.style.inset=inset
  if(large) expandReading(supplierMenu,true)
  positionDealMenu()
  supplierMenu.querySelector('.deal-rows').scrollTop=scroll
  supplierMenu.querySelector('[data-supply=cash]')?.focus({preventScroll:true})
}

// Compare suppliers without changing the order in transit. Only a priced lot spends money.
function installSuppliers() {
  installMaterialPicker()
  $('#supplySettings').insertAdjacentHTML('afterbegin',dealMarker)
  for(const [id,name] of vendors.entries()) {
    const btn=document.createElement('button')
    btn.dataset.supply='vendor'
    btn.value=id
    btn.innerHTML='<strong></strong><span></span><b></b>'
    btn.firstElementChild.textContent=name
    $('#suppliers').append(btn)
  }
  supplierMenu.onclick=e=>{
    const btn=e.target.closest('[data-supply]')
    if(!btn||state!==supplierMenu.game) return
    const action=btn.dataset.supply,id=supplierMenu.product
    if(action==='cash') return supplierCalendar()
    if(action==='vendor') chooseVendor(state,+btn.value)
    else if(action==='buy') {
      if(+btn.value<=affordableBlanks(state,id)) orderMaterials(state,+btn.value,id)
    } else {
      closeDealMenu()
      if(action==='fleet') return openSupply(id)
      if(action==='automation') return openAutomation(state,'buying',id)
      if(action==='market') marketIndex=id
      openPanel(action)
    }
    updateUI(true)
  }
}

// A contract retains its original price and carrier when the next supplier changes.
function supplyReceipt(s,load) {
  const {trip}=load
  if(trip) {
    const vehicle=tr(trip.type?'Lkw':'Kombi')+(trip.vehicle?' '+trip.vehicle:'')
    const route=tr(routeLabel(trip))+(trip.fee==null?'':' · '+tr('Fracht')+' '+tr(mark(trip.fee)))
    return {key:trip,name:siteAt(s,trip.from).name,kind:tr('Eigenes Werk')+' · '+vehicle,
      note:route,waiting:trip.queued?'Wartet auf freien Weg':''}
  }
  const train=load.source==='Güterzug'
  const p=train?s.rail.train:load.purchase
  const name=shipmentSender(s,p)
  const paid=p.cost==null?'':' · '+tr('Bezahlt')+' '+tr(mark(p.cost))
  if(train) {
    // The bill covers the whole train. The clock belongs to the next wagon still to unload.
    const note=tr('Güterzug')+' · '+p.cars*railLoad+' × '+tr(products[p.product].material)+paid
    return {key:p,name,kind:tr('Güterzug')+' · '+tr('Nächster Waggon'),note,
      waiting:railPaused(s,p)?'Entladung unterbrochen':''}
  }
  const kind=tr(p.vendor==null?'Nachbarwerk':'Markt')+' · '+tr('Lieferanten-Lkw')
  const unit=p.cost!=null&&p.qty?' · Ø '+tr(unitMark(p.cost/p.qty)):''
  const parts=p.parts?.length?' · '+tr('Teile erst bei Verbrauch bezahlen'):''
  return {key:p,name,kind,note:tr('Lieferschein')+' · '+tr(deliveryCargo(p))+unit+paid+parts,
    waiting:p.arrives<=s.time?p===s.purchase?'Anlieferung prüfen':'Wartet auf freien Weg':''}
}

// Keep each open slip and keyboard focus attached to the same vehicle as the clocks tick.
function refreshSupplyLoads(s,stock,loads) {
  const list=$('#inbound'),box=$('#supplyLoads')
  const rail=railInbound(s,stock.id)
  if(!loads.length&&!rail&&!list.childElementCount) return
  const focused=list.contains(document.activeElement)?document.activeElement:null
  const rows=rail?loads.filter(load=>load.source!=='Güterzug'):loads
  if(rail) {
    const next=loads.find(load=>load.source==='Güterzug')
    rows.push({source:'Güterzug',incoming:rail,left:next?.left??Infinity})
    rows.sort((a,b)=>a.left-b.left)
  }
  box.hidden=!rows.length
  const labels=box.firstElementChild.children
  for(const [i,name] of ['Unterwegs','Menge','Ankunft in'].entries()) setLabel(labels[i],tr(name))
  const current=new Map([...list.children].map(el=>[el.shipment,el]))
  const check=stock.supply?.incoming
  for(const [i,load] of rows.entries()) {
    const {key,name,kind,note,waiting}=supplyReceipt(s,load)
    const el=current.get(key)||document.createElement('details')
    current.delete(key)
    if(!el.firstChild) {
      el.shipment=key
      el.innerHTML='<summary class="load-columns"><span><b></b><small></small></span><b></b><strong></strong></summary><div></div>'
    }
    const [source,qty,eta]=el.firstElementChild.children
    setLabel(source.firstElementChild,tr(name))
    setLabel(source.lastElementChild,kind)
    setLabel(qty,String(load.incoming))
    const relevant=check?.source===load.source&&check.trip===load.trip&&check.purchase===load.purchase
    const late=relevant&&stock.supply.late
    const status=waiting?tr(waiting):!relevant?'':late?tr('Lieferlücke'):'✓ '+tr('Pünktlich')
    setLabel(eta,waiting?tr('Wartet'):(late?'! ':'')+dealClock(load.left))
    el.classList.toggle('own',!!load.trip)
    el.classList.toggle('loss',!!waiting||late)
    setLabel(el.lastElementChild,status?note+' · '+status:note)
    if(list.children[i]!==el) list.insertBefore(el,list.children[i]||null)
  }
  for(const el of current.values()) el.remove()

  // Follow the same receipt when it moves, then the next arrival or the selected material.
  if(focused&&document.activeElement!==focused) {
    const target=focused.isConnected?focused:list.querySelector('summary')||$('#supplyChoices [aria-selected=true]')
    target?.focus({preventScroll:true})
  }
}

function refreshSuppliers(s) {
  const id=supplierMenu.product,dock=activeDock(s,'Eingang')
  const rows=supplierMenu.trigger.deal.materials
  const row=rows.find(item=>materialKey(item)===id)
  const free=storage(s).free
  const {stock,loads,plan,waiting,timing:forecast,gap,lots:qty,suggested,limit,issue,compare,hold}=supplyAdvice(s,id,row)
  const failed=s.vendor===s.embargo
  const mode=s.guidance?.buyingIntroduced?buyingStatus(s):null
  $('#supplySettings').hidden=!mode
  setLabel($('#supplySettings span'),mode?.label||'')
  setLabel($('#supplyOwner'),mode&&supervision(s,0,'buying')?mode.owner:'')
  supplyDiagram(s,row??purchaseStatus(s,stock,loads,plan),$('#supplyBreakdown'))
  const line=$('#supplyTiming')
  const demand=row?.demand
  const needed=stock.needed+(demand?.queued||0)
  const missing=demand?.missing??plan.missing
  setLabel($('#supplyBalance b'),needed?tr('Bedarf')+' '+needed:tr('Kein Auftrag'))
  setLabel($('#supplyBalance strong'),missing?tr('Es fehlen {0}').replace('{0}',missing):needed?'✓ '+tr('Bedarf gedeckt'):tr('Vorrat'))
  $('#supplyBalance').classList.toggle('loss',!!missing)
  refreshSupplyLoads(s,stock,loads)
  const instruction=mode?.active?(missing?'Nur Fehlmenge zukaufen':'Kein Zukauf nötig'):'Du bestellst selbst'
  setLabel($('#supplyMode strong'),mode?tr(instruction):'')
  const rest=demand?.queued&&demand.missing
  const timing=rest?tr(demand.orders===1?'{0} für einen Auftrag':'{0} für {1} Aufträge')
    .replace('{0}',rest+' × '+tr(products[id].material)).replace('{1}',demand.orders)+'\n'+materialNote(s,row):forecast
  line.classList.toggle('order-by',!!rest)
  if(line.text!==timing) {
    line.text=timing
    const split=timing?timing.split('\n'):[]
    line.replaceChildren(...split.map((text,i)=>{
      const part=document.createElement(i?'strong':'span')
      part.textContent=text
      return part
    }))
  }
  line.classList.toggle('loss',row?.rank===0||gap<0)
  const note=$('#supplyHold'),text=purchaseHoldPanel(s,id,hold,true)
  if(note.lastText!==text) {
    updateDialogMarkup(note,text)
    note.lastText=text
  }
  refreshMaterialPicker(s,rows)
  setLabel($('#supplyStock'),tr('Angebot')+' '+s.available[id]+' · '+tr('Lagerplätze frei')+' '+free)
  const scope=$('#supplyScope')
  setLabel(scope,tr(failed?'Wechsle zu einem anderen Lieferanten.':supplierScope))
  scope.classList.toggle('loss',failed)
  setLabel($('#supplyTerms strong'),tr('Am Markt bestellen'))
  setLabel($('#supplyTerms span'),tr('Stückpreis'))
  setLabel($('#supplyTerms b'),tr('Lieferzeit'))
  for(const btn of $('#suppliers').children) {
    const k=+btn.value
    const lead=motionSeconds(deliveryDays(k,dock))
    btn.disabled=s.embargo===k
    btn.setAttribute('aria-pressed',s.vendor===k)
    setLabel(btn.querySelector('span'),btn.disabled?tr('pleite'):tr(unitMark(offer(s,id,k))))

    // These quotes apply only to new orders. Keep delays on a paid shipment with its own carrier.
    const late=!btn.disabled&&compare&&plan.cover<motionSeconds(supplierLeadDays(s,id,k))
    btn.toggleAttribute('data-late',late)
    setLabel(btn.querySelector('b'),btn.disabled?'—':(late?'! ':'')+dealClock(lead))
  }
  setLabel(supplierMenu.querySelector('[data-supply=fleet]'),tr('Werksverkehr'))
  setLabel(supplierMenu.querySelector('[data-supply=market]'),tr('Markt'))
  setLabel(supplierMenu.querySelector('.order-links [data-supply=storage]'),tr('Lager'))

  const notice=$('#purchaseNotice'),lots=$('#purchaseLots')
  lots.hidden=failed
  if(failed) return setLabel(notice,'')
  const order=tr(hold?'{0} manuell bestellen':'{0} bestellen').replace('{0}',tr(products[id].material))
  if(waiting) {
    if(!notice.firstElementChild) notice.innerHTML='<button data-supply="crew" data-intent="view"></button>'
    setLabel(notice.firstElementChild,tr('Anlieferung prüfen'))
  } else setLabel(notice,limit?order:tr(issue))
  if(lots.childElementCount!==qty.length) {
    lots.replaceChildren(...qty.map(()=>{
      const btn=document.createElement('button')
      btn.dataset.supply='buy'
      return btn
    }))
  }
  for(const [i,n] of qty.entries()) {
    const btn=lots.children[i]
    btn.value=n
    btn.disabled=n>limit
    btn.classList.toggle('primary-action',n===suggested)
    setLabel(btn,(n===suggested?'★ ':'')+tr(n+' für '+mark(blankCost(s,id,n))))
  }
}

// Show who waits before either arrow is pressed. The affected neighbour is identified by its agreement.
function renderQueuePreview(row,index,plans,swaps) {
  const queue=state.orderQueue
  const describe=o=>tr(o.name)+' · '+tr(products[o.product].name)+(bindingOrder(o)?' · '+tr('Verbindlich'):'')
  const changes=[]
  for(const offset of [-1,1]) {
    if(!queue[index+offset]) continue
    const affected=queue[offset<0?index-1:index]
    const before=plans.get(affected)
    const after=swaps.get(affected)
    const delay=after.issue||before.issue?tr('Termin offen'):'+'+tr(Math.max(0,Math.floor(after.load)-Math.floor(before.load))+' Tage')
    const gap=after.late&&deliveryRace(state,affected,after)?.gap
    const rescue=offset<0&&row.querySelector('[data-queue=up]').hidden
    const effect=gap<0?'⚠ '+raceOutcome(gap)+(rescue?'':' · −'+tr(mark(after.penalty))):delay
    changes.push((offset<0?'↑ ':'↓ ')+tr('Später')+' · '+describe(affected)+' · '+effect)
  }
  setLabel(row.querySelector('.order-effect'),changes.join('\n'))
}

// A strip preview and its open window share the same subject, illustration and monetary unit.
function businessCard(art,title,detail,amount='',tone='') {
  return '<div class="business-card '+tone+'"><span class="business-art">'+art+'</span>'+
    '<div><b>'+title+'</b><small>'+detail+'</small></div>'+(amount?'<strong>'+amount+'</strong>':'')+'</div>'
}
function receiptCard(a) {
  const icon=products[a.product]?sampleImage(a.product,false):toolMark('cargo')
  const title=a.instalment?'Teilrechnung':a.firstDrop?'Restzahlung':''
  const detail=title?tr(title)+' · '+a.qty+' × '+tr(products[a.product].name)+' · '+dateAt(a.month):'Erwartet im '+dateAt(a.month)
  const fee=a.penalty?'<br>Verzugsabzug von '+mark(a.penalty/100)+' berücksichtigt':''
  return businessCard(icon,a.name,detail+fee,flowAmount(a.amount,true),'gain')
}
function receiptGroup(payment) {
  return businessCard(toolMark('cargo'),payment.title,'Erwartet im '+dateAt(payment.month),flowAmount(payment.amount,true),'gain')
}
function receiptCards(s) {
  const payment=nextReceivable(s)
  if(!payment) return ''
  const cards=Object.entries(s.accounts).sort(([,a],[,b])=>a.month-b.month).map(([i,a])=>
    '<div data-receipt="'+i+'">'+receiptCard(a)+'</div>')

  // Match the countdown total before listing individual invoices, including those due later.
  const summary=payment.count>1?receiptGroup(payment):cards.shift()
  return '<section class="receipt-cards">'+summary+link('Zahlungskalender','cash')+
    (cards.length?panelFold('receipts','Zahlungseingänge · '+cards.length,cards.join('')):'')+'</section>'
}
function offerFigure(o) {
  return businessCard(sampleImage(o.product,false),o.qty+' × '+products[o.product].name,o.name,unitMark(o.price)+' je Stück')
}
function auctionFigure(s,a) {
  const name=a.leader?siteAt(s,a.leader).name:companyLabel(s.identity)
  return businessCard(toolMark('district'),a.leader?'Überboten':'Führend',name,mark(a.price),a.leader?'risk':'gain')
}
function lotFigure(s,lot,title) {
  const name=siteOwned(s,title.owner)?companyLabel(s.identity):siteAt(s,title.owner).name
  return businessCard(toolMark('district'),lot.town,'<span>Zuschlag</span> · '+name,mark(title.price))
}
function boycottFigure(p,d) {
  const threat=d.kind==='pressure'&&d.withheld===undefined
  const title=threat?'Lieferboykott angedroht':d.withheld===undefined?'Lieferboykott gegen dich':'Lieferboykott bis zur Prüfung'
  const amount=threat?'<small>Schutzgeld</small>'+mark(d.amount):''
  return businessCard(sampleImage(d.product,true),siteFor(p).name,
    '<span>'+title+'</span> · <span>'+products[d.product].material+'</span>',amount,'risk')
}

// Draw the actual vehicles with the shipment's cargo, era and load. Reuse the image across clock updates.
const businessPictures=new Map()
function businessPicture(key,draw) {
  if(!businessPictures.has(key)) {
    const canvas=document.createElement('canvas'),prior=ctx
    canvas.width=500
    canvas.height=390
    try {
      setup(canvas.getContext('2d'))
      ctx.scale(2,2)
      ctx.translate(125,130)
      draw()
      if(businessPictures.size>=32) businessPictures.clear()
      businessPictures.set(key,canvas)
    } finally {setup(prior)}
  }
  return '<canvas width="500" height="390" aria-hidden="true" data-business-art="'+key+'"></canvas>'
}
function paintBusinessArt(host) {
  for(const canvas of host.querySelectorAll('canvas[data-business-art]')) {
    const source=businessPictures.get(canvas.dataset.businessArt)
    if(source) canvas.getContext('2d').drawImage(source,0,0)
  }
}
function businessRoute(from,to,art) {
  return '<div class="business-route"><b>'+from+'</b><span>'+art+'</span><b>'+to+'</b></div>'
}
function visitRoute(s,v) {
  const name=siteAt(s,v.id).name,back=v.stage==='back'
  return businessRoute(back?name:'Stammwerk',back?'Stammwerk':name,carPortrait(directorCars[v.car],directorEra(s,v)))
}
function tripFigure(s,t) {
  const pose={vx:1,vy:0},frame=freightFrame(t,pose,year(s))
  const art=businessPicture(['truck',t.vintage??t.motor?.year??shopEra(s),t.type,tripLimit(t),!!frame.bed,t.returning,t.qty,t.material].join(':'),()=>{
    if(!t.type) ctx.scale(1.25,1.25)
    worksTruck(t,pose,frame)
  })
  const {left}=deliveryClock(t)
  const cargo=t.returning?'Leerfahrt':t.qty+'/'+tripLimit(t)+' × '+products[t.material].material
  const cost=t.fee==null?'':' · '+mark(t.fee)
  return businessRoute(addresses[t.returning?t.to:t.from].town,addresses[t.returning?t.from:t.to].town,art)+
    row('<span>'+cargo+'</span> · <span>'+vehicles[t.type].name+'</span>'+cost,t.queued?'Wartet auf freien Weg':'≈ '+dealClock(left))
}
function railFigure(s,t) {
  const era=shopEra(s)
  const cars=Array.from({length:t.cars},(_,i)=>{
    const load=i<t.unloaded?null:t.product
    return businessPicture(['rail',era,i,load].join(':'),()=>{
      wagonRunningGear(0)
      wagonBody(era,i,load)
    })
  })
  const left=railRun+(t.cars-1+railDrop)*railCycle-t.elapsed
  const eta=railPaused(s,t)?'Entladung unterbrochen':t.unloaded===t.cars?'✓ '+tr('Entladen'):
    '<span>Entladen in</span> '+dealClock(left)
  return '<div class="business-train"><div>'+cars.join('')+'</div><div><b>'+railInbound(s)+' × '+products[t.product].material+' im Zug</b>'+
    '<small><span>'+railStage(s,t)+'</span> · <span>Entladen</span> '+t.unloaded+'/'+t.cars+'</small></div></div>'+
    row(eta,'<span>Gleis frei in</span> '+dealClock(railDuration(t)-t.elapsed))
}
function pondFigure(a) {
  const {raised,target,gap}=appealBalance(a)
  const art=businessPicture('pond',()=>ctx.drawImage(pondIcon(),-106,-117,212,185))
  return businessCard(art,townCauses.pond.title,meter(100*raised/target)+mark(raised)+' / '+mark(target)+
    (gap?' · <span>Fehlbetrag</span> '+mark(gap):' · ✓'))
}

// A preview never contains an action. Aggregated tiles describe the entire batch.
function businessPreview(s,item) {
  const {key,id}=item
  if(key==='offers') {
    if(s.skills.length>1) return businessCard(toolMark('cargo'),'Kundenanfragen',item.detail,'Ende '+dateAt(s.month))
    const o=s.contracts[s.skills[0]],plan=offerQuote(s,o.product).plan
    return offerFigure(o)+(plan.risk||plan.late?row('⚠ '+tr('Liefertermin gefährdet'),plan.late?'−'+mark(plan.penalty):dateAt(o.due)):row('Lieferfrist',dateAt(o.due)))
  }
  if(key==='tender') {
    const o=tenderFor(s)
    return offerFigure(o)+row('Lieferfrist',dateAt(o.due))
  }
  if(key==='cash') {
    const payment=nextReceivable(s)
    if(!payment) return ''
    return payment.count>1?receiptGroup(payment):receiptCard(s.accounts.find(a=>a.month===payment.month))
  }
  if(key==='credit') {
    const bill=bankBill(s)
    return businessCard(businessPicture('bank',()=>ctx.drawImage(panelCanvases.get('bank'),-103,-112,206,176)),'<span>Restschuld</span> · '+bankMark(s.debt),
      'Rate im '+dateAt(s.month+1),'−'+unitMark(bill.total))+row('Davon Zinsen',unitMark(bill.interest))
  }
  if(key==='auction'&&s.network.auction) return auctionFigure(s,s.network.auction)
  if(key.startsWith('lot:')) {
    const title=s.network.land?.[id]
    if(title) return lotFigure(s,addresses[id],title)+
      (title.plan?row('Im Bau',products[title.plan.product].name):'')
  }
  if(key.startsWith('plant:')||key.startsWith('rival:')) {
    const p=plantAt(s,id)
    if(!p) return ''
    const site=siteFor(p),d=boycottAt(s,p)
    if(key.startsWith('rival:')&&d) return boycottFigure(p,d)+row('Zahlungsfrist',dateAt(d.until-1))
    const amount=p.counter||p.offer?.amount
    return businessCard('<img alt="" src="'+portrait(site.look,site.look)+'">',site.owner,site.name,amount?mark(amount):'')+
      (amount?row(item.title,'<span>Restkasse</span> '+bankMark(s.money-amount)):'')
  }
  if(key==='pond'&&!item.atPond&&s.mayor?.appeal) return pondFigure(s.mayor.appeal)
  if(key==='rail'&&s.rail?.train) return railFigure(s,s.rail.train)
  if(key.startsWith('trip:')) {
    const t=s.network.trips.find(t=>key==='trip:'+t.from+':'+t.to)
    if(t) return tripFigure(s,t)
  }
  if(key==='visit'&&s.visit) {
    const v=s.visit
    if(v.stage!=='meeting') return visitRoute(s,v)
    const [image,person]=visitPortrait(s,v)
    return businessCard(image,person,visitRoles[v.kind]+' · '+siteAt(s,v.id).name)
  }
  return ''
}
