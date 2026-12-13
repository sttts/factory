'use strict'

// Small enamel pins. Their silhouettes still distinguish the seven states without colour.
function pressurePin(kind) {
  const critical=['road','busy','stop','staff'].includes(kind)
  dot(0,0,15,critical?'#ffe6b4':'#fff9dd',ink,2)
  oval(-3,-8,8,4,'#ffffffaa',null)
  if(kind==='delivery') {
    rect(-11,-7,13,11,'#dd4937',ink,1.3,2)
    poly([2,-6,7,-6,11,0,11,5,2,5],'#f4af32',ink,1.3)
    poly([4,-4,7,-4,9,0,4,0],'#9be5ed',ink,1)
    for(const x of [-6,6]) dot(x,6,2.7,'#c7dce1',ink,2)
  } else if(kind==='material') {
    poly([-7,-9,7,-9,6,-5,1,0,6,5,7,9,-7,9,-6,5,-1,0,-6,-5],'#bbf5ff',ink,1.4)
    poly([-5,-5,5,-5,0,0],'#ed932f',null)
    poly([0,4,6,8,-6,8],'#ed932f',null)
    for(const y of [-10,9]) rect(-8,y,16,2,'#ac6231',ink,1,1)
    line([0,0,0,5],'#f0922b',1.3)
  } else if(kind==='repair') {
    line([-7,8,5,-5],ink,6)
    line([-7,8,5,-5],'#99c5cc',3)
    dot(-7,8,3,'#94bfcc',ink,1.4)
    dot(-7,8,1,ink,null)
    poly([0,-4,1,-9,6,-11,4,-6,6,-4,11,-6,9,-1,4,0],'#a0c9d5',ink,1.4)
  } else if(kind==='road') {
    for(const x of [-7,7]) line([x,1,x,9],ink,3)
    rect(-11,-4,22,8,'#fff9e2',ink,1.5,1)
    for(const x of [-9,-2,5]) poly([x,-3,x+4,-3,x+1,3,x-3,3],'#de3928',null)
    for(const x of [-7,7]) dot(x,-7,2.5,'#ffb20c',ink,1)
  } else if(kind==='out') {
    poly([0,-11,10,-5,10,5,0,11,-10,5,-10,-5],'#f2ad50',ink,1.5)
    poly([-9,-5,0,-10,9,-5,0,0],'#ffda88',null)
    line([-10,-5,0,1,10,-5,0,1,0,11],ink,1.4)
    line([-5,-8,5,-2,5,7],'#9e5928',2)
  } else if(kind==='idle') {
    for(const [x,y,k] of [[-8,1,1],[1,-9,.82]]) line([x,y,x+8*k,y,x,y+7*k,x+8*k,y+7*k],'#225a83',2.4)
  } else {
    poly([0,-11,11,8,-11,8],'#e7452f',ink,1.5)
    line([0,-4,0,1],'#fff9da',2.6)
    dot(0,5,1.45,'#fff9da',null)
  }
}

function pressureMarker(x,y,z,kind,alpha,selected=false) {
  addMarker('pressure',x,y,z,34,selected?9:4,
    {id:'constraints',summary:'Engpässe',detail:'Materialfluss'},()=>{
      ctx.globalAlpha*=alpha
      cached('pin-'+kind,-17,-17,34,34,()=>pressurePin(kind),2)
    },0,33)
}

// Keep the map clear between brief warnings. The actual buffers stay visible throughout the cycle.
function floorPressure(s) {
  if(camera.zoom<.56||s.incident||s.strike) return
  const report=pressureHistory.get(s)
  if(!report) return
  const {primary:r,age}=report
  const t=motionTime(s)
  const pin=(point,kind,phase)=>{
    const [x,y,z]=point
    const bob=reduceEffects?0:.05*Math.sin(t*5)
    pressureMarker(x,y,z+bob,kind,Math.min(1,phase*5,(3-phase)*4))
  }
  if(r) {
    if(age<1.6) return
    const phase=(age-1.6)%10
    if(phase<3) {
      let point
      if(typeof r.target==='object') {
        const [x,y,z]=equipmentPoint(r.target)
        point=[x,y,z+1.6]
      } else if(r.stage==='cart') point=[s.cart.x+.5,s.cart.y+.5,2.35]
      else if(r.stage==='pack') point=[...equipmentPoint(s.fittings[1]).slice(0,2),2.1]
      else if(r.stage==='lift') {
        const {x,y}=liftPosition(s)
        point=[x,y,2.38]
      }
      else point=r.kind==='busy'?[...equipmentPoint(s.presses[1]).slice(0,2),3.2]:[-1.2,8.5,1.7]
      pin(point,r.kind,phase)
      return true
    } else if(phase<7&&s.talks&&camera.zoom>=.78&&!panels.lastElementChild) {
      return pressureRemark(s,r,age)
    }
  } else {
    const resting=s.workers.find(w=>w.pastime&&w.agent&&w.idleSince+4<s.time&&(t+w.serial*3)%17<3)
    if(resting) {
      const [x,y]=staffPoint(s,resting)
      pin([x,y,2.12],resting.pastime==='care'?'repair':'idle',(t+resting.serial*3)%17)
    }
  }
}

function pressureRemark(s,r,age) {
  const post=r.stage==='cart'?2:r.stage==='pack'?3:r.stage==='lift'?6:0
  const w=r.target?.lineId?s.workers.find(w=>w.lineId===r.target.lineId):employee(s,post)||employee(s,1)
  if(!w||!w.onDuty||w.pastime==='cot'||w.pastime==='doze') return
  const [x,y]=staffPoint(s,w)
  const material=r.part?departments[r.part][3]:products[r.product].material
  const alternative=Math.floor(age/10)%2
  const quote=r.kind==='delivery'||r.kind==='material'?
    (alternative?'Seit '+Math.floor(age/secondsPerDay)+' Tagen fehlt '+material+'!':'Ich sehe das Tor. Wo bleibt '+material+'?'):
    r.kind==='staff'?'Chef, wir brauchen hier Verstärkung!':
    r.kind==='road'?(alternative?'Ich liefere heute im Schritttempo. Rückwärts.':'Der Weg ist zu. Soll ich den Wagen falten?'):
    r.kind==='repair'?'Die Maschine möchte zum Doktor.':
    r.stage==='pack'?(alternative?'Die Pressen sind schon morgen. Wir packen noch gestern.':'Noch ein Paar, dann packe ich im Stehen auf dem Stapel!'):
    r.stage==='lift'?'Die Kartons stapeln sich bis zur Stechuhr!':
    r.kind==='busy'?'So schnell kann ich kaum gucken!':''
  if(!quote) return
  const [u,v]=iso(x,y,2.15)
  const k=Math.max(.82,Math.min(1.13,camera.scale))/camera.scale
  const left=(camera.x+u*camera.scale)
  if(left<196||left>camera.width-120||camera.y+v*camera.scale<74) return
  local(u,v,()=>{
    ctx.scale(k,k)
    ctx.font='bold 14px Trebuchet MS,sans-serif'
    const lines=speechLines(tr(quote),204)
    const h=lines.length*16+12
    rect(-112,-h,224,h,'#fff3c9',ink,1.8,9)
    poly([-7,-1,1,9,7,-1],'#fff3c9',ink,1.5)
    line([-6,-1,6,-1],'#fff3c9',2)
    ctx.textAlign='center'
    ctx.fillStyle=ink
    lines.forEach((text,i)=>ctx.fillText(text,0,-h+18+i*16,208))
  })
  return true
}
