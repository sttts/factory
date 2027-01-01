'use strict'

function wheel(x,y,z,r,spin,side=1) {
  face(x,y,z,side,() => {
    dot(0,0,r,'#353342',ink,2)
    dot(0,0,r*.78,null,'#675d5f',1.8)
    dot(0,0,r*.57,'#adbdbe')
    dot(0,0,r*.35,'#f9d977',ink,1)
    ctx.rotate(spin)
    for(let i=0;i<5;i++) {
      dot(0,r*.43,r*.07,ink,null)
      ctx.rotate(2*Math.PI/5)
    }
  })
}

// Wheel centres, outside tyre radius and slope of a transverse edge, in original artwork pixels.
// Lamp positions are projected body pixels, shared by a loaded vehicle and its empty return.
const fleetSheets=[
  {name:'kleinlaster',width:656,height:599.5,span:166,
    front:{lamps:[24,-4,62,-24],top:90,center:327,axles:[[128,331],[344,487]],radius:59,cross:.42},
    rear:{lamps:[25,3,64,-19],top:90,center:309,axles:[[90,302],[299,448]],radius:58,cross:.41},
    side:{lamps:[-62,-11,65,-5],crop:[75,862,516,314],stride:334,width:148,top:82,bottom:22},
    tail:{lamps:[-20,21,21,21],crop:[740,841,226,327],stride:334,width:76,top:106,bottom:40}},
  {name:'werklaster',width:768,height:512,span:224,
    front:{lamps:[41,9,83,-12],top:123,center:381,axles:[[180,292],[447,442]],radius:54,cross:.47},
    rear:{lamps:[44,12,78,-7],top:105,center:379,axles:[[149,236],[381,397]],radius:56,cross:.48},
    side:{lamps:[-86,-18,91,-10],crop:[47,58,606,350],stride:403,width:198,top:108,bottom:26},
    tail:{lamps:[-24,41,24,41],crop:[739,20,229,402],stride:403,width:86,top:127,bottom:53}}
]

function wheelSlope({axles}) {
  const [a,b]=axles[0],[x,y]=axles.at(-1)
  return (y-b)/(x-a)
}

// Project the wheelbase and the transverse edge onto the two road axes. Vertical lines stay vertical.
function vehicleProjection(along,cross,rise) {
  const height=rise??(2*dy/dx/(Math.abs(along)+cross))
  return {height,skew:Math.sign(along)*dy/dx-height*along}
}

function alignVehicle(frame,scale,track,deck) {
  const {axles,radius,cross}=frame
  const [a,b]=axles[0]
  const center=frame.center??((a+axles.at(-1)[0])/2+track*dx/scale)
  const along=wheelSlope(frame)
  const {height,skew}=vehicleProjection(along,cross,frame.rise)

  // Keep the near wheels on their tyre track, regardless of image margins, zoom or view direction.
  const baseline=deck?deck[1]+(center-deck[0])*along:b+radius+(center-a)*along
  ctx.translate(0,2*dy*track)
  ctx.transform(scale,skew*scale,0,height*scale,0,0)
  ctx.translate(-center,-baseline)
  ctx.imageSmoothingQuality='high'
}

// Each contour passes through transparent gutters, including where a bonnet extends past a row boundary.
function vehicleFrame(img,column,width,height,upper,lower) {
  ctx.save()
  ctx.beginPath()
  for(const [x,y] of upper) ctx.lineTo(x,y)
  for(let i=lower.length-1;i>=0;i--) ctx.lineTo(...lower[i])
  ctx.clip()
  const w=(img.naturalWidth||img.width)/2
  ctx.drawImage(img,column*w,0,w,img.naturalHeight||img.height,0,0,width,height)
  ctx.restore()
}

// The chromed hubs turn with distance travelled. A stationary queue leaves the highlights still.
function hubBolts(frame,spin) {
  const {radius:r,axles}=frame,slope=wheelSlope(frame)
  for(const [x,y] of axles) local(x,y,()=>{
    ctx.transform(.72,.72*slope,0,1,0,0)
    ctx.rotate(spin)
    for(let i=0;i<5;i++) {
      dot(0,r*.39,r*.076,'#241b17cb','#fff2c3a0',1.8)
      ctx.rotate(2*Math.PI/5)
    }
  })
}

// The new works fleet keeps its original load limits. All four headings use the same empty bed
// and actual goods, with the near rail and the cab masking the bottom and front of the load.
const cabOverSheets=[
  {front:{lamps:[30,8,66,-10],crop:[33,35,403,330],top:110,center:228,axles:[[106,210],[241,315]],radius:32,cross:.42,
      bed:[[166,141]],rail:[52,102,197,208,208,208,213,181,232,146,304,110]},
    rear:{lamps:[33,11,63,-7],crop:[32,396,413,360],top:117,center:235,axles:[[107,610],[248,705]],radius:34,cross:.46,
      bed:[[277,583]],rail:[143,551,305,667,429,609]},
    side:{lamps:[-68,-6,68,-3],crop:[19,813,413,252],top:84,width:151,bottom:23,bed:[[290,939]],rail:[173,966,419,966]},
    tail:{lamps:[-19,33,19,33],crop:[113,1126,212,386],top:100,width:78,bottom:43,bed:[[220,1371]],rail:[139,1430,307,1430]}},
  {front:{lamps:[46,24,89,3],crop:[518,12,486,367],top:139,center:757,axles:[[609,198],[796,333]],radius:36,cross:.43,
      bed:[[650,111],[736,170]],rail:[536,78,759,238,770,236,780,158,797,123,897,87]},
    rear:{lamps:[53,20,94,-3],crop:[513,386,480,382],top:141,center:730,axles:[[588,596],[771,724]],radius:35,cross:.43,
      bed:[[746,559],[839,621]],rail:[611,528,837,699,977,644]},
    side:{lamps:[-96,-4,95,-3],crop:[489,786,521,286],top:94,width:207,bottom:27,bed:[[734,932],[885,932]],rail:[633,966,1000,966]},
    tail:{lamps:[-24,39,24,39],crop:[628,1093,228,429],top:137,width:89,bottom:54,bed:[[740,1299],[740,1389]],rail:[645,1434,836,1434]}}
]

function clipBed(rail) {
  path([rail[0],-500,...rail,rail.at(-2),-500])
  ctx.clip()
}

// The light and heavy classes have their own painted sheets alongside the standard two-axle lorry.
function extraFleetBody(t) { return t.type===1&&t.motor&&t.motor.size!==1 }
function openWorksTruck(t,pose,frame) {
  const img=frame.art?assets[frame.art]:extraFleetBody(t)?openFleetAtlas(t.motor):assets.frontlenker
  if(!img.naturalWidth) return
  const {crop,bed,rail}=frame
  const [x,y,w,h]=crop
  const scale=(frame.width??(t.type?208:157))/w
  if(pose.turn) {
    ctx.translate(-frame.width/2,9-frame.top)
    ctx.scale(scale,(frame.top+frame.bottom-9)/h)
    ctx.translate(-x,-y)
  } else {
    const track=img===assets.frontlenker?.49:.59
    const rearView=(pose.vx||pose.vy)<0
    const pivot=t.motor?.size===0?frame.axles[rearView?0:1]:null
    const contact=([x,y])=>oval(x,y+frame.radius,frame.radius*.64,8,'#261e2169',null)

    // The tricycle's steering tyre touches the road centre, on a separate track.
    if(pivot) {
      local(dx*.49,-dy*.49,()=>{
        alignVehicle(frame,scale,track)
        contact(pivot)
      })
    }
    alignVehicle(frame,scale,track)
    for(const hub of frame.axles) if(hub!==pivot) contact(hub)
  }
  truckPainting(img,frame)
  if(!pose.turn&&img===assets.frontlenker) hubBolts(frame,(pose.vx||pose.vy)*t.offset*unit/(frame.radius*scale))
  if(t.returning||!t.qty) return

  // Keep partly loaded trips visible, and the rear stop clear during the turn.
  clipBed(rail)
  const fraction=t.qty/tripLimit(t)
  for(let i=0;i<Math.ceil(fraction*bed.length);i++) local(...bed[i],()=>{
    const k=1.38+Math.min(1,fraction*bed.length-i)*.94
    ctx.scale(k,k)
    oval(0,0,20,10,'#18172570',null)
    materialLot(t.material)
  })
}

