'use strict'

// Keep the target tied to the entry, even when a new auction arrives or a truck leaves the list.
function openDeal(item) {
  const {key,panel,id}=item
  if(key==='order') {
    openPanel('order','all')
    const win=$('#win-order')
    if(win) {
      win.fromCounter=true
      win.querySelector('.proposals button,.order-slip,.order-new button').focus({preventScroll:true})
    }
    return
  }
  if(key==='purchase') return showSupplierMenu()
  if(item.atPond) return focusTownSite(bathingPond,$('#win-mayor'))
  if(key==='lab') {
    if(!item.ready) return id==null?openPanel('lab'):readTechnology(id)
    delete state.completedResearch
    if(item.device) beginConstruction(item.device)
    else if(item.target==='product') showOffer(techProduct(id))
    else openPanel(item.target)
    updateUI(true)
    return
  }
  if(key==='production') {
    if(id) return showProblem(id)
    if(!productionDesk(panels.lastElementChild)) openPanel('production')
    return turnDesk(state,panels.lastElementChild,'summary',-1)
  }
  if(panel==='product') return showOffer()
  if(panel==='land') return showLot(id)
  if(panel==='fleet'&&key.startsWith('trip:')) {
    const trip=state.network.trips.find(t=>key==='trip:'+t.from+':'+t.to)
    if(trip) openFreight(trip,routeKey(trip))
    return
  }
  if(panel==='plant'&&key.startsWith('rival:')&&boycottAt(state,plantAt(state,id))) return showRival(id)
  if(panel==='plant') return visitSite(id)
  if(panel==='object') {
    selected=state.objects.find(o=>o.type==='press'&&o.lineId===id)
    if(!selected) return
  }
  openPanel(panel)
}

function dealClock(left) {
  return left===null?'':clockText(secondsLeft(left))
}

function clockText(seconds) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

function initDeal(btn,item) {
  btn.dataset.deal=item.key
  btn.innerHTML='<span><b></b><strong></strong><small></small></span><i aria-hidden="true"></i>'
  const tool={market:'fleet',land:'district',plant:'hall',fleet:'fleet',object:'machines',production:'machines',visit:'region',rail:'cargo'}[item.panel]
  if(item.key==='pond') btn.prepend(pondIcon())
  else if(tool) btn.insertAdjacentHTML('afterbegin',toolMark(tool))
  else btn.prepend(panelIcon({offers:'market',holiday:'account'}[item.key]||item.panel))
  if(item.stock) btn.querySelector('small').innerHTML='<em></em><time></time><mark></mark>'

  // Keep the press in place as the live diagnosis changes under the pointer.
  if(item.key==='production') btn.firstElementChild.insertAdjacentHTML('beforeend',
    '<g class="production-warning" transform="translate(20 12) scale(1.16)">'+alertIcons.warning+'</g>')

  // Keep the order book one click away. The crate opens its related desks.
  if(btn.id==='counter') {
    const shortcut=document.createElement('span')
    shortcut.className='order-shortcut'
    shortcut.setAttribute('aria-hidden','true')
    shortcut.append(btn.firstElementChild)
    btn.prepend(shortcut)
  }
  btn.onclick=e=>{
    if(e.target.closest('.order-shortcut')) return deskTrigger===btn?closeDeskMenu():showDeskMenu(btn)
    closeDeskMenu()
    openDeal(btn.deal)
  }
}

// Deadlines run down. Deliveries and research fill up, then lead to the next action.
function dealProgress(btn,{left,duration,progress,filling,ready,waiting,tone='normal'}) {
  const fraction=duration?Math.min(1,left/duration):0
  const fill=ready?1:progress??(filling?1-fraction:fraction)
  const width=Math.ceil(fill*1000)/10+'%'
  if(ready) tone='ready'
  else if(waiting) tone='waiting'
  else if(progress==null&&!filling) tone=left===null?'open':!left||fraction<=.1?'late':fraction<=.25?'soon':'normal'
  if(btn.dataset.tone!==tone) btn.dataset.tone=tone
  if(btn.style.getPropertyValue('--left')!==width) btn.style.setProperty('--left',width)
}

