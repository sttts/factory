'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Drive exact seconds so the assertions do not depend on batch or shift timing.
const shop=`
  let s=startShift()
  s.purchase=null
  s.stock[0]=100
  const notices=[]
  onAnnouncement=(state,text,level,panel,key)=>{
    if(key==='intervention') notices.push([text,level,panel])
  }
  function advance(seconds,interval=0,active=true) {
    for(let i=1;i<=seconds;i++) {
      s.time+=1/secondsPerDay
      if(interval&&!(i%interval)) s.packed++
      observeProblems(s,active)
      observeIntervention(s,active)
    }
  }
  function reload() {
    s=deserialize(serialize(s))
    restoreIntervention(s)
  }
  function packing(seconds=24) {
    s.posts[4]=null
    s.waiting=bufferLimit(s,'pack')
    s.packSpeed=.4
    s.cart.load=3
    for(const p of s.presses) p.state='Ausgabe voll'
    observeProblems(s)
    observeIntervention(s)
    advance(seconds,4)
    return productionDiagnosis(s).ranked[0]
  }
  function relieve() {
    s.posts[4]=4
    s.packSpeed=1
    s.waiting=s.cart.load=0
    for(const p of s.presses) p.state='Läuft'
  }
`

test('only an executed intervention persists, with measured output and the next constraint after handover',()=>{
  const flags=model(shop+`
    const r=packing(),data=serialize(s)
    const result=[r.kind,!s.problemFollowup,problemFollowup(s)==='']
    observeIntervention(s)
    recordIntervention(s,r,'preview')
    result.push(data===serialize(s))
    relieve()
    recordIntervention(s,r,'assign')
    const watch=problemFollowup(s)
    result.push(watch.includes('8 → 0'),watch.includes('Betroffene Personen · 0'),s.problemFollowup.before)
    advance(12,2)
    reload()
    const paused=serialize(s)
    for(let i=0;i<80;i++) observeIntervention(s)
    result.push(paused===serialize(s))
    advance(3,1,false)
    result.push(s.problemFollowup.elapsed,s.problemFollowup.after)
    s.lift.blocked=true
    advance(12,2)
    const html=problemFollowup(s)
    result.push(s.problemFollowup.result,html.includes('15 → 30'),html.includes('Nächster Engpass · Stapler'))
    reload()
    advance(24)
    result.push(notices.length,...notices[0],!s.problemFollowup)
    result
  `)
  assert.deepEqual([...flags],['overload',true,true,true,true,true,6,true,12,6,
    'gain',true,true,1,'Packtisch · 15 → 30 · Stück pro Monat · Nächster Engpass · Stapler','success','constraints',true])
})

test('construction and maintenance complete before the comparison clock starts',()=>{
  const flags=model(shop+`
    s.cart.stopped=true
    const cause=productionDiagnosis(s).ranked[0]
    buildDoor(s,4)
    recordIntervention(s,cause,'door')
    advance(6,1)
    reload()
    const result=[problemFollowup(s).includes('Umbau läuft'),s.problemFollowup.elapsed]
    advance(6,1)
    finishWork(s)
    result.push(!s.problemFollowup.pending,s.problemFollowup.after)
    s.cart.stopped=false
    s.presses[0].health=0
    const fault=productionDiagnosis(s).ranked[0]
    service(s,s.presses[0])
    recordIntervention(s,fault,'service')
    advance(4,1)
    result.push(problemFollowup(s).includes('Wartung läuft'),s.problemFollowup.elapsed)
    s.presses[0].service=0
    s.presses[0].health=100
    advance(1)
    result.push(!s.problemFollowup.pending,s.problemFollowup.after)
    result
  `)
  assert.deepEqual([...flags],[true,0,true,0,true,0,true,0])
})

