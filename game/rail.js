'use strict'

// A private siding north of the industrial district. Each car carries one sealed batch.
const railCost=540,railLoad=24,railFare=6
const railY=-21,railStop=5,railPitch=4
const railRun=15,railCycle=5,railDrop=.78
const railDesk=[12,railY+2,2]

function railInbound(s,material) {
  const t=s.rail?.train
  if(!t||material!=null&&material!==t.product) return 0
  return (t.cars-t.unloaded)*railLoad
}

function railValue(s) {
  const t=s.rail?.train
  return t?railInbound(s)*products[t.product].cost:0
}

function buildRail(s,seconds=14) {
  if(s.rail||s.lost||!hasTech(s,railTech)||s.money<railCost) return false
  s.rail={product:s.product,cars:2,auto:false,train:null,received:0}
  startAssembly(s,s.rail,seconds)
  s.assetValue+=railCost
  book(s,-railCost,'Gleisanschluss','investment',railDesk)
  announce(s,'Güterbahnhof · Im Bau','info','rail')
  return true
}

function railQuote(s) {
  const {product,cars}=s.rail
  const qty=cars*railLoad
  const full=blankCost(s,product,qty)
  const cost=blankCost(s,product,qty,80)+railFare
  const issue=s.rail.train?'Gleis belegt':s.embargo===s.vendor?'Lieferant gesperrt':
    s.available[product]<qty?'Liefermenge zu klein':storage(s).free<qty?'Zu wenig Lagerplatz':
    s.money<cost?'Zu wenig Geld':''
  return {qty,cost,saving:full-cost,issue}
}

function orderRail(s) {
  const r=s.rail
  if(!r||s.lost||!s.skills.includes(r.product)) return false
  const {cost,qty,issue}=railQuote(s)
  if(issue) return false

  // Lock the purchase price and reserve cargo and warehouse space before the train departs.
  s.available[r.product]-=qty
  r.train={product:r.product,cars:r.cars,elapsed:0,unloaded:0,cost,vendor:s.vendor}
  book(s,-cost,'Bahnfracht · '+products[r.product].material+' × '+qty,'material',railDesk)
  announce(s,'Güterzug unterwegs · '+qty+' × '+products[r.product].material,'info','rail','train')
  return true
}

function railDuration(t) { return 2*railRun+t.cars*railCycle }
function railPaused(s,t) {
  return t.elapsed>=railRun&&t.elapsed<railDuration(t)-railRun&&!!(s.strike||s.incident)
}

// The locomotive brakes for four seconds at the buffer stop and pushes the empty cars back out.
function railPosition(t) {
  const left=railRun-Math.min(railRun,t.elapsed,railDuration(t)-t.elapsed)
  return railStop-(left<4?left*left:8*left-16)
}

function advanceRail(s,dt) {
  const r=s.rail
  if(!r||s.lost) return
  const t=r.train
  if(!t) {
    if(!r.auto||s.time<(r.checkAt||0)||dockMissing(s,r.product)) return
    r.checkAt=s.time+1
    const ordered=s.purchase?.product===r.product?s.purchase.qty:0
    if(s.stock[r.product]+substitutesOnHand(s,r.product,0)+ordered+inbound(s,0,r.product)<=railLoad) orderRail(s)
    return
  }
  if(railPaused(s,t)) return
  t.elapsed+=dt
  if((s.strike||s.incident)&&t.elapsed-dt<railRun) t.elapsed=Math.min(t.elapsed,railRun)

  // Each crane drop releases its own batch. The remainder is still in transit for accounting.
  while(t.unloaded<t.cars&&t.elapsed>=railRun+(t.unloaded+railDrop)*railCycle) {
    t.unloaded++
    valueDelivery(s,{product:t.product,qty:railLoad,cost:t.cost/t.cars})
    const key='raw:'+t.product+':dock'
    countMeter(s,key+':rail',railLoad)
    countMeter(s,key+':seen')
    countMeter(s,key+':days',t.elapsed/secondsPerDay)
    flowReceive(s,t.product,railLoad)
    s.stock[t.product]+=railLoad
    if(!r.received) fileBrief(s,'rail',{product:t.product,qty:railLoad,inbound:true})
    r.received+=railLoad
    if(t.unloaded===t.cars) announce(s,'Güterzug entladen · '+t.cars*railLoad+' × '+products[t.product].material,'success','rail','train')
  }
  if(t.elapsed>=railDuration(t)) r.train=null
}

