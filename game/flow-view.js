'use strict'

// A tiny enamel plate on each machine. The upper scale is wear, the lower one actual working time.
function machineGauges(s,o,x,y,height) {
  const critical=o.health<20
  const [smog,heat]=airAt(s,x,y)
  at(x,y,height,()=>{
    // Give each machine one rising column and keep the gauges legible in front of it.
    const t=motionTime(s)+x*.81+y*.47
    if(heat>280) local(-38,38,()=>heatShimmer(t,(heat-280)/800))
    if(smog>120) local(14,3,()=>smogDrift(t,(smog-120)/910))
    const k=Math.max(.78,Math.min(1.35,camera.scale))/camera.scale
    ctx.scale(k,k)
    const overlay=visibleLayer()
    if(overlay==='Hitze'||overlay==='Abluft') {
      const hot=overlay==='Hitze'
      const warning=hot?heat>=sweatLevel:smog>=coughLevel
      rect(-29,-11,58,22,warning?'#a23222':'#135856','#fff4cc',1.8,5)
      ctx.textAlign='center'
      ctx.font='bold 14px Trebuchet MS,sans-serif'
      ctx.fillStyle='#fffbda'
      ctx.fillText(hot?degrees(heat)+' °C':smogPercent(smog)+' %',0,5)
      return
    }
    rect(-32,-12,64,23,'#193043',critical?'#fb5744':'#fff3c9',1.45,4)
    line([-27,-3,-22,-8,-20,-8,-21,-6,-23,-6],'#ffedbc',1.9)
    for(let i=0;i<3;i++) rect(-28+i*3,7-i*2,2,2+i*2,'#90eef7',null)
    for(const [v,ratio,color] of [[-8,o.health/100,critical?'#ff4337':o.health<45?'#ffbd33':'#7ee56b'],[1,o.usage||0,'#50dfeb']]) {
      rect(-16,v,44,6,'#475660',null,0,1.5)
      rect(-16,v,44*ratio,6,color,null,0,1.5)
      for(let j=1;j<5;j++) line([-16+j*8.8,v,-16+j*8.8,v+6],'#15223680',.9)
    }
    if(critical) {
      dot(33,-9,8,Math.sin(motionTime(s)*6)>0?'#d82d20':'#ff6238',ink,1.5)
      ctx.textAlign='center'
      ctx.font='900 13px sans-serif'
      ctx.fillStyle='white'
      ctx.fillText('!',33,-4)
    }
  })
}

function rackSprite(s,o) {
  const {x,y}=o
  const queue=queueMap(s).links.get(o)?.queue
  const n=rackLoad(s,o)
  const band=queue?gold:red
  for(const a of [.04,.87]) for(const b of [.04,.86]) block(x+a,y+b,0,.08,.08,1.53,darkSteel)
  for(let i=0;i<3;i++) {
    const z=.06+i*.47
    block(x,y,z,1,1,.08,band)
    for(let j=0;j<4&&i*4+j<n;j++) {
      const a=x+.11+j%2*.41,b=y+.1+Math.floor(j/2)*.41
      const id=queue?.id||o.station
      at(a+.17,b+.17,z+.09,()=>{
        ctx.scale(.44,.44)
        if(id==='feed') materialLot(s.product)
        else if(id==='lift') printedCarton(s.product,1)
        else if(id?.startsWith('part-')) partBundle(id.slice(5),1)
        else {
          const line=id?.startsWith('line-')&&s.lines.find(l=>l.id===+id.slice(5))
          blankPair(line?line.product:s.product,0,0,0,14)
        }
      })
    }
  }
  block(x,y,1.48,1,1,.06,steel)
  at(x+.52,y+.52,1.58,()=>{
    rect(-24,-9,48,18,queue?'#124052':'#a83225','#fff1bb',1.5,4)
    ctx.textAlign='center'
    ctx.font='bold 12px Trebuchet MS,sans-serif'
    ctx.fillStyle='#ffedaf'
    ctx.fillText(queue||n?n+' / '+rackSize:tr('Frei'),0,4,43)
  })
}

// Mark useful plots for the chosen station, even where another station is nearer.
function drawRackSites(s,id) {
  if(s.money<buildables.buffer[1]) return
  const q=queueMap(s).queues[id]
  if(!q.sites) {
    const [u,v]=q.at
    q.sites=[]
    for(let x=u-rackReach;x<=u+rackReach;x++) for(let y=v-rackReach;y<=v+rackReach;y++) {
      if(Math.abs(x-u)+Math.abs(y-v)>rackReach) continue
      const candidate=footprint('buffer',x,y,0)
      if(!buildingIssue(s,candidate)&&nearbyQueues(mapOf(s),candidate,[q]).length) q.sites.push([x,y])
    }
  }
  for(const [x,y] of q.sites) {
    tile(x,y,.06,1,1,'#30ecb682','#11624b',2)
    at(x+.5,y+.5,.09,()=>{
      dot(0,0,9,'#16775f',ink,1.2)
      line([-5,0,5,0],'#fff4be',2.3)
      line([0,-5,0,5],'#fff4be',2.3)
    })
  }
}

// Trace the actual walking route to the closest accessible handover point.
function drawRackLink(s,o,queue) {
  if(!queue) return
  const steps=[]
  nearbyQueues(mapOf(s),o,[queue],steps)
  const points=[[o.x,o.y],...steps].flatMap(([x,y])=>iso(x+.5,y+.5,.35))
  ctx.save()
  line(points,ink,4)
  ctx.setLineDash([6,6])
  ctx.lineDashOffset=-motionTime(s)*13
  line(points,'#ffde5c',2.4)
  ctx.restore()
  local(...points.slice(-2),()=>{
    dot(0,0,7,'#ffec6e',ink,1.8)
    dot(0,0,2.4,ink,null)
  })
}

