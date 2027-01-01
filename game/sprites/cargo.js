'use strict'

// The lab and every production line draw the same miniature at different scales.
function goods(id,x,y,z,t=0) {
  if(id>=classicCount) return at(x,y,z,()=>industryProduct(id,t))
  if(id===0) return tin(x,y,z,true)
  if(id===2) return at(x,y,z,()=>enamelTin(false))
  at(x,y,z,()=>{
    const edition=productEdition(id)
    if(id===1) return sampleToolbox(edition)
    if(id===3) return sampleFlask(edition)
    if(id===4) return deskFan(edition,t)
    if(id===5) return radioClock(edition,t)
    if(id===6) return multimeter(t)
    if(id===7) return wattmeter(t)
    if(id===8) return granulator(t)
  })
}

// Bent steel and brass clasps give way to a ribbed moulded shell with rubber corners.
function sampleToolbox(modern) {
  const c=modern?darkSteel:red,trim=modern?gold:steel
  coachwork('M-18 -14L-5 -22L18 -9V-1Q18 1 16 2L8 7Q5 9 2 7L-17 -4Z',c[2])
  coachwork('M-18 -14L5 -1V7L-17 -4Q-18 -5 -18 -7Z',gradient(-17,-8,3,7,c[1],c[2],c[1]))
  coachwork('M-19 -15Q-18 -20 -10 -24L-7 -25Q-5 -26 -2 -24L17 -13Q20 -11 18 -8L6 -1L-18 -14Z',
    gradient(0,-24,0,-4,trim[1],c[0],c[1],c[2]))
  line([-17,-16,5,-4,16,-11],c[0],1.2)
  if(modern) for(let x=-13;x<=0;x+=4) line([x,x*.58-2,x,x*.58+4],steel[1],1.3)
  for(const [x,y] of [[-13,-11],[1,-3]]) local(x,y,()=>{
    rect(-2,-2,4,6,trim[0],ink,1,1)
    line([-1,1,1,1],trim[2],1.3)
  })
  coachwork('M-8 -19L-8 -24Q-8 -27 -5 -25L5 -19Q7 -18 7 -15L7 -11',null,ink,3.8)
  line([-7,-24,5,-17],trim[1],1.65)
  for(const x of [8,12,16]) line([x,3-x*.58,x,8-x*.58],c[0],.9)
}

function sampleFlask(modern) {
  const c=modern?steel:enamelMint
  coachwork('M3 -21C16 -25 16 -6 4 -5',null,ink,4)
  coachwork('M4 -21C15 -23 15 -7 5 -6',null,c[1],1.6)
  rect(-9,-24,16,25,gradient(-9,0,7,0,c[2],c[0],c[1],c[2]),ink,1.3,5)
  rect(-8,-28,14,7,gradient(-8,0,6,0,...(modern?darkSteel:gold)),ink,1.25,2)
  oval(-1,-27,6.6,2.1,modern?steel[1]:gold[0],ink,1)
  if(modern) rect(-9,-17,16,10,enamelMint[2],ink,1,2)
  else local(-1,-12,()=>rosette(4.5))
  line([-8,-5,0,-4,6,-5],c[2],1.3)
}

function deskFan(modern,t) {
  const c=modern?steel:enamelMint
  oval(0,-2,10,4,gradient(-8,0,10,0,...c))
  limb([0,-3,3,-18],c[2],4)
  local(0,-20,()=>{
    dot(0,0,13,c[2],ink,1.2)
    dot(0,0,11.8,c[0],ink,.85)
    local(0,0,()=>{
      ctx.rotate(t*8)
      for(let i=0;i<3;i++) {
        coachwork('M0 0Q-10 6 -4 10Q5 13 3 2Z',gradient(-4,3,2,11,c[1],c[2]),ink,.85)
        ctx.rotate(2*Math.PI/3)
      }
    })
    for(let i=0;i<8;i++) {
      line([0,2,0,12],'#f4fcdebb',.85)
      ctx.rotate(Math.PI/4)
    }
    dot(0,0,3,modern?red[1]:gold[1],ink,1.2)
  })
}

function radioClock(modern,t) {
  const c=modern?darkSteel:wood
  if(!modern) line([7,-12,15,-27],ink,1.35)
  coachwork('M-18 -12Q-18 -17 -14 -19L-9 -22Q-7 -23 -4 -22L16 -16Q19 -15 19 -11V-3L11 3L-18 -5Z',
    gradient(0,-23,0,-6,c[0],c[1],c[2]))
  line([-8,-20,12,-14],c[2],1)
  for(const x of [-4,0,4]) rect(x,-20+x*.27,3,2.4,steel[0],ink,.7,.5)
  local(-18,-16,()=>{
    ctx.transform(.96,.27,0,1,0,0)
    rect(0,0,30,12,c[2],ink,1.2,2)
    rect(2,1.5,19,9,ink,null,0,1.5)
    ctx.fillStyle=modern?'#9dfce9':'#ff9671'
    ctx.font='bold 6px monospace'
    ctx.textAlign='center'
    ctx.fillText(Math.sin(t*5)>0?'7:05':'7 05',11.5,8,17)
    for(let i=0;i<4;i++) line([23,3+i*2,28,3+i*2],c[0],1)
  })
}

