'use strict'

// Reactions belong to the shift that witnessed them. The achievements survive a save, the clock does not.
const sceneStarts=new WeakMap()
onAchievement=(s,event)=>{
  if(s!==state||s.trial||!hasControl) return
  if(event.key==='invoice') {
    const photo=scenePhotograph(s,event)
    if(photo) event.photo=photo
  }
  if(document.hidden||!focused||s.lost) return
  if(keepsakeTitles[event.key]||chapters.some(c=>c.key===event.key)) celebrateGoal(s,event)
  if(event.key==='product'||event.key==='pallet') sceneStarts.set(event,visualSessions.get(s)?.time??0)

  // Immediate sales share the shipment celebration. Credit sales get their receipt at month end.
  if(event.key==='receipt'&&event.month===event.invoiceMonth) {
    onAnnouncement(s,'Erste Rechnung beglichen · '+event.customer+' · +'+unitMark(event.amount),'success','account','receipt',event.month)
  }
}

// Pick a fitting scene, using all four plates before repeating one in the same decade.
function partyPicture(s,event) {
  const decade=e=>Math.min(2020,10*Math.floor(year(e)/10))
  const period=decade(event)
  const used=new Set()
  let last
  for(const e of Object.values(s.achievements)) {
    if(!albumTitles[e.key]||decade(e)!==period) continue
    let slot=['invoice','pallet','regular','loyal','punctual','brand','thousand','link'].includes(e.key)?1:
      ['profit','quarter','reserve','receipt','capital','stable','stake','control','car'].includes(e.key)?2:
      ['director','employer','lead','magnate','anniversary'].includes(e.key)?3:0
    while(slot===last||used.has(slot)) slot=(slot+1)%4
    if(e===event) return '<div class="party-picture" data-decade="'+period+'" data-plate="'+slot+'" role="img" aria-label="Sekt und Schnittchen für die Belegschaft"></div>'
    last=slot
    used.add(slot)
    if(used.size===4) used.clear()
  }
}

// The first shipment has a fixed column in the next issue. Match other stories by their subject.
function coveredGoal(s,e) {
  const pages=s.editions?.pages||[]
  switch(e.key) {
    // During the opening rush the first product gets the front page. The pallet still gets cheers and a notice.
    case 'pallet':return e.month<2&&automaticPaper&&!!s.achievements.product
    case 'invoice':return true
    case 'receipt':return e.time===s.achievements.invoice?.time
    default:return !!e.eventId&&pages.some(page=>page.eventId===e.eventId)
  }
}

// Keep the party out of saved games. Applause belongs to the shift, not a particular window.
const parties=new WeakMap()
function cheerOnce(s,event) {
  let party=parties.get(s)
  if(!party) parties.set(s,party={events:[],heard:new Set()})
  const id=event.eventId||event.key
  if(!party.heard.has(id)) {
    party.heard.add(id)
    party.start=visualSessions.get(s)?.time??0
    cue('cheers',.38,0,1,3)
  }
  return party
}
function celebrateGoal(s,event) {
  const party=cheerOnce(s,event)
  party.events.unshift(event)
  party.changed=true
  if(event.key==='pallet') {
    onAnnouncement(s,keepsakeTitles[event.key]+' · '+products[event.product].name,'success','career','career:'+event.key,event.month)
  }
}
function dismissParty() {
  setPartyHidden(true)
  parties.delete(state)
  resetDialogPosition(partyCard)
}

// Make room for a single row of notices when the picture and the shelf cannot fit side by side.
function setPartyHidden(hidden) {
  if(partyCard.hidden===hidden) return
  partyCard.hidden=hidden
  arrangeDesk()
}

// Centre on the screen even when the phone has a two-row header. Only clamp a player's drag.
function fitParty() {
  if(partyCard.hidden) return
  const area=partyCard.parentElement
  const top=Math.max(6,deskTop()),bottom=area.clientHeight-6
  const center=innerHeight/2-area.offsetTop

  // Shrink the picture before shifting the card. Leave room for the story on short screens.
  const centered=2*Math.min(center-top,bottom-center)
  const room=Math.min(bottom-top,Math.max(420,centered))
  partyCard.style.setProperty('--party-room',room+'px')
  if(partyCard.style.top) return refitWindow(partyCard)
  const height=partyCard.offsetHeight
  const y=center-height/2
  partyCard.style.setProperty('--party-y',Math.max(top,Math.min(y,bottom-height))+'px')
}

