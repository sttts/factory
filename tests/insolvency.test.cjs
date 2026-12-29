const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const run=code=>model(code,['i18n','lang-insolvency','insolvency'])

test('the last word follows posted cents, outstanding invoices and the last red spell',()=>{
  const results=run(`
    const s=startShift()
    s.money=200
    book(s,-435.33,'Einkauf','material')
    book(s,50.05,'Kunde','sale')
    const remarks=[hildeVerdict(s)]
    s.accounts=[{amount:185.27}]
    remarks.push(hildeVerdict(s))
    s.accounts.push({amount:.01})
    remarks.push(hildeVerdict(s))

    // Neither borrowing nor the old purchase is current sales income or a fresh expense.
    s.accounts=[]
    s.time=MONTH*5
    s.month=5
    book(s,80,'Kredit','loan')
    book(s,-.25,'Gebühr','interest')
    remarks.push(hildeVerdict(s))
    book(s,-100,'Löhne','payroll')
    remarks.push(hildeVerdict(s))
    delete s.cashBook
    remarks.push(hildeVerdict(s))
    remarks.map(r=>[r.kind,r.amount,r.sales])
  `)
  assert.deepEqual(Array.from(results,r=>[...r]),[
    ['material',43533,5005],['material',43533,5005],['invoices',18528,undefined],
    ['balance',10553,undefined],['payroll',10000,0],['balance',20553,undefined]
  ])
})

test('the column nets resold shares and avoids blaming purchases already covered by sales',()=>{
  const results=run(`
    const s=startShift()
    book(s,-550,'Aktien','shares')
    book(s,300,'Anteilsverkauf','shares')
    const net=hildeVerdict(s)
    book(s,-600,'Teile','material')
    book(s,600,'Verkauf','sale')
    book(s,-350,'Geldstrafe','fine')
    ;[net.kind,net.amount,hildeVerdict(s).kind]
  `)
  assert.deepEqual([...results],['shares',25000,'fine'])
})

test('retry advice uses the plant reserve, the earliest invoice date and the recorded offence',()=>{
  const rows=run(`
    const s=startShift()
    s.money=200
    book(s,-300,'Neubau','investment')
    const before=serialize(s)
    const investment=retryAdvice(s,hildeVerdict(s))
    if(!investment.includes(unitMark(investmentReserve(s)))||serialize(s)!==before) throw Error(investment)
    s.accounts=[{amount:60,month:3},{amount:40,month:1}]
    const soon=retryAdvice(s,hildeVerdict(s))
    if(!soon.includes(dateAt(1))||soon.includes(dateAt(3))) throw Error(soon)
    ;['Kartellstrafe','Geldstrafe · Hilde AG','Bußgeld · Gewerbeaufsicht'].map(reason=>{
      const company=startShift()
      book(company,-foundingCash-100,reason,'fine')
      return retryAdvice(company,hildeVerdict(company))
    })
  `)
  assert.match(rows[0],/Preisabsprachen/)
  assert.match(rows[1],/Gespräch/)
  assert.match(rows[2],/Prüfbericht/)
})

test('every closing remark and next step survives localisation with the quoted sums intact',()=>{
  const rows=run(`
    compileMessages()
    const copy=[]
    for(const code of Object.keys(languageNames)) {
      setLanguage(code)
      for(const [kind,{quote:text}] of Object.entries(lastWords)) {
        const quote=text.replace('{0}',unitMark(483.24)).replace('{1}',unitMark(27.81))
        const line=tr('„'+quote+'“')
        if(code!=='de'&&line.includes(quote)||/[{}]|NaN/.test(line)||
           !line.includes(tr(unitMark(483.24)))||text.includes('{1}')&&!line.includes(tr(unitMark(27.81))))
          throw Error(code+' · '+kind+' · '+line)
        copy.push(line)
      }
      for(const entry of [...Object.values(lastWords).map(r=>r.tip),cartelLesson,bribeLesson]) {
        const note=entry.replace('{0}',entry===lastWords.invoices.tip?dateAt(1):unitMark(77.03))
        if(code!=='de'&&tr(note)===note||/[{}]|NaN/.test(tr(note))) throw Error(code+' · '+tr(note))
        copy.push(tr(note))
      }
    }
    copy.length
  `)
  assert.equal(rows,7*(9+11))
})

test('the early land purchase survives a reload and the comparison reconciles to booked cents',()=>{
  const result=run(`
    const plant=startShift({companyName:'Froschwerke',directorName:'Greta Dorn'},0,1207)
    legacyPickup(plant)
    // Replay the original 200 M bankruptcy and reconcile every cent after restoring it.
    plant.money=plant.startingCash=200
    arrangeWorkshop(plant,0)
    for(let frame=0;frame<195*120&&!plant.lost;frame++) {
      if(frame===48*120) buyPlot(plant,3)
      tick(plant,step/secondsPerDay)
    }
    const s=deserialize(serialize(plant)),before=serialize(s)
    const r=closingReport(s),purchase=r.points[r.event]
    ;[s.lost,r.verdict.plot,r.opening,purchase.cash,purchase.example,r.firstRed.cash,
      r.final,r.points.at(-1).example,r.wages,s.delivered,s.job.qty,serialize(s)===before]
  `)
  assert.deepEqual([...result],[true,true,20000,3879,17879,-367,-6739,7261,1800,81,120,true])
})

test('the example preserves same-day transactions, net share proceeds and every unrelated credit',()=>{
  const result=run(`
    const s=startShift()
    s.money=200
    book(s,-500,'Aktien','shares')
    book(s,50,'Bank','loan')
    s.time=12
    book(s,100,'Rückverkauf','shares')
    book(s,-20,'Löhne','payroll')
    s.time=20
    const r=closingReport(s)
    ;[r.verdict.kind,r.event,r.points.map(p=>[p.day,p.cash,p.example])]
  `)
  assert.equal(result[0],'shares')
  assert.equal(result[1],1)
  assert.deepEqual(Array.from(result[2],p=>[...p]),[[-1,20000,20000],[0,-25000,25000],[12,-17000,23000],[20,-17000,23000]])
})

test('a running-cost example covers the worst day, never waives payroll or invents missing history',()=>{
  const result=run(`
    const s=startShift()
    s.money=200
    book(s,-312.48,'Löhne','payroll')
    s.time=8
    book(s,80,'Kunde','sale')
    const r=closingReport(s)
    delete s.cashBook
    const legacy=closingReport(s)
    s.time=13
    book(s,-1,'Strom','energy')
    const partial=closingReport(s)
    ;[r.verdict.kind,r.reserve,r.points.at(-1).example,legacy.final,legacy.points.length,closingChart(legacy),
      partial.partial,partial.from,partial.opening,partial.final]
  `)
  assert.deepEqual([...result],['payroll',11248,8000,-3248,1,'',true,13,-3248,-3348])
})
