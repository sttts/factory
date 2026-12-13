const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const check=(src,expected)=>assert.deepEqual([...model(src)],expected)

test('only repeat shipments and a closed operating profit qualify, including after a rename',()=>{
  check(`
    let s=startShift({companyName:"O'Brien & Co.",directorName:'Lou Stern'})
    const job=s.job
    book(s,400,'Kredit','loan')
    book(s,300,'Ausgabe','capital')
    s.month=1;s.time=MONTH
    closePlantMonth(s)
    const capital=!!s.achievements?.profit
    customerResult(s,{...job,spot:true},false)
    customerResult(s,job,false)
    const regular=!!s.achievements?.regular
    s=deserialize(serialize(s))
    customerResult(s,job,true)
    book(s,270,'Rechnung','sale')
    book(s,-150,'Werkstoff','expense')
    const open=!!s.achievements?.profit
    s.month++;s.time+=MONTH
    closePlantMonth(s)
    s.identity.companyName='Neu AG'
    const a=deserialize(serialize(s)).achievements
    ;[capital,regular,open,a.profit.month,a.profit.amount,a.profit.income,a.profit.expenses,
      a.regular.customer===job.name,a.regular.qty,a.regular.companyName]
  `,[false,false,false,1,120,270,150,true,2,"O'Brien & Co."])
})

// Use the same physical layout for both the handover and the long career.
const installLine=`
  s.money=1000
  buildDoor(s,6)
  grantTechnology(s,9)
  const item=remedySite(s,'conveyor','pack',[9,7]).cells[0]
  const built=addBuilding(s,item)
  setHouseMark(s,0)
`

test('the installed belt earns the first automated load and a real shipment launches the labelled model',()=>{
  check(`
    let s=startShift({companyName:'Erste AG',directorName:'Petra Zinn'})
    ${installLine}
    const ready=!!packingMachine(s)
    for(let i=0;i<60*90&&(s.job?.autoPacks||0)<11;i++) tick(s)
    const partial=!s.achievements.automatic&&s.job.autoPacks===11
    s=deserialize(serialize(s))
    for(let i=0;i<60*30&&!s.achievements.automatic;i++) tick(s)
    const early=!!s.achievements.brand
    s.identity.companyName='Zweite AG'
    for(let i=0;i<60*360&&!s.deliveries;i++) tick(s)
    const a=deserialize(serialize(s)).achievements
    ;[built,ready,partial,early,a.automatic.machine,a.automatic.qty,a.automatic.name===a.product.name,
      a.brand.qty,a.brand.modelKey,a.brand.companyName,a.brand.amount,a.invoice.companyName]
  `,[true,false,true,false,'Förderband',12,true,120,'tomato','Erste AG',360,'Zweite AG'])
})

test('empty markets and ties earn no title, competitors and the first lead survive a takeover and a downturn',()=>{
  check(`
    let s=startShift()
    s.money=10000
    const site=siteFor(plantAt(s,4))
    const id=site.product
    s.volumes=[{month:0,main:{},branches:{},local:{[id]:5},outside:{},sources:{[id]:{4:5}}}]
    const empty=marketRace(s,0)
    recordSales(s,id,5)
    const tie=!s.achievements?.lead
    tradeShares(s,plantAt(s,4),51)
    recordSales(s,id,1,4)
    s=deserialize(serialize(s))
    for(let i=1;i<=12;i++) {s.month=i;s.time=i*MONTH;updateVolumes(s)}
    const now=marketRace(s,id)
    recordSales(s,id,10000)
    const lead=s.achievements.lead
    ;[empty.lead,empty.percent,tie,lead.rival===site.name,lead.gap,lead.site,
      lead.from,lead.through,lead.qty,now.lead,now.qty,now.from,now.through]
  `,[false,null,true,true,1,4,0,0,6,false,0,1,12])
})