// Each sheet contains three estate-car generations and four views per row.
// Hub coordinates are measured in original pixels. Old trips keep their original pickup.
const estateAxles=[
  [[[65,197],[202,282]],[[428,172],[556,269]]],
  [[[68,518],[202,611]],[[426,488],[544,588]]],
  [[[67,860],[195,950]],[[425,827],[536,928]]],
  [[[58,198],[196,280]],[[429,168],[544,261]]],
  [[[59,528],[199,617]],[[424,499],[542,592]]],
  [[[58,856],[198,945]],[[422,826],[543,927]]],
  [[[54,173],[195,265]],[[426,143],[542,241]]],
  [[[52,519],[192,615]],[[421,473],[541,589]]],
  [[[46,846],[186,954]],[[422,824],[541,940]]]
]
function estateFrame(vintage,pose) {
  const index=(vintage-1950)/10,row=index%3
  const rear=(pose.vx||pose.vy)<0
  const col=pose.turn?pose.turn>0?2:3:+rear
  const x=[0,383,763,1262,1536],y=[0,340,669,1024]
  const crop=[x[col],y[row],x[col+1]-x[col],y[row+1]-y[row]]
  const lamps=[[24,-4,62,-24],[25,3,64,-19],[-62,-11,65,-5],[-20,21,21,21]][col]
  return {estate:'kombi-'+(vintage-row*10),crop,lamps,axles:estateAxles[index][+rear],radius:36,cross:.42,
    width:[158,158,162,85][col],top:col===2?78:100,bottom:col===2?20:38}
}
function estateCar(pose,frame) {
  const {estate,crop,width,top,bottom}=frame,img=assets[estate]
  if(!img.naturalWidth) return
  if(pose.turn) atlasSprite(img,crop,-width/2,-top,width,top+bottom,1536,1024)
  else {
    alignVehicle(frame,width/crop[2],.43)
    atlasSprite(img,crop,...crop,1536,1024)
  }
}

function freightFrame(t,pose,period=1950) {
  if(t.vintage) return estateFrame(t.vintage,pose)
  const series=t.type===1&&truckSeries[t.motor?.year]
  if(!series&&extraFleetBody(t)) return openFleetFrame(t.motor,pose)
  const modern=t.motor?t.motor.year>=1990:t.departure===undefined?period>=1990:t.departure>=releaseMonth(1990)
  const sheet=series?series.fleet[t.motor.size]:(modern?cabOverSheets:fleetSheets)[t.type]
  if(pose.turn) return pose.turn>0?sheet.side:sheet.tail
  return (pose.vx||pose.vy)<0?sheet.rear:sheet.front
}

// At 45° to the grid the truck travels exactly left or up on screen. Keep the tyres on the ground.
function turningTruck(t,frame) {
  const img=assets.abbiegen
  if(!img.naturalWidth) return
  const {crop:[x,y,w,h],stride,width,top,bottom}=frame
  ctx.imageSmoothingQuality='high'
  atlasSprite(img,[x,t.returning?y+stride:y,w,h],-width/2,9-top,width,top+bottom-9)
}

// The deck and the crate tops sit at different heights in each painted view.
const fleetBerths=[
  {front:[[-32,-61]],rear:[[22,-34]],side:[[36,-31]],tail:[[0,-20]]},
  {front:[[-44,-78],[-12,-60]],rear:[[6,-45],[40,-26]],side:[[22,-42],[64,-42]],tail:[[0,-42],[0,-17]]}
]
function fleetCargo(t,frame) {
  if(t.returning||!t.qty) return
  const sheet=fleetSheets[t.type]
  const angle=frame===sheet.side?'side':frame===sheet.tail?'tail':frame===sheet.rear?'rear':'front'
  const points=fleetBerths[t.type][angle]
  const fraction=t.qty/tripLimit(t)
  const n=Math.ceil(points.length*fraction)
  for(const [x,y] of points.slice(0,n)) local(x,y,()=>{
    if(fraction===1) {
      // A stencilled contents badge stays inside the strapped crate.
      ctx.translate(0,-(t.type?20:16))
      rect(-12,-14,24,19,'#fff2c2','#743b23',1.25,2)
      ctx.scale(.38,.38)
    } else {
      const k=.58+fraction*.24
      ctx.scale(k,k)
      oval(0,0,20,9,'#301c146b',null)
    }
    materialLot(t.material)
  })
}

function worksTruck(t,pose,frame,night=0) {
  const length=(extraFleetBody(t)?t.motor.size?2.8:2.1:t.type?3.2:2.38)*unit

  // Ground contacts use the same local origin as the road simulation. Only the horizontal axis mirrors.
  if(pose.vy) ctx.scale(-1,1)
  if(t.motor?.size===1) ctx.scale(.9,.9)
  floor(0,0,0,()=>{
    if(pose.turn) ctx.rotate(-pose.turn*Math.PI/4)
    rect(-length/2,-25,length,52,'#17202e42',null,0,13)
    rect(-length/2+6,-21,length-12,44,'#14152944',null,0,11)
  })
  if(frame.estate) local(0,0,()=>estateCar(pose,frame))
  else if(frame.bed) local(0,0,()=>openWorksTruck(t,pose,frame))
  else classicWorksTruck(t,pose,frame)

  // The side view shows one light of each colour, the end-on views a matched pair.
  if(night) {
    const [x,y,a,b]=frame.lamps
    const rear=pose.turn?pose.turn<0:(pose.vx||pose.vy)<0
    vehicleLamp(x,y,night,rear)
    vehicleLamp(a,b,night,rear||pose.turn>0)
  }
}

function classicWorksTruck(t,pose,frame) {
  const empty=t.returning||t.qty<tripLimit(t)
  if(pose.turn) {
    turningTruck(empty?{...t,returning:true}:t,frame)
    return fleetCargo(t,frame)
  }
  const sheet=fleetSheets[t.type],img=assets[sheet.name]
  if(!img.naturalWidth) return
  const scale=sheet.span/sheet.width
  ctx.save()
  alignVehicle(frame,scale,.49)
  for(const [x,y] of frame.axles) oval(x,y+frame.radius,frame.radius*.55,9,'#17162379',null)

  // Swapping the entire body keeps the straps and load behind the cab and the side panels.
  const w=img.naturalWidth/2,h=img.naturalHeight/2
  ctx.drawImage(img,frame===sheet.rear?w:0,empty?h:0,w,h,0,0,sheet.width,sheet.height)
  hubBolts(frame,(pose.vx||pose.vy)*t.offset*unit/(frame.radius*scale))
  ctx.restore()
  fleetCargo(t,frame)
}

// The earliest hauliers use individual sprites in their original pixel coordinates.
const classicVan={center:757,axles:[[629,900],[1173,640]],radius:110,cross:.51}
const classicFlatbed={center:724,axles:[[560,946],[1187,686]],radius:130,cross:.49}

// The haulier changes to cab-over trucks in 1980 and electric trucks in 2015.
const carrierFrames=[
  [{center:382,axles:[[329,463],[581,346]],radius:51,cross:.44},
   {center:386,axles:[[322,463],[576,346]],radius:51,cross:.44}],
  [{center:389,axles:[[330,959],[590,854]],radius:53,cross:.45},
   {center:383,axles:[[308,959],[601,852]],radius:53,cross:.49}]
]
const carrierRows=[[[0,0],[768,0]],[[0,529],[410,529],[475,471],[768,471]],[[0,1024],[768,1024]]]

// Match the printed case to the load key, including a distinct blue for steel boxes.
function truckInk(id) { return id===1?enamelBlue:packingInk(id) }

