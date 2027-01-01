'use strict'

// World space anchors, fixed-size lettering. Reserve the nearest spot for the most urgent warning.
const shopMarkers=[]
function addMarker(kind,x,y,z,width,priority,hit,paint,shift=0,height=34) {
  const [u,v]=iso(x,y,z)
  shopMarkers.push({kind,u:u+shift,v,width,height,priority,hit,paint,count:1})
}

function markerScale() { return Math.max(.85,Math.min(1.25,camera.scale)) }

function paintMarkers() {
  if(!shopMarkers.length) return
  const {scale}=camera,k=markerScale()/scale
  const left=(document.getElementById('tools').getBoundingClientRect().right+4-camera.x)/scale
  const right=(camera.width-4-camera.x)/scale
  const top=(64-camera.y)/scale+24*k,bottom=(camera.height-16-camera.y)/scale
  const nearby=(a,b)=>Math.abs(a.x-b.x)<((a.width+b.width)/2+4)*k

  // On short landscape screens several pins may need the same column below an alert.
  const shelf=flowFrame?.overview&&!notificationShelf.hidden?notificationShelf:null
  const shelfLeft=shelf?(shelf.offsetLeft-camera.x)/scale:Infinity
  const below=shelf?Math.max(top,(shelf.offsetTop+shelf.offsetHeight-camera.y)/scale+24*k):top
  const placed=[]
  shopMarkers.sort((a,b)=>b.priority-a.priority)
  for(const m of shopMarkers) {
    if(m.u<left-65||m.u>right+65||m.v<top-235||m.v>bottom+14*k) continue
    const radius=m.width*k/2
    m.x=Math.max(left+radius,Math.min(right-radius,m.u))
    const group=scale<.65&&!m.hit?.retrofit&&placed.find(p=>p.kind===m.kind&&nearby(p,m)&&Math.abs(p.v-m.v)<40*k)
    if(group) {
      group.count++
      continue
    }
    // Let the expanded gauge grow upwards, keeping its lower edge on the same machine.
    const occupied=placed.filter(p=>nearby(p,m))
    const busy=y=>occupied.some(p=>y-p.y<(m.height+1)*k&&p.y-y<(p.height+1)*k)
    const alert=m.x+radius>shelfLeft&&m.kind.startsWith('problem:')
    const ceiling=(alert?below:top)+(m.height-34)*k
    m.y=Math.max(ceiling,Math.min(bottom,m.v))
    while(busy(m.y)) m.y-=36*k
    if(m.y<ceiling) {
      m.y=ceiling
      while(busy(m.y)) m.y+=36*k
    }
    if(m.y<=bottom) placed.push(m)
  }

  // Draw all leader lines first, keeping the lettering and the worst machine in front.
  for(const {u,v,x,y} of placed) if(y!==v||x!==u) line([u,v,x,y],'#ffdc7f',1.8*k)
  for(const {x,y,width,height,paint,hit,count} of placed) {
    local(x,y,()=>{
      ctx.scale(k,k)
      paint(count)
    })
    if(hit) hits.push({...hit,u:x-width*k/2,v:y+(14-height)*k,w:width*k,h:height*k,marker:count})
  }
}

// The canvas markers and the station window share their scales, warning colours and thresholds.
const gaugePalette={panel:'#193043',paper:'#fff4cf',track:'#475660',ticks:'#15223680',rule:'#66818a',alert:'#ff6752',usage:'#50dfeb'}
const bufferPalette={track:'#52636d',stock:'#53e4cd',full:'#ff6653',empty:'#483829',rim:'#ffbf43'}
const gaugeRows=[-51,-35,-16,0]

function gaugeFrame(health) {
  return health!=null&&health<20?gaugePalette.alert:gaugePalette.paper
}

function conditionColor(health) {
  return health<20?'#ff4337':health<45?'#ffbd33':'#7ee56b'
}

function usageGauge(usage,ratio=usage/100) {
  return {label:'Auslastung',value:usage+' %',ratio,color:gaugePalette.usage,tip:'Auslastung geglättet · 12 Tage'}
}

