'use strict'

// Collapse the marked pickup and drop-off stops into one cart. Keep distinct physical machines,
// including two installations of the same kind or two benches drawing from the same buffer.
function drumNetwork(s,graph) {
  const nodes=new Map(),edges=[]
  function station(n) {
    const id=n.stock!=null?'stock:'+n.stock:n.name==='Stapler'?'lift':n.point===sideGate?'sideGate':n.id
    if(!nodes.has(id)) nodes.set(id,{id,name:n.name,machine:n.machine,at:n.point,supplies:n.supplies,from:[],to:[]})
    return nodes.get(id)
  }
  for(const n of graph.nodes) station(n)
  for(const l of graph.links) {
    const a=station(l.from),b=station(l.to)
    if(a===b||a.to.includes(b)) continue
    a.to.push(b)
    b.from.push(a)
    edges.push([a,b])
  }

  const cart=nodes.get('cart')
  if(cart) cart.machine=s.cart
  return {nodes,edges}
}

// A diagram always shows today's connections. The report of the last month is kept separate.
function drumView(s,prior,network=false,scope=0) {
  const l=scope>0?s.lines.find(l=>l.id===scope):null
  const machine=l&&lineMachine(s,l.id)
  const graph=drumNetwork(s,machineFlow(s,machine||s.cart,network&&scope===-1))
  const id={feed:s.finishRun?'obj:'+s.objects.indexOf(activeFinisher(s)):'press0',cart:'cart',pack:'table0',lift:'lift'}[paceSetter(s)]
  const drum=graph.nodes.get(machine?'obj:'+s.objects.indexOf(machine):id)||graph.nodes.values().next().value
  const shared=[...graph.nodes.values()].find(n=>n.to.length>1&&n.to.some(child=>child.machine?.lineId))
  const node=network&&scope===-1&&shared||drum
  return {flow:true,stage:paceSetter(s),drum,graph,node,rows:[],index:0,prior,network,scope,all:false,
    revision:s.revision,job:s.job,product:s.product,contracts:s.lines.map(l=>l.id+'-'+l.product+'-'+!!l.remaining).join()}
}

// The line has four shared gates. Both packing benches use the same release queue.
function drumStage(n) {
  if(n.id==='cart'||n.id==='lift') return n.id
  if(n.id.startsWith('table')) return 'pack'
  if(n.id.startsWith('press')||n.machine&&isFinisher(n.machine.type)&&!n.machine.lineId) return 'feed'
}

function drumCandidates(v) {
  return [...v.graph.nodes.values()].filter(n=>!n.machine?.removed&&drumStage(n))
}

function paceControls(s) {
  const record=monthlyRestriction(s)
  const basis=s.paceStation?'Fest eingestellt':record?'Meiste Bremszeit':'Aktuelle Lage'
  const proof=record&&(s.paceStation?record.stage!==s.paceStation&&tr('Gemessener Engpass')+' · '+tr(stages[record.stage].name):
    delaySummary(record.observed,record.seconds))
  const detail=proof?'<div class="pace-proof">'+proof+'</div>':''
  const toggle=(id,label,active)=>'<button data-action="pace:'+id+'" aria-pressed="'+active+'">'+
    (active?'✓ ':'')+tr(label)+'</button>'
  return '<div class="drum-choice"><div><b>Taktgeber wählen</b><small>'+tr(basis)+'</small></div>'+
    toggle('auto','Automatik',!s.paceStation)+toggle('pick','Selbst auswählen',!!s.paceStation)+'</div>'+detail
}

function pickPaceSheet(s,v) {
  const nodes=drumCandidates(v)
  const tiles=stageKeys.map(id=>{
    const station=nodes.find(n=>drumStage(n)===id)
    if(!station) return ''
    const here=s.paceStation===id
    const name=tr(id==='pack'&&mainTables(s).length>1?'Alle Packtische':stages[id].name)
    return '<button data-action="pace:'+id+'" aria-pressed="'+here+'"><canvas data-stop="'+station.id+
      '" aria-hidden="true"></canvas><span>'+(here?'✓ ':'')+name+'</span></button>'
  })
  return '<section class="floor-report drum-sheet"><div class="drum-head"><strong>Taktgeber wählen</strong>'+
    button('Abbrechen','pace:cancel')+'</div><p class="pick-note">Wähle die Station hier oder in der Halle. Sie gibt den Takt für die ganze Stufe vor.</p>'+
    '<div class="drum-pick">'+tiles.join('')+'</div></section>'
}

function choosePace(s,win,id,pin) {
  const v=win?.review
  if(id==='pick'||id==='cancel') {
    if(!v?.graph) return
    v.picking=id==='pick'
  } else {
    if(id==='auto') delete s.paceStation
    else if(stageKeys.includes(id)) s.paceStation=id
    else return
    if(!v?.graph) return updateUI(true)
    v.picking=false
    if(pin) {
      // Keep the actual workstation the player tapped in the middle of the diagram.
      v.stage=id
      v.drum=pin
    }
    v.node=v.drum
  }
  panels.layoutKey=null
  updateUI(true)
  const content=win.querySelector('.content')
  content.scrollTop=0
  content.querySelector(v.picking?'.drum-pick button':'[data-action="pace:'+(id==='auto'?'auto':'pick')+'"]')?.focus({preventScroll:true})
  frameMachine(s,true)
  projectCamera()
  sceneDirty=true
}

