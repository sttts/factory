'use strict'

function briefingBusy(s) {
  return building||activeGroup||floorPlan||drag||registry.open||games.open||pendingInspection(s)||s.patents?.popup||s.remodel
}
function pendingBriefing(s) {
  const v=s.briefings?.current
  if(v&&!s.lost&&['knock','talk','advice'].includes(v.phase)&&briefingWorker(s,v)&&(v===waitingFor||!briefingBusy(s))) return v
}

// Admission is a short UI animation during the paused conversation. The saved
// phase still fully determines where to resume after a reload.
const admissions=new WeakMap()
function animateAdmission(s,elapsed) {
  const v=s.briefings?.current
  if(!admissions.has(v)) return
  const progress=admissions.get(v)+elapsed/.8
  if(progress>=1) admissions.delete(v)
  else admissions.set(v,progress)
  sceneDirty=true
}

function briefingPose(s) {
  const v=s.briefings?.current
  if(!v||v.phase==='walk') return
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
  admit:'Den Bericht anhören. Das Spiel bleibt pausiert.',later:'Bei anhaltendem Problem noch einmal anklopfen lassen.',
  dismiss:'Fortschicken. Das kostet Vertrauen.',show:'Den Engpass in der Halle zeigen.',back:'Zurück zum Gespräch.',
  advice:'Lösung anhören und über eine Prämie entscheiden.',thanks:'Loben stärkt das Vertrauen und kostet nichts.',
  five:'Sofort auszahlen. Das stärkt Vertrauen und Stimmung.',twenty:'Sofort auszahlen. Das stärkt Vertrauen und Stimmung.',
  door:'Tür für den angezeigten Preis in Auftrag geben.',service:'Wartung zum angezeigten Preis beauftragen.',
  open:'Öffnet das passende Fenster. Der Vorschlag bleibt sichtbar.',bank:'Öffnet das passende Fenster. Der Vorschlag bleibt sichtbar.'
}

function briefingFacts(s,topic) {
  const {bill,report,press,patent,type,kind}=topic
  let facts=''
  if(report) {
    const {primary:r}=report
    const station=r.part?departments[r.part][0]:r.target?.name||stages[r.stage].name
    const source=r.key==='stock:'+r.product?products[r.product].material:station
    facts+=row(source,r.kind==='busy'?'Engpass':r.reason)
    if(r.part) {
      // Read upstream stock and missing output together. A full input bin is not a shortage.
      for(const t of [departments[r.part][5],r.part]) if(t) {
        facts+=row(departments[t][3],freeParts(s,t)+' / '+bufferLimit(s,'part-'+t))
      }
    }
    if(r.incoming) facts+=row(r.incoming.source,dealClock(r.incoming.left))
    const impact=!r.part&&constraintImpact(s,report)
    if(impact?.gap) facts+=row('Entgangene Stückzahl','≈ '+impact.gap+' × '+products[r.product].name)
  }
  if(bill) {
    facts+=row('Kasse',unitMark(s.money))
    if(kind==='cash') {
      facts+=row('Zahlungseingänge',unitMark(bill.receipts))+row('Zahlungen',unitMark(bill.payments))
      facts+=row('Monatsprognose',unitMark(bill.next))
    } else if(report.primary.part) facts+=row('Zukauf',unitMark(partsCost(s,s.product,0)))
  }
  if(press) facts+=row(press.name,Math.floor(press.health)+' %')
  if(patent) facts+=row(patentTitle(patent),unitMark(patentCost(patent)))
  if(type) facts+=row(departments[type][0],departments[type][3])+row('Zukauf',unitMark(purchasePrice(s,s.product,type)))+
    row('Materialkosten',unitMark(materialRate(type)))
  if(kind==='shift') facts+=row('Schicht',s.hours+' h')+row('Lohnniveau',s.wage+' %')
  if(kind==='air') facts+=row('Abgase',smogPercent(airPeak(s,0).peak)+' %')
  if(kind==='heat') facts+=row('Hitze',degrees(airPeak(s,1).peak)+' °C')
  return '<div class="briefing-facts">'+facts+'</div>'
}

