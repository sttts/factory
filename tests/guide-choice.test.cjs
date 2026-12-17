const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const run=code=>model(code,['guide','guide-stages','series-goal','career-ui','exchange-ui'])

test('an ambition follows one company, keeps its count through a breakdown and offers repairs separately',()=>{
  const results=run(`
    let s=startShift()
    const other=deserialize(serialize(s))
    chooseAmbition(s,'automatic')
    s.job.autoPacks=4
    s=deserialize(serialize(s))
    const before=serialize(s)
    const goal=nextGuideGoal(s)
    const stable=before===serialize(s)
    s.presses[0].health=0
    const blocked=nextGuideGoal(s),problem=workProblem(s)
    s=deserialize(serialize(s))
    s.presses[0].health=100
    s.job.autoPacks=7
    const back=nextGuideGoal(s)
    chooseAmbition(s,'auto')
    ;[goal.key,goal.score,stable,blocked.key,blocked.score,problem.action,back.key,back.score,
      nextGuideGoal(deserialize(serialize(s))).key,other.ambition,nextGuideGoal(other).key]
  `)
  assert.deepEqual([...results],['automatic','4 / 12',true,'automatic','4 / 12','panel:press0','automatic','7 / 12','layout',undefined,'layout'])
})

test('only a real labelled shipment retires a pinned house brand',()=>{
  const results=run(`
    let s=startShift()
    chooseAmbition(s,'brand')
    setHouseMark(s,s.product)
    for(let i=0;i<60*90&&!s.job.imprint;i++) tick(s)
    s=deserialize(serialize(s))
    const before=nextGuideGoal(s,null)
    const labelled=s.job.imprint.qty
    for(let i=0;i<60*550&&!s.deliveries;i++) tick(s)
    const after=deserialize(serialize(s))
    ;[before.key,labelled,after.achievements.brand.qty,after.ambition,nextGuideGoal(after,null).key]
  `)
  assert.deepEqual([...results],['brand',1,120,undefined,'order'])
})

test('an eligible repeat quote or a signed order points to a specific buyer',()=>{
  const results=run(`
    const s=startShift()
    s.deliveries=1
    s.month=2
    s.time=2*MONTH
    refreshMarket(s)
    const offer=s.contracts[0]
    s.network.clients[offer.name]={orders:1,late:0}
    const available=careerOptions(s).get('regular')
    selectOrder(s,offer)
    const reserved=careerOptions(s).get('regular')
    ;[available.customer===offer.name,available.score,available.repeat===offer,
      reserved.signed?.name===offer.name,reserved.repeat===undefined]
  `)
  assert.deepEqual([...results],[true,'1 / 2',true,true,true])
})

test('even a known product and a minority do not recommend control at the expense of payroll',()=>{
  const results=run(`
    const s=startShift()
    s.skills.push(1)
    s.deliveries=1
    const sample=()=>nextGuideGoal(s,null)
    const initial=sample()
    tradeShares(s,plantAt(s,1),10)
    s.money=guidePlant(s).price+1
    const tight=sample()
    chooseAmbition(s,'control')
    const explicit=sample()
    chooseAmbition(s,'auto')
    s.money=10000
    const investor=sample()
    tradeShares(s,plantAt(s,1),41)
    const fixed=sample().key===investor.key
    chooseAmbition(s,'director')
    const director=sample()
    setPlantDirector(s,plantAt(s,1),true)
    chooseAmbition(s,'link')
    const line=sample()
    const route=line.comparison.connection.route
    setService(s,{...route,type:1})
    const after=sample()
    ;[initial.key!=='control',tight.key!=='control',explicit.key,explicit.score,fixed,
      director.key,line.key,route.from,route.to,s.ambition,after.key!=='link']
  `)
  assert.deepEqual([...results],[true,true,'control','10 / 51 %',true,'director','link',1,0,undefined,true])
})

