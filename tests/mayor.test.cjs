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
  assert.deepEqual([...results],[50,40,248,43,62,true,true])
})

test('food reaches the shelter for one quarter and the mayor remembers the donor',()=>{
  const result=model(`
    let s=startShift()
    s.money=24
    if(meetMayor(s,'shelter')||s.mayor||s.money!==24) throw Error('unfunded pledge')
    s.money=200
    let paid
    onPayment=(_,amount,reason,spot)=>{paid=spot===shelterDoor&&amount===-25&&reason.includes('Tierheim')}
    if(!meetMayor(s,'shelter')||meetMayor(s,'shelter')||meetMayor(s,'gift')) throw Error('audience')
    s=deserialize(serialize(s))
    const after=[s.money,s.mayor.favor,s.network.reputation,mayorMood(s).mood,shelterStocked(s)]
    s.month=1
    publish(s)
    if(!s.news[0].town.includes('Kater Kalle')) throw Error('local paper')
    s.month=2
    publish(s)
    if(s.news[0].town||canMeetMayor(s,'shelter')||!shelterStocked(s)) throw Error('second donation')
    s.month=3
    ;[paid,...after,shelterStocked(s),meetMayor(s,'shelter'),s.money]
  `)
  assert.deepEqual([...result],[true,175,55,41,55,true,false,true,150])
})

test('the shelter grows once per paid quarter, outlasts the food and accepts gifts at capacity',()=>{
  const results=model(`
    let s=startShift()
    s.money=1000
    const levels=[]
    for(let i=0;i<5;i++) {
      if(shelterStocked(s)||!meetMayor(s,'shelter')||meetMayor(s,'shelter')) throw Error('quarter')
      s.month+=3
      s=deserialize(serialize(s))
      levels.push(s.mayor.shelterLevel)
    }
    if(!meetMayor(s,'gift')) throw Error('meeting')
    const copy=deserialize(serialize(s))
    ;[...levels,copy.mayor.shelterLevel,copy.money,shelterStocked(copy)]
  `)
  assert.deepEqual([...results],[1,2,3,4,4,4,863,false])
})

