'use strict'

// The first remarks are quieter, the last are blunter. Each position is a durable ID within its subject.
const floorScenes={}
function floorScene(kind,fact,observations,proposals,reuse=false) {
  const [first,advice,...more]=reuse?briefingLines[kind]:[]
  const observe=registerLocale(observations),propose=registerLocale(proposals)
  if(reuse) {
    observe.unshift(first,...more)
    propose.push(advice)
  }
  floorScenes[kind]={fact:registerLocale(fact)[0],observe,propose}
}

// Missing raw inputs and parts share a pool to avoid replaying the same stockroom jokes.
function floorSubject(kind) {
  return kind==='part'?'material':kind
}

// Select once as the knock begins. Each subject uses every observation before starting another round.
function startFloorLine(s,b,v,w) {
  if(v.voice!==undefined||!w) return
  const subject=floorSubject(v.key.split('-')[0])
  const scene=floorScenes[subject]
  if(!scene) return
  const {trust,mood}=rapport(s,w)
  const n=scene.observe.length
  const mask=(1<<n)-1,previous=(b.voices??={})[subject]&mask
  const heard=previous===mask?0:previous
  const seed=(s.network.district?.seed||0)+w.serial+w.trait
  const blunt=trust>=65||mood<42||s.hours>8
  const offset=previous===mask?Math.floor(random(districtStream(seed,b.count))*n):seed
  const start=(offset%Math.ceil(n/2)+(blunt?Math.floor(n/2):0))%n

  // Before reusing a proposal, try an observation with a different remedy line.
  const tried=i=>heard&(1<<i)
  const used=scene.observe.map((_,i)=>tried(i)?i%scene.propose.length:-1)
  for(const preferFresh of [true,false]) {
    for(let i=0;i<n;i++) {
      const index=(start+i)%n
      if(tried(index)||preferFresh&&used.includes(index%scene.propose.length)) continue
      v.voice=index
      b.voices[subject]=heard|(1<<index)
      return
    }
  }
}

// Old saves may have no choice or the exhausted marker 8. Give both a stable spoken line.
function floorLine(s,v,t,beat) {
  const subject=floorSubject(t?.kind),scene=floorScenes[subject]
  if(!scene) return ''
  const index=v.voice<scene.observe.length?v.voice:(v.serial+s.briefings.count)%scene.observe.length
  if(beat==='propose'&&subject==='chat'&&!canAddDoor(s)) return staggerAdvice
  const lines=scene[beat]
  return lines[index%lines.length]||scene.fact
}

// A reloaded visit can outlive the problem or the order that cleared it.
const [pastProblem,pastAdvice,orderedAdvice]=registerLocale(`
Ich wollte Ihnen ein Problem bringen. Unterwegs ist es mir abhandengekommen.|I was bringing you a problem. I seem to have lost it on the way.|Je vous apportais un problème. Je l’ai perdu en chemin.|Le portavo un problema. Devo averlo perso per strada.|Le traía un problema. Se me ha perdido por el camino.|問題をお持ちしたのですが、途中でなくしてしまいました。|本想给您带个难题来，结果半路上弄丢了。
Lassen wir es dabei. Sonst fällt uns noch eine Lösung ein.|Let’s leave it there before we come up with a solution.|Restons-en là. On risquerait de trouver une solution.|Lasciamo stare. Rischiamo di trovare una soluzione.|Dejémoslo así, no vaya a ser que encontremos una solución.|この辺にしておきましょう。うっかり解決策が浮かぶ前に。|就这样吧。再聊下去，真要想出解决办法了。
Der Auftrag ist raus. Das war der Teil, für den wir Sie brauchten.|The order’s in. That was the bit we needed you for.|L’ordre est donné. C’est pour cette partie qu’on avait besoin de vous.|L’ordine è partito. Era per quello che ci serviva lei.|La orden ya está dada. Para esa parte le necesitábamos.|手配は済みました。社長が必要だったのはそこまでです。|单子下好了。需要您出马的就是这一步。
`)

const [staggerAdvice]=registerLocale(`
Versetzen wir die Pausen. Dann hat der Wagen auch mal freie Bahn.|Stagger the breaks so the trolley gets a turn.|Décalons les pauses pour laisser passer le chariot.|Scaglioniamo le pause per lasciar passare il carrello.|Escalonemos los descansos para que pase el carro.|休憩をずらして台車を通しましょう。|错开休息时间，让推车也能过。
`)

