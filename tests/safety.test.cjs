const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a running factory sees accidents without crossings, fewer after training and more in heat and overtime',()=>{
  const results=model(`
    function compare(mode) {
      const s=startShift(),cases=new Set()
      tick(s)
      if(mode==='trained') {
        for(const w of s.workers) w.induction=true
        s.workers[0].fireSafety=true
        s.workers[1].firstAid=true
      }
      let days=0,total=0,last=0,gap=0
      for(let m=1;m<=240;m++) {
        s.month=m
        s.time=m*MONTH
        s.money=100000
        s.incident=null
        advanceGates(s,0)
        advanceAccidentCare(s)
        s.presses[0].worked=true
        if(mode==='hot') {s.heat=80;s.hours=10;s.mood=90}
        factoryMonth(s)
        if(s.incident?.victim===undefined) continue
        total++
        days+=s.incident.until-s.time
        gap=Math.max(gap,m-last)
        last=m
        cases.add(s.incident.kind)
        if(s.news[0].lead!==injuries[s.incident.kind].story) throw Error(s.news[0].headline)
      }
      return {total,days,gap:Math.max(gap,240-last),variety:cases.size,forklift:cases.has('Staplerunfall')}
    }
    ;['trained','normal','hot'].map(compare)
  `)
  const [trained,normal,hot]=results
  assert.ok(normal.total>=13&&normal.total<=30&&normal.gap<=24)
  assert.ok(trained.total<normal.total*.75&&trained.days<normal.days*.75)
  assert.ok(hot.total>normal.total*1.4)
  assert.ok(normal.variety>=4&&results.every(r=>!r.forklift))
})

test('the actual forklift crossing supplies the victim and location, a complete barrier prevents the accident',()=>{
  const result=model(`
    const s=startShift()
    tick(s)
    const w=employee(s,8)
    Object.assign(w.agent,{x:5,y:10,dx:0,dy:0,frac:0})
    crossing(s)
    const other=deserialize(serialize(s))
    for(const x of [4,5,6]) addBuilding(other,footprint('fence',x,9,0))
    disaster(other,'Arbeitsunfall')
    disaster(s,'Staplerunfall')
    ;[s.incident.victim,s.incident.x,s.incident.y,w.sick,!!s.rescue,other.incident]
  `)
  assert.deepEqual([...result],[8,5.5,10.5,2,true,null])
})

test('a class is billed once, graduates after reload and never certifies a replacement employee',()=>{
  const result=model(`
    const s=startShift()
    startDrill(s,'induction')
    startDrill(s,'firstAid',1)
    const copy=deserialize(serialize(s))
    copy.workers.pop()
    copy.workers.push(candidate(copy))
    for(let i=0;i<241;i++) tick(copy)
    const enrolled=copy.workers.filter(w=>w.induction).length
    startDrill(copy,'firstAid',1)
    for(let i=0;i<361;i++) tick(copy)
    startDrill(copy,'firstAid',1)
    ;[s.money,enrolled,!!copy.workers.at(-1).induction,copy.workers[1].firstAid,!!copy.drill]
  `)
  assert.deepEqual([...result],[273,8,false,true,false])
})

test('first aid requires another available worker and finished equipment nearby, the AED is specific to arrest',()=>{
  const cases=model(`
    function accident(kind,mode) {
      const s=startShift()
      tick(s)
      s.month=602
      s.time=s.month*MONTH
      s.workers[0].firstAid=true
      s.workers[1].firstAid=true
      if(mode==='far') s.workers[1].sick=1
      addBuilding(s,footprint('kit',...(mode==='far'?[12,9]:[3,2]),0))
      addBuilding(s,footprint('aed',3,3,0))
      if(mode!=='new') {s.time+=10;finishWork(s)}
      disaster(s,kind)
      const event=s.incident
      return [event.kit,event.aed,!!event.helper,event.absence,event.until-s.time,!!s.rescue]
    }
    ;[accident('Verbrennung','far'),accident('Verbrennung','new'),accident('Verbrennung'),
      accident('Kreislaufzusammenbruch'),accident('Herzstillstand')]
  `)
  assert.deepEqual(Array.from(cases,c=>[...c]),[
    [false,false,false,1,10,true],[false,false,true,1,8.5,true],[true,false,true,0,7,true],
    [true,false,true,0,6,true],[true,true,true,0,6,true]])
})

