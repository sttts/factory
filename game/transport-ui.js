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
  const {material=freightMaterial(s,from),type=vehicleIndex}=saved
  shippingMaterial=material
  vehicleIndex=type
  win.schedule=scheduleSettings(saved)
}

// Frame both gates when choosing a connection. Map inspection afterwards stays under player control.
function frameService(win) {
  const [u,v]=iso(...addresses[fromSite].gate),[x,y]=iso(...addresses[toSite].gate)
  focusLocation(win,(u+x)/2,(v+y)/2-72,.89,Math.abs(u-x)+360,Math.abs(v-y)+270)
}
function openFreight(route,subject) {
  // Keep the source on the desk for the return from a problem, supplier or group report.
  if(toolView||$('#win-fleet')) openPanel('fleet')
  else openTool('fleet')
  const win=$('#win-fleet')
  if(!win) return
  if(route) selectService(state,win,route.from,route.to,route)
  win.shipment=subject
  refreshPanel(win)
  if(route) frameService(win)
  if(route&&!subject) win.querySelector('.route-head')?.scrollIntoView({block:'start'})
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
  const lines=s.network.routes.map(r=>{
    const missed=r.missed?'<small class="freight-risk">⚠ '+missedTrips[r.missed]+'</small>':''
    const label=routeLabel(r)+'<small>'+products[r.material].material+' · '+dateAt(r.next??s.month+1)+'</small>'
    return button(label+missed,'editRoute:'+routeKey(r),false,r.from)
  })

  // Offer viable local supply chains directly without creating a contract or reserving any goods.
  const offers=new Map()
  for(const p of allPlants(s)) {
    if(!p.owned) continue
    const route=groupSupply(s,p)
    if(!route||offers.has(routeKey(route))||s.network.routes.some(r=>routeKey(r)===routeKey(route))) continue
    offers.set(routeKey(route),button(routeLabel(route)+'<small>'+products[route.material].material+'</small>','supplyRoute:'+p.id,false,route.from))
  }
  return (lines.length?'<b>Fahrplan</b>'+group(...lines):'')+
    (offers.size?'<b>Liefermöglichkeiten</b>'+group(...offers.values()):'')
}