// A marker or the visible object itself can be tapped. Ignore passers-by and unrelated equipment.
function pickDrumObject(s,win,hit) {
  if(!win?.review?.picking) return false
  const id=hit?.drum||hit?.id
  const n=drumCandidates(win.review).find(n=>id==='drum:'+n.id||id===n.id)
  if(n) choosePace(s,win,drumStage(n),n)
  return true
}

function drumPoint(s,n) {
  if(n.id==='cart') return cartPoint(s)
  if(n.id==='lift') {
    const {x,y}=liftPosition(s)
    return [x,y]
  }
  return n.at
}

function drumFocus(s,win,id) {
  // Summary tiles identify physical stations, while the graph resolves its own node IDs on entry.
  if(win?.deskTab==='summary') {
    const machine=reviewEquipment(s,id)
    const scope=machine?.lineId||0
    win.flowFocus={scope,id,machine,all:false}
    return turnDesk(s,win,'flow',scope,0)
  }
  const v=win?.review
  if(!v?.graph) return
  if(id==='all') v.all=!v.all
  else if(id==='home') v.node=v.drum
  else if(v.graph.nodes.has(id)) {
    const n=v.graph.nodes.get(id)
    if(n===v.node) {
      if(n.id==='sideGate') return openPanel('shipping')
      if(n.machine) return openStation(s,n.machine)
      if(n.id==='lift') return openPanel('shipping')
      if(n.id.startsWith('stock:')) return openSupply(+n.id.slice(6))
      return openPanel('order')
    }
    v.lesson=0
    v.node=n
  }
  panels.layoutKey=null
  updateUI(true)
  frameMachine(s,true)
  projectCamera()
  sceneDirty=true
}

// The choice applies to a whole packing stage, regardless of which table was clicked.
function drumGroup(v) {
  if(v.network||v.node!==v.drum||v.stage!=='pack') return [v.node]
  return drumCandidates(v).filter(n=>drumStage(n)==='pack')
}

function drumNodes(v) {
  if(v.picking) return drumCandidates(v)
  return v.all?[...v.graph.nodes.values()]:[...v.node.from,...drumGroup(v),...v.node.to]
}

// The desk and the machine inspector use the same direction, fork and card spacing.
function drumColumn(cards,name,side,stock='') {
  return '<div class="drum-side '+side+'"><b>'+name+'</b>'+
    '<div>'+(cards.join('')||'<span>—</span>')+
    (side==='here'?'':drumJunction(cards.length,side==='in'))+'</div>'+stock+'</div>'
}

// A shared feed stays a single arrow up to the fork, even for several identical machines.
function drumJunction(size,left) {
  if(!size) return ''
  const y=i=>(i+.5)*100/size
  const head=(x,r)=>'M'+(x-6)+' '+(r-4)+'l6 4 -6 4'
  let d='M1 50H25'
  if(size>1) {
    d=(left?'M12 50H25':'M1 50H12')+'M12 '+y(0)+'V'+y(size-1)
    for(let i=0;i<size;i++) d+=(left?'M1 ':'M12 ')+y(i)+(left?'H12':'H25')+(left?'':head(25,y(i)))
  }
  if(left||size===1) d+=head(25,50)
  return '<svg class="drum-wire" aria-hidden="true" viewBox="0 0 26 100" preserveAspectRatio="none">'+
    '<path d="'+d+'" stroke="#253a43" stroke-width="2" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'
}

// The rope is the instruction to release more work. It does not carry any material.
function drumRope() {
  const d='M 150 1 V 7 Q150 15 142 15 H58 Q50 15 50 7V2'
  return '<svg aria-hidden="true" class="drum-rope" viewBox="0 0 300 20" preserveAspectRatio="none" fill="none">'+
    '<path d="'+d+'" stroke="#733f23" stroke-width="5"/><path d="'+d+'" stroke="#f1a045" stroke-width="3"/>'+
    '<path d="'+d+'" stroke="#ffe483" stroke-width="3" stroke-dasharray="2 4"/>'+
    '<path d="M44 7 50 0 56 7Z" stroke="#733f23" fill="#ffb135"/></svg>'
}

function drumRemark(s,v) {
  if(v.drum.id!=='cart'||!s.job||v.node!==v.drum) return ''
  const row=floorReview(s,s.presses[1]).find(r=>r.scene.id==='cart'&&r.scene.product===s.product&&r.role==='back')
  const w=employee(s,1)
  if(!row||!w) return ''
  return '<div class="floor-quote drum-remark"><div class="review-person">'+personnelFace(w)+'<small>'+properName(w.name)+'</small></div>'+
    '<p>„'+tr('Chef, Sie können mir gerne eine schnellere {0} kaufen. Dann warte ich noch schneller auf den Wagen.').replace('{0}',tr(s.presses[1].name))+'“</p></div>'
}

// Hilde teaches in the same window. No purchase, production change or tutorial progress is implicit.
function drumLesson(win,key) {
  const v=win?.review
  if(!v?.graph||!['start','prev','next','done'].includes(key)) return
  const i=key==='start'?1:key==='done'?0:Math.min(4,Math.max(1,v.lesson+(key==='next'?1:-1)))
  v.lesson=i
  panels.layoutKey=null
  updateUI(true)
  const content=win.querySelector('.content')
  content.scrollTop=0
  content.querySelector('[data-action="drumLesson:'+(i===0?'start':i===4?'done':'next')+'"]')?.focus({preventScroll:true})
  frameMachine(state,true)
  projectCamera()
  sceneDirty=true
}

