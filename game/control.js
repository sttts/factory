'use strict'

const controlLessons={
   release:[
     ['Jede Station arbeitet weiter, solange im nächsten Puffer noch Platz ist.',
      'Die Presse hat jeden Platz belegt. Wenn sie jetzt noch die Miete zahlt, bin ich zufrieden.',
      'Nach jedem Stück prüft die Maschine, ob sie das nächste noch unterbringen kann. Was der Packtisch gerade braucht, spielt dabei keine Rolle.',
      'Bei Nachfrage ist sofort Ware da. Läuft eine Station voraus, bindet ihr Vorrat Platz und Geld.'],
     ['Bei acht Plätzen darf die Maschine bis einschließlich vier belegten Plätzen nachlegen.',
      'Vier Kisten im Regal, eine im Anmarsch. Unser Lagerist zählt die fünfte bereits mit. Er lernt aus Erfahrung.',
      'Vor jedem Start zählen fertige Teile und bereits zugesagte Lieferungen. Ist höchstens die Hälfte belegt, darf die nächste Arbeit beginnen.',
      'Das hält Plätze frei. Bei langen Wegen kann der Rest verbraucht sein, bevor Ersatz kommt.'],
     ['Ein Startlos füllt den Puffer. Danach gibt jede Entnahme genau den verbrauchten Bedarf frei.',
      'Zwei raus, zwei nachbestellt. Selbst unser Pförtner ist beeindruckt. Der zählt sonst nur rein.',
      'Nimmt der Abnehmer zwei Teile, darf sein Lieferant zwei ersetzen. Jedes Glied der Kette reagiert auf seinen direkten Nachbarn.',
      'So wächst der Vorrat langsamer. Eine verspätete Lieferung kann den nächsten Arbeitsplatz trotzdem anhalten.'],
     ['Drum-Buffer-Rope',
      'Tag acht steht im Plan. Ich habe ihn rückwärts gelesen, Chef. Jetzt wissen wir sogar, wann wir anfangen müssen.',
      'Die Trommel (Drum) ist der Plan am Taktgeber. Im Beispiel ist die Arbeit dort für Tag 8 vorgesehen. Der Puffer (Buffer) schützt den Termin vor Verspätungen.',
      'Das Seil (Rope) meldet den Starttermin zurück. Für Vorbereitung und Transport brauchen wir hier einen Tag.']
   ],
   loads:[
     ['Schon eine lieferbare Einheit genügt. Was zusätzlich mitpasst, fährt mit.',
      'Ein einziges Stück bekommt heute einen eigenen Chauffeur. Gestern war er noch ein Kleinteil.',
      'Der Wagen darf los, sobald ein vollständiger Satz bereitliegt und das Ziel Platz hat. Er lädt so viel wie möglich.',
      'Das erste Stück kommt früh an. Viele kleine Fahrten kosten Zeit, die dem Springer anderswo fehlt.'],
     ['Ab einer halben Ladung darf der Wagen fahren. Bei sechs Plätzen genügen drei.',
      'Die ersten drei haben eine Fahrkarte. Die anderen dürfen mit, wenn sie sich beeilen.',
      'Die halbe Ladung ist die Untergrenze. Stehen fünf Stück für sechs Plätze bereit, nimmt der Wagen alle fünf mit.',
      'Weniger Leerraum als bei Sofortfahrten. Wenn nur zwei bereitliegen, wartet der Abnehmer trotzdem.'],
     ['Erst die volle Ladung gibt die Fahrt frei. Der letzte Rest eines Loses darf immer mit.',
      'Am Platz für die sechste Kiste fehlt es nicht, Chef. Es fehlt an der sechsten Kiste.',
      'Der Wagen sammelt eine ganze Ladung. Vor Abfahrt muss am Ziel dafür auch Platz sein. Solange etwas fehlt, kann der Springer andere Fahrten erledigen.',
      'Volle Wagen sparen Wege. Geht dem Abnehmer vorher die Arbeit aus, kostet ihn das Warten Produktionszeit.'],
     ['Der Wagen sammelt, solange die nächste Lieferung rechtzeitig ankommen kann.',
      'Unser Fahrer kennt jetzt den Unterschied zwischen einer vollen Ladung und einem leeren Packtisch.',
      'Vergleiche den Vorrat am Ziel mit der Zeit bis zur vollen Ladung plus Fahrzeit. Droht vorher Leerlauf, darf der Wagen mitnehmen, was schon bereitliegt.',
      'Das schützt den Abnehmer vor einer Versorgungslücke. Dafür muss der Wagen gelegentlich zweimal fahren.']
   ],
   floater:[
     ['Der Springer fährt zuerst dorthin, wo eine mögliche Abholung am längsten wartet.',
      'Die Ware zieht eine Nummer, Chef. Der Fahrer darf sein Geburtsdatum für sich behalten.',
      'Die Uhr startet, sobald die Laderegel erfüllt und am Ziel Platz ist. Von den möglichen Fahrten gewinnt die mit der längsten Wartezeit.',
      'Das Blech wartet vier Tage, die Rahmen zwei. Also holt Else zuerst das Blech, obwohl der Weg länger ist.'],
     ['Unter allen möglichen Abholungen gewinnt der kürzeste begehbare Weg zum Abholort.',
      'Else spart fünf Felder. Ob die Kollegen am anderen Ende auch Zeit sparen, ist eine andere Frage.',
      'Verglichen wird der Weg vom jetzigen Standort zur Abholung. Wer noch nicht genug Ware hat oder nicht abladen kann, scheidet vorher aus.',
      'Drei Felder zu den Rahmen statt acht zum Blech. Das spart Laufzeit, kann aber lange Wege immer weiter nach hinten schieben.'],
     ['Die Fahrt, die drohenden Stillstand am Engpass verhindert, hat Vorrang.',
      'Der eiligste Auftrag darf vordrängeln. Seine Kisten muss er trotzdem mitbringen.',
      'Der Springer prüft zuerst, ob er den Engpass versorgen oder dessen volle Ausgabe räumen kann. Die Laderegel und der Platz am Ziel gelten weiter.',
      'Kann er dort noch nichts abholen, fährt er zur am längsten wartenden möglichen Abholung. Danach prüft er erneut.']
   ]
 }

