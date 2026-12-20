'use strict'

// Branch trucks use the lane behind the main assembly hall before returning to the road.
const branchBayStart=12.85
const worksPlans=new WeakMap()
function worksPlan(site) {
  if(worksPlans.has(site)) return worksPlans.get(site)
  const product=site.product
  const supplier=product===undefined?supplyShops[site.material]:null
  const stages=supplier?supplier.tools.map((type,i)=>({type,input:i-1,count:1})):worksRecipes[product].stages
  const quay=site.slot===9,branch=site.id>=100&&!site.north
  const columns=quay?4:3
  const rows=supplier||stages.length>2?Math.ceil(stages.length/columns):0
  const pitch=supplier?.pitch??(quay||products[product].sector==='air'?5:4)
  const w=supplier?.w??(quay?13:10),d=rows*pitch
  const x=quay?-21.8:0,y=supplier?3.92:quay?-.75:branch&&rows?branchBayStart:-d
  const stations=stages.map(({type,input,count},i)=>{
    const row=Math.floor(i/columns)
    const slots=Math.min(columns,stages.length-row*columns)
    const u=rows?x+(i%columns+.5)*w/slots-1:3.18+i*3.86
    const v=rows?y+row*pitch+(pitch===5?1.52:1.04):.93
    const [name,,,item]=departments[type]
    return {...footprint(type,u,v,0),name,item,index:i,input,count}
  })

  // Keep both gate staff on the pavement beside the shutter, clear of the car park.
  // The motor plant has a narrow passage on the right, the shipyard a separate quay.
  const front=supplier?y+d:quay?3.8:8
  const door=site.slot===1?6.85:Math.round(w/2)
  const contacts=quay?[[2.16,.48],[3.28,.48]]:site.slot===3?[[door+1.9,1.77],[door+1.9,.67]]:
    [[door-2.2,.83],[door-1.22,.66]]
  const plan={x,y,w,d,rows,pitch,stations,joined:rows>0&&!quay&&!supplier&&!branch,quay,front,door,contacts}
  worksPlans.set(site,plan)
  return plan
}

function worksSize(site,halls=1) {
  const {w,d,quay,pitch}=worksPlan(site)
  const depth=d+(site.product===undefined||quay?0:8)
  if(quay) return w*halls+' × '+d+' Felder'
  if(halls>1&&extraBay(site,1)[2]!==w) return w+' × '+d+' + '+extraBay(site,1)[2]+' × '+(halls-1)*pitch+' Felder'
  return w+' × '+(depth+(halls-1)*pitch)+' Felder'
}

function worksStatus(s,p,station) {
  const tool=p.shop?.tools[station.index]
  if(p.equipment?.[station.index]?.fitting) return 'Umbau'
  if(tool?.paused) return 'Ausgeschaltet'
  if(!p.open||!p.owned&&!independentOutput(s,p)) return 'Ruht'
  if(siteFor(p).product===undefined) {
    if(p.director&&directorPlan(s,p,siteFor(p)).hold) return 'Ruht'
    return p.owned&&depotSpace(s,p.id)<=0?'Ziellager voll':'Läuft'
  }
  if(!stagedWorkshop(p)) return p.started?'Läuft':'Bereit'
  if(tool?.progress===1) return 'Fertig'
  if(!p.started) return !p.stock[siteFor(p).material]&&(!p.owned||!p.sourceLocal)?'Material fehlt':'Bereit'
  if(station.input>=0&&p.shop?.tools[station.input].progress!==1) return 'Wartet auf Material'
  return 'Läuft'
}

// A real tool can be found from either its floor number or its entry on the factory card.
function focusWorksTool(p,i) {
  const station=worksPlan(siteFor(p)).stations[i]
  if(!station) return
  const [x,y]=worksOrigin(p.id)
  const [u,v]=iso(x+station.x+1,y+station.y+.5,1.05)
  focusLocation($('#win-plant'),u,v,1.78)
}

