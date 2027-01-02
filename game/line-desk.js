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

// Both the tile and Hilde lead directly to the ordinary station window.
function meterAction(s,n) {
  const o=n.machine
  if(n.focus==='cart') return 'panel:cartReport'
  return n.action||(o?.fixture?'panel:table'+(o.fixture-1):o?'deskMachine:'+shiftKey(s,o):'panel:parts')
}

function meterReason(n) {
  if(n.liveCause) return n.liveCause.reason
  if(n.observedReason) return n.observedReason
  const cause=n.loss?.scene.cause
  if(n.focus==='cart'&&n.duration('blocked')&&!n.hot) return 'Packtisch voll'
  if(n.focus==='cart'&&n.duration('road')) return 'Wartet auf freien Weg'
  if(n.focus==='cart'&&n.duration('both')&&!cause) return 'Zu spät abgeholt und geliefert'
  return {staff:'Personal fehlt',delivery:'Lieferlücke',material:'Material fehlt',unload:'Material einlagern',
    resupply:'Nachschub',door:'Durchgang blockiert',
    truck:dispatchStops.truck.reason,dispatch:'Wartet auf Abtransport',
    service:'Wartung',repair:'Defekt',traffic:'Wartet auf freien Weg',road:'Wartet auf freien Weg',
    power:'Ausgeschaltet',busy:'Am Limit',pace:'Am Limit'}[cause]||'Engpass'
}

// Counts and wording can refresh while the explanation still refers to the same observation.
function meterNoteCause(n) {
  return encodeURIComponent(JSON.stringify([n.liveCause?.id,meterReason(n)]))
}

function meterPortLabel(event) {
  const {kind,via}=event
  if(kind==='out') return tr(via&&(event.pickup??event.time)===event.time?'Abholung zu spät':'Ausgabe voll')
  if(via?.focus==='cart') return tr('Wartet auf Teile')
  const name=via?.outputName||via?.name||event.station.inputName
  return name?tr('Fehlt')+' · '+tr(name):tr('Wartet auf Teile')
}

function meterLength(time,observed) {
  return 18+67*Math.log1p(time/secondsPerDay/2)/Math.log1p(Math.max(time,observed)/secondsPerDay/2)
}

function meterHaul(s,g,n) {
  if(n.machine===s.cart) return g.id+':'+(n===g.cart?'output':inputPath(g.id,n.slot))
}
function meterLink(s,g,n) {
  const way=meterHaul(s,g,n)
  return ' data-action="'+meterAction(s,n)+'"'+(way?' data-haul="'+way+'"':'')
}

function meterHilde(s,g,n,lesson='') {
  // Match the analysis colours while keeping the order within each group.
  const rows={in:[],local:[],out:[]}
  function loss(kind,label,time,total) {
    if(!(time>0)) return
    if(!g.period) {
      rows[kind].push('<div class="meter-loss '+kind+'"><span>'+label+'</span></div>')
      return
    }
    rows[kind].push('<div class="meter-loss '+kind+'"><span>'+label+'</span><b>'+meterDelay(time)+'</b>'+
      '<i style="--width:'+meterLength(time,total)+'%"></i></div>')
  }
  for(const event of n.ports) {
    const {kind,time,via,pickup,transit,production}=event
    if(via!==g.cart) loss(kind,meterPortLabel(event),time,n.observed)
    else if(kind==='in') {
      loss(kind,tr('Wartet auf Teilewagen'),pickup,n.observed)
      loss(kind,tr('Teile unterwegs'),transit,n.observed)
      loss(kind,tr('Abholregel'),event.rule,n.observed)
      loss(kind,tr('Fahrer fehlt'),event.absent,n.observed)
      loss(kind,tr('Teilewagen belegt'),event.occupied,n.observed)
      loss(kind,tr('Wartet auf freien Weg'),event.road,n.observed)
      loss(kind,tr('Noch keine Ladung fertig'),production,n.observed)
      loss(kind,tr('Wartet auf Teile'),time-pickup-transit-production-(event.rule||0)-(event.absent||0)-(event.occupied||0)-(event.road||0),n.observed)
    } else {
      loss(kind,tr('Abholung zu spät'),pickup,n.observed)
      loss(kind,tr('Ausgabe voll'),time-pickup,n.observed)
    }
  }
  const cart=n===g.cart
  for(const {station,kind,time,pickup} of n.delays) {
    const name=meterTitle(station).split(' → ')[kind==='in'?0:1]||meterTitle(station)
    const wording=kind==='out'?'{0} wartete auf Abholung':cart?'{0} wartete auf den Wagen':'{0} wartete auf Nachschub'
    loss(kind,tr(wording).replace('{0}',name),pickup??time,station.observed)
  }
  if(cart) {
    loss('local',tr('Beide Seiten warteten gleichzeitig'),n.duration('both'),n.observed)
    loss('local',tr('Packtisch voll'),n.duration('blocked'),n.observed)
    loss('local',tr(n.liveCause?.reason||'Wartet auf freien Weg'),n.duration('road'),n.observed)
  }
  const reason=meterReason(n)
  if(n.loss&&!(cart&&n.duration('road'))&&reason!=='Am Limit')
    loss('local',tr(reason),n.loss.time,n.observed)
  const root=n.liveCause
  const stationAction=root&&(root.kind==='equipment'||isFinisher(root.target?.type))?group(pressureActions(s,root)):''
  const quiet=g.upgrade&&n===g.pace?'<section class="fix-options">'+retrofitRemedy(g.upgrade.q,true)+'</section>':''
  const actions=root?remedyPanel(s,root)+stationAction+problemEvidence(s,root):quiet
  const details=actions?'<details class="meter-remedy" data-fold="meter-remedy"><summary>'+tr('Details')+
    '</summary>'+actions+'</details>':''
  const way=g.period&&meterHaul(s,g,n)
  const route=way&&(g.hauls??=haulSummary(s,g.period,null,g.values)).routes.get(way)
  const summary=route?.time?haulRows(s,route,g.id):null
  const path=summary&&transportPaths(s,{id:g.id,product:g.product}).find(p=>g.id+':'+p.key===way)
  const head=path?'<div class="haul-mini-head">'+cartPathLabel(path)+'<span>'+haulTrips(route.deliveries)+'</span></div>':''
  const evidence=summary?head+summary.html:(cart?['out','local','in']:['in','local','out']).flatMap(kind=>rows[kind]).join('')
  const topic=cart&&n.duration('both')?'cart':evidence?'delay':'normal'
  const note=summary?.note||meterRemark(s,n,topic)
  const name=meterHaul(s,g,n)?tr('Transport'):meterTitle(n)
  return '<div class="meter-copy"><div class="meter-speaker">'+hildePortrait('brow')+'<strong class="'+(n===g.pace?'diamond':'')+'">'+meterTitle(n)+
    '<small translate="no">Hilde Band · Theory of Constraints</small>'+lesson+'</strong></div>'+
    '<button data-action="meterPick:hide" aria-label="'+tr('Schließen')+'"><span>×</span></button><p>„'+note+'“</p>'+evidence+details+
    '<button'+meterLink(s,g,n)+'>'+tr('{0} ansehen').replace('{0}',name)+' ↗</button></div>'
}

