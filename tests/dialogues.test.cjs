const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a collective agreement uses relative raises, costs money and cannot be farmed',()=>{
  const result=model(`
    const s=startShift()
    s.wage=75
    s.union=true
    s.strike=1
    s.mood=26
    const initial=s.money
    bargain(s,'meal')
    const after=s.mood
    bargain(s,'raise')
    const during=[s.wage,s.money-initial,after===s.mood,s.strike,activePact(s).until]
    s.month+=6
    bargain(s,'raise')
    const unchanged=s.wage
    s.month+=18
    s.mood=40
    bargain(s,'raise')
    ;[...during,unchanged,s.wage]
  `)
  assert.deepEqual([...result],[78,-13.5,true,0,24,78,84.24])
})
test('a paid six-month lunch survives reload, expires on the original date and permits new terms',()=>{
  const result=model(`
    let s=startShift()
    s.union=true
    s.wage=78
    s.mood=48
    s.pact={wage:78,meal:true,cost:30,monthly:payroll(s),until:6}
    book(s,-30,'Kantinenzuschuss für sechs Monate')
    s.month=5
    s=deserialize(serialize(s))
    bargain(s,'raise')
    const during=[s.wage,s.money-foundingCash,s.mood===48,s.strike,activePact(s).until,s.pact.started,s.pact.meal]
    s.month++
    s.mood=38
    bargain(s,'raise')
    ;[...during,s.wage,activePact(s).until]
  `)
  assert.deepEqual([...result],[78,-30,true,0,6,0,true,84.24,30])
})
test('an old one-month deferral cannot be extended and triggers the promised strike after reload',()=>{
  const result=model(`
    const s=deserialize(serialize({...startShift(),union:true,delayUntil:1,mood:70}))
    const mood=s.mood
    if(bargain(s,'meal')) throw Error('legacy date ignored')
    s.month++
    labourMonth(s)
    bargain(s,'delay')
    ;[mood,s.strike,s.delayUntil]
  `)
  assert.deepEqual([...result],[70,1,1])
})
test('the open application tray stays stable without disturbing future random events',()=>{
  const result=model(`
    const s=startShift(),other=startShift()
    const letters=s.applicants.map(application)
    const first=s.applicants[0]
    readingPost.add(s)
    labourMonth(s)
    labourMonth(other)
    const retained=s.applicants[0]===first
    negotiatePay(s,0)
    readingPost.delete(s)
    const replied=s.mailReply.serial===first.serial
    labourMonth(s)
    ;[new Set(letters).size,retained,replied,s.applicants[0]!==first,s.mailReply===undefined]
  `)
  assert.deepEqual([...result],[3,true,true,true,true])
  assert.ok(model('const a=startShift(),b=startShift();readingPost.add(a);labourMonth(a);labourMonth(b);a.seed===b.seed'))
})
test('one personal reply per advert expires on payroll even when the open inbox keeps unsolicited letters',()=>{
  const result=model(`
    const s=startShift()
    const events=[]
    onBulletin=(_,event)=>{if(event.panel==='hire') events.push(event.key)}
    s.jobAds=['Verpackung','Transport']
    s.time=MONTH
    monthEnd(s)
    const [a,b]=s.applicants.filter(w=>w.advertised)
    const original=s.applicants[0]
    const separate=events.join(',')==='applicants,applicant:'+a.serial+',applicant:'+b.serial
    a.noticeHidden=true
    const saved=deserialize(serialize(s))
    const hidden=saved.applicants.find(w=>w.serial===a.serial).noticeHidden
    hire(saved,saved.applicants.findIndex(w=>w.serial===a.serial))
    const worker=saved.workers.at(-1)
    s.mailReply={serial:b.serial}
    readingPost.add(s)
    s.time=2*MONTH
    monthEnd(s)
    const closed=deserialize(serialize(s))
    ;[separate,hidden,worker.serial===a.serial,!worker.advertised&&!worker.noticeHidden,s.applicants.length,
      s.applicants[0]===original,withdrawnPost.get(s).length,!s.mailReply,closed.applicants.length,!withdrawnPost.has(closed)]
  `)
  assert.deepEqual([...result],[true,true,true,true,3,true,2,true,3,true])
})
test('old saves drop only expired advertised letters and automatic HR keeps its quiet inbox',()=>{
  const result=model(`
    const s=startShift()
    s.time=MONTH
    s.month=1
    s.applicants[0].advertised=true
    const retained=s.applicants[1].serial
    const loaded=deserialize(serialize(s))
    const events=[]
    onBulletin=(_,event)=>{if(event.panel==='hire') events.push(event.key)}
    s.management={team:{production:1},units:{0:{modes:{staff:2}}}}
    s.jobAds=['Forschung']
    labourMonth(s)
    ;[loaded.applicants.length,loaded.applicants[0].serial===retained,
      events.length,s.applicants.filter(w=>w.advertised).length]
  `)
  assert.deepEqual([...result],[2,true,0,1])
})
test('immediate aid ends one stoppage exactly once and never overdraws the account',()=>{
  const result=model(`
    const s=startShift()
    disaster(s,'Feuer')
    s.money=54
    respondToIncident(s)
    const kind=s.incident.kind
    s.money=55
    respondToIncident(s)
    respondToIncident(s)
    ;[kind,s.incident,s.money]
  `)
  assert.deepEqual([...result],['Feuer',null,0])
})
test('monthly reports include production during the month, not just shipments, and exclude loan proceeds',()=>{
  const result=model(`
    const s=startShift()
    book(s,200,'Kredit','capital')
    book(s,25,'Ware','sale')
    book(s,-10,'Löhne')
    s.packed=2
    s.presses[0].state='Defekt'
    samplePlant(s,2)
    s.month=1
    publish(s)
    const m=s.history[0]
    s.packed=0
    s.lift.load=2
    s.month=2
    publish(s)
    const back=deserialize(serialize(s))
    ;[m.units,m.down,m.unitCost,m.profit,m.productivity,back.history[0].units,back.history[0].unitCost]
  `)
  assert.deepEqual([...result],[2,2,5,15,2/9,0,null])
})
test('front-page tips respect secondary requirements, current research and archived authors',()=>{
  const result=model(`
    const s=startShift()
    const name=s.news[0].author.name
    s.workers[0].name='Linke Hand'
    s.month=900
    s.skills=[0,1,2,3,4,5,6]
    s.research={id:7,remaining:2}
    const issue=frontPage(s)
    ;[s.news[0].author.name===name,issue.idea]
  `)
  assert.deepEqual([...result],[true,-1])
})

