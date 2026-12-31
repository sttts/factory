'use strict'

// A plot bought before the red spell can still tie up most of a young company's capital.
function finalStatement(s) {
  return cashTotals(s,{from:Math.max(s.cashBook?.since??cashDay(s),(s.month-11)*MONTH),end:cashDay(s)+1})
}

const deferredKinds=['investment','lab','shares']
function hildeVerdict(s,statement=finalStatement(s)) {
  const gap=Math.round(-s.money*100),open=Math.round(invoiceTotal(s.accounts)*100)
  if(open>=gap&&gap>0) return {kind:'invoices',amount:open}
  if(s.cashBook) {
    const from=Math.max(s.cashBook.since,(s.month-4)*MONTH)
    const {receipts,costs,other}=cashTotals(s,{from,end:cashDay(s)+1})
    const sales=receipts.find(g=>g.kind==='sale')?.sum||0

    // A trivial fee should not take the blame for a large shortfall. Purchases of shares are net of resales.
    const deferrable=g=>deferredKinds.includes(g.kind)
    const expenses=costs.concat(other).filter(g=>!deferrable(g))
    expenses.push(...statement.costs.concat(statement.other).filter(deferrable))
    expenses.sort((a,b)=>a.sum-b.sum)
    for(const {kind,sum,items} of expenses) {
      if(-sum<Math.max(1,gap/4)||!Object.hasOwn(lastWords,kind)) continue
      if((kind==='material'||kind==='payroll')&&-sum<=sales) continue
      const penalty=kind==='fine'?[...items.values()].sort((a,b)=>a.sum-b.sum)[0].label:null
      const start=deferredKinds.includes(kind)?statement.range.from:from
      const plot=kind==='investment'&&items.size===1&&items.has('Grundstück')
      return {kind,amount:-sum,from:Math.floor(start/MONTH),sales,penalty,plot}
    }
  }
  return {kind:'balance',amount:gap}
}

// Turn the old figures into a decision rule for the next company, not a fixed savings target.
function retryAdvice(s,{kind,penalty}) {
  const {tip}=lastWords[kind]
  if(kind==='invoices') return tip.replace('{0}',dateAt(Math.min(...s.accounts.map(a=>a.month))))
  if(kind==='investment'||kind==='shares') return tip.replace('{0}',unitMark(investmentReserve(s)))
  if(penalty==='Kartellstrafe') return cartelLesson
  if(penalty?.startsWith('Geldstrafe · ')) return bribeLesson
  return tip
}

// Merge same-day postings before comparing balances. The book has no reliable intraday order.
function closingReport(s) {
  const statement=finalStatement(s),verdict=hildeVerdict(s,statement)
  const {from,end}=statement.range
  const deferred=deferredKinds.includes(verdict.kind)
  const changes=new Map()
  for(const sheet of s.cashBook?.months||[]) {
    for(const item of sheet.items) for(const [day,value] of item.days) {
      if(day<from||day>=end) continue
      if(!changes.has(day)) changes.set(day,{day,delta:0,held:0})
      const change=changes.get(day)
      change.delta+=value
      if(deferred&&item.kind===verdict.kind) change.held-=value
    }
  }

  // Reconcile to the actual closing balance, including loans, transfers and resold shares.
  const final=Math.round(s.money*100),opening=final-statement.net
  const points=[{day:from-1,cash:opening,example:opening}]
  for(const entry of [...changes.values()].sort((a,b)=>a.day-b.day)) {
    const prev=points.at(-1)
    points.push({...entry,cash:prev.cash+entry.delta,example:prev.example+entry.delta+entry.held})
  }
  if(changes.size&&points.at(-1).day<end-1) points.push({...points.at(-1),day:end-1,delta:0,held:0})

  // For running costs, illustrate the smallest extra cushion that covers the lowest daily balance.
  const reserve=Math.max(0,...points.map(p=>-p.cash))
  if(!deferred) for(const p of points) p.example+=reserve
  const weight=p=>deferred?p.held||0:-p.cash
  const event=points.reduce((best,p,i)=>weight(p)>weight(points[best])?i:best,0)
  const firstRed=s.unpaidSince!=null&&points.find(p=>p.day>=from&&p.day===s.unpaidSince*MONTH&&p.cash<0)
  const groups=[...statement.receipts,...statement.costs,...statement.other].sort((a,b)=>Math.abs(b.sum)-Math.abs(a.sum))
  const partial=!!s.cashBook?.legacy&&from===s.cashBook.since
  const month=cashTotals(s,{from:Math.max(from,s.month*MONTH),end})
  const wages=-(month.costs.find(g=>g.kind==='payroll')?.sum||0)
  const scale=points.length>1?closingPlot(points,from,end):null
  return {verdict,from,end,groups,opening,final,points,event,reserve,firstRed,partial,deferred,wages,scale}
}

