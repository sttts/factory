const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('each new map has connected trades, a working quay and an affordable first acquisition',()=>{
  const counts=model(`
    const layouts=new Set(),industries=new Set(),styles=new Set(),sizes=new Set(),brands=new Set()
    for(let i=0;i<96;i++) {
      const product=[0,1,9,16][i%4]
      const s=startShift(undefined,product,i)
      const list=s.network.plants.map(siteFor)
      if(list.length!==9||new Set(list.map(f=>f.name)).size!==9) throw Error('duplicate at '+i)
      if(list[8].product!==14||list[8].gate[1]!==19.5||list[0].material!==0) throw Error('gate')
      const goods=list.map(f=>f.product)
      const ranks=s.network.plants.slice(3,8).map(p=>plantRank(s,p))
      if(!ranks.includes(0)||!ranks.includes(5)) throw Error('missing wealth contrast')
      if(!goods.includes(9)||!goods.some(id=>[10,23].includes(id))) throw Error('wood')
      if(product===16&&(!goods.includes(16)||!goods.includes(17))) throw Error('textiles')
      if(product===1&&!goods.includes(1)) throw Error('metal')
      if(plantBidLimit(s,plantAt(s,1))>500) throw Error('unaffordable')
      layouts.add(goods.join())
      for(const p of s.network.plants) {
        const f=siteFor(p)
        if(f.slot!==p.id||p.stock[f.material]!==f.lot*p.level||!f.owner||!f.greeting) throw Error('wrong kit')
        brands.add(f.name)
        industries.add(f.product)
        styles.add(p.charter.style)
        sizes.add(p.level)
      }
    }
    ;[layouts.size,industries.size,styles.size,sizes.size,brands.size]
  `)
  assert.ok(counts[0]>80)
  assert.ok(counts[1]>=12)
  assert.deepEqual([...counts].slice(2,4),[4,2])
  assert.ok(counts[4]>=24)
})

test('district rolls are isolated from the economic stream, other slots and historical games',()=>{
  const flags=model(`
    const legacy=startShift(),old=serialize(legacy)
    const s=startShift(undefined,0,45)
    const before=serialize(s)
    const next=startShift(undefined,0,47)
    const again=deserialize(before)
    const same=startShift(undefined,0,45)
    const map=s=>s.network.plants.map(p=>siteFor(p).owner+' '+siteFor(p).product).join()
    ;[before===serialize(same),before===serialize(again),map(again)===map(s),map(next)!==map(s),
      legacy.seed===s.seed,JSON.stringify(legacy.contracts)===JSON.stringify(s.contracts),
      !legacy.network.district,old===serialize(deserialize(old)),siteFor(legacy.network.plants[3])===sites[4]]
  `)
  assert.deepEqual([...flags],Array(9).fill(true))
})

test('opening dates follow local conditions and construction survives reloads without changing industries',()=>{
  const all=model(`
    const kinds=new Set()
    for(let i=0;i<30;i++) {
      let s=startShift(undefined,0,i)
      s.crisis=i%2?6:0
      for(const year of [1978,1989,2003]) {
        s.month=releaseMonth(year)
        s.time=s.month*MONTH
        openIndustries(s)
        const plan=s.network.district.plan
        if(!plan) throw Error('no plan '+year)
        const id=s.network.plants.length+1
        const site=incomingSite(s,id)
        kinds.add(plan.kind)
        if(plan.opens<research[site.product][1]+(s.crisis?2:0)) throw Error('premature')
        s.month=releaseMonth(plan.opens)-24
        s.time=s.month*MONTH
        const project=upcomingWorks(s)
        if(!project||project.site.name!==site.name||project.left!==24) throw Error('wrong site')
        s=deserialize(serialize(s))
        if(upcomingWorks(s).site.owner!==site.owner) throw Error('different owner')
        s.month=project.opening
        s.time=s.month*MONTH
        openIndustries(s)
        const p=plantAt(s,id)
        if(siteFor(p).product!==site.product||siteFor(p).name!==site.name) throw Error('changed industry')
        runNeighbour(s,p,siteFor(p),MONTH)
        if(!p.completed) throw Error('no output '+site.product)
        s=deserialize(serialize(s))
      }
      if(s.network.plants.length!==12||upcomingWorks(s)) throw Error('missing works')
    }
    kinds.size
  `)
  assert.equal(all,9)
})

