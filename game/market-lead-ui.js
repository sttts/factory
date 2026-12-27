'use strict'

function raceChoice(command,id,active,caption,disabled=false) {
  return '<button data-action="'+command+':'+id+'" aria-pressed="'+(id===active)+'"'+(disabled?' disabled':'')+'>'+caption+'</button>'
}

const marketQuips={
  "order": [
    "Die Maschinen stehen. Der Vertrieb möchte das gern als Einsparung melden.",
    "Wir könnten mit emissionsfreier Produktion werben. Wir müssten nur weiter nichts produzieren.",
    "Ich hab beim Vertrieb nach dem nächsten Auftrag gefragt. Die Antwort kam prompt. Das war’s dann auch.",
    "Schau im Markt nach einer passenden Kundenanfrage."
  ],
  "material": [
    "Der Schichtplan war da. Hat sich leider nicht stanzen lassen.",
    "Das Lager hatte Platz für alles. Das hat es gründlich genutzt.",
    "Ich habe den Materialbestand nachgezählt. Es war eine kurze Sitzung.",
    "Prüf den Materialvorrat vor dem nächsten Los."
  ],
  "maintenance": [
    "Die Maschine war bei der Wartung. Der einzige Termin, der pünktlich anfing.",
    "Ich habe den Wartungszettel zu den Aufträgen gelegt. Die beiden waren sich beim Termin sofort uneinig.",
    "Das Schmieröl ist jetzt da, wo es hingehört. Der Liefertermin hätte sich dieselbe Behandlung gewünscht.",
    "Wenn es die Lieferfrist erlaubt, leg die Wartung zwischen zwei Lose."
  ],
  "machine": [
    "Die Maschine hat sich krankgemeldet. Eine Vertretung hat sie nicht organisiert.",
    "Ich habe der Maschine gut zugeredet. Sie hat das als Einladung zu einer längeren Pause verstanden.",
    "Die Maschine ist jetzt in der Verwaltung. Sie produziert derzeit Rückfragen.",
    "Prüf den Zustand der Maschine im Eigenschaftenfenster."
  ]
}

const raceStopLabels={order:'Ohne Folgeauftrag',material:'Materialmangel',machine:'Maschinenausfall',maintenance:'Wartung'}

function racePeriod(a,b) {
  return tr(dateAt(a))+(a===b?'':' – '+tr(dateAt(b)))
}
function raceDates(from,to) {
  const start=Math.floor(from),end=Math.max(start,Math.ceil(to-1e-7)-1)
  return lotDate(start)+(end===start?'':' – '+lotDate(end))
}

function raceResult(s,race,books,win) {
  const {own,rival,events}=marketHistory(books,race)
  const scale=Math.max(1,race.qty,race.units)
  const first=books[0].month,span=books.length*MONTH
  const keyPrefix=race.product+'-'+first+'-'
  let selected,detail=''
  function inspect(key,style,text,label,kind='',cls='',caption='') {
    const action=keyPrefix+key
    const active=win.raceDetail===action
    if(active) {
      selected=kind
      if(text) detail='<small class="race-detail">'+text+'</small>'
    }
    return '<button class="'+cls+'" data-action="raceDetail:'+action+'" aria-label="'+label+'" aria-pressed="'+active+
      '" style="'+style+'">'+caption+'</button>'
  }

  // Gaps belong between deliveries on the unit scale, never on the downtime calendar.
  function volume(name,loads,value,other) {
    const prefix=other?'rival':'own'
    const bars=loads.map(({from,to,monthly,qty,total},i)=>{
      const partial=qty<total
      const when=monthly?tr(dateAt(from/MONTH)):raceDates(from,to+1e-6)
      const n=partial?tr('{0} von {1} Stück').replace('{0}',qty).replace('{1}',total):tr(qty+' Stück')
      const label=when+' · '+n
      return inspect(prefix+i,'width:'+100*qty/scale+'%',name+' · '+label,label,'',partial?'partial':'')
    })
    let last=-1
    for(const e of events) {
      if(e.kind!==(other?'rival':'order')) continue
      const at=e.at
      if(last===at) continue
      last=at
      const label=tr(other?'Betriebsunterbrechung':'Ohne Folgeauftrag')+' · '+raceDates(e.from,e.to)
      bars.push(inspect(prefix+'gap'+at,'--boundary:'+100*at/scale+'%',name+' · '+label,label,other?'':'order','gap'))
    }
    return '<div class="race-sales '+prefix+'">'+row(name,value+' Stück')+'<div class="race-volume">'+bars.join('')+'</div></div>'
  }
  const sales=volume(companyLabel(s.identity),own,race.qty,false)+volume(properName(tr(race.rival)),rival,race.units,true)
  const stops=events.filter(e=>e.kind!=='order'&&e.kind!=='rival')
  const totals=new Map()
  const marks=stops.map(({kind,from,to},i)=>{
    totals.set(kind,(totals.get(kind)||0)+to-from)
    const label=tr(raceStopLabels[kind])+' · '+raceDates(from,to)
    const style='--stop:var(--'+kind+');left:'+100*(from-first*MONTH)/span+'%;width:'+100*(to-from)/span+'%'
    return inspect('stop'+i,style,label,label,kind)
  }).join('')
  const keys=[...totals].map(([kind,t])=>{
    const days=Math.round(t)
    const label=tr(raceStopLabels[kind])+' '+(days>1?tr(days+' Tage'):(days?'':'&lt; ')+tr('1 Tag'))
    return inspect(kind,'--stop:var(--'+kind+')','',label,kind,'',label)
  }).join('')
  const months=books.map(({month},i)=>{
    const show=i===books.length-1||i%3===0&&i!==books.length-2
    const parts=monthFormat.formatToParts(Date.UTC(2000,(10+month)%12,1))
    return '<span>'+(show?parts.find(p=>p.type==='month').value:'')+'</span>'
  }).join('')
  const timeline=marks?'<div class="race-stops"><b>'+tr('Produktionsstopps')+' · '+companyLabel(s.identity)+'</b>'+
    '<div class="race-timeline" style="--months:'+books.length+'">'+marks+'</div><div class="race-dates">'+months+
    '</div><div class="race-causes">'+keys+'</div></div>':''
  const reason=selected||events.findLast(e=>e.kind!=='rival')?.kind
  const label=racePeriod(first,books.at(-1).month)
  return {reason,html:'<div class="race-period">'+label+'</div>'+sales+timeline+detail}
}