function machineReadings(o,smog,heat) {
  const readings=[
    usageGauge(utilization(o),o.usage||0),
    {label:'Hitze',value:degrees(heat)+' °C',ratio:heat/climateLimit,limit:sweatLevel/climateLimit,
      color:heat>=sweatLevel?gaugePalette.alert:'#ffc05b'},
    {label:'Smog',value:smogPercent(smog)+' %',ratio:smog/climateLimit,limit:coughLevel/climateLimit,
      color:smog>=coughLevel?gaugePalette.alert:'#bcd4ff'}
  ]
  if(o.type!=='bench') readings.unshift({label:'Zustand',value:Math.ceil(o.health)+' %',ratio:o.health/100,color:conditionColor(o.health)})
  return readings
}

function machineBar(x,y,width,ratio,color) {
  rect(x,y,width,6,gaugePalette.track,null,0,1.5)
  if(ratio>0) rect(x,y,width*ratio,6,color,null,0,1.5)
  for(let j=1;j<5;j++) line([x+j*width/5,y,x+j*width/5,y+6],gaugePalette.ticks,.9)
}

// Fill upwards. Outline a blocking empty input so it remains visible at zero.
function bufferBars(bins,edge,top,height) {
  const {track,stock,full,empty,rim}=bufferPalette
  for(const [out,{ratio,stop}] of bins.entries()) {
    const x=out?edge-5:-edge
    rect(x,top,5,height,track,null,0,1.3)
    if(ratio>0) rect(x,top+height*(1-ratio),5,height*ratio,stop?full:stock,null,0,1.3)
    if(stop&&!out) rect(x+.5,top+.5,4,height-1,empty,rim,1.1,1)
    else line([x,top+height/2,x+5,top+height/2],gaugePalette.ticks,.7)
  }
}

// Use the hall thermometer and smog scale. A notch marks where workers start sweating or coughing.
function detailedGauges(o,smog,heat,bins) {
  const {panel,paper,rule}=gaugePalette
  const bench=o.type==='bench',h=bench?59:75
  rect(-96,12-h,192,h,panel,gaugeFrame(bench?null:o.health),1.8,7)
  if(bins) bufferBars(bins,91,18-h,h-12)
  const edge=bins?81:88,width=edge-35
  line([-edge,-26,edge,-26],rule,1)
  ctx.font='bold 13px "Trebuchet MS",sans-serif'
  for(const [index,{label,value,ratio,color,limit}] of machineReadings(o,smog,heat).entries()) {
    const y=gaugeRows[index+Number(bench)]
    ctx.textAlign='left'
    ctx.fillStyle=paper
    ctx.fillText(tr(label),-edge,y+4,edge-14)
    machineBar(-9,y-3,width,ratio,color)
    if(limit) {
      const x=-9+width*limit
      line([x,y-4,x,y+4],paper,1.3)
    }
    ctx.textAlign='right'
    ctx.fillStyle=color
    ctx.fillText(value,edge,y+4,41)
  }
}

// A microscope takes the full badge height so its eyepiece is legible even at normal zoom.
function paintRetrofitBadge(status) {
  const edge='#061d48',paper='#d6ffff'
  if(status==='research') {
    const arm=[2,-3,6,-1,7,3,5,6,2,8]
    const tube=[-5,1,1,-7]
    const foot=[-7,8,7,8]
    const stage=[-8,4,0,4]
    for(const [color,width] of [[paper,6.5],[edge,5],['#75e7ff',2.2]]) {
      line(arm,color,width)
      line(tube,color,width+1)
      line(foot,color,width)
      line(stage,color,width-1)
    }
    line([-.8,-9,4,-5.5],edge,2.4)
    dot(3,-2,2.2,paper,edge,1.3)
    return
  }
  const shoulders=[-8,3,-6,3,-6,2,-4,2,-4,1,-2,1,-2,0,2,0,2,1,4,1,4,2,6,2,6,3,8,3]
  const shape=[...shoulders,8,8,6,8,6,7,4,7,4,6,2,6,2,5,-2,5,-2,6,-4,6,-4,7,-6,7,-6,8,-8,8]
  for(const y of [-8,0]) local(0,y,()=>{
    poly(shape,null,paper,2.4)
    poly(shape,gradient(0,0,0,8,'#54e5ff','#00b9ff','#057ff7'),edge,1.15)
    local(0,1.1,()=>line(shoulders,'#beffff',1.05))
  })
}

