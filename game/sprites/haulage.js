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
    front:{crop:[468,9,533,383],center:733,axles:[[551,219],[601,252],[761,338]],cross:.45,radius:44,
      width:189,top:125,bottom:52,bed:[[568,93],[635,132],[701,173]],rail:[492,82,717,220,736,211,742,135,754,100],lamps:[42,12,83,-12]},
    rear:{crop:[472,395,524,390],center:730,axles:[[542,600],[699,692],[757,727]],cross:.42,radius:42,
      width:186,top:125,bottom:54,bed:[[677,538],[762,584],[847,628]],rail:[574,531,828,671,967,620],lamps:[36,20,81,-6]},
    side:{crop:[451,800,557,297],width:189,top:78,bottom:30,bed:[[687,933],[805,933],[923,933]],rail:[619,950,985,950],lamps:[-87,-6,86,-1]},
    tail:{crop:[557,1134,300,382],width:89,top:97,bottom:60,bed:[[706,1279],[706,1327],[706,1375]],rail:[581,1356,822,1356],lamps:[-24,26,24,26]}
  }
}

// Measurements in the original square paintings. For the tricycle, project the central
// front hub to the near tyre track. Deck corners run from the near rear post to the
// far rear post and the cab. The nose gives the near corner and the slope of
// the grille. The rail masks the cargo behind each cab and drop side. As on
// the original trucks, lamps are the two lens centres in the projected view.
const truckSeries={
  1960:{pickup:{crop:[425,58,385,335],mask:[423,50,820,50,820,395,444,395,444,232,423,229],
      axles:[[500,270],[613,344]],radius:43,
      nose:[645,.31],deck:[442,119,553,72,568,203],rail:[434,115,562,205,578,194,587,151,626,119]},fleet:[
    {front:{crop:[65,48,271,260],lamps:[34,-15,55,-27],axles:[[116,210],[229,286]],radius:34,
      nose:[212,.27],deck:[78,101,156,62,165,164],rail:[74,100,163,165,180,158,188,115,214,99]},
     rear:{crop:[69,334,265,273],lamps:[25,-6,54,-22],axles:[[96,491],[172,564]],radius:35,rail:[128,438,234,517,323,477]},
     side:{crop:[47,639,296,225],rail:[190,743,331]},tail:{crop:[93,901,195,328],bed:[1008,1112]}},
    {front:{crop:[424,23,320,284],lamps:[28,-6,79,-35],axles:[[478,183],[594,262]],radius:39,
      nose:[615,.25],deck:[436,76,534,35,553,159],rail:[428,69,548,154,555,153,560,112,570,91,590,79,618,68,648,49]},
     rear:{crop:[403,319,336,304],lamps:[33,3,75,-22],axles:[[456,514],[570,577]],radius:40,rail:[486,433,613,521,723,478]},
     side:{crop:[379,633,362,227],rail:[534,730,731]},tail:{crop:[442,890,220,339],bed:[995,1105]}},
    {front:{crop:[809,20,412,299],lamps:[40,8,84,-16],axles:[[856,167],[905,197],[1044,275]],radius:38,
      nose:[1116,.24],deck:[823,70,925,33,980,170],rail:[816,68,980,171,989,165,995,105,1039,81]},
     rear:{crop:[793,322,415,307],lamps:[48,13,84,-6],axles:[[831,469],[962,552],[1016,582]],radius:39,rail:[898,428,1088,542,1195,496]},
     side:{crop:[772,639,465,223],rail:[974,731,1219]},tail:{crop:[860,888,234,341],bed:[980,1100]}}
  ]},
  1970:{pickup:{crop:[842,63,397,339],axles:[[908,269],[1030,358]],radius:43,
      nose:[1068,.33],deck:[859,125,966,79,983,208],rail:[849,121,979,211,990,204,1001,153,1034,126]},fleet:[
    {front:{crop:[54,45,274,274],lamps:[23,-13,54,-29],axles:[[104,220],[229,295]],radius:36,
      nose:[205,.27],deck:[68,87,150,56,151,143],rail:[62,84,150,143,161,139,164,101,202,79]},
     rear:{crop:[48,345,297,288],lamps:[24,3,53,-12],axles:[[103,522],[179,591]],radius:35,rail:[128,459,245,524,331,487]},
     side:{crop:[29,675,324,234],rail:[191,780,334]},tail:{crop:[105,937,184,291],bed:[1026,1110]}},
    {front:{crop:[394,34,340,280],lamps:[38,2,75,-20],axles:[[451,201],[573,268]],radius:40,
      nose:[605,.28],deck:[411,81,510,45,539,156],rail:[403,78,536,160,543,154,549,117,564,103,590,86,612,77,633,58]},
     rear:{crop:[405,330,347,316],lamps:[30,4,76,-20],axles:[[455,533],[572,598]],radius:41,rail:[483,455,630,535,737,490]},
     side:{crop:[386,670,363,238],rail:[532,782,737]},tail:{crop:[465,930,220,299],bed:[1017,1109]}},
    {front:{crop:[786,28,423,300],lamps:[38,6,83,-19],axles:[[838,189],[888,218],[1010,282]],radius:40,
      nose:[1055,.295],deck:[802,76,900,40,978,174],rail:[791,73,977,177,987,167,998,102,1052,82]},
     rear:{crop:[792,323,418,335],lamps:[40,16,83,-2],mask:[785,318,970,318,970,330,1230,330,1230,680,785,680],
      axles:[[844,530],[946,579],[1002,610]],radius:38,rail:[882,458,1074,566,1193,502]},
     side:{crop:[772,659,458,250],rail:[928,772,1213]},tail:{crop:[883,918,237,313],bed:[1013,1101]}}
  ]},
  1980:{pickup:{crop:[9,464,417,346],mask:[2,455,398,455,398,610,434,610,434,821,2,821],
      axles:[[75,661],[234,761]],radius:43,
      nose:[257,.29],deck:[24,525,136,481,143,605],rail:[15,522,138,609,154,605,168,550,207,528]},fleet:[
    {front:{crop:[38,50,287,272],lamps:[35,-11,56,-23],axles:[[89,222],[210,300]],radius:36,
      nose:[230,.29],deck:[52,96,134,63,151,164],rail:[46,93,144,165,153,152,166,91,197,74]},
     rear:{crop:[48,338,285,291],lamps:[20,-1,52,-21],axles:[[100,515],[154,586]],radius:34,rail:[117,461,223,532,320,498]},
     side:{crop:[31,669,297,227],rail:[179,772,309]},tail:{crop:[82,921,197,304],bed:[1016,1092]}},
    {front:{crop:[372,25,365,295],lamps:[41,1,76,-21],axles:[[431,202],[563,275]],radius:40,
      nose:[609,.26],deck:[383,75,495,36,508,152],rail:[375,70,508,157,515,148,525,100,542,85,564,72,610,60,633,51]},
     rear:{crop:[376,325,359,313],lamps:[32,1,76,-26],axles:[[426,518],[536,590]],radius:40,rail:[463,443,602,533,718,495]},
     side:{crop:[354,669,387,222],rail:[523,769,724]},tail:{crop:[432,912,244,314],bed:[1003,1090]}},
    {front:{crop:[768,19,472,310],lamps:[46,27,85,3],mask:[740,0,1248,0,1248,331,990,331,990,318,740,318],
      axles:[[824,186],[868,213],[1025,281]],radius:39,
      nose:[1114,.26],deck:[781,69,899,31,970,180],rail:[775,68,972,184,985,173,999,73,1041,58]},
     rear:{crop:[763,320,458,333],lamps:[39,15,81,-12],mask:[740,313,990,313,990,331,1248,331,1248,656,1000,656,1000,656,740,656],
      axles:[[816,511],[929,578],[983,603]],radius:39,rail:[872,447,1075,558,1202,515]},
     side:{crop:[761,654,482,239],rail:[971,768,1222]},tail:{crop:[849,898,261,328],bed:[994,1093]}}
  ]},
  2000:{pickup:{crop:[838,473,406,334],axles:[[899,667],[1045,759]],radius:43,
      nose:[1080,.28],deck:[855,533,964,490,969,613],rail:[847,528,965,615,978,602,993,532,1021,512]},fleet:[
    {front:{crop:[55,46,274,264],lamps:[32,-7,57,-22],axles:[[101,217],[225,279]],radius:33,
      nose:[225,.25],deck:[68,124,136,100,154,168],rail:[62,119,157,167,158,109,176,77]},
     rear:{crop:[58,342,276,276],lamps:[24.5,-3,56.5,-22.5],axles:[[103,533],[188,578]],radius:36,rail:[146,458,232,506,320,480]},
     side:{crop:[31,667,299,218],rail:[197,768,317]},tail:{crop:[80,936,195,292],bed:[1043,1107]}},
    {front:{crop:[385,59,349,251],lamps:[39,0,82,-24],axles:[[439,196],[588,270]],radius:37,
      nose:[618,.26],deck:[401,103,488,73,520,166],rail:[393,97,521,168,527,135,535,103,548,85,583,67,630,58]},
     rear:{crop:[390,342,339,276],lamps:[37,11,79,-15],axles:[[445,520],[572,578]],radius:35,rail:[478,457,615,515,714,484]},
     side:{crop:[358,673,374,213],rail:[523,769,716]},tail:{crop:[424,929,233,299],bed:[1022,1107]}},
    {front:{crop:[770,7,445,303],lamps:[44,20,91,-6],mask:[740,0,1248,0,1248,312,988,312,988,294,740,294],
      axles:[[821,185],[864,206],[1024,268]],radius:34,
      nose:[1082,.24],deck:[786,98,878,66,975,184],rail:[779,91,976,182,988,172,996,65,1013,34]},
     rear:{crop:[787,297,429,337],lamps:[47,22,83,1],mask:[740,289,988,289,988,312,1248,312,1248,636,970,636,970,617,740,617],
      axles:[[844,519],[971,571],[1025,595]],radius:33,rail:[891,452,1089,536,1200,496]},
     side:{crop:[762,620,475,266],mask:[740,612,970,612,970,636,1248,636,1248,899,740,899],
      rail:[935,769,1218]},tail:{crop:[863,898,247,331],bed:[1020,1106]}}
  ]},
  2010:{pickup:{crop:[10,871,409,342],axles:[[74,1076],[226,1161]],radius:41,
      nose:[268,.28],deck:[27,932,140,884,147,1018],rail:[18,926,147,1018,155,1007,173,939,203,922]},fleet:[
    {front:{crop:[45,75,263,260],lamps:[29,-7,53,-21],axles:[[99,237],[204,299]],radius:34,
      nose:[204,.31],deck:[60,139,123,107,124,177],rail:[53,132,126,173,128,115,157,88]},
     rear:{crop:[43,369,277,267],lamps:[18,1,56,-21],axles:[[86,548],[153,599]],radius:33,rail:[136,496,213,548,307,513]},
     side:{crop:[25,697,288,203],rail:[192,794,298]},tail:{crop:[93,949,183,281],bed:[1058,1132]}},
    {front:{crop:[370,42,352,289],lamps:[39,1,81,-23],axles:[[424,208],[558,292]],radius:37,
      nose:[601,.31],deck:[386,103,481,57,502,182],rail:[380,97,507,185,515,164,521,137,546,118,573,104,603,94,630,75]},
     rear:{crop:[357,341,375,313],lamps:[34,14,76,-12],axles:[[414,532],[548,613]],radius:37,rail:[455,478,601,562,714,516]},
     side:{crop:[343,698,392,202],rail:[504,789,716]},tail:{crop:[435,939,219,294],bed:[1033,1132]}},
    {front:{crop:[764,36,449,303],lamps:[46,15,87,-8],mask:[740,0,1248,0,1248,341,982,341,982,316,740,316],
      axles:[[821,197],[864,218],[1029,295]],radius:35,
      nose:[1078,.29],deck:[780,98,860,55,977,202],rail:[773,89,977,199,988,191,998,78,1052,56]},
     rear:{crop:[773,319,449,351],lamps:[46,23,85,-1],mask:[740,311,982,311,982,341,1248,341,1248,672,969,672,969,653,740,653],
      axles:[[828,530],[972,602],[1021,630]],radius:34,rail:[870,475,1092,582,1209,537]},
     side:{crop:[767,656,472,244],mask:[740,648,969,648,969,672,1248,672,1248,899,740,899],
      rail:[938,787,1216]},tail:{crop:[866,917,230,317],bed:[1027,1130]}}
  ]},
  2020:{pickup:{crop:[417,871,398,338],axles:[[476,1066],[607,1154]],radius:44,
      nose:[653,.25],deck:[431,932,547,885,544,1012],rail:[425,929,545,1013,556,1001,573,939,599,914]},fleet:[
    {front:{crop:[63,59,254,244],lamps:[32,-12,56,-23],axles:[[103,203],[219,279]],radius:31,
      nose:[226,.25],deck:[79,99,148,72,149,154],rail:[69,92,151,152,159,141,169,94,189,84]},
     rear:{crop:[62,344,266,262],lamps:[24,-6,56,-27],axles:[[100,524],[163,567]],radius:34,rail:[144,458,226,507,314,478]},
     side:{crop:[31,684,304,200],rail:[202,773,313]},tail:{crop:[95,929,205,301],bed:[1035,1109]}},
    {front:{crop:[419,43,337,260],lamps:[28,2,72,-23],axles:[[470,193],[588,265]],radius:36,
      nose:[623,.26],deck:[435,92,522,55,550,169],rail:[427,87,549,164,558,155,564,113,578,97,597,85,625,76,650,57]},
     rear:{crop:[399,319,373,304],lamps:[39,4,76,-18],axles:[[471,514],[588,584]],radius:37,rail:[499,447,644,527,755,489]},
     side:{crop:[390,664,376,214],rail:[542,766,744]},tail:{crop:[473,904,225,326],bed:[1021,1107]}},
    {front:{crop:[819,22,422,296],lamps:[44,-3,81,-17],mask:[740,0,1248,0,1248,321,1023,321,1023,302,740,302],
      axles:[[861,171],[904,198],[1059,276]],radius:34,
      nose:[1100,.24],deck:[835,78,926,56,1018,187],rail:[827,73,1019,190,1030,177,1034,60,1060,46]},
     rear:{crop:[811,305,414,330],lamps:[48.5,14,84,-6],mask:[740,297,1023,297,1023,321,1248,321,1248,637,1004,637,1004,627,740,627],
      axles:[[871,509],[992,566],[1047,596]],radius:35,rail:[905,436,1102,534,1210,494]},
     side:{crop:[794,628,448,250],mask:[740,622,1004,622,1004,637,1248,637,1248,899,740,899],
      rail:[959,768,1222]},tail:{crop:[893,894,235,346],bed:[1008,1105]}}
  ]},
  2030:{pickup:{crop:[837,878,405,326],axles:[[887,1063],[1034,1152]],radius:43,
      nose:[1099,.26],deck:[853,938,961,893,974,1017],rail:[844,932,970,1019,980,1010,1003,938,1037,917]},fleet:[
    {front:{crop:[56,57,259,258],lamps:[44,-19,60,-28],axles:[[100,218],[211,295]],radius:33,
      nose:[235,.24],deck:[71,103,154,72,163,174],rail:[65,97,166,171,176,154,183,120,207,96]},
     rear:{crop:[54,341,274,281],lamps:[24.5,-3,55,-20],axles:[[84,517],[165,580]],radius:34,rail:[119,455,223,527,310,490]},
     side:{crop:[17,657,320,212],rail:[190,756,317]},tail:{crop:[93,898,209,326],bed:[1003,1106]}},
    {front:{crop:[397,39,343,279],lamps:[49,17,79,-3],axles:[[443,184],[594,275]],radius:38,
      nose:[649,.25],deck:[416,93,509,52,530,169],rail:[406,86,533,168,542,156,549,125,566,110,596,95,626,86,651,93]},
     rear:{crop:[380,326,360,296],lamps:[35,7,74,-15],axles:[[423,490],[560,580]],radius:37,rail:[482,448,610,530,722,484]},
     side:{crop:[364,657,382,207],rail:[547,757,724]},tail:{crop:[459,899,243,325],bed:[1003,1104]}},
    {front:{crop:[799,29,400,300],lamps:[64,27,88,14],axles:[[838,164],[881,194],[1030,279]],radius:36,
      nose:[1126,.26],deck:[816,80,914,43,957,166],rail:[807,72,957,164,970,158,981,117,1018,98]},
     rear:{crop:[775,326,435,301],lamps:[44,19,83,-5],axles:[[833,482],[961,558],[1010,588]],radius:34,rail:[904,443,1073,546,1192,503]},
     side:{crop:[754,659,487,207],rail:[981,754,1223]},tail:{crop:[876,890,253,334],bed:[999,1104]}}
  ]}
}

