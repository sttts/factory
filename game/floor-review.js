'use strict'

// One view per window. Freeze the evidence while someone reads, even if the hall keeps working.
function floorPeriod(active,live=true,throughput=false) {
  const selected=!active?'live':active.days===meterYear?'year':active.days===3*MONTH?'quarter':'month'
  const tab=(label,mode)=>boardSwitch('floorPeriod:'+mode,label,mode===selected)
  return '<nav class="floor-period'+(live?'':' flow-period')+(throughput?' throughput-period':'')+'">'+
    (live?tab('Jetzt','live'):'')+tab('30 Tage','month')+tab(throughput?'3 Monate':'90 Tage','quarter')+
    (throughput?tab('1 Jahr','year'):'')+'</nav>'
}

function changeFloorPeriod(s,win,mode) {
  const content=win.querySelector('.content')
  let scroll=0
  if(productionDesk(win)&&mode!=='next') {
    if(mode==='drum') return turnDesk(s,win,win.scope>0?win.scope:0)
    if(mode==='year'&&win.dataset.kind==='constraints') return turnDesk(s,win,win.scope,meterYear)
    return turnDesk(s,win,win.scope,mode==='quarter'?90:mode==='month'?MONTH:0)
  }
  if(win.matches('.cartReport,.cart')) {
    const days=mode==='year'?meterYear:mode==='quarter'?90:MONTH
    win.days=days
    panels.layoutKey=null
    updateUI(true)
    if(win.dataset.kind==='cartReport') content.scrollTop=0
    return
  }
  if(mode==='month'||mode==='quarter') {
    const target=inspectedMachine(s,win)
    const days=mode==='quarter'?90:MONTH
    const rows=floorReview(s,target,false,days)
    win.review={rows,index:0,days,focus:target&&floorKey(s,target),flow:false,prior:win.review?.prior??content.scrollTop}
  } else if(mode==='next'&&win.review?.rows.length) {
    win.review.index=(win.review.index+1)%win.review.rows.length
  } else if(mode==='live') {
    if(!win.review) return
    scroll=win.review.prior
    delete win.review
  }
  win.classList.add('flow-view')
  panels.layoutKey=null
  updateUI(true)
  content.scrollTop=scroll
  content.querySelector('[data-action="floorPeriod:'+mode+'"]')?.focus({preventScroll:true})
  frameMachine(s,true)
  projectCamera()
  sceneDirty=true
}

function reviewStation(s,id) {
  const [type,n,tool]=id.split(':')
  if(type==='hand') return 'Versand'
  if(type==='ship') return 'Versand-Lkw'
  if(type==='warehouse') return 'Lager'
  if(type==='stock') return products[n]?.material||'Lager'
  if(type==='part') return departments[n]?.[0]||'Vorfertigung'
  if(type==='press') return s.presses[n]?.name||'Fertigung'
  if(type==='table') return 'Packtisch '+n
  if(type==='line') return 'Linie '+n+' · '+(buildables[tool]?.[0]||'Fertigung')
  if(type==='asset') {
    const machine=s.objects.find(o=>o.assetId===+n)
    if(machine) return buildables[machine.type][0]
  }
  return stages[id]?.name||'Fertigung'
}

function reviewSubject(s,scene) {
  return scene.cause==='door'?'Durchgang':reviewStation(s,scene.id)
}

