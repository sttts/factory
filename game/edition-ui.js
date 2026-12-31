'use strict'

// Reconstruct only what stood before the photographer. A later model or a sale cannot change the proof.
const processExhibits={9:'conveyor',10:'crane',11:'spares',12:33,13:'control',14:44,15:'mill',16:'finish-assembly',17:'buffer',
  [railTech]:35,[hydraulicTech]:'press',...Object.fromEntries(cartProjects)}
function editionSubject(e) {
  if(e.product!=null) return e.product
  if(e.kind==='project') return e.project
  if(e.kind==='patent') {
    if(e.key[0]==='p') return +e.key.slice(1)
    if(e.key[0]==='m') return e.key.slice(1)
    return processExhibits[+e.key.slice(1)]
  }
  if(e.kind==='research') return techProduct(e.tech)??processExhibits[e.tech]
  return printedTool(e)
}

// Match the printed year rather than today's workshop. Each strip has its own decade and cast.
function photoSetting(e,index) {
  if(e.kind==='product'&&!e.product&&e.qty===1) {
    const {generation}=exhibitIndex(0,e)
    return 'mayor'+(e.successor?' otto':'')+(generation?' tasting-'+generation:'')
  }
  const decade=Math.min(7,Math.floor((year(e)-1950)/10))
  if(decade===0&&e.kind==='patent') return 'lab'
  if(decade===0&&e.kind==='machine'&&index%2===0) return 'ceremony'
  const series=e.kind==='product'?(printRuns.indexOf(e.qty)+e.product)%3:
    e.kind==='research'?1:e.kind==='patent'?2:index%3
  return 'strip sheet-'+(series*2+(decade>>2))+' frame-'+(decade%4)
}

// Each entry gives the sheet, first row and launch years. A prototype uses the earliest design.
// The car series follows the two Kolf launches. No new fields are needed in old newspapers.
const exhibitGenerations={
  11:['motor',0,1950,1960,1970,1980,1990,2000,2010,2020],
  12:['motor',2,1950,1960,modelCards.get('wolf1').launch,modelCards.get('wolf2').launch,1990,2000,2010,2020],
  22:['road',0,1950,1970,1990,2010], 33:['road',1,1960,1980,2000,2020],
  34:['road',2,1960,1980,2000,2020], 47:['road',3,1980,1990,2000,2010],
  19:['drive',0,1950,1970,1990,2010], 20:['drive',1,1950,1970,1990,2010],
  21:['drive',2,1950,1970,1990,2010], 42:['drive',3,1980,1990,2000,2010],
  14:['sea',0,1950,1960,1980,2010], 32:['sea',1,1950,1960,1980,2010],
  44:['sea',2,1960,1970,1990,2020], 35:['sea',3,1950,1960,1980,2010],
  13:['flight',0,1950,1960,1980,2010], 36:['flight',1,1960,1970,1990,2020],
  53:['flight',2,1990,2000,2010,2020], 54:['flight',3,1990,2000,2010,2020],
  57:['future',0,2000,2010,2020,2030], 58:['future',1,2000,2010,2020,2030],
  59:['future',2,2010,2020,2030,2040], 60:['future',3,2010,2020,2030,2040],
  4:['home',0,1960,1980,2000,2020], 5:['home',1,1980,1990,2000,2020],
  28:['home',2,1950,1970,1990,2020], 37:['home',3,1960,1980,2000,2020],
  38:['media',0,1960,1980,2000,2020], 39:['media',1,1970,1990,2000,2020],
  45:['media',2,1980,1990,2000,2020], 51:['media',3,1990,2000,2010,2020],
  48:['digital',0,1990,2000,2010,2020], 55:['digital',1,2000,2010,2020,2030],
  6:['digital',2,1990,2000,2010,2020], 7:['digital',3,2000,2010,2020,2030],
  40:['works',0,1980,1990,2000,2020], 41:['works',1,1980,1990,2000,2020],
  46:['works',2,1990,2000,2010,2020], 56:['works',3,2000,2010,2020,2030],
  0:['tins',0,1950,1970,1990,2010], 1:['tins',1,1950,1970,1990,2010],
  2:['tins',2,1950,1970,1990,2010], 3:['tins',3,1960,1980,2000,2020],
  10:['interior',0,1950,1970,1990,2010], 23:['interior',1,1950,1970,1990,2010],
  24:['interior',2,1950,1970,1990,2010], 31:['interior',3,1950,1970,1990,2010],
  17:['fashion',0,1950,1970,1990,2010], 18:['fashion',1,1950,1970,1990,2010],
  29:['fashion',2,1950,1970,1990,2010], 30:['fashion',3,1960,1980,1990,2010],
  16:['goods',0,1950,1970,1990,2010], 25:['goods',1,1950,1970,1990,2010],
  26:['goods',2,1950,1970,1990,2010], 27:['goods',3,1950,1970,1990,2010],
  9:['materials',0,1950,1970,1990,2010], 15:['materials',1,1950,1970,1990,2010],
  43:['materials',2,1960,1980,2000,2020], 61:['materials',3,2010,2020,2030,2040],
  8:['energy',0,2000,2010,2020,2030], 49:['energy',1,1980,1990,2000,2020],
  50:['energy',2,1980,1990,2000,2020], 52:['energy',3,1990,2000,2010,2020]
}
function exhibitIndex(id,e) {
  const [sheet,row,...years]=exhibitGenerations[id]
  const at=year(e)

  // A named order for an earlier car can finish after the next model has reached the market.
  const car=id===12&&modelCards.get(e.model)
  const vintage=car&&modelFamily.get(id).some(c=>c.launch>car.launch&&c.launch<=at)?car.launch:at
  const generation=Math.max(0,years.findLastIndex(y=>y<=vintage))
  return {sheet,cell:row*4+generation,generation}
}
function exhibitArt(id,e) {
  const {sheet,cell}=exhibitIndex(id,e)
  const pos=(cell%4)*100/3+'% '+Math.floor(cell/4)*100/3+'%'
  return '<i class="exhibit plate-'+sheet+'" style="background-position:'+pos+'"></i>'
}
function editionPhoto(e,index) {
  const setting=photoSetting(e,index)
  const item=editionSubject(e)
  let object=''
  if(!setting.startsWith('mayor')) {
    if(typeof item==='number') object=exhibitArt(item,e)
    else object='<canvas data-photo="'+index+'" width="312" height="288"></canvas>'
    if(e.kind==='patent'||e.kind==='research') object+='<i class="badge '+e.kind+'"></i>'
  }
  return '<span class="extra-photo '+setting+'" aria-hidden="true">'+object+'</span>'
}

