'use strict'

// The canal bends around Morgenrot, leaving room even for a fully expanded plant.
function canalBank(x) {
  const t=Math.max(0,Math.min(1,(-52-x)/56))
  return 24+40*t*t*(3-2*t)
}

// Shade the water across its width. The two gradients meet diagonally at the corner by the motor works.
function canalBed(start,end,water) {
  floor(0,0,0,()=>{
    ctx.scale(unit,unit)
    const shades=['#122738a3','#21504f19','#10334d38','#346b7221','#dce5953d']
    const sections=[start]
    for(let x=-108;x<=-52;x+=2) if(x>start) sections.push(x)
    const banks=sections.map(x=>[x,canalBank(x)])
    const far=banks.map(([x,y])=>[x,y+9]).reverse()
    poly([...banks.flat(),4,24,4,end,-5,end,-5,33,...far.flat()],water,null)

    // Each short reach uses the local slope of the bend. The long straight stretches need one fill each.
    for(let i=1;i<banks.length;i++) {
      const [x,y]=banks[i-1],[a,b]=banks[i]
      const slope=(b-y)/(a-x)
      const normal=9/(1+slope*slope)
      poly([x,y,a,b,a,b+9,x,y+9],gradient(x,y,x-slope*normal,y+normal,...shades),null)
    }
    poly([-52,24,4,24,-5,33,-52,33],gradient(0,24,0,33,...shades),null)
    poly([4,24,4,end,-5,end,-5,33],gradient(4,0,-5,0,...shades),null)
  })
}

function canalReeds(x,y,rand) {
  const [u,v]=iso(x,y)
  oval(u,v,3+rand()*6,3,'#748878','#506857',1)
  for(let k=0;k<3;k++) line([u,v,u+rand()*9-4,v-rand()*14-3],k?'#678036':'#a9b640',1.8)
}

// Keep the concrete cap, rubber fenders and mooring bollards along the working quay.
function harborQuay(x) {
  block(x,23.61,-.02,4,.45,.43,['#e7d8b8','#7d7975','#686b68'])
  for(let k=0;k<8;k++) {
    tile(x+.5*k,23.84,.42,.49,.21,k%2?ink:'#f3b53d',null)
    line([...iso(x+.5*k,24.07,.04),...iso(x+.5*k,24.07,.37)],'#374752',1)
  }
  for(const n of [x+.66,x+2.64]) {
    face(n,24.1,.15,1,()=>{
      dot(0,0,10,'#2d3843',ink,2)
      dot(0,0,5,'#4e7673')
    })
    block(n-.1,23.66,.42,.21,.23,.23,darkSteel)
    block(n-.15,23.61,.62,.31,.33,.09,steel)
  }
}

// Only animate visible four-tile sections. Seeds stay tied to the bank when the camera moves.
function harborSurface(s) {
  const {x0,x1,y0,y1}=camera.tiles
  const t=motionTime(s),p=s.water.pollution/100
  const water='hsl('+(186-p*111)+','+(62-p*21)+'%,'+(46-p*17)+'%)'
  canalBed(Math.min(-52,2*Math.floor(x0/2)),Math.max(33,y1),water)
  function section(start,south) {
    const point=(a,b)=>south?[4-b,start+a]:[start+a,canalBank(start+a)+b]
    if(!inDistrictView(...point(2,4.5),390)) return
    const rand=randomStream((south?2301:601)+start)
    const quay=!south&&start>=-52
    if(quay) harborQuay(start)
    for(let i=0;i<80;i++) {
      const [u,v]=iso(...point(rand()*3.92,.14+8.66*rand()))
      const phase=t*(1.1+rand())+i
      const w=2+rand()*9+2*Math.cos(phase)
      const a=u+4*Math.sin(phase*.64)
      const b=v+1.6*Math.cos(phase)
      line([a-w,b,a,b+Math.sin(phase),a+w,b-.5],i%4?'#ecffef69':'#10364655',i%3?1.35:2.45)
    }

    // Leave the outlet open at the inside corner of the harbour.
    for(let j=0;j<21;j++) {
      const a=rand()*4
      if(south||start+a< -5) canalReeds(...point(a,9+rand()*.36),rand)
      if(!quay) canalReeds(...point(a,-rand()*.36),rand)
    }
    for(const b of [1.45,3.75,6.05,8.15]) {
      for(const a of [1.01,3.01]) hitBox('water',...point(a,b),-1.02,116,100,'Hafenbecken','Verschmutzung · '+Math.round(p*100)+' %')
    }
  }
  for(let x=4*Math.floor(x0/4);x<Math.min(x1,4);x+=4) section(x,false)
  if(x0<4&&x1> -5) {
    const first=33+4*Math.max(0,Math.floor((y0-33)/4))
    for(let y=first;y<y1;y+=4) section(y,true)
  }
  block(3.88,24,0,.32,9,.36,steel)
}

