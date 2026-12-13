'use strict'

// A plot is a permanent address. The charter describes the business behind its gate.
// Keep the original numbered industries for old saves and append new kinds at the end.
const regionalFirms=sites.map((site,kind)=>({...site,kind}))
const additionalFirms=[
  [16,2,980,22,8,'Weberei Fadenlauf','Hanna Spule',3],
  [17,2,1350,18,11,'Hemden Knopf & Kragen','Otto Knopf',1],
  [22,6,2400,12,16,'Radwerke Rücktritt','Kurt Felge',2],
  [23,5,1830,14,12,'Büromöbel Dienstweg','Ida Platte',4],
  [1,1,860,22,6,'Werkzeug Gutgriff','Wera Griff',0],
  [19,7,2050,16,13,'Reifen Profil','Axel Rund',6],
  [45,10,9250,11,45,'Rechner Übertrag','Ada Bitz',3],
  [41,3,11800,6,58,'Frästechnik Genau','Justus Maß',1],
  [50,11,14800,5,66,'Windwerke Flaute','Willi Böe',2],
  [46,10,14700,6,63,'Robotik Feierabend','Eva Takt',4],
  [54,6,14600,9,65,'Räder Rückenwind','Rita Volt',7],
  [58,11,17600,6,81,'Wärmewerk Frost','Bruno Grad',6]
]
for(const [product,mentor,base,lot,fee,name,owner,look] of additionalFirms) {
  regionalFirms.push({kind:regionalFirms.length,product,material:product,mentor,base,lot,fee,name,owner,look,
    color:sites[mentor].color})
}

// A second family in the same trade can occupy the same plot in a different game.
const signVariants=[null,
  ['Walzwerk Glatt','Konrad Glatt',1],['Lacke Matt & Glanz','Clara Matt',4],
  ['Motoren Drehmoment','Erich Kolben',2],['Holzweg & Sohn','Otto Holzweg',6],
  ['Möbel Sitzfest','Henriette Lehne',3],['Motorräder Kurvenreich','Fritz Speiche',1],
  ['Automobile Aufpreis','Heinz Extra',2],['Flugwerke Bodenhaftung','Karla Flügel',0],
  ['Werft Tiefgang','Heinrich Kiel',1],['Leiterplatten Umweg','Lotte Zinn',3],
  ['Solarwerk Feierabend','Claus Schatten',2],['Stromwagen Kurzstrecke','Ruth Ladung',7]
]
const directorStyles=[
  {label:'Hart im Preis',risk:0,guile:2,terms:-2,bid:.024,bio:'Verhandelt um jeden Pfennig. Der letzte Lieferant brachte das Wechselgeld gleich mit.'},
  {label:'Handschlag zählt',risk:1,guile:1,terms:2,bid:-.021,bio:'Ein Handschlag gilt hier noch. Die Bank hätte ihn trotzdem gern in dreifacher Ausfertigung.'},
  {label:'Auf Expansionskurs',risk:3,guile:3,terms:1,bid:-.014,bio:'Die neue Halle ist schon bestellt. Jetzt fehlt nur noch ein Kunde für die alte.'},
  {label:'Familienerbe',risk:2,guile:5,terms:-1,bid:.012,bio:'Hat den Betrieb geerbt und verhandelt seitdem über den Wert der Familientradition.'}
]

