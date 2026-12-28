'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const model=require('./model.cjs')

test('each physical family and its reachable projects match both directions of the published tables',()=>{
  const rows=model(`
    compileMessages()
    setLanguage('en')
    const s=startShift()
    const assets=Object.keys(startingIndustries).flatMap(id=>startShift(null,+id).presses)
    for(const type of Object.keys(buildables)) {
      const o={type}
      if(registeredTool(o)) assets.push(o)
      else if(retrofitPath(s,o).length) throw Error('Not a production asset: '+type)
    }
    const projects=new Map(),rows=[],parts=[]
    for(const [family,path] of Object.entries(retrofitSeries)) {
      const members=assets.filter(o=>retrofitFamily(s,o)===family)
      if(!members.length||path.length<2||new Set(path.map(p=>p.id)).size!==path.length) throw Error(family)
      const names=members.map(o=>tr(o.name||buildables[o.type][0]))
      rows.push([family,tr(path[0].part),names.join(', ')])
      for(const [i,p] of path.entries()) {
        if(p.stage!==i+1||!i&&p.id!=='base') throw Error(family+' '+p.id)
        if(!i) continue
        if(!p.requirements.length||p.rate<=path[i-1].rate||p.price<=0||p.seconds<=0) throw Error(p.part)
        parts.push([family+' '+p.stage,tr(p.part),p.requirements.join(' + '),p.price,p.seconds,
          Math.round(100*p.rate)+'%',family==='bench'?'—':Math.round(100*p.wear)+'%'])
        for(const id of p.requirements) {
          if(!projects.has(id)) projects.set(id,[])
          projects.get(id).push(family+' '+p.stage)
        }
      }
    }
    for(const o of assets) if(!retrofitPath(s,o).length) throw Error(o.type||o.kind)
    rows.push(...parts)

    // Every project must be reachable from the can workshop without circular dependencies.
    for(const [id,targets] of [...projects].sort(([a],[b])=>a-b)) {
      const learned=new Set([0])
      for(const step of researchPath(s,id).steps) {
        if(learned.has(step)||!requirements(step).every(parent=>learned.has(parent))) throw Error('Unreachable '+step)
        learned.add(step)
      }
      if(!learned.has(id)) throw Error('Missing '+id)
      rows.push([id,tr(techniques[id][0]),standardYear(id),targets.join(', ')])
    }
    rows.map(cells=>'| '+cells.join(' | ')+' |')
  `,['i18n','lang-action-help','lang-core','lang-windows',
    'lang-products','lang-industry','lang-lab','lang-district','lang-retrofit','lang-machines'])
  const doc=fs.readFileSync(path.resolve(__dirname,'../docs/retrofit-coverage.md'),'utf8')
  const published=doc.split('\n').filter(line=>/^\| [a-z0-9]/.test(line))
  assert.deepEqual([...rows],published)
})