floorScene('chat','Der Durchgang ist belegt.|The passage is occupied.|Le passage est occupé.|Il passaggio è occupato.|El paso está ocupado.|通路がふさがっています。|通道被占用了。',`
Im Durchgang dauert ein gutes Gespräch leider länger als ein Auftrag.|A chat in the doorway lasts longer than an order.|Une conversation dans le passage dure plus qu’une commande.|Una chiacchiera sulla porta dura più di un ordine.|Una charla en el paso dura más que un pedido.|通路の立ち話、注文一件より長いんです。|过道里聊一回天，比做一单还久。
Im Durchgang erfährt man alles. Bloß nicht, wann es weitergeht.|You hear everything in the doorway. Except when we can move.|Dans le passage on apprend tout. Sauf quand on pourra passer.|Nel passaggio si sa tutto. Tranne quando si passa.|En el paso te enteras de todo. Menos de cuándo podrás pasar.|通路では何でも聞けます。いつ通れるか以外。|过道里什么都能打听到，就是打听不到几时能走。
Der Durchgang hat jetzt Sprechstunde. Wir warten auf einen Termin.|The doorway holds office hours. We’re waiting for an appointment.|Le passage donne des consultations. On attend un rendez-vous.|Il varco riceve su appuntamento. Aspettiamo il turno.|El paso atiende con cita previa. Aún esperamos turno.|通路は予約制になったようです。順番待ちです。|过道改成了门诊，我们还没挂上号。
Im Durchgang gibt’s die neuesten Nachrichten. Der Wagen kriegt jede Ausgabe.|Latest news in the doorway. The trolley gets every edition.|Les nouvelles du passage. Le chariot reçoit chaque édition.|Notizie all’ingresso. Il carrello riceve ogni edizione.|Noticias del pasillo. Al carro le llegan todas las ediciones.|通路の速報、台車は全号購読中です。|过道新闻，推车一期都没落下。
Im Durchgang wird so viel erzählt, ich weiß schon, was es Sonntag gibt.|So much talk in the doorway I know everyone’s Sunday menu.|À force d’attendre dans le passage, je connais le menu du dimanche.|A furia di aspettare sulla porta so già il menù di domenica.|De tanto esperar en el paso ya sé el menú del domingo.|通路で待つうちに日曜の献立まで覚えました。|堵在过道听闲聊，连周日吃什么都知道了。
Im Durchgang sind wir beim dritten Witz. Der Wagen steht noch beim ersten.|They’re on joke three in the doorway. The trolley’s still on the first.|Troisième blague dans le passage. Le chariot bloque à la première.|Terza barzelletta sulla porta. Il carrello è fermo alla prima.|Tercer chiste en el paso. El carro sigue en el primero.|通路の冗談は三つ目。台車は一つ目から動きません。|过道里讲到第三个笑话了，车还停在第一个。
Der Durchgang ist ein Stammtisch. Es fehlen nur die Stühle.|The doorway’s a social club. All it lacks is chairs.|Le passage est un bistrot. Il manque juste les chaises.|La porta è un circolo. Mancano solo le sedie.|El paso es una tertulia. Solo faltan las sillas.|通路はもう喫茶店です。あとは椅子だけ。|过道都成茶馆了，就差几把椅子。
Den Durchgang bitte in Sprachrohr umbenennen. Durch geht da keiner.|Call that doorway a talking shop. Nobody gets through.|Rebaptisez le passage « salon ». Personne ne passe.|Ribattezziamo il passaggio salotto. Non passa nessuno.|Llamemos al paso salón de charla. No pasa nadie.|通路を談話室に改名しましょう。通れませんから。|过道改名叫闲聊室吧。谁也过不去。
`,`
Eine zweite Tür für den Wagen. Die erste kennt die ganze Geschichte.|A second door for the trolley. The first knows the whole story.|Une deuxième porte pour le chariot. La première sait déjà tout.|Una seconda porta per il carrello. La prima sa già tutto.|Otra puerta para el carro. La primera ya se sabe la historia.|台車に二つ目の扉を。最初の扉はもう全部聞きました。|给推车再开扇门吧。第一扇已经听完整个故事了。
Eine zweite Tür spart Wartezeit. Versetzte Pausen sparen die Tür.|A second door saves time. Staggered breaks save the door.|Une deuxième porte gagne du temps. Décaler les pauses économise la porte.|Una seconda porta fa risparmiare tempo. Le pause sfalsate risparmiano la porta.|Otra puerta ahorra tiempo. Escalonar las pausas ahorra la puerta.|扉を増やせば時短。休憩をずらせば扉代も浮きます。|再开扇门省时间，错开休息省门钱。
Wie wär’s, wenn wir eine zweite Tür hätten? Dann darf der Wagen das Gespräch verpassen.|How about a second door? Let the trolley miss the gossip.|Une seconde porte ? Le chariot pourra rater les potins.|Una seconda porta? Il carrello può perdersi i pettegolezzi.|¿Otra puerta? El carro se puede perder los cotilleos.|扉をもう一つどうです？ 台車は噂話を聞かずに済みます。|再开一道门？推车不听八卦也没关系。
Eine zweite Tür trennt die Laufwege.|A second door separates the routes.|Une deuxième porte sépare les trajets.|Una seconda porta separa i percorsi.|Otra puerta separa los recorridos.|扉を増やせば動線が分かれます。|再开一道门分流。
`)

