'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a director who only suggests actions cannot complete a routine, and switches need no director',()=>{
  const values=model(`
    let s=startShift()
    const roles=['buying','sales','technical']
    for(const role of roles) appointExecutive(s,0,role,1)
    s.autoBuy=s.autoOrder=true
    for(const o of workshopMotors(s)) o.auto=true
    const results=[routineStatus(s).count]
    for(const role of roles) {
      if(careerDone(s,'routines')) throw Error('A proposal gave automatic authority')
      setMandate(s,0,role,2)
      checkChapters(s)
      s=deserialize(serialize(s))
      results.push(routineStatus(s).count)
    }
    results.push(careerDone(s,'routines'),careerDone(s,'chapter2'))
    results
  `)
  assert.deepEqual([...values],[0,1,2,3,true,false])
})

const workshop=`
  let s=startShift(undefined,1,112350)
  s.autoOrder=s.autoBuy=false
  s.time=15
  const receipt=(margin,source='hilde',amount=10)=>{
    const a={name:'Z',product:1,month:s.month,amount,mainMargin:margin,qty:1,spot:true}
    ensureLot(s,a,source)
    return settleCustomer(s,a)
  }
`
test('delegated receipts can close the workshop and start the reserve clock without claiming a personal decision',()=>{
  const results=model(workshop+`
    s.money=operatingReserve(s)-25
    checkChapters(s)
    receipt(1); receipt(1); receipt(1)
    const pre=careerDone(s,'reserve')
    const low=deserialize(serialize(s))
    book(low,-30,'Löhne','payroll')
    tick(low,step/secondsPerDay,true)
    tick(s,step/secondsPerDay,true)
    const start=reserveStatus(s).since
    const immediate=careerDone(s,'reserve')

    // Fund the intervening payroll and run all three settlements before checking the certificate.
    book(s,150,'Einlage','capital')
    for(let i=0;i<90;i++) tick(s,1,false)
    const win=s.achievements.reserve
    book(s,operatingReserve(s)-s.money-5,'Löhne','payroll')
    checkChapters(s)
    const copy=deserialize(serialize(s))
    ;[pre,paidWindow(low),reserveStatus(low).since,careerDone(low,'reserve'),immediate,
      win.since===start,win.time===start+90,win.amount>=win.required,careerDone(s,'chapter2'),
      copy.achievements.reserve.amount===win.amount,activeChapter(copy),!!s.careerChoice]
  `)
  assert.deepEqual([...results],[false,3000,null,false,false,true,true,true,false,true,1,false])
})

test('the last lesson closes chapter one on positive operating cash alone, even at a loss on the last job',()=>{
  const results=model(workshop+`
    s.job=s.purchase=null
    s.money=32
    chooseAmbition(s,'paidStreak')
    book(s,-29.99,'Löhne','payroll')
    receipt(5,'manual')
    receipt(3,'manual')
    s=deserialize(serialize(s))
    receipt(-4,'manual')
    const win=s.achievements.paidStreak
    const copy=deserialize(serialize(s))
    checkChapters(copy)
    ;[win.net,win.payments.map(p=>p.change).join(),copy.achievements.chapter1.time===win.time,
      careerDone(copy,'reserve'),careerDone(copy,'profit'),copy.guideTarget.key,activeChapter(copy)]
  `)
  assert.deepEqual([...results],[1,'1000,1000,-1999',true,false,false,'routines',1])
})

test('the third receipt opens chapter two, regardless of earlier reserves, reload or pin',()=>{
  const results=model(workshop+`
    ['paidStreak','invention','modernize'].map(key=>{
      s=startShift(undefined,0,112350)
      s.autoBuy=s.autoOrder=false
      s.money=1000
      for(let i=0;i<90;i++) tick(s,1,false)
      chooseAmbition(s,key)
      receipt(2,'manual',38)
      receipt(2,'manual',24)
      checkChapters(s)
      const reserve=s.achievements.reserve
      const bill={name:'Z',product:1,month:4,amount:17,mainMargin:2,qty:1,since:s.time}
      ensureLot(s,bill,'manual')
      s.accounts.push(bill)
      s=deserialize(serialize(s))
      s.time=4*MONTH-.001
      tick(s,step/secondsPerDay,true)
      const entry=activeChapter(s)
      for(let i=0;i<60;i++) tick(s,step/secondsPerDay,true)
      s=deserialize(serialize(s))
      checkChapters(s)
      const oneSecond=[activeChapter(s),s.guideTarget.key]

      // A manual switch and another ledger posting cannot issue a second certificate.
      chooseAmbition(s,'invention')
      book(s,-1,'Wartung','service')
      checkChapters(s)
      const selected=activeChapter(s)
      s.time=5*MONTH-.001
      tick(s,step/secondsPerDay,true)
      s=deserialize(serialize(s))
      const proof=s.achievements.reserve
      return [entry,...oneSecond,selected,activeChapter(s),s.guideTarget.key,careerDone(s,'chapter2'),
        proof.time,proof.amount===reserve.amount]
    })
  `)
  for(const [i,key] of ['routines','invention','modernize'].entries())
    assert.deepEqual([...results[i]],[1,1,key,1,1,'invention',false,90,true])
})

