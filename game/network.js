'use strict'

// A works address is also its loading point on one of the two public roads.
const sites=[
  {name:'Stammwerk',town:'Blechstadt',gate:[4.75,14],color:'#237c73'},
  {name:'Kroll & Söhne',town:'Westhafen',gate:[-14,13.4],material:0,base:480,lot:24,fee:4,color:'#236d87',owner:'Frieda Kroll',look:0,
    greeting:'Die Söhne? Hab ich ausgezahlt. Wissen Sie, was es kostet, so ein Schild neu vergolden zu lassen?'},
  {name:'Schön & Färber',former:'Farben Fink',town:'Ostpark',gate:[26,13.4],material:2,base:1150,lot:20,fee:6,color:'#ad443b',owner:'Rudolf Färber',look:1,
    greeting:'Über den Preis können wir reden. Über das Rot am Eingang nicht. Das hat meine Frau ausgesucht.'},
  {name:'Motoren Ruhiglauf',former:'Motoren Blitz',town:'Südbahnhof',gate:[14.2,26],material:4,base:2700,lot:16,fee:12,color:'#995219',owner:'Hedwig Ratter',look:4,
    greeting:'Bei uns läuft jeder Motor Probe. Die Nachbarn kennen die Seriennummern am Geräusch.'},
  {name:'Sägewerk Ast & Rein',former:'Sägewerk Stamm',town:'Tannengrund',gate:[-27,13.4],material:9,product:9,base:760,lot:24,fee:8,color:'#a25629',owner:'Wilhelm Rein',look:1,
    greeting:'Wir sägen nur geradeaus. Für krumme Geschäfte fehlt uns die Maschine.'},
  {name:'Möbel Lange Bank',former:'Möbel Lehne',town:'Buchenau',gate:[-41,13.4],material:10,product:10,base:1350,lot:18,fee:12,color:'#227665',owner:'Leni Lange',look:4,
    greeting:'Die Bank fürs Wartezimmer liefern wir sofort. Für die übrigen Möbel werden Sie sie brauchen.'},
  {name:'Flink Motorradbau',former:'Motorradwerk Kurve',town:'Passhöhe',gate:[39,13.4],material:11,product:11,base:3650,lot:7,fee:26,color:'#a33330',owner:'Ernst Flink',look:2,
    greeting:'Probefahrten kosten nichts. Nur das Grinsen müssen Sie selbst wieder loswerden.'},
  {name:'Sonder & Wunsch Automobile',former:'Autowerk Kolben',town:'Ringstadt',gate:[53,13.4],material:12,product:12,base:7100,lot:5,fee:45,color:'#225b86',owner:'Inge Wunsch',look:3,
    greeting:'Der Preis im Prospekt gilt fürs Grundmodell. Das Foto zeigt, was wir Ihnen außerdem empfehlen.'},
  {name:'Aufwind Flugzeugbau',former:'Flugzeugwerft Feder',town:'Windfeld',gate:[67,13.4],material:13,product:13,base:15500,lot:3,fee:72,color:'#196675',owner:'Otto von Fall',look:6,
    greeting:'Der Propeller ist für den Vortrieb. Den Auftrieb besorgt unsere Preisliste.'},
  {name:'Schott & Dicht',former:'Anker & Kiel',town:'Kai Süd',gate:[-10,19.5],material:14,product:14,base:12400,lot:3,fee:65,color:'#2a5268',owner:'Käthe Schott',look:7,
    greeting:'Vom Stapel gelassen haben wir schon vieles. Darunter auch Schiffe.'},
  {name:'Kurz & Schluss Elektronik',former:'Leiterwerk Funke',town:'Silbertal',gate:[-55,13.4],material:40,product:40,base:7600,lot:16,fee:38,color:'#157b68',owner:'Mina Kurz',look:3,
    greeting:'Die Leiterbahnen sind jetzt dünner als der Bleistiftstrich auf dem Schaltplan.'},
  {name:'Solarwerke Mittag',former:'Solarwerk Mittag',town:'Sonnenhang',gate:[-69,13.4],material:49,product:49,base:13300,lot:11,fee:54,color:'#3158ae',owner:'Theo Abend',look:2,
    greeting:'Seit die Module auf dem Dach liegen, freut sich sogar die Buchhaltung über Sonnenschein.'},
  {name:'Reich & Weite E-Mobile',former:'Stromer & Co.',town:'Neustadt',gate:[80,13.4],material:53,product:53,base:22600,lot:6,fee:95,color:'#16899e',owner:'Ilse Reich',look:4,
    greeting:'Unser erster Wagen war so leise, dass wir die Hupe gleich zweimal verkauft haben.'}
].map((site,slot)=>({...site,slot}))

// The first new price list is the point at which old signs change. Opening a save preserves every quote.
const formerBuyers=[customers[0],'Kaufhaus Funk','Vereinigte Handelskontore','Versandhaus Fix','Blechstädter Großmarkt']
const formerSigns=new Map(formerBuyers.slice(1).map((name,i)=>[name,customers[i+1]]))
for(const site of sites) if(site.former) formerSigns.set(site.former,site.name)
function currentBuyers(s) {
  return s.contracts.some(o=>formerSigns.has(o.name))?formerBuyers:customers
}

function renewCompanySigns(s) {
  const clients=s.network.clients
  for(const [old,name] of formerSigns) {
    const client=clients[old]
    if(!client||clients[name]) continue
    clients[name]=client
    delete clients[old]
    if(client.contract) {
      client.contract.name=name
      if(client.contract.renewal) client.contract.renewal.name=name
    }
  }

  // Carry live deliveries across the change, leaving old papers and the player's identity alone.
  for(const order of [s.runout,s.job,...s.orderQueue,...s.accounts]) {
    if(formerSigns.has(order?.name)) order.name=formerSigns.get(order.name)
  }
  for(const line of [...s.lines,...(s.freight||[])]) {
    if(formerSigns.has(line.customer)) line.customer=formerSigns.get(line.customer)
  }
}

