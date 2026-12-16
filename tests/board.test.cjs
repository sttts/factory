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
  // The first quarter contains the founding month and two payrolls. The third is due next quarter.
  assert.deepEqual([...results],[321,70,64.2,0,true,'Aktionärsdividende'])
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

test('the financial desk freezes the actual monthly prices, margin, IPO and credit terms',()=>{
  const results=model(`
    const s=startShift()
    tradeEquity(s,25)
    s.crisis=3
    monthEnd(s)
    advanceNetwork(s,.01)
    const issue=s.news[0],f=issue.finance,job=s.contracts[0]
    const before=JSON.stringify(f)
    const quote=f.quotes[1]===plantAt(s,1).ask&&f.quotes[0]===s.listing.price
    const credit=f.loan===loanRate(s)
    const margin=f.margin===Math.round(orderCost(s,job).net/job.qty*100)/100
    monthEnd(s)
    advanceNetwork(s,.01)
    const old=deserialize(serialize(s)).news[1].finance
    ;[issue.extra,f.crisis,quote,credit,margin,JSON.stringify(old)===before]
  `)
  assert.ok(results.every(Boolean))
})

test('the first local quote follows the current production chain, with gains and losses alongside',()=>{
  const rows=model(`
    const s=startShift()
    monthEnd(s)
    advanceNetwork(s,.1)
    const first=id=>quotationList({...s.news[0].finance,product:id},s.news[1].finance)
    ;[first(0)[0].i,first(0)[0].relation,first(20)[0].i,first(20)[0].relation,
      first(12)[0].relation,first(20).some(r=>r.change>0),first(20).some(r=>r.change<0)]
  `)
  assert.deepEqual([...rows],[1,'Lieferant',7,'Abnehmer','Konkurrenz',true,true])
})