function freightTerms() {
  return {from:fromSite,to:toSite,material:shippingMaterial,type:vehicleIndex}
}
function fleetPanel(s,win={}) {
  const n=s.network
  const ownedSites=[0,...allPlants(s).filter(p=>p.owned).map(p=>p.id)]
  const loading=activeShipments(s,win)
  const connections=group(link('Gleisanschluss','rail'),link('Hafen & Umwelt','water'),link('Versand','shipping'))
  const build=['dock','road','crane'].filter(type=>listedForConstruction(s,type)).map(type=>buildOption(s,type))
  const facilities=panelFold('freight-build','Bauen',group(...build))
  if(ownedSites.length===1) return loading+'<div class="maphead">'+toolMark('fleet')+'<b>Fahrbereitschaft</b></div>'+
    paragraph('Der Kombi ist vollgetankt. Jetzt fehlt uns nur noch ein zweites Werk. Das Walzwerk im Westhafen liefert Weißblech für die Dosen.')+
    group(button(siteAt(s,1).name+' besuchen','visit:1',false,1),link('Alle Werke','region'))+connections+facilities

  if(!siteOwned(s,fromSite)||!siteOwned(s,toSite)) selectService(s,win,ownedSites[1],0)
  else if(!win.schedule) selectService(s,win,fromSite,toSite,freightTerms())
  const route=selectedRoute(s)
  const rules=win.schedule
  const draft={...rules,...freightTerms()}
  const stock=depot(s,fromSite).stock
  const chooser=(field,current)=>group(...ownedSites.map(i=>button(addresses[i].town,field+':'+i,i===current,i)))
  const main=freightMaterial(s,fromSite)
  const demand=toSite?siteAt(s,toSite).material:s.product
  const goods=stock.map((qty,m)=>qty||m===shippingMaterial||m===main||m===demand?
    button(products[m].material+' · '+freeStock(s,fromSite,m),'goods:'+m,m===shippingMaterial):'')
  const {qty,type,fee,issue}=shipmentQuote(s,draft)
  const price=fee==null?'':mark(fee)+' je Fahrt'
  const eta=type==null?'':dealClock(deliveryClock({...draft,type,motor:type===1?ownedMotor(s,'fleet'):undefined,leg:0,offset:0,wait:loadingSeconds}).duration)
  const load=qty?qty+' × '+products[shippingMaterial].material:missedTrips[issue]
  const vehicle=vehicles.map((v,i)=>button(v.name+' · max. '+routeCapacity(s,{type:i}),'vehicle:'+i,!rules.auto&&i===vehicleIndex))
  const active=route&&{...route,...scheduleSettings(route)}
  const changed=active&&Object.keys(draft).some(k=>draft[k]!==active[k])

  // A fixed limit equal to today's full load must stay distinguishable after a truck replacement.
  const max=routeCapacity(s,{type:1})
  const limits=serviceLimits.filter(n=>n<=max).map(n=>button(n,'loadLimit:'+n,n===rules.limit))
  const schedule=group(...serviceIntervals.map(n=>button(serviceLabel({interval:n}),'interval:'+n,n===rules.interval)))+
    (vehicleIndex?'<b>Ladegrenze</b>'+group(button('Fahrzeuglimit · '+max,'loadLimit:auto',rules.limit===undefined),...limits):'')+
    '<b>Mindestbestand · Abfahrt</b>'+choices(serviceReserves,rules.reserve,'keepStock')+
    group(button('Normal','freightPriority:0',!rules.priority),button('Vorrang','freightPriority:1',rules.priority))
  const action=route?'Linie beenden':issue?'Linie einrichten':'Jetzt starten · '+serviceLabel(draft)

  // Both dispatch options share the selected cargo, load limits and quoted trip.
  const ticket='<section class="desk-focus">'+row(load,price)+(qty?row(vehicles[type].name,'≈ '+eta):'')+
    (issue&&qty?row('Abfahrt',issue==='busy'?'Unterwegs':missedTrips[issue]):'')+
    '<div class="dispatch-options">'+row('Einzelfahrt',button('Jetzt losschicken','drive',!!issue))+
    row('Regelmäßige Linie',button(action,'shuttle'))+'</div>'+
    (route?row('Nächste Fahrt',serviceLabel(route)+' · '+dateAt(route.next??s.month+1)):'')+
    (changed?group(button('Fahrplan ändern','saveRoute')):'')+'</section>'
  return loading+'<div class="maphead route-head">'+toolMark('fleet')+'<div><b>'+siteAt(s,fromSite).name+' → '+siteAt(s,toSite).name+'</b><br>'+n.mileage+' Lieferungen angekommen</div></div>'+
    '<div class="route-pair"><div><b>Abfahrt</b>'+chooser('from',fromSite)+'</div><div><b>Ziel</b>'+chooser('to',toSite)+'</div></div>'+
    '<b>Freier Bestand</b>'+group(...goods)+
    '<b>Fahrzeug wählen</b>'+group(...vehicle,button('Automatische Wahl','vehicle:auto',rules.auto))+
    (vehicleIndex?motorPanel(s,win,'fleet',draft):'')+
    panelFold('service','Fahrplan · '+serviceLabel(draft)+' · '+(rules.priority?'Vorrang':'Normal'),schedule)+ticket+
    group(button('Abfahrt','locate:'+fromSite),button('Ziel','locate:'+toSite),button('Übersicht','wide'),link('Alle Werke','region'))+
    '<div class="route-links">'+serviceLinks(s)+'</div>'+connections+facilities
}

function fleetAction(s,command,arg,win) {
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
    case 'editRoute': {
      const route=[...s.network.routes,...s.network.trips].find(r=>routeKey(r)===arg)
      if(!route) break
      if(win.id!=='win-fleet') openFreight(route,arg)
      else {
        selectService(s,win,route.from,route.to,route)
        win.shipment=arg
        frameService(win)
        refreshPanel(win)
        win.querySelector('.route-head').scrollIntoView({block:'start'})
      }
      break
    }
    case 'from':case 'to':
      selectService(s,win,...fleetPair(command,i))
      frameService(win)
      break
    case 'goods': shippingMaterial=i;break
    case 'vehicle':
      win.schedule.auto=arg==='auto'
      vehicleIndex=win.schedule.auto?1:i
      break
    case 'interval': win.schedule.interval=i;break
    case 'keepStock': win.schedule.reserve=i;break
    case 'loadLimit': win.schedule.limit=arg==='auto'?undefined:i;break
    case 'freightPriority': win.schedule.priority=!!i;break
    case 'drive':
      if(!sendShipment(s,{...win.schedule,...freightTerms()})) {
        const route=selectedRoute(s)
        frameService(win)
        if(route&&route.material===shippingMaterial) delete route.missed
        win.shipment=routeKey(freightTerms())
        win.querySelector('.content').scrollTop=0
      }
      break
    case 'shuttle': toggleRoute(s,fromSite,toSite,shippingMaterial,vehicleIndex,win.schedule);break
    case 'saveRoute':
      if(selectedRoute(s)) setService(s,{...win.schedule,...freightTerms()})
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
