'use strict'

// Reuse the map views for a parked, empty vehicle in each model year.
function motorPicture(s,key,model) {
  return businessPicture(key+'-model-'+model.year+'-'+model.size,()=>{
    if(key==='lift') {
      ctx.translate(0,13)
      ctx.scale(.9,.9)
      const parked={...s,lift:{progress:0,load:0,motor:model},sideDispatch:null,posts:[]}
      forklift(parked,{x:0,y:0,d:0,angle:Math.PI,reach:.28})
    } else if(key==='truck') freightTruck(0,0,280,model.year,{n:0},model)
    else {
      const t={from:1,to:0,returning:true,offset:0,...(key==='estate'?{type:0,vintage:model.year}:{type:1,motor:model})}
      const pose={vx:1,vy:0}
      worksTruck(t,pose,freightFrame(t,pose))
    }
  })
}

function motorEffect(s,key,q,draft) {
  if(draft) {
    const a=fleetEstimate(s,draft,q.old),b=fleetEstimate(s,draft,q.next)
    const name=products[draft.material].material
    if(!a.units) return paragraph(depotSpace(s,draft.to)?'Keine freie Ware':'Ziellager voll')
    return (draft.limit<motorLoad(key,q.next)?paragraph('Ladegrenze · '+draft.limit):'')+
      row(a.units+' × '+name,a.trips+' → '+b.trips+' Fahrten')+
      paragraph(b.fee<a.fee?'Ersparnis · '+mark(a.fee-b.fee):'Gleiche Fahrtkosten bei dieser Ladung.')
  }
  const {before:a,after:b,issue}=shippingEstimate(s,key,q)
  if(issue) return paragraph(issue)
  return row('Versand / Monat',a+' → ≈ '+b+' Stück')+
    paragraph(b>a?'Schätzung bei voller Beladung.':'Bei diesem Tempo bringt mehr Platz keinen höheren Durchsatz.')
}

function motorOffer(s,win,key,draft) {
  const spec=motorTypes[key],old=ownedMotor(s,key)
  const size=Math.max(old.size,win.motorSize??Math.min(old.size+1,spec.loads.length-1))
  const q=motorQuote(s,key,size)
  const figure=(label,model)=>'<div><b>'+label+' '+model.year+'</b>'+motorPicture(s,key,model)+
    '<span>'+motorLoad(key,model)+' Stück je Fahrt</span></div>'
  const speed=Math.round(100*(1-motorTime(q.next)/motorTime(old)))
  const choices=spec.loads.map((n,i)=>'<button data-action="motorSize:'+key+'/'+i+'" aria-pressed="'+(i===size)+'"'+
    (i<old.size?' disabled':'')+'>'+n+' Stück</button>').join('')
  const status=!q.cost?'Bereits im Einsatz':!q.available?'Geld fehlt':'Kaufen'
  return '<section class="motor-offer"><div class="motor-compare">'+figure('Im Einsatz',old)+'<strong>➜</strong>'+
    figure('Modell',q.next)+'</div><div class="motor-terms">'+
    row('Ladung je Fahrt',speed?speed+' % kürzere Fahrzeit':'Gleiche Fahrzeit')+
    '<div class="motor-sizes">'+choices+'</div>'+motorEffect(s,key,q,draft)+
    row('Preis · '+mark(q.price),'Inzahlungnahme · −'+mark(q.credit))+
    button(status+(q.cost?' · '+mark(q.cost):''),'motorBuy:'+q.token,!q.available)+'</div></section>'
}

function motorPanel(s,win,key,draft) {
  const model=ownedMotor(s,key),active=win?.motorOpen===key
  const load=key==='lift'?liftCargo(s)+' / '+liftLimit(s):'max. '+motorLoad(key,model)
  return '<section class="motor-panel"><button data-action="motorOpen:'+key+'" aria-expanded="'+active+'">'+
    '<span aria-hidden="true">'+(active?'▼':'▶')+'</span>'+motorPicture(s,key,model)+
    '<span>'+motorTypes[key].name+' · Ausbau</span><b>'+load+'</b></button>'+
    (active?motorOffer(s,win,key,draft):'')+'</section>'
}

function shippingTeam(s,win) {
  const post=win?.shippingPost??(win?.motorOpen==='truck'?6:7)
  const tiles=[6,7].map(p=>{
    const w=employee(s,p)
    return '<button data-action="motorPerson:'+p+'/'+(w?.serial??'')+'" aria-pressed="'+(post===p)+'">'+
      '<strong>'+(p===6?'Versand':'Stapler')+'</strong>'+crewPortrait(w)+
      '<span>'+(w?properName(w.name.split(' ')[0]):'Unbesetzt')+'</span></button>'
  })
  const w=employee(s,post)
  return '<nav class="station-team shipping-team">'+tiles.join('')+'</nav>'+
    (w?'<div class="station-person"><b>'+properName(w.name)+'</b>'+staffStars(w)+'</div>':stationStaff(s,post,duties[post]))
}

