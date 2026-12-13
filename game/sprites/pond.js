'use strict'

// The pond has a shallow swimming cove, a steep wooded bank and a gravel spit by the pier.
const pondEdge='M-208 -7 C-224 -39 -171 -49 -135 -54 C-83 -59 -106 -94 -39 -96 C29 -99 35 -77 76 -71 C123 -63 162 -76 180 -43 C188 -26 230 -20 214 10 C193 46 154 33 131 61 C112 87 73 85 44 79 C-1 67 -8 104 -74 93 C-113 87 -112 59 -144 52 C-197 42 -228 20 -208 -7Z'

function pondShallows(winter,closed) {
  const rand=randomStream(38)
  const shore=new Path2D(pondEdge)
  coachwork('M-236 -18 Q-216 -91 -164 -100 Q-128 -110 -66 -88 L-97 -10 L-187 4Z',
    gradient(-158,-100,-144,-46,winter?'#effbff':'#e6c87d',winter?'#cce2e0':'#fff0ad'),null)
  for(const [w,color] of [[36,winter?'#f8fbff':'#8ba949'],[25,winter?'#bdcbc7':'#aa854d'],[19,winter?'#dae7df':'#eed47e']]) {
    ctx.strokeStyle=color
    ctx.lineWidth=w
    ctx.stroke(shore)
  }
  const water=closed?['#405029','#788c26','#a2bb37','#cfdb60']:['#20576a','#16848f','#39b7ac','#8bd8b2']
  ctx.fillStyle=gradient(0,-95,0,95,...(winter?['#8db4c5','#c6e7ea','#e5f6ef']:water))
  ctx.fill(shore)
  ctx.save()
  ctx.clip(shore)
  for(const [w,color] of [[34,'#c7e37c33'],[19,'#fff09334'],[7,'#fffbb870'],[2,'#f8fce8']]) {
    ctx.strokeStyle=winter?'#f9ffff57':color
    ctx.lineWidth=w
    ctx.stroke(shore)
  }

  // Fragment the reflections of trees and sky into little horizontal strokes.
  for(let i=0;i<630;i++) {
    const x=rand()*444-222,y=rand()*194-98
    const shadow=Math.sin(x*.04)*16-y>34+rand()*27
    const color=shadow?'#0c434d52':i%4?'#ecfff946':'#0b658735'
    oval(x,y,rand()*13+.6,rand()*1.47+.28,color,null)
  }
  if(winter) for(const [x,y] of [[-60,-40],[110,12],[-143,26],[4,24]]) {
    line([x-42,y+32,x+12,y,x-5,y-7,x+32,y-28],'#79a8bd',1)
    line([x-44,y+32,x+11,y-1,x-5,y-8,x+32,y-29],'#f4ffff',2)
    line([x-14,y+15,x+5,y+22,x+32,y+13],'#fff',1.4)
  }
  ctx.restore()

  // Scatter pebbles along the actual contour so that no two clumps are evenly spaced.
  ctx.lineWidth=15
  const matrix=ctx.getTransform()
  for(let i=0;i<1700;i++) {
    const x=rand()*460-230,y=rand()*220-110
    const p=matrix.transformPoint({x,y})
    if(!ctx.isPointInStroke(shore,p.x,p.y)) continue
    const w=.7+rand()*3.4
    oval(x,y,w,w*.58,i%3?'#ac8c63':'#fff6dd',null)
  }
  if(!winter) for(let i=0;i<150;i++) {
    const a=2*Math.PI*rand(),x=235*Math.cos(a),y=112*Math.sin(a)
    if(x< -100&&y<0||x>94&&y< -40) continue
    const h=3+rand()*8
    line([x-4,y-h*.78,x,y,x+2,y-h],'#668533',1.8)
    if(i%3===0) dot(x+2,y-h,1.85,i%2?'#fff5cf':'#f6ae22',null)
  }
  for(const [x,y] of [[-192,29],[-76,-90],[148,51],[51,85],[-139,55],[209,-21],[85,-73]]) {
    for(let i=0;i<5;i++) {
      const u=x+rand()*38-18,v=y+i*2,w=4+rand()*11
      oval(u+4,v+2,w*1.13,w*.35,'#454e375e',null)
      oval(u,v-w*.35,w,w*.65,gradient(0,v-w,0,v,winter?'#fff':'#ffe6b1','#b6ad91','#747864'),'#4b5348',1.1)
      line([u-w*.68,v-w*.6,u-w*.28,v-w*.9,u+w*.18,v-w*.84],winter?'#fff':'#eee5bb',1.45)
    }
  }
  if(!winter&&!closed) for(const [x,y] of [[-170,15],[151,16],[47,-53],[87,58],[-57,69]]) {
    for(let i=0;i<7;i++) {
      const u=x+rand()*36-18,v=y+rand()*14-7,w=3+rand()*7
      oval(u,v+1,w,w*.45,'#215755',null)
      oval(u,v-1,w,w*.45,i%2?'#80ad36':'#aed452','#32623e',.95)
      line([u-w,v-2,u,v-1,u-w+1,v+1],'#557d46',.8)
    }
    for(const a of [-2,-1,0,1,2]) {
      oval(x+a*2,y+Math.abs(a)-4,2.1,4.2,'#ffe7e8','#bd7490',.7)
    }
    oval(x,y-2,3.8,1.8,'#ffc429',null)
  }
  pondJetty(winter)
}

