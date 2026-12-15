const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const run=code=>model(code,['i18n','lang-insolvency','insolvency'])

test('the last word follows posted cents, outstanding invoices and the last red spell',()=>{
  const results=run(`
    const s=startShift()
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
    book(s,-300,'Neubau','investment')
    const before=serialize(s)
    const investment=retryAdvice(s,hildeVerdict(s))
    if(!investment.includes(unitMark(investmentReserve(s)))||serialize(s)!==before) throw Error(investment)
    s.accounts=[{amount:60,month:3},{amount:40,month:1}]
    const soon=retryAdvice(s,hildeVerdict(s))
    if(!soon.includes(dateAt(1))||soon.includes(dateAt(3))) throw Error(soon)
    ;['Kartellstrafe','Geldstrafe · Hilde AG','Bußgeld · Gewerbeaufsicht'].map(reason=>{
      const company=startShift()
      book(company,-300,reason,'fine')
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