test('a rival branch retains its parent identity through construction, saving and another slot',()=>{
  const result=model(`
    function expand(seed) {
      let s=startShift(undefined,0,seed)
      const founder=4,p=plantAt(s,founder)
      const product=directorProfile(p).fields[0]
      const plan={product,founder,start:0,opening:1}
      const planned=plannedBranch(s,100,plan)
      s.network.land={100:{owner:founder,price:170,plan}}
      s=deserialize(serialize(s))
      s.month=1
      s.time=MONTH
      openBranches(s)
      const loaded=deserialize(serialize(s))
      const q=plantAt(loaded,100)
      if(siteFor(q).name!==planned.name||siteFor(q).owner!==siteFor(p).owner||
        directorProfile(q).bio!==directorProfile(p).bio) throw Error('renamed branch')
      return siteFor(q).name
    }
    new Set(Array.from({length:16},(_,i)=>expand(i))).size
  `)
  assert.ok(result>=5)
})

test('a save cannot move a shipyard inland, duplicate owners or invent unregistered recipes',()=>{
  const n=model(`
    let rejected=0
    const cases=[s=>s.network.district.seed=-1,s=>s.network.district.version++,
      s=>s.network.plants[0].charter.variant=2,s=>s.network.plants[0].charter.style=4,
      s=>s.network.plants[3].charter.kind=9,s=>s.network.plants[4].charter.kind=400,
      s=>s.network.plants[5].charter=s.network.plants[4].charter,
      s=>s.network.district.plan={kind:12,style:1,variant:0,tier:0,opens:1980}]
    for(const edit of cases) {
      const s=startShift(undefined,0,7)
      edit(s)
      try {deserialize(serialize(s))} catch(e) { if(e.message==='Dateiformat') rejected++ }
    }
    rejected
  `)
  assert.equal(n,8)
})

test('localizations cover every charter, invitation, owner, advertisement and personality',()=>{
  const count=model(`
    compileMessages()
    const lines=['Verhandlungsstil',...directorStyles.flatMap(d=>[d.bio,d.label]),...Object.values(tradeGreetings)]
    for(const firm of regionalFirms.slice(1)) {
      lines.push(firm.name,firm.owner)
      if(signVariants[firm.kind]) lines.push(...signVariants[firm.kind].slice(0,2))
    }
    for(let i=0;i<20;i++) {
      const s=startShift(undefined,0,i)
      for(const month of [2,5]) {
        s.month=month
        lines.push(worksAd(s))
      }
      lines.push(siteAt(s,1).name+' besuchen')
    }
    for(const line of lines) if(!messages.has(line)) throw Error(line)
    Object.keys(languageNames).length
  `,['i18n','lang-district','lang-plants','lang-action-help','lang-satire'])
  assert.equal(count,7)
})

test('three districts progress past 2025 with local firms, expansions and regular save round trips',()=>{
  const results=model(`
    const districts=new Set()
    for(const seed of [10,11,12]) {
      let s=startShift(undefined,0,seed)
      for(let month=1;month<=920;month++) {
        s.month=month
        s.time=month*MONTH
        refreshMarket(s)
        adoptStandards(s)
        openIndustries(s)
        advanceNetwork(s,0)
        if(month%12===1||s.network.district.plan&&month%6===0) {
          const snapshot=serialize(s)
          s=deserialize(snapshot)
          if(serialize(s)!==snapshot) throw Error('drift at '+month)
        }
      }
      if(s.network.plants.length!==12||!s.network.branches?.length) throw Error('no expansion')
      districts.add(s.network.plants.slice(9).map(p=>siteFor(p).product).join())
    }
    districts.size
  `)
  assert.ok(results>=2)
})

test('neighbours outbid the player under the sign actually displayed at the gate',()=>{
  const counts=model(`
    const seen=new Set()
    for(let i=0;i<24;i++) {
      const s=startShift(undefined,0,i)
      if(!bidForLand(s,100)) throw Error('cannot bid')
      const a=s.network.auction
      s.time=a.next
      advanceAuction(s)
      const owner=siteFor(plantAt(s,a.leader))
      if(!s.message.includes(owner.name)) throw Error(s.message)
      seen.add(owner.name)
    }
    seen.size
  `)
  assert.ok(counts>=2)
})