function pondJetty(winter) {
  local(156,-67,()=>{
    const post=(x,y)=>{
      const [u,v]=iso(x,y)
      oval(u,v+5,9,3.5,'#244a596e',null)
      rect(u-4.5,v-21,9,26,gradient(u-5,0,u+5,0,'#dfa05a','#885835','#4b392e'),ink,1)
      oval(u,v-21,4.5,2.8,winter?'#fff':'#ffce87',ink,1)
      for(const h of [13,15]) line([u-4,v-h,u,v-h+1,u+4,v-h],'#eed49a',1.4)
    }
    floor(0,0,0,()=>rect(-27,-41,61,143,'#153f4d61',null))
    for(const y of [-.6,.6,1.86]) post(-.5,y)
    for(const x of [-.43,.34]) block(x,-.78,.04,.12,2.8,.14,wood,'#4e372d',1.2)
    for(let j=0;j<13;j++) {
      const y=j*.22-.82
      block(-.52,y,.18,1.08,.213,.067,wood,'#604633',1)
      tile(-.52,y,.25,1.08,.213,winter?'#ddeaf0':j%2?'#f6c577':'#ffdd9e','#725338',1)
      for(const x of [-.42,.4]) dot(...iso(x,y+.1,.26),1.1,'#674738',null)
      line([...iso(-.25,y+.11,.26),...iso(.17,y+.11,.26)],'#af8152',.8)
    }
    for(const y of [-.6,.6,1.86]) post(.53,y)
  })
}

// A striped parasol and two towels mark the bathing beach, just clear of the reeds.
function bathingBeach() {
  oval(18,7,43,17,'#4c454750',null)
  for(const [x,y,tint] of [[-34,2,'#30968d'],[29,-21,'#e7653c']]) {
    floor(...unproject(x,y),0,()=>{
      rect(-15,-21,31,42,tint,'#463635',1)
      for(const v of [-16,-12,11,15]) line([-14,v,15,v],'#fffae5',2)
      for(let i=-13;i<15;i+=4) line([i,21,i,24],'#ffecd6',1.6)
    })
  }
  limb([0,2,0,-69],'#e7c68b',2.2)
  coachwork('M-41 -50 Q-33 -72 0 -73 Q34 -72 41 -50 Q32 -46 23 -48 Q12 -43 0 -46 Q-15 -43 -23 -48 Q-34 -46 -41 -50Z','#d93832')
  for(const k of [-1,1]) {
    ctx.save()
    ctx.scale(k,1)
    coachwork('M0 -73 Q23 -70 34 -49 Q29 -47 23 -48 Q20 -46 15 -46 Q10 -68 0 -73Z','#fff2c9',ink,1.1)
    coachwork('M0 -46 Q8 -41 15 -46 L15 -40 Q6 -35 0 -40Z','#b43730',ink,1)
    coachwork('M15 -46 Q20 -46 23 -48 Q29 -47 34 -49 L34 -43 Q24 -37 15 -40Z','#ffdeac',ink,1)
    ctx.restore()
  }
  dot(0,-73,3,'#ffb239',ink,1.25)
  for(const k of [-1,1]) local(6+k*4,7,()=>{
    oval(0,0,3.4,6.8,'#bf4534',ink,.8)
    line([-2,-1,0,-4,2,-1],'#ffe5ba',1.2)
  })
}