function multimeter(t) {
  for(const s of [-1,1]) {
    const color=s<0?ink:red[1]
    local(0,0,()=>{
      ctx.scale(s,1)
      coachwork('M1 -4C12 8 18 2 15 -11',null,color,1.8)
      line([15,-12,13,-24],ink,1.3)
      line([15,-11,14,-18],color,3.4)
    })
  }
  rect(-10,-28,20,29,gradient(-9,0,10,0,...gold),ink,1.4,4)
  rect(-7,-25,14,8,'#ceebac',ink,1,1)
  line([-4,-20,0,-20,0,-22,4,-22],ink,1.4)
  dot(0,-10,5.6,darkSteel[1],ink,1.2)
  local(0,-10,()=>{
    ctx.rotate(.9*Math.sin(t*3))
    line([0,-4,0,3],steel[0],2.1)
  })
  for(const x of [-5,5]) dot(x,-2.5,1.5,x<0?ink:red[1],ink,.7)
}

function wattmeter(t) {
  for(const x of [-7,6]) line([x,-6,x,0,x+3,3],x<0?enamelBlue[2]:ink,2.2)
  rect(-13,-27,26,23,gradient(-10,-26,11,-7,...steel),ink,1.4,4)
  rect(-10,-24,20,8,'#82dba9',ink,1.1,1)
  for(let i=0;i<4;i++) rect(-8+i*4.4,-22,2.7,4,null,ink,.95,.8)
  for(let i=0;i<3;i++) dot(-8+i*4,-10,1.25,i===Math.floor(t*4)%3?red[0]:ink,ink,.6)
  poly([6,-15,2,-10,6,-10,4,-6,9,-12,6,-12],gold[0],ink,.8)
  for(let i=0;i<2;i++) coachwork(i?'M11 -31Q17 -31 17 -25':'M11 -28Q14 -28 14 -25',null,enamelMint[2],1.65)
}

function granulator(t) {
  for(const x of [-10,10]) limb([x,-12,x,1],darkSteel[1],3)
  coachwork('M-16 -23L-6 -30L16 -24L9 -13L7 -8L-10 -9Z',gradient(-14,-18,9,-12,...steel))
  poly([-15,-23,-5,-29,15,-24,4,-19],ink,ink,1)
  line([-8,-23,-4,-26,3,-23],gold[1],2.2)
  rect(-14,-16,28,13,enamelMint[1],ink,1.4,3)
  for(const x of [-6,6]) local(x,-10,()=>{
    ctx.rotate(t*x*.9)
    dot(0,0,5,darkSteel[1],ink,1.1)
    for(let i=0;i<3;i++) {
      line([0,-4,0,4],steel[0],1.5)
      ctx.rotate(Math.PI/3)
    }
    dot(0,0,2,gold[1],ink,.9)
  })
  for(let i=0;i<4;i++) dot(i*4-6,-1+1.6*Math.sin(i+t*4),1.6,i%2?red[0]:gold[1],ink,.8)
}

// The gilt rosette on the lid is also the trademark on the sleeves and shipping cartons.
const lacquer=['#28e1d7','#06747f','#184063']
function rosette(r) {
  for(let i=0;i<6;i++) {
    oval(0,r*.57,r*.23,r*.43,i%2?'#ffcd55':'#fff5b4',null)
    ctx.rotate(Math.PI/3)
  }
  dot(0,0,r*.42,'#e03d32','#fff1ac',1)
}
function enamelTin(lid) {
  const h=lid?3:10
  oval(0,0,14,7,gradient(-14,0,14,0,...lacquer),ink,1.4)
  rect(-14,-h,28,h,gradient(-14,0,14,0,'#27426f','#2bcebf','#036f87','#18375b'),null)
  line([-14,-h,-14,0],ink,1.5)
  line([14,-h,14,0],ink,1.5)
  if(!lid) {
    line([-12,1,-7,4,0,5,8,4,12,1],'#ffda51',1.7)
    line([-9,-7,-9,1],'#ddffef',1.5)
  }
  oval(0,-h,14,7,'#11536d',ink,2.4)
  oval(0,-h,13.4,6.6,'#007d87','#ffcf4f',1.8)
  local(0,-h,()=>{
    ctx.scale(1,.63)
    rosette(8)
  })
}

