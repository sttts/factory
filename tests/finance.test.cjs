'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

// Exercise the real ordering in tick, including work due exactly at the boundary.
const boundary=`
  const roll=()=>{
    s.time=(s.month+1)*MONTH-step
    tick(s)
    return s.history[0]
  }
`
function check(src,expected) {
  assert.deepEqual([...model(boundary+src)],expected)
}

test('the first day pays the new month, including the first day of a new tax year',()=>{
  check(`
    let s=startShift()
    s.accounts=[{amount:120,month:1,name:'Customer'}]
    const first=roll(),trend=cashTrend(s)
    const early=careerDone(s,'profit')
    const open=s.runningMonth.income-s.runningMonth.expenses
    closePlantMonth(s)
    s=deserialize(serialize(s))
    const second=roll(),annual=s.taxesDue
    const third=roll(),fourth=roll()
    ;[first.profit,first.operating,first.cash,early,open,trend.current,
      second.profit,second.operating,second.cash,s.achievements.profit.month,annual,
      third.profit,third.cash,fourth.profit,fourth.cash,s.taxesDue,s.history.length]
  `,[0,0,0,false,99,99,99,99,9900,1,18,-21,-2100,-21,-3900,0,4])
})

test('an installed drive and loan service belong to the day of handover, not the previous report',()=>{
  check(`
    const s=startShift()
    s.autoBuy=s.autoOrder=false
    borrow(s,120,true,12)
    grantTechnology(s,1)
    const p=s.presses[0]
    orderRetrofit(s,retrofitQuote(s,p).token)
    p.fitting.remaining=motionSeconds(step)
    const a=roll(),b=roll(),c=roll()
    ;[p.retrofit.months[0],s.firstRetrofit.month,s.achievements.retrofit.month,
      a.profit,a.operating,a.cash,b.profit,b.operating,b.cash,c.profit,c.cash]
  `,[1,1,1,0,0,-2400,-21.5,-21.5,-3150,-21.46,-3146])
})

test('the board distributes the three closed results, the new quarter reports the distribution in cash',()=>{
  check(`
    const s=startShift()
    s.autoBuy=s.autoOrder=false
    tradeEquity(s,40)
    book(s,363,'Customer','sale')
    roll()
    roll()
    roll()
    const result=s.listing.last,dividend=s.listing.dividend
    const next=roll()
    ;[result,dividend,s.achievements.quarter.amount,next.profit,next.operating,next.cash,s.listing.result]
  `,[321,64.2,321,-21,-21,-14720,-21])
})

test('sub-cent differences never produce a fictional profitable month or a complete period from gaps',()=>{
  check(`
    const s=startShift()
    book(s,.004,'A','sale')
    book(s,.004,'B','sale')
    const a=roll()
    const incomplete=operatingQuarter(s)
    s.month=5
    s.history=[{month:4,operating:90},{month:2,operating:90},{month:1,operating:90}]
    ;[a.profit,a.operating,a.cash,careerDone(s,'profit'),incomplete,operatingQuarter(s),tradingWindow(s,6,'profit')]
  `,[0,0,0,false,undefined,undefined,undefined])
})
