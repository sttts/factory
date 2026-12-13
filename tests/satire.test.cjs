const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const dictionary=['i18n','lang-action-help','lang-satire']
const panels=[...dictionary,'windows','satire-ui','rivals-ui']

test('100 application letters each have two distinct replies in all seven languages',()=>{
  const counts=model(`
    compileMessages()
    const lines=Object.values(asides)
    const totals=[]
    for(const lang of Object.keys(languageNames)) {
      setLanguage(lang)
      const answers=[]
      for(let i=0;i<interviewCount;i++) for(const key of ['letter','how','why']) {
        const reply=asides[key+i]
        if(!reply) throw Error(key+i)
        answers.push(tr(reply))
      }
      for(const line of lines) if(!messages.has(line)||lang!=='de'&&tr(line)===line) throw Error(lang+' '+line)
      totals.push(new Set(answers).size)
    }
    totals
  `,dictionary)
  assert.deepEqual([...counts],Array(7).fill(300))
})

test('interviews follow the right letter across saves, do not advance the economy RNG and avoid the last 96 stories',()=>{
  const result=model(`
    let s=startShift()
    const heard=[]
    for(let i=0;i<132;i++) {
      if(!s.applicants.length) labourMonth(s)
      const w=s.applicants[0]
      const seed=s.seed
      askApplicant(s,w.serial,'why')
      askApplicant(s,w.serial,'why')
      askApplicant(s,w.serial,'invalid')
      if(w.interview.asked.length!==1||seed!==s.seed) throw Error('repeated click')
      const id=w.interview.story
      if(heard.slice(-96).includes(id)) throw Error('repeat '+i)
      heard.push(id)
      if(i%11===0) s=deserialize(serialize(s))
      askApplicant(s,w.serial,'how')
      const current=s.applicants.shift()
      if(current.interview.story!==id||current.interview.asked.join()!=='why,how') throw Error('wrong letter')
      askApplicant(s,w.serial,'how')
      if(s.applicants.some(a=>a.interview)) throw Error('wrong person')
    }
    ;[new Set(heard).size,s.interviews.length]
  `)
  assert.deepEqual([...result],[100,99])
})

test('a meal and a bottleneck report are optional one-off expenses, even across a reload',()=>{
  const result=model(`
    let s=startShift()
    const original=serialize(s)
    if(hireAdvisor(s)||serveDinner(s,99)||serialize(s)!==original) throw Error('invalid purchase')
    const cost=dinnerPrice(s,1),start=s.money,mood=s.mood
    s.presses[0].health=0
    const meal=serveDinner(s,1),report=hireAdvisor(s)
    s=deserialize(serialize(s))
    const duplicate=serveDinner(s,2)||hireAdvisor(s)
    const same=s.money===start-cost-advisoryFee&&s.mood===mood+5
    s.month++
    s.money=0
    const unpaid=serveDinner(s,1)||hireAdvisor(s)
    s.money=500
    s.mood=99
    ;[meal,report,duplicate,same,unpaid,serveDinner(s,2),s.mood,hireAdvisor(s)]
  `)
  assert.deepEqual([...result],[true,true,false,true,false,true,100,true])
})

test('reject malformed histories without requiring new fields in older saves',()=>{
  const result=model(`
    const old=startShift()
    const restored=deserialize(serialize(old))
    let bad=0
    for(const patch of [{interviews:[1,1]},{interviews:[-1]},{dinner:{tier:7,month:0}},
      {advisorMonth:1},{visits:{...newVisits(),refusals:{3:1}}},{visits:{...newVisits(),refusals:{99:0}}}]) {
      try { deserialize(serialize({...old,...patch})) } catch { bad++ }
    }
    ;[bad,serialize(old)===serialize(restored)]
  `)
  assert.deepEqual([...result],[6,true])
})

test('a rebuffed player gets the same line back at a genuine rescue call and can still lend instead',()=>{
  const result=model(`
    let s=startShift()
    beginVisit(s,3,'boss')
    s=deserialize(serialize(s))
    const p=plantAt(s,3)
    rescueCall(s,p)
    const html=rescuePanel(s,p)
    const other=plantAt(s,1)
    rescueCall(s,other)
    const generic=rescuePanel(s,other)
    s.money=2000
    const rival=deserialize(serialize(s))
    const credit=helpRival(s,p,'loan')
    const declined=helpRival(rival,plantAt(rival,3),'decline')
    ;[html.includes('keine Zeit für Sie'),html.includes(dateAt(0)),generic.includes('keine Zeit für Sie'),credit,declined]
  `,panels)
  assert.deepEqual([...result],[true,true,false,true,true])
})

test('all meal and advisor stories cross a month boundary, keep their archived ending and have a cooldown',()=>{
  const results=model(`
    const records=[]
    for(const tier of [0,1,2,null]) {
      let s=startShift()
      const buy=()=>{
        s.money=1000
        s.mood=69
        if(tier===null) {
          s.presses[0].health=0
          if(!hireAdvisor(s)) throw Error('missing report')
        } else if(!serveDinner(s,tier)) throw Error('missing meal')
      }
      const talk=()=>recordTalk(s,s.workers[5],s.workers[6],s.time+12,'bench')
      const next=()=>{s.time+=MONTH;monthEnd(s);s=deserialize(serialize(s))}
      buy()
      const first=talk()
      next()
      const letter=s.news[0],text=localMailbox(letter)
      const second=talk()
      if(!text.includes(asides['paper_'+letter.postcard])||first.view||second.view) throw Error(text)
      if(!shopScenes.has(first.topic)||!shopScenes.has(second.topic)) throw Error('unknown topic')
      records.push(first.topic,second.topic)
      buy()
      next()
      if(s.news[0].postcard||localMailbox(s.news[1])!==text) throw Error('repeated or edited letter')
    }
    records
  `,[...panels,'lang-talk'])
  assert.deepEqual([...results],['thinSoup','sausage','eggs','yolk','linen','laundry','slides','overhead'])
})

