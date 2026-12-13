'use strict'

// The newsstand faces the street immediately west of the factory gate.
function kioskRack(x,y,z,side,n) {
  face(x,y,z,side,()=>{
    const fronts=['#fff5cd','#dc5b33','#63bbba','#ffca45','#95ba75']
    rect(-2,-4,n*14+4,33,'#683624',ink,1.3,1)
    for(let i=0;i<n;i++) {
      const a=i*14
      rect(a,0,13,22,fronts[i%fronts.length],ink,.85)
      rect(a+1,1,11,3,i%2?'#f7d96f':'#a12c27',null)
      rect(a+2,6,6,7,'#375263',null)
      dot(a+5,9,2.1,'#ffb46f',null)
      for(let j=0;j<5;j++) line([a+(j<3?9:2),6+j*2.7,a+11,6+j*2.7],'#564332',.76)
    }
    rect(-3,19,n*14+6,5,'#da913c',ink,1.1,1)
    line([-2,20,n*14+2,20],'#ffda78',.9)
  })
}

function kioskBooth(winter,modern) {
  const panel=modern?['#a7ded1','#1d8a82','#0b5b62']:['#f7c77f','#b5582d','#854427']
  oval(30,-3,75,31,'#36233741',null)
  block(-1,-1.34,0,2,1.34,.12,estateStone)
  block(-.96,-1.3,.12,1.92,1.29,.7,panel)
  face(-.95,0,.8,1,()=>{
    for(let i=4;i<90;i+=8) line([i,0,i,32],panel[2],.92)
  })
  block(-.97,-1.32,.82,1.94,.09,1.18,darkSteel)
  block(-.96,-1.29,.82,.08,1.27,1.18,panel)
  face(-.87,-.33,1.91,1,()=>{
    rect(0,0,73,54,gradient(0,0,0,55,'#1c3440','#6c5449'))
    for(let j=0;j<2;j++) {
      for(let i=0;i<9;i++) {
        const col=['#faaa37','#ed6756','#f5e1b5','#81b3c5'][(i+j)%4]
        rect(2+i*8,15+j*19,6,12,col,ink,.68,1)
        rect(3+i*8,18+j*19,4,3,'#fffada',null)
      }
      rect(0,26+j*19,73,3,'#cc8541',ink,1)
    }
  })
  for(const a of [-.97,.87]) block(a,-.12,.8,.1,.12,1.3,panel)
  face(1,0,1.93,-1,()=>{
    rect(0,0,62,54,panel[2],ink,1)
    rect(3,3,56,48,'#ffe9a8',ink,1.5)
    rect(5,5,52,44,'#c42d22','#ffe9a8',1.8)
    ctx.textAlign='center'
    ctx.font='900 14px Georgia,serif'
    ctx.fillStyle='#ffefb5'
    ctx.fillText('LOTTO',31,20,48)
    ctx.font='900 19px Georgia,serif'
    ctx.fillText('6 / 49',31,41,46)
  })
  kioskRack(1.02,-.06,.72,-1,4)
  kioskRack(-.87,.08,.72,1,6)

  // A scalloped canvas awning hangs from brass brackets below the folded copper roof.
  block(-1.12,-1.43,1.97,2.24,1.56,.14,panel)
  for(const a of [-1,1]) pipe([...iso(a,.02,1.72),...iso(a,.31,1.98)],1.9)
  for(let i=0;i<10;i++) {
    const x=-1.05+i*.21,c=i%2?'#fff5cf':'#cf3831'
    poly([...iso(x,.07,2.04),...iso(x+.21,.07,2.04),...iso(x+.21,.32,1.98),...iso(x,.32,1.98)],c,ink,.75)
    face(x,.32,1.98,1,()=>coachwork('M0 0 H10 V3 C10 8 0 8 0 3Z',c,ink,.85))
  }
  const ridge=[...iso(-.32,-.65,2.58),...iso(.32,-.65,2.58)]
  poly([...iso(-1.18,.18,2.11),...ridge,...iso(1.18,.18,2.11)],winter?'#edf7ff':copper[1])
  poly([...iso(1.18,.18,2.11),...iso(.32,-.65,2.58),...iso(1.18,-1.48,2.11)],winter?'#c2dfe9':copper[2])
  for(let i=0;i<=6;i++) line([...iso(-1.18+i*2.36/6,.18,2.12),...iso(-.32+i*.64/6,-.65,2.59)],winter?'#a1bccb':copper[0],1.3)
  pipe(ridge,2.1)
}

