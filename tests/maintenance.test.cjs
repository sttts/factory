const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

test('a welding station stops and is charged once during a shared service, including on reload',()=>{
  const results=model(`
    let s=startShift(null,1,112350)
    s.money=1000
    const machine=installBuilding(s,footprint('join',7,2,0))
    machine.health=19
    const opening=s.money
    startLocalService(s,machine)
    const manualDefault=!machine.service
    setLocalCare(s,machine,true,true)
    startLocalService(s,machine)
    const started=machine.status==='Wartung'&&machine.service===6&&s.money===opening-12
    startLocalService(s,machine)
    const key=machineKey(machine)
    const part=s.network.parts.join||0
    s=deserialize(serialize(s))
    const loaded=machineByKey(s,key)
    runDepartments(s,3)
    const pending=loaded.service===3&&departmentStatus(s,loaded)==='Wartung'&&(s.network.parts.join||0)===part
    runDepartments(s,3)
    const ended=loaded.health===100&&loaded.service===0&&s.money===opening-12
    ;[manualDefault,started,pending,ended]
  `)
  assert.deepEqual([...results],[true,true,true,true])
})

test('the technical director can service a prefabrication machine without a second local charge',()=>{
  const results=model(`
    const s=startShift(null,1,112350)
    s.money=1000
    const machine=installBuilding(s,footprint('join',7,2,0))
    machine.health=19
    appointExecutive(s,0,'technical',2)
    setMandate(s,0,'technical',2)
    const before=s.money
    const quote=executiveProposal(s,0,'technical')
    runExecutives(s)
    startLocalService(s,machine)
    ;[quote.asset===machine.assetId,machine.service>0,before-s.money]
  `)
  assert.deepEqual([...results],[true,true,12])
})

test('an actual preventive round reduces wear to one fifth and respects absence, scope and manual service',()=>{
  const results=model(`
    let s=startShift(null,0,112350)
    s.money=1000
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    const applicant=s.applicants[0]
    applicant.job='Instandhaltung'
    applicant.trait=0
    hire(s,0)
    let w=s.workers.find(a=>a.serial===applicant.serial),p=s.presses[0]
    const before=localCare(s,p)&&wearFactor(s,p)===1
    for(let i=0;i<2400&&!p.inspection;i++) tick(s,step/secondsPerDay,true)
    const reached=p.inspection?.worker===w.serial&&wearFactor(s,p)===.2
    setLocalCare(s,p,false,true)
    const manual=!careEnabled(s,p)&&wearFactor(s,p)===.2
    s=deserialize(serialize(s))
    p=s.presses[0]
    w=s.workers.find(a=>a.serial===applicant.serial)
    roster(s,mapOf(s))
    const preserved=!careEnabled(s,p)&&wearFactor(s,p)===.2
    w.sick={until:s.time+10}
    const sick=wearFactor(s,p)===1
    delete w.sick
    w.agent.activity='idle'
    w.breakEnd=s.time+2
    const headedForBreak=wearFactor(s,p)===1
    w.agent.activity='smoke'
    const smoke=wearFactor(s,p)===1
    delete w.breakEnd
    w.agent.activity='idle'
    w.assignment={product:1}
    const scoped=wearFactor(s,p)===1
    delete w.assignment
    p.inspection.at=s.time-maintenanceInterval
    const expired=wearFactor(s,p)===1
    ;[before,reached,manual,preserved,sick,headedForBreak,smoke,scoped,expired]
  `)
  assert.deepEqual([...results],[true,true,true,true,true,true,true,true,true])
})

test('scrap at high speed uses the inspection on the physical finishing machine',()=>{
  const results=model(`
    const s=automatedShift(null,0,112350)
    arrangeWorkshop(s,0)
    sharedBreaks(s,false)
    s.money=10000
    grantTechnology(s,productTech(23))
    s.autoOrder=false
    s.job=s.purchase=null
    if(!orderRemodel(s,finishPlan(s,23).plan)) throw Error('missing bench')
    selectOrder(s,{...s.contracts[23],qty:96,due:12})
    Object.assign(s.applicants[0],{job:'Instandhaltung',trait:0})
    hire(s,0)
    let machine,phase
    for(let i=0;i<24000;i++) {
      tick(s,step/secondsPerDay,false)
      machine=activeFinisher(s)
      phase=activeStations(s)[0]
      if(machine&&wearFactor(s,machine)===.2&&phase.state==='Läuft') break
    }
    const covered=wearFactor(s,machine)===.2&&wearFactor(s,phase)===1&&phase.state==='Läuft'
    setDriveSpeed(s,machine,1.6)
    phase.phase=.999
    const prior=phase.scrap||0
    const health=machine.health
    random=()=>0
    runMainLine(s,step/secondsPerDay)
    ;[covered,phase.scrap-prior,phase.state,Math.round((health-machine.health)*1000)]
  `)
  assert.deepEqual([...results],[true,1,'Ausschuss',72])
})