function shipmentDial(value,scale,id) {
   const reading=meterNumber(value)
   const angle=n=>-116+n*232/scale
   const marks=Array.from({length:31},(_,i)=>{
      const major=i%5===0,a=angle(i*scale/30)
      const x=i===0?29:i===30?75:52,y=i===15?31:56
      return '<path d="M52 7.7v'+(major?7:3.4)+'" transform="rotate('+a+' 52 51)" stroke="#173b44" stroke-width="'+(major?1.9:1)+'"/>'+
        (i%15===0?'<text x="'+x+'" y="'+y+'">'+(i*scale/30)+'</text>':'')
   }).join('')
   return '<svg class="shipment-dial" viewBox="0 0 104 86" aria-hidden="true">'+
    '<defs><linearGradient id="'+id+'Chrome" x2="0" y2="1"><stop stop-color="#fff5c3"/><stop offset=".34" stop-color="#ba8139"/><stop offset=".56" stop-color="#fff2b0"/><stop offset="1" stop-color="#946227"/></linearGradient><linearGradient id="'+id+'Face" x2="0" y2="1"><stop stop-color="#f8ffed"/><stop offset=".74" stop-color="#ffe9b2"/><stop offset="1" stop-color="#e6c286"/></linearGradient></defs>'+
    '<path d="M12 82A50 50 0 1 1 92 82Z" fill="url(#'+id+'Chrome)" stroke="#633918" stroke-width="2"/>'+
    '<path d="M14 78A46 46 0 1 1 90 78Z" fill="url(#'+id+'Face)" stroke="#273d3f" stroke-width="1.6"/>'+
    '<g fill="#183c42" font-family="Arial,sans-serif" text-anchor="middle" font-weight="bold" font-size="'+(scale>=100?11:14)+'">'+marks+'</g>'+
    (value==null?'':'<g transform="rotate('+angle(value)+' 52 51)"><path d="M52 10L55 52L52 58L49 52Z" fill="#c04423" stroke="#772312" stroke-width=".9"/><path d="M52 13L52 48" stroke="#ffb965" stroke-width=".85"/></g>')+
    '<circle cx="52" cy="51" r="5" fill="#164355" stroke="#69391f"/><circle cx="52" cy="51" r="2" fill="#f3bd68"/>'+
    '<rect x="23" y="59" width="58" height="22" rx="3" fill="#113e46" stroke="#bc843c" stroke-width="1.6"/><text x="52" y="76" font-family="monospace" font-size="'+Math.min(21,83/reading.length)+'" font-weight="bold" text-anchor="middle" fill="#fff5d6">'+reading+'</text></svg>'
}

const controlTabs={
  release:['Fertigung','Wann darf die Linie neue Arbeit starten?',productionModes],
  loads:['Abholung','Ab welcher Ladung fahren die Wagen dieser Linie?',pickupRules],
  floater:['Springer','Welche Fahrt hat Vorrang?',visitRules]
}
function controlButton(key,text,on,extra='') {
  return '<button data-action="lineControl:'+key+'"'+(on==null?'':' aria-pressed="'+on+'"')+extra+'>'+
    (on?'✓ ':'')+text+'</button>'
}

function controlGauge(s,line,g,win) {
  return '<div class="tempo"><div class="gauge-heading"><span>'+tr('Versand')+' · '+tr('Stück / Monat')+'</span>'+
    controlButton('locate','◆ '+tr('Engpass')+' · '+(g.estimated?'≈ ':'')+meterTitle(g.pace))+'</div>'+
    lineInstruments(win,dispatchHistory(s,line),tr('Versand'))+'</div>'
}

// Keep the latest month on the dial while inspecting earlier points on the curve.
function lineInstruments(win,h,label) {
  win.lineHistory=h
  h.coverage??=h.points.map((_,i)=>Math.max(0,Math.min(MONTH,h.days-(11-i)*MONTH)))
  h.scale=Math.max(60,Math.ceil(Math.max(...h.points)/20)*20)
  return '<section class="instruments"><div class="speed">'+shipmentDial(h.points[11],h.scale,win.id)+'<b>'+tr('30 Tage')+'</b></div>'+
    '<div class="shipment-plot"><div class="course"><svg aria-hidden="true"></svg><input aria-label="'+label+
    '" type="range" min="0" max="11" step="1" value="'+(win.historyIndex??11)+'"></div>'+
    '<div class="means"><span>Ø 3 M <b>'+meterNumber(h.quarter)+'</b></span><span>Ø 1 '+tr('Jahr').slice(0,1)+
    ' <b>'+meterNumber(h.year)+'</b></span><span class="reading"></span></div></div></section>'
}

function drawLineHistory(win) {
  const area=win.querySelector('.course')
  if(!area?.clientWidth) return
  const input=area.querySelector('input'),i=+input.value,w=area.clientWidth,h=area.clientHeight
  const {points,scale,coverage}=win.lineHistory

  // Keep the text inside the chart and the range thumb aligned with its twelve markers.
  const inset=Math.max(15,String(scale).length*6-3)
  area.style.setProperty('--axis',inset+'px')
  const x=j=>inset+8+(w-inset-16)*j/11,y=v=>h-5-(h-13)*v/scale

  // Each observed run closes separately so missing months stay blank.
  let curves='',path='',start
  points.forEach((v,j)=>{
    if(v==null) return
    if(!path) start=x(j)
    path+=(path?'L':'M')+x(j)+' '+y(v)
    if(points[j+1]!=null) return
    curves+='<path d="'+path+'V'+y(0)+'H'+start+'Z" fill="#19958233"/>'+
      '<path d="'+path+'" stroke="#006d60" stroke-width="2" fill="none"/>'
    path=''
  })
  const grid=[scale,scale/2,0].map(v=>'<text x="'+(inset+5)+'" y="'+(y(v)+3)+'" text-anchor="end" fill="#6d512b" font-size="10">'+v+
    '</text><path d="M'+(inset+7)+' '+y(v)+'H'+(w-5)+'" stroke="#ad8c59" stroke-width=".8" stroke-dasharray="2 2"/>').join('')
  area.querySelector('svg').innerHTML=grid+curves+
    '<path d="M'+x(i)+' 4V'+y(0)+'" stroke="#97551a" stroke-dasharray="3 2"/>'+
    points.map((v,j)=>v==null?'':'<circle cx="'+x(j)+'" cy="'+y(v)+'" r="'+(i===j?4:2.4)+'" fill="'+
      (j===i?'#ffbf45':'#fff8df')+'" stroke="#006455" stroke-width="1.5"/>').join('')
  const change=Math.round((points[11]-points[10])*10)/10
  const seen=coverage[i]
  const period=seen<MONTH?meterNumber(seen)+'/30 '+tr('Tage'):i===11?tr('30 Tage'):'−'+(11-i)+' M'
  const reading=period+' · '+meterNumber(points[i])
  const complete=j=>coverage[j]===MONTH&&points[j]!=null
  win.querySelector('.reading').textContent=i===11&&complete(10)&&complete(11)?
    (change>0?'+':'')+meterNumber(change)+' '+tr('zum Vormonat'):reading
  input.setAttribute('aria-valuetext',reading)
}

function controlDriver(s,line,win) {
  const team=lineDrivers(s,line?.id||0)
  return team.find(w=>w.serial===win.controlDriver)||team[0]
}
function controlChoice(s,line,win,tab) {
  if(tab==='floater') return controlDriver(s,line,win)?.visitRule||'age'
  if(tab==='loads') return (line||s).collection||'legacy'
  return releaseMode(s,line)
}

function syncControlHelp(win) {
  const button=win.querySelector('.title [data-action="meterPick:toggle"]')
  const note=win.querySelector('.control-note')
  button.setAttribute('aria-expanded',String(!!note&&!note.hidden))
  button.setAttribute('aria-label',tr('Hilde erklärt’s'))
}

function controlLessonLink() {
  return '<button class="control-lesson" data-action="drumLesson:start" translate="no">Drum-Buffer-Rope ↗</button>'
}

