'use strict'

// The calendar controls vegetation. The faster clock gives a complete shift in two minutes.
function factoryWeather(s) {
  const month=(10+s.month)%12
  const season=Math.floor((month+1)%12/3)
  const angle=s.time*Math.PI/60
  const sun=Math.cos(angle)
  const night=Math.max(0,Math.min(1,.24-sun))
  const shower=Math.max(0,-Math.cos(.25*s.time+.9*Math.sin(angle))-.28)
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

// Leave the yard and streets clear, including the two approach roads to the district.
function seasonalGround(sky) {
  if(sky.season!==0) return
  for(const [x,y,w,d] of [[-175,-175,191,174],[-175,-1,169,16],[-175,18,191,157],[19,-175,156,190],[19,18,156,157]]) {
    tile(x,y,0,w,d,'#e1f4ffce',null)
  }
}

// Reuse the same small radial brush for the gate lamps, windows and work lights.
function warmLight(x,y,z,r,power) {
  at(x,y,z,()=>{
    ctx.globalAlpha=power
    ctx.scale(r/60,r/72)
    cached('light',-60,-60,120,120,()=>{
      const g=ctx.createRadialGradient(0,0,0,0,0,60)
      g.addColorStop(0,'#ffffb0cb')
      g.addColorStop(.4,'#ffb63456')
      g.addColorStop(1,'#ffa93300')
      rect(-60,-60,120,120,g,null)
    },1)
  })
}

function paintWeather(s,sky) {
  const {night,dusk,season,shower}=sky
  const t=s.time
  const width=camera.width/camera.scale,height=camera.height/camera.scale
  const x=camera.u-width/2,y=camera.v-height/2
  if(dusk) rect(x,y,width,height,'rgba(255,131,49,'+dusk*.14+')',null)
  if(night||shower) rect(x,y,width,height,'rgba(19,31,75,'+(night*.34+shower*.08)+')',null)
  if(night&&s.incident?.kind!=='Stromausfall') {
    for(const a of [2.05,5.98,9.78]) warmLight(.77,a,2.39,86,night*.78)
    for(const a of [3.99,10.05]) warmLight(a,.75,2.48,94,night*.78)
    for(const a of [3.6,7.53]) if(!s.doors.has(Math.floor(a))&&!s.gaps?.includes(Math.floor(a))) warmLight(5.33,a,1.52,90,night*.7)
    for(const a of [0,6,8,12]) warmLight(a+.22,14.36,1.52,50,night*.96)
    for(const a of [2,5,8]) warmLight(15.49,a+.22,1.52,49,night*.96)
    warmLight(7.5,1.76,3.54,140,.67*night)
  }
  if(season===3) leafDrift(t)
  if(shower<=0) return

  // Keep the roof cutaway dry. Rain and snow only fall in the yard and along the streets.
  const snow=season===0
  ctx.save()
  ctx.globalAlpha=shower
  for(let i=0;i<220;i++) {
    const f=(t*(snow?.13:.95)+i*.741)%1
    const u=x+((i*.618+f*.08)%1)*width+(snow?Math.sin(i+t*2)*9:0)
    const v=y+f*height
    const [a,b]=unproject(u,v+62)
    if(a>=0&&a<14&&b>=0&&b<11) continue
    if(snow) dot(u,v,1.8+i%3*.45,'#f8fdff',null)
    else line([u,v,u+3,v+11],'#cde9ff',1.45)
  }
  ctx.restore()
}

// Separate puffs drift away from the funnel as the boat or locomotive changes speed.
function engineSmoke(t,drift,height,opacity) {
  for(let i=0;i<10;i++) {
    const f=(t*.73+i/10)%1
    const radius=4+10*f
    const x=drift*f+Math.sin(19*f)*f*5,y=-f*height
    ctx.globalAlpha=opacity*(1-f)
    dot(x,y,radius,'#beaf9c',null)
    dot(x-2,y-radius*.31,radius*.84,'#fff9e7',null)
  }
}
