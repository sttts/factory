'use strict'

const crew = [
  ['Erna Kroll','Einrichterin','#2873a0','#de3427',true],
  ['Horst Zink','Maschinist','#4476a4','#4c6270',false],
  ['Karl Müller','Transport','#8c5237','#846035',false],
  ['Greta Berg','Verpackung','#327e84','#f6bc38',true],
  ['Lotte Kurz','Verpackung','#a34333','#c23028',true],
  ['Willi Krause','Lager','#236c9a','#364f54',false],
  ['Emil Koch','Versand','#9e5d38','#675037',false],
  ['Ida Peters','Staplerin','#276899','#cf3328',true],
  ['Otto Stahl','Anlieferung','#46515d','#42413b',false],
]

function limb(points,color,width) {
  line(points,ink,width+2.6)
  line(points,color,width)
}

// These small props pivot with the wrist. The same hand carries stock on the outbound walk.
function heldProp(action,cargo,cycle,work) {
  if(cargo?.id!=null) {
    ctx.translate(4,-5)
    ctx.scale(.57,.57)
    if(cargo.raw) materialLot(cargo.id)
    else if(cargo.parts) {
      for(let i=0;i<Math.min(cargo.n,5);i++) blankPair(cargo.id,0,0,i*.085,13)
    } else printedCarton(cargo.id,cargo.n,cargo.last,0,null,cargo.modelKey)
  } else if(cargo) {
    rect(-8,-18,24,20,'#dca566',ink,1.6,2)
    poly([-8,-18,-3,-23,18,-23,16,-18],'#ffda8a',ink,1.1)
    rect(-1,-18,5,20,'#ffecb6','#b67539',.7)
    for(let i=0;i<4;i++) line([-7,-15+i*4,15,-15+i*4],'#824b28',.9)
  } else if(action==='coffee') {
    ctx.rotate(.21*Math.cos(cycle*4))
    oval(7,-2,4,4,null,ink,2.4)
    rect(-6,-8,12,12,gradient(-6,0,6,0,'#fffada','#93ddd2','#32878a'),ink,1.3,2)
    oval(0,-8,6,3,'#723b20','#ffefbf',1.45)
    for(let i=0;i<2;i++) {
      const f=(cycle+i*.5)%1
      line([-2+4*i,-11,-4+4*i,-13-f*3,-1+4*i,-15-f*5],'#ffffffc0',1.6)
    }
  } else if(action==='lunch') {
    rect(-9,-7,22,12,'#ba4a2d',ink,1.4,3)
    rect(-10,-10,23,6,'#ffd172',ink,1.4,2)
    oval(-3,-10,6,3,'#ffc471','#a85b25',1.4)
    line([-6,-10,-4,-12,-2,-10,0,-12],'#fff4bf',1.4)
    dot(7,-11,4,'#e44523',ink,1)
    line([7,-14,9,-17],'#438938',2.2)
    rect(-1,-5,4,5,'#ffecbe',ink,.8,1)
  } else if(action==='wipe') {
    ctx.rotate(.55*Math.cos(cycle*6))
    poly([-5,-5,9,-7,14,2,9,13,2,9,-6,10],'#98eddb')
    line([-1,7,3,3,9,9],'#339f9b',1.3)
    if(Math.sin(cycle*7)>.45) {
      line([11,-14,11,-7],'#fff4bd',2)
      line([7,-11,15,-11],'white',1.6)
    }
  } else if(action==='read') {
    ctx.rotate(.07*Math.sin(cycle*2))
    const edge=17-5*Math.max(0,Math.sin(cycle*2.7))**8
    poly([-14,-14,0,-10,edge,-15,edge-2,7,0,12,-12,8],'#fff5cd')
    line([0,-10,0,12],'#b99b6b',1)
    line([-11,-10,-3,-8, -11,-9],'#594737',2)
    line([3,-7,edge-3,-10],'#594737',2)
    rect(3,-4,7,6,'#ac8c63','#694f33',.7)
    for(let i=0;i<5;i++) line([-10,-5+i*2.6,-3,-3+i*2.6],'#836642',1)
    line([3,5,edge-5,3],'#836642',1.1)
  } else if(action==='hammer') {
    ctx.rotate(work*1.38+.14)
    limb([0,5,0,-18],'#ce7531',3.3)
    rect(-8,-21,17,7,'#708b97',ink,1.7,1.5)
    if(fineDetail()) line([-6,-19,7,-19],'#edf2e8',1.6)
  } else if(action==='repair'||action==='care') {
    ctx.rotate(1.3*work-.25)
    limb([0,5,2,-14],'#c4cbd0',3)
    limb([-1,-21,-2,-16,2,-13,7,-16,6,-21],'#e1e9e9',2.2)
    if(fineDetail()) {
      line([1,-7,2,-12],'#f4fcff',1.2)
      dot(0,3,1.35,ink,null)
    }
  } else if(action==='notes'||action==='receive') {
    ctx.rotate(.35+.07*Math.sin(cycle*2))
    rect(-5,-19,17,22,'#ac6541',ink,1.5,2)
    rect(-4,-18,15,19,'#fff4d4',ink,.8)
    rect(0,-21,8,4,'#748e94',ink,1.2,1)
    for(let i=0;i<3;i++) line([-2,-13+i*4,8,-13+i*4],'#825c43',1)
    line([2,-6,9,-14-Math.cos(cycle*4)*4],ink,1.8)
  } else if(action==='picket') {
    limb([0,5,0,-38],'#b2723d',2)
    rect(-21,-56,42,19,'#fff0c3',ink,1.6,1)
    ctx.textAlign='center'
    ctx.font='bold 10px sans-serif'
    ctx.fillStyle='#be3429'
    ctx.fillText(tr('STREIK'),0,-43,39)
  }
}