// Pick one toast when the desk clears. Keep it still while the player reads or visits the album.
function partyHighlight(events) {
  for(const key of ['chapter5','chapter4','chapter3','chapter2','chapter1','magnate','control','lead','duo','parallel','third','profit','premium','employer','stable']) {
    const event=events.find(e=>e.key===key)
    if(event) return event
  }
  return events[0]
}

// Most firsts happen only once per company. Remember the readings across companies,
// independently of the save and the simulation's random stream.
const partyReadings=new Map()
function drawPartyStory(key) {
  const chapter=chapters.findIndex(c=>c.key===key)
  const stories=chapter<0?partyStories[key]:chapterToasts.map(toast=>[chapterStories[chapter],toast])
  const slot='factory-party-'+key
  let seen=partyReadings.get(key)
  if(!seen) {
    try { seen=JSON.parse(localStorage.getItem(slot)) } catch { /* Session only. */ }
    if(!Array.isArray(seen)) seen=[]
  }

  // Start a new round only after every story has appeared. Never repeat across the boundary.
  const all=stories.map((_,i)=>i)
  let available=all.filter(i=>!seen.includes(i))
  if(!available.length) {
    available=all.filter(i=>i!==seen.at(-1))
    seen=[]
  }
  const pick=available[Math.floor(Math.random()*available.length)]
  seen.push(pick)
  try { localStorage.setItem(slot,JSON.stringify(seen)) } catch { partyReadings.set(key,seen) }
  return stories[pick]
}

function updateParty(s) {
  const party=parties.get(s)

  // Packing and fitting print after recording the goal, but before the next UI frame.
  if(party?.changed) {
    party.events=party.events.filter(e=>!coveredGoal(s,e))
    party.changed=false
  }
  if(!party?.events.length||s.lost||!hasControl||s.incident||s.strike||building||floorPlan||panels.childElementCount||
     !officeCard.hidden||decisionDesk.open||registry.open||games.open||document.hidden||!focused) {
    return setPartyHidden(true)
  }
  if(!party.highlight) {
    // A redraw during a paused handover must not start a celebration or reserve the next minute.
    if(!speed||waitForWindow(s)) return setPartyHidden(true)
    reserveWindow(s)
    party.highlight=partyHighlight(party.events)
    party.story=drawPartyStory(party.highlight.key)
    resetDialogPosition(partyCard)
  }
  if(party.language!==language) {
    party.language=language
    renderParty(s,party.highlight,party.story)
  }
  setPartyHidden(false)
}

function renderParty(s,event,[story,toast]) {
  const item=['product','pallet','series'].includes(event.key)?' · '+products[event.product].name:''
  const body=partyCard.querySelector('.party-body')
  partyCard.classList.toggle('chapter-win',chapters.some(c=>c.key===event.key))
  body.innerHTML=partyPicture(s,event)+'<section><small>'+companyLabel(event)+'</small>'+
    '<strong>'+albumTitles[event.key]+item+'</strong><p>'+story+'</p><q>'+toast+'</q></section>'
  translateTree(partyCard,true)
  body.scrollTop=0
}

// Stagger the waves without moving a worker off their route or sampling the simulation RNG.
function partyGesture(s,w) {
  const party=parties.get(s)
  if(!party||!w.onDuty||reducedPayments.matches||s.lost||s.incident||s.strike) return
  const t=(visualSessions.get(s)?.time??0)-party.start-(w.serial%5)*.11
  if(t<=0||t>=3) return
  const raise=Math.min(1,t*4,(3-t)*3)
  return {cheer:'pallet',raise,sway:Math.sin(10*t)*raise,tilt:Math.sin(t*7)*.12}
}

function sceneMoment(s,key) {
  const event=s.achievements?.[key]
  const start=event&&sceneStarts.get(event)
  if(start==null) return
  const t=((visualSessions.get(s)?.time??0)-start)/1.65
  if(t>1||motionSeconds(s.time-event.time)>7||document.hidden||!focused||!hasControl) {
    sceneStarts.delete(event)
    return
  }
  if(s.incident||s.strike||s.lost||s.briefings?.current||building||floorPlan) return
  return {event,t:reducedPayments.matches?.42:t}
}

