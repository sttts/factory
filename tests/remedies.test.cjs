const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

const setup=`
  const s=startShift()
  roster(s,mapOf(s))
  const pack={id:'pack',kind:'busy',stage:'pack',target:'pack',point:[9,7],capacity:{feed:36,pack:18,cart:32,lift:40}}
  const supply={id:'stock0',kind:'material',product:0,stage:'feed',target:'stock:0',point:[3,7]}
  const quote=(key,c=pack)=>remedyOffers(s,c).find(x=>x.key===key)
  const ticket=(key,c=pack)=>remedyTicket(s,c,quote(key,c))
  const observeDay=()=>{
    observeProblems(s)
    s.time+=1/secondsPerDay
    observeProblems(s)
  }
`
const check=(src,expected,extra=[])=>assert.deepEqual([...model(setup+src,extra)],expected)

test('recommendations compare the next bottleneck, the lot left to pack and research',()=>{
  check(`
    const early=quote('conveyor')
    s.network.upgrades.push(9)
    const belt=remedyOffers(s,pack)[0]
    const plan=newRemodel(s)
    editRemodel(plan,belt.site)
    pack.capacity.lift=20
    const limited=quote('conveyor').gain
    s.delivered=s.job.qty-2
    const next=remedyOffers(s,pack)[0]
    const ok=enactRemedy(s,pack,ticket('rope'))
    ;[early.tech,!!early.site,belt.key,belt.cost,belt.gain,reviewRemodel(plan).issue,limited,next.key,
      quote('conveyor').gain,ok,s.productionMode,s.paceStation,s.money]
  `,[9,false,'conveyor',75,5,'',2,'rope',0,true,'rope','pack',300])
})

test('a relief table needs a real operator, construction time and one payment, even across a reload',()=>{
  check(`
    s.applicants[0].job='Verpackung'
    const t=ticket('hire')
    const cost=payroll(s)
    const empty=quote('bench').gain
    const hired=enactRemedy(s,pack,t)
    const b=remedyOffers(s,pack)[0]
    const p=newRemodel(s)
    editRemodel(p,b.site)
    const before=s.money
    const ordered=orderRemodel(s,p)
    const table=s.objects.find(reliefTable)
    roster(s,mapOf(s))
    const building=table.buildUntil>s.time&&!reliefOperator(s,table)
    const restored=decodeSave(serialize(s)).state
    const worker=t.item.person
    for(let i=0;i<1500;i++) {
      s.waiting=6
      tick(s)
      const spot=reliefOperator(s,table)?.spot
      if(spot&&atWork(worker,'assist')&&worker.agent.x===spot[0]&&worker.agent.y===spot[1]) break
    }
    const staffed=stationData(s,table).crew.worker===worker
    updateSpeed(s)
    const speed=s.packSpeed
    mapOf(s).relief.clear()
    updateSpeed(s)
    ;[empty,hired,payroll(s)-cost===t.item.monthly,b.key,b.gain>0,before,ordered,building,s.money,
      restored.objects.some(reliefTable),worker.agent.activity,speed>s.packSpeed,staffed]
  `,[0,true,true,'bench',true,300,true,true,230,true,'assist',true,true])
})

test('assigning named staff accounts for the packing post left vacant and rejects stale choices',()=>{
  check(`
    s.workers[6].sick=3
    s.revision++
    roster(s,mapOf(s))
    const c={id:'lift',stage:'lift',kind:'staff',target:'lift'}
    const t=ticket('assign',c)
    const chosen=t.item.person
    chosen.notice={until:s.month+3}
    const refused=enactRemedy(s,c,t)
    delete chosen.notice
    const done=enactRemedy(s,c,t)
    const hired=enactRemedy(s,pack,ticket('assign'))
    const ad=ticket('advert')
    ;[t.item.sacrifice>0,refused,done,employee(s,6)===chosen,s.posts[4],hired,
      enactRemedy(s,pack,ad),enactRemedy(s,pack,ad),s.jobAds.join(',')]
  `,[true,false,true,true,null,false,true,false,'Verpackung'])
})

test('a late truck can cover demand, but a partial purchase or a signed follow-up still needs material',()=>{
  check(`
    s.purchase.arrives=4
    const watch=missing=>{
      const options=remedyOffers(s,supply)
      const current=options.find(q=>q.key==='watch')
      const buys=options.filter(q=>q.key!=='watch')
      if(!current||buys.length!==(missing?3:0)||buys.some(q=>q.amount!==missing)) throw Error('Wrong refill amount')
      return current.note
    }
    const full=watch(0)
    s.purchase=null
    if(!orderMaterials(s,s.job.qty-1)) throw Error('Manual purchase failed')
    const partial=watch(1)
    s.stock[0]=1
    const late=watch(0)
    s.stock[0]=24
    const enough=watch(0)
    selectOrder(s,s.contracts[0])
    const more=watch(0)
    ;[full,partial,late,enough,more,s.autoBuy]
  `,['Auf die Entladung warten. Kein zweiter Einkauf nötig.','Ein Teil ist unterwegs. Für den Rest fehlt noch Material.',
    'Bis zur Ankunft reicht der Vorrat nicht.','Die bestätigte Lieferung reicht. Kein zweiter Einkauf nötig.',
    'Die Lieferung kommt rechtzeitig. Für den Rest fehlt noch Material.',false])
})

