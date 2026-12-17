'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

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
test('three profitable cash sales qualify mid-month only after all due bills',()=>{
  const results=model(workshop+`
    s.money=operatingReserve(s)-25
    receipt(1); receipt(1); receipt(1)
    const pre=careerDone(s,'chapter2')
    const low=deserialize(serialize(s))
    book(low,-30,'Löhne','payroll')
    tick(low,step/secondsPerDay,true)
    tick(s,step/secondsPerDay,true)
    const win=s.achievements.chapter2
    book(s,-45,'Löhne','payroll')
    const copy=deserialize(serialize(s))
    ;[pre,paidWindow(low),careerDone(low,'chapter2'),win.amount,win.cash>=win.required,
      copy.achievements.chapter2.cash===win.cash,activeChapter(copy),!!s.careerChoice]
  `)
  assert.deepEqual([...results],[false,3000,false,30,true,true,0,false])
})

test('the first choice survives a switch before collection, a loss resets only live progress',()=>{
  const results=model(workshop+`
    const first=receipt(1,'manual')
    receipt(1,'hilde')
    const second=receipt(1,'manual')
    const pending={name:'Berta',product:1,month:1,amount:22,mainMargin:4,qty:1,since:s.time}
    ensureLot(s,pending,'manual')
    s.accounts.push(pending)
    chooseAmbition(s,'automatic')
    const before=[s.careerChoice.lotId===first.lotId,positiveStreak(s),!!s.achievements.chapter1]
    s=deserialize(serialize(s))
    s.time=MONTH-.001
    tick(s,step/secondsPerDay,true)
    const won=s.achievements.chapter1
    receipt(-3,'manual')
    const copy=deserialize(serialize(s))
    const ids=copy.achievements.paidStreak.payments.map(r=>r.lotId)
    ;[...before,copy.careerChoice.lotId===first.lotId,copy.guideTarget.key,ids.join()===[pending,second,first].map(r=>r.lotId).join(),
      copy.achievements.chapter1.time===won.time,positiveStreak(copy)]
  `)
  assert.deepEqual([...results],[true,2,false,true,'automatic',true,true,0])
})

test('only three personal payments finish chapter one, even before a month ends and with all routines on',()=>{
  const results=model(workshop+`
    const events=[]
    onAchievement=(s,e)=>events.push(e.key)
    receipt(3,'opening')
    receipt(2,'hilde')
    receipt(1,'manager')
    checkChapters(s)
    const automatic=[positiveStreak(s),careerDone(s,'chapter1'),careerDone(s,'paidCash')]
    s.autoBuy=s.autoOrder=true
    for(const p of s.presses) p.auto=true
    receipt(1,'manual')
    receipt(-5,'auto')
    receipt(1,'manual')
    receipt(0,'standing')
    s=deserialize(serialize(s))
    const before=[positiveStreak(s),careerDone(s,'chapter1')]
    receipt(.01,'manual')
    checkChapters(s)
    s=deserialize(serialize(s))
    receipt(1,'manual')
    checkChapters(s)
    ;[...automatic,...before,s.achievements.paidStreak.source,careerDone(s,'chapter1'),careerDone(s,'profit'),
      events.filter(e=>e==='chapter1').length,events.filter(e=>e==='paidStreak').length]
  `)
  assert.deepEqual([...results],[0,false,true,2,false,'manual',true,false,1,1])
})

test('an older company award survives, but a mixed run cannot complete an unearned chapter',()=>{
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
    const mixed=[careerDone(s,'paidStreak'),careerDone(s,'chapter1'),positiveStreak(s),awards]
    receipt(1,'manual')
    receipt(1,'manual')
    checkChapters(s)
    s=deserialize(serialize(s))
    const old=s.achievements.businessStreak
    ;[...preserved,...mixed,awards,old.time===15,JSON.stringify(old.payments)===JSON.stringify(facts.payments),
      s.achievements.paidStreak.source]
  `)
  assert.deepEqual([...results],[true,true,0,false,false,1,0,1,true,true,'manual'])
})

test('old signed receipts can prove a personal run despite intervening losses on delegated work',()=>{
  const results=model(workshop+`
    for(let i=1;i<=3;i++) {
      receipt(1,'manual')
      s.time++
      receipt(-3,'manager')
    }
    receipt(0,'manual')
    delete s.achievements.paidStreak
    let events=0
    onAchievement=(s,e)=>{if(e.key==='chapter1'||e.key==='paidStreak') events++}
    s=deserialize(serialize(s))
    checkChapters(s)
    const copy=deserialize(serialize(s))
    ;[copy.achievements.chapter1.time,copy.achievements.paidStreak.payments.map(p=>p.paid).join(),
      positiveStreak(s),events]
  `)
  assert.deepEqual([...results],[17,'17,16,15',0,0])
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
    const before=[expected.net,positiveStreak(s),careerDone(s,'paidCash')]
    s=deserialize(serialize(s))
    book(s,-30,'Löhne','payroll')
    book(s,200,'Kredit','loan')
    settleCustomer(s,s.accounts[0])
    const miss=[positiveStreak(s),paidWindow(s),careerDone(s,'paidCash')]
    receipt(10,'hilde',100)
    checkChapters(s)
    ;[...before,...miss,paidWindow(s),s.achievements.paidCash.amount,careerDone(s,'chapter2')]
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
      return [goal,careerDone(s,'chapter2'),s.guideTarget.key!=='paidCash']
    }).flat()
  `)
  assert.deepEqual([...results],['paidCash',true,true,'paidCash',true,true])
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
      s.autoBuy=s.autoOrder=false
      s.time=12
      chooseAmbition(s,'automatic')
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
      for(let i=1;i<=6;i++) {
        s.time=i*MONTH-step
        tick(s)
        if(i===5) result.push(careerDone(s,'chapter3'))
      }
      const copy=deserialize(serialize(s))
      return [...result,copy.guideTarget.key,activeChapter(copy),copy.achievements.chapter3?.month]
    })
  `)
  assert.deepEqual([...results],[
    false,true,false,'automatic',2,undefined,
    true,false,false,'automatic',2,undefined,
    true,true,false,'automatic',3,6
  ])
})

test('one chapter can be earned ahead of the others without a fabricated award date',()=>{
  const result=model(workshop+`
    s.money=1e6
    const plants=s.network.plants
    for(const p of plants.slice(0,6)) takeShares(s,p,51,200)
    const six=careerDone(s,'chapter5')
    takeShares(s,plants[6],51,200)
    checkChapters(s)
    const c=deserialize(serialize(s))
    ;[six,controlledPlants(c),!!c.achievements.chapter5,!!c.achievements.chapter4,activeChapter(c)]
  `)
  assert.deepEqual([...result],[false,7,true,false,0])
})
