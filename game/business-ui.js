'use strict'

// Keep the target tied to the entry, even when a new auction arrives or a truck leaves the list.
function openDeal({panel,id}) {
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
  const seconds=Math.max(1,Math.ceil(left/(speed||1)))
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

// A short bar shows time remaining. The count on the second line is actual work completed.
function renderDeal(btn,item) {
  const {key,title,detail,left,duration}=item
  const clock=dealClock(left)
  const fraction=duration?Math.min(1,left/duration):0
  const remaining=Math.ceil(fraction*1000)/10+'%'
  const tone=left===null?'open':!left||fraction<=.1?'late':fraction<=.25?'soon':'normal'
  if(btn.dataset.tone!==tone) btn.dataset.tone=tone
  if(btn.style.getPropertyValue('--left')!==remaining) btn.style.setProperty('--left',remaining)

  // Dates and descriptions change less often than the timer. Keep their full text in the help.
  if(!btn.deal||btn.deal.title!==title||btn.deal.detail!==detail||btn.lang!==language) {
    btn.lang=language
    const label={auction:'Auktion',holiday:'Prämie',tender:'Ausschreibung',cash:'Zahlungen'}[key]||title
    const brief=['order','offers','next','tender','auction'].includes(key)?detail.replace(/ · [^·]+$/,''):detail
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
  const list=$('#deals')
  list.onscroll=dealArrows
  $('#earlierDeals').onclick=()=>list.scrollBy(-list.clientWidth,0)
  $('#laterDeals').onclick=()=>list.scrollBy(list.clientWidth,0)
  new ResizeObserver(sizeDeals).observe($('#business'))
}

// Update existing buttons in place so the clock never interrupts a tap, hover or keyboard focus.
function updateDeals(s) {
  const list=$('#deals'),items=businessItems(s)
  if(!s.job) items.unshift({key:'order',title:'Auftrag',detail:'Auftrag erfüllt',panel:'order',left:null,duration:null})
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