function controlHelp(tab,id,win) {
  const [name,,rules]=controlTabs[tab]
  const [,joke,reason,risk]=lessonText(tab,id,state.month,win.scope||0)
  return '<div class="meter-copy"><div class="meter-speaker">'+hildePortrait('brow')+'<strong>Hilde Band<small>'+
    tr(name)+' · '+tr(rules[id]||'Bisherige Regel')+'</small>'+controlLessonLink()+'</strong></div>'+
    '<button data-action="meterPick:hide" aria-label="'+tr('Schließen')+'"><span>×</span></button><p>„'+tr(joke)+'“</p><div>'+tr(reason)+'</div><div class="lesson-risk">'+
    tr(risk)+'</div><button data-action="drumRead:open">'+tr(readingLabel(state))+' ↗</button></div>'
}

function controlRoute(g,n) {
  return n===g.cart?'cart':n.slot&&!n.purchased?n.slot:null
}
function controlStage(g,n) {
  if(n===g.cart) return 'cart'
  if(g.cart.from.includes(n)) return 'feed'
  if(g.tables.includes(n)) return 'pack'
  if(n.focus==='lift') return 'lift'
}

function controlTile(s,line,g,n,win,pace) {
  const owner=line||s,slot=controlRoute(g,n),stage=controlStage(g,n)
  const override=slot&&owner.routesPolicy?.[slot]
  const plan=slot&&routePreview(s,line,slot,ruleFor(s,line,slot))
  const stock=n.stock?.now
  const label=slot?tr(pickupRules[ruleFor(s,line,slot)]||'Bisherige Regel'):stock!=null?meterNumber(stock)+' '+tr('Stück'):''
  const target=n===g.cart?'<small>'+tr('Packtisch')+' '+stock+' / '+n.stock.max+'</small>':''
  const cause=n===g.pace
  const name=(cause?'◆ '+tr('Engpass')+' · ':'')+meterTitle(n)+(n.shared?'*':'')
  return controlButton('station/'+n.at,'<canvas></canvas><strong>'+(pace&&stage&&stage===owner.drum?'♫ ':'')+name+
    (label?'<small>'+(override?'✎ ':'')+label+'</small>':'')+'</strong>'+
    (slot?'<b>'+plan.ready+' / '+plan.capacity+' ▾'+target+'</b>':''),null,' data-index="'+n.at+'" class="meter-station'+
    (cause?' bottleneck line-pace':'')+(slot?' route-tile':'')+(win.meterPick===n.key?' watched':'')+'"')
}

function controlPicks(tab,current,cmd='choose') {
  return '<div class="control-picks">'+Object.entries(controlTabs[tab][2]).filter(([key])=>key!=='jit')
    .map(([key,title])=>controlButton(cmd+'/'+key,tr(title),key===current,' data-lesson="'+tab+'/'+key+'"')).join('')+'</div>'
}

function controlPacing(s,line,g) {
  const owner=line||s
  const options=Object.keys(stages).filter(k=>g.nodes.some(n=>controlStage(g,n)===k))
  const drum=owner.drum||(!line&&s.paceStation)
  const title=drum&&options.includes(drum)?tr(stages[drum].name):tr('Taktgeber wählen')
  const plan=owner.drum&&options.includes(owner.drum)&&releaseSchedule(s,line)
  const branches=plan?branchSchedule(s,line,plan).filter(b=>b.needed&&Number.isFinite(b.due)):[]
  const starts=branches.map(b=>tr(b.slot==='blank'?products[line?.product??s.product].material:departments[b.slot][3])+
    ' × '+b.needed+' · '+(b.due<=s.time?tr('Jetzt'):tr('Tag')+' '+meterNumber(b.due))).join(' · ')
  const stock=plan?'<div class="control-cover">'+tr('Vorrat')+' '+plan.ready+' / '+plan.target+
    ' · '+tr('Unterwegs')+' '+plan.incoming+' · '+tr('Reichweite')+' '+meterNumber(plan.rate?plan.ready*MONTH/plan.rate:null)+' '+tr('Tage')+
    '<br>'+tr('Nachschub')+' ≈ '+meterNumber(plan.travel)+' '+tr('Tage')+' · '+tr('Freigabe')+' '+(!plan.rate?'—':plan.due<=s.time?tr('Jetzt'):tr('Tag')+' '+meterNumber(plan.due))+(starts?'<br>'+starts:'')+'</div>':''
  return '<div class="control-pace"><label>♫ '+tr('Taktgeber')+'<select class="control-select" data-field="drum">'+
    '<option disabled '+(!options.includes(drum)?'selected':'')+'>'+title+'</option>'+
    options.map(k=>'<option value="'+k+'" '+(drum===k?'selected':'')+'>'+tr(stages[k].name)+'</option>').join('')+
    '</select></label><label>'+tr('Schutzpuffer')+'<select class="control-select" data-field="buffer">'+
    Object.entries(pacingDays).map(([k,v])=>'<option value="'+k+'" '+((owner.reserveSize||'normal')===k?'selected':'')+'>'+
      (v===1?tr('1 Tag'):v+' '+tr('Tage'))+'</option>').join('')+'</select></label></div>'+stock
}

function controlSheet(s,win) {
  const line=deskLine(s,win),tab=win.controlTab||'release'
  const g=win.meterGraph=measuredLine(s,line)
  const choice=controlChoice(s,line,win,tab),pace=tab==='release'&&choice==='rope'
  const tabs=Object.entries(controlTabs).map(([key,[name]],i)=>'<button role="tab" data-action="lineControl:tab/'+key+
    '" data-lesson="'+key+'/'+controlChoice(s,line,win,key)+'" aria-selected="'+(key===tab)+'">'+
    (i===2?'⇄ ':'<canvas data-art="'+(i?'cart':'feed')+'"></canvas>')+tr(name)+'</button>').join('')
  const worker=controlDriver(s,line,win)
  const who=tab!=='floater'?'':worker?'<select class="control-select" data-field="driver">'+lineDrivers(s,line?.id||0)
    .map(w=>'<option value="'+w.serial+'" '+(worker===w?'selected':'')+'>'+properName(w.name)+'</option>').join('')+'</select>'+visitExplanation(s,worker):tr('Personal fehlt')
  const n=g.nodes.find(t=>t.key===win.meterPick)
  const [topic,id]=(win.controlPreview||tab+'/'+choice).split('/')
  const note='<aside class="meter-note control-note"'+(win.meterHidden?' hidden':'')+' data-key="'+(n?.key||'')+'">'+
    (n?meterHilde(s,g,n,controlLessonLink()):controlHelp(topic,id,win))+'</aside>'
  const tree=meterTree(g,'',t=>controlTile(s,line,g,t,win,pace),note)
  return '<div class="control-card">'+controlGauge(s,line,g,win)+'<div class="control-tabs" role="tablist">'+tabs+'</div>'+
    '<section class="control-page" role="tabpanel"><b>'+tr(controlTabs[tab][1])+'</b>'+who+(tab==='floater'&&!worker?'':controlPicks(tab,choice))+
    (pace?controlPacing(s,line,g):'')+'<div class="control-scene"></div>'+
    (pace&&!line?button('Zwischenlager · '+mark(buildables.buffer[1]),'construct:buffer',s.money<buildables.buffer[1]):'')+'</section>'+
    (!line?problemCard(s,missingLineEquipment(s)||null,false):'')+
    '<strong class="control-caption">'+tr('Stationen der Linie')+'</strong>'+tree+
    (n&&win.controlPopup?routePopover(s,line,g,n,win,pace):'')+
    (s.lines.length?deskStaffing(s,line):'')+
    (!line&&tab==='release'?(hasTech(s,jitTech)?controlButton('jit',tr('Einkauf')+' · Just-in-Time',useJit(s)):link('Just-in-Time · Labor ab 1990','lab')):'')+
    controlResult(s,line)+
    routineOffer(s,'production')+controlMandate(s,line,win)+'</div>'
}

