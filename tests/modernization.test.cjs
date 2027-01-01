'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const workshop=`
  function fit(s,o) {
    const q=retrofitQuote(s,o,true)
    if(!orderRetrofit(s,q.token)) throw Error('Cannot fit '+q.key+' '+q.status)
    advanceRetrofits(s,q.seconds)
    if(!o.retrofit||o.fitting) throw Error('No handover '+q.key)
  }
  function resume(s) {
    const saved=serialize(s),copy=deserialize(saved)
    if(serialize(copy)!==saved) throw Error('Changed on reload')
    return copy
  }
`

test('each founding crew commissions a useful invention and proves its drive with real work after reload',()=>{
  const results=model(workshop+`
    Object.keys(startingIndustries).map(Number).map(id=>{
      let s=automatedShift(null,id,112350)
      legacyPickup(s)
      arrangeWorkshop(s,0)
      s.money=1000
      function until(done) {
        for(let i=0;i<6000&&!done()&&!s.lost;i++) tick(s,.1,false)
        if(!done()||s.lost) throw Error('Stalled '+id+' at '+s.time)
      }
      const opening=workshopProject(s)
      until(()=>s.month>=2)
      const before=serialize(s),plan=workshopProject(s)
      if(before!==serialize(s)||plan.tech!==productTech(startingIndustries[id].next)||
          plan.phase!=='research'||!activeMachines(s).includes(plan.machine)) throw Error('Wrong project '+id)
      learn(s,plan.tech)
      const paid=workshopProject(s)
      if(paid.phase!=='running'||paid.research||paid.cost!==24||careerDone(s,'invention')) throw Error('Lab bill')
      until(()=>!s.research)

      // Clear any sustained pickup backlog before asking the workshop to recommend a drive.
      until(()=>modernizationPlan(s).phase==='ready')
      const offer=modernizationPlan(s)
      if(!careerDone(s,'invention')||offer.phase!=='ready'||offer.cost!==24||
        !orderRetrofit(s,offer.quote.token)) throw Error('No drive '+id)

      // Save during installation, finish the handover without moving the machine and resume again.
      const key=offer.quote.key
      tick(s,.1,false)
      s=resume(s)
      const building=modernizationPlan(s,key)
      if(building.phase!=='building'||building.cost||building.quote.key!==key) throw Error('Lost order')
      advanceRetrofits(s,building.quote.remaining)
      s=resume(s)
      const trial=modernizationPlan(s,key)
      if(!careerDone(s,'retrofit')||careerDone(s,'modernize')||trial.phase!=='trial'||trial.cost||trial.part!==offer.part)
        throw Error('Handover did not wait for output')
      const o=machineByKey(s,key)
      let prior
      until(()=>{
        if(s.achievements?.modernize) return true
        prior=o.made
        return false
      })
      const proof=s.achievements.modernize
      if(o.made!==prior+1||proof.machine!==key||proof.stage!==2||proof.upgrade!==offer.part.part||
        proof.product!==id||modernizationPlan(resume(s)).phase!=='done') throw Error('Wrong proof '+id)
      return [opening.phase,plan.tech,plan.cost].join()
    })
  `)
  assert.deepEqual([...results],['research,1,114','future,25,174','research,20,134','future,27,138'])
})

test('the protected investment includes unpaid prerequisites once and keeps only the part after commissioning',()=>{
  const result=model(workshop+`
    const s=startShift()
    s.month=releaseMonth(1956)
    s.time=s.month*MONTH
    s.money=10000
    adoptStandards(s)
    patentOffice(s).ahead=true
    grantTechnology(s,9)
    fit(s,s.presses[0])
    fit(s,s.presses[0])

    // Hydraulics also needs engines. Early research costs more, even though steel beams are now free.
    const plan=()=>workshopProject(s,hydraulicTech)
    const a=plan()
    learn(s,a.tech)
    const b=plan()
    while(s.research) monthEnd(s)
    const c=plan()
    learn(s,c.tech)
    const d=plan()
    const pair=researchSchedule(s,retrofitSeries.press.at(-1).requirements)
    ;[a.tech,a.research,a.price,a.cost,b.tech,b.phase,b.cost,c.tech,c.cost,d.cost,
      new Set(pair.steps.map(step=>step.id)).size===pair.steps.length]
  `)
  assert.deepEqual([...result],[31,668,105,773,31,'running',413,72,413,105,true])
})

test('an occupied lab, a free publication and a fully public catalogue never fake a personal invention',()=>{
  const result=model(`
    const s=startShift()
    learn(s,productTech(16))
    const busy=workshopProject(s,1)
    const other=startShift()
    other.month=releaseMonth(standardYear(1))
    other.time=other.month*MONTH
    adoptStandards(other)
    const free=modernizationPlan(other),next=workshopProject(other,1)
    other.month=releaseMonth(2031)
    other.time=other.month*MONTH
    adoptStandards(other)
    ;[busy.phase,busy.tech,busy.cost,!busy.machine,free.phase,free.price,next.tech,next.research,
      workshopProject(other).phase,!careerDone(other,'invention'),!careerDone(other,'modernize')]
  `)
  assert.deepEqual([...result],['running',26,0,true,'ready',24,9,125,'none',true,true])
})

test('a pinned second drive survives a free release during paid research without a duplicate charge',()=>{
  const result=model(workshop+`
    let s=startShift()
    s.money=1000
    chooseAmbition(s,'invention')
    Object.assign(s.guideTarget,{tech:1,machine:'a2',stage:2})
    const selected=workshopProject(s,1,'a2')
    learn(s,selected.tech)

    // An old company can carry a longer experiment over the publication date.
    s.month=releaseMonth(standardYear(1))
    s.time=s.month*MONTH
    adoptStandards(s)
    s=resume(s)
    const lab=workshopProject(s),known=modernizationPlan(s)
    const unearned=!careerDone(s,'invention')
    while(s.research) monthEnd(s)
    const ready=modernizationPlan(s,selected.quote.key)
    ;[selected.quote.key,lab.quote.key,lab.phase,lab.cost,known.phase,known.quote.key,
      unearned,careerDone(s,'invention'),ready.quote.key,ready.cost]
  `)
  assert.deepEqual([...result],['a2','a2','running',24,'ready','a2',true,true,'a2',24])
})

test('an unstaffed bench, spare press or persistent cart backlog cannot attract the first investment',()=>{
  const result=model(`
    const s=startShift()
    s.money=1000
    s.stock[0]=114
    s.purchase=null
    installBuilding(s,footprint('press',8,8,0))
    s.presses[1].speed=.5
    s.posts[3]=null
    const slow=workshopProject(s)
    s.money=0
    const saving=workshopProject(s)
    s.floorLog={machines:{'asset:2':'b'.repeat(20)}}
    const blocked=workshopProject(s)
    const pinned=workshopProject(s,slow.tech)
    grantTechnology(s,1)
    grantTechnology(s,9)
    const offer=modernizationPlan(s)
    ;[slow.quote.key,slow.quote.gain>0,saving.cost,saving.quote.key,blocked.quote.key,pinned.cost,
      offer.quote.key,modernizationPlan(s,slow.quote.key).quote.key]
  `)
  assert.deepEqual([...result],['a2',true,114,'a2','f2',114,'f2','a2'])
})

test('old counts, a neighbouring press, rejected blanks and a simulation preview give no proof',()=>{
  const result=model(workshop+`
    let s=startShift()
    s.money=1000
    s.stock[0]=s.feeder.qty=8
    s.operators=[true,true]
    grantTechnology(s,1)
    function stroke(p) {
      p.phase=.99
      runPress(s,p,.1)
    }
    stroke(s.presses[0])
    fit(s,s.presses[0])
    s=resume(s)
    const [a,b]=s.presses
    stroke(b)
    a.speed=1.5
    s.seed=1972
    stroke(a)
    const rejected=[a.made,b.made,a.scrap,!careerDone(s,'modernize')]
    a.speed=1
    const preview=structuredClone(s)
    preview.trial=true
    runPress(preview,preview.presses[0],1)
    if(preview.presses[0].made!==2) throw Error('No trial output')
    stroke(a)
    const key=machineKey(a),proof=s.achievements.modernize
    stroke(a)
    const stable=proof===s.achievements.modernize

    // A real first keeps its original serial, even if the asset is subsequently sold.
    tradePress(s,a)
    tradePress(s,a,0)
    const copy=resume(s)
    ;[...rejected,!careerDone(preview,'modernize'),stable,key!==machineKey(a),
      copy.achievements.modernize.machine===key,modernizationPlan(copy).phase]
  `)
  assert.deepEqual([...result],[1,1,1,true,true,true,true,true,'done'])
})

test('the shared packing counter needs a working operator on the upgraded table',()=>{
  const result=model(workshop+`
    const s=startShift()
    grantTechnology(s,9)
    fit(s,s.fittings[2])
    roster(s,mapOf(s))
    const pack=post=>{
      for(const i of [3,4]) employee(s,i).agent={activity:i===post?'pack':'smoke'}
      updateSpeed(s)
      s.waiting=1
      s.packing=.99
      ship(s,.05)
    }
    pack(3)
    const idle=!careerDone(s,'modernize')
    pack(4)
    ;[idle,s.packed,s.achievements.modernize.machine]
  `)
  assert.deepEqual([...result],[true,2,'f2'])
})

test('actual production on a supplier yard or workshop belongs to its own upgraded station',()=>{
  const result=model(workshop+`
    ;[1,4].map(id=>{
      const s=startShift()
      s.money=100000
      const p=plantAt(s,id),site=siteFor(p)
      tradeShares(s,p,51)
      const tool=branchTool(p,0)
      grantTechnology(s,retrofitQuote(s,tool,true).tech)
      fit(s,tool)
      if(careerDone(s,'modernize')) throw Error('Premature')
      if(site.product==null) operatePlant(s,p)
      else runNeighbour(s,p,site,MONTH)
      const proof=resume(s).achievements.modernize
      return p.produced>0&&proof.machine===machineKey(tool)&&proof.site===id&&proof.product===(site.product??site.material)
    })
  `)
  assert.deepEqual([...result],[true,true])
})

test('a sold untested motor gives no credit to a replacement on its old foundation',()=>{
  const result=model(workshop+`
    const s=startShift()
    s.money=1000
    grantTechnology(s,1)
    const o=s.presses[0],key=machineKey(o)
    fit(s,o)
    tradePress(s,o)
    tradePress(s,o,0)
    s.stock[0]=s.feeder.qty=8
    s.operators=[true,true]
    o.phase=.99
    runPress(s,o,.1)
    const copy=resume(s)
    ;[o.made,careerDone(copy,'retrofit'),careerDone(copy,'modernize'),modernizationPlan(copy,key).quote.key!==key]
  `)
  assert.deepEqual([...result],[1,true,false,true])
})

test('a saved production proof must match its physical machine and installed stage',()=>{
  const flags=model(workshop+`
    const s=startShift()
    s.stock[0]=s.feeder.qty=8
    s.operators=[true,true]
    grantTechnology(s,1)
    fit(s,s.presses[0])
    runPress(s,s.presses[0],1)
    const snapshot=serialize(s)
    const rejects=change=>{
      const data=JSON.parse(snapshot)
      Object.assign(data.state.achievements.modernize,change)
      try {deserialize(JSON.stringify(data));return false} catch {return true}
    }
    ;[rejects({machine:'a2'}),rejects({stage:3}),rejects({partId:'guide'})]
  `)
  assert.deepEqual([...flags],[true,true,true])
})

test('the goal keeps its table and compares eligible upgrades at the same shipping rate as the lab',()=>{
  const results=model(workshop+`
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,0)
    s.month=17
    s.time=s.month*MONTH
    s.nextIncident+=17
    s.money=850
    s.stock[0]=200
    s.purchase=null
    s.feeder.qty=15
    s.job.due=26
    grantTechnology(s,9)
    noteAchievement(s,'chapter1')
    chooseAmbition(s,'modernize')
    const view=s=>{
      const before=serialize(s)
      const plan=modernizationPlan(s),v=modernizationForecast(s,plan)
      if(before!==serialize(s)||s.guideTarget.machine!=='f1') throw Error('Changed the pinned subject')
      if(!v) return 'no estimate'
      const {current,alternative}=v
      for(const q of [current,alternative?.quote].filter(Boolean)) {
        const lab=researchRetrofitPreview(s,q.tech,q.key).quote
        if(q.before!==current.before||q.after!==lab.after||q.gain!==lab.gain) throw Error('Different forecast')
      }
      return [v.product,current.before,current.after,alternative?.quote.key,alternative?.quote.after,
        alternative?.phase,alternative?.cost].join()
    }
    const single=view(s)
    Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
    hire(s,0)
    const study=view(resume(s))
    grantTechnology(s,1)
    const installed=view(resume(s))
    const blocked=view({...s,incident:{kind:'Stromausfall'}})
    const limited=view({...s,job:{...s.job,qty:10}})

    // Following the alternative must be sufficient. Navigation alone cannot grant the award.
    const option=modernizationForecast(s,modernizationPlan(s)).alternative
    fit(s,option.machine)
    const trial=modernizationPlan(s)
    for(let i=0;i<800&&!careerDone(s,'modernize');i++) tick(s,.1,false)
    ;[single,study,installed,blocked,limited,trial.phase,s.achievements.modernize.machine]
  `)
  assert.deepEqual([...results],['0,24.1,25.4,,,,','0,33.9,33.9,a2,36.6,research,114',
    '0,33.9,33.9,a2,36.6,ready,24','no estimate','0,10,10,,,,','trial','a2'])
})
