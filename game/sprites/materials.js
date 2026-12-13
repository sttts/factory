'use strict'

// Material samples share their pallet footprint in the shop, on trucks and in the catalogue.
function materialLot(id) {
  cached('stock-'+id,-28,-43,56,56,()=>drawMaterial(id),2.5)
}

const coilCopper=['#ffe9a8','#d97340','#78342b']
const denim=['#94c9e6','#4166a0','#273455']

// Rolled strip, wire and printer filament have distinct cores, edges and straps.
function stripCoil(id) {
  const foil=id===40,spool=id===56||id===57
  const rim=foil?coilCopper:spool?darkSteel:steel
  const metal=spool?(id===56?red:darkSteel):rim
  const glint=gradient(-19,0,19,0,metal[2],metal[1],metal[0],metal[1],metal[2])
  oval(0,-1,19,9,spool?rim[2]:glint)
  rect(-19,-29,38,28,glint,null)
  for(const x of [-19,19]) line([x,-29,x,-1],ink)
  for(let j=0;j<(spool?10:4);j++) {
    ctx.beginPath()
    ctx.ellipse(0,-5-j*(spool?2.45:6),18.6,8.5,0,0,Math.PI)
    paint(null,spool?'#ffe9cd8c':'#28375155',1)
  }
  oval(0,-29,19,10,rim[0])
  oval(0,-29,15,7.8,glint,rim[2],1)
  oval(0,-29,7,4,ink,spool?gold[0]:rim[2])
  if(spool) {
    for(const x of [-12,12]) oval(x,-29,2.4,1.3,ink,null)
    coachwork('M10 4Q22 9 23 -4T14 -9',null,metal[1],2.2)
    return
  }
  const strap=id===2?lacquer[1]:id===1?'#bd4027':ink
  line([3,-25,6,-19,6,6],strap,3.3)
  rect(3.5,-9,5,4,steel[0],ink,.85,1)
  if(id===2) {
    oval(0,-29,18,9,null,strap,2)
    local(-5,-10,()=>rosette(6))
  }
}

// Roll stock points down the near aisle. The cut ends identify logs, axles and hollow tubes.
function roundStock(id) {
  const log=id===9,solid=log||id===34||id===41
  const r=log?6:5
  const metal=log?wood:id===11||id===41?darkSteel:id===22?enamelBlue:steel
  const jacket=gradient(-2,-6,5,5,metal[2],metal[0],metal[1],metal[2])
  for(const [x,y] of [[-18,-7],[-9,-2],[0,3],[-13.5,-14],[-4.5,-9],[-9,-21]]) local(x,y,()=>{
    oval(19,-11,r*.86,r,metal[2],ink,1)
    poly([-3,-r*.87,16,-11-r*.87,22,-11+r*.87,3,r*.87],jacket,null)
    for(const k of [-1,1]) line([k*3,k*r*.87,19+k*3,-11+k*r*.87],ink,1.1)
    line([-.8,-r*.65,18,-11-r*.65],log?'#984328':'#ffffffae',.95)
    oval(0,0,r*.86,r,metal[0],ink,1.2)
    oval(0,0,r*.53,r*.68,solid?null:ink,metal[2],1)
    if(log) line([-1,1,1,-1,4,1],'#984328',.9)
    else if(solid) dot(0,0,1.6,id===34?red[1]:steel[2],null)
  })
  line([-14,-22,-5,-27,10,-17,14,-4,6,1],id===47?'#128074':'#572d27',2.4)
  line([-12,-22,-5,-26,9,-17,13,-5],'#ffc759',1)
}

