'use strict'

// The first two lines of each shop report describe the problem and the proposed remedy.
const briefingLines={}
function officeSpeech(rows) {
  registerLocale(rows)
  return rows.trim().split('\n').map(line=>line.split('|')[0])
}

briefingLines.door=officeSpeech(`
Chef, haben Sie mal eine Minute? Die andere haben wir unten schon verbraucht.|Boss, got a minute? We used up the other one downstairs.|Patron, une minute ? On a déjà épuisé l’autre en bas.|Capo, ha un minuto? L’altro l’abbiamo consumato di sotto.|Jefe, ¿tiene un minuto? El otro lo gastamos abajo.|社長、一分いいですか？ もう一分は下で使っちゃいました。|老板，有一分钟吗？另一分钟在楼下用完了。
Ich komme direkt aus der Halle. Man hat mich zum Freiwilligen gewählt.|Straight from the floor. I was elected volunteer.|Je viens de l’atelier. On m’a élu volontaire.|Vengo dal reparto. Mi hanno eletto volontario.|Vengo de la nave. Me han elegido voluntario.|現場からです。立候補する役に選ばれました。|我刚从车间来。大伙选我当了志愿者。
Ich hätte da was. Soll ich’s durchs Schlüsselloch vorlesen?|I’ve got a note. Shall I read it through the keyhole?|J’ai une note. Je la lis par le trou de la serrure ?|Ho un appunto. Glielo leggo dal buco della serratura?|Traigo una nota. ¿La leo por el ojo de la cerradura?|メモがあります。鍵穴越しに読みますか？|有张条子。隔着锁眼念给您听吗？
Keine Sorge, ich bringe keine Verwandten mit. Nur eine Idee.|No relatives asking for jobs. Just an idea.|Pas de cousin à embaucher. Juste une idée.|Niente parenti da assumere. Solo un’idea.|No traigo parientes que busquen trabajo. Solo una idea.|親戚の就職の頼みじゃないです。提案です。|放心，没带亲戚来找工作。就带了个主意。
Ich bin’s noch mal. Das Problem hat unten auf mich gewartet.|Me again. The problem waited downstairs for me.|Encore moi. Le problème m’a attendu en bas.|Di nuovo io. Il problema mi ha aspettato di sotto.|Soy yo otra vez. El problema me ha esperado abajo.|また私です。問題のほうも下で待ってました。|又是我。问题还在楼下等我呢。
`)

briefingLines.intro=officeSpeech(`
Ich hab’s zweimal nachgezählt. Beim dritten Mal wollte der Meister schon Eintritt nehmen.|I counted twice. The foreman wanted to sell tickets for round three.|J’ai compté deux fois. Au troisième tour, le contremaître voulait vendre des billets.|Ho contato due volte. Alla terza il caporeparto voleva vendere biglietti.|Conté dos veces. A la tercera el encargado quería cobrar entrada.|二度数えました。三度目は班長が見物料を取るって。|我数了两遍。第三遍工长都想卖门票了。
Wir haben unten abgestimmt. Ich soll reden, die anderen drücken die Daumen.|We voted. I do the talking, they cross their fingers.|On a voté. Je parle, ils croisent les doigts.|Abbiamo votato. Io parlo, loro incrociano le dita.|Votamos. Yo hablo y ellos cruzan los dedos.|採決しました。私が話す係で、ほかは祈る係です。|大伙表决了。我负责说，他们负责祈祷。
Ich sag’s lieber gleich, bevor Sie es aus der Zeitung erfahren.|Better tell you before the papers do.|Autant vous le dire avant les journaux.|Meglio dirglielo prima dei giornali.|Prefiero contárselo antes de que salga en la prensa.|新聞に載る前にお伝えします。|赶在报纸登出来之前，先跟您说一声。
Ich bin der Sache nachgegangen. Hätte ich gewusst, wie weit, hätte ich das Rad genommen.|I followed the trail. Had I known how far, I’d have taken my bike.|J’ai suivi la piste. Si j’avais su la distance, j’aurais pris mon vélo.|Ho seguito la pista. A saperlo, prendevo la bici.|Seguí la pista. De saber lo lejos que iba, habría ido en bici.|原因をたどりました。こんなに遠いなら自転車にすればよかった。|我一路追查。早知这么远就骑车了。
Wenn jemand fragt, war ich gar nicht hier. Vor allem, wenn Sie fragen.|If anyone asks, I wasn’t here. Especially if you ask.|Si on demande, je ne suis jamais passé. Surtout si c’est vous.|Se qualcuno chiede, qui non mi ha visto. Soprattutto lei.|Si preguntan, no he estado aquí. Sobre todo si pregunta usted.|誰に聞かれても、私は来てません。特に社長には。|要是有人问，我没来过。尤其是您问的时候。
Heute sag ich’s frei heraus. Sie haben beim letzten Mal ja auch zugehört.|I’ll be frank. You listened last time, too.|Je vais parler franchement. Vous m’avez écouté la dernière fois.|Parlerò chiaro. L’ultima volta mi ha ascoltato.|Hablaré claro. La última vez me escuchó.|前にも聞いていただけたので、率直に言います。|上回您肯听，这回我就直说了。
`)