function routePopover(s,line,g,n,win,pace) {
  const owner=line||s,slot=controlRoute(g,n),stage=controlStage(g,n)
  const draft=win.controlPopup.rule,rule=draft||owner.collection
  let body=''
  if(slot) {
    const plan=routePreview(s,line,slot,rule)
    const target=g.nodes.filter(t=>t.from.includes(n)).map(meterTitle).join(' + ')
    body='<b>'+n.from.map(meterTitle).join(' + ')+' → '+target+'</b>'+
      '<div class="control-picks">'+controlButton('inherit',tr('Linienregel'),!draft)+controlButton('local',tr('Nur dieser Weg'),!!draft)+'</div>'+
      (draft?controlPicks('loads',draft,'override'):tr('Linienregel')+' · '+tr(pickupRules[rule]||'Bisherige Regel'))+
      '<div class="route-preview">'+tr('Vorschau')+' · '+tr('Bereit')+' '+plan.ready+' · '+tr('Abholung')+' ≥ '+plan.minimum+
      ' · '+tr('Ladung')+' '+plan.take+' / '+plan.capacity+
      (!plan.take?' · '+tr(plan.space<plan.minimum?'Ziel voll':'Wartet auf Teile'):'')+'</div>'+controlButton('apply',tr('Nur hier übernehmen'),null,' class="accept"')
  }
  if(stage&&pace) body+=controlButton('drum/'+stage,'♫ '+tr('Taktgeber wählen')+' · '+tr(stages[stage].name))
  return '<section class="route-pop" role="dialog" aria-label="'+meterTitle(n)+'"><div class="pop-title">'+meterTitle(n)+
    controlButton('close','×',null,' aria-label="'+tr('Schließen')+'"')+'</div>'+body+
    '<button data-action="'+meterAction(s,n)+'">'+tr('{0} ansehen').replace('{0}',meterTitle(n))+' ↗</button></section>'
}

function controlMandate(s,line,win) {
  if(!supervision(s,0,'production')) return ''
  const [name,,,salary]=executive(s,'production')
  const permissions=win.grantDraft||(line||s).authority||{}
  return '<div class="line-mandate"><b>'+properName(name)+' · '+salary+' M · '+lineLabel(line?.id||0)+'</b>'+
    '<div class="control-picks">'+Object.entries(authorityLabels).map(([field,label])=>
      controlButton('permit/'+field,tr(label),!!permissions[field])).join('')+'</div>'+
    '<small>'+tr('Auftrag gilt für diese Linie. Eigene Änderungen entziehen die jeweilige Erlaubnis.')+'</small>'+
    (win.grantDraft?controlButton('grant',tr('Übernehmen'))+controlButton('cancel',tr('Abbrechen')):'')+'</div>'
}

function controlCommand(s,win,arg) {
  const [key,id]=arg.split('/'),line=deskLine(s,win),owner=line||s,g=win.meterGraph
  const tab=win.controlTab||'release',worker=controlDriver(s,line,win)
  const pop=win.controlPopup
  if(key==='next'||key==='pause') {
    if(key==='next') win.sceneFrame=(win.sceneFrame+1)%5
    win.scenePaused=key==='next'||!win.scenePaused
    return paintLesson(s,win)
  }
  delete win.controlPreview
  if(key==='station'||key==='locate') {
    const n=key==='station'?g.nodes[+id]:g.pace
    if(!n) return
    const slot=controlRoute(g,n)
    win.meterPick=n.key
    win.controlPopup=key==='station'?{rule:owner.routesPolicy?.[slot]}:null
  } else if(pop&&['inherit','local','override','apply'].includes(key)) {
    const n=g.nodes.find(t=>t.key===win.meterPick),slot=n&&controlRoute(g,n)
    if(!slot) return
    if(key==='inherit') delete pop.rule
    if(key==='local') pop.rule=owner.collection||'full'
    if(key==='override'&&Object.hasOwn(pickupRules,id)) pop.rule=id
    if(key==='apply') {
      recordControl(s,line,'route',owner.routesPolicy?.[slot],pop.rule)
      if(pop.rule) (owner.routesPolicy??={})[slot]=pop.rule
      else if(owner.routesPolicy) delete owner.routesPolicy[slot]
      if(owner.authority) delete owner.authority.loads
      delete win.controlPopup
      delete s.nextPlan
      manualRoutine(s,'production')
    }
  } else {
    delete win.controlPopup
    delete win.meterPick
    win.sceneFrame=0
    if(key==='tab'&&Object.hasOwn(controlTabs,id)) win.controlTab=id
    if(key==='choose') {
      if(tab==='floater') {
        if(!worker||!Object.hasOwn(visitRules,id)) return
        for(const target of [null,...s.lines]) if(lineDrivers(s,target?.id||0).includes(worker))
          recordControl(s,target,'floater',worker.visitRule||'age',id)
        worker.visitRule=id
      } else if(!changeControl(s,line,tab,id)) return
      manualRoutine(s,'production')
    }
    if(key==='drum'||key==='buffer') changeControl(s,line,key,id)
    if(key==='driver') win.controlDriver=+id
    if(key==='jit'&&!line&&hasTech(s,jitTech)) {
      const was=useJit(s)
      if(s.productionMode==='jit') s.productionMode='push'
      s.justInTime=!was
      recordControl(s,null,'jit',was?'on':'off',was?'off':'on')
    }
    if(key==='permit'&&Object.hasOwn(authorityLabels,id)) {
      const draft=win.grantDraft??={...owner.authority}
      draft[id]=!draft[id]
    }
    if(key==='grant'&&supervision(s,0,'production')&&win.grantDraft) owner.authority=win.grantDraft
    if(key==='cancel'||key==='grant') delete win.grantDraft
  }
  updateUI(true)
  if(key==='locate'||win.controlPopup) {
    const popup=win.querySelector('.route-pop')
    const tile=win.querySelector('.meter-station.watched')
    tile?.scrollIntoView({block:'nearest'})
    positionControl(win)
    popup?.scrollIntoView({block:'nearest'})
    placeMeterNote(win)
  }
}

function positionControl(win) {
  positionRoutePopup(win,win.querySelector('.meter-station.watched'))
}

function positionRoutePopup(win,tile,clip) {
  const popup=win.querySelector('.route-pop')
  if(!popup?.offsetParent||!tile) return
  const bounds=popup.offsetParent.getBoundingClientRect(),b=tile.getBoundingClientRect()
  const above=b.bottom+popup.offsetHeight+16>win.getBoundingClientRect().bottom&&b.top-(clip||bounds).top>popup.offsetHeight+16
  popup.classList.toggle('above',above)
  popup.style.top=(above?b.top-bounds.top-popup.offsetHeight-12:b.bottom-bounds.top+12)+'px'
  popup.style.setProperty('--pointer',(b.left+b.width/2-popup.getBoundingClientRect().left)+'px')
}

