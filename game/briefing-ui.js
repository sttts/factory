'use strict'

function briefingBusy(s,allowPan=false) {
  // Hints do not block urgent news. A real decision or an active edit still owns the screen.
  return toolView||building||floorPlan||drag&&!allowPan||registry.open||games.open||
    pendingInspection(s)||$('#win-paper.delivered')
}
function pendingBriefing(s) {
  const v=s.briefings?.current
  if(v?.guided&&v.phase==='knock') return
  if(v&&!s.lost&&['knock','talk','advice'].includes(v.phase)&&briefingWorker(s,v)&&(v===waitingFor||!briefingBusy(s))) return v
}

// Admission is a short UI animation during the paused conversation. The saved
// phase still fully determines where to resume after a reload.
const admissions=new WeakMap()
function animateAdmission(s,elapsed) {
  const v=s.briefings?.current
  if(!admissions.has(v)) return
  const progress=admissions.get(v)+elapsed/.8
  if(progress>=1) {
    admissions.delete(v)
    if(v===waitingFor) syncBriefingSite(s,v)
  } else admissions.set(v,progress)
  sceneDirty=true
}

function briefingPose(s) {
  const v=s.briefings?.current
  if(!v||v.remote||v.phase==='walk') return
  const worker=briefingWorker(s,v)
  if(!worker) return
  const returning=v.phase==='return',elapsed=s.time-v.start
  const {x,y}=s.fittings[0],{guest,level}=officePlan
  const stand=[x+guest[0],y+guest[1],level]
  const stairs=officeStairs(s).slice(2)
  let path=stairs,progress
  if(returning) {
    if(!v.receptionOnly) path=[stand,...stairs]
    progress=elapsed/stairDays
  } else if(v.phase==='climb') {
    progress=Math.max(0,1-elapsed/(stairDays-receptionWait))
  } else {
    path=[stand,stairs[0]]
    progress=v.phase==='knock'?1:1-(admissions.get(v)??1)
  }
  const pos=visitSample(visitPath(path),progress)
  const walking=returning||progress>0&&(v.phase==='climb'||progress<1)
  const sign=returning?1:-1
  const face=walking?Math.sign(sign*(pos.vx-pos.vy))||1:-1
  const back=walking&&sign*(pos.vx+pos.vy)<0
  return {...pos,worker,face,back,walking,waiting:!walking&&pos.y-y<officePlan.partition}
}

const briefingHelp={
  raise:'100 % entsprechen dem üblichen Monatslohn bei gleicher Qualifikation und Schichtlänge.',
  grantRaise:'Nur diesen Grundlohn erhöhen. Die erste Zahlung erfolgt am nächsten Zahltag.',
  cancelRaise:'Zurück zu den Beträgen. Der Lohn bleibt unverändert.',
  resolved:'Ohne Lohnänderung zurück an die Arbeit.',
  decline:'Die Forderung ablehnen. Das kostet Vertrauen.',
  admit:'Den Bericht anhören. Das Spiel bleibt pausiert.',later:'Bei anhaltendem Problem noch einmal anklopfen lassen.',
  dismiss:'Fortschicken. Das kostet Vertrauen.',show:'Den Engpass in der Halle zeigen.',back:'Zurück zum Gespräch.',
  advice:'Lösung anhören und über eine Prämie entscheiden.',thanks:'Loben stärkt das Vertrauen und kostet nichts.',
  five:'Sofort auszahlen. Das stärkt Vertrauen und Stimmung.',twenty:'Sofort auszahlen. Das stärkt Vertrauen und Stimmung.',
  door:'Öffnet einen änderbaren Bauplan. Erst der Auftrag kostet Geld.',service:'Wartung zum angezeigten Preis beauftragen.',
  open:'Öffnet das passende Fenster. Der Vorschlag bleibt sichtbar.',bank:'Öffnet das passende Fenster. Der Vorschlag bleibt sichtbar.'
}

// Orders for missing components go through wholesale. Raw deliveries keep the booked supplier.
function briefingSupplier(s,r,kind) {
  if((r.part&&kind==='credit')||r.reason==='Zulieferer wartet auf Geld') return 'Großhandel'
  if(r.key!=='stock:'+r.product) return ''
  const incoming=r.incoming
  if(incoming?.trip) return siteAt(s,incoming.trip.from).name
  const p=incoming?.source==='Güterzug'?s.rail?.train:incoming?.purchase??blankTruck(s,r.product)
  if(p?.product===r.product) return vendors[p.vendor]??siteAt(s,p.source)?.name??'Nachbarwerk'
  return vendors[s.vendor]
}

function makeLine(s,t,step) {
  const part=recipeInputName(t.product,t.type),product=products[t.product].name
  return briefingLines.make[step].replace('{0}',part).replace('{1}',product).replace('{2}',unitMark(purchasePrice(s,t.product,t.type)))
}