function paintExhibit(s,e) {
  if(e.kind==='statue') return sprite('chef-gold',0,0,180,.5)
  const item=e.kind==='opening'?'works':editionSubject(e)
  if(item==='estate'||item==='perimeter') {
    ctx.scale(1.7,1.7)
    return drawWealthProof(s,{kind:item==='estate'?'house':'fence',level:e.level})
  }
  if(item==='works'||item==='hall') {
    ctx.scale(.42,.42)
    ctx.translate(0,-90)
    return closedBay(7,6,shopEra(e))
  }
  if(cartStages.includes(item)) {
    ctx.translate(0,40)
    return paintCartSample(item,220)
  }
  if(item==='rail') return sprite('rangierlok',0,0,290,.5)
  if(item==='harbour') return sprite('kuestenfrachter',0,0,287,.5)
  const o=typeof item==='string'?{...footprint(item,0,0,0),age:e.month}:item
  if(e.tech===hydraulicTech||e.key==='t'+hydraulicTech) o.retrofit={stage:4,months:[e.month,e.month,e.month]}
  const w=o.w+o.d,scale=Math.min(1.65,296/(w*dx),270/(w*dy+(sampleHeights[o.type]||118)))
  ctx.scale(scale,scale)
  ctx.translate(-(o.w-o.d)*dx/2,126/scale-w*dy)
  if(!o.type) return drawPress({...o,health:100,phase:0,buffer:0},0,false,e.founder)
  paintBuildSample(s,{...o,health:100})
}
function developPhoto(root,s) {
  const canvas=root.querySelector('canvas[data-photo]')
  if(!canvas) return
  const e=s.editions.pages[canvas.dataset.photo],prior=ctx
  setup(canvas.getContext('2d'))
  try {
    ctx.translate(canvas.width/2,canvas.height/2)
    paintExhibit({...s,month:e.month,time:0},e)
  } finally {setup(prior)}
}