// The band runs over the top and down both edges, including the little folded buckle.
function flatStock(colors,count,stripe,grain=false) {
  const [light,mid,dark]=colors
  const h=4*count
  for(let i=0;i<count;i++) local(0,-4*i,()=>{
    poly([-25,-6,3,-22,25,-9,25,-5,-3,11,-25,-2],dark,ink,1)
    poly([-3,7,25,-9,25,-5,-3,11],mid,ink,.8)
    poly([-25,-6,3,-22,25,-9,-3,7],gradient(-8,-16,10,1,mid,light,mid,light),ink,1.2)
  })
  local(0,4-h,()=>{
    for(let i=0;i<5;i++) {
      const x=-19+i*4
      line([x,-6+i*2.31,x+22,-18.7+i*2.31],grain?dark:'#ffffff9c',.85)
    }
    for(const u of [-18,-5]) {
      const v=-6-(u+25)/Math.sqrt(3)
      line([u,v+h-4,u,v,u+22,v+12.7,u+22,v+8.7+h],stripe,3)
      line([u,v,u+22,v+12.7],'#ffffff88',.8)
      rect(u+20,v+15,4,3.5,steel[0],ink,.8)
    }
  })
}

// Open burlap sacks show the material itself. A few grains sit on the pallet lip.
function granules(grain,band,burlap=wood) {
  const [light,mid,dark]=burlap
  coachwork('M-16 -23C-10 -18 -27 -3 -17 3Q-3 12 16 4C26 0 11 -16 16 -23Z',
    gradient(-19,0,20,0,dark,light,mid,dark))
  coachwork('M-18 -9Q0 -1 18 -9L19 -3Q0 6 -19 -3Z',band[1],band[2],1)
  for(const u of [-13,-9,10]) line([u,-16,u*1.22,-11],dark,1.4)
  oval(0,-23,18,8,dark,ink,1.4)
  oval(0,-22,15,6,grain[1],light,1.5)
  for(let j=0;j<4;j++) for(let i=-3+j;i<=3-j;i++) {
    const x=3.9*i+j%2,y=-21-j*3.1-Math.cos(i*4+j)
    oval(x,y,2.8,2.3,grain[(i+j+6)%3],grain[2],.55)
  }
  for(const i of [0,1,2]) oval(15+i*3,7-i%2*4,2.4,1.75,grain[i],ink,.7)
  line([-17,-22,-13,-18,-4,-16,7,-16,15,-19,17,-22],light,2.6)
}

function fabricStock(colors,pattern) {
  for(const [i,x,y] of [[0,-11,-7],[1,8,-7],[2,-1,2]]) local(x,y,()=>{
    const c=colors[i]
    rect(-8,-25,16,24,gradient(-8,0,8,0,c[2],c[0],c[1],c[2]),ink,1.25,2)
    oval(0,-2,8,3,c[1],ink,1.2)
    rect(-7.3,-7,14.6,5,c[1],null)
    oval(0,-25,8,4,c[0],ink,1.2)
    oval(0,-25,4,2,c[2],ink,1)
    for(let n=0;n<3;n++) {
      if(pattern==='dots') dot(n*4-4,-17+n%2*3,1.35,'#ffffca',null)
      if(pattern==='seam') line([1,-21+n*7,1,-18+n*7],gold[0],1.3)
      if(pattern==='check') {
        line([n*4-4,-21,n*4-4,-11],c[2],1)
        line([-7,-20+n*4,7,-20+n*4],c[2],1)
      }
    }
    line([-7,-10,-2,-8,3,-8,7,-10],'#ffeaad',3.3)
    line([-4,-20,-4,-12],'#ffffff95',1.2)
  })
}

function windingMotor(servo) {
  const c=servo?enamelBlue:darkSteel
  line([-7,-16,-15,-24,-17,-17],red[1],2)
  line([-4,-20,-12,-29,-14,-27],ink,2)
  oval(-8,-16,10,12,c[2])
  poly([-14,-26,-1,-18,11,2,-3,-5],gradient(-5,-21,-14,-7,c[0],c[1],c[2]),ink,1)
  for(let i=0;i<4;i++) line([-17,-21+i*4,-5,-14+i*4],c[0],1.3)
  oval(5,-9,10,12,steel[0])
  oval(5,-9,7,9,gradient(-1,-18,10,0,...c),ink,1)
  oval(5,-9,3,4,coilCopper[1],ink,1.3)
  limb([5,-9,16,-3],steel[1],3)
  dot(16,-3,1.8,steel[0],ink,1)
}

