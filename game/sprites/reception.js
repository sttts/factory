'use strict'

// The flight is open on both sides. Paint its two balustrades in separate passes
// so a descending visitor always appears between them.
function stairRail(x,era) {
  const {steps,landing,level,depth}=officePlan
  const paint=['#d98c40','#e8912c','#f9bb23','#57c8b4'][era]
  const point=(i,h)=>{
    const [,y,z]=stairPoint(i)
    return iso(x,y,z+h)
  }
  for(const i of [1,4,7,steps]) {
    pipe([...point(i,0),...point(i,.68)],1.27)
    dot(...point(i,.67),2.65,paint,ink,1)
  }
  for(const h of [.31,.68]) {
    const rail=[...iso(x,landing,level+h-.1),...point(steps,h),...iso(x,depth,level/(steps+1)+h)]
    line(rail,ink,h<.5?1.8:5.2)
    if(h>.5) line(rail,paint,2.7)
  }
}

function stairs(era) {
  const {flight:x,landing,level,depth,steps}=officePlan
  const run=(depth-landing)/steps
  for(const a of [x+.06,x+.94]) {
    const beam=[...iso(a,landing,level-.12),...iso(a,depth,.065)]
    line(beam,ink,9)
    line(beam,darkSteel[1],6.1)
    block(a-.06,depth-.08,0,.13,.16,.07,steel)
    pipe([...iso(a,landing,level-.16),...iso(a,landing,.06)],2.8)
  }
  for(let i=1;i<=steps;i++) {
    const [,y,z]=stairPoint(i)
    block(x,y-run/2,z-.07,1,run,.07,era?steel:wood,ink,1)
    for(const v of [-.06,.04]) line([...iso(x+.1,y+v,z),...iso(x+.9,y+v,z)],era?'#49687f':'#a55d32',.88)
    line([...iso(x+.02,y+run/2,z),...iso(x+.98,y+run/2,z)],'#ffda69',1.25)
    for(const u of [.07,.93]) dot(...iso(x+u,y,z),1.2,ink,null)
  }
}

// Broad joists, riveted knees and an L-shaped floor keep the stairwell open.
function officeDeck(era,rich) {
  const {flight,partition,depth,level,landing}=officePlan
  for(const x of [.04,flight-.17]) for(const y of [.2,depth-.2]) {
    block(x,y,0,.13,.13,level-.15,darkSteel)
    block(x-.04,y-.04,0,.21,.21,.12,steel)
    pipe([...iso(x+.07,y+.07,level-.66),...iso(x+(x<1?.52:-.4),y+.07,level-.18)],2.8)
  }
  block(0,.14,level-.24,flight,depth-.14,.24,darkSteel)
  block(flight,.14,level-.23,1,landing-.14,.23,steel)
  for(let i=0;i<7;i++) {
    const a=flight+.08+i*.13
    line([...iso(a,.21,level),...iso(a,landing-.06,level)],'#536475',.9)
  }
  for(let i=0;i<8;i++) {
    const y=.14+i*.25
    tile(.01,y,level,flight-.01,.25,era>=2?['#cde4e4','#e0f0ef'][i%2]:['#fdde9c','#ffebb2'][i%2],'#927963',.6)
  }
  tile(.01,partition,level,flight,depth-partition,'#cc9051',ink,1)
  for(let i=.18;i<flight;i+=.29) line([...iso(i,partition,level),...iso(i,depth,level)],'#a05a39',1)
  for(const [a,b,side,length] of [[0,depth,-1,depth-.14],[0,.14,1,flight]]) {
    face(a,b,level+2.01,side,()=>{
      const span=length*unit
      rect(0,0,span,96,gradient(0,0,0,80,'#8dcacc','#e3ffff','#91ced1'),ink,1.6)
      const bars=4
      for(let j=0;j<bars;j++) {
        const start=j*span/bars
        rect(start+2,3,span/bars-4,66,gradient(0,0,0,80,'#66aabb','#fffcdb','#afdfd7'),ink,1.15)
        line([start+5,53,start+20,7],'#ffffff73',3.3)
        line([start+11,55,start+23,18],'#ffffef99',1.5)
      }
      rect(0,69,span,27,rich?'#7b3731':era>=2?'#256d78':'#628179',ink,1)
      for(const h of [2,21,69,93]) {
        rect(0,h,span,3.8,rich?gold[2]:'#26535a',ink,1)
        line([1,h+.7,span-1,h+.7],rich?gold[0]:'#98ded1',1)
      }
    })
  }
}

