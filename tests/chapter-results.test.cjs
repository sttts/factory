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
    careerFirst(s,'profit',{amount:10})
    receipt(1); receipt(1)
    const pending={name:'Berta',product:1,month:1,amount:22,mainMargin:4,qty:1,since:s.time}
    ensureLot(s,pending,'manual')
    s.accounts.push(pending)
    chooseAmbition(s,'automatic')
    const before=[!!s.careerChoice,positiveStreak(s),!!s.achievements.chapter1]
    s=deserialize(serialize(s))
    s.time=MONTH-.001
    tick(s,step/secondsPerDay,true)
    const won=s.achievements.chapter1
    receipt(-3)
    const copy=deserialize(serialize(s))
    ;[...before,copy.careerChoice.lotId===pending.lotId,copy.guideTarget.key,
      copy.achievements.paidStreak.payments.length,copy.achievements.chapter1.time===won.time,positiveStreak(copy)]
  `)
  assert.deepEqual([...results],[false,2,false,true,'automatic',3,true,0])
})

test('late payroll changes the payment window without changing positive margins, debt cannot rescue it',()=>{
  const result=model(workshop+`
    receipt(14,'manual',38)
    receipt(8,'manual',24)
    book(s,-52,'Löhne','payroll')
    const account={name:'Test',month:0,product:1,amount:17,mainMargin:5,qty:1,since:s.time}
    ensureLot(s,account,'hilde')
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
