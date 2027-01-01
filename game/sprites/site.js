'use strict'

// The original terrain stays identical when switching between new and historic saves.
function factoryFloor(s) {
  cached('ground',-groundWidth,groundTop,2*groundWidth,groundBottom-groundTop,terrain,1)
  const rear=hallBack(s)
  if(rear) extendedFloor(s,rear)
}

function factoryGround(s) {
  factoryFloor(s)
  machineOutlines(s)
}

// Keep foundations live while machines move over the same floor.
function machineOutlines(s) {
  for(const o of [...s.presses,...mainTables(s)]) {
    if(o.removed) continue
    tile(o.x,o.y,0,o.w||2,o.d||2,null,'#fffadc',5)
    tile(o.x,o.y,0,o.w||2,o.d||2,null,'#f1ae20',2.8)
  }
}

function extendedFloor(s,rear) {
  receivingApron(s)
  cached('extension'+rear,-8,rear*dy-6,560-rear*dx,330-rear*dy,()=>{
    const random=randomStream(48)
    for(let x=0;x<13;x++) for(let y=rear;y<0;y++) {
      const col=['#f7e9ca','#f9e9cc','#f7edd6','#f9edd8'][Math.floor(random()*4)]
      tile(x,y,0,1,1,col,'#aa9884',.9)
      line([...iso(x,y+1),...iso(x,y),...iso(x+1,y)],'#fffae5a0',1.25)
      floor(x,y,0,()=>{
        for(let i=0;i<5;i++) oval(4+random()*40,4+random()*40,random()*2,.8,'#705a3e24',null)
      })
    }
  },1.5)
}

// Stop the private surface and its markings at the inside edge of the public pavement.
const yardKerb={south:14,east:15}

// Keep the full width of a connected truck bay clear, including the side next to the painted lane.
const yardOpenings=new WeakMap()
function yardEntrances(s) {
  const cached=yardOpenings.get(s)
  if(cached&&cached.revision===s.revision) return cached
  const south=new Set(),east=new Set()
  for(const o of s.objects) {
    if(o.type==='road') {
      if(o.y===yardKerb.south-1) south.add(o.x)
      if(o.x===yardKerb.east-1) east.add(o.y)
    } else if(rollerCrane(o)||o.type==='dock'&&dockReady(s,o)) {
      for(let x=o.x;x<o.x+o.w;x++) south.add(x)
    }
  }
  const openings={south,east,revision:s.revision}
  yardOpenings.set(s,openings)
  return openings
}

function receivingApronBounds(s,preview=false) {
  const [x,y]=receivingBay(null,s)
  const start=s.eastGate?(preview?-13:-17):y-2
  const end=s.eastGate?y+2:yardKerb.south
  const half=Math.min(1.22,yardKerb.east-x)
  return {x,y,start,end,half}
}

// The south gate opens onto the cross street. The east gate has its own lane beside the avenue.
function receivingApron(s,preview=false) {
  const east=s.eastGate
  const {x,y,start,end,half}=receivingApronBounds(s,preview)
  const length=end-start
  tile(x-half,start,.01,half*2,length,'#77777a','#474f5a',1)
  for(const side of [-1,1]) {
    tile(x+side*(half-.13)-.04,start,.02,.08,length,'#fff5cd',null)
    tile(x+side*.66-.1,start,.02,.2,length,'#4439332b',null)
  }
  for(let i=0;i<12;i++) tile(x-half+i*half/6,east?end-.26:start,.03,half/6,.26,i%2?ink:'#ffbf31',null)
  for(let j=start+.4;j<end-.8;j+=1.55) if(Math.abs(j-y)>2) tile(x-.05,j,.03,.1,.76,'#fff3c7',null)
}

