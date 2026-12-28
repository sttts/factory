'use strict'

function meterNumber(n) {
  return Number.isFinite(n)?n.toLocaleString(languageTags[language],{maximumFractionDigits:1}):'—'
}
function meterDelay(seconds) {
  return seconds===secondsPerDay?tr('1 Tag'):deskDays(seconds)
}
function meterTitle(n) {
  return (n.purchased?tr('Zukauf')+' · ':'')+tr(n.name)+(n.number?' '+n.number:'')+
    (n.relay?' + '+tr('Portalkran'):'')+(n.delivery&&n.delivery!=='truck'?' · '+tr(dispatchLabels[n.delivery]):'')
}

// Follow a recorded cause to its own branch. A waiting consumer never inherits its supplier's fault.
function meterCause(s,g,row) {
  const {id,stage,places,cause,product}=row.scene
  if(product!==g.product&&!(row.scene.lines?.length>1)) return
  if(id.startsWith('stock:')) {
    const stock=g.nodes.find(n=>n.focus===id)
    return cause==='delivery'||cause==='material'?stock?.dock:stock
  }
  if(stage==='cart'&&id.startsWith('line:')) return g.nodes.find(n=>n.focus==='cart')
  if(id==='feed'&&cause==='staff') return g.nodes.find(n=>n.focus==='warehouse')
  const candidates=g.nodes.filter(n=>n.focus===id)
  const machines=candidates.filter(n=>n.machine&&n.machine!==s.cart)
  if(!machines.length) return candidates.find(n=>n.purchased)||candidates[0]
  if(machines.length===1) return machines[0]
  const [,,x,y]=places[0]
  return machines.find(n=>{
    const [a,b]=equipmentPoint(n.machine)
    return Math.hypot(x-a,y-b)<.1
  })
}

// The bar measures output, the coloured port measures time. Waits are fractions of observed time.
function meterStatus(n,loss,days) {
  const {service,broken,empty,out}=n.wait
  if(loss) {
    const cause=loss.scene.cause
    if(service&&cause==='service') return ['root','Wartung',service]
    if(broken&&cause==='repair') return ['root','Defekt',broken]
    if(cause==='pace'||cause==='busy') return ['root',n.capacity>0&&n.output>=n.capacity*.995?'Am Limit':'Engpass']
    const title={staff:'Personal fehlt',delivery:'Lieferlücke',material:'Material fehlt',
      service:'Wartung',repair:'Defekt',traffic:'Wartet auf freien Weg',road:'Wartet auf freien Weg'}[cause]||'Engpass'
    return ['root',title,days?Math.min(1,loss.time/(days*secondsPerDay)):null]
  }
  if(out>empty) return ['out','Ausgabe voll',out]
  if(empty) return ['in','Eingang leer',empty]
}

function meterHilde(n,row) {
  const {cause,id}=row.scene
  const topic=cause==='door'?'door':cause==='repair'||cause==='service'?'wear':n.focus==='cart'?'cart':id.startsWith('part:')?'parts':
    id.startsWith('stock:')?'stock':id==='lift'?'shipping':'buffer'
  const note=['traffic','road','staff'].includes(cause)?reviewLine(row):readingTips[topic][2]
  const action=cause==='service'||cause==='repair'?'Wartung prüfen':meterTitle(n)+' · '+meterDelay(row.time)
  const book=tr('Ihr Eilauftrag ist mein Lesezeichen in »The Goal«. Der rührt sich ja nicht.').replace('The Goal',goalBookLink('The Goal ↗','line-commission'))
  return '<aside class="meter-note"><div>'+hildePortrait('brow')+'<strong>Hilde Band<small translate="no">Theory of Constraints</small></strong></div>'+
    '<p>„'+tr(note)+'“</p><button data-action="meterPick:cause">'+tr(action)+' ▾</button>'+
    '<span class="meter-book">„'+book+'“ <small id="line-commission">Werbung</small></span></aside>'
}

