const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const inventory=require('./visual-inventory.cjs')

const moments=['sprites/moments','sprites/hand-props']
const setup=`
  Object.assign(globalThis,{floorPlan:null,building:false,activeGroup:false,speed:1,hasControl:true,
    camera:{scale:1,x:300,y:300,width:600,height:600}})
  const s=startShift()
  const actor={}
  function frame(role='break',x=0,tier=15,dt=.1) {
    s.time+=dt*speed/secondsPerDay
    beginVisuals(s)
    const result=visualFor(s,actor,role,x,0,0,tier)
    endVisuals()
    return result
  }
  frame()
  const v=visualSessions.get(s)
`

test('the inventory corresponds to 50 distinct prop sequences with three named beats',()=>{
  const rows=inventory()
  assert.equal(rows.length,50)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  assert.equal(new Set(rows.map(r=>r.frames.join('|'))).size,rows.length)
  for(const row of rows) {
    assert.ok(row.category==='sequence'&&row.speaker&&row.trigger&&row.era&&row.route)
    assert.equal(new Set(row.frames).size,3,row.id)
  }
  const drawn=model(`
    [...handAction.toString().matchAll(/case '([^']+)':/g)].map(m=>'visual.'+m[1]).sort()
  `,moments)
  assert.deepEqual([...drawn],rows.map(r=>r.id).sort())
})

test('every scene has a real positive state, an unavailable state and a return to work',()=>{
  const n=model(setup+`
    let total=0
    for(const [role,entries] of Object.entries(visualRoles)) for(const entry of entries) {
      const [id,condition,first=1950,last=Infinity]=entry
      const positive={
        money:-50,debt:500,applicants:[{},{}],research:{},checks:[{}],job:{},delivered:id==='sundial'?0:2,
        hours:10,crisis:3,lastAudit:{authority:'Finanzamt'},presses:[{grime:.9}]
      }
      Object.assign(s,positive,{month:Math.max(0,releaseMonth(first))})
      s.dinner={month:s.month}
      if(!availableVisual(s,entry,15)) throw Error('Unreachable '+id)
      if(first>1950&&availableVisual({...s,month:0},entry,15)) throw Error('Too early '+id)
      if(last<Infinity&&availableVisual({...s,month:releaseMonth(last+1)},entry,15)) throw Error('Too late '+id)
      if(condition) {
        const idle={...s,money:250,debt:0,applicants:[],research:null,checks:[],job:null,delivered:0,
          hours:8,crisis:0,lastAudit:{authority:'Umweltamt'},presses:[{grime:0}],dinner:null}
        if(availableVisual(idle,entry,0)) throw Error('Invented a problem: '+id)
      }
      v.active={actor,role,entry,start:v.time,end:v.time+3}
      if(frame(role)?.id!==id) throw Error('Missing prop '+id)
      if(frame('work')||v.active) throw Error('Work did not cancel '+id)
      if(visualMotion(id,0).show||!visualMotion(id,.5).show||visualMotion(id,1).show) throw Error('Timing '+id)
      total++
    }
    total
  `,moments)
  assert.equal(n,50)
})

test('pausing and speed changes preserve the gesture, interventions and leaving the viewport cancel it',()=>{
  const result=model(setup+`
    for(let i=0;i<30;i++) frame()
    const first=frame(),deltas=[]
    for(const rate of [0,1,2,4]) {
      speed=rate
      const before=v.time,cue=frame()
      if(cue?.id!==first.id) throw Error('Lost on speed change')
      deltas.push(Math.round(1000*(v.time-before)))
    }
    for(const reason of ['offscreen','incident','visit','remodel','briefings','construction']) {
      v.active={actor,role:'break',entry:visualRoles.break[0],start:v.time,end:v.time+3}
      if(reason==='construction') globalThis.floorPlan={}
      else if(reason!=='offscreen') s[reason]={current:{}}
      if(frame('break',reason==='offscreen'?100:0)||v.active) throw Error('Did not cancel '+reason)
      globalThis.floorPlan=null
      delete s[reason]
    }
    deltas
  `,moments)
  assert.deepEqual([...result],[0,100,100,100])
})

test('a final redraw after losing control cannot advance a gesture or start one',()=>{
  const result=model(setup+`
    for(let i=0;i<30;i++) frame()
    const first=frame(),before=v.time
    hasControl=false
    const frozen=frame()
    if(frozen.time!==first.time||before!==v.time) throw Error('Gesture advanced after blur')
    hasControl=true
    const resumed=frame()
    if(resumed.time<=first.time||Math.abs(v.time-before-.1)>1e-6) throw Error('Unexpected catch-up')
    hasControl=false
    v.active=null
    v.next=v.time
    frame()
    !v.active
  `,moments)
  assert.equal(result,true)
})

test('a long break never repeats within 95 seconds or schedules an invisible performer',()=>{
  const flags=model(setup+`
    for(let i=0;i<400;i++) frame('break',99)
    const hidden=v.recent.size
    const seen=new Map()
    let count=0,current
    for(let i=0;i<4000;i++) {
      const id=frame()?.id
      if(id&&current!==id) {
        if(v.time-seen.get(id)<94.9) throw Error('Repeated '+id)
        seen.set(id,v.time)
        count++
      }
      current=id
    }
    ;[hidden,seen.size,count>=20,count<=36]
  `,moments)
  assert.deepEqual([...flags],[0,7,true,true])
})
