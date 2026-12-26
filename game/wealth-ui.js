'use strict'

// Labels can change with a model year. The saved ambition is always a class and a rank.
const wealthPages={car:'Dienstwagen',house:'Anwesen',office:'Direktion',suit:'Garderobe',fence:'Werkszaun',gift:'Denkmal'}
function wealthPage(g) {
  if(wealthGift(g)) return 'gift'
  if(g.kind==='office'&&[6,7,8,11,12,14].includes(g.level)) return 'suit'
  return g.kind
}
function wealthName(s,g) {
  if(g.kind==='car') return directorBadge(directorCars[g.level],directorEra(s)).name
  if(g.kind==='house') return residences[g.level]
  if(g.kind==='fence') return fences[g.level]
  if(g.kind==='gift') return tributes[g.level-1].name
  return officeRewards[g.level]
}

// The printed proofs use the actual illustrations, cropped to the changing detail.
function drawWealthProof(s,g) {
  const n=g.level
  const place=(x,y,k,draw)=>{
    ctx.scale(k,k)
    local(-x,-y,draw)
  }
  if(g.kind==='car') return place(0,-18,n>=3?.78:.87,()=>directorSprite(directorCars[n],directorEra(s)))
  if(g.kind==='house') {
    const plan=estatePlan(n)
    return place(48,64-9*n,137/(221+59*n),()=>estateBuilding(n,plan))
  }
  if(g.kind==='fence') return place(21,-10,1.04,()=>{
    fence(0,0,1,n)
    fence(1,0,1,n)
    at(0,.25,0,()=>gatePost(n))
  })
  if(wealthGift(g)) {
    const art=wealthGift(g).art,img=assets[art]
    const h=100*img.naturalHeight/img.naturalWidth
    return place(0,-h*.43,135/(h+32),()=>{
      pedestal(55,n>=16,n===18)
      sprite(art,0,0,100,.96)
      if(n===18) coinFountain(.25,65)
    })
  }
  if(n===3) return place(0,-31,2,officePlant)
  if(n===7||n===12) return place(0,n===7?0:-7,n===7?3.7:2.9,()=>directorHead(n))
  if(n===9) return place(7,0,1.35,()=>officeSafe(n))
  if(n===10) return place(2,10,3.35,()=>{
    for(const [x,y,z] of [[0,0,0],[.31,0,0],[.155,0,.14]]) officeIngot(x,y,z)
  })
  const crop={6:[250,69,1.66],8:[252,61,2.13],11:[246,83,2.78],13:[187,20,1.42],14:[226,66,2.4],15:[201,45,1.86]}
  const [x,y,k]=crop[n]||[231,88,.82]
  place(x,y,k,()=>directorRoom(.2,n,year(s),[2,5].includes(n)))
}

const wealthProofs=new Map()
function wealthProof(s,g) {
  const era=g.kind==='car'?directorEra(s):year(s)>=2010?3:year(s)>=2000?2:year(s)>=1980?1:0
  const key=g.id+'-'+era
  if(wealthProofs.has(key)) return wealthProofs.get(key)
  const gift=wealthGift(g)
  if(gift&&!assets[gift.art].naturalWidth) return
  const canvas=document.createElement('canvas'),prior=ctx
  canvas.width=204
  canvas.height=150
  setup(canvas.getContext('2d'))
  local(102,75,()=>drawWealthProof(s,g))
  setup(prior)
  const proof={key,canvas}
  wealthProofs.set(key,proof)
  return proof
}

// Copy the pixels directly. A locally opened sprite cannot be exported to a data URL.
function drawWealthPreview(content) {
  const panel=content.querySelector('[data-wealth]')
  if(panel) panel.getContext('2d').drawImage(wealthProofs.get(panel.dataset.wealth).canvas,0,0)
}

