const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const run=code=>model(code,['guide','guide-stages','series-goal','career-ui','exchange-ui'])

test('a pinned lesson keeps its own count through breakdown, recovery and a change of company',()=>{
  const results=run(`
    let s=startShift()
    const other=deserialize(serialize(s))
    chooseAmbition(s,'paidStreak')
    const pay=()=>{
      const a={name:'Z',product:0,qty:12,amount:20,mainMargin:10}
      ensureLot(s,a,'manual')
      settleCustomer(s,a)
    }
    pay()
    s=deserialize(serialize(s))
    const before=serialize(s)
    const goal=nextGuideGoal(s)
    const stable=before===serialize(s)
    s.presses[0].health=0
    const blocked=nextGuideGoal(s),problem=workProblem(s)
    s=deserialize(serialize(s))
    s.presses[0].health=100
    pay()
    const back=nextGuideGoal(s)
    chooseAmbition(s,'auto')
    ;[goal.key,goal.score,stable,blocked.key,blocked.score,problem.action,back.key,back.score,
      nextGuideGoal(deserialize(serialize(s))).key,other.ambition,nextGuideGoal(other).key]
  `)
  assert.deepEqual([...results],['paidStreak','1 / 3',true,'paidStreak','1 / 3','panel:press0','paidStreak','2 / 3','layout',undefined,'layout'])
})

test('retired targets restore the next workshop lesson without converting four packed lots into an award',()=>{
  const results=run(`
    const s=startShift()
    s.job.autoPacks=4
    s.purchasesLearned=2
    const pins=['automatic','brand','gain','duo','buying','employer','punctual','regular','loyal','car','estate',
      'third','stake','control','lead','director','link','branch','operated','quarter','paidCash','stable','retrofit','delegated']
    const before=serialize(s)
    for(const key of pins) {
      chooseAmbition(s,key)
      if(before!==serialize(s)) throw Error('A retired lesson can still be selected: '+key)
      const raw=JSON.parse(before)
      const old=raw.state
      old.ambition=key
      old.ambitionAt=1
      old.guideTarget={key,condition:key,chosen:0,unit:key==='automatic'?'packs':'result'}
      const restored=deserialize(JSON.stringify(raw))
      const copy=deserialize(serialize(restored))
      if(copy.ambition!=null||copy.ambitionAt!=null||copy.guideTarget.key!=='layout'||copy.job.autoPacks!==4||
        copy.purchasesLearned!==2||personalWindow(copy).length||careerDone(copy,key)||careerDone(copy,'paidStreak')||
        JSON.stringify(copy.noticeBoard)!==JSON.stringify(s.noticeBoard)) throw Error('Lost evidence or replayed award: '+key)
    }
    pins.length
  `)
  assert.equal(results,24)
})