function chips(radio) {
  floor(0,0,.2,()=>{
    rect(-17,-12,34,24,radio?enamelBlue[2]:green[2],ink,2,2)
    for(let i=-13;i<14;i+=4) line([i,-11,i,11],gold[0],2)
    rect(-11,-9,22,18,darkSteel[2],ink,1.1,2)
    rect(-10,-10,20,16,radio?steel[1]:darkSteel[1],ink,1.3,1)
    rect(-6,-8,12,10,radio?enamelBlue[0]:coilCopper[0],ink,1)
    dot(-8,3,1,steel[0],null)
  })
  if(radio) {
    limb([13,-11,13,-30],ink,1.3)
    dot(13,-30,2,red[1],ink,1)
    for(const x of [-18,-14,-10]) line([x,-6,x,-1],gold[1],2)
  }
}

function panelStock(id) {
  for(let i=0;i<3;i++) local(i*5-5,i*3-5,()=>{
    face(0,0,0,-1,()=>{
      const w=id===55?16:id===51?34:29
      rect(-w/2,-23,w,24,id===20?steel[1]:darkSteel[2],ink,1.5,2)
      rect(1-w/2,-22,w-2,21,gradient(-14,-18,10,0,...(id===20?['#5987ab','#c7f7ef','#4984a9']:denim)),ink,1,1.5)
      line([-w*.32,-10,0,-18,-3,-11,w*.23,-17],'#f4fcff',1.8)
      if(id===55) rect(-3,-21,6,2,ink,null)
      if(id===51) for(let x=-8;x<=4;x+=3) line([x,0,x,3],gold[1],1.9)
    })
  })
}

function gasBottles() {
  for(const [x,y,c] of [[-8,-4,enamelBlue],[7,2,enamelMint]]) local(x,y,()=>{
    rect(-3,-33,6,8,gold[1],ink,1.25,1)
    line([-5,-33,5,-33],ink,3)
    line([-4,-33,4,-33],red[1],1.5)
    rect(-8,-28,16,30,gradient(-8,0,8,0,c[2],c[0],c[1],c[2]),ink,1.35,6)
    rect(-5,-18,10,9,'#fff6cf',ink,.85,1)
    line([-3,-15,3,-15,-3,-15,-3,-12,0,-12],c[2],1.15)
    oval(0,0,7,2.4,c[2],ink,1)
  })
}

function exchanger() {
  rect(-18,-28,36,26,darkSteel[2],ink,1.5,3)
  for(let i=0;i<10;i++) line([-14+i*3,-26,-14+i*3,-4],steel[1],1.25)
  const tube='M-10 -33V-25H12C19 -25 19 -18 12 -18H-11C-18 -18 -18 -10 -11 -10H10C17 -10 17 -4 10 -4H-9V2'
  coachwork(tube,null,ink,4)
  coachwork(tube,null,coilCopper[1],2.65)
  for(const y of [-26,-19,-11,-5]) line([-8,y,11,y],coilCopper[0],.85)
}

function bareChassis() {
  coachwork('M-21 -10Q-21 -13 -12 -15Q-7 -26 6 -28Q23 -26 21 -10Q17 -16 13 -3L8 0Q5 -9 0 4L-6 8Q-24 4 -21 -10Z',
    gradient(-9,-25,0,7,steel[0],steel[1],steel[2]))
  poly([-19,-10,-10,-15,2,-9,-6,-3],steel[0],ink,1)
  poly([-10,-16,-5,-22,5,-16,2,-10],ink)
  poly([5,-11,8,-17,14,-20,17,-17],darkSteel[1],ink,1)
  line([-6,7,-6,-3,19,-17],ink,1.3)
  line([3,-8,3,-4,10,-8,10,-14],steel[2],1.1)
  line([5,-7,7,-8],steel[0],1.3)
  line([-17,1,-7,6,-3,3],ink,1.3)
  rect(-4,-2,4,2,ink,null)
  for(const x of [-16,-10]) oval(x,x===-16?-5:-1,1.7,2.1,darkSteel[1],ink,.85)
}

