'use strict'

// The die, both nozzles and the hit target share one moving anchor. Loading or pausing needs no particle state.
function pressFire(s) {
  const p=constructionPose(s,s.presses[0])
  const x=p.x+1.24,y=p.y+1.08,z=p.removed?.05:.84
  const t=motionSeconds(s.time-fireStart(s)),left=motionSeconds(s.incident.until-s.time)
  const age=fireAge(s),localCrew=s.incident.brigade
  const walk=Math.max(0,Math.min(1,(age-5)*.24))
  const spraying=localCrew?t:age-5-1/.24
  const travel=localCrew?.18:.65
  const wet=Math.max(0,spraying-travel)
  const cooling=wet/(wet+Math.max(.001,left))
  const heat=(.25+.75*Math.min(1,t/.85))*(1-.62*cooling)*Math.min(1,Math.max(0,left-1.25)/3.2)
  const steam=Math.min(1,wet*1.5,left/1.3)*(.24+.76*cooling)
  const front=Math.min(1,spraying/travel),tail=Math.max(0,(1.1-left)/travel)
  return {x,y,z,t,age,walk,heat,steam,front,tail,localCrew,point:iso(x,y,z)}
}

// A rolling, inked billow. Only these small brushes are cached, never a whole animation frame.
function smokeBrush(steam) {
  cached(steam?'pressSteam':'pressSmoke',-38,-36,76,72,()=>{
    const colors=steam?['#ffffff','#d6e8ed','#9ebdc9']:['#938276','#534650','#2c2837']
    const lobes=[[-19,6,12],[19,5,12],[-13,-11,14],[10,-12,16],[7,10,15],[-7,1,16]]
    for(const [x,y,r] of lobes) dot(x,y,r,colors[2],colors[2],2)
    for(const [x,y,r] of lobes) {
      const g=ctx.createRadialGradient(x-.26*r,y-.5*r,1,x,y,r*1.2)
      g.addColorStop(0,colors[0])
      g.addColorStop(.56,colors[1])
      g.addColorStop(1,colors[2])
      dot(x,y,r,g,null)
    }
  },1.5)
}

function firePlume(fire,steam) {
  const {t,heat}=fire
  const power=steam?fire.steam:heat
  if(power<=0) return
  const duration=steam?1.26:2.7
  for(let i=0;i<9;i++) {
    const f=(t/duration+i/9)%1
    if(f*duration>t) continue
    const drift=steam?Math.sin(i*15)*36:67*f+16*Math.sin(5*f+2*t)
    const x=drift*f+Math.sin(i*3.4+f*6)*(steam?12:19)
    const y=steam?-8-f*99:-34*heat-f*186
    local(x,y,()=>{
      const scale=(steam?.25:.46)+f*(steam?.65:1.18)
      ctx.globalAlpha=power*Math.sin(f*Math.PI)*(steam?.62:.87)
      ctx.rotate(.41*Math.sin(i*9)+f*(i%2?-1:1))
      ctx.scale(scale,scale*.92)
      smokeBrush(steam)
    })
  }
}

// Draw each colour band as one continuous silhouette. Waves travel from the hot base to the curling tips.
const flameLobes=[[-22,13,60,-11],[-10,19,87,1],[4,21,111,14],[20,12,71,13],[1,21,47,-12]]
function flameBand(t,scale,fill,edge) {
  ctx.beginPath()
  const right=[]
  for(const [x,r,h,lean] of flameLobes) {
    const a=t*(5+h*.027)+x
    const height=h*scale*(1+.14*Math.sin(a*.84)+.08*Math.sin(a*1.6))
    const base=x*(.38+.62*scale),width=r*(.43+.57*scale)
    const foot=4-base*base*.017
    for(let i=0;i<=18;i++) {
      const f=i/18,wave=a-f*6.2
      const u=base+scale*f*(lean+14*Math.sin(wave)+5*Math.sin(1.7*wave+1.2)+4*Math.sin(t*4.3))
      const v=foot-height*f
      const w=width*(1-f)*Math.min(1,Math.sqrt(9*f))*(1+.21*Math.sin(wave+2))
      right[i]=u+w
      if(i) ctx.lineTo(u-w,v)
      else ctx.moveTo(u,v)
    }
    for(let i=17;i>=0;i--) ctx.lineTo(right[i],foot-height*i/18)
    ctx.closePath()
  }
  if(edge) {
    ctx.strokeStyle=edge
    ctx.lineWidth=2
    ctx.stroke()
  }
  paint(fill)
}

