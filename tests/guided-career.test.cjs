const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const run=code=>model(code,['business-advice','guide','guide-stages','career-ui','series-goal','exchange-ui','career-desk'])

// Commission a real line before isolating the closing history and approved order pair.
const workshop=`
  const s=startShift(null,0,1)
  arrangeWorkshop(s,0)
  s.money=12000
  for(let i=0;i<3;i++) if(!hire(s,0)) throw Error('recruitment')
  const plan=parallelPlan(s)
  if(plan.issue||!orderRemodel(s,plan.plan)) throw Error('plan '+plan.issue)
  for(let i=0;i<500&&(s.remodel||!s.month);i++) tick(s,.2,false)
  const line=s.lines[0]
  line.done=1
  line.product=1
  s.careerChoice=true
  s.lastBill={product:0}
  s.deliveries=2
  s.earlierFirsts=['choice','profit','paidStreak','chapter2','series','duo','paidDuo','stable','capital','quarter','relief']
  s.month=7
  s.time=s.month*MONTH
  s.mainMargins=[11,11]
  s.history=Array.from({length:6},(_,i)=>({month:s.month-i-1,profit:5,operating:5}))
  const a={name:'A',product:s.product,qty:12,amount:20,mainMargin:11}
  const b={name:'B',line:line.id,product:line.product,qty:12,amount:10,lineMargin:7}
  const pair=()=>{linkLots(s,ensureLot(s,a),ensureLot(s,b));settleCustomer(s,a);settleCustomer(s,b)}
`

test('only concurrent current orders can restore the path, even with an older award',()=>{
  const results=run(workshop+`
    chooseAmbition(s,'auto')
    const first=nextGuideGoal(s)
    linkLots(s,ensureLot(s,a),ensureLot(s,b))
    settleCustomer(s,a)
    const partial=nextGuideGoal(s)
    settleCustomer(s,b)
    syncCareerGoal(s)
    const returned=nextGuideGoal(s)
    line.product=9
    chooseAmbition(s,'auto')
    const changed=nextGuideGoal(s)
    retireLine(s,line.id)
    const removed=nextGuideGoal(s)
    s.firstResearch=1
    chooseAmbition(s,'auto')
    ;[first.key,first.score,partial.score,returned.key,changed.key,changed.score,!!removed.missing,
      s.guideTarget.key,careerDone(s,'paidDuo')]
  `)
  assert.deepEqual([...results],['paidDuo','0 / 2','1 / 2','invention','paidDuo','0 / 2',true,'parallel',true])
})

test('a changeover invalidates the open partner before collection without losing the receivable',()=>{
  for(const holder of ['main','side','freight']) {
    const result=run(workshop+`
      const side='${holder}'!=='main'
      const pending=side?b:a
      const book='${holder}'==='freight'?(s.freight=[]):s.accounts
      linkLots(s,ensureLot(s,a),ensureLot(s,b))
      book.push(pending)
      settleCustomer(s,side?a:b)
      chooseAmbition(s,'auto')
      const first=nextGuideGoal(s).score
      if(side) line.product=s.product
      else s.product=line.product
      const changed=nextGuideGoal(s).score
      const unchanged=book.includes(pending)
      const before=s.money
      if(book===s.freight) book.pop()
      settleCustomer(s,pending)
      ;[first,changed,unchanged,nextGuideGoal(s).score,bankAmount(s.money-before),paidDuoProgress(s)]
    `)
    assert.deepEqual([...result],['1 / 2','0 / 2',true,'0 / 2',holder==='main'?20:10,2],holder)
  }
})

