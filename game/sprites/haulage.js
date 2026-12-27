'use strict'

// Like the two-axle fleet, each truck has two straight and two turning views.
// For the tricycle the front hub is projected onto the track of the visible rear wheel.
const oldHaulage={
  light:{
    front:{crop:[35,75,366,314],center:218,axles:[[120,282],[280,373]],cross:.48,radius:39,
      width:145,top:101,bottom:40,bed:[[152,173]],rail:[57,151,186,228,203,225,209,170,237,136],lamps:[51,7,51,7]},
    rear:{crop:[44,411,370,350],center:224,axles:[[80,628],[207,702]],cross:.42,radius:37,
      width:147,top:107,bottom:41,bed:[[259,611]],rail:[137,576,270,654,389,595],lamps:[29,8,66,-16]},
    side:{crop:[22,818,402,280],width:143,top:78,bottom:29,bed:[[309,943]],rail:[218,953,398,953],lamps:[-62,0,65,3]},
    tail:{crop:[103,1144,233,369],width:73,top:84,bottom:44,bed:[[219,1360]],rail:[125,1383,307,1383],lamps:[-21,23,21,23]}
  },
  heavy:{
    front:{crop:[454,10,542,392],center:723,axles:[[527,211],[582,244],[769,353]],cross:.46,radius:43,
      width:190,top:121,bottom:50,bed:[[562,99],[628,142],[693,185]],rail:[482,89,677,211,689,211,700,160,717,116,752,105],lamps:[44,8,86,-13]},
    rear:{crop:[444,403,543,381],center:712,axles:[[518,579],[665,673],[729,717]],cross:.46,radius:43,
      width:190,top:122,bottom:55,bed:[[682,547],[753,593],[829,642]],rail:[607,536,814,676,952,619],lamps:[43,18,85,-9]},
    side:{crop:[445,802,566,287],width:191,top:78,bottom:30,bed:[[751,928],[845,928],[934,928]],rail:[707,947,993,947],lamps:[-89,-5,89,-1]},
    tail:{crop:[566,1124,271,398],width:84,top:96,bottom:60,bed:[[697,1303],[697,1351],[697,1401]],rail:[590,1385,808,1385],lamps:[-24,28,24,28]}
  }
}
const recentHaulage={
  light:{
    front:{crop:[24,47,401,344],center:225,axles:[[114,263],[292,365]],cross:.48,radius:40,
      width:148,top:104,bottom:40,bed:[[148,149]],rail:[49,109,203,209,213,205,224,114,245,102],lamps:[48,7,53,4]},
    rear:{crop:[52,404,379,365],center:241,axles:[[72,624],[210,719]],cross:.43,radius:39,
      width:145,top:102,bottom:44,bed:[[275,605]],rail:[136,566,282,658,413,600],lamps:[27,11,69,-12]},
    side:{crop:[17,817,408,292],width:144,top:82,bottom:30,bed:[[306,958]],rail:[196,962,406,962],lamps:[-64,-2,64,5]},
    tail:{crop:[111,1155,236,362],width:74,top:84,bottom:44,bed:[[231,1343]],rail:[134,1365,326,1365],lamps:[-21,23,21,23]}
  },
  heavy:{
    front:{crop:[468,9,533,383],center:733,axles:[[556,211],[609,246],[763,338]],cross:.45,radius:44,
      width:189,top:125,bottom:52,bed:[[568,93],[635,132],[701,173]],rail:[492,82,717,220,736,211,742,135,754,100],lamps:[42,12,83,-12]},
    rear:{crop:[472,395,524,390],center:730,axles:[[545,591],[704,684],[757,727]],cross:.42,radius:42,
      width:186,top:125,bottom:54,bed:[[677,538],[762,584],[847,628]],rail:[574,531,828,671,967,620],lamps:[36,20,81,-6]},
    side:{crop:[451,800,557,297],width:189,top:78,bottom:30,bed:[[687,933],[805,933],[923,933]],rail:[619,950,985,950],lamps:[-87,-6,86,-1]},
    tail:{crop:[557,1134,300,382],width:89,top:97,bottom:60,bed:[[706,1279],[706,1327],[706,1375]],rail:[581,1356,822,1356],lamps:[-24,26,24,26]}
  }
}

