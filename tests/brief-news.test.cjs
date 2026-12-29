const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

// Exercise the actual dispatchers. The reader sees the brief exactly once, in the next regular issue.
const helpers=`
  const published=(s,key)=>s.news.flatMap(n=>n.briefs||[]).filter(e=>e.kind===key)
  const report=(s,key)=>s.localPress?.pending.find(e=>e.kind===key)||published(s,key)[0]
  const run=(s,seconds)=>{for(let i=0;i<60*seconds;i++) tick(s,step/secondsPerDay,true)}
`
function check(title,script,expected) {
  test(title,()=>assert.deepEqual([...model(helpers+script)],expected))
}

check('expiry, first competing batch and useful public plans each need separate evidence',`
  const s=startShift()
  s.money=10000
  s.nextIncident=1000
  learn(s,productTech(9))
  monthEnd(s)
  monthEnd(s)
  changeLawyers(s,1)
  filePatent(s,'p9')
  const before=!!report(s,'expiry')
  for(let i=0;i<patentReview;i++) monthEnd(s)
  const p=plantAt(s,4)
  const active=excludesRivals(s,9)
  for(let i=0;i<patentTerm;i++) monthEnd(s)
  const expiry=report(s,'expiry')
  const standard=report(s,'standard')
  settleInvestment(s,p,0)
  const quiet=!report(s,'competition')
  runNeighbour(s,p,siteFor(p),MONTH)
  operatePlant(s,p)
  settleInvestment(s,p,p.output)
  const sale=report(s,'competition')
  ;[before,active,expiry.key,expiry.month-expiry.granted,quiet,sale.name===siteFor(p).name,sale.qty>0,
    standard.tech,standard.part,standard.amount,standard.month===releaseMonth(1955)]
`,[false,true,'p9',120,true,true,true,1,'Verbesserter Antrieb',24,true])

check('interest is repriced on the same outstanding principal and a material fallback is an affordable quote',`
  const s=startShift()
  borrow(s,100,false)
  const old=interestFor(100,s.loans[0].rate)
  s.baseRate+=3
  const bill=bankBill(s,3)
  chargeCredit(s,bill)
  const rate=report(s,'interest')
  s.purchase=null
  s.stock[0]=s.feeder.qty=15
  updateSpeed(s)
  disaster(s,'Lieferengpass')
  const choice=report(s,'shortage')
  const row=materialQuotes(s,0).rows[choice.vendor]
  const a=startShift()
  a.money=0
  a.purchase=null
  disaster(a,'Lieferengpass')
  const b=startShift()
  b.job=null
  disaster(b,'Lieferengpass')
  ;[rate.before===old,rate.after===bill.interest,choice.limit,choice.qty,choice.amount===row.cost,
    row.usable,choice.vendor!==s.vendor,report(a,'shortage').vendor,!!report(b,'shortage')]
`,[true,true,18,18,true,true,true,undefined,false])

check('outside control, a documented board recovery and a change of car have distinct dates',`
  let s=startShift()
  tradeEquity(s,50)
  const quiet=!report(s,'majority')
  s.month++
  tradeEquity(s,1)
  s.month=3
  boardMonth(s,{profit:-1})
  s=deserialize(serialize(s))
  s.month=6
  boardMonth(s,{profit:1})
  const early=!!report(s,'trust')
  s.month=9
  boardMonth(s,{profit:1})
  s.money+=4000
  publish(s)
  const recovered=report(s,'trust'),car=report(s,'car')
  ;[quiet,report(s,'majority').after,early,recovered.before,recovered.after,car.before,car.after,
    !!report(s,'capital')]
`,[true,51,false,45,75,0,1,false])

