const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('cash flow measures net deposits and withdrawals including capital, independently of earnings',()=>{
  const values=model(`
    const s=startShift()
    s.accounts.push({amount:400,month:2,name:'Offen'})
    s.packed=25
    const initial=cashTrend(s).current
    book(s,-45.99,'Maschine','capital')
    book(s,100,'Kredit erhalten','capital')
    book(s,2.77,'Verkauf','sale')
    book(s,-9.12,'Wartung')
    const after=cashTrend(s)
    ;[initial,after.current,after.previous,s.money,s.cashflow.days.length]
  `)
  assert.deepEqual([...values],[0,47.66,0,247.66,1])
})

test('today and the previous 29 days roll past a month end without double counting',()=>{
  const values=model(`
    const s=startShift()
    const sample=[]
    for(const [day,change] of [[0,80],[29,-10],[30,-15],[59,5],[60,-2],[120,0]]) {
      s.time=day
      if(change) book(s,change,'Zahlung')
      const {current,previous,series}=cashTrend(s)
      if(series[0]!==previous*100||series.at(-1)!==current*100) throw Error('chart endpoints')
      sample.push(current,previous)
    }
    sample
  `)
  assert.deepEqual([...values],[80,0,70,0,-25,80,-10,70,3,-25,0,0])
})

test('more than a journal of payments per day still fits in sixty daily totals and survives reloading',()=>{
  const values=model(`
    const s=startShift()
    for(let d=0;d<90;d++) {
      s.time=d
      for(let i=0;i<130;i++) book(s,d<60?-.01:.02,'Zahlung')
    }
    const copy=deserialize(serialize(s))
    const {current,previous}=cashTrend(copy)
    ;[copy.ledger.length,copy.cashflow.days.length,current,previous,copy.money]
  `)
  assert.deepEqual([...values],[120,60,78,-39,200])
})

test('old saves keep their balance without inventing daily totals for undated transactions',()=>{
  const values=model(`
    const s=startShift()
    s.time=125
    book(s,-10,'Alt')
    delete s.cashflow
    const copy=deserialize(serialize(s))
    const old=cashTrend(copy)
    book(copy,9,'Neu','sale')
    const now=cashTrend(copy)
    copy.time+=59
    const later=cashTrend(copy)
    ;[copy.money,old.current,old.previous,now.current,now.previous,now.partial,later.current,later.previous,later.partial]
  `)
  assert.deepEqual([...values],[199,0,null,9,null,true,0,9,false])
})

test('invalid daily cash records cannot enter a running game',()=>{
  for(const days of ['[null]','[{day:1,net:250}]','[{day:0,net:.1}]','[{day:0,net:3},{day:0,net:7}]']) {
    assert.throws(()=>model(`
      const s=startShift()
      s.cashflow.days=${days}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('the 24-month curve excludes borrowing but still records purchases, repayments and interest',()=>{
  const result=model(`
    const s=startShift()
    borrow(s,100,true)
    book(s,-15,'Maschine','capital')
    settleDebt(s,20)
    const raw=cashTrend(s),adjusted=cashTrend(s,true)
    const initial=flowHistory(s,adjusted)
    for(let month=1;month<=26;month++) {
      s.time=MONTH*month
      s.month=month
      book(s,-1.25,'Zinsen')
      closePlantMonth(s)
      if(month===1&&s.history[0].cash!==-3500) throw Error('boundary or loan')
      book(s,month,'Eingang','sale')
    }
    const copy=deserialize(serialize(s))
    const points=flowHistory(copy,cashTrend(copy,true))
    ;[raw.current,adjusted.current,initial.length,points.length,points[0].month,points[0].cash,points.at(-1).month,points.at(-1).cash]
  `)
  assert.deepEqual([...result],[65,-35,1,24,3,175,26,2475])
})

test('old profit history cannot become cash history and a loan remains excluded after reloading',()=>{
  const result=model(`
    const s=startShift()
    s.time=90
    s.month=3
    s.history=[{month:2,profit:555}]
    delete s.cashflow
    borrow(s,100,true)
    book(s,-12,'Wartung')
    const copy=deserialize(serialize(s))
    const points=flowHistory(copy,cashTrend(copy,true))
    ;[copy.money,points.length,points[0].cash,cashTrend(copy).current]
  `)
  assert.deepEqual([...result],[288,1,-1200,88])
})
