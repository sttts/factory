'use strict'

// Reopening the same page must not advance the joke or recommend a purchase.
const readingTips={
  cart:['Teilewagen','panel:cart',
    'Wenn zwei Packtische auf denselben Wagen warten, prüfen Sie erst seine Strecke. Der dritte Tisch verkürzt nur die Schlange im Möbelhaus.'],
  door:['Schicht & Pausen','panel:shift',
    'Bevor Sie eine zweite Tür kaufen, versetzen Sie die Pausen. Zwei Schichten passen prima durch eine Tür. Nacheinander.'],
  pair:['Maschinen','panel:press0',
    'Bei zwei passenden Hälften zählt die langsamere. Hundert Deckel und kein Boden ergeben exakt null Dosen. Ich hab zweimal gerechnet.'],
  parts:['Vorfertigung','panel:parts',
    'Fehlt eine Schraube, prüfen Sie die Zulieferung vor dem Maschinenkauf. Die neue Maschine wartet übrigens auf dieselbe Schraube.'],
  stock:['Einkauf','panel:market',
    'Vergleichen Sie Vorrat und Ankunft der Lieferung. Pünktlich am Tag nach dem Stillstand ist auch zu spät.'],
  buffer:['Takt & Puffer','drumRead:flow',
    'Ein kleiner Vorrat direkt vor dem Engpass schützt ihn vor Lieferpausen. Am anderen Ende der Halle schützt er vor allem den Fußboden.'],
  pace:['Takt & Puffer','drumRead:flow',
    'Wenn die Maschine auf Freigabe wartet, lassen Sie sie ruhig. Sie spart gerade Lagerplatz. Ich habe dafür früher einen ganzen Schrank gebraucht.'],
  wear:['Engpässe','panel:constraints',
    'Warten Sie den Taktgeber vor dem Ausfall. Wenn der steht, hat die ganze Halle Pause. Sogar die Kollegen, die gerade aus der Pause kommen.'],
  orders:['Auftragsbuch','panel:order',
    'Steht die Halle ohne Auftrag, sitzt der Engpass im Verkauf. Die Presse hat schon dreimal beim Kunden angerufen. Sie kommt nicht durch.'],
  cost:['Kalkulation','panel:estimate',
    'Vergleichen Sie, was pro Stunde am Engpass übrig bleibt. Ein großer Auftrag kann auch einfach sehr viel Zeit zum Geldverlieren bieten.'],
  shipping:['Versand','panel:shipping',
    'Prüfen Sie, was wirklich rausgeht. Wenn die Fertigung Rekorde meldet und der Versand nichts davon weiß, feiern Sie gerade den Lagerbestand.'],
  again:['Engpässe','panel:constraints',
    'Nach jedem Umbau suchen Sie den Engpass neu. Man erkennt ihn daran, dass er jetzt woanders steht und unschuldig guckt.']
}

// Each note retains its original postscript, even when the next topic depends on a different shop.
const readingPostscript={
  1:'Ich lese gerade »Das Ziel«, Chef. Darf ich Ihren Rotstift haben?',
  2:'Habe die wichtigen Stellen markiert. Wir brauchen einen neuen Rotstift.',
  4:'Dr. Folie nennt das Betriebsberatung. Bei mir heißt es noch Ablage.',
  6:'Die letzte Sitzung habe ich schon mal geleitet. Sie waren ja kurz auf dem Flur.',
  8:'Der Schildermaler fragt, ob er »Sekretärin« noch festschrauben soll.',
  10:'Noch ein Kapitel, Chef, und Sie sagen den Leuten, dass ich in einer Besprechung bin.',
  12:'Bin durch. Ihren Stuhl habe ich nur mal probeweise höher gestellt.'
}

function freshReading(s) {
  const notes=s.hilde?.reading
  return notes?.length&&notes.length<readingSubjects.length&&notes.at(-1).month<s.month
}

function readingLabel(s) {
  return freshReading(s)?'Hilde hat weitergelesen':s.hilde?.reading?.length?'Hildes Randnotizen':'Hilde liest »The Goal«'
}

function readingInvitation(s) {
  return '<button class="reading-invite" data-action="drumRead:open"><b aria-hidden="true" translate="no">THE<br>GOAL</b>'+
    '<span>'+readingLabel(s)+'</span></button>'
}

