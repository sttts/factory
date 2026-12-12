'use strict'

// Colleagues remember one concrete request. A second question cannot reset the response deadline.
const concerns={
  hours:{open:s=>s.hours>8,panel:'shift',text:'Nach acht Stunden sehe ich jede Dose doppelt. Verkaufen können wir sie trotzdem nur einmal.'},
  wage:{open:s=>s.wage<100,panel:'shift',text:'Die Miete steigt. Mein Lohn übt noch den Aufstieg.'},
  smoke:{open:(s,w)=>w.trait===2&&s.smoking==='Verbot',panel:'shift',text:'Die Presse darf qualmen. Ich hätte gern wenigstens den Hof.'},
  air:{open:s=>s.fumes>15||uncovered(s).length>0||airPeak(s,0).peak>=coughLevel,panel:'overlays',view:'Abluft',text:'An der Uhr erkenne ich die Schicht. Wenn ich sie sehe. Wir brauchen eine Absaugung.'},
  heat:{open:s=>airPeak(s,1).peak>=sweatLevel,panel:'overlays',view:'Hitze',text:'Heute gibt’s Spiegelei auf der Presse. Können wir das Tempo drosseln oder die heiße Luft absaugen?'},
  crossing:{open:s=>protection(s)<3,panel:'blueprint',text:'Der Stapler hat Vorfahrt. Meine Zehen hätten gern drei Zaunfelder am Stück.'},
  traffic:{open:s=>s.doors.size===1&&!s.gaps?.length&&s.talks,panel:'blueprint',text:'Am Durchgang höre ich jede Pointe zweimal. Eine zweite Tür oder versetzte Pausen würden helfen.'},
  first:{open:s=>s.presses[0].health<40,panel:'press0',text:'Die Bodenpresse klappert im Takt. Noch. Ich würde sie heute warten.'},
  second:{open:s=>s.presses[1].health<40,panel:'press1',text:'Die Deckelpresse macht ein Geräusch, für das es im Handbuch kein Wort gibt. Zeit für Wartung.'},
  stock:{open:s=>!!s.job&&!s.stock[s.product]&&s.purchase?.product!==s.product&&!railInbound(s,s.product),panel:'market',text:'Das Lager ist wunderbar aufgeräumt. Wenn jetzt noch jemand Material bestellen würde.'},
  rest:{open:s=>!count(s,'seat'),panel:'blueprint',text:'Wie wär’s mit einer Pausenbank? Auf der leeren Kiste steht schon „Versand“.'}
}
function rapport(s,w) {
  const score=n=>Math.max(0,Math.min(100,Math.round(n)))
  const [smog,heat]=workerAir(s,w)
  const exposure=(smog>=coughLevel?8:0)+(heat>=sweatLevel?6:0)
  const mood=score(s.mood-exposure+(s.wage-100)*.3-Math.max(0,s.hours-8)*6-(concerns.smoke.open(s,w)?22:0)-(w.sick?12:0))
  const trust=score(38+Math.min(22,(s.month-w.joined)*2)+(w.trait===1?10:0)+(w.goodwill||0)+(mood-50)*.5)
  return {mood,trust}
}
function followUp(s,w) {
  const r=w.request
  if(!r) return
  const solved=!concerns[r.key].open(s,w)
  if(!solved&&s.month<r.month+3) return
  w.goodwill=Math.max(-28,Math.min(40,(w.goodwill||0)+(solved?12:-6)))
  w.answerMonth=s.month
  w.heard=solved
  delete w.request
}
function askWorker(s,w,topic) {
  followUp(s,w)
  const {trust,mood}=rapport(s,w)
  const reply=(text,panel)=>({text,panel,topic})
  if(w.answerMonth===s.month&&w.heard) return reply('Sie haben sich wirklich darum gekümmert. Das erzähle ich in der Pause.')
  if(trust<30) return reply('Kommt das in meine Akte? Dann läuft alles prima. Ganz prima.')
  const privateLife=['hours','wage','smoke','air','rest']
  const personal=[['first'],['second'],['traffic'],['stock'],['stock'],['stock'],['traffic'],['crossing'],['stock']]
  const shop=[...(personal[w.post??s.posts.indexOf(w.serial)]||[]),'stock','air','first','second','traffic','crossing']
  const topics=topic==='mood'?privateLife:topic==='idea'?['crossing','traffic','rest',...shop]:shop
  const [smog,heat]=workerAir(s,w)
  if(heat>=sweatLevel) topics.unshift('heat')
  if(smog>=coughLevel) topics.unshift('air')
  const key=topics.find(k=>concerns[k].open(s,w))
  if(!key) return reply(topic==='mood'?workerRemark(s,w):'Heute läuft’s. Schauen Sie beim nächsten Auftrag, wo sich die Kisten zuerst stapeln.','production')
  if(trust<40||mood<35) return reply(topic==='mood'?'Fragen Sie mich nach Feierabend. Falls der heute noch kommt.':'Gehen Sie mal eine Runde durch die Halle. Am besten zu Fuß.',topic==='mood'?'shift':'overlays')
  if(!w.request&&w.answerMonth!==s.month) w.request={key,month:s.month}
  const {text,panel,view}=concerns[key]
  return {text,panel,topic,view}
}

let personReply=null
function feedbackPanel(s,w) {
  const {trust,mood}=rapport(s,w)
  const questions=[['work','Wo hakt es?'],['mood','Wie geht’s dir?'],['idea','Was würdest du ändern?']]
  const controls=questions.map(([key,label])=>button(label,'interview:'+key))
  const r=personReply
  let action=''
  if(r?.view) action=button(r.view,'overlay:'+r.view)
  else if(r?.panel==='blueprint') action=button('Konstruktionsmodus','blueprint',!!s.remodel)
  else if(r?.panel) action=link(titles[r.panel],r.panel)
  const air=workerAir(s,w),signs=airSymptoms(air)
  return '<section class="feedback">'+row('Vertrauen',trust+' %')+row('Stimmung',mood+' %')+
    (signs?row(signs,airReading(air)):'')+group(...controls)+(r?'<blockquote>„'+r.text+'“</blockquote>'+action:'')+'</section>'
}