// Alternate jokes within their own column. Reading the paper consumes no simulation randomness.
function editionColumn(e) {
  if(e.kind==='product') return featureCopy[e.product]
  if(e.kind==='research') return inventionStories
  if(e.kind==='patent') return patentStories
  if(e.kind==='machine') return machineStories(printedTool(e))
  if(e.kind==='upgrade') return upgradeStories[retrofitPath(null,printedTool(e))[e.months.length].id]
  if(e.kind==='line') return lineStories
  return projectStories[e.kind==='branch'?'branch':e.project]||buildingStories
}
const editionQuips=new WeakMap()
function editionCopy(pages,index) {
  const e=pages[index],stories=editionColumn(e)
  if(e.kind==='product') {
    const key=stories[printRuns.indexOf(e.qty)]
    return e.product===0&&e.qty===1?tr(key).replace('{0}',tr(mayorName({mayor:e}))):tr(key)
  }
  if(!editionQuips.has(e)) {
    let n=0
    for(let i=0;i<index;i++) if(pages[i].kind===e.kind&&editionColumn(pages[i])===stories) n++
    editionQuips.set(e,stories[n%stories.length])
  }
  return tr(editionQuips.get(e))
}
function editionHeading(e,legacy) {
  switch(e.kind) {
    case 'product': {
      const first=e.qty===1
      const tag=e.world?'Weltpremiere':first?'Premiere im Werk':'Produktionsjubiläum'
      const name=tr(products[e.product].name)
      const title=first&&!e.product&&!legacy?tr('Die erste Dose rollt vom Band'):
        name+' · '+tr('Stück Nr. {0}').replace('{0}',numberFormat.format(e.qty))
      return [legacy?'Seit Archivbeginn':tag,title]
    }
    case 'branch': return ['Ein neues Werk öffnet',tr(products[e.product].name)]
    case 'line': return ['Neue Linie läuft an',tr(products[e.product].name)+' · № '+e.line]
    case 'research': return ['Das Labor meldet Vollzug',tr(techniques[e.tech][0])]
    case 'patent': return ['Patentamt gibt grünes Licht',tr(patentTitle(e.key))]
    case 'machine':
    case 'upgrade': {
      const o=printedTool(e),name=o.name||buildables[o.type][0]
      if(!e.months) return ['Neu in Betrieb',tr('{0} geht in Betrieb').replace('{0}',tr(name))]
      const path=retrofitPath(null,o),step=path[e.months.length]
      return ['Umbau geglückt',retrofitHeading({name,stage:step.stage,max:path.length,part:step.part})]
    }
    case 'project': {
      const name={estate:residences[e.level],perimeter:fences[e.level],rail:'Gleisanschluss',harbour:'Baudock',
        hall:'Mehr Platz in der Halle',works:'Halle'}[e.project]||buildables[e.project][0]
      const tag=['hall','works','estate','harbour'].includes(e.project)?'Richtfest im Werk':'Neu in Betrieb'
      return [tag,tr(name)+(e.tiles?' · +'+e.tiles:e.project==='works'?' '+e.level:'')]
    }
  }
}

// Reuse the commissioned plates and the same dated, industrial exhibits as the existing paper.
const featurePlates={secondSite:'sign',opening:'opening',magnate:'tycoon',offering:'ipo',jubilee:'jubilee',
  managedPair:'team',siteProfit:'leaders',chain:'fleet',marketLead:'market',takeover:'sale',recovery:'podium',
  resumption:'leaders',statue:'opening'}
function featurePhoto(e,index) {
  const subject=e.kind==='marketLead'?exhibitArt(e.product,e):
    e.kind==='opening'||e.kind==='statue'?'<canvas data-photo="'+index+'" width="312" height="288"></canvas>':''
  return '<span class="extra-photo plate-'+featurePlates[e.kind]+'" aria-hidden="true">'+subject+'</span>'
}

