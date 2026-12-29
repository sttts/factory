'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['business-advice','guide','guide-stages','career-ui','series-goal','exchange-ui','career-desk'])

// The saving target quotes an example only. Nothing chooses a product on the owner's behalf.
test('all founders can fund a real parallel line, pack on it and collect both margins after a reload',()=>{
  const results=run(`
    Object.keys(startingIndustries).map(Number).map(founder=>{
      let s=automatedShift(null,founder,112350)
      legacyPickup(s)
      arrangeWorkshop(s,0)
      s.autoOrder=false
      s.money=8000
      const id=startingIndustries[founder].next
      grantTechnology(s,productTech(id))
      s.stock[id]=72
      hireLineCrew(s)
      careerFirst(s,'chapter1')
      careerFirst(s,'chapter2')
      chooseAmbition(s,'auto')
      const q=expansionQuote(s)
      if(!q||q.product===founder||q.profit<=0||q.issue) throw Error('No viable quote '+founder)
      s.money=bankAmount(q.required-.01)
      checkChapters(s)
      s=deserialize(serialize(s))
      const offer=nextGuideGoal(s)
      if(offer.key!=='expansion'||offer.id!==q.product||offer.score!==expansionScore(s,q)||
         offer.funding?.required!==q.required||offer.need!=='cash'||s.guideTarget.product!=null||
         lessonSatisfied(s,'expansion')||careerOptions(s).has('series')) throw Error('Bad funding target '+founder)

      // An exact payment can cross the threshold without waiting for a month end.
      book(s,.01,'Kasse','sale')
      checkChapters(s)
      const proof=s.achievements.expansion
      if(proof.product!==q.product||proof.amount!==q.required||proof.required!==q.required) throw Error('Unfunded '+founder)
      s=deserialize(serialize(s))
      const goal=nextGuideGoal(s),preview=proposalGoal(s,goalCandidate(s,'parallel'))
      if(goal.key!=='parallel'||goal.id!==q.product||preview.id!==goal.id||s.guideTarget.product!=null) throw Error('Recipe pinned')
      const plan=parallelPlan(s,id)
      if(plan.issue||!orderRemodel(s,plan.plan)) throw Error('Construction '+id)
      const line=s.lines[0].id
      selectOrder(s,{...marketLot(s,id),routeLine:line})
      s=deserialize(serialize(s))
      if(lessonSatisfied(s,'parallel')||!s.remodel||expansionLine(s).id!==line) throw Error('Blueprint counted')

      // A stroke, transport and waiting at the table do not yet count as a finished pack.
      let stroke=false,table=false
      for(let i=0;i<1000&&!s.lines[0].done;i++) {
        const cell=s.lines[0]
        if(cell.worked&&!stroke) {
          stroke=true
          s=deserialize(serialize(s))
        }
        if(cell.packed) table=true
        if(lessonSatisfied(s,'parallel')||parallelProgress(s)>1) throw Error('Too early')
        tick(s,.2,false)
      }
      const packed=s.achievements?.parallel
      if(!stroke||!table||!packed||s.lines[0].done!==1||packed.product!==id||packed.line!==line||
        packed.time!==s.time||s.job?.product!==founder||careerDone(s,'series')) throw Error('Wrong pack '+id)
      s=deserialize(serialize(s))
      if(currentGoalKey(s)!=='paidDuo'||parallelProgress(s)!==2||nextGuideGoal(s).rebuild) throw Error('Missing pair')
      for(let i=0;i<2000&&!careerDone(s,'paidDuo');i++) tick(s,.2,false)
      const copy=deserialize(serialize(s))
      return [copy.achievements?.series?.product===id,copy.achievements?.paidDuo?.payments.length,currentGoalKey(copy)]
    })
  `)
  for(const row of results) assert.deepEqual([...row],[true,2,'capital'])
})

test('money alone cannot earn funding before a feasible offer, and unchanged ticks do not reprice it',()=>{
  const results=run(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.money=5000
    checkChapters(s)
    if(careerDone(s,'expansion')) throw Error('A lone recipe')
    const quote=expansionQuote
    let calls=0
    expansionQuote=f=>{calls++;return quote(f)}
    grantTechnology(s,productTech(1))
    s.prices[1]=s.contracts[1].price=.1
    for(let i=0;i<60;i++) tick(s,step/secondsPerDay,true)
    const checks=calls
    if(careerDone(s,'expansion')||!expansionPreview(s).fallback?.issue) throw Error('Unprofitable first lot')

    // A changed monthly market, with the same balance, can make the purchase viable.
    s.time=MONTH
    s.month++
    s.prices[1]=s.contracts[1].price=10
    checkChapters(s)
    for(let i=0;i<10;i++) {s.time++;checkChapters(s)}
    ;[checks,calls,s.achievements.expansion.month,s.achievements.expansion.amount,activeChapter(s)]
  `)
  assert.deepEqual([...results],[1,2,1,5000,0])
})

test('the first viable offer can fund growth early without buying the quoted product or changing a pin',()=>{
  const data=run(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.money=5000
    chooseAmbition(s,'invention')
    const before=s.guideTarget
    checkChapters(s)
    if(careerDone(s,'expansion')) throw Error('Cash without a product')
    s.skills.push(1,9)
    const q=expansionQuote(s)
    const other=expansionOptions(s).find(id=>id!==q.product)
    const preview=parallelPlan(s,other)
    if(preview.issue||s.achievements?.expansion) throw Error('Tentative plan')
    if(!orderRemodel(s,preview.plan)) throw Error('Failed order')
    const proof=s.achievements.expansion
    const copy=deserialize(serialize(s))
    for(const key of ['chapter1','chapter2']) careerFirst(copy,key)
    chooseAmbition(copy,'auto')
    ;[proof.amount,proof.required===q.required,proof.product===q.product,copy.lines[0].product===other,
      before===s.guideTarget,s.ambition,currentGoalKey(copy),copy.guideTarget.product]
  `)
  assert.deepEqual([...data],[5000,true,true,true,true,'invention','parallel',undefined])
})

