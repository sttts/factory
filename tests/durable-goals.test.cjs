'use strict'

const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const run=code=>structuredClone(model(code,['business-advice','guide','guide-stages','career-ui','series-goal','exchange-ui','career-desk']))

// Reproduce a partial top-up while the prepaid tin order is still on the presses.
test('72 more blanks complete the purchasing lesson even with another 48 needed later',()=>{
  const results=run(`
    let s=startShift(undefined,0,112350)
    arrangeWorkshop(s,0)
    function advance(seconds,stop=()=>false) {
      for(let i=0;i<60*seconds&&!stop();i++) tick(s,step/secondsPerDay,true)
    }
    advance(22)
    buildDoor(s,6)
    sharedBreaks(s,false)
    if(lessonSatisfied(s,'layout')) throw Error('Door still under construction')
    advance(48)
    const first=currentGoalKey(s)
    s.contracts[0].qty=120
    selectOrder(s,s.contracts[0])
    const buying=currentGoalKey(s)
    if(!orderMaterials(s,72)) throw Error('No supplier')
    s=deserialize(serialize(s))
    if(lessonSatisfied(s,'supply')) throw Error('Payment without delivery')
    advance(110,()=>s.stock[0]===145)
    const missing=()=>purchaseWindow(s,stockForecast(s,0)).missing
    const receipt=[s.stock[0],...s.presses.map(p=>p.made),s.delivered,s.purchasesLearned,missing()]
    const status=()=>[currentGoalKey(s),careerOptions(s).has('supply'),lessonSatisfied(s,'supply'),careerDone(s,'buying')]
    const then=status()
    sharedBreaks(s,true)
    syncCareerGoal(s)
    const access=['flow','layout','order','supply'].map(key=>{
      chooseAmbition(s,key)
      return lessonSatisfied(s,key)&&currentGoalKey(s)!==key
    })
    s=deserialize(serialize(s))
    const after=status()

    // Earlier v6 games already kept delivered purchasing practice, even with a stale pin.
    const save=JSON.parse(serialize(s))
    delete save.state.workshopLessons
    delete save.state.careerChoice
    delete save.state.careerChoices
    save.state.ambition='supply'
    save.state.guideTarget=ambitionSubject(s,'supply')
    s=deserialize(JSON.stringify(save))
    const migrated=status()
    s.stock[0]=s.feeder.qty=0
    const empty=status()
    ;[first,buying,receipt,access,then,after,migrated,empty]
  `)
  const done=['paidStreak',false,true,false]
  assert.deepEqual(results,['order','supply',[145,47,46,30,1,48],[true,true,true,true],done,done,done,done])
})

test('the first purchase needs free storage and a real shortage on signed work',()=>{
  const result=run(`
    const s=startShift()
    s.job=s.purchase=null
    s.deliveries=1
    selectOrder(s,s.contracts[0])
    syncCareerGoal(s)
    const status=()=>[currentGoalKey(s),careerOptions(s).has('supply')]
    s.stock[1]=storage(s).capacity
    const full=status()
    s.stock[1]=0
    const empty=status()
    s.stock[0]=s.job.qty
    const covered=status()
    ;[full,empty,covered,lessonSatisfied(s,'supply')]
  `)
  assert.deepEqual(result,[['paidStreak',false],['supply',true],['paidStreak',false],false])
})

test('only completed owner maintenance counts and another worn drive cannot reopen it',()=>{
  const result=run(`
    [true,false].map(auto=>{
      let s=startShift()
      s.job=s.purchase=null
      s.deliveries=1
      selectOrder(s,s.contracts[0])
      s.stock[0]=s.job.qty
      syncCareerGoal(s)
      s.presses[0].health=18
      service(s,s.presses[0],auto)
      s.presses[0].auto=!auto
      s=deserialize(serialize(s))
      const pending=lessonSatisfied(s,'care')
      servicePending(s,s.presses[0],10)
      s.presses[1].health=15
      s=deserialize(serialize(s))
      return [pending,lessonSatisfied(s,'care'),currentGoalKey(s),careerOptions(s).has('care')]
    })
  `)
  assert.deepEqual(result,[[false,false,'care',true],[false,true,'paidStreak',false]])
})

test('losing a line or an acquired plant changes the next action, not the earned lesson',()=>{
  const result=run(`
    let s=startShift()
    s.money=100000
    s.skills.push(1)
    for(const key of ['chapter1','chapter2','series','parallel']) careerFirst(s,key)
    function active() {
      chooseAmbition(s,'auto')
      s=deserialize(serialize(s))
      const goal=nextGuideGoal(s)
      const choices=careerOptions(s)
      return [goal.key,!!goal.missing,choices.has(goal.key),[...choices.keys()].some(k=>lessonSatisfied(s,k))]
    }
    const pair=active()
    if(!nextGuideGoal(s).funding?.line) throw Error('Missing plan to replace the lost line')
    careerFirst(s,'chapter3')
    function change(deliver) {
      const p=plantAt(s,4)
      if(!tradeShares(s,p,51-holding(p))) throw Error('Missing shares')
      if(deliver) {
        runWorkshop(s,p,siteFor(p),MONTH/siteFor(p).lot)
        sellFinished(s,p)
      }
      p.owned=false
      p.shares=50
      checkSiteLedger(s)
      return active()
    }
    ;[pair,change(false),change(true),lessonSatisfied(s,'secondSite'),lessonSatisfied(s,'siteDelivery')]
  `)
  assert.deepEqual(result,[['paidDuo',false,true,false],['siteDelivery',false,true,false],
    ['siteProfit',false,true,false],true,true])
})