floorScene('road','Der Weg ist blockiert.|The path is blocked.|Le chemin est bloqué.|La strada è bloccata.|El camino está bloqueado.|経路が塞がれています。|道路受阻。',`
Auf dem Plan ist der Weg frei. Kann ich auf dem Plan liefern?|The route’s clear on paper. Can I deliver on paper?|Sur le plan c’est libre. Je livre sur le plan ?|Sulla pianta si passa. Posso consegnare sulla pianta?|En el plano se pasa. ¿Entrego en el plano?|図面では通れます。図面の上で納品しても？|图纸上能走。我在图纸上送货行吗？
Der Weg hat einen Anfang. Am Rest wird offenbar gespart.|The route has a beginning. Somebody economised on the rest.|Le chemin a un début. On a économisé sur le reste.|Il percorso inizia bene. Sul resto si è risparmiato.|El camino empieza bien. Han ahorrado en el resto.|道の始まりはあります。残りは経費削減でしょうか。|路开了个头，后半截大概省了。
Ich sehe das Ziel. Das ist der ganze Fortschritt.|I can see the destination. That’s as far as I got.|Je vois le but. C’est tout le progrès.|Vedo la meta. È tutto il progresso.|Veo la meta. Hasta ahí he llegado.|行き先は見えます。進捗は以上です。|目的地看得见。进度汇报完毕。
Der Zugang ist wieder besonders exklusiv. Keiner kommt rein.|Very exclusive access. Nobody gets in.|Accès très sélectif. Personne n’entre.|Accesso esclusivo. Non entra nessuno.|Acceso muy exclusivo. No entra nadie.|立ち入りが厳重です。誰も入れません。|入口够讲排场的，谁也进不去。
Der Weg führt bis zum Hindernis. Sehr zuverlässig.|The route gets me to the obstruction every time.|Le chemin mène droit à l’obstacle. Sans faute.|Il percorso porta all’ostacolo. Puntualissimo.|El camino lleva al obstáculo. Sin falta.|障害物までなら毎回確実に着きます。|这条路每次都准时把我送到障碍物前。
Das Ziel ist in Sichtweite. Meine Arme sind kürzer.|It’s within sight. My arms are shorter.|C’est à portée de vue. Mes bras sont plus courts.|È a vista. Le mie braccia sono più corte.|Está a la vista. Mis brazos son más cortos.|目は届きますが、腕の長さが足りません。|眼睛够得着，胳膊够不着。
Sollen wir die Teile jetzt werfen? Ich frage vor dem ersten Versuch.|Are we throwing parts now? Asking before I try.|On lance les pièces maintenant ? Je demande avant l’essai.|Adesso lanciamo i pezzi? Chiedo prima di provare.|¿Ahora lanzamos las piezas? Pregunto antes de probar.|部品は投げるんですか？ 試す前に確認です。|现在改扔零件了？动手前先问一句。
Auf diesem Weg wird höchstens der Rückweg kürzer.|This route only shortens the walk back.|Ce trajet ne raccourcit que le retour.|Qui si accorcia solo il ritorno.|Por aquí solo se acorta la vuelta.|この道で短くなるのは帰り道だけです。|这条路只缩短了回程。
`,`
Erst den Zugang prüfen. Ein Weg braucht auch ein Ende.|Check access first. A route needs an end too.|Vérifions l’accès. Un trajet doit aussi arriver.|Controlliamo l’accesso. Serve anche un arrivo.|Revisemos el acceso. La ruta necesita un final.|まず入口を確認しましょう。道には終点も必要です。|先查入口。路总得有个终点。
Machen wir den Engpass frei, bevor wir noch mehr hinschicken.|Clear the bottleneck before we send more through it.|Libérons le passage avant d’en envoyer plus.|Liberiamo il passaggio prima di mandare altro.|Despejemos el paso antes de enviar más.|追加で運ぶ前に通路を空けましょう。|先疏通，再往这边送。
Ein freier Weg bis zur Übergabe würde mir reichen.|I’d settle for a clear path to the handover.|Un chemin libre jusqu’au relais me suffirait.|Mi basta un passaggio libero fino alla consegna.|Me basta un paso libre hasta la entrega.|受け渡し場所まで通れれば十分です。|给我留条通到交接点的路就行。
Prüfen wir die letzte Kurve. Da muss die Ladung mit.|Check the last bend. The load has to come too.|Voyons le dernier virage. La charge doit passer aussi.|Controlliamo l’ultima curva. Deve passarci anche il carico.|Miremos la última curva. La carga también debe pasar.|最後の角も確認を。荷物も一緒に通ります。|查查最后一个弯。货也得转得过去。
`)

floorScene('wear','Die Wartung ist fällig.|Service is due.|Entretien à faire.|È ora della manutenzione.|Toca mantenimiento.|整備が必要です。|该保养了。',`
Das Klappern hat jetzt einen Refrain.|That rattle has a chorus now.|Le cliquetis a un refrain.|Il rumore ha un ritornello.|El ruido ya tiene estribillo.|ガタガタ音にサビが付きました。|这响声都有副歌了。
Soll das so singen?|Is it meant to sing?|Ça doit chanter ?|Deve cantare così?|¿Tiene que cantar así?|歌う仕様ですか？|它还会唱歌？
Mit etwas Öl hätte ich wieder Ruhe.|A little oil would buy me peace.|Un peu d’huile et je dors tranquille.|Con un po’ d’olio tornerebbe la pace.|Un poco de aceite y vuelve la paz.|油を少し差せば静かになるかと。|添点油就清静了。
Ich kenne jedes Lager am Ton.|I know each bearing by ear.|Je reconnais chaque roulement au son.|Riconosco ogni cuscinetto dal suono.|Reconozco cada rodamiento de oído.|音でどの軸受か分かります。|听声音我能认出每个轴承。
Der Ölfilm ist jetzt ein Kurzfilm.|That oil film is now a short.|Le film d’huile est un court métrage.|Il film d’olio è un corto.|La película de aceite es un corto.|油膜も今や短編映画です。|油膜都快成默片了。
Die Maschine beantragt Frühpension.|The machine wants early retirement.|La machine veut sa préretraite.|La macchina chiede la pensione anticipata.|La máquina pide jubilarse ya.|機械が早期退職を希望しています。|机器申请提前退休。
`,`
Eine Wartung spart uns das Konzert.|Service it and spare us the concert.|Un entretien nous épargnera le concert.|Una revisione ci risparmia il concerto.|Una revisión nos ahorra el concierto.|整備して演奏会を終わらせましょう。|保养一下，音乐会就散场了。
Lieber kurz abschalten als lange reparieren.|A short service beats a long repair.|Mieux vaut une révision qu’une longue panne.|Meglio una breve sosta che una lunga riparazione.|Mejor una parada corta que una avería larga.|長い修理より短い点検を。|停一会儿保养，省得大修。
Warten wir sie, solange wir den Termin bestimmen.|Service it while we still pick the date.|Révisons-la tant qu’on choisit la date.|Facciamo il controllo finché scegliamo noi la data.|Revisémosla mientras podamos elegir fecha.|日程を選べるうちに整備を。|趁还能挑时间，赶紧检修。
`,true)