function lastColumn(s,r) {
  const {verdict,firstRed,final,points,event,reserve,deferred}=r
  const amount=n=>unitMark(n/100)
  const p=points[event],last=points.at(-1)
  const {kind,plot}=verdict
  let story=''
  if(points.length===1) {
    story=paragraph('Für diesen Zeitraum fehlen die Einzelbuchungen. Den letzten Kassenstand kenne ich. Den Rest müsste ich erfinden.')
  } else {
    if(deferred) {
      story+='<h4>'+(plot?'Erst die Wiese, dann die Löhne':cashKinds[kind][1])+'</h4>'+
        paragraph('Im '+dateAt(Math.floor(p.day/MONTH))+' gingen dafür an einem Tag '+amount(p.held)+' ab. Am Vorabend hatten wir '+amount(points[event-1].cash)+', am Abend danach '+amount(p.cash)+'.')
    } else {
      story+='<h4>Der tiefste Stand</h4>'+paragraph('Die Kasse fiel bis auf '+amount(-reserve)+'. Am Schluss standen wir bei '+amount(final)+'.')
    }
    if(firstRed) story+=paragraph('Im '+dateAt(s.unpaidSince)+' fehlten beim Monatsabschluss '+amount(-firstRed.cash)+'. Von da an war jeder Abschluss rot.')
    if(s.accounts.length) story+=paragraph('Bei den Kunden standen noch '+amount(Math.round(invoiceTotal(s.accounts)*100))+' aus. Die nächste Zahlung war erst für '+dateAt(Math.min(...s.accounts.map(a=>a.month)))+' vorgemerkt.')
  }
  if(s.job&&!s.job.internal&&s.delivered<s.job.qty) {
    story+='<h4>Was auf dem Lieferschein fehlte</h4>'+
      paragraph('Beim letzten Auftrag waren '+s.delivered+' von '+s.job.qty+' Stück verladen. Der Kunde zahlt erst nach der ganzen Lieferung. Mit einem halben Lieferschein konnte ich noch nie einen ganzen Lohn bezahlen.')
  }
  if(points.length>1) {
    const what=plot?'Wenn die Wiese warten darf':deferred?'Was hätte Aufschieben gebracht?':'Wie viel Puffer fehlte?'
    const result=plot?'Ohne den Grundstückskauf stünden hier '+amount(last.example)+'. Das Schöne an einer Wiese ist ja, dass sie einem selten wegläuft.':
      deferred?'Ohne diese Zahlungen läge der letzte Kassenstand bei '+amount(last.example)+'.':
      'Mit '+amount(reserve)+' mehr zu Beginn wäre selbst am knappsten Tag noch die Null drin gewesen. Einen Gewinn macht das freilich noch lange nicht.'
    story+='<section><h4>'+what+'</h4>'+paragraph(result)
    if(deferred&&points.some(p=>p.example<0)) story+=paragraph('Auch dann wäre die Kasse zwischendurch im Minus gewesen. Aufschieben allein hätte also nicht alle Lücken geschlossen.')
    if(deferred&&r.wages>0) story+=paragraph('Allein für die letzte Lohnrunde gingen '+amount(r.wages)+' ab. Die hätte ich vor der Unterschrift beiseitegelegt.')
    story+='</section>'
  }
  return '<div class="last-story">'+story+'</div>'
}