test('demonstrate concurrent products, quarter and half-year without requiring an artificial bottleneck',()=>{
  const results=run(workshop+`
    s.earlierFirsts=s.earlierFirsts.filter(k=>k!=='duo'&&k!=='relief')
    const start=automaticGoal(s).key
    s.earlierFirsts.push('duo')
    const unpaid=automaticGoal(s).key
    pair()
    const improve=automaticGoal(s).key
    s.earlierFirsts.push('relief')
    s.history[0].operating=-70
    const red=automaticGoal(s).key
    const quarter=expansionProof(s,true)
    s.history[0].operating=5
    s.history[5].profit=-80
    const loss=automaticGoal(s).key
    const stable=expansionProof(s,true)
    s.history[5].profit=5
    checkChapters(s)
    if(!careerDone(s,'chapter3')) throw Error('Profitable half-year missing')
    const offered=()=>careerOptions(s).has('third')
    const staff=offered()
    for(let i=0;i<3;i++) if(!hire(s,0)) throw Error('extra crew')
    s.mainMargins=[12,-1]
    const weak=offered()
    s.mainMargins=[12,10]
    const cost=parallelBudget(s).required
    s.money=cost-1
    const short=offered()
    s.money=cost
    const ready=offered()
    chooseAmbition(s,'auto')
    const selected=s.guideTarget.key
    s.money=0
    const kept=nextGuideGoal(s)
    ;[start,unpaid,improve,red,loss,quarter,stable,staff,weak,short,ready,selected,kept.key,kept.need]
  `)
  assert.deepEqual([...results],['paidDuo','paidDuo','invention','invention','capital','quarter','stable',false,false,false,true,'third','third','cash'])
})

test('use the acquired plant and real route, then offer a further majority until seven',()=>{
  const results=run(workshop+`
    pair()
    const research=automaticGoal(s).key
    s.firstResearch=1
    const branch=automaticGoal(s).key
    s.earlierFirsts.push('branch')
    chooseAmbition(s,'auto')
    const first=s.guideTarget
    const p=plantAt(s,first.site)
    if(!tradeShares(s,p,51)) throw Error('acquisition')
    const work=nextGuideGoal(s)
    operatingSite(s,p,'produce',1)
    const route=s.guideTarget
    careerFirst(s,'link',{site:p.id,from:route.from,to:route.to,material:route.material})
    const after=s.guideTarget
    while(controlledPlants(s)<magnateGoal) {
      if(s.guideTarget.key!=='control'||!tradeShares(s,plantAt(s,s.guideTarget.site),51))
        throw Error('Missing next majority '+controlledPlants(s))
    }
    const title=s.guideTarget.key
    settleCustomer(s,{name:'Z',product:s.product,qty:12,amount:20,mainMargin:11})
    chooseAmbition(s,'auto')
    ;[research,branch,first.key,work.key,work.plant===p,route.key,route.from===p.id,after.key,
      after.next,after.site!==first.site,careerDone(s,'magnate'),title,s.guideTarget.key]
  `)
  assert.deepEqual([...results],['invention','branch','control','operated',true,'link',true,'control',true,true,true,'record','record'])
})

test('the automatic path ignores a disruption while a pinned twenty percent record stays open',()=>{
  const result=run(workshop+`
    pair()
    s.earlierFirsts=s.earlierFirsts.filter(x=>x!=='relief')
    chooseAmbition(s,'auto')
    const title=nextGuideGoal(s).key
    const change={action:'door',product:s.product,lotId:4,before:10,after:11,stage:'cart',span:30}
    creditImprovement(s,change)
    syncCareerGoal(s)
    const advanced=s.guideTarget.key
    chooseAmbition(s,'gain')
    syncCareerGoal(s)
    const pinned=nextGuideGoal(s).score
    creditImprovement(s,{...change,after:12})
    ;[title,advanced,pinned,careerDone(s,'gain'),s.ambition]
  `)
  assert.deepEqual([...result],['invention','invention','+20 %',true,undefined])
})

