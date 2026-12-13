'use strict'

// Cross from the kerb beside the first cycle lane to the kerb beyond the opposite one.
function crossingBounds(vertical) {
  const axis=vertical?0:1
  return [footways[axis].fixed+pathWidth/2,footways[axis+2].fixed-pathWidth/2]
}

// Cracks repeat every three tiles, drains every eight. Mirror the kerbs toward the road.
function drawPavement({vertical:axis,fixed,side}) {
  const {x0,y0,x1,y1}=camera.tiles
  if(fixed<(axis?x0:y0)||fixed>(axis?x1:y1)) return
  const begin=24*Math.floor((axis?y0:x0)/24),end=axis?y1:x1
  floor(axis?fixed:0,axis?0:fixed,0,()=>{
    if(axis) ctx.transform(0,1,1,0,0,0)
    ctx.scale(1,-side*pathWidth*unit/40)
    for(let i=begin;i<end;i+=24) {
      const [u,v]=axis?iso(fixed,i+12):iso(i+12,fixed)
      if(!projectedInView(u,v,12*dx+24,12*dy+14)) continue
      const key=i===0?'crossing-'+axis:'pavement'
      local(i*unit,0,()=>cached(key,-2,-22,24*unit+4,46,()=>pavementStrip(axis,i===0),2))
    }
  })
}

function pavementStrip(axis,crossing) {
  const [lo,hi]=crossingBounds(axis)
  const slab=(a,b)=>{
    rect(a*unit,-20,(b-a)*unit,37,'#d7c6a9','#a58b73',1)
    rect(a*unit,11,(b-a)*unit,8,'#faf1ce','#918b7f',1)
    rect(a*unit,19,(b-a)*unit,2.1,'#656674',null)
    for(let j=Math.floor(a);j<b;j++) {
      const x=unit*j
      if(j>=a) {
        line([x,-20,x,19],'#998673',1.3)
        line([x+1.5,-18,x+1.5,10],'#fff4d1',1.1)
      }
      if(j%3===0) line([x+17,-6,x+22,-8,x+25,-5],'#ac987b88',1)
      if((j+3)%8===0) {
        rect(x+10,9,25,11,'#67737a',ink,1,2)
        for(let k=13;k<34;k+=4) line([x+k,11,x+k,18],ink,1.8)
      }
    }
  }
  if(!crossing) return slab(0,24)
  slab(0,lo)
  slab(hi,24)

  // Painted stripes have a worn edge. The bicycle lane remains visible between them.
  const n=9
  for(let i=0;i<n;i++) {
    const x=unit*(lo+(i+.5)*(hi-lo)/n)
    rect(x-5,-16,10,33,'#fff6d8d9',null,0,1.1)
    if(i%2) line([x-3,7,x-1,4,x+4,3],'#a79c8f99',1.4)
  }
  for(const j of [lo-.26,hi+.26]) {
    rect(j*unit-7,-15,14,30,'#edb552','#bc823c',.85,1.6)
    for(const a of [-3,2]) for(let b=-10;b<=10;b+=5) dot(j*unit+a,b,1.32,'#fff2bb','#af7627',.56)
  }
}

// The front plane lies across the zebra crossing. On the far face only the
// hood rims and their light are visible beyond the opaque maintenance cover.
function crossingHead(rear,walk) {
  const color=walk?'#57ffad':'#ff5840',level=walk?9:-9
  if(rear) {
    local(0,level,()=>{
      ctx.rotate(Math.PI/6)
      ctx.scale(1,.63)
      signalGlow(-16,0,24,color,'cc')
    })
    signalVisors(-1,level,color,[-9,9])
  }
  poly([-11,-15,6.5,-25,11,-22.4,-6.5,-12.4],'#839ca4',ink,1.4)
  poly([-11,-15,-6.5,-12.4,-6.5,25,-11,22.4],'#344f5b',ink,1.4)
  line([-9,-12,-9,21],'#91aaae',.95)
  local(2.25,1.3,()=>{
    ctx.transform(dx/unit,-.5,0,1,0,0)
    rect(-10,-18.7,20,37.4,rear?'#405b63':'#28454e',ink,1.6,3)
    if(rear) {
      rect(-7.6,-16.3,15.2,32.6,'#324950',ink,1,2)
      for(const x of [-5,5]) for(const y of [-13,13]) dot(x,y,1,'#bcc9bd',ink,.5)
      for(const y of [-7,-4,4,7]) line([-4,y,4,y],ink,1.6)
      rect(-4,-1,8,2,'#efbb5b',null)
      return
    }
    for(const green of [false,true]) local(0,green?9:-9,()=>{
      const active=green===walk,c=active?color:'#35464a'
      dot(0,0,7.8,'#0a1a23','#657883',.9)
      if(active) signalGlow(0,0,14,color,'85')
      dot(0,-4,1.5,c,null)
      line([0,-1.7,0,1],c,2.6)
      line(green?[-4,1,0,-1,4,-.6]:[-4,-1,4,-1],c,1.9)
      line(green?[-3.3,4.7,0,1,3.3,4.3]:[-1,5,-1,1,1,1,1,5],c,1.9)
    })
  })
  if(rear) signalGlow(-13,level-4,10,color,'bc')
  else signalVisors(1,level,color,[-9,9])
}

