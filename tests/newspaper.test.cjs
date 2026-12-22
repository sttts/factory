const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('opening copy belongs to the trade, with fresh local columns and seven complete editions',()=>{
  model(`
    compileMessages()
    const printed=new Set()
    for(const id of Object.keys(startingIndustries).map(Number)) {
      const titles=new Set(),jokes=new Set()
      for(let seed=0;seed<16;seed++) {
        const n=startShift(null,id,seed).news[0]
        if(n.extra||n.headline.includes('Kunst der kurzen Wege')) throw Error(n.headline)
        titles.add(n.headline)
        jokes.add(n.local)
        for(const code of Object.keys(languageNames)) {
          setLanguage(code)
          for(const text of [n.headline,n.lead,n.humor]) {
            if(!text||code!=='de'&&tr(text)===text) throw Error(code+' '+text)
          }
        }
      }
      if(titles.size!==openingHeadlines[id].length||jokes.size<2) throw Error('Uniform opening for '+id)
      for(const title of titles) {
        if(printed.has(title)) throw Error('Shared opening '+title)
        printed.add(title)
      }
    }
    setLanguage('en')
    if(!tr(startShift(null,9).news[0].ticker).startsWith('The unit price for Logs is ')) throw Error('Timber quote')
  `,['i18n','lang-action-help','lang-stories','lang-industry','lang-satire','lang-products'])
})

test('quiet years avoid recent headlines and preserve old issues and the next draw on reload',()=>{
  model(`
    const s=startShift(null,0,112350)
    const legacy=s.news[0]
    legacy.headline='Erna Kroll und die Kunst der kurzen Wege'
    const jokes=new Set()
    for(let month=1;month<=96;month++) {
      s.month=month
      s.time=month*MONTH
      s.contracts[0].name=customers[month%customers.length]
      s.contracts[0].qty=month*6
      const seed=s.seed,n=frontPage(s)
      if(s.seed!==seed) throw Error('Story changed the simulation')
      if(!n.extra&&s.news.slice(0,12).some(old=>old.headline===n.headline)) throw Error('Repeated '+n.headline)
      if(n.headline.includes(' sucht ')&&s.news.slice(0,12).some(old=>old.headline.includes(' sucht '))) throw Error('Repeated offer')
      if(n.headline.includes('Kunst der kurzen Wege')) throw Error('No blocked door')
      if(n.headline==='Ein Blick ins Lager von Blechstadt'&&!n.lead.includes('Im Lager')) throw Error('Missing stock')
      if(s.news.slice(0,15).some(old=>old.local===n.local)) throw Error('Recent quip')
      jokes.add(n.local)
      if(month%12===0) {
        const copy=deserialize(serialize(s))
        if(copy.news.at(-1).headline!==legacy.headline) throw Error('Rewritten archive')
        const next=frontPage(copy)
        if(n.headline!==next.headline||n.humor!==next.humor) throw Error('Rerolled the paper')
      }
      publish(s)
    }
    if(jokes.size!==localQuips.length) throw Error('Unreachable column')
    s.month++
    s.cart.stopped=true
    const n=frontPage(s)
    if(n.local!=='jam'||n.headline!==employee(s,2).name+' und die Kunst der kurzen Wege') throw Error(n.headline)
  `)
})

test('both ad spaces respect the year and avoid recent neighbours without moving the simulation clock or random stream',()=>{
  const result=model(`
    const launches=new Map(classifiedCampaigns.map(c=>[c.text,c.since]))
    const opening=new Set(),counts=[]
    for(let seed=0;seed<8;seed++) {
      const s=startShift(undefined,0,seed)
      const start=s.seed,seen=new Set(),banners=new Set()
      opening.add(s.news[0].houseAd)
      for(let month=0;month<960;month++) {
        s.month=month
        if(month) s.news.unshift({month,...issueAdverts(s)})
        const {ad,houseAd}=s.news[0]
        if(!ad||!houseAd.includes(' • ')||ad===houseAd) throw Error('Empty or repeated ad')
        for(const copy of [ad,houseAd]) {
          if(launches.get(copy)>year(s)) throw Error('Early '+copy)
          const name=advertiser(copy)
          if(s.news.slice(1,7).some(n=>name===advertiser(n.ad)||name===advertiser(n.houseAd))) throw Error('Recent '+copy)
        }
        if(s.news.slice(1,38).some(n=>ad===n.ad||houseAd===n.houseAd)) throw Error('Short rotation')
        seen.add(ad)
        banners.add(houseAd)
      }
      if(s.seed!==start||s.time!==0) throw Error('Advertising changed the simulation')
      counts.push(seen.size,banners.size)
    }
    ;[opening.size,Math.min(...counts)]
  `)
  assert.ok(result[0]>1)
  assert.ok(result[1]>=100)
})