function meterDetail(s,n) {
  const machine=n.machine
  const action=n.action||(machine?.fixture?'panel:table'+(machine.fixture-1):machine?'deskMachine:'+shiftKey(s,machine):null)
  const gauge=(label,v)=>v?row(label,'Ø '+meterNumber(v.mean)+' · '+tr('Jetzt')+' '+meterNumber(v.now)+(v.max?' / '+v.max:'')):''
  return '<section class="meter-detail"><strong>'+meterTitle(n)+'</strong>'+
    (n.outputName?row('Ausgabe',tr(n.outputName)):'')+
    (n.cause?row('Engpass',tr(n.cause)):'')+
    row('Stück / Monat',(n.approx?'≈ ':'')+meterNumber(n.output)+' / '+meterNumber(n.capacity))+
    (n.cuts?row('Eingang','1 × '+tr(n.inputName)+' → '+n.cuts):'')+
    gauge(n.inputName||'Eingang',n.input)+gauge('Teile unterwegs',n.transit)+gauge('Vorrat',n.stock)+
    (n.shared?row('Gemeinsam genutzt',Number.isFinite(n.busy)?tr('Auslastung')+' '+meterNumber(n.busy*100)+' %':''):'')+
    (Number.isFinite(n.assigned)?row('An diese Linie geliefert',meterNumber(n.assigned)+' / '+tr('Monat')):'')+
    Object.entries({empty:'Eingang leer',out:'Ausgabe voll',service:'Wartung',broken:'Defekt',staff:'Personal fehlt'}).map(
      ([reason,label])=>n.wait[reason]?row(label,meterNumber(n.wait[reason]*100)+' %'):'').join('')+
    (n.approx?'<small>Die Packtische arbeiten zusammen. Ihr Anteil ist geschätzt.</small>':'')+
    (action?button(tr('Details')+' ↗',action):'')+'</section>'
}

