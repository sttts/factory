'use strict'

// Socket coordinates are relative to the machine's unturned foot. The body and all
// sockets share one transform, including in the blueprint and the station portrait.
const dieMounts={
  drive:[.86,1.36,2.76],feed:[1.38,.22,.85],ram:[.97,.94,2.43],
  panel:[.27,1.82,1.96],arm:[1.72,.12,.87],guard:[1.86,.68,.81]
}
const shopMounts={
  drive:[.42,.97,.35],feed:[.08,.32,.78],ram:[1.68,.37,.69],
  panel:[1.33,.98,.98],arm:[.19,.34,.69],guard:[.12,.98,.69]
}
const sawMounts={...shopMounts,feed:[.056,.37,.71]}
const packingMounts={...shopMounts,feed:[.05,.26,.89],arm:[.16,.33,.89],guard:[.08,.98,.88],panel:[1.39,.24,1.42]}
const cellMounts={...shopMounts,feed:[.12,1.51,.79],panel:[.21,1.31,1.94],guard:[.09,1.91,.73]}
const hallMounts={...shopMounts,drive:[.43,1.85,.47],feed:[.1,1.3,.63],ram:[.48,.26,2.46],
  panel:[.17,1.89,1.17],arm:[.2,1.27,.64],guard:[.1,1.96,.68]}

function retrofitProgress(o) {
  return 1-o.fitting.remaining/o.fitting.duration
}

// The die runs on its exposed belt until the mechanic unhooks it. Removing a
// drive leaves a bare seat during the lift, never two motors on the same seat.
function mountingKit(o) {
  if(!o.retrofit&&!o.fitting) return
  const path=retrofitPath(state,o)
  if(!path.length) return
  const mounts=o.type==='bench'?packingMounts:!o.operation&&(!o.type||o.type==='press')?dieMounts:
    o.type==='finish-press'?cellMounts:(o.w>2||o.d>2)?hallMounts:path[1].id==='guide'?sawMounts:shopMounts
  const step=o.retrofit?.stage||1
  const f=o.fitting?retrofitProgress(o):0
  const stage=f>=.78?o.fitting.stage:step
  const era=n=>shopEra({month:o.retrofit?.months[n-2]??state.month})
  const removing=f>=.18&&f<.78&&['drive','ram'].includes(path[step]?.id)
  const hydraulic=path[3]?.id==='ram'&&stage>=4
  return {mounts,path,step,stage,f,era,removing,hydraulic,body:o.retrofit,integrated:machineEra(o)===3}
}

// Form the end of a shaft in the same inclined plane as the wheel face.
function drivePulley(r,a) {
  dot(0,0,r,gradient(-r,0,r,0,...steel),ink,1.3)
  dot(0,0,r*.64,darkSteel[2],ink,1)
  for(const d of [0,Math.PI]) line([0,0,r*.55*Math.cos(a+d),r*.55*Math.sin(a+d)],gold[0],1.9)
  dot(0,0,r*.24,steel[0],ink,.85)
}

function dieTransmission(kit,angle) {
  if(kit&&(kit.hydraulic||kit.removing)) return
  const guarded=kit?.stage>=2
  const [u,v]=iso(1.13,.09,2.04)
  local(u,v,()=>{
    pipe([-9,43,23,36],4)
    const belt=[1,23,17,42,27,42,31,34,21,-4]
    line(belt,ink,4)
    line(belt,'#92543a',1.8)
    local(23,36,()=>{
      ctx.transform(dx/unit,-.5,0,1,0,0)
      drivePulley(9,angle*3)
    })
    if(!guarded) {
      const slip=angle/(Math.PI*2)
      line([22+8*slip,-2+32*slip,23+8*slip,2+32*slip],gold[0],1.5)
      return flywheel(0,0,angle)
    }
    cached('die-guard-'+kit.era(2),-38,-39,77,93,()=>{
      const c=kit.era(2)>=2?enamelBlue:gold
      const shape='M-17 19C-39 -6 -11 -47 16 -31Q27 -25 28 -11L34 32C34 49 17 53 7 39Z'
      local(-5,-3,()=>coachwork(shape,c[2],ink,2))
      coachwork(shape,gradient(0,-29,12,39,...c),ink,1.9)
      coachwork('M-16 -5Q-11 -29 8 -28M22 -13L28 30',null,c[0],2.7)
      for(let j=0;j<4;j++) line([5,j*5-15,17,j*5-22],ink,2.1)
      for(const [x,y] of [[11,-30],[23,35],[0,17]]) dot(x,y,2,steel[0],ink,.95)
    },2)
  })
}