// The original nine works keep their addresses in old saves. Later arrivals join in catalogue order.
const foundingWorks=9
function newPlant(id,site=sites[id]) {
  return {id,stock:products.map((p,j)=>j===site.material?site.lot:0),level:1,open:true,owned:false,
    ask:site.base,offer:null,counter:0,wholesale:true,net:0,output:0,produced:0,
    ...(site.product!==undefined?{finished:0,sourceLocal:true,work:0,started:false,sold:0,nextSales:site.lot,completed:0}:{})
  }
}
function newNetwork() {
  const plants=Array.from({length:foundingWorks},(_,i)=>newPlant(i+1))
  return {plants,fleet:startingFleet(),trips:[],routes:[],mileage:0,lastMonth:0,reputation:40,clients:{},holiday:'offen',upgrades:[],parts:{},buyParts:true}
}

function plantAt(s,id) {
  return sites[id]?s.network.plants[id-1]:s.network.branches?.find(p=>p.id===id)
}

// The roof and the loading gate are distinct places on the neighbourhood map.
function worksOrigin(id) {
  const [x,y]=addresses[id].gate
  if(!sites[id]) return [x-5.3,y-(addresses[id].north?11.4:9.4)]
  if(id===9) return [-12.6,19.2]
  if(sites[id].product!==undefined) return [x-5.3,y-11.4]
  return id===3?[6.15,19.24]:[id===1?-21.5:20.55,2.52]
}
function plantPoint(id) {
  const [x,y]=worksOrigin(id)

  // The two northern suppliers now process deliveries in a separate hall aligned with the gate.
  if(id===1||id===2) return [addresses[id].gate[0],y+5.9,1.3]
  if(id>=4&&id!==9) return [x+5,y+4,2.4]
  return [x+2.6,y+2,2.4]
}

function depot(s,id) {
  return id===0?s:plantAt(s,id)
}

function siteOwned(s,id) {
  return id===0||!!plantAt(s,id)?.owned
}

function inbound(s,to,material) {
  let total=to===0?railInbound(s,material):0
  for(const trip of s.network.trips) {
    if(!trip.returning&&trip.to===to&&(material==null||trip.material===material)) total+=trip.qty
  }
  return total
}

function depotSpace(s,id) {
  if(!id) return storage(s).free
  const p=plantAt(s,id)
  return 90*activeHalls(s,p)-(p.finished||0)-(p.started?1:0)-p.stock.reduce((sum,n)=>sum+n,0)-inbound(s,id)
}

// Keep the stock on the truck in the balance sheet until somebody unloads it.
function inventoryValue(stock) {
  return stock.reduce((sum,n,i)=>sum+n*products[i].cost,0)
}

function networkValue(s) {
  const n=s.network
  if(!n) return 0
  let value=railValue(s)+minorityValue(s)
  for(const o of s.objects) if(o.cuts) value+=cutValue(o)
  for(const [type,qty] of Object.entries(n.parts)) value+=materialRate(type)*qty
  for(const p of allPlants(s)) value+=p.owned?plantInventory(p):p.rival?.loan?.amount||0
  for(const t of n.trips) if(!t.returning) value+=t.qty*products[t.material].cost
  return value
}

const plantReviewDays=4
function plantBidLimit(s,p) {
  const premium=p.charter?directorProfile(p).bid:0
  return p.counter||Math.max(1,Math.ceil(remainingPrice(p)*(.978+premium-s.network.reputation/1000)))
}
function bidForPlant(s,id,amount) {
  const p=plantAt(s,id)
  if(!p||p.owned||p.offer||!Number.isInteger(amount)||amount<=0||s.money<amount||s.lost) return false
  const limit=plantBidLimit(s,p)
  p.offer={amount,limit,reply:s.time+plantReviewDays}
  p.counter=0
  announce(s,siteFor(p).owner+' prüft dein Angebot über '+mark(amount)+'.','info','region')
  return true
}

function answerOffer(s,p) {
  const {amount,limit}=p.offer,site=siteFor(p)
  p.offer=null
  rememberBid(s,p,amount,limit)
  if(amount<limit) {
    p.counter=limit
    announce(s,site.owner+' bietet dir '+site.name+' für '+mark(limit)+' an.','info','plant','counter:'+p.id)
    return
  }
  if(s.money<amount) {
    p.counter=limit
    return announce(s,'Übernahme gescheitert. Für '+site.name+' fehlen '+mark(amount-s.money)+'.','warning','region')
  }
  takeShares(s,p,100-holding(p),amount)
  p.handover=true
  celebrate(s,site.name+' gehört uns. '+site.owner+' übergibt die Schlüssel. Jetzt Werksverkehr einrichten.','fleet','takeover:'+p.id)
}

function activeHalls(s,p,time=s.time) {
  return p.level-Number(p.buildUntil>time)
}
function plantFee(s,p,time=s.time) {
  return p.open?siteFor(p).fee*activeHalls(s,p,time):1
}
function worksFees(s,month) {
  return allPlants(s).reduce((sum,p)=>sum+(p.owned?plantFee(s,p,month*MONTH):0),0)
}
function enlargePlant(s,p) {
  if(!p?.owned||p.level>=3||p.buildUntil>s.time) return
  const cost=siteFor(p).base*p.level
  if(s.money<cost) return
  book(s,-cost,'Neue Halle · '+siteFor(p).name,'investment',plantPoint(p.id),p.id)
  s.assetValue+=cost
  p.level++
  startAssembly(s,p,16)
  announce(s,siteFor(p).name+' · Im Bau','info','region')
}