// Give every operator the same supply and knowledge at every stage, including the original equipment.
const fixtures=`
  function funded(founder=0) {
    const s=startShift(null,founder)
    s.money=10000
    s.month=releaseMonth(2026)
    s.time=s.month*MONTH
    adoptStandards(s)
    s.purchase=null
    return s
  }
  function auxiliary(s) {
    const press=installBuilding(s,footprint('press',8,8,0))
    const table=installBuilding(s,footprint('bench',9,4,0))
    if(!commission(s,press,table)) throw Error('Cannot commission')
    return {press,table,line:s.lines[0]}
  }
  function near(actual,expected,label) {
    if(!(Math.abs(actual-expected)<1e-8)) throw Error(label+' got '+actual+', expected '+expected)
  }

  // The first successful stage must remain the historical proof through every later conversion.
  function checkOutput(s,o,part) {
    const proof=s.achievements?.modernize
    const valid=part.stage===1?!proof:proof?.machine===machineKey(o)&&proof.stage===2
    if(!valid) throw Error('Wrong modernization proof for '+machineKey(o)+' at '+part.id)
  }

  // Buy every step on the same asset. Even with all other knowledge, each direct requirement must gate the order.
  function* stagesOf(s,o) {
    const path=retrofitPath(s,o)
    yield path[0]
    for(const part of path.slice(1)) {
      const q=retrofitQuote(s,o,true)
      const label=q.name+' '+part.id
      if(q.stage!==part.stage-1||q.next!==part.part||q.status!=='ready') throw Error(label)
      const later=path[part.stage]
      if(later&&orderRetrofit(s,retrofitToken(s,q.key,later))) throw Error('Skipped '+label)
      for(const id of part.requirements) {
        const product=techProduct(id)
        const list=product===null?s.network.upgrades:s.skills
        const index=list.indexOf(product??id)
        if(index<0) throw Error('Not public '+id)
        const [item]=list.splice(index,1)
        if(!retrofitQuote(s,o,true).missing.includes(id)||orderRetrofit(s,q.token)) throw Error('Missing '+id+' for '+label)
        list.splice(index,0,item)
      }
      const cash=s.money
      if(!orderRetrofit(s,q.token)||hardwareRate(s,o)!==0) throw Error('No outage for '+label)
      near(cash-s.money,part.price,label)
      advanceRetrofits(s,part.seconds)
      if(installedPart(s,o)!==part) throw Error('Wrong handover for '+label)
      yield part
    }
    if(retrofitQuote(s,o,true).status!=='max') throw Error('Unbounded path')
  }
`

test('every founding tool and both operations of all 62 recipes use the installed rate and wear',()=>{
  const result=model(fixtures+`
    function checkPair(s,asset) {
      const pair=activeStations(s)
      s.stock[s.product]=s.feeder.qty=120
      for(const type of partLists[s.product]) storeSupply(s,type,120)
      s.operators=[true,true]
      const dt=.04*cycleTime(s.product)
      const baseline=pair.map((p,i)=>pressAdvance(s,p,!i,dt))
      for(const part of stagesOf(s,asset)) {
        const label=s.product+' '+(asset.kind||asset.type)+' '+part.id
        const health=asset.health

        // Cross exactly one cycle boundary at each post, preserving the fractional remainder.
        for(const p of pair) p.phase=.99
        runMainLine(s,dt)
        checkOutput(s,asset,part)
        for(const [i,p] of pair.entries()) {
          const factor=(s.finishRun||p===asset)?part.rate:1
          near(p.phase+.01,baseline[i]*factor,label+' operation '+i)
          near(feedCapacity(s,s.product,p,i),(p.phase+.01)*MONTH/dt,label+' capacity '+i)
        }
        near(health-asset.health,pressWear(1)*part.wear*(s.finishRun?2:1),label+' wear')
      }
    }
    for(const founder of Object.keys(startingIndustries)) {
      for(const i of [0,1]) {
        const s=funded(+founder)
        checkPair(s,s.presses[i])
      }
    }

    // Use a different founding trade so even the can recipe runs on a purchased two-post cell.
    for(const {id,family} of productionRecipes) {
      const s=funded(family==='press'?1:0)
      const machine=installBuilding(s,footprint(finishType(id),7,7,0))
      s.product=s.job.product=id
      s.water.dock=true
      s.rail={}
      startStations(s,true)
      if(activeFinisher(s)!==machine) throw Error('Unbound recipe '+id)
      checkPair(s,machine)
    }
    productionRecipes.length
  `)
  assert.equal(result,62)
})

