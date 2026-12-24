'use strict'

// Localize the game's customer names and keep any other imported names literal.
function clientLabel(name) {
  return customers.includes(name)||formerSigns.has(name)||regionalFirms.some(site=>site.name===name)||
    signVariants.some(sign=>sign?.[0]===name)?name:properName(name)
}
const agreementLabels={sign:'Liefervertrag annehmen',renew:'Vertrag verlängern',negotiate:'Neu verhandeln'}

// A quote previews all four deadlines alongside existing promises before anything is signed.
function agreementTerms(s,index,c,mode) {
  const terms=row('Laufzeit',dateAt(c.start)+' – '+dateAt(c.end-1))+
    row(button(products[c.product].name,'catalog:'+c.product),c.qty+' × '+unitMark(c.price))+
    row('Lieferrhythmus',c.interval+' Mon.')+row('Zahlungsziel','1 Mon.')+
    row('Reklamation','Verzugsabzug · 20 % · Firmenruf · −7')
  const jobs=standingJobs(s,mode?c:null)
  const plans=scheduleOrders(s,[...s.orderQueue,...jobs])
  const risk=standingRisk(plans)
  const dates=[]
  for(const [o,p] of plans) {
    if(!o.standing||o.name!==c.name||o.release<c.start||o.release>=c.end) continue
    const load=p.issue?p.issue:dateAt(Math.floor(p.load/MONTH))
    dates.push(row(dateAt(o.release)+' → '+dateAt(o.due),(p.issue||p.late?'⚠ ':'')+load))
  }
  const action=mode?button(agreementLabels[mode],'standing:'+index+'-'+mode+'-'+standingTerms(c)):''
  return '<section class="agreement">'+terms+
    (dates.length?row('<b>Produktionsbeginn → Lieferfrist</b>','Verladung')+dates.join(''):'')+
    (risk?standingRemedies(s,risk):'')+action+'</section>'
}
function standingRemedies(s,o) {
  return '<div class="agreement-risk">'+standingWarning(o)+
    group(button('Produktion vorbereiten','prepare:'+o.product),
      !s.network.buyParts&&partLists[o.product].length?button('Zukaufen','buyParts:1'):'',
      s.orderQueue.length?button('Warteliste zeigen','orderList:queued'):'',
      link('Zum Auftragsbuch','order'))+'</div>'
}

function timelyRecord({orders,late}) {
  return orders?(orders-late)+' von '+orders+' pünktlich':'Erstauftrag'
}

function clientsPanel(s) {
  const clients=Object.entries(s.network.clients)
  if(!clients.length) return buyerMail(s)+paragraph('Noch keine Aufträge abgerechnet.')+link('Kundenanfragen','product')
  const cards=clients.map(([name,client],index)=>{
    const c=client.contract
    const missed=[s.runout,s.job,...s.orderQueue].filter(o=>o?.name===name&&o.complaint).length
    const header=clientLabel(name)+(c?' · Liefervertrag':client.orders>=2?' · Stammkunde':'')+
      '<span class="client-track">'+timelyRecord(client)+(client.orders?
        '<i aria-hidden="true" style="--timely:'+reliability(client)+'%"></i>':'')+'</span>'
    const terms=c?agreementTerms(s,index,c):''
    const proposals=(c?['renew','negotiate']:['sign']).map(mode=>{
      const offer=standingQuote(s,name,mode)
      if(!offer) return ''
      return '<b>'+(mode==='sign'?'Liefervertrag':agreementLabels[mode])+'</b>'+agreementTerms(s,index,offer,mode)
    }).join('')
    const record=(client.history||[]).map(h=>
      row(dateAt(h.month)+' · '+h.qty+' × '+products[h.product].name+brandHint(h.modelKey),mark(h.income)+(h.late?' · −'+mark(h.penalty):' · ✓'))).join('')
    return '<details class="client-card" data-fold="client-'+index+'"><summary>'+header+'</summary>'+
      (s.chronicle?diaryAside(s,e=>e.invoice!=null&&e.name===name):'')+
      row('Zuverlässigkeit',reliability(client)+' %')+
      row('Reklamationen',client.late+missed)+
      (client.orders<2?paragraph('Ab der zweiten Lieferung ist ein Liefervertrag möglich.'):'')+
      terms+proposals+(c?.renewal?row('Vertrag unterzeichnet',dateAt(c.renewal.start)+' · '+unitMark(c.renewal.price)):'')+
      (record?'<hr><b>Letzte Geschäfte</b>'+record:'')+'</details>'
  })
  return buyerMail(s)+paragraph('<b>Unsere Liefertreue</b>')+cards.join('')+group(link('Zum Auftragsbuch','order'),link('Ausschreibungen','tender'))
}

function standingWarning(o) {
  return '<b>⚠ Stammkunde gefährdet</b> · '+clientLabel(o.name)+' · '+dateAt(o.due)
}

function standingImpact(s,plan,id) {
  if(!plan.risk&&!Object.values(s.network.clients).some(c=>c.contract)) return ''
  const warning=risk=>risk?standingWarning(risk):'✓ Lieferverträge gesichert'
  const spot=id===undefined?null:orderPlan(s,marketLot(s,id)).risk
  return '<div class="standing-impact">'+row(link('Kundenkartei','clients'),warning(plan.risk))+
    (id===undefined?'':row('Tagespreis',warning(spot)))+'</div>'
}