// A dented card index in the early years, enamelled files and matching upholstery later.
function receptionFurniture(era,rich,lean) {
  const {level}=officePlan
  const metal=rich?['#ffeab1','#ac653d','#763b30']:era?steel:['#b5c3a6','#7f927a','#5b705e']
  block(.05,.21,level,.52,.65,1.23,metal)
  face(.06,.87,level+1.23,1,()=>{
    for(let i=0;i<4;i++) {
      const row=2+i*14
      rect(1,row,22,12,metal[1],ink,1,1.6)
      rect(6,row+2,12,4,'#fff5cf',ink,.8,1)
      line([8,row+9,16,row+9],ink,2.6)
      line([8,row+8.5,16,row+8.5],metal[0],.95)
    }
  })
  for(let i=0;i<4;i++) {
    const x=.1+i*.1
    block(x,.32,level+1.23,.1,.31,.32+.1*(i%2),[steel[0],['#bc3126','#eff8ef','#153b50','#c68548'][i],ink],ink,.85)
    dot(...iso(x+.05,.63,level+1.33),1,steel[0],null)
  }
  block(.04,1.04,level,.49,.61,.59,metal)
  at(.29,1.33,level+.6,()=>{
    oval(0,0,13,5,'#5940314d',null)
    rect(-9,-25,19,24,gradient(-9,0,11,0,ink,era?'#287282':'#aa3430',ink),ink,1.3,4)
    rect(-6,-18,14,14,ink,null,0,2)
    rect(-9,-25,19,5,steel[1],ink,1,3)
    dot(-4,-22.5,1.2,lean?'#f7453c':'#baff8c',ink,.7)
    rect(-6,-12,10,10,'#fff9cf',ink,1,3)
    oval(-1,-12,5,2,'#733927',ink,1)
    line([4,-10,8,-10,8,-6,4,-6],'#fff4c4',1.4)
  })
  for(const x of [1.65,2.16]) {
    const y=.36
    for(const d of [-.13,.14]) for(const w of [-.16,.16]) {
      line([...iso(x+w,y+d,level),...iso(x+w,y+d,level+.35)],ink,2.3)
    }
    const cushion=rich?['#f5ba66','#b13847','#6e2131']:era?green:wood
    block(x-.2,y-.19,level+.3,.43,.42,.09,cushion,ink,1)
    face(x-.22,y-.16,level+.83,1,()=>{
      rect(0,0,23,23,cushion[1],ink,1.45,5)
      rect(2,2,19,19,null,cushion[0],1,4)
      if(lean) line([7,3,12,10,10,14,15,20],ink,1.2)
      else for(const i of [7,15]) dot(i,11,1.1,cushion[2],null)
    })
  }
}