test('a standard is not research and a new product is not an extra production line',()=>{
  const results=run(`
    const s=startShift()
    s.money=10000
    s.deliveries=2
    s.lastBill={product:1}
    s.runNotes={paid:{product:1}}
    s.month=120
    s.time=s.month*MONTH
    adoptStandards(s)
    s.earlierFirsts=['profit','quarter','reserve']
    const choice=()=>nextGuideGoal(s,null).key
    chooseAmbition(s,'invention')
    const passive=choice()
    const blocked=!careerOptions(s).has('stake')&&!careerOptions(s).has('control')
    const tech=workshopResearch(s)
    learn(s,tech)
    const running=choice()
    for(let i=0;i<60*360&&s.research;i++) tick(s)
    delete s.completedResearch
    const developed=researchEvidence(s)===tech
    chooseAmbition(s,'parallel')
    const one=choice()
    const press=installBuilding(s,footprint('press',8,8,0))
    const table=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,table)) throw Error('missing line')
    const line=s.lines[0]
    const waiting=choice()
    line.done++
    const options=careerOptions(s)
    if(choice()!=='parallel') throw Error('A repaint changed the target')
    chooseAmbition(s,'duo')
    const duo=choice()
    if(options.has('third')) throw Error('A single sample is not a reason to expand')
    chooseAmbition(s,'third')
    const two=nextGuideGoal(s).score
    chooseAmbition(s,'duo')
    if(options.has('stake')||options.has('control')) throw Error('A single sample is not a profitable line')
    line.product=1
    const a={name:'A',product:s.product,qty:12,amount:20,mainMargin:11}
    const b={name:'B',line:line.id,product:line.product,qty:12,amount:10,lineMargin:7}
    linkLots(s,ensureLot(s,a),ensureLot(s,b))
    settleCustomer(s,a)
    settleCustomer(s,b)
    s.history=[0,1,2].map(i=>({month:s.month-i-1,operating:5}))
    const equity=careerOptions(s).has('stake')&&careerOptions(s).has('control')
    tradeShares(s,plantAt(s,1),10)
    if(choice()!=='duo') throw Error('A minority changed the goal')
    chooseAmbition(s,'control')
    const investor=choice()
    ;[passive,blocked,running,developed,one,waiting,duo,two,equity,investor]
  `)
  assert.deepEqual([...results],['invention',true,'invention',true,'parallel','parallel','duo','2 / 3',true,'control'])
})

test('the magnate can chase an actual market gap, then receives the next live opportunity',()=>{
  const results=run(`
    let s=startShift()
    s.money=100000
    for(let id=1;id<=magnateGoal;id++) tradeShares(s,plantAt(s,id),51)
    const goal=careerOptions(s).get('lead')
    const race=goal.comparison.race
    chooseAmbition(s,'lead',race.product)
    s=deserialize(serialize(s))
    const same=nextGuideGoal(s).comparison.race.product===race.product
    recordSales(s,race.product,race.units+1)
    const next=nextGuideGoal(s)
    ;[goal.key,goal.score==='0 / '+(race.units+1),same,s.ambition,
      next.key!=='lead'||next.comparison.race.product!==race.product,controlledPlants(s),s.achievements.magnate.qty]
  `)
  assert.deepEqual([...results],['lead',true,true,undefined,true,7,7])
})

test('company preferences survive a downturn and ignore invalid or retired choices in old saves',()=>{
  const results=run(`
    const s=startShift()
    chooseAmbition(s,'estate')
    const house=nextGuideGoal(s).target
    updateWealthGoals(s,house-1)
    const active=s.ambition
    updateWealthGoals(s,house)
    const retired=s.ambition
    const ignored=['bogus',false,'__proto__','magnate',['control'],'lead'].map(key=>{
      const raw=JSON.parse(serialize(s))
      raw.state.ambition=key
      return deserialize(JSON.stringify(raw)).ambition
    })
    ;[active,retired,ignored.every(value=>value===undefined)]
  `)
  assert.deepEqual([...results],['estate',undefined,true])
})