// Glints on the water follow the hull, separately from its vertical bobbing.
function hullReflection(t,length,beam) {
  floor(0,0,0,()=>oval(4,6,length,beam,'#0e334c83',null))
  for(let i=0;i<18;i++) {
    const a=length*(i/9-1)
    const b=beam*Math.sqrt(Math.max(0,1-(a/length)**2))
    const [u,v]=iso(a/unit,b/unit)
    line([u-12,v,u,v+2*Math.sin(t*2+i),u+6,v],'#e9fff99c',1.8)
  }
}

// The sound sources move with the vessels.
const mooring=[-11.15,25.79]
const tugX=t=>-23+21.7*Math.sin(t*.046+.58)

function harborFreighter(t,period) {
  hullReflection(t,169,period>=1980?36:66)
  if(period>=1980) return transportSprite('ship',()=>{
    glint(514,188,t*.62)
    if(Math.sin(t*3)>.4) signalGlow(647,259,12,'#fffada','ed')
  })
  sprite('kuestenfrachter',0,0,357,.63)
  local(-97,-137,()=>engineSmoke(t,-37,69,.37))
  glint(-35,-81,t*.62)
}

function harborTug(t,x,y,dir,period) {
  const [wakeU,wakeV]=iso(x-1.8*dir,y)
  for(let i=0;i<23;i++) {
    const f=(t*1.45+i/23)%1
    const [u,v]=iso(-dir*f*1.75,((i%2)*2-1)*(.35+f*.79))
    line([wakeU+u-7,wakeV+v,wakeU+u+4,wakeV+v+2],'#efffefbc',2.2)
  }
  at(x,y,.07+.033*Math.sin(t*2.7),()=>{
    hullReflection(t,85,period>=2000?33:42)
    if(period>=2000) return transportSprite('tug',()=>{
      if(Math.sin(t*4)>.1) signalGlow(1102,514,18,'#ff5532','ea')
      glint(1162,588,t)
    })
    sprite('schlepper',0,0,172,.69)
    local(-34,-73,()=>engineSmoke(t,-dir*32,42,.53))
  })
  hitBox('water',x,y,-.92,191,191,'Hafenschlepper','Hafen & Umwelt')
}

// The same lattice crane serves the shipyard and new industrial sites.
function latticeCrane(t,x0,y0,quay=false) {
  const z=4.3
  const a=[x0+1.17,y0-1.05],b=[x0-3.49,y0+2.55]
  const station=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
  const foot=[x0,y0]
  const yellow=(x,y,w)=>{
    line([...x,...y],ink,w+2.9)
    line([...x,...y],'#f4af26',w)
  }
  for(const x of [x0-.61,x0+.54]) for(const y of [y0-.62,y0+.48]) {
    block(x-.19,y-.19,0,.39,.39,.62,darkSteel)
    yellow(iso(x,y,.61),iso(...foot,z-.2),7)
  }
  block(x0-.44,y0-.41,2.41,.84,.83,1.27,gold)
  for(let i=0;i<4;i++) block(x0-.39,y0+.44,2.54+.27*i,.75,.03,.07,darkSteel,ink,.8)
  block(x0-.57,y0-.59,z-.84,1.18,1.09,.74,gold)
  block(x0-.46,y0-.55,z-.64,1,.98,.44,['#bce3ed','#61abba','#356884'])
  for(const lift of [0,.5]) yellow(iso(...a,z+lift),iso(...b,z+lift),5)
  for(let i=0;i<10;i++) yellow(iso(...station(i/10),z+i%2*.5),iso(...station((i+1)/10),z+(i+1)%2*.5),3.7)
  const tip=iso(...foot,z+1.03)
  yellow(iso(...foot,z+.46),tip,4)
  line([...iso(...a,z+.5),...tip,...iso(...b,z+.5)],ink,2.8)
  block(a[0]-.19,a[1]-.23,z-.56,.6,.62,.56,darkSteel)
  const f=(1-Math.cos(t*.55))*.5
  const [x,y]=station(.55+.43*f)
  const h=2.9+.38*Math.sin(t*1.1)**2
  block(x-.2,y-.2,z-.18,.4,.4,.32,darkSteel)
  line([...iso(x,y,z),...iso(x,y,h+.5)],ink,2.5)
  for(const side of [-.46,.46]) line([...iso(x,y,h+.5),...iso(x+side,y,h)],ink,1.8)
  crate(x-.43,y-.43,h-.79,.86)
  if(!quay) return
  hitBox('water',...foot,-.4,133,296,'Werftkran','Anker & Kiel')
  hitBox('water',...station(.5),z-.14,345,40,'Werftkran','Anker & Kiel')
  hitBox('water',x,y,h-.91,92,124,'Werftkran','Anker & Kiel')
}

