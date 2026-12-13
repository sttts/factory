'use strict'

// The same folded leaflet goes from the lunch break to Hilde. The ballot gets a pencil cross.
function unionLeaflet(s,face) {
  return {id:'leaflet',reverse:face<0,vote:s.refusal?.due>s.month,show:1,snap:0,tilt:.16}
}

function drawLeaflet(c) {
  if(c.reverse) ctx.scale(-1,1)
  turnProp(3,-2,.14,()=>slip(-11,-17,21,24,'#edb75d'))
  turnProp(2,-3,-.13,()=>{
    slip(-11,-18,22,25)
    rect(-9,-16,15,4,wine,null)
    for(const x of [-7,-2,3]) dot(x,-14,1.3,'#fffada',null)
    dot(6,1,4.2,c.vote?paperStock:wine,ink,.95)
    if(c.vote) {
      line([4,-1,8,3],wine,1.7)
      line([4,3,8,-1],wine,1.7)
    } else line([4,1,6,3,9,-2],paperStock,1.2)
  })
}

// Leave the delegate's red strike board legible. The two homemade ones change every few days.
const picketLines=['PRESSE STILL./WIR NICHT.','KEIN ABRIEB./BITTE SEHR.','WIR SPAREN/JETZT STROM.','LOHN AUF EIS./WIR AUCH.']
function picketCue(s,w) {
  const a=w.agent
  const i=picketFront.findIndex(([x,y])=>a.x===x&&a.y===y)
  if(i<0||i>2) return
  const quiet=reduceEffects||problemReducedMotion()
  const day=Math.max(0,s.time-(s.strikeSince??s.month)*MONTH)
  const turn=Math.floor(day/5)
  const wind=quiet?0:Math.sin(motionTime(s)*2.1+w.serial)
  const line=i?picketLines[(turn+(i-1)*2)%picketLines.length]:'STREIK'
  return {id:'placard',reverse:a.face<0,show:1,snap:0,tilt:wind*.08,wind,quiet,line}
}

function drawPlacard(c) {
  if(c.reverse) ctx.scale(-1,1)
  const banner=c.line==='STREIK',w=banner?37:49
  ctx.rotate(c.wind*.042)
  limb([0,8,0,-65],'#b76828',3.3)
  line([-1,-6,-1,-61],'#ffe096',1)
  local(0,-77,()=>{
    ctx.rotate(banner?-.035:.025)
    poly([-w,-18,w-5,-18,w,-12,w,19,-w+1,19],wood[2],ink,1.9)
    poly([-w,-18,w-5,-18,w,-12,w,16,-w,17],banner?wine:paperStock,ink,1.35)
    poly([w-5,-18,w,-12,w-5,-12],'#f4af53',ink,.8)
    for(const x of [-w+3,w-3]) dot(x,12,1.25,steel[0],ink,.85)
    if(banner) rect(-w+3,-15,2*w-7,28,null,'#ffb666',1,2)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='900 '+(banner?17:13)+'px Trebuchet MS,sans-serif'
    const lines=tr(c.line).split('/')
    for(const [i,line] of lines.entries()) {
      ctx.fillStyle=banner?paperStock:i?wine:ink
      ctx.fillText(line,0,banner?0:i?7:-7,w*2-10)
    }
  })
}
