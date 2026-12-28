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
  if(id.startsWith('stock:')) {
    const stock=g.nodes.find(n=>n.focus===id)
    return cause==='delivery'||cause==='material'?stock?.dock:stock
  }
  if(product!==g.product&&!id.startsWith('part:')) return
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
  const title='<span class="reading-invite"><b translate="no">THE<br>GOAL</b><span>'+tr('Hilde liest »The Goal«')+' ↗</span></span>'
  return '<aside class="meter-note"><header>'+hildePortrait('brow')+'<strong>Hilde Band<br><small translate="no">Theory of Constraints</small></strong></header>'+
    '<p>„'+tr(note)+'“</p><button data-action="meterPick:cause">'+meterTitle(n)+' · '+meterDelay(row.time)+' ▾</button>'+
    '<div>'+goalBookLink(title,'line-commission')+'<em>Lesen Sie das mal, Chef. Kostet weniger als die dritte Maschine am falschen Ende.</em>'+
    '<small id="line-commission">Beim Kauf über diesen Link ist eine Provision möglich.</small></div></aside>'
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
  const loss=win.review.rows[0],hot=loss&&meterCause(s,g,loss)
  const top=timing?Math.max(0,...g.nodes.map(n=>n.time).filter(Number.isFinite)):0
  const title=timing?'Durchlaufzeit':'Stück / Monat'
  const number=timing?g.elapsed:g.ship.output
  const caption=timing?tr('Tage'):tr('Stück / Monat')
  const result='<div class="meter-result"><span><strong>'+meterNumber(number)+'</strong> '+caption+' · '+tr(timing?'Fertigung → Versand':'Versand')+'</span>'+
    (hot?'<button data-action="meterPick:cause">! '+meterTitle(hot)+' · '+meterDelay(loss.time)+'</button>':'')+'</div>'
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
    const [kind,label,fraction]=meterStatus(n,n===hot&&loss,g.days)||[]
    const status=label?tr(label)+(fraction?' · '+meterNumber(fraction*100)+' %':''):''
    if(n===hot) n.cause=label
    const tag=status?'<span class="meter-status">'+({root:'!',in:'↓',out:'Ⅱ'})[kind]+' '+status+'</span>':''
    const classes=[name.length>16?'long-label':'',kind==='root'?'bottleneck':kind?'port-'+kind:'',n.branch?'branch':''].join(' ')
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
    const b=boxes[n.at]
    const tile=map.querySelector('[data-index="'+n.at+'"]')
    if(tile.classList.contains('port-out')) mark(b.x,b.bottom,false,b.right-b.left)
    for(const [i,prev] of n.from.entries()) {
      const a=boxes[prev.at]
      if(Math.abs(a.top-b.top)<2) {
        trace('M'+a.right+' '+a.y+'H'+b.left,'M'+b.left+' '+a.y+'l-6 -3v6Z')
        continue
      }
      const x=n.from.length>1?b.left+(i+.5)*(b.right-b.left)/n.from.length:b.x
      const start=a.right-a.left>b.right-b.left?b.x:a.x
      const rail=x<rect.width/2?2:rect.width-2
      const direct=graph.split&&prev.slot==='blank'&&Math.abs(start-x)<18&&start>rect.width/2
      const via=b.top-a.bottom>26&&!direct?'H'+rail+'V'+(b.top-8):''
      trace('M'+start+' '+a.bottom+'V'+(a.bottom+8)+via+'H'+x+'V'+b.top,'M'+x+' '+b.top+'l-3 -5h6Z')
      if(tile.classList.contains('port-in')&&(n.starved.length?n.starved.includes(prev):n.from.length===1))
        mark(x,b.top,true,(b.right-b.left)/n.from.length)
      if(n.cuts&&b.top-a.bottom>=15) {
        const left=start>x
        paths.push('<text x="'+(x+(left?-6:6))+'" text-anchor="'+(left?'end':'start')+'" y="'+(b.top-3)+
          '" fill="#744820" font-weight="bold" font-size="10">1 → '+n.cuts+'</text>')
      }
    }
  }

  // The bubble stays alongside the measured cause without drawing across any material paths.
  const note=map.closest('.meter-wrap').querySelector('.meter-note')
  if(note&&getComputedStyle(note).position==='absolute') {
    const hot=map.querySelector('.bottleneck')
    const y=boxes[hot.dataset.index].y+rect.top-map.closest('.meter-wrap').getBoundingClientRect().top
    const top=Math.max(0,Math.min(y-note.offsetHeight/2,map.parentNode.offsetHeight-note.offsetHeight))
    note.style.top=top+'px'
    note.style.setProperty('--tip',(y-top-note.clientTop)+'px')
  }
  map.firstElementChild.innerHTML=paths.join('')
}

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
}

registerLocale(`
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
Lesen Sie das mal, Chef. Kostet weniger als die dritte Maschine am falschen Ende.|Read it, boss. Cheaper than a third machine at the wrong end.|Lisez-le, patron. Moins cher qu’une troisième machine du mauvais côté.|Lo legga, capo. Costa meno di una terza macchina nel posto sbagliato.|Léalo, jefe. Sale más barato que una tercera máquina donde no hace falta.|社長、ご一読を。置き場所を間違えた３台目の機械より安いですよ。|老板，读读吧。比在错误的地方再买第三台机器便宜多了。
`)
