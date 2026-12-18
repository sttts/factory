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
    const watch=()=>{
      const options=remedyOffers(s,supply)
      if(options.length!==1||options[0].key!=='watch') throw Error('Duplicate purchase')
      return options[0].note
    }
    const full=watch()
    s.purchase=null
    if(!orderMaterials(s,s.job.qty-1)) throw Error('Manual purchase failed')
    const partial=watch()
    s.stock[0]=1
    const late=watch()
    s.stock[0]=24
    const enough=watch()
    selectOrder(s,s.contracts[0])
    const more=watch()
    ;[full,partial,late,enough,more,s.autoBuy]
  `,['Auf die Entladung warten. Kein zweiter Einkauf nötig.','Ein Teil ist unterwegs. Für den Rest fehlt noch Material.',
    'Bis zur Ankunft reicht der Vorrat nicht.','Die bestätigte Lieferung reicht. Kein zweiter Einkauf nötig.',
    'Die Lieferung kommt rechtzeitig. Für den Rest fehlt noch Material.',false])
})

test('timely delivery is ordered once at the exact quoted price without changing the usual supplier',()=>{
  check(`
    s.purchase=null
    s.stock[0]=4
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
  `,[2,false,true,false,false,true,false,true,116,2,true,1,'watch',true])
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

test('a valid new door, an edited route and a reusable upstream buffer carry independent quotes',()=>{
  check(`
    const c={id:'road',kind:'road',stage:'cart',target:'cart',point:[5,5]}
    const p=newRemodel(s)
    editRemodel(p,quote('door',c).site)
    const q=reviewRemodel(p)
    const path=quote('route',c)
    const buffer=newRemodel(s)
    editRemodel(buffer,quote('buffer').site)
    orderRemodel(s,buffer)
    const o=s.objects.find(o=>o.type==='buffer')
    s.time=s.remodel.until
    finishWork(s)
    const before=o.station
    const lift={id:'lift',stage:'lift',kind:'busy',target:'lift',point:[9,9]}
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