test('meal replies rotate through four services even after reloading',()=>{
  const checked=model(`
    let s=startShift()
    const variants=new Set()
    for(let i=0;i<4;i++) {
      s.mood=60
      serveDinner(s,0)
      s=deserialize(serialize(s))
      variants.add(s.dinner.serving)
      if(!asides['meal0'+['','b','c','d'][s.dinner.serving]]) throw Error('missing reply')
      s.time+=MONTH
      monthEnd(s)
    }
    variants.size
  `,dictionary)
  assert.equal(checked,4)
})

test('the signs, founders and greetings all exist in every language',()=>{
  const counts=model(`
    compileMessages()
    const brands=sites.slice(1).map(p=>p.name).concat(customers,vendors)
    const people=sites.slice(1).map(p=>p.owner)
    const lines=brands.concat(people,sites.slice(1).map(p=>p.greeting),worksAds)
    for(const text of lines) if(!messages.has(text)) throw Error(text)
    Object.keys(languageNames).map(lang=>{
      setLanguage(lang)
      return new Set(brands.map(b=>tr(b))).size+new Set(people.map(p=>tr(p))).size
    })
  `,[...dictionary,'lang-core','lang-plants','lang-district','lang-stories'])
  assert.deepEqual([...counts],Array(7).fill(32))
})

test('a customer only adds a margin note once a year, even if quantities change',()=>{
  const counts=model(`
    const s=startShift()
    const totals={}
    for(let i=0;i<24;i++) {
      s.month=i
      refreshMarket(s)
      for(const [id,order] of s.contracts.entries()) {
        if(customerNote(id,order)) totals[id]=(totals[id]||0)+1
      }
    }
    Object.values(totals)
  `,panels)
  assert.deepEqual([...counts],Array(17).fill(2))
})

test('all sixteen local columns keep their speaker and a different story in each language',()=>{
  const counts=model(`
    compileMessages()
    const s=startShift()
    const stories=Array.from({length:16},(_,month)=>localColumn({...s,month},{name:'Willi'}))
    Object.keys(languageNames).map(lang=>{
      setLanguage(lang)
      const texts=stories.map(story=>{
        const line=tr(story)
        if(!line.includes('Willi')||lang!=='de'&&line===story) throw Error(lang+' '+line)
        return line
      })
      return new Set(texts).size
    })
  `,[...dictionary,'lang-stories'])
  assert.deepEqual([...counts],Array(7).fill(16))
})

test('old customer keys, renewals and unpaid invoices stay together without renaming the player',()=>{
  const result=model(`
    let s=startShift()
    const name='Kaufhaus Funk'
    s.identity={directorName:'Frieda Kroll',companyName:name}
    const client=s.network.clients[name]={orders:7,late:1}
    const contract=standingQuote(s,name)
    acceptStanding(s,name,'sign',standingTerms(contract))
    const {end}=contract
    client.contract.renewal={...contract,start:end,next:end,end:2*end}
    s.job.name='Anker & Kiel'
    s.accounts.push({amount:20,month:2,since:0,name})
    s.contracts[2].name=name
    s=deserialize(serialize(s))
    if(s.contracts[2].name!==name||tenderFor(s).name!==name) throw Error('old quote changed on load')
    s.time+=MONTH
    monthEnd(s)
    const key=customers[1]
    const loaded=deserialize(serialize(s))
    const customer=loaded.network.clients[key]
    ;[loaded.identity.companyName===name,!loaded.network.clients[name],customer.orders,customer.late,
      loaded.job.name===sites[9].name,loaded.accounts[0].name===key,loaded.contracts.every(q=>customers.includes(q.name)),
      customer.contract.name===key,customer.contract.renewal.name===key,loaded.orderQueue[0].name===key,
      serialize(s)===serialize(loaded)]
  `)
  assert.deepEqual([...result],[true,true,7,1,true,true,true,true,true,true,true])
})

test('the original letter, interview and specialist knowledge travel with a hire through reassignment and training',()=>{
  const results=model(`
    let s=startShift()
    const applicant=s.applicants[0]
    applicant.application={story:65,job:applicant.job}
    askApplicant(s,applicant.serial,'how')
    const letter=application(applicant),ability=applicant.ability
    hire(s,0)
    applicant.job='Transport'
    train(s,applicant)
    labourMonth(s)
    s=deserialize(serialize(s))
    const worker=s.workers.find(w=>w.serial===applicant.serial)
    s.presses[0].health=20
    const advice=workerRemark(s,worker)
    if(!messages.has(advice)) throw Error(advice)
    s.presses[0].health=100
    ;[worker.look===applicant.look,worker.name===applicant.name,worker.application.job,
      worker.job,application(worker)===letter,worker.ability===ability+1,
      worker.interview.asked.join(),advice.includes('Bahnhofsuhr'),workerRemark(s,worker)!==advice]
  `,dictionary)
  assert.deepEqual([...results],[true,true,'Fertigung','Transport',true,true,'how',true,true])
})

test('the tray rotates even when no one interviews the applicants',()=>{
  const result=model(`
    const s=startShift()
    const stories=new Set()
    for(let i=0;i<34;i++) {
      for(const w of s.applicants) stories.add(w.application.story)
      labourMonth(s)
    }
    stories.size
  `)
  assert.equal(result,100)
})