// Include the forecourt, supplier bays and the farthest wall, leaving room beside the works card.
function worksBounds(id,site) {
  const plan=worksPlan(site)
  const [x,y]=worksOrigin(id)
  const corners=[]
  function area(a,b,w,d) {
    for(const i of [a,a+w]) for(const j of [b,b+d]) corners.push(iso(x+i,y+j))
  }
  if(site.product===undefined) area(0,0,id===3?10:11,12.5)
  else area(0,0,10,plan.quay?6:13)
  if(plan.d) area(plan.x,plan.y,plan.w,plan.d)
  const plant=plantAt(state,id)
  for(let i=1;i<plant?.level;i++) area(...extraBay(site,i))
  const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1])
  const left=Math.min(...xs)-35,right=Math.max(...xs)+35
  const top=Math.min(...ys)-185,bottom=Math.max(...ys)+30
  return {u:(left+right)/2,v:(top+bottom)/2,w:right-left,h:bottom-top}
}
function frameWorks(id,site,win) {
  const {u,v,w,h}=worksBounds(id,site)
  if(win) return focusLocation(win,u,v,1.3,w,h)
  const space=camera.width-(camera.width>760?505:60)
  const scale=Math.min(space/w,(camera.height-40)/h)
  const zoom=Math.max(.32,Math.min(1.3,scale/baseScale()))
  focusMap(u,v,zoom,false)
  camera.u-=(camera.width-space)/2/(baseScale()*zoom)
}

function inspectedStation(p) {
  if(siteTool<0||siteIndex!==p.id||panels.lastElementChild?.id!=='win-plant') return
  return worksPlan(siteFor(p)).stations[siteTool]
}

// The shared cabinet renderer normally shows stock from headquarters. Here the stock sits on separate pallets.
const remoteFloor={network:{parts:{}}}
function worksTool(s,p,station,x,y) {
  const {index,w,d}=station
  const status=worksStatus(s,p,station),busy=status==='Läuft'
  const t=busy?motionTime(s):0
  const phase=(index*.327+p.id*.051+t*(.37+(index%3)*.06))%1
  const selected=inspectedStation(p),hot=station===selected
  const role=hot?'selected':selected?.input===index?'input':selected?.index===station.input?'output':null
  shade(x,y,w,d)
  if(role) tile(x-.1,y-.1,.03,w+.2,d+.2,flowColors[role]+'73',flowColors[role],4)
  const tool=p.shop?.tools[index]
  const age=p.builtMonth??(p.id<=foundingWorks?0:Math.max(0,releaseMonth(openingYear(siteFor(p)))))
  const hardware=p.equipment?.[index]
  departmentSprite(remoteFloor,{...station,...hardware,x,y,age,status,progress:busy?phase:tool?.progress||0,health:100,
    stopped:!p.open||tool?.paused})

  // Operators at the assembly belt stand beside the gantry posts, clear of the vertical beams.
  const arm=.5+.46*Math.cos(phase*Math.PI*4)
  const bay=worksPlan(siteFor(p)).rows
  if(hardware?.fitting) craftsperson(reducedPayments.matches?0:retrofitProgress(hardware)*hardware.fitting.duration,x+.55,y+d+.4,0,-1,true)
  else worksHand(s,p,index,x+(bay ? .65 : .12),y+d+.42,t,bay?-1:1,busy?'work':'idle',0,arm)

  // A downstream hold leaves real parts on the delivery pallet beside their producer.
  if(tool?.stock&&bay) {
    const u=x+1.98,v=y+d+.32
    for(let i=0;i<3;i++) block(u-.41,v-.38+i*.29,0,.82,.22,.11,wood,ink,1)
    at(u,v,.12,()=>partBundle(station.type,tool.stock))
  }

  // Enamel number on the control cabinet, with the corresponding number in the works card.
  at(x+1.62,y+d+.01,.55,()=>{
    rect(-10,-8,20,15,hot?'#ffda51':tool?.paused?'#ff8768':busy?'#91edbb':'#ffefbf',ink,1.6,3)
    ctx.fillStyle=ink
    ctx.textAlign='center'
    ctx.font='bold 11px Trebuchet MS,sans-serif'
    ctx.fillText(String(index+1).padStart(2,'0'),0,4)
  })
}