function articleLine(key,i,...values) {
  return tr(companyColumns[key][i]).replace(/\{(\d+)\}/g,(_,n)=>values[n])
}
function featureArticle(e) {
  const date=m=>tr(dateAt(m)),cash=n=>tr(unitMark(n))
  const product=id=>tr(products[id].name)
  const caption=(...values)=>values.filter(Boolean).join(' · ')
  const works=tr(e.works||'')
  const period=m=>date(m[0].month)+' – '+date(m.at(-1).month)
  const line=(...args)=>articleLine(e.kind,1,...args)
  let stamp,lead,quote=2
  switch(e.kind) {
    case 'secondSite':
      stamp=tr(e.town||e.works)
      lead=line(e.shares,works,e.directorName||e.companyName,e.name||works)
      break
    case 'opening':
      stamp=product(e.product)
      lead=line(tr(e.town||e.works))
      break
    case 'offering':
      stamp=tr('Börsengang')
      lead=line(cash(e.amount),e.shares)
      break
    case 'magnate':
      stamp='Factory Tycoon'
      lead=line()
      break
    case 'jubilee':
      stamp='1950 – 2025'
      lead=caption(line(),...e.keepsakes.map(item=>caption(date(item.month),tr(keepsakeTitles[item.key]),
        item.customer?tr(item.customer):item.tech!=null?tr(techniques[item.tech][0]):tr(item.upgrade||products[item.product].name))))
      break
    case 'chain':
      stamp=tr('Transport')
      lead=line(tr(e.sourceName),e.raw?tr(products[e.shipment.material].material):product(e.product),tr(e.targetName),product(e.target))
      break
    case 'marketLead':
      stamp=product(e.product)
      lead=line(e.companyName,date(e.from),date(e.through),product(e.product),e.gap,tr(e.rival))
      if(e.decisiveDelivery) lead+=' '+articleLine('evidence',4,e.decisiveDelivery.qty,tr(e.decisiveDelivery.name))
      break
    case 'managedPair':
      stamp=period(e.pair[0].months)
      lead=caption(line(),...e.pair.map(p=>caption(p.director,tr(p.works),cash(p.amount))))
      break
    case 'siteProfit':
      stamp=period(e.months)
      lead=line(works,cash(e.amount))
      break
    case 'takeover':
      stamp=product(e.product)
      lead=caption(line(works,date(e.rival.month),product(e.product),e.companyName,e.shares),
        e.contest!=null&&articleLine('evidence',2,date(e.contest)))
      break
    case 'resumption':
      stamp=tr('Gewerkschaft')
      lead=line(e.name,date(e.signed),product(e.product))
      quote={meal:2,raise:3,bonus:4}[e.deal]
      break
    case 'recovery':
      stamp=tr('Firmenkasse')
      lead=line(date(e.month-3),date(e.month-1))
      break
    case 'statue':
      stamp=tr('Goldstatue')
      lead=caption(line(),e.previous&&articleLine('evidence',3,tr(e.previous)))
      break
  }
  return {stamp,headline:articleLine(e.kind,0),lead,quote:articleLine(e.kind,quote)}
}

// The archived grant and machine stay printable even when the object can no longer be visited.
function editionEvidence(e) {
  switch(e.kind) {
    case 'product':return e.debut!=null?articleLine('evidence',1,tr(dateAt(e.debut))):''
    case 'patent':return [tr(patentEffect(e.key)),tr('Schutz endet'),tr(dateAt(e.expiry??e.month+patentTerm)),...(e.counsel||[])].join(' · ')
    case 'research': {
      const t=techniques[e.tech]
      const effect=t[5]?tr(t[5]):tr('Damit können wir '+products[techProduct(e.tech)].name+' herstellen.')
      return [effect,e.lead&&articleLine('evidence',5,t[1]),!cartProjects.has(e.tech)&&articleLine('evidence',0)].filter(Boolean).join(' · ')
    }
    case 'upgrade':return e.benefit?tr(retrofitBenefit(e.benefit)):''
    default:return ''
  }
}
function editionLink(s,e) {
  if(e.kind==='research') return button('Zum Labor','readTech:'+e.tech)
  if(e.kind==='patent') return button('Patentbüro',s.patents?.cases[e.key]?'patentCase:'+e.key:'panel:patents')
  if(e.kind==='upgrade'&&validMachineKey(s,e.machine)&&machineByKey(s,e.machine))
    return button('Eigenschaften','inspectRetrofit:'+e.machine)
  if(e.kind==='offering') return link('Börse','exchange')
  if(e.kind==='recovery') return link('Firmenkasse','account')
  if(e.kind==='resumption') return link('Gewerkschaft','union')
  if(e.kind==='jubilee') return link('Chronik','archive')
  if(e.kind==='managedPair') return e.pair.map(p=>button(properName(tr(p.works)),'visit:'+p.site)).join(' ')
  if(e.site&&plantAt(s,e.site)) return button(properName(tr(e.works||editionSite(s,e.site))),'visit:'+e.site)
  if(e.product!=null&&!e.raw&&e.kind!=='magnate') return button(products[e.product].name,'catalog:'+e.product)
  return ''
}
function illustratedExtra(s,index) {
  const {pages,legacy}=s.editions,e=pages[index]
  const feature=Object.hasOwn(featurePlates,e.kind)
  const article=feature?featureArticle(e):null
  const [stamp,headline]=article?[article.stamp,article.headline]:editionHeading(e,legacy)
  const place=e.decisive?tr(e.decisive.works)+' · '+e.decisive.shares+' %':
    e.site&&!['siteProfit','chain','takeover','secondSite'].includes(e.kind)&&tr(e.works||editionSite(s,e.site))
  const credit=[e.author,e.model&&tr(modelLabel(e.model)),place].filter(Boolean).join(' · ')
  const evidence=article?.lead||editionEvidence(e)
  const copy=article?.quote||editionCopy(pages,index)
  const action=editionLink(s,e)
  return '<span class="extra-story" translate="no"><span class="extra-kicker">'+properName(article?stamp:tr(stamp))+'</span>'+
    '<strong>'+properName(headline)+'</strong>'+(feature?featurePhoto(e,index):editionPhoto(e,index))+
    '<small>'+properName(e.companyName)+(credit?' · '+properName(credit):'')+'</small>'+
    (evidence?'<span class="extra-lead">'+properName(evidence)+'</span>':'')+
    '<span class="extra-copy">'+properName(copy)+'</span></span>'+
    (action?'<div class="extra-link">'+action+'</div>':'')
}