briefingLines.chat=officeSpeech(`
Die beiden im Durchgang sind beim dritten Kapitel. Der Teilewagen ist immer noch auf Seite eins. Ohne Nachschub hat der Packtisch bald Feierabend.|They’re on chapter three in the doorway. The cart’s stuck on page one. Packing will run dry.|Dans la porte, ils en sont au chapitre trois. Le chariot reste en page un. L’emballage va manquer de pièces.|Alla porta sono al terzo capitolo. Il carrello è fermo a pagina uno. All’imballaggio mancheranno i pezzi.|Van por el tercer capítulo en la puerta. El carro sigue en la primera página. Embalaje se quedará sin piezas.|通路の二人はもう第三章。台車は一ページ目で止まり、梱包台に部品が届きません。|门口那两位聊到第三章了，推车还在第一页。包装台快断料了。
Eine zweite Tür nebenan reicht. Dann kommen die Teile durch und wir erfahren trotzdem, wie die Geschichte ausgeht.|Add a second door. Parts get through and we still hear how the story ends.|Une deuxième porte suffit. Les pièces passent et on connaîtra la fin.|Basta una seconda porta. I pezzi passano e noi sentiamo il finale.|Basta una segunda puerta. Pasan las piezas y oímos el final.|隣にもう一つ扉を。部品も通るし、話の続きも聞けます。|旁边再开扇门。零件能过，故事结局也听得着。
`)

briefingLines.credit=officeSpeech(`
Der Lieferant möchte Geld sehen. Wir möchten erst liefern, damit wir welches sehen. Am Telefon sind wir uns schon sehr nahegekommen.|The supplier wants cash first. We need to ship first to get paid. We’ve grown close on the phone.|Le fournisseur veut être payé avant. Nous devons livrer pour être payés. On se connaît bien au téléphone.|Il fornitore vuole i soldi prima. Noi dobbiamo spedire per incassare. Ormai al telefono siamo amici.|El proveedor quiere cobrar antes. Nosotros tenemos que enviar para cobrar. Por teléfono ya somos íntimos.|仕入先は先払い、うちは出荷してから入金。電話ですっかり仲良しです。|供货商要先收钱，我们要先发货才有钱。电话里都快聊成亲戚了。
Schauen Sie bei der Bank nach der nächsten Abbuchung. Überbrücken Sie nur die Lücke bis zur Zahlung. Zinsen liefern uns keine Teile.|Check the next debit at the bank. Bridge only the gap to payday. Interest won’t deliver parts.|Vérifiez le prochain débit à la banque. Ne financez que le manque jusqu’au règlement. Les intérêts ne livrent rien.|Controlli il prossimo addebito in banca. Copra solo il buco fino all’incasso. Gli interessi non consegnano pezzi.|Mire el próximo cargo en el banco. Cubra solo el hueco hasta el cobro. Los intereses no traen piezas.|銀行で次の引き落としを確認し、入金までの不足分だけ借りましょう。利息では部品は届きません。|看看银行下笔扣款。只借回款前的缺口，利息可送不来零件。
`)

briefingLines.road=officeSpeech(`
Eine Lieferung ist auf dem Papier unterwegs. Auf dem Fußboden ist der Weg versperrt. Dazwischen liegt leider unsere ganze Kundschaft.|On paper it’s moving. On the floor the route is blocked. Our customers are stuck in between.|Sur le papier ça roule. À l’atelier le passage est bloqué. Et nos clients attendent.|Sulla carta si viaggia. In reparto il passaggio è bloccato. E i clienti aspettano.|Sobre el papel ya va de camino. En la nave el paso está bloqueado. Y los clientes esperan.|書類上は移動中、現場では通行止め。その間でお客さんが待っています。|纸上已经在途，地上却堵死了。客户全等在中间。
Verfolgen Sie den Weg vom Lager bis zum Arbeitsplatz. Lassen Sie vor der Maschine Platz zum Abladen und prüfen Sie Türen und Zäune.|Trace storage to workstation. Leave unloading space at the machine and check doors and fences.|Suivez le trajet du stock au poste. Laissez de la place devant la machine et vérifiez portes et clôtures.|Segua il percorso dal magazzino. Lasci spazio per scaricare e controlli porte e recinzioni.|Siga la ruta desde el almacén. Deje espacio para descargar y revise puertas y vallas.|倉庫から作業場までたどって、荷下ろし場所と扉や柵を確認してください。|沿仓库到工位的路线检查门和围栏，给机器留出卸货空间。
`)

