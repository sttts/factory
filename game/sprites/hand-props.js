'use strict'

// Small hand-painted props pivot with the actual wrist. A narrow outline and a
// second light edge keep the shape clear against a dark coat or a bright window.
const paperStock='#fff6d8',tanBrass='#b76131',enamel='#267675',wine='#ae2c3c'
function turnProp(x,y,angle,paint) {
  local(x,y,()=>{
    ctx.rotate(angle)
    paint()
  })
}
function gleam(x,y,f) {
  if(f<=.02) return
  local(x,y,()=>{
    ctx.scale(f,f)
    poly([0,-7,1.55,-1.55,6,0,1.55,1.55,0,7,-1.55,1.55,-6,0,-1.55,-1.55],'#fff','#e8a12c',.85)
  })
}
function slip(x,y,w=16,h=17,color=paperStock) {
  poly([x,y,x+w-4,y,x+w,y+4,x+w,y+h,x,y+h],color,ink,1.1)
  line([x+w-4,y,x+w-4,y+4,x+w,y+4],'#a08459',.8)
  for(let i=7;i<h-1;i+=3) line([x+3,y+i,x+w-(i%2?4:6),y+i],'#705847',.92)
}
function pencilProp(x,y,angle) {
  turnProp(x,y,angle,()=>{
    poly([-1.9,3,-1.9,-14,0,-18,1.9,-14,1.9,3],'#efa526',ink,1)
    rect(-2,-1,4,4,'#e96658',ink,.8,1)
    line([-.8,-12,-.8,-2],'#ffec8b',.85)
  })
}
function springCoil(x,y,span,n,color) {
  for(let i=0;i<n;i++) oval(x+(i+.5)*span/n,y,span/n*.7+1,3.8,null,color,1.18)
}
function disc(x,y,r,light,dark) {
  dot(x,y,r,gradient(x-r,y-r,x+r,y+r,light,dark),ink,1.15)
  line([x-r*.76,y-r*.2,x-r*.44,y-r*.56,x-.5,y-r*.72],'#fff7dd',1.25)
}
function bookClasp(x,y,size) {
  local(x,y,()=>{
    ctx.scale(size,size)
    line([0,5,0,-7,2,-10,5,-10,7,-7,7,4,5,7,2,7,0,5],ink,2.4)
    line([0,5,0,-7,2,-10,5,-10,7,-7,7,4,5,7,2,7,0,5],'#e8ebd9',1.1)
  })
}
function handMug() {
  oval(9,-3,4,4,null,ink,3)
  oval(9,-3,4,4,null,paperStock,1.3)
  coachwork('M-6 -9H7L6 2Q1 5 -5 2Z',gradient(-6,0,7,0,paperStock,'#9ccfc4',enamel),ink,1.4)
  oval(.4,-9,6.6,3,'#784029',ink,1.2)
  oval(.4,-8.6,5.3,1.9,null,'#f8cb8f',.7)
}
function lens(x,y,r=8) {
  dot(x,y,r,'#c7e9f4d9',ink,2)
  dot(x,y,r-1,null,'#e2af4c',1)
  line([x-4,y-2,x-1,y-5],'#fff',1.6)
}
function dial(x,y,r,angle) {
  disc(x,y,r,'#fffbee','#ffce74')
  for(let i=0;i<12;i++) dot(x+Math.sin(i*.524)*r*.78,y+Math.cos(i*.524)*r*.78,.6,ink,null)
  line([x,y-r*.5,x,y,x+Math.sin(angle)*r*.61,y-Math.cos(angle)*r*.61],ink,1.2)
  dot(x,y,1.2,wine,ink,.65)
}
function visualHand(c,x=15,y=-10) {
  const {id,wind,snap,hold,nod}=c
  switch(id) {
    // Desk-bound objects stay on the furniture. Fingers follow the moving part.
    case 'placard': return [18,-15+2*wind]
    case 'leaflet': return [19,-9]
    case 'thousand': return [15+2*wind,-21+2*wind]
    case 'carriage': return [1+9*wind-5*snap,-24-snap*5]
    case 'in-tray': return [15+2*wind,-21-7*wind]
    case 'stamp-pad': return [14,-27-5*wind]
    case 'clip-chain':
    case 'facsimile': return [21+hold*3,-37-hold*10]
    case 'mouse-cord': return [15+wind*7,-31-snap*6]
    case 'pillow': return [x+3,y-hold*3]
    case 'eyeglass': return [x,y-hold*2]
    case 'apple':
    case 'teabag':
    case 'spoon': return [x+3-6*snap,y-3*snap]
    case 'broadsheet':
    case 'scroll':
    case 'map': return [x+5+6*hold,y+3*wind-2*nod]
    case 'crossword':
    case 'spanners':
    case 'sandwich':
    case 'seconds':
    case 'barcode': return [x+6+4*snap,y+3-3*hold]
    default: return [x+4+wind*3+hold*2+snap,y-2*wind-4*snap+2*nod]
  }
}

