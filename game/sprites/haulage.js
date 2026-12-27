'use strict'

// Local drawing dimensions use the road's 48 pixels per tile, before projection.
const tricycleBody={length:126,span:46,axles:[-37,52],radius:10,cab:7,roof:71,deck:24,scale:1}
const dispatchBodies=[
  {length:153,span:53,axles:[-48,55],radius:12,cab:22,roof:70,deck:31,scale:.98},
  {length:168,span:58,axles:[-53,59],radius:14,cab:25,roof:84,deck:33,scale:1.1},
  {length:182,span:64,axles:[-64,-29,64],radius:15,cab:27,roof:94,deck:36,scale:1.18}
]

// Both the crane and the illustration use the same height above the road.
function truckDeckHeight(model=foundingMotor) {
  const {deck,scale}=dispatchBodies[model.size]
  return deck*scale/unit
}

function lorryEnamel(year,shipping) {
  if(year===1950) return shipping?['#ffb266','#e8421b','#8c251e']:gold
  if(year===1990) return shipping?['#ffbd91','#c93123','#7f1316']:['#ffe68f','#ef841d','#a43811']
  const channels=vehicleTones[year]
  const tint=(base,mul)=>'rgb('+channels.map(c=>Math.round(base+c*mul)).join(',')+')'
  return [tint(144,111),tint(0,255),tint(0,124)]
}

// The deck is open above every bay. Longitudinal distances point towards the cab, across towards the near rail.
function haulageFrame(model,pose,shipping=false) {
  const trike=!shipping&&!model.size,heavy=model.size===2
  const body=trike?tricycleBody:dispatchBodies[model.size]
  const {length,span}=body

  // Keep the works tandem inside the existing 3.28 tile traffic reservation.
  const scale=shipping||trike?body.scale:.865
  const side=pose.turn===1,tail=pose.turn===-1
  const front=!pose.turn&&(pose.vx||pose.vy)>0
  const along=side?iso(-Math.SQRT1_2,Math.SQRT1_2):tail?iso(-Math.SQRT1_2,-Math.SQRT1_2):iso(front?1:-1,0)
  const across=side?iso(Math.SQRT1_2,Math.SQRT1_2):tail?iso(-Math.SQRT1_2,Math.SQRT1_2):iso(0,1)
  const [u,v]=along.map(a=>a*scale/unit),[p,q]=across.map(a=>a*scale/unit)
  const width=Math.ceil(length*Math.abs(u)+span*Math.abs(p))+10
  const bottom=Math.ceil((length*Math.abs(v)+span*Math.abs(q))/2)+2
  const top=Math.ceil(body.roof*scale+bottom+4)
  return {...body,model,trike,heavy,shipping,scale,u,v,p,q,front,side,tail,width,top,bottom}
}

