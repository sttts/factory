'use strict'

// The wider district shares the yard's projection and the two public roads.
const groundWidth=1200,groundTop=-576,groundBottom=960
function regionTerrain() {
  const u=camera.u-camera.width/(2*camera.scale)
  const v=camera.v-camera.height/(2*camera.scale)
  const endU=2*camera.u-u,endV=2*camera.v-v
  const margin=1/camera.scale
  if(u> -groundWidth+margin&&endU<groundWidth-margin&&v>groundTop+margin&&endV<groundBottom-margin) return
  const w=dx*10,h=dy*10
  for(let i=Math.floor(u/w);i*w<endU;i++) for(let j=Math.floor(v/h);j*h<endV;j++) {
    if(i*w> -groundWidth+margin&&(i+1)*w<groundWidth-margin&&j*h>groundTop+margin&&(j+1)*h<groundBottom-margin) continue
    local(i*w,j*h,()=>cached('field',0,0,w+.8,h+.8,()=>{
      const random=randomStream(4711)
      rect(0,0,w+1,h+1,'#aac94f',null)
      for(let x=-1;x<=10;x++) for(let y=-6;y<=6;y++) {
        const [a,b]=iso(x,y)
        tile(x,y,0,1,1,random()>.5?'#b0d052':'#a9cb50','#98b944',.97)
        for(let l=0;l<14;l++) {
          const X=a+random()*32-14,Y=b+random()*32+6
          line([X,Y,X+2,Y-3],random()>.4?'#d9eb79':'#87ad43',1.45)
        }
      }
    },1))
  }

  // Continue both roads past the screen. The dashed lines stay anchored to even map tiles as we pan.
  const {x0,x1,y0,y1}=camera.tiles
  if(y0<18&&y1>15) {
    tile(x0,15,0,x1-x0,3,'#757783','#ded6ad',4)
    for(let i=2*Math.floor(x0/2);i<x1;i+=2) tile(i,16.45,.01,1,.1,'#fff4cb',null)
  }
  if(x0<19&&x1>16) {
    tile(16,y0,0,3,y1-y0,'#757783','#ded6ad',4)
    for(let i=2*Math.floor(y0/2);i<y1;i+=2) tile(17.45,i,.01,.1,1,'#fff4cb',null)
  }
}

// Sprites are anchored at their feet. Keep tall silhouettes and low shadows at the viewport edges.
function inDistrictView(x,y,radius,above=radius,below=radius) {
  const [u,v]=iso(x,y)
  return projectedInView(u,v,radius,above,below)
}
function projectedInView(u,v,radius,above=radius,below=radius) {
  const halfHeight=camera.height/(2*camera.scale)
  return Math.abs(u-camera.u)<camera.width/(2*camera.scale)+radius&&
    v+below>camera.v-halfHeight&&v-above<camera.v+halfHeight
}

// Build one contour for both the actual glow and its cutout in the dimmed map.
function tracePlot(context,x,y,w,d) {
  context.moveTo(...iso(x,y))
  context.lineTo(...iso(x+w,y))
  context.lineTo(...iso(x+w,y+d))
  context.lineTo(...iso(x,y+d))
  context.closePath()
}

// Open clearings for the relevant floor tiles and the actual bounds of signs and vehicles.
function toolHighlights(shade,s,mode) {
  shade.translate(camera.x,camera.y)
  shade.scale(camera.scale,camera.scale)
  function area(x,y,w=1,d=1) {
    shade.beginPath()
    tracePlot(shade,x,y,w,d)
    shade.fill()
  }

  // Keep the hovered station bright from its floor to the working end of the machine.
  if(!building&&toolView?.marks?.length) {
    for(const [x,y,w,d] of toolView.marks) {
      area(x,y,w,d)
      if(toolView.marks.length>12) continue
      const [u,v]=iso(x+w/2,y+d/2)
      const radius=(w+d)*dx/2+20
      spotlight(shade,u,v-48,radius*1.35,radius+98,.7)
    }
    return
  }

  // A continuous clearing avoids a checkerboard of bright patches across tall sprites.
  if(mode==='hall'||!building&&toolView?.sites?.length) {
    area(-6,-1,22,16)
    for(const i of s.parcels) area(...plots[i])
    return
  }

  // Follow the same projected bounds as the clickable machines, signs and moving vehicles.
  function highlight(pattern,objects=[]) {
    for(const {id,u,v,w,h} of hits) {
      if(!pattern.test(id)&&!(id.startsWith('obj:')&&objects.includes(s.objects[+id.slice(4)]?.type))) continue
      spotlight(shade,u+w/2,v+h/2,w*.88+14,h*.88+14,.61)
    }
  }
  if(mode==='district') {
    for(const plot of plots) area(...plot)
  } else if(mode==='land') {
    highlight(/^lot:/)
    for(const lot of activeLots(s)) area(...worksOrigin(lot.id),10,10)
  } else if(mode==='region') {
    highlight(/^(site:|construction:|lot:)/)
    area(-6,-1,22,16)
  } else if(mode==='fleet') {
    highlight(/^(fleet|order|cart)$/)
    area(-32,14.7,148,4)
    for(const id of [fromSite,toSite]) {
      if(siteOwned(s,id)) spotlight(shade,...iso(...addresses[id].gate),130,110)
    }
    const id=toolView?.hover
    if(typeof id==='number') {
      spotlight(shade,...iso(...addresses[id].gate),175,145)
      if(id) spotlight(shade,...iso(...plantPoint(id)),310,265)
    }
  } else if(mode==='Wartung') {
    highlight(/^(press|table)/,toolGroups.machines)
  } else if(mode==='Verkehr') {
    highlight(/^(cart|door|order|fleet)/,toolGroups.ways)
    area(4,9,10,5)
    area(-32,14.7,148,4)
    for(const [x,y] of cartTrail) area(x,y)
    for(const y of s.doors) area(4,y,3,1)
    area(0,0,13,10)
  } else if(mode==='cargo') {
    highlight(/^(storage|cart|order|table)/,toolGroups.cargo)
    for(const [x,y] of queueMap(s).queues[paceSetter(s)].sites||[]) area(x,y)
  } else if(mode==='Gefahren') {
    area(4,9,8,3)
    highlight(/^order$/,toolGroups.safe)
  } else if(utilityModes.includes(mode)) {
    highlight(/^(press|water)/,[...toolGroups.machines,'transformer','gen','fan','stack','duct','well','treatment','filter'])
    if(mode==='drain') spotlight(shade,...iso(...riverOutlet),90,74)
  } else {
    area(0,0,13,10)
    if(layerEnabled('Gefahren',mode)) area(4,9,8,3)
    for(const o of s.objects) if(o.type==='hall') area(o.x,o.y)
    highlight(/^press/,['fan','duct','stack','filter',...toolGroups.machines])
  }
}

// Stroke one projected path at screen-space widths so the core stays crisp at every zoom.
function neonStroke() {
  const scale=1/camera.scale
  ctx.save()
  ctx.shadowColor='#00ffe3'
  ctx.shadowBlur=10*world.width/camera.width
  paint(null,'#004353dd',7*scale)
  paint(null,'#00ffe3',4.6*scale)
  ctx.shadowBlur=0
  paint(null,'#efffff',1.8*scale)
  ctx.restore()
}

function neonPlot(x,y,w,d) {
  ctx.beginPath()
  tracePlot(ctx,x,y,w,d)
  neonStroke()
}

function parcelOutline(s,i,enqueue) {
  const [x,y,w,d]=plots[i]
  const mine=s.parcels.includes(i)
  const survey=toolView?.key==='district'&&!building
  if(!survey&&building!=='plot'&&(!mine||foundingPlot(s,i))) return
  const chosen=survey&&toolView.parcel===i
  ctx.save()
  if(!chosen) ctx.setLineDash([14,8])
  tile(x+.05,y+.05,.012,w-.1,d-.1,chosen?'#ffe56a96':mine?'#aaf4b92b':'#f9d88233',
    chosen?'#db7420':mine?'#277566':'#fffad8',chosen?6:3)
  ctx.restore()
  if(survey||building==='plot'&&!mine) enqueue(201,()=>parcelLabel(s,i,chosen))
  if(survey&&toolView.hover===i) enqueue(200.5,()=>neonPlot(x,y,w,d))
}

