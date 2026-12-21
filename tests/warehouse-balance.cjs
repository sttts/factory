'use strict'

// Run with node tests/warehouse-balance.cjs [original|wait|unrestricted|protected] or --planning.
const model=require('./model.cjs')
const modes=['wait','unrestricted','protected']
const selected=process.argv.slice(2)
const seeds=[112350,195411,20261221,8675309]

// The original release had one main cart. Use its own model, including its own warm-up and save format.
function originalModel(code) {
  const {execFileSync}=require('node:child_process')
  const fs=require('node:fs'),path=require('node:path')
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'warehouse-reference-'))
  try {
    const input=execFileSync('git',['archive','f7ab6576','tests/model.cjs','game/*.js'],{maxBuffer:16*1024*1024})
    execFileSync('tar',['-xf','-','-C',dir],{input})
    require(path.join(dir,'tests/model.cjs'))(code)
  } finally {
    fs.rmSync(dir,{recursive:true,force:true})
  }
}

// Hold the same blocked station and active shift for both timings. Measure the complete parts pass.
function planning() {
  const s=startShift(null,9,112350)
  arrangeWorkshop(s,0)
  while(s.workers.length<2000) s.workers.push({...candidate(s),job:'Verpackung'})
  s.talks=false
  s.purchase=null
  s.stock[9]=s.job.qty-6
  s.feeder.qty=24
  s.network.parts.saw=s.objects[0].output=12
  for(const p of s.presses) p.made=6
  s.cart.load=6
  tick(s,step/secondsPerDay,true)
  const m=mapOf(s),protect=storekeeperCover,wait=()=>false
  let called=false
  storekeeperCover=(...args)=>{called=true;return protect(...args)}
  planParts(s,m)
  if(!called) throw Error('No cover decision')

  // Alternate which rule goes first and discard one warm-up pair.
  const time=rule=>{
    storekeeperCover=rule
    const start=Date.now()
    for(let i=0;i<10000;i++) planParts(s,m)
    return (Date.now()-start)/10
  }
  const waitUs=[],protectedUs=[]
  time(wait)
  time(protect)
  for(let i=0;i<8;i++) {
    if(i%2) waitUs.push(time(wait))
    protectedUs.push(time(protect))
    if(!(i%2)) waitUs.push(time(wait))
  }
  console.log(JSON.stringify({workers:s.workers.length,shift:m.roster.length,waitUs,protectedUs}))
}