briefingLines.part=officeSpeech(`
Ein Einzelteil fehlt. Der Rest wartet brav daneben. Zusammen wären sie ein Produkt, so sind sie eine Ausstellung.|One part is missing. The rest wait patiently. Together they’d be a product. Right now it’s an exhibition.|Il manque une pièce. Les autres attendent. Ensemble ce serait un produit. Là, c’est une exposition.|Manca un pezzo. Gli altri aspettano. Insieme sarebbero un prodotto. Così sono una mostra.|Falta una pieza. Las demás esperan. Juntas serían un producto. Así son una exposición.|一点足りず、ほかの部品が待っています。そろえば商品、今は展示会です。|差一个零件。其余的都乖乖等着。凑齐了叫产品，现在叫展览。
Prüfen Sie in der Vorfertigung zuerst das leere Fach und dann dessen Zulieferer. Nur für die fehlenden Teile lohnt sich der Blick auf den Zukauf.|In components, trace the empty bin to its supplier. Check outside prices for the missing parts.|En préfabrication, remontez du bac vide au fournisseur. Comparez les prix des pièces manquantes.|In prefabbricazione risalga dal contenitore vuoto al fornitore. Confronti i prezzi dei pezzi mancanti.|En prefabricación siga el cajón vacío hasta su proveedor. Compare precios de las piezas que faltan.|部品工程で空の棚から供給元をたどり、不足分の外注価格を確認してください。|从预制环节的空料箱追到上游，再查缺件的外购价。
`)

briefingLines.cash=officeSpeech(`
Der Lohnzettel kennt den Ersten. Unsere Kunden haben da einen freieren Kalender. Ich hab die nächsten Zahlungen zusammengerechnet.|Payroll knows the first of the month. Customers use a looser calendar. I added up what’s due.|La paie connaît le premier du mois. Les clients ont un calendrier plus libre. J’ai fait les comptes.|Gli stipendi conoscono il primo del mese. I clienti hanno un calendario loro. Ho fatto i conti.|La nómina conoce el día uno. Los clientes usan otro calendario. Hice las cuentas.|給料日は決まっていますが、お客さんの暦は自由です。次の収支を計算しました。|工资记得每月一号。客户的日历可自由多了。我算了下期收支。
Erst die fälligen Rechnungen mit den Eingängen vergleichen. Die neue Maschine wartet, die Lohnbuchhaltung hat schon den Mantel an.|Match bills to receipts first. The new machine can wait. Payroll has its coat on.|Comparez factures et recettes. La machine attendra, la paie a déjà mis son manteau.|Confronti scadenze e incassi. La macchina può aspettare, l’ufficio paghe ha già il cappotto.|Compare cobros y pagos. La máquina puede esperar. Nóminas ya tiene el abrigo puesto.|まず入出金を照合しましょう。新しい機械は待てますが、給与係はもう帰り支度です。|先核对到期账单和回款。新机器能等，工资科已经穿上外套了。
`)

briefingLines.staff=officeSpeech(`
Auf dem Dienstplan ist ein Loch. Ich hab es mit dem Finger zugehalten. Da lief es auch nicht besser.|There’s a hole in the rota. I put my finger over it. No improvement.|Un trou dans le planning. J’ai mis le doigt dessus. Aucun progrès.|C’è un buco nei turni. Ci ho messo il dito. Niente.|Hay un hueco en el turno. Lo tapé con el dedo. Nada.|勤務表の穴を指でふさいでみました。効果なしです。|排班表有个空缺。用手指堵上了，没用。
Prüfen Sie die Besetzung und die Vertretung. Ein freier Posten hält die ganze Kette auf.|Check staffing and cover. One vacancy can hold up the whole line.|Vérifiez les postes et remplacements. Un poste vide bloque la chaîne.|Controlli turni e sostituti. Un posto vuoto blocca la linea.|Revise puestos y suplentes. Una vacante frena la cadena.|配置と代役を確認してください。一人足りないだけで全工程が止まります。|查一下岗位和替班。一个空缺就能卡住整条线。
`)