function terrain() {
  const random = randomStream(138)
  const grass = ['#a4c852','#b7d85d','#aac947','#a8ca55']
  const pavement = ['#e3cfad','#e8d7ba','#e3d2bc','#e1ceb3']
  const hall = ['#f7e9ca','#f9e9cc','#f7edd6','#f9edd8']
  for(let x=-28;x<36;x++) for(let y=-28;y<36;y++) {
    const [u,v] = iso(x,y)
    if (Math.abs(u)>groundWidth+dx || v<groundTop-unit || v>groundBottom) continue
    const road = (y>=15 && y<18) || (x>=16 && x<19)
    const indoor = x>=0 && x<13 && y>=0 && y<10
    const yard = x>=-6 && x<16 && y>=-1 && y<15
    const palette = indoor ? hall : yard ? pavement : grass
    const color = road ? '#757783' : palette[Math.floor(random()*4)]
    tile(x,y,0,1,1,color,road ? '#686b74' : yard ? '#aa9884' : '#93b444',.9)
    if (road) {
      if (y===16 && x%2===0 && (x<16||x>18)) tile(x,y+.45,.01,1,.1,'#fff4cb',null)
      if (x===17 && y%2===0 && (y<15||y>17)) tile(x+.45,y,.01,.1,1,'#fff4cb',null)
    } else {
      line([u-dx,v+dy+1,u,v+2,u+dx,v+dy+1],yard ? '#fffae5a0' : '#daed7a77',1.25)
    }
    for (let k=0;k<(yard||road?5:21);k++) {
      const px = u+(random()-random())*dx, py=v+dy+(random()-.5)*18
      if (!yard && !road) {
        line([px,py,px+1+random()*2,py-random()*4],random()<.6?'#779632':'#e2ee7e',1)
        if (random()<.05) dot(px,py,1.8,random()<.5?'#fffbd9':'#ffb724',null)
      } else {
        oval(px,py,random()*2,.7,random()<.5?'#102f4520':'#fffced60',null)
      }
    }
  }

  // The continuous public kerb belongs to the pavement, beyond the private markings.
  for(const [x,y,w,d] of [[2,10,2,4],[5,11,7,2]]) {
    tile(x,y,0,w,d,null,'#fffadc',5)
    tile(x,y,0,w,d,null,'#f1ae20',2.8)
  }
  // Faded tyre tracks, grease and shoe scuffs collect along the busiest routes.
  for(const x of [-4.18,-2.8,2.38,3.54]) {
    const start=x<0?8.7:11.2
    for(let i=0;i<22;i++) tile(x+Math.sin(i*.18)*.06,start+i*.23,.004,.13,.18,'#54483818',null)
  }
  for(const y of [10.33,11.06]) tile(5.1,y,.004,5.8,.11,'#443a3417',null)
  for(const [x,y] of [[2.77,4.32],[2.94,7.88],[5.38,5.41],[8.49,6.52],[11.3,6.34],[9.63,9.61]]) {
    at(x,y,0,()=>{
      for(let i=0;i<24;i++) {
        const a=random()*79-37,b=random()*34-17
        oval(a,b,1+random()*5,random()*1.8,'#6f59432c',null)
        line([a+3,b-5,a-2,b-2],'#695e4729',.8)
      }
    })
  }
  for(let i=0;i<36;i++) tile(5+i*.25,10,0,.23,.17,i%2 ? '#f2b928' : ink,null)
  for(let i=0;i<8;i++) tile(6.7+i*.85,12,0,.42,.09,'#fff6d0',null)
}

function shopEra(s) {
  return architectureEra(year(s))
}

function architectureEra(period) {
  return period>=2005?3:period>=1985?2:period>=1970?1:0
}

// The daytime masonry and the night lights share the same pane openings and steel bars.
function factoryWindows(w,h,era,draw) {
  if(!era) {
    for(let x=14;x<w-62;x+=96) draw(x,13,67,81)
    return
  }
  const n=Math.max(1,Math.floor(w/95)),pitch=w/n
  for(let i=0;i<n;i++) draw(i*pitch+5,10,pitch-10,h-56)
}

function windowBars(w,h,era) {
  if(!era) {
    for(let i=1;i<4;i++) line([i*w/4,0,i*w/4,h],'#254452',2.4)
    for(let i=1;i<5;i++) line([0,i*h/5,w,i*h/5],'#254452',2.4)
    return
  }
  const bars=era===1?4:era===2?3:2
  for(let j=1;j<bars;j++) line([w*j/bars,0,w*j/bars,h],ink,2.2)
  for(const f of era===1?[.34,.66]:[.32]) line([0,h*f,w,h*f],ink,2.4)
}

// Keep the original brick plinth under the steel windows and later insulated façade.
function factoryCladding(w,h,era,windows) {
  const wall=era===3?'#dce9e7':era===2?'#b4d2cc':'#e8c996'
  const band=era===3?'#126478':era===2?'#37746a':'#aa522a'
  rect(0,0,w,h,wall,ink,1.8)
  for(let i=8;i<w;i+=8) line([i,0,i,h-32],'#768c914d',1.3)
  for(let i=0;i<4;i++) {
    rect(0,h-28+i*7,w,7,i%2?'#c87653':'#d78359','#924f35',.8)
    for(let j=8+i%2*9;j<w;j+=18) line([j,h-28+i*7,j,h-21+i*7],'#9c5037',.9)
  }
  rect(0,h-38,w,10,band,ink,1.1)
  rect(0,h-9,w,9,'#667579',ink,1)
  if(!windows) return
  factoryWindows(w,h,era,(x,y,width,height)=>local(x,y,()=>{
    rect(0,0,width,height,gradient(0,0,0,height,'#477fa1','#79c7da','#f7fcda'),ink,3.8,1)
    poly([1,height*.61,width*.44,2,width*.7,2,1,height*.91],'#ffffff63',null)
    poly([width*.62,height-1,width-1,height*.42,width-1,height*.69,width*.8,height-1],'#fffee481',null)
    windowBars(width,height,era)
    rect(-2,height+1,width+4,4,steel[0],ink,1.2)
    rect(-3,-2,5,height+7,steel[1],ink,1.1)
    if(era===3) line([6,3,width-4,3],'#dcfffb',2)
  }))
}

