'use strict'

// A route stays identified by its two gates even as other vehicles return to the depot.
function routeKey(r) { return r.from+'-'+r.to }
function routeLabel(r) { return addresses[r.from].town+' → '+addresses[r.to].town }
function selectedRoute(s) {
  return s.network.routes.find(r=>r.from===fromSite&&r.to===toSite)
}

// A sawmill's finished boards can travel as raw material for a furniture factory.
function freightMaterial(s,from) {
  if(!from) return s.product
  const site=siteFor(plantAt(s,from))
  return site.product===9?10:site.material
}

// Preview and commit use the same swap when one end of the journey is already selected.
function fleetPair(field,id) {
  return field==='from'?[id,id===toSite?fromSite:toSite]:[id===fromSite?toSite:fromSite,id]
}
function scheduleSettings({auto=false,limit,interval=1,reserve=0,priority=false}) {
  return {auto,limit,interval,reserve,priority}
}
function selectService(s,win,from,to,offer={}) {
  if(!siteOwned(s,from)||!siteOwned(s,to)||from===to) return
  fromSite=from
  toSite=to
  const saved=selectedRoute(s)||offer
  shippingMaterial=saved.material??freightMaterial(s,from)
  vehicleIndex=1
  win.schedule=scheduleSettings({...saved,auto:true,limit:saved.type===0?6:saved.limit})
  delete win.routeField
}

function openFreight(route,subject) {
  if(route&&!subject) return openPanel('routeEdit',route)
  openPanel('fleet')
  const win=$('#win-fleet')
  if(!win) return
  win.shipment=subject
  refreshPanel(win)
  if(subject) win.querySelector('[data-shipment="'+subject+'"]')?.scrollIntoView({block:'nearest'})
}
function openSupply(id) {
  const next=nextSupply(state,id)
  const trip=next?.trip
  const route=trip||state.network.routes.find(r=>!r.to&&r.material===id)
  const target=trip?routeKey(trip):next?.source==='Güterzug'?'rail':next?'purchase':null
  openFreight(route,target)
}
function shipmentLink(s,id) {
  return nextSupply(s,id)||s.network.routes.some(r=>!r.to&&r.material===id)?button('Transport','supplyTrip:'+id):''
}