function closingRows(s,r) {
  const {groups,opening,final,from,end,partial}=r
  const max=Math.max(1,Math.abs(opening),...groups.map(g=>Math.abs(g.sum)))
  const bar=(label,value)=>'<div><span>'+label+'</span><i><em class="'+(value<0?'debit':'credit')+
    '" style="width:'+(value?'max(1px,'+100*Math.abs(value)/max+'%)':'0')+'"></em></i><b>'+unitMark(value/100)+'</b></div>'
  return '<div class="closing-rows"><h4>'+companyLabel(s.identity)+' · <span>'+dateAt(Math.floor(from/MONTH))+'</span> – <span>'+dateAt(Math.floor((end-1)/MONTH))+'</span></h4>'+
    (partial?'<small>Teilzeitraum</small>':'')+(groups.length?bar('Kasse zu Beginn',opening):'')+
    groups.map(g=>bar(r.verdict.plot&&g.kind==='investment'?'Grundstück':cashKinds[g.kind][1],g.sum)).join('')+
    '<div><strong>Kasse am Ende</strong><b>'+unitMark(final/100)+'</b></div></div>'
}

// Scale both series together so that toggling the comparison never moves a real booking.
function closingPlot(points,from,end) {
  const values=points.flatMap(p=>[p.cash,p.example])
  const low=Math.min(...values,0),high=Math.max(...values,0)
  const unit=10**Math.floor(Math.log10(Math.max(1,high-low)/4))
  const tick=Math.max(1,Math.round([1,2,2.5,5,10].find(n=>n*unit*4>=high-low)*unit))
  const base=Math.floor(low/tick)*tick,top=Math.ceil(high/tick)*tick
  const y=v=>+(100*(top-v)/(top-base||1)).toFixed(2)
  const x=p=>+(100*(p.day-from+1)/(end-from)).toFixed(2)
  const line=key=>'M0 '+y(points[0][key])+points.slice(1).map(p=>'H'+x(p)+'V'+y(p[key])).join('')
  return {x,y,tick,top,base,actual:line('cash'),example:line('example')}
}

function verdictInvite(r) {
  let picture=''
  if(r.scale) {
    const {actual,example}=r.scale
    picture='<svg class="preview-line" viewBox="0 0 58 38" aria-hidden="true">'+
      '<path fill="#fff5ce" stroke="#1b3646" stroke-width="1.8" d="M1 1H48L57 10V37H1Z"/>'+
      '<path stroke="#b8aa82" d="M5 10H44M5 18H53M5 27H54M18 5V34M32 5V34M46 5V34"/>'+
      '<path fill="#efb34d" stroke="#1b3646" stroke-width="1.5" d="M48 1V10H57"/>'+
      '<g fill="none" stroke-width="2.5" transform="translate(5 8) scale(.47 .24)">'+
      '<path vector-effect="non-scaling-stroke" stroke="#087367" d="'+example+'"/>'+
      '<path vector-effect="non-scaling-stroke" stroke="#bb381f" d="'+actual+'"/></g></svg>'
  }
  const cue=r.verdict.plot?'Hilde rechnet ohne Grundstückskauf':picture?'Hilde prüft die Bücher':'Hildes Rat für den nächsten Versuch'
  return button(picture+'<span class="preview-text"><b>Was hätte das Werk gerettet?</b><small>'+cue+'</small></span>'+
    '<span class="preview-read">Seite 2 lesen</span>','readVerdict')
}

function closingChart(r) {
  if(!r.scale) return ''
  const {y,tick,base,top,actual,example}=r.scale
  const {verdict,points}=r
  let grid=''
  for(let n=top;n>=base;n-=tick) {
    const value=n%100?unitMark(n/100):mark(n/100)
    grid+='<i style="top:'+y(n)+'%"'+(n===0?' class="zero"':'')+'><span>'+value+'</span></i>'
  }
  const first=Math.floor(r.from/MONTH),last=Math.floor((r.end-1)/MONTH)
  const middle=last-first>=3?'<span>'+dateAt(Math.round((first+last)/2))+'</span>':''
  const label=verdict.plot?'Ohne Grundstückskauf':r.deferred?'Ohne diese Zahlungen · '+cashKinds[verdict.kind][1]:'Mit zusätzlichem Puffer'
  const note=r.deferred?'Alle übrigen Buchungen bleiben gleich.':'Nur die Anfangskasse ist höher. Alle Buchungen bleiben gleich.'
  return '<figure class="closing-chart"><div class="chart-heading"><h4>Kassenstand in Mark</h4>'+
    '<button data-action="compareVerdict" aria-pressed="true">Rechenbeispiel</button></div>'+
    '<div class="closing-key"><span>Kassenbuch</span><span class="example">'+label+'</span></div>'+
    '<div class="closing-track" role="slider" tabindex="0" aria-label="Kassenbuch" aria-valuemin="0" aria-valuemax="'+(points.length-1)+'">'+grid+
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
      '<rect y="'+y(0)+'" width="100" height="'+(100-y(0))+'" fill="#d0583015"/>'+
      '<path d="'+actual+'"/><path class="example" d="'+example+'"/></svg>'+
      '<div class="closing-marker"><i></i><i class="example"></i></div></div>'+
    '<div class="closing-dates"><span>'+dateAt(first)+'</span>'+middle+'<span>'+dateAt(last)+'</span></div>'+
    '<div class="closing-readout"><button data-action="ledgerStep:-1" aria-label="Voriger Kassenstand">‹</button>'+
      '<output><span></span><b></b><b class="example"></b></output>'+
      '<button data-action="ledgerStep:1" aria-label="Nächster Kassenstand">›</button></div>'+
    '<figcaption class="example"><b>Rechenbeispiel</b> <span>'+note+'</span></figcaption></figure>'
}