// Bind a purchase to the displayed quote and a portrait to the person actually on duty.
function motorCommand(s,win,command,arg) {
  const [key,value]=arg.split('/')
  if(command==='motorPerson') {
    const w=employee(s,+key)
    if(String(w?.serial??'')!==value) return true
    win.shippingPost=+key
    followStationPerson(s,win,w)
  } else if(command==='motorOpen') {
    win.motorOpen=win.motorOpen===key?null:key
    delete win.motorSize
  } else if(key===win.motorOpen) {
    if(command==='motorSize'&&motorQuote(s,key,+value)) win.motorSize=+value
    if(command==='motorBuy'&&buyMotor(s,arg)) win.motorSize=+value
  }
  return true
}

// The two customer vehicles and the shared interplant vehicles use the same list and detail data.
function vehicleInfo(s,id) {
  const car=transferCar(s,id),lift=id==='lift'
  if(!car&&!lift&&id!=='truck') return
  const trip=car&&carTrip(s,id)
  const key=car?car.type?'fleet':'estate':id
  const spec=motorTypes[key]
  const away=!car&&!lift&&!shippingTruckReturned(s)
  const model=car?trip?.motor||car.model:lift?liftModel(s):away?s.shipment?.motor||foundingMotor:ownedMotor(s,key)
  const cargo=car||lift?null:truckCargo(s,shippingPosition(s).departure)
  const qty=car?trip&&!trip.returning?trip.qty:0:lift?liftCargo(s):away?s.shipment?.n||0:cargo.n
  const capacity=car?trip?tripLimit(trip):roadCapacity(car):motorLoad(key,model)
  const status=trip?trip.queued?'Wartet auf freien Weg':trip.returning?'Leerfahrt':routeLabel(trip):
    car?'Frei':lift?s.lift.blocked?'Wartet auf freien Weg':qty?'Zur Laderampe':s.lift.progress?'Leerfahrt':'Bereit':
    away?'Unterwegs':qty?'Wird beladen':'Bereit'
  const name=(spec?.name||vehicles[0].name)+(car?' '+id:'')
  const days=s.network.fleet.days||[]
  const used=days.filter(d=>d.includes(lift?-1:car?id:0,1)).length
  const usage=days.length?Math.round(100*used/days.length)+' %':'–'
  return {key,id,car,trip,model,name,status,qty,capacity,usage,art:motorPicture(s,key,model)}
}
function vehicleLine(s,id) {
  const v=vehicleInfo(s,id)
  return button(v.art+'<span><b>'+v.name+'</b><small>'+v.status+'</small></span><span>'+v.qty+' / '+v.capacity+
    meter(100*v.qty/v.capacity)+'</span><span>'+v.usage+'</span>›','inspectMotor:'+id)
}
function availableCount(s) {
  const cars=s.network.fleet.cars
  return (cars.length-s.network.trips.length)+' / '+cars.length+' · '+tr('Frei')
}
function garagePanel(s) {
  const f=s.network.fleet
  const list=['lift','truck',...f.cars.map(c=>c.id)]
  return '<div class="fleet-list"><div><b>Fahrzeug</b><b>Ladung</b><b>'+ (f.days?.length||0)+' '+tr('Tage')+'</b></div>'+
    list.map(id=>vehicleLine(s,id)).join('')+'</div>'+row(availableCount(s),link('Fahrzeug kaufen','vehicleShop'))
}
function dispatchPicture(s,key) {
  return businessPicture('dispatch-'+key,()=>{
    if(key==='dock') {
      ctx.translate(0,20)
      ctx.scale(1.45,1.45)
      loadingBay({x:0,y:0,rot:0,age:s.month},true)
    } else {
      const [x,y]=iso(palletStand.x,palletStand.y-.52)
      ctx.translate(25,27)
      ctx.scale(2,2)
      ctx.translate(-x,-y)
      loadingCart(s,liftPosition(s),1.16)
    }
  })
}
function vehicleFlow(s,v) {
  if(v.car) {
    if(!v.trip) return row('Automatische Wahl',v.status)
    const t=v.trip
    return tripFigure(s,t)+group(button(following===t?'Folge Fahrt':'Mitfahren','track:'+routeKey(t)),
      button('Fahrplan','editRoute:'+routeKey(t)))
  }
  const lift=v.key==='lift'
  const box=(label,art,command)=>button(art+'<b>'+label+'</b>',command)
  const origin=lift?box('Rollenbahn',dispatchPicture(s,'roller'),'panel:shipping'):box('Laderampe',dispatchPicture(s,'dock'),'panel:shipping')
  const target=lift?box('Laderampe',dispatchPicture(s,'dock'),'panel:shipping'):box('Auftragsbuch',toolMark('cargo'),'panel:order')
  let items=''
  if(lift&&v.qty) {
    const lot=liftCargoLot(s)
    if(lot) items=row('Aktuelle Palette',v.qty+' × '+products[lot.product].name)
  } else if(!lift&&v.qty) {
    const card=document.createElement('div')
    updateTruckCard(card,truckCargo(s,truckAge(s)))
    items='<div class="order-truck">'+card.innerHTML+'</div>'
  }
  return '<div class="fleet-flow">'+origin+'→<div>'+v.art+'<b>'+v.name+'</b></div>→'+target+'</div>'+items
}
function vehiclePanel(s,win={vehicle:'lift',vehicleTab:0}) {
  const v=vehicleInfo(s,win.vehicle)
  if(!v) return paragraph('Fahrzeug verkauft')
  const w=!v.car&&employee(s,v.key==='lift'?7:6)
  const tabs=['Betrieb','Ausbau']
  if(!v.car) tabs.push('Personal')
  const nav='<nav class="station-tabs">'+tabs.map((label,i)=>'<button data-action="vehicleTab:'+i+'" aria-pressed="'+
    (win.vehicleTab===i)+'">'+label+'</button>').join('')+'</nav>'
  const header='<section class="fleet-head">'+v.art+'<div><b>'+v.name+' · '+v.model.year+'</b><br>'+
    (v.car?'Werksverkehr':w?properName(w.name):'Unbesetzt')+'</div></section>'+
    '<div class="fleet-state">'+row(v.status,v.qty+' / '+v.capacity+' '+tr('Stück'))+meter(100*v.qty/v.capacity)+'</div>'
  if(win.vehicleTab===2) return header+nav+shippingTeam(s,win)
  if(win.vehicleTab===1) return header+nav+(v.car?vehicleShop(s,win,v.car):motorOffer(s,win,v.key))
  return header+nav+vehicleFlow(s,v)
}