test('a cut, treatment and natural recovery never lend their order counters to the star',()=>{
  const results=run(`
    [true,false].flatMap(holiday=>['automatic','buying','auto'].flatMap(key=>[true,false].map(treat=>{
      let s=startShift(undefined,1)
      s.network.holiday=holiday?'offen':'verpasst'
      s.job.qty=60
      for(const p of s.presses) p.made=60
      s.delivered=54
      s.lift.load=6
      s.purchasesLearned=2
      s.job.autoPacks=4
      if(key!=='auto') chooseAmbition(s,key)
      const title=()=>JSON.stringify([s.guideTarget,nextGuideGoal(s).title,nextGuideGoal(s).score])
      const before=title(),victim=s.workers[0]
      victim.name='Horst Zink'
      workplaceAccident(s,'Schnittverletzung',victim)
      if(!s.incident||before!==title()) return false
      s=deserialize(serialize(s))
      if(before!==title()||s.incident.name!=='Horst Zink'||s.delivered!==54||s.lift.load!==6) return false
      if(treat) respondToIncident(s)
      else {
        s.time=s.incident.until-step
        tick(s)
      }
      return before===title()&&!s.incident&&!before.includes('54 /')&&
        before.includes(key==='automatic'?'4 / 12':key==='buying'?'2 / 3':'0 / 2')
    })))
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('a different plant, project or machine can earn a certificate without retiring the chosen subject',()=>{
  const results=run(`
    let s=startShift()
    s.money=10000
    chooseAmbition(s,'control')
    const id=s.guideTarget.site
    tradeShares(s,plantAt(s,id===1?2:1),51)
    s=deserialize(serialize(s))
    const same=nextGuideGoal(s).expansion.p.id===id
    tradeShares(s,plantAt(s,id),51)
    const met=!s.ambition
    chooseAmbition(s,'retrofit')
    const target=s.guideTarget
    careerFirst(s,'retrofit',{machine:'f1',stage:target.stage})
    const retained=s.guideTarget===target
    careerFirst(s,'retrofit',{machine:target.machine,stage:target.stage})
    const installed=!s.ambition
    chooseAmbition(s,'invention')
    const tech=s.guideTarget.tech
    careerFirst(s,'invention',{tech:tech+1})
    const lab=nextGuideGoal(s).tech===tech
    careerFirst(s,'invention',{tech})
    ;[same,met,retained,installed,lab,!s.ambition]
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('an expired offer does not silently transfer the goal to a different customer',()=>{
  const results=run(`
    let s=startShift()
    s.month=2
    s.time=2*MONTH
    refreshMarket(s)
    const order=s.contracts[0]
    s.network.clients[order.name]={orders:1,late:0}
    chooseAmbition(s,'regular')
    const target=s.guideTarget.customer
    s.month++
    s.time+=MONTH
    refreshMarket(s)
    s=deserialize(serialize(s))
    const saved=serialize(s)
    const expired=nextGuideGoal(s)
    ;[target===order.name,s.guideTarget.customer===target,!!expired.missing,expired.key,serialize(s)===saved]
  `)
  assert.deepEqual([...results],[true,true,true,'regular',true])
})

// Sample the toolbar's actual selector at the cadence of the interface. One extra
// frame crosses the final floating-point month boundary on all four layouts.
for(const product of [0,1,9,16]) test('only cart loading and dispatch change the idle opening in 15 minutes for '+product,()=>{
  const results=run(`
    const s=startShift(undefined,${product})
    arrangeWorkshop(s,0)
    s.autoOrder=s.autoBuy=false
    s.guidance={...newGuidance(true),quiet:explorationSeconds}
    const snapshot=()=>JSON.stringify([s.guideTarget,selectedGoal(s).title,selectedGoal(s).score])
    let before=snapshot(),changes=0
    if(selectedGoal(s).title!=='Ersten Auftrag verfolgen'||selectedGoal(s).score) throw Error(before)
    for(let i=1;i<=54001;i++) {
      tick(s,step/secondsPerDay)
      if(i%30&&i!==54001) continue
      const current=snapshot()
      if(current!==before) {
        if(!changes) {
          const g=selectedGoal(s)
          if(!s.cart.load||g.key!=='layout'||g.title!=='Durchgang verbessern'||g.score!=='0 / 2') throw Error(current)
        } else if(!s.deliveries||selectedGoal(s).key!=='order'||selectedGoal(s).title!=='Folgeauftrag wählen'||selectedGoal(s).score) throw Error(current)
        before=current
        changes++
      }
    }
    ;[changes,s.month,s.deliveries,s.settlements.rows.length,s.purchasesLearned||0,!!s.careerChoice,careerDone(s,'paidStreak'),careerDone(s,'chapter1')]
  `)
  assert.deepEqual([...results],[2,15,1,1,0,false,false,false])
})

for(const product of [0,1,9,16]) test('three automated receipts cannot make the owner’s decision for '+product,()=>{
  const results=run(`
    let s=startShift(undefined,${product})
    arrangeWorkshop(s,0)
    s.guidance={...newGuidance(true),quiet:explorationSeconds}
    s.autoBuy=s.autoOrder=true
    for(const o of s.presses) o.auto=true
    let afterDispatch
    for(let i=1;i<=60*2700&&!s.lost;i++) {
      tick(s,step/secondsPerDay)
      if(s.deliveries&&!afterDispatch) afterDispatch=JSON.stringify(s.guideTarget)
      if(i===54001) s=deserialize(serialize(s))
      if(s.settlements.rows.length>=3) break
    }
    ;[s.settlements.rows.length===3,s.purchasesLearned||0,!!s.careerChoice,
      careerDone(s,'chapter1'),afterDispatch===JSON.stringify(s.guideTarget),selectedGoal(s).key,selectedGoal(s).score]
  `)
  assert.deepEqual([...results],[true,0,false,false,true,'order',''])
})