// The glint is painted inside the product's local transform, before people and walls in front of it.
function sceneGlint({t}) {
  const peak=Math.sin(Math.PI*t)
  const x=12*t-15
  gleam(x,-13-3*peak,1.9*peak)
  gleam(x+12,-9,Math.max(0,Math.sin(Math.PI*(t*2-.75)))*1.15)
}

function sceneGesture(s,key,w) {
  const moment=sceneMoment(s,key)
  if(!moment||moment.event.serial!==w.serial||!w.onDuty) return
  const t=moment.t,raise=Math.min(1,t*5,(1-t)*5)
  const sway=key==='pallet'?Math.sin(4*Math.PI*t)*raise:0
  return {cheer:key,raise,sway,tilt:raise*(.14*Math.sin(t*4*Math.PI)-.12)}
}

// Keep the far hand at work. Bend the near arm into a thumbs-up or a short wave inside the cab.
function sceneSleeve({cheer,raise,sway},skin,cloth) {
  const waving=cheer==='pallet'
  const elbowX=-3-6*raise,elbowY=-7-6*raise
  const x=13-33*raise+5*sway,y=-12-(waving?19:11)*raise
  limb([-5,-16,elbowX,elbowY,x,y],skin,5.3)
  limb([-5,-16,elbowX,elbowY],cloth,7)
  local(x,y,()=>{
    ctx.rotate(.38*sway-.2)
    if(waving) for(const offset of [-3,0,3]) limb([offset*.7,-2,offset,-8+Math.abs(offset)*.4],skin,2.15)
    limb([2,0,5,-(waving?3:7)],skin,2.9)
    oval(0,0,4.4,4,skin,ink,1)
    if(!waving) for(const i of [-2,0,2]) line([-4,i,-1,i],'#955334',.85)
  })
}

// Compose one small plate from the real hall, in the same projection and depth order as the shop.
// A dedicated canvas keeps selected machines, the pointer and the player's camera out of the picture.
function scenePhotograph(s,event) {
  const prior=ctx,canvas=document.createElement('canvas'),items=[]
  const enqueue=(depth,draw)=>items.push({depth,draw})
  const tier=officeStatus(s).tier,t=motionTime(s)
  const localFiles=location.protocol==='file:'&&!assets.laster.src.startsWith('data:')
  canvas.width=400
  canvas.height=250
  try {
    setup(canvas.getContext('2d',{alpha:false}))
    ctx.setTransform(.38,0,0,.38,188,65)
    factoryGround(s)
    boundary(s)
    for(let i=0;i<9;i++) if(!s.gaps?.includes(i)) {
      enqueue(depthAt(5.1,i+.5),()=>partition(i,i+1,s.doors.has(i),shopEra(s)))
    }
    for(const p of s.presses) if(!p.removed) {
      shade(p.x,p.y,2,2)
      enqueue(depthAt(p.x+1,p.y+1),()=>drawPress(p,t,!p.access,homeTooling(s)))
    }
    for(const o of s.fittings) {
      if(localFiles&&o.type==='shed') continue
      const depth=o.type==='office'?officeDepth(o):depthAt(o.x+o.w/2,o.y+o.d/2)
      enqueue(depth,()=>paintFitting(s,o,tier))
    }
    for(const o of s.objects) {
      if(yardSurfaces.includes(o.type)) paintPaving(s,o,(x,y)=>hallTile(s,x,y))
      else if(!localFiles||o.type!=='tree') enqueue(depthAt(o.x+o.w/2,o.y+o.d/2),()=>equipment(s,-1,o))
    }

    // Only people on the floor at exposure time appear on the negative.
    for(const w of s.workers) {
      const a=w.agent
      if(!a||s.incident?.victim===w.serial||s.briefings?.current?.serial===w.serial) continue
      const x=a.x+.5+a.dx*a.frac,y=a.y+.5+a.dy*a.frac
      const action=atStation(a)?(a.activity==='pack'?'pack':'idle'):'walk'
      enqueue(depthAt(x,y),()=>person(w.look,x,y,t,a.face,action,a.distance*5,.4,0,workerVariant(w),shopEra(s)))
    }
    if(!localFiles) {
      const [x,y]=event.line?sideGate:shippingBay(s)
      enqueue(depthAt(x,y),()=>{
        shade(x-.94,y-1.6,1.7,3.65)
        freightTruck(x,y,290,year(s),{id:event.product,total:event.qty,n:event.qty,last:true})
      })
    }
    for(const item of items.sort((a,b)=>a.depth-b.depth)) item.draw()
    for(const quality of [.64,.42,.25]) {
      const src=canvas.toDataURL('image/jpeg',quality)
      if(src.length<49152) return src
    }
  } catch(error) {
    // Browsers can disallow image export from local sprite sheets.
    if(error.name!=='SecurityError') throw error
  } finally {ctx=prior}
}

