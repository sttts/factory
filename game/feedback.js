'use strict'

// Colleagues remember one concrete request. A second question cannot reset the response deadline.
const concerns={
  hours:{open:s=>s.hours>8,panel:'shift',
    text:'Nach acht Stunden sehe ich jede Dose doppelt. Verkaufen können wir sie trotzdem nur einmal.',
    advice:'Nach acht Stunden ist Feierabend. Dann kriegen Sie morgen wieder zwei wache Augen von mir.'},
  wage:{open:(s,w)=>s.wage<100&&!(w?.lastRaise?.month>s.month-12),panel:'pay',
    text:'Die Miete steigt. Mein Lohn übt noch den Aufstieg.',
    advice:'Heben Sie den Lohn wieder auf den vollen Satz. Mein Vermieter nimmt auch keine 90 Prozent.'},
  smoke:{open:(s,w)=>w.trait===2&&s.smoking==='Verbot',panel:'shift',
    text:'Die Presse darf qualmen. Ich werde dafür ermahnt.',
    advice:'Erlauben Sie das Rauchen im Hof. Dann bleibt der Qualm wenigstens draußen.'},
  air:{open:s=>s.fumes>15||uncovered(s).length>0||airPeak(s,0).peak>=coughLevel,panel:'overlays',view:'Abluft',
    text:'An der Uhr erkenne ich die Schicht. Wenn ich sie sehe.',
    advice:'Wir brauchen eine Absaugung.'},
  heat:{open:s=>airPeak(s,1).peak>=sweatLevel,panel:'overlays',view:'Hitze',
    text:'Heute gibt’s Spiegelei auf der Presse.',
    advice:'Können wir das Tempo drosseln oder die heiße Luft absaugen?'},
  crossing:{open:s=>protection(s)<3,panel:'blueprint',plan:'fence',label:'Zaun planen',
    text:'Gestern hat der Stapler meine Stiefel geputzt. Ich stand noch drin.',
    advice:'Drei Zaunfelder am Stück neben der Staplerspur. Dann behalte ich alle zehn Zehen.'},
  traffic:{open:s=>s.doors.size===1&&!s.gaps?.length&&s.talks,panel:'blueprint',plan:'door',label:'Durchgang planen',
    text:'Am Durchgang höre ich jede Pointe zweimal.',
    advice:'Eine zweite Tür oder versetzte Pausen würden helfen.'},
  first:{open:s=>!s.presses[0].removed&&s.presses[0].health<40,panel:'press0',
    text:'Die Bodenpresse klappert im Takt. Noch.',
    advice:'Warten Sie die Bodenpresse heute noch. Sonst bestimmt sie morgen selbst, wann Pause ist.'},
  second:{open:s=>!s.presses[1].removed&&s.presses[1].health<40,panel:'press1',
    text:'Die Deckelpresse macht ein Geräusch, für das es im Handbuch kein Wort gibt.',
    advice:'Lassen Sie die Deckelpresse jetzt warten. Noch hört man, wo es klappert.'},
  stock:{open:s=>!!s.job&&!s.stock[s.product]&&s.purchase?.product!==s.product&&!railInbound(s,s.product),panel:'market',
    text:'Im Lager kann ich jetzt bis zur Rückwand sehen. Das Material ist alle.',
    advice:'Bestellen Sie das Material für den laufenden Auftrag. Ich würde zuerst auf den Liefertermin schauen.'},
  rest:{open:s=>!count(s,'seat'),panel:'blueprint',plan:'seat',label:'Pausenbank planen',
    text:'Meine Sitzgelegenheit hat gerade den Hof verlassen. Auf dem Lkw.',
    advice:'Eine Pausenbank, bitte. Auf die nächste Kiste setzen wir uns erst nach dem Versandtermin.'},
  bench:{open:s=>s.objects.some(o=>o.type==='press'&&!o.lineId&&!(o.buildUntil>s.time))&&!s.objects.some(o=>o.type==='bench'&&!o.lineId),panel:'blueprint',plan:'bench',label:'Packtisch planen',
    text:'Die Zusatzpresse steht bereit. Zum Einpacken fehlt uns der Tisch.',
    advice:'Stellen Sie einen Packtisch neben die Zusatzpresse. Dann können wir die neue Linie einrichten.'},
  meal:{open:(s,w)=>lunchWitness(s,w)&&s.missedMeal.resolved===undefined,panel:'shift',
    text:'Der Lkw kam nach Küchenschluss.',
    advice:'Versetzen Sie die Pausen, dann kann das Lager die Rampe ablösen.'}
}