function briefingFacts(s,topic) {
  const {bill,report,press,type,kind,supplier}=topic
  let facts=''
  if(report) {
    const {primary:r}=report
    const station=r.part?departments[r.part][0]:r.target?.name||stages[r.stage].name
    const source=r.key==='stock:'+r.product?products[r.product].material:station
    facts+=row(source,r.kind==='busy'?'Engpass':r.reason)
    if(supplier) facts+=row('Lieferant',supplier)
    if(r.part) {
      // Read upstream stock and missing output together. A full input bin is not a shortage.
      for(const t of [departments[r.part][5],r.part]) if(t) {
        facts+=row(recipeInputName(r.product,t),freeParts(s,t)+' / '+bufferLimit(s,'part-'+t))
      }
    }
    if(r.incoming) facts+=row(r.incoming.source==='Lieferant'?'Liefertermin':r.incoming.source,dealClock(r.incoming.left))
    const impact=!r.part&&constraintImpact(s,report)
    if(impact?.gap) facts+=row('Entgangene Stückzahl','≈ '+impact.gap+' × '+products[r.product].name)
  }
  if(bill) {
    facts+=row('Kasse',unitMark(s.money))
    if(kind==='cash') {
      facts+=row('Zahlungseingänge',unitMark(bill.receipts))+row('Zahlungen',unitMark(bill.payments))
      facts+=row('Monatsprognose',unitMark(bill.next))
    } else if(report.primary.part) {
      const [to]=report.primary.lines
      facts+=row('Zukauf',unitMark(partsCost(s,report.primary.product,to)))
    }
  }
  if(press) facts+=row(press.name||buildables[press.type][0],Math.floor(press.health)+' %')
  if(type) facts+=row('Produkt',products[topic.product].name)+row('Bauteile',recipeInputName(topic.product,type))+
    row('Freier Bestand',freeParts(s,type)+' Stück')
  if(kind==='shift') facts+=row('Schicht',s.hours+' h')+row('Lohnniveau',s.wage+' %')
  if(topic.fence) facts+=row('Beinaheunfall',topic.fence.spot.hits+' ×')
  if(kind==='air') facts+=row('Abgase',smogPercent(airPeak(s,0).peak)+' %')
  if(kind==='heat') facts+=row('Hitze',degrees(airPeak(s,1).peak)+' °C')
  return '<div class="briefing-facts">'+facts+'</div>'
}

// Keep the actual suggestion when a purchase or a loan changes the live diagnosis.
const officeNotes=new WeakMap()
function officeNote(s,v) {
  if(!officeNotes.has(v)) {
    const topic=briefingTopics(s).find(t=>t.key===v.key)
    if(topic?.report) topic.supplier=briefingSupplier(s,topic.report.primary,topic.kind)
    if(topic) officeNotes.set(v,topic)
  }
  return officeNotes.get(v)
}

function officeChoice(label,id,off=false) {
  return button(label,'briefing:'+id,off)
}

// Direct work orders use the same pricing and eligibility checks as the station windows.
function officeRemedy(s,t) {
  const root=t.report?.primary
  if(t.kind==='heat'||t.kind==='air') return {id:'open',label:'Abluft',vent:true}
  const press=t.press||root?.target
  if(t.drive&&(t.drive!==press||press.health>=20)) return {id:'open',label:'Wartung',machine:press}
  if(activeMachines(s).includes(press)&&!serviceIssue(s,press)&&['wear','repair'].includes(t.kind)) {
    return {id:'service',label:'Wartung · '+mark(SERVICE_COST),press}
  }
  if(s.remodel) return
  if(t.kind==='make') return {id:'open',label:'Eigenfertigung vergleichen',panel:'parts'}
  if(t.shortcut||t.kind==='chat'&&canAddDoor(s)) {
    const site=t.shortcut||remedySite(s,'door','',[wallX,nextPassage(s)])
    if(site) return {id:'door',label:'Eine zweite Tür planen · '+mark(DOOR_COST),site}
  }
  if(t.fence) return {id:'open',label:'Zaun planen · '+mark(t.fence.cost),fence:t.fence}
  if(t.blocked||t.kind==='road') {
    const target=s.objects.includes(press)||s.presses.includes(press)?press:undefined
    return {id:'open',label:'Weg planen',plan:true,target}
  }
  const panelsByIssue={credit:'bank',cash:'bank',chat:'shift',staff:'crew',busy:'production',part:'parts',
    shift:s.hours>8?'shift':'pay',out:'shipping',material:'market',delivery:'market'}
  const fix=root&&remedyFor(s,root.reason)
  const panel=fix?.action.startsWith('panel:')?fix.action.slice(6):panelsByIssue[t.kind]||'constraints'
  return {id:'open',label:titles[panel],panel}
}

// Confirm in the same visit. A new visitor or a reload always requires a fresh confirmation.
let dismissalVisitor
function briefingHeader(s,v,w,mood) {
  const knock=v.phase==='knock'?'<div class="briefing-knock">'+(v.remote?'☎':'Klopf, klopf!')+'</div>':''
  const fire=officeChoice('Kündigung prüfen','fire',!canGiveNotice(s,w))
  const file=button('Personalakte','staffFile:'+w.serial)
  const review=panelFold('personnel','Personal',file+fire)
  const controls=dismissalVisitor===v?'':'<div class="briefing-options">'+knock+review+'</div>'
  return '<div class="briefing-speaker">'+personnelFace(w,s,mood)+'<div><strong>'+properName(w.name)+' '+staffStars(w)+'</strong>'+
    '<div>'+w.job+' · '+traits[w.trait]+'</div><div class="briefing-mood"><span>Stimmung</span>'+moodMeter(mood)+mood+' %</div></div>'+controls+'</div>'
}

