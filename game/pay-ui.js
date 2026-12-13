'use strict'

// The general scale and shift supplement affect the amount due, not the agreed base.
const wageFormat=new Intl.NumberFormat('de-DE',{maximumFractionDigits:8})
const wagePercent=n=>wageFormat.format(n)+' %'
function hiringPay(s,w) {
  return row('Grundlohn pro Monat',unitMark(w.wage))+
    row('Monatslohn · '+wagePercent(s.wage)+' × '+wagePercent(shiftPercent(s)),unitMark(monthlyWage(s,w)))
}

function groupHireButton(s,n) {
  const {workers,monthly}=recruitmentGroup(s,n)
  return button('Gruppe einstellen · '+workers.length+' · +'+unitMark(monthly)+' / Monat','groupHire:'+n+':'+monthly)
}

// The treasury pays directors and management separately. Neither salary follows the workshop scale.
function salaryRows(s,sign=1) {
  const rows=[['Löhne',payroll(s)],['Geschäftsführung',managementSalary(s)],
    ['Werksleitung',directorPayroll(s)],['Patentanwälte',patentPayroll(s)]].filter(([,amount],i)=>!i||amount)
  if(sign>0&&rows.length>1) rows.push(['Personal gesamt',rows.reduce((sum,[,amount])=>sum+amount,0)])
  return rows.map(([label,amount])=>row(label,unitMark(sign*amount))).join('')
}

function wageFloor(pact) {
  if(!pact?.wage) return 'Nicht verfügbar'
  return 'Tarifminimum '+wagePercent(pact.wage)+' bis einschließlich '+dateAt(pact.until-1)
}

function payPanel(s,win={}) {
  const pact=activePact(s)
  const review=win.payReview&&payReview(s,win.payReview.wage)
  const stale=win.payReview&&review?.key!==win.payReview.key
  const wage=review?.wage??s.wage
  const labels=['Sparsam','Marktüblich','Großzügig','Spitzenlohn']
  const buttons=payLevels.map((n,i)=>{
    const active=n===s.wage,locked=n<pact?.wage
    return '<button data-action="wage:'+n+'" aria-pressed="'+(wage===n)+'"'+(active||locked?' disabled':'')+'>'+
      '<span>'+(active?'✓ ':'')+labels[i]+'</span><b>'+wagePercent(n)+'</b></button>'
  })
  const current=review?.current??payroll(s),monthly=review?.monthly??current
  const heading=row('Lohnniveau · '+wagePercent(s.wage),unitMark(current)+' / Monat')+
    row('Schichtlänge · '+s.hours+' h','Überstunden · +'+(shiftPercent(s)-100)+' %')+
    '<div class="pay-levels">'+buttons.join('')+'</div>'+
    (pact?.wage?paragraph(wageFloor(pact)):'')
  if(stale) return heading+paragraph('Vorschlag veraltet. Bitte erneut prüfen.')+button('Abbrechen','wageCancel')

  // Use the same calendar as the cash desk, including other bills and the overdraft.
  const {next,movement}=forecastCash(s,monthly)
  const mood=nextPayMood({...s,month:s.month+1,money:next,wage})
  const diff=bankAmount(monthly-current)
  const status=next<0?'Fehlbetrag':movement>0?'Mit Dispo gedeckt':'Gedeckt'
  const slip='<div class="pay-slip">'+
    row('Monatliche Löhne · '+wagePercent(wage),unitMark(monthly))+
    row('Änderung pro Monat',(diff>0?'+':'')+unitMark(diff))+
    row('Stimmung erwartet',s.mood+' % → '+mood+' %')+
    row('Zahltag · '+dateAt(s.month+1),status)+
    row('Kasse danach','<span class="'+(next<0?'loss':'gain')+'">'+unitMark(next)+'</span>')+'</div>'
  return heading+slip+(review?
    paragraph('Heute keine Zahlung. Der neue Satz gilt ab dem nächsten Zahltag.')+
    group(button('Übernehmen · '+wagePercent(wage),'wageApply:'+wage),button('Abbrechen','wageCancel')):
    paragraph('Lohnstufe wählen und vorab vergleichen.'))
}
