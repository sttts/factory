'use strict'

// Rotate machinery in tile space so the gauge and pipes turn with their foundation.
function waterDevice(s,o) {
  const w=s.water,type=o.type
  const active=type==='well'?w.well:type==='filter'?w.current.filtered>0:w.current.treated>0
  const t=active?motionTime(s):0
  at(o.x,o.y,0,()=>{
    if(o.rot) ctx.scale(-1,1)
    block(.04,.04,0,1.92,.92,.19,darkSteel)
    if(type==='treatment') {
      for(let i=0;i<2;i++) at(.56+i*.87,.5,.18,()=>{
        rect(-24,-33,48,33,gradient(-24,0,24,0,'#487587','#dfead7','#68b7ae','#245965'))
        oval(0,0,24,12,'#56827e')
        rect(-23,-26,46,26,gradient(-24,0,24,0,'#54978c','#d6e8cd','#51b5a5','#244854'),null)
        oval(0,-29,24,12,'#fff2cb')
        oval(0,-29,21,10,i?'#4aabc1':'#8ca04a')
        local(0,-29,()=>{
          ctx.scale(1,.48)
          ctx.rotate(t*1.6+i)
          line([-21,0,21,0],ink,4)
          line([-20,0,20,0],'#f4c559',2)
          dot(0,0,4,steel[0])
        })
      })
      pipe([...iso(.4,.1,.78),...iso(.4,.1,1.33),...iso(1.48,.1,1.33),...iso(1.48,.1,.87)],3)
    } else {
      block(.16,.12,.19,.94,.76,.54,type==='well'?enamelBlue:green)
      if(type==='filter') {
        for(let i=0;i<3;i++) block(.22+i*.28,.2,.73,.19,.58,.97,steel)
        block(.16,.12,1.7,.94,.76,.12,green)
        for(let j=0;j<3;j++) block(.22+j*.28,.79,.96,.19,.04,.5,darkSteel)
      } else {
        face(.62,.91,.49,1,()=>{
          dot(0,0,9,'#fffae8')
          ctx.rotate(w.level*.04-2)
          line([0,2,0,-6],'#c3352c',2)
        })
        at(.64,.5,.84,()=>{
          ctx.scale(1,.55)
          ctx.rotate(t*3)
          dot(0,0,17,null,ink,6)
          dot(0,0,17,null,'#f09941',3)
          for(let j=0;j<4;j++) {
            line([0,0,16,0],ink,2)
            ctx.rotate(Math.PI/2)
          }
          dot(0,0,5,steel[0])
        })
      }
      pipe([...iso(1,.48,.56),...iso(1.49,.48,.56),...iso(1.49,.48,1.25),...iso(1.85,.48,1.25)],6)
      block(1.69,.2,.19,.24,.62,.48,steel)
      at(1.78,.44,.74,()=>dot(0,0,5,active?'#90eb70':'#f59931'))
    }
  })
}