// Conversations, the personnel file and the moving crew all use the same individual score.
function moodTone(mood) {
  return mood<42?'bad':mood<70?'mixed':'good'
}
function moodExpression(mood) {
  return mood<25?3:mood<42?2:mood<60?1:0
}
const staffScore=n=>Math.max(0,Math.min(100,Math.round(n)))
function workerMood(s,w,[smog,heat]=workerAir(s,w)) {
  const exposure=(smog>=coughLevel?8:0)+(heat>=sweatLevel?6:0)
  const burden=teamBurden(s,w)
  const strain=burden?.kind==='relief'?20:burden?12:0
  const underpaid=payMoodLoss(s,w)
  const notice=w.notice?(w.notice.voluntary?10:25):0
  const response=w.payRefused>s.month-3?-3:w.lastRaise?.month>s.month-3?3:0
  return staffScore(s.mood+response-exposure-strain-underpaid-notice+(s.wage-100)*.3-Math.max(0,s.hours-8)*6-
    (concerns.smoke.open(s,w)?22:0)-(w.sick?12:0)-(w.transferLoss||0))
}
function rapport(s,w) {
  const mood=workerMood(s,w)
  const trust=staffScore(38+Math.min(22,(s.month-w.joined)*2)+(w.trait===1?10:0)+(w.goodwill||0)+(mood-50)*.5)
  return {mood,trust}
}
function followUp(s,w) {
  const r=w.request
  if(!r) return
  const solved=!concerns[r.key].open(s,w)
  if(!solved&&s.month<r.month+3) return
  w.goodwill=Math.max(-28,Math.min(40,(w.goodwill||0)+(solved?12:-6)))
  w.answerMonth=s.month
  w.answerKey=r.key
  w.heard=solved
  delete w.request
}

const workerReviewDays=2*MONTH
function workerFloorScope(s,w) {
  if(w.plantId) return
  const duty=maps.get(s)?.duties?.get(w.serial)
  const owner=duty?.owner||w
  const post=owner.post>=0?owner.post:s.posts.indexOf(owner.serial)
  const trade=department(owner)
  const route=shiftTrade(w)==='Transport'?cartLine(w):null
  const line=duty?.bench?duty.bench.lineId??0:route??owner.lineId??(post>=0?0:null)
  const assigned=owner.department&&s.objects.find(o=>-cell(o.x,o.y)===owner.department.receiver&&o.type===owner.department.type)
  const member=line>0&&s.lines.find(l=>l.id===line)
  const press=member?lineMachine(s,line):s.finishRun?activeFinisher(s):s.presses[post]
  const table=member?lineBench(s,line):s.fittings[post-2]
  let stations=[]
  if(duty?.bench||assigned) stations=[duty?.bench||assigned]
  else if(member) stations=trade==='Transport'?[press,table]:[trade==='Verpackung'?table:press]
  else if(line===0) {
    if(route===0||post===2) stations=['cart']
    else if(post<2&&post>=0) stations=[press]
    else if(post===3||post===4) stations=[table,'pack']
    else if(post===5||post===8) stations=['warehouse','feed']
    else if(post===6||post===7) stations=['lift']
  }
  const keys=new Set(stations.filter(Boolean).map(o=>floorKey(s,o)))
  if(keys.size) return {line,keys,post}
}