// The high red bun, scalloped fringe and horn rims must also read at play zoom.
function officeSecretary(t,overdrawn,period,pose={}) {
  const {gesture='phone',sit=0,turn=1,lift=1,walk=0,cue}=pose
  const blush=gesture==='cover'||overdrawn
  const skin='#ffc899',hair='#9b3820',jacket='#952542',golden='#ffd163'
  const phone=gesture==='phone'||gesture==='cover'
  const raised=gesture==='glasses'
  const bob=Math.sin(t*3)*.65+sit*8
  oval(0,0,14,5,'#3524384a',null)
  for(const a of [-1,1]) {
    const x=a*4+sit*6+walk*7*a
    limb([a*4,-24,x,-4],skin,4.2)
    oval(x+2,-3,5,2.7,'#4e2833')
  }
  local(0,bob,()=>{
    ctx.scale(turn,1)
    coachwork('M-9 -44 Q-12 -43 -11 -35 L-13 -16 Q-4 -11 11 -16 L9 -36 Q9 -45 -9 -44Z',
      gradient(-12,-38,11,-38,'#561c30',jacket,'#d85263'),ink,1.65)
    poly([-8,-44,7,-45,5,-32],'#fff4cf',ink,1)
    poly([-9,-42,-6,-45,4,-33,-6,-38,-4,-39],jacket,ink,1)
    dot(-1,-36,2.4,golden,ink,.9)
    dot(-2,-37,.8,'#fffada',null)
    for(const y of [-30,-25]) dot(2,y,1,golden,null)
    local(0,-54+(raised?-1:0),()=>{
      ctx.rotate(cue?cue.tilt:raised?-.15:phone?-.04:walk*.05)
      oval(-9,-12,9.3,8.7,'#823324',ink,1.45)
      coachwork('M-16 -12 Q-17 -21 -7 -19 Q-3 -18 -3 -12 Q-6 -19 -13 -14Z','#ce5d2f',null)
      line([-15,-15,-12,-17,-9,-17],'#fdb966',1.25)
      line([-11,-6,-5,-16],golden,1.65)
      oval(0,0,12,12,skin,ink,1.55)
      coachwork('M-10 7Q-19 -8 -7 -14Q1 -19 11 -12Q17 -7 11 -5Q7 -4 5 -9Q1 -3 -7 -3L-9 7Z',hair,ink,1.6)
      coachwork('M-8 -9Q-4 -17 6 -13Q1 -13 1 -10Q-3 -7 -8 -9','#d96232',null)
      line([-12,-5,-9,-9,-5,-10],'#ffaf62',1.35)
      line([-4,-3,-1,-4,2,-3],hair,1.25)
      line([6,-4,9,-4,11,-3],hair,1.25)
      if(blush) oval(0,5,5,2,'#de484d91',null)
      for(const x of [1,9]) dot(x,-.15,1.16,ink,null)
      local(0,raised?3:-.2,()=>{
        line([-11,-1,-4,-1,9,0],'#073b42',1.8)
        for(const x of [1,9]) {
          local(x,0,()=>{
            if(x===9) ctx.scale(-.85,1)
            coachwork('M-5 -2 Q-4 5 1 4 Q4 4 3 -1 Q1 -3 -5 -2Z','#adffff4d','#063c43',1.62)
            line([-3,-1,-1,-.8],'#fffdea',.9)
          })
        }
      })
      line([4,1,6,3,4,4],'#a3543d',1)
      if(gesture==='cover'||gesture==='phone'&&t%.35<.21) oval(4,7,2.6,1.8,'#af2045','#711631',.8)
      else line([1,6,4,7,7,6],'#a61734',1.6)
      dot(-9,6,2.7,golden,ink,1)
      dot(-10,5,1.2,'#fff5ce',null)
    })
    const hand=(a,x,y)=>{
      limb([a*9,-40,a*13,-31,x,y],jacket,6.6)
      oval(x,y,3.8,3.35,skin,ink,1.2)
    }
    if(phone) {
      local(-17+5*lift,-26-25*lift,()=>{
        ctx.rotate(-1.28*lift)
        receiver(period)
      })
      hand(-1,-16+4*lift,-26-21*lift)
    } else hand(-1,-10+walk*4,-24)
    if(cue) {
      const [x,y]=visualHand(cue,18,-39)
      if(cue.id!=='carriage'&&cue.id!=='in-tray') local(x,y,()=>handAction(cue))
      hand(1,x,y)
    } else if(gesture==='chair'||gesture==='door') {
      const y=gesture==='chair'?-49:-29
      limb([9,-39,15,-36,23,y],jacket,6.5)
      oval(23,y,4,3.5,skin,ink,1.3)
      limb([25,y,29,y-1],skin,2.8)
    } else if(gesture==='cover') hand(1,-5,-43)
    else if(raised) hand(1,11,-51)
    else if(gesture==='file') {
      const y=-35+Math.sin(t*5)*3
      poly([5,y,18,y-5,23,y+10,8,y+13],'#fff4c4',ink,1.1)
      line([7,y+1,17,y-2],'#c8232d',2.2)
      hand(1,14,y+9)
    } else hand(1,11,-24+Math.sin(t*10)*1.5)
  })
}

function receiver(period) {
  const bakelite=period<1970?'#372832':period<1990?'#c2362b':'#235965'
  rect(-9,-2.5,18,5,bakelite,ink,1,2.5)
  for(const a of [-8,8]) oval(a,1,3.6,4,bakelite,ink,1)
  line([-7,-1,5,-1],'#ffedc583',1)
}