// Throughput is relative to each station's estimated capacity. Flow times share an elapsed-time scale.
function lineSheet(s,win) {
  const g=win.meterGraph=lineDiagram(s,deskLine(s,win),win.days)
  const timing=win.deskTab==='flow'

  // Keep the full history for employee reports, but highlight only a cause on this product's path.
  const loss=win.review.rows.find(row=>meterCause(s,g,row))
  const hot=loss&&meterCause(s,g,loss)
  win.meterRoot=win.review.rows.indexOf(loss)
  const top=timing?Math.max(0,...g.nodes.map(n=>n.time).filter(Number.isFinite)):0
  const title=timing?'Durchlaufzeit':'Stück / Monat'
  const number=timing?g.elapsed:g.ship.output
  const caption=timing?tr('Tage'):tr('Stück / Monat')
  const result='<div class="meter-result"><span><strong>'+meterNumber(number)+'</strong> '+caption+(timing?' · '+tr('Fertigung → Versand'):'')+'</span>'+
    (hot?'<button data-action="meterPick:cause">! '+meterTitle(hot)+'</button>':'')+'</div>'
  const breakdown=timing?'<div class="meter-key">'+[['Bearbeitung',g.work],['Transport',g.ride],['Wartezeit',Math.max(0,g.elapsed-g.work-g.ride)]].map(
    ([label,value])=>'<span>'+tr(label)+' '+meterNumber(value)+'</span>').join('')+'</div>':''
  const key='<div class="meter-key"><span><i></i> Ø '+tr(timing?'Tage':'Stück / Monat')+'</span>'+
    (timing?'':'<span><i></i> '+tr('Rest bis 100 %')+'</span>')+'<span><i></i> Ø '+tr('Vorrat')+'</span></div>'
  const tile=n=>{
    const v=n.stock?.mean
    const fill=n.stock?.max?Math.min(100,100*(v||0)/n.stock.max):0
    const gauge=n.stock?.max?'<i style="--fill:'+fill+'%"></i>':''
    const stock=n.stock?'<span class="meter-stock">'+gauge+meterNumber(v)+'</span>':''
    const amount=timing?n.time:n.output
    const scale=timing?top:n.capacity
    const width=scale>0&&amount>0?Math.min(100,100*amount/scale):0
    const stats=timing?meterNumber(amount):(n.approx?'≈':'')+meterNumber(amount)+' / '+meterNumber(n.capacity)
    const name=meterTitle(n),selected=win.meterPick===n.key
    if(n.link) return '<button class="meter-link" data-action="meterPick:'+n.key+'" aria-pressed="'+selected+
      '" aria-label="'+name+' · '+tr(title)+' '+stats+'">'+name+'</button>'
    const [kind,label,fraction]=meterStatus(n,n===hot&&loss,g.days)||[]
    const status=label?tr(label)+(fraction?' · '+meterNumber(fraction*100)+' %':''):''
    if(n===hot) n.cause=label
    const tag=status?'<span class="meter-status">'+({root:'!',in:'↓',out:'Ⅱ'})[kind]+' '+status+'</span>':''
    const classes=[name.length>24?'long-label':'',kind==='root'?'bottleneck':kind?'port-'+kind:'',n.branch?'branch':''].join(' ')
    const known=scale>0&&Number.isFinite(amount)
    return '<button class="meter-station '+classes+'" data-index="'+n.at+'" data-action="meterPick:'+n.key+
      '" aria-label="'+name+' · '+tr(title)+' '+stats+(stock?' · Ø '+tr('Vorrat')+' '+meterNumber(v):'')+(status?' · '+status:'')+'" aria-pressed="'+selected+'">'+
      '<canvas></canvas><strong>'+name+(n.shared?'<sup>*</sup>':'')+'</strong>'+stock+
      '<span class="meter-track"><span class="meter-bar'+(known&&!timing?' measured':'')+'"><b style="width:'+width+'%"></b></span>'+
      '<span class="meter-amount">'+stats+'</span></span>'+tag+'</button>'
  }
  let diagram=''
  for(const group of g.rows) {
    for(let i=0;i<group.length;i+=2) {
      const pair=group.slice(i,i+2)
      const selected=pair.find(n=>n.key===win.meterPick)
      diagram+='<div class="meter-pair">'+pair.map(tile).join('')+'</div>'+(selected?meterDetail(s,selected):'')
    }
  }
  const cover='<small class="meter-coverage">'+tr('Beobachtet')+' · '+meterNumber(g.days)+' / '+win.days+' '+tr('Tage')+
    ' · * '+tr('Gemeinsam genutzt')+(timing?' · '+g.finished+' '+tr('Stück'):'')+'</small>'
  return '<div class="meter-wrap"><div class="meter-grid">'+result+breakdown+key+
    '<div class="meter-map"><svg aria-hidden="true"></svg>'+diagram+'</div>'+cover+'</div>'+
    (hot?meterHilde(hot,loss):'')+'</div>'
}

