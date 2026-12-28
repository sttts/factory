'use strict'

// The market may list materials before the factory has researched the finished product.
function purchaseProducts(s,id) {
  const ids=new Set(s.skills.includes(id)?s.skills:[id,...s.skills])
  for(const o of s.objects) if(shopMaterials[o.type]) ids.add(shopMaterials[o.type][0])
  return [...ids]
}

// A large assortment should not push the actual purchase buttons out of reach.
function buyingChoice(s,id) {
  const ids=purchaseProducts(s,id)
  if(ids.length<2) return ''
  if(ids.length<=5) return group(...ids.map(k=>button(products[k].name,'marketItem:'+k,id===k)))
  return '<select class="buy-selector" aria-label="Produkt">'+ids.map(k=>
    '<option value="'+k+'" '+(k===id?'selected':'')+'>'+products[k].name+'</option>').join('')+'</select>'
}

const boardSize=7
function marketBoard(id,detail=false) {
  return {id,filter:'all',sector:'all',sort:'',direction:1,query:'',page:0,detail}
}
function changeMarketBoard(win,command,arg) {
  const b=win.board
  b.detail=command==='boardPick'
  if(command==='boardPick') b.id=+arg
  else if(command==='boardClear') win.board=marketBoard(state.product)
  else if(command!=='boardList') {
    b.page=command==='boardPage'?b.page+Number(arg):0
    b.id=null
    if(command==='boardFilter') b.filter=arg
    if(command==='boardSort') {
      b.direction=b.sort===arg?-b.direction:arg==='name'?1:-1
      b.sort=arg
    }
  }
  win.querySelector('.content').scrollTop=0
}

// Keep the search field mounted while typing, including multi-stage Japanese and Chinese input.
document.addEventListener('input',e=>{
  if(!e.target.matches('.market-tools input,.market-tools select,.buy-selector')) return
  const win=e.target.closest('.window')
  if(e.target.matches('.buy-selector')) return act(win,'marketItem:'+e.target.value)
  const b=win.board
  if(e.target.type==='search') b.query=e.target.value
  else b.sector=e.target.value
  b.detail=false
  b.page=0
  b.id=null
  refreshMarketBoard(win,state)
})

function boardMatches(s,id,match) {
  const p=products[id]
  if(match(p.name)||match(p.material)||match(techniques[productTech(id)][0])||brandMatch(s,id,match)) return true
  if(usesFoundingLine(s,id)&&s.presses.some(press=>match(press.name))) return true
  if(match(buildables[finishType(id)][0])||match(buildables[parallelTool(s,id)][0])) return true
  return toolChains[id].some(key=>match(departments[key][0])||match(recipeInputName(id,key))||match(departments[key][3]))
}

// Keep the order stable within a month while updating live costs on the visible page.
function boardRanking(s,b) {
  const key=JSON.stringify([s.month,s.skills,donationUntil(s),language,b.sort,b.direction,b.sector,b.filter,b.query])
  if(b.ranking?.key===key) return b.ranking
  const match=b.query.trim()?productMatcher(b.query):null
  const counts={all:0,now:0,ready:0,future:0}
  const items=[]
  for(const [id,p] of products.entries()) {
    if(b.sector!=='all'&&(p.sector||'classic')!==b.sector) continue
    if(match&&!boardMatches(s,id,match)) continue
    const ready=s.skills.includes(id),listed=marketListed(s,id)
    const status=listed?'now':'future'
    counts.all++
    counts[status]++
    if(ready) counts.ready++
    if(b.filter!=='all'&&b.filter!==status&&!(b.filter==='ready'&&ready)) continue

    // The initial order puts known products first. Future goods have no price to rank.
    let value=Number(!ready)
    if(b.sort==='name') value=tr(p.name)
    else if(b.sort&&listed) value=b.sort==='margin'?marketQuote(s,id).margin:s.contracts[id][b.sort]
    items.push({id,ready,listed,year:research[id][1],value})
  }
  const compare=b.sort==='name'?new Intl.Collator(languageTags[language]).compare:(x,y)=>x-y
  items.sort((x,y)=>Number(y.listed)-Number(x.listed)||
    b.direction*compare(x.value,y.value)||x.year-y.year||x.id-y.id)
  b.ranking={key,counts,items}
  return b.ranking
}

function boardPage(s,b) {
  const {items,counts}=boardRanking(s,b)
  const pages=Math.ceil(items.length/boardSize)
  const at=items.findIndex(item=>item.id===b.id)
  b.page=at>=0?Math.floor(at/boardSize):Math.max(0,Math.min(pages-1,b.page))
  const start=b.page*boardSize
  const rows=items.slice(start,start+boardSize).map(item=>
    item.listed?{...item,quote:marketQuote(s,item.id)}:item)
  const selected=rows.find(item=>item.id===b.id)||rows[0]
  b.id=selected?.id
  return {rows,selected,counts,pages}
}

