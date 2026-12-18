'use strict'

// The same quote powers the illustrated blueprint, the detailed tools and the editable building plan.
function lineGrowthAdvice(s,goal,card) {
  if(goal.key==='paidDuo'&&!goal.rebuild) return pairGrowthAdvice(s,goal,card)
  return parallelAdvice(s,goal,(icon,title,tip,actions,details='')=>{
    const current=s.lines.find(l=>!l.done)
    const {line}=goal.funding||{}
    if(!current&&!line) return card(icon,title,tip,actions)
    const type=line?.type||lineMachine(s,current.id).type
    const building=current?.buildUntil>s.time
    const label=current?'Linie '+current.id:'Zweite Linie'
    const state=current?(building?'Im Bau':current.state):'In Planung'
    const lane=(name,status,product,machine,bench,plan)=>'<div><div><b>'+name+'</b>'+
      '<small>'+products[product].name+'</small><small>'+status+'</small></div>'+
      '<div aria-hidden="true" class="'+(plan?'line-blueprint':'')+'"><canvas data-draw="'+machine+'"></canvas><i>›</i>'+
      '<canvas data-draw="'+bench+'"></canvas><i>›</i>'+sampleImage(product,false)+'</div></div>'
    const picture='<section class="workshop-picture" data-step="'+goal.key+'"><div class="growth-lanes">'+
      lane('Hauptlinie',s.job?'Fertigung':'Kein Auftrag',s.product,'main','table',false)+
      lane(label,state,goal.id,type,'bench',!current||building)+'</div>'+
      (line?growthBudget(s,line):details)+'</section>'
    const more=panelFold('funding-parallel','Was braucht die zweite Linie?',
      expansionPicture(s,goal,current)+(line?fundingRows(s,goal):''))

    const staff=goal.need==='staff'||current&&missingLineJob(current)
    const remark=staff?'Für den zweiten Tisch habe ich zwei Hände übrig. Die brauchen wir allerdings noch am ersten.':
      'Gestern sollte ich an zwei Tischen gleichzeitig packen. Heute kriegt der zweite Tisch sogar Personal.'
    return card(icon,title,tip,actions,picture,more,'growth',workshopVoice(s,remark,mainTables(s)[0]))
  })
}

// Land, the first lot and ongoing commitments all have to fit in the till. Show each cent only once.
function growthBudget(s,{required,cost,land,minimum}) {
  const build=cost+land
  const scale=Math.max(required,s.money)
  const width=n=>100*Math.max(0,n)/scale+'%'
  const costEnd=width(build),reserveEnd=width(required)
  const result=minimum<0?'<b class="loss">Es fehlen '+bankMark(-minimum)+'</b>':'<strong>✓ Finanzierung gesichert</strong>'
  return '<div class="growth-budget">'+row('Kasse',bankMark(s.money))+
    '<div class="funds-track" aria-hidden="true" style="--build:'+costEnd+';--held:'+reserveEnd+'">'+
    '<i style="width:'+width(s.money)+'"></i></div>'+
    '<div class="budget-key"><span>'+(land?'Bau & Bauland':'Baukosten')+' <b>'+bankMark(build)+'</b></span>'+
    '<span>Betrieb & Rücklage <b>'+bankMark(bankAmount(required-build))+'</b></span></div>'+
    '<div>'+result+(minimum>0?'<span>Frei · '+bankMark(minimum)+'</span>':'')+'</div></div>'
}

// Resolve both stable lot IDs through packing, pickup and settlement, even if the first receipt has left the book.
function growthPair(s) {
  const paid=paidPair(s,true)
  if(paid) return {rows:paid,phase:'paid'}
  const pair=pendingLotPair(s)
  const ids=pair?.ids||s.settlements.missed
  if(!ids) return
  const entries=orderEntries(s)
  const lots=[pair?.first,...s.settlements.rows,...s.accounts,...entries.map(e=>e.order)]
  const rows=ids.map(id=>lots.find(o=>o?.lotId===id))
  if(rows.some(r=>r?.product==null)) return
  if(!pair) {
    // Drop an old miss once either product changes or a new lot supersedes it.
    if(!rows.some(r=>r.margin<=0)||!rows.every(r=>r.margin!=null&&activeReceipt(s,r)&&
      s.settlements.rows.find(p=>p.line===r.line)===r)) return
    return {rows,phase:'missed'}
  }
  const entry=entries.find(e=>ids.includes(e.order.lotId))
  return {rows,phase:entry?'working':'due',entry}
}

// A bar ends at the last witnessed pack, never at the dispatch or settlement date.
function growthTimeline(rows) {
  const runs=rows.map(packingRun)
  if(!runs.every(Boolean)) return []
  const start=Math.min(...runs.map(r=>r[0])),end=Math.max(...runs.map(r=>r[1]))
  const from=Math.max(...runs.map(r=>r[0])),to=Math.min(...runs.map(r=>r[1]))
  if(to<from||end===start) return []
  const span=(a,b)=>'left:'+100*(a-start)/(end-start)+'%;width:'+100*(b-a)/(end-start)+'%'
  return runs.map(([a,b])=>({start:Math.floor(a),end:Math.floor(b),
    bar:'<div class="growth-time" aria-hidden="true"><i style="'+span(a,b)+'"></i>'+
      '<i style="'+span(from,to)+'"></i></div>'}))
}

