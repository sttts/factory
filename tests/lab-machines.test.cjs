const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('hydraulics keeps the original lab graph and process patent namespace through a live reload',()=>{
  const results=model(`
    const s=startShift()
    const id=hydraulicTech
    if(railTech!==18||id!==72||productTech(21)!==31||requirements(id).join()!=='9,31') throw Error('Wrong IDs')
    if(techProduct(id)!==null||patentKey(id)!=='t72'||patentTitle('t72')!=='Hydraulik') throw Error('Wrong process')
    if(!products.every((_,i)=>patentKey(productTech(i))==='p'+i)) throw Error('Product patent changed')
    if(!processTechIds.every(k=>patentKey(k)==='t'+k)) throw Error('Process patent changed')
    if(techniques[id].slice(1,4).join()!=='1958,220,3'||standardYear(id)!==1963) throw Error('Wrong dates')
    const first=researchPath(s,id).next
    s.money=10000
    s.nextIncident=1e6
    s.month=releaseMonth(1956)
    s.time=s.month*MONTH
    adoptStandards(s)
    patentOffice(s).ahead=true
    const both=techIssue(s,id)
    learn(s,id)
    if(s.research) throw Error('Accepted missing prerequisites')
    grantTechnology(s,9)
    const motor=techIssue(s,id)
    s.month=releaseMonth(1957)
    s.time=s.month*MONTH
    adoptStandards(s)
    const {cost,months}=researchQuote(s,id)
    learn(s,id)
    const price=10000-s.money
    const occupied=techIssue(s,productTech(11))
    monthEnd(s)
    const copy=deserialize(serialize(s)),left=copy.research.remaining
    const balance=copy.money
    learn(copy,id)
    if(copy.money!==balance||copy.research.remaining!==left) throw Error('Charged twice')
    monthEnd(copy)
    monthEnd(copy)
    const key=patentKey(id)
    const paid=changeLawyers(copy,1)&&filePatent(copy,key)
    const filed=copy.patents.cases[key].filed
    copy.month+=patentReview
    const active=patentSpeed(copy,'press')===1.15&&rivalEfficiency(copy,0)===.85&&patentSpeed(copy,'pack')===1
    copy.month=releaseMonth(standardYear(id))
    adoptStandards(copy)
    const final=deserialize(serialize(copy))
    ;[first,both,motor,cost,months,price,occupied,left,copy.firstResearch,paid,active,final.patents.cases[key].filed===filed,
      final.network.upgrades.filter(k=>k===id).length,final.skills.length===new Set(final.skills).size,final.presses.every(p=>!p.retrofit)]
  `)
  assert.deepEqual([...results],[1,'Braucht Rollenbahnen und Motoren','Braucht Motoren',264,3,264,'Labor belegt',2,72,true,true,true,1,true,true])
})

test('a passive workshop gets one card for the 1957 rollers and the 1963 ram, without a patent or purchase',()=>{
  const results=model(`
    const s=startShift()
    s.nextIncident=1e6
    s.money=10000
    const press=s.presses[0]
    const before=yr=>{
      s.month=releaseMonth(yr)-1
      s.time=s.month*MONTH
      adoptStandards(s)
    }
    const buy=(o,cost)=>{
      const q=retrofitQuote(s,o,true),money=s.money
      if(q.status!=='ready'||!orderRetrofit(s,q.token)||orderRetrofit(s,q.token)||money-s.money!==cost) throw Error(q.status)
      advanceRetrofits(s,q.seconds)
      if(hardwareRate(s,o)!==q.nextRate) throw Error(q.next)
    }
    const release=id=>{
      if(hasTech(s,id)||retrofitQuote(s,press,true).status==='ready') throw Error('Early '+id)
      const late=techIssue(s,id)
      const balance=s.money
      learn(s,id)
      if(s.money!==balance||s.research) throw Error('Paid for public knowledge')
      const parallel=structuredClone(s)
      grantTechnology(parallel,id)
      monthEnd(parallel)
      monthEnd(s)
      if(s.money!==parallel.money||s.completedResearch!=null||s.firstResearch!=null||s.patents.cases[patentKey(id)])
        throw Error('Public design affected cash, patents or own research')
      const notes=s.noticeBoard.filter(n=>n.key==='standards')
      if(notes.length!==1||!notes[0].retrofits?.free) throw Error('Expected one release card')
      const {targets}=notes[0].retrofits
      const copy=deserialize(serialize(s))
      if(copy.messages.length!==s.messages.length||copy.noticeBoard.length!==s.noticeBoard.length||adoptStandards(copy).length)
        throw Error('Replayed unlock')
      const quote=retrofitQuote(copy,copy.presses[0],true)
      return [late,targets.sort().join(),quote.stage,quote.status,quote.price]
    }
    before(1957)
    buy(press,24)
    const rollers=release(9)
    buy(press,55)
    before(1963)
    const ram=release(hydraulicTech)
    const a=retrofitQuote(s,press,true)
    s.money=a.price-1
    const poor=retrofitQuote(s,press,true).status
    const refused=!orderRetrofit(s,a.token)
    s.money=a.price
    buy(press,105)
    ;[...rollers,...ram,poor,refused,s.money,press.retrofit.stage,!s.presses[1].retrofit]
  `)
  assert.deepEqual([...results],['Kostenlos ab 1957','a1-2,f1-1,f2-1',2,'ready',55,
    'Kostenlos ab 1963','a1-3',3,'ready',105,'funds',true,0,4,true])
})