// The brackets turn the corner in map space. Each head sits above its own crossing
// and faces the waiting pedestrians on the opposite kerb.
const crossingHeight=2.72
function crossingLight(x,y,t) {
  const sx=Math.sign(crossroads.x-x),sy=Math.sign(crossroads.y-y)
  at(x,y,crossingHeight,()=>{
    for(const vertical of [false,true]) {
      const along=vertical?sy:sx
      const [a,b]=vertical?iso(postOffset*sx,0):iso(0,postOffset*sy)
      const [du,dv]=vertical?iso(0,-.12*sy):iso(-.12*sx,0)
      const u=a+du,v=b+dv
      line([0,0,a,b,u,v],ink,3.5)
      line([0,-.7,a,b-.7,u,v-.7],'#9fb5b8',1.45)
      local(u,v,()=>{
        ctx.scale(vertical?-.5:.5,.5)
        const rear=along<0,walk=walkSignal(t,vertical)
        cached('crossing-head-'+rear+'-'+walk,-44,-38,70,72,()=>crossingHead(rear,walk),2)
      })
    }
    rect(-4,-4,8,8,'#59717d',ink,1,1.5)
    dot(0,0,1.35,'#ccd5cc',ink,.75)
  })
}

// Project the fixed lamp sites once and leave both entrances of each works clear.
function streetLampSites() {
  const rows=[[-1.42,10.48],[-25.52,-15.52,-5.52,3.52,22.72,31.52,41.52]]
  for(const {gate:[x,y]} of Object.values(addresses)) {
    if(y!==sites[1].gate[1]) continue
    rows[0].push(x+2.24)
    const west=x-5.94
    if(west>footways[0].to||west<footways[0].from) rows[0].push(west)
  }
  return rows.flatMap((row,axis)=>row.map(a=>{
    const curb=footways[axis].fixed+.2
    const [u,v]=axis?iso(curb,a):iso(a,curb)
    return {u,v,depth:a+curb,side:axis?1:-1}
  }))
}
const streetLamps=streetLampSites()

// A curled swan neck and enamel shade give way to a brushed aluminium arm and LED head.
function streetLamp(modern) {
  const metal=modern?['#637987','#eff8ec','#98b0ba','#426073']:['#162d38','#7b9a91','#2a5656','#122c37']
  const shaft=gradient(-3,0,3,0,...metal),base=gradient(-6,0,6,0,...metal)
  oval(0,0,12,5,'#18243155',null)
  oval(0,-2,8,4,base,ink,1.3)
  coachwork('M-3 -124 L3 -124 L4 -3 Q0 0 -4 -3Z',shaft,ink,1.4)
  coachwork('M-3 -33 Q-6 -30 -6 -24 L-7 -4 Q0 0 7 -4 L6 -24 Q6 -30 3 -33Z',base,ink,1.4)
  for(const z of [-5,-29,-111]) oval(0,z,5.6,2,modern?steel[1]:'#bf8f44',ink,1.1)
  if(modern) {
    line([0,-122,-17,-125,-38,-118],ink,5.5)
    line([0,-123,-17,-126,-38,-119],steel[0],2.5)
    coachwork('M-50 -116 Q-47 -121 -36 -121 L-20 -119 L-20 -112 L-48 -111Z',base)
    rect(-48,-114,27,5,'#d7faff',ink,1.2,2)
    for(let i=-45;i<-22;i+=4) dot(i,-112,1.1,'#ffffff',null)
  } else {
    coachwork('M0 -108 Q-4 -132 -18 -124 C-31 -115 -12 -107 -14 -119',null,ink,2.4)
    const arm='M0 -122 Q0 -135 -17 -135 Q-35 -135 -35 -120'
    coachwork(arm,null,ink,5.5)
    coachwork(arm,null,'#6c9992',2.4)
    rect(-39,-123,8,8,metal[2],ink,1.3,2)
    oval(-35,-112,9,7,gradient(-35,-118,-35,-105,'#af8761','#ffefb5','#fffce4'),ink,1.3)
    coachwork('M-49 -112 Q-43 -122 -35 -120 Q-27 -122 -21 -112 Q-35 -109 -49 -112Z',metal[2])
    line([-44,-115,-39,-118,-36,-118],'#a2d4c3',1.8)
    line([-48,-112,-22,-112],'#d2a650',1.5)
  }
}