function compare(modes,seeds) {
  // The district and the trading simulation have separate random streams.
  const original=modes[0]==='original',found=company
  const rules={wait:()=>false,unrestricted:()=>true,protected:original?null:storekeeperCover}
  const dt=step/secondsPerDay
  function advance(s) {
    if(s.vendor===s.embargo) chooseVendor(s,s.vendor?0:1)
    tick(s,dt,false)
  }

  // An automatic repair may already be in progress at the measurement boundary.
  function install(s,machines) {
    return machines.filter(o=>{
      const q=retrofitQuote(s,o,true)
      if(q.status==='blocked'||q.status==='funds') return true
      if(!orderRetrofit(s,q.token)) throw Error(q.reason||q.status)
      return false
    })
  }

  // Buy the paths and hardware at the regular prices. Research is already available in this comparison.
  function improve(s) {
    grantTechnology(s,productTech(startingIndustries[s.product].next))
    grantTechnology(s,9)
    for(const p of s.presses) p.speed=1.6
    const pending=install(s,[...s.presses,s.fittings[1],s.fittings[2]])
    for(const [x,y] of [[4,4],[4,5],[4,6],[5,5],[5,6],[6,5],[6,6]]) {
      const o=footprint('path',x,y,0)
      if(!buildingIssue(s,o)) addBuilding(s,o)
    }
    return pending
  }

  // Count individual packs, forklift handovers and cash postings, including same-tick dispatch and payment.
  let measured,row
  const pack=packedForRecord,load=ship,post=book
  packedForRecord=(s,...args)=>{
    if(s===measured) row.packed++
    return pack(s,...args)
  }
  ship=(s,days)=>{
    const before=s.delivered
    load(s,days)
    if(s===measured) row.loaded+=s.delivered-before
  }
  book=(s,amount,reason,kind,...args)=>{
    const before=s.money
    post(s,amount,reason,kind,...args)
    if(s!==measured) return
    row.low=Math.min(row.low,s.money)
    if(kind==='payroll') row.pay+=before-s.money
  }

  for(const seed of seeds) for(const id of [1,9,16,0]) for(let layout=0;layout<3;layout++) {
    company=(...args)=>({...found(...args),seed})
    if(!original) storekeeperCover=rules.wait
    const base=automatedShift(null,id,seed)
    arrangeWorkshop(base,layout)
    sharedBreaks(base,false)
    buildDoor(base,6)
    while(base.month<14&&!base.lost) advance(base)
    if(base.lost) throw Error('Warm-up failed '+[seed,id,layout,base.month])
    const save=serialize(base)
    for(const controlled of [false,true]) for(const upgraded of [false,true])
      for(const drivers of original||seed!==112350?[1]:[1,2,3]) for(const mode of modes) {
        const s=deserialize(save)
        if(!original) storekeeperCover=rules[mode]
        if(controlled) {
          s.autoBuy=s.autoOrder=false
          s.money=2000
        }
        const start=s.settlements.operating,sales=s.totalSales
        row={seed,id,layout,controlled,upgraded,drivers,mode,packed:0,loaded:0,parts:0,raw:0,output:0,other:0,
          pay:0,low:s.money}
        measured=s
        for(let i=1;i<drivers;i++) {
          Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:startingWage(2),trait:0})
          if(!hire(s,0)) throw Error('Hiring failed')
        }
        let pending=upgraded?improve(s):[]
        row.delay=0
        while(s.month<26&&!s.lost) {
          if(pending.length) {
            pending=install(s,pending)
            row.delay=s.time-14*MONTH
          }

          // Honour signed orders, then keep a fixed repeat order and paid deliveries in the pipeline.
          if(controlled) {
            if(!s.orderQueue.length) selectOrder(s,{...marketLot(s,id),qty:120,price:products[id].price})
            if(s.stock[id]<60&&!s.purchase) {
              s.available[id]=120
              orderMaterials(s,60,id,true)
            }
          }
          advance(s)

          // Count time on the input operation only. A second idle station must not double the delay.
          const status=activeStations(s)[0].state
          if(status==='Läuft') continue
          if(status==='Material fehlt'||status==='Wartet auf Lager'&&!s.feeder.qty) row.raw+=dt
          else if(status==='Ausgabe voll') row.output+=dt
          else if(status.startsWith('Teile ')||status.startsWith('Fehlt · ')||
            ['Wartet auf Lager','Wartet auf Teilewagen','Wartet auf Abholung','Wartet auf freien Weg','Zulieferer wartet auf Geld'].includes(status))
            row.parts+=dt
          else row.other+=dt
        }
        row.cash=(s.settlements.operating-start)/100
        row.sold=s.totalSales-sales
        row.month=s.month
        if(row.month!==26||pending.length) throw Error('Incomplete comparison '+JSON.stringify(row))
        measured=null
        console.log(JSON.stringify(row,(_,v)=>typeof v==='number'?Math.round(v*100)/100:v))
      }
  }
}

if(!selected.length) {
  // Keep the historical model and the three policy runs in separate processes, in a stable output order.
  const exec=require('node:util').promisify(require('node:child_process').execFile)
  Promise.all(['original',...modes].map(mode=>exec(process.execPath,[__filename,mode])))
    .then(results=>{for(const r of results) process.stdout.write(r.stdout)})
} else if(selected.length===1&&selected[0]==='--planning') model('('+planning.toString()+')()')
else {
  const run=rules=>'('+compare.toString()+')('+JSON.stringify(rules)+','+JSON.stringify(seeds)+')'
  if(selected.some(mode=>!modes.includes(mode)&&mode!=='original')) throw Error('Unknown comparison mode')
  if(selected.includes('original')) originalModel(run(['original']))
  const current=selected.filter(mode=>mode!=='original')
  if(current.length) model(run(current))
}