test('a standard preserves paid work, an early unlock stays quiet, and older companies catch up silently',()=>{
  const results=model(`
    const s=startShift()
    s.month=releaseMonth(1957)-2
    s.time=s.month*MONTH
    s.money=5000
    s.nextIncident=1e6
    adoptStandards(s)
    grantTechnology(s,productTech(21))
    patentOffice(s).ahead=true
    learn(s,hydraulicTech)
    if(s.research) throw Error('Rollenbahnen are still required')
    const q=retrofitQuote(s,s.presses[0],true)
    if(!orderRetrofit(s,q.token)) throw Error('No paid drive')
    advanceRetrofits(s,3)
    const progress=JSON.stringify(s.presses[0].fitting)
    const copy=deserialize(serialize(s))
    monthEnd(copy)
    monthEnd(copy)
    const n=copy.noticeBoard.find(n=>n.key==='standards')
    if(progress!==JSON.stringify(copy.presses[0].fitting)) throw Error('Interrupted installation')
    const old=startShift()
    old.month=releaseMonth(1964)
    old.time=old.month*MONTH
    const catchup=deserialize(serialize(old))
    const early=startShift()
    early.money=2000
    patentOffice(early).ahead=true
    learn(early,9)
    monthEnd(early)
    monthEnd(early)
    const paid=early.noticeBoard.find(n=>n.retrofits)
    early.month=releaseMonth(1957)-1
    adoptStandards(early)
    monthEnd(early)
    const january=early.noticeBoard.find(n=>n.key==='standards')
    ;[n.retrofits.targets.join(),hasTech(catchup,hydraulicTech),!catchup.noticeBoard?.length,
       catchup.money===old.money,!catchup.firstResearch,paid.retrofits.targets.join(),paid.retrofits.free,early.firstResearch,!january.retrofits]
  `)
  assert.deepEqual([...results],['f1-1,f2-1',true,true,true,true,'f1-1,f2-1',false,9,true])
})

test('paid and public unlocks at one settlement share an invitation without taking over a patent action',()=>{
  const results=model(`
    const s=startShift()
    s.nextIncident=1e6
    s.money=1000
    s.month=releaseMonth(1955)-2
    s.time=s.month*MONTH
    learn(s,9)
    monthEnd(s)
    monthEnd(s)
    const copy=deserialize(serialize(s))
    const notes=copy.noticeBoard.filter(n=>n.retrofits)
    const {targets,project,free}=notes[0].retrofits
    ;[notes.length,targets.join(),notes[0].key,project,free,copy.firstResearch,copy.patents.popup,!copy.patents.cases.p1]
  `)
  assert.deepEqual([...results],[1,'a1-1,a2-1,f1-1,f2-1','standards',9,true,9,'t9',true])
})

test('malformed machine invitations cannot enter the saved research history',()=>{
  for(const payload of ['n.retrofits=null','r.project=73','r.alternate=0','r.free=true','r.targets=[1]',
    "r.targets=['a7-1']","r.targets=['a1-6']","r.targets=['a1-1','a1-2']"]) {
    assert.throws(()=>model(`
      const s=startShift()
      learn(s,1)
      monthEnd(s)
      monthEnd(s)
      const n=s.noticeBoard.find(n=>n.retrofits),r=n.retrofits
      `+payload+';deserialize(serialize(s))'),/Dateiformat/)
  }
})