// Every sector has its own printer's ink. Numbers are the catalogue index, independent of language.
const cartonPrint={
  wood:['#ffe6a0','#cd8741','#804026'],textile:['#ffc2bc','#d55d7d','#782f57'],
  road:['#ffce67','#dc551e','#832e24'],steel:['#b8d5dc','#557995','#314562'],
  sea:['#82dceb','#236baa','#14365a'],air:['#f5feff','#9baac0','#445e75'],
  electric:['#c9ef9c','#49895b','#194b42'],future:['#cfc7fc','#8363c2','#473775']
}
function packingInk(id) {
  if(id===2) return lacquer
  if(id===0) return red
  return cartonPrint[products[id].sector]||[gold,steel,green,enamelBlue,darkSteel][id%5]
}
function printedCarton(id,n,last=false,angle=0,shell,modelKey,pitch=0) {
  const colors=packingInk(id)
  const tiers=Math.ceil(Math.min(n,12)/4)
  const h=tiers*.217

  // Two adjacent printed faces stay upright even when a pallet turns under the camera.
  const tilt=angle-Math.round(angle/(Math.PI/2))*Math.PI/2
  const c=Math.cos(tilt),v=Math.sin(tilt)
  const C=Math.cos(pitch),S=Math.sin(pitch)
  const point=(x,y,z)=>iso(x,y*C-z*S,y*S+z*C)
  function side(dir,z,draw) {
    if(pitch) {
      const along=dir===1?point(1,0,0):point(0,-1,0)
      const down=point(0,0,-1)
      return local(...point(-dir*.36,.36,z),()=>{
        ctx.transform(along[0]/unit,along[1]/unit,down[0]/unit,down[1]/unit,0,0)
        draw()
      })
    }
    if(!tilt) return face(-dir*.36,.36,z,dir,draw)
    if(c-dir*v<.001) return
    at(-.36*(dir*c+v),.36*(c-dir*v),z,()=>{
      ctx.transform((c-dir*v)*dx/unit,(dir*c+v)*dy/unit,0,1,0,0)
      draw()
    })
  }
  for(let i=0;i<tiers;i++) {
    const z=i*.217
    if(shell) shell(-.36,-.36,z,.72,.72,.206,colors)
    else block(-.36,-.36,z,.72,.72,.206,colors,ink,1.05)
    if(!fineDetail()) continue
    side(1,z+.206,()=>{
      line([1,1,33,1],colors[0],1)
      for(const x of [3,28]) rect(x,0,3,10,'#ffe9b0',null)
      rect(10,1,14,8,'#fff8dd',ink,.8,1)
      ctx.textAlign='center'
      ctx.font='bold 8px monospace'
      ctx.fillStyle=ink
      const card=modelCards.get(modelKey)
      ctx.fillText(card?tr(card.model):'F'+String(id+1).padStart(2,'0'),17,7.8,13)
    })
    side(-1,z+.206,()=>{
      for(const x of [3,9]) line([x,8,x,2,x-2,4,x,2,x+2,4],colors[0],1.2)
      line([18,4,31,4],'#ffdc87',2)
    })
  }
  local(...point(0,0,h),()=>{
    ctx.transform(dx/unit,.5,-dx*C/unit,.5*C-S,0,0)
    ctx.rotate(tilt)
    rect(-17,-2,34,4,'#ffecb3',null)
    line([-17,0,17,0],'#9c733c',.85)
    if(id===2) {
      dot(0,0,13,colors[2],'#ffe670',1.6)
      rosette(10)
    }
  })
  if(id!==2) local(...point(0,0,h-.08),()=>{
    ctx.scale(.48,.48)
    goods(id,0,0,0)
  })
  local(...point(-.14*c-.18*v,.18*c-.14*v,h+.03),()=>{
    rect(-6,-5,13,10,'#fff7dd',ink,.9,1)
    ctx.font='bold 9px sans-serif'
    ctx.textAlign='center'
    ctx.fillStyle=ink
    ctx.fillText(n,0,3,12)
  })

  // A chequered dispatch seal travels with the final pallet and stays on the loaded truck.
  if(last) side(c-v<.5?-1:1,h,()=>{
    ctx.translate(.05*unit,0)
    rect(0,-1,15,10,'#fff5cf',ink,.9)
    for(let i=0;i<3;i++) rect(5*i,-1+5*(i%2),5,5,ink,null)
  })
}

