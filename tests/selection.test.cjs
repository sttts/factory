'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const sample=require('./selection-sample.cjs')

test('a chronic late job keeps its action and amount when all suitable punchlines are on cooldown',()=>{
  const flags=model(`
    let s=startShift()
    s.job.due=0
    const voices=[]
    for(let m=1;m<=3;m++) {
      s.month=m
      s.time=m*MONTH
      greetHilde(s)
      const n=s.hilde.history[0]
      if(m<3&&n.brief) throw Error('unused line')
      if(m<3) voices.push(n.id)
      if(!n.id.startsWith('hilde.orders.late.')) throw Error('lost priority')
      const seed=s.seed,history=s.hilde.history.length
      greetHilde(s)
      greetHilde(s,'today')
      if(s.seed!==seed||s.hilde.history.length!==history||s.hilde.history[0]!==n) throw Error('repaint advanced the desk')
    }
    s=deserialize(serialize(s))
    const n=s.hilde.history[0],item=hildeLive(s,n,hildeOptions(s))
    const visible=n.brief&&item.action==='panel:shipping'&&item.detail.includes(s.job.qty+' × ')
    s.job=null
    const stale=!!hildeLive(s,n,hildeOptions(s))
    n.brief='yes'
    let rejected=false
    try {deserialize(serialize(s))} catch {rejected=true}
    ;[new Set(voices).size,visible,stale,rejected]
  `)
  assert.deepEqual([...flags],[2,true,false,true])
})

test('the last opening is avoided across subjects without overriding a more urgent caller',()=>{
  const result=model(`
    const s=startShift()
    s.month=2
    s.hilde={history:[{id:'hilde.memory.car.front',month:1,subject:'Dienstwagen',ref:'1'}],arrears:12}
    const options=hildeOptions(s)
    const first=hildeTopics.get('staff.arrears').lines[0]
    const next=hildeNext(s,options)
    const repeated=next.line.opening===first.opening
    s.money=-40
    ;[next.line.topic,repeated,hildeNext(s,hildeOptions(s)).line.topic]
  `)
  assert.deepEqual([...result],['staff.arrears',false,'cash.first'])
})

test('two actual conversation partners leave room for other staff in the diary, reception and local paper',()=>{
  const result=model(`
    const s=startShift()
    s.month=3
    s.time=s.month*MONTH
    const [a,b,c,d]=s.workers
    recordTalk(s,a,b,s.time+5,'floor')
    a.sick=c.sick=1
    s.hours=10
    greetHilde(s)
    const chosen=s.hilde.history[0]
    if(chosen.ref!==String(c.serial)) throw Error('first sick worker repeated')
    greetHilde(s,'today')
    if(s.hilde.history[0]!==chosen) throw Error('wrong worker after Today')
    const entry=factoryTales.get('evening').open(s)
    s.chronicle=[{...entry,id:'evening',month:s.month}]
    const printed=frontPage(s)
    s.strike=1
    const witness=frontPage(s)
    ;[entry.serial===d.serial,![a,b,c,d].some(w=>w.serial===printed.author.serial),
      witness.local==='strike'&&witness.author.serial===spokesperson(s).serial]
  `)
  assert.deepEqual([...result],[true,true,true])
})

test('a receipt and a rival meeting also inform who gets the next diary entry',()=>{
  const flags=model(`
    const s=startShift()
    s.month=3
    const p=plantAt(s,1),q=plantAt(s,2)
    for(const name of customers.slice(0,2)) {
      s.network.clients[name]={orders:1,history:[{month:1,qty:24,product:0}]}
    }
    p.shares=q.shares=10
    s.hilde={history:[
      {id:hildeTopics.get('orders.invoice').lines[0].id,subject:customers[0],month:2},
      {id:hildeTopics.get('rivals.meeting').lines[0].id,ref:'1',subject:siteFor(p).owner+' · '+siteFor(p).name,month:1}
    ]}
    const reader=()=>factoryTales.get('sample').open(s).name
    const neighbour=()=>factoryTales.get('vote').open(s).site
    const varied=[reader()===customers[1],neighbour()===q.id]
    q.shares=0
    delete s.network.clients[customers[1]]
    ;[...varied,reader()===customers[0],neighbour()===p.id]
  `)
  assert.deepEqual([...flags],Array(4).fill(true))
})