test('only a real labelled shipment earns the house brand and it leaves the current lesson intact',()=>{
  const results=run(`
    let s=startShift()
    chooseAmbition(s,'paidStreak')
    setHouseMark(s,s.product)
    for(let i=0;i<60*90&&!s.job.imprint;i++) tick(s)
    s=deserialize(serialize(s))
    const before=nextGuideGoal(s,null)
    const labelled=s.job.imprint.qty
    for(let i=0;i<60*550&&!s.deliveries;i++) tick(s)
    const after=deserialize(serialize(s))
    ;[before.key,labelled,after.achievements.brand.qty,after.ambition,nextGuideGoal(after,null).key]
  `)
  assert.deepEqual([...results],['paidStreak',1,120,'paidStreak','paidStreak'])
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
    const available=automaticOrder(s,0)
    selectOrder(s,offer)
    const reserved=acceptedQuote(s,offer)
    ;[available.name===offer.name,careerOptions(s).has('regular'),available===offer,
      reserved?.name===offer.name,automaticOrder(s,0).spot]
  `)
  assert.deepEqual([...results],[true,false,true,true,true])
})

test('a minority and a route are milestones, only using own output proves the chain',()=>{
  const results=run(`
    const s=startShift()
    s.skills.push(1)
    const p=plantAt(s,1)
    tradeShares(s,p,10)
    const price=stakeValue(p,41)
    s.money=price+1
    const tight=careerOptions(s)
    const minority=careerDone(s,'stake')&&!careerDone(s,'secondSite')
    s.money=10000
    const before=JSON.stringify(s.guideTarget)
    tradeShares(s,p,41)
    checkChapters(s)
    setPlantDirector(s,p,true)
    const route=groupSupply(s,p)
    if(!setService(s,{...route,type:1})) throw Error('Missing service')
    ;[minority,!tight.has('control'),!tight.has('secondSite'),careerDone(s,'secondSite'),
      careerDone(s,'director'),careerDone(s,'link'),route.from,route.to,careerDone(s,'chain'),
      before===JSON.stringify(s.guideTarget),activeChapter(s)]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,1,0,false,true,0])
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
    if(choice()!=='parallel') throw Error('A repaint changed the target')
    chooseAmbition(s,'paidDuo')
    const duo=nextGuideGoal(s)
    const lines=productiveLines(s)
    line.product=1
    const a={name:'A',product:s.product,qty:12,amount:20,mainMargin:11}
    const b={name:'B',line:line.id,product:line.product,qty:12,amount:10,lineMargin:7}
    linkLots(s,ensureLot(s,a),ensureLot(s,b))
    settleCustomer(s,a)
    settleCustomer(s,b)
    const proof=careerDone(s,'paidDuo')
    const options=careerOptions(s)
    const before=choice()
    tradeShares(s,plantAt(s,1),10)
    ;[passive,blocked,running,developed,one,waiting,duo.key,duo.score,lines,proof,
      !options.has('third')&&!options.has('stake')&&!options.has('control'),before===choice()]
  `)
  assert.deepEqual([...results],['invention',true,'invention',true,'parallel','parallel','paidDuo','0 / 2',2,true,true,true])
})

test('an early title leaves the album available after sales, later changes of control and reload',()=>{
  const results=run(`
    let s=startShift()
    s.money=100000
    for(let id=1;id<=magnateGoal;id++) tradeShares(s,plantAt(s,id),51)
    const title=JSON.stringify(s.achievements.magnate)
    recordSales(s,s.product,1000)
    s=deserialize(serialize(s))
    const p=plantAt(s,1)
    p.shares=50
    p.owned=false
    checkSiteLedger(s)
    chooseAmbition(s,'auto')
    const next=nextGuideGoal(s)
    ;[next.key,next.score,careerOptions(s).size,s.ambition,controlledPlants(s),
      title===JSON.stringify(s.achievements.magnate),careerDone(s,'chapter5'),careerDone(s,'chapter4')]
  `)
  assert.deepEqual([...results],['record','7 / 7',0,undefined,6,true,true,false])
})

test('a wealth pin stays separate from the star and invalid choices never become lessons',()=>{
  const results=run(`
    const s=startShift()
    chooseWealthGoal(s,'house1')
    const house=wealthGoal(s).at
    updateWealthGoals(s,house-1)
    const active=careerDone(s,'estate')
    updateWealthGoals(s,house)
    const ignored=['bogus',false,'__proto__','estate',['control'],'lead'].map(key=>{
      const raw=JSON.parse(serialize(s))
      raw.state.ambition=key
      return deserialize(JSON.stringify(raw)).ambition
    })
    ;[active,careerDone(s,'estate'),wealthGoal(s).id,s.guideTarget.key,ignored.every(value=>value===undefined)]
  `)
  assert.deepEqual([...results],[false,true,'house1','layout',true])
})

test('a cut, treatment and natural recovery never lend their order counters to the star',()=>{
  const results=run(`
    [true,false].flatMap(holiday=>['paidStreak','reserve','auto'].flatMap(key=>[true,false].map(treat=>{
      let s=startShift(undefined,1)
      s.network.holiday=holiday?'offen':'verpasst'
      s.job.qty=60
      for(const p of s.presses) p.made=60
      s.delivered=54
      s.lift.load=6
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
        before.includes(key==='auto'?'0 / 2':'0 / 3')
    })))
  `)
  assert.ok(results.every(Boolean),JSON.stringify(results))
})

test('a different site or experiment does not retire the selected subject',()=>{
  const results=run(`
    let s=startShift()
    s.money=10000
    tradeShares(s,plantAt(s,1),51)
    checkSiteLedger(s)
    chooseAmbition(s,'siteDelivery')
    const id=s.guideTarget.site
    tradeShares(s,plantAt(s,2),51)
    s=deserialize(serialize(s))
    const same=nextGuideGoal(s).subject.site===id
    const p=plantAt(s,id)
    sellDepot(s,id,0,p.stock[0])
    operatePlant(s,p)
    sellDepot(s,id,0,6)
    const met=!s.ambition&&s.achievements.siteDelivery.site===id
    chooseAmbition(s,'invention')
    const tech=s.guideTarget.tech
    careerFirst(s,'invention',{tech:tech+1})
    const lab=nextGuideGoal(s).tech===tech
    careerFirst(s,'invention',{tech})
    ;[id,same,met,lab,!s.ambition]
  `)
  assert.deepEqual([...results],[1,true,true,true,true])
})

test('a lost site pin survives reload and never silently transfers to a different plant',()=>{
  const results=run(`
    let s=startShift()
    s.money=10000
    for(const id of [1,2]) tradeShares(s,plantAt(s,id),51)
    checkSiteLedger(s)
    chooseAmbition(s,'siteDelivery')
    const p=plantAt(s,s.guideTarget.site)
    p.owned=false
    p.shares=50
    checkSiteLedger(s)
    s=deserialize(serialize(s))
    const saved=serialize(s)
    const expired=nextGuideGoal(s)
    ;[siteProgress(s).site,s.guideTarget.site,!!expired.missing,expired.key,serialize(s)===saved]
  `)
  assert.deepEqual([...results],[2,1,true,'siteDelivery',true])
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

for(const product of [0,1,9,16]) test('Hilde can finish the workshop without claiming personal decisions for '+product,()=>{
  const results=run(`
    let s=startShift(undefined,${product})
    arrangeWorkshop(s,0)
    s.guidance={...newGuidance(true),quiet:explorationSeconds}
    s.firstDesk=0
    startRoutines(s,true)
    let afterDispatch,progress
    for(let i=1;i<=60*2700&&!s.lost;i++) {
      tick(s,step/secondsPerDay)
      if(s.deliveries&&!afterDispatch) afterDispatch=JSON.stringify(s.guideTarget)
      if(i===54001) s=deserialize(serialize(s))
      if(s.settlements.rows.length===3&&!progress) {
        progress=[careerDone(s,'chapter1'),afterDispatch===JSON.stringify(s.guideTarget),selectedGoal(s).key,selectedGoal(s).score]
      }
      if(careerDone(s,'chapter1')) break
    }
    s=deserialize(serialize(s))
    ;[...progress,s.purchasesLearned||0,!!s.careerChoice,personalWindow(s).length,
      routineStatus(s).count,'firstDesk' in s,activeChapter(s),s.achievements.paidStreak.source,
      s.achievements.paidStreak.net===paidWindow(s,workshopPayments(s))]
  `)
  assert.deepEqual([...results],[false,true,'paidStreak','2 / 3',0,false,0,3,false,1,'hilde',true])
})
