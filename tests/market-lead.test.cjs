const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const check=(src,expected)=>assert.deepEqual([...model(src)],expected)

const chairRace=`
  let s=startShift()
  const id=siteFor(plantAt(s,5)).product
  const report=(month,qty,other)=>({month,main:{[id]:qty},branches:{},local:{[id]:other},
    outside:{},sources:{[id]:{5:other}}})
  s.month=2
  s.time=MONTH*2
  s.volumes=[report(2,46,50),report(1,48,45),report(0,44,40)]
`

const yearBooks=chairRace+`
  s.month=11
  s.time=11*MONTH
  for(const m of s.volumes) m.month+=9
  for(let i=8;i>=0;i--) s.volumes.push(report(i,12,12))
`

test('only twelve closes win, preserving the actual rival and the entire record after a takeover',()=>{
  check(yearBooks+`
    s.money=100000
    tradeShares(s,plantAt(s,5),51)
    const gap=marketLeadMonth(s,id,11).gap
    const product=marketLeadProduct(s)
    recordSales(s,id,6,5)
    checkMarketLead(s)
    const before=marketLeadScore(s,id)
    s=deserialize(serialize(s))
    s.time=12*MONTH
    s.month=12
    updateVolumes(s)
    checkMarketLead(s)
    const proof=s.achievements.marketLead
    for(let i=13;i<=26;i++) {s.month=i;s.time=i*MONTH;updateVolumes(s);checkMarketLead(s)}
    s=deserialize(serialize(s))
    restoreMarketLead(s,()=>{throw Error('valid lead')})
    ;[gap,product===id,before,proof.month,proof.qty,proof.units,proof.rival===siteFor(plantAt(s,5)).name,
      proof.races.map(r=>r.gap).join(),marketLeadScore(s,id),s.achievements.marketLead.month]
  `,[-4,true,'11 / 12',11,252,243,true,'0,0,0,0,0,0,0,0,0,4,3,2','✓ Platz 1',11])
})

test('empty months count. Missing or incomplete closes, ties and a different pinned product do not qualify',()=>{
  check(yearBooks+`
    const results=[]
    s.month=12
    s.time=12*MONTH
    const books=s.volumes
    s.guideTarget={key:'marketLead',product:id}
    for(const entry of [report(10,41,45),report(10,0,1),null,{...report(10,48,45),incomplete:true},
      {...report(10,0,1),main:{0:200}}]) {
      s.volumes=[books[0],entry,...books.slice(2)].filter(Boolean)
      checkMarketLead(s)
      results.push(marketYear(s).length,!!s.achievements?.marketLead)
    }
    s.volumes=[report(11,0,0),...books.slice(1)]
    s.guideTarget={key:'marketLead',product:0}
    checkMarketLead(s)
    results.push(!!s.achievements?.marketLead,marketLeadProduct(s))
    s.guideTarget.product=id
    checkMarketLead(s)
    results.push(s.achievements.marketLead.qty)
    results
  `,[12,false,12,false,1,false,1,false,12,false,false,0,200])
})

test('compare one annual competitor, not the sum of twelve monthly winners',()=>{
  check(yearBooks+`
    s.month=12
    s.time=12*MONTH
    for(const m of s.volumes) {
      m.main[id]=20
      m.local[id]=32
      m.sources[id]={[m.month%2?4:5]:32}
    }
    const a=marketComparison(s,id,marketYear(s))
    for(const m of s.volumes) m.owners={4:5}
    const b=marketComparison(s,id,marketYear(s))
    ;[a.qty,a.units,a.gap,b.units,b.site,b.rank]
  `,[240,192,48,384,5,2])
})

test('a legacy three-close certificate remains valid, a forged annual total fails',()=>{
  check(yearBooks+`
    s.month=12
    s.time=12*MONTH
    const a=marketComparison(s,id,marketYear(s))
    const legacy={...a,month:2,through:2,from:0,races:[0,1,2].map(month=>({month,qty:30,units:20,gap:10,site:5,rival:a.rival}))}
    noteAchievement(s,'marketLead',legacy)
    s=deserialize(serialize(s))
    ;[s.achievements.marketLead.races.length,validMarketWin({...a,from:0,through:11,qty:a.qty+1})]
  `,[3,false])
})