function pairGrowthAdvice(s,goal,card) {
  const pair=growthPair(s)
  const production=link('Produktion','production')
  const tracks=pair?growthTimeline(pair.rows):[]
  const evidence=tracks.length?paragraph('Die Balken reichen vom Produktionsbeginn bis zum letzten verpackten Stück.')+
    tracks.map(({start,end},i)=>row(products[pair.rows[i].product].name,
      shipmentStamp(start)+(start===end?'':' – '+shipmentStamp(end)))).join(''):''
  const budget=!pair&&goal.funding?fundingRows(s,goal):''
  const more=panelFold('pair-proof','Wann zählt das Paar?',paragraph(expansionChecks.pair[1])+evidence+budget)
  const show=(picture,tip,actions,remark)=>card('machines',goal.title,tip,actions,
    '<section class="workshop-picture" data-step="paidDuo">'+picture+'</section>',more,'growth',workshopVoice(s,remark))
  const product=(id,name,result,track='')=>'<div class="growth-product">'+(id==null?routineOrders:sampleImage(id,false))+
    '<div><b>'+name+'</b><small>'+result+'</small>'+track+'</div></div>'

  // Extra lines sign their own contracts. The player chooses the other product or follows an existing order.
  if(!pair) {
    const orders=upcomingDuo(s)
    const {side,other,id}=orders
    const state=other?(s.orderQueue.includes(other)?'Warteliste':'Fertigung'):'In Planung'
    const main=product(id,id==null?'Forschung':products[id].name,(other?.id?'Linie '+other.id:'Hauptlinie')+' · '+state)
    const extra=product(side.product,products[side.product].name,'Linie '+side.id+' · '+side.state)
    return duoAdvice(s,goal,(icon,title,tip,actions)=>{
      let next=tip
      if(goal.need==='profit') next='Zu diesen Preisen bleibt kein Gewinn. Vergleiche die Angebote oder warte auf bessere Preise.'
      else if(goal.need==='cash') {
        const step=incomeStep(s)
        next=step.tip
        actions=[step.action,...actions]
      } else if(!other&&id!=null) {
        next=finishBudget(s,id)?'Plane die Fertigung für '+products[id].name+'. Die zweite Linie nimmt selbst Aufträge an.':
          'Wähle für die Hauptlinie einen Auftrag über '+products[id].name+'. Die zweite Linie nimmt selbst Aufträge an.'
      }
      return show(main+extra+'<b class="growth-match">Noch nicht parallel verpackt</b>',next,actions,
        'Ein zweiter Packtisch ist schön. Besonders, wenn man ihn nicht nur zum Ablegen des ersten Auftrags benutzt.')
    },orders)
  }
  const {rows,phase,entry}=pair
  const items=rows.map((r,i)=>{
    const line=r.line||r.id
    const name=line?'Linie '+line:'Hauptlinie'
    let status='Fertigung'
    if(r.paid!=null) {
      const result=r.margin>0?'✓ Gewinn':r.margin<0?'Verlust':'Kein Gewinn'
      status='<b class="'+(r.margin>0?'gain':'loss')+'">'+result+' · '+bankMark(r.margin/100)+'</b>'
    } else if(s.accounts.includes(r)) status='Ausstehend · '+dateAt(r.month)
    else if(s.freight?.includes(r)) status='Wartet auf Abholung'
    return product(r.product,products[r.product].name,name+' · '+status,tracks[i]?.bar)
  }).join('')
  const range=tracks.length?'<div class="growth-dates"><span>'+shipmentStamp(Math.min(...tracks.map(t=>t.start)))+
    '</span><span>'+shipmentStamp(Math.max(...tracks.map(t=>t.end)))+'</span></div>':''
  const picture=items+range+'<b class="growth-match">✓ Gemeinsam gefertigt</b>'
  if(phase==='missed') return show(picture,'Ein Auftrag hat keinen Gewinn gebracht. Vergleiche die nächsten Angebote.',
    [link('Angebote vergleichen','product'),link('Kassenbuch','account')],
    'Der Kunde hat sich über den Preis gefreut. Ich weiß jetzt auch, warum.')
  if(phase==='paid') return show(picture,'Beide Kunden haben bezahlt. Beide Aufträge haben Gewinn gebracht.',
    [link('Kassenbuch','account'),production],'Zwei Gewinne abgeheftet. Der Ordner war für Beschwerden vorgesehen.')
  if(phase==='due') return show(picture,'Beide Aufträge sind ausgeliefert. Jetzt zählt der Zahlungseingang.',
    [link('Zahlungskalender','cash'),production],'Der Kunde hat »sofort« überwiesen. Das ist bei seiner Bank offenbar eine Jahreszeit.')
  const next=orderStep(s,entry)
  return show(picture,next.tip,[next.action,production],
    'Zwei Sorten gleichzeitig. Ich habe zur Sicherheit zwei Rechnungsblöcke bestellt.')
}