function secretaryDesk(t,period,tier,lift,lean,cue) {
  const {level,secretary:[u,v]}=officePlan
  const x=u-.69,y=v+.43,z=level+.63
  const walnut=tier>=7?['#ecaa5e','#98442c','#683321']:wood
  for(const a of [x+.03,x+1.12]) block(a,y+.04,level,.31,.52,.57,walnut,ink,1)
  block(x+.02,y+.51,level+.13,1.42,.09,.43,walnut,ink,1.15)
  block(x,y,z-.07,1.47,.65,.07,walnut)
  face(x+.06,y+.61,z-.12,1,()=>{
    rect(0,0,64,18,'#8b422a','#ffd394',1,2)
    rect(2,2,60,14,tier>=7?'#6c2637':'#245456',ink,.8,2)
    for(const a of [9,40]) line([a,9,a+14,9],gold[0],1.6)
    if(lean) for(const i of [1,5,9]) line([52+i,17,51+i,13],'#392d23',1)
  })

  // Carbon paper, carriage and keys give way to a terminal, then a flat display.
  at(x+.66,y+.4,z,()=>{
    oval(0,2,15,6,'#513a334a',null)
    if(cue?.id==='carriage') handAction({...cue,show:1})
    else if(period<1980) {
      local(-t%2.1*2,0,()=>{
        rect(-10,-19,18,12,'#fffedf',ink,.85,1)
        for(let i=0;i<3;i++) line([-7,i*2-17,4,i*2-17],'#797773',.75)
        rect(-13,-12,26,4,ink,null,0,2)
        dot(13,-10,2.2,'#f1dcc7',ink,.8)
      })
      coachwork('M-11 -10 Q-14 -6 -12 0 L11 4 L12 -8Z','#397772',ink,1.35)
      for(let j=0;j<2;j++) for(let i=0;i<6;i++) dot(i*3.35-8,-5+j*3+.18*i,.93,'#fff8df',null)
      line([-6,1,5,2],ink,1.7)
    } else {
      const modern=period>=2000
      rect(-6,-3,14,5,steel[2],ink,1,2)
      rect(-12,-21,25,19,modern?ink:'#f3d9ac',ink,1.2,modern?1.5:4)
      rect(-10,-19,21,14,modern?'#256887':'#143a33',ink,.8,1)
      for(let j=0;j<4;j++) line([-8,-17+j*3,8-j*2,-17+j*3],modern?'#cdf8ff':'#8bee88',.95)
      dot(8,-3.3,.8,'#f4cc47',null)
    }
  })
  at(x+.23,y+.31,z,()=>{
    rect(-8,-5,17,9,period<1970?'#2a3035':'#e07042',ink,1,3)
    if(period<1970) {
      oval(0,0,5,3.3,'#efd5ae',ink,1)
      for(let i=0;i<8;i++) dot(Math.cos(i*.79)*3,Math.sin(i*.79)*2,.65,ink,null)
    } else for(let j=0;j<2;j++) for(let i=-1;i<2;i++) rect(i*3-1,-1+j*2.5,2,1.4,ink,null)
    if(!lift) local(0,-6,()=>receiver(period))
  })
  if(cue?.id==='in-tray') {
    at(x+1.15,y+.37,z,()=>handAction({...cue,show:1}))
    return
  }
  const stack=lean?6:tier>=7?3:2
  for(let i=0;i<stack;i++) {
    tile(x+1.03,y+.19,z+i*.031,.34,.34,i===stack-2?'#df4933':'#fff4d8','#623a2a',.65)
  }
  line([...iso(x+1.1,y+.27,z+stack*.031),...iso(x+1.3,y+.27,z+stack*.031)],'#55717d',.9)
}

function officeClamp(n) {return Math.max(0,Math.min(1,n))}