function paintControl(s,win) {
  const g=win.meterGraph
  for(const canvas of win.querySelectorAll('.control-tabs canvas')) {
    const n=canvas.dataset.art==='cart'?g.cart:g.cart.from[0]
    if(n) paintFlowStop(canvas,s,n,n.icon||'truck')
  }
  paintLesson(s,win)
  positionControl(win)
}

function paintLesson(s,win) {
  const panel=win.querySelector('.control-scene')
  if(!panel||!win.isConnected) return
  const line=deskLine(s,win),tab=win.controlTab||'release'
  const [topic,id]=(win.controlPreview||tab+'/'+controlChoice(s,line,win,tab)).split('/')
  const rules=controlTabs[topic][2],lesson=lessonText(topic,id,s.month,win.scope||0)
  const g=win.meterGraph
  const frame=win.sceneFrame??=0
  const rope=id==='rope',capacity=topic==='loads'?6:8
  const day=pacingDays[(line||s).reserveSize]||2
  const count=({half:topic==='loads'?[1,2,3,0,1]:[6,5,4,5,6],push:[4,5,6,7,8],pull:[6,4,4,5,6],
    now:[0,1,0,2,0],full:[3,4,5,6,0],need:[1,2,3,0,1],age:[1,2,3,4,0],near:[2,3,0,1,2],protect:[3,2,1,0,6]})[id]?.[frame]??frame
  const dates=[plannedRelease(8,1,day),8-day,8]
  const floater=topic==='floater'
  const alternatives=id==='age'?['4','2']:id==='near'?['8','3']:['◆','—']
  const chosen=id==='near'?1:0
  const progress=floater?'<div>'+alternatives.map((v,i)=>frame>=2&&chosen===i?'<b>✓ '+v+'</b>':v).join(' · ')+'</div>':rope?'<div class="drum-signal">♫ '+dates.map((d,i)=>i===Math.abs(frame-2)?'<u>'+d+'</u>':d).join(frame<2?' ← ':' → ')+'</div>':
    '<div class="demo-stock">'+Array.from({length:capacity},(_,j)=>'<i class="'+(j<count?'filled':'')+'"></i>').join('')+'</div>'
  const caption=rope?tr('Freigabe')+' · '+tr('Tag')+' '+(8-day-1)+' ← '+tr('Taktgeber')+' · '+tr('Tag')+' 8':
    tr(lesson?.[0]||'Bisherige Regel')
  panel.innerHTML='<div class="scene-title"><b>'+tr('Beispiel')+' · '+(rope?'Drum-Buffer-Rope':tr(rules[id]||'Bisherige Regel'))+'</b>'+
    controlButton('pause',win.scenePaused?'▶':'Ⅱ')+controlButton('next',(frame+1)+'/5 ▸')+'</div>'+
    '<div class="demo-move"><div>'+tr(topic==='floater'?'Springer':'Fertigung')+'<canvas></canvas></div>'+
    '<b>'+(rope&&frame<2?'←':'→')+'</b><div>'+tr(floater?rules[id]:rope?'Schutzpuffer':'Vorrat')+progress+
    (floater?(id==='age'?tr('Tage'):''):rope?day+' '+tr(day===1?'Tag':'Tage'):count+' / '+capacity)+'</div>'+
    '<b>'+(rope&&frame<2?'←':'→')+'</b><div>'+tr(floater?'Abholung':rope?'Taktgeber':'Teilewagen')+'<canvas></canvas></div></div><div class="demo-caption">'+caption+'</div>'
  const arts=panel.querySelectorAll('canvas')
  const drum=(line||s).drum
  const left=topic==='floater'?g.cart:g.cart.from[0]||g.cart
  const right=floater?g.cart.from[chosen]||g.cart.from[0]||g.cart:rope&&g.nodes.find(n=>controlStage(g,n)===drum)||g.cart
  paintFlowStop(arts[0],s,left,left.icon||'truck')
  paintFlowStop(arts[1],s,right,right.icon||'truck')
  // Live production updates redraw the cards more often than a lesson advances.
  if(win.scenePaused) {
    clearTimeout(win.sceneTimer)
    delete win.sceneTimer
  } else if(!win.sceneTimer) win.sceneTimer=setTimeout(()=>{
    delete win.sceneTimer
    win.sceneFrame=(win.sceneFrame+1)%5
    paintLesson(state,win)
  },1900)
}

function registerLineControl(windows) {
  function preview(e) {
    if(e.pointerType&&e.pointerType!=='mouse') return
    const btn=e.target.closest('[data-lesson]')

    // Updating Hilde on touch focus can move a tab before its click lands.
    if(!btn||e.type==='focusin'&&!btn.matches(':focus-visible')) return
    const win=btn.closest('.window')
    if(win.meterHidden||win.controlPopup||win.controlPreview===btn.dataset.lesson) return
    win.controlPreview=btn.dataset.lesson
    win.querySelector('.control-anchor')?.classList.remove('control-anchor')
    btn.classList.add('control-anchor')
    const note=win.querySelector('.meter-note')
    note.innerHTML=controlHelp(...win.controlPreview.split('/'),win)
    win.sceneFrame=0
    paintLesson(state,win)
    placeMeterNote(win)
  }
  windows.addEventListener('pointerover',preview)
  windows.addEventListener('inspectover',preview)
  windows.addEventListener('focusin',preview)
  windows.addEventListener('change',e=>{
    if(e.target.matches('.control-select')) controlCommand(state,e.target.closest('.window'),e.target.dataset.field+'/'+e.target.value)
  })
  function inspect(e) {
    const input=e.target
    if(!input.matches('.instruments .course input')) return
    const win=input.closest('.window')
    if(e.type!=='input') {
      if(e.pointerType&&e.pointerType!=='mouse'||e.buttons) return
      const box=input.getBoundingClientRect()
      input.value=Math.round(11*(e.clientX-box.left-8)/(box.width-16))
    }
    win.historyIndex=+input.value
    drawLineHistory(win)
  }
  windows.addEventListener('pointermove',inspect)
  windows.addEventListener('inspectmove',inspect)
  for(const event of ['pointerout','inspectout']) windows.addEventListener(event,e=>{
    if(e.pointerType&&e.pointerType!=='mouse'||!e.target.matches('.instruments .course input')||e.buttons) return
    const win=e.target.closest('.window')
    delete win.historyIndex
    e.target.value=11
    drawLineHistory(win)
  })
  windows.addEventListener('input',inspect)
}