function snore(t) {
  for(let i=0;i<3;i++) {
    const f=(t*.47+i/3)%1
    local(7+f*10+Math.sin(f*7)*4,-f*29,()=>{
      ctx.globalAlpha*=Math.sin(f*Math.PI)
      ctx.scale(.55+f*.7,.55+f*.7)
      const z=[-4,-4,4,-4,-4,4,4,4]
      line(z,ink,4.4)
      line(z,'#fff6ca',2.2)
    })
  }
}

// Folding legs, a canvas sling and a blanket that rises with the sleeper's breathing.
function fieldBed(t,cloth,cap,skin,facing,tucked) {
  ctx.scale(facing,1)
  poly([-32,6,-13,17,36,-10,16,-22],'#211b393f',null)
  for(const [x,y] of [[-25,0],[12,-21]]) {
    limb([x,y-8,x+13,y+8],steel[1],2.6)
    limb([x+13,y-5,x,y+4],steel[1],2.6)
    dot(x+6,y,1.9,'#efaa34',ink,1)
  }
  poly([-33,-9,15,-37,34,-26,-14,2],'#eed69a')
  limb([-14,1,34,-26],wood[0],3)
  oval(17,-30,13,7,'#fff3cf')
  local(16,-34+Math.sin(t*2.6)*.8,()=>{
    oval(0,0,9,8,skin)
    oval(-7,-6,11,4,cap)
    oval(2,-7,9,2,cap)
    line([1,-1,3,0,5,-1],ink,1.4)
    oval(5,3,1.6,1+Math.sin(t*2.6)*.6,'#913831',ink,1)
    // A soap bubble swells on the snore and bursts before the next breath.
    const phase=t%9
    if(phase<2.8) {
      const r=phase*2.3
      oval(8+r,1-r,r,r,'#b4eaf284','#486478',.75)
      if(r>2) dot(8+r*.67,1-r*1.35,r*.24,'#ffffff',null)
    } else if(phase<3.12) {
      for(const [x,y] of [[0,-1],[.9,.4],[-.7,.6]]) {
        const distance=(phase-2.8)*22
        line([14+x*distance,-5+y*distance,14+x*(distance+3),-5+y*(distance+3)],'#fff6cc',1.3)
      }
    }
  })
  const breath=1.6*Math.sin(t*2.6)
  poly([-28,-8,-21,-17,4,-31+breath,16,-24+breath,21,-14,-13,4,-15,-5],cloth)
  for(const d of [0,5]) line([-4+d,-25-d*.56+breath,9+d,-17-d*.56+breath,12+d,-11-d*.56],'#f7cf71',2)
  oval(-25,-10,5,7,'#65412e')
  oval(-17,-6,5,7,'#65412e')
  local(15,tucked?-90:-40,()=>{
    ctx.scale(facing,1)
    snore(t)
  })
}

