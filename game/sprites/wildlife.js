'use strict'

// The far pair follows the near pair by half a stride. Hooves flatten at the end of each step.
function animalLegs(phase,pace,girth,height,span,coat,thickness) {
  for(const side of [-1,1]) for(const end of [-1,1]) {
    const x=end*girth+side*1.35
    const a=phase+(side===1?Math.PI:0)+(end===1?2.36:0)
    const u=x+span*pace*Math.sin(a),v=side*1.65-2-span*.6*pace*Math.max(0,Math.cos(a))
    const knee=[x+(u-x)*.43-end*height*.11,(v-height)*.46]
    const leg=[x,-height,...knee,u,v]
    line(leg,ink,thickness+1.9)
    line(leg,side===1?coat:'#674538',thickness)
    oval(u+1,v+1,thickness*.64+1,1.42,ink,null)
  }
}

function brightEye(x,y,r) {
  dot(x,y,r,ink,null)
  dot(x+r*.26,y-r*.36,r*.34,'#fffada',null)
}

// A hind folds her neck to graze. The stag stays on watch, with a second rack behind the ears.
function redDeer(t,pace,phase,stag,young) {
  const hide=stag?'#88432b':'#c97536',cream='#fff0c4'
  const graze=stag?0:(1-pace)*Math.max(0,Math.sin(t*1.4))**.45
  animalLegs(phase,pace,14,31,7,hide,3.55)
  local(0,Math.sin(phase*2)*pace,()=>{
    coachwork('M-25 -29 Q-28 -49 -10 -45 L13 -44 Q29 -42 19 -27 Q8 -18 -14 -25 Q-25 -21 -25 -29Z',
      gradient(0,-46,0,-23,'#f4ae59',hide,'#f0bd83'))
    coachwork('M-24 -37 Q-18 -26 -12 -30 L-14 -24 Q-25 -23 -24 -37Z',cream,null)
    if(young) for(let j=0;j<7;j++) dot(-17+j*4,-38+j%2*4,1.6,cream,null)
    local(-21,-41,()=>{
      ctx.rotate(.35*Math.sin(5*t))
      coachwork('M0 0 Q-8 -5 -11 4 L-7 11 Q-6 4 1 4',cream,ink,1.25)
    })
    local(13,-35,()=>{
      ctx.rotate(.09*Math.sin(t*2)+graze*1.84)
      coachwork('M-7 -8 Q2 -10 8 -30 L18 -27 Q15 -14 10 2 L5 10 L3 6 L-2 10',
        gradient(1,-12,16,-8,hide,stag?'#5e3226':'#dc8d51',cream),ink,1.4)
      local(12,-29,()=>{
        ctx.rotate(.18-graze*.58)
        if(stag) for(const side of [1,-1]) local(side*4,-6,()=>{
          ctx.scale(side,1)
          for(const branch of [[0,0,9,-12,15,-26],[7,-10,5,-21],[12,-19,21,-24],[4,-6,1,-14]]) {
            line(branch,ink,3.7)
            line(branch,side===1?'#c29762':'#ffe6ae',1.95)
          }
        })
        for(const side of [-1,1]) local(side*4,-5,()=>{
          ctx.rotate(side*.81+.18*Math.sin(t*4+side))
          coachwork('M0 3 Q-7 -3 0 -15 Q7 -3 0 3Z',hide,ink,1.15)
          oval(0,-5,1.55,5,'#ffb997',null)
        })
        coachwork('M-7 2 Q-10 -10 1 -10 Q9 -10 13 -4 L22 0 Q23 8 13 9 L1 8 Q-6 7 -7 2Z',hide)
        oval(14,4,7,3.7,cream,null)
        oval(20,.6,3.5,2.4,ink,null)
        brightEye(5,-3,2.55)
        line([5,-7,9,-6],'#ffd789',1.6)
        line([19,5,14,5,12,4],'#6d3829',1)
      })
    })
  })
}