// The print run can contain a morning feature and an urgent front page dated the same day.
const editionRank={magnate:12,jubilee:11,secondSite:10,opening:10,offering:9,patent:8,product:7,research:6,
  takeover:5,marketLead:5,managedPair:5,siteProfit:5,chain:5,recovery:5,resumption:5,statue:5,
  upgrade:4,line:3,branch:3,machine:2,project:1}
function editionPriority(e) {
  return (e.release==null?20:0)+(editionRank[e.kind]||0)
}
function editionInsert(s,win,month) {
  const pages=s.editions?.pages
  if(!pages?.length) return ''
  let printed=[]
  let i=-1
  for(const [index,page] of pages.entries()) {
    const when=printedMonth(page)
    if(when>s.month) continue
    printed.push(index)
    if(when===month&&(i<0||editionPriority(page)>=editionPriority(pages[i]))) i=index
  }
  if(!printed.length) return ''
  printed.sort((a,b)=>printedMonth(pages[a])-printedMonth(pages[b]))
  if(i<0) return '<div class="extra-nav">'+button('Sonderblätter · '+printed.length,'extraPage:'+printed.at(-1))+'</div>'
  if(pages[win.extraPage]&&printedMonth(pages[win.extraPage])===month) i=win.extraPage
  win.extraPage=i
  if(win.bundle?.includes(i)) printed=win.bundle
  const pos=printed.indexOf(i)
  const nav=printed.length===1?'':'<div class="extra-nav">'+button('‹','extraPage:'+(printed[pos-1]??-1),!pos)+
    '<b><span>'+ (frontEdition(pages[i],month)?'Sonderblatt':'Morgenausgabe')+'</span> '+(pos+1)+' / '+printed.length+'</b>'+
    button('›','extraPage:'+(printed[pos+1]??pages.length),pos===printed.length-1)+'</div>'
  return '<section class="extra-insert">'+nav+illustratedExtra(s,i)+'</section>'
}
function turnExtra(win,index) {
  const page=state.editions?.pages[index]
  if(!page||printedMonth(page)>state.month) return
  readPaper(printedMonth(page))
  win.extraPage=index
  markArticleRead(win)
  refreshPanel(win)

  // Keep the arrows still while paging. If the masthead crowds out the story, start at the insert.
  const content=win.querySelector('.content'),insert=content.querySelector('.extra-insert')
  if(!insert) return
  const story=insert.getBoundingClientRect(),box=content.getBoundingClientRect()
  if(story.top<box.top||story.bottom>box.bottom) content.scrollTop+=story.top-box.top
}

// The archive is append-only. A pending print run holds its article indices across reloads.
const editionDesks=new WeakMap()
const specialBreaks=new WeakMap()