function drumClass(s,v,diagram,history,signal) {
  const i=v.lesson
  const title=['','Die Trommel','Der Puffer','Das Seil','Hildes Buchtipp'][i]
  const face=['','listen','worry','brow','laugh'][i]
  const isCart=v.drum.id==='cart'
  const start=s.paceStation?'Sie haben den Takt vorgegeben, Chef. Ob sich die Engpässe daran halten, steht im nächsten Kapitel.':isCart&&v.node.to.length===2?
    'Der Wagen gibt den Takt vor. Sie können einen dritten Packtisch kaufen, Chef. Dann warten drei auf den Wagen.':
    'Der Engpass gibt den Takt vor. Wenn alle anderen doppelt so schnell arbeiten, bekommen wir vor allem höhere Stapel.'
  const buffer=s.paceStation?'Vor dem gewählten Taktgeber halten wir Teile bereit. Der echte Engpass hält sich womöglich woanders auf. Der hat ja keine Stechuhr.':isCart?'Vor dem Wagen halten wir Teile bereit. Sonst fährt er die ganze Strecke für eine Ladung Luft.':
    'Ein kleiner Vorrat vor dem Engpass fängt Verspätungen ab. Wir bezahlen die Maschine fürs Arbeiten, nicht fürs Warten.'
  const rope=s.paceStation?'Wenn der gewählte Taktgeber Teile abnimmt, darf vorne nachgelegt werden. Das Seil existiert nur auf dem Papier. Genau wie mein freier Freitag.':
    'Wenn der Engpass etwas abnimmt, darf vorne nachgelegt werden. Das Seil ist gedacht. Das echte hat die Gewerbeaufsicht entfernt.'
  const joke=year(s)<1994?'Hey Chef, das Buch hier. Da steht drin, wie man Lagerbestände abbaut. Ich hab gleich hundert bestellt.':
    'Hey Chef, das Buch hier. Alle warten, bis Sie’s ausgelesen haben. Wenn Sie beim Kapitel über Engpässe sind, denken Sie mal drüber nach.'
  const measured=monthlyRestriction(s)
  const chosen=i===1&&s.paceStation&&measured?'<small>'+tr('Gemessener Engpass')+' · '+tr(stages[measured.stage].name)+'</small>':''
  const alternative=i===3&&(!s.productionMode||s.productionMode==='push')?'<b>'+tr('Vorschau')+' · '+tr(productionModes.rope)+'</b>':''
  const line=[null,start,buffer,rope,joke][i]
  const chapter=i===4?tr('Reklame'):'Theory of Constraints · '+['','Drum','Buffer','Rope'][i]
  const badge='<div class="drum-head"><strong>'+title+'</strong><small translate="no">'+chapter+'</small></div>'
  const note='<div class="hilde-speech drum-guide">'+hildePortrait(face)+'<div><strong>Hilde Band</strong>'+
    '<p>„'+tr(line)+'“</p></div></div>'

  // The supplied link points to the English edition on Amazon.de in every game language.
  const book='<div class="drum-book"><div translate="no"><b>The Goal</b><small>Eliyahu M. Goldratt &amp; Jeff Cox</small></div>'+
    '<a href="https://link.amazon/B0bUpmN90" target="_blank" rel="sponsored noopener noreferrer" aria-describedby="book-commission">'+
    'Amazon.de ↗<span>Englische Ausgabe</span></a></div>'+
    '<small id="book-commission">Beim Kauf über diesen Link ist eine Provision möglich.</small>'
  const shortcut=readingShortcut(s,measured?.stage)
  const practical=shortcut||button('Engpässe','floorTab:issues')
  const step=i===4?practical:diagram+chosen+(i===2?history:i===3?alternative+drumRope()+signal:'')
  const prev=i>1?button('Zurück','drumLesson:prev'):''
  const next=i<4?button(['','Der Puffer','Das Seil','Hildes Buchtipp'][i],'drumLesson:next'):
    button(s.hilde?.reading?.length?readingLabel(s):'Weiterlesen','drumRead:open')
  return '<section class="floor-report drum-sheet lesson step-'+i+'">'+badge+step+note+(i===4?book:'')+'</section>'+
    group(prev,next,button('Fertig','drumLesson:done'))
}