briefingLines.repair=officeSpeech(`
Die Maschine schweigt. Der Meister hört jetzt zum ersten Mal seit Jahren, was wir über ihn sagen.|The machine went quiet. For the first time in years the foreman can hear what we say about him.|Silence machine. Le contremaître entend enfin ce qu’on dit de lui.|Macchina muta. Il caporeparto sente finalmente cosa diciamo di lui.|Calló la máquina. El encargado por fin oye lo que decimos de él.|機械が黙り、何年ぶりかで班長に陰口が聞こえます。|机器安静了。工长多年来头一次听清了我们怎么议论他。
Die ausgefallene Maschine zuerst reparieren. Danach die Wartungsgrenze prüfen, solange der Schraubenschlüssel noch da ist.|Repair the failed machine first. Then check its service threshold while the spanner’s handy.|Réparez la machine puis vérifiez le seuil d’entretien tant que la clé est là.|Ripari la macchina e verifichi la soglia di manutenzione finché c’è la chiave.|Repare la máquina y revise el umbral de mantenimiento mientras tenga la llave.|故障機を修理して、工具があるうちに整備基準も確認してください。|先修故障机器。趁扳手还在，再查保养阈值。
`)

briefingLines.wear=officeSpeech(`
Die Presse kann jetzt Walzer. Zwei normale Schläge, dann einer zum Fürchten.|The press can waltz now. Two normal beats, one terrifying one.|La presse danse la valse. Deux coups normaux, un terrifiant.|La pressa balla il valzer. Due colpi normali e uno da paura.|La prensa baila el vals. Dos golpes normales y uno de miedo.|プレスがワルツを覚えました。二拍普通で三拍目が恐怖です。|冲床会跳华尔兹了。两下正常，一下吓人。
Jetzt warten lassen, bevor die ganze Linie auf die Reparatur wartet.|Service it before the whole line has to wait for repairs.|Faites l’entretien avant que la ligne entière attende la réparation.|Faccia manutenzione prima che tutta la linea aspetti la riparazione.|Haga el mantenimiento antes de que toda la línea espere la reparación.|全ラインが修理待ちになる前に整備を。|趁整条线还没停下来等维修，赶快保养吧。
`)

briefingLines.delivery=officeSpeech(`
Die Ware ist unterwegs. Der Packtisch hat schon zweimal gefragt, ob unterwegs ein Ort in Übersee ist.|Goods in transit. Packing asked twice if Transit is a town overseas.|Marchandise en transit. L’emballage demande si Transit est outre-mer.|Merce in transito. L’imballaggio chiede se Transito sia oltremare.|En tránsito. Embalaje pregunta si Tránsito está al otro lado del mar.|輸送中です。梱包係が「輸送中」は海外の地名かと二度も聞いてきました。|货在路上。包装台已经问两次了，「路上」是不是海外的地名？
Vergleichen Sie Ankunft und Restbestand. Ist der Wagen fast da, sparen wir uns die Doppelbestellung.|Compare arrival with stock left. If it’s nearly here, spare us a duplicate order.|Comparez arrivée et stock. Si le camion approche, évitons de commander deux fois.|Confronti arrivo e scorte. Se è vicino, eviti il doppio ordine.|Compare llegada y existencias. Si ya llega, evite pedir dos veces.|到着時間と残量を比べて、近ければ二重発注を避けましょう。|比较到货时间和余量。快到了就别重复下单。
`)

briefingLines.material=officeSpeech(`
Die Maschine hätte Appetit, das Lager hat die Speisekarte. Dazwischen fehlt der Nachschub.|The machine is hungry. Storage has the menu. Nobody’s serving.|La machine a faim, le magasin a le menu. Le service manque.|La macchina ha fame, il magazzino ha il menù. Manca il servizio.|La máquina tiene hambre y el almacén tiene la carta. Falta el servicio.|機械は空腹、倉庫には献立。肝心の配膳が止まっています。|机器饿了，仓库有菜单，没人上菜。
Prüfen Sie zuerst den Wareneingang und den Weg zur Presse. Erst nachbestellen, wenn auch im Lager nichts mehr liegt.|Check receiving and the path to the press. Reorder only if the warehouse is empty too.|Vérifiez la réception et le trajet. Ne commandez que si le stock est vide.|Controlli ricevimento e percorso. Riordini solo se anche il magazzino è vuoto.|Revise recepción y recorrido. Pida solo si el almacén también está vacío.|入荷とプレスまでの経路を確認し、倉庫も空なら発注を。|先查收货和通往冲床的路。仓库也空了再下单。
`)

briefingLines.out=officeSpeech(`
Wir können vor lauter Fertigware kaum noch die Tür sehen. Der Kunde sieht dafür gar nichts.|Finished goods block our view of the door. The customer sees nothing at all.|Les colis nous cachent la porte. Le client ne voit rien du tout.|La merce ci nasconde la porta. Il cliente non vede proprio niente.|Los paquetes nos tapan la puerta. El cliente no ve nada.|完成品で扉が見えません。お客さんには何も届きません。|成品多得看不到门，客户倒是什么都看不到。
Im Versand die Abholung und den Stapler prüfen. Solange dort nichts rausgeht, staut es sich bis zu den Pressen.|Check pickup and forklift in dispatch. Until goods leave, the queue backs up to the presses.|Vérifiez enlèvement et chariot. Le bouchon remonte jusqu’aux presses.|Controlli ritiro e muletto. La coda arriva alle presse.|Revise recogida y carretilla. El atasco llega a las prensas.|集荷とフォークリフトを確認してください。出荷が止まるとプレスまで詰まります。|检查发货区的提货和叉车。出不去就会一直堵到冲床。
`)

