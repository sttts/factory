'use strict'

const haulLabels={
  loaded:['Lastfahrt','#21658c','Hier war Ware an Bord. Kürzere Wege sparen auch die Rückfahrt.'],
  sort:['Be- und Entladen','#955909','Das Aufnehmen geht sofort. Die Zeit vergeht beim Sortieren am Packtisch.'],
  back:['Rückfahrt','#607b99','Leer zur ersten Abholung oder zurück zur selben Abholstelle.'],
  switch:['Maschinenwechsel','#8d519e','Die nächste Abholung lag an einer anderen Station derselben Linie.'],
  change:['Wechselfahrt','#99652c','Die Leerfahrt zählt zur nächsten Abholung.'],
  blocked:['Blockiert','#ba3421','Der Weg oder die Ablage war voll. Prüfen Sie die Strecke und den Platz am Ziel.']
}
function haulHeading(title,info) {
  return '<div class="haul-heading"><b>'+tr(title)+'</b><span>'+info+'</span></div>'
}
function haulSwatch(id) {
  return id==null?' class="haul-idle"':' style="--ink:'+laneColour(id)+'"'
}
function haulLegend(ids,driver) {
  const values=ids.concat(null).map(id=>{
    const value=driver&&(id==null?driver.idle:driver.lines.get(id))
    const label=driver?(id==null?'':laneNumber(id)+' ·'):id==null?tr('Ohne Auftrag'):lineLabel(id)
    return driver&&!value?'':'<span'+haulSwatch(id)+'><i></i>'+label+(driver?' '+meterNumber(value):'')+'</span>'
  })
  return '<div class="haul-legend">'+values.join('')+'</div>'
}
function haulStack(ids,d) {
  const segments=ids.concat(null).map(id=>{
    const n=id==null?d.idle:d.lines.get(id)
    const fill=id==null?'var(--hatch)':laneColour(id)
    return n?'<i style="width:'+100*n/d.time+'%;background:'+fill+'"></i>':''
  })
  return '<div class="haul-stack">'+segments.join('')+'</div>'
}
function haulTeam(s,report,win,ids) {
  let html=haulHeading('Einsatzzeit in Tagen',tr('Zum Wagen')+' ↗')+haulLegend(ids)
  if(!report.drivers.size) return html+driverRows(s,0)
  for(const [serial,d] of report.drivers) {
    const w=d.worker,active=isCartDriver(s,w)
    const tag=active?'button':'div'
    const cmd=active?' data-action="inspectCart:'+serial+'" aria-pressed="'+(serial===win.cartPick)+'"':''
    html+='<'+tag+' class="haul-driver"'+cmd+'>'+(w?personnelFace(w,s):'<span></span>')+
      '<span><span class="haul-name"><b>'+(w?properName(w.name):tr('Ausgeschieden')+' #'+serial)+'</b>'+
      haulLegend(ids,d)+'</span>'+haulStack(ids,d)+'</span>'+(active?'↗':'')+'</'+tag+'>'
  }
  return html+group(button('Personaleinsatz','staffFor:Transport'))
}