function worksHits(s,p,plan,x,y) {
  for(const station of plan.stations) {
    const {index,name,item}=station
    const u=x+station.x+1,v=y+station.y+station.d/2
    const hit=hitBox('site:'+p.id+':'+index,u,v,-.37,111,118,
      name+' · '+item,siteFor(p).name+' · '+worksStatus(s,p,station))
    if(p.owned) {
      const o=branchTool(p,index,station.type)
      const badge=retrofitBadge(s,o,hit,focusIDs.has(hit.id)||visibleLayer()==='Wartung')
      if(badge) addMarker('upgrade',u,v,1.9,44,.1,{...hit,retrofit:badge.status},()=>drawRetrofitBadge(badge))
    }
  }

  // Match the material-flow view in the main plant. Only direct production links light up.
  const selected=inspectedStation(p)
  if(!selected||!stagedWorkshop(p)) return
  const port=tool=>iso(x+tool.x+1.6,y+tool.y+tool.d+.1,.42)
  function connect(from,to,role) {
    const stopped=!p.open||p.shop?.tools[from.index].paused||to&&p.shop?.tools[to.index].paused
    const end=to?port(to):plan.quay?iso(x+1.05,y+4.08,.42):iso(x+5.22,y+3.6,.59)
    flowArrow([port(from),end],flowColors[stopped?'blocked':role],motionTime(s),stopped||!p.started)
  }
  if(selected.input>=0) connect(plan.stations[selected.input],selected,'input')
  for(const tool of plan.stations) if(tool.input===selected.index) connect(selected,tool,'output')
  if(partLists[siteFor(p).product].includes(selected.type)) connect(selected,null,'output')
}

// A modular four or five tile deep bay keeps the cache budget independent of the number of rows.
function machineBay(w,d,first,buildingStage,era) {
  const building=buildingStage>=0
  const random=randomStream(w*51+d)
  for(let i=0;i<w;i++) for(let j=0;j<d;j++) {
    const bare=buildingStage===0&&i+j>5
    tile(i,j,0,1,1,bare?'#d7ad72':(i+j)%2?'#f0dfc0':'#f9ebce','#bca884',.8)
  }
  floor(0,0,.01,()=>{
    for(let i=0;i<w*d*12;i++) {
      const a=random()*w*unit,b=random()*d*unit
      line([a,b,a+1+random()*5,b+random()],i%2?'#74442136':'#fff9cfac',1)
    }
    const lane=(d-.88)*unit
    rect(17,lane-13,w*unit-17,30,'#485c5840',null)
    for(const y of [lane-14,lane+17]) line([19,y,w*unit,y],'#fff9de',3)
    for(let i=34;i<w*unit-20;i+=50) {
      line([i,lane-6,i+10,lane+1,i,lane+8],'#f6c43b',4)
    }
    for(let i=0;i<w;i+=2) {
      const a=i*unit+17
      for(let j=0;j<3;j++) poly([a+j*23,18,a+j*23+19,18,a+j*23+58,89,a+j*23+39,89],'#ffffbf60',null)
    }
  })
  const height=building?[.25,1.02,2.1,2.7][buildingStage]:2.7
  const enclosed=height===2.7
  wall(0,0,d,-1,height,enclosed,enclosed?era:0)
  if(first) wall(.2,0,w-.2,1,height,enclosed,enclosed?era:0)
  if(!enclosed) return
  block(-.08,0,2.74,.79,d,.11,darkSteel)
  if(first) block(0,-.08,2.74,w,.79,.11,darkSteel)
  for(const j of [.45,d-.28]) block(.23,j,0,.14,.12,2.75,darkSteel)
  pipe([...iso(.46,.22,2.03),...iso(.46,d-.17,2.03)],3.3)
  lamp(.82,d-1.08,2.28,era)
  if(first) for(let u=1.38;u<w;u+=3) {
    block(u,.22,0,.13,.14,2.75,darkSteel)
    pipe([...iso(u,.31,2.72),...iso(u,.81,2.72),...iso(u,.81,2.52)],2)
    lamp(u,.81,2.32,era)
  }
}

// Light the installed shades before adding machinery and people in front of them.
function bayLights(w,d,first,era,light) {
  if(d) warmLight(.82,d-1.08,2.28,85,light,era>=2)
  if(first) for(let u=d?1.38:1.46;u<w;u+=3) warmLight(u,.81,2.32,88,light,era>=2)
}

function bayFloor(s,x,y,w,d,first,stage,light=0) {
  const era=shopEra(s)
  at(x,y,0,()=>{
    const key=['machine-bay',w,d,first,stage,era].join('-')
    cached(key,-d*dx-24,-152,(w+d)*dx+50,(w+d)*dy+184,()=>machineBay(w,d,first,stage,era),1.25)
    if(light&&stage<0) bayLights(w,d,first,era,light)
  })
}

