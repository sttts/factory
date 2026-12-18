'use strict'

// Store the calendar selection on this window. A live page follows the next month automatically.
function changeStatement(s,win,command,arg) {
  const {start,current,span,first}=statementRange(s,win.cashSpan||3,win.cashMonth)
  if(command==='cashSpan') {
    win.cashSpan=Number(arg)
    const month=start===current?s.month:start+span-1
    win.cashMonth=statementStart(month,win.cashSpan)===statementStart(s.month,win.cashSpan)?undefined:month
  } else {
    const next=arg==='back'?start-span:arg==='next'?start+span:current
    win.cashMonth=next>=current?undefined:Math.max(first,next)
  }
}

function cashPeriodTitle(month,span) {
  const y=year({month})
  if(span===12) return y
  if(span===3) return 'Q'+(1+(month+10)%12/3)+' '+y
  return dateAt(month)
}
function cashDate(day,span) {
  return 'Tag '+(day%MONTH+1)+(span===1?'':' · '+dateAt(Math.floor(day/MONTH)))
}
function cashControls(r) {
  const {span,start,first,current,from,end,compare,previous,partial}=r
  const arrow=(direction,label,symbol,disabled)=>'<button data-action="cashPage:'+direction+'" aria-label="'+label+'"'+
    (disabled?' disabled':'')+'>'+symbol+'</button>'
  const caption=cashPeriodTitle(start,span)
  const period=compare?cashPeriodTitle(start-span,span):''
  const until=end<(start+span)*MONTH?' · '+cashDate(end-1,span):''
  const prior=compare&&until?' · '+cashDate(previous+end-from-1,span):''
  return '<div class="cash-switch">'+button('Monat','cashSpan:1',span===1)+button('Quartal','cashSpan:3',span===3)+
    button('Jahr','cashSpan:12',span===12)+button('Heute','cashPage:live',start===current)+'</div>'+
    '<div class="cash-page">'+arrow('back','Voriger Zeitraum','◀',start===first)+'<div><b>'+caption+'</b>'+until+
    (compare?'<small>Verglichen mit · '+period+prior+'</small>':'<small>Kein vollständiger Vergleich</small>')+
    '</div>'+arrow('next','Nächster Zeitraum','▶',start===current)+'</div>'+
    (partial?'<small class="cash-incomplete">Teilzeitraum · Erfasst ab · '+cashDate(from)+'</small>':
      start<0?'<small class="cash-incomplete">Seit Gründung · '+dateAt(0)+'</small>':'')
}

const cashMark=cents=>flowAmount(cents/100,true)
function cashChange(g) {
  const {sum,before}=g
  if(!before&&!sum) return '–'
  const change=before?(Math.abs(sum/before)-1)*100:0
  const percent=change>100?Math.round(change):Math.round(change*10)/10
  const value=!before?'Neu':percent>9999?'>9999 %':(percent>0?'+':'')+String(percent).replace('.',',')+' %'
  return '<span class="cash-change '+flowSign(sum-before)+'">'+value+'</span>'
}

function cashGroup(g,scale,compare) {
  const items=[...g.items.values()].sort((a,b)=>Math.abs(b.sum)-Math.abs(a.sum))
  const width=Math.abs(g.sum)*100/scale
  const rows=items.map(i=>{
    const unit=i.units?i.units+' Stück · Ø '+unitMark(Math.abs(i.sum)/100/i.units):'× '+i.count
    return '<div class="cash-item"><span>'+i.label+'<small>'+unit+'</small></span><b>'+cashMark(i.sum)+'</b></div>'
  }).join('')
  return '<details data-fold="cash-'+g.kind+'"><summary><span>'+cashKinds[g.kind][1]+'</span>'+
    '<b>'+cashMark(g.sum)+'</b>'+(compare?cashChange(g):'')+
    '<i><i class="'+flowSign(g.sum)+'" style="width:'+width+'%"></i></i></summary>'+
    '<div class="cash-lines">'+rows+(compare?row('Vorperiode',cashMark(g.before)):'')+'</div></details>'
}

// Explain an actual change in paid amounts. Never infer a loss on a product from the timing of a bill.
function statementAdvice(s,report) {
  const {costs,receipts,other,net,range}=report
  const groups=[...receipts,...costs,...other]
  const loss=range.compare&&groups.some(g=>g.sum<g.before)
  const impact=g=>(loss?g.before:0)-g.sum
  const driver=groups.filter(g=>impact(g)>0).sort((a,b)=>impact(b)-impact(a))[0]
  if(!driver) return ''
  const {kind,before}=driver
  const text=loss?(before>0?'Weniger eingegangen':'Mehr ausgegeben'):'Größter Abfluss'
  const amount=unitMark(impact(driver)/100)
  const destination={
    parts:'parts',material:'market',payroll:'pay',energy:'production',service:'overlays',water:'water',
    sale:'order',freight:'shipping',works:'groupDesk',lab:'lab',fine:'safety',investment:'production'
  }[kind]
  let advice='',actions=''
  if(range.start===range.current) {
    const open=s.accounts.reduce((total,a)=>total+Math.round(a.amount*100),0)
    if(kind==='parts') {
      const idle=Object.keys(s.network.parts).filter(k=>freeParts(s,k)>0&&driver.items.has('Vorfertigung · '+departments[k][3]))
      const key=idle.sort((a,b)=>freeParts(s,b)*departments[b][4]-freeParts(s,a)*departments[a][4])[0]
      if(key) advice='Freier Bestand · '+departments[key][3]+' · '+freeParts(s,key)+' Stück'
    }
    if(!advice&&net<0&&open>0) advice='Offene Kundenrechnungen · '+unitMark(open/100)
    else if(!advice&&(kind==='parts'||kind==='material')) advice='Was davon liegt noch im Lager?'
    else if(kind==='payroll') advice='Passt die Schicht zum Auftragsbuch?'
    else if(kind==='sale') advice='Wann kommt die nächste Zahlung?'
    else if(kind==='investment') advice='Das Geld steckt im Werk. In der Kasse fehlt es trotzdem.'
    if(kind==='parts'||kind==='material') actions+=link('Lager ansehen','storage')
    if(destination) actions+=link(destination==='market'?'Einkauf':titles[destination],destination)
  }
  return '<aside class="cash-advice">'+hildePortrait(net<0?'brow':'listen')+'<div><b>Hilde Band</b> · '+text+
    '<strong>'+cashKinds[kind][1]+' · '+amount+'</strong>'+(advice?'<span>'+advice+'</span>':'')+
    (actions?group(actions):'')+'</div></aside>'
}

function cashReport(s,win={}) {
  const report=cashStatement(s,win.cashSpan||3,win.cashMonth)
  const {range,receipts,costs,other,operating,net}=report
  const scale=Math.max(1,...[...receipts,...costs,...other].map(g=>Math.abs(g.sum)))
  const expenses=costs.reduce((sum,g)=>sum+g.sum,0)
  const lines=list=>list.map(g=>cashGroup(g,scale,range.compare)).join('')
  const total=(label,value)=>'<div class="cash-total '+flowSign(value)+'"><span>'+label+'</span><b>'+cashMark(value)+'</b></div>'
  const summary=other.length?total('Betriebssaldo',operating)+lines(other):''
  const body=receipts.length||costs.length||other.length?
    total('Kassenänderung',net)+(lines(receipts)||total('Verkaufserlöse',0))+
    total('Betriebsausgaben',expenses)+lines(costs)+summary+statementAdvice(s,report):
    paragraph('Noch keine Zahlungen in diesem Zeitraum.')
  return '<section class="cash-report">'+cashControls(range)+body+'</section>'
}