// Keep both clocks on the same axis. Without consumption, show the ordinary trip progress.
function supplyBar(btn,{stock:{qty,lot,cover,orderLead,gap},left,duration,waiting}) {
  if(gap) {
    cover=gap.cover
    left=gap.incoming.left
    duration=gap.incoming.duration
  }
  let tone=waiting?'blocked':orderLead?'low':'idle'
  let fill=Math.min(1,qty/lot),marker=0
  if(left!==null) {
    if(cover===null) tone='transit'
    else {
      const span=Math.max(duration,cover+duration-left)
      fill=cover/span
      marker=left/span
      tone=cover<left?'late':cover-left<motionSeconds(1)?'soon':'safe'
    }
  }
  if(btn.dataset.supplyTone!==tone) btn.dataset.supplyTone=tone
  for(const [key,value] of [['--stock',fill],['--arrival',marker]]) {
    const width=Math.round(value*1000)/10+'%'
    if(btn.style.getPropertyValue(key)!==width) btn.style.setProperty(key,width)
  }
}

function renderSupply(btn,item,clock) {
  const {stock:{id,qty,cover,orderLead,gap:risk},incoming,left,waiting}=item
  const material=tr(products[id].material)
  const estimate=cover===null?'':'≈'+dealClock(cover)
  const summary=[tr('Vorrat')+' · '+qty+' × '+material,estimate]
  if(incoming) summary.push(tr(item.source)+' +'+incoming)
  if(left!==null||orderLead) summary.push(tr('Lieferzeit')+' '+(orderLead?dealClock(orderLead):clock))
  else summary.push(tr(item.detail))

  // Subtract the displayed clocks so rounding never adds an extra second to a gap.
  let delta=''
  if(left!==null&&cover!==null) {
    const margin=secondsLeft(risk?.cover??cover)-secondsLeft(risk?.incoming.left??left)
    if(risk&&risk.incoming.left>left) summary.push(tr(risk.incoming.source)+' · '+dealClock(risk.incoming.left))
    const gap=clockText(Math.abs(margin))
    delta=(margin===0?'±':margin<0?'−':'+')+gap
    summary.push(tr(risk||cover<left?'Lieferlücke':'Zeitpuffer')+' '+gap)
  }
  const title=waiting?tr(item.detail):orderLead?tr('Bestellen'):incoming?'+'+incoming+' '+material:tr(item.title)
  setLabel(btn.querySelector('strong'),title)
  setLabel(btn.querySelector('em'),incoming&&!waiting?tr(qty+' auf Lager'):qty+' '+material)
  setLabel(btn.querySelector('time'),estimate||(!waiting&&incoming?tr('Unterwegs'):''))
  setLabel(btn.querySelector('mark'),delta)
  supplyBar(btn,item)
  return summary.filter(Boolean).join(' · ')
}

function renderDealLabel(btn,item,clock) {
  const {key,title,detail,left}=item

  // Dates and descriptions change less often than the timer. Keep their full text in the help.
  if(!btn.deal||btn.deal.title!==title||btn.deal.detail!==detail||btn.deal.ready!==item.ready||btn.lang!==language) {
    btn.lang=language
    const label={auction:'Auktion',holiday:'Prämie',tender:'Ausschreibung',cash:'Zahlungen'}[key]||title
    const brief=['offers','tender','auction'].includes(key)?detail.replace(/ · [^·]+$/,''):detail
    setLabel(btn.querySelector('strong'),tr(label))
    setLabel(btn.querySelector('small'),(item.ready?'→ ':'')+tr(brief))
  }
  const timing=left===null?clock:left?tr('Restzeit')+' '+clock:tr('Abgelaufen')
  return tr(title)+' · '+tr(detail)+(timing?' · '+timing:'')
}

function renderDeal(btn,item) {
  const clock=item.waiting||item.stock?.orderLead?'!':item.ready?'✓':item.progress!=null&&item.left==null?Math.floor(item.progress*100)+' %':dealClock(item.left)
  dealProgress(btn,item)
  setLabel(btn.querySelector('b'),clock)
  const summary=item.stock?renderSupply(btn,item,clock):renderDealLabel(btn,item,clock)
  if(btn.getAttribute('aria-description')!==summary) btn.setAttribute('aria-description',summary)
  btn.deal=item
}