function boardSwitch(action,label,on) {
  return '<button data-action="'+action+'" aria-pressed="'+on+'">'+label+'</button>'
}
function boardRows(b,{rows,pages,counts}) {
  const tabs=[['all','Alle'],['now','Im Handel'],['ready','Serienreif'],['future','Ausblick']]
  const filters=tabs.map(([key,label])=>boardSwitch('boardFilter:'+key,
    '<span>'+label+'</span> <b>'+counts[key]+'</b>',b.filter===key))
  const headings=[['name','Produkt'],['qty','Nachfrage'],['price','Stückpreis'],['margin','Marge']]
  const head=headings.map(([key,label])=>boardSwitch('boardSort:'+key,
    '<span>'+label+'</span>'+(b.sort===key?b.direction===1?' ↑':' ↓':''),b.sort===key)).join('')
  const entries=rows.map(({id,ready,listed,year,quote})=>{
    const status=ready?'Serienreif':listed?'Forschung fehlt':'Ab '+year
    const figures=quote?'<span>'+quote.job.qty+'</span><span>'+unitMark(quote.job.price)+'</span>'+
      '<strong class="'+flowSign(quote.profit)+'">'+(quote.margin>0?'+':'')+quote.margin+' %</strong>':
      '<span class="no-price">Noch kein Handel</span>'
    return '<button class="goods-row" data-action="boardPick:'+id+'" aria-pressed="'+(b.id===id)+'">'+
      '<span class="goods-name">'+researchSample(productTech(id))+'<span><b>'+products[id].name+'</b>'+
      '<small class="'+(ready?'ready':listed?'locked':'')+'">'+status+(quote?.job.modelKey?' · '+modelCards.get(quote.job.modelKey).model:'')+'</small></span></span>'+figures+'</button>'
  }).join('')
  const paging=pages<=1?'':'<div class="board-pager">'+button('‹ Zurück','boardPage:-1',b.page===0)+
    '<b>'+(b.page+1)+' / '+pages+'</b>'+button('Weiter ›','boardPage:1',b.page===pages-1)+'</div>'
  return '<section class="board-list"><div class="board-filters">'+filters.join('')+'</div>'+
    (entries?'<div class="goods-head">'+head+'</div>'+entries+paging:'')+'</section>'
}

function boardRoute(s,id) {
  const goal=productTech(id)
  const {steps,next}=researchPath(s,goal)
  if(next===undefined) {
    const action=dockMissing(s,id)?link('Baudock fehlt','water'):button('Angebot ansehen','reviewOffer:'+id)
    return '<div class="market-next">'+action+button('Produktion vorbereiten','prepare:'+id)+'</div>'
  }
  const inLab=s.research?.id===next
  const when=researchYear(s,next)
  const cost=inLab?'In Arbeit':mark(researchQuote(s,next).cost)
  const date=year(s)<when?' · <span>Ab '+when+'</span>':''
  const terms=!inLab&&waitForStandard(s,next)?standardLabel(s,next):
    '<span>'+cost+'</span> · <span>'+labDuration(s,next)+' Mon.</span>'+date
  return '<div class="board-next"><small>Nächster Schritt</small><b>'+techniques[next][0]+'</b>'+
    '<div>'+terms+'</div>'+
    '<div class="market-next">'+button('<span>Forschungsweg</span><b>('+steps.length+')</b>','upgradePath:'+goal)+'</div></div>'
}

function boardMachines(s,{id,listed}) {
  const machines=toolChains[id]
  const tools=machines.map(key=>{
    const [name,,tech]=departments[key]
    const owned=count(s,key)
    const label=(owned?'✓ ':'')+'<span>'+name+'</span>'
    return button(label,owned?'showMachine:'+key:hasTech(s,tech)?'component:'+key:'upgradePath:'+tech)
  })
  const cost=toolInvestment(s,id)
  const equipment=machines.length?'<div class="board-tools"><b>Eigenfertigung</b>'+(cost?' · '+mark(cost):'')+' · <span>'+
    (s.network.buyParts?'Zukauf aktiv':'Zukauf aus')+'</span>'+group(...tools)+'</div>':
    group(...s.presses.map((p,i)=>link('<span>'+p.name+'</span>'+(p.removed?' · '+mark(160):' ✓'),'press'+i)))
  const air=needsExtraction(s,id)?button('Absaugung fehlt','planAir'):''
  const dock=dockMissing(s,id)&&!s.skills.includes(id)?link('Baudock fehlt','water'):''
  const price=listed?' · '+unitMark(offer(s,id)):''
  return row('Rohstoff','<span>'+products[id].material+'</span>'+price)+
    equipment+group(button('Produktkatalog','catalog:'+id),dock,air)
}