function isFinalPallet(s,n) {
  return n>0&&n+loadedMain(s)===dispatchLot(s)?.qty
}
function finalLiftPallet(s,lot,n) {
  return lot.truckReady!==undefined?lot.truckReady+n===lot.qty:isFinalPallet(s,n)
}
function blankPair(id,x,y,z,r=10) {
  if(id>=classicCount) return componentTray(id,x,y,z)
  if(id===2) return at(x,y,z,()=>{
    ctx.scale(r/13,r/13)
    enamelTin(true)
  })
  if(id===0) return tin(x,y,z,false,r)
  at(x,y,z,()=>{
    ctx.scale(r/15,r/15)
    const type=partLists[id][0]
    if(type) partBundle(type,1)
  })
}

// Oversized jobs send fitted modules to dispatch. The finished vehicle lives at the assembly bed.
function packingPiece(id,x,y,z,t) {
  const recipe=productionRecipe(id)
  if(recipe.family==='vehicle'||recipe.site) return componentTray(id,x,y,z)
  goods(id,x,y,z,t)
}

function benchStock(s,i) {
  const count=Math.min(stages.pack.base,s.waiting)-(packingBelt(s)?1:0)
  return Math.max(0,Math.ceil((count-i)/2))
}
function packingBench(s,i) {
  const lot=dispatchLot(s)||s
  const waiting=benchStock(s,i)

  // Keep the first batch at the working table until collection, even if a save ends the reaction.
  const second=s.achievements?.product?.table===2&&!s.deliveries&&!loadedMain(s)&&!s.lift.load&&!s.atLift&&!s.toLift
  const slot=second?1-i:i
  const ready=Math.ceil((s.packed-(s.atLift||0)-(s.toLift||0)-slot)/2)
  const stroke=waiting&&i===0&&!packingBelt(s)?Math.max(0,1-motionSeconds(1-s.packing)/.35):0
  for(let n=0;n<waiting;n++) {
    const z=.9+.175*(waiting-1-n)
    if(!n&&stroke) packingPiece(lot.product,.4+.6*stroke,5.62,.92+.21*Math.sin(stroke*Math.PI),motionTime(s))
    else for(const h of [0,.086]) blankPair(lot.product,.35,5.56,z+h)
  }
  if(ready>1) at(1.47,5.39,.86,()=>printedCarton(lot.product,ready-1,false,0,null,lot.modelKey))
  if(ready>0) at(.93,5.65,.91,()=>{
    packingPiece(lot.product,0,0,0,motionTime(s))
    const first=!slot&&sceneMoment(s,'product')
    if(first) sceneGlint(first)
  })
  if(ready<=1) at(1.57,5.23,.89,()=>{
    poly([-13,-4,9,-8,17,-2,-6,5],'#fff9dd',ink,1)
    line([-4,-3,6,-5],'#966745',1)
    line([-2,-1,9,-3],'#966745',1)
  })
}

// Keep the employee's load tied to the same reserved lot, even if a different order is active.
function carriedLot(s,w) {
  const cargo=w.agent.cargo
  if(cargo==='material') return {raw:true,id:w.post===8?s.receipt?.product??s.product:s.product}
  if(cargo!=='goods') return cargo
  if(s.sideDispatch?.stage==='carry') {
    const lot=dispatchPalletLot(s),n=s.sideDispatch.n
    if(lot) return {id:lot.product,modelKey:lot.modelKey,n,last:finalLiftPallet(s,lot,n)}
  }
  if(!s.toLift) return null
  const lot=dispatchLot(s)||s
  return {id:lot.product,modelKey:lot.modelKey,n:s.toLift,last:isFinalPallet(s,s.toLift+s.lift.load+s.atLift)}
}

// The receiving pallets share the same boards and nails, regardless of load or stack height.
function receivingPallet() {
  for(const v of [.04,.38,.72]) block(0,v,0,.82,.085,.075,wood,ink,.8)
  for(let j=0;j<5;j++) {
    const u=j*.17
    block(u,0,.075,.142,.83,.055,wood,ink,.8)
    for(const v of [.08,.76]) at(u+.07,v,.13,()=>dot(0,0,.95,'#88502a',null))
  }
}

// The input rack and the purchasing tooltip show the same stack of blanks.
function inputPallet(id,qty) {
  receivingPalletAtCentre()
  if(qty) local(0,-9,()=>{
    if(id===0||id===1) flatStock(steel,Math.min(7,Math.ceil(qty/4)),'#326981')
    else materialLot(id)
  })
}