// Use whole cards at every width, with swiping and paging for narrow screens.
function sizeDeals() {
  const strip=$('#dealPages'),list=$('#deals'),count=list.childElementCount
  const min=170,overflow=strip.clientWidth<count*min
  const before=$('#earlierDeals'),after=$('#laterDeals')
  before.hidden=after.hidden=!overflow
  const visible=overflow?Math.max(1,Math.floor(list.clientWidth/min)):count
  list.style.setProperty('--visible',visible)
  dealArrows()
}
function dealArrows() {
  const list=$('#deals')
  $('#earlierDeals').disabled=list.scrollLeft<1
  $('#laterDeals').disabled=list.scrollLeft+list.clientWidth>=list.scrollWidth-1
}
function installDeals() {
  installDealMenus()
  const list=$('#deals')
  list.onscroll=()=>{
    dealArrows()
    positionDealMenu()
  }
  $('#earlierDeals').onclick=()=>list.scrollBy(-list.clientWidth,0)
  $('#laterDeals').onclick=()=>list.scrollBy(list.clientWidth,0)
  new ResizeObserver(sizeDeals).observe($('#dealPages'))
}

// Update existing buttons in place so the clock never interrupts a tap, hover or keyboard focus.
function updateDeals(s,report) {
  const list=$('#deals'),entries=orderEntries(s),items=businessItems(s,entries)

  // Keep the three workshop cards together. Research has a permanent place next to the goal.
  items.splice(2,0,productionItem(s,report))
  const lab=$('[data-deal=lab]'),research=researchSummary(s)
  if(!lab.deal) initDeal(lab,research)
  renderDeal(lab,research)

  if(activeMenu) {
    if(activeMenu.game!==s||games.open||registry.open||decisionDesk.open) closeDealMenu()
    else refreshSuppliers(s)
  }
  // A new contribution can move the pond from the decisions to the timed work.
  const pond=items.find(item=>item.key==='pond')
  const pledged=pond&&s.mayor.appeal.answer
  const revealPond=pledged>0&&list.pledged!==pledged
  list.pledged=pledged
  const keys=items.map(item=>item.key+'@'+item.panel).join(',')
  if(list.keys!==keys) {
    const current=new Map([...list.children].map(btn=>[btn.dataset.deal,btn]))
    const auction=items.find(item=>item.key==='auction')
    const newBid=auction&&current.get('auction')?.deal?.id!==auction.id
    for(const [index,item] of items.entries()) {
      const btn=current.get(item.key)||document.createElement('button')
      current.delete(item.key)
      if(btn.deal?.panel!==item.panel) initDeal(btn,item)
      if(list.children[index]!==btn) list.insertBefore(btn,list.children[index]||null)
    }
    for(const btn of current.values()) btn.remove()
    list.keys=keys
    sizeDeals()
    if(newBid) list.querySelector('[data-deal="auction"]').scrollIntoView({block:'nearest',inline:'nearest'})
  }
  if(revealPond) list.querySelector('[data-deal="pond"]').scrollIntoView({block:'nearest',inline:'nearest'})
  for(const [index,item] of items.entries()) renderDeal(list.children[index],item)
}

const supplierMenu=document.getElementById('supplierMenu')
let activeMenu=null
function positionDealMenu() {
  if(!activeMenu) return
  restoreHeight(activeMenu)
  const top=$('#business').getBoundingClientRect().top
  const left=activeMenu.trigger.getBoundingClientRect().left
  activeMenu.style.bottom=(innerHeight-top+4)+'px'
  activeMenu.style.maxHeight=Math.max(0,top-10)+'px'
  activeMenu.style.left=Math.max(5,Math.min(left,innerWidth-activeMenu.offsetWidth-5))+'px'
}

