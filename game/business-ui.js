'use strict'

// Keep the target tied to the entry, even when a new auction arrives or a truck leaves the list.
function openDeal(item) {
  const {key,panel,id}=item
  if(key==='order') return item.ready?showOffer():showDealMenu(orderMenu)
  if(key==='purchase') return showDealMenu(supplierMenu)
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
  if(panel==='product') return showOffer()
  if(panel==='land') return showLot(id)
  if(panel==='fleet'&&key.startsWith('trip:')) {
    const trip=state.network.trips.find(t=>key==='trip:'+t.from+':'+t.to)
    if(trip) openFreight(trip,routeKey(trip))
    return
  }
  if(panel==='plant'&&key.startsWith('rival:')&&boycottAt(state,plantAt(state,id))) return showBoycott(id)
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
  const tool={market:'fleet',land:'district',plant:'hall',fleet:'fleet',object:'machines',visit:'region',rail:'cargo'}[item.panel]
  if(item.key==='pond') btn.prepend(pondIcon())
  else if(tool) btn.insertAdjacentHTML('afterbegin',toolMark(tool))
  else btn.prepend(panelIcon({offers:'market',holiday:'account'}[item.key]||item.panel))
  if(item.stock) btn.querySelector('small').innerHTML='<em></em><time></time><mark></mark>'
  btn.onclick=()=>openDeal(btn.deal)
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
function supplyBar(btn,{stock:{qty,lot,cover,orderLead},left,duration,waiting}) {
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
  const {stock:{id,qty,cover,orderLead},incoming,left,waiting}=item
  const material=tr(products[id].material)
  const estimate=cover===null?'':'≈'+dealClock(cover)
  const summary=[tr('Vorrat')+' · '+qty+' × '+material,estimate]
  if(incoming) summary.push(tr(item.source)+' +'+incoming)
  if(left!==null||orderLead) summary.push(tr('Lieferzeit')+' '+(orderLead?dealClock(orderLead):clock))
  else summary.push(tr(item.detail))

  // Subtract the displayed clocks so rounding never adds an extra second to a gap.
  let delta=''
  if(left!==null&&cover!==null) {
    const margin=secondsLeft(cover)-secondsLeft(left)
    const gap=clockText(Math.abs(margin))
    delta=(margin===0?'±':margin<0?'−':'+')+gap
    summary.push(tr(cover<left?'Lieferlücke':'Zeitpuffer')+' '+gap)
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
    if(key==='order') btn.setAttribute('aria-haspopup',item.ready?'false':'dialog')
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
    else if(activeMenu===orderMenu) refreshOrders(entries)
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

// Both popups share dismissal, focus and placement, including the two-row phone layout.
const orderMenu=document.getElementById('orderMenu'),supplierMenu=document.getElementById('supplierMenu')
let activeMenu=null
function positionDealMenu() {
  if(!activeMenu) return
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
  menu.game=null
  if(menu===orderMenu) $('#orderRows').replaceChildren()
  menu.trigger.setAttribute('aria-expanded','false')
  dismissButtonHelp()
  if(restore) menu.trigger.focus({preventScroll:true})
}
function showDealMenu(menu,stage='all') {
  if(floorPlan||state.lost) return
  if(activeMenu===menu) return closeDealMenu()
  closeDealMenu()
  activeMenu=menu
  menu.game=state
  menu.hidden=false
  menu.trigger.setAttribute('aria-expanded','true')
  menu.querySelector('[data-queue=close]').setAttribute('aria-label',tr('Schließen'))
  if(menu===orderMenu) {menu.stage=stage;refreshOrders(orderEntries(state))}
  else {
    $('#supplyProduct').replaceChildren()
    menu.product=menu.trigger.deal.stock.id
    delete state.reorderProduct
    refreshSuppliers(state)
  }
  positionDealMenu()
  menu.querySelector('button').focus({preventScroll:true})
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
  for(const menu of [orderMenu,supplierMenu]) {
    menu.trigger=$('[aria-controls="'+menu.id+'"]')
    menu.querySelector('[data-queue=close]').onclick=()=>closeDealMenu(true)
  }
  orderMenu.querySelector('.title').prepend(panelIcon('order'))
  supplierMenu.querySelector('.title').insertAdjacentHTML('afterbegin',toolMark('fleet'))
  installSuppliers()
  new ResizeObserver(positionDealMenu).observe($('#business'))
  const outside=e=>{
    if(activeMenu&&!activeMenu.contains(e.target)&&!activeMenu.trigger.contains(e.target)) closeDealMenu()
  }
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  orderMenu.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn||orderMenu.game!==state) return
    const action=btn.dataset.queue
    const entry=btn.closest('article')?.entry
    if(['all','active','queued'].includes(action)) {
      orderMenu.stage=action
      refreshOrders(orderEntries(state))
      return
    }
    if(['up','down','remove'].includes(action)) {
      editOrder(state,entry.order,action)
      updateUI(true)
      if(btn.isConnected) btn.scrollIntoView({block:'nearest'})
      return
    }
    closeDealMenu()
    if(action==='offers') showOffer()
    if(action==='book') openPanel('order')
    if(action==='line') openDeal({panel:'object',id:entry.line})
    if(action==='product') showCatalog(entry.order.product)
  }
}

function orderRow(entry) {
  const {order,stage,line}=entry
  const row=document.createElement('article')
  row.dataset.stage=stage
  const target=stage==='queued'?'product':stage==='active'&&line?'line':'book'
  row.innerHTML='<button class="order-slip" data-queue="'+target+'">'+researchSample(productTech(order.product))+
    '<span><strong></strong><small></small><small></small></span><b></b><i></i></button>'
  if(stage==='queued') {
    const controls=document.createElement('div')
    controls.className='order-controls'
    for(const [action,symbol] of [['up','↑'],['down','↓'],['remove','×']]) {
      if(bindingOrder(order)&&action==='remove') continue
      const btn=document.createElement('button')
      btn.dataset.queue=action
      btn.textContent=symbol
      controls.append(btn)
    }
    row.append(controls)
    const preview=document.createElement('small')
    preview.className='order-effect'
    row.append(preview)
  }
  return row
}

function renderOrderRow(row,entry,n) {
  const {order,stage,line,left,done}=entry
  row.entry=entry
  const slip=row.firstElementChild
  const queued=stage==='queued'
  const title=queued?n+'. ':line?tr('Linie '+line)+' · ':''
  const product=tr(products[order.product].name)+(order.modelKey?' · '+tr(modelLabel(order.modelKey)):'')
  const quantity=(queued?'':done+' / ')+order.qty
  const customer=tr(order.name||order.customer)
  const price=order.internal?'':' · '+tr(unitMark(order.price??order.rate))
  const due=order.spot?tr('Offen'):tr(dateAt(order.due))
  const label=queued?bindingOrder(order)?'Verbindlich':'Vorgemerkt':stage==='pickup'?'Seitentor':'In Produktion'
  setLabel(slip.querySelector('strong'),title+quantity+' × '+product)
  setLabel(slip.querySelector('small'),customer+price)
  setLabel(slip.querySelector('small:last-child'),tr(label)+' · '+due)
  setLabel(slip.querySelector('b'),left===0?tr('Überfällig'):dealClock(left))
  dealProgress(slip,entry)
  if(queued) {
    row.querySelector('[data-queue=up]').disabled=n===1
    row.querySelector('[data-queue=down]').disabled=n===state.orderQueue.length
    for(const btn of row.querySelector('.order-controls').children) btn.setAttribute('aria-label',actionHelp('queue',btn.dataset.queue)+' '+product)
  }
}

function refreshOrders(entries) {
  const list=$('#orderRows')
  setLabel($('#orderMenuTitle'),tr('Aufträge')+' · '+entries.length)
  for(const [stage,text] of [['all','Alle'],['active','In Produktion'],['queued','Warteliste']]) {
    const btn=orderMenu.querySelector('[data-queue="'+stage+'"]')
    btn.setAttribute('aria-pressed',String(orderMenu.stage===stage))
    setLabel(btn,tr(text))
  }
  if(orderMenu.stage!=='all') entries=entries.filter(e=>(e.stage==='queued')===(orderMenu.stage==='queued'))
  setLabel(orderMenu.querySelector('.order-links [data-queue=book]'),tr('Auftragsbuch'))
  setLabel(orderMenu.querySelector('[data-queue=offers]'),'+ '+tr('Angebote'))
  if(!entries.length) return setLabel(list,tr('Keine Aufträge'))
  if(!list.children.length) list.replaceChildren()

  // Match by order identity so that two identical lots remain independently selectable.
  const prior=new Map([...list.children].map(row=>[row.entry.order,row]))
  let queued=0
  const swaps=new Map(),plans=scheduleOrders(state,state.orderQueue,swaps)
  for(const [index,entry] of entries.entries()) {
    const row=prior.get(entry.order)||orderRow(entry)
    prior.delete(entry.order)
    if(list.children[index]!==row) list.insertBefore(row,list.children[index]||null)
    if(entry.stage==='queued') queued++
    renderOrderRow(row,entry,queued)
    if(entry.stage==='queued') renderQueuePreview(row,queued-1,plans,swaps)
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
  setLabel($('#supplierTitle'),tr('Lieferanten'))
  product.setAttribute('aria-label',tr('Einkauf'))
  if(product.options.length!==s.skills.length||product.lang!==language) {
    product.lang=language
    product.replaceChildren(...s.skills.map(i=>new Option(tr(products[i].material)+' · '+tr(products[i].name),i)))
    product.value=id
  }
  setLabel($('#supplyStock'),tr('Vorrat')+' '+s.stock[id]+' · '+tr('Angebot')+' '+s.available[id]+' · '+tr('Lagerplätze frei')+' '+free)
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
    const name=vendors[p.vendor]??siteAt(s,p.source)?.name??tr('Nachbarwerk')
    const waiting=p.arrives<=s.time
    const status=waiting?tr('Anlieferung prüfen'):tr('Unterwegs')+' · '+dealClock(motionSeconds(p.arrives-s.time))
    if(!inbound.firstElementChild) inbound.innerHTML='<button data-supply="crew"></button>'
    setLabel(inbound.firstElementChild,name+' · '+p.qty+' × '+tr(products[p.product].material)+' · '+status)
    inbound.firstElementChild.dataset.supply=waiting?'crew':'fleet'
    return
  }
  const limit=affordableBlanks(s,id),qty=purchaseLots(limit)
  const issue=s.embargo===s.vendor?'Lieferant gesperrt':!free?'Ziellager voll':!s.available[id]?'Keine freie Ware':'Geld fehlt'
  setLabel(inbound,limit?tr('Bestellen')+' · '+vendors[s.vendor]:tr(issue))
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
    setLabel(btn,tr(n+' für '+mark(blankCost(s,id,n))))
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