registerLocale(`
Halbvoll|Half full|À moitié|A metà|A medias|半分|半满
Auf Abruf|On demand|Sur appel|Su richiesta|A pedido|引取り|按需
Halbe Ladung|Half load|Demi-charge|Metà carico|Media carga|半載|半载
Volle Ladung|Full load|Plein|Pieno|Completa|満載|满载
Nach Bedarf|As needed|Au besoin|Al bisogno|Si urge|必要時|按需送
Längste Wartezeit|Longest wait|Plus longue attente|Attesa più lunga|Mayor espera|待ち時間順|等待最久
Kürzester Weg|Shortest walk|Trajet court|Via più breve|Ruta corta|最短経路|最短路程
Engpass schützen|Protect constraint|Protéger le goulot|Proteggi il vincolo|Proteger cuello|制約を守る|保护瓶颈
Schutzpuffer|Safety buffer|Tampon|Margine|Margen|保護バッファ|保护缓冲
Bisherige Regel|Previous rule|Règle précédente|Regola iniziale|Regla anterior|従来の設定|原规则
Linienregel|Line rule|Règle de ligne|Regola linea|Regla de línea|ライン設定|产线规则
Nur dieser Weg|This route only|Ce trajet seul|Solo qui|Solo esta ruta|この経路のみ|只限此路线
Nur hier übernehmen|Apply to this route|Appliquer ici|Applica qui|Aplicar aquí|この経路に適用|应用到此路线
Stationen der Linie|Line stations|Postes de la ligne|Postazioni|Puestos de la línea|工程一覧|产线工位
Abholregel|Collection rule|Règle de collecte|Regola di ritiro|Regla de recogida|集荷設定|取货规则
zum Vormonat|vs last month|sur un mois|sul mese|vs. mes ant.|前月比|环比
Reichweite|Cover|Couverture|Copertura|Cobertura|在庫日数|可用天数
Freigabe|Release|Lancement|Avvio|Inicio|投入|投产
Tag|Day|Jour|Giorno|Día|日|天
Wann darf die Linie neue Arbeit starten?|When may work start?|Quand lancer le travail ?|Quando avviare il lavoro?|¿Cuándo iniciar el trabajo?|いつ次の作業を始める？|何时开始生产？
Ab welcher Ladung fahren die Wagen dieser Linie?|When should the carts leave?|Quand les chariots partent-ils ?|Quando partono i carrelli?|¿Cuándo salen los carros?|台車をいつ出す？|何时发车？
Welche Fahrt hat Vorrang?|Which trip comes first?|Quel trajet en premier ?|Quale viaggio ha priorità?|¿Qué viaje va primero?|どの運搬を優先する？|优先执行哪次运输？
`)

function visitExplanation(s,worker) {
  const visit=mapOf(s).controlVisits?.get(worker.serial)
  if(!visit) return ''
  const [id,slot]=visit.key.split(':')
  const target=+id<0?tr('Vorfertigung'):lineLabel(+id)
  const why=visit.threat?tr(visitRules.protect):visit.rule==='near'?tr(visitRules.near)+' · '+visit.distance:
    tr(visitRules.age)+' · '+meterNumber(visit.wait)+' '+tr('Tage')
  const item=slot==='blank'?'Rohstoff':departments[slot]?.[0]||'Teilewagen'
  return '<small>'+tr('Letzte Wahl')+' · '+target+' · '+tr(item)+' · '+why+'</small>'
}

function controlChangeTitle(c) {
  const label=v=>c.field==='jit'?'Just-in-Time '+(v==='on'?'✓':'×'):
    c.field==='buffer'?meterDelay((pacingDays[v]||2)*secondsPerDay):tr((c.field==='drum'?stages[v]?.name:changeOptions[c.field][v])||'—')
  const name=c.index?properName(mandates.production[c.index][0])+' · ':''
  const reason=c.why?' · '+tr('Engpass')+' '+tr(stages[c.why].name):''
  return tr('Tag')+' '+meterNumber(c.time)+' · '+name+label(c.from)+' → '+label(c.to)+reason
}

function controlResult(s,line) {
  const result=controlComparison(s,line)
  if(!result) return ''
  const {before,after,change:c}=result
  const metrics=[['Beobachtet','days'],['Versand','shipped'],['Packtisch','stock'],['Wartezeit','wait'],['Durchlaufzeit','flow']]
  return '<details data-fold="control-result"><summary>'+controlChangeTitle(c)+
    '</summary>'+metrics.map(([title,key])=>row(tr(title)+(key==='stock'?' Ø':key==='shipped'?'':' · '+tr('Tage')),
      meterNumber(before[key])+' → '+meterNumber(after[key]))).join('')+'</details>'
}

registerLocale(`
Letzte Wahl|Last choice|Dernier choix|Ultima scelta|Última elección|前回の選択|上次选择
Auftrag gilt für diese Linie. Eigene Änderungen entziehen die jeweilige Erlaubnis.|Applies to this line. Changing a rule yourself revokes that permission.|Pour cette ligne. Modifier une règle retire cette autorisation.|Per questa linea. Se cambi una regola revochi quel permesso.|Para esta línea. Cambiar una regla revoca ese permiso.|このラインのみ。手動で変更した項目の許可は取り消されます。|仅限本线。手动修改规则会收回相应权限。
`)