function closeDealMenu(restore=false) {
  if(!activeMenu) return
  const menu=activeMenu
  activeMenu=null
  sceneDirty=true
  menu.hidden=true
  if(menu.classList.contains('reading-large')) expandReading(menu,false)
  menu.game=null
  menu.trigger.setAttribute('aria-expanded','false')
  dismissButtonHelp()
  if(restore) menu.trigger.focus({preventScroll:true})
}
function showSupplierMenu() {
  const menu=supplierMenu
  if(floorPlan||state.lost) return
  if(activeMenu===menu) return closeDealMenu()
  closeDealMenu()
  activeMenu=menu
  menu.game=state
  menu.hidden=false
  menu.trigger.setAttribute('aria-expanded','true')
  translateTree(menu.querySelector('[data-action=readingSize]'),true)
  menu.querySelector('[data-queue=close]').setAttribute('aria-label',tr('Schließen'))
  $('#supplyProduct').replaceChildren()
  menu.product=menu.trigger.deal.stock.id
  delete state.reorderProduct
  refreshSuppliers(state)
  positionDealMenu()
  menu.querySelector('[data-queue=close]').focus({preventScroll:true})
}
function dealMenuKeys(e) {
  if(!activeMenu) return false
  if(e.key==='Escape') {
    e.preventDefault()
    closeDealMenu(true)
    return true
  }
  return activeMenu.contains(e.target)
}

// Allow scrolling and tapping a row while the clock ticks or a shipment is picked up.
function installDealMenus() {
  supplierMenu.trigger=$('[aria-controls="supplierMenu"]')
  supplierMenu.querySelector('[data-queue=close]').onclick=()=>closeDealMenu(true)
  supplierMenu.querySelector('.title').insertAdjacentHTML('afterbegin',toolMark('fleet'))
  installReadingWindow(supplierMenu)
  installSuppliers()
  new ResizeObserver(positionDealMenu).observe($('#business'))
  const outside=e=>{
    if(activeMenu&&!activeMenu.contains(e.target)&&!activeMenu.trigger.contains(e.target)) closeDealMenu()
  }
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  panels.addEventListener('click',e=>{
    const btn=e.target.closest('#win-order [data-queue]')
    if(!btn) return
    const action=btn.dataset.queue,win=btn.closest('.window')
    if(['all','active','queued'].includes(action)) {
      win.orderStage=action
      win.querySelector('.content').scrollTop=0
    } else {
      const {order,line}=btn.closest('article').entry
      if(action==='move'&&btn.dragged&&e.detail) return
      if(action==='details'||action==='move') win.expandedOrder=win.expandedOrder===order?null:order
      else if(action==='line') return openDeal({panel:'object',id:line})
      else editOrder(state,order,action)
    }
    updateUI(true)
    if(!btn.isConnected) return
    const slip=btn.closest('article')?.firstElementChild
    if(slip&&(action==='details'||action==='move')&&slip.getAttribute('aria-expanded')==='true') {
      slip.scrollIntoView({block:'start'})
    } else btn.scrollIntoView({block:'nearest'})
  })
}

// Only the grip captures touch. The rest of the ticket scrolls as usual.
function beginOrderMove(e) {
  if(!e.isPrimary||e.button!==0) return
  const grip=e.currentTarget,source=grip.closest('article'),list=source.parentElement
  const scroller=list.closest('.content'),game=state
  grip.dragged=false
  grip.setPointerCapture(e.pointerId)
  let target,frame,y=e.clientY
  function markDrop() {
    if(!grip.isConnected||game!==state) return
    const rect=scroller.getBoundingClientRect()
    const bottom=rect.bottom-scroller.querySelector('.order-new').offsetHeight
    const step=y<rect.top+25?-7:y>bottom-25?7:0
    if(step) scroller.scrollTop+=step
    const next=[...list.children].find(row=>{
      if(row.dataset.stage!=='queued') return false
      const box=row.getBoundingClientRect()
      return y>=box.top&&y<=box.bottom+5
    })
    if(next!==target) {
      target?.removeAttribute('data-drop')
      target=next
      if(target&&target!==source) target.dataset.drop=target.offsetTop<source.offsetTop?'before':'after'
    }
    frame=step?requestAnimationFrame(markDrop):null
  }
  grip.onpointermove=event=>{
    if(!grip.dragged&&Math.abs(event.clientY-e.clientY)<5) return
    grip.dragged=true
    source.classList.add('moving')
    y=event.clientY
    if(!frame) markDrop()
  }
  grip.onpointerup=event=>{
    if(!grip.dragged||game!==state) return
    cancelAnimationFrame(frame)
    y=event.clientY
    markDrop()
    const bounds=scroller.getBoundingClientRect()
    if(target&&event.clientX>=bounds.left&&event.clientX<=bounds.right) moveOrder(game,source.entry.order,target.entry.order)
  }
  grip.onlostpointercapture=()=>{
    cancelAnimationFrame(frame)
    grip.onpointermove=grip.onpointerup=grip.onlostpointercapture=null
    target?.removeAttribute('data-drop')
    source.classList.remove('moving')
    if(grip.dragged&&game===state) {
      updateUI(true)
      if(grip.isConnected) grip.scrollIntoView({block:'nearest'})
    }
  }
}