function roofTrim(length,era) {
  const palette=era===1?['#a6babb','#779093','#537878']:darkSteel
  block(0,-.52,3.08,length,.91,.095,palette)
  const count=Math.max(1,Math.floor(length/.93)),w=length/count
  for(let i=0;i<count;i++) {
    const x=i*w
    if(era===3) {
      tile(x+.03,-.5,3.18,w-.08,.8,'#315797',steel[0],1.45)
      for(let j=1;j<4;j++) line([...iso(x+j*w/4,-.49,3.19),...iso(x+j*w/4,.29,3.19)],'#87c3ea',.9)
      line([...iso(x+.04,-.09,3.19),...iso(x+w-.05,-.09,3.19)],'#acdaed',1.2)
    } else {
      block(x,-.51,3.16,.045,.89,.06,steel,ink,.75)
      if(era===2&&i%3===0) tile(x+.1,-.38,3.17,w-.2,.59,'#b7e9ef')
    }
  }
}

function wallTexture(w,h,windows,era) {
  if(era) return factoryCladding(w,h,era,windows)
  const random = randomStream(67)
  rect(0,0,w,h,'#ce6944')
  for(let row=0;row<h/7;row++) {
    for(let i=-(row%2)*9;i<w;i+=18) {
      const x=Math.max(i,0)
      rect(x,row*7,Math.min(w,i+18)-x,7,['#e8885a','#db7148','#ed9365','#cf643c'][Math.floor(random()*4)],'#a7533c',.7)
    }
  }
  rect(0,h-11,w,11,'#aa8e73')
  rect(0,h-13,w,3,'#ffdea2',ink,1)
  if(!windows) return

  // A single panel has room for a narrower window under the same lintel.
  if(w<76) {
    if(w>16) {
      rect(2,9,w-4,91,'#9b412f',ink,1.6)
      rect(5,13,w-10,81,gradient(0,13,0,94,'#7eb0c8','#e6fbf2','#fff1b1'),ink,3)
      poly([6,42,w-20,14,w-13,14,6,59],'#fff9e887',null)
      local(5,13,()=>windowBars(w-10,81,era))
      rect(1,95,w-2,5,'#efd29a')
      rect(1,6,w-2,5,'#ffdca2')
    }
    return
  }
  factoryWindows(w,h,era,(x,y,width,height)=>{
    rect(x-4,y-4,75,91,'#9b412f',ink,1.6,2)
    rect(x,y,width,height,gradient(0,y,0,y+height,'#7eb0c8','#e6fbf2','#fff1b1'),ink,3)
    poly([x+1,y+27,x+24,y+1,x+42,y+1,x+1,y+55],'#fff9e887',null)
    poly([x+66,y+30,x+66,y+40,x+32,y+80,x+19,y+80],'#ffffe996',null)
    local(x,y,()=>windowBars(width,height,era))
    rect(x-5,y+82,77,5,'#efd29a')
    rect(x-5,y-7,77,5,'#ffdca2')
  })
}

function wall(x,y,length,side,h=3,windows=true,era=0) {
  const w = side===1 ? length : .2, d = side===1 ? .2 : length
  block(x,y,0,w,d,h,brick)
  face(side===1?x:x+w,y+d,h,side,() => wallTexture(length*unit,h*unit,windows,era))
  block(x-.02,y-.02,h,w+.04,d+.04,.08,['#fff3c9','#f1c48b','#bd8a61'])
}

// Both the original shell and its extensions carry the same masonry cap and period roof trim.
function facade(x,y,length,side,windows,era,gate=false) {
  at(x,y,0,()=>{
    if(gate) {
      // Carry the cap over the existing open passage without narrowing it.
      passageFrame(0,0,side===-1,era,true)
      at(0,0,1.91,()=>wall(0,0,length,side,facadeHeight-1.91,false,era))
    } else wall(0,0,length,side,facadeHeight,windows,era)
    if(era) {
      ctx.scale(side,1)
      roofTrim(length,era)
    }
  })
}