// Exercise the same panel renderers used by the browser without needing a canvas for these paths.
const windows='const document={addEventListener(){}}\n'+
  ['i18n','lang-action-help','lang-satire','catalog-ui','management-ui','commissioning','orders-ui','standing-ui','windows','satire-ui'].map(file=>require('node:fs').readFileSync(require.resolve('../game/'+file+'.js'),'utf8')).join('\n')+
  '\nfunction researchSample(){ return "" }\n'
test('the catalogue lists copied plans separately from machine savings and still shows missing skills',()=>{
  const text=model(windows+`
    const s=startShift()
    s.network.dossiers=[10]
    researchSummaryCard(s,10)
  `)
  assert.match(text,/Marktstart · 1950[^]*Kostenlos ab 1955/)
  assert.match(text,/Vorstufen fehlen[^]*Schnittholz/)
  assert.match(text,/Maschinenbonus[^]*0 M · 0 Mon\.[^]*Fremde Pläne[^]*−75 %/)
  assert.match(text,/data-action="research:20" disabled>Erforschen · 31 M · 1 Mon\./)
})
test('new quotes never replace the displayed reservation at the turn of the month',()=>{
  const text=model(windows+`
    const s=startShift()

    // The customer's negotiated price differs from the published November bid in the chart.
    s.contracts[0]={...s.contracts[0],qty:84,price:4.42}
    selectOrder(s,s.contracts[0])
    monthEnd(s)
    s.contracts[0]={...s.contracts[0],qty:72,price:4.59}
    productPanel(s)
  `)

  // The pending order keeps last month's price, separate from the new quote for the same product.
  const [reservation,requests]=text.split('Direkt produzierbar')
  assert.match(reservation,/Vorgemerkt · 1[^]*84 × 4,42\sM/)
  assert.doesNotMatch(reservation,/72 × Blechdosen|4,59\sM/)
  const quote=requests.split('</article>')[0]
  assert.match(quote,/data-offer="0"[^]*72 × Blechdosen[^]*4,59\sM je Stück[^]*data-action="accept:0" >In Warteliste aufnehmen/)
  assert.match(quote,/Angebotspreis je Stück[^]*4,43\sM → 4,59\sM/)
  assert.doesNotMatch(quote,/4,42\sM/)
})
test('retirement cannot silently switch the open personnel record to the replacement',()=>{
  const text=model(windows+`
    const s=startShift()
    personSerial=s.workers[0].serial
    fireSerial=personSerial
    s.month=420
    labourMonth(s)
    workerPanel(s)
  `)
  assert.match(text,/Akte geschlossen/)
  assert.doesNotMatch(text,/dismiss:/)
})
test('the product catalogue cannot replace a binding tender',()=>{
  const text=model(windows+`
    const s=startShift()
    selectOrder(s,{...s.contracts[0],tender:true})
    productPanel(s)
  `)
  assert.match(text,/Vorgemerkt · 1/)
  assert.match(text,/data-action="accept:0" >In Warteliste aufnehmen/)
  assert.match(text,/data-action="spot:0" >Tagespreis/)
})