function workerSupplyScope(scope,id) {
  return id.startsWith('stock:')&&(scope.keys.has('warehouse')||scope.keys.has('feed'))
}
function workerFloorPlace(scope) {
  return [scope.line??-1,...scope.keys].join('/')
}
function workerFloorHistory(s,w,scope,match=()=>true) {
  const here=id=>scope.keys.has(id)||workerSupplyScope(scope,id)
  const includes=e=>match(e)&&(here(e.id)||e.places.some(p=>here(p[0]))||scope.line!=null&&e.witness===w.serial)
  return floorReview(s,null,false,workerReviewDays,scope.line??-1,{includes,calendar:true})
    .filter(row=>row.time>=secondsPerDay)
}
function workerFloorReport(s,w,previous) {
  const scope=workerFloorScope(s,w)
  if(!scope) return
  const place=workerFloorPlace(scope)
  if(previous&&previous.place!==place) return
  const same=(a,b)=>a.id===b.id&&a.product===b.product
  const sameFault=(r,e)=>same(r,e)&&(r.kind===e.cause||
    e.cause==='door'&&['road','traffic'].includes(r.kind)||
    r.id.startsWith('stock:')&&['delivery','material'].includes(e.cause))
  const here=id=>scope.keys.has(id)||workerSupplyScope(scope,id)
  const {ranked}=productionDiagnosis(s)
  const live=ranked.filter(r=>r.level!=='opportunity'&&(scope.line==null||r.lines.has(scope.line))&&
    (r.workers.has(w.serial)||here(floorKey(s,r.target))||[...r.effects.keys()].some(o=>here(floorKey(s,o)))))
  const remembered=workerFloorHistory(s,w,scope)
  const urgent=live.find(r=>r.level==='fault'&&['stop','repair'].includes(r.kind))
  const repeated=remembered.find(row=>live.some(r=>r.level==='fault'&&sameFault(r,row.scene)))
  const prior=previous&&{id:previous.ref,product:previous.product,cause:previous.cause}
  const active=prior?live.find(r=>sameFault(r,prior)):
    urgent||(repeated&&live.find(r=>sameFault(r,repeated.scene)))||live[0]
  const past=active?remembered.find(row=>sameFault(active,row.scene)):
    prior?remembered.find(row=>same(row.scene,prior)&&row.scene.cause===prior.cause):remembered[0]
  const scene=past?.scene
  if(!active&&!scene) return previous&&{...previous,scene:undefined,time:0}
  const source=active||scene
  const id=active?floorKey(s,active.target):scene.places[0][0]
  const role=scene?.places.find(p=>here(p[0]))?.[1]||'cause'
  return {active,scene,role,id,ref:source.id,product:source.product,time:past?.time||0,scope:scope.line??-1,place}
}

