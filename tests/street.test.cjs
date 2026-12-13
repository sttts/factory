const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const run=code=>model(code,['street'])

test('walkers wait for their own signal, finish crossing and give reversing trucks room',()=>{
  const results=run(`
    let s=startShift()
    const waited=new Set(),crossed=new Set()
    for(let i=0;i<60*96;i++) {
      tick(s,step/secondsPerDay)
      const road=s.network.traffic,bodies=roadOccupants(s)
      for(const car of road.cars) bodies.push(streetBody(car,false))
      for(const w of road.walkers) {
        if(w.p< -6||w.p>21) continue
        const {dir,start,end,vertical}=walkingLanes[w.lane]
        if(w.waiting&&w.p===start&&!walkSignal(road.seconds,vertical)) waited.add(w.lane)
        const past=dir*(w.p-start)
        if(past>0&&past<=step*footSpeed&&!walkSignal(road.seconds,vertical)) throw Error('Started on red')
        if(dir*(w.p-end)>0&&dir*(w.p-end)<=step*footSpeed) crossed.add(w.lane)
        const [x,y]=footPosition(w)
        const radius=past>0&&dir*(w.p-end)<0?.24:.14
        if(bodies.some(b=>roadOverlap(b,{x,y,w:radius,d:radius}))) throw Error('Walker inside vehicle '+JSON.stringify(w))
      }
      if(i===400) s=deserialize(serialize(s))
    }
    ;[waited.size,crossed.size]
  `)
  assert.deepEqual([...results],[4,4])
})

test('the last walker on green clears the stripes before cross traffic gets its green',()=>{
  const results=run(`
    walkingLanes.map(({vertical,dir,start,end},lane)=>{
      const w={lane,p:start,serial:1,waiting:true}
      const road={walkers:[w],seconds:vertical?10.49:2.49}
      if(!walkSignal(road.seconds,vertical)) throw Error('Expected last green tick')
      do {
        advanceWalkers(road,[],step)
        road.seconds+=step
      } while(signalAt(road.seconds,!vertical)!=='green')
      return dir*(w.p-end)>0
    })
  `)
  assert.deepEqual([...results],[true,true,true,true])
})

test('old saves populate pavements and passengers without rerolling on a wait or a reload',()=>{
  const results=run(`
    let s=startShift()
    const before=s.seed,road=s.network.traffic=initialTraffic(0,false)
    delete road.walkers
    for(const c of road.cars) delete c.passenger
    s=deserialize(serialize(s))
    const car=s.network.traffic.cars.find(c=>c.lane===0)
    const key=streetResident(passengerNumber(car,0),car.lane).key
    tick(s,step/secondsPerDay)
    const saved=deserialize(serialize(s)).network.traffic
    const names=saved.walkers.map(w=>streetResident(w.serial,3+w.lane).name)
    ;[key===streetResident(car.passenger,car.lane).key,new Set(names).size>45,
      before===s.seed,saved.cars.every(c=>Number.isSafeInteger(c.passenger))]
  `)
  assert.deepEqual([...results],[true,true,true,true])
})

test('a public donation is remembered after later visits and the end of an appeal',()=>{
  const results=run(`
    let s=startShift()
    const p=streetResident(4,3)
    const kind=()=>streetOpinion(s,p,0,'town').line
    const events=[kind()]
    meetMayor(s,'gift')
    events.push(kind())
    s.month=3
    meetMayor(s,'donate')
    delete s.mayor.giving
    s=deserialize(serialize(s))
    s.month=6
    meetMayor(s,'gift')
    s=deserialize(serialize(s))
    events.push(kind())
    s=startShift()
    meetMayor(s,'shelter')
    s=deserialize(serialize(s))
    events.push(kind())
    for(const type of Object.keys(townCauses)) {
      s=startShift()
      openAppeal(s,type)
      if(!answerAppeal(s,s.month,'give')) throw Error(type)
      for(let month=1;month<=6;month++) {s.month=month;appealMonth(s)}
      if(s.mayor.appeal) throw Error('Appeal still open')
      s=deserialize(serialize(s))
      events.push(kind())
    }
    s=startShift()
    openAppeal(s,'school')
    answerAppeal(s,s.month,'decline')
    events.push(kind())
    ;events
  `)
  assert.deepEqual([...results],['none','none','donate','shelter','pond','school','road','election','none'])
})

test('reputation, sales, price and the canal change answers without changing market share or cash',()=>{
  const results=run(`
    const s=startShift(),money=s.money,seed=s.seed
    const p=Array.from({length:100},(_,i)=>streetResident(i,1)).find(c=>c.voice%100<25)
    const response=topic=>streetOpinion(s,p,0,topic).line
    const answers=[response('goods')]
    s.network.reputation=80
    answers.push(response('brand'))
    s.water.pollution=80
    answers.push(response('brand'))
    recordSales(s,0,400)
    s.prices[0]=products[0].price*2
    answers.push(response('goods'))
    s.prices[0]=products[0].price*.8
    answers.push(response('goods'))
    s.network.reputation=20
    answers.push(response('goods'))
    ;[...answers,marketShare(s,0).own,s.money===money,s.seed===seed]
  `)
  assert.deepEqual([...results],['missing','good','water','price','buy','doubt',400,true,true])
})

test('only asked questions count, once per person and product, in a bounded year of surveys',()=>{
  const results=run(`
    let s=startShift()
    const q={id:0,person:streetResident(2,1)}
    for(const topic of ['brand','town','town']) askResident(s,q,topic)
    askResident(s,{...q,id:1},'goods')
    s=deserialize(serialize(s))
    const counts=streetCounts(s,0).map(r=>r.count)
    const goods=streetCounts(s,1)[0].topic
    s.month=11
    askResident(s,q,'goods')
    s.month=12
    const recent=streetCounts(s,0)
    const expired=recent.length===1&&recent[0].topic==='goods'
    for(let i=0;i<60;i++) askResident(s,{id:0,person:streetResident(i,1)},'brand')
    ;[...counts,goods,expired,streetCounts(s,0)[0].count,s.streetPoll.length]
  `)
  assert.deepEqual([...results],[1,1,'goods',true,48,48])
})

test('invalid saved pedestrians, donations and survey votes are rejected',()=>{
  const rejected=run(`
    const s=startShift()
    meetMayor(s,'donate')
    askResident(s,{person:streetResident(0,0),id:0},'town')
    s.network.traffic=initialTraffic(0,false)
    const corrupt=[t=>t.mayor.giving.donate=2,t=>t.network.traffic.walkers[0].lane=9,
      t=>t.network.traffic.cars[0].passenger=null,t=>t.streetPoll[0].id=99999,
      t=>t.streetPoll[0].town='yes']
    corrupt.filter(edit=>{
      const copy=structuredClone(s)
      edit(copy)
      try {deserialize(serialize(copy));return false} catch {return true}
    }).length
  `)
  assert.equal(rejected,5)
})