// A two-piece cast shell, longitudinal cooling fins and a live slotted spindle.
function driveMotor(era,angle,small) {
  if(small) ctx.scale(.68,.68)
  cached('drive-shell-'+era,-20,-42,60,65,()=>{
    const c=[red,gold,enamelBlue,enamelMint][era]
    const seat=[-12,9,13,-5,35,3,8,19,-12,14]
    poly(seat,darkSteel[1],ink,1.4)
    for(const i of [0,20]) local(i,-i*dy/dx,()=>{
      oval(0,0,14,16,c[2],ink,1.5)
    })
    coachwork('M-8 -14L13 -26C29 -35 43 -9 29 1L8 14Z',gradient(1,-20,17,10,...c),ink,1.65)
    for(const [x,y] of [[0,-15],[6,-13],[10,-9],[13,-4],[14,2],[13,7]]) {
      line([x,y,x+19,y-11],ink,2.8)
      line([x,y-.6,x+19,y-11.6],c[0],1.3)
    }
    face(0,0,0,1,()=>{
      dot(0,0,15,gradient(-15,-10,11,12,...c),ink,1.8)
      for(let j=0;j<10;j++) {
        ctx.rotate(Math.PI/5)
        line([0,9,0,11],ink,1.5)
      }
    })
    block(.11,-.06,.31,.25,.19,.09,darkSteel)
    line([7,-12,13,-15],gold[0],1.2)
  },2)
  face(0,0,0,1,()=>drivePulley(6,angle))
}

// A serrated brass fence rides on the threaded lead screw at the infeed.
function edgeFence(era) {
  const c=era>=2?enamelMint:gold
  for(const x of [0,.5]) {
    pipe([...iso(x,0,.03),...iso(x,.56,.03)],2.3)
    turnedDrum(x,.57,-.09,4,10,darkSteel)
  }
  face(-.02,.58,.23,1,()=>{
    rect(0,-2,31,16,gradient(0,-2,0,14,...c),ink,1.4,3)
    for(let i=0;i<8;i++) line([4+i*3,0,4+i*3,i%3?3:6],ink,.95)
    line([4,9,26,9],steel[0],1)
  })
  pipe([...iso(.26,.56,.09),...iso(.26,.68,.09)],3.1)
  stationRotor(.26,.69,.09,7,.55,1,red[1])
}

// A dancer arm takes up slack between two porcelain eyes on the thread stand.
function threadStand(era,angle) {
  const c=era>=2?enamelMint:red
  const lift=.56+Math.cos(angle)*.095
  for(const x of [.02,.37]) {
    turnedDrum(x,.54,.04,4,34,darkSteel,3)
    turnedDrum(x,.54,.7,7,5,steel)
    turnedDrum(x,.54,.79,5.5,12,x>.1?c:gold)
    turnedDrum(x,.54,1.03,7,2,steel)
  }
  const bob=iso(.2,.6,lift)
  line([...iso(.02,.54,.97),...bob,...iso(.37,.54,.93),...iso(.67,.44,.49)],ink,3)
  line([...iso(.02,.54,.97),...bob,...iso(.37,.54,.93),...iso(.67,.44,.49)],'#fff4b8',1.3)
  limb([...iso(.02,.54,.37),...bob],gold[1],3)
  stationRotor(.2,.6,lift,6,angle*3,1,gold[1])
}

// The guide interrupts the long edge of a strip. Only live stock advances.
function feedRollers(era,angle,running,cloth) {
  const c=[gold,gold,enamelBlue,enamelMint][era]
  for(const x of [0,.64]) block(x-.025,-.03,-.12,.05,.53,.15,darkSteel,ink,.9)
  for(const y of [.04,.43]) block(-.04,y-.03,-.11,.75,.06,.12,c,ink,1.25)
  for(let i=0;i<4;i++) {
    const x=.046+.176*i
    pipe([...iso(x,.04,0),...iso(x,.42,0)],3.9)
    face(x,.49,-.045,1,()=>{
      dot(0,0,3.8,steel[1],ink,.9)
      ctx.rotate(angle*2+i)
      line([-1.9,0,1.9,0],ink,1.8)
    })
  }
  if(!running) return
  const x=.015+.22*(1-Math.cos(angle))*.5
  floor(x,.065,.09,()=>{
    rect(0,0,21,16,cloth?'#e96156':gradient(0,0,12,17,...steel),ink,1.2,.9)
    for(const u of [4,10,16]) line([u,2,u,14],cloth?'#ffebc1':'#fff9e6',cloth?2:1.1)
  })
}

