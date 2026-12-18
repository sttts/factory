'use strict'

// Requote on a new month. An old confirmation cannot execute a different price.
const tradeTickets=new WeakMap()
function exchangeAction(s,arg) {
  const ticket=tradeTickets.get(s)
  tradeTickets.delete(s)
  if(arg==='confirm') {
    if(ticket?.month===s.month) tradeEquity(s,ticket.points,ticket.price)
  } else if(arg!=='cancel') {
    const points=+arg
    const {price,issue}=equityQuote(s,points)
    if(!issue) tradeTickets.set(s,{month:s.month,points,price})
  }
}

function boardTerms(outside) {
  if(!outside) return paragraph('Alle Aktien zurück. Der Aufsichtsrat geht nach Hause.')
  const r=boardRules(outside)
  return row('Kreditrahmen',r.limit+' %')+row('Dividende · Gewinnanteil',shareText(outside*r.distribution/100))+
    row('Verlustquartal','−'+r.penalty)+row('Bestechung aufgeflogen','−20')
}

function exchangeDesk(s,outside,ticket) {
  if(ticket) {
    const {points}=ticket
    const {amount,after,issue}=equityQuote(s,points,ticket.price)
    const action=s.listing?points>0?'Aktienausgabe':'Aktienrückkauf':'Börsengang'
    return '<div class="share-ticket"><b>'+action+' · '+Math.abs(points)+' %</b>'+
      row('Streubesitz',outside+' % → '+after+' %')+row('Firmenkasse',flowAmount(amount,true))+
      boardTerms(after)+group(button(issue||'Bestätigen','equity:confirm',!!issue),button('Abbrechen','equity:cancel'))+'</div>'
  }
  if(s.listing?.traded===s.month) return paragraph('Nächster Handel im Folgemonat')
  const options=(label,points)=>'<strong>'+label+'</strong>'+group(...[...new Set(points)].map(n=>{
    const {amount,issue}=equityQuote(s,n)
    return button(Math.abs(n)+' %<small>'+flowAmount(amount,true)+'</small>','equity:'+n,!!issue)
  }))
  const sell=[1,10,25,51-outside,100-outside].filter(n=>n>0&&n+outside<=100)
  const buy=[-1,-10,-25,-outside].filter(n=>n+outside>=0)
  return '<div class="stock-orders">'+(outside?
    (outside<100?options('Aktienausgabe',sell):'')+options('Aktienrückkauf',buy):
    options('Börsengang',[10,25,51]))+'</div>'
}

function exchangePanel(s) {
  const b=s.listing
  const outside=b?.outside||0
  const ticket=tradeTickets.get(s)?.month===s.month?tradeTickets.get(s):null
  const price=ticket?.price??b?.price??stockPrice(s)
  const warning=b&&b.trust<=boardRules(outside).penalty
  const review=b?s.month+3-(s.month-b.since)%3:null
  return '<div class="share-cert"><b>'+companyLabel(s.identity)+'</b>'+row('Kurs je 1 %',unitMark(price))+
    row('Eigenanteil',100-outside+' %')+row('Streubesitz',outside+' %')+
    '<div class="market-split"><i class="slice-0" style="width:'+(100-outside)+'%"></i><i class="slice-2" style="flex:1"></i></div></div>'+
    (b?'<div class="board-vote'+(warning?' critical':'')+'">'+row('Vertrauen',b.trust+' / 100')+meter(b.trust)+
      (warning?paragraph('Letzte Warnung des Aufsichtsrats'):'')+row('Aufsichtsrat',dateAt(review))+
      row('Quartalsergebnis',unitMark(b.result))+'</div>':
      speech(official('bank',true),'Bankdirektor Zinsfuß','Wir besorgen das Geld. Die Aktionäre bringen ihre Meinung gleich mit.'))+
    exchangeDesk(s,outside,ticket)+'<small>Ein Handel im Monat. 2 % Gebühr enthalten.</small>'+
    paragraph('Gewinn bringt 15 Punkte. Bei null Vertrauen endet das Spiel.')+
    (b?boardTerms(outside)+row('Aktionärsdividende',unitMark(b.dividend)):'')+
    group(link('Bank','bank'),link('Statistik','stats'),link('Werke','region'))
}

