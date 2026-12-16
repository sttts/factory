const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const run=code=>model(code,['business-advice','guide','guide-stages','career-ui','series-goal','exchange-ui'])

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

test('demonstrate concurrent products, throughput, quarter and half-year before a third line',()=>{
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
    s.history[0].operating=5
    s.history[5].profit=-80
    const loss=automaticGoal(s).key
    s.history[5].profit=5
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
    ;[start,unpaid,improve,red,loss,staff,weak,short,ready,selected,kept.key,kept.need]
  `)
  assert.deepEqual([...results],['duo','paidDuo','gain','quarter','stable',false,false,false,true,'third','third','cash'])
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

test('a ten percent improvement unlocks growth while the optional twenty percent goal stays open',()=>{
  const result=run(workshop+`
    pair()
    s.earlierFirsts=s.earlierFirsts.filter(x=>x!=='relief')
    chooseAmbition(s,'auto')
    const title=nextGuideGoal(s).title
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
  assert.deepEqual([...result],['Engpass beheben','invention','+20 %',true,undefined])
})

test('automatic research follows public release on the first day and after reload, manual research remains inspectable',()=>{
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
      return hasTech(copy,tech)&&!careerDone(copy,'invention')&&
        (pin?next.key==='invention'&&!!next.missing:next.key!=='invention')
    })
    ;[s.guideTarget.key,...released]
  `)
  assert.deepEqual([...result],['branch',true,true])
})

test('only an unpinned album resumes, at the next closing or payment, never during a redraw',()=>{
  const results=run(workshop+`
    pair()
    s.earlierFirsts.push('lead')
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

test('browsing a proposal is read only and a distant July order is not urgent in November',()=>{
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
  assert.deepEqual([...result],[false,true,true,true,true])
})