briefingLines.busy=officeSpeech(`
Wir haben ein Wettrennen veranstaltet. Der langsamste Arbeitsplatz bestimmt, wann alle ins Ziel kommen.|We held a race. The slowest station decides when everyone finishes.|On a fait une course. Le poste le plus lent décide de l’arrivée de tous.|Abbiamo fatto una gara. Il più lento decide l’arrivo di tutti.|Hicimos una carrera. El puesto más lento decide cuándo llegan todos.|競走してみました。一番遅い持ち場が全員のゴール時間を決めます。|我们赛跑了。最慢的工位决定大家何时到终点。
Helfen Sie zuerst hier aus. Ein kleiner Vorrat direkt davor hält den Platz beschäftigt. Dahinter brauchen wir freien Abfluss.|Help here first. A small buffer before it keeps it fed. Keep the exit clear.|Aidez ici. Un petit tampon en amont et une sortie libre en aval.|Aiuti qui. Piccola scorta a monte e uscita libera a valle.|Ayude aquí. Un pequeño colchón antes y salida libre después.|まずここに応援を。直前に小さな在庫を置き、出口を空けましょう。|先帮这里。前面留少量缓冲，后面保持畅通。
`)

briefingLines.patent=officeSpeech(`
Die Idee liegt noch in der Schublade. Die Konkurrenz hat leider auch Schubladen.|Our idea’s still in a drawer. Unfortunately the competition has drawers too.|L’idée dort dans un tiroir. Les concurrents ont aussi des tiroirs.|L’idea è nel cassetto. Anche i rivali hanno cassetti.|La idea sigue en un cajón. La competencia también tiene cajones.|案はまだ引き出しの中。競合にも引き出しがあります。|点子还在抽屉里。可惜对手也有抽屉。
Frist und Anwaltskosten in der Patentakte prüfen. Ein Vorschlag allein schützt die Erfindung noch nicht.|Check deadline and legal costs. A suggestion alone won’t protect the invention.|Vérifiez délai et honoraires. Une idée seule ne protège rien.|Controlli scadenza e onorari. La proposta non protegge l’invenzione.|Revise plazo y honorarios. La propuesta no protege el invento.|特許の期限と弁理士費用を確認してください。提案だけでは守れません。|查专利期限和律师费。只有提案还保护不了发明。
`)

briefingLines.make=officeSpeech(`
Unser Zulieferer grüßt inzwischen mit beiden Händen. Ich habe mal nachgerechnet, weshalb.|Our supplier waves with both hands these days. I did the maths to see why.|Le fournisseur salue des deux mains. J’ai calculé pourquoi.|Il fornitore saluta con due mani. Ho fatto i conti per capire perché.|El proveedor saluda con ambas manos. Hice cuentas para saber por qué.|仕入先が両手で挨拶する理由を計算しました。|供应商现在双手挥舞着打招呼。我算了算原因。
Vergleichen Sie Zukauf und Material je Stück. Erst wenn die Differenz auch Maschine und Lohn deckt, lohnt sich eine eigene Abteilung.|Compare purchase and material per unit. In-house work pays only if the difference covers machinery and wages too.|Comparez achat et matière par pièce. L’écart doit aussi couvrir machine et salaires.|Confronti acquisto e materiale per pezzo. Lo scarto deve coprire anche macchina e salari.|Compare compra y material por unidad. La diferencia debe cubrir máquina y salarios.|単価と材料費の差で機械代と賃金も賄えるか確認を。|比较外购单价和材料费。差额还要能覆盖设备和工资，自制才划算。
`)

briefingLines.air=officeSpeech(`
Wir finden die Kollegen jetzt am Husten. Das kostet Kraft und bremst die Arbeit.|We find each other by the coughing. It’s tiring and slows us down.|On se repère à la toux. Ça fatigue et ralentit.|Ci troviamo dalla tosse. Stanca e rallenta.|Nos ubicamos por la tos. Cansa y retrasa.|せきで仲間の居場所が分かります。疲れて仕事も遅れます。|现在靠咳嗽声找同事。又累又慢。
Prüfen Sie die Abluft von der Quelle bis zum Schornstein. Eine Lücke im Rohr reicht schon.|Trace exhaust from source to chimney. One gap in the pipe is enough.|Suivez l’air jusqu’à la cheminée. Une coupure suffit.|Segua lo scarico fino al camino. Basta un’interruzione.|Revise la extracción hasta la chimenea. Basta un hueco.|発生源から煙突まで配管の切れ目を確認してください。|从源头查到烟囱。管道断一处就够呛。
`)