test('a public release opens the known part and leaves a pinned lab goal with a genuine alternative',()=>{
  const result=run(workshop+`
    pair()
    chooseAmbition(s,'auto')
    const {tech}=s.guideTarget
    s.month=1200
    s.time=s.month*MONTH
    s.history.forEach((v,i)=>v.month=s.month-1-i)
    adoptStandards(s)
    syncCareerGoal(s)
    const released=[true,false].map(pin=>{
      const old=startShift()
      old.money=10000
      chooseAmbition(old,'invention',old.product,{tech})
      if(!pin) delete old.ambition
      old.month=releaseMonth(standardYear(tech))
      old.time=old.month*MONTH
      const copy=deserialize(serialize(old))
      const next=nextGuideGoal(copy)
      const part=modernizationPlan(copy,old.guideTarget.machine)
      return hasTech(copy,tech)&&!careerDone(copy,'invention')&&part.phase==='ready'&&
        (pin?next.key==='invention'&&next.tech!==tech&&!techIssue(copy,next.tech)&&
          next.project.phase==='research'&&copy.ambition==='invention':next.key!=='invention')
    })
    ;[s.guideTarget.key,...released]
  `)
  assert.deepEqual([...result],['branch',true,true])
})

test('a replacement experiment after free publication leads to the part quoted for that experiment',()=>{
  const rows=run(`
    ;[true,false].map(pin=>{
      let s=automatedShift()
      s.money=1000
      for(let i=0;i<90;i++) tick(s,1,false)

      // The three personal receipts must cover the payroll already posted during the reserve run.
      for(let i=0;i<3;i++) {
        const a={name:'Z',product:0,month:s.month,amount:50,mainMargin:2,qty:1,spot:true}
        ensureLot(s,a,'manual')
        settleCustomer(s,a)
      }
      chooseAmbition(s,pin?'invention':'auto')
      const first=s.guideTarget
      if(!careerDone(s,'chapter1')||first.key!=='invention') throw Error('Workshop not complete')
      s.month=releaseMonth(standardYear(first.tech))
      s.time=s.month*MONTH
      s=deserialize(serialize(s))
      const replacement=nextGuideGoal(s)
      const table=replacement.project.quote.key
      const free=hasTech(s,first.tech)&&!careerDone(s,'invention')
      learn(s,replacement.tech)
      s=deserialize(serialize(s))
      for(let i=0;i<3&&s.research;i++) {
        s.time=(s.month+1)*MONTH-.001
        tick(s,step/secondsPerDay,true)
      }
      const next=nextGuideGoal(s)
      return [free,first.tech,replacement.tech,table,s.achievements.invention.tech,next.key,
        next.project.quote.key,next.project.price]
    })
  `)
  for(const row of rows) assert.deepEqual([...row],[true,1,9,'f1',9,'modernize','f1',32])
})

test('a standard part qualifies even when the owner picks an unrelated product in the lab',()=>{
  const rows=run(`
    Object.keys(startingIndustries).map(Number).map(id=>{
      let s=automatedShift(null,id,112350)
      arrangeWorkshop(s,0)
      s.money=10000
      careerFirst(s,'chapter1')
      for(let i=0;i<90;i++) tick(s,1,false)
      chooseAmbition(s,'auto')
      const start=nextGuideGoal(s)
      if(!start.project.part||!start.project.machine||start.project.phase!=='research') throw Error('Missing first part '+id)

      // Let the founding equipment become standard. A separate product study must remain possible.
      s.month=releaseMonth(1960)
      s.time=s.month*MONTH
      s=deserialize(serialize(s))
      const proposal=nextGuideGoal(s)
      if(proposal.key!=='invention'||proposal.project.machine||careerDone(s,'invention')) throw Error('Wrong study '+id)
      const suggestions=careerSuggestions(s,careerOptions(s),proposal.key)
      if(!suggestions.has('modernize')) throw Error('Missing standard upgrade '+id)
      learn(s,proposal.tech)
      for(let i=0;i<12&&s.research;i++) monthEnd(s)
      const goal=nextGuideGoal(s)
      if(goal.key!=='modernize'||goal.project.phase!=='ready'||goal.project.research) throw Error('No public part '+id)
      if(!orderRetrofit(s,goal.project.quote.token)) throw Error('Cannot fit '+id)
      advanceRetrofits(s,goal.project.quote.seconds)
      const premature=careerDone(s,'chapter2')
      for(let i=0;i<500&&!careerDone(s,'modernize');i++) tick(s,.1,false)
      return [s.firstResearch===proposal.tech,premature,s.achievements.modernize?.machine===goal.project.quote.key,careerDone(s,'chapter2')]
    })
  `)
  assert.equal(rows.length,4)
  for(const row of rows) assert.deepEqual([...row],[true,false,true,true])
})