function sellDepot(s,id,m,qty) {
  const p=plantAt(s,id)
  if(!p?.owned||!Number.isInteger(qty)||qty<1||!products[m]||p.stock[m]<qty) return
  const revenue=depotProceeds(s,m,qty)
  const made=takeSiteStock(s,id,m,qty)
  p.stock[m]-=qty
  operatingSite(s,p,'sell',qty)
  p.net+=revenue
  book(s,revenue,siteFor(p).name+' · '+products[m].material,'sale',addresses[id].gate,id)
  paidSiteLot(s,p,m,made,revenue)
}

// The head office is always run by the player. A mandate belongs to a single controlled plant.
function setPlantDirector(s,p,appoint) {
  if(s.lost||!p?.owned||holding(p)<51||plantAt(s,p.id)!==p) return false
  if(appoint) {
    p.director=true
    careerFirst(s,'director',{...careerSite(p),name:directorName(siteFor(p)),amount:directorSalary(p)})
  } else delete p.director
  siteRun(s,p)
  return true
}

// The previous owner can stay on. Newly founded branches have a local candidate of their own.
function directorName(site) {
  return site.owner||['Eva Schicht','Paul Bolz','Hanna Werk','Fritz Hebel','Ida Kern','Leo Stahl',
    'Rita Niete','Jan Winkel','Rosa Dorn','Gerd Draht','Anni Kurbel','Ben Bach','Clara Kern'][site.id-100]
}

function directorSalary(p) {
  return Math.ceil(siteFor(p).fee/6)
}
function directorPayroll(s) {
  return allPlants(s).reduce((sum,p)=>sum+(p.director?directorSalary(p):0),0)
}

// Only suppliers and sawmills can send their output as input to another factory.
function directorOrders(s,p,site) {
  const material=site.product===9?10:site.material
  let booked=0,express=0
  if(p.open&&(site.product===undefined||site.product===9)) {
    for(const r of s.network.routes) {
      if(r.from===p.id&&r.material===material) booked+=routeCapacity(s,r)
    }
    booked+=routeReserve(s,p.id,material)

    // Leave scheduled traffic alone. Cover only real orders after counting all incoming stock.
    if(!s.network.routes.some(r=>r.to===0&&r.material===material)) {
      const {needed,qty}=stockForecast(s,material)
      const pending=inbound(s,0,material)+(s.purchase?.product===material?s.purchase.qty:0)
      express=Math.max(0,Math.min(routeCapacity(s,{type:1}),depotSpace(s,0),needed-qty-pending))
    }
  }
  return {material,booked,express}
}

// Compare the next kit with remaining demand before committing money or consuming a blank.
function directorPlan(s,p,site) {
  const {booked,express}=directorOrders(s,p,site)
  const internal=booked+express,m=site.material
  const supplier=site.product===undefined
  const stock=supplier?p.stock[m]:p.finished
  const demand=p.wholesale?plantDemand(s,p):site.lot*activeHalls(s,p)
  const margin=supplier?s.materials[m]*.88*supplierOutlook(s,m)-supplierUnitCost(m):
    s.prices[m]-plantUnitFee(m)-(p.stock[m]?0:s.materials[m])
  const loss=p.wholesale&&margin<=0
  const target=internal+(loss?0:supervision(s,p.id,'production')?s.management.units[p.id].target??demand:demand)
  let hold=''
  if(!p.open) hold='Ruhend'
  else if(p.shop?.tools.some(t=>t.paused)) hold='Ausgeschaltet'
  else if(stock>=target) hold=loss?'Marge zu niedrig':'Bedarf gedeckt'
  else if(!supplier&&!p.stock[m]&&inbound(s,p.id,m)) hold='Wartet auf Lieferung'
  return {hold,target,express,stock}
}

// Company trucks have first choice. A failed scheduled pickup keeps its load for the next run.
function settleDirector(s,p,site) {
  const wage=directorSalary(p)
  p.net-=wage
  book(s,-wage,site.name+' · Werksleitung','payroll',plantPoint(p.id),p.id)
  if(!p.open) return 0
  if(site.product!==undefined&&site.product!==9) return 0
  const {material,express}=directorOrders(s,p,site)
  let reserve=routeReserve(s,p.id,material)
  for(const r of s.network.routes) {
    if(r.from!==p.id||r.material!==material) continue
    const trip=s.network.trips.find(t=>t.from===p.id&&t.to===r.to&&!t.returning&&t.material===material)
    reserve+=Math.max(0,routeCapacity(s,r)-(trip?.qty||0))
  }
  const qty=Math.min(express,freeStock(s,p.id,material)-reserve)
  if(qty>0) {
    const request={from:p.id,to:0,material,type:1,managed:true}
    if(requestPickup(s,request)||!s.network.trips.some(t=>t.from===p.id&&!t.to)) reserve+=qty
  }
  if(site.product===undefined&&p.wholesale&&!supervision(s,p.id,'sales')) {
    const surplus=Math.min(plantDemand(s,p),p.stock[material]-reserve)
    if(surplus>0&&depotProceeds(s,material,surplus)>0) {
      sellDepot(s,p.id,material,surplus)
      directorResult(s,p,'sell',surplus,depotProceeds(s,material,surplus))
    }
  }
  return reserve
}

// Local workshops come with their own tooling. Owning one does not unlock research at headquarters.
function plantUnitFee(id) {
  const {stages}=worksRecipes[id]
  return Math.round(stages.reduce((sum,{type,count})=>sum+departments[type][4]*count,0)*100)/100
}
function plantSale(s,p,reserve=0) {
  const product=siteFor(p).product
  const qty=Math.max(0,Math.min(p.finished-reserve,p.nextSales))
  return {qty,revenue:Math.round(s.prices[product]*qty*100)/100}
}
function sellFinished(s,p,reserve=0) {
  if(!p?.owned||!p.finished||!p.nextSales||s.lost) return
  const site=siteFor(p),{qty,revenue}=plantSale(s,p,reserve)
  if(!qty) return
  const made=takeSiteStock(s,p.id,-1,qty)
  p.finished-=qty
  p.sold+=qty
  operatingSite(s,p,'sell',qty)
  recordSales(s,site.product,qty,p.id)
  p.nextSales-=qty
  p.net+=revenue
  book(s,revenue,site.name+' · '+products[site.product].name+' × '+qty,'sale',site.gate,p.id)
  paidSiteLot(s,p,site.product,made,revenue)
}