// Reading is opt-in. The month only brings a new invitation, never a popup or a change of staff.
function turnReadingPage(s,win,key) {
  const last=(s.hilde?.reading?.length||0)-1
  const content=win.querySelector('.content')
  const page=win.readingPage
  if(key==='flow'||key==='basics') {
    if(win.dataset.kind!=='production') openPanel('production')
    const panel=panels.lastElementChild
    if(!productionDesk(panel)) return
    delete panel.readingPage
    if(key==='basics') drumLesson(panel,'start')
    else changeFloorPeriod(s,panel,'drum')
    return
  }
  if(key==='open') {
    win.readingScroll=content.scrollTop
    win.readingPage=last<0||freshReading(s)?readNextPage(s):last
    if(win.review?.lesson) {
      win.review.lesson=0
      if(win.scope>0) delete win.review
    }
  } else if(!Number.isInteger(page)) return
  else if(key==='prev') win.readingPage=Math.max(page-1,0)
  else if(key==='next') win.readingPage=page<last?page+1:readNextPage(s)??last
  else if(key==='done') delete win.readingPage
  else return
  panels.layoutKey=null
  updateUI(true)
  content.scrollTop=key==='done'?win.readingScroll:0
  const target=key==='done'?'[data-action="drumRead:open"],[data-action="drumLesson:start"]':
    key==='prev'&&win.readingPage?'[data-action="drumRead:prev"]':'[data-action="drumRead:next"],[data-action="drumRead:done"]'
  content.querySelector(target)?.focus({preventScroll:true})
  frameMachine(s,true)
  projectCamera()
  sceneDirty=true
}

// The note stays verbatim. Offer an editable shortcut only if it still fits today's hall.
function readingShortcut(s,key) {
  if(key!=='cart') return ''
  const site=directCartDoor(s)
  if(!site) return ''
  const distance=route(s,cartStops(s).at(-1),deliveryPoint(s)).length
  if(distance<=2) return ''
  return '<div class="book-shortcut"><span>'+tr('Einfache Strecke')+' · '+distance+' → 2 '+tr('Felder')+'</span>'+
    button(tr('Durchgang planen')+' · '+tr(mark(DOOR_COST)),'readingDoor:'+site.y)+'</div>'
}

function readingPage(s,index) {
  const notes=s.hilde.reading
  const note=notes[index]
  const [label,action,quip]=readingTips[note.key]
  const page=index+1
  const ps=readingPostscript[page]
  const face=page===readingSubjects.length?'joy':page>=8?'brow':page%2?'listen':'proud'
  const heading='<div class="drum-head"><strong>Hildes Randnotizen</strong><small translate="no">The Goal · '+
    page+' / '+readingSubjects.length+'</small></div>'
  const text='<div class="hilde-speech drum-guide">'+hildePortrait(face)+'<div><strong>Hilde Band</strong>'+
    '<p>„'+tr(quip)+'“</p></div></div>'
  const margin=ps?'<p class="reading-ps"><b translate="no">P. S.</b> <span>'+ps+'</span></p>':''
  const go=button(label,action)+(action==='drumRead:flow'?'':button('Hilde erklärt’s','drumRead:basics'))
  const prev=index?button('Zurück','drumRead:prev'):''
  const next=page<readingSubjects.length?button('Weiterlesen','drumRead:next'):''
  return '<section class="floor-report drum-sheet lesson reading">'+heading+text+margin+readingShortcut(s,note.key)+group(go)+'</section>'+
    group(prev,next,button('Fertig','drumRead:done'))
}

