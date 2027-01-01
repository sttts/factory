'use strict'

// Use the same ID for the stock bar, its hover and the material selected on release.
function materialKey(row) {
  return row.part??row.stock.id
}
function materialName(row) {
  return tr(recipeInputName(row.stock.id,row.part||'blank'))
}
function materialId(value) {
  return Object.hasOwn(departments,value)?value:+value
}
function supplyColumn(node) {
  const part=node?.closest('[data-material]')
  return part?materialId(part.dataset.material):null
}

function materialDate(s,seconds,compact=false) {
  return lotDate(Math.floor(s.time+seconds/secondsPerDay),compact)
}

function materialNote(s,row) {
  const {orderBy,slack,waiting,blocked,places,demand}=row
  if(row.receiptBlocked) return tr('Lieferlücke')+' · '+tr('Entladung unterbrochen')
  if(blocked||waiting) return tr(blocked||row.detail)
  if(orderBy<0&&places.inbound&&slack>=0) return tr('Restbestellung überfällig')+' · '+tr('Es fehlen {0}').replace('{0}',demand.missing)
  if(slack<0||orderBy<0) {
    const days=Math.ceil(-Math.min(orderBy??0,slack??0)/secondsPerDay)
    return days===1?tr('1 Tag fehlt'):tr('{0} Tage fehlen').replace('{0}',days)
  }
  if(orderBy!=null) return tr('Bis {0} bestellen').replace('{0}',materialDate(s,orderBy))
  if(row.part&&(row.incoming||places.unloading)) return tr(row.detail)
  if(demand.missing) return tr('Fehlmenge')+' '+demand.missing
  if(slack!=null) {
    const days=Math.floor(slack/secondsPerDay)
    return days===0?tr('Pünktlich'):days===1?tr('1 Tag Puffer'):tr('{0} Tage Puffer').replace('{0}',days)
  }
  if(places.inbound) return tr('Unterwegs')
  return row.part||demand.orders?tr('Bedarf gedeckt'):''
}

// The button stays a single control. While reading it, leave every material under the same finger or cursor.
function renderMaterialStrip(btn,rows) {
  const multi=rows.length>1
  btn.toggleAttribute('data-multi',multi)
  let strip=btn.querySelector('.material-strip')
  if(!multi) {
    strip?.remove()
    btn.querySelector('.material-more')?.remove()
    return
  }
  if(!strip) {
    strip=document.createElement('em')
    strip.className='material-strip'
    btn.append(strip)
    btn.querySelector('strong').after(Object.assign(document.createElement('sub'),{className:'material-more'}))
  }
  const hidden=rows.length-($('#deals').icons?2:3)
  setLabel(btn.querySelector('.material-more'),hidden>0?'+'+hidden:'')
  let visible=rows.slice(0,3)
  const reading=btn.matches(':active,:focus-visible,[data-preview]')||!$('#deals').icons&&btn.matches(':hover')
  if(reading&&btn.dealGame===state) {
    const fixed=[...strip.children].map(col=>rows.find(r=>materialKey(r)===supplyColumn(col))).filter(Boolean)
    visible=[...new Set([...fixed,...visible])].slice(0,3)
  }
  const key=visible.map(materialKey).join(',')
  if(strip.key!==key) {
    strip.key=key
    strip.innerHTML=visible.map(materialKey).map(id=>'<em data-material="'+id+'">'+sampleImage(id,true)+
      '<data></data><span class="material-need"></span><u></u></em>').join('')
  }
  for(const [i,row] of visible.entries()) {
    const slot=strip.children[i]
    setLabel(slot.querySelector('data'),String(row.available))
    setLabel(slot.querySelector('.material-need'),row.needed?' / '+row.needed:'')
    supplyBar(slot,row)
  }
}

// The date of the order and the arrival of an existing load answer different questions.
function materialDates(s,row) {
  const {stock:{gap,cover},available,left,waiting,orderBy,slack}=row
  const eta=gap?.incoming.left??left,until=gap?.cover??cover
  const arrival=eta!=null&&!waiting
  const note=!arrival||orderBy!=null||slack<0||row.receiptBlocked?materialNote(s,row):''
  const arrives=arrival?tr('Ankunft {0}').replace('{0}',materialDate(s,eta)):''
  const lasts=available&&until!=null&&(arrival||orderBy!=null)?tr('Vorrat bis {0}').replace('{0}',materialDate(s,until)):''
  return [note,arrives,lasts].filter(Boolean).map(date=>'<i>'+date+'</i>').join('')
}