// A folded colour proof slips over the left edge of the desk. The pen and the stairs stay clear.
function deskCatalogue(s) {
  const g=wealthCard(s)
  if(!g) return
  const proof=wealthProof(s,g)
  if(!proof) return
  floor(6.6,2.27,2.944,()=>{
    rect(0,0,34,13.4,'#fffada','#795936',.85)
    for(const y of [4,7,10]) line([4,y,25,y],'#8c7961',.84)
  })
  face(6.6,2.551,2.944,1,()=>{
    rect(0,0,34,24,'#fff5cd',ink,1)
    rect(0,0,34,4,'#a42b24',null)
    ctx.drawImage(proof.canvas,3,3,28,21)
    line([3,1.8,15,1.8],'#fff4c2',1)
    dot(30,2,1.25,gold[0],null)
  })
}

function wealthChoices(s,book,tab,capital) {
  const pick=(label,id,on)=>'<button data-action="wealthPick:'+id+'" aria-pressed="'+on+'">'+label+'</button>'
  const tabs=Object.entries(wealthPages).map(([id,label])=>pick(label,id,tab===id))
  const items=wealthRewards.filter(g=>wealthPage(g)===tab).map(g=>{
    const stamp=book.first[g.id]
    const label=(stamp==null?'':'✓ ')+wealthName(s,g)
    return pick('<span>'+label+'</span><b>'+mark(g.at)+'</b>',g.id,g.id===book.pin)
  })
  const outstanding=s.taxesDue+s.liabilities
  const other=capital-s.money-s.assetValue+s.debt+outstanding
  return '<div class="wealth-book">'+group(pick('Nächstes Ziel automatisch','next',!book.pin),...tabs)+
    '<div class="wealth-list">'+items.join('')+'</div>'+
    row('Kasse',bankMark(s.money))+row('Gebundene Werte',bankMark(s.assetValue))+
    row('Weitere Vermögenswerte',bankMark(other))+row('Schulden',bankMark(0-s.debt))+
    row('Steuern und offene Rechnungen',bankMark(0-outstanding))+row('Nettovermögen',bankMark(capital))+
    paragraph('Auch Vorräte und offene Rechnungen zählen. Ein Kredit erhöht Kasse und Schulden zugleich.')+'</div>'
}

function wealthSupport(s,g) {
  const gift=wealthGift(g)
  if(!gift||s.milestones?.includes(gift.art)) return ''
  const next=tributes.find(entry=>!s.milestones?.includes(entry.art))
  return '<div class="wealth-support">'+
    '<small>Die Belegschaft stiftet zum Monatswechsel höchstens ein Denkmal.</small>'+
    row('Nächste Sammlung',next.name)+row('Stimmung',s.mood+' (≥ '+tributeMood+')')+
    row('Kasse',bankMark(s.money)+' (≥ '+mark(0)+')')+row('Kein Streik',s.strike?'✗':'✓')+'</div>'
}

function wealthSite(s,g,capital) {
  const construction=g.kind==='house'?s.estate:g.kind==='fence'?s.perimeter:null
  if(construction?.level===g.level&&construction.buildUntil>s.time) return 'Im Bau · '+countdown(construction.buildUntil-s.time)+' s'
  if(g.kind==='house') return residences[estateStage(s,capital)]
  if(g.kind==='fence') return fences[fenceGrade(capital)]
  if(g.kind==='gift') return visibleTribute(s,capital)?.name
  if(g.kind==='car') return directorBadge(companyCar(s,capital),directorEra(s)).name
}