test('changes in demand, lot or unrelated supplies and unresolved queues never earn a success notice',()=>{
  const flags=model(shop+`
    const result=[]
    for(const mode of ['demand','supply','stock','job','short','unresolved','flat']) {
      s=startShift()
      const r=packing(mode==='short'?2:24)
      if(mode!=='unresolved') relieve()
      recordIntervention(s,r,'assign')
      if(mode==='demand') s.demand+=.1
      if(mode==='supply') s.lastReceipt=s.time
      if(mode==='stock') s.stock[s.product]+=12
      if(mode==='job') s.job.started=s.time
      advance(24,mode==='flat'?4:2)
      result.push(s.problemFollowup.result)
    }
    result.push(notices.length)
    result
  `)
  assert.deepEqual([...flags],['changed','changed','changed','order','short','blocked','quiet',0])
})

test('a late supplier must deliver before observation and cannot silently be replaced',()=>{
  const flags=model(shop+`
    const result=[]
    for(const received of [false,true]) {
      s=startShift()
      s.purchase=null
      s.autoBuy=false
      for(const p of s.presses) p.state='Material fehlt'
      observeIntervention(s)
      advance(24)
      const r=productionDiagnosis(s).ranked[0]
      orderMaterials(s,50)
      recordIntervention(s,r,'buy0')
      advance(8)
      result.push(problemFollowup(s).includes('Wartet auf Lieferung'),s.problemFollowup.elapsed)
      if(received) {
        s.stock[0]=s.purchase.qty
        s.lastReceipt=s.time
        s.reorderProduct=0
        s.purchase=null
        for(const p of s.presses) p.state='Läuft'
      } else s.purchase.vendor=1
      advance(1)
      if(received) advance(24,2)
      result.push(s.problemFollowup.result)
    }
    result.push(notices.length)
    result
  `)
  assert.deepEqual([...flags],[true,0,'changed',true,0,'gain',1])
})

test('a side line has its own output counter even when the main plant packs faster',()=>{
  const flags=model(shop+`
    const press=footprint('press',2,1,0),bench=footprint('bench',2,8,0)
    s.objects.push(press,bench)
    commission(s,press,bench)
    const l=Object.assign(s.lines[0],{state:'Personal fehlt',qty:36,remaining:36,since:s.time})
    observeIntervention(s)
    advance(24,3)
    const cause=productionDiagnosis(s).ranked[0]
    recordIntervention(s,cause,'assign')
    l.state='Läuft'
    for(let i=0;i<6;i++) {
      l.remaining--
      advance(4,2)
    }
    const f=s.problemFollowup
    ;[f.line,f.before,f.after,f.result,problemFollowup(s).includes('Linie 1'),notices.length]
  `)
  assert.deepEqual([...flags],[1,0,6,'gain',true,1])
})

test('malformed follow-ups are discarded without touching the company',()=>{
  const flags=model(shop+`
    const r=packing()
    recordIntervention(s,r,'assign')
    const saved=s.problemFollowup
    const valid=patch=>{
      s.problemFollowup={...saved,...patch}
      restoreIntervention(s)
      return !!s.problemFollowup
    }
    ;[valid({}),valid({id:{}}),valid({action:'preview'}),valid({second:500}),valid({span:0}),
      valid({elapsed:100}),valid({before:-2}),valid({after:NaN}),valid({result:'gain'}),s.money]
  `)
  assert.deepEqual([...flags],[true,false,false,false,false,false,false,false,false,300])
})