function reviewLine({scene:{cause,id,places,stage},role}) {
  if(id==='warehouse') return 'Im Lager lag das Material. An der Maschine lag nur die Bestellung.'
  if(cause==='pace') return places.some(p=>p[1]==='back')?
    'Vor mir stapelten sich die Teile. Schneller ging es an dieser Maschine einfach nicht.':
    'Nebenan warteten sie auf meine Teile. Ich hatte noch alle Hände voll zu tun.'
  if(cause==='door') return 'Alle wollten durch dieselbe Tür. Der Wagen war zu höflich.'
  if(cause==='repair') return 'Die Maschine stand. Wir hatten Zeit, die Anleitung zu lesen.'
  if(cause==='staff') return 'Die Stelle war frei. Die Arbeit leider auch.'
  if(cause==='road'||cause==='traffic') return 'Der Weg war dicht. Mit Hupen allein kommen wir hier nicht weiter.'
  if(id.startsWith('stock:')) return 'Uns fehlte Material. Aus dem Lieferschein ließ sich wenig herstellen.'
  if(id.startsWith('part:')) return 'Die Teile fehlten. Mit einer halben Lieferung fängt man hier wenig an.'
  if(id==='cart'&&role==='back') return 'Hier wartete die Ware auf den Wagen. Eine schnellere Maschine hätte bloß den Stapel erhöht.'
  if(id==='cart'&&role==='waiting') return 'Hier fehlten Lieferungen vom Wagen. Ein zweiter Packtisch hätte mitgewartet.'
  if(id==='cart'&&places.some(p=>p[1]==='waiting')) return 'Auf dem Weg zum Packtisch hab ich mehr von der Halle gesehen als bei der Werksführung.'
  if(id==='cart') return 'Der Wagen kam mit dem Abholen nicht hinterher.'
  if(id==='pack'||cause==='overload') return 'Mit dem Einpacken kamen wir kaum hinterher. Die Ware stand schon Schlange.'
  if(stage==='lift'||id==='lift') return 'Die Ware war verpackt. Nur weg war sie noch lange nicht.'
  return 'An dieser Stelle kam die Arbeit ins Stocken.'
}

// Offer a new inspection or a plan, never execute a remedy from an old observation.
function reviewAction(s,scene) {
  const {cause,id}=scene
  if(cause==='door'&&canAddDoor(s)&&s.talks&&!s.remodel) return ['Durchgang planen','compareDoor']
  if(cause==='staff'||cause==='overload') return ['Schicht & Pausen','panel:shift']
  if(id.startsWith('stock:')) return ['Einkauf','supplyFor:'+scene.product]
  if(id.startsWith('part:')) return ['Vorfertigung','panel:parts']
  if(scene.stage==='lift'||id==='lift') return ['Versand','panel:shipping']
  if(id==='pack') return ['Packtisch','panel:table0']
  if(id==='cart') return ['Transport prüfen','panel:cart']
  if(id==='warehouse') return ['Lager prüfen','panel:storage']
  if(id.startsWith('press:')) return [reviewStation(s,id),'panel:'+id.replace(':','')]
  return ['Engpässe','panel:constraints']
}

function reviewPins(review) {
  const row=review.rows[review.index]
  if(!row) return []
  const places=row.scene.places
  if(review.focus) return places.filter(p=>p[1]==='cause'||p[0]===review.focus)

  // For a serial process, pick the station that hands finished pieces to the cart.
  const back=places.findLast(p=>p[1]==='back')
  return [back,places[0],...places.filter(p=>p[1]==='waiting').slice(0,2)].filter(Boolean)
}

// Reuse the same painted equipment as the station inspector.
function reviewEquipment(s,id) {
  const [type,n,tool]=id.split(':')
  if(type==='press') return s.presses[n]
  if(type==='table') return s.fittings[n]
  if(type==='part') return s.objects.find(o=>o.type===n)
  if(type==='line') return s.objects.find(o=>o.lineId===+n&&o.type===tool)
  if(type==='asset') return s.objects.find(o=>o.assetId===+n)
  if(id==='cart') return s.cart
}

function reviewPath(s,review) {
  const pins=reviewPins(review)
  const tile=([id,role])=>'<button data-action="reviewStop:'+id+'" class="'+role+'"><canvas aria-hidden="true"></canvas>'+
    '<span>'+reviewStation(s,id)+'</span></button>'
  const path=['back','cause','waiting'].map(role=>pins.filter(p=>p[1]===role))
    .filter(group=>group.length).map(group=>'<div>'+group.map(tile).join('')+'</div>')
  return '<div class="review-path">'+path.join('<b aria-hidden="true">→</b>')+'</div>'
}

