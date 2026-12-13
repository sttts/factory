'use strict'

// Half lengths are in projected pixels. Car bodies, axles and wheel tracks use the same units as the director's car.
const coachModels={
  woodie:  {paint:['#ffc878','#993b25','#501c22'],length:57,axle:38,roof:59,wood:true,rack:true},
  splitBus:{paint:['#abf9ef','#148b87','#104257'],length:57,axle:35,roof:69,bus:true,split:true},
  spyder:  {paint:['#b8e4fa','#3b97c8','#143869'],length:49,axle:33,open:true},
  surfBus: {paint:['#ffd775','#eb6230','#85302d'],length:57,axle:35,roof:69,bus:true,split:true,surf:true},
  tourer:  {paint:['#ffafb1','#c01e42','#621638'],length:55,axle:36,roof:51,fast:true},
  estate:  {paint:['#ffdc83','#dc7523','#732f24'],length:57,axle:38,roof:57,rack:true},
  jeep:    {paint:['#d4e5a1','#64824a','#263d36'],length:49,axle:33,roof:64,offroad:true},
  taxi:    {paint:['#fffbdd','#e9c997','#87644b'],length:61,axle:42,roof:56,taxi:true},
  rally:   {paint:['#ffffff','#dfe7ed','#485576'],length:56,axle:38,roof:51,fast:true,rally:true},
  minivan: {paint:['#b1ceff','#4c70aa','#243363'],length:63,axle:41,roof:65,bus:true,round:true},
  roadster:{paint:['#94ead1','#108068','#092f34'],length:50,axle:34,open:true,round:true},
  suv:     {paint:['#ff9b81','#a32635','#471534'],length:61,axle:42,roof:64,round:true,offroad:true},
  hybrid:  {paint:['#aeebfe','#168ca7','#1b365e'],length:59,axle:40,roof:55,round:true,fast:true},
  cityCab: {paint:['#fff99b','#ffb615','#b15510'],length:61,axle:42,roof:57,round:true,taxi:true},
  camper:  {paint:['#bae6ac','#549388','#213e4d'],length:63,axle:42,roof:70,bus:true,round:true,rack:true},
  eBus:    {paint:['#c9ffe3','#26baae','#135571'],length:62,axle:42,roof:68,bus:true,round:true,led:true}
}

function coachPoint(a,b,h=0) {
  return [a+b,(b-a)*carSlope-h]
}
function coachFace(a,b,side,draw) {
  local(...coachPoint(a,b),()=>{
    ctx.transform(1,side*carSlope,0,1,0,0)
    draw()
  })
}

// Spokes rotate in the plane of the wheel. The chrome highlight stays on the sunlit side.
function wireWheels(axle,side,spin,sports=false) {
  for(const a of [-axle,axle]) local(...coachPoint(a,side,12),()=>{
    ctx.transform(dx/unit,-.5,0,1,0,0)
    dot(0,0,7.9,sports?'#202337':'#495463',steel[0],.9)
    if(sports) rect(-6,-3.5,3.8,7,'#ef4a27',null,0,1)
    ctx.rotate(spin)
    const n=sports?5:9
    for(let i=0;i<n;i++) {
      ctx.rotate(2*Math.PI/n)
      poly([-.85,1,-1.7,7,.2,7,1.1,1],sports?'#ffe9a7':'#eff8ff',null)
    }
    dot(0,0,2.1,sports?'#edb746':'#bdcfdb',ink,.8)
  })
}

// A tiny portrait sits behind the windscreen. Empty, parked cars show stitched seats instead.
function coachSeats(x,y,scale,driver) {
  local(x,y,()=>{
    ctx.transform(scale,scale*carSlope,0,scale,0,0)
    for(const seat of [-10,10]) {
      rect(seat-6,-15,12,16,'#643e35',ink,1,3)
      for(let j=-3;j<=3;j+=3) line([seat+j,-13,seat+j,-1],'#cc8957',.85)
      rect(seat-4,-19,8,6,'#a25c3b',ink,1,2)
    }
    if(driver) {
      ctx.save()
      ctx.transform(1,-carSlope,0,1,0,11*carSlope)
      coachwork('M4 0 Q4 -12 11 -12 Q18 -12 18 0Z',driver===1?'#2975aa':'#d55e4b',ink,1)
      oval(11,-15,5.1,6.6,'#ffcb94',ink,1)
      coachwork('M6 -14 Q3 -20 9 -22 Q17 -24 17 -16 L15 -14 L13 -18 Q10 -16 6 -17Z',driver===1?'#493228':'#a35b22',ink,.9)
      for(const i of [8.4,12.4]) dot(i,-14.5,.85,ink,null)
      line([8.8,-11.6,10.8,-11],ink,.85)
      ctx.restore()
    }
    oval(10,-4,6,4,null,ink,2.1)
    line([5,-5,10,-3,15,-5,10,-3,10,-.5],'#e8ddd3',.9)
    if(driver) for(const i of [4,16]) dot(i,-5,1.8,'#ffcb94',ink,.7)
  })
}

