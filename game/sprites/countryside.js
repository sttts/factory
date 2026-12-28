'use strict'

// Keep the scenery out of vehicle lanes, yards and extensions, including halls still under construction.
function natureClearings(s,lots) {
  const [u,v]=shelterDoor
  const clear=[
    [-16,-17,16,15],[19,-6,28,2],[19,v-3.2,u+4.3,v+3.3],[-Infinity,railY-4.1,15,railY+4.5],
    [airfieldPoint[0]-5,airfieldPoint[1]-3,16,airfieldPoint[1]+4],
    [-17,18,4,24],[5,18,16,31]
  ]
  function reserve(id,site,level=1) {
    const [x,y]=worksOrigin(id)
    const south=!sites[id]&&!addresses[id].north
    if(south) clear.push([x,18,x+13.2,y+12.6])
    else if(id!==9&&id!==3) clear.push([x,y,x+10.7,15])
    if(!site) return
    const plan=worksPlan(site)
    for(let i=0;i<level;i++) {
      const [a,b,w,d]=i?extraBay(site,i):[plan.x,plan.y,plan.w,plan.d]
      clear.push([x+a,y+b,x+a+w,y+b+d])
    }
  }
  for(const p of s.network.plants) reserve(p.id,siteFor(p),p.level)
  const next=upcomingWorks(s)
  if(next) reserve(next.id,next.site)
  for(const lot of lots) {
    const p=plantAt(s,lot.id),plan=s.network.land?.[lot.id]?.plan
    reserve(lot.id,p?siteFor(p):plan&&plannedBranch(s,lot.id,plan),p?.level)
  }
  return clear
}

// Test a whole animal run at once. The banks curve west of the industrial district.
function openMeadow(clear,x,y,r) {
  const margin=r+pathWidth/2
  if(x+margin>footways[1].fixed&&x-margin<footways[3].fixed||
     y+margin>footways[0].fixed&&y-margin<footways[2].fixed) return false
  if(x+r> -5&&x-r<4&&y+r>24) return false
  if(x-r<4&&y+r>canalBank(x+r)&&y-r<canalBank(x-r)+9) return false
  for(const [a,b,u,v] of clear) if(x+r>a&&x-r<u&&y+r>b&&y-r<v) return false
  return true
}

// Branches grow in short uneven fans. The tips catch light and hold snow through winter.
function woodlandFir(winter) {
  const rand=randomStream(125)
  coachwork('M-13 0 Q-5 -3 -5 -36 L5 -36 Q4 -5 12 0 L3 -2 L-2 2 L-3 -2Z','#724631')
  line([-7,-2,-2,-9,-3,-23],'#dd9861',2)
  for(let i=0;i<6;i++) {
    const w=55-i*7,b=-23-i*21,h=i===5?38:55
    const points=[0,b-h]
    for(const dir of [1,-1]) {
      const edge=[]
      for(let j=0;j<=7;j++) {
        const f=1-j/8,x=dir*f*w,y=b+10*(1-f*f)+rand()*7
        edge.push(x,y,x*.91,y-4,x*.86,y-2,x*.83,y-8-rand()*6)
      }
      if(dir===1) points.push(...edge,0,b+18)
      else for(let j=edge.length-2;j>=0;j-=2) points.push(edge[j],edge[j+1])
    }
    poly(points,gradient(-w,b-h*.5,w,b,winter?'#81afaa':'#90b961','#326f56','#163f41'),'#244338',1.4)
    for(let j=0;j<38;j++) {
      const a=rand()*2-1,u=w*a,v=b+4-10*a*a-rand()*13
      const color=winter?'#edf7ff':a<.15?'#acca64':'#629866'
      line([u*.44,v-h*.53,u*.8,v-h*.16,u,v],color,winter?3.7:1.25)
      for(let f=.46;f<1;f+=.16) {
        const x=u*f,y=v-h*(1-f)*.72
        line([x-3,y+1,x,y-4,x+2,y+2],rand()<.52?'#1e543b85':color,1.3)
      }
    }
  }
}