function bareHull(paint) {
  coachwork('M-21 -7L9 -25L21 -18L14 -7L-10 6Q-18 6 -21 -7Z',gradient(-19,-8,7,5,...paint))
  coachwork('M-21 -7L9 -25L21 -18L-8 -1Q-21 1 -21 -7Z',ink,ink,1)
  for(let i=0;i<5;i++) local(-16+i*5,-8-i*2.88,()=>{
    line([0,0,5,6,9,5],paint[1],2.2)
    line([0,-1,6,5,9,4],paint[0],.7)
  })
  line([-20,-5,-10,-1,20,-18],steel[0],1.4)
  line([-11,4,13,-9],red[0],1.6)
}

function wingPair(blades) {
  for(let i=0;i<2;i++) local(-4+i*8,-5+i*7,()=>{
    coachwork(blades?'M-19 0Q-16 -12 16 -24L18 -22Q1 -10 -15 3Z':'M-19 -5L8 -23Q18 -27 17 -20L-8 2Z',
      gradient(-4,-15,3,-5,steel[2],steel[0],steel[1]),ink,1.4)
    line([-13,0,13,-20],steel[2],1)
    line([9,-18,13,-15],blades?red[1]:enamelBlue[2],2)
    if(blades) oval(-17,1,2.8,3.8,steel[2],ink,1)
  })
}

// Identical stock (e.g. sawn timber) really does come from the upstream plant.
function drawMaterial(id) {
  switch(id) {
    case 0: case 1: case 2: case 40: case 56: case 57: return stripCoil(id)
    case 3: return granules(enamelMint,enamelBlue,enamelIvory)
    case 4: case 46: return windingMotor(id===46)
    case 5:
      for(const [x,c] of [[-10,red],[2,enamelBlue],[14,gold]]) {
        for(const v of [-1,1]) line([x+v*2,-10,x+v*2,0,x+v*5,2],steel[2],1.8)
        rect(x-5,-26,10,16,gradient(x-5,0,x+5,0,...c),ink,1.25,2)
        for(const v of [-22,-17]) line([x-4,v,x+4,v],ink,1.25)
      }
      return
    case 6: return sensorHead(false)
    case 7: return sensorHead(true)
    case 8: return cathodeTube(true)
    case 9: case 11: case 22: case 34: case 41: case 47: return roundStock(id)
    case 10: return sampleWoodwork(9)
    case 12: return flatStock(steel,4,enamelBlue[2])
    case 13: return flatStock(enamelIvory,5,red[2])
    case 14: return flatStock(darkSteel,5,gold[1])
    case 15: return flatStock(darkSteel,3,red[1])
    case 16: return granules(enamelIvory,red)
    case 17: return fabricStock([enamelBlue,enamelIvory,red],'check')
    case 18: return fabricStock([red,gold,enamelBlue],'dots')
    case 19: return granules(darkSteel,gold)
    case 20: case 51: case 55: return panelStock(id)
    case 21: case 28: return casting(id===28)
    case 23: return flatStock(wood,4,green[2],true)
    case 24: return flatStock(coilCopper,5,gold[1],true)
    case 25: return granules(wood,green,enamelIvory)
    case 26: return flatStock(enamelIvory,4,green[2])
    case 27: return granules(gold,enamelBlue)
    case 29: return fabricStock([enamelBlue,denim,denim],'seam')
    case 30: return fabricStock([gold,red,enamelMint],'seam')
    case 31: return fabricStock([enamelMint,denim,wood],'check')
    case 32: return flatStock(wood,3,red[1],true)
    case 33: case 35: return truss(id===35)
    case 36: return flatStock(denim,4,steel[0])
    case 37: return gasBottles()
    case 38: return flatStock(steel,5,green[2])
    case 39: return cathodeTube(false)
    case 42: return casting(false,true)
    case 43: return flatStock(brick,4,darkSteel[1])
    case 44: return bareHull(denim)
    case 45: case 48: return chips(id===48)
    case 49:
      for(let i=0;i<6;i++) oval(0,-i*4,17,8,gradient(-7,-8,13,-25,...denim),steel[0],1.3)
      line([-11,-20,0,-26,-5,-20,6,-25],'#82e6e3',1.6)
      return
    case 50: return wingPair(true)
    case 52: return granules(steel,red,enamelIvory)
    case 53: return bareChassis()
    case 54: return cycleFrame()
    case 58: return exchanger()
    case 59: return bareHull(steel)
    case 60: return flatStock(darkSteel,5,enamelMint[0],true)
    case 61: return fabricStock([brick,denim,green],'dots')
  }
}

