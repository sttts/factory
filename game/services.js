'use strict'

// The municipal connection covers the first two presses. Peaks are bought from the grid.
function gridLoad(o) {
  if(o.removed||o.stopped) return 0
  if(!o.type||o.type==='press') return 30
  if(departments[o.type]) return 20
  return ({well:5,treatment:15,filter:5,fan:5,crane:10,conveyor:5})[o.type]||0
}
function gridBalance(s) {
  const capacity=100+100*count(s,'transformer')
  const demand=[...s.presses,...s.objects].reduce((n,o)=>n+gridLoad(o),0)
  return {capacity,demand,peak:Math.ceil(Math.max(0,demand-capacity)/10)*2}
}

const serviceLayers={power:'Strom',water:'Frischwasser',drain:'Abwasser',flow:'Materialfluss'}
function sourceLayer(type) {
  return ({well:'water',treatment:'drain',transformer:'power',gen:'power',conveyor:'flow',crane:'flow',buffer:'flow',dock:'flow'})[type]
}
function serviceSummary(s,layer) {
  if(layer==='water') return tr('Leitungswasser')+' + '+tr('Grundwasser')+' · '+(s.water.well?count(s,'well')*45:0)+' m³'
  if(layer==='drain') return tr('Kläranlage')+' · '+count(s,'treatment')*60+' m³ → '+tr('Fluss')
  if(layer==='power') {
    const {demand,capacity,peak}=gridBalance(s)
    return demand+' / '+capacity+' kW · '+tr('Spitzenlast')+' '+tr(mark(peak))
  }
  return layer==='flow'?tr('Engpass')+' · '+tr(stages[paceSetter(s)].name):''
}

// Utility lines run under the floor. Pick a nearby connection on the manifold with a right-angle bend.
function supplyLinks(s,layer) {
  const sourceType={power:'transformer',water:'well',drain:'treatment'}[layer]
  const points=s.objects.filter(o=>o.type===sourceType&&(layer!=='water'||s.water.well)).map(o=>equipmentPoint(o).slice(0,2))
  const origin=layer==='power'?equipmentPoint(s.fittings[6]).slice(0,2):layer==='water'?[-5.5,12.5]:[-1.52,24.53]
  const links=[]
  const connect=(a,b)=>links.push(layer==='drain'?[b,[a[0],b[1]],a]:[a,[a[0],b[1]],b])
  for(const p of points) connect(origin,p)
  if(layer==='power') for(const o of s.objects) if(o.type==='gen') connect(equipmentPoint(o),origin)
  for(const o of [...s.presses,...s.objects]) {
    const machine=!o.type||o.type==='press'||departments[o.type]
    if(layer==='power'?!gridLoad(o):!machine||o.removed) continue
    const to=equipmentPoint(o)
    const distance=p=>Math.abs(p[0]-to[0])+Math.abs(p[1]-to[1])
    const source=points.length?points.reduce((a,b)=>distance(a)<=distance(b)?a:b):origin
    connect(source,to)
  }
  return links
}

function servicePanel(s) {
  const layer=floorPlan.layer
  const buttons=Object.entries(serviceLayers).map(([k,label])=>planControl(k,label,false,k===layer)).join('')
  return '<div class="plan-buttons networks">'+buttons+'</div>'+(layer?'<p>'+serviceSummary(s,layer)+'</p>':'')
}
function serviceLines(s) {
  const layer=floorPlan.layer
  if(!layer) return
  const color={power:'#ffd364',water:'#60edff',drain:'#c5fc77',flow:'#ffad72'}[layer]
  const draw=path=>{
    const points=path.map(([x,y])=>iso(x,y,.23))
    if(points.length<2) return
    line(points.flat(),'#132e45',7)
    line(points.flat(),color,3.8)
    for(const [x,y] of [points[0],points.at(-1)]) dot(x,y,5,color,ink,2)
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],[u,v]=points[i]
      if(Math.hypot(u-x,v-y)<24) continue
      local((x+u)/2,(y+v)/2,()=>{
        ctx.rotate(Math.atan2(v-y,u-x))
        poly([-5,-5,6,0,-5,5],color,ink,1.4)
      })
    }
  }
  if(layer==='flow') {
    const stops=[...cartStops(s),deliveryPoint(s)]
    for(let i=1;i<stops.length;i++) {
      const start=stops[i-1]
      draw([start,...route(s,start,stops[i])].map(([x,y])=>[x+.5,y+.5]))
    }
    for(const [o,link] of queueMap(s).links) drawRackLink(s,o,link.queue)
    for(const o of s.objects) if(o.type==='dock') draw([[o.x+.5,15.5],[o.x+.5,o.y+.5]])
    return
  }
  for(const path of supplyLinks(s,layer)) draw(path)
}

function transformer(o) {
  const era=machineEra(o)
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    cached('transformer'+era,-46,-84,134,159,()=>{
      const color=era>1?enamelBlue:green
      block(.04,.04,0,1.92,.92,.16,darkSteel)
      for(let j=0;j<3;j++) {
        const x=.4+j*.58
        turnedDrum(x,.5,.16,17,41,color)
        for(let i=0;i<5;i++) turnedDrum(x,.5,.29+i*.13,18,2,darkSteel)
        turnedDrum(x,.5,1.02,18,6,steel)
        at(x,.5,1.16,()=>{
          for(let i=0;i<4;i++) oval(0,-i*4,7,3,'#ecddbf',ink,1)
          dot(0,-16,3,'#b67332')
        })
      }
      pipe([...iso(.4,.26,1.14),...iso(1.56,.26,1.14)],2.5)
      face(1,.82,.62,1,()=>{
        rect(-18,-17,36,35,steel[0],ink,1.4,5)
        poly([-13,11,0,-13,13,11],'#ffda57',ink,1.7)
        poly([0,-7,-5,2,1,2,-1,9,5,-2,-1,-2],ink,null)
      })
    })
  })
}
