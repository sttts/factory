'use strict'

// The ram and the spokes share a crank angle. A full buffer stops both of them.
function flywheel(x,y,angle) {
  local(x,y,() => {
    ctx.transform(.866,-.5,0,1,0,0)
    dot(-6,-5,28,'#23514b',ink,2.4)
    dot(0,0,27,'#2d534b',ink,2.5)
    dot(0,0,23,null,'#f8ae22',7)
    dot(0,0,26,null,'#ffe997',2)
    ctx.rotate(angle)
    for(let i=0;i<6;i++) {
      line([0,2,0,21],ink,7)
      line([0,2,0,21],'#eb9231',4)
      line([-1,6,-1,18],'#ffe478',1.2)
      ctx.rotate(Math.PI/3)
    }
    dot(0,0,8,'#ffb32a')
    dot(0,0,4,'#a8b7ab')
    dot(-2,-2,1.5,'white',null)
  })
}

function pressFoot() {
  block(.12,.12,0,1.72,1.76,.14,darkSteel)
  block(.19,.18,.14,1.54,1.64,.52,green)
  block(.17,.14,.66,1.58,1.72,.1,steel)
}

function pressHousing() {
  block(.28,.26,.76,.53,1.48,1.32,green)
  block(.27,.29,2.04,1.36,1.42,.28,green)
  block(.53,.44,2.32,.68,1.05,.14,darkSteel)

  // Arched cast housing and its recessed engine cover.
  face(.18,1.76,2.52,1,() => {
    ctx.beginPath()
    ctx.moveTo(0,89)
    ctx.lineTo(0,29)
    ctx.bezierCurveTo(0,-8,64,-6,69,20)
    ctx.lineTo(72,40)
    ctx.lineTo(54,48)
    ctx.lineTo(42,38)
    ctx.quadraticCurveTo(24,33,23,56)
    ctx.lineTo(25,89)
    ctx.closePath()
    paint(gradient(0,0,58,50,'#c7e792','#6eb464','#328467'),ink,2.2)
    line([5,67,5,30,10,17,20,10,35,7,51,9],'#ddf192',2.4)
    rect(17,14,34,14,'#335956',ink,1.5,4)
    for(let i=0;i<6;i++) line([22+i*5,18,22+i*5,25],'#a2c492',2)
    for(const y of [41,58,77]) dot(11,y,2.7,'#acd492')
  })
  face(1.63,1.71,2.35,-1,() => {
    rect(0,0,69,33,gradient(0,0,0,32,'#92c46c','#38815a','#21574d'),ink,2,7)
    rect(6,7,36,13,'#162d34','#ffeeb3',1,2)
    ctx.fillStyle = '#fff2b1'
    ctx.font = 'bold 9px Georgia'
    ctx.fillText('F 50',14,17)
    for(const y of [5,28]) dot(62,y,2,'#b3c781')
    rect(50,32,14,38,'#e7b730',ink,1.6,2)
    for(let j=36;j<69;j+=5) line([53,j,60,j],'#70421b',1.2)
  })
}

function pressBody() {
  pressFoot()
  pressHousing()
  face(.18,1.76,2.52,1,() => {
    rect(1,94,71,22,'#559562',ink,2,2)
    rect(9,99,51,11,'#327462',ink,1,2)
    for(const x of [6,64]) dot(x,105,1.8,'#f4cc63')
  })
  at(1.24,1.08,.82,() => {
    oval(0,3,17,9,'#516873')
    oval(0,0,17,9,'#c7d9de')
    oval(0,-1,13,6,'#526776')
    oval(0,-2,11,5,'#fff5cd',null)
  })
  for(const z of [.22,.54]) {
    block(1.75,.48,z,.04,.68,.035,steel)
  }
}

// Flaking enamel reveals a chalky undercoat. Rust and bolted patches stay until the repair.
function wornEnamel(w,health) {
  if(!(health<65)) return
  const wear=1-health/65
  rect(0,0,w,14,'rgba(151,133,102,'+wear*.46+')',null,0,3)
  const random=randomStream(136+w)
  for(let i=0;i<wear*13;i++) {
    const x=random()*(w-8)+4,y=1+11*random()
    const r=1+random()*3
    oval(x,y,r+1.5,r*.84,'#fff5b990',null)
    oval(x,y,r,r*.75,health<40?'#ad522c':'#716b5d',null)
    if(i%3===0) line([x+1,y,x-1,y+random()*6],'#914321',1)
  }
  if(health<23&&w>50) local(w*.38,1,()=>{
    ctx.rotate(-.08)
    rect(-2,-3,19,17,'#915333',ink,1.3,1)
    rect(-1,-3,17,14,'#968f7c',ink,1.4,1)
    for(const x of [1.5,13]) for(const y of [0,8]) dot(x,y,1.3,'#ffecbe',ink,.8)
    line([5,1,9,6,6,9,10,12],'#4b453d',1.8)
  })
}

// Dust settles on the work surface. A wiping hand removes it gradually, even on a broken press.
function workshopDust(o,woodworking=false) {
  const amount=machineGrime(o)
  if(amount<.03) return
  const random=randomStream(65)
  const color=woodworking?'#b27331':'#54382d'
  ctx.globalAlpha*=Math.min(.84,amount*1.5)
  for(let i=0;i<amount*27;i++) {
    const a=5+random()*55,b=4+random()*19
    oval(a,b,1.4+random()*4,1.4+random()*2,color+'6e',null)
    line([a-1,b-1,a+random()*5,b],woodworking?'#ffe89a':'#473f35',1.05)
  }
}
function wrenchStroke(t) {
  ctx.rotate(-.38+.75*Math.sin(t*5))
  limb([0,5,0,-13],'#eee9cc',4)
  limb([-5,-19,-5,-14,0,-11,5,-14,5,-19],steel[1],3)
  if(Math.sin(t*5)>.84) {
    line([7,-18,14,-22],'#ffca28',2)
    line([6,-21,8,-27],'#fffcc1',2)
  }
}

