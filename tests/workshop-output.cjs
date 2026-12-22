'use strict'

// Manual capacity experiment. Run in a private model realm, never in the browser or a saved game.
const run=require('./model.cjs')
const modes=['--upgraded','--practical']
const mode=process.argv.find(arg=>modes.includes(arg))||'--start'
const seeds=process.argv.slice(2).filter(arg=>arg!==mode).map(Number)
if(!seeds.length) seeds.push(112350,48290,15731,96287)
if(!seeds.every(Number.isSafeInteger)) throw Error('Expected integer seeds')

function compare(seeds,mode) {
  const found=company,record=careerPack,advance=pressAdvance,wrap=packingRate,unload=cartUnloadDays
  const lift=advanceLift,walkPace=walkingPace,make=departmentRate,speed=updateSpeed
  const dt=step/secondsPerDay
  let measured,packed,boost
  careerPack=(s,lot,w)=>{
    if(s===measured&&lot===dispatchLot(s)&&lot.product===s.foundingProduct) packed.push(s.time)
    record(s,lot,w)
  }

  // Relieve one constraint at a time. Accelerate work, never create stock, skip a trip or waive a bill.
  const factor=stage=>boost===stage?4:1
  pressAdvance=(s,p,first,...args)=>advance(s,p,first,...args)*factor('machines')
  departmentRate=(...args)=>make(...args)*factor('parts')
  packingRate=s=>wrap(s)*factor('pack')
  cartUnloadDays=(...args)=>unload(...args)/factor('cart')
  walkingPace=w=>walkPace(w)*factor(shiftTrade(w)==='Transport'?'cart':w.post===5?'store':w.post===6?'ship':'other')
  updateSpeed=s=>{
    speed(s)
    s.travel*=factor('cart')
  }
  advanceLift=(s,t)=>lift(s,t*factor('ship'))

  // Keep the order book full. This isolates physical capacity from gaps between customer enquiries.
  function work(s) {
    const id=s.product
    if(!s.orderQueue.length) selectOrder(s,{...marketLot(s,id),qty:120,price:products[id].price})
    if(s.stock[id]<60&&!s.purchase) {
      s.available[id]=120
      orderMaterials(s,60,id,true)
    }
    if(s.incident) respondToIncident(s)
    tick(s,dt,false)
  }
  function period(s,months) {
    const until=s.month+months
    measured=s
    packed=[]
    while(s.month<until&&!s.lost) work(s)
    if(s.incident) respondToIncident(s)
    if(s.lost||s.hours!==8||s.presses.some(p=>p.speed!==1)) throw Error('Invalid production run')
    let best=0,start=0
    packed.forEach((time,i)=>{
      while(!recentWorkshopPack(time,packed[start])) start++
      best=Math.max(best,i-start+1)
    })
    return {mean:packed.length/months,best}
  }
  function equip(s,tools) {
    for(const o of tools) {
      const q=retrofitQuote(s,o,true)
      if(!orderRetrofit(s,q.token)) throw Error(q.name+' '+(q.reason||q.status))
    }

    // Compare steady operation from the same clock, excluding the one-off installation outage.
    advanceRetrofits(s,Math.max(...tools.map(o=>o.fitting.duration)))
    if(s.fittingKeys?.length) throw Error('Incomplete commissioning')
  }
  function recruit(s,job) {
    const w=candidate(s)
    Object.assign(w,{job,ability:2,wage:startingWage(2),trait:0})
    s.applicants.unshift(w)
    if(!hire(s,0)) throw Error('Hiring '+job)
  }

  // Replay real decisions in separate copies of the same commissioned workshop.
  function alternatives(save,row) {
    const trial=(name,change)=>{
      const state=deserialize(save)
      change(state)
      row[name]=period(state,6)
    }
    trial('driver',s=>recruit(s,'Transport'))
    if(row.layout===1) trial('move',s=>{
      const plan=newRemodel(s)
      const issue=editRemodel(plan,{kind:'move',target:plan.draft.fittings[1],x:6,y:5})||
        editRemodel(plan,{kind:'move',target:stockArea(plan.draft),x:8,y:3})||reviewRemodel(plan).issue
      if(issue||!orderRemodel(s,plan)) throw Error(issue||'Relocation')
    })
    if(row.id) trial('parts',s=>{
      const tools=s.objects.filter(o=>departments[o.type]&&o.operator!=null&&!o.lineId&&retrofitQuote(s,o,true)?.status==='ready')
      if(!tools.length) throw Error('No eligible upstream station')
      row.tools=tools.map(o=>o.type)
      equip(s,tools)
    })
  }
  for(const seed of seeds) for(const id of [0,1,9,16]) for(let layout=0;layout<3;layout++) {
    company=(...args)=>({...found(...args),seed})
    const s=automatedShift(null,id,seed)
    arrangeWorkshop(s,layout)
    sharedBreaks(s,false)
    buildDoor(s,6)
    s.autoBuy=s.autoOrder=false
    s.money=4000
    period(s,3)
    const base=mode==='--start'?period(deserialize(serialize(s)),6).mean:undefined
    recruit(s,'Fertigung')
    recruit(s,'Transport')
    grantTechnology(s,productTech(startingIndustries[id].next))
    grantTechnology(s,9)
    equip(s,mainTables(s))
    const belt=remedySite(s,'conveyor','pack',[9,7])?.cells[0]
    if(!belt||!addBuilding(s,belt)) throw Error('Belt '+[id,layout])
    period(s,1)
    if(!deviceActive(s,'conveyor')) throw Error('Inactive belt')

    // Fork the identical staffed floor for every diagnostic intervention.
    if(mode!=='--start') for(let stage=2;stage<=3;stage++) equip(s,s.presses)
    const save=serialize(s)
    const row={seed,id,layout,base}
    if(mode==='--practical') {
      row.normal=period(deserialize(save),6)
      if(row.normal.best<workshopTarget) alternatives(save,row)
      console.log(JSON.stringify(row))
      continue
    }
    const arms=['normal','parts','machines','cart','store','pack','ship']
    if(mode==='--start') arms.push('II','III')
    for(const stage of arms) {
      boost=stage
      const copy=deserialize(save)
      if(stage==='II'||stage==='III') equip(copy,copy.presses)
      if(stage==='III') equip(copy,copy.presses)
      const result=period(copy,6)
      row[stage]=result.mean
      if(stage===(mode==='--start'?'III':'normal')) row.best=result.best
    }
    boost=null
    console.log(JSON.stringify(row))
  }
}
run('('+compare+')('+JSON.stringify(seeds)+','+JSON.stringify(mode)+')')