function drawPressFire(fire) {
  const {t,heat,x,y,z}=fire
  const pulse=.89+.07*Math.sin(t*14)+.04*Math.sin(t*23)
  if(heat>0) warmLight(x,y,z+.7,136,heat*pulse)
  local(...fire.point,()=>{
    firePlume(fire,false)
    if(heat>0) local(0,0,()=>{
      ctx.scale(Math.sqrt(heat),heat)
      ctx.globalAlpha=Math.min(1,heat*4)
      const glow=ctx.createRadialGradient(0,-29,4,0,-29,74)
      glow.addColorStop(0,'#fffa8a')
      glow.addColorStop(.5,'#ff95196b')
      glow.addColorStop(1,'#ff621100')
      rect(-74,-103,148,148,glow,null)
      oval(0,0,29,8,'#ff822282',null)
      flameBand(t,1,gradient(0,0,0,-115,'#ffb211','#ff5e0b','#e53013'),'#a2331b')
      flameBand(t+.05,.72,gradient(0,0,0,-86,'#fff584','#ffca1c','#ff8313'))
      flameBand(t+.09,.38,gradient(0,0,0,-51,'#fffef2','#fff694','#ffe134'))

      // Embers lift out of the plume, cool and disappear before their next cycle.
      for(let i=0;i<22;i++) {
        const f=(t*(.69+(i%5)*.12)+i*.618)%1
        const u=Math.sin(i*37)*(22+f*28)+f*(20+11*Math.sin(i+f*6))
        const v=-15-f*(91+i%7*14)
        const r=Math.sin(f*Math.PI)
        const end=u+Math.sin(i+f*6)*3*r
        line([u,v,end,v-6*r],'#ff6a1e97',2.6*r+.08)
        dot(end,v-6*r,r*1.5,f<.53?'#fffeaa':'#ffb334',null)
      }
    })
    if(fire.steam) {
      firePlume(fire,true)

      // Droplets rebound from the die and fall under gravity.
      for(let i=0;i<13;i++) {
        const f=(t*2.7+i*.618)%1
        ctx.globalAlpha=fire.steam*(1-f)
        dot(f*Math.sin(i*7)*34,55*f*f-f*(34+12*Math.sin(i)),1.6,'#edffff',null)
      }
    }
  })
}

// Water follows a ballistic arc. The hand extinguisher sends a short, expanding fan of foam.
function suppressionJet(fire,u,v) {
  const {t,localCrew,front,tail,point:[x,y]}=fire
  if(front<=tail) return
  const arc=localCrew?0:145
  const aim=x+5*Math.sin(t*5)
  const point=f=>[u+(aim-u)*f,v+(y-v)*f-4*arc*f*(1-f)]
  if(!localCrew) {
    const stream=[]
    for(let i=0;i<=24;i++) stream.push(...point(tail+(front-tail)*i/24))
    line(stream,'#4797bb9c',5)
    line(stream,'#e5faffed',2)
  }
  for(let i=0;i<36;i++) {
    const f=(t*1.65+i/36)%1
    if(f>front||f<tail) continue
    const [a,b]=point(f)
    const spread=f*(localCrew?13:5)
    dot(a+spread*Math.sin(i*12),b+spread*Math.cos(i*17),localCrew?1+4*f:1.6,localCrew?'#fff9e6aa':'#d7f4ffe5',null)
  }
}