test('commercial groups and sales estimates are frozen, never the sum of unrelated rivals',()=>{
  check(chairRace+`
    const m=s.volumes[0]
    m.sources[id]={4:20,5:30}
    m.outside[id]=60
    const read=()=>marketLeadMonth(s,id,2).units
    const separate=read()
    m.owners={4:5}
    const group=read()
    s=deserialize(serialize(s))
    s.money=100000
    tradeShares(s,plantAt(s,5),51)
    const frozen=read()
    s.volumes[0].outside[id]=109
    const outside=read()
    delete s.volumes[0].sources
    s.volumes[0].outside={}
    ;[separate,group,frozen,outside,read()]
  `,[30,50,50,63,50])
})

test('real first drop, full truck and closing invoice credit only their own slice, including after reload',()=>{
  check(`
    let s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    buildDoor(s,6)
    s.money=10000
    s.autoOrder=false
    let sent
    const counts=[]
    for(let n=0;n<36000&&!s.lost&&!s.lastBill;n++) {
      tick(s,step/secondsPerDay,true)
      if(s.job?.volumeSent===sent) continue
      sent=s.job?.volumeSent
      s=deserialize(serialize(s))
      counts.push(marketShare(s,0).own)
    }
    const compare=books=>marketHistory(books,marketComparison(s,0,books)).own[0]
    const books=[...s.volumes].reverse()
    const first=compare(books.slice(0,4))
    const last=compare(books.slice(2))
    ;[...counts,first.qty,last.qty,last.total,compare(books).qty,s.lastBill.qty,s.deliveries]
  `,[24,72,120,72,96,120,120,120,1])
})

test('service spans join across closing and reload, idle orders do not masquerade as an equipment fault',()=>{
  check(`
    let s=startShift()
    s.time=MONTH
    recordMarketStop(s,0,'maintenance',3)
    recordMarketStop(s,0,'maintenance',3)
    s.month++
    updateVolumes(s)
    s.time+=2
    recordMarketStop(s,0,'maintenance',2)
    s=deserialize(serialize(s))
    s.time+=1
    s.job=null
    observeMarketStops(s,1)
    const books=[...s.volumes].reverse()
    const result=marketHistory(books,marketComparison(s,0,books))
    const [repair,idle]=result.events
    let bad=false
    s.volumes[0].stops[0].maintenance.push([3,MONTH+1])
    try {deserialize(serialize(s))} catch {bad=true}
    ;[result.events.length,repair.kind,repair.to-repair.from,idle.kind,bad]
  `,[2,'maintenance',5,'order',true])
})

test('a rival pause requires a documented closure or incident, not merely a zero-sales statement',()=>{
  check(`
    const s=startShift(null,0,112350),p=plantAt(s,5),id=siteFor(p).product
    const first={month:0,main:{},branches:{},local:{[id]:80},outside:{},sources:{[id]:{5:80}}}
    p.open=false
    p.output=0
    s.month++
    const m=updateVolumes(s)
    m.outside={}
    const books=[first,m],race=marketComparison(s,id,books)
    const read=()=>marketHistory(books,race).events
    const stop=read()[0]
    delete m.paused
    ;[race.site,stop.kind,stop.to-stop.from,stop.at,read().length]
  `,[5,'rival',30,80,0])
})

