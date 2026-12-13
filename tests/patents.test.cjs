const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a funded early series preserves prerequisites and can be priced, built and delivered before the fair',()=>{
  const results=model(`
    const s=startShift()
    s.month=86
    s.time=s.month*MONTH
    s.money=10000
    s.nextIncident=1000
    s.autoOrder=false
    s.purchase=s.job=null
    buildDoor(s,6)
    for(const [type,x,y] of [['fan',1,2],['duct',1,1],['stack',2,1]]) addBuilding(s,footprint(type,x,y,0))
    s.skills.push(1)
    patentOffice(s).ahead=true
    learn(s,3)
    const parents=!s.research
    s.skills.push(2)
    s.patents.ahead=false
    learn(s,3)
    const locked=!s.research
    s.patents.ahead=true
    const before=s.money
    learn(s,3)
    const cost=before-s.money
    for(let i=0;i<6;i++) monthEnd(s)
    s.time=s.month*MONTH
    const ready=s.skills.includes(3)&&s.patents.popup==='p3'
    const ordinary={...s,skills:[0],prices:[],sales:[]}
    refreshMarket(ordinary)
    const premium=Math.abs(s.prices[3]-ordinary.prices[3]*1.08)<.02
    selectOrder(s,marketLot(s,3))
    for(let i=0;i<60*240&&s.job;i++) tick(s)
    ;[parents,locked,cost,ready,premium,s.totalSales,year(s)<1960,excludesRivals(s,3),s.lastBill?.income>0]
  `)
  assert.deepEqual([...results],[true,true,616,true,true,24,true,true,true])
})

test('the patent office charges real fees and only removes competing supply after twelve months',()=>{
  const results=model(`
    const s=startShift()
    s.money=10000
    s.nextIncident=1000
    learn(s,productTech(9))
    monthEnd(s)
    monthEnd(s)
    const start=s.money
    const unrepresented=!filePatent(s,'p9')
    const hired=changeLawyers(s,1)
    const filed=filePatent(s,'p9')
    const fees=start-s.money
    const protectedCase=!filePatent(s,'p9')&&!changeLawyers(s,-1)
    const forecast=forecastCash(s)
    const cost=forecast.payments-payroll(s)-costOfEnergy(s)
    for(let i=0;i<11;i++) monthEnd(s)
    const copy=deserialize(serialize(s))
    const mill=plantAt(copy,4)
    const competing=independentOutput(copy,mill)>0&&!excludesRivals(copy,9)
    monthEnd(copy)
    const blocked=independentOutput(copy,mill)===0&&excludesRivals(copy,9)
    const released=changeLawyers(copy,-1)
    const premium=patentPremium(copy,9)
    for(let i=1;i<patentTerm;i++) {
      monthEnd(copy)
      updateVolumes(copy)
    }
    recordSales(copy,9,10)
    const share=marketShare(copy,9)
    const exclusive=share.percent===100&&share.local===0&&share.outside===0
    monthEnd(copy)
    const expiry=independentOutput(copy,mill)>0&&!excludesRivals(copy,9)&&patentPremium(copy,9)===1
    ;[unrepresented,hired,filed,fees,protectedCase,cost,competing,blocked,released,premium,exclusive,expiry]
  `)
  assert.deepEqual([...results],[true,true,true,30,true,3,true,true,true,1.12,true,true])
})

test('the workforce submits both tooling and product ideas and unused drafts lapse',()=>{
  const results=model(`
    const s=startShift()
    s.money=10000
    s.nextIncident=1000
    for(let i=0;i<12&&!Object.keys(s.patents?.cases||{}).length;i++) monthEnd(s)
    const cases=s.patents.cases,key=Object.keys(cases)[0]
    const author=cases[key].author
    const real=s.workers.some(w=>w.serial===author.serial&&w.name===author.name)
    changeLawyers(s,1)
    filePatent(s,key)
    const stage=key==='mpress'?'press':'pack'
    const before=patentSpeed(s,stage,key.slice(1))
    for(let i=0;i<12;i++) monthEnd(s)
    const effect=patentSpeed(s,stage,key.slice(1))
    const proposal=cases.p0?.author?.name
    const end=cases.p0.created+patentWindow
    while(s.month<end) monthEnd(s)
    ;[real,before,effect,!!proposal,rivalEfficiency(s,0),!excludesRivals(s,0),!cases.p0,!filePatent(s,'p0')]
  `)
  assert.deepEqual([...results],[true,1,1.15,true,.85,true,true,true])
})

test('lab staff extend the lead to five years and a breakthrough survives save and reload',()=>{
  const results=model(`
    const s=startShift()
    s.month=110
    s.money=2000
    s.nextIncident=1000
    s.skills.push(1)
    const office=patentOffice(s)
    office.ahead=true
    office.seed=0
    const without=researchYear(s,4)
    for(let i=0;i<2;i++) {
      Object.assign(s.applicants[0],{ability:5,job:'Forschung'})
      hire(s,0)
      Object.assign(s.workers.at(-1),{onDuty:true,agent:{x:8,y:3,dx:0,dy:0,frac:0,targetX:8,targetY:3}})
    }
    const withTeam=researchYear(s,4)
    learn(s,4)
    monthEnd(s)
    const saved=deserialize(serialize(s))
    const inventor=saved.patents.discovery.author.name
    monthEnd(saved)
    ;[without,withTeam,s.research.remaining,saved.skills.includes(4),saved.patents.cases.p4.author.name===inventor]
  `)
  assert.deepEqual([...results],[1963,1960,2,true,true])
})