function marketMaintenanceAdvice(s,plan,id) {
  const wage=tr(plan.candidate?'{0} / Monat':'ab {0} / Monat').replace('{0}',bankMark(plan.wage))
  const action=plan.candidate?button('Bewerbung ansehen','showApplicant:'+plan.candidate.serial):
    plan.posted?row('Stelle ausgeschrieben',dateAt(advertMonth(s,marketMaintenanceJob))):
    button('Stelle ausschreiben','raceMaintenance:'+id)
  const benefit=tr('Bei voller Betreuung bis zu {0} % weniger Wartungsstopps.')
    .replace('{0}',Math.round(100*(1-maintainedWear)))
  return '<span>'+benefit+'</span>'+row(marketMaintenanceJob,wage)+group(action)
}

function marketVoice(s,reason,id,books) {
  const lines=marketQuips[reason]
  if(!lines) return workshopVoice(s,'Der zweite Platz ist auch schön. Den überlassen wir gern der Konkurrenz.')
  const face=reason==='order'?'brow':'worry'
  const quote=lines[(s.month+id)%3]
  const maintenance=reason==='maintenance'&&marketMaintenancePlan(s,id,books)
  const advice=maintenance?marketMaintenanceAdvice(s,maintenance,id):'<span>'+tr(lines[3])+'</span>'
  return '<aside class="goal-voice race-voice">'+hildePortrait(face)+'<div><b>Hilde Band · Vorzimmer</b>'+
    '<p>„'+tr(quote)+'“</p>'+advice+'</div></aside>'
}

function marketLeadId(s,goal,win) {
  return s.achievements?.marketLead?.product??win.marketProduct??goal.product??goal.subject?.product??marketLeadProduct(s)
}

function openMarketMaintenance(s,win,id) {
  const goal=win.proposal?proposalGoal(s,win.proposal):nextGuideGoal(s)
  if(goal.key!=='marketLead'||marketLeadId(s,goal,win)!==id) return
  const plan=marketMaintenancePlan(s,id)
  if(!plan||plan.candidate||plan.posted) return
  openPanel('hire')
  const inbox=$('#win-hire')
  revealGoalControl(inbox,'newAdvert')
  openJobDraft(inbox,marketMaintenanceJob,marketMaintenanceLevel)
}

