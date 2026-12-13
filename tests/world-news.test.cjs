const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const model=require('./model.cjs')
const wire=code=>model(code,['i18n','world-news'])

test('every public report has a dated source and a complete edition in seven languages',()=>{
  const sources=fs.readFileSync(path.resolve(__dirname,'../game/WORLD-NEWS.md'),'utf8')
  const expected=[...sources.matchAll(/^\| (\d{4}-\d\d) \| .+? \| \[.+?\]\(https:\/\/\S+\)/gm)].map(m=>m[1])
  assert.equal(expected.length,91)
  const rows=wire(`
    const keys=[]
    for(const [month,text] of worldNews) {
      const row=messages.get(text)
      if(!row||Object.keys(row).length!==7||Object.values(row).some(value=>!value.trim())) throw Error(dateAt(month))
      keys.push(year({month})+'-'+String(1+(month+10)%12).padStart(2,'0'))
    }
    keys
  `)
  assert.deepEqual([...rows],expected)
})

test('the archive rejects missing, malformed, duplicate and out-of-range dates',()=>{
  for(const date of ['1951','1950-10','1951-00','1951-13','1951-2','1951-2.5','1951-02-01','1950-11']) {
    assert.throws(()=>wire("registerDispatches('"+date+"|D|E|F|I|S|J|C')"),/wire date/)
  }
})

test('the issue date alone determines each anniversary and never previews later news',()=>{
  const checks=wire(`
    // Inspect a further century to reach the final retrospective in all editions.
    for(let month=0;month<=releaseMonth(2126,2);month++) {
      const report=worldDispatch(month)
      const age=[0,10,25,50,75,100].find(n=>worldNews.has(month-12*n))
      if(age===undefined&&!report) continue
      if(!report||report.years!==age||report.printed!==month-12*age||
         report.text!==worldNews.get(report.printed)) throw Error('Wrong report for '+dateAt(month))
    }
    const news=(y,m)=>worldDispatch(releaseMonth(y,m))?.text
    const summit=news(1953,6)
    ;[news(1953,5),Object.values(messages.get(summit)).every(t=>t.includes('29')),
      news(1978,6)===summit,news(1987,9),news(1997,12),news(2005,2),
      messages.get(news(1988,9)).zh,worldDispatch(releaseMonth(2126,2)).years]
  `)
  const [before,ascent,anniversary,montreal,kyoto,force,seoul,age]=checks
  assert.equal(before,undefined)
  assert.ok(ascent&&anniversary)
  assert.match(montreal,/sieht vor/)
  assert.match(kyoto,/verabschiedet/)
  assert.match(force,/tritt in Kraft/)
  assert.match(seoul,/汉城/)
  assert.equal(age,100)
})