// Estimate the production gap against the first usable load, including the first wagon of a train.
function arrivalRisk(s,material,left) {
  const {cover,qty,needed}=stockForecast(s,material)
  if(needed<=qty) return ''
  const first=nextSupply(s,material)
  if(first&&first.left<left) return ''
  if(cover===null) return qty?'':'Wartet auf Lieferung'
  const gap=secondsLeft(cover)-secondsLeft(left)
  return gap<0?'<b class="freight-risk">Lieferlücke · '+clockText(-gap)+'</b>':'Zeitpuffer · '+clockText(gap)
}
function activeShipments(s,win) {
  const list=[]
  function load(key,route,cargo,timing,info,actions,trip) {
    const picked=win.shipment===key
    const text='<section class="shipment'+(picked?' picked':'')+'" data-shipment="'+key+'">'+
      (picked&&trip?tripFigure(s,trip)+(info?'<small>'+info+'</small>':''):
        '<b>'+cargo+'</b><small>'+route+'</small>'+row(timing,info))+actions+'</section>'
    if(picked) list.unshift(text)
    else list.push(text)
  }

  // Changes of supplier or freight tariff only affect the next order.
  const p=s.purchase
  if(p) {
    const source=vendors[p.vendor]??siteAt(s,p.source)?.name??'Nachbarwerk'
    const left=motionSeconds(p.arrives-s.time)
    const timing=left>0?'Lieferzeit · ≈ '+dealClock(left):'Anlieferung prüfen'
    const price=p.cost==null?'':' · '+unitMark(p.cost)
    load('purchase',source+' → Stammwerk',deliveryCargo(p)+price,timing,
      p.qty?arrivalRisk(s,p.product,left):'Zukauf',group(button('Zeigen','cargoSpot:purchase'),left>0?link('Lager','storage'):link('Belegschaft','crew')))
  }
  for(const [i,t] of s.network.trips.entries()) {
    const {left}=deliveryClock(t)
    const cargo=t.returning?'Leerfahrt':t.qty+' / '+tripLimit(t)+' × '+products[t.material].material
    const route=t.returning?routeLabel({from:t.to,to:t.from}):routeLabel(t)
    const price=t.fee==null?'':' · '+mark(t.fee)
    const risk=t.returning?'':t.to?worksLimit(s,plantAt(s,t.to)):arrivalRisk(s,t.material,left)
    load(routeKey(t),route+' · '+vehicles[t.type].name+price,cargo,t.queued?'Wartet auf freien Weg':'Lieferzeit · ≈ '+dealClock(left),risk,
      group(button(following===t?'Folge Fahrt':'Mitfahren','track:'+routeKey(t),false,'trip:'+i),
        button('Fahrplan','editRoute:'+routeKey(t))),t)
  }
  const train=s.rail?.train
  if(train) {
    const left=railRun+(train.unloaded+railDrop)*railCycle-train.elapsed
    const waiting=railPaused(s,train)||!railInbound(s)
    const cargo=railInbound(s)+' / '+train.cars*railLoad+' × '+products[train.product].material
    const price=train.cost==null?'':' · '+unitMark(train.cost)
    const timing=waiting?'':['≈ '+dealClock(left),arrivalRisk(s,train.product,left)].filter(Boolean).join(' · ')
    load('rail',(vendors[train.vendor]||'Lieferant')+' → Güterbahnhof'+price,cargo,railStage(s,train),timing,link('Gleisanschluss','rail'))
  }
  for(const cargo of s.freight||[]) {
    const shared=cargo.hauled!==undefined
    const wait=pickupWait(s,cargo)
    const sale=settlement(s,cargo,s.time+wait/secondsPerDay)
    const risk=sale.late?'−'+mark(sale.penalty):cargo.spot?'':dateAt(cargo.due)
    load('pickup-'+cargo.line,'Stammwerk → '+cargo.customer,cargo.qty+' × '+products[cargo.product].name,
      s.strike||s.incident?'Entladung unterbrochen':'Abholung · ≈ '+dealClock(wait),risk,
      group(button('Zeigen',shared?'cargoSpot:dispatch':'cargoSpot:pickup'),link('Aufträge','order')))
  }
  return list.length?'<div class="shipments">'+list.join('')+'</div>':''
}

function serviceLabel(r) {
  return ['','Monatlich','Alle zwei Monate','Vierteljährlich'][r.interval||1]
}
function serviceLinks(s) {
  // Offer viable local supply chains directly without creating a contract or reserving any goods.
  const offers=new Map()
  for(const p of allPlants(s)) {
    if(!p.owned) continue
    const route=groupSupply(s,p)
    if(!route||offers.has(routeKey(route))||s.network.routes.some(r=>routeKey(r)===routeKey(route))) continue
    offers.set(routeKey(route),button(routeLabel(route)+'<small>'+products[route.material].material+'</small>','supplyRoute:'+p.id,false,route.from))
  }
  return (offers.size?'<b>Liefermöglichkeiten</b>'+group(...offers.values()):'')
}

function freightTerms() {
  return {from:fromSite,to:toSite,material:shippingMaterial,type:vehicleIndex}
}
function fleetPanel(s,win={}) {
  const n=s.network
  const connections=group(toolView?'':button('Übersicht','freightMap'),link('Gleisanschluss','rail'),link('Hafen & Umwelt','water'),link('Versand','shipping'))
  const build=['dock','road','crane'].filter(type=>listedForConstruction(s,type)).map(type=>buildOption(s,type))
  const facilities=panelFold('freight-build','Bauen',group(...build))
  const loading=activeShipments(s,win)
  if(!allPlants(s).some(p=>p.owned)) return loading+
    paragraph('Der Kombi ist vollgetankt. Jetzt fehlt uns nur noch ein zweites Werk. Das Walzwerk im Westhafen liefert Weißblech für die Dosen.')+
    group(button(siteAt(s,1).name+' besuchen','visit:1',false,1),link('Alle Werke','region'))+connections+facilities

  const lines=[...n.routes,...n.fleet.pending].map(r=>{
    const once=n.fleet.pending.includes(r)
    const trip=n.trips.find(t=>routeKey(t)===routeKey(r))
    const status=trip?vehicleInfo(s,trip.vehicle).name+' · '+tr(trip.returning?'Leerfahrt':'Unterwegs'):
      r.missed?tr(missedTrips[r.missed]):once?tr('Wartet auf Fahrzeug'):dateAt(r.next??s.month+1)
    const line=sampleImage(r.material,true)+'<span><b>'+routeLabel(r)+'</b><small>'+products[r.material].material+' · '+
      tr(once?'Einmal':serviceLabel(r))+(once||!trip&&!r.missed?'':' · '+dateAt(r.next??s.month+1))+'</small><small class="'+(r.missed?'freight-risk':'')+'">'+status+'</small></span>'+
      '<b>'+routeCapacity(s,r)+'×</b>'
    if(once) return '<div>'+line+button('Abbrechen','cancelPickup:'+routeKey(r))+'</div>'
    return button(line+'›','editRoute:'+routeKey(r),false,r.from)
  })
  return row('Automatische Wahl',availableCount(s))+'<div class="fleet-list route-list">'+lines.join('')+'</div>'+
    row(n.mileage+' '+tr('Lieferungen angekommen'),button('+ '+tr('Strecke'),'newRoute'))+
    loading+'<div class="route-links">'+serviceLinks(s)+'</div>'+group(link('Alle Werke','region'))+connections+facilities
}