// Exercise the same picker, certificate lookup and automatic selection after the live data change.
const audit=`
  function retained(keys) {
    const expected=keys.split(' ')
    const proof=()=>JSON.stringify(expected.map(k=>s.achievements?.[k]))
    const original=proof()
    for(let i=0;i<2;i++) {
      if(i) s=deserialize(serialize(s))
      chooseAmbition(s,'auto')
      const options=careerOptions(s)
      for(const key of expected) {
        chooseAmbition(s,key)
        if(!lessonSatisfied(s,key)||options.has(key)||currentGoalKey(s)===key) throw Error('Reopened '+key)
      }
      if(proof()!==original) throw Error('Certificate changed: '+keys)
    }
    return true
  }
`

test('a later loss, manual settings and a spent reserve leave the paid run and independence intact',()=>{
  assert.equal(run(audit+`
    let s=automatedShift(null,0,112350)
    s.money=10000
    function pay(amount) {
      const row={name:'Z',product:0,qty:12,amount,mainMargin:10}
      ensureLot(s,row,'manual')
      settleCustomer(s,row)
    }
    for(let i=0;i<3;i++) pay(50)
    for(let i=0;i<90;i++) tick(s,1,false)
    learn(s,1)
    for(let i=0;i<180&&s.research;i++) tick(s,1,false)
    const drive=retrofitQuote(s,s.presses[0],true)
    if(!orderRetrofit(s,drive.token)) throw Error('No retrofit')
    advanceRetrofits(s,drive.seconds)
    for(let i=0;i<120&&!careerDone(s,'modernize');i++) tick(s,.2,false)
    if(careerDone(s,'chapter2')) throw Error('Missing cover and output')
    careerFirst(s,'cover',{name:'Erna',qty:3})
    careerFirst(s,'doubleOutput',{qty:workshopTarget,since:0})
    checkChapters(s)
    tradePress(s,s.presses[0])
    s.autoBuy=s.autoOrder=false
    for(const o of s.presses) o.auto=false
    for(let i=0;i<3;i++) {book(s,-70,'Löhne','payroll');pay(10)}
    s.money=1
    checkChapters(s)
    if(paidWindow(s,personalWindow(s))>=0||routineStatus(s).count||reserveStatus(s).days) throw Error('Missing setback')
    retained('paidStreak chapter1 routines reserve invention modernize cover doubleOutput chapter2')
  `),true)
})

test('the first profitable pair and retained thousand survive new losses, empty tables and a lower balance',()=>{
  assert.equal(run(audit+`
    let s=startShift()
    s.money=5000
    const a={name:'A',product:0,qty:12,amount:20,mainMargin:11}
    const b={name:'B',line:1,product:1,qty:12,amount:10,lineMargin:7}
    linkLots(s,ensureLot(s,a),ensureLot(s,b))
    settleCustomer(s,a)
    settleCustomer(s,b)
    for(let i=0;i<6;i++) {
      book(s,100,'Kunde','sale')
      s.time=(s.month+1)*MONTH
      monthEnd(s,true)
      checkChapters(s)
    }
    if(!growthFinanced(s)) throw Error('Missing financial result')
    book(s,-s.money+1,'Löhne','payroll')
    s.time=(s.month+1)*MONTH
    monthEnd(s,true)
    checkChapters(s)
    if(growthFinanced(s)||productiveLines(s)>=2) throw Error('Missing setback')
    retained('series expansion parallel paidDuo capital chapter3')
  `),true)
})

test('a lost shipment source, an empty sales history and fewer votes cannot undo the group lessons',()=>{
  assert.equal(run(audit+`
    let s=startShift()
    s.money=100000
    for(const id of [1,4]) {
      const p=plantAt(s,id)
      tradeShares(s,p,100)
      setPlantDirector(s,p,true)
    }
    const source=plantAt(s,1)
    sellDepot(s,1,0,source.stock[0])
    source.wholesale=false
    operatePlant(s,source)
    s.stock[0]=0
    s.purchase=null
    dispatchTrip(s,1,0,0,1)
    while(s.network.trips.length) drive(s,s.network.trips[0],.25)
    s.feeder.qty=24
    for(let i=0;i<6;i++) consumeInputs(s,0,s.presses[0],0)
    for(let i=0;i<12;i++) {
      for(const id of [1,4]) {
        const p=plantAt(s,id)
        settleDirector(s,p,siteFor(p))
        book(s,200,'Kunde','sale',null,id)
      }
      recordSales(s,0,2000)
      s.time=(s.month+1)*MONTH
      monthEnd(s,true)
      checkChapters(s)
    }
    retained('secondSite siteDelivery siteProfit chain managedPair marketLead')
    for(let id=1;id<=7;id++) if(!plantAt(s,id).owned) tradeShares(s,plantAt(s,id),51)
    for(const id of [1,4]) {
      const p=plantAt(s,id)
      setPlantDirector(s,p,false)
      p.shares=50
      p.owned=false
    }
    checkSiteLedger(s)
    s.volumes=[]
    updateVolumes(s)
    if(profitableDirectors(s)||majorityHoldings(s).length>=7) throw Error('Missing setback')
    retained('secondSite siteDelivery siteProfit chain managedPair marketLead magnate chapter5')
  `),true)
})