test('six majorities, two half shares and a branch do not suffice. The title survives a change of stakes',()=>{
  check(`
    let s=startShift()
    s.money=100000
    for(let id=1;id<=8;id++) tradeShares(s,plantAt(s,id),id<=6?51:50)
    s.network.branches=[{id:100,owned:true,shares:100,product:0}]
    checkMagnate(s)
    const before=magnateScore(s)
    delete s.network.branches
    chooseAmbition(s,'reserve')
    const p=plantAt(s,7)
    tradeShares(s,p,-10)
    p.ask=8000
    plantAt(s,8).ask=100000
    const cash=s.money,q=majorityQuote(s)
    tradeShares(s,p,11)
    tradeShares(s,p,5)
    s=deserialize(serialize(s))
    const result=s.achievements.magnate
    const original=result.holdings.at(-1)
    restoreMarketLead(s,()=>{throw Error('valid title')})
    // Model a loss of control on a later save. Normal stock trading locks the controlling stake.
    const firm=plantAt(s,1)
    firm.shares=50
    firm.owned=false
    checkSiteLedger(s)
    s=deserialize(serialize(s))
    const retained=magnateScore(s)
    tradeShares(s,plantAt(s,1),1)
    checkMagnate(s)
    let invalid=false
    s.achievements.magnate.holdings.at(-1).site=1
    restoreMarketLead(s,()=>{invalid=true})
    ;[before,q.site,q.cost,q.free===bankAmount(cash-q.cost-q.reserve),
      result.holdings.length,result.decisive.site,original.shares,
      !!s.achievements.chapter5,!!s.achievements.chapter1,s.ambition,retained,magnateScore(s),s.editions.pages.filter(e=>e.kind==='magnate').length,invalid]
  `,['6 / 7',7,880,true,7,7,51,true,false,undefined,'7 / 7','7 / 7',1,true])
})

test('the first market headline can belong to a different product from the player’s goal',()=>{
  check(yearBooks+`
    let editions=0
    globalThis.printCareerFeature=(s,e)=>{
      s.editions.pages.push({kind:e.key,product:e.product})
      editions++
    }
    s.month=12
    s.time=MONTH*12
    s.volumes[0].main[id]=52
    s.guideTarget={key:'marketLead',product:0}
    checkMarketLead(s)
    checkMarketLead(s)
    ;[editions,s.editions.pages.at(-1).product===id,s.guideTarget.product,!!s.achievements?.marketLead]
  `,[1,true,0,false])
})

test('both chapter five widgets and their switches explain the numbers in seven languages',()=>{
  const results=model(`
    compileMessages()
    const translations=[]
    for(const code of Object.keys(languageNames)) {
      setLanguage(code)
      const labels=['Marktführer werden','In 12 Monaten am meisten verkaufen','✓ Platz 1','Zwischenstand',
        'Bis zur Mehrheit','+11 %-Punkte','Welche Werke zählen?','Welche Verkäufe zählen?',
        'Bei voller Betreuung bis zu {0} % weniger Wartungsstopps.','Stelle ausschreiben',
        dialogHelp.get('raceDetail'),dialogHelp.get('raceProduct')]
      if(labels.some(text=>!tr(text)||code!=='de'&&tr(text)===text)) throw Error(code)
      translations.push(tr('Nur die in diesen Monaten ausgelieferten Stücke zählen.'))
    }
    new Set(translations).size
  `,['i18n','lang-action-help','lang-windows','lang-market-lead'])
  assert.equal(results,7)
})

test('a later trip of the first lot stays behind the gap, even with an interleaved second order',()=>{
  check(`
    const s=startShift()
    const m=s.volumes[0]
    m.main[0]=120
    m.loads=[[1,48,96,2],[2,24,24,7],[1,48,96,20]].map(([lot,qty,total,day])=>({lot,qty,total,day,product:0}))
    m.stops={0:{order:[[7,16]]}}
    const history=marketHistory([m],marketComparison(s,0,[m]))
    ;[history.own.map(l=>l.qty).join(),history.events[0].at]
  `,['48,24,48',72])
})

test('old month-to-date sales precede every new trip and order gap recorded after import',()=>{
  check(`
    let s=startShift()
    s.volumes[0].main[0]=30
    s.time=15
    s=deserialize(serialize(s))
    s.time=16
    recordMarketStop(s,0,'order',1)
    s.time=20
    recordSales(s,0,20)
    s=deserialize(serialize(s))
    const history=marketHistory(s.volumes,marketComparison(s,0,s.volumes))
    ;[history.own.map(l=>l.qty).join(),history.own[0].monthly,history.events[0].at]
  `,['30,20',true,30])
})

