'use strict'

// The lab and every production line draw the same miniature at different scales.
function goods(id,x,y,z,t=0) {
  if(id>=classicCount) return at(x,y,z,()=>industryProduct(id,t))
  if(id===0||id===2) {
    tin(x,y,z,true)
    if(id===2) at(x,y,z,()=>{
      oval(0,-8,8,4,'#236575','#ffd946',1.8)
      dot(0,-8,2,'#fee831',null)
    })
    return
  }
  if(id===1) {
    block(x-.24,y-.14,z,.48,.28,.21,red)
    block(x-.25,y-.15,z+.21,.5,.3,.04,darkSteel)
    at(x,y,z+.23,()=>line([-4,-1,-4,-5,4,-5,4,0],ink,2.4))
    return
  }
  at(x,y,z,()=>{
    if(id===3) {
      oval(6,-15,6,9,null,ink,3)
      rect(-6,-23,13,23,'#2ba89e',ink,2,4)
      rect(-5,-28,11,7,'#ebc75b',ink,1.4,2)
      line([-3,-20,-3,-5],'#f4fcdd',1.7)
    } else if(id===4) {
      oval(0,-2,10,5,'#4d9882')
      rect(-2,-18,5,16,'#348c79')
      dot(0,-21,12,'#b3d4c4',ink,1.8)
      local(0,-21,()=>{
        ctx.rotate(t*8)
        for(let i=0;i<3;i++) {
          oval(0,5,3.8,5.5,'#347c72')
          ctx.rotate(2*Math.PI/3)
        }
        dot(0,0,3,'#f8c13e')
      })
    } else {
      rect(-12,-19,25,18,id===5?'#b66f40':'#376677',ink,1.8,3)
      rect(-9,-16,13,9,ink,null)
      rect(-7,-14,9,4,id===8?'#efae31':'#61d6a0',null)
      for(let j=0;j<2;j++) dot(8,-13+j*6,2,'#fef5b5',ink,1)
      if(id===7) line([7,-18,13,-30],ink,2)
    }
  })
}

// The trolley unloads onto the first bench. The two tables share the visible stock.
function benchStock(s,i) {
  return Math.ceil((Math.min(stages.pack.base,s.waiting)-i)/2)
}

// A pair of bare stampings becomes a finished item on the last third of a packing stroke.
function packingBench(s,i) {
  const x=0
  const waiting=benchStock(s,i)
  const ready=Math.ceil((s.packed-(s.atLift||0)-(s.toLift||0)-i)/2)
  const stroke=waiting&&i===0?Math.max(0,1-motionSeconds(1-s.packing)/.35):0
  const large=s.product>=classicCount
  for(let n=0;n<Math.min(8,waiting);n++) {
    const z=.9+.118*(Math.min(8,waiting)-1-n)
    if(!n&&stroke) {
      goods(s.product,x+.4+.6*stroke,5.62,.92+.21*Math.sin(stroke*Math.PI),motionTime(s))
    } else if(large) {
      componentTray(s.product,x+.34,5.6,z)
    } else {
      for(const h of [0,.061]) tin(x+.35,5.56,z+h,false,10)
    }
  }
  if(large&&ready>0) {
    // One finished article on display, the rest in the labelled shipping carton.
    if(ready>1) {
      crate(x+1.4,5.05,.86,.54)
      at(x+1.66,5.32,1.35,()=>{
        rect(-10,-7,20,13,'#fff8d5',ink,1,2)
        ctx.textAlign='center'
        ctx.font='bold 10px sans-serif'
        ctx.fillStyle=ink
        ctx.fillText(ready-1,0,3)
      })
    }
    goods(s.product,x+1.1,5.6,.91,motionTime(s))
  } else {
    for(let j=0;j<Math.min(ready,s.product<3?8:4);j++) {
      const z=.9+Math.floor(j/2)*(s.product<3?.2:.48)
      goods(s.product,x+.94+(j%2)*.53,5.56,z,motionTime(s))
    }
  }
  if(!large||ready<=1) at(x+1.57,5.23,.89,()=>{
    poly([-13,-4,9,-8,17,-2,-6,5],'#fff9dd',ink,1)
    line([-4,-3,6,-5],'#966745',1)
    line([-2,-1,9,-3],'#966745',1)
  })

}