// A partial load keeps at least one of the nine slots empty.
function truckCases(load) {
  if(!load.n) return []
  const count=load.n===load.total?9:Math.max(1,Math.min(8,Math.round(9*load.n/load.total)))
  const items=load.items||[{product:load.id,now:load.n}]
  const cases=[]
  let units=0
  for(const [index,item] of items.entries()) {
    units+=item.now
    const proportional=Math.round(count*units/load.n)

    // Reserve a case for each small consignment when there are enough slots.
    const end=count<items.length?proportional:
      Math.min(count-items.length+index+1,Math.max(cases.length+1,proportional))
    while(cases.length<end) cases.push(item.product)
  }
  return cases
}

// Roll back the tarpaulin on the visible side, leaving the full painted cab and undercarriage.
function cargoBay(period,load) {
  const [u,v,w,h]=period<1980?[8,-74,104,40]:period<2015?[3,-94,124,50]:[7,-97,114,63]
  const canvas=period<2015
  local(u,v,()=>face(0,0,0,-1,()=>{
    rect(0,0,w,h,gradient(0,0,0,h,'#231d24','#58392c','#a66436'),ink,2.4,2)
    for(let i=8;i<w;i+=12) line([i,0,i,h],'#b68b564f',1.1)
    line([1,h-2,w-1,h-2],'#ffda88',2.4)
    if(load.n) {
      const cases=truckCases(load)
      const a=(w-8)/3,b=(h-6)/3
      for(const [index,id] of cases.entries()) {
        const colors=truckInk(id)
        const x=4+index%3*a,y=h-2-(Math.floor(index/3)+1)*b
        rect(x,y,a-1,b,colors[1],ink,1.1,.8)
        line([x+1,y+1,x+a-2,y+1],colors[0],1.3)
        for(const z of [.13,.82]) rect(x+z*a,y,2,b,'#ffdea2',null)
        local(x+a*.5,y+b*.5,()=>{
          if(id===2) rosette(b*.42)
          else {
            rect(-7,-3.5,14,7,'#fff3cd',null)
            ctx.textAlign='center'
            ctx.font='bold 7px monospace'
            ctx.fillStyle=ink
            ctx.fillText('F'+String(id+1).padStart(2,'0'),0,2.5)
          }
        })
      }
      if(load.last&&!load.items) {
        rect(w-17,h-12,16,10,'#fff5cf',ink,.8)
        for(let i=0;i<4;i++) rect(w-17+i*4,h-12+5*(i%2),4,5,ink,null)
      }
    }
    rect(-2,-3,w+4,7,gradient(0,-3,0,4,...(canvas?wood:steel)),ink,1.3,3)
    for(let i=7;i<w;i+=29) rect(i,-4,4,9,canvas?'#793a26':'#567281',ink,.85,1)
    for(const x of [0,w-2]) line([x,4,x,h-1],canvas?'#dca762':'#acc5c9',2)
  }))
}

function freightTruck(x,y,width,period,load,model,sideDown=false,rear=false) {
  at(x,y,0,()=>{
    if(model) {
      ctx.scale(-width/290,width/290)
      return openTruck(model,load,sideDown,rear)
    }
    local(0,0,()=>{
      if(period>=1980) return modernTruck(false,period,width)
      if(!assets.laster.naturalWidth) return
      alignVehicle(classicVan,width/1531,.79)
      ctx.drawImage(assets.laster,0,0,1531,1027)
    })
    ctx.scale(width/290,width/290)
    cargoBay(period,load)
  })
}

function modernTruck(flat,period,width=260) {
  const img=assets.spedition
  if(!img.naturalWidth) return
  const row=Number(period>=2015),column=Number(flat)
  alignVehicle(carrierFrames[row][column],width/(row?805:761),.78)
  vehicleFrame(img,column,768,1024,carrierRows[row],carrierRows[row+1])
}

// Bodywork, mast and cab geometry in the original tyre and pallet coordinate system.
const liftBodies=[
  {enamel:gold,mast:2.03,hood:.8,roof:2.29,length:.7,rake:0,
    side:[22,493,576,300],grille:[650,477,579,333],lid:[42,841,548,397]},
  {enamel:['#e2ee95','#829720','#395716'],mast:2.28,hood:.93,roof:2.46,length:.65,rake:.02,
    side:[20,28,551,209],grille:[607,15,560,230],lid:[1201,22,562,219]},
  {enamel:['#ffcd72','#f37716','#94321c'],mast:2.5,hood:.86,roof:2.19,length:.84,rake:.1,
    side:[20,251,551,215],grille:[607,251,560,215],lid:[1201,251,562,211]},
  {enamel:['#93dedc','#148384','#114459'],mast:1.9,hood:.64,roof:2.02,length:.66,rake:.23,
    side:[20,481,551,200],grille:[607,478,560,203],lid:[1201,476,562,205]},
  {enamel:['#faf6f6','#8c4ac1','#39214d'],mast:2.15,hood:.59,roof:2.29,length:.48,rake:.31,
    side:[20,695,551,183],grille:[607,686,560,191],lid:[1201,690,562,186]}
]

