'use strict'

// Keep the target tied to the entry, even when a new auction arrives or a truck leaves the list.
function openDeal({key,panel,id}) {
  if(key==='order') return orderMenu.hidden?showOrders():closeOrders()
  if(panel==='market') marketIndex=state.purchase?.product??null
  if(panel==='product') return showOffer()
  if(panel==='land') return showLot(id)
  if(panel==='plant') return visitSite(id)
  if(panel==='object') {
    selected=state.objects.find(o=>o.type==='press'&&o.lineId===id)
    if(!selected) return
  }
  openPanel(panel)
}

function dealClock(left) {
  if(left===null) return ''
  if(!left) return '0:00'
  const seconds=secondsLeft(left)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

function initDeal(btn,item) {
  btn.dataset.deal=item.key
  btn.innerHTML='<span><b></b><strong></strong><small></small></span><i aria-hidden="true"></i>'
  const tool={market:'fleet',land:'district',plant:'hall',fleet:'fleet',object:'machines',visit:'region',rail:'cargo'}[item.panel]
  if(tool) btn.insertAdjacentHTML('afterbegin',toolMark(tool))
  else btn.prepend(panelIcon({offers:'market',holiday:'account'}[item.key]||item.panel))
  btn.onclick=()=>openDeal(btn.deal)
}

// The summary and the individual contracts use the same time scale and urgency colours.
function dealProgress(btn,{left,duration}) {
  const fraction=duration?Math.min(1,left/duration):0
  const remaining=Math.ceil(fraction*1000)/10+'%'
  const tone=left===null?'open':!left||fraction<=.1?'late':fraction<=.25?'soon':'normal'
  if(btn.dataset.tone!==tone) btn.dataset.tone=tone
  if(btn.style.getPropertyValue('--left')!==remaining) btn.style.setProperty('--left',remaining)
}

function renderDeal(btn,item) {
  const {key,title,detail,left}=item
  const clock=dealClock(left)
  dealProgress(btn,item)

  // Dates and descriptions change less often than the timer. Keep their full text in the help.
  if(!btn.deal||btn.deal.title!==title||btn.deal.detail!==detail||btn.lang!==language) {
    btn.lang=language
    const label={auction:'Auktion',holiday:'Prämie',tender:'Ausschreibung',cash:'Zahlungen'}[key]||title
    const brief=['offers','tender','auction'].includes(key)?detail.replace(/ · [^·]+$/,''):detail
    setLabel(btn.querySelector('strong'),tr(label))
    setLabel(btn.querySelector('small'),tr(brief))
  }
  setLabel(btn.querySelector('b'),clock)
  const summary=tr(title)+' · '+tr(detail)+(clock?' · '+(left?tr('Restzeit')+' '+clock:tr('Abgelaufen')):'')
  if(btn.getAttribute('aria-description')!==summary) btn.setAttribute('aria-description',summary)
  btn.deal=item
}

// Use whole cards at every width, with swiping and paging for narrow screens.
function sizeDeals() {
  const strip=$('#business'),list=$('#deals'),count=list.childElementCount
  const min=182,overflow=strip.clientWidth<count*min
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
  installOrderMenu()
  const list=$('#deals')
  list.onscroll=dealArrows
  $('#earlierDeals').onclick=()=>list.scrollBy(-list.clientWidth,0)
  $('#laterDeals').onclick=()=>list.scrollBy(list.clientWidth,0)
  new ResizeObserver(sizeDeals).observe($('#business'))
}

// Update existing buttons in place so the clock never interrupts a tap, hover or keyboard focus.
function updateDeals(s) {
  const list=$('#deals'),entries=orderEntries(s),items=businessItems(s,entries)
  if(!orderMenu.hidden) {
    if(orderMenu.game!==s||games.open||registry.open||decisionDesk.open) closeOrders()
    else refreshOrders(entries)
  }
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
  for(const [index,item] of items.entries()) renderDeal(list.children[index],item)
}

// Keep the open list anchored above the business strip on both rows of the phone layout.
const orderMenu=document.getElementById('orderMenu')
function positionOrders() {
  if(orderMenu.hidden) return
  const top=$('#business').getBoundingClientRect().top
  const left=$('#counter').getBoundingClientRect().left
  orderMenu.style.bottom=(innerHeight-top+4)+'px'
  orderMenu.style.maxHeight=Math.max(0,top-10)+'px'
  orderMenu.style.left=Math.max(5,Math.min(left,innerWidth-orderMenu.offsetWidth-5))+'px'
}

function closeOrders(restore=false) {
  if(orderMenu.hidden) return
  orderMenu.hidden=true
  orderMenu.game=null
  $('#orderRows').replaceChildren()
  $('#counter').setAttribute('aria-expanded','false')
  dismissButtonHelp()
  if(restore) $('#counter').focus({preventScroll:true})
}
function showOrders() {
  if(floorPlan||state.lost) return
  orderMenu.game=state
  orderMenu.hidden=false
  $('#counter').setAttribute('aria-expanded','true')
  refreshOrders(orderEntries(state))
  positionOrders()
  orderMenu.querySelector('button').focus({preventScroll:true})
}

function orderKeys(e) {
  if(orderMenu.hidden) return false
  if(e.key==='Escape') {
    e.preventDefault()
    closeOrders(true)
    return true
  }
  return orderMenu.contains(e.target)
}

// Allow scrolling and tapping a row while the clock ticks or a shipment is picked up.
function installOrderMenu() {
  orderMenu.querySelector('.title').prepend(panelIcon('order'))
  new ResizeObserver(positionOrders).observe($('#business'))
  const outside=e=>{
    if(!orderMenu.hidden&&!orderMenu.contains(e.target)&&!e.target.closest('#counter')) closeOrders()
  }
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  orderMenu.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn||orderMenu.game!==state) return
    const action=btn.dataset.queue
    const entry=btn.closest('article')?.entry
    if(['up','down','remove'].includes(action)) {
      editOrder(state,entry.order,action)
      updateUI(true)
      if(btn.isConnected) btn.scrollIntoView({block:'nearest'})
      return
    }
    closeOrders(action==='close')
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
      if(order.tender&&action==='remove') continue
      const btn=document.createElement('button')
      btn.dataset.queue=action
      btn.textContent=symbol
      controls.append(btn)
    }
    row.append(controls)
  }
  return row
}