function validateRail(s,fail) {
  const r=s.rail
  if(r===undefined) return
  const material=id=>Number.isInteger(id)&&products[id]&&s.skills.includes(id)
  const validCars=n=>Number.isInteger(n)&&n>=1&&n<=3
  if(!r||!hasTech(s,railTech)||!material(r.product)||!validCars(r.cars)||typeof r.auto!=='boolean'||
    !Number.isSafeInteger(r.received)||r.received<0||r.received%railLoad||!Number.isFinite(r.checkAt??0)) fail()
  const t=r.train
  if(t===null) return
  if(!t||t.vendor!==undefined&&(!Number.isInteger(t.vendor)||!vendors[t.vendor])||
    t.cost!==undefined&&(!Number.isFinite(t.cost)||t.cost<0)||!validCars(t.cars)||!material(t.product)||!Number.isFinite(t.elapsed)||
    t.elapsed<0||t.elapsed>=railDuration(t)||!Number.isInteger(t.unloaded)) fail()
  let count=0
  while(count<t.cars&&t.elapsed>=railRun+(count+railDrop)*railCycle) count++
  if(t.unloaded!==count||r.received<count*railLoad||storage(s).used>storage(s).capacity) fail()
}

function railStage(s,t) {
  if(!t) return 'Gleis frei'
  if(railPaused(s,t)) return 'Entladung unterbrochen'
  if(t.elapsed<railRun) return 'Güterzug unterwegs'
  return t.elapsed<railDuration(t)-railRun?'Kran entlädt':'Leergut auf Rückfahrt'
}

function railPanel(s) {
  const r=s.rail
  const view=group(button(r?'Bahnhof zeigen':'Bauplatz zeigen','railFocus'),button('Stammwerk','locate:0'))
  if(!r) return row('Güterbahnhof',mark(railCost))+
    paragraph('Ein eigenes Ladegleis im Norden für bis zu 72 Einheiten pro Zug. Der Kran entlädt direkt ins Werkslager.')+
    paragraph('20 % Mengenrabatt, dazu 6 M Fracht je Zug.')+
    (hasTech(s,railTech)?group(button('Bahnhof bauen · '+mark(railCost),'railBuild',s.money<railCost),link('Bank','bank')):
      link('Gleisanschluss · Labor ab 1960','lab'))+view
  const t=r.train
  const stock=storage(s)
  const details=t?railFigure(s,t):row('Güterbahnhof',r.buildUntil>s.time?workDetails(s,r):railStage(s,t))
  const {qty,cost,saving,issue}=railQuote(s)
  const choices=s.skills.map(i=>button(products[i].material,'railMaterial:'+i,r.product===i))
  return details+view+'<hr>'+
    row(vendors[s.vendor],s.available[r.product]+' × '+products[r.product].material)+
    group(...choices)+row('Freie Lagerplätze',stock.free+' / '+stock.capacity)+
    group(...[1,2,3].map(n=>button(n+' × '+railLoad,'railCars:'+n,r.cars===n)))+
    row('Bahnfracht',qty+' × '+products[r.product].material+' · '+mark(cost))+
    row('Ersparnis gegenüber Lkw',mark(saving))+
    button(issue||'Zug bestellen','railOrder',!!issue)+settingSwitch('railAuto',r.auto)+
    (r.auto?paragraph('Die Bahn bestellt bei '+railLoad+' Stück oder weniger nach. Ware unterwegs zählt mit.'):'')+
    row('Per Bahn geliefert',r.received)+group(link('Markt','market'),link('Lager','storage'))
}

function focusRail(win) {
  focusLocation(win,...iso(2,railY,1),.93)
}

function railAction(s,command,arg,win) {
  const r=s.rail,n=Number(arg)
  switch(command) {
    case 'railFocus': focusRail(win);break
    case 'railBuild':
      planFixed('rail')
      break
    case 'railMaterial':
      if(r&&s.skills.includes(n)) r.product=n
      break
    case 'railCars':
      if(r&&[1,2,3].includes(n)) r.cars=n
      break
    case 'railOrder': orderRail(s);break
    case 'railAuto':
      if(r) r.auto=arg==='1'
      break
    default: return false
  }
  return true
}