// One editor owns the unsubmitted pair of gates. Opening equipment does not replace the list.
function routeEditor(s,win={}) {
  if(!win.schedule||!siteOwned(s,fromSite)||!siteOwned(s,toSite)) return paragraph('Werk nicht erreichbar')
  const rules=win.schedule,route=selectedRoute(s)
  const draft={...rules,...freightTerms()}
  const stock=depot(s,fromSite).stock
  const ownedSites=[0,...allPlants(s).filter(p=>p.owned).map(p=>p.id)]
  const main=freightMaterial(s,fromSite)
  const demand=toSite?siteAt(s,toSite).material:s.product
  const {qty,type,fee,issue,car}=shipmentQuote(s,draft)
  const factory=id=>businessPicture('route-'+id,()=>{
    ctx.translate(22,-6)
    ctx.scale(.68,.68)
    worksBuilding(siteAt(s,id),1,0)
  })
  const tile=(key,label,art,text,count)=>'<div><b>'+label+'</b>'+button(art+'<b>'+text+' ▾</b>','routeField:'+key)+
    '<small>'+count+'</small></div>'
  const diagram='<div class="fleet-flow route-head">'+
    tile('from','Abfahrt',factory(fromSite),addresses[fromSite].town,freeStock(s,fromSite,shippingMaterial)+' '+tr('auf Lager'))+'→'+
    tile('goods','Material',sampleImage(shippingMaterial,true),products[shippingMaterial].material,qty+' '+tr('Stück'))+'→'+
    tile('to','Ziel',factory(toSite),addresses[toSite].town,depotSpace(s,toSite)+' '+tr('Frei'))+'</div>'
  const field=win.routeField
  const chooser=!field?'':field==='goods'?group(...stock.map((n,m)=>n||m===shippingMaterial||m===main||m===demand?
    button(products[m].material+' · '+freeStock(s,fromSite,m),'goods:'+m,m===shippingMaterial):'')):
    group(...ownedSites.map(id=>button(addresses[id].town,field+':'+id,id===(field==='from'?fromSite:toSite),id)))
  const max=fleetLimit(s)
  const limits=serviceLimits.map(n=>button(n,'loadLimit:'+n,n===rules.limit))
  const schedule='<b>Ladegrenze</b>'+group(button('Fahrzeuglimit · '+max,'loadLimit:auto',rules.limit===undefined),...limits)+
    '<b>Mindestbestand · Abfahrt</b>'+choices(serviceReserves,rules.reserve,'keepStock')+
    group(button('Normal','freightPriority:0',!rules.priority),button('Vorrang','freightPriority:1',rules.priority))
  const price=fee==null?'':mark(fee)+' '+tr('je Fahrt')
  const eta=car?dealClock(deliveryClock({...draft,type,motor:type?car.model:undefined,vintage:type?undefined:car.model.year,
    leg:0,offset:0,wait:loadingSeconds}).duration):''
  const ticket='<section class="fleet-head">'+(car?motorPicture(s,type?'fleet':'estate',car.model):toolMark('fleet'))+
    '<div><b>'+ (issue?missedTrips[issue]:vehicles[type].name+' · '+price+' · ≈ '+eta)+'</b><br>'+tr('Automatische Wahl')+'</div></section>'
  const once=!rules.interval
  const intervals=[0,...serviceIntervals]
  const intervalsMenu=row('Fahrplan',button(tr(once?'Einmal':serviceLabel(rules))+' ▾','routeField:interval'))+
    (field==='interval'?group(...intervals.map(i=>button(i?serviceLabel({interval:i}):'Einmal','interval:'+i,i===rules.interval))):'')
  const summary=[rules.limit&&tr('Ladegrenze')+' '+rules.limit,rules.reserve&&tr('Mindestbestand')+' '+rules.reserve,
    rules.priority&&tr('Vorrang')].filter(Boolean).join(' · ')
  const pending=s.network.fleet.pending.some(p=>routeKey(p)===routeKey(draft))
  const action=once?button(issue==='vehicle'?'Einzelfahrt anfordern':'Jetzt losschicken','drive',pending||!!issue&&issue!=='vehicle'):
    route?button('Fahrplan ändern','saveRoute'):button('Linie einrichten','shuttle')
  return diagram+(field==='interval'?'':chooser)+intervalsMenu+panelFold('service',tr('Regeln')+(summary?' · '+summary:''),schedule)+ticket+
    group(action,...(route?[button('Linie beenden','endRoute:'+routeKey(route))]:[]))+
    panelFold('route-map','Übersicht',group(button('Abfahrt','locate:'+fromSite),button('Ziel','locate:'+toSite),button('Übersicht','wide')))
}