function wealthPanel(s,win={}) {
  const capital=wealth(s),book=s.wealthGoals||initialWealthGoals(s,capital)
  const g=wealthGoal(s,book),stamp=book.first[g.id],earned=rewardEarned(s,g,capital)
  const left=Math.max(0,g.at-capital)
  const percentage=Math.max(0,Math.min(left?99:100,Math.round(capital*100/g.at)))
  const proof=wealthProof(s,g)
  const picture=proof?'<canvas width="204" height="150" aria-hidden="true" data-wealth="'+proof.key+'"></canvas>':''
  const note=wealthCard(s)===g&&left?(g.kind==='car'?'Den Schlüssel habe ich schon mal zeichnen lassen.':
    'Der Druck war günstiger als das Original.'):''
  const status=stamp>=0?'Erstmals erreicht · '+dateAt(stamp):stamp===-1?'Schon früher erreicht':''
  const current=earned&&wealthSite(s,g,capital)
  const missing=left?'Es fehlen noch '+bankMark(left):earned?'✓ Ziel erreicht':'Vermögen erreicht'
  const away=s.visit&&['car','suit'].includes(wealthPage(g))
  const visit=win.wealthView?button('← Zur alten Ansicht','wealthReturn'):
    earned?button(away?'Auf Geschäftsbesuch':'Im Werk ansehen','wealthShow:'+g.id,!!away):''
  return '<section class="wealth"><div class="wealth-target">'+picture+'<div>'+
    '<small>'+(book.pin?'Mein Wunsch':'Nächstes Ziel')+' · '+wealthPages[wealthPage(g)]+'</small>'+
    '<strong>'+wealthName(s,g)+'</strong><span>Nettovermögen · '+percentage+' %</span>'+meter(percentage)+
    '<b>'+bankMark(capital)+' / '+mark(g.at)+'</b><small>'+missing+'</small></div></div>'+
    (note?'<p><b>Hilde Band</b> <i>„'+note+'“</i></p>':'')+wealthSupport(s,g)+
    (status?'<small class="wealth-date">'+status+'</small>':'')+
    (current&&current!==wealthName(s,g)?row('Heute im Werk',current):'')+
    group(visit,'<button data-action="wealthPick:book" aria-pressed="'+!!win.wealthPage+'">Wunschzettel</button>')+
    (win.wealthPage?wealthChoices(s,book,win.wealthPage,capital):'')+'</section>'
}

// Frame the real site, including a moved office, a legacy parking bay and the alternate public green.
function wealthSpot(s,g) {
  if(wealthGift(g)) {
    const {x,y}=tributeLocation(s)
    return [...iso(x,y,1.35),2.6,218,285]
  }
  if(g.kind==='house') return [...iso(...estateSpot),1.48,725,650]
  if(g.kind==='fence') return [...iso(9.4,14.4,.62),2.5,310,197]
  if(g.kind==='car') {
    const {x,y,w,d}=directorParking(s)
    return [...iso(x+w/2,y+d/2,.45),2.65,284,198]
  }
  const {x,y}=s.fittings[0],[u,v]=officePlan.chair
  return [...iso(x+u,y+v,officePlan.level+.65),2.85,245,219]
}

function wealthAction(s,win,command,arg) {
  if(win.dataset.kind!=='office'||!win.isConnected) return
  if(command==='wealthPick') {
    if(arg==='book') win.wealthPage=win.wealthPage?null:wealthPage(wealthGoal(s))
    else if(Object.hasOwn(wealthPages,arg)) win.wealthPage=arg
    else {
      chooseWealthGoal(s,arg)
      win.wealthPage=null
      win.querySelector('[data-action="wealthPick:book"]')?.focus({preventScroll:true})
      refreshPanel(win)
      win.querySelector('.wealth-target')?.scrollIntoView({block:'start'})
    }
    return
  }
  if(command==='wealthShow') {
    const g=wealthById.get(arg)
    if(!g||g!==wealthGoal(s)||!rewardEarned(s,g,wealth(s))||s.visit&&['car','suit'].includes(wealthPage(g))) return
    win.wealthView??={camera:cameraPosition(),following,preview:win.classList.contains('map-preview')}
    focusLocation(win,...wealthSpot(s,g))
  } else if(win.wealthView) {
    Object.assign(camera,win.wealthView.camera)
    following=win.wealthView.following
    win.classList.toggle('map-preview',win.wealthView.preview)
    delete win.wealthView
    projectCamera()
    sceneDirty=true
  }

  // Keep the keyboard in the same control when its command changes from visit to return.
  refreshPanel(win)
  win.querySelector('[data-action="wealthReturn"],[data-action^="wealthShow:"]')?.focus({preventScroll:true})
}