function startWorkshop(s,p,site) {
  if((p.director||supervision(s,p.id,'production'))&&directorPlan(s,p,site).hold) return false
  const m=site.material
  const local=!p.stock[m]
  if(local&&(supervision(s,p.id,'buying')||!p.sourceLocal||depotSpace(s,p.id)<=0||s.available[m]<1)) return false
  const cost=Math.round(((local?s.materials[m]:0)+plantUnitFee(site.product))*100)/100
  if(s.money<cost) return false
  const run=siteRun(s,p)
  if(run) run.started=true
  if(local) s.available[m]--
  else {
    takeSiteStock(s,p.id,m,1,site.product)
    p.stock[m]--
  }
  if(cost) book(s,-cost,site.name+' · '+(local?'Material und Bearbeitung':'Bearbeitung'),'works',plantPoint(p.id),p.id)
  p.net-=cost
  if(!supervision(s,p.id,'production')) directorResult(s,p,'kit',1,-cost)
  p.started=true
  return true
}

// Fixed stations in the three supplier yards are shared by production, drawing and the upgrade list.
const supplyShops={
  0:{tools:['steel','stamp'],w:9,pitch:4},
  2:{tools:['stamp','coat'],w:9,pitch:4},
  4:{tools:['turn','wire','engine'],w:6,pitch:5}
}
// The last step in a product plant is assembly. Supplier shops only have serial production steps.
function worksPace(p,preview) {
  if(!p.equipment&&!preview) return 1
  const site=siteFor(p),staged=stagedWorkshop(p)
  const recipe=staged?worksRecipes[site.product]:null
  const steps=staged?recipe.stages:supplyShops[site.material].tools
  const elapsed=[]
  for(let i=0;i<steps.length;i++) {
    const input=staged?steps[i].input:i-1
    const rate=preview?.slot===i?preview.rate:hardwareRate(null,p.equipment?.[i])
    elapsed[i]=(input<0?0:elapsed[input])+1/rate
  }
  return staged?recipe.duration/(1+Math.max(0,...elapsed)):steps.length/elapsed.at(-1)
}

// A legacy save already paid for its current kit. Replay only the elapsed processing time.
function plantShop(p) {
  if(p.shop) return p.shop
  const recipe=worksRecipes[siteFor(p).product]
  p.shop={assembly:0,tools:recipe.stages.map(({type})=>({type,stock:0,progress:0,paused:false}))}
  if(p.started&&p.work) processKit(p,recipe,p.work)
  return p.shop
}

// Parallel paths have their own clocks. Only time left after an input arrives can be spent on its consumer.
function processKit(p,recipe,amount,s) {
  const {stages,kit,duration}=recipe
  const {tools}=p.shop
  const elapsed=amount*duration
  const left=[]
  let progress=0
  for(let i=0;i<stages.length;i++) {
    const {input,count,depth}=stages[i],tool=tools[i]
    const available=input<0||tool.progress||tools[input].stock>=count
    const time=input<0?elapsed:left[input]
    let spare=tool.progress===1?elapsed:0
    const drive=p.equipment?.[i]
    const rate=drive?hardwareRate(null,drive):1
    if(rate&&!tool.paused&&tool.progress<1&&available&&time>0) {
      if(!tool.progress&&input>=0) tools[input].stock-=count
      tool.progress+=time*rate
      if(tool.progress>=1-1e-9) {
        // Consumers inherit wall time. A faster saw cannot also accelerate the joiner.
        spare=Math.max(0,tool.progress-1)/rate
        tool.progress=1
        tool.stock=count

        // Replaying the work from a legacy save has no live company or new output.
        if(s&&p.owned&&drive) proveModernization(s,drive,siteFor(p).product)
      }
    }
    left.push(spare)
    if(tool.progress) progress=Math.max(progress,depth+tool.progress)
  }

  // The final line accepts complete kits only. Half-fitted parts stay on the line during a takeover.
  let time=elapsed
  for(const i of kit) time=p.shop.assembly||tools[i].stock?Math.min(time,left[i]):0
  if(time>0) {
    if(!p.shop.assembly) for(const i of kit) tools[i].stock--
    p.shop.assembly+=time
    progress=duration-1+p.shop.assembly
  }
  if(p.shop.assembly<1-1e-9) {
    p.work=Math.round(progress/duration*1e12)/1e12
    return
  }
  const surplus=Math.max(0,(p.shop.assembly-1)/duration)
  p.work=0
  p.shop.assembly=0
  for(const tool of tools) tool.progress=0
  return surplus
}

function runNeighbour(s,p,site,dt) {
  if(!p.open||p.rival?.incident) return
  const rate=p.owned?site.lot*activeHalls(s,p)*plantStaffFactor(s,p):independentOutput(s,p)
  if(!rate) return
  plantShop(p)
  let amount=dt*rate/MONTH
  while(amount>1e-10) {
    if(!p.started) {
      if(p.owned) {
        if(!startWorkshop(s,p,site)) return
      } else {
        if(!p.stock[site.material]) return
        p.stock[site.material]--
        p.started=true
      }
      amount+=p.work
    }
    amount=processKit(p,worksRecipes[site.product],amount,s)
    if(amount===undefined) return
    p.started=false
    p.finished++

    // Inherited work in progress completes physically but cannot prove a new production run.
    const run=p.owned&&s.siteLedger?.sites[p.id]
    if(run?.started&&!s.trial&&!s.design) {
      observeSiteOutput(s,p,-1,1)
      delete run.started
    }
    operatingSite(s,p,'produce',1)
    p.completed++
    p.produced++
    editionOutput(s,site.product,p)
    if(p.owned) recordWaste(s,site.product,1)
  }
}