function casting(sewing,rim=false) {
  const c=rim?steel:sewing?enamelMint:darkSteel
  for(const [x,y] of [[-8,-7],[6,0]]) local(x,y,()=>{
    const h=sewing?23:rim?9:16
    oval(0,0,10,5,c[2])
    rect(-10,-h,20,h,gradient(-10,0,10,0,c[2],c[0],c[1],c[2]),null)
    for(const n of [-10,10]) line([n,-h,n,0],ink,1.3)
    if(!rim) for(const n of [-7,-2,4,8]) line([n,3-h,n,0],c[2],1.3)
    oval(0,-h,10,5,c[0],ink,1.15)
    oval(0,-h,6,3,c[2],ink,1.15)
  })
}

function printedPart() {
  for(let i=0;i<5;i++) {
    oval(0,-i*3,14-i,7-i*.5,gradient(-9,0,9,0,...red),ink,.9)
    oval(0,-i*3,6,3,red[2],ink,1)
  }
  for(const x of [-10,10]) dot(x,-10,1.8,gold[0],ink,.85)
}

function truss(rail) {
  for(const y of [-7,1]) local(0,y,()=>{
    for(const x of [-5,5]) line([-13+x,-4+x*.58,13+x,-19+x*.58],ink,3.8)
    for(const x of [-12,0,12]) line([x-5,-14-x*.58,x+5,-8-x*.58],rail?coilCopper[1]:steel[1],2.7)
    line([-18,-7,8,-22,18,-16,-8,-1,-18,-7],rail?wood[0]:steel[0],1.4)
    if(rail) line([-17,-7,17,-16],brick[2],2)
  })
}

function cycleFrame() {
  const frame=[-15,-2,-10,-20,4,-27,15,-11,0,-4,-10,-20,4,-27,0,-4]
  line(frame,ink,5)
  line(frame,enamelMint[1],2.5)
  for(const [x,y] of [[-15,-2],[0,-4],[15,-11]]) dot(x,y,2.1,steel[0],ink,1.2)
}

function sensorHead(module) {
  coachwork('M-3 -18C-24 -33 -23 2 -12 -3C-6 -6 -12 -15 -16 -12Q-21 -10 -17 -2',null,ink,2.1)
  if(module) {
    face(0,0,.1,-1,()=>{
      rect(-6,-19,23,19,green[2],ink,1.4,2)
      rect(-4,-17,13,11,steel[0],ink,1.3,1)
      for(const x of [-3,1,5,9,13]) line([x,-3,x,3],gold[1],2)
      dot(13,-13,1.8,red[1],ink,1)
    })
  } else {
    limb([-4,-18,8,-11],gold[1],10)
    oval(8,-11,7,9,steel[1])
    oval(9,-10,5,6.5,gradient(5,-16,11,-4,enamelBlue[0],denim[2]))
    dot(8,-13,1.8,'#fffada',null)
  }
}

function cathodeTube(broken) {
  line([-12,-26,-18,-35,-5,-26],ink,1.6)
  coachwork('M-21 -24Q-24 -18 -18 -13L-4 0L17 -29L-10 -25Z',gradient(-8,-28,3,-11,...steel))
  face(.02,0,.02,-1,()=>{
    rect(-11,-25,30,26,broken?wood[1]:darkSteel[1],ink,1.5,4)
    rect(-8,-22,24,20,gradient(-8,-24,18,-4,...enamelBlue),ink,1.3,5)
    line([-5,-14,0,-20,-2,-13,4,-19],steel[0],1.55)
    if(broken) line([8,-21,5,-12,9,-14,3,-2],ink,1.65)
  })
  if(broken) local(-13,6,()=>{ctx.scale(.58,.58);sampleBoard(0)})
}