test('fire protection limits damage and the duty crew is on site without occupying the driveway',()=>{
  const values=model(`
    function fire(onDuty,gear) {
      const s=startShift()
      tick(s)
      if(gear) {
        addBuilding(s,footprint('extinguisher',3,3,0))
        startDrill(s,'fireSafety',1)
        s.time=s.drill.until
        tick(s)
        s.workers[1].onDuty=onDuty
        s.brigade=true
      }
      const health=s.presses[0].health
      disaster(s,'Feuer')
      const e=s.incident
      return [e.brigade,e.cost,Math.round(e.until-s.time),Math.round(health-s.presses[0].health),roadOccupants(s).length-roadOccupants(s,'fire').length]
    }
    ;[fire(false,false),fire(false,true),fire(true,true)]
  `)
  assert.deepEqual(Array.from(values,c=>[...c]),[[false,55,24,17,1],[false,40,18,12,1],[true,10,6,2,0]])
})

test('the ambulance comes with an empty treasury, survives reloading and leaves after the hall reopens',()=>{
  const result=model(`
    const s=startShift()
    tick(s)
    s.money=0
    disaster(s,'Verbrennung')
    respondToIncident(s)
    const copy=deserialize(serialize(s))
    for(let i=0;i<200;i++) tick(copy)
    const parked=ambulanceBody(gateTime(copy,'rescue',copy.rescue.start))
    copy.money=100
    respondToIncident(copy)
    const active=!!copy.rescue
    for(let i=0;i<490;i++) tick(copy)
    ;[parked.x,active,!!copy.rescue,copy.incident,copy.workers[0].sick,copy.lastAccident.kind]
  `)
  assert.deepEqual([...result],[9.48,true,false,null,1,'Verbrennung'])
})

test('the workplace AED is gated in both the palette and the actual construction rules',()=>{
  const values=model(`
    const s=startShift(),o=footprint('aed',3,3,0)
    s.month=601
    const before=[listedForConstruction(s,'aed'),buildingIssue(s,o),addBuilding(s,o)]
    s.month++
    ;[...before,listedForConstruction(s,'aed'),buildingIssue(s,o),addBuilding(s,o)]
  `,['building-ui'])
  assert.deepEqual([...values],[false,'Ab 2001',false,true,'',true])
})

test('ambulance traffic delays care and recovery independently of reopening the floor',()=>{
  const result=model(`
    function accident(delay,reopen) {
      let s=startShift()
      tick(s)
      disaster(s,'Verbrennung')
      const start=s.time
      if(delay) s.network.traffic.rescue={event:start,delay}
      if(reopen) respondToIncident(s)
      s=deserialize(serialize(s))
      const stillWaiting=!s.accidentCare[0].treatedAt&&s.workers[0].sick>0
      for(let i=0;i<600&&!s.accidentCare[0].treatedAt;i++) tick(s)
      const {treatedAt,returnAt}=s.accidentCare[0]
      return [stillWaiting,treatedAt-start,returnAt-treatedAt,!!s.incident]
    }
    ;[accident(0,false),accident(0,true),accident(6,true)]
  `)
  const [unpaid,paid,delayed]=result
  assert.ok(result.every(row=>row[0]&&Number.isFinite(row[2])))
  assert.deepEqual([...unpaid.slice(0,3)],[...paid.slice(0,3)])
  assert.deepEqual([unpaid[3],paid[3]],[true,false])
  assert.ok(delayed[1]>=paid[1]+2.9)
  assert.ok(delayed[2]>=paid[2]+2.9)
})

test('nearby first aid speeds the recovery from back strain and survives a month close and reload',()=>{
  const result=model(`
    function backStrain(level) {
      let s=startShift()
      tick(s)
      if(level===2) {
        addBuilding(s,footprint('kit',3,2,0))
        s.time=MONTH-.25
        finishWork(s)
      } else s.time=MONTH-.25
      if(level) s.workers[1].firstAid=true
      disaster(s,'Hexenschuss')
      const start=s.time
      respondToIncident(s)
      for(let i=0;i<1000&&s.accidentCare[0]?.treatedAt===undefined;i++) tick(s)
      const {treatedAt,returnAt}=s.accidentCare[0]
      s=deserialize(serialize(s))
      const offAfterClose=s.month===1&&s.workers[0].sick>0
      while(s.time+step<returnAt) tick(s)
      const offBeforeReturn=s.workers[0].sick>0
      tick(s)
      return [treatedAt-start,returnAt-treatedAt,offAfterClose,offBeforeReturn,s.workers[0].sick,!!s.accidentCare]
    }
    ;[backStrain(0),backStrain(1),backStrain(2)]
  `)
  assert.ok(result.every(row=>row[0]===row[1]))
  assert.ok(result[0][0]>result[1][0]&&result[1][0]>result[2][0])
  assert.ok(result[2][0]<.55)
  for(const row of result) assert.deepEqual([...row.slice(2)],[true,true,0,false])
})

