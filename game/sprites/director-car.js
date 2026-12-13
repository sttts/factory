'use strict'

// The nose points down the +y axis. Both visible faces share the ground grid's 30° slope.
const carSlope=dy/dx
function coachwork(path,fill,edge=ink,width=1.6) {
  const shape=new Path2D(path)
  if(fill) {
    ctx.fillStyle=fill
    ctx.fill(shape)
  }
  if(edge) {
    ctx.lineWidth=width
    ctx.strokeStyle=edge
    ctx.stroke(shape)
  }
}
function carChrome() {
  return gradient(0,-7,0,7,'#ebffff','#889daa','#fffde8','#637387')
}

// Keep each tyre seated at the projected contact point, even when the wheelbase changes.
function carTyre(a,b,whitewall) {
  local(a+b,(b-a)*carSlope-12,()=>{
    ctx.transform(dx/unit,-.5,0,1,0,0)
    dot(-5,-2.9,12,'#201e22',ink,2)
    dot(0,0,12,gradient(0,-11,0,11,'#645a53','#30282a','#211d21'),ink,1.8)
    dot(0,0,9.3,whitewall?'#fff5ce':'#544b43','#191e26',1)
    dot(0,0,7,carChrome(),'#343d42',1.2)
    dot(0,0,4.7,carChrome(),'#434341',.9)
    dot(-1,-2,1.4,'white',null)
  })
}
function headlamp(x,y,r) {
  local(x,y,()=>{
    ctx.transform(dx/unit,.5,0,1,0,0)
    dot(0,0,r,carChrome(),ink,1.3)
    dot(0,0,r*.72,gradient(0,-r,0,r,'#98c9d1','#fffac8','#f4ac3c'),'#664826',.9)
    dot(-r*.21,-r*.25,r*.35,'white',null)
  })
}
function numberPlate(x,y) {
  local(x,y,()=>{
    ctx.transform(1,carSlope,0,1,0,0)
    rect(-10,-4,20,8,'#1c2633','#ecead3',.9,1)
    ctx.fillStyle='#fff9de'
    ctx.font='bold 6px monospace'
    ctx.textAlign='center'
    ctx.fillText('BL·1',0,2.1)
  })
}

// Upholstery, rear-view mirror and steering wheel show through the windscreen, under its reflections.
function cabin(x,y,scale,leather) {
  local(x,y,()=>{
    ctx.transform(scale,scale*carSlope,0,scale,0,0)
    for(const seat of [-6,14]) {
      rect(seat-6,-15,12,13,leather,'#233a48',1.2,3)
      for(let i=-3;i<=3;i+=3) line([seat+i,-13,seat+i,-4],'#ffe8b557',.9)
    }
    line([-17,-2,20,-2],'#25353a',2)
    oval(11,-6,6.6,4.7,null,'#1c2834',2.2)
    line([5,-7,11,-5,17,-7,11,-5,11,-2],'#f2dfb6',1)
    line([5,-22,5,-18],ink,1.3)
    rect(1,-19,8,3,'#b3c9c7',ink,1,1)
  })
}