// Preview this decision without changing the visitor or the team's resignation rules.
function payHelp(s,w,action) {
  const extra=payOffers[action]
  const before=rapport(s,w),after=rapport(s,{...w,...payResponse(s,w,action,true)})
  const change=key=>before[key]+' % → '+after[key]+' %'
  const transfer=tradeChange(w,department(w))
  return tr(extra?briefingHelp.raise:briefingHelp.decline)+'\n'+
    tr('Stimmung')+' '+change('mood')+'\n'+tr('Vertrauen')+' '+change('trust')+'\n'+
    (transfer?tr(transferBalance(w))+' · '+tr(transferDelta(transfer)):
      tr('Kündigungsrisiko unverändert. Teamstimmung '+s.mood+' %, kritisch unter '+resignationThreshold+' %.'))
}

// Both the personnel file and the visitor use the same amounts, preview and explicit approval.
function personalPayPanel(s,w,win,t) {
  const current=monthlyWage(s,w),usual=usualWage(s,w)
  const loss=payMoodLoss(s,w)
  const level=amount=>Math.round(amount*100/usual)+' %'
  const facts=row('Aktueller Monatslohn',unitMark(current)+' · '+level(current))+
    row('Üblicher Monatslohn',unitMark(usual)+' · 100 %')+
    (loss?row('Stimmung durch niedrigen Lohn','<span class="loss">−'+loss+'</span>'):'')+
    (t?.peer?row(properName(t.peer.name),unitMark(monthlyWage(s,t.peer))+' / Monat'):'')
  const quote=win?.raiseQuote
  let body=''
  if(validRaise(s,w,quote)) {
    const extra=payOffers[quote.action]
    body=row(properName(w.name),unitMark(current)+' → '+unitMark(current+extra))+
      '<small>'+briefingHelp.grantRaise+'</small>'+
      group(button('Abbrechen','cancelRaise'),button('Lohn erhöhen · +'+unitMark(extra)+' / Monat','grantRaise'))
  } else if(!w.notice) {
    const choices=Object.entries(payOffers).map(([id,extra])=>{
      const amount=current+extra
      return button('<span>+'+unitMark(extra)+' → '+level(amount)+'</span><small>'+unitMark(amount)+' / Monat</small>',
        (t?'briefing:':'offerRaise:')+id)
    })
    body=(quote?paragraph('Vorschlag veraltet. Bitte erneut prüfen.'):'')+
      '<strong class="raise-title">Monatslohn erhöhen</strong>'+group(...choices)+
      (t?group(officeChoice('Forderung ablehnen','decline')):'')
  }
  const last=w.lastRaise
  return '<section class="personal-pay"><div class="briefing-facts">'+facts+'</div>'+body+
    (last&&!t?row('Letzte Erhöhung',dateAt(last.month)+' · +'+unitMark(last.extra)):'')+'</section>'
}

function handleRaise(s,win,command,arg) {
  const visit=win.dataset.kind==='briefing'
  if(!hasControl||win.fileView||visit&&waitingFor!==s.briefings?.current) return
  const w=visit?briefingWorker(s,waitingFor):s.workers.find(a=>a.serial===personSerial)
  const quote=win.raiseQuote
  if(command==='grantRaise') {
    if(!validRaise(s,w,quote)) return updateUI(true)
    if(visit) return handleBriefing(s,quote.action,quote)
    if(!grantRaise(s,w,quote)) return
    for(const panel of panels.children) {
      if(panel.reply?.key==='wage'&&panel.reply.serial===w.serial) panel.reply=null
    }
    saveLocal('resume')
  }
  if(command==='cancelRaise'||command==='grantRaise') delete win.raiseQuote
  else win.raiseQuote=raiseQuote(s,w,arg)
  updateUI(true)
  const focus=win.raiseQuote?'grantRaise':(visit?'briefing:':'offerRaise:')+quote?.action
  win.querySelector('[data-action="'+focus+'"]')?.focus()
}

function demandPanel(s,t,w,win) {
  const {action,candidate,disabled}=staffOffer(s,t)
  const decline=officeChoice('Forderung ablehnen','decline')
  if(action==='raise') return personalPayPanel(s,w,win,t)
  let label,facts
  if(action==='coach') {
    facts=row(properName(t.peer.name)+' '+staffStars(t.peer),t.peer.job)+row('Können',t.peer.ability+'/5 → '+(t.peer.ability+1)+'/5')
    label='Lehrgang · 1 Monat · 16 M'
  } else if(candidate) {
    facts=row(properName(candidate.name)+' '+staffStars(candidate,'candidateFile'),t.job)+hiringPay(s,candidate)
    label='Einstellen'
  } else {
    facts=s.jobAds?.includes(t.job)?advertStatus(s,t.job):row(t.job,dateAt(s.month+1))
    label='Stelle ausschreiben'
  }
  if(disabled&&action==='coach') facts+=row('Kasse',unitMark(s.money))
  if(disabled&&s.workers.length>=staffLimit(s)) facts+=row('Plätze im Werk',s.workers.length+' / '+staffLimit(s))
  return '<div class="briefing-facts">'+facts+'</div>'+group(officeChoice(label,action,disabled),decline)
}