test('timely delivery is ordered once at the exact quoted price without changing the usual supplier',()=>{
  check(`
    s.purchase=null
    s.stock[0]=10
    s.lastReceipt=1
    s.money=1000
    const usual=s.vendor
    const vendor=remedyOffers(s,supply)[0]
    const t=ticket(vendor.key,supply)
    const cheap=quote('buy0',supply)
    s.materials[0]+=.01
    const outdated=enactRemedy(s,supply,t)
    s.materials[0]-=.01
    s.embargo=2
    const embargo=enactRemedy(s,supply,t)
    s.embargo=null
    const ok=enactRemedy(s,supply,t)
    const again=enactRemedy(s,supply,t)
    const next=remedyOffers(s,supply)
    ;[vendor.vendor,vendor.late,cheap.late,outdated,embargo,ok,again,s.vendor===usual,s.purchase.qty,
      s.purchase.vendor,1000-s.money===vendor.cost,next.length,next[0].key,next[0].note.includes('reicht')]
  `,[2,false,true,false,false,true,false,true,110,2,true,1,'watch',true])
})

test('service follows the exact press and refuses company, job, target and affordability changes',()=>{
  check(`
    const first=s.presses[0],target=s.presses[1]
    first.health=target.health=13
    const c={id:'wear',stage:'feed',kind:'wear',target}
    const t=ticket('service',c),job=s.job
    const result=[enactRemedy(startShift(),c,t),enactRemedy(s,null,t),enactRemedy(s,{...c,target:first},t)]
    s.job={...job}
    result.push(enactRemedy(s,c,t))
    s.job=job
    target.removed=true
    result.push(enactRemedy(s,c,t))
    target.removed=false
    s.money=11
    result.push(enactRemedy(s,c,t))
    s.money=200
    result.push(enactRemedy(s,c,t),enactRemedy(s,c,t),target.service>0,!!first.service,s.money)
    result
  `,[false,false,false,false,false,false,true,false,true,false,188])
})

test('packing needs a measured backlog before a rack is offered, even at a busy table',()=>{
  check(`
    const offers=()=>remedyOffers(s,pack).some(o=>['buffer','reuse'].includes(o.key))
    const flags=[offers()]
    s.cart.load=3
    s.waiting=bufferLimit(s,'pack')
    observeProblems(s)
    flags.push(offers())
    s.time+=1/secondsPerDay
    observeProblems(s)
    flags.push(offers())
    const t=ticket('buffer')

    // No fresh floor measurements during background playback, even if the table still looks full.
    const away=deserialize(serialize(s))
    for(let i=0;i<60;i++) tick(away,step/secondsPerDay,false)
    if(away.waiting!==s.waiting||!mainTransit(away)||away.floorLog.at===problemSecond(away.time)) throw Error('Not stale')
    if(remedyOffers(away,pack).some(o=>o.key==='buffer')) throw Error('Stale observations')

    // History from a different product, or an empty table with no supply, cannot justify a purchase.
    s.floorLog.buffers.pack.product=1
    flags.push(offers())
    s.floorLog.buffers.pack.product=0
    s.cart.load=0
    flags.push(offers())
    s.waiting=0
    flags.push(offers(),!!checkedRemedy(s,pack,t))
    flags
  `,[false,false,true,false,false,false,false])
})

test('a cart rack needs matched halves and a blocked press',()=>{
  check(`
    const cause={kind:'busy',stage:'cart',target:'cart',point:home}
    const offered=()=>!!quote('buffer',cause)
    for(const p of s.presses) p.buffer=bufferLimit(s,'cart')
    observeDay()
    const result=[offered()]
    s.presses[1].state='Ausgabe voll'
    result.push(offered())
    s.presses[0].buffer=0
    result.push(offered())
    result
  `,[false,true,false])
})

test('a main-line rack leaves both trips of an existing side line short',()=>{
  const result=model(`
    const distances=[]
    for(const automatic of [false,true]) {
      const s=startShift(null,0,112350)
      arrangeWorkshop(s,0)
      s.money=2000
      const press=footprint('press',8,3,0),bench=footprint('bench',8,8,0)
      const line=newRemodel(s)
      if(editRemodel(line,{kind:'pair',quote:{items:[press,bench],press,bench,product:0}})) throw Error('Pair')
      const q=reviewRemodel(line)
      if(q.issue) throw Error(q.issue)
      applyRemodel(s,line.draft,q,false)

      // The closest rack occupies the driver's drop. Check the actual new workplace after construction.
      function record() {
        const m=mapOf(s)
        roster(s,m)
        const [,,a,b]=s.lines[0].points
        distances.push(coverWalk(m,a,b,1)*secondsPerDay,coverWalk(m,b,a,1)*secondsPerDay)
      }
      record()
      const site=automatic?remedySite(s,'buffer','pack',deliveryPoint(s)):
        {kind:'add',cells:[{...footprint('buffer',8,7,0),station:'pack'}]}
      const plan=newRemodel(s)
      if(editRemodel(plan,site)||!orderRemodel(s,plan)) throw Error('Rack rejected')
      record()
    }
    distances
  `)
  assert.deepEqual([...result],[3,3,8,8,3,3,3,3])
})