// Keep the low rack on the machine side of the aisle, clear of the operator's walking tile.
function drawFeedStocks(s,enqueue) {
  function stage(asset,id,qty,access) {
    if(!asset||!qty||asset.removed) return
    const p=constructionPose(s,asset)
    const w=p.w||2,d=p.d||2
    const besideWall=p.x+w>=4&&p.x<5&&p.y<9
    const side=!besideWall&&access&&access[0]>=asset.x+w
    const x=p.x+(side?w-.11:Math.min(.5,w/2)),y=p.y+(side?Math.min(.5,d/2):d-.11)
    if(!inDistrictView(x,y,66,95)) return
    enqueue(depthAt(x,y)+.03,()=>{
      at(x,y,.05,()=>{
        ctx.scale(.77,.77)
        oval(0,0,26,10,'#1c2a3952',null)
        inputPallet(id,qty)
      })
      hitBox('storage',x,y,-.15,45,43,'An den Maschinen',qty+' × '+products[id].material)
    })
  }
  if(s.feeder?.qty) stage(activeFinisher(s)||s.presses[0],s.feeder.product,s.feeder.qty,feederPoint(s))
  for(const l of s.lines) {
    const bin=inputLoad(s,l.id,'blank')
    if(bin) stage(lineMachine(s,l.id),l.product,readyQty(bin),l.points[0])
  }
}

function receivingPalletAtCentre() {
  at(-.41,-.415,0,()=>cached('receiving-pallet',-40,-12,80,58,receivingPallet,2.25))
}

function stockPile(s,o,enqueue) {
  // Give each material a visible bay before filling the remaining bays with overflow.
  const lots=[]
  for(let id=0;id<s.stock.length;id++) {
    if(!s.stock[id]) continue
    const qty=freeStock(s,0,id)
    if(!qty) continue
    if(id===s.product) lots.unshift({id,qty})
    else lots.push({id,qty})
  }
  if(lots.length>6) {
    const focus=purchaseSummary(s).stock.id
    const match=lots.findIndex(l=>l.id===focus)
    if(match>=6) lots.unshift(...lots.splice(match,1))
    lots.length=6
  }
  for(let i=0;i<lots.length&&lots.length<6;i++) {
    if(lots[i].qty>16) lots.push({id:lots[i].id,qty:lots[i].qty-16})
  }
  const size=lots.length

  // Mark the empty bays too. The planner and the yard share the same six pallet centres.
  const pallets=enqueue?null:[]
  for(let i=0;i<6;i++) {
    const [a,b,z]=stockPallet(o,i)
    if(enqueue&&!inDistrictView(a,b,60,58+z*unit,40)) continue
    if(!z) {
      tile(a-.46,b-.46,.025,.92,.92,'#725b3b22','#fffadc',2.4)
      tile(a-.46,b-.46,.025,.92,.92,null,'#df952c',1.15)
    }
    if(i>=Math.max(s.job?1:0,size)) continue
    const x=a-.41,y=b-.415
    if(!z) shade(x,y,.82,.83)
    const depth=depthAt(a,b)+z*.01
    const draw=()=>at(a,b,z,()=>{
      receivingPalletAtCentre()
      if(i<size) at(0,0,.13,()=>materialLot(lots[i].id))
      if(enqueue) {
        const id=lots[i]?.id??s.product
        hitBox('storage',a,b,z-.28,64,i<size?59:30,'Anlieferungslager',freeStock(s,0,id)+' × '+products[id].material)
      }
    })
    if(enqueue) enqueue(depth,draw)
    else pallets.push({depth,draw})
  }
  if(pallets) for(const p of pallets.sort((a,b)=>a.depth-b.depth)) p.draw()
}

// Separate the original cab and side panel from the load, in the coordinates of the truck.
function flatbed() {
  const img=assets.pritsche
  if(!img.naturalWidth) return
  cached('flatbed',-120,-185,240,246,()=>{
    alignVehicle(classicFlatbed,236/1448,.7)
    poly([431,241,1000,3,1401,228,861,559],'#92502a',ink,12)
    poly([431,241,1000,3,1000,154,440,393],'#ba7128',ink,9)
    poly([1000,3,1401,228,1401,380,1000,154],'#d5882c',ink,9)
    for(let i=0;i<3;i++) {
      const v=i*49+16
      line([528,225+v,1000,v,1388,223+v],'#ffce6b',7)
    }
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(185,0)
    ctx.lineTo(483,231)
    ctx.bezierCurveTo(571,226,754,322,773,399)
    ctx.lineTo(784,495)
    ctx.lineTo(851,535)
    ctx.lineTo(1448,237)
    ctx.lineTo(1448,1086)
    ctx.lineTo(0,1086)
    ctx.closePath()
    ctx.clip()
    ctx.drawImage(img,0,0,1448,1086)
  },2)
}

