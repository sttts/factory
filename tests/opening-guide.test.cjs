'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const workshop=code=>model(code,['guide','opening'])

test('only an actual jam names the people in the doorway, including after a change of layout',()=>{
  const results=workshop(`
    const rows=[]
    for(const layout of foundingLayouts.keys()) {
      const s=startShift()
      arrangeWorkshop(s,layout)
      if(openingJam(s)) throw Error('Reported a jam before the first load')
      for(let i=0;i<22*60;i++) tick(s,step/secondsPerDay)
      const before=serialize(s)
      const jam=openingJam(s),quote=openingDoor(s)
      rows.push([jam.includes(employee(s,5).name),jam.includes(employee(s,6).name),s.cart.stopped,
        s.packed>0,quote.issue,quote.cost,serialize(s)===before])
      s.money=DOOR_COST-1
      if(openingDoor(s).issue!=='Zu wenig Geld') throw Error('unfunded quote')
      sharedBreaks(s,false)
      if(openingChoice(s)||openingJam(s)) throw Error('stale comparison')
    }
    JSON.stringify(rows)
  `)
  assert.deepEqual(JSON.parse(results),Array(3).fill([true,true,true,false,'',25,true]))
})

test('the trial honours a late deadline, preserves its monthly comparison and never earns firsts',()=>{
  const results=workshop(`
    const s=startShift()
    legacyPickup(s)
    for(let i=0;i<117*60;i++) tick(s,step/secondsPerDay)
    const snapshot=serialize(s)
    const events=[]
    onAchievement=(target,event)=>events.push(event.key)
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'door',y:6})
    plan.result=reviewRemodel(plan)
    const trial=planTrial(plan)
    let result
    do result=trial.next();while(!result.done)
    const {holiday,results}=result.value
    JSON.stringify([holiday.map(m=>m.shipped),holiday.some(m=>m.earned),
      results.map(m=>m.delivered),events,serialize(s)===snapshot])
  `)
  assert.deepEqual(JSON.parse(results),[[12,12,12],false,[12,16,18],[],true])
})

test('a shortfall keeps the toolbox quote visible while the first payment is pending',()=>{
  const costs=workshop(`
    const s=startShift()
    s.money=25
    s.network.holiday='verpasst'
    const id=guideResearch(s)
    const quote=researchQuote(s,id)
    const before=[techProduct(id),quote.cost,labDuration(s,id),!!techIssue(s,id)]
    s.money+=360
    const after=guideResearch(s)
    ;[...before,techProduct(after),!!techIssue(s,after)]
  `)
  assert.deepEqual([...costs],[1,90,2,true,1,false])
})