// Share two high-resolution sprites across machines. Only the release glint changes shape.
function drawRetrofitBadge({status,phase}) {
  const scale=1/markerScale()
  ctx.scale(scale,scale)
  if(phase) ctx.translate(0,-4*Math.sin(2*Math.PI*phase)**2)
  cached('retrofit-badge:'+status,-12,-12,24,24,()=>paintRetrofitBadge(status),3)
  if(phase>.45) {
    const n=Math.sin((phase-.45)*Math.PI/.55)*8
    local(-4,-6,()=>poly([-n,0,-1,-1,0,-n,1,-1,n,0,1,1,0,n,-1,1],'#f4ffff',null))
  }
}

// Keep the glint local to a visible transition, never a saved game or a camera move.
const retrofitLights=new WeakMap()
let retrofitFrame=0
function retrofitBadge(s,o,hit,inspect) {
  if(building||floorPlan||briefingFocus||flowFrame||
     camera.scale<.5||camera.zoom<.65||!['Keine','Wartung'].includes(visibleLayer())) return
  const {x,y,scale,width,height}=camera
  if(x+(hit.u+hit.w)*scale<0||x+hit.u*scale>width||y+(hit.v+hit.h)*scale<0||y+hit.v*scale>height) return
  const q=retrofitLabel(s,o)
  if(!q||q.status==='max'||q.status==='working') return
  const eligible=q.status==='ready'||q.status==='funds'
  const research=q.status==='research'||q.status==='locked'
  let light=retrofitLights.get(o)
  if(!light||light.stage!==q.stage) {
    light={stage:q.stage,until:0}
    retrofitLights.set(o,light)
  }

  // A new design lights up once. Cash fluctuations cannot change the blue marker or replay the bounce.
  const quiet=problemReducedMotion()||reducedPayments.matches
  const now=performance.now()
  if(eligible&&light.research&&light.frame===retrofitFrame-1&&!quiet) light.until=now+800
  light.research=research
  light.frame=retrofitFrame
  if(!eligible&&!(research&&inspect)) return
  const phase=light.until>now&&!quiet?1-(light.until-now)/800:0
  if(light.until>now&&!speed&&!quiet) sceneDirty=true
  return {status:research?'research':'ready',phase}
}

// Keep the cut-out below the bench selectable when clicking its worktop.
function benchMarker(s,o,hit) {
  hit.bench=o
  machineGauges(s,o,o.x+o.w/2,o.y+o.d/2,o.retrofit?2.45:1.75,hit)
}

// Tiny bars share the inspector's scales. The head belongs only to the vacant station.
function miniReadings(o,smog,heat,vacant,bins) {
  const bars=machineReadings(o,smog,heat)
  const h=bars.length*4+3,w=bins?59:44
  rect(-w/2,-h/2,w,h,gaugePalette.panel,'#fff1c8',1.25,4)
  for(const [i,bar] of bars.entries()) {
    const y=i*4-h/2+2
    rect(-19,y,38,2.8,gaugePalette.track,null,0,1)
    if(bar.ratio>0) rect(-19,y,38*Math.min(1,bar.ratio),2.8,bar.color,null,0,1)
    for(let j=1;j<5;j++) line([-19+j*7.6,y,-19+j*7.6,y+2.8],gaugePalette.ticks,.8)
  }

  if(bins) bufferBars(bins,26.5,2-h/2,h-4)
  if(vacant) local(w/2+11,0,vacancyHead)
}

function vacancyHead() {
  for(const [stroke,width] of [['#fff5ce',3.6],['#791c1f',1.5]]) {
    poly([-8,8,-7,4,-4,1,4,1,7,4,8,8],'#dd362c',stroke,width)
    dot(0,-3.5,5,'#ff5840',stroke,width)
  }
  line([-3,-5,-1,-7],'#ffe5ab',1.2)
}