// The landing tells the subject without revealing the solution before the visit.
function knockSubject(v,file,key) {
  if(file) return row('Patentvorschlag',patentTitle(key))
  const kind=v.key.split('-')[0]
  const labels={raise:'Löhne',shift:'Arbeitsbedingungen',mentor:'Lehrgang',relief:'Personal',wear:'Wartung',transfer:'Versetzung',
    repair:'Wartung',air:'Abgase',heat:'Hitze',crossing:'Sicherheit',delivery:'Anlieferung',material:'Materiallager',
    make:'Eigenfertigung',part:'Bauteile',credit:'Zukauf',cash:'Kasse',staff:'Personal',out:'Versand'}
  return row(v.urgent?'⚠ Dringend':v.remote?'Anruf':'Werkstatt',labels[kind]||'Engpass')
}

// Offer the same current quotes as the bottleneck inspector. Leave ordering stock to purchasing.
function visitOptions(s,t,fix) {
  const root=t.report?.primary
  if(!root||t.blocked||['credit','make','wear','delivery','material'].includes(t.kind)) return ''
  const compare=bufferChoice(s,root)
  const options=remedyOffers(s,root).filter(o=>!o.blocked&&o.tech===undefined&&o.vendor===undefined&&
    !['watch','shipbuilding','union','exhaust','parts'].includes(o.key)&&o.key!==fix.id)
  const staff=options.find(o=>o.key==='assign'&&o.table)
  const choices=staff?[staff]:compare?options.filter(o=>['buffer','route'].includes(o.key)):
    options.filter(o=>o.key!=='route'&&o.key!=='buffer')
  if(!choices.length) return ''
  return '<div class="fix-options">'+choices.slice(0,2).map((o,i)=>remedyCard(s,root,o,!i&&fix.id==='open')).join('')+'</div>'
}