test('each component shop makes a real part at each stage and counts its capacity once',()=>{
  const result=model(fixtures+`
    for(const [type,department] of Object.entries(departments)) {
      const s=funded()
      const o=installBuilding(s,footprint(type,8,7,0))
      const w=s.workers[0]
      o.operator=w.serial
      w.agent={activity:'work',x:8,targetX:8,y:8,targetY:8}
      const input=department[5]
      if(input) s.partLoads=[{to:-cell(o.x,o.y),type:input,qty:s.network.parts[input]=6}]
      else {
        const [product]=shopMaterials[type]
        s.partLoads=[{to:-cell(o.x,o.y),type:'blank',product,qty:s.stock[product]=1}]
      }
      const base=departmentRate(s,o,w)
      for(const part of stagesOf(s,o)) {
        const label=type+' '+part.id
        const health=o.health
        o.progress=.99
        runDepartments(s,.1)
        checkOutput(s,o,part)
        near(o.progress+.01,.1*base*part.rate,label)
        near(o.output,part.stage,label+' output')
        near(health-o.health,.12*part.wear,label+' wear')
        near(partCommitments(s,type).capacity,MONTH*base*part.rate,label+' capacity')
      }
    }
    Object.keys(departments).length
  `)
  assert.equal(result,31)
})

test('shared conveyors and robotics apply once to each staffed table including relief',()=>{
  const result=model(fixtures+`
    const s=funded()
    s.stock[0]=120
    installBuilding(s,footprint('conveyor',7,4,0))
    const extra=installBuilding(s,{...footprint('bench',8,7,0),relief:true})
    s.workers.push({serial:s.serial++,job:'Verpackung',ability:2})

    // Set morale to its neutral multiplier so forecast and observed rates are directly comparable.
    s.mood=.22*365
    for(const o of [...mainTables(s),extra]) {
      let unchanged,prior
      for(const part of stagesOf(s,o)) {
        // A paused inspector can request a quote before the next shift refresh.
        retrofitQuote(s,s.fittings[2])
        roster(s,mapOf(s))
        for(const i of [3,4]) employee(s,i).agent={activity:'pack'}
        const {worker,spot:[x,y]}=reliefOperator(s,extra)
        worker.agent={activity:'assist',x,y,targetX:x,targetY:y}
        updateSpeed(s)
        const q=retrofitQuote(s,o)
        const total=stageCapacity(s,0).pack
        const contribution=tableCapacity(s,o)
        if(part.stage===1) unchanged=total-contribution
        near(contribution,MONTH*.72*1.3*1.25*(o===extra ? .55 : 1)*part.rate,q.name+' local')
        near(total,unchanged+contribution,q.name+' sum')
        if(prior) near(prior.localAfter,Math.round(10*contribution)/10,q.name+' forecast')

        // Complete one package and read the leftover fraction of the stroke.
        s.waiting=1
        s.packing=.99
        ship(s,.01)
        near((s.packing+.01)*100*MONTH,total,q.name+' actual packing')
        near(mainCapacity(s).pack,total,q.name+' live')
        prior=q
      }
    }
    s.packed
  `)
  assert.equal(result,12)
})

test('a side press and its table work independently at the rates used for diagnosis',()=>{
  const result=model(fixtures+`
    const s=funded()
    const {press,table,line}=auxiliary(s)
    for(const job of lineJobs) s.workers.push({job,serial:s.serial++,ability:2})
    roster(s,mapOf(s))
    for(const [station,id] of line.crew.entries())
      Object.assign(s.workers.find(w=>w.serial===id),{lineId:line.id,station,agent:{activity:'work'}})
    line.remaining=120
    line.qty=120
    s.stock[0]=120
    s.partLoads=[{type:'blank',product:0,to:line.id,qty:12}]
    const base=problemRates(s,line).capacity
    for(const o of [press,table]) for(const part of stagesOf(s,o)) {
      const health=press.health
      line.phase=line.packing=.99
      line.parts=0
      line.packed=1
      operateLines(s,.05)
      if(o===press) checkOutput(s,o,part)
      const rate=problemRates(s,line).capacity
      const feed=o===press?part.rate:retrofitSeries.press.at(-1).rate
      near(rate.feed,base.feed*feed,'side press')
      near(rate.pack,base.pack*(o===table?part.rate:1),'side table')
      near((line.phase+.01)*20*MONTH,rate.feed,'side stroke')
      near((line.packing+.01)*20*MONTH,rate.pack,'side package')
      near(health-press.health,pressWear(1)*installedPart(s,press).wear,'side wear')
    }
    line.done
  `)
  assert.equal(result,10)
})