// Keep the names above the treetops and in sync with the rows of the parcel register.
function parcelLabel(s,i,chosen=false) {
  const [x,y]=plotCenter(i)
  const mine=s.parcels.includes(i)
  at(x,y,0,()=>{
    const size=1/Math.max(.27,camera.scale)
    ctx.scale(size,size)
    const available=!mine&&bordersWorks(s,i)
    const price=available&&camera.scale>.37
    const w=price?82:42
    if(!building) hitBox('parcel:'+i,x,y,-11*size/unit,w*size,22*size,'B '+(i+1),
      mine?'Stammwerk':available?mark(plotPrice(s)):'Kein Anschluss')
    rect(-w/2,-11,w,22,chosen?'#ffcd58':mine?'#8aebc8':available?'#fff5cd':'#ddd8b9',ink,2.1,6)
    ctx.fillStyle=ink
    ctx.textAlign='center'
    ctx.font='bold 12px Trebuchet MS,sans-serif'
    ctx.fillText('B '+(i+1)+(price?' · '+tr(mark(plotPrice(s))):''),0,4,w-6)
  })
}

// The depot has one long lantern above the packing floor, with sheet metal on either side.
function depotRoof(era) {
  block(-.12,-.12,2.66,5.24,4.04,.15,darkSteel)
  const solar=era===3
  for(const y of [0,2.52]) {
    tile(0,y,2.82,5,1.26,solar?'#275181':era?'#98acb3':'#748494')
    for(let i=1;i<20;i++) {
      const x=i*.25
      line([...iso(x,y,2.83),...iso(x,y+1.26,2.83)],solar?'#87c4ee':'#455969',solar?1:2)
      if(!solar) line([...iso(x+.043,y,2.83),...iso(x+.043,y+1.26,2.83)],'#dce5d8',1.2)
    }
    if(solar) for(let j=1;j<=3;j++) line([...iso(0,y+.31*j,2.83),...iso(5,y+.31*j,2.83)],'#9fd4e6',1)
  }
  const ridge=x=>iso(x,1.89,3.35),foot=x=>iso(x,2.52,2.82)
  poly([...iso(5,1.26,2.82),...ridge(5),...foot(5)],steel[2])
  for(let i=0;i<10;i++) {
    const x=i/2
    poly([...ridge(x),...ridge(x+.5),...foot(x+.5),...foot(x)],i%2?'#8acfdb':'#aadfdf',ink,2)
    line([...ridge(x+.34),...foot(x+.12)],'#ffffdd97',3)
  }
  pipe([...ridge(0),...ridge(5)],2.3)
  for(const y of [2.52,3.87]) pipe([...iso(0,y,2.82),...iso(5,y,2.82)],2.8)
  for(const x of [0,5]) pipe([...iso(x,3.86,2.82),...iso(x,3.86,.22),...iso(x,4,.09)],3.3)
}

const depotWindows=[10,58,176]
function depotBars() {
  line([17,0,17,75],ink,2)
  for(let j=17;j<73;j+=19) line([0,j,34,j],ink,2)
}

function worksBuilding(site,level,era) {
  const tint=site.color
  shade(0,0,5,3.8)
  block(0,0,0,5,3.8,2.66,brick)
  face(0,3.8,2.66,1,()=>{
    wallTexture(240,128,false,era)
    for(const x of depotWindows) {
      rect(x,18,40,89,'#fff0c8',ink,2)
      rect(x+3,23,34,75,gradient(0,24,0,100,'#448499','#d1f6ee','#edd8a3'),ink,1)
      local(x+3,23,depotBars)
    }
    local(104,32,()=>loadingDoor(tint,era,65,96))
    rect(106,14,61,23,'#ffe9a0',ink,2)
    ctx.font='900 14px sans-serif'
    ctx.fillStyle=ink
    ctx.fillText(tr('TOR 1'),113,31,50)
  })
  face(5,3.8,2.66,-1,()=>wallTexture(3.8*unit,128,true,era))
  depotRoof(era)
  for(let i=level-1;i>=0;i--) roofEquipment(i,false,1,era)
  const lift=site.product===14?.84:0
  for(const x of [.3,4.7]) block(x,3.35,2.83,.07,.07,1.16+lift,darkSteel)
  face(.02,3.54,4.04+lift,1,()=>{
    rect(0,0,237,38,tint,ink,2,3)
    rect(4,4,229,30,null,'#ffe9a4',1.2,2)
    ctx.fillStyle='#fffae0'
    ctx.font='900 24px Trebuchet MS, sans-serif'
    worksName(site,119,19,218,30)
  })
}

// The same taper and elliptic mouth fit a narrower rooftop base at uniform scale.
const depotStackScale=.84
const depotStackX=i=>4.49-.94*i
const depotStackZ=2.83

// Only the new chimney or rooftop ventilator grows. The previous halls continue working.
function roofEquipment(i,vent,f,era) {
  const x=vent?1.38+i*.76:depotStackX(i)
  if(vent) {
    at(x,.29,2.84,()=>{
      const metal=gradient(-13,0,13,0,'#527381','#f4f4da','#739098','#415768')
      curvedBand(0,13,22*f,metal)
      for(let j=0;j<3&&f>.25*(j+1);j++) curvedBand(-4-j*6,14,3,darkSteel[2])
      oval(0,-22*f,14,8,metal)
      if(f===1) {
        curvedBand(-22,16,6,metal,9)
        oval(0,-28,9,5,era>=2?steel[0]:'#e28844')
      }
    })
  } else {
    at(x,.5,depotStackZ,()=>{
      oval(5,0,25,11,'#172a436f',null)
      ctx.scale(depotStackScale,depotStackScale)
      stackShell(era,f)
    })
  }
  return x-.28
}

function roofCrew(s,p,vent) {
  const f=assemblyProgress(s,p)
  const x=roofEquipment(p.level-1,vent,f,shopEra(s))
  if(vent) {
    for(const a of [x-.6,x+.63]) block(a,.88,0,.06,.06,2.72,darkSteel)
    block(x-.68,.45,2.54,1.56,.64,.1,wood)
  }
  craftsperson(motionTime(s),x-.26,.85,vent?2.65:3.1,1,vent)
  workSign(x,.5,vent?4.5:5.76,f,tr('Halle')+' '+p.level)
}
function drawPlant(s,p,x,y,light) {
  const site=siteFor(p)
  const level=activeHalls(s,p)
  const t=motionTime(s)
  ctx.save()
  if(obscuresFocus(x+.5,y,201,208)) ctx.globalAlpha*=.25
  const era=shopEra(s)
  at(x,y,0,()=>{
    cached('works-'+p.id+'-'+level+'-'+era,-188,-184,427,420,()=>worksBuilding(site,level,era))
    if(light) worksLights(x,y,5,3.8,era,light,p.id,true)
    groupNameplate(s,p,true)
    if(p.buildUntil>s.time) roofCrew(s,p,false)
  })
  if(p.id===3) worksAnnex(s,p,x,y)
  else at(x,y,0,()=>cached('roof-'+p.id+'-'+era,-112,-226,258,250,()=>worksAnnex(s,p,0,0)))
  ctx.restore()
  if(p.open) for(let j=0;j<level;j++) {
    at(x+depotStackX(j),y+.5,depotStackZ+109*depotStackScale/unit,()=>{
      for(let i=0;i<8;i++) {
        const f=(i/8+t*.47+p.id*.13)%1
        ctx.globalAlpha=.7*(1-f)
        dot(f*44+Math.sin(f*12)*5,-f*99,9+17*f,'#fffde6',null)
      }
    })
  }
  const qty=canSeeWorks(s,p)?p.stock[site.material]:0
  for(let i=0;i<Math.min(9,Math.ceil(qty/9));i++) crate(x+5.25+(i%3)*.65,y+2.35,Math.floor(i/3)*.57,.61)
  if(ctx.canvas===world) hitBox('site:'+p.id,x+2.6,y+2,-1.7,332,305,site.name,publicOffer(p,site))
}

