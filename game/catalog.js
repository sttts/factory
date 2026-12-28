'use strict'

// Save files, patents and active contracts store these numbers. New projects get a new ID at the end.
const classicCount=products.length
const railTech=18,hydraulicTech=72
const productTechIds=[
  0,1,2,3,4,5,6,7,8,
  19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,
  39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,
  59,60,61,62,63,64,65,66,67,68,69,70,71
]
const productByTech=new Map(productTechIds.map((id,i)=>[id,i]))
function productTech(i) {return productTechIds[i]}
function techProduct(id) {return productByTech.get(id)??null}

// Each row defines one saleable kit and the complete sets of parts required by its assembly line.
// Prerequisites in this table are product numbers, independent of stored process IDs.
const catalogue=[
  ['Schnittholz','Rundholz','wood',1950,65,2,4.5,1.5,[0],['saw']],
  ['Holzstühle','Schnittholz','wood',1950,125,2,8,2.6,[9],['plane']],
  ['Motorräder','Stahlrohre','road',1953,490,5,39,12,[19,21],['weld','engine','rubber'],true],
  ['Autos','Karosserieblech','road',1956,920,6,90,35,[11,20],['auto','engine','mirror','rubber'],true],
  ['Propellerflugzeuge','Flugzeugaluminium','air',1958,1650,8,230,88,[15,21],['wing','engine','weld'],true],
  ['Küstenfrachter','Schiffsstahl','sea',1960,1350,7,175,64,[15,21],['hull','engine'],true],
  ['Stahlträger','Rohstahl','steel',1951,150,3,12,4,[1],['steel'],true],
  ['Stoffballen','Baumwolle','textile',1950,85,2,5,1.7,[0],['loom']],
  ['Hemden','Baumwollstoff','textile',1951,130,2,9,3,[16],['sew']],
  ['Regenschirme','Schirmstoff','textile',1953,180,3,11,3.8,[17,1],['sew','stamp']],
  ['Reifen','Kautschuk','road',1952,260,3,14,4.5,[1],['rubber'],true],
  ['Rückspiegel','Spiegelglas','road',1954,295,3,13,4,[27,1],['mirror','stamp']],
  ['Motoren','Grauguss','steel',1952,360,4,26,9,[15],['engine'],true],
  ['Fahrräder','Leichtstahl','road',1952,240,3,24,6,[15,19],['weld','rubber']],
  ['Schreibtische','Tischlerplatten','wood',1952,210,3,16,6,[10,1],['plane','stamp']],
  ['Kleiderschränke','Furnierholz','wood',1955,260,3,21,8,[23],['plane','stamp']],
  ['Papierrollen','Zellstoff','wood',1951,175,3,8,2.8,[9],['pulp']],
  ['Bücher','Druckpapier','wood',1953,240,3,11,4,[25],['pulp','stamp']],
  ['Fensterglas','Quarzsand','steel',1951,185,3,10,3,[0],['glass'],true],
  ['Nähmaschinen','Maschinenguss','textile',1955,340,4,28,10,[17,21],['engine','stamp']],
  ['Jeans','Denim','textile',1957,285,3,15,5,[17,28],['dye','sew']],
  ['Regenmäntel','Nylon','textile',1961,380,3,18,6,[18,3],['dye','sew','mould']],
  ['Sofas','Polsterstoff','wood',1959,390,4,30,11,[10,17],['plane','sew']],
  ['Schnellboote','Bootssperrholz','sea',1962,890,5,72,29,[14,10],['hull','engine','plane']],
  ['Lastwagen','Rahmenstahl','road',1961,1280,6,128,50,[12],['auto','engine','rubber','mirror','weld'],true],
  ['Traktoren','Achsstahl','road',1964,1080,6,82,30,[33],['engine','rubber','weld'],true],
  ['Güterwagen','Waggonstahl','steel',1960,780,5,69,26,[15],['weld','steel'],true],
  ['Verkehrsflugzeuge','Titanlegierung','air',1972,3100,10,450,190,[13,4],['wing','engine','wire','glass'],true],
  ['Kühlgeräte','Kältemittel','electric',1966,680,4,36,13,[4,3],['wire','mould','stamp']],
  ['Waschmaschinen','Edelstahl','electric',1968,740,5,44,15,[37],['wire','stamp','rubber']],
  ['Fernseher','Bildröhren','electric',1975,1050,6,56,22,[4,27],['wire','glass','stamp']],
  ['Leiterplatten','Kupferfolie','electric',1980,980,5,29,10,[5],['circuit','stamp']],
  ['CNC-Fräsen','Werkzeugstahl','steel',1982,1800,7,150,60,[40,21],['mill','board','wire']],
  ['Alufelgen','Aluminiumrohlinge','road',1983,1020,4,37,12,[41,12],['rim']],
  ['Container','Cortenstahl','steel',1965,640,4,35,12,[15,2],['weld','coat'],true],
  ['Containerschiffe','Schiffssektionen','sea',1970,2450,9,360,148,[14,43],['hull','engine','weld'],true],
  ['Computer','Mikroprozessoren','electric',1984,1650,6,95,36,[40],['board','mould']],
  ['Industrieroboter','Servomotoren','steel',1991,2450,8,210,84,[41,6],['mill','board','optics']],
  ['Mountainbikes','Alurohre','road',1986,1050,5,56,19,[22,42],['rim','weld','rubber']],
  ['Mobiltelefone','Funkmodule','electric',1993,1850,6,68,25,[45,6],['board','optics','mould']],
  ['Solarmodule','Silizium','future',1994,2150,7,77,32,[40,27],['solar','glass']],
  ['Windkraftanlagen','Rotorblätter','future',1996,3800,9,420,179,[46,35],['mill','wire','weld','optics']],
  ['Laptops','Flachbildschirme','electric',1998,2350,7,132,52,[45,48],['board','mould','optics']],
  ['Akkupacks','Lithiumsalze','future',2001,2400,7,79,31,[40,6],['cell','board'],true],
  ['Elektroautos','Leichtbaukarosserien','road',2008,4200,10,245,99,[12,42,52],['auto','wire','cell','rim','mirror','rubber']],
  ['E-Bikes','Leichtbaurahmen','road',2005,2200,7,148,42,[47,52],['wire','cell','rim','rubber']],
  ['Smartphones','Touchscreens','electric',2009,3500,8,129,53,[48,52,7],['board','sensor','cell']],
  ['3D-Drucker','Druckfilament','future',2011,2750,7,164,67,[46,7],['stamp','mill','sensor']],
  ['Paketdrohnen','Carbonfasern','air',2016,3900,9,187,78,[13,56,52],['print','cell','sensor','wire']],
  ['Wärmepumpen','Wärmetauscher','future',2018,4100,9,245,105,[37,7,41],['mill','sensor','wire']],
  ['Elektrofähren','Aluminiumsektionen','sea',2021,5500,10,495,211,[44,53],['hull','cell','wire','sensor']],
  ['Elektroflugzeuge','Verbundwerkstoffe','air',2025,7400,12,680,290,[36,57],['wing','cell','wire','print','sensor']],
  ['Recyclingjacken','Alttextilien','textile',2022,2700,6,65,18,[8,30],['recover','sew','dye']]
]
for(const [name,material,sector,when,cost,duration,price,input,parents,parts,exhaust] of catalogue) {
  const skill=products.length
  products.push({name,material,sector,skill,price,cost:input,exhaust,parts,parents})
  research.push([name,when,cost,duration,productTech(parents[0])])
}

