const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a listing raises cash once, never counts as sales or raises its own valuation',()=>{
  const results=model(`
    const s=startShift(),initial=s.money,price=stockPrice(s)
    const invalid=[-1,0,9,.5,101,NaN].every(n=>!tradeEquity(s,n))
    const {amount}=equityQuote(s,25)
    const bought=tradeEquity(s,25)
    const again=tradeEquity(s,10)
    ;[invalid,bought,again,s.listing.outside,Math.round((s.money-initial)*100)===Math.round(amount*100),
      s.revenue,plantMonth(s).income,stockPrice(s)===price]
  `)
  assert.deepEqual([...results],[true,true,false,25,true,0,0,true])
})

test('higher public stakes restrict new debt and a full buyback removes the board',()=>{
  const results=model(`
    const s=startShift()
    tradeEquity(s,25)
    s.month=1
    tradeEquity(s,26)
    const limit=loanLimit(s)
    borrow(s,limit+50)
    const refused=s.debt===0
    s.month=2
    const invalid=tradeEquity(s,-52)
    const buy=tradeEquity(s,-51)
    ;[refused,invalid,buy,!s.listing,loanLimit(s)>limit]
  `)
  assert.deepEqual([...results],[true,false,true,true,true])
})

test('quarterly dividends on actual profits, penalties for uncovered bribes and no duplicate reviews',()=>{
  const results=model(`
    const s=startShift()
    tradeEquity(s,40)
    s.visits=newVisits()
    s.visits.scandals++
    book(s,363,'Customer','sale')
    for(let i=0;i<3;i++) monthEnd(s)
    const before=s.money
    boardMonth(s)
    const b=deserialize(serialize(s)).listing
    ;[b.last,b.trust,b.dividend,b.result,s.money===before,s.ledger[0].reason]
  `)
  assert.deepEqual([...results],[300,70,60,0,true,'Aktionärsdividende'])
})

test('losses lead to a warning, then dismissal even with cash left, preserved on reload',()=>{
  const results=model(`
    const s=startShift()
    tradeEquity(s,51)
    for(let i=0;i<6;i++) monthEnd(s)
    const warning=s.message
    for(let i=0;i<3;i++) monthEnd(s)
    const saved=deserialize(serialize(s)),time=saved.time
    tick(saved)
    ;[warning,saved.lost,saved.listing.dismissed,saved.money>0,saved.time===time,tradeEquity(saved,-51)]
  `)
  assert.deepEqual([...results],['Letzte Warnung des Aufsichtsrats',true,true,true,true,false])
})

test('legacy saves stay private and invalid board records are rejected',()=>{
  assert.equal(model('deserialize(serialize(startShift())).listing'),undefined)
  for(const field of ['outside=101','price=-1','trust=0','traded=7','dismissed=true','capital=null']) {
    assert.throws(()=>model('const s=startShift();tradeEquity(s,10);s.listing.'+field+';deserialize(serialize(s))'))
  }
})
