'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Synthetic signed receivables make cent amounts, cancellation and payment order independently reproducible.
const payments=`
  let s=startShift()
  const bill=(amount,mainMargin)=>({name:'Nord AG',product:0,qty:12,since:s.time,amount,mainMargin})
  const pay=(amount,margin,source='manual')=>{
    const account=bill(amount,margin)
    ensureLot(s,account,source)
    return settleCustomer(s,account)
  }
`

test('a same-day wage between receipts changes the three-payment window, independently of the individual margins',()=>{
  const results=model(`
    ${payments}
    pay(38,14)
    book(s,-52,'Andere Kosten','service')
    pay(24,7)
    const two=paidWindow(s)
    const snapshot=serialize(s)
    const payment=pay(17,5)
    const timely=paidWindow(s)
    s=deserialize(snapshot)
    book(s,200,'Kredit','loan')
    book(s,50,'Börsengang','equity')
    book(s,40,'Verkauf','disposal')
    book(s,-25,'Umsatzsteuer','tax')
    book(s,-30,'Löhne','payroll')
    const late=pay(17,5)
    const missed=paidWindow(s)
    const wins=personalWindow(s).length
    book(s,6,'Zweigwerk','sale',undefined,1)
    book(s,4,'Dividende','dividend')
    book(s,-10,'Zins','interest')
    const fourth=pay(42,0)
    ;[two,timely,payment.sequence,late.sequence,late.paid===payment.paid,missed,wins,
      paidWindow(s),personalWindow(s).length,fourth.siteIncome-fourth.beforeSiteIncome]
  `)
  assert.deepEqual([...results],[undefined,2700,4,9,true,-300,3,100,3,600])
})

test('an unknown margin still has known cash, while an automatic spot loss uses no personal slot',()=>{
  const results=model(`
    ${payments}
    pay(24,14)
    const old=pay(60)
    s=deserialize(serialize(s))
    pay(28,20)
    const streak=personalWindow(s).length
    const wins=parallelBudget(s).wins
    const cargo={customer:'Freier Markt',line:1,elapsed:8.99,price:1,spot:true,product:9,qty:24}
    ensureLot(s,cargo,'auto')
    recordLotCost(cargo,'materials',30.01)
    s.freight=[cargo]
    handlePickups(s,.02)
    const row=s.settlements.rows[0]
    ;[old.margin,old.cost,streak,wins,row.source,row.margin,row.cost,row.spot,row.line,row.shipped===row.paid,
      personalWindow(s).length,parallelBudget(s).wins,s.onTime,s.network.clients[cargo.customer]]
  `)
  assert.deepEqual([...results],[null,null,3,1,'auto',-601,3001,true,1,true,3,1,undefined,undefined])
})

test('acceptance preserves the decision source through queue changes and a crisis payment after a spot pickup',()=>{
  const results=model(`
    let s=startShift()
    s.crisis=3
    const preview=marketLot(s,0)
    const opening=s.job.lotId
    selectOrder(s,preview)
    selectOrder(s,preview,'manager')
    selectOrder(s,preview,'hilde')
    const [manual,manager,hilde]=s.orderQueue.map(l=>l.lotId)
    editOrder(s,s.orderQueue[1],'remove')
    editOrder(s,s.orderQueue[1],'up')
    const untouched=!preview.lotId&&!s.settlements.open[manager]
    s.job.due=0
    s.time=MONTH
    s.month=1
    s.job.accounted=s.time
    recordLotCost(s.job,'materials',110.12)
    dispatch(s)
    const invoice=s.accounts[0]
    const before=[s.settlements.rows.length,invoice.lotId,invoice.month,s.money]
    s=deserialize(serialize(s))
    for(let i=0;i<2;i++) {
      startJob(s,s.orderQueue.shift())
      recordLotCost(s.job,'materials',20)
      dispatch(s)
    }
    const beforeReceipt=!s.achievements?.receipt&&s.onTime===0
    for(let i=0;i<2;i++) {
      s.time=(s.month+1)*MONTH
      monthEnd(s)
    }
    const [a,b,c]=s.settlements.rows
    ;[untouched,...before,beforeReceipt,a.lotId===opening,b.lotId===manual,c.lotId===hilde,a.source,b.source,c.source,
      a.proceeds,a.penalty,a.cost,a.margin,a.shipped,a.paid,b.shipped===b.paid,s.achievements.receipt.lotId===opening,
      new Set([a.lotId,b.lotId,c.lotId,manager]).size]
  `)
  assert.deepEqual([...results],[true,0,1,3,297,true,true,true,true,'opening','manual','hilde',
    28800,7200,11312,17488,30,90,true,true,4])
})