// Keep unlike loads separate. Only a completed packing trip contributes to its mean load.
function haulDeliveries(s,report,supply) {
  const days=supply?report.supplyDays:report.days
  const heading=haulHeading(supply?'An Maschinen zugestellt':'Am Packtisch zugestellt',
    days?tr('Beobachtet')+' · '+meterNumber(days)+' '+tr('Tage'):tr('Noch keine Messung'))
  if(!days) return heading
  const results=new Map(supply?report.supplies:report.outputs)
  if(!supply) for(const {id,product} of shiftLines(s)) {
    const key=id+':'+product
    if(!results.has(key)) results.set(key,{id,product,units:0,trips:0})
  }
  if(!results.size) return heading+paragraph('0 '+tr('Fahrten'))
  const lines=[...results.values()].sort((a,b)=>a.id-b.id).map(r=>{
    const unit=tr(!supply&&!r.id&&productionRecipe(r.product).paired?'Paar':'Stück')
    const label=supply?haulPlace(s,r.target):tr(products[r.product].name)
    const amount=r.units+' '+(supply?tr(r.material):unit)
    const load=r.trips?meterNumber((supply?r.units:r.load)/r.trips)+' / '+(supply?cartStage(s).units:cartStage(s).sets):'—'
    return '<tr><td>'+laneBadge(r.id)+label+'<small>'+amount+'</small></td><td>'+
      meterNumber(r.units*MONTH/days)+' '+unit+'</td><td>'+r.trips+'</td><td>'+load+'</td></tr>'
  })
  return heading+'<table class="haul-output '+(supply?'haul-supply':'haul-packing')+'"><thead><tr><th>'+
    tr(supply?'Ziel':'Linie')+'</th><th>Ø / '+tr('Monat')+'</th><th>'+tr('Fahrten')+
    '</th><th>'+tr('Ø Ladung')+'</th></tr></thead><tbody>'+lines.join('')+'</tbody></table>'
}
function haulPlace(s,key) {
  const names={dieBase:pairedDies[0],dieLid:pairedDies[1],shop:'Pressen',store:'Lager',bench:'Packtisch',start:'Dienstbeginn'}
  if(Object.hasOwn(names,key)) return tr(names[key])
  const [type,id]=key.split('_')
  if(type==='inlet'&&/^\d+$/.test(id)&&products[id]) return tr(finishingLine(s,+id)?.names[0]||'Pressen')
  return Object.hasOwn(buildables,type)&&/^\d+$/.test(id)?tr(buildables[type][0])+' #'+id:tr('Fertigung')
}
function haulTiles(n) { return tr('{0} Felder').replace('{0}',meterNumber(n)) }
function haulTrips(n) { return n===1?tr('1 Fahrt'):n+' '+tr('Fahrten') }
function haulMean(item) {
  return item.trips?'Ø '+haulTiles(item.completed/item.trips):''
}
function haulTravel(item,separator=' · ') {
  const tiles=haulTiles(item.tiles)
  if(!item.trips) return tiles
  const days=(item.moving/item.trips).toLocaleString(languageTags[language],{maximumFractionDigits:2})
  return tiles+' · '+haulTrips(item.trips)+separator+haulMean(item)+' · '+tr('Ø {0} Tage pro Fahrt').replace('{0}',days)
}
function haulTip(item,kind) {
  if(item.tiles||item.trips) return haulTravel(item,'\n')
  if(kind==='blocked') {
    const times=[]
    for(const dir of ['loaded','back']) {
      const t=item.paths.reduce((v,p)=>v+(p.direction===dir?p.time:0),0)
      if(t) times.push(tr(dir==='loaded'?'Lastfahrt':'Leer unterwegs')+' · '+meterNumber(t)+' '+tr('Personentage'))
    }
    if(times.length) return times.join('\n')
  }
  return tr(haulLabels[kind][2])
}
function haulPaths(s,item,id,kind,unit) {
  const times=new Map()
  for(const p of item.paths) {
    const {from,a,b,direction}=p
    const reason=kind==='change'?tr(p.kind==='switch'?'Maschinenwechsel':'Linienwechsel'):
      direction?tr(direction==='loaded'?'Lastfahrt':'Leer unterwegs'):''
    const path=kind==='sort'?tr('Abladen')+' · '+haulPlace(s,b):
      (from!==id?laneBadge(from):'')+haulPlace(s,a)+' → '+(from!==id?laneBadge(id):'')+haulPlace(s,b)
    const label=(reason?'<strong>'+reason+'</strong> · ':'')+path
    if(!times.has(label)) times.set(label,haulActivity())
    addHaul(times.get(label),p)
  }
  const rows=[...times].sort((a,b)=>b[1].time-a[1].time).map(([label,p])=>
    '<div><span>'+label+'</span><b>'+meterNumber(p.time)+' '+unit+'</b>'+
    (p.tiles||p.trips?'<span>'+haulTravel(p)+'</span>':'')+'</div>')
  return '<div class="haul-paths">'+rows.join('')+'</div>'
}
function haulLine(s,win) {
  return '<div class="haul-select">'+laneBadge(win.scope)+lineChoice(s,win,true)+'</div>'
}