// Grow away from the public road. The shipyard follows the bank, southern sites leave their driveways free.
function extraBay(site,i) {
  const {x,y,w,d,pitch,quay}=worksPlan(site)
  if(quay) return [x-i*w,y,w,pitch]
  if(site.slot===1) return [x,-i*pitch,w,pitch]
  if(site.slot===2) return [7.85,y-i*pitch,5,pitch]
  if(site.slot===3) return [x,12.4+(i-1)*pitch,w,pitch]
  if(site.id>=100&&!site.north) return [x,branchBayStart+d+(i-1)*pitch,w,pitch]
  return [x,y-i*pitch,w,pitch]
}

function worksBusy(s,p,site) {
  if(site.product!==undefined) return p.open&&p.started
  return worksStatus(s,p,worksPlan(site).stations[0])==='Läuft'
}

// Sawtooth roofs have a shallow metal slope and a steep glazed face towards the street.
function sawRoof(w,d,era) {
  const count=Math.round(d/2.5),pitch=d/count
  for(let i=0;i<count;i++) {
    const back=i*pitch,front=back+pitch,ridge=front-.46
    const base=x=>iso(x,back,2.88),top=x=>iso(x,ridge,3.55),lip=x=>iso(x,front,2.88)
    poly([...base(w),...top(w),...lip(w)],era?'#67838b':'#955039')
    poly([...base(0),...base(w),...top(w),...top(0)],era===3?'#335780':'#83969f')
    for(let j=0;j<w*3;j++) {
      const a=j/3
      line([...base(a),...top(a)],'#31475f',1.8)
      line([...base(a+.04),...top(a+.04)],era===3?'#7db8d8':'#c3d2cb',1.3)
    }
    if(era===3) for(let j=1;j<4;j++) {
      const y=back+(ridge-back)*j/4,z=2.88+.67*j/4
      line([...iso(0,y,z),...iso(w,y,z)],'#88cbef',1.4)
    }
    for(let j=0;j<w*2;j++) {
      const a=j/2
      poly([...top(a),...top(a+.5),...lip(a+.5),...lip(a)],j%3?'#8ed1da':'#b8e4de','#213a49',2)
      line([...top(a+.3),...lip(a+.09)],'#fff9cd91',3)
    }
    pipe([...top(0),...top(w)],2.3)
    pipe([...lip(0),...lip(w)],3)
  }
}

// Reuse the masonry and glazing of the home factory. Cache identical bays across companies.
function closedBay(w,d,era) {
  shade(0,0,w,d)
  face(0,d,2.8,1,()=>wallTexture(w*unit,2.8*unit,true,era))
  face(w,d,2.8,-1,()=>{
    wallTexture(d*unit,2.8*unit,true,era)
    rect(0,0,d*unit,2.8*unit,'#18314d38',ink,2)
  })
  for(const [x,y] of [[0,d],[w,d],[w,0]]) {
    pipe([...iso(x,y,2.86),...iso(x,y,.23),...iso(x+.1,y,.08)],3.3)
    for(const z of [.48,2.3]) block(x-.08,y-.08,z,.16,.16,.075,darkSteel)
  }
  block(-.06,-.06,2.76,w+.12,d+.12,.12,darkSteel)
  sawRoof(w,d,era)
}

// The same timber gates and later sectional doors fit both the depot and the larger production halls.
function loadingDoor(tint,era,w,h) {
  ctx.save()
  ctx.scale(w/96,h/108)
  rect(0,0,96,108,gradient(0,0,0,108,ink,tint,tint,ink),ink,2)
  if(!era) {
    for(let i=1;i<12;i++) {
      line([i*8,2,i*8,106],'#11273eac',1.7)
      line([i*8+1,3,i*8+1,106],'#fff4d133',1)
    }
    for(const dir of [-1,1]) {
      const x=48+dir*44
      const brace=[x,102,48+dir*4,51]
      line(brace,ink,8)
      line(brace,tint,5)
      for(const y of [10,49,102]) {
        rect(dir<0?2:50,y-3,44,6,tint,ink,1.3)
        dot(x,y,1.8,'#ffc075',ink,.8)
      }
      rect(dir<0?8:54,18,34,22,'#acdce3',ink,2.4)
      for(const j of [16,27]) line([x-dir*j,18,x-dir*j,40],ink,2)
      rect(46+dir*6,57,4,12,gold[1],ink,1.3,1.5)
    }
    line([48,1,48,108],ink,2.8)
  } else {
    const pitch=era*7
    for(let j=2;j<105;j+=pitch) {
      line([1,j,95,j],'#121f38ab',1.8)
      line([1,j+2,95,j+2],'#fff4d150',1)
    }
    const panes=5-era,span=88/panes
    for(let j=0;j<panes;j++) {
      const x=7+span*j
      rect(x,46,span-6,9,gradient(0,46,0,55,'#789fad','#e0fff3'),ink,2,2)
      line([x+4,53,x+10,48],'#ffffe8',1.6)
    }
    rect(0,102,96,6,'#35424a',ink,1)
    if(era===3) for(let j=0;j<8;j++) rect(j*12+1,98,6,3,gold[1],null)
  }
  ctx.restore()
}