function pondRipple(x,y,t,r) {
  const f=t%1
  ctx.save()
  ctx.globalAlpha*=1-f
  oval(x,y,r*(.4+f),r*(.13+.35*f),null,'#f3ffff',1.55)
  ctx.restore()
}

// A twitch of the float runs up the line to the tip of the cane.
function pondAngler(t) {
  const bite=Math.max(0,Math.sin(t*.84)-.84)*6
  const tug=bite*(.7+.3*Math.sin(t*21))
  const tx=-3+Math.sin(t)*3,ty=8+Math.sin(t*3)*2+tug*5
  pondRipple(tx,ty,t*.9,12+tug*12)
  line([tx,ty,tx,ty-10+tug*7],'#fffddd',2.8)
  dot(tx,ty-8+tug*7,2.5,'#ef392c','#67281e',.85)
  local(84,-31,()=>{
    oval(6,1,22,6,'#51362080',null)
    for(const k of [-1,1]) {
      limb([k*4,-3,-12+k*4,4,-12+k*4,17],'#3e5e62',7.4)
      oval(-15+k*4,17,7,3.7,'#533d34')
    }
    coachwork('M-11 -7 Q-13 -21 -7 -28 Q2 -32 10 -24 L13 -5 Q6 3 -9 -1Z','#67803f')
    rect(2,-13,9,8,'#b49752',ink,1.1,1.5)
    line([2,-11,11,-11],'#e7c66f',1.5)
    local(-2,-34,()=>{
      ctx.rotate(-tug*.28)
      dot(-2,0,10.6,'#ffbb7a')
      oval(-12,1,3.4,2.6,'#f5a570',ink,1.2)
      dot(-8,0,1.45,ink,null)
      coachwork('M-12 5 Q-8 9 -3 3 Q-1 3 6 -4 Q12 11 1 13 Q-10 14 -12 5Z','#f3e7d4',ink,1.2)
      line([-9,7,-6,8,-4,7],'#625446',1)
      dot(4,1,3,'#ffba80',ink,1.1)
      coachwork('M-16 -5 L-10 -10 Q-11 -19 0 -16 Q10 -18 10 -9 L15 -4 Q3 1 -16 -5Z','#808547')
      line([-9,-9,0,-7,9,-8],'#493a2b',3)
      line([6,-7,14,-20],'#f7ddb3',2.35)
      dot(13,-18,2.3,'#eb4a2d',ink,.6)
    })
    const tip=-75+5*tug,h=-68-tug*13+1.6*Math.sin(t*2)
    const hand=-17-6*tug
    line([tip,h,-79,h*.36-1,tx-84,ty+24],'#edffeba8',1.3)
    const pole=[-4,-9,-18,hand,-47,h*.74,tip,h]
    line(pole,ink,3.3)
    line(pole,'#ffcd70',1.6)
    dot(-11,hand+6,3.9,'#667985',ink,1.2)
    limb([2,-21,0,-11,-16,hand],'#f7dcaa',5.7)
    dot(-16,hand,4.1,'#ffbe86')
    rect(12,-5,14,13,'#819bab',ink,1.2,3)
    oval(19,-5,7,3,'#254556','#e4ede6',1.5)
    oval(19,-5,6,9,null,ink,1)
  })
}

