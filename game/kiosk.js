'use strict'

// The paper records a name at publication. A later takeover or a rename cannot rewrite the headline.
function winnerStory(s,n,winner,roll,prize) {
  const plant=winner>0?plantAt(s,winner):null
  const site=plant?siteFor(plant):null
  const name=winner<0?localWinners[-winner-1]:site?.owner||n.identity?.directorName||'Direktion'
  const lines=winner<0?lotteryCopy.local:winner?lotteryCopy.owner:lotteryCopy.player
  const firm=site?' · '+properName(site.name):''
  return '<div class="lotto-winner"><strong>Lottogewinn</strong> · '+properName(name)+firm+
    (prize?' · '+mark(prize):'')+paragraph(lines[roll%lines.length])+'</div>'
}

function numberRow(numbers,tip=[]) {
  return '<div class="lotto-balls">'+numbers.map(n=>'<b'+(tip.includes(n)?' class="match"':'')+'>'+n+'</b>').join('')+'</div>'
}
function drawReport(s,n) {
  const d=n.draw
  if(!d) return ''
  const w=d.winter,hits=lottoHits(d)
  const summary=d.ticket?row('Dein Tipp',d.ticket.join(' · '))+row('Richtige',hits+' / 6'):''
  const finale=w?'<h4>Jahresendlotterie</h4>'+row('Gewinnlos','№ '+w.number)+
    (w.lot?row('Dein Los','№ '+w.lot):'')+winnerStory(s,n,w.winner,(d.story>>>4)+1,winterPrize):''
  return '<section class="draw-report'+(d.winner===0||w?.winner===0?' won':'')+'">'+
    '<h4>6 aus 49 · '+dateAt(n.month)+'</h4>'+numberRow(d.numbers,d.ticket)+summary+
    winnerStory(s,n,d.winner,d.story,lottoPrizes[hits])+finale+'</section>'
}

function winterSlip(s,popup=false) {
  if(!winterSale(s)) return ''
  const lot=s.lottery?.lot,short=s.money<winterPrice
  const sale=lot?row('Dein Los','№ '+lot)+paragraph('Bezahlt. Ziehung im Dezember.') :
    group(button('Los kaufen · '+mark(winterPrice),'lotto:winter',short),popup?button('Dieses Jahr aussetzen','lotto:pass'):'')+
    (short?paragraph('Zu wenig Geld'):'')
  return '<section class="winter-slip"><strong>Jahresendlotterie · '+year(s)+'</strong>'+
    row('Hauptgewinn',mark(winterPrize))+row('Gewinnchance','1 / '+winterPool)+
    (lot?'':paragraph('Bis Ende November am Kiosk. Ziehung am 1. Dezember.'))+sale+
    (popup?'<q>'+lotteryCopy.pitch[year(s)%lotteryCopy.pitch.length]+'</q>':'')+'</section>'
}

// An invitation is optional. Wait for a clear moment and never reopen after a dismissal or handover.
function offerLottery(s) {
  const popup=document.getElementById('win-winter')
  if(popup&&(!winterSale(s)||s.lottery?.lot)) popup.remove()
  if((s.month+10)%12!==9||s.lottery?.invited===s.month||s.lottery?.lot||
     s.lost||!hasControl||!speed||decisionDesk.open||document.hidden||games.open||registry.open||
     building||drag||toolView||s.visit||s.patents?.popup||keys.size||waitForWindow(s)||editionDesks.has(s)) return
  const kiosk=document.getElementById('win-kiosk')
  if(!kiosk&&panels.childElementCount) return
  lottery(s).invited=s.month
  if(!kiosk) automaticWindow(s,'winter')
  saveLocal('resume')
}

// The unfinished slip belongs to its window. Only a paid ticket enters the save.
function kioskPanel(s,win={}) {
  const l=s.lottery,tip=l?.ticket||(win.tip??=[])
  const next=dateAt(s.month+1)
  let slip
  if(l?.ticket) {
    slip=numberRow(tip)+row('Bezahlt bis zur Ziehung',next)+
      (l.auto?group(button('Abo kündigen','lotto:stop'))+paragraph('Abo aktiv. Bei Geldmangel endet es automatisch.'):
        group(button('Ab der nächsten Runde abonnieren','lotto:renew')))
  } else {
    const blocked=tip.length!==6||s.money<lottoPrice
    const grid=Array.from({length:49},(_,i)=>{
      const n=i+1,on=tip.includes(n)
      return '<button data-action="pickBall:'+n+'" aria-pressed="'+on+'"'+(!on&&tip.length===6?' disabled':'')+'>'+n+'</button>'
    })
    slip='<div class="lotto-select"><b>'+tip.length+' / 6</b>'+button('Zufallstipp','lotto:quick')+
      button('Zahlen löschen','lotto:clear',!tip.length)+'</div><div class="lotto-grid">'+grid.join('')+'</div>'+
      group(button('Einzeltipp · '+mark(lottoPrice),'lotto:once',blocked),
        button('Abo · '+mark(lottoPrice)+' / Monat','lotto:subscribe',blocked))+
      (s.money<lottoPrice?paragraph('Zu wenig Geld'):paragraph('Sechs Zahlen wählen. Im Abo spielen dieselben Zahlen jeden Monat.'))
  }
  return winterSlip(s)+'<section class="lotto-slip"><div class="lotto-heading"><strong>6 aus 49</strong>'+
    '<span>Ziehung · '+next+'</span></div>'+slip+
    '<div class="lotto-rates">'+lottoPrizes.slice(4).map((amount,i)=>'<span>'+(i+4)+' / 6 <b>'+mark(amount)+'</b></span>').join('')+
    '</div></section>'+group(button('Kiosk zeigen','lotto:locate'),link('Zeitung','paper'))+drawReport(s,s.news[0])
}

function lotteryAction(s,win,command,arg) {
  if(command==='pickBall') {
    const tip=win.tip,n=Number(arg)
    if(!s.lottery?.ticket&&tip&&Number.isInteger(n)&&n>=1&&n<=49) {
      if(tip.includes(n)) tip.splice(tip.indexOf(n),1)
      else if(tip.length<6) tip.push(n)
      tip.sort((a,b)=>a-b)
    }
    return true
  }
  if(command!=='lotto') return false
  switch(arg) {
    case 'locate':
      focusLocation(win,...iso(...kioskDoor),2.1,340,330)
      break
    case 'quick': win.tip=lottoNumbers();break
    case 'clear': win.tip=[];break
    case 'pass': win.remove();break
    case 'winter':
      if(winterTicket(s)) {
        if(win.dataset.kind==='winter') win.remove()
        announce(s,'Jahresendlotterie · Dein Los · № '+s.lottery.lot,'info','kiosk','lottery-ticket')
        saveLocal('resume')
      }
      break
    case 'once':
    case 'subscribe':
      if(playLotto(s,win.tip,arg==='subscribe')) {
        delete win.tip
        saveLocal('resume')
      }
      break
    case 'stop':
    case 'renew':
      if(s.lottery?.ticket) {
        s.lottery.auto=arg==='renew'
        saveLocal('resume')
      }
      break
  }
  return true
}