function renderOrderRow(row,entry,n) {
  const {order,stage,line,left,done}=entry
  row.entry=entry
  const slip=row.firstElementChild
  const queued=stage==='queued'
  const title=queued?n+'. ':line?tr('Linie '+line)+' · ':''
  const product=tr(products[order.product].name)
  const quantity=(queued?'':done+' / ')+order.qty
  const customer=tr(order.name||order.customer)
  const price=order.internal?'':' · '+tr(unitMark(order.price??order.rate))
  const due=order.spot?tr('Offen'):tr(dateAt(order.due))
  const label=queued?order.tender?'Verbindlich':'Vorgemerkt':stage==='pickup'?'Seitentor':'In Produktion'
  setLabel(slip.querySelector('strong'),title+quantity+' × '+product)
  setLabel(slip.querySelector('small'),customer+price)
  setLabel(slip.querySelector('small:last-child'),tr(label)+' · '+due)
  setLabel(slip.querySelector('b'),left===0?tr('Überfällig'):dealClock(left))
  dealProgress(slip,entry)
  if(queued) {
    row.querySelector('[data-queue=up]').disabled=n===1
    row.querySelector('[data-queue=down]').disabled=n===state.orderQueue.length
    for(const btn of row.lastElementChild.children) btn.setAttribute('aria-label',actionHelp('queue',btn.dataset.queue)+' '+product)
  }
}

function refreshOrders(entries) {
  const list=$('#orderRows')
  setLabel($('#orderMenuTitle'),tr('Aufträge')+' · '+entries.length)
  setLabel(orderMenu.querySelector('.order-links [data-queue=book]'),tr('Auftragsbuch'))
  setLabel(orderMenu.querySelector('[data-queue=offers]'),'+ '+tr('Angebote'))
  orderMenu.querySelector('[data-queue=close]').setAttribute('aria-label',tr('Schließen'))
  if(!entries.length) return setLabel(list,tr('Keine Aufträge'))
  if(!list.children.length) list.replaceChildren()

  // Match by order identity so that two identical lots remain independently selectable.
  const prior=new Map([...list.children].map(row=>[row.entry.order,row]))
  let queued=0
  for(const [index,entry] of entries.entries()) {
    const row=prior.get(entry.order)||orderRow(entry)
    prior.delete(entry.order)
    if(list.children[index]!==row) list.insertBefore(row,list.children[index]||null)
    if(entry.stage==='queued') queued++
    renderOrderRow(row,entry,queued)
  }
  for(const row of prior.values()) row.remove()
}
