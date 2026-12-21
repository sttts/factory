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

// Keep a narrow strip per bank. The bend spreads the same four tiles across twice the usual width.
function reedBank(start,south,point,far) {
  if(far&&!south&&start>=-4) return
  const [u,v]=iso(...point(2,far?9:0))
  const half=!south&&start< -52?206:116
  if(!projectedInView(u,v,half,80,68)) return
  cached(['reeds',south,start,far].join('-'),u-half,v-80,2*half,148,()=>{
    const rand=randomStream((south?2301:601)+start+(far?4000:0))
    for(let i=0;i<21;i++) {
      const a=rand()*4
      if(far&&!south&&start+a>=-5) continue
      canalReeds(...point(a,far?9+rand()*.36:-rand()*.36),rand)
    }
  },1.75)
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
    if(quay) {
      const [u,v]=iso(start,24)
      if(projectedInView(u+90,v+35,104,78)) cached('harbor-quay',u-10,v-40,202,150,()=>harborQuay(start),2)
    }

    // Stroke matching ripples together, still below the reeds on this stretch of bank.
    const strokes=[[],[],[],[]]
    for(let i=0;i<80;i++) {
      const [u,v]=iso(...point(rand()*3.92,.14+8.66*rand()))
      const phase=t*(1.1+rand())+i
      const width=2+rand()*9
      if(!projectedInView(u,v,21,6)) continue
      const w=width+2*Math.cos(phase)
      const a=u+4*Math.sin(phase*.64)
      const b=v+1.6*Math.cos(phase)
      strokes[(i%4?2:0)+(i%3?1:0)].push(a-w,b,a,b+Math.sin(phase),a+w,b-.5)
    }
    for(const [style,points] of strokes.entries()) {
      if(!points.length) continue
      ctx.beginPath()
      for(let j=0;j<points.length;j+=6) {
        ctx.moveTo(points[j],points[j+1])
        ctx.lineTo(points[j+2],points[j+3])
        ctx.lineTo(points[j+4],points[j+5])
      }
      paint(null,style&2?'#ecffef69':'#10364655',style&1?1.35:2.45)
    }

    reedBank(start,south,point,true)
    if(!quay) reedBank(start,south,point,false)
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

// A glazed cab hangs from the slewing ring in the port and the travelling bridge at the siding.
function craneCab(era) {
  const modern=era>=2
  const paint=modern?['#deffff','#45bfbd','#116478']:['#fff2a1','#ffb22e','#a9471e']
  const shell=gradient(-40,0,40,4,...paint)
  const glass=gradient(-20,-53,0,-12,'#163447','#398899','#a9e3dd','#36647c')
  poly([-43,-44,-38,-4,-1,15,37,-3,42,-43,0,-59],shell,ink,2)
  poly([-41,-44,-36,-13,-2,4,-2,-23],glass)
  poly([2,-23,2,4,34,-12,39,-44],glass)
  line([-35,-35,-16,-25,-12,-14],'#e9ffffa1',2)
  line([6,-19,32,-32],'#efffff99',2.4)

  // A hard hat and controls are visible through the front pane.
  local(-22,-19,()=>{
    poly([-10,7,-9,2,-4,-2,4,-2,8,7,9,16],'#25435e',ink,1)
    dot(-1,-6,6,'#ecab70')
    dot(-4,-7,.9,ink,null)
    oval(-.5,-11,7,4,'#ffb62e')
    line([-9,-11,4,-8],'#fff393',2.5)
    line([-11,2,-10,5,6,9],ink,2)
    dot(-11,1,1.8,'#ce3921',ink,1)
  })
  line([-12,-26,-11,-1],ink,2.4)
  line([21,-31,19,-5],ink,2.3)
  line([-38,-11,-1,7,34,-10],paint[0],1.7)
  line([-34,-5,-4,10],paint[2],1.7)
  for(const u of [6,12,18,24,30]) dot(u,9-u*.5,1.2,ink,null)
  poly([-46,-43,-43,-49,-3,-69,43,-50,45,-43,3,-20,-3,-20],shell,ink,2)
  line([-43,-48,-2,-26,3,-26,41,-47],paint[0],2.2)
  if(modern) {
    line([32,-49,36,-71],ink,2)
    dot(36,-71,2,'#c85730')
    line([-32,-36,-23,-10],'#e7ffff6e',3.3)
  }
}

// The axle stays fixed while the painted pulley follows the cable travel.
function cranePulley(x,y,r,spin) {
  local(x,y,()=>{
    dot(0,0,r,gradient(0,-r,0,r,'#fdf6cf','#9e9c85','#283546'))
    dot(0,0,r*.73,'#323f4c',ink,1)
    ctx.rotate(spin)
    for(let i=0;i<3;i++) {
      line([0,-r*.68,0,r*.68],'#e6a543',1.8)
      ctx.rotate(Math.PI/3)
    }
    dot(0,0,r*.23,'#fff6b8',ink,1)
  })
}

// The same lattice crane serves the shipyard and new industrial sites.
function latticeCrane(t,x0,y0,quay=false,era=0,yard='') {
  const z=4.3
  const station=f=>[1.17-4.66*f,-1.05+3.6*f]
  const f=(1-Math.cos(t*.55))*.5
  const [x,y]=station(.55+.43*f)
  const h=2.9+.38*Math.sin(t*1.1)**2
  const color=['#ce6335','#f6ad23','#ed9030','#21a2a3'][era]
  const girder=(a,b,w)=>{
    line([...a,...b],ink,w+2.6)
    line([...a,...b],color,w)
    line([a[0]-1,a[1]-1,b[0]-1,b[1]-1],'#fff8bc9c',w*.26)
  }
  at(x0,y0,0,()=>{
    cached('dock-crane-'+era,-270,-277,406,330,()=>{
      // Flared legs terminate in flanged, bolted feet and converge at the slewing ring.
      for(const i of [-1,1]) for(const j of [-1,1]) {
        const a=i*.58,b=j*.56
        at(a,b,0,()=>{
          oval(0,1,18,9,'#1225335e',null)
          const base=gradient(-14,0,14,0,'#677482','#a9b3b0','#364759','#1e3341')
          oval(0,0,15,7,base)
          rect(-15,-10,30,10,base,null)
          oval(0,-10,15,7,'#acb8b5')
          for(const u of [-12,12]) dot(u,-9,1.4,'#eaddbc',ink,.8)
        })
        girder(iso(a,b,.25),iso(a*.42,b*.42,2.56),10)
        girder(iso(a*.77,b*.77,1.23),iso(-a*.42,b*.42,2.49),3.1)
        for(const z of [.32,.45,.58]) {
          const k=1-(z-.25)*.25
          const [u,v]=iso(a*k,b*k,z)
          line([u-4,v,u+4,v-1],ink,2.8)
        }
      }
      for(const [rise,r] of [[2.34,36],[2.5,31],[2.88,27],[3.07,36]]) at(0,0,rise,()=>{
        const flange=gradient(-r,0,r,0,'#48292b',color,'#fbea92',color,'#393742')
        oval(0,0,r,r*.44,flange)
        rect(-r,-13,2*r,13,flange,null)
        oval(0,-13,r,r*.44,'#e3bf72')
        for(let i=0;i<8;i++) {
          const a=.18+i*Math.PI/8
          dot(Math.cos(a)*r,-6+Math.sin(a)*r*.44,1.25,'#f3d9ac',ink,1)
        }
      })
      for(const u of [0,11]) pipe([u-17,10,u-14,-116],1.1)
      for(let i=0;i<14;i++) line([-17+i*.22,7-i*9,-6+i*.22,7-i*9],ink,1.5)
      at(0,0,3.2,()=>craneCab(era))

      // Triangulated boom with a counterweight, pendant cables and end stops.
      for(const lift of [0,.5]) girder(iso(...station(0),z+lift),iso(...station(1),z+lift),5)
      for(let i=0;i<10;i++) {
        const a=iso(...station(i/10),z+i%2*.5)
        girder(a,iso(...station((i+1)/10),z+(i+1)%2*.5),3.7)
        dot(...a,1.9,'#fff3b7',ink,1)
      }
      const tip=iso(0,0,z+1.03)
      for(const k of [.18,.33]) girder(iso(...station(k),z+.5),tip,4)
      line([...iso(...station(0),z+.5),...tip,...iso(...station(1),z+.5)],ink,2)
      cranePulley(...tip,5,0)
      for(const k of [0,1]) cranePulley(...iso(...station(k),z+.25),8,0)
      at(...station(0),z,()=>{
        for(let i=0;i<3;i++) rect(-21,2+i*8,42,9,gradient(-21,0,21,0,'#95a4ab','#404c58','#192d3c'),ink,1.5,3)
        for(const u of [-14,14]) line([0,-8,u,0,u,25],ink,2)
        for(let u=-9;u<10;u+=6) line([u,17,u+3,10],'#ffc628',2.7)
      })
    },2)

    // Trolley runs along the boom. A double fall and two slings carry the crate.
    const [u,v]=iso(x,y,z),[,w]=iso(x,y,h+.5)
    for(const a of [-4,4]) line([u+a,v,u+a,w],ink,1.5)
    local(u,v,()=>{
      poly([-18,-6,18,-6,13,7,6,11,-6,11,-13,7],color,ink,1.6)
      for(const u of [-11,11]) cranePulley(u,-5,6,18*f)
    })
    for(const side of [-.42,.42]) line([...iso(x,y,h+.5),...iso(x+side,y-side,h)],ink,1.8)
    cranePulley(u,w,5.3,h*8)
    crate(x-.43,y-.43,h-.79,.86)
    if(era>=1&&Math.sin(t*8)>.2) signalGlow(0,-261,11,'#ff4a26','ff')
  })
  if(!quay) return
  hitBox('water',x0,y0,-.4,133,296,'Werftkran',yard)
  const [u,v]=station(.5)
  hitBox('water',x0+u,y0+v,z-.14,345,40,'Werftkran',yard)
  hitBox('water',x0+x,y0+y,h-.91,92,124,'Werftkran',yard)
}

// The ribs stay visible inside the open hull as the shipwrights add successive strakes.
function buildingHull(f,era) {
  const modern=era>=2
  const rib=modern?'#9bafb4':'#c68444'
  const color=['#9d4e34','#194d77','#346793','#267d80'][era]
  const widths=[.52,.74,.85,.89,.87,.79,.59,.32,.03]
  const point=(i,d,k)=>iso(-4.7+d*widths[i]*k,24.21+i*.49,.32+k*k*(.91+.023*(i-3)**2))
  const n=Math.min(8,Math.floor((f-.59)*29))
  for(let i=1;i<=n;i++) {
    const tip=point(i,0,0),base=point(i-1,0,0)
    pipe([...base,...tip],4.7)
  }
  for(const d of [-1,1]) {
    for(let i=0;i<=n;i++) {
      const row=[point(i,d,0),point(i,d,.51),point(i,d,.84),point(i,d,1)]
      limb(row.flat(),rib,5.3)
      line(row.flat(),'#fff6bb75',1.5)
      if(!i||f<.67+.038*i) continue
      const panel=(a,b)=>[...point(i-1,d,a),...point(i,d,a),...point(i,d,b),...point(i-1,d,b)]
      const [u,v]=point(i,d,1)
      poly(panel(0,.61),'#97372e')
      poly(panel(.61,.96),gradient(u,v,u+4,v+37,color,'#233c4e'))
      line([...point(i-1,d,.65),...point(i,d,.65)],'#ffde93',2)
      if(d<0) {
        limb([...point(i,d,.28),...point(i,d,.98)],rib,3)
      } else if(i<8) {
        const [u,v]=point(i,d,.82),[x,y]=point(i-1,d,.82)
        dot((u+x)/2,(v+y)/2,4,'#102b44','#cdba83',1.5)
        dot((u+x)/2-1,(v+y)/2-1,1.2,'#b4e1f3',null)
      }
    }
    for(let i=1;i<=n;i++) limb([...point(i-1,d,1),...point(i,d,1)],modern?'#e7e5d7':'#dfa158',4)
    if(d===-1) for(let i=0;i<n;i++) limb([...point(i,-1,.49),...point(i,1,.49)],rib,4)
  }
}

// Mooring piles, rubber fenders and a line of cleats on each pier.
function dockPier(x,length,era) {
  const modern=era>=2
  block(x,24,0,.55,length,.49,modern?steel:wood)
  for(let i=0;i<18&&.27+i*.23<=length;i++) {
    const y=24.06+i*.23
    tile(x,y,.51,.55,.21,modern?'#bcc0b3':'#e2af6e',modern?'#676663':'#875032',.85)
    if(i%2===0) line([...iso(x+.07,y+.05,.52),...iso(x+.48,y+.05,.52)],modern?'#fff5b9':'#ffe19f',1.3)
    if(i%4===2) face(x+.56,y,.21,-1,()=>{
      dot(0,0,9,'#364552','#182a3d',3)
      dot(0,0,4.2,'#121f2b','#65737b',1.4)
      line([-4,-9,4,-9],'#758389',1.4)
    })
  }
  for(const y of [24.42,25.79,28.03]) if(y<24+length) at(x+.23,y,.52,()=>{
    const paint=gradient(-7,0,7,0,modern?'#283745':'#703923',modern?'#c6cfc6':'#de9d5a','#304055')
    oval(0,0,9,4,paint)
    rect(-7,-16,14,16,paint,ink,1,2)
    oval(0,-15,9,5,modern?'#e4ad43':'#e3bf8a')
    oval(0,-14,5,2.4,null,'#4c3a2f',1)
    for(const z of [-7,-4]) oval(0,z,8,2,null,'#ffe9ac',1.7)
  })
}

function dockConstruction(s) {
  const t=motionTime(s)
  const exit=dispatchMotion(s)
  const launch=exit?.delivery==='launch'
  if(!s.water.dock&&!launch) {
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
    const era=shopEra(s)
    const structure=()=>{
      dockPier(-6.25,length,era)
      if(f>.6) buildingHull(f,era)
      dockPier(-3.69,length,era)
    }
    if(launch) {
      dockPier(-6.25,length,era)
      launchVessel(s,exit)
      dockPier(-3.69,length,era)
      if(!exit.age) craftsperson(t,-3.43,26.38,.53,-1,true)
    } else if(f===1) {
      at(-4.7,26,0,()=>{
        cached('dock-piers-'+era,-192,-189,386,322,()=>at(4.7,-26,0,structure),2)
      })
      craftsperson(t,-3.43,26.38,.53,-1,true)
    } else {
      structure()
      craftsperson(t,-5.98,23.76+length,.53,1,false)
      craftsperson(t,-3.42,23.76+length,.53,-1,true,2)
      workSign(-4.7,25.9,2.4,f,tr('Baudock'))
    }
  }
  hitBox('water',-4.68,26.23,-1.45,180,167,'Baudock','Hafen & Umwelt')
}

function floatingDebris(s,x,y,i,panel='water') {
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
  hitBox(panel,x,y,-.28,40,45,fish?'Fischsterben':'Treibgut',panel==='water'?'Hafen & Umwelt':'Rathaus')
}

function harborWarning(x,y,panel='water') {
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
  hitBox(panel,x,y,-.1,53,102,panel==='water'?'Giftiges Wasser':'Teich gesperrt',panel==='water'?'Hafen & Umwelt':'Rathaus')
}

function effluent(s) {
  const t=motionTime(s),dirt=s.water.current.dirt
  const flow=Math.min(1,dirt/13)
  const [x,,height]=riverOutlet
  pipe([...iso(x,21.64,.15),...iso(x,21.64,height),...iso(...riverOutlet)],12)
  face(...riverOutlet,1,()=>{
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
    hitBox('water',-11.13,25.79,-2.14,345,306,'Küstenfrachter',siteAt(s,9).name)
  })
  enqueue(16.3,()=>latticeCrane(t,-6.94,23.69,true,shopEra(s),siteAt(s,9).name))
  enqueue(21.86,()=>dockConstruction(s))
  enqueue(23.1,()=>effluent(s))
}