// Identify the assignment by line and physical intake, independently of the time report.
function cartWay(s,line,path) {
  const key=line.id+':'+path.key
  const shop=path.shop?s.objects.find(o=>'shop:'+o.assetId===path.key):null
  const to=shop?-cell(shop.x,shop.y):line.id
  const slot=shop?departments[shop.type][5]||'blank':path.slot
  return {line,shop,to,slot,key}
}

function servesWay(s,w,{line,shop,to,slot,key}) {
  // A post alone does not prove a trip. A driver reassigned to another line may still hold post 2.
  if(cartLeg(s,w)===key&&onLineTrip(s,w)) return true
  if(!slot) return coversTransport(s,w,line.id,line.product,'after')
  if(to===0&&slot==='blank') return mainBlankHandler(s,w)
  return coversPartRoute(s,w,to,line,slot,shop?.assetId)
}

function cartPathLabel(path) {
  const from=tr(path.from)+(path.source?' / '+tr(path.source):'')
  const detail=path.slot&&path.slot!=='blank'?' · '+tr(path.material):''
  return from+' → '+tr(path.to)+(path.number?' '+path.number:'')+detail
}

function cartWays(s,w) {
  const active=cartLeg(s,w)
  const ways=[]
  for(const line of shiftLines(s)) {
    if(line.product==null) continue
    for(const path of transportPaths(s,line)) {
      const way=cartWay(s,line,path)
      if(!servesWay(s,w,way)) continue
      ways.push({...way,label:cartPathLabel(path),active:way.key===active})
    }
  }
  return ways
}

function cartPorts(s,way) {
  const {line,shop,to,slot}=way
  const {id,product}=line,k=meterLine(line)
  const stations=id?[lineMachine(s,id)].filter(Boolean):activeMachines(s)
  const tandem=!id&&finishingLine(s,product)&&!s.finishRun
  const bin=(name,qty,limit,metric,coverage,stops)=>({name,qty,limit,metric,coverage,stops})
  if(!slot) {
    const tables=id?[lineBench(s,id)].filter(Boolean):mainTables(s).concat(s.objects.filter(reliefTable))
    const [feed,exit]=stationBins(s,s.cart)
    const source=bin(id?products[product].name:feed.name,id?line.parts:feed.qty,id?6:bufferLimit(s,'cart'),
      k+'out',id?k+'ticks':k+'out',tandem?stations.slice(-1):stations)
    const dest=id?k:meterLine({product:exit.product})
    const target=bin(exit.name,id?line.packed:exit.qty,bufferLimit(s,id?'line-'+id:'pack'),dest+'ready',dest+'table',tables)
    return [source,target]
  }
  const raw=slot==='blank',material=shop?shopMaterials[shop.type]?.[0]:product
  const {kit,kits,stock}=pickupStock(s,material,slot,to)
  const name=raw?products[material].material:shop?departments[slot][3]:recipeInputName(product,slot)
  const stores=raw||kits?[]:s.objects.filter(o=>o.type===slot&&!(o.buildUntil>s.time))
  const metric=raw&&blankPickupKey(material,to)
  const source=raw?bin(name,stock,null,metric,to?metric:'raw:'+material+':ticks',[]):
    bin(kits?products[kit].name:name,stock,null,'shelf:'+slot,'shelves',stores)
  if(kit!=null) source.kit='kit:'+kit
  source.material=material
  source.part=raw?null:slot
  const prefix=shop?meterStation(shop)+':':k
  const feeder=raw&&!to
  const load=inputLoad(s,to,slot)
  const n=feeder?s.feeder.qty:shop?shopInputStock(s,shop):readyQty(load)
  const target=bin(load?.type===null?partLabel(load):name,n,feeder?bufferLimit(s,'feed'):shop?shopInputLimit(s,shop):cartStage(s).units+refillAt,
    prefix+(shop||raw?'raw':'slot:'+slot),prefix+'ticks',shop?[shop]:tandem?stations.slice(0,1):stations)
  return [source,target]
}

