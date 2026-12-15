const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const model=require('./model.cjs')
const inspect=code=>model(code,['diagnostic-log'])

test('trace separates the receiving bay, free stock, main feeder and other reservations',()=>{
  const text=inspect(`
    const s=startShift({companyName:'Invisible GmbH',directorName:'Private Example'},1)
    s.purchase=null
    s.stock[1]=36
    s.receipt={product:1,qty:12}
    s.partLoads=[{type:'blank',product:1,to:2,qty:4}]
    s.feeder.qty=8
    observeFactoryLog(s)
    s.time=1
    s.receipt=null
    s.stock[1]-=8
    s.feeder.qty=0
    s.presses[0].state='Wartet auf Lager'
    employee(s,5).agent={x:2,y:3,targetX:1,targetY:9,activity:'fetch',task:'Rohmaterial abholen',wait:2}
    observeFactoryLog(s)
    s.time=2
    s.posts[5]=null
    observeFactoryLog(s)
    const before=serialize(s)
    const report=factoryReport(s)
    if(serialize(s)!==before) throw Error('Copy changed game state')
    report
  `)
  assert.match(text,/12 × Stahlblech an der Rampe.*36\/12\/12\/8\/4/)
  assert.match(text,/Rohmaterial abholen · wartet auf freien Weg.*2,3 → 1,9, wartet 4.0s.*28\/0\/24\/0\/4/)
  assert.match(text,/Abkantbank · Wartet auf Lager/)
  assert.match(text,/Lager · unbesetzt/)
  assert.doesNotMatch(text,/undefined|NaN|Invisible GmbH|Private Example/)
})

test('observing a real delivery preserves outcomes, stops duplicate rows and survives reload',()=>{
  const report=inspect(`
    const s=startShift(),baseline=startShift()
    for(let i=0;i<600;i++){
      tick(s)
      tick(baseline)
      if(i%15===0) observeFactoryLog(s)
    }
    observeFactoryLog(s)
    const loaded=deserialize(serialize(s))
    const before=serialize(loaded)
    observeFactoryLog(loaded)
    if(serialize(loaded)!==before) throw Error('Replayed on load')
    delete s.diagnosticLog
    if(serialize(s)!==serialize(baseline)) throw Error('Changed simulation')
    factoryReport(loaded)
  `)
  assert.match(report,/an der Rampe/)
  assert.match(report,/Material einlagern/)
  assert.match(report,/Bodenpresse · Läuft/)
})

test('a bankruptcy retains monthly cash movements after both journals have rolled over',()=>{
  const text=inspect(`
    const s=startShift()
    s.money=200
    book(s,-260,'Werkzeug','investment')
    for(let i=0;i<145;i++) {
      s.time+=.1
      s.cart.stopped=!s.cart.stopped
      book(s,-.01,'Teile','parts')
      observeFactoryLog(s)
    }
    for(let i=1;i<=4;i++) {
      s.time=i*MONTH
      monthEnd(s)
      observeFactoryLog(s)
    }
    const loaded=deserialize(serialize(s))
    if(!loaded.lost||loaded.diagnosticLog.length!==factoryLogLimit||loaded.ledger.length!==120) throw Error('Wrong limits or end')
    factoryReport(loaded)
  `)
  assert.match(text,/Insolvenz · Kasse/)
  assert.match(text,/im Minus seit Dez 1950/)
  assert.match(text,/Investitionen -260,00.*Vorfertigung -1,45/)
  assert.match(text,/Löhne · -[\d,]+.M → -[\d,]+.M/)
})

test('older saves report known balances only and discard a damaged optional trace',()=>{
  const old=fs.readFileSync(__dirname+'/fixtures/factory-1.json','utf8')
  const text=inspect(`
    const s=deserialize(${JSON.stringify(old)})
    s.diagnosticLog=[null]
    const loaded=deserialize(serialize(s))
    if(loaded.diagnosticLog) throw Error('Damaged entries retained')
    factoryReport(loaded)
  `)
  assert.match(text,/Noch keine Beobachtungen/)
  assert.doesNotMatch(text,/undefined|NaN/)
})