// Keep the actual suggestion when a purchase or a loan changes the live diagnosis.
const officeNotes=new WeakMap()
function officeNote(s,v) {
  if(!officeNotes.has(v)) {
    const topic=briefingTopics(s).find(t=>t.key===v.key)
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
  if(t.kind==='chat'&&canAddDoor(s)) return {id:'door',label:'Zweiten Durchgang bauen · '+mark(DOOR_COST)}
  const press=t.press||root?.target
  if(s.presses.includes(press)&&!serviceIssue(s,press)&&['wear','repair'].includes(t.kind)) {
    return {id:'service',label:'Wartung · '+mark(SERVICE_COST),press}
  }
  const station=root?.target
  if(t.blocked||t.kind==='road') {
    const target=s.objects.includes(station)||s.presses.includes(station)?station:undefined
    return {id:'open',label:'Weg planen',plan:true,target}
  }
  const panelsByIssue={credit:'bank',cash:'bank',chat:'shift',staff:'crew',busy:'production',part:'parts',make:'parts',
    shift:'shift',air:'overlays',heat:'overlays',patent:'patents',out:'shipping',material:'market',delivery:'market'}
  const fix=root&&remedyFor(s,root.reason)
  const panel=fix?.action.startsWith('panel:')?fix.action.slice(6):panelsByIssue[t.kind]||'bank'
  return {id:'open',label:titles[panel],panel}
}

function briefingPanel(s) {
  const b=s.briefings,v=b?.current
  if(!v) return ''
  const w=briefingWorker(s,v)
  if(!w) return ''
  const header='<div class="briefing-speaker">'+personnelFace(w)+'<div><strong>'+properName(w.name)+'</strong>'+
    '<div>'+w.job+' · '+traits[w.trait]+'</div></div></div>'

  // A single pair of quotation marks belongs to the entire speech.
  const say=text=>'<p class="briefing-quote">„'+text+'“</p>'
  const voice=w.serial+2*w.trait+b.count
  if(v.phase==='knock') {
    const retry=b.deferred===v.key
    return '<div class="briefing-knock">Klopf, klopf!</div>'+header+say(briefingLines.door[retry&&b.last===w.serial?4:voice%4])+
      group(officeChoice('Reinlassen','admit'),retry?'':officeChoice('Später','later'),officeChoice('Abwimmeln','dismiss'))
  }

  const t=officeNote(s,v),root=t?.report?.primary
  const lines=briefingLines[t?.kind]
  if(decisionDesk.classList.contains('show-floor')) return row('Engpass',root.reason)+group(officeChoice('Zurück','back'))
  if(v.phase==='talk'&&!t) return header+officeChoice('Was schlägst du vor?','advice')
  if(v.phase==='talk') {
    const quip=lines[2]&&(voice+Math.floor(s.time/MONTH))%2===0?lines[2]:lines[0]
    return header+say(quip)+briefingFacts(s,t)+group(officeChoice('Was schlägst du vor?','advice'),
      root?officeChoice('Zeig mir das!','show'):'')
  }

  const remedy=t&&!v.ordered&&!s.remodel&&officeRemedy(s,t)
  const advice=t?say((t.blocked?briefingLines.road:lines)[1]):''
  const action=remedy?officeChoice(remedy.label,remedy.id):'<b>✓ '+(v.ordered||s.remodel?'Beauftragt':'Fertig')+'</b>'
  const bank=remedy&&t.kind==='credit'&&t.blocked?officeChoice('Bank','bank'):''
  const answer=group(officeChoice('Danke!','thanks'),officeChoice('Prämie · 5 M','five',s.money<5),
    officeChoice('Prämie · 20 M','twenty',s.money<20))
  return header+advice+group(action,bank)+answer
}

// Move the same window into the page layout. The working controls remain usable beside it.
function followBriefing(s,v,win,action) {
  const t=officeNote(s,v)
  if(!t||v.ordered||v.phase!=='advice') return
  const fix=officeRemedy(s,t)
  if(action!==fix.id&&!(action==='bank'&&t.kind==='credit'&&t.blocked)) return
  if(action==='door') v.ordered=buildDoor(s,nextPassage(s))
  else if(action==='service') {
    service(s,fix.press)
    v.ordered=true
  } else {
    if(decisionDesk.open) {
      dismissButtonHelp()
      briefingShelf.append(win)
      decisionDesk.close()
      panels.layoutKey=null
    }
    if(action==='bank') openPanel('bank')
    else if(fix.plan) {
      startPlanner(fix.target)
      const target=fix.target||s.cart
      focusMap(...iso(target.x+.5,target.y+.5),1.25)
    }
    else {
      if(fix.panel==='market') marketIndex=t.report.primary.product
      if(fix.panel==='overlays') overlay=t.kind==='heat'?'Hitze':'Abluft'
      openPanel(fix.panel)
    }
  }
}

function handleBriefing(s,action) {
  const v=pendingBriefing(s)
  if(!hasControl||!v||waitingFor!==v) return
  const win=$('#win-briefing')
  if(['door','service','open','bank'].includes(action)) {
    followBriefing(s,v,win,action)
  } else if(action==='show'||action==='back') {
    resetDialogPosition(decisionDesk)
    decisionDesk.classList.toggle('show-floor',action==='show')
    readPressure(s)
  } else {
    if(!answerBriefing(s,action)) return
    if(action==='admit') admissions.set(v,0)
    if(v.phase==='return') {
      closeDecision()
      if(action!=='later') {
        const w=briefingWorker(s,v)
        const positive=briefingResponses[action]>0
        const replies=action==='thanks'?briefingLines.thanked:positive?briefingLines.grateful:briefingLines.snubbed
        const reply=replies[(w.serial+s.briefings.count)%replies.length]
        announce(s,w.name+' · „'+reply+'“',positive?'success':'info','crew','briefing')
      }
    }
  }
  if(action!=='show'&&action!=='back') saveLocal('resume')
  win.querySelector('.content').scrollTop=0
  updateUI(true)
  if(action==='show'||action==='back') frameMachine(s,true)
}