// A double cough bends the worker forward. Little bursts escape past the crook of the arm.
function coughBurst(f) {
  local(14+f*22,-24-f*12,()=>{
    ctx.globalAlpha*=Math.sin(Math.PI*f)
    ctx.scale(.55+f*.7,.55+f*.7)
    poly([-11,2,-3,-1,-5,-9,1,-5,6,-13,7,-5,14,-5,10,1,16,5,7,5,4,11,-1,6,-6,9,-4,4],'#fff4c9',ink,1.4)
    line([0,2,4,0,3,-4],'#ba4c29',2)
    dot(18,-7,2.1,'#fff2c3',ink,1)
  })
}

function perspiration(cycle) {
  for(let i=0;i<2;i++) {
    const f=(cycle*1.14+i*.47)%1
    local(-12-f*(i?8:15),-35+f*f*19-10*Math.sin(f*Math.PI),()=>{
      ctx.globalAlpha*=Math.min(1,f*7,(1-f)*5)
      ctx.rotate(i?.33:.79)
      ctx.beginPath()
      ctx.moveTo(0,-7)
      ctx.bezierCurveTo(-2,-3,-6,4,0,5)
      ctx.bezierCurveTo(6,4,2,-3,0,-7)
      paint('#4fd6ff','#134259',1.45)
      dot(-1,1,1.3,'white',null)
    })
  }
}

// On-site crews can work at the press before a municipal engine could reach the gate.
function plantFirefighters(s,x,y,fire) {
  const t=motionTime(s)
  const [u,v]=iso(x,y),face=fire.point[0]>u?1:-1
  person(8,x,y,t,face,'work',0,.76,0,1,true)
  local(u,v,()=>{
    ctx.scale(face,1)
    local(17,0,()=>{
      ctx.scale(.55,.55)
      drawSafetyGear('extinguisher')
    })
    line([18,-23,14,-30,18,-36,25,-40],ink,3)
    line([22,-38,29,-43],'#283942',5)
    line([22,-39,28,-43],'#a0cdd4',1.8)
  })
  suppressionJet(fire,u+face*29,v-43)
}

function firstResponse(s,event) {
  const {x,y,look,name,kind}=event,t=motionTime(s)
  person(look,x,y,t,1,'wait',0,0,0,0,shopEra(s))
  const arrived=s.rescue&&gateTime(s,'rescue',s.rescue.start)>=5
  if(arrived||event.helper) {
    person(7,x+.48,y-.36,t,-1,'work',0,.65+.34*Math.sin(t*5),0,4,true)
    at(x+.62,y+.17,0,()=>{
      ctx.scale(.38,.38)
      drawSafetyGear('kit')
    })
  }
  at(x,y,1.8,()=>{
    const r=11+Math.sin(t*5)
    dot(0,0,r,'#c73b26')
    line([-6,0,6,0],'#fff9e2',4)
    line([0,-6,0,6],'#fff9e2',4)
  })
  hitBox('safety',x,y,0,80,106,kind,name)
}