// Carriers for finished vehicles and oversized machinery.
function deliveryTruck(x,y,period) {
  shade(x-.9,y-1.5,1.7,3.8)
  at(x,y,0,()=>{
    if(period<1980) flatbed()
    else modernTruck(true,period)
  })
}

// Supplier lorries use the fleet's medium drop-side model, facing the receiving road.
function supplierMotor(year) {return {year,size:1}}
function supplierTruck(x,y,vintage) {
  shade(x-.9,y-1.9,1.8,3.8)
  freightTruck(x,y,290,vintage,{n:0},supplierMotor(vintage))
}

// Unload by hoist. The suspended load arrives at the stockpile when its stock entry is booked.
function receiving(s,enqueue,depthAt) {
  if(roadVehicleAside(s,'receipt')) return
  const pose=receivingPosition(s)
  if(!pose) return
  const order=s.purchase
  const vintage=supplierYear(s,order)
  const {x,y,dock,left,east}=pose
  if(inDistrictView(x,y,200)) enqueue(depthAt(x,y),()=>{
    supplierTruck(x,y,vintage)
    if(order) hitBox('market',x,y,-1.2,192,166,'Wareneingang',deliveryCargo(order))
  })
  if(!order) return
  const progress=atWork(employee(s,8),'receive')?Math.min(1,Math.max(0,1-left/1.48)):0

  // Lift vertically until the load clears the near side and cab.
  const travel=Math.max(0,(progress-.32)/.68)
  const f=travel*travel*(3-2*travel)
  const lift=Math.sin(progress*Math.PI)

  // After a move the hoist hands off beside the lorry. The receiver carries the load to the new bays.
  const model=supplierMotor(vintage)
  const platform=shippingDeck(model)
  const {frame,deck,scale,rail}=platform
  const bedY=y+((deck[2]+deck[4])/2-frame.center)*scale/dx
  const area=stockArea(s)
  const [targetX,targetY]=dock?[x+1.2,y-1.9]:area.drop?[x+(east?-1:1),y+.5]:stockPallet(area,0)
  const a=x+(targetX-x)*f
  const b=bedY+(targetY-bedY)*f
  const bedHeight=truckDeckHeight(model)-platform.sill/unit
  const z=bedHeight+(.1-bedHeight)*f+1.2*lift
  enqueue(depthAt(x,y)+.48,()=>{
    const [u,v]=iso(a,b,z)
    if(lift>.01) {
      const [cx,cy]=iso(x-.95,y-1.66,3.25)
      pipe([cx,cy+142,cx,cy,u,v-111],3)
      line([u,v-111,u,v-66,u-24,v-32,u,v-66,u+22,v-30],ink,2.1)
      dot(u,v-66,4,gold[1])
    }
    local(u,v,()=>{
      if(!f) {
        const transform=ctx.getTransform()
        ctx.translate(...iso(x-a,y-b,-z))
        ctx.scale(-1,1)
        alignTruckDeck(model,platform)
        clipBed(rail)
        ctx.setTransform(transform)
      }

      // Keep the same sampling as the truck when the load rises above its outline.
      ctx.imageSmoothingQuality='high'
      if(!order.qty&&order.parts) return partBundle(order.parts[0].type,order.parts[0].qty)
      const count=Math.min(4,Math.ceil(order.qty/24))
      const columns=count>2?2:1,rows=Math.ceil(count/columns)
      for(let i=0;i<count;i++) at((i%columns-(columns-1)/2)*.56,(Math.floor(i/columns)-(rows-1)/2)*.7,0,()=>{
        ctx.scale(.74,.74)
        materialLot(order.product)
      })
    })
  })
}

function leafDrift(t) {
  for(let i=0;i<29;i++) {
    const z=(t*.19+i*.384)%1
    const a=4*i+t*3
    const x=(i%2?1:-1)*(500+(i*137)%291)
    const y=(i*67)%510-198+z*189
    local(x+Math.sin(z*12+i)*19+z*34,y,()=>{
      ctx.rotate(a)
      oval(0,0,3,1+Math.abs(Math.cos(a))*1.6,i%2?'#e77b0e':'#ffce17','#91512f',.7)
    })
  }
}

function brightWindows(back=0) {
  for(let i=Math.ceil(back/2);i<4;i++) {
    floor(.38,1.17+i*2.08,.015,()=>{
      ctx.transform(1,.17,0,1,0,0)
      for(let j=0;j<4;j++) for(let k=0;k<4;k++) {
        rect(j*34,k*16,30,14,'#fff78a53',null)
      }
    })
  }
}