test('a fully public catalogue retires even an old lab pin without inventing personal research',()=>{
  const rows=run(`
    ;[true,false].map(pin=>{
      let s=automatedShift()
      s.money=1000
      careerFirst(s,'chapter1')
      for(let i=0;i<90;i++) tick(s,1,false)
      chooseAmbition(s,pin?'invention':'auto')
      s.month=releaseMonth(lastStandardYear)
      s.time=s.month*MONTH
      if(pin) s=deserialize(serialize(s))
      else {
        adoptStandards(s)
        checkChapters(s)
      }
      const goal=nextGuideGoal(s)
      if(goal.key!=='modernize'||s.ambition||careerOptions(s).has('invention')) throw Error('Stale lab target')
      if(careerDone(s,'chapter2')||!orderRetrofit(s,goal.project.quote.token)) throw Error('Missing trial')
      advanceRetrofits(s,goal.project.quote.seconds)
      for(let i=0;i<500&&!careerDone(s,'modernize');i++) tick(s,.1,false)
      s=deserialize(serialize(s))
      return [activeChapter(s),careerDone(s,'modernize'),careerDone(s,'invention'),researchEvidence(s),
        requirementValue(s,'invention'),s.guideTarget.key!=='invention']
    })
  `)
  for(const row of rows) assert.deepEqual([...row],[2,true,false,undefined,'Entfällt · Allgemeinwissen',true])
})

test('only an unpinned album resumes, at the next closing or payment, never during a redraw',()=>{
  const results=run(workshop+`
    pair()
    s.earlierFirsts.push('lead')
    checkChapters(s)
    if(!careerDone(s,'chapter3')) throw Error('Missing certificate before withdrawal')
    s.money=0
    chooseAmbition(s,'auto')
    syncCareerGoal(s)
    const initial=JSON.stringify(s.guideTarget)
    s.money=10000
    careerOptions(s)
    syncCareerGoal(s)
    const same=JSON.stringify(s.guideTarget)===initial
    s.settlements.sequence++
    syncCareerGoal(s)
    const woke=s.guideTarget.key
    chooseAmbition(s,'record')
    s.settlements.sequence++
    syncCareerGoal(s)
    ;[JSON.parse(initial).key,same,woke,s.guideTarget.key,s.ambition]
  `)
  assert.deepEqual([...results],['record',true,'invention','record','record'])
})

test('public technology never earns a lab receipt or prevents a viable branch',()=>{
  const result=run(workshop+`
    pair()
    s.month=1200
    adoptStandards(s)
    s.history.forEach((v,i)=>v.month=s.month-1-i)
    const healthy=automaticGoal(s)
    const available=careerOptions(s).has('control')
    s.money=0
    const low=automaticGoal(s)
    ;[healthy.key,available,!careerDone(s,'invention'),s.firstResearch==null,
      !['invention','control','branch','third'].includes(low.key)]
  `)
  assert.deepEqual([...result],['branch',true,true,true,true])
})