function beetle(restored) {
  const paint=restored?['#c2ffdf','#19b098','#07505a']:['#fff2b0','#daa05e','#885335']
  const [light,mid,dark]=paint
  const windows=gradient(-10,-56,2,-23,'#264457','#477282','#8dbdc7')
  carTyre(-31,-22,false)

  // Rounded engine cover, far wing and continuous, domed roof.
  coachwork('M-74 -1 Q-78 -29 -45 -36 Q-15 -62 12 -60 Q33 -66 57 -48 Q78 -45 78 -22 L68 -10 Q-5 33 -20 29 Z',
    gradient(-18,-64,-36,11,light,mid,dark))
  coachwork('M-74 0 Q-81 -25 -60 -28 Q-46 -28 -43 -3 L-45 13 Z',gradient(-68,-25,-72,0,light,mid,dark))
  coachwork('M-44 -37 Q-13 -87 32 -63 Q54 -54 60 -34 L55 -15 L-5 23 L-27 4 Z',
    gradient(7,-66,18,-20,'#fffada',restored?'#fff1c6':light,mid))
  coachwork('M-41 -37 Q-37 -49 -29 -54 Q-8 -50 9 -34 L3 -15 Q-22 -25 -41 -37 Z',windows)
  cabin(-20,-26,.71,restored?'#ac7556':'#756451')
  coachwork('M-34 -40 L-25 -51 L-20 -49 L-30 -38 Z M-25 -36 L-18 -47 L-16 -46 L-23 -35 Z','#dafbff99',null)
  line([-14,-26,-9,-41],'#f4e3bf',2.2)
  line([-36,-36,-24,-33,-32,-37,-20,-34],ink,1)
  line([-14,-25,-3,-23,-10,-26],ink,1)
  coachwork('M8 -16 L14 -34 Q18 -41 30 -47 L30 -28 Z M35 -31 L35 -49 Q48 -51 54 -42 Q52 -38 35 -31 Z',windows)
  line([19,-35,16,-24,24,-29],'#a7d6db',1.6)
  line([41,-46,40,-37],'#cafaff99',2)

  // The door, running board and bonnet have separate seams and chrome strips.
  coachwork('M2 -12 L58 -43 Q73 -44 76 -27 L65 -16 L-7 29 L-20 21 Z',gradient(16,-19,27,6,light,mid,dark))
  coachwork('M-62 -11 Q-60 -25 -42 -37 L3 -14 Q-16 -13 -26 18 L-43 20 Q-62 16 -62 -11 Z',
    gradient(-39,-28,-57,16,light,mid,dark))
  coachwork('M-22 -24 Q-48 -18 -54 10',null,'#fffae1',2)
  coachwork('M-47 -29 Q-60 -18 -58 2 M-1 -13 Q-17 -9 -27 13 M33 -27 L34 0 L11 13',null,dark,1)
  line([3,-10,57,-40],'#fffae1',2)
  line([24,-16,30,-19],ink,3)
  line([24,-17,30,-20],'#fff4d9',1.3)
  line([7,20,45,-2],ink,6)
  line([7,20,45,-2],'#afc4c0',2)
  if(!restored) {
    for(const [x,y,r] of [[15,8,2],[18,6,1],[25,3,1.6],[-41,9,2.2],[-38,6,1.1],[62,-39,2.4]]) {
      dot(x,y,r,'#974427','#b95f29',.7)
    }
  }

  // Bulbous wings over the two near wheels, then the small peak over each headlight.
  for(const [x,y] of [[-4,21],[61,-16]]) {
    local(x,y,()=>{
      coachwork('M-26 3 Q-25 -17 -7 -21 Q9 -26 16 -10 L16 -4 Q13 -18 1 -13 Q-11 -7 -12 8 Z',
        gradient(0,-22,2,6,light,mid,dark))
      coachwork('M-19 -9 Q-13 -19 0 -19',null,'#fff6d0',2)
    })
  }
  carTyre(-31,27,restored)
  carTyre(34,27,restored)
  headlamp(-69,-12,7.3)
  headlamp(-26,12,7.3)
  dot(-14,3,2.7,'#ffb126',ink,1)
  dot(-51,-20,2.5,'#ffb126',ink,1)
  coachwork('M-77 -1 Q-56 17 -24 27 L-17 26 L-17 31 Q-24 38 -77 4 Z',gradient(-46,12,-49,19,'#fff9de','#899eab','#455466'))
  for(const [x,y] of [[-68,7],[-31,27]]) rect(x,y-5,3.8,11,'#dee3db',ink,1.1,1.8)
  numberPlate(-50,18)
  line([9,-13,15,-14,16,-20],ink,1.5)
  oval(17,-20,4,3,'#e0e6d8',ink,1.2)
}