// The frosted glass stays bright inside a soft halo and a fan of light beneath the hood.
function streetBeam(modern) {
  const tint=modern?'#9aeaff':'#ffc556'
  poly([-10,0,10,0,56,126,-56,126],gradient(0,0,0,126,tint+'68',tint+'26',tint+'00'),null)
  warmLight(0,0,0,61,1,modern)
  oval(0,1,modern?13:9,modern?2.5:4,'#ffffe8',null)
}

function drawStreetLamps(s,enqueue,night) {
  const modern=shopEra(s)===3,pools=night&&!reducedDetail()
  const radius=pools?133:night?98:54,below=pools?84:night?18:8
  for(const {u,v,depth,side} of streetLamps) {
    if(!projectedInView(u,v,radius,night?175:142,below)) continue

    // Place the pool under passing cars, then sort the mast by its foot on the kerb.
    if(pools) local(u+side*35,v+35*dy/dx,()=>{
      ctx.scale(1,dy/dx*1.2)
      warmLight(0,0,0,97,night*.72,modern)
    })
    enqueue(depth,()=>local(u,v,()=>{
      ctx.scale(-side,1)
      cached('street-lamp-'+modern,-54,-141,69,149,()=>streetLamp(modern),compactGraphics?1.25:2)
      if(night) {
        ctx.globalAlpha*=night
        local(-35,-111,()=>cached('street-beam-'+modern,-62,-54,124,182,()=>streetBeam(modern),1))
      }
    }))
  }
}

function pavementScene(t,road,enqueue) {
  for(const path of footways) drawPavement(path)

  for(const w of road.walkers||initialWalkers(t)) {
    const [x,y]=footPosition(w)
    if(!inDistrictView(x,y,94)) continue
    const citizen=streetResident(w.lane<4?w.serial:-walkerLimit-w.serial,3+w.lane%4)
    const {dir,vertical}=walkingLanes[w.lane]
    enqueue(x+y,()=>{
      at(x,y,0,()=>pedestrian(citizen,t,w.waiting?0:w.p*dir*5.4,dir,vertical,w.waiting))
      streetTarget(citizen,x,y,0,36,77)
    })
  }
}