// The near rail runs above the wheel track. Keep its midpoint fixed when
// levelling the painted endpoints, then project the opposite rail across the lane.
function levelBed(frame,deck,rail=frame.rail) {
  const [x,y,a,b]=rail
  const along=wheelSlope(frame)
  const near=u=>(y+b)/2+(u-(x+a)/2)*along
  rail[1]=near(x)
  rail[3]=near(a)
  if(deck) {
    deck[3]=deck[1]-(deck[2]-deck[0])*frame.cross
    deck[5]=deck[1]+(deck[4]-deck[0])*along
  } else if(rail.length===6) rail[5]=rail[3]-(rail[4]-a)*frame.cross
}

// Share the three-quarter paintings with the loading bay. One coordinate system
// locates the wheels, the crane hook and the actual cargo in both views.
function prepareTruckSeries(year,{pickup,fleet}) {
  const centre=crop=>crop[0]+crop[2]/2
  function mount(frame,art,tricycle=false) {
    const {crop,deck,rail,axles}=frame
    const [x,y,a,b]=rail
    const [p,q,c,d]=deck||rail.slice(2)
    frame.art=art
    frame.center=centre(crop)

    // The single steering wheel runs down the centre. Project its hub onto
    // the rear tyre's track using the straight side of the bed.
    if(tricycle) {
      const [wheel,pivot]=deck?axles:[axles[1],axles[0]]
      pivot[1]=wheel[1]+(pivot[0]-wheel[0])*(b-y)/(a-x)
    }

    // Reuse the car's surface projection for the bed and end panel. Stretching
    // the entire illustration to fit the bed would also elongate the tyres.
    const along=wheelSlope(frame),cross=(q-d)/(c-p)
    frame.rise=deck?.86:.96
    frame.cross=2*dy/dx/frame.rise-along
    levelBed(frame,deck)
    const end=frame.nose?.[0]??a
    frame.body={axles,radius:frame.radius,rise:frame.rise,width:1,cross,
      profile:[x,rail[1],end,rail[1]+along*(end-x)]}
    if(deck) {
      // Follow the cab up to the roof so a rising load emerges behind its full silhouette.
      for(let i=4;i<rail.length;i+=2) {
        const depth=Math.min(c-p,(rail[1]+along*(rail[i]-x)-rail[i+1])/(along+cross))
        rail[i+1]+=depth*(cross-frame.cross)
      }
    }
  }
  mount(pickup,'pritsche-pickup')
  for(const [size,views] of fleet.entries()) {
    const {front,rear,side,tail}=views
    const name='pritsche-'+year
    const width=[136,178,190][size]
    mount(front,name,!size)
    mount(rear,name,!size)
    const [x,y,u,v,a,b]=front.deck
    const [p,q,c,d,e,f]=rear.rail
    const [start,height,end]=side.rail
    const [floor,gate]=tail.bed
    const slots=get=>Array.from({length:size+1},(_,i)=>get((i+.5)/(size+1)))
    front.bed=slots(t=>[(x+u)/2+t*(a-x),(y+v)/2+t*(b-y)+8])
    rear.bed=slots(t=>[(c+e)/2+(t-1)*(c-p),(d+f)/2+(t-1)*(d-q)+8])
    side.bed=slots(t=>[start+t*(end-start),height-6])
    side.rail=[start,height,end,height]
    const mid=centre(tail.crop)
    tail.bed=slots(t=>[mid,floor+t*(gate-floor)])
    tail.rail=[tail.crop[0],gate,tail.crop[0]+tail.crop[2],gate]

    // The full-size cab sits higher than the tricycle. Centre the turning views
    // on the same road, with both axles reflected together on the other axis.
    for(const frame of [front,rear]) Object.assign(frame,{width,top:118,bottom:53})
    Object.assign(side,{art:name,width,top:83,bottom:30,lamps:[-width*.45,-3,width*.44,-1]})
    Object.assign(tail,{art:name,width:[72,83,91][size],top:96,bottom:54,lamps:[-23,27,23,27]})
  }
}
for(const [year,series] of Object.entries(truckSeries)) prepareTruckSeries(year,series)

