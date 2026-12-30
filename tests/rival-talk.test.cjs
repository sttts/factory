const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const inventory=require('./rivals-inventory.cjs')

test('each of the 100 exchanges is distinct and completely localised',()=>{
  const rows=inventory()
  assert.equal(rows.length,100)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  for(const entry of rows) {
    assert.equal(entry.lines.length,2)
    for(const variants of entry.lines) {
      assert.equal(variants.length,7)
      assert.ok(variants.every(v=>v.trim().length))
    }
  }
  for(let i=0;i<7;i++) assert.equal(new Set(rows.map(r=>r.lines.map(line=>line[i]).join('|'))).size,rows.length)
})

test('all rival conversations are reachable and a changed offer replaces stale advice without mutating history',()=>{
  const result=model(`
    const seen=new Set()
    for(const topic of rivalTopics) for(let turn=0;turn<4;turn++) {
      const s=startShift(undefined,0,45)
      const id=topic==='boss'?2:['snub','return'].includes(topic)?9:topic==='competitor'?5:1
      const p=plantAt(s,id)
      p.charter.style=turn
      s.month=s.network.lastMonth=turn
      s.time=turn*MONTH
      if(!['snub','return','boss'].includes(topic)) s.money=100000
      if(topic==='blocked') s.stock[2]=storage(s).free
      else s.purchase=null
      const buy=['buy','urgent','saved','late','ally','competitor','counter','denied','order','goods']
      const sell=['sell','blocked','pact','materials','transfer']
      const role=buy.includes(topic)?'buy':sell.includes(topic)?'sell':'boss'
      if(topic==='snub'||topic==='return') {
        if(beginVisit(s,id,'boss')) throw Error('premature invitation')
        if(topic==='snub') {
          seen.add(rivalContact(s,p).door)
          continue
        }
        s.money=100000
      }
      if(topic==='pact') negotiatePact(s,p,'pact')
      if(topic==='ally') changeTrust(p,tourTrust)
      if(topic==='competitor') s.skills.push(siteFor(p).product)
      if(topic==='stake') tradeShares(s,p,10)
      if(['control','transfer'].includes(topic)) tradeShares(s,p,51)
      if(['urgent','bailout'].includes(topic)) rescueCall(s,p)
      if(topic==='saved') rivalDelivery(s,p,false,s.month+2)
      if(topic==='late') rivalDelivery(s,p,true,0)
      if(topic==='goods') s.components={0:6}
      if(topic==='insult') {
        bidForPlant(s,id,1)
        answerOffer(s,p)
      }
      if(!beginVisit(s,id,role)||advanceVisits(s,30)!=='meeting') throw Error('no appointment '+topic)
      const v=s.visit
      if(['counter','denied'].includes(topic)) signVisit(s,15)
      if(topic==='denied') signVisit(s,15)
      if(topic==='minority') v.choice=10
      if(['minority','acquired','goods','order','materials'].includes(topic)) signVisit(s,0)
      const key=liveMeetingLine(s,v)
      if(key?.slice(0,-1)!==topic) throw Error(topic+' instead got '+key)
      seen.add(key)
      const history=JSON.stringify(s.visits)
      for(let i=0;i<10;i++) if(liveMeetingLine(s,v)!==key) throw Error('rerolled')
      if(history!==JSON.stringify(s.visits)) throw Error('render wrote')
      if(v.result) v.result=null
      else if(v.counter) v.counter=0
      else if(topic==='blocked') s.stock[2]=0
      else if(topic==='pact') negotiatePact(s,p,'break')
      else if(topic==='bailout'||topic==='urgent') helpRival(s,p,'decline')
      else if(topic==='late') rivalDelivery(s,p,false)
      else if(topic==='ally') changeTrust(p,-1)
      else v.bribe=1
      const current=rivalTopic(s,p,v),reply=liveMeetingLine(s,v)
      if(reply===key||reply?.slice(0,-1)!==(current||undefined)) throw Error('stale callback '+key)
      const after=JSON.stringify(s.visits)
      if(liveMeetingLine(s,v)!==reply||JSON.stringify(s.visits)!==after) throw Error('unstable replacement')
    }
    ;[...seen].sort()
  `)
  assert.deepEqual([...result],inventory().map(r=>r.id.slice(6)).sort())
})