const hoverShipmentList='<ul class="supply-hover-loads" hidden></ul><small class="supply-hover-overflow" hidden></small>'

// Match the rail's order, with one entry per shipment even if its first pallet goes directly to production.
function refreshHoverShipments(s,row,host) {
  const list=host.querySelector('.supply-hover-loads')
  const loads=[...row.loads].sort((a,b)=>(a.firstReadyIn??supplyReadyIn(a))-(b.firstReadyIn??supplyReadyIn(b)))
  const receivingClosed=!receivingClerkAvailable(s)
  const entries=loads.map(load=>{
    const name=load.purchase?shipmentSender(s,load.purchase):load.source
    const left=load.purchase?Math.max(0,motionSeconds(load.at-s.time)-receivingDockPause):load.left
    const waits=receivingClosed&&load.purchase&&load.left<=receivingApproach
    const status=tr(load.parked?'An der Rampe':waits?'Wartet auf Wareneingang':'Ankunft in')+
      (load.parked||waits?'':' '+dealClock(left))
    return [tr(name)+' · '+load.incoming,status]
  })
  if(row.receipt) entries.unshift([materialName(row)+' · '+row.receipt.incoming,
    tr(!Number.isFinite(row.receipt.readyIn)||stockArea(s).buildUntil>s.time?'Entladung unterbrochen':'Wird entladen')])
  const unlisted=row.places.inbound-loads.reduce((sum,load)=>sum+load.incoming,0)
  if(unlisted>0) entries.push([tr('Güterzug')+' · '+unlisted,tr('Entladung unterbrochen')])
  const key=JSON.stringify(entries)
  if(list.shipments===key) return
  list.shipments=key
  if(list.childElementCount!==entries.length) {
    const table=list.closest('.material-table')
    if(table) table.fitSize=''
    list.hidden=!entries.length
    list.nextElementSibling.hidden=true
    list.innerHTML='<li><span></span><strong></strong></li>'.repeat(entries.length)
  }
  for(const [i,[name,status]] of entries.entries()) {
    const item=list.children[i]
    setLabel(item.firstElementChild,name)
    setLabel(item.lastElementChild,status)
  }
}

// Keep the full quantities on the rail and use the standard supplier window for receipts beyond the preview.
function fitHoverShipments(host,height,single=false) {
  const lists=[...host.querySelectorAll('.supply-hover-loads:not([hidden])')]
  const root=host.firstElementChild
  const size=[height,host.offsetWidth,...lists.map(list=>list.childElementCount)].join('/')
  if(single&&root.shipmentFit===size&&host.offsetHeight<=height) return
  root.shipmentFit=size
  const entries=[]
  for(const list of lists) {
    list.nextElementSibling.hidden=true
    for(const entry of list.children) entry.hidden=false
    entries.push(...[...list.children].reverse())
  }
  entries.sort((a,b)=>a.matches(':first-child')-b.matches(':first-child'))
  for(const entry of entries) {
    if(host.offsetHeight<=height) break
    const list=entry.parentElement,more=list.nextElementSibling
    entry.hidden=true
    const count=list.querySelectorAll('li[hidden]').length
    more.hidden=false
    setLabel(more,tr('Weitere Lieferungen')+' · '+count)
  }
}

// A buying mandate covers raw materials. The decision to source parts stays separate.
function materialModes(s,rows,includeOwner=false) {
  const modes=[]
  if(rows.some(row=>!row.part)) {
    const buyer=supervision(s,0,'buying')&&buyingStatus(s)
    const raw=buyer?buyer.label:tr(s.autoBuy?'Automatisch':'Manuell')
    modes.push(tr('Rohstoffe')+' · '+raw+(includeOwner&&buyer?' · '+buyer.owner:''))
  }
  if(rows.some(row=>row.part)) modes.push(tr('Teilezukauf')+' · '+tr(s.network.buyParts?'Ein':'Aus'))
  return modes
}