// The flock keeps a ragged line. Individual sheep stop to graze while the shepherd leans on his crook.
function woollySheep(t,pace,phase,lamb) {
  const wool=lamb?'#fffdf3':'#fff1c8'
  animalLegs(phase,pace,12,17,5,'#78553e',4)
  local(0,pace*Math.sin(phase*2),()=>{
    oval(-21,-23,5,7,wool,ink,1.25)
    coachwork('M-20 -17 Q-28 -23 -20 -30 Q-21 -38 -12 -37 Q-7 -43 1 -39 Q9 -43 13 -37 Q23 -37 21 -27 Q27 -19 20 -15 Q18 -9 11 -12 Q6 -6 -2 -11 Q-8 -7 -12 -13 Q-20 -10 -20 -17Z',
      gradient(-4,-38,3,-10,'#fff',wool,'#ceaf8a'))
    for(const [x,y] of [[-13,-28],[-4,-33],[4,-23],[-8,-19]]) {
      local(x,y,()=>coachwork('M-3 1 Q-5 -4 1 -4 Q5 -3 3 1 Q2 3 0 1',null,'#d7b78e',1.3))
    }
    const graze=(1-pace)*Math.max(0,Math.sin(t*1.87))**.45
    local(18,-27+13*graze,()=>{
      ctx.rotate(.05+graze*.72+.14*Math.sin(t*3))
      oval(8,-3,6,3,'#574543',ink,1.3)
      coachwork('M-4 -5 Q6 -12 10 -2 L13 7 Q12 14 6 13 Q-2 13 -5 3Z','#59433a')
      oval(8,9,5,3.3,'#e1ac90',null)
      dot(10,8,1,ink,null)
      dot(4,-.4,2.6,'#fff8dd',null)
      brightEye(4.5,-.4,1.85)
      oval(-7,1,6.8,3.25,'#4c3738',ink,1.15)
      coachwork('M-8 -3 Q-11 -9 -6 -10 Q-3 -16 2 -12 Q9 -14 10 -8 Q13 -3 6 -4 Q3 -1 -2 -4Z',wool,ink,1.1)
    })
  })
}

function hillShepherd(t,pace,phase) {
  const step=Math.sin(phase)*pace
  for(const side of [-1,1]) {
    const x=side*(4+8*step),y=-3-4*pace*Math.max(0,side*Math.cos(phase))
    limb([side*4,-26,x,y],'#58463d',6)
    oval(x+2,y,6,3.3,'#422a25')
  }
  local(0,Math.abs(step)*2,()=>{
    const u=19-step*4
    local(u,0,()=>coachwork('M0 -1 L0 -60 C0 -73 15 -71 13 -63 Q11 -58 8 -60',null,'#553420',3.3))
    limb([4,-39,12,-29,u,-34],'#4c765e',6)
    dot(u,-34,3.8,'#ffbf90')
    coachwork('M-9 -43 Q-5 -48 7 -44 L13 -19 Q3 -15 -15 -19Z',gradient(-12,-38,8,-25,'#96ac67','#45664a','#2c4445'))
    coachwork('M-10 -42 L5 -39 L9 -44 L-6 -47Z','#d54320')
    line([-9,-41,8,-22],'#ebb664',2.4)
    rect(-14,-29,13,10,'#aa6635',ink,1.25,3)
    dot(-8,-24,1.6,'#ffdc60',null)
    limb([-7,-37,-11,-30,-7+step*6,-23],'#638866',6)
    dot(-7+step*6,-23,3.7,'#ffc28e')
    dot(0,-53,10.6,'#ffbd7d')
    dot(10,-51,2.8,'#ffae79',ink,1)
    coachwork('M-9 -53 Q-6 -45 8 -48 Q9 -39 -1 -38 L-4 -41 L-6 -40 Q-12 -43 -9 -53Z','#ffedcf',ink,1.25)
    brightEye(5,-54,1.57)
    coachwork('M-10 -59 L-8 -68 Q-1 -73 7 -68 L10 -59Z','#3c5a45')
    line([-9,-62,8,-62],'#e7a434',2.4)
    oval(0,-59,16,3.7,'#314439',ink,1.4)
    line([-8,-62,-14,-71],'#ffda79',1.8)
  })
}

