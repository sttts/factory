const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a passive game has local news but no wager, charge, win or change to the factory random stream',()=>{
  const results=model(`
    const s=startShift(),money=s.money,seed=s.seed,owners=new Set()
    s.network.plants[0].owned=true
    const l=lottery(s,1423456)
    for(let i=1;i<=900;i++) {
      s.month=i
      const issue={}
      lotteryMonth(s,issue)
      const d=issue.draw
      if(!validTip(d.numbers)||d.ticket||issue.extra||!!d.winter!==((i+10)%12===11)) throw Error(i)
      validateDraw(d,i,()=>{throw Error('draw '+i)})
      owners.add(d.winner)
      if(d.winter?.winner===d.winner) throw Error('repeated local winner')
      if(d.winter) owners.add(d.winter.winner)
    }
    ;[s.money-money,s.seed-seed,l.auto,owners.has(0),owners.has(1),[...owners].some(n=>n<0),[...owners].some(n=>n>1)]
  `)
  assert.deepEqual([...results],[0,0,false,false,false,true,true])
})

test('the October and November offers share one ticket and the serial belongs only to that December',()=>{
  const results=model(`
    const s=startShift(),before=s.money
    s.month=releaseMonth(1951,9)
    const sept=winterTicket(s)
    s.month++
    const oct=winterTicket(s),serial=s.lottery.lot
    s.month++
    lotteryMonth(s,{})
    const nov=winterTicket(s),same=s.lottery.lot===serial
    s.month++
    const issue={}
    lotteryMonth(s,issue)
    const dec=winterTicket(s),prize=issue.draw.winter.winner===0?winterPrize:0
    ;[sept,oct,nov,same,dec,issue.draw.winter.lot===serial,!s.lottery.lot,before-s.money+prize]
  `)
  assert.deepEqual([...results],[false,true,false,true,false,true,true,8])
})

test('a ticket is prepaid once, bad picks are rejected and renewals stop at an empty till',()=>{
  const results=model(`
    const s=startShift(),l=lottery(s,1234),pick=[1,2,3,4,5,6]
    const bad=[[1,1,2,3,4,5],pick.slice(1),[0,2,3,4,5,6],[1,2,3,4,5,50],null]
    if(bad.some(t=>playLotto(s,t))) throw Error('bad tip accepted')
    s.money=2
    const before=forecastCash(s)
    const first=playLotto(s,pick,true),duplicate=playLotto(s,pick)
    const difference=forecastCash(s).payments-before.payments
    pick[0]=42
    s.month++
    lotteryMonth(s,{})
    const renewed=l.ticket.join(','),paid=s.money
    s.month++
    lotteryMonth(s,{})
    ;[first,duplicate,Math.round(difference),renewed,paid,s.money,l.auto,!l.ticket,playLotto(s,lottoNumbers()),winterTicket(s)]
  `)
  assert.deepEqual([...results],[true,false,1,'1,2,3,4,5,6',0,0,false,true,false,false])
})

test('each prize tier is paid once, with the same December draw regardless of the pick or rival ownership',()=>{
  const results=model(`
    const payouts=[]
    for(let hits=3;hits<=6;hits++) {
      const s=startShift(),before=s.money,rev=s.revenue
      const l=lottery(s,1234)
      const pick=[10,15,17,36,38,41].slice(0,hits).concat([45,46,47].slice(0,6-hits))
      playLotto(s,pick)
      winterTicket(s)
      l.lot=1
      if(hits%2) s.network.plants.forEach(p=>p.owned=true)
      s.month++
      const issue={}
      lotteryMonth(s,issue)
      lotteryMonth(s,{})
      const d=issue.draw
      if(d.winter.number!==12||lottoHits(d)!==hits||s.revenue!==rev||l.ticket||l.lot) throw Error('settlement')
      payouts.push(s.money-before+9)
    }
    payouts
  `)
  assert.deepEqual([...results],[0,500,3000,49000])
})

test('a saved double win appears in one special edition and resumes the same subscription without another payout',()=>{
  const results=model(`
    const s=startShift({directorName:'Erika',companyName:'Erika & Co.'})
    const l=lottery(s,1234)
    playLotto(s,[10,15,17,36,38,41],true)
    winterTicket(s)
    l.lot=12
    const checkpoint=serialize(s)
    const replay=()=>{
      const t=deserialize(checkpoint)
      t.time=MONTH
      t.month++
      publish(t)
      return deserialize(serialize(t))
    }
    const a=replay(),b=replay(),issue=a.news[0]
    lotteryMonth(a,{})
    ;[a.money-s.money,issue.extra,issue.identity.directorName,issue.draw.winner,issue.draw.winter.winner,
      JSON.stringify(a.lottery)===JSON.stringify(b.lottery),a.lottery.auto,a.lottery.ticket.join(','),!a.lottery.lot]
  `)
  assert.deepEqual([...results],[49999,true,'Erika',0,0,true,true,'10,15,17,36,38,41',true])
})

test('older saves remain valid and corrupt lottery records are rejected',()=>{
  assert.equal(model(`deserialize(serialize(startShift())).lottery`),undefined)
  for(const damage of ['l.seed=-1','l.lot=68','l.auto=true','l.ticket=[1,2,3,4,5,5]','l.invited=2',
    'd.numbers=[2,2,3,4,5,6]','d.winner=0','d.winner=999','d.winter.number=0']) {
    assert.throws(()=>model(`
      const s=startShift(),l=lottery(s)
      s.time=MONTH
      s.month++
      publish(s)
      const d=s.news[0].draw
      ${damage}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})