floorScene('material','Uns fehlt Nachschub.|We need supplies.|Il faut réapprovisionner.|Manca la scorta.|Faltan suministros.|補給が必要です。|缺料了。',`
Im Fach ist Platz. Sehr viel Platz.|There’s room in the bin. Lots.|Le bac a de la place. Beaucoup.|Nel vano c’è spazio. Tanto.|Hay sitio en la caja. Mucho.|棚に空きが。ずいぶんと。|料盒挺宽敞，太宽敞了。
Ich hab den Bestand zweimal gezählt. Ging schnell.|Counted stock twice. Didn’t take long.|Deux inventaires. Très rapides.|Ho contato due volte. In un attimo.|Conté dos veces. Fue rápido.|二度棚卸ししました。一瞬でした。|盘点了两遍，没费时间。
Der Lagerzettel ist schwerer als der Vorrat.|The stock card outweighs the stock.|La fiche pèse plus que le stock.|La scheda pesa più della scorta.|La ficha pesa más que las existencias.|在庫票の方が在庫より重いです。|库存单比库存还重。
Das nächste Stück wird aus Hoffnung.|The next one’s made of hope.|Le prochain sera en espoir.|Il prossimo lo facciamo di speranza.|El próximo será de esperanza.|次の一個は希望で作ります。|下一件只能拿希望做了。
Wir verarbeiten gerade Luft.|We’re processing thin air.|On transforme du vent.|Stiamo lavorando aria.|Procesamos aire.|ただいま空気を加工中です。|正在加工空气。
Müssen wir die Lücke auch verpacken?|Do we pack the gap too?|On emballe le vide aussi ?|Imballiamo anche il vuoto?|¿Empaquetamos el vacío también?|空っぽも梱包しますか？|空缺也要打包吗？
`,`
Schauen wir zuerst ins Lagerbuch.|Check the stock book first.|Voyons d’abord le registre.|Prima guardiamo il registro.|Primero miremos el inventario.|まず在庫帳を見ましょう。|先查库存账。
Erst prüfen, was unterwegs ist. Dann auffüllen.|Check what’s coming, then restock.|Vérifions les arrivages avant de compléter.|Verifichiamo gli arrivi, poi reintegriamo.|Revisemos lo que viene antes de reponer.|入荷予定を見てから補充を。|看看在途量，再补货。
Die Lücke füllen, bevor wir weiterplanen.|Fill the gap before planning more.|Comblons le manque avant de planifier.|Copriamo il fabbisogno prima di pianificare.|Cubrir el faltante antes de planificar.|不足分を確保してから次の計画を。|先补缺口，再作打算。
`,true)

floorScene('delivery','Wir warten auf die Lieferung.|Waiting for delivery.|Livraison en attente.|Aspettiamo la consegna.|Esperamos la entrega.|納品待ちです。|正在等货。',`
Die Ware kommt. Sagt der Kalender.|It’s coming, says the calendar.|Ça arrive, d’après le calendrier.|Arriva, dice il calendario.|Viene, según el calendario.|来るそうです。暦によれば。|日历说货快到了。
Soll ich weiter zum Tor schauen?|Shall I keep staring at the gate?|Je continue à guetter le portail ?|Continuo a fissare il cancello?|¿Sigo mirando el portón?|門を見張り続けますか？|我还得盯着大门吗？
Ich kann den Lieferschein schon auswendig.|I know the delivery note by heart.|Je connais le bon par cœur.|So la bolla a memoria.|Me sé el albarán de memoria.|納品書はもう暗記しました。|送货单我都背熟了。
Am Tor wird mein Hals immer länger.|I’m stretching my neck at the gate.|Je m’allonge le cou au portail.|Al cancello mi si allunga il collo.|Ya me duele el cuello de mirar la entrada.|門を見て首が長くなりました。|在门口等得脖子都长了。
Ankunft in Kürze ist eine lange Zeit.|Due shortly is a long time.|Sous peu, c’est long.|Tra poco dura parecchio.|En breve dura mucho.|間もなくって長いですね。|马上到，真够久的。
Der Nachschub ist auf Bildungsreise.|Our shipment is on a study tour.|Le ravitaillement fait du tourisme.|La fornitura è in gita scolastica.|El suministro está de excursión.|補給品は修学旅行中です。|这批货大概在游学。
Ich beantrage Wartegeld.|I’m applying for waiting pay.|Je demande une prime d’attente.|Chiedo l’indennità di attesa.|Pido un plus de espera.|待機手当を申請します。|我申请等候津贴。
`,`
Vergleichen wir Ankunft und Vorrat.|Compare arrival with stock cover.|Comparons arrivée et réserves.|Confrontiamo arrivo e scorte.|Comparemos llegada y reservas.|入荷時刻と在庫の持ちを比較しましょう。|对照到货时间和库存能撑多久。
Sehen wir nach, wo die Lieferung steckt.|Let’s locate the shipment.|Localisons la livraison.|Vediamo dov’è la merce.|Localicemos la entrega.|荷物の場所を調べましょう。|查查货到哪了。
Prüfen wir erst die offene Bestellung.|Check the pending order first.|Vérifions la commande en cours.|Prima controlliamo l’ordine aperto.|Primero revisemos el pedido pendiente.|まず発注済みの分を確認しましょう。|先查未到的订单。
`,true)