function workerFloorTip(s,report) {
  const {active:r,id,scene,product,ref,scope}=report
  // Follow-up links only open the existing place to inspect or decide.
  const machine=(o,label='Maschine ansehen')=>[label,'deskMachine:'+shiftKey(s,o)]
  if(!r) {
    const o=s.presses.find(p=>floorKey(s,p)===id)||s.objects.find(p=>floorKey(s,p)===id)
    if(o&&(o.service||s.lines.find(l=>l.id===o.lineId)?.service))
      return {text:'Die Wartung läuft schon. Danach schauen wir noch einmal.',action:machine(o)}
    if(ref.startsWith('stock:')&&nextSupply(s,product))
      return {text:'Die Lieferung ist schon unterwegs. Im Einkauf steht, wann sie ankommt.',action:['Einkauf','supplyFor:'+product]}
    return {text:scene?'Im Moment hält uns das nicht mehr auf. Im Rückblick steht, wann es passiert ist.':'Das hat sich inzwischen erledigt.',
      action:scene?['Rückblick öffnen','deskCause:'+scope+'/'+scene.id+'/quarter/'+scene.cause+'/'+scene.product]:undefined}
  }
  if(r.id.startsWith('stock:')) {
    const stock=stockForecast(s,product),incoming=r.incoming||nextSupply(s,product)
    const {missing}=purchaseWindow(s,stock)
    const text=incoming?deliveryNote(stock,incoming,missing):s.receipt?.product===product?
      'Die Lieferung ist da. Erst einlagern, dann weiterproduzieren.':'Prüfen Sie im Einkauf den fehlenden Vorrat und den nächsten Liefertermin.'
    return {text,action:['Einkauf','supplyFor:'+product],arrival:incoming?.left}
  }
  if(['road','traffic'].includes(r.kind)) {
    const text=r.stage==='cart'&&s.chatting&&s.cart.stopped?'Versetzte Pausen halten den Durchgang frei.':
      'Schauen Sie sich die blockierte Stelle an. Wenn der Weg wieder frei ist, kann ich weiterarbeiten.'
    return {text,action:['Engpässe','problem:'+r.id]}
  }
  const target=typeof r.target==='object'&&r.target
  if(target&&['repair','wear'].includes(r.kind)) return {text:target.service||r.line?.service?
    'Die Wartung läuft schon. Danach schauen wir noch einmal.':'Prüfen Sie an der Maschine, wann wir sie warten können.',action:machine(target)}
  if(r.kind==='staff'||r.kind==='overload') return {text:'Im Personaleinsatz sehen Sie, wer hier aushelfen kann und welche Stelle frei ist.',
    action:[s.lines.length?'Personaleinsatz':'Belegschaft','panel:'+(s.lines.length?'staffing':'crew')]}
  if(r.part) return {text:'Prüfen Sie in der Vorfertigung zuerst den Zulauf für dieses Teil.',action:['Vorfertigung','component:'+r.part]}
  if(r.stage==='lift') return {text:'Im Versand sehen Sie, welche Ladung festhängt und was noch abgeholt werden muss.',action:['Versand','panel:shipping']}
  if(r.kind==='busy'&&r.stage==='cart') return {
    text:'Der Wagen kommt mit dem Abholen nicht hinterher. Prüfen Sie Auslastung und Strecke, bevor wir schneller fertigen.',
    action:r.line?['Engpässe','problem:'+r.id]:['Teilewagen','panel:cart']}
  if(r.kind==='busy'&&r.stage==='pack') {
    const choice=remedyOffers(s,r).find(o=>!o.blocked&&o.gain>0&&o.tech===undefined)
    return {text:choice?.note||'Erst den Packtisch entlasten. Eine schnellere Fertigung würde hier nur den Stapel vergrößern.',
      action:target?machine(target,'Packtisch'):['Packtisch','panel:table0']}
  }
  return {text:'Schauen Sie zuerst nach, was an dieser Stelle fehlt.',action:['Engpässe','problem:'+r.id]}
}

function askWorker(s,w,topic,last) {
  const answer=workerAnswer(s,w,topic,last)
  if(!answer||topic!=='work'&&!(topic==='idea'&&last?.topic==='work')) return answer
  const variant=topic==='idea'?last.variant:last?.serial===w.serial&&last.variant!=null?(last.variant+1)%10:w.serial%10
  return {...answer,serial:w.serial,variant,contextVoice:topic==='idea'?last.voice:undefined,
    voice:topic==='idea'?'tip':answer.voice||'report'}
}