test('an exact mid-month recovery starts 90 days of protection without waiting for a statement',()=>{
  const results=model(workshop+`
    s.job=s.purchase=null
    s.autoBuy=s.autoOrder=true
    for(const o of s.presses) o.auto=true
    checkChapters(s)
    s.autoBuy=s.autoOrder=false
    s.money=operatingReserve(s)-31
    checkChapters(s)
    chooseAmbition(s,'paidStreak')
    for(let i=0;i<3;i++) receipt(1,'manual')
    checkChapters(s)
    const before=[activeChapter(s),s.guideTarget.key,careerDone(s,'reserve')]
    tick(s,step/secondsPerDay,true)
    const start=s.time
    book(s,1,'Erlös','sale')
    checkChapters(s)
    const at=reserveStatus(s)
    book(s,110,'Einlage','capital')
    for(let i=0;i<89;i++) tick(s,1,false)
    s=deserialize(serialize(s))
    const early=careerDone(s,'reserve')
    tick(s,1,false)
    const proof=s.achievements.reserve
    ;[...before,at.cash,at.since===start,early,proof.time===start+90,proof.month,activeChapter(s),
      s.guideTarget.key,careerDone(s,'chapter2')]
  `)
  assert.deepEqual([...results],[1,'reserve',false,300,true,false,true,3,1,'invention',false])
})

test('with cover and output already proved the first modernized unit closes chapter two exactly once',()=>{
  const results=model(workshop+`
    s=startShift(null,0,112350)
    s.money=1000
    const awards=[]
    onAchievement=(s,e)=>{if(e.key==='chapter2') awards.push(e.time)}
    chooseAmbition(s,'paidStreak')
    for(let i=0;i<3;i++) receipt(1,'manual')
    checkChapters(s)
    const steps=[s.guideTarget.key]
    s.autoBuy=s.autoOrder=true
    s.presses[0].auto=true
    checkChapters(s)
    steps.push(routineStatus(s).count,s.guideTarget.key)
    s.presses[1].auto=true
    checkChapters(s)
    steps.push(s.guideTarget.key)

    // Complete a paid study and track the same drive through installation, reload and production.
    for(let i=0;i<90;i++) tick(s,1,false)
    s=deserialize(serialize(s))
    const {machine,tech}=s.guideTarget
    careerFirst(s,'cover',{name:'Erna',qty:3})
    careerFirst(s,'doubleOutput',{qty:workshopTarget,since:0})
    steps.push(s.guideTarget.key)
    learn(s,tech)
    for(let i=0;i<90&&s.research;i++) tick(s,1,false)
    const offer=modernizationPlan(s)
    steps.push(s.guideTarget.key,offer.quote.key===machine)
    if(!orderRetrofit(s,offer.quote.token)) throw Error('No drive')
    advanceRetrofits(s,offer.quote.seconds)
    checkChapters(s)
    s=deserialize(serialize(s))
    steps.push(careerDone(s,'retrofit'),careerDone(s,'chapter2'),modernizationPlan(s).phase)
    for(let i=0;i<1000&&!careerDone(s,'modernize');i++) tick(s,.1,false)
    const proof=s.achievements.modernize
    s=deserialize(serialize(s))
    checkChapters(s)
    ;[...steps,proof.machine===machine,proof.time===s.achievements.chapter2.time,
      awards.length,activeChapter(s)]
  `)
  assert.deepEqual([...results],['routines',2,'routines','reserve','invention','modernize',true,true,false,
    'trial',true,true,1,2])
})

