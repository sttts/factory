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
  if(keepsakeTitles[event.key]) celebrateGoal(s,event)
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
    if(!keepsakeTitles[e.key]||decade(e)!==period) continue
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

// The first shipment has a fixed column in the next issue. Match other stories by
// their subject, even when automatic delivery is off or another story leads the issue.
function printedGoal(s,e) {
  const pages=s.editions?.pages||[]
  switch(e.key) {
    case 'invoice':return true
    case 'receipt':return e.time===s.achievements.invoice?.time
    case 'parallel':case 'third':
      return pages.some(p=>p.kind==='line'&&s.lines.some(l=>l.id===p.line&&l.done>0&&l.product===e.product))
    case 'product':return pages.some(p=>p.kind==='product'&&p.product===e.product&&p.qty===1&&p.month===e.month)
    case 'invention':return pages.some(p=>p.kind==='research'&&p.tech===e.tech&&p.month===e.month)
    case 'retrofit':return pages.some(p=>p.kind==='upgrade'&&p.month===e.month)
    case 'branch':return pages.some(p=>p.kind==='branch'&&p.site===e.site)
    default:return false
  }
}

// Keep the party out of saved games. Applause belongs to the shift, not a particular window.
const parties=new WeakMap()
function celebrateGoal(s,event) {
  let party=parties.get(s)
  if(!party) parties.set(s,party={events:[]})
  party.events.unshift(event)
  party.changed=true
  party.start=visualSessions.get(s)?.time??0
  cue('cheers',.38,0,1,3)
  if(event.key==='pallet') {
    onAnnouncement(s,keepsakeTitles[event.key]+' · '+products[event.product].name,'success','career','career:'+event.key,event.month)
  }
}
function dismissParty() {
  partyCard.hidden=true
  parties.delete(state)
  resetDialogPosition(partyCard)
}

// A busy desk temporarily makes room for a decision. A new success joins the open party.
function updateParty(s) {
  const party=parties.get(s)

  // Packing and fitting print after recording the goal, but before the next UI frame.
  if(party?.changed) {
    party.events=party.events.filter(e=>!printedGoal(s,e))
    party.changed=false
  }
  if(!party?.events.length||s.lost||!hasControl||s.incident||s.strike||building||floorPlan||panels.childElementCount||
     !officeCard.hidden||decisionDesk.open||registry.open||games.open||document.hidden||!focused) {
    partyCard.hidden=true
    return
  }
  partyCard.hidden=false
  const event=party.events[0]
  if(party.latest===event&&party.language===language) return
  party.latest=event
  party.language=language
  const titles=party.events.map(e=>{
    const detail=e.key==='buying'?'3 / 3':e.key==='employer'?e.percent+' %':
      ['profit','quarter','stable','premium','receipt','capital'].includes(e.key)?'+'+unitMark(e.amount):
      e.key==='duo'?e.packs.map(p=>products[p.product].name).join(' + '):
      ['product','pallet','series'].includes(e.key)?products[e.product].name:''
    return '<strong>'+keepsakeTitles[e.key]+(detail?' · '+detail:'')+'</strong>'
  }).join('')
  const caption=partyLine(event)
  const body=partyCard.querySelector('.party-body')
  body.innerHTML=partyPicture(s,event)+'<section><small>'+companyLabel(event)+' · '+dateAt(event.month)+'</small>'+
    titles+'<q>'+caption+'</q></section>'
  translateTree(partyCard,true)
  body.scrollTop=0
}
function partyLine(e) {
  switch(e.key) {
    case 'product':return 'Das erste Stück kommt in die Vitrine. Sobald der Kunde es zurückgibt.'
    case 'pallet':case 'invoice':case 'thousand':return 'Die Rampe ist frei. Die Schnittchen haben Vorfahrt.'
    case 'premium':return 'Der Kunde hat den Zuschlag bezahlt. Der Korken hängt noch im Lametta.'
    case 'profit':case 'quarter':case 'stable':return 'Unterm Strich ein Plus, Chef. Ich habe vorsichtshalber nachgerechnet. Zweimal.'
    case 'receipt':case 'reserve':case 'capital':return 'Das Geld ist da. Wer hat dem Chef den Maschinenkatalog gegeben?'
    case 'regular':case 'loyal':case 'punctual':case 'brand':return 'Der Kunde hat wieder angerufen. Diesmal wollte er die Bestellnummer.'
    case 'gain':case 'retrofit':case 'relief':case 'automatic':return 'Jetzt kommen wir mit dem Belegen der Brötchen nicht mehr hinterher.'
    case 'invention':case 'series':return 'Die Versuchsreihe ist beendet. Jetzt testen wir den Sekt.'
    case 'parallel':case 'third':case 'duo':return 'Zwei Schlangen am Büfett, Chef. Wir haben das Prinzip verstanden.'
    case 'employer':case 'director':return 'Die Belegschaft hat abgestimmt. Die Feier wird verlängert.'
    case 'car':return 'Den Schlüssel nehme ich, Chef. Sie hatten schon zwei Gläser.'
    default:return 'Auf unseren Erfolg! Die Rede der Direktion fällt auf Wunsch der Belegschaft aus.'
  }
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
    return '<section class="scene-letter"><small>'+date+' · Weihnachtsprämie · +'+mark(e.amount)+'</small>'+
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