function drumSheet(s,win) {
  let v=win.review
  if(v.revision!==s.revision||v.product!==s.product||v.job!==s.job||v.stage!==paceSetter(s)||v.contracts!==s.lines.map(l=>l.id+'-'+l.product+'-'+!!l.remaining).join()) {
    const old=v
    win.review=v=drumView(s,old.prior,old.network,old.scope)
    v.all=old.all
    const same=v.job===old.job&&v.product===old.product
    v.picking=old.picking&&same
    if(same&&s.paceStation===old.stage) {
      const pin=v.graph.nodes.get(old.drum.id)
      if(pin&&!pin.machine?.removed&&drumStage(pin)===v.stage) v.node=v.drum=pin
    }
    v.lesson=old.lesson
    if(old.network||old.node!==old.drum) v.node=v.graph.nodes.get(old.node.id)||v.drum
  }
  if(v.picking) return pickPaceSheet(s,v)
  const {node,drum,all}=v
  const home=!v.network&&node===drum
  const stage=paceSetter(s)
  const mode=s.productionMode||'push'
  const paced=mode!=='push'
  const centers=drumGroup(v)
  const role=n=>centers.includes(n)?'here':node.from.includes(n)?'in':'out'
  const cell=n=>'<button class="stop '+role(n)+(home&&centers.includes(n)?' beat':'')+'" data-action="drumNode:'+n.id+'">'+
    '<canvas aria-hidden="true"></canvas><span>'+n.name+'</span></button>'
  const diagram='<div class="drum-graph">'+drumColumn(node.from.map(cell),'Zulauf','in')+
    drumColumn(centers.map(cell),home?'Taktgeber':'Auswahl','here')+drumColumn(node.to.map(cell),'Abnehmer','out')+'</div>'
  const title=stage==='pack'&&mainTables(s).length>1?'Alle Packtische':stages[stage].name

  // The return arrow is permission to release upstream work, never a second material path.
  const text=stage==='feed'?'Die Fertigung holt Nachschub aus dem Lager.':stage==='cart'?
    'Erst nachlegen, wenn der Wagen Teile abholt.':stage==='pack'?
    'Erst nachlegen, wenn der Packtisch Teile nimmt.':'Erst nachlegen, wenn der Stapler Ware abholt.'
  const signal='<div class="rope-note"><span>'+text+'</span></div>'
  if(v.lesson) {
    const history=v.lesson===2?stockHistory(s,stage,null,paced?reserveOptions(s).goal:undefined):''
    return drumClass(s,v,diagram,history,signal)
  }
  const back=home||v.network?'':button('Zum Taktgeber','drumNode:home')
  const toggle='<button data-action="drumNode:all" data-intent="filter" aria-pressed="'+all+'">Alle Wege</button>'
  const reading=s.hilde?.reading?.length
  const ask=home?'<button class="ask-drum" data-action="'+(reading?'drumRead:open':'drumLesson:start')+'">'+
    hildePortrait(reading?'proud':'listen')+'<span>'+(reading?readingLabel(s):'Hilde erklärt’s')+'</span></button>':''
  const head='<div class="drum-head"><div class="guide-name"><strong>'+(home?title:node.name)+'</strong><small>'+
    (home?productionModes[mode]:'Direkte Verbindungen')+'</small></div>'+ask+'</div>'

  // A compact line connects its two stations directly, with no separate cart node.
  const route=node.id==='cart'?0:node.machine?.lineId
  const drivers=route==null?[]:lineDrivers(s,route)
  const controls=home&&s.job?productionSwitch(s)+paceControls(s):''
  const release=!home?'':paced?(stage==='feed'?'':drumRope())+signal+reserveChoice(s):
    '<div class="rope-note">'+tr(releaseHint(mode))+'</div>'+stockHistory(s,stage)
  return '<section class="floor-report drum-sheet">'+head+controls+diagram+
    (route!=null&&drivers.length!==1?driverRows(s,route,null,drivers):'')+release+'</section>'+
    group(toggle,back)+(v.network?'':drumRemark(s,v))
}

function paintDrumSheet(s,win,content) {
  for(const canvas of content.querySelectorAll('.drum-graph canvas,.drum-pick canvas')) {
    const id=canvas.dataset.stop||canvas.parentElement.dataset.action.slice(9)
    const n=(win.review?.graph?.nodes||win.stationStops).get(id)
    if(n.machine) stationPortrait(canvas,s,n.machine)
    else {
      const prior=ctx
      canvas.width=166
      canvas.height=142
      setup(canvas.getContext('2d'))
      ctx.translate(83,100)
      if(id==='lift') forklift(s,{...liftPosition(s),x:0,y:0})
      else if(id==='cost') {
        spinningMark(-22,-17,.1,3)
        spinningMark(20,0,.98,3.8)
        moneyStar(41,-29,11)
      } else if(n.part) {
        ctx.scale(2,2)
        partBundle(n.part,4)
      } else if(id.startsWith('stock:')) {
        ctx.translate(0,-29)
        ctx.scale(1.7,1.7)
        receivingPallet()
        at(.41,.415,.13,()=>materialLot(+n.id.slice(6)))
      }
      else freightTruck(0,0,144,year(s),{n:0})
      setup(prior)
    }
  }
}

const drumTints={in:'#ffce68',out:'#8be4f3',here:'#8de1c0',beat:'#ff924e',faint:'#b0bdc9'}
function drumFloor(s,v) {
  const points=new Map()
  const centers=drumGroup(v)
  for(const n of drumNodes(v)) {
    const [x,y]=drumPoint(s,n)
    const main=v.picking?drumStage(n)===v.stage:centers.includes(n)
    const role=main?'here':v.picking?'out':v.node.from.includes(n)?'in':v.node.to.includes(n)?'out':'faint'
    const color=!v.network&&(v.picking?main:main&&v.node===v.drum)?drumTints.beat:drumTints[role]
    const size=n.machine?.w||1.35
    if(role!=='faint') {
      tile(x-size/2,y-size/2,.035,size,size,color+'90',ink,5/camera.scale)
      tile(x-size/2,y-size/2,.035,size,size,null,color,3/camera.scale)
    }
    points.set(n,{n,id:n.id,x,y,point:iso(x,y,.23),main,role,color})
  }
  return {review:v,points:[...points.values()],byNode:points}
}