function lamp(x,y,z,era=0) {
  if(era) {
    for(const a of [-.35,.35]) line([...iso(x+a,y,z+.38),...iso(x+a,y,z+.04)],ink,1.5)
    block(x-.52,y-.1,z,1.04,.2,.11,steel)
    face(x-.49,y+.11,z+.06,1,()=>{
      rect(0,0,47,5,era===1?'#fffbd3':'#e1fdff',ink,1.4,1)
      if(era===3) for(let j=3;j<46;j+=5) dot(j,2,1.2,'#ffffff',null)
      rect(0,1,47,10,'#dafff43a',null,0,4)
    })
    return
  }
  at(x,y,z,() => {
    line([0,-19,0,-5],ink,2.4)
    oval(0,4,19,14,'#ffd34744',null)
    dot(0,5,5,'#fff7a4','#bc6928')
    rect(-4,-10,8,7,'#276954')
    poly([-5,-5,5,-5,13,4,9,6,-9,6,-13,4],'#219069')
    line([-4,-3,-9,3],'#a9efac',2)
    oval(0,5,12,3,'#fff3af',ink,1.3)
  })
}

// Removing one outside panel must not strip the other walls of their windows, trim and fixtures.
function boundary(s) {
  const era=shopEra(s),back=hallBack(s)
  const key=['hall',era,back,hallGeometry(s).straight,...(s.openings||[])].join('/')
  cached(key,-458,-192+back*dy,1060-back*dx,670-back*dy,()=>{
    hallWalls(s,era)
    if(!s.openings?.length) brightWindows(back)
  })
}

// Share all fixture positions with the night pass, including the rear extension and demolished panels.
function wallLamps(s,place) {
  const rear=hallBack(s)
  for(const y of [2.05,5.98,9.78]) {
    if(wallGap(s,0,Math.floor(y))) continue
    place(.77,y,2.39,true)
  }
  for(let y=rear+1;y<0;y+=4) if(!wallGap(s,0,y)) place(.77,y,2.39)
  for(const x of [3.99,10.05]) if(!wallGap(s,Math.floor(x),rear)) place(x,rear+.75,2.48)
}

const partitionLamps=[3.6,7.53]

function hallWalls(s,era) {
  const rear=hallBack(s)
  const straight=hallGeometry(s).straight
  for(const side of [-1,1]) {
    const back=side===1,limit=back?13:10
    let start=back?0:straight?rear+1:rear
    for(let i=start;i<=limit;i++) {
      if(i<limit&&!wallGap(s,back?i:0,back?rear:i)) continue
      if(i>start) {
        const inset=back&&start===0&&!straight ? .2 : 0
        facade(back?start+inset:0,back?rear:start,i-start-inset,side,true,era)
      }
      start=i+1
    }
  }
  wallLamps(s,(x,y,z,conduit)=>{
    if(conduit) {
      const [u,v]=iso(.24,y,2.96)
      pipe([u,v,u+22,v+11,u+22,v+26],2)
    }
    lamp(x,y,z,era)
  })

  // Tool board and lockers sit against the existing rear wall.
  if(!wallGap(s,0,1)&&!wallGap(s,0,2)) face(.25,3,1.58,-1,()=>{
    rect(0,0,76,45,'#9b6642',ink,2,2)
    rect(3,3,70,39,'#714334',ink,1)
    for(let i=0;i<4;i++) {
      const x=11+i*12
      dot(x,8,2.2,'#dcd8ba')
      limb([x,10,x,33-i*2],'#b8cacf',2.4)
      line([x-3,36-i*2,x-3,31-i*2,x+3,31-i*2,x+3,36-i*2],'#dde2df',2.6)
    }
    limb([61,12,61,36],'#d09052',3)
    rect(53,8,16,6,'#a7b3b0')
  })
  for(let i=0;i<3;i++) {
    const x=3.74+i*.46
    if(wallGap(s,Math.floor(x),rear)||wallGap(s,Math.floor(x+.46),rear)) continue
    block(x,rear+.24,0,.46,.53,1.42,['#96b6a8','#578981','#356668'])
    face(x,rear+.78,1.42,1,()=>{
      rect(2,2,18,64,'#67958c',ink,1)
      for(let j=0;j<3;j++) line([5,7+4*j,16,7+4*j],ink,1.45)
      rect(6,22,10,7,'#fff0c1',ink,1)
      line([15,36,15,44],'#223943',2)
      line([4,64,16,64],'#b6cb92',1.2)
    })
  }
  if(clockMounted(s)) face(2.65,rear+.24,2.26,1,() => {
    dot(0,0,19,'#fff7d4',ink,3)
    for(let i=0;i<12;i++) {
      line([0,-14,0,-16],ink,1.7)
      ctx.rotate(Math.PI/6)
    }
    line([-8,-6,0,0,10,-9],ink,2.5)
    dot(0,0,2.5,'#de4233')
  })
}

