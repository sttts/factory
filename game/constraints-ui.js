'use strict'

const pressureColors={free:'#56d794',busy:'#ffd449',limit:'#ff594b',waiting:'#50baff',back:'#ff953e'}
const pressureNames={free:'Reserve',busy:'Knapp',limit:'Engpass',waiting:'Wartet',back:'Rückstau'}
const pressureHistory=new WeakMap()

// Live overlays, speech and the strip share one diagnosis. Do not write presentation timers to a save.
function readPressure(s) {
  const prior=pressureHistory.get(s)
  const report=productionDiagnosis(s)
  const root=report.primary
  const same=root&&prior?.primary?.key===root.key&&prior.primary.reason===root.reason&&prior.job===s.job
  report.since=same?prior.since:s.time
  report.job=s.job
  report.age=motionSeconds(s.time-report.since)
  pressureHistory.set(s,report)
  return report
}

function productionItem(s) {
  const report=readPressure(s),root=report.primary
  let detail=s.job||report.line?'Läuft':'Kein Auftrag'
  if(root) detail=root.kind==='busy'?stages[root.stage].name+' · Engpass':root.reason
  return {key:'production',title:'Produktion',panel:'constraints',detail,left:null,progress:report.ratio,
    tone:root?root.kind==='busy'?'soon':'late':'normal'}
}

function pressureActions(s,r) {
  if(!r) return s.job?link('Materialfluss','production'):link('Angebote','product')
  const fix=remedyFor(s,r.reason)
  const action=fix?button(fix.label,fix.action):''
  if(r.part) return button(departments[r.part][0],'component:'+r.part)+link('Vorfertigung','parts')
  if(r.incoming||r.key==='stock:'+r.product) {
    const priority=['panel:crew','panel:bank','panel:storage'].includes(fix?.action)?action:''
    return priority+button('Einkauf','supplyFor:'+r.product)+(fix?.action==='panel:storage'?'':link('Lager','storage'))
  }
  if(r.key==='plant') return link(s.incident?'Arbeitsschutz':'Belegschaft',s.incident?'safety':'crew')
  if(r.kind==='staff') return link('Belegschaft','crew')+link('Einstellen','hire')
  if(r.target?.lineId) return button('Maschine zeigen','locateTool:'+r.target.type+'-'+cell(r.target.x,r.target.y))
  if(r.stage==='cart') {
    const plan=r.reason==='Durchgang blockiert'?passageAction(s):''
    return plan+link('Teilewagen','cart')+link('Materialfluss','production')
  }
  if(r.stage==='pack') {
    const belt=hasTech(s,9)?button('Förderband','construct:conveyor'):button('Rollenbahnen','upgradePath:9')
    return link('Packtisch','table0')+link('Einstellen','hire')+(deviceActive(s,'conveyor')?'':belt)
  }
  if(r.stage==='lift') return link('Versand','shipping')+link('Belegschaft','crew')
  const index=s.presses.indexOf(r.target)
  if(action) return action
  return index>=0?link(s.presses[index].name,'press'+index):link(s.presses[0].name,'press0')+link(s.presses[1].name,'press1')
}

function constraintPanel(s) {
  const report=pressureHistory.get(s)||readPressure(s)
  const {primary:r,capacity,line,steps}=report
  const impact=constraintImpact(s,report)
  const material=r&&r.key==='stock:'+r.product
  const name=!r?s.job||line?'Läuft':'Kein Auftrag':material?products[r.product].material:
    r.part?departments[r.part][0]:r.target?.lineId?'Linie '+r.target.lineId:stages[r.stage].name
  const reason=r?.kind==='busy'?'Engpass':r?.reason
  const arrival=r?.incoming
  const wait=arrival?row(arrival.source,arrival.incoming+' × '+products[r.product].material+' · '+dealClock(arrival.left)):''
  const effects=r?row('Auswirkungen',r.effects.size)+(r.lines.size>1?row('Betroffene Linien',r.lines.size):''):''
  const title='<section class="pressure-head '+(r?'limited':'')+'"><strong>'+name+'</strong>'+
    (reason?'<b>'+reason+'</b>':'')+wait+effects+'</section>'
  const peak=Math.max(1,...steps.map(id=>capacity[id]))
  const rates=steps.map(id=>{
    const key=line?s.objects.find(o=>o.lineId===line.id&&o.type===(id==='feed'?'press':'bench')):
      id==='feed'?s.presses[0]:id==='pack'?s.fittings[1]:id
    const usage=line&&key?utilization(key):stageUsage(s,id)
    const role=r?.stage===id?'limit':r?.effects.get(key)||(usage>80?'busy':'free')
    const amount=report.rates[id]
    const fraction=100*amount/peak
    return '<div class="pressure-row"><span>'+stages[id].name+'</span><i><em style="background:'+pressureColors[role]+
      ';width:'+fraction+'%"></em></i><b>'+Math.round(amount)+'</b></div>'
  }).join('')
  const loss=impact?.gap?'<div class="pressure-loss">'+row('Entgangene Stückzahl',impact.gap)+
    (impact.profit===null?'':row('Entgangener Gewinn',mark(impact.profit)))+'</div>':''
  const stock=line?row(stages.pack.stock,line.packed+' / '+bufferLimit(s,'line-'+line.id)):
    r?row(queueMap(s).queues[r.stage].stock,queueStock(s,r.stage)+' / '+bufferLimit(s,r.stage)):''
  const heading=line?'<span>Linie '+line.id+'</span> · <span>Stück pro Monat</span>':'Stammwerk · Stück pro Monat'
  const tip=r?.stage==='pack'&&impact?.gap?'<b>Mehr Pressen füllen nur den Puffer.</b>':''
  const info=line||s.job?'<div class="pressure-stages"><b>'+heading+'</b>'+rates+stock+loss+tip+
    '<small>Schätzung bei gleichbleibendem Betrieb. Prozentwert bezogen auf die Pressen.</small></div>':''
  const counts={waiting:0,back:0}
  if(r) for(const role of r.effects.values()) counts[role]++
  const legend=Object.entries(pressureColors).map(([id,color])=>'<span><i style="background:'+color+'"></i>'+
    (counts[id]?'<b>'+counts[id]+'</b>':'')+'<span>'+pressureNames[id]+'</span></span>').join('')
  return title+group(pressureActions(s,r))+info+'<div class="pressure-key">'+legend+'</div>'+
    group(button('Übersicht','flowFit'),link('Engpasstakt','production'))
}