test('quote a substitute by serial only after reserving the trained candidate on the second crew',()=>{
  const result=run(workshop+`
    const original=nextLineCrew(s,line)
    const workers=s.applicants.slice(0,2)
    workers[0].job='Verpackung'
    workers[1].job='Forschung'
    workers[0].wage=2.5
    workers[1].wage=4
    s.applicants=workers
    const q=lineHiring(s,nextLineCrew(s))
    const serials=lineJobs.map(job=>q.candidates.get(job)?.serial)
    const cost=bankAmount(payroll({...s,workers})+estimatedWage(s))
    if(!hire(s,0)) throw Error('hiring')
    const actual=nextLineCrew(s)
    const left=lineHiring(s,actual)

    // The existing line takes the trained packer, releasing its spare for the new shift.
    const reassigned=nextLineCrew(s,line)
    ;[serials[0]===workers[0].serial,serials[1]===reassigned[1],serials[2]==null,
      q.wages===cost,left.candidates.size===2,left.candidates.get('Verpackung')===workers[0],
      original.includes(actual[0])&&!reassigned.includes(actual[0]),
      left.wages===bankAmount(payroll({...s,workers})+estimatedWage(s))]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,true,true,true])
})

test('the next suggestion reacts to an actual supply gap or low morale, never to an open alert alone',()=>{
  const result=run(`
    const s=startShift(null,1,112350)
    arrangeWorkshop(s,0)
    s.autoBuy=false
    s.stock[1]=0
    s.purchase=null
    s.history=[{month:0,satisfaction:62}]
    const saved=JSON.stringify(s.guideTarget)
    const choices=()=>careerSuggestions(s,careerOptions(s),s.guideTarget.key)
    const list=choices()
    s.stock[1]=1000
    s.history[0].satisfaction=93
    const clear=choices()
    ;[list.size<=3,list.has('buying'),list.has('employer'),clear.has('buying'),clear.has('employer'),
      !list.has(s.guideTarget.key),JSON.stringify(s.guideTarget)===saved]
  `)
  assert.deepEqual([...result],[true,true,true,false,false,true,true])
})

test('the purchasing mandate is its own saved target with a real buyer and both limits',()=>{
  const results=run(`
    let s=startShift()
    const before=careerOptions(s).has('delegated')
    s.purchasesLearned=3
    careerFirst(s,'buying',{product:0,qty:3})
    const offered=careerOptions(s).has('delegated')
    chooseAmbition(s,'delegated')
    s=deserialize(serialize(s))
    const afterLoad=[s.ambition,s.guideTarget.site]
    appointExecutive(s,0,'buying',1)
    const unit=managementUnit(s,0)
    unit.policy.price=0
    setMandate(s,0,'buying',2)
    const empty=[nextGuideGoal(s).score,careerDone(s,'delegated')]
    unit.policy.budget=0
    changeLimit(s,0,'price',0)
    if(careerDone(s,'delegated')) throw Error('no budget')
    const restored=deserialize(serialize(s))
    if(restored.ambition!=='delegated'||nextGuideGoal(restored).score!=='2 / 3') throw Error('lost mandate')
    changeLimit(s,0,'budget',0)
    const after=deserialize(serialize(s))
    ;[before,offered,...afterLoad,...empty,after.achievements.delegated.site,!!after.ambition,
        careerOptions(after).has('delegated'),after.purchasesLearned]
  `)
  assert.deepEqual([...results],[false,true,'delegated',0,'2 / 3',false,0,false,false,3])
})

test('a distant order and an impossible deadline offer no rescue and previewing is read only',()=>{
  const result=run(`
    const s=startShift()
    arrangeWorkshop(s,0)
    const view=serialize(s)
    const offers=careerOptions(s)
    const urgent=()=>careerSuggestions(s,offers,s.guideTarget.key).has('punctual')
    const before=urgent()
    const offer=offers.get('regular')
    const target=ambitionSubject(s,'regular',s.product,offer)
    const readOnly=view===serialize(s)
    s.job.due=s.month
    const now=urgent()
    chooseAmbition(s,'regular',s.product,offer)
    ;[before,now,readOnly,target.customer===s.job.name,JSON.stringify(target)===JSON.stringify(s.guideTarget)]
  `)
  assert.deepEqual([...result],[false,false,true,true,true])
})

test('only feasible decisions appear on either list and emergency visits never replace the chosen subject',()=>{
  const results=run(`
    [0,1,9,16].map(id=>{
      const s=startShift(null,id,1)
      arrangeWorkshop(s,0)
      const choices=()=>careerOptions(s)
      const page=()=>[...careerSuggestions(s,choices(),s.guideTarget.key).keys()]
      const offered=()=>!!goalCandidate(s,'punctual')
      const start=[page().length,offered(),choices().has('gain'),choices().has('crossing')]
      const snapshot=JSON.stringify(s.guideTarget)
      s.purchase=null
      s.stock[id]=0
      s.job.due=1
      s.job.qty=12
      s.time=id===0?32:16
      s.month=Math.floor(s.time/MONTH)
      const rescue=[page().join(','),offered()]
      s.history=[{satisfaction:62}]
      const two=page()
      s.time=59
      s.month=1
      const late=[offered(),page().includes('punctual')]
      s.closeCalls=12
      syncCareerGoal(s)
      return [...start,...rescue,two.length,...late,snapshot===JSON.stringify(s.guideTarget)]
    })
  `)
  for(const row of results) assert.deepEqual([...row],[0,false,false,false,'punctual',true,2,false,false,true])
})

test('a pinned legacy balance keeps its choice date and starts a fresh three-month proof on load',()=>{
  const results=run(`
    const s=startShift()
    s.money=1000
    s.time=17
    chooseAmbition(s,'reserve')
    s.guideTarget.unit='cash'
    delete s.finance.reserve
    s.month=6
    s.time=6*MONTH
    const copy=deserialize(serialize(s))
    checkChapters(copy)
    const {key,unit,chosen}=copy.guideTarget
    ;[key,unit,chosen,copy.ambition,copy.finance.reserve.since,nextGuideGoal(copy).score,careerDone(copy,'reserve')]
  `)
  assert.deepEqual([...results],['reserve','months',17,'reserve',180,'0 / 3',false])
})

test('an earned reserve is kept as a certificate after a withdrawal, never offered as a dead-end goal',()=>{
  const results=run(`
    [0,1,9,16].map(id=>{
      const s=startShift(undefined,id,112350)
      arrangeWorkshop(s,0)
      s.money=1000
      for(let i=0;i<89;i++) tick(s,1,false)
      const early=careerDone(s,'reserve')
      tick(s,1,false)
      const proof=s.achievements.reserve
      book(s,-(s.money-operatingReserve(s)+5),'fixed','payroll')
      checkChapters(s)
      const offered=!!goalCandidate(s,'reserve')
      const days=reserveStatus(s).days
      book(s,10,'sale','sale')
      checkChapters(s)
      const copy=deserialize(serialize(s))
      return [early,proof.time,days,careerDone(copy,'reserve'),offered,careerOptions(copy).has('reserve')]
    })
  `)
  for(const row of results) assert.deepEqual([...row],[false,90,0,true,false,false])
})

test('the workshop opens its lesson and the financial forecast links to a date only when that invoice suffices',()=>{
  const results=run(`
    const s=startShift()
    s.accounts=[{month:1,name:'K',product:0,amount:110,mainMargin:11}]
    ensureLot(s,s.accounts[0],'manual')
    chooseAmbition(s,'paidStreak')
    const datesForChapter=()=>{
      const choices=careerOptions(s)
      return [milestoneRoute(s,'paidCash',choices).date===dateAt(1),milestoneRoute(s,'paidStreak',choices).action]
    }
    const checks=datesForChapter()
    for(let i=0;i<2;i++) {
      const order={name:'K',product:0,amount:110,mainMargin:11}
      ensureLot(s,order,'manual')
      settleCustomer(s,order)
      checks.push(...datesForChapter())
    }
    chooseAmbition(s,'automatic')
    s.accounts[0].mainMargin=-1
    s.accounts.unshift({month:1,name:'A',product:0,amount:110,mainMargin:20,source:'auto'})
    checks.push(...datesForChapter())
    book(s,-350,'Löhne','payroll')
    checks.push(...datesForChapter())
    checks
  `)
  assert.deepEqual([...results],[false,'goalOpen',false,'goalOpen',true,'goalOpen',
    true,'goalPreview:paidStreak',false,'goalPreview:paidStreak'])
})
