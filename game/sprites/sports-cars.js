'use strict'

const sportLacquer=[
  null,['#ffac72','#ea261e','#840f23'],['#f5ff8b','#aada28','#366019'],['#fff583','#ffb10c','#a84c12'],
  ['#bde7bd','#217b5c','#063b34'],['#b9efff','#2671c2','#183679'],['#ffffff','#dbe7f0','#697190'],
  ['#ffd07e','#ff660c','#9e1d13'],['#b474ca','#634077','#221831']
]

// Low roadsters, grand tourers and mid-engined wedges share the same ground plane as the chauffeur's car.
function sportsBody(car,paint=0) {
  const {style,make}=car,p=coachPoint
  const roadster=style==='open',classic=roadster||style==='gt'||style==='miura'
  const bull=make==='Lamborghini',redCar=make==='Ferrari'
  const wedge=style==='countach'||style==='diablo'||style==='testa'
  const sharp=style==='aventador'||style==='revuelto'
  const [light,mid,dark]=sportLacquer[paint]||(redCar?sportLacquer[1]:bull?sportLacquer[sharp?2:3]:sportLacquer[4])
  const l=classic?54:62,w=classic?25:28,axle=l-19
  const modena=style==='modena',diablo=style==='diablo'
  const nose=classic?21:sharp?13:modena?19:16
  const front=roadster?-10:classic&&!bull?-18:diablo?-34:wedge?-39:modena?-29:-34
  const back=roadster?20:bull?25:32
  const a=front+(roadster?7:classic?12:24),b=back-(bull?8:13),h=roadster?42:classic?48:44
  const glaze=gradient(...p(a,0,h),...p(front,0,24),'#161e32','#2c4e65','#769dac','#274356')
  const trim=classic?'#ffe9b7':'#162238'
  for(const x of [-axle,axle]) carTyre(x,6-w,false)

  // Swooping fenders rise above each wheel. A wide rear deck leaves the engine intake in sight.
  coachwork(`M${p(-l,8-w,nose)} Q${p(-l,-w,nose+3)} ${p(-axle,-w,29)}
    Q${p(0,3-w,24)} ${p(axle,-w,31)} Q${p(l,-w,32)} ${p(l,6-w,27)}
    L${p(l,w-6,27)} Q${p(l,w,30)} ${p(axle,w,31)} L${p(-axle,w,29)}
    Q${p(-l,w,nose+2)} ${p(-l,w-8,nose)}Z`,
    gradient(...p(-l,-w,nose),...p(-l,w,nose),mid,light,mid,mid,light,mid))
  for(const i of [-1,1]) {
    const wing=`M${p(3-l,i*19,nose)} Q${p(-axle,i*24,33)} ${p(front,i*22,27)}`
    coachwork(wing,null,dark,1.9)
    coachwork(wing,null,light,1.1)
    if(!classic) coachwork(`M${p(10-l,i*14,nose+3)} L${p(19-l,i*11,nose+7)} L${p(front,i*16,27)}Z`,dark,null)
  }
  if(style==='miura') {
    for(let i=back+3;i<l-4;i+=4) line([...p(i,-15,29),...p(i,15,29)],ink,2.9)
    for(const t of [-1,1]) for(let i=0;i<4;i++) line([...p(-38+i*2,8*t,26),...p(-38+i*2,14*t,28)],ink,1.3)
  } else if(classic) {
    for(const i of [-2,2]) line([...p(4-l,i,nose+1),...p(front,i,27)],'#ffeecb',2.2)
  } else {
    if(modena||style==='gtb') {
      coachwork(`M${p(back-8,-16,33)} L${p(l-6,-12,28)} Q${p(l,0,27)} ${p(l-6,12,28)} L${p(back-8,16,33)}Z`,glaze)
      for(const i of [-8,8]) line([...p(back,i,32),...p(l-10,i,30)],dark,4.7)
      line([...p(back,-12,33),...p(l-10,0,31)],'#c6eeff88',1.8)
    } else for(let i=back+3;i<l-4;i+=4) line([...p(i,-17,29),...p(i,17,29)],ink,2.4)
    for(const t of [-1,1]) line([...p(back,t*20,30),...p(l-3,t*20,28)],light,1.4)
  }
  coachFace(0,w,-1,()=>{
    coachwork(`M${-l} -8 L${-l} ${-nose} Q${-axle-6} -32 ${-axle} -30
      Q-9 -24 13 -27 Q${axle} -35 ${l} -27 L${l} -13 Q${l} -7 ${l-5} -7 H${5-l}Z`,
      gradient(0,-31,0,-6,light,mid,mid,dark,mid))
    line([7-l,-10,l-5,-10],trim,2.4)
    for(const x of [-axle,axle]) local(x,0,()=>{
      coachwork('M-14 -7 Q-14 -27 0 -27 Q14 -27 14 -7Z','#161420',ink,1)
      coachwork('M-15 -8 Q-14 -29 0 -29 Q14 -29 15 -8',null,light,1.4)
    })
    if(style==='miura') {
      coachwork('M10 -23 Q17 -28 24 -26 Q19 -23 18 -15Z',ink)
      for(let j=0;j<4;j++) line([12+j*2,-25,17+j,-17],mid,1)
    } else if(style==='testa') {
      coachwork('M-5 -14 L13 -25 L29 -27 L24 -14Z',ink)
      for(let j=0;j<5;j++) line([-17,-13-j*2.7,27,-14-j*2.7],mid,1.6)
    } else if(diablo||modena) {
      coachwork('M0 -10 Q13 -18 25 -17 L27 -12 Q20 -9 0 -10Z',ink)
      if(diablo) coachwork('M17 -26 Q37 -37 39 -30 L33 -26Z',ink,mid,1.3)
    } else if(!classic) {
      coachwork(bull?'M-12 -11 L19 -24 L28 -24 L23 -11Z':'M6 -11 Q9 -21 27 -24 L24 -15Z',ink,dark,1.4)
      line([-15,-11,11,-14,24,-22],light,1)
      if(wedge) coachwork('M17 -26 L25 -33 L36 -32 L30 -26Z',ink,mid,1)
    } else {
      for(let j=0;j<3;j++) line([-19+3*j,-22,-17+3*j,-17],ink,1.5)
      line([-17,-12,16,-12],trim,1.2)
    }
    coachwork('M-18 -26 L-15 -12 L9 -12 L15 -27',null,dark,1)
    rect(5,-26,7,2.2,trim,ink,.65,1)
    rect(l-4,-23,4,6,'#ed3520',ink,1,1)
  })
  for(const x of [-axle,axle]) carTyre(x,w,false)
  wireWheels(axle,w,0,!classic)

  // Tinted glass and leather bucket seats under a low roof or behind a small wind deflector.
  const A=p(a,-19,h),B=p(a,19,h),C=p(b,19,h),D=p(b,-19,h)
  const left=p(front,-23,27),right=p(front,23,27)
  if(roadster) {
    coachwork(`M${left} L${p(back,-18,27)} Q${p(back+7,0,27)} ${p(back,18,27)} L${right}Z`,'#361c26')
    for(const i of [-10,10]) coachFace(back-7,i,1,()=>{
      rect(-7,-38,14,10,'#b75537',ink,1.3,4)
      for(let j=-4;j<=4;j+=4) line([j,-36,j,-30],'#ffbd76',1)
    })
  }
  coachwork(`M${left} Q${p(a-3,-20,h)} ${A} L${B} L${right} Q${p(front-4,0,25)} ${left}Z`,glaze,ink,1.9)
  ctx.save()
  path([...left,...A,...B,...right])
  ctx.clip()
  ctx.globalAlpha*=.62
  coachSeats(...p((front+a)/2,0,27-(a-front)*carSlope*.5),1.04,false)
  poly([...left,...A,...B,...right],gradient(...A,...right,'#09233d','#31729593','#1a394f'),null)
  ctx.restore()
  for(const t of [-17,-12,13]) line([...p(front+2,t,28),...p(a,t+1,h-1)],'#e4faff88',t===-17?3:1.6)
  line([...p(front,-16,27),...p(front+3,4,28),...p(front,14,27)],ink,1.3)
  if(!roadster) {
    if(style==='gt') {
      coachwork(`M${D} Q${p(30,-19,44)} ${p(l-6,-20,29)} L${p(l-6,21,29)} Q${p(28,21,46)} ${C}Z`,mid)
      poly([...p(b+2,-15,h-2),...p(l-12,-15,32),...p(l-12,15,32),...p(b+2,15,h-2)],glaze,ink,1)
    }
    coachwork(`M${right} L${B} L${C} L${p(back+5,23,29)}Z`,mid)
    coachwork(`M${p(front+6,23,29)} L${p(a+1,20,h-2)} L${p(b-3,20,h-2)} L${p(back-2,23,30)}Z`,glaze)
    line([...p(b-6,20,h-2),...p(back-11,23,30)],ink,1.9)
    coachwork(`M${A} Q${p(a+3,-21,h+1)} ${D} L${C} L${B} Q${p(a-4,0,h+1)} ${A}Z`,gradient(...A,...C,mid,light,mid))
    if(style==='gt') {
      for(const t of [-2,2]) line([...p(a,t,h+1),...p(b,t,h+1)],'#fff5d5',2.2)
    } else if(sharp) poly([...p(a+3,-15,h+1),...p(b-2,-15,h+1),...p(b-2,15,h+1),...p(a+3,15,h+1)],glaze)
    else line([...p(a+2,-16,h+1),...p(b-3,-16,h+1)],'#ffedbc',1.5)
  }
  const mirror=front+8
  line([...p(mirror,24,28),...p(mirror,32,31)],ink,2.5)
  oval(...p(mirror,32,32),5,3.2,light,ink,1.2)

  // The Countach carries a high rear wing. Later cars replace the pop-up housings with LED blades.
  if(style==='countach'||style==='revuelto') {
    for(const i of [-16,16]) line([...p(l-8,i,29),...p(l-6,i,41)],ink,3.7)
    coachwork(`M${p(l-11,-30,42)} L${p(l,-29,42)} L${p(l-4,0,42)} L${p(l,29,42)} L${p(l-11,30,42)} L${p(l-14,0,42)}Z`,sharp?ink:mid)
  }
  coachFace(-l,0,1,()=>{
    coachwork(`M${-w+1} -10 Q${-w} ${-nose-1} ${-w+8} ${-nose} H${w-7} Q${w} ${-nose} ${w-1} -10 L${w-4} -6 H${4-w}Z`,
      gradient(0,-nose,0,-6,light,mid,dark))
    rect(-13,classic?-18:-12,26,classic?10:5,ink,classic?trim:ink,1,classic?5:1)
    if(classic) for(let j=-10;j<=10;j+=4) line([j,-16,j,-10],steel[1],1)
    else line([-26,-6,26,-6],ink,2.5)
    for(const t of [-1,1]) {
      if(!classic) line([16*t,-10,23*t,-11],ink,3)
      dot(17*t,-11,1.4,'#ffb749',null)
    }
  })
  for(const t of [-1,1]) {
    if(style==='miura') {
      local(...p(10-l,t*19,25),()=>{
        ctx.transform(1,-carSlope,1,carSlope,0,0)
        dot(0,0,6.6,ink)
        dot(0,0,5,carChrome(),ink,1)
        dot(-1,-1,2.5,'#fffada',null)
        for(let j=-2;j<=2;j++) line([5,j*2.7,9,j*3],ink,.85)
      })
    } else if(classic) headlamp(...p(4-l,t*19,23),5.8)
    else if(modena||style==='gtb') {
      const extent=modena?16:21
      const lens=gradient(...p(5-l,20*t,nose+3),...p(extent-l,20*t,26),steel[0],'#264761','#eefbff')
      coachwork(`M${p(4-l,t*17,nose+4)} Q${p(4-l,t*23,nose+7)} ${p(extent-l,t*24,27)}
        Q${p(13-l,t*14,nose+6)} ${p(4-l,t*17,nose+4)}Z`,lens,ink,1.1)
      dot(...p(8-l,t*20,nose+6),2.3,'#e9ffff',ink,1)
      if(!modena) for(let j=12;j<21;j+=3) dot(...p(j-l,t*22,19+.39*j),1,'#fff',null)
    } else if(wedge) {
      poly([...p(7-l,t*11,21),...p(15-l,t*12,25),...p(16-l,t*22,25),...p(7-l,t*22,21)],mid,dark,1.1)
      line([...p(1-l,t*14,15),...p(1-l,t*23,15)],'#fff6ca',2.1)
    } else {
      const strip=[...p(5-l,t*12,nose+2),...p(17-l,t*23,27),...p(6-l,t*22,nose+6)]
      poly(strip,ink,ink,2.5)
      line(strip,'#e1faff',1.7)
      if(sharp) line([...p(5-l,t*12,nose+2),...p(3-l,t*23,nose+2)],'#fffbd8',1.7)
    }
  }
  dot(...p(4-l,0,nose+2),1.7,gold[1],ink,.85)
}