// Smoke stays in the scene. The warning above a machine survives occlusion and nightfall.
function machineGauges(s,o,x,y,height,hit,shift=0) {
  const [smog,heat]=machineAir(s,o)
  const t=motionTime(s)+x*.81+y*.47
  const bench=o.type==='bench'
  if(!bench&&(heat>280||smog>120)) at(x,y,height,()=>{
    if(heat>280) local(-38,38,()=>heatShimmer(t,(heat-280)/800))
    if(smog>120) local(14,3,()=>smogDrift(t,(smog-120)/910))
  })
  const overlay=visibleLayer(),critical=!bench&&o.health<20
  const hover=!building&&hoveredHit()?.id===hit.id
  if(flowFrame&&!critical&&!hover) return
  const inspect=focusIDs.has(hit.id)||overlay==='Wartung'
  const badge=retrofitBadge(s,o,hit,inspect)
  const target={...hit,bench:null,retrofit:badge?.status}
  const normal=!building&&!floorPlan&&!briefingFocus&&!flowFrame&&overlay==='Keine'
  const showHeat=layerEnabled('Hitze',overlay),showSmog=layerEnabled('Abluft',overlay)
  const airView=showHeat||showSmog
  const readings=hover||normal||critical||badge||inspect&&!airView?floorReadings(s,o):null
  const vacant=readings?.role.vacant
  const badgeX=vacant?65:47

  // Keep the symbol clear of the flywheel and directly under the pointer as the gauges expand.
  const k=markerScale()/camera.scale
  if(badge) {
    shift-=17*k
    height+=.18*k
  }
  if(hover) {
    return addMarker('inspect',x,y,height,badge?230:196,10,{...target,badgeX:96},()=>{
      local(badge?-16:0,0,()=>detailedGauges(o,smog,heat,readings.bins))
      if(badge) local(96,0,()=>drawRetrofitBadge(badge))
    },badge?shift-(96-badgeX)*k:shift,bench?64:80)
  }
  const hot=airView?showHeat:heat/sweatLevel>=smog/coughLevel
  const level=Math.max(hot?heat/sweatLevel:0,showSmog||!hot?smog/coughLevel:0)
  if(airView||overlay==='Keine'&&level>=1) {
    const both=showHeat&&showSmog
    const width=both?114:58
    const label=(hot?degrees(heat)+' °C':'')+(both?' · ':'')+(showSmog||!hot?smogPercent(smog)+' %':'')
    addMarker(hot?'heat':'smog',x,y,height,width+16,level,hit,()=>{
      rect(-width/2,-11,width,22,level>=1?'#a23222':'#135856','#fff4cc',1.8,5)
      ctx.textAlign='center'
      ctx.font='bold 14px Trebuchet MS,sans-serif'
      ctx.fillStyle='#fffbda'
      ctx.fillText(label,0,5)
    },shift)
  }
  if(!readings) return
  const status=overlay==='Wartung'&&!flowFrame&&readings.d.status
  const {bins}=readings

  // Reserve room beside the bars for the warning and group nearby faults on the most worn machine.
  const width=Math.max(bins?64:48,vacant?104:0,critical?118:0,status?134:0,badge?2*(badgeX+16):0)
  const priority=critical?5-o.health/100:vacant?2:.1
  addMarker(critical?'critical':'station:'+hit.id,x,y,height,width,priority,{...target,vacant,badgeX},count=>{
    miniReadings(o,smog,heat,vacant,bins)
    if(badge) local(badgeX,0,()=>drawRetrofitBadge(badge))
    if(status) {
      rect(-65,-37,130,23,status==='Läuft'?'#135856':critical?'#a23222':'#193043','#fff3c9',1.45,5)
      ctx.textAlign='center'
      ctx.fillStyle='#fffbda'
      ctx.font='bold 13px Trebuchet MS,sans-serif'
      ctx.fillText(tr(status),0,-21,121)
    }
    if(critical) {
      ctx.textAlign='center'
      ctx.font='900 13px sans-serif'
      const label=count>1?'×'+count:'!'
      const size=count>1?26:16
      rect(-32-size,-10,size,17,'#c52d20','#fff3c9',1.5,8)
      ctx.fillStyle='white'
      ctx.fillText(label,-32-size/2,3,23)
    }
  },shift,status?54:26)
}

function rackSprite(s,o) {
  const {x,y}=o
  const {links,queues}=queueMap(s)
  const queue=links.get(o)?.queue
  const n=rackLoad(s,o)
  at(x,y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    const goods=rackGoods(s,o.good||queue?.good||queues[o.station]?.good)
    rackContents(goods,n,queue?gold:red)
  })
  return {queue,n}
}