test('a zero balance rolls by one personal payment and excludes financing and all uncollected invoices',()=>{
  const results=model(workshop+`
    book(s,50,'Kredit','loan')
    receipt(4,'manual')
    book(s,-30,'Einkauf','material')
    receipt(2,'manual')
    receipt(1,'manual')
    const pending={name:'Z',product:1,month:1,amount:10.01,mainMargin:-1,qty:1,since:s.time}
    ensureLot(s,pending,'manual')
    s.accounts.push(pending)
    s=deserialize(serialize(s))
    const before=[paidWindow(s,personalWindow(s)),careerDone(s,'paidStreak'),careerDone(s,'chapter1')]
    settleCustomer(s,s.accounts[0])
    const proof=s.achievements.paidStreak
    ;[...before,proof.net,proof.payments.map(p=>p.lotId).join(),careerDone(s,'chapter1')]
  `)
  assert.deepEqual([...results],[0,false,false,1,'5,4,3',true])
})

test('switching a routine between two payments keeps the cash clock and rejects a zero balance',()=>{
  const results=model(workshop+`
    startRoutines(s,true)
    receipt(1,'opening',100)
    receipt(1,'hilde',10)
    s.autoOrder=false
    receipt(1,'manual',20)
    book(s,-60,'Löhne','payroll')
    book(s,200,'Kredit','loan')
    s=deserialize(serialize(s))
    s.autoOrder=true
    receipt(1,'hilde',30)
    const result=[paidWindow(s,workshopPayments(s)),careerDone(s,'chapter1'),personalWindow(s).length]
    s=deserialize(serialize(s))
    receipt(1,'hilde',10.01)
    const win=s.achievements.paidStreak
    ;[...result,win.net,win.payments.map(p=>p.source).join(),careerDone(s,'chapter1')]
  `)
  assert.deepEqual([...results],[0,false,1,1,'hilde,hilde,manual',true])
})

test('the first choice survives a switch before collection and a later loss leaves the full window intact',()=>{
  const results=model(workshop+`
    const first=receipt(1,'manual')
    const delegated=receipt(1,'hilde')
    const second=receipt(1,'manual')
    const pending={name:'Berta',product:1,month:1,amount:22,mainMargin:4,qty:1,since:s.time}
    ensureLot(s,pending,'manual')
    s.accounts.push(pending)
    chooseAmbition(s,'reserve')
    const before=[s.careerChoice.lotId===first.lotId,personalWindow(s).length,!!s.achievements.chapter1]
    s=deserialize(serialize(s))
    s.time=MONTH-.001
    tick(s,step/secondsPerDay,true)
    const won=s.achievements.chapter1
    receipt(-3,'manual')
    const copy=deserialize(serialize(s))
    const ids=copy.achievements.paidStreak.payments.map(r=>r.lotId)
    ;[...before,copy.careerChoice.lotId===first.lotId,copy.guideTarget.key,ids.join()===[second,delegated,first].map(r=>r.lotId).join(),
      copy.achievements.chapter1.time===won.time,personalWindow(copy).length]
  `)
  assert.deepEqual([...results],[true,2,true,true,'reserve',true,true,3])
})

test('three paid follow-ups can mix manual and delegated work, ignoring the founding contract',()=>{
  const results=model(workshop+`
    const events=[]
    onAchievement=(s,e)=>events.push(e.key)
    receipt(3,'opening')
    receipt(2,'hilde')
    receipt(1,'manager')
    checkChapters(s)
    const automatic=[personalWindow(s).length,careerDone(s,'chapter1'),careerDone(s,'paidCash')]
    s.autoBuy=s.autoOrder=true
    for(const p of s.presses) p.auto=true
    receipt(1,'manual')
    receipt(-5,'auto')
    receipt(1,'manual')
    receipt(0,'standing')
    s=deserialize(serialize(s))
    const before=[personalWindow(s).length,careerDone(s,'chapter1')]
    receipt(.01,'manual')
    checkChapters(s)
    s=deserialize(serialize(s))
    receipt(1,'manual')
    checkChapters(s)
    const streak=s.achievements.paidStreak
    ;[...automatic,...before,streak.source,streak.payments.map(p=>p.source).join(),careerDone(s,'chapter1'),careerDone(s,'profit'),
      events.filter(e=>e==='chapter1').length,events.filter(e=>e==='paidStreak').length]
  `)
  assert.deepEqual([...results],[0,false,true,2,true,'mixed','manual,manager,hilde',true,false,1,1])
})

