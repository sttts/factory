'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Keep the founding tin order. Give a sawmill its own real crew, stock and packing table.
const workshop=`
  let s=startShift({companyName:'Nord AG',directorName:'Lou Stern'})
  s.money=8000
  s.autoOrder=s.talks=false
  s.skills.push(9)
  s.stock[9]=48
  hireLineCrew(s)
  addBuilding(s,footprint('finish-wood',8,8,0))
  addBuilding(s,footprint('bench',9,7,0))
  commission(s,s.objects[0])
  chooseAmbition(s,'paidStreak')
`

test('both packers sign the first overlapping run, including across reload, retirement and a rename',()=>{
  const result=model(`
    ${workshop}
    selectOrder(s,{...s.contracts[9],routeLine:1})
    const planned=duoProgress(s)
    for(let i=0;i<3000&&!(s.job.duoPack?.time>=s.lines[0].since);i++) tick(s)
    s=deserialize(serialize(s))
    const pending=duoProgress(s)===1&&s.ambition==='paidStreak'&&!s.lines[0].done
    for(let i=0;i<3000&&!s.lines[0].done;i++) tick(s)
    const e=s.achievements.duo,[a,b]=e.packs
    const witnessed=a.name===employee(s,3).name&&b.serial===s.lines[0].crew[1]
    const note=s.noticeBoard.find(n=>n.key==='career:duo')
    const original=JSON.stringify(e)
    dismissNotice(s,note.key)
    for(let i=0;i<300;i++) tick(s)
    retireLine(s,1)
    s.identity.companyName='Neue AG'
    s=deserialize(serialize(s))
    ;[planned,pending,duoProgress(s),s.ambition,witnessed,a.time>=b.started,b.time===e.time,
      note.month===e.month,note.panel,note.text,original===JSON.stringify(s.achievements.duo),
      s.noticeBoard.some(n=>n.key===note.key)]
  `)
  assert.deepEqual([...result],[0,true,2,'paidStreak',true,true,true,true,'career',
    'Zwei Produkte gleichzeitig · Blechdosen · Schnittholz',true,false])
})

test('two staffed side lines can earn the certificate with the main works idle',()=>{
  const result=model(`
    ${workshop}
    s.job=s.purchase=null
    s.stock[0]=110
    buyPlot(s,0)
    for(let i=0;i<3;i++) {
      s.applicants.push(candidate(s))
      s.applicants[0].job=lineJobs[i]
      hire(s,0)
    }
    addBuilding(s,footprint('press',2,1,0))
    addBuilding(s,footprint('bench',2,8,0))
    commission(s,s.objects[2])
    selectOrder(s,{...s.contracts[9],routeLine:1})
    selectOrder(s,{...marketLot(s,0),routeLine:2})
    for(let i=0;i<5000&&!s.achievements?.duo;i++) tick(s)
    const e=deserialize(serialize(s)).achievements.duo
    ;[s.job,e.month===s.month,e.packs.every(p=>s.lines[p.line-1].done>0),...e.packs.map(p=>p.line).sort()]
  `)
  assert.deepEqual([...result],[null,true,true,1,2])
})

test('shipping two different one-piece lots in sequence earns only the changeover memory',()=>{
  const result=model(`
    const s=startShift(null,1)
    s.autoOrder=false
    s.skills.push(15)
    s.purchase=null
    s.stock[1]=s.stock[15]=12
    s.job.qty=1
    chooseAmbition(s,'paidStreak')
    selectOrder(s,{...marketLot(s,15),qty:1})
    for(let i=0;i<60*200&&s.deliveries<2;i++) tick(s)
    const copy=deserialize(serialize(s))
    ;[copy.deliveries,copy.runNotes.sample.product,duoProgress(copy),copy.ambition,copy.achievements.duo]
  `)
  assert.deepEqual([...result],[2,15,0,'paidStreak',undefined])
})

// Exercise the exact counter order in ship and operateLines at lot boundaries.
const boundary=`
  ${workshop}
  const l=s.lines[0]
  Object.assign(l,{qty:24,remaining:24,customer:'Holz AG',rate:5,since:0})
  const main=()=>{careerPack(s,s.job,s.workers[3]);s.packed++}
  const side=()=>{l.remaining--;l.done++;careerPack(s,l,s.workers[10])}
`

test('a queued job starts at production, and a reused line cannot inherit a witness from an older lot',()=>{
  const result=model(`
    ${boundary}
    s.time=1
    main()
    l.since=s.time=2
    side()
    const solo=!!s.achievements?.duo
    const signed=signedOrder(s,marketLot(s,0))
    s.job=null
    s.packed=0
    s.time=4
    startJob(s,signed)
    main()
    const queued=!!s.achievements?.duo
    l.since=s.time=5
    l.remaining=l.qty
    main()
    const reused=!!s.achievements?.duo
    side()
    const e=s.achievements.duo
    ;[solo,queued,reused,s.job.since,s.job.started,...e.packs.map(p=>p.time)]
  `)
  assert.deepEqual([...result],[false,false,false,2,4,5,5])
})

test('no ceremony for a preview, internal lot, same item, unsigned line, detached order or finished truckload',()=>{
  const result=model(`
    ${boundary}
    for(const key of ['trial','design','lost']) {
      s[key]=true
      main()
      side()
      delete s[key]
    }
    const ignored=duoProgress(s)
    s.job.internal=true
    main()
    side()
    delete s.job.internal
    l.product=0
    side()
    main()
    l.product=9
    l.customer=''
    side()
    l.customer='Holz AG'
    careerPack(s,{...l},s.workers[10])
    s.time=1
    s.packed=s.job.qty
    side()
    s.time=2
    l.remaining=0
    s.packed=0
    main()
    ;[ignored,duoProgress(s),s.ambition,!!s.achievements?.duo]
  `)
  assert.deepEqual([...result],[0,1,'paidStreak',false])
})

test('old totals cannot invent a date and a damaged certificate cannot break the career window',()=>{
  const result=model(`
    ${boundary}
    s.packed=2
    l.done=2
    l.remaining-=2
    const old=deserialize(serialize({...s,earlierFirsts:['duo']}))
    main()
    side()
    const e=s.achievements.duo
    e.packs[0].product=e.packs[1].product
    const damaged=deserialize(serialize(s))
    ;[duoProgress(old),old.ambition,duoProgress(damaged)]
  `)
  assert.deepEqual([...result],[0,'paidStreak',0])
})

test('the notification names both products and the certificate translates Hilde’s line in all seven languages',()=>{
  const result=model(`
    ${boundary}
    main()
    side()
    const e=s.achievements.duo
    const detail=keepsakeDetail(s,e)
    if(!e.packs.every(p=>detail.includes(properName(p.name)))) throw Error('Missing packer')
    const quote=detail.match(/<p>(.+)<\\/p>/)[1]
    compileMessages()
    Object.keys(languageNames).map(code=>{
      setLanguage(code)
      const notice=tr(s.noticeBoard.at(-1).text)
      const expected=[careerTitles.duo,products[0].name,products[9].name].map(tr).join(' · ')
      if(notice!==expected||code!=='de'&&tr(quote).includes('Etiketten')) throw Error(code+' '+notice)
      return tr(quote)
    })
  `,['i18n','lang-action-help','lang-core','lang-products','lang-windows','lang-satire','lang-career','windows','career-ui'])
  assert.equal(new Set(result).size,7)
})
