const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a machine points to an affordable prerequisite and follows work in progress',()=>{
  const results=model(`
    const s=startShift()
    const {steps,next}=researchPath(s,11)
    const robot=researchPath(s,16)
    learn(s,next)
    const current=researchPath(s,11).next
    s.skills.push(1,2)
    s.research=null
    const later=researchPath(s,11)
    s.network.upgrades.push(11)
    ;[steps.join(),next,robot.next,current,s.money,later.steps.join(),later.next,researchPath(s,11).steps.length]
  `)
  assert.deepEqual([...results],['1,2,3,11',1,1,1,210,'3,11',3,0])
})

test('each research route visits all missing prerequisites once, before their dependants',()=>{
  assert.equal(model(`
    const s=startShift()
    techniques.every((_,goal)=>{
      const {steps,next}=researchPath(s,goal)
      const known=new Set([0])
      for(const id of steps) {
        if(known.has(id)||!requirements(id).every(parent=>known.has(parent))) return false
        known.add(id)
      }
      return known.has(goal)&&(goal===0||steps.includes(next)&&requirements(next).every(id=>hasTech(s,id)))
    })
  `),true)
})

test('service and quality upgrades become active at handover',()=>{
  const results=model(`
    const s=startShift()
    s.money=1000
    s.network.upgrades.push(11,13)
    addBuilding(s,footprint('spares',8,8,0))
    addBuilding(s,footprint('control',10,7,0))
    const pending=deviceActive(s,'control')
    service(s,s.presses[0])
    s.time=s.objects[0].buildUntil
    service(s,s.presses[1])
    ;[pending,deviceActive(s,'control'),...s.presses.map(p=>p.service)]
  `)
  assert.deepEqual([...results],[false,true,6,3.5])
})
