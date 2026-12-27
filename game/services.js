'use strict'

// The municipal connection covers the first two presses. Peaks are bought from the grid.
function gridLoad(o) {
  if(o.removed||o.stopped) return 0
  if(!o.type||o.type==='press') return 30
  if(departments[o.type]) return 20
  return ({well:5,treatment:15,filter:5,fan:5,crane:10,conveyor:5})[o.type]||0
}
const connectionKW=100
function gridBalance(s) {
  const capacity=connectionKW*(1+availableUnits(s,'transformer'))
  const demand=[...s.presses,...s.objects].reduce((n,o)=>n+gridLoad(o),0)
  return {capacity,demand,peak:Math.ceil(Math.max(0,demand-capacity)/10)*2}
}

// Show actual fallback and untreated volumes even if a plant was added partway through the month.
const serviceUpgrade={power:'transformer',water:'well',drain:'treatment',exhaust:'filter'}
function serviceBalance(s,mode) {
  const type=serviceUpgrade[mode]
  const energy=costOfEnergy(s)
  const after=costOfEnergy({...s,objects:s.objects.concat({type})})
  if(mode==='power') {
    const {capacity,demand,peak}=gridBalance(s)
    return {type,demand,capacity,reserve:Math.max(0,capacity-demand),shortfall:Math.max(0,demand-capacity),
      cost:energy,peak,energy,after}
  }
  const m=s.water.current
  const demand=type==='filter'?m.smoke:m.volume
  const used=m[waterMeter[type]]
  const fees=waterFees(m,year(s))
  const charge=label=>Math.round(fees[label]*100)
  const cost=mode==='water'?charge('Leitungswasser')+charge('Grundwasser'):
    charge(mode==='drain'?'Abwasser':'Schornsteinabgabe')
  return {type,demand,capacity:monthlyCapacity[type]*availableUnits(s,type),reserve:waterReserve(s,type),
    used,shortfall:demand-used,cost:cost/100,energy,after}
}

const serviceLayers={power:'Strom',water:'Frischwasser',drain:'Abwasser',flow:'Materialfluss'}
function sourceLayer(type) {
  return ({well:'water',treatment:'drain',transformer:'power',gen:'power',conveyor:'flow',crane:'flow',buffer:'flow',dock:'flow',path:'flow',
    duct:'exhaust',fan:'exhaust',stack:'exhaust',filter:'exhaust'})[type]
}
function serviceSummary(s,layer) {
  if(layer==='exhaust') {
    const {fans,leaks}=s.design?draftExhaust(s):liveExhaust(s)
    return tr('Angeschlossene Absaugungen')+' '+fans.length+' · '+tr('Ohne Abzug')+' '+leaks.length+' · '+
      tr('Rauch gefiltert')+' '+s.water.current.filtered+' / '+availableUnits(s,'filter')*monthlyCapacity.filter
  }
  if(serviceUpgrade[layer]) {
    const b=serviceBalance(s,layer),power=layer==='power'
    const unit=n=>numberFormat.format(n)+(power?' kW':' m³')
    return tr(power?'Netzanschluss':serviceLayers[layer])+' '+numberFormat.format(b.demand)+' / '+unit(b.capacity)+' · '+
      tr(b.shortfall?shortageLabel[layer]:'Reserve')+' '+unit(b.shortfall||b.reserve)+' · '+tr(unitMark(b.cost))
  }
  return layer==='flow'?tr('Engpass')+' · '+tr(stages[paceSetter(s)].name):''
}

