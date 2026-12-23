'use strict'

// Place each project strictly below its last prerequisite. Centring siblings around their
// parents keeps the first choices together and leaves a free lane between every pair of cards.
const labPitch=196,labStep=120,labCardWidth=174,labCardHeight=78
function labLayout() {
  const ranks=[],tiers=[],places=[]
  function rank(id) {
    return ranks[id]??=1+Math.max(-1,...requirements(id).map(rank))
  }
  for(const t of labIndex) (tiers[rank(t.id)]??=[]).push(t.id)
  const columns=Math.max(...tiers.map(t=>t.length))
  const width=columns*labPitch+100
  for(const [row,ids] of tiers.entries()) {
    const centre=id=>row?requirements(id).reduce((sum,k)=>sum+places[k].x,0)/requirements(id).length:0
    ids.sort((a,b)=>centre(a)-centre(b)||techniques[a][1]-techniques[b][1])

    // Put the busiest starting branch directly under the root.
    if(row===1) {
      const first=ids.reduce((a,b)=>labIndex[a].next.length>=labIndex[b].next.length?a:b)
      ids.splice(Math.floor(ids.length/2),0,...ids.splice(ids.indexOf(first),1))
    }
    const offset=Math.floor((columns-ids.length)/2)
    for(const [i,id] of ids.entries()) places[id]={x:50+(i+offset+.5)*labPitch,y:24+row*labStep,row}
  }

  // Long dependencies bypass intervening tiers through a gutter, never through a project.
  const edges=[]
  for(const [to,end] of places.entries()) {
    for(const [i,from] of requirements(to).entries()) {
      const start=places[from]
      const x=end.x+(i-(requirements(to).length-1)/2)*16
      const lane=start.x+(start.x<end.x?1:-1)*labPitch/2
      const skip=end.row>start.row+1?'H'+lane+'V'+(end.y-15-i*5):''
      const d='M'+start.x+' '+(start.y+labCardHeight)+'v'+(14+from%5*3)+skip+'H'+x+'V'+(end.y-4)
      edges.push({from,to,d})
    }
  }
  return {places,edges,width,height:tiers.length*labStep+16}
}
const labMap=labLayout()

function labViewControls(b) {
  const zoom=(key,symbol,label)=>'<button data-action="labZoom:'+key+'" aria-label="'+label+'">'+symbol+'</button>'
  if(b.list) return button('<svg viewBox="0 0 32 26" width="25" height="21" aria-hidden="true" fill="#ffcc5e" stroke="#17334b" stroke-width="2">'+
    '<path d="M16 7v5H6v6m10-6h10v6" fill="none"/><rect x="11" y="1" width="10" height="7" rx="2"/>'+
    '<rect x="1" y="17" width="10" height="7" rx="2" fill="#77d7af"/><rect x="21" y="17" width="10" height="7" rx="2" fill="#77d7af"/></svg> Forschungsbaum','labView:tree')
  return button('‹ '+tr('Projektliste'),'labView:list')+'<span class="lab-legend"><b>✓ Serienreif</b><b>Voraussetzung</b><b>Direkt danach</b></span>'+
    '<div>'+zoom('all','⛶','Alles zeigen')+zoom('out','−','Verkleinern')+zoom('focus','◎','Auswahl zentrieren')+zoom('in','+','Vergrößern')+'</div>'
}

function labMapMarkup() {
  const {places,edges,width,height}=labMap
  const lines=edges.map(({from,to,d})=>'<path data-source="'+from+'" data-target="'+to+'" d="'+d+'"/>').join('')
  const nodes=places.map(({x,y},id)=>
    '<button class="tech" data-action="labPick:'+id+'" style="left:'+(x-labCardWidth/2)+'px;top:'+y+'px">'+
    researchSample(id)+'<span><strong>'+techniques[id][0]+'</strong><small></small></span></button>').join('')
  return '<div class="lab-viewport" tabindex="0" aria-label="Forschungsbaum"><div class="lab-extent">'+
    '<div class="lab-drawing" style="width:'+width+'px;height:'+height+'px">'+
    '<svg class="lab-arrows" aria-hidden="true" width="'+width+'" height="'+height+'">'+
    '<defs><marker id="lab-arrow" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="5" refY="4.5" orient="auto">'+
    '<path d="M0 0L9 4.5L0 9Z" fill="#255767"/></marker></defs>'+lines+'</svg>'+nodes+'</div></div></div>'
}