function bufferChoices(s,o) {
  const {options,queue}=queueMap(s).links.get(o)
  const n=rackLoad(s,o)
  return row('Belegung',n+' / '+rackSize)+meter(n/rackSize*100)+
    (queue?row('Puffer vor',queue.name)+row('Gesamtbestand an der Station',queueStock(s,queue.id)+' / '+queue.limit):
      paragraph('Kein Anschluss. Die Übergabe muss über höchstens vier begehbare Felder erreichbar sein.'))+
    (n?paragraph('Erst leeren lassen, dann umwidmen oder verkaufen.'):group(...options.map(q=>
      button((q===queue?'✓ ':'')+q.name,'rack:'+q.id,q===queue))))+link('Materialfluss','production')
}

function flowAdvice(s,id) {
  if(!s.job) return 'Kein Auftrag. Die Belegschaft hätte Zeit für eine zweite Frühstückspause.'
  const fault=stoppage(s)
  if(fault) return fault[1]+'. '+(s.cart.stopped?'Eine zweite Tür verkürzt den Umweg.':
    fault[0]==='feed'&&!s.feeder.qty?'Prüfe Bestand und Wareneingang.':'Behebe zuerst den Stillstand.')
  if(!s.gauge||s.time<4) return 'Die erste Schicht läuft an. Wir messen, wo sich die Arbeit staut.'
  return {
    feed:'Halte Rohlinge vor beiden Pressen bereit. Die langsamere Presse bestimmt die Zahl der Paare.',
    cart:'Halte Teilepaare vor dem Wagen bereit. Eine freie Tür spart bei jeder Fahrt Zeit.',
    pack:'Halte Teile vor den Packtischen bereit. Eine zusätzliche Packkraft hilft, wenn sie sich dort stapeln.',
    lift:'Halte fertige Paletten vor dem Stapler bereit. Ein zweiter Versandanschluss verkürzt die Fahrzeit.'
  }[id]
}

function productionPanel(s) {
  const mode=s.productionMode||'push',drum=paceSetter(s),constraint=s.constraint||'feed'
  const stage=stages[drum]
  const jit=hasTech(s,jitTech)
  const rows=stageKeys.map(id=>{
    const item=stages[id],qty=queueStock(s,id),max=bufferLimit(s,id)
    const ratio=Math.min(100,qty*100/max)
    const color=ratio<33?'#e46543':ratio<66?'#ffbf35':'#42bc88'
    return '<button class="flowStep '+(id===drum?'paced':'')+'" data-action="pace:'+id+'">'+
      '<span><b>'+(s.job&&id===constraint?'◆ ':'')+item.name+'</b><small>'+item.stock+'</small></span>'+
      '<span><b>'+qty+' / '+max+'</b><i'+(!qty&&s.job?' style="background:#fcc3a5;border-color:#bf3826"':'')+'><em style="background:'+color+';width:'+ratio+'%"></em></i></span>'+
      '<span><b>'+stageUsage(s,id)+' %</b><i><em style="width:'+stageUsage(s,id)+'%"></em></i></span></button>'
  }).join('')
  return comparisonSummary(s)+(problemCard(s)||'<div class="treeIntro"><b>'+(s.job?'◆ Engpass · '+stages[constraint].name:'Kein laufender Auftrag')+
    '</b>'+paragraph(flowAdvice(s,constraint))+'</div>')+
    '<div class="flowStep"><small>Taktgeber wählen</small><small>Puffer davor</small><small>Auslastung</small></div>'+rows+
    group(button(s.paceStation?'Automatik':'✓ Automatik','pace:auto'),button(stage.name+' zeigen','focusStage:'+drum))+
    '<hr><b>Auftragsfreigabe</b>'+group(...Object.entries(productionModes).map(([id,name])=>
      button((mode===id?'✓ ':'')+name,'productionMode:'+id,id==='jit'&&!jit)))+
    (mode==='push'?paragraph('Jede Station arbeitet, bis der nächste Platz voll ist. Im Engpasstakt bestimmt der Taktgeber, wann die Pressen neue Rohlinge anfangen.'):
      drum==='feed'?row('Rohlinge am Taktgeber',s.feeder.qty+' / '+feederTarget(s))+paragraph('Das Lager füllt den Vorrat nach Verbrauch wieder auf.'):
      row('Teile bis zum Taktgeber',upstreamWork(s,drum)+' / '+releaseLimit(s,drum))+
      paragraph((holdRelease(s)?'Freigabe pausiert. ':'')+'Sobald am Taktgeber Platz frei wird, dürfen die Pressen nachlegen.'))+
    (!jit?link('Just-in-Time · Labor ab 1990','lab'):mode==='jit'?paragraph('Kleine Lose nach Verbrauch. Die Vorfertigung baut nur benötigte Teile.'+
      (s.autoBuy?' Die Bestellung berücksichtigt die Lieferzeit.':' Die Einkaufsautomatik ist aus.')):'')+
    group(button('Zwischenlager · '+mark(buildables.buffer[1]),'construct:buffer',s.money<buildables.buffer[1]),link('Lager','storage'),link('Auftrag','order'))+
    paragraph('Zwölf Plätze pro Regal, höchstens vier Schritte entfernt. Halte den Puffer vor dem Engpass gefüllt.')
}