test('The crew speaks about the current problem, varies on recurrence and has all seven language versions',()=>{
  const flags=model(shop+`
    compileMessages()
    const r=packing(),data=serialize(s)
    const result=[!problemAdvice(s,{...r,repeats:0,age:1}),problemAdvice(s,r)===problemAdvice(s,r)]
    const options=[r,{...r,kind:'busy'},{...r,kind:'wear'},{...r,kind:'traffic'},
      {...r,kind:'delivery',incoming:{left:4,source:'Lieferant'},stock:0}]
    const lines=options.flatMap(cause=>[0,1].map(repeats=>{
      const html=problemAdvice(s,{...cause,repeats})
      return html.match(/„(.+)“/)[1]
    }))
    result.push(data===serialize(s),new Set(lines).size)
    for(const code of Object.keys(languageNames)) {
      setLanguage(code)
      const spare=problemAdvice(s,r,'assign').match(/„(.+)“/)[1]
      const texts=[spare,...lines,...Object.values(followupResults),'Messdauer 12 s','Teile im Puffer','Durchsatz messen',
        'Betroffene Personen','Umbau läuft','Stück pro Monat','Nächster Engpass','Hilde Band']
      result.push(texts.every(text=>tr(text)&&!tr(text).includes('{')&&(code==='de'||tr(text)!==text)))
    }
    result
  `,['i18n','lang-action-help','lang-satire','lang-core','lang-plants','lang-windows','lang-machines',
    'lang-inspection','lang-interventions','hilde-ui'])
  assert.deepEqual([...flags],[true,true,true,10,true,true,true,true,true,true,true])
})

test('the named witness follows the measured change across reload, including the decision to wait',()=>{
  for(const action of ['assign','wait']) {
    const flags=model(shop+`
      const r=packing(),w=s.workers[3]
      s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:'busy-0-pack',serial:w.serial,start:s.time,phase:'advice'}}
      relieve()
      recordIntervention(s,r,'${action}')
      const id=s.problemFollowup.witness
      delete s.briefings.current
      advance(8,2)
      reload()
      const quiet=!witnessRemark(s,s.problemFollowup)
      advance(16,2)
      const f=s.problemFollowup
      const result=[id===w.serial,quiet,f.result,problemFollowup(s).includes(w.name),
        s.messages[0].text.includes(w.name),notices.length]
      s.workers=s.workers.filter(p=>p.serial!==id)
      result.push(!witnessRemark(s,f))
      result
    `)
    assert.deepEqual([...flags],[true,true,'gain',true,true,action==='wait'?0:1,true])
  }
})

test('the observation clock distinguishes ten percent relief from a twenty percent record',()=>{
  for(const [n,outcome,credited,goal] of [[10,'quiet',false,false],[11,'gain',true,false],[12,'gain',true,true]]) {
    const result=model(shop+`
      packing(0)
      for(let i=0;i<24;i++) {
        if(i<10) s.packed++
        advance(1)
      }
      const root=productionDiagnosis(s).primary
      relieve()
      recordIntervention(s,root,'assign')
      for(let i=0;i<24;i++) {
        if(i<${n}) s.packed++
        advance(1)
      }
      const f=s.problemFollowup
      ;[f.before,f.after,f.result,careerDone(s,'relief'),careerDone(s,'gain')]
    `)
    assert.deepEqual([...result],[10,n,outcome,credited,goal])
  }
})

test('repeated pressure needs demand and parts, and the loading comparison rejects a changed team',()=>{
  for(const changed of [false,true]) {
    const result=model(shop+`
      const first=bufferChoice(s,packing(12))
      relieve()
      advance(3)
      const r=packing(8)
      const offered=bufferChoice(s,r)
      const steps=remedyOffers(s,r).map(o=>o.key)
      const old=s.demand
      s.demand=0
      const noDemand=bufferChoice(s,r)
      s.demand=old
      s.stock[0]=0
      const empty=bufferChoice(s,r)
      s.stock[0]=100
      for(let i=0;i<24;i++) {
        if(i<10) s.delivered++
        advance(1,3)
      }
      recordIntervention(s,r,'buffer')
      s.packSpeed=1
      s.waiting=s.cart.load=0
      if(${changed}) s.posts[4]=4
      for(const p of s.presses) p.state='Läuft'
      for(let i=0;i<24;i++) {
        if(i<11) s.delivered++
        advance(1,2)
      }
      const f=s.problemFollowup
      ;[first,offered,steps.includes('buffer'),steps.includes('route'),noDemand,empty,
        f.loaded,f.before,f.after,f.result,careerDone(s,'relief')]
    `)
    assert.deepEqual([...result],[false,true,true,true,false,false,true,10,11,changed?'changed':'gain',!changed])
  }
})
