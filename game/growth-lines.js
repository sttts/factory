'use strict'

// A sealed parcel stands in for the owner's choice until a second product is actually set.
const plannedParcel='<svg viewBox="0 0 60 50" fill="#82bac8" stroke="#1b5266" stroke-width="2.2" stroke-linejoin="round">'+
  '<path d="M5 15 30 3 55 15 30 27Z" fill="#d8eefa"/><path d="M5 15v20l25 12V27Z"/>'+
  '<path d="M55 15v20L30 47V27Z" fill="#5893a8"/><path d="m16 10 25 12v8l5-3v-8L21 7Z" fill="#fff1bc"/>'+
  '<path d="m10 28 8 4m-8 0 8 4"/></svg>'

function growthLane(s,current,{machine,table,building,running,product},packed) {
  const main='<div class="existing">'+sampleImage(s.product,false)+'<span>Hauptlinie<b>'+products[s.product].name+'</b></span>'+
    '<small>'+(s.job?'In Fertigung':'Kein Auftrag')+'</small></div>'
  const status=building?'Im Bau':!machine?'In Planung':running?'Laufendes Los · '+current.qty+' Stück':!current?'Noch nicht verbunden':''
  const title='<div class="label"><b>'+(current?'Linie '+current.id:'Zweite Linie')+'</b><small>'+status+'</small></div>'

  // Once linked, both stations open their own inspectors, even during construction.
  const node=(art,label,ready,planned,o)=>{
    const inspect=o&&current
    const action=inspect?' data-action="followGoal:'+(o===table?'bench-':'line-')+current.id+'"':''
    const tool=o?' data-tooling="'+o.type+'"':''
    const tag=inspect?'button':'div'
    return '<'+tag+action+tool+' class="node'+(planned?' planned':'')+'">'+conditionMark(ready)+
      '<span class="art" data-plan aria-hidden="true">'+art+'</span><b>'+label+'</b></'+tag+'>'
  }
  const sample=(type,age=s.month)=>'<canvas data-sample="'+type+'" data-age="'+age+'"></canvas>'
  const drives=machine?sample(machine.type,machine.age):
    [...new Set(expansionOptions(s).map(i=>parallelTool(s,i)))].slice(0,2).map(type=>sample(type)).join('')
  const drive=node(drives,machine?buildables[machine.type][0]:'Maschine',!!machine&&!building,!machine||building,machine)
  const price=machine&&!table?'<small>'+mark(buildables.bench[1])+'</small>':''
  const bench=node(sample('bench',table?.age),'Packtisch'+price,!!table&&!building,!table||building,table)
  const output=product==null?node(plannedParcel,'Anderes Produkt',false,true):node(sampleImage(product,false),products[product].name,packed)
  const arrow='<i aria-hidden="true">›</i>'
  return main+title+'<div class="rig line-tools">'+drive+arrow+bench+arrow+output+'</div>'
}

// A signed batch, the following product setting and the first actual pack are separate facts.
function lineRequirements(s,current,{machine,building,vacancy,queued,next},packed,missing) {
  const check=(done,label,value='',failed=false,part=0)=>'<div>'+conditionMark(done,failed,part)+'<span>'+label+'</span>'+
    (value?'<b class="'+(done?'':'problem')+'">'+value+'</b>':'')+'</div>'
  if(!machine) {
    const wins=mainWins(s),quarter=operatingQuarter(s)
    const months=quarter==null?[2,1].find(n=>tradingWindow(s,n,'operating')!=null)||0:0
    const result=quarter==null?'Offen':quarter>0?'Im Plus':quarter<0?'Im Minus':'Betrieb ausgeglichen'
    return check(wins===2,'Aufträge mit Gewinn',wins+' / 2',false,wins/2)+
      check(quarter>0,'Letztes Quartal',result,quarter<=0,months/3)
  }
  const status=vacancy?'Unbesetzt':!current||building?'Einsatz möglich':'Besetzt'
  const staff=check(!vacancy,vacancy||'Personal',status)
  if(queued) return staff+row('Nächstes Los',products[next].name)
  if(missing) return staff+check(false,missing,'Zukauf aus')
  return staff+(current&&!building&&next!==s.product?check(packed,'Erstes Stück verpackt'):'')
}

// Match a vacancy to the same letter and wage as the plan, without hiring or posting anything.
function growthTeam(s,crew) {
  const {candidates,wages}=lineHiring(s,crew)
  const full=s.workers.length>=staffLimit(s)
  const team=lineJobs.map((job,i)=>{
    const worker=s.workers.find(w=>w.serial===crew[i])
    const letter=candidates.get(job)
    const action=worker?'staffFile:'+worker.serial:full?'panel:land':letter?'showApplicant:'+letter.serial:'followGoal:job-'+i
    const text=worker?properName(worker.name):full?'Bauland':letter?'Bewerbung ansehen':s.jobAds?.includes(job)?'Bewerbungen':'Unbesetzt'
    const person=worker||(!full&&letter)
    return '<button data-job="'+i+'" data-action="'+action+'">'+conditionMark(!!worker)+
      '<span>'+job+'<b>'+text+'</b></span><small>'+(person?bankMark(monthlyWage(s,person)):'')+'</small></button>'
  }).join('')
  const extra=wages?row('Lohn bei Einstellung','≈ '+unitMark(wages)+' / Monat'):''
  return '<div class="line-crew">'+team+'</div>'+extra+group(link('Personaleinsatz','staffing'))
}

function growthDetails(s,goal,{machine,table,building,crew}) {
  const {line,need}=goal
  const team=machine?panelFold('team-new-line','Wer arbeitet hier?',growthTeam(s,crew)):''
  if(!need||!line||line.issue||building||machine&&table) return team
  const quarter=operatingQuarter(s)
  const result=row('Operativer Cashflow · 3 Monate',quarter==null?'—':profitLabel(quarter))
  const plan=machine?'':button('Maschine auswählen','followGoal:parallel')
  return panelFold('funding-parallel','Was braucht die zweite Linie?',expansionExample(line)+growthBudget(s,line)+result+
    fundingRows(s,goal)+group(plan,link('Kassenbuch','account'))+(machine?'':growthTeam(s,line.crew)))+team
}

function lineGrowthAdvice(s,goal,card) {
  if(goal.key==='paidDuo'&&!goal.rebuild) return pairGrowthAdvice(s,goal,card)
  const {current}=goal
  const setup=lineSetup(s,current)
  const {machine,product,next}=setup
  const {tip,actions,remark,missing}=parallelAdvice(s,goal,setup)
  const packed=!!current?.duoPack&&current.duoPack.product===product&&product!==s.product
  const picture='<section class="workshop-picture growth-lanes" data-step="'+goal.key+'">'+growthLane(s,current,setup,packed)+
    '<div class="growth-evidence">'+lineRequirements(s,current,setup,packed,missing)+'</div></section>'
  const voice=remark||(!machine?'Die erste Linie verdient uns das Geld für die zweite. Die lassen wir schön weiterlaufen.':
    !current?'Eine Maschine allein macht noch kein Paket.':
    next===s.product?'Zwei Maschinen, zweimal dasselbe? Ich würde die zweite für eine andere Sorte nutzen.':
    'Den ersten Karton mache ich selbst zu. Dann wissen wir, dass alles zusammenpasst.')
  return card('machines',goal.title,tip,actions,picture,growthDetails(s,goal,setup),'growth',workshopVoice(s,voice))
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