// Project each part independently. A screen-space rotation would tip the driver
// and mast over and put the pallet in front of the cab on the far side of a turn.
function forklift(s,pose=liftPosition(s)) {
  const {x,y,d,angle,gear}=pose
  const c=Math.cos(angle),v=Math.sin(angle)
  const C=Math.cos(pose.pitch||0),S=Math.sin(pose.pitch||0)
  const point=(a,b,h)=>iso((a*C+h*S)*c-b*v,(a*C+h*S)*v+b*c,h*C-a*S)
  const near=c-v>=0?1:-1,front=c+v<0
  const reach=pose.reach
  const turn=pose.steer||0
  const travel=pose.roll??(liftBay-liftHome)*d
  const operator=employee(s,7)
  const driver=operator?.agent?null:operator
  const {size,year}=liftModel(s)
  const era=Math.floor((year-1950)/20),electric=era>=3
  const heavy=size===2
  const moving=(s.lift.progress||s.lift.withdraw)&&gear&&!s.lift.blocked&&!s.strike&&!s.incident&&driver
  const stripe=(a,b,h,u,w,z,color,width)=>line([...point(a,b,h),...point(u,w,z)],color,width)

  const back=liftRearAxle(liftModel(s))
  const {enamel,mast,hood,roof:roofHeight,length,rake,side:sideCover,grille,lid:roofPanel}=liftBodies[era]
  const rear=hood+(heavy?(electric?.09:.17):0)
  const [light,mid,dark]=enamel
  const finish=[
    gradient(-36,-12,39,-49,mid,light,'#fff6d3',mid),
    gradient(-38,-13,36,-30,dark,mid,light,mid),
    gradient(-30,-16,44,-12,dark,mid,dark)
  ]

  // Paint individual metal, rubber and glass surfaces in the plane of the moving vehicle.
  // Original tyres, seat and glass remain on every generation.
  function detail(crop,x,y,w,h) {
    if(era&&(crop===sideCover||crop===grille||crop===roofPanel)) {
      if(assets.staplermodelle.naturalWidth) atlasSprite(assets.staplermodelle,crop,x,y,w,h,1774,887)
    } else if(assets.staplerteile.naturalWidth) atlasSprite(assets.staplerteile,crop,x,y,w,h,1254,1254)
  }
  function panel(crop,a,b,h,w,d,side=false,opacity=1) {
    const [x,y]=point(a,b,h)
    const [u,v]=side?point(a+w,b,h):point(a,b+w,h)
    if(Math.abs(x-u)<1) return
    local(x,y,()=>{
      const [l,t]=point(a,b,h-d)
      ctx.transform((u-x)/unit,(v-y)/unit,(l-x)/unit,(t-y)/unit,0,0)
      ctx.globalAlpha*=opacity
      detail(crop,0,0,unit,unit)
    })
  }
  function lid(a,b,h,w,d,crop=roofPanel) {
    const [x,y]=point(a,b,h),[u,v]=point(a+w,b,h),[p,q]=point(a,b+d,h)
    local(x,y,()=>{
      ctx.transform((u-x)/unit,(v-y)/unit,(p-x)/unit,(q-y)/unit,0,0)
      detail(crop,0,0,unit,unit)
    })
  }

  // Round the counterweight, wheel guards and roof in plan view. Draw only the
  // exposed vertical faces, then the top, in the vehicle's current orientation.
  function shell(a,b,h,w,l,rise,palette,r=0) {
    const corners=[[a+r,b],[a+w-r,b],[a+w,b+r],[a+w,b+l-r],
      [a+w-r,b+l],[a+r,b+l],[a,b+l-r],[a,b+r]]
    const top=corners.map(([u,t])=>point(u,t,h+rise))
    const bottom=corners.map(([u,t])=>point(u,t,h))
    for(let i=0;i<8;i++) {
      const j=(i+1)%8
      if(top[i][0]<=top[j][0]+.001) continue
      poly([...bottom[i],...bottom[j],...top[j],...top[i]],palette[bottom[i][1]>bottom[j][1]?1:2],ink,1.15)
    }
    poly(top.flat(),palette[0],ink,1.15)
  }
  function tyre(a,side,track=.45) {
    const steer=a>0?turn:0
    const u=Math.cos(angle+steer),w=Math.sin(angle+steer)
    const b=side*track
    const r=(a>0?(electric?9.8:11.2):era===2?14.5:13)+(heavy?1.5:0)
    const [px,py]=point(a,b,r/unit)
    const spin=travel*unit/r
    const width=Math.abs(u-w)*dx/unit
    const outer=u+w
    const faceSide=u-w>=0?1:-1

    // At an end-on view the wheel faces collapse to lines. Keep the tread solid.
    if(width<.24) {
      rect(px-5,py-r-3,10,2*r+6,'#323440',ink,1,3)
      for(let j=-r;j<r;j+=4) line([px-4,py+j,px,py+j+1,px+4,py+j],'#565964',1.25)
    }
    for(let i=-4;i<=4;i++) {
      const j=i*faceSide
      local(px-outer*dx/unit*j,py+(u-w)*.5*j,()=>{
        ctx.transform(Math.max(.04,width),outer*.5*faceSide,0,1,0,0)
        dot(0,0,r,i===4?'#37394a':i%2?'#383844':'#242632',ink,1.1)
        if(i!==4) return
        ctx.rotate(spin)
        detail([100,12,430,440],-r,-r,r*2,r*2)
        if(electric) {
          dot(0,0,r*.58,era===4?'#dcebf6':dark,light,1.8)
          dot(0,0,r*.26,steel[2],'#80eee8',1.1)
        }
      })
    }
  }
  function forks() {
    const carriage=()=>{
      shell(-1.01,-.36,reach+.07,.07,.75,.49,steel)
      for(const b of [-.26,.2]) {
        stripe(-1.81,b,reach,-1.03,b,reach,ink,5.6)
        stripe(-1.79,b,reach+.036,-1.03,b,reach+.036,'#96acb7',2.7)
        stripe(-1.03,b,reach,-1.03,b,reach+.48,ink,5.6)
        stripe(-1.03,b,reach+.036,-1.03,b,reach+.47,steel[1],2.7)
      }
    }
    const cargo=()=>{
      const count=liftCargo(s)

      // During insertion the pallet stays at its world position, above the tines
      // and behind the mast. It follows the carriage only after the lift starts.
      if(pose.inserting&&!count) return local(...iso(-x,-y),()=>waitingPallet(s))
      if(!count) return
      const lot=liftCargoLot(s)||s,last=finalLiftPallet(s,lot,count)
      for(const b of [-.37,-.05,.27]) shell(-1.755,b,reach,.77,.1,.07,wood)
      shell(-1.755,-.385,reach+.07,.77,.77,.083,wood)
      local(...point(-1.37,0,reach+.157),()=>printedCarton(lot.product,count,last,angle,shell,lot.modelKey,pose.pitch))
    }
    if(!front) {
      carriage()
      cargo()
    }
    for(const b of [-.38,.29]) {
      const rail=b+.05
      shell(-.94,b,.12,.087,.1,mast-.09,darkSteel)
      stripe(-.9,rail,.16,-.9,rail,mast,'#a4bcc4',1.8)
      stripe(-.91,rail,.24,-.91,rail,mast,'#d7e5df',1.2)
      dot(...point(-.91,rail,mast),3.7,'#98a4a7',ink,1.2)
    }
    if(heavy) for(const b of [-.22,.22]) {
      pipe([...point(-.95,b,.19),...point(-.95,b,mast+.04)],3.3)
      stripe(-.99,b,.55,-.99,b,mast,light,1.3)
      dot(...point(-.95,b,mast),3.7,steel[0],ink,1.4)
    }
    stripe(-.91,-.33,mast,-.91,.34,mast,ink,3.8)
    if(era===4) {
      shell(-.99,-.33,mast,.16,.66,.12,finish,.04)
      stripe(-1,-.28,mast+.07,-1,.28,mast+.07,'#4efbff',2.4)
    }
    pipe([...point(-.91,.05,.23),...point(-.91,.05,1.89)],2)
    stripe(-.93,.05,reach+.3,-.93,.05,1.89,'#ffebbb',1.4)
    if(front) {
      carriage()
      cargo()
    }
  }
  // The earlier guards use straight steel uprights. The two electric bodies
  // have a raked frame and a shorter roof without moving the driver or forks.
  const frontPost=-.59+rake,backPost=.59-rake*.6
  function posts(side) {
    if(!size) return
    const edge=(x,h)=>point(x,side*(heavy?.5:.44),h)
    const low=.62,top=roofHeight
    if(heavy) {
      poly([...edge(-.62,low),...edge(.63,low),...edge(backPost,top),...edge(frontPost,top)],
        gradient(-18,-110,28,-34,'#4997a68a','#8ee3ea38','#1035529c'),ink,2.7)
      if(!electric) {
        panel([712,834,462,408],frontPost,side*.5,top,backPost-frontPost,top-low,true,.52)
        line([...edge(.24,top),...edge(.24,low)],ink,3.3)
      }
      line([...edge(frontPost+.07,top-.11),...edge(-.1,1.5)],'#cbffff99',3)
      const sill=electric?[...edge(-.55,.8),...edge(.1,.84),...edge(.54,1.26)]:[...edge(-.62,1.13),...edge(.63,1.13)]
      line(sill,ink,5)
      line(sill,light,1.8)
      line([...edge(.02,.94),...edge(.16,.94)],steel[0],2.7)
    }
    for(const a of [-.59,.59]) {
      const rail=[...edge(a,low),...edge(a<0?frontPost:backPost,top)]
      if(era===4&&a>0) rail.splice(0,2,...edge(.25,.65),...edge(.62,1.13),...edge(.62,1.73))
      const thickness=era===4&&a>0?10:electric?6:4.7
      line(rail,ink,thickness)
      line(rail,electric?light:'#667d84',thickness-2.8)
    }
  }
  const capHeight=roofHeight+(heavy&&!electric?.22:.1)
  function canopy() {
    const cap=[gradient(-33,-136,40,-96,light,'#fff8dd',mid),mid,dark]
    const radius=heavy?.6:.53
    if(heavy&&!electric) shell(-length-.03,-radius-.03,roofHeight,2*length+.06,2*radius+.06,.12,darkSteel,.08)
    shell(-length,-radius,capHeight-.1,2*length,2*radius,.1,cap,electric?.19:.08)
    lid(-length,-radius,capHeight,2*length,2*radius)
    if(front) for(const b of [-.35,.35]) {
      const lamp=point(-length,b,roofHeight-.05)
      dot(...lamp,4.3,'#33485b',ink,1)
      dot(...lamp,2.6,moving?'#fff6cd':'#abd3e3',null)
    }
    if(era===1) for(const b of [-.4,-.14,.14,.4]) stripe(-length+.06,b,capHeight,.57,b,capHeight,ink,2.3)
    if(electric) stripe(-length,-.39,roofHeight,-length,.39,roofHeight,'#beffff',3)
    if(era===4) {
      shell(-.28,-.48,capHeight,.24,.96,.095,darkSteel,.09)
      stripe(-.275,-.37,capHeight+.09,-.275,.37,capHeight+.09,'#7cffff',2.4)
    }
  }

  // Distinguish the fuel bottle, diesel stack and battery enclosures even without a roof.
  function powerUnit() {
    const z=heavy?1.18:1
    if(era===1) {
      const a=rear-.04
      for(const b of [-.25,.25]) stripe(a-.12,b,z,a,b,z+.17,darkSteel[2],6)
      const tank=[...point(a,-.42,z+.2),...point(a,.42,z+.2)]
      line(tank,ink,18)
      line(tank,gradient(...point(a,0,z+.41),...point(a,0,z),steel[0],steel[1],steel[2]),15)
      for(const b of [-.25,.25]) stripe(a,b,z+.38,a,b,z+.04,ink,2.6)
      dot(...point(a,.42*near,z+.2),5.4,steel[1],ink,1.2)
      dot(...point(a,.42*near,z+.2),2.6,red[1],ink,1)
    } else if(era===2) {
      const a=rear-.055,b=near*.39
      pipe([...point(a,b,z),...point(a,b,2.33),...point(a+.12,b,2.43)],3)
      stripe(a,b,z+.1,a,b,1.96,darkSteel[2],8)
      for(const h of [1.32,1.86]) stripe(a-.05,b,h,a+.05,b,h,steel[0],2)
    } else if(electric) {
      shell(.32,-.43,z,rear-.32,.86,.06,darkSteel,.12)
      for(const b of [-.28,-.14,0,.14,.28]) stripe(.4,b,z+.065,rear-.08,b,z+.065,steel[1],2.2)
      stripe(-.35,.51*near,.27,.25,.51*near,.27,'#70ffff',2.4)
      if(!size) {
        const mastX=era===4?.36:.52
        for(const b of [-.37,.37]) {
          stripe(rear,b,z,mastX,b,1.64,ink,6)
          stripe(rear,b,z,mastX,b,1.64,light,2.2)
        }
        stripe(mastX,-.37,1.64,mastX,.37,1.64,ink,5)
      }
    }
  }
  function seat() {
    shell(.15,-.35,.67,.15,.7,.54,darkSteel,.055)
    panel([735,20,410,431],front?.15:.3,-.35,1.23,.7,.55)
  }
  at(x,y,pose.z||0,()=>{
    floor(0,0,0,()=>{
      ctx.rotate(angle)
      rect(-42,-26,79,52,'#16263a48',null,0,11)
      rect(-37,-24,67,48,'#16263a36',null,0,10)

      // Keep the contact shadow inside the pallet footprint, clear of the mast.
      if(pose.loaded&&!pose.inserting) rect(-1.78*unit,-.41*unit,.77*unit,.77*unit,'#16263a35',null,0,5)
    })
    if(!front) forks()
    for(const a of [-liftAxle,back]) tyre(a,-near)
    shell(-.85,-.48,.2,hood+.81,.96,.46,finish,electric?.27:era===2?.06:.16)
    shell(-.49,-.39,.66,.78,.85,.08,darkSteel,.045)
    shell(.26,-.46,.64,hood-.26,.92,.35,electric?steel:finish,.15)
    if(heavy) {
      shell(.32,-.54,.48,rear-.32,1.08,.61,finish,.13)
      shell(.35,-.52,1.09,rear-.39,1.04,.09,darkSteel,.06)
      if(!front&&!electric) for(let j=0;j<5;j++) {
        const y=-.35+j*.145
        stripe(rear,y,.63,rear,y+.1,.9,ink,4.6)
        stripe(rear,y+.07,.63,rear,y+.17,.9,gold[1],3)
      }
    }
    if(!size&&!electric) {
      // The compact machine has a padded seat, grab rail and a rear beacon.
      stripe(.37,-.39,.95,.37,-.39,1.24,ink,3.6)
      stripe(.37,-.39,1.24,.37,.39,1.24,ink,3.6)
      stripe(.37,.39,1.24,.37,.39,.95,ink,3.6)
      stripe(.37,-.38,1.27,.37,.38,1.27,steel[1],1.2)
      if(!era) stripe(.65,-.27,.98,.65,-.27,1.5,ink,3)
    } else if(!era&&!heavy) {
      // The exhaust stays behind the driver's shoulders.
      pipe([...point(.47,-near*.28,.83),...point(.47,-near*.28,1.5),...point(.59,-near*.28,1.61)],2.3)
      stripe(.47,-near*.28,1.07,.47,-near*.28,1.38,ink,6)
    } else if(heavy) {
      // The safety glass stays behind the driver and the fork carriage on every heading.
      const edge=front?.55:-.55
      const top=front?backPost:frontPost
      poly([...point(edge,-.41,1.17),...point(edge,.41,1.17),...point(top,.41,roofHeight),
        ...point(top,-.41,roofHeight)],'#8bdeed54',ink,1.2)
      stripe(edge,-.34,1.45,top,.06,roofHeight-.08,'#dcfffdb3',2)
    }
    if(!front&&!heavy) {
      for(const b of [-.23,.23]) {
        stripe(rear,b-.065,.56,rear,b+.065,.56,ink,5.5)
        stripe(rear,b-.05,.56,rear,b+.05,.56,moving&&gear>0?'#fffbd9':'#ff4328',3)
        dot(...point(rear,b,.59),1.1,'#ffdfb6',null)
      }
    }
    panel(sideCover,-.7,.49*near,.66,1.32,.42,true)
    panel(sideCover,.31,(heavy?.54:.46)*near,heavy?1.08:.99,rear-.38,heavy?.46:.34,true)
    if(!front) panel(grille,rear,heavy?-.49:-.4,heavy?1.07:.96,heavy?.98:.8,heavy?.6:.47)
    if(!size&&!era) lid(.28,-.43,1,.49,.86)
    lid(-.39,-.33,.75,.54,.66,[735,20,410,431])

    // Form the mudguards in the same vertical planes as the rotating tyres.
    for(const a of [-liftAxle,back]) {
      const guard=[[-.31,.45],[-.23,.58],[-.12,.64],[.12,.64],[.23,.58],[.31,.45]]
        .flatMap(([offset,rise])=>point(a+offset,.525*near,rise-(a>0?.06:0)))
      line(guard,ink,5)
      line(guard,light,2.3)
      tyre(a,near)
      if(heavy&&a<0) tyre(a,near,.63)
    }
    posts(-near)
    if(front) seat()
    pipe([...point(-.74,.05,.62),...point(-.59,.05,.9)],1.8)
    local(...point(-.59,.05,.9),()=>{
      oval(0,0,9,4,null,ink,2)
      line([-7,-1,7,1],ink,1.8)
    })
    if(driver&&!evacuation(s)&&!(driver.pastime&&!s.lift.progress)) {
      local(...point(-.15,0,.74),()=>{
        limb([-2,1,-14*near,-2,-18*near,4],crew[driver.look][2],7)
        oval(-20*near,5,5,2.7,'#65412e',null)
      })
      const cue=sceneGesture(s,'pallet',driver)
      local(...point(-.15,0,.74),()=>local(0,.74*unit,()=>crewSprite(s,driver,0,0,-near,'drive',{reverse:gear>0&&!!moving,cue})))
    }
    if(!front) seat()
    posts(near)
    powerUnit()
    if(size) canopy()
    const beacon=size?point(.15,0,capHeight):electric?point(era===4?.36:.52,0,1.64):point(era?.37:.65,-.27,era?1.28:1.5)
    local(...beacon,()=>{
      const on=moving&&Math.sin(motionTime(s)*9)>.3
      if(on) dot(0,-5,13,'#ffd44b80',null)
      rect(-5,-9,10,9,gradient(-5,0,5,0,'#db5618',on?'#fff5b4':'#ffb629','#c5511b'),ink,1.5,4)
      dot(-2,-6,1.1,'#fff7cd',null)
      rect(-6,-2,12,3,'#344552',ink,1)
    })
    if(front) forks()
  })
}

