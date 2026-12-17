'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('staff and the loaded trolley share one passage until a second door opens in every founding shop',()=>{
  const results=model(`
    const rows=[]
    for(const [index,layout] of foundingLayouts.entries()) for(const id of Object.keys(startingIndustries)) {
      const label=layout.name+' / '+products[id].name
      const s=startShift(undefined,+id,112350)
      arrangeWorkshop(s,index)

      // A tenth of a day keeps each movement under one tile. Check both endpoints of the meeting.
      for(let i=0;i<200&&!s.chatting;i++) tick(s,.1)
      const a=employee(s,5).agent,b=employee(s,6).agent
      if(!foundingPassage(s)||!s.chatting||a.x!==wallX||a.y!==5||b.x!==wallX+1||b.y!==5) throw Error(label+' · staff')

      // Follow the first loaded trip to handover in each of the three real comparison runs.
      const plan=newRemodel(s)
      editRemodel(plan,{kind:'door',y:6})
      plan.result=reviewRemodel(plan)
      if(plan.result.issue||!doorTrial(plan)) throw Error(label+' · second door')
      const paths=trialCopies(plan).map(t=>{
        const crossed=new Set()
        for(let i=0;i<300&&!t.waiting;i++) {
          tick(t,.1)
          const {x,y,load,next}=t.cart
          if(load&&x===wallX&&!next) crossed.add(y)
        }
        if(!t.waiting) throw Error(label+' · no handover')
        return [...crossed].join(',')
      })
      rows.push([label,...paths])
    }
    rows
  `)
  for(const [label,...paths] of results) assert.deepEqual(paths,['5','6','5'],label)
})

test('old east-gate saves retain their original route and a later custom bench move across reloads',()=>{
  const result=model(`
    // Freeze the old east-gate deed, tools and handover squares independently of the new plans.
    const save=JSON.parse(serialize(startShift(undefined,1,112350)))
    const s=save.state
    Object.assign(s,{eastGate:true,extendedHall:true,remodeled:true,parcels:[0,1,2,8],plots:4,
      revision:2,felled:[cell(13,-1)],fittings:originalFurniture(true),
      guideTarget:{key:'paidStreak',unit:'orders',condition:'paidStreak',chosen:0}})
    Object.assign(s.fittings[0],{x:3,y:-6})
    Object.assign(s.fittings[1],{x:8,y:4,access:[8,5],drop:[9,3]})
    Object.assign(s.fittings[2],{x:9,y:5,access:[9,6],drop:[8,6]})
    Object.assign(s.fittings[3],{x:6,y:7,access:[7,8],drop:null})
    for(const [i,p] of s.presses.entries()) {
      Object.assign(p,{x:8+2*i,y:1,access:[8+2*i,3]})
      Object.assign(s.objects[i],{x:10-2*i,y:-3})
    }
    const geometry=t=>JSON.stringify([t.eastGate,t.parcels,t.presses,t.objects,t.fittings,t.cart,t.money])
    const old=deserialize(JSON.stringify(save))
    if(geometry(old)!==geometry(s)||foundingPassage(old)) throw Error('East gate was rearranged')

    // Move the packing bench using the normal plan, then save while the first load is rolling.
    const plan=newRemodel(old)
    editRemodel(plan,{kind:'move',target:plan.draft.fittings[1],x:7,y:4})
    if(!orderRemodel(old,plan)) throw Error('Could not move the bench')
    for(let i=0;i<300&&(old.remodel||!old.cart.load||!old.cart.next);i++) tick(old,.1)
    if(!old.cart.load||!old.cart.next||old.remodel) throw Error('No load on the new route')
    const copy=deserialize(serialize(old))
    if(geometry(copy)!==geometry(old)||foundingPassage(copy)) throw Error('Lost custom layout')
    for(let i=0;i<150&&!copy.packed;i++) tick(copy,.1)
    ;[...deliveryPoint(copy),copy.packed]
  `)
  assert.deepEqual([...result],[7,5,1])
})