function paintReviewPath(s,content) {
  for(const canvas of content.querySelectorAll('.review-path canvas,.task-flow canvas')) {
    const id=canvas.dataset.stop||canvas.parentElement.dataset.action.slice(11)
    const o=reviewEquipment(s,id)
    if(o&&o!==s.cart) {
      stationPortrait(canvas,s,o)
      continue
    }
    const before=ctx
    canvas.width=166
    canvas.height=142
    setup(canvas.getContext('2d'))
    ctx.translate(83,90)
    if(id==='cart') {
      ctx.translate(0,12)
      const zoom=130/cartWidths[cartStage(s).art]
      ctx.scale(zoom,zoom)
      partsCart(s,{face:1,distance:0},null,0,0,false)
    } else if(id==='lift') {
      ctx.scale(.95,.95)
      forklift(s,{...liftPosition(s),x:0,y:0})
    } else if(id.startsWith('stock:')) freightTruck(0,0,144,year(s),{n:0})
    else crate(0,0)
    setup(before)
  }
}

function reviewPanel(s,win) {
  const {rows,index,flow,focus}=win.review
  const r=rows[index]
  if(!r) return '<div class="problem-clear">'+(floorReview(s).length?'Hier gab es keinen gemessenen Engpass.':
    'Noch kein Engpass im Rückblick. Die Halle läuft weiter.')+'</div>'
  const {scene,role,days}=r
  const where=reviewSubject(s,scene)
  const title=role==='waiting'?'Hier warteten wir auf Teile':role==='back'?'Hier blieb Arbeit liegen':
    focus?'Bremste die Linie':flow?'Hier stockte der Materialfluss':'Hier ging Zeit verloren'
  const witness=s.workers.find(w=>w.serial===scene.witness)
  const portrait=witness?'<div class="review-person">'+personnelFace(witness)+'<small>'+properName(witness.name)+'</small></div>':''
  const shortcut=readingShortcut(s,scene.id)
  const testimony=shortcut&&role==='cause'?'Mit einer Tür hier wär ich schon zurück. Jetzt kenne ich jede Tapete.':reviewLine(r)
  const photo=flow?reviewPath(s,win.review):'<div class="floor-quote">'+portrait+'<p>„'+testimony+'“</p></div>'

  // One mark is one observed day. The strip stays quiet while the player compares causes.
  const seen=Math.min(days.length,win.meterGraph?.days??(s.floorLog?.count||0)/secondsPerDay)
  const history=Math.ceil(seen)
  const stamp=days.map((n,i)=>'<i class="'+(n>=secondsPerDay?'full':n?'some':i<days.length-history?'unseen':'')+'"></i>').join('')
  const tip=tr('Ein Feld pro Tag. Orange zeigt, wie lange es hier stockte.')
  const calendar='<div class="floor-strip" role="img" title="'+tip+'" aria-label="'+tip+'">'+stamp+'</div>'
  const caption='<div class="floor-dates"><span>'+tr(days.length===90?'Vor 90 Tagen':'Vor 30 Tagen')+'</span><strong>'+products[scene.product].name+'</strong><span>Heute</span></div>'
  const [label,action]=reviewAction(s,scene)
  const same=action==='panel:'+win.dataset.kind
  const more=rows.length>1?button('Nächster Engpass','floorPeriod:next'):''
  const actions=same&&!more?'':group(same?'':button(label,action),more)
  const header='<div class="review-title"><small>'+title+'</small><b>'+(focus&&role!=='cause'?'Gebremst durch '+where:where)+'</b></div>'
  const coverage=history<days.length?'<small> '+tr('Schraffur zeigt fehlende Messwerte.')+'</small>':''
  const measured=seen<days.length&&seen*secondsPerDay>=r.time?
    tr('{0} von {1} Tagen erfasst, davon {2} gebremst').replace('{0}',seen.toLocaleString(languageTags[language]))
      .replace('{1}',days.length).replace('{2}',deskDays(r.time)):delaySummary(Math.max(r.time,seen*secondsPerDay),r.time)
  const duration='<div class="pace-proof">'+measured+'</div>'
  return '<section class="floor-report">'+header+duration+shortcut+photo+calendar+caption+
    '<small class="floor-legend">'+tip+'</small>'+coverage+'</section>'+actions+
    (!focus&&freshReading(s)?readingInvitation(s):'')
}