function fleetAction(s,command,arg,win) {
  if(garageAction(s,win,command,arg)) return true
  const i=+arg
  switch(command) {
    case 'supplyTrip':
      if(arg==='purchase') openFreight(null,'purchase')
      else openSupply(i)
      break
    case 'cargoSpot': {
      const point=arg==='pickup'?sideGate:arg==='dispatch'?shippingBay(s):receivingBay(s.purchase?.dock,s)
      focusLocation(win,...iso(...point),1.6)
      break
    }
    case 'freightMap': openTool('fleet');break
    case 'newRoute': {
      const owned=[...allPlants(s).filter(p=>p.owned).map(p=>p.id),0]
      const pairs=owned.flatMap(from=>[0,...owned.slice(0,-1)].filter(to=>to!==from).map(to=>({from,to})))
      const route=pairs.find(r=>!s.network.routes.some(t=>routeKey(t)===routeKey(r)))||pairs[0]
      if(route) openPanel('routeEdit',route)
      break
    }
    case 'editRoute': {
      const route=[...s.network.routes,...s.network.trips].find(r=>routeKey(r)===arg)
      if(route) openPanel('routeEdit',route)
      break
    }
    case 'cancelPickup':
      s.network.fleet.pending=s.network.fleet.pending.filter(r=>routeKey(r)!==arg)
      break
    case 'routeField': win.routeField=win.routeField===arg?null:arg;break
    case 'from':case 'to': selectService(s,win,...fleetPair(command,i));break
    case 'goods': shippingMaterial=i;delete win.routeField;break
    case 'interval': win.schedule.interval=i;delete win.routeField;break
    case 'keepStock': win.schedule.reserve=i;break
    case 'loadLimit': win.schedule.limit=arg==='auto'?undefined:i;break
    case 'freightPriority': win.schedule.priority=!!i;break
    case 'drive':
      if(!requestPickup(s,{...win.schedule,...freightTerms(),interval:1})) act(win,'close')
      break
    case 'endRoute':
      if(selectedRoute(s)&&routeKey(selectedRoute(s))===arg) {
        toggleRoute(s,fromSite,toSite,shippingMaterial,1)
        act(win,'close')
      }
      break
    case 'shuttle':case 'saveRoute':
      if(!!selectedRoute(s)===(command==='saveRoute')&&setService(s,{...win.schedule,...freightTerms()})) act(win,'close')
      break
    case 'track': {
      const trip=s.network.trips.find(t=>routeKey(t)===arg)
      if(trip===following) {following=null;break}
      if(trip) {
        const {x,y}=tripPose(trip),[u,v]=iso(x,y)
        focusLocation(win,u,v-80,1.15)
        following=trip
      }
      break
    }
    default: return false
  }
  return true
}