// Later castings house their electronics behind one continuous ivory apron.
function modernDie() {
  cached('enclosed-die',-82,-115,158,213,()=>{
    face(.17,1.79,2.52,1,()=>{
      coachwork('M0 85L0 19Q0 3 19 3H56Q68 3 68 15L68 38L42 35Q20 33 20 53L20 85Z',
        gradient(0,0,66,79,...enamelIvory),ink,1.8)
      coachwork('M5 68V19Q5 8 19 8H55',null,'white',2.4)
      for(let j=0;j<4;j++) line([5,57+4*j,15,57+4*j],darkSteel[1],1.7)
      rect(0,90,73,24,gradient(0,90,0,115,...enamelIvory),ink,1.8,4)
    })
    face(1.65,1.71,2.36,-1,()=>{
      rect(0,0,68,31,gradient(0,0,0,32,...enamelMint),ink,1.65,6)
      for(let j=0;j<3;j++) line([44+j*5,20,48+j*5,10],darkSteel[1],1.8)
    })
    face(1.75,1.79,.65,-1,()=>{
      rect(0,0,71,22,gradient(0,0,0,22,...steel),ink,1.8,4)
      for(let j=0;j<8;j++) line([12+j*6,7,10+j*6,15],darkSteel[1],2.5)
    })
  },2)
}

// The piston retracts into the cylinder. Both armoured hoses terminate at a collar.
function hydraulicUnit(era,angle,small) {
  if(small) ctx.scale(.68,.68)
  const stroke=.5-.5*Math.cos(angle)
  const c=[red,red,enamelBlue,enamelMint][era]
  const end=.64+.29*(1-stroke)
  for(const z of [.02,.57]) turnedDrum(0,0,z,16,5,darkSteel)
  turnedDrum(0,0,.1,14,22,c)
  turnedDrum(0,0,.62,8,Math.max(3,unit*(end-.6)),steel)
  turnedDrum(0,0,end,12,5,c,10)
  for(const x of [-.24,.24]) pipe([...iso(x,.16,.09),...iso(x,.16,.59)],1.65)

  // A separate reservoir, two flexible lines and a pressure needle on the high side.
  turnedDrum(-.32,.41,0,9,24,enamelIvory)
  turnedDrum(-.32,.41,.5,6,5,darkSteel)
  for(const [x,y,z,offset] of [[-.27,.39,.45,-8],[-.32,.41,.58,-21]]) {
    const [u,v]=iso(x,y,z),[a,b]=iso(-.17,.08,z-.15)
    ctx.beginPath()
    ctx.moveTo(u,v)
    ctx.bezierCurveTo(u-8,v+offset,a-4,b+offset,a,b)
    paint(null,ink,4.7)
    paint(null,'#7f9296',1.45)
    for(const [i,j] of [[u,v],[a,b]]) dot(i,j,2.7,gold[1],ink,.85)
  }
  pipe([...iso(.17,.18,.21),...iso(.17,.32,.21),...iso(.17,.32,.47)],1.9)
  face(.17,.32,.46,1,()=>{
    dot(0,0,11,darkSteel[1],ink,1.4)
    stationDial(0,0,9,-1.69+3.44*stroke)
  })
}

function signalTower(x,y,z,running) {
  turnedDrum(x,y,z,3.8,7,darkSteel)
  for(let i=0;i<3;i++) {
    const lit=i===(running?0:1)
    turnedDrum(x,y,z+.13+i*.124,4.4,6,lit?[green,gold,red][i]:darkSteel)
    if(lit) at(x,y,z+.2+i*.124,()=>dot(-1,0,1.7,'#fffbc1',null))
  }
}