// Paint a handful of annotations over the running hall. The stamps describe the past, not current inventory.
function reviewFloor(s,review) {
  const pins=reviewPins(review)
  const scene=review.rows[review.index]?.scene
  const colors={cause:'#ff8a42',back:'#ffce66',waiting:'#a8e4fa'}
  const labels={cause:scene&&reviewSubject(s,scene),back:'Hatte Rückstau',waiting:'Wartete'}
  const points=pins.map(([id,role,x,y])=>{
    const point=iso(x,y)
    const color=colors[role]
    const main=role==='cause'
    const size=main?1.5:1.75
    tile(x-size/2,y-size/2,.035,size,size,color+'90',ink,5/camera.scale)
    tile(x-size/2,y-size/2,.035,size,size,null,color,3/camera.scale)
    const label=role==='waiting'&&id.startsWith('table:')?tr('Tisch '+id.slice(6)+' wartete'):
      (main?'↶ ':'')+tr(labels[role])
    return {id,role,x,y,point,color,main,label}
  })

  // Only the flow lens traces the order of work. Never use a speculative path as a road.
  if(review.flow&&points.length>1) {
    ctx.save()
    ctx.setLineDash([3/camera.scale,7/camera.scale])
    const path=points.flatMap(p=>p.point)
    line(path,ink,6/camera.scale)
    line(path,'#ffec93',3/camera.scale)
    ctx.restore()
  }
  return {points,review}
}

function drawReviewStamp(p,width) {
  const {color,role,label,main,symbol}=p
  const left=-width/2
  rect(left,-17,width,31,'#182f43',ink,1.8,9)
  rect(left,-20,width,31,color,ink,2.1,9)
  line([left+9,-17,-left-8,-17],'#fff4be',1)
  const y=p.below?-19:10
  poly([-7,y,0,p.below?-27:18,7,y],color,ink,1.6)
  line([-7,y,7,y],color,2.4)
  local(left+17,-4,()=>{
    if(symbol==='beat') {
      rect(-9,-5,18,12,'#bb453a',ink,1.6,2)
      line([-8,-4,-4,6,0,-4,4,6,8,-4],'#ffdc62',1.8)
      oval(0,-5,9,3.8,'#fff5cd',ink,1.5)
      line([-9,-12,-2,-6,9,-12],ink,1.9)
      dot(-2,-6,2.1,'#ae6325',ink,1)
    } else if(symbol) {
      ctx.font='bold 18px Arial'
      ctx.textAlign='center'
      ctx.fillStyle=ink
      ctx.fillText(symbol,0,6)
    } else if(main) {
      poly([0,-11,11,8,-11,8],'#fff6dc',ink,1.6)
      line([0,-4,0,1],ink,2.7)
      dot(0,4.7,1.5,ink,null)
    } else if(role==='back') {
      ctx.scale(.21,.21)
      crate(-.5,0)
      crate(.5,0)
      crate(.05,0,.92)
    } else {
      dot(0,0,10,'#fff6dc',ink,2)
      line([0,-6,0,0,5,3],ink,2)
      dot(0,0,1.6,'#ac321a',null)
    }
  })
  ctx.textAlign='left'
  ctx.font='bold 14px "Trebuchet MS",sans-serif'
  ctx.fillStyle=ink
  ctx.fillText(label,left+32,.5,width-39)
}

function drawReviewMarks({points}) {
  if(!points.length) return
  const scale=camera.scale
  shadeMap(shade=>{
    shade.translate(camera.x,camera.y)
    shade.scale(scale,scale)
    for(const {point:[x,y]} of points) spotlight(shade,x,y-37,133,138,.52)
  },'#10263c9e')

  // Keep the map usable. Each stamp takes you to the real machine, including the one that was waiting.
  ctx.save()
  ctx.font='bold 14px "Trebuchet MS",sans-serif'
  for(const p of points) {
    const {id,x,y,label,main}=p
    const name=reviewStation(state,id)
    const width=Math.min(182,46+ctx.measureText(label).width)
    const hit={id:'review:'+id,summary:label,detail:tr(name)}
    addMarker('problem:review-'+p.role+'-'+id,x,y,2.27,width,main?23:20,hit,()=>drawReviewStamp(p,width),0,40)
  }
  ctx.restore()
}

