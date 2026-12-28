'use strict'

// The calendar controls vegetation. The faster clock gives a complete shift in two minutes.
function factoryWeather(s) {
  const month=(10+s.month)%12
  const season=Math.floor((month+1)%12/3)
  const t=motionTime(s)
  const angle=t*Math.PI/60
  const sun=Math.cos(angle)
  const night=Math.max(0,Math.min(1,.24-sun))
  const shower=Math.max(0,-Math.cos(.25*t+.9*Math.sin(angle))-.28)
  return {season,night,dusk:Math.max(0,1-Math.abs(sun)*3),shower}
}

// Tint the crown once per season on a transparent sprite, keeping the trunk and leaf edges.
function seasonalTree(season) {
  sprite('linde',0,0,256,.98)
  if(season===3) return
  ctx.save()
  ctx.globalCompositeOperation='source-atop'
  const wash=['#b4d2e99e','#7cba45a7','#317332b8'][season]
  rect(-128,-256,256,225,gradient(0,-86,0,-31,wash,wash,'#ffffff00'),null)
  const random=randomStream(120)
  for(let i=0;i<120;i++) {
    const x=(random()-.5)*236,y=-218+random()*145
    oval(x,y,season===0?8:3,2.4,season===0?'#ffffffb5':season===1?'#fff5cee5':'#e6ef7a9c',null)
  }
  ctx.restore()
}

// A single even-odd cutout protects the entire floor, including narrow and detached additions.
function clipOutdoors(s) {
  const shape=hallGeometry(s)
  if(!shape.floorPath) {
    const path=new Path2D()
    const back=hallBack(s)
    tracePlot(path,0,back,13,10-back)
    for(const o of shape.floors) tracePlot(path,o.x,o.y,1,1)
    shape.floorPath=path
  }
  const outside=new Path2D(shape.floorPath)
  const w=camera.width/camera.scale,h=camera.height/camera.scale
  outside.rect(camera.u-w/2-2,camera.v-h/2-2,w+4,h+4)
  ctx.clip(outside,'evenodd')
}

// Leave the yard and streets clear, including the two approach roads to the district.
function seasonalGround(s,sky) {
  if(sky.season!==0) return
  ctx.save()
  clipOutdoors(s)
  const {x0,x1,y0,y1}=camera.tiles
  const edge=Math.max(20,-x0,x1,-y0,y1)
  ctx.beginPath()
  for(const [x,y,a,b] of [[-edge,-edge,16,-1],[-edge,-1,-6,15],[-edge,18,16,edge],[19,-edge,edge,15],[19,18,edge,edge]]) {
    tracePlot(ctx,x,y,a-x,b-y)
  }
  paint('#e1f4ffce')
  ctx.restore()
}

// Reuse the same small radial brush for the gate lamps, windows and work lights.
function warmLight(x,y,z,r,power,cool=false) {
  at(x,y,z,()=>{
    ctx.globalAlpha=power
    ctx.scale(r/60,r/72)
    cached(cool?'coolLight':'light',-60,-60,120,120,()=>{
      const g=ctx.createRadialGradient(0,0,0,0,0,60)
      g.addColorStop(0,cool?'#e7fffbda':'#ffffb0cb')
      g.addColorStop(.4,cool?'#92edff59':'#ffb63456')
      g.addColorStop(1,'#ffa93300')
      rect(-60,-60,120,120,g,null)
    },1)
  })
}

// Store a sixth-scale night tint per workshop. Rebuild only after construction, never for a zoom or sunrise.
const nightShades=new WeakMap()
const nightBlue='#131f4b'
function workshopShade(s) {
  const prior=nightShades.get(s)
  if(prior&&prior.revision===s.revision) return prior.image
  const image=document.createElement('canvas')
  image.width=2*groundWidth/6
  image.height=(groundBottom-groundTop)/6
  const shade=image.getContext('2d')
  shade.fillStyle=nightBlue
  shade.fillRect(0,0,image.width,image.height)
  shade.scale(1/6,1/6)
  shade.translate(-groundWidth,-groundTop)

  // The solid shape sits off the mask. Only its blurred shadow cuts out the lit hall and loading apron.
  const back=hallBack(s)
  shade.globalCompositeOperation='destination-out'
  shade.shadowOffsetX=image.width
  shade.shadowColor='#000c'
  shade.shadowBlur=12
  shade.beginPath()
  shade.moveTo(...iso(0,back,2.96))
  shade.lineTo(...iso(13,back,2.96))
  shade.lineTo(...iso(13,back))
  shade.lineTo(...iso(13,10))
  shade.lineTo(...iso(0,10))
  shade.lineTo(...iso(0,10,2.96))
  shade.closePath()
  for(const o of hallGeometry(s).floors) tracePlot(shade,o.x,o.y,1,1)
  shade.fill()
  nightShades.set(s,{revision:s.revision,image})
  return image
}