// A marten moves in long bounds, while a tabby pads along with its tail held up.
function yardProwler(t,pace,phase,marten,grey=false) {
  const coat=marten?'#643727':grey?'#526072':'#df7629',cream='#fff0ce'
  const rise=Math.sin(t*3)*3
  const curl=marten?'M-10 -12 Q-24 -20 -35 -8 Q-44 -1 -48 -7':'M-11 -13 Q-22 -13 -21 -27 Q-22 -42 -30 -35'
  local(-12,-12,()=>{
    ctx.rotate(.075*rise)
    ctx.translate(12,12)
    coachwork(curl,null,ink,marten?10:6)
    coachwork(curl,null,coat,marten?8:4)
    if(!marten) coachwork('M-25 -37 Q-27 -38 -30 -35',null,cream,3.8)
  })
  animalLegs(phase,pace,marten?13:9,13,5,coat,2.7)
  local(0,Math.sin(phase*2)*pace*(marten?2:.7),()=>{
    coachwork('M-16 -9 Q-19 -25 -5 -21 Q7 -19 13 -22 Q24 -22 14 -11 Q1 -6 -16 -9Z',
      gradient(0,-21,0,-8,coat,coat,marten?'#8f5123':cream),ink,1.3)
    if(!marten) for(let j=-10;j<=0;j+=5) line([j,-20,j+2,-15],grey?'#22344a':'#963813',1.8)
    local(marten?16:11,-22+rise*.26,()=>{
      ctx.rotate(.13*Math.sin(t*2))
      oval(1,8,4.6,6,cream,null)
      if(marten) {
        for(const x of [-5,5]) dot(x,-5,4,'#a6663b',ink,1.2)
        coachwork('M-7 0 Q0 -11 8 -4 L16 2 Q11 9 -1 6Z',coat,ink,1.3)
        dot(14,2,2,ink,null)
        dot(5,-1,2.55,'#ffe58f',null)
        brightEye(5,-1,1.6)
      } else {
        coachwork('M-9 -1 L-9 -11 L-3 -7 L4 -7 L10 -11 L10 -1 Q10 8 1 8 Q-9 7 -9 -1Z',coat,ink,1.25)
        for(const side of [-1,1]) {
          poly([side*8,-8,side*8,-4,side*5,-6],'#ffbb9c',null)
          oval(side*3+2,-.75,2.1,2.4,'#d7f0a3',null)
          oval(side*3+2,-.75,.95,2,ink,null)
          for(const j of [1,4]) line([side*5+2,3,side*13+2,j],'#46332a',.8)
        }
        oval(2,4,4.5,2.9,cream,null)
        poly([0,2,4,2,2,4],'#b83942',null)
      }
    })
  })
}

function hedgehog(t,pace,phase) {
  animalLegs(phase,pace,7,6,2.5,'#824727',2.55)
  local(9,-7+Math.sin(t*4)*1.3,()=>{
    coachwork('M-7 -7 Q3 -10 8 -3 L14 0 Q6 7 -7 4Z','#ffd69f',ink,1.25)
    brightEye(5,-2,2.1)
    dot(13,0,2.4,ink,null)
  })
  local(0,pace*.6*Math.sin(phase*2),()=>{
    coachwork('M-14 -4 L-17 -12 L-14 -11 L-15 -17 L-11 -15 L-11 -22 L-6 -19 L-4 -24 L-1 -21 L4 -24 L5 -21 L11 -22 L8 -18 L12 -16 Q5 -11 6 -4 Q-4 0 -14 -4Z',
      gradient(0,-23,0,-1,'#e1ac68','#8d5838','#442d25'),ink,1.35)
    for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
      const x=-10+i*4.4+j*.65,y=-16+3.4*j-i*.72
      line([x-1.6,y-1,x,y+1.6],(i+j)%2?'#ffde94':'#53312c',1.3)
    }
    dot(8,-13,2.8,'#cf8a5d',ink,1)
  })
}