// Street-facing enamel and door colours distinguish neighbours with the same footprint.
function shutter(site,d,era) {
  const center=worksPlan(site).door
  const [u,v]=iso(center,d)
  cached('shutter-'+era+'-'+site.color,u-98,v-196,196,242,()=>shutterFrame(center,d,site.color,era),1.75)

  // Keep the translated lettering and current product independent of the building cache.
  face(center-1.11,d,2.37,1,()=>{
    ctx.font='900 19px Trebuchet MS,sans-serif'
    ctx.fillStyle='#fffbdf'
    worksName(site,53,-8,185,24)
  })
}

function shutterFrame(center,d,color,era) {
  face(center-1.11,d,2.37,1,()=>{
    rect(0,0,107,114,'#ffecba',ink,2)
    local(5,6,()=>loadingDoor(color,era,97,108))
    if(era>=2) {
      rect(106,45,11,26,darkSteel[1],ink,1.5,2)
      for(let j=0;j<2;j++) dot(111.5,52+12*j,3.8,j?'#49726c':'#ff5938',ink,1)
    }
    rect(-48,-24,203,32,color,ink,2.5,4)
    rect(-45,-21,197,26,null,'#ffe294',1.5,2)
  })
  block(center-1.24,d,2.16,2.48,.35,.08,steel)
  for(const x of [center-1.2,center+1.2]) {
    block(x,d+.18,0,.12,.12,.63,gold)
    for(const z of [.09,.39]) block(x,d+.18,z,.12,.12,.12,darkSteel)
  }
}

function factoryCrest(site,d) {
  face(1.17,d+.03,1.65,1,()=>{
    dot(0,0,39,site.color,ink,2.4)
    worksBadge(site,0,0,68)
  })
}

// Axial fan housings have a round section normal to the y axis. Keep the rotating blades live.
function fanHousing(era) {
  const trim=['#36776e','#d79033','#567080','#138d94'][era]
  for(const x of [-.4,.28]) block(x,-.57,-.56,.12,.61,.27,darkSteel)
  face(0,0,0,1,()=>{
    const r=23/Math.SQRT2
    dot(31,-31,23,trim,ink,2)
    poly([-r,-r,31-r,-31-r,31+r,r-31,r,r],gradient(-r,-r,r,r,trim,'#edf5e6',trim,ink),ink,1.6)
    for(const k of [6,25]) {
      ctx.beginPath()
      ctx.arc(k,-k,23,Math.PI*1.25,Math.PI*2.25)
      paint(null,ink,3.5)
      paint(null,era>=2?'#bcdde1':'#d7ad65',1.5)
    }
    dot(0,0,24,trim,ink,2)
    for(let j=0;j<10;j++) {
      dot(0,21.5,1.2,'#efe5ac',ink,.7)
      ctx.rotate(Math.PI/5)
    }
  })
}

function roofFans(x,y,z,era,t) {
  for(const i of [0,1]) at(x+i*1.1,y,z,()=>{
    cached('fan-housing-'+era,-24,-70,76,108,()=>fanHousing(era),2)
    face(0,0,0,1,()=>{
      sampleFan(0,0,18.8,t)
      dot(0,0,12,null,'#162a3ab2',1)
      for(const j of [-1,1]) line([j*13,-13,-j*13,13],ink,1.3)
      dot(0,0,3.8,gold[1],ink,1)
    })
  })
}

// Only exterior equipment is visible from the street, even when the plant is idle.
function roofPlant(s,p,site,w) {
  const t=motionTime(s)
  if([9,11,12,15].includes(site.product)) return chimney(w-1.82,.7,3.2,t,year(s),p.open)
  roofFans(w-2.37,1.09,3.73,shopEra(s),p.open?t:0)
}