function stagedWorkshop(p) {
  return siteFor(p).product!==undefined
}

// The same workshop keeps its batch, machine switches and inventory across a change of ownership.
const runWorkshop=runNeighbour

// First reserve the goods for the company's trucks. Only remaining stock goes to market.
function closeWorkshop(s,p,site,reserve=0) {
  p.output=p.completed
  p.completed=0
  p.nextSales=plantDemand(s,p)
  if(p.wholesale&&!supervision(s,p.id,'sales')) {
    const sold=p.sold,balance=p.net
    sellFinished(s,p,reserve)
    directorResult(s,p,'sell',p.sold-sold,p.net-balance)
  }
  const fee=plantFee(s,p)
  p.net-=fee
  book(s,-fee,site.name+' · Fixkosten','works',plantPoint(p.id),p.id)
}

function supplierUnitCost(m) {
  return Math.max(.4,products[m].cost*.56)
}

// Each branch can buy feedstock on the local market or use blanks sent from another site.
function operatePlant(s,p) {
  const site=siteFor(p),m=site.material
  if(!p.owned) {
    if(site.product===undefined) {
      p.output=independentOutput(s,p)
      p.produced+=p.output
    } else {
      p.output=p.completed
      p.completed=p.finished=0
    }
    p.stock[m]=Math.round(site.lot*activeHalls(s,p)*(1.15+.45*Math.sin(s.month/2+p.id)))
    return
  }
  if(site.product!==undefined) return
  const fee=plantFee(s,p)
  const capacity=p.open?Math.floor(site.lot*activeHalls(s,p)*worksPace(p)*plantStaffFactor(s,p)):0
  let qty=Math.min(capacity,depotSpace(s,p.id)+(m?Math.min(capacity,p.stock[0]):0))
  if(p.director||supervision(s,p.id,'production')) {
    const {target,stock}=directorPlan(s,p,site)
    qty=Math.min(qty,Math.max(0,target-stock))
  }
  const price=supplierUnitCost(m)
  qty=releaseBatch(s,p,qty,price,fee)
  const metal=m?Math.min(qty,p.stock[0]):0
  const costs=Math.ceil(qty*price-metal*.92)
  if(s.money<costs+fee) qty=0
  p.output=qty
  p.produced+=qty
  operatingSite(s,p,'produce',qty)
  if(qty) {
    recordWaste(s,m,qty)
    takeSiteStock(s,p.id,0,metal,m)
    p.stock[0]-=metal
    p.stock[m]+=qty
    observeSiteOutput(s,p,m,qty)

    // Production in a supplier yard passes through every station in sequence.
    if(p.equipment) for(const tool of Object.values(p.equipment)) proveModernization(s,tool,m)
  }
  const charge=fee+(qty?costs:0)
  book(s,-charge,site.name+' · Löhne und Material','works',plantPoint(p.id),p.id)
  p.net-=charge
  if(!supervision(s,p.id,'production')) directorResult(s,p,'produce',qty,-charge)
  const keep=Math.max(site.lot,routeReserve(s,p.id,m))
  if(!p.director&&p.wholesale&&!supervision(s,p.id,'sales')&&p.stock[m]>keep) sellDepot(s,p.id,m,p.stock[m]-keep)
}

function freeStock(s,from,m) {
  if(from) {
    const p=plantAt(s,from)
    return p.stock[m]+(siteFor(p).product===9&&m===10?p.finished:0)
  }

  // Stock stays on the books until the stroke. Neither the feeder nor its
  // loaded handcart can supply a second line, a sale or a works transfer.
  const reserved=s.feeder?.product===m?s.feeder.qty+(s.feeder.incoming||0):0
  return Math.max(0,availableBlanks(s,m)-reserved)
}

const loadingSeconds=1
const vehicles=[
  {name:'Kombi',lot:6,speed:3.3,cost:1},
  {name:'Lastwagen',lot:motorTypes.fleet.loads[0],speed:2.1,cost:3}
]

// A visiting director leaves the reserved space and stops at the other factory’s gate.
function forecourt(id) {
  const [x,y]=addresses[id].gate
  if(id===3) return {a:13.45,b:y+2.7,vx:1,vy:0,exit:16,garden:[8.15,y+2.95]}
  if(id===9) return {a:x+3.98,b:20.55,vx:0,vy:-1,exit:18,garden:[x-5.8,20.56]}
  if(!sites[id]&&!addresses[id].north) return {a:x+3.55,b:y,vx:1,vy:0,exit:x+6.8,garden:[x-3.52,y]}
  return {a:x-4.18,b:12.58,vx:0,vy:1,exit:15,garden:[x-2.02,13.04]}
}

// Southern plants need a service road around the wall to reach their loading bays.
function driveway(id,outbound,home) {
  if(id===home) {
    const {a,b}=forecourt(id)
    return id===3?[[a,b],[outbound?18.18:16.8,b]]:[[a,b]]
  }
  const [x,y]=addresses[id].gate
  if(id===3) return [[x,y],[outbound?18.18:16.8,y]]
  if(sites[id]||addresses[id].north) return [[x,y]]
  return [[x,y],[x,y+2],[x+6.8,y+2]]
}
function itinerary(from,to,home) {
  const start=driveway(from,true,home),end=driveway(to,false,home)
  const x=start.at(-1)[0],a=end.at(-1)[0]
  const lane=a>x?17.15:15.82
  return [...start,[x,lane],[a,lane],...end.reverse()]
}

function tripPrice(s,type) {
  const saving=s.mayor?.roadUntil>s.month?1:0
  return Math.max(0,vehicles[type].cost-(hasTech(s,12)?1:0)-saving)
}