// The last pause before the knock is Hilde finishing a call and directing
// the visitor inside. During a spoken line she acts out the same gesture.
function secretaryPose(s,t,visitor) {
  const {secretary:[u,v],partition}=officePlan
  const turn=t%25
  const message=$('#win-reception')&&typeof hildeGesture==='function'?hildeGesture(s):null
  let gesture=message||['phone','cover','glasses','file','chair',null,'door',null][
    [5,6,9,14,16,19,22,25].findIndex(end=>turn<end)]
  let travel=gesture==='file'?officeClamp(Math.min(turn-9,14-turn)*1.5):0
  let lift=gesture==='phone'||gesture==='cover'?officeClamp(Math.min(turn,6-turn)*4):0
  let door=gesture==='door'?officeClamp(Math.min(turn-19,22-turn)*1.6):0
  if(!visitor&&!message&&visualFrame&&(!travel&&!door&&!lift||visualFrame.active?.role==='reception')) {
    const o=s.fittings[0]
    const cue=visualFor(s,o,'reception',o.x+u,o.y+v,officePlan.level)
    if(cue) return {cue,x:u,y:v,gesture:null,lift:0,sit:1}
  }
  if(message) {
    lift=+(gesture==='phone'||gesture==='cover')
    travel=door=0
  }
  if(visitor) {
    const current=s.briefings.current,age=s.time-current.start
    const call=current.phase==='climb'?officeClamp(Math.min(age*6,(stairDays-.14-age)*6)):0
    lift=call
    travel=0
    door=officeClamp(1.7-Math.abs(visitor.y-partition))*(1-call)
    gesture=call?visitor.waiting?'cover':'phone':visitor.waiting?'chair':'door'
  }
  const moving=travel||door
  return {
    gesture,lift,sit:1-officeClamp(moving*3),turn:travel||gesture==='door'?-1:1,
    walk:moving&&moving<1?Math.sin(t*14):0,
    x:u-.55*travel+.62*door,y:v+.04*travel+.24*door
  }
}

function reception(t,period,tier,lean,pose) {
  const {level,secretary:[u,v]}=officePlan
  const {x,y,lift}=pose
  at(.29,1.33,level+.87,()=>{
    const h=t%2
    line([-1,-5,2,-10-h*4,-1,-15-h*5,1,-20-h*6],'#ffffeba8',1.5)
  })
  at(u,v,level,()=>{
    rect(-14,-42,27,32,lean?'#957447':tier>=6?'#ad4353':'#2e7970',ink,2,7)
    rect(-11,-38,21,22,null,'#ffecb78c',1,5)
  })
  at(x,y,level,()=>officeSecretary(t,lean,period,pose))
  secretaryDesk(t,period,tier,lift,lean,pose.cue)
  if(lift&&period<2000) {
    const [a,b]=iso(x,y,level),[c,d]=iso(u-.46,v+.74,level+.63)
    line([c-8,d,c-14,d-5,a-22,b-24,a-15,b-23-18*lift],ink,1.4)
  }
}

// Pocket doors slide along the wall. A low glazed sill and a pair of white
// highlights describe the cutaway without mullions across faces.
function officeDoor(inner,open,rich) {
  const {flight,partition,entry,aisle,level,depth}=officePlan
  const trim=rich?'#b57b32':'#28696a',frame=rich?'#fff08c':'#9ae3d5'
  const span=.82
  const x=inner?aisle-span/2:flight,y=inner?partition:entry+span/2
  face(x,y,level+1.91,inner?1:-1,()=>{
    const w=span*unit
    const panel=(a,b,h)=>{
      const tint=gradient(0,8,b,85,'#d7ffff30','#53bac020','#17687348')
      rect(a,92-h,b,h,tint,'#1847549c',.85)
      rect(a,86,b,6,trim,ink,1.2)
      line([a,86,a+b,86],frame,.85)
      for(const i of [6,12]) line([a+i,82,a+i+7,70],'#fffce283',1.35)
    }
    if(inner) {
      panel(-x*unit,x*unit,40)
      line([-x*unit,52,-1,52],trim,2)
      rect(-68,58,65,16,'#194647',gold[0],1.3,2)
      ctx.textAlign='center'
      ctx.font='bold 11px Georgia, serif'
      ctx.fillStyle='#ffedb4'
      ctx.fillText('H. BAND',-36,70)
    } else panel((y-depth)*unit,(depth-y)*unit,27)
    for(const a of [-1,w]) {
      rect(a-1,0,2.4,92,trim,ink,.75)
      line([a-.25,1,a-.25,90],frame,.75)
    }
    rect(-2,-2,w+5,5,trim,ink,1)
    line([-1,-1,w+2,-1],frame,.75)
    local(-open*(w-1),0,()=>{
      panel(1,w-1,85)
      rect(w-2,5,2.2,85,trim,ink,.75)
      line([w-6,43,w-6,53],ink,3.8)
      line([w-6,43,w-6,53],gold[0],1.7)
      rect(4,inner?50:23,w-9,12,'#174046','#ffdb79',1.1,2)
      ctx.font='bold 8px Georgia, serif'
      ctx.fillStyle='#ffedb4'
      ctx.textAlign='center'
      ctx.fillText(inner?'DIR.':'H.B.',w/2,inner?59:32)
    })
  })
}

