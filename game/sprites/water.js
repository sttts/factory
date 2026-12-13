'use strict'

// The well, filter and clarifier all share a flanged pipe with a power indicator.
function processValve(active,era) {
  pipe([...iso(1.7,.45,.48),...iso(1.7,.19,.48),...iso(1.7,.19,1.19),...iso(1.96,.19,1.19)],4)
  turnedDrum(1.7,.45,.16,11,27,era>=2?enamelMint:enamelBlue,9)
  turnedDrum(1.7,.45,.69,12,4,steel)
  at(1.7,.45,.76,()=>{
    oval(0,0,6,4,active?'#90eb70':'#f59931')
    dot(-2,-1,1.3,'#fff9d8',null)
  })
  face(1.96,.19,1.19,-1,()=>{
    dot(0,0,6,steel[0])
    dot(0,0,3.8,ink)
  })
}

// The impeller is submerged. Watch the valve turn and the water level move on the instrument.
function waterPump(t,level,era) {
  const color=era>1?enamelMint:enamelBlue
  turnedDrum(.63,.51,.16,22,25,color,17)
  turnedDrum(.63,.51,.64,20,6,steel)
  pipe([...iso(.92,.47,.42),...iso(1.66,.47,.42)],6)
  turnedDrum(.63,.51,.76,9,15,darkSteel)
  for(const z of [.77,.88,.99]) turnedDrum(.63,.51,z,11,2,steel)
  at(.63,.51,1.07,()=>{
    ctx.scale(1,.5)
    ctx.rotate(t*3)
    dot(0,0,18,null,ink,6)
    dot(0,0,18,null,'#ef662d',3)
    for(let j=0;j<4;j++) {
      line([0,0,16,0],ink,2.4)
      ctx.rotate(Math.PI/2)
    }
    dot(0,0,5,steel[0])
  })
  face(.63,.86,.46,1,()=>{
    if(era<2) stationDial(0,0,9,level*.04-2)
    else {
      rect(-13,-8,26,16,darkSteel[2],ink,1.5,2)
      for(let j=0;j<5;j++) rect(j*4-10,-4,3,8,j*20<level?'#79f8bd':'#567890',null)
    }
  })
}

function filterTowers(t,active,era) {
  const color=era>=2?enamelBlue:green
  pipe([...iso(.4,.26,1.72),...iso(1.41,.26,1.72),...iso(1.41,.26,.45),...iso(1.63,.43,.45)],4)
  for(let i=0;i<3;i++) {
    const x=.33+i*.42
    pipe([...iso(x,.26,1.72),...iso(x,.53,1.72),...iso(x,.53,1.5)],3)
    turnedDrum(x,.53,.16,12,9,darkSteel)
    turnedDrum(x,.53,.32,9,13,color,12)
    turnedDrum(x,.53,.58,11,39,steel)
    turnedDrum(x,.53,1.37,12,6,color,8)
    at(x,.53,.6,()=>{
      rect(-6,-32,7,30,'#354f58',ink,1,3)
      for(let j=0;j<4;j++) {
        const f=(t*.82+j/4+i*.1)%1
        dot(-2.5,-5-f*24,1.6,active?'#a0f6cd':'#919ba3',null)
      }
      for(const y of [-3,-36]) oval(0,y,11.4,5.6,null,darkSteel[1],1.3)
    })
  }
}

// The channel goes from the murky inlet tank to the clear outlet tank.
function clarifier(t,era) {
  const color=era>1?enamelBlue:enamelMint
  pipe([...iso(.5,.12,.58),...iso(.5,.12,1.37),...iso(1.45,.12,1.37),...iso(1.45,.12,.59)],3.5)
  for(let i=0;i<2;i++) {
    const x=.52+i*.94
    turnedDrum(x,.5,.16,21,32,color,24)
    at(x,.5,.82,()=>{
      for(const v of [3,20]) oval(0,v,22.5-v*.09,11-v*.03,null,darkSteel[1],1.2)
      rect(-7,13,14,10,'#fff3be',ink,1,2)
      line([-4,18,4,18,1,15,4,18,1,21],ink,1.5)
      oval(0,0,24,12,steel[0])
      oval(0,0,21,10,i?'#469bbe':'#879555')
      for(let j=0;j<9;j++) {
        const a=t*.66+j*1.17
        const r=10+j
        dot(Math.cos(a)*r,Math.sin(a)*r/2,1.3+Math.sin(j)*.5,'#fffae4a6',null)
      }
      ctx.scale(1,.5)
      ctx.rotate(t*1.6+i)
      line([-21,0,21,0],ink,5)
      line([-20,0,20,0],gold[1],2.7)
      dot(0,0,5,steel[0])
    })
  }
}

function waterDevice(s,o) {
  const w=s.water,type=o.type
  const active=!(o.buildUntil>s.time)&&(type==='well'?w.well:type==='filter'?w.current.filtered>0:w.current.treated>0)
  const t=active?motionTime(s):0
  const era=machineEra(o)
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    block(.04,.04,0,1.92,.92,.16,darkSteel)
    for(const x of [.14,1.86]) for(const y of [.14,.86]) at(x,y,.16,()=>oval(0,0,2.4,1.2,steel[0],ink,.85))
    if(type==='treatment') return clarifier(t,era)
    if(type==='filter') filterTowers(t,active,era)
    else waterPump(t,w.level,era)
    processValve(active,era)
  })
}