// A sale or exchange refers to the displayed car. Do not silently substitute another free one.
function vehicleShop(s,win={},old) {
  const choice=win.motorSize??(old?old.type?Math.min(3,old.model.size+2):0:1)
  const type=+!!choice,size=Math.max(0,choice-1)
  const q=fleetOffer(s,old?.id||0,type,size)
  const tabs=[vehicles[0].name,...motorTypes.fleet.loads.map(n=>n+' '+tr('Stück'))]
  const nav='<nav class="motor-sizes">'+tabs.map((label,i)=>button(label,'fleetClass:'+i,i===choice||
    !!old&&(old.type?i<=old.model.size:i>0))).join('')+'</nav>'
  const capacity=roadCapacity({type,model:q.model})
  const name=type?motorTypes.fleet.name:vehicles[0].name
  const busy=old&&carTrip(s,old.id)
  const speed=old?Math.round(100*(1-motorTime(q.model)/motorTime(old.model))):0
  const waiting=[...s.network.fleet.pending,...s.network.routes.filter(r=>r.waiting!==undefined)].find(r=>{
    const quote=shipmentQuote(s,r)
    return quote.issue==='vehicle'&&(!fleetLimit(s)||quote.qty<=capacity)
  })
  let info=nav+'<section class="fleet-head">'+motorPicture(s,type?'fleet':'estate',q.model)+
    '<div><b>'+name+' · '+q.model.year+'</b><br>'+capacity+' '+tr('Stück')+' · '+mark(tripPrice(s,type))+' '+tr('je Fahrt')+'</div></section>'+
    paragraph(busy?'Unterwegs':waiting?routeLabel(waiting):'Keine wartende Fahrt')
  if(old) {
    const editor=$('#win-routeEdit')
    if(type&&editor?.schedule) info+=motorEffect(s,'fleet',{old:old.model,next:q.model},{...editor.schedule,...freightTerms()})
    if(speed) info+=row('Fahrzeit','−'+speed+' %')
    info+=row('Inzahlungnahme',mark(q.credit))
  }
  const label=busy?'Unterwegs':!q.cost?'Bereits im Einsatz':!q.available?'Geld fehlt':'Kaufen'
  info+=row('Kasse',mark(s.money))+row('Kaufpreis',mark(q.price))+row('Kasse nach Kauf',mark(s.money-q.cost))+
    group(button(label+' · '+mark(q.cost),'fleetBuy:'+q.token,!q.available))
  if(!old||busy) return info
  const sale=fleetOffer(s,old.id,old.type,old.model.size,true)
  const price=' · '+mark(sale.credit)
  return info+(win.sale===sale.token?group(button('Verkauf bestätigen'+price,'fleetSell:'+sale.token),button('Abbrechen','fleetCancel')):
    group(button('Verkaufen'+price,'fleetSale:'+sale.token)))
}
function garageAction(s,win,command,arg) {
  switch(command) {
    case 'inspectMotor': openPanel('vehicle',Number(arg)||arg);break
    case 'vehicleTab': win.vehicleTab=+arg;delete win.sale;break
    case 'fleetClass': win.motorSize=+arg;delete win.sale;break
    case 'fleetSale': win.sale=arg;break
    case 'fleetCancel': delete win.sale;break
    case 'fleetBuy':case 'fleetSell':
      if(command==='fleetSell'&&win.sale!==arg) break
      if(tradeVehicle(s,arg)) {
        delete win.sale
        if(command==='fleetSell'||win.dataset.kind==='vehicleShop') act(win,'close')
        else win.vehicleTab=0
      }
      break
    default: return false
  }
  return true
}