// Compare printed figures only. A missing issue or a change of subject has no direction.
function trendArrow(change) {
  return change>0?'↑':change<0?'↓':'→'
}
function paperTrend(value,previous,format) {
  if(!Number.isFinite(previous)||!Number.isFinite(value)) return ''
  const change=value-previous
  const color=change>0?'up':change<0?'down':'flat'
  const label=change>0?'Gestiegen':change<0?'Gesunken':'Unverändert'
  const hint=label+' · Vormonat'+(format?' · '+format(previous):'')
  return '<span class="paper-trend '+color+'" role="img" aria-label="'+hint+'" title="'+hint+'">'+trendArrow(change)+'</span>'
}
function printedChange(change) {
  if(change==null) return '—'
  return '<span>'+shareText(Math.abs(change))+paperTrend(change,0)+'</span>'
}

function financialColumn(s,n,previous) {
  const f=n.finance
  if(!f) return ''
  const listing=f.quotes[0],last=previous?.quotes[0]
  const current=listing?button('<span>'+companyLabel(n.identity)+'<small>Kurs je 1 %</small></span><b>'+unitMark(listing)+'</b>'+
    printedChange(last?(listing-last)*100/last:null),'panel:exchange'):''
  const local=quotationList(f,previous,s).map(({i,value,change,relation})=>
    button('<span>'+siteAt(s,i).name+(relation?'<small>'+relation+'</small>':'')+'</span><b>'+mark(value)+'</b>'+
      printedChange(change),'visit:'+i)).join('')
  return '<section class="quotations"><h4>Börsenblatt</h4><small>Firmenwerte · Vormonat</small>'+current+local+
    (f.warning?paragraph('Letzte Warnung des Aufsichtsrats'):'')+group(link('Börse','exchange'),link('Werke','region'))+'</section>'
}

// Older issues store short notices as German text. Only compare matching reports with the same units.
function noticeTrends(text,previous=[]) {
  const amount=/\d+(?:\.\d{3})*(?:,\d+)?(\s+M\b| %|(?= (?:Stück|Monate|neue Bewerbungen|Einheiten|Plätze)\b))/g
  const key=line=>line.replace(amount,'#$1')
  const template=key(text)
  if(template===text) return text
  const last=previous.find(line=>line&&key(line)===template)
  const numbers=last?.match(amount)
  if(!numbers) return text
  const value=figure=>parseFloat(figure.replaceAll('.','').replace(',','.'))
  let i=0
  return text.replace(amount,figure=>figure+trendArrow(value(figure)-value(numbers[i++])))
}

// Keep translated prose intact, including the original wording of older editions.
function paperTicker(n,order) {
  const f=n.finance
  let quote=n.ticker
  if(order) {
    quote=quote.replace(' kostet '+unitMark(f.material),'$&'+trendArrow(f.material-order.material))
    quote=quote.replace(' sucht '+f.qty+' Stück für '+unitMark(f.price),
      ' sucht '+f.qty+trendArrow(f.qty-order.qty)+' Stück für '+unitMark(f.price)+trendArrow(f.price-order.price))
  }

  // The November paper warns before the season ends, even when the owner is producing another article.
  const outlook=n.month>0&&n.month%12===0?'<section class="season-outlook"><h4>Letzte Runde für die Festtagsdose</h4>'+
    paragraph('Im Januar fällt der Weihnachtsaufschlag für neue Dosenaufträge weg. Der Handel rät, die Preise noch vor dem Fest zu sichern. Die Erbsen haben schon zugesagt.')+'</section>':''
  return paragraph(quote)+outlook
}
function creditColumn(n,previous,order) {
  const f=n.finance
  if(!f) return paragraph(n.forecast)
  const goods=products[f.product]
  const rate=f.loan<=4?'Günstige Kredite':f.loan>=7?'Teure Kredite':'Neuer Jahreszins'
  const outlook=f.crisis?'Wirtschaftskrise. Kunden zahlen einen Monat später.':
    f.margin<0?'Bei diesem Auftrag legen wir pro Stück drauf.':
    f.loan<=4?'Wer erweitern will, bekommt gerade günstige Zinsen.':n.forecast
  const figure=(key,format)=>format(f[key])+paperTrend(f[key],order?.[key],format)
  return paragraph(outlook)+row(rate,shareText(f.loan)+paperTrend(f.loan,previous?.loan,shareText))+
    '<div class="paper-order"><b>'+goods.name+' · '+figure('qty',v=>v+' Stück')+'</b>'+
    row('Verkaufspreis',figure('price',unitMark))+row(goods.material,figure('material',unitMark))+
    row('Marge',figure('margin',v=>flowAmount(v,true)))+
    group(button('Produktkatalog','catalog:'+f.product),button('Marktanteile','volumes:'+f.product))+'</div>'
}
