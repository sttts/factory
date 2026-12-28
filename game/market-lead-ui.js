'use strict'

function raceChoice(command,id,active,caption,disabled=false) {
  return '<button data-action="'+command+':'+id+'" aria-pressed="'+(id===active)+'"'+(disabled?' disabled':'')+'>'+caption+'</button>'
}

const marketQuips={
  "chase": [
    "Bei {0} steht schon der Sekt kalt. Wo ist der Lkw mit dem Flaschenöffner?",
    "Bei {0} polieren sie schon den Pokal. Wir könnten ihn noch abholen.",
    "Bei {0} ist der erste Platz fest eingeplant. Zum Glück liefern wir auch Planänderungen."
  ],
  "ahead": [
    "{0} bittet um ein Zielfoto. Ich hab den Lieferschein geschickt.",
    "Bei {0} wird nachgezählt. Soll ich ihnen den zweiten Platz buchstabieren?",
    "Der zweite Platz ist auch schön. Den überlassen wir gern der Konkurrenz."
  ],
  "rival": [
    "Bei {0} stand alles still. Nur die Ausreden liefen in drei Schichten.",
    "Bei {0} hatte die Stechuhr endlich mal Feierabend.",
    "Bei {0} lief nur noch der Kaffee durch.",
    "Die Konkurrenz meldete in diesem Zeitraum keinen Absatz."
  ],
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
  const format=new Intl.DateTimeFormat(languageTags[language],{month:'long',year:'numeric',timeZone:'UTC'})
  const month=n=>format.format(Date.UTC(1950,10+n,1))
  return a===b?month(b):tr('{0} – Ende {1}').replace('{0}',month(a)).replace('{1}',month(b))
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
    const gaps=new Map()
    for(const e of events) if(e.kind===(other?'rival':'order')) gaps.set(e.at,e)

    // Reserve room for the gaps so even a small shipment stays visible.
    const bars=[]
    let sold=0
    function gap() {
      const e=gaps.get(sold)
      if(!e) return
      const label=tr(other?'Betriebsunterbrechung':'Ohne Folgeauftrag')+' · '+raceDates(e.from,e.to)
      bars.push(inspect(prefix+'gap'+sold,'',name+' · '+label,label,e.kind,'gap'))
    }
    for(const [i,{from,to,monthly,qty,total}] of loads.entries()) {
      gap()
      const when=monthly?tr(dateAt(from/MONTH)):raceDates(from,to+1e-6)
      const n=qty<total?tr('{0} von {1} Stück').replace('{0}',qty).replace('{1}',total):tr(qty+' Stück')
      const label=when+' · '+n
      bars.push(inspect(prefix+i,'flex:'+qty,name+' · '+label,label))
      sold+=qty
    }
    gap()
    return '<div class="race-sales '+prefix+'">'+chapterArt(1)+'<div>'+row(name,value+' Stück')+
      '<div class="race-volume"><div style="width:'+100*value/scale+'%;--gaps:'+gaps.size+'">'+
      bars.join('')+'</div></div></div></div>'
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
    const label=tr(raceStopLabels[kind])+' · '+(days>1?tr(days+' Tage'):(days?'':'&lt; ')+tr('1 Tag'))
    const icon=kind==='material'?sampleImage(race.product,true):kind==='maintenance'?routineTools:toolMark('machines')
    return inspect(kind,'--stop:var(--'+kind+')','',label,kind,'','<i>'+icon+'</i>'+label)
  }).join('')
  const live=books.at(-1).month===s.month
  const months=books.map(({month},i)=>{
    const show=i===books.length-1||i%3===0&&i!==books.length-2
    const parts=monthFormat.formatToParts(Date.UTC(2000,(10+month)%12,1))
    return '<span'+(live&&i===books.length-1?' class="current"':'')+'>'+(show?parts.find(p=>p.type==='month').value:'')+'</span>'
  }).join('')
  const today=live?'<i style="left:'+100*Math.min(1,(s.time-first*MONTH)/span)+'%"></i>':''
  const timeline=marks?'<div class="race-stops"><b>'+tr('Produktionsstopps')+' · '+companyLabel(s.identity)+'</b>'+
    '<div class="race-timeline" style="--months:'+books.length+'">'+marks+today+'</div><div class="race-dates">'+months+
    '</div><div class="race-causes">'+keys+'</div></div>':''
  const reason=selected||events.findLast(e=>e.kind!=='rival'&&e.to>=s.time-1e-6)?.kind
  const label=racePeriod(first,books.at(-1).month)
  return {reason,html:'<div class="race-period" translate="no">'+tenderCalendar+label+'</div>'+sales+timeline+detail}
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