test('the widget follows the machine set to run another product without crediting its next batch early',()=>{
  const results=run(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.money=8000
    grantTechnology(s,productTech(2))
    for(let i=0;i<2;i++) {
      const plan=parallelPlan(s,0)
      if(plan.issue||!orderRemodel(s,plan.plan)) throw Error(plan.issue||'Construction failed')
      for(let j=0;j<500&&s.remodel;j++) tick(s,.1,false)
    }

    // Both lines still display the old lot while the game is paused.
    const [first,second]=s.lines
    second.nextProduct=2
    const saved=serialize(s)
    const result=[s,deserialize(saved)].map(shop=>{
      const goal=expansionGoal(shop,{key:'parallel'})
      return goal.current.id===second.id&&goal.current.product===s.product&&
        goal.current.nextProduct===2&&!lessonSatisfied(shop,'parallel')
    })
    if(serialize(s)!==saved) throw Error('Opening the goal changed a production order')
    startSideOrder(s,first,{...marketLot(s,2),qty:6})
    result.push(expansionLine(s)===first)
    result
  `)
  assert.deepEqual([...results],[true,true,true])
})

test('only machinery needed by the current main product can block the expansion recommendation',()=>{
  const ready=run(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.autoBuy=true
    s.money=8000
    s.stock[1]=100
    s.stock[0]=300
    grantTechnology(s,productTech(1))
    const metal=installBuilding(s,footprint('finish-metal',1,-4,0))
    for(let i=0;s.job&&i<3000;i++) tick(s,.2,false)
    s.mainMargins=[12,10]
    s.history=[1,2,3].map(i=>({month:s.month-i,operating:10,profit:10}))
    const quote=expansionBudget(s,0)
    const original=parallelReady(s,quote)
    tradePress(s,s.presses[0])
    const missing=parallelReady(s,quote)
    selectOrder(s,marketLot(s,1))
    const next=expansionBudget(s,0)
    const working=parallelReady(s,next)
    metal.health=0
    ;[original,missing,working,parallelReady(s,next)]
  `)
  assert.deepEqual([...ready],[true,false,true,false])
})

// Exercise the actual equipment rather than the cheapest example from the previous goal.
test('each truck product on every founding floor uses the installed drive and its own table',()=>{
  run(`
    for(const founder of Object.keys(startingIndustries).map(Number)) {
      const company=startShift(null,founder,112350)
      company.month=releaseMonth(lastStandardYear)
      company.time=company.month*MONTH
      adoptStandards(company)
      for(const id of expansionOptions(company)) {
        const s=structuredClone(company)
        const drive=installBuilding(s,footprint(parallelTool(s,id),8,8,0))
        const loose=lineSetup(s)
        if(loose.machine!==drive||loose.table||loose.product!=null) throw Error('Premature choice '+id)
        const table=installBuilding(s,footprint('bench',9,5,0))
        if(!commission(s,drive,table,id)) throw Error('Cannot commission '+id)
        const view=lineSetup(s,expansionLine(s))
        if(!view.compatible||view.next!==id||view.product!==id||view.table!==table||view.machine!==drive)
          throw Error('Wrong equipment for '+founder+' / '+id)
      }
    }
  `)
})

test('pair advice keeps the established product after a main-line changeover in every founding trade',()=>{
  const results=run(`
    Object.keys(startingIndustries).map(Number).map(founder=>{
      const s=startShift(null,founder,112350)
      s.month=releaseMonth(lastStandardYear)
      s.time=s.month*MONTH
      adoptStandards(s)
      refreshMarket(s)

      // Both the original equipment and a later investment are usable at no additional cost.
      const options=expansionOptions(s)
      const current=options.find(id=>!usesFoundingLine(s,id))
      const side=options.find(id=>finishType(id)!==finishType(current))
      installBuilding(s,footprint(finishType(current),8,8,0))
      s.job=null
      startJob(s,marketLot(s,current))
      return s.product===current&&otherLineProduct(s,{product:side})===current
    })
  `)
  assert.equal(results.length,4)
  assert.ok(results.every(Boolean))
})