test('expired, forged and unfunded patent applications cannot grant exclusive rights',()=>{
  for(const payload of ['c.created=-1','c.filed=30','office.lawyers=0','office.popup="p9"',
    'office.cases.mghost=c','office.cases.p61=c','office.ahead=2','c.author={look:100}']) {
    assert.throws(()=>model(`
      const s=startShift()
      s.money=1000
      learn(s,1)
      monthEnd(s)
      monthEnd(s)
      changeLawyers(s,1)
      filePatent(s,'p1')
      const office=s.patents,c=office.cases.p1
      `+payload+';deserialize(serialize(s))'),/Dateiformat/)
  }
})

test('the public release grants every due product and process once without a lab or patent order',()=>{
  const flags=model(`
    const s=startShift()
    s.nextIncident=1e6
    s.money=100000
    for(const yr of [1955,1956,1957,1965,1995,2030]) {
      s.month=releaseMonth(yr)-1
      adoptStandards(s)
      // The starting press is always included with the factory.
      const due=techniques.map((_,i)=>i).filter(i=>i>0&&standardYear(i)===yr)
      if(!due.length||due.some(id=>hasTech(s,id))) throw Error('premature '+yr)
      monthEnd(s)
      for(const id of due) {
        if(!hasTech(s,id)||!requirements(id).every(p=>hasTech(s,p))) throw Error('missing '+id)
        if(s.patents.cases[patentKey(id)]) throw Error('public patent '+id)
      }
      if(adoptStandards(s).length||s.completedResearch!=null||s.patents.popup) throw Error('duplicate '+yr)
    }
    const copy=deserialize(serialize(s))
    ;[copy.skills.length,copy.network.upgrades.length,copy.research,copy.ledger.some(l=>l.reason.startsWith('Forschung · '))]
  `)
  assert.deepEqual([...flags],[62,10,null,false])
})

test('paid research can beat the public date by years, but an order with no time advantage costs nothing',()=>{
  const result=model(`
    const early=startShift(),late=startShift()
    early.money=late.money=2000
    patentOffice(early).ahead=true
    const lead=standardYear(9)-researchYear(early,9)
    learn(early,9)
    monthEnd(early);monthEnd(early)
    const ready=hasTech(early,9)&&year(early)<techniques[9][1]&&early.patents.popup==='t9'
    late.month=releaseMonth(standardYear(9))-2
    adoptStandards(late)
    const issue=techIssue(late,9)
    learn(late,9)
    const saved=late.money===2000&&!late.research
    monthEnd(late)
    const before=hasTech(late,9)
    monthEnd(late)
    ;[lead,ready,issue,saved,before,hasTech(late,9),late.patents.popup]
  `)
  assert.deepEqual([...result],[7,true,'Kostenlos ab 1957',true,false,true,undefined])
})

test('old saves pick up public designs without losing paid research, orders or patent terms',()=>{
  const flags=model(`
    const s=startShift()
    learn(s,1)
    s.month=releaseMonth(1966,7)
    const c=patentOffice(s).cases.mpress={created:s.month-15,filed:s.month-14}
    const restored=deserialize(serialize(s))
    const intact=patentActive(restored,'mpress')&&restored.patents.cases.mpress.filed===c.filed&&
      restored.research.remaining===s.research.remaining&&restored.money===s.money&&
      JSON.stringify(restored.job)===JSON.stringify(s.job)&&restored.messages.length===s.messages.length
    const caughtUp=hasTech(restored,18)&&hasTech(restored,1)&&!hasTech(restored,4)
    monthEnd(restored)
    monthEnd(restored)
    const copy=deserialize(serialize(restored))
    ;[intact,caughtUp,copy.skills.filter(id=>id===1).length,copy.patents.popup,copy.completedResearch]
  `)
  assert.deepEqual([...flags],[true,true,1,'p1',1])
})

test('a rival adopts a standard in its field for free only once the product patent expires',()=>{
  const flags=model(`
    const s=startShift(),mill=plantAt(s,4),r=rivalAccount(mill)
    r.cash=0
    s.month=releaseMonth(1955)
    adoptStandards(s)
    const office=patentOffice(s)
    office.cases.p9={created:s.month-14,filed:s.month-13}
    developRival(s,mill)
    const blocked=!r.known.includes(9)&&!r.study
    s.month=office.cases.p9.filed+patentReview+patentTerm
    developRival(s,mill)
    developRival(s,mill)
    ;[blocked,r.cash,r.known.filter(id=>id===9).length,r.known.includes(10),!!r.study]
  `)
  assert.deepEqual([...flags],[true,0,1,false,false])
})
