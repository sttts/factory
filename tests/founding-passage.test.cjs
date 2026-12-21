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

const eastGate=`
  let s=startShift(null,1,112350)
  arrangeWorkshop(s,1)
  s.money=2000
`

test('the east-gate trolley waits for a temporarily blocked door even with space beyond the aisle',()=>{
  const result=model(eastGate+`
    const from=cartStops(s)[0],to=deliveryPoint(s)
    const crossings=()=>route(s,from,to).filter(([x])=>x===wallX).map(([,y])=>y)
    const normal=crossings()
    const omitted=route(s,from,to,5)
    s.chatting=true
    const blocked=[route(s,from,to).length,route(s,to,from).length]
    buildDoor(s,6,0)
    ;[...normal,omitted.length,...blocked,...crossings()]
  `)
  assert.deepEqual([...result],[5,0,0,0,6])
})

test('the recommended east-gate rack leaves a legal round trip around the end of the partition',()=>{
  const paths=model(eastGate+`
    const point=queueMap(s).queues.pack.at
    const cause={kind:'busy',stage:'pack',target:'pack',capacity:mainCapacity(s),point}
    const offer=remedyOffers(s,cause).find(o=>o.key==='buffer')
    const plan=newRemodel(s)
    if(editRemodel(plan,offer.site)||!orderRemodel(s,plan)) throw Error('Rack rejected')
    const {x,y}=offer.site.cells[0]
    const from=cartStops(s)[0],to=deliveryPoint(s)

    // Both paths must consist of adjacent, walkable tiles all the way to the other stop.
    const crossing=(start,end)=>{
      const path=route(s,start,end)
      let [a,b]=start
      for(const [x,y] of path) {
        if(!mapOf(s).costs[cell(x,y)]||Math.abs(x-a)+Math.abs(y-b)!==1) throw Error('Invalid step')
        a=x
        b=y
      }
      if(a!==end[0]||b!==end[1]) throw Error('No route from '+start+' to '+end)
      return path.find(([x])=>x===wallX)[1]
    }
    ;[x,y,...from,...to,crossing(from,to),crossing(to,from)]
  `)
  assert.deepEqual([...paths],[6,7,4,6,7,7,9,9])
})

test('a trolley saved with its load behind a manually placed rack resumes and ships the order once',()=>{
  const result=model(eastGate+`
    const plan=newRemodel(s)
    const edit={kind:'add',cells:[footprint('buffer',6,7,0)]}
    if(editRemodel(plan,edit)||!orderRemodel(s,plan)) throw Error('Rack rejected')

    // Recreate the old stop at the pickup tile with the real first load debited from the machine.
    for(let i=0;i<60*60&&!s.cart.load;i++) tick(s,step/secondsPerDay,true)
    if(!s.cart.load) throw Error('No pickup')
    Object.assign(s.cart,{x:4,y:6,next:null,stopped:true})
    s=deserialize(serialize(s))

    // Follow loaded and empty trips and reconcile every riveted piece until dispatch.
    let loaded=false,empty=false
    for(let i=0;i<60*600&&s.job;i++) {
      tick(s,step/secondsPerDay,true)
      const c=s.cart
      if(c.next&&!mapOf(s).costs[cell(...c.next)]) throw Error('Driving through equipment')
      if(c.x===wallX&&c.y===9) {
        if(c.load) loaded=true
        else empty=true
      }
      const p=s.presses[1]
      if(p.made!==p.buffer+mainTransit(s)+s.waiting+s.packed+s.lift.load+s.delivered) throw Error('Lost or duplicated toolbox')
    }
    ;[loaded,empty,s.cart.stopped,s.totalSales,s.deliveries,s.lastBill?.qty]
  `)
  assert.deepEqual([...result],[true,true,false,84,1,84])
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