// The live load belongs to the driver, even while inspecting a different route.
function cartCargo(s,w) {
  const parts=w.agent?.partTo!=null
  return {qty:parts?partCargo(s,w.serial):driverLoad(s,w),limit:parts?cartStage(s).units:cartStage(s).sets}
}

function cartNow(s,w,live) {
  if(!live) return ''
  const cargo=cartCargo(s,w)
  const {qty,limit}=cargo.qty?cargo:cartPorts(s,live)[0]
  return '<div class="haul-now">'+laneBadge(live.line.id)+'<span>'+tr(cargo.qty?'Ladung':'Zur Abholung')+
    ' <b>'+qty+(limit?' / '+limit:'')+'</b></span></div>'
}

function cartRoute(s,win,w,ways,way) {
  const {line,slot,active}=way
  const options=ways.map(r=>'<option value="'+r.key+'"'+(r===way?' selected':'')+'>'+
    (r.active?tr('Aktueller Weg'):lineLabel(r.line.id))+' · '+r.label+'</option>')
  const menu='<div class="haul-select">'+laneBadge(line.id)+'<select class="cart-path" aria-label="'+
    tr('Transportweg')+'">'+options.join('')+'</select></div>'
  const [pickup,drop]=cartPorts(s,way)
  const cards=(port,label,side)=>{
    const stops=port.stops.map(o=>{
      const ops=o.lineId&&o.type!=='bench'&&cellTooling(line.product)?.names
      const name=ops?tr(side==='in'?ops.at(-1):ops[0]):
        o.fixture?tr('Packtisch')+' '+o.fixture:o.name?tr(o.name):tr(buildables[o.type][0])
      return stationCard(win,{id:machineKey(o),machine:o,name})
    })
    if(!stops.length&&side==='in'&&slot) stops.push(stationCard(win,{id:'stock:'+port.material,
      part:port.part,name:tr('Lager'),action:port.part?'panel:parts':'supplyFor:'+port.material}))
    return drumColumn(stops,tr(label),side,stationStock(tr(port.name),port.qty,port.limit))
  }
  win.stationStops=new Map()
  const capacity=slot?cartStage(s).units:cartStage(s).sets
  win.cartWay=way.key
  const middle=stationCard(win,{id:'cart',machine:s.cart,name:tr('Teilewagen')},true)
  const center=active?stationStock(tr('Ladung'),cartCargo(s,w).qty,capacity):stationStock(tr('Kapazität'),capacity)
  const graph='<div class="drum-graph">'+cards(pickup,'Abholung','in')+
    drumColumn([middle],tr('Transport'),'here',center)+cards(drop,'Ziel','out')+'</div>'
  const out=win.stockSide==='out',port=out?drop:pickup
  const controls='<div>'+boardSwitch('stationBuffer:in','Zur Abholung',!out)+boardSwitch('stationBuffer:out','Am Ziel',out)+'</div>'
  const b=cartHistory(s,w,way,port)
  if(b) b.visits=b.visits.map(kind=>kind&&haulLabels[kind][0])
  const chart=stockChart(b,tr(port.name),port.qty,port.limit,null,controls)
  const legend=b?.visits.some(Boolean)?'<span class="cart-visit">'+tr('Einsatz')+'</span>':''
  const history=panelFold('cart-buffer',tr('Puffer am Transportweg')+legend,
    '<section class="station-history">'+chart+'</section>',true)
  return '<fieldset class="cart-way station-flow drum-sheet"><legend>'+tr('Transportweg')+'</legend>'+menu+graph+history+'</fieldset>'
}