function machinePatina(o,t) {
  const woodwork=['saw','plane','pulp'].includes(o.type)
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    floor(.34,.36,.83,()=>workshopDust(o,woodwork))
    face(.33,.96,.53,1,()=>wornEnamel(61,o.health))
    if(o.health<40) at(1.34,.93,.01,()=>{
      if(woodwork) {
        for(let i=0;i<9;i++) oval(Math.sin(i*7)*17,Math.cos(i*13)*7,4,1.5,'#f8cb69','#9d5923',1)
      } else if(['circuit','sensor','optics','board','wire'].includes(o.type)) {
        limb([0,-19,-7,-13,0,-7,11,-11,16,-6],'#b53321',2.4)
        line([16,-6,19,-9],'#ffd47d',2.6)
      } else {
        const color=o.type==='coat'?'#058990':'#543c31'
        oval(0,0,13,5,color,ink,1)
        oval(-9,2,7,3,color,null)
        oval(5,1,4,1,steel[0],null)
      }
    })
    if(o.repairedAt!=null&&motionSeconds(o.repairedAt)+2.4>t) at(1.48,.94,.46,()=>wrenchStroke(t))
  })
}

function drawPress(p,t,vent=true,product=0) {
  if(p.operation) return drawFinishing(p,t,product)
  // Unlike the building, the control panel belongs to the machine's installation year.
  const built={month:p.age??0},period=year(built)
  const blank=(x,y,z,r)=>blankPair(product,x,y,z,r)
  const running=p.state==='Läuft'
  const angle=motionPhase(p.phase)*Math.PI*2
  const down=(1-Math.cos(angle))*.5
  const strain=running&&(p.speed>1||utilization(p)>92)
  const shake=running?Math.pow(down,7)*(.6+(1-p.health/100)*1.8+(strain?1.6:0)):0
  at(p.x,p.y,0,() => {
    ctx.translate(shake*.6,shake)
    const [u,v]=iso(.78,.72,2.36)
    const [a,b]=iso(.24-p.x,.72,2.83)
    if(vent) pipe([u,v,u,v-21,a,b],6)
    if(vent) for (const [x,y] of [[u,v-14],[a+6,b+4]]) {
      oval(x,y,7.3,3,'#9bafae',ink,1)
    }
    if(strain&&fineDetail()) local(u,v-21,()=>{
      for(let i=0;i<3;i++) {
        const age=(t*.9+i/3)%1
        ctx.globalAlpha=.55*(1-age)
        oval(age*8+Math.sin(age*7)*4,-age*32,3+age*7,4+age*6,'#fff6d8',null)
      }
    })
    flywheel(...iso(1.13,.09,2.04),angle)
    cached('press',-112,-144,228,260,pressBody)
    // Original cast iron keeps its brass plate. Newly installed drives have a guarded control pod.
    if(shopEra(built)>=2) {
      face(.18,1.78,2.52,1,()=>{
        rect(8,7,48,25,'#cddbdd',ink,2,5)
        rect(12,10,32,18,'#113951',ink,1,2)
        for(let i=0;i<5;i++) {
          const h=running?3+Math.abs(Math.sin(angle+i))*9:3
          rect(15+i*5,25-h,3,h,'#7bf8af',null)
        }
        dot(50,17,3.5,'#f48524',ink,1.1)
        line([47,25,53,25],'#497d8a',2)
      })
      face(1.7,1.72,1.6,-1,()=>{
        rect(0,0,52,34,'#7eddf543',ink,2,2)
        line([12,12,22,4,14,18,26,6],'#ecfffe',2)
        for(const x of [2,48]) rect(x,-3,3,39,'#ffc540',ink,.9)
      })
    }
    if(period>=1970) face(.42,1.82,.61,1,()=>{
      rect(0,0,45,17,'#405667',ink,1.5,2)
      if(period>=1990) {
        rect(3,3,26,10,'#142d37','#d5ddbc',1)
        const height=running?down*6:0
        line([5,10,10,9,13,11-height,16,10,20,7,26,8],'#79ffad',1.5)
      } else {
        for(let i=0;i<3;i++) dot(7+i*10,8,3,i===0?'#d64c32':'#d4d7b1')
      }
      dot(36,8,4,running?'#8cff6d':'#eb5935')
    })
    if(period>=2005) {
      block(.42,1.32,2.4,.15,.15,.45,darkSteel)
      at(.5,1.4,2.87,()=>{
        rect(-5,-19,10,21,ink,ink,1,2)
        for(let i=0;i<3;i++) rect(-4,-17+6*i,8,5,i===(running?2:p.service?1:0)?['#ff5539','#ffcc15','#63ff92'][i]:'#405462',null)
      })
    }
    if(running) {
      // Several strokes shape one blank. Only the last stroke releases it into the buffer.
      const eject=Math.max(0,1-motionSeconds(1-p.phase)/.29)
      blank(1.26+eject*.34,1.08+eject*1.17,.87-eject*eject*.83+eject*Math.min(6,p.buffer)*.125,11)
      if(down>.89) at(1.28,1.09,.92,()=>{
        for(const a of [-1,1]) line([a*17,2,a*23,6],'#ffd454',2.4)
      })
    }
    at(1.27,1.08,1.47-.43*down,() => {
      rect(-6,-20-down*21,12,20+down*21,gradient(-6,0,6,0,'#556673','#fff9da','#7b8b92'))
      rect(-14,-4,28,8,'#627880')
      oval(0,4,14,7,'#9cb3bd')
      line([-9,3,-4,5,2,5],'#ffffff',1.5)
    })
    face(1.66,1.63,2.22,-1,() => {
      dot(43,10,5,p.service ? '#54d6ee' : running ? '#9cfc5d' : '#f05426')
      dot(42,8,1.6,'white',null)
    })
    floor(.38,1.18,.77,()=>workshopDust(p))
    face(.18,1.77,2.52,1,()=>{
      local(9,8,()=>wornEnamel(46,p.health))
      local(1,96,()=>wornEnamel(68,p.health))
    })
    if(p.service>0) at(.65,1.85,1.43,()=>wrenchStroke(t))
    if (p.health < 42) {
      at(1.92,1.64,.16,() => {
        const size=21-p.health*.2
        oval(0,0,size,size*.44,'#4c4540',ink,1)
        oval(8,3,size*.7,6,'#4c4540',null)
        oval(12,5,5,1.7,'#855a40',null)
        oval(-4,-1,4,1,'#a2abc1',null)
        if (running) dot(0,-15+(t*11)%14,1.6,ink,null)
      })
    }
    if (p.service > 0) at(1,1,3.3,() => {
      rect(-19,-6,38,12,'#fcf1d0',ink,2,4)
      rect(-16,-3,32*(1-p.service/6),6,'#24b1ac',null,0,2)
    })
  })
  for(let i=0;i<Math.min(6,p.buffer);i++) blank(p.x+1.6,p.y+2.25,.04+i*.125,13)
}