floorScene('staff','Der Posten ist unbesetzt.|That post is vacant.|Le poste est vacant.|Il posto è vacante.|El puesto está vacante.|持ち場に人がいません。|岗位空缺。',`
Im Dienstplan fehlt ein Name.|We’re one name short on the rota.|Il manque un nom au planning.|Manca un nome sul turno.|Falta un nombre en el turno.|当番表に一人足りません。|排班表上少个名字。
Die Arbeit wäre da. Wer kommt noch?|The work’s here. Who else is coming?|Le travail est là. Qui vient ?|Il lavoro c’è. Chi arriva?|Hay trabajo. ¿Quién viene?|仕事は来ました。人はいつ？|活来了，人呢？
Hier hat der Platz mehr Platz als nötig.|This station has room to spare.|Ce poste a trop de place.|Qui avanza spazio.|Aquí sobra sitio.|ここは空きすぎです。|这岗位空得过头了。
Ich hab zwei Hände. Sind beide vergeben.|I’ve got two hands. Both taken.|J’ai deux mains. Prises toutes les deux.|Ho due mani. Già occupate.|Tengo dos manos. Ambas ocupadas.|手は二本。両方ふさがっています。|我有两只手，都占着呢。
Der freie Posten nimmt sich sehr viel frei.|That vacant post takes plenty of leave.|Le poste libre prend beaucoup de congés.|Il posto vacante è sempre in vacanza.|La vacante está de vacaciones.|空席さん、休暇が長いですね。|空岗倒是挺会休假的。
Stellen wir meinen Schatten ein?|Shall we hire my shadow?|On engage mon ombre ?|Assumiamo la mia ombra?|¿Contratamos a mi sombra?|私の影を雇いますか？|要不把我的影子也招来？
Wer macht das? Der unsichtbare Kollege?|Who does this? Our invisible colleague?|Qui s’y colle ? Le collègue invisible ?|Chi lo fa? Il collega invisibile?|¿Lo hace el compañero invisible?|担当は透明人間ですか？|这活归隐形同事管？
`,`
Hat jemand aus der Schicht noch Luft?|Anyone on shift able to help?|Quelqu’un peut aider dans l’équipe ?|Qualcuno del turno può aiutare?|¿Puede ayudar alguien del turno?|班に手の空いた人はいますか？|班里谁能搭把手？
Schauen wir in die Bewerbungen.|Let’s check the applications.|Voyons les candidatures.|Guardiamo le candidature.|Miremos las solicitudes.|応募書類を見ましょう。|看看求职信吧。
Erst umteilen, sonst ausschreiben.|Reassign first. Otherwise advertise.|Réaffectons, sinon publions une annonce.|Spostiamo qualcuno, altrimenti un annuncio.|Reasignemos o publiquemos una oferta.|まず配置換え、無理なら募集を。|先调配，不行再招聘。
`,true)

floorScene('heat','Die Halle ist zu heiß.|It’s too hot in here.|Il fait trop chaud.|Fa troppo caldo.|Hace demasiado calor.|工場内が暑すぎます。|车间太热了。',`
Meine Stulle ist jetzt Toast.|My sandwich is toast.|Ma tartine a grillé.|Il panino è tostato.|El bocadillo ya es tostada.|弁当が焼けました。|馒头烤成了馍片。
Der Kaffee wird von allein heiß.|Coffee heats itself here.|Le café chauffe tout seul.|Il caffè si scalda da sé.|El café se calienta solo.|コーヒーが勝手に温まります。|咖啡自己热了。
Die Jacke hat heute frei.|My jacket’s off duty.|Ma veste est en congé.|La giacca è in ferie.|Mi chaqueta está de vacaciones.|上着は本日休業です。|外套今天放假。
Wir schwitzen im Sitzen.|We sweat sitting still.|On transpire assis.|Sudiamo da seduti.|Sudamos hasta sentados.|座っているだけで汗だくです。|坐着都冒汗。
Die Butter ist jetzt Soße.|The butter’s gravy now.|Le beurre est devenu sauce.|Il burro è salsa ormai.|La mantequilla ya es salsa.|バターがソースになりました。|黄油化成了汤。
Mein Hemd kann man auswringen.|You could wring out my shirt.|Ma chemise est à essorer.|La camicia è da strizzare.|Se puede escurrir mi camisa.|シャツが絞れます。|衬衣能拧出水。
Wer hat hier Sauna bestellt?|Who ordered a sauna?|Qui a commandé le sauna ?|Chi ha ordinato la sauna?|¿Quién pidió una sauna?|サウナを頼んだのは誰ですか？|谁订的桑拿？
`,`
Die Hitze direkt am Entstehungsort absaugen.|Extract heat at the source.|Aspirons la chaleur à la source.|Aspiriamo il calore alla fonte.|Extraigamos el calor en origen.|熱源で吸い出しましょう。|从热源抽走热气。
Prüfen wir, wo die heiße Luft bleibt.|Check where the hot air goes.|Voyons où va l’air chaud.|Vediamo dove va l’aria calda.|Veamos adónde va el aire caliente.|熱気の行き先を確認しましょう。|查查热气去哪了。
Die heiße Luft braucht einen Weg nach draußen.|Give the hot air a way out.|Donnons une sortie à l’air chaud.|Diamo un’uscita all’aria calda.|Demos salida al aire caliente.|熱気の逃げ道を作りましょう。|给热气开条出路。
`,true)