// A short, round ponton, a longer saloon and the coachbuilt car share the same chassis drawing.
function limousine(model) {
  const ponton=model===2,royce=model===4
  const length=ponton?59:royce?75:67
  const side=ponton?28:31
  const wheelbase=length-20
  const [light,mid,dark]=ponton?['#ffb78d','#ac3538','#5a1926']:royce?
    ['#696779','#282436','#0e101d']:['#7ab5e0','#295981','#172740']
  const top=royce?'#ffe6a4':ponton?'#fffbd9':'#5f9ac2'
  const lineColor=royce?'#ffd36a':'#eaf6ff'
  const glass=gradient(0,-75,4,-21,'#223044','#426576','#95c1ca')
  const point=(a,b,h)=>[a+b,(b-a)*carSlope-h]
  const front=(a,fn)=>local(...point(a,0,0),()=>{
    ctx.transform(1,carSlope,0,1,0,0)
    fn()
  })
  const flank=(b,fn)=>local(...point(0,b,0),()=>{
    ctx.transform(1,-carSlope,0,1,0,0)
    fn()
  })
  carTyre(-wheelbase,-side+6,false)
  carTyre(wheelbase,-side+6,false)

  // Boot, wings and flanks. Project wheel arches into the side panel before adding the tyres.
  const radius=ponton?10:4
  floor(0,0,36/unit,()=>{
    const k=unit/dx
    rect(-side*k,-length*k,2*side*k,2*length*k,light,ink,1.8,radius)
  })
  flank(side,()=>{
    rect(-length,-36,2*length,27,gradient(0,-36,0,-9,light,mid,dark,mid),ink,1.7,radius)
    rect(-length+6,-35,2*length-13,5,mid,null,0,2)
    for(const a of [-wheelbase,wheelbase]) {
      local(a,0,()=>{
        coachwork('M-14 -9 L-14 -13 A14 14 0 0 1 14 -13 L14 -9','#121728',ink,2)
        coachwork('M-15 -11 L-15 -13 A15 15 0 0 1 15 -13 L15 -11',null,light,1.3)
      })
    }
    for(const a of [-21,9,length-33]) line([a,-35,a,-13],ink,1)
    for(const a of [0,length-45]) {
      rect(a,-28,7,2.4,lineColor,ink,.9,1)
      dot(a+5,-24,.9,lineColor,null)
    }
    line([-length+8,-31,length-4,-31],lineColor,1.35)
    line([-wheelbase+15,-12,wheelbase-15,-12],'#cddbdd',2)
    rect(length-6,-30,5,11,'#e64923',ink,1.2,2)
    rect(length-6,-15,8,4,'#e4eef0',ink,1,1)
    if(royce) for(let j=0;j<4;j++) line([-33+2*j,-27,-34+2*j,-20],'#c4944e',1)
  })
  for(const a of [-wheelbase,wheelbase]) carTyre(a,side,true)

  // Broad bonnet with a raised centre strip. The champagne paint continues onto the roof.
  poly([...point(-length,-18,36),...point(-24,-23,38),...point(-24,23,38),...point(-length,18,36)],
    gradient(-54,-44,-80,1,top,royce?'#c19862':mid,top),ink,1.2)
  line([...point(-length,0,37),...point(-23,0,39)],'#fff9e2',1.8)
  for(const b of [side-5,5-side]) line([...point(-length+3,b,36),...point(-24,b,36)],'#fffdea',1.2)

  // Sloped glass, split side windows, pillars and handles follow the length of the cabin.
  const rear=length-18,roof=rear-(ponton?18:12)
  const left=point(-23,-24,37),right=point(-23,24,37)
  const a=point(-10,-20,59),b=point(-10,20,59),c=point(roof,20,59),d=point(roof,-20,59)
  poly([...left,...a,...b,...right],glass)
  cabin(-23,-24,1,royce?'#b88551':'#795948')
  poly([...right,...b,...c,...point(rear,24,37)],top)
  poly([...point(-19,24,39),...point(-8,21,56),...point(roof-4,21,56),...point(rear-7,24,39)],glass,ink,1.3)
  if(royce) {
    poly([...point(roof-12,21,55),...point(roof-4,21,55),...point(rear-8,24,40),...point(roof-6,24,40),
      ...point(roof-3,23,46)],'#ba4346','#742c38',1)
    line([...point(roof-3,23,46),...point(roof,23,46)],'#ffc956',2)
  }
  for(const u of [9,...(royce?[34]:[])]) {
    const post=[...point(u,21,57),...point(u,24,38)]
    line(post,ink,4.7)
    line(post,top,2.5)
  }
  for(const u of [-12,15,19]) {
    line([...point(u,24,42),...point(u+6,21,54)],'#caefff68',2.4)
  }
  for(const u of [-18,-11,11]) line([...point(-21,u,40),...point(-12,u+3,56)],'#d6f9ff8a',u===-18?4:2)
  for(const u of [-20,1]) {
    line([...point(-22,u,38),...point(-20,u+12,40),...point(-20,u+3,40)],ink,1.25)
  }
  line([...left,...right,...point(rear,24,37)],lineColor,1.8)
  const [ax,ay]=a,[bx,by]=b,[cx,cy]=c,[ex,ey]=d
  coachwork(`M${ax} ${ay} Q${ax} ${ay-5} ${ex} ${ey} Q${ex+8} ${ey-2} ${cx} ${cy} L${bx} ${by} Z`,
    gradient(ex,ey,cx,cy,top,royce?'#fff9e0':light,top))
  line([...point(-8,-15,60),...point(roof-6,-15,60)],'#fffbd8',1.6)
  line([...point(-18,26,34),...point(-18,34,41)],ink,2)
  oval(...point(-18,34,41),4.6,3.2,'#deecf5')

  // Polished radiator, bumper guards, round headlamps and the winged gold mascot.
  front(-length,()=>{
    rect(-side,-36,2*side,26,gradient(0,-36,0,-10,light,mid,dark),ink,1.7,radius)
    rect(-side-2,-14,2*side+5,6,gradient(0,-14,0,-8,'white','#73949d','#d5dce1'),ink,1.3,2)
    rect(-13,royce?-39:-32,26,royce?27:18,gradient(-13,0,13,0,'#708897','#e9ede4','#8599a5'),ink,1.5,royce?1:6)
    if(royce) {
      poly([-14,-38,0,-42,14,-38,14,-35,-14,-35],'#f4f4e3',ink,1.3)
      for(let x=-10;x<=10;x+=2.5) line([x,-34,x,-15],'#273546',1.6)
      rect(-2,-39,4,5,'#b16734','#6b421b',.7)
    } else {
      for(let y=-29;y<-15;y+=3) line([-10,y,10,y],'#202f40',1.7)
      line([0,-31,0,-15],'#eae6d1',2)
    }
    for(const i of [-1,1]) {
      rect(16*i-1.6,-17,3.2,11,'#c7dae3',ink,1.2,1.4)
      rect(23*i-3,-20,6,3,'#ffb11b',ink,1,1)
    }
  })
  for(const i of [-1,1]) {
    if(ponton) headlamp(...point(-length,21*i,27),6.6)
    else for(const offset of [18.5,26.5]) headlamp(...point(-length,offset*i,27),4.6)
  }
  numberPlate(...point(-length,0,10))
  if(royce) local(...point(-length,0,42),()=>{
    coachwork('M-3 1 L-1 -3 L-4 -9 L1 -7 L8 -12 L4 -5 L1 -3 L3 1 Z','#ffbe38',ink,1.25)
    dot(-2,-10,2.1,'#ffec86',ink,1.1)
    line([0,-5,4,-8],'#fff4ba',1.3)
  })
}