function boardDetails(s,item) {
  const {id,ready,quote}=item
  const p=products[id],tech=productTech(id)
  const start=researchYear(s,tech)
  const status=ready?'Serienreif':'Forschung ab '+start
  const release=ready&&!standardTechnology(s,tech)?'':' · '+standardLabel(s,tech)
  const first=Math.max(year(s),researchYear(s,tech,true))
  const when=first>year(s)?'Ab '+first:'Heute'
  const early=!ready&&first<research[id][1]?row(earlySwitch(s),when+' · +'+(research[id][1]-first)*advanceSurcharge+' %'):''
  const head='<div class="goods-preview">'+researchSample(tech)+'<div><small>'+sectors[p.sector||'classic']+'</small>'+
    '<strong>'+p.name+'</strong><span>'+status+release+'</span></div></div>'+modelStamp(modelFor(s,id))
  let numbers=paragraph('Noch kein Handel')
  if(quote) {
    const {job,estimate,profit,margin}=quote
    const books=marketWindow(s),share=marketShare(s,id,books)
    numbers='<div class="goods-quote">'+row(job.name,job.qty+' × '+unitMark(job.price))+donationUnitsRow(job)+
      row('Ausgaben je Stück',unitMark((estimate.income-estimate.net)/job.qty))+
      (estimate.plan.penalty?row('Verzugsabzug',flowAmount(-estimate.plan.penalty/job.qty,true)):'')+
      row('Marge je Stück','<span class="'+flowSign(profit)+'">'+flowAmount(profit,true)+' · '+margin+' %</span>')+
      (quoteTaken(s,s.contracts[id])?'<small>Angenommen</small>':'')+'</div>'+
      row('Tagespreis',unitMark(s.prices[id])+(s.sales[1]?' '+priceTrend(s,id):''))+
      (books.length?row('Absatz in '+books.length+' Mon.',share.total+' Stück'):'')
  }
  return '<aside class="goods-sheet">'+head+numbers+boardRoute(s,id)+early+boardMachines(s,item)+'</aside>'
}

function refreshMarketBoard(win,s) {
  const b=win.board,content=win.querySelector('.content')
  const page=boardPage(s,b)
  const buy=page.selected?button('Einkauf','supplyFor:'+b.id):''
  const empty='<div class="board-empty"><b>Keine Treffer</b>'+button('Filter zurücksetzen','boardClear')+'</div>'
  const back=b.detail?button('‹ Zurück','boardList'):''
  const text='<div class="board-bar">'+back+buy+
    '<b>'+dateAt(s.month)+'</b>'+button('Marktanteile','volumes:'+(b.id??s.product))+'</div>'+
    '<div class="board-grid'+(b.detail?' details-open':'')+'">'+boardRows(b,page)+
    (page.selected?boardDetails(s,page.selected):'')+'</div>'+
    (page.selected?'<small class="board-note">Auftragspreis und Nachfrage je Angebot. Marge geschätzt, ohne Forschung und Anschaffungen.</small>':empty)
  if(text===win.lastText&&win.boardLanguage===language) return
  const focus=content.contains(document.activeElement)?document.activeElement?.dataset.action:null
  if(!content.querySelector('.market-tools')||win.boardLanguage!==language) {
    content.innerHTML='<div class="market-tools"><label><span>Suche</span><input type="search" maxlength="64" aria-label="Produkte und Technik suchen"></label>'+
      '<select aria-label="Alle Branchen"><option value="all">Alle Branchen</option>'+
      Object.entries(sectors).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></div>'+
      '<div class="market-results"></div>'
    translateTree(content.firstElementChild)
    content.querySelector('input').placeholder=tr('Produkt, Rohstoff, Maschine')
    win.boardLanguage=language
  }
  const tools=content.firstElementChild,input=tools.querySelector('input')
  if(input.value!==b.query) input.value=b.query
  tools.querySelector('select').value=b.sector
  const results=content.querySelector('.market-results')
  updateDialogMarkup(results,text)
  styleDialogActions(results,'market')
  translateTree(results)
  if(focus) [...results.querySelectorAll('button')].find(btn=>btn.dataset.action===focus)?.focus({preventScroll:true})
  win.lastText=text
}