function controlUnit(era,angle,running,integrated,kind) {
  const scale=kind==='scale'
  const sensor=kind==='sensor'
  const color=integrated?enamelIvory:[gold,enamelIvory,enamelBlue,enamelMint][era]
  if(scale) {
    ctx.scale(1.05,1.05)
    turnedDrum(-.27,.28,-.55,15,4,darkSteel)
    turnedDrum(-.27,.28,-.47,11,3,steel,16)
    pipe([...iso(-.27,.28,-.55),...iso(0,0,-.55),0,0],2.4)
  }
  if(sensor) {
    pipe([...iso(-.04,-.53,-.34),...iso(-.04,-.53,.61),...iso(-.32,-.53,.61)],2.4)
    turnedDrum(-.32,-.53,.42,6,10,color)
    if(running) line([...iso(-.32,-.53,.41),...iso(-.32,-.53,-.2)],'#ff695e',1.8)
  }
  if(!integrated&&!scale) {
    coachwork('M0 10C-18 7 -8 34 8 38Q21 39 22 17',null,ink,4.8)
    coachwork('M0 10C-18 7 -8 34 8 38Q21 39 22 17',null,'#819ca2',1.5)
    pipe([3,5,3,16],2.7)
  }
  face(0,0,0,1,()=>{
    const w=integrated?44:32,h=scale||integrated?25:34
    cached('enclosure-'+era+'-'+w+'-'+h,-6,-26,56,60,()=>{
      if(!integrated) rect(3,-21,w,h,color[2],ink,1.3,5)
      rect(0,-16,w,h,gradient(0,-15,0,h-12,...color),ink,1.7,integrated?6:3)
      rect(4,-12,w-9,13,'#142d37',ink,1.2,2)
      if(h>30) for(let j=0;j<3;j++) line([5,10+2*j,17,10+2*j],darkSteel[2],1.2)
      for(const x of [6,12,18]) dot(x,5,1.8,x===18?red[1]:gold[0],ink,.85)
    },2)
    if(scale) {
      ctx.font='bold 9px monospace'
      ctx.fillStyle=running?'#8bffb5':'#67a79a'
      ctx.fillText(running?'1.00':'0.00',6,-2)
    } else if(era<2) {
      stationDial(12,-5.5,6.1,Math.sin(angle))
      for(const x of [21,24]) line([x,-7,x,-4],gold[0],1.3)
    } else {
      for(let j=0;j<6;j++) {
        const h=running?3+Math.sin(j*.83+angle)*2+j:2
        rect(6+j*(w-13)/6,-1-h,2.7,h,era===3?'#5cffff':'#9dff90',null)
      }
    }
    dot(w-7,h-21,3.1,running?'#a1ff75':red[1],ink,1)
  })
  if(!integrated&&!scale&&!sensor) signalTower(.32,-.03,.37,running)
}

// The two rigid links solve for the elbow in the local x/z plane. Its wrist
// lifts before returning, with the jaws closed only during the carrying stroke.
function robotArm(era,angle,small,carry) {
  if(small) ctx.scale(.8,.8)
  const c=era===3?['#ffee89','#ff9329','#c4511c']:gold
  turnedDrum(0,0,0,11,5,darkSteel)
  turnedDrum(0,0,.1,9,15,c,7)
  const a=.43,b=.73,d=.32+.58*(1-Math.cos(angle))*.5
  const lift=.12+.26*Math.sin(angle)**2
  const h=lift+.22-a,r=Math.hypot(d,h),len=Math.sqrt(b*b-r*r/4)
  const origin=iso(0,0,a),joint=iso(d*.5-h*len/r,0,a+h*.5+d*len/r),wrist=iso(d,0,a+h)
  const [u,v]=joint
  const [x,y]=wrist
  ctx.beginPath()
  ctx.moveTo(...origin)
  ctx.bezierCurveTo(u-25,v-24,u+19,v-15,x,y)
  paint(null,ink,3.2)
  paint(null,steel[2],1.2)
  for(const [start,end] of [[origin,joint],[joint,wrist]]) {
    const [i,j]=start,[k,l]=end
    limb([i,j,k,l],gradient(i,j,k,l,...c),10)
    line([i-1,j-2,k-1,l-2],c[0],2.1)
  }
  for(const [i,j] of [origin,joint,wrist]) {
    dot(i,j,7.4,c[1],ink,1.7)
    dot(i,j,4.3,darkSteel[1],ink,.8)
    dot(i-1,j-1,2.1,steel[0],ink,.8)
  }
  local(x,y,()=>{
    const open=5+3*Math.max(0,-Math.sin(angle))
    for(const side of [-1,1]) limb([3*side,4,open*side,8,open*side,14,(open-2)*side,15],steel[1],2.9)
    if(carry&&Math.sin(angle)>0) oval(0,12,5,3,steel[0],ink,1)
    rect(-4,4,8,4,red[1],ink,1,1)
  })
}