function officeDepth(o) {
  return depthAt(o.x+officePlan.flight+.5,o.y+officePlan.depth)
}

// The glass office has room for one framed sample, one invoice and one certificate.
// Newer papers go in the same frame so the stair landing and both desks stay free.
function officeCollection(s) {
  const events=s.achievements
  if(!events?.product) return
  face(1.46,.16,officePlan.level+1.94,1,()=>{
    rect(1,2,43,47,'#493122',ink,1.4,1.5)
    rect(3,4,39,43,gradient(2,4,40,47,'#ffe085','#bb772c','#ffda7f'),ink,1)
    rect(6,7,33,37,'#eff0d0','#643921',1)
    const sample=goodsSample(events.product.product,false)
    ctx.drawImage(sample.canvas,6,6,34,32)
    rect(13,36,19,5,'#c39a43',ink,.8,1)
    line([16,38,28,38],'#744323',1.1)
    for(const [i,show] of [events.invoice,Object.keys(careerTitles).some(k=>events[k])].entries()) {
      if(!show) continue
      const x=i?47:-21
      rect(x,8,20,28,i?'#c79345':'#75503a',ink,1,1.2)
      rect(x+2,10,16,24,'#fff6ce','#6c5138',1)
      for(let j=0;j<4;j++) line([x+5,14+j*3,x+15,14+j*3],j?'#807564':'#613834',j?.9:1.9)
      if(i) {
        line([x+11,31,x+13,26,x+15,31],'#b93920',1.9)
        dot(x+13,27,2.7,'#c84321',ink,.6)
      } else rect(x+6,27,9,3,null,'#a73821',1)
    }
  })
}

function officeHits(s,o,tier) {
  const {chair,secretary,wait,level}=officePlan
  const hit=([u,v],w,h,id,title,detail)=>hitBox(id,o.x+u,o.y+v,level-.32,w,h,title,detail)
  hit(chair,134,115,'office','Direktion · '+officeRewards[tier],mark(wealth(s))+' Firmenvermögen')
  const card=wealthCard(s)
  if(card) {
    const [x,y]=officePlan.desk
    hitBox('office',o.x+x+.43,o.y+y+.94,level+.16,42,45,'Wunschzettel',wealthName(s,card))
  }
  for(const point of [secretary,wait]) hit(point,point===wait?86:95,110,'reception','Hilde Band','Vorzimmer')
  const visitor=briefingPose(s)
  if(visitor&&s.briefings.current.key==='union-letter') {
    const {x,y,z,worker}=visitor
    hitBox('worker:'+s.workers.indexOf(worker),x,y,z-.04,34,72,worker.name,'Gewerkschaft')
  }
  if(s.achievements?.product) hitBox('career',o.x+1.92,o.y+.16,level+.95,42,46,'Ziele & Erinnerungen','Erstes Produkt')
}

// During each half-stride one sole stays planted on its tread while the other
// rises above the next nosing. Reversing the path also reverses the gait.
function stairFeet(p) {
  const {level,steps}=officePlan
  if(p.z<=0||p.z>=level) return
  const i=(1-p.z/level)*(steps+1),n=Math.round(i)
  const phase=i-n+.5
  const lift=Math.sin(phase*Math.PI)
  const feet={stride:i*Math.PI}
  for(const a of [-1,1]) {
    const planted=(n%2?1:-1)===a
    const index=planted?n:Math.min(steps+1,Math.max(0,n+2*phase-1))
    const [x,y,z]=stairPoint(index)
    feet[a]=iso(x-p.x+.09*a,y-p.y,z-p.z+(planted?0:.19*lift))
  }
  return feet
}