floorScene('air','Die Luft ist schlecht.|The air is bad.|L’air est mauvais.|L’aria è cattiva.|El aire está viciado.|空気が悪いです。|空气不好。',`
Ich schmecke die Schicht.|I can taste my shift.|Mon service a un goût.|Sento il sapore del turno.|El turno tiene sabor.|勤務の味がします。|这班上得有滋有味，真能尝到。
Draußen atmet es sich leichter.|Breathing’s easier outside.|Dehors, on respire mieux.|Fuori si respira meglio.|Fuera se respira mejor.|外の方が息が楽です。|外面呼吸轻松些。
Die Luft hat heute Farbe.|The air has colour today.|L’air a de la couleur.|Oggi l’aria è colorata.|Hoy el aire tiene color.|今日の空気は色付きです。|今天的空气有颜色。
Mein Taschentuch wird zum Schmutzbericht.|My hanky’s a pollution report.|Mon mouchoir mesure la pollution.|Il fazzoletto misura lo smog.|Mi pañuelo mide el esmog.|ハンカチが大気汚染報告書です。|手帕成了污染报告。
Wir husten schon im Takt.|We’re coughing in time.|On tousse en cadence.|Tossiamo a ritmo.|Tosemos al compás.|せきまで拍子が合います。|咳嗽都合拍了。
Muss ich zum Luftholen ausstempeln?|Do I clock out to breathe?|Je dépointe pour respirer ?|Devo timbrare per respirare?|¿Ficho la salida para respirar?|息継ぎにも退勤打刻が要りますか？|出去喘口气要打下班卡吗？
Können wir die Luft umtauschen?|Could we exchange this air?|On peut échanger cet air ?|Si può cambiare quest’aria?|¿Cambiamos este aire?|この空気、交換できますか？|这空气能退换吗？
`,`
Fangen wir den Dreck an der Quelle ab.|Catch it at the source.|Captons la fumée à la source.|Catturiamo i fumi alla fonte.|Captemos los humos en origen.|発生源で煙を吸いましょう。|从源头抽走烟气。
Die Abluft braucht eine Leitung nach draußen.|Duct those fumes outside.|Une conduite vers l’extérieur, ça aiderait.|Portiamo i fumi fuori con un tubo.|Saquemos los humos con un conducto.|排気管を外まで通しましょう。|接根管子把废气排出去。
Planen wir den ganzen Abzug, bis übers Dach.|Plan the whole run up to the roof.|Prévoyons toute l’extraction jusqu’au toit.|Progettiamo lo scarico fino al tetto.|Planifiquemos la extracción hasta el tejado.|屋根までの排気経路を計画しましょう。|把排气线路一直规划到屋顶。
`,true)

floorScene('busy','An dieser Stelle staut sich die Arbeit.|Work piles up here.|Le travail s’accumule ici.|Qui si accumula il lavoro.|Aquí se acumula el trabajo.|ここで作業が滞っています。|活都积在这里。',`
Hier wäre eine zweite Hand willkommen.|A spare hand would be welcome.|Un coup de main serait bienvenu.|Una mano farebbe comodo.|Vendría bien una mano.|ここに応援が欲しいです。|这里缺个帮手。
Bis hierhin lief’s flott.|Quick going up to here.|Jusqu’ici, ça allait vite.|Fin qui andava veloce.|Hasta aquí iba rápido.|ここまでは順調でした。|到这儿之前都挺快。
Die Schlange übt schon Kurven.|The queue’s practising bends.|La file s’entraîne aux virages.|La coda si esercita in curva.|La cola practica curvas.|行列が曲がり方を練習中です。|队伍开始练转弯了。
Nummern ziehen wäre langsam angebracht.|Time to take numbers.|Il faudra bientôt des tickets.|È ora dei numeretti.|Tocará sacar número.|整理券が要りそうです。|该发排队号了。
Hier trifft sich die ganze Arbeit.|All the work meets here.|Tout le travail se donne rendez-vous ici.|Qui si dà appuntamento tutto il lavoro.|Aquí se cita todo el trabajo.|仕事が全員集合です。|活儿都来这里开会。
Nur der Rückstand wächst pünktlich.|Only the backlog grows on time.|Seul le retard est ponctuel.|Solo il ritardo è puntuale.|Solo el retraso es puntual.|遅れだけは時間通りに増えます。|只有积压准时增长。
`,`
Schauen wir, wer hier aushelfen kann.|See who can help here.|Voyons qui peut aider.|Vediamo chi può aiutare.|Veamos quién puede ayudar.|応援に回れる人を探しましょう。|看看谁能来搭把手。
Den Zulauf dem Takt hier anpassen.|Match the feed to this pace.|Calons l’arrivée sur ce rythme.|Regoliamo l’afflusso su questo ritmo.|Ajustemos la entrada a este ritmo.|ここのペースに供給を合わせましょう。|按这里的节奏送料。
Hier entlasten, bevor wir vorne Gas geben.|Ease this spot before speeding up upstream.|Soulageons ce poste avant d’accélérer en amont.|Alleggeriamo qui prima di accelerare a monte.|Aliviemos esto antes de acelerar al inicio.|前工程を速める前にここを楽に。|前面提速之前先给这里减负。
`,true)