const shortageLabel={power:'Über Netzanschluss',water:'Leitungswasser',drain:'Ungeklärt',exhaust:'Ungefiltert'}
function utilityAdvice(s,mode) {
  const {type,demand,capacity,reserve,shortfall,used,cost,peak,energy,after}=serviceBalance(s,mode)
  const [name,price,,benefit]=devices[type],power=mode==='power',water=mode==='water'
  const volume=n=>numberFormat.format(n)+(power?' kW':mode==='exhaust'?'':' m³')
  const w=s.water,limit=waterLimits(year(s))
  const low=water&&w.level<=limit.level
  const warning=low?'Leitungswasser nutzen, bis der Pegel steigt.':
    mode==='drain'&&year(s)>=1970&&w.current.dirt>limit.dirt?'Zu viel Schmutzfracht. Abwasser reinigen.':''
  const detail=power?row('Spitzenlast',mark(peak))+paragraph('Je angefangene 10 kW über dem Anschluss kosten 2 M im Monat.'):
    row(({water:'Grundwasser',drain:'Abwasser gereinigt',exhaust:'Rauch gefiltert'})[mode],volume(used))+
    (mode==='exhaust'?'':row('Schmutzfracht',numberFormat.format(w.current.dirt))+waterGauge(s))+
    paragraph('Neue Anlagen wirken erst ab der Übergabe.')+
    [1970,1980,2000].map(y=>'<small>'+y+' · '+waterNews[y]+'</small>').join('<br>')
  const switchWell=water&&count(s,'well')?button(w.well?'Brunnen abstellen':'Brunnen einschalten','wellUse'):''
  const next=low||water&&!w.well&&count(s,'well')?'':button(name+' · '+mark(price),'construct:'+type)
  const detailLabel=power?'Monatlich':mode==='exhaust'?'Schornsteinabgabe':'Laufende Kosten'
  return row('Bedarf',volume(demand))+row((power?'Netzanschluss':name)+' · Kapazität',volume(capacity))+
    row('Reserve',volume(reserve))+row(shortageLabel[mode],volume(shortfall))+row(detailLabel,unitMark(cost))+
    (water?row('Grundwasser',Math.round(w.level)+' %'+(limit.level?' · ≥ '+limit.level+' %':'')):'')+
    (warning?paragraph(warning):'')+
    (next?paragraph(benefit)+row('Energie und Unterhalt',mark(energy)+' → '+mark(after)):'')+
    group(switchWell,next,power?link('Finanzen','account'):link('Hafen & Umwelt','water'))+
    '<details data-fold="supply-'+mode+'"><summary>Messwerte und Gebühren</summary>'+
    paragraph('Strom und Wasser werden für das ganze Werk berechnet. Die Markierungen zeigen Anlagen und Verbraucher.')+detail+'</details>'
}

// Only ventilation has a routed network. Power and water equipment share a site-wide capacity.
function servicePoints(s,layer,draft=false) {
  const points=[]
  const add=(o,label,warning=false)=>points.push({o,label,warning})
  if(layer==='power') add(s.fittings[6],'+'+connectionKW+' kW',s.incident?.kind==='Stromausfall')
  if(layer==='drain') points.push({point:riverOutlet,label:'Fluss',warning:s.water.current.dirt>waterLimits(year(s)).dirt})
  if(layer==='exhaust') {
    const {sources,leaks,fans}=draft?draftExhaust(s):liveExhaust(s)
    for(const o of sources) add(o,leaks.includes(o)?'Ohne Abzug':'Angeschlossen',leaks.includes(o))
    for(const o of s.objects) {
      if(o.type==='fan') add(o,fans.includes(o)?'Absaugung':'Anschluss fehlt',!fans.includes(o))
      if(o.type==='stack'||o.type==='filter') add(o,buildables[o.type][0])
    }
    return points
  }
  for(const o of [...s.presses,...s.objects]) {
    if(o.removed) continue
    if(layer==='power') {
      const demand=gridLoad(o)
      if(demand) add(o,'−'+demand+' kW')
      if(o.type==='transformer') add(o,'+'+connectionKW+' kW')
      if(o.type==='gen') add(o,'Notstrom')
    } else if(layer==='water'&&o.type==='well') add(o,s.water.well?'+'+monthlyCapacity.well+' m³':'Ausgeschaltet',!s.water.well)
    else if(layer==='drain'&&o.type==='treatment') add(o,monthlyCapacity.treatment+' m³')
    else if(!o.type||o.type==='press'||departments[o.type]) add(o,serviceLayers[layer])
  }
  return points
}