// Throughput is relative to each station's estimated capacity. Flow times share an elapsed-time scale.
function lineSheet(s,win,linked) {
  const line=deskLine(s,win)
  const flow=win.dataset.kind==='flowTime',history=analysisHistory(s,line,flow)
  const gauge=lineInstruments(win,history,tr(flow?'Tage':'Stück / Monat'))
  if(flow) {
    const g=win.meterGraph=lineDiagram(s,line,win.days)
    return flowTimeSheet(g,win,gauge)
  }
  const report=pressureHistory.get(s)||readPressure(s)
  const g=win.meterGraph=measuredLine(s,line,win.days,win.review?.rows,report.causes)
  const ranked=report.ranked.filter(r=>r.lines.has(win.scope))
  if(!win.days) {
    for(const root of ranked) {
      const n=meterRoot(s,g,root)
      if(n&&(!n.liveCause||n.loss?.scene.id===root.id||root.id===win.problemId)) n.liveCause=root
    }
    for(const root of report.causes.values()) if(root.kind==='resupply'&&!ranked.includes(root)) {
      const n=meterRoot(s,g,root)
      if(n?.loss?.scene.id===root.id) n.observedReason=root.reason
    }
    if(!line&&!ranked.some(r=>r.level==='fault')) g.upgrade=throughputUpgrade(s,monthlyPace(s))
  }
  const measured=history.measure(win.days||MONTH),monthly=measured.monthly!==undefined
  const coverage=tr('Beobachtet')+' · '+meterNumber(measured.days)+' / '+(win.days||MONTH)+' '+tr('Tage')
  const result='<div class="meter-result"><div><span>'+(monthly?'Ø ':'')+'<strong>'+
    meterNumber(measured.monthly??measured.units)+'</strong> '+tr(monthly?'Stück / Monat':'Stück')+
    '</span><small class="meter-coverage">'+coverage+'</small></div>'+
    '<button class="diamond" data-action="meterPick:cause" aria-label="'+tr('Engpass')+' · '+meterTitle(g.pace)+'">'+(g.estimated?'≈ ':'')+tr('Engpass')+' <u>'+meterTitle(g.pace)+'</u> ↓</button>'+gauge+'</div>'
  const key='<div class="meter-key"><span><i></i> Ø '+tr('Stück / Monat')+(win.days?'':' · '+tr('30 Tage'))+'</span>'+
    '<span><i></i> '+tr('Kapazität')+'</span><span><i></i> '+(win.days?'Ø ':'')+tr('Vorrat')+'</span></div>'
  const tile=n=>{
    const v=win.days?n.stock?.mean:n.stock?.now
    const fill=n.stock?.max?Math.min(100,100*(v||0)/n.stock.max):0
    const gauge=n.stock?.max?'<i style="--fill:'+fill+'%"></i>':''
    const stock=n.stock?'<span class="meter-stock">'+gauge+meterNumber(v)+'</span>':''
    const amount=n.output
    const scale=n.capacity
    const width=scale>0&&amount>0?Math.min(100,100*amount/scale):0
    const stats=(n.approx?'≈':'')+meterNumber(amount)+' / '+meterNumber(n.capacity)
    const name=meterTitle(n)
    const port=e=>'<span class="meter-status '+e.kind+'" data-port="'+n.ports.indexOf(e)+'">'+(e.kind==='in'?'↓ ':'Ⅱ ')+meterPortLabel(e)+(win.days?' · '+meterDelay(e.time):'')+'</span>'
    const inputs=n.ports.filter(e=>e.kind==='in').map(port).join('')
    const output=n.ports.find(e=>e.kind==='out')
    const waits=(inputs?'<span class="meter-inlets">'+inputs+'</span>':'')+(output?port(output):'')

    // Local delays stay on their ports and in Hilde's evidence. Only the line constraint turns red.
    const bottleneck=n===g.pace&&!g.estimated
    const issue=bottleneck?'<span class="meter-status local">! '+tr(meterReason(n))+'</span>':''
    const classes=[name.length>23?'long-label':'',bottleneck?'bottleneck':'',n.branch?'branch':'',n===g.pace?'line-pace':''].join(' ')
    const known=scale>0&&Number.isFinite(amount)

    // Measured pauses share the unused part of the track. Never claim more than that space.
    const empty=n.wait.empty,out=n.wait.out
    const size=win.days&&known&&n.ports.length?Math.min(100,(100-width)/(empty+out)):0
    const stripe=(side,n)=>n>0&&size>0?'<i class="'+side+'" style="width:'+size*n+'%"></i>':''
    return '<button class="meter-station '+classes+'" data-index="'+n.at+'"'+meterLink(s,g,n)+'>'+
      '<canvas></canvas><strong class="'+(n===g.pace?'diamond':'')+'">'+name+(n.shared?'<sup>*</sup>':'')+'</strong>'+stock+
      '<span class="meter-track"><span class="meter-bar'+(known?' measured':'')+'"><b style="width:'+width+'%"></b>'+stripe('in',empty)+stripe('out',out)+'</span>'+
      '<span class="meter-amount">'+stats+'</span></span>'+waits+issue+'</button>'
  }

  // A direct link inspects its own station. Never explain a different machine for an old observation.
  const direct=ranked.find(r=>r.id===win.problemId)
  let selected=g.nodes.find(n=>n.key===win.meterPick)||(direct&&meterRoot(s,g,direct))||
    (linked&&meterCause(s,g,linked.scene))||g.pace
  if(win.meterHidden) {
    const {key,cause}=win.meterDismissed||{}
    selected=g.nodes.find(n=>n.key===key&&meterNoteCause(n)===cause)
    if(!selected) delete win.meterDismissed
  }
  win.leadId=selected?.liveCause?.id
  const note='<aside class="meter-note"'+(win.meterHidden||!selected?' hidden':'')+' data-key="'+(selected?.key||'')+
    '" data-cause="'+(selected?meterNoteCause(selected):'')+'">'+(selected?meterHilde(s,g,selected):'')+'</aside>'
  const mapHelp='<details class="problem-guide" data-fold="problem-guide"><summary>Kartenzeichen</summary>'+problemLegend()+'</details>'
  return meterTree(g,result+key,tile,note)+(!win.days?problemFollowup(s,ranked)+mapHelp:'')
}