// The same frame marks an actual opening in the wall and its construction preview.
function passageFrame(x,y,rot,era,door) {
  const c=[wood,green,enamelBlue,enamelMint][era]
  at(x,y,0,()=>{
    if(rot) ctx.scale(-1,1)
    tile(.04,0,.01,.92,.3,steel[1],ink,1)
    for(const i of [0,.9]) {
      block(i,0,0,.1,.21,1.77,era?darkSteel:wood,ink,1.1)
      face(i,.21,1.76,1,()=>{
        line([2,4,2,77],era?steel[1]:wood[0],1.3)
        for(const y of [8,42,76]) dot(2.4,y,1.2,steel[0],ink,.6)
        for(let j=0;j<3;j++) line([0,72-j*6,4,68-j*6],gold[1],2.65)
      })
    }
    block(-.02,-.01,1.73,1.04,.24,.18,c,ink,1.4)
    face(0,.23,1.9,1,()=>{
      rect(8,0,32,8,gradient(0,0,0,8,...c),ink,1,2)
      if(door) {
        line([13,5,20,5,20,2,13,2],steel[0],1.35)
        line([27,2,35,2,35,5,27,5],steel[0],1.35)
      } else {
        for(const x of [18,25]) line([x,1.5,x+4,4,x,6.5],enamelIvory[0],1.55)
      }
    })
    if(!door) return

    // Leave the opening clear. The glazed leaf is folded against the side of the jamb.
    face(.09,.75,1.68,-1,()=>{
      rect(0,0,29,79,gradient(0,0,29,65,...c),ink,1.5,2)
      rect(3,5,23,29,gradient(0,0,23,27,'#c7ffff','#447d9e'),ink,1.1,3)
      if(era<2) line([3,18,26,18,15,18,15,5,15,34],ink,1.3)
      line([5,14,10,8],steel[0],1.3)
      rect(4,51,21,23,null,c[2],1.5,1.7)
      dot(6,42,3,gold[1],ink,1)
      line([6,42,14,42],steel[0],1.8)
    })
  })
}

function partition(first,end,opening,era) {
  if(opening) {
    passageFrame(5,first,true,era,false)
  } else {
    wall(5,first,end-first,-1,1.89,false,era)
    for (const y of partitionLamps) if (first<=y&&end>y) lamp(5.33,y,1.52,era)
  }
}

function crate(x,y,z=0,size=.94) {
  at(x,y,z,()=>cached('crate-'+size,-43,-45,86,94,()=>crateBody(0,0,0,size),2))
}
function crateBody(x,y,z,size) {
  block(x,y,z,size,size,size*.89,wood)
  const a=size*48
  for(const side of [1,-1]) face(side===1?x:x+size,y+size,z+size*.89,side,() => {
    const w=a*.89
    rect(3,3,a-6,w-6,'#cf8744','#733c2a',1)
    for(let i=1;i<4;i++) line([i*a/4,4,i*a/4,w-4],'#8e4a30',1)
    line([3,w-4,a-3,4],'#81462c',5)
    line([3,w-4,a-3,4],'#ffcf77',3)
    for (const x of [2,a-2]) for(const y of [2,w-2]) dot(x,y,.9,ink,null)
  })
  floor(x,y,z+size*.89,() => {
    for(let i=1;i<4;i++) line([i*a/4,0,i*a/4,a],'#bc8345',1)
  })
}

// A circular rim projects to an ellipse. Both the horizontal joints and the base follow it.
function curvedBand(y,r,h,fill,top=r,edge=ink,width=1.3) {
  ctx.beginPath()
  ctx.ellipse(0,y-h,top,top/Math.sqrt(3),0,Math.PI,0,true)
  ctx.ellipse(0,y,r,r/Math.sqrt(3),0,0,Math.PI)
  ctx.closePath()
  paint(fill,edge,width)
}