function woodlandTree(x,y,w,season,fir,enqueue) {
  if(!inDistrictView(x,y,w*.55,w*1.04,w*.21)) return
  at(x,y,0,()=>{
    oval(w*.11,w*.055,w*.31,w*.12,'#29382738',null)
    oval(2,1,w*.12,w*.044,'#2d302f47',null)
  })
  enqueue(depthAt(x,y),()=>{
    if(!fir) return districtTree(x,y,w,season)
    at(x,y,0,()=>{
      if(obscuresFocus(x,y,w*.35,w)) ctx.globalAlpha*=.25
      ctx.scale(w/168,w/168)
      cached('fir-'+(season===0),-60,-170,120,176,()=>woodlandFir(season===0),2)
    })
  })
}

// Rock garden and seed heads share a small, transparent ground sprite.
function meadowTuft(x,y,season,variant) {
  if(!inDistrictView(x,y,76,51,36)) return
  at(x,y,0,()=>cached('tuft-'+season+'-'+variant,-73,-47,146,78,()=>{
    const rand=randomStream(179+variant)
    const snow=season===0
    for(let i=0;i<47;i++) {
      const a=rand()*Math.PI*2,r=Math.sqrt(rand())
      const u=Math.cos(a)*r*54,v=Math.sin(a)*r*21
      oval(u+4,v+2,11,4,snow?'#62889026':'#4b7f2128',null)
      if(i%11===0) {
        const w=5+rand()*7
        oval(u,v-1,w,w*.52,gradient(u,v-7,u,v+3,snow?'#fff':'#fff2bb','#99957e','#666b58'),'#525746',.9)
        line([u-w*.66,v-2,u-2,v-w*.41,u+3,v-w*.39],snow?'#fff':'#e9d8ae',1.9)
        continue
      }
      const h=5+rand()*10,k=rand()*7-3
      line([u-4,v-h*.6,u,v,u+k,v-h],snow?'#a49366':'#567d34',1.4)
      line([u+1,v,u+5,v-h*.8],snow?'#e7e7e3':'#d7e36a',1.5)
      if(i%2&&!snow) {
        const c=season===3?'#e58d23':variant===1?'#e55332':variant===2?'#b4a1ef':'#fffde1'
        for(let j=0;j<4;j++) dot(u+k+Math.cos(j*1.57)*1.6,v-h+Math.sin(j*1.57)*1.6,1.65,c,null)
        dot(u+k,v-h,1.35,'#ffb717','#a75b22',.45)
      }
    }
  }))
}

// A hare tucks its hind legs under its belly on landing and swivels an ear at rest.
function meadowHare(t,leap) {
  const fur=gradient(-6,-18,0,-1,'#da9a53','#99613d','#f6d69d')
  dot(-14,-9,4.6,'#fff7dd',ink,1.2)
  limb([4,-8,8+leap*6,-2-leap*3],'#fad8ac',2.5)
  coachwork('M-13 -6 Q-17 -21 -7 -20 Q-1 -21 7 -15 Q14 -8 6 -4 Q-4 0 -13 -6Z',fur,ink,1.3)
  oval(-8,-9,6.7,7.2,fur,ink,1.1)
  limb([-10,-7,-9-leap*5,-2,1-leap*11,-2],'#e8b779',3.1)
  local(7,-14-3*leap,()=>{
    ctx.rotate(.19*Math.sin(t*4)+.36*leap)
    for(const side of [-1,1]) local(side*2,-4,()=>{
      ctx.rotate(side*.29-.32-.95*leap+.19*Math.sin(t*5+side))
      oval(0,-8,2.95,10.2,'#986035',ink,1.3)
      oval(0,-7,1.45,7,'#ffbc99',null)
      line([-.8,-16,0,-17,.8,-16],ink,1.5)
    })
    coachwork('M-6 2 Q-9 -6 -1 -8 Q6 -10 10 -1 Q12 4 5 5 Q-2 8 -6 2Z','#cd8d54',ink,1.35)
    oval(6,2,4,2.6,'#fff3d4',null)
    dot(3,-3,2,ink,null)
    dot(3.55,-3.6,.69,'#fff',null)
    dot(10,.2,1.5,'#49302a',null)
    line([7,2,14,3],'#6c4a37',.8)
  })
}