function orderRow({order,stage}) {
  const row=document.createElement('article')
  row.dataset.stage=stage
  row.innerHTML='<button class="order-slip" data-queue="details">'+researchSample(productTech(order.product))+
    '<span><strong></strong><small></small><small></small></span><span class="order-money"><b></b><small></small></span><i></i></button>'
  const detail=document.createElement('div')
  detail.className='order-detail'
  if(stage==='queued') {
    const grip=document.createElement('button')
    grip.dataset.queue='move'
    grip.textContent='↕'
    grip.onpointerdown=beginOrderMove

    // A native fling can swallow the next tap. Keep taps and long presses on the grip itself.
    grip.addEventListener('touchmove',e=>{
      if(e.cancelable) e.preventDefault()
    },{passive:false})
    grip.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key)) return
      e.preventDefault()
      e.stopPropagation()
      editOrder(state,order,e.key==='ArrowUp'?'up':'down')
      updateUI(true)
      grip.focus()
    }
    row.append(grip)
    const remove=bindingOrder(order)?'':'<button data-queue="remove">'+tr('Vormerkung entfernen')+'</button>'
    detail.innerHTML='<div class="order-controls"><button data-queue="up">↑</button><button data-queue="down">↓</button>'+remove+
      '</div><small class="order-effect"></small>'
  }
  detail.prepend(document.createElement('div'))
  row.append(detail)
  return row
}

function renderOrderRow(row,entry,n,plan,figures) {
  const {order,stage,line,left,done}=entry
  row.entry=entry
  const slip=row.firstElementChild
  const queued=stage==='queued'
  const title=queued?n+'. ':line?tr('Linie '+line)+' · ':''
  const model=modelCards.get(order.modelKey)
  const product=tr(products[order.product].name)+(model?' · '+tr(model.model):'')
  const customer=tr(order.name||order.customer)
  const price=order.internal?'':' · '+tr(unitMark(order.price??order.rate))
  const due=order.spot?'':' · '+tr(dateAt(order.due))
  const label=queued?bindingOrder(order)?'Verbindlich':'Vorgemerkt':stage==='pickup'?'Seitentor':'In Produktion'
  const risk=plan?.issue||plan?.late
  setLabel(slip.querySelector('strong'),title+(queued?'':done+' / ')+order.qty+' × '+product)
  setLabel(slip.querySelector('small'),customer+price)
  setLabel(slip.querySelector('span small:last-child'),(risk?'⚠ ':'')+tr(label)+due)
  slip.classList.toggle('at-risk',!!risk)
  setLabel(slip.querySelector('b'),left===0?tr('Überfällig'):left===null?tr('Offen'):dealClock(left))
  const margin=slip.querySelector('.order-money small')
  setLabel(margin,figures.margin===null?'':tr('Marge')+' '+figures.margin+' %')
  margin.classList.toggle('negative',figures.margin<0)
  dealProgress(slip,{...entry,progress:queued?null:done/order.qty})
  if(queued) {
    const grip=row.querySelector('[data-queue=move]')
    grip.hidden=state.orderQueue.length<2
    grip.setAttribute('aria-label',actionHelp('queue','move')+' '+product)
    for(const btn of row.querySelector('.order-controls').children) {
      const key=btn.dataset.queue
      btn.hidden=grip.hidden&&key!=='remove'
      btn.disabled=key==='up'&&n===1||key==='down'&&n===state.orderQueue.length
      btn.setAttribute('aria-label',actionHelp('queue',key)+' '+product)
    }
  }
}