// Keep every material on the same ledger while the pointer moves between columns.
function materialOverview(s,rows,host,id,order) {
  for(const entry of rows) {
    const key=materialKey(entry)
    if(!order.has(key)) order.set(key,order.size)
  }
  const sorted=[...rows].sort((a,b)=>order.get(materialKey(a))-order.get(materialKey(b)))
  const heading=name=>'<span><canvas></canvas>'+tr(name)+'</span>'
  const value=n=>n?'<b>'+n+'</b>':'<b class="empty">0</b>'
  const contents=sorted.map(row=>{
    const {places:{inbound,machines},rank}=row
    const key=materialKey(row)
    return '<div class="material-row" data-rank="'+rank+'" data-material="'+key+'"><div>'+sampleImage(key,true)+materialName(row)+
      '</div>'+value(inbound)+value(Math.max(0,row.available-machines))+value(machines)+'<u aria-hidden="true"></u><small>'+materialDates(s,row)+
      '</small>'+hoverShipmentList+'</div>'
  }).join('')

  const modes=materialModes(s,rows)
  const count=tr('{0} Materialien').replace('{0}',rows.length)
  const card='<div class="material-table"><div class="material-row"><strong>'+count+'</strong>'+
    heading('Unterwegs')+heading('Lager')+heading('Maschinen')+'</div>'+contents+
    '<div class="stock-mode"><span>'+modes.join('</span><span>')+'</span></div></div>'
  const vintage=supplierYear(s,nextSupplierTruck(s))
  const key=[card,year(s),vintage,s.product].join('|')
  if(host.firstElementChild?.stockKey!==key) {
    host.innerHTML=card
    const line=rows.find(row=>row.stock.id===s.product)||rows[0]
    supplyPictures(s,line,host.querySelectorAll('canvas'),[0,12,0],vintage)
    host.firstElementChild.stockKey=key
  }
  for(const [i,entry] of host.querySelectorAll('[data-material]').entries()) {
    entry.toggleAttribute('data-pointed',materialKey(sorted[i])===id)
    supplyBar(entry,sorted[i])
    refreshHoverShipments(s,sorted[i],entry)
  }
}

// Fit the real translated rows above the tile. Drop decoration before deferring low-priority stock.
function fitMaterialOverview(host,height) {
  const table=host.firstElementChild
  const size=height+'/'+host.offsetWidth
  if(table.fitSize===size&&host.offsetHeight<=height) return
  table.fitSize=size
  const entries=[...table.querySelectorAll('[data-rank]')]
  const label=table.querySelector('.material-row strong')
  label.textContent=tr('{0} Materialien').replace('{0}',entries.length)
  table.classList.remove('dense','compact')
  for(const row of entries) row.hidden=false
  for(const mode of ['dense','compact']) {
    if(host.offsetHeight<=height) return
    table.classList.add(mode)
  }
  fitHoverShipments(host,height)
  if(host.offsetHeight<=height) return

  // Keep the most urgent rows in view on low landscape displays. Resizing can restore all of them.
  entries.reverse().sort((a,b)=>b.dataset.rank-a.dataset.rank)
  let visible=entries.length
  for(const row of entries) {
    if(host.offsetHeight<=height||visible<=1) break
    row.hidden=true
    visible--
  }
  label.textContent=visible+' / '+entries.length
}

// A component opens Purchasing directly, so show its deadline before the click.
function materialDeadline(s,by) {
  if(by==null) return ''
  if(by>=0) return materialDate(s,by,true)
  const days=Math.ceil(-by/secondsPerDay)
  return '−'+(days===1?tr('1 Tag'):tr('{0} Tage').replace('{0}',days))
}

// Both presentations use the same material buttons. Refresh amounts without reordering a live choice.
const materialsPerPage=5
function refreshMaterialPicker(s,rows) {
  const picker=$('#supplyProduct'),list=$('#supplyChoices'),id=supplierMenu.product
  const byId=new Map(rows.map(row=>[materialKey(row),row]))
  const ids=new Set([...byId.keys(),...purchaseProducts(s,id)])
  const options=new Map([...list.children].map(btn=>[materialId(btn.value),btn]))
  const caption=$('.material-caption')
  let changed=options.size!==ids.size
  setLabel(picker.firstElementChild,tr('{0} Materialien').replace('{0}',ids.size))
  for(const [key,btn] of options) if(!ids.has(key)) btn.remove()
  for(const key of ids) {
    const row=byId.get(key),btn=options.get(key)||document.createElement('button')
    if(!btn.firstChild) {
      changed=true
      btn.setAttribute('role','option')
      btn.value=key
      btn.innerHTML=sampleImage(key,true)+'<strong></strong><span></span><small></small><data></data><time></time>'
      list.append(btn)
    }
    const selected=key===id
    const name=row?materialName(row):tr(products[key].material)
    const qty=row?.stock.qty??stockForecast(s,key).qty
    const inventory=tr(qty+' auf Lager'),note=row?materialNote(s,row):''
    const label=[name,inventory,note].filter(Boolean).join(' · '),rank=String(row?.rank??3)
    if(btn.ariaSelected===String(selected)&&btn.ariaLabel===label&&btn.dataset.rank===rank) continue
    btn.tabIndex=selected?0:-1
    btn.ariaSelected=String(selected)
    btn.ariaLabel=label
    btn.dataset.rank=rank
    setLabel(btn.querySelector('strong'),name)
    setLabel(btn.querySelector('span'),inventory)
    setLabel(btn.querySelector('small'),note)
    setLabel(btn.querySelector('data'),String(qty))
    setLabel(btn.lastElementChild,materialDeadline(s,row?.orderBy))
    if(selected) {
      caption.dataset.rank=rank
      setLabel(caption.firstElementChild,name)
      setLabel(caption.lastElementChild,note)
    }
  }

  // Follow an external selection from the business strip, never snap back during a swipe.
  if(!changed&&picker.value===String(id)) return
  picker.value=id
  picker.hidden=ids.size===1
  list.classList.toggle('named',ids.size<=2)
  list.style.setProperty('--slots',Math.min(materialsPerPage,ids.size))
  if(picker.hidden) toggleMaterials(false)
  else revealMaterial()
}