function cartActor(s,win,w) {
  return s.cart.robots?.find(r=>r.serial===win.cartRobot&&r.operatorId===w.serial&&r.agent)||w
}
function cartWindow(s,win) {
  const w=workerBySerial(s,win.cartDriver??s.posts[2])
  if(!isCartDriver(s,w)) return paragraph(w?'Fahrer fehlt':win.cartDriver!=null?'Ausgeschieden':'Fahrer fehlt')+
    group(button('Personaleinsatz','staffFor:Transport'),link('Transportanalyse','cartReport'),link('Bewerbungen','hire'))
  const actor=cartActor(s,win,w)
  const ways=cartWays(s,actor)
  const live=ways.find(r=>r.active)
  const way=ways.find(r=>r.key===win.cartPath)||live||ways.find(r=>!r.slot)||ways[0]
  const face=personnelTalkButton(s,w)
  const task=staffAbsence(w)||(live?driverTask(s,actor):tr('Ohne Auftrag'))
  const stage=cartStage(s)
  const head='<div class="haul-person">'+face+'<b>'+properName(w.name)+'</b><span>'+
    stage.count+' × '+tr(stage.name)+'</span><strong>'+task+'</strong>'+cartNow(s,actor,live)+'</div>'
  const lines=shiftLines(s),assigned=lines.filter(l=>coversLine(w,l.id,l.product))
  const staffing='<div class="cart-assignment"><div><b>'+tr('Einsatz')+'</b><br>'+
    staffTransportSummary(s,w,lines,assigned,false,true)+'</div>'+
    button('Personaleinsatz','staffScope:'+w.serial)+'</div>'
  const route=way?cartRoute(s,win,actor,ways,way):paragraph('Ohne Auftrag')
  const actions=group(button('Personalakte','staffFile:'+w.serial),link('Transportanalyse','cartReport'))
  const doorway=w.post===2&&s.chatting?group(passageAction(s)):''
  const people=report.drivers.size
  return '<section class="haul-sheet">'+head+staffing+route+haulSheet(s,win,w)+actions+doorway+'</section>'
}

// Hilde and both time reports use one breakdown and the same measured denominator.
function haulRows(s,line,id,win,person) {
  const {activities,time:total}=line
  const unit=tr(person?'Tage':'Personentage')
  const share=n=>total?meterNumber(100*n/total)+' %':'—'
  const changes=haulChanges(activities)
  let html='',note=''
  for(const kind of ['loaded','back','blocked','sort','change']) {
    const item=kind==='change'?changes:activities[kind]||haulActivity()
    const {time}=item
    if(!time&&(!win||kind==='change')) continue
    const [label,color,copy]=haulLabels[kind]
    const open=win?.haulDetail===kind&&time>0
    const hint=haulTip(item,kind)
    const bar='<i><em style="width:'+(total?100*time/total:0)+'%"></em></i>'
    const mean=haulMean(item)
    const entry='<span class="haul-row '+kind+'"><b>'+tr(label)+'</b>'+bar+
      '<span>'+(mean?'<small>'+mean+' · </small>':'')+meterNumber(time)+(win?'':' '+tr('T.'))+'</span>'+
      (win?'<span>'+share(time)+'</span>':'')+'</span>'
    const attrs=' style="--ink:'+color+'" data-route-tip="'+hint+'" aria-description="'+hint+'"'
    if(!win) html+='<div class="haul-mini" tabindex="0"'+attrs+'>'+entry+'</div>'
    else if(!time) html+='<div class="haul-zero">'+entry+'</div>'
    else html+='<button data-action="haulPath:'+kind+'" aria-expanded="'+open+'"'+attrs+' class="haul-toggle'+
      (open?' control-anchor':'')+'">'+entry+'<span>'+(open?'▾':'▸')+'</span></button>'
    if(open) {
      html+=haulPaths(s,item,id,kind,unit)
      note='<aside class="meter-note"'+(win.meterHidden?' hidden':'')+'><div class="meter-copy"><div class="meter-speaker">'+hildePortrait('brow')+
        '<strong>Hilde Band<small>'+lineLabel(id)+' · '+tr(label)+' · '+meterNumber(time)+' '+unit+'</small></strong></div>'+
        '<button data-action="meterPick:hide" aria-label="'+tr('Schließen')+'"><span>×</span></button><p>„'+tr(copy)+'“</p></div></aside>'
    }
  }
  if(!win) {
    if(changes.trips) note=tr('Für {0} Wechsel fuhr der Wagen {1} Felder leer.').replace('{0}',changes.trips).replace('{1}',meterNumber(changes.completed))
    else {
      const longest=Object.keys(activities).sort((a,b)=>activities[b].time-activities[a].time)[0]
      note=tr(haulLabels[longest][2])
    }
    return {html,note}
  }
  return html+'<div class="haul-row haul-total"><b>'+tr('Gesamt')+'</b><i></i><span>'+meterNumber(total)+'</span><span>'+share(total)+'</span></div>'+note
}