function openFleetFrame(model,pose) {
  const sheets=model.year<1990?oldHaulage:recentHaulage
  const views=model.size?sheets.heavy:sheets.light
  if(pose.turn) return pose.turn>0?views.side:views.tail
  return (pose.vx||pose.vy)<0?views.rear:views.front
}
function openFleetAtlas(model) {
  return model.year<1990?assets.werkflotte:assets.fernverkehr
}

// The yard uses the front view reflected onto the other road axis. The low rail
// and the cab occlude the cases. Each painted bed is specified by three corners.
const shippingDecks=[
  [
    {art:'kleinlaster',frame:fleetSheets[0].front,span:174,deck:[65,141,203,70,202,234],rail:[53,132,195,234,222,230,240,154,281,140]},
    {art:'werklaster',frame:fleetSheets[1].front,span:204,deck:[88,139,255,52,331,281],rail:[75,123,342,274,350,240,360,196,429,172]},
    {frame:oldHaulage.heavy.front,span:215,deck:[489,98,619,43,683,217]}
  ],
  [
    {frame:cabOverSheets[0].front,span:153,deck:[67,115,157,65,192,209]},
    {frame:cabOverSheets[1].front,span:178,deck:[549,86,642,44,750,239]},
    {frame:recentHaulage.heavy.front,span:208,deck:[499,92,622,43,717,226]}
  ]
]
function shippingDeck(model) {return shippingDecks[Number(model.year>=1990)][model.size]}

// The hook and the centre line of the illustrated flatbed use the same height above the road.
function truckDeckHeight(model=foundingMotor) {return [.64,.7,.77][model.size]}

function openTruck(model,load) {
  const {art,frame,deck,span,rail=frame.rail}=shippingDeck(model)
  const img=art?assets[art]:model.size===2?openFleetAtlas(model):assets.frontlenker
  if(!img.naturalWidth) return
  const sheet=fleetSheets[model.size]
  const scale=span/(frame.crop?.[2]||sheet.width)
  const [x,y,a,b,c,d]=deck
  alignVehicle(frame,scale,-truckDeckHeight(model),[(x+a)/2,(y+b)/2])
  const painted=paintedTruck(img,model.year)
  if(art) {
    const w=painted.naturalWidth||painted.width,h=painted.naturalHeight||painted.height
    ctx.drawImage(painted,0,h/2,w/2,h/2,0,0,sheet.width,sheet.height)
  } else atlasSprite(painted,frame.crop,...frame.crop)
  if(!load.n) return
  clipBed(rail)

  // Fit the manifest to the open planks, with the back row drawn first.
  const point=(u,v,h)=>[x+(a-x)*u+(c-x)*v,y+(b-y)*u+(d-y)*v-h]
  const height=21/scale
  const cases=truckCases(load).map((id,i)=>({id,u:(2-i%3)/3,v:Math.floor(i/3)/3}))
  cases.sort((a,b)=>point(a.u,a.v,0)[1]-point(b.u,b.v,0)[1])
  for(const {id,u,v} of cases) {
    const [paper,base,shade]=truckInk(id)
    const p=(a,b,z=0)=>point(u+a*.32,v+b*.32,z*height)
    poly([...p(0,0),...p(0,1),...p(0,1,1),...p(0,0,1)],base,ink,1.1/scale)
    poly([...p(0,1),...p(1,1),...p(1,1,1),...p(0,1,1)],shade,ink,1.1/scale)
    poly([...p(0,0,1),...p(0,1,1),...p(1,1,1),...p(1,0,1)],paper,ink,1.1/scale)
    for(const k of [.17,.83]) line([...p(k,0,1),...p(k,1,1),...p(k,1)],'#fff1b1',1.6/scale)
    local(...p(.5,.5,1),()=>{
      ctx.scale(1/scale,1/scale)
      if(id===2) rosette(4)
      else rect(-5,-3,10,6,'#fff9e0',ink,.8,1)
    })
  }
}
