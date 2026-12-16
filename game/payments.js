'use strict'

// Receipts belong to the displayed game only. Loading a save never replays the ledger.
const paymentCanvas=document.getElementById('payments')
const reducedPayments=matchMedia('(prefers-reduced-motion: reduce)')
const receipts=new WeakMap()
onPayment=(s,amount,reason,point,type)=>{
  const cents=Math.round(amount*100)
  if(!cents||s.trial||document.hidden||!focused) return
  if(cents>0&&type==='sale') cashSound(s,reason.startsWith('Weihnachts-Eilauftrag · '))
  const [u,v]=iso(...point)
  if(!receipts.has(s)) receipts.set(s,[])
  const list=receipts.get(s)

  // Combine a building stroke or several simultaneous bills at one desk. Never net income against costs.
  const same=list.findLast(b=>b.start===null&&b.u===u&&b.v===v&&Math.sign(cents)===Math.sign(b.cents))
  if(same) combineReceipts(same,{reason,cents,count:1})
  else list.push({u,v,cents,reason,count:1,start:null})
}

function combineReceipts(group,b) {
  group.cents+=b.cents
  group.count+=b.count
  if(group.reason!==b.reason) group.reason=group.count+(b.cents>0?' Eingänge':' Ausgaben')
}

// Draw a foreshortened face, milled edge and passing highlight at sixteen angles per revolution.
function spinningMark(x,y,turn,scale) {
  const phase=Math.floor(turn*16)%16
  local(x,y,()=>{
    ctx.scale(scale,scale)
    cached('mark-'+phase,-13,-13,26,26,()=>{
      const angle=phase*Math.PI/8
      const wide=Math.abs(Math.cos(angle))
      const rim=3*Math.sin(angle)
      const r=1+7.7*wide
      oval(rim,1,r,9.2,'#b55a10',ink,1.7)
      for(let i=-6;i<=6;i+=3) {
        const a=Math.sign(rim)*r*Math.sqrt(1-i*i/81)
        line([a,i,a+rim,i+1],'#ffb32a',1)
      }
      oval(0,0,r,9.3,gradient(-5,-8,3,9,'#fffed1','#ffdb39','#f89e09'),ink,1.6)
      if(wide<.27) return
      ctx.scale(wide,1)
      dot(0,0,6.6,'#ffb219','#b26116',1)
      line([-4,3,-4,-3,0,1,4,-3,4,3],'#a85b10',1.8)
      line([-4,2,-4,-4,0,0,4,-4,4,2],'#fffab3',1.5)
      line([-6,-5,-3,-7,0,-7.7],'#fffde1',1.9)
    },3)
  })
}

function moneyStar(x,y,r) {
  if(r<.5) return
  local(x,y,()=>{
    poly([0,-r,1.5,-1.7,r*.78,0,1.5,1.7,0,r,-1.5,1.7,-r*.78,0,-1.5,-1.7],'#ffffe4','#fdbc2c',1)
  })
}

function coinShower(t,income,count,span) {
  for(let i=0;i<count;i++) {
    const f=(t-i*.027)*1.6
    if(f<0||f>1) continue
    const side=i%2===0?-1:1
    const width=span+18+13*(i%3)
    const height=57+(i*29%46)
    const fly=4*f*(1-f)

    // Earnings rain into a stack. Expenses spin away from the payment point and fall out of sight.
    const x=side*width*(income?Math.sin(Math.PI*f)**.8:1-(1-f)**2)
    const y=-height*fly+(income?-i*3*f:25*f*f)
    const k=Math.min(1,f*9,(1-f)*(income?18:4))
    const turn=i*.3+f*(1.3+.23*(i%3))
    local(x,y,()=>{
      ctx.rotate(side*(f-.5)*.8)
      spinningMark(0,0,turn,k*(i%2?1.06:1.17))
    })
    moneyStar(x+side*7,y-7,7*Math.max(0,Math.sin(f*12+i))**9*k)
    if(income&&f>.92) moneyStar(x,y,8)
  }
  if(income) for(let i=0;i<count;i++) {
    const landing=t-.59-i*.027
    if(landing<0) continue
    const y=-3.6*i-3*Math.max(0,1-landing*8)*Math.abs(Math.sin(landing*24))
    oval(0,y,10,4,'#e88d08',ink,1.4)
    oval(0,y-2,10,3.8,'#ffdb25','#884d15',1.2)
    line([-6,y-3,-3,y-4,2,y-4],'#fffbc1',1.6)
    moneyStar(6,y-6,9*Math.max(0,1-landing*9))
  }
}