// The near edge follows the roof, windscreen, bonnet and grille. The width and rise
// correct the different camera angles in the illustrations without stretching the wheels.
// Lamp centres after projection, in body pixels before the lane mirror. Two headlights and the near tail.
const classicSaloon={span:154,axles:[[247,580],[807,870]],radius:137,cross:.397,
  width:.89,rise:.93,profile:[326,245,640,348,704,542,1004,689],lamps:[29,6,61,-12,-71,-43]}

const streetFrames=[
  [{span:191,axles:[[125,195],[321,348]],radius:44,cross:.34,
    width:.93,rise:.9,profile:[160,50,270,131,288,221,395,314],lamps:[32,11,77,-14,-65,-43]},
   {span:191,axles:[[103,216],[295,358]],radius:49,cross:.32,
    width:.91,rise:.9,profile:[127,45,250,134,277,236,362,322],lamps:[35,8,79,-18,-62,-46]}],
  [{span:191,axles:[[104,598],[324,741]],radius:52,cross:.28,
    width:.81,rise:.86,profile:[107,457,235,514,315,628,377,701],lamps:[39,9,83,-12,-72,-40]},
   {span:191,axles:[[78,609],[288,748]],radius:52,cross:.27,
    width:.8,rise:.84,profile:[126,444,247,518,294,628,360,701],lamps:[40,11,84,-13,-68,-45]}],
  [{center:308,axles:[[75,995],[304,1157]],radius:54,cross:.40,beacons:[[215,809]]},
   {center:309,axles:[[117,1065],[293,1178]],radius:50,cross:.39,beacons:[[128,812],[210,790],[389,1013],[533,960]]}]
]
const streetRows=[
  [[0,0],[627,0]],[[0,394],[260,394],[300,413],[627,413]],
  [[0,750],[225,750],[278,798],[320,817],[627,817]],[[0,1254],[627,1254]]
]

