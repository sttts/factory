'use strict'

// Open the normal main-line controls. On narrow screens bring the actual setting into view.
function openPackingControl(s) {
  openPanel('production')
  const board=panels.lastElementChild
  if(!productionDesk(board)) return
  turnDesk(s,board,'control',0)
  const next=packingOpportunity(s)?.option[1]
  const target=next?board.querySelector('[data-action="reserveSize:'+next+'"]'):
    board.querySelector('[data-action^="reserveSize:"][aria-pressed=true]')
  target?.focus({preventScroll:true})
  target?.scrollIntoView({block:'nearest'})
}

// The main-line stations show what is really on the trolley. Old certificates keep only their measured period.
function packingBufferPicture(s,reading) {
  const {beforeWait,afterWait}=reading
  const done=afterWait!=null
  const stop=(id,title)=>'<div><canvas aria-hidden="true" data-goal-machine="'+id+'"></canvas><b>'+title+'</b></div>'
  const press=activeMachines(s)[0]
  const path=done||!press?'':'<div class="packing-route">'+stop(machineKey(press),press.name||'Fertigung')+
    stop('cart','Teilewagen')+stop(machineKey(mainTables(s)[0]),'Packtisch')+'</div>'
  const bar=(label,seconds,better=false)=>'<div class="packing-wait'+(better?' better':'')+'">'+
    '<span>'+label+'</span><i aria-hidden="true"><i style="width:'+100*seconds/reviewSeconds+'%"></i></i>'+
    '<b>'+(seconds===secondsPerDay?tr('1 Tag'):deskDays(seconds))+'</b></div>'
  const bars=bar(done?'Vorher':'Letzte 30 Tage',beforeWait)+(done?bar('Nachher',afterWait,!!reading.toTarget):'')
  return '<section class="workshop-picture packing-buffer" data-step="buffer">'+path+'<b>Warten auf Teile am Packtisch</b>'+bars+'</section>'
}

function packingTrialTip(test) {
  return test.afterWait==null?'Der größere Vorrat ist eingestellt. Wir vergleichen nach 30 Tagen.':
    'Der größere Vorrat hat keine klare Verbesserung gebracht. Sieh nach, wo die Linie jetzt Zeit verliert.'
}

// The result remains at the control itself, even if the player pursued a different goal.
function packingControlResult(s) {
  const reading=s.packingTrial||s.achievements?.buffer
  if(!reading||reading.lotId!==s.job?.lotId||reading.stage!==paceSetter(s)) return ''
  const tip=reading.toTarget?'Mit dem größeren Vorrat hat der Packtisch kürzer auf Teile gewartet.':packingTrialTip(reading)
  return '<div class="rope-note">'+tr(tip)+'</div>'+(reading.afterWait==null?'':packingBufferPicture(s,reading))
}

function packingBufferAdvice(s,goal,card) {
  const test=s.packingTrial
  const next=packingOpportunity(s)
  const data=next||test
  if(!data) return card('machines',goal.title,'Dieses Ziel ist hier nicht mehr erreichbar. Wähle ein anderes Ziel.',
    [link('Karriere','career')])
  const failed=!next&&test?.afterWait!=null
  const tip=next?tr('Erhöhe das Pufferziel auf {0} Stück. Mehr Teile im Umlauf binden Geld.').replace('{0}',next.option[0]):
    packingTrialTip(test)
  const issues=button('Engpässe','deskCause:0/cart')
  const control=button('Steuerung öffnen','deskCause:control')
  const actions=failed?[issues,link('Karriere','career')]:[control,issues]
  const more=panelFold('packing-buffer','Woran erkenne ich die Wirkung?',
    paragraph('Freiwillig. Wir vergleichen je 30 Tage desselben Auftrags. Die gesparte Wartezeit soll zu Arbeitszeit werden und der Packtisch mindestens so viel verpacken wie zuvor.'))
  const remark=next?'Den leeren Wagen habe ich schon ausgepackt. Was kommt als Nächstes?':
    failed?'Der Wagen hat jetzt mehr auf dem Zettel. Ich leider noch nicht.':
      'Die Zeitung nehme ich vorsichtshalber mit nach Hause.'
  const table=mainTables(s).find((o,i)=>employee(s,i+3))
  const voice=table?workshopVoice(s,remark,table):''
  return card('machines',goal.title,tip,actions,packingBufferPicture(s,data),more,'growth',voice)
}