// Manual pause freezes delivery too, without freezing hover help and other reading timers.
let pressStoppedAt=null,pressHeld=0
function pressNow() {
  return (pressStoppedAt??readingNow())-pressHeld
}
function pausePress(stopped) {
  if(stopped) pressStoppedAt??=readingNow()
  else if(pressStoppedAt!==null) {
    pressHeld+=readingNow()-pressStoppedAt
    pressStoppedAt=null
  }
}
function specialReading() {
  // A map tool temporarily detaches the underlying windows from the DOM.
  const paper=document.getElementById('win-paper')
  if(paper?.bundle) return paper.bundle
  for(let view=toolView;view;view=view.parent) {
    const saved=view.windows.find(win=>win.bundle)
    if(saved) return saved.bundle
  }
}
function specialPriority(s) {
  return !!speed&&!!editionDesks.get(s)?.pages&&pressNow()>=(specialBreaks.get(s)||0)
}
function savedPress(s) {
  const now=pressNow(),desk=editionDesks.get(s)
  const open=specialReading()
  const pages=desk?.pages||[]
  const remaining=deadline=>Math.max(0,Math.ceil((deadline??0)-now))
  const delay=pages.length?remaining(desk.ready):0
  const gap=remaining(specialBreaks.get(s))
  if(open||pages.length||gap) return {pages,open,delay,gap}
}
function restorePress(s,press) {
  if(!press) return
  const now=pressNow()
  if(press.gap&&!press.open) specialBreaks.set(s,now+press.gap)
  const pages=[...new Set([...(press.open||[]),...press.pages])]
  if(pages.length) editionDesks.set(s,{pages,ready:now+(press.open?0:press.delay)})
}

// Reading an article voluntarily satisfies that delivery. A different article never clears it.
function markArticleRead(win) {
  const desk=editionDesks.get(state)
  if(win.bundle||!desk?.pages||!desk.pages.includes(win.extraPage)) return
  desk.pages=desk.pages.filter(i=>i!==win.extraPage)
  if(!desk.pages.length) editionDesks.delete(state)
  else if(unreadExtra===null) bookmarkPaper(state.editions.pages[desk.pages.at(-1)].month)
}

onEdition=(s,page)=>{
  if(s!==state||!hasControl||page.release!==undefined) return
  bookmarkPaper(page.month)
  if(focused&&!document.hidden) {
    if(page.eventId) cheerOnce(s,page)
    if(page.kind==='product'&&page.qty===1&&!page.product&&!page.site) startTasting(s,page)
  }

  // Keep the first printing deadline even when a whole production line opens together.
  let desk=editionDesks.get(s)
  if(!desk?.pages) {
    desk={pages:[],ready:pressNow()+printDelay}
    editionDesks.set(s,desk)
  }
  desk.pages.push(s.editions.pages.length-1)
}

function deliverWaitingPaper(s) {
  const desk=editionDesks.get(s)
  if(!desk) return
  if(s.lost) return editionDesks.delete(s)
  const special=!!desk.pages
  if(!special&&(desk.month!==unreadExtra||$('#win-paper')||s.month<nextPaperMonth||Date.now()<paperDeadline())) {
    editionDesks.delete(s)
    return
  }

  // Preserve the reader's place. A pending extra has priority over the next optional prompt.
  if(!focused||document.hidden||!clockRunning()||$('#win-paper')) return
  if(special&&(!specialPriority(s)||pressNow()<desk.ready)) return
  if(!special&&(readingBreak(s)||s.patents?.popup)) return
  if(pendingDecision(s)||s.visit?.stage==='out'||$('dialog[open],[aria-modal=true]')) return

  // Transport still owns the map even though the speed buttons remain accessible.
  if(toolView?.key==='fleet') return
  if(building||drag||pinch||pressedPanel||deskTrigger||activeMenu||keys.size) return

  editionDesks.delete(s)
  if(special) {
    const articles=s.editions.pages
    const bundle=desk.pages.sort((a,b)=>editionPriority(articles[b])-editionPriority(articles[a]))
    specialBreaks.set(s,pressNow()+specialSpacing)
    if(!officeCard.hidden) hideCall()
    if(bundle.some(i=>articles[i].month===unreadExtra)) bookmarkPaper(null)
    automaticWindow(s,'paper',{bundle,month:articles[bundle[0]].month})
  } else {
    nextPaperMonth=s.month+paperInterval
    nextPaperTime=(modalHold?.owner===s?modalHold.wall:Date.now())+90000
    automaticWindow(s,'paper',desk.month)
  }
  $('#win-paper').classList.add('delivered')
}