function stackShell(era,f=1) {
  const high=109*f
  const iron=gradient(-21,0,21,0,'#506374','#eaeee1','#81999e','#3a4958')
  const brickwork=gradient(-21,0,21,0,'#9b452e','#ffad71','#e26338','#7b342a')
  const jacket=gradient(-20,0,20,0,'#667989','#f7f5e6','#96afb9','#566e7b')
  const radius=v=>22-v*.073
  const steelClad=era===3

  // Brick courses taper as they rise. The modern insulated liner is assembled in taller sections.
  const pitch=steelClad?23:7
  for(let v=0,i=0;v<high;v+=pitch,i++) {
    const next=Math.min(v+pitch,high),r=radius(v),top=radius(next)
    const white=era>0&&!steelClad&&[4,5,9,10,14].includes(i)
    curvedBand(-v,r,next-v,steelClad?jacket:white?'#f8e6c6':brickwork,top,steelClad?ink:'#853627',.85)
    if(!steelClad&&!white) for(let j=0;j<4;j++) {
      const a=Math.PI*(j+.22+.49*(i%2))/4,c=Math.cos(a),s=Math.sin(a)/Math.sqrt(3)
      line([r*c,r*s-v,top*c,top*s-next],'#8a392c',.84)
    }
  }
  for(const x of [-1,1]) line([x*22,0,x*radius(high),-high],ink,1.8)
  for(const h of [0,47,83]) if(high>h+4) curvedBand(-h,radius(h)+1,4,iron)

  // An inspection ladder reaches the upper collar. Stop it at the current masonry course on site.
  const climb=Math.min(89,high)
  if(climb>7) {
    for(const x of [14,21]) line([x,3,x-5,-climb+4],ink,2.1)
    for(let i=3;i<climb;i+=7) {
      const x=14-5*i/climb
      line([x,7-i,x+7,4-i],ink,2.5)
      line([x,6-i,x+7,3-i],'#dfd9a8',1.1)
    }
  }
  if(f<1) {
    const r=radius(high)
    oval(0,-high,r,r/Math.sqrt(3),'#eedfb2')
    oval(0,-high,r-4,(r-4)/Math.sqrt(3),ink)
    return
  }

  // The filter bonnet and guard rail sit below the flue opening, leaving the smoke outlet free.
  if(era>=2) {
    oval(0,-86,23,13,iron)
    curvedBand(-86,20,16,iron)
    for(let j=0;j<13;j++) {
      const a=Math.PI*(j+.5)/13,x=20*Math.cos(a),y=-90+11.5*Math.sin(a)
      line([x,y,x,y-9],ink,1.7)
    }
    curvedBand(-84,24,3,steel[2])
    for(let j=0;j<7;j++) {
      const a=j*Math.PI/6,x=24*Math.cos(a),y=-87+13.8*Math.sin(a)
      line([x,y,x,y-10],ink,1.7)
    }
    curvedBand(-96,24,2.6,era===3?'#19a098':gold[1])
    oval(0,-102,20,11.5,iron)
  }
  curvedBand(-101,17,8,era>=2?iron:'#dbaa78')
  oval(0,-109,17,9.8,era>=2?steel[0]:'#ffe2ae',ink,1.8)
  oval(0,-109,12.7,7.3,gradient(0,-117,0,-103,ink,'#553b32',ink))
}

function chimney(x,y,z,t,period,active,rot) {
  const era=architectureEra(period)
  at(x,y,z,()=>{
    oval(6,1,29,12,'#24344570',null)

    // Turn the access ladder and beacon, keeping the smoke and shadow in world space.
    if(rot) ctx.scale(-1,1)
    cached('stack-'+era,-27,-122,54,139,()=>stackShell(era),2)
    if(era>=2) {
      line([23,-95,23,-110],ink,2)
      dot(23,-111,3,Math.sin(t*5)>0?'#ff6437':'#aa3926')
    }
    if(rot) ctx.scale(-1,1)
    for(let i=0;active&&i<(era>=2?4:10);i++) {
      const f=(t*.22+i*(era>=2?.25:.1))%1
      const r=6+20*f
      oval(f*f*67+3*Math.sin(f*13+t),-109-94*f,r,r*.9,'rgba(255,251,235,'+(.78*(1-f))+')',null)
    }
  })
}

function fencePanel(side,grade) {
  const edge=side===1?'south':'east'
  cached('fence-'+edge+grade,-26,-42,52,86,()=>fence(0,0,side,grade))
}

function fence(x,y,side,grade) {
  const a=side===1?x:x+.5,b=side===1?y+.5:y+1
  face(a,b,.8,side,()=>{
    // Uneven timber, nail heads and a few knots in the old boards.
    if(!grade) {
      for(const v of [15,30]) rect(0,v,48,4,'#805133',ink,1)
      for(let j=0;j<5;j++) {
        const u=j*9.6,h=[6,3,4,8,2][j]
        poly([u,h+2,u+3,h,u+8,h+1,u+9,38,u,38],['#be8150','#e2a966','#cf9254'][j%3],ink,1.1)
        line([u+2,h+3,u+2,37],'#ffe5ac',1.25)
        line([u+6,10,u+5,22,u+7,34],'#935c35',.85)
        if(j%2) oval(u+4,23,1.4,2.4,'#aa6a42','#824926',.7)
        for(const v of [16,31]) dot(u+4,v,1.1,ink,null)
      }
      return
    }

    // Brass collars and scrolling ironwork eventually give way to a fully gilt railing.
    const gilded=grade===3
    for(let j=0;j<6;j++) {
      const u=j*8+3
      rect(u,3,3,34,gilded?'#fdb71b':'#3f5965',ink,1)
      poly([u-1,5,u+1.5,-2,u+4,5],gilded?'#ffec70':'#a48539',ink,1)
      if(grade>=2) {
        line([u+.8,6,u+.8,34],gilded?'#fffac4':'#84abb1',.9)
        rect(u-1,14,5,3,'#f8bc3d',ink,.8)
      }
    }
    for(const v of [10,33]) rect(0,v,48,3,gilded?'#ffd04b':'#5b746e',ink,1)
    if(grade>=2) {
      for(const u of [12,36]) oval(u,23,6,7,null,'#cf831b',2)
      poly([24,11,30,22,24,34,18,22],gold[1],ink,1.1)
      dot(24,22,2.7,gilded?'#fffbc8':'#44555c',null)
    }
  })
}

