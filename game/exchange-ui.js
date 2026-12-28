'use strict'

let volumeProduct=0
function shareText(value) {
  return value==null?'—':(Math.round(value*10)/10).toLocaleString('de-DE')+' %'
}
function marketPanelLink(s,id) {
  return button('Marktanteile · '+products[id].name+' · '+shareText(marketShare(s,id,marketWindow(s)).percent),'volumes:'+id)
}

function volumesPanel(s) {
  const books=marketWindow(s).reverse()
  const id=volumeProduct,report=marketShare(s,id,books)
  const rows=[['Stammwerk',report.main],['Zweigwerke',report.branches],['Andere Werke am Ort',report.local],['Auswärtige Anbieter',report.outside]]
  const bars=rows.map(([,n],i)=>'<i class="slice-'+i+'" style="width:'+100*n/(report.total||1)+'%"></i>').join('')
  const detail=rows.map(([name,n],i)=>row('<i class="key slice-'+i+'"></i>'+name,n+' Stück')).join('')
  const items=products.map((p,i)=>({i,share:marketShare(s,i,books)}))
    .filter(x=>x.i===id||marketListed(s,x.i,x.share))
    .sort((a,b)=>b.share.own-a.share.own)
  return '<div class="report-heading"><b>'+products[id].name+'</b><strong>'+shareText(report.percent)+'</strong></div>'+
    row('Eigener Absatz',report.own+' / '+report.total+' Stück')+'<div class="market-split">'+bars+'</div>'+detail+
    raceRows(marketRace(s,id,report,books))+
    paragraph('Nur ein klarer Vorsprung zählt. Auswärtige Anbieter gelten zusammen als ein Konkurrent.')+
    paragraph('Absatz nach Stückzahl. Auswärtige Verkäufe sind geschätzt. Interne Transporte zählen nicht.')+
    streetResult(s,id)+
    group(button('Marktübersicht','boardOpen:'+id),button('Produktkatalog','catalog:'+id),link('Werkskarte','region'))+
    '<div class="volume-list">'+items.map(({i,share})=>button(products[i].name+'<b>'+shareText(share.percent)+'</b>','volumes:'+i,id===i)).join('')+'</div>'
}

const residences=['Chefhütte','Einfamilienhaus','Landhaus','Villa','Herrenhaus','Schloss mit Park']
function magnateProgress(s) {
  const count=magnateCount(s)
  const achieved=count>=magnateGoal
  return '<div class="magnate">'+row((achieved?'':'Ziel im Spiel · ')+careerTitles.magnate,count+' / '+magnateGoal)+
    meter(100*count/magnateGoal)+'<small>'+(achieved?'Der Titel gehört dir. Du kannst weiterspielen.':'Für den Titel zählen sieben Werke mit je mindestens 51 % Anteil.')+'</small></div>'
}
function estatePanel(s) {
  const stage=estateStage(s)
  return '<div class="report-heading"><b>'+residences[stage]+'</b><strong>'+(stage+1)+' / 6</strong></div>'+
    row('Firmenvermögen',mark(wealth(s)))+residences.map((label,i)=>row((i===stage?'✓ ':'')+label,i?mark(estateThresholds[i-1]):'—')).join('')+
    magnateProgress(s)+group(link('Werkskarte','region'),link('Direktion','office'),button('Anwesen zeigen','focusEstate'))
}