function paymentLabel(b,t) {
  const income=b.cents>0
  const amount=Math.abs(b.cents)/100
  const value=(income?'+':'−')+tr(Number.isInteger(amount)?mark(amount):unitMark(amount))
  const small=amount<2
  const quiet=reducedPayments.matches
  const rise=quiet?1:1-(1-Math.min(1,t*4))**3
  const dy=quiet?-40:-12-29*rise-18*t
  const k=quiet?1:.66+.34*rise+.16*Math.sin(Math.min(1,t*4)*Math.PI)
  ctx.globalAlpha=Math.min(1,t*19+.1,(1-t)*5)
  ctx.textAlign='center'
  ctx.font='900 '+(small?16:22)+'px "Trebuchet MS",sans-serif'
  const half=ctx.measureText(value).width/2
  if(!quiet) coinShower(t,income,small||reducedDetail()?1:amount>=50?6:amount>=10?4:2,half*(income?1:1.6))
  else spinningMark(-half-15,dy-7,0,1)

  // A dark keyline keeps the signed number legible on brick, snow and night shifts.
  local(0,dy,()=>{
    ctx.scale(k,k)
    ctx.lineWidth=5.5
    ctx.strokeStyle='#11233b'
    ctx.strokeText(value,0,0)
    ctx.fillStyle=gradient(0,-16,0,2,...(income?['#ecffca','#78ffb1','#24dd9e']:['#ffe9b2','#ff9671','#ff6456']))
    ctx.fillText(value,0,0)
    if(small) return
    const name=tr(b.reason.split(' · ')[0])
    ctx.font='bold 12px "Trebuchet MS",sans-serif'
    const w=Math.min(148,Math.ceil(ctx.measureText(name).width)+14)
    rect(-w/2,4,w,17,'#11233bf5',null,0,5)
    ctx.fillStyle='#fff4d2'
    ctx.fillText(name,0,17,w-10)
  })
}

// Project again on every frame so the coins stay with their building as the map scrolls.
function paymentPositions(list,c) {
  const top=world.getBoundingClientRect().top
  const covers=[...document.querySelectorAll('.window:not(.stowed),#tools,#catalogue:not([hidden])')].map(el=>el.getBoundingClientRect())
  const alerts=[...document.querySelectorAll('#notifications:not([hidden])')].map(el=>el.getBoundingClientRect())
  const obstacles=covers.concat(alerts)

  // The animation canvas sits above the factory. Reserve the actual hit box of the sign being read.
  const hover=hoveredHit()
  const sign=hover&&hits.find(h=>h.marker&&h.id===hover.id)
  if(sign) obstacles.push(new DOMRect(c.x+sign.u*c.scale,top+c.y+sign.v*c.scale,sign.w*c.scale,sign.h*c.scale))

  const range=c.scale<.65?118:0
  const used=[]
  for(const b of list) {
    let x=c.x+b.u*c.scale,y=c.y+b.v*c.scale

    // A site behind a window or outside the view sends its receipt to the balance at the top right.
    const covered=covers.some(r=>x>=r.left&&x<=r.right&&y+top>=r.top&&y+top<=r.bottom)
    if(covered||x<0||x>c.width||y<0||y>c.height) {
      x=c.width-107
      y=105
    }

    // Keep the whole rising label below a notice, even at the off-screen fallback under the balance.
    x=Math.max(90,Math.min(c.width-90,x))
    for(const r of alerts) if(x>r.left-90&&x<r.right+90) y=Math.max(y,r.bottom-top+130)
    y=Math.max(100,Math.min(c.height-12,y))
    const clear=(u,v)=>!obstacles.some(r=>u>r.left-90&&u<r.right+90&&v+top>r.top-30&&v+top<r.bottom+130)
    if(!clear(x,y)) {
      const edges=obstacles.flatMap(r=>[r.left-107,r.right+107])
      x=edges.filter(u=>u>=90&&u<=c.width-90&&clear(u,y)).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0]??x
    }
    const same=used.find(p=>p.start===b.start&&Math.sign(p.cents)===Math.sign(b.cents)&&
      Math.abs(p.anchorX-x)<=range&&Math.abs(p.anchorY-y)<=range*.65)
    if(same) {
      combineReceipts(same,b)
      same.duration=Math.max(same.duration,b.duration)
      continue
    }

    // At high speed, keep new payments near the source instead of growing a column off screen.
    const vacant=(u,v)=>u>70&&u<c.width-70&&v>72&&v<c.height-8&&clear(u,v)&&
      !used.some(p=>Math.abs(p.x-u)<140&&Math.abs(p.y-v)<55)
    const [offsetX,offsetY]=[[0,0],[0,56],[0,-56],[0,112],[0,-112],[-144,0],[144,0]]
      .find(([a,d])=>vacant(x+a,y+d))||[0,0]
    used.push({...b,x:x+offsetX,y:y+offsetY,anchorX:x,anchorY:y})
  }
  return used
}

// Use display time for feedback, including purchases during pause and high-speed simulation.
function drawPayments(s,now) {
  const list=receipts.get(s)
  if(list) for(let i=list.length-1;i>=0;i--) {
    const b=list[i]
    b.start??=now
    b.duration??=Math.abs(b.cents)<200?850:1560
    if(now-b.start>=b.duration) list.splice(i,1)
  }
  if(!list?.length) {
    if(!paymentCanvas.hidden) paymentCanvas.hidden=true
    return
  }
  const c=camera,previous=ctx
  if(paymentCanvas.width!==world.width||paymentCanvas.height!==world.height) {
    paymentCanvas.width=world.width
    paymentCanvas.height=world.height
  }
  if(paymentCanvas.hidden) paymentCanvas.hidden=false
  setup(paymentCanvas.getContext('2d'))
  const ratio=world.width/c.width
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.clearRect(0,0,c.width,c.height)
  for(const b of paymentPositions(list,c)) {
    const t=Math.max(0,(now-b.start)/b.duration)
    local(b.x,b.y,()=>paymentLabel(b,t))
  }
  setup(previous)
}