const tradeGreetings={
  1:'Die erste Walze läuft noch. Der Kredit dafür übrigens auch.',
  13:'Wir verkaufen nach Metern. Für einen Rest melden Sie sich bitte beim Einkauf. Dort nennen sie das Reserve.',
  14:'Ein Ersatzknopf ist immer dabei. Den zweiten nennen wir Kundendienst.',
  15:'Der Rücktritt war der Wunsch des Aufsichtsrats. Ich habe ihn erst mal einbauen lassen.',
  16:'Drei Schubladen reichen. Eingang, Ausgang und der Vorgang, für den sich keiner zuständig fühlt.',
  17:'Unsere Kästen haben ein Schloss. Seitdem kauft die Firma nebenan eigenes Werkzeug.',
  18:'Unser bester Testfahrer ist der Mann, der jeden Tag die Straße zum Werk ausbessert.',
  19:'Die Buchhaltung rechnet jetzt in Sekunden. Auf eine Antwort warten wir weiterhin bis Freitag.',
  20:'Die Maschine hält ein Hundertstel. Beim Liefertermin rechnen Sie besser in Wochen.',
  21:'Der Wind kostet nichts. Das Grundstück, auf dem er am besten weht, gehört dem Bürgermeister.',
  22:'Der erste Roboter hat uns zwei Schichten gespart. Die dritte schult jetzt die Kundschaft.',
  23:'Die Probefahrt beginnt bergauf. Wer zuerst bergab fährt, bestellt das billigere Rad.',
  24:'Wir heizen mit der Abwärme der Produktion. Im Januar nehmen wir deshalb jeden Auftrag an.'
}

// Every wave draws from its own stream. Opening a menu or reading another save cannot change the draw.
const debutWaves=[[10,19,20],[11,21,22],[12,23,24]]
function districtStream(seed,index) {
  const stream={seed:(seed^Math.imul(index+1,0x9e3779b9))>>>0}
  for(let i=0;i<4;i++) random(stream)
  return stream
}
function drawCharter(stream,kind) {
  const variant=signVariants[kind]&&random(stream)<.5?1:0
  return {kind,variant,style:Math.floor(random(stream)*directorStyles.length),tier:Math.floor(random(stream)*4)}
}

// The random source belongs to one district. Actual choices, including later investments, are in the save.
function foundDistrict(s,seed) {
  const n=s.network,stream=districtStream(seed,0)
  n.district={version:1,seed}
  n.competition=districtStream(seed,4)

  // Keep the mill and a buyer for its timber. Give textiles and metalworking their own local opportunities.
  const textiles=s.foundingProduct===16||random(stream)<.4
  const factories=[4,random(stream)<.67?5:16]
  if(textiles) factories.push(13,14)
  else factories.push(random(stream)<.5?6:15,random(stream)<.65?7:18)
  if(s.foundingProduct===1||random(stream)<.38) factories.push(17)
  else if(random(stream)<.5) factories.push(8)
  else factories.push(textiles?15:13)
  // Shuffle one financially weak and one strong manufacturer into every starting district.
  const tiers=[0,1,2,3,Math.floor(random(stream)*4)]
  n.plants=n.plants.map(({id})=>{
    const kind=id>=4&&id<=8?factories.splice(Math.floor(random(stream)*factories.length),1)[0]:id
    const charter=drawCharter(stream,kind)
    if(id>=4&&id<=8) charter.tier=tiers.splice(Math.floor(random(stream)*tiers.length),1)[0]
    if(id===1) charter.tier=Math.min(1,charter.tier)
    return charteredPlant(id,charter)
  })
}

const charterSites=new WeakMap()
function charterSite(id,charter) {
  if(charterSites.has(charter)) return charterSites.get(charter)
  const {kind,variant}=charter,firm=regionalFirms[kind],plot=sites[id]
  const [name,owner,look]=variant?signVariants[kind]:[firm.name,firm.owner,firm.look]
  const greeting=variant&&kind===1?tradeGreetings[1]:firm.greeting||tradeGreetings[kind]
  const site={...firm,slot:id,town:plot.town,gate:plot.gate,name,owner,look,greeting,opens:charter.opens}
  charterSites.set(charter,site)
  return site
}

function charteredPlant(id,charter) {
  const site=charterSite(id,charter),p=newPlant(id,site)
  const {tier}=charter
  p.charter=charter
  p.level=tier===3?2:1
  p.ask=Math.round(site.base*[.78,.96,1.1,1.65][tier])
  p.stock[site.material]=site.lot*p.level

  // Past returns inform the existing cars, gates and valuations. New works have no history yet.
  if(id<=foundingWorks) {
    const annual=[-7,8,24,51][tier]+(charter.kind*3+charter.style)%7
    p.earnings=Math.round(plantCapital(p)*annual/12)/100
  }
  const r=rivalAccount(p)
  r.cash=Math.round(site.base*[.07,.15,.25,.42][tier])
  r.debt=Math.round(site.base*[.38,.08,0,.12][tier])
  return p
}

