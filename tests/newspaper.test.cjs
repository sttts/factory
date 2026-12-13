const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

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
