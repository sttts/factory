'use strict'

// Reconstruct only what stood before the photographer. A later model or a sale cannot change the proof.
const processExhibits={9:'conveyor',10:'crane',11:'spares',12:33,13:'control',14:44,15:'mill',16:'finish-assembly',17:'buffer',
  [railTech]:35,[hydraulicTech]:'press'}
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
  if(e.kind==='product'&&!e.product&&e.qty===1) return e.successor?'mayor otto':'mayor'
  const decade=Math.min(7,Math.floor((year(e)-1950)/10))
  if(decade===0&&e.kind==='patent') return 'lab'
  if(decade===0&&e.kind==='machine'&&index%2===0) return 'ceremony'
  const series=e.kind==='product'?(printRuns.indexOf(e.qty)+e.product)%3:
    e.kind==='research'?1:e.kind==='patent'?2:index%3
  return 'strip sheet-'+(series*2+(decade>>2))+' frame-'+(decade%4)
}

// Each sheet has four rows of 200 px. Wide items share the gutter with their narrower neighbour.
const exhibitEdges={11:588,31:587,37:212,41:205,43:593,45:202,47:592,54:406,55:616,57:189,58:403,59:590,61:210,62:389}
function exhibitArt(id) {
  const x=id%4*200,y=Math.floor(id/4)%4
  const left=exhibitEdges[id]??x,width=(exhibitEdges[id+1]??x+200)-left
  const style='--slice:'+width/200+';background-position:'+left*100/(800-width)+'% '+y*100/3+'%'
  return '<i class="exhibit plate-'+Math.floor(id/16)+'" style="'+style+'"></i>'
}
function editionPhoto(e,index) {
  const setting=photoSetting(e,index)
  const item=editionSubject(e)
  const card=e.model&&modelCards.get(e.model)
  let object=''
  if(!setting.startsWith('mayor')) {
    if(card&&(e.product===12||e.qty===100)) object=modelArt(card)
    else if(typeof item==='number') object=exhibitArt(item)
    else object='<canvas data-photo="'+index+'" width="312" height="288"></canvas>'
    if(e.kind==='patent'||e.kind==='research') object+=exhibitArt(e.kind==='patent'?63:62)
  }
  return '<span class="extra-photo '+setting+'" aria-hidden="true">'+object+'</span>'
}