function meterTree(g,head,tile,note='') {
  let diagram=''
  for(const group of g.rows) {
    for(let i=0;i<group.length;i+=2) diagram+='<div class="meter-pair">'+group.slice(i,i+2).map(tile).join('')+'</div>'
  }
  const coverage=!note&&g.days<g.period?tr('Beobachtet')+' · '+meterNumber(g.days)+' / '+g.period+' '+tr('Tage')+' · ':''
  const cover='<small class="meter-foot">'+coverage+'* '+tr('Gemeinsam genutzt')+'</small>'
  return '<div class="meter-wrap'+(note?'':' flow-time')+'"><div class="meter-grid"><div class="meter-head">'+head+'</div>'+
    '<div class="meter-map"><svg aria-hidden="true"></svg>'+diagram+'</div>'+cover+'</div>'+note+'</div>'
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
  function mark(x,y,event,room) {
    const n=event.station
    const width=Math.max(0,Math.min(room-4,rect.width*.47)*meterLength(event.time,n.observed)/100)
    paths.push('<rect data-owner="'+n.at+'" data-side="'+event.kind+'" x="'+(x-width/2)+'" y="'+(y-3)+'" width="'+width+'" height="6" rx="3" fill="url(#'+
      (event.kind==='in'?'starve':'block')+map.id+')"/>')
  }
  for(const [id,dark,light] of [['starve','#eaaa26','#ffdb81'],['block','#74449b','#c69ae2']]) {
    paths.push('<pattern id="'+id+map.id+'" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">'+
      '<rect width="7" height="7" fill="'+dark+'"/><rect width="3" height="7" fill="'+light+'"/></pattern>')
  }
  for(const n of graph.nodes) {
    const b=boxes[n.at]
    const tile=map.querySelector('[data-index="'+n.at+'"]')
    const ports=tile.closest('.control-card')?undefined:n.ports
    const outlet=ports?.find(e=>e.kind==='out')
    const dest=outlet?.via&&boxes[outlet.via.at]
    const exit=dest&&dest.x>b.left&&dest.x<b.right?dest.x:b.x
    if(outlet) mark(exit,b.bottom,outlet,2*Math.min(exit-b.left,b.right-exit))
    for(const [i,prev] of n.from.entries()) {
      const a=boxes[prev.at]
      const x=b.left+(i+.5)*(b.right-b.left)/n.from.length
      const start=b.x>a.left&&b.x<a.right?b.x:a.x
      const input=ports?.find(e=>e.kind==='in'&&(e.via?e.via===prev:!i))
      const end=b.top-(input?3:0)
      paths.push('<g data-from="'+prev.at+'" data-to="'+n.at+'">')
      if(Math.abs(a.top-b.top)<2&&Math.abs(a.bottom-b.bottom)<2) {
        trace('M'+a.right+' '+a.y+'H'+b.left,'M'+b.left+' '+a.y+'l-6 -3v6Z')
      } else {
        const rail=x<rect.width/2?-7:rect.width+7
        const bypass=b.top-a.bottom>34&&!(graph.split&&prev.slot==='blank')
        const via=bypass?'H'+rail+'V'+(b.top-8):''
        trace('M'+start+' '+a.bottom+'V'+(a.bottom+7)+via+'H'+x+'V'+end,'M'+x+' '+end+'l-3 -5h6Z')
        if(n.cuts&&b.top-a.bottom>=15) caption(x+6,b.top-3,'1 → '+n.cuts)
      }
      paths.push('</g>')
      if(input) {
        mark(x,b.top,input,(b.right-b.left)/n.from.length)
        const label=tile.querySelector('[data-port="'+n.ports.indexOf(input)+'"]')
        const room=Math.max(0,(tile.clientWidth-label.offsetWidth)/2-4)
        label.style.setProperty('--shift',Math.max(-room,Math.min(room,x-b.x))+'px')
      }
    }
  }
  map.firstElementChild.innerHTML=paths.join('')
  const win=map.closest('.window')
  focusMeterPath(win)
  placeMeterNote(win)
}