test('maintenance advice uses only service that displaced work for this product in the displayed closes',()=>{
  check(`
    const s=startShift(null,0,112350)
    s.month=14
    s.time=s.month*MONTH
    s.money=1500
    s.applicants=[]
    s.volumes=Array.from({length:14},(_,i)=>({month:14-i,main:{},branches:{},local:{},outside:{}}))
    const [open,closed]=s.volumes
    const maintenance=[[9,17]]
    open.stops={0:{maintenance}}
    s.volumes.at(-1).stops={0:{maintenance}}
    closed.stops={0:{machine:[[0,1]],material:[[1,9]]},1:{maintenance}}
    const read=()=>marketMaintenancePlan(s,0)
    const unrelated=!read()
    closed.stops[0].maintenance=maintenance
    const initial=read()
    const blank=!initial.candidate&&!initial.posted&&initial.wage===3
    advertiseJob(s,marketMaintenanceJob,false,4)
    const pending=read()
    const posted=pending.posted&&pending.wage===4
    const w=Object.assign(candidate(s),{job:marketMaintenanceJob,wage:6})
    s.applicants=[w]
    const letter=read()?.candidate===w&&read()?.wage===6
    s.money=100
    const protectedReserve=!read()
    s.money=1500
    hire(s,0)
    const staffed=!read()
    s.workers.find(a=>a.serial===w.serial).assignment={product:1}
    const otherScope=!!read()
    ;[unrelated,blank,posted,letter,protectedReserve,staffed,otherScope]
  `,[true,true,true,true,true,true,true])
})

test('an unstaffed second line does not reopen hiring advice for a covered product',()=>{
  check(`
    let s=startShift(null,0,112350)
    s.month=1
    s.time=MONTH
    s.money=5000
    s.volumes=[{month:1,main:{},branches:{},local:{},outside:{}},
      {month:0,main:{0:12},branches:{},local:{},outside:{},stops:{0:{maintenance:[[4,10]]}}}]
    const mechanic=Object.assign(candidate(s),{job:marketMaintenanceJob,assignment:{lines:[0]}})
    s.applicants=[mechanic]
    hire(s,0)
    const covered=!marketMaintenancePlan(s,0)
    for(const w of s.workers) w.assignment={lines:[0]}
    const press=installBuilding(s,footprint(parallelTool(s,0),8,8,0))
    const bench=installBuilding(s,footprint('bench',9,5,0))
    if(!commission(s,press,bench,0)) throw Error('Could not commission the second line')
    const resetCrew=()=>{
      const map=mapOf(s)
      assignLines(s,map)
      coverLines(s,map)
    }
    resetCrew()
    const unstaffed=!marketMaintenancePlan(s,0)
    s=deserialize(serialize(s))
    resetCrew()
    const afterLoad=!marketMaintenancePlan(s,0)
    for(const w of s.workers) if(w.job!==marketMaintenanceJob) w.assignment=null
    resetCrew()
    const ready=!!marketMaintenancePlan(s,0)
    ;[covered,unstaffed,afterLoad,ready]
  `,[true,true,true,true])
})

test('a directly sold component can show maintenance advice only while its equipment is available',()=>{
  check(`
    const s=startShift(null,0,112350),id=componentSource.plane
    s.month=1
    s.time=MONTH
    s.money=2000
    s.applicants=[]
    s.volumes=[{month:1,main:{},branches:{},local:{},outside:{}},
      {month:0,main:{[id]:12},branches:{},local:{},outside:{},stops:{[id]:{maintenance:[[4,10]]}}}]
    const read=()=>marketMaintenancePlan(s,id)
    const missing=!read()
    const o=installBuilding(s,footprint('plane',7,2,0))
    const available=!!read()
    o.stopped=true
    ;[missing,available,!read()]
  `,[true,true,true])
})