// Draw each shared trunk once. The forks point towards the consumers, even when the station is on the left.
function drawDrumLinks({review:v,byNode}) {
  const origin=byNode.get(v.node).point
  const k=1/camera.scale
  const arrow=(start,end,color,faint=false)=>{
    const [x,y]=start,[u,w]=end
    const len=Math.hypot(u-x,w-y)/k
    if(len<5) return
    local(x,y,()=>{
      ctx.rotate(Math.atan2(w-y,u-x))
      ctx.scale(k,k)
      line([0,0,len,0],ink,faint?4:8)
      line([0,0,len,0],color,faint?2:4.5)
      if(len<20) return
      const m=len*.6,r=Math.min(len*.24,faint?4:8)
      poly([m+r,0,m-r,-r,m-r*.61,0,m-r,r],color,ink,faint?1:1.75)
    })
  }
  const group=drumGroup(v)
  if(v.all) {
    ctx.save()
    ctx.globalAlpha=.72
    for(const [a,b] of v.graph.edges) {
      if(!group.includes(a)&&!group.includes(b)) arrow(byNode.get(a).point,byNode.get(b).point,drumTints.faint,true)
    }
    ctx.restore()
  }
  function fork(list,tint,inbound) {
    if(!list.length) return
    const ends=list.map(n=>byNode.get(n).point)
    const mid=origin.map((a,i)=>a+(ends.reduce((t,p)=>t+p[i],0)/ends.length-a)*.53)
    const emit=(a,b)=>inbound?arrow(b,a,tint):arrow(a,b,tint)

    // Leave space between the incoming and outgoing arrows when the trolley doubles back.
    if(!inbound&&ends.length>1) for(const n of v.node.from) {
      const [x,y]=byNode.get(n).point
      const ax=x-origin[0],ay=y-origin[1],length=Math.max(1,Math.hypot(ax,ay))
      const side=((mid[1]-origin[1])*ax-(mid[0]-origin[0])*ay)/length
      if(Math.abs(side)>40*k||(mid[0]-origin[0])*ax+(mid[1]-origin[1])*ay<=0) continue
      const move=((side>=0?1:-1)*40*k-side)/length
      mid[0]-=ay*move
      mid[1]+=ax*move
      break
    }
    const shared=ends.length>1&&ends.every(p=>(p[0]-mid[0])*(mid[0]-origin[0])+(p[1]-mid[1])*(mid[1]-origin[1])>0)
    if(shared) emit(origin,mid)
    for(const end of ends) emit(shared?mid:origin,end)
    if(shared) dot(...mid,5*k,tint,ink,2*k)
  }
  if(group.length>1) {
    for(const n of group) {
      const pin=byNode.get(n).point
      for(const input of n.from) arrow(byNode.get(input).point,pin,drumTints.in)
      for(const output of n.to) arrow(pin,byNode.get(output).point,drumTints.out)
    }
  } else {
    fork(v.node.from,drumTints.in,true)
    fork(v.node.to,drumTints.out,false)
  }
  for(const p of byNode.values()) {
    const r=p.main?9:p.role==='faint'?4:6
    dot(...p.point,r*k,p.color,ink,2*k)
    if(p.main) dot(...p.point,3*k,ink,null)
  }
}