// Draw limbs around separate hip, shoulder, elbow and knee joints. A loaded worker leans into the bar.
function person(id,x,y,t,facing,action='idle',stride=0,work=0,z=0,variant=0,modern=false,cargo=null,back=false,reverse=false,air=clearAir,upset=0,rushed=false,cue,feet) {
  if(cue?.cheer) upset=0
  const [, ,base,hat,scarf]=crew[id]
  const cloth=variant?['#32898b','#b4442a','#82683b','#3c6b97','#386055'][variant%5]:base
  const helmet=modern===true||modern>=2
  const cap=helmet?['#f5ba31','#fff4c2','#f8783a'][(id+variant)%3]:hat
  const skin=['#ffbe85','#d79762','#a45f3d','#ffc493'][variant%4]
  const furious=upset===3
  const red=upset>=2
  const face=furious?['#f33726','#dd2b22','#b52120','#ff4231'][variant%4]:
    red?['#ff7350','#e8593c','#bd3929','#ff795d'][variant%4]:skin
  const light=modern===3?'#c8fa85':helmet?'#efb439':modern===1?'#98c6ce':['#fff5d5','#b2d8d2','#f6e1bb'][variant%3]
  const detail=fineDetail()
  const cycle=t+id*1.73+variant*.84
  const walking=action==='walk'||action==='push'
  const reach=action==='care'?.65+.34*Math.sin(cycle*5):
    action==='wipe'?.65+.34*Math.sin(cycle*7):action==='work'||action==='repair'||action==='hammer'||action==='pack'?work:0
  const anxious=action==='alarm'
  const hot=rushed||air[1]>=sweatLevel
  const choking=air[0]>=coughLevel
  const fit=cycle%4.5
  const cough=choking&&fit<1.1&&!back&&action!=='doze'
  const bend=cough?Math.sin(fit*Math.PI/.55)**2:0
  const freeHand=!cargo&&['work','pack','idle','talk','walk','wait'].includes(action)
  const wipe=hot&&freeHand&&!back&&fit>3.32
  const profile=(id+variant)%5
  const walk=walking ? Math.sin(stride) : 0
  const talk=action==='talk'
  const pant=cloth
  at(x,y,z,() => {
    if(action==='cot'||action==='tucked') {
      fieldBed(cycle,cloth,cap,face,facing,action==='tucked')
      return
    }
    if(action==='doze'&&!cue) local(5,-72,()=>snore(cycle))
    const scale=1-((id+variant)%3)*.028
    const scaleX=facing*scale*(.95+profile*.034)
    ctx.scale(scaleX,scale)
    if (action!=='drive') oval(2,0,15,6,'#22314242',null)
    const hip=-28+Math.abs(walk)*(1.3+profile*.35)+(action==='drive'?6:cargo?2:0)
    if (action!=='drive') {
      for(const side of [1,-1]) {
        const swing=side*walk
        const ankle=feet?feet[side][0]/scaleX-2:side*4+swing*(back?6:cargo?7:10)
        const high=feet?-feet[side][1]/scale:walking ? Math.max(0,side*Math.cos(stride))*(4.4+.65*profile) : 0
        limb([side*4,hip,side*4+swing*4+high*.6,-15-high*.7,ankle,-5-high],pant,7)
        oval(ankle+2,-3-high,6.1,3.3,'#65412e',ink,1.65)
      }
    }

    // An idle breath, glance and blink are dephased across the crew.
    local(0,hip,() => {
      ctx.rotate(.04*Math.sin(cycle*2)+(cough?.13+.32*bend:wipe?-.08:reach*.24)+(action==='push'?.18:cargo?-.09:0))
      const neck=-22+Math.cos(cycle*2.7)*.7
      const salute=action==='wait'||action==='smoke'||action==='watch'
      const pointing=talk ? (detail?Math.sin(cycle*5)*5:0)-14 : 0
      const elbow=action==='push'||action==='drive'
      const snack=action==='coffee'||action==='lunch'
      const holding=snack||cargo||action==='notes'||action==='receive'||action==='picket'||action==='read'
      const hand=cue&&!cue.cheer&&visualHand(cue)
      const handX=hand?hand[0]:cough&&freeHand?9:wipe?6+Math.sin(cycle*8)*7:anxious?7:holding?15:elbow||talk?19:salute?13:action==='hammer'?16+reach*2:3+reach*15-walk*10
      const handY=hand?hand[1]:cough&&freeHand?-25:wipe?-34:anxious?-21:snack?-10-((Math.cos(cycle*4)+1)*(action==='coffee'?5:1.5)):action==='read'?-13:holding?-8:action==='push'?-6:action==='pack'?-20-reach*7:
        elbow?-12:action==='hammer'?-10+reach*13:talk?pointing:salute?-24+Math.sin(cycle)*4:-1-reach*9
      const nearArm=() => {
        if(cue?.cheer) return sceneSleeve(cue,skin,light)
        limb([-5,-16,-4+handX*.44,-5+handY*.24,handX,handY],skin,5.1)
        limb([-5,-16,-4+handX*.25,-10+handY*.14],light,7.3)
        if(cue) local(handX,handY,()=>handAction(cue))
        else if(holding||action==='hammer'||action==='repair'||action==='wipe'||action==='care') local(handX,handY,()=>{
          if(action==='picket') ctx.scale(facing,1)
          heldProp(action,cargo,cycle,reach)
        })
        dot(handX,handY,3.65,skin,ink,1.1)
        if(action==='watch') {
          const y=handY+2
          line([handX-7,y-1,handX-2,y+4],'#813f23',3)
          dot(handX-4,y,3.8,'#ffeabd',ink,1)
          line([handX-4,y-2,handX-4,y,handX-2,y],ink,.85)
        }
        if(wipe) {
          line([handX-2,handY-2,handX+3,handY-5],'#e8f5fc',3)
          line([handX-3,handY+2,handX+3,handY-2],'#f4fcff',4)
        }
        if (action==='smoke'&&!cue) {
          line([handX+1,handY-2,handX+10,handY-4],ink,3)
          line([handX+1,handY-2,handX+10,handY-4],light,1.7)
          dot(handX+10,handY-4,1.25,'#f55a20',null)
          for(let k=0;k<6;k++) {
            const u=(cycle*.5+k/6)%1
            dot(handX+10+u*9+Math.sin(u*11)*2,handY-6-u*25,1.3+2*u,'rgba(255,255,255,'+(.82-u*.8)+')',null)
          }
        }
      }
      limb([6,neck+5,10,-10,elbow?21:8+walk*7+reach*8,elbow?-15:-4-reach*8],skin,5)
      rect(-9,neck,18,-neck+2,light,ink,1.5,6)
      rect(-9,-12,18,15,cloth,ink,1.5,3)
      for(const a of [-5,6]) line([a,-20,a+1,-9],cloth,3.6)
      if(back) {
        line([-5,-19,4,-10],cloth,3)
        line([5,-19,-4,-10],cloth,3)
      }
      rect(-1,-10,7,5,cloth,ink,1,1)
      dot(4,-8,.9,'#ffde70',null)
      rect(-3,neck-6,7,8,skin,ink,1,2)
      local(1,neck-10,() => {
        if(cue) ctx.rotate(cue.tilt)
        else if(action==='doze') ctx.rotate(.41+.19*Math.sin(cycle*2))
        if(!cue&&(action==='read'||action==='lunch')) ctx.rotate(.24)
        if(!cue&&action==='coffee') ctx.rotate(-.16*Math.max(0,Math.cos(cycle*4)))
        ctx.rotate(.085*Math.sin(cycle*3.1)+(talk?Math.sin(t*7)*.11:0))
        if(reverse) ctx.scale(-1,1)
        const hair=['#86462a','#683521','#ab732e','#402821','#aca7a0'][profile]
        oval(-3,-2,10.5,10,hair)
        oval(2,1,9.7,10.6,face,ink,1.45)
        dot(-6,2,3.1,face,ink,1.2)
        oval(11,2,2.3+profile*.44,1.9+(profile%3)*.5,face,ink,1.1)
        if(hot&&!red) oval(2,1,9.3,10.1,'#f2382170',null)
        const blink=cough||wipe||(cue?cue.snap>.8:action==='doze')||detail&&cycle%3.7<.14
        oval(7,-1,1.15,blink?.3:2,ink,null)
        if(upset&&!back) line([3,furious?-6:-5,9,red?-2:-3],ink,furious?2.3:red?1.8:1.35)
        if(detail&&!back) {
          if(!upset) line([4,anxious?-4:-5,9,anxious?-6:-4],ink,1.1)
          if(!blink) dot(7.5,-1.7,.58,'#fff8dc',null)
          if(hot) {
            const drop=(cycle*1.4)%1
            oval(-1,-3+7*drop,1,1.7,'#c4faff','#2982a2',.7)
          }
        }
        if(cue?.cheer) {
          oval(1,4,3.8,1.9,'#db433169',null)
          poly([3,5,7,5.8,10,5,9,7.9,7,9,5,8],'#893e31',ink,1)
          line([4,5.8,7,6.6,9,6],'#fff4d8',1.45)
        } else if(cue&&cue.snap>.3) oval(8,6,1.5,2.5*cue.snap,'#943433',ink,.85)
        else if(cough) oval(8,6,2.6,1.5+bend,'#782722',ink,1)
        else if(talk&&detail&&(!upset||Math.sin(t*15)>.55)) oval(8,6,2,1.3+Math.sin(t*15),'#9e3824',ink,.8)
        else if(furious) {
          poly([3,7,5,4.7,9,5,10,7.2,6,6.6],'#fff4d8',ink,1.1)
          line([6.5,5,6.5,6.5],ink,.6)
        } else if(upset) line([4,7,6,red?5:6,9,6],ink,1.5)
        else line([5,6,7,anxious?4:7,9,6],ink,1)
        if(profile===2&&!scarf) line([-3,6,1,10,7,10],hair,3)
        if(back) {
          oval(-1,0,11,10,hair,ink,1.3)
          dot(9,3,2.7,face,ink,.8)
          line([-8,2,-7,4,-4,5],'#fff4d260',1.6)
        }
        if(!back&&(id===5||variant===4)) {
          oval(7,-1,4,4,null,ink,1.15)
          line([-5,-2,3,-2],ink,1.05)
        }
        if (helmet) {
          oval(-1,-9,11.3,7,cap)
          rect(-12,-7,29,3.8,cap,ink,1.6,2)
          line([-5,-14,0,-15,3,-13],'#fff4c2',1.8)
          if(modern===3) {
            if(!back) rect(0,-5,13,7,'#8ad6ec8c',ink,1,2)
            line([-7,-9,-7,0],ink,2.8)
            oval(-7,1,4,5,'#18617d',ink,1.7)
            line([-9,2,-9,-1],'#e8fffe',1.3)
          }
        } else if (scarf) {
          oval(-9,-4,5,7,'#8a492c')
          poly([-10,-4,-18,-8,-14,-2,-18,3,-9,0],cap)
          oval(-2,-8,11,5.7,cap)
          for(let i=0;i<4;i++) dot(i*4-9,-8+(i%2)*2,1,light,null)
          line([-6,-5,-3,-1],ink,2.6)
        } else {
          oval(-1,-8,11,5,cap)
          oval(7,-6,9,2,cap,ink,1)
          line([-7,-10,1,-11],'#ffffe172',1.4)
          if (!back&&(id===1||id===6)) oval(9,4,3.6,1.6,'#4d3025',null)
        }
      })
      if(modern===1) {
        line([-6,-14,6,-14],'#91c7d7',2)
        rect(-6,-10,5,7,'#c7e9e9',ink,.8,1)
      }
      if(helmet) {
        rect(-8,-6,16,2.5,'#fff37c',null)
        rect(-8,-2,16,2.5,'#fff37c',null)
      }
      if(back&&!cargo) {
        limb([-7,-17,-10,-10,-10-walk*6,-2],skin,5)
        limb([-7,-17,-10,-11],light,7)
      } else nearArm()
      if(hot) perspiration(cycle)
      if(cough) coughBurst((fit%.55)/.55)
    })
    if (action==='wait') {
      const offset=2*Math.sin(t*6)
      for(let j=0;j<3;j++) line([j*6-6,-76+offset,j*10-10,-81+offset],ink,2.3)
    }
  })
}