test('distinct standing releases settle separately, while premiums and partial loads never generate a settlement',()=>{
  const result=model(`
    let s=startShift()
    const {name}=s.job
    s.delivered=24
    holidayDelivery(s)
    const premium=s.settlements.operating
    const partial=s.settlements.rows.length
    const ship=()=>{recordLotCost(s.job,'materials',10);dispatch(s)}
    ship()
    selectOrder(s,{...s.contracts[0],name})
    ship()
    const quote=standingQuote(s,name)
    acceptStanding(s,name,'sign',standingTerms(quote))
    ship()
    for(let i=0;i<quote.interval;i++) {
      s.time=(s.month+1)*MONTH
      monthEnd(s)
    }
    s=deserialize(serialize(s))
    ship()
    s.time=(s.month+1)*MONTH
    monthEnd(s)
    const rows=s.settlements.rows
    ;[premium,partial,rows.length,new Set(rows.map(r=>r.lotId)).size,rows.filter(r=>r.standing&&r.source==='standing').length,personalWindow(s).length]
  `)
  assert.deepEqual([...result],[3200,0,4,4,2,1])
})

test('a late tender settles after two four-load spot sales, including freight and the penalty exactly once',()=>{
  const results=model(`
    let s=startShift()
    s.autoOrder=s.autoBuy=false
    recordLotCost(s.job,'materials',50)
    dispatch(s)
    s.time=MONTH
    monthEnd(s)
    selectOrder(s,{name:'Lothar',product:0,tender:true,qty:12,price:5,due:s.month-1})
    const signed=s.job.lotId
    s.autoOrder=s.autoBuy=true
    recordLotCost(s.job,'materials',45.01)
    dispatch(s)
    const account=s.accounts[0]
    const spot=()=>{
      // The next spot customer cannot load before the replacement lorry docks.
      s.time+=5/secondsPerDay
      selectOrder(s,{...marketLot(s,0),qty:48,price:5})
      recordLotCost(s.job,'materials',45)
      const before=s.settlements.rows.length
      for(let i=1;i<=4;i++) {
        Object.assign(s.lift,{load:12,progress:.99999})
        s.liftSpeed=1
        ship(s,step/secondsPerDay)
        if(s.delivered!==12*i||s.settlements.rows.length!==before+Number(i===4)) throw Error('partial payment')
      }
    }
    spot()
    spot()
    const pending=[personalWindow(s).length,!!s.achievements.chapter1,s.settlements.rows.length]
    s=deserialize(serialize(s))
    s.time=2*MONTH
    monthEnd(s)
    const loss=personalWindow(s)[0]
    const count=personalWindow(s).length
    spot()
    settleCustomer(s,account)
    ;[...pending,loss.lotId===signed,loss.source,loss.proceeds,loss.penalty,loss.cost,loss.margin,count,
      personalWindow(s).length,s.settlements.rows.length,!!s.achievements.chapter1]
  `)
  assert.deepEqual([...results],[2,false,3,true,'manual',4800,1200,4801,-1,3,3,5,true])
})

test('personal receipts outlast the cash history and the first certificate keeps the actual winners',()=>{
  const results=model(`
    ${payments}
    const delegated=['hilde','manager','auto','standing','legacy']
    const wait=()=>{
      for(let i=0;i<30;i++) pay(20,i%2?10:-10,delegated[i%delegated.length])
      s=deserialize(serialize(s))
    }
    pay(10,3,'opening')
    const first=pay(19,.01)
    wait()
    const second=pay(25,2)
    wait()
    const before=[personalWindow(s).length,s.settlements.rows.length,paidWindow(s),personalWindow(s)[0].lotId===second.lotId]
    const third=pay(17,5)
    checkChapters(s)
    const winners=[third,second,first].map(r=>r.lotId).join()
    const proof=s.achievements.paidStreak
    const initial=personalWindow(s).map(r=>r.lotId).join()===winners
    pay(30,0)
    wait()
    const current=[personalWindow(s).length,personalWindow(s)[0].margin]
    for(let i=0;i<4;i++) pay(20,1)
    wait()
    const mixed=[first.lotId+2,first.lotId+1,first.lotId].join()
    ;[...before,initial,proof.payments.map(r=>r.lotId).join()===mixed,proof.net,...current,
      personalWindow(s).length,s.settlements.olderPersonal.length,JSON.stringify(proof)===JSON.stringify(s.achievements.paidStreak)]
  `)
  assert.deepEqual([...results],[2,24,6000,true,true,true,5900,3,0,3,3,true])
})

