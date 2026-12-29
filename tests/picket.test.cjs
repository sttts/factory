const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a founding delegate carries the letter up the real stairs just once, without an extra decision',()=>{
  const flags=model(`
    let s=startShift()
    s.mood=31
    s.unionWarned=true
    unionMonth(s)
    const advance=days=>{
      for(let i=0;i<days*10;i++) {
        tick(s,.1)
        advanceBriefings(s)
      }
    }
    advance(7)
    const v=s.briefings.current,w=unionRepresentative(s)
    const flags=[v.key,v.phase,v.serial===w.serial,atWork(w,'report'),cell(w.agent.x,w.agent.y)===cell(...officeExit(s))]
    s=deserialize(serialize(s))
    for(let i=0;i<50&&s.briefings.current?.phase==='climb';i++) advance(.1)
    flags.push(s.briefings.current.phase,s.briefings.current.receptionOnly)
    advance(4)
    flags.push(!s.briefings.current,s.briefings.count,s.briefings.bonuses,s.briefings.unionLetter)
    flags
  `)
  assert.deepEqual([...flags],['union-letter','climb',true,true,true,'return',true,true,0,0,true])
})

test('the real delegate takes the front position, vehicles wait for their own drivers after a saved strike',()=>{
  const flags=model(`
    let s=startShift()
    legacyPickup(s)
    s.union=true
    s.unionSerial=3
    s.workers.reverse()
    s.mood=31
    unionMonth(s)
    const advance=days=>{for(let i=0;i<days*20;i++) tick(s,.05)}
    advance(10)
    const w=unionRepresentative(s),a=w.agent
    const flags=[w.serial,cell(a.x,a.y)===cell(...picketFront[0]),s.workers.every(w=>atStation(w.agent)),
      new Set(s.workers.map(w=>cell(w.agent.x,w.agent.y))).size]
    const before=[s.cart.distance,s.lift.progress]
    s=deserialize(serialize(s))
    flags.push(bargain(s,'meal'))
    advance(.3)
    const drivers=()=>[employee(s,2),employee(s,7)]
    flags.push(drivers().every(w=>w.agent?.activity==='board'),s.cart.distance===before[0],s.lift.progress===before[1])
    s=deserialize(serialize(s))
    advance(13)
    flags.push(drivers().every(w=>!w.agent),s.presses.every(p=>p.made>0),s.cart.distance>before[0])
    flags
  `)
  assert.deepEqual([...flags],[3,true,true,9,true,true,true,true,true,true,true])
})
