'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a rival keeps priority even after a takeover, a raw supplier never wins, own factories share totals',()=>{
  const results=model(`
    let s=startShift({directorName:"O'Neil",companyName:'Frosch & Töchter'})
    for(let i=0;i<560;i++) tick(s,.1,false)
    const b=s.editions,tin=b.pages.find(e=>e.product===0)
    if(!tin?.world||tin.successor||!b.made[0]||b.first[9]!==4||b.made[9]) throw Error('Wrong race')
    const p=plantAt(s,4)
    p.owned=true
    p.stock[9]+=100
    runNeighbour(s,p,siteFor(p),MONTH)
    if(!b.made[9]||b.pages.at(-1).world) throw Error('Rewritten priority')
    const old=b.made[9]
    packedForRecord(s,9)
    s.identity.companyName='Neue Firma'
    s.mayor={successor:true}
    ;[b.made[9]-old,tin.companyName,tin.successor,b.first[9]]
  `)
  assert.deepEqual([...results],[1,'Frosch & Töchter',false,4])
})

test('all 62 products have separate production runs with no reprints after reload or preview',()=>{
  assert.equal(model(`
    let s=startShift()
    for(let id=0;id<products.length;id++) {
      editionOutput({...s,design:true},id)
      editionOutput({...s,trial:true},id)
      for(let j=0;j<99;j++) packedForRecord(s,id)
    }
    if(s.editions.pages.length!==products.length) throw Error('Early issue')
    s=deserialize(serialize(s))
    for(let id=0;id<products.length;id++) {
      for(let j=99;j<1001;j++) packedForRecord(s,id)
      const pages=s.editions.pages.filter(e=>e.product===id)
      if(pages.map(e=>e.qty).join()!=='1,100,1000'||!pages[0].world||pages[2].world) throw Error(id)
    }
    const saved=serialize(s)
    if(serialize(deserialize(saved))!==saved) throw Error('Changed on reload')
    const legacy=JSON.parse(saved)
    delete legacy.state.editions
    const old=deserialize(JSON.stringify(legacy))
    packedForRecord(old,1)
    if(!old.editions.legacy||old.editions.pages[0].world) throw Error('Invented a world first')
    s.editions.pages.length
  `),186)
})

test('a paired construction plan only goes to press on handover, a subsequent move stays quiet',()=>{
  const pages=model(`
    let s=startShift(null,9,1)
    arrangeWorkshop(s,0)
    s.money=2000
    const q=parallelPlan(s)
    if(!orderRemodel(s,q.plan)||s.editions.pages.length) throw Error('Premature ceremony')
    s=deserialize(serialize(s))
    s.time=s.remodel.until
    finishWork(s)
    const press=lineMachine(s,s.lines[0].id)
    startAssembly(s,press,4)
    press.buildFrom=[1,3]
    holdLine(s.lines[0],s.time+4)
    s.time+=4
    finishWork(s)
    const saved=deserialize(serialize(s))
    saved.editions.pages.map(p=>p.type||p.kind).sort()
  `)
  assert.deepEqual([...pages],['bench','finish-wood','line'])
})

test('research, rebuilding a specific machine and a granted patent each get one datable portrait',()=>{
  const pages=model(`
    let s=startShift(null,0,1)
    learn(s,1)
    for(let i=0;i<800&&s.research;i++) tick(s,.1,false)
    if(!orderRetrofit(s,retrofitQuote(s,s.presses[1]).token)) throw Error('No drive')
    if(s.editions.pages.some(e=>e.kind==='upgrade'||e.kind==='patent')) throw Error('Too early')
    s=deserialize(serialize(s))
    advanceRetrofits(s,6)
    const before=serialize(s)
    s=deserialize(before)
    const e=s.editions.pages.find(e=>e.kind==='upgrade')
    if(printedTool(e).name!=='Deckelpresse'||e.months.length!==1) throw Error('Wrong machine')
    const office=patentOffice(s)
    for(const key of ['mpress','t9','p1']) office.cases[key]={created:s.month,filed:s.month}
    s.month+=patentReview-1
    patentMonth(s)
    adoptStandards(s)
    s.month++
    patentMonth(s)
    s.month+=patentTerm
    patentMonth(s)
    s.editions.pages.map(e=>e.key||e.kind).filter(k=>k!=='product')
  `)
  assert.deepEqual([...pages],['research','upgrade','p1','mpress','t9'])
})

test('invalid historic facts are rejected before reaching the typesetter',()=>{
  for(const mutation of ['b.pages[0].month=8','b.made[0]=-1','b.pages[0].product=99','b.first[0]=1','b.pages[0].model="missing"']) {
    assert.throws(()=>model(`
      const s=startShift()
      packedForRecord(s,0)
      const b=s.editions
      ${mutation}
      deserialize(serialize(s))
    `))
  }
})