// Aluminium rails, a strapped leather suitcase or a waxed surfboard on the holiday cars.
function holidayRack(c,a,b) {
  const p=coachPoint,h=c.roof+5
  for(const u of [a,b]) {
    for(const i of [-17,17]) line([...p(u,i,h-6),...p(u,i,h)],ink,3)
    const rail=[...p(u,-24,h),...p(u,24,h)]
    line(rail,ink,4)
    line(rail,steel[0],1.7)
  }
  local(...p((a+b)/2,0,h+1),()=>{
    if(c.surf) {
      ctx.transform(1,-carSlope,1,carSlope,0,0)
      coachwork('M-65 0 Q-50 -14 48 -10 Q65 0 48 10 Q-50 14 -65 0Z','#fbd65a',ink,1.6)
      coachwork('M-62 0 Q-36 -6 53 -3 L53 3 Q-36 6 -62 0Z','#df4628',null)
      line([-61,0,56,0],'#fff4c2',1.8)
      for(const u of [a,b]) line([u-(a+b)/2,-11,u-(a+b)/2,11],ink,2.5)
      return
    }
    const w=Math.min(27,(b-a)*.57)
    const color=gradient(...p(-w,14,0),...p(w,14,10),...(c.round?['#334260','#558cbc','#264966']:['#743423','#b96330','#813317']))
    coachwork(`M${p(-w,-14,0)} v-10 l${2*w} ${-2*w*carSlope} l28 ${28*carSlope} v10 L${p(-w,14,0)}Z`,color)
    poly([...p(-w,-14,11),...p(w,-14,11),...p(w,14,11),...p(-w,14,11)],c.round?'#bddaf0':'#eea34d')
    line([...p(-w,-14,7),...p(-w,14,7),...p(w,14,7)],ink,1)
    for(const u of [a,b]) {
      const t=Math.sign(u-(a+b)/2)*(w-5)
      const strap=[...p(t,-15,12),...p(t,15,12),...p(t,15,0)]
      line(strap,ink,4)
      line(strap,'#ffdb8d',1.9)
      dot(...p(t,15,6),1.6,gold[1],ink,.85)
    }
    line([...p(-6,15,5),...p(-5,15,8),...p(5,15,8),...p(6,15,5)],ink,1.6)
  })
}

// Mirror the body on the other road, but keep the taxi sign and racing number readable.
function coachLetters(label,x,y,size,lane) {
  local(x,y,()=>{
    if(!lane) ctx.scale(-1,1)
    ctx.fillStyle=ink
    ctx.font='bold '+size+'px sans-serif'
    ctx.textAlign='center'
    ctx.fillText(label,0,0)
  })
}

// The cached paint and the night lights use the same body heights.
function coachShoulder(c) {return c.bus?39:c.offroad?37:c.open?29:33}
function coachNose(c) {return coachShoulder(c)-(c.offroad||c.split?0:c.round||c.open?7:3)}