function dispatchTrip(s,from,to,material,type,limit=Infinity,car) {
  const v=vehicles[type],n=s.network
  if(!v||from===to||!siteOwned(s,from)||!siteOwned(s,to)||!products[material]||s.lost) return false
  const qty=Math.min(limit,routeCapacity(s,{type}),freeStock(s,from,material),depotSpace(s,to))
  car??=n.fleet.cars.find(c=>c.type===type&&!carTrip(s,c.id)&&roadCapacity(c)>=qty)
  if(!car||carTrip(s,car.id)||roadCapacity(car)<qty) return false
  type=car.type
  const fee=tripPrice(s,type)
  if(!Number.isInteger(qty)||qty<=0||s.money<fee||n.trips.some(t=>t.from===from&&t.to===to)) return false
  const source=depot(s,from)
  const boards=from&&siteFor(source).product===9&&material===10?Math.min(qty,source.finished):0
  const trip={from,to,material,qty,type,vehicle:car.id,fee,departure:s.month,leg:0,offset:0,wait:loadingSeconds,returning:false}
  if(type===1) trip.motor=car.model
  else trip.vintage=car.model.year
  loadSiteLot(s,trip,boards)
  if(boards) source.finished-=boards
  source.stock[material]-=qty-boards

  // Move internal deliveries at inventory cost. A truck must not manufacture a profit at either end.
  if(from) source.transfers=(source.transfers||0)+qty*products[material].cost
  if(fee) book(s,-fee,vehicles[type].name+' · '+addresses[from].town+' nach '+addresses[to].town,'freight',addresses[from].gate,from)
  if(!to) trip.cost=fee+qty*products[material].cost
  if(!fleetSpace(s,trip)) trip.queued=true
  n.trips.push(trip)
  if(from) operatingSite(s,source,'dispatch',qty)
  announce(s,vehicles[type].name+' bringt '+qty+' × '+products[material].material+' nach '+addresses[to].town+'.','info','fleet','freight-out')
  return true
}

const drivewayCut=1.1
function tripPose(t) {
  const home=t.kind?t.from:undefined
  const points=t.returning?itinerary(t.to,t.from,home):itinerary(t.from,t.to,home)
  const [x,y]=points[t.leg],[a,b]=points[t.leg+1]
  const vx=Math.sign(a-x),vy=Math.sign(b-y)
  const length=Math.abs(a-x)+Math.abs(b-y)
  let px=x+vx*t.offset,py=y+vy*t.offset,turn=0

  // Cut the northern corners at 45° in world space. The tail stays out of the opposing lane.
  // Keep the original leg lengths and offsets so a saved journey still resumes on the same road.
  const cut=drivewayCut
  if(vx<0&&y===15.82) {
    if(points[t.leg-1][1]<y&&t.offset<cut) {
      turn=1
      py-=cut-t.offset
    } else if(points[t.leg+2][1]<y&&length-t.offset<cut) {
      turn=-1
      py-=cut-(length-t.offset)
    }
  } else if(vy&&Math.max(y,b)===15.82) py-=cut*(py-Math.min(y,b))/length

  // The longest saloon needs its extra half-length before pivoting. Keep the driveway
  // centre unchanged for vehicles already beside a stopped car in a saved game.
  if(t.kind&&t.returning&&t.from===9&&t.car===4&&vx<0&&t.leg===points.length-3)
    px-=.12*Math.max(0,1-(length-t.offset)/cut)

  // A single-lane driveway belongs to one truck until the rear axle is clear of the gate.
  let gate
  if(!t.leg||t.leg===1&&t.offset<2.6) gate=t.returning?t.to:t.from
  if(t.leg===points.length-2||t.leg===points.length-3&&length-t.offset<=turnDistance) gate=t.returning?t.from:t.to
  return {x:px,y:py,vx,vy,turn,length,end:t.leg===points.length-2,gate}
}

function drive(s,t,dt,road) {
  if(t.queued) {
    if(!fleetSpace(s,t)&&(!road||fleetSpace(s,t,true)||!waitOnRoad(s,t,dt))) return
    delete t.queued
    if(!t.roadRecovery) clearRoadWait(s,t)
    if(road) return
  }
  if(t.wait>0) {
    t.wait-=dt
    return
  }
  const pose=tripPose(t)
  let distance=Math.min(pose.length-t.offset,tripSpeed(t)*dt)
  if(road) {
    distance=fleetRoadStep(s,t,pose,distance,dt,road)
    if(!distance&&pose.length>t.offset) return
  }
  if(t.offset+distance<pose.length-1e-8) {
    t.offset+=distance
    return
  }
  t.offset=0
  if(!pose.end) {
    t.leg++
    return
  }
  if(road) clearRoadWait(s,t)
  if(t===s.network.meeting) {
    if(t.returning) delete s.network.meeting
    else {
      finishTalks(s,t)
      t.returning=true
      t.leg=0
      t.wait=8
      if(road&&!fleetSpace(s,t)) t.queued=true
    }
    return
  }
  if(t.returning) {
    s.network.trips.splice(s.network.trips.indexOf(t),1)
    retryPickups(s)
    return
  }
  const destination=depot(s,t.to)
  if(!t.to) {
    valueDelivery(s,{product:t.material,qty:t.qty,cost:t.cost})
    flowReceive(s,t.material,t.qty)
  }
  destination.stock[t.material]+=t.qty
  receiveSiteLot(s,t)
  rememberDelivery(s,t)
  if(t.to) destination.transfers=(destination.transfers||0)-t.qty*products[t.material].cost
  s.network.mileage++
  t.returning=true
  t.leg=0
  t.wait=1.5
  if(road&&!fleetSpace(s,t)) t.queued=true
  announce(s,siteAt(s,t.to).name+' hat '+t.qty+' × '+products[t.material].material+' erhalten.','info','fleet','freight-in')
}