function gatePost(grade) {
  if(!grade) {
    block(.09,.09,0,.31,.31,.93,wood)
    for(const side of [1,-1]) face(side===1?.09:.4,.4,.92,side,()=>{
      for(let x=3;x<14;x+=4) line([x,3,x-1,12,x+1,19,x,40],'#74371c90',1)
      oval(5,19,1.8,3.8,'#955025','#85482e',.9)
      rect(0,36,15,8,darkSteel[1],ink,1)
      dot(7,40,1.6,steel[0],ink,.6)
    })
    block(.04,.04,.93,.41,.41,.07,darkSteel)
    const apex=iso(.245,.245,1.15),corner=iso(.45,.45,1)
    poly([...iso(.04,.45,1),...corner,...apex],steel[1],ink,1.2)
    poly([...iso(.45,.04,1),...corner,...apex],steel[2],ink,1.2)
    return
  }
  const stone=grade===3?gold:['#fff7dd','#e3c88e','#c19463']
  block(-.02,-.02,0,.53,.54,.12,stone)
  block(0,0,.12,.49,.5,.99,brick)
  for(const side of [1,-1]) face(side===1?0:.49,.5,1.11,side,()=>{
    for(let i=0;i<6;i++) {
      const x=6+10*(i%2),y=7.9*i
      rect(0,y,23.5,7.9,i%2?'#8330202d':'#fff4d51f','#8e4d35',.86)
      line([x,y,x,y+7.9],'#914d3b',1.1)
      line([1,y+1,22,y+1],'#ffda9088',.8)
    }
  })
  block(-.04,-.04,1.12,.57,.58,.11,stone)
  block(.04,.04,1.23,.41,.42,.07,stone)
  at(.245,.25,1.3,()=>{
    oval(0,0,7,3,steel[2],ink,1.2)
    rect(-4,-9,8,7,'#866e50')
    dot(0,-14,8,gradient(-7,-17,7,-9,'#ffffe4','#fff4ae','#f3ac4a'),ink,1.7)
    dot(-2,-17,2.6,'white',null)
    if(grade>=2) {
      poly([-8,-20,0,-26,8,-20,0,-18],grade===3?gold[1]:darkSteel[1],ink,1.2)
      dot(0,-26,2.4,gold[1],ink,1)
    }
  })
}

function pillar(x,y,grade,night=0) {
  at(x,y,0,()=>{
    cached('gate-post-'+grade,-27,-83,54,112,()=>gatePost(grade),2)
    if(grade&&night) warmLight(.245,.25,1.59,50,night)
  })
}

// The fence follows the last full private tile. Leave room for the wide caps
// and sort each section by its far end so a coat or bag can pass in front.
function yardEdges(s,enqueue,target,night) {
  const t=motionTime(s)
  const openings=yardEntrances(s)
  const f=s.perimeter?.level===target?assemblyProgress(s,s.perimeter):1
  const front=Math.floor(f*13)
  const {south,east}=yardKerb,inset=.29
  function rose(x,y,grade) {
    if(grade&&assets.busch.naturalWidth) at(x,y,0,()=>{
      cached('rose',-34,-36,68,42,()=>sprite('busch',0,0,68,.93),2)
    })
  }

  let section=0
  for(let i=-6;i<east;i++) {
    if(i>=1&&i<6||i>=-5&&i<=-3||openings.south.has(i)) continue
    const index=section++,grade=index<front?target:target-1
    if(!inDistrictView(i,south,100,130,80)) continue
    enqueue(i+south-inset,()=>at(i,south-.5-inset,0,()=>{
      fencePanel(1,grade)
      if(i%4===0||i===6||i===-6) pillar(0,.25,grade,night)
      if(grade===3&&i%3===0) glint(6,-16,t+i)
      if(i%3!==0) rose(.5,.31,grade)
      if(index===front) craftsperson(t,.32,.49,0,1,false)
    }))
  }
  section=0
  const court=target>=2&&homeMotorCourt(s)
  for(let j=-1;j<south;j++) {
    if(j>=9&&j<13||court&&j>=0&&j<3||openings.east.has(j)) continue
    const index=section++,grade=index<front?target:target-1
    if(!inDistrictView(east,j,100,130,80)) continue
    enqueue(east+j-inset,()=>at(east-.5-inset,j,0,()=>{
      fencePanel(-1,grade)
      if((j+1)%3===0&&j!==5) pillar(.25,0,grade,night)
      if(j===south-1) pillar(.25,.75-inset,grade,night)
      if(grade===3&&j%3===0) glint(1,-16,t+j)
      if(j%2===0) rose(.42,.4,grade)
      if(index===front) craftsperson(t,.49,.32,0,-1,false,2)
    }))
  }
}