// A different coat, face and hat for each neighbour, shared with the interview portrait.
const townCoats=[
  ['#f9b344','#bc532d','#30617b'],['#7ecaca','#146372','#c23c31'],['#8e98c1','#424d75','#f9c553'],
  ['#fa9182','#aa3236','#8acbbf'],['#89b88a','#335c51','#e8af46'],['#cca7cb','#64435e','#e08e3c']
]
function pedestrian(c,t,stride,dir,vertical,waiting) {
  const [light,coat,accent]=townCoats[c.look%townCoats.length]
  const skin=['#ffc396','#da986c','#9e6142','#f4ac7d'][c.tone]
  const hair=['#553527','#a95027','#3a2a27','#d6ae6a','#88847d'][c.hair]
  const hat=c.look%4,back=dir<0
  const swing=waiting?0:Math.sin(stride),bounce=Math.abs(swing)*1.6
  const bag=c.look%3,cycle=t+c.look
  ctx.scale(vertical?-dir:dir,1)
  oval(1,1,15,5.5,'#21314350',null)

  // The supporting foot stays on the projected ground as the raised knee moves forward.
  for(const side of [-1,1]) {
    const step=side*swing,dx=step*9
    const rise=waiting?0:Math.max(0,side*Math.cos(stride))*6
    const x=side*3.4+dx,y=dir*dx/Math.sqrt(3)-3-rise
    limb([side*4,-27+bounce,x*.62+rise*.74,-15+rise*.3,x,y-1],side<0?'#36445a':'#48586c',5.9)
    local(x,y,()=>{
      coachwork('M-4 -4 Q0 -5 3 -2 Q10 -1 8 2 Q7 4 -4 3Z','#663f2e',ink,1.45)
      line([-2,1.7,6,1.7],'#b48a68',1)
    })
  }
  local(0,bounce,()=>{
    limb([4,-42,10,-32,7+9*swing,-25],coat,6)
    if(c.female&&hat!==1) coachwork('M-8 -35 Q-9 -24 -15 -17 Q-2 -10 14 -16 L9 -37Z',accent,ink,1.5)
    coachwork('M-12 -22 L-9 -41 Q-8 -49 -2 -49 Q9 -51 10 -41 L12 -23 Q3 -18 -12 -22Z',
      gradient(-12,-34,12,-32,coat,light,coat),ink,1.55)
    if(!back) {
      poly([-5,-47,3,-37,6,-48],'#fff5cd',ink,1)
      for(const y of [-34,-29,-24]) dot(5,y,1.05,'#ffe096',ink,.55)
      line([7,-29,10,-31],ink,1)
    }
    if(!bag) {
      line([6,-47,-10,-27],'#77462e',3.3)
      rect(-16,-32,15,13,'#a3582d',ink,1.3,3)
      coachwork('M-16 -31 L-1 -31 L-2 -27 Q-8 -22 -16 -27Z','#d59242',ink,1)
      rect(-10,-28,3,4,'#f5cb6b',ink,.8,1)
    }
    coachwork('M-9 -49 Q-2 -51 8 -48 L9 -44 Q0 -42 -10 -45Z',accent,ink,1.2)
    if(hat===2) coachwork('M-7 -48 Q-12 -42 -18 -45 L-22 -41 Q-10 -38 -6 -45Z',accent,ink,1.1)
    const wrist=waiting&&bag===1?10:-3-swing*10
    limb([-7,-42,-11,-33,wrist,-24],light,6)
    dot(wrist,-23,3.5,skin,ink,1.1)
    if(bag===1) local(wrist,-19,()=>{
      ctx.rotate(swing*.14)
      oval(1,1,4.7,5,null,ink,1.9)
      rect(-9,0,20,13,gradient(0,0,0,13,'#da9a56','#8e492c'),ink,1.45,2)
      line([-8,4,9,4],ink,1)
      for(const x of [-5,6]) rect(x,3,2,3,'#ffde72',ink,.65)
    })
    local(0,-57,()=>{
      ctx.rotate(.045*Math.sin(cycle*2))
      oval(-2,-1,11,11,hair,ink,1.6)
      if(c.female) oval(-10,1,5,6,hair,ink,1.3)
      if(!back) {
        oval(3,1,9.7,10.6,skin,ink,1.5)
        oval(12,2,2.7,2.2,skin,ink,1)
        dot(-5,2,3.4,skin,ink,1)
        dot(4,4,2.5,'#db725a91',null)
        oval(8,-.4,1.25,cycle%4.5<.13?.25:2.1,ink,null)
        line([5,-4,9,-4.8],hair,1.3)
        if(hat===0) {
          dot(8,-.1,4.2,'#acdedf66',ink,1.1)
          line([-4,-2,4,-1],ink,1.2)
        }
        line([6,6,9,6.8,11,5.7],ink,1.2)
        if(!c.female&&hat===1) oval(10,4.4,4.1,1.6,hair,ink,.7)
      } else {
        dot(9,2,2.8,skin,ink,1)
        line([-7,3,-4,6,1,7],'#ffffff61',1.35)
      }
      if(hat===2) {
        coachwork('M-12 -4 Q-12 -16 2 -13 L12 -7 Q6 0 -7 -6 L-8 1Z',hair,ink,1.4)
        line([-8,-7,0,-10,5,-8],'#fff6be77',1.2)
      } else if(hat===1) {
        coachwork('M-10 -7 L-8 -16 L4 -16 L9 -7Z',coat,ink,1.45)
        rect(-10,-10,19,4,accent,ink,1,1)
        oval(1,-6,16,3,light,ink,1.55)
      } else {
        oval(-1,-9,12,6,accent,ink,1.45)
        if(hat===3) dot(-2,-15,3.4,light,ink,1.1)
        else oval(8,-6,8.5,2.1,accent,ink,1)
        line([-9,-10,-5,-12,1,-12],'#ffffdaaa',1.45)
      }
    })
  })
}