test('an installed copy and switching the recipe on a used line need a fresh pack of the new product',()=>{
  const result=run(`
    let s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.autoOrder=false
    s.money=6000
    hireLineCrew(s)
    if(!orderRemodel(s,parallelPlan(s,0).plan)) throw Error('Missing line')
    s.stock[0]=s.stock[2]=60
    const produce=product=>selectOrder(s,{...marketLot(s,product),qty:6,routeLine:1})
    produce(0)
    for(let i=0;i<1000&&s.lines[0].done<6;i++) tick(s,.2,false)
    if(s.lines[0].done!==6) throw Error('Missing identical batch')
    s=deserialize(serialize(s))
    grantTechnology(s,productTech(2))
    setLineProduct(s,s.lines[0],2)
    s=deserialize(serialize(s))
    if(lessonSatisfied(s,'parallel')||parallelProgress(s)!==1) throw Error('Stale pack counted')
    produce(2)
    for(let i=0;i<1000&&s.lines[0].done===6;i++) {
      if(lessonSatisfied(s,'parallel')) throw Error('Premature')
      tick(s,.2,false)
    }
    const proof=s.achievements.parallel
    const done=s.lines[0].done
    if(requirementValue(s,'expansion')!=='✓') throw Error('A productive line still needs financing')
    retireLine(s,1)
    s=deserialize(serialize(s))
    if(requirementValue(s,'expansion')!=='✓') throw Error('Retirement erased financing proof')
    ;[proof.product,proof.line,done,lessonSatisfied(s,'expansion'),lessonSatisfied(s,'parallel'),!!s.achievements.expansion]
  `)
  assert.deepEqual([...result],[2,1,7,true,true,false])
})

test('retired targets migrate silently, preserving sales, earlier line proofs and old chapter receipts',()=>{
  const rows=run(`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    for(const key of ['chapter1','chapter2']) careerFirst(s,key)
    const account={name:'Z',product:1,qty:12,amount:42,mainMargin:10,month:0}
    ensureLot(s,account,'manual')
    settleCustomer(s,account)
    const receipt=JSON.stringify(s.achievements.series)
    const old=(key,manual=true)=>{
      const save=JSON.parse(serialize(s))
      const data=save.state
      if(manual) data.ambition=key
      data.guideTarget={key,unit:key==='parallel'?'lines':'result',condition:key,chosen:s.time,product:1}
      const notices=data.noticeBoard.length
      const restored=deserialize(JSON.stringify(save))
      if(restored.noticeBoard.length!==notices||JSON.stringify(restored.achievements.series)!==receipt||
         restored.guideTarget.product!=null) throw Error('Replayed or lost history')
      chooseAmbition(restored,'series')
      return restored
    }
    const retired=old('series'),automatic=old('series',false),pinned=old('parallel')
    if(currentGoalKey(old('parallel',false))!=='expansion') throw Error('Skipped the new lesson')
    s.earlierFirsts=['parallel']
    const productive=old('series')
    careerFirst(s,'chapter3',{amount:1250,halfYear:42})
    const chapter=old('series')
    ;[currentGoalKey(retired),retired.ambition,currentGoalKey(automatic),pinned.ambition,currentGoalKey(productive),
      lessonSatisfied(productive,'expansion'),!!productive.achievements.expansion,currentGoalKey(chapter),
      chapterGoals(chapters[2],chapter.achievements.chapter3).join(' '),chapterGoals(chapters[2]).join(' ')]
  `)
  assert.deepEqual([...rows],['expansion',undefined,'expansion','parallel','paidDuo',true,false,'secondSite',
    'series parallel paidDuo capital','expansion parallel paidDuo capital'])
})

// An old milestone and a later profit cannot be combined if the corresponding wealth is gone.
test('growth requires retained wealth and six complete results at once, down to the cent',()=>{
  const result=run(`
    const s=startShift()
    for(const key of ['chapter1','chapter2','series','parallel','paidDuo']) careerFirst(s,key)
    s.month=6
    s.time=MONTH*6
    s.history=Array.from({length:6},(_,i)=>({month:5-i,profit:i===0?-5:1}))
    const check=earned=>{
      s.money=bankAmount(s.money+earned-earnedWealth(s))
      updateWealthGoals(s)
      checkChapters(s)
      return careerDone(s,'chapter3')
    }
    const zero=check(1100)
    const plaque=careerDone(s,'capital')
    s.history[0].profit=-4.99
    const short=check(999.99)
    const active=careerOptions(s).has('capital')
    s.finance.equity+=20000
    s.money+=200
    const shares=check(999.99)
    s.history[5].incomplete=true
    const gap=check(1000)
    s.history[5].incomplete=false
    s.time++
    const earned=check(1000)
    const proof=s.achievements.chapter3
    if(chapterGoals(chapters[2],proof).join(' ')!=='expansion parallel paidDuo capital') throw Error('Old curriculum')
    const kept=check(0)
    ;[zero,plaque,short,active,shares,gap,earned,proof.amount,proof.halfYear,kept,careerOptions(s).has('capital')]
  `)
  assert.deepEqual([...result],[false,true,false,true,false,false,true,1000,.01,true,false])
})