// A department makes one set per cycle. Its upstream machine supplies the raw subassembly.
const machines={
  saw:['Gattersäge',105,9,'Brettstapel',.36],
  plane:['Hobelmaschine',135,10,'Möbelzuschnitte',.38,'saw'],
  loom:['Webstuhl',125,16,'Gewebebahnen',.38],
  sew:['Nähmaschine',155,17,'Nähteile',.29,'loom'],
  dye:['Färberei',270,29,'Farbgewebe',.44,'loom'],
  steel:['Walzstraße',210,15,'Walzprofile',.72],
  weld:['Stahlbau',230,15,'Tragwerke',.66,'steel'],
  engine:['Motorenbau',390,21,'Motorblöcke',1.45,'steel'],
  rubber:['Vulkanisierpresse',275,19,'Reifensätze',1.15],
  mill:['CNC-Fräse',1150,41,'Präzisionsteile',2.2,'steel'],
  rim:['Felgenfräse',890,42,'Felgensätze',1.4,'mill'],
  mirror:['Spiegelbeschichtung',290,20,'Spiegelsätze',.58,'glass'],
  auto:['Karosseriebau',780,12,'Karosserien',2.2,'weld'],
  wing:['Flügelbau',1250,13,'Tragflächen',4.8],
  hull:['Schiffbauhalle',980,14,'Schiffsrümpfe',4.3,'weld'],
  board:['Platinenbestücker',910,40,'Elektronikbaugruppen',1.42,'circuit'],
  cell:['Akkufabrik',1750,52,'Batteriezellen',3.6],
  glass:['Glasofen',210,27,'Glasscheiben',.58],
  print:['3D-Drucker',2100,56,'Druckteile',4.1],
  solar:['Solarzellenlinie',1480,49,'Solarzellen',3.2],
  pulp:['Papiermaschine',190,25,'Papierbahnen',.62]
}

