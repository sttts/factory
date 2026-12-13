const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Step the newspaper calendar without simulating unrelated invoices and market events.
const calendar=`
  let s=startShift()
  function issue(capital) {
    s.money+=capital-wealth(s)
    s.time=++s.month*MONTH
    publish(s)
    return s.news[0].tribute
  }
`

test('each monument gets one front page, persists and returns after losses without a second collection',()=>{
  const results=model(calendar+`
    const stages=[11999,12000,89999,90000,499999,500000].map(issue)
    s=deserialize(serialize(s))
    const after=[1000000,250000,30000,11999,500000].map(n=>{
      issue(n)
      const {gift,tier}=officeStatus(s)
      return [gift?.art,tier].join('/')
    })
    ;[...stages,...after,s.news.filter(n=>n.tribute).length]
  `)
  assert.deepEqual([...results],[undefined,'chef-stein',undefined,'chef-kupfer',undefined,'chef-gold',
    'chef-gold/18','chef-kupfer/16','chef-stein/11','/8','chef-gold/17',3])
})

test('even a millionaire receives the bust first, with no deduction from pay or the till',()=>{
  const result=model(calendar+`
    delete s.milestones
    s.money+=1100000-wealth(s)
    const balance=()=>JSON.stringify([s.money,s.ledger,payroll(s),s.workers.map(w=>w.wage)])
    const before=balance()
    const stages=[1,2,3,4].map(()=>issue(1100000))
    ;[...stages,before===balance()]
  `)
  assert.deepEqual([...result],['chef-stein','chef-kupfer','chef-gold',undefined,true])
})

test('borrowing does not earn a statue and staff wait through a strike, low morale and overdraft',()=>{
  const result=model(calendar+`
    s.money+=11999-wealth(s)
    borrow(s,500,false)
    const debt=s.debt,loan=issue(wealth(s))
    s.mood=59
    const sad=issue(1000000),pending=officeStatus(s).tier
    s.mood=60
    s.strike=1
    const strike=issue(1000000)
    s.strike=0
    s.assetValue+=s.money+1
    s.money=-1
    const overdrawn=issue(wealth(s))
    ;[debt,loan,sad,pending,strike,overdrawn,issue(wealth(s)+1)]
  `)
  assert.deepEqual([...result],[500,undefined,undefined,15,undefined,undefined,'chef-stein'])
})

test('only a visible gift blocks the gate for construction and pedestrian routes',()=>{
  const result=model(calendar+`
    const {x,y}=tributeSquare,road=footprint('road',x,y,0)
    const gate=()=>[buildingIssue(s,road),buildingIssue(newRemodel(s).draft,road),mapOf(s).costs[cell(x,y)]]
    const before=gate()
    issue(12000)
    const after=gate()
    s.money-=1000
    checkLandmarks(s)
    const loss=gate()
    s.money+=1000
    checkLandmarks(s)
    ;[...before,...after,...loss,...gate()]
  `)
  const free=['','',10],blocked=['Ehrenplatz am Werkstor','Ehrenplatz am Werkstor',0]
  assert.deepEqual([...result],[...free,...blocked,...free,...blocked])
})

test('a road built before the donation stays usable and moves the bust across the street',()=>{
  const result=model(calendar+`
    const {x,y}=tributeSquare,road=footprint('road',x,y,0)
    const built=addBuilding(s,road)
    s=deserialize(serialize(s))
    const gift=issue(12000)
    ;[built,gift,mapOf(s).costs[cell(x,y)],s.objects[0].type,tributeLocation(s).y>15,buildingIssue(s,road)]
  `)
  assert.deepEqual([...result],[true,'chef-stein',14,'road',true,'Feld belegt'])
})

test('the first actual month end unlocks the gift, and the next month keeps the same statue',()=>{
  const results=model(`
    const s=startShift()
    s.money=16000
    const before=officeStatus(s).gift
    for(let i=0;i<60*MONTH+1;i++) tick(s)
    const first=s.news[0].tribute
    const copy=deserialize(serialize(s))
    for(let i=0;i<60*MONTH;i++) tick(copy)
    ;[before,first,copy.news[0].tribute,officeStatus(copy).gift.art]
  `)
  assert.deepEqual([...results],[undefined,'chef-stein',undefined,'chef-stein'])
})
