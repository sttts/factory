'use strict'

// The original neighbours keep their public gates. Larger workshops extend away from the road.
const worksPlans=new WeakMap()
function worksPlan(site) {
  if(worksPlans.has(site)) return worksPlans.get(site)
  const product=site.product
  const {stages}=worksRecipes[product]
  const quay=site===sites[9]
  const columns=quay?4:3
  const rows=stages.length>2?Math.ceil(stages.length/columns):0
  const pitch=quay||products[product].sector==='air'?5:4
  const w=quay?13:10,d=rows*pitch
  const x=quay?-21.8:0,y=quay?-.75:-d
  const stations=stages.map(({type,input,count},i)=>{
    const row=Math.floor(i/columns)
    const slots=Math.min(columns,stages.length-row*columns)
    const u=rows?x+(i%columns+.5)*w/slots-1:3.18+i*3.86
    const v=rows?y+row*pitch+(pitch===5?1.52:1.04):.93
    const [name,,,item]=departments[type]
    return {...footprint(type,u,v,0),name,item,index:i,input,count}
  })
  const plan={x,y,w,d,rows,pitch,stations,joined:rows>0&&!quay,quay}
  worksPlans.set(site,plan)
  return plan
}

function worksSize(site) {
  const {w,d,quay}=worksPlan(site)
  return w+' × '+(quay?d:8+d)+' Felder'
}

function worksStatus(s,p,station) {
  const tool=p.shop?.tools[station.index]
  if(tool?.paused) return 'Ausgeschaltet'
  if(!p.open||!p.owned&&!independentOutput(s,p)) return 'Ruht'
  if(tool?.progress===1) return 'Fertig'
  if(!p.started) return !p.stock[sites[p.id].material]&&(!p.owned||!p.sourceLocal)?'Material fehlt':'Bereit'
  if(station.input>=0&&p.shop?.tools[station.input].progress!==1) return 'Wartet auf Material'
  return 'Läuft'
}

// A real tool can be found from either its floor number or its entry on the factory card.
function focusWorksTool(p,i) {
  const station=worksPlan(siteFor(p)).stations[i]
  if(!station) return
  const [x,y]=worksOrigin(p.id)
  const [u,v]=iso(x+station.x+1,y+station.y+.5,1.05)
  following=null
  focusMap(u,v,1.78)
}

// Include the forecourt, supplier bays and the farthest wall, leaving room beside the works card.
function frameWorks(id,site) {
  const plan=worksPlan(site)
  const [x,y]=worksOrigin(id)
  const corners=[]
  function area(a,b,w,d) {
    for(const i of [a,a+w]) for(const j of [b,b+d]) corners.push(iso(x+i,y+j))
  }
  area(0,0,10,plan.quay?6:13)
  if(plan.d) area(plan.x,plan.y,plan.w,plan.d)
  const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1])
  const left=Math.min(...xs)-35,right=Math.max(...xs)+35
  const top=Math.min(...ys)-185,bottom=Math.max(...ys)+30
  const space=camera.width-(camera.width>760?505:60)
  const scale=Math.min(space/(right-left),(camera.height-40)/(bottom-top))
  const zoom=Math.max(.32,Math.min(1.3,scale/baseScale()))
  focusMap((left+right)/2,(top+bottom)/2,zoom,false)
  camera.u-=(camera.width-space)/2/(baseScale()*zoom)
}

function inspectedStation(p) {
  if(siteTool<0||siteIndex!==p.id||panels.lastElementChild?.id!=='win-plant') return
  return worksPlan(sites[p.id]).stations[siteTool]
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
  departmentSprite(remoteFloor,{...station,x,y,status,progress:busy?phase:tool?.progress||0,health:100,
    stopped:!p.open||tool?.paused})
  const arm=.5+.46*Math.cos(phase*Math.PI*4)
  person((index+siteFor(p).look)%crew.length,x+.65,y+d+.42,t,-1,busy?'work':'idle',0,arm)

  // A downstream hold leaves real parts on the delivery pallet beside their producer.
  if(tool?.stock&&worksPlan(sites[p.id]).rows) {
    const u=x+1.98,v=y+d+.32
    for(let i=0;i<3;i++) block(u-.41,v-.38+i*.29,0,.82,.22,.11,wood,ink,1)
    const product=componentSource[station.type]??(station.type==='steel'?15:null)
    for(let j=0;j<tool.stock;j++) {
      if(product===null) componentTray(sites[p.id].product,u,v,.12+j*.1)
      else at(u,v,.12+j*.22,()=>industryProduct(product,0))
    }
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
    hitBox('site:'+p.id+':'+index,x+station.x+1,y+station.y+station.d/2,-.37,111,118,
      name+' · '+item,siteFor(p).name+' · '+worksStatus(s,p,station))
  }

  // Match the material-flow view in the main plant. Only direct production links light up.
  const selected=inspectedStation(p)
  if(!selected) return
  const port=tool=>iso(x+tool.x+1.6,y+tool.y+tool.d+.1,.42)
  function connect(from,to,role) {
    const stopped=!p.open||p.shop?.tools[from.index].paused||to&&p.shop?.tools[to.index].paused
    const end=to?port(to):plan.quay?iso(x+1.05,y+4.08,.42):iso(x+5.22,y+3.6,.59)
    flowArrow([port(from),end],flowColors[stopped?'blocked':role],motionTime(s),stopped||!p.started)
  }
  if(selected.input>=0) connect(plan.stations[selected.input],selected,'input')
  for(const tool of plan.stations) if(tool.input===selected.index) connect(selected,tool,'output')
  if(partLists[sites[p.id].product].includes(selected.type)) connect(selected,null,'output')
}