function safetyScreen(era,wide) {
  const width=wide?54:39
  const c=era===3?enamelMint:gold
  face(0,0,0,1,()=>{
    rect(0,-32,width,32,gradient(0,-30,width,0,'#2cb4d469','#effffb75','#53aeba66'),darkSteel[1],1.4,3)
    for(const x of [0,width]) {
      rect(x-2,-34,4,36,c[1],ink,1.1,1.4)
      dot(x,-29,1.3,steel[0],ink,.7)
    }
    for(const x of [12,16,27]) line([x-6,-10,x+1,-22],'#fffef1af',1.65)
    line([4,-30,width-4,-30],steel[0],1.2)
  })
}

// Both the hoist and the finished part use these same mounting points.
const fittingSockets={drive:'drive',ram:'ram',guide:'feed',tension:'feed',roller:'feed',rollers:'feed',
  cnc:'panel',scale:'panel',control:'panel',sensor:'panel',robot:'arm'}
function mountPart(kit,id,era,angle,running,lifting=false) {
  const {mounts:m,integrated}=kit
  const die=m===dieMounts
  const fabric=kit.path[1].id==='tension'
  at(...m[fittingSockets[id]],()=>{
    switch(id) {
      case 'drive':return driveMotor(era,angle,!die)
      case 'ram':return hydraulicUnit(era,angle,!die)
      case 'guide':
        ctx.scale(.77,.77)
        return edgeFence(era)
      case 'tension':return threadStand(era,angle)
      case 'roller':case 'rollers':
        if(die) ctx.scale(-1,1)
        if(fabric||m===sawMounts) ctx.scale(.72,.72)
        return feedRollers(era,angle,running,fabric)
      case 'cnc':case 'sensor':case 'control':case 'scale':
        if(!die) ctx.scale(.77,.77)
        return controlUnit(era,angle,running,integrated,id)
      case 'robot':
        if(die) ctx.scale(-1,1)
        return robotArm(era,angle,!die,running)
    }
  })
  if(id==='robot'&&!lifting) at(...m.guard,()=>{
    if(die) ctx.scale(-1,1)
    safetyScreen(era,die||m===packingMounts)
  })
}

// The cover swings clear of the service port while the new assembly is lowered.
function openHatch(m,f) {
  const die=m===dieMounts
  const open=Math.min(1,f*9,(1-f)*9)
  const [x,y,z]=die?[.33,1.84,.63]:m===packingMounts?[.44,.99,.84]:[.71,.99,.56]
  face(x,y,z,1,()=>{
    rect(0,-2,33,21,darkSteel[2],ink,1.6,3)
    for(const i of [9,24]) local(i,8,()=>drivePulley(7,.5))
    ctx.transform(1-open*1.72,-open*.32,0,1,0,0)
    rect(0,-2,33,21,gradient(0,0,0,20,...green),ink,1.7,3)
    for(let i=0;i<4;i++) line([6,3+i*3,26,3+i*3],ink,1.4)
  })
}

// Lower the hook as its carriage reaches the socket.
function sling(m,id,x,y,wheel) {
  const centre=wheel?iso(1.13,.09,2.04):iso(...m[fittingSockets[id]])
  const u=centre[0]+x,v=centre[1]+y
  const lift=id==='ram'||id==='robot'||id==='tension'?44:wheel?31:21
  const top=v-lift-8
  const [a,b]=iso(.12,m===dieMounts?1.83:.92,.06)
  const base=Math.min(top-8,-85)
  limb([a,b,a,base,u,base],gold[1],5)
  line([a-1,b-5,a-1,base-1,u,base-1],gold[0],1.4)
  line([a,base+16,a+Math.sign(u-a)*Math.min(16,Math.abs(u-a)),base],ink,2.3)
  rect(u-7,base-5,14,9,red[1],ink,1.3,3)
  line([u,base+3,u,top,u-8,v,u,top,u+9,v],ink,2.1)
  dot(u,top,3.8,gold[1],ink,1.3)
}

