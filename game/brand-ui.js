'use strict'

// Measure each miniature independently. The larger cars occupy wider slots on the same atlas.
function modelArt(card) {
  const [x,y,w,h]=card.crop
  const size=125400/w+'% '+125400/h+'%'
  const pos=x*100/(1254-w)+'% '+y*100/(1254-h)+'%'
  const width=Math.min(100,100*w/h)
  return '<span class="model-art"><i style="width:'+width+'%;aspect-ratio:'+w+'/'+h+
    ';background-size:'+size+';background-position:'+pos+'"></i></span>'
}
function modelStamp(key,detail='') {
  const card=modelCards.get(key)
  if(!card) return ''
  return '<div class="model-stamp" data-model="'+key+'">'+modelArt(card)+
    '<div><small>'+card.maker+'</small><b>'+card.model+'</b>'+detail+'</div></div>'
}
function brandHint(key) {
  return modelCards.has(key)?'<small class="model-hint">'+modelLabel(key)+'</small>':''
}
function modelCatalogue(s,id) {
  const cards=modelFamily.get(id)?.filter(c=>releasedModel(s,c)).reverse()
  if(!cards?.length) return ''
  return '<div class="model-catalogue">'+cards.map(c=>modelStamp(c.id,
    '<small>'+tradeCopy.founder+' · '+c.founder+'</small>'+paragraph('„'+c.ad+'“'))).join('')+'</div>'
}
function brandColumn(issue) {
  if(issue.brandStory) {
    const mirror=issue.brandStory==='mirror'
    const key=mirror?'wolf1':'willi'
    return '<aside class="buyer-letter">'+modelStamp(key)+(mirror?'<b>'+issue.brandBuyer+'</b>':'')+
      paragraph(tradeCopy[issue.brandStory])+link(tradeCopy.mail,'clients')+'</aside>'
  }
  const card=modelCards.get(issue.brandAd)
  if(!card) return ''
  const caption=issue.brandReview?tradeCopy.test:'ANZEIGE'
  return '<aside class="trade-ad"><small>'+caption+'</small>'+modelStamp(card.id,
    '<small>'+products[card.product].name+'</small>')+paragraph('„'+(issue.brandReview?card.review:card.ad)+'“')+
    button('Produktkatalog','catalog:'+card.product)+'</aside>'
}

function requestModel(order) {
  if(order.requestKey==='wolfMirror') return 'wolf1'
  if(order.requestKey==='williWrap') return 'willi'
  return order.modelKey
}
function requestCard(s,order,quote=false,original='') {
  const note=buyerNotes.get(order.requestKey)
  const model=modelStamp(requestModel(order))
  if(!note) return model
  const previous=s.network.clients[order.name]?.history?.[0]
  const warning=quote&&previous?.late&&previous.product===order.product?paragraph(tradeCopy.history):''
  return model+'<section class="buyer-note" data-request="'+note.id+'"><small>'+tradeCopy.aside+'</small>'+
    (original&&note.copy[0].startsWith('@')?original:'<div class="customer-note">„'+note.text+'“</div>')+
    '<small>'+tradeCopy.terms+'</small>'+warning+'</section>'
}
function buyerMail(s) {
  const b=s.brandBook,w=b?.willi
  const missing=w?.complaint===undefined?'':'<section class="buyer-letter">'+modelStamp('willi')+
    (w.found===undefined?paragraph(tradeCopy.missing)+button(tradeCopy.trace,'findFitting'):paragraph(tradeCopy.found))+'</section>'
  const letters=(b?.letters||[]).map(l=>{
    const note=buyerNotes.get(l.requestKey)
    const result=l.status==='met'?note.kind+'Met':l.status+'Reply'
    const price=l.income===undefined?'':row('Rechnungsbetrag',mark(l.income)+(l.penalty?' · −'+mark(l.penalty):''))
    const next=repeatQuote(s,l)
    return '<details class="buyer-letter" data-fold="buyer-'+l.number+'"><summary><b>'+l.name+'</b> · '+
      dateAt(l.month)+' · '+tradeCopy[l.status]+'<small>'+l.qty+' × '+products[l.product].name+
      (requestModel(l)?' · '+modelLabel(requestModel(l)):'')+'</small></summary>'+
      row('Lieferfrist',dateAt(l.due))+row('Stückpreis',unitMark(l.price))+price+
      '<small>'+tradeCopy.aside+'</small>'+paragraph('„'+note.text+'“')+
      '<strong>'+tradeCopy[l.status]+'</strong>'+paragraph('„'+tradeCopy[result]+'“')+
      (next?'<hr>'+row(tradeCopy.more,orderLabel(next))+'<small>'+tradeCopy.terms+'</small>'+
        button(tradeCopy.repeat,'repeatSale:'+l.number,dockMissing(s,l.product)):'')+'</details>'
  })
  if(!missing&&!letters.length) return ''
  if(missing) w.found===undefined?letters.unshift(missing):letters.push(missing)
  return '<section class="buyer-mail"><b>'+tradeCopy.mail+'</b>'+letters.join('')+'</section>'
}
function producerLine(s,p) {
  const site=siteFor(p),key=modelFor(s,site.product)
  const recall=makerRecall(s,p)?paragraph('„'+tradeCopy['sign'+p.id]+'“'):''
  return recall+modelStamp(key)
}
