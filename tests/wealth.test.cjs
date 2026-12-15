const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=(cash='foundingCash')=>`
  let s=startShift()
  s.money=${cash}
  const at=n=>{s.money+=n-wealth(s);checkLandmarks(s)}
  const next=()=>{s.time=(++s.month)*MONTH;checkLandmarks(s)}
  checkLandmarks(s)
`

test('the catalogue follows real tiers, the correct era and the single net balance',()=>{
  const results=model(workshop()+`
    const first=wealthGoal(s).id
    const list=wealthRewards.map(goal=>goal.id)
    const threshold=wealthById.get('car1').at
    const before=wealth(s)
    chooseWealthGoal(s,'car1')
    borrow(s,500,false)
    checkLandmarks(s)
    const net=wealth(s)
    at(1850)
    const progress=Math.round(100*wealth(s)/threshold)
    at(2599.99)
    const below=directorCar(wealth(s)).name
    at(2600)
    const car=directorCar(wealth(s))
    ;[first,list.length,new Set(list).size,threshold,net===before,s.debt,progress,below,car.name,
      directorBadge(car,1).name,fenceGrade(wealth(s)),s.wealthGoals.first.car1,wealthGoal(s).id]
  `)
  assert.deepEqual([...results],['office3',32,32,2600,true,500,71,'Alter VW Käfer','Käfer de Luxe','Sportkompakter',1,0,'car1'])
})

test('the same ambition survives a downturn and a reload without another catalogue or unveiling',()=>{
  // The new opening balance would already trigger the office catalogue before the car was pinned.
  const results=model(workshop(200)+`
    const card=()=>wealthCard(s)?.id
    const cash=()=>JSON.stringify([s.ledger,s.assetValue])
    const baseline=cash()
    chooseWealthGoal(s,'car1')
    at(2300)
    const first=card()
    s=deserialize(serialize(s))
    const after=card()
    next()
    next()
    const later=card()
    at(2600)
    const month=s.wealthGoals.first.car1
    at(2300)
    const poorer=directorCar(wealth(s)).name
    s=deserialize(serialize(s))
    next()
    at(2600)
    const recovered=directorCar(wealth(s)).name
    const pinned=wealthGoal(s).id
    chooseWealthGoal(s,'next')
    const auto=wealthGoal(s).id
    at(2599)
    ;[first,after,later,month,poorer,recovered,pinned,s.wealthGoals.first.car1,s.wealthGoals.cards.car1,
      auto,wealthGoal(s).id,baseline===cash(),s.wealthGoals.recent]
  `)
  assert.deepEqual([...results],['car1','car1',undefined,2,'Alter VW Käfer','Käfer de Luxe','car1',2,0,'office6','office6',true,undefined])
})

test('an overnight fortune still needs the actual staff collections for the wreath and fountain',()=>{
  const results=model(workshop()+`
    at(1000000)
    const first=()=>Object.keys(s.wealthGoals.first).length
    const out=[first()]
    for(const [mood,strike] of [[59,0],[60,1],[60,0],[60,0],[60,0]]) {
      Object.assign(s,{mood,strike})
      next()
      publish(s)
      checkLandmarks(s)
      out.push(first(),officeStatus(s).tier)
    }
    const balance=s.money
    at(1000)
    next()
    at(1000000)
    publish(s)
    ;[...out,s.wealthGoals.first.office16,s.wealthGoals.first.office18,s.news.filter(n=>n.tribute).length,s.money===balance]
  `)
  assert.deepEqual([...results],[27,27,15,27,15,29,16,30,16,32,18,3,5,3,true])
})

test('legacy saves infer established tiers quietly, and imported goal histories are bounded',()=>{
  const results=model(`
    let s=startShift()
    s.month=12
    s.time=MONTH*s.month
    s.estate={level:3}
    const before=serialize(s)
    s=deserialize(before)
    const unchanged=serialize(s)===before
    checkLandmarks(s)
    const g=s.wealthGoals
    const old=[g.first.house3,g.recent,g.first.gift1]
    g.pin='toString'
    g.first.bogus=13
    g.first.gift3=1e6
    g.cards.office9='0'
    const stored=deserialize(serialize(s)).wealthGoals
    ;[unchanged,...old,stored.pin,stored.first.bogus,stored.first.gift3,stored.cards.office9]
  `)
  assert.deepEqual([...results],[true,-1,undefined,undefined,undefined,undefined,undefined,undefined])
})
