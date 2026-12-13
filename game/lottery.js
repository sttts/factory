'use strict'

// Monthly P(4 or more) = 13,804 / 13,983,816. With 75 winter draws, 900 tickets average 2.01 wins.
const lottoPrice=1,winterPrice=8,winterPool=67,winterPrize=1000
const lottoPrizes=[0,0,0,0,500,3000,49000]
const kioskDoor=[-7.5,13.85,1.15]
const localWinners=['Else Pfennig','Bruno Bimmel','Hilde Kassensturz','Egon Glück','Lotte Zettel','Rudi Rest','Wilma Wette','Otto Groschen','Erna Wechsel','Kurt Klammer','Irene Tüte','Heinz Keks']

// Start a separate draw stream only when needed. Opening an older save must not change its data.
function lottery(s,seed=s.network.district?.seed??s.seed) {
  return s.lottery??={seed:seed>>>0,last:s.month,auto:false}
}
function winterSale(s) {
  const month=(s.month+10)%12
  return month===9||month===10
}

// Sample without replacement. A quick pick never advances the official draw.
function lottoNumbers(next=Math.random) {
  const pool=Array.from({length:49},(_,i)=>i+1)
  return Array.from({length:6},()=>pool.splice(Math.floor(next()*pool.length),1)[0]).sort((a,b)=>a-b)
}
function validTip(numbers) {
  return Array.isArray(numbers)&&numbers.length===6&&numbers.every((n,i)=>
    Number.isInteger(n)&&n>=1&&n<=49&&(!i||n>numbers[i-1]))
}
function lottoHits(draw) {
  return draw.ticket?.filter(n=>draw.numbers.includes(n)).length??0
}

function playLotto(s,numbers,auto=false) {
  if(s.lost||s.money<lottoPrice||s.lottery?.ticket||!validTip(numbers)) return false
  const l=lottery(s)
  l.ticket=numbers.slice()
  l.auto=auto
  book(s,-lottoPrice,'6 aus 49','capital',kioskDoor)
  return true
}
function winterTicket(s) {
  if(s.lost||!winterSale(s)||s.money<winterPrice||s.lottery?.lot) return false
  const l=lottery(s)
  l.lot=1+Math.floor(Math.random()*winterPool)
  book(s,-winterPrice,'Jahresendlotterie','capital',kioskDoor)
  return true
}

// Zero is the player. A positive ID records a rival owner, a negative one a local resident.
// Owners play privately, so the story never injects unearned sales into a competing plant.
function localWinner(s,next,exclude=0) {
  const firms=s.network.plants.filter(p=>p.open&&!p.owned&&!p.parent&&p.id!==exclude)
  if(firms.length&&next()<.23) return firms[Math.floor(next()*firms.length)].id
  const residents=localWinners.map((_,i)=>-1-i).filter(id=>id!==exclude)
  return residents[Math.floor(next()*residents.length)]
}

// One edition settles both paid tickets before charging the next subscription instalment.
function lotteryMonth(s,issue) {
  if(!s.month||s.lottery?.last>=s.month) return
  const l=lottery(s)
  l.last=s.month
  const draw=issue.draw={numbers:lottoNumbers(()=>random(l)),ticket:l.ticket}
  const prize=lottoPrizes[lottoHits(draw)]

  // The press desk must never influence the next draw, even when a rival changes hands.
  draw.story=Math.floor(random(l)*65536)
  const desk={seed:draw.story},next=()=>random(desk)
  draw.winner=prize?0:localWinner(s,next)
  if(prize) book(s,prize,'Lottogewinn','capital',kioskDoor)

  // A separate winner and report survive a double win in December.
  if((s.month+10)%12===11) {
    const number=1+Math.floor(random(l)*winterPool)
    draw.winter={number,lot:l.lot,winner:number===l.lot?0:localWinner(s,next,draw.winner)}
    if(draw.winter.winner===0) book(s,winterPrize,'Jahresendlotterie','capital',kioskDoor)
    delete l.lot
  }
  const payout=prize+(draw.winter?.winner===0?winterPrize:0)
  if(payout) {
    issue.extra=true
    announce(s,'Lottogewinn · '+mark(payout),'success','kiosk')
  }
  delete l.ticket
  if(l.auto&&!playLotto(s,draw.ticket,true)) {
    l.auto=false
    announce(s,'Lotto-Abo beendet · Zu wenig Geld','warning','kiosk')
  }
}

function validateLottery(s,fail) {
  const l=s.lottery
  if(l===undefined) return
  const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
  if(!l||!integer(l.seed,0xffffffff)||!integer(l.last,s.month)||typeof l.auto!=='boolean'||
    (l.ticket!==undefined||l.auto)&&!validTip(l.ticket)||
    l.lot!==undefined&&(!winterSale(s)||!integer(l.lot,winterPool)||!l.lot)||
    l.invited!==undefined&&!integer(l.invited,s.month)) fail()
}

function validateDraw(draw,month,fail) {
  if(draw===undefined) return
  const winner=id=>Number.isInteger(id)&&id>=-localWinners.length&&id<sites.length
  const number=n=>Number.isInteger(n)&&n>0&&n<=winterPool
  if(!draw||!validTip(draw.numbers)||draw.ticket!==undefined&&!validTip(draw.ticket)||
    !Number.isInteger(draw.story)||draw.story<0||draw.story>65535||!winner(draw.winner)||
    (draw.winner===0)!==(lottoHits(draw)>=4)) fail()
  if(draw.winter!==undefined) {
    const w=draw.winter
    if(!w||(month+10)%12!==11||!number(w.number)||w.lot!==undefined&&!number(w.lot)||
      !winner(w.winner)||(w.winner===0)!==(w.lot===w.number)) fail()
  }
}