// Route long connections in the outside gutters. Short splits keep the centre of each lane free.
function connectMeters(map,graph) {
  if(!map.isConnected) return
  const rect=map.getBoundingClientRect(),boxes=[]
  for(const btn of map.querySelectorAll('.meter-station')) {
    const b=btn.getBoundingClientRect()
    boxes[btn.dataset.index]={left:b.left-rect.left,right:b.right-rect.left,top:b.top-rect.top,bottom:b.bottom-rect.top,
      x:b.left-rect.left+b.width/2,y:b.top-rect.top+b.height/2}
  }

  // Split ports at the real handoff. Long links that skip rows use the outer channels.
  const paths=[]
  function caption(x,y,text,end=false) {
    paths.push('<text x="'+x+'" y="'+y+'" text-anchor="'+(end?'end':'start')+'" fill="#744820" font-weight="bold" font-size="11">'+text+'</text>')
  }
  function trace(d,end) {
    paths.push('<path fill="none" stroke="#265868" stroke-width="1.5" d="'+d+'"/><path fill="#265868" d="'+end+'"/>')
  }
  function mark(x,y,input,size) {
    const width=Math.min(100,size*.48)
    paths.push('<rect x="'+(x-width/2)+'" y="'+(y-3)+'" width="'+width+'" height="6" rx="3" fill="url(#'+
      (input?'starve':'block')+map.id+')" stroke="'+(input?'#a7660a':'#67348a')+'"/>')
  }
  for(const [id,dark,light] of [['starve','#eaaa26','#ffdb81'],['block','#74449b','#c69ae2']]) {
    paths.push('<pattern id="'+id+map.id+'" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">'+
      '<rect width="7" height="7" fill="'+dark+'"/><rect width="3" height="7" fill="'+light+'"/></pattern>')
  }
  for(const n of graph.nodes) {
    if(n.link) continue
    const b=boxes[n.at]
    const tile=map.querySelector('[data-index="'+n.at+'"]')
    if(tile.classList.contains('port-out')) mark(b.x,b.bottom,false,b.right-b.left)
    const label=tile.querySelector('.meter-status')
    for(const [i,prev] of n.from.entries()) {
      const source=prev.link?prev.from[0]:prev
      const a=boxes[source.at]
      if(Math.abs(a.top-b.top)<2) {
        trace('M'+a.right+' '+a.y+'H'+b.left,'M'+b.left+' '+a.y+'l-6 -3v6Z')
        continue
      }
      const port=n.from.length>1?b.left+(i+.5)*(b.right-b.left)/n.from.length:b.x
      const start=a.right-a.left>b.right-b.left+1?b.x:a.x
      const branch=graph.split&&(prev.link||prev.slot==='blank')&&n.from.length===2&&Math.abs(start-port)<18
      const x=branch?start:port
      const rail=x<rect.width/2?2:rect.width-2
      const via=b.top-a.bottom>26&&!(branch&&(prev.slot==='blank'||b.top-a.bottom<40))?'H'+rail+'V'+(b.top-13):''
      trace('M'+start+' '+a.bottom+'V'+(a.bottom+5)+via+'H'+x+'V'+b.top,'M'+x+' '+b.top+'l-3 -5h6Z')
      if(tile.classList.contains('port-in')&&(n.starved.length?n.starved.includes(prev):n.from.length===1)) {
        mark(x,b.top,true,(b.right-b.left)/n.from.length)

        // Keep the caption under the empty inlet, even when the two feeds are unequal.
        const room=Math.max(0,(tile.clientWidth-label.offsetWidth)/2-4)
        const shift=n.starved.length===1?Math.max(-room,Math.min(room,x-b.x)):0
        label.style.setProperty('--shift',shift+'px')
      }
      if(n.cuts&&b.top-a.bottom>=15) caption(x+6,b.top-3,'1 → '+n.cuts)
      if(graph.split&&n.slot==='blank') caption(x+6,b.top-3,'1 ×')
      if(graph.split&&source.outputName&&source.machine&&departments[source.machine.type]&&!prev.link) caption(x+6,b.top-3,tr(source.outputName))
      if(branch&&prev.slot==='blank'&&b.top-a.bottom>60) {
        const y=(b.top+a.bottom)/2
        caption(x-8,y,tr(prev.outputName),true)
        caption(x-8,y+12,tr('direkt'),true)
      }
    }
  }

  map.firstElementChild.innerHTML=paths.join('')
  placeMeterNote(map.closest('.window'))
}

