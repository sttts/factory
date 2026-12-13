'use strict'

// Colleagues remember one concrete request. A second question cannot reset the response deadline.
const concerns={
  hours:{open:s=>s.hours>8,panel:'shift',
    text:'Nach acht Stunden sehe ich jede Dose doppelt. Verkaufen können wir sie trotzdem nur einmal.',
    advice:'Nach acht Stunden ist Feierabend. Dann kriegen Sie morgen wieder zwei wache Augen von mir.'},
  wage:{open:s=>s.wage<100,panel:'shift',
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
  const underpaid=Math.min(15,Math.round(payGap(s,w)*8))
  const notice=w.notice?(w.notice.voluntary?10:25):0
  return staffScore(s.mood-exposure-strain-underpaid-notice+(s.wage-100)*.3-Math.max(0,s.hours-8)*6-
    (concerns.smoke.open(s,w)?22:0)-(w.sick?12:0))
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
function askWorker(s,w,topic,last) {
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
  if(w.answerMonth===s.month&&w.heard) return reply('Sie haben sich wirklich darum gekümmert. Das erzähle ich in der Pause.')
  if(trust<30) return reply('Kommt das in meine Akte? Dann läuft alles prima. Ganz prima.')
  const privateLife=['hours','wage','smoke','air','rest']
  const personal=[['first'],['second'],['traffic'],['bench','stock'],['bench','stock'],['stock'],['traffic'],['crossing'],['stock']]
  const shop=[...(personal[w.post??s.posts.indexOf(w.serial)]||[]),'stock','air','first','second','traffic','crossing']
  const topics=topic==='mood'?privateLife:shop

  // Ask the person in the transcript to put a name to the problem while it is still happening.
  const chat=s.conversations?.find(c=>c.people.some(p=>p.serial===w.serial))
  if(chat&&s.time-chat.time<=MONTH&&topic==='work') {
    const key=scriptRules.get(chat.topic)?.issue||originalIssues[chat.topic]
    if(key==='press') {
      const index=wornPress(s)
      if(index>=0) topics.unshift(index?'second':'first')
    } else if(key) topics.unshift(key)
  }
  const [smog,heat]=workerAir(s,w)
  if(heat>=sweatLevel) topics.unshift('heat')
  if(smog>=coughLevel) topics.unshift('air')
  const key=topics.find(k=>concerns[k].open(s,w))
  if(!key) return reply(topic==='mood'?workerRemark(s,w):'Heute läuft’s. Schauen Sie beim nächsten Auftrag, wo sich die Kisten zuerst stapeln.','production')
  if(trust<40||mood<35) return reply(topic==='mood'?'Fragen Sie mich nach Feierabend. Falls der heute noch kommt.':'Gehen Sie mal eine Runde durch die Halle. Am besten zu Fuß.',topic==='mood'?'shift':'overlays')
  if(!w.request&&w.answerMonth!==s.month) w.request={key,month:s.month}
  return observation(key)
}

let personReply=null
function feedbackPanel(s,w) {
  const {trust,mood}=rapport(s,w)
  const r=personReply
  const questions=[['work','Wo hakt es?'],['mood','Wie geht’s dir?'],['company',r?.idea?'Und sonst?':'Wie findest du die Firma?']]
  const controls=questions.map(([key,label])=>button(label,'interview:'+key))
  const answer=r?.idea?shopScenes.get(r.idea)[0]:r?.text
  const issue=concerns[r?.key]
  const follow='Was schlägst du vor?'
  const context=r?.problem?'<blockquote>„'+r.problem+'“</blockquote>':''
  let action=''
  if(issue&&r.topic!=='idea') action=button(follow,'interview:idea')
  else if(r?.view) action=button(r.view,'overlay:'+r.view)
  else if(issue?.plan) action=button(issue.label,'blueprint:'+issue.plan,!!s.remodel)
  else if(r?.key==='stock') action=button('Einkauf','supplyFor:'+r.product)
  else if(r?.panel) action=link((r.press?'Wartung · ':'')+titles[r.panel],r.panel)
  const response=r?context+'<div class="worker-answer">'+(r.problem?'<b>'+follow+'</b>':'')+
    '<blockquote>„'+answer+'“</blockquote>'+action+'</div>':''
  const air=workerAir(s,w),signs=airSymptoms(air)
  return '<section class="feedback">'+row('Vertrauen',trust+' %')+row('Stimmung',mood+' %')+
    (signs?row(signs,airReading(air)):'')+group(...controls)+response+'</section>'
}

// Keep the selected conversation still while the simulation and the other speakers move on.
let listeningTo=null
function listen(id) {
  listeningTo=id
  openPanel('chats')
}
function chatLines(chat) {
  return shopScenes.get(chat.topic).concat(shopScenes.get(chat.view)||[])
}
function chatButton(s,w) {
  const chat=s.conversations?.find(c=>!w||c.people.some(p=>p.serial===w.serial))
  return chat?button('Werkgespräche','listen:'+chat.id):''
}
function chatPanel(s) {
  const log=s.conversations
  if(!log?.length) return link('Zur Belegschaft','crew')
  const index=Math.max(0,log.findIndex(c=>c.id===listeningTo))
  const chat=log[index],{people}=chat
  const peopleBar=people.map(w=>{
    const tone=moodTone(w.mood)
    const i=s.workers.findIndex(p=>p.serial===w.serial)
    const face=personnelFace(w,s,w.mood)
    const photo=i<0?face:'<button aria-label="Personalakte" data-action="worker:'+i+'">'+face+'</button>'
    return '<div class="chat-person '+tone+'">'+photo+'<div>'+properName(w.name)+' '+staffStars(s.workers[i])+
      '<small>Stimmung · '+w.mood+' %</small></div></div>'
  }).join('')
  const lines=chatLines(chat).map((text,i)=>{
    const side=(i+chat.voice)%2
    const name=properName(people[side].name.split(' ')[0])
    return '<div class="chat-line side-'+side+'">'+name+' <span>'+text+'</span></div>'
  })
  if(chat.view&&chat.topic!=='jam') lines.splice(shopScenes.get(chat.topic).length,0,'<div class="chat-beat" aria-hidden="true">• • •</div>')
  const other=(label,c)=>button(label,'listen:'+(c?.id||chat.id),!c)
  const pager=log.length>1?group(other('Älteres Gespräch',log[index+1]),other('Neueres Gespräch',log[index-1])):''
  const month=Math.floor(chat.time/MONTH)
  const letter=staffLetters.includes(chat.topic)?button('Leserbrief lesen','staffLetter:'+month):''
  return '<div class="chat-place"><span>'+conversationPlaces[chat.place]+'</span><span>'+dateAt(month)+
    '</span></div><div class="chat-pair">'+peopleBar+'</div>'+lines.join('')+chatMemory(chat)+letter+pager
}