function materialLot(id) {
  if(id>=classicCount) return industryLot(id)
  if(id>=3) {
    crate(-.37,-.37,0,.74)
    tile(-.19,-.2,.67,.4,.32,id===3?'#49bfc2':'#ffedbe')
    return
  }
  const material=gradient(-19,0,19,0,'#67727d','#e3edf2','#fffcee','#aebec1','#627989')
  rect(-19,-29,38,28,material)
  oval(0,-1,19,9,material)
  rect(-18,-29,36,28,material,null)
  for(let j=0;j<4;j++) {
    ctx.beginPath()
    ctx.ellipse(0,-5-j*6,18,8,0,0,Math.PI)
    paint(null,'#4f5c644e',1)
  }
  oval(0,-29,19,10,'#d7e5df')
  oval(0,-29,13,7,'#95aab0','#4a6972',1)
  oval(0,-29,7,4,'#2a4452')
  line([6,-19,6,6],id===2?'#b3372a':'#283446',3.3)
}

function stockPile(s,enqueue,depthAt) {
  const stored=availableBlanks(s,s.product)-(s.feeder?.qty||0)
  const size=Math.min(6,Math.ceil(stored/16))
  for(let i=0;i<size;i++) {
    const x=-1.85+Math.floor(i/3)*.95,y=8.9-i%3*.96
    shade(x,y,.82,.83)
    enqueue(depthAt(x+.4,y+.4),()=>{
      block(x,y,0,.82,.83,.09,wood)
      at(x+.41,y+.41,.1,()=>materialLot(s.product))
    })
  }
}

// Separate the original cab and side panel from the load, in the coordinates of the truck.
function flatbed() {
  const img=assets.pritsche
  if(!img.naturalWidth) return
  cached('flatbed',-120,-137,240,184,()=>{
    ctx.translate(-118,-177*.76)
    ctx.scale(236/1448,236/1448)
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

// Unload by hoist. The suspended load arrives at the stockpile when its stock entry is booked.
function receiving(s,enqueue,depthAt) {
  const order=s.purchase
  const left=order?motionSeconds(order.arrives-s.time):0
  const since=motionSeconds(s.time-s.lastReceipt)
  if(!order&&since>4) return
  const travel=order?Math.max(0,left-1.6):Math.max(0,since-.88)
  if(travel>3.9) return
  const dock=order?order.dock:s.unloadAt
  const [x,bayY]=receivingBay(dock)
  const y=bayY+travel*3.2
  enqueue(depthAt(x,y),()=>{
    shade(x-.9,y-1.5,1.7,3.8)
    at(x,y,0,()=>{
      if(year(s)<1980) flatbed()
      else modernTruck(true,year(s))
    })
    if(order) hitBox('market',x,y,-1.2,192,166,'Wareneingang',order.qty+' × '+products[order.product].material)
  })
  if(!order) return
  const progress=atWork(employee(s,8),'receive')?Math.min(1,Math.max(0,1-left/1.48)):0
  const f=progress*progress*(3-2*progress)
  const lift=Math.sin(progress*Math.PI)
  const a=x+.03+((dock?x+1.2:-1.44)-x-.03)*f
  const b=y-.94+((dock?y-1.9:9.31)-y+.94)*f
  const z=1.13-1.03*f+.97*lift
  enqueue(depthAt(x,y)+.48,()=>{
    const [u,v]=iso(a,b,z)
    if(lift>.01) {
      const [cx,cy]=iso(x-.95,y-1.66,3.25)
      pipe([cx,cy+142,cx,cy,u,v-111],3)
      line([u,v-111,u,v-66,u-24,v-32,u,v-66,u+22,v-30],ink,2.1)
      dot(u,v-66,4,gold[1])
    }
    local(u,v,()=>{
      for(const diff of [-16,14]) local(diff,diff<0?-5:6,()=>{
        ctx.scale(.88,.88)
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

function brightWindows() {
  for(let i=0;i<4;i++) {
    floor(.38,1.17+i*2.08,.015,()=>{
      ctx.transform(1,.17,0,1,0,0)
      for(let j=0;j<4;j++) for(let k=0;k<4;k++) {
        rect(j*34,k*16,30,14,'#fff78a53',null)
      }
    })
  }
}