function tin(x,y,z,painted=true,r=13) {
  at(x,y,z,() => {
    const h=painted ? r*.63 : 3
    oval(0,0,r,r*.49,painted?'#c62225':'#8c979e',ink,1.15)
    rect(-r,-h,2*r,h,painted ? '#e73526' : '#b5c3c4',null)
    line([-r,-h,-r,0],ink,1.2)
    line([r,-h,r,0],ink,1.2)
    oval(0,-h,r,r*.49,painted?'#fff1c1':'#eaf4ed',ink,1.3)
    if (painted) {
      oval(0,-h,r*.82,r*.36,null,'#d32720',1.35)
      for(let j=-1;j<2;j++) dot(j*2.9,-h+(j?-.6:1),1.6,j<0?'#49804c':'#d5291a',null)
      line([-r*.69,-1,-r*.69,r*.24],'#ffca65',1.6)
    }
  })
}

function bench(era) {
  cached('packing-table-'+era,-53,-44,154,133,()=>tableBody(0,0,era),2)
}

// The gap between the two front legs lets a click reach the person sleeping underneath.
function underBench(o,u,v) {
  const [left,top]=iso(o.x,o.y)
  const along=(u-left)/dx*(o.rot?-1:1)
  return along>-.58&&along<.8&&v>top+(along+2)*dy-.72*unit+1
}

function tableBody(x,y,era) {
  const legs=[wood,green,enamelBlue,enamelMint][era]
  shade(x,y,2,1)

  // Reinforced trestles leave the front open for the employee sleeping underneath.
  for(const u of [.1,1.76]) {
    for(const v of [.05,.82]) {
      block(x+u,y+v,0,.14,.14,.74,legs)
      block(x+u-.01,y+v-.01,0,.16,.16,.09,darkSteel)
    }
    block(x+u,y+.18,.22,.11,.64,.08,legs)
  }
  block(x+.15,y+.84,.61,1.69,.09,.13,legs)
  block(x,y,.72,2,1,.13,era>=2?steel:wood)
  floor(x,y,.85,()=>{
    if(era>=2) {
      rect(0,0,96,48,gradient(0,5,85,35,...steel),ink,1.5,2)
      rect(5,4,86,35,era===2?'#e1d7bc':'#c7e9d8',steel[2],.85,2)
      for(let i=0;i<=40;i++) line([8+2*i,47,8+2*i,i%5?45:42],ink,1)
      return
    }
    for(let i=0;i<5;i++) {
      const v=9.6*i
      rect(.5,v,95,9.5,gradient(0,v,0,v+9.5,'#fff0b0','#f8c679','#fddc95'),'#9c552d',.8)
      for(const u of [7,89]) dot(u,v+5,1.25,steel[2],'#663e24',.6)
      const u=15+i*29%48
      line([u,v+4,u+11,v+5,u+22,v+4],'#d39352',.8)
      oval(u+12,v+3,4,1,null,'#d39352',.65)
    }
  })
  for(const u of [2,82]) face(x,y+1,.84,1,()=>{
    rect(u,0,12,8,darkSteel[0],ink,1,1)
    for(const v of [3,9]) dot(u+v,4,1.4,steel[0],ink,.6)
  })
}

// The racks hold flat cartons. Only products counted in the current job reach the benches.
function rack(s) {
  const collecting=employee(s,4)?.agent?.cargo==='boxes'
  cached('packing-stock'+collecting,330,120,255,269,()=>cartonRack(collecting))
}

function cartonRack(collecting) {
  const posts=[10.3,12.76]
  for(const x of posts) block(x,.32,0,.09,.09,2.18,darkSteel)
  for(let i=0;i<3;i++) {
    block(10.3,.3,i*.71,2.55,1,.1,wood)
    for(let j=0;j<4;j++) {
      if(collecting&&i===1&&j===1) continue
      const x=10.43+j*.55,z=i*.71+.11
      block(x,.55,z,.5,.61,.43,wood)
      block(x+.18,.55,z+.01,.1,.62,.43,['#fff3c9','#f7ca87','#b57950'],null)
      face(x,1.17,z+.37,1,()=>{
        rect(2,2,12,8,'#fff6d8','#9a6337',.9)
        line([4,5,10,5],'#514331',1.1)
        line([4,8,8,8],'#514331',1)
      })
    }
  }
  for(const x of posts) block(x,1.22,0,.09,.09,2.18,darkSteel)
}

function jewel(x,y,t) {
  local(x,y,()=>{
    dot(0,1,4.4,'#db9430','#7e4f20',1)
    poly([-4,-2,-2,-5,2,-5,4,-2,0,2],'#80e7fa','#ffef96',1.4)
    line([-3,-2,3,-2,0,1],'white',1)
    const glint=1+Math.max(0,Math.sin(t*3))**18*10
    for(const a of [1,-1]) line([a*glint*.65,-2+glint,-a*glint*.65,-2-glint],'white',1.65)
  })
}