// Keep labels upright when a vehicle turns, and include the full body in its click target.
function freightCar(s,t,pose,night=0) {
  const frame=freightFrame(t,pose,year(s)),{top}=frame
  const load=t.returning?'Leerfahrt':t.qty+' × '+products[t.material].material
  const inspect=following===t||focusIDs.has('fleet')&&pointer.over?.trip===t||
    toolView?.key==='fleet'&&toolView.hover==='trip:'+s.network.trips.indexOf(t)
  at(pose.x,pose.y,0,()=>{
    local(0,0,()=>worksTruck(t,pose,frame,night))
    if(!inspect&&toolView?.key!=='fleet'&&visibleLayer()!=='Verkehr') return
    const label=tr(load)
    ctx.font='bold 15px sans-serif'
    const w=ctx.measureText(label).width+16
    rect(-w/2,-top-19,w,22,'#fff6d7',ink,2,4)
    ctx.textAlign='center'
    ctx.fillStyle=ink
    ctx.fillText(label,0,-top-3)
  })
  const bottom=frame.bottom??36
  const route=addresses[t.from].town+' ↔ '+addresses[t.to].town
  const hit=hitBox('fleet',pose.x,pose.y,-bottom/unit,frame.width??(t.type?180:140),top+bottom+19,vehicles[t.type].name,route+' · '+load)
  hit.trip=t
  if(inspect) {
    const [u,v]=iso(pose.x,pose.y)
    focusPoints.push({u,v:v-top*.45,hit})
  }
}

function publicOffer(p,site) {
  const product=siteOutput(site)
  if(!p.owned) return product+' · Übernahme · '+mark(remainingPrice(p))
  return (p.finished??p.stock[site.material])+' × '+product
}

// The factory sign and its enamel roundel share the same miniature as the market.
function worksBadge(site,x,y,size) {
  dot(x,y,size/2,'#fff6d8','#ffca61',1.5)
  const {canvas}=goodsSample(site.product??site.material,site.product===undefined)
  ctx.drawImage(canvas,x-size/2,y-size/2,size,size)
}
function worksName(site,x,y,width,size) {
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillText(tr(site.name),x-size/2-3,y+1,width-size-6)
  worksBadge(site,x+(width-size)/2,y,size)
}

// A brass strip fastens to the existing sign. Lettering stays live across takeovers, renames and cached roofs.
function groupNameplate(s,p,office=false) {
  if(!p.owned) return
  const site=siteFor(p),w=office?237:306
  const x=office?.02:3.35,y=office?3.54:.14,z=office?4.04+(site.product===14?.84:0):3.98
  face(x,y,z,1,()=>{
    const top=office?38:45
    rect(5,top,w-10,23,gradient(5,top,5,top+23,'#fff2b0','#ebb755','#fff6b8'),ink,1.8,3)
    for(const i of [13,w-13]) {
      dot(i,top+11,3,'#945327',ink,1)
      line([i-1,top+10,i+1,top+12],'#ffe19a',1)
    }
    ctx.font='900 16px Trebuchet MS,sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=ink
    ctx.fillText((s.identity?.companyName||'FACTORY AG')+' · '+holding(p)+' %',w/2,top+12,w-46)
  })
}

// Map labels stay readable over roofs and trees. Only the public offer is visible outside the gate.
function siteLabel(s,p) {
  const site=siteFor(p),[x,y]=worksOrigin(p.id)
  const small=site.product===undefined||p.id===9
  const a=x+(small?2.6:5)
  let b=y+(small?2:4),z=small?3.5:3.85

  // A cutaway moves the sign to the rear wall, clear of the machines' click targets.
  if(!small&&canSeeWorks(s,p)) {
    const plan=worksPlan(site)
    b=y+1.15-(plan.joined?plan.d:0)
    z=4.8
  }
  if(!inDistrictView(a,b,430)) return

  // Keep the acquisition price beside the company's name, above its output.
  const scale=Math.max(.35,camera.scale)
  const status=p.owned?(p.open?'Eigenes Werk':'Ruht'):mark(remainingPrice(p))
  const stake=holding(p)?holding(p)+' % · ':''
  const name=tr(site.name+' · '+stake+(rivalStatus(s,p)||status))
  const model=modelFor(s,site.product)
  const output=siteOutput(site)+(model?' · '+modelLabel(model):'')
  const selected=toolView?.hover===p.id||toolView?.chosen===p.id
  at(a,b,z,()=>{
    ctx.scale(1/scale,1/scale)
    ctx.textAlign='left'
    ctx.font='bold 13px Trebuchet MS,sans-serif'
    const title=ctx.measureText(name).width
    ctx.font='12px Trebuchet MS,sans-serif'
    const w=50+Math.min(204,Math.max(title,ctx.measureText(tr(output)).width))
    const left=-w/2
    rect(left,-40,w,40,selected?'#bbffed':p.owned?'#88eccb':'#fff1c8',ink,1.8,7)
    ctx.fillStyle='#23585b'
    ctx.fillText(tr(output),left+8,-7,w-50)
    ctx.fillStyle=ink
    ctx.font='bold 13px Trebuchet MS,sans-serif'
    ctx.fillText(name,left+8,-23,w-50)
    worksBadge(site,w/2-21,-20,33)
    hitBox('site:'+p.id,a,b,z,w/scale,40/scale,site.name,output).nameplate=true
  })
}

function plantGate(s,p,sky,enqueue) {
  gateHands(s,p,enqueue)
  const {rank,car,gift,grade,tier}=plantStatus(s,p)
  parkSportsCars(s,p.id,rank,sky,enqueue)
  const {a,b,vx,vy,exit,garden:[u,v]}=forecourt(p.id)
  const target='site:'+p.id
  const t=motionTime(s)
  if(inDistrictView(a,b,186)) {
    // Leave the short edge towards the road open and keep the sign outside the turning path.
    const w=vx?4.2:2.1,d=vx?2.1:4.2
    const left=a-w/2,back=b-d/2
    const edge=vy<0?exit:back
    tile(left-.12,edge,0,vx?exit-left+.12:w+.24,vx?d:vy<0?b+d/2-edge:exit-back,'#d7c6a9','#a79681',1.8)
    tile(left,back,.01,w,d,'#928c80','#fff3bd',3)
    const stopX=vx?left+.13:left,stopY=vy<0?back+d-.23:back+.13
    tile(stopX,stopY,.02,vx?.1:w,vx?d-.26:.1,'#edb131',null)
    const sx=vx?left+(p.id===3?.92:.31):a-vy*1.13
    const sy=vx?back+.2:vy>0&&rank>=3&&p.id!==2?back+.22:b+vy*1.28
    enqueue(sx+sy,()=>at(sx,sy,0,parkingSign))
    if(s.network.meeting?.from!==p.id||s.network.meeting.queued) {
      parkedDirector(s,car,sky,enqueue,a,b,vx,vy,target,siteFor(p).name)
    }
  }
  if(!gift||!inDistrictView(u,v,186)) return
  tile(u-1,v-1,0,2,2,'#dbc9a0','#866242',1.8)
  tile(u-.9,v-.9,.01,1.8,1.8,'#86a849','#fff3bd',2)
  enqueue(u+v,()=>monument(s,gift,u,v,tier,target,.61))
  for(const fx of [u-1,u]) {
    enqueue(fx+v+1.5,()=>{
      at(fx,v+.5,0,()=>fencePanel(1,grade))
      if(fx===u) pillar(fx+.68,v+.75,grade,p.open?sky.night:0)
      else if(rank>=4) at(fx+.5,v+1,.7,()=>glint(0,0,t+p.id))
    })
  }
}

// Paint the border with the yard, underneath the buildings and moving vehicles.
function worksPad(id,x,y,z,w,d,back=0) {
  tile(x,y,z,w,d,'#d7c8aa','#a59074',2)
  if((toolView?.key==='region'||toolView?.key==='fleet')&&toolView.hover===id) neonPlot(x,y-back,w,d+back)
}

function worksGround(x,y,id,season,enqueue,level=1,site=sites[id]) {
  const plan=worksPlan(site)
  const back=plan.d+(level-1)*plan.pitch
  worksPad(id,x-.3,y-.3,0,10.7,15.3-y,back)
  tile(x+4.3,y+8,.01,2,15-y-8,'#8a8b8c','#fff0bd',2)

  // A staggered tree line sits behind the roofs. Planting varies between neighbouring works.
  for(const [a,offset,size] of [[-.94,1,190],[1.3,-1.7,136],[5.3,-2.5,199],[9.2,-1.4,162],[11.45,-1.13,142]]) {
    const b=offset<0?offset-back:offset
    const w=size+Math.sin(id*a)*28
    if(!inDistrictView(x+a,y+b,w)) continue
    at(x+a,y+b,0,()=>oval(18,6,w*.34,w*.14,'#48382e36',null))
    enqueue(depthAt(x+a,y+b),()=>districtTree(x+a,y+b,w,season))
  }
}