test('an older company award survives, but two follow-ups after the opening cannot complete the chapter',()=>{
  const results=model(workshop+`
    receipt(1,'opening')
    receipt(1,'manual')
    receipt(1,'hilde')
    const facts={qty:3,payments:careerPayments(s.settlements.rows)}
    careerFirst(s,'paidStreak',facts)
    const older=serialize(s)
    careerFirst(s,'chapter1')
    const completed=serialize(s)
    let awards=0
    onAchievement=(s,e)=>{if(e.key==='chapter1') awards++}
    s=deserialize(completed)
    checkChapters(s)
    const preserved=[!!s.achievements.chapter1,!!s.achievements.paidStreak,awards]
    s=deserialize(older)
    checkChapters(s)
    const mixed=[careerDone(s,'paidStreak'),careerDone(s,'chapter1'),personalWindow(s).length,awards]
    receipt(1,'manual')
    receipt(1,'manual')
    checkChapters(s)
    s=deserialize(serialize(s))
    const old=s.achievements.businessStreak
    ;[...preserved,...mixed,awards,old.time===15,JSON.stringify(old.payments)===JSON.stringify(facts.payments),
      s.achievements.paidStreak.source]
  `)
  assert.deepEqual([...results],[true,true,0,false,false,1,0,1,true,true,'mixed'])
})

test('old signed receipts prove the earliest mixed run even with a negative individual margin',()=>{
  const results=model(workshop+`
    for(let i=1;i<=3;i++) {
      receipt(1,'manual')
      s.time++
      receipt(-3,'manager')
    }
    receipt(0,'manual')
    delete s.achievements.chapter1
    delete s.achievements.paidStreak
    let events=0
    onAchievement=(s,e)=>{if(e.key==='chapter1'||e.key==='paidStreak') events++}
    s=deserialize(serialize(s))
    checkChapters(s)
    const copy=deserialize(serialize(s))
    ;[copy.achievements.chapter1.time,copy.achievements.paidStreak.payments.map(p=>p.paid).join(),
      personalWindow(s).length,events]
  `)
  assert.deepEqual([...results],[16,'16,16,15',3,0])
})

test('late payroll changes the payment window without changing positive margins, debt cannot rescue it',()=>{
  const result=model(workshop+`
    receipt(14,'manual',38)
    receipt(8,'manual',24)
    book(s,-52,'Löhne','payroll')
    const account={name:'Test',month:0,product:1,amount:17,mainMargin:5,qty:1,since:s.time}
    ensureLot(s,account,'manual')
    s.accounts.push(account)
    const expected=paymentOutlook(s)
    const before=[expected.net,personalWindow(s).length,careerDone(s,'paidCash')]
    s=deserialize(serialize(s))
    book(s,-30,'Löhne','payroll')
    book(s,200,'Kredit','loan')
    settleCustomer(s,s.accounts[0])
    const miss=[personalWindow(s).length,paidWindow(s),careerDone(s,'paidCash')]
    receipt(10,'hilde',100)
    checkChapters(s)
    ;[...before,...miss,paidWindow(s),s.achievements.paidCash.amount,careerDone(s,'chapter1')]
  `)
  assert.deepEqual([...result],[2700,2,false,3,-300,false,5900,59,true])
})

test('the next goal stays on a cash shortfall despite historical reserves and three profitable orders',()=>{
  const results=model(workshop+`
    [83,284].map(money=>{
      s=startShift()
      s.autoOrder=s.autoBuy=false
      s.purchase=s.job=null
      s.money=money
      careerFirst(s,'reserve',{amount:money,required:65})
      careerFirst(s,'profit',{amount:8})
      s.deliveries=3
      chooseAmbition(s,'auto')
      receipt(2,'manual',38)
      receipt(2,'manual',24)
      book(s,-52,'fixed','payroll')
      book(s,-30,'fixed','payroll')
      receipt(2,'manual',17)
      checkChapters(s)
      const goal=s.guideTarget.key
      receipt(2,'manual',130)
      checkChapters(s)
      return [goal,careerDone(s,'chapter1'),s.guideTarget.key!=='paidCash',activeChapter(s)]
    }).flat()
  `)
  assert.deepEqual([...results],['paidStreak',true,true,1,'paidStreak',true,true,1])
})