// Keep the diagram and pointer captures alive across simulation ticks. Only labels and paths change.
function refreshLabMap(s,b,stack) {
  let view=stack.querySelector('.lab-viewport')
  if(!view) {
    stack.innerHTML=labMapMarkup()
    delete stack.fragment
    translateTree(stack)
    styleDialogActions(stack,'lab')
    view=stack.firstElementChild
    bindLabMap(view)
    view.cards=[...view.querySelectorAll('.tech')]
    view.edges=[...view.querySelectorAll('[data-source]')]
  }
  const picked=labIndex[b.id]
  const target=labIndex[s.researchGoal]
  for(const {id,year} of labIndex) {
    const btn=view.cards[id],known=hasTech(s,id),active=s.research?.id===id
    const available=!known&&!active&&!techIssue(s,id)
    const onGoal=target&&(target.id===id||target.ancestors.has(id))
    const color=labStyle(s,b.id,id)
    const label=known?'✓ '+tr('Serienreif'):active?'◷ '+tr('In Arbeit'):available?
      tr(mark(researchQuote(s,id).cost))+' · '+tr(labDuration(s,id)+' Mon.'):'◇ '+year
    const name='tech '+color+(known?' learned':available?' possible':active?' studying':'')+(onGoal?' on-goal':'')
    const text=(s.researchGoal===id?'★ ':'')+label
    if(btn.className!==name) btn.className=name
    if(btn.lastElementChild.lastElementChild.textContent!==text) btn.lastElementChild.lastElementChild.textContent=text
    if(btn.getAttribute('aria-pressed')!==String(id===b.id)) btn.setAttribute('aria-pressed',String(id===b.id))
  }
  const hot=[]
  for(const [i,{from,to}] of labMap.edges.entries()) {
    const edge=view.edges[i]
    const path=target&&(to===target.id||target.ancestors.has(to))
    const color=to===b.id||picked.ancestors.has(to)||path?hasTech(s,from)?'known':'required':
      from===b.id?'direct':picked.future.has(from)?'later':''
    if(edge.getAttribute('class')!==color) {
      edge.setAttribute('class',color)
      if(color) hot.push(edge)
    }
  }
  for(const edge of hot) edge.parentNode.append(edge)
  if(view.clientWidth&&(view.book!==b||b.locate||!view.initialized)) {
    view.book=b
    b.scale??=view.clientWidth<390 ? .75 : .92
    sizeLabMap(view,b.scale)
    if(b.locate||b.mapX==null) centreLabMap(view,b)
    else view.scrollTo(b.mapX,b.mapY)
    view.initialized=true
    delete b.locate
  }
}

function sizeLabMap(view,scale) {
  const extent=view.firstElementChild
  extent.style.width=labMap.width*scale+'px'
  extent.style.height=labMap.height*scale+'px'
  extent.firstElementChild.style.transform='scale('+scale+')'
}
function centreLabMap(view,b) {
  const {x,y}=labMap.places[b.id]
  view.scrollTo(x*b.scale-view.clientWidth/2,(y+labCardHeight/2)*b.scale-view.clientHeight*.42)
}

// Preserve the point under the wheel or the midpoint of both fingers, including while panning.
function zoomLabMap(view,scale,x=view.clientWidth/2,y=view.clientHeight/2,dx=0,dy=0) {
  const b=view.book
  if(!b) return
  const next=Math.max(Math.min(.16,view.clientWidth/labMap.width),Math.min(1.6,scale)),ratio=next/b.scale
  const left=(view.scrollLeft+x)*ratio-x-dx,top=(view.scrollTop+y)*ratio-y-dy
  sizeLabMap(view,b.scale=next)
  view.scrollTo(left,top)
}
function bindLabMap(view) {
  const points=new Map()
  let dragging=false,origin
  view.addEventListener('scroll',()=>{
    if(!view.book||!view.clientWidth) return
    view.book.mapX=view.scrollLeft
    view.book.mapY=view.scrollTop
  })
  view.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey) return
    e.preventDefault()
    const box=view.getBoundingClientRect()
    zoomLabMap(view,view.book.scale*Math.exp(-e.deltaY*.008),e.clientX-box.left,e.clientY-box.top)
  },{passive:false})
  function gesture() {
    const [a,b=a]=points.values()
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  view.addEventListener('dragstart',e=>e.preventDefault())
  function start(e) {
    if(e.button!==0||!view.book||points.size>=2) return
    if(!points.size) dragging=false
    if(!e.pointerType||e.pointerType==='mouse') e.preventDefault()
    points.set(e.pointerId,e)
    origin=gesture()
    if(points.size>1) dragging=true
  }
  function move(e) {
    if(!points.has(e.pointerId)) return
    points.set(e.pointerId,e)
    const now=gesture(),dx=now.x-origin.x,dy=now.y-origin.y
    if(!dragging&&Math.hypot(dx,dy)<5) return
    dragging=true
    if(e.pointerId!=null) view.setPointerCapture(e.pointerId)
    view.classList.add('panning')
    view.closest('.tree').querySelector('.lab-preview')?.remove()
    if(origin.span) {
      const box=view.getBoundingClientRect()
      zoomLabMap(view,view.book.scale*now.span/origin.span,origin.x-box.left,origin.y-box.top,dx,dy)
    } else view.scrollBy(-dx,-dy)
    origin=now
  }
  function end(e) {
    if(e.type==='lostpointercapture'&&e.target!==view||!points.delete(e.pointerId)) return
    if(points.size) origin=gesture()
    else view.classList.remove('panning')
  }
  view.addEventListener('pointerdown',start)
  view.addEventListener('pointermove',move)
  for(const name of ['pointerup','pointercancel','lostpointercapture']) view.addEventListener(name,end)

  // Some touch-enabled browsers emit only mouse events for a connected mouse.
  view.addEventListener('mousedown',e=>{
    if(points.size||e.button!==0) return
    start(e)
    const release=e=>{
      end(e)
      window.removeEventListener('mousemove',move)
      window.removeEventListener('mouseup',release)
      window.removeEventListener('blur',release)
    }
    window.addEventListener('mousemove',move)
    window.addEventListener('mouseup',release)
    window.addEventListener('blur',release)
  })
  view.addEventListener('click',e=>{
    if(dragging&&e.detail) e.stopPropagation()
  },true)
}