// The walking and seated director share his hair, monocle and hat.
function directorHead(tier,blink=false) {
  const style=tier>=12?'hat':tier>=7?'monocle':tier?'plain':'worried'
  cached('director-'+style+'-'+blink,-23,-34,47,53,()=>{
    const hair='#603120'
    const skin=gradient(-7,-12,6,14,'#fff0bd','#ffbb81','#e77e54')

    // A round jaw, receding hairline and a stray curl over the forehead.
    ctx.beginPath()
    ctx.moveTo(-14,-1)
    ctx.bezierCurveTo(-14,-19,14,-20,15,-2)
    ctx.bezierCurveTo(16,12,4,16,-6,14)
    ctx.bezierCurveTo(-17,12,-16,5,-14,-1)
    paint(skin,ink,1.8)
    oval(-5,-10,3.8,1.1,'#fff6d8',null)
    ctx.beginPath()
    ctx.moveTo(2,-13)
    ctx.bezierCurveTo(10,-16,19,-9,14,3)
    ctx.lineTo(8,5)
    ctx.bezierCurveTo(10,-1,5,0,8,-7)
    ctx.quadraticCurveTo(8,-11,2,-13)
    paint(hair,ink,1.5)
    line([10,-9,12,-7,13,-4],'#bf7240',1.2)
    oval(12,2,4.2,5.1,skin,ink,1.4)
    line([13.5,2,12.5,.5,11,2.5],'#aa4936',1.1)
    oval(2,4,5,3,'#ec70588c',null)

    // His gaze follows the ledger. The brow stays visible under the brim.
    if(blink) line([-10,1,-7,2,-4,1],ink,1.5)
    else {
      oval(-7,0,3.5,4,'#fff8df',ink,1.1)
      dot(-8,1,2.1,ink,null)
      dot(-7.3,.3,.65,'white',null)
    }
    line([-10,-5,-7,-6,-3,-5],hair,2.3)
    if(tier>=7) {
      line([-1,1,8,-1],'#a96218',1.7)
      dot(-7,0,5.3,'#99f7ff33','#99581a',2.2)
      dot(-7,0,5.3,null,'#ffdb54',1.2)
      line([-5,-3,-3,-1],'#fff8db',1.3)
    }

    // Swept moustache, smile and a shiny nose.
    line(tier?[-10,9,-7,10,-4,9,-2,7]:[-11,10,-8,9,-5,10],'#752e20',1.3)
    ctx.beginPath()
    ctx.moveTo(-12,5)
    ctx.bezierCurveTo(-8,1,-6,9,0,5)
    ctx.quadraticCurveTo(-2,10,-11,7)
    ctx.quadraticCurveTo(-17,10,-19,6)
    ctx.quadraticCurveTo(-16,7,-12,5)
    paint(hair,ink,1)
    oval(-13,3,5.8,3.8,gradient(-14,0,-13,6,'#ffbc83','#f47d59'),ink,1.4)
    oval(-15,2,1.9,.85,'#fff2c2',null)
    if(tier<12) return

    // Satin top hat and brass ribbon.
    oval(0,-12,19,3.7,'#243047')
    ctx.beginPath()
    ctx.moveTo(-12,-12)
    ctx.lineTo(-14,-29)
    ctx.quadraticCurveTo(0,-33,14,-29)
    ctx.lineTo(12,-12)
    ctx.quadraticCurveTo(0,-9,-12,-12)
    paint(gradient(-13,0,13,0,'#1c2438','#55627a','#19263b','#2d4056'),ink,1.6)
    line([-11,-16,-3,-15,4,-15,11,-16],'#eaa43a',3)
    line([-10,-17,-3,-16],'#fff4a8',1.2)
  },3.5)
}

function directorSuit(tier) {
  if(tier>=12) return ['#9e4054','#661c39','#39162d']
  if(tier>=6) return ['#53677a','#273850','#131e32']
  if(tier>=2) return ['#9c7353','#694633','#422a23']
  return ['#d5af79','#a87e54','#775237']
}

function seatedDirector(t,tier,suit,breathe) {
  const glance=Math.max(0,Math.cos(t*2*Math.PI/5))**8
  local(0,breathe,()=>{
    // Tailored jacket, notched lapels and a red silk tie.
    oval(0,-26,20+Math.min(5,tier/2),24,gradient(-16,-41,18,-20,...suit),ink,2)
    poly([-15,-46,8,-47,-4,-19],tier?'#fff9e0':'#e2cbab',ink,1.1)
    poly([-10,-42,-3,-43,-5,-38,-2,-27,-5,-22,-9,-29,-7,-38],'#cc3220',ink,1)
    line([-8,-41,-5,-41],'#ff9b53',1)
    for(const side of [-1,1]) local(-4,-43,()=>{
      ctx.scale(side,1)
      poly([11,-3,17,5,12,5,15,8,0,24],suit[0],ink,1.2)
      line([12,9,5,17],'#fff0bc7a',1)
    })
    if(tier>=8) {
      line([-13,-34,-10,-29,-5,-28,3,-32],'#efa025',2)
      dot(-7,-28,1.7,'#fff190','#b67121',.9)
    }

    // He occasionally lifts his chin from the books and blinks.
    local(-4,-56-2*glance,()=>{
      ctx.rotate(-.16+.26*glance+.025*Math.sin(t*4))
      directorHead(tier,t%3.7>3.56)
    })
  })
}

// The ink trail and pen follow the same strokes in the plane of the ledger.
function directorSignature(t) {
  const phase=(t*.4+.1)%1
  const lift=Math.max(0,(phase-.8)*5)
  const progress=Math.min(1,phase/.8)
  const points=[]
  for(let i=0;i<=Math.ceil(progress*32);i++) {
    const f=Math.min(i/32,progress)
    points.push(9+15*f,18-2*Math.sin(10*Math.PI*f)-Math.sin(4*Math.PI*f))
  }
  line(points,'#37577b',1.2)
  return [points.at(-2)-15*lift,points.at(-1),5*Math.sin(Math.PI*lift)]
}

