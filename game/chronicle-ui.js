'use strict'

// The issue is immutable. A public letter is printed the month after its outcome, never retroactively.
const publicTales=new Set(['river','paws','filter','launch','fire'])
function diaryLetter(s,n) {
  const e=s.chronicle?.find(e=>publicTales.has(e.id)&&e.end===n.month-1&&e.result==='yes')
  if(!e) return ''
  const [first,reply]=diaryPages.get(e.id)
  return '<h4>Stimmen aus der Stadt</h4>'+paragraph(first)+paragraph(reply)
}

// An outcome can be visible immediately after an action, even while the clock is paused.
function diaryEntry(s,e,compact=false) {
  const {section,route,months}=factoryTales.get(e.id)
  const [first,yes,no]=diaryPages.get(e.id),outcome=taleOutcome(s,e)
  const label=section==='client'?clientLabel(e.name):e.name?properName(e.name):section==='town'?'Stimmen aus der Stadt':'Werkstattbuch'
  const context=[e.firm,modelLabel(e.modelKey),e.product!=null?products[e.product].name:'',e.invoice!=null?dateAt(e.invoice)+' · '+e.qty+' ×':'']
  const note=outcome==='yes'?yes:outcome==='no'?no:'Vorgang beendet. Der Bezug zur ursprünglichen Situation ist entfallen.'
  const date=outcome?e.end??s.month:e.month+months
  const head='<small>'+dateAt(e.month)+' · <b>'+label+'</b></small>'
  const actions=[]
  if(compact) actions.push(link('Chronik','archive'))
  else if(!outcome) {
    if(section==='staff') actions.push(button(properName(e.name),'worker:'+s.workers.findIndex(w=>w.serial===e.serial)))
    if(section==='rival') actions.push(button(e.firm,'site:'+e.site))
    else actions.push(link(titles[route],route))
  }
  return '<div class="diary-entry">'+head+
    (compact?'':'<div><small>'+[companyLabel(e.identity),...context].filter(Boolean).join(' · ')+'</small></div>')+
    paragraph(first)+'<small><b>'+(outcome?'Nachtrag':'Wiedervorlage')+'</b> · '+dateAt(date)+'</small>'+
    (outcome?paragraph(note):'')+(actions.length?group(...actions):'')+'</div>'
}

function diaryAside(s,match) {
  const e=s.chronicle?.find(e=>match(e)&&sameTaleSubject(s,e)&&s.month-(e.end??s.month)<=3)
  return e?diaryEntry(s,e,true):''
}

function diaryArchive(s) {
  if(!s.chronicle?.length) return ''
  const pages=s.chronicle.map((e,i)=>{
    const card=diaryEntry(s,e)
    if(i<2||!taleOutcome(s,e)) return card
    const name=e.firm||e.name||titles[factoryTales.get(e.id).route]
    return '<details data-fold="diary-'+e.id+'"><summary>'+dateAt(e.month)+' · '+name+'</summary>'+card+'</details>'
  })
  return '<h3>Am Rand des Schichtbuchs</h3>'+pages.join('')+'<hr>'
}