floorScene('repair','Die Maschine steht still.|The machine has stopped.|La machine est arrêtée.|La macchina è ferma.|La máquina está parada.|機械が止まっています。|机器停了。',`
Eine ungeplante Pause für die Maschine.|Unscheduled machine break.|Pause machine imprévue.|Pausa macchina imprevista.|Pausa imprevista de la máquina.|機械が予定外の休憩です。|机器临时休息。
Kein Mucks. Gar keiner.|Not a peep. Nothing.|Pas un bruit. Rien.|Nemmeno un fiato.|Ni un ruido. Nada.|うんともすんとも言いません。|一点动静都没了。
Die Maschine streikt allein.|A one-machine strike.|Grève d’une seule machine.|Sciopero di una macchina sola.|Huelga de una sola máquina.|機械一台のストです。|机器单独罢工。
Die Ruhe hier kostet Geld.|This quiet costs money.|Ce silence coûte cher.|Questo silenzio costa.|Este silencio sale caro.|この静けさは高くつきます。|这份清静可贵了。
Die Maschine spielt Denkmal.|It’s posing as a monument.|Elle joue les monuments.|Fa da monumento.|Ahora hace de monumento.|機械が記念碑になりました。|机器在扮纪念碑。
Wer schiebt die Maschine an?|Who’s giving it a push?|Qui va la pousser ?|Chi le dà una spinta?|¿Quién la empuja?|誰が押して動かしますか？|谁来推一把？
Sie produziert jetzt Stille.|It makes silence now.|Elle fabrique du silence.|Ora produce silenzio.|Ahora produce silencio.|今の生産品は静寂です。|现在专门生产安静。
`,`
Einmal den Werkzeugkasten her, bitte.|Fetch the toolbox, please.|La boîte à outils, s’il vous plaît.|La cassetta degli attrezzi, grazie.|La caja de herramientas, por favor.|工具箱をお願いします。|请把工具箱拿来。
Die Reparatur hat jetzt Vorfahrt.|Repair takes priority now.|Priorité à la réparation.|Precedenza alla riparazione.|Prioridad a la reparación.|今は修理が最優先です。|现在先修机器。
Bestellen wir Hilfe für diese Maschine.|Get this machine some help.|Appelons du renfort pour cette machine.|Chiamiamo aiuto per questa macchina.|Pidamos ayuda para esta máquina.|この機械に修理を頼みましょう。|给这台机器叫个维修。
`,true)

floorScene('out','Die Abholung stockt.|Dispatch has stalled.|Enlèvement bloqué.|Ritiro fermo.|Recogida bloqueada.|出荷が滞っています。|出货受阻。',`
Unsere Ware wohnt jetzt hier.|The goods have moved in.|Le stock a emménagé.|La merce ha preso casa qui.|La mercancía se ha instalado aquí.|商品が住み着いています。|货在这里安家了。
Ab wann verlangen wir Miete für die Kisten?|When do we charge the crates rent?|On fait payer un loyer aux caisses ?|Quando chiediamo l’affitto alle casse?|¿Cobramos alquiler a las cajas?|箱からいつ家賃を取りますか？|什么时候开始收箱子的房租？
`,`
Schauen wir, wo der Versand hängt.|Let’s see what’s holding up dispatch.|Voyons ce qui bloque l’envoi.|Vediamo cosa blocca la spedizione.|Veamos qué frena el envío.|出荷の詰まりを探しましょう。|看看出货卡在哪儿。
`,true)

floorScene('shift','Die Arbeitsbedingungen belasten uns.|Conditions are wearing us down.|Ces conditions nous usent.|Queste condizioni ci logorano.|Estas condiciones nos agotan.|今の条件はこたえます。|这工作条件够累人的。',`
Wer hat bei uns das Kleingedruckte vergrößert?|Who enlarged the fine print on our contracts?|Qui a agrandi les petites lignes du contrat ?|Chi ha ingrandito le clausole in piccolo?|¿Quién agrandó la letra pequeña del contrato?|契約書の細かい文字、誰が拡大しました？|合同里那些小字怎么越来越扎眼了？
Beim nächsten Dienstplan hätte ich gern ein Mitspracherecht.|Could I have a say in the next rota?|J’aimerais un mot à dire sur le prochain planning.|Vorrei dire la mia sul prossimo turno.|Quisiera opinar sobre el próximo turno.|次の勤務表、私も意見を言いたいです。|下次排班能听听我的意见吗？
`,`
Vergleichen wir mal Lohn und Arbeitszeit.|Compare pay with hours worked.|Comparons salaire et horaires.|Confrontiamo paga e orario.|Comparemos sueldo y horario.|賃金と勤務時間を見比べましょう。|对照一下工资和工时。
`,true)

floorScene('crossing','Die Staplerspur ist ungesichert.|The forklift lane is unprotected.|La voie du chariot est sans protection.|La corsia del muletto non è protetta.|La vía de la carretilla está desprotegida.|フォークリフトの通路に防護柵が不足しています。|叉车道缺少防护。',`
Der Stapler kam den Schuhen zu nahe.|That lift came too close to our shoes.|Le chariot a frôlé nos chaussures.|Il muletto ha sfiorato le scarpe.|La carretilla rozó los zapatos.|フォークリフトが靴のすぐそばを通りました。|叉车差点压到鞋。
Unsere Zehen hätten gern eine eigene Spur.|Our toes would like a lane of their own.|Nos orteils voudraient leur propre voie.|Le dita dei piedi chiedono una corsia.|Los dedos piden un carril propio.|つま先が専用レーンを希望しています。|脚趾头申请专用道。
`,`
Drei Zaunfelder am Staplerweg, bitte.|Three fence sections by the forklift lane, please.|Trois barrières côté chariot, merci.|Tre recinzioni lungo la corsia del muletto.|Tres tramos de valla junto a la carretilla.|フォークリフト通路に柵を三つお願いします。|请在叉车道旁连设三段护栏。
Trennen wir Fußweg und Staplerspur mit einem Zaun.|Fence off the forklift lane from the footpath.|Séparons piétons et chariot par une barrière.|Separiamo pedoni e muletti con una barriera.|Separemos con una valla peatones y carretilla.|歩道とフォークリフトの間に柵を。|用护栏隔开行人和叉车。
`)