// A building site uses the same footprint and loading road as the finished works.
function drawConstruction(s,project,x,y) {
  const {id,site,opening,progress}=project
  const stage=Math.floor(progress*4)
  const t=motionTime(s)
  at(x,y,0,()=>{
    const era=stage===3?shopEra(s):0
    cached('new-works-'+stage+'-'+era,-359,-180,818,703,()=>{
      shade(.1,0,9.95,8.1)
      for(let i=0;i<10;i++) for(let j=0;j<8;j++) {
        const poured=i+j<=stage*4+5
        tile(i,j,.01,1,1,poured?'#f3e7c7':'#d2ad78',poured?'#bea787':'#c7a171',1)
      }
      const h=[.33,1.12,2.13,2.7][stage]
      wall(0,0,8,-1,h,stage===3,era)
      wall(.2,0,9.8,1,h,stage===3,era)

      // Scaffold with diagonal braces and planks alongside the rear wall.
      for(let i=0;i<6;i++) {
        const u=.55+i*1.78
        block(u,.9,0,.085,.085,2.94,darkSteel)
        if(i===5) break
        const rise=i%2===0
        line([...iso(u,.95,rise?.02:2.7),...iso(u+1.78,.95,rise?2.7:.02)],ink,2.6)
      }
      for(const z of [.94,1.94]) block(.41,.37,z,9.28,.6,.08,wood)
      // Steel pipes on two sleepers at the welding station.
      shade(.75,2.63,2,1.08)
      shade(1.05,5.76,1.7,.86)
      shade(7.7,7.5,1.9,1.08)
      shade(7.14,2.13,1.52,1.34)
      for(const u of [.99,2.22]) block(u,2.62,.02,.22,1.15,.22,wood)
      for(let j=0;j<3;j++) for(let i=0;i<3-j;i++) {
        const v=2.78+(i+.5*j)*.35,z=.4+j*.31
        pipe([...iso(.79,v,z),...iso(2.62,v,z)],7.2)
        face(2.62,v,z,-1,()=>dot(0,0,6,'#29394a','#9da7a1',2))
      }
      for(let i=0;i<4;i++) {
        crate(1.05+i%2*.9,5.76,.02+Math.floor(i/2)*.79,.82)
        fence(.12+i,9.7,1,0)
        fence(6.32+i,9.7,1,0)
      }
      for(const u of [4,6.21]) {
        block(u,9.84,0,.17,.17,1.06,gold)
        for(let i=0;i<3;i++) block(u-.01,9.83,.12+i*.32,.19,.19,.12,darkSteel)
      }
    })
    person(7,2.97,3.04,t,-1,'repair',0,.52+.43*Math.cos(t*7),.53)
    if(Math.sin(t*2)>.12) hotRivets(2.58,3.16,1.02,t)
    latticeCrane(t,7.92,2.9,false,shopEra(s))
    const phase=t*.94
    person(5,5.43+2.32*Math.sin(phase),6.74,t,Math.cos(phase)>0?1:-1,'walk',t*6,0,0,0,false,'boxes')
    plankPile(7.7,7.5,0,4)
    for(const a of [1.32,3.86]) block(a,9.81,0,.1,.1,1.94,wood)
    face(1.09,9.98,2.02,1,()=>{
      rect(0,0,150,44,site.color,ink,2,2)
      ctx.textAlign='center'
      ctx.fillStyle='#fffbdf'
      ctx.font='bold 17px Trebuchet MS,sans-serif'
      ctx.fillText(tr(site.name),75,19,136)
      ctx.font='bold 14px Trebuchet MS,sans-serif'
      ctx.fillText(tr('Eröffnung · '+dateAt(opening)),75,36,136)
    })
  })
  hitBox((sites[id]?'construction:':'lot:')+id,x+5.25,y+4.4,-3.3,677,484,site.name+' · Im Bau',products[site.product].name+' · '+dateAt(opening))
}

function drawRegion(s,enqueue,sky) {
  // Shade the scene after the sprites and before the parcel names.
  const overlay=visibleLayer()
  const mode=building==='plot'?'district':building?null:overlay!=='Keine'?overlay:toolView?.key
  if(mode&&mode!=='overlays'&&!flowFrame) enqueue(200,()=>shadeMap(shade=>toolHighlights(shade,s,mode),'#0a1e358a'))
  for(let i=0;i<plots.length;i++) parcelOutline(s,i,enqueue)
  drawIndustrialLots(s,enqueue,sky)

  // Draw labels last so the card and the hover target always coincide.
  const labelAll=['region','fleet','land'].includes(toolView?.key)
  if(labelAll||focusIDs.size) for(const p of allPlants(s)) {
    if(labelAll||focusIDs.has('site:'+p.id)) enqueue(201,()=>siteLabel(s,p))
  }
  const project=upcomingWorks(s)
  if(project) {
    const [x,y]=worksOrigin(project.id)
    enqueueMachineHall(s,project.site,project.id,x,y,enqueue,null,project.progress)
    if(inDistrictView(x+5,y+4,550)) {
      worksGround(x,y,project.id,sky.season,enqueue,1,project.site)
      enqueue(x+y+13,()=>drawConstruction(s,project,x,y))
    }
  }
  for(const p of s.network.plants) {
    const [x,y]=worksOrigin(p.id)
    const site=siteFor(p)
    const light=p.open?sky.night:0
    enqueueMachineHall(s,site,p.id,x,y,enqueue,p,1,light)
    if(site.product!==undefined) {
      if(!inDistrictView(x+5,y+4,550)) continue
      if(p.id===9) {
        worksPad(p.id,x-.35,18,.005,5.75,5.98)
        tile(x+1.6,18,.01,2,1.2,'#8a8b8c','#fff0bd',2)
        if(inDistrictView(x+2.6,y+2,300)) enqueue(x+y+5,()=>drawShipyard(s,p,x,y,light))
      } else {
        worksGround(x,y,p.id,sky.season,enqueue,p.level,site)
        if(inDistrictView(x+5,y+4,430)) enqueue(x+y+worksPlan(site).front,()=>drawWorkshop(s,p,x,y,light))
      }
      plantGate(s,p,sky,enqueue)
      continue
    }
    if(!inDistrictView(x+5,y+6,580)) continue
    const [gateX,gateY]=sites[p.id].gate
    const plan=worksPlan(site)
    const frontage=y+plan.front
    worksPad(p.id,x-.3,y-.3,0,p.id===3?16.3-x:plan.w+.6,p.id===3?30.35-y:15.3-y)
    if(p.id!==3) tile(x+plan.w+.3,frontage-.3,0,gateX+5.3-x-plan.w-.3,15.3-frontage,'#d7c8aa','#a59074',2)
    if(p.id===3) tile(x+6,gateY-1,.01,16-x-6,2,'#8a8b8c','#fff0bd',2)
    else tile(gateX-1,frontage,.01,2,15-frontage,'#8a8b8c','#fff0bd',2)
    enqueue(x+y+4.8,()=>drawPlant(s,p,x,y,light))
    plantGate(s,p,sky,enqueue)
  }
  drawRivalEvents(s,enqueue,sky)
  routeTrail(s)
  for(const t of s.network.trips) {
    if(t.queued||t.roadRecovery) continue
    const pose=tripPose(t)
    if(!inDistrictView(pose.x,pose.y,sky.night?220:180)) continue
    if(sky.night) roadLight(pose.x,pose.y,pose.vx,pose.turn||pose.vy,sky.night,t.type?78:58)
    enqueue(depthAt(pose.x,pose.y),()=>freightCar(s,t,pose,sky.night))
  }
}

// The steel works has interconnected pressure vessels. Paint storage uses coloured tanks with individual valves.
function depotTank(i,paint,era) {
  const [color,shadow]=[['#e95635','#8b2530'],['#31a6c4','#145883'],['#ffbe29','#c37c18']][i]
  const metal=gradient(-18,0,18,0,'#425c72','#d8eee8','#8ca3a9','#35495e')
  const h=paint?59:36
  const body=paint?gradient(-18,0,18,0,shadow,color,color,shadow):metal
  oval(4,1,21,10,'#15294475',null)
  curvedBand(0,15,7,metal,18)
  curvedBand(-7,18,h-7,body)
  for(const y of [7,h-5]) curvedBand(-y,19,3,metal)
  if(paint) {
    curvedBand(-24,18,18,'#fff0c9')
    dot(0,-23,5,color,shadow,1)
  }
  line([-11,14-h,-11,paint?-35:-4],'#fffae495',2.4)
  oval(0,-h,18,10,metal)
  curvedBand(-h,18,6,body,8)
  oval(0,-h-6,8,4,metal)
  if(paint) {
    line([0,-h-6,0,-h-13],ink,3)
    oval(0,-h-13,6,3,era>=2?steel[0]:color)
  } else {
    dot(4,-11,6,'#fff7d3',ink,1)
    line([4,-11,7,-13],'#a14433',1.4)
  }
}