function streetSprite(row,column) {
  vehicleFrame(assets.strassenverkehr,column,627,1254,streetRows[row],streetRows[row+1])
}

// Axles and crop bounds in the 1024 × 1536 original. Narrow gutters keep the aerials in their own row.
const compactFrames={
  beetle:{crop:[0,0,501,390],span:139,axles:[[66,217],[253,326]],radius:52,cross:.273,
    width:.78,rise:.92,profile:[107,61,217,108,228,183,300,248],lamps:[27,5,58,-13,-60,-46]},
  fins:{crop:[505,0,519,390],span:157,axles:[[581,220],[756,329]],radius:49,cross:.215,
    width:.72,rise:.86,profile:[594,63,708,113,713,191,804,263],lamps:[29,-1,71,-25,-72,-45]},
  compact1:{crop:[0,390,502,384],span:137,axles:[[49,615],[222,718]],radius:50,cross:.19,
    width:.7,rise:.79,profile:[62,424,181,475,199,576,286,651],lamps:[30,6,65,-13,-59,-42]},
  compact2:{crop:[505,390,519,384],span:143,axles:[[552,614],[722,715]],radius:53,cross:.178,
    width:.7,rise:.79,profile:[578,424,690,477,704,572,793,651],lamps:[32,5,69,-15,-58,-42]},
  compact3:{crop:[0,774,502,382],span:149,axles:[[47,1000],[229,1098]],radius:52,cross:.162,
    width:.7,rise:.78,profile:[64,808,183,862,212,961,297,1033],lamps:[36,5,73,-15,-61,-40]},
  compact4:{crop:[506,774,518,382],span:153,axles:[[547,1000],[720,1096]],radius:52,cross:.156,
    width:.7,rise:.78,profile:[571,811,688,869,711,962,794,1034],lamps:[39,5,77,-15,-60,-41]},
  compact5:{crop:[0,1156,502,380],span:155,axles:[[39,1377],[225,1476]],radius:52,cross:.134,
    width:.7,rise:.76,profile:[61,1193,180,1250,217,1343,285,1420],lamps:[40,5,77,-15,-63,-41]},
  compact7:{crop:[506,1156,518,380],span:159,axles:[[545,1380],[734,1478]],radius:51,cross:.129,
    width:.7,rise:.75,profile:[566,1193,689,1250,736,1350,795,1422],lamps:[38,6,81,-14,-65,-42]}
}

// The atlas stays in its original coordinate system even in the smaller offline WebP.
function atlasSprite(img,crop,x,y,w,h,originalWidth=1024,originalHeight=1536) {
  const [u,v,width,height]=crop,sx=(img.naturalWidth||img.width)/originalWidth,sy=(img.naturalHeight||img.height)/originalHeight
  ctx.drawImage(img,u*sx,v*sy,width*sx,height*sy,x,y,w,h)
}

// The cargo hold, rails and tyres each define their own ground line in the original illustration.
const transportFrames={
  ship:{crop:[0,0,752,509],anchor:[385,316],slope:.397,span:371},
  tug:{crop:[780,501,756,523],anchor:[1140,855],slope:.406,span:193},
  train:{crop:[780,0,756,500],anchor:[1164,444],slope:(448-326)/(1248-939),span:258},
  bike:{crop:[40,513,692,511],anchor:[376,942],slope:(923-767)/(553-190),span:132}
}
function transportSprite(name,details) {
  const img=assets.verkehrstechnik
  if(!img.naturalWidth) return
  const {crop,anchor,slope,span}=transportFrames[name]
  const scale=span/crop[2]
  local(0,0,()=>{
    ctx.transform(scale,scale*(dy/dx-slope),0,scale,0,0)
    ctx.translate(-anchor[0],-anchor[1])
    atlasSprite(img,crop,...crop,1536,1024)
    if(details) details()
  })
}

// The rounded contact shadow follows the wheelbase even when the sprite is mirrored.
function roadShadow(length,width) {
  floor(0,0,0,()=>{
    rect(-length/2,-width/2,length,width,'#18203640',null,0,17)
    rect(-length/2+7,-width/2+4,length-14,width-8,'#14152950',null,0,13)
  })
}

// The wheels set the longitudinal axis. Map each adjoining surface across the other
// road axis, keeping the shared edge fixed, including where the bonnet slopes down.
function carBody(frame,left,right,draw) {
  const {profile,cross,width,rise,radius}=frame
  const extent=right-left
  const side=[profile[0],profile[1]-extent,...profile,profile.at(-2),profile.at(-1)+extent]
  const acrossX=width-1
  const acrossY=cross+width*(wheelSlope(frame)-2*dy/dx/rise)

  // Each strip runs from a segment of the profile along the painted transverse
  // vector (1, -cross). Overlap the clips by a pixel to avoid antialiasing seams.
  const pad=radius*.03
  for(let i=0;i<side.length-2;i+=2) {
    const [x,y,a,b]=side.slice(i,i+4)
    const span=b-y+cross*(a-x)
    const u=(b-y)/span,v=(x-a)/span
    ctx.save()
    ctx.translate(x,y)
    ctx.transform(1+u*acrossX,u*acrossY,v*acrossX,1+v*acrossY,0,0)
    ctx.translate(-x,-y)
    path([x-pad,y-pad,right,y-(right-x)*cross-pad,right,b-(right-a)*cross+pad,a-pad,b+pad])
    ctx.clip()
    draw()
    ctx.restore()
  }

  // The door panels and both wheel centres retain the original side projection.
  path([left,side[1],...side,left,side.at(-1)])
  ctx.clip()
  draw()
}

// The lens travels in the body's depth layer. Only the small reusable light brushes need gradients.
function vehicleLamp(x,y,night,tail=false,size=1) {
  local(x,y,()=>{
    ctx.globalAlpha*=night
    if(size!==1) ctx.scale(size,size)
    cached(tail?'tail-lens':'head-lens',-23,-23,46,46,()=>{
      const r=tail?16:23
      const glow=ctx.createRadialGradient(0,0,0,0,0,r)
      glow.addColorStop(0,tail?'#ffb559':'#ffffff')
      glow.addColorStop(.14,tail?'#ff3925':'#fffad1')
      glow.addColorStop(.35,tail?'#ff180f9c':'#ffce619e')
      glow.addColorStop(1,tail?'#ee100000':'#ffb33800')
      dot(0,0,r,glow,null)
      dot(0,0,tail?1.8:3,tail?'#ffad79':'#fffffa',null)
    },2)
  })
}