function servicePanel(s) {
  const layer=floorPlan.layer
  const buttons=Object.entries(serviceLayers).map(([k,label])=>planControl(k,label,false,k===layer)).join('')
  const summary=layer&&serviceSummary(s,layer)
  return '<div class="plan-buttons networks">'+buttons+'</div>'+(summary?'<p>'+summary+'</p>':'')
}
function serviceMarks(s,layer) {
  const color={power:'#ffd364',water:'#60edff',drain:'#c5fc77',exhaust:'#64ffe4'}[layer]
  for(const {o,point,label,warning} of servicePoints(s,layer,!!floorPlan)) {
    const [x,y,z]=point||equipmentPoint(o)
    const rim=warning?'#fa5d3d':color
    if(o) tile(o.x,o.y,.08,o.w??2,o.d??2,null,rim,5)
    if(floorPlan) continue
    addMarker('utility:'+label,x,y,z+1,104,warning?4:1,null,count=>{
      rect(-49,-12,98,24,warning?'#8f2922':'#123b4c',rim,2,6)
      ctx.textAlign='center'
      ctx.fillStyle='#fffbda'
      ctx.font='bold 13px Trebuchet MS,sans-serif'
      ctx.fillText((warning?'! ':'')+tr(label)+(count>1?' ×'+count:''),0,5,92)
    })
  }
}
function materialRoutes(s) {
  const color='#ffad72'
  const draw=path=>{
    const points=path.map(([x,y])=>iso(x,y,.23))
    if(points.length<2) return
    line(points.flat(),'#132e45',7)
    line(points.flat(),color,3.8)
    for(const [x,y] of [points[0],points.at(-1)]) dot(x,y,5,color,ink,2)
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],[u,v]=points[i]
      if(Math.hypot(u-x,v-y)<24) continue
      local((x+u)/2,(y+v)/2,()=>{
        ctx.rotate(Math.atan2(v-y,u-x))
        poly([-5,-5,6,0,-5,5],color,ink,1.4)
      })
    }
  }
  const stops=[...cartStops(s),deliveryPoint(s)]
  for(let i=1;i<stops.length;i++) {
    const start=stops[i-1]
    draw([start,...route(s,start,stops[i])].map(([x,y])=>[x+.5,y+.5]))
  }
  for(const [o,link] of queueMap(s).links) drawRackLink(s,o,link.queue)
  for(const o of s.objects) if(o.type==='dock') draw([[o.x+o.w/2,15.5],[o.x+o.w/2,o.y+.5]])
}

function transformer(o) {
  const era=machineEra(o)
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    cached('transformer'+era,-46,-84,134,159,()=>{
      const color=era>1?enamelBlue:green
      block(.04,.04,0,1.92,.92,.16,darkSteel)
      for(let j=0;j<3;j++) {
        const x=.4+j*.58
        turnedDrum(x,.5,.16,17,41,color)
        for(let i=0;i<5;i++) turnedDrum(x,.5,.29+i*.13,18,2,darkSteel)
        turnedDrum(x,.5,1.02,18,6,steel)
        at(x,.5,1.16,()=>{
          for(let i=0;i<4;i++) oval(0,-i*4,7,3,'#ecddbf',ink,1)
          dot(0,-16,3,'#b67332')
        })
      }
      pipe([...iso(.4,.26,1.14),...iso(1.56,.26,1.14)],2.5)
      face(1,.82,.62,1,()=>{
        rect(-18,-17,36,35,steel[0],ink,1.4,5)
        poly([-13,11,0,-13,13,11],'#ffda57',ink,1.7)
        poly([0,-7,-5,2,1,2,-1,9,5,-2,-1,-2],ink,null)
      })
    })
  })
}
