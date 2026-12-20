'use strict'

// The general scale and shift supplement affect the amount due, not the agreed base.
const wageFormat=new Intl.NumberFormat('de-DE',{maximumFractionDigits:8})
const wagePercent=n=>wageFormat.format(n)+' %'
function hiringPay(s,w) {
  return row('Grundlohn pro Monat',unitMark(w.wage))+
    row('Monatslohn · '+wagePercent(s.wage)+' × '+wagePercent(shiftPercent(s)),unitMark(monthlyWage(s,w)))
}

// Compare the rounded payslip with the current workshop payroll, before the hire.
function applicationPay(s,w,current) {
  const wage=monthlyWage(s,w)
  const first=w.name.split(' ')[0]
  const label=language==='de'&&/[sxzß]$/i.test(first)?'{0}’ Monatslohn':tr('{0}s Monatslohn')
  const heading='<span class="hire-wage"><strong translate="no">'+label.replace('{0}',()=>properName(first))+
    '</strong><b>'+unitMark(wage)+'</b></span>'
  if(!current) return '<div class="hire-pay">'+heading+'</div>'

  const ratio=wage/current
  const percent=ratio.toLocaleString(languageTags[language],{style:'percent',maximumFractionDigits:ratio<.001?2:1})
  const impact=tr('Erhöht die Lohnkosten um {0}.').replace('{0}','<b>'+percent+'</b>')
  const amounts=unitMark(current)+' → '+unitMark(current+wage)

  // Keep the normal rate implicit. Explain supplements only in the expanded comparison.
  const shift=shiftPercent(s)
  const rates=[]
  if(s.wage!==100) rates.push('Lohnniveau · '+wagePercent(s.wage))
  if(shift!==100) rates.push('Überstunden · +'+(shift-100)+' %')
  const basis=rates.length?'<div>Grundlohn · '+unitMark(w.wage)+' · '+rates.join(' · ')+'</div>':''
  return '<details class="hire-pay" data-fold="hire-pay-'+w.serial+'"><summary class="hover-summary">'+heading+
    '<span translate="no">'+impact+'</span></summary><div class="hire-costs">'+basis+
    '<strong>Lohnkosten pro Monat</strong><div>'+amounts+'</div></div></details>'
}

// Choosing a size only changes the preview. New recruits never use the open letters.
function hiringChoices(s,quote,current) {
  const limit=staffLimit(s),places=limit-s.workers.length
  const selected=quote&&quote.key===recruitmentKey(s,current)?quote.workers.length:0
  const count=s.workers.length+(selected?' → '+(s.workers.length+selected):'')
  const cost=unitMark(current)+(selected?' → '+unitMark(current+quote.monthly):'')
  const head=row('Plätze im Werk',count+' / '+limit)+row('Monatliche Löhne',cost)
  if(!quote&&(!s.plots||places<1)) return head
  const size=n=>button(n===1?'1 Person':n+' Personen','hirePreview:'+n,n===selected)
  const tabs='<div class="hire-choices">'+button('Einzeln','hirePreview:0',!quote)+
    (places>0?size(Math.min(10,places)):'')+(places>10?size(Math.min(50,places)):'')+'</div>'
  if(!quote) return head+tabs
  return head+tabs+(selected?groupPreview(s,quote,current):paragraph('Vorschlag veraltet. Bitte erneut prüfen.'))
}

function groupPreview(s,quote,current) {
  const {workers,monthly}=quote
  const n=workers.length,left=staffLimit(s)-s.workers.length-n
  const roles=jobs.map(job=>{
    const count=workers.filter(w=>w.job===job).length
    return count?row(job,count):''
  }).join('')
  const after=bankAmount(current+monthly)
  return '<div class="hire-group"><p>Die einzelnen Bewerbungen bleiben offen.</p>'+
    '<div class="hire-roles">'+roles+'</div><div class="pay-slip">'+
    row('Freie Plätze',left||'<span class="loss">Alle Plätze belegt</span>')+
    row('Änderung pro Monat','+'+unitMark(monthly))+
    paydayResult(s,forecastCash(s,after))+'</div>'+
    button((n===1?'1 Person einstellen':'Gruppe einstellen · '+n)+' · +'+unitMark(monthly)+' / Monat','groupHire:'+n)+'</div>'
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

// The pay desk and the group preview share the cash desk's overdraft rules.
function paydayResult(s,{next,movement}) {
  const status=next<0?'Fehlbetrag':movement>0?'Mit Dispo gedeckt':'Gedeckt'
  return row('Zahltag · '+dateAt(s.month+1),status)+
    row('Kasse danach','<span class="'+(next<0?'loss':'gain')+'">'+unitMark(next)+'</span>')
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
  const forecast=forecastCash(s,monthly)
  const mood=nextPayMood({...s,month:s.month+1,money:forecast.next,wage})
  const diff=bankAmount(monthly-current)
  const slip='<div class="pay-slip">'+
    row('Monatliche Löhne · '+wagePercent(wage),unitMark(monthly))+
    row('Änderung pro Monat',(diff>0?'+':'')+unitMark(diff))+
    row('Stimmung erwartet',s.mood+' % → '+mood+' %')+
    paydayResult(s,forecast)+'</div>'
  return heading+slip+(review?
    paragraph('Heute keine Zahlung. Der neue Satz gilt ab dem nächsten Zahltag.')+
    group(button('Übernehmen · '+wagePercent(wage),'wageApply:'+wage),button('Abbrechen','wageCancel')):
    paragraph('Lohnstufe wählen und vorab vergleichen.'))
}