function briefingPanel(s,win) {
  const b=s.briefings,v=b?.current
  if(!v) return ''
  const w=briefingWorker(s,v)
  if(!w) return ''
  const mood=workerMood(s,w),header=briefingHeader(s,v,w,mood)
  if(dismissalVisitor===v) return header+confirmDismissal(s,w,'briefing:terminate','briefing:cancel')

  // A single pair of quotation marks belongs to the entire speech.
  const say=text=>'<p class="briefing-quote">„'+(text||callFallback)+'“</p>'
  const personal=personalVisit(v)&&staffDemand(s)
  if(personalVisit(v)&&personal?.key!==v.key) {
    return header+say('Das hat sich inzwischen erledigt.')+group(officeChoice('Fertig','resolved'))
  }
  const voice=w.serial+2*w.trait+b.count
  const key=v.key.startsWith('patent-')?v.key.slice(7):null
  const file=key&&s.patents?.cases[key]
  if(v.phase==='knock') {
    const retry=b.deferred===v.key
    const subject=knockSubject(v,file,key)
    return header+say(briefingLines.door[retry&&b.last===w.serial?4:voice%4])+subject+
      group(officeChoice(v.remote?'Anruf annehmen':'Reinlassen','admit'),
        retry?'':officeChoice('Später','later'),officeChoice('Abwimmeln','dismiss'))
  }

  if(transferVisit(v)) {
    const remarks=['Mein Zeugnis gehört an die Wand. Ich gehöre an meinen alten Arbeitsplatz.',
      'Ich habe meine Kündigung schon getippt. Noch fehlt die Unterschrift.',
      'Sie wollten mich vielseitig einsetzen. Jetzt bewerbe ich mich vielseitig.']
    return header+say(remarks[voice%remarks.length])+paragraph(transferAdvice(w))+
      group(officeChoice('Personalakte öffnen','tradeFile'),officeChoice('Zur Kenntnis genommen','resolved'))
  }

  // Keep the payment explicit on the compact strip above an open file.
  const shelved=win.parentElement===briefingShelf
  const bonus=shelved?'Prämie · −':'Prämie zahlen · '
  const answer=group(officeChoice('Danke!','thanks'),...Object.entries(briefingBonuses).map(([action,amount])=>
    officeChoice(bonus+mark(amount),action,s.money<amount)))

  // Open the exact application in this paused conversation, also after a save or a handover.
  if(file) {
    const draft=patentFile(s,key,v)
    if(v.phase==='talk') {
      const quote=file.author?.serial===v.serial?patentQuip(key,file):briefingLines.patent[0]
      return header+say(quote)+draft+group(officeChoice('Antrag prüfen','advice'))
    }

    // Let the visitor give the deadline reminder in place, keeping the decision buttons in view.
    const note=file.filed===undefined?'Die Idee bleibt bis zur Frist im Patentbüro. Ich gehe vorher.':
      'Der Antrag ist raus. Jetzt ist das Amt am Zug. Also erst mal keiner.'
    return header+draft+'<div class="patent-answer">„'+note+'“</div>'+answer
  }

  const t=personal||officeNote(s,v),root=t?.report?.primary
  const lines=t?.kind==='crossing'?[concerns.crossing.text,concerns.crossing.advice]:briefingLines[t?.kind]||briefingLines.busy
  const quip=beat=>floorLine(s,v,t,beat)
  if(decisionDesk.classList.contains('show-floor')) return row('Engpass',root.reason)+group(officeChoice('Zurück','back'))
  if(v.phase==='talk'&&personalVisit(v)) {
    const quote=payReasons[t.cause]||t.cause==='market'&&trialPayRemark(s,w)||lines[mood<42?2:voice%2]
    return header+say(quote)+demandPanel(s,t,w,win)
  }
  if(v.phase==='talk'&&!t) return header+say(pastProblem)+officeChoice('Was schlägst du vor?','advice')
  if(v.phase==='talk') {
    const line=t.kind==='make'?makeLine(s,t,0):quip('observe')||
      (lines[2]&&(voice+Math.floor(s.time/MONTH))%2===0?lines[2]:lines[0])
    return header+say(line)+group(officeChoice('Was schlägst du vor?','advice'),
      root?officeChoice('Zeig mir das!','show'):'')+briefingFacts(s,t)
  }

  // A phone report can arrive during an unrelated build. Service still checks this particular drive.
  const remedy=t&&!v.ordered&&officeRemedy(s,t)
  const make=t?.kind==='make'

  // The parts window repeats the advice. A buyer browsing offers still needs the booked supplier.
  if(shelved&&make&&panels.lastElementChild?.partAdvice?.order===s.job) return header+answer
  let advice
  if(!t) advice=say(v.ordered?orderedAdvice:pastAdvice)
  else if(make) advice=say(makeLine(s,t,1))
  else if(t.blocked&&t.kind==='credit') advice=say(briefingLines.road[1])
  else advice=say(quip('propose')||lines[1])
  let evidence=''
  if(t&&!v.ordered) {
    if(!shelved) evidence=make?partQuote(payback(s,t.product,t.type,s.job),t.type):briefingFacts(s,t)
    else if(t.supplier) evidence=row(root.part?recipeInputName(root.product,root.part):products[root.product].material,t.supplier)
  }
  const progress=v.ordered?'✓ Beauftragt':s.remodel?'Umbau läuft':'Fertig'
  const action=remedy?officeChoice(remedy.label,remedy.id):'<b>'+progress+'</b>'
  const bank=remedy&&t.kind==='credit'&&t.blocked?officeChoice('Bank','bank'):''
  const choices=remedy&&!shelved?visitOptions(s,t,remedy):''
  const delay=remedy?.id==='service'?row('Wartung',dealClock(motionSeconds(serviceDuration(deviceActive(s,'spares'))))):
    remedy?.site?row('Bauzeit',dealClock(motionSeconds(remedy.site.duration))):''
  const tradeoff=remedy?.id==='door'&&s.network.holiday!=='offen'&&!shelved?
    '<small>Die Tür lohnt sich erst bei regelmäßigem Stau. Für eine einzelne Lieferung kann der Bau mehr kosten, als er einbringt.</small>':''
  const warning=win.visitWarning?'<strong class="briefing-warning">'+win.visitWarning+'</strong>':''
  const locate=root&&!shelved&&!v.ordered?officeChoice('Zeig mir das!','show'):''
  return header+advice+warning+delay+tradeoff+group(action,bank,locate)+choices+evidence+answer
}

// Keep the report and its answer available when a detail panel or a draft needs the map.
function shelveVisit(win) {
  if(!decisionDesk.open) return
  leaveBriefingSite()
  dismissButtonHelp()
  briefingShelf.append(win)
  decisionDesk.close()
  panels.layoutKey=null
}

function staleVisit(win) {
  win.visitWarning='Vorschlag veraltet. Bitte erneut prüfen.'
  updateUI(true)
}

function visitRemedy(s,win,action) {
  const v=s.briefings.current
  if(!hasControl||!v||v!==waitingFor||v.phase!=='advice'||v.ordered||floorPlan||s.remodel) return
  const root=officeNote(s,v)?.report?.primary
  const [,,key,id]=action.split(':')
  const ticket=remedyTickets.get(s)?.items.get(key)
  const live=root&&productionDiagnosis(s).ranked.find(r=>r.id===root.id)
  const o=ticket?.serial===Number(id)&&checkedRemedy(s,live,ticket)
  if(!o) return staleVisit(win)
  delete win.visitWarning
  if(o.build||key==='route') {
    shelveVisit(win)
    openRemedyPlan(s,live,ticket,o)
    if(floorPlan) floorPlan.visitor=v
  } else {
    if(!enactRemedy(s,live,ticket)) return staleVisit(win)
    recordIntervention(s,live,key)
    v.ordered=true
    saveLocal('resume')
  }
  updateUI(true)
}