function insolvencyEdition(s,win={}) {
  // A finished company no longer ticks. Keep the report and reading position on its window only.
  const r=win.closing??=closingReport(s)
  const {verdict}=r
  const {kind,amount,from,sales=0,plot}=verdict
  const inside=win.inside
  const decade=Math.min(2020,Math.floor(year(s)/10)*10)
  const quote=plot?'Sie wollten die Wiese kaufen, bevor sie ein anderer kriegt. Jetzt hat er die Wiese, Chef. Und die Fabrik.':
    lastWords[kind].quote.replace('{0}',unitMark(amount/100)).replace('{1}',unitMark(sales/100))
  const lesson=plot?'Kauf erst nach Zahlungseingang. Prüfe in der Firmenkasse im Zahlungskalender, ob genug für Löhne und Material bleibt.':retryAdvice(s,verdict)
  const advice='<aside class="retry-advice"><b>Hildes Rat für den nächsten Versuch</b> <span>'+lesson+'</span></aside>'
  const remark=text=>'<blockquote>'+hildePortrait('brow')+'<div><div class="last-byline"><b>Hilde Band · Direktionssekretärin</b>'+
    (inside||from===undefined?'':'<small>'+dateAt(from)+' – '+dateAt(s.month)+'</small>')+'</div>'+paragraph('„'+text+'“')+'</div></blockquote>'
  const restart=button('Neu beginnen','reset'),games=link('Spielstände','clock')
  if(inside) {
    const title=plot?'Der Preis der schönen Aussicht':'Wo ist das Geld geblieben?'
    const lead=plot?'Sie wollten Platz für die zweite Halle. Ich hätte für den Anfang gern genug Geld für die erste gehabt.':
      r.groups.length?'Sie wollten wissen, wo das Geld geblieben ist. Ich habe die Belege nach Größe sortiert. Wollen Sie wirklich oben anfangen?':quote
    return '<article class="last-edition inside-page"><h2>Blechstädter Tageblatt</h2><div class="folio"><span>'+dateAt(s.month)+'</span> · <b>Die Abrechnung</b></div>'+
      '<h3>'+title+'</h3>'+remark(lead)+'<div class="closing-columns">'+lastColumn(s,r)+'<div>'+closingChart(r)+closingRows(s,r)+'</div></div>'+
      advice+'</article>'+group(restart,games,button('‹ <span>Zur Titelseite</span>','returnVerdict'))
  }
  return '<article class="last-edition front-page"><div>'+paperHeading(s.month,true)+
    '<h3>'+companyLabel(s.identity)+' <span>meldet Insolvenz an</span></h3>'+
    '<div class="last-photo" data-decade="'+decade+'" role="img" aria-label="Hilde und der Chef am letzten Arbeitstag"></div></div>'+
    '<div class="front-copy"><div class="last-balance"><span>Drei Monate in den roten Zahlen. Die Gläubiger haben das Werk übernommen.</span>'+
      '<strong>Kasse · '+unitMark(s.money)+'</strong></div>'+remark(quote)+advice+'</div></article>'+group(verdictInvite(r),restart,games)
}