function drawDrumMarks(heat) {
  const {review:v,points}=heat
  shadeMap(shade=>{
    shade.translate(camera.x,camera.y)
    shade.scale(camera.scale,camera.scale)
    for(const p of points) if(p.role!=='faint') spotlight(shade,p.point[0],p.point[1]-34,110,117,.48)
  },'#10263caa')
  if(v.picking) {
    for(const p of points) dot(...p.point,8/camera.scale,p.color,ink,2/camera.scale)
  } else drawDrumLinks(heat)
  ctx.save()
  ctx.font='bold 14px "Trebuchet MS",sans-serif'
  const {scale}=camera
  const k=Math.max(.82,Math.min(1,scale))
  const room=flowRoom(panels.lastElementChild)
  const shelf=notificationShelf.hidden?null:notificationShelf
  const placed=[],labels=[]
  const pins=points.filter(p=>p.role!=='faint')
  const screen=p=>[p.point[0]*scale+camera.x,p.point[1]*scale+camera.y]
  const avoid=pins.map(screen)
  const links=v.picking?[]:[...v.node.to,...v.node.from].map(n=>screen(heat.byNode.get(n)))
  const [ox,oy]=v.picking?[0,0]:screen(heat.byNode.get(v.node))
  const paths=links.flatMap(([a,b])=>Array.from({length:9},(_,i)=>[a+(ox-a)*(i+1)/10,b+(oy-b)*(i+1)/10]))
  const lowest=Math.max(...avoid.map(a=>a[1]))
  const rank=p=>p.main?2:screen(p)[1]===lowest?1:0

  // Keep the fork readable on narrow displays. Prefer the side of the station away from the links.
  for(const p of [...points].sort((a,b)=>rank(b)-rank(a))) {
    const {id,n,main,role,color}=p
    const label=tr(n.name)
    const hit={id:'drum:'+id,summary:label,detail:tr(v.picking?'Wählt diese Stufe als Taktgeber. Der Produktionsmodus bleibt gleich.':main?'Öffnet die Station in der laufenden Fabrik.':'Zeigt Zulauf und Abnehmer.')}
    const [u,w]=p.point,r=(v.picking?22:16)/scale
    hits.push({...hit,u:u-r,v:w-r,w:r*2,h:r*2,marker:1})
    if(role==='faint') continue
    const width=Math.min(180,45+ctx.measureText(label).width),half=width*k/2
    const [x,y]=screen(p)
    if(x<room.left-10||x>room.right+10||y>room.bottom+20||y<room.top-15) continue
    const low=y===lowest
    const top=y-Math.max(58,scale*86)
    const bottom=Math.min(room.bottom-23,y+Math.max(34,scale*46))
    let stamp
    for(const shift of [0,-1,1,-2,2]) for(const dy of [0,36,-36,72,-72]) for(const q of low?[bottom,top]:[top,bottom]) {
      const px=Math.max(room.left+half,Math.min(room.right-half,x+shift*half*1.45))
      const py=q+dy
      if(py-23<room.top||py+23>room.bottom) continue
      if(shelf&&px+half>shelf.offsetLeft&&py-24<shelf.offsetTop+shelf.offsetHeight) continue
      if(placed.some(([a,b,r])=>Math.abs(a-px)<r+half+4&&Math.abs(b-py)<37*k)) continue
      if(avoid.some(([a,b])=>Math.abs(a-px)<half+5&&Math.abs(b-py)<29*k)) continue
      const cuts=paths.some(([a,b])=>Math.abs(a-px)<half&&Math.abs(b-py)<20*k)
      const score=(cuts?130:0)+Math.abs(dy)+Math.abs(px-x)*.68+((q===bottom)!==low?20:0)
      if(!stamp||stamp.score>score) stamp={px,py,score}
    }
    if(!stamp) continue
    const {px,py}=stamp
    placed.push([px,py,half])
    const a=(px-camera.x)/scale,b=(py-camera.y)/scale
    const symbol=v.picking?(main?'beat':'◆'):!v.network&&main&&v.node===v.drum?'beat':main?'◆':role==='in'?'↘':'↗'
    if(px!==x||Math.abs(py-y)>105) line([a,b,u,w],color,1.25/scale)
    local(a,b,()=>{
      ctx.scale(k/scale,k/scale)
      drawReviewStamp({color,symbol,label,below:py>y},width)
    })
    labels.push({...hit,u:a-half/scale,v:b-21*k/scale,w:2*half/scale,h:39*k/scale,marker:1})
  }

  // A faint node underneath an opaque nameplate must not capture its tap.
  hits.push(...labels)
  ctx.restore()
}