check('paid lots, repeat business, overlapping lines, earned capital and a continuous reserve use album proofs',`
  const s=startShift()
  const lot=(product,line,amount=10)=>{
    const a={name:'Z',product,line,qty:1,spot:true,amount,month:0,mainMargin:1,lineMargin:1}
    ensureLot(s,a,'manual')
    return a
  }
  const a=lot(0,0),b=lot(1,1)
  linkLots(s,a.lotId,b.lotId)
  settleCustomer(s,a)
  const partial=!report(s,'paidDuo')
  settleCustomer(s,b)
  const two=!report(s,'paidStreak')
  settleCustomer(s,lot(0,0))
  const j={name:'Z',price:5,product:0,qty:12}
  customerResult(s,j,false)
  const first=!report(s,'regular')
  customerResult(s,j,false)
  book(s,1000,'Z','sale')
  updateWealthGoals(s)
  s.time=89
  checkReserve(s)
  const short=!report(s,'reserve')
  s.time++
  checkReserve(s)
  ;[partial,report(s,'paidDuo').lots.length,two,report(s,'paidStreak').amount,first,report(s,'regular').customer,
    report(s,'capital').amount>=1000,short,report(s,'reserve').since]
`,[true,2,true,30,true,'Z',true,true,0])

check('water recovers across the fish-kill threshold, freight needs unloading or completed handover',`
  const s=startShift()
  s.water.pollution=51
  waterMonth(s)
  const early=!report(s,'water')
  waterMonth(s)
  s.money=5000
  s.network.upgrades.push(railTech)
  buildRail(s,0)
  orderRail(s)
  advanceRail(s,railRun)
  const booked=!report(s,'rail')
  advanceRail(s,railCycle)
  s.product=s.job.product=14
  s.job.qty=s.delivered=1
  s.water.dock=true
  s.outbound={delivery:'launch',product:14,remaining:2}
  ship(s,.5)
  const waiting=!report(s,'launch')
  ship(s,.5)
  ;[early,report(s,'water').after,booked,report(s,'rail').qty,waiting,report(s,'launch').product]
`,[true,39,true,24,true,14])

check('pre-archive handovers and missing production history cannot turn a later cargo into a first',`
  const trips=['rail','launch','unknown'].map(mode=>{
    const s=startShift()
    s.money=5000
    s.network.upgrades.push(railTech)
    buildRail(s,0)
    s.water.dock=true
    const delivery=mode==='rail'?'rail':'launch',product=delivery==='launch'?14:35
    s.product=s.job.product=product
    s.job.qty=s.delivered=1
    s.outbound={delivery,product,remaining:2}
    if(mode==='rail') s.rail.received=railLoad
    else {
      s.deliveries=2
      if(mode==='unknown') delete s.editions
      else s.editions.made[product]=2
    }
    delete s.localPress
    publish(s)
    ship(s,1)
    return !report(s,delivery)&&s.lastBill.delivery===delivery
  })
  trips
`,[true,true,true])

check('a restart needs work, reinspection needs repairs and a land award needs opposing bids',`
  const s=startShift()
  startFire(s)
  s.incident=null
  const stopped=!report(s,'restart')
  packedForRecord(s,0)
  audit(s,'Gewerbeaufsicht')
  const open=!report(s,'recheck')
  s.objects.push(...[4,5,6].map(x=>footprint('fence',x,9,0)))
  s.month=s.checks[0].due
  factoryMonth(s,null)
  s.money=5000
  bidForLand(s,105)
  const direct=!report(s,'auction')
  bidForLand(s,100)
  s.time=3
  advanceAuction(s)
  advanceAuction(s,true)
  const sale=report(s,'auction')
  ;[stopped,report(s,'restart').product,open,report(s,'recheck').qty,direct,
    sale.amount===s.network.land[100].price,sale.site===s.network.land[100].owner]
`,[true,0,true,3,true,true,true])

check('names, completed training and long service survive departure and a rename',`
  let s=startShift({companyName:"O'Neil & Co.",directorName:'Erika'})
  startDrill(s,'firstAid',0)
  const before=!report(s,'course')
  s.time=s.drill.until
  finishDrill(s)
  s=deserialize(serialize(s))
  const staff=s.workers[0].name
  s.identity.companyName='Zwei'
  s.month=300
  labourMonth(s)
  publish(s)
  s.workers[0].name='Three'
  ;[before,report(s,'course').companyName,report(s,'course').name===staff,report(s,'service').name===staff]
`,[true,"O'Neil & Co.",true,true])

check('a downturn needs a delayed customer, a market needs fresh demand and a failure needs an actual supplier',`
  const s=startShift()
  disaster(s,'Lieferantenpleite')
  disaster(s,'Wirtschaftskrise')
  const quiet=!report(s,'slump')
  const j={...s.job}
  invoiceCustomer(s,j)
  s.skills.push(1)
  s.demand=.8
  publish(s)
  const low=!report(s,'market')
  s.demand=1.1
  publish(s)
  ;[quiet,report(s,'slump').customer===j.name,report(s,'slump').due,report(s,'closed').vendor,low,
    report(s,'market').customer===s.contracts[1].name,report(s,'market').product]
`,[true,true,2,0,true,true,1])