// The little ones keep their ochre racing stripes until they grow tusks.
function wildBoar(t,pace,young) {
  const coat=young?'#b96932':'#664535'
  const stride=Math.sin(t*10)*pace
  line([-20,-23,-29,-24,-32,-18+3*Math.sin(t*4),-31,-13],ink,2.4)
  for(const side of [-1,1]) for(const dir of [-1,1]) {
    const x=dir*13+side*2,swing=side*dir*stride
    const y=side*2-4-Math.max(0,side*dir*Math.cos(t*10))*pace*4
    limb([x,-16,x+3*swing-dir*2,-9,x+5*swing,y],side>0?coat:'#432f2a',4.2)
    oval(x+5*swing+1,y+1,3.8,1.9,ink,null)
  }
  local(0,Math.abs(stride),()=>{
    coachwork('M-23 -13 C-30 -24 -20 -33 -7 -34 L-10 -38 L0 -35 L-1 -40 L8 -36 L9 -40 L18 -34 C29 -22 22 -12 13 -9 Q-13 -5 -23 -13Z',
      gradient(0,-37,0,-7,young?'#e99e3c':'#ac7951',coat,'#49322c'),ink,1.8)
    for(let i=0;i<3;i++) {
      const y=-29+i*6
      line([-20,y+3,-13,y,-7,y+1,3,y-1,10,y+1],young?'#ffe098':'#c596653f',young?3:1.5)
    }
    local(15,-23,()=>{
      ctx.rotate(.15+.18*Math.cos(t*3)-pace*.21)
      coachwork('M-6 -5 Q-5 -16 5 -11 L11 -17 L12 -8 Q16 -5 22 4 L28 5 L26 13 Q13 18 2 12 L-5 14 L-3 9 L-9 10',
        gradient(0,-11,0,12,coat,young?'#e2a35a':'#946348'),'#342b29',1.6)
      coachwork('M-4 -1 Q-12 -7 -9 -17 Q1 -15 4 -8','#734330')
      line([-6,-13,-4,-7,-1,-9],'#d99170',2.3)
      dot(8,-2,2.45,ink,null)
      dot(8.7,-2.8,.85,'#fffada',null)
      oval(26,9,4.35,5.6,'#e39478',ink,1.35)
      for(const k of [25,28]) oval(k,8.5,.9,1.65,'#683e30',null)
      line([12,9,17,11,21,11],'#402e2c',1.3)
      if(!young) coachwork('M12 11 Q18 10 18 3 Q23 13 14 14Z','#fff2c0',ink,1.25)
    })
  })
}

// Western pastures and the two lime trees in front of them share the factory's rear layer.
function meadowDepth(x,y) {
  return x< -6&&plotAt(x,y)!==-1?depthAt(-6,y)+x+6:depthAt(x,y)
}

// Move in tile space, including each animal's depth and ground shadow. A pause freezes the whole family.
function meadowAnimals(x,y,t,boars,enqueue,s=state) {
  if(!inDistrictView(x,y,193)||camera.scale<.29) return
  const count=boars?3:2
  for(let i=0;i<count;i++) {
    const time=t+28-i*(boars?1.39:3.71)
    const p=boars?time%20*.1:time%12/6
    const f=p%1,dir=p<1?1:-1
    const hops=Math.min(3,f*8)
    const travel=boars?Math.min(1,f*1.46):hops/3
    const a=x+dir*(travel-.5)*(boars&&i?1.67:2.65)
    const b=y+(i===1?.67:i===2?-.74:0)+.15*dir*Math.sin(travel*Math.PI)
    if(!inDistrictView(a,b,50,82,16)||hallGeometry(s).covered(a,b)) continue
    const leap=boars?0:Math.sin((hops%1)*Math.PI)
    const size=boars?(i?.57:.94):i?.72:.88
    enqueue(meadowDepth(a,b),()=>at(a,b,0,()=>{
      oval(1,1,size*(boars?25:13),size*(boars?9:5),'#36232a55',null)
      if(!boars) ctx.translate(0,-leap*13)
      ctx.scale(dir*size,size)
      if(boars) wildBoar(time,f<.685?1:0,i>0)
      else meadowHare(time,leap)
    }))
  }
}