test('old accident saves keep their monthly sick leave and imported care cannot invent a deadline',()=>{
  const result=model(`
    const s=startShift()
    tick(s)
    disaster(s,'Verbrennung')
    const rejects=invalid=>{
      try {deserialize(JSON.stringify(invalid));return false} catch(e) {return e.message==='Dateiformat'}
    }
    const rejectsCare=changes=>{
      const invalid=JSON.parse(serialize(s))
      Object.assign(invalid.state.accidentCare[0],changes)
      return rejects(invalid)
    }
    const futureRescue=JSON.parse(serialize(s))
    futureRescue.state.rescue.start=1e9
    const rejected=[rejectsCare({treatedAt:-1}),rejectsCare({fallbackAt:1e9}),
      rejectsCare({treatedAt:s.time,aidReduction:0,returnAt:1e9}),rejects(futureRescue)]
    delete s.accidentCare
    delete s.workers[0].accidentCareId
    delete s.lastAccident.careId
    const old=deserialize(serialize(s))
    old.time=MONTH-step/2
    tick(old)
    ;[...rejected,old.workers[0].sick,!!old.accidentCare]
  `)
  assert.deepEqual([...result],[true,true,true,true,0,false])
})

test('a second injury queues its ambulance without replacing the first call, including after reload',()=>{
  const result=model(`
    let s=startShift()
    tick(s)
    disaster(s,'Verbrennung')
    const first=s.rescue.start
    s.network.traffic.rescue={event:first,delay:24}
    respondToIncident(s)
    for(let i=0;i<60;i++) tick(s)
    disaster(s,'Verbrennung')
    s=deserialize(serialize(s))
    const [early,later]=s.accidentCare
    const queued=s.rescue.start===first&&later.dispatchedAt===undefined
    while(s.time<early.fallbackAt+.1) tick(s)
    const stillWaiting=early.treatedAt===undefined&&later.treatedAt===undefined
    while(s.time<35&&later.treatedAt===undefined) tick(s)
    ;[queued,stillWaiting,early.treatedAt>early.fallbackAt,
      later.dispatchedAt>early.treatedAt,later.treatedAt>later.dispatchedAt]
  `)
  assert.deepEqual([...result],[true,true,true,true,true])
})

test('an injury belongs to the actual worker when an older save repeats a staff number',()=>{
  const result=model(`
    let s=startShift()
    tick(s)
    const [first,second]=s.workers
    second.serial=first.serial
    workplaceAccident(s,'Hexenschuss',second)
    s=deserialize(serialize(s))
    const [uninjured,injured]=s.workers
    const custody=[uninjured.sick??0,injured.sick,injured.accidentCareId]
    for(let i=0;i<1000&&s.accidentCare;i++) tick(s)
    ;[...custody,uninjured.sick??0,injured.sick,injured.accidentCareId??null,!!s.accidentCare]
  `)
  assert.deepEqual([...result],[0,1,0,0,0,null,false])
})

test('a first aider who goes off duty before treatment cannot reduce a burn recovery',()=>{
  const result=model(`
    let s=startShift()
    tick(s)
    addBuilding(s,footprint('kit',3,2,0))
    s.time=MONTH-.25
    finishWork(s)
    s.workers[1].firstAid=true
    workplaceAccident(s,'Verbrennung',s.workers[0])
    s.workers[1].sick=2
    s=deserialize(serialize(s))
    const c=s.accidentCare[0]
    while(!c.treatedAt&&s.time<MONTH+4) tick(s)
    ;[c.treatedAt-c.start,c.returnAt-c.treatedAt,c.aidReduction,s.lastAccident.helper,s.lastAccident.kit]
  `)
  assert.ok(result[0]>=1.5&&result[0]<1.55)
  assert.ok(result[1]>=31.5)
  assert.equal(result[2],0)
  assert.deepEqual([...result.slice(3)],[undefined,true])
})