// Keep the rack's capacity on the map with the other persistent shop markers.
function rackMarker(o,hit,queue,n) {
  const port=(queue||o.port)&&rackPort(o,queue)
  addMarker('rack:'+hit.id,o.x+.52,o.y+.52,1.72,60,.05,hit,()=>{
    rect(-29,-11,58,22,gaugePalette.panel,gaugePalette.paper,1.25,4)
    if(port) {
      const [base,tip]=port==='out'?[-1,-7]:[-7,-1]
      poly([-23,base,-15,base,-19,tip],gaugePalette.paper,null)
    }
    ctx.textAlign='center'
    ctx.font='bold 12px Trebuchet MS,sans-serif'
    ctx.fillStyle=gaugePalette.paper
    ctx.fillText(n+' / '+rackSize,port?5:0,.5,39)
    rect(-23,5,46,3,bufferPalette.track,null,0,1.5)
    if(n) rect(-23,5,46*n/rackSize,3,bufferPalette.stock,null,0,1.5)
  },0,26)
}
function rackContents(goods,n,band) {
  rackUprights(1,1.53,false,band)
  for(let i=0;i<3;i++) {
    const z=.06+i*.47
    rackShelf(1,z,band)
    for(let j=0;j<4&&i*4+j<n;j++) {
      at(.28+j%2*.41,.27+Math.floor(j/2)*.41,z+.09,()=>{
        ctx.scale(.44,.44)
        if(goods?.art==='material') {
          if(typeof goods.artId==='number') materialLot(goods.artId)
          else partBundle(goods.artId,1)
        } else if(goods?.art==='carton') printedCarton(goods.artId,1)
        else if(goods) blankPair(goods.artId,0,0,0,14)
      })
    }
  }
  rackUprights(1,1.53,true,band)
  rackShelf(1,1.46,steel)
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
  drawRackRoute(s,o,steps)
}