// The same graph supplies both station inspections and the full, coloured factory view.
function pressureNode(n) {
  if(n.stock!=null) return 'stock:'+n.stock
  if(n.machine) return n.machine
  if(n.id==='order'&&n.point!==sideGate) return 'lift'
  return n.id
}
function pressureRole(s,n,r) {
  const key=pressureNode(n)
  const stage=s.presses.includes(key)?'feed':key?.fixture?'pack':key
  if(r) {
    if(r.target===key||r.target===stage||r.target==='plant'&&stage==='feed') return 'limit'
    const role=r.effects.get(key)||r.effects.get(stage)
    if(role) return role
  }
  if(!s.job&&stage==='feed') return 'free'
  if(n.status==='Ausgabe voll'||n.status==='Fach voll') return 'back'
  if(n.status==='Material fehlt'||n.status?.startsWith('Fehlt · ')) return 'waiting'
  const usage=n.machine?utilization(n.machine):stageKeys.includes(stage)?stageUsage(s,stage):0
  return usage>=80?'busy':'free'
}

function drawConstraintFlow(s,data,now) {
  const root=pressureHistory.get(s)?.primary
  const {nodes,links}=data
  const scale=camera.scale
  const pulse=reduceEffects?.5:(1+Math.sin(now*4))*.5
  ctx.save()
  ctx.translate(-camera.x/scale,-camera.y/scale)
  ctx.scale(1/scale,1/scale)
  const screen=p=>{
    const [u,v]=iso(...p)
    return [camera.x+u*scale,camera.y+v*scale]
  }

  // Desaturate only the playfield, without applying an expensive filter to individual sprites.
  ctx.save()
  ctx.globalCompositeOperation='saturation'
  ctx.fillStyle='rgba(104,104,104,.55)'
  ctx.fillRect(0,0,camera.width,camera.height)
  ctx.restore()
  for(const n of nodes) {
    n.role=pressureRole(s,n,root)
    n.xy=screen(n.point)
  }
  for(const {from,to,via} of links) {
    const role=from.role==='back'?'back':to.role==='waiting'?'waiting':to.role==='limit'?'limit':from.role
    flowArrow([from.xy,...via.map(screen),to.xy],pressureColors[role],reduceEffects?0:now*.64,false)
  }
  ctx.restore()

  // Use the real machine footprint after a remodel. A blocked crossing gets a single beacon.
  let marked=false
  for(const n of nodes) {
    const limit=n.role==='limit'
    const color=pressureColors[n.role]
    if(n.pose) {
      const {x,y,w=2,d=2}=n.pose
      tile(x,y,.045,w,d,null,ink,(limit?8:5)/scale)
      tile(x,y,.045,w,d,null,color,(limit?3+3*pulse:2.6)/scale)
    }
    if(!limit||marked) continue
    marked=true
    const [x,y,z=0]=n.breakAt||n.point
    at(x,y,z,()=>{
      ctx.scale(1/scale,1/scale)
      oval(0,0,29+pulse*9,16+pulse*5,null,'#fff6d5',5)
      oval(0,0,29+pulse*9,16+pulse*5,null,color,3.3)
    })
    pressureMarker(x,y,z+.84,root.kind,1,true)
  }
  return true
}