function workerAnswer(s,w,topic,last) {
  followUp(s,w)
  const {trust,mood}=rapport(s,w)
  const reply=(text,panel)=>({text,panel,topic})
  const observation=key=>{
    const {text,panel,view}=concerns[key]
    const press=key==='first'?s.presses[0]:key==='second'?s.presses[1]:null
    const problem=press?.operation?press.name+' · Das klingt gar nicht gut.':text
    return {...reply(problem,panel),key,view,press,serial:w.serial,product:s.product}
  }

  // Follow the same observation even if a different problem became more urgent in the meantime.
  if(topic==='idea') {
    if(last?.floor&&last.serial===w.serial&&last.topic==='work') {
      const report=workerFloorReport(s,w,last.floor)
      const tip=report?workerFloorTip(s,report):{text:'Das hat sich inzwischen erledigt.'}
      const floor=report?.scene&&!report.active?{...last.floor,cause:report.scene.cause}:last.floor
      return {...last,topic,floor,problem:last.text,stale:!report?.active&&!report?.scene,...tip}
    }
    if(!last?.key||last.serial!==w.serial||last.topic==='idea') return
    const issue=concerns[last.key]
    if(!issue.open(s,w)||last.key==='stock'&&s.product!==last.product) return reply('Das hat sich inzwischen erledigt.')
    const advice=last.press?.service?'Wartung läuft':last.press?.operation?'Zeit für eine Wartung.':issue.advice
    return {...last,topic,problem:last.text,text:advice}
  }
  if(topic==='company') {
    const ideas=staffViews(s,w,{trust,mood})
    const previous=ideas.indexOf(last?.idea)
    const idea=ideas[(previous+1)%ideas.length]
    return {topic,idea}
  }
  if(topic==='work'&&lunchWitness(s,w)&&trust>=40) {
    if(s.missedMeal.resolved!==undefined) return reply('Seit die Pausen versetzt sind, löst das Lager die Rampe ab. Der Teller kommt warm an.')
    return observation('meal')
  }
  if(trust<30) return reply('Kommt das in meine Akte? Dann läuft alles prima. Ganz prima.')
  if(topic==='work'&&w.plantId) return reply('Ich arbeite in einem anderen Werk. Hier kann ich das nicht beurteilen.')
  if(topic==='work'&&trust>=40&&mood>=35) {
    const report=workerFloorReport(s,w)
    if(report) {
      const {active,scene,role,id,ref,product,time,scope,place}=report
      const text=!active?'Das hat uns zuletzt am längsten aufgehalten. Im Moment läuft es an der Stelle wieder.':
        active.level==='risk'?'Hier zeichnet sich ein Problem ab.':'Das bremst uns bei der Arbeit.'
      const reason=active?.reason||({door:'Durchgang blockiert',road:'Wartet auf freien Weg',traffic:'Wartet auf freien Weg',
        repair:'Defekt',staff:'Personal fehlt',overload:'Personal am Limit',material:'Material fehlt',
        delivery:'Wartet auf Lieferung'}[scene.cause]||'Engpass')
      const voice=!active?'past':active.level==='risk'?'risk':'active'
      return {topic,serial:w.serial,text,voice,floor:{id,ref,product,time,reason,scene,role,scope,place,cause:active?.kind||scene.cause}}
    }
  }
  if(w.answerMonth===s.month&&w.heard) return reply('Sie haben sich wirklich darum gekümmert. Das erzähle ich in der Pause.')
  const privateLife=['hours','wage','smoke','air','rest']
  const scope=workerFloorScope(s,w),post=scope?.post
  const topics=topic==='mood'?privateLife:scope?.line===0?
    (scope.keys.has('press:0')?['first']:scope.keys.has('press:1')?['second']:post===3||post===4?['bench']:post===5||post===8?['stock']:[]):[]
  const [smog,heat]=workerAir(s,w)
  if(heat>=sweatLevel) topics.unshift('heat')
  if(smog>=coughLevel) topics.unshift('air')
  const key=topics.find(k=>concerns[k].open(s,w))
  if(!key) return topic==='mood'?reply(workerRemark(s,w)):
    {...reply('In meinem Bereich ist mir gerade kein Engpass aufgefallen.'),voice:'quiet'}
  if(trust<40||mood<35) return reply(topic==='mood'?'Fragen Sie mich nach Feierabend. Falls der heute noch kommt.':'Gehen Sie mal eine Runde durch die Halle. Am besten zu Fuß.',topic==='mood'?'shift':'overlays')
  if(!w.request&&w.answerMonth!==s.month) w.request={key,month:s.month}
  return observation(key)
}