check('only a real tax finding or exposed bribe reaches the press, once across reload and later issues',`
  let s=startShift()
  audit(s,'Finanzamt')
  const clean=!report(s,'tax')
  s.taxes=[{hidden:12}]
  audit(s,'Finanzamt')
  s.taxes=[]
  s.money=5000
  s.seed=1
  meetMayor(s,'bribe')
  s=deserialize(serialize(s))
  monthEnd(s)
  s=deserialize(serialize(s))
  monthEnd(s)
  ;[clean,report(s,'tax').amount,report(s,'bribe').amount,published(s,'tax').length,published(s,'bribe').length]
`,[true,24,300,1,1])

check('the door shortens a loaded trip and staggered breaks beat the unchanged workshop after reload',`
  let d=startShift(undefined,0,112350),s=startShift(undefined,0,112350)
  arrangeWorkshop(d,2)
  arrangeWorkshop(s,0)
  run(d,22)
  run(s,22)
  buildDoor(d,6)
  sharedBreaks(s,false)
  const early=!report(s,'stagger')&&!report(d,'door')
  run(d,45)
  run(s,10)
  s=deserialize(serialize(s))
  run(s,95)
  const shorter=report(d,'door')
  const stagger=report(s,'stagger')
  ;[early,shorter.before,shorter.after,stagger.before>stagger.after,report(s,'premium').amount,
    published(s,'premium').length,!report(s,'door')]
`,[true,5,3,true,32,1,true])

check('changing the buffer is an ordinary control, never a new certificate or press release',`
  const s=automatedShift(undefined,1,112350)
  arrangeWorkshop(s,0)
  s.productionMode='rope'
  s.paceStation='cart'
  s.reserveSize='small'
  run(s,120)
  changeControl(s,null,'buffer','normal')
  const early=!report(s,'buffer')
  run(s,60)
  const result=controlComparison(s)
  ;[early,!report(s,'buffer'),!s.achievements.buffer,result.before.tableWait>result.after.tableWait]
`,[true,true,true,true])

test('all thirty briefs use the same named facts in seven offline languages',()=>{
  const sizes=model(String.raw`
    const kinds=Object.keys(townBeats)
    const result=[]
    const slots=copy=>[...copy.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',')
    for(const key of [...kinds,'heading','fallback']) {
      const row=townCopy[key]
      const copies=new Set()
      for(const lang of Object.keys(languageNames)) {
        setLanguage(lang)
        if(slots(tr(row))!==slots(row)) throw Error('Missing fact '+key+' '+lang)
        copies.add(tr(row))
      }
      result.push(copies.size)
    }
    const e={kind:'auction',companyName:"O'Neil & Co.",lot:100,amount:210}
    ;[kinds.length,Math.min(...result),briefText(e).includes(e.companyName)]
  `,['i18n','lang-brief-news'])
  assert.deepEqual([...sizes],[30,7,true])
})

test('old records do not generate a backlog, previews never publish and corrupted references fail closed',()=>{
  const flags=model(`
    let s=startShift()
    s.achievements={capital:{month:0,time:0,companyName:'Original',product:0,key:'capital',customer:'',amount:1500}}
    delete s.localPress
    s=deserialize(serialize(s))
    publish(s)
    fileBrief({...s,trial:true},'course',{})
    fileBrief({...s,design:true},'bribe',{})
    const silent=s.news.every(n=>!n.briefs)&&!s.localPress.seen.length
    const rejects=[]
    for(const item of [{kind:'unknown'},{kind:'car',before:0,after:9},{kind:'market',product:62},
      {kind:'expiry',key:'p999'},{kind:'course',level:1e9}]) {
      const copy=structuredClone(s)
      fileBrief(copy,item.kind,item)
      try {deserialize(serialize(copy));rejects.push(false)} catch {rejects.push(true)}
    }
    ;[silent,...rejects]
  `)
  assert.ok(flags.every(Boolean),JSON.stringify(flags))
})