// Project the light onto the lane before the depth pass, underneath tyres, pedestrians and kerbs.
function roadLight(x,y,vx,vy,night,reach,cycle=false) {
  if(!night||reducedDetail()) return
  floor(x,y,0,()=>{
    const k=vx&&vy?1/Math.hypot(vx,vy):1
    ctx.transform(vx*k,vy*k,-vy*k,vx*k,0,0)
    ctx.translate(reach,0)
    ctx.globalAlpha*=night
    if(cycle) ctx.scale(.7,.57)
    cached(cycle?'cycle-beam':'motor-beam',-4,-52,128,104,()=>{
      for(const offset of cycle?[0]:[-17,17]) local(55,offset,()=>{
        ctx.scale(1,cycle?.45:.54)
        const beam=ctx.createRadialGradient(-32,0,0,0,0,58)
        beam.addColorStop(0,'#fff6b8bf')
        beam.addColorStop(.45,'#ffec8670')
        beam.addColorStop(1,'#ffed9200')
        dot(0,0,58,beam,null)
      })
    },1)
  })
}

function motor(model,lane,spin,night=0) {
  if(coachModels[model]) return streetCoach(model,lane,spin,night)
  const compact=compactFrames[model],classic=model==='classic'
  const img=compact?assets.jahrgaenge:classic?assets.limousine:assets.strassenverkehr
  if(!img.naturalWidth) return
  const row=Number(model!=='saloon'),column=row?Number(model==='sport'):lane
  const frame=compact||(classic?classicSaloon:streetFrames[row][column])
  const {span,axles,radius,width,profile}=frame
  const left=compact?frame.crop[0]:0,right=compact?left+frame.crop[2]:classic?1448:627
  const nose=profile.at(-2)
  const scale=span/(nose-left+width*(right-nose))
  const track=.51
  const key='motor-'+model+'-'+column

  // Cache the body and its contact shadows together. Light and wheel spin vary independently.
  cached(key,-98,-124,196,176,()=>{
    const base=(axles[1][0]-axles[0][0])*scale*unit/dx
    const tyre=radius*scale
    roadShadow(base+tyre*2.35,track*2*unit)
    floor(0,0,0,()=>{
      for(const x of [-base/2,base/2]) oval(x,track*unit,tyre*.42,tyre*.22,'#1716238c',null)
    })
    alignVehicle(frame,scale,track)
    carBody(frame,left,right,()=>{
      if(compact) atlasSprite(img,frame.crop,...frame.crop)
      else if(classic) ctx.drawImage(img,0,0,1448,1086)
      else streetSprite(row,column)
    })
  },compactGraphics?2:2.5)
  if(night) {
    const [x,y,a,b,u,v]=frame.lamps
    vehicleLamp(x,y,night)
    vehicleLamp(a,b,night)
    vehicleLamp(u,v,night,true,.74)
  }
  alignVehicle(frame,scale,track)
  hubBolts(frame,spin)
  return frame
}

// The long side of each housing is perpendicular to its lane. Mirror the whole assembly on the other road.
const lightColors={red:'#ff3925',amber:'#ffb500',green:'#00f68b'}
function signalGlow(x,y,r,color,alpha) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color+alpha)
  g.addColorStop(.42,color+'64')
  g.addColorStop(1,color+'00')
  dot(x,y,r,g,null)
}

// Project one short curved visor along the lane normal, using the same profile on both faces.
function signalVisors(side,h,color,levels=[-16,0,16]) {
  const rim=[],base=[],reach=side*7.5
  for(let i=0;i<=16;i++) {
    const angle=(i-8)*Math.PI/16,u=8*Math.sin(angle),crown=Math.cos(angle)
    const v=-4.5-4.8*crown-u*.5
    base.push((u+side*2.6)*dx/unit,v+side*1.3)
    rim.unshift((u+side*2.6+reach)*dx/unit,v+side*1.3+reach*.29-1.3)
  }
  for(const y of levels) local(0,y,()=>{
    const enamel=gradient(0,-10,0,3,'#859da5','#405966','#263d49')
    if(side>0) poly([...base.slice(16),...rim.slice(0,18)],'#1b303a',ink,.95)
    poly([...base,...rim],enamel,ink,1.15)
    line(rim,'#132631',1.1)
    if(y===h) line(rim.slice(10),color,1.15)
    line(base.slice(8,20),'#a6bac0',.85)
  })
}

function signalHead(signal,rear,led=false) {
  const color=lightColors[signal],h=signal==='red'?-16:signal==='green'?16:0

  // From behind, the beam leaves the hoods towards approaching drivers. The back plate stays opaque.
  if(rear) {
    local(-8,h-1,()=>{
      ctx.rotate(.43)
      ctx.scale(1,.62)
      signalGlow(-15,0,45,color,'ef')
    })
    signalVisors(-1,h,color)
  }

  // Enamel top, shaded side and a brass seam around the cast housing.
  poly([-12.65,-22.3,8.15,-34.3,12.65,-31.7,-8.15,-19.7],'#75909b',ink,1.6)
  poly([-12.65,-22.3,-8.15,-19.7,-8.15,34.3,-12.65,31.7],'#344f5b',ink,1.6)
  line([-11,-20,-11,31],'#879da6',1)
  local(2.25,1.3,()=>{
    ctx.transform(dx/unit,-.5,0,1,0,0)
    rect(-12,-27,24,54,led?'#282d38':rear?'#405b63':'#344e56',ink,1.8,4)
    rect(-9.5,-24.5,19,49,rear?'#324950':'#20313a',ink,1.2,3)
    if(rear) {
      for(const y of [-21,21]) for(const x of [-6.5,6.5]) dot(x,y,1.15,'#afc0bb',ink,.65)
      for(const y of [-14,-10,-6,6,10,14]) line([-5,y,5,y],'#1b303a',2)
      rect(-6,-2,12,4,'#e5af55',ink,.75,1)
      return
    }
    for(const [y,tint] of [[-16,'#632d34'],[0,'#614a24'],[16,'#154b45']]) {
      const lit=y===h
      dot(0,y,7.5,'#10252c',ink,1.2)
      dot(0,y,6.1,lit?color:gradient(-4,y-4,2,y+5,tint,'#13232b'),null)
      if(lit) {
        signalGlow(0,y,17,color,'be')
        dot(0,y,4.6,gradient(0,y-5,0,y+6,'#ffffce',color),null)
        dot(-1.5,y-2,1.9,'#ffffff',null)
      }

      // Recessed diodes replace the single bulb.
      if(led) for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) dot(i*2.7,y+j*2.7,.82,lit?'#fffbd9':'#24303668',null)
    }
  })
  if(rear) signalGlow(-15,h-4,18,color,'f2')
  else signalVisors(1,h,color)
}

// The pole stands clear of both paths. Turn the whole three-way bracket by a quarter
// turn at each corner. The two shorter heads face people waiting across the road.
const signalTop=2.58
function junctionPost(sx,sy) {
  const offset=pathWidth/2+.24
  const x=footways.find(path=>path.vertical&&path.side===sx).fixed+sx*offset
  const y=footways.find(path=>!path.vertical&&path.side===sy).fixed+sy*offset
  const vertical=sx===sy,side=vertical?sy:sx
  function mount(walk,axis,dir,radius,shift=0) {
    const [u,v]=axis?iso(shift,dir*radius):iso(dir*radius,shift)
    const scale=walk ? .5 : .68,half=(walk?18.7:27)*scale
    return {walk,vertical:axis,dir,u,v,scale,half}
  }

  // The return arm bends around the pole. All three sockets are 0.26 tiles from its centre.
  const heads=[
    mount(false,vertical,side,.26),
    mount(true,vertical,-side,.26),
    mount(true,!vertical,vertical?-sx:-sy,.21,-side*.15)
  ]
  return {x,y,vertical,side,heads:heads.sort((a,b)=>a.v-b.v)}
}
const junctionPosts=[junctionPost(-1,1),junctionPost(1,-1),junctionPost(-1,-1),junctionPost(1,1)]

function drawSignalHead(head,t,led) {
  const {walk,vertical,dir,u,v,scale,half}=head
  const rear=dir<0
  local(u,v+half,()=>{
    ctx.scale(vertical?-scale:scale,scale)
    if(walk) {
      const green=walkSignal(t,vertical)
      cached('crossing-head-'+rear+'-'+green,-44,-38,70,72,()=>crossingHead(rear,green),2)
    } else {
      const signal=signalAt(t,vertical)
      cached('signal-'+dir+'-'+signal+'-'+led,-80,-70,116,132,()=>signalHead(signal,rear,led),2)
    }
  })
}