function drawHaulage(frame,load,night=0) {
  const {model,trike,heavy,shipping,scale,axles,length,span,u,v,p,q,front,side,tail,width,top,bottom}=frame
  const {cab,radius,roof,deck:h}=frame
  const end=length/2,b=span/2
  const point=(x,y,z)=>[x*u+y*p,x*v+y*q-z*scale]
  const cases=shipping?truckCases(load):null
  const goods=shipping?cases.join('.'):(load.returning?'':load.material+'.'+load.qty)
  const key=['open',shipping,model.year,model.size,side?'side':tail?'tail':front?'front':'rear',goods].join(':')
  cached(key,-width/2,-top,width,top+bottom,paintBody,2)

  // Night lighting follows the same nose and tail anchors through both turns.
  if(night) {
    if(front||side) for(const y of trike?[0]:side?[b-7]:[7-b,b-7]) {
      vehicleLamp(...point(trike?end-14:end,y,trike?27:h-6),night,false)
    }
    if(!front) for(const y of side?[b-6]:[6-b,b-6]) vehicleLamp(...point(-end,y,h-8),night,true)
  }

  function paintBody() {
    const {year}=model,classic=year<1980,modern=year>=2020
    const [light,mid,dark]=lorryEnamel(year,shipping)
    const medium=shipping&&model.size===1
    const edge=trike?1.2:1.55
    const line3=(coords,color=ink,w=edge)=>line(coords.flatMap(c=>point(...c)),color,w)
    const surface=(coords,color,stroke=ink,w=edge)=>poly(coords.flatMap(c=>point(...c)),color,stroke,w)

    // Work in the vertical plane of the door or the radiator, keeping the wheel axes on the road.
    function panel(x,y,z,cross,draw) {
      if(cross?side:tail) return
      local(...point(x,y,z),()=>{
        ctx.transform(cross?p:u,cross?q:v,0,scale,0,0)
        draw()
      })
    }
    function lid(x,y,z,w,d,r,colors) {
      local(...point(x,y,z),()=>{
        ctx.transform(u,v,p,q,0,0)
        rect(0,0,w,d,gradient(0,0,w,d,...colors),ink,edge,r)
      })
    }

    // Clip the far set of tyres behind the body. Project the tread alone in the end-on view.
    function tyre(x,y) {
      const t=trike?6:9
      if(tail) {
        const [a,d]=point(x,y,0)
        const half=t*scale*.72
        rect(a-half,d-2*radius*scale,half*2,2*radius*scale,'#2c303a',ink,1,3)
        return
      }
      for(let j=t;j>=0;j-=1) panel(x,y-j,radius,false,()=>{
        dot(0,0,radius,j?j%2?'#3b3a42':'#28242e':gradient(0,-radius,0,radius,'#534f55','#1f2027','#302933'),ink,1)
        if(j) return
        dot(0,0,radius*.79,null,'#8e8580',1)
        dot(0,0,radius*.62,carChrome(),ink,1.2)
        dot(0,0,radius*.44,dark,ink,.9)
        for(let i=0;i<6;i++) {
          dot(0,radius*.34,.93,'#fff5cf',null)
          ctx.rotate(Math.PI/3)
        }
        dot(0,0,radius*.21,steel[0],ink,.85)
      })
    }
    function wheels(near) {
      if(tail) {
        for(const y of [6-b,b-6]) tyre(axles[0],y)
        return
      }
      for(const x of axles) {
        const frontWheel=trike&&x>0
        if(frontWheel&&near!==(front||side)) continue
        const y=frontWheel?3:near?b-1:10-b
        tyre(x,y)
        if(!near) continue
        const a=x-radius-3,d=x+radius+3
        const wing=[[a,y+1,radius],[a+5,y+1,2*radius],[d-5,y+1,2*radius],[d,y+1,radius]]
        line3(wing,ink,4)
        line3(wing,x>0?light:steel[1],1.9)
        if(frontWheel) {
          line3([[x-3,0,35],[x,y+1,10]],ink,5)
          line3([[x-3,0,35],[x,y+1,10]],steel[0],2.2)
          surface([[a+4,-5,20],[d-4,-5,20],[d-4,5,20],[a+4,5,20]],mid)
        }
      }
    }

    function chassis() {
      const nose=trike?end-23:end
      panel(0,b-5,h,false,()=>{
        rect(-end,0,nose+end,13,gradient(0,0,0,13,...darkSteel),ink,1.6,2)
        if(!trike) {
          const a=heavy?-9:-24
          rect(a,3,37,18,gradient(0,3,0,21,...steel),ink,1.5,4)
          for(const j of [7,29]) rect(a+j,3,3,21,darkSteel[2],ink,1)
          rect(a,23,41,3,steel[0],ink,1)
        }
      })
      panel(-end,0,h,true,()=>{
        if(front) return
        rect(-b,0,span,13,darkSteel[2],ink,1,2)
        for(const y of [-b+6,b-6]) rect(y-4,4,8,5,'#ff4532',ink,1,1)
        rect(-9,4,18,5,'#ffedab',ink,1)
      })
    }

    function bed() {
      const a=2-end,d=cab-4,w=d-a,r=trike?11:heavy?19:14
      const plank=classic?wood:[light,mid,dark]
      const rail=(x,y,cross,len)=>panel(x,y,h,cross,()=>{
        rect(0,-r,len,r+2,gradient(0,-r,0,2,...plank),ink,edge,1)
        for(let i=1;i<3;i++) {
          line([1,-r*i/3,len-1,-r*i/3],classic?'#844414':dark,1.1)
          line([1,1-r*i/3,len-1,1-r*i/3],'#fff4c288',.8)
        }
        rect(0,-r-1,len,2.4,steel[0],ink,.85)
        const n=Math.ceil(len/32)
        for(let i=0;i<=n;i++) {
          const x=2+(len-4)*i/n
          rect(x-1.6,-r,3.2,r+2,steel[1],ink,.85)
          dot(x,-r+2,.85,ink,null)
          rect(x-2,-1,4,3,darkSteel[0],ink,.8,1)
        }
      })
      lid(a,-b,h,w,span,1,classic?['#825236','#e3ad64','#bd7839']:['#435460','#adbdc2','#708798'])
      for(let j=7;j<w;j+=8) line3([[a+j,-b,h],[a+j,b,h]],'#37272d76',1)
      rail(a,-b,false,w)
      if(front) rail(a,-b,true,span)
      else rail(d,-b,true,span)
      if(shipping) {
        // Nine printed cases represent the real mixture on board, in rows across the open bed.
        const cell=(w-6)/3,row=(span-5)/3
        const blocks=cases.map((id,i)=>({id,x:a+3+i%3*cell,y:2-b+Math.floor(i/3)*row}))
        blocks.sort((a,b)=>(a.x-b.x)*v+(a.y-b.y)*q)
        for(const {id,x,y} of blocks) {
          const [paper,base,shade]=truckInk(id),z=h+22
          const j=x+cell-1,k=y+row-1,f=front?j:x
          surface([[x,k,h],[j,k,h],[j,k,z],[x,k,z]],base)
          surface([[f,y,h],[f,k,h],[f,k,z],[f,y,z]],shade)
          surface([[x,y,z],[j,y,z],[j,k,z],[x,k,z]],paper)
          for(const band of [x+4,j-4]) line3([[band,y,z],[band,k,z],[band,k,h]],'#fff1b1',1.8)
          local(...point((j+x)/2,(y+k)/2,z+1),()=>{
            if(id===2) rosette(4)
            else rect(-5,-3,10,6,'#fff9e0',ink,.8,1)
          })
        }
      } else if(!load.returning&&load.qty) {
        const lots=trike?1:3,fill=lots*load.qty/tripLimit(load)
        for(let i=0;i<Math.ceil(fill);i++) {
          const f=(i+.5)/lots
          local(...point(a+w*(front?f:1-f),0,h+4),()=>{
            const k=.62+.37*Math.min(1,fill-i)
            ctx.scale(k,k)
            oval(0,0,22,10,'#24183155',null)
            materialLot(load.material)
          })
        }
      }
      if(!front) rail(a,-b,true,span)
      rail(a,b,false,w)
    }

    // The three-wheeler has a narrow cab. A sleeper cab and paired stacks mark the tandem.
    function cabinBody() {
      const w=trike?16:b-2,base=trike?18:heavy?21:17
      const nose=trike?end-14:end-2,hood=trike?0:classic?(medium?12:19):!heavy&&!medium?7:0
      const waist=roof-(trike?27:heavy||medium?33:28),slope=trike?(modern?14:10):modern?10:classic?6:3
      const sill=nose-hood,crown=sill-slope
      const bright=gradient(-10,-94,32,-21,light,mid,dark)
      const glass=gradient(0,-roof,0,-waist,'#172a43','#3c6783','#97d4db','#24435c')

      // Behind the cab the centre of the bed stays accessible to the overhead crane.
      if(heavy&&!modern) for(const y of [w-3,3-w]) {
        const path=[[cab-1,y,h],[cab-1,y,roof+6],[cab-5,y,roof+10]]
        line3(path,ink,6)
        line3(path,steel[1],3.7)
        line3(path,'#f1ffff',1.3)
      }
      if(!front&&!side) panel(cab,0,0,true,()=>{
        rect(-w,-roof+2,w*2,roof-base,gradient(-w,0,w,0,dark,mid,light,mid),ink,edge,5)
        rect(-w+4,-roof+8,2*w-8,roof-waist-12,glass,ink,1.8,3)
        for(let i=8-w;i<w-7;i+=8) line([i,6-waist,i,1-h],dark,1.3)
        line([5-w,3-waist,w-5,3-waist],light,1.1)
      })
      panel(0,w,0,false,()=>{
        const enamel=gradient(cab,-roof,sill,-base,light,mid,mid,dark)
        coachwork(`M${cab} ${-base}V${8-roof}q0 -8 8 -8H${crown-5}q5 0 6 6L${sill} ${-waist}V${-base}Z`,enamel)
        const left=cab+(heavy?12:4),breadth=sill-left
        rect(left-1,2-waist,breadth-1,waist-base-2,gradient(0,-waist,0,-base,mid,dark),dark,.9,2)
        poly([left,6-roof,crown-3,6-roof,sill-3,-waist-2,left,-waist-2],glass,ink,2)
        line([left+3,8-roof,crown-4,8-roof,sill-5,-waist-4],'#d2f3fa',1.1)
        line([left+10,9-roof,left+4,-waist-5],'#e1ffff99',3.3)
        if(breadth>23) line([left+16,9-roof,left+10,-waist-5],'#ffffff87',1.6)
        if(!modern) line([sill-10,7-roof,sill-8,-waist-2],ink,1.5)
        line([left,2-waist,sill-1,2-waist],light,2.4)
        rect(left+2,6-waist,8,2.7,steel[0],ink,.85,1.1)
        if(heavy) for(let j=0;j<5;j++) line([cab+3,9-roof+j*3,cab+9,9-roof+j*3],dark,1.8)
        if(heavy||medium) {
          line([cab+1,12-waist,sill-1,12-waist],heavy?'#291d20':'#f5eedb',3)
          line([cab+1,15-waist,sill-1,15-waist],light,.95)
        }
        if(hood) {
          rect(sill-1,-waist+1,hood+1,waist-base-1,enamel,ink,1.5,4)
          for(let j=3;j<hood-2;j+=3) line([sill+j,6-waist,sill+j,12-waist],dark,1.25)
        }
        if(!trike) for(let i=0;i<2;i++) rect(cab+2,-base-4+i*5,14,3,steel[1],ink,1,1)
      })
      if(front) {
        const pane=(b1,b2,z,t)=>[[sill,b1,z],[sill,b2,z],[crown,b2,t],[crown,b1,t]]
        surface(pane(-w,w,waist,roof),bright)
        surface(pane(3-w,w-3,waist+3,roof-4),gradient(20,-69,76,2,'#203346','#b6ecf5','#2a4158'),ink,2)
        line3([[sill,3-w,waist+6],[sill,w-3,waist+6]],'#13171e73',4)
        for(let j=0;j<2;j++) {
          const y=w*(.65-.25*j)
          line3([[sill,y,waist+5],[crown,y-7,roof-7]],'#dfffffb3',j?1.6:4)
        }
        if(year<1970) line3([[sill,0,waist],[crown,0,roof]],mid,3.8)
        line3([[sill,w-6,waist+4],[sill,2-w,waist+4]],ink,1)
        line3([[sill,3-w,waist+3],[sill,w*.3,waist+9]],ink,1.2)
        if(hood) lid(sill,-w,waist,hood,2*w,4,[light,'#fff3ce',mid])
        panel(nose,0,0,true,()=>{
          rect(-w,-waist,2*w,waist-base,gradient(-w,0,w,0,dark,mid,light,mid),ink,edge,4)
          if(trike) {
            line([-w+2,5-waist,w-2,5-waist],light,2.7)
            for(let i=0;i<3;i++) line([-6,9-waist+i*3,6,9-waist+i*3],ink,1.4)
            dot(0,-27,6,carChrome(),ink,1.6)
            dot(0,-27,4,'#fff6b8',ink,1)
          } else {
            const r=w-13
            rect(-r,-waist+5,2*r,waist-base-9,darkSteel[2],ink,1.2,classic?5:1)
            for(let y=8-waist;y< -base-5;y+=3) line([1-r,y,r-1,y],steel[1],1.3)
            dot(0,8-waist,3.2,light,ink,1)
            for(const sign of [-1,1]) {
              const x=(w-6)*sign
              if(classic) {
                dot(x,-base-8,5.6,carChrome(),ink,1.2)
                dot(x,-base-8,3.9,'#fff4c2',ink,1)
              } else rect(x-5,-base-10,10,5.5,modern?'#aafcff':'#ffefb0',ink,1.4,1)
              dot(x,-base-16,2.3,'#ffb128',ink,.85)
            }
            rect(-b,-base+1,2*b,6,gradient(0,-base,0,6-base,...steel),ink,1.3,1.5)
            rect(-10,-base+1,20,6,'#25313d',steel[0],.85,1)
            ctx.font='bold 5px monospace'
            ctx.textAlign='center'
            ctx.fillStyle='#fffbda'
            ctx.fillText('FT·'+String(year).slice(-2),0,6-base)
          }
        })
      }
      const roofFinish=medium?['#fffae5','#fffce8','#d5d9c8','#a69674']:[light,'#fff7dd',mid,mid]
      lid(cab-1,-w-1,roof,crown-cab+3,w*2+2,classic?5:3,roofFinish)
      for(let y=6-w;y<w-5;y+=9) {
        line3([[cab+5,y,roof],[crown-3,y,roof]],'#43272259',1.8)
        line3([[cab+5,y-.5,roof+1],[crown-3,y-.5,roof+1]],'#fffcd994',1)
      }
      if(heavy) {
        if(modern) lid(cab+2,4-w,roof+4,crown-cab-5,2*w-8,5,[light,mid,dark])
        else for(const y of [3-w,w-3]) {
          const beacon=point(cab+11,y,roof+3)
          dot(...beacon,3.5,'#ff8b16',ink,1.3)
          dot(beacon[0]-1,beacon[1]-1,1.2,'#fff1c4',null)
        }
      }
      if(heavy&&front) {
        line3([[crown,4-w,roof],[crown,w-4,roof]],ink,5.4)
        for(let j=1;j<=6;j++) dot(...point(crown,w*(j-3.5)/3,roof),1.85,'#ffec92',ink,.8)
      }
      for(const y of front?[1,-1]:[1]) {
        line3([[sill-3,w*y,waist+3],[sill-3,(w+7)*y,waist+9]],ink,2.1)
        local(...point(sill-3,(w+7)*y,waist+12),()=>rect(-2.2,-4.7,4.4,9.4,carChrome(),ink,1.25,2))
      }
    }
    wheels(false)
    chassis()
    if(front) {
      bed()
      cabinBody()
    } else {
      cabinBody()
      bed()
    }
    if(!tail) wheels(true)
  }
}