// An old monthly line has no settings. Keep its vehicle, full load and normal turn in the queue.
const serviceIntervals=[1,2,3],serviceReserves=[0,6,12,24,48],serviceLimits=[6,12,...motorTypes.fleet.loads]
const missedTrips={vehicle:'Wartet auf Fahrzeug',busy:'Anschluss verpasst',stock:'Keine freie Ware',space:'Ziellager voll',
  cash:'Geld fehlt',closed:'Werk nicht erreichbar'}
function routeCapacity(s,r,model) {
  const max=model?motorLoad('fleet',model):fleetLimit(s)||vehicles[1].lot
  return Math.min(max,r.limit??Infinity,r.type===0?vehicles[0].lot:Infinity)
}
function routeReserve(s,from,material) {
  let floor=0
  for(const r of s.network.routes) {
    if(r.from===from&&r.material===material) floor=Math.max(floor,r.reserve||0)
  }
  return floor
}
function validService({interval=1,limit=24,reserve=0,priority=false,auto=false,type}) {
  return serviceIntervals.includes(interval)&&serviceLimits.includes(limit)&&serviceReserves.includes(reserve)&&
    typeof priority==='boolean'&&typeof auto==='boolean'&&(!auto||type===1)
}

// The same quote drives the preview, a one-off dispatch and a scheduled run.
// A missed pickup never reserves space or debits a fare. Other lines can use the unused capacity.
function shipmentQuote(s,r) {
  const {from,to,material}=r
  if(!siteOwned(s,from)||!siteOwned(s,to)||from===to||!vehicles[r.type]||!products[material]||
      from&&!plantAt(s,from).open||to&&!plantAt(s,to).open) return {issue:'closed',qty:0}
  let stock=freeStock(s,from,material)-(r.reserve||0)
  const space=depotSpace(s,to)
  if(r.managed) {
    const p=plantAt(s,from)
    const need=p?.director&&directorOrders(s,p,siteFor(p))
    if(!need||!need.express||need.material!==material) return {issue:'closed',qty:0}
    stock=Math.min(need.express,stock-need.booked)
  }
  const qty=Math.max(0,Math.min(routeCapacity(s,r),space,stock))
  const car=qty&&freeCar(s,qty)
  const type=car?car.type:qty<=vehicles[0].lot?0:1
  const fee=tripPrice(s,type)
  const busy=s.network.trips.some(t=>t.from===from&&t.to===to)
  const issue=busy?'busy':stock<=0?'stock':space<=0?'space':!car?'vehicle':s.money<fee?'cash':''
  return {type,fee,qty,issue,car}
}
function sendShipment(s,r) {
  const {type,qty,issue,car}=shipmentQuote(s,r)
  if(issue) return issue
  if(!dispatchTrip(s,r.from,r.to,r.material,type,qty,car)) return 'busy'
  if(r.managed) directorResult(s,plantAt(s,r.from),'express',qty,-tripPrice(s,type))
  return ''
}
function runServices(s) {
  const due=s.network.routes.filter(r=>(r.next??s.month)<=s.month)
  for(const r of due) {
    r.next=s.month+(r.interval||1)
    r.waiting??=s.time
  }
  retryPickups(s)
}

// Editing a service updates future departures only. An existing trip always finishes as booked.
function setService(s,r) {
  if(s.lost||r.from===r.to||!siteOwned(s,r.from)||!siteOwned(s,r.to)||!vehicles[r.type]||
      !products[r.material]||!validService(r)) return false
  const routes=s.network.routes
  const existing=routes.find(item=>item.from===r.from&&item.to===r.to)
  if(existing) {
    if((existing.interval||1)!==(r.interval||1)) existing.next=s.month+(r.interval||1)
    Object.assign(existing,r)
    if(existing.waiting!==undefined) retryPickups(s)
  } else {
    routes.push({...r,next:s.month+(r.interval||1)})

    // One new scheduled connection completes the ambition, even if the first truck waits for stock.
    careerFirst(s,'link',{from:r.from,to:r.to,material:r.material})
    const issue=sendShipment(s,r)
    if(issue&&issue!=='busy') routes.at(-1).missed=issue
    if(issue==='vehicle') routes.at(-1).waiting=s.time
  }
  return true
}
function toggleRoute(s,from,to,material,type,rules={}) {
  if(s.lost) return
  const routes=s.network.routes
  const i=routes.findIndex(r=>r.from===from&&r.to===to)
  if(i>=0) routes.splice(i,1)
  else setService(s,{...rules,from,to,material,type})
}

// Only the founding contract can earn the rush fee. A late start keeps one ordinary truck and invoice.
// A parallel line may finish first while the opening order still has an instalment.
function openingContract(s,j=s.job) {
  if(!j||j.spot||j.internal||bindingOrder(j)) return false
  if(j.source==='opening') return true

  // Keep the original provenance and career of a pre-ledger company.
  const id=s.foundingProduct??0,industry=startingIndustries[id]
  return !s.deliveries&&j.source==='legacy'&&industry&&j.product===id&&j.qty===industry.qty&&!j.since&&
    j.due===(j.extended?11:8)&&[customers[industry.buyer],formerBuyers[industry.buyer]].includes(j.name)
}
function rushPending(s) {
  return s.network.holiday==='offen'&&openingContract(s)&&!s.job.firstDrop&&s.job.qty>24
}
function holidayDelivery(s) {
  const n=s.network
  if(n.holiday!=='offen') return
  const buyer=currentBuyers(s)[startingIndustries[s.foundingProduct??0].buyer]
  if(s.month>=2) {
    n.holiday='verpasst'
    noteAchievement(s,'missed',{qty:s.delivered,customer:buyer})
    announce(s,s.foundingProduct?'Der Eilzuschlag entfällt. Der Restauftrag bleibt bestehen.':
      'Die Weihnachtskekse gehen in Papiertüten. Der Restauftrag bleibt bestehen.')
  } else if(s.delivered>=24&&rushPending(s)&&(!boxedGoods(s.job)||shippingTruckReady(s))) {
    n.holiday='geliefert'
    changeReputation(s,5)
    book(s,32,'Weihnachts-Eilauftrag · '+buyer,'sale',shippingBay(s))
    noteAchievement(s,'premium',{qty:24,amount:32,customer:buyer})
    sendTruck(s,24)
    invoiceFirstDrop(s,24)
    celebrate(s,s.foundingProduct?buyer+' · 24 × '+products[s.foundingProduct].name+' · Weihnachts-Eilauftrag · +32 M':
      '24 Dosen zum Fest! Die Keksfabrik schickt 32 M und ein Päckchen Lebkuchen.','account','premium')
  }
}