test('an automatic sale cannot erase payroll when the prior personal receipt leaves the archive',()=>{
  const results=model(`
    ${payments}
    pay(10,2)
    book(s,-100,'Löhne','payroll')
    pay(1,1,'auto')
    pay(10,2)
    pay(10,2)
    pay(10,2)
    const net=()=>paidWindow(s,personalWindow(s))
    const result=[net(),!!s.achievements.chapter1]
    for(let i=0;i<30;i++) pay(10,2,'hilde')
    s=deserialize(serialize(s))
    result.push(net(),!!s.achievements.chapter1)
    const oldest=s.settlements.olderPersonal.at(-1)
    result.push(oldest.personalBefore,oldest.before)
    pay(10,2)
    result.push(s.achievements.paidStreak.net)
    result
  `)
  assert.deepEqual([...results],[-6900,true,-6900,true,1000,-8900,3000])
})

test('legacy history without a provable opening balance cannot invent a win at reload',()=>{
  for(const archive of [false,true]) {
    const results=model(`
      ${payments}
      pay(10,2)
      book(s,-100,'Löhne','payroll')
      pay(1,1,'auto')
      pay(10,2)
      pay(10,2)
      book(s,-31,'Löhne','payroll')
      pay(10,2)
      for(let i=0;i<${archive?30:21};i++) {
        book(s,-11,'Löhne','payroll')
        pay(10,2,'hilde')
      }
      const b=s.settlements
      if(!${archive}) delete b.olderPersonal
      for(const row of b.olderPersonal||b.rows) delete row.personalBefore
      s=deserialize(serialize(s))
      const result=[!!s.achievements.chapter1,personalWindow(s).length]
      for(let i=0;i<3;i++) {
        book(s,-1,'Löhne','payroll')
        pay(1,1,'hilde')
        s=deserialize(serialize(s))
        if(s.achievements.chapter1) throw Error('A missing balance turned into a profit')
      }
      pay(10,2)
      ;[...result,!!s.achievements.chapter1]
    `)
    assert.deepEqual([...results],[false,2,true])
  }
})