function worksAnnex(s,p,x,y) {
  const era=shopEra(s)
  if(p.id===1||p.id===2) {
    const paint=p.id===2
    if(!paint) pipe([...iso(x+.5,y+.6,2.84),...iso(x+.5,y+.6,4.21),...iso(x+2.6,y+.6,4.21),...iso(x+2.6,y+.6,2.84)],5)
    for(let i=0;i<3;i++) {
      const a=x+.52+i*.99,b=y+(paint?1.76:1.55)
      at(a,b,3.12,()=>depotTank(i,paint,era))
      if(!paint) pipe([...iso(a,y+.6,4.21),...iso(a,b,4.21),...iso(a,b,4.02)],3.4)
    }
  } else {
    roofFans(x+.73,y+1.51,3.62,era,p.open?motionTime(s):0)
    block(x+3.8,y+3.35,2.83,.06,.06,2.07,darkSteel)
    at(x+3.84,y+3.38,4.87,()=>{
      poly([0,0,47,-18,47,10+Math.sin(motionTime(s)*3)*6,0,26],'#fdb02a')
      poly([22,-4,12,10,21,9,16,19,32,1,23,3],ink)
    })
  }
}

// Show the selected vehicle's actual street segments, including its trip back.
function routeTrail(s) {
  if(!document.getElementById('win-fleet')) return
  const routes=s.network.routes.concat(s.network.trips)
  const hover=toolView?.key==='fleet'?toolView.hover:null

  // Preview the selected connection before the first vehicle is dispatched.
  if(hover==null&&fromSite!==toSite&&siteOwned(s,fromSite)&&siteOwned(s,toSite)&&
      !routes.some(r=>r.from===fromSite&&r.to===toSite)) {
    const points=itinerary(fromSite,toSite).flatMap(([x,y])=>iso(x,y,.04))
    line(points,'#187977',9)
    line(points,'#84ffe4',5)
  }
  for(const t of routes) {
    const points=itinerary(t.from,t.to).flatMap(([x,y])=>iso(x,y,.04))
    line(points,'#2833448a',9)
    ctx.save()
    ctx.setLineDash([12,10])
    ctx.lineDashOffset=-motionTime(s)*19
    line(points,'#ffe253',5)
    ctx.restore()
  }

  // Follow the road under the vehicles. Hovering a destination must never dispatch a truck.
  if(hover==null) return
  let pair
  if(typeof hover==='number') {
    const [x,y]=addresses[hover].gate
    neonPlot(x-1,y-1,2,2)
    if(!siteOwned(s,hover)) return
    const action=toolView.lit?.dataset.action?.split(':')[0]
    pair=fleetPair(action||'to',hover)
    if(!pair.every(id=>siteOwned(s,id))) return
  } else {
    const trip=s.network.trips[+hover.split(':')[1]]
    if(!trip) return
    pair=trip.returning?[trip.to,trip.from]:[trip.from,trip.to]
  }
  path(itinerary(...pair).flatMap(([x,y])=>iso(x,y,.04)))
  neonStroke()
}

// A cutaway lets visitors see the actual product, tooling and crew behind each offer.
function worksSign(site,level,era) {
  for(let i=0;i<level;i++) roofEquipment(i,true,1,era)
  block(3.64,-.02,2.81,.1,.1,.89,darkSteel)
  block(9.32,-.02,2.81,.1,.1,.89,darkSteel)
  face(3.35,.14,3.98,1,()=>{
    rect(0,0,306,45,site.color,ink,2.4,3)
    rect(4,4,298,37,null,'#ffe294',1.8,2)
    ctx.font='900 25px Trebuchet MS,sans-serif'
    ctx.fillStyle='#fffbdf'
    worksName(site,153,22,282,36)
  })
}

function worksShell(site,level,plan,era) {
  const timber=site.product<11
  const trim=timber?wood:darkSteel
  shade(.1,0,9.95,8.1)
  for(let i=0;i<10;i++) for(let j=0;j<8;j++) {
    tile(i,j,0,1,1,(i+j)%2?'#f7e8c9':'#f1dfbf','#b8a47f',.78)
  }
  // Scuffed floors and warm pools of light from the windows are baked into the workshop.
  const rand=randomStream(129+site.look)
  floor(0,0,0,()=>{
    for(let i=0;i<1360;i++) {
      const a=rand()*480,b=rand()*384
      line([a,b,a+1+rand()*4,b+rand()],i%2?'#7b54292b':'#ffffff8a',.6+rand())
    }
    for(let i=0;i<3;i++) {
      const a=58+i*122
      for(let j=0;j<3;j++) poly([a+j*25,33,a+j*25+22,33,a+j*25+69,124,a+j*25+47,124],'#fffad46b',null)
    }
    rect(0,0,480,48,gradient(0,0,0,48,'#553c3078','#67441f00'),null)
    rect(0,0,56,384,gradient(0,0,56,0,'#44301b70','#67441f00'),null)
  })
  shade(2.42,2.61,5.75,2.08)
  shade(.42,3,.6,1.91)
  shade(6.96,.6,2.25,1.18)
  wall(0,0,8,-1,2.7,true,era)
  if(!plan.joined) {
    wall(.2,0,9.8,1,2.7,true,era)
    for(const i of [1.4,4.4,7.4]) {
      block(i,.22,0,.15,.13,2.75,trim)
      pipe([...iso(i+.06,.31,2.72),...iso(i+.06,.81,2.72),...iso(i+.06,.81,2.52)],2)
      lamp(i+.06,.81,2.32,era)
    }
    block(0,-.08,2.74,10,.79,.11,trim)
    worksSign(site,level,era)
  }
  for(const j of [1.3,4.3,7.4]) block(.21,j,0,.13,.15,2.78,trim)
  const inset=plan.joined?0:.7
  block(-.08,inset,2.74,.79,8-inset,.11,trim)

  // The receiving and finishing bays are marked independently of the assembly lane.
  for(const [x,y,w,d] of [[.77,1.12,2.2,1.7],[.68,5.87,2.9,1.62],[6.76,5.22,2.9,2.3]]) {
    tile(x,y,.012,w,d,null,'#fffada',6)
    tile(x,y,.014,w,d,null,'#de9d19',2)
  }
  for(let i=0;i<38;i++) tile(i*.25,7.92,.025,.25,.13,i%2?ink:'#ffd139',null)
  for(const x of [3.8,6.63]) {
    for(let j=0;j<5;j++) tile(x,8.5+.43*j,.025,.09,.26,'#fff6db',null)
    block(x,8.04,0,.18,.18,.79,darkSteel)
    for(const z of [.12,.42,.71]) block(x-.01,8.03,z,.2,.2,.11,gold)
  }
  for(let i=0;i<3;i++) {
    block(.42,3+i*.65,0,.58,.63,1.59,steel)
    face(1,3.6+i*.65,1.54,-1,()=>{
      rect(2,1,24,69,site.color,ink,1)
      for(let j=0;j<3;j++) line([7,6+j*4,21,6+j*4],'#fae4b7',1)
      dot(7,33,1.5,'#ffec92')
    })
  }
  // Motor, guards, frame and a pair of steel support rails.
  for(const x of [2.78,5.12,7.5]) for(const y of [2.76,4.41]) block(x,y,0,.22,.21,.56,darkSteel)
  block(2.44,2.55,.34,5.78,2.17,.16,steel)
  tile(2.55,2.67,.51,5.57,1.93,'#5b635e')
  for(const y of [2.55,4.58]) block(2.46,y,.48,5.76,.14,.12,gold)
  if(plan.stations.length) return
  block(3.3,1.01,0,1.12,.93,1.15,green)
  block(3.21,.92,1.14,1.31,1.08,.1,steel)
  block(3.34,1,1.24,1.07,.2,1.42,green)
  block(3.58,1.2,1.97,.59,.63,.54,green)
  block(3.78,1.41,1.49,.18,.18,.51,darkSteel)
  face(3.19,1.96,1.02,1,()=>{
    rect(8,0,37,22,'#fff4d5',ink,1.6,2)
    for(const i of [0,1,2]) dot(16+i*10,10,3,['#dd5532','#ffcd38','#2bbc74'][i],ink,1)
  })
}