function focusMeterPath(win) {
  const note=win.querySelector('.meter-note')
  if(!note||!win.meterGraph) return
  const n=win.meterGraph.nodes.find(n=>n.key===note.dataset.key)
  const near=new Set()
  if(n&&!note.hidden) near.add(n.at)
  for(const g of win.querySelectorAll('.meter-map g')) {
    const a=+g.dataset.from,b=+g.dataset.to
    const on=n&&!note.hidden&&(n.at===a||n.at===b)
    g.classList.toggle('traced',!!on)
    if(on) {near.add(a);near.add(b)}
  }
  for(const tile of win.querySelectorAll('.meter-station')) {
    const i=+tile.dataset.index
    tile.classList.toggle('watched',!!n&&!note.hidden&&i===n.at)
    tile.classList.toggle('distant',near.size>0&&!near.has(i))
  }
}

function inspectMeter(win,n) {
  const note=win.querySelector('.meter-note')
  if(!note||!n) return
  win.meterHidden=false
  delete win.meterDismissed
  win.meterPick=n.key
  win.problemId=n.liveCause?.id
  win.leadId=win.problemId
  note.hidden=false
  const cause=meterNoteCause(n)
  if(note.dataset.key!==n.key||note.dataset.cause!==cause) {
    note.dataset.key=n.key
    note.dataset.cause=cause
    note.innerHTML=meterHilde(state,win.meterGraph,n)
    styleDialogActions(note,win.dataset.kind)
    translateTree(note)
  }
  focusMeterPath(win)
  placeMeterNote(win)
}

function scrollToMeter(win,n) {
  if(!n) return
  inspectMeter(win,n)
  const content=win.querySelector('.content'),head=win.querySelector('.meter-head')
  const tile=content.querySelector('[data-index="'+n.at+'"]')
  if(!tile) return
  const box=tile.getBoundingClientRect()
  const pinned=getComputedStyle(head).position==='sticky'?head.offsetHeight:0
  const center=content.getBoundingClientRect().top+(content.clientHeight+pinned)/2
  content.scrollBy({top:box.top+box.height/2-center,behavior:'instant'})
  tile.focus({preventScroll:true})
  placeMeterNote(win)
}

// These windows share the title button. Control also keeps it as an open-state toggle.
function syncMeterHelp(win,note) {
  const visible=win.dataset.kind==='production'||!!(win.meterHidden&&note?.firstElementChild)
  const title=win.querySelector('.title')
  let button=title.querySelector('[data-action="meterPick:toggle"]')
  if(!visible) {
    // When the observation expires, keep keyboard input in this window.
    if(button&&button===document.activeElement&&(!note||note.hidden)) {
      const next=win.querySelector('[data-action="meterPick:cause"]')||
        title.querySelector('[data-action=windowOptions]')||title.querySelector('[data-hint=recall]')
      next?.focus({preventScroll:true})
    }
    return button?.remove()
  }
  if(!button) {
    title.querySelector('span').insertAdjacentHTML('afterend',
      '<button type="button" data-action="meterPick:toggle">'+hildePortrait('listen')+'</button>')
    button=title.querySelector('[data-action="meterPick:toggle"]')
  }
  const expanded=String(!!note&&!note.hidden)
  const label=tr('Hilde erklärt’s')
  if(button.getAttribute('aria-expanded')!==expanded) button.setAttribute('aria-expanded',expanded)
  if(button.getAttribute('aria-label')!==label) button.setAttribute('aria-label',label)
}