function materialRange() {
  const list=$('#supplyChoices'),count=list.childElementCount
  const pages=count>materialsPerPage&&list.ariaOrientation==='horizontal'
  const extent=Math.max(1,list.scrollWidth-list.clientWidth)
  const first=pages?Math.round(list.scrollLeft/extent*(count-materialsPerPage)):0
  setLabel($('#supplyProduct span'),pages?(first+1)+'–'+(first+materialsPerPage)+' / '+count:'')
  list.previousElementSibling.disabled=first<=0
  list.nextElementSibling.disabled=first+materialsPerPage>=count
}

// Reveal just the selected entry without moving the map or scrolling the supplier prices out of view.
function revealMaterial() {
  const list=$('#supplyChoices'),chosen=list.querySelector('[aria-selected=true]')
  if(!chosen) return
  const vertical=list.ariaOrientation==='vertical'
  const hide=vertical||list.childElementCount<=materialsPerPage
  list.previousElementSibling.hidden=hide
  list.nextElementSibling.hidden=hide

  // WebKit can snap back to the old column when the rows fold into a strip.
  if(!vertical) {
    list.style.scrollSnapType='none'
    requestAnimationFrame(()=>list.style.removeProperty('scroll-snap-type'))
  }
  const pos=vertical?'scrollTop':'scrollLeft'
  const offset=vertical?chosen.offsetTop:chosen.offsetLeft
  const size=vertical?chosen.offsetHeight:chosen.offsetWidth
  const room=vertical?list.clientHeight:list.clientWidth
  list[pos]=Math.max(0,Math.min(offset,Math.max(list[pos],offset+size-room)))
  materialRange()
}

function toggleMaterials(open,focus=false) {
  const list=$('#supplyChoices'),picker=$('#supplyProduct')
  picker.setAttribute('aria-expanded',open)
  list.ariaOrientation=open?'vertical':'horizontal'
  revealMaterial()
  if(focus) (open?list.querySelector('[aria-selected=true]'):picker).focus({preventScroll:true})
}

// Pick up current priorities when the player opens another material from the business strip.
function resetMaterialPicker() {
  $('#supplyChoices').replaceChildren()
  toggleMaterials(false)
}

function installMaterialPicker() {
  const picker=$('#supplyProduct'),list=$('#supplyChoices')
  picker.onclick=()=>toggleMaterials(picker.getAttribute('aria-expanded')!=='true')
  picker.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key)) return
    e.preventDefault()
    toggleMaterials(true,true)
  }
  list.onscroll=materialRange
  new ResizeObserver(materialRange).observe(list)
  list.parentElement.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn) return
    if(btn.dataset.materialPage) {
      list.scrollBy({left:Number(btn.dataset.materialPage)*list.clientWidth,behavior:reducedDeals.matches?'instant':'smooth'})
      return
    }
    const key=materialId(btn.value)
    if(typeof key==='string') return showSupplierMenu(key)
    supplierMenu.product=key
    refreshSuppliers(state)
    if(list.ariaOrientation==='vertical') toggleMaterials(false,true)
  }
  list.onkeydown=e=>{
    const selected=e.target
    const next={ArrowDown:selected.nextElementSibling,ArrowUp:selected.previousElementSibling,
      ArrowRight:selected.nextElementSibling,ArrowLeft:selected.previousElementSibling,
      Home:list.firstElementChild,End:list.lastElementChild}
    if(!Object.hasOwn(next,e.key)) return
    e.preventDefault()
    next[e.key]?.focus()
  }
}
