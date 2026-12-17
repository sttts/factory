'use strict'

// A manual investment is still possible. Recheck the whole commitment in the ordinary decision window.
function investmentWarning(s,amount,withPart=false) {
  const gap=bankAmount(amount-careerFunds(s))
  if(gap<=0) return ''
  const label=withPart?'Fehlbetrag mit Rücklage und Einbau':'Fehlbetrag mit Rücklage'
  return '<small class="retrofit-issue">'+tr(label)+' · '+bankMark(gap)+'</small>'
}

function retrofitUnits(n) {
  return String(n).replace('.',',')
}

// Cash on hand pays for the part. Keep the next payroll and materials on the calendar as well.
function retrofitReserve(s,q) {
  if(!s.job||s.job.internal) return forecastCash(s).next-q.price
  const cost=orderCost(s,s.job)
  const {buy,vendor,inputs}=cost.plan
  const materials=blankCost(s,s.job.product,buy,100,vendor)+inputs.parts-inputs.owned
  return runway(s,s.job,{...cost,materials:materials+q.price})?.minimum
}

function retrofitReadings(s,o,q) {
  const reading=s.lineLog?.hardware
  let text=''
  if(q.local!=null) {
    text+=row('Maschine pro Monat',retrofitUnits(q.local)+' → '+retrofitUnits(q.localAfter))
    text+=row('Energie und Unterhalt',mark(costOfEnergy(s))+' → '+mark(costOfEnergy(s)))
    const reserve=retrofitReserve(s,q)
    if(reserve!=null) text+=row('Tiefstand bis Zahlung',unitMark(reserve))
    if(q.pairKey) text+=button(machineByKey(s,q.pairKey).name,'inspectRetrofit:'+q.pairKey)
  }
  if(reading?.key===q.key) {
    const value=reading.changed?'Produkt gewechselt':reading.before==null||reading.after==null?
      'Messzeit zu kurz':reading.before+' → '+reading.after
    text+=row('Verladen · 30 Tage vor und nach Einbau',value)
  }
  if(!q.gain&&['Material fehlt','Wartet auf Lieferung'].includes(q.nextBottleneck)) text+=link('Lieferanten','market')
  if(q.nextBottleneck==='Personal') text+=link('Belegschaft','crew')
  return text+link('Engpässe','constraints')
}

// A stronger drive cannot clear a traffic jam or staff an empty workstation.
function retrofitRemedy(s,cause) {
  if(!cause||!['busy','overload'].includes(cause.kind)||!['feed','pack'].includes(cause.stage)) return ''
  const candidates=cause.line?[cause.target]:cause.stage==='pack'?
    [...mainTables(s),...s.objects.filter(reliefTable)]:activeMachines(s)
  const q=candidates.map(o=>retrofitQuote(s,o)).filter(q=>q?.status==='ready'&&q.gain>0&&q.score>0)
    .sort((a,b)=>b.score-a.score)[0]
  if(!q) return ''
  return '<article class="fix-option">'+button(q.name,'inspectRetrofit:'+q.key)+
    '<div><b>'+q.next+' · '+mark(q.price)+'</b><small>'+retrofitTime(q)+'</small>'+
    '<span>Schätzung · +'+retrofitUnits(q.gain)+' · Stück pro Monat</span></div></article>'
}

// A remote station has a fixed position in its works. Its floor coordinates are never persisted.
function portraitMachine(s,o) {
  if(!o.worksId) return o
  const p=plantAt(s,o.worksId)
  const station=worksPlan(siteFor(p)).stations[o.slot]
  return {...station,...o,x:0,y:0,age:p.builtMonth||0,health:100,status:worksStatus(s,p,station)}
}