function haulTime(s,win,report,person) {
  const id=win.scope,line=win.haulRoute?report.routes.get(win.haulRoute):report.lines.get(id)
  const unit=tr(person?'Tage':'Personentage')
  if(!line?.time) return paragraph('Noch keine Messung')
  const base=person&&Math.abs(line.time-1)<1e-6?tr('1 Tag'):meterNumber(line.time)+' '+unit
  const trips=line.deliveries
  return '<div class="haul-base"><b>100 % = '+base+'</b><span>'+(trips?haulTrips(trips):'')+'</span></div>'+
    '<div class="haul-row haul-title"><b>'+tr('Tätigkeit')+'</b><span>'+tr('Ø Felder · Zeit')+'</span><span>'+tr('Anteil')+'</span></div>'+
    haulRows(s,line,id,win,person)
}

// The line picker scopes the time breakdown. Keep the delivery totals across lines.
function haulSheet(s,win,w) {
  const days=win.days||90
  const lines=shiftLines(s),line=lines.find(l=>l.id===win.scope)
  if(!line) win.scope=0
  if(win.haulRoute&&(line?.product==null||!transportPaths(s,line).some(p=>line.id+':'+p.key===win.haulRoute))) {
    delete win.haulRoute
    delete win.haulDetail
  }
  const serial=w?.serial,stamp=problemSecond(s.time)
  let cache=win.haulCache
  if(!cache||cache.state!==s||stamp!==cache.stamp||days!==cache.days||serial!==cache.serial||cache.revision!==s.revision)
    cache=win.haulCache={state:s,revision:s.revision,stamp,days,serial,report:haulSummary(s,days,serial)}
  const report=cache.report,ids=[...new Set([...lines.map(l=>l.id),...report.lines.keys()])]
  const table=haulDeliveries(s,report,true)+haulDeliveries(s,report,false)
  const time=haulTime(s,win,report,w)
  if(w) {
    const trips=[...report.supplies.values(),...report.outputs.values()].reduce((n,r)=>n+r.trips,0)
    return '<div class="cart-period"><b>'+tr('Gesamter Einsatz')+'</b>'+floorPeriod({days},false)+'</div>'+
      panelFold('cart-delivery',tr('Lieferungen')+' · '+haulTrips(trips),table,true)+
      panelFold('cart-time',tr('Zeitanalyse'),haulLine(s,win)+time)
  }
  const people=report.drivers.size
  return '<section class="haul-sheet">'+floorPeriod({days},false,win.haulYear)+table+haulTeam(s,report,win,ids)+
    haulHeading('Zeitanalyse',people+' '+tr(people===1?'Transportkraft':'Transportkräfte'))+haulLine(s,win)+time+
    (!win.scope?readingShortcut(s,'cart'):'')+'</section>'
}

