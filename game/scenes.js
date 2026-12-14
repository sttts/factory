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
  if(event.key==='product'||event.key==='pallet') sceneStarts.set(event,visualSessions.get(s)?.time??0)

  // Immediate sales share the shipment celebration. Credit sales get their receipt at month end.
  if(event.key==='receipt'&&event.month===event.invoiceMonth) {
    onAnnouncement(s,'Erste Rechnung beglichen · '+event.customer+' · +'+unitMark(event.amount),'success','account','receipt',event.month)
  }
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