function inspectReview(id) {
  const win=panels.lastElementChild
  if(!win?.review) return
  const [type,n]=id.split(':')
  if(id===win.review.focus) return
  const o=reviewEquipment(state,id)
  if(o) return openStation(state,o)
  if(type==='warehouse') return openPanel('storage')
  if(type==='part') return openPanel('parts')
  if(type==='stock') return openSupply(+n)
  if(id==='cart') return openPanel('cart')
  if(id==='lift') return openPanel('shipping')
  changeFloorPeriod(state,win,'live')
}

// The same observations are narrated in the language selected at the desk.
registerLocale(`
Gebremst durch {0}|Held up by {0}|Freiné par {0}|Rallentato da {0}|Frenado por {0}|遅れの原因は{0}|受阻原因：{0}
Hier blieb Arbeit liegen|Work piled up here|Le travail s’accumulait ici|Qui il lavoro si accumulava|Aquí se acumuló trabajo|ここで仕事が滞留|工作在这里堆积
Hier warteten wir auf Teile|We waited for parts here|Ici, on attendait les pièces|Qui si aspettavano i pezzi|Aquí se esperaban piezas|ここで部品待ち|此处曾经等料
Transport prüfen|Inspect transport|Vérifier le transport|Controlla il trasporto|Revisar el transporte|運搬を確認|检查运输
Lager prüfen|Inspect warehouse|Vérifier le stock|Controlla magazzino|Revisar almacén|倉庫を確認|检查仓库
Stillstand an diesem Posten|This station held up the line|Ce poste freinait la chaîne|Qui la linea rallentava|Este puesto frenó la línea|この工程で遅延|此工位拖慢生产
Im Lager lag das Material. An der Maschine lag nur die Bestellung.|The warehouse had the supplies. The machine had the order slip.|La matière était au dépôt. À la machine, on n’avait que la commande.|Il materiale era in magazzino. Alla macchina avevamo solo l’ordine.|El material estaba en el almacén. En la máquina solo teníamos el pedido.|材料は倉庫に。機械の前には注文書だけでした。|原料在仓库，机器旁只有订单。
Vor mir stapelten sich die Teile. Schneller ging es an dieser Maschine einfach nicht.|Parts piled up in front of me. This machine just couldn't go any faster.|Les pièces s’entassaient devant moi. Cette machine était à fond.|I pezzi si accumulavano. Questa macchina faceva quello che poteva.|Se me acumulaban las piezas. La máquina ya iba a tope.|部品が山積み。機械はこれでも精いっぱいでした。|零件堆到了跟前，机器已经开到最快了。
Nebenan warteten sie auf meine Teile. Ich hatte noch alle Hände voll zu tun.|Next door they waited for my parts. I still had my hands full.|À côté, on attendait mes pièces. J’avais encore fort à faire.|Accanto aspettavano i miei pezzi. Io avevo ancora le mani piene.|Al lado esperaban mis piezas. Yo seguía hasta arriba de trabajo.|隣では部品待ち。こちらはまだ手いっぱいでした。|隔壁等着我的零件，我却忙得腾不开手。
Die Maschine war schneller als ich. Rücken Sie den Packtisch näher ran, dann schaffe ich mehr Fahrten.|The machine beat me to it. Move packing closer and I can make more trips.|La machine était plus rapide que moi. Rapprochez la table pour que je fasse plus de trajets.|La macchina era più veloce di me. Avvicini il banco, così faccio più giri.|La máquina fue más rápida que yo. Acerque la mesa y haré más viajes.|機械に追いつけませんでした。梱包台を近づければ、もっと往復できます。|我赶不上机器。把包装台挪近点，我就能多跑几趟。
Hier wartete die Ware auf den Wagen. Eine schnellere Maschine hätte bloß den Stapel erhöht.|Goods waited for pickup here. A faster machine would only have made a taller pile.|Ici, les produits attendaient le chariot. Une machine plus rapide aurait juste fait une pile plus haute.|Qui la merce aspettava il carrello. Una macchina più veloce avrebbe solo alzato la pila.|Aquí se esperaba al carro. Una máquina más rápida solo habría hecho una pila más alta.|ここで台車待ち。機械を速くしても山が高くなるだけです。|货在等推车。机器再快也只会堆得更高。
Hier fehlten Lieferungen vom Wagen. Ein zweiter Packtisch hätte mitgewartet.|We were waiting for the cart. A second table would have waited too.|On attendait le chariot. Une deuxième table aurait attendu aussi.|Si aspettava il carrello. Anche un secondo banco avrebbe aspettato.|Se esperaba al carro. Una segunda mesa también habría esperado.|台車が来ませんでした。梱包台を増やしても、一緒に待つだけです。|车没送来货，再添张包装台也只能一起等。
Ein Feld pro Tag. Orange zeigt Wartezeiten durch diesen Engpass.|One mark per day. Orange shows delays from this bottleneck.|Une case par jour. L’orange indique les retards dus à ce blocage.|Una casella al giorno. L’arancione mostra i ritardi dovuti a questo blocco.|Una casilla por día. El naranja indica retrasos por este atasco.|1マスが1日。オレンジはこの問題で待ち時間があった日です。|每格一天，橙色表示因该瓶颈发生等待。
Öffnet die Station in der laufenden Fabrik.|Open this station in the live factory.|Ouvrir le poste dans l’atelier actuel.|Apri la postazione nella fabbrica attuale.|Abrir el puesto en la fábrica actual.|現在の工場でこの工程を開きます。|在当前工厂中打开此工位。
Jetzt|Now|Maintenant|Ora|Ahora|現在|现在
Vor 30 Tagen|30 days ago|Il y a 30 jours|30 giorni fa|Hace 30 días|30日前|30天前
Leerlauf|Idle|À l’arrêt|In attesa|En espera|手待ち|空等
Hier ging Zeit verloren|Where we lost time|Où le temps s’est perdu|Dove abbiamo perso tempo|Dónde perdimos tiempo|時間を取られた箇所|耗时最多的地方
Hier stockte der Materialfluss|Where the line stalled|Où la chaîne a ralenti|Dove si è fermata la linea|Dónde se atascó la línea|流れが滞った箇所|物料在这里受阻
Hier gab es keinen gemessenen Engpass.|No bottleneck was recorded here.|Aucun blocage relevé à ce poste.|Nessun collo di bottiglia rilevato qui.|Aquí no se registraron atascos.|ここでは作業の滞りは記録されていません。|这里未记录到瓶颈。
Noch kein Engpass im Rückblick. Die Halle läuft weiter.|No bottleneck recorded in this period.|Aucun blocage relevé sur cette période.|Nessun blocco registrato in questo periodo.|No se registraron atascos en este periodo.|この期間に滞りの記録はありません。|这段时间未记录到瓶颈。
Alle wollten durch dieselbe Tür. Der Wagen war zu höflich.|Everyone wanted the same doorway. The cart was too polite.|Tout le monde voulait passer par la même porte. Le chariot a été trop poli.|Tutti volevano la stessa porta. Il carrello è stato troppo cortese.|Todos querían pasar por la misma puerta. El carro fue demasiado educado.|みんな同じ出入口に殺到。台車は遠慮しすぎたんです。|大家都要走同一扇门。小推车太客气了。
Die Maschine stand. Wir hatten Zeit, die Anleitung zu lesen.|The machine stopped. We finally had time to read the manual.|La machine était en panne. On a enfin pu lire la notice.|Macchina ferma. Abbiamo avuto tempo di leggere il manuale.|Se paró la máquina. Por fin pudimos leer el manual.|機械が止まって、ようやく説明書を読む時間ができました。|机器停了。我们终于有空看说明书了。
Die Stelle war frei. Die Arbeit leider auch.|The post was vacant. The work was still here.|Le poste était vacant. Le travail, lui, était bien là.|Il posto era vacante. Il lavoro c’era eccome.|El puesto estaba vacante. El trabajo seguía allí.|持ち場は空席。仕事だけが出勤していました。|岗位空着，活儿倒是没少。
Der Weg war dicht. Mit Hupen allein kommen wir hier nicht weiter.|The way was blocked. Honking only gets you so far.|Le passage était bloqué. Klaxonner ne dégage pas la voie.|Il passaggio era bloccato. Il clacson non fa miracoli.|El paso estaba bloqueado. Tocar el claxon no hace milagros.|道が塞がっていました。クラクションでは道は開きません。|路堵了。光按喇叭可过不去。
Uns fehlte Material. Aus dem Lieferschein ließ sich wenig herstellen.|We ran out of material. The delivery slip proved hard to machine.|Pas de matière. Difficile d’usiner le bon de livraison.|Mancava il materiale. Con la bolla abbiamo prodotto ben poco.|Faltaba material. Con el albarán no fabricamos gran cosa.|材料が足りません。納品書では加工のしようもありません。|缺原料。光靠送货单可造不出什么。
Die Teile fehlten. Mit einer halben Lieferung fängt man hier wenig an.|We were short of parts. Half a delivery is no use here.|Il manquait des pièces. Une demi-livraison ne suffit pas.|Mancavano i pezzi. Con mezza fornitura si fa poco.|Faltaban piezas. Con media entrega se hace poco.|部品が足りず、半分届いても作業が進みません。|缺了零件。只来半批可开不了工。
Der Wagen kam mit dem Abholen nicht hinterher.|The cart couldn't keep up with pickups.|Le chariot ne suivait pas le rythme.|Il carrello non riusciva a ritirare tutto in tempo.|El carro no daba abasto con las recogidas.|台車の回収が追いつきませんでした。|推车来不及把货运走。
Mit dem Einpacken kamen wir kaum hinterher. Die Ware stand schon Schlange.|Packing couldn't keep up. Even the goods had to queue.|On n’arrivait plus à emballer assez vite. Les produits faisaient la queue.|Non riuscivamo a imballare tutto. La merce faceva già la fila.|No dábamos abasto embalando. Hasta la mercancía hacía cola.|梱包が追いつかず、品物まで行列を作りました。|包装忙不过来，货物都排起长队了。
Die Ware war verpackt. Nur weg war sie noch lange nicht.|The goods were packed. Leaving was another matter.|La marchandise était emballée. Pour partir, c’était une autre histoire.|La merce era imballata. Partire era un’altra storia.|La mercancía estaba embalada. Salir ya era otra historia.|梱包は終わっても、出荷はまだ先でした。|货是打包好了，离发出去还远着呢。
An dieser Stelle kam die Arbeit ins Stocken.|Work slowed down here.|C’est ici que le travail a ralenti.|Qui il lavoro è rallentato.|Aquí se frenó el trabajo.|ここで作業が滞りました。|这里的工作一度受阻。
Zeigt, was den Betrieb gerade aufhält.|See what is holding up work now.|Voir ce qui bloque le travail en ce moment.|Mostra cosa rallenta il lavoro ora.|Ver qué frena el trabajo ahora.|今の作業を妨げているものを表示します。|查看此刻阻碍生产的问题。
Zeigt frühere Engpässe und ihre Folgen in der Halle.|See past bottlenecks and their effects on the floor.|Voir les blocages passés et leurs effets dans l’atelier.|Vedi i blocchi passati e gli effetti nel reparto.|Ver los atascos anteriores y sus efectos en la fábrica.|過去の滞りと現場への影響を表示します。|查看先前的瓶颈及其对车间的影响。
Zeigt den nächsten Zeitverlust im Rückblick.|Show the next delay in this review.|Voir le retard suivant de cette période.|Mostra il ritardo successivo del periodo.|Ver la siguiente demora del periodo.|次に時間を取られた箇所を表示します。|查看这段时间的下一处延误。
`)
