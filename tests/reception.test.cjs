const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('office preview tolerates temporary conflicts, protects the approach and leaves the space underneath open',()=>{
  const flags=model(`
    const s=startShift(),plan=newRemodel(s)
    const place=(type,x,y)=>editRemodel(plan,{kind:'add',cells:[footprint(type,x,y,0)]})
    const clear=()=>{while(plan.history.length) undoRemodel(plan)}
    place('seat',9,4)
    const closed=reviewRemodel(plan)
    const out=[closed.issue,closed.problem.x,closed.problem.y,!orderRemodel(s,plan)]
    clear()
    for(const [x,y] of [[8,4],[10,4],[9,5]]) place('wall',x,y)
    out.push(reviewRemodel(plan).issue)
    clear()
    place('path',9,1)
    out.push(reviewRemodel(plan).issue)
    clear()
    place('path',8,3)
    out.push(orderRemodel(s,plan),mapOf(s).costs[cell(8,3)])
    out
  `)
  assert.deepEqual([...flags],['Das Feld vor der Bürotreppe freihalten.',9,4,true,
    'Einen Weg vom Hallengang zur Bürotreppe öffnen.','Feld belegt',true,5])
})

test('relocation preserves furniture and stair height, then both routes use the new landing even after reload',()=>{
  const result=model(`
    const s=startShift(),plan=newRemodel(s)
    const other=JSON.stringify(s.fittings.slice(1).map(o=>[o.x,o.y]))
    const move=(x,y)=>editRemodel(plan,{kind:'move',target:plan.draft.fittings[0],x,y})
    move(7,1)
    const out=[!!reviewRemodel(plan).issue]
    undoRemodel(plan)
    out.push(reviewRemodel(plan).empty)
    move(6,1)
    out.push(orderRemodel(s,plan),!beginVisit(s,1,'sell'))
    const c=deserialize(serialize(s))
    for(let i=0;i<1100;i++) tick(c,step/secondsPerDay)
    out.push(!c.remodel,beginVisit(c,1,'sell'),other===JSON.stringify(c.fittings.slice(1).map(o=>[o.x,o.y])))
    const stairs=officeStairs(c)
    const {steps,level,flight}=officePlan
    out.push(stairs.every(([x,y,z],i)=>c.visit.trip.walk[i].every((v,k)=>v===[x,y,z][k])))
    for(let i=1;i<=steps;i++) {
      const [x,y,z]=stairs[5+i]
      const prev=stairs[4+i]
      if(x!==6+flight+.5||y<=prev[1]||Math.abs(prev[2]-z-level/(steps+1))>1e-8) throw Error(i)
    }
    const [x,y]=officeExit(c)
    out.push(x,y,stairs.at(-1)[2],mapOf(c).costs[cell(9,1)]>0,mapOf(c).costs[cell(9,2)]===0)
    // An old trip can carry a shorter flight. Keep the floor leg, destination and elapsed clock.
    c.visit.trip.walk.splice(1,stairs.length-2,[9.5,2,1.7])
    const copy=deserialize(serialize(c)),g=visitGeometry(copy,copy.visit)
    out.push(g.home.segments[0].x===stairs[0][0],g.home.segments.length>stairs.length)
    out
  `,['sprites/visit'])
  assert.deepEqual([...result],[true,true,true,true,true,true,true,true,9,5,0,true,true,true,true])
})

test('a pending business visit yields to an employee already on the narrow flight',()=>{
  const flags=model(`
    const s=startShift()
    for(let i=0;i<4000&&s.briefings?.current?.phase!=='climb';i++) {
      tick(s,step/secondsPerDay)
      advanceBriefings(s)
    }
    const v=s.briefings.current
    const plan=newRemodel(s)
    editRemodel(plan,{kind:'move',target:plan.draft.fittings[0],x:6,y:1})
    const out=[v.phase,!orderRemodel(s,plan),beginVisit(s,1,'sell')]
    for(let i=0;i<500;i++) {
      tick(s,step/secondsPerDay)
      advanceBriefings(s)
      if(!s.briefings.current) break
      if(s.visit.elapsed>0) throw Error('Two people used the same stair')
    }
    out.push(v.phase,v.receptionOnly,!s.briefings.current)
    tick(s,step/secondsPerDay)
    out.push(s.visit.elapsed>0)
    out
  `,['sprites/visit'])
  assert.deepEqual([...flags],['climb',true,true,'return',true,true,true])
})