// The views share tyre contacts with the animated wheels on a visit. Seen from behind,
// the hatch takes the place of the bonnet and the windscreen slopes the other way.
const tourLength=[51,51,59,67,75]
const tourAxle=[34,34,39,47,55]
const tourWidth=[27,27,28,31,31]
function touringCar(model,era,rear) {
  const hatch=model<2,sport=model===1,luxury=model===4
  const length=tourLength[model],axle=tourAxle[model],side=tourWidth[model]
  const [trim,mid,dark]=visitPaint[model]
  const chrome=luxury?'#ffde81':'#e5f4fa'
  const sharp=era===1,led=era===3
  const glass=gradient(0,-77,0,-12,'#192639','#437083','#a1d9e3','#4f758b')
  const p=(a,b,h)=>[a+b,(b-a)*carSlope-h]
  const cut=(a,b,sign,draw)=>local(...p(a,b,0),()=>{
    ctx.transform(1,sign*carSlope,0,1,0,0)
    draw()
  })
  for(const a of [-axle,axle]) carTyre(a,6-side,false)

  // A continuous shoulder sweeps from the front wing along the doors to the boot.
  const radius=sharp?4:era===2?14:11
  const nose=sharp||rear||luxury?34:29
  const hood=hatch?27:24,boot=hatch?44:length-17
  const front=rear?-boot:-hood,back=rear?hood:boot
  coachwork(`M${p(-length,-side+6,nose)} Q${p(-length,-side,nose)} ${p(radius-length,-side,33)}
    L${p(length-radius,-side,34)} Q${p(length+2,-side,33)} ${p(length,7-side,32)}
    L${p(length,side-9,32)} Q${p(length,side,32)} ${p(length-radius,side,34)}
    L${p(8-length,side,32)} Q${p(-length,side,nose)} ${p(-length,side-6,nose)}Z`,
    gradient(...p(-length,0,nose),...p(length,0,35),mid,trim,mid,trim,mid))
  line([...p(back,side-6,36),...p(length-7,side-6,34)],chrome,1.1)
  cut(0,side,-1,()=>{
    coachwork(`M${-length} -22 Q${-length} ${-nose} ${-length+radius} ${-nose} Q-6 -38 ${length-radius} -35 Q${length} -35 ${length} -24
      L${length} -15 Q${length} -9 ${length-7} -9 H${7-length} Q${-length} -9 ${-length} -16Z`,
      gradient(0,-35,0,-9,trim,mid,mid,dark,mid))
    coachwork(`M${7-length} ${3-nose} Q-3 -33 ${length-5} -31`,null,chrome,1.2)
    for(const i of [-1,1]) {
      const x=(length-6)*i,tail=(i===1)!==rear
      line([x-3*i,-28,x+4*i,-25],ink,4)
      line([x-3*i,-28,x+4*i,-25],tail?'#ed3c30':'#fff7ca',2.4)
      dot(x,-27,1.2,'#ffb937',null)
    }
    line([5-length,-17,length-4,-17],sharp?ink:dark,sharp?3.5:1.6)
    for(const a of [-axle,axle]) local(a,0,()=>{
      coachwork('M-15 -9 Q-15 -28 0 -28 Q15 -28 15 -9Z','#151827',ink,1)
      coachwork('M-16 -11 Q-15 -29 0 -29 Q15 -29 16 -11',null,sharp?ink:trim,sharp?2.3:1.3)
    })
    for(const a of [-axle+16,axle-16,...(hatch?[]:[4])]) line([a,-34,a,-12],dark,1.2)
    for(const a of hatch?[rear?-15:6]:[-11,14]) rect(a,-29,8,2.7,chrome,ink,.9,1.2)
    if(sport) line([-length+7,-14,length-7,-14],'#ff4a26',2)
    if(!model) for(const [x,y] of [[-8,-21],[-6,-22],[14,-14]]) dot(x,y,1.6,'#a3542f',null)
  })
  for(const a of [-axle,axle]) {
    carTyre(a,side,false)
    if(!sharp||sport) local(...p(a,side,12),()=>{
      ctx.transform(dx/unit,-.5,0,1,0,0)
      dot(0,0,7.6,carChrome(),ink,1)
      for(let j=0;j<7;j++) {
        ctx.rotate(Math.PI*2/7)
        poly([-1,2,-1.7,6,1.6,6,.45,2],ink,null)
      }
      dot(0,0,2.4,luxury?gold[0]:steel[1],ink,.85)
    })
  }

  // Early cars have upright glazing. The later roof flows into a steeply raked screen.
  const slope=sharp?12:led?22:17,post=hatch?(sharp?7:13):16
  const a=front+(rear?post:slope),b=back-(rear?slope:post)
  const high=hatch?59:luxury?61:56
  const A=p(a,-20,high),B=p(a,20,high),C=p(b,20,high),D=p(b,-20,high)
  const left=p(front,-24,36),right=p(front,24,36),end=p(back,24,36)
  const roof=luxury?trim:led?dark:mid
  const curve=sharp?1:7
  for(const i of [-1,1]) {
    coachwork(`M${p(-length+4,i*15,nose)} Q${p((front-length)/2,i*15,36)} ${p(front,i*21,36)}`,null,chrome,1.3)
  }
  if(!rear) poly([...p(-length+7,-13,nose),...p(front-1,-14,36),...p(front-2,-7,36)],'#fff9e963',null)
  coachwork(`M${left} Q${A[0]-curve} ${A[1]+1} ${A} L${B} Q${B[0]-curve} ${B[1]+6} ${right} Q${front-4} ${-front*carSlope-35} ${left}Z`,glass)
  if(!rear) cabin(front,-24,.9,luxury?'#bc8657':'#4c4648')
  for(const i of [-17,9]) line([...p(front+2,i,38),...p(a,i+3,high-1)],'#e4faff80',3)
  if(rear) {
    for(let i=1;i<=3;i++) {
      const t=i/4,u=front+(a-front)*t
      line([...p(u,-20,36+(high-36)*t),...p(u,20,36+(high-36)*t)],'#d9b795a6',.8)
    }
  } else line([...p(front,-16,37),...p(front,3,39),...p(front,21,38)],ink,1.5)
  coachwork(`M${right} Q${B[0]-curve} ${B[1]+6} ${B} Q${C[0]-curve} ${C[1]-4} ${C} Q${end[0]-2} ${end[1]-curve} ${end}Z`,trim)
  coachwork(`M${p(front+5,24,38)} Q${p(a-curve*.8,21,high-3)} ${p(a+4,21,high-3)}
    L${p(b-4,21,high-3)} Q${p(b+2,21,high-3)} ${p(back-6,24,39)}Z`,glass,ink,1.3)
  const pillar=(a+b)/2
  line([...p(pillar,21,high-2),...p(pillar,24,37)],ink,3.8)
  for(const u of [a+5,b-10]) line([...p(u,21,high-4),...p(u-3,24,39)],'#c4e6f97d',2.2)
  coachwork(`M${A} Q${D[0]-curve} ${D[1]-curve} ${D} Q${p(b+curve/2,1,high)} ${C}
    Q${C[0]-curve} ${C[1]-4} ${B} Q${p(a-curve/2,1,high)} ${A}Z`,gradient(...D,...B,roof,luxury?'#fff5d5':trim,roof))
  line([...p(a+2,-17,high),...p(b-3,-17,high+.8)],chrome,1.3)
  if(led||sport) poly([...p(a+3,-16,high+.5),...p(b-4,-16,high+.5),...p(b-4,16,high+.5),...p(a+3,16,high+.5)],glass,ink,1)
  if(sport) line([...p(rear?a:b,-23,high+1),...p(rear?a:b,23,high+1)],ink,4.2)
  const mirror=rear?back-4:front+4
  line([...p(mirror,24,37),...p(mirror,31,40)],ink,2)
  oval(...p(mirror,32,41),4.6,3.1,trim,ink,1.4)

  // Round lamps and rubber bumpers give way to integrated lights, slim LEDs and a sculpted nose.
  cut(-length,0,1,()=>{
    coachwork(`M${-side} -20 Q${-side} ${-nose} ${8-side} ${-nose} Q0 ${-nose-3} ${side-8} ${-nose}
      Q${side+1} ${-nose+2} ${side} -18 Q${side} -9 ${side-8} -9 H${8-side} Q${-side} -9 ${-side} -20Z`,
      gradient(0,-nose,0,-9,mid,trim,mid,dark),ink,1.5)
    rect(-side+1,-17,side*2-2,6,sharp?ink:dark,ink,1,2.8)
    line([-side+5,-15,side-4,-15],chrome,1.1)
    if(!rear) {
      const grille=luxury?13:sharp?side-3:12
      rect(-grille,luxury?-37:-nose+2,grille*2,luxury?21:nose-21,'#202938',luxury?chrome:ink,1.3,sharp?1:3)
      if(luxury) for(let x=-10;x<12;x+=3) line([x,-35,x,-18],chrome,1.3)
      else for(let h=4-nose;h<-21;h+=3) line([2-grille,h,grille-2,h],'#77848e',1)
      if(sport) line([-grille,3-nose,grille,3-nose],'#f84230',1.8)
    }
    for(const i of [-1,1]) local(i*(side-8),nose===29?-24:-26,()=>{
      if(sharp&&!rear&&hatch) {
        dot(0,0,5.7,carChrome(),ink,1)
        dot(0,0,4,'#fff4c2','#4a4b41',.8)
      } else {
        ctx.scale(i,1)
        const light=rear?'#fd3a33':led?'#bce3f9':'#ffe6aa'
        coachwork(led?'M-6 -2 L6 -5 L5 1 L-3 3Z':'M-6 -4 H4 Q7 -4 6 3 L-6 4Z',light,ink,1.4)
        line([-4,-1,4,led?-3:-1],rear?'#ffc989':'#fff',1.7)
      }
    })
    for(const i of [-1,1]) dot(i*(side-7),-14,2.3,rear?'#ee4129':'#fff9c6',ink,1)
    if(rear&&led) line([10-side,-26,side-10,-26],'#ed2533',2.1)
    if(luxury&&!rear) {
      line([0,-36,0,-46],chrome,2)
      poly([-6,-48,0,-45,6,-48,0,-41],gold[1],ink,1)
    }
  })
  numberPlate(...p(-length,0,rear?21:12))
}