// A signed order is useful context for Hilde, but never fills a sales bar.
function raceAdvice(s,{product,gap,units}) {
  if(!units||gap>0) return tr('Die Konkurrenz meldet ihren Absatz zum Monatsabschluss.')
  let left=0
  for(const {order,stage} of orderEntries(s)) {
    if(stage==='queued'||order.internal||order.product!==product) continue
    left+=order.qty-(order.volumeSent??order.firstDrop?.qty??0)
  }
  return left>-gap?tr('Noch {0} Stück offen. Mit der ganzen Lieferung ziehen wir vorbei.').replace('{0}',left):
    tr('Mit {0} weiteren Stück ziehen wir vorbei. Schau in die Kundenanfragen.').replace('{0}',1-gap)
}

function marketVoice(s,reason,race,books) {
  const {product:id,rival,gap}=race
  const lines=marketQuips[reason||(gap>0?'ahead':'chase')]
  const face=reason&&reason!=='order'?'worry':gap>0?'proud':'brow'
  const quote=tr(lines[(s.month+id)%3]).replace('{0}',()=>properName(tr(rival)))
  const maintenance=reason==='maintenance'&&marketMaintenancePlan(s,id,books)
  const advice=maintenance?marketMaintenanceAdvice(s,maintenance,id):
    '<span>'+(reason?tr(lines[3]):raceAdvice(s,race))+'</span>'
  return '<aside class="goal-voice race-voice">'+hildePortrait(face)+'<div><b>Hilde Band · Vorzimmer</b>'+
    '<p>„'+quote+'“</p>'+advice+'</div></aside>'
}

function marketLeadId(s,goal,win) {
  return s.achievements?.marketLead?.product??win.marketProduct??goal.product??goal.subject?.product??marketLeadProduct(s)
}

function openMarketMaintenance(s,win,id) {
  const goal=win.proposal?proposalGoal(s,win.proposal):nextGuideGoal(s)
  if(goal.key!=='marketLead'||marketLeadId(s,goal,win)!==id) return
  const plan=marketMaintenancePlan(s,id,marketWindow(s))
  if(!plan||plan.candidate||plan.posted) return
  openPanel('hire')
  const inbox=$('#win-hire')
  revealGoalControl(inbox,'newAdvert')
  openJobDraft(inbox,marketMaintenanceJob,marketMaintenanceLevel)
}

function marketLeadWidget(s,goal,win={}) {
  const proof=s.achievements?.marketLead
  const id=marketLeadId(s,goal,win)
  const books=marketWindow(s)
  const options=marketLeadProducts(s,books)
  const pick=!proof&&options.some(n=>n!==id)?panelFold('race-product','Produkt wählen',
    '<div class="race-pick">'+options.map(n=>raceChoice('raceProduct',n,id,sampleImage(n,false)+'<span>'+products[n].name+'</span>')).join('')+'</div>'):''
  const origin='<div class="workshop-stock">'+sampleImage(id,false)+'<div><b>'+products[id].name+
    '</b><div>In 12 Monaten am meisten verkaufen</div></div></div>'
  const race=marketComparison(s,id,books)
  const view=books.length?raceResult(s,race,books,win):{html:paragraph('Für diesen Monat fehlen Verkaufszahlen.')}
  const picture='<section class="workshop-picture" data-step="marketLead">'+origin+pick+view.html+'</section>'
  const facts=panelFold('race-rule','Welche Verkäufe zählen?',
    paragraph('Deine Lieferungen zählen sofort. Die Konkurrenz meldet zum Monatsende. Gewertet werden zwölf abgeschlossene Monate.')+
    paragraph('Nur die in diesen Monaten ausgelieferten Stücke zählen.')+
    paragraph('Nur ein klarer Vorsprung zählt. Auswärtige Anbieter gelten zusammen als ein Konkurrent.'))
  const site=allPlants(s).find(p=>p.owned&&siteFor(p).product===id)
  const shop=businessPicture('race-market',()=>ctx.drawImage(panelCanvases.get('market'),-110,-105,220,220))
  const order=s.skills.includes(id)?button(shop+'Angebote vergleichen','reviewOffer:'+id):link('Aufträge','order')
  const market=button(deskIcon('volumes')+'Marktanteile','volumes:'+id)
  const extra=site&&!s.skills.includes(id)?button('Werk ansehen','visit:'+site.id):''
  return picture+group(order,market,extra)+marketVoice(s,view.reason,race,books)+facts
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
