const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const inventory=require('./hilde-inventory.cjs')

test('all six desk files and both car callbacks contain distinct, fully localised remarks',()=>{
  const entries=inventory(),count={}
  assert.equal(new Set(entries.map(e=>e.id)).size,152)
  for(const entry of entries) {
    const file=entry.trigger.split('.')[0]
    count[file]=(count[file]||0)+1
    assert.match(entry.route,/^reception → [a-z]+\d*$/)
    assert.equal(entry.lines[0].length,7)
  }
  assert.deepEqual(count,{cash:25,staff:25,orders:25,rivals:25,public:25,memory:27})
  for(let i=0;i<7;i++) {
    const copy=entries.map(e=>e.lines[0][i])
    assert.equal(new Set(copy).size,152)
    assert.ok(copy.every(line=>line&&!/@\w|\{\d+\}/.test(line)))
  }
  const poses=model(`
    const lines=[...hildeLines.values()]
    ;[new Set(lines.map(l=>l.face)).size,new Set(lines.map(hildePose)).size]
  `,['hilde-ui'])
  assert.deepEqual([...poses],[9,6])
})

test('an excuse survives a reload, a continuous deficit, a genuine recovery and a second bank call',()=>{
  const replies=model(`
    let s=startShift()
    const lines=[]
    const read=()=>{greetHilde(s);lines.push(s.hilde.history[0].id)}
    book(s,-foundingCash-20,'Material')
    read()
    read()
    if(s.hilde.history.length!==1) throw Error('repeated call')
    hildeAnswer(s,'excuse')
    read()
    s=deserialize(serialize(s))
    s.month++
    read()
    book(s,50,'Eingang','sale')
    read()
    book(s,-70,'Material')
    read()
    const other=startShift()
    book(other,-foundingCash-10,'Material')
    greetHilde(other)
    book(other,30,'Eingang','sale')
    book(other,-30,'Material')
    greetHilde(other)
    lines.push(other.hilde.history[0].id)
    lines
  `)
  assert.deepEqual([...replies],['first.call','first.call','excused.busy','deficit.ink','recovered.voice','again.excuse','return.again'].map(key=>'hilde.cash.'+key))
})

test('a promise changes no balances and is judged before the next month starts',()=>{
  const result=model(`
    ;[false,true].map(pay=>{
      let s=startShift()
      book(s,-foundingCash-15,'Material')
      greetHilde(s)
      hildeAnswer(s,'promise')
      if(s.money!==-15||s.hilde.history[0].id!=='hilde.cash.promise.diary') throw Error('promise')
      s=deserialize(serialize(s))
      if(pay) book(s,100,'Eingang','sale')
      s.month++
      hildeDeadline(s)
      greetHilde(s)
      return s.hilde.history[0].id
    })
  `)
  assert.deepEqual([...result],['hilde.cash.broken.diary','hilde.cash.kept.ink'])
})

test('only an uncovered wage debit at first luxury arrival prompts the early shift line',()=>{
  const result=model(`
    const kinds=['arrears','other','covered','cleared','partial']
    kinds.map(kind=>{
      const s=startShift()
      s.assetValue=110000
      if(kind==='covered') setOverdraft(s,60)
      book(s,-foundingCash-40,kind==='other'?'Energie und Unterhalt':'Löhne')
      if(kind==='cleared'||kind==='partial') book(s,kind==='partial'?15:40,'Eingang','sale')
      checkLandmarks(s)
      greetHilde(s)
      const first=JSON.stringify(s.hilde.car)
      const note=s.hilde.history[0].id
      s.month++
      s.assetValue=500
      checkLandmarks(s)
      s.assetValue=110000
      checkLandmarks(s)
      if(first!==JSON.stringify(s.hilde.car)) throw Error('second first car')
      return [note,s.hilde.arrears||0].join('/')
    })
  `)
  assert.deepEqual([...result],['carLate.back/40','car.front/0','car.front/0','car.front/0','carLate.back/25'].map(k=>'hilde.memory.'+k))
})