function refreshOrders(win,s) {
  const list=win.querySelector('#orderRows'),entries=orderEntries(s)
  const search=win.querySelector('.order-tools input')
  if(win.orderQuery!==undefined&&search.value!==win.orderQuery) search.value=win.orderQuery
  const compact=entries.length<5&&!search.value
  win.querySelector('.order-tools').hidden=compact
  if(compact) win.orderStage='all'
  const stage=win.orderStage||'all'
  const match=search.value&&productMatcher(search.value)
  const results=match?entries.filter(({order:o})=>match(o.name||o.customer)||match(products[o.product].name)||
    o.modelKey&&match(modelLabel(o.modelKey))):entries
  const queued=results.filter(e=>e.stage==='queued').length
  const counts={all:results.length,active:results.length-queued,queued}
  for(const [key,text] of [['all','Alle'],['active','In Produktion'],['queued','Warteliste']]) {
    const btn=win.querySelector('[data-queue="'+key+'"]')
    btn.setAttribute('aria-pressed',String(stage===key))
    setLabel(btn,tr(text)+' · '+counts[key])
  }

  // Match by order identity so that two identical lots remain independently selectable.
  if(win.expandedOrder&&!entries.some(e=>e.order===win.expandedOrder)) win.expandedOrder=null
  const visible=results.filter(e=>stage==='all'||(e.stage==='queued')===(stage==='queued'))
  const empty=win.querySelector('.order-empty')
  const saved=win.querySelector('.proposals')
  updateOrderSection(saved,stage==='all'&&!search.value?proposalList(s):'')
  empty.hidden=!!visible.length||!!saved.childElementCount
  if(!visible.length) setLabel(empty,tr(search.value?'Keine Treffer':'Keine Aufträge'))
  updateOrderSection(win.querySelector('.order-history'),orderHistory(s))

  const prior=new Map([...list.children].map(row=>[row.entry.order,row]))
  const swaps=s.orderQueue.includes(win.expandedOrder)?new Map():null
  const plans=scheduleOrders(s,s.orderQueue,swaps)
  for(const [index,entry] of visible.entries()) {
    const row=prior.get(entry.order)||orderRow(entry)
    prior.delete(entry.order)
    if(list.children[index]!==row) list.insertBefore(row,list.children[index]||null)
    const plan=plans.get(entry.order),figures=orderFigures(s,entry.order,plan)
    const n=entry.stage==='queued'?s.orderQueue.indexOf(entry.order)+1:0
    renderOrderRow(row,entry,n,plan,figures)
    const expanded=win.expandedOrder===entry.order
    row.firstElementChild.setAttribute('aria-expanded',String(expanded))
    const detail=row.querySelector('.order-detail')
    detail.hidden=!expanded
    if(expanded) {
      if(n) renderQueuePreview(row,n-1,plans,swaps)
      updateOrderSection(detail.firstElementChild,orderDetail(s,entry,figures))
    }
  }
  for(const row of prior.values()) row.remove()
}

// Compare suppliers without changing the order in transit. Only a priced lot spends money.
function installSuppliers() {
  const product=$('#supplyProduct')
  product.onchange=()=>{
    supplierMenu.product=+product.value
    refreshSuppliers(state)
  }
  for(const [id,name] of vendors.entries()) {
    const btn=document.createElement('button')
    btn.dataset.supply='vendor'
    btn.value=id
    btn.innerHTML='<strong></strong><span></span><b></b>'
    btn.firstElementChild.textContent=name
    $('#suppliers').append(btn)
  }
  supplierMenu.onclick=e=>{
    const btn=e.target.closest('[data-supply]')
    if(!btn||state!==supplierMenu.game) return
    const action=btn.dataset.supply,id=supplierMenu.product
    if(action==='vendor') chooseVendor(state,+btn.value)
    else if(action==='buy') {
      if(+btn.value<=affordableBlanks(state,id)) orderMaterials(state,+btn.value,id)
    } else {
      closeDealMenu()
      if(action==='fleet') return openSupply(btn.closest('#inbound')?state.purchase?.product??id:id)
      if(action==='market') marketIndex=id
      openPanel(action)
    }
    updateUI(true)
  }
}