// A finished kit can fill the corresponding slot in another product's bill of materials.
// The product's own output must never count as an input to itself.
const componentSource={engine:21,mirror:20,rubber:19,rim:42,board:40,cell:52,glass:27,
  plane:9,sew:16,weld:15,pulp:25,circuit:40,solar:49}
function componentFor(id,type) {
  const part=componentSource[type]

  // A seal set is made from rubber but cannot be replaced with a set of tyres.
  if(type==='rubber'&&id===38) return null
  if(id<classicCount||part===undefined||part===id||research[part][1]>research[id][1]) return null
  return part
}
function stores(s,id) {return s.components?.[id]||0}
function kitCost(s,id) {
  return s.kitCosts?.[id]??products[id].cost
}
function reservedComponents(s) {
  const amounts=new Map()
  for(const order of [s.job,...s.orderQueue]) if(order?.internal) {
    const id=order.product
    amounts.set(id,(amounts.get(id)||0)+order.qty)
  }
  return amounts
}
function batchFits(s,id) {
  return stores(s,id)+(reservedComponents(s).get(id)||0)+12<=partCapacity
}
function validateComponents(s,fail) {
  if(s.kitCosts!==undefined) {
    if(!s.kitCosts||typeof s.kitCosts!=='object'||Array.isArray(s.kitCosts)) fail()
    for(const [id,value] of Object.entries(s.kitCosts)) {
      if(!downstream[id]?.length||!Number.isFinite(value)||value<0) fail()
    }
  }
  if(s.components!==undefined) {
    if(!s.components||typeof s.components!=='object'||Array.isArray(s.components)) fail()
    for(const [id,n] of Object.entries(s.components)) {
      if(!Number.isInteger(+id)||String(+id)!==id||!downstream[id]?.length||!Number.isInteger(n)||n<0||n>partCapacity) fail()
    }
  }
  for(const order of [s.job,...s.orderQueue]) if(order?.internal) {
    if(order.qty!==12||!downstream[order.product]?.length||!s.skills.includes(order.product)) fail()
  }
  for(const [id,n] of reservedComponents(s)) if(stores(s,id)+n>partCapacity) fail()
}
function companyOrder(s,id) {
  if(!s.skills.includes(id)||!downstream[id].length||!batchFits(s,id)) return
  selectOrder(s,{product:id,qty:12,name:'Eigenbedarf',price:0,spot:true,internal:true,due:s.month})
}
function storeBatch(s,j) {
  // Blend the material bill once, like a paid truckload. Older lots have a standard cost.
  const id=j.product,stock=stores(s,id)
  const value=j.charges?.materials??j.qty*products[id].cost
  s.kitCosts??={}
  s.kitCosts[id]=(stock*kitCost(s,id)+value)/(stock+j.qty)
  s.components??={}
  s.components[id]=stock+j.qty
  passUnits(s,j,'store',j.qty)
  s.job=null
  s.lastShipment=s.time
  announce(s,'Eigenbedarf · '+j.qty+' × '+products[j.product].name+' · Lager')
}
function sellComponents(s,id) {
  const n=freeKits(s,id)
  if(!n||s.lost) return
  s.components[id]-=n
  soldAtHome(s,n,id)
  recordSales(s,id,n)
  book(s,Math.round(n*s.prices[id]*100)/100,products[id].name+' × '+n,'sale',shippingBay(s))
}