// Scrub only the printed chart. Redrawing the whole paper here would lose the reader's scroll and touch.
function setClosingPoint(win,index) {
  const {points,from}=win.closing
  const chart=win.querySelector('.closing-chart')
  const track=chart.querySelector('.closing-track')
  const marker=track.querySelector('.closing-marker')
  const {x,y}=win.closing.scale
  const i=win.closingIndex=Math.max(0,Math.min(index,points.length-1))
  const p=points[i],day=Math.max(from,p.day)
  marker.style.left=x(p)+'%'
  marker.firstElementChild.style.top=y(p.cash)+'%'
  marker.lastElementChild.style.top=y(p.example)+'%'
  const date=tr(dateAt(Math.floor(day/MONTH)))+' · '+tr(i?'Tag '+(day%MONTH+1):'Kasse zu Beginn')
  const output=chart.querySelector('output')
  setLabel(output.children[0],date)
  setLabel(output.children[1],tr(unitMark(p.cash/100)))
  setLabel(output.children[2],tr(unitMark(p.example/100)))
  track.setAttribute('aria-valuenow',i)
  track.setAttribute('aria-valuetext',date+' · '+output.children[1].textContent+(win.actualOnly?'':' / '+output.children[2].textContent))
  chart.querySelector('[data-action="ledgerStep:-1"]').disabled=!i
  chart.querySelector('[data-action="ledgerStep:1"]').disabled=i===points.length-1
}

function showClosingComparison(win) {
  win.querySelector('.closing-chart').classList.toggle('actual-only',!!win.actualOnly)
  win.querySelector('[data-action="compareVerdict"]').setAttribute('aria-pressed',!win.actualOnly)
  setClosingPoint(win,win.closingIndex??win.closing.event)
}

function bindLastEdition(win) {
  const page=win.querySelector('.title small')
  setLabel(page,tr('Seite '+(win.inside?2:1)+' von 2'))
  const article=win.querySelector('.last-edition')
  article.scrollTop=win.inside?win.insideTop||0:win.coverTop||0

  // Emphasise the localised amounts only after the complete sentences have been translated.
  for(const p of article.querySelectorAll('.last-story p')) {
    const parts=p.textContent.split(/([-−]?[0-9][0-9.,\u202f]*\sM)/g)
    if(parts.length<2) continue
    p.replaceChildren(...parts.map((part,i)=>i%2?Object.assign(document.createElement('strong'),{textContent:part}):part))
  }
  const track=win.querySelector('.closing-track')
  if(!track) return
  const r=win.closing
  showClosingComparison(win)
  if(!track.onpointermove) track.addEventListener('inspectmove',e=>track.onpointermove(e))
  track.onpointerdown=track.onpointermove=e=>{
    if(e.type==='pointerdown') track.setPointerCapture(e.pointerId)
    const bounds=track.getBoundingClientRect()

    // Keep the opening balance reachable even when the first payment was made on day one.
    const offset=e.clientX-bounds.left
    const edge=e.pointerType==='touch'?10:3
    const fraction=offset<edge?0:offset>bounds.width-edge?1:offset/bounds.width
    const day=r.from-1+(r.end-r.from)*fraction
    const index=r.points.reduce((best,p,i)=>Math.abs(p.day-day)<Math.abs(r.points[best].day-day)?i:best,0)
    if(index!==win.closingIndex) setClosingPoint(win,index)
  }
  track.onkeydown=e=>{
    const i=win.closingIndex
    const keys={Home:0,End:r.points.length-1,ArrowLeft:i-1,ArrowRight:i+1,ArrowDown:i-1,ArrowUp:i+1}
    if(!Object.hasOwn(keys,e.key)) return
    e.preventDefault()
    setClosingPoint(win,keys[e.key])
  }
}

function turnLastEdition(win,command,n) {
  if(command==='ledgerStep') return setClosingPoint(win,win.closingIndex+n)
  if(command==='compareVerdict') {
    win.actualOnly=!win.actualOnly
    return showClosingComparison(win)
  }
  win[win.inside?'insideTop':'coverTop']=win.querySelector('.last-edition').scrollTop
  win.inside=command==='readVerdict'
  refreshPanel(win)

  // The inside spread is wider than the cover. Keep a manually positioned paper on screen.
  refitWindow(win)
  win.querySelector(win.inside?'[data-action="returnVerdict"]':'[data-action="readVerdict"]').focus({preventScroll:true})
}