// Keep the evidence outside the scrollable content. On a phone reserve room above
// the title bar and return that space as soon as the player dismisses Hilde.
function placeMeterNote(win) {
  const note=win.querySelector('.meter-note')
  syncMeterHelp(win,note)
  if(!note||note.hidden||note.closest('details:not([open])')||win!==panels.lastElementChild) {
    win.classList.remove('meter-above')
    return
  }

  // On short screens reserve room for a horizontal drag through the centre.
  const box=win.getBoundingClientRect(),gap=20
  const rear=win.previousElementSibling
  const paired=(productionDesk(rear)||rear?.matches('.cartReport,.cart')||rear?.querySelector('.output-goal'))&&!rear.classList.contains('stowed')
  const space=innerWidth-box.right
  const available=paired?space:innerHeight<=490?(innerWidth-box.width)/2:Math.max(space,box.left)
  const width=Math.min(315,available-gap-5)
  const beside=width>=240
  const right=space>=width+gap+5
  note.classList.toggle('beside',beside)
  note.classList.toggle('on-left',beside&&!right)
  note.classList.toggle('above',!beside)
  note.style.width=(beside?width:Math.min(innerWidth-10,Math.max(innerHeight<=420?432:306,box.width)))+'px'
  win.classList.toggle('meter-above',!beside)
  if(!beside) {
    const base=world.parentElement.getBoundingClientRect()
    const title=paired?rear.querySelector('.title').getBoundingClientRect():null
    const above=title?Math.max(deskTop(),title.bottom-base.top):deskTop()
    const live=win.id==='win-constraints'&&!win.days&&innerWidth<460
    const top=above+(live?Math.min(170,Math.round(base.height*.22)):0)+5

    // A compact alarm can leave only 153 px for the note, window title and a tappable row.
    note.style.maxHeight=Math.max(46,base.height-top-(innerHeight<=420?120:183))+'px'
    const offset=top+note.offsetHeight+16
    win.style.setProperty('--meter-top',offset+'px')
    note.style.left=Math.max(5,Math.min(innerWidth-note.offsetWidth-5,box.left))+'px'
    note.style.top=(base.top+top)+'px'
    return
  }
  note.style.maxHeight=(innerHeight-12)+'px'
  const target=win.querySelector('.control-anchor')||(!win.meterPick&&win.querySelector('.control-page .control-picks [aria-pressed=true]'))||win.querySelector('.meter-station.watched')||win.querySelector('.line-pace')||win
  const rect=target.getBoundingClientRect()
  const y=Math.min(box.bottom-22,Math.max(box.top+22,rect.top+rect.height/2))
  const top=Math.max(5,Math.min(Math.max(world.getBoundingClientRect().top+4,y-note.offsetHeight/2),innerHeight-note.offsetHeight-6))
  note.style.left=(right?box.right+gap:box.left-width-gap)+'px'
  note.style.top=top+'px'
  note.style.setProperty('--tip',(y-top-note.clientTop)+'px')
}
document.addEventListener('scroll',event=>{
  if(event.target.matches?.('.production-desk>.content,.cartReport>.content,.cart>.content')) placeMeterNote(event.target.parentElement)
},true)
document.addEventListener('toggle',event=>{
  if(!event.target.matches?.('.meter-note details')) return
  const win=event.target.closest('.window')
  placeMeterNote(win)
  if(coach.tip?.host===win) placeHint()
},true)

function paintLineSheet(s,win,content) {
  win.meterObserver?.disconnect()
  const map=content.querySelector('.meter-map')
  if(!map) return placeMeterNote(win)
  const graph=win.meterGraph
  map.id=win.id+'-map'
  for(const c of map.querySelectorAll('canvas')) {
    const n=graph.nodes[c.parentElement.dataset.index]
    if(n.icon==='order') c.replaceWith(panelIcon('order'))
    else paintFlowStop(c,s,n,n.icon||'truck')
  }
  if(win.dataset.kind==='production') paintControl(s,win)
  win.meterObserver=new ResizeObserver(()=>{
    connectMeters(map,graph)
    drawLineHistory(win)
    if(win.dataset.kind==='production') positionControl(win)
  })
  win.meterObserver.observe(map)
  placeMeterNote(win)
}

registerLocale(`
direkt|direct|direct|diretto|directo|直送|直达
Eingang leer|Input empty|Entrée vide|Ingresso vuoto|Entrada vacía|投入待ち|缺料
Am Limit|At capacity|Au maximum|Al limite|Al límite|能力上限|满负荷
Durchsatz|Throughput|Débit|Resa|Ritmo|生産量|产量
Durchlaufzeit|Flow time|Délai total|Tempo totale|Tiempo total|所要時間|流转时间
Fertigung → Versand|Production → dispatch|Production → expédition|Produzione → spedizione|Producción → envío|生産 → 出荷|生产 → 发货
Nachschub|Resupply|Réassort|Rifornimento|Reposición|補給|补给
Gemeinsam genutzt|Shared|En commun|Condiviso|Compartido|共用|共用
An diese Linie geliefert|Delivered to this line|Livré à cette ligne|Fornito a questa linea|Entregado a esta línea|このラインへの供給|配送至此线
Die Packtische arbeiten zusammen. Ihr Anteil ist geschätzt.|Packing tables work together. Their shares are estimates.|Les tables travaillent ensemble. Leurs parts sont estimées.|I tavoli lavorano insieme. Le quote sono stime.|Las mesas trabajan juntas. Sus aportes son estimaciones.|梱包台は共同で作業します。各台の配分は推定値です。|包装台协同作业。各台占比为估算值。
{0} wartete auf Abholung|{0} waited for pickup|{0} attendait le retrait|{0} attendeva il ritiro|{0} esperaba la recogida|{0}の回収待ち|{0}等候取件
{0} wartete auf den Wagen|{0} waited for the cart|{0} attendait le chariot|{0} attendeva il carrello|{0} esperaba el carro|{0}が台車を待機|{0}等待推车
Noch keine Ladung fertig|No batch ready yet|Lot pas encore prêt|Carico non ancora pronto|Carga aún sin preparar|積荷の準備待ち|尚未凑齐一车
{0} wartete auf Nachschub|{0} waited for supplies|{0} attendait des pièces|{0} attendeva i pezzi|{0} esperaba material|{0}の補給待ち|{0}等候补给
Beide Seiten warteten gleichzeitig|Both ends waited at once|Attente simultanée des deux côtés|Attesa simultanea ai due capi|Espera simultánea en ambos extremos|両端が同時に待機|两端同时等待
Abholung zu spät|Late pickup|Retrait tardif|Ritiro in ritardo|Recogida tardía|回収の遅れ|取件延迟
Zu spät abgeholt und geliefert|Late pickup and delivery|Retrait et livraison tardifs|Ritiro e consegna in ritardo|Recogida y entrega tardías|回収・配達遅延|取送延迟
{0} ansehen|Inspect {0}|Voir {0}|Vedi {0}|Ver {0}|{0}を見る|查看{0}
`)