// The seller sorts tickets below the awning. The chase lights run in the winter sales period.
function drawKiosk(s,enqueue,sky) {
  const [x,y]=kioskDoor
  if(!inDistrictView(x,y,216)) return
  const modern=year(s)>=1980,winter=sky.season===0,t=motionTime(s)

  // This municipal strip ends at the kerb, outside the adjacent expansion plot.
  for(let i=-9;i< -6;i++) for(let j=12;j<15;j++) {
    tile(i,j,.01,1,j===14?.73:1,(i+j)%2?'#e1ccac':'#f2dfc0','#a88f72',.85)
  }
  enqueue(depthAt(x,y),()=>at(x,y,0,()=>{
    cached('kiosk-'+winter+'-'+modern,-88,-175,218,222,()=>kioskBooth(winter,modern),2)
    at(-.26,-.1,.82,()=>{
      const hand=Math.sin(t*3)*4-7
      oval(0,-7,14,13,'#246f73')
      local(0,-23+Math.sin(t*2),()=>{
        dot(-10,-6,6,'#724338')
        oval(0,0,12,13,'#fabc85')
        coachwork('M-12 1 Q-16 -17 1 -15 Q16 -13 13 -4 Q4 -3 -5 -8 L-10 2Z','#824431')
        for(const x of [-3,8]) {
          dot(x,0,4.6,'#ffe4ba',ink,1.15)
          dot(x+1,0,1.3,ink,null)
        }
        line([1,-1,4,-1],ink,1)
        line([0,7,4,8,7,6],'#983b29',1.4)
      })
      limb([-11,-10,-14,-2,-2,hand],'#39756d',6)
      rect(-3,-8+hand,14,11,'#ffeca9',ink,1,1)
      line([-1,-5+hand,8,-5+hand],'#b93c28',2)
      dot(-2,-1+hand,3.8,'#ffba80')
    })
    block(-1.04,-.23,.78,2.08,.41,.09,wood)
    for(let i=0;i<4;i++) block(.39,-.21,.87+.038*i,.52,.33,.037,estateStone,ink,.68)
    at(.02,-.63,2.59,()=>{
      line([0,0,0,-13],ink,4)
      dot(0,-19,18,'#b42523',ink,2)
      dot(0,-19,15,'#ffecaf','#da922b',1.3)
      for(let i=0;i<4;i++) local(0,-19,()=>{
        ctx.rotate(i*Math.PI/2)
        coachwork('M0 1 Q-13 -6 -6 -11 Q-2 -13 0 -8 Q5 -15 9 -9 Q11 -4 0 1Z','#2a8b48','#155632',1)
      })
      dot(0,-19,3,'#ffd13c',ink,.8)
      for(let j=0;j<12;j++) {
        const a=j*Math.PI/6,lit=winterSale(s)&&Math.floor(t*5+j)%3===0
        dot(Math.cos(a)*16.4,-19+Math.sin(a)*16.4,lit?2.45:1.15,lit?'#fffeda':'#ffc137',null)
      }
    })
    if(sky.night) warmLight(0,.1,1.56,62,sky.night)
    if(!building) hitBox('kiosk',x+.31,y-.31,-.34,144,191,titles.kiosk,
      winterSale(s)?'Jahresendlotterie':'6 aus 49')
  }))
}