// Use the full wheelbase as the datum. The middle rim of a painted tandem axle
// can sit a few pixels off that line. Move its actual texture with the hub.
for(const heavy of [oldHaulage.heavy,recentHaulage.heavy,...Object.values(truckSeries).map(s=>s.fleet[2])]) {
  for(const frame of [heavy.front,heavy.rear]) {
    const [[a,b],[x,y]]=frame.axles
    const level=b+(x-a)*wheelSlope(frame)
    frame.hubShift=level-y
    frame.axles[1]=[x,level]
  }
}

function truckPainting(img,frame) {
  const {body,deck,crop:[x,y,w,h]}=frame
  const draw=()=>truckTexture(img,frame)
  if(!body) return draw()
  cached('body-'+frame.art+'-'+x+'-'+y,x,y-h/2,w,2*h,()=>{
    if(!deck) return carBody(body,x,x+w,draw)

    // The painted bumper is usually flatter than the tailgate. Bring the two
    // into the same plane before projecting the truck onto the road.
    const [nose,slope]=frame.nose
    function section(from,to,change) {
      local(0,0,()=>{
        ctx.beginPath()
        ctx.rect(from,y-h/2,to-from,2*h)
        ctx.clip()
        ctx.transform(1,change,0,1,0,-change*nose)
        draw()
      })
    }
    function paint() {
      section(x,nose+1,0)
      section(nose,x+w,slope-body.cross)
    }

    // The bed stops at its far rail. Above it the upright cab keeps its
    // own height, even on a low-angle painting of a high roof.
    const depth=deck[2]-deck[0],along=wheelSlope(frame)
    const far=body.profile[3]-depth*(along+frame.cross)
    const rim=[x,far+(x-nose)*along,nose,far,x+w,far-(x+w-nose)*frame.cross]
    local(0,0,()=>{
      path([...rim,x+w,y+h,x,y+h])
      ctx.clip()
      carBody(body,x,x+w,paint)
    })

    // Overlap the two clips by one pixel without moving the artwork.
    local(0,1,()=>{
      path([...rim,x+w,y-h/2,x,y-h/2])
      ctx.clip()
      ctx.translate(0,depth*(body.cross-frame.cross)-1)
      carBody({...body,profile:[nose,far]},x,x+w,paint)
    })
  },1)
}

