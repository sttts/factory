'use strict'

// A month switch changes the two bars only. The open month never gets a winner's check.
function raceChoice(command,id,active,caption,disabled=false) {
  return '<button data-action="'+command+':'+id+'" aria-pressed="'+(id===active)+'"'+(disabled?' disabled':'')+'>'+caption+'</button>'
}
function raceResult(s,entry) {
  if(!entry) return paragraph('Für diesen Monat fehlen Verkaufszahlen.')
  const {month,qty,rival,units}=entry
  const scale=Math.max(1,qty,units)
  const bar=(name,n)=>row(name,n+' Stück')+'<div class="race-volume" aria-hidden="true"><i style="width:'+100*n/scale+'%"></i></div>'
  return '<div class="race-result"><small>'+(month===s.month?'Zwischenstand':'Abgeschlossen')+' · '+dateAt(month)+'</small>'+
    bar(companyLabel(s.identity),qty)+bar(properName(tr(rival)),units)+'</div>'
}

function marketLeadWidget(s,goal,win={}) {
  const proof=s.achievements?.marketLead
  const id=proof?.product??win.marketProduct??goal.product??goal.subject?.product??marketLeadProduct(s)
  const options=marketLeadProducts(s)
  const pick=!proof&&options.some(n=>n!==id)?panelFold('race-product','Produkt wählen',
    '<div class="race-pick">'+options.map(n=>raceChoice('raceProduct',n,id,products[n].name)).join('')+'</div>'):''
  const origin='<div class="workshop-stock">'+sampleImage(id,false)+'<div><b>'+products[id].name+
    '</b><div>Drei Monate in Folge Platz 1</div></div></div>'
  const end=proof?.month??s.month
  const months=[end-2,end-1,end].filter(m=>m>=0)
  const active=months.includes(win.marketMonth)?win.marketMonth:end
  const result=m=>proof?proof.races.find(r=>r.month===m):marketLeadMonth(s,id,m)
  const tabs=months.map(m=>{
    const race=result(m)
    const closed=race&&m<s.month
    const mark=conditionMark(closed&&race.gap>0,closed&&race.gap<=0)
    const status=!race?'—':m===s.month?'Prognose':race.gap>0?'Platz 1':
      !race.qty?'Noch kein Absatz':race.gap?'Rückstand':'Gleichstand'
    const text='<span>'+dateAt(m)+'</span>'+mark+'<b>'+status+'</b>'
    return raceChoice('raceMonth',m,active,text)
  }).join('')
  const picture='<section class="workshop-picture" data-step="marketLead">'+origin+pick+
    '<div class="race-months">'+tabs+'</div>'+raceResult(s,result(active))+'</section>'

  // Keep the action on today's market even while the player inspects an earlier result.
  const current=result(end)
  const tip=proof?'Dreimal hintereinander vorn. Die Urkunde bleibt dir.':
    !current?'Für diesen Monat fehlen Verkaufszahlen.':current.gap>0?
      'Du liegst vorn. Erst der Monatsabschluss zählt.':
      tr('Bei gleichem Absatz der Konkurrenz brauchst du diesen Monat noch {0}.').replace('{0}',tr((1-current.gap)+' Stück'))
  const facts=panelFold('race-rule','Welche Verkäufe zählen?',
    paragraph('Verkaufe jeden Monat mehr als der stärkste Konkurrent. Nur Verkäufe an Kunden zählen. Bei Gleichstand beginnt die Serie neu.')+
    paragraph('Nur ein klarer Vorsprung zählt. Auswärtige Anbieter gelten zusammen als ein Konkurrent.'))
  const site=allPlants(s).find(p=>p.owned&&siteFor(p).product===id)
  const order=s.skills.includes(id)?button('Angebote vergleichen','reviewOffer:'+id):link('Aufträge','order')
  const market=button('Marktanteile','volumes:'+id)
  const extra=site&&!s.skills.includes(id)?button('Werk ansehen','visit:'+site.id):''
  const voice=proof?'Die Konkurrenz gratuliert. Sie bittet, den nächsten Monat auszulassen.':
    'Der zweite Platz ist auch schön. Den überlassen wir gern der Konkurrenz.'
  return picture+paragraph(tip)+group(order,market,extra)+workshopVoice(s,voice)+facts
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