registerLocale(`
Felder|tiles|cases|caselle|casillas|マス|格
Weg zum Packtisch|Trip to the packing table|Trajet vers l’emballage|Percorso per l’imballaggio|Trayecto hasta la mesa de embalaje|梱包台への道のり|前往包装台
Hildes Randnotizen|Hilde’s notes|Notes d’Hilde|Appunti di Hilde|Notas de Hilde|ヒルデの書き込み|希尔德的批注
Hilde hat weitergelesen|Hilde’s next tip|Hilde a continué sa lecture|Hilde ha letto ancora|Hilde siguió leyendo|ヒルデの読書便り|希尔德又读了几页
Weiterlesen|Read on|Lire la suite|Continua|Seguir leyendo|続きを読む|接着读
Hilde liest »The Goal«|Hilde reads The Goal|Hilde lit The Goal|Hilde legge The Goal|Hilde lee The Goal|ヒルデと読む『ザ・ゴール』|希尔德读《目标》
Zeigt Hildes nächsten Tipp für den Betrieb.|See Hilde’s next tip for the factory.|Voir le prochain conseil d’Hilde.|Mostra il prossimo consiglio di Hilde.|Ver el siguiente consejo de Hilde.|ヒルデの次の経営ヒントを表示。|查看希尔德的下一条工厂建议。
Wenn zwei Packtische auf denselben Wagen warten, prüfen Sie erst seine Strecke. Der dritte Tisch verkürzt nur die Schlange im Möbelhaus.|If two tables wait for the same cart, check its route. A third table only shortens the queue at the furniture shop.|Deux tables attendent le même chariot ? Vérifiez son trajet. Une troisième ne raccourcit que la file chez le marchand de meubles.|Due banchi aspettano lo stesso carrello? Controlli il percorso. Il terzo accorcia solo la coda al mobilificio.|Si dos mesas esperan al mismo carro, revise la ruta. La tercera solo acorta la cola en la mueblería.|梱包台二つが同じ台車を待つなら、まず経路を確認しましょう。三台目で短くなるのは家具店の行列だけです。|两张包装台等一辆推车，先查路线。再买一张，缩短的只是家具店的队伍。
Bevor Sie eine zweite Tür kaufen, versetzen Sie die Pausen. Zwei Schichten passen prima durch eine Tür. Nacheinander.|Before buying a second door, stagger breaks. Two shifts fit through one door beautifully. In turns.|Avant d’acheter une porte, décalez les pauses. Deux équipes passent très bien par une porte. À tour de rôle.|Prima di comprare una seconda porta, scaglioni le pause. Due squadre passano benissimo dalla stessa porta. Una alla volta.|Antes de comprar otra puerta, escalone los descansos. Dos turnos caben por una puerta. De uno en uno.|ドアを増やす前に休憩をずらしましょう。二班ともドア一枚で通れます。順番なら。|先把休息时间错开，再考虑加门。两班人过一道门，绰绰有余。排好先后就行。
Bei zwei passenden Hälften zählt die langsamere. Hundert Deckel und kein Boden ergeben exakt null Dosen. Ich hab zweimal gerechnet.|With matching halves, the slower one sets the pace. A hundred lids and no bottoms make precisely zero cans. I checked twice.|Pour deux pièces à assembler, la plus lente donne le rythme. Cent couvercles et aucun fond font zéro boîte. J’ai recompté.|Quando servono due metà, comanda la più lenta. Cento coperchi senza fondi fanno zero lattine. Ho rifatto i conti.|Si hacen falta dos mitades, manda la más lenta. Cien tapas sin fondos dan cero latas. Lo calculé dos veces.|対になる部品は遅い方で決まります。ふた百枚、底ゼロ枚。缶はゼロ個。二度計算しました。|配对生产，慢的那半决定产量。一百个盖、零个底，正好做零个罐。我算了两遍。
Fehlt eine Schraube, prüfen Sie die Zulieferung vor dem Maschinenkauf. Die neue Maschine wartet übrigens auf dieselbe Schraube.|If a screw is missing, check supply before buying a machine. The new one will need the very same screw.|Il manque une vis ? Vérifiez les livraisons avant d’acheter une machine. La neuve attendra la même vis.|Manca una vite? Controlli la fornitura prima di comprare una macchina. Anche la nuova aspetterà la stessa vite.|Si falta un tornillo, revise el suministro antes de comprar maquinaria. La nueva máquina esperará el mismo tornillo.|ねじが足りなければ機械を買う前に仕入れを確認。新しい機械もそのねじを待ちます。|缺一颗螺丝，先查供货再买机器。新机器等的也是这颗螺丝。
Vergleichen Sie Vorrat und Ankunft der Lieferung. Pünktlich am Tag nach dem Stillstand ist auch zu spät.|Compare stock cover with delivery time. Our cheapest supplier is punctual. Always one day after the line stops.|Comparez le stock et la date de livraison. Notre fournisseur le moins cher est ponctuel. Toujours le lendemain de l’arrêt.|Confronti autonomia e consegna. Il fornitore più economico è puntuale. Sempre il giorno dopo il fermo.|Compare existencias y fecha de entrega. El proveedor más barato es puntual. Siempre el día después del parón.|在庫がいつまで持つか、入荷日と比べましょう。最安の業者は時間厳守。いつも操業停止の翌日です。|对一下库存能撑到哪天、货哪天到。最便宜的供应商很准时，总在停工后一天到。
Ein kleiner Vorrat direkt vor dem Engpass schützt ihn vor Lieferpausen. Am anderen Ende der Halle schützt er vor allem den Fußboden.|Keep a little stock just before the bottleneck to cover delays. At the far end of the hall it mostly protects the floor.|Un petit stock juste avant le goulot le protège des retards. À l’autre bout de l’atelier, il protège surtout le parquet.|Una piccola scorta subito prima del collo lo protegge dai ritardi. In fondo al capannone protegge il pavimento.|Una reserva justo antes del cuello lo protege de los retrasos. En la otra punta protege el suelo.|制約工程の直前に少し在庫を置けば遅れを吸収できます。工場の反対側だと守れるのは床くらいです。|瓶颈前留点存货能防延误。放在车间另一头，主要能保护地板。
Wenn die Maschine auf Freigabe wartet, lassen Sie sie ruhig. Sie spart gerade Lagerplatz. Ich habe dafür früher einen ganzen Schrank gebraucht.|If a machine is waiting for release, let it. It’s saving storage space. I used to need an entire filing cabinet for that.|Si la machine attend le feu vert, laissez-la. Elle économise de la place. Moi, il me fallait une armoire entière pour ça.|Se una macchina aspetta il via, la lasci fare. Risparmia spazio. A me prima serviva un armadio intero.|Si la máquina espera permiso, déjela. Ahorra espacio. Yo necesitaba un archivador entero para eso.|着手待ちの機械はそのままで。在庫スペースを節約中です。私はそのために書棚一本使っていました。|机器在等放行就让它等。它在省库位。以前我得用掉一整个柜子才能办到。
Warten Sie den Taktgeber vor dem Ausfall. Wenn der steht, hat die ganze Halle Pause. Sogar die Kollegen, die gerade aus der Pause kommen.|Service the pacemaker before it breaks. If it stops, the whole hall takes a break. Including everyone just back from one.|Entretenez le poste clé avant la panne. Sinon tout l’atelier part en pause. Même ceux qui en reviennent.|Faccia manutenzione prima del guasto al punto critico. Se si ferma, pausa per tutti. Anche per chi ne è appena tornato.|Revise el puesto que marca el ritmo antes de la avería. Si para, todos descansan. Hasta los que acaban de volver del descanso.|基準工程は壊れる前に整備を。止まれば全員休憩。休憩から戻った人もです。|节拍工位要在故障前保养。它一停，全车间都休息。刚休息完的人也一样。
Steht die Halle ohne Auftrag, sitzt der Engpass im Verkauf. Die Presse hat schon dreimal beim Kunden angerufen. Sie kommt nicht durch.|If the hall has no orders, sales is the bottleneck. The press tried calling the customer three times. It can’t get through.|Sans commande, le goulot est aux ventes. La presse a déjà appelé trois fois le client. Ça ne passe pas.|Se mancano ordini il collo è alle vendite. La pressa ha già chiamato tre volte il cliente. Sempre occupato.|Sin pedidos, el cuello está en ventas. La prensa ya ha llamado tres veces al cliente. No consigue hablar con él.|受注がなければ制約は営業です。プレス機はお客様に三度電話しましたが、つながりません。|没订单，瓶颈就在销售部。冲床给客户打了三通电话，没打通。
Vergleichen Sie, was pro Stunde am Engpass übrig bleibt. Ein großer Auftrag kann auch einfach sehr viel Zeit zum Geldverlieren bieten.|Compare what each bottleneck hour earns. A large order may simply give you more time to lose money.|Comparez la marge par heure au goulot. Une grosse commande peut aussi laisser beaucoup de temps pour perdre de l’argent.|Confronti il margine per ora al collo di bottiglia. Una grossa commessa può solo dare più tempo per perdere soldi.|Compare el margen por hora en el cuello. Un gran pedido puede darle mucho tiempo para perder dinero.|制約工程の一時間当たりの利益を比較しましょう。大型受注は赤字を出す時間もたっぷりです。|比比瓶颈每小时能挣多少。大订单也可能只是让您有更多时间亏钱。
Prüfen Sie, was wirklich rausgeht. Wenn die Fertigung Rekorde meldet und der Versand nichts davon weiß, feiern Sie gerade den Lagerbestand.|Check what actually ships. If production sets records nobody in shipping knows about, you’re celebrating inventory.|Vérifiez les expéditions. Si l’atelier bat des records à l’insu du quai, vous fêtez votre stock.|Controlli cosa parte davvero. Se la produzione fa record all’insaputa delle spedizioni, sta festeggiando il magazzino.|Mire qué sale de verdad. Si producción bate récords y expedición ni se entera, está celebrando las existencias.|実際の出荷を確認してください。生産記録を出荷係が知らなければ、お祝いの主役は在庫です。|查查实际发了多少货。生产破了纪录，发货部却没听说，那您庆祝的是库存。
Nach jedem Umbau suchen Sie den Engpass neu. Man erkennt ihn daran, dass er jetzt woanders steht und unschuldig guckt.|After a refit, look for the new bottleneck. It’ll be standing somewhere else, looking innocent.|Après chaque réaménagement, cherchez le nouveau goulot. Il est ailleurs et prend un air innocent.|Dopo ogni modifica cerchi il collo di bottiglia. Sarà altrove, con aria innocente.|Tras cada reforma, vuelva a buscar el cuello de botella. Estará en otro sitio, con cara de inocente.|改装のたびに制約を探し直しましょう。別の場所で何食わぬ顔をしています。|每次改造后都重新找瓶颈。它已经换了地方，一脸无辜。
Ich lese gerade »Das Ziel«, Chef. Darf ich Ihren Rotstift haben?|I’m reading The Goal, boss. May I borrow your red pencil?|Je lis Le But, patron. Je peux emprunter votre crayon rouge ?|Leggo L’obiettivo, capo. Mi presta la matita rossa?|Estoy leyendo La meta, jefe. ¿Me presta su lápiz rojo?|社長、『ザ・ゴール』を読んでいます。赤鉛筆をお借りしても？|老板，我在读《目标》。借您的红笔用用？
Habe die wichtigen Stellen markiert. Wir brauchen einen neuen Rotstift.|I marked the important bits. We need another red pencil.|J’ai souligné l’essentiel. Il faut un nouveau crayon rouge.|Ho segnato i punti importanti. Serve un’altra matita rossa.|He marcado lo importante. Necesitamos otro lápiz rojo.|大事な所に線を引きました。赤鉛筆の追加をお願いします。|重点都画好了。咱们需要一支新红笔。
Dr. Folie nennt das Betriebsberatung. Bei mir heißt es noch Ablage.|Dr Folie calls this consultancy. On my timesheet it’s still filing.|Le Dr Folie appelle ça du conseil. Sur ma fiche, c’est encore du classement.|Il dottor Folie lo chiama consulenza. Sul mio cedolino è ancora archivio.|El doctor Folie lo llama consultoría. En mi nómina sigue siendo archivo.|フォーリエ先生なら経営相談。私の勤務表ではまだ書類整理です。|弗利博士管这叫管理咨询。我的工时表上还叫归档。
Die letzte Sitzung habe ich schon mal geleitet. Sie waren ja kurz auf dem Flur.|I chaired the meeting. You were busy, after all.|J’ai présidé la réunion. Vous étiez occupé.|Ho presieduto la riunione. Lei era occupato.|Presidí la reunión. Usted estaba ocupado.|会議の司会は私が。社長はお忙しいですから。|这回会议我主持了。您不是忙吗。
Der Schildermaler fragt, ob er »Sekretärin« noch festschrauben soll.|The signwriter asks if it’s worth screwing “Secretary” back on.|Le peintre demande si ça vaut encore la peine de visser « Secrétaire ».|Il tecnico chiede se valga ancora la pena avvitare la targa «Segretaria».|El rotulista pregunta si todavía merece la pena atornillar «Secretaria».|看板屋さんが「秘書」の札をまだネジ留めするのかと。|做门牌的问，“秘书”这两个字还用拧紧吗？
Noch ein Kapitel, Chef, und Sie sagen den Leuten, dass ich in einer Besprechung bin.|One more chapter, boss, and you’ll be telling callers I’m in a meeting.|Encore un chapitre, patron, et c’est vous qui direz que je suis en réunion.|Ancora un capitolo, capo, e sarà lei a dire che sono in riunione.|Un capítulo más, jefe, y será usted quien diga que estoy reunida.|社長、あと一章で「ただいま会議中です」と電話に出るのはそちらですよ。|再读一章，老板，就该您替我接电话，说我正在开会了。
Bin durch. Ihren Stuhl habe ich nur mal probeweise höher gestellt.|Finished. I raised your chair a little. Just a test.|J’ai fini. J’ai monté votre fauteuil d’un cran. Pour essayer.|Finito. Ho alzato un po’ la sua poltrona. Solo per prova.|Terminé. Subí un poco su sillón. Solo para probar.|読み終えました。社長の椅子を少し上げたのは、試しただけです。|读完了。您的椅子我调高了一点。就试试。
`)