function office(t,tier,period,s) {
  const {level,flight,entry,aisle,partition,depth,desk,landing}=officePlan
  const era=architectureEra(period),lean=s.money<0,rich=tier>=7&&!lean
  const o=s.fittings[0],trip=visitWhere(s)
  const guest=briefingPose(s)
  const localPose=p=>p&&({...p,x:p.x-o.x,y:p.y-o.y})
  const visitor=localPose(guest),boss=inOffice(trip)?localPose(trip):null
  const traveller=visitor||boss
  const hilde=secretaryPose(s,t,visitor)
  const key=era+'-'+rich+'-'+lean
  cached('office-deck-'+key,-182,-219,365,427,()=>{
    officeDeck(era,rich)
    receptionFurniture(era,rich,lean)
    stairs(era)
  },1.65)

  // Ground staff stay in the normal depth queue. Upstairs bodies share one
  // pass with their own room, between the far and near edges of the glass.
  const draw=p=>{
    if(!p) return
    const feet=stairFeet(p)
    if(p===boss) visitDirector(s,p,visitGeometry(s,s.visit),tier,feet)
    else {
      const {worker,x,y,z,face,walking,waiting,back,distance}=p
      const cue=waiting&&s.briefings.current.key==='union-letter'&&unionLeaflet(s,face)
      local(0,-z*unit,()=>crewSprite(s,worker,x,y,face,walking?'walk':waiting?'idle':'talk',
        {back,stride:feet?.stride??distance*5,variant:workerVariant(worker),cue,feet,showMood:z<level}))
    }
  }
  const inPrivate=p=>p&&p.x<flight&&p.y>=partition
  const openness=(x,y)=>traveller?officeClamp((.65-Math.hypot(traveller.x-x,traveller.y-y))/.36):0
  officeCollection(s)
  reception(t,period,tier,lean,hilde)
  if(traveller&&traveller.x<flight&&!inPrivate(traveller)) draw(traveller)
  officeDoor(true,openness(aisle,partition),rich)
  const [u,v]=officePlan.chair
  const cue=visualFor(s,o,'director',o.x+u,o.y+v,level,tier)
  const anchor=[desk[0]-6.52,desk[1]-1.61]
  local(...iso(...anchor),()=>directorRoom(t,tier,period,s.visit,inPrivate(boss)?
    ()=>local(...iso(-anchor[0],-anchor[1]),()=>draw(boss)):null,cue,s))
  if(inPrivate(visitor)) draw(visitor)
  officeDoor(false,openness(flight,entry),rich)
  // A brass-edged sign hangs on the front beam of the glass office.
  face(0,depth,level+1.83,1,()=>{
    rect(0,0,flight*unit,85,gradient(0,0,87,0,'#83ecf744','#d7ffff06','#92d4e50d'),null)
    for(const x of [6,12]) line([x,35,x+14,4],'#f4fcfe82',1.8)
    rect(-1,0,3.8,87,'#347376',ink,1)
    rect(-1,-1,26,4,'#347376',ink,1)
  })
  block(0,depth-.07,level,flight,.07,.07,darkSteel)
  if(s.identity) face(.1,depth,level+.05,1,()=>{
    rect(0,0,133,19,'#155955',ink,1.7,2)
    rect(2,2,129,15,null,'#efca75',1)
    ctx.textAlign='center'
    ctx.font='bold 12px Georgia,serif'
    ctx.fillStyle='#ffefbf'
    ctx.fillText(s.identity.companyName,66.5,13.8,120)
  })

  // Both rails are outside the glass and fascia. Only the person on the stairs passes between them.
  stairRail(flight+.04,era)
  if(traveller&&traveller.x>=flight) draw(traveller)
  const corner=flight+.96
  pipe([...iso(corner,.14,level),...iso(corner,.14,level+.58),...iso(corner,landing,level+.58)],1.6)
  line([...iso(corner,.15,level+.21),...iso(corner,landing,level+.21)],ink,1.8)
  stairRail(corner,era)
}