function directorHands(t,tier,suit,breathe,[tipX,tipY]) {
  // The far arm holds the paper steady, or lifts to show off the second ring.
  const wave=tier>=14?Math.max(0,Math.cos(t*2))**3*12:0
  ctx.beginPath()
  ctx.moveTo(-14,-42+breathe)
  ctx.quadraticCurveTo(-22,-42,-31,-27-wave)
  ctx.lineTo(-24,-23-wave)
  ctx.quadraticCurveTo(-18,-31,-12,-32+breathe)
  paint(gradient(-23,-38,-17,-28,...suit),ink,1.5)
  local(-29,-24-wave,()=>{
    line([0,-4,5,0],'#fff2c9',3)
    oval(-1,0,5.2,4.2,gradient(0,-4,0,4,'#ffda99','#f28e5a'),ink,1.4)
    for(const x of [-3,0]) line([x,0,x+1,2],'#b35b37',1)
    if(tier>=14) jewel(-1,-1,t+1)
  })

  // Keep the elbow planted on the desk as the wrist turns.
  const elbowX=11,elbowY=-11
  const wristX=tipX+11,wristY=tipY-6
  const angle=Math.atan2(elbowY-wristY,elbowX-wristX)
  const length=Math.hypot(wristX-elbowX,wristY-elbowY)
  line([wristX,wristY+5,elbowX,elbowY+4],'#672d2636',10)

  // A single outline joins the rounded shoulder, elbow and sleeve over the desk edge.
  const top=-36+breathe
  ctx.beginPath()
  ctx.moveTo(7,top+2)
  ctx.bezierCurveTo(5,top-10,20,top-10,21,top+3)
  ctx.quadraticCurveTo(22,-6,elbowX,-5)
  ctx.lineTo(6,-12)
  ctx.quadraticCurveTo(10,-22,7,top+2)
  paint(gradient(7,-34,21,-24,...suit),ink,1.7)
  line([11,top-3,15,top-3,17,top],suit[0],2.2)
  local(elbowX,elbowY,()=>{
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.moveTo(5,-4)
    ctx.quadraticCurveTo(-1,-9,-length,-5)
    ctx.lineTo(-length,4.8)
    ctx.quadraticCurveTo(3,10,6,2)
    paint(gradient(0,-6,0,6,...suit),ink,1.6)
    line([-length+3,-3,-5,-4],suit[0],1.3)
    rect(-length-3,-5,4.5,10,'#fff4cf',ink,1.2,1.5)
    dot(-length,1,1.1,tier>=6?'#ffd554':suit[1],null)
  })

  // The nib, fingers and barrel share the same moving contact point.
  local(tipX,tipY,()=>{
    oval(5,-6,6.1,4.7,gradient(4,-11,7,-2,'#ffda99','#f28e5a'),ink,1.4)
    poly([0,0,.4,-5,3,-4],'#ffc34a',ink,.85)
    limb([1.7,-4,6,-18],'#163654',1.95)
    line([4,-15,6.2,-14.3],'#ffe289',1.5)
    oval(4,-7,3.4,1.9,'#ffc386','#9a472f',1)
    line([4,-4,7,-4],'#bb5937',.9)
    if(tier>=11) jewel(7,-8,t)
  })
}

// The steel stringers span nine open treads. The director follows the same pitch on business visits.
function officeSteps(era) {
  const edge=['#b77a3f','#e8912c','#f9bb23','#57c8b4'][era]
  const step=i=>2.18-i*.234
  const point=(x,i,h)=>iso(x,.35*i,step(i)+h)
  const rail=x=>{
    for(const i of [0,4,8]) {
      pipe([...point(x,i,-.04),...point(x,i,.66)],1.5)
      dot(...point(x,i,.67),2.65,edge,ink,1)
    }
    line([...point(x,0,.33),...point(x,8,.33)],ink,1.8)
    line([...point(x,0,.67),...point(x,8,.67)],ink,5.2)
    line([...point(x,0,.68),...point(x,8,.68)],edge,2.7)
  }
  for(const x of [.02,.91]) {
    const start=point(x,0,-.04),end=point(x,8.64,-.04)
    line([...start,...end],ink,10)
    line([...start,...end],darkSteel[1],6.5)
    block(x-.06,3.01,0,.13,.17,.07,steel)
    pipe([...point(x,0,-.05),...iso(x,0,.06)],2.8)
  }
  rail(0)
  for(let i=0;i<9;i++) {
    const y=i*.35,h=step(i)
    block(0,y,h-.074,.96,.35,.074,era?steel:wood,ink,1.1)
    for(const v of [.09,.17,.25]) line([...iso(.15,y+v,h),...iso(.81,y+v,h)],era?'#49687f':'#a55d32',.88)
    line([...iso(.02,y+.33,h),...iso(.94,y+.33,h)],edge,1.9)
    for(const x of [.07,.89]) dot(...iso(x,y+.16,h),1.2,ink,null)
  }
  rail(.94)
}

function officeShell(era) {
  for(const x of [6,8.85]) for(const y of [.25,2.65]) {
    block(x,y,0,.14,.14,2,darkSteel)
    block(x-.04,y-.04,0,.22,.22,.12,steel)
    pipe([...iso(x+.07,y+.07,1.63),...iso(x+(x===6?.47:-.33),y+.07,1.99)],2.8)
  }
  block(6,.2,2,3,2.6,.18,darkSteel)
  block(6,.2,2.18,3,2.6,.03,wood)
  block(6,.2,2.21,3,.12,2.19,['#f7dda1','#ffe9b8','#d3ac83'])
  block(6,.2,2.21,.1,2.6,2.19,['#f7dda1','#ffe9b8','#f6d69d'])

  // Wallpaper gives way to wood panelling, then coloured acoustic panels.
  const pitch=[8,13,22,37][era]
  const tone=['#f5deaa','#eec88b','#bbe0e0','#e8f4ec'][era]
  const trim=['#728776','#a0643e','#497186','#387871'][era]
  for(const side of [1,-1]) face(6.11,side===1?.33:2.79,4.38,side,()=>{
    const w=side===1?138:118
    rect(0,0,w,104,gradient(0,0,0,104,'#827567',tone,tone),null)
    rect(0,67,w,37,trim,null)
    for(let i=6;i<w;i+=pitch) line([i,0,i,103],era===1?'#824e305c':'#28455430',1)
    for(const y of [65,100]) rect(0,y,w,4,era>=2?steel[1]:'#ab7349',ink,.85)
  })

  // Rear beams belong behind the director, even at maximum office zoom.
  block(6,.2,2.18,.09,.09,2.25,darkSteel)
  block(6,.2,4.4,3,.1,.1,darkSteel)
  block(6,.2,4.4,.1,2.6,.1,darkSteel)
  face(6.28,.33,4.23,1,() => {
    rect(0,0,52,30,'#9b5631',ink,2)
    rect(3,3,46,24,'#fff6db',ink,1)
    rect(5,5,42,19,gradient(0,5,0,24,'#779eaa','#f9d79c'),null)
    dot(39,12,4,'#fffae2',null)
    poly([6,23,6,9,10,9,11,18,21,13,21,18,31,13,31,18,41,13,41,23],'#94663c','#7e5a36',1)
    for(let x=14;x<39;x+=5) rect(x,19,3,2,gold[0],null)
  })
}