function workshopNight(s,night,shower,x,y,width,height) {
  const power=night&&s.incident?.kind!=='Stromausfall'&&projectedInView(0,0,groundWidth,-groundTop,groundBottom)
  ctx.save()
  ctx.globalAlpha=night*.34+shower*.08
  ctx.fillStyle=nightBlue
  if(power) {
    // Join the plot mask and the surrounding tint on whole device pixels to avoid seams at fractional zoom.
    const {a,d,e,f}=ctx.getTransform()
    const left=Math.round(e-groundWidth*a),top=Math.round(f+groundTop*d)
    const w=Math.round(2*groundWidth*a),h=Math.round((groundBottom-groundTop)*d)
    ctx.resetTransform()
    ctx.drawImage(workshopShade(s),left,top,w,h)
    if(left>0||top>0||left+w<ctx.canvas.width||top+h<ctx.canvas.height) {
      ctx.beginPath()
      ctx.rect(0,0,ctx.canvas.width,ctx.canvas.height)
      ctx.rect(left,top,w,h)
      ctx.fill('evenodd')
    }
  } else ctx.fillRect(x,y,width,height)
  ctx.restore()
  if(!power) return
  const cool=shopEra(s)>=2
  wallLamps(s,(x,y,z)=>warmLight(x,y,z,94,night*.78,cool))
  for(const y of partitionLamps) if(fixedWall(s,5,Math.floor(y))) warmLight(5.33,y,1.52,90,night*.7,cool)
  const office=s.fittings[0]
  warmLight(office.x+1.5,office.y+1.76,3.54,140,.55*night)
}

function paintWeather(s,sky) {
  const {night,dusk,season,shower}=sky
  const t=motionTime(s)
  const width=camera.width/camera.scale,height=camera.height/camera.scale
  const x=camera.u-width/2,y=camera.v-height/2
  if(dusk) rect(x,y,width,height,'rgba(255,131,49,'+dusk*.14+')',null)
  if(night||shower) workshopNight(s,night,shower,x,y,width,height)
  const leaves=season===3&&!reducedDetail()
  if(!leaves&&shower<=0) return
  ctx.save()
  clipOutdoors(s)
  if(leaves) leafDrift(t)

  // Keep the roof cutaway dry. Rain and snow only fall in the yard and along the streets.
  const snow=season===0
  ctx.globalAlpha=shower
  const drops=shower<=0?0:reducedDetail()?45:220
  for(let i=0;i<drops;i++) {
    const f=(t*(snow?.13:.95)+i*.741)%1
    const u=x+((i*.618+f*.08)%1)*width+(snow?Math.sin(i+t*2)*9:0)
    const v=y+f*height
    if(snow) dot(u,v,1.8+i%3*.45,'#f8fdff',null)
    else line([u,v,u+3,v+11],'#cde9ff',1.45)
  }
  ctx.restore()
}

// Separate puffs drift away from the funnel as the boat or locomotive changes speed.
function engineSmoke(t,drift,height,opacity) {
  const step=reducedDetail()?3:1
  for(let i=0;i<10;i+=step) {
    const f=(t*.73+i/10)%1
    const radius=4+10*f
    const x=drift*f+Math.sin(19*f)*f*5,y=-f*height
    ctx.globalAlpha=opacity*(1-f)
    dot(x,y,radius,'#beaf9c',null)
    dot(x-2,y-radius*.31,radius*.84,'#fff9e7',null)
  }
}