function followBriefing(s,v,win,action) {
  const note=officeNote(s,v)
  if(!note||note.patent||v.ordered||v.phase!=='advice'||floorPlan) return
  const t=briefingTopics(s).find(t=>t.key===v.key)
  if(!t||t.press!==note.press||t.report?.primary.target!==note.report?.primary.target||
    t.fence&&t.fence.spot!==note.fence?.spot) return staleVisit(win)
  const fix=officeRemedy(s,t)
  if(!fix) return staleVisit(win)
  if(action!==fix.id&&!(action==='bank'&&t.kind==='credit'&&t.blocked)) return staleVisit(win)
  delete win.visitWarning
  if(action==='service') {
    service(s,fix.press)
    if(!fix.press.service) return staleVisit(win)
    v.ordered=true
    v.site=isFinisher(fix.press.type)?'asset:'+fix.press.assetId:'press:'+s.presses.indexOf(fix.press)
    return
  }
  const site=briefingFocus?.site
  shelveVisit(win)
  if(action==='door') {
    const {y}=fix.site
    proposeWork(fix.site,[wallX+.5,y+.5,.4])
    if(floorPlan) floorPlan.visitDoor=y
  } else if(action==='bank') openPanel('bank')
  else if(fix.machine) openService(s,fix.machine)
  else if(fix.fence) {
    const {cells}=fix.fence
    const center=cells[Math.floor(cells.length/2)]
    const point=[center.x+.5,center.y+.5,.4]
    proposeWork({kind:'add',cells},point)

    // The pinned conversation and the planner share the phone screen after the canvas resizes.
    const plan=floorPlan
    requestAnimationFrame(()=>{
      if(!plan||floorPlan!==plan||plan.visit) return
      fit()
      focusPlan(point)
    })
  } else if(fix.vent) {
    const source=t.kind==='heat'?climateSources(s,true).find(o=>o.fast)?.p:leakingMachine(s)
    inspectExhaust(s,source,undefined,v)
  } else if(fix.plan) {
    startPlanner(fix.target)
    if(fix.fenceTool) beginConstruction('fence')
    const point=site?.point||cartPoint(s)
    focusMap(...iso(...point),1.25)
  } else {
    if(fix.panel==='market') marketIndex=t.report.primary.product
    if(fix.panel==='parts') {
      const root=t.report?.primary
      const [order]=root?.orders||[s.job]
      const type=t.type||root?.part
      const text=t.kind==='make'?makeLine(s,t,1):root.reason
      openPanel('parts',{order,id:order?.product,type,worker:briefingWorker(s,v),text})
    } else if(fix.panel==='market') openSupplySection(marketIndex,'vendors')
    else openPanel(fix.panel)
    if(site) {
      following=null
      focusMap(...iso(...site.point),1.5)
    }
  }
  if(floorPlan) floorPlan.visitor=v
}

// Keep the signed decision above the punch line, even in a different language after a reload.
function briefingReceipt(s,w,action) {
  const bonus=briefingBonuses[action],raise=payOffers[action]
  const kind=raise?'raise':action
  const result=bonus?mark(bonus)+' Prämie erhalten':raise?'Monatslohn +'+unitMark(raise):briefingOutcomes[kind]
  const replies=briefingRemarks[kind]

  // Prefer an unheard line, then the least recent. Vary the starting point without touching the model RNG.
  let chosen,oldest=-1
  for(let i=0;i<replies.length;i++) {
    const line=replies[(w.serial+s.briefings.count+i)%replies.length]
    const last=s.messages.findIndex(m=>m.text.endsWith('„'+line+'“'))
    if(last<0) {chosen=line;break}
    if(last>oldest) {chosen=line;oldest=last}
  }
  announce(s,w.name+' · '+result+'\n„'+chosen+'“','info','crew','briefing')
}

function handleBriefing(s,action,quote) {
  const v=pendingBriefing(s)
  if(!hasControl||!v||waitingFor!==v) return
  const win=$('#win-briefing')
  const showFile=action==='tradeFile'&&transferVisit(v)
  if(showFile) action='resolved'
  if(action==='fire'||action==='cancel') {
    dismissalVisitor=action==='fire'?v:null
  } else if(action==='terminate') {
    if(dismissalVisitor!==v||!giveNotice(s,v.serial)) return
    dismissalVisitor=null
    closeDecision()
  } else if(['door','service','open','bank'].includes(action)) {
    followBriefing(s,v,win,action)
  } else if(action==='show'||action==='back') {
    resetDialogPosition(decisionDesk)
    decisionDesk.classList.toggle('show-floor',action==='show')
    readPressure(s)
  } else {
    const watch=v.phase==='advice'&&!v.ordered&&!s.problemFollowup&&officeNote(s,v)?.report?.primary
    if(!answerBriefing(s,action,quote)) return updateUI(true)
    if(watch&&v.phase==='return') {
      recordIntervention(s,watch,'wait')
      if(s.problemFollowup) s.problemFollowup.witness=v.serial
    }
    if(action==='admit'&&!v.remote) admissions.set(v,0)
    if(v.phase==='return') {
      closeDecision()
      if(showFile) {
        personIndex=s.workers.findIndex(w=>w.serial===v.serial)
        openPanel('worker')
        $('#win-worker .trade-grid')?.scrollIntoView({block:'center'})
      }
      if(action!=='later'&&action!=='resolved') briefingReceipt(s,briefingWorker(s,v),action)
    }
  }
  if(!['show','back','fire','cancel'].includes(action)) saveLocal('resume')
  if(action!=='show'&&action!=='back') win.querySelector('.content').scrollTop=0
  updateUI(true)
  if(action==='show'||action==='back') frameMachine(s,true)
}