function workerFloorEvidence(s,r) {
  if(!r.floor||r.stale&&r.arrival==null) return ''
  const {id,reason,time}=r.floor
  const where=id==='plant'?'Werk':reviewStation(s,id)
  const label=tr(where),cause=tr(reason)
  const measured=time===secondsPerDay?tr('1 Tag'):deskDays(time)
  const duration=time?'<br>'+tr('Letzte 60 Spieltage')+' · '+tr('{0} gebremst').replace('{0}',measured):''
  const status=r.voice==='past'?'<br>'+tr('Zurzeit kein Stillstand'):''
  const arrival=r.arrival!=null?'<br>'+tr('Unterwegs')+' · '+dealClock(r.arrival):''
  return '<p class="worker-evidence" translate="no"><b>'+label+'</b>'+(cause===label?'':' · '+cause)+duration+status+arrival+'</p>'
}

// A reply can outlive its evidence while the window stays open.
function currentWorkerReply(s,w,r) {
  if(!(r?.voice==='past'||r?.action?.[1].startsWith('deskCause:'))) return r
  const scope=w&&workerFloorScope(s,w)
  const {place,ref,cause,product}=r.floor
  if(scope&&workerFloorPlace(scope)===place&&
      workerFloorHistory(s,w,scope,e=>e.id===ref&&e.cause===cause&&e.product===product).length) return r
  return {...r,voice:'tip',text:'Das hat sich inzwischen erledigt.',stale:true,action:undefined}
}

function feedbackPanel(s,w,r,showMood) {
  r=currentWorkerReply(s,w,r)
  const {trust,mood}=rapport(s,w)
  const questions=[['work','Wo hakt es?'],['mood','Wie geht’s dir?'],['company',r?.idea?'Und sonst?':'Wie findest du die Firma?']]
  const controls=questions.map(([key,label])=>button(label,'interview:'+key))
  const answer=r?.idea?shopScenes.get(r.idea)[0]:r?.text
  const issue=concerns[r?.key]
  const follow='Was schlägst du vor?'
  const where=r?.floor?r.floor.id==='plant'?'Werk':reviewStation(s,r.floor.id):
    r?.press?.name||(issue?.plan?buildables[issue.plan]?.[0]:r?.panel&&titles[r.panel])
  const reason=r?.floor?.reason||({first:'Wartung nötig',second:'Wartung nötig',stock:'Material fehlt',
    bench:'Packtisch fehlt',air:'Abgase',heat:'Hitze'}[r?.key])
  const quote=(text,voice,destination)=>{
    const resolved=voice==='tip'&&r.stale&&!destination
    const placed=r.variant!=null&&(voice==='quiet'||resolved||destination||where&&reason&&voice)
    const line=placed?workerCoreSpeech(resolved?'resolved':voice,r.variant,destination||where,reason):
      tr('„{0}“').replace('{0}',()=>workerSpeech(text,voice,r.variant))
    return '<blockquote translate="no">'+line+'</blockquote>'
  }
  const context=r?.problem?quote(r.problem,r.contextVoice):''
  let action='',destination=''
  if((issue||r?.floor)&&r.topic!=='idea'&&!r.stale) action=button(follow,'interview:idea')
  else {
    const next=r?.action||(r?.view?[r.view,'overlay:'+r.view]:issue?.plan?[issue.label,'blueprint:'+issue.plan,!!s.remodel]:
      r?.key==='stock'?['Einkauf','supplyFor:'+r.product]:r?.panel?[(r.press?'Wartung · ':'')+titles[r.panel],'panel:'+r.panel]:null)
    if(next) {
      action=button(...next)
      if(r.variant!=null&&r.topic==='idea') destination=issue?.plan?'Bauen':next[1].startsWith('deskCause:')?'Rückblick':next[0]
    }
  }
  const detail=destination?'<p>'+answer+'</p>':''
  const response=r?context+'<div class="worker-answer">'+(r.problem?'<b>'+follow+'</b>':'')+
    quote(answer,r.voice,destination)+detail+workerFloorEvidence(s,r)+action+'</div>':''
  const air=workerAir(s,w),signs=airSymptoms(air)
  return '<section class="feedback">'+row('Vertrauen',trust+' %')+(showMood?row('Stimmung',mood+' %'):'')+
    (signs?row(signs,airReading(air)):'')+group(...controls)+response+'</section>'
}