test('Hilde remembers the same director for years, with priority for a genuine friendship',()=>{
  const result=model(`
    ;['refused','different','friend','stranger','ban'].map(kind=>{
      let s=startShift()
      s.money=20
      if(kind==='ban') {
        s.visits=newVisits()
        s.visits.bans[3]=3
      }
      if(kind!=='stranger') beginVisit(s,3,'boss')
      s=deserialize(serialize(s))
      s.month=120
      s.money=40000
      const p=plantAt(s,kind==='different'?4:3)
      if(kind==='friend') rivalAccount(p).trust=tourTrust
      tradeShares(s,p,50)
      if(s.hilde?.deals) throw Error('minority')
      tradeShares(s,p,1)
      greetHilde(s)
      const note=s.hilde.history[0]
      if(!note.subject.includes(siteFor(p).owner)) throw Error('director')
      return note.id
    })
  `)
  assert.deepEqual([...result],['snub.chair','majority.keys','ally.cup','majority.keys','majority.keys'].map(k=>'hilde.rivals.'+k))
})

test('no stale controls after a worker leaves, a job changes or a legacy save is opened',()=>{
  const issues=model(`
    const s=startShift()
    s.workers[1].sick=1
    greetHilde(s)
    const staff=s.hilde.history[0]
    s.workers.splice(1,1)
    s.workers[1].sick=1
    const issues=[]
    if(hildeLive(s,staff,hildeOptions(s))) issues.push('wrong employee')
    s.job.due=0
    greetHilde(s)
    const order=s.hilde.history[0]
    s.job.qty++
    if(hildeLive(s,order,hildeOptions(s))) issues.push('wrong quantity')
    delete s.hilde
    s.assetValue=120000
    const old=deserialize(serialize(s))
    checkLandmarks(old)
    if(hildeOptions(old).some(i=>i.topic.key.startsWith('memory.car'))) issues.push('legacy car')
    issues
  `)
  assert.deepEqual([...issues],[])
})

test('the conversation archive and last-use dates stay bounded across sectors and decades',()=>{
  const result=model(`
    const reached=new Set()
    let shortest=Infinity,largest=0
    for(const [product,seed] of [[0,1729],[1,1830],[9,4212],[16,3913]]) {
      const s=startShift(undefined,product,seed)
      const read=new Map()
      for(let m=0;m<900;m++) {
        s.month=m
        for(let i=0;i<3;i++) {
          const prior=s.hilde?.history?.[0]
          greetHilde(s,'next')
          const now=s.hilde.history[0]
          if(!now||prior===now) break
          const line=hildeLines.get(now.id)
          const item=hildeLive(s,now,hildeOptions(s))
          if(!item) throw Error(now.id+' stale')
          if(read.has(now.id)&&item.rank<75) shortest=Math.min(shortest,m-read.get(now.id))
          read.set(now.id,m)
          reached.add(now.id)
          largest=Math.max(largest,s.hilde.history.length)
        }
      }
    }
    ;[shortest,largest,reached.size]
  `)
  assert.ok(result[0]>=6)
  assert.equal(result[1],24)
  assert.ok(result[2]>=8)
})