function officeSafe(tier) {
  block(-.02,-.02,0,.78,.76,.08,steel)
  block(0,0,.08,.74,.72,.93,darkSteel)
  face(.74,.72,1.01,-1,()=>{
    rect(2,2,30,40,null,steel[2],1.2,3)
    for(const x of [5,29]) for(const y of [5,39]) dot(x,y,1.4,steel[1],ink,.6)
  })
  face(0,.72,1.01,1,()=>{
    rect(0,0,35,46,'#506873',ink,2,3)
    rect(4,4,27,38,gradient(0,0,27,40,ink,'#452e25'),gold[1],1.2,2)
    for(let i=0;i<Math.min(5,tier-8);i++) {
      const y=40-i*7
      poly([6,y,8,y-6,26,y-6,28,y],gold[1],'#a85e1d',.9)
      line([9,y-5,25,y-5],gold[0],1.4)
    }

    // The safe door swings away from the glass, exposing the combination dial and hinge pins.
    for(const y of [3,32]) rect(31,y,6,9,steel[0],ink,1,1.6)
    ctx.transform(.63,.45,0,1,34,2)
    rect(0,0,27,42,gradient(0,0,27,42,steel[0],steel[1],steel[2]),ink,1.8,2)
    rect(3,3,21,36,null,ink,1,2)
    dot(13,16,7,ink)
    dot(13,16,5.3,gold[1])
    line([13,12,13,16],ink,1.7)
    line([9,29,18,29],ink,4)
    line([9,28,18,28],gold[0],2)
  })
}

// Sloping moulds make the bullion distinct from cartons even at the smallest zoom.
function officeIngot(x,y,z) {
  const corner=iso(x+.28,y+.52,z),top=iso(x+.24,y+.48,z+.14)
  poly([...iso(x,y+.52,z),...corner,...top,...iso(x+.04,y+.48,z+.14)],gold[1],'#934b1b',.9)
  poly([...corner,...iso(x+.28,y,z),...iso(x+.24,y+.04,z+.14),...top],gold[2],'#934b1b',.9)
  tile(x+.04,y+.04,z+.14,.2,.44,gold[0],'#a35b14',.9)
  line([...iso(x+.04,y+.04,z+.14),...iso(x+.04,y+.48,z+.14)],'#ffffd9',1.2)
}

// Hilde takes calls at the open end of the desk. A red ledger brings out the job pages.
function officeSecretary(t,overdrawn,period) {
  const skin='#ffbf8e',jacket=period>=1990?'#377e86':'#963956'
  const bob=Math.sin(t*3)*.65,call=!overdrawn&&t%11<5.5
  const lift=call?Math.min(1,t%11*4,(5.5-t%11)*4):0
  oval(0,0,13,5,'#3524384a',null)
  for(const x of [-4,4]) {
    limb([x,-24,x,-4],skin,4.2)
    oval(x+2,-3,5,2.7,'#4e2833')
  }
  coachwork('M-8 -42 Q-11 -41 -10 -32 L-12 -16 Q-4 -12 10 -16 L8 -36 Q6 -44 -8 -42Z',jacket)
  poly([-7,-42,6,-43,3,-32],'#fff4cf',ink,1)
  dot(0,-37,2,'#efb63b',ink,1)
  local(0,-51+bob,()=>{
    oval(-9,-7,6,6,'#6f3727')
    oval(0,0,10,10,skin)
    coachwork('M-9 5Q-16 -11 -3 -12Q9 -14 11 -6Q4 -4 1 -7Q-1 -3 -7 -1L-7 5Z','#8f4430')
    line([-9,-6,-5,-9,-1,-10],'#da8543',1.6)
    for(const x of [1,8]) {
      oval(x,-1,3.55,3,'#e1f3e7',ink,1.3)
      dot(x+1,-.8,1,ink,null)
    }
    line([-7,-3,-2,-2],ink,1.4)
    dot(-7,4,1.8,'#fff5b0',ink,1)
    oval(5,5,2.2,call?1.1+.8*Math.sin(t*14):.8,'#b52f38',null)
  })

  // The sleeve follows the receiver between the folder and her ear.
  const y=-32-lift*17+bob
  limb([-8,-37,-16,-28,-12,y],jacket,5)
  if(overdrawn) {
    local(7,-32+bob,()=>{
      ctx.rotate(.14)
      poly([-12,-8,0,-6,12,-10,11,7,0,11,-11,8],'#fff9e6')
      line([-9,-5,-2,-4,9,-7],ink,2)
      for(let i=0;i<4;i++) line([-9,-1+2*i,0,1+2*i,9,-2+2*i],'#866b59',.8)
      oval(5,1,4,3,null,'#bd352a',1)
    })
  } else {
    local(-11,y,()=>{
      ctx.rotate(-.25-lift*.38)
      const plastic=period<1990?'#263944':'#417875'
      coachwork('M-2 -10Q-6 -1 -2 9L5 9L5 4L1 3L1 -4L5 -5L5 -10Z',plastic,ink,1)
      line([-2,-7,-3,0,-2,5],'#93bab4',1)
    })
    poly([1,-31,17,-37,20,-23,5,-18],'#efa747')
    line([3,-31,16,-35],'#fff5d4',2)
  }
  dot(-12,y+1,3.2,skin)
  limb([6,-35,12,-25,7,-24+bob],jacket,4)
  dot(6,-25+bob,3,skin)
}