test('only the main recipes using the upgraded asset lose their measured forecast',()=>{
  const result=model(fixtures+`
    const s=funded()
    const {press,table}=auxiliary(s)
    const finisher=installBuilding(s,footprint('finish-metal',1,1,0))
    const mould=installBuilding(s,footprint('mould',6,7,0))
    s.rates={0:[5],1:[7],3:[9]}
    s.job.sample={time:s.time,qty:0}
    for(const [o,id] of [[table],[press],[finisher,1],[mould,3]]) {
      const q=retrofitQuote(s,o,true)
      if(!orderRetrofit(s,q.token)) throw Error(q.name)
      if(id&&productionPace(s,id).measured) throw Error('Old sample used during fitting '+o.type)
      if(productionPace(s,0).rate!==5) throw Error('Unrelated outage '+o.type)
      advanceRetrofits(s,q.seconds)
      if(id&&(s.rates[id]||!s.previousRates[id])) throw Error('Stale reading '+o.type)
      if(!s.job.sample||!productionPace(s,0).measured) throw Error('Lost sample '+o.type)
    }
    ;[s.rates[0][0],s.previousRates[1][0],s.previousRates[3][0]]
  `)
  assert.deepEqual([...result],[5,7,9])
})

test('a blocked line cannot repay a faster press',()=>{
  const result=model(fixtures+`
    const s=funded()
    s.stock[0]=120
    for(const p of s.presses) p.speed=.5
    if(!(retrofitQuote(s,s.presses[1]).gain>0)) throw Error('Expected a useful drive')
    const stops=[
      t=>t.posts[5]=null,t=>t.fumes=95,t=>t.stock[0]=0,t=>t.lift.blocked=true,
      t=>t.cart.stopped=true,t=>t.delivered=t.job.qty,t=>t.presses[0].buffer=bufferLimit(t,'cart'),
      t=>t.atLift=bufferLimit(t,'lift'),t=>t.posts[3]=t.posts[4]=null,t=>t.presses[0].service=4
    ]
    for(const stop of stops) {
      const t=structuredClone(s)
      stop(t)
      const q=retrofitQuote(t,t.presses[1])
      if(q.gain!==0||q.payback!==null) throw Error('False payback for '+stop)
    }
    stops.length
  `)
  assert.equal(result,10)
})

test('delivery estimates include installation, the new wear rate and the shared spares store',()=>{
  const result=model(fixtures+`
    const s=funded(),[a,b]=s.presses
    s.stock[0]=120
    a.auto=b.auto=true
    a.speed=b.speed=.5

    // At half speed the old motor spends 4.8 points of condition and the new one spends 4.608.
    b.health=24.7
    installBuilding(s,footprint('spares',8,7,0))
    const q=retrofitQuote(s,b),initial=orderPlan(s,s.job)
    const serviceDays=p=>p.finish-p.start-s.job.qty*MONTH/p.rate
    near(serviceDays(initial),serviceDuration(true),'shared spares')
    s.rates={0:[5],1:[7]}
    if(!orderRetrofit(s,q.token)) throw Error('Drive refused')
    const pending=orderPlan(s,s.job)
    near(pending.start-s.time,q.seconds/secondsPerDay,'downtime')
    near(serviceDays(pending),0,'expected wear')
    advanceRetrofits(s,q.seconds)
    const after=orderPlan(s,s.job)
    near(pending.rate,after.rate,'forecast')
    near(pending.load-pending.start,after.load-after.start,'delivery')
    near(after.rate,productionPace(s,0).rate,'pace')
    near(after.rate,productionDiagnosis(s).capacity.feed,'diagnosis')
    near(after.rate,stageCapacity(s,0).feed,'capacity')
    ;[after.rate>initial.rate,after.load<initial.load,!after.measured,s.previousRates[0][0],s.rates[1][0]]
  `)
  assert.deepEqual([...result],[true,true,true,5,7])
})