// A modular four or five tile deep bay keeps the cache budget independent of the number of rows.
function machineBay(w,d,first,buildingStage) {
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
  wall(0,0,d,-1,height,height===2.7)
  if(first) wall(.2,0,w-.2,1,height,height===2.7)
  if(height<2.7) return
  block(-.08,0,2.74,.79,d,.11,darkSteel)
  if(first) block(0,-.08,2.74,w,.79,.11,darkSteel)
  for(const j of [.45,d-.28]) block(.23,j,0,.14,.12,2.75,darkSteel)
  pipe([...iso(.46,.22,2.03),...iso(.46,d-.17,2.03)],3.3)
  lamp(.82,d-1.08,2.28)
  if(first) for(let u=1.38;u<w;u+=3) {
    block(u,.22,0,.13,.14,2.75,darkSteel)
    pipe([...iso(u,.31,2.72),...iso(u,.81,2.72),...iso(u,.81,2.52)],2)
    lamp(u,.81,2.32)
  }
}

function enqueueMachineHall(s,site,id,x,y,enqueue,p,progress) {
  const plan=worksPlan(site)
  if(!plan.rows) return
  const {w,d,pitch,joined,quay}=plan
  const a=x+plan.x,b=y+plan.y
  if(!inDistrictView(a+w/2,b+d/2,(w+d)*dx/2+142)) return
  const stage=p?-1:Math.min(3,Math.floor(progress*4))
  tile(a-.29,b-.29,0,w+.58,d+(joined?.29:.56),'#c4b391','#927659',2)
  const depth=joined?x+y+4:a+b+d+6
  enqueue(depth,()=>{
    if(quay) tile(a+w,22.64,.01,x-a-w,1,'#c4b391','#8e7b5e',1)
    for(let i=0;i<plan.rows;i++) {
      const v=b+i*pitch
      if(!inDistrictView(a+w/2,v+pitch/2,495)) continue
      at(a,v,0,()=>{
        const key=['machine-bay',w,pitch,i===0,stage].join('-')
        cached(key,-pitch*dx-24,-152,(w+pitch)*dx+50,(w+pitch)*dy+184,
          ()=>machineBay(w,pitch,i===0,stage),1.25)
      })
    }
    if(!p) {
      for(const station of plan.stations) {
        const {x:u,y:v,index}=station
        const f=Math.max(0,Math.min(1,progress*3-1.5-index*.04))
        if(f) assemblePart({...station,x:x+u,y:y+v},f,()=>{
          worksTool(s,{id,open:false},station,x+u,y+v)
        })
        else crate(x+u,y+v,0,.9)
      }
      craftsperson(motionTime(s),a+2,b+d-.82,0,1,true)
      hitBox('construction:'+id,a+w/2,b+d/2,-2.4,410,264,site.name+' · Im Bau',products[site.product].name)
      return
    }
    if(joined) at(a,b,0,()=>{
      worksSign(site,activeHalls(s,p))
      if(p.buildUntil>s.time) roofCrew(s,p,true)
    })

    // Workers carry the painted products along the clear cross aisles between machine rows.
    const busy=p.open&&p.started,t=busy?motionTime(s):0
    for(let i=0;i<plan.rows;i++) {
      for(const tool of plan.stations) {
        if(Math.floor((tool.y-plan.y)/pitch)!==i) continue
        if(inDistrictView(x+tool.x+1,y+tool.y+.5,155)) worksTool(s,p,tool,x+tool.x,y+tool.y)
      }
      const phase=t*.62+i*2.7+id,u=a+w/2+(w/2-1.28)*Math.sin(phase),v=b+(i+1)*pitch-.79
      if(inDistrictView(u,v,115)) person((i+site.look+3)%crew.length,u,v,t,Math.cos(phase)>0?1:-1,
        busy?'walk':'idle',t*6,0,0,0,false,busy?'boxes':null)
    }
    hitBox('site:'+id,a+w/2,b+d/2,-1.7,w*dx,220,site.name,products[site.product].name)
  })

  // Register these precise targets after the broad hit box of the assembly hall in front.
  if(p) enqueue(x+y+13.01,()=>worksHits(s,p,plan,x,y))
}