briefingLines.heat=officeSpeech(`
Unser Thermometer beantragt jetzt Gefahrenzulage. Wer hier arbeitet, kommt schneller ins Schwitzen und langsamer voran.|Our thermometer wants hazard pay. We sweat faster and work slower.|Le thermomètre réclame une prime de risque. On sue plus vite et travaille moins vite.|Il termometro chiede l’indennità di rischio. Si suda di più e si lavora più piano.|El termómetro pide un plus de riesgo. Sudamos más y avanzamos menos.|温度計が危険手当を要求中です。汗は早く、仕事は遅くなります。|温度计都要高温补贴了。汗出得快，活干得慢。
Die heißeste Stelle in der Hitzeansicht suchen, dort absaugen und bis dahin das Tempo senken.|Find the hot spot in Heat, fit extraction there and slow down until then.|Repérez le point chaud, installez une aspiration et ralentissez en attendant.|Trovi il punto caldo, installi l’aspirazione e intanto rallenti.|Busque el punto caliente, instale extracción y reduzca el ritmo mientras tanto.|熱表示で高温箇所を探し、排気を設けるまでは減速を。|用热力图找最热点，安装抽风设备，先放慢速度。
`)

briefingLines.shift=officeSpeech(`
Beim Schichtwechsel reden alle über dieselbe Rechnung. Was bleibt am Ende für uns übrig?|At shift change we all do the same sum. What’s left for us?|À la relève, même calcul pour tous. Que nous reste-t-il ?|Al cambio turno stesso conto per tutti. Cosa ci resta?|En el relevo hacemos la misma cuenta. ¿Qué nos queda?|交代時に皆が同じ計算をします。私たちには何が残るのか。|换班时大家都算同一笔账。我们还剩什么？
Werfen Sie einen Blick auf Arbeitszeit und Lohnniveau. Schlechte Stimmung geht mit zur nächsten Schicht.|Check hours and pay. Low morale carries into the next shift.|Regardez horaires et salaires. Le malaise passe à l’équipe suivante.|Controlli orari e paghe. Il malumore passa al turno seguente.|Revise horario y sueldos. El mal humor pasa al siguiente turno.|勤務時間と賃金を確認してください。不満は次のシフトにも残ります。|看一下工时和工资。不满会带到下一班。
`)

briefingLines.chain=officeSpeech(`
Das Fach ist leer. Ohne dieses Teil steht die Presse, und der Versand wartet auf fertige Ware.|The bin is empty. Without this part the press stops and dispatch waits for goods.|Bac vide. Sans cette pièce la presse s’arrête et l’expédition attend.|Contenitore vuoto. Senza il pezzo la pressa si ferma e la spedizione aspetta.|Cajón vacío. Sin la pieza la prensa para y expedición espera.|棚が空です。この部品なしではプレスが止まり、出荷も待ちます。|料箱空了。缺这个零件冲床就停，发货也只能等。
Wir hätten die Vorstufe im Haus. Aber auf dem Weg dorthin geht’s nicht weiter. Da hilft auch keine schnellere Presse.|We can make it ourselves, but the route is blocked. A faster press won’t help.|On peut le fabriquer, mais le passage est bloqué. Une presse plus rapide n’aidera pas.|Possiamo farlo qui ma il percorso è bloccato. Una pressa più veloce non aiuta.|Podemos fabricarlo, pero el paso está bloqueado. Una prensa más rápida no ayuda.|内製できますが通路が塞がっています。プレスを速めても無駄です。|我们能自己做，可路堵了。换更快的冲床也没用。
Die Buchhaltung lässt fragen, ob sie auch Vorschläge einreichen darf. Sie hätte schon zwanzig.|Accounts asks if they can make suggestions too. They’ve got twenty already.|La comptabilité veut aussi proposer des idées. Elle en a déjà vingt.|La contabilità chiede se può proporre idee. Ne ha già venti.|Contabilidad pregunta si puede proponer ideas. Ya tiene veinte.|経理も提案していいかと。もう二十件あるそうです。|财务科问能不能也提建议。他们已有二十条。
Mein erster Gedanke war, den Kalender langsamer zu stellen. Der Meister hat den Schlüssel.|I thought of slowing the calendar down. The foreman has the key.|Je voulais ralentir le calendrier. Le chef a la clé.|Pensavo di rallentare il calendario. Il capo ha la chiave.|Pensé en frenar el calendario. El encargado tiene la llave.|暦を遅らせようと思ったら、鍵は班長が持っていました。|本想把日历调慢，可钥匙在工长那儿。
Ich habe die Zahlen auf die Rückseite vom Speiseplan geschrieben. Bitte wenden, sonst bestellen Sie für alle Erbsensuppe.|The figures are on the back of the menu. Turn it over or you’ll order pea soup for everyone.|Les chiffres sont au dos du menu. Retournez-le ou ce sera soupe de pois pour tous.|I conti sono dietro il menù. Lo giri o ordinerà zuppa per tutti.|Las cifras están detrás del menú. Dele la vuelta o pedirá sopa para todos.|数字は献立の裏です。裏返さないと全員分のスープを注文しますよ。|数字写在菜单背面。翻过来，不然您要给全厂订豌豆汤了。
Die Zahlen stimmen. Den Kaffeefleck können Sie abziehen.|The figures are right. You can deduct the coffee stain.|Les chiffres sont bons. Déduisez la tache de café.|I conti tornano. Può detrarre la macchia di caffè.|Las cifras cuadran. Descuente la mancha de café.|数字は正確です。コーヒーの染みは差し引いてください。|数字没错。咖啡渍可以扣掉。
Ich zeichne Ihnen das gern auf. Falls der Bleistift noch da ist. In der Halle sucht man ihn schon.|I can sketch it. If the pencil’s still here. The whole shop is looking for it.|Je peux faire un dessin. Si le crayon est là. Tout l’atelier le cherche.|Posso disegnarlo. Se c’è ancora la matita. La cercano tutti.|Puedo dibujarlo. Si sigue aquí el lápiz. Lo busca toda la nave.|図にしましょうか。鉛筆があれば。皆が探しています。|我可以画给您看。只要铅笔还在。车间都在找它。
Für den Rückweg hätte ich gern eine Quittung. Unten glaubt mir sonst keiner, dass ich hier war.|Could I get a receipt? Nobody downstairs will believe I was here.|Un reçu ? En bas, personne ne croira que je suis venu.|Una ricevuta? Di sotto nessuno mi crederà.|¿Me da un recibo? Abajo nadie creerá que estuve aquí.|来た証拠に領収書を。下では誰も信じません。|能开张收据吗？不然楼下没人信我来过。
`)