// The shipment triggers the pennants independently of idle gestures.
function salesPennant(c) {
  const {wind}=c
  ctx.scale(c.show,c.show)
  ctx.rotate(-.07+c.tilt*.65)
  line([1,4,1,-45],ink,3.8)
  line([1,4,1,-45],'#ffda82',1.8)
  dot(1,-46,2.4,'#ffb928',ink,1)
  poly([2,-43,46,-43+wind*3,40,-34+wind*3,46,-25+wind*3,2,-25],'#ffcc42',ink,1.6)
  line([4,-42,41,-42+wind*3],'#fff4be',1.5)
  local(20,-33,()=>{
    if(c.reverse) ctx.scale(-1,1)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=ink
    ctx.font='900 13px Trebuchet MS,sans-serif'
    ctx.fillText(tr('1.000'),0,0,34)
  })
}
function handAction(c) {
  if(!c||!c.show) return
  if(c.id==='thousand') return salesPennant(c)
  if(c.id==='placard') return drawPlacard(c)
  if(c.id==='leaflet') return drawLeaflet(c)
  ctx.save()
  ctx.scale(c.show,c.show)
  ctx.rotate(-.07+c.tilt*.65)
  const {wind,snap,hold,nod,bounce,time,ramp}=c
  switch(c.id) {
    // At reception a filing system acquires a mind of its own.
    case 'carriage':
      local(-7+13*wind-5*snap,0,()=>{
        slip(-6,-19-6*snap,17,14)
        rect(-12,-7,29,5,'#315662',ink,1,2)
        dot(-12,-5,2.45,enamel,ink,.9)
        limb([15,-5,16,-11,11,-11],steel[1],1.6)
      })
      rect(-9,-5,20,7,enamel,ink,1,2)
      for(let i=-6;i<=6;i+=3) dot(i,-2,.81,'#fffbe8',null)
      gleam(12,-15,snap)
      break
    case 'carbon':
      for(let i=0;i<3;i++) turnProp(4,-2,-.12+(i-1)*(.18+.64*hold),()=>{
        slip(-8,-18,16,19,['#f8a5ae','#a4d5ef',paperStock][i])
        if(i===2&&nod>.3) oval(2,-6,3,2,wine,null)
      })
      break
    case 'facsimile': {
      const feed=6+wind*8+24*hold
      rect(-6,-11,21,10,paperStock,ink,1.3,4)
      oval(14,-6,3,5,'#efcca6',ink,1)
      oval(14,-6,1.2,2.1,ink,null)
      line([-4,-9,10,-9],'#fff',1.25)
      coachwork(`M-2 -3Q7 -8 12 -3 Q20 ${feed} 7 ${feed-3} L-4 ${feed-1}Q6 ${feed/2} -2 -3`,paperStock,ink,1)
      for(let i=1;i<feed-2;i+=4) line([4,i,10,i-1],'#77665a',.9)
      break
    }
    case 'mouse-cord':
      springCoil(-14,-4,14+wind*11,5,ink)
      turnProp(7+wind*8-snap*12,-5-snap*8,1.2+.67*snap,()=>{
        oval(0,0,6,10,gradient(-6,-6,5,6,'#fffdef','#a9beb7'),ink,1.45)
        line([-5,-1,5,-1,0,-1,0,-9],ink,1)
        rect(-1,-6,2,4,enamel,null,0,1)
      })
      break
    case 'sticky':
      for(let i=0;i<4;i++) turnProp(i*3-3-7*hold*i,-4-4*hold*i,(i-1)*.24+wind*.4,()=>{
        rect(-5,-6,11,11,['#fff37b','#e5f79b','#ffac8b','#ffe765'][i],ink,1,1)
        line([-3,-3,3,-3,-1,2],wine,1.05)
      })
      break
    case 'in-tray':
      for(let i=0;i<6;i++) turnProp(i*.55+Math.sin(i*1.7)*wind*3+(i>2?snap*6:0),-i*(1.9+1.6*wind),i*.04*snap,()=>{
        rect(-7,-3,21,3,i%2?paperStock:'#e4ae65',ink,.85,.7)
        if(i===5) line([-3,-4,-1,-8,3,-8,5,-4],wine,1.5)
      })
      line([-9,-3,-9,2,16,2,16,-3],enamel,3.5)
      break
    case 'stamp-pad':
      slip(-4,-6,20,12)
      if(time>.42) oval(6,-2,5,2,null,wine,1.5)
      turnProp(5,-6-wind*12-5*hold,.13*wind,()=>{
        rect(-7,-3,15,4,'#b38954',ink,1,1)
        limb([0,-4,0,-10],wine,3)
        oval(0,-11,5,3.6,'#e24444',ink,1.25)
        if(time>.42) line([-5,1,6,1],wine,1.5)
      })
      break
    case 'clip-chain':
      for(let i=0;i<5;i++) {
        const a=hold*i*.7
        turnProp(2+7*Math.sin(a)-i*1.2,1+i*(2+5*hold),a,()=>bookClasp(-2,0,.68))
      }
      break
    case 'calendar':
      rect(-6,-17,22,21,'#ba4444',ink,1.4,2)
      for(let i=0;i<4;i++) turnProp(-4,-11,i*hold*.41,()=>{
        rect(0,0,18,14,paperStock,ink,.95,1)
        for(let j=0;j<8;j++) dot(3+(j%4)*4,4+Math.floor(j/4)*4,.78,ink,null)
        dot(7,8,2,null,wine,1)
      })
      for(const x of [-1,11]) bookClasp(x,-14,.45)
      break
    case 'bills':
      turnProp(2,-3,.5*wind,()=>{
        slip(-6,-15,20,19)
        line([-3,-2,8,-11],wine,2.1)
        // The rejected bill springs out of the envelope.
        turnProp(8,-18*bounce,-.8*bounce,()=>{
          slip(-3,-8,12,12,'#ffc6b3')
          line([-1,-3,5,-3],wine,1.4)
        })
        poly([-7,-5,4,0,15,-5,15,7,-7,7],'#ffe097',ink,1)
      })
      break

    // The director's props belong to his actual desk, bank statement and wardrobe.
    case 'empty-purse':
      coachwork('M-8 -8Q-15 9 -3 9H8Q17 5 10 -8Z',gradient(-8,-4,9,6,'#a74d31','#5a2e2f'),ink,1.4)
      oval(1,-8,10,1+hold*3,'#49302a',gold[1],1.2)
      for(const i of [-1,1]) dot(i*2,-10-hold*2,1.5,gold[1],ink,.85)
      local(3+hold*8,-7-18*bounce,()=>{
        ctx.scale(bounce,bounce)
        for(const a of [-1,1]) oval(a*3,-1,3,2+1.6*Math.cos(time*64),'#fff4c9',ink,.8)
        oval(0,0,1.2,3,'#955b46',ink,.8)
      })
      break
    case 'ink':
      rect(-6,-7,14,11,'#172a65',ink,1.1,3)
      rect(-4,-10,10,4,'#758cab',ink,1,1)
      line([-3,-4,-1,1],'#9fb7ef',1.45)
      turnProp(3,-9-11*wind,.44+.72*snap,()=>{
        limb([0,2,0,-13],'#176062',3.3)
        poly([-2,1,0,7,2,1],gold[0],ink,1)
      })
      if(time>.39) for(let i=0;i<5;i++) dot(3+i*4*snap,-8-bounce*(8+i%3*6),1+i%2,'#16326b',null)
      break
    case 'adding-tape':
      oval(3,-5,9,8,paperStock,ink,1.35)
      dot(4,-5,3,tanBrass,ink,.95)
      for(let i=0;i<5;i++) {
        const d=(2+5*hold)*i
        turnProp(10+Math.sin(i*2)*hold*3,-5-d,.3*Math.cos(i*2),()=>{
          rect(-6,-7,12,8,paperStock,ink,.85)
          line([-3,-4,3,-4],i%2?wine:ink,1)
        })
      }
      break
    case 'keys':
      dot(1,-5,6,null,ink,3.8)
      dot(1,-5,6,null,gold[0],1.5)
      for(const a of [-1,1]) turnProp(1,1,a*(.35+wind*.7)+Math.sin(time*34)*hold*.5,()=>{
        limb([0,1,0,12,4,12,4,10],a>0?gold[0]:steel[1],2.65)
        dot(0,2,3.4,a>0?gold[1]:steel[0],ink,1)
      })
      gleam(7,-9,snap)
      break
    case 'tie':
      turnProp(1,-1,.37*Math.sin(time*14)*hold,()=>{
        const h=10+25*wind+6*nod
        poly([-4,-3,4,-3,6,h,0,h+6,-6,h],wine,ink,1.3)
        for(let i=3;i<h-1;i+=5) line([-4,i,4,i-3],'#ffe691',1.6)
        poly([-5,-5,5,-5,3,0,-3,0],'#ec5a44',ink,1)
      })
      break
    case 'pocket-watch':
      springCoil(-13,-1,13,6,'#a96e18')
      dial(3,-7,9,2+14*wind)
      dot(3,-17,2.1,gold[1],ink,1)
      oval(3-10*hold,-7,9-8*hold,9,gold[1],ink,1.1)
      gleam(-3,-13,snap)
      break
    case 'red-graph':
      slip(-8,-19,23,24)
      line([-5,-16,-2,-10,1,-13,6,-5,9,-7,11,0],wine,1.7)
      turnProp(10,0,.4*snap,()=>{
        const d=19*hold
        line([0,0,4,d],wine,2)
        poly([0,d-1,4,d+5,7,d-3],wine,ink,.85)
      })
      break
    case 'loop':
      oval(0,-2,7,5,null,gold[1],3)
      poly([-6,-9,-3,-13,4,-13,7,-9,0,-3],'#b3fcf7',ink,1.1)
      line([-5,-9,6,-9,1,-4,-2,-10,1,-13],'#5482a1',.8)
      local(14-12*wind,-18+7*wind,()=>{
        limb([0,0,8,9],tanBrass,2.3)
        lens(0,0,7)
      })
      gleam(1,-12,hold)
      break

    // The quiet minutes between operations still tell you why a post is idle.
    case 'spanners':
      for(let i=0;i<3;i++) turnProp(2,-2,(i-1)*(.18+.64*hold),()=>{
        const h=-10-i*4
        limb([0,2,0,h],steel[1],3)
        limb([-4,h-6,-4,h-2,0,h,4,h-2,4,h-6],steel[0],2.6)
        dot(0,3,2,steel[1],ink,1)
      })
      break
    case 'oiler':
      turnProp(0,-1,-.38+wind*.86,()=>{
        oval(0,-4,8,5,'#c9482b',ink,1.2)
        limb([0,-6,6,-12,15,-14],gold[1],2.2)
        limb([0,-5,-5,-9-snap*5],steel[1],2)
        if(hold>.1) oval(15,-13+hold*12,1.65,2.65,'#453223',ink,.75)
      })
      break
    case 'mirror':
      limb([1,1,5,-11],wood[1],3)
      turnProp(5,-16,-.6*wind,()=>{
        oval(0,0,9,11,'#bedfe2',ink,2)
        if(time>.29) {
          oval(-1,1,5,6,'#f1bc8d','#804437',.8)
          dot(-2,-1,.9,ink,null)
          line([-3,3,0,5,2,2],wine,1)
        }
        line([-5,0,0,-7],'#ffffffbe',1.45)
        gleam(7,-8,hold)
      })
      break
    case 'feather':
      turnProp(0,0,.53-1.09*wind+.2*Math.sin(time*42)*hold,()=>{
        limb([0,3,0,-14],wood[2],2.7)
        for(let i=-2;i<=2;i++) {
          const x=i*3
          coachwork(`M0 -12 Q${x-6} -19 ${x} ${-26+Math.abs(i)*2} Q${x+4} -21 0 -12Z`,
            i%2?'#5ea997':'#9aeac4',ink,.88)
        }
        rect(-3,-16,6,5,'#f0aa3c',ink,1,1)
      })
      break
    case 'broadsheet':
      for(let i=-1;i<=1;i++) turnProp(i*(6+9*hold),-2,i*(.34-.18*hold),()=>{
        slip(-7,-17,16,24)
        line([-4,-13,4,-13],ink,1.75)
        if(!i) rect(-3,-9,9,6,'#ad9577',ink,.7)
      })
      break
    case 'crossword':
      rect(-8,-17,21,21,paperStock,ink,1.4,1)
      for(let i=0;i<16;i++) rect(-6+i%4*4.3,-15+Math.floor(i/4)*4.3,4.3,4.3,[2,4,10,15].includes(i)?ink:null,ink,.55)
      pencilProp(5-7*wind,-6+4*hold,1.36-1.98*snap)
      if(time>.52) line([0,-5,2,-3,4,-7],wine,1.3)
      break
    case 'origami':
      turnProp(4+10*hold,-6-12*bounce,-.22-.38*wind+.45*nod,()=>{
        if(time<.32) slip(-9,-7,19,15)
        else {
          poly([-13,-6,15,0,-7,7,-4,0],paperStock,ink,1.3)
          poly([-4,0,-10,-1,-7,7,15,0],'#e7c288',ink,1)
          line([-4,0,15,0],ink,.85)
        }
      })
      break
    case 'alarm':
      turnProp(3,-7,.32*Math.sin(time*90)*hold,()=>{
        for(const i of [-1,1]) {
          turnProp(i*6,-8,i*.58,()=>oval(0,0,4,2.7,wine,ink,1))
          line([i*4,5,i*6,10],ink,2.4)
          if(snap>.3) line([i*10,-6,i*15,-11],ink,1.8)
        }
        dial(0,0,9,1.8+wind*.6)
      })
      break
    case 'pillow':
      turnProp(3-10*hold,-8-5*hold,.51*hold,()=>{
        ctx.scale(1+.26*hold,1-.34*hold)
        coachwork('M-14 -7 Q-5 -10 14 -8 Q11 -2 14 7 Q2 10 -14 7 Q-11 0 -14 -7Z','#e7f6f0',ink,1.35)
        line([-11,4,2,6,11,4],'#548e9e',1)
        line([-11,-5,-7,-3,-9,-1],'#548e9e',1)
      })
      break
    case 'compass':
      for(const a of [-1,1]) turnProp(4,-17,a*(.15+.56*wind+.35*hold),()=>{
        limb([0,0,0,17],steel[1],2)
        line([0,16,0,21],ink,1)
      })
      dot(4,-17,3.2,gold[1],ink,1.2)
      line([4,-20,4,-24],ink,2.6)
      break
    case 'scroll': {
      const w=4+12*wind+5*hold
      rect(4-w,-18,2*w,23,'#236990',ink,1.3)
      line([4-w,-10,5,-16,4+w,-10,4+w,-2,4-w,-2,4-w,-10],'#c4f6ff',1.1)
      for(const a of [-1,1]) {
        rect(2+a*w,-20,5,27,paperStock,ink,1,2)
        oval(4+a*w,-20,2.5,1.4,wood[1],ink,.9)
      }
      break
    }

    // No snack can outlast the actual break, even if a conversation ends early.
    case 'sugar':
      handMug()
      for(let i=0;i<4;i++) turnProp(i%2+3*i*snap,-13-i*(5-3*hold)-wind*i,.15*i*hold,()=>{
        rect(-3,-3,6,6,paperStock,'#765842',1,1)
        line([-2,1,1,1,1,-1],'#c1ad79',.8)
      })
      break
    case 'sandwich':
      for(let i=0;i<3;i++) {
        const y=-2-i*(3+6*wind)
        const x=(i-1)*snap*5
        rect(x-10,y,22,4,'#e6a14c',ink,1,2)
        line([x-9,y,x-5,y-2,x,y,x+8,y-2],'#528e43',2)
        rect(x-7,y-4,17,3,'#e7684b',ink,.65,1)
      }
      oval(snap*5,-14-wind*12,12,4,'#ffc980',ink,1)
      break
    case 'apple':
      turnProp(3,-7-bounce*12,time*8,()=>{
        if(time<.52) {
          oval(-3,-1,6,8,'#e94124',ink,1.3)
          oval(3,-1,6,8,'#dd392c',ink,1.3)
          oval(-4,-4,2,1,'#ffb986',null)
        } else {
          coachwork('M-6 -7Q1 -2 -5 5L5 5Q-1 -2 6 -7Z',paperStock,ink,1.1)
          for(const y of [-7,6]) oval(0,y,6,2.4,'#b53529',ink,.9)
          dot(1,0,1,'#6b4031',null)
        }
        line([0,-6,2,-12],ink,1.8)
        oval(4,-11,3,1.9,'#52b648',ink,.68)
      })
      break
    case 'flask':
      rect(-4,-14,13,21,gradient(-4,0,8,0,'#1e8482','#c0efe2','#166461'),ink,1.45,3)
      for(const y of [-11,2]) rect(-4,y,13,3,steel[0],ink,.85,1)
      rect(-2,-18,9,5,steel[1],ink,1.2,1)
      turnProp(2+7*hold,-18-14*bounce,1.4*hold,()=>{
        rect(-6,-4,13,8,wine,ink,1,3)
        line([-4,-2,4,-2],'#ffa782',1)
      })
      if(hold>.1) line([3,-18,3,-23,-1,-27,4,-31],'#fff9ec',1.8)
      break
    case 'spoon':
      handMug()
      turnProp(0,-8,.5*Math.sin(time*38)*wind-1.08*hold,()=>{
        limb([0,2,0,-13],steel[1],1.35)
        oval(0,-17,2.5,4,steel[0],ink,1)
        if(hold>.45) oval(0,-17,1.45,2.4,'#a45232',null)
      })
      break
    case 'pretzel':
      turnProp(4,-9,wind*.87+hold*3.14,()=>{
        for(const [color,w] of [[ink,5.6],['#ce6c2b',3.3]]) {
          ctx.beginPath()
          ctx.moveTo(-7,6)
          ctx.bezierCurveTo(13,-9,16,5,6,8)
          ctx.bezierCurveTo(-13,15,-18,-8,-6,-3)
          ctx.lineTo(7,6)
          ctx.strokeStyle=color
          ctx.lineWidth=w
          ctx.stroke()
        }
        for(const i of [-7,-3,4,9]) dot(i,Math.sin(i)*4+4,.85,'#fffada',null)
      })
      break
    case 'teabag':
      handMug()
      line([-4,-8,-7,-13-15*wind,10,-10-11*wind,14,1-7*hold],ink,.95)
      rect(10,-2-7*hold,8,7,'#eb713d',ink,1,1)
      if(wind>.05) {
        rect(-8,-9-11*wind,7,9,'#e9c685',ink,.85,1)
        line([-6,-5-11*wind,-3,-5-11*wind],tanBrass,1.3)
      }
      break
    case 'seconds':
      for(let i=0;i<4;i++) {
        const x=(i%2?1:-1)*snap*3,y=-i*(2.5+3*hold)
        oval(x,y+3,7,3,steel[0],ink,1)
        oval(x,y,13,4,paperStock,ink,1)
        if(i===3) for(let j=0;j<3;j++) dot(x+j*5-4,y-2,3.8,['#69a440','#a35024','#efbe52'][j],ink,.72)
      }
      break
    case 'match':
      rect(-7,-6,15,12,'#b94231',ink,1.2,2)
      rect(-5,-4,11,7,paperStock,ink,.8,1)
      line([-4,1,3,-2],wine,1.2)
      for(let i=0;i<3;i++) turnProp(5+i*2,-2,(i-1)*.36+snap*.7,()=>{
        line([0,3,0,-14],ink,2.7)
        line([0,3,0,-14],wood[0],1.3)
        dot(0,-14,1.9,hold>.45?'#453526':wine,ink,.6)
      })
      break
    case 'smoke-ring':
      limb([1,0,10,-2],paperStock,2)
      dot(11,-2,1.55,'#da501f',ink,.65)
      for(let i=0;i<3;i++) {
        const u=ramp(.1+i*.11,.6+i*.11)
        ctx.globalAlpha*=1-u*.58
        oval(12+u*7,-5-u*21,2+8*u,1+3*u,null,'#5f717d',2.55)
        oval(12+u*7,-5-u*21,2+8*u,1+3*u,null,'#fff9ea',1.65)
      }
      break

    // The driver stays at the parked lorry. No scene changes its load.
    case 'map':
      for(let i=-1;i<=1;i++) turnProp(4+i*(6+5*hold),-4,i*(.34-.18*hold),()=>{
        rect(-6,-16,13,21,i?'#ffe9b7':'#f9d29c',ink,1)
        line([-6,-6,-2,-6,2,-11,5,-11],'#38799c',1.7)
        line([-5,-1,-1,-12,4,3],wine,1)
        dot(2,-5,2,wine,ink,.7)
      })
      break
    case 'carbon-copy':
      slip(-4,-14)
      turnProp(2,-2,-.25-.8*wind,()=>slip(-6,-12,16,17,'#cee5fc'))
      turnProp(3+hold*10,-6-7*snap,hold*.55,()=>{
        slip(-6,-9,16,18,'#fbd7cc')
        line([-2,5,2,3,3,6,7,3],enamel,1.25)
      })
      break
    case 'barcode':
      turnProp(3,-3,-.48*wind+.64*snap,()=>{
        limb([0,4,1,-9],enamel,5)
        rect(-6,-16,15,9,'#396d78',ink,1.2,3)
        rect(-6,-14,4,6,'#ed5c44',ink,.8,1)
        if(hold>.1) line([-7,-10,-20,-7],'#fd4d36',1.5)
      })
      rect(-22,-12,11,10,paperStock,ink,.9)
      for(let i=0;i<4;i++) line([-20+2*i,-10,-20+2*i,-5],ink,i%2?1.4:.75)
      break
    case 'string':
      for(let i=0;i<6;i++) oval(2,-1-i*2,8,3.2,'#d8954d',ink,.8)
      oval(2,-11,3,1.8,ink,null)
      for(let i=0;i<4;i++) oval(10+i*2,-4+i*hold*5,4+4*hold,6,null,tanBrass,1.6)
      break
    case 'sundial':
      turnProp(-1,-6,.62-.8*hold,()=>{
        rect(-2,-14,6,25,'#85482a',ink,1.15,2)
        dial(1,-2,7,1.1+wind*.8)
        if(hold>.1) {
          const h=14*hold
          line([1,-3,1,-3-h],ink,1.8)
          poly([1,-3-h,10,-1-h,1,2-h],wine,ink,.9)
        }
      })
      break
    case 'manifest':
      rect(-6,-17,20,20,'#a46732',ink,1.3,1)
      slip(-5,-16,17,18)
      rect(0,-18,7,4,steel[1],ink,.8,1)
      for(let i=0;i<5;i++) {
        const y=-6+i*(2+3*hold)
        rect(5,y,8,6,paperStock,ink,.8)
        if(i<4) line([7,y+3,10,y+3],enamel,.8)
      }
      break

    // An official must actually have completed a round before opening the case.
    case 'eyeglass':
      local(-14*hold,-12*hold,()=>{
        limb([6,3,3,-8],wood[2],3.2)
        lens(1,-15,9)
        if(hold>.5) {
          oval(0,-15,5,4,paperStock,ink,.9)
          dot(2,-15,2.7,ink,null)
          dot(3,-16,1,paperStock,null)
        }
      })
      break
    case 'tape': {
      const w=5+23*wind
      rect(4,-7,w,5,gold[0],ink,1)
      for(let i=5;i<w;i+=3) line([i+4,-6,i+4,i%2?-4:-3],ink,.72)
      line([4+w,-8,4+w,-1],ink,2)
      disc(1,-4,8,'#ffe05e','#c47919')
      dot(1,-4,3,enamel,ink,1)
      break
    }
    case 'pencil':
      turnProp(2,-5,.5-snap*1.3,()=>{
        pencilProp(0,0,0)
        if(time>.39) {
          rect(-2,-18,4,6,paperStock,null)
          turnProp(1,-13,.8*hold,()=>line([0,0,0,-6],ink,1.6))
        }
      })
      if(time>.55) pencilProp(9,-1,.37)
      break
    case 'glove':
      turnProp(2,-7,.45*wind-.52*hold,()=>{
        for(let i=-2;i<=2;i++) limb([0,4,3*i,-8+Math.abs(i)*2],paperStock,2.85)
        oval(0,2,6,5,paperStock,null)
        rect(-6,4,12,4,paperStock,ink,1)
        if(hold>.25) for(const i of [-3,1,4]) dot(i,-2+Math.sin(i)*2,1.45,'#67564b',null)
      })
      break
    case 'abacus':
      rect(-8,-18,26,21,wood[1],ink,1.2,2)
      rect(-6,-16,22,16,'#ffdfaa',ink,.8)
      for(let i=0;i<3;i++) {
        const y=-13+i*5
        line([-6,y,16,y],ink,1)
        for(let j=0;j<3;j++) dot(-3+j*4+9*(i===0?wind:i===1?snap:hold),y,2.2,i===1?enamel:wine,ink,.65)
      }
      break
  }
  ctx.restore()
}