// A welded frame is an open ring. The same metalwork appears at the machine and on the cart.
function partBundle(type,qty) {
  const count=Math.min(4,Math.ceil(qty/3))
  if(type==='stamp'||type==='join') {
    for(let i=0;i<count;i++) local(0,-i*3.8,()=>{
      const frame=[-18,-2,-3,-10.65,18,1.48,3,10.14,-18,-2]
      line(frame,ink,6)
      line(frame,type==='stamp'?'#77afb7':'#6d8793',4)
      if(type==='stamp') poly(frame,'#b7d5d9','#384e5d',1)
      local(0,-1.25,()=>line(frame,'#e1f3eb',1.65))
      for(const x of [-10,-6,9,13]) dot(x,x<0?-.577*x-13.6:.577*x-10.6,1.15,'#f3c77a',null)
    })
    return
  }
  if(type==='coat') {
    for(let i=0;i<count;i++) local(i%2*14-7,Math.floor(i/2)*6-5,()=>{
      rect(-6,-16,12,16,gradient(-6,0,6,0,...lacquer),ink,1.2,2)
      oval(0,-16,6,3,ink,'#ffd250',1.5)
      local(0,-7,()=>rosette(4))
    })
    return
  }
  if(type==='turn'||type==='mould') {
    for(let i=0;i<count;i++) local(0,-i*4,()=>{
      if(type==='mould') {
        const path='M-14 3L-9 -5Q-4 -9 0 -7L12 0Q15 2 11 7'
        coachwork(path,null,ink,6)
        coachwork(path,null,red[1],3.7)
        line([-8,-6,-3,-7,8,-1],red[0],1.3)
      } else {
        oval(0,0,14,7,steel[2],ink,1.3)
        oval(0,-4,14,7,steel[0],ink,1.3)
        for(let j=0;j<6;j++) floor(0,0,.1,()=>{
          ctx.rotate(j*Math.PI/3)
          line([3,0,9,3],steel[2],2.65)
        })
        limb([0,-4,0,-13],steel[1],3.5)
      }
    })
    return
  }
  if(type==='sensor'||type==='optics') return sensorHead(type==='sensor')
  if(type==='wing') return wingPair(false)
  if(type==='auto') return bareChassis()
  if(type==='hull') return bareHull(brick)
  if(type==='weld') return truss(false)
  if(type==='wire') return windingMotor(false)
  if(type==='saw') return industryProduct(9,0)
  if(type==='plane') return flatStock(wood,2,darkSteel[2],true)
  if(type==='loom') return fabricStock([enamelIvory,steel,enamelIvory],'seam')
  if(type==='dye') return industryProduct(16,0)
  if(type==='sew') return flatStock(denim,3,gold[1],true)
  if(type==='mill') return casting(false,true)
  if(type==='print') return printedPart()
  if(type==='recover') return granules(enamelMint,green)
  if(type==='circuit') return chips(false)
  goods(type==='steel'?15:componentSource[type],0,0,0)
}

// Source rectangle, wheel level, deck centre, grip, both slopes and optional wheel centres.
const cartWidths=[60,60,65,78,101,58,46,48]
const cartFrames=[
  [[26,10,453,417,333,252,235,100,48,.41,.62],[526,10,470,419,337,822,317,584,57,.39,.76],
   [13,374,466,417,715,316,693,86,413,.40,.66],[503,444,500,331,647,650,531,811,561,.465,.51,[558,625,779,719]],
   [6,793,501,335,980,125,858,348,939,.57,.59,[252,1022,356,1087]],[528,752,474,388,1040,750,916,0,0,.49,.47],
   [21,1171,445,345,1398,243,1277,0,0,.57,.54],[504,1164,495,350,1396,750,1272,0,0,.55,.51]],
  [[50,57,407,329,272,230,175,369,90,.60,.54],[534,42,419,329,228,641,169,891,84,.67,.61],
   [36,412,403,344,594,128,530,362,451,.70,.56],[536,390,445,380,621,818,573,690,508,.63,.41,[599,626,770,717]],
   [28,762,451,364,1010,350,987,123,849,.67,.51,[63,943,142,979]],[526,772,439,346,1007,753,909,0,0,.65,.46],
   [28,1130,433,361,1377,235,1236,0,0,.69,.45],[515,1118,458,376,1378,754,1242,0,0,.69,.55]]
]