test('a fourth receipt replaces the first operating contribution even after a reload',()=>{
  const results=model(workshop+`
    book(s,8,'Umsatz','sale')
    book(s,-21,'Löhne','payroll')
    receipt(2,'manual',38)
    receipt(2,'manual',24)
    book(s,-82,'Löhne','payroll')
    receipt(2,'manual',17)
    s=deserialize(serialize(s))
    const net=paidWindow(s),base=carriedOperating(s)
    const next={name:'Z',product:1,month:1,amount:42,mainMargin:2,qty:1,since:s.time}
    ensureLot(s,next,'manual')
    s.accounts.push(next)
    const quote=paymentOutlook(s)
    s.time=MONTH-.001
    tick(s,step/secondsPerDay,true)
    ;[net,base,quote.posted,quote.net,paidWindow(s)]
  `)
  assert.deepEqual([...results],[-1600,-4100,-4100,100,100])
})

test('the last payroll follows an invoice on the due date and is kept out of the three receipts',()=>{
  const results=model(workshop+`
    [1,2].map(month=>{
      s=startShift()
      s.autoOrder=s.autoBuy=false
      receipt(14,'manual',38)
      receipt(8,'manual',24)
      book(s,-52,'fixed','payroll')
      const a={name:'Z',product:1,month,amount:17,mainMargin:5,qty:1,since:s.time}
      ensureLot(s,a,'hilde')
      s.accounts.push(a)
      const forecast=paymentOutlook(s)
      while(s.month<month) {
        s.time=(s.month+1)*MONTH-.001
        tick(s,step/secondsPerDay,true)
      }
      return [forecast.net,paidWindow(s),forecast.after]
    }).flat()
  `)
  assert.deepEqual([...results],[2700,2700,2100,600,600,2100])
})

test('growth requires a paid overlap, retained wealth and all six closing statements',()=>{
  const results=model(`
    ['no-pair','no-growth','complete'].flatMap(mode=>{
      const s=startShift()
      s.autoBuy=s.autoOrder=true
      for(const o of s.presses) o.auto=true
      s.time=12
      chooseAmbition(s,'paidStreak')
      const receipts=[
        {product:0,mainMargin:50,amount:200},
        {product:0,mainMargin:450,amount:700},
        {product:1,line:1,lineMargin:400,amount:800}
      ].map(a=>({...a,name:'Klara',month:0,qty:12,spot:true}))
      for(const a of receipts) ensureLot(s,a,'manual')
      if(mode!=='no-pair') linkLots(s,receipts[1].lotId,receipts[2].lotId)
      for(const a of receipts) settleCustomer(s,a)
      if(mode==='no-growth') book(s,-900,'Werkzeuge','investment')
      updateWealthGoals(s)
      checkChapters(s)
      const result=[careerDone(s,'paidDuo'),careerDone(s,'capital')]

      // Complete the laboratory and production lessons first. The reserve still needs all 90 days.
      careerFirst(s,'cover',{name:'Erna',qty:3})
      careerFirst(s,'doubleOutput',{qty:workshopTarget,since:0})
      learn(s,1)
      for(let i=1;i<=6;i++) {
        s.time=i*MONTH-step
        tick(s)
        if(i===2) {
          const drive=retrofitQuote(s,s.presses[0],true)
          if(!orderRetrofit(s,drive.token)) throw Error('Cannot commission drive')
          for(let n=0;n<299&&!careerDone(s,'modernize');n++) tick(s,.1,false)
          if(!careerDone(s,'modernize')||careerDone(s,'chapter2')) throw Error('Early chapter')
        }
        if(i===3&&s.achievements.chapter2?.time!==90) throw Error('Missing three-month proof')
        if(i===5) result.push(careerDone(s,'chapter3'))
      }
      const copy=deserialize(serialize(s))
      return [...result,copy.guideTarget.key,activeChapter(copy),copy.achievements.chapter3?.month]
    })
  `)
  assert.deepEqual([...results],[
    false,true,false,'parallel',2,undefined,
    true,false,false,'capital',2,undefined,
    true,true,false,'secondSite',3,6
  ])
})

test('an early title closes the guide without awarding missing chapters',()=>{
  const result=model(workshop+`
    s.money=1e6
    const plants=s.network.plants
    for(const p of plants.slice(0,6)) takeShares(s,p,51,200)
    const six=careerDone(s,'chapter5')
    takeShares(s,plants[6],51,200)
    checkChapters(s)
    const c=deserialize(serialize(s))
    ;[six,controlledPlants(c),!!c.achievements.chapter5,
      chapters.slice(0,4).some(ch=>careerDone(c,ch.key)),activeChapter(c),c.guideTarget.key]
  `)
  assert.deepEqual([...result],[false,7,true,false,4,'record'])
})