function fitAttachments(kit,angle,running) {
  if(!kit) return
  const {path,stage,step,era,mounts,f,removing}=kit
  if(!f&&!fineDetail()) {
    const dates=path.slice(1,stage).map(part=>era(part.stage)).join('')
    const key=['fittings',path[1].id,mounts.feed,dates,kit.integrated].join(':')
    return cached(key,-90,-151,193,248,()=>fitAttachments(kit,0,false),.8)
  }
  for(let n=2;n<=stage;n++) {
    const {id}=path[n-1]
    if(id==='drive'&&(kit.hydraulic||removing)) continue
    const restart=n===stage&&ctx.canvas===world&&retrofitMoments.get(state)?.get(kit.body)
    if(restart&&!reducedPayments.matches) {
      const elapsed=(visualSessions.get(state)?.time??0)-restart.time
      if(elapsed<.38) {
        const spring=-2.2*Math.sin(elapsed*24)*Math.exp(-elapsed*8)
        local(0,spring,()=>mountPart(kit,id,era(n),angle,running))
        continue
      }
    }
    mountPart(kit,id,era(n),angle,running)
  }
  if(!f) return
  openHatch(mounts,f)
  if(f<.18||f>=.78) return

  // Lift the disconnected drive off the casting before bringing the replacement in.
  const leaving=removing&&f<.36
  const n=leaving?2:step+1
  const travel=leaving?(f-.18)/.18:Math.min(1,(.78-f)/.42)
  const x=(leaving?18:-26)*travel
  const y=-Math.sin(travel*Math.PI*.85)*24
  const wheel=leaving&&step===1
  sling(mounts,path[n-1].id,x,y,wheel)
  local(x,y,()=>{
    ctx.globalAlpha*=leaving?1-travel:.96
    if(wheel) return flywheel(...iso(1.13,.09,2.04),angle)
    mountPart(kit,path[n-1].id,era(n),angle,false,true)
  })
}

// The purchase window can show later equipment without writing a date or a part into the save.
function retrofitPreview(canvas,s,o,stage) {
  if(stage===1) return stationPortrait(canvas,s,{...o,retrofit:undefined,fitting:undefined})
  const months=(o.retrofit?.months||[]).slice(0,stage-1)
  while(months.length<stage-1) months.push(s.month)
  stationPortrait(canvas,s,{...o,retrofit:{stage,months},fitting:undefined})
}

// Each handover is a local visual event. Neither a reload nor another tab replays it.
const retrofitMoments=new WeakMap()
function retrofitHandover(s,o,part,percent) {
  if(s!==state||s.trial||!hasControl||!focused||document.hidden||s.lost) return
  const point=retrofitPoint(s,o)
  if(!soundAt(point).visible) return
  impact('click',point,.43,1.31)
  if(!retrofitMoments.has(s)) retrofitMoments.set(s,new Map())
  const label=percent?'+'+percent+' % Maschinentakt':part
  retrofitMoments.get(s).set(o.retrofit,{o,label,time:visualSessions.get(s)?.time??0})
}

function drawRetrofitMoments(s,enqueue) {
  const events=retrofitMoments.get(s)
  if(!events) return
  for(const [hardware,event] of events) {
    const o=event.o
    const t=((visualSessions.get(s)?.time??0)-event.time)/1.65
    if(t>=1||o.removed||!hasControl||document.hidden||!focused) {
      events.delete(hardware)
      continue
    }
    const [x,y,z]=retrofitPoint(s,o)
    const quiet=reducedPayments.matches
    if(!quiet) enqueue(depthAt(x,y)+.01,()=>at(x,y,z+.43,()=>sceneGlint({t})))
    const label=tr(event.label)
    addMarker('restart',x,y,planHeight(o)+.13+(quiet?.57:.95*t),164,2,null,()=>{
      ctx.globalAlpha*=Math.min(1,(1-t)*5)
      ctx.textAlign='center'
      ctx.font='bold 14px "Trebuchet MS", sans-serif'
      const w=Math.min(164,16+ctx.measureText(label).width)
      rect(-w/2,-13,w,24,'#163846','#ffcd48',1.7,6)
      ctx.fillStyle='#ffec98'
      ctx.fillText(label,0,4,w-12)
    })
  }
  if(!events.size) retrofitMoments.delete(s)
}