test('the video shop updates its campaign twice without reprinting old copies',()=>{
  const result=model(`
    const s=startShift()
    const editions=[1988,1989,2007,2020].map(y=>{
      s.month=releaseMonth(y)
      return availableAdverts(s).filter(line=>advertiser(line)==='Vau Ha Ess')
    })
    ;[...editions.map(lines=>lines.length),...editions.flat()]
  `)
  assert.deepEqual([...result.slice(0,4)],[0,1,1,1])
  assert.match(result[4],/verliehen/)
  assert.match(result[5],/DVD/)
  assert.match(result[6],/Gärtner/)
})

test('a paper saved without a banner keeps its copy and the same next draw after reload',()=>{
  model(`
    const s=startShift(undefined,0,42)
    const first=s.news[0]
    delete first.houseAd
    const restored=deserialize(serialize(s))
    if(printedAdvert(restored.news[0])!==first.ad) throw Error('Reprinted a saved issue')
    s.month=restored.month=1
    const a=issueAdverts(s),b=issueAdverts(restored)
    if(a.ad!==b.ad||a.houseAd!==b.houseAd||a.houseAd===first.ad) throw Error('Unstable rotation')
  `)
})

test('each debut appears in January of its catalogue year, even when the lab is busy',()=>{
  const results=model(`
    const s=startShift()
    s.research={id:1,remaining:2}
    const seen=[]
    let specials=0
    for(s.month=1;s.month<=902;s.month++) {
      const n=frontPage(s)
      if(n.project!=null||n.idea!==-1||!n.progress) throw Error('Occupied lab')
      for(const id of n.inventions) {
        if((s.month+10)%12!==0||year(s)!==techniques[id][1]) throw Error('Wrong date')
        seen.push(id)
      }
      if(n.extra&&n.inventions.length) specials++
    }
    ;[seen.length,new Set(seen).size,techniques.filter(t=>t[1]>1950).length,specials,Object.keys(exhibition).length]
  `)
  const [count,unique,expected,specials,articles]=results
  assert.equal(count,expected)
  assert.equal(unique,expected)
  assert.equal(specials,articles)
})

test('the fair distinguishes new inventions from research that is feasible at the factory',()=>{
  const result=model(`
    const s=startShift()
    s.month=2
    publish(s)
    const jan=s.news[0]
    s.month=14
    publish(s)
    const process=s.news[0]
    s.month=12*(1990-1950)-10
    publish(s)
    const jit=s.news[0]
    s.network.upgrades.push(14)
    const ready=frontPage(s)
    ;[jan.headline,jan.project,jan.ideaMonths,jan.inventions.includes(25),jan.extra,process.project,process.extra,
      jit.inventions.includes(17),jit.project!==17,ready.project,ready.ideaCost,ready.ideaMonths]
  `)
  assert.deepEqual([...result],['Die Dose lernt Farbe',2,4,true,true,9,false,true,true,17,1250,5])
})

test('an original research quote and customer survive discounts, market changes and reloads',()=>{
  const result=model(`
    const s=startShift()
    s.skills.push(1,16)
    const n=frontPage(s)
    const product=techProduct(n.project)
    s.objects.push(commissionAsset(s,{...footprint('saw',1,10,0),health:100}))
    s.month++
    refreshMarket(s)
    s.news.unshift({...n,stories:[]})
    const saved=deserialize(serialize(s)).news[0]
    ;[product,saved.ideaCost,saved.buyer===n.buyer,saved.ideaCost>researchQuote(s,n.project).cost]
  `)
  assert.deepEqual([...result],[9,65,true,true])
})

test('lab completion is a special edition, with no repeat when production starts',()=>{
  const result=model(`
    const s=startShift()
    s.money=5000
    s.nextIncident=50
    learn(s,1)
    monthEnd(s)
    const busy=s.news[0]
    monthEnd(s)
    const edition=s.news[0]
    monthEnd(s)
    ;[busy.extra,busy.idea,edition.extra,edition.completed,edition.inventions.includes(2),
      s.skills.includes(1),s.news[0].extra,s.news[0].completed]
  `)
  assert.deepEqual([...result],[false,-1,true,1,true,true,false,null])
})

test('an ongoing crisis earns one extra edition, with a new one for a different emergency',()=>{
  const values=model(`
    const s=startShift()
    s.month=4
    disaster(s,'Wirtschaftskrise')
    publish(s)
    s.month++
    publish(s)
    s.month++
    disaster(s,'Feuer')
    publish(s)
    ;[...s.news.map(n=>n.extra),s.news[0].headline]
  `)
  assert.deepEqual([...values],[true,false,true,false,'Feuer in der Fabrik'])
})

test('bad archived technique references cannot crash the lab or paper when importing a save',()=>{
  for(const field of ['project=-1','completed=123456','inventions=[null]','idea="1"']) {
    assert.throws(()=>model(`
      const s=startShift()
      s.news[0].${field}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})