// Paint the bays below the vehicles, then sort each body independently of the limousine and its driver.
function parkSportsCars(s,id,rank,sky,enqueue,capital) {
  const cars=sportsCollection(s,rank)
  for(const [index,car] of cars.entries()) {
    const {x,y,horizontal}=sportsBay(s,id,index,capital)
    if(!inDistrictView(x,y,145)) continue
    const w=horizontal?3:1.5,d=horizontal?1.5:3

    // A paved apron connects the bays to the road, including the works on the southern bank.
    if(id===3) tile(x-w/2-.1,y-d/2-.18,0,16-x+w/2+.1,d+.36,'#d7c8aa',null)
    else if(id===9) tile(x-w/2-.15,18.5,0,w+.3,y+d/2-18.3,'#d7c8aa',null)
    else if(id&&y<15) tile(x-w/2-.15,y-d/2-.1,0,w+.3,15-y+d/2+.1,'#d7c8aa',null)
    tile(x-w/2,y-d/2,.01,w,d,'#88827a','#fff2c0',2.4)
    tile(x-w/2+.065,y-d/2+.065,.02,w-.13,d-.13,null,'#ebbd5a',1.25)
    enqueue(x+y,()=>{
      at(x,y,0,()=>{
        ctx.scale(horizontal?-directorScale:directorScale,directorScale)
        const paint=id?(index?[7,3,2,8]:[5,1,6,1])[id%4]:0
        cached('sports-'+car.name+'-'+paint,-98,-98,196,158,()=>{
          floor(0,0,0,()=>rect(-31,-69,62,138,'#18162c6a',null,0,16))
          sportsBody(car,paint)
        },compactGraphics?2:3)
        const glimmer=Math.max(0,Math.sin(motionTime(s)*1.6+index*5+id))**36
        if(!reducedDetail()&&glimmer>.05) {
          ctx.globalAlpha*=glimmer*(1-sky.night)*(1-sky.shower)
          poly([-40,-46,-38,-38,-30,-36,-38,-34,-40,-27,-42,-34,-49,-36,-42,-38],'#ffffe8',null)
        }
      })
      const title='Sportwagen · '+car.name
      const detail=id?siteFor(plantAt(s,id)).name:'Zur Direktion'
      for(const offset of [-.85,0,.85]) {
        const hit=hitBox(id?'site:'+id:'office',x+(horizontal?offset:0),y+(horizontal?0:offset),-.32,65,68,title,detail)
        if(!id) hit.fold='possessions'
      }
    })
  }
}