function dockConstruction(s) {
  const t=motionTime(s)
  if(!s.water.dock) {
    ctx.save()
    ctx.setLineDash([12,7])
    tile(-6.07,24.33,.04,2.87,3.96,'#e4fbd028','#fff8dc',2.6)
    ctx.restore()
    at(-4.58,26.15,.18,()=>{
      const text=tr('Baudock')
      ctx.font='bold 14px Trebuchet MS,sans-serif'
      const width=ctx.measureText(text).width+39
      rect(-width/2,-13,width,26,'#ffefcc',ink,2,4)
      ctx.textAlign='center'
      ctx.fillStyle=ink
      ctx.fillText((hasDock(s)?'':'＋ ')+text,0,5)
    })
  } else {
    const f=assemblyProgress(s,s.water)
    const length=.59+3.74*Math.min(1,f*1.65)
    for(const x of [-6.25,-3.69]) {
      block(x,24,0,.55,length,.49,wood)
      for(let i=0;i<18&&.27+i*.23<=length;i++) tile(x,24.06+i*.23,.51,.55,.21,'#e2af6e','#875032',.85)
      for(const y of [24.42,26.4,28.03]) if(y<24+length) block(x+.15,y,0,.21,.21,.85,darkSteel)
    }
    if(f<1) {
      craftsperson(t,-5.98,23.76+length,.53,1,false)
      craftsperson(t,-3.42,23.76+length,.53,-1,true,2)
      workSign(-4.7,25.9,2.4,f,tr('Baudock'))
    }
    if(f>.6) block(-4.85,24.23,.25,.23,3.84,.24,red)
    for(let i=0;i<7&&f>.6+i*.055;i++) {
      const y=24.36+i*.56,w=.55+.3*Math.sin(i*.62)
      limb([...iso(-4.74-w,y,1.58),...iso(-4.74-.64*w,y,.61),...iso(-4.74,y,.45),...iso(-4.74+.64*w,y,.61),...iso(-4.74+w,y,1.58)],'#ac6446',4.4)
    }
    if(f===1) craftsperson(t,-3.43,26.38,.53,-1,true)
  }
  hitBox('water',-4.68,26.23,-1.45,180,167,'Baudock','Hafen & Umwelt')
}

function floatingDebris(s,x,y,i) {
  const t=motionTime(s)
  const fish=i%3!==0
  at(x,y,.045+.042*Math.sin(t*2.7+i),()=>{
    oval(0,4,fish?20:14,fish?4:6,'#27473b6b',null)
    ctx.rotate(.18*Math.sin(t*1.72+i))
    if(fish) {
      if(i%2) ctx.scale(-1,1)
      poly([-8,0,-18,-5,-16,5],'#eece8f')
      oval(0,0,11,5,'#fff5cd')
      line([4,-2,8,2],ink,1.4)
      line([4,2,8,-2],ink,1.4)
    } else {
      rect(-10,-19,20,22,gradient(-10,0,10,0,'#5e322b','#d88345','#934129','#592c1a'),ink,1.6,4)
      oval(0,-18,10,5,'#ec9a52')
      dot(4,-18,1.7,ink)
      rect(-10,-12,20,6,gradient(-10,0,10,0,'#b6732e','#fff092','#bc7b23'))
      line([-7,-15,-7,-4],'#ffdea573',1.5)
      line([-9,-3,9,-3],ink,2)
      line([-15,1,-7,3,7,3,15,2],'#fffcddad',1.3)
    }
  })
  hitBox('water',x,y,-.28,40,45,fish?'Fischsterben':'Treibgut','Hafen & Umwelt')
}