// Until the next edition the carbon copy remains in the ledger. An urgent headline keeps its place.
function scenePress(s,n) {
  const e=s.achievements?.invoice
  if(!e||n.month!==e.month+1) return ''
  return '<section class="scene-cutting"><h4>Erster Auftrag ausgeliefert</h4>'+sceneKeepsake(s,e)+'</section>'
}

function sceneKeepsake(s,e) {
  if(!e) return ''
  const firm=properName(e.companyName),buyer=properName(tr(e.customer))
  const lot=e.qty+' × '+products[e.product].name
  const date=dateAt(e.month)
  if(e.key==='invoice') {
    const photo=/^data:image\/(?:jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(e.photo)?
      '<img alt="Das Werk am Tag der Auslieferung" src="'+e.photo+'">':''
    const story=tr('Die letzte Kiste ging an {0}. Für die Rechnung über {1} genügte ein Umschlag.')
      .replace(/\{(\d+)\}/g,(_,n)=>[buyer,tr(unitMark(e.amount))][n])
    return '<figure class="scene-plate">'+photo+'<figcaption><b>'+firm+'</b> · '+date+'</figcaption></figure>'+
      '<p translate="no">'+story+'</p><b>'+lot+'</b>'+brandHint(e.modelKey)+
      row('Zahlungstermin',dateAt(e.due))
  }
  if(e.key==='premium') {
    const note=thanksFromBuyer[e.product]
    const address=tr('An die Belegschaft von {0}').replace('{0}',()=>firm)
    return '<section class="scene-letter"><small>'+date+' · Weihnachts-Eilauftrag · +'+mark(e.amount)+'</small>'+
      '<b translate="no">'+address+'</b>'+paragraph(note)+
      '<div class="scene-sign">'+buyer+'</div><small>'+lot+'</small></section>'
  }
  if(e.key==='receipt') {
    return '<section class="scene-receipt"><strong>Erste Rechnung beglichen</strong>'+
      '<span>'+firm+'</span><b>'+buyer+'</b><small>'+lot+'</small>'+brandHint(e.modelKey)+
      row('Rechnung vom',dateAt(e.invoiceMonth))+row('Zahlungseingang',date)+
      '<div class="scene-stamp"><b>Gebucht</b><strong>+'+unitMark(e.amount)+'</strong></div></section>'
  }
  if(e.key==='product'||e.key==='pallet') {
    return '<section class="scene-sample">'+sampleImage(e.product,false)+'<div><b>'+firm+'</b> · '+date+
      '<div>'+lot+'</div>'+brandHint(e.modelKey)+(e.name?properName(e.name):'')+
      (e.key==='product'&&e.name?paragraph('„'+runLines.first+'“'):'')+'</div></section>'
  }
  return ''
}

function sceneLedger(s) {
  const a=s.achievements
  if(!a) return ''
  const entries=[['receipt','Erste Rechnung beglichen'],['invoice','Erster Auftrag ausgeliefert'],['premium','Dankesbrief zum Fest']]
  return entries.map(([key,title])=>{
    const e=a[key]
    if(!e||key==='invoice'&&a.receipt) return ''
    const note=sceneKeepsake(s,e)
    if(e.month===s.month&&key!=='invoice') return note
    return '<details class="scene-file" data-fold="scene-'+key+'"><summary>'+title+' · '+unitMark(e.amount)+'</summary>'+note+'</details>'
  }).join('')
}