test('a busy east-gate table gets a connected rack off the round trip, after real backpressure and reload',()=>{
  for(const drivers of [1,2]) {
    const result=model(`
      let s=startShift(null,1,112350)
      legacyPickup(s)
      arrangeWorkshop(s,1)
      sharedBreaks(s,false)
      s.money=2000
      s.autoBuy=true
      if(${drivers}===2) {
        Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
        if(!hire(s,0)) throw Error('Could not hire a second driver')
      }
      assignJob(s,s.workers[4],'Lager')
      for(const p of s.presses) {
        setDriveSpeed(s,p,1.6)
        p.auto=true
        p.health=100
      }
      const pack=()=>productionDiagnosis(s).ranked.find(r=>r.stage==='pack'&&['busy','overload'].includes(r.kind))
      const proposal=()=>remedyOffers(s,pack()).find(o=>o.key==='buffer')
      let partial=false,full=false
      for(let i=1;i<=120*100;i++) {
        tick(s,step/secondsPerDay,true)
        if(i%60||!pack()) continue
        const {max,samples}=observedStock(s,'pack',s.product)
        if(max<8) {
          if(proposal()) throw Error('The table has never filled up')
          partial=true
        }
        if(s.waiting===8&&mainTransit(s)&&samples.filter(n=>n===8).length>=4) {
          full=true
          break
        }
      }
      if(!partial||!full) throw Error('Missing observations')
      s=deserialize(serialize(s))

      // A passing employee or a conversation in the door must not change a permanent site.
      const before=serialize(s)
      const clean=proposal()
      if(!clean?.site||serialize(s)!==before) throw Error('No safe preview')
      s=deserialize(before)
      s.chatting=true
      mapOf(s).busy[cell(6,7)]++
      const offer=proposal()
      if(!offer?.site||offer.site.x!==clean.site.x||offer.site.y!==clean.site.y) throw Error('Unstable site')
      s.chatting=false
      mapOf(s).busy.fill(0)
      const roundTrip=()=>{
        const [from]=cartStops(s),to=deliveryPoint(s)
        return [route(s,from,to).length,route(s,to,from).length]
      }
      const old=roundTrip(),plan=newRemodel(s)
      if(editRemodel(plan,offer.site)||!orderRemodel(s,plan)) throw Error('Invalid rack')
      ;[...old,...roundTrip(),bufferLimit(s,'pack'),!!proposal()]
    `)
    assert.deepEqual([...result],[6,6,6,6,20,false])
  }
})

test('a valid new door, an edited route and a reusable upstream buffer carry independent quotes',()=>{
  check(`
    const c={id:'road',kind:'road',stage:'cart',target:'cart',point:[5,5]}
    const p=newRemodel(s)
    editRemodel(p,quote('door',c).site)
    const q=reviewRemodel(p)
    const path=quote('route',c)
    const buffer=newRemodel(s)
    s.cart.load=3
    s.waiting=bufferLimit(s,'pack')
    observeDay()
    editRemodel(buffer,quote('buffer').site)
    orderRemodel(s,buffer)
    const o=s.objects.find(o=>o.type==='buffer')
    s.time=s.remodel.until
    finishWork(s)
    const before=o.station
    const lift={id:'lift',stage:'lift',kind:'busy',target:'lift',point:[9,9]}
    if(quote('reuse',lift)) throw Error('No queue at the forklift')
    s.atLift=bufferLimit(s,'lift')
    s.packed=s.atLift+6
    observeDay()
    const moved=enactRemedy(s,lift,ticket('reuse',lift))
    ;[q.issue,q.doorsAdded.length,path.cost,s.money,before,moved,o.station]
  `,['',1,0,255,'pack',true,'lift'])
})

test('a dock points to shipbuilding research first and keeps the fixed berth on revalidation',()=>{
  check(`
    s.money=1000
    const c={id:'feed',stage:'feed',reason:'Baudock fehlt',target:'feed',point:dockPoint}
    const study=remedyOffers(s,c)[0].key
    s.skills.push(14)
    const t=ticket('harbor',c)
    const active=checkedRemedy(s,c,t)
    const plan=newRemodel(s)
    editRemodel(plan,active.site)
    const quoteNow=reviewRemodel(plan)
    const ok=orderRemodel(s,plan)
    ;[study,active.cost,quoteNow.harbor,ok,s.money,hasDock(s)]
  `,['shipbuilding',950,true,true,50,true])
})