floorScene('make','Bitte Eigenfertigung prüfen.|Review in-house production.|Étudiez la production interne.|Valutare la produzione interna.|Revisar la producción propia.|内製を検討してください。|请评估自产。',`
Könnten wir das Zukaufteil selbst machen?|Could we make the part ourselves?|Fabriquer la pièce ici, ça se tente ?|Possiamo fare il pezzo qui?|¿Podríamos fabricar la pieza aquí?|購入部品を内製しませんか？|这件外购件能自己做吗？
Bei dem Einkaufspreis juckt’s mich in den Fingern.|At that price I’m itching to make it.|À ce prix, ça me démange de le faire.|A quel prezzo mi prudono le mani.|A ese precio me pican las manos.|あの仕入れ値なら腕が鳴ります。|这个进价，看得我都想自己做了。
`,`
Rechnen wir die Eigenfertigung durch.|Let’s cost in-house production.|Chiffrons la fabrication interne.|Calcoliamo la produzione interna.|Calculemos la producción propia.|内製費を計算しましょう。|算算自制成本。
Vergleichen wir Zukauf und Werkstatt.|Compare buying with making it here.|Comparons achat et atelier.|Confrontiamo acquisto e officina.|Comparemos compra y taller.|仕入れと内製を比べましょう。|比较外购和自产。
`)

// A supplier awaiting payment is still a physical interruption here. Hilde owns the credit decision.
floorScene('credit','Die Teile warten auf Bezahlung.|The parts await payment.|Les pièces attendent le paiement.|I pezzi attendono il pagamento.|Las piezas esperan el pago.|部品は支払い待ちです。|配件等着付款。',`
Die Rechnung blockiert den Nachschub.|The bill is holding up supplies.|La facture bloque le ravitaillement.|La fattura blocca le forniture.|La factura bloquea el suministro.|請求書で補給が止まっています。|账款卡住了补给。
Auf dem Lieferschein steht jetzt ein Preisschild.|The delivery note has a price tag now.|Le bon de livraison porte une étiquette de prix.|La bolla ora ha il cartellino del prezzo.|El albarán lleva etiqueta de precio.|納品書に値札が付きました。|送货单上挂了个价签。
Der Zulieferer liefert erst nach dem Kassenklingeln.|No parts until the till rings.|Pas de pièces avant le son de la caisse.|Niente pezzi finché non suona la cassa.|Sin caja no hay piezas.|レジが鳴るまで部品はお預けです。|收款机不响，零件就不来。
`,`
Klären Sie die offene Rechnung mit Hilde.|Check the outstanding bill with Hilde.|Voyez la facture avec Hilde.|Parli del conto con Hilde.|Consulte la factura con Hilde.|未払いはヒルデにご確認を。|请找希尔德核对欠款。
Hilde kann die Zahlung prüfen. Ich prüfe den Weg.|Hilde can check payment. I’ll check the route.|Hilde vérifie le paiement, moi le passage.|Hilde verifica il pagamento, io la strada.|Hilde revisa el pago, yo el camino.|支払いはヒルデに、通路は私に。|希尔德查款，我查路。
`)

floorScene('shortcut','Die Übergabe liegt hinter der Trennwand.|The handover is across this wall.|Le relais est derrière cette cloison.|La consegna è oltre la parete.|La entrega está tras este tabique.|受け渡し場は壁の向こうです。|交接点就在隔墙那边。',`
Die Teile wohnen nebenan. Warum machen sie vor jeder Lieferung eine Stadtrundfahrt?|The parts live next door. Why the grand tour before every delivery?|Les pièces sont à côté. Pourquoi ce tour de ville avant chaque livraison ?|I pezzi sono qui accanto. Perché fanno il giro turistico a ogni consegna?|Las piezas están al lado. ¿Por qué dan la vuelta al mundo en cada entrega?|部品はお隣なのに、毎回市内観光ですか。|零件就在隔壁，每次送来都要先绕城观光吗？
Am Packtisch hören wir jedes Wort von drüben. Die Teile nehmen den längeren Weg.|We hear every word through that wall. The parts take the scenic route.|On entend tout à travers la cloison. Les pièces prennent la route touristique.|Al banco sentiamo ogni parola. I pezzi invece fanno il giro panoramico.|En la mesa oímos todo al otro lado. Las piezas prefieren la ruta turística.|作業台まで声は直通。部品だけ遠回りです。|包装台上听得见隔壁说话，零件却在绕远路。
`,`
Eine zweite Tür genau hier. Dann darf der Wagen geradeaus.|A second door right here lets the trolley go straight through.|Une deuxième porte ici et le chariot passe tout droit.|Una seconda porta qui e il carrello va dritto.|Una segunda puerta aquí y el carro pasa recto.|ここにもう一つ扉があれば、台車はまっすぐ通れます。|在这儿加扇门，小车就能直走了。
Eine zweite Tür spart uns bei jeder Fahrt mindestens zwei Felder.|A second door saves at least two tiles per trip.|Une deuxième porte fait gagner au moins deux cases par trajet.|Una seconda porta risparmia almeno due caselle a viaggio.|Otra puerta ahorra al menos dos casillas por viaje.|もう一つ扉を付ければ一往復もせずに二マス以上の短縮です。|多开一扇门，每趟至少省两格。
`)