function harborWarning(x,y) {
  block(x,y,0,.14,.14,1.46,wood)
  at(x,y,1.47,()=>{
    rect(-24,-21,48,42,'#ffcb32',ink,2.4,4)
    rect(-20,-17,40,34,null,'#8e491c',1)
    for(const dir of [-1,1]) {
      line([-11,dir*5,11,-dir*13],ink,3.8)
      for(const k of [-1,1]) {
        dot(-11+k,dir*5+k,1.7,ink,null)
        dot(11+k,-dir*13+k,1.7,ink,null)
      }
    }
    oval(0,-4,10,9,'#fff6d8')
    rect(-5,1,10,6,'#fff6d8',ink,1.6,2)
    for(const a of [-4,4]) dot(a,-5,2.7,ink,null)
    line([-1,0,0,-2,1,0],ink,1.5)
  })
  hitBox('water',x,y,-.1,53,102,'Giftiges Wasser','Hafen & Umwelt')
}

function effluent(s) {
  const t=motionTime(s),dirt=s.water.current.dirt
  const flow=Math.min(1,dirt/13)
  const x=-1.52
  pipe([...iso(x,21.64,.15),...iso(x,21.64,.86),...iso(x,24.53,.86)],12)
  face(x,24.53,.86,1,()=>{
    dot(0,0,17,'#98a8af')
    dot(0,0,13,'#273b3f')
  })
  if(dirt>0) {
    const color=flow>.44?'#756532':'#899354'
    for(let i=0;i<16;i++) {
      const f=(t*.36+i/16)%1
      at(x-.04+Math.sin(i*17)*.41*f,24.93+2.55*f,.05,()=>{
        ctx.globalAlpha=(1-f)*(.26+.72*flow)
        oval(0,0,14+23*f,6+12*f,color,null)
      })
    }
    for(let i=0;i<18;i++) {
      const f=(t*2.35+i/18)%1
      at(x,24.56+f*.42,.86-.8*f*f,()=>dot(0,0,2.5+flow*7,color,null))
    }
    for(let i=0;i<9;i++) {
      const f=(t*1.22+i/9)%1
      at(x+Math.cos(i*13)*f*.35,24.97+f*.64,.09,()=>dot(0,0,1.1+f*2.6,'#fdf0beae',null))
    }
  }
  hitBox('water',x,24.61,-.53,81,117,'Abwasserrohr','Schmutzfracht · '+Math.round(dirt))
}

function drawHarbor(s,enqueue,season) {
  const t=motionTime(s)
  const {x0,x1,y0,y1}=camera.tiles
  if(x0>4||y1<23||y0>73&&x1< -5) return
  harborSurface(s)

  // The tug also visits the open part of the channel well beyond the shipyard.
  const pos=tugX(t)
  if(inDistrictView(pos,30.75,240)) enqueue(pos+30.75,()=>harborTug(t,pos,30.75,Math.cos(t*.046+.58)>=0?1:-1,year(s)))
  if(!inDistrictView(-7,26,810)) return

  // Poplars along the service road, with an open strip for the outfall.
  for(const [a,b,w] of [[-14.28,21.82,122],[-3.13,19.6,130]]) {
    at(a,b,0,()=>oval(12,5,w*.33,w*.14,'#41372537',null))
    enqueue(a+b,()=>districtTree(a,b,w,season))
  }

  // Pollution follows the monthly water account, while the outfall reflects the current shift.
  if(s.water.pollution>45) {
    const rand=randomStream(9183)
    const n=10+Math.floor((s.water.pollution-45)*.34)
    for(let i=0;i<n;i++) {
      const x=-15+rand()*17+.53*Math.cos(i+t*.45)
      const y=25+rand()*7.65+.14*Math.sin(i+t)
      if(s.water.dock&&x>-6.7&&x<-2.9&&y<28.6) continue
      if(x>-14.7&&x<-7.5&&y<27.25) continue
      floatingDebris(s,x,y,i)
    }
  }
  if(s.water.pollution>65) {
    for(const [x,y] of [[-13.5,23.66],[-2.64,23.66],[-7,33.42]]) enqueue(x+y,()=>harborWarning(x,y))
  }
  // Mooring lines and the freighter share the heave of the hull.
  const bob=.06+.054*Math.sin(t*1.48)
  enqueue(14.55,()=>{
    at(...mooring,bob,()=>harborFreighter(t,year(s)))
    for(const [a,b] of [[-13.87,-13.36],[-8.75,-9.36]]) {
      line([...iso(a,25.09,1.11+bob),...iso((a+b)/2,24.47,.65),...iso(b,23.76,.7)],'#543820',2.4)
    }
    hitBox('water',-11.13,25.79,-2.14,345,306,'Küstenfrachter','Anker & Kiel')
  })
  enqueue(16.3,()=>latticeCrane(t,-6.94,23.69,true))
  enqueue(21.86,()=>dockConstruction(s))
  enqueue(23.1,()=>effluent(s))
}