function truckTexture(img,frame) {
  // Adjacent wheels and roofs interlock along some sheet boundaries.
  if(frame.mask) {
    ctx.save()
    path(frame.mask)
    ctx.clip()
  }
  const draw=()=>frame.art?atlasSprite(img,frame.crop,...frame.crop,1254,1254):atlasSprite(img,frame.crop,...frame.crop)
  draw()
  if(frame.hubShift) {
    const [x,y]=frame.axles[1],r=frame.radius
    local(0,0,()=>{
      ctx.beginPath()
      ctx.ellipse(x,y,r*.54,r*.75,0,0,Math.PI*2)
      ctx.clip()
      ctx.translate(0,frame.hubShift)
      draw()
    })
  }
  if(frame.mask) ctx.restore()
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
    {art:'werklaster',frame:fleetSheets[1].front,span:204,deck:[88,139,255,52,331,281],rail:[75,123,342,274,351,236,361,197,397,173,463,147,498,145]},
    {frame:oldHaulage.heavy.front,span:215,deck:[489,98,619,43,683,217]}
  ],
  [
    {frame:cabOverSheets[0].front,span:153,deck:[67,115,157,65,192,209]},
    {frame:cabOverSheets[1].front,span:178,deck:[549,86,642,44,750,239]},
    {frame:recentHaulage.heavy.front,span:208,deck:[499,92,622,43,717,226]}
  ]
]