// One swimmer paddles across the cove while a second one bobs in a striped swim ring.
function pondSwimmer(t,ring) {
  const a=t*.41,stroke=Math.sin(t*4.2)
  const x=ring?-65+10*Math.sin(a):-8+54*Math.sin(a)
  const y=ring?-23+7*Math.cos(a):33+7*Math.cos(a)
  const skin=ring?'#bd7553':'#ffc18d',cap=ring?'#fbcd33':'#d73343'
  pondRipple(x,y,t*.82,27)
  local(x,y+stroke*1.6,()=>{
    ctx.scale(ring||Math.cos(a)>0?1:-1,1)
    oval(0,1,25,7,'#1263777d',null)
    if(ring) oval(0,-3,23,9,'#fff6d8',ink,1.3)
    const lift=ring?7:2
    limb([6,-lift,12,-lift-3,19,-2-stroke*3],skin,4.2)
    oval(0,-lift,11,7,cap,ink,1.35)
    local(1,-lift-10,()=>{
      ctx.rotate(stroke*.09)
      oval(1,0,10,10.6,skin)
      dot(-6,2,2.7,skin,ink,1)
      oval(11,2,2.8,2,skin,ink,1.15)
      coachwork('M-9 2 Q-15 -12 0 -13 Q10 -13 12 -5 Q-2 -7 -9 2Z',cap,ink,1.25)
      line([-7,-5,-3,-9,2,-10],'#fffae7',1.8)
      if(ring) {
        dot(-8,-8,4,'#fffae7',ink,.8)
        dot(-8,-8,1.7,'#d33e36',null)
      }
      oval(7,-1,1.25,1.8,ink,null)
      line([4,5,6,7,9,6],ink,1.2)
    })
    if(ring) {
      coachwork('M-23 -4 Q0 8 23 -4 L23 1 Q23 10 0 11 Q-23 10 -23 1Z','#f5542b')
      for(const u of [-12,8]) line([u,1,u-1,8],'#fff4c9',6)
    }
    const reach=ring?0:stroke*13
    limb([-7,-lift-1,-14+reach*.34,-lift+3,-18+reach,2-stroke*5],skin,4.5)
    for(let i=0;i<5;i++) {
      const f=(t*1.6+i*.21)%1
      dot(-14+reach-f*14,4-42*f*(1-f),1.9-f,'#e6ffff',null)
    }
    line([-23,4,-9,5,1,4,10,6,21,4],'#defffe',1.7)
  })
}

function pondReeds(winter) {
  const rand=randomStream(781)
  for(const [x,y] of [[-194,-23],[-152,45],[-102,-70],[-57,96],[28,78],[112,73],[190,29],[198,-22]]) {
    for(let i=0;i<12;i++) {
      const a=x+rand()*40-20,b=y+rand()*11-5,k=rand()*11-5
      const h=12+rand()*24
      const c=winter?'#ac9959':'#507826'
      line([a-6,b-h*.39,a,b,a+k,b-h],c,1.8)
      line([a+1,b,a+5,b-h*.65],winter?'#fffbd9':'#c3d44a',1.7)
      if(i%3===0) line([a+.75*k,b-.75*h,a+k,b-h],'#82432b',4.1)
    }
  }
}