registerLocale(`
Transportkraft|Handler|Manutentionnaire|Trasportatore|Transportista|運搬担当|搬运工
Ø Felder · Zeit|Ø tiles · Time|Ø cases · Temps|Ø caselle · Tempo|Ø casillas · Tiempo|平均マス数 · 時間|平均格数 · 时间
Wechselfahrt|Repositioning|Changement|Cambio percorso|Cambio de ruta|持ち替え移動|换线空驶
Für {0} Wechsel fuhr der Wagen {1} Felder leer.|The cart travelled {1} tiles empty for {0} changes.|Le chariot a parcouru {1} cases à vide pour {0} changements.|Il carrello ha percorso {1} caselle a vuoto per {0} cambi.|El carro recorrió {1} casillas en vacío en {0} cambios.|集荷先を{0}回替えるために空車で{1}マス走りました。|为切换取货点 {0} 次，小车空驶了 {1} 格。
Die Leerfahrt zählt zur nächsten Abholung.|Empty travel counts towards the next pickup.|Le trajet à vide compte pour le prochain enlèvement.|Il viaggio a vuoto conta per il prossimo ritiro.|El viaje en vacío se asigna a la siguiente recogida.|空車移動は次の集荷に計上されます。|空驶计入下一次取货。
Ø {0} Tage pro Fahrt|Ø {0} days per trip|Ø {0} jours par trajet|Ø {0} giorni per viaggio|Ø {0} días por viaje|1便平均 {0} 日|平均每趟 {0} 天
T.|d|j|g|d|日|天
Transportweg|Transport route|Trajet|Percorso|Ruta de transporte|運搬経路|运输路线
Puffer am Transportweg|Route buffers|Stocks du trajet|Scorte sul percorso|Reservas de la ruta|経路の在庫|路线缓冲库存
Zur Abholung|At pickup|Au départ|Al ritiro|En origen|集荷元|取货点
Am Ziel|At destination|À l’arrivée|A destinazione|En destino|届け先|目的地
Aktueller Weg|Current trip|Trajet actuel|Viaggio attuale|Ruta actual|現在の経路|当前路线
Gesamter Einsatz|All routes|Tous les trajets|Tutti i percorsi|Todas las rutas|全経路|全部路线
Lieferungen|Deliveries|Livraisons|Consegne|Entregas|配送|配送
Transportanalyse|Transport analysis|Analyse du transport|Analisi trasporti|Análisis de transporte|運搬分析|运输分析
An Maschinen zugestellt|Delivered to machines|Livré aux machines|Consegnato alle macchine|Entregado a máquinas|機械に納入|已送到机器
Am Packtisch zugestellt|Delivered to packing|Livré à l’emballage|Consegnato all’imballaggio|Entregado al embalaje|梱包台に納入|已送到包装台
1 Fahrt|1 trip|1 trajet|1 viaggio|1 viaje|1便|1 趟
Fahrten|Trips|Trajets|Viaggi|Viajes|便数|趟数
Ø Ladung|Avg. load|Charge moy.|Carico medio|Carga media|平均積載|平均载量
Einsatzzeit in Tagen|Duty time in days|Service en jours|Turni in giorni|Servicio en días|勤務日数|出勤天数
Ohne Auftrag|Unassigned|Sans mission|Senza incarico|Sin tarea|待機|无任务
Ausgeschieden|Former staff|Parti|Ex dipendente|Exempleado|退職済み|已离职
Zeitanalyse|Time breakdown|Répartition du temps|Ripartizione del tempo|Desglose del tiempo|時間内訳|时间分析
Personentage|Person-days|Jours-personnes|Giorni-persona|Días-persona|人日|人天
Anteil|Share|Part|Quota|Proporción|割合|占比
Lastfahrt|Loaded travel|Trajet chargé|A carico|Con carga|積載走行|载货行驶
Be- und Entladen|Loading & unloading|Manutention|Carico e scarico|Carga y descarga|積み降ろし|装卸
Leer unterwegs|Empty travel|Trajet à vide|A vuoto|En vacío|空車走行|空车行驶
An- und Rückweg|Approach & return|Approche et retour|Andata e ritorno|Ida y vuelta|迎車・復路|出发与返程
Maschinenwechsel|Machine change|Autre machine|Cambio macchina|Cambio de máquina|別の機械へ|换机器
Linienwechsel|Line change|Autre ligne|Cambio linea|Cambio de línea|別のラインへ|换线
Blockiert|Blocked|Bloqué|Bloccato|Bloqueado|通行待ち|受阻
Gesamt|Total|Total|Totale|Total|合計|总计
Dienstbeginn|Start of shift|Prise de poste|Inizio turno|Inicio de turno|始業|上班
Hier war Ware an Bord. Kürzere Wege sparen auch die Rückfahrt.|Goods on board. A shorter route saves time on the way back too.|Chariot chargé. Un trajet plus court fait aussi gagner du temps au retour.|Carrello carico. Un percorso breve fa risparmiare tempo anche al ritorno.|Con mercancía. Una ruta más corta también ahorra tiempo al volver.|荷物を積んでいます。道を短くすれば帰りも早くなります。|载货行驶。缩短路线也能节省返程时间。
Das Aufnehmen geht sofort. Die Zeit vergeht beim Sortieren am Packtisch.|Pickup is instant. Sorting at the packing table takes time.|La prise est immédiate. C’est le tri à l’emballage qui prend du temps.|Il ritiro è immediato. Si perde tempo a smistare al banco.|La recogida es inmediata. Lo que lleva tiempo es clasificar en la mesa.|積み込みは一瞬です。梱包台での仕分けに時間がかかります。|取货只需一瞬，时间花在包装台分拣上。
Leer zur ersten Abholung oder zurück zur selben Abholstelle.|Empty to the first pickup or back to the same pickup point.|À vide vers le premier chargement ou retour au même point.|A vuoto al primo ritiro o ritorno allo stesso punto.|En vacío a la primera recogida o de vuelta al mismo punto.|最初の集荷先へ、または同じ集荷先に空車で戻ります。|空车前往首个取货点或返回原取货点。
Die nächste Abholung lag an einer anderen Station derselben Linie.|The next pickup was at another station on this line.|Le prochain chargement était à un autre poste de cette ligne.|Il ritiro successivo era in un’altra stazione della stessa linea.|La siguiente recogida era en otro puesto de esta línea.|次の集荷は同じラインの別の工程でした。|下一次取货在同一条线的其他工位。
Die Leerfahrt zur neuen Linie zählt nur dort. Vergleichen Sie die Wege der Springer.|Only the new line gets the empty trip. Compare the routes of your floaters.|Le trajet à vide compte uniquement pour la nouvelle ligne. Comparez les trajets des renforts.|Il viaggio a vuoto conta solo per la nuova linea. Confronti i percorsi dei jolly.|El viaje en vacío solo cuenta para la nueva línea. Compare las rutas del personal de apoyo.|空車移動は移動先だけに計上。応援要員の経路を比べてください。|空驶只计入新生产线。请比较机动人员的路线。
Der Weg oder die Ablage war voll. Prüfen Sie die Strecke und den Platz am Ziel.|A route or buffer was full. Check the path and room at the destination.|Chemin ou tampon saturé. Vérifiez le trajet et la place à destination.|Percorso o scorta pieni. Verifichi il tragitto e lo spazio a destinazione.|Paso o depósito lleno. Revise la ruta y el espacio en destino.|通路か置き場が満杯です。経路と目的地の空きを確認してください。|道路或缓冲区已满。请检查路线和目的地的空间。
`)