// Chrome, wood strips, the fabric top and the shape of the cab distinguish cars even at district zoom.
function coachBody(c,lane) {
  const {paint:[light,base,dark],length:l,axle,roof:h,bus,split,round,offroad,open}=c
  const p=coachPoint,w=25,high=coachShoulder(c)
  const hood=split?-l:bus?10-l:open?-14:offroad?-23:round?-31:-26
  const rear=c.fast?l-12:c.taxi?l-23:l-5
  const a=hood+(split?3:round?23:offroad?5:13),b=rear-(c.fast?22:round?10:4)
  const chrome=round?'#b8def4':'#fff4c9',ivory='#fff4d9'
  const glass=gradient(...p(a,0,h||49),...p(hood,0,high),'#183146','#49758c','#a0d4db','#315471')
  const roofColor=offroad&&!round?'#857458':c.wood||split||c.led?ivory:base
  for(const x of [-axle,axle]) carTyre(x,5-w,false)

  // The bonnet curves into the wings. Leave room for tyre travel beneath the flared arches.
  const nose=coachNose(c)
  coachwork(`M${p(-l,-w+7,nose)} Q${p(-l,-w,high)} ${p(8-l,-w,high)}
    L${p(l-8,-w,high)} Q${p(l,-w,high)} ${p(l,5-w,high)}
    L${p(l,w-6,high)} Q${p(l,w,high)} ${p(l-6,w,high)}
    L${p(6-l,w,high)} Q${p(-l,w,nose)} ${p(-l,w-5,nose)}Z`,
    gradient(...p(-l,-w,high),...p(-l,w,high),base,light,base,light,base))
  for(const t of [-16,16]) line([...p(4-l,t,nose+1),...p(hood,t,high+.5)],light,1.3)
  coachFace(0,w,-1,()=>{
    coachwork(`M${-l} -17 Q${-l} ${-nose} ${6-l} ${-nose} Q${hood} ${-high-1} 0 ${-high}
      H${l-7} Q${l} ${-high} ${l} ${7-high} V-14 Q${l} -8 ${l-7} -8 H${7-l} Q${-l} -8 ${-l} -17Z`,
      gradient(0,-high,0,-8,light,base,base,dark,base))
    line([4-l,2-high,l-4,2-high],chrome,1.25)
    line([3-l,-12,l-4,-12],offroad?ink:dark,offroad?5:2)
    if(c.wood) {
      rect(6-l,3-high,l*2-12,14,'#884327','#f6c972',2,1.5)
      for(let j=6-high;j<16-high;j+=3) line([8-l,j,l-8,j+1],'#bf753b',1.2)
      for(let i=11-l;i<l;i+=23) line([i,3-high,i,17-high],'#f6c972',3)
    }
    if(split) for(let j=0;j<4;j++) line([l-18,7-high+j*2,l-6,7-high+j*2],ink,1)
    if(c.rally) {
      for(const [j,color] of ['#134285','#ed4325','#ffc844'].entries()) line([-30,-12-j*3,0,-12-j*3,16,-24-j*3,46,-24-j*3],color,3)
      dot(-2,-24,8,'#fffef2',ink,1)
      coachLetters('7',-2,-20,11,lane)
    }
    if(round) coachwork(`M${8-l} ${6-high} Q-16 ${15-high} ${l-10} ${3-high} L${l-12} ${7-high} Q-13 ${15-high} ${8-l} ${6-high}`,'#fffeef59',null)
    if(c.taxi) for(let j=0;j<2;j++) for(let i=-9;i<10;i++) rect(4*i,4-high+j*4,4,4,(i+j)%2?ivory:ink,null)
    if(bus) {
      for(const i of [-10,26]) line([i,1-high,i,-11],dark,1.2)
      line([-7,6-high,21,6-high],light,1.5)
      if(!split) rect(-3,4-high,7,3,steel[0],ink,.9,1)
    }
    if(bus||!round&&!open) line([4-l,-17,l-4,-17],split?ivory:ink,1.75)
    for(const t of [hood+2,open||c.fast?15:4,...(open||c.fast?[]:[rear-6])]) line([t,-high,t,-11],dark,1.1)
    for(const t of open||c.fast?[5]:[-5,rear-17]) rect(t,high>30?-27:-24,7,2.4,chrome,ink,.8,1)
    rect(l-5,4-high,5,10,'#ff4537',ink,1.15,1.6)
    for(const x of [-axle,axle]) local(x,0,()=>{
      coachwork('M-14 -8 Q-14 -28 0 -28 Q14 -28 14 -8Z','#171827',ink,1)
      coachwork('M-15 -9 Q-14 -29 0 -29 Q14 -29 15 -9',null,offroad?ink:light,offroad?3.7:1.55)
    })
  })
  for(const x of [-axle,axle]) carTyre(x,w,c.wood||split||open&&!round)

  // A rounded windscreen with two wipers and a split centre post on the early vans.
  if(open) {
    coachwork(`M${p(hood,-23,high)} L${p(21,-22,high)} Q${p(27,0,high)} ${p(20,22,high)} L${p(hood,23,high)}Z`,'#312637')
    for(const i of [-11,11]) coachFace(12,i,1,()=>{
      rect(-8,-36,16,7,'#cb7752',ink,1,3)
      rect(-5,-41,10,6,'#804430',ink,1,3)
    })
    for(let i=0;i<3;i++) line([...p(23+i*3,-19,high+1),...p(23+i*3,19,high+1)],dark,2)
  }
  const top=open?49:h
  const left=p(hood,-23,high),right=p(hood,23,high),A=p(a,-20,top),B=p(a,20,top)
  coachwork(`M${left} Q${A[0]-3} ${A[1]} ${A} L${B} L${right} Q${p(hood-2,0,high)} ${left}Z`,glass,ink,2.4)
  ctx.save()
  path([...left,...A,...B,...right])
  ctx.clip()
  coachSeats(...p(hood+(a-hood)*.45,0,high-(a-hood)*carSlope*.45),Math.min(1.16,(top-high+(a-hood)*carSlope)/22),c.axle%2+1)
  ctx.restore()
  if(split) line([...p(hood,0,high),...p(a,0,top)],ivory,2.5)
  for(const i of [-16,-12,16]) line([...p(hood+1,i,high+2),...p(a,i+2,top-2)],'#def9ff75',i===-16?3:1.5)
  for(const i of [-16,3]) line([...p(hood,i,high+1),...p(hood+1,i+12,high+3)],ink,1.3)
  if(open) {
    line([...A,...B],chrome,2)
    line([...p(21,-20,high+2),...p(21,20,high+2)],ink,3)
  } else {
    const C=p(b,20,h),D=p(b,-20,h),end=p(rear,23,high)
    coachwork(`M${right} L${B} L${C} Q${p(b+4,21,h)} ${end}Z`,roofColor)
    const glassBack=c.fast?b+7:rear-5
    const windows=gradient(...p(a,21,h),...p(a,21,high),'#152a3a','#345366','#6295a4','#263c4a')
    coachwork(`M${p(hood+5,23,high+2)} L${p(a+2,21,h-3)}
      L${p(b-3,21,h-3)} Q${p(b+2,21,h-3)} ${p(glassBack,23,high+2)}Z`,windows,ink,1.4)
    if(split) {
      line([...p(hood,23,high),...p(rear,23,high)],ivory,3)
      line([...p(hood,23,high-2),...p(rear,23,high-2)],dark,1.4)
    }
    const count=bus?4:c.fast?2:3
    for(let i=1;i<count;i++) {
      const t=a+(b-a)*i/count
      line([...p(t-4,23,high+3),...p(t-1,21,h-4)],'#d6f7ff8c',2)
      line([...p(t,23,high+1),...p(t,21,h-1)],ink,round?4:3)
      if(!round) line([...p(t,23,high+1),...p(t,21,h-1)],roofColor,1.5)
    }
    coachwork(`M${A} Q${p(a+3,-21,h+3)} ${D} Q${p(b+6,-18,h+3)} ${C} Q${p(b-2,21,h+2)} ${B} Q${p(a-4,0,h+3)} ${A}Z`,
      gradient(...A,...B,roofColor,split?'#fff':light,roofColor))
    line([...p(a+4,-17,h+1),...p(b-4,-17,h+1)],'#fff9e0ca',1.6)
    if(split) {
      for(const t of [-1,1]) for(let i=0;i<5;i++) {
        const u=a+6+(b-a-10)*i/5
        coachwork(`M${p(u,t*12,h+1)} L${p(u+11,t*12,h+1)} L${p(u+11,t*17,h+1)} L${p(u,t*17,h+1)}Z`,windows,ink,1)
      }
    }
    if(round&&!c.rack&&!c.taxi) {
      const tint=gradient(...A,...C,'#0f2338','#2e455f','#567781','#2b4254')
      coachwork(`M${p(a+4,-17,h+1)} L${p(b-6,-17,h+1)} L${p(b-6,17,h+1)} L${p(a+4,17,h+1)}Z`,tint,ink,1)
      for(const i of [-12,-7]) line([...p(a+7,i,h+1),...p(b-9,i+8,h+1)],'#e4faff73',i===-12?2.5:1.1)
    }
    if(c.taxi) local(...p((a+b)/2,0,h+1),()=>{
      ctx.transform(1,carSlope,0,1,0,0)
      rect(-13,-12,26,12,'#ffd748',ink,1.5,2.5)
      coachLetters('TAXI',0,-2.5,9,lane)
    })
    if(c.rack||c.surf) holidayRack(c,a+8,b-8)
    else if(c.rally) line([...p(l-6,-24,high+6),...p(l-6,24,high+6)],ink,5)
  }

  // Mirrors and the nose have separate outlines. Project every pair of lamps across the road.
  line([...p(hood+3,w,high),...p(hood+2,w+6,high+4)],ink,1.8)
  oval(...p(hood+1,w+7,high+5),4.6,3,light,ink,1.4)
  coachFace(-l,0,1,()=>{
    coachwork(`M-25 -18 Q-25 ${-nose} -19 ${-nose} Q0 ${-nose-3} 19 ${-nose} Q25 ${-nose} 25 -18 Q25 -8 19 -8 H-19 Q-25 -8 -25 -18Z`,
      gradient(0,-nose,0,-8,light,base,dark))
    if(split) {
      coachwork('M-23 -38 Q0 -33 0 -15 Q0 -33 23 -38Z',ivory,ivory,.8)
      dot(0,-27,6,ivory,ink,1.3)
      line([-4,-29,0,-23,4,-29],base,2)
    } else if(c.led) {
      rect(-22,-34,44,9,ink,ink,1,4)
      line([-20,-30,20,-30],'#dffffe',2.4)
      dot(0,-30,3,light,ink,1)
    } else {
      const y=4-nose
      rect(-12,y,24,10,'#172432',chrome,1.1,open?5:2)
      if(offroad) for(let i=-9;i<=9;i+=3) line([i,y+1,i,y+9],light,1.5)
      else for(let j=2;j<10;j+=3) line([-10,y+j,10,y+j],steel[1],1)
    }
    if(!round||offroad) rect(-26,-13,52,5,round||offroad?ink:carChrome(),ink,1.3,2)
    for(const i of [-1,1]) {
      if(round&&!offroad) {
        coachwork(`M${12*i} ${6-nose} l${11*i} -4 v6 l${-9*i} 2Z`,'#eefaff',ink,1)
      } else if(c.taxi||c.rally||c.rack&&!c.wood) rect(i*18-5,3-nose,10,7,ivory,ink,1.4,1.3)
      else {
        const y=split?-22:7-nose
        dot(i*18,y,5.2,carChrome(),ink,1.3)
        dot(i*18,y,3.8,gradient(0,y-4,0,y+4,steel[1],ivory,'#ffb341'),ink,.7)
        dot(i*18-1,y-1.6,1.6,'#fff',null)
      }
      dot(i*20,-15,1.8,'#f8a82b',ink,.85)
    }
    if(!round) {
      line([-22,-10,22,-10],steel[1],1)
      for(const i of [-13,13]) rect(i-1.6,-14,3.2,8,steel[1],ink,.9,1)
    }
    if(c.rally) for(let i=-3;i<=3;i+=2) dot(i*4,-19,4,ivory,ink,1.2)
    rect(-8,-13,16,5,ivory,ink,.9,1)
    line([-5,-10.5,1,-10.5,5,-10.5],ink,1)
  })
}