registerLocale(`
Besuch in der Direktion|At the office door|Visite à la direction|Visita in direzione|Visita a dirección|社長室への来客|经理室来访
Klopf, klopf!|Knock, knock!|Toc, toc !|Toc toc!|¡Toc, toc!|コンコン！|咚咚！
Reinlassen|Come in|Entrez|Avanti|Adelante|どうぞ|请进
Abwimmeln|Send away|Renvoyer|Mandalo via|Despachar|追い返す|打发走
Zeig mir das!|Show me!|Montrez-moi !|Fammi vedere!|¡Enséñame!|見せて！|带我看看！
Was schlägst du vor?|What do you suggest?|Que proposez-vous ?|Cosa proponi?|¿Qué propones?|提案は？|有什么建议？
Danke für den Hinweis!|Thanks for the tip!|Merci du conseil !|Grazie della dritta!|¡Gracias por el aviso!|教えてくれてありがとう！|谢谢提醒！
Dafür bezahle ich Sie schließlich.|That’s what I pay you for.|C’est votre travail.|Ti pago per questo.|Para eso te pago.|そのための給料だ。|这本来就是你的工作。
RAUS!|OUT!|DEHORS !|FUORI!|¡FUERA!|出ていけ！|出去！
Den Bericht anhören. Das Spiel bleibt pausiert.|Hear the report. Play stays paused.|Écouter le rapport en pause.|Ascolta il rapporto in pausa.|Escuchar sin reanudar.|一時停止のまま報告を聞く。|暂停听取汇报。
Bei anhaltendem Problem noch einmal anklopfen lassen.|Allow one reminder if the issue persists.|Autoriser un rappel si le problème persiste.|Un solo promemoria se il problema persiste.|Un aviso más si persiste el problema.|問題が続けば一度だけ再訪。|问题持续时再提醒一次。
Fortschicken. Das kostet Vertrauen.|Send away at a cost to trust.|Renvoyer et perdre de la confiance.|Manda via e perdi fiducia.|Despachar y perder confianza.|追い返すと信頼が下がる。|打发走会降低信任。
Den Engpass in der Halle zeigen.|Highlight the bottleneck in the hall.|Montrer le goulot dans l’atelier.|Mostra il collo di bottiglia.|Mostrar el cuello de botella.|工場のボトルネックを表示。|标出车间瓶颈。
Zurück zum Gespräch.|Return to the conversation.|Revenir à la discussion.|Torna al colloquio.|Volver a la conversación.|会話に戻る。|返回谈话。
Lösung anhören und über eine Prämie entscheiden.|Hear the proposal and decide on a bonus.|Écouter la solution et décider de la prime.|Ascolta la proposta e decidi il premio.|Escuchar y decidir la prima.|提案を聞いて報奨を決める。|听取建议并决定奖金。
Loben stärkt das Vertrauen und kostet nichts.|Praise builds trust for free.|Féliciter renforce la confiance gratuitement.|Lodare aumenta la fiducia gratis.|Agradecer mejora la confianza gratis.|無料で褒めて信頼を高める。|表扬能增进信任，无需花钱。
Sofort auszahlen. Das stärkt Vertrauen und Stimmung.|Pay now to improve trust and morale.|Payer pour renforcer confiance et moral.|Paga ora per migliorare fiducia e umore.|Pagar para subir confianza y ánimo.|即時支給で信頼と士気が上がる。|立即发放，提高信任和士气。
Schroff abweisen. Vertrauen und Stimmung sinken.|Throw them out. Trust and morale fall.|Chasser. Confiance et moral baissent.|Caccia via. Calano fiducia e morale.|Echar. Bajan confianza y ánimo.|怒鳴ると信頼と士気が下がる。|粗暴赶走会降低信任和士气。
`)