// Short labels fit both the workbench panel and the touch layout.
registerLocale(`
Selbst auswählen|Choose manually|Choix manuel|Scelta manuale|Elegir a mano|手動で選択|手动选择
Fest eingestellt|Fixed|Fixe|Fisso|Fijo|手動で固定|手动固定
Aktuelle Lage|Live estimate|En ce moment|Situazione attuale|Situación actual|現在の状況|当前情况
Wähle die Station hier oder in der Halle. Sie gibt den Takt für die ganze Stufe vor.|Pick a station here or on the floor. The whole stage sets the pace.|Choisissez ici ou dans l’atelier. Toute l’étape donne le rythme.|Scegli qui o in fabbrica. L’intera fase darà il ritmo.|Elige aquí o en la fábrica. Toda la etapa marcará el ritmo.|ここか工場内で選んでください。選んだ工程全体がペースを決めます。|在这里或车间内选择工位。整道工序将决定生产节拍。
Die Automatik bevorzugt anhaltende Engpässe dieses Produkts in den letzten 30 Tagen.|Automatic mode favours persistent bottlenecks for this product over the last 30 days.|Le mode auto privilégie les goulots durables de ce produit sur les 30 derniers jours.|La modalità automatica privilegia i colli di bottiglia persistenti per questo prodotto negli ultimi 30 giorni.|El modo automático prioriza los cuellos de botella persistentes de este producto en los últimos 30 días.|直近30日間、この製品で長く続いたボトルネックを優先します。|自动模式优先考虑过去30天内该产品持续出现的瓶颈。
Wählt diese Stufe als Taktgeber. Der Produktionsmodus bleibt gleich.|Sets this stage as pacemaker. The production mode stays the same.|Cette étape donne le rythme. Le mode de production reste inchangé.|Questa fase darà il ritmo. Il modo di produzione non cambia.|Esta etapa marcará el ritmo. Se mantiene el modo de producción.|この工程を基準にします。生産モードは変わりません。|让这道工序决定节拍。生产模式不变。
Takt & Puffer|Pace & buffer|Cadence et stock|Ritmo e scorta|Ritmo y reserva|ペースと余裕|节拍与缓冲
Taktgeber|Pacemaker|Cadence|Ritmo|Marca el ritmo|基準工程|节拍点
Zulauf|Inputs|Entrées|Ingressi|Entradas|供給元|上游
Auswahl|Selected|Sélection|Selezione|Selección|選択中|已选
Puffer|Buffer|Tampon|Scorta|Reserva|バッファー|缓冲
Voll|Full|Plein|Pieno|Lleno|満杯|满
Gut gefüllt|Well stocked|Bien garni|Ben fornita|Suficiente|十分|充足
Fast leer|Almost empty|Presque vide|Quasi vuota|Casi vacía|残りわずか|快空了
Leer|Empty|Vide|Vuota|Vacía|空|空
Zum Taktgeber|To pacemaker|Voir la cadence|Vedi il ritmo|Ver el ritmo|基準工程へ|返回节拍点
Alle Wege|All links|Tous les liens|Tutti i flussi|Todas las rutas|全経路|全部路线
Engpasstakt einschalten|Pace to bottleneck|Suivre le goulot|Segui il collo di bottiglia|Seguir el cuello de botella|制約に合わせる|按瓶颈节拍生产
Direkte Verbindungen|Direct links|Liens directs|Collegamenti diretti|Conexiones directas|直接の経路|直接连接
Vorschau|Preview|Aperçu|Anteprima|Vista previa|プレビュー|预览
Die Fertigung holt Nachschub aus dem Lager.|Production draws supplies from stores.|La production se sert au dépôt.|La produzione preleva dal magazzino.|La producción se abastece del almacén.|生産工程は倉庫から補給を受けます。|生产线从仓库补料。
Erst nachlegen, wenn der Wagen Teile abholt.|Release more only when the cart picks up parts.|Ne relancer qu’au passage du chariot.|Avvia altri pezzi solo al ritiro del carrello.|Reponer cuando el carro retire las piezas.|台車が部品を引き取ってから補充。|等推车取走零件再补料。
Erst nachlegen, wenn der Packtisch Teile nimmt.|Wait for packing to take parts before releasing more.|Relancer dès que l’emballage prend des pièces.|Rifornire al prelievo dell’imballaggio.|Reponer cuando embalaje recoja piezas.|梱包台が部品を取ってから補充。|等包装台取走零件再补料。
Erst nachlegen, wenn der Stapler Ware abholt.|Wait for the forklift to collect the goods.|Relancer à l’enlèvement par le chariot élévateur.|Rifornire quando ritira il muletto.|Reponer cuando retire la carretilla.|フォークリフトが引き取ってから補充。|等叉车取货再补料。
Zeigt Taktgeber, Puffer und Nachschub.|See what sets the pace, buffer stock and replenishment.|Voir la cadence, le tampon et les apports.|Mostra ritmo, scorta e rifornimento.|Muestra ritmo, reserva y reposición.|基準工程、在庫、補充を表示。|查看节拍、缓冲与补料。
Blendet weitere Verbindungen in der Halle ein oder aus.|Show or hide other links on the floor.|Afficher ou masquer les autres liens dans l’atelier.|Mostra o nascondi gli altri flussi.|Muestra u oculta las otras rutas.|工場内のほかの経路を表示・非表示。|显示或隐藏车间的其他连接。
Zeigt Zulauf und Abnehmer.|See inputs and customers.|Voir les entrées et les destinataires.|Mostra fornitori e destinatari.|Ver proveedores y destinatarios.|供給元と供給先を表示。|查看上游和下游。
Chef, Sie können mir gerne eine schnellere {0} kaufen. Dann warte ich noch schneller auf den Wagen.|Boss, buy me a faster {0} by all means. I’ll get to wait for the cart even sooner.|Achetez-moi donc une machine plus rapide, patron. Au poste {0}, j’attendrai le chariot encore plus tôt.|Mi compri pure una {0} più veloce, capo. Inizierò prima ad aspettare il carrello.|Cómpreme una {0} más rápida, jefe. Así podré empezar antes a esperar el carro.|社長、{0}を高速化しても結構です。その分、台車待ちが早く始まりますよ。|老板，您尽管给我换台更快的{0}。这样我就能更早开始等推车了。
Hilde erklärt’s|Ask Hilde|Demander à Hilde|Chiedi a Hilde|Pregunta a Hilde|ヒルデに聞く|问希尔德
Die Trommel|The drum|Le tambour|Il tamburo|El tambor|ドラム|鼓
Der Puffer|The buffer|Le tampon|La scorta|La reserva|バッファー|缓冲
Das Seil|The rope|La corde|La corda|La cuerda|ロープ|绳
Hildes Buchtipp|Hilde’s pick|Lecture d’Hilde|Hilde consiglia|Lectura de Hilde|ヒルデの推薦図書|希尔德荐书
Reklame|Ad|Publicité|Pubblicità|Publicidad|広告|广告
Englische Ausgabe|English edition|Édition anglaise|Edizione inglese|Edición en inglés|英語版|英文版
Beim Kauf über diesen Link ist eine Provision möglich.|Purchases through this link may earn a commission.|Un achat via ce lien peut donner lieu à une commission.|Gli acquisti tramite questo link possono generare una commissione.|Las compras a través de este enlace pueden generar una comisión.|このリンクから購入すると紹介料が発生する場合があります。|通过此链接购买，可能会产生佣金。
Der Wagen gibt den Takt vor. Sie können einen dritten Packtisch kaufen, Chef. Dann warten drei auf den Wagen.|The cart sets the pace. Buy a third packing table, boss, and you’ll have three waiting for the cart.|Le chariot donne le rythme. Achetez une troisième table, patron. Ça en fera trois à attendre le chariot.|Il ritmo lo dà il carrello. Compri un terzo banco, capo. Così lo aspetteranno in tre.|Manda el carro, jefe. Compre otra mesa de embalaje y serán tres esperando al carro.|台車がペースを決めています。梱包台をもう一つ買えば、三台揃って台車待ちです。|节奏由推车决定。老板，再买一张包装台，就凑齐三张一起等车了。
Der Engpass gibt den Takt vor. Wenn alle anderen doppelt so schnell arbeiten, bekommen wir vor allem höhere Stapel.|The bottleneck sets the pace. Double everyone else’s speed and what grows tallest is the pile.|Le goulot donne le rythme. Si les autres vont deux fois plus vite, ce sont surtout les piles qui montent.|Il collo di bottiglia detta il ritmo. Se gli altri raddoppiano, crescono soprattutto le pile.|El cuello de botella marca el ritmo. Si los demás van el doble de rápido, lo que crece son las pilas.|ボトルネックがペースを決めます。ほかの工程を倍速にしても、山が高くなるばかりです。|瓶颈决定节奏。其他人干得再快一倍，长得最快的也是那堆货。
Vor dem Wagen halten wir Teile bereit. Sonst fährt er die ganze Strecke für eine Ladung Luft.|We keep a few parts ready. Otherwise the cart makes the whole trip for a load of fresh air.|On garde des pièces pour le chariot. Sinon, il fait tout le trajet pour charger du vent.|Teniamo pronti dei pezzi. Altrimenti il carrello fa tutta la strada per un carico d’aria.|Guardamos piezas para el carro. Si no, hace todo el viaje para llevar una carga de aire.|台車のために少し部品を用意します。でないと、わざわざ空気を運びに来ることになります。|要为推车备好零件。不然大老远跑一趟，只能拉一车空气。
Ein kleiner Vorrat vor dem Engpass fängt Verspätungen ab. Wir bezahlen die Maschine fürs Arbeiten, nicht fürs Warten.|A small buffer before the bottleneck absorbs delays. We pay the machine to work, not to wait.|Un petit stock en amont absorbe les retards. La machine est payée pour tourner, pas pour attendre.|Una scorta prima del collo assorbe i ritardi. La macchina è pagata per lavorare, non per aspettare.|Una reserva antes del cuello absorbe retrasos. A la máquina le pagamos por trabajar, no por esperar.|制約工程の手前に少し在庫を置けば、遅れを吸収できます。機械には待ち賃を払いません。|瓶颈前留点存货，就能吸收延误。咱花钱买的是机器干活，不是机器等活。
Wenn der Engpass etwas abnimmt, darf vorne nachgelegt werden. Das Seil ist gedacht. Das echte hat die Gewerbeaufsicht entfernt.|When the bottleneck takes a piece, the line may release another. The rope is imaginary. The inspector confiscated the real one.|Quand le goulot prélève, on relance en amont. La corde est imaginaire. L’inspecteur a retiré la vraie.|Quando il collo preleva, si reintegra a monte. La corda è immaginaria. L’ispettore ha tolto quella vera.|Cuando el cuello retira piezas, se repone al inicio. La cuerda es imaginaria. El inspector se llevó la de verdad.|制約工程が部品を使ったら、先頭で補充します。ロープは想像上のもの。本物は監督官に撤去されました。|瓶颈取走一个，前头才补一个。绳子是想象的，真的那根让安监员拆了。
Hey Chef, das Buch hier. Da steht drin, wie man Lagerbestände abbaut. Ich hab gleich hundert bestellt.|Hey boss, this book tells you how to cut down on inventory. I’ve ordered a hundred copies.|Dites, patron, ce livre explique comment réduire les stocks. J’en ai commandé cent.|Capo, guardi questo libro. Spiega come ridurre le scorte. Ne ho ordinate cento copie.|Jefe, mire este libro. Explica cómo reducir las existencias. He pedido cien ejemplares.|社長、この本です。在庫を減らす方法が書いてあります。さっそく百冊注文しました。|老板，看看这本书。里面教人怎么减少库存。我一口气订了一百本。
Hey Chef, das Buch hier. Alle warten, bis Sie’s ausgelesen haben. Wenn Sie beim Kapitel über Engpässe sind, denken Sie mal drüber nach.|Hey boss, this book. Everyone’s waiting for you to finish it. Bear that in mind when you get to the chapter on bottlenecks.|Dites, patron, ce livre… Tout le monde attend que vous l’ayez fini. Pensez-y au chapitre sur les goulots d’étranglement.|Capo, quel libro. Aspettano tutti che lei finisca di leggerlo. Ci pensi quando arriva ai colli di bottiglia.|Jefe, ese libro. Todos esperamos a que termine de leerlo. Piénselo cuando llegue a los cuellos de botella.|社長、この本です。みんな社長が読み終わるのを待っています。ボトルネックの話が出てきたら思い出してくださいね。|老板，这本书，大家都等着您读完呢。读到瓶颈那一章，您琢磨琢磨。
Hilde erklärt den Engpasstakt am Beispiel dieser Linie.|Hilde explains pacing using this line.|Hilde explique la cadence sur cette ligne.|Hilde spiega il ritmo su questa linea.|Hilde explica el ritmo en esta línea.|このラインでヒルデがペースを説明します。|希尔德用这条生产线解释节拍。
`)