test('older personal payments cannot duplicate, overtake or impersonate another receipt',()=>{
  for(const damage of [
    'past.source="manager"','past.lotId=current.lotId','past.sequence=current.sequence',
    'past.cost++','past.company="another"','b.olderPersonal.push(past)'
  ]) {
    assert.throws(()=>model(`
      ${payments}
      pay(20,1)
      for(let i=0;i<24;i++) pay(20,5,'auto')
      const b=s.settlements,past=b.olderPersonal[0],current=b.rows.at(-1)
      ${damage}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('the 25th payment cannot forget a pending pair, its baseline, or the identity of an already paid invoice',()=>{
  const results=model(`
    ${payments}
    const a=bill(19,5)
    const b={name:'Zimmerei',product:9,qty:12,line:1,lineMargin:12,since:0,month:7,amount:21}
    linkLots(s,ensureLot(s,a),ensureLot(s,b))
    s.accounts.push(b)
    settleCustomer(s,a)
    for(let i=1;i<=24;i++) pay(i,.5)
    s=deserialize(serialize(s))
    const {rows}=s.settlements
    const balance=s.money
    const stale=settleCustomer(s,{...a})
    const before=[rows.length,rows.at(-1).before,paidWindow(s),!!paidPair(s),s.money===balance,!stale]
    settleCustomer(s,s.accounts.shift())
    s=deserialize(serialize(s))
    ;[...before,paidWindow(s),s.settlements.links.length,...paidPair(s).map(r=>r.lotId),provenPair(s)]
  `)
  assert.deepEqual([...results],[24,1900,6900,false,true,true,6800,0,2,3,false])
})

test('the guide, goal menu and chapter track the same paid pair across losses, competing overlaps and reloads',()=>{
  const results=model(`
    let s=startShift(undefined,0,112350)
    s.money=1000
    s.skills.push(2)
    for(const product of [0,2]) {
      const x=product?4:8
      const press=installBuilding(s,footprint('press',x,8,0))
      const table=installBuilding(s,footprint('bench',x+1,5,0))
      if(!commission(s,press,table,product)) throw Error('Missing second line')
      s.lines.at(-1).done=1
    }
    careerFirst(s,'chapter1')
    careerFirst(s,'chapter2')

    // The pair is selectable after a different product has actually left the second table.
    careerFirst(s,'parallel',{product:2,line:2,qty:1})
    chooseAmbition(s,'paidDuo')
    const invoice=(line,margin=5)=>{
      const a={name:'Z',qty:12,since:s.time,amount:20,month:1,product:line===2?2:0,
        ...(line?{line,lineMargin:margin}:{mainMargin:margin})}
      s.accounts.push(a)
      return ensureLot(s,a)
    }
    const pay=id=>settleCustomer(s,s.accounts.find(a=>a.lotId===id))
    const check=progress=>{
      const score=progress+' / 2'
      const guide=nextGuideGoal(s)
      const readings=[guide.score,careerOptions(s).get('paidDuo')?.score,requirementValue(s,'paidDuo')]
      if(guide.key!=='paidDuo'||guide.progress!==progress||readings.some(value=>value!==score))
        throw Error(score+' expected, got '+readings)
    }

    // Earlier profitable jobs on the same lines are unrelated. Neither can start a paid pair.
    pay(invoice(1))
    pay(invoice(2))
    const main=invoice(0),side=invoice(1),loss=invoice(2,-1)
    linkLots(s,main,loss)
    linkLots(s,side,loss)
    check(0)
    pay(side)
    check(1)
    pay(main)
    s=deserialize(serialize(s))
    check(1)
    pay(loss)
    check(0)

    // One bad partner leaves the other overlap alive. Both winning receipts belong to side lines.
    const a=invoice(1),b=invoice(2),c=invoice(0,-2)
    linkLots(s,a,b)
    linkLots(s,b,c)
    pay(b)
    pay(c)
    s=deserialize(serialize(s))
    check(1)
    pay(a)
    s=deserialize(serialize(s))
    ;[paidDuoProgress(s),...s.achievements.paidDuo.payments.map(p=>p.line),
      requirementValue(s,'paidDuo'),careerOptions(s).has('paidDuo'),nextGuideGoal(s).key!=='paidDuo']
  `,['guide','guide-stages','series-goal','career-ui','exchange-ui'])
  assert.deepEqual([...results],[2,2,1,'✓ Nov 1950',false,true])
})

// Use both real packers, the side gate and the main dispatch. Fail on the founding lot and keep measuring.
test('a loss on the first overlapping pair does not hide a later profitable one, including reload at the gate',()=>{
  const result=model(`
    let s=startShift()
    s.money=8000
    s.autoOrder=s.talks=false
    s.skills.push(9)
    s.stock[9]=200
    storeSupply(s,'saw',200)
    hireLineCrew(s)
    addBuilding(s,footprint('finish-wood',8,8,0))
    addBuilding(s,footprint('bench',9,7,0))
    commission(s,s.objects[0])
    s.job.qty=24
    s.job.price=1
    s.stock[0]=200
    selectOrder(s,{...marketLot(s,0),qty:48,price:12})
    const follow=s.orderQueue[0].lotId
    let gate=false,waiting=false
    for(let i=0;i<16500&&!paidPair(s);i++) {
      if(!s.lines[0].remaining&&!s.orderQueue.some(o=>o.routeLine===1)&&!s.freight?.length)
        selectOrder(s,{...automaticOrder(s,9),qty:24,price:12,routeLine:1})
      tick(s)
      if(s.freight?.length&&!gate) {
        gate=s.freight[0].lotId
        s=deserialize(serialize(s))
      }
      if(s.settlements.rows.length===2&&!waiting) {
        if(paidPair(s)||!s.settlements.rows.some(r=>r.margin<0)) throw Error('A loss earned the pair')
        waiting=true
        s=deserialize(serialize(s))
      }
    }
    const first=s.achievements.duo.packs.map(p=>p.lotId)
    const proof=paidPair(s),live=provenPair(s)
    retireLine(s,1)
    const again=deserialize(serialize(s))
    ;[first.includes(gate),waiting,proof.some(p=>p.lotId===follow),proof.every(p=>!first.includes(p.lotId)&&p.margin>0),
      live,provenPair(again),JSON.stringify(proof)===JSON.stringify(paidPair(again))]
  `)
  assert.deepEqual([...result],[true,true,true,true,true,false,true])
})

test('an older company keeps known margins, open invoices, automation and dated memories without inventing a streak',()=>{
  const result=model(`
    let s=startShift()
    s.time=10
    s.mainMargins=[12,10]
    s.autoBuy=false
    s.accounts.push({name:'Alt AG',amount:42,month:1,product:0,qty:12,mainMargin:20})
    s.presses[0].made=10
    careerFirst(s,'relief')
    const legacy=JSON.parse(serialize(s))
    legacy.version=5
    delete legacy.state.settlements
    delete legacy.state.job.lotId
    delete legacy.state.job.source
    s=deserialize(JSON.stringify(legacy))
    const loaded=[s.autoBuy,s.mainMargins.length,s.achievements.relief.time,s.settlements.since,personalWindow(s).length,paidWindow(s)]
    recordLotCost(s.job,'materials',40)
    dispatch(s)
    s.time=MONTH
    monthEnd(s)
    s=deserialize(serialize(s))
    const [partial,known]=s.settlements.rows
    ;[...loaded,partial.margin,partial.source,known.margin,known.shipped,known.penalty,personalWindow(s).length,paidWindow(s)]
  `)
  assert.deepEqual([...result],[false,2,10,10,0,undefined,null,'legacy',2000,null,null,0,undefined])
})

test('reject ambiguous serials, broken cent chains, false pair references and altered margins',()=>{
  for(const damage of [
    'b.rows[0].personalBefore++','b.rows[0].margin++','b.rows[0].before++','b.rows[0].sequence=1','b.rows[0].lotId=b.rows[1].lotId',
    'b.links.push({ids:[1,900]})','b.current.push([b.rows[0],b.rows[1]])','s.job.source="magic"'
  ]) {
    assert.throws(()=>model(`
      ${payments}
      pay(20,10)
      pay(30,10)
      const b=s.settlements
      ${damage}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('identical names, dates, terms and prices never substitute for the first invoice or another company',()=>{
  const results=model(`
    function found(slot) {
      const company=startShift()
      company.settlements.company=slot
      const {name,price,qty,due,product}=company.job
      dispatch(company)
      selectOrder(company,{name,price,qty,due,product,tender:true})
      dispatch(company)
      return company
    }
    const a=found('a'),b=found('b')
    const before=serialize(b)
    settleCustomer(b,a.accounts[0])
    const separate=before===serialize(b)
    const [opening,other]=a.accounts
    settleCustomer(a,other)
    const unmatched=!a.achievements.receipt&&a.accounts.length===1
    let restored=deserialize(serialize(a))
    settleCustomer(restored,restored.accounts[0])
    restored=deserialize(serialize(restored))
    const after=serialize(restored)
    settleCustomer(restored,opening)
    ;[separate,unmatched,other.lotId!==opening.lotId,restored.achievements.receipt.lotId===opening.lotId,
      after===serialize(restored),restored.accounts.length,restored.settlements.rows.map(r=>r.company).join()]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,0,'a,a'])
})

test('retiring a line cancels work in progress, while completed freight still gets paid and proves the historical pair',()=>{
  const outcomes=model(`
    [true,false].map(active=>{
      const s=startShift()
      const line={id:1,remaining:active?12:0,product:9,customer:'Nord AG',qty:12,rate:6}
      s.lines.push(line)
      const cargo={customer:line.customer,product:9,qty:12,line:1,elapsed:8.99,price:6,due:3}
      if(!active) s.freight=[cargo]
      const lot=active?line:cargo
      recordLotCost(lot,'materials',40)
      const id=ensureLot(s,lot,'auto')
      linkLots(s,s.job.lotId,id)
      recordLotCost(s.job,'materials',220)
      dispatch(s)
      retireLine(s,1)
      if(active) return !s.settlements.links.length&&!s.settlements.open[id]
      handlePickups(s,.02)
      const next=deserialize(serialize(s))
      next.time=MONTH
      monthEnd(next)
      return !!paidPair(next)&&!provenPair(next)&&next.settlements.rows.length===2&&!next.settlements.open[id]
    })
  `)
  assert.deepEqual([...outcomes],[true,true])
})

test('internal kits, managed site remittances and forecasts cannot manufacture another customer order',()=>{
  const result=model(`
    const s=startShift()
    dispatch(s)
    s.skills.push(20)
    companyOrder(s,20)
    const internal=s.job.internal&&!s.job.lotId
    dispatch(s)
    book(s,140,'Werkserlös','sale',undefined,1)
    const snapshot=serialize(s)
    orderCost(s,s.contracts[0])
    forecastCash(s)
    ;[internal,s.settlements.rows.length,s.accounts.length,s.settlements.siteIncome,serialize(s)===snapshot]
  `)
  assert.deepEqual([...result],[true,0,1,14000,true])
})