briefingLines.grateful=officeSpeech(`
Das kommt in die Kaffeekasse. Unter strengster Bewachung.|Coffee fund. Under armed guard.|Pour le café. Sous haute surveillance.|Fondo caffè. Sorvegliatissimo.|Para el café. Bajo máxima vigilancia.|コーヒー代です。厳重に保管します。|存进咖啡基金。严加看管。
Die Idee hatte ich beim Frühstück. Morgen frühstücke ich zweimal.|I had the idea over breakfast. Tomorrow I’ll have two.|L’idée m’est venue au petit déjeuner. Demain j’en prends deux.|L’idea è nata a colazione. Domani ne faccio due.|Se me ocurrió desayunando. Mañana desayuno dos veces.|朝食中の思いつきです。明日は二回食べます。|早饭时想到的。明天吃两顿早饭。
Jetzt glaubt mir die Buchhaltung sogar den Hinweg.|Now accounts will believe I walked up here.|La comptabilité va enfin croire à mon déplacement.|Ora la contabilità crederà alla trasferta.|Ahora contabilidad se creerá el viaje.|これで経理も出張を信じてくれます。|这回财务总该信我跑了这趟了。
Ich geh die Treppe runter. Schweben fällt auf.|I’ll take the stairs. Floating would draw attention.|Je prends l’escalier. Flotter, ça se voit.|Prendo le scale. Volare darebbe nell’occhio.|Bajaré por las escaleras. Flotar se nota.|階段で戻ります。浮かれて飛ぶと目立つので。|还是走楼梯吧。飘下去太显眼了。
`)

briefingLines.thanked=officeSpeech(`
Die anderen schulden mir jetzt einen Kaffee. Sie haben zugehört!|They owe me a coffee now. You listened!|On me doit un café. Vous avez écouté !|Mi devono un caffè. Mi ha ascoltato!|Me deben un café. ¡Me escuchó!|話を聞いてくれたので賭けに勝ちました！|您真听了！大伙欠我杯咖啡了。
Dann sag ich unten, die Tür geht in beide Richtungen auf.|I’ll tell them the door opens both ways.|Je leur dirai que la porte s’ouvre dans les deux sens.|Dirò che la porta si apre in entrambi i sensi.|Les diré que la puerta abre en ambos sentidos.|この扉は両方に開くって伝えます。|我去告诉大伙，这门两边都能开。
Ich richte es der Schicht aus. Auch der Nachtschicht im Pausenraum.|I’ll tell the shift. Even the night shift in the break room.|Je le dirai à l’équipe. Même à celle qui dort en salle de pause.|Lo dirò al turno. Anche a chi dorme in sala pausa.|Avisaré al turno. Hasta a los que duermen en la sala de descanso.|皆に伝えます。休憩室で寝ている夜勤組にも。|我会转告全班。包括休息室里睡觉的夜班。
`)

briefingLines.snubbed=officeSpeech(`
Beim nächsten Mal schicke ich eine Ansichtskarte.|Next time I’ll send a postcard.|La prochaine fois, une carte postale.|La prossima volta mando una cartolina.|La próxima vez mandaré una postal.|今度は絵はがきにします。|下次寄明信片吧。
Gut. Dann weiß ich jetzt, wofür die Tür da ist.|Right. Now I know what the door is for.|Bon. Je sais à quoi sert la porte.|Bene. Ora so a cosa serve la porta.|Bien. Ya sé para qué sirve la puerta.|なるほど。扉の意味が分かりました。|好吧。现在知道这门是干什么的了。
Das nächste Problem kommt allein hoch.|The next problem can walk up on its own.|Le prochain problème montera seul.|Il prossimo problema salirà da solo.|El próximo problema subirá solo.|次の問題には自分で来てもらいます。|下个问题让它自己上楼吧。
`)