// High precision and large kits occupy a line longer and sell in smaller lots.
function difficulty(id) {
  return Math.min(5,1+Math.floor(research[id][3]/3)+Number(products[id].price>=90))
}
function cycleTime(id) {
  if(id<classicCount) return 1
  const heavy=products[id].price>=300
  return heavy?5:[0,1,1.15,1.5,2.1,3.2][difficulty(id)]
}
function demandFor(s,id) {
  const wave=Math.sin(s.month/5+id*1.72)
  return Math.max(1,Math.round((62+14*wave)*s.demand*sectorOutlook(s,id)/cycleTime(id)))
}

// Existing machines shorten the first run, shared by every recipe that uses that machine.
function plantTools(id) {
  return [...new Set(partLists[id].flatMap(machineChain))]
}
const advanceSurcharge=20
function researchQuote(s,tech) {
  const [,debut,cost,months]=techniques[tech],id=techProduct(tech)
  const shared=id!=null&&id>=classicCount?toolChains[id].filter(type=>s.objects.some(o=>o.type===type)).length:0
  const factor=1-Math.min(.45,shared*.12)
  const plans=s.network?.dossiers?.includes(id) ? .25 : 1
  const early=Math.max(0,debut-Math.max(year(s),researchYear(s,tech)))
  const base=Math.round(cost*(1+early*advanceSurcharge/100))
  const total=Math.round(base*factor),machineMonths=months-Math.ceil(months*factor)
  return {cost:Math.round(total*plans),months:Math.ceil(months*factor*plans),shared,early,saving:base-total,machineMonths}
}
function purchasePrice(s,id,type) {
  if(substitutesRaw(id,type)) return offer(s,id)
  const component=componentFor(id,type)
  // Contract fabrication of large structures scales with the size of the ship or aircraft.
  if(type==='wing'||type==='hull') return Math.max(materialRate(type)*2,offer(s,id)*.5)
  const base=materialRate(type)*2
  return component===null?base:Math.max(base,s.materials[component]*1.46)
}
function machineChain(type) {
  const chain=[]
  for(let key=type;key;key=departments[key][5]) chain.unshift(key)
  return chain
}
function machineQuote(s,type) {
  const chain=machineChain(type)
  const missing=chain.filter(key=>!count(s,key))
  const investment=missing.reduce((total,k)=>total+departments[k][1],0)
  const labour=chain.length*estimatedWage(s)/22
  const transport=(chain.length-1)*estimatedWage(s)/22*.25
  const upkeep=chain.length*12*.12/99
  const material=materialRate(type)
  const unit=material+labour+transport+upkeep
  return {investment,missing,material,labour,transport,upkeep,unit}
}

// A machine shop can sell its own work without accepting an assembly order.
function partProceeds(s,type) {
  const qty=freeParts(s,type)
  return Math.round(qty*materialRate(type)*1.58*s.demand*100)/100
}
function sellParts(s,type) {
  if(!Object.hasOwn(departments,type)||s.lost) return
  const qty=freeParts(s,type)
  if(!qty) return
  book(s,partProceeds(s,type),departments[type][3]+' × '+qty,'sale',shippingBay(s))
  soldAtHome(s,qty,componentSource[type]??s.product,{},type)
  if(componentSource[type]!==undefined) recordSales(s,componentSource[type],qty)
  s.network.parts[type]-=qty
  for(const o of s.objects) if(o.type===type) delete o.output
}