test('every line is selectable from the live trigger inventory, including old and new patent states',()=>{
  const missing=model(`
    const positive=new Set(),negative=new Set(),ids=new Set()
    function inspect(init=()=>{}) {
      const s=startShift()
      init(s,plantAt(s,3))
      const items=hildeOptions(s)
      for(const key of hildeTopics.keys()) if(!items.some(i=>i.topic.key===key)) negative.add(key)
      for(const item of items) {
        const {key,lines}=item.topic
        if(positive.has(key)) continue
        positive.add(key)
        // Simulate prior visits for each eligible rotation, without touching another file.
        const seen={}
        for(const line of lines) {
          const fresh=hildeNext({...s,hilde:{seen}},[item])
          if(!fresh) throw Error(key)
          ids.add(fresh.line.id)
          seen[fresh.line.id]=s.month
        }
      }
    }
    inspect()
    inspect(s=>{
      s.month=2
      s.money=-100
      s.unpaidSince=1
      s.baseRate=8
      s.loans=[loanContract(s,100,false,12)]
      s.overdraft={limit:50,used:50}
      s.taxesDue=80
      s.union=true
      s.hours=10
      s.wage=80
      s.mood=30
      s.smoking='Verbot'
      s.workers[0].trait=2
      s.workers[1].sick=1
      s.workers[2].training=1
      s.presses[0].health=4
      s.briefings={current:{serial:s.workers[3].serial,phase:'knock'}}
      s.delayUntil=3
      s.shortage=1
      s.job.due=1
      s.orderQueue=[s.contracts[1]]
      s.lastBill={month:2,name:customers[0],penalty:5,income:100}
      s.advisorMonth=2
      s.accounts=[{name:customers[1],month:3,since:40,amount:50}]
      s.history=[{profit:-15}]
      s.checks=[{authority:'Gewerbeaufsicht',due:3},{authority:'Finanzamt',due:4}]
      s.fumes=30
      s.heat=80
      s.water.last.dirt=40
      s.mayor={favor:5}
      s.crisis=3
      s.listing={since:0,outside:75,trust:1}
    })
    inspect(s=>{
      s.month=12
      s.job.due=12
      s.baseRate=1
      s.money=1
      s.deliveries=1
      s.lastBill={month:12,name:customers[0],penalty:0,income:150}
      s.history=[{profit:5},{profit:-15}]
      s.dinner={month:12}
      s.fumes=0
      s.pact={until:16}
      s.rail={train:{product:0,cars:3,unloaded:0}}
      s.water.dock=true
      s.listing={since:0,outside:25,trust:90}
      s.hilde={paid:12,kept:12}
      s.mood=92
      s.mayor={favor:80}
    })
    inspect(s=>{
      s.job=null
      s.applicants=[]
      s.purchase=null
      s.strike=1
      s.month=120
      s.hilde={recovered:120}
      s.deliveries=100
      s.completedResearch=1
    })
    inspect(s=>{
      s.month=200
      s.job.spot=true
      s.research={id:1}
      s.patents={lawyers:0,discovery:{id:1},cases:{p1:{created:200},p2:{filed:198},p3:{filed:170},p4:{filed:0}}}
    })
    for(const key of ['again','return','excused','promise','broken','deficit']) inspect(s=>{
      s.month=2
      s.money=-10
      s.hilde=key==='broken'?{broken:2}:key==='promise'?{promise:2}:{call:{key,month:key==='deficit'?1:2}}
    })
    for(const late of [false,true]) inspect(s=>{
      s.assetValue=150000
      if(late) book(s,-foundingCash-30,'Löhne')
      checkLandmarks(s)
    })
    for(const wage of [85,100]) inspect(s=>{
      s.assetValue=150000
      s.wage=85
      checkLandmarks(s)
      greetHilde(s)
      s.wage=wage
    })
    for(const gift of tributes) inspect(s=>{
      s.money=600000
      s.milestones=[gift.art]
      s.estate={level:5}
      s.perimeter={level:3}
      for(const p of s.network.plants) p.owned=true
    })
    inspect(s=>{s.money=3000;s.estate={level:1}})
    for(const stage of ['meeting','out','back']) inspect(s=>{s.visit={id:3,stage,kind:'boss',carpet:true}})
    for(const kind of ['refused','friend','ordinary','ban','tour']) inspect((s,p)=>{
      s.money=10
      if(kind==='refused') beginVisit(s,3,'boss')
      if(kind==='friend') rivalAccount(p).trust=tourTrust
      if(kind==='ban') s.visits={...newVisits(),bans:{3:2}}
      if(kind==='tour') rivalAccount(p).tourUntil=4
      const r=rivalAccount(p)
      r.accord={until:5}
      r.source={until:2}
      plantAt(s,1).offer={amount:100,limit:200}
      plantAt(s,2).counter=1200
      plantAt(s,4).shares=10
    })
    for(const kind of ['snub','ally','majority']) inspect((s,p)=>{
      if(kind==='snub') hildeRefusal(s,p)
      if(kind==='ally') rivalAccount(p).trust=tourTrust
      hildeTakeover(s,p)
      p.owned=true
    })
    ;[...[...hildeTopics.keys()].filter(k=>!positive.has(k)||!negative.has(k)),
      ...[...hildeLines.keys()].filter(id=>!ids.has(id))]
  `)
  assert.deepEqual([...missing],[])
})

test('malformed memory cannot replace an intact game',()=>{
  for(const corrupt of ['s.hilde.history[0].id="unknown"','s.hilde.car={month:999,late:true}',
    's.hilde.arrears=-3','s.hilde.call={key:"unknown",month:0}','s.hilde.seen={unknown:0}']) {
    assert.throws(()=>model(`const s=startShift();greetHilde(s);${corrupt};deserialize(serialize(s))`),/Dateiformat/)
  }
})
