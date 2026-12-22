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

// Show the next payslip at today's rates. A signed counteroffer already includes the cut.
function counterTerms(s,w) {
  const offer=w.negotiated?w:{...w,wage:counterWage(w.wage)}
  const loss=payMoodLoss(s,offer,probationMonths)
  const before=w.negotiated?0:payMoodLoss(s,w,probationMonths)
  const label=w.negotiated?'Vereinbart':'Gegenangebot'
  const when=s.wage<100?'Stimmung ab Eintritt':'Stimmung nach '+probationMonths+' Monaten'
  const impact=loss?when+' <b>'+(before?'−'+before+' → ':'')+'−'+loss+'</b>':'Stimmung unverändert'
  return '<div class="counter-terms"><span>'+label+' <b>'+unitMark(monthlyWage(s,offer))+'</b></span>'+
    '<span'+(loss?' class="loss"':'')+'>'+impact+'</span></div>'
}

// Choosing a size only changes the preview. New recruits never use the open letters.
function hiringChoices(s,quote,current) {
  const limit=staffLimit(s),places=limit-s.workers.length
  const selected=quote&&quote.key===recruitmentKey(s,current)?quote.workers.length:0
  const count=s.workers.length+(selected?' → '+(s.workers.length+selected):'')
  const cost=unitMark(current)+(selected?' → '+unitMark(current+quote.monthly):'')
  const head=row('Plätze im Werk',count+' / '+limit)+row('Monatliche Löhne',cost)
  if(!quote) return head
  const size=n=>button(n===1?'1 Person':n+' Personen','hirePreview:'+n,n===selected)
  const tabs='<div class="hire-choices">'+button('Bewerbungen','hirePreview:0')+
    (places>0?size(Math.min(10,places)):'')+(places>10?size(Math.min(50,places)):'')+'</div>'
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

// Use the same illustrations in the vacancy, the selected profession and the list.
const jobSymbols={
  Fertigung:()=>'<canvas data-sample="press"></canvas>',
  Verpackung:()=>'<canvas data-emblem="order"></canvas>',
  Transport:()=>toolMark('cargo'),
  Instandhaltung:()=>sampleImage(1,false),
  Forschung:()=>'<canvas data-emblem="lab"></canvas>',
  Lager:()=>'<canvas data-sample="store"></canvas>',
  Anlieferung:()=>toolMark('fleet'),
  Versand:()=>deskIcon('hire')
}
function jobIcon(job) {
  return '<span class="job-icon" aria-hidden="true">'+jobSymbols[job]()+'</span>'
}

function paintJobIcons(host) {
  if(host.querySelector('[data-sample]')) drawBuildSamples(host,state)
  for(const canvas of host.querySelectorAll('canvas[data-emblem]')) {
    const source=panelCanvases.get(canvas.dataset.emblem)
    canvas.width=source.width
    canvas.height=source.height
    canvas.getContext('2d').drawImage(source,0,0)
  }
}

function jobDate(month) {
  return '<span class="job-date" aria-label="Bewerbung im '+dateAt(month)+'">'+tenderCalendar+dateAt(month)+'</span>'
}

function vacancyList(s,win) {
  const ads=s.jobAds||[]
  const title='<div class="job-heading"><strong translate="no">'+tr('Ausschreibungen · {0}').replace('{0}',ads.length)+'</strong>'+
    '<button data-action="newAdvert" aria-label="Stelle ausschreiben" aria-expanded="'+!!win.jobDraft+'"'+
    (ads.length===jobs.length||s.workers.length>=staffLimit(s)?' disabled':'')+'>+</button></div>'
  return title+ads.map(job=>{
    const level=advertLevel(s,job)
    return '<div class="job-ad">'+jobIcon(job)+'<div><b>'+job+'</b><span aria-label="Fähigkeit '+level+'/5">'+
      skillStar.repeat(level)+'</span></div>'+jobDate(advertMonth(s,job))+
      '<button data-action="withdrawAdvert:'+job+'" aria-label="Ausschreibung zurückziehen · '+job+'"><span>×</span></button></div>'
  }).join('')
}

function jobForm(s,{job,level,menu}) {
  const picker='<b>Beruf</b><button data-action="jobMenu" aria-expanded="'+menu+'">'+jobIcon(job)+job+'</button>'
  if(menu) return picker+'<div class="job-options">'+jobs.map(trade=>{
    const posted=s.jobAds?.includes(trade)
    return '<button data-action="jobChoice:'+trade+'" aria-pressed="'+(trade===job)+'"'+(posted?' disabled':'')+'>'+
      jobIcon(trade)+trade+(posted?'<small>Stelle ausgeschrieben</small>':'')+'</button>'
  }).join('')+'</div>'

  const stars=[1,2,3,4,5].map(n=>{
    const label=n===5?'Den fünften Stern gibt’s durch Berufspraxis oder Lehrgänge im Werk.':'Fähigkeit '+n+'/5'
    const status=n===5?'data-locked':'aria-pressed="'+(n===level)+'"'
    return '<button data-action="jobLevel:'+n+'" aria-label="'+label+'" '+status+
      (n>level?' class="job-empty"':'')+'>'+skillStar+'</button>'
  }).join('')
  const wage=unitMark(monthlyWage(s,{wage:startingWage(level)}))
  return picker+'<div class="job-label"><b>Mindesterfahrung</b><strong>'+level+' von 5</strong></div>'+
    '<div class="job-stars">'+stars+'</div><div class="job-terms" aria-live="polite">'+
    '<strong>ab '+wage+' / Monat</strong>'+jobDate(s.month+searchMonths(level))+'</div>'+
    button('Ausschreiben','advertiseJob:'+job)
}

// The draft lives on the window only. A change of focus discards it without touching the company.
function openJobDraft(win,job='Transport',level=3) {
  const trigger=win.querySelector('[data-action=newAdvert]')
  if(!trigger||trigger.disabled) return
  if(state.jobAds?.includes(job)) job=jobs.find(j=>!state.jobAds.includes(j))

  // Keep the pointer outside the form's scrollable area, including in landscape.
  const anchor=document.createElement('div')
  anchor.className='job-anchor'
  const popup=document.createElement('div')
  popup.className='job-popup'
  popup.role='group'
  popup.setAttribute('aria-label',tr('Stelle ausschreiben'))
  win.jobDraft={job,level,anchor,popup,menu:false}
  anchor.append(popup)
  win.append(anchor)
  trigger.setAttribute('aria-expanded','true')
  refreshJobDraft(win)
  popup.querySelector('button').focus({preventScroll:true})
}

function closeJobDraft(win,focus=false) {
  if(!win?.jobDraft) return
  win.jobDraft.anchor.remove()
  delete win.jobDraft
  const trigger=win.querySelector('[data-action=newAdvert]')
  trigger?.setAttribute('aria-expanded','false')
  if(focus) trigger?.focus({preventScroll:true})
}

function editJobDraft(win,command,arg) {
  const draft=win.jobDraft
  if(!draft) return
  if(command==='jobMenu') draft.menu=!draft.menu
  if(command==='jobChoice') {
    draft.job=arg
    draft.menu=false
  }
  if(command==='jobLevel') {
    if(+arg===5) {
      const button=draft.popup.querySelector('[data-locked]')
      button.focus({preventScroll:true})
      queueButtonHelp({target:button},'focus',0)
      return
    }
    draft.level=+arg
  }
  refreshJobDraft(win)
  const target=draft.menu?'jobChoice:'+draft.job:command==='jobLevel'?'jobLevel:'+arg:'jobMenu'
  const next=draft.popup.querySelector('[data-action="'+target+'"]')
  next.focus({preventScroll:true})
  if(draft.menu) next.scrollIntoView({block:'nearest'})
}

// Reprice a draft on a payroll change and anchor it on the side with room for the form.
function refreshJobDraft(win) {
  const draft=win.jobDraft
  const {anchor,popup,job,level,menu}=draft
  const trigger=win.querySelector('[data-action=newAdvert]')
  if(!trigger||trigger.disabled||state.jobAds?.includes(job)||win!==panels.lastElementChild) return closeJobDraft(win)
  const key=[language,job,level,menu,state.month,state.wage,state.hours,state.jobAds].join('/')
  if(key!==draft.key) {
    draft.key=key
    updateDialogMarkup(popup,jobForm(state,draft))
    styleDialogActions(popup,'hire')
    translateTree(popup)
    paintJobIcons(popup)
  }
  const rect=trigger.getBoundingClientRect()
  const above=rect.top-18,below=innerHeight-rect.bottom-18

  // Translated job names and wages can wrap onto another line.
  const height=Math.ceil(popup.getBoundingClientRect().height)
  const sideways=Math.max(above,below)<height
  const up=!sideways&&below<height&&above>below
  anchor.classList.toggle('job-up',up)
  anchor.classList.toggle('job-side',sideways)
  anchor.style.right=Math.max(6,Math.min(innerWidth-270,innerWidth-(sideways?rect.left-10:rect.right+5)))+'px'
  anchor.style.top=sideways?'50%':up?'auto':rect.bottom+10+'px'
  anchor.style.bottom=up?innerHeight-rect.top+10+'px':'auto'
  popup.style.setProperty('--job-space',(sideways?innerHeight-16:up?above:below)+'px')
  if(sideways) anchor.style.setProperty('--job-arrow',(rect.top+rect.bottom-innerHeight)/2+'px')
}