// The same vehicle appears in the yard, on visits and on the director's calling card.
function directorSprite(car,era=0,rear=false) {
  const model=directorCars.indexOf(car)
  cached(['director-car',model,era,rear].join('-'),-114,-98,228,160,()=>{
    if(era) return touringCar(model,era,rear)
    if(model<2) beetle(model===1)
    else limousine(model)
    if(rear) visitTail(model)
  },3)
}

const carPortraits=new Map()
function carPortrait(car,era=0) {
  const key=era*directorCars.length+directorCars.indexOf(car)
  if(!carPortraits.has(key)) {
    const canvas=document.createElement('canvas'),previous=ctx
    canvas.width=228
    canvas.height=160
    setup(canvas.getContext('2d'))
    local(114,98,()=>directorSprite(car,era))
    setup(previous)
    carPortraits.set(key,canvas.toDataURL())
  }
  return '<img width="112" alt="" src="'+carPortraits.get(key)+'">'
}

function parkingSign() {
  oval(4,1,13,5,'#34222c4d',null)
  rect(-2,-56,4,56,'#9baba7',ink,1.3,1)
  rect(-26,-74,52,30,'#ffd359',ink,2.2,4)
  rect(-23,-71,46,24,'#1d4058','#fff5d5',1,2)
  ctx.textAlign='center'
  ctx.font='bold 14px sans-serif'
  ctx.fillStyle='#ffefb0'
  ctx.fillText(tr('CHEF'),0,-54,44)
}