// The shadows stay on the ground even when swallows pass high above a tree crown.
function swallows(x,y,t,day,enqueue,s=state) {
  if(!day||camera.scale<.42||!inDistrictView(x,y,575)) return
  for(let i=0;i<3;i++) {
    const p=t*.49-i*.19
    const a=x+(5-i*.43)*Math.sin(p),b=y+2.2*Math.cos(p)
    const z=4+i*.44+.48*Math.sin(p*3),size=.84-i*.095
    if(hallGeometry(s).covered(a,b)) continue
    if(inDistrictView(a,b,14)) at(a,b,0,()=>{
      ctx.globalAlpha*=day
      oval(0,0,9,3,'#18273e2e',null)
    })
    if(!projectedInView(...iso(a,b,z),30)) continue
    const wing=Math.sin((t+i)*15)*Math.min(1,Math.max(0,Math.cos(p*3)+.65))
    enqueue(a+b+z*2,()=>local(0,0,()=>{
      clipOutdoors(s)
      ctx.translate(...iso(a,b,z))
      ctx.globalAlpha*=day
      ctx.scale(Math.cos(p)*5+2.2*Math.sin(p)>0?size:-size,size)
      ctx.rotate(.28*Math.cos(2*p))
      for(const side of [-1,1]) {
        local(1,-2,()=>{
          ctx.scale(1,side)
          ctx.rotate(side*wing*.57)
          coachwork('M4 0 Q4 -9 -14 -18 L-6 -8 L-8 -8 L-1 0Z',side===1?'#245671':'#24394c',ink,1)
          line([-8,-12,0,-5],'#9cdef5',1)
        })
      }
      coachwork('M-5 -2 L-17 -8 L-11 -1 L-18 5 L-4 1 Q4 5 9 -1 L13 -2 L8 -3 Q6 -8 -5 -2Z','#304059',ink,1.1)
      oval(1,1,5,1.5,'#fffada',null)
      dot(7,-.5,1.7,'#ef6e3d',null)
      dot(6,-3.6,.8,'#fff',null)
    }))
  }
}

// Follow a strip of grass in tile coordinates. Neighbours walk abreast with a small delay,
// then stop at different times to feed. Each set of feet gets its own entry in the depth queue.
function meadowVisitors(x,y,t,kind,sky,enqueue,s=state) {
  if(camera.scale<.34||!inDistrictView(x,y,201)) return
  const night=Math.max(0,Math.min(1,(sky.night-.32)*4))
  const flock=kind==='flock',deer=kind==='deer'
  const marten=kind==='marten',cat=kind==='cat'
  const alpha=flock?1-night:cat||deer?1:night
  if(!alpha) return
  const count=flock?5:deer?3:1
  const period=flock?12:deer?9:marten?5:8
  const range=flock?.84:deer?1.06:1.39
  for(let i=0;i<count;i++) {
    const time=t+period*2-i*.57
    const lap=time/period%2,dir=lap<1?1:-1
    const u=Math.min(1,(lap%1)*(marten?2.45:1.64))
    const pace=Math.min(1,u*7,(1-u)*7)
    const phase=u*(marten?10:cat?13:flock||deer?6:23)
    const row=flock?i===4?0:i<2?-1.27:1.24:deer?(i-1)*1.3:0
    const lane=dir*range*(2*u-1)+(flock&&i!==4?(i%2?.58:-.58):0)
    const a=x+lane+row*.36,b=y-lane*.38+row*.78
    if(!inDistrictView(a,b,58,deer?112:84,16)||hallGeometry(s).covered(a,b)) continue
    const size=flock?[.83,.56,.67,.85,.96][i]:deer?[.81,.49,.95][i]:cat?.86:marten?.85:.9
    enqueue(meadowDepth(a,b),()=>at(a,b,0,()=>{
      ctx.globalAlpha*=alpha
      ctx.scale(dir*size,size)
      oval(1,1,count===1?15:21,count===1?5:7,'#39222854',null)
      if(deer) redDeer(time,pace,phase,i===2,i===1)
      else if(flock&&i===4) hillShepherd(time,pace,phase)
      else if(flock) woollySheep(time,pace,phase,i===1||i===2)
      else if(cat||marten) yardProwler(time,pace,phase,marten,x<0)
      else hedgehog(time,pace,phase)
    }))
  }
}

// Keep the original rabbit and boar runs. Animals on building plots move out when the land is sold.
const fieldVisitors={
  0:{kind:'cat',dx:-.67,dy:-.32},3:{kind:'hedgehog'},4:{kind:'flock',dy:-.9},
  7:{kind:'deer',dx:.49,dy:.64},8:{kind:'marten',dy:.85}
}
const groveVisitors=['deer','hedgehog','flock','marten']