function marketLeadWidget(s,goal,win={}) {
  const proof=s.achievements?.marketLead
  const id=marketLeadId(s,goal,win)
  const books=marketYear(s)
  const options=marketLeadProducts(s,books)
  const pick=!proof&&options.some(n=>n!==id)?panelFold('race-product','Produkt wählen',
    '<div class="race-pick">'+options.map(n=>raceChoice('raceProduct',n,id,products[n].name)).join('')+'</div>'):''
  const origin='<div class="workshop-stock">'+sampleImage(id,false)+'<div><b>'+products[id].name+
    '</b><div>In 12 Monaten am meisten verkaufen</div></div></div>'
  const race=marketComparison(s,id,books)
  const view=books.length?raceResult(s,race,books,win):{html:paragraph('Für diesen Monat fehlen Verkaufszahlen.')}
  const picture='<section class="workshop-picture" data-step="marketLead">'+origin+pick+view.html+'</section>'
  const facts=panelFold('race-rule','Welche Verkäufe zählen?',
    paragraph('Vergleiche die letzten 12 abgeschlossenen Monate mit dem stärksten Konkurrenten. Schraffiert sind Teillieferungen.')+
    paragraph('Nur die in diesen Monaten ausgelieferten Stücke zählen.')+
    paragraph('Nur ein klarer Vorsprung zählt. Auswärtige Anbieter gelten zusammen als ein Konkurrent.'))
  const site=allPlants(s).find(p=>p.owned&&siteFor(p).product===id)
  const order=s.skills.includes(id)?button('Angebote vergleichen','reviewOffer:'+id):link('Aufträge','order')
  const market=button('Marktanteile','volumes:'+id)
  const extra=site&&!s.skills.includes(id)?button('Werk ansehen','visit:'+site.id):''
  return picture+group(order,market,extra)+marketVoice(s,view.reason,id,books)+facts
}

// One scale for all seven neighbours. The dark marker is always at 51 percent.
function stakeBar(shares,needed=false) {
  const extra=needed?'<i style="width:'+(51-shares)+'%"></i>':''
  return '<div class="vote-bar" aria-hidden="true"><i style="width:'+shares+'%"></i>'+extra+'</div>'
}

function magnateWidget(s,goal,win) {
  const done=careerDone(s,'magnate')
  const proof=s.achievements?.magnate
  const bid=done?null:majorityQuote(s)
  const list=proof?.holdings||majorityHoldings(s).slice(0,magnateGoal).map(titleStake)
  const candidates=done?[]:s.network.plants.filter(p=>holding(p)<51)
    .sort((a,b)=>Number(b.id===bid?.site)-Number(a.id===bid?.site)||holding(b)-holding(a)).map(titleStake)
  const places=[...list,...candidates].slice(0,magnateGoal)
  const badges=Array.from({length:magnateGoal},(_,i)=>{
    const h=places[i]
    const stake=h?h.shares+' %':'—'
    const label=h?properName(tr(h.works)):''
    return '<div class="'+(h?.shares>=51?'won':'pending')+'">'+chapterArt(1)+conditionMark(h?.shares>=51)+
      '<b>'+stake+'</b>'+stakeBar(h?.shares||0)+'<span>'+label+'</span></div>'
  }).join('')
  const panel='<div class="title-stakes">'+badges+'</div>'
  const content=done?'<strong>Sieben Mehrheiten!</strong>':!bid?'<b>Übernahmekandidaten</b>':
    '<div><b>'+properName(tr(bid.works))+'</b>'+stakeBar(bid.shares,true)+row('Mehrheit',bid.shares+' % → 51 %')+
    row('Bis zur Mehrheit','+'+(51-bid.shares)+' %-Punkte')+
    row('Kaufpreis',unitMark(bid.cost))+'</div>'
  const picture='<section class="workshop-picture" data-step="magnate">'+panel+
    '<div class="vote-target">'+chapterArt(4)+content+'</div></section>'
  const tip=done?'Der Titel gehört dir. Du kannst weiterspielen.':!bid?'Prüfe die laufenden Gebote.':
    row(bid.free>=0?'Nach Kauf und Rücklage frei':'Fehlbetrag mit Rücklage',unitMark(Math.abs(bid.free)))
  const actions=done?group(button('Sonderblatt','followGoal:titlePaper'),careerHome(),button('Erinnerungen','followGoal:album')):
    group(bid?button('Beteiligungen','stakeAt:'+bid.site):button('Übernahmekandidaten','groupView:bids'),link('Kassenbuch','account'))
  const voice=done?'Sie besitzen die halbe Stadt. Soll ich den Bürgermeister für morgen einbestellen oder gehört der Ihnen auch schon?':
    'Mit fünfzig Prozent dürfen Sie schon mitreden. Fürs letzte Wort fehlt noch eins.'
  const facts=places.map(h=>row(properName(tr(h.works)),h.shares+' %')).join('')
  const budget=bid?row('Rücklage für drei Monate',unitMark(bid.reserve)):''
  const rule='Halte mindestens 51 % an sieben Nachbarfirmen gleichzeitig. Dein Stammwerk und selbst gebaute Zweigwerke zählen nicht.'
  return picture+(bid?tip:paragraph(tip))+actions+workshopVoice(s,voice)+
    panelFold('title-rule','Welche Werke zählen?',paragraph(rule)+facts+budget)
}