// The original 1950 and 1990 sheets already carry their transverse angles.
for(const {frame,deck,rail} of shippingDecks.flat()) levelBed(frame,deck,rail)
for(const fleet of [oldHaulage,recentHaulage]) {
  levelBed(fleet.light.front)
  levelBed(fleet.light.rear)
  levelBed(fleet.heavy.rear)
}
for(const {rear} of cabOverSheets) levelBed(rear)

function shippingDeck(model) {
  const series=truckSeries[model.year]
  const view=series&&(model.size?series.fleet[model.size].front:series.pickup)
  const {art,frame,deck,span,rail=frame.rail}=view?
    {frame:view,deck:view.deck,span:[158,177,200][model.size]}:shippingDecks[Number(model.year>=1990)][model.size]
  const scale=span/(frame.crop?.[2]||fleetSheets[model.size].width)
  const gate=[13,16,16][model.size]
  return {art,frame,deck,span,scale,rail,gate,sill:gate*.7}
}

// A lowered drop side hangs from the sill. The hinge shares the near edge of
// the deck so the opposite wall, cab and cargo stay fixed when the gate moves.
function dropSide(model,rail,scale,height,body) {
  const [x,y,a,b]=rail
  const length=(a-x)*scale,h=height/scale,slope=(b-y)/(a-x)
  const index=model.year===2030?5:Math.min(4,(model.year-1950)/10)
  const crop=[8+index%2*627,205+Math.floor(index/2)*315,610,62]

  // Reflect the truck's painted side below the hinge. Crop the top lip and wheel arches.
  local(0,0,()=>{
    const stretch=1.6,top=.2*h
    path([x,y+h,a,b+h,a,b+2*h,x,y+2*h])
    ctx.clip()
    ctx.transform(1,(1+stretch)*slope,0,-stretch,0,(1+stretch)*(y-slope*x)+2*h+stretch*top)
    body()
  })

  // Extend the truck's own floorboards across the gap up to the hinge.
  local(0,0,()=>{
    const depth=h+3/scale
    path([x,y-2/scale,a,b-2/scale,a,b+h,x,y+h])
    ctx.clip()
    ctx.translate(-depth*.68,depth*(1-.68*slope))
    body()
  })
  local(x,y,()=>{
    ctx.transform(1/scale,(b-y)/length,0,1/scale,0,0)
    line([0,-2,0,height,length,height],'#4b3828',2.4)
    line([.6,-1,.6,height-1,length-1,height-1],'#ffeac5',.9)
    line([0,height,0,height*2,length,height*2,length,height],'#38261f',1.25)
    line([1,height*2-1,length-1,height*2-1],'#fff4d8ac',.95)
    atlasSprite(assets.bordwaende,crop,-1,height-1.6,length+2,4,1254,1254)
  })
  return [x,y+h,a,b+h,...rail.slice(4)]
}