function changeReputation(s,amount) {
  s.network.reputation=Math.max(0,Math.min(100,s.network.reputation+amount))
}

function customerResult(s,j,late) {
  const n=s.network
  if(j.spot) return
  const client=n.clients[j.name]??={orders:0,late:0}
  client.orders++
  if(late) client.late++
  rememberShipment(s,j,late)
  recordInvoice(s,client,j,late)
  if(!j.complaint) {
    changeReputation(s,late?-7:2)
    changeFavor(s,late?-3:1)
  }
}

// The same three binding prices are available in every quarterly tender.
const tenderDiscounts=[0,5,10]
function tenderRound(s) { return Math.floor(s.month/3) }
function tenderFor(s) {
  const round=tenderRound(s)
  const eligible=s.skills.filter(id=>!dockMissing(s,id))
  const m=eligible[round%eligible.length]??0
  const buyers=currentBuyers(s)
  const name=buyers[(round+1)%buyers.length]
  const qty=96+24*(round%3)
  const price=Math.round(s.prices[m]*1.31*100)/100
  return {round,name,qty,price,product:m,due:s.month+Math.ceil(qty/20)+2,tender:true}
}

function tenderPrice(t,discount) { return Math.round(t.price*(100-discount))/100 }
function tenderScore({reputation,orders,discount}) {
  const loyalty=Math.min(12,orders*2),rebate=discount*3
  return {loyalty,rebate,total:reputation+loyalty+rebate}
}

// Keep the signed quote and both sides of the comparison as they stood on the award date.
function submitTender(s,discount) {
  const n=s.network,t=tenderFor(s)
  if(n.round===t.round||s.lost||!tenderDiscounts.includes(discount)) return
  n.round=t.round
  const {orders=0,late=0}=n.clients[t.name]||{}
  const rivals=n.plants.filter(p=>!p.owned)
  const opponent=rivals[t.round%rivals.length]
  const threshold=opponent?52+Math.round(Math.sin(t.round*4)*12):35
  t.price=tenderPrice(t,discount)
  const result=n.tenderResult={...t,month:s.month,discount,reputation:n.reputation,orders,late,threshold,
    rival:opponent?siteFor(opponent).name:'einen auswärtigen Anbieter'}
  const won=tenderScore(result).total>=threshold
  if(won) selectOrder(s,t)
  n.decision=won?t.name+' nimmt unser Angebot über '+unitMark(t.price)+' je Stück an.':'Zuschlag an '+result.rival+'.'
  announce(s,n.decision,won?'success':'warning','tender')
}

// An owned workshop can straddle payroll. Split its working time without advancing freight twice.
function advanceOwnedWorks(s,dt,plants=allPlants(s)) {
  for(const p of plants) if(p.owned) {
    p.opening??=p.net+plantInventory(p)
    const site=siteFor(p)
    if(site.product!==undefined) runWorkshop(s,p,site,dt)
  }
}

// Workshop output is budgeted per month. Freight runs at the vehicle's speed in tiles per second.
function advanceNetwork(s,dt,ownedDays=dt) {
  const n=s.network
  observeFleet(s)
  if(n.holiday==='offen') holidayDelivery(s)
  if(n.auction) advanceAuction(s)
  const plants=allPlants(s)

  // Run independent works in short batches, even when they are outside the camera.
  const closing=n.lastMonth!==s.month
  n.worksElapsed=(n.worksElapsed||0)+dt
  const batch=closing?Math.max(0,MONTH-(n.worksDays||0)):n.worksElapsed>=.125?n.worksElapsed:0
  if(batch||closing) {
    n.worksDays=closing?0:(n.worksDays||0)+batch
    n.worksElapsed=0
  }
  for(const p of plants) {
    if(p.offer&&p.offer.reply<=s.time) answerOffer(s,p)
    if(batch&&!p.owned) {
      const site=siteFor(p)
      if(site.product!==undefined) runNeighbour(s,p,site,batch)
    }
  }
  if(ownedDays) advanceOwnedWorks(s,ownedDays,plants)
  if(closing) {
    n.lastMonth=s.month
    for(const p of plants) operatePlant(s,p)
    closeRivalSales(s,plants)
    runServices(s)
    for(const p of plants) {
      const site=siteFor(p)
      const reserve=p.owned&&p.director?settleDirector(s,p,site):site.product===9?routeReserve(s,p.id,10):0
      if(p.owned&&site.product!==undefined) closeWorkshop(s,p,site,reserve)
      settleInvestment(s,p,p.output)
    }
    if(n.land) openBranches(s)
    rivalMonth(s)
    updateVolumes(s)

    // Press time follows settlement, including dividends from the last workshop.
    const issue=s.news[0]
    if(issue.month===s.month&&issue.finance) issue.finance.quotes=regionalQuotes(s)
  }
  advanceRoads(s,motionSeconds(dt))
}
function hasTech(s,id) {
  const product=techProduct(id)
  return product===null?s.network.upgrades.includes(id):s.skills.includes(product)
}