test('old gifts are recovered once from the archive and the unprinted month',()=>{
  const result=model(`
    let s=startShift()
    function legacy() {
      delete s.mayor.shelterLevel
      delete s.mayor.giving
      s=deserialize(serialize(s))
      return s.mayor.shelterLevel
    }
    meetMayor(s,'shelter')
    const paid=legacy()
    s.month=1
    publish(s)
    const printed=legacy()
    s.month=3
    meetMayor(s,'shelter')
    const both=legacy()
    s.month=4
    publish(s)
    s.month=6
    meetMayor(s,'donate')
    ;[paid,printed,both,legacy(),deserialize(serialize(s)).mayor.shelterLevel,s.mayor.giving.shelter]
  `)
  assert.deepEqual([...result],[1,1,2,2,2,3])
  for(const level of [0,-1,1.5,5,'2']) {
    assert.throws(()=>model(`
      const s=startShift()
      meetMayor(s,'shelter')
      s.mayor.shelterLevel=${JSON.stringify(level)}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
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

test('each independent director receives one request and pays out of their own cash',()=>{
  const results=model(`
    let s=startShift()
    s.month=8
    s.time=MONTH*s.month
    const peers=s.network.plants
    const balances=peers.map(p=>rivalAccount(p).cash)
    peers[0].owned=true
    peers[1].parent=3
    peers[2].rival.cash=2
    const seed=s.seed
    mayorMonth(s)
    const a=s.mayor.appeal
    if(a.replies.length!==peers.length-2||a.replies.some(r=>r.id<=2||r.id===3&&r.paid)) throw Error('Mail list')
    for(const {id,paid} of a.replies) {
      const expected=(id===3?2:balances[id-1])-(paid?townCauses.pond.cost:0)
      if(peers[id-1].rival.cash!==expected) throw Error('Rival donation')
    }
    const before=s.money,gap=appealBalance(a).gap
    if(answerAppeal(s,7,'cover')||answerAppeal(s,8,'other')) throw Error('Stale action')
    s.money=0
    if(answerAppeal(s,8,'give')||answerAppeal(s,8,'cover')||a.answer) throw Error('Unfunded')
    s.money=before
    if(!answerAppeal(s,8,'cover')||answerAppeal(s,8,'give')) throw Error('Duplicate')
    ;[a.kind,seed===s.seed,s.mayor.favor,s.network.reputation,s.money===before-gap,appealBalance(a).gap]
  `)
  assert.deepEqual([...results],['pond',true,56,42,true,0])
})

test('pond instalments survive a reload, credit the exact amount and only reward the first receipt',()=>{
  const results=model(`
    let s=startShift()
    s.month=8
    s.time=8*MONTH+1
    openAppeal(s,'pond')
    for(const r of s.mayor.appeal.replies) r.paid=false
    const initial=s.money,gap=appealBalance(s.mayor.appeal).gap
    if(!answerAppeal(s,8,'give')) throw Error('first pledge')
    const until=donationUntil(s)
    s=deserialize(serialize(s))
    s.month=9
    s.time=9*MONTH+1
    if(answerAppeal(s,8,'give')||answerAppeal(s,8,'decline',20)) throw Error('stale or cancelled receipt')
    if(!answerAppeal(s,8,'give',20)||answerAppeal(s,8,'give',20)) throw Error('duplicate receipt')
    s=deserialize(serialize(s))
    if(s.mayor.appeal.answer!==40||s.mayor.appeal.aeration!==undefined) throw Error('early start')
    if(answerAppeal(s,8,'cover',20)||!answerAppeal(s,8,'cover',40)) throw Error('remaining balance')
    if(answerAppeal(s,8,'give',gap)) throw Error('paid twice')
    const a=s.mayor.appeal
    if(a.aeration!==s.time||a.answer!==gap||s.money!==initial-gap) throw Error('receipt')
    s.time+=aerationDays/2
    s=deserialize(serialize(s))
    const half=pondProgress(s)
    s.time+=aerationDays/2
    checkPond(s)
    checkPond(s)
    ;[half,!s.mayor.pondUntil,s.mayor.favor,s.network.reputation,townStatus(s).balance===gap,
      donationUntil(s)===until,s.messages.filter(m=>m.text===townCauses.pond.success).length]
  `)
  assert.deepEqual([...results],[.5,true,56,42,true,true,1])
})

test('a pond fully funded by neighbours requires no payment or refusal from the player',()=>{
  const results=model(`
    let s=startShift()
    openAppeal(s,'pond')
    const m=s.mayor,a=m.appeal
    for(const r of a.replies) r.paid=true
    startAeration(s)
    if(collectingDonations(s)||answerAppeal(s,0,'give')) throw Error('unnecessary payment')
    s.time=2*MONTH
    s.month=2
    mayorMonth(s)
    s=deserialize(serialize(s))
    ;[s.money,s.mayor.favor,s.mayor.appeal.answer,!s.mayor.pondUntil]
  `)
  assert.deepEqual([...results],[300,50,0,true])
})

test('old funded ponds start at load and a late pledge cannot reopen the pond before the crew is done',()=>{
  const result=model(`
    let s=startShift()
    s.month=9
    s.time=10*MONTH-1
    openAppeal(s,'pond')
    const a=s.mayor.appeal
    a.opened=8
    if(!answerAppeal(s,8,'cover')) throw Error('last day')
    delete a.aeration
    const balance=s.money
    s=deserialize(serialize(s))
    if(s.money!==balance||s.mayor.appeal.aeration!==s.time) throw Error('old receipt')
    s.time=10*MONTH
    s.month=10
    mayorMonth(s)
    const issue={}
    appealStory(s,issue)
    if(!s.mayor.pondUntil||issue.town||answerAppeal(s,8,'cover')) throw Error('premature success')
    s.time+=aerationDays
    tick(s)
    if(s.mayor.pondUntil) throw Error('closed')
    s.month=11
    s.time=11*MONTH
    appealStory(s,issue)
    issue.town.includes(townCauses.pond.success)
  `)
  assert.equal(result,true)
})

test('the pond closes, contributions survive a reload and the paper records both outcomes',()=>{
  for(const pay of [false,true]) {
    const results=model(`
      let s=startShift()
      s.money=10000
      s.nextIncident=50
      const next=()=>{s.time=(s.month+1)*MONTH; monthEnd(s)}
      while(s.month<8) next()
      if(!s.news[0].town.includes('umgekippt')||!s.mayor.pondUntil) throw Error('Missing request')
      const a=s.mayor.appeal
      if(${pay}&&!answerAppeal(s,8,'cover')) throw Error('Donation')
      s=deserialize(serialize(s))
      next()
      next()
      const m=s.mayor
      if(answerAppeal(s,8,'give')) throw Error('Past deadline')
      if(!${pay}) {
        if(!s.news[0].town.includes(followUpAppealRequest)||!collectingDonations(s)) throw Error('Missing final appeal')
        next()
      }
      const result=s.news[0].town
      const closed=m.pondUntil>s.month
      while(s.month<16) next()
      ;[closed,result.includes(${pay}?'wieder klar':'gesperrt'),m.pondUntil>s.month,!m.appeal]
    `)
    assert.deepEqual([...results],[!pay,true,false,true])
  }
})

test('refusing or ignoring consecutive requests costs more goodwill until a director helps',()=>{
  const results=model(`
    const s=startShift()
    const history=[]
    for(let i=1;i<=47;i++) {
      s.month=i
      mayorMonth(s)
      if(i===8) answerAppeal(s,i,'decline')
      if(i===32) answerAppeal(s,i,'give')
      if(i===44) answerAppeal(s,i,'decline')
      if([10,22,34,44,46,47].includes(i)) history.push(s.mayor.favor)
    }
    ;[...history,mayorName(s)]
  `)
  assert.deepEqual([...results],[46,39,45,41,41,50,'Bürgermeister Otto Siegel'])
})

test('a late pledge pays the exact shortfall once and starts the civic benefit immediately',()=>{
  for(const kind of ['road','school','pond','election']) {
    const results=model(`
      let s=startShift()
      s.money=1000
      const kind='${kind}',cost=townCauses[kind].cost
      openAppeal(s,kind)
      for(const r of s.mayor.appeal.replies) r.paid=false
      if(answerAppeal(s,0,'topUp')||!answerAppeal(s,0,'give')) throw Error('first round')
      const until=donationUntil(s),original=s.mayor.appeal.answer
      const next=month=>{s.month=month;s.time=month*MONTH;mayorMonth(s)}
      next(2)
      const reminder=appealDeadline(s.mayor.appeal)
      const contacts=s.mayor.appeal.replies.map(r=>r.paid)
      s=deserialize(serialize(s))
      const a=s.mayor.appeal,gap=appealBalance(a).gap
      s.money=gap-1
      if(answerAppeal(s,0,'topUp')||answerAppeal(s,0,'cover',original)||answerAppeal(s,1,'topUp'))
        throw Error('unaffordable or stale')
      const favor=s.mayor.favor,reputation=s.network.reputation
      s.money=gap
      if(!answerAppeal(s,0,'topUp')||answerAppeal(s,0,'topUp')||a.answer!==original||a.topUp!==gap)
        throw Error('missing or duplicate receipt')
      if(s.money||townStatus(s).balance!==cost+gap||appealBalance(a).gap||donationUntil(s)!==until||
         contacts.some((paid,i)=>a.replies[i].paid!==paid)) throw Error('ledger')
      if(kind==='pond'&&a.aeration!==s.time||kind==='school'&&s.mayor.schoolUntil!==14||
         kind==='road'&&s.mayor.roadUntil!==14) throw Error('effect')
      const bonus=[s.mayor.favor-favor,s.network.reputation-reputation]
      s=deserialize(serialize(s))
      if(collectingDonations(s)||answerAppeal(s,0,'topUp')||s.mayor.appeal.topUp!==gap) throw Error('reload')
      const messages=s.messages.filter(m=>m.text.startsWith(townCauses[kind].title)).length
      next(3)
      if(s.messages.filter(m=>m.text.startsWith(townCauses[kind].title)).length!==messages||s.mayor.successor)
        throw Error('duplicate result')
      ;[reminder,...bonus]
    `)
    assert.deepEqual([...results],[3,3,kind==='election'?0:1],kind)
  }
})

test('an unanswered final appeal has no new penalty and an archived old save never gets another request',()=>{
  const results=model(`
    let s=startShift()
    openAppeal(s,'road')
    for(const r of s.mayor.appeal.replies) r.paid=false
    const next=month=>{s.month=month;s.time=month*MONTH;mayorMonth(s)}
    next(2)
    if(!appealNeedsReply(s,s.mayor.appeal)||s.mayor.appeal.answer!==-1) throw Error('missing reminder')
    const old=deserialize(serialize(s))
    delete old.mayor.appeal.followUp
    const loaded=deserialize(serialize(old))
    if(collectingDonations(loaded)||answerAppeal(loaded,0,'topUp')) throw Error('reopened archive')
    const favor=s.mayor.favor
    next(3)
    const issue={}
    appealStory(s,issue)
    if(!issue.town.includes(townCauses.road.failure)||collectingDonations(s)||answerAppeal(s,0,'topUp'))
      throw Error('expired appeal')
    s=deserialize(serialize(s))
    ;[favor,s.mayor.favor,s.mayor.refusals,s.mayor.roadUntil]
  `)
  assert.deepEqual([...results],[46,46,1,undefined])
})

test('a director who previously declined may cover the final shortfall and earn the bonus',()=>{
  const result=model(`
    let s=startShift()
    s.money=1000
    openAppeal(s,'school')
    for(const r of s.mayor.appeal.replies) r.paid=false
    if(!answerAppeal(s,0,'decline')) throw Error('decline')
    s.month=2
    s.time=2*MONTH
    mayorMonth(s)
    const a=s.mayor.appeal
    const gap=appealBalance(a).gap
    const rejects=[{followUp:false},{followUp:undefined,topUp:gap},{answer:0},{topUp:gap-1}]
    for(const patch of rejects) {
      const bad=deserialize(serialize(s))
      Object.assign(bad.mayor.appeal,patch)
      let rejected=false
      try {deserialize(serialize(bad))} catch(e) {rejected=e.message==='Dateiformat'}
      if(!rejected) throw Error('invalid phase or receipt')
    }
    if(!answerAppeal(s,0,'topUp')) throw Error('catch-up')
    s=deserialize(serialize(s))
    ;[s.mayor.favor,s.network.reputation,s.mayor.refusals,townStatus(s).balance===gap,donationUntil(s)]
  `)
  assert.deepEqual([...result],[49,41,0,true,5])
})

test('schools train new applicants, roads cut trip costs for one year and a funded mayor stays',()=>{
  const results=model(`
    const s=startShift()
    s.money=10000
    const next=month=>{s.month=month;mayorMonth(s)}
    const fund=month=>{
      next(month)
      if(!answerAppeal(s,month,'cover')) throw Error('Campaign failed')
      next(month+2)
      next(month+5)
    }
    fund(20)
    const ordinary=structuredClone(s)
    delete ordinary.mayor.schoolUntil
    for(let i=0;i<25;i++) {
      if(candidate(s).ability!==Math.min(4,candidate(ordinary).ability+1)) throw Error('Training bonus')
    }
    const normal=tripPrice(s,1)
    fund(32)
    const saving=normal-tripPrice(s,1)
    fund(44)
    ;[s.mayor.schoolUntil,s.mayor.roadUntil,saving,normal-tripPrice(s,1),mayorName(s)]
  `)
  assert.deepEqual([...results],[34,46,1,0,'Bürgermeister Bruno Stempel'])
})

test('town appeals reject forged amounts, unknown causes, invalid dates and duplicate voters',()=>{
  assert.equal(model(`
    const s=startShift()
    s.month=8
    s.time=MONTH*s.month
    mayorMonth(s)
    ;[{kind:'bad'},{opened:10},{answer:1},{answer:999},{replies:[{id:31,paid:true}]},
       {replies:[{id:1,paid:true},{id:1,paid:false}]}].every(patch=>{
      const copy=deserialize(serialize(s))
      Object.assign(copy.mayor.appeal,patch)
      try {deserialize(serialize(copy))} catch(e) {return e.message==='Dateiformat'}
      return false
    })
  `),true)
})

test('only paid donations develop the hall, with an era-appropriate car that belongs to the town',()=>{
  const results=model(`
    let s=startShift()
    s.money=10000
    const stages=[]
    const record=()=>{
      const {balance,level,car}=townStatus(s)
      stages.push([balance,level,directorCars.indexOf(car)])
    }
    record()
    for(const action of ['gift','donate','shelter','donate','donate','donate','donate','donate']) {
      if(!meetMayor(s,action)||meetMayor(s,action)) throw Error('audience')
      s=deserialize(serialize(s))
      record()
      s.month+=3
      s.time=s.month*MONTH
    }
    if(s.money!==10000-12-25-6*40) throw Error('duplicate debit')
    const before=townStatus(s).balance
    s.seed=1000
    if(!meetMayor(s,'bribe')||townStatus(s).balance!==before) throw Error('private payment')
    const early=directorBadge(directorCars[0],directorEra(s))
    s.month=compactDebuts[0]
    if(early.name===directorBadge(directorCars[0],directorEra(s)).name) throw Error('model year')
    stages
  `)
  assert.deepEqual(Array.from(results,r=>Array.from(r)),[
    [0,1,-1],[0,1,-1],[40,2,-1],[65,3,0],[105,3,0],[145,4,2],[185,4,2],[225,5,4],[240,5,4]
  ])
})

test('the grace year, gradual decline, repairs and neutral floor survive reload without charging upkeep',()=>{
  const result=model(`
    let s=startShift()
    s.money=2000
    meetMayor(s,'donate')
    s.month=3
    meetMayor(s,'shelter')
    const cash=s.money,rep=s.network.reputation,seed=s.seed
    const levels=[]
    for(let i=4;i<=28;i++) {
      s.month=i
      s.time=i*MONTH
      hallMonth(s)
      if(i===17) s=deserialize(serialize(s))
      const {level,balance}=townStatus(s)
      if([15,16,17,24,28].includes(i)) levels.push([level,balance,s.mayor.favor])
    }
    if(s.money!==cash||s.network.reputation!==rep||s.seed!==seed||townStatus(s).car) throw Error('upkeep')
    const mood=mayorMood(s).mood
    if(!meetMayor(s,'donate')||townStatus(s).balance!==40||mayorMood(s).mood<=mood) throw Error('repair')
    s.mayor.favor=51
    for(let i=29;i<=60;i++) {s.month=i;hallMonth(s)}
    if(s.mayor.favor!==50||townStatus(s).level!==0) throw Error('neutral floor')
    levels
  `)
  assert.deepEqual(Array.from(result,r=>Array.from(r)),[[3,65,60],[3,60,59],[2,55,59],[1,20,55],[0,0,53]])
})

test('covering an appeal credits the actual gap exactly once, including legacy receipts and a change of mayor',()=>{
  const result=model(`
    let s=startShift()
    s.money=2000
    meetMayor(s,'shelter')
    s.month=8
    s.time=s.month*MONTH
    mayorMonth(s)
    const gap=appealBalance(s.mayor.appeal).gap
    if(gap<=townCauses.pond.cost||!answerAppeal(s,8,'cover')||answerAppeal(s,8,'give')) throw Error('appeal')
    const expected=25+gap
    if(townStatus(s).balance!==expected) throw Error('shortfall')
    delete s.mayor.hall
    s=deserialize(serialize(s))
    if(townStatus(s).balance!==expected) throw Error('old register')
    for(let i=9;i<=13;i++) {s.month=i;mayorMonth(s)}
    s=deserialize(serialize(s))
    if(s.mayor.appeal||townStatus(s).balance!==expected) throw Error('expired receipt')
    s.month=14
    openAppeal(s,'election')
    for(const reply of s.mayor.appeal.replies) reply.paid=false
    answerAppeal(s,14,'decline')
    s.month=16
    mayorMonth(s)
    if(s.mayor.successor) throw Error('Changed before final appeal')
    s.month=17
    mayorMonth(s)
    ;[s.mayor.successor,s.mayor.favor,townStatus(s).balance===expected,townStatus(startShift()).level]
  `)
  assert.deepEqual([...result],[true,50,true,1])
})

test('forged balances and future donations are rejected',()=>{
  assert.equal(model(`
    const s=startShift()
    meetMayor(s,'donate')
    ;[null,{value:0},{value:241},{value:12.5},{paid:1},{paid:-1},{paid:'0'}].every(patch=>{
      const copy=structuredClone(s)
      copy.mayor.hall=patch&&{...copy.mayor.hall,...patch}
      try {deserialize(serialize(copy))} catch(e) {return e.message==='Dateiformat'}
      return false
    })
  `),true)
})