function plankPile(x,y,z,levels) {
  for(let i=0;i<levels;i++) {
    for(let j=0;j<4;j++) block(x,y+j*.27,z+i*.15,1.9,.25,.135,wood,ink,.88)
  }
}
// Bark and growth rings share the log's axis as the feed rollers advance.
function timberRoll(x,y,z) {
  const a=iso(x,y+.195,z+.195),b=iso(x+1.91,y+.195,z+.195)
  line([...a,...b],ink,21)
  const bark=gradient(a[0]+5,a[1]-9,a[0]-5,a[1]+9,'#f3bf73','#a65427','#552f21')
  line([...a,...b],bark,18.5)
  for(const [u,v,length] of [[2,-5,.93],[0,-1,.54],[-2,3,.86],[-3,6,.37]]) {
    line([a[0]+u,a[1]+v,a[0]+u+length*79,a[1]+v+length*45],'#612f1dc2',1.25)
  }
  face(x+1.93,y+.195,z+.19,-1,()=>{
    dot(0,0,10,'#ffd382','#784128',2)
    for(const r of [2,4,7]) dot(-1,.35,r,null,'#bb703d',1)
    line([3,-9,1,-5,2,-3],'#693117',1)
  })
}

function sawBlade(x,y,z,phase) {
  face(x,y,z,1,()=>{
    ctx.rotate(phase)
    const points=[]
    for(let i=0;i<48;i++) {
      const r=i%2?27:33
      points.push(Math.cos(i*Math.PI/24)*r,Math.sin(i*Math.PI/24)*r)
    }
    poly(points,'#bec9d0')
    dot(0,0,22,'#e1e9e9','#626e80',1.4)
    for(let i=0;i<6;i++) {
      ctx.rotate(Math.PI/3)
      dot(16,0,2.6,'#39495b',null)
    }
    dot(0,0,7,'#e1a233')
  })
}

function factoryChair(x,y,z,tall) {
  if(tall) return at(x+.46,y+.42,z,()=>{
    assemblyShadow(26,22)
    sprite('holzstuhl',0,0,75,.83)
  })
  for(const px of [0,.83]) for(const py of [0,.75]) {
    block(x+px,y+py,z,.1,.1,.93,wood,ink,1.05)
  }
  block(x-.065,y-.07,z+.88,1.04,1,.13,wood)
  block(x+.06,y+.02,z+1,.83,.83,.08,red)
}

// Cast a contact shadow on the same moving pallet as the vehicle.
function assemblyShadow(width,depth) {
  floor(0,0,0,()=>{
    oval(3,3,width,depth,'#271d2245',null)
    oval(0,0,width*.9,depth*.81,'#24182254',null)
  })
}
function worksMotorbike(s,x,y,z,t) {
  at(x,y,z,()=>{
    assemblyShadow(52,15)
    if(year(s)>=1990) transportSprite('bike')
    else sprite('motorrad',0,0,119,.75)
    if(t) glint(24,-28,t)
  })
}

function glint(u,v,t) {
  if(reducedDetail()) return
  const size=6*Math.max(0,Math.sin(t*1.78))**11
  if(size<.3) return
  local(u,v,()=>{
    ctx.rotate(.3)
    poly([-size,0,-1,-1,0,-size*1.4,1,-1,size,0,1,1,0,size*1.4,-1,1],'#fffbd9',null)
  })
}

function worksAutomobile(s,x,y,z,ready,t) {
  at(x,y,z,()=>{
    if(ready&&year(s)>=1960) return motor(factoryCarModel(s),0,0)
    assemblyShadow(75,32)
    if(!ready) {
      // A rolling chassis carries the axles, engine and radiator before the body is fitted.
      for(const u of [-.99,.9]) {
        wheel(u,-.54,.3,16,t)
        pipe([...iso(u,-.54,.3),...iso(u,.54,.3)],4)
      }
      for(const v of [-.43,.43]) pipe([...iso(-1.36,v,.34),...iso(1.37,v,.34)],4)
      for(const u of [-.72,.24,1.31]) pipe([...iso(u,-.44,.37),...iso(u,.44,.37)],2)
      at(.75,0,.4,()=>{ctx.scale(1.5,1.5);sampleEngine(t)})
      for(const u of [-.99,.9]) wheel(u,.6,.3,16,t)
      return
    }
    local(2,0,()=>sprite('werkswagen',0,0,182,.68))
    glint(31,-53,t)
    glint(72,3,t+1.1)
  })
}
function propellerPlane(x,y,z,t,complete) {
  at(x,y,z,()=>{
    assemblyShadow(88,40)
    sprite('sportflugzeug',0,0,239,.67)
    if(!complete) return

    // The spinner is mounted on the illustrated cowling. The blades turn in its normal plane.
    local(60,-16,()=>{
      ctx.transform(.866,-.5,0,1,0,0)
      ctx.rotate(t)
      for(let i=0;i<2;i++) {
        oval(0,19,3.8,20,'#25323c',ink,1)
        rect(-2.8,32,5.6,4,'#ffb835',null)
        ctx.rotate(Math.PI)
      }
      dot(0,0,6,gradient(-4,1,4,0,'#506478','#fdfbf4','#80909e'))
    })
  })
}

// The spare radial engine sits in a wheeled cradle. Its propeller spins in front of the cylinders.
function testEngine(t) {
  shade(7.42,5.87,1.72,1.04)
  for(const x of [7.6,8.94]) {
    for(const y of [6.04,6.83]) wheel(x,y,.14,6.5,0)
    pipe([...iso(x,6.03,.22),...iso(x,6.83,.22)],3)
  }
  for(const y of [6.04,6.83]) {
    limb([...iso(7.42,y,.23),...iso(9.11,y,.23)],red[1],5)
    limb([...iso(7.65,y,.25),...iso(7.97,y,.84),...iso(8.43,y,.84),...iso(8.81,y,.25)],green[1],5)
  }
  for(let i=0;i<5;i++) {
    face(7.75+i*.15,6.44,1.08,-1,()=>{
      dot(0,0,i===0?16:21,gradient(0,-18,0,24,'#fee078','#ce4828','#7d2819'))
    })
  }
  face(8.37,6.44,1.08,-1,()=>{
    dot(0,0,22,'#1b303a')
    for(let i=0;i<9;i++) {
      ctx.rotate(2*Math.PI/9)
      rect(-6,-27,12,17,gradient(-7,0,6,0,'#4d6771','#f8f6dd','#627c8d'),ink,1,3)
      for(let j=0;j<4;j++) line([-6,-23+j*3,6,-23+j*3],ink,1)
      dot(0,-25,2,'#d7a043',ink,1)
    }
    dot(0,0,14,gradient(-12,-12,9,10,'#e1e9d8','#7d939a','#354b59'))
    for(let j=0;j<8;j++) {
      ctx.rotate(Math.PI/4)
      dot(10,0,1.7,'#fffada',ink,.9)
    }
  })
  pipe([...iso(8.38,6.44,1.08),...iso(8.96,6.44,1.08)],4)
  face(8.97,6.44,1.08,-1,()=>{
    ctx.rotate(t*8)
    for(let i=0;i<3;i++) {
      oval(0,21,4,20,gradient(-4,0,4,0,'#614327','#ffcd70','#914322'),ink,1.2)
      line([-2,34,2,34],'#fffae5',3)
      ctx.rotate(Math.PI*2/3)
    }
    dot(0,0,7,gradient(-6,0,7,0,'#ffc386','#ed4f28','#942d23'))
  })
}

function hotRivets(x,y,z,t,dust=false) {
  at(x,y,z,()=>{
    const step=reducedDetail()?3:1
    for(let i=0;i<12;i+=step) {
      const age=(i/12+t*2)%1
      const u=Math.sin(i*3.71)*age*33,v=-age*(50+i*2)+age*age*79
      ctx.globalAlpha=1-age
      line([u,v,u+2,v+4],dust?'#dca143':i%2?'#ff8b21':'#fffcad',2.4)
    }
  })
}

