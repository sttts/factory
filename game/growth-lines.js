'use strict'

// The same quote powers the illustrated blueprint, the detailed tools and the editable building plan.
function lineGrowthAdvice(s,goal,card) {
  if(goal.key==='paidDuo'&&!goal.rebuild) return pairGrowthAdvice(s,goal,card)
  const {current,line,id,phase}=goal
  const crew=line?.crew??(current.crew.length?current.crew:nextLineCrew(s,current))
  const staff=lineHeadcount({crew})
  const {tip,actions}=parallelAdvice(s,goal)
  const type=line?.type||lineMachine(s,current.id).type
  const lane=(name,status,product,machine,bench,plan)=>'<div><div><b>'+name+'</b>'+
    '<small>'+products[product].name+'</small><small>'+status+'</small></div>'+
    '<div aria-hidden="true" class="'+(plan?'line-blueprint':'')+'"><canvas data-draw="'+machine+'"></canvas><i>›</i>'+
    '<canvas data-draw="'+bench+'"></canvas><i>›</i>'+sampleImage(product,false)+'</div></div>'

  // Leave the product out of the blueprint until the player has chosen one in the construction window.
  const second=current?lane('Linie '+current.id,phase==='build'?'Im Bau':current.state,id,type,'bench',phase==='build'):
    '<div><div><b>Zweite Linie</b><small>In Planung</small></div><div class="line-blueprint unbuilt">'+
    '<span><canvas data-draw="'+type+'"></canvas>Maschine</span><i>+</i><span><canvas data-draw="bench"></canvas>Packtisch</span></div></div>'
  const main=lane('Hauptlinie',s.job?'Fertigung':'Kein Auftrag',s.product,'main','table',false)
  const picture='<section class="workshop-picture" data-step="'+goal.key+'"><div class="growth-lanes">'+
    main+second+'</div>'+lineRequirements(s,staff,phase)+'</section>'
  const budget=line&&!line.issue?growthBudget(s,line)+fundingRows(s,goal):''
  const more=panelFold('funding-parallel','Was braucht die zweite Linie?',expansionPicture(s,goal,crew)+budget)

  const remark=staff<lineJobs.length?'Für den zweiten Tisch habe ich zwei Hände übrig. Die brauchen wir allerdings noch am ersten.':
    'Gestern sollte ich an zwei Tischen gleichzeitig packen. Heute kriegt der zweite Tisch sogar Personal.'
  return card('machines',goal.title,tip,actions,picture,more,'growth',workshopVoice(s,remark,mainTables(s)[0]))
}

// A quarter in the red changes the advice, not the proof that a packer has started production.
function lineRequirements(s,staff,phase) {
  const wins=mainWins(s)
  const quarter=operatingQuarter(s)
  const check=(mark,text,value='')=>'<div>'+mark+'<span>'+text+'</span><b>'+value+'</b></div>'
  const trade=wins<2?check(conditionMark(false,false,wins/2),'Bezahlte Aufträge mit Gewinn',wins+' / 2'):
    quarter>0?check(conditionMark(true),'Zwei Aufträge und Quartal im Plus'):
    check(conditionMark(false,quarter!=null),'Operativer Cashflow · 3 Monate',quarter==null?'—':profitLabel(quarter))
  return '<div class="growth-evidence">'+trade+
    check(conditionMark(staff===lineJobs.length,false,staff/lineJobs.length),'Personal verfügbar',staff+' / '+lineJobs.length)+
    check(conditionMark(phase==='ship'),'Erstes Stück verpackt')+'</div>'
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
    paragraph('Gelb schraffiert ist die gemeinsame Fertigungszeit.')+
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
        next=finishBudget(s,id)?'Plane die Fertigung für '+products[id].name+'. Nimm dann einen passenden Auftrag an.':
          'Nimm einen Auftrag über '+products[id].name+' an. Wähle die Linie im Auftragsbuch.'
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
      status=tr('Zahlung erhalten')+' · <b class="'+(r.margin>0?'gain':'loss')+'">'+result+' · '+bankMark(r.margin/100)+'</b>'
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
  return show(picture,next.tip,[next.action,link('Zahlungskalender','cash')],
    'Zwei Sorten gleichzeitig. Ich habe zur Sicherheit zwei Rechnungsblöcke bestellt.')
}
