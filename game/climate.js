'use strict'

// Rebuild the air passages only when the player changes the hall. Furniture and people let air through.
const passages=new WeakMap()
function airPassages(s) {
  const prior=passages.get(s)
  if(prior?.revision===s.revision) return prior.tiles
  const floor=new Set()
  for(let x=0;x<13;x++) for(let y=hallBack(s);y<10;y++) {
    if(!fixedWall(s,x,y)) floor.add(cell(x,y))
  }
  for(const o of s.objects) if(o.type==='hall') floor.add(cell(o.x,o.y))
  for(const o of s.objects) if(o.type==='wall'||o.type==='pane') floor.delete(cell(o.x,o.y))
  const tiles=[]
  for(const k of floor) {
    const neighbors=[k-1,k+1,k-64,k+64].filter(n=>floor.has(n))
    tiles.push({k,x:Math.floor(k/64)-14,y:k%64-14,neighbors})
  }
  passages.set(s,{revision:s.revision,tiles})
  return tiles
}

// Monthly inspections include machines used earlier this month. Only running equipment emits right now.
function climateSources(s,monthly=false,inspect=false) {
  const sources=[]
  function add(p,run,dirty) {
    if(!p||p.removed||!dirty&&!(run.speed>1)) return
    const status=run.status??run.state
    const running=status==='Läuft'&&!(run.buildUntil>s.time)
    const fumesStop=inspect&&s.fumes>90&&(status==='Abgase'||status==='Stillstand')
    if(!running&&!fumesStop&&!(monthly&&run.worked)) return
    sources.push({p,dirty,fast:run.speed>1})
  }
  if(s.job) {
    const cell=activeFinisher(s)
    if(cell) {
      const tasks=activeStations(s)
      const active=tasks.find(p=>p.state==='Läuft')||tasks.find(p=>p.worked)||tasks[0]
      add(cell,active,products[s.product].exhaust)
    } else if(!s.finishRun) {
      add(s.presses[0],s.presses[0],products[s.product].exhaust)
      add(s.presses[1],s.presses[1],false)
    }
  }
  for(const l of s.lines) {
    if(l.remaining) add(s.objects.find(o=>o.type==='press'&&o.lineId===l.id),l,products[l.product].exhaust)
  }
  for(const o of s.objects) {
    if(departments[o.type]) add(o,o,waterProfile(techProduct(departments[o.type][2]),o.type).smoke)
  }
  return sources
}

const clearAir=[0,0]
const coughLevel=180,sweatLevel=320,climateLimit=1000
const degrees=heat=>20+Math.round(heat*.03)
const smogPercent=smog=>Math.round(smog/10)
function airAt(s,x,y) {
  return s.air?.[cell(Math.floor(x),Math.floor(y))]||clearAir
}

// Read the same tile at the centre of the machine on the floor, in its window and along the duct.
function machineAir(s,o) {
  return s.air?airAt(s,...equipmentPoint(o)):clearAir
}

function workerAir(s,w) {
  if(!s.air||!w?.onDuty) return clearAir
  const a=w.agent
  if(!a) return w.post===2?airAt(s,s.cart.x+.5,s.cart.y+.5):clearAir
  return airAt(s,a.x+.5+a.dx*a.frac,a.y+.5+a.dy*a.frac)
}
function airSymptoms([smog,heat]) {
  if(smog>=coughLevel) return heat>=sweatLevel?'Hustet · Schwitzt':'Hustet'
  return heat>=sweatLevel?'Schwitzt':''
}
function airReading([smog,heat]) {
  return degrees(heat)+' °C · Smog '+smogPercent(smog)+' %'
}
function airPeak(s,index) {
  let peak=0,point
  if(s.air) for(const {x,y,k} of airPassages(s)) {
    const level=s.air[k]?.[index]
    if(level>peak) {
      peak=level
      point=[x+.5,y+.5,1.3]
    }
  }
  return {peak,point}
}
function airPace(s,w) {
  const [smog,heat]=workerAir(s,w)
  return 1-Math.max(0,smog-coughLevel)*.0002-Math.max(0,heat-sweatLevel)*.00016
}

// Transfer part of each tile's contents through its open edges every half game day.
// A source adds heat and fumes across its footprint. Capture at the hood precedes dilution in the room.
function advanceClimate(s) {
  const sources=climateSources(s)
  if(!s.air&&!sources.length) return
  const {leaks,fans}=exhaustMap(s,sources)
  const feed=new Map()
  for(const {p,fast} of sources) {
    const leak=leaks.includes(p)
    const cooled=!leak&&fans.some(f=>fanDistance(f,p)<=fanReach)
    const heat=((leak?260:0)+(fast?290:0))*(cooled?.35:1)
    for(let i=0;i<(p.w??2);i++) for(let j=0;j<(p.d??2);j++) {
      feed.set(cell(p.x+i,p.y+j),[leak?320:0,heat])
    }
  }

  // Read only the previous field so smoke travels in both directions equally. Store just occupied tiles.
  let air
  for(const {k,x,y,neighbors} of airPassages(s)) {
    const [smog,heat]=s.air?.[k]||clearAir
    let gas=smog,warmth=heat
    for(const n of neighbors) {
      const [a,b]=s.air?.[n]||clearAir
      gas+=(a-smog)*.19
      warmth+=(b-heat)*.17
    }
    const [exhaust,power]=feed.get(k)||clearAir
    const draw=fans.some(f=>Math.abs(f.x-x)+Math.abs(f.y-y)<=2)
    gas=Math.min(climateLimit,Math.floor(gas*(draw?.62:.91)+exhaust))
    warmth=Math.min(climateLimit,Math.floor(warmth*(draw?.69:.94)+power))
    if(gas||warmth) {
      air??={}
      air[k]=[gas,warmth]
    }
  }
  if(air) s.air=air
  else delete s.air
}