function trolley(s) {
  const c=s.cart
  const x=c.x+.5,y=c.y+.5
  const driver=evacuation(s)?null:employee(s,2)
  const handoff=driver?c.handoff||0:0
  const action=c.stopped?'wait':c.next?'push':handoff?'pack':'idle'
  const away=!!c.away
  const sign=away?-1:1
  const a=(sign+c.heading)/2,b=(sign-c.heading)/2
  const driverPose=()=>{
    if(!driver||action==='idle'&&driver.pastime) return
    const reach=Math.sin(handoff*Math.PI*2)**2
    crewSprite(s,driver,x-a*.82,y-b*.82,c.heading,action,{stride:c.distance*5.6,reach,back:away})
  }
  if(!away) driverPose()
  partsCart({face:c.heading,distance:c.distance},null,x,y,away)
  const large=s.product>=classicCount
  for(let i=0;i<c.load;i++) {
    let u=x,v=y,z=.29+i*(large?.09:.073),f=0

    // The second reach lifts the top pair onto the actual, possibly rotated, packing bench.
    if(i===c.load-1&&handoff>.5) {
      const bench=s.fittings[1]
      f=2*handoff-1
      u+=f*(bench.x+(bench.rot?.56:.35)-x)
      v+=f*(bench.y+(bench.rot?.35:.56)-y)
      z+=f*(.9+.118*benchStock(s,0)-z)+.32*Math.sin(f*Math.PI)
    }
    if(large) componentTray(s.product,u,v,z)
    else {
      const offset=.12*(1-f)
      blankPair(s.product,u-offset,v+offset,z,9)
      blankPair(s.product,u+offset,v-offset,z+.061*f,9)
    }
  }
  if(away) driverPose()
}