// A test jig tilts the panels and populated boards toward the inspector.
function futureAssembly(id,x,y,z,t) {
  at(x,y,z,()=>{
    if(![40,49,53].includes(id)) {
      ctx.scale(2,2)
      goods(id,0,0,0,t)
      return
    }
    if(id===53) {
      local(0,0,()=>motor('electric',0,0))
      glint(26,-48,t)
      return
    }
    block(-.98,-.53,0,1.96,1.06,.12,darkSteel)
    for(const a of [-.74,.65]) block(a,-.42,.12,.1,.1,.69,steel)
    ctx.transform(dx/unit,.5,-.51,.85,0,0)
    rect(-51,-55,102,57,steel[2],ink,2.4,2)
    if(id===40) {
      rect(-49,-53,98,51,'#267457',ink,1)
      for(let i=0;i<8;i++) {
        const a=i*11-42
        line([a,-5,a,-14,a+5,-20,a+5,-42],'#a2cd85',1.8)
        rect(a-3,-8,6,6,gold[1],ink,.6)
        dot(a+5,-44,2.5,steel[0],ink,.8)
      }
      for(const a of [-32,6]) {
        for(let i=0;i<7;i++) rect(a+i*4,-38,2,22,steel[0],ink,.85)
        rect(a-2,-35,31,16,ink,'#595651',1,2)
        dot(a+2,-30,2,steel[0],null)
        line([a+9,-25,a+20,-25],steel[1],1)
      }
      dot(43,-11,3.5,Math.sin(t*5)>0?'#99ff6f':'#e7c238',ink)
    } else {
      rect(-49,-54,98,53,gradient(-45,0,30,-35,'#c7eafa','#628bb7','#e8faff'),ink,1)
      for(let a=-47;a<46;a+=16) for(let b=-52;b< -3;b+=12.5) {
        rect(a,b,14.3,11.1,'#234172',null,0,1.8)
        for(let r=1;r<11;r+=2) line([a+1,b+r,a+13,b+r],'#496ea3',.78)
        line([a+7,b,a+7,b+11],'#acc9e1',.8)
      }
      poly([-47,-52,-12,-52,-29,-3,-47,-3],'#d2ffff32',null)
      glint(42,-50,t)
    }
  })
}
function productOnBench(s,site,progress,t,busy,visible) {
  const x=4.22+progress*2.35
  const y=3.63,z=.585
  // The conveyors move only with the working line. Material, tool and moving clamp share a cycle.
  for(let i=0;i<18;i++) {
    const a=2.57+i*.302+(progress*12%1)*.302
    block(a,2.7,.51,.19,1.83,.055,steel,ink,.68)
  }
  if(!visible) return
  if(site.product===9) {
    timberRoll(x-1.6,y-.33,z)
    timberRoll(x-1.6,y+.09,z)
    if(progress>.29) plankPile(5.5,y-.56,z,2)
    sawBlade(5.16,y+.6,z+.23,t*9)
    if(busy) hotRivets(5.26,y+.5,z+.75,t,true)
  } else if(site.product===10) {
    plankPile(2.9,y-.43,z,1)
    factoryChair(x,y-.35,z,progress>.38)
    if(progress>.7) factoryChair(6.99,y-.35,z,true)
  } else if(site.product===11) {
    worksMotorbike(s,x,y,z,t*7)
    if(progress>.62) worksMotorbike(s,3.75,y,z,0)
  } else if(site.product===12) {
    worksAutomobile(s,x,y,z,progress>.22,t)
  } else if(site.product===13) propellerPlane(x,y,z,progress>.35?t*12:0,progress>.22)
  else futureAssembly(site.product,x,y,z,t)
  if(site.product>=11&&busy&&progress>.16&&progress<.45) hotRivets(x+.77,y+.48,z+.84,t)
}

function drawWorkshop(s,p,x,y,light) {
  const site=siteFor(p)
  const plan=worksPlan(site)
  if(!canSeeWorks(s,p)) return closedHall(s,p,x,y,plan.w,plan.front,true,light)
  const staged=stagedWorkshop(p)
  const progress=staged?p.shop?.assembly||0:p.work
  const visible=staged?progress>0:p.started
  const busy=p.open&&visible
  const t=p.open&&p.started?motionTime(s):0
  const color=['#9ce5df',site.color,'#264c4d']
  at(x,y,0,()=>{
    const level=activeHalls(s,p)
    const era=shopEra(s)
    const key=['workshop',p.id,site.product,productEdition(site.product),p.founder||0,level,era].join('-')
    cached(key,-352,-176,810,678,()=>worksShell(site,level,plan,era),1.25)
    if(light&&!plan.joined) bayLights(plan.w,0,true,era,light)
    if(!plan.joined) groupNameplate(s,p)
    if(p.buildUntil>s.time&&!plan.joined) roofCrew(s,p,true)
    if(plan.stations.length!==2) sprite('werkbank',7.9,1.12,147,.73)
    const feed=p.stock[site.material]
    if(site.product===9) {
      for(let i=0;i<Math.min(8,feed);i++) timberRoll(.98,1.18+(i%3)*.51,.02+Math.floor(i/3)*.44)
    } else if(site.product===10) {
      plankPile(.92,1.37,0,Math.min(6,feed))
    } else {
      for(let i=0;i<Math.min(6,feed);i++) crate(.82+i%2*.9,1.28,Math.floor(i/2)*.78,.82)
    }
    const stroke=(1+Math.sin(t*5))/2
    if(!plan.stations.length) {
      block(3.73,1.43,1.29+stroke*.28,.23,.25,.49,darkSteel)
      worksHand(s,p,30,3.8,2.33,t,-1,busy?'work':'idle',0,stroke)
    } else if(!plan.rows) {
      for(const tool of plan.stations) worksTool(s,p,tool,tool.x,tool.y)
    } else {
      worksHand(s,p,30,6.91,1.83,t,-1,busy?'work':'notes',0,stroke)
    }

    // Trolley on the overhead rail brings a fixture to the moving workpiece.
    const hook=4.3+2.35*progress
    cached('gantry',30,-24,277,311,()=>{
      for(const a of [3.64,8.43]) block(a,2.22,0,.18,.18,2.94,darkSteel)
      block(3.44,2.15,2.86,5.55,.34,.2,gold)
      for(let i=0;i<12;i++) block(3.49+i*.46,2.49,2.88,.18,.025,.16,darkSteel,ink,.6)
    })
    block(hook-.15,2.075,2.79,.49,.5,.38,color)
    const drop=site.product===13?2.45:1.75+stroke*.59
    line([...iso(hook,2.48,2.79),...iso(hook,2.48,drop)],ink,2.7)
    block(hook-.11,2.36,drop-.12,.29,.26,.23,gold)
    productOnBench(s,site,progress,t,busy,visible)
    // Dial, status light and the near operator stand in front of the conveyor.
    block(2.49,4.76,.02,.66,.55,1.18,color)
    block(2.42,4.71,1.15,.8,.67,.24,steel)
    at(2.83,5.39,1.16,()=>{
      dot(0,-6,9,'#fff8df')
      line([0,-6,stroke*10-5,-11],ink,2)
      for(let i=0;i<3;i++) dot(i*7-7,13,2.7,i===0&&busy?'#91fb56':i===1&&!busy?'#f54627':'#ad9448',ink,1)
    })
    worksHand(s,p,31,3.36,5.08,t,-1,busy?'work':'idle',0,1-stroke)
    worksHand(s,p,32,7.88,4.94,t,-1,busy?'repair':'idle',0,stroke)
    // A display sample stays out even when the last unit has just been picked up.
    if(site.product===9) plankPile(7.23,5.85,0,1+Math.min(6,p.finished))
    if(site.product===10) {
      factoryChair(7.1,5.68,0,true)
      factoryChair(8.43,5.68,0,true)
    }
    if(site.product===11) worksMotorbike(s,8.24,6.61,0,0)
    if(site.product===12) worksAutomobile(s,8.21,6.46,0,true,t+.86)
    if(site.product===13) testEngine(t)
    if(site.product<9||site.product>14) futureAssembly(site.product,8.35,6.45,0,t+.75)
    if(site.product===9) timberBench(t)
    else for(let j=0;j<3;j++) crate(.93+.77*j,6.18,0,.73)
    const a=Math.sin(t*.73+p.id)
    if(receivingDirector(s,p.id)) person(5,3.45,6.65,t,1,'notes')
    else {
      worksHand(s,p,33,5+a*1.35,6.65,t,Math.cos(t*.73+p.id)>0?1:-1,busy?'walk':'idle',t*6,0,busy?'boxes':null)
      worksHand(s,p,34,5.87,8.08,t,1,busy?'notes':'idle')
    }
  })
  if(ctx.canvas!==world) return
  hitBox('site:'+p.id,x+5.25,y+4.4,-3.3,677,484,site.name,publicOffer(p,site))
  if(!plan.rows) worksHits(s,p,plan,x,y)
}