function office(t,tier,period,s) {
  const away=s?.visit,era=architectureEra(period)
  const [u,v]=iso(6,.2)
  cached('office-shell-'+era,u-115,v-222,251,367,()=>officeShell(era),2)
  if (tier>=4) {
    tile(6.15,.59,2.22,2.64,1.94,'#be3d3f','#fcbd4a',2)
    tile(6.27,.71,2.23,2.39,1.7,null,'#ffb640',1.7)
    if(tier>=13) face(6.14,2.67,4.22,-1,()=>{
      ctx.translate(7,6)
      ctx.scale(.77,.8)
      const ochre='#efa133'
      oval(49,25,53,18,ochre)
      for(const x of [18,79]) for(const dir of [-1,1]) {
        limb([x,25,x+dir*6,25+dir*25],ochre,9)
      }
      for(let i=0;i<8;i++) for(const dir of [-1,1]) {
        const x=16+i*9
        poly([x,25-dir*15,x+5,25-dir*15,x+2,25-dir*3],ink,null)
      }
      oval(2,24,15,12,ochre)
      line([97,19,107,13,116,17,116,25,109,24],'#9c500f',3)
      dot(-6,24,5,'#ffecbc')
      dot(-9,24,2,ink)
      for(const y of [12,36]) dot(5,y,3,'#e9982e')
      for(const y of [18,30]) dot(1,y,2,ink)
    })
  }
  if(tier>=3) {
    at(6.45,1.34,2.24,()=>{
      rect(-6,-9,12,10,'#c45d31')
      for(let i=0;i<5;i++) {
        const a=i/4*Math.PI
        limb([0,-10,Math.cos(a)*11,-24-Math.sin(a)*8],'#609644',3.3)
      }
    })
  }
  if(tier>=9) at(8.06,.5,2.21,()=>{
    cached('office-safe-'+Math.min(13,tier),-39,-53,90,104,()=>officeSafe(tier),2)
  })
  if(tier>=15) at(6.51,1.39,2.23,()=>{
    const bob=Math.sin(t*2)*2
    limb([0,-8,0,-36],'#2d3740',14)
    oval(0,-46+bob,10,12,'#ffbc88')
    oval(-3,-52+bob,9,6,'#e3e1d5')
    dot(6,-47+bob,1.3,ink)
    line([1,-39,8,-39],ink,2.4)
    line([6,-43,12,-42],ink,2.4)
    poly([-6,-34,5,-29,6,-34,-6,-29],'#fbf8dc')
    limb([0,-25,-14,-21,-20,-34+bob],'#343a48',5)
    oval(-20,-34+bob,15,4,'#ccd8df')
    oval(-20,-38+bob,10,6,'#dbe9f0')
    dot(-20,-45+bob,2,'#fec447')
  })

  // The desk hides his torso. Both sleeves use the same seat and breathing motion.
  const seat=[7.43,1.29,2.22],sheet=[7.28,1.73,2.94]
  const breathe=Math.sin(t*2)*.7
  const suit=directorSuit(tier)
  at(...seat,()=>{
    if(tier>=2) {
      const leather=tier>=5?['#ee9260','#a53929','#65231f']:['#ecb576','#b77644','#79452b']
      rect(-19,-64,43,59,gradient(-15,-62,21,-40,...leather),ink,2.1,13)
      rect(-16,-60,37,48,leather[1],leather[2],1.3,11)
      for(let y=-51;y<-20;y+=8) dot(21,y,1.2,'#ffdb83',leather[2],.6)
    }
    if(!away) seatedDirector(t,tier,suit,breathe)
  })
  if(away) {
    // The safe stays behind the director while the desk and its lamp cover his shoes.
    const pose=visitWhere(s)
    if(atDirectorDesk(pose)) visitDirector(s,pose,visitGeometry(s,away),tier)
  }
  if(tier) block(6.55,1.65,2.21,1.9,.85,.66,['#e2a35a','#ab6333','#723820'])
  else for(const y of [1.73,2.41]) {
    for(const i of [0,1]) limb([...iso(6.7+i*1.52,y,2.22),...iso(8.22-i*1.52,y,2.87)],'#91999b',3)
  }
  block(6.52,1.61,2.87,1.97,.94,.06,wood)
  if(tier) face(6.58,2.51,2.84,1,()=>{
    rect(2,0,81,27,'#934b2e','#5c352b',1.5,2)
    for(const x of [6,47]) {
      rect(x,4,30,19,'#b97548','#562f21',1.5,1)
      line([x+3,6,x+26,6],'#ffcc7b',1)
      line([x+9,13,x+19,13],'#edaf44',2)
    }
  })

  // Convert the nib's paper coordinates into screen offsets from his chair.
  tile(...sheet,.76,.51,'#fffde0')
  let nib
  floor(...sheet,()=>{
    for(let i=0;i<3;i++) line([4,5+i*4,30,5+i*4],'#8a7973',.9)
    if(!away) nib=directorSignature(t)
  })
  if(!away) {
    const tip=iso(...sheet.map((v,i)=>v-seat[i]+nib[i]/unit))
    at(...seat,()=>directorHands(t,tier,suit,breathe,tip))
  }
  at(8.27,2.2,2.96,()=>{
    oval(4,-5,5,4,null,ink,2)
    rect(-6,-11,11,11,'#fffada',ink,1.3,3)
    oval(0,-11,5.4,2.5,'#855035')
    for(let i=0;i<5;i++) {
      const f=(t*.72+i/5)%1
      dot(2*Math.sin(f*9+t*2),-14-20*f,1.35+f,'rgba(255,255,255,'+(.87-f*.8)+')',null)
    }
  })
  if (tier>=10) {
    for(let i=0;i<Math.min(8,2*(tier-9));i++) {
      officeIngot(8.49-i%2*.31,1.36,2.21+Math.floor(i/2)*.14)
    }
  }
  if(tier>=13) {
    for(let i=0;i<14;i++) at(8.65+(i%3)*.06,1.98+(i%4)*.13,2.23+.065*Math.floor(i/4),()=>{
      oval(0,0,5,2.7,'#ffb20e','#966223',1)
      oval(0,-2,5,2.7,'#fff5a8','#a3741e',1)
    })
  }
  if(period>=2000) {
    block(6.58,2.05,2.96,.6,.36,.04,steel)
    block(6.58,2.31,3,.6,.05,.33,darkSteel)
    face(6.58,2.36,3.31,1,()=>{
      rect(2,1,25,12,gradient(0,0,8,12,'#103146','#437492'),ink,1,1.5)
      if(period>=2010) {
        for(let i=0;i<5;i++) rect(4+i*4.4,10-i,3,i+2,'#90efc8',null)
        line([4,8,9,6,13,7,18,3,24,4],'#ffda67',1.3)
      } else {
        rect(4,3,21,2,'#83bcff',null)
        for(let i=0;i<3;i++) line([5,7+i*2,15-i*2,7+i*2],'#eef8ff',1)
      }
    })
    floor(6.62,2.05,3.01,()=>{
      for(let j=0;j<3;j++) for(let i=0;i<8;i++) rect(i*3.1,j*3,2.5,2.4,'#40535e',null)
      rect(8,10,9,3,'#627e88',null,0,1.4)
    })
  } else if (period>=1980) {
    // The narrow tube widens into a rounded ivory bezel over the swivel stand.
    at(6.81,2.21,2.96,()=>{
      oval(0,0,12,6,steel[2])
      curvedBand(0,7,8,steel[1])
    })
    face(6.56,2.48,3.54,1,()=>{
      poly([0,2,22,-18,34,-18,47,-12,47,0,23,20],gradient(19,-16,22,18,'#fff6d8','#a38d72','#67594e'))
      for(let i=0;i<4;i++) line([29+i*4,5-i*3,29+i*4,10-i*3],ink,1.3)
      rect(0,0,24,22,'#efe3c0',ink,1.5,3)
      rect(2,2,19,15,'#173333',ink,1.3,3)
      for(let i=0;i<4;i++) line([5,5+i*2,17-i*2,5+i*2],'#88e692',1)
      if(t%1<.5) rect(5,13,3,1.5,'#c7ff9a',null)
      dot(19,19,1,'#69df74',null)
    })
  } else at(6.95,2.12,2.96,() => {
    oval(0,0,8,4,'#c69938')
    line([0,0,0,-17],'#8c6620',3)
    rect(-10,-19,21,10,'#159563',ink,1.5,4)
    line([-8,-16,3,-16],'#9dd959',1.7)
  })
  if(s) at(6.32,2.37,2.24,()=>officeSecretary(t,s.money<0,period))

  // The cutaway glass corner has no mullion in front of the boss's face or writing hand.
  for(const [x,y] of [[6,2.7],[8.9,.2]]) block(x,y,2.18,.07,.07,2.25,darkSteel)
  block(6,2.7,4.4,.51,.07,.07,darkSteel)
  block(8.9,.2,4.4,.07,1.3,.07,darkSteel)

  // The tinted glass fades out at the cutaway instead of drawing a post through the desk.
  for(const [x,y,side,span] of [[6,2.77,1,3],[8.94,away?1.39:.2,-1,away?1.38:2.57]]) {
    face(x,y,4.38,side,()=>{
      ctx.scale(side,1)
      rect(0,0,span*unit,2.2*unit,gradient(0,0,span*unit,0,'#72d5e243','#a4eeee00'),null)
    })
  }
  block(8.9,2.69,2.18,.08,.08,.66,darkSteel)
  block(6,2.7,2.23,3,.07,.06,darkSteel)
  block(8.9,away?1.39:.2,2.23,.07,away?1.41:2.6,.06,darkSteel)
  for(const x of [6.18,6.34]) line([...iso(x,2.81,3.51),...iso(x+.29,2.81,4.17)],'#fff9e289',2.2)
  // A brass-edged sign hangs on the front beam of the glass office.
  if(s?.identity) face(6.11,2.81,2.32,1,()=>{
    rect(0,0,133,19,'#155955',ink,1.7,2)
    rect(2,2,129,15,null,'#efca75',1)
    ctx.textAlign='center'
    ctx.font='bold 12px Georgia,serif'
    ctx.fillStyle='#ffefbf'
    ctx.fillText(s.identity.companyName,66.5,13.8,120)
  })
  at(9.06,.4,0,()=>cached('office-steps-'+era,-139,-144,187,248,()=>officeSteps(era),2))
}