// The blades alternate between a long glide and a push. Both loops stay inside the shoreline.
function pondSkater(t,redCoat) {
  const phase=t*(redCoat?.65:.52)
  const u=(redCoat?-79:67)+Math.sin(phase)*48
  const v=(redCoat?-13:26)+Math.sin(phase*2)*17
  const dir=Math.cos(phase)>0?1:-1
  const coat=redCoat?'#c73c32':'#286e96',scarf=redCoat?'#ffd548':'#ef7339'
  const stride=Math.sin(t*5)
  local(u,v,()=>{
    ctx.scale(dir*.88,.88)
    oval(4,2,20,5,'#16465d52',null)
    for(const k of [-1,1]) {
      const push=Math.max(0,k*stride)
      const x=k*4-15*push,y=k*2-push*9
      limb([-2,-25,x*.4+3,-16,x,y-6],'#354360',6.3)
      line([x-6,y,x+6,y,x+9,y-2],ink,2.7)
      line([x-6,y,x+6,y,x+9,y-2],'#eefbff',1.3)
      oval(x+2,y-4,7,3.8,'#894428',ink,1.35)
      if(push>.6) for(let i=0;i<4;i++) dot(x-10-3*i,y-i*push,1.33,'#fff',null)
    }
    local(-2,-24,()=>{
      ctx.rotate(.21+.11*stride)
      limb([6,-13,16,-7,23,-12+stride*7],coat,6.1)
      dot(24,-12+stride*7,4.2,scarf,ink,1.1)
      coachwork('M-13 1 L-9 -18 Q-3 -23 7 -19 L12 1 Q0 5 -13 1Z',coat)
      line([6,-15,8,1],'#ffffda',1.3)
      const tip=-17+4*Math.sin(t*5)
      limb([-3,-18,-17,-22,-29,tip,-37,tip-5],scarf,4.5)
      rect(-10,-23,20,7,scarf,ink,1.3,3)
      limb([-7,-16,-15,-9,-22,-8-stride*7],coat,6.6)
      dot(-23,-8-stride*7,4.2,scarf,ink,1.1)
      dot(2,-30,10.6,'#ffc28a')
      dot(12,-29,2.4,'#ffb478',ink,1)
      oval(8,-31,1.3,1.9,ink,null)
      line([5,-26,7,-24,10,-26],ink,1.3)
      dot(1,-41,10.2,coat)
      rect(-11,-40,24,5.7,scarf,ink,1.2,3)
      dot(0,-52,4.7,'#fffada')
    })
  })
}

// A brass nozzle on a striped float, fed from the pump at the end of the pier.
function pondAerator(t) {
  pondRipple(0,1,t*.74,37)
  local(0,Math.sin(t*4)*1.3,()=>{
    oval(0,4,19,7,'#112e4561',null)
    oval(0,0,17,7,gradient(0,-6,0,7,'#ffe97f','#ff6b20','#ad3921'))
    oval(0,-3,16,6,'#ffb835',ink,1.3)
    for(const k of [-1,1]) {
      line([k*10,-6,k*13,-2,k*13,2],'#fff4cd',3)
      dot(k*6,-1,1,ink,null)
    }
    oval(0,-4,9,4,'#224c5c')
    rect(-4,-13,8,10,gradient(-4,0,4,0,'#a85b25','#ffef9f','#ba7138'),ink,1.25,2)
    oval(0,-13,6,2.4,'#ffde87',ink,1.1)

    // Each droplet follows the same arc as the jet below it.
    const jets=reducedDetail()?4:10
    for(let i=0;i<jets;i++) {
      const side=i%2?1:-1,r=side*(15+13*Math.sin(i*2.7+t*.7))
      const h=21+5*Math.sin(i*5+t*4),u=(t*1.35+i*.21)%1
      const y=f=>-13+13*f-4*h*f*(1-f)
      line([0,-13,r*.12,y(.12),r*.24,y(.24)],i%3?'#98eff5':'#fff',1.8)
      dot(u*r,y(u),1.6,'#fbfff7','#49c0d0',.6)
      if(u>.84) oval(r,1,5*(u-.8)*6,1.4,null,'#fffada',1.2)
    }
  })
}