function refreshSuppliers(s) {
  const id=supplierMenu.product,product=$('#supplyProduct'),dock=activeDock(s,'Eingang')
  const free=storage(s).free
  const {timing,gap,lots:qty,suggested,limit,issue}=supplyAdvice(s,id)
  setLabel($('#supplyTiming'),timing)
  $('#supplyTiming').classList.toggle('loss',gap<0)
  setLabel($('#supplierTitle'),tr('Lieferanten'))
  product.setAttribute('aria-label',tr('Einkauf'))
  const ids=purchaseProducts(s,id)
  if(product.options.length!==ids.length||product.lang!==language) {
    product.lang=language
    product.replaceChildren(...ids.map(i=>new Option(tr(products[i].material)+' · '+tr(products[i].name),i)))
    product.value=id
  }
  setLabel($('#supplyStock'),tr('Vorrat')+' '+s.stock[id]+' · '+tr('Angebot')+' '+s.available[id]+' · '+tr('Lagerplätze frei')+' '+free)
  setLabel($('#supplyScope'),tr(supplierScope))
  setLabel($('#supplyTerms strong'),tr('Lieferant'))
  setLabel($('#supplyTerms span'),tr('Stückpreis'))
  setLabel($('#supplyTerms b'),tr('Lieferzeit'))
  for(const btn of $('#suppliers').children) {
    const k=+btn.value
    btn.disabled=s.embargo===k
    btn.setAttribute('aria-pressed',s.vendor===k)
    setLabel(btn.querySelector('span'),btn.disabled?tr('pleite'):tr(unitMark(offer(s,id,k))))
    setLabel(btn.querySelector('b'),btn.disabled?'—':dealClock(motionSeconds(deliveryDays(k,dock))))
  }
  setLabel(supplierMenu.querySelector('[data-supply=fleet]'),tr('Transport'))
  setLabel(supplierMenu.querySelector('[data-supply=market]'),tr('Markt'))
  setLabel(supplierMenu.querySelector('.order-links [data-supply=storage]'),tr('Lager'))

  // Keep the arrival clock and disabled lots current without interrupting taps or keyboard focus.
  const inbound=$('#inbound'),lots=$('#purchaseLots'),p=s.purchase
  lots.hidden=!!p
  if(p) {
    const name=tr(shipmentTerms(s,p))
    const waiting=p.arrives<=s.time
    const status=waiting?tr('Anlieferung prüfen'):tr('Unterwegs')+' · '+dealClock(motionSeconds(p.arrives-s.time))
    if(!inbound.firstElementChild) inbound.innerHTML='<button data-supply="crew"></button>'
    setLabel(inbound.firstElementChild,name+' · '+p.qty+' × '+tr(products[p.product].material)+' · '+status)
    inbound.firstElementChild.dataset.supply=waiting?'crew':'fleet'
    return
  }
  setLabel(inbound,limit?tr('Bestellen')+' · '+tr(products[id].material)+' · '+vendors[s.vendor]:tr(issue))
  if(lots.childElementCount!==qty.length) {
    lots.replaceChildren(...qty.map(()=>{
      const btn=document.createElement('button')
      btn.dataset.supply='buy'
      return btn
    }))
  }
  for(const [i,n] of qty.entries()) {
    const btn=lots.children[i]
    btn.value=n
    btn.disabled=n>limit
    btn.classList.toggle('primary-action',n===suggested)
    setLabel(btn,(n===suggested?'★ ':'')+tr(n+' für '+mark(blankCost(s,id,n))))
  }
}

// Show who waits before either arrow is pressed. The affected neighbour is identified by its agreement.
function renderQueuePreview(row,index,plans,swaps) {
  const queue=state.orderQueue
  const describe=o=>tr(o.name)+' · '+tr(products[o.product].name)+(bindingOrder(o)?' · '+tr('Verbindlich'):'')
  const changes=[]
  for(const offset of [-1,1]) {
    if(!queue[index+offset]) continue
    const affected=queue[offset<0?index-1:index]
    const before=plans.get(affected)
    const after=swaps.get(affected)
    const delay=after.issue||before.issue?tr('Termin offen'):'+'+tr(Math.max(0,Math.ceil(after.load-before.load))+' Tage')
    const late=after.late?' ⚠ −'+tr(mark(after.penalty)):''
    changes.push((offset<0?'↑ ':'↓ ')+tr('Später')+' · '+describe(affected)+' · '+delay+late)
  }
  setLabel(row.querySelector('.order-effect'),changes.join('\n'))
}