// The works pennant flies on the Rolls-Royce's far wing.
function directorPennant(t) {
  local(-94,-10,()=>{
    line([0,0,0,-34],ink,3)
    line([0,0,0,-34],'#ead3a1',1.4)
    dot(0,-35,2.4,'#ffcb49',ink,1)
    const tip=-26+3*Math.sin(t*4.4),wave=2*Math.sin(t*4.4+1.6)
    poly([0,-32,9,-30+wave,24,tip,9,-23+wave,0,-19],'#08726b',ink,1.2)
    line([1,-31,9,-29+wave,21,tip,9,-24+wave,1,-20],'#ffda67',1)
    dot(5,-26+wave*.5,2.2,'#ffda67',null)
  })
}

// A visiting director and a parked one use the same wheelbase and body in every yard.
const directorScale=.9
function drawDirectorBody(model,t,rear,era) {
  directorSprite(directorCars[model],era,rear)
  if(model===4) {
    if(rear) local(167,-59,()=>directorPennant(-t))
    else directorPennant(t)
  }
}

function parkedCar(car,t,sky,vx,vy,era) {
  const model=directorCars.indexOf(car)
  ctx.scale(vx?-directorScale:directorScale,directorScale)
  const length=model<2?2.36:2.22+model*.24
  floor(0,0,0,()=>{
    ctx.scale(1/directorScale,1/directorScale)
    rect(-31,-length*24,69,length*48+7,'#29212a33',null,0,16)
    rect(-29,-length*24,58,length*48,'#29212a59',null,0,14)
    if(!model&&era<3) {
      oval(-5,-63,9,5,'#654830ad',null)
      dot(-14,-67,2.5,'#654830ad',null)
    }
  })
  drawDirectorBody(model,t,vy<0,era)

  // An occasional glint on polished trim pauses with the simulation and fades in bad weather.
  if(model>0) {
    const [u,v]=[[0,0],[-26,10],[-58,2],[-67,6],[-76,-8]][model]
    const gleam=Math.max(0,Math.cos(1.7*t+model))**45*(1-sky.night)*(1-sky.shower)
    const r=(model===4?15:10)*gleam
    if(r>1) local(u,v,()=>{
      poly([0,-r,1.8,-1.8,r*.8,0,1.8,1.8,0,r,-1.8,1.8,-r*.8,0,-1.8,-1.8],'white','#ffed9580',1)
    })
  }
}

