'use strict'

function briefingBusy(s) {
  return building||activeGroup||floorPlan||drag||registry.open||games.open||pendingInspection(s)||s.patents?.popup||s.remodel
}
function pendingBriefing(s) {
  const v=s.briefings?.current
  if(v&&!s.lost&&['knock','talk','advice'].includes(v.phase)&&briefingWorker(s,v)&&!briefingBusy(s)) return v
}

// The agent walks the ordinary network to the stairs. Draw that same person on the upper floor.
function drawBriefingVisitor(s,w,enqueue) {
  const v=s.briefings.current
  if(v.phase==='walk'||!atWork(w,'report')) return false
  const down=v.phase==='return',walking=down||v.phase==='climb'
  const inside=v.phase==='talk'||v.phase==='advice'
  const stairs=officeStairs(s).slice(1)
  const fraction=(s.time-v.start)/stairDays
  const {x,y,z,distance}=visitSample(visitPath(stairs),walking?(down?fraction:1-fraction):0)
  const o=s.fittings[0]
  enqueue(depthAt(o.x,o.y)+(o.w+o.d)/2+1.95,()=>{
    local(0,-z*unit,()=>crewSprite(s,w,x-(inside?.4:0),y,down?-1:1,walking?'walk':inside?'talk':'idle',
      {back:!down,stride:distance*5,variant:w.serial%6}))
    if(x>o.x+3.14) officeHandrail(s)
  })
  return true
}

const briefingHelp={
  admit:'Den Bericht anhören. Das Spiel bleibt pausiert.',later:'Bei anhaltendem Problem noch einmal anklopfen lassen.',
  resolved:'Zurück zum Gespräch.',dismiss:'Fortschicken. Das kostet Vertrauen.',show:'Den Engpass in der Halle zeigen.',back:'Zurück zum Gespräch.',
  advice:'Lösung anhören und über eine Prämie entscheiden.',thanks:'Loben stärkt das Vertrauen und kostet nichts.',
  five:'Sofort auszahlen. Das stärkt Vertrauen und Stimmung.',twenty:'Sofort auszahlen. Das stärkt Vertrauen und Stimmung.',
  duty:'Fortschicken. Das kostet Vertrauen.',out:'Schroff abweisen. Vertrauen und Stimmung sinken.'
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
    const impact=constraintImpact(s,report)
    if(impact?.gap) facts+=row('Entgangene Stückzahl','≈ '+impact.gap+' × '+products[r.product].name)
  }
  if(bill) {
    facts+=row('Kasse',unitMark(s.money))
    if(kind==='cash') facts+=row('Zahlungseingänge',unitMark(bill.receipts))+row('Zahlungen',unitMark(bill.payments))
    else if(report.primary.part) facts+=row('Zukauf',unitMark(partsCost(s,s.product,0)))
    facts+=row('Monatsprognose',unitMark(bill.next))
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

function briefingPanel(s) {
  const b=s.briefings,v=b?.current
  if(!v) return ''
  const w=briefingWorker(s,v)
  if(!w) return ''
  const {trust,mood}=rapport(s,w)
  const header='<div class="briefing-speaker">'+personnelFace(w)+'<div><strong>'+properName(w.name)+'</strong>'+
    '<div>'+w.job+' · '+traits[w.trait]+'</div><small>Vertrauen · '+trust+' % · Stimmung · '+mood+' %</small></div></div>'
  const say=text=>'<p class="briefing-quote">„'+text+'“</p>'
  const choice=(label,id,off=false)=>button(label,'briefing:'+id,off)
  const {intro,door,chain}=briefingLines
  const voice=w.serial+2*w.trait+b.count
  if(v.phase==='knock') {
    const retry=b.deferred===v.key
    return '<div class="briefing-knock">Klopf, klopf!</div>'+header+say(door[retry&&b.last===w.serial?4:voice%4])+
      group(choice('Reinlassen','admit'),retry?'':choice('Später','later'),choice('Abwimmeln','dismiss'))
  }

  // Show the very same cause on the shop floor without unpausing or dismissing the report.
  const topic=briefingTopics(s).find(t=>t.key===v.key)
  if(!topic) return header+choice('Zurück','resolved')
  const {report,kind,blocked}=topic
  const root=report?.primary,lines=briefingLines[kind]
  if(decisionDesk.classList.contains('show-floor')) {
    return row('Engpass',root.reason)+group(choice('Zurück','back'))
  }
  const show=report?choice('Zeig mir das!','show'):''
  if(v.phase==='talk') {
    const greeting=trust<40||mood<35?4:w.goodwill>0&&voice%2?5:voice%4
    let reportText=(root?.part&&blocked?'':say(intro[greeting]))+say(lines[0])
    if(root?.part) {
      if(blocked) reportText+=say(chain[1])
      reportText+=say(chain[0])
    }
    return header+reportText+briefingFacts(s,topic)+
      '<div class="briefing-next">'+group(choice('Was schlägst du vor?','advice'),show)+'</div>'
  }
  const tail=b.bonuses>=2&&b.count%3===0?2:w.ability<2?3:4+voice%4
  const remedy=kind==='credit'&&blocked?say(briefingLines.road[1]):''
  return header+remedy+say(lines[1])+say(chain[tail])+row('Kasse',unitMark(s.money))+
    group(choice('Danke für den Hinweis!','thanks'),show)+
    group(choice('Prämie · 5 M','five',s.money<5),choice('Prämie · 20 M','twenty',s.money<20))+
    group(choice('Dafür bezahle ich Sie schließlich.','duty'),choice('RAUS!','out'))
}

function handleBriefing(s,action) {
  const v=pendingBriefing(s)
  if(!hasControl||!v||waitingFor!==v) return
  const win=$('#win-briefing')
  if(action==='resolved') {
    endBriefing(s,5)
  } else if(action==='show'||action==='back') {
    decisionDesk.classList.toggle('show-floor',action==='show')
    readPressure(s)
  } else {
    if(!answerBriefing(s,action)) return

    // A parting remark doubles as a shortcut to the proposed remedy.
    if(v.phase==='return'&&action!=='later') {
      const w=briefingWorker(s,v),[kind,id]=v.key.split('-')
      const positive=briefingResponses[action]>0
      const replies=action==='thanks'?briefingLines.thanked:positive?briefingLines.grateful:briefingLines.snubbed
      const targets={cash:'bank',credit:'bank',wear:'press'+id,
        air:'overlays',heat:'overlays',shift:'shift',patent:'patents',make:'parts',staff:'crew',delivery:'market'}
      const reply=replies[(w.serial+s.briefings.count)%replies.length]
      announce(s,w.name+' · „'+reply+'“',positive?'success':'info',targets[kind]||'constraints','briefing')
    }
    saveLocal('resume')
  }
  win.querySelector('.content').scrollTop=0
  sceneDirty=true
  updateUI(true)
  if(action==='show'||action==='back') frameMachine(s,true)
}