test('style affects concrete offers, the cost of a late shipment and the value of a rescue',()=>{
  const rows=model(`
    directorStyles.map((style,i)=>{
      const s=startShift(undefined,0,45),p=plantAt(s,1)
      p.charter.style=i
      const limit=plantBidLimit(s,p)
      s.network.reputation=80
      beginVisit(s,1,'buy')
      advanceVisits(s,30)
      const ordinary=visitLimit(s,s.visit)
      rivalDelivery(s,p,true)
      const late=visitLimit(s,s.visit)
      rivalDelivery(s,p,false,s.month+2)
      const helped=visitLimit(s,s.visit)
      if(late>=ordinary||helped<=ordinary) throw Error(style.label)
      return [limit,ordinary,ordinary-late,helped-ordinary]
    })
  `)
  for(let column=0;column<4;column++) assert.equal(new Set(rows.map(row=>row[column])).size,4)
})

test('only an actual on-time relief shipment earns the purchasing manager’s gratitude',()=>{
  const out=model(`
    const s=startShift(undefined,0,45),p=plantAt(s,1)
    rescueCall(s,p)
    function order() {
      beginVisit(s,1,'buy')
      advanceVisits(s,30)
      signVisit(s,0)
      returnFromVisit(s)
      advanceVisits(s,30)
      return s.orderQueue.shift()||s.job
    }
    const first=order()
    if(rivalContact(s,p).rescue!==undefined||!first.relief) throw Error('premature relief')
    s.job=first
    s.delivered=first.qty
    dispatch(s)
    const rescued=rivalContact(s,p).rescue
    const copy=deserialize(serialize(s))
    beginVisit(copy,1,'buy')
    advanceVisits(copy,30)
    const recall=liveMeetingLine(copy,copy.visit)
    const next=order()
    customerResult(s,next,true)
    const failed=personalTerms(s,p,'buy')
    customerResult(s,order(),false)
    ;[rescued,recall.startsWith('saved'),failed<0,personalTerms(s,p,'buy')>0]
  `)
  assert.deepEqual([...out],[0,true,true,true])
})

test('a founding-month refusal and an insulting bid survive control but never pass to a new family',()=>{
  const out=model(`
    const s=startShift(undefined,0,45),p=plantAt(s,9)
    beginVisit(s,9,'boss')
    const rejected=visitRecord(s,p,'refusals')
    const need=visitAccess(s,p).required
    s.network.reputation=90
    if(visitAccess(s,p).required>=need) throw Error('no effect of standing')
    s.money=100000
    bidForPlant(s,9,1)
    if(rivalContact(s,p).insult!==undefined) throw Error('bid not answered')
    answerOffer(s,p)
    tradeShares(s,p,50)
    beginVisit(s,9,'boss')
    advanceVisits(s,30)
    if(!liveMeetingLine(s,s.visit).startsWith('insult')||canSeeWorks(s,p)) throw Error('minority')
    returnFromVisit(s)
    advanceVisits(s,30)
    tradeShares(s,p,1)
    const copy=deserialize(serialize(s)),q=plantAt(copy,9)
    const owner=siteFor(q).owner
    const retained=canSeeWorks(copy,q)&&rivalContact(copy,q).insult===0&&visitRecord(copy,q,'refusals')===0
    const next=charteredPlant(9,{...q.charter,variant:1-q.charter.variant})
    copy.network.plants[8]=next
    const replacement=deserialize(serialize(copy)),other=plantAt(replacement,9)
    if(siteFor(other).owner===owner||rivalContact(replacement,other)||canSeeWorks(replacement,other)) throw Error('family')
    const fresh=visitRecord(replacement,other,'refusals')===undefined
    beginVisit(replacement,9,'boss')
    advanceVisits(replacement,30)
    ;[rejected,retained,fresh,liveMeetingLine(replacement,replacement.visit).startsWith('carpet')]
  `)
  assert.deepEqual([...out],[0,true,true,true])
})