test('a direct majority earns no minority, operating directors keep their first real action and pay wages',()=>{
  check(`
    let s=startShift()
    s.money=100000
    tradeShares(s,plantAt(s,1),51)
    const direct=!s.achievements.stake
    const p=plantAt(s,1)
    setPlantDirector(s,p,true)
    tradeShares(s,plantAt(s,2),1)
    const action=!!p.firstDecision
    const cost=directorSalary(p)
    s.month=1;s.time=MONTH
    advanceNetwork(s,step)
    const profit=p.profit
    const salary=s.ledger.filter(l=>l.reason.includes('Werksleitung')).map(l=>l.amount)
    setPlantDirector(s,p,false)
    s=deserialize(serialize(s))
    for(let i=2;i<=magnateGoal;i++) tradeShares(s,plantAt(s,i),51-holding(plantAt(s,i)))
    const a=s.achievements
    ;[direct,a.control.shares,a.stake.shares,action,a.director.site,salary.length,salary[0]===-cost,
      Number.isFinite(profit),!!plantAt(s,1).firstDecision?.qty,!plantAt(s,1).director,
      a.magnate.qty===magnateGoal,!s.lost]
  `,[true,51,1,false,1,1,true,true,true,true,true,true])
})

test('one company keeps its original witnesses and receipts across retirement, recovery and majority control',()=>{
  check(`
    let s=startShift({companyName:'Nordblech',directorName:'Alma Berg'})
    const month=m=>{s.month=m;s.time=m*MONTH;patentMonth(s);updateVolumes(s)}
    const capital=n=>{s.money+=n-wealth(s);checkLandmarks(s)}
    const reload=()=>{s=deserialize(serialize(s))}

    // Let the founding team ship a marked order with an actual belt.
    ${installLine}
    for(let i=0;i<60*450&&!s.deliveries;i++) tick(s,step/secondsPerDay)
    const first=s.achievements
    month(12)
    capital(2700)
    const original=s.wealthGoals.first.car1
    const car=directorCar(wealth(s)).name
    month(24)
    capital(2300)
    const poorer=directorCar(wealth(s)).name!==car
    reload()
    month(36)
    capital(2700)
    const recovered=directorCar(wealth(s)).name===car&&s.wealthGoals.first.car1===original

    // Restore the old photograph with the later trading name and a new payroll.
    month(240)
    rememberWorkshop(s)
    const witness=s.achievements.anniversary
    const attended=s.workers.some(w=>w.serial===witness.serial&&w.name===witness.name)
    s.identity.companyName='Berg Werke'
    setHouseMark(s,0)
    s.replacement=true
    month(540)
    labourMonth(s)
    reload()
    const retired=s.workers.every(w=>w.serial!==witness.serial)

    // Ship enough to lead, then let that volume expire before acquiring the district.
    recordSales(s,0,10000)
    const leader=marketRace(s,0).lead
    for(let m=541;m<=552;m++) month(m)
    const slipped=!marketRace(s,0).lead
    capital(100000)
    for(let id=1;id<=magnateGoal;id++) tradeShares(s,plantAt(s,id),51)
    setPlantDirector(s,plantAt(s,1),true)
    month(553)
    advanceNetwork(s,step)
    reload()
    const a=s.achievements
    ;[first.automatic.qty,poorer,recovered,attended,retired,witness.memory,
      a.anniversary.name===witness.name,a.brand.companyName,s.houseMark.companyName,leader,slipped,
      a.lead.month<=540,a.control.companyName,a.magnate.qty===magnateGoal,!!plantAt(s,1).firstDecision,!s.lost]
  `,[12,true,true,true,true,'door',true,'Nordblech','Berg Werke',true,true,true,'Berg Werke',true,true,true])
})

test('legacy evidence blocks a repeat ceremony without assigning fictitious dates',()=>{
  check(`
    const old=startShift()
    old.money=20000
    tradeShares(old,plantAt(old,3),51)
    setPlantDirector(old,plantAt(old,3),true)
    old.network.clients.X={orders:4,late:1}
    delete old.achievements
    const s=deserialize(serialize(old))
    tradeShares(s,plantAt(s,2),51)
    setPlantDirector(s,plantAt(s,2),true)
    ;[careerDone(s,'control'),careerDone(s,'director'),careerDone(s,'regular'),
      !!s.achievements?.control,!!s.achievements?.director,serialize(deserialize(serialize(s)))===serialize(s)]
  `,[true,true,true,false,false,true])
})