// The receiving hoist and the shipping manifest use the same projected deck and foreground contour.
function alignTruckDeck(model,{frame,deck,scale}) {
  const [x,y,a,b]=deck
  alignVehicle(frame,scale,-truckDeckHeight(model),[(x+a)/2,(y+b)/2])
}

// The load on the hook and the permanent cargo share the same sill and cab contour.
function alignShippingDeck(model,platform,rear) {
  if(rear) {
    const {frame,deck,scale}=platform
    const u=(deck[0]+deck[2])/2
    const center=frame.center??((frame.axles[0][0]+frame.axles.at(-1)[0])/2-truckDeckHeight(model)*dx/scale)
    const along=wheelSlope(frame),{height}=vehicleProjection(along,frame.cross,frame.rise)
    const offset=(u-center)*scale
    ctx.translate(-offset,-offset*dy/dx-platform.sill*height)
  }
  alignTruckDeck(model,platform)
}

function openTruck(model,load,sideDown,rear) {
  const platform=shippingDeck(model)
  const {art,frame,deck,scale,rail,gate}=platform
  const img=frame.art?assets[frame.art]:art?assets[art]:model.size===2?openFleetAtlas(model):assets.frontlenker
  if(!img.naturalWidth) return
  const sheet=fleetSheets[model.size]
  const [x,y,a,b,c,d]=deck
  alignShippingDeck(model,platform,rear)
  function body() {
    if(!art) return truckPainting(img,frame)
    const w=img.naturalWidth,h=img.naturalHeight
    ctx.drawImage(img,0,h/2,w/2,h/2,0,0,sheet.width,sheet.height)
  }
  if(rear?.open) {
    // Clip only the rear panel. The painted cab and both side boards stay upright.
    const z=platform.sill/scale
    const end=[a,b+z]
    ctx.save()
    path([-1000,-1000,x,-1000,x,y+z,...end,end[0],-1000,3000,-1000,3000,3000,-1000,3000])
    ctx.clip()
    body()
    ctx.restore()
    const length=(rearStop-rearLanding)*dx/scale
    const plank=k=>[x-k*length,y+z-k*length*wheelSlope(frame),end[0]-k*length,end[1]-k*length*wheelSlope(frame)]
    const [l,t,r,h]=plank(1)
    poly([...plank(0),r,h,l,t],wood[1],ink,1.8/scale)
    for(let i=1;i<=5;i++) line(plank(i/5),i===5?ink:wood[2],1.2/scale)
  } else body()
  const edge=sideDown&&assets.bordwaende.naturalWidth?dropSide(model,rail,scale,gate,body):rail
  if(!load.n) return
  clipBed(edge)

  // Fit the manifest to the open planks, with the back row drawn first.
  const point=(u,v,h)=>[x+(a-x)*u+(c-x)*v,y+(b-y)*u+(d-y)*v+platform.sill/scale-h]
  const height=26/scale
  const cases=truckCases(load).map((id,i)=>({id,u:(rear?i%3:2-i%3)/3,v:(rear?2-Math.floor(i/3):Math.floor(i/3))/3}))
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