function siteAt(s,id) {
  const p=id&&plantAt(s,id)
  return p?siteFor(p):addresses[id]
}
function directorProfile(p) {
  if(!p.charter) return directors[ownerId(p)]
  const {kind,style,variant}=p.charter
  const profile=directorStyles[style],firm=regionalFirms[kind]
  const {fields,bio}=directors[firm.mentor||kind]
  return {...profile,fields,bio:(firm.mentor||variant)?profile.bio:bio}
}

// Before groundbreaking, local capacity, suppliers and demand influence which business moves in.
function planDistrict(s,id) {
  const district=s.network.district,wave=id-foundingWorks-1,choices=debutWaves[wave]
  if(!district||!choices||district.plan) return
  const firstYear=Math.min(...choices.map(k=>research[regionalFirms[k].product][1]))
  if(year(s)<firstYear-2) return
  const stream=districtStream(district.seed,wave+1)
  const workshops=allPlants(s).filter(p=>p.open).map(p=>siteFor(p).product)
  workshops.push(s.product)
  const scores=choices.map(kind=>{
    const product=regionalFirms[kind].product
    const margin=(s.prices[product]-s.materials[product])/products[product].price
    const partners=workshops.filter(m=>ingredients[product].includes(m)||downstream[product].includes(m)).length
    const competing=workshops.filter(m=>m===product).length
    return Math.max(.1,margin)*(1+partners*1.5)/(1+competing*2)
  })
  let roll=random(stream)*scores.reduce((sum,w)=>sum+w,0)
  const kind=choices.find((k,i)=>(roll-=scores[i])<0)??choices.at(-1)
  const charter=drawCharter(stream,kind)
  const delay=(s.crisis?2:s.demand<.95?1:0)+Math.floor(random(stream)*2)
  charter.opens=research[regionalFirms[kind].product][1]+delay
  district.plan=charter
}

// Validate every lookup before a stored charter is used to select a recipe or a portrait.
function validateCharters(s,fail) {
  const {district,plants,branches=[]}=s.network
  if(!Array.isArray(branches)) fail()
  if(!district) {
    if(district!==undefined||[...plants,...branches].some(p=>p?.charter!==undefined)) fail()
    return
  }
  if(district.version!==1||!Number.isInteger(district.seed)||district.seed<0||district.seed>0xffffffff) fail()
  const seen=new Set()
  function check(id,c) {
    if(!c||!Number.isInteger(c.kind)||!regionalFirms[c.kind]||seen.has(c.kind)||
       ![0,1].includes(c.variant)||c.variant&&!signVariants[c.kind]||!Number.isInteger(c.style)||
       !directorStyles[c.style]||![0,1,2,3].includes(c.tier)) fail()
    seen.add(c.kind)
    if(id>foundingWorks) {
      if(!debutWaves[id-foundingWorks-1]?.includes(c.kind)) fail()
      const year=research[regionalFirms[c.kind].product][1]
      if(!Number.isInteger(c.opens)||c.opens<year||c.opens>year+3) fail()
    } else if(c.opens!==undefined||(id<=3||id===9?c.kind!==id:![4,5,6,7,8,13,14,15,16,17,18].includes(c.kind))) fail()
  }
  plants.forEach((p,i)=>check(i+1,p?.charter))
  if(district.plan!==undefined) check(plants.length+1,district.plan)
  for(const p of branches) {
    if(p?.founder) {
      const c=plants[p.founder-1]?.charter
      if(!c||!p.charter||!['kind','variant','style','tier','opens'].every(k=>p.charter[k]===c[k])) fail()
    } else if(p?.charter!==undefined) fail()
  }
}