registerDialogHelp(`
panel:cartReport|Vergleiche Lieferungen, Leerfahrten und Wartezeiten aller Transportkräfte.|Compare deliveries, empty trips and delays across the team.|Comparez les livraisons, trajets à vide et attentes de l’équipe.|Confronta consegne, viaggi a vuoto e attese della squadra.|Compara entregas, viajes en vacío y esperas del equipo.|全員の配送と空車走行、待機を比較します。|比较所有运输员的送货、空驶和等待时间。
stationCarts|Zeigt die Fahrer für diesen Weg. Wer gerade hier fährt, steht oben.|Shows drivers for this route, current drivers first.|Affiche les conducteurs de ce trajet, ceux en service ici en premier.|Mostra i conducenti di questo percorso, prima quelli in servizio qui.|Muestra primero a quienes conducen ahora por esta ruta.|この経路の担当者を走行中の人から表示します。|显示这条路线的司机，当前在此行驶的排在前面。
inspectCart|Öffnet den Wagen dieser Person für dieselbe Linie und denselben Zeitraum.|Open this person’s cart for the same line and period.|Ouvre le chariot de cet employé pour la même ligne et période.|Apre il carrello della persona per la stessa linea e lo stesso periodo.|Abre el carro de esta persona para la misma línea y periodo.|同じラインと期間でこの人の台車を開きます。|打开该人员同一生产线和时段的小车详情。
haulPath|Zeigt die Wege und die Zeit pro Strecke.|Show the routes and time per route.|Affiche les trajets et leur durée.|Mostra i percorsi e i tempi.|Muestra las rutas y su duración.|経路と所要時間を表示します。|显示各条路线与耗时。
`)