// The motor carts were painted with converging wheel tracks below the straight bed.
// Level the two wheels around their midpoint once, blending into the unchanged deck above them.
function cartChassis(image,x,y,w,h,along,[a,b,c,d]) {
  const span=c-a,track=(d-b)/span,centre=(a+c)/2
  cached('cart-chassis-'+x+'-'+y,x,y,w+w%2,h+h%2+16,()=>{
    // One column per cache pixel. Only stretch the body above the tyres, leaving each hub round.
    for(let u=x;u<x+w;u+=2) {
      const offset=u+1-centre
      const shift=(along-track)*offset*Math.max(0,Math.min(1,2-Math.abs(offset)*2/span))
      const top=y+2*Math.round((b+(u+1-a)*track-y-64)/2)
      const width=Math.min(2,x+w-u)
      if(!shift||top+48>=y+h) {
        atlasSprite(image,[u,y,width,h],u,y,width,h)
        continue
      }
      atlasSprite(image,[u,y,width,top-y],u,y,width,top-y)
      atlasSprite(image,[u,top,width,48],u,top,width,48+shift)
      atlasSprite(image,[u,top+48,width,y+h-top-48],u,top+48+shift,width,y+h-top-48)
    }
  },.5)
}

function cartPainting(stage,face,away,operator,loaded) {
  const i=stage.art
  const [x,y,w,h,ground,u,v,gx,gy,along,cross,hubs]=cartFrames[+away][i]
  const image=assets[away?'transportwagen-hinten':'transportwagen-vorne']
  const scale=cartWidths[i]/w,flip=away?-1:1,mid=x+w/2
  const {height,skew}=vehicleProjection(along,cross)
  const point=(a,b)=>[face*flip*(a-mid)*scale,((b-ground)*height+skew*(a-mid))*scale]
  const seated=i>=3
  const passenger=()=>{
    if(!operator||stage.count>1) return
    const [a,b]=point(gx,gy)
    if(seated) return local(a,b+36,()=>operator(true))
    const offset=Math.abs(a)+18
    const feet=-flip*offset*dy/dx
    local(-face*offset,feet,()=>operator(false,[a+face*offset,b-feet]))
  }
  if(!away&&!seated) passenger()
  local(0,0,()=>{
    ctx.transform(face*flip*scale,skew*scale,0,height*scale,0,0)
    ctx.translate(-mid,-ground)

    // Interlocking silhouettes share a few scan lines between rows.
    if(!away&&[0,2,3,5].includes(i)) {
      ctx.beginPath()
      const [split,bound]=i===0?[178,368]:i===2?[190,438]:i===3?[719,730]:[693,797]
      const upper=i===0||i===3
      ctx.rect(x,y,split-x,upper?bound-y:h)
      ctx.rect(split,upper?y:bound,w-(split-x),h)
      ctx.clip()
    }
    if(!image.naturalWidth) return
    if(hubs) cartChassis(image,x,y,w,h,along,hubs)
    else atlasSprite(image,[x,y,w,h],x,y,w,h)
  })

  // The forks carry the same wooden pallet as the receiving dock. Handovers start at its top face.
  const deck=point(u,v)
  if(loaded&&(i===1||i===2)) {
    const size=.72
    local(0,0,()=>{
      // The motor housing is in front of the pallet in the rear view.
      if(away&&i===2) {
        ctx.beginPath()
        ctx.moveTo(...point(x-w,y))
        ctx.lineTo(...point(300,483))
        ctx.bezierCurveTo(...point(236,509),...point(210,515),...point(210,575))
        ctx.lineTo(...point(210,y+h))
        ctx.lineTo(...point(x-w,y+h))
        ctx.clip()
      }
      ctx.translate(...deck)
      ctx.scale(face*flip*size,size)
      receivingPalletAtCentre()
    })
    deck[1]-=.13*unit*size
  }
  if(away||seated) passenger()
  return deck
}

// The lab and the newspaper show the researched model even after a later upgrade.
function paintCartSample(stage,width) {
  const scale=width/cartWidths[stage.art]
  ctx.scale(scale,scale)
  cartPainting(stage,1,false)
}

function partsCart(s,a,b,x,y,away,w,handoff) {
  const stage=cartStage(s)
  let deck
  at(x,y,0,()=>{
    oval(0,0,cartWidths[stage.art]*.38,9,'#15243442',null)
    const driver=(seated,grip)=>crewSprite(s,w,0,0,a.face,seated?'drive':handoff?'pack':'push',
      {grip:handoff?null:grip,stride:a.distance*5.4,reach:Math.sin((handoff||0)*Math.PI*2)**2,back:away})
    const [u,v]=cartPainting(stage,a.face,away,w&&driver,b||a.load)
    deck=[u/(2*dx),-u/(2*dx),-v/unit]
    if(b) local(u,v,()=>{
      if(!b.transit) ctx.scale(.77,.77)
      if(b.transit) {
        for(let i=0;i<b.transit;i++) blankPair(b.product,0,0,i*.075,13)
      } else if(b.type===null) industryProduct(b.product,0)
      else if(b.type==='blank') materialLot(b.product)
      else partBundle(b.type,b.worker==null?b.carrying:partCargo(s,b.worker))
    })
  })
  return deck
}
