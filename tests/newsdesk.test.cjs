'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const papers=require('./news-inventory.cjs')

test('each issue keeps its original byline, figures and equipment listing, including both sides of a forecast',()=>{
  const counts=model(`
    const seen=new Set()
    for(const high of [true,false]) {
      const s=startShift()
      for(let month=1;month<=190;month++) {
        s.month=month
        s.baseRate=high&&s.news.some(n=>n.column?.id==='loan')?6:3
        s.demand=month%4===1?.7:1.2
        s.stock[0]=10
        if(month===91) s.workers.push(candidate(s))
        s.network.plants[1].owned=true
        s.rail={received:24}
        s.water.dock=true
        s.listing={since:0}
        s.completedResearch=1
        s.patents={lawyers:1}
        s.dinner={month:month-1}
        const before=s.seed,column=pressColumn(s)
        if(before!==s.seed||JSON.stringify(column)!==JSON.stringify(pressColumn(s))) throw Error('unstable edition')
        if(!column) continue
        if(s.news.some(n=>n.column?.id===column.id)) throw Error('repeated '+column.id)
        const n={month,column}
        validateColumn(n,()=>{throw Error('invalid '+column.id)})
        const article=deskStories.get(column.id)
        if(article.after&&!s.news.some(item=>item.column?.id===article.after&&item.month===column.source&&
          item.month<=month-article.delay)) throw Error('orphan '+column.id)
        s.news.unshift(n)
        seen.add(column.id)
      }
    }
    Array.from(deskStories.keys()).filter(id=>!seen.has(id))
  `)
  assert.deepEqual([...counts],[])
})

test('old and new articles remain readable after a rename, a rate change, reload and language changes',()=>{
  model(`
    const s=startShift({directorName:'Alma',companyName:'Falter'})
    for(let i=0;i<5;i++){s.time+=MONTH;monthEnd(s)}
    const copy=deserialize(serialize(s)),n=copy.news.find(n=>n.column)
    const html=printColumn(copy,n)
    copy.identity.companyName='Feder'
    copy.baseRate=19
    copy.materials[0]=77
    if(!html||html!==printColumn(copy,n)||n.identity.companyName!=='Falter') throw Error('revised')
    for(const code of Object.keys(languageNames)) {
      setLanguage(code)
      const body=columnText[n.column.id]
      if(code!=='de'&&tr(body)===body) throw Error(code)
    }
    n.column.id='bad'
    let rejected=false
    try { deserialize(serialize(copy)) } catch {rejected=true}
    if(!rejected) throw Error('unknown story')
  `,['i18n','lang-action-help','lang-newsdesk','windows'])
})

test('at least 200 original printed items have seven complete editions',()=>{
  const entries=papers()
  assert.ok(entries.length>=200)
  assert.equal(new Set(entries.map(e=>e.id)).size,entries.length)
  for(const entry of entries) for(const line of entry.lines) assert.ok(line.length===7&&line.every(Boolean),entry.id)
})