function timberBench(t) {
  plankPile(.94,6.05,0,4)
  block(1.13,6.25,.62,1.43,.2,.29,green)
  wheel(1.81,6.54,1.12,18,t*4.5)
}

// The quay keeps its apron on the road side. Nothing projects onto the water south of row 24.
function drawShipyard(s,p,x,y,light) {
  const site=siteFor(p)
  const running=p.open&&p.started
  const t=running?motionTime(s):0
  at(x,y,0,()=>{
    const level=activeHalls(s,p)
    const era=shopEra(s)
    cached('yard-office-'+level+'-'+era,-193,-214,436,467,()=>{
      worksBuilding(site,level,era)
      face(1.48,3.82,1.91,1,()=>{
        rect(0,0,33,40,site.color,ink,1.7,3)
        dot(17,9,4,null,'#fff8dd',2.6)
        line([16,13,16,34,8,29,5,21],'#fff8dd',2.6)
        line([16,33,24,29,28,21],'#fff8dd',2.6)
        line([8,15,25,15],'#fff8dd',2.6)
      })
    })
    if(light) worksLights(x,y,5,3.8,era,light,p.id,true)
    groupNameplate(s,p,true)
    if(p.buildUntil>s.time) roofCrew(s,p,false)
    for(let i=0;i<3;i++) block(.22,4.01,.12*i,1.48,.61,.12,steel)
    if(!canSeeWorks(s,p)) return
    worksHand(s,p,35,1.95,4.21,t,-1,running?'repair':'idle',0,.5+.48*Math.cos(t*7))
    if(running&&Math.sin(t*4)>0) hotRivets(1.63,4.38,.46,t)
    worksHand(s,p,36,3.47+.79*Math.sin(t*.7),4.21,t,Math.cos(t*.7)>0?1:-1,running?'walk':'idle',t*6)
    for(const a of [.28,4.12]) {
      block(a,3.87,0,.19,.19,.66,darkSteel)
      block(a-.05,3.82,.65,.29,.29,.14,gold)
    }
  })
  if(ctx.canvas===world) hitBox('site:'+p.id,x+2.6,y+2,-1.7,332,305,site.name,publicOffer(p,site))
}

// From the public road, keep a clear path between the halls and around to the loading bay.
function drawIndustrialLots(s,enqueue,sky) {
  for(const lot of activeLots(s)) {
    const [x,y]=worksOrigin(lot.id)
    const title=s.network.land?.[lot.id],plan=title?.plan,p=plantAt(s,lot.id)
    const site=p?siteFor(p):plan?plannedBranch(s,lot.id,plan):null
    const progress=plan?buildingProgress(s,plan):1
    const light=p?.open?sky.night:0
    if(site) enqueueMachineHall(s,site,lot.id,x,y,enqueue,p,progress,light)
    if(!inDistrictView(x+5,y+4,550)) continue
    if(lot.north&&site) worksGround(x,y,lot.id,sky.season,enqueue,p?.level,site)
    else for(const [a,b,size] of [[-.72,2,141],[.35,-1.2,112],[8.6,-1.25,172],[10.23,-1.4,127]]) {
      at(x+a,y+b,0,()=>oval(18,6,size*.34,size*.14,'#48382e36',null))
      enqueue(x+y+a+b,()=>districtTree(x+a,y+b,size,sky.season))
    }

    // Dirt and a loading lane replace the meadow as soon as the first crew arrives.
    const yard=title&&!siteOwned(s,title.owner)
    if(lot.north&&yard&&!site) {
      worksPad(lot.id,x-.3,y-.3,0,10.7,15.3-y)
      tile(x+4.3,y+8,.01,2,15-y-8,'#8a8b8c','#fff0bd',2)
    } else if(!lot.north&&(site||yard)) {
      tile(x-.3,y-.3,0,10.7,10.7,'#d7c8aa','#a59074',2)
      const [[a,b],[,v],[u]]=driveway(lot.id)
      tile(u-1,18,.01,2,v-18+1,'#85858a','#fff0bd',2)
      tile(a-1,v-1,.01,u-a+2,2,'#85858a','#fff0bd',2)
      tile(a-1,b,.01,2,v-b,'#85858a',null)
      for(let j=19;j<v;j+=2) tile(u-.05,j,.02,.1,1,'#ffecb6',null)
      for(let i=a+1;i<u;i+=2) tile(i,v,.02,1,.1,'#ffecb6',null)
    }
    const depth=x+y+13
    if(p) {
      enqueue(x+y+worksPlan(site).front,()=>drawWorkshop(s,p,x,y,light))
      plantGate(s,p,sky,enqueue)
    } else if(plan) {
      enqueue(depth,()=>drawConstruction(s,{...plan,site,id:lot.id,progress},x,y))
    } else {
      ctx.save()
      ctx.setLineDash([17,9])
      tile(x,y,.01,10,10,title?'#42d39b33':'#ffe38b40',title?'#256d65':'#fff6d5',4)
      ctx.restore()

      // Sort boundary posts and fence panels individually against trees and passing animals.
      for(const u of [x,x+10]) for(const v of [y,y+10]) enqueue(u+v,()=>{
        block(u,v,0,.12,.12,.75,wood)
        block(u,v,.58,.12,.12,.18,red)
      })
      for(const u of [0,1,2,7,8,9]) enqueue(x+y+u+10,()=>at(x+u,y+9.5,0,()=>fencePanel(1,0)))
      enqueue(depth,()=>drawLotSign(s,lot,x,y,yard))
    }
    if(toolView?.hover===lot.id||toolView?.chosen===lot.id) neonPlot(x,y,10,10)
  }
}

function drawLotSign(s,lot,x,y,yard) {
  const [label,price,byAuction]=lotSummary(s,lot)
  const t=motionTime(s)
  const bidding=lot.id===s.network.auction?.id
  const color=bidding?'#b84529':yard?'#635446':'#19675c'
  at(x,y,0,()=>{
    if(yard) {
      for(let i=0;i<4;i++) {
        plankPile(1.74,1.35+1.12*i,0,5)
        for(let j=0;j<3;j++) crate(6.6+j,1+i,0,.98)
      }
      person(7,4.7+Math.sin(t)*1.13,3.8,t,Math.cos(t)>0?1:-1,'walk',t*6,0,0,0,false,'boxes')
    }
    for(const [u,v,w] of [[1,6,78],[7.6,6.6,65],[8.6,6.7,89],[.67,9.1,54],[9.2,10.5,53]]) sprite('busch',u,v,w,.93)
    at(5,5.9,0,()=>{
      oval(5,7,82,17,'#53452d55',null)
      const size=Math.max(1,Math.min(1.75,.71/camera.scale))
      ctx.scale(size,size)
      for(const u of [-63,54]) {
        rect(u,-112,10,116,gradient(u,0,u+10,0,'#ffe9a6','#a55f32'),ink,2)
        line([u+4,-28,u+4,-5],'#954525',1)
      }
      const wave=Math.sin(t*3+lot.id)*4
      line([-58,-112,-58,-149],ink,3)
      poly([-57,-148,-35,-145+wave,-16,-145-wave,-26,-136-wave,-16,-128-wave,-35,-128+wave,-57,-131],'#e94d28',ink,1.6)
      dot(-58,-151,3.5,'#ffb91e')
      rect(-97,-106,194,81,'#946a37',ink,2.4,6)
      rect(-97,-109,194,81,'#fff0c2',ink,2.4,6)
      rect(-93,-105,186,30,color,null,0,4)
      for(const u of [-87,87]) for(const v of [-91,-40]) dot(u,v,2.4,'#e3ce9e',ink,1)
      ctx.textAlign='center'
      ctx.fillStyle='#fffbda'
      ctx.font='bold 21px Trebuchet MS,sans-serif'
      ctx.fillText(lot.town,0,-82,159)
      ctx.fillStyle=ink
      ctx.font='bold 16px Trebuchet MS,sans-serif'
      ctx.fillText(tr(label),0,-56,173)
      ctx.font='bold 24px Trebuchet MS,sans-serif'
      ctx.fillText(tr(mark(price)),0,-33,150)
    })
  })

  // Outside the two registers only contested lots advertise on the ordinary map.
  if(byAuction||['land','region'].includes(toolView?.key)) hitBox('lot:'+lot.id,x+5,y+5,-3.3,620,427,lot.town,label+' · '+mark(price))
}