// New techniques add separate animated tooling to the original cast-iron press.
function tooling(p,product,t) {
  if(product===0||p.operation) return
  const working=p.state==='Läuft'
  const f=motionPhase(p.phase)*Math.PI*2
  at(p.x+.79,p.y+.85,2.52,()=>{
    if(product===1) {
      rect(-13,-12,28,12,'#63757e',ink,2,2)
      line([-7,-7,7,-7],'#ffe7a4',2)
    } else if(products[product].exhaust) {
      const color=product===2?lacquer[1]:product===3?'#3ca2bf':'#2b906b'
      for(const x of [-10,10]) {
        rect(x-7,-23,14,25,color,ink,1.5,2)
        oval(x,-22,7,3,'#ecede2')
        line([x-4,-16,x-4,-5],'#fff4c0',1.8)
        pipe([x,-24,x,-35,0,-36],2.3)
      }
      for(let k=0;k<6&&working;k++) {
        const a=(t*.78+k/6)%1
        dot(a*18+Math.sin(k*4+a*7)*4,-38-a*37,2+6*a,'rgba(244,215,137,'+(.82-a*.8)+')',null)
      }
    } else {
      rect(-24,-21,48,25,'#365260',ink,2,4)
      rect(-19,-16,28,15,'#142d44','#9bb9bb',1)
      line([-17,-8,-10,-8,-6,-12,0,-5,7,-9],working?'#80ffad':'#949598',1.6)
      dot(16,-11,3.8,working?'#ffd527':'#be4033')
      const a=37+Math.cos(f)*12
      const b=-9+Math.sin(f)*15
      limb([22,-4,40,-27,a+19,b,a+14,b+23],'#f1a32e',8)
      for(const [x,y] of [[22,-4],[40,-27],[a+19,b]]) dot(x,y,5,'#677780')
      line([a+9,b+31,a+9,b+23,a+19,b+23,a+19,b+31],ink,3)
    }
  })
}