function paintExhibit(s,e) {
  const item=editionSubject(e)
  if(item==='estate'||item==='perimeter') {
    ctx.scale(1.7,1.7)
    return drawWealthProof(s,{kind:item==='estate'?'house':'fence',level:e.level})
  }
  if(item==='works'||item==='hall') {
    ctx.scale(.42,.42)
    ctx.translate(0,-90)
    return closedBay(7,6,shopEra(e))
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

function illustratedExtra(s,index) {
  const {pages,legacy}=s.editions,e=pages[index]
  const [stamp,headline]=editionHeading(e,legacy)
  const plant=e.site&&plantAt(s,e.site)
  const credit=[e.author,e.model&&tr(modelLabel(e.model)),plant&&tr(siteFor(plant).name)].filter(Boolean).join(' · ')
  return '<span class="extra-story" translate="no"><span class="extra-kicker">'+tr(stamp)+'</span>'+
    '<strong>'+properName(headline)+'</strong>'+editionPhoto(e,index)+
    '<small>'+properName(e.companyName)+(credit?' · '+properName(credit):'')+'</small>'+
    '<span class="extra-copy">'+properName(editionCopy(pages,index))+'</span></span>'
}
function editionInsert(s,win,month) {
  const pages=s.editions?.pages
  if(!pages?.length) return ''
  const i=pages[win.extraPage]?.month===month?win.extraPage:pages.findLastIndex(e=>e.month===month)
  if(i<0) return '<div class="extra-nav">'+button('Sonderblätter · '+pages.length,'extraPage:'+(pages.length-1))+'</div>'
  win.extraPage=i
  return '<section class="extra-insert"><div class="extra-nav">'+button('‹','extraPage:'+(i-1),!i)+
    '<b><span>Sonderblatt</span> '+(i+1)+' / '+pages.length+'</b>'+button('›','extraPage:'+(i+1),i===pages.length-1)+
    '</div>'+illustratedExtra(s,i)+'</section>'
}
function turnExtra(win,index) {
  const page=state.editions?.pages[index]
  if(!page) return
  readPaper(page.month)
  win.extraPage=index
  refreshPanel(win)

  // Keep the arrows still while paging. If the masthead crowds out the story, start at the insert.
  const content=win.querySelector('.content'),insert=content.querySelector('.extra-insert')
  if(!insert) return
  const story=insert.getBoundingClientRect(),box=content.getBoundingClientRect()
  if(story.top<box.top||story.bottom>box.bottom) content.scrollTop+=story.top-box.top
}

// The folded front page is a brief, non-modal delivery. Only the bookmark survives a handover.
const paperDrop=document.getElementById('paperDrop')
const editionDesks=new WeakMap()
onEdition=(s,page)=>{
  if(s!==state||!hasControl) return
  bookmarkPaper(page.month)
  if(!focused||document.hidden) return
  if(page.kind==='product'&&!page.product&&page.qty===1&&!page.site) startTasting(s,page)
  if(!automaticPaper) return
  const desk=editionDesks.get(s)||{}
  editionDesks.set(s,desk)

  // A new line, press and table often open at the same instant. Lead with the line.
  const rank={product:5,patent:4,research:4,upgrade:3,line:3,branch:3,machine:2,project:1}
  if(!desk.next||rank[page.kind]>rank[desk.next.kind]) desk.next=page
  desk.count=(desk.count||0)+1
  desk.ready=performance.now()+1800
}
function dismissExtra() {
  paperDrop.hidden=true
  paperDrop.replaceChildren()
}
function cancelDelivery(month) {
  const desk=editionDesks.get(state)
  if(desk?.next?.month===month) editionDesks.delete(state)
  dismissExtra()
}

function updatePaperDrop(s) {
  const desk=editionDesks.get(s),now=performance.now()
  if(paperDrop.hidden&&!desk?.next) return
  const blocked=!desk||!automaticPaper||!hasControl||!focused||document.hidden||registry.open||games.open||s.lost||
    s.incident||s.strike||s.briefings?.current||!officeCard.hidden||paperDeskBusy()||floorPlan||activeMenu
  if(!paperDrop.hidden) {
    if(blocked||desk.shown!==s.editions?.pages[paperDrop.dataset.index]||language!==paperDrop.lang||
      now>desk.until&&!paperDrop.matches(':hover,:focus-within')) dismissExtra()
    else return
  }
  if(!desk?.next||blocked||now<desk.ready) return
  const page=desk.next,index=s.editions.pages.indexOf(page)
  const more=desk.count-1
  desk.next=null
  desk.count=0
  if(index<0||now-desk.ready>30000||Date.now()<nextPaperTime) return
  desk.shown=page
  desk.until=now+14500
  nextPaperTime=Date.now()+35000
  paperDrop.lang=language
  paperDrop.dataset.index=index
  paperDrop.innerHTML='<div><b>'+tr('Sonderblatt')+'</b><time>'+tr(dateAt(page.month))+'</time>'+
    '<button data-news="dismiss" aria-label="'+tr('Schließen')+'">×</button></div>'+
    '<button data-news="open">'+illustratedExtra(s,index)+'<span class="extra-read">'+tr('Zur ganzen Ausgabe')+
    (more?' · +'+more:'')+' ›</span></button>'
  developPhoto(paperDrop,s)
  paperDrop.hidden=false
  rustle(0)
}
paperDrop.addEventListener('click',event=>{
  const action=event.target.closest('button')?.dataset.news
  if(!action) return
  const index=+paperDrop.dataset.index
  dismissExtra()
  if(action==='open') {
    openPanel('paper',state.editions.pages[index].month)
    turnExtra($('#win-paper'),index)
  }
})