function clockMounted(s) {
  return !wallGap(s,2,hallBack(s))&&!wallGap(s,3,hallBack(s))
}

// Small background motions have their own clocks and freeze with the shift.
function workshopDetails(s) {
  const t=motionTime(s)
  const rear=hallBack(s)
  if(clockMounted(s)) face(2.65,rear+.24,2.26,1,()=>{
    ctx.rotate(Math.floor(t)*Math.PI/30)
    line([0,2,0,-16],'#b62f22',1.4)
  })
  for(const [x,y] of [[.56,9.62],[11.9,3.3]]) {
    at(x,y,0,()=>{
      oval(5,2,17,5,'#242f412e',null)
      rect(-10,-25,20,24,'#526776',ink,1.6,3)
      for(let i=0;i<4;i++) line([-6+i*4,-18,-6+i*4,-6],'#91b5bd',1.4)
      oval(0,-25,11,5,'#223845')
      for(let i=-1;i<=1;i++) oval(i*5,-27+i*2,4,3,'#fff5d5','#946f5c',1)
    })
  }
  if(!wallGap(s,4,rear)) face(4.09,rear+.24,1.77,1,()=>{
    rect(0,0,34,41,'#ffe7a7',ink,1.5,2)
    rect(0,0,34,11,'#aa4030',ink,1.2,2)
    for(let i=0;i<3;i++) line([5,17+i*6,28,17+i*6],'#a3885e',1)
    poly([22,40,33,40,33,28+Math.sin(t*5)*3],'#fff5d3','#a47742',1)
  })
}

// The runners leave two open channels for the tines.
function pallet(x,y,z,n,id,last=false,modelKey) {
  if(!n) return
  for(const a of [.015,.335,.655]) block(x,y+a,z-.07,.77,.1,.07,wood)
  block(x,y,z,.77,.77,.083,wood)
  at(x+.385,y+.385,z+.087,()=>printedCarton(id,n,last,0,null,modelKey))
}

function waitingPallet(s,offset=rollerOffset(s)) {
  const {x,y}=palletStand
  const side=sidePalletAtStand(s),dispatch=side&&dispatchPalletLot(s)
  if(dispatch&&(!s.lift.progress||s.sideDispatch.stage==='pickup'))
    return pallet(x-.385,y-.385-offset,.34,side,dispatch.product,finalLiftPallet(s,dispatch,side),dispatch.modelKey)
  const n=s.atLift||0,lot=dispatchLot(s)||s
  pallet(x-.385,y-.385-offset,.34,Math.min(n,12),lot.product,isFinalPallet(s,n+s.lift.load)&&n<=12,lot.modelKey)
}

function rollerDepth() {return depthAt(palletStand.x,palletStand.y-rollerRun/2)}
function loadingCart(s,lift) {
  const run=rollerRun
  const x=palletStand.x-palletStand.w,y=palletStand.y-palletStand.d

  // The receiving stop is fixed. The next pallet can roll up only after the
  // loaded forks have withdrawn completely from the first slot.
  shade(x,y-run,.82,.82+run)
  for(const v of [-run+.04,.7]) block(x+.04,y+v,0,.73,.08,.2,darkSteel)
  block(x,y-run,.16,.82,.82+run,.08,gold)
  for(let v=.74;v>-run;v-=.118) {
    pipe([...iso(x+.04,y+v,.235),...iso(x+.78,y+v,.235)],1.9)
  }
  for(const u of [.04,.68]) block(x+u,y+.76,.24,.1,.06,.09,red)
  const n=s.atLift||0,lot=dispatchLot(s)||s
  const offset=rollerOffset(s)
  if(!offset&&n>liftLimit(s)) pallet(x+.025,y-run+.025,.34,Math.min(n-liftLimit(s),12),lot.product,isFinalPallet(s,n+s.lift.load),lot.modelKey)
  if(!lift.inserting||lift.loaded) waitingPallet(s,offset)
  const carried=s.sideDispatch?.stage==='carry'?s.sideDispatch.n:s.toLift||0
  const label=loadingMode(s,dispatchPalletLot(s)||lot)==='direct'?'Portalkran':'Übergabe an den Stapler'
  if(!floorPlan) hitBox('order',x+.37,y+.37,-.22,68,84,label,(n+sidePalletAtStand(s))+' Stück bereit · '+carried+' unterwegs')
}