test('the open month shows shipments and stops immediately, but the rival settles at close',()=>{
  check(yearBooks+`
    s.volumes[0].paused=[5]
    s.volumes[0].local[id]=s.volumes[0].sources[id][5]=0
    s.time+=18
    recordMarketStop(s,id,'material',2)
    recordSales(s,id,6)
    s=deserialize(serialize(s))
    const live=marketWindow(s),now=marketComparison(s,id,live)
    const events=marketHistory(live,now).events
    const share=marketShare(s,id,live)
    checkMarketLead(s)
    const early=!!s.achievements?.marketLead
    s.month++
    s.time=s.month*MONTH
    updateVolumes(s)
    checkMarketLead(s)
    const books=marketYear(s),final=marketComparison(s,id,books)
    const page=s.editions.pages.find(e=>e.kind==='marketLead')
    ;[now.qty,now.units,share.own,share.local,events.length,events[0].kind,early,
      marketHistory(books,final).events.at(-1).kind,frontEdition(page,s.month),page.qty,page.units]
  `,[252,193,252,193,1,'material',false,'rival',true,252,193])
})

test('a large shipment cannot erase the outside competitor or reopen exhausted spot demand',()=>{
  check(`
    let s=startShift(null,0,112350)
    const id=0
    for(let i=0;i<12;i++){
      const m=updateVolumes(s)
      delete m.sources[id]
      delete m.local[id]
      m.outside[id]=60
      recordSales(s,id,70)
      s.month++
      s.time=s.month*MONTH
    }
    const books=marketYear(s),race=marketComparison(s,id,books)
    const share=marketShare(s,id,books)
    checkMarketLead(s)
    s=deserialize(serialize(s))
    ;[race.units,race.qty,share.outside,share.total,race.rival!=='Auswärtige Anbieter',
      s.achievements.marketLead.rival===race.rival,marketComparison(s,id,marketYear(s)).rival===race.rival]
  `,[360,840,360,1200,true,true,true])
})

test('a monopoly without a rival sale earns no annual title',()=>{
  check(yearBooks+`
    s.month=12
    s.time=12*MONTH
    s.volumes=s.volumes.map(m=>report(m.month,60,0))
    checkMarketLead(s)
    ;[!!s.achievements?.marketLead,s.editions.pages.some(e=>e.kind==='marketLead')]
  `,[false,false])
})

test('an earlier headline about a different product cannot suppress the selected annual victory',()=>{
  check(yearBooks+`
    s.month=12
    s.time=12*MONTH
    s.volumes[0].main[id]=52
    s.guideTarget={key:'marketLead',product:0}
    checkMarketLead(s)
    for(const m of s.volumes) {m.main[0]=45;m.outside[0]=60}
    checkMarketLead(s)
    checkMarketLead(s)
    s=deserialize(serialize(s))
    const pages=s.editions.pages.filter(p=>p.kind==='marketLead')
    ;[pages.length,pages[0].product===id,pages.at(-1).product,frontEdition(pages.at(-1),s.month)]
  `,[2,true,0,true])
})

test('the closing statement uses this month’s actual output and shutdown, including across reload',()=>{
  check(`
    let s=startShift(null,0,1)
    const id=siteFor(plantAt(s,4)).product
    const results=[]
    for(const running of [true,true,false,true]){
      const p=plantAt(s,4)
      p.open=running
      s.time=MONTH*(s.month+1)
      s.month++
      advanceNetwork(s,step)
      const m=s.volumes[1]
      results.push(m.sources[id][4]===p.output,!!m.paused?.includes(4),p.output>0)
      s=deserialize(serialize(s))
    }
    results
  `,[true,false,true,true,false,true,true,true,false,true,false,true])
})

test('real departures after a mid-month import stay visible without certifying a partial month',()=>{
  check(`
    let s=startShift(null,0,1)
    delete s.volumes
    s.time=15
    s=deserialize(serialize(s))
    recordSales(s,0,24,0,s.job)
    const result=[]
    const read=()=>{
      const books=marketWindow(s),race=marketComparison(s,0,books)
      result.push(race.qty,marketShare(s,0,books).own,marketHistory(books,race).own[0]?.qty,marketYear(s).length)
    }
    read()
    s=deserialize(serialize(s))
    read()
    s.month++
    s.time=MONTH
    updateVolumes(s)
    read()
    for(let i=2;i<=12;i++) {s.month=i;s.time=i*MONTH;updateVolumes(s)}
    checkMarketLead(s)
    result.push(marketYear(s).length,!!s.achievements?.marketLead)
    result
  `,[24,24,24,0,24,24,24,0,24,24,24,0,11,false])
})