// Project the glass once, then mirror the same small sprite for the return wall.
function litPane(w,h,era,bars) {
  const key='pane-'+era+'-'+w+'-'+h
  cached(key,-3,-3,w*dx/unit+6,h+w*.5+6,()=>face(0,0,0,1,()=>{
    const cool=era>=2
    const light=cool?['#6eb6cd','#efffff','#abf4f4','#4a99b6']:['#e58b24','#fff9bd','#ffc34b','#bc501b']
    rect(1.5,1.5,w-3,h-3,gradient(0,0,0,h,...light),null)
    line([w*.15,h*.25,w*.85,h*.25],'#fffef7d0',3)
    bars(w,h,era)
    local(w/2,h/2,()=>warmLight(0,0,0,Math.min(w,h)*.6,.56,cool))
  }),1.25)
}

// Cull individual windows on long façades. Keep the pattern independent of camera position.
function worksLights(x,y,w,d,era,light,id,depot=false) {
  const [u,v]=iso(x,y),height=depot?2.66:2.8
  function wallLights(side) {
    const [left,top]=iso(side?w:0,d,height)
    let seed=id+(side?1:0)
    function pane(a,b,width,h,bars=windowBars) {
      const dim=++seed%3===0
      if(dim&&reducedDetail()) return
      const center=a+width/2
      const cx=left+center*dx/unit,cy=top+b+(side?-.5:.5)*center
      if(!projectedInView(u+cx,v+cy,width*dx/unit/2+3,width/4+3,h+width/4+3)) return
      local(cx,cy,()=>{
        if(side) ctx.scale(-1,1)
        ctx.translate(-width*dx/unit/2,-width/4)
        ctx.globalAlpha*=light*(dim?.38:1)*(side?.84:1)
        litPane(width,h,era,bars)
      })
    }

    // The anchor sign occupies the middle window at the shipyard office.
    if(!side&&depot) {
      for(const a of depotWindows) if(id!==9||a!==58) pane(a+3,23,34,75,depotBars)
    } else factoryWindows((side?d:w)*unit,height*unit,era,pane)
  }
  wallLights(false)
  wallLights(true)
}

function closedHall(s,p,x,y,w,d,entrance=false,light=0) {
  const site=siteFor(p),era=shopEra(s)
  at(x,y,0,()=>{
    cached(['closed',w,d,era].join('-'),-d*dx-12,-180,(w+d)*dx+42,(w+d)*dy+202,()=>closedBay(w,d,era),1.25)
    if(light) worksLights(x,y,w,d,era,light,p.id)
    if(!entrance) return
    shutter(site,d,era)
    factoryCrest(site,d)
    if(site.product!==undefined) roofPlant(s,p,site,w)
  })
  hitBox('site:'+p.id,x+w/2,y+d/2,-(w+d)/4,(w+d-1)*dx,(w+d)*dy+143,site.name,siteOutput(site)+' · Kein Zutritt')
}

function enqueueExtraHall(s,site,p,x,y,enqueue,i,light) {
  const [u,v,w,d]=extraBay(site,i),a=x+u,b=y+v
  if(!inDistrictView(a+w/2,b+d/2,(w+d)*dx/2+142)) return
  const f=i>=activeHalls(s,p)?assemblyProgress(s,p):1
  const title=site.name+' · '+tr('Halle')+' '+(i+1)
  tile(a-.29,b-.29,0,w+.58,d+.58,'#c4b391','#927659',2)

  // Supplier wings start behind the gate pavement. Sort them at the back corner, clear of the two contacts.
  const depth=site.product===undefined?a+b:a+b+5
  enqueue(depth,()=>{
    if(f>=1&&!canSeeWorks(s,p)) return closedHall(s,p,a,b,w,d,false,light)
    bayFloor(s,a,b,w,d,true,f<1?Math.floor(f*4):-1,light)
    const t=motionTime(s)
    if(f<1) {
      crate(a+w-2,b+1,0,1.1)
      craftsperson(t,a+2,b+d-.82,0,1,true)
      workSign(a+w/2,b+d-.5,1.6,f,title)
    } else {
      // Finishing teams share the plant's production cycle and stock.
      const working=worksBusy(s,p,site)
      const phase=working?t:0
      for(let j=1.8,slot=40+5*(i-1);j<w-1.6;j+=3.5,slot++) {
        sprite('werkbank',a+j,b+1.6,144,.73)
        worksHand(s,p,slot,a+j+.6,b+2.35,phase,-1,working?'work':'idle',0,.5+.47*Math.sin(phase*6+j))
      }
      const qty=p.finished??p.stock[site.material]
      for(let j=0;j<Math.min(5,qty);j++) crate(a+w-1.6,b+1+j%2*.78,Math.floor(j/2)*.7,.76)
      const k=phase*.67+i
      worksHand(s,p,44+5*(i-1),a+w/2+(w/2-1.5)*Math.sin(k),b+d-.62,phase,Math.cos(k)>0?1:-1,
        working?'walk':'idle',phase*6,0,working?'boxes':null)
    }
    hitBox('site:'+p.id,a+w/2,b+d/2,-1.7,w*dx,210,title,f<1?'Im Bau':siteOutput(site))
  })
}