// Wrap at word boundaries, or between characters for Japanese and Chinese.
function speechLines(text,width) {
  const words=/^(ja|zh)$/.test(language)?Array.from(text):text.split(/(?<=\s)/)
  const lines=[]
  let line=''
  for(const word of words) {
    if(line&&ctx.measureText(line+word).width>width) {
      lines.push(line.trim())
      line=''
    }
    line+=word
  }
  lines.push(line.trim())
  return lines
}

// A bubble follows the actual speaker. A change of task ends it, leaving the exchange in the staff window.
function conversation(s) {
  const chat=s.conversations?.[0]
  if(!chat||chat.until<=s.time||!s.talks||s.incident||s.strike||floorPlan||camera.zoom<.65) return
  const task=chat.place==='pack'||chat.place==='press'?chat.place:'talk'
  if(task==='talk'&&chat.place!=='floor'&&s.meeting?.talkId!==chat.id) return
  const pair=chat.people.map(p=>s.workers.find(w=>w.serial===p.serial))
  if(pair.some(w=>!w||w.pastime||!atWork(w,task))) return
  const lines=chatLines(chat)
  const interval=Math.max(1.75,(chat.until-chat.time)/lines.length)
  const turn=Math.min(lines.length-1,Math.max(0,Math.floor((s.time-chat.time)/interval)))
  const side=(turn+chat.voice)%2
  const speaker=pair[side],a=speaker.agent
  const [u,base]=iso(a.x+.5,a.y+(task==='pack'?.06:.5))
  const scale=Math.max(.85,Math.min(2.35,.95/camera.scale))

  // Leave the two gauges visible whichever colleague has the floor.
  const other=pair[1-side].agent
  const rise=Math.max(0,a.x+a.y-other.x-other.y)*dy
  const v=base-moodHeight.idle-rise-16*scale
  const show=camera.zoom>=.92
  local(u,v,()=>{
    ctx.scale(scale,scale)
    ctx.font='bold 14px Trebuchet MS,sans-serif'
    const words=show?speechLines(tr(lines[turn]),210):[]
    const half=show?Math.max(...words.map(line=>ctx.measureText(line).width))/2+11:19
    const h=show?words.length*16+11:24
    const t=motionTime(s)
    const offset=Math.sin(t*4)*1.3
    ctx.translate(0,offset)
    const fill=side?'#ffe5ac':'#e3f9e4'
    rect(-half,-h,half*2,h,fill,ink,1.7,9)
    poly([-5,-1,0,8,6,-1],fill,ink,1.5)
    line([-5,-1,6,-1],fill,2)
    if(show) {
      ctx.textAlign='center'
      ctx.fillStyle=ink
      words.forEach((text,i)=>ctx.fillText(text,0,-h+18+i*16))
    } else for(let i=0;i<3;i++) dot((i-1)*8,-11-Math.max(0,Math.sin(t*8-i))*3,2.1,ink,null)

    // Keep the tap target usable even when the district view reduces the bubble to three dots.
    const height=Math.max(36,h+6)
    hits.push({id:'chat:'+chat.id,u:u-half*scale,v:v+(offset-h)*scale,w:2*half*scale,h:height*scale,
      summary:speaker.name,detail:'Mithören'})
  })
}
