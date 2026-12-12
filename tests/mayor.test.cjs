const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a visit costs real cash, gifts stay private and donations reach the local paper',()=>{
  const results=model(`
    let s=deserialize(serialize(startShift()))
    const mood=mayorMood(s)
    if(s.mayor||!meetMayor(s,'gift')||meetMayor(s,'donate')) throw Error('visit')
    const privateGift=s.network.reputation
    s=deserialize(serialize(s))
    s.month=2
    if(meetMayor(s,'gift')) throw Error('too soon')
    s.month=3
    if(!meetMayor(s,'donate')) throw Error('donation')
    s.month=4
    publish(s)
    const issue=s.news[0]
    s.month=5
    publish(s)
    ;[mood.mood,privateGift,s.money,s.network.reputation,s.mayor.favor,issue.town.includes('Feuerwehr'),!s.news[0].town]
  `)
  assert.deepEqual([...results],[50,40,148,43,62,true,true])
})

test('personal mood fluctuates without consuming random numbers or changing public opinion',()=>{
  const result=model(`
    const s=startShift(),seed=s.seed
    const moods=Array.from({length:12},(_,i)=>{s.month=i;return mayorMood(s).mood})
    const normal=mayorMood(s).mood
    s.strike=true
    const bad=mayorMood(s).mood
    const job={name:'Krümel'}
    customerResult(s,job,false)
    const first=s.mayor.favor
    customerResult(s,job,true)
    ;[new Set(moods).size>3,normal>bad,seed===s.seed,first,s.mayor.favor,s.network.reputation]
  `)
  assert.deepEqual([...result],[true,true,true,51,48,35])
})

test('only new local deadlines and branch permits reflect the mayor’s mood',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    s.seed=1000
    if(!meetMayor(s,'bribe')||s.mayor.action!=='bribe') throw Error('deal')
    const after=s.money
    bidForLand(s,105)
    buildBranch(s,105,0)
    audit(s,'Gewerbeaufsicht')
    changeFavor(s,-100)
    s.fumes=30
    audit(s,'Umweltamt')
    s.presses[0].health=18
    audit(s,'Qualitätsaudit')
    bidForLand(s,104)
    buildBranch(s,104,0)
    const copy=deserialize(serialize(s))
    ;[after,copy.network.land[105].plan.opening,copy.network.land[104].plan.opening,...copy.checks.map(c=>c.due)]
  `)
  assert.deepEqual([...result],[9950,1,3,3,1,2])
})

test('a scandal costs the envelope and fine, persists in the paper and reaches the board once',()=>{
  const result=model(`
    const s=startShift()
    s.money=3000
    tradeEquity(s,40)
    const before=s.money
    s.seed=1
    meetMayor(s,'bribe')
    const loss=before-s.money,initial=s.network.reputation
    const copy=deserialize(serialize(s))
    copy.nextIncident=50
    book(copy,363,'Customer','sale')
    for(let i=0;i<3;i++)monthEnd(copy)
    const b=copy.listing
    const {fine,risk}=mayorTerms(copy)
    boardMonth(copy)
    ;[loss,initial,s.mayor.favor,s.mayor.remaining,copy.visits.scandals,copy.news[2].extra,
      copy.news[2].town.includes('Rathaus'),!copy.news[1].town,b.scandals,b.trust,risk,fine]
  `)
  assert.deepEqual([...result],[350,4,0,12,1,true,true,true,1,70,45,400])
})

test('open violations stall recovery and a donation cannot buy out the remaining months',()=>{
  const result=model(`
    const s=startShift()
    s.money=10000
    s.nextIncident=50
    s.seed=1
    meetMayor(s,'bribe')
    s.checks.push({authority:'Gewerbeaufsicht',due:2})
    monthEnd(s)
    monthEnd(s)
    const blocked=s.mayor.remaining
    monthEnd(s)
    if(meetMayor(s,'gift')||meetMayor(s,'bribe')||!meetMayor(s,'donate')) throw Error('probation')
    const during=s.mayor.remaining
    const copy=deserialize(serialize(s))
    for(let i=0;i<11;i++) monthEnd(copy)
    ;[blocked,during,copy.mayor.remaining,copy.network.reputation,copy.mayor.favor,canMeetMayor(copy,'gift')]
  `)
  assert.deepEqual([...result],[12,11,0,19,29,true])
})

test('the town rejects missing funds, unknown actions and forged save fields',()=>{
  const result=model(`
    const s=startShift()
    s.money=10
    if(meetMayor(s,'bribe')||meetMayor(s,'unknown')||meetMayor(s,'gift')||s.mayor) throw Error('unpaid')
    s.money=1000
    meetMayor(s,'gift')
    ;[{favor:101},{favor:-1},{action:'other'},{remaining:13},{remaining:3},{met:8},{fault:2}].every(patch=>{
      const copy=deserialize(serialize(s))
      Object.assign(copy.mayor,patch)
      try {deserialize(serialize(copy))} catch(e) {return e.message==='Dateiformat'}
      return false
    })
  `)
  assert.equal(result,true)
})