test('a replaced occupant cannot inherit a promised delivery, a ban or an appointment',()=>{
  const out=model(`
    const s=startShift(undefined,0,45),p=plantAt(s,1)
    rescueCall(s,p)
    beginVisit(s,1,'buy')
    advanceVisits(s,30)
    signVisit(s,0)
    returnFromVisit(s)
    advanceVisits(s,30)
    beginVisit(s,1,'sell')
    s.visits.bans[1]=4
    const next=charteredPlant(1,{...p.charter,variant:1-p.charter.variant})
    s.network.plants[0]=next
    customerResult(s,s.orderQueue[0],false)
    ;[advanceVisits(s,30),visitAccess(s,next).banned,!!rivalContact(s,next),visitRecord(s,next,'trust')]
  `)
  assert.deepEqual([...out],['back',0,false,undefined])
})

test('old refusals bind on load and a change of host at the table cancels a stale offer',()=>{
  const flags=model(`
    let s=startShift(undefined,0,45)
    s.visits={...newVisits(),refusals:{1:0}}
    s=deserialize(serialize(s))
    const p=plantAt(s,1)
    if(!rivalContact(s,p)) throw Error('unbound refusal')
    beginVisit(s,1,'boss')
    advanceVisits(s,30)
    s.network.plants[0]=charteredPlant(1,{...p.charter,variant:1-p.charter.variant})
    const other=plantAt(s,1)
    changeTrust(other,tourTrust)
    const cash=s.money
    ;[visitRecord(s,other,'refusals'),liveMeetingLine(s,s.visit),visitTerms(s).type,signVisit(s,0),
      bribeContact(s),requestTour(s,1),cash===s.money,returnFromVisit(s)]
  `)
  assert.deepEqual([...flags],[undefined,undefined,'cancelled',false,false,false,true,true])
})

test('a serious rebid repairs the personal slight and an expired emergency never earns a premium',()=>{
  const flags=model(`
    const s=startShift(undefined,0,45),p=plantAt(s,1)
    s.money=100000
    bidForPlant(s,1,1)
    answerOffer(s,p)
    const cold=personalTerms(s,p,'boss')
    bidForPlant(s,1,Math.ceil(p.counter*.95))
    answerOffer(s,p)
    const warm=personalTerms(s,p,'boss')
    rescueCall(s,p)
    beginVisit(s,1,'buy')
    advanceVisits(s,30)
    signVisit(s,0)
    const order=s.orderQueue[0]
    const broken=structuredClone(s)
    broken.orderQueue[0].relief=120
    let invalid=false
    try {deserialize(serialize(broken))} catch {invalid=true}
    s.month=order.relief
    customerResult(s,order,false)
    ;[cold<0,warm,order.relief,personalTerms(s,p,'buy'),invalid]
  `)
  assert.deepEqual([...flags],[true,0,4,0,true])
})

test('exhausted topics recycle, older saves still load and malformed contact cards are rejected',()=>{
  const out=model(`
    const s=startShift()
    s.visits={...newVisits(),refusals:{3:0}}
    const legacy=deserialize(serialize(s))
    const p=plantAt(s,3)
    const old=visitRecord(legacy,plantAt(legacy,3),'refusals')
    const seed=s.seed
    for(const topic of rivalTopics) {
      const fixed=voicesByStyle.includes(topic)
      let last
      for(let i=0;i<4;i++) {
        const keys=new Set()
        for(let j=0;j<4;j++) {
          const id=nextRivalLine(s,p,topic)
          if(!id?.startsWith(topic)||fixed&&id!==topic+rivalStyle(p)||!fixed&&id===last) throw Error('bad reply '+topic)
          keys.add(id)
          last=id
        }
        if(keys.size!==(fixed?1:4)) throw Error('repeated '+topic)
      }
    }
    if(seed!==s.seed) throw Error('changed simulation')
    for(let i=0;i<90;i++) for(const topic of rivalTopics) nextRivalLine(s,p,topic)
    rivalDesk(s,p)
    let failures=0
    for(const corrupt of [d=>d.recent.push('buy2'),d=>d.recent[0]='never0',d=>d.contacts[3].insult=1,d=>d.contacts[3].office='stranger']) {
      const copy=structuredClone(s)
      corrupt(copy.visits)
      try {deserialize(serialize(copy))} catch {failures++}
    }
    ;[old,s.visits.recent.length,failures]
  `)
  assert.deepEqual([...out],[0,24,4])
})