// Several materials can share the same physical handover point.
function drawRackCandidates(s,rack) {
  const ends=new Set()
  for(const {path} of rackOptions(s,rack,rack.port)) {
    const end=cell(...path.at(-1))
    if(ends.has(end)) continue
    ends.add(end)
    drawRackRoute(s,rack,path)
  }
}
function drawRackRoute(s,o,steps) {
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

function rackPortLabel(s,q,port) {
  const output=rackUsesOutput(q,port)
  const name=tr((output&&q.outputName)||q.stationName||q.name)
  const peers=q.machine&&s.objects.filter(o=>o.type===q.machine.type)
  return tr(output?'Ausgabe':'Eingang')+' · '+name+(peers?.length>1?' #'+(peers.indexOf(q.machine)+1):'')
}
function rackGoods(s,good) {
  if(!good) return
  if(good.startsWith('raw-')) {
    const id=+good.slice(4)
    return {name:products[id].material,art:'material',artId:id}
  }
  if(good.startsWith('part-')) {
    const type=good.slice(5)
    return {name:departments[type][3],art:'material',artId:type}
  }
  const lot=good==='lift'?dispatchLot(s):good==='pack'?s.runout:s.lines.find(l=>'line-'+l.id===good)
  const id=lot?.product??s.product
  return {name:stages[good]?.stock||products[id].name,art:good==='lift'?'carton':'goods',artId:id}
}
function rackHistory(s,rack) {
  const b=observedStock(s,shiftKey(s,rack),null)
  if(b) {
    b.visits=[]
    b.directions=[]
    const start=s.floorLog.at-b.samples.length+1
    for(const [at,n,good,type,asset] of rack.movements||[]) {
      const i=at-start
      if(i<0||i>=b.samples.length) continue
      const machine=asset&&s.objects.concat(s.presses).find(o=>o.assetId===asset)
      const peers=machine&&s.objects.filter(o=>o.type===machine.type)
      const who=machine?.name||buildables[type]?.[0]||''
      const number=peers?.length>1?' #'+(peers.indexOf(machine)+1):''
      const label=tr(n>0?'Eingelagert':'Abgeholt')+' · '+Math.abs(n)+' × '+tr(rackGoods(s,good).name)+(who?' · '+tr(who)+number:'')
      b.visits[i]=b.visits[i]?b.visits[i]+' / '+label:label
      const direction=n>0?'in':'out'
      b.directions[i]=b.directions[i]&&b.directions[i]!==direction?'both':direction
    }
  }
  return stockChart(b,tr('Gemeinsamer Puffer'),rackLoad(s,rack),rackSize,null)+
    '<div class="rack-legend"><span>'+tr('Eingelagert')+'</span><span>'+tr('Abgeholt')+'</span></div>'
}
function bufferChoices(s,rack) {
  const {queue,assigned}=queueMap(s).links.get(rack)
  const port=rackPort(rack,queue),load=rackLoad(s,rack,true),drain=rack.drain
  const picks=rackOptions(s,rack,port),keys=selectedRackKeys(s,rack,port,picks)
  const good=rack.good||assigned[0]?.good,goods=rackGoods(s,good)
  const other=port==='in'?'out':'in',reachable=rackOptions(s,rack,other).length
  const switcher=['in','out'].map(id=>'<button data-action="rackPort:'+id+'" aria-pressed="'+(id===port)+'"'+
    (drain||id===other&&!reachable?' disabled':'')+'>'+tr(id==='in'?'Eingang':'Ausgang')+'</button>').join('')
  // Start with the machine. Only a station that handles several goods needs a second choice.
  const stations=new Map()
  for(const p of picks) {
    const id=p.machine||p.key
    if(!stations.has(id)) stations.set(id,[])
    stations.get(id).push(p)
  }
  const options=[...stations.values()].map(ports=>{
    const pick=ports.find(p=>keys.includes(p.key)&&(!good||p.q.good===good))||ports.find(p=>p.q.good===good)||ports[0]
    const {q,key,name,machine,number,path}=pick
    const incompatible=!!good&&q.good!==good,checked=keys.includes(key)&&!incompatible
    const type=machine?.type||(machine||q.id==='feed'?'press':q.id==='pack'?'bench':null)
    const icon=type&&buildables[type]?'<canvas data-sample="'+type+'"></canvas>':''
    const title=tr(name)+(number?' #'+number:'')
    const steps=path.length===1?tr('1 Schritt'):tr('{0} Schritte').replace('{0}',path.length)
    const items=ports.map(p=>tr(rackGoods(s,p.q.good).name))
    const distance='<small>'+steps+'</small>'
    if(!good&&ports.length>1) return '<details data-fold="rack-'+key+'"><summary class="rack-choice"><i aria-hidden="true">▸</i>'+icon+
      '<span>'+title+'</span>'+distance+'</summary>'+ports.map((p,i)=>button(items[i],'rackPick:'+p.key)).join('')+'</details>'
    const reason=incompatible?'<small>'+tr(port==='in'?'Benötigt {0}':'Gibt {0} aus').replace('{0}',items.join(' / '))+'</small>':''
    return '<button class="rack-choice" data-action="rackPick:'+key+'" role="checkbox" aria-checked="'+checked+'"'+(drain||load&&checked||incompatible?' disabled':'')+'>'+
      '<i aria-hidden="true">'+(checked?'✓':'')+'</i>'+icon+'<span>'+title+reason+'</span>'+distance+'</button>'
  }).join('')
  const material=goods?'<img src="'+floorStockArt(goods)+'" alt=""><b>'+tr(goods.name)+'</b>':'<b>'+tr('Maschine wählen')+'</b>'
  const stale=keys.some(key=>!picks.some(p=>p.key===key&&(!good||p.q.good===good)))
  const pending=drain&&tr(drain.target==='sell'?'Verkauf':drain.target==='in'?'Eingang':'Ausgang')
  return '<section class="rack-sheet"><div class="rack-goods">'+material+'</div>'+
    '<div class="rack-ports"><b>'+tr('Anschluss')+'</b>'+switcher+'</div><strong>'+tr(port==='in'?'Versorgt':'Nimmt Ware an von')+'</strong>'+
    '<div class="rack-picks">'+options+'</div>'+
    (drain?group('<b>'+tr('Wird geräumt')+' · '+load+' / '+rackSize+' → '+pending+'</b>',button('Abbrechen','cancelDrain')):
    !picks.length||!reachable?paragraph((picks.length?tr(other==='in'?'Eingang':'Ausgang')+' · ':'')+
      tr('Kein Anschluss. Die Übergabe muss über höchstens vier begehbare Felder erreichbar sein.')):
    load?paragraph('Vor dem Wechsel oder Verkauf wird das Regal automatisch geräumt.'):'')+
    (stale&&!load&&!drain?button('Anschluss lösen','rackClear'):'')+rackHistory(s,rack)+link(titles.production,'production')+'</section>'
}

function flowAdvice(s,id) {
  if(!s.job) return 'Kein Auftrag. Die Belegschaft hätte Zeit für eine zweite Frühstückspause.'
  const fault=stoppage(s)
  if(fault) return fault[1]
  const line=finishingLine(s)
  if(line&&(id==='feed'||id==='cart')) return line.intro||line.names.join(' → ')
  if(!s.gauge||s.time<4) return 'Die erste Schicht läuft an. Wir messen, wo sich die Arbeit staut.'
  return {
    feed:'Halte Rohlinge vor beiden Pressen bereit. Die langsamere Presse bestimmt die Zahl der Paare.',
    cart:'Halte Teilepaare vor dem Wagen bereit. Eine freie Tür spart bei jeder Fahrt Zeit.',
    pack:'Halte Teile vor den Packtischen bereit. Eine zusätzliche Packkraft hilft, wenn sie sich dort stapeln.',
    lift:'Halte fertige Paletten vor dem Stapler bereit. Ein zweiter Versandanschluss verkürzt die Fahrzeit.'
  }[id]
}

function productionSettings(s) {
  const mode=s.productionMode||'push',drum=paceSetter(s)
  const report=readPressure(s),root=report.primary
  const constraint=root?.lines.has(0)&&stages[root.stage]?root.stage:s.constraint||'feed'
  const stage=stages[drum]
  const jit=hasTech(s,jitTech)
  const rows=stageKeys.map(id=>{
    const item=queueMap(s).queues[id],qty=queueStock(s,id),max=bufferLimit(s,id)
    const ratio=Math.min(100,qty*100/max)
    const color=ratio<33?'#e46543':ratio<66?'#ffbf35':'#42bc88'
    return '<button class="flowStep '+(id===drum?'paced':'')+'" data-action="pace:'+id+'">'+
      '<span><b>'+(s.job&&id===constraint?'◆ ':'')+item.name+'</b><small>'+item.stock+'</small></span>'+
      '<span><b>'+qty+' / '+max+'</b><i'+(!qty&&s.job?' style="background:#fcc3a5;border-color:#bf3826"':'')+'><em style="background:'+color+';width:'+ratio+'%"></em></i></span>'+
      '<span><b>'+stageUsage(s,id)+' %</b><i><em style="width:'+stageUsage(s,id)+'%"></em></i></span></button>'
  }).join('')
  const settings=
    '<div class="flowStep"><small>Taktgeber wählen</small><small>Puffer davor</small><small>Auslastung</small></div>'+rows+
    group(button(s.paceStation?'Automatik':'✓ Automatik','pace:auto'),button(stage.name+' zeigen','focusStage:'+drum))+
    productionSwitch(s,true)+
    (mode==='push'?paragraph(releaseHint(mode)):
      drum==='feed'?row('Rohlinge am Taktgeber',s.feeder.qty+' / '+feederTarget(s))+paragraph('Das Lager füllt den Vorrat nach Verbrauch wieder auf.'):
      row('Teile bis zum Taktgeber',upstreamWork(s,drum)+' / '+releaseLimit(s,drum))+
      paragraph((holdRelease(s)?'Freigabe pausiert. ':'')+'Sobald am Taktgeber Platz frei wird, geht die Fertigung weiter.'))+
    (!jit?link('Just-in-Time · Labor ab 1990','lab'):mode==='jit'?paragraph('Kleine Lose nach Verbrauch. Die Vorfertigung baut nur benötigte Teile.'+
      (s.autoBuy?' Die Bestellung berücksichtigt die Lieferzeit.':' Die Einkaufsautomatik ist aus.')):'')+
    group(button('Zwischenlager · '+mark(buildables.buffer[1]),'construct:buffer',s.money<buildables.buffer[1]),link('Lager','storage'),link('Auftrag','order'))+
    paragraph('Zwölf Plätze pro Regal, höchstens vier Schritte entfernt.')

  return routineOffer(s,'production')+
    panelFold('flow-settings','Takt und Puffer · '+productionModes[mode]+' · '+stage.name,settings)
}