// Rotate every six game days. A repeat visit or reload keeps the same line.
function meterRemark(s,n,topic) {
  const bank=meterRemarks[topic]
  const offset=Array.from(n.key).reduce((a,c)=>a+c.charCodeAt(0),0)
  return tr(bank[(Math.floor(s.time/6)+offset)%bank.length])
}
const meterRemarks={
  cart:registerLocale(`
Ein Wagen, zwei Warteschlangen. Das schafft sonst nur die Post, Chef.|One cart, two queues. Only the post office can top that, boss.|Un chariot, deux files. Seule la poste fait mieux, patron.|Un carrello, due code. Solo le poste fanno meglio, capo.|Un carro, dos colas. Solo Correos lo supera, jefe.|台車一台で行列が二つ。郵便局も顔負けです、社長。|一辆车排两条队。老板，只有邮局能超过咱们了。
Hier stapelt sich die Arbeit. Drüben stapelt man Däumchen.|Work piles up here. Over there they pile up coffee cups.|Ici on empile les pièces. Là-bas, les tasses de café.|Qui si impilano pezzi. Di là, tazzine.|Aquí se apilan piezas. Allí, tazas de café.|ここは部品の山、向こうは湯飲みの山です。|这边堆零件，那边堆茶杯。
Vorn kein Platz, hinten nichts zu tun. Der Wagen verbindet die beiden Abteilungen.|No room here, no work there. The cart connects the two departments.|Ici pas de place, là-bas rien à faire. Le chariot fait le lien.|Qui manca spazio, là il lavoro. Li collega il carrello.|Aquí falta sitio, allí trabajo. Los une el carro.|こちらは満杯、向こうは手持ち無沙汰。間を取り持つのは台車です。|这头没地方，那头没活干，中间靠小车牵线。
Beide Enden warten auf denselben Herrn. Er hat Räder.|Both ends await the same gentleman. He has wheels.|On attend le même monsieur des deux côtés. Il a des roues.|Aspettano tutti lo stesso signore. Ha le ruote.|Ambos lados esperan al mismo señor. Tiene ruedas.|両端で同じ紳士を待っています。車輪付きの方です。|两头都在等同一位先生。他长着轮子。
Die einen wollen etwas loswerden. Die anderen würden es nehmen. Wir sind fast im Geschäft.|One side wants to sell, the other wants to buy. Almost a deal.|Les uns veulent livrer, les autres recevoir. On touche au but.|Gli uni danno, gli altri prendono. Affare quasi fatto.|Unos quieren dar, otros recibir. Casi hay trato.|渡したい人と受け取りたい人。あと一歩で商談成立です。|一边想送，一边想收，买卖就差一步。
Das Angebot kennt die Nachfrage nur vom Hörensagen.|Supply has only heard rumours of demand.|L’offre ne connaît la demande que de réputation.|L’offerta conosce la domanda solo di fama.|La oferta conoce la demanda solo de oídas.|供給と需要はまだ噂でしか知り合っていません。|供需双方只闻其名，未见其面。
Der Wagen hat zwei Fanclubs. Beide pfeifen.|The cart has two fan clubs. Both are booing.|Le chariot a deux clubs de supporters. Tous deux le sifflent.|Il carrello ha due tifoserie. Entrambe fischiano.|El carro tiene dos aficiones. Ambas pitan.|台車には二組の応援団。どちらも野次を飛ばしています。|小车有两拨粉丝，都在喝倒彩。
Abholen, hinbringen. In der Theorie bereits erledigt, Chef.|Pick up, deliver. On paper we’re done, boss.|Enlever, livrer. Sur le papier, c’est fait, patron.|Ritiro e consegna. Sulla carta è fatta, capo.|Recoger y entregar. En teoría ya está, jefe.|引き取り、配達。書類上はもう完了です、社長。|取货，送货。纸面上已经办妥了，老板。
Der kürzeste Weg zwischen zwei Pausen führt über diesen Wagen.|The shortest route between two breaks goes via this cart.|Le plus court chemin entre deux pauses passe par ce chariot.|La scorciatoia tra due pause passa da questo carrello.|El camino más corto entre dos pausas pasa por este carro.|二つの休憩を結ぶ最短経路はこの台車です。|两场休息之间的最短路线要经过这辆车。
Hinten fehlt genau das, was vorn im Weg steht. Welch ein Zufall.|They need exactly what’s in the way up front. What a coincidence.|Il manque là-bas ce qui gêne ici. Quelle coïncidence.|Là manca ciò che qui ingombra. Che coincidenza.|Allí falta justo lo que aquí estorba. Qué casualidad.|向こうで足りない物がこちらで邪魔に。奇遇ですね。|那边缺的正是这边碍事的。真巧。
`),
  delay:registerLocale(`
Wartezeit ist unser einziger Posten ohne Lieferfrist.|Waiting is the only item we deliver on demand.|L’attente est notre seul article livré sans délai.|L’attesa è l’unico articolo in pronta consegna.|La espera es lo único que entregamos al instante.|待ち時間だけは即納です。|只有等待时间能随叫随到。
Die Uhr lief tadellos. Ich habe sie für eine Prämie vorgeschlagen.|The clock ran perfectly. I put it up for a bonus.|L’horloge a bien marché. J’ai proposé une prime.|L’orologio ha lavorato bene. Gli ho proposto un premio.|El reloj funcionó de maravilla. Lo propuse para una prima.|時計は休まず働きました。賞与を申請しましたよ。|钟表一直在干活，我给它申请了奖金。
Die verlorene Zeit ist wieder da. In der Statistik.|We found the lost time. In the statistics.|On a retrouvé le temps perdu. Dans les statistiques.|Ritrovato il tempo perso. Nelle statistiche.|Encontré el tiempo perdido. En la estadística.|失った時間を見つけました。統計の中に。|丢掉的时间找到了。在统计表里。
Die Buchhaltung fragt, wem wir das Warten berechnen dürfen.|Accounts would like to know who gets the bill for waiting.|La comptabilité demande à qui facturer l’attente.|La contabilità chiede a chi addebitare l’attesa.|Contabilidad pregunta a quién cobrarle la espera.|待ち時間の請求先を経理が聞いています。|财务想知道等待费该找谁收。
Ich habe die Pause gestoppt. Leider nur mit der Uhr.|I clocked the delay. Stopping it costs extra.|J’ai chronométré la pause. Pour l’écourter, c’est en supplément.|Ho misurato la pausa. Ridurla costa extra.|Cronometré la pausa. Acortarla cuesta extra.|休止時間は測りました。短縮は別料金です。|休息时间我量过了。缩短另收费。
Die Wanduhr hatte hier ein dankbares Publikum.|The wall clock had a captive audience here.|La pendule avait un public fidèle.|L’orologio aveva un pubblico affezionato.|El reloj de pared tuvo un público fiel.|掛け時計に熱心な観客がつきました。|墙上的钟有了忠实观众。
Verkaufen wir doch Minuten. Davon hätten wir welche übrig.|Let’s sell minutes. We have some to spare.|Vendons des minutes. Il nous en reste.|Vendiamo minuti. Ne avanzano.|Vendamos minutos. Nos sobran.|余った時間を切り売りしましょうか。|要不卖时间吧，这儿有多的。
Der Stillstand hat sich ordentlich eingestempelt.|The delay clocked in right on time.|L’arrêt a bien pointé à l’heure.|La sosta ha timbrato puntuale.|El parón fichó puntual.|停止時間もきちんと出勤打刻しました。|停工倒是准时打了卡。
Das Warten hat sich bezahlt gemacht. Für den Kaffeehändler.|The wait paid off. For the coffee merchant.|L’attente a rapporté. Au marchand de café.|L’attesa ha reso. Al torrefattore.|La espera dio beneficios. Al vendedor de café.|待った甲斐がありました。コーヒー屋さんには。|等待有了回报。对卖咖啡的人来说。
Unsere Geduld ist geprüft. Jetzt prüfen wir den Betrieb.|Patience tested. Time to inspect the works.|Patience vérifiée. Passons à l’atelier.|Pazienza collaudata. Ora tocca al reparto.|Paciencia comprobada. Ahora toca el taller.|忍耐力は検査済み。次は現場です。|耐心检验完毕，现在查车间。
`),
  normal:registerLocale(`
Volle Regale applaudieren nicht an der Kasse.|Full shelves don’t ring the till.|Des étagères pleines ne font pas sonner la caisse.|Gli scaffali pieni non fanno suonare la cassa.|Las estanterías llenas no hacen sonar la caja.|棚を満たしてもレジは鳴りません。|货架再满，收银机也不会响。
Ich zähle Stücke. Die Direktion zählt gern schon das Geld.|I count units. Management prefers counting the money in advance.|Je compte les pièces. La direction compte déjà l’argent.|Conto i pezzi. La direzione conta già i soldi.|Yo cuento piezas. Dirección ya cuenta el dinero.|私は個数を、重役はもうお金を数えています。|我数件数，领导已经在数钱了。
Ein Monatswert. Drei Meinungen. Die Sitzung kann beginnen.|One monthly figure. Three opinions. Let’s start the meeting.|Un chiffre mensuel. Trois avis. Ouvrons la séance.|Un dato mensile. Tre pareri. Apriamo la seduta.|Un dato mensual. Tres opiniones. Empieza la reunión.|月の数字は一つ、意見は三つ。会議を始めましょう。|一个月度数字，三种意见。开会吧。
Der Kunde bestellt selten halbe Erfolge.|Customers seldom order half a success.|Le client commande rarement une demi-réussite.|Il cliente ordina di rado mezzi successi.|El cliente rara vez pide éxitos a medias.|お客様は半分の成功をめったに注文しません。|客户很少订购一半的成功。
Ich habe nachgezählt. Dem Bleistift geht es gut.|I counted twice. The pencil is fine.|J’ai recompté. Le crayon se porte bien.|Ho ricontato. La matita sta bene.|Volví a contar. El lápiz está bien.|数え直しました。鉛筆は無事です。|我又数了一遍。铅笔安然无恙。
Die Zahlen sind nüchtern. Wenigstens die.|The figures are sober. At least they are.|Les chiffres sont sobres. Eux, au moins.|I dati sono sobri. Almeno loro.|Las cifras están sobrias. Ellas al menos.|数字はしらふです。少なくとも数字は。|数字很清醒。至少数字是。
Die Kapazität ist eine Einladung. Keine Bestellung.|Capacity is an invitation, not an order.|La capacité est une invitation, pas une commande.|La capacità è un invito, non un ordine.|La capacidad es una invitación, no un pedido.|能力は招待状です。注文書ではありません。|产能是请柬，可不是订单。
Mein Rechenschieber lässt grüßen.|My slide rule sends its regards.|Ma règle à calcul vous salue.|Il mio regolo calcolatore la saluta.|Mi regla de cálculo le manda saludos.|計算尺からよろしくとのことです。|我的计算尺向您问好。
Am Ende zählt, was das Tor verlässt. Den Chef ausgenommen.|What leaves the gate counts. Except the boss.|On compte ce qui sort du portail. Sauf le patron.|Conta quello che esce. Capo escluso.|Cuenta lo que sale por la puerta. Salvo el jefe.|門を出た分を数えます。社長は除きます。|出了厂门的才算。老板除外。
Der Durchschnitt trägt keine Arbeitskleidung.|The average never wears overalls.|La moyenne ne porte pas de bleu de travail.|La media non indossa la tuta.|El promedio no lleva mono.|平均値は作業着を着ません。|平均数可不穿工装。
`)
}