function streetCoach(model,lane,spin,night=0) {
  const c=coachModels[model],k=.88
  ctx.scale(-k,k)
  const variant=c.taxi||c.rally?model+lane:model
  cached('coach-'+variant,-98,-130,196,186,()=>{
    floor(0,0,0,()=>rect(-27,-c.length*unit/dx,54,2*c.length*unit/dx,'#11162772',null,0,14))
    coachBody(c,lane)
  },compactGraphics?2:2.5)
  if(night) {
    const height=c.split?22:coachNose(c)-(c.round&&!c.offroad?6:7)
    for(const a of [-18,18]) vehicleLamp(...coachPoint(-c.length,a,height),night)
    vehicleLamp(...coachPoint(c.length-2.5,25,coachShoulder(c)-9),night,true)
  }
  if(c.round||c.rally||c.open) wireWheels(c.axle,25,spin)
  else for(const a of [-c.axle,c.axle]) local(...coachPoint(a,25,12),()=>{
    ctx.transform(dx/unit,-.5,0,1,0,0)
    ctx.rotate(spin)
    for(let i=0;i<5;i++) {
      dot(4.5,0,.92,ink,null)
      ctx.rotate(2*Math.PI/5)
    }
  })
  return {axles:[coachPoint(-c.axle,25,12),coachPoint(c.axle,25,12)]}
}
