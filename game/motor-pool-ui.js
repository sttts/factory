'use strict'

// Reuse the map views for a parked, empty vehicle in each model year.
function motorPicture(s,key,model) {
  return businessPicture(key+'-model-'+model.year,()=>{
    if(key==='lift') {
      ctx.translate(0,16)
      const parked={...s,lift:{progress:0,load:0,motor:model},sideDispatch:null,posts:[]}
      forklift(parked,{x:0,y:0,d:0,angle:Math.PI,reach:.28})
    } else if(key==='truck') freightTruck(0,0,234,model.year,{n:0},model)
    else {
      const t={from:1,to:0,type:1,motor:model,returning:true,offset:0}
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
  const a=shippingCapacity(s,key,q.old),b=shippingCapacity(s,key,q.next)
  if(!employee(s,7)||!employee(s,6)) return paragraph('Versand unbesetzt')
  if(!a&&!b) return paragraph('Keine laufende Fertigung für dieses Fahrzeug.')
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