// Pen outlines and warm reflected light on the upper lobes of the plume.
function smogPuff() {
  ctx.beginPath()
  ctx.moveTo(-26,8)
  ctx.bezierCurveTo(-43,6,-41,-11,-26,-11)
  ctx.bezierCurveTo(-24,-23,-10,-24,-4,-18)
  ctx.bezierCurveTo(8,-30,26,-22,25,-10)
  ctx.bezierCurveTo(41,-10,42,10,26,10)
  ctx.bezierCurveTo(20,19,9,16,5,14)
  ctx.bezierCurveTo(-6,22,-23,18,-26,8)
  paint(gradient(0,-24,0,17,'#e4d695','#aca56e','#717052','#484d43'),'#43483b',1.45)
  ctx.beginPath()
  ctx.moveTo(-33,-6)
  ctx.quadraticCurveTo(-29,-10,-23,-8)
  ctx.bezierCurveTo(-20,-20,-11,-20,-5,-14)
  ctx.bezierCurveTo(3,-23,18,-22,21,-12)
  paint(null,'#fff4bf',2.4)
  oval(-14,-6,9,6,'#ffe7a04d',null)
  oval(19,5,11,6,'#383d3538',null)
}

function smogDrift(t,density) {
  // Overlap rising curls with a long, slower bank of haze. The plume fades in and out at both ends.
  const step=reducedDetail()?2:1
  for(let i=0;i<5;i+=step) {
    const f=(t*.22+i/5)%1
    const scale=.55+1.28*f
    local(72*f+Math.sin(7*f)*15,-48*f+4*Math.sin(10*f),()=>{
      ctx.globalAlpha*=density*.9*Math.sin(Math.PI*f)
      ctx.scale(scale,scale*(.95-f*.36))
      cached('smog',-42,-27,84,49,smogPuff,2)
    })
    if(step>1) continue
    const speck=(f*3)%1
    local(-12+Math.sin(i*42+speck*3)*26,-speck*63,()=>{
      ctx.globalAlpha*=density*Math.sin(Math.PI*speck)
      dot(0,0,i%2?1.7:1.2,'#645a39','#ffe28c',.55)
    })
  }
}

// Raise short, wavering bands across a copper glow. No full-frame pixel reads on phones.
function heatShimmer(t,power) {
  ctx.globalAlpha*=power
  cached('hot-air',-62,-68,124,124,()=>{
    const g=ctx.createRadialGradient(0,-6,0,0,-6,62)
    g.addColorStop(0,'#ffb22caf')
    g.addColorStop(.45,'#ff631881')
    g.addColorStop(1,'#ff320000')
    rect(-62,-68,124,124,g,null)
  },1)
  if(reducedDetail()) return
  for(let i=-1;i<=1;i++) {
    const f=(t*.75+i*.28+1)%1
    const bend=4*Math.sin(f*7+i)
    local(i*12,-f*44,()=>{
      ctx.globalAlpha*=Math.sin(f*Math.PI)
      ctx.beginPath()
      ctx.moveTo(bend,8)
      ctx.bezierCurveTo(9,-3,-10,-11,bend,-24)
      paint(null,'#ca4618',4.4)
      paint(null,'#fff4a8',2.3)
    })
  }
}

function hallAtmosphere(s,enqueue) {
  if(!s.air) return

  // Keep the spreading haze at head height, behind workers and walls closer to the camera.
  for(const {x,y,k} of airPassages(s)) {
    const smog=s.air[k]?.[0]
    if(!smog||smog<60||!inDistrictView(x,y,160)) continue
    const phase=(reduceEffects?0:motionTime(s))+k*.618
    enqueue(x+y+1.6,()=>at(x+.5,y+.5,1.48,()=>{
      ctx.translate(Math.sin(phase)*10,Math.cos(phase*.75)*6)
      ctx.globalAlpha*=Math.min(.24,smog*.00046)
      ctx.scale(1.38,.69)
      cached('smog',-42,-27,84,49,smogPuff,2)
    }))
  }
}

function airOverlay(s,heat,smog) {
  for(const {x,y,k} of airPassages(s)) {
    // Both switches on means the greater local exposure sets the tint. Badges retain both readings.
    const pair=s.air?.[k]||clearAir
    const hot=heat&&(!smog||pair[1]/sweatLevel>pair[0]/coughLevel)
    const level=pair[hot?1:0]
    const hue=hot?Math.max(3,51-level*.14):Math.max(16,164-level*.46)
    const opacity=.22+.58*Math.min(1,level/440)
    tile(x,y,.05,1,1,'hsla('+hue+',90%,49%,'+opacity+')','#73492540',.8)
  }
}