// A briefing points at evidence on this floor plan. Administrative decisions have no map location.
function briefingSite(s,v,t) {
  const door=y=>({door:y,point:[wallX+.2,y+.5,.9]})
  const station=o=>({machine:o,point:equipmentPoint(o)})

  // A work order can clear its own diagnosis before the player reloads the open conversation.
  if(v.site) {
    const [kind,key]=v.site.split(':')
    if(kind==='asset') {
      const o=s.objects.find(o=>o.assetId===+key)
      if(o) return station(o)
      return
    }
    return kind==='door'?door(+key):station(s.presses[+key])
  }
  if(!t) return
  const root=t.report?.primary

  // Show the people blocking the existing passage first. Mark the new opening only with the proposal.
  if(t.shortcut) return door(t.shortcut.y)
  if(t.kind==='chat') {
    const proposed=v.phase==='advice'&&officeRemedy(s,t)?.site
    if(proposed) return door(proposed.y)
    const [x,y]=s.meeting?.spots[0]||[wallX,5]
    return {point:[x+.5,y+.5,.8],queue:[cartPoint(s,.6),staffPoint(s,employee(s,6))]}
  }

  // Use the active station and entrance after moves and on alternate founding layouts.
  if(t.fence) return {point:[t.fence.spot.x+.5,t.fence.spot.y+.5,.5]}
  if(t.press) return station(t.press)
  if(t.kind==='mentor'||t.kind==='relief') return station(t.post<2?activeFinisher(s)||s.presses[t.post]:s.fittings[t.post-2])
  if(t.kind==='air'||t.kind==='heat') return {point:airPeak(s,t.kind==='heat'?1:0).point}
  if(!root) return
  if(typeof root.target==='object') return station(root.target)
  if(root.stage==='cart') return {point:cartPoint(s,.6)}
  if(root.stage==='pack') {
    const tables=mainTables(s)
    return station(tables.find((o,i)=>!employee(s,3+i))||tables[0])
  }
  if(root.stage==='lift') {
    if(root.kind==='out') return {point:shippingBay(s)}
    const {x,y}=liftPosition(s)
    return {point:[x,y,.85]}
  }
  if(root.target==='feed') {
    const press=activeMachines(s).find((p,i)=>!p.removed&&!employee(s,i))||activeMachines(s).find(p=>!p.removed)
    if(press) return station(press)
  }
  if(root.target==='stock:'+root.product) {
    const dock=s.purchase?.product===root.product?s.purchase.dock:s.receipt?.product===root.product?s.unloadAt:undefined
    return {point:receivingBay(dock,s)}
  }
}

// The preview is temporary. Keep the newly commissioned work in view when the visitor leaves.
let briefingFocus
function leaveBriefingSite(keep=false) {
  const focus=briefingFocus
  if(!focus) return
  if(!keep&&state===focus.game) {
    if(focus.before) Object.assign(camera,focus.before)
    following=focus.tracking
  }
  decisionDesk.classList.remove('show-site','tight-site')
  briefingFocus=null
  sceneDirty=true
}

function syncBriefingSite(s,v) {
  if(!decisionDesk.open||decisionDesk.classList.contains('show-floor')) return leaveBriefingSite()

  // Wage negotiations and patent reviews stay in the office throughout the visit.
  const previous=briefingFocus
  const atOffice=!v.remote&&(v.phase==='knock'||transferVisit(v)||v.key.startsWith('patent-')||
    v.phase==='talk'&&(admissions.has(v)||v.key.startsWith('raise-')))
  const phase=atOffice?'knock':v.phase
  if(previous?.visit===v&&previous.phase===phase&&previous.ordered===v.ordered) return

  // Frame the landing and the visitor's head while keeping the desk in view.
  const office=s.fittings[0]
  const site=atOffice?{office:true,point:[office.x+2.25,office.y+1.75,officePlan.level+.75]}:briefingSite(s,v,officeNote(s,v))
  if(!site?.point) return leaveBriefingSite()
  if(!previous) resetDialogPosition(decisionDesk)
  decisionDesk.classList.add('show-site')
  briefingFocus={game:s,visit:v,phase,ordered:v.ordered,site,before:previous?.before,
    tracking:previous?previous.tracking:following,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches}
  following=null
  sceneDirty=true
}