test('each of the 50 chronicle triggers and 33 desk columns has an ineligible state',()=>{
  const counts=model(`
    const s=startShift(),other=startShift()
    other.presses[1].auto=true
    other.presses[0].health=100
    other.objects.push({type:'seat'},...[4,5,6].map(x=>({x,y:9,type:'fence'})))
    plantAt(other,1).shares=10
    const dormant=[...factoryTales.values()].filter(r=>![s,other].every(game=>!!r.open(game)))
    if(dormant.length!==factoryTales.size) throw Error([...factoryTales.values()].filter(r=>!dormant.includes(r)).map(r=>r.id))
    other.workers.push(candidate(other))
    other.baseRate=8
    other.demand=1
    s.baseRate=2
    s.demand=1
    for(const p of other.network.plants) p.owned=true
    const quiet=[]
    for(const r of deskStories.values()) {
      if(!r.after) {
        if([s,other].every(game=>!!r.eligible(game))) throw Error('always eligible '+r.id)
      } else {
        const fixture=startShift()
        fixture.month=41
        // Everything else has already appeared. A reply still needs its source and its delay.
        fixture.news=[...deskStories.values()].filter(item=>item.id!==r.id&&item.id!==r.after&&
          !(r.after==='loan'&&item.after==='loan')).map(item=>({column:{id:item.id,month:3}}))
        if(pressColumn(fixture)?.id===r.id) throw Error('orphan '+r.id)
        fixture.news.unshift({column:{id:r.after,month:40}})
        if(pressColumn(fixture)?.id===r.id) throw Error('premature '+r.id)
      }
      quiet.push(r.id)
    }
    ;[dormant.length,quiet.length]
  `)
  assert.deepEqual([...counts],[50,33])
})

test('a continuing alert and private replies stay out of print while payroll is printed once',()=>{
  const flags=model(`
    const s=startShift()
    s.money=1000000
    s.time=MONTH
    s.month=1
    disaster(s,'Lieferengpass')
    const payroll='Löhne · 9 M · Energie und Unterhalt · 4 M'
    for(const text of ['3 neue Bewerbungen',payroll,'Neue Bewerbung · Lager · Vera Beispiel',payroll]) announce(s,text)
    publish(s)
    const n=s.news[0]
    const text=[n.headline,n.lead,...n.stories]
    const relief=!text.some(t=>s.messages.some(a=>a.text===t&&a.level!=='info'))
    s.month++
    s.time+=MONTH
    s.money=-10
    publish(s)
    const issue=s.news[0]
    const date=issue.lead.includes(dateAt(s.month+3))
    const copy=deserialize(serialize(s))
    delete copy.news[0].local
    deserialize(serialize(copy))
    copy.news[0].local=localQuips.length
    let invalid=false
    try {deserialize(serialize(copy))} catch {invalid=true}
    ;[relief,n.stories.filter(t=>t.includes('Bewerbung')).length,n.stories.filter(t=>t===payroll).length,
      !!n.tribute,n.stories.some(t=>t.startsWith('Eine Million!')),date,invalid]
  `)
  assert.deepEqual([...flags],[true,0,1,true,true,true,true])
})

test('job adverts stay with the original issue after replies, reload and a new advert',()=>{
  const result=model(`
    const s=startShift()
    s.applicants=[]
    advertiseJob(s,'Transport')
    advertiseJob(s,'Lager',true)
    advertiseJob(s,'Transport')
    const loaded=deserialize(serialize(s))
    loaded.time=MONTH
    monthEnd(loaded)
    const saved=deserialize(serialize(loaded))
    const replies=saved.applicants.filter(w=>w.advertised).map(w=>w.job)
    const privateMail=!saved.news[0].jobAds&&!saved.news[0].stories.some(t=>t.includes('Bewerbung'))
    saved.applicants=[]
    advertiseJob(saved,'Verpackung')
    const original=saved.news[1].jobAds.join(',')
    let invalid=0
    for(const ads of [['Transport','Transport'],['Fake'],42]) {
      saved.news[1].jobAds=ads
      try {deserialize(serialize(saved))} catch {invalid++}
    }
    ;[original,replies.join(','),privateMail,saved.jobAds.join(','),invalid]
  `)
  assert.deepEqual([...result],['Transport,Lager','Transport,Lager',true,'Verpackung',3])
})

test('four campaigns span eight decades without stale callbacks, copied alerts or repeated story arcs',()=>{
  const result=sample()
  assert.equal(result.months,3600)
  assert.equal(result.eras.length,8)
  assert.equal(result.stale+result.echoes+result.repeatedColumns+result.repeatedStories,0)
  assert.equal(result.repeatedBylines,result.witnessRepeats)
  assert.ok(result.repeatMonths.hilde>=6&&result.repeatMonths.joke>=16&&result.repeatMonths.advert>=37)
  assert.ok(result.repeatMonths.extra>=6&&result.interruptions<=result.months/6)
  assert.ok(result.remarks>0&&result.briefs>0&&result.interruptions>0)
})