// The scene, explanation and risk refer to the same decision in every language.
// The wording stays fixed for one observation. Rendering a lesson never advances the game RNG.
const lessonCopy=`
Stock up while space lasts.|Remplir tant qu’il reste de la place.|Produrre finché c’è spazio.|Producir mientras haya sitio.|空きがあれば生産。|有空位就生产。
Fill the next buffer while it has space, even if packing has enough.|Le poste remplit le tampon suivant, même si l’emballage a assez de pièces.|Riempi il prossimo buffer anche se l’imballaggio ha già abbastanza pezzi.|Llena el siguiente depósito aunque embalaje ya tenga bastante.|梱包台に十分な部品があっても次の置き場を満たします。|即使包装台用料充足，也会填满下个缓冲区。
Quick supply costs space and cash.|Ce stock prend de la place et immobilise du capital.|La scorta occupa spazio e capitale.|Las existencias ocupan espacio y capital.|在庫は場所と資金を使います。|库存占用空间和资金。

Four of eight places still allow a start.|Quatre places sur huit permettent de démarrer.|Con quattro posti su otto si parte.|Con cuatro de ocho se puede empezar.|8枠中4枠までなら開始。|八个位置占四个还能开工。
Count reservations and incoming work. Start at half or below.|Comptez aussi les réservations et arrivages. Lancez au plus à moitié plein.|Conta anche arrivi e prenotazioni. Avvia fino a metà capienza inclusa.|Cuenta reservas y entregas en camino. Arranca hasta la mitad inclusive.|予約分と輸送中も数え、半分以下なら開始します。|算上预留和在途物料，最多占一半就能开工。
A long trip can empty a small buffer.|Un long trajet peut vider le tampon.|Un tragitto lungo può svuotare il buffer.|Una ruta larga puede agotar el depósito.|長距離では在庫切れの恐れがあります。|路途太长可能断料。

Replace only what was taken.|Remplacer les prélèvements.|Sostituire solo i prelievi.|Reponer solo lo retirado.|取り出した分だけ補充。|取多少补多少。
Prime the first batch. Take two and the supplier can replace two.|Amorcez le premier lot. Deux pièces retirées en autorisent deux autres.|Prepara il primo lotto. Due pezzi prelevati ne autorizzano altri due.|Prepara un primer lote. Sacar dos piezas autoriza a reponer dos.|最初のロットを用意し、2個取れば2個補充できます。|先备好第一批。取走两件就补两件。
Local demand can differ from sales.|La demande locale peut dépasser les ventes.|La domanda locale può superare le vendite.|La demanda local puede superar las ventas.|現場の需要が売上を超えることもあります。|局部需求可能超过销量。

Drum-Buffer-Rope|Drum-Buffer-Rope|Drum-Buffer-Rope|Drum-Buffer-Rope|Drum-Buffer-Rope|Drum-Buffer-Rope
The drum needs a set on day 8. Subtract the buffer and one day of travel.|Le tambour exige un jeu au jour 8. Déduisez la marge et un jour de trajet.|Il tamburo richiede un set al giorno 8. Sottrai la protezione e un giorno di viaggio.|El tambor exige un juego el día 8. Resta el margen y un día de viaje.|ドラムが8日目に一式必要です。余裕と運搬の1日を引きます。|鼓点要求第八天备齐一套。倒推缓冲时间和一天运程。
The rope sends that start date upstream. More protection ties up stock earlier.|La corde transmet ce départ en amont. Une marge accrue engage le stock plus tôt.|La corda comunica la partenza a monte. Più margine impegna prima le scorte.|La cuerda avisa del inicio al proveedor. Más margen inmoviliza antes las piezas.|ロープが開始日を上流に伝えます。余裕を増やすと在庫も早く必要です。|绳子把开工日期传给上游。缓冲越长，库存占用越早。

One set can leave.|Un jeu suffit.|Basta un set.|Basta un juego.|一式で出発。|一套就能走。
Send the first complete set if it fits. Take any extra that fits too.|Dès qu’un jeu complet peut être livré, emportez tout ce qui tient.|Appena c’è spazio per un set completo, parti con tutto ciò che ci sta.|En cuanto quepa un juego completo, lleva todo lo que quepa.|一式がそろい置き場に入れば、積めるだけ運びます。|备齐一套且目的地有空位，就尽量多装。
Small trips keep the driver busy.|Les petits trajets occupent le conducteur.|I piccoli viaggi impegnano il carrellista.|Muchos viajes cortos ocupan al conductor.|小口の往復で運搬係が忙しくなります。|小批多趟会占用司机。

Three out of six suffice.|Trois sur six suffisent.|Bastano tre su sei.|Bastan tres de seis.|6個中3個で出発。|六件中有三件即可。
Round half up. With five ready, take all five.|Arrondissez la moitié au supérieur. Si cinq sont prêts, prenez les cinq.|Arrotonda la metà per eccesso. Se ne trovi cinque, prendili tutti.|Redondea la mitad hacia arriba. Si hay cinco, lleva los cinco.|半分の端数は切り上げます。5個あれば5個とも運びます。|一半向上取整。有五件就运五件。
Two may wait while a table runs dry.|Avec deux, la table peut attendre.|Con due il banco può restare fermo.|Con dos la mesa puede quedarse esperando.|2個だと梱包台が待つこともあります。|只有两件时包装台可能要等。

Wait for a full load.|Attendre la charge complète.|Aspettare il pieno.|Esperar la carga completa.|満載まで待機。|等满载再走。
Move the attainable load when it fits. Take a final remainder too.|Transportez la charge réalisable dès qu’elle tient. Prenez aussi le dernier reliquat.|Porta il carico possibile quando c’è posto. Ritira anche il residuo finale.|Lleva la carga posible cuando quepa. Recoge también el último resto.|可能な満載量の置き場が空いたら運びます。最後の端数も回収します。|目的地能放下可装的整批就发车，尾批也要运走。
Fewer trips can cost the table time.|Moins de trajets peut faire attendre la table.|Meno viaggi possono far aspettare il banco.|Menos viajes pueden frenar la mesa.|往復を減らすと梱包台が待つ場合があります。|少跑几趟可能让包装台停工。

Check cover before waiting.|Vérifier la couverture avant d’attendre.|Controllare la scorta prima di aspettare.|Comprobar la cobertura antes de esperar.|待つ前に在庫日数を確認。|等待前检查库存能撑多久。
Leave early if stock will run out before a full cart could arrive.|Partez avant la rupture si le plein arriverait trop tard.|Parti prima se la scorta finirebbe prima dell’arrivo del carico pieno.|Sal antes si las existencias se agotarían antes de llegar el carro lleno.|満載で着く前に在庫が切れるなら早めに出発します。|若等满载送到前就会断料，提前出发。
That may mean an extra trip.|Il faudra parfois un trajet de plus.|Può servire un viaggio in più.|Puede hacer falta otro viaje.|往復が増えることがあります。|可能得多跑一趟。

The oldest ready call wins.|Le plus ancien appel prêt passe avant.|Prima la richiesta pronta più vecchia.|Primero la petición lista más antigua.|最も長く待った依頼を優先。|先处理等得最久的可行请求。
Time starts when both load and space are ready. Four days beat two.|La file commence dès que charge et place sont prêtes. Quatre jours battent deux.|Il tempo parte quando ci sono carico e spazio. Quattro giorni battono due.|El reloj empieza cuando hay carga y sitio. Cuatro días ganan a dos.|荷と空きがそろってから数えます。2日より4日待った依頼が先です。|货和空位都齐了才计时。等四天的优先于等两天的。
A distant pickup can win.|Un long trajet peut gagner.|Può vincere un viaggio lungo.|Puede ganar un trayecto largo.|遠い場所が選ばれることがあります。|远路也可能优先。

Walk the shortest route.|Suivre le chemin le plus court.|Scegliere la strada più corta.|Tomar la ruta más corta.|最短経路を優先。|先走最短的路。
Compare reachable pickups from here. Three tiles beat eight.|Comparez les trajets praticables depuis ici. Trois cases battent huit.|Confronta i tragitti percorribili da qui. Tre caselle battono otto.|Compara rutas transitables desde aquí. Tres casillas ganan a ocho.|現在地から通れる道を比べます。8マスより3マスが先です。|从当前位置比较可通行的路线。三格比八格优先。
Distant calls can wait a long time.|Les postes éloignés peuvent attendre longtemps.|Le mete lontane possono aspettare molto.|Las recogidas lejanas pueden esperar mucho.|遠い場所は長く待つ場合があります。|远处的请求可能久等。

Protect the constraint first.|Protéger la contrainte.|Proteggere il vincolo.|Proteger la restricción.|制約を優先。|先保护瓶颈。
Feed or clear the measured bottleneck first. Otherwise take the oldest ready call.|Alimentez ou dégagez le goulot mesuré. Sinon servez le plus ancien appel prêt.|Rifornisci o libera prima il collo di bottiglia misurato. Poi servi la richiesta pronta più vecchia.|Abastece o despeja el cuello de botella medido. Después atiende la petición lista más antigua.|実測したボトルネックへの補給や回収が最優先。次は最も長く待った依頼です。|先给实测瓶颈送料或清空出口。否则选等得最久的可行请求。
A critical call still needs goods and room.|Même une urgence exige charge et place.|Anche l’urgenza richiede merce e spazio.|Hasta las urgencias exigen mercancía y sitio.|急ぎでも荷と置き場が必要です。|再急也得有货有空位。
`.trim().split('\n\n').map(rule=>rule.split('\n').map(row=>row.split('|')))
const controlQuips=`
Habe ich an die Stechuhr gehängt. Die läuft jetzt pünktlich vor Schreck.|I pinned it to the time clock. It now runs on sheer panic.|Je l’ai affiché sur la pointeuse. De peur, elle est à l’heure.|L’ho appeso al marcatempo. Per lo spavento ora è puntuale.|Lo colgué del reloj de fichar. Ahora va en hora del susto.|タイムカードに貼ったら、時計まで緊張して正確に。|我把它贴在打卡钟上，钟都吓准了。
Der Meister hat genickt. Das Protokoll vermerkt einstimmigen Beschluss.|The foreman nodded. The minutes say unanimous.|Le contremaître a hoché la tête. Le procès-verbal dit unanimité.|Il capo ha annuito. Il verbale dice unanimità.|El encargado asintió. El acta dice unanimidad.|班長がうなずいたので、議事録には全会一致と。|工长点了个头，记录写的是全票通过。
Im Handbuch steht das auf Seite eins. Seite zwei ist der Antrag auf Seite eins.|Page one of the manual. Page two is the form to request page one.|Page un du manuel. La deuxième sert à demander la première.|Pagina uno del manuale. La seconda serve a richiedere la prima.|Página uno del manual. La dos sirve para pedir la primera.|手引きの1ページ目です。2ページ目は1ページ目の申請書。|手册第一页。第二页是索取第一页的申请表。
Der Einkauf wollte gleich zwölf davon. Mengenrabatt.|Purchasing wanted a dozen of those. Volume discount.|Les achats en voulaient douze. Remise de quantité.|Gli acquisti ne volevano dodici. Sconto quantità.|Compras quería una docena. Descuento por volumen.|購買部はさっそく12個ご希望です。まとめ買い割引で。|采购部想一次买十二份，图个批发价。
Ich habe es dem Wagen erklärt. Er hat die Räder verdreht.|I told the cart. It rolled its wheels at me.|Je l’ai dit au chariot. Il a levé les roues au ciel.|L’ho detto al carrello. Ha alzato le ruote al cielo.|Se lo dije al carro. Puso las ruedas en blanco.|台車に説明したら、車輪をくるっと回されました。|我给推车讲了，它冲我翻了个轮子。
Die Buchhaltung fragt, auf welches Konto wir das Warten buchen.|Accounts wants a cost code for waiting.|La comptabilité cherche le compte pour l’attente.|La contabilità cerca il conto per l’attesa.|Contabilidad busca la cuenta de las esperas.|経理から、待ち時間の勘定科目は何かと。|会计问，干等记在哪个科目下？
Das passt auf einen Bierdeckel. Der Betriebsrat prüft noch die Rückseite.|It fits on a coaster. The works council is reviewing the back.|Ça tient sur un sous-bock. Le comité examine le verso.|Sta su un sottobicchiere. Il sindacato esamina il retro.|Cabe en un posavasos. El comité estudia el reverso.|コースターに収まりました。裏面は労組が審議中です。|一个杯垫就写完了。工会还在审背面。
Der Chef wollte es schriftlich. Jetzt will er es kurz.|The boss wanted it in writing. Now he wants it short.|Le patron le voulait par écrit. Maintenant il le veut court.|Il capo lo voleva scritto. Adesso lo vuole breve.|El jefe lo quería por escrito. Ahora lo quiere breve.|社長が書面でと言うので書いたら、今度は短くしろと。|老板要书面说明，写完又要简版。
Der Pförtner hat es verstanden. Die Direktion tagt noch.|The gatekeeper got it. Management is still in session.|Le gardien a compris. La direction siège encore.|Il portiere ha capito. La direzione è ancora in riunione.|El portero lo entendió. Dirección sigue reunida.|守衛さんは納得。役員会はまだ会議中です。|门卫懂了，董事会还在开会。
Dafür hatten wir früher einen Ausschuss. Heute reicht ein Blick aufs Regal.|We used to have a committee for this. Now we look at the shelf.|Avant, il fallait une commission. Maintenant on regarde l’étagère.|Prima serviva una commissione. Ora guardiamo lo scaffale.|Antes había una comisión. Ahora miramos el estante.|以前は委員会が必要でした。今は棚を見るだけです。|以前专门成立了委员会，现在看一眼货架就行。
`.trim().split('\n').map(row=>row.split('|'))

