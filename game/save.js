'use strict'

let savedMonth=0
function serialize(s) {
  return JSON.stringify({format:'factory-1',state:{...s,doors:Array.from(s.doors)}})
}

function saveLocal(key) {
  try {
    localStorage.setItem('factory-'+key,serialize(state))
    return true
  } catch {
    announce(state,'Kein lokaler Speicher verfügbar. Nutze den Export.')
    return false
  }
}

// Only load records with known object kinds, bounded indices and plain text for the UI.
function deserialize(text) {
  const fail=()=>{throw Error('Dateiformat')}
  if(typeof text!=='string'||text.length>16000000) fail()
  const data=JSON.parse(text,(key,v)=>{
    if (typeof v==='string' && /[<>"']/.test(v)||key==='__proto__'||key==='constructor') fail()
    if(typeof v==='number'&&!Number.isFinite(v)) fail()
    return v
  })
  const s=data.state
  const product=i=>Number.isInteger(i)&&i>=0&&i<products.length
  if (data.format!=='factory-1'||!s||!Number.isFinite(s.money)||!Number.isFinite(s.time)||
      !Number.isInteger(s.month)||s.month<0||s.time<0||!product(s.product)||!s.cart||!s.lift) fail()
  const lists=['presses','doors','workers','applicants','objects','lines','news','messages','ledger','accounts','stock',
    'prices','materials','available','contracts','parcels','skills','checks','taxes','sales']
  if (lists.some(k=>!Array.isArray(s[k]))||s.presses.length!==2||!s.news.length||
      !s.workers.length||s.workers.length>2000||s.objects.length>800||s.lines.length>160) fail()
  if (!s.doors.every(n=>doors.includes(n))||!s.doors.includes(5)||!s.skills.every(product)) fail()
  const quotes=['stock','prices','materials','available','contracts']
  if(quotes.every(k=>s[k].length===classicCount)) {
    // Preserve the actual prices, contracts and random sequence in first-edition saves.
    const extra={...s,sales:[],stock:products.map(()=>0),prices:[],materials:[],available:[]}
    refreshMarket(extra)
    for(const key of quotes) s[key].push(...extra[key].slice(classicCount))
    if(s.network) {
      if(!Array.isArray(s.network.plants)||s.network.plants.length!==3) fail()
      for(const plant of s.network.plants) {
        if(!Array.isArray(plant.stock)||plant.stock.length!==classicCount) fail()
        plant.stock.push(...extra.stock.slice(classicCount))
      }
      s.network.plants.push(...newNetwork().plants.slice(3))
    }
  }
  for(const name of quotes) if(s[name].length!==products.length) fail()
  validateComponents(s,fail)
  for(const w of [...s.workers,...s.applicants]) {
    if(!Number.isInteger(w.serial)||!crew[w.look]||!Number.isInteger(w.look)||typeof w.name!=='string'||!Number.isFinite(w.wage)) fail()
    if(w.agent&&![w.agent.x,w.agent.y,w.agent.frac,w.agent.dx,w.agent.dy].every(Number.isFinite)) fail()
    if(w.pastime&&(!Object.hasOwn(idleTasks,w.pastime)||!Number.isFinite(w.idleSince))) fail()
  }
  for(const o of s.objects) {
    if(!Object.hasOwn(buildables,o.type)||!Number.isInteger(o.x)||!Number.isInteger(o.y)||!owned(s,o.x,o.y)) fail()
    const expected=footprint(o.type,o.x,o.y,o.rot)
    if(o.w!==expected.w||o.d!==expected.d||o.lineId&&!s.lines.some(l=>l.id===o.lineId)) fail()
  }
  for(const l of s.lines) {
    if(!product(l.product)||!['press','bench'].every(type=>s.objects.some(o=>o.type===type&&o.lineId===l.id))) fail()
  }
  if(!s.news.every(n=>Array.isArray(n.stories)&&Number.isInteger(n.month))) fail()
  for(const o of [s.job,s.nextOrder,s.purchase,...s.contracts]) if(o&&!product(o.product)) fail()
  const extra=count(s,'buffer')*rackSize
  if(!s.presses.every(p=>Number.isInteger(p.buffer)&&p.buffer>=0&&p.buffer<=stages.cart.base+extra)) fail()
  if(!Number.isFinite(s.cart.load)||s.cart.load<0||s.cart.load>6) fail()
  if(!s.network) {
    s.network=newNetwork()
    s.network.lastMonth=s.month
    if(s.month>=2) s.network.holiday='verpasst'
  }
  validateDistrict(s,fail)
  validateRail(s,fail)
  s.water??=waterState()
  validateWater(s,fail)
  const measured=o=>o&&typeof o==='object'&&[o.usage??0,o.observed??0].every(Number.isFinite)&&
    (o.usage??0)>=0&&(o.usage??0)<=1&&(o.observed??0)>=0&&(o.observed??0)<=12
  if(![...s.objects,...s.presses].every(measured)||s.gauge&&!['pack','cart','lift'].every(k=>measured(s.gauge[k]))) fail()
  if(s.productionMode!==undefined&&(!Object.hasOwn(productionModes,s.productionMode)||s.productionMode==='jit'&&!hasTech(s,jitTech))) fail()
  for(const id of [s.paceStation,s.constraint]) if(id&&!stageKeys.includes(id)) fail()
  for(const rack of s.objects) if(rack.type==='buffer'&&rack.station!=null&&
      !stageKeys.includes(rack.station)&&!/^line-\d+$/.test(rack.station)&&
      !(rack.station.startsWith('part-')&&Object.hasOwn(departments,rack.station.slice(5)))) fail()
  if(s.research&&(!Number.isInteger(s.research.id)||!techniques[s.research.id]||!Number.isFinite(s.research.remaining))) fail()
  s.posts??=Array.from({length:9},(_,i)=>i)
  s.replacement??=true
  s.doors=new Set(s.doors)
  return s
}

function restore(text) {
  try {
    const next=deserialize(text)
    state=next
    building=false
    overlay='Keine'
    staffPage=0
    selected=marketIndex=null
    layers.clear()
    savedMonth=state.month
    setSpeed(0)
    panels.replaceChildren()
    announce(state,'Spielstand geladen. Leertaste zum Fortsetzen.')
  } catch {
    announce(state,'Der Spielstand ist nicht lesbar.')
  }
}

function readSlot(key) {
  try {
    return localStorage.getItem('factory-'+key)
  } catch {
    return null
  }
}

function manageSave(action) {
  if(action==='save'&&saveLocal('manual')) announce(state,'Spielstand gespeichert.')
  if(action==='load'||action==='autosave') {
    const text=readSlot(action==='load'?'manual':'autosave')
    if(!text) return announce(state,'Kein Spielstand in diesem Speicherplatz.')
    restore(text)
  }
  if(action==='export') {
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([serialize(state)],{type:'application/json'}))
    a.download='Factory-'+state.month+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  if(action==='import') {
    const input=document.createElement('input')
    input.type='file'
    input.accept='.json'
    input.onchange=async()=>{if(input.files[0]) restore(await input.files[0].text())}
    input.click()
  }
}

// Validate route endpoints, remaining cargo and motion before the first frame after import.
function validateDistrict(s,fail) {
  const n=s.network
  const natural=x=>Number.isSafeInteger(x)&&x>=0
  const stock=a=>Array.isArray(a)&&a.length===products.length&&a.every(natural)
  if(!stock(s.stock)||!Array.isArray(n.plants)||n.plants.length!==sites.length-1||!n.parts||!n.clients||
     !Array.isArray(n.routes)||!Array.isArray(n.trips)||!Array.isArray(n.upgrades)||!Number.isFinite(n.reputation)) fail()
  if(!n.upgrades.every(i=>natural(i)&&techProduct(i)===null&&techniques[i])) fail()
  if(!s.parcels.every(i=>natural(i)&&plots[i])||s.plots!==s.parcels.length||new Set(s.parcels).size!==s.plots) fail()
  for(const [key,qty] of Object.entries(n.parts)) {
    if(!Object.hasOwn(departments,key)||!natural(qty)||qty>partCapacity+count(s,'buffer')*rackSize) fail()
  }
  for(const [i,p] of n.plants.entries()) {
    if(p.id!==i+1||!stock(p.stock)||![1,2,3].includes(p.level)||!natural(p.ask)||!natural(p.counter)) fail()
    if(sites[p.id].product!==undefined&&(![p.finished,p.sold,p.completed,p.nextSales].every(natural)||
       !Number.isFinite(p.work)||p.work<0||p.work>=1||typeof p.sourceLocal!=='boolean'||typeof p.started!=='boolean')) fail()
    if(p.offer&&(p.owned||!natural(p.offer.amount)||!natural(p.offer.limit)||!Number.isFinite(p.offer.reply))) fail()
  }
  for(const list of [n.trips,n.routes]) {
    const seen=new Set()
    for(const t of list) {
      const pair=t.from+'-'+t.to
      if(!natural(t.from)||!natural(t.to)||!siteOwned(s,t.from)||!siteOwned(s,t.to)||t.from===t.to||seen.has(pair)||
         !natural(t.material)||!products[t.material]||!natural(t.type)||!vehicles[t.type]) fail()
      seen.add(pair)
      if(list===n.trips) {
        const path=t.returning?itinerary(t.to,t.from):itinerary(t.from,t.to)
        if(!natural(t.qty)||t.qty<1||t.qty>vehicles[t.type].lot||!natural(t.leg)||t.leg>=path.length-1||
           !Number.isFinite(t.offset)||t.offset<0||t.offset>tripPose(t).length||!Number.isFinite(t.wait)) fail()
      }
    }
  }
}