// Measure the real space above a phone dialog or beside a desktop dialog, including the header.
function frameBriefing(now) {
  const f=briefingFocus
  f.start??=now
  const {width,height}=camera
  const map=world.getBoundingClientRect(),box=decisionDesk.getBoundingClientRect()
  let left=Math.max(0,$('#tools').getBoundingClientRect().right-map.left)
  const side=box.left-map.left-left>160
  const right=side?box.left-map.left:width
  const bottom=side?height:Math.min(height,box.top-map.top)

  // Frame the visitor beside existing windows or dim them if the map would get too narrow.
  let edge=left
  for(const win of panels.children) {
    if(!win.classList.contains('stowed')) edge=Math.max(edge,win.getBoundingClientRect().right-map.left)
  }
  const compact=right-edge<230
  decisionDesk.classList.toggle('tight-site',compact)
  if(!compact) left=edge
  const [u,v]=iso(...f.site.point)
  const size=f.site.office?280:f.site.door?164:238
  const scale=Math.max(.32*baseScale(),Math.min(3.2*baseScale(),(right-left-18)/size,(bottom-20)/size,
    f.ordered?2.12:f.phase==='advice'?1.75:1.39))
  f.before??=cameraPosition()
  f.from??=cameraPosition()

  // Use real time while the factory is paused. Jump directly to an order before its receipt appears.
  const distant=Math.abs(f.from.u-u)*scale>width||Math.abs(f.from.v-v)*scale>height
  const instant=distant||f.ordered||reduceEffects||f.quiet
  const t=instant?1:Math.min(1,Math.max(0,(now-f.start)/320))
  f.arrived=t===1
  const ease=t*t*(3-2*t)
  const mix=(a,b)=>a+(b-a)*ease
  camera.zoom=mix(f.from.zoom,scale/baseScale())
  camera.u=mix(f.from.u,u+(width-left-right)/(2*scale))
  camera.v=mix(f.from.v,v+(height-bottom-12)/(2*scale))
}

// Light the visitor in place behind the office glass. The name stays legible at phone zoom.
function drawKnock({x,y,z,worker}) {
  const [u,v]=iso(x,y,z),{scale}=camera
  const head=moodHeight.idle*scale
  const cx=camera.x+u*scale,feet=camera.y+v*scale
  shadeMap(shade=>spotlight(shade,cx,feet-head/2,36*scale,68*scale,.64),'#0b2035a8')

  // Point at the hat and leave Hilde's face visible next to it.
  local(u,v,()=>{
    ctx.scale(1/scale,1/scale)
    ctx.translate(0,-head-10-10*scale)
    ctx.font='bold 14px "Trebuchet MS",sans-serif'
    const half=Math.min(80,Math.ceil(ctx.measureText(worker.name).width/2)+10)
    const fill='#ffda56'
    rect(-half,-26,2*half,26,gradient(0,-26,0,0,'#fff2ad',fill),ink,2,8)
    poly([-8,-1,0,10+6*scale,8,-1],fill,ink,2)
    line([-8,-1,8,-1],fill,2)
    ctx.fillStyle=ink
    ctx.textAlign='center'
    ctx.fillText(worker.name,0,-8,2*half-16)
  })
}

// Keep the real sprites and their depth ordering. Only the proposed cut in the wall is drawn in advance.
function drawBriefingSite(now) {
  const f=briefingFocus,{point,door,machine,queue}=f.site
  if(f.site.office) {
    if(!f.arrived) sceneDirty=true
    else if(f.visit.phase==='knock') drawKnock(briefingPose(f.game))
    return
  }
  const [u,v]=iso(...point)
  const {scale}=camera
  const radius=Math.max(60,(door&&!f.ordered?78:133)*scale)
  const x=camera.x+u*scale,y=camera.y+v*scale

  // Keep the pointer off screen while its destination is still outside the visible map.
  if(!f.arrived&&(x<0||x>camera.width||y<50||y>camera.height)) {
    sceneDirty=true
    return
  }
  shadeMap(shade=>{
    spotlight(shade,x,y,radius,radius,.52)
    for(const p of queue||[]) {
      const [a,b]=iso(...p)
      spotlight(shade,camera.x+a*scale,camera.y+b*scale,76*scale)
    }
  },'#0b2035a8')

  // Trace only the two visible sides of a machine base, never a line through the machine.
  const color=f.ordered?'#65ffc5':'#ffda56'
  if(door) {
    const outline=[[door,0],[door,1.82],[door+1,1.82],[door+1,0]].flatMap(([a,z])=>iso(wallX+.22,a,z))
    ctx.save()
    line(outline,ink,5/scale)
    if(!f.ordered) ctx.setLineDash([6/scale,4/scale])
    line(outline,color,2.7/scale)
    ctx.restore()
  } else if(machine) {
    const {x,y,w=2,d=2}=machine
    const base=[...iso(x,y+d,.04),...iso(x+w,y+d,.04),...iso(x+w,y,.04)]
    line(base,ink,5/scale)
    line(base,color,2.7/scale)
  }

  // A gold pointer becomes a stamped check. The ring expands once, even at speed zero.
  const duration=reduceEffects?380:f.ordered?1120:680
  const t=f.quiet?1:Math.max(0,Math.min(1,(now-f.start)/duration))
  const gap=Math.min(y-23,Math.max(27,(door?62:86)*scale))
  local(u,v,()=>{
    ctx.scale(1/scale,1/scale)
    if(f.ordered&&t<1) {
      ctx.globalAlpha=1-t
      const r=12+radius*(1-(1-t)**2)
      oval(0,0,r,r,null,color,5-3*t)
      ctx.globalAlpha=1
    }
    const bob=Math.sin(t*Math.PI*3)*(1-t)*9
    ctx.translate(0,-gap-bob)
    poly([-8,12,0,24,8,12],color,ink,2.4)
    dot(0,0,16,color,ink,2.5)
    oval(-3,-8,8,4,'#ffffff8a',null)
    if(f.ordered) line([-8,0,-2,6,9,-6],ink,4)
    else line([-7,-3,0,4,7,-3],ink,3.8)
  })
  if(t<1) sceneDirty=true
}