// Along the inside of the east fence, sort the long body by the rear bumper
// until the back wheels have cleared the last fence panel at the exit.
function directorDepth(x,y) {
  const bay=staffParking
  return x+y-(x===bay.x+bay.w/2&&y>=bay.y&&y<10?1.25:0)
}

// A chain of small targets along the body leaves the pavement beside it clickable.
function parkedDirector(s,car,sky,enqueue,a,b,vx,vy,target,detail) {
  const model=directorCars.indexOf(car)
  enqueue(directorDepth(a,b),()=>{
    const era=directorEra(s)
    at(a,b,0,()=>parkedCar(car,motionTime(s),sky,vx,vy,era))
    const info='Dienstwagen · '+directorBadge(car,era).name
    for(const offset of [0,-.8,.8]) {
      hitBox(target,a+vx*offset,b+vy*offset,-.39,model<2?70:84,84,info,detail)
    }
    if(model>=2) for(const offset of [-1.6,1.6]) hitBox(target,a+vx*offset,b+vy*offset,-.34,54,60,info,detail)
  })
}

function parkDirectorCar(s,capital,sky,enqueue) {
  const car=s.visit?directorCars[s.visit.car]:directorCar(capital)
  const bay=directorParking(s),{x,y,w,d}=bay
  const a=x+w/2,b=y+d/2
  if(bay!==staffParking) tile(x,y,0,w,d,'#d7c6a9','#a79681')
  const width=bay===staffParking?w-.5:w-.2
  tile(x+.1,y+.1,0,width,d-.2,'#765d4b14','#fffad4',4)
  tile(x+.1,y+.1,0,width,d-.2,null,'#d8a32b',1.8)
  const info='Dienstwagen · '+directorBadge(car,directorEra(s,s.visit)).name
  const signX=homeMotorCourt(s,capital)?x+.11:x+w-.54
  enqueue(signX+y+.18,()=>{
    at(signX,y+.18,0,parkingSign)
    hitBox('office',signX,y+.18,.9,53,32,info,'Zur Direktion')
  })
  parkSportsCars(s,0,directorCars.indexOf(directorCar(capital)),sky,enqueue,capital)
  if(!s.visit) parkedDirector(s,car,sky,enqueue,a,b,0,1,'office','Zur Direktion')
}