function signalPost(heads,t,led) {
  const top=-signalTop*unit
  oval(0,0,10,4,'#18243155',null)
  oval(0,-2,6,3.3,'#46555c',ink,1.3)
  line([0,-3,0,top-9],ink,5.6)
  line([0,-4,0,top-9],'#758689',3.6)
  line([-1,-5,-1,top-9],'#d3d9ce',1.25)
  oval(0,top-9,2.4,1.15,'#afc4bb',ink,.8)
  rect(-4,-15,8,11,'#364551',ink,1,1)
  line([-3,-12,3,-12],'#ffd464',2)
  line([-3,-8,3,-8],'#ffd464',2)
  rect(-4,-43,8,11,'#ffb631',ink,1.35,2)
  dot(0,-38,1.75,'#ffe7bc',ink,.85)

  // A pair of short curved steel stays meets each housing at its top and bottom.
  local(0,top,()=>{
    for(const {u,v,half} of heads) for(const side of [-1,1]) {
      const h=side<0?0:half*2
      const d=side*3.2
      ctx.beginPath()
      ctx.moveTo(0,h+d)
      ctx.lineTo(u*.75,h+d+v*.75)
      ctx.quadraticCurveTo(u,h+d+v,u,h+v-side*2)
      ctx.strokeStyle=ink
      ctx.lineWidth=3.25
      ctx.stroke()
      ctx.strokeStyle='#78918f'
      ctx.lineWidth=1.35
      ctx.stroke()
    }
    for(const head of heads) drawSignalHead(head,t,led)
  })
}

function junctionLights(t,enqueue,led=false) {
  if(!inDistrictView(crossroads.x,crossroads.y,350)) return
  for(const {x,y,vertical,side,heads} of junctionPosts) {
    const stop=vertical?crossroads.y+side*crossroads.d:crossroads.x+side*crossroads.w
    if(vertical) tile(side<0?16.1:17.56,stop,.02,1.31,.1,'#fff2ca',null)
    else tile(stop,side<0?16.56:15.1,.02,.1,1.31,'#fff2ca',null)
    enqueue(x+y,()=>at(x,y,0,()=>signalPost(heads,t,led)))
  }
}

// One cycle track per kerb. Short arrows follow the same signed axis as each rider.
function cycleLane() {
  const {x0,x1,y0,y1}=camera.tiles
  const [left,right]=crossingBounds(false),[top,bottom]=crossingBounds(true)
  if(x0<right&&x1>left&&y0<bottom&&y1>top) tile(left,top,0,right-left,bottom-top,'#757783',null)
  for(let lane=2;lane<streetLanes.length;lane++) {
    const {vertical,fixed,dir}=streetLanes[lane]
    const edge=fixed-pathWidth/2
    if((vertical?x1:y1)<edge||(vertical?x0:y0)>edge+pathWidth) continue
    const start=vertical?y0:x0,end=vertical?y1:x1
    const [low,high]=crossingBounds(vertical)
    floor(vertical?edge:0,vertical?0:edge,.012,()=>{
      if(vertical) ctx.transform(0,1,1,0,0,0)
      const width=pathWidth*unit
      for(const [a,b] of [[start,Math.min(end,low)],[Math.max(start,high),end]]) {
        if(a>=b) continue
        rect(a*unit,0,(b-a)*unit,width,'#b87656','#f3d9a6',1.3)
        for(let i=Math.ceil((a+.5)/6)*6;i<b-.5;i+=6) local(i*unit,width/2,()=>{
          ctx.scale(dir,1)
          poly([-13,-2,2,-2,2,-6,14,0,2,6,2,2,-13,2],'#ffe9c1',null)
        })
      }
      const step=(high-low)/8
      if(start<high&&end>low) for(let i=0;i<8;i++) rect((low+i*step+.06)*unit,0,.34*unit,width,'#c781639f',null)
    })
  }
}

function traffic(t,period,enqueue,s,night=0) {
  cycleLane()
  junctionLights(t,enqueue,period>=2005)
  const saved=s.network.traffic
  const road=saved?.seconds===t?saved:initialTraffic(t,period>=1980,roadOccupants(s),s.month)
  pavementScene(t,road,enqueue)
  const pools=night&&!reducedDetail()
  for(const car of road.cars) {
    const {x,y}=streetBody(car,period>=1980)
    if(!inDistrictView(x,y,pools?190:112)) continue
    const {vertical,dir}=streetLanes[car.lane]
    const cycle=car.lane>=2
    if(pools) roadLight(x,y,vertical?0:dir,vertical?dir:0,night,streetLength(car,period>=1980)*unit/2,cycle)
    enqueue(depthAt(x,y),()=>at(x,y,0,()=>{
      streetPassenger(car,x,y,t,period)
      ctx.scale(vertical?-dir:dir,1)
      if(cycle) return car.scooter?electricScooter(car,night):cyclist(car.p,period,dir,night)
      motor(car.model??streetModel(s.month,car.lane*2),car.lane,car.p*unit/14,night)
    }))
  }
}

// Use the original illustration coordinates for both the full sprites and the portable WebP.
const safetyFrames={
  extinguisher:[50,580,260,434,34],kit:[370,605,292,400,43],aed:[730,640,324,358,44],helmet:[1119,600,400,410,58]
}
function drawSafetyGear(type,rot) {
  const img=assets.rettungsdienst
  if(!img.naturalWidth) return
  const [x,y,w,h,span]=safetyFrames[type],scale=span/w
  if(rot) ctx.scale(-1,1)
  ctx.drawImage(img,x*img.width/1536,y*img.height/1024,w*img.width/1536,h*img.height/1024,-span/2,-h*scale+3,span,h*scale)
}

const ambulanceFrames=[
  {center:389,axles:[[102,242],[377,439]],radius:66,cross:.23,beacons:[[448,66]]},
  {center:366,axles:[[60,296],[326,488]],radius:65,cross:.34,beacons:[[332,54],[444,30],[487,191],[655,151]]}
]
function ambulance(s,age,body) {
  const img=assets.rettungsdienst
  if(!img.naturalWidth) return
  const {x,y,w,d}=body,modern=Number(year(s)>=1980),frame=ambulanceFrames[modern]
  at(x,y,0,()=>{
    at(-.37,0,0,()=>roadShadow(w*unit*1.49,d*unit*1.65))
    alignVehicle(frame,196/768,.55)
    vehicleFrame(img,modern,768,1024,[[0,0],[768,0]],[[0,570],[768,570]])
    emergencyLights(frame,age,body)
  })
  hitBox('safety',x,y,-.6,190,154,'Rettungsdienst',s.lastAccident.kind)
}
function emergencyLights(frame,age,body) {
  hubBolts(frame,body.x*3)
  for(const [i,[u,v]] of frame.beacons.entries()) {
    if(Math.sin(age*15+i*Math.PI)>.1) {
      signalGlow(u,v,60,'#4eaeff','eb')
      dot(u,v,10,'#edffff',null)
    }
  }
}

// The emergency crew arrives through the side gate with a rotating beacon and a ladder.
function fireEngine(s,fire,body) {
  const {age,walk:progress}=fire
  const x=body.x-1.83,y=body.y-.7
  at(body.x,body.y,0,()=>{
    at(-.18,0,0,()=>roadShadow(body.w*unit*1.84,body.d*unit*1.85))
    if(!assets.strassenverkehr.naturalWidth) return
    const column=Number(year(s)>=1980),frame=streetFrames[2][column]
    alignVehicle(frame,230/627,.63)
    streetSprite(2,column)
    emergencyLights(frame,age,body)
  })
  if(age>5) {
    const fx=7.65-2*progress
    person(8,fx,12,motionTime(s),-1,progress<1?'walk':'work',progress*23,.65,0,0,true)
    const start=iso(fx,12,.87)
    line([...iso(x+1.4,y+1.48,.3),...iso(fx+1,12.3,.04),...start],'#af451e',4)
    suppressionJet(fire,...start)
  }
}