// Keep the area behind the house open to the pond. Distant woods use independent seeds per grove.
const bathingPond=[-11.45,-12.1]
function drawCountryside(s,enqueue,sky) {
  const t=motionTime(s),season=sky.season
  const lots=activeLots(s),clear=natureClearings(s,lots)
  if(inDistrictView(...bathingPond,345)) drawBathingPond(s,...bathingPond,t,sky,enqueue)
  const day=Math.max(0,Math.min(1,(.5-sky.night)*4,(.66-sky.shower)*6))
  swallows(2.4,-1.7,t,day,enqueue,s)
  swallows(...bathingPond,t+8,day,enqueue,s)

  // Each parcel keeps its existing harvestable trees. Wildflowers and animals give way at purchase.
  const survey=building==='plot'||toolView?.key==='district'
  if(!survey) for(let i=0;i<plots.length;i++) {
    const [x,y,w,d]=plots[i]
    if(s.parcels.includes(i)||!inDistrictView(x+w/2,y+d/2,240)) continue
    meadowTuft(x+1.35,y+1.48,season,i%3)
    meadowTuft(x+w-1.42,y+d-1.33,season,(i+1)%3)
    const visit=fieldVisitors[i]
    if(visit) meadowVisitors(x+w/2+(visit.dx||0),y+d/2+(visit.dy||0),t+3*i,visit.kind,sky,enqueue,s)
    if(i===1||i===5||i===6||i===9) meadowAnimals(x+w/2,y+d*(i===1?.33:.5),t+3*i,i===1||i===9,enqueue,s)
  }
  for(const lot of lots) {
    const [x,y]=worksOrigin(lot.id)
    if(s.network.land?.[lot.id]||plantAt(s,lot.id)||!inDistrictView(x+5,y+5,540)) continue
    woodlandTree(x+1.4,y+2,166,season,lot.id%2,enqueue)
    woodlandTree(x+3,y+1.1,130,season,true,enqueue)
    meadowTuft(x+6,y+8.8,season,lot.id%3)
    meadowTuft(x+8,y+3,season,(lot.id+1)%3)
    if(toolView?.key!=='land') meadowAnimals(x+5,y+8.2,t+lot.id,lot.id%3===0,enqueue,s)
  }

  // Only visit groves in view. No map objects or changes to the simulation's random stream.
  const {x0,y0,x1,y1}=camera.tiles
  for(let i=Math.floor((x0-6)/10);i*10<x1+6;i++) for(let j=Math.floor((y0-6)/10);j*10<y1+6;j++) {
    const random=randomStream(Math.imul(i,73856093)^Math.imul(j,19349663)^3727)
    const x=10*i+1+random()*8,y=10*j+1+random()*8
    if(!inDistrictView(x,y,440)) continue
    const n=1+Math.floor(random()**1.5*8),fir=random()<.36
    for(let k=0;k<n;k++) {
      const angle=k*2.4+random()*.46,r=Math.sqrt(k)*1.58
      const a=x+r*Math.cos(angle),b=y+r*Math.sin(angle)
      const size=107+random()*106,pine=random()<.78?fir:!fir
      if(!openMeadow(clear,a,b,1.35)) continue

      // Near the foreground kerbs, keep the projected crown clear of the two cycle tracks.
      const u=a-footways[3].fixed,v=b-footways[2].fixed
      const clearance=Math.min(u>0?u:Infinity,v>0?v:Infinity)
      woodlandTree(a,b,Math.min(size,clearance*unit*.8),season,pine,enqueue)
    }
    const a=x+4,b=y+3.8
    if(!inDistrictView(a,b,187)||!openMeadow(clear,a,b,2.38)) continue
    meadowTuft(a-.86,b+1.12,season,n%3)
    if(n%2===0) meadowAnimals(a,b,t+random()*31,n>=5,enqueue,s)
    else meadowVisitors(a,b,t+random()*31,groveVisitors[(n-1)/2],sky,enqueue,s)
  }
}