function lessonText(topic,id,month,scope) {
  const pos=Object.keys(controlTabs[topic][2]).indexOf(id)
  const source=controlLessons[topic][pos]
  if(!source) return [tr('Bisherige Regel'),tr('Bisherige Regel'),id==='jit'?'Just-in-Time':tr('Abholregel'),id==='jit'?'3 / 6':'4 / 6']
  const index={release:0,loads:4,floater:8}[topic]+pos
  const lang=Object.keys(languageNames).indexOf(language)
  const [caption,reason,risk]=lang?lessonCopy[index].map(row=>row[lang-1]):[source[0],source[2],source[3]]
  const variant=(month+index+scope)%controlQuips.length
  const joke=lang||variant?controlQuips[variant][lang]:source[1]
  return [caption,joke,reason,risk]
}

const focusSteps=registerLocale(`
Engpass finden · Prüfen Sie die rote Raute und den Versand.|Identify the constraint. Check the diamond and shipments.|Trouvez la contrainte. Comparez le losange et les expéditions.|Trova il vincolo. Confronta il rombo e le spedizioni.|Identifica la restricción. Compara el rombo con los envíos.|制約を探す。ひし形と出荷を確認。|找到瓶颈，核对菱形标记和发货量。
Nutzen · Schützen Sie den Engpass vor Pausen und fehlenden Teilen.|Exploit it. Keep it supplied and cover breaks.|Exploitez-la. Assurez pièces et remplacements.|Sfruttalo. Garantisci ricambi e sostituzioni.|Aprovéchala. Asegura piezas y relevos.|活用する。部品と休憩の交代を確保。|充分利用，保证供料和替班。
Unterordnen · Stimmen Sie Freigabe und Fahrten auf ihn ab.|Subordinate. Align releases and collections to it.|Subordonnez les lancements et les trajets à son rythme.|Adegua avvii e ritiri al suo ritmo.|Subordina los lanzamientos y viajes a su ritmo.|投入と集荷を制約に合わせる。|让投产和取货服从瓶颈节拍。
Erweitern · Erst bei offenen Aufträgen zusätzliche Kapazität prüfen.|Elevate it. Check extra capacity only when demand warrants it.|Renforcez-la si les commandes le justifient.|Aumenta la capacità se gli ordini lo giustificano.|Amplía la capacidad si lo justifican los pedidos.|受注があれば能力増強を検討。|有订单支撑时再考虑扩产。
Neu prüfen · Wandert der Engpass? Fehlen Aufträge, begrenzt der Markt den Absatz.|Repeat. Has the constraint moved? Without orders the market limits sales.|Recommencez. La contrainte a changé ? Sans commandes, le marché limite les ventes.|Ripeti. Il vincolo si è spostato? Senza ordini il mercato limita le vendite.|Repite. ¿Cambió la restricción? Sin pedidos, el mercado limita las ventas.|再確認。制約は移った？受注不足なら市場が販売を制限。|重新检查瓶颈。订单不足时，市场限制销量。
`)