// Station bars share the longest measured stay. The end-to-end clock has its own
// denominator because a pair of presses or two suppliers can run in parallel.
function flowTimeSheet(g,win,gauge) {
  const scale=Math.max(...g.nodes.map(n=>n.flow?.time||0))
  const days=tr('Tage')
  const labels=['Bearbeitung','Transport','Wartezeit']
  const number=v=>Number.isFinite(v)?v.toLocaleString(languageTags[language],{minimumFractionDigits:1,maximumFractionDigits:1}):'—'
  const fill=(kind,v,total)=>'<i class="stay-'+kind+'" style="width:'+(total?100*v/total:0)+'%"></i>'
  const summary=g.flow
  const amounts=summary?[summary.parts[1],summary.parts[2],summary.parts[0]]:[]
  const end=g.ship.key.endsWith(':store')?'Eigenbedarf':'Versand'
  const head='<section class="stay-total"><div>'+tr('Wareneingang')+' → '+tr(end)+
    '<strong>Ø '+number(summary?.time)+' '+days+'</strong></div>'+
    (summary?'<div class="stay-stack">'+amounts.map((v,i)=>fill(i,v,summary.time)).join('')+'</div>':
      '<small>'+tr('Noch kein vollständiger Weg erfasst')+'</small>')+
    '<div class="stay-key">'+labels.map((label,i)=>'<span><i class="stay-'+i+'"></i>'+tr(label)+
      (summary?'<b>'+number(amounts[i])+' '+days+'</b>':'')+'</span>').join('')+'</div>'+gauge+'</section>'+
    '<div class="stay-ruler"><b>Ø '+tr('je Station')+'</b>'+
      (scale?'<span><i>0</i><i>'+meterNumber(scale/2)+'</i><i>'+number(scale)+'</i></span>':'')+'<b>'+days+'</b></div>'
  const tile=n=>{
    const f=n.flow,open=win.flowDetail===n.key
    const name=meterTitle(n),kind=[2,0,1,2]
    const bar=f?f.parts.map((v,i)=>fill(kind[i],v,scale)).join(''):''
    let details=''
    if(open) {
      const captions=[f?.parts[1]?'Vor der Bearbeitung':'Wartezeit',...labels.slice(0,2),'Bis zur Abholung']
      const items=f?f.parts.map((v,i)=>v>1e-7?'<span><i class="stay-'+kind[i]+'"></i>'+tr(captions[i])+
        '<b>'+number(v)+' '+days+'</b></span>':'').join(''):''
      details='<span class="stay-details">'+(items||(f?tr('Direkte Übergabe'):tr('Noch keine Übergabe erfasst')))+'</span>'
    }
    const classes=(n.branch?' branch':'')+(name.length>23?' long-label':'')
    return '<button class="meter-station'+classes+'" data-index="'+n.at+'" data-action="meterPick:'+n.at+'" aria-expanded="'+open+'">'+
      '<canvas></canvas><strong>'+name+(n.shared?'<sup>*</sup>':'')+'</strong>'+
      '<span class="meter-track"><span class="stay-track">'+bar+'</span><span class="meter-amount">'+number(f?.time)+'</span></span>'+details+'</button>'
  }
  return meterTree(g,head,tile)
}

registerLocale(`
je Station|per station|par poste|per stazione|por estación|工程別|每个工位
Vor der Bearbeitung|Before processing|Avant traitement|Prima della lavorazione|Antes del proceso|加工前|加工前
Bis zur Abholung|Awaiting pickup|Avant enlèvement|Fino al ritiro|Hasta la recogida|引き取り待ち|等待取货
Noch kein vollständiger Weg erfasst|No complete journey recorded yet|Aucun trajet complet enregistré|Nessun percorso completo registrato|Aún no hay recorridos completos|全工程の記録はまだありません|尚无完整流程记录
Noch keine Übergabe erfasst|No handover recorded yet|Aucun transfert enregistré|Nessun passaggio registrato|Aún no hay entregas registradas|受け渡しの記録はまだありません|尚无交接记录
Direkte Übergabe|Immediate handover|Transfert immédiat|Passaggio immediato|Entrega directa|即時受け渡し|直接交接
`)