// Use the same outside placement as the gatekeeper. Keep the point on the visible cause
// when scrolling, resizing or dragging the report across the map.
function placeMeterNote(win) {
  const note=win.querySelector('.meter-note')
  if(!note) return
  const box=win.getBoundingClientRect(),gap=26
  const space=innerWidth-box.right
  const width=Math.min(294,Math.max(space,box.left)-gap-5)
  const right=space>=width+gap+5
  const beside=innerWidth>760&&innerHeight>500&&win===panels.lastElementChild&&width>=235
  note.style.width=beside?width+'px':''
  note.classList.toggle('beside',beside)
  note.classList.toggle('on-left',beside&&!right)
  if(!beside) return
  const view=win.querySelector('.content').getBoundingClientRect()
  const target=win.querySelector('.bottleneck').getBoundingClientRect()
  const y=target.top+target.height/2
  note.classList.toggle('away',y<view.top||y>view.bottom)
  const top=Math.max(6,Math.min(y-note.offsetHeight/2,innerHeight-note.offsetHeight-6))
  note.style.left=(right?box.right+gap:box.left-width-gap)+'px'
  note.style.top=top+'px'
  note.style.setProperty('--tip',(y-top-note.clientTop)+'px')
}
document.addEventListener('scroll',event=>{
  if(event.target.matches?.('.production-desk>.content')) placeMeterNote(event.target.parentElement)
},true)

function paintLineSheet(s,win,content) {
  win.meterObserver?.disconnect()
  const map=content.querySelector('.meter-map')
  if(!map) return
  const graph=win.meterGraph
  map.id=win.id+'-map'
  for(const c of map.querySelectorAll('canvas')) {
    const n=graph.nodes[c.parentElement.dataset.index]
    if(n.icon==='order') c.replaceWith(panelIcon('order'))
    else paintFlowStop(c,s,n,n.icon||'truck')
  }
  win.meterObserver=new ResizeObserver(()=>connectMeters(map,graph))
  win.meterObserver.observe(map)
  win.meterObserver.observe(content)
}

registerLocale(`
direkt|direct|direct|diretto|directo|直送|直达
Eingang leer|Input empty|Entrée vide|Ingresso vuoto|Entrada vacía|投入待ち|缺料
Am Limit|At capacity|Au maximum|Al limite|Al límite|能力上限|满负荷
Rest bis 100 %|Up to 100 %|Jusqu’à 100 %|Fino al 100 %|Hasta el 100 %|100 % まで|至 100 %
Durchsatz|Throughput|Débit|Resa|Ritmo|生産量|产量
Durchlaufzeit|Flow time|Délai total|Tempo totale|Tiempo total|所要時間|流转时间
Fertigung → Versand|Production → dispatch|Production → expédition|Produzione → spedizione|Producción → envío|生産 → 出荷|生产 → 发货
Nachschub|Resupply|Réassort|Rifornimento|Reposición|補給|补给
Gemeinsam genutzt|Shared|En commun|Condiviso|Compartido|共用|共用
An diese Linie geliefert|Delivered to this line|Livré à cette ligne|Fornito a questa linea|Entregado a esta línea|このラインへの供給|配送至此线
Die Packtische arbeiten zusammen. Ihr Anteil ist geschätzt.|Packing tables work together. Their shares are estimates.|Les tables travaillent ensemble. Leurs parts sont estimées.|I tavoli lavorano insieme. Le quote sono stime.|Las mesas trabajan juntas. Sus aportes son estimaciones.|梱包台は共同で作業します。各台の配分は推定値です。|包装台协同作业。各台占比为估算值。
Ihr Eilauftrag ist mein Lesezeichen in »The Goal«. Der rührt sich ja nicht.|I use your rush order as a bookmark in The Goal. It never moves.|Votre commande urgente me sert de marque-page dans « The Goal ». Elle ne bouge jamais.|Uso il suo ordine urgente come segnalibro in «The Goal». Tanto non si muove.|Uso su pedido urgente de marcapáginas en «The Goal». De ahí no se mueve.|社長の特急注文書を『The Goal』のしおりにしました。ちっとも動きませんからね。|您的加急订单正好给《The Goal》当书签。反正它也不动。
`)