// Two lengths of weighted hose run back to the mechanic and the inspector on the jetty.
function pondCrew(t) {
  for(const [x,y] of [[-66,-36],[31,22]]) {
    const hose='M92 -38 Q67 -12 '+x+' '+y
    coachwork(hose,null,'#123e4bc4',4.6)
    coachwork(hose,null,'#4e8d8c',1.55)
    local(x,y,()=>pondAerator(t+x+100))
  }
  local(156,-67,()=>{
    person(8,0,-.32,t,-1,'notes',0,0,.25,1)
    person(6,0,.7,t,-1,'repair',0,.5+.48*Math.sin(t*5),.25,2,true)
    at(0,1.53,.25,()=>{
      oval(1,1,17,6,'#553b295e',null)
      limb([-11,-1,-11,-13,-6,-17,9,-17,13,-13,13,0],'#dca437',2.4)
      oval(3,-7,11,8,gradient(0,-16,0,1,'#aedfcc','#397069'))
      dot(-6,-6,6,'#ca4d29')
      dot(-6,-6,2.4,'#ffda79',ink,1)
      for(let i=0;i<3;i++) line([3+i*2,-10,3+i*2,-4],ink,1.2)
    })
  })
}

// Reuse the silhouette and spray on the business strip at icon scale.
function pondIcon() {
  const icon=document.createElement('canvas'),original=ctx
  icon.width=93
  icon.height=81
  setup(icon.getContext('2d'))
  try {
    local(46,57,()=>{
      ctx.scale(.19,.19)
      coachwork(pondEdge,gradient(0,-88,0,90,'#16718d','#85dfc7'),ink,9)
      ctx.scale(7,7)
      pondAerator(.35)
    })
  } finally {setup(original)}
  return icon
}

function drawBathingPond(s,x,y,t,sky,enqueue) {
  const winter=sky.season===0,closed=s.mayor?.pondUntil>s.month
  const cleaning=closed&&s.mayor.appeal?.aeration!==undefined
  const progress=cleaning?pondProgress(s):0
  const title=cleaning?'Teichsanierung · '+Math.floor(progress*100)+' %':closed?'Teich gesperrt':winter?'Eisbahn':'Badeteich'
  if(!building) hitBox('mayor',x,y,-1.55,330,146,title,'Rathaus')
  at(x,y,0,()=>{
    // Blend two cached shores. Never create a new bitmap per percentage point.
    const shore=dirty=>cached('pond-'+winter+'-'+dirty,-245,-128,490,253,()=>pondShallows(winter,dirty),2)
    shore(closed)
    if(cleaning) {
      ctx.save()
      ctx.globalAlpha*=progress
      shore(false)
      ctx.restore()
    }
    if(winter||reducedDetail()) return
    for(let i=0;i<41;i++) {
      const a=i*13.7+t*.96,r=Math.sqrt(i/41)
      const u=Math.cos(i*3)*r*177+Math.sin(a)*8,v=Math.sin(i*3)*r*70
      const w=4+3*Math.sin(a*2)
      line([u-w,v,u,v+.64,u+w,v-.7],'#deffffad',1.3)
    }
  })

  // The rod and beach furniture share the district depth queue. Nobody swims at night or in a storm.
  const day=sky.night<.43&&sky.shower<.55
  if(closed) {
    enqueue(x+y-3.1,()=>harborWarning(x-3.3,y+.38,'mayor'))
    if(cleaning) enqueue(x+y+.6,()=>at(x,y,0,()=>pondCrew(t)))
    if(!winter) for(const i of [1,2,4,5,7]) {
      if(progress>=i/8) continue
      const a=x+Math.sin(i*3.6)*1.46,b=y+Math.cos(i*3.6)*1.72
      enqueue(a+b,()=>floatingDebris(s,a,b,i,'mayor'))
    }
  } else if(day) enqueue(x+y-1,()=>at(x,y,0,()=>{
    ctx.globalAlpha=Math.min(1,(.43-sky.night)*5,(.55-sky.shower)*5)
    if(winter) {
      pondSkater(t,true)
      pondSkater(t,false)
      return
    }
    pondAngler(t)
    if(sky.season===2) {
      local(-154,-76,()=>cached('parasol',-66,-80,135,125,bathingBeach,2))
      pondSwimmer(t,true)
      pondSwimmer(t,false)
    }
  }))
  enqueue(x+y+3.9,()=>at(x,y,0,()=>{
    cached('pond-reeds-'+winter,-232,-117,465,228,()=>pondReeds(winter),2)
  }))
}