function enqueueMachineHall(s,site,id,x,y,enqueue,p,progress=1,light=0) {
  const plan=worksPlan(site)
  for(let i=1;i<p?.level;i++) enqueueExtraHall(s,site,p,x,y,enqueue,i,light)
  if(!plan.rows) return
  const {w,d,pitch,joined,quay}=plan
  const a=x+plan.x,b=y+plan.y
  if(!inDistrictView(a+w/2,b+d/2,(w+d)*dx/2+142)) return
  const closed=p&&!canSeeWorks(s,p)
  const stage=p?-1:Math.min(3,Math.floor(progress*4))
  tile(a-.29,b-.29,0,w+.58,d+(joined?.29:.56),'#c4b391','#927659',2)

  // The front left corner is behind every pedestrian and parking space on the apron.
  const depth=joined?x+y+4:site.product===undefined?x+y+plan.front:a+b+d+6
  enqueue(depth,()=>{
    if(quay) tile(a+w,22.64,.01,x-a-w,1,'#c4b391','#8e7b5e',1)
    for(let i=0;i<plan.rows;i++) {
      const v=b+i*pitch
      if(!inDistrictView(a+w/2,v+pitch/2,495)) continue
      if(closed) closedHall(s,p,a,v,w,pitch,!joined&&i===plan.rows-1,light)
      else bayFloor(s,a,v,w,pitch,i===0,stage,light)
    }
    if(closed) return
    if(!p) {
      for(const station of plan.stations) {
        const {x:u,y:v,index}=station
        const f=Math.max(0,Math.min(1,progress*3-1.5-index*.04))
        if(f&&!sites[id]&&!site.founder) assemblePart({...station,x:x+u,y:y+v},f,()=>{
          worksTool(s,{id,product:site.product,founder:site.founder,open:false},station,x+u,y+v)
        })
        else crate(x+u,y+v,0,.9)
      }
      craftsperson(motionTime(s),a+2,b+d-.82,0,1,true)
      hitBox((sites[id]?'construction:':'lot:')+id,a+w/2,b+d/2,-2.4,410,264,site.name+' · Im Bau',products[site.product].name)
      return
    }
    if(joined) at(a,b,0,()=>{
      worksSign(site,activeHalls(s,p),shopEra(s))
      groupNameplate(s,p)
      if(p.buildUntil>s.time) roofCrew(s,p,true)
    })

    // Workers carry the painted products along the clear cross aisles between machine rows.
    const busy=worksBusy(s,p,site)
    const t=busy?motionTime(s):0
    for(let i=0;i<plan.rows;i++) {
      for(const tool of plan.stations) {
        if(Math.floor((tool.y-plan.y)/pitch)!==i) continue
        if(inDistrictView(x+tool.x+1,y+tool.y+.5,155)) worksTool(s,p,tool,x+tool.x,y+tool.y)
      }
      const phase=t*.62+i*2.7+id,u=a+w/2+(w/2-1.28)*Math.sin(phase),v=b+(i+1)*pitch-.79
      if(inDistrictView(u,v,115)) worksHand(s,p,20+i,u,v,t,Math.cos(phase)>0?1:-1,
        busy?'walk':'idle',t*6,0,busy?'boxes':null)
    }
    hitBox('site:'+id,a+w/2,b+d/2,-1.7,w*dx,220,site.name,siteOutput(site))
  })

  // Register these precise targets after the broad hit box of the assembly hall in front.
  if(p&&!closed) enqueue(Math.max(depth,x+y+13)+.01,()=>worksHits(s,p,plan,x,y))
}
